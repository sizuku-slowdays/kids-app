export function ordinaryEntryImpact(entry:{type:string;amount:number;savingsKind?:string}):{income:number;expense:number};
export function confirmedBillExpense(bill:{status:string;adjustment?:{kind:string;amount:number}|null}):number;
export function advanceReferenceLookup<T extends {id:string;type:string;legacyIds?:string[]}>(entries:T[]):(id:string)=>T|null|undefined;
