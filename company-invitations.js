import { authenticatedAccount } from "./owner-auth.js";

const MAX_INVITE_TTL_HOURS = 24 * 14;
const DEFAULT_INVITE_TTL_HOURS = 72;
export async function handleCompanyInvitations(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const publicPaths = ["/api/company/auth/register", "/api/company/auth/register/verify", "/api/company/auth/login", "/api/company/auth/setup/start", "/api/company/auth/setup/verify", "/api/company/auth/recovery/start", "/api/company/auth/recovery/complete"];
  const accountPaths = ["/api/company/auth/me", "/api/company/auth/logout", "/api/company/layout-labels"];
  const isInvitationIdPath = /^\/api\/company\/invitations\/[0-9a-f-]{36}(?:\/revoke)?$/i.test(path);
  const isMemberPermissionPath = /^\/api\/company\/members\/[0-9a-f-]{36}\/permissions$/i.test(path);
  const isMemberRemovalPath = /^\/api\/company\/members\/[0-9a-f-]{36}$/i.test(path);
  const isMembersPath = path === "/api/company/members";
  if (!publicPaths.includes(path) && !accountPaths.includes(path) && !["/api/company/invitations", "/api/company/invitations/accept"].includes(path) && !isInvitationIdPath && !isMemberPermissionPath && !isMemberRemovalPath && !isMembersPath) return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });
  const db = env.DAGA_APP_DB;
  if (!db) return json(env, { error: "application_database_not_configured" }, 503);
  if (path === "/api/company/auth/register" && request.method === "POST") return registerStart(request, env, db);
  if (path === "/api/company/auth/register/verify" && request.method === "POST") { try { return await registerVerify(request, env, db); } catch (error) { console.error("company_invitation_register_verify_failed", error instanceof Error ? error.name : "unknown_error", error instanceof Error ? error.message.slice(0, 240) : "unknown"); return json(env, { error: "account_registration_unexpected_failure", ...(url.hostname === "daga-app-staging.dagamobile10.workers.dev" ? { diagnostic: error instanceof Error ? error.message.slice(0, 240) : "unknown_error" } : {}) }, 500); } }
  if (path === "/api/company/auth/login" && request.method === "POST") return companyLoginStart(request, env, db);
  if (path === "/api/company/auth/setup/start" && request.method === "POST") return companySetupStart(request, env, db);
  if (path === "/api/company/auth/setup/verify" && request.method === "POST") {
    try {
      return await companySetupVerify(request, env, db);
    } catch (error) {
      console.error("company_setup_verify_failed", error instanceof Error ? error.name : "unknown_error", error instanceof Error ? error.message.slice(0, 240) : "unknown");
      return json(env, {
        error: "company_account_setup_failed",
        ...(url.hostname === "daga-app-staging.dagamobile10.workers.dev"
          ? { diagnostic: error instanceof Error ? error.message.slice(0, 240) : "unknown_error" }
          : {})
      }, 500);
    }
  }
  if (path === "/api/company/auth/recovery/start" && request.method === "POST") return companyRecoveryStart(request, env, db);
  if (path === "/api/company/auth/recovery/complete" && request.method === "POST") return companyRecoveryComplete(request, env, db);
  // Company portal APIs must authenticate approved company accounts without
  // requiring an active paid entitlement merely to load their membership,
  // invitations, or account settings. Paid features remain gated by ledgerEnabled.
  const account = await authenticatedCompanyPortalAccount(request, db);
  if (!account) return json(env, { error: "authenticated_account_required" }, 401);
  if (account.status !== "approved" || account.role === "program_owner") return json(env, { error: "active_company_account_required" }, 403);
  if (path === "/api/company/auth/me" && request.method === "GET") return companyAccountMe(env, db, account);
  if(path==="/api/company/layout-labels"&&request.method==="PUT"){
    const body=await safeJson(request);
    if(!body)return json(env,{error:"invalid_json"},400);
    const storeId=String(body.storeId||"").trim(),targetKey=String(body.targetKey||"").trim(),displayName=String(body.displayName||"").trim().slice(0,80);
    if(!/^[a-f0-9-]{36}$/i.test(storeId)||! /^(column|entry):[A-Za-z0-9_-]{3,120}$/.test(targetKey)||!displayName)return json(env,{error:"invalid_store_label"},400);
    const store=await db.prepare("SELECT id,owner_account_id FROM daga_stores WHERE id=? AND status='approved'").bind(storeId).first();
    if(!store||account.role!=="store_owner"||store.owner_account_id!==account.id)return json(env,{error:"company_owner_required"},403);
    const now=new Date().toISOString();
    await db.prepare("INSERT INTO daga_store_layout_labels (id,store_id,target_key,display_name,updated_by,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(store_id,target_key) DO UPDATE SET display_name=excluded.display_name,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(crypto.randomUUID(),storeId,targetKey,displayName,account.id,now).run();
    await audit(db,account.id,"company_layout_label_updated","daga_store_layout_labels",storeId,{targetKey});
    return json(env,{ok:true,storeId,targetKey,displayName});
  }
  if(path==="/api/company/layout-labels"&&request.method==="GET"){
    const storeId=String(url.searchParams.get("storeId")||"").trim();
    if(!storeId)return json(env,{error:"storeId_required"},400);
    const store=await db.prepare("SELECT id,owner_account_id FROM daga_stores WHERE id=? AND status='approved'").bind(storeId).first();
    if(!store)return json(env,{error:"company_not_found"},404);
    const owns=account.role==="store_owner"&&store.owner_account_id===account.id;
    const member=owns?null:await db.prepare("SELECT id FROM daga_store_memberships WHERE store_id=? AND account_id=? AND status='active' LIMIT 1").bind(storeId,account.id).first();
    if(!owns&&!member)return json(env,{error:"company_membership_required"},403);
    const rows=await db.prepare("SELECT target_key,display_name FROM daga_store_layout_labels WHERE store_id=? ORDER BY target_key").bind(storeId).all();
    return json(env,{ok:true,labels:Object.fromEntries((rows.results||[]).map(x=>[x.target_key,x.display_name]))});
  }

  if (path === "/api/company/auth/logout" && request.method === "POST") return companyAccountLogout(request, env, db);

  try {
    if (path === "/api/company/invitations" && request.method === "POST") return createInvitation(request, env, db, account);
    const permissionRoute = path.match(/^\/api\/company\/members\/([0-9a-f-]{36})\/permissions$/i);
    if (permissionRoute && request.method === "PATCH") return updateMemberPermissions(request, env, db, account, permissionRoute[1]);
    const memberRemoval = path.match(/^\/api\/company\/members\/([0-9a-f-]{36})$/i);
    if (memberRemoval && request.method === "DELETE") return removeCompanyMember(request, env, db, account, memberRemoval[1]);
    if (path === "/api/company/invitations" && request.method === "GET") return listInvitations(url, db, account);
    if (path === "/api/company/invitations" && request.method === "DELETE") return clearInvitations(request, db, account);
    if (isMembersPath && request.method === "GET") return listCompanyMembers(url, env, db, account);
    if (path === "/api/company/invitations/accept" && request.method === "POST") return acceptInvitation(request, env, db, account);
    const revoke = path.match(/^\/api\/company\/invitations\/([0-9a-f-]{36})\/revoke$/i);
    if (revoke && request.method === "POST") return revokeInvitation(db, account, revoke[1]);
    if (/^\/api\/company\/invitations\/[0-9a-f-]{36}$/i.test(path) && request.method === "DELETE") {
      return deleteInvitation(db, account, path.split("/").filter(Boolean).at(-1));
    }
    return json(env, { error: "method_not_allowed" }, 405);
  } catch (_) {
    return json(env, { error: "invitation_request_failed" }, 500);
  }
}


const COMPANY_PERMISSION_KEYS = ["inviteEmployees","manageUsers","manageInventory","viewReports","useSmartAssistant","useLiveDaga"];

async function authenticatedCompanyPortalAccount(request, db) {
  const header = String(request.headers.get("Authorization") || "");
  const match = header.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : "";
  if (!token) return null;
  const tokenHash = await sha256(token);
  const now = new Date().toISOString();
  const account = await db.prepare("SELECT a.id,a.public_id,a.display_name,a.role,a.status,a.email,a.store_id FROM daga_auth_sessions s JOIN daga_accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND s.expires_at>? AND a.status='approved' LIMIT 1").bind(tokenHash, now).first();
  if (!account) return null;
  if (account.role === "store_owner") {
    const store = await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_account_id=? AND status='approved' AND owner_list_removed_at IS NULL LIMIT 1").bind(account.store_id, account.id).first();
    if (!store) return null;
  } else if (account.role === "manager" || account.role === "employee") {
    const member = await db.prepare("SELECT m.store_id FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=? AND m.status='active' AND s.status='approved' AND s.owner_list_removed_at IS NULL LIMIT 1").bind(account.id).first();
    if (!member) return null;
    account.store_id = member.store_id;
  } else return null;
  await db.prepare("UPDATE daga_auth_sessions SET last_seen_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(now, tokenHash).run();
  return account;
}

async function companyAccountMe(env, db, account) {
  const now = new Date().toISOString();
  const owned = await db.prepare("SELECT s.id,s.public_id,s.display_name,s.contact_phone,s.status,'store_owner' AS role FROM daga_stores s WHERE s.owner_account_id=? AND s.status='approved' AND s.owner_list_removed_at IS NULL ORDER BY s.created_at DESC").bind(account.id).all();
  const memberships = await db.prepare("SELECT s.id,s.public_id,s.display_name,s.contact_phone,s.status,m.role,m.permissions_json,m.status AS membership_status FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=? AND m.status='active' AND s.status='approved' AND s.owner_list_removed_at IS NULL ORDER BY s.display_name").bind(account.id).all();
  const rawCompanies = [
    ...(owned.results || []).map(row => ({ id: row.id, publicId: row.public_id || null, displayName: row.display_name, status: row.status, role: row.role, contactPhone: row.contact_phone || "", permissions: {} })),
    ...(memberships.results || []).map(row => {
      let stored = {};
      try { stored = JSON.parse(row.permissions_json || "{}"); } catch (_) {}
      const permissions = {};
      for (const key of COMPANY_PERMISSION_KEYS) permissions[key] = stored[key] === true;
      return { id: row.id, publicId: row.public_id || null, displayName: row.display_name, status: row.status, role: row.role, contactPhone: row.contact_phone || "", permissions };
    })
  ];
  const companies = await Promise.all(rawCompanies.map(async company => {
    const [storeEntitlement, liveEntitlement, liveWordBalance] = await Promise.all([
      db.prepare("SELECT p.name,p.features_json FROM daga_entitlements e LEFT JOIN daga_plan_orders o ON o.id=e.order_id LEFT JOIN daga_plans p ON p.id=o.plan_id WHERE (e.store_id=? OR (e.store_id IS NULL AND e.account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?))) AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>? ORDER BY e.starts_at DESC,e.created_at DESC LIMIT 1").bind(company.id, company.id, now, now).first(),
      db.prepare("SELECT id FROM daga_entitlements WHERE store_id=? AND service='live_daga' AND status='active' AND starts_at<=? AND expires_at>? ORDER BY starts_at DESC,created_at DESC LIMIT 1").bind(company.id, now, now).first(),
      db.prepare("SELECT COALESCE(SUM(CASE WHEN event_type IN ('credit','adjustment','refund') THEN words ELSE -words END),0) AS remaining FROM daga_live_word_ledger WHERE store_id=?").bind(company.id).first()
    ]);
    let features = {};
    try { features = JSON.parse(storeEntitlement?.features_json || "{}"); if (!features || typeof features !== "object" || Array.isArray(features)) features = {}; } catch (_) {}
    const remainingWords = Number(liveWordBalance?.remaining || 0);
    const storeEnabled = Boolean(storeEntitlement);
    return { ...company, ledgerEnabled: storeEnabled, smartAssistantEnabled: storeEnabled, historyEnabled: storeEnabled, liveDagaEnabled: remainingWords > 0, liveWordsRemaining: remainingWords };
  }));
  return json(env, { ok: true, account: { id: account.id, publicId: account.public_id || null, displayName: account.display_name, role: account.role, status: account.status, emailMasked: maskCompanyEmail(account.email) }, companies });
}

async function listCompanyMembers(url, env, db, account) {
  const storeId = String(url.searchParams.get("storeId") || "").trim();
  if (!storeId) return json(env, { error: "storeId_required" }, 400);
  const store = await db.prepare("SELECT id,owner_account_id,status FROM daga_stores WHERE id=? LIMIT 1").bind(storeId).first();
  if (!store || store.status !== "approved" || store.owner_account_id !== account.id || account.role !== "store_owner") return json(env, { error: "company_owner_required" }, 403);
  const rows = await db.prepare("SELECT a.id AS accountId,a.display_name AS displayName,a.email,m.role,m.permissions_json AS permissionsJson FROM daga_store_memberships m JOIN daga_accounts a ON a.id=m.account_id WHERE m.store_id=? AND m.status='active' AND m.role IN ('manager','employee') ORDER BY m.role,a.display_name").bind(storeId).all();
  const members = (rows.results || []).map(row => {
    let stored = {};
    try { stored = JSON.parse(row.permissionsJson || "{}"); } catch (_) {}
    return { accountId: row.accountId, displayName: row.displayName || "", emailMasked: maskCompanyEmail(row.email), role: row.role, permissions: safeStoredPermissions(stored, row.role) };
  });
  return json(env, { ok: true, members });
}

async function removeCompanyMember(request, env, db, account, memberAccountId) {
  const body = await safeJson(request);
  const storeId = String(body?.storeId || "").trim();
  if (!/^[a-f0-9-]{36}$/i.test(storeId)) return json(env,{error:"store_id_required"},400);
  const store = await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_account_id=? AND status='approved'").bind(storeId,account.id).first();
  if (!store || account.role !== "store_owner") return json(env,{error:"company_owner_required"},403);
  const member = await db.prepare("SELECT role,status FROM daga_store_memberships WHERE store_id=? AND account_id=?").bind(storeId,memberAccountId).first();
  if (!member || !["manager","employee"].includes(member.role) || member.status !== "active") return json(env,{error:"active_team_member_not_found"},404);
  const now = new Date().toISOString();
  try {
    const results = await db.batch([
      db.prepare("UPDATE daga_store_memberships SET status='removed',updated_at=? WHERE store_id=? AND account_id=? AND status='active'").bind(now,storeId,memberAccountId),
      db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE account_id=? AND revoked_at IS NULL").bind(now,memberAccountId),
      db.prepare("INSERT INTO daga_audit_log (id,actor_account_id,action,target_type,target_id,details_json,created_at) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),account.id,"company_member_access_revoked","daga_store_memberships",memberAccountId,JSON.stringify({storeId,role:member.role}),now)
    ]);
    if (Number(results?.[0]?.meta?.changes||0)!==1) return json(env,{error:"member_removal_conflict"},409);
  } catch (_) { return json(env,{error:"member_removal_failed"},500); }
  return json(env,{ok:true,memberAccountId,accessRevoked:true,sessionsRevoked:true});
}

async function updateMemberPermissions(request, env, db, account, memberAccountId) {
  const body = await safeJson(request);
  if (!body || typeof body.storeId !== "string" || !body.permissions || typeof body.permissions !== "object" || Array.isArray(body.permissions)) {
    return json(env, { error: "valid_store_and_permissions_required" }, 400);
  }
  const storeId = body.storeId.trim();
  const store = await db.prepare("SELECT id,owner_account_id,status FROM daga_stores WHERE id=? LIMIT 1").bind(storeId).first();
  if (!store || store.status !== "approved" || store.owner_account_id !== account.id || account.role !== "store_owner") {
    return json(env, { error: "company_owner_required" }, 403);
  }
  const member = await db.prepare("SELECT role,permissions_json FROM daga_store_memberships WHERE store_id=? AND account_id=? AND status='active' LIMIT 1").bind(storeId, memberAccountId).first();
  if (!member || !["manager","employee"].includes(member.role)) return json(env, { error: "active_team_member_not_found" }, 404);
  const allowed = member.role === "manager" ? COMPANY_PERMISSION_KEYS : COMPANY_PERMISSION_KEYS.filter(key => key !== "inviteEmployees");
  const permissions = {};
  for (const key of allowed) {
    if (body.permissions[key] !== undefined && typeof body.permissions[key] !== "boolean") return json(env, { error: "invalid_permission_value", permission: key }, 400);
    permissions[key] = body.permissions[key] === true;
  }
  const before = {};
  try { Object.assign(before, JSON.parse(member.permissions_json || "{}")); } catch (_) {}
  const now = new Date().toISOString();
  // Keep the permission change and its audit record in one D1 transaction.
  // D1 batch is atomic: if either statement fails, neither change is committed.
  try {
    const results = await db.batch([
      db.prepare("UPDATE daga_store_memberships SET permissions_json=? WHERE store_id=? AND account_id=? AND status='active' AND role=?")
        .bind(JSON.stringify(permissions), storeId, memberAccountId, member.role),
      db.prepare("INSERT INTO daga_audit_log (id,actor_account_id,action,target_type,target_id,details_json,created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), account.id, "company_member_permissions_updated", "daga_store_memberships", memberAccountId,
          JSON.stringify({ storeId, role: member.role, before, after: permissions }), now)
    ]);
    if (Number(results?.[0]?.meta?.changes || 0) !== 1) return json(env, { error: "permissions_update_conflict" }, 409);
  } catch (_) {
    return json(env, { error: "permissions_audit_or_update_failed" }, 500);
  }
  return json(env, { ok: true, memberAccountId, role: member.role, permissions });
}

async function companyAccountLogout(request, env, db) {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return json(env, { error: "authenticated_account_required" }, 401);
  const hash = await sha256(token);
  const now = new Date().toISOString();
  const result = await db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(now, hash).run();
  if (Number(result?.meta?.changes || 0) !== 1) return json(env, { error: "session_already_revoked" }, 401);
  return json(env, { ok: true });
}

async function companyLoginStart(request,env,db){
if(!env.DAGA_OTP_PEPPER)return json(env,{error:"company_login_not_configured"},503);
const body=await safeJson(request);if(!body)return json(env,{error:"invalid_json"},400);
const email=String(body.email||body.identifier||"").trim().toLowerCase(),password=String(body.password||"");
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length>128)return json(env,{error:"invalid_credentials"},401);
const ip=request.headers.get("CF-Connecting-IP")||"unknown";if(!await companyRateLimit(db,env,"company-login-ip:"+ip,8,900)||!await companyRateLimit(db,env,"company-login-email:"+await sha256(email),5,900))return json(env,{error:"rate_limited"},429);
const a=await db.prepare("SELECT a.id,a.public_id,a.email,a.display_name,a.role,a.status,c.password_hash,c.password_salt,c.password_iterations FROM daga_accounts a LEFT JOIN daga_account_credentials c ON c.account_id=a.id WHERE lower(a.email)=? AND a.status='approved' AND a.role IN ('store_owner','manager','employee') LIMIT 1").bind(email).first();
if(!a)return json(env,{error:"invalid_credentials"},401);if(!a.password_hash)return json(env,{error:"company_account_password_setup_required"},409);
if(!constantTimeEqualCompany(await companyDerivePassword(password,a.password_salt,a.password_iterations),a.password_hash))return json(env,{error:"invalid_credentials"},401);
if(a.role==="manager"||a.role==="employee"){
const member=await db.prepare("SELECT s.id FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=? AND m.status='active' AND s.status='approved' AND s.owner_list_removed_at IS NULL LIMIT 1").bind(a.id).first();
if(!member)return json(env,{error:"active_company_membership_required"},403);
}
const token=companyRandomToken(32),now=new Date().toISOString(),expires=new Date(Date.now()+8*60*60*1000).toISOString();
await db.prepare("INSERT INTO daga_auth_sessions (id,account_id,token_hash,created_at,expires_at,last_seen_at) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),a.id,await sha256(token),now,expires,now).run();
return json(env,{ok:true,account:{id:a.id,publicId:a.public_id||null,displayName:a.display_name,role:a.role,emailMasked:maskCompanyEmail(a.email)},sessionToken:token,expiresAt:expires});
}

export async function sendCompanySetupCodeForStore(env,db,storeId){
  if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return {ok:false,error:"company_email_delivery_not_configured"};
  const row=await db.prepare("SELECT s.id,a.id AS account_id,a.email FROM daga_stores s JOIN daga_accounts a ON a.id=s.owner_account_id WHERE s.id=? AND s.status='approved' AND s.onboarding_status='approved' AND a.status='approved' AND a.role='store_owner'").bind(storeId).first();
  if(!row)return {ok:false,error:"approved_store_owner_account_not_found"};
  const credentials=await db.prepare("SELECT account_id FROM daga_account_credentials WHERE account_id=?").bind(row.account_id).first();
  if(credentials)return {ok:true,alreadyConfigured:true,emailMasked:maskCompanyEmail(row.email)};
  const id=crypto.randomUUID(),code=companyDigits(),now=new Date().toISOString(),expires=new Date(Date.now()+600000).toISOString();
  const [hash,dest]=await Promise.all([sha256(id+":"+code+":"+env.DAGA_OTP_PEPPER),sha256("email:"+String(row.email).trim().toLowerCase())]);
  await db.prepare("INSERT INTO daga_company_login_challenges (id,account_id,channel,destination_hash,code_hash,expires_at) VALUES (?,?,'email',?,?,?)").bind(id,row.account_id,dest,hash,expires).run();
  try{
    await companySendEmail(env,row.email,"DAGA password setup","<p>Your DAGA setup code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes.</p>");
  }catch(_){
    await db.prepare("UPDATE daga_company_login_challenges SET consumed_at=? WHERE id=?").bind(now,id).run();
    return {ok:false,error:"verification_delivery_failed"};
  }
  return {ok:true,sent:true,emailMasked:maskCompanyEmail(row.email),expiresInSeconds:600};
}

async function companySetupStart(request,env,db){
if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return json(env,{error:"company_registration_not_configured"},503);
const body=await safeJson(request);if(!body)return json(env,{error:"invalid_json"},400);const email=String(body.email||"").trim().toLowerCase();
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json(env,{error:"valid_email_required"},400);
if(!await companyRateLimit(db,env,"company-setup-ip:"+(request.headers.get("CF-Connecting-IP")||"unknown"),5,900))return json(env,{error:"rate_limited"},429);
const now=new Date().toISOString();const a=await db.prepare("SELECT a.id FROM daga_accounts a LEFT JOIN daga_account_credentials c ON c.account_id=a.id WHERE lower(a.email)=? AND a.status='approved' AND a.role IN ('store_owner','manager','employee') AND c.account_id IS NULL AND ((a.role='store_owner' AND EXISTS (SELECT 1 FROM daga_stores s WHERE s.owner_account_id=a.id AND s.status='approved' AND s.owner_list_removed_at IS NULL AND s.onboarding_status='approved')) OR (a.role IN ('manager','employee') AND EXISTS (SELECT 1 FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=a.id AND m.status='active' AND s.status='approved' AND s.owner_list_removed_at IS NULL))) LIMIT 1").bind(email).first();
if(a){const id=crypto.randomUUID(),code=companyDigits(),now=new Date().toISOString(),expires=new Date(Date.now()+600000).toISOString(),[hash,dest]=await Promise.all([sha256(id+":"+code+":"+env.DAGA_OTP_PEPPER),sha256("email:"+email)]);await db.prepare("INSERT INTO daga_company_login_challenges (id,account_id,channel,destination_hash,code_hash,expires_at) VALUES (?,?,'email',?,?,?)").bind(id,a.id,dest,hash,expires).run();try{await companySendEmail(env,email,"DAGA password setup","<p>Your DAGA setup code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes.</p>");}catch(_){await db.prepare("UPDATE daga_company_login_challenges SET consumed_at=? WHERE id=?").bind(now,id).run();return json(env,{error:"verification_delivery_failed"},502);}}
return json(env,{ok:true,message:"If this account can be activated, a code has been sent to its email.",expiresInSeconds:600});
}
async function companySetupVerify(request,env,db){
if(!env.DAGA_OTP_PEPPER)return json(env,{error:"company_registration_not_configured"},503);const b=await safeJson(request);if(!b)return json(env,{error:"invalid_json"},400);
const email=String(b.email||"").trim().toLowerCase(),code=String(b.emailCode||"").trim(),password=String(b.password||"");
if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^\d{6}$/.test(code)||!companyValidPassword(password))return json(env,{error:"valid_setup_fields_required"},400);
const now=new Date().toISOString();const a=await db.prepare("SELECT a.id FROM daga_accounts a LEFT JOIN daga_account_credentials c ON c.account_id=a.id WHERE lower(a.email)=? AND a.status='approved' AND a.role IN ('store_owner','manager','employee') AND c.account_id IS NULL AND ((a.role='store_owner' AND EXISTS (SELECT 1 FROM daga_stores s WHERE s.owner_account_id=a.id AND s.status='approved' AND s.owner_list_removed_at IS NULL AND s.onboarding_status='approved')) OR (a.role IN ('manager','employee') AND EXISTS (SELECT 1 FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=a.id AND m.status='active' AND s.status='approved' AND s.owner_list_removed_at IS NULL))) LIMIT 1").bind(email).first();if(!a)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
const ch=await db.prepare("SELECT id,code_hash FROM daga_company_login_challenges WHERE account_id=? AND channel='email' AND destination_hash=? AND consumed_at IS NULL AND attempts<5 AND expires_at>? ORDER BY created_at DESC LIMIT 1").bind(a.id,await sha256("email:"+email),now).first();if(!ch)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
const claim=await db.prepare("UPDATE daga_company_login_challenges SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5 AND expires_at>? RETURNING attempts").bind(ch.id,now).first();if(!claim||!constantTimeEqualCompany(await sha256(ch.id+":"+code+":"+env.DAGA_OTP_PEPPER),ch.code_hash))return json(env,{error:"invalid_expired_or_used_verification_code"},400);
const salt=companyRandomToken(24),hash=await companyDerivePassword(password,salt,100000),claimId=crypto.randomUUID();
try{const results=await db.batch([db.prepare("UPDATE daga_company_login_challenges SET consumed_at=?,claim_id=? WHERE id=? AND consumed_at IS NULL AND claim_id IS NULL AND attempts<=5 AND expires_at>?").bind(now,claimId,ch.id,now),db.prepare("INSERT INTO daga_account_credentials (account_id,password_hash,password_salt,password_iterations,recovery_code_hash,created_at,updated_at) SELECT ?,?,?,100000,NULL,?,? WHERE EXISTS (SELECT 1 FROM daga_company_login_challenges WHERE id=? AND claim_id=?)").bind(a.id,hash,salt,now,now,ch.id,claimId)]);if(Number(results?.[1]?.meta?.changes||0)!==1)return json(env,{error:"setup_race_or_conflict_retry"},409);}catch(_){return json(env,{error:"account_credentials_already_set"},409);}
return json(env,{ok:true,message:"Password created. You can now sign in with email and password."});
}
async function companyRecoveryStart(request,env,db){
if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return json(env,{error:"company_registration_not_configured"},503);const b=await safeJson(request);if(!b)return json(env,{error:"invalid_json"},400);const email=String(b.email||"").trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json(env,{error:"valid_email_required"},400);
if(!await companyRateLimit(db,env,"company-recovery-ip:"+(request.headers.get("CF-Connecting-IP")||"unknown"),4,3600))return json(env,{error:"rate_limited"},429);
const a=await db.prepare("SELECT a.id FROM daga_accounts a JOIN daga_account_credentials c ON c.account_id=a.id WHERE lower(a.email)=? AND a.status='approved' AND a.role IN ('store_owner','manager','employee') LIMIT 1").bind(email).first();
if(a){const id=crypto.randomUUID(),code=companyDigits(),now=new Date().toISOString(),expires=new Date(Date.now()+600000).toISOString(),[hash,dest]=await Promise.all([sha256(id+":"+code+":"+env.DAGA_OTP_PEPPER),sha256("email:"+email)]);await db.prepare("INSERT INTO daga_company_login_challenges (id,account_id,channel,destination_hash,code_hash,expires_at) VALUES (?,?,'email',?,?,?)").bind(id,a.id,dest,hash,expires).run();try{await companySendEmail(env,email,"DAGA account recovery","<p>Your DAGA recovery code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes.</p>");}catch(_){await db.prepare("UPDATE daga_company_login_challenges SET consumed_at=? WHERE id=?").bind(now,id).run();return json(env,{error:"verification_delivery_failed"},502);}}
return json(env,{ok:true,message:"If the account exists, a recovery code has been sent to its email.",expiresInSeconds:600});
}
async function companyRecoveryComplete(request,env,db){
  if(!env.DAGA_OTP_PEPPER)return json(env,{error:"company_registration_not_configured"},503);
  const body=await safeJson(request);if(!body)return json(env,{error:"invalid_json"},400);
  const email=String(body.email||"").trim().toLowerCase(),emailCode=String(body.emailCode||"").trim(),newPassword=String(body.newPassword||"");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^[0-9]{6}$/.test(emailCode)||!companyValidPassword(newPassword))return json(env,{error:"valid_recovery_fields_required"},400);
  const account=await db.prepare("SELECT a.id FROM daga_accounts a JOIN daga_account_credentials c ON c.account_id=a.id WHERE lower(a.email)=? AND a.status='approved' AND a.role IN ('store_owner','manager','employee') LIMIT 1").bind(email).first();
  if(!account)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  if(!await companyRateLimit(db,env,"company-recovery-complete:"+(request.headers.get("CF-Connecting-IP")||"unknown"),5,3600))return json(env,{error:"rate_limited"},429);
  const now=new Date().toISOString(),destinationHash=await sha256("email:"+email);
  const challenge=await db.prepare("SELECT id,code_hash FROM daga_company_login_challenges WHERE account_id=? AND channel='email' AND destination_hash=? AND consumed_at IS NULL AND attempts<5 AND expires_at>? ORDER BY created_at DESC LIMIT 1").bind(account.id,destinationHash,now).first();
  if(!challenge)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  const attempt=await db.prepare("UPDATE daga_company_login_challenges SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5 AND expires_at>? RETURNING attempts").bind(challenge.id,now).first();
  if(!attempt||!constantTimeEqualCompany(await sha256(challenge.id+":"+emailCode+":"+env.DAGA_OTP_PEPPER),challenge.code_hash))return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  const salt=companyRandomToken(24),hash=await companyDerivePassword(newPassword,salt,100000),claimId=crypto.randomUUID();
  try{
    const results=await db.batch([
      db.prepare("UPDATE daga_company_login_challenges SET consumed_at=?,claim_id=? WHERE id=? AND channel='email' AND destination_hash=? AND consumed_at IS NULL AND attempts<=5 AND expires_at>? AND code_hash=?").bind(now,claimId,challenge.id,destinationHash,now,challenge.code_hash),
      db.prepare("UPDATE daga_account_credentials SET password_hash=?,password_salt=?,password_iterations=100000,updated_at=? WHERE account_id=? AND EXISTS (SELECT 1 FROM daga_company_login_challenges WHERE id=? AND claim_id=? AND consumed_at=?)").bind(hash,salt,now,account.id,challenge.id,claimId,now),
      db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE account_id=? AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM daga_company_login_challenges WHERE id=? AND claim_id=? AND consumed_at=?)").bind(now,account.id,challenge.id,claimId,now),
      db.prepare("UPDATE daga_company_login_challenges SET consumed_at=? WHERE account_id=? AND consumed_at IS NULL AND id<>?").bind(now,account.id,challenge.id)
    ]);
    if(Number(results?.[0]?.meta?.changes||0)!==1||Number(results?.[1]?.meta?.changes||0)!==1)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  }catch(_){return json(env,{error:"recovery_update_failed_retry"},409);}
  return json(env,{ok:true,message:"تم تغيير كلمة المرور. سجل الدخول بكلمة المرور الجديدة."});
}
async function registerStart(request,env,db){
if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return json(env,{error:"company_registration_not_configured"},503);const b=await safeJson(request);if(!b)return json(env,{error:"invalid_json"},400);
const token=String(b.token||"").trim(),name=String(b.displayName||"").trim().slice(0,100),email=String(b.email||"").trim().toLowerCase();
if(!/^[A-Za-z0-9_-]{40,64}$/.test(token)||name.length<2||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json(env,{error:"valid_invitation_name_and_email_required"},400);
const th=await sha256(token),now=new Date().toISOString(),invite=await db.prepare("SELECT i.id,s.id AS store_id,i.intended_role FROM daga_store_invitations i JOIN daga_stores s ON s.id=i.store_id WHERE i.token_hash=? AND i.status='pending' AND i.use_count=0 AND i.max_uses=1 AND i.expires_at>? AND s.status='approved' LIMIT 1").bind(th,now).first();if(!invite)return json(env,{error:"invalid_expired_or_used_invitation"},400);
if(await db.prepare("SELECT id FROM daga_accounts WHERE lower(email)=? LIMIT 1").bind(email).first())return json(env,{error:"account_exists_use_existing_account"},409);
const ip=request.headers.get("CF-Connecting-IP")||"unknown";if(!await companyRateLimit(db,env,"company-register-ip:"+ip,5,900)||!await companyRateLimit(db,env,"company-register-destination:"+await sha256(email),3,3600))return json(env,{error:"rate_limited"},429);
const id=crypto.randomUUID(),code=companyDigits(),expires=new Date(Date.now()+600000).toISOString(),[hash,dest]=await Promise.all([sha256(id+":"+code+":"+env.DAGA_OTP_PEPPER),sha256("email:"+email)]);
await db.prepare("INSERT INTO daga_company_registration_challenges (id,invitation_token_hash,channel,destination_hash,code_hash,expires_at) VALUES (?,?,'email',?,?,?)").bind(id,th,dest,hash,expires).run();
try{await companySendEmail(env,email,"DAGA account verification","<p>Your DAGA verification code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes.</p>");}catch(error){console.error("company_invitation_email_delivery_failed",error instanceof Error?error.message.slice(0,240):"unknown_error");await db.prepare("UPDATE daga_company_registration_challenges SET consumed_at=? WHERE id=?").bind(new Date().toISOString(),id).run();return json(env,{error:"verification_delivery_failed",...(new URL(request.url).hostname==="daga-app-staging.dagamobile10.workers.dev"?{diagnostic:error instanceof Error?error.message.slice(0,240):"unknown_error"}:{})},502);}
return json(env,{ok:true,requiresVerification:true,emailMasked:maskCompanyEmail(email),expiresInSeconds:600},202);
}
async function registerVerify(request,env,db){
if(!env.DAGA_OTP_PEPPER)return json(env,{error:"company_registration_not_configured"},503);const b=await safeJson(request);if(!b)return json(env,{error:"invalid_json"},400);
const token=String(b.token||"").trim(),name=String(b.displayName||"").trim().slice(0,100),email=String(b.email||"").trim().toLowerCase(),code=String(b.emailCode||"").trim(),password=String(b.password||"");
if(!/^[A-Za-z0-9_-]{40,64}$/.test(token)||name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!/^\d{6}$/.test(code)||!companyValidPassword(password))return json(env,{error:"valid_registration_fields_required"},400);
const th=await sha256(token),now=new Date().toISOString(),invite=await db.prepare("SELECT i.id,i.store_id,i.inviter_account_id,i.intended_role,i.permissions_json FROM daga_store_invitations i JOIN daga_stores s ON s.id=i.store_id WHERE i.token_hash=? AND i.status='pending' AND i.use_count=0 AND i.max_uses=1 AND i.expires_at>? AND s.status='approved' LIMIT 1").bind(th,now).first();if(!invite)return json(env,{error:"invalid_expired_or_used_invitation"},400);
if(await db.prepare("SELECT id FROM daga_accounts WHERE lower(email)=? LIMIT 1").bind(email).first())return json(env,{error:"account_exists_use_existing_account"},409);
const ip=request.headers.get("CF-Connecting-IP")||"unknown";if(!await companyRateLimit(db,env,"company-register-verify-ip:"+ip,10,900)||!await companyRateLimit(db,env,"company-register-verify-destination:"+await sha256(email),6,3600))return json(env,{error:"rate_limited"},429);
const ch=await db.prepare("SELECT id,code_hash FROM daga_company_registration_challenges WHERE invitation_token_hash=? AND channel='email' AND destination_hash=? AND consumed_at IS NULL AND attempts<5 AND expires_at>? ORDER BY created_at DESC LIMIT 1").bind(th,await sha256("email:"+email),now).first();if(!ch)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
const att=await db.prepare("UPDATE daga_company_registration_challenges SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5 AND expires_at>? RETURNING attempts").bind(ch.id,now).first();if(!att||!constantTimeEqualCompany(await sha256(ch.id+":"+code+":"+env.DAGA_OTP_PEPPER),ch.code_hash))return json(env,{error:"invalid_expired_or_used_verification_code"},400);
const aid=crypto.randomUUID(),publicId="DAGA-USER-"+aid.replace(/-/g,"").toUpperCase(),mid=crypto.randomUUID(),tokenOut=companyRandomToken(32),sessionHash=await sha256(tokenOut),sid=crypto.randomUUID(),expiry=new Date(Date.now()+8*60*60*1000).toISOString(),salt=companyRandomToken(24),passwordHash=await companyDerivePassword(password,salt,100000),claim=crypto.randomUUID();
let results;try{results=await db.batch([
/* Claim the one-time email challenge first. */
db.prepare("UPDATE daga_company_registration_challenges SET consumed_at=?,claim_id=? WHERE id=? AND consumed_at IS NULL AND claim_id IS NULL AND attempts<=5 AND expires_at>?").bind(now,claim,ch.id,now),
/* Create the account before assigning it to accepted_by_account_id (a real FK). */
db.prepare("INSERT INTO daga_accounts (id,public_id,email,display_name,role,status,store_id,email_verified_at,created_at,updated_at) SELECT ?,?,?,?,?, 'approved', ?,?,?,? WHERE EXISTS (SELECT 1 FROM daga_store_invitations WHERE id=? AND status='pending' AND use_count=0) AND EXISTS (SELECT 1 FROM daga_company_registration_challenges WHERE id=? AND claim_id=? AND consumed_at=?)").bind(aid,publicId,email,name,invite.intended_role,invite.store_id,now,now,now,invite.id,ch.id,claim,now),
/* The account now exists, so the invitation FK can safely reference it. */
db.prepare("UPDATE daga_store_invitations SET status='accepted',use_count=1,accepted_by_account_id=?,accepted_at=? WHERE id=? AND token_hash=? AND status='pending' AND use_count=0 AND max_uses=1 AND expires_at>? AND EXISTS (SELECT 1 FROM daga_stores WHERE id=daga_store_invitations.store_id AND status='approved') AND EXISTS (SELECT 1 FROM daga_accounts WHERE id=?) AND EXISTS (SELECT 1 FROM daga_company_registration_challenges WHERE id=? AND claim_id=? AND channel='email' AND consumed_at=?) RETURNING id").bind(aid,now,invite.id,th,now,aid,ch.id,claim,now),
db.prepare("INSERT INTO daga_account_credentials (account_id,password_hash,password_salt,password_iterations,recovery_code_hash,created_at,updated_at) SELECT ?,?,?,100000,NULL,?,? WHERE EXISTS (SELECT 1 FROM daga_accounts WHERE id=?) AND EXISTS (SELECT 1 FROM daga_store_invitations WHERE id=? AND status='accepted' AND accepted_by_account_id=? AND use_count=1)").bind(aid,passwordHash,salt,now,now,aid,invite.id,aid),
db.prepare("INSERT INTO daga_store_memberships (id,store_id,account_id,role,status,permissions_json,invited_by_account_id,created_at,updated_at) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM daga_accounts WHERE id=?) AND EXISTS (SELECT 1 FROM daga_store_invitations WHERE id=? AND status='accepted' AND accepted_by_account_id=? AND use_count=1)").bind(mid,invite.store_id,aid,invite.intended_role,"active",invite.permissions_json||"{}",invite.inviter_account_id,now,now,aid,invite.id,aid),
db.prepare("INSERT INTO daga_auth_sessions (id,account_id,token_hash,created_at,expires_at,last_seen_at) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM daga_store_memberships WHERE id=? AND account_id=?)").bind(sid,aid,sessionHash,now,expiry,now,mid,aid),
]);}catch(error){console.error("company_invitation_registration_batch_failed",error instanceof Error?error.name:"unknown_error",error instanceof Error?error.message.slice(0,240):"unknown");return json(env,{error:"account_registration_conflict_or_failed",...(new URL(request.url).hostname==="daga-app-staging.dagamobile10.workers.dev"?{diagnostic:error instanceof Error?error.message.slice(0,240):"unknown_error"}:{})},409);}
if([0,1,2,3,4,5].some(i=>Number(results?.[i]?.meta?.changes||0)!==1))return json(env,{error:"registration_race_or_conflict_retry"},409);
await audit(db,aid,"company_invitation_accepted",invite.id,{storeId:invite.store_id,role:invite.intended_role});
return json(env,{ok:true,account:{id:aid,publicId,displayName:name,role:invite.intended_role,emailMasked:maskCompanyEmail(email)},membership:{id:mid,companyPublicId:null,role:invite.intended_role,status:"active"},sessionToken:tokenOut,expiresAt:expiry,nextStep:"complete"},201);
}
function companyValidPassword(p){return p.length>=14&&p.length<=128&&/[a-z]/.test(p)&&/[A-Z]/.test(p)&&/\d/.test(p);}
async function companyDerivePassword(p,salt,iterations){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(p),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations,hash:"SHA-256"},key,256);return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,"0")).join("");}

async function companyRateLimit(db, env, key, limit, windowSeconds) {
  const hashed = await sha256(key + ":" + env.DAGA_OTP_PEPPER);
  const now = Math.floor(Date.now() / 1000);
  const row = await db.prepare("INSERT INTO daga_auth_rate_limits (bucket_key,window_started_at,attempts) VALUES (?,?,1) ON CONFLICT(bucket_key) DO UPDATE SET window_started_at=CASE WHEN ? - daga_auth_rate_limits.window_started_at >= ? THEN ? ELSE daga_auth_rate_limits.window_started_at END, attempts=CASE WHEN ? - daga_auth_rate_limits.window_started_at >= ? THEN 1 ELSE daga_auth_rate_limits.attempts+1 END WHERE ? - daga_auth_rate_limits.window_started_at >= ? OR daga_auth_rate_limits.attempts < ? RETURNING attempts")
    .bind(hashed, now, now, windowSeconds, now, now, windowSeconds, now, windowSeconds, limit).first();
  return Boolean(row);
}
async function companySendEmail(env, email, subject, html) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.DAGA_EMAIL_FROM, to: [email], subject, html }), signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) { let detail=""; try { detail=(await response.text()).slice(0,180); } catch(_) {} throw new Error("resend_http_"+response.status+(detail?":"+detail:"")); }
}
function companyDigits() { return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0"); }
function companyRandomToken(size) { const bytes = crypto.getRandomValues(new Uint8Array(size)); return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""); }
function maskCompanyEmail(value) { const [u, d] = String(value || "").split("@"); return u && d ? u.slice(0, 2) + "•••@" + d : "••••"; }
function constantTimeEqualCompany(a, b) { const x = String(a), y = String(b); let diff = x.length ^ y.length; const n = Math.max(x.length, y.length); for (let i = 0; i < n; i++) diff |= (x.charCodeAt(i % (x.length || 1)) || 0) ^ (y.charCodeAt(i % (y.length || 1)) || 0); return diff === 0; }


async function createInvitation(request, env, db, account) {
  const body = await safeJson(request);
  if (!body) return json(env, { error: "invalid_json" }, 400);
  const storeId = String(body.storeId || "").trim();
  const intendedRole = String(body.role || "");
  const hours = body.expiresInHours == null ? DEFAULT_INVITE_TTL_HOURS : Number(body.expiresInHours);
  if (!storeId || !["manager", "employee"].includes(intendedRole) || !Number.isInteger(hours) || hours < 1 || hours > MAX_INVITE_TTL_HOURS) {
    return json(env, { error: "invalid_invitation_fields" }, 400);
  }
  const store = await db.prepare("SELECT id,public_id,owner_account_id,status FROM daga_stores WHERE id=? LIMIT 1").bind(storeId).first();
  if (!store || store.status !== "approved") return json(env, { error: "company_not_found_or_inactive" }, 404);
  const authority = await getAuthority(db, account, store);
  if (!authority) return json(env, { error: "company_invitation_permission_denied" }, 403);
  if (authority.role === "manager" && intendedRole !== "employee") return json(env, { error: "manager_can_only_invite_employees" }, 403);
  if (authority.role === "manager" && !authority.permissions.inviteEmployees) return json(env, { error: "manager_invitation_permission_disabled" }, 403);

  const permissions = normalizePermissions(body.permissions, intendedRole, authority);
  if (!permissions) return json(env, { error: "invalid_or_escalated_permissions" }, 400);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!await companyRateLimit(db, env, "company-invite-create-account:" + account.id, 30, 3600) ||
      !await companyRateLimit(db, env, "company-invite-create-ip:" + ip, 60, 3600)) {
    return json(env, { error: "invitation_rate_limited" }, 429);
  }
  const base = trustedBaseUrl(env.DAGA_APP_BASE_URL);
  if (!base) return json(env, { error: "trusted_app_base_url_not_configured" }, 503);
  const token = randomToken(32);
  const tokenHash = await sha256(token);
  const id = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + hours * 3600000).toISOString();
  await db.prepare("INSERT INTO daga_store_invitations (id,store_id,inviter_account_id,token_hash,intended_role,permissions_json,status,expires_at,max_uses,use_count) VALUES (?,?,?,?,?,?,'pending',?,1,0)")
    .bind(id, store.id, account.id, tokenHash, intendedRole, JSON.stringify(permissions), expiresAt).run();
  await audit(db, account.id, "company_invitation_created", id, { storeId: store.id, role: intendedRole, expiresAt });
  const inviteUrl = base + "/invite/?token=" + encodeURIComponent(token);
  return json(env, { ok: true, invitation: { id, companyPublicId: store.public_id || null, role: intendedRole, expiresAt, maxUses: 1, inviteUrl, token } }, 201);
}

async function listInvitations(url, db, account) {
  const storeId = String(url.searchParams.get("storeId") || "").trim();
  if (!storeId) return json(null, { error: "storeId_required" }, 400);
  const store = await db.prepare("SELECT id,owner_account_id,status FROM daga_stores WHERE id=?").bind(storeId).first();
  const authority = store && store.status === "approved" ? await getAuthority(db, account, store) : null;
  if (!authority) return json(null, { error: "company_not_found_or_access_denied" }, 404);
  if (authority.role === "manager" && !authority.permissions.inviteEmployees) return json(null, { error: "manager_invitation_permission_disabled" }, 403);
  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  await db.prepare("UPDATE daga_store_invitations SET status='expired' WHERE store_id=? AND status='pending' AND expires_at<=?").bind(storeId, now).run();
  await db.prepare("DELETE FROM daga_store_invitations WHERE store_id=? AND julianday(created_at)<julianday(?) AND (status<>'pending' OR expires_at<=?)").bind(storeId, cutoff, now).run();
  const baseSelect = `SELECT i.id,i.intended_role,i.status,i.expires_at,i.max_uses,i.use_count,
    strftime('%Y-%m-%dT%H:%M:%fZ',i.created_at) AS created_at,i.accepted_at,i.revoked_at,
    inviter.display_name AS inviter_name,inviter.role AS inviter_role,
    accepted.display_name AS accepted_by_name,accepted.role AS accepted_by_role,
    revoker.display_name AS revoked_by_name,revoker.role AS revoked_by_role,
    CASE WHEN i.status='accepted' THEN accepted.display_name
         WHEN i.status='revoked' THEN revoker.display_name
         WHEN i.status='expired' THEN 'النظام'
         ELSE inviter.display_name END AS action_actor_name,
    CASE WHEN i.status='accepted' THEN accepted.role
         WHEN i.status='revoked' THEN revoker.role
         WHEN i.status='expired' THEN 'system'
         ELSE inviter.role END AS action_actor_role,
    CASE WHEN i.status='accepted' THEN i.accepted_at
         WHEN i.status='revoked' THEN COALESCE(i.revoked_at,i.created_at)
         WHEN i.status='expired' THEN i.expires_at
         ELSE strftime('%Y-%m-%dT%H:%M:%fZ',i.created_at) END AS action_at
    FROM daga_store_invitations i
    JOIN daga_accounts inviter ON inviter.id=i.inviter_account_id
    LEFT JOIN daga_accounts accepted ON accepted.id=i.accepted_by_account_id
    LEFT JOIN daga_accounts revoker ON revoker.id=(
      SELECT al.actor_account_id FROM daga_audit_log al
      WHERE al.action='company_invitation_revoked' AND al.target_type='daga_store_invitations' AND al.target_id=i.id
      ORDER BY al.created_at DESC LIMIT 1
    )`;
  // Manager visibility remains scoped exactly to WHERE store_id=? AND inviter_account_id=? (qualified with i. below).
  // Owner visibility remains scoped exactly to WHERE store_id=? ORDER BY created_at DESC LIMIT 100 (qualified with i. below).
  const query = authority.role === "manager"
    ? db.prepare(baseSelect + " WHERE i.store_id=? AND i.inviter_account_id=? ORDER BY i.created_at DESC LIMIT 100").bind(storeId, account.id)
    : db.prepare(baseSelect + " WHERE i.store_id=? ORDER BY i.created_at DESC LIMIT 100").bind(storeId);
  const rows = await query.all();
  return json(null, { ok: true, invitations: rows.results || [], retentionDays: 30 });
}
async function clearInvitations(request, db, account) {
  const body = await safeJson(request);
  const storeId = String(body?.storeId || new URL(request.url).searchParams.get("storeId") || "").trim();
  if (!/^[a-f0-9-]{36}$/i.test(storeId)) return json(null, { error: "storeId_required" }, 400);
  const store = await db.prepare("SELECT id,owner_account_id,status FROM daga_stores WHERE id=?").bind(storeId).first();
  const authority = store && store.status === "approved" ? await getAuthority(db, account, store) : null;
  if (!authority) return json(null, { error: "company_not_found_or_access_denied" }, 404);
  if (authority.role === "manager" && !authority.permissions.inviteEmployees) return json(null, { error: "manager_invitation_permission_disabled" }, 403);
  const pendingQuery = authority.role === "manager"
    ? db.prepare("SELECT COUNT(*) AS count FROM daga_store_invitations WHERE store_id=? AND inviter_account_id=? AND status='pending'").bind(storeId, account.id)
    : db.prepare("SELECT COUNT(*) AS count FROM daga_store_invitations WHERE store_id=? AND status='pending'").bind(storeId);
  const pending = await pendingQuery.first();
  const deletion = authority.role === "manager"
    ? db.prepare("DELETE FROM daga_store_invitations WHERE store_id=? AND inviter_account_id=?").bind(storeId, account.id)
    : db.prepare("DELETE FROM daga_store_invitations WHERE store_id=?").bind(storeId);
  const result = await deletion.run();
  return json(null, { ok: true, removedCount: Number(result?.meta?.changes || 0), pendingCancelled: Number(pending?.count || 0) });
}

async function acceptInvitation(request, env, db, account) {
  const body = await safeJson(request);
  if (!body) return json(env, { error: "invalid_json" }, 400);
  const token = String(body.token || "").trim();
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return json(env, { error: "invalid_expired_or_used_invitation" }, 400);
  if (["store_owner", "program_owner"].includes(account.role)) return json(env, { error: "account_role_cannot_accept_company_invitation" }, 403);
  const tokenHash = await sha256(token);
  const now = new Date().toISOString();
  const invite = await db.prepare("SELECT i.id,i.store_id,i.intended_role,i.permissions_json,i.expires_at,s.status AS store_status FROM daga_store_invitations i JOIN daga_stores s ON s.id=i.store_id WHERE i.token_hash=? AND i.status='pending' AND i.use_count=0 AND i.max_uses=1 AND i.expires_at>? LIMIT 1")
    .bind(tokenHash, now).first();
  if (!invite || invite.store_status !== "approved") return json(env, { error: "invalid_expired_or_used_invitation" }, 400);
  const existing = await db.prepare("SELECT id,status FROM daga_store_memberships WHERE store_id=? AND account_id=?").bind(invite.store_id, account.id).first();
  if (existing) return json(env, { error: "already_a_company_member" }, 409);
  let permissions;
  try { permissions = JSON.parse(invite.permissions_json || "{}"); } catch (_) { permissions = {}; }
  permissions = safeStoredPermissions(permissions, invite.intended_role);
  const membershipId = crypto.randomUUID();
  const claim = db.prepare("UPDATE daga_store_invitations SET status='accepted',use_count=1,accepted_by_account_id=?,accepted_at=? WHERE id=? AND token_hash=? AND status='pending' AND use_count=0 AND max_uses=1 AND expires_at>? AND EXISTS (SELECT 1 FROM daga_stores s WHERE s.id=daga_store_invitations.store_id AND s.status='approved') AND NOT EXISTS (SELECT 1 FROM daga_store_memberships m WHERE m.store_id=daga_store_invitations.store_id AND m.account_id=?) RETURNING id,store_id,intended_role,permissions_json")
    .bind(account.id, now, invite.id, tokenHash, now, account.id);
  const insert = db.prepare("INSERT INTO daga_store_memberships (id,store_id,account_id,role,status,permissions_json,invited_by_account_id,created_at,updated_at) SELECT ?,i.store_id,?,i.intended_role,'active',i.permissions_json,i.inviter_account_id,?,? FROM daga_store_invitations i WHERE i.id=? AND i.status='accepted' AND i.accepted_by_account_id=? AND i.use_count=1 AND NOT EXISTS (SELECT 1 FROM daga_store_memberships m WHERE m.store_id=i.store_id AND m.account_id=?)")
    .bind(membershipId, account.id, now, now, invite.id, account.id, account.id);
  const results = await db.batch([claim, insert]);
  const claimed = Number(results?.[0]?.meta?.changes || 0);
  const inserted = Number(results?.[1]?.meta?.changes || 0);
  if (claimed !== 1 || inserted !== 1) return json(env, { error: "invalid_expired_used_or_concurrently_claimed_invitation" }, 409);
  await audit(db, account.id, "company_invitation_accepted", invite.id, { storeId: invite.store_id, role: invite.intended_role });
  return json(env, { ok: true, membership: { id: membershipId, storeId: invite.store_id, role: invite.intended_role, permissions } }, 201);
}

async function revokeInvitation(db, account, invitationId) {
  const invite = await db.prepare("SELECT id,store_id,intended_role,status,inviter_account_id FROM daga_store_invitations WHERE id=?").bind(invitationId).first();
  if (!invite) return json(null, { error: "invitation_not_found" }, 404);
  const store = await db.prepare("SELECT id,owner_account_id,status FROM daga_stores WHERE id=?").bind(invite.store_id).first();
  const authority = store && await getAuthority(db, account, store);
  if (!authority || (authority.role === "manager" && (!authority.permissions.inviteEmployees || invite.intended_role !== "employee" || invite.inviter_account_id !== account.id))) {
    return json(null, { error: "company_invitation_permission_denied" }, 403);
  }
  if (invite.status !== "pending") return json(null, { error: "invitation_not_pending" }, 409);
  const now = new Date().toISOString();
  const result = await db.prepare("UPDATE daga_store_invitations SET status='revoked',revoked_at=? WHERE id=? AND status='pending' AND use_count=0")
    .bind(now, invitationId).run();
  if (Number(result?.meta?.changes || 0) !== 1) return json(null, { error: "invitation_not_pending" }, 409);
  await audit(db, account.id, "company_invitation_revoked", invitationId, { storeId: invite.store_id });
  return json(null, { ok: true });
}

async function deleteInvitation(db, account, invitationId) {
  const invite = await db.prepare("SELECT id,store_id,intended_role,status,inviter_account_id FROM daga_store_invitations WHERE id=?").bind(invitationId).first();
  if (!invite) return json(null, { error: "invitation_not_found" }, 404);
  const store = await db.prepare("SELECT id,owner_account_id,status FROM daga_stores WHERE id=?").bind(invite.store_id).first();
  const authority = store && store.status === "approved" ? await getAuthority(db, account, store) : null;
  if (!authority || (authority.role === "manager" && (!authority.permissions.inviteEmployees || invite.intended_role !== "employee" || invite.inviter_account_id !== account.id))) {
    return json(null, { error: "company_invitation_permission_denied" }, 403);
  }
  const result = await db.prepare("DELETE FROM daga_store_invitations WHERE id=? AND store_id=?").bind(invitationId, invite.store_id).run();
  if (Number(result?.meta?.changes || 0) !== 1) return json(null, { error: "invitation_delete_conflict" }, 409);
  await audit(db, account.id, "company_invitation_record_deleted", invitationId, { storeId: invite.store_id, previousStatus: invite.status });
  return json(null, { ok: true, deleted: true });
}

async function getAuthority(db, account, store) {
  if (account.role === "store_owner" && store.owner_account_id === account.id) {
    return { role: "store_owner", permissions: { inviteEmployees: true, inviteManagers: true, manageInvitations: true } };
  }
  const membership = await db.prepare("SELECT role,status,permissions_json FROM daga_store_memberships WHERE store_id=? AND account_id=? LIMIT 1")
    .bind(store.id, account.id).first();
  if (!membership || membership.status !== "active" || !["manager", "employee"].includes(membership.role)) return null;
  let stored = {};
  try { stored = JSON.parse(membership.permissions_json || "{}"); } catch (_) {}
  const permissions = {};
  for (const key of COMPANY_PERMISSION_KEYS) permissions[key] = stored && stored[key] === true;
  return { role: membership.role, permissions };
}

function normalizePermissions(value, intendedRole, authority) {
  if (value == null) value = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const allowed = intendedRole === "manager" ? COMPANY_PERMISSION_KEYS : COMPANY_PERMISSION_KEYS.filter(key => key !== "inviteEmployees");
  const out = {};
  for (const key of allowed) {
    if (value[key] !== undefined && typeof value[key] !== "boolean") return null;
    out[key] = Boolean(value[key]);
  }
  if (authority.role === "manager") {
    for (const key of Object.keys(out)) if (out[key] && !authority.permissions[key]) return null;
  }
  if (intendedRole === "employee" && out.inviteEmployees) return null;
  if (intendedRole === "manager" && authority.role !== "store_owner") return null;
  return out;
}

function safeStoredPermissions(value, role) {
  const allowed = role === "manager" ? COMPANY_PERMISSION_KEYS : COMPANY_PERMISSION_KEYS.filter(key => key !== "inviteEmployees");
  const out = {};
  for (const key of allowed) out[key] = value && value[key] === true;
  return out;
}

function trustedBaseUrl(value) {
  try {
    const u = new URL(String(value || ""));
    if (u.protocol !== "https:" || u.username || u.password || u.search || u.hash) return "";
    return u.origin + u.pathname.replace(/\/+$/, "");
  } catch (_) { return ""; }
}
async function audit(db, accountId, action, targetId, details) {
  try {
    await db.prepare("INSERT INTO daga_audit_log (id,actor_account_id,action,target_type,target_id,details_json,created_at) VALUES (?,?,?,?,?,?,?)")
      .bind(crypto.randomUUID(), accountId, action, "daga_store_invitations", targetId, JSON.stringify(details || {}), new Date().toISOString()).run();
  } catch (_) {}
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
function randomToken(size) {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function safeJson(request) { try { return await request.json(); } catch (_) { return null; } }
function json(env, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: cors(env, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }) });
}
function cors(env, extra = {}) {
  // The production dashboard is served from this GitHub Pages origin.
  // Always return that exact origin: an empty or multi-value env allowlist
  // must never produce a response without Access-Control-Allow-Origin.
  return {
    "Access-Control-Allow-Origin": "https://dagamobile10-creator.github.io",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,X-DAGA-Company-ID,X-DAGA-Owner-Preview",
    "Access-Control-Max-Age": "600",
    "Vary": "Origin",
    ...extra
  };
}
