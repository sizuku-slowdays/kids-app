export function ordinaryEntryImpact(entry:{type:string;amount:number;savingsKind?:string}):{income:number;expense:number};
export function confirmedBillExpense(bill:{status:string;adjustment?:{kind:string;amount:number}|null}):number;
export function advanceReferenceLookup<T extends {id:string;type:string;legacyIds?:string[]}>(entries:T[]):(id:string)=>T|null|undefined;
export function activeAdvanceSettlements<T extends {cancellation?:unknown}>(state:{advanceSettlements?:T[]}):T[];
export function advanceSettlementPostingMatches(state:{journal:any[]},settlement:{id:string;date:string;accountId?:string|null;items:{received:number}[]}):boolean;
