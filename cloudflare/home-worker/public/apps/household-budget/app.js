import {budgetHomeView} from './home-view.js?v=20261218-step10b';
import {purchaseCandidates,purchaseReferences} from './purchase-list.js?v=20261217-01';
import {budgetTransactions,monthlyTransactions,filterTransactions,transactionTypes,transactionStates,monthMetrics,advanceRecords,advanceStates,activeAdvanceSettlements,planActualCandidates} from './transactions.js?v=20261217-step06';
import {decodeCardCsv,parseRakutenCsv,fingerprint,merchantKey,detectStatementMonth,planCsvImport,rakutenFileCard,rakutenCardNames} from './card-csv.js?v=20261218-step08';
import {dailySpending} from './daily-spending.js';

const $=id=>document.getElementById(id),root=$('app'),dialog=$('dialog');
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const pages=[
 ['home','ホーム'],['annual','年間一覧'],['funding','資金繰り'],['entries','収支'],['accounts','口座'],['cards','カード'],['plans','予定'],
 ['fixed','固定費'],['advances','立替'],['savings','積立'],['stats','集計'],['settings','設定'],['purchases','購入予定'],
];
const pageFromURL=()=>pages.find(([id])=>id===new URL(location.href).searchParams.get('tab'))?.[0]||'home';
const yen=n=>n===null||n===undefined?'未設定':n.toLocaleString('ja-JP')+'円';
let calendarStatus={enabled:false,pending:0};
let spendingDate='';
let data,summary,revision=0,userId='',today='',tab=pageFromURL(),accountId='',month='',basis='date',busy=false,inMemoryPending=null;
const monthlyScreen=root?.hasAttribute('data-monthly-table');
const api=monthlyScreen?new URL('../../api/household-budget',location.href).pathname:'/api/household-budget';
let refreshMonthly;
let accountViewMonth='',fundingMonth='',loadSequence=0,cardUseMonth=0;
let showScheduleHistory=false;
let homeOffset=0,homeScroll=0;
const homeExpanded=new Set();
const expandedFixedGroups=new Set(), cardStatementMonths=new Map();
let entryFilters={};
let annualYear='', annualPosition={top:0,left:0,page:0};
const annualExpanded=new Set();
const defaultPeople=['自分','長女','次女','祖父','祖母','犬','家族共通','その他'];
const spendingKinds=['計画的','予定外','突発的'];
const discardCancelled=Symbol('discard-cancelled');
function error(e){if(e===discardCancelled)return;const n=el('p',e.message||'操作できませんでした','error');n.setAttribute('role','alert');if(dialog.open){dialog.querySelectorAll('[role="alert"]').forEach(old=>old.remove());dialog.prepend(n);}else $('message').replaceChildren(n);}
function note(text){$('message').replaceChildren(el('p',text,'notice'));}
function button(label,action,cls=''){const b=el('button',label,cls);b.type='button';b.onclick=async()=>{b.disabled=true;try{await action();}catch(e){error(e);}finally{b.disabled=false;}};return b;}
function section(title,host=root){const s=el('section');if(title)s.append(el('h2',title));host.append(s);return s;}
function field(host,label,type='text',value='',required=false){const l=el('label',label),n=el(type==='textarea'?'textarea':'input');if(type!=='textarea')n.type=type;n.value=value;n.required=required;if(type==='number'){n.step=1;n.inputMode='numeric';}l.append(n);host.append(l);return n;}
function select(host,label,items,value=''){const l=el('label',label),s=el('select');s.setAttribute('aria-label',label);for(const item of items){const [id,text]=Array.isArray(item)?item:[item,item];s.append(new Option(text,id));}s.value=value;l.append(s);host.append(l);return s;}
let draftStart='', returnTo=null, savingForm=false;
const pageDrafts=new WeakMap();
const confirmDiscard=()=>confirm('入力中の変更を破棄しますか？');
function draftValues(host=dialog){
 return JSON.stringify(Array.from(host.querySelectorAll('input, select, textarea, [aria-pressed]'),field=>{
  if(field.type==='file')return Array.from(field.files||[],file=>[file.name,file.size,file.lastModified]);
  if(field.type==='checkbox'||field.type==='radio')return field.checked;
  return field.getAttribute('aria-pressed')??field.value;
 }));
}
function hasDraft(){return dialog.open&&!!draftStart&&draftValues()!==draftStart;}
function hasPageDraft(){
 return Array.from(root.querySelectorAll('form')).some(form=>pageDrafts.has(form)&&pageDrafts.get(form)!==draftValues(form));
}
function canLeaveDialog(){return !savingForm&&!busy&&(!hasDraft()||confirmDiscard());}
function closeDialog(){
 if(!canLeaveDialog())return;
 dialog.close();
 restoreListPosition();
}
function restoreListPosition(){
 if(!returnTo)return;
 const {key,top}=returnTo;
 returnTo=null;
 const trigger=key&&Array.from(root.querySelectorAll('[data-return-focus]')).find(node=>node.dataset.returnFocus===key);
 if(trigger)trigger.focus({preventScroll:true});
 window.scrollTo(0,top);
}
dialog.addEventListener('cancel',event=>{event.preventDefault();closeDialog();});
window.addEventListener('beforeunload',event=>{
 if(hasDraft()||hasPageDraft()||savingForm){event.preventDefault();event.returnValue='';}
});
function modal(title){
 if(!savingForm&&hasDraft()&&!confirmDiscard())throw discardCancelled;
 if(!dialog.open)returnTo={key:document.activeElement?.dataset.returnFocus,top:window.scrollY};
 const heading=el('h2',title);
 heading.id='dialog-title';
 const bar=el('div',undefined,'dialog-bar');
 bar.append(heading,button('閉じる',closeDialog));
 dialog.replaceChildren(bar);
 dialog.scrollTop=0;
 if(!dialog.open)dialog.showModal();
 draftStart=draftValues();
 queueMicrotask(()=>{if(heading.isConnected)draftStart=draftValues();});
}
function closePrivate(){homeOffset=0;homeScroll=0;homeExpanded.clear();annualExpanded.clear();annualPosition={top:0,left:0,page:0};annualYear='';data=null;summary=null;expandedFixedGroups.clear();cardStatementMonths.clear();entryFilters={};advanceFilters={status:''};returnTo=null;draftStart='';root.replaceChildren();dialog.replaceChildren();if(dialog.open)dialog.close();}
async function request(path='',method='GET',value){const r=await fetch(api+path,{method,cache:'no-store',headers:{'Content-Type':'application/json',...(userId?{'X-Budget-User':userId}:{})},body:value===undefined?undefined:JSON.stringify(value)});let payload;try{payload=await r.json();}catch{throw Error('応答を確認できません。同じ操作を重ねず、再試行してください。');}if(r.status===401||r.status===403){closePrivate();throw Error(payload.error||'HOME本人のログインを確認してください');}if(!r.ok){const e=Error(payload.error||'操作できませんでした');e.status=r.status;throw e;}return payload;}
const pendingKey=()=> 'budget-pending:'+userId;
function pending(){try{return JSON.parse(sessionStorage.getItem(pendingKey())||'null')||inMemoryPending;}catch{return inMemoryPending;}}
function remember(value){inMemoryPending=value;try{if(value)sessionStorage.setItem(pendingKey(),JSON.stringify(value));else sessionStorage.removeItem(pendingKey());}catch{}}
async function send(type,values,token=crypto.randomUUID(),exact){if(busy)throw Error('処理中です');const body=exact||{eventId:token,command:{type,data:{...values,expectedRevision:revision}}},old=pending();if(old&&old.eventId!==body.eventId)throw Error('未確認の操作があります。ホームの再試行から確認してください');busy=true;remember(body);try{await request('/command','POST',body);remember(null);}catch(e){if(e.status&&e.status<500)remember(null);throw e;}finally{busy=false;}}
function commandButton(label,type,values,cls=''){let body;return button(label,async()=>{if(!body)body={eventId:crypto.randomUUID(),command:{type,data:{...values,expectedRevision:revision}}};await send(type,values,body.eventId,body);body=null;await load();if(dialog.open){dialog.close();restoreListPosition();}},cls);}
function saveForm(form,label,type,collect,onSaved,afterLoad){
 const footer=el('div',undefined,'form-actions'),b=el('button',label,'primary');
 b.type='submit';
 footer.append(b,button('キャンセル',closeDialog,'form-cancel'));
 form.append(footer);
 queueMicrotask(()=>{if(root.contains(form))pageDrafts.set(form,draftValues(form));});
 let body;
 form.onsubmit=async event=>{
  event.preventDefault();
  if(busy||savingForm)return;
  b.disabled=true;savingForm=true;
  try{
   if(!body){
    const values=await collect();
    body={eventId:crypto.randomUUID(),command:{type:typeof type==='function'?type():type,data:{...values,expectedRevision:revision}}};
   }
   await send(type,body.command.data,body.eventId,body);
   onSaved?.(body.command.data);
   const commandType=body.command.type;
   body=null;
   draftStart=draftValues();
   if(pageDrafts.has(form))pageDrafts.set(form,draftValues(form));
   await load();
   if(afterLoad&&!monthlyScreen)afterLoad();
   else if(dialog.open){dialog.close();restoreListPosition();}
   note('保存しました'+(commandType.startsWith('entry.')?' ／ 今日使った金額 '+yen(summary.daily?.spent):''));
  }catch(err){
   if(err.status&&err.status<500)body=null;
   error(err);
  }finally{b.disabled=false;savingForm=false;}
 };
}
function amount(input,{signed=false,optional=false}={}){if(input.value===''&&optional)return null;const n=Number(input.value);if(input.value===''||!Number.isSafeInteger(n)||!signed&&n<0)throw Error('金額を整数の円で入力してください');return n;}
function payName(id){return data.cards.find(c=>c.id===id)?.name||data.accounts.find(a=>a.id===id)?.name||id;}
function accountOptions({include=[],initialized=false}={}){
 return data.accounts.filter(account=>(!account.hidden||include.includes(account.id))&&
  (!initialized||account.opening!==null)).map(account=>[account.id,account.name]);
}
function payments(){return [...data.cards.map(c=>[c.id,c.name]),...data.accounts.map(a=>[a.id,a.name])];}
function row(host,title,value,detail){const r=el('div',undefined,'row'),d=el('div');d.append(el('strong',title));if(detail)d.append(el('p',detail,'muted'));r.append(d,el('strong',value));host.append(r);return r;}
function metric(host,label,value,{display=yen(value),state,detail}={}){
 const p=el('p',undefined,'metric'),caption=el('span',label);
 if(state)caption.append(el('small',state,'value-state'));
 const valueNode=detail?button(display,()=>{
  detail.open=true;
  detail.scrollIntoView({block:'nearest'});
 },'value-detail'):el('strong',display);
 if(detail){
  valueNode.setAttribute('aria-label',label+' '+display+' の内訳を確認');
  valueNode.setAttribute('aria-controls',detail.id);
  valueNode.setAttribute('aria-expanded',String(detail.open));
  detail.addEventListener('toggle',()=>valueNode.setAttribute('aria-expanded',String(detail.open)));
 }
 if(value<0)valueNode.classList.add('negative');
 p.append(caption,valueNode);host.append(p);
}
function recordTable(host,columns,{caption,classes=''}={}){
 const table=el('table',undefined,'budget-table '+classes),labels=el('tr'),head=el('thead'),body=el('tbody');
 table.setAttribute('role','table');head.setAttribute('role','rowgroup');body.setAttribute('role','rowgroup');labels.setAttribute('role','row');
 if(caption)table.append(el('caption',caption));
 for(const [label,kind] of columns){
  const th=el('th',label,kind?'cell-'+kind:'');th.scope='col';th.setAttribute('role','columnheader');labels.append(th);
 }
 head.append(labels);table.append(head,body);
 host.append(table);
 return {table,body,columns};
}
function recordRow({body,columns},values,cls=''){
 const tr=el('tr',undefined,cls);tr.setAttribute('role','row');
 const cells=columns.map(([label,kind],i)=>{
  const cell=el('td',undefined,kind?'cell-'+kind:'');
  cell.dataset.label=label;cell.setAttribute('role','cell');
  const value=values[i];
  if(value instanceof Node)cell.append(value);else cell.textContent=value??'';
  tr.append(cell);
  return cell;
 });
 body.append(tr);
 return {tr,cells};
}
function recordActions(...actions){
 const group=el('div',undefined,'record-actions');
 group.append(...actions);return group;
}
function dateCell(value){
 const date=el('time',value);
 date.dateTime=value;return date;
}
function details(host,title){const d=el('details');d.append(el('summary',title));host.append(d);return d;}
async function load({forMonthlyAction=false}={}){
 const sequence=++loadSequence;
 const query=new URLSearchParams({basis});
 if(month)query.set('month',month);
 if(tab==='accounts')query.set('accountMonth',accountViewMonth||today.slice(0,7)||'current');
 if(!monthlyScreen&&(tab==='home'||tab==='funding')){
  const homeMonth=homeOffset&&today?nextMonth(today.slice(0,7)):'current';
  query.set('accountMonth',tab==='home'?homeMonth:fundingMonth||'current');
  query.set('funding','1');
 }
 if(!monthlyScreen&&['home','cards','purchases'].includes(tab))query.set('cardFunding','1');
 if(tab==='annual')query.set('annualYear',annualYear||new URL(location.href).searchParams.get('year')||'current');
 const value=await request('?'+query);
 if(sequence!==loadSequence)return;
 if(userId&&userId!==value.userId){
  closePrivate();
  if(monthlyScreen){location.reload();return;}
  inMemoryPending=null;
  spendingDate='';
  accountViewMonth='';
  fundingMonth='';
  cardUseMonth=0;
 }
 userId=value.userId;
 calendarStatus=value.calendar||{enabled:false,pending:0};
 data=value.data;
 summary=value.summary;
 revision=value.revision;
 today=value.today;
 month=month||today.slice(0,7);
 if(monthlyScreen){
  if(!forMonthlyAction)await refreshMonthly?.();
  return;
 }
 if(tab!=='annual'&&tab!=='home'&&!pending()){
  for(const targetMonth of summary.generation||[]){
   try{await send('plans.generate',{month:targetMonth});return load();}
   catch(e){if(e.status!==409)throw e;break;}
  }
 }
 render();
 await openBudgetLink();
}
function nextMonth(m){const [y,n]=m.split('-').map(Number);return new Date(Date.UTC(y,n,1)).toISOString().slice(0,7);}
function render(){
 root.classList.toggle('budget-home-layout',tab==='home');
 root.replaceChildren();
 const mainPages=['home','annual','entries','accounts','cards','advances','plans','funding'];
 const mobileMenu=['accounts','advances','plans','funding'];
 const navButton=([id,label])=>{
  const control=button(label,()=>openBudgetTab(id),tab===id?'active':'');
  if(tab===id)control.setAttribute('aria-current','page');
  return control;
 };
 const nav=$('nav');
 const more=el('details',undefined,'budget-nav-more');
 more.append(el('summary',mainPages.includes(tab)?'その他':pages.find(([id])=>id===tab)?.[1]||'その他'));
 const extra=el('div',undefined,'budget-nav-menu');
 extra.append(...pages.filter(([id])=>!mainPages.includes(id)).map(navButton));
 for(const id of mobileMenu){
  const control=navButton(pages.find(page=>page[0]===id));
  control.classList.add('budget-nav-mobile-entry');
  extra.append(control);
 }
 more.append(extra);
 nav.replaceChildren(...mainPages.map(id=>{
  const control=navButton(pages.find(page=>page[0]===id));
  if(mobileMenu.includes(id))control.classList.add('budget-nav-secondary');
  return control;
 }),more);
 const unfinished=pending();if(unfinished){const s=section('前回の操作を確認してください');s.append(el('p','通信が途切れた可能性があります。同じ操作番号で再試行するため二重には反映しません。','notice'),button('前回と同じ内容で再試行',async()=>{await send(unfinished.command.type,unfinished.command.data,unfinished.eventId,unfinished);await load();},'primary'));return;}
 if(!data.startDate&&tab==='home'){const s=section('残高管理はまだ開始していません');s.append(el('p','既存の収支を引き継いでも、口座残高へは自動反映しません。開始日の取引前残高とカード未払金を確認してから開始します。','notice'),button('開始残高を設定',startForm,'primary'),button('既存のデータを引き継ぐ',importForm));}
 if(tab==='home')home();if(tab==='annual')annualPage();if(tab==='funding')fundingPage();if(tab==='entries')entriesPage();if(tab==='accounts')accountsPage();if(tab==='plans')cashPlansPage();if(tab==='purchases')purchaseListPage();if(tab==='fixed')fixedPage();if(tab==='cards')cardsPage();if(tab==='advances')advancesPage();if(tab==='savings')savingsPage();if(tab==='stats')statsPage();if(tab==='settings')settingsPage();}
function dailyTotal(host){
 const box=el('section',undefined,'card');
 const title=el('h2'), controls=el('div',undefined,'pay-buttons');
 const picker=field(controls,'合計を確認する日','date');
 picker.max=today;
 const total=el('p',undefined,'amount'), detail=el('p',undefined,'muted'), refund=el('p',undefined,'muted');
 total.setAttribute('aria-live','polite');
 function selectDate(date){
  spendingDate=date&&date<today?date:'';
  update();
 }
 function moveDate(days){
  const date=new Date((spendingDate||today)+'T00:00:00Z');
  date.setUTCDate(date.getUTCDate()+days);
  selectDate(date.toISOString().slice(0,10));
 }
 const previous=el('button','← 前の日'),next=el('button','次の日 →');
 previous.type=next.type='button';
 previous.onclick=()=>moveDate(-1);
 next.onclick=()=>moveDate(1);
 const reset=button('今日に戻る',()=>selectDate(''));
 controls.prepend(previous);
 controls.append(next,reset);
 picker.addEventListener('change',()=>selectDate(picker.value));
 function update(){
  const date=spendingDate||today;
  const daily=dailySpending(data.entries,date);
  picker.value=date;
  next.disabled=date>=today;
  reset.hidden=date===today;
  title.textContent=date===today?'今日使った金額':'この日に使った金額';
  total.textContent=yen(daily.spent);
  detail.textContent=date+'・登録済み '+daily.count+'取引（立替を含む）';
  refund.hidden=daily.refund===0;
  refund.textContent='返金 '+yen(daily.refund)+'（使った金額とは別表示）';
 }
 box.append(title,controls,total,detail,refund,el('small','カードは利用日の金額です。口座振替・カード代金の引落は加算しません。'));
 host.append(box);
 update();
}
async function openBudgetTab(name,{account='',targetMonth='',push=true}={}){
 if(push&&(busy||savingForm||hasPageDraft()&&!confirmDiscard()))return;
 const changed=tab!==name;
 if(changed&&tab==='home')homeScroll=window.scrollY;
 if(changed&&tab==='annual'){
  const grid=root.querySelector('.annual-scroll');
  if(grid)annualPosition={top:grid.scrollTop,left:grid.scrollLeft,page:window.scrollY};
 }
 if(push&&!changed&&!account&&!targetMonth)return;
 if(changed&&push){
  const url=new URL(location.href);
  url.searchParams.delete('source');
  if(name==='annual'&&annualYear)url.searchParams.set('year',annualYear);
  if(name!=='annual')url.searchParams.delete('year');
  if(name==='home')url.searchParams.delete('tab');else url.searchParams.set('tab',name);
  history.pushState(null,'',url);
 }
 tab=name;accountId=account;month=targetMonth||today.slice(0,7);basis='date';
 if(targetMonth&&name==='funding')fundingMonth=targetMonth;
 if(targetMonth&&name==='accounts')accountViewMonth=targetMonth;
 if(targetMonth&&name==='cards')for(const card of data.cards)cardStatementMonths.set(card.id,targetMonth);
 await load();
 if(changed&&!account&&tab===name)window.scrollTo(0,name==='annual'?annualPosition.page:name==='home'?homeScroll:0);
}
window.addEventListener('popstate',()=>{
 if(!data)return;
 if(!canLeaveDialog()||hasPageDraft()&&!confirmDiscard()){
  const url=new URL(location.href);
  url.searchParams.set('tab',tab);
  history.pushState(null,'',url);
  return;
 }
 if(dialog.open){dialog.close();returnTo=null;}
 openBudgetTab(pageFromURL(),{push:false}).catch(error);
});
function fundSource(host,item){
 const amount=item.unknown?'金額未確認':yen(item.amount)+(item.uncertain?'（暫定）':'');
 const r=row(host,item.name,amount,(item.originalDate||item.date)+(item.overdue?'（予定日経過・未確定）':'')+'・'+payName(item.from||item.to)+(item.virtual?'・生成前の予定見込':''));
 r.append(button('根拠を確認',()=>openFundingSource(item)));
}
function openFundingSource(item){
  if(item.kind==='bill'){
   const bill=data.bills.find(b=>b.id===item.id);
   if(bill){billForm(bill);return;}
   return fundingNavigate('cards');
  }
  if(item.kind==='plan'){
   const plan=data.plans.find(p=>p.id===item.id);
   if(plan){fixedPlanDetail(plan);return;}
   return fundingNavigate('fixed');
  }
  const plan=(data.cashPlans||[]).find(p=>p.id===item.id);
  if(plan)cashPlanDetail(plan);else return fundingNavigate('plans');
}
function fundsForm(targetMonth=today.slice(0,7)){
 const month=typeof targetMonth==='string'?targetMonth:today.slice(0,7),funds={reserves:data.fundReserves?.[month]};
 modal(monthLabel(month)+'の生活費・確保額');
 const f=el('form'),living=field(f,'カード・支払予定に含まれない生活費（円）','number',funds.reserves?.living??'',true);
 f.append(el('p','今後の支払いに別途残すお金だけを登録します。すでに引落予定にある支払いは、ここへ重ねて入れないでください。生活費が不要なら0円を入力してください。','notice'));
 const carry=field(f,'次月へ残す繰越確保額（円、不要なら0）','number',funds.reserves?.carry??'',true);
 const list=el('div');f.append(list);
 const goals=[];
 function addGoal(goal={}){
  const group=el('div'),name=field(group,'用途（旅行・返済など）','text',goal.name||'',true),value=field(group,'確保額（円）','number',goal.amount??'',true);
  const fields={group,name,value};goals.push(fields);
  group.append(button('この用途を外す',()=>{goals.splice(goals.indexOf(fields),1);group.remove();}));
  list.append(group);
 }
 for(const goal of funds.reserves?.goals||[])addGoal(goal);
 f.append(button('＋ 確保する用途を追加',()=>addGoal()));
 saveForm(f,'保存','cashflow.funds',()=>({month,living:amount(living),carry:amount(carry),goals:goals.map(goal=>({name:goal.name.value,amount:amount(goal.value)}))}));
 dialog.append(f);
}
function dateWithSlashes(date){
 return date.replaceAll('-','/');
}
function monthlyBenefitForm(rule){
 modal('毎月の手当を設定');
 const f=el('form'),enabled=field(f,'手当の見込を自動で入れる','checkbox');
 enabled.checked=rule?.enabled??true;
 const even=field(f,'偶数月の手当（円）','number',rule?.even??0,true);
 const odd=field(f,'奇数月の手当（円）','number',rule?.odd??0,true);
 f.append(el('p','実際の入金・入金予定を登録した月は、その記録を使います。自動見込は月別の収支に表示されます。','muted'));
 saveForm(f,'手当の設定を保存','cashflow.monthlyBenefit',()=>({enabled:enabled.checked,even:amount(even),odd:amount(odd)}));
 dialog.append(f,commandButton('自動設定を削除','cashflow.monthlyBenefit',{enabled:false,even:0,odd:0}));
}
function monthLabel(value){
 const [year,number]=value.split('-');
 return year+'年'+Number(number)+'月';
}
function spendingMonths(host=root){
 const monthly=summary.spendingMonths;
 if(!monthly)return;
 const sectionRoot=section('引落月で見る収支',host);
 sectionRoot.append(button('手当の設定を変更',()=>monthlyBenefitForm(monthly.rule)));
 for(const [index,m] of monthly.months.entries()){
  const box=index?details(sectionRoot,monthLabel(m.month)+'の見通し'):section(monthLabel(m.month),sectionRoot);
  metric(box,'前月からの繰り越し（前月給与分を除く）',m.carry);
  metric(box,'＋ '+monthLabel(m.payrollMonth)+'の給与',m.salaryKnown?m.salary:null);
  if(!m.salaryKnown)box.append(el('p','給与の入金記録・予定を確認してください。開始残高に含めている分は繰り越し側に入ります。','muted'));
  metric(box,'＋ '+Number(m.month.slice(5))+'月の手当'+(m.items.some(item=>item.kind==='benefit'&&item.status==='estimate')?'（自動見込）':''),m.benefitUnresolved?null:m.benefit);
  if(m.other)metric(box,'その他の入金・残高調整',m.other);
  metric(box,'－ 口座引落・口座からの支出',m.payments.bank);
  metric(box,'－ 現金支出',m.payments.cash);
  metric(box,'－ この月に引き落とされるカード代',m.payments.card);
  metric(box,'支出合計',m.payments.bank+m.payments.cash+m.payments.card);
  metric(box,'＝ 次月繰り越し'+(m.uncertain?'（見込）':''),m.remaining);
  const list=details(box,'収入・支出の明細');
  for(const item of m.items)row(list,item.name,item.unknown?'金額未確認':yen(item.amount),
   [item.date,{posted:'反映済み',planned:'予定',estimate:'自動見込'}[item.status]].filter(Boolean).join(' ・ '));
 }
 sectionRoot.append(el('p','給与は入金月の翌月、手当は入金月、カード代は銀行からの引落月に集計します。口座間の振替は収支から除きます。','muted'));
}
function incomeOutlookForm(monthOnly=false){
 const budget=summary.cardBudget;
 if(!budget)return;
 modal(monthOnly?monthLabel(budget.month)+'に使う収入見込み':'収入見込みの基本設定');
 const f=el('form');
 f.append(el('p','給与は標準で前月入金分を翌月の予算に使います。金額・入金月・日・入金先を確認してください。見込みの保存だけでは残高やカレンダーは変わりません。入金記録は給与・手当・養育費の名称やカテゴリで照合します。未分類の入金は収支画面で分類を確認してください。','notice'));
 const fields=[];
 for(const r of budget.rules){
  const group=el('fieldset');group.append(el('legend',r.name+(r.frequency==='even'?'（偶数月入金）':r.frequency==='odd'?'（奇数月入金）':'')));f.append(group);
  const override=data.incomeOutlook?.months?.[budget.month]?.[r.id];
  const source=monthOnly?{...r,...override}:r;
  if(monthOnly&&r.frequency!=='monthly'&&(Number(budget.month.slice(5))%2===(r.frequency==='even'?1:0))){group.disabled=true;group.append(el('p','この月は入金対象外です。予算に加算しません。','muted'));}
  const enabled=field(group,monthOnly?'この月の見込みを使う':'見込みを有効にする','checkbox');enabled.checked=source.enabled;
  const value=field(group,'見込額（円）','number',source.amount,true);
  let date,day,offset;
  if(monthOnly){
   const found=budget.incomes.find(i=>i.id===r.id);
   date=field(group,'実際の入金予定日','date',override?.date||found?.date||'');
   if(found?.status==='posted'||found?.status==='planned')group.append(el('p','登録済みの入金・予定が優先されます。金額の修正は収支・予定画面で行ってください。','muted'));
  }else{
   if(r.id==='salary'||r.id==='maintenance')offset=select(group,'予算に使う収入の入金月',[[-1,'予算月の前月に入金'],[0,'予算月に入金']],String(r.receiptOffset));
   day=field(group,'入金予定日（1〜31、31は月末／未定なら空欄）','number',r.day??'');day.min=1;day.max=31;
  }
  const account=select(group,'入金先',[['','未設定'],...accountOptions({include:[source.accountId]})],source.accountId||'');
  fields.push({r,enabled,value,date,day,offset,account});
 }
 saveForm(f,'収入見込みを保存',monthOnly?'cashflow.incomeMonth':'cashflow.incomeRules',()=>{
  const rows=fields.map(x=>({id:x.r.id,enabled:x.enabled.checked,amount:amount(x.value),accountId:x.account.value,
   ...(monthOnly?{date:x.date.value||null}:{day:amount(x.day,{optional:true}),receiptOffset:x.offset?Number(x.offset.value):0})}));
  return monthOnly?{month:budget.month,items:rows}:{rules:rows};
 });
 dialog.append(f);
 if(monthOnly)dialog.append(commandButton('この月の個別設定を解除','cashflow.incomeMonth.reset',{month:budget.month}));
}
function nextCardBudget(host,funds){
 const b=summary.cardBudget;if(!b)return;
 const panel=el('div',undefined,'next-card-budget');host.append(panel);
 panel.append(el('h3',monthLabel(b.month)+'の生活予算'));
 const total=rows=>rows.reduce((n,x)=>n+x.amount,0);
 const incomeGrid=el('div',undefined,'income-budget-grid');panel.append(incomeGrid);
 metric(incomeGrid,'翌月に使う給与',b.incomes.some(i=>i.id==='salary'&&i.status==='unset')?null:total(b.incomes.filter(i=>i.id==='salary')));
 metric(incomeGrid,'翌月の手当',b.incomes.some(i=>['child','support'].includes(i.id)&&i.status==='unset')?null:total(b.incomes.filter(i=>['child','support'].includes(i.id))));
 metric(incomeGrid,'その他の収入見込',total(b.incomes.filter(i=>!['salary','child','support'].includes(i.id))));
 metric(incomeGrid,'翌月の総資金見込',b.totalFunds);
 if(!b.configured)panel.append(button('収入見込みを設定',()=>incomeOutlookForm(false),'primary'));
 metric(panel,'楽天カード引落予算（2枚合計）',b.totalFunds===null?null:Math.max(0,(b.estimate??0)+b.registered));
 metric(panel,'登録済みカード請求見込',b.registered);
 const result=el('div',undefined,'budget-result');panel.append(result);
 if(b.shortage>0)panel.append(el('p','登録済みの金額に対する予算不足 '+yen(b.shortage),'notice'));
 panel.append(el('p','この引落月に入るカード利用分の予算です。見込み収入に基づく暫定額で、現在すぐ使える預金額とは異なります。','muted'));
 const messages={savings:'積立の確保元・重複した確保額を確認してください。',incomeSettings:'収入見込みの基本設定を確認して保存してください。',reserves:'翌月の生活費・繰越確保額が未設定です。不要な場合も0円で設定してください。',currentReserves:'今月の残り生活費・確保額が未設定です。',currentUnknown:'今月の繰越計算に未確認項目があります。',unassigned:'請求月未確定の利用・未反映予定があります。',payments:'支払い額やカード明細の照合を確認してください。',card:'楽天カード2枚の請求見込みを確認してください。',incomeConflict:'実績と入金予定、または複数の入金予定が重なっています。見込みの重複加算はしていません。',benefitConflict:'同月の手当が重複する候補があります。入金記録・予定を確認してください。',incomeDate:'入金日が未設定のため、引落日に間に合うかは未確認です。',incomeAccount:'入金先が未設定のため、口座別の資金確認が必要です。',overdueIncome:'予定日を過ぎた未入金の見込みがあります。入金状況を確認してください。',timing:'月間予算とは別に、引落前の口座への準備が必要です。'};
 if(b.usable===null)panel.append(el('p','設定・登録状況の確認が必要です。内訳の確認事項 '+b.issues.length+'件をご確認ください。','notice'));
 if(b.issues.includes('timing'))panel.append(el('p',messages.timing,'notice'));
 const d=details(panel,'予算の計算内訳・設定'+(b.issues.length?'（確認 '+b.issues.length+'件）':''));
 d.id='next-card-budget-detail';
 metric(result,'翌月予算上の差引見込',b.usable,{
  display:b.usable===null?'算出不可／要確認':yen(b.usable),state:b.usable===null?'':'暫定',detail:d,
 });
 for(const code of b.issues)d.append(el('p',messages[code]||code,'notice'));
 metric(d,'繰越資金（下記の給与等を除く）',b.carry);
 for(const item of b.incomes)row(d,'＋ '+item.name,yen(item.amount),[item.date||'入金日未設定',item.accountId?payName(item.accountId):'入金先未設定',{posted:'入金済み・残高内数',planned:'登録済み予定',estimate:'見込み',unset:'未設定'}[item.status]].join(' ／ '));
 if(b.embedded)d.append(el('p','給与等 '+yen(b.embedded)+' は月末残高計算に反映済みです。内訳では繰越と分け、予算には一度だけ含めています。','muted'));
 metric(d,'＝ 総資金見込',b.totalFunds);
 metric(d,'－ カード以外の支払予定・他のカード引落',b.otherPayments);
 metric(d,'－ 現金生活費等',b.living);
 metric(d,'－ 旅行・返済等の確保額',b.goals);
 metric(d,'－ 翌々月への繰越確保額',b.carryReserve);
 metric(d,'－ 積立予定',b.saving);
 metric(d,'－ 楽天カード請求見込',b.registered);
 metric(d,'＝ 差引見込（未設定項目は別途要確認）',b.estimate);
 for(const item of b.rakuten)metric(d,item.name,item.amount);
 for(const t of b.timing)row(d,payName(t.accountId)+' '+t.date+'まで',t.shortage?yen(t.shortage)+'追加準備': '同日入金の順序を確認','引落前 '+yen(t.before)+' ／ 支払い '+yen(t.payments)+' ／ 入金予定 '+yen(t.income));
 d.append(button('収入見込みの基本設定',()=>incomeOutlookForm(false)));
 if(b.configured)d.append(button('この月だけ収入を変更',()=>incomeOutlookForm(true)));
 d.append(button('翌月の生活費・繰越確保額を設定',()=>fundsForm(b.month)),button('入金・振替予定を確認',()=>openBudgetTab('plans')),button('カード請求見込を確認',()=>openBudgetTab('cards')));
}

function fundingDeadlines(host,deadlines,incomplete,{homeMonth=''}={}){
 if(!deadlines.length){
  host.append(el('p',incomplete?'登録済みの予定で不足は出ていません。未確認項目があります。':'登録済みの予定で準備が必要な口座はありません。','muted'));
  return;
 }
 const table=homeMonth?null:recordTable(host,[['準備期限','date'],['口座','title'],['追加で準備','money'],['主な支払','payment']],{classes:'responsive-records'});
 for(const due of deadlines){
  const amount=button(yen(due.additional)+(due.provisional?'（暫定）':''),()=>fundingReason(due,homeMonth),'value-detail');
  amount.setAttribute('aria-label',payName(due.id)+' '+due.date+' '+yen(due.additional)+'の内訳');
  amount.dataset.returnFocus='funding:'+due.id+':'+due.date;
  const purpose=[...new Set(due.related.filter(item=>item.from===due.id).map(item=>item.name))].join('・')||'残高・確保資金';
  if(table)recordRow(table,[dateCell(due.date),payName(due.id),amount,purpose]);
  else{
   const label=el('div',undefined,'record-stack');
   label.append(el('strong',due.date+'まで ／ '+payName(due.id)),el('small',purpose));
   const line=el('div',undefined,'home-deadline');
   line.append(label,amount);
   host.append(line);
  }
 }
}
function fundingReason(due,homeMonth=''){
 modal(payName(due.id)+' '+dateWithSlashes(due.date)+'の資金準備');
 metric(dialog,'引落前残高の見込み',due.start);
 metric(dialog,'当日の登録済み出金',due.start-due.beforeIncome);
 metric(dialog,'口座内で確保する積立',due.reserved);
 metric(dialog,'この日までに必要な準備額（累計）',due.total);
 metric(dialog,'今回追加で準備',due.additional);
 if(due.incoming.length){
  metric(dialog,'引落の後に計上する同日の入金・振替',due.incoming.reduce((n,item)=>n+item.amount,0));
  dialog.append(el('p','同日の着金順が不明なため、出金を先に計算しています。','notice'));
 }
 for(const item of due.related){
  if(item.kind==='saving')dialog.append(button(item.name+'の積立を確認',()=>fundingNavigate('savings'),'text'));
  else fundSource(dialog,item);
 }
 for(const donor of due.donors){
  metric(dialog,payName(donor.from)+'から準備できる見込み',donor.amount);
  dialog.append(button(payName(donor.from)+'からの振替予定を作る',()=>fundingTransfer(due,donor)));
 }
 if(due.uncovered>0)metric(dialog,'振替候補で賄えない額',due.uncovered);
 dialog.append(button('振替予定を作る',()=>fundingTransfer(due),'primary'));
 if(homeMonth)dialog.append(button('資金繰りを開く',()=>homeOpen('funding',homeMonth)));
}
function fundingNavigate(page){
 if(!canLeaveDialog())return;
 if(dialog.open){dialog.close();returnTo=null;}
 return openBudgetTab(page);
}
function fundingReviewAction(issue){
 if(issue.kind==='account')return openAdvanceAccount(issue.id,today);
 if(issue.kind==='reserve')return fundsForm(issue.id);
 if(issue.kind==='savings')return fundingNavigate('savings');
 if(issue.kind==='incomeSettings')return incomeOutlookForm(false);
 if(issue.kind==='entries')return fundingNavigate('entries');
 if(issue.kind==='card'){
  const card=data.cards.find(c=>c.id===issue.id);
  return card&&(!card.accountId||!card.paymentDay||!card.closingDay)?cardForm(card):fundingNavigate('cards');
 }
 return openFundingSource(issue);
}
function fundingPage(){
 const heading=section('資金繰り');
 const view=accountMonthPicker(heading);
 const funding=view?.funding;
 if(!funding)return;
 if(funding.historical)heading.append(el('p','過去月の実績。当日の仕訳を口座ごとに表示します。','muted'));
 else{
  const prepare=section('準備が必要な口座');
  fundingDeadlines(prepare,funding.deadlines,funding.reviews.length>0);
  if(funding.prior.length){
   const earlier=details(prepare,'前月までに必要な準備も確認');
   fundingDeadlines(earlier,funding.prior,true);
  }
  const household=section('家計全体');
  metric(household,'月末残高・翌月に持ち越す残高',funding.monthEnd,
    {state:funding.provisional?'登録済み分の暫定':'予定反映後の見込'});
  metric(household,'他口座から準備できる見込み（選択月）',funding.transferable,
    {state:funding.provisional?'登録済み分の暫定':'支払・積立の予定を確保した上での見込'});
  metric(household,'家計全体で必要な追加資金（月末まで）',funding.householdShortfall,
    {state:funding.provisional?'登録済み分の暫定':'期日ごとの残高見込'});
  metric(household,'月末残高から自由に使える見込み',funding.free,
   {display:funding.free===null?'要確認':yen(funding.free)});
  if(funding.free===null&&funding.registeredFree!==null)metric(household,'確保額を差し引いた暫定残額',funding.registeredFree);
  const explanation=details(household,'確保済み資金と計算方法');
  metric(explanation,'口座内で確保済みの目的別積立',Object.values(summary.savingsGoals.holdings).reduce((a,b)=>a+b,0));
  metric(explanation,'口座に割り当てていない確保額',funding.unassignedReserve);
  metric(explanation,'月末までの積立予定',funding.plannedSavings);
  explanation.append(el('p','振替候補は'+monthLabel(funding.through)+'までの口座の支払・積立を残して試算します。確保した資金は口座残高の内数です。','muted'));
 }
 const sectionAccounts=section(funding.historical?'口座別の月末実績':'口座別の残高と見込み');
 const table=recordTable(sectionAccounts,[['口座','title'],['残高','money'],['次回引落','payment'],['月末残高','balance'],['確認','action']],
  {classes:'responsive-records funding-accounts'});
 for(const projection of funding.accounts){
  const account=summary.accounts.find(a=>a.id===projection.id);
  const next=projection.nextDebit;
  const accountReviews=funding.reviews.some(issue=>issue.accountId===account.id);
  const context=projection.basis==null&&!funding.historical?'残高未設定・要確認':
   projection.firstShortage?projection.firstShortage+'から準備':projection.incomplete||projection.estimatedPayment||accountReviews?'要確認':'準備不要（登録分）';
  const title=el('div',undefined,'record-stack');
  title.append(el('strong',account.name));
  title.append(el('small',funding.historical?'期間内の実績':context));
  if(!funding.historical&&projection.lastRecorded)title.append(el('small','残高の最終記録 '+projection.lastRecorded));
  const open=button('内訳・推移',()=>fundingAccount(account,projection,funding));
  open.dataset.returnFocus='funding-account:'+account.id;
  recordRow(table,[title,yen(funding.historical?(projection.recordedOpening??projection.opening):account.balance),
   next?button(next.date+' ／ '+(next.unknown?(next.cost?yen(next.cost)+' ＋ 未確認':'金額未確認'):yen(next.cost)),
    ()=>fundingAccount(account,projection,funding),'text'):'—',yen(projection.monthEnd),open]);
 }
 const review=section('確認が必要な項目');
 if(!funding.reviews.length)review.append(el('p','対象の項目はありません。','muted'));
 for(const issue of funding.reviews){
  const line=row(review,issue.name,issue.message,issue.accountId&&payName(issue.accountId));
  line.append(button('確認・修正',()=>fundingReviewAction(issue),'text'));
 }
}
function fundingAccount(account,projection,funding){
 modal(account.name+' 日付別の残高');
 if(!funding.historical){
  metric(dialog,'現在残高',account.balance,{state:projection.lastRecorded?'最終記録 '+projection.lastRecorded:undefined});
  metric(dialog,'入金・振替の予定',projection.totals.income+projection.totals.transferIn);
  metric(dialog,'引落・振替の予定',projection.totals.payments+projection.totals.transferOut,
   {state:projection.unknownPayment?'金額未確認の引落あり':undefined});
  metric(dialog,'翌月へ持ち越す残高の見込み',projection.carry,{state:funding.provisional?'登録済み分の暫定':undefined});
  const deadlines=funding.deadlines.filter(item=>item.id===account.id);
  if(deadlines.length)fundingDeadlines(dialog,deadlines,funding.provisional);
 }else metric(dialog,'月末残高の実績',projection.monthEnd);
 if(!projection.transactions.length)dialog.append(el('p','この月の入出金はありません。','muted'));
 else{
  const table=recordTable(dialog,[['日付','date'],['入出金内容','title'],['入金','money'],['出金','payment'],
   ['反映後残高','balance'],['状態','status'],['操作','action']],{classes:'responsive-records funding-timeline'});
  const labels={posted:'実績',scheduled:'確定額・未実行',estimate:'見込',review:'未確認'};
  for(const tx of projection.transactions){
   const info=accountTransactionInfo(tx,account.id);
   recordRow(table,[dateCell(tx.date),info.name,tx.delta>0?yen(tx.delta):'—',
    tx.unknown?'未確認':tx.delta<0?yen(-tx.delta):'—',yen(tx.balance),labels[tx.fundingState],
    info.action?button('元の記録',info.action,'text'):'—']);
  }
 }
 dialog.append(button('口座履歴・残高の設定',()=>openAdvanceAccount(account.id,funding.selected+'-01')));
}
function fundingTransfer(due,donor){
 const funding=summary.accountMonth.funding;
 const choices=accountOptions({include:[due.id,donor?.from],initialized:true});
 if(choices.length<2){dialog.append(el('p','移動元と移動先の開始残高を設定してください。','notice'));return;}
 modal('資金移動の予定');
 const form=el('form'), from=select(form,'移動元',[['','選択してください'],...choices],donor?.from||'');
 const to=select(form,'移動先',choices,due.id);
 const date=field(form,'移動予定日','date',due.moveDate,true);
 const value=field(form,'移動予定額','number',donor?.amount??due.additional,true);
 from.required=to.required=true;date.min=today;value.min=1;
 const year=Number(funding.through.slice(0,4)),monthNumber=Number(funding.through.slice(5));
 date.max=new Date(Date.UTC(year,monthNumber,0)).toISOString().slice(0,10);
 const preview=el('div',undefined,'funding-preview');preview.setAttribute('aria-live','polite');form.append(preview);
 const forecast=(id,selectedDate,adjustment)=>{
  const account=funding.accounts.find(item=>item.id===id);
  const days=account?.futureDays||[];
  const start=days.findLast(day=>day.date<=selectedDate);
  if(!start)return null;
  const firstDayBalance=start.balance+adjustment;
  const relevant=days.filter(day=>day.date>=selectedDate);
  const currentRoom=(start.date===selectedDate?start.beforeIncome:start.balance)-start.reserved;
  const existing=Math.min(currentRoom,...relevant.map(day=>day.beforeIncome-day.reserved));
  const after=Math.min(currentRoom+adjustment,...relevant.map(day=>day.beforeIncome-day.reserved+adjustment));
  return {balance:firstDayBalance,worsens:adjustment<0&&after<Math.min(0,existing),closing:(relevant.at(-1)||start).balance+adjustment};
 };
 function update(){
  preview.replaceChildren();
  const amount=Number(value.value);
  if(!from.value||!to.value||from.value===to.value||amount<=0||!date.validity.valid)return;
  const source=forecast(from.value,date.value,-amount),destination=forecast(to.value,date.value,amount);
  if(!source||!destination)return;
  metric(preview,payName(from.value)+' 移動日の終了残高見込',source.balance);
  metric(preview,payName(to.value)+' 移動日の終了残高見込',destination.balance);
  metric(preview,payName(from.value)+' '+monthLabel(funding.through)+'末見込',source.closing);
  metric(preview,payName(to.value)+' '+monthLabel(funding.through)+'末見込',destination.closing);
  if(source.worsens)preview.append(el('p','移動元で新たな不足、または不足額の増加が見込まれます。','notice'));
  if(date.value>=due.date)preview.append(el('p','引落前に着金するかを確認してください。着金順は予測できません。','notice'));
 }
 for(const field of [from,to,date,value])field.addEventListener('input',update);
 update();
 saveForm(form,'振替予定を保存','cashPlan.save',()=>{
  if(from.value===to.value)throw Error('移動元と移動先を分けてください');
  return {id:crypto.randomUUID(),kind:'transfer',name:payName(to.value)+'への資金準備',from:from.value,
   to:to.value,date:date.value,amount:amount(value)};
 });
 dialog.append(form);
}

function rememberHomeDetails(panel,key){
 if(panel.open)homeExpanded.add(key);else homeExpanded.delete(key);
}
function homeDetails(host,label,key){
 const panel=details(host,label);
 panel.open=homeExpanded.has(key);
 panel.ontoggle=()=>rememberHomeDetails(panel,key);
 return panel;
}
function homeOpen(name,targetMonth=''){
 if(!canLeaveDialog())return;
 if(name==='annual'&&targetMonth)annualYear=targetMonth.slice(0,4);
 if(dialog.open){dialog.close();returnTo=null;}
 return openBudgetTab(name,{targetMonth});
}
function homeEntries(label,period,items){
 entryFilters={period:'month',month:period,annualScope:{refs:new Set(items.map(item=>item.row?.id||item.id)),label,from:'home'}};
 return homeOpen('entries',period);
}
function homeAmount(host,label,text,action,state=''){
 const line=el('div',undefined,'home-value');
 const caption=el('span',label);
 if(state)caption.append(el('small',state,'value-state'));
 const value=action?button(text,action,'value-detail'):el('strong',text);
 line.append(caption,value);
 host.append(line);
 return line;
}
function homeSchedule(host,label,items){
 const known=items.filter(item=>!item.unknown&&item.amount!=null);
 const uncertain=known.length!==items.length;
 const display=known.length?yen(known.reduce((sum,item)=>sum+item.amount,0))+(uncertain?' ＋ 未確認':''):uncertain?'金額未確認':'—';
 homeAmount(host,label,display,items.length?()=>{
  modal(label);
  for(const item of items)fundSource(dialog,item);
 }:null,items.length?'予定':'');
}
function homeAccountPicker(){
 modal('残高を更新する口座を選択');
 for(const account of summary.accounts.filter(account=>!account.hidden)){
  const line=row(dialog,account.name,yen(account.balance));
  line.append(button(account.balance===null?'開始残高を設定':'残高を更新',
   ()=>account.balance===null?openAccountForm(account):adjustForm(account)));
 }
}
function homeTools(host,period){
 const toolbar=el('div',undefined,'home-toolbar');
 const choose=el('div',undefined,'home-period');
 for(const [offset,label] of [[0,'今月'],[1,'翌月']]){
  const control=button(label,async()=>{
   if(homeOffset===offset)return;
   const previous=homeOffset;
   homeOffset=offset;
   try{await load();}catch(e){homeOffset=previous;throw e;}
   root.querySelector('.home-period [aria-pressed=true]')?.focus({preventScroll:true});
  });
  control.setAttribute('aria-pressed',String(homeOffset===offset));
  choose.append(control);
 }
 choose.setAttribute('aria-label','表示月');
 choose.setAttribute('role','group');
 toolbar.append(choose,el('strong',monthLabel(period),'home-month-label'));
 const actions=el('div',undefined,'home-actions');
 const csv=button('楽天CSV取込',csvImportForm,'primary');
 csv.dataset.returnFocus='home:csv';
 const more=details(actions,'登録・確認');
 more.firstElementChild.dataset.returnFocus='home:menu';
 const options=el('div',undefined,'home-action-menu');
 for(const [key,label,action] of [
  ['provisional','カード利用を仮登録',()=>provisionalCardForm()],
  ['income','収入を登録',()=>entryForm(null,'income')],
  ['expense','支出を登録',()=>entryForm()],
  ['account','口座残高を更新',homeAccountPicker],
  ['transfer-plan','資金移動の予定を登録',()=>cashPlanForm(null,'transfer')],
  ['transfer','資金移動を記録',()=>transferForm()],
  ['advance','立替回収を登録',advanceSettlementForm],
  ['plans','予定の確認・確定',()=>homeOpen('plans',period)],
  ['annual','年間収支一覧を開く',()=>homeOpen('annual',period)],
 ]){
  const control=button(label,()=>{
   const result=action();
   more.open=false;
   if(dialog.open&&returnTo?.key==='home:'+key)returnTo.key='home:menu';
   return result;
  });
  control.dataset.returnFocus='home:'+key;
  options.append(control);
 }
 more.append(options);
 actions.prepend(csv);
 toolbar.append(actions);
 host.append(toolbar);
}
function homeFundingPanel(host,model){
 const {funding,month}=model;
 const deadlines=funding.deadlines;
 if(deadlines.length){
  fundingDeadlines(host,deadlines.slice(0,1),false,{homeMonth:month});
  if(deadlines.length>1){
   const more=homeDetails(host,'残りの資金準備 '+(deadlines.length-1)+'件','home-funding');
   fundingDeadlines(more,deadlines.slice(1),false,{homeMonth:month});
  }
 }else fundingDeadlines(host,[],funding.reviews.length>0,{homeMonth:month});
 const next=funding.accounts.flatMap(account=>account.nextDebit?[{...account.nextDebit,id:account.id}]:[])
  .sort((a,b)=>a.date.localeCompare(b.date))[0];
 if(next&&(!deadlines.length||deadlines[0].date!==next.date||deadlines[0].id!==next.id)){
  const titles=next.items.map(item=>item.name).join('・');
  const first=el('p',undefined,'home-next-payment');
  first.append(el('span','次の引落 '+next.date+' ／ '+payName(next.id)+' '+titles),
   button(next.unknown?'金額を確認':yen(next.cost),()=>{
    modal('次の引落 '+next.date);
    for(const item of next.items)fundSource(dialog,item);
   },'value-detail'));
  host.append(first);
 }
 if(funding.prior.length){
  const previous=homeDetails(host,'当月までに必要な準備 '+funding.prior.length+'件','home-prior');
  fundingDeadlines(previous,funding.prior,false,{homeMonth:month});
 }
 host.append(button('資金繰りを開く',()=>homeOpen('funding',month),'home-link'));
}
function homeMonthlyPanel(host,model){
 const {monthly,month,records}=model;
 const ahead=month>today.slice(0,7);
 for(const [key,title] of [['income','収入実績'],['expense','使った金額'],['balance','月間収支']]){
  const items=monthly.breakdown[key];
  homeAmount(host,title,ahead&&!items.length?'実績なし':yen(monthly.totals[key]),
   ()=>homeEntries(title,month,items));
 }
 const paid=records.filter(item=>item.type==='bill'&&item.status==='actual'&&item.date.startsWith(month));
 homeSchedule(host,'入金予定',model.income);
 homeSchedule(host,'銀行引落予定（カード含む）',model.bankDebits);
 const schedule=homeDetails(host,'その他の支払予定・引落実績','home-monthly');
 homeSchedule(schedule,'カード引落以外の支払予定',model.spending);
 homeAmount(schedule,'カード引落実績',paid.length?yen(paid.reduce((n,item)=>n+item.amount,0)):'—',
  paid.length?()=>homeEntries('カード引落実績',month,paid):null);
 schedule.append(el('p','収支は利用・取引日が基準です。給与は実際の入金月の収入に表示し、生活予算では原則として翌月に割り当てます。','muted'),
  button('その月の予定を開く',()=>homeOpen('plans',month),'home-link'));
 host.append(button('統合収支一覧',()=>{
  entryFilters={period:'month',month};
  return homeOpen('entries',month);
 },'home-link'));
}
function homeAccountsPanel(host,model){
 const {funding,month}=model;
 const configured=summary.accounts.filter(account=>account.balance!==null).length;
 const partial=configured<summary.accounts.length;
 const headline=el('div',undefined,'home-account-headline');
 homeAmount(headline,'現在残高',yen(summary.assets),()=>homeOpen('accounts',month),partial&&configured?'設定済み分':'');
 homeAmount(headline,'月末見込み',yen(funding.monthEnd),()=>homeOpen('accounts',month),funding.provisional&&funding.monthEnd!==null?'登録済み分の暫定':'');
 host.append(headline);
 const breakdown=el('div',undefined,'home-account-breakdown');
 host.append(breakdown);
 const table=recordTable(breakdown,[['銀行・現金','title'],['現在','money'],['月末見込','balance']],{classes:'home-account-table'});
 for(const projection of funding.accounts){
  const account=summary.accounts.find(a=>a.id===projection.id);
  const due=funding.deadlines.find(item=>item.id===account.id);
  const title=el('div',undefined,'record-stack');
  title.append(el('strong',account.name));
  title.append(el('small',account.balance===null?'残高未設定':due?due.date+'から準備':account.kind==='cash'?'現金':'銀行'));
  const opening=account.balance===null?button('未設定',()=>openAccountForm(account),'value-detail'):
   button(yen(account.balance),()=>accountFigures(account,projection,{selected:month},'current'),'value-detail');
  const closing=button(yen(projection.monthEnd),()=>accountFigures(account,projection,{selected:month}),'value-detail');
  recordRow(table,[title,opening,closing]);
 }
 host.append(button('口座・現金の管理',()=>homeOpen('accounts',month),'home-link'));
}
function homeCardsPanel(host,model){
 const availability=summary.cardAvailability;
 const scenario=availability?.scenarios[homeOffset];
 if(!scenario)return;
 const rows=recordTable(host,[['カード','title'],['利用済み','money'],['次回の引落','payment']],{classes:'home-card-table'});
 for(const option of scenario.options){
  const card=availability.cardData.find(card=>card.id===option.id);
  const unpaid=card.bills.filter(item=>item.status==='planned').sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  const bill=unpaid.find(item=>item.dueDate.startsWith(model.month))||unpaid.find(item=>item.dueDate.slice(0,7)>model.month);
  const used=el('div',undefined,'record-stack');
  used.append(el('strong',model.month>today.slice(0,7)&&!option.used.used?'実績なし':yen(option.used.used)),
   el('small','未確定・仮 '+yen(option.used.unconfirmed)));
  const next=el('div',undefined,'record-stack');
  if(bill){
   next.append(el('span',bill.dueDate+' ／ '+(bill.accountId?payName(bill.accountId):'口座未設定')));
   const amount=bill.confirmed!=null?yen(bill.confirmed):bill.projected!=null?yen(bill.projected)+'（暫定）':'金額未確認';
   const control=cardFundingAction({kind:'bill',id:bill.id});
   control.classList.add('value-detail');
   control.textContent=amount;
   control.setAttribute('aria-label',card.name+' '+bill.month+'請求 '+amount);
   next.append(control);
  }else next.append(el('span','引落予定なし'));
  recordRow(rows,[el('strong',card.name),used,next]);
 }
 host.append(button('カード明細・請求を開く',()=>homeOpen('cards',model.month),'home-link'));
}
function homeReviewPanel(host,model){
 const {reviews,month}=model;
 if(!reviews.length){host.append(el('p','いま確認が必要な項目はありません。','muted'));return;}
 const draw=(target,items)=>{
  for(const item of items){
   const details=[item.date,item.reasons.join(' ／ ')].filter(Boolean).join(' ・ ');
   const line=row(target,item.name,item.amount==null?'':yen(item.amount),details);
   const action=item.kind==='advance'?button('立替を確認',()=>advanceDetail(item.id)):
    item.kind==='rule'?button('固定費の設定',()=>ruleForm(data.rules.find(rule=>rule.id===item.id))):
    item.kind==='account'?button('開始残高を設定',()=>openAccountForm(data.accounts.find(a=>a.id===item.id))):
    button('確認・修正',()=>fundingReviewAction(item));
   line.append(action);
  }
 };
 draw(host,reviews.slice(0,2));
 if(reviews.length>2)draw(homeDetails(host,'残りの確認事項 '+(reviews.length-2)+'件','home-review'),reviews.slice(2));
}
document.addEventListener('click',event=>{
 for(const menu of document.querySelectorAll('.budget-nav-more[open],.home-actions>details[open]')){
  if(!menu.contains(event.target))menu.open=false;
 }
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape'||dialog.open)return;
 for(const menu of document.querySelectorAll('.budget-nav-more[open],.home-actions>details[open]')){
  menu.open=false;
  menu.firstElementChild.focus();
 }
});
function home(){
 const model=budgetHomeView(data,summary,today);
 if(!model)return;
 const board=el('div',undefined,'home-board');
 root.append(board);
 homeTools(board,model.month);
 const card=section('今あと使えるカード額',board);
 card.classList.add('home-card-room');
 renderCardFunding(card,{compact:true,scenarioIndex:homeOffset});
 homeFundingPanel(section('次の支払い・資金準備',board),model);
 homeMonthlyPanel(section(monthLabel(model.month)+'の収支',board),model);
 homeAccountsPanel(section('口座・現金',board),model);
 homeCardsPanel(section('カード利用・請求',board),model);
 homeReviewPanel(section('次に確認すること',board),model);
 const more=homeDetails(board,'日別の支出・引落月で見る収支・購入予定','home-more');
 more.classList.add('home-extras');
 const daily=homeDetails(more,'日別の支出','home-daily');
 dailyTotal(daily);
 spendingMonths(homeDetails(more,'引落月で見る収支・繰り越し','home-basis'));
 purchaseListMetrics(homeDetails(more,'購入予定を考慮した見込み','home-purchases'));
 more.append(button('生活費・繰越確保額を設定',()=>fundsForm(model.month)));
}
function categoryPicker(host,initial={},csv=false,income=false){
 const names=(income&&data.categories.income||Object.keys(data.categories.tree)).filter(name=>csv||!data.categories.hidden.includes(name)||name===initial.category);
 if(initial.category&&!names.includes(initial.category))names.push(initial.category);
 const major=select(host,'大カテゴリ',csv?[['','分類を選択'],...names]:names,initial.category||'');
 const extra=details(host,'中カテゴリ（任意）');
 extra.open=!!initial.middle;
 extra.hidden=income;
 const middle=select(extra,'中カテゴリ（任意）',[['','指定しない']]);
 const setOptions=(input,names,value)=>{
  if(value&&!names.includes(value))names.push(value);
  input.replaceChildren(new Option('指定しない',''),...names.map(name=>new Option(name,name)));
  input.value=value||'';
 };
 const setPath=(path)=>{
  major.value=path.category||'';
  setOptions(middle,Object.keys(data.categories.tree[major.value]||{}),path.middle);
 };
 major.onchange=()=>setPath({category:major.value});
 setPath(initial);
 return {major,middle,setPath,read:()=>({category:major.value,middle:middle.value,small:major.value===initial.category&&middle.value===(initial.middle||'')?initial.small||'':''})};
}
function personField(host,value='',{label='対象者（任意）',emptyLabel='未設定'}={}){
 const names=[...new Set([...(data.people||defaultPeople),value].filter(Boolean))];
 return select(host,label,[['',emptyLabel],...names],value);
}
function categoryFields(host,initial={},type='expense'){
 const income=['income','recovery'].includes(type);
 const picker=categoryPicker(host,{
  category:initial.category??(income?'その他':data.preferences.category??'その他'),
  middle:initial.middle??(income?'':data.preferences.middle),
  small:initial.small??(income?'':data.preferences.small),
 },false,income);
 const person=personField(host,initial.person??'');
 return ()=>({...picker.read(),person:person.value,nature:initial.nature||'必要',originalClassification:initial.originalClassification});
}
const expensePaymentGroups=[['pink','cash'],['visa']];
const expenseQuickCategories=[['食費'],['日用品'],['外食'],['医療','医療・健康','医療費']];

function expenseChoice(label,action){
 const control=button(label,action,'expense-choice');
 const mark=el('span','✓','expense-selection-mark');
 mark.setAttribute('aria-hidden','true');
 control.append(mark);
 return control;
}

function newExpenseForm(type='expense',saved='',lastPayment='',targetMonth=''){
 modal('支出を入力');
 const form=el('form',undefined,'expense-entry');
 const basics=el('div',undefined,'expense-basics');
 const total=field(basics,'金額','text','',true);
 total.className='expense-amount';
 total.inputMode='numeric';
 total.maxLength=18;
 total.placeholder='¥ 0';
 total.setAttribute('aria-label','金額');
 const date=field(basics,'日付','date',monthlyDefaultDate(targetMonth),true);
 date.max=today;
 if(targetMonth)monthlyDateLimits(date,targetMonth,true);
 form.append(basics);

 const allowed=[...data.cards.map(card=>[card.id,payName(card.id)]),...accountOptions()];
 let payment=lastPayment||data.preferences.payments?.[type]||data.preferences.payment||'pink';
 if(!allowed.some(([id])=>id===payment))payment=allowed[0]?.[0];
 const paymentBox=el('fieldset',undefined,'expense-payment');
 paymentBox.append(el('legend','支払元'));
 const primary=el('div',undefined,'expense-payment-main');
 const secondary=el('div',undefined,'expense-payment-other');
 const other=el('details'),otherLabel=el('summary','その他の支払元');
 const otherButtons=el('div',undefined,'expense-choices');
 other.append(otherLabel,otherButtons);
 const payButtons=new Map();
 const preferred=expensePaymentGroups.flat();
 const updatePayment=()=>{
  for(const [id,control] of payButtons)control.setAttribute('aria-pressed',String(id===payment));
  otherLabel.textContent=payment&&!preferred.includes(payment)?'その他：'+payName(payment):'その他の支払元';
 };
 for(const [host,ids] of [[primary,expensePaymentGroups[0]],[secondary,expensePaymentGroups[1]],
  [otherButtons,allowed.map(([id])=>id).filter(id=>!preferred.includes(id))]]){
  for(const id of ids){
   const option=allowed.find(([key])=>key===id);
   if(!option)continue;
   const control=expenseChoice(option[1],()=>{
    payment=id;
    updatePayment();
    if(host===otherButtons){other.open=false;otherLabel.focus({preventScroll:true});}
   });
   payButtons.set(id,control);
   host.append(control);
  }
 }
 if(otherButtons.childElementCount)secondary.append(other);
 updatePayment();
 paymentBox.append(primary,secondary);
 form.append(paymentBox);

 const names=Object.keys(data.categories.tree).filter(name=>!data.categories.hidden.includes(name));
 const options=[['','未選択'],...names];
 const classifications=el('fieldset',undefined,'expense-category');
 const categoryLegend=el('legend','カテゴリ ');
 categoryLegend.append(el('small','任意'));
 const quick=el('div',undefined,'expense-choices');
 classifications.append(categoryLegend,quick);
 const category=select(classifications,'',options);
 category.setAttribute('aria-label','すべてのカテゴリ');
 form.append(classifications);

 const advanceBox=el('div',undefined,'expense-advance');
 const asAdvance=field(advanceBox,'','checkbox');
 asAdvance.parentElement.append('立替払い');
 asAdvance.checked=type==='advance';
 const parties=new Map();
 for(const entry of [...data.entries].reverse()){
  if(entry.type!=='advance'||entry.void||!entry.counterparty)continue;
  parties.set(entry.counterparty,(parties.get(entry.counterparty)||0)+1);
 }
 const partyOptions=[...parties.keys()].sort((a,b)=>parties.get(b)-parties.get(a));
 const newPartyValue='new';
 const party=select(advanceBox,'立替相手',[['','立替相手を選ぶ'],...partyOptions.map(name=>['name:'+name,name]),[newPartyValue,'＋ 新しい相手']]);
 const newParty=field(advanceBox,'新しい相手','text');
 newParty.maxLength=100;
 const updateAdvance=()=>{
  const add=asAdvance.checked&&party.value===newPartyValue;
  party.parentElement.hidden=party.disabled=!asAdvance.checked;
  party.required=asAdvance.checked;
  newParty.parentElement.hidden=newParty.disabled=!add;
  newParty.required=add;
  if(asAdvance.checked&&!add)newParty.value='';
 };
 asAdvance.onchange=updateAdvance;
 party.onchange=()=>{updateAdvance();if(!newParty.disabled)newParty.focus();};
 updateAdvance();
 form.append(advanceBox);

 const extra=details(form,'詳細入力'),grid=el('div',undefined,'expense-extra-grid');
 extra.append(grid);
 const merchant=field(grid,'利用先（任意）','text'),purchase=field(grid,'購入内容（任意）','text');
 merchant.maxLength=purchase.maxLength=500;
 const middle=select(grid,'中カテゴリ（任意）',[]);
 const person=personField(grid);
 const memo=field(grid,'メモ（任意）','textarea');
 memo.maxLength=2000;
 memo.parentElement.className='expense-full';
 const spending=select(grid,'支出区分',[['','未設定'],...spendingKinds]);
 const savings=select(grid,'積立の種類',[['','指定なし'],'カード投資積立']);
 const settle=field(grid,'従来の集計に使う反映月','month',targetMonth||today.slice(0,7));
 const split=field(extra,'金額を内訳に分ける','checkbox');
 const splitHost=el('div'),splitRows=[];
 const splitTotal=el('output');
 const amountValue=(input)=>{
  const value=input.value.normalize('NFKC').trim();
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value))return 0;
  const parsed=Number(value.replaceAll(',',''));
  return Number.isSafeInteger(parsed)?parsed:0;
 };
 const updateTotal=()=>{splitTotal.textContent='内訳合計 '+yen(splitRows.reduce((sum,row)=>sum+amountValue(row.input),0));};
 const addSplit=(value='',initial={})=>{
  const row=el('div',undefined,'split-row');
  const input=field(row,'この内訳の金額（円）','text',value);
  input.inputMode='numeric';
  const picker=categoryPicker(row,initial,true);
  for(const option of [...picker.major.options])if(option.value&&!names.includes(option.value))option.remove();
  const who=personField(row,initial.person);
  const item={input,read:()=>({...picker.read(),person:who.value})};
  row.append(button('この内訳を削除',()=>{
   row.remove();splitRows.splice(splitRows.indexOf(item),1);updateTotal();
  },'text danger'));
  splitRows.push(item);
  splitHost.insertBefore(row,splitTotal);
  input.oninput=updateTotal;
  updateTotal();
  return input;
 };
 splitHost.append(splitTotal,button('内訳を追加',()=>addSplit().focus()));
 extra.append(splitHost);
 const toggleSplit=()=>{
  splitHost.hidden=!split.checked;
  if(split.checked&&!splitRows.length){
   addSplit(total.value,{category:category.value,middle:middle.value,person:person.value});
   addSplit();
  }
 };
 split.onchange=toggleSplit;
 toggleSplit();

 const quickChoices=expenseQuickCategories.flatMap(([label,...aliases])=>{
  const key=[label,...aliases].find(name=>names.includes(name));
  if(key)return [{label,key,middle:''}];
  if(label==='外食'&&names.includes('食費')&&Object.hasOwn(data.categories.tree['食費'],'外食')){
   return [{label,key:'食費',middle:'外食'}];
  }
  return [];
 });
 function syncQuick(){
  const match=quickChoices.find(item=>item.key===category.value&&item.middle===middle.value);
  for(const {control,...item} of quickChoices)control.setAttribute('aria-pressed',String(item.key===match?.key&&item.middle===match?.middle));
 }
 function setCategory(key,sub=''){
  category.value=key;
  const subs=Object.keys(data.categories.tree[key]||{});
  middle.replaceChildren(new Option('指定しない',''),...subs.map(name=>new Option(name,name)));
  middle.value=sub;
  middle.parentElement.hidden=!subs.length;
  syncQuick();
 }
 for(const item of quickChoices){
  const control=expenseChoice(item.label,()=>{
   const current=category.value===item.key&&middle.value===item.middle;
   setCategory(current?'':item.key,current?'':item.middle);
  });
  item.control=control;
  quick.append(control);
 }
 category.onchange=()=>setCategory(category.value);
 middle.onchange=syncQuick;
 setCategory('');

 if(saved){
  const status=el('p',saved+'を保存しました','expense-status');
  status.setAttribute('role','status');
  form.append(status);
 }
 let savedAmount=0;
 saveForm(form,'保存する','entry.add',()=>{
  const value=amountValue(total);
  if(!value){total.focus();throw Error('金額を1円以上の整数で入力してください');}
  if(!payment)throw Error('支払元を選んでください');
  const counterparty=!asAdvance.checked?'':party.value===newPartyValue?newParty.value.trim():party.value.slice(5);
  if(asAdvance.checked&&!counterparty){(party.value===newPartyValue?newParty:party).focus();throw Error('立替相手を選んでください');}
  const read=()=>({amount:value,category:category.value,middle:middle.value,person:person.value});
  const parts=split.checked?splitRows.map(row=>({amount:amountValue(row.input),...row.read()})):[read()];
  if(parts.some(part=>part.amount<1))throw Error('内訳の金額を1円以上で入力してください');
  if(parts.reduce((sum,part)=>sum+part.amount,0)!==value)throw Error('内訳の合計と取引総額を一致させてください');
  return {id:crypto.randomUUID(),date:date.value,type:asAdvance.checked?'advance':'expense',amount:value,payment,
   bankEntry:data.accounts.some(account=>account.id===payment&&account.kind==='bank'),splits:parts,
   memo:memo.value||merchant.value,purchase:purchase.value,merchant:merchant.value,spendingKind:spending.value,
   savingsKind:savings.value,counterparty,settleMonth:settle.value};
 },values=>{savedAmount=values.amount;},()=>{
  if(dialog.open&&form.isConnected&&data)newExpenseForm('expense',yen(savedAmount),payment);
 });
 dialog.append(form);
 total.focus({preventScroll:true});
}

function entryForm(existing,type=existing?.type||'expense',original=null,targetMonth=''){
 if(!existing&&!original&&['expense','advance'].includes(type))return newExpenseForm(type);
 modal(existing?'取引を編集':original?'元の支出に紐づけて返金を記録':type==='expense'?'支出を入力':'入出金を記録');
 const initial=existing||original;const f=el('form'),basics=el('div',undefined,'form-grid'),date=field(basics,'日付','date',existing?.date||today,true),total=field(basics,'金額（円）','number',initial?.amount||'',true);f.append(basics);total.className='amount-input';total.min=1;if(targetMonth)monthlyDateLimits(date,targetMonth,true);
 const merchant=field(basics,'利用先（任意）','text',initial?.merchant||(!original?initial?.memo:'')||'');merchant.readOnly=!!existing?.merchant&&!!(existing.csvImported||Object.values(data.csvImports||{}).includes(existing.id));
 const purchase=field(basics,'購入内容（任意）','text',initial?.purchase||'');purchase.maxLength=500;
 const memo=field(basics,'メモ（任意）','text',existing?.memo||'');
 memo.maxLength=2000;
 let payment=initial?.payment||data.preferences.payments?.[type]||data.preferences.payment||'pink';const buy=['expense','advance','refund'].includes(type),allowed=buy?[...data.cards.map(c=>[c.id,c.name]),...accountOptions({include:existing||original?[payment]:[]})]:accountOptions({include:existing?[payment]:[]});if(!allowed.some(([id])=>id===payment)){if(existing)allowed.push([payment,payName(payment)+'（旧記録・確認対象）']);else payment=allowed[0][0];}const pay=el('div',undefined,'pay-buttons');const payButtons=[];for(const [id,label]of allowed){const b=button(label,()=>{payment=id;payButtons.forEach(([key,n])=>{n.className=key===id?'active':'';n.setAttribute('aria-pressed',String(key===id));});},id===payment?'active':'');if((original||existing?.relatedEntryId)&&id!==payment)b.disabled=true;b.setAttribute('aria-pressed',String(id===payment));payButtons.push([id,b]);pay.append(b);}f.append(el('p',buy?'支払い元':'入金先','muted'),pay);
 const single=el('div',undefined,'form-grid'),singleRead=categoryFields(single,initial?.splits[0]||{},type);f.append(single);const split=field(f,'カテゴリに分けるときだけ、内訳を追加','checkbox');split.checked=(existing?.splits.length||0)>1;const splitHost=el('div'),splitRows=[],splitTotal=el('p',undefined,'notice');function addSplit(part={}){const box=el('div',undefined,'split-row'),n=field(box,'この内訳の金額（円）','number',part.amount||'',true),read=categoryFields(box,part,type);const record={box,n,read};box.append(button('この内訳を削除',()=>{box.remove();splitRows.splice(splitRows.indexOf(record),1);update();},'text danger'));n.oninput=update;splitRows.push(record);splitHost.append(box);update();}function update(){const sum=splitRows.reduce((n,r)=>n+Number(r.n.value||0),0);splitTotal.textContent='内訳合計 '+yen(sum)+' ／ 総額 '+yen(Number(total.value||0));}splitHost.append(button('＋ 内訳を追加',()=>addSplit()));for(const part of existing?.splits.length>1?existing.splits:[])addSplit(part);splitHost.append(splitTotal);f.append(splitHost);const toggle=()=>{single.hidden=split.checked;splitHost.hidden=!split.checked;single.querySelectorAll('input,select').forEach(n=>n.disabled=split.checked);splitHost.querySelectorAll('input,select').forEach(n=>n.disabled=!split.checked);};split.onchange=()=>{if(split.checked&&!splitRows.length){addSplit({amount:Number(total.value)||'',...singleRead()});addSplit();}toggle();};toggle();total.oninput=update;
 const paymentDetails=details(f,'立替・精算（必要なときだけ）');paymentDetails.open=['advance','recovery'].includes(type);
 const asAdvance=['expense','advance'].includes(type)?field(paymentDetails,'立替として記録する','checkbox'):null;
 if(asAdvance)asAdvance.checked=type==='advance';
 const party=asAdvance||['advance','recovery'].includes(type)?field(paymentDetails,'精算相手','text',existing?.counterparty||'',!asAdvance):null;
 let link=null;
 if(type==='recovery'){
  const options=data.entries.filter(e=>e.type==='advance'&&!e.void).map(e=>[e.id,e.date+' '+e.counterparty+' '+yen(e.amount)]);
  if(existing?.linkedAdvanceId&&!options.some(([id])=>id===existing.linkedAdvanceId))options.push([existing.linkedAdvanceId,'既存の関連付け']);
  link=select(f,'回収する立替（任意）',[['','指定しない'],...options],existing?.linkedAdvanceId||'');
 }
 if(asAdvance){const updateAdvance=()=>{party.required=asAdvance.checked;party.disabled=!asAdvance.checked;};asAdvance.onchange=updateAdvance;updateAdvance();}
 const advanced=details(f,'支出区分・詳しい指定');
 const spending=select(advanced,'支出区分',[['','未設定'],...spendingKinds],existing?.spendingKind||'');
 const savings=select(advanced,'積立の種類',[['','指定なし'],'カード投資積立'],existing?.savingsKind||'');
 const settle=field(advanced,'従来の集計に使う反映月','month',existing?.settleMonth||today.slice(0,7));if(existing?.legacyIds?.length)f.append(el('p','旧記録の原本は保持します。残高に未反映の記録は、編集しても自動反映しません。','notice'));
 saveForm(f,'保存する',existing?'entry.edit':'entry.add',()=>{const value=amount(total),parts=split.checked?splitRows.map(r=>({...r.read(),amount:amount(r.n)})):[{...singleRead(),amount:value}];if(parts.reduce((n,p)=>n+p.amount,0)!==value)throw Error('内訳の合計と取引総額を一致させてください');if(parts.some(p=>!p.category))throw Error('大カテゴリを選んでください');return {id:existing?.id||crypto.randomUUID(),date:date.value,type:asAdvance?(asAdvance.checked?'advance':'expense'):type,amount:value,payment,bankEntry:data.accounts.some(a=>a.id===payment&&a.kind==='bank'),splits:parts,memo:memo.value||(!existing&&!original?merchant.value:''),purchase:purchase.value,merchant:merchant.value,spendingKind:spending.value,savingsKind:savings.value,counterparty:party?.disabled?'':party?.value||'',linkedAdvanceId:link?.value||'',...(original&&{relatedEntryId:original.id}),settleMonth:settle.value};});dialog.append(f);total.focus();}
function entryTitle(e){
 return [e.purchase,e.merchant||e.memo].filter(Boolean).join(' ／ ')||e.splits.map(p=>p.category).join('・');
}
function editEntryButton(e){
 const edit=button('編集',()=>entryForm(e));
 edit.dataset.returnFocus='entry:'+e.id;
 edit.setAttribute('aria-label',entryTitle(e)+'を編集');
 return edit;
}
function entryClassification(e){
 const group=el('div',undefined,'record-stack');
 for(const part of e.splits)group.append(el('div',[part.category,part.middle].filter(Boolean).join(' › ')+
  (e.splits.length>1?' ／ '+yen(part.amount):'')+
  (part.middle==='未整理'&&part.originalClassification?' ／ 旧分類：'+part.originalClassification.category:'')));
 return group;
}
function entryPeople(e){
 return [...new Set(e.splits.map(part=>part.person||'未設定'))].join(' ／ ');
}
function transactionPayment(record){
 const names=record.payments.map(id=>id==='legacy-unmapped'?'旧支払元（要確認）':payName(id));
 return names.join(['transfer','bill'].includes(record.type)?' → ':' ／ ')||'—';
}
function transactionStatus(record){
 const status=transactionStates[record.status];
 return record.billingPending?status+'・請求月未確定':status;
}
function transactionParts(record,key){
 const values=new Set(record.parts.map(part=>key==='category'?
  [part.category,part.middle].filter(Boolean).join(' › '):part.person||'未設定').filter(Boolean));
 return [...values].join(' ／ ')||'—';
}
function transactionDetail(record,byId){
 modal(record.name);
 const description=el('p',[record.dateKind||'記録日',record.date,transactionTypes[record.type],transactionStatus(record)].join(' ／ '),'muted');
 dialog.append(description);
 metric(dialog,'取引金額',record.amount,{display:record.amount===null?'金額未確定':yen(record.amount)});
 dialog.append(el('p','支払元・入金先　'+transactionPayment(record)));
 if(record.parts.length){
  dialog.append(el('p','分類　'+transactionParts(record,'category')),el('p','対象者　'+transactionParts(record,'person')));
 }
 if(record.billingMonth)dialog.append(el('p','引落月　'+record.billingMonth));
 if(record.spendingKind)dialog.append(el('p','支出区分　'+record.spendingKind));
 if(record.memo)dialog.append(el('p','メモ　'+record.memo,'transaction-memo'));
 const controls=recordActions();
 const action=record.action;
 if(action&&record.status!=='cancelled'){
  if(action.type==='entry'){
   const entry=data.entries.find(e=>e.id===action.id);
   const savingsBacked=(data.savingsGoalEvents||[]).some(event=>event.entryId===entry.id);
   const settled=activeAdvanceSettlements(data).some(settlement=>settlement.items.some(item=>item.id===entry.id));
   if(!savingsBacked){
    controls.append(editEntryButton(entry));
    if(!settled)controls.append(commandButton('取り消す','entry.void',{id:entry.id,reason:'統合収支一覧から取引取消'},'danger'));
    if(entry.type==='expense')controls.append(button('この支出の返金を記録',()=>entryForm(null,'refund',entry)));
   }
   if(!entry.ledgerIncluded&&!entry.balanceIncludedExternally&&data.startDate&&entry.date>=data.startDate){
    controls.append(button('残高へ反映',()=>entryApplyForm(entry)));
   }
  }
  if(action.type==='bill'){
   const bill=data.bills.find(b=>b.id===action.id);
   controls.append(button('請求・引落を確認',()=>billForm(bill)));
  }
  if(action.type==='cashPlan'){
   const plan=data.cashPlans.find(p=>p.id===action.id);
   controls.append(button('入金・振替の詳細',()=>cashPlanDetail(plan)));
  }
  if(action.type==='plan'){
   const plan=data.plans.find(p=>p.id===action.id);
   if(plan.status==='confirmed')controls.append(commandButton('引落・利用登録を取り消す','plan.undo',{id:plan.id,reason:'統合収支一覧から固定費確認取消'},'danger'));
   else if(plan.status==='planned')planRow(controls,plan);
  }
  if(action.type==='cardPlan'){
   const plan=data.cardPurchasePlans.find(p=>p.id===action.id),card=data.cards.find(c=>c.id===plan.cardId);
   if(card)controls.append(button('予定を変更',()=>cardPurchasePlanForm(card,plan)),
    commandButton('予定を取り消す','card.purchasePlan.status',{id:plan.id,status:'cancelled'},'danger'));
  }
  if(action.type==='transfer'&&!(data.savingsGoalEvents||[]).some(event=>event.transferId===action.id)){
   controls.append(commandButton('振替を取り消す','transfer.undo',{id:action.id,reason:'統合収支一覧から振替取消'},'danger'));
  }
  if(action.type==='adjustment')controls.append(commandButton('残高調整を取り消す','adjustment.undo',{id:action.id,reason:'統合収支一覧から調整取消'},'danger'));
 }
 if(record.type==='adjustment'&&action?.type==='adjustment'){
  const saved=data.adjustments.find(item=>item.id===action.id);
  metric(dialog,'調整前の残高',saved.expected);
  metric(dialog,'調整後の残高',saved.actual);
 }
 if(tab==='entries'&&record.status!=='planned')for(const id of record.payments){
  if(data.accounts.some(account=>account.id===id))controls.append(button(payName(id)+'の入出金履歴',()=>openAdvanceAccount(id,record.date)));
 }
 if(record.advanceId)controls.append(button('立替の詳細を開く',()=>advanceDetail(record.advanceId)));
 if(controls.childElementCount)dialog.append(controls);
 const links=record.related.map(id=>byId.get(id)).filter(Boolean);
 if(links.length){
  const related=details(dialog,'関連記録 '+links.length+'件');
  if(links.length<=4)related.open=true;
  related.append(recordActions(...links.map(link=>button(link.date+' '+link.name,()=>transactionDetail(link,byId)))));
 }
}
function entryApplyForm(entry){
 modal('開始残高との二重反映を確認');
 const f=el('form'),payment=select(f,'実際の支払元・入金先',payments(),entry.payment),
  confirmInput=field(f,'開始日の取引前残高に含めていない取引です','checkbox','',true);
 saveForm(f,'確認して残高へ反映','entry.apply',()=>({id:entry.id,payment:payment.value,confirm:confirmInput.checked}));
 dialog.append(f);
}
function transactionButton(record,byId){
 const view=button('詳細',()=>transactionDetail(record,byId));
 view.dataset.returnFocus='transaction:'+record.id;
 view.setAttribute('aria-label',record.name+'の詳細');
 return view;
}
function showTransactionBreakdown(name,items,byId){
 modal(name+'の内訳');
 if(!items.length){
  dialog.append(el('p','対象の明細はありません。','muted'));
  return;
 }
 const table=recordTable(dialog,[['日付','date'],['内容','title'],['集計額','money'],['操作','action']],{classes:'responsive-records'});
 for(const {row:record,value} of items){
  recordRow(table,[dateCell(record.date),record.name,yen(value),recordActions(transactionButton(record,byId))]);
 }
}
function entriesPage(){
 const s=section('統合収支一覧'),all=budgetTransactions(data,summary),byId=new Map(all.map(row=>[row.id,row]));
 const entries=new Map(data.entries.map(entry=>[entry.id,entry]));
 const headline=el('div',undefined,'transaction-headline');
 s.append(headline);
 const toolbar=el('div',undefined,'record-toolbar transaction-toolbar');
 const period=select(toolbar,'検索期間',[['month','月別'],['all','全期間']],entryFilters.period||'month');
 const monthInput=field(toolbar,'表示月','month',entryFilters.month||today.slice(0,7));
 const search=field(toolbar,'店舗・摘要・メモ','search',entryFilters.search||'');
 s.append(toolbar);
 const advanced=details(s,'絞り込み');
 advanced.open=!!entryFilters.expanded;
 const filters=el('div',undefined,'record-toolbar transaction-filters');
 advanced.append(filters);
 const categories=[...new Set(all.flatMap(row=>row.parts.flatMap(part=>[part.category,part.originalClassification?.category])).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));
 const people=[...new Set([...(data.people||defaultPeople),...all.flatMap(row=>row.parts.map(part=>part.person)).filter(Boolean)])];
 const controls={
  from:field(filters,'開始日','date',entryFilters.from||''),
  to:field(filters,'終了日','date',entryFilters.to||''),
  amount:field(filters,'金額（円・完全一致）','text',entryFilters.amount||''),
  category:select(filters,'カテゴリ',[['','すべて'],...categories],entryFilters.category||''),
  person:select(filters,'対象者',[['','全員'],['$unset','対象者未設定'],...people],entryFilters.person||''),
  payment:select(filters,'支払元・入金先',[['','すべて'],...payments(),...(all.some(row=>row.payments.includes('legacy-unmapped'))?[['legacy-unmapped','旧支払元（要確認）']]:[])],entryFilters.payment||''),
  kind:select(filters,'取引種別',[['','すべて'],...Object.entries(transactionTypes)],entryFilters.kind||''),
  status:select(filters,'状態',[['','すべて'],...Object.entries(transactionStates)],entryFilters.status||''),
  unorganized:field(filters,'未分類のみ','checkbox'),
 };
 controls.amount.inputMode='numeric';
 controls.unorganized.checked=!!entryFilters.unorganized;
 advanced.ontoggle=()=>{entryFilters.expanded=advanced.open;};
 let visibleEntries=[];
 const more=details(s,'取引の登録・精算');
 more.append(recordActions(...[['income','収入'],['advance','立替'],['recovery','回収'],['refund','返金']].map(([type,label])=>button(label,()=>entryForm(null,type))),button('立替を精算',advanceSettlementForm)));
 s.append(button('表示中を一括分類',()=>bulkEntryForm(visibleEntries)));
 const count=el('p',undefined,'transaction-count');
 count.setAttribute('role','status');
 const amounts=details(s,'検索結果の金額');
 const amountList=el('div',undefined,'transaction-amounts');amounts.append(amountList);
 const list=el('div');
 const directed=el('div',undefined,'record-actions');
 s.append(directed,count,list);
 const draw=()=>{
  monthInput.disabled=period.value==='all';
  const selectedMonth=monthInput.value||today.slice(0,7);
  const filter=Object.fromEntries(Object.entries(controls).map(([key,input])=>[key,key==='unorganized'?input.checked:input.value]));
  entryFilters={...filter,period:period.value,month:selectedMonth,search:search.value,expanded:advanced.open,visibleLimit:entryFilters.visibleLimit,annualScope:entryFilters.annualScope};
  const {totals,breakdown}=monthlyTransactions(all,selectedMonth,today);
  const totalsGrid=el('div',undefined,'transaction-summary');
  headline.replaceChildren(el('p',monthLabel(selectedMonth)+'の収支（利用日・取引日基準）','muted'),totalsGrid,
   el('p','支出は返金後・差額免除を含む額。未精算額は月末時点（当月は今日まで）。','muted'));
  for(const [key,name] of Object.entries(monthMetrics)){
   const control=button(yen(totals[key]),()=>showTransactionBreakdown(name,breakdown[key],byId),'transaction-total');
   control.prepend(el('small',name));
   if(totals[key]<0)control.classList.add('negative');
   totalsGrid.append(control);
  }
  const scope=entryFilters.annualScope;
  directed.replaceChildren();
  if(scope)directed.append(el('span',scope.label+(scope.from==='home'?'（ホームから）':'（年間一覧から）'),'badge'),
   button(scope.from==='home'?'ホームへ戻る':'年間一覧へ戻る',()=>openBudgetTab(scope.from||'annual')),button('絞り込みを解除',()=>{
    delete entryFilters.annualScope;
    controls.category.value='';
    draw();
   }));
  const source=scope?all.filter(record=>scope.refs.has(record.id)):all;
  const found=filterTransactions(source,{...filter,month:period.value==='all'?'':selectedMonth,search:search.value},payName);
  visibleEntries=found.filter(row=>row.entryId&&row.status!=='cancelled').map(row=>entries.get(row.entryId)).filter(e=>e&&!['income','recovery'].includes(e.type));
  count.textContent=found.length.toLocaleString('ja-JP')+'件';
  const sums=new Map();
  for(const row of found){
   if(row.status==='cancelled'||row.amount===null||row.countable===false)continue;
   const kind=transactionTypes[row.type]+(row.status==='planned'?'（予定）':'');
   sums.set(kind,(sums.get(kind)||0)+row.amount);
  }
  amountList.replaceChildren();
  for(const [label,value] of sums)metric(amountList,label,value);
  if(!sums.size)amountList.append(el('p','金額が確定・登録された対象明細はありません。','muted'));
  if(sums.size===1){
   const [[kind,value]]=sums;
   count.textContent+=' ／ '+kind+' 合計 '+yen(value);
  }else{
   const sum=field=>found.reduce((total,row)=>total+(row.impact[field]||0),0);
   count.textContent+=' ／ 検索結果の収入 '+yen(sum('income'))+'・支出 '+yen(sum('expense'));
  }
  list.replaceChildren();
  if(!found.length){list.append(el('p','この条件の記録はありません。','muted'));return;}
  const table=recordTable(list,[['日付','date'],['内容','title'],['金額','money'],['取引種別','kind'],['支払元・入金先','payment'],
   ['カテゴリ','category'],['対象者','person'],['状態','status'],['操作','action']],{classes:'responsive-records unified-records'});
  function appendRows(start,limit=100){
   const end=Math.min(start+limit,found.length);
   for(const record of found.slice(start,end)){
    const title=el('div',undefined,'record-stack');
    title.append(el('strong',record.name),el('small',transactionTypes[record.type]+'・'+transactionStatus(record),'txn-mobile-status'));
    const date=el('div',undefined,'record-stack');
    date.append(dateCell(record.date));
    if(record.dateKind)date.append(el('small',record.dateKind));
    recordRow(table,[date,title,record.amount===null?'未確定':yen(record.amount),transactionTypes[record.type],transactionPayment(record),
     transactionParts(record,'category'),transactionParts(record,'person'),transactionStatus(record),
     recordActions(transactionButton(record,byId))],record.status==='cancelled'?'txn-cancelled':'');
   }
   loadMore.hidden=end>=found.length;
   nextStart=end;
   entryFilters.visibleLimit=Math.max(entryFilters.visibleLimit||100,end);
  }
  let nextStart=0;
  const loadMore=button('さらに表示',()=>appendRows(nextStart));
  list.append(loadMore);
  appendRows(0,entryFilters.visibleLimit||100);
 };
 const refilter=event=>{
  if(event?.target===period||event?.target===monthInput||event?.target===controls.category)delete entryFilters.annualScope;
  entryFilters.visibleLimit=100;draw();
 };
 for(const input of [period,monthInput,search,...Object.values(controls)])input[input===search||input===controls.amount?'oninput':'onchange']=refilter;
 draw();
 const daily=details(root,'日別の利用額を確認');dailyTotal(daily);
}
function accountMonthPicker(box){
 const view=summary.accountMonth;
 if(!view)return null;
 const controls=el('div',undefined,'account-month-controls');
 const input=field(controls,'表示する年月','month',view.selected,true);
 input.min=view.min;
 input.max=view.max;
 const change=async value=>{
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)||value<view.min||value>view.max){
   input.value=view.selected;
   return;
  }
  const setMonth=selected=>{if(tab==='funding')fundingMonth=selected;else accountViewMonth=selected;};
  setMonth(value);
  try{await load();}catch(err){setMonth(view.selected);input.value=view.selected;throw err;}
 };
 input.onchange=()=>change(input.value).catch(error);
 const shift=offset=>{
  const [year,month]=view.selected.split('-').map(Number);
  return new Date(Date.UTC(year,month-1+offset,1)).toISOString().slice(0,7);
 };
 const previous=button('‹ 前月',()=>change(shift(-1))),next=button('翌月 ›',()=>change(shift(1)));
 previous.disabled=view.selected<=view.min;
 next.disabled=view.selected>=view.max;
 controls.prepend(previous);
 controls.append(next);
 box.append(controls);
 return view;
}
function accountFundingAmount(account){
 if(account.required===null)return '開始残高未設定';
 if(account.required>0)return (account.incomplete||account.estimatedPayment?'見込 ':'')+yen(account.required)+' 準備';
 if(account.incomplete)return '登録分は準備不要・要確認';
 return account.estimatedPayment?'準備不要（見込）':'準備不要';
}
function accountMoney(host,label,value){
 const item=el('div');
 item.append(el('dt',label),el('dd',typeof value==='string'?value:yen(value),value<0?'negative':''));
 host.append(item);
}
function accountFundingDetails(host,account,view,openStatement){
 const panel=details(host,accountFundingAmount(account));
 panel.className='passbook-funding';
 const figures=el('dl',undefined,'passbook-figures');
 const current=view.selected===today.slice(0,7);
 accountMoney(figures,current?'見込の起点（現在残高）':'月初残高（見込）',account.basis);
 accountMoney(figures,'引落・支出予定合計',account.unknownPayment?yen(account.totals.payments)+' ＋ 未確定':account.totals.payments);
 accountMoney(figures,'入金予定',account.totals.income);
 accountMoney(figures,'振替入金予定',account.totals.transferIn);
 accountMoney(figures,'振替出金予定',account.totals.transferOut);
 if(account.reserved)accountMoney(figures,'積立として確保済み',account.reserved);
 panel.append(figures);
 if(account.incomplete)panel.append(el('p','未登録の金額や照合待ちがあります。見込には確認できた取引を反映しています。','notice'));
 const debit=account.nextDebit;
 if(debit){
  const heading=el('h3','次の出金・引落 · '+dateWithSlashes(debit.date));
  const next=el('dl',undefined,'passbook-figures');
  accountMoney(next,'当日の出金・引落額',debit.unknown?yen(debit.cost)+' ＋ 未確定':debit.cost);
  accountMoney(next,'引落前日までの予定入金・振替',debit.incomingBefore);
  accountMoney(next,'出金・引落直前の残高見込',debit.before);
  accountMoney(next,'この日までに追加で準備',debit.unknown?(debit.gap>0?'登録分 '+yen(debit.gap)+'・要確認':'要確認'):debit.gap);
  panel.append(heading,next);
 }else panel.append(el('p','この月に残っている出金・引落予定はありません。','muted'));
 if(account.deadlines.length){
  const list=el('ol',undefined,'funding-deadlines');
  for(const step of account.deadlines){
   const item=el('li');
   row(item,dateWithSlashes(step.date)+' まで',yen(step.amount),
    step.items.join('・')+(step.total!==step.amount?' ／ 累計 '+yen(step.total):'')).classList.add('funding-deadline');
   list.append(item);
  }
  panel.append(el('h3','準備する期限と金額'),list);
 }
 if(debit)panel.append(el('p','同日の予定入金は、引落の後に入る前提で計算しています。','muted'),
  button('引落・支出の明細を見る',openStatement,'text passbook-action'));
}
function accountTransactionInfo(item,id){
 if(item.status==='planned'){
  const other=item.kind==='transfer'?(item.from===id?' → '+payName(item.to):payName(item.from)+' → '):'';
  return {
   name:item.kind==='transfer'&&item.to===id?other+item.name:item.name+other,
   state:item.unknown?'金額未確定':item.kind==='bill'?(item.uncertain?'請求見込':'請求確定・引落予定'):'予定',
   action:()=>openFundingSource(item),
  };
 }
 const key=item.source.replace(/^undo:/,'');
 const transfer=data.transfers.find(t=>t.id===key);
 const adjustment=data.adjustments.find(a=>a.id===key);
 const settlement=(data.advanceSettlements||[]).find(a=>a.id===key);
 const bill=data.bills.find(b=>b.source===key||'payment:'+b.id===key);
 const entry=key.startsWith('entry:')?data.entries.find(e=>e.id===key.slice(6)):null;
 const fixed=data.plans.find(p=>p.status==='confirmed'&&'entry:'+p.entryId===key);
 const reversal=item.reversal||item.source.startsWith('undo:');
 const records=[];
 if(bill)records.push('bill:'+bill.id);
 else if(transfer)records.push('transfer:'+transfer.id);
 else if(adjustment)records.push('adjustment:'+adjustment.id);
 else if(settlement)records.push(...settlement.items.filter(part=>part.received)
  .map(part=>'recovery:'+settlement.id+':'+part.id));
 else if(entry)records.push('entry:'+entry.id);
 const name=transfer?payName(transfer.from)+' → '+payName(transfer.to):
  adjustment?'残高調整':settlement?'立替回収':bill?payName(bill.cardId)+'の引落':
  entry?.purchase||entry?.memo||entry?.splits.map(part=>part.category).join('・')||item.reason||'入出金';
 const kind=transfer?'資金移動':adjustment?'残高調整':settlement||entry?.type==='recovery'?'立替回収':
  bill?'カード引落':fixed?'固定費':entry?.type==='refund'?'返金':
  item.delta>0?'入金':'出金';
 return {name,state:reversal?'取消の反対記録':kind+'・確定済み',
  action:records.length?()=>accountTransactionDetail(name,records,item):null};
}
function accountTransactionDetail(name,ids,item){
 const list=new Map(budgetTransactions(data,summary).map(record=>[record.id,record]));
 const found=ids.map(id=>list.get(id)).filter(Boolean);
 if(found.length===1){transactionDetail(found[0],list);return;}
 modal(name);
 metric(dialog,'口座への反映額',item.delta);
 for(const record of found)dialog.append(button(record.memo||record.name,()=>transactionDetail(record,list)));
}
async function openAccountRecords(id,kind=''){
 if(!canLeaveDialog())return;
 if(dialog.open)dialog.close();
 returnTo=null;
 entryFilters={period:'all',payment:id,kind,expanded:true};
 await openBudgetTab('entries');
}

function accountStatement(host,a,account,view,mode='all'){
 const statement=details(host,'明細を見る');
 statement.className='passbook-statement';
 statement.open=true;
 const opening=account?.recordedOpening;
 if(opening!=null)statement.append(el('p','口座の記録開始 '+a.openingDate+' · '+yen(opening),'muted'));
 const items=(account?.transactions||[]).filter(item=>{
  if(mode==='current')return item.status==='posted';
  if(mode==='in')return item.status==='planned'&&item.to===a.id;
  if(mode==='out')return item.status==='planned'&&item.from===a.id;
  return true;
 });
 if(!items.length){
  statement.append(el('p','この月の入出金や予定はまだありません。','muted'));
  return statement;
 }
 const table=recordTable(statement,[['日付','date'],['内容・状態','title'],['入出金','money'],['取引後残高','balance']],{
  caption:a.name+' · '+monthLabel(view.selected)+'の明細',classes:'responsive-records account-records',
 });
 for(const item of items){
  const isPlanned=item.status==='planned',info=accountTransactionInfo(item,a.id);
  const title=el('div',undefined,'record-stack');
  title.append(el('strong',info.name),el('small',info.state,'passbook-status'));
  if(item.overdue)title.append(el('small','当初 '+dateWithSlashes(item.originalDate)+' · 未確定'));
  if(info.action)title.append(button('確認・操作',info.action,'text passbook-action'));
  const value=item.unknown?'未確定':(item.delta>0?'+':'')+yen(item.delta);
  const {cells}=recordRow(table,[dateCell(item.date),title,value,yen(item.balance)],isPlanned?'passbook-planned':'');
  if(item.delta<0)cells[2].classList.add('negative');
  if(item.balance<0)cells[3].classList.add('negative');
  if(isPlanned&&item.balance!==null)cells[3].append(el('small',account.incomplete?'登録分の見込':'見込'));
 }
 return statement;
}
function accountFigures(a,projection,view,mode='all'){
 modal(a.name+'の残高と入出金');
 if(a.hidden)dialog.append(el('p','非表示の保管場所です。残高と履歴は引き続き管理されます。','muted'));
 const current=view.selected===today.slice(0,7),historical=view.selected<today.slice(0,7);
 const figures=el('dl',undefined,'passbook-figures passbook-balances');
 accountMoney(figures,'現在残高',a.balance);
 accountMoney(figures,'開始残高',a.opening);
 accountMoney(figures,historical?'月初残高（実績）':current?'月初残高（実績）':'月初残高（見込）',projection?.opening);
 accountMoney(figures,historical?'月末残高（実績）':'月末残高見込',projection?.monthEnd);
 if(!historical)accountMoney(figures,'この口座で確保済みの積立',projection?.reserved);
 dialog.append(figures);
 if(mode==='current'&&!current)dialog.append(el('p','現在残高は今日時点です。表示中の履歴は'+monthLabel(view.selected)+'の記録です。','muted'));
 if(projection&&!historical)accountFundingDetails(dialog,projection,view,()=>{
  if(mode==='current'||mode==='in'){accountFigures(a,projection,view,'out');return;}
  statement.open=true;
  statement.firstElementChild.focus();
 });
 const statement=accountStatement(dialog,a,projection,view,mode);
 dialog.append(recordActions(
  button('残高を更新',()=>a.opening===null?openAccountForm(a):adjustForm(a)),
  button('口座を管理',()=>accountManagement(a,view)),
  button('全期間の収支明細',()=>openAccountRecords(a.id)),
  button('振替履歴を探す',()=>openAccountRecords(a.id,'transfer'))));
}
function annualPage(){
 const model=summary.annual;
 const host=section('年間収支一覧');
 if(!model)return;
 annualYear=String(model.year);
 const toolbar=el('div',undefined,'annual-controls');
 const picker=select(toolbar,'表示する年',Array.from({length:model.max-model.min+1},(_,index)=>{
  const year=model.max-index;
  return [year,year+'年'];
 }),annualYear);
 picker.onchange=async()=>{
  annualYear=picker.value;
  annualPosition={top:0,left:0,page:0};
  const url=new URL(location.href);
  url.searchParams.set('year',annualYear);
  history.replaceState(null,'',url);
  await load();
 };
 toolbar.append(el('p','単位 円 ／ 実績は '+model.asOf+' まで','muted'));
 host.append(toolbar,el('p','収支は利用・取引日、請求は請求月、引落と口座は入出金日が基準です。残高の年計列は12月末を表示します。','muted'));
 const area=el('div',undefined,'annual-scroll');
 area.tabIndex=0;
 area.setAttribute('role','region');
 area.setAttribute('aria-label','12か月の年間収支表');
 host.append(area);
 const table=el('table',undefined,'annual-table');
 area.append(table);
 const head=el('thead'), tr=el('tr');
 head.append(tr);
 table.append(head);
 for(const [index,label] of ['項目',...model.months.map((_,index)=>(index+1)+'月'),'年間合計'].entries()){
  const th=el('th',label);th.scope='col';
  const coverage=model.months[index-1]?.coverage;
  if(coverage)th.append(el('small',{actual:'実績',partial:'当月',future:'将来',missing:'記録なし'}[coverage]));
  tr.append(th);
 }
 const body=el('tbody');
 table.append(body);
 const shown=(amount,state,placeholder)=>{
  if(amount==null)return placeholder||'—';
  const label=amount.toLocaleString('ja-JP');
  return state?label+' '+state:label;
 };
 const cell=(amount,action=null,state='',placeholder='')=>({amount,action,state,placeholder});
 const total=values=>{
  const known=values.filter(item=>item.amount!=null);
  return cell(known.length?known.reduce((n,item)=>n+item.amount,0):null,null,
   known.some(item=>['暫定','要確認','未確認あり'].includes(item.state))||values.some(item=>item.placeholder==='金額未確認')?'要確認':
    known.some(item=>item.state==='予定')?'予定':'');
 };
 const rows=[];
 function add(key,label,values,{parent='',emphasis=false,closing=false}={}){
  rows.push({key,label,values,parent,emphasis,closing});
 }
 function addGroup(key,label,parent=''){rows.push({key,label,parent,group:true});}
 const periods=model.months;
 const all=budgetTransactions(data,summary),byId=new Map(all.map(record=>[record.id,record]));
 const openEntries=(label,refs,selected,category='')=>{
  entryFilters={period:'month',month:selected,category,expanded:!!category,annualScope:{refs:new Set(refs),label}};
  return openBudgetTab('entries');
 };
 function baseActual(period,key,label){
  const hasRecord=period.coverage==='actual'||period.coverage==='partial'||period.refs[key].length;
  return cell(hasRecord?period.totals[key]:null,hasRecord?()=>openEntries(label,period.refs[key],period.month):null,
   period.coverage==='partial'?'途中':'',period.coverage==='future'?'将来':'記録なし');
 }
 for(const [key,label] of [['income','収入合計'],['expense','支出合計'],['balance','月間収支']]){
  add(key,label,periods.map(m=>baseActual(m,key,label)),{emphasis:true});
 }
 const definitions=new Map(periods.flatMap(m=>m.groups).map(group=>[group.id,group]));
 function groupRow(key,label,parent,category=''){
  add(key,label,periods.map(m=>{
   const data=m.groups.find(group=>group.id===key);
   return cell(data?.amount??null,data?()=>openEntries(label,data.refs,m.month,category):null);
  }),{parent});
 }
 addGroup('income-details','収入の内訳');
 for(const [id,label] of [['salary','給与（入金月）'],['child','児童手当'],['support','児童扶養手当'],['benefit','その他の手当'],['maintenance','養育費'],['other','その他収入']]){
  groupRow('income:'+id,label,'income-details');
 }
 add('salary-allocated','給与（生活予算への割当月）',periods.map(m=>cell(m.salaryBudget.amount,
  m.salaryBudget.refs.length?()=>annualRecords(m.month+'の生活予算に使う給与',m.salaryBudget.refs,byId):null)),{parent:'income-details'});
 add('salary-plans','給与の予算割当（予定）',periods.map(m=>annualPlanCell(m.salaryBudget.planned,m.month)),{parent:'income-details'});
 add('income-plans','未確定の入金予定',periods.map(m=>annualPlanCell(m.incomePlans,m.month,m.incomeReviews)));
 addGroup('expense-details','支出の内訳');
 for(const [id,label] of [['fixed','固定費'],['variable','変動費'],['special','特別支出']]){
  groupRow('expense:'+id,label,'expense-details');
 }
 addGroup('categories','カテゴリ別','expense-details');
 const sorted=prefix=>[...definitions.values()].filter(item=>item.id.startsWith(prefix)).sort((a,b)=>a.name.localeCompare(b.name,'ja'));
 for(const group of sorted('category:')){
  groupRow(group.id,group.name,'categories',group.name);
  for(const middle of sorted('middle:').filter(item=>item.parent===group.id))groupRow(middle.id,middle.name,group.id,group.name);
 }
 for(const [rootKey,label,prefix] of [['people','対象者別','person:'],['spending-kinds','支出区分別','spending:']]){
  addGroup(rootKey,label,'expense-details');
  for(const item of sorted(prefix))groupRow(item.id,item.name,rootKey);
 }
 for(const card of model.cards){
  for(const [key,label,mode] of [
   ['confirmed','請求確定額','bill'],['used','利用額','used'],['pending','うち請求月未確定・仮登録','pending'],
   ['unconfirmed','未確定の請求見込','bill'],['paid','実引落額','paid'],
  ]){
   add(card.id+':'+key,card.name+' '+label,periods.map(m=>{
    const item=m.cards.find(row=>row.id===card.id);
    const amount=item[key];
    const unknown=key==='unconfirmed'&&item.unknown;
    const action=amount!=null||unknown?()=>annualCardMonth(card,item,m.month,mode,byId):null;
    return cell(amount,action,unknown?'未確認あり':key==='unconfirmed'&&amount!=null?'暫定':'',
     unknown?'金額未確認':key==='confirmed'?'未確認':'—');
   }),['confirmed','used'].includes(key)?{emphasis:key==='confirmed'}:{parent:card.id+'-details'});
   if(key==='used')addGroup(card.id+'-details',card.name+' 未確定・引落の内訳');
  }
 }
 for(const [id,label,accounts] of [['all','月末口座・現金残高',model.accounts],
  ['cash','現金の月末合計',model.accounts.filter(account=>account.kind==='cash')]]){
  add('balance:'+id,label,periods.map(m=>{
   const records=m.accounts.filter(account=>accounts.some(item=>item.id===account.id));
   const known=records.filter(account=>account.end!=null);
   return cell(known.length?known.reduce((sum,item)=>sum+item.end,0):null,()=>annualAccounts(label,records,m.month),
    known.length<records.length&&known.length?'一部未設定':known.some(item=>item.state==='review')?'要確認':
    known.some(item=>item.state==='forecast')?'見込':'','未設定');
  }),{emphasis:true,closing:true});
  if(id==='cash')addGroup('cash-details','現金・銀行口座別の内訳');
 }
 for(const account of model.accounts){
  const accountKey='account:'+account.id;
  for(const [key,label] of [['end','月末残高'],['opening','月初残高'],['in','入金実績'],['out','出金実績'],
   ['plannedIn','入金予定'],['plannedOut','出金予定'],['carry','翌月繰越']]){
   add(accountKey+':'+key,key==='end'?account.name+' '+label:label,periods.map(m=>{
    const item=m.accounts.find(row=>row.id===account.id);
    const stock=['end','opening','carry'].includes(key);
    const planned=key.startsWith('planned');
    const value=planned?item[key]||null:m.coverage==='future'&&!stock?null:item[key];
    const state=stock&&value!=null?(item.state==='review'?'要確認':item.state==='forecast'?'見込':''):planned&&value!=null?'予定':'';
    return cell(value,()=>annualAccountMonth(account,item,m.month),state,item.end==null?'未設定':'—');
   }),{closing:['end','opening','carry'].includes(key),parent:key==='end'?'cash-details':accountKey+'-details'});
   if(key==='end')addGroup(accountKey+'-details',account.name+'の入出金内訳','cash-details');
  }
 }
 const index=new Map(rows.map(row=>[row.key,row]));
 const expandable=new Set(rows.map(row=>row.parent));
 function redraw(){
  body.replaceChildren();
  const visible=definition=>!definition.parent||annualExpanded.has(definition.parent)&&visible(index.get(definition.parent));
  for(const definition of rows.filter(visible)){
   const {key,label,values,emphasis,group,closing}=definition;
   const row=el('tr',undefined,emphasis?'annual-emphasis':'');
   const title=el('th');title.scope='row';
   if(expandable.has(key)){
    const toggle=button((annualExpanded.has(key)?'▾ ':'▸ ')+label,()=>{
     if(annualExpanded.has(key))annualExpanded.delete(key);else annualExpanded.add(key);
     redraw();
     body.querySelectorAll('button[data-annual-toggle]').forEach(item=>{
      if(item.dataset.annualToggle===key)item.focus({preventScroll:true});
     });
    },'annual-toggle');
    toggle.dataset.annualToggle=key;
    toggle.setAttribute('aria-expanded',String(annualExpanded.has(key)));
    title.append(toggle);
   }else title.textContent=label;
   if(definition.parent)title.classList.add('annual-indent');
   row.append(title);
   body.append(row);
   if(group){const empty=el('td');empty.colSpan=13;row.append(empty);continue;}
   const final=closing?values.at(-1):total(values);
   for(const [offset,value] of [...values,final].entries()){
    const {amount,action,state,placeholder}=value;
    const text=shown(amount,state,placeholder);
    const td=el('td',undefined,amount<0?'negative':undefined);
    if(action){
     const control=button(text,action,'annual-value');
     control.setAttribute('aria-label',label+' '+(offset<12?(offset+1)+'月':'年末')+' '+text);
     td.append(control);
    }else td.textContent=text;
    row.append(td);
   }
  }
 }
 redraw();
 area.scrollTop=annualPosition.top;
 area.scrollLeft=annualPosition.left;
 host.append(el('p','実績の年計は記録済みの月の合計です。固定費は固定費登録に紐づく支出、特別支出は登録済みカテゴリから集計します。未分類と対象者未設定は内訳から確認できます。','muted'));
}

function annualPlanCell(items,month,review=[]){
 const total=items.reduce((sum,item)=>sum+item.amount,0);
 return {amount:items.length?total:null,state:review.length?'要確認':items.length?'予定':'',placeholder:review.length?'要確認':'',action:items.length||review.length?()=>{
  modal(month+'の入金予定');
  for(const item of [...items,...review]){
   const r=row(dialog,item.name,yen(item.amount),item.date+' ／ '+payName(item.to)+(item.review?' ／ 未着金・照合を確認':''));
   const plan=(data.cashPlans||[]).find(p=>p.id===item.id);
   r.append(button(plan?'予定の詳細':'定期予定を確認',()=>plan?cashPlanDetail(plan):annualOpenTab('plans')));
  }
 }:null};
}

function annualOpenTab(name){
 if(!canLeaveDialog())return;
 if(dialog.open)dialog.close();
 returnTo=null;
 return openBudgetTab(name);
}

function annualRecords(label,refs,byId,host=null){
 if(!host){modal(label);host=dialog;}
 const records=refs.map(id=>byId.get(id)).filter(Boolean);
 if(!records.length){host.append(el('p','対象の登録明細はありません。','muted'));return;}
 const table=recordTable(host,[['日付','date'],['内容','title'],['金額','money'],['操作','action']],{classes:'responsive-records'});
 for(const record of records)recordRow(table,[dateCell(record.date),record.name,yen(record.type==='refund'?-record.amount:record.amount),
  recordActions(transactionButton(record,byId))]);
}

function annualCardMonth(card,item,month,mode,byId){
 modal(card.name+' '+monthLabel(month)+'の'+{bill:'請求明細',used:'利用明細',pending:'未確定の利用明細',paid:'引落明細'}[mode]);
 if(mode==='bill'){
  for(const bill of item.bills){
   const item=row(dialog,bill.month+'請求',yen(bill.amount),bill.date+' ／ '+(bill.confirmed?'請求確定':'請求未確定'));
   const original=data.bills.find(saved=>saved.id===bill.id);
   item.append(button(original?'請求・引落を確認':'カード画面を開く',()=>original?billForm(original):annualOpenTab('cards')));
   if(bill.refs.length)annualRecords('根拠明細',bill.refs,byId,details(dialog,'請求の利用明細'));
  }
  if(!item.bills.length)dialog.append(el('p','対象月の請求情報が未登録です。','muted'),button('カード画面を開く',()=>annualOpenTab('cards')));
 }else annualRecords('',item[{used:'useRefs',pending:'pendingRefs',paid:'paidRefs'}[mode]],byId,dialog);
}

function annualAccounts(label,records,month){
 modal(monthLabel(month)+' '+label);
 for(const item of records){
  const account=data.accounts.find(account=>account.id===item.id);
  if(!account)continue;
  row(dialog,account.name,yen(item.end),{actual:'実績',forecast:'見込み',review:'登録分の見込み・要確認',missing:'未設定'}[item.state])
   .append(button('入出金の明細',()=>annualAccountMonth(account,item,month)));
 }
}

function annualAccountMonth(account,item,month){
 modal(account.name+' '+monthLabel(month)+'の入出金');
 const saved=data.accounts.find(record=>record.id===account.id);
 const range=el('dl',undefined,'passbook-figures');
 dialog.append(range);
 for(const [label,amount] of [['月初残高',item.opening],['入金実績',item.in],['出金実績',item.out],
  ['入金予定',item.plannedIn],['出金予定',item.plannedOut],['月末残高・翌月繰越',item.end]])accountMoney(range,label,amount);
 if(item.state==='review')dialog.append(el('p','登録分の見込みです。明細にある予定・未確認の支払いを確認してください。','notice'));
 accountStatement(dialog,saved,{...item,incomplete:item.state==='review'},{selected:month});
 dialog.append(button('口座画面を開く',()=>annualOpenTab('accounts')));
}

function accountsPage(){
 const overview=section('口座・現金');
 overview.className='account-overview';
 const view=accountMonthPicker(overview);
 if(!view)return;
 const historical=view.selected<today.slice(0,7);
 const forecastLabel=historical?'月末実績':'月末見込み';
 const cash=summary.cashBalance;
 const funds=summary.funds;
 const balances=el('div',undefined,'account-totals');
 const cashDetail=details(overview,'現金の合計内訳');
 cashDetail.id='cash-balance-details';
 for(const account of summary.accounts.filter(account=>account.kind==='cash')){
  metric(cashDetail,account.name+(account.hidden?'（非表示）':''),account.balance);
 }
 metric(balances,'現金総額',cash.knownBalance,{detail:cashDetail,
  display:cash.knownBalance===null?'未設定':cash.known<cash.total?yen(cash.knownBalance)+'（設定済み分）':yen(cash.knownBalance)});
 if(cash.known<cash.total)cashDetail.append(el('p','残高未設定の保管場所 '+(cash.total-cash.known)+'件','notice'));
 const reserve=details(overview,'確保済み資金と自由に使える金額の内訳');
 reserve.id='account-reserve-details';
 metric(reserve,'今月の生活費・繰越などの確保額',funds.currentReserved);
 metric(reserve,'積立で確保済みの資金',funds.savingsReserved);
 metric(reserve,'登録済み支払いの残額',funds.currentPayments);
 metric(reserve,'今月までの積立予定',funds.currentSavings);
 const issues={
  reserves:['生活費・繰越などの確保額が未設定です。','確保額を設定',()=>fundsForm()],
  month:['入出金・引落に未確認の項目があります。','ホームの要確認を開く',()=>openBudgetTab('home')],
  currentCard:['今月のカード請求額が未確定です。','カード請求を確認',()=>openBudgetTab('cards')],
  funding:['引落日までに資金の準備が必要な口座があります。','資金準備の口座を確認',()=>document.getElementById('bank-balances')?.scrollIntoView({block:'start'})],
  savings:['積立の確保元・残高・重複を確認してください。','積立を確認',()=>openBudgetTab('savings')],
 };
 for(const code of funds.allowanceIssues||[]){
  const issue=issues[code];
  if(issue)reserve.append(el('p',issue[0],'notice'),button(issue[1],issue[2],'text'));
 }
 if(cash.known<cash.total)reserve.append(el('p','残高未設定の現金保管場所があります。現金の一覧から開始残高を確認してください。','notice'));
 metric(balances,'確保済み資金（家計全体）',funds.currentReserved,
  {detail:reserve,display:funds.currentReserved===null?'一部未設定':yen(funds.currentReserved+funds.savingsReserved)});
 const usable=cash.known===cash.total?funds.currentAllowance:null;
 metric(balances,'今月自由に使える目安（家計全体）',usable,{detail:reserve,display:usable===null?'算出不可／要確認':yen(usable)});
 overview.insertBefore(balances,cashDetail);
 if(!historical&&summary.savingsGoals?.unassigned)overview.append(el('p','確保元未設定の積立があります。','notice'));
 if(!historical&&data.cards.some(card=>!card.accountId||!card.paymentDay))overview.append(el('p','引落口座・支払日が未設定のカードがあります。','notice'));
 overview.append(recordActions(button('＋ 現金保管場所',()=>accountAddForm('cash'),'primary'),
  button('＋ 銀行口座',()=>accountAddForm('bank')),button('資金移動を記録',()=>transferForm())));
 const focusAccount=accountId;
 accountId='';
 let focused=null;
 const drawAccounts=(host,accounts,caption)=>{
  if(!accounts.length){host.append(el('p','表示する登録先はありません。','muted'));return;}
  const table=recordTable(host,[['名前','title'],['現在残高','money'],['入金予定','forecast'],['出金予定','forecast'],
   [forecastLabel,'forecast'],['最終更新日（残高）','updated'],['操作','action']],{caption,classes:'account-balances'});
  for(const a of accounts){
   const projection=view.accounts.find(item=>item.id===a.id);
   const action=(label,value,mode,display=yen(value))=>{
    const control=button(display,()=>accountFigures(a,projection,view,mode),'text account-value');
    control.setAttribute('aria-label',a.name+' '+label+' '+display+' の内訳');
    control.dataset.returnFocus='account:'+a.id+':'+mode;
    if(value<0)control.classList.add('negative');
    return control;
   };
   const incoming=projection?projection.totals.income+projection.totals.transferIn:null;
   const outgoing=projection?projection.totals.payments+projection.totals.transferOut:null;
   const monthEnd=projection?.monthEnd;
   const endText=monthEnd==null?'未設定':yen(monthEnd)+(projection.incomplete?'（要確認）':projection.estimatedPayment?'（暫定）':'');
   const open=button(a.name,()=>accountFigures(a,projection,view),'text account-name');
   open.dataset.returnFocus='account:'+a.id;
   if(a.id===focusAccount)focused={open,a,projection};
   recordRow(table,[open,action('現在残高',a.balance,'current'),
    historical?'—':action('入金予定',incoming,'in'),
    historical?'—':action('出金予定',outgoing,'out',projection?.unknownPayment?yen(outgoing)+' ＋ 未確定':yen(outgoing)),
    action(forecastLabel,monthEnd,'all',endText),projection?.lastRecorded||'—',
    recordActions(button(a.opening===null?'開始残高':'残高更新',()=>a.opening===null?openAccountForm(a):adjustForm(a)),
     button('管理',()=>accountManagement(a,view)))]);
  }
 };
 const banks=section('銀行口座');
 banks.id='bank-balances';
 drawAccounts(banks,summary.accounts.filter(a=>a.kind==='bank'),monthLabel(view.selected)+'の銀行口座');
 const locations=section('現金の保管場所');
 drawAccounts(locations,summary.accounts.filter(a=>a.kind==='cash'&&!a.hidden),monthLabel(view.selected)+'の現金');
 const hidden=summary.accounts.filter(a=>a.kind==='cash'&&a.hidden);
 if(hidden.length){
  const hiddenList=details(locations,'非表示の保管場所 '+hidden.length+'件');
  hiddenList.open=hidden.some(a=>a.id===focusAccount);
  drawAccounts(hiddenList,hidden,'非表示の現金保管場所');
 }
 locations.append(button('以前の銀行引落を確認して反映',legacyBankImport,'text'));
 if(focused)requestAnimationFrame(()=>{
  if(!focused.open.isConnected)return;
  focused.open.scrollIntoView({block:'nearest'});
  focused.open.focus({preventScroll:true});
  accountFigures(focused.a,focused.projection,view);
 });
}
function accountRenameForm(a){modal('口座の名前を変更');const f=el('form'),name=field(f,'表示する口座名','text',a.name,true);f.append(el('p','例：ゆうちょ口座【学校用】。この家計管理を利用する本人に表示します。','muted'));saveForm(f,'名前を保存','account.rename',()=>({id:a.id,name:name.value.trim()}));dialog.append(f);}
async function legacyBankImport(){
 modal('以前の銀行引落を残高へ反映');
 if(!data.startDate){dialog.append(el('p','先に開始残高を設定してください。'));return;}
 const preview=await request('/legacy-bank-preview'),f=el('form'),selected=[];
 f.append(el('p','開始残高に含まれていない引落だけ選んでください。以前のクラウド履歴から引き継ぎ、新しい収支と口座残高へ1回だけ反映します。','notice'));
 for(const e of preview.entries){
 const check=field(f,e.date+' ／ '+e.payment+' ／ '+(e.memo||e.category)+' ／ '+yen(e.amount),'checkbox');
 if(e.blockedReason){check.disabled=true;f.append(el('p',e.blockedReason,'notice'),button('この口座の開始日を確認',()=>{const a=data.accounts.find(a=>a.id===e.accountId);if(a.opening===null)openAccountForm(a);else accountOpeningDateForm(a);}));}
 selected.push({e,check});
}
 if(!selected.length){dialog.append(el('p','開始日以降に取り込める銀行引落はありません。以前の画面でクラウドへ保存されているか確認してください。'));return;}
 const confirmInput=field(f,'選んだ引落を開始残高に含めていないことを確認しました','checkbox','',true);
 saveForm(f,'選んだ履歴を残高へ反映','legacy.bank.import',()=>({ids:selected.filter(x=>x.check.checked).map(x=>x.e.id),confirm:confirmInput.checked}));dialog.append(f);
}
function accountAddForm(kind){
 modal(kind==='cash'?'現金の保管場所を追加':'銀行口座を追加');
 const form=el('form'),name=field(form,'名前','text','',true);
 if(kind==='cash')name.placeholder='例：財布、バッグ、自宅保管';
 const opening=data.startDate&&kind==='cash'?field(form,'現在の現金（任意）','number'):null;
 if(opening){
  opening.min=0;
  form.append(el('p','既存の現金を分ける場合は0円で開始し、資金移動を記録してください。','muted'));
 }
 saveForm(form,'追加する','account.add',()=>({id:crypto.randomUUID(),name:name.value,kind,requireName:true,
  ...(opening&&opening.value!==''&&{opening:amount(opening)})}));
 dialog.append(form);
}
function journalTitle(j){const key=j.source.replace(/^undo:/,'');if(key.startsWith('entry:')){const e=data.entries.find(e=>e.id===key.slice(6));return e?.memo||e?.splits.map(p=>p.category).join('・')||'収支の記録';}if(key.startsWith('payment:'))return 'カード引落';if(data.transfers.some(t=>t.id===key))return '口座間振替';return '残高調整・入出金';}
function accountManagement(a,view){
 const id=a.id;
 modal(a.name+'の管理');
 const actions=el('div',undefined,'actions');
 actions.append(button('名前を変更',()=>accountRenameForm(a)),
  button('入金',()=>moneyForm(a,'income')),button('入金予定',()=>cashPlanForm(null,'income',id)),
  button('振替予定',()=>cashPlanForm(null,'transfer',id)),button('出金',()=>moneyForm(a,'expense')),
  button('資金移動',()=>transferForm(a)),button('残高を更新',()=>a.opening===null?openAccountForm(a):adjustForm(a)));
 if(a.kind==='cash')actions.append(commandButton(a.hidden?'表示に戻す':'一覧から非表示にする','account.visibility',{id:a.id,hidden:!a.hidden}));
 if(a.opening===null)actions.append(button('この口座の開始残高を設定',()=>openAccountForm(a),'primary'));
 else actions.append(button('開始日を確認・変更',()=>accountOpeningDateForm(a)));
 dialog.append(actions);
 const sameMonth=date=>!view||date.slice(0,7)===view.selected;
 const includeDue=date=>sameMonth(date)||view?.selected===today.slice(0,7)&&date<=today;
 const plans=data.plans.filter(p=>p.payment===id&&p.status==='planned'&&p.dueDate<=today&&includeDue(p.dueDate));
 const bills=data.bills.filter(b=>b.status==='planned'&&includeDue(b.dueDate)&&canConfirmBill(b)&&data.cards.some(c=>c.id===b.cardId&&c.accountId===id));
 const due=[...plans.map(p=>({kind:'plan',p,name:p.name})),...bills.map(p=>({kind:'bill',p,name:payName(p.cardId)}))];
 if(due.length){
  const batch=details(dialog,'複数の引落をまとめて確定');
  const checks=due.map(item=>({...item,c:field(batch,item.p.dueDate+' ・ '+item.name,'checkbox')}));
  batch.append(button('選んだ引落をまとめて確定',()=>{
   const items=checks.filter(x=>x.c.checked).map(x=>({kind:x.kind,id:x.p.id,version:x.p.version}));
   if(!items.length)throw Error('引落を選択してください');
   modal('まとめて確定');
   dialog.append(el('p',items.length+'件の引落を確定します。'),commandButton('引落済みにする','payments.confirm',{items,reconcile:true},'primary'));
  },'primary'));
 }
 const transfers=data.transfers.filter(t=>!t.void&&(t.from===id||t.to===id));
 const adjustments=data.adjustments.filter(x=>x.accountId===id&&!x.void);
 if(transfers.length||adjustments.length){
  const undo=details(dialog,'振替・残高調整の取消');
  for(const t of transfers){
   const line=row(undo,payName(t.from)+' → '+payName(t.to),yen(t.amount),t.date);
   const linked=(data.cashPlans||[]).find(p=>p.status==='confirmed'&&p.postingId===t.id);
   line.append(linked?button('予定を確認',()=>cashPlanDetail(linked)):
    commandButton('振替を取り消す','transfer.undo',{id:t.id,reason:'振替取消'},'danger'));
  }
  for(const adjustment of adjustments){
   const line=row(undo,'残高調整',yen(adjustment.expected)+' → '+yen(adjustment.actual),adjustment.date+' ／ '+adjustment.reason);
   line.append(commandButton('残高調整を取り消す','adjustment.undo',{id:adjustment.id,reason:'残高調整取消'},'danger'));
  }
 }
}
function planRow(host,p,table){
 const status=payName(p.payment)+(p.oneOff?'・今回のみ':p.variable?'・変動額':'');
 const controls=table?recordActions():row(host,p.name,yen(p.amount),p.dueDate+'・'+status);
 if(table)recordRow(table,[dateCell(p.dueDate),p.name,yen(p.amount),status,controls]);
 controls.append(button('確認・操作',()=>fixedPlanDetail(p)));
 return controls;
}
function scheduledPaymentForm(p,targetMonth='',generatedMonth){
 modal(p.name+'の予定を変更');
 const form=el('form'),value=field(form,'今回の金額','number',p.amount,true),date=field(form,'今回の予定日','date',p.dueDate,true);
 value.min=1;
 if(targetMonth)monthlyDateLimits(date,targetMonth);
 saveForm(form,'予定を保存','plan.edit',()=>({id:p.id,version:p.version,amount:amount(value),
  dueDate:date.value,monthEdit:true,generatedMonth}));
 dialog.append(form);
}
function fixedPlanDetail(p){
 modal(p.name);
 metric(dialog,'予定額',p.amount);
 dialog.append(el('p',p.dueDate+' ／ '+payName(p.payment)+' ／ '+scheduleState(p),'muted'));
 if(p.status==='confirmed'){
  const entry=data.entries.find(e=>e.id===p.entryId);
  appendPlanActual(entry);
  dialog.append(commandButton(p.existingPosting?'照合を解除':'確定を取り消す','plan.undo',
   {id:p.id,version:p.version,reason:'固定費の確定取消'},'danger'));
  return;
 }
 if(p.status!=='planned'){appendResume(p,'fixed');return;}
 dialog.append(recordActions(button('今月の金額・日付を変更',()=>scheduledPaymentForm(p)),skipPlanButton(p,'fixed')));
 const card=data.cards.find(c=>c.id===p.payment);
 const form=el('form'),date=field(form,'実際の日付','date',p.dueDate<=today?p.dueDate:today,true);
 const value=field(form,'実際の金額','number',p.amount,true);
 const payment=select(form,'実際の支払元',card?[[card.id,card.name]]:accountOptions({include:[p.payment],initialized:true}),p.payment);
 date.max=today;value.min=1;payment.required=true;
 const read=()=>({date:date.value,amount:Number(value.value),to:payment.value});
 const review=planMatchControls(form,'expense',read,[date,value,payment]);
 saveForm(form,card?'カード利用を確定':'支払を確定','plans.confirm',()=>({items:[{id:p.id,version:p.version,reconcile:true,
  date:date.value,amount:amount(value),payment:payment.value,...review()}]}));
 dialog.append(form);
}
function appendPlanActual(actual){
 if(!actual)return;
 metric(dialog,'実績額',actual.amount);
 dialog.append(el('p',actual.date+' ／ '+(actual.payment?payName(actual.payment):payName(actual.from)+' → '+payName(actual.to)),'muted'));
 const byId=new Map(budgetTransactions(data,summary).map(record=>[record.id,record]));
 const record=byId.get((actual.payment?'entry:':'transfer:')+actual.id);
 if(record)dialog.append(button('収支の実績を見る',()=>transactionDetail(record,byId)));
}
function skipPlanButton(p,kind){
 return p.ruleId?commandButton('今月だけスキップ','schedule.skip',{id:p.id,kind,version:p.version}):
  commandButton('予定を取り消す',kind==='cash'?'cashPlan.cancel':'plan.cancel',{id:p.id,version:p.version},'danger');
}
function appendResume(p,kind){
 if(p.skipReason==='manual')dialog.append(commandButton('この月の予定を戻す','schedule.skip',{id:p.id,kind,version:p.version,resume:true}));
}
function planMatchControls(form,kind,read,fields){
 const box=el('div',undefined,'plan-matches');
 form.append(box);
 let choice;
 function draw(){
  box.replaceChildren();
  choice=null;
  const matches=planActualCandidates(data,kind,read());
  if(!matches.length)return;
  box.append(el('p','照合候補があります。既存の実績を選ぶと、残高への追加反映なしで予定を確定します。','notice'));
  choice=select(box,'既存実績との照合',[['','選択してください'],...matches.map(item=>[item.id,
   item.date+' ／ '+(item.merchant||item.memo||item.reason||item.splits?.[0]?.category||'登録済み')+' ／ '+yen(item.amount)]),
   ['separate','別の取引として確定']]);
  choice.required=true;
 }
 for(const input of fields)input.addEventListener('input',draw);
 draw();
 return ()=>({existingId:choice&&choice.value!=='separate'?choice.value:undefined,allowSeparate:choice?.value==='separate'});
}
function moneyForm(account,type,{targetMonth='',incomeName=''}={}){
 modal(targetMonth?'収入を登録':account.name+' の'+(type==='income'?'入金':'出金'));
 const f=el('form'),date=field(f,'日付','date',monthlyDefaultDate(targetMonth),true),n=field(f,'金額','number','',true);
 const category=field(f,targetMonth?'収入の種類':'大カテゴリ','text',incomeName||(type==='income'?'給与':'その他'));
 const destination=targetMonth?select(f,'入金先',accountOptions(),account?.id||'bank-0'):null;
 if(destination){destination.required=true;monthlyDateLimits(date,targetMonth,true);}
 const memo=field(f,'メモ','text','');
 saveForm(f,'記録する','entry.add',()=>({id:crypto.randomUUID(),type,date:date.value,amount:amount(n),
  payment:destination?.value||account?.id,category:category.value,memo:memo.value,bankEntry:true,
  ...(targetMonth&&category.value.trim()==='給与'&&{settleMonth:nextMonth(date.value.slice(0,7))})}));
 dialog.append(f);
}
function transferReview(form,read,{confirming=false}={}){
 const message=el('p',undefined,'notice');
 message.hidden=true;
 const repeated=field(form,'同じ日・同じ金額の別の移動として登録','checkbox');
 repeated.parentElement.hidden=true;
 form.append(message);
 const update=()=>{
  const transfer=read();
  const same=item=>item.date===transfer.date&&item.from===transfer.from&&item.to===transfer.to&&item.amount===transfer.amount;
  const scheduled=!confirming&&(data.cashPlans||[]).find(item=>item.kind==='transfer'&&item.status==='planned'&&same(item));
  const recorded=data.transfers.some(item=>!item.void&&same(item));
  repeated.checked=false;
  repeated.parentElement.hidden=!recorded||!!scheduled;
  message.hidden=!scheduled&&!recorded;
  message.textContent=scheduled?'同じ振替予定があります。「予定」から実行済みにしてください。':
   recorded?'同じ日・移動元・移動先・金額の移動が記録済みです。':'';
 };
 return {update,allow:()=>!repeated.parentElement.hidden&&repeated.checked};
}
function transferForm(account){
 modal('資金移動を記録');
 const form=el('form'),available=accountOptions({include:account?[account.id]:[],initialized:true});
 if(available.length<2){
  dialog.append(el('p','移動元と移動先の開始残高を設定してください。','notice'));
  return;
 }
 const options=[['','選択してください'],...available];
 const from=select(form,'移動元',options,account?.id||'');
 const to=select(form,'移動先',options);
 from.required=to.required=true;
 const value=field(form,'金額','number','',true),date=field(form,'移動日','date',today,true);
 value.min=1;date.max=today;
 const memo=field(form,'メモ','text');
 const read=()=>({from:from.value,to:to.value,amount:Number(value.value),date:date.value});
 const review=transferReview(form,read);
 for(const input of [from,to,value,date])input.addEventListener('input',review.update);
 saveForm(form,'移動を記録','transfer',()=>({...read(),amount:amount(value),reason:memo.value,checkDuplicate:true,allowDuplicate:review.allow()}));
 dialog.append(form);
}
function adjustForm(account,{monthly=false}={}){
 modal(account.name+'の残高を更新');
 const form=el('form');
 const explanation=el('p','今日の記録残高 '+yen(account.balance),'muted');
 const actual=field(form,'実際の残高（円）','number','',true);
 if(monthly){const date=field(form,'確認日','date',today,true);date.readOnly=true;}
 if(account.kind==='cash')actual.min=0;
 const difference=el('p',undefined,'count-difference');
 difference.setAttribute('role','status');
 form.append(explanation,difference);
 const optionsHost=monthly?details(form,'差額の扱い・理由'):form;
 const kind=select(optionsHost,'差額の扱い',[
  ['adjustment','原因不明・残高調整'],['entry','未記録の入出金'],['transfer','口座・現金間の移動'],
 ],'adjustment');
 const category=field(optionsHost,'大カテゴリ','text','その他');
 const other=select(optionsHost,'相手の口座・保管場所',[['','選択してください'],
  ...accountOptions({initialized:true}).filter(([id])=>id!==account.id)]);
 const reason=field(optionsHost,'内容・理由','text',monthly?'実残高を確認':'',true);
 reason.maxLength=500;
 const delta=()=>actual.value===''?0:Number(actual.value)-account.balance;
 const review=transferReview(form,()=>({
  date:today,from:delta()>0?other.value:account.id,to:delta()>0?account.id:other.value,
  amount:kind.value==='transfer'&&other.value?Math.abs(delta()):0,
 }));
 const update=()=>{
  const change=delta();
  difference.textContent=actual.value===''?'':change===0?'記録と一致しています。':
   '差額 '+(change>0?'+':'')+yen(change)+(kind.value==='entry'?' ／ '+(change>0?'収入':'支出'):
    kind.value==='transfer'&&other.value?' ／ '+(change>0?payName(other.value)+' → '+account.name:account.name+' → '+payName(other.value)):'');
  category.parentElement.hidden=kind.value!=='entry';
  other.parentElement.hidden=kind.value!=='transfer';
  other.required=kind.value==='transfer';
  review.update();
 };
 for(const input of [actual,kind,other])input.addEventListener('input',update);
 update();
 saveForm(form,'残高を更新','account.count',()=>({
  id:account.id,actual:amount(actual,{signed:account.kind==='bank'}),kind:kind.value,reason:reason.value,
  category:category.value,other:other.value,allowDuplicate:review.allow(),
 }));
 dialog.append(form);
}
function accountOpeningDateForm(a){
 modal(a.name+' の開始日を確認');
 const f=el('form'),date=field(f,'口座の開始日','date',a.openingDate,true);
 date.min=data.startDate;date.max=a.openingDate;
 f.append(el('p','登録した開始残高は '+yen(a.opening)+' です。この金額が、変更後の開始日の取引前残高である場合に変更してください。11月1日を選ぶ場合は10月31日の取引終了時点の残高です。','notice'));
 const check=field(f,'この金額が、変更後の日付の取引前残高であることを確認しました','checkbox','',true);
 saveForm(f,'開始日を保存','account.opening-date',()=>({id:a.id,date:date.value,confirm:check.checked}));dialog.append(f);
}
function openAccountForm(a){if(!data.startDate){startForm(a.id);return;}modal(a.name+' の開始残高');const f=el('form'),date=field(f,'開始日（その日の取引前）','date',a.kind==='cash'?today:data.startDate||today,true),n=field(f,'開始残高','number','',true),check=field(f,'この残高と開始日を確認しました','checkbox','',true);saveForm(f,'開始残高を設定','account.open',()=>({id:a.id,date:date.value,amount:amount(n,{signed:true}),confirm:check.checked}));dialog.append(f);}
function fixedPage(){
 const s=section('固定費');
 s.append(recordActions(button('＋ 固定費を追加',()=>ruleForm(),'primary'),button('以前の固定費を確認して引き継ぐ',fixedImportForm)));
 const help=details(s,'固定費と引落予定の関係');
 help.append(el('p','毎月の予定は自動作成します。残高は実際の引落を確定したときに更新します。引落の確認は口座画面で行えます。','muted'));
 for(const [key,name] of payments()){
  const rules=data.rules.filter(r=>r.payment===key);
  if(!rules.length)continue;
  const group=details(s,name+'（'+rules.length+'件）');
  group.open=expandedFixedGroups.has(key);
  group.ontoggle=()=>{if(group.open)expandedFixedGroups.add(key);else expandedFixedGroups.delete(key);};
  const table=recordTable(group,[['内容','title'],['毎月','date'],['金額','money'],['状態','status'],['操作','action']],{classes:'responsive-records'});
  for(const r of rules){
   const title=el('div',undefined,'record-stack'),progress=summary.installments?.[r.id];
   title.append(el('strong',r.name));
   if(r.term&&r.term.kind!=='ongoing')title.append(el('small','最終支払月 '+r.term.endMonth));
   if(r.term?.kind==='installments'&&progress){
    title.append(el('small','全 '+r.term.total+'回 ／ 支払済み '+progress.paid+'回 ／ 残り '+progress.remaining+'回 ／ 残り見込 '+yen(progress.projected)));
    if(progress.skipped)title.append(el('small','取消済み '+progress.skipped+'回'));
   }
   if(progress?.outside?.length)title.append(el('p','終了条件の範囲外に保存済みの予定があります。予定画面で確認してください。 '+progress.outside.join('、'),'notice'));
   const edit=button('編集',()=>ruleForm(r));
   edit.dataset.returnFocus='rule:'+r.id;
   const controls=recordActions(edit);
   if(r.enabled)controls.append(commandButton('停止する','rule.disable',{id:r.id,updatePlans:true}));
   const status=(r.variable?'金額変動型':'金額固定型')+(!r.enabled?'・停止中':'')+(r.needsReview?'・旧設定を要確認':'');
   recordRow(table,[title,r.day+'日',yen(r.amount),status,controls]);
  }
 }
 const unmapped=data.rules.filter(r=>!payments().some(([id])=>id===r.payment));
 if(unmapped.length){
  const review=details(s,'引落元を確認する旧固定費');
  for(const r of unmapped)review.append(button(r.name+' を確認',()=>ruleForm(r)));
 }
}
function ruleForm(r){modal(r?'固定費を編集':'固定費を追加');const f=el('form'),name=field(f,'名前','text',r?.name||'',true),n=field(f,'金額（変動型は初回の目安）','number',r?.amount||'',true),payment=select(f,'引落元・カード',payments(),r?.payment||'bank-0'),kind=select(f,'金額の種類',[['fixed','金額固定型'],['variable','金額変動型']],r?.variable?'variable':'fixed'),date=field(f,'毎月何日（31日は月末へ調整）','number',r?.day||1,true),category=categoryPicker(f,{category:r?.category||'その他',middle:r?.middle}),person=personField(f,r?.person||''),enabled=field(f,'今後の予定を作る','checkbox');enabled.checked=r?r.enabled:true;if(r?.needsReview)f.append(el('p','旧固定費は停止した状態で取り込んでいます。継続するものだけ有効にしてください。','notice'));const term=select(f,'支払いの終了条件',[['ongoing','終了日なし（継続）'],['end','終了年月を指定'],['installments','初回年月・支払回数を指定']],r?.term?.kind||'ongoing');
 const end=field(f,'最終支払月','month',r?.term?.endMonth||'');
 const first=field(f,'初回支払月','month',r?.term?.firstMonth||month);
 const total=field(f,'総支払回数','number',r?.term?.total||'');
 const prior=field(f,'最初から何回分が支払済みか（家計簿での管理開始前の分）','number',r?.term?.priorPaid??0);
 const cadence=recurrenceFields(f,r);
 const estimate=el('p',undefined,'muted');f.append(estimate);
 function termFields(){
  const installment=term.value==='installments';
  for(const [input,visible] of [[end,term.value==='end'],[first,installment],[total,installment],[prior,installment]]){
   input.closest('label').hidden=!visible;input.disabled=!visible;input.required=visible;
  }
  estimate.textContent='';
  if(installment&&/^\d{4}-\d{2}$/.test(first.value)&&Number(total.value)>0&&Number(total.value)<=600){
   const [year,number]=first.value.split('-').map(Number);
   estimate.textContent='最終支払月 '+new Date(Date.UTC(year,number+Number(total.value)-2,1)).toISOString().slice(0,7);
  }
 }
 term.onchange=first.oninput=total.oninput=termFields;termFields();
 saveForm(f,'固定費を保存','rule.save',()=>({schedule:cadence(),term:{kind:term.value,...(term.value==='end'?{endMonth:end.value}:term.value==='installments'?{firstMonth:first.value,total:Number(total.value),priorPaid:Number(prior.value)}:{})},id:r?.id||crypto.randomUUID(),name:name.value,amount:amount(n),payment:payment.value,day:Number(date.value),variable:kind.value==='variable',...category.read(),person:person.value,enabled:enabled.checked}));dialog.append(f);}
function provisionalCardForm(cardId){
 modal('カード利用を仮登録');
 const form=el('form');
 const card=select(form,'カード',data.cards.filter(c=>['pink','visa'].includes(c.id)).map(c=>[c.id,c.name]),cardId||'pink');
 const date=field(form,'利用日','date',today,true);
 date.max=today;
 if(data.startDate)date.min=data.startDate;
 const value=field(form,'利用額（円）','number','',true);
 value.min=1;
 const merchant=field(form,'店名','text','',true);
 merchant.maxLength=500;
 saveForm(form,'仮登録する','card.provisional',()=>({
  id:crypto.randomUUID(),payment:card.value,date:date.value,amount:amount(value),merchant:merchant.value,
 }));
 dialog.append(form);
}

function cardFundingAction(item){
 const {kind,id}=item;
 const bill=data.bills.find(record=>record.id===id);
 const card=data.cards.find(record=>record.id===id);
 const entry=data.entries.find(record=>record.id===id);
 const fixed=data.plans.find(record=>record.id===id);
 const cash=(data.cashPlans||[]).find(record=>record.id===id);
 if(kind==='purchase')return button('購入予定を確認',()=>openBudgetTab('purchases'));
 if(kind==='reserve')return button('確保額を設定',()=>fundsForm(id));
 if(kind==='account')return button('口座を確認',()=>openBudgetTab('accounts',{account:id}));
 if(kind==='bill'&&bill)return button('請求額を確認',()=>billForm(bill));
 if(kind==='card'&&card)return button('カード設定',()=>cardForm(card));
 if(kind==='entry'&&entry)return entry.csvBilling?.status==='pending'?
  button('請求月を確認',()=>csvBillingForm(entry)):editEntryButton(entry);
 if(kind==='savings'||kind==='saving')return button('積立を確認',()=>openBudgetTab('savings'));
 if(kind==='incomeSettings')return button('収入設定',()=>incomeOutlookForm());
 if((kind==='income'||kind==='transfer')&&cash)return button('予定を確認',()=>cashPlanDetail(cash));
 if(kind==='plan'&&fixed)return button('支払予定を確認',()=>{modal(fixed.name);planRow(dialog,fixed);});
 if(kind==='bill'||kind==='card'||kind==='entry')return button('利用明細CSVを確認',csvImportForm);
 return button('予定を確認',()=>openBudgetTab('plans'));
}

function renderCardFunding(host,{compact=false,scenarioIndex=0}={}){
 const view=summary.cardAvailability;
 if(!view)return;
 host.classList.add('budget-card-funding');
 let selectMonth;
 if(!compact){
  const tools=el('div',undefined,'card-funding-tools');
  selectMonth=select(tools,'利用する月',[[0,'今月'],[1,'翌月']],String(cardUseMonth));
  tools.append(button('利用を仮登録',()=>provisionalCardForm(),'primary'));
  host.append(tools);
 }
 const body=el('div');
 host.append(body);
 let expanded=false;
 const draw=()=>{
  body.replaceChildren();
  const scenario=view.scenarios[compact?scenarioIndex:cardUseMonth];
  const allowed=scenario.options.filter(item=>item.eligible&&scenario.usable>0);
  const display=scenario.usable===null?'算出不可／要確認':yen(scenario.usable);
  const result=el('div',undefined,'budget-result');
  body.append(result);
  const calc=details(body,'計算根拠・確認事項'+(view.issues.length?'（'+view.issues.length+'件）':''));
  calc.id=compact?'home-card-calculation':'card-calculation';
  calc.open=compact?homeExpanded.has(calc.id):expanded;
  calc.ontoggle=()=>{expanded=calc.open;if(compact)rememberHomeDetails(calc,calc.id);};
  if(compact)result.append(el('small','基準日 '+view.asOf+' ／ '+scenario.date+'利用分','muted'));
  metric(result,'PINK6464・VISA6325 共通の使用可能額',scenario.usable,{display,
   state:scenario.usable===null?'要確認':view.shortage?'不足':scenario.usable===0?'追加利用を保留':'現残高で準備できる額',detail:calc});
  if(compact&&(view.issues.length||view.shortage))result.append(el('small',view.issues.length?'未確認 '+view.issues.length+'件':'資金不足あり','home-card-review'));
  if(scenario.provisional!==null&&(scenario.usable===null||scenario.provisional!==scenario.usable)){
   metric(result,'登録済み予定を反映した暫定額',scenario.provisional,{state:'入金・振替を確認'});
  }
  if(view.shortage>0&&!compact)result.append(el('p','追加利用前に資金準備が必要です。','notice'));
  else if(scenario.conditional&&!compact)result.append(el('p','予定の入金・振替が実行されるまで、追加利用の原資にできません。','notice'));
  if(allowed.length)result.append(el('p',allowed.length===2?'どちらのカードでも、2枚の追加利用合計をこの金額以内に。':
   view.cardData.find(card=>card.id===allowed[0].id).name+'の利用に限ります。','muted'));
  if(!compact){
   body.append(el('p','2枚の利用済み合計 '+yen(scenario.totals.used)+' ／ うち未確定・仮登録 '+yen(scenario.totals.unconfirmed),'muted'));
   const table=recordTable(body,[['カード','title'],['利用日と引落見込','date'],['利用済み','money'],['未確定・仮登録','money'],['追加利用','status']],
    {classes:'responsive-records'});
   for(const option of scenario.options){
    const card=view.cardData.find(item=>item.id===option.id);
    const cycle=option.valid?scenario.date+' → '+option.month+'請求／'+option.dueDate+'引落見込・'+payName(option.accountId):'利用日 '+scenario.date+' ／ 引落設定を確認';
    recordRow(table,[button(card.name,()=>{const detail=document.getElementById('card-bills-'+card.id);detail.open=true;detail.scrollIntoView({block:'nearest'});},'value-detail'),
     cycle,yen(option.used.used),yen(option.used.unconfirmed),allowed.includes(option)?'共通枠で利用可':scenario.usable===null?'要確認':'保留']);
    const bills=details(body,card.name+' の請求・仮登録を確認');
    if(option.valid){
     const r=row(bills,'追加利用前の引落日残高見込',yen(option.beforeIncome),option.dueDate+' ／ 引落・出金反映後、同日の入金前');
     if(option.reserved>0)r.append(el('small','この口座で確保する積立 '+yen(option.reserved),'muted'));
     r.append(button('口座の資金繰りを見る',()=>openBudgetTab('funding')));
    }
    bills.id='card-bills-'+card.id;
    for(const item of card.bills){
     const r=row(bills,item.month+'請求',item.confirmed==null?(item.projected==null?'未確認':yen(item.projected)+'（暫定）'):yen(item.confirmed),
      item.dueDate+' ／ '+(item.accountId?payName(item.accountId):'口座未設定')+' ／ '+(item.status==='confirmed'?'引落済み':item.confirmed==null?'請求未確定':'請求額確定'));
     r.append(cardFundingAction({kind:'bill',id:item.id}));
    }
    for(const entry of card.unsettled){
     const r=row(bills,entry.name,yen(entry.amount),entry.date+' ／ '+(entry.billing?.status==='pending'?'請求月未確定':'仮登録・引落見込 '+(entry.dueDate||'未確認')));
     r.append(cardFundingAction({kind:'entry',id:entry.id}));
    }
    if(!card.bills.length&&!card.unsettled.length)bills.append(el('p','対象期間に登録済みの請求・仮登録はありません。','muted'));
   }
  }
  calc.append(el('p','基準日 '+view.asOf+' ／ 対象期間 '+view.through+' 末まで。引落日とその後の残高が足りる範囲で、家計全体の確保額も残します。','muted'),
   el('p','未入金の収入・未実行の振替入金・未回収の立替金は、使用可能額の原資に含めません。振替予定は移動元で確保します。同日の引落は入金より先に計算します。','muted'));
  if(view.householdShortfall>0)metric(calc,'家計全体の不足（登録予定による見込）',view.householdShortfall);
  for(const item of scenario.shortages){
   const r=row(calc,item.date+' '+payName(item.id),yen(item.total)+'不足',item.related.filter(record=>record.from===item.id).map(record=>record.name).join('・'));
   r.append(button('資金準備の内訳',()=>openBudgetTab('funding')));
  }
  for(const issue of view.issues){
   const r=row(calc,issue.name,issue.amount==null?'':yen(issue.amount),issue.message);
   r.append(cardFundingAction(issue));
  }
  const balances=details(calc,'基準日の残高・確保額');
  for(const account of view.opening)metric(balances,payName(account.id),account.balance);
  for(const reserve of view.months){
   const r=row(balances,monthLabel(reserve.month),'生活費 '+yen(reserve.living),'繰越確保 '+yen(reserve.carry));
   for(const goal of reserve.goals)metric(r,goal.name,goal.amount);
   r.append(button('生活費・繰越確保を確認',()=>fundsForm(reserve.month)));
  }
  balances.append(el('small','同じ積立・用途は一度だけ確保します。月別の生活費は合算し、繰越確保は期間内の最大額を使います。','muted'));
  metric(balances,'利用可能額から除く生活費・繰越・その他の確保額',view.budgetReserve);
  metric(balances,'目的別積立の確保済み金額',view.savings.held);
  for(const plan of view.savings.plans)row(balances,plan.name,yen(plan.amount),plan.date+' ／ 確保予定');
  balances.append(button('積立を確認',()=>openBudgetTab('savings')));
  const schedule=details(calc,'入出金・カード引落・購入予定');
  for(const item of view.schedule){
   const label=item.kind==='income'?'入金予定':item.kind==='transfer'?'資金移動予定':item.kind==='bill'?'カード引落':item.source==='purchase'?'購入予定':'支払予定';
   const r=row(schedule,item.date+' '+item.name,item.unknown?'金額未確認':yen(item.amount),[label,item.from?payName(item.from):'',item.to?payName(item.to):'',item.uncertain?'暫定':''].filter(Boolean).join(' ／ '));
   r.append(cardFundingAction({...item,kind:item.source||item.kind}));
  }
  const budget=details(calc,'給与・手当の生活予算上の内訳');
  nextCardBudget(budget);
 };
 if(selectMonth)selectMonth.onchange=()=>{cardUseMonth=Number(selectMonth.value);draw();};
 draw();
}

function cardsPage(){
 renderCardFunding(section('家計としてあと使えるカード額'));
 section('楽天カードCSV').append(button('利用明細CSVを取り込む',csvImportForm,'primary'));
 for(const c of summary.cards){const s=section(c.name);cardPurchasePlans(s,c);s.append(button('利用額の合計を登録',()=>cardEstimateForm(c),'primary'));metric(s,'現在の未払金',c.balance===null?null:Math.max(0,c.balance));if(c.balance<0)metric(s,'過払・返金などのカード残高',-c.balance);s.append(el('p',c.accountId?'引落口座：'+payName(c.accountId)+' ／ '+c.closingDay+'日締め・'+c.monthOffset+'か月後の'+c.paymentDay+'日払い':'締め日・支払日・引落口座は未設定','muted'),button('カード設定',()=>cardForm(c)));if(c.opening>0){const allocated=data.bills.filter(b=>b.cardId===c.id).reduce((n,b)=>n+(b.openingAllocation||0),0);s.append(el('p','開始時未払金のうち請求月に未割当：'+yen(c.opening-allocated)+'。最初の請求予定で割り当ててください。','notice'));}const unresolved=data.entries.filter(e=>!e.void&&e.payment===c.id&&e.csvBilling?.status==='pending');if(unresolved.length){metric(s,'請求月が未確定の利用分',unresolved.filter(e=>e.ledgerIncluded).reduce((n,e)=>n+(e.type==='refund'?-e.amount:e.amount),0));s.append(el('p','残高管理開始日以降の利用は未払金に含みます。請求月を確認すると、対象月の引落見込に表示します。','notice'));const pending=details(s,'翌月以降・請求月の確認待ち '+unresolved.length+'件');for(const e of unresolved){const r=row(pending,e.memo,yen(e.amount),e.date+' ／ '+e.csvBilling.earliestMonth+'以降・請求月未確定'+(!e.ledgerIncluded?' ／ 開始前の履歴':''));r.append(button('請求月を設定',()=>csvBillingForm(e)));}}const historical=data.entries.filter(e=>!e.void&&e.csvImported&&!e.ledgerIncluded&&e.payment===c.id&&data.startDate&&e.date<data.startDate);if(historical.length)s.append(button('開始日前のCSV明細の請求月を確認・変更',()=>historicalCsvBillingForm(historical)));const charges=details(s,'カードで払う固定費（利用登録）');for(const p of data.plans.filter(p=>p.payment===c.id&&p.status==='planned')){const r=planRow(charges,p);r.append(el('small','利用登録待ち（未発生・未確認）','muted'));}for(const p of data.plans.filter(p=>p.payment===c.id&&p.status==='confirmed')){
 const charge=summary.cardCharges?.[p.id];
 const status={paid:'引落完了',billed:'請求確定',used:'利用済み・請求未確定'}[charge?.status]||'利用済み';
 const r=row(charges,p.name,yen(p.amount),status+(charge?.month?' ／ 引落月 '+charge.month:''));
 r.append(commandButton('利用登録を取り消す','plan.undo',{id:p.id,reason:'カード固定費の利用登録取消'},'danger'));
 }for(const b of data.bills.filter(b=>b.cardId===c.id&&b.status==='planned'))billRow(s,b);const done=details(s,'引落済み・差額の履歴');for(const b of data.bills.filter(b=>b.cardId===c.id&&b.status==='confirmed'))billRow(done,b);cardStatement(s,c);}}
function cardStatement(host,card){
 const panel=details(host,'カード利用明細');
 const filter=field(panel,'利用月','month',cardStatementMonths.get(card.id)||month),list=el('div');
 panel.append(list);
 const draw=()=>{
  cardStatementMonths.set(card.id,filter.value||month);
  list.replaceChildren();
  const entries=data.entries.filter(e=>!e.void&&e.payment===card.id&&e.date.startsWith(filter.value||month)).sort((a,b)=>b.date.localeCompare(a.date));
  if(!entries.length){list.append(el('p','この月の利用明細はありません。','muted'));return;}
  const table=recordTable(list,[['利用日','date'],['利用先・内容','title'],['金額','money'],['分類','category'],
   ['対象者','person'],['請求月','status'],['操作','action']],{classes:'responsive-records'});
  for(const e of entries){
   const provisional=e.cardProvisional&&!Object.values(data.csvImports||{}).includes(e.id);
   const billing=e.csvBilling?.status==='pending'?'未確定':e.csvBilling?.month||e.dueDate?.slice(0,7)||'未設定';
   recordRow(table,[dateCell(e.date),entryTitle(e),yen(e.type==='refund'?-e.amount:e.amount),entryClassification(e),
    entryPeople(e),provisional?'仮登録・引落見込 '+billing:billing,recordActions(editEntryButton(e))]);
  }
 };
 panel.open=cardStatementMonths.has(card.id);
 if(panel.open)draw();
 panel.ontoggle=()=>{if(panel.open&&!list.childElementCount)draw();else if(!panel.open)cardStatementMonths.delete(card.id);};
 filter.onchange=draw;
}
function summaryBill(b){return summary.cards.find(c=>c.id===b.cardId)?.bills.find(item=>item.id===b.id);}
function billForecast(b){return summaryBill(b)?.projected??0;}
function billExpected(b){return summaryBill(b)?.expected??0;}
function historicalForecast(b){return summaryBill(b)?.historicalForecast??0;}
function cardEstimateForm(card,bill){
 modal(card.name+' の利用額の合計を登録');
 const f=el('form'),defaultMonth=bill?.month||nextMonth(today.slice(0,7));
 const billingMonth=field(f,'引落予定月','month',defaultMonth,true);if(data.startDate)billingMonth.min=data.startDate.slice(0,7);
 const status=select(f,'楽天カードの表示',[['estimate','未確定'],['confirmed','請求額確定']]);
 const value=field(f,'カードアプリで確認した合計（円）','number','',true);value.min=0;
 const checked=field(f,'最終確認日','date',today,true);checked.max=today;
 const message=el('p','確定前は資金繰りに反映します。銀行残高への反映は、実際の引落を確定したときです。','notice');
 const current=el('p',undefined,'muted');f.append(message,current);
 function showExisting(){
  const existing=data.bills.find(b=>b.cardId===card.id&&b.month===billingMonth.value);
  value.value=existing?.actual??existing?.appEstimate?.amount??'';
  status.value=existing?.actual!=null?'confirmed':'estimate';
  current.textContent=existing?.appEstimate?'前回の未確定額 '+yen(existing.appEstimate.amount)+' ／ '+existing.appEstimate.checkedDate+'。更新時は、追加分の照合をやり直してください。':'';
 }
 billingMonth.onchange=showExisting;showExisting();
 saveForm(f,'確認した合計を保存','bill.estimate',()=>({cardId:card.id,month:billingMonth.value,version:data.bills.find(b=>b.cardId===card.id&&b.month===billingMonth.value)?.version,amount:amount(value),status:status.value,checkedDate:checked.value}));
 dialog.append(f);
}
function cardReconcileForm(bill){
 modal('カード利用額と明細を照合');
 const f=el('form'),forecast=summaryBill(bill).forecast;
 metric(f,'アプリで確認した合計（'+bill.appEstimate.checkedDate+'）',bill.appEstimate.amount);
 metric(f,'登録済みの明細合計',forecast.registered);
 metric(f,'合計に含まれると確認した明細',forecast.included);
 metric(f,'仮登録額と登録明細の差',bill.appEstimate.amount-forecast.registered);
 f.append(el('p','利用日が確認日より後でも、アプリの合計に含まれるか確認してから「別に加算」を選んでください。返金はマイナスで反映します。','notice'));
 const entries=details(f,'登録済み明細の照合（'+forecast.entries.length+'件）');entries.open=true;
 const decisions=forecast.entries.map(entry=>{
  const r=row(entries,entry.name,yen(entry.amount),entry.date+(entry.date>bill.appEstimate.checkedDate?'・利用日は確認日より後':'')+(entry.addedSinceSnapshot?'・仮登録後に追加または請求月を割当':''));
  const choice=select(r,'アプリ合計との照合',[['review','未照合'],['included','合計に含まれる'],['extra','合計と別に加算']],entry.coverage);
  return {entry,choice};
 });
 const plans=details(f,'カードで払う定期支払い（'+forecast.plans.length+'件）');plans.open=true;
 const future=forecast.plans.map(plan=>{
  const r=row(plans,plan.name,yen(plan.amount),plan.date);
  const saved=bill.appEstimate.future.find(choice=>choice.id===plan.id&&choice.version===plan.version);
  const links=forecast.entries.filter(entry=>entry.amount>0).map(entry=>[entry.id,entry.date+' '+entry.name+' '+yen(entry.amount)]);
  const choice=select(r,'定期支払いの状態',[['','要確認'],['extra','未発生・見込に加算'],['included','アプリ合計に含まれる'],...links],saved?.linkedEntryId||saved?.coverage||'');
  return {plan,choice};
 });
 saveForm(f,'照合を保存','bill.reconcile',()=>({
  id:bill.id,version:bill.version,
  decisions:decisions.filter(({choice})=>choice.value!=='review').map(({entry,choice})=>({id:entry.id,signature:entry.signature,coverage:choice.value})),
  future:future.filter(({choice})=>choice.value).map(({plan,choice})=>({id:plan.id,version:plan.version,coverage:choice.value==='extra'?'extra':'included',...(!['extra','included'].includes(choice.value)&&{linkedEntryId:choice.value})})),
 }));
 dialog.append(f);
}
function canConfirmBill(b){
 return b.dueDate<=today&&(b.actual!==null||!b.appEstimate&&!historicalForecast(b)&&!summaryBill(b)?.pendingCharges&&!summaryBill(b)?.futurePurchases?.length);
}
function billRow(host,b,table){
 const card=data.cards.find(c=>c.id===b.cardId),forecast=summaryBill(b)?.forecast;
 const name=card.name+' '+b.month+'月の引落',
  value=b.actual===null?forecast?.unknown?'金額未確認':'見込 '+yen(billForecast(b))+'（暫定）':yen(b.actual),
  state=(b.status==='confirmed'?'引落完了':b.actual===null?'請求未確定':'請求確定')+'・登録明細 '+yen(billExpected(b));
 const r=table?el('div',undefined,'record-stack'):row(host,name,value,b.dueDate+'・'+state);
 const actions=table?recordActions():r;
 if(table){r.append(el('strong',name));recordRow(table,[dateCell(b.dueDate),r,value,state,actions]);}
 if(summaryBill(b)?.futurePurchases?.length)r.append(el('p','カード利用予定 '+yen(summaryBill(b).purchaseForecast)+' ／ '+summaryBill(b).futurePurchases.map(p=>p.name).join('、'),'muted'));
 if(b.appEstimate)r.append(el('p','利用済みの仮登録 '+yen(b.appEstimate.amount)+' ／ 最終確認 '+b.appEstimate.checkedDate,'muted'));
 if(b.appCheckedDate)r.append(el('p','請求確定額の最終確認 '+b.appCheckedDate,'muted'));
 if(b.amountHistory?.length){
  const history=details(r,'金額の更新履歴');
  for(const change of b.amountHistory.slice().reverse())row(history,change.status==='confirmed'?'請求確定':'未確定',yen(change.amount),'確認 '+change.checkedDate+'・登録 '+change.recordedDate);
 }
 actions.append(button(b.status==='planned'?'請求・引落を確認':'引落詳細を見る',()=>billForm(b),'primary'));
 if(b.status==='confirmed'&&b.reconciliation)r.append(el('p','未照合の差額 '+yen(b.reconciliation)+' ／ '+b.reason,'notice'));
 return r;
}
function billForm(b){
 const card=data.cards.find(c=>c.id===b.cardId);
 modal(payName(b.cardId)+' '+b.month+'月の請求・引落');
 metric(dialog,'引落口座：'+payName(b.actualAccountId||card?.accountId),summary.accounts.find(a=>a.id===(b.actualAccountId||card?.accountId))?.balance??null);
 if(b.status!=='planned'){
  metric(dialog,'引落額',b.actual);dialog.append(el('p',(b.actualDate||b.dueDate)+' ／ '+(b.status==='confirmed'?'引落済み':'取消済み')));
  if(b.reconciliation)dialog.append(el('p','未照合の差額 '+yen(b.reconciliation)+' ／ '+b.reason,'notice'));
  if(b.status==='confirmed')dialog.append(commandButton('引落を取り消す','bill.undo',{id:b.id,reason:'カード引落取消'},'danger'));
  return;
 }
 const f=el('form'),forecast=billForecast(b);
 metric(f,'登録明細＋開始時未払金の割当',billExpected(b));
 if(b.appEstimate)metric(f,'仮登録額',b.appEstimate.amount);
 if(historicalForecast(b)>0)metric(f,'開始日前のCSV明細',historicalForecast(b));
 const actual=field(f,'実際の請求額','number',b.actual??Math.max(0,forecast),true),due=field(f,'引落日','date',b.dueDate,true);
 const reason=field(f,'明細との差額理由（必要な場合）','textarea',b.reason||'');
 f.append(button('請求額確認済み・明細未登録',()=>{reason.value='利用明細未登録・実際の請求額確認済み';}),button('未照合（理由不明）',()=>{reason.value='未照合';}));
 const advanced=details(f,'開始時未払金・ポイント・返金などの調整');
 const allocation=field(advanced,'開始時未払金の割当','number',b.openingAllocation||0,true),kind=select(advanced,'調整種別',[['','調整しない'],['points','ポイント充当'],['refund','明細にない返金'],['fee','明細にない手数料']],b.adjustment?.kind||''),adj=field(advanced,'調整額','number',b.adjustment?.amount||0);
 const collect=()=>{const value=amount(actual),allocated=amount(allocation);let why=reason.value.trim();const expected=billExpected(b)-(b.openingAllocation||0)+allocated;
 if(!why&&value!==expected&&value===b.appEstimate?.amount&&!kind.value)why='仮登録額と実際の請求額一致・明細未照合';
 if(!why&&value!==expected)throw Error('差額理由を選択してください。明細がない場合は「請求額確認済み・明細未登録」を押してください。');
 return {id:b.id,version:b.version,actual:value,dueDate:due.value,openingAllocation:allocated,reason:why,adjustment:kind.value?{kind:kind.value,amount:amount(adj),reason:why}:null};};
 saveForm(f,'請求額を確定・保存','bill.edit',collect,null,()=>{const fresh=data.bills.find(x=>x.id===b.id);if(fresh)billForm(fresh);});
 dialog.append(f);
 if(b.actual!==null&&(b.actual===billExpected(b)||b.reason)){
  const settlement=el('form'),date=field(settlement,'実際の引落日','date',b.dueDate<=today?b.dueDate:today,true);
  date.max=today;
  const bank=select(settlement,'実際の引落口座',data.accounts.filter(a=>a.kind==='bank'&&a.opening!==null).map(a=>[a.id,a.name]),card.accountId);
  bank.required=true;
  const review=planMatchControls(settlement,'expense',()=>({date:date.value,amount:b.actual,to:bank.value}),[date,bank]);
  saveForm(settlement,'カード引落済み','bill.confirm',()=>({id:b.id,version:b.version,date:date.value,accountId:bank.value,reconcile:true,...review()}));
  dialog.append(settlement);
 }
 else if(b.dueDate<=today)dialog.append(el('p','請求額を保存すると、この画面で引落を確定できます。','notice'));
 const extra=details(dialog,'その他の請求操作');
 if(b.actual===null)extra.append(button(b.appEstimate?'仮登録額を更新':'利用額を仮登録',()=>cardEstimateForm(card,b)));
 if(b.appEstimate&&b.actual===null)extra.append(button('明細・定期支払いを照合',()=>cardReconcileForm(b)));
 extra.append(commandButton('今回の予定を削除','bill.cancel',{id:b.id,version:b.version},'danger'));
}

function cardForm(c){modal(c.name+' の設定');const f=el('form'),account=select(f,'引落口座',data.accounts.filter(a=>a.kind==='bank').map(a=>[a.id,a.name]),c.accountId||''),close=field(f,'締め日（不明なまま決めないでください）','number',c.closingDay||'',true),offset=select(f,'支払い月',[['0','締め月と同じ月'],['1','締め月の翌月'],['2','締め月の翌々月']],String(c.monthOffset)),pay=field(f,'支払日（休日は次の登録銀行営業日）','number',c.paymentDay||'',true);saveForm(f,'カード設定を保存','card.configure',()=>({id:c.id,accountId:account.value,closingDay:Number(close.value),paymentDay:Number(pay.value),monthOffset:Number(offset.value)}));dialog.append(f);}
function statsPage(){
 const s=section('カテゴリ別・対象者別の集計'),m=field(s,'対象月','month',month),mode=select(s,'集計基準',[['date','利用日（新しい家計管理）'],['settleMonth','反映月（従来の表示）']],basis);
 m.onchange=async()=>{month=m.value;await load();};mode.onchange=async()=>{basis=mode.value;await load();};
 metric(s,'収入',summary.income);metric(s,'支出',summary.expense);
 const categories=section('大・中カテゴリ別');
 const filter=select(categories,'対象者で絞る',[['','すべて'],...new Set((summary.categoryBreakdown||[]).map(part=>part.person))]);
 const exclude=select(categories,'集計から除外する対象者',[['','除外なし'],...new Set((summary.categoryBreakdown||[]).map(part=>part.person))]);
 const list=el('div');categories.append(list);
 const draw=()=>{
  list.replaceChildren();
  const totals=new Map(),kinds=new Map();
  for(const part of summary.categoryBreakdown||[]){
   if(filter.value&&part.person!==filter.value||exclude.value&&part.person===exclude.value)continue;
   kinds.set(part.kind,(kinds.get(part.kind)||0)+part.amount);
   if(!totals.has(part.category))totals.set(part.category,{total:0,middle:new Map()});
   const major=totals.get(part.category);major.total+=part.amount;
   if(!part.middle)continue;
   if(!major.middle.has(part.middle))major.middle.set(part.middle,{total:0});
   const middle=major.middle.get(part.middle);middle.total+=part.amount;
  }
  for(const [name,major] of totals){
   if(!major.middle.size){row(list,name,yen(major.total));continue;}
   const group=details(list,name+' ／ '+yen(major.total));
   for(const [name,middle] of major.middle){
    row(group,name||'中カテゴリ指定なし',yen(middle.total));
   }
  }
  const kindGroup=section('支出区分別',list);
  for(const kind of [...spendingKinds,'未設定'])metric(kindGroup,kind,kinds.get(kind)||0);
  if(!totals.size)list.append(el('p','対象の支出はありません。','muted'));
 };
 filter.onchange=exclude.onchange=draw;draw();
 const people=section('対象者別');
 for(const [name,n]of Object.entries(summary.people))row(people,name,yen(n));
 const saving=section('貯金・積立');saving.append(button('目的別積立を開く',()=>openBudgetTab('savings')));
 for(const [purpose,total] of Object.entries(summary.savings||{}))metric(saving,purpose,total);
 metric(s,'立替の返金',summary.advanceReceived||0);
 metric(s,'立替の差額免除（自己負担）',summary.waived||0);
 const past=details(s,'従来の予算・資金繰り設定（保持した原本）');past.append(el('p','旧データのplanをそのまま保持しています。旧残高は開始残高へ自動転記しません。','muted'));past.append(button('保存されている旧設定を見る',()=>{modal('旧設定・読み取り専用');const pre=el('pre');pre.style.whiteSpace='pre-wrap';pre.textContent=JSON.stringify(data.legacy?.data?.plan||data.legacy?.plan||{},null,2);dialog.append(pre);}));}
function startForm(selectedAccount){modal('残高管理の開始日と開始残高');const f=el('form'),start=field(f,'開始日','date','2026-11-01',true);f.append(el('p','最初はこの画面で家計全体の残高管理を開始します。使う口座にチェックし、各口座の開始残高を入力してください。開始後は口座ごとに追加設定できます。','notice'));f.append(el('p','開始日の取引前の残高を入力します。11月1日から始める場合は、10月31日の取引がすべて終わった時点の口座残高・現金残高と、まだ引き落とされていないカード代金を入力してください。開始日以降の取引は、実際に利用した日付で記録します。','notice'));const accounts=[];for(const a of data.accounts){const box=el('div',undefined,'account-picker'),check=field(box,a.name+' を管理する','checkbox'),n=field(box,'取引前の開始残高','number','');check.checked=a.id===selectedAccount;accounts.push({a,check,n});f.append(box);}const cards=[];for(const c of data.cards){const n=field(f,c.name+' の開始時未払金（支払済み分を除く）','number','',true);cards.push({c,n});}const confirmInput=field(f,'開始日・実残高・対象取引を確認しました','checkbox','',true);saveForm(f,'確認した残高で開始','start',()=>({startDate:start.value,confirm:confirmInput.checked,accounts:accounts.filter(x=>x.check.checked).map(x=>({id:x.a.id,amount:amount(x.n,{signed:true})})),cards:cards.map(x=>({id:x.c.id,amount:amount(x.n,{signed:true})}))}));dialog.append(f);}
function importForm(){modal('既存データを引き継ぐ');const f=el('form'),file=field(f,'家計簿のJSON（認証情報を除いたもの）','file','',true);file.accept='.json,application/json';const result=el('p',undefined,'notice');f.append(result);let snapshot;file.onchange=async()=>{try{snapshot=JSON.parse(await file.files[0].text());const preview=await request('/import-preview','POST',snapshot);result.textContent=preview.count+'件の旧行・分割レシート '+preview.splitReceipts+'組・固定費 '+preview.fixedRules+'件。原本を保持し、収支と残高への反映を分けて取り込みます。';}catch(e){snapshot=null;error(e);}};const check=field(f,'旧アプリのバックアップを取り、取り込む内容を確認しました','checkbox','',true);saveForm(f,'原本を保持して取り込む','import',()=>{if(!snapshot)throw Error('JSONを読み込んで確認してください');return {snapshot,confirm:check.checked};});dialog.append(f);}
async function download(){const payload=await request('/export'),blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='budget-backup-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function classificationSettingsPage(){
 const people=section('対象者');
 const names=data.people||defaultPeople;
 const form=el('form'),old=select(form,'対象者の操作',[['','新しく追加'],...names.map(name=>[name,name+' の名前を変更'])]);
 const name=field(form,'名前','text','',true);name.maxLength=100;
 old.onchange=()=>{name.value=old.value;};
 saveForm(form,'対象者を保存','classification.people',()=>({old:old.value,name:name.value}));
 people.append(form);
 const rules=section('CSVの自動分類ルール');
 rules.append(button('ルールを追加',()=>merchantRuleForm()));
 for(const [key,rule] of Object.entries(data.merchantCategories||{})){
  const detail=typeof rule==='string'?rule:rule.disabled?'自動提案を停止中':[rule.category,rule.middle,rule.person].filter(Boolean).join(' ／ ');
  row(rules,key,'',detail).append(button('編集',()=>merchantRuleForm(key,rule)),
   commandButton('削除・提案を停止','classification.merchant',{key,disabled:true}));
 }
 const migration=section('カテゴリの移行');
 migration.append(button('移行プレビュー',async()=>{
  const preview=await request('/classification-preview');
  modal('カテゴリの移行プレビュー');
  if(preview.alreadyApplied){dialog.append(el('p','カテゴリは移行済みです。'));return;}
  const f=el('form');
  f.append(el('p','分類を確認する取引 '+preview.entries+'件 ／ 未整理 '+preview.unorganized+'件'));
  f.append(el('p','固定費設定 '+preview.rules+'件 ／ 未確定予定 '+preview.plans+'件 ／ 自動分類 '+preview.merchantRules+'件','muted'));
  const mapping=details(f,'旧カテゴリと移行先');
  for(const item of preview.mappings)row(mapping,item.from,[item.category,item.middle].filter(Boolean).join(' › '),
   [item.person?'対象者：'+item.person:'',item.income?'収入側の記録は保持':''].filter(Boolean).join(' ／ '));
  const examples=details(f,'その他 → 未整理に移す明細');
  for(const item of preview.unresolved)row(examples,item.date+' '+(item.label||''),yen(item.amount),item.categories.join('・'));
  f.append(button('JSONバックアップを保存',download));
  const confirm=field(f,'バックアップを保存し、移行内容を確認しました','checkbox','',true);
  if(preview.revision!==revision){dialog.append(el('p','内容が更新されています。開き直して確認してください。'));return;}
  saveForm(f,'分類を移行する','classification.migrate',()=>({confirm:confirm.checked,expectedRevision:preview.revision}));
  dialog.append(f);
 }));
}
function merchantRuleForm(key='',rule={}){
 modal('自動分類ルール');
 const f=el('form'),name=field(f,'利用先','text',key,true);
 name.readOnly=!!key;
 const picker=categoryPicker(f,typeof rule==='string'?{category:rule}:rule,true);
 const person=personField(f,rule.person||'');
 saveForm(f,'ルールを保存','classification.merchant',()=>({key:merchantKey(name.value),...picker.read(),person:person.value}));
 dialog.append(f);
}
function bulkEntryForm(entries){
 modal('登録済み明細の分類を一括変更');
 const f=el('form'),picker=categoryPicker(f,{},true);
 const person=select(f,'対象者',[['','変更しない'],['unset','未設定'],...(data.people||defaultPeople)]);
 const spending=select(f,'支出区分',[['','変更しない'],['unset','未設定'],...spendingKinds]);
 const list=el('div'),items=entries.map(e=>({id:e.id,check:field(list,e.date+' '+(e.purchase||e.merchant||e.memo)+' ／ '+yen(e.amount),'checkbox')}));
 if(entries.length&&entries.every(e=>e.splits.some(p=>p.category==='その他'&&p.middle==='未整理')))for(const item of items)item.check.checked=true;
 f.append(button('全選択',()=>{for(const item of items)item.check.checked=true;}),button('選択解除',()=>{for(const item of items)item.check.checked=false;}),list);
 saveForm(f,'選択した明細を保存','classification.entries',()=>{
  const selected=items.filter(x=>x.check.checked).map(x=>({id:x.id}));
  if(!selected.length||!picker.major.value&&!person.value&&!spending.value)throw Error('変更する明細と項目を選んでください');
  return {items:selected,...picker.read(),...(person.value&&{person:person.value==='unset'?'':person.value}),...(spending.value&&{spendingKind:spending.value==='unset'?'':spending.value})};
 });
 dialog.append(f);
}
const advanceLabels={...advanceStates,cancelled:'取消済み'};
let advanceFilters={status:''};
const advanceAuditLabels={
 'entry.add':'取引を登録','entry.edit':'取引を修正','entry.void':'取引を取り消し',
 'entry.apply':'残高に反映','classification.entries':'分類・対象者を変更',
 'advance.settle':'精算を登録','advance.settlement.undo':'精算を取り消し',
};
function advancesPage(){
 const records=advanceRecords(data);
 const current=records.filter(record=>!record.entry.void);
 const s=section('立替管理');
 s.append(recordActions(button('＋ 立替を登録',()=>entryForm(null,'advance'),'primary'),
  button('まとめて精算',advanceSettlementForm)));
 if(!records.length){s.append(el('p','立替の履歴はまだありません。','muted'));return;}
 const accountTotals=new Map();
 for(const record of current){
  if(!record.outstanding)continue;
  const name=record.entry.counterparty||'立替相手未登録';
  accountTotals.set(name,(accountTotals.get(name)||0)+record.outstanding);
 }
 if(accountTotals.size){
  const totals=details(s,'立替相手ごとの未精算額');
  totals.open=true;
  const table=recordTable(totals,[['立替相手','title'],['未精算額','money']],{classes:'advance-parties'});
  for(const [name,total] of [...accountTotals].sort((a,b)=>b[1]-a[1]))recordRow(table,[name,yen(total)]);
 }else s.append(el('p','未精算の立替はありません。過去の履歴は一覧で確認できます。','muted'));
 const toolbar=el('div',undefined,'record-toolbar');
 const parties=[...new Set(records.map(record=>record.entry.counterparty).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ja'));
 const person=select(toolbar,'立替相手',[['','すべて'],...parties,...(records.some(record=>!record.entry.counterparty)?[['$unknown','未登録']]:[])],advanceFilters.person||'');
 const payment=select(toolbar,'支払方法',[['','すべて'],...payments(),...(records.some(record=>record.entry.payment==='legacy-unmapped')?[['legacy-unmapped','旧支払元（要確認）']]:[])],advanceFilters.payment||'');
 const from=field(toolbar,'開始日','date',advanceFilters.from||''),to=field(toolbar,'終了日','date',advanceFilters.to||'');
 const controls=recordActions(), list=el('div'),count=el('p',undefined,'muted');
 count.setAttribute('role','status');
 s.append(controls,toolbar,count,list);
 const tabs=[['','すべて'],...Object.entries(advanceStates)].map(([status,label])=>{
  const control=button(label,()=>{advanceFilters.status=status;draw();});
  controls.append(control);return [status,control];
 });
 function draw(){
  advanceFilters={...advanceFilters,person:person.value,payment:payment.value,from:from.value,to:to.value};
  for(const [status,control] of tabs)control.setAttribute('aria-pressed',String(advanceFilters.status===status));
  const filtered=records.filter(record=>{const e=record.entry;
   return (!advanceFilters.status||record.status===advanceFilters.status)&&
    (!person.value||(person.value==='$unknown'?!e.counterparty:e.counterparty===person.value))&&
    (!payment.value||e.payment===payment.value)&&(!from.value||e.date>=from.value)&&(!to.value||e.date<=to.value);
  });
  count.textContent=filtered.length+'件';
  list.replaceChildren();
  if(!filtered.length){list.append(el('p','この条件に該当する立替はありません。','muted'));return;}
  const table=recordTable(list,[['立替日','date'],['立替相手','party'],['店舗・内容','title'],['支払方法','payment'],
   ['立替総額','money'],['回収済額','received'],['差額免除額','waived'],['未精算額','outstanding'],['精算状況','status'],['操作','action']],
   {classes:'responsive-records advance-records'});
  for(const record of filtered){
   const e=record.entry,title=el('div',undefined,'record-stack');
   title.append(el('strong',entryTitle(e)),el('small',(e.counterparty||'立替相手未登録')+'・'+advanceLabels[record.status],'txn-mobile-status'));
   const open=button('詳細',()=>advanceDetail(e.id));
   open.dataset.returnFocus='advance:'+e.id;open.setAttribute('aria-label',entryTitle(e)+'の立替詳細');
   recordRow(table,[dateCell(e.date),e.counterparty||'未登録',title,payName(e.payment),yen(e.amount),yen(record.received),
    yen(record.waived),e.void?'—':yen(record.outstanding),advanceLabels[record.status],recordActions(open)]);
  }
 }
 for(const control of [person,payment,from,to])control.onchange=draw;
 draw();
}
function advanceDetail(id){
 const record=advanceRecords(data).find(item=>item.entry.id===id);
 if(!record)throw Error('立替が見つかりません');
 const e=record.entry, related=new Map(budgetTransactions(data,summary).map(row=>[row.id,row]));
 modal(entryTitle(e));
 dialog.append(el('p',e.date+' ／ '+(e.counterparty||'立替相手未登録')+' ／ '+payName(e.payment)+' ／ '+advanceLabels[record.status],'muted'));
 const figures=el('div',undefined,'advance-figures');
 for(const [label,value] of [['立替総額',e.amount],['回収済額',record.received],['差額免除額（実質自己負担）',record.waived],['未精算額',e.void?null:record.outstanding]]){
  metric(figures,label,value,{display:value===null?'—':yen(value)});
 }
 dialog.append(figures);
 const original=related.get('entry:'+id);
 const actions=recordActions();
 if(original)actions.append(button('元の取引を見る',()=>transactionDetail(original,related)));
 if(!e.void&&record.outstanding>0)actions.append(button('回収・免除を登録',()=>singleAdvanceForm(record),'primary'));
 dialog.append(actions,el('h3','精算履歴'));
 const history=recordTable(dialog,[['日付','date'],['内容','title'],['回収額','money'],['免除額','waived'],['入金先','payment'],['操作','action']],
  {classes:'responsive-records advance-history'});
 recordRow(history,[dateCell(e.date),'立替を登録（'+yen(e.amount)+'）','—','—','—']);
 const timeline=[];
 for(const event of record.events){
  const cancelled=event.cancelled?'（取消済み）':'';
  timeline.push({date:event.date,show:()=>{
   const row=related.get(event.transactionId), links=recordActions();
   if(row)links.append(button('収支の記録',()=>transactionDetail(row,related)));
   if(event.received&&event.ledgerIncluded&&data.accounts.some(account=>account.id===event.accountId)){
    links.append(button('口座の入金履歴',()=>openAdvanceAccount(event.accountId,event.date)));
   }
   if(event.cancellable)links.append(button('精算を取り消す',()=>reverseAdvanceForm(record,event),'danger'));
   else if(!event.cancelled&&event.batchSize)links.append(el('small','対応する入金仕訳が確認できないため取消不可'));
   recordRow(history,[dateCell(event.date),(event.received&&event.waived?'回収と差額免除':event.received?'回収':'差額免除')+cancelled,
    event.received?yen(event.received):'—',event.waived?yen(event.waived):'—',event.received?(event.accountId?payName(event.accountId):'記録なし'):'—',links]);
  }});
  if(event.reversal)timeline.push({date:event.reversal.date,show:()=>recordRow(history,[dateCell(event.reversal.date),'精算・回収の取消'+(event.reversal.reason?' ／ '+event.reversal.reason:''),'—','—','—'])});
 }
 if(record.completed&&!e.void)timeline.push({date:record.completed,show:()=>recordRow(history,[dateCell(record.completed),'精算完了','—','—','—'])});
 timeline.sort((a,b)=>a.date.localeCompare(b.date)).forEach(item=>item.show());
 const audit=details(dialog,'変更・取消の監査履歴');
 const auditList=el('div');audit.append(auditList);
 audit.ontoggle=async()=>{
  if(!audit.open||auditList.childElementCount)return;
  auditList.append(el('p','確認しています…','muted'));
  try{
   const entries=await request('/advance-audit?'+new URLSearchParams({id}));
   if(!audit.isConnected)return;
   auditList.replaceChildren();
   if(!entries.length)auditList.append(el('p','この立替に結び付く操作の記録はありません。','muted'));
   for(const op of entries){
    const recorded=new Date(op.created_at).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});
    row(auditList,advanceAuditLabels[op.command_type]||op.command_type,'版 '+op.after_revision,recorded);
   }
  }catch(err){if(audit.isConnected){auditList.replaceChildren();error(err);}}
 };
 if(record.events.some(event=>!event.batchSize&&!event.cancelled)){
  dialog.append(el('p','旧方式の回収は「収支の記録」から編集・取消できます。残高への反映状況は元の記録に従います。','muted'));
 }
}
async function openAdvanceAccount(account,date){
 if(!canLeaveDialog())return;
 dialog.close();returnTo=null;
 accountViewMonth=date.slice(0,7);
 await openBudgetTab('accounts',{account});
}
function singleAdvanceForm(record){
 const e=record.entry;
 modal('立替の回収・差額免除');
 const form=el('form'),grid=el('div',undefined,'form-grid');
 form.append(grid);
 const date=field(grid,'受取・免除日','date',today,true);
 date.min=e.date;date.max=today;
 const received=field(grid,'回収額（円）','number','0',true);
 received.min=0;received.max=record.outstanding;
 const waived=field(grid,'差額免除額（円）','number','0',true);
 waived.min=0;waived.max=record.outstanding;
 const account=select(grid,'入金先',[['','選択してください'],...accountOptions({initialized:true})]);
 const result=el('p',undefined,'muted');
 function update(){
  const cash=Number(received.value||0),remaining=record.outstanding-cash-Number(waived.value||0);
  account.disabled=cash===0;account.required=cash>0;
  result.textContent='登録後の未精算額 '+(remaining<0?'入力額を確認':yen(remaining));
 }
 received.oninput=waived.oninput=update;
 const choices=recordActions(button('全額回収',()=>{received.value=record.outstanding;waived.value=0;update();}),
  button('回収後の残額を免除',()=>{waived.value=Math.max(0,record.outstanding-Number(received.value||0));update();}));
 form.prepend(el('p','未精算 '+yen(record.outstanding)),choices);
 form.append(result);update();
 saveForm(form,'精算を登録','advance.settle',()=>{
  const cash=amount(received),waiver=amount(waived);
  if(!cash&&!waiver||cash+waiver>record.outstanding)throw Error('回収・免除の合計を未精算額の範囲で入力してください');
  return {date:date.value,accountId:account.value,items:[{id:e.id,received:cash,waived:waiver}]};
 },null,()=>advanceDetail(e.id));
 dialog.append(form);
}
function reverseAdvanceForm(record,event){
 modal('立替精算を取り消す');
 const form=el('form');
 form.append(el('p','回収で反映した入金を反対仕訳で取り消し、免除した金額を未精算に戻します。','notice'));
 if(event.batchSize>1)form.append(el('p','この精算は '+event.batchSize+'件をまとめて記録しています。同じ回に登録した精算をすべて取り消します。','notice'));
 form.append(el('p','内容を修正する場合は、取消後に正しい金額・日付・入金先で登録してください。','muted'));
 const reason=field(form,'取消理由','text','',true);reason.maxLength=500;
 saveForm(form,'精算の取消を確定','advance.settlement.undo',()=>({id:event.id,reason:reason.value}),null,()=>advanceDetail(record.entry.id));
 dialog.append(form);
}
function advanceSettlementForm(){
 modal('立替の精算');
 const f=el('form'),date=field(f,'精算日','date',today,true),account=select(f,'返金の入金先',accountOptions({initialized:true}));
 const items=[];
 if(!account.value)account.value=account.options[0]?.value||'';
 for(const {id,remaining} of summary.advances||[]){
  if(!remaining)continue;
  const entry=data.entries.find(e=>e.id===id),box=section(entry.counterparty,f);
  box.append(el('p',entry.date+' ／ '+(entry.purchase||entry.merchant||entry.memo)+' ／ 未精算 '+yen(remaining)));
  const received=field(box,'今回の返金額','number',''),waive=field(box,'残額を免除して完了','checkbox');
  received.min=0;received.max=remaining;
  items.push({id,remaining,received,waive});
 }
 if(!items.length){dialog.append(el('p','未精算の立替はありません。'));return;}
 saveForm(f,'精算を記録','advance.settle',()=>({date:date.value,accountId:account.value,items:items.filter(x=>x.waive.checked||Number(x.received.value)>0).map(x=>({
  id:x.id,received:Number(x.received.value||0),waived:x.waive.checked?x.remaining-Number(x.received.value||0):0,
 }))}));
 dialog.append(f);
}
const savingsStatuses={active:'積立中',achieved:'達成',paused:'一時停止',ended:'終了'};
const savingsEvents={create:'目標を作成',update:'設定を変更',opening:'開始時の積立額',confirm:'積立を確定',add:'追加積立',assign:'確保元を割当',release:'取り崩し',move:'別の積立へ移動',pay:'支払いに充当',repay:'返済を記録'};
let savingsFilter='';
function savingsAccounts(empty=false){
 return [...(empty?[['','未設定']]:[]),...data.accounts.map(a=>[a.id,a.name])];
}
function savingsPage(){
 const overview=summary.savingsGoals;
 const intro=section('目的別積立');
 intro.append(button('＋ 積立目標を追加',()=>savingsGoalForm(),'primary'));
 if(!overview)return;
 metric(intro,'今月の積立予定総額',overview.pending+overview.confirmedScheduled);
 metric(intro,'今月の積立確定額',overview.confirmed);
 metric(intro,'今月の未確定額',overview.pending);
 if(overview.overdue)metric(intro,'前月以前の未確定額',overview.overdue);
 metric(intro,'現在の確保済み資金',overview.reserved);
 const filter=select(intro,'目標の状態',[['','すべて'],...Object.entries(savingsStatuses)],savingsFilter);
 filter.onchange=()=>{savingsFilter=filter.value;render();};
 const shown=overview.goals.filter(goal=>!savingsFilter||goal.displayStatus===savingsFilter);
 if(!shown.length)intro.append(el('p','表示できる目標はありません。','muted'));
 for(const goal of shown)savingsCard(root,goal);
 const deleted=(data.savingsGoals||[]).filter(goal=>goal.deleted);
 if(deleted.length){
  const archive=details(section('削除した積立目標'),'削除済み '+deleted.length+'件');
  for(const goal of deleted){
   const history=details(archive,goal.name);
   for(const event of (data.savingsGoalEvents||[]).filter(event=>event.goalId===goal.id||event.destination===goal.id).slice().reverse()){
    row(history,event.kind==='delete'?'削除・確保を解除':event.destination===goal.id?'別の積立から受取':savingsEvents[event.kind]||event.kind,event.amount?yen(event.amount):'',event.date);
   }
   for(const event of (data.savingsAllocations||[]).filter(event=>event.purpose===goal.legacyPurpose))row(history,'引継ぎ前の記録',yen(event.amount),event.date);
  }
 }
 if(overview.legacy.length){
  const legacy=section('これまでの目的別積立');
  legacy.append(el('p','確保元・目標額・期限は未設定です。履歴を見ながら新しい目標へ引き継げます。','muted'));
  for(const item of overview.legacy){
   const r=row(legacy,item.purpose,yen(item.balance));
   r.append(button('目標へ引き継ぐ',()=>savingsGoalForm(null,item)));
   for(const event of item.history)row(details(r,event.date),event.amount<0?'取り崩し':'積立',yen(Math.abs(event.amount)));
  }
 }
}
function savingsCard(host,goal){
 const s=section(goal.name,host);
 s.append(el('p',goal.category+' ／ '+savingsStatuses[goal.displayStatus],'muted'));
 metric(s,'目標額',goal.target);
 metric(s,'積立済み',goal.balance);
 metric(s,'残り必要額',goal.remaining);
 if(goal.target>0){
  const value=Math.round(100*(goal.balance+goal.principalPaid)/goal.target);
  const bar=el('progress');bar.max=100;bar.value=Math.min(100,value);
  bar.setAttribute('aria-label','達成率');
  s.append(bar,el('p','達成率 '+value+'％'));
 }
 const next=goal.plans[0];
 row(s,'目標期限',goal.deadline||'未設定');
 row(s,next?.date<today?'確認待ちの積立':'次回の積立',next?yen(next.amount):'予定なし',next?.date);
 row(s,'期限までの予定回数',goal.deadline||goal.frequency==='once'?goal.plans.length+'回':'未設定');
 row(s,'現在のペース',goal.onTrack===null||goal.status!=='active'?'要確認':goal.onTrack?'達成見込':'不足見込');
 if(goal.debt){
  metric(s,'実際に返済した元金',goal.principalPaid);
  metric(s,'借入元金残高',goal.debt.principal-goal.principalPaid);
  s.append(el('p',goal.debt.rate===null?'年利は未設定':'年利 '+goal.debt.rate+'％・返済実績に記録した利息を集計','muted'));
 }
 if(goal.unassigned)s.append(el('p','確保元が未割当 '+yen(goal.unassigned),'notice'),button('確保元を割り当てる',()=>savingsRecordForm(goal,'assign')));
 const actions=el('div',undefined,'pay-buttons savings-actions');
 if(goal.status==='active'&&next?.period<=today.slice(0,7))actions.append(button('積立を確定',()=>savingsRecordForm(goal,'confirm',next),'primary'));
 actions.append(button('金額・設定を変更',()=>savingsGoalForm(goal)),button('追加積立',()=>savingsRecordForm(goal,'add')));
 if(Object.values(goal.holdings).some(Boolean))actions.append(
  button('取り崩し',()=>savingsRecordForm(goal,'release')),
  button(goal.debt?'実際の返済を記録':'支払いに充当',()=>savingsRecordForm(goal,goal.debt?'repay':'pay')),
  button('別の積立へ移動',()=>savingsRecordForm(goal,'move')));
 if(goal.status==='active'&&goal.frequency==='irregular')actions.append(button('日付を指定して予定を追加',()=>savingsPlanForm(goal)));
 s.append(actions);
 if(goal.plans.length){
  const list=details(s,'積立予定を確認');
  for(const plan of goal.plans){
   const line=row(list,plan.date,yen(plan.amount));
   if(goal.frequency==='irregular')line.append(button('変更',()=>savingsPlanForm(goal,plan)),
    commandButton('取り消す','savings.goal.plan',{id:goal.id,date:plan.date,cancel:true},'danger'));
  }
 }
 const history=details(s,'履歴・確保元');
 for(const [id,value] of Object.entries(goal.holdings))if(value)metric(history,payName(id),value);
 if(goal.memo)history.append(el('p',goal.memo));
 for(const event of goal.history.slice().reverse()){
  const title=(event.destination===goal.id?'別の積立から受取':savingsEvents[event.kind])||event.kind;
  row(history,title,event.amount?yen(event.amount):'',event.date+(event.accountId?' ／ '+payName(event.accountId):'')+(event.principal!==undefined?' ／ 元金 '+yen(event.principal)+'・利息 '+yen(event.interest):''));
 }
 for(const event of (data.savingsAllocations||[]).filter(event=>event.purpose===goal.legacyPurpose))row(history,'引継ぎ前の記録',yen(event.amount),event.date);
 const actionsMore=details(s,'目標の管理');
 actionsMore.append(button('目標を削除',()=>{modal('目標を削除');dialog.append(
  el('p','残りの確保 '+yen(goal.balance)+' を解除します。口座残高と履歴は保持します。'),
  commandButton('確保を解除して削除','savings.goal.record',{id:goal.id,kind:'delete',confirm:true},'danger'));},'danger'));
}
function savingsGoalForm(goal,legacy){
 modal(goal?'積立目標を編集':legacy?'旧履歴から積立目標を作成':'積立目標を追加');
 const f=el('form');
 const name=field(f,'積立名','text',goal?.name||legacy?.purpose||'',true);
 const category=select(f,'カテゴリ',['旅行','借金返済','美容','生活費','その他'],goal?.category||'その他');
 const target=field(f,'目標額（円）','number',goal?.target??'');
 const deadline=field(f,'目標期限','date',goal?.deadline||'');
 const start=field(f,'積立開始月','month',goal?.startMonth||(goal||legacy?'':today.slice(0,7)));
 const frequency=select(f,'積立頻度',[['monthly','毎月'],['alternate','隔月'],['irregular','不定期'],['once','一括']],goal?.frequency||'monthly');
 const mode=select(f,'予定額の決め方',[['auto','残り回数から自動計算'],['manual','毎回の金額を指定']],goal?.mode||'auto');
 const planned=field(f,'毎回の予定額（円）','number',goal?.amount??'');
 const day=field(f,'積立日（毎月の何日か）','number',goal?.day||25,true);day.min=1;day.max=31;
 const account=select(f,'積立元',savingsAccounts(true),goal?.accountId||'');
 const initial=!goal&&!legacy?field(f,'現在の積立済み金額（円）','number',''):null;
 if(legacy)f.append(el('p','引継ぎ額 '+yen(Math.max(0,legacy.balance))+' ／ 確保元は引継ぎ後に設定','muted'));
 const status=select(f,'状態',Object.entries(savingsStatuses),goal?.status||'active');
 const memo=field(f,'メモ','textarea',goal?.memo||'');
 const debtBox=details(f,'借金返済の設定');
 const principal=field(debtBox,'管理開始時の借入元金（円）','number',goal?.debt?.principal??'');
 const rate=field(debtBox,'年利（％・任意）','number',goal?.debt?.rate??'');rate.step='any';
 debtBox.append(el('p','利息は返済時に実額を記録します。','muted'));
 const update=()=>{planned.parentElement.hidden=mode.value!=='manual';planned.required=mode.value==='manual';debtBox.hidden=category.value!=='借金返済'&&!goal?.debt;principal.required=category.value==='借金返済';};
 category.onchange=()=>{update();if(principal.required)debtBox.open=true;};
 mode.onchange=update;update();
 if(principal.required&&!principal.value)debtBox.open=true;
 saveForm(f,'目標を保存','savings.goal.save',()=>({
  id:goal?.id,legacyPurpose:legacy?.purpose,name:name.value,category:category.value,target:amount(target,{optional:true}),
  deadline:deadline.value,startMonth:start.value,frequency:frequency.value,mode:mode.value,
  amount:mode.value==='manual'?amount(planned):null,day:Number(day.value),accountId:account.value,
  initial:initial?amount(initial,{optional:true}):0,memo:memo.value,status:status.value,
  debt:principal.value?{principal:amount(principal),rate:rate.value===''?null:Number(rate.value)}:null,
 }));
 dialog.append(f);
}
function savingsPlanForm(goal,plan){
 modal(goal.name+'の積立予定');
 const f=el('form'),date=field(f,'予定日','date',plan?.date||today,true);
 date.min=today;if(goal.deadline)date.max=goal.deadline;
 const value=field(f,'予定額（円）','number',plan?.amount??'',true);
 saveForm(f,'積立予定を保存','savings.goal.plan',()=>({id:goal.id,date:date.value,previousDate:plan?.date,amount:amount(value)}));
 dialog.append(f);
}
function savingsRecordForm(goal,kind,plan){
 modal(savingsEvents[kind]+' ／ '+goal.name);
 const f=el('form'),adding=['confirm','add'].includes(kind),assign=kind==='assign',pays=['pay','repay'].includes(kind);
 const options=adding||assign?savingsAccounts(true):savingsAccounts().filter(([id])=>goal.holdings[id]>0);
 const account=select(f,adding?'積立元':assign?'確保元':'確保している口座・現金',options,adding||assign?goal.accountId||'':options[0]?.[0]);
 const to=adding?select(f,'実際に別口座へ移した場合の入金先',[['','積立元に取り分ける'],...savingsAccounts()]):null;
 const dest=kind==='move'?select(f,'移動先の積立目標',[['','選択してください'],...summary.savingsGoals.goals.filter(g=>g.id!==goal.id).map(g=>[g.id,g.name])]):null;
 const date=field(f,'実績日','date',today,true);date.max=today;
 const value=field(f,'金額（円）','number',plan?.amount??(assign?goal.unassigned:''),true);
 const principal=kind==='repay'?field(f,'うち元金返済額（円）','number','',true):null;
 const category=pays?select(f,'新しい支出を記録する場合の大カテゴリ',Object.keys(data.categories.tree),'その他'):null;
 const existing=pays?select(f,'すでに家計簿に入力した支出',[['','新しい支出として記録']]):null;
 const existingTransfer=adding?select(f,'すでに家計簿に入力した振替',[['','新しい振替として記録']]):null;
 const match=()=>{
  if(existing){
   existing.replaceChildren(new Option('新しい支出として記録',''));
   for(const e of data.entries.filter(e=>!e.void&&e.ledgerIncluded&&e.type==='expense'&&e.payment===account.value&&e.date===date.value&&e.amount===Number(value.value)))existing.append(new Option(e.purchase||e.memo||e.splits[0].category,e.id));
  }
  if(existingTransfer){
   existingTransfer.parentElement.hidden=!to.value;
   existingTransfer.replaceChildren(new Option('新しい振替として記録',''));
   for(const move of data.transfers.filter(move=>!move.void&&move.from===account.value&&move.to===to.value&&move.date===date.value&&move.amount===Number(value.value)))existingTransfer.append(new Option(move.reason||move.date+' の振替',move.id));
  }
 };
 account.onchange=date.onchange=value.oninput=match;if(to)to.onchange=match;match();
 saveForm(f,savingsEvents[kind],'savings.goal.record',()=>({
  id:goal.id,kind,period:plan?.period,date:date.value,amount:amount(value),accountId:account.value,to:to?.value,
  destination:dest?.value,principal:principal?amount(principal):undefined,category:category?.value,entryId:existing?.value,transferId:existingTransfer?.value,
 }));
 dialog.append(f);
}
const purchasePriority={required:'必須',wanted:'欲しい',hold:'保留'};
function purchaseListMetrics(host){
 const p=summary.purchaseList;if(!p)return;
 const panel=el('div',undefined,'next-card-budget');host.append(panel);
 panel.append(el('h3','購入予定を考慮した見込'));
 metric(panel,'未購入の予定額（全期間）',p.unbought);
 if(p.unknown)panel.append(el('p','金額未定 '+p.unknown+'件（合計に含まれません）','notice'));
 metric(panel,'今月の繰越見込：登録済み分のみ',summary.funds.currentAllowance);
 metric(panel,'今月の繰越見込：購入予定も考慮',p.cashAfter,{display:p.cashAfter===null?'算出不可／要確認':yen(p.cashAfter)});
 panel.append(button('購入予定を含むカード使用可能額',()=>openBudgetTab('cards')));
 if(p.cashBlock||p.cardBlock)panel.append(el('p','金額・日付・支払元の未設定、または明細との照合待ちがあります。確認後に見込を表示します。','notice'));
 panel.append(el('p','購入予定は残高や確定支出を変更しません。対象月に該当する未反映分のみを差し引く試算です。保留も含みます。','muted'),button('購入予定リストを開く',()=>openBudgetTab('purchases')));
}
function purchaseListPage(){
 const s=section('購入予定・出費リスト');
 s.append(button('＋ 購入予定を追加',()=>purchaseListForm(),'primary'),button('まとめて入力',purchaseImportForm));
 purchaseListMetrics(s);
 const list=summary.purchaseList.rows;
 for(const [status,label] of [['planned','未購入'],['purchased','購入済み']]){
  const group=section(label+'（'+list.filter(p=>p.status===status).length+'件）');
  for(const item of list.filter(p=>p.status===status).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||Object.keys(purchasePriority).indexOf(a.priority)-Object.keys(purchasePriority).indexOf(b.priority))){
   const r=row(group,item.name,yen(item.amount),[purchasePriority[item.priority],item.payment?payName(item.payment):'支払元未定',item.date||'購入日未定',item.billingMonth?'引落月 '+item.billingMonth:'',item.covered?'既存の登録に反映済み':item.needsReview?'照合待ち':''].filter(Boolean).join(' ／ '));
   const actions=el('div',undefined,'pay-buttons purchase-actions');r.classList.add('purchase-row');r.append(actions);
   actions.append(button('変更・照合',()=>purchaseListForm(item)),button(status==='planned'?'購入済みにする':'未購入に戻す',()=>purchaseListForm(item,status==='planned')),button('リストから外す',async()=>{if(!confirm('購入予定だけを取り消します。実際の支出・既存予定は変更しません。よろしいですか？'))return;await send('purchaseList.cancel',{id:item.id,version:item.version});await load();},'danger'));
  }
  if(!list.some(p=>p.status===status))group.append(el('p','ありません','muted'));
 }
 const other=details(root,'既存のカード利用予定（別管理）');
 for(const c of data.cards)cardPurchasePlans(other,c);
}
function purchaseListForm(item=null,mark=null){
 modal(item?'購入予定の変更・照合':'購入予定を追加');
 const f=el('form'),name=field(f,'内容','text',item?.name||'',true),value=field(f,'予定金額（円・未定なら空欄）','number',item?.amount??''),date=field(f,'購入予定日（未定なら空欄）','date',item?.date||''),payment=select(f,'支払元',[['','未定'],...data.cards.map(c=>[c.id,c.name]),...accountOptions({include:[item?.payment]})],item?.payment||''),priority=select(f,'優先度',Object.entries(purchasePriority),item?.priority||'required');
 value.min=1;name.maxLength=100;
 const purchased=field(f,'購入済み','checkbox');purchased.checked=mark??(item?.status==='purchased');
 const link=select(f,'既存明細・予定との照合',[['','未照合']],''),review=field(f,'他の重複候補があっても別の購入であると確認した','checkbox');
 const warning=el('div');f.append(warning);
 const values=()=>({id:item?.id,version:item?.version,name:name.value.trim(),amount:amount(value,{optional:true}),date:date.value||null,payment:payment.value||null,priority:priority.value,purchased:purchased.checked});
 const refs=purchaseReferences(data);
 let initial=true;
 const draw=()=>{
  const previous=initial&&item?.link?item.link.kind+':'+item.link.id:link.value;initial=false;
  const draft={...values()};const candidates=purchaseCandidates(data,draft);
  const options=refs.filter(r=>(!draft.payment||r.payment===draft.payment)&&(purchased.checked?r.kind==='entry':r.kind!=='entry')&&(r.kind==='entry'||r.amount===draft.amount&&r.date===draft.date));
  link.replaceChildren(new Option('未照合（支出は登録しない）',''));
  for(const r of options.sort((a,b)=>Number(candidates.some(c=>c.kind===b.kind&&c.id===b.id))-Number(candidates.some(c=>c.kind===a.kind&&c.id===a.id))||b.date.localeCompare(a.date)))link.append(new Option(r.date+' ／ '+r.name+' ／ '+yen(r.amount)+' ／ '+payName(r.payment),r.kind+':'+r.id));
  if([...link.options].some(o=>o.value===previous))link.value=previous;
  warning.replaceChildren();
  for(const r of candidates)warning.append(el('p','重複候補：'+r.name+' ／ '+yen(r.amount)+' ／ '+(r.date||'日付なし')+' ／ '+({entry:'支出',cardPlan:'カード利用予定',plan:'引落予定',list:'購入リスト'}[r.kind]),'notice'));
  if(purchased.checked&&!link.value)warning.append(el('p','購入済みにしても実際の支出やカード請求額は作成しません。登録後に既存明細と照合してください。','muted'));
  review.parentElement.hidden=!candidates.some(r=>r.kind+':'+r.id!==link.value);
 };
 const refresh=()=>{review.checked=false;try{draw();}catch{warning.replaceChildren(el('p','金額を確認してください','notice'));}};
 for(const control of [name,value,date,payment,purchased])control.addEventListener('change',refresh);
 link.onchange=refresh;draw();
 saveForm(f,'保存','purchaseList.save',()=>{const result=values(),ref=refs.find(r=>r.kind+':'+r.id===link.value);return {...result,link:ref?{kind:ref.kind,id:ref.id}:null,reviewDuplicates:review.checked};});
 dialog.append(f);
}
function purchaseImportForm(){
 modal('購入予定をまとめて入力');
 const f=el('form');
 f.append(el('p','1行につき 内容｜金額（空欄可）｜支払元（PINK・VISA・口座名）｜日付（YYYY-MM-DD、空欄可）｜優先度（必須・欲しい・保留）。重複候補は登録せず、個別登録で確認できます。','muted'));
 const input=field(f,'購入予定','textarea','',true);input.rows=8;
 const preview=el('div');f.append(preview);
 let accepted=[];
 const parse=()=>{
  const entries=input.value.split(/\n/).filter(l=>l.trim()).map(line=>{
   const [name,amountText='',pay='',date='',priority='必須']=line.split(/[｜|\t]/).map(s=>s.trim());
   const amount=amountText===''?null:Number(amountText),payment=pay?payments().find(([id,label])=>id.toLowerCase()===pay.toLowerCase()||label===pay)?.[0]:null;
   const mapped=Object.entries(purchasePriority).find(([id,label])=>label===priority)?.[0];
   if(!name||pay&&!payment||!mapped||amount!==null&&(!Number.isSafeInteger(amount)||amount<=0)||date&&!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('入力形式を確認：'+line);
   return {name,amount,payment,date:date||null,priority:mapped};
  });
  if(entries.length>50)throw Error('一度に50件までです');
  const staged={...data,purchaseList:[...(data.purchaseList||[])]};accepted=[];preview.replaceChildren();
  for(const item of entries){
   const candidates=purchaseCandidates(staged,item);
   if(candidates.length){preview.append(el('p','登録しない（重複候補）：'+item.name+' ／ '+candidates.map(r=>r.name).join('、'),'notice'));continue;}
   accepted.push(item);staged.purchaseList.push({...item,id:'preview-'+accepted.length,status:'planned'});
   preview.append(el('p','登録候補：'+item.name+' ／ '+yen(item.amount)));
  }
  return accepted;
 };
 input.oninput=()=>{try{parse();}catch(e){accepted=[];preview.replaceChildren(el('p',e.message,'error'));}};
 saveForm(f,'重複のない候補を保存','purchaseList.import',()=>{const items=parse();if(!items.length)throw Error('新規登録候補がありません');return {items};});
 dialog.append(f);
}

function cardPurchasePlans(host,card){
 host.append(button('今後のカード利用予定を追加',()=>cardPurchasePlanForm(card)));
 const plans=(data.cardPurchasePlans||[]).filter(plan=>plan.cardId===card.id&&plan.status==='planned');
 if(!plans.length)return;
 const box=details(host,'今後のカード利用予定 '+plans.length+'件');
 for(const plan of plans){
  const r=row(box,plan.name,yen(plan.amount),'利用 '+plan.useDate+(plan.statementMonth?' ／ 請求月 '+plan.statementMonth:'')+' ／ 引落月 '+plan.month);
  r.append(button('予定を変更',()=>cardPurchasePlanForm(card,plan)),
   button('請求額・利用明細へ反映済み',()=>{modal('反映済みを確認');dialog.append(el('p','請求額・仮登録額・利用明細のどれかに、この金額が含まれていることを確認してください。'),
    commandButton('反映済みにする','card.purchasePlan.status',{id:plan.id,status:'covered'},'primary'));}),
   commandButton('予定を取り消す','card.purchasePlan.status',{id:plan.id,status:'cancelled'},'danger'));
 }
}
function cardPurchasePlanForm(card,plan){
 modal(plan?'カード利用予定を変更':'今後のカード利用予定を追加');
 const f=el('form'),name=field(f,'支払い名','text',plan?.name||'',true);
 const date=field(f,'カード利用予定日','date',plan?.useDate||'',true);
 const statementMonth=field(f,'請求月（分かる場合）','month',plan?.statementMonth||'');
 const month=field(f,'引落予定月','month',plan?.month||'',true);
 const value=field(f,'予定額（円）','number',plan?.amount??'',true);
 f.append(el('p','カードの利用予定を引落見込に含めます。利用明細・銀行残高は決済や引落を記録したときに更新します。','muted'));
 saveForm(f,'利用予定を保存','card.purchasePlan.save',()=>({id:plan?.id,cardId:card.id,name:name.value,useDate:date.value,statementMonth:statementMonth.value,month:month.value,amount:amount(value)}));
 dialog.append(f);
}
function settingsPage(){calendarSettings();const s=section('利用開始・保存');s.append(button('既存データを引き継ぐ',importForm),button('開始残高を設定',startForm),button('JSONバックアップを保存',download));if(data.importIssues.length){const review=details(s,'旧データの確認待ち '+data.importIssues.length+'件（原本保持）');for(const issue of data.importIssues){const line=row(review,issue.key,issue.reason);const entry=data.entries.find(e=>e.legacyKey===issue.key);if(entry)line.append(button('この取引を確認',()=>entryForm(entry)));}}const holidays=section('銀行休日');holidays.append(el('p','土日・12月31日〜1月3日は翌営業日へ調整します。祝日や振替休日は、確認した日付を登録してください。過去の引落日は書き換えません。','muted'));const f=el('form'),dates=field(f,'追加の銀行休日（1行にYYYY-MM-DDを1つ）','textarea',data.holidays.join('\n'));saveForm(f,'休日を保存','holidays',()=>({dates:dates.value.split(/\s+/).filter(Boolean)}));holidays.append(f);
 const categories=section('カテゴリを追加');
 const cf=el('form'),major=field(cf,'大カテゴリ','text','',true),middle=field(cf,'中カテゴリ（任意）','text','');
 saveForm(cf,'追加する','categories',()=>{
  const tree=structuredClone(data.categories.tree),name=major.value.trim(),child=middle.value.trim();
  if(!name)throw Error('大カテゴリを入力してください');
  tree[name]||={};
  if(child&&!Object.hasOwn(tree[name],child))tree[name][child]=[];
  return {tree,hidden:data.categories.hidden};
 });
 categories.append(cf);
 classificationSettingsPage();
 const audit=section('変更履歴');audit.append(button('最近の操作を確認',async()=>{const rows=await request('/audit');modal('変更履歴');for(const op of rows)row(dialog,op.created_at,({'card.provisional':'カード利用の仮登録','entry.add':'取引の登録','entry.edit':'取引の編集','entry.void':'取引の取消','transfer':'口座振替','transfer.undo':'振替の取消','start':'開始残高の設定','account.adjust':'残高調整','plans.confirm':'固定費の引落確認','payments.confirm':'引落の一括確認','bill.confirm':'カード引落確認','bill.estimate':'カード利用額の登録','bill.reconcile':'カード利用額と明細の照合','cashflow.funds':'生活費・確保額の設定','bill.undo':'カード引落取消','plan.undo':'固定費引落取消','rule.save':'固定費の設定','plans.generate':'毎月の予定作成','plan.add':'単発の引落予定を登録','import':'旧データの取り込み','csv.import':'カードCSVの取り込み','classification.migrate':'カテゴリ体系の移行','classification.entries':'明細の一括分類','classification.people':'対象者の変更','classification.merchant':'自動分類ルールの変更','advance.settle':'立替精算','advance.settlement.undo':'立替精算の取消','savings.allocate':'目的別積立','csv.billing.assign':'カード利用の請求月確認','fixed.import':'旧固定費の引き継ぎ'}[op.command_type]||'設定の更新'),'版 '+op.before_revision+' → '+op.after_revision);}));}
if(!monthlyScreen)$('quick-add').onclick=()=>{if(data)entryForm();};
let checking=false;async function checkSession(){if(checking||!userId)return;checking=true;try{const fresh=await request();if(fresh.userId!==userId){closePrivate();userId='';inMemoryPending=null;await load();}}catch(e){error(e);}finally{checking=false;}}
if(!monthlyScreen){
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkSession();});
 globalThis.addEventListener('pageshow',()=>checkSession());
}


function withdrawalPlanForm(targetMonth,preferredPayment='',compact=false){
 modal('単発の引落予定を追加');
 const f=el('form'),banks=data.accounts.filter(a=>!a.hidden);
 if(!banks.length){dialog.append(el('p','口座画面で引落口座を追加してください。'));return;}
 if(!compact)f.append(el('p','指定した日だけの予定です。実際の引落を確定すると残高に反映します。','muted'));
 const name=field(f,compact?'項目名':'予定名','text','',true);name.maxLength=100;
 const due=field(f,compact?'支払予定日':'引落日','date',today.slice(0,7)===targetMonth?today:targetMonth+'-01',true);
 const n=field(f,'予定金額（円）','number','',true);n.min=1;
 const bank=select(f,'支払元（銀行・現金）',[['','口座を選択'],...banks.map(a=>[a.id,a.name])],preferredPayment);bank.required=true;
 if(compact)monthlyDateLimits(due,targetMonth);
 const extra=compact?details(f,'詳細設定'):f;
 const recurring=compact?field(extra,'毎月繰り返す','checkbox'):null;
 const category=categoryPicker(extra,{category:'その他'});
 const person=personField(extra);
 saveForm(f,'引落予定を保存',()=>recurring?.checked?'rule.save':'plan.add',()=>{
  const values={id:crypto.randomUUID(),name:name.value,amount:amount(n),payment:bank.value,...category.read(),person:person.value};
  return recurring?.checked?{...values,day:Number(due.value.slice(-2)),enabled:true,
   schedule:{start:targetMonth,frequency:'monthly'}}:{...values,dueDate:due.value,cash:true};
 });
 dialog.append(f);
}
function recurrenceFields(form,rule){
 const existing=rule?.schedule;
 const start=field(form,'開始月','month',existing?.start||rule?.firstMonth||month,true);
 const end=field(form,'終了月（任意）','month',existing?.end||'');
 const frequency=select(form,'周期',[['monthly','毎月'],['alternate','隔月（開始月を起点）'],['selected','指定月']],existing?.frequency||'monthly');
 const choices=el('div',undefined,'schedule-month-options');
 const selected=Array.from({length:12},(_,i)=>{
  const check=field(choices,(i+1)+'月','checkbox');check.checked=existing?.months?.includes(i+1)||false;return check;
 });
 function show(){choices.hidden=frequency.value!=='selected';}
 frequency.onchange=show;show();form.append(choices);
 return ()=>({start:start.value,end:end.value,frequency:frequency.value,
  months:selected.flatMap((value,i)=>value.checked?[i+1]:[])});
}
function recurringIncomeForm(rule){
 modal(rule?'定期収入を変更':'定期収入を追加');
 const form=el('form'),name=field(form,'名称','text',rule?.name||'',true);
 const value=field(form,'基本額（円）','number',rule?.amount||'',true);
 const date=field(form,'入金日（31は月末）','number',rule?.day||'',true);
 const payment=select(form,'入金先',[['','選択してください'],...accountOptions({include:[rule?.payment]})],rule?.payment);
 const category=field(form,'カテゴリ','text',rule?.category||'その他',true),person=personField(form,rule?.person||'');
 const source=select(form,'予算上の扱い',[['','その他・入金月'],['salary','給与・翌月の生活予算'],
  ['child','児童手当・入金月'],['support','児童扶養手当・入金月'],['maintenance','養育費・入金月']],rule?.budgetKey||'');
 const enabled=field(form,'今後の予定を自動作成','checkbox');enabled.checked=rule?.enabled??true;
 date.min=1;date.max=31;value.min=1;payment.required=true;
 const read=recurrenceFields(form,rule);
 saveForm(form,'定期収入を保存','incomeRule.save',()=>({id:rule?.id||crypto.randomUUID(),name:name.value,amount:amount(value),
  day:Number(date.value),payment:payment.value,category:category.value,person:person.value,budgetKey:source.value,
  enabled:enabled.checked,schedule:read()}));
 dialog.append(form);
}
function recurringRateForm(rule,kind){
 modal(rule.name+'の今後の金額を変更');
 const form=el('form'),effective=field(form,'変更開始月','month',nextMonth(today.slice(0,7)),true);
 const value=field(form,'変更後の金額（円）','number',rule.rates?.at(-1)?.amount??rule.amount,true);
 effective.min=today.slice(0,7);value.min=1;
 for(const rate of rule.rates||[])form.append(el('p',rate.month+'から '+yen(rate.amount),'muted'));
 saveForm(form,'今後の金額を保存','schedule.rate',()=>({id:rule.id,kind,month:effective.value,amount:amount(value)}));
 dialog.append(form);
}
function scheduleState(item){
 if(item.status==='planned')return (item.date||item.dueDate)<today?'期限超過・未確定':'未確定';
 if(item.status==='confirmed')return '確定済み';
 if(item.skipReason==='manual')return 'スキップ';
 if(item.skipReason==='rule')return '停止・終了により対象外';
 return item.status==='excluded'?'既存履歴に記録済み':'取消済み';
}
function cashPlansPage(){
 const schedule=section('月別の予定');
 const picker=field(schedule,'対象月','month',month,true);
 picker.onchange=async()=>{if(!picker.value){picker.value=month;return;}month=picker.value;try{await load();}catch(e){error(e);}};
 schedule.append(recordActions(button('＋ 定期収入',()=>recurringIncomeForm(),'primary'),
  button('＋ 固定費',()=>ruleForm()),button('＋ 臨時入金',()=>cashPlanForm(null,'income')),
  button('＋ 単発支払',()=>withdrawalPlanForm(month)),button('＋ 資金移動',()=>cashPlanForm(null,'transfer'))));
 const status=summary.schedule;
 const missing=(status?.missingIncome?.length||0)+(status?.missingFixed.length||0)+(status?.missingCards.length||0);
 if(missing){
  schedule.append(el('p','自動作成できる予定が '+missing+' 件あります。','muted'),
   commandButton('選択月の予定を作成','plans.generate',{month}));
 }
 if(status?.review)schedule.append(el('p','引き継いだ固定費 '+status.review+'件の設定を確認してください。','notice'));
 if(status?.unconfigured.length)schedule.append(el('p','引落口座・支払日を確認するカード　'+status.unconfigured.join('、'),'notice'));
 const items=[];
 for(const p of data.plans.filter(p=>p.month===month)){
  const type=data.cards.some(c=>c.id===p.payment)?'カード利用':data.accounts.find(a=>a.id===p.payment)?.kind==='cash'?'現金支払':'出金';
  items.push({item:p,date:p.dueDate,name:p.name,value:yen(p.amount),type,account:payName(p.payment),open:()=>fixedPlanDetail(p)});
 }
 for(const bill of data.bills.filter(b=>b.month===month)){
  const card=data.cards.find(c=>c.id===bill.cardId);
  const projection=summaryBill(bill);
  items.push({item:bill,date:bill.dueDate,name:payName(bill.cardId)+'の引落',
   value:bill.actual===null?projection?.forecast?.unknown?'金額未確定':'見込 '+yen(billForecast(bill)):yen(bill.actual),
   type:'カード引落',account:payName(bill.actualAccountId||card?.accountId),open:()=>billForm(bill)});
 }
 for(const plan of (data.cashPlans||[]).filter(p=>p.date.slice(0,7)===month||p.month===month)){
  const salary=plan.budgetKey==='salary';
  items.push({item:plan,date:plan.date,name:plan.name,value:yen(plan.amount),
   type:plan.kind==='income'?(salary?'入金・翌月予算':'入金'):'振替',
   account:plan.kind==='income'?payName(plan.to):payName(plan.from)+' → '+payName(plan.to),open:()=>cashPlanDetail(plan)});
 }
 function draw(host,rows){
  if(!rows.length){host.append(el('p','この月の該当予定はありません。','muted'));return;}
  const table=recordTable(host,[['予定日','date'],['名称','title'],['金額','money'],
   ['区分・口座','payment'],['状態','status'],['操作','action']],{classes:'responsive-records'});
  for(const row of rows.sort((a,b)=>a.date.localeCompare(b.date))){
   const state=scheduleState(row.item),action=button('詳細',row.open);
   action.setAttribute('aria-label',row.name+'の予定詳細');
   action.dataset.returnFocus='schedule:'+row.item.id;
   recordRow(table,[dateCell(row.date),row.name,row.value,row.type+' ／ '+row.account,
    el('span',state,state.startsWith('期限超過')?'schedule-overdue':''),recordActions(action)]);
  }
 }
 draw(schedule,items.filter(row=>row.item.status==='planned'));
 const history=details(schedule,'確定・取消・スキップの履歴');
 history.open=showScheduleHistory;history.ontoggle=()=>{showScheduleHistory=history.open;};
 draw(history,items.filter(row=>row.item.status!=='planned'));
 const settings=details(schedule,'定期収入・固定費の設定');
 const adoptable=(data.incomeOutlook?.rules||[]).filter(rule=>rule.enabled&&rule.amount>0&&rule.day&&rule.accountId&&
  !(data.incomeRules||[]).some(existing=>existing.budgetKey===rule.id));
 if(adoptable.length)settings.append(button('設定済みの収入見込みを引き継ぐ（'+adoptable.length+'件）',()=>{
  modal('収入見込みを定期予定に引き継ぐ');
  dialog.append(el('p',adoptable.map(rule=>rule.name).join('、')+'を、今月からの定期入金予定にします。'));
  dialog.append(commandButton('定期予定に引き継ぐ','incomeRule.adoptOutlook',{},'primary'));
 }));
 for(const [kind,list,edit] of [['income',data.incomeRules||[],recurringIncomeForm],['fixed',data.rules,ruleForm]]){
  settings.append(el('h3',kind==='income'?'定期収入':'固定費'));
  for(const rule of list){
   const caption=rule.enabled?'有効':'停止中';
   const line=row(settings,rule.name,yen(rule.amount),caption+(rule.schedule?.end?' ／ 終了 '+rule.schedule.end:''));
   line.append(recordActions(button('設定を変更',()=>edit(rule)),button('今後の金額を変更',()=>recurringRateForm(rule,kind))));
  }
 }
 const link=el('a','家族カレンダーで見る');link.href='/wagaya/apps/calendar/';schedule.append(link);
 calendarSettings();
}
function cashPlanForm(p,kind=p?.kind||'income',account,{targetMonth='',incomeName=''}={}){
 modal(kind==='income'?'入金予定':'資金移動の予定');
 const form=el('form'),name=field(form,'予定名','text',p?.name||incomeName,true);
 const defaultDate=tab==='plans'&&month!==today.slice(0,7)?month+'-01':today;
 const date=field(form,'予定日','date',p?.date||(targetMonth?monthlyDefaultDate(targetMonth):defaultDate),true),value=field(form,'予定金額（円）','number',p?.amount||'',true);
 const from=kind==='transfer'?select(form,'出金元',accountOptions({include:[p?.from,account]}),p?.from||account):null;
 const to=select(form,'入金先',accountOptions({include:[p?.to,account]}),p?.to||account||'bank-0');
 const category=kind==='income'?field(form,'大カテゴリ','text',p?.category||incomeName||'その他'):null;
 const memo=field(form,'メモ（任意）','text',p?.memo||'');
 if(from)from.required=true;to.required=true;value.min=1;
 if(targetMonth)monthlyDateLimits(date,targetMonth);
 saveForm(form,'予定を保存','cashPlan.save',()=>({id:p?.id||crypto.randomUUID(),version:p?.version,kind,name:name.value,
  date:date.value,amount:amount(value),from:from?.value,to:to.value,category:category?.value,memo:memo.value,
  ...(targetMonth&&category?.value.trim()==='給与'&&{budgetKey:'salary'})}));
 dialog.append(form);
}
function cashPlanDetail(p){
 modal(p.name);
 metric(dialog,'予定額',p.amount);
 dialog.append(el('p',p.date+' ／ '+(p.kind==='transfer'?payName(p.from)+' → ':'')+payName(p.to)+' ／ '+scheduleState(p),'muted'));
 if(p.budgetKey==='salary')dialog.append(el('p','給与は実際の入金日の翌月の生活予算に反映します。','muted'));
 if(p.status==='confirmed'){
  appendPlanActual((p.kind==='income'?data.entries:data.transfers).find(item=>item.id===p.postingId));
  dialog.append(commandButton(p.existingPosting?'照合を解除':'確定を取り消して予定に戻す','cashPlan.undo',
   {id:p.id,version:p.version},'danger'));
  return;
 }
 if(p.status!=='planned'){appendResume(p,'cash');return;}
 dialog.append(recordActions(button('日付・金額を変更',()=>cashPlanForm(p)),skipPlanButton(p,'cash')));
 const form=el('form'),date=field(form,'実際の日付','date',p.date<=today?p.date:today,true);
 const value=field(form,'実際の金額','number',p.amount,true);
 const options=accountOptions({include:[p.to,p.from],initialized:true});
 const from=p.kind==='transfer'?select(form,'実際の出金元',options,p.from):null;
 const to=select(form,'実際の入金先',options,p.to);
 date.max=today;value.min=1;if(from)from.required=true;to.required=true;
 const read=()=>({from:from?.value,to:to.value,date:date.value,amount:Number(value.value)});
 const review=planMatchControls(form,p.kind,read,[date,value,to,...(from?[from]:[])]);
 saveForm(form,'実行済みとして確定','cashPlan.confirm',()=>({id:p.id,version:p.version,
  ...read(),amount:amount(value),reconcile:true,...review()}));
 dialog.append(form);
}
function calendarSettings(){const s=section('家計予定の通知');if(!calendarStatus.enabled)s.append(el('p','開発版の連携はまだ有効化していません。本番切替の確認後に設定します。','notice'));if(calendarStatus.pending)s.append(el('p','通知予約に未同期が '+calendarStatus.pending+'件あります。予定は保存済みです。','notice'),button('通知予約の同期を再試行',async()=>{calendarStatus=await request('/calendar-resync','POST',{});await load();}));const f=el('form'),saved=data.calendarNotice||{enabled:false,time:'09:00',daysBefore:1},enabled=field(f,'既存のHOME通知で知らせる','checkbox');enabled.checked=saved.enabled;const days=select(f,'いつ知らせるか',[['0','当日'],['1','前日'],['2','2日前'],['3','3日前'],['7','1週間前']],String(saved.daysBefore)),time=field(f,'通知時刻（日本時間）','time',saved.time,true);f.append(el('p','HOMEで通知を受け取る設定を済ませた本人の端末に届きます。ロック画面には金額や口座名を表示しません。確定済み・削除した予定は通知しません。','muted'));saveForm(f,'通知設定を保存','calendar.settings',()=>({enabled:enabled.checked,time:time.value,daysBefore:Number(days.value)}));s.append(f);}
let budgetLinkOpened=false;
async function openBudgetLink(){if(budgetLinkOpened||pending())return;const source=new URL(location.href).searchParams.get('source');if(!source)return;budgetLinkOpened=true;if(!/^bg[a-f0-9]{32}$/.test(source))throw Error('予定のリンクを確認してください');const item=await request('/calendar-item?'+new URLSearchParams({source}));if(item.kind==='saving'){const goal=summary.savingsGoals?.goals.find(goal=>goal.id===item.id);if(!goal)throw Error('積立予定が更新されています');tab='savings';render();modal('積立予定を確認');savingsCard(dialog,goal);}else if(item.kind==='cash'){const p=(data.cashPlans||[]).find(p=>p.id===item.id);if(p)cashPlanDetail(p);}else if(item.kind==='bill'){const b=data.bills.find(b=>b.id===item.id);if(!b)throw Error('予定が更新されています');billForm(b);}else{const p=data.plans.find(p=>p.id===item.id);if(!p)throw Error('予定が更新されています');modal(p.name);if(p.status==='planned')planRow(dialog,p);else dialog.append(el('p','この引落は確定済みです。'),commandButton('引落の確定を取り消す','plan.undo',{id:p.id,reason:'家計予定から引落取消'},'danger'));}}

function monthlyDefaultDate(targetMonth){return !targetMonth||targetMonth===today.slice(0,7)?today:targetMonth+'-01';}
function monthlyDateLimits(input,targetMonth,actual=false){
 const [year,number]=targetMonth.split('-').map(Number);
 const end=new Date(Date.UTC(year,number,0)).toISOString().slice(0,10);
 input.min=targetMonth+'-01';
 input.max=actual&&today<end?today:end;
}

export async function openMonthlyForm(action,{targetMonth,refresh}){
 if(busy||savingForm||dialog.open)return;
 refreshMonthly=refresh;
 await load({forMonthlyAction:true});
 if(pending())throw Error('家計簿のホームで前回の保存結果を確認してください。');
 const account=data.accounts.find(item=>item.id===action.accountId);
 const incomeName=action.incomeName==='その他の収入'?'その他':action.incomeName;
 if(action.type==='expense-add')return newExpenseForm('expense','',account?.id,targetMonth);
 if(action.type==='withdrawal-add')return withdrawalPlanForm(targetMonth,account?.id,true);
 if(action.type==='income-add')return moneyForm(account,'income',{targetMonth,incomeName});
 if(action.type==='income-plan-add')return cashPlanForm(null,'income',account?.id,{targetMonth,incomeName});
 if(action.type==='balance'){
  const recorded=summary.accounts.find(item=>item.id===action.id);
  if(!recorded)throw Error('口座を確認できません。');
  if(recorded.opening===null)return openAccountForm(recorded);
  return adjustForm(recorded,{monthly:true});
 }
 if(action.type==='bill'){
  const bill=data.bills.find(item=>item.id===action.id),card=data.cards.find(item=>item.id===action.cardId||item.id===bill?.cardId);
  if(!card)throw Error('カードを確認できません。');
  if(bill&&(bill.status!=='planned'||bill.actual!==null))return billForm(bill);
  return cardEstimateForm(card,bill||{month:action.month});
 }
 if(action.type==='plan'){
  const plan=data.plans.find(item=>item.id===action.id);
  if(plan?.status==='planned')return scheduledPaymentForm(plan,targetMonth);
  if(plan)return fixedPlanDetail(plan);
  if(action.virtual)return scheduledPaymentForm({id:action.id,name:action.name,version:1,dueDate:action.date,
   amount:action.amount},targetMonth,action.id.slice(-7));
 }
 if(action.type==='cashPlan'){
  const plan=(data.cashPlans||[]).find(item=>item.id===action.id);
  if(plan?.status==='planned')return cashPlanForm(plan,'income',plan.to,{targetMonth});
  if(plan)return cashPlanDetail(plan);
 }
 if(action.type==='entry'){
  const entry=data.entries.find(item=>item.id===action.id&&!item.void);
  if(entry)return entryForm(entry,entry.type,null,targetMonth);
 }
 throw Error('対象が更新されました。表を読み直してから操作してください。');
}

if(!monthlyScreen)load().catch(error);

async function fixedImportForm(){
 modal('旧固定費を確認して引き継ぐ');
 const preview=await request('/legacy-fixed-preview'),f=el('form'),target=field(f,'予定を作り始める月','month',month||today.slice(0,7),true),items=[];
 f.append(el('p','引き継ぐものだけ選択してください。今月の支払済み履歴があれば対応付けます。対応付ける履歴は、すでに現在の残高に含まれていることを確認してください。記録済みの月は予定から除外し、残高への追加反映はしません。','notice'));
 for(const r of preview.rules){
  const box=el('section'),check=field(box,r.name+' ／ '+yen(r.amount)+' ／ '+r.payment,'checkbox');
  if(preview.links[r.id]){check.disabled=true;box.append(el('p','引き継ぎ済みです。','muted'));f.append(box);continue;}
  const payment=select(box,'引落元',payments(),data.cards.find(c=>c.name===r.payment)?.id||data.accounts.find(a=>a.name===r.payment)?.id||'');
  const date=field(box,'毎月の利用日・引落日','number',r.dateMode==='monthly'?r.day:'',true);date.min=1;date.max=31;
  if(r.dateMode!=='monthly')box.append(el('p','旧設定では日付が固定されていません。実際の日を確認してください。','notice'));
  const variable=field(box,'金額が変わる固定費','checkbox');
  const replace=select(box,'置き換える新しい固定費（あれば）',[['','置き換えない'],...data.rules.filter(x=>x.enabled).map(x=>[x.id,x.name+' ／ '+yen(x.amount)])]);
  const candidates=[...data.entries.filter(e=>!e.void&&e.type==='expense'&&e.amount===r.amount).map(e=>['new:'+e.id,'新履歴 '+e.date+' '+(e.memo||e.splits[0].category)+' ／ '+payName(e.payment)]),...preview.entries.filter(e=>e.amount===r.amount&&e.payment===r.payment).map(e=>['old:'+e.id,'旧履歴 '+e.date+' '+e.memo])];
  const recorded=select(box,'対象月の支払済み履歴',[['','未払い・予定を作成する'],...candidates]);
  const toggle=()=>{for(const n of box.querySelectorAll('input,select'))if(n!==check)n.disabled=!check.checked;};check.onchange=toggle;toggle();
  items.push({r,check,payment,date,variable,replace,recorded});f.append(box);
 }
 const confirmInput=field(f,'引落元・日付・置換対象・支払済み履歴を確認しました','checkbox','',true);
 saveForm(f,'確認した固定費を引き継ぐ','fixed.import',()=>({sourceHash:preview.sourceHash,month:target.value,confirm:confirmInput.checked,rules:items.filter(x=>x.check.checked).map(x=>{const sep=x.recorded.value.indexOf(':');return {sourceId:x.r.id,payment:x.payment.value,day:Number(x.date.value),variable:x.variable.checked,replaceRuleId:x.replace.value||null,recordedKind:sep<0?null:x.recorded.value.slice(0,sep),recordedId:sep<0?null:x.recorded.value.slice(sep+1)};})}));dialog.append(f);
}
function csvImportForm(){
 const title='楽天カードのCSV取り込み';
 modal(title);
 const heading=dialog.querySelector('h2');
 const form=el('form',undefined,'csv-import');
 const file=field(form,'楽天カードの利用明細CSV','file','',true);
 file.accept='.csv,text/csv';
 const cardLabel=el('div'), monthLabel=el('div'), overview=el('div',undefined,'csv-overview'), preview=el('div',undefined,'csv-preview');
 const cardChoice=select(cardLabel,'取り込み先カード（ファイル名から判定できないとき）',[
  ['','選択してください'],...data.cards.filter(c=>Object.hasOwn(rakutenCardNames,c.id)).map(c=>[c.id,c.name]),
 ]);
 cardLabel.hidden=true;
 cardChoice.disabled=true;
 const statement=field(monthLabel,'請求月（自動判定できないとき）','month','',true);
 statement.disabled=true;
 monthLabel.hidden=true;
 const instructions=details(form,'取り込みの詳細');
 instructions.append(el('p','登録済みの明細は除外します。請求月未確定の利用は、請求月が決まるまで月別の引落見込みに含めません。分類は取り込み後に「収支」で変更できます。','muted'));
 form.append(cardLabel,monthLabel,overview,preview);
 let card=null, parsed=[], keyed=[], importRows=[], selection=0, updateSubmit=()=>{}, refreshPayload=()=>{};
 function paint(){
  overview.replaceChildren();preview.replaceChildren();
  importRows=[];
  refreshPayload=()=>{};
  const month=statement.value;
  if(!card||!month||!keyed.length){
   if(!month&&parsed.length)overview.append(el('p','請求書に記載された月を選んでください。','notice'));
   updateSubmit(false);return;
  }
  const result=planCsvImport(data,card.id,keyed,month);
  const count=el('p',undefined,'csv-totals');
  count.setAttribute('aria-live','polite');
  overview.append(count);
  const list=recordTable(preview,[['利用日','date'],['店舗','title'],['金額','money'],['分類・設定','category']],
   {classes:'responsive-records csv-list'});
  const choices=[];
  for(const item of result.newRows){
   const {row:record,suggestion,automaticPlan}=item;
   const classification=el('div',undefined,'csv-class');
   const {cells}=recordRow(list,[dateCell(record.date),record.merchant,yen(record.signedAmount),classification]);
   const optionsCell=cells[3],more=details(optionsCell,'分類・立替など');
   const picker=categoryPicker(more,suggestion,true);
   const person=personField(more,suggestion.person||'');
   const purchase=field(more,'購入内容（任意）','text','');purchase.maxLength=500;
   const spending=select(more,'支出区分',[['','未設定'],...spendingKinds]);
   const savings=select(more,'積立の種類',[['','指定なし'],'カード投資積立']);
   const advance=record.signedAmount>0?field(more,'立替払い','checkbox'):null;
   const counterparty=advance?field(more,'立替先','text',''):null;
   if(counterparty){counterparty.maxLength=100;counterparty.disabled=true;advance.onchange=()=>{
    counterparty.disabled=!advance.checked;
    counterparty.required=advance.checked;
    update();
   };}
   let action;
   if(item.requiresReview){
    const exception=el('div',undefined,'csv-exception');
    exception.append(el('p','同日・同額の明細、または同月・同額の固定費があります。別の利用か確認してください。','muted'));
    action=select(exception,'この明細の扱い',[
     ['','選択してください'],
     ...item.candidates.map(e=>['match:'+e.id,(e.cardProvisional?'仮登録に対応付け':'既存明細に対応付け')+'：'+[e.merchant||e.memo||e.date,e.date,yen(e.amount),e.counterparty].filter(Boolean).join(' ／ ')]),
     ...item.pendingCandidates.map(e=>['pending:'+e.id,
      '請求月未確定の明細に対応付け：'+[e.merchant||e.memo||e.date,e.splits[0]?.category,e.splits[0]?.person,e.counterparty].filter(Boolean).join(' ／ ')]),
     ...item.plans.map(p=>['plan:'+p.id,'固定費に対応付け：'+p.name]),
     ['add','別の利用として取り込む'],['skip','今回は取り込まない'],
    ]);
    optionsCell.insertBefore(exception,more);
    action.onchange=update;
   }
   const selectAction=()=>action?action.value:automaticPlan?'plan:'+automaticPlan.id:'add';
   const refreshLine=()=>{
    const selected=selectAction();
    const isMatch=selected.startsWith('match:')||selected.startsWith('pending:');
    const editable=selected==='add'||selected.startsWith('plan:');
    more.hidden=!editable;
    for(const input of more.querySelectorAll('input,select'))input.disabled=!editable||input===counterparty&&!advance.checked;
    const path=picker.read();
    classification.textContent=(isMatch?'既存明細に対応付け':selected==='skip'?'今回は除外':[
     path.category?[path.category,path.middle].filter(Boolean).join(' › '):'未分類',person.value,advance?.checked?'立替':'',
    ].filter(Boolean).join(' ／ '))+(record.billingDeferred?' ／ 請求月未確定':'');
   };
   const setCategory=picker.major.onchange;
   picker.major.onchange=()=>{setCategory();refreshLine();};
   picker.middle.onchange=person.onchange=refreshLine;
   choices.push({record,selectAction,refreshLine,requiresReview:item.requiresReview,fields:()=>({
    ...picker.read(),person:person.value,purchase:purchase.value,spendingKind:spending.value,savingsKind:savings.value,
    advance:!!advance?.checked,counterparty:counterparty?.value,remember:false,
   })});
  }
  if(!list.body.childElementCount)list.table.remove();
  if(result.ignored.length){
   const excluded=details(preview,'対象外・要確認（'+result.ignored.length+'件）');
   for(const record of result.ignored)excluded.append(el('p','行 '+record.rowNumber+' '+[record.date,record.merchant,record.error].filter(Boolean).join(' ／ '),'muted'));
  }
  function update(){
   const next=[], linked=new Set(result.updates.map(x=>'match:'+x.entryId));
   let unresolved=0,duplicate=0,skipped=0,matched=0,added=0,total=0;
   for(const choice of choices){
    choice.refreshLine();
    const value=choice.selectAction();
    if(!value){unresolved++;continue;}
    if(value==='skip'){skipped++;continue;}
    const [kind,id]=value.split(/:(.*)/s);
    const action=kind==='pending'?'match':kind;
    const link=action+':'+id;
    if(id&&linked.has(link)){duplicate++;continue;}
    if(id)linked.add(link);
    if(action==='match')matched++;
    else {added++;total+=choice.record.signedAmount;}
    next.push({...choice.record,...(action==='match'?{}:choice.fields()),action,
     ...(action==='match'?{entryId:id,...(kind==='pending'?{autoMatch:true}:{})}:action==='plan'?{planId:id}:{}),separate:action==='add'&&choice.requiresReview});
   }
   importRows=[...result.updates,...next];
   const allRegistered=result.excluded===keyed.length&&!importRows.length;
   count.textContent=card.name+' ／ 請求月 '+month+' ／ 新規 '+added+'件・'+yen(total)+' ／ 登録済み除外 '+result.excluded+'件'
    +((result.updates.length+matched)?' ／ 既存明細の更新 '+(result.updates.length+matched)+'件':'')
    +(result.ignored.length?' ／ 対象外・要確認 '+result.ignored.length+'件':'')
    +(skipped?' ／ 今回除外 '+skipped+'件':'')
    +(unresolved?' ／ 確認が必要 '+unresolved+'件':'')
    +(duplicate?' ／ 同じ明細・固定費が複数行で選択されています':'')
    +(allRegistered?' ／ すべて登録済みです':!importRows.length&&!unresolved&&!duplicate?' ／ 追加の取り込みはありません':'');
   updateSubmit(!!importRows.length&&!unresolved&&!duplicate,added===0&&importRows.length>0);
  }
  refreshPayload=update;
  update();
 }
 async function chooseCard(id){
  const requestId=++selection;
  card=data.cards.find(c=>c.id===id)||null;
  heading.textContent=card?card.name+' のCSV取り込み':title;
  keyed=[];
  paint();
  if(!card)return;
  const resolved=await Promise.all(parsed.map(async row=>({...row,key:await fingerprint(id,row)})));
  if(requestId!==selection||!form.isConnected)return;
  keyed=resolved;
  paint();
 }
 statement.onchange=paint;
 cardChoice.onchange=()=>chooseCard(cardChoice.value).catch(error);
 file.onchange=async()=>{
  const requestId=++selection;
  dialog.querySelector('[role=alert]')?.remove();
  card=null;
  parsed=[];
  keyed=[];
  cardChoice.value='';
  cardLabel.hidden=true;
  cardChoice.disabled=true;
  statement.value='';
  statement.disabled=true;
  monthLabel.hidden=true;
  heading.textContent=title;
  paint();
  const chosen=file.files[0];
  if(!chosen)return;
  try{
   if(chosen.size>2000000)throw Error('CSVは2MB以内で選んでください');
   const detectedCard=rakutenFileCard(chosen.name);
   if(detectedCard==='unknown')throw Error('ファイル名のカード末尾が一致しません。PINK6464・VISA6325のCSVを選んでください');
   if(detectedCard&&!data.cards.some(c=>c.id===detectedCard))throw Error('該当するカードの設定を確認してください');
   const {text}=decodeCardCsv(await chosen.arrayBuffer());
   if(requestId!==selection||!form.isConnected)return;
   const rows=parseRakutenCsv(text);
   if(rows.length>500)throw Error('一度の取り込みは500行以内にしてください');
   parsed=rows;
   statement.value=detectStatementMonth(chosen.name,text,rows);
   monthLabel.hidden=!!statement.value;
   statement.disabled=!!statement.value;
   if(detectedCard){await chooseCard(detectedCard);return;}
   cardLabel.hidden=false;
   cardChoice.disabled=false;
   paint();
  }catch(err){if(form.isConnected&&requestId===selection)error(err);}
 };
 saveForm(form,'新規明細をまとめて取り込む','csv.import',()=>{
  refreshPayload();
  if(!card||!statement.value||!importRows.length)throw Error('カードと請求月、取り込む明細を確認してください');
  return {cardId:card.id,statementMonth:statement.value,confirm:true,automatic:true,rows:importRows};
 });
 const submit=form.querySelector('button[type=submit]');
 form.insertBefore(submit.parentElement,preview);
 updateSubmit=(enabled,onlyUpdates=false)=>{
  submit.disabled=!enabled;
  submit.textContent=onlyUpdates?'既存明細の請求月・照合を更新する':'新規明細をまとめて取り込む';
 };
 updateSubmit(false);
 dialog.append(form);
}

function historicalCsvBillingForm(entries){
 modal('開始日前のCSV明細の請求月');
 const f=el('form');
 f.append(el('p','カードの請求書に載っている明細を選んでください。選んだ明細の利用日と登録額はそのまま、引落見込の月を更新します。','notice'));
 const target=field(f,'請求書の支払月','month',today.slice(0,7),true);
 const actions=el('div',undefined,'actions');
 const count=el('p',undefined,'muted');
 count.setAttribute('role','status');
 f.append(actions,count);
 const choices=entries.map(entry=>({
  id:entry.id,
  checkbox:field(f,entry.date+' ／ '+entry.memo+' ／ '+yen(entry.amount)+' ／ '+(entry.csvBilling?.month||'請求月未確定'),'checkbox'),
 }));
 const confirm=field(f,'選んだ明細がこの請求月の請求書に載っていることを確認しました','checkbox','',true);
 const selected=()=>choices.filter(choice=>choice.checkbox.checked);
 const updateSelection=()=>{
  count.textContent=selected().length+'件を選択中（全'+choices.length+'件）';
  confirm.checked=false;
 };
 const setSelection=checked=>{
  for(const choice of choices)choice.checkbox.checked=checked;
  updateSelection();
 };
 actions.append(button('すべて選択',()=>setSelection(true)),button('すべて解除',()=>setSelection(false)));
 for(const choice of choices)choice.checkbox.onchange=updateSelection;
 target.onchange=updateSelection;
 updateSelection();
 saveForm(f,'選んだ明細の請求月を保存','csv.billing.assign',()=>{
  const entryIds=selected().map(choice=>choice.id);
  if(!entryIds.length)throw Error('請求月を変更する明細を選んでください');
  return {entryIds,month:target.value,confirm:confirm.checked};
 });
 dialog.append(f);
}
function csvBillingForm(entry){
 modal('カード利用の請求月を確認');const f=el('form');f.append(el('p',entry.memo+' ／ '+yen(entry.amount)+' ／ '+entry.csvBilling.earliestMonth+'以降'));const target=field(f,'確定した請求月','month',entry.csvBilling.earliestMonth,true);target.min=entry.csvBilling.earliestMonth;const check=field(f,'カード明細で請求月を確認しました','checkbox','',true);f.append(el('p','利用額を再計上せず、請求月と引落見込だけ更新します。銀行残高は変更しません。','notice'));saveForm(f,'請求月を設定','csv.billing.assign',()=>({entryId:entry.id,month:target.value,confirm:check.checked}));dialog.append(f);
}
