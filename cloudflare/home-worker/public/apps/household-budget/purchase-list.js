// Shared pure helpers: purchase intentions never create ledger entries or payment schedules.
const key=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[\s・、。／/()-]/g,'');
const sameName=(a,b)=>{const x=key(a),y=key(b);return !!x&&!!y&&(x===y||(Math.min(x.length,y.length)>=3&&(x.includes(y)||y.includes(x))));};
export function purchaseReferences(state){
 return [
  ...state.entries.filter(e=>!e.void&&e.type==='expense').map(e=>({kind:'entry',id:e.id,name:e.purchase||e.memo||e.merchant||'支出',names:[e.purchase,e.memo,e.merchant],amount:e.amount,payment:e.payment,date:e.date,reflected:!!(e.ledgerIncluded||e.balanceIncludedExternally)})),
  ...(state.cardPurchasePlans||[]).filter(p=>p.status==='planned').map(p=>({kind:'cardPlan',id:p.id,name:p.name,amount:p.amount,payment:p.cardId,date:p.useDate,month:p.month})),
  ...state.plans.filter(p=>p.status==='planned').map(p=>({kind:'plan',id:p.id,name:p.name,amount:p.amount,payment:p.payment,date:p.nominalDate||p.dueDate})),
 ];
}
export function purchaseCandidates(state,item){
 const matches=r=>(!item.date||!r.date||r.date.slice(0,7)===item.date.slice(0,7))&&
  ((r.names||[r.name]).some(n=>sameName(n,item.name))||(item.amount!=null&&r.amount===item.amount&&(!item.payment||r.payment===item.payment)));
 return [
  ...(state.purchaseList||[]).filter(p=>p.id!==item.id&&p.status!=='cancelled'&&matches(p)).map(p=>({...p,kind:'list'})),
  ...purchaseReferences(state).filter(matches),
 ];
}
export function purchaseOverview(state,asOf,cardBudget,funds,cardDue){
 const current=asOf.slice(0,7),rows=[],issues=[];
 let unbought=0,unknown=0,cashExtra=0,cardExtra=0,cashBlock=false,cardBlock=false;
 for(const item of state.purchaseList||[]){
  if(item.status==='cancelled')continue;
  const card=state.cards.find(c=>c.id===item.payment);
  const month=card&&item.date?cardDue(card,item.date<asOf?asOf:item.date,state.holidays)?.slice(0,7):null;
  const relevantCash=!item.date||item.date.slice(0,7)<=current;
  const relevantCard=!item.date||(card?(!month||month<=cardBudget.month):item.date.slice(0,7)<=cardBudget.month);
  const candidates=purchaseCandidates(state,item);
  const source=item.link&&purchaseReferences(state).find(r=>r.kind===item.link.kind&&r.id===item.link.id);
  // Linked actuals are reflected through the existing ledger; invalid/moved links need review.
  const valid=source&&source.payment===item.link.payment&&source.amount===item.link.amount&&source.date===item.link.date&&
   (!item.payment||item.payment===source.payment)&&
   (source.kind==='entry'?source.reflected:item.status==='planned'&&item.amount===source.amount&&item.date===source.date);
  let covered=false;
  if(valid&&source.kind==='entry')covered=true;
  if(valid&&source.kind==='plan'&&!card)covered=funds.rows.some(r=>r.kind==='plan'&&r.id===source.id);
  // Card plans may be inside an app estimate, or their inclusion may be unresolved.
  // Only treat them as covered when the corresponding forecast is present; never add them again.
  if(valid&&card&&source.kind!=='entry'){
   covered=funds.rows.some(r=>r.kind==='bill'&&state.bills.some(b=>b.id===r.id&&b.cardId===card.id&&b.actual===null)&&r.date.slice(0,7)===(source.month||month)&&!r.unknown&&!r.review);
  }
  if(item.status==='planned'){if(item.amount===null)unknown++;else unbought+=item.amount;}
  const duplicate=candidates.some(r=>!(item.link&&r.kind===item.link.kind&&r.id===item.link.id)&&!(item.reviewed||[]).includes(r.kind+':'+r.id));
  const needsReview=!covered&&(!!item.link||item.status==='purchased'||duplicate);
  if(needsReview)issues.push(item.id);
  const unresolved=needsReview||item.amount===null||!item.payment||!item.date;
  if(!covered){
   if(card?(month?month<=current:relevantCash):relevantCash){if(unresolved||card&&!month)cashBlock=true;else cashExtra+=item.amount;}
   // Unknown payment could be either cash or card. Cash purchases reduce next month's carry.
   if(relevantCard){if(unresolved||card&&!month)cardBlock=true;else cardExtra+=item.amount;}
  }
  rows.push({...item,covered,needsReview,billingMonth:month});
 }
 return {rows,unbought,unknown,cashExtra,cardExtra,issues,
  cashAfter:cashBlock||funds.currentAllowance===null?null:funds.currentAllowance-cashExtra,
  cardAfter:cardBlock||cardBudget.usable===null?null:cardBudget.usable-cardExtra,cashBlock,cardBlock};
}
