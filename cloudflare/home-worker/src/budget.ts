import {monthlyTable} from './budget-monthly-table.js';
import {advanceReferenceLookup} from '../public/apps/household-budget/transactions.js';
import {budgetClassificationPreview} from './budget-classification.js';
import {fingerprint,merchantKey} from '../public/apps/household-budget/card-csv.js';
import {budgetCalendarStatements,budgetCalendarItem,budgetCalendarStatus,deliverBudgetCalendar} from './budget-calendar.ts';
import {newBudget,applyBudgetCommand,budgetSummary,budgetDisplayState,missingBudgetMonths,importPreview,legacyExport,BudgetError,type BudgetState} from './budget-core.js';
type BudgetEnv=Env & {BUDGET_MONTHLY_BENEFIT_DEFAULTS?:string;BUDGET_SCHEDULES_ENABLED?:string;BUDGET_CALENDAR_ENABLED?:string;NOTIFICATION_SERVICE?:Fetcher};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
async function hash(value:string){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
async function state(env:BudgetEnv,owner:string){const row=await env.DB.prepare('SELECT * FROM budget_states WHERE owner_id=?').bind(owner).first<{revision:number;data_json:string}>();return {revision:row?.revision||0,data:row?JSON.parse(row.data_json):newBudget()};}
async function execute(env:BudgetEnv,owner:string,eventId:string,command:{type:string;data?:unknown},asOf:string){
 if(!/^[\w:.-]{8,120}$/.test(eventId))throw new BudgetError('操作番号を確認してください');
 const requestHash=await hash(JSON.stringify(command));const prior=await env.DB.prepare('SELECT request_hash,after_revision FROM budget_operations WHERE owner_id=? AND event_id=?').bind(owner,eventId).first<{request_hash:string;after_revision:number}>();
 if(prior){if(prior.request_hash!==requestHash)throw new BudgetError('同じ操作番号で内容が変わっています',409);return {revision:prior.after_revision,already_applied:true};}
 const current=await state(env,owner);const raced=await env.DB.prepare('SELECT request_hash,after_revision FROM budget_operations WHERE owner_id=? AND event_id=?').bind(owner,eventId).first<{request_hash:string;after_revision:number}>();if(raced){if(raced.request_hash!==requestHash)throw new BudgetError('同じ操作番号で内容が変わっています',409);return {revision:raced.after_revision,already_applied:true};}const input=command.data as Record<string,any>|undefined;
 if(input?.expectedRevision!==undefined&&input.expectedRevision!==current.revision)throw new BudgetError('ほかの画面で更新されています。入力を控えて再読み込みしてください',409);
 const data=applyBudgetCommand(current.data,command,{today:asOf,eventId,importHash:command.type==='import'?await hash(JSON.stringify(input?.snapshot)):undefined}),after=JSON.stringify(data),before=JSON.stringify(current.data),stamp=new Date().toISOString();if(new TextEncoder().encode(after).byteLength>1800000)throw new BudgetError('データ量が大きいため取り込みを停止しました。原本を保持したまま分割移行の確認が必要です');const beforeHash=await hash(before),afterHash=await hash(after);
 const calendarStatements=await budgetCalendarStatements(env,owner,data,current.revision+1,eventId);
 await env.DB.batch([
  env.DB.prepare('INSERT OR IGNORE INTO budget_states(owner_id,revision,data_json,last_op,updated_at) VALUES(?,0,?,NULL,?)').bind(owner,before,stamp),
  env.DB.prepare('UPDATE budget_states SET data_json=?,revision=revision+1,last_op=?,updated_at=? WHERE owner_id=? AND revision=?').bind(after,eventId,stamp,owner,current.revision),
  env.DB.prepare('INSERT OR IGNORE INTO budget_operations SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM budget_states WHERE owner_id=? AND revision=? AND last_op=?)').bind(owner,eventId,requestHash,command.type,JSON.stringify(command),beforeHash,afterHash,asOf,current.revision,current.revision+1,stamp,owner,current.revision+1,eventId),
  ...calendarStatements
 ]);
 const saved=await env.DB.prepare('SELECT request_hash,after_revision FROM budget_operations WHERE owner_id=? AND event_id=?').bind(owner,eventId).first<{request_hash:string;after_revision:number}>();
 if(!saved||saved.request_hash!==requestHash)throw new BudgetError('更新が競合しました。再読み込みして確認してください',409);return {revision:saved.after_revision};
}
async function legacyData(env:BudgetEnv,owner:string){
 if(owner!=='bootstrap-admin')throw new BudgetError('旧家計簿の引き継ぎは元の管理者だけが行えます',403);
 if(!env.LEGACY_DB)throw new BudgetError('旧家計簿に接続できません',409);
 const saved=await env.LEGACY_DB.prepare("SELECT data_json FROM app_data WHERE app='kakeibo-app' AND data_key='main'").first<{data_json:string}>();
 if(!saved)throw new BudgetError('旧家計簿のクラウドデータが見つかりません',404);
 const parsed=JSON.parse(saved.data_json),raw=parsed.data?.entries?parsed.data:parsed;
 return raw;
}
async function legacyBankRows(env:BudgetEnv,owner:string){
 const raw=await legacyData(env,owner),deleted=new Set((raw.deletedIds||[]).map((x:any)=>typeof x==='string'?x:x.id));
 return (raw.entries||[]).filter((e:any)=>e.type==='expense'&&!e.receiptId&&!deleted.has(e.id)).map((e:any)=>({id:e.id,type:e.type,date:e.date,amount:e.amount,payment:e.payment,category:e.category||'その他',person:e.person||'',memo:e.memo||'',settleMonth:e.settleMonth||e.date?.slice(0,7)}));
}
function monthlyBenefitDefaults(env:BudgetEnv,userId:string){
 if(userId!=='bootstrap-admin'||!env.BUDGET_MONTHLY_BENEFIT_DEFAULTS)return undefined;
 const match=/^(\d{1,12}):(\d{1,12})$/.exec(env.BUDGET_MONTHLY_BENEFIT_DEFAULTS);
 return match?{enabled:true,even:Number(match[1]),odd:Number(match[2])}:undefined;
}
async function advanceAudit(env:BudgetEnv,owner:string,id:string){
 const current=await state(env,owner),data=current.data;
 const advance=data.entries.find((entry:any)=>entry.id===id&&entry.type==='advance');
 if(!advance)throw new BudgetError('立替が見つかりません',404);
 const resolve=advanceReferenceLookup(data.entries);
 const related=[id,...data.entries.filter((entry:any)=>entry.type==='recovery'&&resolve(entry.linkedAdvanceId)?.id===id)
  .map((entry:any)=>entry.id)];
 const settlements=(data.advanceSettlements||[]).filter((item:any)=>item.items.some((part:any)=>part.id===id))
  .flatMap((item:any)=>[item.id,item.cancellation?.eventId].filter(Boolean));
 const result=await env.DB.prepare(`
  SELECT command_type,after_revision,created_at FROM budget_operations
  WHERE owner_id=? AND (
   (command_type IN ('entry.add','card.provisional','entry.edit','entry.void','entry.apply') AND json_extract(command_json,'$.data.id') IN (SELECT value FROM json_each(?)))
   OR (command_type IN ('advance.settle','advance.settlement.undo') AND event_id IN (SELECT value FROM json_each(?)))
   OR (command_type='classification.entries' AND EXISTS (
    SELECT 1 FROM json_each(command_json,'$.data.items') AS item
    WHERE json_extract(item.value,'$.id') IN (SELECT value FROM json_each(?))
   ))
  ) ORDER BY after_revision ASC
 `).bind(owner,JSON.stringify(related),JSON.stringify(settlements),JSON.stringify(related)).all();
 return result.results;
}
export async function budgetRoute(request:Request,env:BudgetEnv,userId:string,read:(request:Request,max?:number)=>Promise<any>){
 try{const url=new URL(request.url),path=url.pathname.slice('/api/household-budget'.length),method=request.method;
 if(method==='GET'&&path===''){const value=await state(env,userId),asOf=today(),month=url.searchParams.get('month')||asOf.slice(0,7),basis=url.searchParams.get('basis')==='settleMonth'?'settleMonth':'date';return json({...value,data:budgetDisplayState(value.data),userId,today:asOf,calendar:await budgetCalendarStatus(env,userId),automation:{scheduleEnabled:env.BUDGET_SCHEDULES_ENABLED==='1',calendarEnabled:env.BUDGET_CALENDAR_ENABLED==='1'},summary:budgetSummary(value.data,asOf,month,basis,{accountMonth:url.searchParams.get('accountMonth')||undefined,funding:url.searchParams.get('funding')==='1',cardFunding:url.searchParams.get('cardFunding')==='1',annualYear:url.searchParams.get('annualYear')||undefined,defaultMonthlyBenefit:monthlyBenefitDefaults(env,userId)})});}
 if(method==='GET'&&path==='/monthly-table'){
  const value=await state(env,userId),asOf=today(),month=url.searchParams.get('month')||asOf.slice(0,7);
  return json({today:asOf,...monthlyTable(value.data,asOf,month)});
 }
 if(method==='GET'&&path==='/legacy-fixed-preview'){
 const raw=await legacyData(env,userId),current=await state(env,userId),deleted=new Set((raw.deletedIds||[]).map((x:any)=>typeof x==='string'?x:x.id));
 const rules=(raw.plan?.fixedExpenses||[]).filter((r:any)=>r?.id&&!r.deletedAt);
 const entries=(raw.entries||[]).filter((e:any)=>!deleted.has(e.id)&&e.type==='expense'&&!e.receiptId).map((e:any)=>({id:e.id,type:e.type,date:e.date,amount:e.amount,payment:e.payment,memo:e.memo||e.category||''}));
 return json({sourceHash:await hash(JSON.stringify(rules)),rules,entries,links:current.data.fixedImportLinks||{}});
 }
 if(method==='GET'&&path==='/legacy-bank-preview'){const current=await state(env,userId);return json({entries:(await legacyBankRows(env,userId)).filter((e:any)=>current.data.startDate&&e.date>=current.data.startDate&&e.date<=today()&&current.data.accounts.some((a:any)=>a.kind==='bank'&&(a.name===e.payment||a.id===e.payment))&&!current.data.entries.some((x:any)=>x.legacyIds?.includes(e.id)&&(x.ledgerIncluded||x.balanceIncludedExternally))).map((e:any)=>{const account=current.data.accounts.find((a:any)=>a.kind==='bank'&&(a.name===e.payment||a.id===e.payment));return {...e,accountId:account.id,blockedReason:account.opening===null?'この口座の開始残高が未設定です':e.date<account.openingDate?'この口座の開始日は'+account.openingDate+'です。引落日はそれより前です。':null};})});}
 if(method==='GET'&&path==='/calendar-item')return budgetCalendarItem(env,userId,url.searchParams.get('source')||'');
 if(method==='GET'&&path==='/classification-preview'){const current=await state(env,userId);return json({...budgetClassificationPreview(current.data),revision:current.revision});}
 if(method==='GET'&&path==='/export'){const value=await state(env,userId);const audit=(await env.DB.prepare('SELECT * FROM budget_operations WHERE owner_id=? ORDER BY after_revision').bind(userId).all()).results;return json({format:'budget-backup-v1',revision:value.revision,state:value.data,audit,legacyCompatible:legacyExport(value.data)});}
 if(method==='GET'&&path==='/advance-audit')return json(await advanceAudit(env,userId,url.searchParams.get('id')||''));
 if(method==='GET'&&path==='/audit'){const rows=await env.DB.prepare('SELECT event_id,command_type,before_revision,after_revision,created_at FROM budget_operations WHERE owner_id=? ORDER BY after_revision DESC LIMIT 200').bind(userId).all();return json(rows.results);}
 if(method==='POST'&&path==='/calendar-resync'){if(request.headers.get('X-Budget-User')!==userId)throw new BudgetError('HOMEの利用者が変わりました',409);await deliverBudgetCalendar(env);return json(await budgetCalendarStatus(env,userId));}
 if(method==='POST'&&path==='/import-preview')return json(importPreview(await read(request,4000000)));
 if(method==='POST'&&path==='/command'){if(request.headers.get('X-Budget-User')!==userId)throw new BudgetError('HOMEの利用者が変わりました。開き直してください',409);const input=await read(request,4000000);if(typeof input?.eventId!=='string'||typeof input?.command?.type!=='string')throw new BudgetError('操作内容を確認してください');if(input.command.type==='legacy.bank.import'){const ids=input.command.data?.ids;if(!Array.isArray(ids)||!ids.length||ids.length>100||new Set(ids).size!==ids.length)throw new BudgetError('取り込む履歴を選んでください');const rows=await legacyBankRows(env,userId);const entries=ids.map((id:string)=>rows.find((e:any)=>e.id===id));if(entries.some((e:any)=>!e))throw new BudgetError('元の履歴が変わりました。開き直してください',409);input.command={type:'legacy.bank.import',data:{confirm:input.command.data.confirm,expectedRevision:input.command.data.expectedRevision,entries}};}if(input.command.type==='fixed.import'){
 const selection=input.command.data,raw=await legacyData(env,userId),rules=(raw.plan?.fixedExpenses||[]).filter((r:any)=>r?.id&&!r.deletedAt);
 if(selection?.sourceHash!==await hash(JSON.stringify(rules)))throw new BudgetError('旧固定費が更新されています。確認画面を開き直してください',409);
 if(!Array.isArray(selection.rules)||!selection.rules.length||selection.rules.length>100||new Set(selection.rules.map((r:any)=>r.sourceId)).size!==selection.rules.length)throw new BudgetError('引き継ぐ固定費を選んでください');
 const current=await state(env,userId),deleted=new Set((raw.deletedIds||[]).map((x:any)=>typeof x==='string'?x:x.id));
 input.command={type:'fixed.import',data:{...selection,rules:selection.rules.map((r:any)=>{
 const source=rules.find((x:any)=>x.id===r.sourceId);if(!source)throw new BudgetError('旧固定費が見つかりません');
 let recordedEntry=null;
 if(r.recordedId){recordedEntry=r.recordedKind==='new'?current.data.entries.find((e:any)=>e.id===r.recordedId):raw.entries?.find((e:any)=>e.id===r.recordedId&&!deleted.has(e.id));if(!recordedEntry)throw new BudgetError('支払済み履歴が見つかりません');}
 return {source,payment:r.payment,day:r.day,variable:r.variable,replaceRuleId:r.replaceRuleId,recordedKind:r.recordedKind,recordedEntry};
 })}};
 }
 if(input.command.type==='classification.migrate'){
 const current=await state(env,userId);
 const records=(await env.DB.prepare("SELECT command_json FROM budget_operations WHERE owner_id=? AND command_type='csv.import' AND after_revision<=? ORDER BY after_revision").bind(userId,input.command.data?.expectedRevision??-1).all<{command_json:string}>()).results;
 const merchants:Record<string,string>=Object.create(null);
 for(const record of records)for(const row of JSON.parse(record.command_json).data.rows){
  const entryId=current.data.csvImports?.[row.key];
  if(entryId&&!merchants[entryId]&&typeof row.merchant==='string'&&row.merchant.length<=500)merchants[entryId]=row.merchant;
 }
 input.command.data={...input.command.data,merchants};
 }
 if(input.command.type==='csv.import'){
 const selection=input.command.data;if(!Array.isArray(selection?.rows)||!selection.rows.length||selection.rows.length>500)throw new BudgetError('取り込む明細を1〜500件選んでください');
 for(const row of selection.rows){
 if(typeof row.date!=='string'||typeof row.merchant!=='string'||typeof row.method!=='string'||!Number.isSafeInteger(row.occurrence)||row.occurrence<1)throw new BudgetError('CSV明細を確認してください');
 const canonical=JSON.stringify([row.date,merchantKey(row.merchant),row.signedAmount,merchantKey(row.method)]);
 if(row.key!==await fingerprint(selection.cardId,{canonical,occurrence:row.occurrence}))throw new BudgetError('CSV明細が変わりました。確認画面を開き直してください',409);
 }
 }
 const result=await execute(env,userId,input.eventId,input.command,today());await deliverBudgetCalendar(env,{owner:userId,revision:result.revision});return json(result);}
 return json({error:'見つかりません'},404);
 }catch(error){if(error instanceof BudgetError)return json({error:error.message},error.status);throw error;}
}
export async function runBudgetSchedules(env:BudgetEnv,timestamp:number){
 if(env.BUDGET_SCHEDULES_ENABLED!=='1')return;
 const date=new Date(timestamp+9*3600000).toISOString().slice(0,10);
 const owners=await env.DB.prepare("SELECT s.owner_id FROM budget_states s JOIN users u ON u.id=s.owner_id AND u.active=1 JOIN personal_app_access p ON p.user_id=s.owner_id AND p.app_id='household-budget' JOIN apps a ON a.id=p.app_id AND a.enabled=1 AND a.access_mode='personal'").all<{owner_id:string}>();
 for(const row of owners.results){
  const current=await state(env,row.owner_id);
  for(const month of missingBudgetMonths(current.data,date)){
   const latest=await state(env,row.owner_id);
   try{await execute(env,row.owner_id,'auto-month:'+month+':'+latest.revision,{type:'plans.generate',data:{month,expectedRevision:latest.revision}},date);}
   catch(error){if(!(error instanceof BudgetError&&error.status===409))throw error;}
  }
 }
}
