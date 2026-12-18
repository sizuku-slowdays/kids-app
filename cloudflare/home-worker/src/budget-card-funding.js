import {shiftBillingMonth} from './budget-forecast.js';
import {fundingView} from './budget-funding.js';

const sum = rows => rows.reduce((amount, row) => amount + row.amount, 0);

export function cardFunding(state, accounts, cards, funds, savings, purchases, asOf, through, purchaseDates, cycleFor) {
 const current = asOf.slice(0,7);
 const rakuten = cards.filter(card => ['pink','visa'].includes(card.id));
 const managed = new Set(accounts.filter(account => account.balance !== null).map(account => account.id));
 const imported = new Set(Object.values(state.csvImports || {}));
 const issues = [];
 const savingsNames=new Set([...savings.goals.map(goal=>goal.name),...savings.legacy.map(goal=>goal.purpose)]);
 const addIssue = (kind, id, name, message, amount = null) => issues.push({kind,id,name,message,amount});
 const schedule = funds.rows.filter(row => row.date.slice(0,7) <= through).map(row => ({...row}));
 const months = [];
 for(let month=current;month<=through;month=shiftBillingMonth(month,1)){
  const reserve = state.fundReserves?.[month];
  months.push({month,living:reserve?.living??null,carry:reserve?.carry??null,goals:reserve?.goals||[]});
  for(const goal of reserve?.goals||[])if(savingsNames.has(goal.name))addIssue('savings',goal.name,goal.name,'確保額と目的別積立の重複を確認',goal.amount);
  if(reserve?.living==null||reserve?.carry==null) addIssue('reserve',month,month+'の確保額','生活費・繰越確保額を設定');
 }
 for(const item of purchases.rows){
  if(item.covered)continue;
  const card=cards.find(card=>card.id===item.payment);
  const purchaseDate=item.date&&item.date<asOf?asOf:item.date;
  const cycle=card&&purchaseDate?cycleFor(card,purchaseDate):null;
  const relatedBill=cycle&&card.bills.find(bill=>bill.month===cycle.month&&bill.status==='planned');
  const date=purchaseDate&&(card?relatedBill?.dueDate||cycle?.dueDate:purchaseDate);
  if((date||item.date)?.slice(0,7)>through)continue;
  if(item.needsReview||item.amount==null||!date||!(card?managed.has(card.accountId):managed.has(item.payment))){
   addIssue('purchase',item.id,item.name,'購入予定の金額・日付・支払元・照合を確認',item.amount);
   continue;
  }
  schedule.push({kind:'plan',source:'purchase',id:item.id,name:item.name,date,amount:item.amount,from:card?.accountId||item.payment});
 }
 const cardData = rakuten.map(card => {
  if(card.opening==null) addIssue('card',card.id,card.name,'開始時のカード未払金を設定');
  const byMonth = new Map();
  const unsettled = [];
  for(const entry of state.entries){
   if(entry.void||entry.payment!==card.id||entry.date>asOf)continue;
   const isProvisional=!!entry.cardProvisional&&!imported.has(entry.id);
   const pending=entry.csvBilling?.status==='pending'||isProvisional;
   const amount=entry.type==='refund'?-entry.amount:entry.amount;
   const month=entry.date.slice(0,7);
   const used=byMonth.get(month)||{used:0,unconfirmed:0};
   used.used+=amount;
   if(pending||!entry.csvBilling&&!card.bills.some(bill=>bill.month===entry.dueDate?.slice(0,7)&&bill.actual!=null))used.unconfirmed+=amount;
   byMonth.set(month,used);
   const eligible=entry.ledgerIncluded||(entry.csvImported&&entry.csvBilling?.status==='pending');
   if(pending&&eligible)unsettled.push({id:entry.id,date:entry.date,name:entry.merchant||entry.memo,amount,billing:entry.csvBilling,
    dueDate:entry.dueDate||null,provisional:isProvisional});
   if(entry.csvBilling?.status==='pending'&&eligible&&(!entry.csvBilling.earliestMonth||entry.csvBilling.earliestMonth<=through)){
    addIssue('entry',entry.id,card.name+' '+(entry.merchant||entry.memo||entry.date),'請求月未確定。CSVまたは明細で確認',amount);
   }
   if(isProvisional&&entry.ledgerIncluded){
    const bill=card.bills.find(bill=>bill.status!=='cancelled'&&(bill.dueDate===entry.dueDate||bill.month===entry.dueDate?.slice(0,7)));
    if(!bill||bill.status==='confirmed'||bill.actual!=null||bill.appEstimate){
     addIssue('entry',entry.id,card.name+' '+(entry.merchant||entry.memo||entry.date),'仮登録と請求額の対応を確認',amount);
    }
   }
  }
  const bills=card.bills.filter(bill=>bill.status!=='cancelled'&&
   ((bill.actualDate||bill.dueDate).slice(0,7)<=through&&(bill.actualDate||bill.dueDate).slice(0,7)>=current||bill.status==='planned'&&bill.dueDate<asOf));
  return {id:card.id,name:card.name,accountId:card.accountId,byMonth,unsettled:[...unsettled].sort((a,b)=>b.date.localeCompare(a.date)),
   bills:bills.map(bill=>({id:bill.id,month:bill.month,dueDate:bill.actualDate||bill.dueDate,accountId:bill.actualAccountId||card.accountId,
    confirmed:bill.actual,projected:bill.forecast.unknown?null:bill.projected,status:bill.status,review:bill.forecast.review}))};
 });
 const candidates=purchaseDates.map(date=>rakuten.map(card=>{
  const cycle=cycleFor(card,date);
  const bill=card.bills.find(bill=>bill.month===cycle.month&&bill.status!=='cancelled');
  const rawDue=bill?.dueDate||cycle.dueDate;
  const dueDate=rawDue&&rawDue.slice(0,7)<=through?rawDue:null;
  const valid=!!dueDate&&dueDate>=date&&!!card.accountId&&bill?.status!=='confirmed';
  if(!valid)addIssue('card',card.id,card.name,'利用日 '+date+' の引落先・締め日・請求を確認');
  return {id:card.id,accountId:card.accountId,month:cycle.month,dueDate,valid};
 }));
 for(const candidate of candidates.flat().filter(card=>card.valid)){
  schedule.push({kind:'checkpoint',id:candidate.id,date:candidate.dueDate,amount:0});
 }
 // Forecasts and budgets use the same ordering and planned-payment reconciliation as STEP 07.
 const projectedFunds={...funds,rows:schedule};
 const views=accounts.map(account=>({...account,transactions:[]}));
 const outlook=fundingView(state,accounts,cards,projectedFunds,savings,views,asOf,through,through);
 const prepaid=fundingView(state,accounts,cards,projectedFunds,savings,views,asOf,through,through,{prefunded:true,monthlyReserves:months});
 for(const review of outlook.reviews){
  if(review.kind==='bill'||review.kind==='reserve')continue;
  if(review.kind==='account'&&accounts.find(account=>account.id===review.id)?.hidden&&
   !cards.some(card=>card.accountId===review.id)&&!schedule.some(item=>item.from===review.id||item.to===review.id))continue;
  // Income settings affect the estimate, but cannot create or consume pre-funded cash.
  addIssue(review.kind,review.id,review.name,review.message);
 }
 for(const bill of schedule.filter(row=>row.kind==='bill')){
  const card=cards.find(card=>card.bills.some(item=>item.id===bill.id));
  const source=card?.bills.find(item=>item.id===bill.id);
  const closingMonth=source&&shiftBillingMonth(source.month,-card.monthOffset);
  const closing=closingMonth&&cycleFor(card,closingMonth+'-01').closing;
  if(bill.review||bill.overdue||bill.uncertain&&((closing&&closing<asOf)||source?.appEstimate)){
   addIssue('bill',bill.id,bill.name,bill.review?'請求と明細を照合':bill.overdue?'引落結果を確認':'請求額を確定・確認',
    bill.unknown?null:bill.amount);
  }
 }
 if(rakuten.length!==2)addIssue('card','rakuten','楽天カード','PINK6464・VISA6325の設定を確認');
 for(const row of schedule.filter(row=>row.kind==='plan'&&!managed.has(row.from))){
  addIssue(row.source||'plan',row.id,row.name,'支払元の開始残高を設定',row.amount);
 }
 const distinctIssues=[...new Map(issues.map(issue=>[issue.kind+':'+issue.id+':'+issue.message,issue])).values()];
 const blocking=distinctIssues.some(issue=>!['income','incomeSettings','entries'].includes(issue.kind));
 const provisionalShortages=[...outlook.prior,...outlook.deadlines];
 const knownShortage=Math.max(0,outlook.householdShortfall??0,...provisionalShortages.map(item=>item.total));
 const capacity=(view,card)=>{
  const days=view.accounts.find(account=>account.id===card.accountId)?.futureDays.filter(day=>day.date>=card.dueDate);
  if(!card.valid||!days?.length)return null;
  return Math.max(0,Math.min(...days.map(day=>day.beforeIncome-day.reserved)));
 };
 const scenarios=purchaseDates.map((date,index)=>{
  const options=candidates[index].map(card=>{
   const amount=capacity(prepaid,card);
   const day=outlook.accounts.find(account=>account.id===card.accountId)?.futureDays.find(value=>value.date===card.dueDate);
   return {...card,beforeIncome:day?.beforeIncome??null,reserved:day?.reserved??null,used:cardData.find(item=>item.id===card.id).byMonth.get(date.slice(0,7))||{used:0,unconfirmed:0},
    eligible:amount>0,dayRoom:capacity(outlook,card)};
  });
  const estimated=options.map(card=>card.dayRoom).filter(amount=>amount>0);
  const safe=options.filter(card=>card.eligible).map(card=>capacity(prepaid,card));
  const prelim=managed.size?Math.max(0,Math.min(prepaid.householdRoom??0,...safe)):null;
  const provisional=managed.size?Math.max(0,Math.min(prepaid.householdRoomWithIncome??0,...estimated)):null;
  const protectedGap=prepaid.prior.length>0||prepaid.deadlines.length>0||prepaid.householdRoom<0;
  const usable=knownShortage>0?0:blocking||!managed.size?null:protectedGap||safe.length===0?0:prelim;
  const totals=options.reduce((total,card)=>({used:total.used+card.used.used,unconfirmed:total.unconfirmed+card.used.unconfirmed}),
   {used:0,unconfirmed:0});
  return {date,options,totals,usable,provisional:knownShortage>0?0:estimated.length?provisional:managed.size?0:null,
   shortages:provisionalShortages.map(({id,date,total,related})=>({id,date,total,related})),conditional:protectedGap};
 });
 return {asOf,through,scenarios,opening:accounts.filter(account=>account.balance!==null).map(({id,balance})=>({id,balance})),
  cardData:cardData.map(({byMonth,...card})=>card),issues:distinctIssues,months,
  schedule:schedule.filter(row=>row.kind!=='checkpoint'),budgetReserve:prepaid.reserveBudget,savings:{held:savings.reserved,plans:savings.plans.filter(plan=>plan.period<=through)},
  shortage:knownShortage,householdShortfall:outlook.householdShortfall};
}
