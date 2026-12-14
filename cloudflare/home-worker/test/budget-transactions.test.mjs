import assert from 'node:assert/strict';
import test from 'node:test';
import {newBudget,applyBudgetCommand,budgetSummary,budgetDisplayState,accountBalance,cardBalance} from '../src/budget-core.js';
import {budgetTransactions,monthlyTransactions,filterTransactions} from '../public/apps/household-budget/transactions.js';

const today='2026-12-28';
let operation=0;
const run=(state,type,data,asOf=today)=>applyBudgetCommand(state,{type,data},{today:asOf,eventId:'integrated-'+(++operation)});
function started(){
 const state=newBudget();
 state.startDate='2026-11-01';
 for(const account of state.accounts)Object.assign(account,{opening:30000,openingDate:state.startDate});
 for(const [i,card] of state.cards.entries())Object.assign(card,{opening:0,accountId:'bank-'+i,paymentDay:27,closingDay:12});
 return state;
}
function entry(state,id,date,type,amount,payment,extra={}){
 return run(state,'entry.add',{id,date,type,amount,payment,bankEntry:true,category:'医療費',person:'自分',...extra});
}
function report(state,month='2026-12'){
 return budgetTransactions(budgetDisplayState(state),budgetSummary(state,today,month));
}
const filter=(rows,values)=>filterTransactions(rows,values,id=>({pink:'PINK6464','bank-0':'第1銀行',cash:'現金'}[id]||id));

test('A ¥8,720 advance, ¥8,500 recovered and ¥220 waived has identical ordinary totals before and after classification migration',()=>{
 let state=entry(started(),'advance','2026-11-03','advance',8720,'pink',{counterparty:'テスト相手'});
 state=run(state,'advance.settle',{date:'2026-11-25',accountId:'cash',items:[{id:'advance',received:5000,waived:0}]});
 state=entry(state,'legacy-recovery','2026-12-04','recovery',3500,'cash',{counterparty:'テスト相手',linkedAdvanceId:'advance'});
 state=run(state,'advance.settle',{date:'2026-12-10',items:[{id:'advance',received:0,waived:220}]});
 const before=structuredClone(state);
 for(const candidate of [state,run(state,'classification.migrate',{confirm:true,expectedRevision:1})]){
  const rows=report(candidate);
  const november=monthlyTransactions(rows,'2026-11',today),december=monthlyTransactions(rows,'2026-12',today);
  assert.deepEqual(november.totals,{income:0,expense:0,balance:0,advance:8720,recovery:5000,outstanding:3720});
  assert.deepEqual(december.totals,{income:0,expense:220,balance:-220,advance:0,recovery:3500,outstanding:0});
  assert.deepEqual(december.breakdown.expense.map(x=>x.row.type),['waiver']);
  assert.equal(budgetSummary(candidate,today).expense,220);
  assert.equal(budgetSummary(candidate,today).income,0);
  assert.equal(accountBalance(candidate,'cash',today),38500);
  assert.equal(cardBalance(candidate,'pink',today),8720);
  assert.deepEqual(rows.find(row=>row.id==='entry:advance').related.sort(),rows.filter(row=>['recovery','waiver'].includes(row.type)).map(row=>row.id).sort());
 }
 assert.deepEqual(state,before);
});

test('Old linked IDs reduce outstanding advances without guessing an unlinked recovery',()=>{
 let state=entry(started(),'imported','2026-11-02','advance',1000,'cash',{counterparty:'相手'});
 state.entries[0].legacyIds=['old-id'];
 state=entry(state,'linked','2026-12-02','recovery',400,'cash',{counterparty:'相手',linkedAdvanceId:'old-id'});
 state=entry(state,'unlinked','2026-12-03','recovery',150,'cash',{counterparty:'相手',linkedAdvanceId:'unknown'});
 const m=monthlyTransactions(report(state),'2026-12',today);
 assert.equal(m.totals.recovery,550);
 assert.equal(m.totals.outstanding,600);
 assert.equal(budgetSummary(state,today).advances[0].remaining,600);
 assert.throws(()=>run(state,'advance.settle',{date:today,items:[{id:'imported',received:0,waived:601}]}),/免除額/);
 assert.equal(m.totals.income,0);
});

test('Integrated rows separate card use and actual withdrawals, and consolidate transfers, planned payments and cancellations',()=>{
 let state=entry(started(),'pink-shop','2026-11-06','expense',1000,'pink',{merchant:'ﾃｽﾄ 店',memo:'おまけ'});
 state=entry(state,'visa-shop','2026-12-06','expense',200,'visa');
 state=entry(state,'cash-shop','2026-12-04','expense',400,'cash');
 state=entry(state,'bank-shop','2026-12-05','expense',500,'bank-1');
 state=run(state,'entry.void',{id:'cash-shop'},'2026-12-09');
 state=run(state,'cashPlan.save',{id:'salary',kind:'income',date:'2026-12-11',to:'bank-1',name:'給与',amount:3000});
 state=run(state,'cashPlan.confirm',{id:'salary',version:1,date:'2026-12-13'});
 state=run(state,'transfer',{from:'bank-0',to:'cash',date:'2026-12-14',amount:200});
 state=run(state,'plan.add',{id:'bank-planned',payment:'bank-1',dueDate:'2026-12-19',name:'テスト引落',amount:300});
 state=run(state,'plans.generate',{month:'2026-12'});
 const bill=state.bills.find(b=>b.cardId==='pink'&&b.month==='2026-12');
 state=run(state,'bill.confirm',{id:bill.id,version:bill.version});
 const rows=report(state),nov=monthlyTransactions(rows,'2026-11',today),dec=monthlyTransactions(rows,'2026-12',today);
 assert.equal(nov.totals.expense,1000);
 assert.equal(dec.totals.expense,700);
 assert.equal(dec.totals.income,3000);
 assert.equal(rows.filter(row=>row.type==='income').length,1);
 assert.equal(rows.filter(row=>row.type==='transfer').length,1);
 assert.equal(rows.filter(row=>row.type==='bill'&&row.status==='actual').length,1);
 assert.equal(rows.find(row=>row.type==='bill'&&row.status==='actual').date,'2026-12-28');
 assert.equal(rows.find(row=>row.id==='entry:pink-shop').related.includes('bill:'+bill.id),true);
 assert.equal(rows.find(row=>row.type==='cancellation').date,'2026-12-09');
 assert.deepEqual(filter(rows,{search:'テスト 店 おまけ',category:'医療費',amount:'１,０００',payment:'pink',kind:'card',person:'自分'}).map(row=>row.id),['entry:pink-shop']);
 assert.equal(filter(rows,{month:'2026-12',search:'おまけ'}).length,0);
 assert.equal(filter(rows,{from:'2026-12-10',to:'2026-12-20',status:'planned',payment:'bank-1'}).length,1);
 assert.equal(accountBalance(state,'bank-0',today),28800);
 assert.equal(cardBalance(state,'pink',today),0);
 const savedBill=state.bills.find(b=>b.id===bill.id);
 state=run(state,'bill.undo',{id:bill.id,version:savedBill.version});
 const reopened=report(state);
 assert.equal(reopened.filter(row=>row.type==='bill'&&row.status==='actual').length,0);
 assert.equal(reopened.filter(row=>row.type==='cancellation'&&row.name.includes('引落')).length,1);
 assert.equal(monthlyTransactions(reopened,'2026-12',today).totals.expense,700);
});

test('A linked refund changes expense once, and the same purchase cannot be over-refunded or cancelled while a refund is active',()=>{
 let state=entry(started(),'purchase','2026-12-06','expense',900,'cash');
 state=entry(state,'part','2026-12-09','refund',500,'cash',{relatedEntryId:'purchase'});
 assert.throws(()=>entry(state,'extra','2026-12-10','refund',401,'cash',{relatedEntryId:'purchase'}),/返金可能額/);
 assert.throws(()=>run(state,'entry.void',{id:'purchase'}),/紐づく返金/);
 assert.equal(monthlyTransactions(report(state),'2026-12',today).totals.expense,400);
 assert.equal(accountBalance(state,'cash',today),29600);
 assert.ok(report(state).find(row=>row.id==='entry:part').related.includes('entry:purchase'));
 state=run(state,'entry.void',{id:'part'});
 assert.equal(monthlyTransactions(report(state),'2026-12',today).totals.expense,900);
 assert.equal(accountBalance(state,'cash',today),29100);
});


test('Cancellation of entries such as transfers can be listed even without category data',()=>{
 let state=run(started(),'transfer',{from:'bank-0',to:'cash',date:'2026-12-11',amount:100});
 state=run(state,'transfer.undo',{id:state.transfers[0].id});
 const rows=report(state),cancelled=filter(rows,{kind:'cancellation'});
 assert.equal(cancelled.length,1);
 assert.deepEqual(cancelled[0].parts,[]);
 assert.equal(cancelled[0].related.length,1);
 assert.deepEqual(filter(rows,{category:'医療費'}),[]);
});
