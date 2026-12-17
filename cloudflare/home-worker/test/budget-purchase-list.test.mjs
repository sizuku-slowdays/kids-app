import test from 'node:test';
import assert from 'node:assert/strict';
import {newBudget,applyBudgetCommand,budgetSummary,cardDue} from '../src/budget-core.js';
import {purchaseOverview,purchaseCandidates} from '../public/apps/household-budget/purchase-list.js';
let n=0;
const now='2026-12-17';
const run=(s,type,data)=>applyBudgetCommand(s,{type,data},{today:now,eventId:'purchase-test-'+(++n)});
const base=()=>{
 let s=newBudget();for(const id of ['pink','visa'])s=run(s,'card.configure',{id,accountId:'bank-0',closingDay:31,paymentDay:27,monthOffset:1});
 s=run(s,'start',{startDate:'2026-12-01',confirm:true,accounts:[{id:'bank-0',amount:100000},{id:'cash',amount:50000}],cards:[{id:'pink',amount:0},{id:'visa',amount:0}]});
 return s;
};
const item={name:'合成商品A',amount:4000,date:'2026-12-20',payment:'pink',priority:'required'};
const outlook=(s,overrides={})=>purchaseOverview(s,now,{month:'2027-01',usable:20000}, {currentAllowance:10000,rows:[],...overrides},cardDue);
test('old states remain unchanged; purchase list is additive, read-only and separate from ledger',()=>{
 const b=base(),prior=structuredClone(b);
 const s=run(b,'purchaseList.save',item);
 assert.deepEqual(b,prior);for(const key of Object.keys(b))assert.deepEqual(s[key],b[key],key);
 assert.equal(outlook(s).unbought,4000);assert.equal(outlook(s).cashAfter,10000);assert.equal(outlook(s).cardAfter,16000);
 const before=budgetSummary(b,now),after=budgetSummary(s,now);
 assert.deepEqual(after.cardBudget,before.cardBudget);assert.deepEqual(after.funds,before.funds);assert.equal(after.assets,before.assets);assert.equal(after.expense,before.expense);
});
test('cash and future purchase dates have distinct horizons; negative forecast visible',()=>{
 let s=run(base(),'purchaseList.save',{...item,payment:'cash',amount:12000});
 assert.equal(outlook(s).cashAfter,-2000);assert.equal(outlook(s).cardAfter,8000);
 s=run(s,'purchaseList.save',{...item,name:'合成商品B',date:'2027-01-20',payment:'cash',amount:3000});
 assert.equal(outlook(s).cashAfter,-2000);assert.equal(outlook(s).cardAfter,5000);
 s=run(s,'purchaseList.save',{...item,name:'合成商品C',date:'2027-02-20',amount:9000});
 assert.equal(outlook(s).cardAfter,5000);
});
test('unknown amounts block only applicable forecast; cancellation and stale version guarded',()=>{
 let s=run(base(),'purchaseList.save',{...item,amount:null});
 assert.equal(outlook(s).cashAfter,10000);assert.equal(outlook(s).cardAfter,null);assert.equal(outlook(s).unknown,1);
 const p=s.purchaseList[0];
 assert.throws(()=>run(s,'purchaseList.cancel',{id:p.id,version:0}));
 s=run(s,'purchaseList.cancel',{id:p.id,version:p.version});
 assert.equal(outlook(s).cardAfter,20000);assert.equal(outlook(s).rows.length,0);
});
test('purchased but not reconciled never creates a debit; link to posted transaction removes reserve; void invalidates link',()=>{
 let s=run(base(),'purchaseList.save',item);let p=s.purchaseList[0];
 s=run(s,'purchaseList.save',{...item,id:p.id,version:p.version,purchased:true});
 assert.equal(outlook(s).unbought,0);assert.equal(outlook(s).cardAfter,null);assert.equal(s.entries.length,0);
 s=run(s,'entry.add',{id:'actual-a',name:item.name,purchase:item.name,type:'expense',date:now,amount:4100,payment:'pink',category:'その他'});
 p=s.purchaseList[0];
 s=run(s,'purchaseList.save',{...item,id:p.id,version:p.version,purchased:true,link:{kind:'entry',id:'actual-a'}});
 assert.equal(outlook(s).rows[0].covered,true);assert.equal(outlook(s).cardAfter,20000);assert.equal(s.entries.length,1);
 assert.throws(()=>run(s,'purchaseList.save',{...item,name:'合成商品別',purchased:true,link:{kind:'entry',id:'actual-a'},reviewDuplicates:true}));
 s=run(s,'entry.void',{id:'actual-a'});assert.equal(outlook(s).cardAfter,null);
});
test('existing card purchase forecast is not deducted twice; cancellation requires review',()=>{
 let s=run(base(),'card.purchasePlan.save',{name:item.name,useDate:item.date,cardId:item.payment,amount:item.amount,month:'2027-01'});
 const old=s.cardPurchasePlans[0];assert.equal(purchaseCandidates(s,item)[0].kind,'cardPlan');
 assert.throws(()=>run(s,'purchaseList.save',item));
 s=run(s,'purchaseList.save',{...item,link:{kind:'cardPlan',id:old.id}});
 const summary=budgetSummary(s,now);
 assert.equal(summary.purchaseList.cardExtra,0);
 const bill=s.bills.find(b=>b.cardId==='pink'&&b.month==='2027-01');
 assert.equal(outlook(s,{rows:[{kind:'bill',id:bill.id,date:bill.dueDate}]}).rows[0].covered,true);
 s=run(s,'card.purchasePlan.status',{id:old.id,status:'cancelled'});assert.equal(outlook(s).cardAfter,null);
});
test('batch checks existing list and entries; duplicate import rejected atomically',()=>{
 const b=base();let s=run(b,'purchaseList.import',{items:[item,{...item,name:'合成商品B',amount:1000}]});
 assert.equal(s.purchaseList.length,2);assert.throws(()=>run(s,'purchaseList.import',{items:[item]}));assert.equal(s.purchaseList.length,2);
 assert.throws(()=>run(b,'purchaseList.import',{items:[item,item]}));assert.equal(b.purchaseList,undefined);
 assert.throws(()=>run(b,'purchaseList.import',{items:[null]}));
});
