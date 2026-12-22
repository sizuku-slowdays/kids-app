import {createOshaberiTicket} from './oshaberi-link';
import { osekkaiInternal, osekkaiRoute, osekkaiOpen } from './osekkai';
import {budgetCalendarJob,budgetNotificationCheck,deliverBudgetCalendar} from './budget-calendar';
import {budgetRoute,runBudgetSchedules} from './budget';
import {bodyIdentity,bodyProxy} from './body-calendar';
import {homeLayoutRoute} from './home-layout';
import {FamilyFailure,familiesRoute,previewFamilyInvite,registerFamilyInvite} from './families';
import { giftNotificationCheck, deliverGiftNotifications } from './passbook-gifts';
import { schoolRoute, schoolNotificationCheck } from './school-prep';
import { runCashAutomation } from './passbook-finance';

import { goodDeedsRoute } from './good-deeds';
import {dailyKanjiRoute} from './daily-kanji';
import { notificationProxy, notificationCheck } from "./notifications";
import { diningRoute } from "./dining-prices";
import { mountedHome } from "./home-mount";
import { calendarIdentity, calendarProxy } from "./calendar";
import { advanceChores } from "./passbook-chores";
import { kidneyRoute } from "./kidney";
import { peopleRoute } from "./household-people";
import { familyTreeRoute } from "./family-tree";
import { passbookRoute } from "./passbook";
import { muscleRoute } from "./muscle-bank";
import {
  digest,
  randomToken,
  passwordHash,
  equal,
  validPassword,
  ITERATIONS,
} from "./security";

type HomeEnv = Env & { BOOTSTRAP_SECRET?: string; FAMILY_INVITES_ENABLED?:string; OSHABERI_URL?: string; OSHABERI_HOME_USER_IDS?: string; OSHABERI_HOME_LINK_SECRET?: string };

function oshaberiLink(env: HomeEnv, userId: string): string | undefined {
  if (!env.OSHABERI_HOME_USER_IDS?.split(',').some(id => id.trim() === userId)) return;
  try {
    const url = new URL(env.OSHABERI_URL || "https://oshaberi.sslowdayss.workers.dev/");
    if (url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash) return url.href;
  } catch {
    return;
  }
}
type User = {
  id: string;
  login_name: string;
  display_name: string;
  platform_role: string;
  password_hash: string;
  password_salt: string;
  password_iterations: number;
};
type Session = { id: string; user_id: string; expires_at: number };
const SESSION_SECONDS = 180 * 86400;
const cookieName = "__Host-home_session";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
function json(
  value: unknown,
  status = 200,
  extra: Record<string, string> = {},
) {
  return Response.json(value, { status, headers: { ...headers, 'Content-Type':'application/json; charset=utf-8', ...extra } });
}
class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
function requireValue(
  condition: unknown,
  status: number,
  message: string,
): asserts condition {
  if (!condition) throw new Failure(status, message);
}
function name(value: unknown, max = 60) {
  requireValue(
    typeof value === "string" &&
      value.trim().length > 0 &&
      value.trim().length <= max,
    400,
    "入力内容を確認してください",
  );
  return value.trim();
}
function loginName(value: unknown) {
  const result = name(value, 40).toLowerCase();
  requireValue(
    /^[a-z0-9][a-z0-9_-]{2,39}$/.test(result),
    400,
    "ログインIDは英数字・_・-で3〜40文字です",
  );
  return result;
}
async function body(request: Request, maxBytes = 16384): Promise<Record<string, unknown>> {
  requireValue(
    request.headers.get("Content-Type")?.split(";")[0] === "application/json",
    415,
    "JSON形式で送信してください",
  );
  requireValue(
    Number(request.headers.get("Content-Length") || 0) <= maxBytes,
    413,
    "入力が大きすぎます",
  );
  const reader = request.body?.getReader();
  requireValue(reader, 400, "入力がありません");
  let length = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxBytes) {
      await reader.cancel();
      throw new Failure(413, "入力が大きすぎます");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  let value;
  try {
    value = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Failure(400, "入力を読み込めません");
  }
  requireValue(
    value && typeof value === "object" && !Array.isArray(value),
    400,
    "入力内容を確認してください",
  );
  return value;
}
async function throttle(env: HomeEnv, request: Request, scope: string) {
  const now = Math.floor(Date.now() / 1000);
  const window = Math.floor(now / 900);
  const bucket = await digest(
    `${scope}:${request.headers.get("CF-Connecting-IP") || "local"}:${window}`,
  );
  const result = await env.DB.prepare(
    "INSERT INTO auth_attempts(bucket,attempts,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts",
  )
    .bind(bucket, now + 1800)
    .first<{ attempts: number }>();
  requireValue(
    result && result.attempts <= 12,
    429,
    "試行回数が多いため、15分ほど待ってください",
  );
}
async function session(env: HomeEnv, request: Request) {
  const value = request.headers
    .get("Cookie")
    ?.split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);
  if (!value || !/^[a-f0-9]{64}$/.test(value)) return null;
  return env.DB.prepare(
    "SELECT s.id,s.user_id,s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND u.active=1",
  )
    .bind(await digest(value), Math.floor(Date.now() / 1000))
    .first<Session>();
}
async function currentUser(env: HomeEnv, s: Session) {
  return env.DB.prepare("SELECT * FROM users WHERE id=? AND active=1")
    .bind(s.user_id)
    .first<User>();
}
async function issueSession(env: HomeEnv, userId: string, device: string) {
  const token = randomToken(),
    now = Math.floor(Date.now() / 1000);
  await env.DB.prepare(
    "INSERT INTO sessions(id,token_hash,user_id,device_name,created_at,last_seen_at,expires_at) VALUES (?,?,?,?,?,?,?)",
  )
    .bind(
      crypto.randomUUID(),
      await digest(token),
      userId,
      device,
      now,
      now,
      now + SESSION_SECONDS,
    )
    .run();
  return `${cookieName}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
}
async function appAllowed(env: HomeEnv, userId: string, appId: string) {
  return Boolean(
    await env.DB.prepare(
      "SELECT 1 FROM apps a WHERE a.id=? AND a.enabled=1 AND ((a.access_mode='personal' AND EXISTS(SELECT 1 FROM personal_app_access pa WHERE pa.app_id=a.id AND pa.user_id=?)) OR (a.access_mode='group' AND EXISTS(SELECT 1 FROM group_apps ga JOIN memberships m ON m.group_id=ga.group_id WHERE ga.app_id=a.id AND m.user_id=?))) LIMIT 1",
    )
      .bind(appId, userId, userId)
      .first(),
  );
}
async function ensureKidneyPeopleApps(env: HomeEnv) {
  await env.DB.batch([
    env.DB.prepare("UPDATE apps SET name='じいちゃん',icon='👴',path='/apps/kidney/?person=grandpa' WHERE id='kidney'"),
    env.DB.prepare("INSERT OR IGNORE INTO apps(id,name,icon,path,enabled,status,position,access_mode) VALUES('kidney-grandma','ばあちゃん','👵','/apps/kidney/?person=grandma',1,'ready',8,'group')"),
    env.DB.prepare("INSERT OR IGNORE INTO group_apps(group_id,app_id) SELECT id,'kidney-grandma' FROM groups WHERE kind='household' AND NOT EXISTS(SELECT 1 FROM family_workspaces w WHERE w.group_id=groups.id)"),
  ]);
}
export async function canRead(
  env: HomeEnv,
  userId: string,
  resourceId: string,
) {
  const resource = await env.DB.prepare("SELECT * FROM resources WHERE id=?")
    .bind(resourceId)
    .first<{
      app_id: string;
      owner_user_id: string | null;
      owner_group_id: string | null;
    }>();
  if (!resource || !(await appAllowed(env, userId, resource.app_id)))
    return false;
  if (resource.owner_user_id === userId) return true;
  if (
    resource.owner_group_id &&
    (await env.DB.prepare(
      "SELECT 1 FROM memberships WHERE group_id=? AND user_id=?",
    )
      .bind(resource.owner_group_id, userId)
      .first())
  )
    return true;
  return Boolean(
    await env.DB.prepare(
      "SELECT 1 FROM resource_grants g WHERE g.resource_id=? AND g.revoked_at IS NULL AND g.accepted_at IS NOT NULL AND (g.target_user_id=? OR EXISTS(SELECT 1 FROM memberships m WHERE m.group_id=g.target_group_id AND m.user_id=?)) LIMIT 1",
    )
      .bind(resourceId, userId, userId)
      .first(),
  );
}
async function route(request: Request, env: HomeEnv, mark: (stage: string) => void = () => {}) {
  const url = new URL(request.url),
    path = url.pathname,
    method = request.method;
  if(url.hostname==='calendar-auth.internal'&&path==='/internal/family-readiness'&&method==='GET'){const ready=env.FAMILY_INVITES_ENABLED==='1'&&await env.DB.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='family_workspaces'").first();return json({protocol:ready?'multi-family-v1':null});}
  if(path==='/internal/budget-calendar/job')return budgetCalendarJob(request,env);
  if (path === '/internal/passbook-gifts/notification-check') return giftNotificationCheck(request,env);
  if (path.startsWith('/internal/osekkai/')) return osekkaiInternal(request,env.DB,(user,app)=>appAllowed(env,user,app));
  if (path === '/internal/school-prep/notification-check') return schoolNotificationCheck(request,env);
  if (url.hostname === 'notification-auth.internal' && path === '/internal/notification-check' && method === 'GET') {
    const target=await env.DB.prepare('SELECT * FROM users WHERE id=? AND active=1').bind(url.searchParams.get('user')||'').first<User>();
    if (!target || !await appAllowed(env,target.id,'calendar') || !await appAllowed(env,target.id,'notification')) return json({allowed:false});
    const activeSession=await env.DB.prepare('SELECT 1 FROM sessions WHERE id=? AND user_id=? AND revoked_at IS NULL AND expires_at>?').bind(url.searchParams.get('session')||'',target.id,Math.floor(Date.now()/1000)).first();
    if(!activeSession)return json({allowed:false});
    if((url.searchParams.get('event')||'').startsWith('bg'))return budgetNotificationCheck(env,target.id,url.searchParams);
    const identity=await calendarIdentity(env,target,new Request('https://calendar-auth.internal/api/calendar/identity'));
    return notificationCheck(request,env,await identity.json());
  }
  // Public, user-independent script: browser registration must receive JavaScript,
  // including background updates after the HOME session expires.
  if (path === '/apps/calendar/notify-sw.js') {
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    const response=await env.ASSETS.fetch(new Request(url,{method}));
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  }
  // Public friend-facing hostname. Keep the Sites workspace name out of shared URLs.
  if (
    url.hostname === "asobu.cetus.fun" ||
    request.headers.get("Host")?.toLowerCase() === "asobu.cetus.fun"
  ) {
    const upstream = new URL(request.url);
    upstream.protocol = "https:";
    upstream.hostname = "asobu-yakusoku.hakusui-soumu.chatgpt.site";
    upstream.port = "";
    const upstreamHeaders = new Headers(request.headers);
    upstreamHeaders.delete("host");
    upstreamHeaders.delete("cookie");
    const response = await fetch(new Request(upstream, {
      method,
      headers: upstreamHeaders,
      body: ["GET", "HEAD"].includes(method) ? null : request.body,
      redirect: "manual",
    }));
    const responseHeaders = new Headers(response.headers);
    const location = responseHeaders.get("Location");
    if (location)
      responseHeaders.set(
        "Location",
        location.replace(
          "https://asobu-yakusoku.hakusui-soumu.chatgpt.site",
          "https://asobu.cetus.fun",
        ),
      );
    responseHeaders.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(method === "HEAD" ? null : response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  }
  const now = Math.floor(Date.now() / 1000);
  // Every mutation requires the exact current origin. No cross-origin cookie API.
  if (!["GET", "HEAD"].includes(method))
    requireValue(
      request.headers.get("Origin") === url.origin,
      403,
      "このHOMEから操作してください",
    );
  if (path === "/api/bootstrap" && method === "POST") {
    mark("bootstrap_throttle");
    await throttle(env, request, "bootstrap");
    mark("bootstrap_validate");
    const data = await body(request);
    requireValue(
      env.BOOTSTRAP_SECRET &&
        typeof data.secret === "string" &&
        equal(data.secret, env.BOOTSTRAP_SECRET),
      403,
      "初期設定コードを確認してください",
    );
    requireValue(
      !(await env.DB.prepare(
        "SELECT 1 FROM users WHERE id='bootstrap-admin'",
      ).first()),
      409,
      "初期設定は完了しています",
    );
    const login = loginName(data.login_name),
      display = name(data.display_name),
      household = name(data.household_name);
    requireValue(
      validPassword(data.password),
      400,
      "パスワードは10〜128文字です",
    );
    mark("bootstrap_password");
    const salt = randomToken(),
      hash = passwordHash(data.password, salt),
      groupId = crypto.randomUUID();
    mark("bootstrap_database");
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO users(id,login_name,display_name,password_salt,password_hash,password_iterations,platform_role,created_at) VALUES ('bootstrap-admin',?,?,?,?,?,'operator',?)",
      ).bind(login, display, salt, hash, ITERATIONS, now),
      env.DB.prepare(
        "INSERT INTO groups(id,name,kind,created_by,created_at) VALUES (?,?,'household','bootstrap-admin',?)",
      ).bind(groupId, household, now),
      env.DB.prepare(
        "INSERT INTO memberships VALUES (?,'bootstrap-admin','owner')",
      ).bind(groupId),
      env.DB.prepare(
        "INSERT INTO group_apps SELECT ?,id FROM apps WHERE enabled=1 AND access_mode='group'",
      ).bind(groupId),
      env.DB.prepare("INSERT OR IGNORE INTO personal_app_access(user_id,app_id) SELECT 'bootstrap-admin',id FROM apps WHERE id IN ('muscle-bank','play-agreement') AND access_mode='personal'"),
    ]);
    mark("bootstrap_session");
    return json({ ok: true }, 201, {
      "Set-Cookie": await issueSession(
        env,
        "bootstrap-admin",
        name(data.device_name || "最初の端末"),
      ),
    });
  }
  if(path==='/api/families/preview'&&method==='POST'){
    await throttle(env,request,'family-preview');
    return json(await previewFamilyInvite(env,(await body(request)).invitation));
  }
  if(path==='/api/register-family'&&method==='POST'){
    await throttle(env,request,'register');
    const data=await body(request);
    requireValue(data.confirmed===true,400,'招待の種類と参加を確認してください');
    await previewFamilyInvite(env,data.invitation);
    requireValue(validPassword(data.password),400,'パスワードは10〜128文字です');
    const id=crypto.randomUUID(),salt=randomToken();
    try{await registerFamilyInvite(env,data,{id,login:loginName(data.login_name),display:name(data.display_name),salt,hash:passwordHash(data.password,salt),iterations:ITERATIONS});}
    catch(e){if(/family invitation|UNIQUE constraint/.test(String(e)))throw new Failure(409,'招待は使用済み、またはログインIDが登録済みです。既存の方はログインして参加してください');throw e;}
    return json({ok:true},201,{'Set-Cookie':await issueSession(env,id,name(data.device_name||'この端末'))});
  }
  if (path === "/api/register" && method === "POST") {
    await throttle(env, request, "register");
    const data = await body(request);
    const inviteHash = await digest(name(data.invitation, 128));
    const invite = await env.DB.prepare(
      "SELECT id,group_id,child_id FROM invitations WHERE token_hash=? AND consumed_by IS NULL AND revoked_at IS NULL AND expires_at>?",
    )
      .bind(inviteHash, now)
      .first<{ id: string; group_id: string; child_id: string | null }>();
    requireValue(invite, 403, "招待コードが無効か期限切れです");
    const login = loginName(data.login_name),
      display = name(data.display_name);
    requireValue(
      validPassword(data.password),
      400,
      "パスワードは10〜128文字です",
    );
    const id = crypto.randomUUID(),
      salt = randomToken(),
      hash = passwordHash(data.password, salt);
    // Unique users.invitation_id plus a conditional INSERT makes redemption one-use even concurrently.
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO users(id,login_name,display_name,password_salt,password_hash,password_iterations,invitation_id,created_at) SELECT ?,?,?,?,?,?,?,? FROM invitations WHERE id=? AND consumed_by IS NULL AND revoked_at IS NULL AND expires_at>?",
      ).bind(
        id,
        login,
        display,
        salt,
        hash,
        ITERATIONS,
        invite.id,
        now,
        invite.id,
        now,
      ),
      env.DB.prepare(
        "INSERT INTO memberships(group_id,user_id,role) SELECT ?,id,'member' FROM users WHERE id=?",
      ).bind(invite.group_id, id),
      env.DB.prepare(
        "UPDATE invitations SET consumed_by=? WHERE id=? AND EXISTS(SELECT 1 FROM users WHERE id=?)",
      ).bind(id, invite.id, id),
      env.DB.prepare(
        "UPDATE children SET user_id=? WHERE id=? AND user_id IS NULL AND EXISTS(SELECT 1 FROM users WHERE id=?)",
      ).bind(id, invite.child_id, id),
    ]);
    requireValue(
      await env.DB.prepare("SELECT 1 FROM users WHERE id=?").bind(id).first(),
      409,
      "招待コードは使用済みです",
    );
    return json({ ok: true }, 201, {
      "Set-Cookie": await issueSession(
        env,
        id,
        name(data.device_name || "この端末"),
      ),
    });
  }
  if (path === "/api/login" && method === "POST") {
    await throttle(env, request, "login");
    const data = await body(request),
      login = loginName(data.login_name);
    // Also limit each login ID across IPs, so a password cannot be brute-forced through rotating addresses.
    const bucket = await digest(`account:${login}:${Math.floor(now / 900)}`);
    const counter = await env.DB.prepare(
      "INSERT INTO auth_attempts VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 RETURNING attempts",
    )
      .bind(bucket, now + 1800)
      .first<{ attempts: number }>();
    requireValue(
      counter && counter.attempts <= 20,
      429,
      "試行回数が多いため、15分ほど待ってください",
    );
    requireValue(
      typeof data.password === "string" && data.password.length <= 128,
      401,
      "ログインIDかパスワードを確認してください",
    );
    const user = await env.DB.prepare(
      "SELECT * FROM users WHERE login_name=? AND active=1",
    )
      .bind(login)
      .first<User>();
    const calculated = passwordHash(
      data.password,
      user?.password_salt || "dummy-salt-for-missing-account",
      user?.password_iterations || ITERATIONS,
    );
    requireValue(
      user && equal(calculated, user.password_hash),
      401,
      "ログインIDかパスワードを確認してください",
    );
    const previous = await session(env, request);
    const cookie = await issueSession(env,user.id,name(data.device_name || "この端末"));
    if (previous && previous.user_id !== user.id) {
      // Device subscriptions validate their original session immediately before sending.
      await env.DB.prepare('UPDATE sessions SET revoked_at=? WHERE id=? AND revoked_at IS NULL').bind(now,previous.id).run();
    }
    return json({ ok: true }, 200, { "Set-Cookie": cookie });
  }
  const s = await session(env, request);
  if (path.startsWith("/api/") || path.startsWith("/media/"))
    requireValue(s, 401, "ログインしてください");
  if (s) {
    const user = await currentUser(env, s);
    requireValue(user, 401, "ログインしてください");
    if(path==='/api/oshaberi/launch'&&method==='POST'){
      const target=oshaberiLink(env,user.id);
      requireValue(target,403,'おしゃべりは利用できません');
      const secret=env.OSHABERI_HOME_LINK_SECRET;
      requireValue(secret&&secret.length>=32,503,'おしゃべり連携は準備中です');
      const data=await body(request);
      requireValue(typeof data.challenge==='string'&&/^[a-f0-9]{64}$/.test(data.challenge),400,'連携を開始し直してください');
      const url=new URL(target);
      url.hash='home='+await createOshaberiTicket(user.id,user.display_name,secret,randomToken(),data.challenge);
      return json({url:url.href});
    }
    if(path==='/api/families'||path.startsWith('/api/families/'))return familiesRoute(request,env,user,body);
    if(path==='/api/osekkai'||path.startsWith('/api/osekkai/'))return osekkaiRoute(request,env.DB,user.id,body,(id,app)=>appAllowed(env,id,app));
    if(path==='/api/school-prep'||path.startsWith('/api/school-prep/')){
      requireValue(await appAllowed(env,user.id,'school-prep'),403,'このアプリは利用できません');
      return schoolRoute(request,env,user.id,r=>body(r,path==='/api/school-prep/week'?110000:16384));
    }
    if(path==='/api/good-deeds'||path.startsWith('/api/good-deeds/')){
      requireValue(await appAllowed(env,user.id,'good-deeds'),403,'このアプリは利用できません');
      return goodDeedsRoute(request,env,user.id,body);
    }
    if(path==='/api/daily-kanji'||path.startsWith('/api/daily-kanji/')){
      requireValue(await appAllowed(env,user.id,'daily-kanji'),403,'このアプリは利用できません');
      return dailyKanjiRoute(request,env,user.id,body);
    }
    if(path==='/api/dining-prices'||path.startsWith('/api/dining-prices/')){
      requireValue(await appAllowed(env,user.id,'dining-prices'),403,'このアプリは利用できません');
      return diningRoute(request,env,user.id,r=>body(r,2000000));
    }
    if (path === '/api/household-people') return peopleRoute(request,env,user.id,body);
    if (path === '/api/family-tree' || path.startsWith('/api/family-tree/')) {
      requireValue(await appAllowed(env,user.id,'family-tree'),403,'このアプリは利用できません');
      return familyTreeRoute(request,env,user.id,r=>body(r,path==='/api/family-tree/restore'?30000000:16384));
    }
    if (path === '/api/notifications' || path.startsWith('/api/notifications/')) {
      requireValue(await appAllowed(env,user.id,'notification'),403,'このアプリは利用できません');
      if(path==='/api/notifications/identity' && url.hostname==='notification-auth.internal' && method==='GET')return json({user:{id:user.id,display_name:user.display_name},session_id:s.id});
      return notificationProxy(request,env);
    }
    if(path==='/api/household-budget'||path.startsWith('/api/household-budget/')){
      requireValue(await appAllowed(env,user.id,'household-budget'),403,'この家計簿は本人専用です');
      return budgetRoute(request,env,user.id,body);
    }
    if(path==='/api/body-calendar/identity'&&method==='GET'&&url.hostname==='body-auth.internal'){
      requireValue(await appAllowed(env,user.id,'body-calendar'),403,'このアプリは利用できません');
      return bodyIdentity(env,user,request);
    }
    if(path==='/api/body-calendar'||path.startsWith('/api/body-calendar/')){
      requireValue(await appAllowed(env,user.id,'body-calendar'),403,'このアプリは利用できません');
      return bodyProxy(env,request,user.id);
    }
    if (path === "/api/calendar/identity" && method === "GET") {
      requireValue(await appAllowed(env,user.id,"calendar"),403,"このアプリは利用できません");
      return calendarIdentity(env,user,request);
    }
    if (path === "/api/calendar" || path.startsWith("/api/calendar/")) {
      requireValue(await appAllowed(env,user.id,"calendar"),403,"このアプリは利用できません");
      return calendarProxy(env,request,user.id);
    }
    if (path === "/api/passbook" || path.startsWith("/api/passbook/")) {
      requireValue(await appAllowed(env, user.id, "passbook"), 403, "このアプリは利用できません");
      return passbookRoute(request, env, user.id, body);
    }
    if (path === "/api/kidney" || path.startsWith("/api/kidney/")) {
      requireValue(await appAllowed(env, user.id, "kidney"), 403, "このアプリは利用できません");
      return kidneyRoute(request, env, user.id, body);
    }
    if (path === "/api/muscle-bank" || path.startsWith("/api/muscle-bank/")) {
      requireValue(await appAllowed(env, user.id, "muscle-bank"), 403, "このアプリは利用できません");
      return muscleRoute(request, env, user.id);
    }
    if (path === "/api/me" && method === "GET") {
      await env.DB.prepare("UPDATE sessions SET last_seen_at=? WHERE id=?")
        .bind(now, s.id)
        .run();
      const groups = await env.DB.prepare(
        "SELECT g.id,g.name,g.kind,m.role,COALESCE(w.mode,'legacy') workspace_mode FROM groups g JOIN memberships m ON m.group_id=g.id LEFT JOIN family_workspaces w ON w.group_id=g.id WHERE m.user_id=?",
      )
        .bind(user.id)
        .all();
      return json({
        user: {
          id: user.id,
          display_name: user.display_name,
          login_name: user.login_name,
          platform_role: user.platform_role,
        },
        groups: groups.results,
        oshaberi_url: oshaberiLink(env, user.id),
        oshaberi_home_link: !!(env.OSHABERI_HOME_LINK_SECRET?.length && env.OSHABERI_HOME_LINK_SECRET.length>=32),
      });
    }
    if (path === "/api/logout" && method === "POST") {
      await env.DB.prepare("UPDATE sessions SET revoked_at=? WHERE id=?")
        .bind(now, s.id)
        .run();
      return json({ ok: true }, 200, {
        "Set-Cookie": `${cookieName}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
      });
    }
    if(path==="/api/home/layout")return homeLayoutRoute(request,env,user.id,body);
    if (path === "/api/home" && method === "GET") {
      await ensureKidneyPeopleApps(env);
      const result = await env.DB.prepare(
        "SELECT a.id,a.name,a.icon,a.path,a.status,COALESCE(ua.visible,1) visible,COALESCE(ua.position,a.position) position FROM apps a LEFT JOIN user_apps ua ON ua.app_id=a.id AND ua.user_id=? WHERE a.enabled=1 AND ((a.access_mode='personal' AND EXISTS(SELECT 1 FROM personal_app_access pa WHERE pa.app_id=a.id AND pa.user_id=?)) OR (a.access_mode='group' AND EXISTS(SELECT 1 FROM group_apps ga JOIN memberships m ON m.group_id=ga.group_id WHERE ga.app_id=a.id AND m.user_id=?))) ORDER BY position,a.id",
      )
        .bind(user.id, user.id, user.id)
        .all();
      const preference=await env.DB.prepare("SELECT favorite_app_ids FROM home_preferences WHERE user_id=?").bind(user.id).first<{favorite_app_ids:string}>();
      const favorites:string[]=preference?JSON.parse(preference.favorite_app_ids):result.results.filter(a=>a.visible).slice(0,3).map(a=>String(a.id));
      const legacy=await env.DB.prepare("SELECT 1 FROM memberships m JOIN groups g ON g.id=m.group_id WHERE m.user_id=? AND g.kind='household' AND NOT EXISTS(SELECT 1 FROM family_workspaces w WHERE w.group_id=g.id)").bind(user.id).first();
      return json(result.results.map(a=>({...a,...(!legacy&&a.id==='notification'?{path:'/apps/notification/',status:'ready'}:{}),featured:favorites.includes(String(a.id))?1:0})));
    }
    if (path === "/api/home/favorites" && method === "PUT") {
      const data=await body(request);
      requireValue(Array.isArray(data.app_ids) && data.app_ids.length<=100 && data.app_ids.every((id:unknown)=>typeof id==="string") && new Set(data.app_ids).size===data.app_ids.length,400,"よく使うアプリを確認してください");
      for(const id of data.app_ids)requireValue(await appAllowed(env,user.id,id),403,"このアプリは利用できません");
      await env.DB.prepare("INSERT INTO home_preferences(user_id,favorite_app_ids) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET favorite_app_ids=excluded.favorite_app_ids").bind(user.id,JSON.stringify(data.app_ids)).run();
      return json({ok:true});
    }
    if (path === "/api/home/order" && method === "PUT") {
      const data=await body(request);
      requireValue(Array.isArray(data.app_ids) && data.app_ids.length<=100 && data.app_ids.every((id:unknown)=>typeof id==="string") && new Set(data.app_ids).size===data.app_ids.length,400,"アプリの順番を確認してください");
      const available=(await env.DB.prepare("SELECT id FROM apps WHERE enabled=1").all<{id:string}>()).results;
      const allowed:string[]=[];
      for(const app of available)if(await appAllowed(env,user.id,app.id))allowed.push(app.id);
      requireValue(data.app_ids.length===allowed.length && data.app_ids.every((id:string)=>allowed.includes(id)),409,"アプリ一覧が変わりました。HOMEを開き直してください");
      if(allowed.length)await env.DB.batch(data.app_ids.map((id:string,position:number)=>env.DB.prepare("INSERT INTO user_apps(user_id,app_id,visible,position) VALUES(?,?,1,?) ON CONFLICT(user_id,app_id) DO UPDATE SET position=excluded.position").bind(user.id,id,position)));
      return json({ok:true});
    }
    if(path==="/api/home/preset")throw new Failure(410,"HOMEの「HOMEを編集」から表示するアプリを選んでください。現在の表示設定は維持されています");
    if (path.startsWith("/api/home/") && method === "PUT") {
      const appId = path.slice("/api/home/".length);
      requireValue(
        await appAllowed(env, user.id, appId),
        403,
        "このアプリは利用できません",
      );
      const data = await body(request);
      requireValue(
        typeof data.visible === "boolean",
        400,
        "表示設定を確認してください",
      );
      await env.DB.prepare(
        "INSERT INTO user_apps(user_id,app_id,visible,position) VALUES (?,?,?,COALESCE((SELECT position FROM apps WHERE id=?),0)) ON CONFLICT(user_id,app_id) DO UPDATE SET visible=excluded.visible",
      )
        .bind(user.id, appId, data.visible ? 1 : 0, appId)
        .run();
      return json({ ok: true });
    }
    if (path === "/api/invitations" && method === "POST") {
      const data = await body(request),
        groupId = name(data.group_id);
      requireValue(
        await env.DB.prepare(
          "SELECT 1 FROM memberships m JOIN groups g ON g.id=m.group_id WHERE m.user_id=? AND m.group_id=? AND m.role IN ('owner','admin') AND (g.kind='household' OR ?='operator')",
        )
          .bind(user.id, groupId, user.platform_role)
          .first(),
        403,
        "このグループに招待できません",
      );
      const childId = data.child_id ? name(data.child_id) : null;
      if (childId)
        requireValue(
          await env.DB.prepare(
            "SELECT 1 FROM children WHERE id=? AND household_id=? AND user_id IS NULL",
          )
            .bind(childId, groupId)
            .first(),
          400,
          "子どもの登録を確認してください",
        );
      const token = randomToken(),
        id = crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO invitations(id,token_hash,issued_by,group_id,expires_at,created_at,child_id) VALUES (?,?,?,?,?,?,?)",
      )
        .bind(
          id,
          await digest(token),
          user.id,
          groupId,
          now + 7 * 86400,
          now,
          childId,
        )
        .run();
      return json({ id, invitation: token, expires_at: now + 7 * 86400 }, 201);
    }
    if (path.startsWith("/api/invitations/") && method === "DELETE") {
      requireValue(await env.DB.prepare("SELECT 1 FROM invitations i JOIN memberships m ON m.group_id=i.group_id JOIN groups g ON g.id=i.group_id WHERE i.id=? AND i.issued_by=? AND m.user_id=? AND m.role IN ('owner','admin') AND (g.kind='household' OR ?='operator')").bind(path.slice("/api/invitations/".length),user.id,user.id,user.platform_role).first(),403,"この招待は取り消せません");
      await env.DB.prepare(
        "UPDATE invitations SET revoked_at=? WHERE id=? AND issued_by=?",
      )
        .bind(now, path.slice("/api/invitations/".length), user.id)
        .run();
      return json({ ok: true });
    }
    if (path === "/api/sessions" && method === "GET") {
      const result = await env.DB.prepare(
        "SELECT id,device_name,created_at,last_seen_at,expires_at FROM sessions WHERE user_id=? AND revoked_at IS NULL AND expires_at>? ORDER BY created_at DESC",
      )
        .bind(user.id, now)
        .all();
      return json({ current: s.id, sessions: result.results });
    }
    if (path === "/api/children" && method === "GET") {
      const result = await env.DB.prepare(
        "SELECT c.id,c.household_id,c.display_name,c.user_id,u.login_name FROM children c LEFT JOIN users u ON u.id=c.user_id JOIN memberships m ON m.group_id=c.household_id WHERE m.user_id=? AND m.role IN ('owner','admin')",
      )
        .bind(user.id)
        .all();
      return json(result.results);
    }
    if (path === "/api/children/move-account" && method === "POST") {
      const data = await body(request);
      try {
        await env.DB.prepare("INSERT INTO child_account_moves(id,source_child_id,target_child_id,user_id,actor_id,created_at) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),name(data.source_child_id),name(data.target_child_id),name(data.user_id),user.id,now).run();
      } catch (e) {
        if (String(e).includes('invalid child account move')) throw new Failure(409,"変更できません。同じ家庭の未登録プロフィールを選んでください。通帳の取込後や時間割の登録後は個別確認が必要です");
        throw e;
      }
      return json({ok:true,login_required:true});
    }
    if (path === "/api/children/accounts" && method === "GET") {
      const result = await env.DB.prepare("SELECT u.id,u.login_name,u.display_name,m.group_id household_id FROM users u JOIN memberships m ON m.user_id=u.id WHERE u.active=1 AND m.role='member' AND EXISTS(SELECT 1 FROM memberships a WHERE a.group_id=m.group_id AND a.user_id=? AND a.role IN ('owner','admin')) AND NOT EXISTS(SELECT 1 FROM children c WHERE c.user_id=u.id) ORDER BY u.login_name").bind(user.id).all();
      return json(result.results);
    }
    if (path.startsWith("/api/children/") && path.endsWith("/account") && method === "PUT") {
      const childId = path.slice("/api/children/".length, -"/account".length);
      const data = await body(request), target = name(data.user_id);
      const child = await env.DB.prepare("SELECT c.household_id,c.user_id FROM children c JOIN memberships m ON m.group_id=c.household_id WHERE c.id=? AND m.user_id=? AND m.role IN ('owner','admin')").bind(childId,user.id).first<{household_id:string;user_id:string|null}>();
      requireValue(child,403,"この子どもの連携は変更できません");
      requireValue(!child.user_id,409,"すでにアカウントが連携されています");
      const results = await env.DB.batch([
        env.DB.prepare("UPDATE children SET user_id=? WHERE id=? AND user_id IS NULL AND EXISTS(SELECT 1 FROM users u JOIN memberships m ON m.user_id=u.id WHERE u.id=? AND u.active=1 AND m.group_id=children.household_id AND m.role='member') AND NOT EXISTS(SELECT 1 FROM children c WHERE c.user_id=?)").bind(target,childId,target,target),
        env.DB.prepare("UPDATE invitations SET revoked_at=? WHERE child_id=? AND consumed_by IS NULL AND revoked_at IS NULL AND EXISTS(SELECT 1 FROM children WHERE id=? AND user_id=?)").bind(now,childId,childId,target),
      ]);
      requireValue(results[0].meta.changes>0,409,"同じ家庭の未連携アカウントを選んでください");
      return json({ok:true});
    }
    if (path === "/api/children" && method === "POST") {
      const data = await body(request),
        groupId = name(data.household_id),
        display = name(data.display_name);
      requireValue(
        await env.DB.prepare(
          "SELECT 1 FROM memberships m JOIN groups g ON g.id=m.group_id WHERE m.user_id=? AND m.group_id=? AND g.kind='household' AND m.role IN ('owner','admin')",
        )
          .bind(user.id, groupId)
          .first(),
        403,
        "この家庭には登録できません",
      );
      const id = crypto.randomUUID();
      await env.DB.prepare(
        "INSERT INTO children(id,household_id,display_name) VALUES (?,?,?)",
      )
        .bind(id, groupId, display)
        .run();
      return json({ id }, 201);
    }
    if (path.startsWith("/api/sessions/") && method === "DELETE") {
      const target = path.slice("/api/sessions/".length);
      await env.DB.prepare(
        "UPDATE sessions SET revoked_at=? WHERE id=? AND user_id=?",
      )
        .bind(now, target, user.id)
        .run();
      return json({ ok: true });
    }
    if (path.startsWith("/media/") && ["GET", "HEAD"].includes(method)) {
      const file = await env.DB.prepare(
        "SELECT * FROM private_files WHERE id=?",
      )
        .bind(path.slice("/media/".length))
        .first<{
          resource_id: string;
          object_key: string;
          content_type: string;
        }>();
      requireValue(
        file && (await canRead(env, user.id, file.resource_id)),
        404,
        "ファイルが見つかりません",
      );
      requireValue(
        [
          "image/png",
          "image/jpeg",
          "image/webp",
          "image/gif",
          "video/mp4",
          "video/webm",
        ].includes(file.content_type),
        415,
        "このファイル形式は配信できません",
      );
      const object = await env.PRIVATE_FILES.get(file.object_key);
      requireValue(object, 404, "ファイルが見つかりません");
      return new Response(method === "HEAD" ? null : object.body, {
        headers: {
          ...headers,
          "Content-Type": file.content_type,
          "Content-Disposition": "inline",
        },
      });
    }
  }
  if (path.startsWith("/api/") || path.startsWith("/media/"))
    throw new Failure(404, "見つかりません");
  if(path==='/apps/household-budget'||path.startsWith('/apps/household-budget/')){
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    if(!await appAllowed(env,s.user_id,'household-budget'))return new Response(method==='HEAD'?null:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>家計管理の利用確認</title><body><main><h1>家計管理を開けません</h1><p>現在ログインしているアカウントには、家計管理の利用登録がありません。</p><p>「我が家」でご本人のアカウントにログインしているか確認してください。</p><a href="/">我が家へ戻る</a></main></body></html>',{status:403,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    if(path==='/apps/household-budget')return new Response(null,{status:303,headers:{...headers,Location:'/apps/household-budget/'}});
    const file=path.slice('/apps/household-budget/'.length)||'index.html';
    requireValue(['index.html','app.js','style.css','daily-spending.js','card-csv.js','transactions.js','purchase-list.js','home-view.js',
      'expense-preview/index.html','expense-preview/expense.js','expense-preview/expense.css'].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);assetUrl.pathname='/apps/household-budget/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const h=new Headers(response.headers);for(const [key,value] of Object.entries(headers))h.set(key,value);
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:h});
  }
  if(path==='/apps/body-calendar'||path.startsWith('/apps/body-calendar/')){
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    requireValue(await appAllowed(env,s.user_id,'body-calendar'),403,'このアプリは利用できません');
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    if(path==='/apps/body-calendar')return new Response(null,{status:303,headers:{...headers,Location:'/apps/body-calendar/'}});
    const file=path.slice('/apps/body-calendar/'.length)||'index.html';
    requireValue(['index.html','app.js','style.css'].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);assetUrl.pathname='/apps/body-calendar/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);for(const [key,value]of Object.entries(headers))protectedHeaders.set(key,value);
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  if(path==='/apps/dining-prices'||path.startsWith('/apps/dining-prices/')){
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    requireValue(await appAllowed(env,s.user_id,'dining-prices'),403,'このアプリは利用できません');
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    if(path==='/apps/dining-prices')return new Response(null,{status:303,headers:{...headers,Location:'/apps/dining-prices/'}});
    const file=path.slice('/apps/dining-prices/'.length)||'index.html';
    requireValue(['index.html','app.js','calculator.js','order.js','plates.js','style.css','menu.html','menu.css','menu.js','menu-data.js'].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);assetUrl.pathname='/apps/dining-prices/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);for(const [key,value]of Object.entries(headers))protectedHeaders.set(key,value);
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  if (path === '/apps/osekkai' || path.startsWith('/apps/osekkai/')) {
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    const event=url.searchParams.get('event')||'';
    const isEvent=/^[a-f0-9-]{36}$/.test(event);
    const isOpen=path==='/apps/osekkai/open';
    const login='/login'+(isEvent?'?osekkai='+event+'&open='+Number(isOpen):'');
    if(!s) return new Response(null,{status:303,headers:{...headers,Location:login}});
    if(isOpen){
      const result=await osekkaiOpen(env.DB,s.user_id,event,(id,app)=>appAllowed(env,id,app));
      if(result.status!==404)return result;
      return new Response(method==='HEAD'?null:'<!doctype html><html lang="ja"><meta charset="utf-8"><title>おせっかい通知</title><main><h1>この通知を開けません</h1><p>通知を受け取ったアカウントで開いてください。</p><a href="'+login.replaceAll('&','&amp;')+'">受け取ったアカウントでログイン</a></main>',{status:404,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
    }
    if(path==='/apps/osekkai') return new Response(null,{status:303,headers:{...headers,Location:'/apps/osekkai/'}});
    const file=path.slice('/apps/osekkai/'.length)||'index.html';
    requireValue(['index.html','app.js','style.css'].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);
    assetUrl.pathname='/apps/osekkai/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const resultHeaders=new Headers(response.headers);
    for(const [key,value] of Object.entries(headers))resultHeaders.set(key,value);
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:resultHeaders});
  }
  if (path === '/apps/school-prep' || path.startsWith('/apps/school-prep/')) {
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    requireValue(await appAllowed(env,s.user_id,'school-prep'),403,'このアプリは利用できません');
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    if(path==='/apps/school-prep')return new Response(null,{status:303,headers:{...headers,Location:'/apps/school-prep/'}});
    const file=path.slice('/apps/school-prep/'.length)||'index.html';
    requireValue(['index.html','app.js','style.css','weekly-core.js','timetable-link.js'].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);assetUrl.pathname='/apps/school-prep/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);for(const [key,value]of Object.entries(headers))protectedHeaders.set(key,value);
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  if (path === '/apps/good-deeds' || path.startsWith('/apps/good-deeds/')) {
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    requireValue(await appAllowed(env,s.user_id,'good-deeds'),403,'このアプリは利用できません');
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    if(path==='/apps/good-deeds')return new Response(null,{status:303,headers:{...headers,Location:'/apps/good-deeds/'}});
    const file=path.slice('/apps/good-deeds/'.length)||'index.html';
    requireValue(['index.html','app.js','style.css'].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);assetUrl.pathname='/apps/good-deeds/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);for(const [key,value]of Object.entries(headers))protectedHeaders.set(key,value);
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  if (path === '/apps/daily-kanji' || path.startsWith('/apps/daily-kanji/')) {
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    requireValue(await appAllowed(env,s.user_id,'daily-kanji'),403,'このアプリは利用できません');
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    if(path==='/apps/daily-kanji')return new Response(null,{status:303,headers:{...headers,Location:'/apps/daily-kanji/'}});
    const file=path.slice('/apps/daily-kanji/'.length)||'index.html';
    requireValue(['index.html','app.js','style.css','catalog.json','licenses.txt',...Array.from({length:6},(_,i)=>'strokes-'+(i+1)+'.json')].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);assetUrl.pathname='/apps/daily-kanji/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);for(const [key,value]of Object.entries(headers))protectedHeaders.set(key,value);
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  if (path === '/apps/family-tree' || path.startsWith('/apps/family-tree/')) {
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    requireValue(await appAllowed(env,s.user_id,'family-tree'),403,'このアプリは利用できません');
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    const file=path.replace(/^\/apps\/family-tree\/?/,'')||'index.html';
    requireValue(['index.html','app.js','kinship.js','style.css'].includes(file),404,'見つかりません');
    const assetUrl=new URL(url);assetUrl.pathname='/apps/family-tree/'+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);
    for(const [key,value]of Object.entries(headers))protectedHeaders.set(key,value);
    protectedHeaders.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  if (path === "/apps/calendar" || path === "/apps/calendar/") {
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:"/login"}});
    requireValue(await appAllowed(env,s.user_id,"calendar"),403,"このアプリは利用できません");
    requireValue(["GET","HEAD"].includes(method),405,"この操作はできません");
    const assetUrl=new URL(request.url); assetUrl.pathname="/calendar.html";
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    return new Response(method==="HEAD"?null:response.body,{status:response.status,headers:{...headers,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}});
  }
  if (path === "/apps/kidney" || path.startsWith("/apps/kidney/")) {
    if (!s) return new Response(null,{status:303,headers:{...headers,"X-Kidney-Version":"20261004-family-v1",Location:"/login"}});
    requireValue(await appAllowed(env,s.user_id,"kidney"),403,"このアプリは利用できません");
    requireValue(["GET","HEAD"].includes(method),405,"この操作はできません");
    const file=path.replace(/^\/apps\/kidney\/?/,"")||"index.html";
    requireValue(["index.html","app.js","styles.css","foods-book.js","shape-fill-gauge.js"].includes(file),404,"見つかりません");
    const assetUrl=new URL(url);assetUrl.pathname="/apps/kidney/"+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);
    for(const [key,value] of Object.entries(headers))protectedHeaders.set(key,value);
    protectedHeaders.set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    protectedHeaders.set("X-Kidney-Version","20261004-family-v1");
    return new Response(method==="HEAD"?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  if (path === "/apps/passbook" || path.startsWith("/apps/passbook/")) {
    if (!s) return new Response(null, {status:303,headers:{...headers,"X-Passbook-Version":"20261004-reward-images",Location:"/login"}});
    requireValue(await appAllowed(env,s.user_id,"passbook"),403,"このアプリは利用できません");
    requireValue(["GET","HEAD"].includes(method),405,"この操作はできません");
    const file=path.replace(/^\/apps\/passbook\/?/,"")||"index.html";
    requireValue(["index.html","app.js","style.css","book.html","book.js","book-core.js","book.css"].includes(file),404,"見つかりません");
    const assetUrl=new URL(url);assetUrl.pathname="/apps/passbook/"+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);
    protectedHeaders.set("X-Passbook-Version","20261004-reward-images");
    for(const [key,value] of Object.entries(headers))protectedHeaders.set(key,value);
    protectedHeaders.set("Content-Security-Policy",headers["Content-Security-Policy"].replace("img-src 'self'","img-src 'self' data: blob:"));
    return new Response(method==="HEAD"?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  // The launcher is HOME-session protected. Its setup secret stays only in this browser.
  if (path === "/apps/play-agreement" || path.startsWith("/apps/play-agreement/")) {
    if (!s) return new Response(null, {status:303,headers:{...headers,Location:"/login"}});
    requireValue(await appAllowed(env,s.user_id,"play-agreement"),403,"このアプリは利用できません");
    requireValue(["GET","HEAD"].includes(method),405,"この操作はできません");
    if (path === "/apps/play-agreement") return new Response(null,{status:303,headers:{...headers,Location:"/apps/play-agreement/"}});
    const file=path.replace(/^\/apps\/play-agreement\/?/,"")||"index.html";
    requireValue(["index.html","app.js","style.css"].includes(file),404,"見つかりません");
    const assetUrl=new URL(url);assetUrl.pathname="/apps/play-agreement/"+file;
    const response=await env.ASSETS.fetch(new Request(assetUrl,{method}));
    const protectedHeaders=new Headers(response.headers);
    for(const [key,value] of Object.entries(headers))protectedHeaders.set(key,value);
    protectedHeaders.set("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    return new Response(method==="HEAD"?null:response.body,{status:response.status,headers:protectedHeaders});
  }
  // Muscle app assets remain behind the same personal session and grant as its data API.
  if (path === "/apps/muscle-bank" || path.startsWith("/apps/muscle-bank/")) {
    if (!s) return new Response(null, {status:303, headers:{...headers, "X-Muscle-Bank-Version":"20261004-daily-draw", Location:"/login"}});
    requireValue(await appAllowed(env, s.user_id, "muscle-bank"), 403, "このアプリは利用できません");
    requireValue(["GET", "HEAD"].includes(method), 405, "この操作はできません");
    if (path === "/apps/muscle-bank") return new Response(null, {status:303,headers:{...headers,Location:"/apps/muscle-bank/"}});
    const allowed = new Set(["index.html","app.js","style.css","model.js","storage.js","config.js","icon.svg","manifest.webmanifest"]);
    const file = path.replace(/^\/apps\/muscle-bank\/?/, "") || "index.html";
    requireValue(allowed.has(file), 404, "見つかりません");
    const assetUrl = new URL(url); assetUrl.pathname = "/apps/muscle-bank/" + file;
    const response = await env.ASSETS.fetch(new Request(assetUrl, {method}));
    const protectedHeaders = new Headers(response.headers);
    protectedHeaders.set("X-Muscle-Bank-Version", "20261004-daily-draw");
    for (const [key,value] of Object.entries(headers)) protectedHeaders.set(key,value);
    protectedHeaders.set("Content-Security-Policy", headers["Content-Security-Policy"].replace("img-src 'self'", "img-src 'self' data: blob:"));
    return new Response(method === "HEAD" ? null : response.body, {status:response.status,headers:protectedHeaders});
  }
  if(path==='/apps/notification'||path.startsWith('/apps/notification/')){
    if(!s)return new Response(null,{status:303,headers:{...headers,Location:'/login'}});
    requireValue(await appAllowed(env,s.user_id,'notification'),403,'このアプリは利用できません');
    requireValue(['GET','HEAD'].includes(method),405,'この操作はできません');
    if(path==='/apps/notification')return new Response(null,{status:303,headers:{...headers,Location:'/apps/notification/'}});
    const file=path.replace(/^\/apps\/notification\/?/,'')||'index.html';requireValue(['index.html','app.js'].includes(file),404,'見つかりません');
    const asset=new URL(url);asset.pathname='/apps/notification/'+file;const response=await env.ASSETS.fetch(new Request(asset,{method}));const h=new Headers(response.headers);for(const [k,v] of Object.entries(headers))h.set(k,v);return new Response(method==='HEAD'?null:response.body,{status:response.status,headers:h});
  }
  // Only this explicit asset allowlist is public. Protected app paths do not fall through to static files.
  const publicPaths = [
    "/login",
    "/setup",
    "/register",
    "/join",
    "/groups",
    "/app.js",
    "/style.css",
    "/manifest.webmanifest",
    "/icon.svg",
    "/home-icon-192.png",
    "/home-icon-512.png",
  ];
  if(path==="/groups"&&!s)return new Response(null,{status:303,headers:{...headers,Location:"/login"}});
  if (!publicPaths.includes(path)) {
    if (!s)
      return new Response(null, {
        status: 303,
        headers: { ...headers, Location: "/login" },
      });
    if (path !== "/")
      throw new Failure(404, "このアプリはまだ移行されていません");
  }
  requireValue(["GET", "HEAD"].includes(method), 405, "この操作はできません");
  const assetUrl = new URL(url);
  if (["/", "/login", "/setup", "/register", "/join", "/groups"].includes(path))
    assetUrl.pathname = "/index.html";
  const response = await env.ASSETS.fetch(new Request(assetUrl, { method }));
  const resultHeaders = new Headers(response.headers);
  for (const [key, value] of Object.entries(headers))
    resultHeaders.set(key, value);
  return new Response(response.body, {
    status: response.status,
    headers: resultHeaders,
  });
}
export default {
  async fetch(request: Request, env: HomeEnv): Promise<Response> {
    let stage = "request";
    try {
      const mounted = await mountedHome(request, normalized => route(normalized, env, (value) => { stage = value; }));
      if (mounted) return mounted;
      return await route(request, env, (value) => { stage = value; });
    } catch (error) {
      if (error instanceof Failure || error instanceof FamilyFailure)
        return json({ error: error.message }, error.status);
      // Never log request bodies, cookies, invitation tokens or names.
      console.error(
        JSON.stringify({
          event: "home_request_failed",
          stage,
          reason: error instanceof Error
            ? /no such table/i.test(error.message) ? "database_missing_table"
            : /no such column/i.test(error.message) ? "database_missing_column"
            : /D1_|SQLITE/i.test(error.message) ? "database_error"
            : /iteration/i.test(error.message) ? "crypto_iteration_error"
            : /not implemented|not supported|unsupported/i.test(error.message) ? "unsupported_operation"
            : /undefined|null/i.test(error.message) ? "missing_value"
            : "unexpected_error"
            : "unexpected_error",
          path: new URL(request.url).pathname,
        }),
      );
      if (
        error instanceof Error &&
        /UNIQUE constraint failed/.test(error.message)
      )
        return json({ error: "登録済みのIDか、使用済みの招待です" }, 409);
      return json(
        { error: "処理できませんでした。しばらくしてから再試行してください" },
        500,
      );
    }
  },
  async scheduled(_event: ScheduledController, env: HomeEnv) {
    // Budget schedule is opt-in and creates plans only, never payments.
    try{await runBudgetSchedules(env,_event.scheduledTime);}catch{console.error(JSON.stringify({event:'budget_schedule_failed'}));}
    try{await deliverBudgetCalendar(env);}catch{console.error(JSON.stringify({event:'budget_calendar_sync_failed'}));}
    // Financial jobs retry hourly on JST day 1. Existing maintenance keeps its original schedule.
    try{await runCashAutomation(env,_event.scheduledTime);}catch{console.error(JSON.stringify({event:'passbook_financial_schedule_failed'}));}
    try{await deliverGiftNotifications(env);}catch{console.error(JSON.stringify({event:'passbook_gift_notification_retry_failed'}));}
    if(_event.cron === '5 * * * *')return;
    const households=(await env.DB.prepare("SELECT a.household_id,(SELECT m.user_id FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.group_id=a.household_id AND m.role IN ('owner','admin') AND u.active=1 ORDER BY CASE m.role WHEN 'owner' THEN 0 ELSE 1 END LIMIT 1) actor FROM passbook_activation a").all<{household_id:string;actor:string|null}>()).results;
    for(const h of households)if(h.actor)await advanceChores(env,h.household_id,h.actor);
    const now = Math.floor(Date.now() / 1000);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM auth_attempts WHERE expires_at<?").bind(now),
      env.DB.prepare(
        "DELETE FROM sessions WHERE expires_at<? OR revoked_at<?",
      ).bind(now, now - 30 * 86400),
    ]);
  },
} satisfies ExportedHandler<HomeEnv>;







