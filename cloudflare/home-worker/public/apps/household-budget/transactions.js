// Read-only projection of the stored budget. A journal posting can supply a
// date, account or cancellation, but is never another ordinary transaction.
export const transactionTypes={
 card:'カード利用',cash:'現金支出',bank:'銀行支出',expense:'支出',income:'入金',
 bill:'カード引落',transfer:'口座間振替',advance:'立替払い',recovery:'立替回収',
 refund:'返金',waiver:'差額免除',adjustment:'残高・請求調整',cancellation:'取消',
};
export const transactionStates={actual:'確定',planned:'予定',cancelled:'取消',history:'残高反映外'};
export const monthMetrics={
 income:'収入合計',expense:'支出合計',balance:'収支差額',
 advance:'立替支払額',recovery:'立替回収額',outstanding:'立替未精算額',
};

export function ordinaryEntryImpact(entry){
 return {
  income:entry.type==='income'?entry.amount:0,
  expense:entry.savingsKind?0:entry.type==='expense'?entry.amount:entry.type==='refund'?-entry.amount:0,
 };
}

export function confirmedBillExpense(bill){
 const adjustment=bill.adjustment;
 return bill.status==='confirmed'&&adjustment&&adjustment.kind!=='points'?
  adjustment.amount*(adjustment.kind==='fee'?1:-1):0;
}

function transactionKey(type,id){return type+':'+id;}
function normalize(value){return String(value??'').normalize('NFKC').toLowerCase().trim();}
function isUnclassified(part){return !part.category||part.category==='未分類'||part.middle==='未整理';}

export function advanceReferenceLookup(entries){
 const byId=new Map(entries.map(entry=>[entry.id,entry]));
 const aliases=new Map();
 for(const entry of entries.filter(entry=>entry.type==='advance')){
  for(const id of new Set(entry.legacyIds||[]))aliases.set(id,aliases.has(id)?null:entry);
 }
 return id=>byId.has(id)?byId.get(id):aliases.get(id);
}

export function activeAdvanceSettlements(state){
 return (state.advanceSettlements||[]).filter(settlement=>!settlement.cancellation);
}

export function advanceSettlementPostingMatches(state,settlement){
 const total=settlement.items.reduce((sum,item)=>sum+item.received,0);
 const postings=state.journal.filter(posting=>posting.source===settlement.id&&!posting.reversal);
 if(total===0)return postings.length===0;
 if(postings.length!==1)return false;
 const [posting]=postings;
 return posting.scope==='account'&&posting.target===settlement.accountId&&posting.date===settlement.date&&
  posting.delta===total&&!state.journal.some(candidate=>candidate.reversal===posting.id);
}

export const advanceStates={unpaid:'未精算',partial:'一部精算',settled:'精算済み'};

export function advanceRecords(state){
 const resolveAdvance=advanceReferenceLookup(state.entries);
 const eventsByEntry=new Map();
 function append(id,event){
  if(!eventsByEntry.has(id))eventsByEntry.set(id,[]);
  eventsByEntry.get(id).push(event);
 }
 const reversalBySource=new Map();
 for(const posting of state.journal){
  if(posting.reversal)reversalBySource.set(posting.source.replace(/^undo:/,''),posting);
 }
 for(const entry of state.entries){
  if(entry.type!=='recovery'||!entry.linkedAdvanceId)continue;
  const advance=resolveAdvance(entry.linkedAdvanceId);
  if(advance?.type!=='advance')continue;
  const reversal=entry.void?reversalBySource.get('entry:'+entry.id):null;
  append(advance.id,{id:entry.id,transactionId:'entry:'+entry.id,date:entry.date,received:entry.amount,waived:0,
   accountId:entry.payment,cancelled:entry.void,reversal:reversal?{date:reversal.date,reason:reversal.reason}:null,
   ledgerIncluded:entry.ledgerIncluded});
 }
 for(const settlement of state.advanceSettlements||[]){
  const cancellable=!settlement.cancellation&&advanceSettlementPostingMatches(state,settlement);
  for(const item of settlement.items){
   append(item.id,{id:settlement.id,transactionId:(item.received?'recovery:':'waiver:')+settlement.id+':'+item.id,
    date:settlement.date,received:item.received,waived:item.waived,accountId:settlement.accountId,
    cancelled:!!settlement.cancellation,reversal:settlement.cancellation||null,batchSize:settlement.items.length,cancellable,
    ledgerIncluded:!!item.received});
  }
 }
 return state.entries.filter(entry=>entry.type==='advance').sort((a,b)=>b.date.localeCompare(a.date)).map(entry=>{
  const events=(eventsByEntry.get(entry.id)||[]).sort((a,b)=>a.date.localeCompare(b.date));
  let received=0,waived=0,completed=null;
  for(const event of events){
   if(event.cancelled)continue;
   received+=event.received;waived+=event.waived;
   if(!completed&&received+waived>=entry.amount)completed=event.date;
  }
  const outstanding=Math.max(0,entry.amount-received-waived);
  return {entry,events,received,waived,outstanding,completed,
   status:entry.void?'cancelled':outstanding===0?'settled':received||waived?'partial':'unpaid'};
 });
}

export function budgetTransactions(state,summary){
 const rows=[], keys=new Set();
 function add(row){
  if(!row.date||keys.has(row.id))return;
  keys.add(row.id);
  const {payments=[],parts=[],related=[],amount=null,impact={}}=row;
  rows.push({...row,payments,parts,related,amount,impact});
 }
 const cards=new Map(state.cards.map(card=>[card.id,card]));
 const accounts=new Map(state.accounts.map(account=>[account.id,account]));
 const entries=new Map(state.entries.map(entry=>[entry.id,entry]));
 const findAdvance=advanceReferenceLookup(state.entries);
 const cashPlans=new Map((state.cashPlans||[]).filter(plan=>plan.status==='confirmed').map(plan=>[plan.postingId,plan]));
 const fixedPlans=new Map(state.plans.filter(plan=>plan.status==='confirmed').map(plan=>[plan.entryId,plan]));
 const billByMonth=new Map(state.bills.map(bill=>[bill.cardId+':'+bill.month,bill]));
 const projectedBills=new Map((summary?.cards||[]).flatMap(card=>card.bills.map(bill=>[bill.id,bill])));
 const journalBySource=new Map(), cancellations=new Map();
 for(const posting of state.journal){
  if(!posting.reversal){
   if(!journalBySource.has(posting.source))journalBySource.set(posting.source,[]);
   journalBySource.get(posting.source).push(posting);
  }else{
   const source=posting.source.replace(/^undo:/,'');
   const old=cancellations.get(source);
   if(!old||old.date<=posting.date)cancellations.set(source,posting);
  }
 }
 function addCancellation(id,source,origin){
  const reversed=cancellations.get(source);
  if(!reversed)return;
  add({id:transactionKey('undo',id),type:'cancellation',status:'cancelled',date:reversed.date,
   name:origin.name+'の取消',amount:origin.amount,payments:origin.payments,parts:origin.parts,
   memo:reversed.reason,related:[origin.id]});
  origin.related.push(transactionKey('undo',id));
 }
 for(const entry of state.entries){
  const entryId=transactionKey('entry',entry.id);
  const billingMonth=entry.csvBilling?.month||entry.dueDate?.slice(0,7);
  const bill=billByMonth.get(entry.payment+':'+billingMonth);
  const original=entry.type==='recovery'?findAdvance(entry.linkedAdvanceId):entries.get(entry.relatedEntryId);
  const type=entry.type==='expense'?(cards.has(entry.payment)?'card':
   accounts.get(entry.payment)?.kind==='cash'?'cash':accounts.has(entry.payment)?'bank':'expense'):entry.type;
  const row={
   id:entryId,entryId:entry.id,type,date:entry.date,dateKind:entry.type==='refund'?'返金日':cards.has(entry.payment)?'利用日':entry.type==='income'||entry.type==='recovery'?'入金日':
    type==='bank'?'出金・引落日':'取引日',
   name:[entry.purchase,entry.merchant||entry.memo].filter(Boolean).join(' ／ ')||entry.splits.map(part=>part.category).join('・'),
   amount:entry.amount,status:entry.void?'cancelled':entry.ledgerIncluded?'actual':'history',
   payments:[entry.payment],parts:entry.splits,memo:[entry.memo,entry.counterparty].filter(Boolean).join(' ／ '),
   spendingKind:entry.spendingKind,billingMonth,billingPending:entry.csvBilling?.status==='pending',
   related:[...(original?[transactionKey('entry',original.id)]:[]),...(bill?[transactionKey('bill',bill.id)]:[])],
   impact:entry.void?{}:{...ordinaryEntryImpact(entry),
    advance:type==='advance'?entry.amount:0,recovery:type==='recovery'?entry.amount:0},
  };
  const cash=cashPlans.get(entry.id),fixed=fixedPlans.get(entry.id);
  if(cash)row.action={type:'cashPlan',id:cash.id};
  else if(fixed)row.action={type:'plan',id:fixed.id};
  else row.action={type:'entry',id:entry.id};
  if(type==='advance')row.advanceId=entry.id;
  if(type==='recovery'&&original?.type==='advance')row.advanceId=original.id;
  if(entry.void)addCancellation(entry.id,'entry:'+entry.id,row);
  add(row);
 }
 for(const transfer of state.transfers){
  const plan=cashPlans.get(transfer.id);
  const row={
   id:transactionKey('transfer',transfer.id),type:'transfer',date:transfer.date,dateKind:'振替日',name:transfer.reason||'口座間振替',memo:transfer.reason,
   amount:transfer.amount,status:transfer.void?'cancelled':'actual',payments:[transfer.from,transfer.to],
   related:[],action:plan?{type:'cashPlan',id:plan.id}:{type:'transfer',id:transfer.id},
  };
  if(transfer.void)addCancellation(transfer.id,transfer.id,row);
  add(row);
 }
 for(const adjustment of state.adjustments||[]){
  const row={id:transactionKey('adjustment',adjustment.id),type:'adjustment',date:adjustment.date,
   name:'残高調整',amount:adjustment.actual-adjustment.expected,status:adjustment.void?'cancelled':'actual',
   payments:[adjustment.accountId],memo:adjustment.reason,related:[],action:{type:'adjustment',id:adjustment.id}};
  if(adjustment.void)addCancellation(adjustment.id,adjustment.id,row);
  add(row);
 }
 for(const bill of state.bills){
  const card=cards.get(bill.cardId), projection=projectedBills.get(bill.id);
  const posting=journalBySource.get(bill.source)?.find(item=>item.scope==='account');
  const confirmed=bill.status==='confirmed';
  add({id:transactionKey('bill',bill.id),type:'bill',date:confirmed&&posting?posting.date:bill.dueDate,
   dateKind:confirmed?'引落日':'引落予定日',name:(card?.name||bill.cardId)+' '+bill.month+'の引落',
   amount:confirmed?(posting?-posting.delta:bill.actual):(bill.actual??(projection?.forecast?.unknown?null:projection?.projected??null)),
   status:confirmed?'actual':bill.status==='cancelled'?'cancelled':'planned',
   payments:[confirmed&&posting?posting.target:card?.accountId,bill.cardId].filter(Boolean),
   memo:bill.reason,action:{type:'bill',id:bill.id}});
  const expense=confirmedBillExpense(bill);
  if(expense)add({id:transactionKey('bill-adjustment',bill.id),type:'adjustment',date:bill.dueDate,
   name:expense>0?'カード請求の手数料':'カード請求の返金調整',amount:expense,status:'actual',payments:[bill.cardId],
   memo:bill.adjustment.reason,parts:[{category:'カード調整'}],related:[transactionKey('bill',bill.id)],impact:{expense}});
 }
 // Older bill postings can remain after cancellation and re-confirmation.
 for(const [source,postings] of journalBySource){
  if(!source.startsWith('payment:')||!cancellations.has(source))continue;
  const billId=source.slice(8,source.lastIndexOf(':'));
  const bank=postings.find(item=>item.scope==='account'),card=postings.find(item=>item.scope==='card');
  if(!bank)continue;
  const row={id:transactionKey('bill-history',source),type:'bill',date:bank.date,dateKind:'引落日',
   name:(cards.get(card?.target)?.name||'カード')+'の引落',amount:-bank.delta,status:'cancelled',
   payments:[bank.target,card?.target].filter(Boolean),related:[transactionKey('bill',billId)]};
  addCancellation(source,source,row);
  add(row);
 }
 for(const plan of state.plans.filter(plan=>plan.status!=='confirmed')){
  add({id:transactionKey('plan',plan.id),type:cards.has(plan.payment)?'card':'bank',date:plan.dueDate,
   dateKind:'予定日',name:plan.name,amount:plan.amount,status:plan.status==='planned'?'planned':plan.status==='excluded'?'history':'cancelled',
   payments:[plan.payment],parts:[plan],countable:plan.status!=='excluded',action:{type:'plan',id:plan.id},
   related:plan.entryId?[transactionKey('entry',plan.entryId)]:[]});
 }
 for(const plan of (state.cashPlans||[]).filter(plan=>plan.status!=='confirmed')){
  add({id:transactionKey('cash-plan',plan.id),type:plan.kind==='transfer'?'transfer':'income',date:plan.date,
   dateKind:'予定日',name:plan.name,amount:plan.amount,status:plan.status==='planned'?'planned':'cancelled',
   payments:[plan.from,plan.to].filter(Boolean),parts:plan.kind==='income'?[plan]:[],
   memo:plan.memo,action:{type:'cashPlan',id:plan.id}});
 }
 for(const plan of state.cardPurchasePlans||[]){
  if(plan.status!=='planned'&&plan.status!=='cancelled')continue;
  add({id:transactionKey('card-plan',plan.id),type:'card',date:plan.useDate,
   dateKind:'利用予定日',name:plan.name,amount:plan.amount,status:plan.status,payments:[plan.cardId],
   related:billByMonth.has(plan.cardId+':'+plan.month)?[transactionKey('bill',billByMonth.get(plan.cardId+':'+plan.month).id)]:[],
   action:{type:'cardPlan',id:plan.id}});
 }
 for(const settlement of state.advanceSettlements||[]){
  for(const item of settlement.items){
   const original=entries.get(item.id),related=[transactionKey('entry',item.id)];
   const cancelled=!!settlement.cancellation;
   const common={date:settlement.date,dateKind:'精算日',status:cancelled?'cancelled':'actual',advanceId:item.id,parts:original?.splits||[],
    memo:[original?.purchase,original?.merchant,original?.memo,original?.counterparty].filter(Boolean).join(' ／ ')};
   const id=settlement.id+':'+item.id;
   if(item.received)add({...common,id:transactionKey('recovery',id),type:'recovery',name:'立替回収',
    amount:item.received,payments:settlement.accountId?[settlement.accountId]:[],related:[...related],impact:cancelled?{}:{recovery:item.received}});
   if(item.waived)add({...common,id:transactionKey('waiver',id),type:'waiver',name:'差額免除',
    amount:item.waived,related:[...related],impact:cancelled?{}:{expense:item.waived,waived:item.waived}});
   if(cancelled)add({id:transactionKey('settlement-undo',id),type:'cancellation',status:'cancelled',
    date:settlement.cancellation.date,dateKind:'取消日',name:'立替精算の取消',advanceId:item.id,
    memo:settlement.cancellation.reason,related:[...related,...(item.received?[transactionKey('recovery',id)]:[]),...(item.waived?[transactionKey('waiver',id)]:[])]});
  }
 }
 const byId=new Map(rows.map(row=>[row.id,row]));
 for(const row of rows)for(const id of row.related){
  const other=byId.get(id);
  if(other&&!other.related.includes(row.id))other.related.push(row.id);
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}

export function monthlyTransactions(rows,month,asOf){
 const breakdown={income:[],expense:[],balance:[],advance:[],recovery:[],outstanding:[]};
 const open=new Map();
 const cutoff=month>asOf.slice(0,7)?asOf:month===asOf.slice(0,7)?asOf:month+'-31';
 for(const row of rows){
  const {income,expense,advance,recovery,waived}=row.impact;
  if(row.advanceId&&row.date<=cutoff){
   const item=open.get(row.advanceId)||{paid:0,cleared:0};
   if(advance){item.row=row;item.paid+=advance;}
   item.cleared+=(recovery||0)+(waived||0);
   open.set(row.advanceId,item);
  }
  if(!row.date.startsWith(month))continue;
  for(const [kind,value] of Object.entries({income,expense,advance,recovery,balance:(income||0)-(expense||0)})){
   if(value)breakdown[kind].push({row,value});
  }
 }
 for(const item of open.values()){
  if(item.row&&item.paid>item.cleared)breakdown.outstanding.push({row:item.row,value:item.paid-item.cleared});
 }
 return {breakdown,totals:Object.fromEntries(Object.entries(breakdown).map(([key,items])=>[key,items.reduce((total,item)=>total+item.value,0)]))};
}

export function filterTransactions(rows,filters,paymentName){
 const words=normalize(filters.search).split(/\s+/).filter(Boolean);
 const rawAmount=normalize(filters.amount).replaceAll(',','').replace(/円$/,'');
 const amount=rawAmount===''?null:Number(rawAmount);
 return rows.filter(row=>{
  if(filters.month&&!row.date.startsWith(filters.month)||filters.from&&row.date<filters.from||filters.to&&row.date>filters.to)return false;
  if(amount!==null&&(row.amount===null||Math.abs(row.amount)!==Math.abs(amount)))return false;
  if(filters.kind&&row.type!==filters.kind||filters.status&&row.status!==filters.status)return false;
  if(filters.payment&&!row.payments.includes(filters.payment))return false;
  if(filters.category&&!row.parts.some(part=>part.category===filters.category||part.originalClassification?.category===filters.category))return false;
  if(filters.person&&!row.parts.some(part=>filters.person==='$unset'?!part.person:part.person===filters.person))return false;
  if(filters.unorganized&&(!row.parts.length||!row.parts.some(isUnclassified)))return false;
  const text=normalize([row.name,row.memo,row.spendingKind,...row.payments.map(paymentName),
   ...row.parts.flatMap(part=>[part.category,part.middle,part.person,part.originalClassification?.category])].filter(Boolean).join(' '));
  return words.every(word=>text.includes(word));
 });
}

// Similar transactions are candidates for review, never proof of identity.
export function planActualCandidates(state, kind, input) {
 const {date, amount, from, to} = input;
 const near = item => Math.abs(Date.parse(item.date) - Date.parse(date)) <= 7 * 86400000;
 const cashLinks = new Set((state.cashPlans || []).filter(p => p.status === 'confirmed').map(p => p.postingId));
 const fixedLinks = new Set(state.plans.filter(p => p.status === 'confirmed' || p.status === 'excluded').map(p => p.entryId));
 const savingsLinks = new Set((state.savingsGoalEvents || []).map(event => kind === 'transfer' ? event.transferId : event.entryId));
 if (kind === 'transfer') return state.transfers.filter(t => !t.void && t.from === from && t.to === to &&
  t.amount === amount && near(t) && !cashLinks.has(t.id) && !savingsLinks.has(t.id));
 return state.entries.filter(e => !e.void && e.ledgerIncluded && e.type === kind &&
  e.payment === to && e.amount === amount && near(e) &&
  !(e.relatedEntryId || e.savingsKind) && !cashLinks.has(e.id) && !fixedLinks.has(e.id) && !savingsLinks.has(e.id));
}
