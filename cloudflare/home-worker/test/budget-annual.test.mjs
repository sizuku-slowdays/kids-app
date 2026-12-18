import assert from 'node:assert/strict';
import test from 'node:test';
import {applyBudgetCommand,budgetSummary,newBudget} from '../src/budget-core.js';
import {budgetTransactions,monthlyTransactions} from '../public/apps/household-budget/transactions.js';
import {fingerprint} from '../public/apps/household-budget/card-csv.js';

const today='2026-12-30';
let event=0;
const run=(s,type,data,asOf=today)=>applyBudgetCommand(s,{type,data},{today:asOf,eventId:'step09-'+(++event)});
const report=(s,year='2026',asOf=today)=>budgetSummary(s,asOf,undefined,undefined,{annualYear:year});
const account=(snapshot,id)=>snapshot.accounts.find(a=>a.id===id);
const card=(snapshot,id)=>snapshot.cards.find(c=>c.id===id);
const month=(snapshot,period)=>snapshot.annual.months.find(m=>m.month===period);
function setup(){
 const state=newBudget();
 state.startDate='2026-11-01';
 state.accounts=state.accounts.filter(a=>['bank-0','bank-1','cash'].includes(a.id));
 for(const a of state.accounts)Object.assign(a,{opening:30000,openingDate:state.startDate});
 state.cards.forEach((c,index)=>Object.assign(c,{opening:0,accountId:'bank-'+index,paymentDay:27,closingDay:12}));
 return state;
}
const entry=(s,id,date,type,amount,payment,more={})=>run(s,'entry.add',
 {id,date,type,amount,payment,bankEntry:true,category:'食費',middle:'食材',person:'自分',...more});

test('annual actuals agree with STEP 03 and advances, transfers and adjustments stay in their own ledgers',()=>{
 let s=entry(setup(),'retail','2026-11-04','expense',1300,'pink',{spendingKind:'計画的'});
 s=entry(s,'advance','2026-11-08','advance',8720,'visa',{counterparty:'合成相手',splits:[
  {category:'食費',middle:'外食',person:'自分',amount:6000},{category:'特別費',person:'家族共通',amount:2720}]});
 s=run(s,'advance.settle',{date:'2026-12-01',accountId:'cash',items:[{id:'advance',received:8500,waived:220}]});
 s=run(s,'transfer',{from:'cash',to:'bank-0',date:'2026-12-02',amount:500});
 s=run(s,'plans.generate',{month:'2026-12'});
 for(const b of s.bills.filter(b=>b.month==='2026-12'))s=run(s,'bill.confirm',{id:b.id,version:b.version});
 const initial=structuredClone(s);
 const result=report(s);
 const rows=budgetTransactions(s,result);
 for(const m of result.annual.months)assert.deepEqual(m.totals,monthlyTransactions(rows,m.month,today).totals);
 const nov=month(result,'2026-11'),dec=month(result,'2026-12');
 assert.equal(nov.totals.expense,1300);
 assert.equal(dec.totals.expense,220);
 assert.equal(dec.totals.income,0);
 assert.equal(dec.totals.recovery,8500);
 assert.equal(dec.groups.filter(g=>g.id.startsWith('category:')).reduce((sum,g)=>sum+g.amount,0),220);
 assert.equal(dec.groups.filter(g=>g.id.startsWith('person:')).reduce((sum,g)=>sum+g.amount,0),220);
 assert.equal(card(nov,'visa').used,8720);
 assert.equal(card(dec,'visa').confirmed,8720);
 assert.equal(card(dec,'visa').paid,8720);
 assert.equal(account(dec,'cash').in,8500);
 assert.equal(account(dec,'cash').out,500);
 assert.equal(account(dec,'cash').end,38000);
 assert.deepEqual(s,initial);
});

test('cash reconciliation, month-close projections and missing balances agree with STEP 05 and STEP 07',()=>{
 let s=setup();
 s.accounts.push({id:'unset-cash',name:'保管場所',kind:'cash',opening:null,openingDate:null});
 s=entry(s,'prev','2026-11-30','expense',450,'cash');
 s=run(s,'plan.add',{id:'future-withdrawal',payment:'bank-1',name:'引落予定',dueDate:'2027-02-12',amount:700});
 s=run(s,'cashPlan.save',{id:'future-move',kind:'transfer',date:'2027-01-09',from:'bank-0',to:'cash',name:'財布へ',amount:800});
 const annual=report(s,'2027');
 for(const date of ['2027-01','2027-02','2027-06']){
  const standard=budgetSummary(s,today,undefined,undefined,{accountMonth:date,funding:true});
  for(const a of month(annual,date).accounts){
   const expected=standard.accountMonth.funding.accounts.find(other=>other.id===a.id);
   assert.equal(a.end,expected.monthEnd);
   assert.equal(a.opening,expected.opening);
  }
 }
 const feb=month(annual,'2027-02');
 assert.equal(feb.coverage,'future');
 assert.equal(feb.refs.expense.length,0);
 assert.equal(account(feb,'unset-cash').end,null);
 assert.equal(account(feb,'cash').end,30350);
 assert.equal(account(feb,'bank-1').plannedOut,700);
 assert.equal(month(report(s),'2026-01').coverage,'missing');
});

test('December salary belongs to January budget, registered benefit frequencies govern plans',()=>{
 let s=entry(setup(),'dec-salary','2026-12-29','income',220000,'bank-0',{memo:'給与'});
 s=entry(s,'dec-child','2026-12-06','income',40000,'bank-0',{memo:'児童手当'});
 for(const [key,name,amount,start] of [
  ['child','児童手当',40000,'2027-02'],['support','児童扶養手当',100000,'2027-01'],
 ]){
  s=run(s,'incomeRule.save',{id:key,budgetKey:key,name,amount,payment:'bank-0',day:10,
   schedule:{frequency:'alternate',start}});
 }
 const dec=month(report(s),'2026-12'),next=report(s,'2027');
 const jan=month(next,'2027-01'),feb=month(next,'2027-02');
 assert.equal(dec.totals.income,260000);
 assert.equal(dec.groups.find(group=>group.id==='income:child').amount,40000);
 assert.equal(jan.salaryBudget.amount,220000);
 assert.deepEqual(jan.salaryBudget.refs,['entry:dec-salary']);
 assert.equal(jan.totals.income,0);
 assert.deepEqual(jan.incomePlans.map(item=>item.name),['児童扶養手当']);
 assert.deepEqual(feb.incomePlans.map(item=>item.name),['児童手当']);
});

test('provisional entry matched by CSV retains usage, changes the bill month, and posts once',async()=>{
 let s=run(setup(),'card.provisional',{id:'temp',date:'2026-12-10',payment:'pink',merchant:'合成店',amount:250});
 const annual=report(s);
 assert.equal(card(month(annual,'2026-12'),'pink').pending,250);
 assert.equal(card(month(report(s,'2027'),'2027-01'),'pink').unconfirmed,250);
 const row={date:'2026-12-10',merchant:'合成店',signedAmount:250,canonical:'sample',occurrence:1,paymentMonth:'2月',billingMonthNumber:2};
 row.key=await fingerprint('pink',row);
 const command={confirm:true,automatic:true,cardId:'pink',statementMonth:'2027-02',rows:[{...row,action:'match',entryId:'temp'}]};
 s=run(run(s,'csv.import',command),'csv.import',command);
 const dec=month(report(s),'2026-12'),next=report(s,'2027');
 assert.equal(card(dec,'pink').used,250);
 assert.equal(card(dec,'pink').pending,null);
 assert.equal(card(month(next,'2027-02'),'pink').unconfirmed,250);
 assert.equal(card(month(next,'2027-02'),'pink').confirmed,null);
 assert.equal(s.journal.length,1);
 assert.equal(dec.totals.expense,250);
});

test('an actual withdrawal after a weekend month boundary remains distinct from its invoice',()=>{
 let s=setup();
 s.cards[0].paymentDay=31;
 const now='2027-02-02';
 s=run(s,'plans.generate',{month:'2027-01'},now);
 s=entry(s,'charge','2026-12-06','expense',900,'pink');
 let bill=s.bills.find(b=>b.id==='bill:pink:2027-01');
 s=run(s,'bill.edit',{id:bill.id,version:bill.version,actual:900,reason:'合成確認'},now);
 bill=s.bills.find(b=>b.id===bill.id);
 s=run(s,'bill.confirm',{id:bill.id,version:bill.version},now);
 const result=report(s,'2027',now);
 assert.equal(card(month(result,'2027-01'),'pink').confirmed,900);
 assert.equal(card(month(result,'2027-01'),'pink').paid,null);
 assert.equal(card(month(result,'2027-02'),'pink').paid,900);
 assert.equal(month(result,'2027-02').totals.expense,0);
});
