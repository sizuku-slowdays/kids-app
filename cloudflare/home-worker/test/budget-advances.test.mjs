import assert from 'node:assert/strict';
import test from 'node:test';
import {newBudget,applyBudgetCommand,accountBalance,cardBalance,budgetSummary,budgetDisplayState} from '../src/budget-core.js';
import {advanceRecords,budgetTransactions,monthlyTransactions} from '../public/apps/household-budget/transactions.js';

let seq=0;
const run=(s,type,data,today='2026-12-28')=>applyBudgetCommand(s,{type,data},{today,eventId:'step04-test-'+(++seq)});
function fixture(){
 const s=newBudget();
 s.startDate='2026-11-01';
 for(const a of s.accounts)Object.assign(a,{opening:10000,openingDate:s.startDate});
 for(const c of s.cards)Object.assign(c,{opening:0,accountId:'bank-0',closingDay:12,paymentDay:27});
 return s;
}
const add=(s,id,amount,payment='pink',counterparty='テスト相手')=>run(s,'entry.add',{
 id,type:'advance',date:'2026-11-04',amount,payment,category:'その他',counterparty,bankEntry:true,
});
const settle=(s,date,items,accountId='cash')=>run(s,'advance.settle',{date,items,accountId});
const cancel=(s,id)=>run(s,'advance.settlement.undo',{id,reason:'精算内容の訂正'});
const month=(s,value)=>monthlyTransactions(budgetTransactions(budgetDisplayState(s),budgetSummary(s,'2026-12-28',value)),value,'2026-12-28').totals;

test('Cash received and a waiver close the original 8,720 yen card advance without duplicating income or card debt',()=>{
 let s=add(fixture(),'purchase-1',8720);
 s=run(s,'plans.generate',{month:'2026-12'});
 assert.equal(advanceRecords(s)[0].status,'unpaid');
 const bill=budgetSummary(s,'2026-12-28').cards[0].bills.find(b=>b.month==='2026-12');
 s=settle(s,'2026-12-03',[{id:'purchase-1',received:8500,waived:220}]);
 const done=advanceRecords(s)[0];
 assert.deepEqual([done.status,done.received,done.waived,done.outstanding,done.completed],['settled',8500,220,0,'2026-12-03']);
 assert.equal(accountBalance(s,'cash','2026-12-28'),18500);
 assert.equal(cardBalance(s,'pink','2026-12-28'),8720);
 assert.deepEqual(budgetSummary(s,'2026-12-28').cards[0].bills.find(b=>b.month==='2026-12'),bill);
 assert.equal(budgetSummary(s,'2026-12-28').income,0);
 assert.equal(budgetSummary(s,'2026-12-28').expense,220);
 assert.equal(month(s,'2026-12').recovery,8500);
 assert.equal(month(s,'2026-12').expense,220);
 for(const id of ['entry:purchase-1','recovery:'+s.advanceSettlements[0].id+':purchase-1']){
  const row=budgetTransactions(s,budgetSummary(s,'2026-12-28')).find(r=>r.id===id);
  assert.equal(row.advanceId,'purchase-1');
 }
});

test('Multiple receipts via bank or cash, waiver-only and whole-group cancellation keep history and the exact reverse cash flow',()=>{
 let s=add(add(fixture(),'one',1000,'pink','A'),'two',800,'cash','B');
 s=settle(s,'2026-12-03',[{id:'one',received:300,waived:0}],'bank-1');
 assert.equal(advanceRecords(s).find(r=>r.entry.id==='one').status,'partial');
 s=settle(s,'2026-12-04',[{id:'one',received:600,waived:100},{id:'two',received:800,waived:0}]);
 const batch=s.advanceSettlements.at(-1);
 assert.equal(advanceRecords(s).every(r=>r.status==='settled'),true);
 const bankBefore=accountBalance(s,'bank-1','2026-12-28'),cashBefore=accountBalance(s,'cash','2026-12-28');
 s=cancel(s,batch.id);
 assert.deepEqual(advanceRecords(s).map(r=>[r.status,r.outstanding]),[['partial',700],['unpaid',800]]);
 assert.equal(s.advanceSettlements.length,2);
 assert.equal(s.advanceSettlements.at(-1).cancellation.date,'2026-12-28');
 assert.equal(accountBalance(s,'cash','2026-12-28'),cashBefore-1400);
 assert.equal(accountBalance(s,'bank-1','2026-12-28'),bankBefore);
 assert.equal(s.journal.filter(row=>row.source==='undo:'+batch.id).length,1);
 assert.throws(()=>cancel(s,batch.id),/すでに/);
 const noCash=settle(s,'2026-12-05',[{id:'one',received:0,waived:700}],null);
 assert.equal(advanceRecords(noCash)[0].status,'settled');
 assert.deepEqual(noCash.journal,s.journal);
 const reopened=cancel(noCash,noCash.advanceSettlements.at(-1).id);
 assert.deepEqual(reopened.journal,s.journal);
 assert.equal(advanceRecords(reopened)[0].status,'partial');
 assert.equal(month(reopened,'2026-12').expense,0);
 assert.equal(month(reopened,'2026-12').recovery,300);
 assert.equal(budgetTransactions(reopened,budgetSummary(reopened,'2026-12-28')).filter(r=>r.type==='cancellation').length,3);
});

test('Unsafe legacy reversals are refused and optional cancellation fields preserve older records',()=>{
 let s=add(fixture(),'one',1000);
 s=settle(s,'2026-12-03',[{id:'one',received:1000,waived:0}]);
 const id=s.advanceSettlements[0].id;
 const inconsistent=structuredClone(s);
 inconsistent.journal.find(row=>row.source===id).delta=999;
 assert.equal(advanceRecords(inconsistent)[0].events[0].cancellable,false);
 assert.throws(()=>cancel(inconsistent,id),/入金仕訳を確認できない/);
 assert.equal(inconsistent.advanceSettlements[0].cancellation,undefined);
 const done=cancel(s,id);
 assert.equal(advanceRecords(done)[0].outstanding,1000);
 assert.equal(advanceRecords(done)[0].events[0].received,1000);
 assert.equal(advanceRecords(done)[0].events[0].cancelled,true);
 assert.equal(s.advanceSettlements[0].cancellation,undefined);
});

test('Unlinked legacy recovery is not guessed, and linked legacy history uses the recorded date and deposit account',()=>{
 let s=add(fixture(),'one',500,'cash');
 s.entries[0].legacyIds=['legacy-id'];
 s=run(s,'entry.add',{id:'old-in',date:'2026-12-01',type:'recovery',amount:200,payment:'bank-0',counterparty:'テスト相手',linkedAdvanceId:'legacy-id'});
 s=run(s,'entry.add',{id:'unknown',date:'2026-12-02',type:'recovery',amount:400,payment:'bank-0',counterparty:'テスト相手'});
 assert.deepEqual(advanceRecords(s).map(x=>[x.status,x.received,x.outstanding]),[['partial',200,300]]);
 assert.equal(advanceRecords(s)[0].events[0].accountId,'bank-0');
 assert.throws(()=>run(s,'entry.void',{id:'one'}),/先に関連する立替回収/);
 s=run(s,'entry.void',{id:'old-in'});
 const record=advanceRecords(s)[0];
 assert.equal(record.status,'unpaid');
 assert.equal(record.events[0].reversal.date,'2026-12-28');
});
