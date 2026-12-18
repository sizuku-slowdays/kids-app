import {budgetTransactions, monthlyTransactions} from '../public/apps/household-budget/transactions.js';
import {projectAccountMonth} from './budget-account-month.js';
import {incomeDefaults, incomeKind} from './budget-card-budget.js';
import {shiftBillingMonth} from './budget-forecast.js';

const monthOf = value => value?.slice(0,7);
const sum = (items, value = item => item.amount) => items.reduce((total,item)=>total+value(item),0);

export function annualYearBounds(state, asOf){
 const current=Number(asOf.slice(0,4));
 const years=[state.startDate,...state.entries.map(entry=>entry.date),
  ...state.journal.map(line=>line.date),...state.bills.map(bill=>bill.month),
  ...state.accounts.map(account=>account.openingDate)].filter(Boolean).map(value=>Number(value.slice(0,4)));
 return {min:Math.max(2000,years.reduce((a,b)=>Math.min(a,b),current)),max:Math.min(2100,current+1)};
}

function expenseParts(row, value){
 const parts=row.parts;
 if(!parts.length)return [{category:'未分類',amount:value}];
 if(row.type!=='waiver')return parts.map(part=>({...part,amount:(part.amount??Math.abs(value))*Math.sign(value)}));
 let remaining=value;
 let weight=sum(parts);
 return parts.map(part=>{
  const amount=weight===part.amount?remaining:Number(BigInt(remaining)*BigInt(part.amount)/BigInt(weight));
  remaining-=amount;
  weight-=part.amount;
  return {...part,amount};
 });
}

export function annualOverview(state, outlook, accounts, cards, funds, savings, asOf, year){
 const all=budgetTransactions(state,{cards}).filter(row=>row.date<=asOf);
 const entries=new Map(state.entries.map(entry=>[entry.id,entry]));
 const fixed=new Set(state.plans.filter(item=>item.status==='confirmed'||item.status==='excluded')
  .map(item=>item.entryId||item.recordedEntryId).filter(Boolean));
 const incomePlans=new Map((outlook.cashPlans||[]).map(plan=>[plan.id,plan]));
 const incomePostings=new Map((state.cashPlans||[]).filter(plan=>plan.status==='confirmed').map(plan=>[plan.postingId,plan]));
 const imported=new Set(Object.values(state.csvImports||{}));
 const billActuals=new Map(all.filter(row=>row.type==='bill'&&row.status==='actual').map(row=>[row.action?.id,row]));
 const minActivity=[state.startDate,...all.filter(row=>row.status==='actual'||row.status==='history'&&row.countable!==false).map(row=>row.date)]
  .filter(Boolean).sort()[0];
 const isFixed=entry=>entry&&(fixed.has(entry.id)||entry.legacyIds?.some(id=>fixed.has(id)));
 const incomeGroup=(source, row)=>{
  const linked=incomePostings.get(source?.id);
  return ({salary:'salary',child:'child',support:'support',maintenance:'maintenance'})[linked?.budgetKey]||
   incomeKind({name:row.name,memo:source?.memo,splits:row.parts});
 };
 const actualSalaries=all.filter(row=>row.status==='actual'&&row.impact.income&&incomeGroup(entries.get(row.entryId),row)==='salary');
 const salaryRule=(state.incomeOutlook?.rules||incomeDefaults).find(rule=>rule.id==='salary');
 const salaryBudgetMonth=date=>shiftBillingMonth(monthOf(date),-(salaryRule?.receiptOffset??-1));
 const plans=funds.rows.filter(row=>row.kind==='income'&&row.date>=asOf);
 const result=[];
 for(let index=1;index<=12;index++){
  const month=year+'-'+String(index).padStart(2,'0');
  const current=month===monthOf(asOf);
  const future=month>monthOf(asOf);
  const coverage=future?'future':!minActivity||minActivity>month+'-31'?'missing':current?'partial':'actual';
  const {breakdown,totals}=monthlyTransactions(all,month,asOf);
  const groups=new Map();
  const add=(id,name,amount,ref, parent=null)=>{
   const group=groups.get(id)||{id,name,amount:0,refs:[],parent};
   group.amount+=amount;
   if(ref&&!group.refs.includes(ref))group.refs.push(ref);
   groups.set(id,group);
  };
  for(const {row,value} of breakdown.income){
   const kind=incomeGroup(entries.get(row.entryId),row);
   const name={salary:'給与',child:'児童手当',support:'児童扶養手当',benefit:'その他の手当',maintenance:'養育費',other:'その他収入'}[kind]||'その他収入';
   add('income:'+kind,name,value,row.id);
  }
  for(const {row,value} of breakdown.expense){
   const linked=entries.get(row.entryId)||entries.get(row.advanceId);
   for(const part of expenseParts(row,value)){
    const kind=isFixed(linked)?'fixed':['特別費','特別支出'].includes(part.category)?'special':'variable';
    add('expense:'+kind,{fixed:'固定費',variable:'変動費',special:'特別支出'}[kind],part.amount,row.id);
    const category=part.category||'未分類',middle=part.middle||'中分類なし';
    add('category:'+category,category,part.amount,row.id);
    add('middle:'+JSON.stringify([category,middle]),middle,part.amount,row.id,'category:'+category);
    add('person:'+(part.person||''),part.person||'対象者未設定',part.amount,row.id);
   }
   add('spending:'+(linked?.spendingKind||''),linked?.spendingKind||'支出区分未設定',value,row.id);
  }
  const monthPlans=plans.filter(item=>monthOf(item.date)===month);
  const incomeReviews=[...funds.overdueIncome,...funds.duplicateIncome].filter(item=>monthOf(item.date)===month)
   .map(({id,name,date,amount,to})=>({id,name,date,amount,to,review:true}));
  const salaryBudget=actualSalaries.filter(row=>salaryBudgetMonth(row.date)===month);
  const salaryPlanned=plans.filter(row=>{
   const plan=incomePlans.get(row.id);
   return (plan?.budgetKey==='salary'||incomeKind({...plan,name:row.name})==='salary')&&salaryBudgetMonth(row.date)===month;
  });
  const ledger=projectAccountMonth(outlook,accounts,cards,funds.rows,savings.holdings,asOf,month);
  const accountRows=ledger.map(item=>{
   const posted=item.transactions.filter(row=>row.status==='posted');
   const known=item.monthEnd!==null;
   return {id:item.id,opening:item.opening,recordedOpening:item.recordedOpening,end:item.monthEnd,carry:item.monthEnd,
    in:known?sum(posted.filter(row=>row.delta>0),row=>row.delta):null,
    out:known?-sum(posted.filter(row=>row.delta<0),row=>row.delta):null,
    plannedIn:item.totals.income+item.totals.transferIn,plannedOut:item.totals.payments+item.totals.transferOut,
    state:known?item.incomplete||item.unknownPayment?'review':current||future?'forecast':'actual':'missing',
    transactions:item.transactions.map(({id,date,delta,balance,status,source,reason,name,kind,from,to,reversal,unknown,review,uncertain,overdue,originalDate})=>
     ({id,date,delta,balance,status,source,reason,name,kind,from,to,reversal,unknown,review,uncertain,overdue,originalDate}))};
  });
  const cardRows=cards.filter(card=>['pink','visa'].includes(card.id)).map(card=>{
   const used=all.filter(row=>monthOf(row.date)===month&&row.entryId&&row.status!=='cancelled'&&row.payments.includes(card.id));
   const cardSigned=row=>row.type==='refund'?-row.amount:row.amount;
   const pending=used.filter(row=>row.billingPending||entries.get(row.entryId)?.cardProvisional&&!imported.has(row.entryId));
   const bills=card.bills.filter(bill=>bill.status!=='cancelled'&&bill.month===month);
   const confirmed=bills.filter(bill=>bill.actual!=null);
   const unconfirmed=bills.filter(bill=>bill.actual==null);
   const matched=card.bills.flatMap(bill=>{
    const actual=billActuals.get(bill.id);
    return monthOf(actual?.date)===month?[actual]:[];
   });
   return {id:card.id,used:used.length||(!current&&!future&&coverage==='actual')?sum(used,cardSigned):null,
    useRefs:used.map(row=>row.id),pending:pending.length?sum(pending,cardSigned):null,pendingRefs:pending.map(row=>row.id),
    confirmed:confirmed.length?sum(confirmed,bill=>bill.actual):null,
    unconfirmed:unconfirmed.some(bill=>!bill.forecast.unknown)?sum(unconfirmed,bill=>bill.projected):null,
    unknown:unconfirmed.some(bill=>bill.forecast.unknown),bills:bills.map(bill=>({id:bill.id,month:bill.month,date:bill.dueDate,
     amount:bill.actual??(bill.forecast.unknown?null:bill.projected),confirmed:bill.actual!=null,
     refs:bill.forecast.entries.map(entry=>'entry:'+entry.id),review:bill.forecast.review,virtual:!!bill.virtual})),
    paid:matched.length?sum(matched):null,paidRefs:matched.map(row=>row.id)};
  });
  result.push({month,coverage,totals,refs:Object.fromEntries(['income','expense','balance'].map(key=>[key,breakdown[key].map(item=>item.row.id)])),
   groups:[...groups.values()],cards:cardRows,accounts:accountRows,
   incomePlans:monthPlans.map(({id,name,date,amount,to})=>({id,name,date,amount,to})),incomeReviews,
   salaryBudget:{amount:salaryBudget.length?sum(salaryBudget,row=>row.impact.income):null,refs:salaryBudget.map(row=>row.id),
    planned:salaryPlanned.map(({id,name,date,amount,to})=>({id,name,date,amount,to}))}});
 }
 return {year,asOf,...annualYearBounds(state,asOf),months:result,
  cards:cards.filter(card=>['pink','visa'].includes(card.id)).map(({id,name,accountId})=>({id,name,accountId})),
  accounts:accounts.map(({id,name,kind,hidden})=>({id,name,kind,hidden}))};
}
