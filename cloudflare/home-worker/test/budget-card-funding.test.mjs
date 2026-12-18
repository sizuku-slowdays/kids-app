import test from 'node:test';
import assert from 'node:assert/strict';
import {applyBudgetCommand,budgetSummary,cardBalance,newBudget} from '../src/budget-core.js';
import {fingerprint,planCsvImport} from '../public/apps/household-budget/card-csv.js';

const today='2026-12-18';
let event=0;
const cmd=(state,type,data)=>applyBudgetCommand(state,{type,data},{today,eventId:'step08-'+(++event)});
const review=state=>budgetSummary(state,today,undefined,undefined,{cardFunding:true}).cardAvailability;
function setup(a=400,b=400){
 const state=newBudget();
 state.startDate='2026-11-01';
 state.accounts=[['a','bank',a],['b','bank',b],['cash','cash',0]].map(([id,kind,opening])=>({
  id,kind,name:id,opening,openingDate:opening===null?null:state.startDate,
 }));
 state.cards=state.cards.map((card,index)=>({...card,accountId:index?'b':'a',opening:0,closingDay:20,paymentDay:25,monthOffset:1}));
 state.fundReserves=Object.fromEntries(['2026-12','2027-01','2027-02','2027-03'].map(month=>[month,{living:0,carry:0,goals:[]}]));
 state.bills=state.cards.map(card=>({id:card.id+'-dec',cardId:card.id,month:'2026-12',dueDate:'2026-12-25',status:'planned',
  version:1,actual:0,openingAllocation:0}));
 return state;
}
const pay=(s,id,payment,amount,dueDate)=>cmd(s,'plan.add',{id,name:id,payment,amount,dueDate});
const income=(s,id,to,amount,date)=>cmd(s,'cashPlan.save',{id,kind:'income',name:'給与',to,amount,date});
const move=(s,id,from,to,amount,date)=>cmd(s,'cashPlan.save',{id,kind:'transfer',name:id,from,to,amount,date});

test('shared allowance protects either card account and the household cash pool once',()=>{
 const state=setup(300,300);
 state.fundReserves['2026-12'].living=350;
 state.fundReserves['2026-12'].carry=80;
 state.fundReserves['2027-01'].carry=80;
 const model=review(state);
 assert.equal(model.scenarios[0].usable,170);
 assert.ok(model.scenarios[0].options.every(item=>item.eligible));
 assert.equal(model.scenarios[0].options[0].month,'2027-01');
 assert.equal(model.scenarios[1].options[0].month,'2027-02');
 assert.equal(model.through,'2027-03');
 assert.equal(state.journal.length,0);
});

test('the registered payment date and same-day debit before salary match STEP 07',()=>{
 let state=setup(100,1000);
 state=pay(state,'must-pay','a',120,'2026-12-22');
 state=income(state,'salary','a',300,'2026-12-22');
 state.bills.push({id:'pink-jan',cardId:'pink',month:'2027-01',dueDate:'2027-01-29',status:'planned',version:1,actual:20,openingAllocation:0});
 const model=review(state);
 assert.equal(model.scenarios[0].options[0].dueDate,'2027-01-29');
 assert.equal(model.scenarios[0].usable,0);
 assert.ok(model.scenarios[0].shortages.some(item=>item.id==='a'&&item.date==='2026-12-22'&&item.total===20));
 assert.equal(budgetSummary(state,today,undefined,undefined,{accountMonth:'2026-12',funding:true}).accountMonth.funding.deadlines[0].total,20);
});

test('anticipated transfer and salary produce an estimate and never a pre-funded amount',()=>{
 let state=setup(0,300);
 state=income(state,'salary','b',200,'2026-12-28');
 state=move(state,'move','b','a',90,'2027-01-08');
 state=pay(state,'bill','a',40,'2027-01-11');
 const model=review(state).scenarios[0];
 assert.equal(model.provisional,50);
 assert.equal(model.usable,0);
 assert.equal(model.conditional,true);
 assert.equal(state.journal.length,0);
});

test('a provisional card entry lowers allowance and explicitly matches one CSV occurrence',async()=>{
 let state=setup();
 state=cmd(state,'card.provisional',{id:'temp',date:'2026-12-14',payment:'pink',amount:110,merchant:'ＳＨＯＰ'});
 const before=review(state);
 assert.equal(before.scenarios[0].usable,290);
 assert.equal(before.scenarios[0].options[0].used.unconfirmed,110);
 state=cmd(state,'entry.edit',{id:'temp',category:'食費',person:'家族共通',purchase:'試験用'});
 const row={date:'2026-12-14',signedAmount:110,merchant:'SHOP',canonical:'test-provisional',occurrence:1,billingMonthNumber:1,paymentMonth:'1月'};
 row.key=await fingerprint('pink',row);
 const plan=planCsvImport(state,'pink',[row],'2027-01');
 assert.equal(plan.updates.length,0);
 assert.equal(plan.newRows[0].candidates[0].id,'temp');
 assert.equal(plan.newRows[0].requiresReview,true);
 const csv={confirm:true,automatic:true,cardId:'pink',statementMonth:'2027-01',rows:[{...row,action:'match',entryId:'temp',remember:false}]};
 assert.throws(()=>cmd(state,'csv.import',{...csv,rows:[{...csv.rows[0],autoMatch:true}]}),/仮登録/);
 const journal=structuredClone(state.journal);
 state=cmd(cmd(state,'csv.import',csv),'csv.import',csv);
 assert.deepEqual(state.journal,journal);
 assert.equal(cardBalance(state,'pink',today),110);
 assert.equal(state.entries.length,1);
 assert.equal(state.entries[0].splits[0].person,'家族共通');
 assert.equal(review(state).scenarios[0].options[0].used.unconfirmed,0);
 assert.equal(review(state).scenarios[0].usable,290);
});

test('cancelling a provisional item releases its debt and cash affordability',()=>{
 let state=setup();
 state=cmd(state,'card.provisional',{id:'temp',date:'2026-12-14',payment:'pink',amount:110,merchant:'SHOP'});
 state=cmd(state,'entry.void',{id:'temp',reason:'取消'});
 assert.equal(review(state).scenarios[0].usable,400);
 assert.equal(cardBalance(state,'pink',today),0);
 assert.ok(state.journal.some(item=>item.reversal));
});

test('unknown card billing and unconfigured withdrawal balances suppress safe but retain registered projections',()=>{
 const state=setup(400,null);
 state.entries.push({id:'pending',payment:'pink',type:'expense',date:'2026-12-14',amount:55,ledgerIncluded:true,
  csvBilling:{status:'pending',earliestMonth:'2027-01'},splits:[{category:'その他',amount:55}]});
 const model=review(state);
 assert.equal(model.scenarios[0].usable,null);
 assert.equal(model.scenarios[0].provisional,400);
 assert.ok(model.issues.some(item=>item.id==='pending'&&item.amount===55));
 assert.ok(model.issues.some(item=>item.kind==='account'&&item.id==='b'));
 assert.equal(model.scenarios[0].options[0].used.unconfirmed,55);
});

test('the card advance uses gross debt, received cash only, and protected purpose holdings',()=>{
 let state=setup(500,1000);
 state=cmd(state,'entry.add',{id:'advance',date:'2026-12-14',payment:'pink',type:'advance',counterparty:'合成',amount:150});
 state.savingsGoals=[{id:'trip',name:'旅行',status:'active',mode:'manual',frequency:'once',startMonth:'2027-04',
  scheduleAsOf:today,day:1,deadline:'2027-04-01',amount:70,accountId:'a',target:null,holdings:{a:70}}];
 assert.equal(review(state).scenarios[0].usable,280);
 state=cmd(state,'entry.add',{id:'recovered',date:today,payment:'a',type:'recovery',counterparty:'合成',linkedAdvanceId:'advance',amount:90});
 const out=budgetSummary(state,today,undefined,undefined,{cardFunding:true});
 assert.equal(out.income,0);
 assert.equal(out.cardAvailability.scenarios[0].usable,370);
 const bill=out.cardAvailability.cardData[0].bills.find(item=>item.month==='2027-01');
 assert.equal(bill.projected,150);
});

test('registered independent purchase list and linked fixed card spending are deducted once',()=>{
 let state=setup();
 state=cmd(state,'rule.save',{id:'fee',name:'通信',payment:'pink',amount:70,day:5,schedule:{frequency:'monthly',start:'2027-01',end:'2027-01'}});
 state=cmd(state,'plans.generate',{month:'2027-01'});
 const fixed=state.plans.find(plan=>plan.ruleId==='fee');
 const row={status:'planned',priority:'required',link:null,reviewed:[],version:1};
 state.purchaseList=[{...row,id:'trip',name:'切符',payment:'pink',amount:80,date:'2027-01-07'},
  {...row,id:'internet',name:'通信',payment:'pink',amount:70,date:'2027-01-05',link:{kind:'plan',id:fixed.id,payment:'pink',date:'2027-01-05',amount:70}}];
 const model=review(state);
 assert.equal(model.schedule.filter(item=>item.source==='purchase').length,1);
 assert.equal(model.schedule.find(item=>item.id==='trip').amount,80);
 assert.equal(model.cardData[0].bills.find(bill=>bill.month==='2027-02').projected,70);
 assert.equal(model.scenarios[1].usable,250);
});

test('a weekend month-end debit uses the billing-month ledger once on the following bank day',()=>{
 let state=setup();
 state.cards[0].paymentDay=31;
 state=cmd(state,'card.provisional',{id:'last',date:today,payment:'pink',amount:75,merchant:'試験'});
 const model=review(state);
 assert.equal(model.scenarios[0].options[0].month,'2027-01');
 assert.equal(model.scenarios[0].options[0].dueDate,'2027-02-01');
 assert.equal(model.cardData[0].bills.filter(bill=>bill.projected===75).length,1);
 assert.equal(model.cardData[0].bills.find(bill=>bill.projected===75).month,'2027-01');
 assert.equal(model.scenarios[0].usable,325);
 const step07=budgetSummary(state,today,undefined,undefined,{accountMonth:'2027-02',funding:true}).accountMonth.funding;
 assert.equal(step07.accounts[0].nextDebit.cost,75);
});
