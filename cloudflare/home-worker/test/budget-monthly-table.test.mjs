import assert from 'node:assert/strict';
import test from 'node:test';
import {applyBudgetCommand,newBudget} from '../src/budget-core.js';
import {monthlyTable} from '../src/budget-monthly-table.js';

test('monthly budget keeps registered plan amounts and dates after actual posting',()=>{
 const today='2026-12-29';
 let state=newBudget(),seq=0;
 const run=(type,data)=>{state=applyBudgetCommand(state,{type,data},{today,eventId:'monthly-'+(++seq)});};
 for(const id of ['pink','visa'])run('card.configure',{id,accountId:'bank-0',closingDay:15,paymentDay:27,monthOffset:1});
 run('start',{confirm:true,startDate:'2026-11-01',accounts:[{id:'bank-0',amount:50000},{id:'cash',amount:1000}],
  cards:[{id:'pink',amount:0},{id:'visa',amount:0}]});
 run('cashPlan.save',{id:'salary',kind:'income',name:'給与',amount:200000,date:'2026-12-26',to:'bank-0'});
 run('plan.add',{id:'fixed',name:'学校費',amount:12000,dueDate:'2026-12-25',payment:'bank-0'});
 run('bill.estimate',{cardId:'pink',month:'2026-12',version:1,checkedDate:today,amount:18000,status:'estimate'});
 run('bill.estimate',{cardId:'visa',month:'2026-12',version:1,checkedDate:today,amount:8000,status:'confirmed'});
 const before=monthlyTable(state,today,'2026-12');
 assert.deepEqual(before.planned.totals,{income:200000,expense:38000,partial:false,balance:162000});
 run('cashPlan.confirm',{id:'salary',version:1,date:'2026-12-28',amount:198000});
 run('plans.confirm',{items:[{id:'once:fixed',version:1,date:'2026-12-27',amount:13000}]});
 const bill=state.bills.find(row=>row.cardId==='pink'&&row.month==='2026-12');
 run('bill.edit',{id:bill.id,version:bill.version,actual:18400,reason:'差額'});
 run('bill.confirm',{id:bill.id,version:bill.version+1,date:'2026-12-28'});
 const snapshot=structuredClone(state);
 const after=monthlyTable(state,today,'2026-12');
 assert.deepEqual(state,snapshot);
 assert.equal(after.planned.income[0].items[0].date,'2026-12-26');
 assert.equal(after.planned.expenses[0].own[0].date,'2026-12-25');
 assert.equal(after.planned.income[0].amount,200000);
 assert.deepEqual(after.planned.totals,before.planned.totals);
 assert.equal(after.planned.expenses[0].own[0].amount,12000);
 assert.equal(after.planned.expenses[0].cards.find(card=>card.id==='pink').amount,18000);
 assert.equal(after.actual.totals.income,198000);
 assert.equal(after.actual.totals.expense,13000);
 assert.equal(after.actual.balances.find(account=>account.name==='楽天銀行').date,'2026-12-28');
 assert.equal(after.actual.balances.find(account=>account.name==='ゆうちょ').amount,null);
 assert.deepEqual(monthlyTable(state,today,'2027-01').actual.totals,{income:null,expense:null,balance:null});
});

test('a posted card settlement alone is not used to invent a card plan amount',()=>{
 const today='2026-12-29';
 let state=newBudget(),seq=0;
 const run=(type,data)=>{state=applyBudgetCommand(state,{type,data},{today,eventId:'no-plan-'+(++seq)});};
 for(const id of ['pink','visa'])run('card.configure',{id,accountId:'bank-0',closingDay:15,paymentDay:27,monthOffset:1});
 run('start',{confirm:true,startDate:'2026-11-01',accounts:[{id:'bank-0',amount:50000}],cards:[{id:'pink',amount:0},{id:'visa',amount:0}]});
 run('entry.add',{id:'use',type:'expense',amount:1800,date:'2026-11-06',payment:'pink',category:'日用品'});
 run('plans.generate',{month:'2026-12'});
 const before=monthlyTable(state,today,'2026-12');
 assert.equal(before.planned.expenses[0].cards.find(card=>card.id==='pink').amount,null);
 const bill=state.bills.find(row=>row.cardId==='pink'&&row.month==='2026-12');
 run('bill.confirm',{id:bill.id,version:bill.version,date:'2026-12-28'});
 const after=monthlyTable(state,today,'2026-12');
 assert.equal(after.planned.expenses[0].cards.find(card=>card.id==='pink').amount,null);
 assert.equal(after.planned.totals.balance,null);
 assert.equal(after.actual.totals.expense,0);
});

test('editing a forecast fixed payment saves one monthly override and no other generated plans',()=>{
 const today='2026-12-22';
 let state=newBudget();
 const run=(type,data)=>{state=applyBudgetCommand(state,{type,data},{today,eventId:'monthly-override'});};
 run('rule.save',{id:'school',name:'学校費',payment:'bank-1',day:14,amount:2840,schedule:{start:'2026-12',frequency:'monthly'}});
 run('plan.edit',{id:'fixed:school:2027-01',version:1,generatedMonth:'2027-01',monthEdit:true,amount:4500,dueDate:'2027-01-15'});
 assert.deepEqual(state.plans.map(p=>[p.id,p.amount,p.dueDate]),[['fixed:school:2027-01',4500,'2027-01-15']]);
 assert.equal(state.rules[0].amount,2840);
 assert.equal(state.bills.length,0);
 assert.throws(()=>run('plan.edit',{id:'fixed:school:2027-01',version:1,generatedMonth:'2027-01',amount:8000}),/作成済み/);
 const next=monthlyTable(state,today,'2027-02');
 assert.equal(next.planned.expenses.flatMap(group=>group.own).find(row=>row.name==='学校費').amount,2840);
});
