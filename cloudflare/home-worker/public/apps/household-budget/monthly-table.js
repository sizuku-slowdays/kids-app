import {openMonthlyForm} from './app.js?v=20261222-monthly-entry';

const byId = id => document.getElementById(id);
const create = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const yen = new Intl.NumberFormat('ja-JP');
const dateLabel = date => date ? date.slice(5).replace('-', '/') : '—';
const amountLabel = value => value === null ? '—' : yen.format(value)+'円';
const modes = document.querySelectorAll('[data-mode]');
const tableBody = id => document.querySelector('#'+id+' tbody');
let model, mode = 'actual', loading = false, opening = false;
const expanded = new Map();
const groupKey = key => model.month+':'+mode+':'+key;

async function openAction(action) {
  if (loading || opening) return;
  opening = true;
  const error = byId('error');
  error.hidden = true;
  try {
    await openMonthlyForm(action,{targetMonth:model.month,refresh:()=>loadMonth(model.month)});
  } catch (failure) {
    const notice=error.isConnected?error:byId('message');
    notice.textContent=failure.message;
    notice.hidden=false;
  } finally {
    opening=false;
  }
}
function actionButton(label, action, key, className='table-action') {
  const control=create('button',label,className);
  control.type='button';
  control.dataset.returnFocus=key;
  control.onclick=()=>openAction(action);
  return control;
}
const detailAction = item => ({...item.action,name:item.name,date:item.date,amount:item.amount});
const canAdd = () => mode==='planned'||model.month<=model.today.slice(0,7);
const expenseAdd = accountId => ({type:mode==='planned'?'withdrawal-add':'expense-add',accountId});
const incomeAdd = incomeName => ({type:mode==='planned'?'income-plan-add':'income-add',incomeName});


function amountCell(tag, value, {partial, note} = {}) {
  const node = create(tag, amountLabel(value), value < 0 ? 'negative' : '');
  if (partial || note) node.append(create('small', value === null && partial ? '金額未定' : note || '一部未定'));
  return node;
}
function rowLabel(name) {
  const cell = create('th', name);
  cell.scope = 'row';
  return cell;
}
function tableRow(label, value, options) {
  const row = create('tr');
  row.append(rowLabel(label), amountCell('td',value,options));
  return row;
}
function inlineItems(name, items, key) {
  const details = create('details',undefined,'items');
  const expansionKey=groupKey(key);
  details.open=expanded.get(expansionKey)||false;
  details.addEventListener('toggle',()=>expanded.set(expansionKey,details.open));
  details.append(create('summary',name));
  const lines = create('div');
  for (const item of items) {
    const label=dateLabel(item.date)+' '+item.name+'　'+amountLabel(item.amount);
    lines.append(item.action?actionButton(label+' ✎',detailAction(item),
      key+':'+item.action.id,'table-edit'):create('span',label));
  }
  details.append(lines);
  return details;
}
function drawIncome(data) {
  tableBody('income').replaceChildren(...data.map(group => {
    const row = tableRow(group.name,group.amount);
    if (group.items.length) row.firstChild.replaceChildren(inlineItems(group.name,group.items,'income:'+group.id));
    if(canAdd()){
      const label=group.amount===null?'＋ 登録':'＋';
      const add=actionButton(label,incomeAdd(group.name),'income-add:'+group.id);
      add.setAttribute('aria-label',group.name+'を追加');
      row.lastChild.append(' ',add);
    }
    return row;
  }));
}
function drawExpenses(groups) {
  const rows = [];
  for (const [index,group] of groups.entries()) {
    const head = tableRow(group.name,group.amount,{partial:group.partial});
    head.className = 'group';
    const expansionKey=groupKey('expense:'+group.id);
    const expand = create('button',group.name,'expander');
    expand.type = 'button';
    const children = group.cards.map(card => {
      const row = tableRow(card.name,card.amount,{partial:card.partial});
      row.firstChild.replaceChildren(inlineItems(card.name,card.items,'card:'+card.id));
      return row;
    });
    for (const item of group.own) {
      const row = tableRow(item.name,item.amount,{partial:item.amount===null});
      if(item.action)row.firstChild.replaceChildren(actionButton(item.name+' ✎',detailAction(item),
        'expense-edit:'+item.action.id,'table-edit'));
      row.firstChild.append(create('small',' '+dateLabel(item.date),'date'));
      children.push(row);
    }
    if(canAdd()&&!['unassigned','card-unassigned'].includes(group.id)){
      const addRow=create('tr'), cell=create('td');
      cell.colSpan=2;
      const label='＋ '+group.name+(mode==='planned'?'の支出予定を追加':'の支出を追加');
      cell.className='group-add';
      cell.append(actionButton(label,expenseAdd(group.id),'expense-add:'+group.id));
      addRow.append(cell);
      children.push(addRow);
    }
    for (const [childIndex,child] of children.entries()) {
      child.className = 'child';
      child.id = 'expense-'+index+'-'+childIndex;
    }
    expand.setAttribute('aria-controls',children.map(child=>child.id).join(' '));
    const setExpanded = open => {
      expand.setAttribute('aria-expanded',String(open));
      for (const child of children) child.hidden = !open;
    };
    setExpanded(expanded.get(expansionKey)??group.cards.length>0);
    expand.addEventListener('click',()=>{
      const open=expand.getAttribute('aria-expanded')==='false';
      expanded.set(expansionKey,open);
      setExpanded(open);
    });
    head.firstChild.replaceChildren(expand);
    rows.push(head,...children);
  }
  if (!rows.length) {
    const row=create('tr',undefined,'empty'), cell=create('td',mode==='actual'?'この月の支出実績はありません。':'この月の支出予算は登録されていません。');
    cell.colSpan=2;
    row.append(cell);
    rows.push(row);
  }
  tableBody('expenses').replaceChildren(...rows);
}
function drawBalances(balances) {
  byId('balance-date').textContent = mode==='actual'?'記録日':'時点';
  byId('balance-amount').textContent = mode==='actual'?'記録残高':'残高見込み';
  tableBody('balances').replaceChildren(...balances.map(item => {
    const row = tableRow(item.name,item.amount,{note:item.amount!==null&&item.partial?'暫定':''});
    const reference = mode==='actual'?(item.date?.replaceAll('-','/')||'—'):item.amount===null?'—':'月末';
    row.lastChild.before(create('td',reference,'date'));
    if(mode==='actual'&&model.month===model.today.slice(0,7)){
      const edit=actionButton(amountLabel(item.amount)+' ✎',{type:'balance',id:item.id},'balance:'+item.id,'table-edit');
      edit.setAttribute('aria-label',item.name+'の残高を更新');
      row.lastChild.replaceChildren(edit);
    }
    return row;
  }));
}
function render() {
  const month=model.month;
  const data=model[mode];
  for(const [id,label] of [['add-income','収入'],['add-expense','支出']]){
    const control=byId(id);
    control.textContent='＋ '+label+(mode==='planned'?'予定':'');
    control.disabled=!canAdd();
  }
  byId('month').dateTime=month;
  byId('month').textContent=month.slice(0,4)+'年'+Number(month.slice(5))+'月';
  updateControls();
  for (const button of modes) button.setAttribute('aria-pressed',String(button.dataset.mode===mode));

  byId('totals').replaceChildren(...[
    ['収入合計',data.totals.income],
    ['支出合計',data.totals.expense,data.totals.partial],
    ['差引残額',data.totals.balance],
  ].map(([label,value,partial])=>{
    const group=create('div');
    group.append(create('dt',label),amountCell('dd',value,{partial}));
    return group;
  }));
  byId('basis').textContent = mode==='actual'
    ? '利用日・入出金日で集計。カード引落は支出に重ねません。'
    : '確定済みも含む登録予算。口座残高は月末見込みです。';
  drawIncome(data.income);
  drawExpenses(data.expenses);
  drawBalances(data.balances);
}

function updateControls() {
  byId('previous').disabled=loading||!model||model.month===model.min;
  byId('next').disabled=loading||!model||model.month===model.max;
  byId('current').disabled=loading||!model||model.month===model.today.slice(0,7);
}
function shift(month,offset) {
  const [year,m]=month.split('-').map(Number);
  return new Date(Date.UTC(year,m-1+offset,1)).toISOString().slice(0,7);
}
async function loadMonth(month='') {
  if(loading)return;
  loading=true;
  updateControls();
  const error=byId('error');
  error.hidden=true;
  try {
    const query=new URLSearchParams();
    if(month)query.set('month',month);
    const response=await fetch('../../api/household-budget/monthly-table?'+query,{cache:'no-store'});
    if(response.status===401||response.status===403){
      model=null;
      for(const id of ['income','expenses','balances'])tableBody(id).replaceChildren();
      byId('totals').replaceChildren();
      byId('add-income').disabled=byId('add-expense').disabled=true;
      throw Error('家計簿へ戻り、本人のアカウントでログインしてください。');
    }
    if(!response.ok)throw Error('月別家計表を読み込めませんでした。時間をおいて開き直してください。');
    model=await response.json();
    render();
  }catch(error){
    const notice=byId('error');
    if(notice){notice.textContent=error.message;notice.hidden=false;}
  }finally{
    loading=false;
    updateControls();
  }
}
byId('previous').addEventListener('click',()=>loadMonth(shift(model.month,-1)));
byId('next').addEventListener('click',()=>loadMonth(shift(model.month,1)));
byId('current').addEventListener('click',()=>loadMonth());
for(const button of modes)button.addEventListener('click',()=>{
  mode=button.dataset.mode;
  if(model)render();
});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&!byId('dialog').open&&model)loadMonth(model.month);
});
byId('add-expense').onclick=()=>openAction(expenseAdd());
byId('add-income').onclick=()=>openAction(incomeAdd());
loadMonth();
