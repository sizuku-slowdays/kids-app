import {applyBudgetCommand, yenAmount} from '../../src/budget-core.js';
import {expenseFixture} from './fixture.js';

const $ = id => document.getElementById(id);
const form = $('expense');
const amountInput = $('amount');
const dateInput = $('date');
const category = $('category');
const middle = $('middle');
const advance = $('advance');
const party = $('party');
const newParty = $('new-party');
const split = $('split');
const saveButton = $('save');
const today = () => new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Tokyo'}).format(new Date());
let state = expenseFixture(today());
const savedIds = [];
let submitting = false;
const newPartyOption = '__new_party__';

// A display preference only. Unlisted or newly added payment IDs remain selectable in その他.
const paymentOrder = {main: ['pink', 'cash'], secondary: ['visa']};
const sources = [...state.cards, ...state.accounts.filter(account => !account.hidden && !account.archived)];
const sourceById = new Map(sources.map(source => [source.id, source]));
let payment = state.preferences.payments?.expense || 'pink';
if (!sourceById.has(payment)) payment = sources[0]?.id;
const categoryLabels = new Map([
  ['医療・健康', '医療'],
  ['通信・サブスク', '通信'],
]);
const categoryNames = Object.keys(state.categories.tree).filter(name => !state.categories.hidden.includes(name));
const categoryName = key => categoryLabels.get(key) || key;
const categoryOptions = categoryNames.map(key => [key, categoryName(key)]);
const quickCategories = ['食費', '日用品', '外食', '医療・健康'];

function setOptions(select, options) {
  select.replaceChildren(...options.map(([value, label]) => new Option(label, value)));
}

function choice(label, onClick, icon) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'choice';
  if (icon) {
    const marker = document.createElement('span');
    marker.className = 'payment-icon';
    marker.setAttribute('aria-hidden', 'true');
    marker.textContent = icon;
    button.append(marker);
  }
  button.append(document.createTextNode(label));
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', onClick);
  return button;
}

const paymentButtons = new Map();
for (const source of sources) {
  const isMain = paymentOrder.main.includes(source.id);
  const isSecondary = paymentOrder.secondary.includes(source.id);
  const placement = isMain ? 'main-payments' : isSecondary ? 'secondary-payment' : 'other-payments';
  const button = choice(source.name, () => {
    payment = source.id;
    syncPayment();
    if (placement === 'other-payments') {
      $('other-payment').open = false;
      $('other-label').focus({preventScroll: true});
    }
  }, isMain ? source.id === 'cash' ? '¥' : '▰' : '');
  paymentButtons.set(source.id, button);
  $(placement).append(button);
}
function syncPayment() {
  for (const [id, button] of paymentButtons) button.setAttribute('aria-pressed', String(id === payment));
  const isOther = ![...paymentOrder.main, ...paymentOrder.secondary].includes(payment);
  $('other-label').textContent = isOther ? 'その他：' + sourceById.get(payment).name : 'その他の支払元';
}
syncPayment();

const categoryButtons = new Map();
for (const key of quickCategories.filter(key => categoryNames.includes(key))) {
  const button = choice(categoryName(key), () => {
    category.value = category.value === key ? '' : key;
    syncCategory();
  });
  $('category-quick').append(button);
  categoryButtons.set(key, button);
}
setOptions(category, [['', '未選択・カテゴリを選ぶ'], ...categoryOptions]);
setOptions($('person'), [['', '指定なし'], ...state.people.map(name => [name, name])]);
function syncCategory() {
  for (const [key, button] of categoryButtons) button.setAttribute('aria-pressed', String(category.value === key));
  const middles = Object.keys(state.categories.tree[category.value] || {});
  setOptions(middle, [['', '指定なし'], ...middles.map(name => [name, name])]);
  $('middle-field').hidden = !middles.length;
}
category.addEventListener('change', syncCategory);
syncCategory();

function populateParties() {
  const counts = new Map();
  for (const entry of state.entries.slice().reverse()) {
    if (entry.type === 'advance' && !entry.void && entry.counterparty) {
      const name = entry.counterparty;
      counts.set(name, (counts.get(name) || 0) + 1);
    }
  }
  const names = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
  setOptions(party, [['', '立替相手を選ぶ'], ...names.map(name => ['name:' + name, name]), [newPartyOption, '＋ 新しい相手']]);
}
function syncAdvance() {
  const editingNew = advance.checked && party.value === newPartyOption;
  $('party-field').hidden = !advance.checked;
  party.required = advance.checked;
  party.disabled = !advance.checked;
  $('new-party-field').hidden = !editingNew;
  newParty.required = editingNew;
  newParty.disabled = !editingNew;
}
advance.addEventListener('change', syncAdvance);
party.addEventListener('change', () => {
  syncAdvance();
  if (!newParty.disabled) newParty.focus();
});
populateParties();
syncAdvance();

function readAmount(input, required = true) {
  const value = input.value.trim().normalize('NFKC').replaceAll(',', '');
  if (!/^\d+$/.test(value)) {
    if (!required) return 0;
    throw Error('金額を1円以上の整数で入力してください。');
  }
  const parsed = Number(value);
  if (!required && (!Number.isSafeInteger(parsed) || parsed > 1_000_000_000_000)) return 0;
  const n = yenAmount(parsed);
  if (required && n < 1) throw Error('金額を1円以上で入力してください。');
  return n;
}

const splitRows = [];
const formatYen = value => value.toLocaleString('ja-JP') + '円';
function updateSplitTotal() {
  const total = splitRows.reduce((sum, row) => sum + readAmount(row.amount, false), 0);
  $('split-total').textContent = '内訳合計 ' + formatYen(total);
}
function addSplit(initialAmount = '', initialCategory = '') {
  const row = document.createElement('div');
  row.className = 'split-row';
  const amount = document.createElement('input');
  amount.type = 'text';
  amount.inputMode = 'numeric';
  amount.maxLength = 18;
  amount.value = initialAmount;
  amount.setAttribute('aria-label', '内訳の金額');
  amount.placeholder = '金額';
  amount.addEventListener('input', updateSplitTotal);
  const partCategory = document.createElement('select');
  partCategory.setAttribute('aria-label', '内訳のカテゴリ');
  setOptions(partCategory, [['', 'カテゴリ未選択'], ...categoryOptions]);
  partCategory.value = initialCategory;
  const item = {amount, category: partCategory};
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'quiet';
  remove.textContent = '削除';
  remove.setAttribute('aria-label', 'この内訳を削除');
  remove.addEventListener('click', () => {
    splitRows.splice(splitRows.indexOf(item), 1);
    row.remove();
    updateSplitTotal();
    $('add-split').focus({preventScroll: true});
  });
  splitRows.push(item);
  row.append(amount, partCategory, remove);
  $('split-rows').append(row);
  updateSplitTotal();
  return amount;
}
$('add-split').addEventListener('click', () => addSplit().focus());
split.addEventListener('change', () => {
  $('split-field').hidden = !split.checked;
  if (split.checked && !splitRows.length) {
    addSplit(amountInput.value, category.value);
    addSplit();
  }
});

function showSaved() {
  $('saved-count').textContent = savedIds.length + '件';
  $('empty').hidden = savedIds.length > 0;
  const items = savedIds.slice().reverse().map(id => {
    const entry = state.entries.find(record => record.id === id);
    const row = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = entry.purchase || entry.merchant || (entry.type === 'advance' ? '立替払い' : entry.splits.map(part => categoryName(part.category)).join('・'));
    const value = document.createElement('span');
    value.textContent = formatYen(entry.amount);
    const meta = document.createElement('small');
    meta.textContent = [entry.date.replaceAll('-', '/'), sourceById.get(entry.payment).name,
      entry.type === 'advance' ? '立替相手：' + entry.counterparty : '支出'].join(' ・ ');
    row.append(title, value, meta);
    return row;
  });
  $('saved-list').replaceChildren(...items);
}
function resetFields() {
  form.reset();
  dateInput.value = dateInput.max = today();
  for (const id of ['other-payment', 'extra']) $(id).open = false;
  $('split-field').hidden = true;
  $('split-rows').replaceChildren();
  splitRows.length = 0;
  syncPayment();
  syncCategory();
  populateParties();
  syncAdvance();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (submitting) return;
  submitting = true;
  saveButton.disabled = true;
  $('error').hidden = true;
  try {
    const amount = readAmount(amountInput);
    const entryId = crypto.randomUUID();
    const isAdvance = advance.checked;
    const counterparty = !isAdvance ? '' : party.value === newPartyOption ? newParty.value.trim() : party.value.slice(5);
    if (isAdvance && !counterparty) {
      (party.value === newPartyOption ? newParty : party).focus();
      throw Error('立替相手を指定してください。');
    }
    const person = $('person').value;
    const splits = split.checked ? splitRows.map(row => ({
      amount: readAmount(row.amount), category: row.category.value, person,
    })) : [{amount, category: category.value, middle: middle.value, person}];
    const merchant = $('merchant').value.trim();
    const data = {
      id: entryId, type: isAdvance ? 'advance' : 'expense', amount,
      date: dateInput.value, payment, bankEntry: sourceById.get(payment)?.kind === 'bank',
      splits, merchant, purchase: $('purchase').value.trim(), memo: $('memo').value.trim() || merchant,
      counterparty,
    };
    // The existing ledger receives a normal entry.add, against page-local synthetic state.
    state = applyBudgetCommand(state, {type: 'entry.add', data}, {today: today(), eventId: entryId});
    savedIds.push(entryId);
    showSaved();
    resetFields();
    $('status').textContent = formatYen(amount) + 'を試し保存しました。';
    amountInput.focus({preventScroll: true});
    if (amountInput.getBoundingClientRect().top < 0) amountInput.scrollIntoView({block: 'center'});
  } catch (error) {
    $('error').textContent = error.message;
    $('error').hidden = false;
  } finally {
    submitting = false;
    saveButton.disabled = false;
  }
});

amountInput.addEventListener('input', () => {
  $('status').textContent = '';
});
dateInput.value = dateInput.max = today();
