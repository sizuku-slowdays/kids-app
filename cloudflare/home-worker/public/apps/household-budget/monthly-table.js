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
let model, mode = 'actual', loading = false;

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
function inlineItems(name, items) {
  const details = create('details',undefined,'items');
  details.append(create('summary',name));
  const lines = create('div');
  for (const item of items) {
    lines.append(create('span',dateLabel(item.date)+' '+item.name+'　'+amountLabel(item.amount)));
  }
  details.append(lines);
  return details;
}
function drawIncome(data) {
  tableBody('income').replaceChildren(...data.map(group => {
    const row = tableRow(group.name,group.amount);
    if (group.items.length) row.firstChild.replaceChildren(inlineItems(group.name,group.items));
    return row;
  }));
}
function drawExpenses(groups) {
  const rows = [];
  for (const [index,group] of groups.entries()) {
    const head = tableRow(group.name,group.amount,{partial:group.partial});
    head.className = 'group';
    const expand = create('button',group.name,'expander');
    expand.type = 'button';
    const children = group.cards.map(card => {
      const row = tableRow(card.name,card.amount,{partial:card.partial});
      row.firstChild.replaceChildren(inlineItems(card.name,card.items));
      return row;
    });
    for (const item of group.own) {
      const row = tableRow(item.name,item.amount,{partial:item.amount===null});
      row.firstChild.append(create('small',' '+dateLabel(item.date),'date'));
      children.push(row);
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
    setExpanded(group.cards.length > 0);
    expand.addEventListener('click',()=>setExpanded(expand.getAttribute('aria-expanded')==='false'));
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
    return row;
  }));
}
function render() {
  const month=model.month;
  const data=model[mode];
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
  byId('error').hidden=true;
  try {
    const query=new URLSearchParams();
    if(month)query.set('month',month);
    const response=await fetch('../../api/household-budget/monthly-table?'+query,{cache:'no-store'});
    if(response.status===401||response.status===403)throw Error('家計簿へ戻り、本人のアカウントでログインしてください。');
    if(!response.ok)throw Error('月別家計表を読み込めませんでした。時間をおいて開き直してください。');
    model=await response.json();
    render();
  }catch(error){
    byId('error').textContent=error.message;
    byId('error').hidden=false;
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
loadMonth();
