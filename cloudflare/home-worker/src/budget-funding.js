import {shiftBillingMonth} from './budget-forecast.js';

const amountOf = rows => rows.reduce((total, row) => total + row.amount, 0);

function plannedState(row) {
 if (row.unknown || row.review || row.overdue) return 'review';
 if (row.uncertain || row.virtual || row.kind === 'income' || row.kind === 'transfer') return 'estimate';
 return 'scheduled';
}

function confirmedReserves(state, savings, month) {
 const budget = state.fundReserves?.[month];
 const savingsNames = new Set([...savings.goals.map(goal => goal.name), ...savings.legacy.map(goal => goal.purpose)]);
 const overlaps = budget?.goals?.filter(goal => savingsNames.has(goal.name)) || [];
 const budgetAmount = budget ? budget.living + (budget.carry || 0) +
  amountOf((budget.goals || []).filter(goal => !savingsNames.has(goal.name))) : 0;
 return {budgetAmount, overlaps, missing: !budget};
}

function collectReviews(state, accounts, cards, funds, savings, selected, reserve) {
 const known = new Set(accounts.filter(a => a.balance !== null).map(a => a.id));
 const issues = new Map();
 const include = (item, date = item.originalDate||item.date) => !date || date.slice(0, 7) <= selected;
 const add = (kind, id, name, message, accountId) => issues.set(kind + ':' + id + ':' + message, {kind,id,name,message,accountId});
 for (const a of accounts.filter(a => a.balance === null)) add('account',a.id,a.name,'開始残高が未設定',a.id);
 for (const card of cards) {
  if (!card.accountId || !card.paymentDay || !card.closingDay) add('card',card.id,card.name,'引落口座・締め日・支払日を確認');
  else if (!known.has(card.accountId)) add('card',card.id,card.name,'引落口座の開始残高が未設定',card.accountId);
  const unallocated = (card.opening || 0) - card.bills.filter(b => b.status !== 'cancelled').reduce((n,b) => n + (b.openingAllocation || 0), 0);
  if (unallocated > 0) add('card',card.id,card.name,'開始時未払金の請求月が未割当',card.accountId);
  if (state.entries.some(e => !e.void && e.payment === card.id && e.csvBilling?.status === 'pending' &&
   (!e.csvBilling.earliestMonth || e.csvBilling.earliestMonth <= selected))) add('card',card.id,card.name,'請求月が未確定のカード利用あり',card.accountId);
 }
 for (const item of funds.rows.filter(row => include(row))) {
  if (item.kind === 'bill' && (item.unknown || item.uncertain || item.review)) {
   add('bill',item.id,item.name,item.unknown?'請求額が未確認':item.review?'請求と明細の照合を確認':'請求額は暫定',item.from);
  }
  if (item.overdue) add(item.kind,item.id,item.name,'予定日を過ぎています。実績または予定日を確認',item.from || item.to);
  if ([item.from,item.to].some(id => id && !known.has(id))) add(item.kind,item.id,item.name,'対象口座の開始残高が未設定',item.from || item.to);
 }
 for (const rule of state.incomeOutlook?.rules || []) {
  if (!rule.enabled || (state.incomeRules || []).some(item=>item.budgetKey===rule.id)) continue;
  if (rule.frequency==='even' && Number(selected.slice(5))%2 || rule.frequency==='odd' && Number(selected.slice(5))%2===0) continue;
  const configured=rule.day && known.has(rule.accountId) && rule.amount!=null;
  if (!configured) add('incomeSettings',rule.id,rule.name,'入金日・金額・入金先を確認',rule.accountId);
 }
 for (const row of funds.duplicatePostedIncome.filter(p => include(p))) add('entries',row.accountId,'登録済みの入金','同日・同額の入金実績を照合',row.accountId);
 for (const plan of funds.overdueIncome.filter(p => include(p))) add('income',plan.id,plan.name,'予定日を過ぎた未確定入金',plan.to);
 for (const plan of funds.untrackedTransfers.filter(p => include(p))) add('transfer',plan.id,plan.name,'振替元または振替先の開始残高が未設定',plan.from);
 const conflicting = new Set(funds.benefitConflicts.flatMap(item => item.ids));
 for (const plan of (state.cashPlans || []).filter(p => include(p) && conflicting.has(p.id))) add('income',plan.id,plan.name,'手当の入金予定・実績が重複する可能性',plan.to);
 for (const plan of [...funds.duplicateIncome,...funds.duplicateTransfers].filter(p => include(p))) add(plan.kind,plan.id,plan.name,'既存の予定・実績と照合が必要',plan.to);
 for (const row of funds.paymentDuplicates.fixed.filter(p => include(p))) add('plan',row.id,row.name,'手入力済みの支出との照合が必要',row.from);
 for (const duplicate of funds.paymentDuplicates.csv.filter(p => include(p))) add('card',duplicate.accountId,duplicate.accountId,'CSV・手入力明細の照合が必要');
 if (funds.unprojected) add('plan','unprojected','固定費・カード','引落元や請求月が未割当の支払あり');
 if (reserve.missing) add('reserve',selected,'生活費・繰越確保額','確保額が未設定');
 for (const goal of reserve.overlaps) add('savings',goal.name,goal.name,'目的別積立と生活費・確保額の重複を確認');
 if (savings.unassigned > 0) add('savings','unassigned','目的別積立','確保元の口座が未設定');
 for (const plan of savings.plans.filter(p => include(p) && !known.has(p.accountId))) add('savings',plan.goalId,plan.name,'積立予定の確保元を確認',plan.accountId);
 return [...issues.values()];
}

// Forecast book balances and protected balances in parallel. Internal transfers are two account
// movements, but cancel out for the household. Earlier projected income is available only after its date.
export function fundingView(state, accounts, cards, funds, savings, monthAccounts, today, selected, through, options = {}) {
 const current = today.slice(0, 7);
 const historical = selected < current;
 const adjusted = accounts.filter(a => a.balance !== null);
 const known = new Set(adjusted.map(a => a.id));
 const days = new Map([[today, []]]);
 const schedule = funds.rows.filter(row => row.date.slice(0,7) <= through);
 const duplicatePayments = new Set(funds.paymentDuplicates.fixed.map(row => row.id));
 for (const row of schedule) {
  if (!days.has(row.date)) days.set(row.date, []);
  days.get(row.date).push(row.kind === 'plan' && duplicatePayments.has(row.id) ? {...row,review:true} : row);
 }
 const savingsPlans = savings.plans.filter(p => p.period <= through);
 for (const plan of savingsPlans.filter(p => known.has(p.accountId))) {
  const date = plan.date < today ? today : plan.date;
  if (!days.has(date)) days.set(date, []);
  days.get(date).push({kind:'saving',date,id:plan.goalId,from:plan.accountId,name:plan.name,amount:plan.amount});
 }
 const reserve = confirmedReserves(state,savings,selected);
 const currentReserve = confirmedReserves(state,savings,current);
 const nextReserve = confirmedReserves(state,savings,shiftBillingMonth(current,1));
 const futureLiving = selected > current ? reserve.budgetAmount : nextReserve.budgetAmount;
 const householdReserve = Math.max(currentReserve.budgetAmount,futureLiving) + savings.unassigned +
  amountOf(savingsPlans.filter(p => !known.has(p.accountId)));
 const reviews = historical ? [] : collectReviews(state,accounts,cards,funds,savings,selected,reserve);
 if (!historical && selected > current && currentReserve.missing) {
  reviews.push({kind:'reserve',id:current,name:'当月の生活費・繰越確保額',message:'前月からの持ち越しの計算に必要'});
 }
 const dated = [...days].sort(([a],[b]) => a.localeCompare(b));
 const projections = new Map(adjusted.map(account => [account.id,{account,days:[],balance:account.balance,
  reserved:savings.holdings[account.id] || 0,required:0,sent:0}]));
 let householdBalance = adjusted.reduce((n,a) => n + a.balance,0);
 let savingsReserve = adjusted.reduce((n,a) => n+(savings.holdings[a.id]||0),0);
 let householdShortfall = 0;
 let householdRoom = Infinity, householdRoomWithIncome = Infinity, expectedIncome = 0;
 const protectedMonths = options.monthlyReserves || [];
 const savingsNames = new Set([...savings.goals.map(goal=>goal.name),...savings.legacy.map(goal=>goal.purpose)]);
 const goals = new Map();
 for(const month of protectedMonths)for(const goal of month.goals){
  if(!savingsNames.has(goal.name))goals.set(goal.name,Math.max(goals.get(goal.name)||0,goal.amount));
 }
 const reserveBudget=protectedMonths.reduce((total,month)=>total+(month.living||0),0)+
  Math.max(0,...protectedMonths.map(month=>month.carry||0))+[...goals.values()].reduce((a,b)=>a+b,0);
 const householdByDate = new Map();
 for (const [date, moves] of dated) {
  const visibleMonth = date.slice(0,7) <= selected;
  const externalDebits = moves.filter(row => (row.kind==='bill'||row.kind==='plan') && known.has(row.from));
  const externalCredits = moves.filter(row => row.kind==='income' && known.has(row.to));
  savingsReserve += amountOf(moves.filter(row => row.kind==='saving'));
  const householdBeforeCredit = householdBalance - amountOf(externalDebits);
  const budgetReserve=confirmedReserves(state,savings,date.slice(0,7)).budgetAmount;
  if (visibleMonth) householdShortfall = Math.max(householdShortfall,
   savingsReserve + savings.unassigned + budgetReserve +
   amountOf(savingsPlans.filter(p=>!known.has(p.accountId)&&p.date<=date)) - householdBeforeCredit);
  householdByDate.set(date,householdBeforeCredit - savingsReserve - householdReserve);
  const room = householdBeforeCredit - savingsReserve - savings.unassigned - reserveBudget -
   amountOf(savingsPlans.filter(p=>!known.has(p.accountId)&&p.date<=date));
  householdRoom=Math.min(householdRoom,room);
  householdRoomWithIncome=Math.min(householdRoomWithIncome,room+expectedIncome);
  expectedIncome+=amountOf(externalCredits);
  householdBalance = householdBeforeCredit + (options.prefunded?0:amountOf(externalCredits));
  for (const [id, projection] of projections) {
   const related = moves.filter(row => row.from===id || row.to===id);
   const outgoing = related.filter(row => row.from===id && row.kind!=='saving');
   const incoming = related.filter(row => row.to===id);
   projection.reserved += amountOf(related.filter(row => row.kind==='saving'));
   const start = projection.balance;
   const beforeIncome = start - amountOf(outgoing);
   projection.balance = beforeIncome + (options.prefunded?0:amountOf(incoming));
   projection.days.push({date,start,beforeIncome,balance:projection.balance,reserved:projection.reserved,
    room:beforeIncome-projection.reserved,outgoing,incoming,related});
  }
 }
 // Protect every future low point through the look-ahead period before suggesting a donor.
 for (const projection of projections.values()) {
  let floor = Infinity;
  for (const day of projection.days.toReversed()) {
   floor = Math.min(floor,day.room);
   day.floor = floor;
  }
 }
 const deadlines = [];
 for (const [index,[date]] of dated.entries()) {
  if (date.slice(0,7)>selected) break;
  for (const [id, projection] of projections) {
   const day = projection.days[index];
   const shortage = Math.max(0,-day.room);
   const additional = Math.max(0,shortage-projection.required);
   if (!additional) continue;
   projection.required = shortage;
   const previousDate = new Date(Date.parse(date)-86400000).toISOString().slice(0,10);
   const moveDate = previousDate < today ? today : previousDate;
   const preparation = {id,date,moveDate,additional,total:shortage,start:day.start,reserved:day.reserved,
    beforeIncome:day.beforeIncome,outgoing:day.outgoing,incoming:day.incoming,
    related:day.related,donors:[],provisional:reviews.length>0 || day.related.some(row=>plannedState(row)!=='scheduled')};
   let remaining = additional;
   // Leave household-wide reserves intact in the positive balances. Debits on this date precede credits.
   const donors = [...projections.entries()].filter(([other,source]) => other!==id && !source.account.hidden);
   const free = ([,source]) => {
    const moveDay = source.days.findLast(item => item.date <= moveDate);
    const moveRoom = moveDay.date===moveDate ? moveDay.room : moveDay.balance-moveDay.reserved;
    return Math.max(0,Math.min(moveRoom,source.days[index].floor)-source.sent);
   };
   const positive = donors.reduce((n,source) => n+free(source),0);
   let transferable = Math.max(0, Math.min(positive-householdReserve, Math.max(0,householdByDate.get(date))+remaining));
   for (const donor of donors.sort((a,b)=>free(b)-free(a))) {
    const [from,source] = donor;
    const amount = Math.min(remaining,transferable,free(donor));
    if (!amount) continue;
    source.sent += amount;
    transferable -= amount;remaining -= amount;
    preparation.donors.push({from,amount});
   }
   preparation.uncovered = remaining;
   deadlines.push(preparation);
  }
 }
 const balances = monthAccounts.map(view => {
  const projection = projections.get(view.id);
  const span = (projection?.days || []).filter(day => day.date.slice(0,7)===selected);
  const closing = view.monthEnd;
  const nextDebit = span.find(day => day.outgoing.some(row=>row.kind==='plan'||row.kind==='bill'));
  const nextItems=nextDebit?.outgoing.filter(row=>row.kind==='plan'||row.kind==='bill')||[];
  return {...view,carry:closing,nextDebit:historical||!nextDebit?null:{date:nextDebit.date,
   cost:amountOf(nextItems),unknown:nextItems.some(row=>row.unknown),items:nextItems},
   firstShortage:historical?null:deadlines.find(item=>item.id===view.id&&item.date.slice(0,7)===selected)?.date||null,
   futureDays:historical?[]:(projection?.days||[]).map(({date,start,beforeIncome,balance,reserved})=>({date,start,beforeIncome,balance,reserved})),
   transactions:view.transactions.map(row=>({...row,fundingState:row.status==='posted'?'posted':plannedState(duplicatePayments.has(row.id)?{...row,review:true}:row)})),
  };
 });
 const monthEnd = balances.some(a=>a.monthEnd!==null) ? balances.reduce((n,a)=>n+(a.monthEnd??0),0) : null;
 const selectedDeadlines=historical?[]:deadlines.filter(row=>row.date.slice(0,7)===selected);
 const provisional=reviews.length>0||schedule.some(row=>row.date.slice(0,7)<=selected&&plannedState(row)!=='scheduled');
 const plannedSavings=amountOf(savingsPlans.filter(p=>p.period<=selected));
 const reservedAtClosing=reserve.budgetAmount+savings.reserved+plannedSavings;
 const registeredFree=historical||monthEnd===null?null:Math.max(0,monthEnd-reservedAtClosing);
 return {historical,selected,through,accounts:balances,deadlines:selectedDeadlines,
  prior:historical?[]:deadlines.filter(row=>row.date.slice(0,7)<selected),
  ...(options.prefunded&&{householdRoom,householdRoomWithIncome,reserveBudget}),
  monthEnd,householdShortfall:historical||!known.size?null:householdShortfall,
  transferable:selectedDeadlines.reduce((n,item)=>n+amountOf(item.donors),0),
  unassignedReserve:householdReserve,plannedSavings,registeredFree,free:provisional?null:registeredFree,provisional,reviews};
}
