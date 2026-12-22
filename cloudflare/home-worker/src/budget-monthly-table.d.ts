import type {BudgetState} from './budget-core.js';

type Amount = number | null;
type Detail = {name:string; date:string; amount:Amount; accountId?:string; cardId?:string; incomeKind?:string; action?:{type:string;id:string;virtual?:boolean;cardId?:string;month?:string}};
type IncomeGroup = {id:string; name:string; amount:Amount; items:Detail[]};
type CardGroup = {id:string; name:string; amount:Amount; partial:boolean; items:Detail[]};
type ExpenseGroup = {id:string; name:string; amount:Amount; partial:boolean; own:Detail[]; cards:CardGroup[]};
type Balance = {id?:string;name:string; amount:Amount; date?:string|null; partial?:boolean};
type MonthlyView = {
 income:IncomeGroup[];
 expenses:ExpenseGroup[];
 balances:Balance[];
 totals:{income:Amount; expense:Amount; balance:Amount; partial?:boolean};
};
export function monthlyTable(state:BudgetState,today:string,month:string):{
 month:string; min:string; max:string; actual:MonthlyView; planned:MonthlyView;
};
