import {accountBalance, budgetSummary, monthDate} from './budget-core.js';
import {incomeKind} from './budget-card-budget.js';
import {budgetTransactions, monthlyTransactions} from '../public/apps/household-budget/transactions.js';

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
  month = summary.accountMonth.selected;
  const accounts = new Map(summary.accounts.map(account => [account.id, account]));
  const cards = new Map(summary.cards.map(card => [card.id, card]));
  const rows = budgetTransactions(state, summary);
  const {breakdown, totals} = monthlyTransactions(rows.filter(row => row.date <= today), month, today);
  const linkedIncome = new Map((state.cashPlans || []).filter(plan => plan.status === 'confirmed')
    .map(plan => [plan.postingId, plan.budgetKey]));
  const actualIncome = breakdown.income.map(({row, value}) => ({
    name: row.name, date: row.date, amount: value, accountId: row.payments[0],
    action:row.action, incomeKind: linkedIncome.get(row.entryId) || incomeKind({...row, splits: row.parts}),
  }));
  const actualExpenses = breakdown.expense.map(({row, value}) => {
    const source = row.payments[0];
    return {name: row.name, date: row.date, amount: value, action:row.action,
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
    return {id:account.id,name: account.name, amount, date};
  });
  const plannedBalances = balances.map(view => ({
    name: accounts.get(view.id).name, amount: month < current ? null : view.monthEnd,
    partial: view.incomplete || view.unknownPayment,
  }));

  // Registered plans keep their planned date, amount and account after posting.
  const plannedIncome = [], plannedExpenses = [];
  const savedPlans = new Map();
  for (const plan of state.cashPlans || []) {
    if (plan.kind === 'income') savedPlans.set('income:'+plan.id,{...plan,kind:'income'});
  }
  for (const plan of state.plans) {
    savedPlans.set('plan:'+plan.id,{...plan,kind:'plan',from:plan.payment,date:plan.dueDate});
  }
  const forecast = new Map();
  for (const row of [...summary.funds.rows, ...summary.funds.overdueIncome,
    ...summary.accountMonth.accounts.flatMap(view => view.items)]) {
    if (!['income','plan','bill'].includes(row.kind)) continue;
    const id=row.kind+':'+row.id;
    // For generated future months, take the same rows as the existing forecast.
    if (!savedPlans.has(id)) forecast.set(id,{...row,date:row.originalDate||row.date});
  }
  for (const [id,row] of savedPlans) {
    if (['planned','confirmed'].includes(row.status)) forecast.set(id,row);
  }
  const savedBills = new Map(state.bills.map(bill => [bill.id,bill]));
  for (const bill of savedBills.values()) {
    const id='bill:'+bill.id;
    if (!['planned','confirmed'].includes(bill.status)) {
      forecast.delete(id);
      continue;
    }
    forecast.set(id,{...bill,kind:'bill',date:bill.dueDate});
  }
  for (const row of forecast.values()) {
    if (!row.date.startsWith(month)) continue;
    if (row.kind === 'income') {
      const saved=savedPlans.get('income:'+row.id);
      plannedIncome.push({name:row.name,date:row.date,amount:row.amount,accountId:row.to,
        incomeKind:saved?.budgetKey||incomeKind(saved||row),
        action:saved&&{type:'cashPlan',id:saved.id}});
    } else if(row.kind === 'plan') {
      // Card fixed costs are dependencies of the bill, not a second bank payment.
      if (cards.has(row.from)) continue;
      plannedExpenses.push({name:row.name,date:row.date,amount:row.amount,accountId:row.from,action:{type:'plan',id:row.id,virtual:!savedPlans.has('plan:'+row.id)}});
    } else {
      const bill=savedBills.get(row.id);
      const card=cards.get(bill?.cardId)||[...cards.values()].find(card=>row.id.startsWith('bill:'+card.id+':'));
      const recorded=bill?.appEstimate?.amount??bill?.amountHistory?.at(-1)?.amount;
      // A settled amount without a prior forecast/statement cannot be recovered as a budget amount.
      const amount=recorded??null;
      plannedExpenses.push({name:'カード引落',date:row.date,amount,accountId:card?.accountId??row.from,cardId:card?.id,action:card&&{type:'bill',id:row.id,cardId:card.id,month:bill?.month||row.id.slice(-7)}});
    }
  }
  const hasHistory = actualIncome.length > 0 || actualExpenses.length > 0;
  const missing = month > current || (!hasHistory && (!state.startDate || state.startDate > balanceDate));
  const expense = subtotal(plannedExpenses);
  return {month,min:summary.accountMonth.min,max:summary.accountMonth.max,
    actual: {income: incomeGroups(actualIncome), expenses: expenseGroups(actualExpenses, accounts, cards), balances: actualBalances,
      totals: {income: missing ? null : totals.income, expense: missing ? null : totals.expense,
        balance: missing ? null : totals.income-totals.expense}},
    planned: {income: incomeGroups(plannedIncome), expenses: expenseGroups(plannedExpenses, accounts, cards), balances: plannedBalances,
      totals: {income: plannedIncome.length ? sumKnown(plannedIncome) : null,expense:expense.amount,
        partial:expense.partial,balance:expense.partial||!plannedIncome.length||!plannedExpenses.length
          ? null : sumKnown(plannedIncome)-sumKnown(plannedExpenses)}},
  };
}
