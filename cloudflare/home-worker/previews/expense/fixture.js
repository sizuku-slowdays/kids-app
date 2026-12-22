import {applyBudgetCommand, newBudget} from '../../src/budget-core.js';

// These IDs and all transactions are for the preview only.
export function expenseFixture(today) {
  let state = newBudget();
  state.accounts = [
    {id: 'cash', name: '現金', kind: 'cash'},
    {id: 'sample-bank', name: '銀行口座（サンプル）', kind: 'bank'},
    {id: 'sample-paypay', name: 'PayPay', kind: 'cash'},
  ].map(account => ({...account, opening: null, openingDate: null}));
  state.people = ['本人', '家族'];
  state.categories = {
    tree: {
      '食費': {'食材': {}, 'おやつ': {}}, '日用品': {'消耗品': {}}, '外食': {},
      '子ども・教育': {'学校': {}, '習い事': {}}, '医療・健康': {'処方箋': {}, '通院': {}},
      '美容・衣服': {}, '交通・車': {}, '通信・サブスク': {}, '娯楽・趣味': {},
      'ペット': {}, '特別費': {}, 'その他': {},
    },
    hidden: [],
  };

  const command = (type, data, eventId) => {
    state = applyBudgetCommand(state, {type, data}, {today, eventId});
  };
  for (const [id, name] of [['pink', 'PINK6464'], ['visa', 'VISA6325']]) {
    state.cards.find(card => card.id === id).name = name;
    command('card.configure', {id, accountId: 'sample-bank', closingDay: 31, paymentDay: 27, monthOffset: 1}, 'fixture-' + id);
  }
  const startDate = String(Number(today.slice(0, 4)) - 1) + '-01-01';
  command('start', {
    confirm: true, startDate,
    accounts: state.accounts.map(account => ({id: account.id, amount: 20000})),
    cards: state.cards.map(card => ({id: card.id, amount: 0})),
  }, 'fixture-start');
  for (const [index, counterparty] of ['家族', '兄', '兄'].entries()) {
    const id = 'fixture-advance-' + index;
    command('entry.add', {id, type: 'advance', date: today, amount: 500, payment: 'pink', counterparty}, id);
  }
  return state;
}
