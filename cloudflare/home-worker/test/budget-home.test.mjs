import assert from 'node:assert/strict';
import test from 'node:test';
import {budgetSummary,newBudget,applyBudgetCommand} from '../src/budget-core.js';
import {budgetHomeView} from '../public/apps/household-budget/home-view.js';

const today='2026-12-18';
let serial=0;
const run=(state,type,data)=>applyBudgetCommand(state,{type,data},{today,eventId:'home-check-'+(++serial)});
function fixture(){
 const state=newBudget();
 state.startDate='2026-11-01';
 for(const a of state.accounts.filter(a=>a.id!=='bank-3'))Object.assign(a,{opening:10000,openingDate:state.startDate});
 for(const c of state.cards)Object.assign(c,{opening:0,accountId:'bank-0',closingDay:12,paymentDay:27});
 state.fundReserves=Object.fromEntries(['2026-12','2027-01','2027-02','2027-03'].map(m=>[m,{living:0,carry:0,goals:[]}]));
 return state;
}
const report=(s,month)=>budgetSummary(s,today,month,undefined,{accountMonth:month,funding:true,cardFunding:true,annualYear:month.slice(0,4)});

test('home reuses STEP 03, 05, 07, 08 and 09 data across the year boundary without mutations',()=>{
 let state=fixture();
 state=run(state,'entry.add',{id:'income',type:'income',payment:'bank-2',date:'2026-12-16',amount:22000,memo:'給与'});
 state=run(state,'card.provisional',{id:'temp',payment:'pink',date:'2026-12-17',amount:650,merchant:'合成店舗'});
 state=run(state,'plan.add',{id:'due',name:'合成固定費',payment:'bank-0',dueDate:'2026-12-22',amount:12000});
 state=run(state,'cashPlan.save',{id:'transfer',kind:'transfer',name:'振替',date:'2027-01-05',from:'bank-2',to:'bank-0',amount:1000});
 const initial=structuredClone(state);
 for(const month of ['2026-12','2027-01']){
  const data=report(state,month),home=budgetHomeView(state,data,today);
  const annual=data.annual.months.find(period=>period.month===month);
  assert.equal(home.month,month);
  assert.deepEqual(home.monthly.totals,annual.totals);
  assert.equal(home.funding,data.accountMonth.funding);
  assert.ok(home.funding.accounts.every(row=>row.monthEnd===annual.accounts.find(a=>a.id===row.id).end));
  assert.equal(data.accounts.find(a=>a.id==='bank-3').balance,null);
  assert.equal(data.cardAvailability.scenarios[0].totals.unconfirmed,650);
  assert.equal(data.cardAvailability.scenarios[0].usable,0);
 }
 const dec=budgetHomeView(state,report(state,'2026-12'),today);
 const jan=budgetHomeView(state,report(state,'2027-01'),today);
 assert.equal(dec.funding.deadlines[0].additional,2000);
 assert.equal(dec.bankDebits.some(item=>item.id==='once:due'),true);
 assert.equal(jan.scheduled.filter(item=>item.id==='transfer').length,1);
 assert.equal(jan.bankDebits.some(item=>item.id==='transfer'),false);
 assert.equal(jan.funding.prior.some(item=>item.id==='bank-0'),true);
 assert.deepEqual(state,initial);
});

test('review messages for one bill are grouped and future reviews stay outside the current month',()=>{
 let state=fixture();
 state=run(state,'entry.add',{id:'advance',type:'advance',payment:'cash',date:today,amount:900,counterparty:'合成相手'});
 state=run(state,'cashPlan.save',{id:'overdue',kind:'income',name:'合成入金',to:'bank-0',date:'2026-12-15',amount:500});
 state=run(state,'plans.generate',{month:'2026-12'});
 state=run(state,'plans.generate',{month:'2027-01'});
 const dec=budgetHomeView(state,report(state,'2026-12'),today);
 const billReviews=dec.reviews.filter(row=>row.kind==='bill');
 assert.equal(new Set(billReviews.map(row=>row.id)).size,billReviews.length);
 assert.ok(billReviews.every(row=>row.id.endsWith('2026-12')));
 assert.equal(dec.income.some(row=>row.id==='overdue'),false);
 assert.ok(dec.reviews.some(row=>row.id==='overdue'&&row.reasons.some(reason=>reason.includes('未確定入金'))));
 assert.ok(dec.reviews.some(row=>row.id==='advance'&&row.amount===900));
 assert.ok(dec.reviews.some(row=>row.id==='bank-3'&&row.amount==null));
});
