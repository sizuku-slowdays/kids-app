// Fixed labels for the two HOME card slots. Keep the stored card IDs
// stable so historical transactions and CSV fingerprints still match.
export const rakutenCardNames=Object.freeze({pink:'PINK6464',visa:'VISA6325'});
export function cardDisplayName(card){
 return Object.hasOwn(rakutenCardNames,card.id)?rakutenCardNames[card.id]:card.name;
}
export function rakutenFileCard(filename){
 const suffix=String(filename).normalize('NFKC').match(/^enavi20[0-9]{2}(?:0[1-9]|1[0-2])\s*\(([0-9]{4})\)/i)?.[1];
 if(!suffix)return null;
 return Object.keys(rakutenCardNames).find(id=>rakutenCardNames[id].endsWith(suffix))||'unknown';
}

// Shared pure parsing and matching. Files remain in the browser.
export function parseCsv(text){
 const rows=[];let row=[],cell='',quoted=false;
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else if(quoted||!cell)quoted=!quoted;else throw Error('CSVの引用符を確認してください');}
  else if(!quoted&&c===','){row.push(cell);cell='';}
  else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell='';}
  else cell+=c;
 }
 if(quoted)throw Error('CSVの引用符が閉じていません');
 row.push(cell);if(row.some(v=>v.trim()))rows.push(row);return rows;
}
export const merchantKey=value=>String(value||'').normalize('NFKC').replace(/\s+/g,'').toUpperCase();
const headerKey=value=>merchantKey(value).replace(/[・･]/g,'');
const aliases={date:['利用日','ご利用日'],merchant:['利用店名商品名','利用店舗名商品名','ご利用店名','利用店名'],amount:['利用金額','ご利用金額'],method:['支払方法','お支払方法'],fee:['分割手数料','手数料','手数料/利息'],paymentMonth:['支払月']};
export function decodeCardCsv(buffer){
 try{return {text:new TextDecoder('utf-8',{fatal:true}).decode(buffer),encoding:'UTF-8'};}
 catch{return {text:new TextDecoder('shift_jis',{fatal:true}).decode(buffer),encoding:'Shift_JIS'};}
}
export function parseRakutenCsv(text){
 const table=parseCsv(text);let header=-1,columns={};
 for(let i=0;i<table.length;i++){
  const normalized=table[i].map(headerKey),found={};
  for(const [key,names]of Object.entries(aliases))found[key]=normalized.findIndex(v=>names.includes(v));
  if(found.date>=0&&found.merchant>=0&&found.amount>=0){header=i;columns=found;break;}
 }
 if(header<0)throw Error('利用日・利用店名／商品名・利用金額の列が見つかりません。CSVの形式を確認してください');
 const counts=new Map(),rows=[];
 for(let i=header+1;i<table.length;i++){
  const cells=table[i],rawDate=cells[columns.date]?.trim()||'',merchant=cells[columns.merchant]?.trim()||'';
  let error='',date='',signedAmount=0;
  const m=rawDate.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
  if(m){date=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');if(!Number.isFinite(Date.parse(date))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)error='利用日が不正です';}
  else error='利用日を読み取れません。合計行・続きの行・対象外の行も確認してください';
  const money=(cells[columns.amount]||'').normalize('NFKC').replace(/[,￥¥円\s]/g,'').replace(/^[△▲]/,'-');
  if(!/^-?\d+$/.test(money)||!Number.isSafeInteger(Number(money))||Number(money)===0)error='利用金額を確認してください';else signedAmount=Number(money);
  if(!merchant)error='利用店名がありません';
  const method=columns.method>=0?cells[columns.method]||'':'';
  const fee=columns.fee>=0?(cells[columns.fee]||'').normalize('NFKC').replace(/[,￥¥円\s]/g,''):'';
  if(fee&&fee!=='0'&&fee!=='-')error='手数料を含む明細です。利用金額と手数料を個別に確認してください';
  if(/取消|キャンセル|返金/.test(method)&&signedAmount>0)error='返金の符号を確認してください。正の金額を自動で返金には変えません';
  const paymentMonth=columns.paymentMonth>=0?(cells[columns.paymentMonth]||'').normalize('NFKC').trim():'';
  const pm=paymentMonth.match(/^(\d{1,2})月(以降)?$/),billingMonthNumber=pm?Number(pm[1]):null,billingDeferred=!!pm?.[2];
  if(columns.paymentMonth>=0&&(!billingMonthNumber||billingMonthNumber>12))error='支払月を読み取れません。明細を確認してください';
  const canonical=JSON.stringify([date,merchantKey(merchant),signedAmount,merchantKey(method)]),occurrence=(counts.get(canonical)||0)+1;counts.set(canonical,occurrence);
  rows.push({rowNumber:i+1,date,merchant,signedAmount,method,paymentMonth,billingMonthNumber,billingDeferred,canonical,occurrence,error});
 }
 if(!rows.length)throw Error('取り込める行がありません');if(rows.length>2000)throw Error('一度に確認する明細は2000行までです');
 return rows.map(r=>({...r,identicalCount:counts.get(r.canonical)}));
}
export async function fingerprint(card,row){
 const bytes=new TextEncoder().encode(JSON.stringify([card,row.canonical,row.occurrence]));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
export function csvCandidates(state,card,row){
 const type=row.signedAmount<0?'refund':'expense',amount=Math.abs(row.signedAmount);
 return state.entries.filter(e=>!e.void&&e.payment===card&&(e.type===type||type==='expense'&&e.type==='advance')&&e.date===row.date&&e.amount===amount);
}
export function suggestCategory(state,merchant){
 const key=merchantKey(merchant),saved=state.merchantCategories?.[key];
 if(saved?.disabled)return {category:'',source:'自動提案を停止中'};
 const rule=typeof saved==='string'?{category:saved}:saved;
 const prior=state.entries.filter(e=>!e.void&&merchantKey(e.merchant||e.memo)===key&&e.splits.length===1).sort((a,b)=>b.date.localeCompare(a.date));
 const valid=part=>part&&part.middle!=='未整理'&&Object.hasOwn(state.categories.tree,part.category);
 const mixed=/AMAZON|アマゾン|楽天市場/.test(key);
 if(valid(rule))return {...rule,source:'保存した店名の分類',review:mixed||!!state.classificationVersion,ambiguous:mixed};
 const known=prior.map(e=>e.splits[0]).filter(valid);
 if(known.length){
  const paths=new Set(known.map(p=>JSON.stringify([p.category,p.middle||'',p.person||''])));
  const candidates=Array.from(new Map(known.map(p=>[JSON.stringify([p.category,p.middle||'',p.person||'']),p])).values()).slice(0,8);
  const {category,middle,person}=known[0];
  return {...(state.classificationVersion?{category,middle,person:paths.size===1?person:'',candidates}:{category}),source:'以前の分類',review:mixed||paths.size>1||!!state.classificationVersion,ambiguous:mixed||paths.size>1};
 }
 const rules=[[/ENEOS|エネオス|出光/,state.classificationVersion?'車・交通':'交通・ガソリン'],[/APPLE|アップル|UQ|KDDI|ドコモ/,'通信・サブスク'],[/ベネッセ|進研ゼミ/,state.classificationVersion?'教育':'子ども']];
 const match=rules.find(([re,category])=>re.test(key)&&Object.hasOwn(state.categories.tree,category));
 return match?{category:match[1],source:'店名から推測',review:!!state.classificationVersion}:{category:'',source:'分類が必要'};
}

function canConfirmPending(entry,row,statementMonth){
 return entry.csvBilling?.status==='pending'&&!row.billingDeferred&&row.billingMonthNumber>0&&
  statementMonth>=entry.csvBilling.earliestMonth;
}

// Reserve direct fingerprints first, then consume exact existing transactions once.
export function matchCsvRows(state,card,rows,{automatic=false,statementMonth}={}){
 const imports=state.csvImports||{},imported=new Set(Object.values(imports)),reserved=new Set(),result=new Map();
 for(const row of rows){
  if(row.error||!imports[row.key])continue;
  const id=imports[row.key];
  reserved.add(id);result.set(row.key,{id,registered:true});
 }
 const remaining=new Map();
 if(automatic)for(const row of rows){
  if(!row.error&&!result.has(row.key))remaining.set(row.canonical,(remaining.get(row.canonical)||0)+1);
 }
 for(const row of rows){
  if(row.error||result.has(row.key))continue;
  const eligible=csvCandidates(state,card,row).filter(e=>!reserved.has(e.id)&&merchantKey(e.merchant||e.memo)===merchantKey(row.merchant));
  const pending=eligible.filter(e=>imported.has(e.id)&&e.csvBilling?.status==='pending');
  const manual=eligible.filter(e=>!imported.has(e.id));
  const provisional=manual.some(entry=>entry.cardProvisional);
  const count=remaining.get(row.canonical)||0;
  // When a payment-method label changes, pair an entire identical group in
  // occurrence order. An incomplete group needs a choice to preserve which
  // entry's classification and advance information belongs to the bill.
  const resolves=pending.length>0&&pending.length<=count&&!manual.length&&
   pending.every(entry=>canConfirmPending(entry,row,statementMonth));
  const entry=automatic?(resolves?pending[0]:!pending.length&&!provisional?manual[0]:null):eligible.find(e=>imported.has(e.id))||eligible[0];
  if(automatic)remaining.set(row.canonical,count-1);
  if(entry){reserved.add(entry.id);result.set(row.key,{id:entry.id,registered:imported.has(entry.id),updateBilling:pending.includes(entry)});}
 }
 return result;
}

// Year-qualified statements in the name or metadata take priority. For a
// renamed file infer the year only from recent, non-deferred purchases.
export function detectStatementMonth(filename,text,rows){
 const unambiguous=values=>[...new Set(values)].length===1?values[0]:'';
 const named=String(filename).normalize('NFKC').match(/^enavi(20\d{2})(0[1-9]|1[0-2])(?=[( ._-]|$)/i);
 const declared=parseCsv(text).flatMap(cells=>{
  if(cells.some(cell=>aliases.date.includes(headerKey(cell))))return [];
  const match=cells.join(' ').normalize('NFKC').match(/^\s*(?:ご?請求月|お?支払月|ご請求年月)\s*[:：]?\s*(20\d{2})\s*[年/-]\s*(\d{1,2})(?:月|\s|$)/);
  return match&&Number(match[2])>=1&&Number(match[2])<=12?[match[1]+'-'+match[2].padStart(2,'0')]:[];
 });
 if(named)declared.push(named[1]+'-'+named[2]);
 const exact=rows.filter(r=>!r.error&&!r.billingDeferred&&r.billingMonthNumber);
 const agrees=month=>month&&exact.every(row=>row.billingMonthNumber===Number(month.slice(5)));
 if(declared.length){
  const month=unambiguous(declared);
  return agrees(month)?month:'';
 }
 if(!exact.length||new Set(exact.map(row=>row.billingMonthNumber)).size!==1)return '';
 const candidates=exact.filter(row=>!row.method||/^1回(?:払い)?$/.test(merchantKey(row.method))).flatMap(row=>{
  const [year,month]=row.date.split('-').map(Number);
  const delta=(row.billingMonthNumber-month+12)%12;
  return delta<=2?[(year+(month+delta>12?1:0))+'-'+String(row.billingMonthNumber).padStart(2,'0')]:[];
 });
 return unambiguous(candidates);
}

export function automaticCategory(state,merchant){
 const guess=suggestCategory(state,merchant);
 const allowed=Object.hasOwn(state.categories.tree,guess.category);
 if(!allowed||guess.ambiguous||guess.middle==='未整理'||state.categories.hidden?.includes(guess.category))return {};
 if(guess.source==='店名から推測')return {};
 return {category:guess.category,middle:Object.hasOwn(state.categories.tree[guess.category],guess.middle)?guess.middle:'',person:guess.person||''};
}

export function planCsvImport(state,card,rows,statementMonth){
 const eligibleRows=rows.filter(row=>row.billingDeferred||!row.billingMonthNumber||row.billingMonthNumber===Number(statementMonth.slice(5)));
 const matches=matchCsvRows(state,card,eligibleRows,{automatic:true,statementMonth});
 const entries=new Map(state.entries.map(e=>[e.id,e]));
 const usedEntries=new Set([...matches.values()].map(m=>m.id));
 const importedIds=new Set(Object.values(state.csvImports||{}));
 const usedPlans=new Set(),newRows=[],updates=[],ignored=[];
 let excluded=0;
 for(const row of rows){
  if(row.error||(!row.billingDeferred&&row.billingMonthNumber&&row.billingMonthNumber!==Number(statementMonth.slice(5)))){
   ignored.push({...row,error:row.error||'選択した請求月と異なります'});continue;
  }
  const match=matches.get(row.key);
  if(match){
   excluded++;
   const entry=entries.get(match.id);
   if(entry&&!entry.void&&(!match.registered||canConfirmPending(entry,row,statementMonth))){
    updates.push({...row,action:'match',entryId:match.id,autoMatch:true});
   }
   continue;
  }
  const candidates=csvCandidates(state,card,row).filter(e=>!usedEntries.has(e.id));
  const plans=row.signedAmount>0?state.plans.filter(p=>p.status==='planned'&&p.payment===card&&p.amount===row.signedAmount&&p.month===row.date.slice(0,7)&&!usedPlans.has(p.id)):[];
  const exactPlans=plans.filter(p=>merchantKey(p.name)===merchantKey(row.merchant));
  const automaticPlan=!candidates.length&&exactPlans.length===1?exactPlans[0]:null;
  if(automaticPlan)usedPlans.add(automaticPlan.id);
  const pendingCandidates=candidates.filter(e=>importedIds.has(e.id)&&
   merchantKey(e.merchant||e.memo)===merchantKey(row.merchant)&&canConfirmPending(e,row,statementMonth));
  newRows.push({row,candidates:candidates.filter(e=>!importedIds.has(e.id)),pendingCandidates,plans,
   requiresReview:!automaticPlan&&(candidates.length>0||plans.length>0),automaticPlan,suggestion:automaticCategory(state,row.merchant)});
 }
 return {newRows,updates,ignored,excluded};
}
