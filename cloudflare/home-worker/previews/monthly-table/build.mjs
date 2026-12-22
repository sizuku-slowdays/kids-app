import {copyFile, mkdir, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {applyBudgetCommand, monthShift, newBudget} from '../../src/budget-core.js';
import {monthlyTable} from './model.mjs';

const destination = process.argv[2];
if (!destination) throw Error('Specify the preview output directory.');
const source = fileURLToPath(new URL('.', import.meta.url));
const today = process.argv[3] || new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Tokyo'}).format(new Date());
const current = today.slice(0,7), previous = monthShift(current,-1), next = monthShift(current,1);
const first = monthShift(current,-2);
let state = newBudget(), event = 0;
const add = (type,data) => {
  state = applyBudgetCommand(state,{type,data},{today,eventId:'sample-'+(++event)});
};
add('account.rename',{id:'bank-1',name:'ゆうちょ銀行'});
add('account.add',{id:'sample-paypay',name:'PayPay',kind:'cash'});
add('account.add',{id:'sample-wallet',name:'予備現金',kind:'cash'});
for (const id of ['pink','visa']) add('card.configure',{id,accountId:'bank-0',closingDay:15,paymentDay:27,monthOffset:1});
add('start',{confirm:true,startDate:first+'-01',accounts:[
  {id:'bank-0',amount:166000},{id:'bank-1',amount:94200},{id:'bank-4',amount:57000},
  {id:'bank-2',amount:48800},{id:'bank-3',amount:26000},{id:'cash',amount:145000},{id:'sample-paypay',amount:5200},
],cards:[{id:'pink',amount:0},{id:'visa',amount:0}]});
const actual = (month, day, name, payment, amount, type='expense') =>
  add('entry.add',{id:'sample-entry-'+event,type,amount,date:month+'-'+day,payment,
    bankEntry:true,category:type==='income'?name:'その他',memo:name});
for (const month of [previous,current]) {
  const recorded = month === current ? today.slice(-2) : '20';
  actual(month,recorded,'給与','bank-0',month===current?218000:214500,'income');
  actual(month,recorded,Number(month.slice(5))%2===0?'児童手当':'児童扶養手当','bank-1',Number(month.slice(5))%2===0?36000:89000,'income');
  actual(month,recorded,'養育費','bank-0',23000,'income');
  actual(month,'01','スーパー','pink',6430);
  actual(month,'01','日用品','pink',3260);
  actual(month,'01','通販','visa',11840);
  actual(month,'01','学校費','bank-1',15800);
  actual(month,'01','保険料','bank-4',19600);
  actual(month,'01','通信費','bank-2',12400);
  actual(month,'01','実家','cash',55000);
  actual(month,'01','食料品','sample-paypay',1780);
}
const plannedIncome=(month,day,name,amount,to)=>add('cashPlan.save',{id:'sample-income-'+event,
  kind:'income',name,amount,category:name,date:month+'-'+day,to});
for(const month of [current,next,monthShift(current,2)]){
  const day=month===current?'28':'24';
  if(month!==current)plannedIncome(month,day,'給与',219500,'bank-0');
  if(month!==current)plannedIncome(month,'16',Number(month.slice(5))%2===0?'児童手当':'児童扶養手当',Number(month.slice(5))%2===0?36000:89000,'bank-1');
  if(month!==current)plannedIncome(month,day,'養育費',23000,'bank-0');
  plannedIncome(month,day,'その他の入金',9200,'bank-0');
  for(const [name,payment,amount] of [['学校費','bank-1',15600],['保険料','bank-4',19800],['通信費','bank-2',12600],['実家','cash',55000]]){
    add('plan.add',{id:'sample-plan-'+event,name,payment,amount,dueDate:month+'-'+day,cash:payment==='cash'});
  }
}
for(const [cardId,month,version,amount] of [
  ['pink',current,1,76320],['visa',current,1,48600],['pink',next,undefined,44120],['visa',next,undefined,24600],
]){
  const old=state.bills.find(bill=>bill.cardId===cardId&&bill.month===month);
  add('bill.estimate',{cardId,month,version:old?.version||version,amount,checkedDate:today,status:'estimate'});
}
const months = Object.fromEntries(Array.from({length:25},(_,i)=>monthShift(current,i-12))
  .map(month=>[month,monthlyTable(state,today,month)]));
await mkdir(destination,{recursive:true});
await Promise.all([
  ...['index.html','table.css','table.js'].map(file=>copyFile(path.join(source,file),path.join(destination,file))),
  writeFile(path.join(destination,'sample.json'),JSON.stringify({today,months})),
]);
