import {accountBalance, budgetSummary, monthDate} from '../../src/budget-core.js';
import {incomeKind} from '../../src/budget-card-budget.js';
import {budgetTransactions, monthlyTransactions} from '../../public/apps/household-budget/transactions.js';

const incomeLabels = {
  salary: '給与', child: '児童手当', support: '児童扶養手当', maintenance: '養育費', other: 'その他の収入',
};
const sumKnown = items => items.reduce((total, item) => total + (item.amount ?? 0), 0);

function incomeGroups(items) {
  const groups = Object.entries(incomeLabels).map(([id, name]) => ({id, name, items: []}));
  for (const item of items) {
    const kind = incomeLabels[item.incomeKind] ? item.incomeKind : 'other';
    groups.find(group => group.id === kind).items.push(item);
  }
  return groups.map(group => ({...group, amount: group.items.length ? sumKnown(group.items) : null}));
}

function expenseGroups(items, accounts, cards) {
  const byId = new Map();
  for (const item of items) {
    const card = cards.get(item.cardId);
    const account = item.accountId ?? card?.accountId;
    const groupId = account || (card ? 'card-unassigned' : 'unassigned');
    if (!byId.has(groupId)) {
      byId.set(groupId, {
        id: groupId, name: accounts.get(account)?.name || (card ? '引落口座未設定' : '支払元の記録なし'),
        cards: new Map(), own: [],
      });
    }
    const group = byId.get(groupId);
    if (!card) group.own.push(item);
    else {
      if (!group.cards.has(card.id)) group.cards.set(card.id, {id: card.id, name: card.name, items: []});
      group.cards.get(card.id).items.push(item);
    }
  }
  const order = [...accounts.keys()];
  return [...byId.values()].sort((a, b) =>
    (order.includes(a.id) ? order.indexOf(a.id) : order.length) -
    (order.includes(b.id) ? order.indexOf(b.id) : order.length))
    .map(group => {
      const cards = [...group.cards.values()].map(card => ({...card, ...subtotal(card.items)}));
      return {id: group.id, name: group.name, own: group.own, cards,
        ...subtotal([...group.own, ...cards.flatMap(card => card.items)])};
    });
}

function subtotal(items) {
  return {
    amount: items.some(item => item.amount !== null) ? sumKnown(items) : null,
    partial: items.some(item => item.amount === null),
  };
}

export function monthlyTable(state, today, month) {
  const current = today.slice(0, 7);
  const summary = budgetSummary(state, today, month, 'date', {accountMonth: month});
  const accounts = new Map(summary.accounts.map(account => [account.id, account]));
  const cards = new Map(summary.cards.map(card => [card.id, card]));
  const rows = budgetTransactions(state, summary);
  const {breakdown, totals} = monthlyTransactions(rows.filter(row => row.date <= today), month, today);
  const linkedIncome = new Map((state.cashPlans || []).filter(plan => plan.status === 'confirmed')
    .map(plan => [plan.postingId, plan.budgetKey]));
  const actualIncome = breakdown.income.map(({row, value}) => ({
    name: row.name, date: row.date, amount: value, accountId: row.payments[0],
    incomeKind: linkedIncome.get(row.entryId) || incomeKind({...row, splits: row.parts}),
  }));
  const actualExpenses = breakdown.expense.map(({row, value}) => {
    const source = row.payments[0];
    return {name: row.name, date: row.date, amount: value,
      ...(cards.has(source) ? {cardId: source} : {accountId: source})};
  });

  const balanceDate = month < current ? monthDate(month, 31) : today;
  const balances = summary.accountMonth.accounts.filter(view => !accounts.get(view.id).hidden);
  const actualBalances = balances.map(view => {
    const account = accounts.get(view.id);
    const amount = month > current ? null : accountBalance(state, view.id, balanceDate);
    const date = amount === null ? null : state.journal.reduce((last, posting) =>
      posting.scope === 'account' && posting.target === view.id && posting.date <= balanceDate && posting.date > last
        ? posting.date : last, account.openingDate);
    return {name: account.name, amount, date};
  });
  const plannedBalances = balances.map(view => ({
    name: accounts.get(view.id).name, amount: month < current ? null : view.monthEnd,
    partial: view.incomplete || view.unknownPayment,
  }));

  // The same projection can appear in both the overall forecast and an account row.
  const forecast = new Map();
  for (const row of [...summary.funds.rows, ...summary.funds.overdueIncome,
    ...balances.flatMap(view => view.items)]) {
    if (!['income', 'plan', 'bill'].includes(row.kind) || !(row.originalDate || row.date).startsWith(month)) continue;
    forecast.set(row.kind+':'+row.id, {...row, date: row.originalDate || row.date});
  }
  const plannedIncome = [], plannedExpenses = [];
  const incomePlans = new Map((state.cashPlans || []).map(plan => [plan.id, plan]));
  for (const row of forecast.values()) {
    if (row.kind === 'income') {
      const plan = incomePlans.get(row.id);
      plannedIncome.push({name: row.name,date: row.date,amount: row.amount,accountId: row.to,
        incomeKind: plan?.budgetKey || incomeKind(plan || row)});
    } else {
      const card = row.kind === 'bill' && [...cards.values()].find(card => row.id.startsWith('bill:'+card.id+':'));
      plannedExpenses.push({name:row.kind==='bill'?'カード引落予定':row.name,date:row.date,
        amount:row.unknown ? null : row.amount,accountId:row.from,cardId:card?.id});
    }
  }
  const hasHistory = actualIncome.length > 0 || actualExpenses.length > 0;
  const missing = month > current || (!hasHistory && (!state.startDate || state.startDate > balanceDate));
  const expense = subtotal(plannedExpenses);
  return {
    actual: {income: incomeGroups(actualIncome), expenses: expenseGroups(actualExpenses, accounts, cards), balances: actualBalances,
      totals: {income: missing ? null : totals.income, expense: missing ? null : totals.expense,
        balance: missing ? null : totals.income-totals.expense}},
    planned: {income: incomeGroups(plannedIncome), expenses: expenseGroups(plannedExpenses, accounts, cards), balances: plannedBalances,
      totals: {income: sumKnown(plannedIncome),expense:plannedExpenses.length ? expense.amount : 0,
        partial:expense.partial,balance:expense.partial ? null : sumKnown(plannedIncome)-sumKnown(plannedExpenses)}},
  };
}
