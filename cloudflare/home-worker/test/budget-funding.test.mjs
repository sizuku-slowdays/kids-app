import test from 'node:test';
import assert from 'node:assert/strict';
import {applyBudgetCommand,budgetSummary,newBudget} from '../src/budget-core.js';

const today='2026-12-17';
let event=0;
const cmd=(state,type,data,date=today)=>applyBudgetCommand(state,{type,data},{today:date,eventId:'step07-test-'+(++event)});
function setup(amounts={a:0,b:0,c:0}){
 let s=newBudget();
 s.accounts=['a','b','c'].map(id=>({id,kind:'bank',name:id,opening:amounts[id]??null,openingDate:amounts[id]==null?null:'2026-11-01'}));
 s.cards=[];
 s.startDate='2026-11-01';
 s.fundReserves={'2026-12':{living:0,carry:0,goals:[]},'2027-01':{living:0,carry:0,goals:[]}};
 return s;
}
const payment=(s,id,account,amount,date)=>cmd(s,'plan.add',{id,name:id,payment:account,amount,dueDate:date});
const income=(s,id,account,amount,date)=>cmd(s,'cashPlan.save',{id,kind:'income',name:id,to:account,amount,date});
const move=(s,id,from,to,amount,date)=>cmd(s,'cashPlan.save',{id,kind:'transfer',name:id,from,to,amount,date});
const view=(state,month='2026-12',date=today)=>budgetSummary(state,date,month,'date',{accountMonth:month,funding:true}).accountMonth.funding;

test('a same-day salary does not fix the earlier card debit, even with a positive month end',()=>{
 let s=setup({a:100,b:0,c:0});
 s.cards=[{id:'pink',name:'PINK',accountId:'a',paymentDay:20,closingDay:10,monthOffset:1,opening:0}];
 s=cmd(s,'plans.generate',{month:'2026-12'});
 const bill=s.bills[0];
 s=cmd(s,'bill.edit',{id:bill.id,version:bill.version,dueDate:'2026-12-20',actual:150,reason:'確定請求額',openingAllocation:0});
 s=income(s,'salary','a',200,'2026-12-20');
 const out=view(s);
 assert.deepEqual(out.deadlines.map(row=>[row.id,row.date,row.additional,row.beforeIncome]),[['a','2026-12-20',50,-50]]);
 assert.equal(out.householdShortfall,50);
 assert.equal(out.monthEnd,150);
 const account=out.accounts[0];
 assert.equal(account.nextDebit.cost,150);
 assert.deepEqual(account.transactions.map(x=>[x.delta,x.balance]),[[-150,-50],[200,150]]);
});

test('ordered account deadlines reuse neither a donor balance nor the remedy for an earlier deadline',()=>{
 let s=setup({a:0,b:100,c:0});
 s=payment(s,'first','a',60,'2026-12-20');
 s=payment(s,'second','c',70,'2026-12-21');
 const out=view(s);
 assert.deepEqual(out.deadlines.map(row=>[row.id,row.additional,row.donors,row.uncovered]),
  [['a',60,[{from:'b',amount:60}],0],['c',70,[{from:'b',amount:40}],30]]);
 assert.equal(out.transferable,100);
 assert.equal(out.householdShortfall,30);
});

test('only the incremental deficit is due at a second date for the same account',()=>{
 let s=setup({a:0,b:150,c:0});
 s=payment(s,'first','a',60,'2026-12-20');
 s=payment(s,'second','a',70,'2026-12-21');
 const out=view(s);
 assert.deepEqual(out.deadlines.map(row=>[row.additional,row.total]),[[60,60],[70,130]]);
 assert.equal(out.transferable,130);
 assert.equal(out.householdShortfall,0);
});

test('donors keep their existing later payments and purpose savings',()=>{
 let s=setup({a:0,b:100,c:0});
 s=payment(s,'a-payment','a',70,'2026-12-20');
 s=payment(s,'b-payment','b',40,'2026-12-30');
 s.savingsGoals=[{id:'trip',name:'旅行',status:'active',mode:'manual',frequency:'once',startMonth:'2027-02',
  scheduleAsOf:today,day:1,deadline:'2027-02-01',amount:20,accountId:'b',target:null,holdings:{b:20}}];
 const out=view(s);
 assert.deepEqual(out.deadlines[0].donors,[{from:'b',amount:40}]);
 assert.equal(out.deadlines[0].uncovered,30);
 assert.equal(out.householdShortfall,30);
 assert.equal(out.monthEnd,-10);
});

test('a scheduled transfer clears the destination and surfaces a new donor shortfall without posting',()=>{
 let s=setup({a:0,b:100,c:0});
 s=payment(s,'a-payment','a',70,'2026-12-20');
 s=payment(s,'b-payment','b',45,'2026-12-21');
 s=move(s,'transfer','b','a',70,'2026-12-19');
 assert.equal(s.journal.length,0);
 assert.deepEqual(view(s).deadlines.map(row=>[row.id,row.additional]),[['b',15]]);
 assert.equal(view(s).householdShortfall,15);
});

test('posted income is counted once, and an undone plan gives it back to the forecast',()=>{
 let s=setup({a:20,b:0,c:0});
 s=income(s,'pay','a',40,today);
 assert.equal(view(s).monthEnd,60);
 assert.equal(s.journal.length,0);
 s=cmd(s,'cashPlan.confirm',{id:'pay',version:1,date:today});
 assert.equal(s.journal.length,1);
 assert.equal(view(s).monthEnd,60);
 assert.equal(view(s).accounts[0].transactions.filter(row=>row.fundingState==='posted').length,1);
 s=cmd(s,'cashPlan.undo',{id:'pay',version:2});
 assert.equal(view(s).monthEnd,60);
 assert.equal(view(s).accounts[0].transactions.filter(row=>row.status==='planned').length,1);
});

test('next month starts with this month closing book balance and prior deadlines are kept separate',()=>{
 let s=setup({a:10,b:20,c:0});
 s=payment(s,'this','a',20,'2026-12-20');
 s=income(s,'end','a',40,'2026-12-28');
 s=payment(s,'next','a',50,'2027-01-12');
 const december=view(s),january=view(s,'2027-01');
 assert.equal(december.accounts[0].monthEnd,30);
 assert.equal(january.accounts[0].opening,30);
 assert.equal(january.accounts[0].carry,-20);
 assert.equal(january.prior[0].date,'2026-12-20');
 assert.equal(january.deadlines[0].date,'2027-01-12');
 assert.equal(view(s,'2026-11').historical,true);
 assert.equal(view(s,'2026-11').monthEnd,30);
});

test('missing balances and unknown card bills stay provisional, and unpaid advances are excluded',()=>{
 const s=setup({a:500,c:0});
 s.cards=[{id:'pink',name:'PINK',accountId:'a',paymentDay:28,closingDay:10,monthOffset:1,opening:0}];
 s.entries=[{id:'avance',type:'advance',date:'2026-12-01',payment:'pink',amount:200,splits:[{category:'その他',amount:200}]}];
 const out=view(s);
 assert.equal(out.provisional,true);
 assert.equal(out.accounts.find(a=>a.id==='b').monthEnd,null);
 assert.ok(out.reviews.some(review=>review.kind==='account'&&review.id==='b'));
 assert.ok(out.reviews.some(review=>review.kind==='bill'&&review.message==='請求額が未確認'));
 assert.equal(out.monthEnd,500);
});

test('a donor credit arriving on the proposed transfer day is not counted as ready for an earlier transfer',()=>{
 let s=setup();
 s=payment(s,'a-payment','a',70,'2026-12-20');
 s=income(s,'known-deposit','b',70,'2026-12-19');
 const out=view(s);
 assert.equal(out.deadlines[0].moveDate,'2026-12-19');
 assert.deepEqual(out.deadlines[0].donors,[]);
 assert.equal(out.householdShortfall,0);
 assert.equal(out.deadlines[0].uncovered,70);
});

test('salary uses its bank receipt date and is already in the next month opening balance',()=>{
 let s=setup({a:50,b:0,c:0});
 s=cmd(s,'incomeRule.save',{id:'payroll',name:'給与',category:'給与',budgetKey:'salary',amount:1000,day:31,payment:'a',
  schedule:{start:'2026-12',end:'2026-12',frequency:'monthly',months:[]}});
 s=cmd(s,'plans.generate',{month:'2026-12'});
 const dec=view(s),jan=view(s,'2027-01');
 assert.equal(dec.accounts[0].transactions[0].date,'2026-12-31');
 assert.equal(dec.accounts[0].monthEnd,1050);
 assert.equal(jan.accounts[0].opening,1050);
 assert.equal(jan.accounts[0].monthEnd,1050);
 const plan=s.cashPlans[0];
 s=cmd(s,'cashPlan.confirm',{id:plan.id,version:plan.version,reconcile:true,date:'2026-12-31'},'2026-12-31');
 assert.equal(s.entries[0].settleMonth,'2027-01');
 assert.equal(view(s,'2027-01','2026-12-31').accounts[0].opening,1050);
});
