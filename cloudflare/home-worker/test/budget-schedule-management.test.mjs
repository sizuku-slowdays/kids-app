import test from 'node:test';
import assert from 'node:assert/strict';
import {accountBalance,applyBudgetCommand,budgetSummary,cardBalance,missingBudgetMonths,newBudget} from '../src/budget-core.js';
import {budgetCalendarItems,deliverBudgetCalendar} from '../src/budget-calendar.ts';

const today='2026-12-17';
let serial=0;
const operate=(state,type,data)=>applyBudgetCommand(state,{type,data},{today,eventId:'step06-test-'+(++serial)});
const schedule=(frequency='monthly',months=[])=>({start:'2026-12',frequency,months});
function started(){
 let s=newBudget();
 for(const id of ['pink','visa'])s=operate(s,'card.configure',{id,accountId:'bank-0',closingDay:20,paymentDay:17,monthOffset:1});
 return operate(s,'start',{startDate:'2026-11-01',confirm:true,
  accounts:[{id:'bank-0',amount:50000},{id:'bank-1',amount:10000},{id:'cash',amount:5000}],
  cards:[{id:'pink',amount:0},{id:'visa',amount:0}]});
}
const generate=(s,month)=>operate(s,'plans.generate',{month});
const submit=(s,p,input={})=>operate(s,'plans.confirm',{items:[{id:p.id,version:p.version,reconcile:true,...input}]});
const income={id:'salary',name:'月給',category:'給与',budgetKey:'salary',amount:10000,day:12,payment:'bank-0',schedule:schedule()};
const fee={id:'shop',name:'通信費',category:'通信・サブスク',amount:1000,day:12,payment:'bank-0',schedule:schedule('alternate')};

test('recurrence is anchored across years and does not post or generate twice',()=>{
 let s=operate(operate(started(),'incomeRule.save',income),'rule.save',fee);
 for(const month of ['2026-12','2027-01','2027-02'])s=generate(s,month);
 assert.equal(s.plans.filter(p=>p.ruleId===fee.id).length,2);
 assert.equal(s.cashPlans.length,3);
 assert.equal(s.cashPlans[1].date,'2027-01-12');
 assert.deepEqual(generate(s,'2026-12'),s);
 assert.deepEqual(s.journal,[]);
 assert.equal(accountBalance(s,'bank-0',today),50000);
 const future=budgetSummary(s,today,'2026-12','date',{accountMonth:'2027-01'});
 assert.equal(future.accountMonth.accounts.find(a=>a.id==='bank-0').totals.income,10000);
});
test('monthly override, skips, rate changes, pause and end preserve the posted month',()=>{
 let s=operate(started(),'rule.save',fee);
 s=generate(generate(s,'2026-12'),'2027-02');
 const [past,future]=s.plans;
 s=submit(s,past,{date:'2026-12-14'});
 s=operate(s,'schedule.rate',{id:fee.id,kind:'fixed',month:'2027-02',amount:1700});
 let plan=s.plans.find(p=>p.id===future.id);
 assert.equal(plan.amount,1700);
 s=operate(s,'plan.edit',{id:plan.id,version:plan.version,amount:1250,dueDate:'2027-02-15',monthEdit:true});
 plan=s.plans.find(p=>p.id===future.id);
 s=operate(s,'schedule.skip',{kind:'fixed',id:plan.id,version:plan.version});
 plan=s.plans.find(p=>p.id===future.id);
 assert.equal(plan.skipReason,'manual');
 assert.equal(budgetCalendarItems(s).some(item=>item.id===plan.id),false);
 s=operate(s,'schedule.skip',{kind:'fixed',id:plan.id,version:plan.version,resume:true});
 s=operate(s,'rule.save',{...fee,enabled:false});
 assert.equal(s.plans[1].skipReason,'rule');
 s=operate(s,'rule.save',{...fee,enabled:true});
 assert.equal(s.plans[1].status,'planned');
 assert.equal(s.plans[1].amount,1250);
 s=operate(s,'rule.save',{...fee,schedule:{...fee.schedule,end:'2027-01'}});
 assert.equal(s.plans[1].skipReason,'rule');
 assert.equal(s.plans[0].status,'confirmed');
 assert.equal(s.entries[0].amount,1000);
});
test('cash salary posts on the received day and is used once in the following budget',()=>{
 let s=generate(operate(started(),'incomeRule.save',income),'2026-12');
 const p=s.cashPlans[0];
 s=operate(s,'cashPlan.confirm',{id:p.id,version:p.version,reconcile:true,date:'2026-12-16',amount:11000,to:'bank-1'});
 const entry=s.entries.find(e=>e.id===s.cashPlans[0].postingId);
 assert.deepEqual([entry.date,entry.settleMonth,entry.amount,entry.payment],['2026-12-16','2027-01',11000,'bank-1']);
 assert.equal(accountBalance(s,'bank-1',today),21000);
 const summary=budgetSummary(s,today);
 const rows=summary.cardBudget.incomes.filter(row=>row.id==='salary');
 assert.equal(rows.length,1);
 assert.equal(rows[0].amount,11000);
 assert.equal(rows[0].embedded,11000);
 assert.throws(()=>operate(s,'cashPlan.confirm',{id:p.id,version:p.version}),/更新/);
 s=operate(s,'cashPlan.undo',{id:p.id,version:s.cashPlans[0].version});
 assert.equal(accountBalance(s,'bank-1',today),10000);
 assert.equal(s.cashPlans[0].status,'planned');
});
test('selected child benefit months alternate without emitting two inflows',()=>{
 let s=operate(started(),'incomeRule.save',{...income,id:'child',name:'児童手当',budgetKey:'child',day:28,
  schedule:schedule('selected',[2,4,6,8,10,12])});
 s=operate(s,'incomeRule.save',{...income,id:'support',name:'児童扶養手当',budgetKey:'support',day:28,
  schedule:schedule('selected',[1,3,5,7,9,11])});
 s=generate(generate(s,'2026-12'),'2027-01');
 assert.deepEqual(s.cashPlans.map(p=>[p.month,p.budgetKey]),[['2026-12','child'],['2027-01','support']]);
 assert.deepEqual(missingBudgetMonths(s,today),[]);
 const january=budgetSummary(s,today,'2027-01','date',{accountMonth:'2027-01'});
 assert.equal(january.accountMonth.accounts.find(a=>a.id==='bank-0').totals.income,10000);
});
test('linking a manual bank expense, CSV card use, manual income or transfer needs explicit choice and never posts twice',()=>{
 let s=operate(operate(started(),'rule.save',fee),'rule.save',{...fee,id:'card-fee',payment:'pink'});
 s=generate(s,'2026-12');
 s=operate(s,'entry.add',{id:'manual-bank',type:'expense',bankEntry:true,payment:'bank-0',date:today,amount:1000});
 s=operate(s,'csv.import',{cardId:'pink',statementMonth:'2027-01',confirm:true,rows:[{key:'a'.repeat(64),date:today,
  signedAmount:1000,merchant:'通信サービス',action:'add',separate:true,category:'通信・サブスク',paymentMonth:'1月'}]});
 const [fixed,card]=s.plans;
 const initial=s.journal;
 assert.throws(()=>submit(s,fixed,{date:today}),/照合/);
 s=submit(s,fixed,{date:today,existingId:'manual-bank'});
 s=submit(s,card,{date:today,existingId:s.entries.find(e=>e.csvImported).id});
 assert.deepEqual(s.journal,initial);
 assert.equal(cardBalance(s,'pink',today),1000);
 assert.equal(budgetSummary(s,today).expense,2000);
 s=operate(s,'plan.undo',{id:fixed.id});
 assert.equal(s.entries.find(e=>e.id==='manual-bank').void,false);
 s=operate(s,'entry.add',{id:'manual-income',type:'income',payment:'bank-0',date:today,amount:500});
 s=operate(s,'cashPlan.save',{id:'income-test',kind:'income',to:'bank-0',date:today,amount:500,name:'入金'});
 s=operate(s,'cashPlan.confirm',{id:'income-test',version:1,date:today,reconcile:true,existingId:'manual-income'});
 s=operate(s,'transfer',{from:'bank-0',to:'cash',amount:300,date:today});
 const transfer=s.transfers.at(-1);
 s=operate(s,'cashPlan.save',{id:'transfer-test',kind:'transfer',from:'bank-0',to:'cash',date:today,amount:300,name:'現金へ'});
 const count=s.journal.length;
 s=operate(s,'cashPlan.confirm',{id:'transfer-test',version:1,date:today,reconcile:true,existingId:transfer.id});
 assert.equal(s.journal.length,count);
 assert.equal(budgetSummary(s,today).income,500);
});
test('card settlement reconciles a recorded bank withdrawal and reverses without duplicating expense or cash',()=>{
 let s=generate(started(),'2026-12');
 s=operate(s,'entry.add',{id:'charge',payment:'pink',date:'2026-11-15',amount:1000});
 s=operate(s,'entry.add',{id:'paid',payment:'bank-1',bankEntry:true,date:today,amount:1000});
 const bill=s.bills.find(b=>b.cardId==='pink');
 const input={id:bill.id,version:bill.version,date:today,accountId:'bank-1',reconcile:true,existingId:'paid'};
 s=operate(s,'bill.confirm',input);
 assert.equal(accountBalance(s,'bank-1',today),9000);
 assert.equal(cardBalance(s,'pink',today),0);
 assert.equal(budgetSummary(s,today).expense,0);
 assert.throws(()=>operate(s,'bill.confirm',input),/確定済み/);
 s=operate(s,'bill.undo',{id:bill.id});
 assert.equal(accountBalance(s,'bank-1',today),9000);
 assert.equal(cardBalance(s,'pink',today),1000);
 assert.equal(budgetSummary(s,today).expense,1000);
});
test('a budget command only dispatches notifications for its own changed revision',async()=>{
 let bindArgs;
 const DB={prepare(sql){assert.match(sql,/owner_id=\? AND version=\?/);return {bind(...args){bindArgs=args;return this;},
  async all(){return {results:[]};}};}};
 await deliverBudgetCalendar({DB,BUDGET_CALENDAR_ENABLED:'1',NOTIFICATION_SERVICE:{fetch(){throw Error('no rows');}}},{owner:'owner',revision:150});
 assert.deepEqual(bindArgs,['owner',150]);
});

test('existing configured income and monthly overrides can be adopted once without entering the values again',()=>{
 const base=started();
 base.incomeOutlook={rules:[{...income,id:'salary',accountId:'bank-0',frequency:'monthly',receiptOffset:-1,enabled:true}],
  months:{'2027-01':{salary:{date:'2026-12-15',amount:9750}}}};
 const state=operate(base,'incomeRule.adoptOutlook',{});
 assert.equal(state.incomeRules.length,1);
 assert.equal(state.cashPlans[0].date,'2026-12-15');
 assert.equal(state.cashPlans[0].amount,9750);
 assert.equal(state.cashPlans[0].month,'2026-12');
 assert.deepEqual(operate(state,'incomeRule.adoptOutlook',{}),state);
 assert.equal(generate(state,'2026-12').cashPlans.length,1);
 assert.equal(accountBalance(state,'bank-0',today),50000);
});

test('ambiguous CSV and recurring card charges are flagged without stacking their amounts in the provisional bill',()=>{
 let s=operate(started(),'csv.import',{cardId:'pink',statementMonth:'2027-01',confirm:true,rows:[{key:'b'.repeat(64),
  date:'2026-12-12',signedAmount:1000,merchant:'同額の登録済み取引',action:'add',category:'その他',paymentMonth:'1月'}]});
 s=operate(s,'rule.save',{...fee,id:'recurring-card',payment:'pink'});
 s=generate(generate(s,'2026-12'),'2027-01');
 const bill=budgetSummary(s,today).cards.find(c=>c.id==='pink').bills.find(b=>b.month==='2027-01');
 assert.equal(bill.projected,1000);
 assert.equal(bill.forecast.review,true);
 assert.equal(s.plans.find(p=>p.ruleId==='recurring-card').status,'planned');
});
