import {advanceRecords,budgetTransactions,monthlyTransactions} from './transactions.js?v=20261217-step06';

export function budgetHomeView(state, summary, today){
 const funding=summary.accountMonth?.funding;
 if(!funding)return null;
 const month=funding.selected;
 const records=budgetTransactions(state,summary);
 const cashPlans=new Map((state.cashPlans||[]).map(plan=>[plan.id,plan]));
 const schedule=new Map();
 for(const account of funding.accounts)for(const item of account.transactions){
  if(item.status==='planned')schedule.set(item.kind+':'+item.id,item);
 }
 const scheduled=[...schedule.values()].sort((a,b)=>a.date.localeCompare(b.date));
 const income=scheduled.filter(item=>item.kind==='income');
 const spending=scheduled.filter(item=>item.kind==='plan');
 const bankIds=new Set(summary.accounts.filter(account=>account.kind==='bank').map(account=>account.id));
 const bankDebits=scheduled.filter(item=>bankIds.has(item.from)&&(item.kind==='plan'||item.kind==='bill'));
 const deadlines=funding.deadlines;
 const accountMap=new Map(summary.accounts.map(account=>[account.id,account]));
 const planSources=new Map([
  ...state.bills.map(bill=>['bill:'+bill.id,bill]),
  ...state.plans.map(plan=>['plan:'+plan.id,plan]),
  ...[...cashPlans.values()].map(plan=>[plan.kind+':'+plan.id,plan]),
  ...scheduled.map(item=>[item.kind+':'+item.id,item]),
 ]);
 const reviews=new Map();
 function add(issue){
  const source=planSources.get(issue.kind+':'+issue.id);
  const date=source?.originalDate||source?.dueDate||source?.date||issue.date;
  if(date?.slice(0,7)>month)return;
  if(issue.kind==='reserve'&&issue.id>month)return;
  if(issue.kind==='card'&&issue.accountId&&accountMap.get(issue.accountId)?.balance===null&&issue.message.includes('残高')){
   // The direct account reminder already offers the opening-balance form.
   return;
  }
  const key=issue.kind+':'+issue.id;
  const reason=issue.message;
  const previous=reviews.get(key);
  if(previous){
   if(!previous.reasons.includes(reason))previous.reasons.push(reason);
   return;
  }
  const affected=deadlines.find(due=>due.related.some(item=>item.id===issue.id)||due.id===(issue.accountId||issue.id));
  reviews.set(key,{...issue,date,priority:affected?.date||date||'9999-12-31',reasons:[reason],impact:affected?.additional??0,
   amount:issue.amount??source?.actual??(source?.unknown?null:source?.amount??null)});
 }
 funding.reviews.forEach(add);
 for(const rule of state.rules.filter(rule=>rule.needsReview&&rule.enabled!==false)){
  add({kind:'rule',id:rule.id,name:rule.name,message:'固定費の金額・終了条件を確認'});
 }
 for(const [id,term] of Object.entries(summary.installments||{})){
  if(!term.outside?.some(period=>period<=month))continue;
  const rule=state.rules.find(rule=>rule.id===id);
  if(rule)add({kind:'rule',id,name:rule.name,message:'終了条件と残っている予定を確認'});
 }
 for(const advance of advanceRecords(state)){
  if(advance.status==='cancelled'||!advance.outstanding)continue;
  add({kind:'advance',id:advance.entry.id,name:advance.entry.counterparty||'立替',message:'未回収の立替',amount:advance.outstanding});
 }
 return {month,funding,records,monthly:monthlyTransactions(records,month,today),income,spending,bankDebits,scheduled,
  reviews:[...reviews.values()].sort((a,b)=>a.priority.localeCompare(b.priority)||b.impact-a.impact||
   (b.amount??0)-(a.amount??0)||a.name.localeCompare(b.name,'ja'))};
}
