// The anchor month is part of the rule, so an edit in a later year cannot shift an alternating cycle.
export function recurringMonth(schedule, month) {
 if (!schedule) return true;
 if (month < schedule.start || schedule.end && month > schedule.end) return false;
 const index = value => Number(value.slice(0, 4)) * 12 + Number(value.slice(5));
 if (schedule.frequency === 'alternate') return (index(month) - index(schedule.start)) % 2 === 0;
 return schedule.frequency !== 'selected' || schedule.months.includes(Number(month.slice(5)));
}

export function recurringAmount(rule, month) {
 return (rule.rates || []).findLast(rate => rate.month <= month)?.amount ?? rule.amount;
}

export function incomeRuleMonth(rule, month) {
 return 'income:' + rule.id + ':' + month;
}

export function missingIncomeRules(state, month) {
 return (state.incomeRules || []).filter(rule => rule.enabled && recurringMonth(rule.schedule, month) &&
  !(state.cashPlans || []).some(plan => plan.id === incomeRuleMonth(rule, month) || plan.ruleId === rule.id && plan.month === month));
}
