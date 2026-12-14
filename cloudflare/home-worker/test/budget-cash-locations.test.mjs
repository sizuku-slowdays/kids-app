import assert from 'node:assert/strict';
import test from 'node:test';
import {accountBalance, applyBudgetCommand, budgetSummary, cardBalance, newBudget} from '../src/budget-core.js';
import {budgetTransactions, filterTransactions, monthlyTransactions} from '../public/apps/household-budget/transactions.js';

const today='2026-12-14', month='2026-12';
let sequence=0;
const apply=(state,type,data,date=today)=>applyBudgetCommand(state,{type,data},{today:date,eventId:'cash-test-'+(++sequence)});
const view=state=>budgetSummary(state,today,month,'date',{accountMonth:month});
const addCash=(state,id,opening)=>apply(state,'account.add',{id,kind:'cash',name:id,opening});
const balances=(state,...ids)=>ids.map(id=>accountBalance(state,id,today));
const totals=state=>monthlyTransactions(budgetTransactions(state,view(state)),month,today).totals;

function fixture(){
 let state=newBudget();
 for(const id of ['pink','visa'])state=apply(state,'card.configure',{
  id,accountId:'bank-0',closingDay:15,paymentDay:27,monthOffset:1,
 });
 state=apply(state,'start',{confirm:true,startDate:'2026-11-01',
  accounts:[{id:'bank-0',amount:50000},{id:'bank-1',amount:10000},{id:'cash',amount:12000}],
  cards:[{id:'pink',amount:0},{id:'visa',amount:0}],
 });
 return state;
}

test('Adding, renaming and hiding cash locations preserve legacy cash and bank and include hidden and unknown balances correctly',()=>{
 const original=fixture();
 let state=addCash(addCash(addCash(original,'wallet',0),'bag',3000),'home');
 assert.deepEqual(state.accounts.slice(0,original.accounts.length),original.accounts);
 assert.deepEqual(balances(state,'bank-0','bank-1','cash','wallet','bag','home'),[50000,10000,12000,0,3000,null]);
 assert.deepEqual(view(state).cashBalance,{known:3,total:4,knownBalance:15000});
 assert.deepEqual(state.journal,[]);
 state=apply(state,'account.rename',{id:'bag',name:'Travel bag'});
 state=apply(state,'account.visibility',{id:'bag',hidden:true});
 assert.equal(view(state).accounts.find(a=>a.id==='bag').hidden,true);
 assert.equal(view(state).cashBalance.knownBalance,15000);
 state=apply(state,'account.visibility',{id:'bag',hidden:false});
 assert.equal(Object.hasOwn(state.accounts.find(a=>a.id==='bag'),'hidden'),false);
 assert.throws(()=>apply(state,'account.visibility',{id:'bank-0',hidden:true}),/現金保管場所/);
});

test('Counting 12,500 yen records the adjustment and reversal without entering ordinary income or expense',()=>{
 let state=addCash(fixture(),'wallet',10000);
 state=apply(state,'account.count',{id:'wallet',actual:12500,kind:'adjustment',reason:'Cash count'});
 const adjustment=state.adjustments.at(-1);
 assert.deepEqual([adjustment.expected,adjustment.actual,adjustment.date,adjustment.reason],[10000,12500,today,'Cash count']);
 assert.equal(totals(state).income,0);
 assert.equal(totals(state).expense,0);
 assert.equal(state.entries.length,0);
 state=apply(state,'adjustment.undo',{id:adjustment.id});
 const account=view(state).accountMonth.accounts.find(a=>a.id==='wallet');
 assert.deepEqual(account.transactions.map(item=>[item.delta,item.balance]),[[2500,12500],[-2500,10000]]);
 assert.equal(account.lastRecorded,today);
 assert.equal(state.adjustments.at(-1).void,true);
 assert.throws(()=>apply(state,'adjustment.undo',{id:adjustment.id}),/すでに/);
 assert.throws(()=>apply(state,'account.count',{id:'wallet',actual:10000,kind:'adjustment',reason:'No change'}),/一致/);
});

test('Count differences explicitly identified as income or expense create exactly one normal entry each',()=>{
 let state=addCash(fixture(),'wallet',10000);
 state=apply(state,'account.count',{id:'wallet',actual:9500,kind:'entry',reason:'Lunch',category:'食費'});
 state=apply(state,'account.count',{id:'wallet',actual:10100,kind:'entry',reason:'Gift',category:'その他'});
 assert.deepEqual(balances(state,'wallet'),[10100]);
 assert.deepEqual(state.entries.map(entry=>[entry.type,entry.amount,entry.payment]),[['expense',500,'wallet'],['income',600,'wallet']]);
 assert.equal(totals(state).income,600);
 assert.equal(totals(state).expense,500);
});

test('Bank withdrawal and cash-to-cash movements post two opposite legs with one searchable transfer, guarded against duplicates',()=>{
 let state=addCash(addCash(fixture(),'wallet',0),'bag',0);
 const withdrawal={from:'bank-0',to:'wallet',date:today,amount:6000,reason:'ATM',checkDuplicate:true};
 state=apply(state,'transfer',withdrawal);
 assert.throws(()=>apply(state,'transfer',withdrawal),/登録済み/);
 const repeated=apply(state,'transfer',{...withdrawal,allowDuplicate:true});
 assert.deepEqual(balances(repeated,'bank-0','wallet'),[38000,12000]);
 state=apply(state,'account.count',{id:'bag',actual:1000,kind:'transfer',other:'wallet',reason:'Put in bag'});
 assert.deepEqual(balances(state,'bank-0','wallet','bag'),[44000,5000,1000]);
 assert.equal(view(state).assets,72000);
 assert.equal(totals(state).income,0);
 assert.equal(totals(state).expense,0);
 const rows=filterTransactions(budgetTransactions(state,view(state)),{kind:'transfer',payment:'wallet',search:'ATM'},id=>id);
 assert.equal(rows.length,1);
 assert.deepEqual(rows[0].payments,['bank-0','wallet']);
 for(const transfer of state.transfers){
  assert.deepEqual(state.journal.filter(item=>item.source===transfer.id).map(item=>item.delta),[-transfer.amount,transfer.amount]);
 }
});

test('A transfer plan affects forecasts without posting, then the actual updates both endpoints once',()=>{
 let state=addCash(fixture(),'wallet',0);
 const transfer={id:'move-soon',kind:'transfer',from:'bank-0',to:'wallet',date:today,amount:3000,name:'ATM'};
 state=apply(state,'cashPlan.save',transfer);
 assert.deepEqual(balances(state,'bank-0','wallet'),[50000,0]);
 let account=view(state).accountMonth.accounts.find(a=>a.id==='wallet');
 assert.equal(account.monthEnd,3000);
 assert.deepEqual(account.transactions.map(item=>[item.status,item.delta]),[['planned',3000]]);
 assert.throws(()=>apply(state,'transfer',{...transfer,checkDuplicate:true}),/同じ振替予定/);
 const manual=apply(state,'transfer',transfer);
 assert.throws(()=>apply(manual,'cashPlan.confirm',{id:transfer.id,version:1,date:today,checkDuplicate:true}),/登録済み/);
 state=apply(state,'cashPlan.confirm',{id:transfer.id,version:1,date:today,checkDuplicate:true});
 account=view(state).accountMonth.accounts.find(a=>a.id==='wallet');
 assert.deepEqual(account.transactions.map(item=>[item.status,item.delta,item.balance]),[['posted',3000,3000]]);
 assert.deepEqual(balances(state,'bank-0','wallet'),[47000,3000]);
 assert.equal(budgetTransactions(state,view(state)).filter(row=>row.type==='transfer').length,1);
});

test('An advance recovered to a location, then banked, preserves card debt and records only the waiver as expense',()=>{
 let state=addCash(fixture(),'wallet',0);
 state=apply(state,'entry.add',{id:'advance',type:'advance',payment:'pink',amount:8720,date:today,category:'その他',counterparty:'A'});
 state=apply(state,'advance.settle',{date:today,accountId:'wallet',items:[{id:'advance',received:8500,waived:220}]});
 assert.deepEqual(balances(state,'bank-1','wallet'),[10000,8500]);
 const settlement=state.advanceSettlements[0];
 state=apply(state,'transfer',{from:'wallet',to:'bank-1',date:today,amount:8500,checkDuplicate:true});
 assert.deepEqual(balances(state,'bank-1','wallet'),[18500,0]);
 assert.equal(cardBalance(state,'pink',today),8720);
 const deadline=view(state);
 assert.equal(deadline.income,0);
 assert.equal(deadline.expense,220);
 assert.deepEqual([totals(state).income,totals(state).expense,totals(state).recovery,totals(state).outstanding],[0,220,8500,0]);
 const recovery=budgetTransactions(state,deadline).find(row=>row.type==='recovery');
 assert.deepEqual(recovery.payments,['wallet']);
 assert.deepEqual(recovery.related,['entry:advance']);
 assert.equal(state.journal.filter(item=>item.source===settlement.id).length,1);
 state=apply(state,'transfer.undo',{id:state.transfers.at(-1).id});
 state=apply(state,'advance.settlement.undo',{id:settlement.id,reason:'Reversed receipt'});
 assert.deepEqual(balances(state,'bank-1','wallet'),[10000,0]);
 assert.equal(cardBalance(state,'pink',today),8720);
});
