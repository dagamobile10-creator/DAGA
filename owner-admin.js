import { authenticatedOwner } from "./owner-auth.js";
import { sendCompanySetupCodeForStore } from "./company-invitations.js";
import { authenticatedProgramStaff } from "./program-team.js";

export async function handleOwnerAdmin(request, env, url) {
  if (!url.pathname.startsWith("/owner/admin/")) return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });
  const db = env.DAGA_APP_DB;
  if (!db) return json(env, { error: "application_database_not_configured" }, 503);
  let owner = await authenticatedOwner(request, db);
  let programStaff = null;
  if (!owner) {
    programStaff = await authenticatedProgramStaff(request, db);
    if (!programStaff) return json(env, { error: "owner_session_required" }, 401);
    const permission = programStaffPermissionFor(url.pathname.replace(/\/+$/, ""), request.method);
    if (!permission || !programStaff.permissions.includes(permission)) return json(env, { error: "program_staff_permission_denied", permission: permission || null }, 403);
    owner = { id: programStaff.id, role: programStaff.program_role, isProgramStaff: true, display_name: programStaff.display_name, email: programStaff.email };
  }
  if (!owner) return json(env, { error: "owner_session_required" }, 401);

  try {
    const path = url.pathname.replace(/\/+$/, "");
    if (programStaff && path.startsWith("/owner/admin/program-team")) return json(env, { error: "program_owner_only" }, 403);
    if (path === "/owner/admin/support-contact" && request.method === "GET") {
      const [contactsRow, legacyRow] = await Promise.all([
        db.prepare("SELECT setting_value FROM daga_app_settings WHERE setting_key='support_contacts_v1'").first(),
        db.prepare("SELECT setting_value FROM daga_app_settings WHERE setting_key='support_whatsapp'").first()
      ]);
      let contacts=[];try{const parsed=JSON.parse(contactsRow?.setting_value||"[]");if(Array.isArray(parsed))contacts=parsed;}catch(_){}
      if(!contacts.length&&legacyRow?.setting_value)contacts=[{actorId:"legacy-owner",name:"مالك التطبيق",role:"مالك التطبيق",whatsapp:String(legacyRow.setting_value)}];
      const current=contacts.find(x=>x.actorId===owner.id)||((!owner.isProgramStaff&&contacts.find(x=>x.actorId==="legacy-owner"))||null);
      return json(env,{ok:true,whatsapp:current?.whatsapp||"",contacts});
    }
    if (path === "/owner/admin/support-contact" && request.method === "PUT") {
      const b = await readJson(request); if (!b) return json(env,{error:"invalid_json"},400);
      const phone = String(b.whatsapp||"").replace(/[^0-9]/g,"");
      if (phone.length < 10 || phone.length > 15) return json(env,{error:"valid_support_whatsapp_required"},400);
      const row = await db.prepare("SELECT setting_value FROM daga_app_settings WHERE setting_key='support_contacts_v1'").first();
      let contacts=[];try{const parsed=JSON.parse(row?.setting_value||"[]");if(Array.isArray(parsed))contacts=parsed;}catch(_){}
      const role = owner.isProgramStaff ? (owner.role==="manager"?"مدير التطبيق":"موظف التطبيق") : "مالك التطبيق";
      const contact = {actorId:owner.id,name:String(owner.display_name||role).slice(0,100),role,whatsapp:phone,updatedAt:new Date().toISOString()};
      contacts=contacts.filter(x=>x&&x.actorId!==owner.id);
      contacts.push(contact);
      contacts.sort((a,b)=>({ "مالك التطبيق":0,"مدير التطبيق":1,"موظف التطبيق":2 }[a.role]??3)-({ "مالك التطبيق":0,"مدير التطبيق":1,"موظف التطبيق":2 }[b.role]??3));
      const now = new Date().toISOString();
      await db.prepare("INSERT INTO daga_app_settings (setting_key,setting_value,updated_by,updated_at) VALUES ('support_contacts_v1',?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(JSON.stringify(contacts),owner.id,now).run();
      if(!owner.isProgramStaff) await db.prepare("INSERT INTO daga_app_settings (setting_key,setting_value,updated_by,updated_at) VALUES ('support_whatsapp',?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(phone,owner.id,now).run();
      await audit(db,owner.id,"support_contact_updated","daga_app_settings",owner.id,{role,configured:true});
      return json(env,{ok:true,whatsapp:phone,contacts});
    }

    const supportContactDeleteMatch = path.match(/^\/owner\/admin\/support-contact\/([a-zA-Z0-9-]{1,80})$/);
    if (supportContactDeleteMatch && request.method === "DELETE") {
      if (owner.isProgramStaff) return json(env,{error:"program_owner_only"},403);
      const actorId = supportContactDeleteMatch[1];
      const row = await db.prepare("SELECT setting_value FROM daga_app_settings WHERE setting_key='support_contacts_v1'").first();
      let contacts=[];try{const parsed=JSON.parse(row?.setting_value||"[]");if(Array.isArray(parsed))contacts=parsed;}catch(_){}
      const target=contacts.find(x=>x&&String(x.actorId||"")===actorId);
      if(!target)return json(env,{error:"support_contact_not_found"},404);
      contacts=contacts.filter(x=>!x||String(x.actorId||"")!==actorId);
      const now=new Date().toISOString();
      await db.prepare("INSERT INTO daga_app_settings (setting_key,setting_value,updated_by,updated_at) VALUES ('support_contacts_v1',?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(JSON.stringify(contacts),owner.id,now).run();
      if(actorId==="legacy-owner") await db.prepare("UPDATE daga_app_settings SET setting_value='',updated_by=?,updated_at=? WHERE setting_key='support_whatsapp'").bind(owner.id,now).run();
      await audit(db,owner.id,"support_contact_deleted","daga_app_settings",actorId,{role:target.role||null});
      return json(env,{ok:true,contacts});
    }

    if (path === "/owner/admin/dashboard-preview" && request.method === "POST") {
      const b = await readJson(request); if (!b) return json(env,{error:"invalid_json"},400);
      const storeId = String(b.storeId || "").trim();
      const scope = b.scope === "global" ? "global" : "company";
      if (!/^[a-f0-9-]{36}$/i.test(storeId)) return json(env,{error:"valid_company_required"},400);
      const store = await db.prepare("SELECT id,display_name FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL").bind(storeId).first();
      if (!store) return json(env,{error:"company_not_found_or_not_approved"},404);
      await audit(db,owner.id,"company_dashboard_preview_opened","daga_stores",store.id,{scope,displayName:store.display_name});
      return json(env,{ok:true,storeId:store.id,scope});
    }

    if (path === "/owner/admin/overview" && request.method === "GET") {
      const [stores, pendingAccounts, plans, pendingPayments, activeEntitlements, wordBalance] = await Promise.all([
        db.prepare("SELECT s.status,COUNT(*) AS count FROM daga_stores s JOIN daga_accounts a ON a.id=s.owner_account_id WHERE s.owner_list_removed_at IS NULL AND ((s.status='pending' AND a.status='pending' AND s.onboarding_status='pending') OR (s.status='approved' AND a.status='approved' AND s.onboarding_status='approved' AND EXISTS (SELECT 1 FROM daga_entitlements e WHERE e.store_id=s.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>?)) OR (s.status='approved' AND a.status='approved' AND s.onboarding_status='preliminary_approved')) GROUP BY s.status").bind(new Date().toISOString(),new Date().toISOString()).all(),
        db.prepare("SELECT role,status,COUNT(*) AS count FROM daga_accounts WHERE role!='program_owner' GROUP BY role,status").all(),
        db.prepare("SELECT service,COUNT(*) AS count FROM daga_plans WHERE is_active=1 GROUP BY service").all(),
        db.prepare("SELECT COUNT(*) AS count FROM daga_payment_submissions WHERE status='pending_review'").first(),
        db.prepare("SELECT service,COUNT(*) AS count FROM daga_entitlements WHERE status='active' AND expires_at>? GROUP BY service").bind(new Date().toISOString()).all(),
        db.prepare("SELECT COALESCE(SUM(CASE WHEN event_type IN ('credit','adjustment','refund') THEN words ELSE -words END),0) AS remaining FROM daga_live_word_ledger").first()
      ]);
      return json(env, { ok: true, stores: stores.results || [], accounts: pendingAccounts.results || [], activePlans: plans.results || [], pendingPaymentReviews: pendingPayments?.count || 0, activeEntitlements: activeEntitlements.results || [], liveWordsOutstanding: wordBalance?.remaining || 0 });
    }

    if (path === "/owner/admin/knowledge" && request.method === "GET") {
      await ensureKnowledgeTable(db);
      const rows = await db.prepare("SELECT id,title,category,content,is_active,created_at,updated_at FROM daga_knowledge_entries ORDER BY updated_at DESC LIMIT 200").all();
      return json(env, { ok: true, entries: rows.results || [] });
    }
    if (path === "/owner/admin/knowledge" && request.method === "POST") {
      await ensureKnowledgeTable(db);
      const b = await readJson(request); if (!b) return json(env, { error: "invalid_json" }, 400);
      const title = String(b.title || "").trim().slice(0, 100);
      const category = String(b.category || "عام").trim().slice(0, 40);
      const content = String(b.content || "").trim();
      if (!title || !category || !content) return json(env, { error: "knowledge_title_category_content_required" }, 400);
      if (content.length > 4000) return json(env, { error: "knowledge_content_too_long", maxLength: 4000 }, 413);
      const count = await db.prepare("SELECT COUNT(*) AS count FROM daga_knowledge_entries").first();
      if (Number(count?.count || 0) >= 200) return json(env, { error: "knowledge_entry_limit_reached", maxEntries: 200 }, 409);
      const id = crypto.randomUUID(), now = new Date().toISOString();
      await db.prepare("INSERT INTO daga_knowledge_entries (id,title,category,content,is_active,created_by,updated_by,created_at,updated_at) VALUES (?,?,?,?,1,?,?,?,?)")
        .bind(id,title,category,content,owner.id,owner.id,now,now).run();
      await audit(db,owner.id,"knowledge_entry_created","daga_knowledge_entries",id,{title,category});
      return json(env,{ok:true,id},201);
    }
    const knowledgeMatch = path.match(/^\/owner\/admin\/knowledge\/([a-f0-9-]{36})$/i);
    if (knowledgeMatch && request.method === "PATCH") {
      await ensureKnowledgeTable(db);
      const b = await readJson(request); if (!b) return json(env, { error: "invalid_json" }, 400);
      const old = await db.prepare("SELECT id,title,category,content,is_active FROM daga_knowledge_entries WHERE id=?").bind(knowledgeMatch[1]).first();
      if (!old) return json(env,{error:"knowledge_entry_not_found"},404);
      const title = b.title === undefined ? old.title : String(b.title).trim().slice(0,100);
      const category = b.category === undefined ? old.category : String(b.category).trim().slice(0,40);
      const content = b.content === undefined ? old.content : String(b.content).trim();
      const active = b.isActive === undefined ? old.is_active : (b.isActive ? 1 : 0);
      if (!title || !category || !content) return json(env,{error:"knowledge_title_category_content_required"},400);
      if (content.length > 4000) return json(env,{error:"knowledge_content_too_long",maxLength:4000},413);
      const now = new Date().toISOString();
      await db.prepare("UPDATE daga_knowledge_entries SET title=?,category=?,content=?,is_active=?,updated_by=?,updated_at=? WHERE id=?")
        .bind(title,category,content,active,owner.id,now,knowledgeMatch[1]).run();
      await audit(db,owner.id,"knowledge_entry_updated","daga_knowledge_entries",knowledgeMatch[1],{title,category,isActive:!!active});
      return json(env,{ok:true});
    }

    if(path==="/owner/admin/audit-log"&&request.method==="GET"){
      const limit=Math.min(200,Math.max(1,Number(url.searchParams.get("limit")||100)));
      const cutoff=new Date(Date.now()-30*24*60*60*1000).toISOString();
      await db.prepare("DELETE FROM daga_audit_log WHERE julianday(created_at)<julianday(?)").bind(cutoff).run();
      await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff_audit_log (id TEXT PRIMARY KEY,actor_staff_id TEXT NOT NULL,action TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT,details_json TEXT NOT NULL,created_at TEXT NOT NULL)").run();
      await db.prepare("DELETE FROM daga_program_staff_audit_log WHERE julianday(created_at)<julianday(?)").bind(cutoff).run();
      const rows=await db.prepare(`SELECT * FROM (
        SELECT l.id,l.actor_account_id AS actor_account_id,l.action,l.target_type,l.target_id,l.details_json,l.created_at,
          COALESCE(a.display_name,'غير مسجل') AS actor_name,a.role AS actor_role,'account' AS source
        FROM daga_audit_log l LEFT JOIN daga_accounts a ON a.id=l.actor_account_id
        WHERE l.owner_archived_at IS NULL /* WHERE owner_archived_at IS NULL ORDER BY created_at DESC */
        UNION ALL
        SELECT l.id,l.actor_staff_id AS actor_account_id,l.action,l.target_type,l.target_id,l.details_json,l.created_at,
          COALESCE(s.display_name,'غير مسجل') AS actor_name,s.program_role AS actor_role,'program_staff' AS source
        FROM daga_program_staff_audit_log l LEFT JOIN daga_program_staff s ON s.id=l.actor_staff_id
      ) WHERE julianday(created_at)>=julianday(?)
      ORDER BY created_at DESC,id DESC LIMIT ?`).bind(cutoff,limit).all();
      return json(env,{ok:true,events:rows.results||[],retentionDays:30});
    }
    if(path==="/owner/admin/audit-log"&&request.method==="DELETE"){
      if(owner.isProgramStaff)return json(env,{error:"program_owner_only"},403);
      await db.prepare("DELETE FROM daga_audit_log").run();
      await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff_audit_log (id TEXT PRIMARY KEY,actor_staff_id TEXT NOT NULL,action TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT,details_json TEXT NOT NULL,created_at TEXT NOT NULL)").run();
      await db.prepare("DELETE FROM daga_program_staff_audit_log").run();
      return json(env,{ok:true});
    }
    const auditArchiveMatch=path.match(new RegExp("^/owner/admin/audit-log/([a-f0-9-]{36})/archive$","i"));
    if(auditArchiveMatch&&request.method==="POST"){
      if(owner.isProgramStaff)return json(env,{error:"program_owner_only"},403);
      const source=String(url.searchParams.get("source")||"account");
      if(source==="program_staff"){
        await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff_audit_log (id TEXT PRIMARY KEY,actor_staff_id TEXT NOT NULL,action TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT,details_json TEXT NOT NULL,created_at TEXT NOT NULL)").run();
        const row=await db.prepare("SELECT id,action,target_type FROM daga_program_staff_audit_log WHERE id=?").bind(auditArchiveMatch[1]).first();
        if(!row)return json(env,{error:"audit_record_not_found"},404);
        const result=await db.prepare("DELETE FROM daga_program_staff_audit_log WHERE id=?").bind(row.id).run();
        if(Number(result?.meta?.changes||0)!==1)return json(env,{error:"audit_record_delete_conflict"},409);
        await audit(db,owner.id,"program_staff_audit_record_deleted","daga_program_staff_audit_log",row.id,{originalAction:row.action,targetType:row.target_type});
        return json(env,{ok:true,status:"deleted"});
      }
      if(source!=="account")return json(env,{error:"invalid_audit_source"},400);
      const row=await db.prepare("SELECT id,action,target_type FROM daga_audit_log WHERE id=? AND owner_archived_at IS NULL").bind(auditArchiveMatch[1]).first();
      if(!row)return json(env,{error:"audit_record_not_found"},404);
      const now=new Date().toISOString();
      await db.prepare("UPDATE daga_audit_log SET owner_archived_at=? WHERE id=? AND owner_archived_at IS NULL").bind(now,row.id).run();
      await audit(db,owner.id,"audit_record_archived","daga_audit_log",row.id,{originalAction:row.action,targetType:row.target_type});
      return json(env,{ok:true,status:"archived"});
    }

    if (path === "/owner/admin/live-daga-rate" && request.method === "GET") {
      const setting = await db.prepare("SELECT setting_value,updated_at FROM daga_app_settings WHERE setting_key='live_daga_price_per_1000_minor'").first();
      return json(env,{ok:true,pricePer1000Minor:setting?Number(setting.setting_value):null,updatedAt:setting?.updated_at||null});
    }
    if (path === "/owner/admin/live-daga-rate" && request.method === "PUT") {
      const b = await readJson(request); if (!b) return json(env,{error:"invalid_json"},400);
      const rate = Number(b.pricePer1000Minor);
      if (!Number.isSafeInteger(rate) || rate < 1 || rate > 100000000) return json(env,{error:"invalid_character_rate"},400);
      const now = new Date().toISOString();
      const plans = await db.prepare("SELECT id,word_quota FROM daga_plans WHERE service='live_daga' AND word_quota IS NOT NULL").all();
      const statements = [
        db.prepare("INSERT INTO daga_app_settings (setting_key,setting_value,updated_by,updated_at) VALUES ('live_daga_price_per_1000_minor',?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(String(rate),owner.id,now),
        ...(plans.results||[]).map(p=>db.prepare("UPDATE daga_plans SET price_minor=?,version=version+1,updated_by=?,updated_at=? WHERE id=?").bind(Math.ceil(Number(p.word_quota)*rate/1000),owner.id,now,p.id))
      ];
      await db.batch(statements);
      await audit(db,owner.id,"live_daga_character_rate_updated","daga_app_settings","live_daga_price_per_1000_minor",{pricePer1000Minor:rate,plansRepriced:(plans.results||[]).length});
      return json(env,{ok:true,pricePer1000Minor:rate,plansRepriced:(plans.results||[]).length});
    }

    if (path === "/owner/admin/plans" && request.method === "GET") {
      const result = await db.prepare("SELECT id,service,name,price_minor,currency,duration_days,word_quota,features_json,is_active,version,updated_at,owner_archived_at FROM daga_plans WHERE owner_archived_at IS NULL ORDER BY service,name").all();
      return json(env, { ok: true, plans: result.results || [] });
    }
    if (path === "/owner/admin/plans" && request.method === "POST") {
      const b = await readJson(request); if (!b) return json(env, { error: "invalid_json" }, 400);
      const service = String(b.service || "");
      const name = String(b.name || "").trim().slice(0, 100);
      let price = Number(b.priceMinor);
      const duration = Number(b.durationDays ?? 30);
      const quota = b.wordQuota == null ? null : Number(b.wordQuota);
      if (service === "live_daga") {
        if (quota === null || !Number.isSafeInteger(quota) || quota < 1) return json(env, { error: "live_daga_character_quota_required" }, 400);
        const rateRow = await db.prepare("SELECT setting_value FROM daga_app_settings WHERE setting_key='live_daga_price_per_1000_minor'").first();
        const rate = Number(rateRow?.setting_value);
        if (!rateRow || !Number.isSafeInteger(rate) || rate < 1) return json(env, { error: "live_daga_pricing_rate_not_configured" }, 409);
        price = Math.ceil(Number(quota)*rate/1000);
        if (!Number.isSafeInteger(price) || price < 1) return json(env, { error: "calculated_plan_price_invalid" }, 400);
      }
      if (!["store","live_daga"].includes(service) || !name || !Number.isSafeInteger(price) || price < 0 || !Number.isInteger(duration) || duration < 1 || duration > 3650 || (service === "live_daga" && quota === null) || (quota !== null && (!Number.isSafeInteger(quota) || quota < 1))) return json(env, { error: "invalid_plan_fields" }, 400);
      const id = crypto.randomUUID(), now = new Date().toISOString();
      const features = service === "store" ? normalizeStoreFeatures({}) : safeObjectJson(b.features);
      if (service === "store") await db.prepare("UPDATE daga_plans SET is_active=0,version=version+1,updated_by=?,updated_at=? WHERE service='store' AND is_active=1").bind(owner.id,now).run();
      await db.prepare("INSERT INTO daga_plans (id,service,name,price_minor,currency,duration_days,word_quota,features_json,is_active,version,updated_by,updated_at) VALUES (?,?,?,?,?,?,?,?,1,1,?,?)")
        .bind(id,service,name,price,String(b.currency || "EGP").slice(0,8),duration,quota,features,owner.id,now).run();
      await audit(db,owner.id,"plan_created","daga_plans",id,{service,name,priceMinor:price});
      return json(env, { ok:true,id },201);
    }
    const planArchiveMatch = path.match(/^\/owner\/admin\/plans\/([a-f0-9-]{36})\/archive$/i);
    if (planArchiveMatch && request.method === "POST") {
      const plan = await db.prepare("SELECT id,service,name FROM daga_plans WHERE id=? AND owner_archived_at IS NULL").bind(planArchiveMatch[1]).first();
      if (!plan) return json(env,{error:"plan_not_found"},404);
      const activeOrder = await db.prepare("SELECT id FROM daga_plan_orders WHERE plan_id=? AND status IN ('awaiting_payment','payment_submitted','under_review') LIMIT 1").bind(plan.id).first();
      if (activeOrder) return json(env,{error:"plan_has_pending_orders"},409);
      const now=new Date().toISOString();
      await db.prepare("UPDATE daga_plans SET is_active=0,owner_archived_at=?,updated_at=?,updated_by=?,version=version+1 WHERE id=? AND owner_archived_at IS NULL").bind(now,now,owner.id,plan.id).run();
      await audit(db,owner.id,"plan_archived","daga_plans",plan.id,{service:plan.service,name:plan.name});
      return json(env,{ok:true,status:"archived"});
    }
    const planMatch = path.match(/^\/owner\/admin\/plans\/([a-f0-9-]{36})$/i);
    if (planMatch && request.method === "PATCH") {
      const b = await readJson(request); if (!b) return json(env, { error: "invalid_json" }, 400);
      const existing = await db.prepare("SELECT * FROM daga_plans WHERE id=?").bind(planMatch[1]).first();
      if (!existing) return json(env, { error: "plan_not_found" },404);
      const name = b.name === undefined ? existing.name : String(b.name).trim().slice(0,100);
      let price = b.priceMinor === undefined ? existing.price_minor : Number(b.priceMinor);
      const duration = b.durationDays === undefined ? existing.duration_days : Number(b.durationDays);
      const quota = b.wordQuota === undefined ? existing.word_quota : (b.wordQuota === null ? null : Number(b.wordQuota));
      const active = b.isActive === undefined ? existing.is_active : (b.isActive ? 1 : 0);
      const features = existing.service === "store"
        ? normalizeStoreFeatures({})
        : existing.features_json;
      if (existing.service === "live_daga") {
        if (quota === null || !Number.isSafeInteger(quota) || quota < 1) return json(env, { error: "live_daga_character_quota_required" }, 400);
        const rateRow = await db.prepare("SELECT setting_value FROM daga_app_settings WHERE setting_key='live_daga_price_per_1000_minor'").first();
        const rate = Number(rateRow?.setting_value);
        if (!rateRow || !Number.isSafeInteger(rate) || rate < 1) return json(env, { error: "live_daga_pricing_rate_not_configured" }, 409);
        price = Math.ceil(Number(quota)*rate/1000);
        if (!Number.isSafeInteger(price) || price < 1) return json(env, { error: "calculated_plan_price_invalid" }, 400);
      }
      if (!name || !Number.isSafeInteger(price) || price<0 || !Number.isInteger(duration) || duration<1 || duration>3650 || (existing.service === "live_daga" && quota === null) || (quota!==null&&(!Number.isSafeInteger(quota)||quota<1))) return json(env, {error:"invalid_plan_fields"},400);
      await db.prepare("UPDATE daga_plans SET name=?,price_minor=?,duration_days=?,word_quota=?,features_json=?,is_active=?,version=version+1,updated_by=?,updated_at=? WHERE id=?")
        .bind(name,price,duration,quota,features,active,owner.id,new Date().toISOString(),planMatch[1]).run();
      await audit(db,owner.id,"plan_updated","daga_plans",planMatch[1],{version:existing.version+1,storeTier:existing.service==="store"?(JSON.parse(features).tier||"standard"):null});
      return json(env, {ok:true,version:existing.version+1});
    }

    if(path==="/owner/admin/offers"&&request.method==="GET"){
      const r=await db.prepare("SELECT id,name,service,discount_type,discount_value,starts_at,ends_at,max_redemptions,redemption_count,is_active,created_at,updated_at FROM daga_offers ORDER BY created_at DESC").all();
      return json(env,{ok:true,offers:r.results||[]});
    }
    if(path==="/owner/admin/offers"&&request.method==="POST"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const name=String(b.name||"").trim().slice(0,100),service=String(b.service||""),type=String(b.discountType||""),value=Number(b.discountValue);
      const max=b.maxRedemptions==null?null:Number(b.maxRedemptions);
      let starts=null,ends=null;
      try{starts=b.startsAt?new Date(b.startsAt).toISOString():null;ends=b.endsAt?new Date(b.endsAt).toISOString():null;}catch(_){return json(env,{error:"invalid_offer_dates"},400);}
      if(!name||!["store","live_daga"].includes(service)||!["fixed_minor","percent"].includes(type)||!Number.isSafeInteger(value)||value<1||(type==="percent"&&value>100)||(max!==null&&(!Number.isInteger(max)||max<1))||(starts&&ends&&Date.parse(ends)<=Date.parse(starts)))return json(env,{error:"invalid_offer_fields"},400);
      const id=crypto.randomUUID(),now=new Date().toISOString();
      await db.prepare("INSERT INTO daga_offers (id,name,service,discount_type,discount_value,starts_at,ends_at,max_redemptions,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(id,name,service,type,value,starts,ends,max,owner.id,now,now).run();
      await audit(db,owner.id,"offer_created","daga_offers",id,{name,service,discountType:type,discountValue:value});
      return json(env,{ok:true,id},201);
    }
    const offerMatch=path.match(/^\/owner\/admin\/offers\/([a-f0-9-]{36})$/i);
    if(offerMatch&&request.method==="PATCH"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const old=await db.prepare("SELECT * FROM daga_offers WHERE id=?").bind(offerMatch[1]).first();
      if(!old)return json(env,{error:"offer_not_found"},404);
      const name=b.name===undefined?old.name:String(b.name).trim().slice(0,100);
      const value=b.discountValue===undefined?old.discount_value:Number(b.discountValue);
      const active=b.isActive===undefined?old.is_active:(b.isActive?1:0);
      let starts=old.starts_at,ends=old.ends_at;
      try{if(b.startsAt!==undefined)starts=b.startsAt?new Date(b.startsAt).toISOString():null;if(b.endsAt!==undefined)ends=b.endsAt?new Date(b.endsAt).toISOString():null;}catch(_){return json(env,{error:"invalid_offer_dates"},400);}
      if(!name||!Number.isSafeInteger(value)||value<1||(old.discount_type==="percent"&&value>100)||(starts&&ends&&Date.parse(ends)<=Date.parse(starts)))return json(env,{error:"invalid_offer_fields"},400);
      await db.prepare("UPDATE daga_offers SET name=?,discount_value=?,starts_at=?,ends_at=?,is_active=?,updated_at=? WHERE id=?").bind(name,value,starts,ends,active,new Date().toISOString(),old.id).run();
      await audit(db,owner.id,"offer_updated","daga_offers",old.id,{isActive:active});
      return json(env,{ok:true});
    }

    if (path === "/owner/admin/payment-methods" && request.method === "GET") {
      const r = await db.prepare("SELECT id,provider,display_label,destination_value,instructions,is_active,updated_at FROM daga_payment_methods ORDER BY provider").all();
      return json(env, {ok:true,methods:r.results||[]});
    }
    if (path === "/owner/admin/payment-methods" && request.method === "POST") {
      const b=await readJson(request); if(!b)return json(env, {error:"invalid_json"},400);
      const provider=String(b.provider||""), label=String(b.displayLabel||"").trim().slice(0,80), destination=String(b.destinationValue||"").trim().slice(0,160), instructions=String(b.instructions||"").trim().slice(0,1000);
      if(!["vodafone_cash","instapay"].includes(provider)||!label||!destination)return json(env, {error:"invalid_payment_method"},400);
      const id=crypto.randomUUID(), now=new Date().toISOString();
      await db.prepare("INSERT INTO daga_payment_methods (id,provider,display_label,destination_value,instructions,is_active,updated_by,updated_at) VALUES (?,?,?,?,?,1,?,?)")
        .bind(id,provider,label,destination,instructions,owner.id,now).run();
      await audit(db,owner.id,"payment_method_created","daga_payment_methods",id,{provider,label});
      return json(env, {ok:true,id},201);
    }
    const paymentMethodMatch=path.match(/^\/owner\/admin\/payment-methods\/([a-f0-9-]{36})$/i);
    if(paymentMethodMatch&&request.method==="PATCH"){
      const b=await readJson(request);if(!b)return json(env, {error:"invalid_json"},400);
      const old=await db.prepare("SELECT * FROM daga_payment_methods WHERE id=?").bind(paymentMethodMatch[1]).first();
      if(!old)return json(env, {error:"payment_method_not_found"},404);
      const label=b.displayLabel===undefined?old.display_label:String(b.displayLabel).trim().slice(0,80);
      const dest=b.destinationValue===undefined?old.destination_value:String(b.destinationValue).trim().slice(0,160);
      const instructions=b.instructions===undefined?old.instructions:String(b.instructions).trim().slice(0,1000);
      const active=b.isActive===undefined?old.is_active:(b.isActive?1:0);
      if(!label||!dest)return json(env, {error:"invalid_payment_method"},400);
      await db.prepare("UPDATE daga_payment_methods SET display_label=?,destination_value=?,instructions=?,is_active=?,updated_by=?,updated_at=? WHERE id=?").bind(label,dest,instructions,active,owner.id,new Date().toISOString(),old.id).run();
      await audit(db,owner.id,"payment_method_updated","daga_payment_methods",old.id,{provider:old.provider});
      return json(env, {ok:true});
    }

    if(path==="/owner/admin/accounts"&&request.method==="GET"){
      const r=await db.prepare("SELECT a.id,a.public_id,a.display_name,a.role,a.status,a.created_at,a.email FROM daga_accounts a ORDER BY a.created_at DESC LIMIT 1000").all();
      return json(env,{ok:true,accounts:r.results||[]});
    }

    if(path==="/owner/admin/stores"&&request.method==="GET"){
      const now=new Date().toISOString();
      const r=await db.prepare("SELECT s.id,s.public_id,s.owner_account_id,s.display_name,s.status,s.onboarding_status,s.contact_phone,s.created_at,a.email,a.display_name AS owner_name,(SELECT p.name FROM daga_entitlements e LEFT JOIN daga_plan_orders o ON o.id=e.order_id LEFT JOIN daga_plans p ON p.id=o.plan_id WHERE e.store_id=s.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>? ORDER BY e.expires_at DESC LIMIT 1) AS store_plan_name,(SELECT json_extract(p.features_json,'$.tier') FROM daga_entitlements e LEFT JOIN daga_plan_orders o ON o.id=e.order_id LEFT JOIN daga_plans p ON p.id=o.plan_id WHERE e.store_id=s.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>? ORDER BY e.expires_at DESC LIMIT 1) AS store_plan_tier,(SELECT e.expires_at FROM daga_entitlements e WHERE e.store_id=s.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>? ORDER BY e.expires_at DESC LIMIT 1) AS store_plan_expires_at,EXISTS(SELECT 1 FROM daga_entitlements ea WHERE ea.store_id=s.id AND ea.service='store' AND ea.status='active' AND ea.starts_at<=? AND ea.expires_at>?) AS store_subscription_active,(SELECT COALESCE(SUM(CASE WHEN l.event_type IN ('credit','adjustment','refund') THEN l.words ELSE -l.words END),0) FROM daga_live_word_ledger l WHERE l.store_id=s.id) AS live_words_remaining FROM daga_stores s JOIN daga_accounts a ON a.id=s.owner_account_id WHERE s.owner_list_removed_at IS NULL AND (?=1 OR ((s.status='pending' AND a.status='pending' AND s.onboarding_status='pending') OR (s.status='approved' AND a.status='approved' AND s.onboarding_status='preliminary_approved') OR (s.status='approved' AND a.status='approved' AND s.onboarding_status='approved'))) ORDER BY s.created_at DESC LIMIT 500").bind(now,now,now,now,now,now,now,now,owner.isProgramStaff?1:0).all();
      return json(env, {ok:true,stores:r.results||[]});
    }
    const storeCancelMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})\/cancel-subscription$/i);
    if(storeCancelMatch&&request.method==="POST"){
      const store=await db.prepare("SELECT id FROM daga_stores WHERE id=? AND status!='archived'").bind(storeCancelMatch[1]).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      const now=new Date().toISOString();
      const active=await db.prepare("SELECT id FROM daga_entitlements WHERE store_id=? AND service='store' AND status='active' AND starts_at<=? AND expires_at>? ORDER BY expires_at DESC LIMIT 1").bind(store.id,now,now).first();
      if(!active)return json(env,{error:"no_active_store_subscription"},409);
      await db.batch([
        db.prepare("UPDATE daga_entitlements SET status='revoked' WHERE store_id=? AND service='store' AND status='active'").bind(store.id),
        db.prepare("UPDATE daga_plan_orders SET status='cancelled',updated_at=? WHERE store_id=? AND status='awaiting_payment'").bind(now,store.id),
        db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE account_id IN (SELECT owner_account_id FROM daga_stores WHERE id=? UNION SELECT account_id FROM daga_store_memberships WHERE store_id=?) AND revoked_at IS NULL").bind(now,store.id,store.id),
        db.prepare("UPDATE daga_accounts SET status='suspended',updated_at=? WHERE id IN (SELECT owner_account_id FROM daga_stores WHERE id=? UNION SELECT account_id FROM daga_store_memberships WHERE store_id=?) AND role IN ('store_owner','manager','employee')").bind(now,store.id,store.id),
        db.prepare("UPDATE daga_store_memberships SET status='suspended',updated_at=? WHERE store_id=? AND status='active'").bind(now,store.id),
        db.prepare("DELETE FROM daga_account_credentials WHERE account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?)").bind(store.id),
        db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=? WHERE email=(SELECT email FROM daga_accounts WHERE id=(SELECT owner_account_id FROM daga_stores WHERE id=?)) AND consumed_at IS NULL AND (internal_identity LIKE 'setup:%' OR internal_identity LIKE 'recovery:%')").bind(now,store.id),
        db.prepare("UPDATE daga_stores SET owner_list_removed_at=?,status='suspended',updated_at=? WHERE id=?").bind(now,now,store.id)
      ]);
      await audit(db,owner.id,"store_subscription_cancelled_and_access_revoked","daga_stores",store.id,{cancelledByOwner:true,archived:true,ownerAccountDisabled:true,membersSuspended:true,sessionsRevoked:true,credentialsRemoved:true});
      return json(env,{ok:true,status:"cancelled_and_archived",accessRevoked:true,reRegistrationRequired:true});
    }
    const storeArchiveMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})\/archive$/i);
    if(storeArchiveMatch&&request.method==="POST"){
      const store=await db.prepare("SELECT id,status FROM daga_stores WHERE id=? AND status!='archived'").bind(storeArchiveMatch[1]).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      const now=new Date().toISOString();
      const active=await db.prepare("SELECT id FROM daga_entitlements WHERE store_id=? AND service='store' AND status='active' AND starts_at<=? AND expires_at>? LIMIT 1").bind(store.id,now,now).first();
      if(active)return json(env,{error:"active_subscription_must_be_cancelled_first"},409);
      // An order that is only awaiting payment has no submitted payment to review;
      // cancel it as part of removing the store. Never auto-cancel a submitted payment.
      const pendingReview=await db.prepare("SELECT o.id FROM daga_plan_orders o WHERE o.store_id=? AND o.status IN ('payment_submitted','under_review') LIMIT 1").bind(store.id).first();
      if(pendingReview)return json(env,{error:"payment_review_must_be_resolved_before_removal"},409);
      await db.batch([
        db.prepare("UPDATE daga_plan_orders SET status='cancelled',updated_at=? WHERE store_id=? AND status='awaiting_payment'").bind(now,store.id),
        db.prepare("UPDATE daga_entitlements SET status='revoked' WHERE store_id=? AND service='store' AND status='active'").bind(store.id),
        db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE account_id IN (SELECT owner_account_id FROM daga_stores WHERE id=? UNION SELECT account_id FROM daga_store_memberships WHERE store_id=?) AND revoked_at IS NULL").bind(now,store.id,store.id),
        db.prepare("UPDATE daga_accounts SET status='suspended',updated_at=? WHERE id IN (SELECT owner_account_id FROM daga_stores WHERE id=? UNION SELECT account_id FROM daga_store_memberships WHERE store_id=?) AND role IN ('store_owner','manager','employee')").bind(now,store.id,store.id),
        db.prepare("UPDATE daga_store_memberships SET status='suspended',updated_at=? WHERE store_id=? AND status='active'").bind(now,store.id),
        db.prepare("DELETE FROM daga_account_credentials WHERE account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?)").bind(store.id),
        db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=? WHERE email=(SELECT email FROM daga_accounts WHERE id=(SELECT owner_account_id FROM daga_stores WHERE id=?)) AND consumed_at IS NULL AND (internal_identity LIKE 'setup:%' OR internal_identity LIKE 'recovery:%')").bind(now,store.id),
        db.prepare("UPDATE daga_stores SET owner_list_removed_at=?,status='suspended',updated_at=? WHERE id=?").bind(now,now,store.id)
      ]);
      await audit(db,owner.id,"store_access_revoked_and_archived","daga_stores",store.id,{archived:true,ownerAccountDisabled:true,sessionsRevoked:true,cancelledUnpaidOrders:true});
      return json(env,{ok:true,status:"archived"});
    }

    const storeContactMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})\/contact$/i);
    if(storeContactMatch&&request.method==="PATCH"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const store=await db.prepare("SELECT id FROM daga_stores WHERE id=?").bind(storeContactMatch[1]).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      const raw=String(b.contactPhone??"").trim();
      let contactPhone=raw.replace(/\D/g,"");
      if(raw&&contactPhone.startsWith("00"))contactPhone=contactPhone.slice(2);
      if(raw&&(contactPhone.length<10||contactPhone.length>15))return json(env,{error:"invalid_contact_phone"},400);
      const now=new Date().toISOString();
      await db.prepare("UPDATE daga_stores SET contact_phone=?,updated_at=? WHERE id=?").bind(contactPhone,now,store.id).run();
      await audit(db,owner.id,"store_contact_phone_updated","daga_stores",store.id,{contactPhoneUpdated:true,hasContactPhone:Boolean(contactPhone)});
      return json(env,{ok:true,contactPhone});
    }

    const storeEditMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})$/i);
    if(storeEditMatch&&request.method==="PATCH"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const store=await db.prepare("SELECT id,display_name FROM daga_stores WHERE id=?").bind(storeEditMatch[1]).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      const displayName=b.displayName===undefined?store.display_name:String(b.displayName).trim().slice(0,120);
      if(!displayName)return json(env,{error:"display_name_required"},400);
      await db.prepare("UPDATE daga_stores SET display_name=?,updated_at=? WHERE id=?").bind(displayName,new Date().toISOString(),store.id).run();
      await audit(db,owner.id,"store_display_name_changed","daga_stores",store.id,{shopNameUpdated:true});
      return json(env,{ok:true,displayName});
    }

    const setupEmailMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})\/setup-email$/i);
    if(setupEmailMatch&&request.method==="POST"){
      const result=await sendCompanySetupCodeForStore(env,db,setupEmailMatch[1]);
      if(!result.ok)return json(env,{error:result.error},502);
      await audit(db,owner.id,result.alreadyConfigured?"store_password_already_configured":"store_password_setup_email_sent","daga_stores",setupEmailMatch[1],{emailMasked:result.emailMasked||null});
      return json(env,{ok:true,...result});
    }

    const finalizeMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})\/finalize$/i);
    if(finalizeMatch&&request.method==="POST"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      if(b.paymentConfirmed!==true)return json(env,{error:"payment_confirmation_required"},409);
      const store=await db.prepare("SELECT id,owner_account_id,status,onboarding_status,onboarding_order_id FROM daga_stores WHERE id=?").bind(finalizeMatch[1]).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      if(store.status!=="approved"||store.onboarding_status!=="preliminary_approved"||store.onboarding_order_id)return json(env,{error:"store_not_ready_for_final_activation"},409);
      const pendingPayment=await db.prepare("SELECT ps.id FROM daga_payment_submissions ps JOIN daga_plan_orders o ON o.id=ps.order_id JOIN daga_plans p ON p.id=o.plan_id WHERE o.store_id=? AND p.service='store' AND ps.status='pending_review' AND o.status IN ('payment_submitted','under_review') LIMIT 1").bind(store.id).first();
      if(pendingPayment)return json(env,{error:"company_payment_submission_pending_review",message:"الشركة قدمت إثبات دفع بالفعل. راجع طلب الدفع من جدول مراجعة المدفوعات بدل التفعيل اليدوي."},409);
      const plan=await db.prepare("SELECT id,service,name,price_minor,currency,duration_days,version,is_active FROM daga_plans WHERE id=?").bind(String(b.planId||"")).first();
      if(!plan||plan.service!=="store"||!plan.is_active)return json(env,{error:"active_store_plan_required"},400);
      const price=Number(b.agreedPriceMinor);
      if(!Number.isSafeInteger(price)||price<0)return json(env,{error:"valid_agreed_price_required"},400);
      const now=new Date().toISOString(),orderId=crypto.randomUUID(),entitlementId=crypto.randomUUID();
      const expires=new Date(Date.now()+Number(plan.duration_days)*86400000).toISOString();
      const results=await db.batch([
        db.prepare("INSERT INTO daga_plan_orders (id,account_id,store_id,plan_id,plan_version,agreed_price_minor,currency,status,created_at,updated_at) SELECT ?,?,?,?,?,?,?,'paid_approved',?,? WHERE EXISTS (SELECT 1 FROM daga_stores s JOIN daga_accounts a ON a.id=s.owner_account_id WHERE s.id=? AND s.owner_account_id=? AND s.status='approved' AND s.onboarding_status='preliminary_approved' AND s.onboarding_order_id IS NULL AND a.role='store_owner' AND a.status='approved')").bind(orderId,store.owner_account_id,store.id,plan.id,plan.version,price,plan.currency||"EGP",now,now,store.id,store.owner_account_id),
        db.prepare("UPDATE daga_stores SET status='approved',onboarding_status='approved',onboarding_order_id=?,onboarding_payment_method_id=NULL,onboarding_offer_name=?,updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM daga_plan_orders WHERE id=? AND status='paid_approved')").bind(orderId,String(b.offerName||"").trim().slice(0,120)||null,now,store.id,orderId),
        db.prepare("UPDATE daga_accounts SET status='approved',updated_at=? WHERE id=? AND role='store_owner' AND status='approved' AND EXISTS (SELECT 1 FROM daga_stores WHERE id=? AND status='approved' AND onboarding_order_id=?)").bind(now,store.owner_account_id,store.id,orderId),
        db.prepare("INSERT INTO daga_entitlements (id,account_id,store_id,service,order_id,starts_at,expires_at,status,created_at) SELECT ?,?,?, 'store',?,?,?,'active',? WHERE EXISTS (SELECT 1 FROM daga_stores s JOIN daga_accounts a ON a.id=s.owner_account_id WHERE s.id=? AND s.status='approved' AND s.onboarding_order_id=? AND a.id=? AND a.status='approved' AND a.role='store_owner')").bind(entitlementId,store.owner_account_id,store.id,orderId,now,expires,now,store.id,orderId,store.owner_account_id)
      ]);
      if(results.some(r=>Number(r?.meta?.changes||0)!==1))return json(env,{error:"store_final_activation_conflict_retry"},409);
      await audit(db,owner.id,"store_final_activation_completed","daga_stores",store.id,{orderId,planId:plan.id,agreedPriceMinor:price,paymentManuallyConfirmed:true});
      const setupEmail=await sendCompanySetupCodeForStore(env,db,store.id);
      if(!setupEmail.ok)await audit(db,owner.id,"store_password_setup_email_failed","daga_stores",store.id,{error:setupEmail.error});
      return json(env,{ok:true,status:"approved",orderId,entitlementId,planName:plan.name,agreedPriceMinor:price,expiresAt:expires,setupEmail});
    }

    const onboardingMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})\/onboarding$/i);
    if(onboardingMatch&&request.method==="POST"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const store=await db.prepare("SELECT id,owner_account_id,onboarding_status FROM daga_stores WHERE id=?").bind(onboardingMatch[1]).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      if(store.onboarding_status!=="preliminary_approved")return json(env,{error:"preliminary_approval_required"},409);
      const plan=await db.prepare("SELECT id,service,name,price_minor,currency,duration_days,version,is_active FROM daga_plans WHERE id=?").bind(String(b.planId||"")).first();
      if(!plan||plan.service!=="store"||!plan.is_active)return json(env,{error:"active_store_plan_required"},400);
      const methodId=String(b.paymentMethodId||"").trim();
      const method=methodId?await db.prepare("SELECT id,is_active FROM daga_payment_methods WHERE id=?").bind(methodId).first():null;
      if(methodId&&(!method||!method.is_active))return json(env,{error:"active_payment_method_required"},400);
      const price=Number(b.agreedPriceMinor);
      if(!Number.isSafeInteger(price)||price<0)return json(env,{error:"valid_agreed_price_required"},400);
      const now=new Date().toISOString(),orderId=crypto.randomUUID();
      await db.batch([
        db.prepare("INSERT INTO daga_plan_orders (id,account_id,store_id,plan_id,plan_version,agreed_price_minor,currency,status,created_at,updated_at) VALUES (?,?,?,?,?,?,?,'awaiting_payment',?,?)").bind(orderId,store.owner_account_id,store.id,plan.id,plan.version,price,plan.currency||"EGP",now,now),
        db.prepare("UPDATE daga_stores SET onboarding_order_id=?,onboarding_payment_method_id=?,onboarding_offer_name=?,updated_at=? WHERE id=?").bind(orderId,method?method.id:null,String(b.offerName||"").trim().slice(0,120)||null,now,store.id)
      ]);
      await audit(db,owner.id,"shop_onboarding_agreement_recorded","daga_stores",store.id,{orderId,planId:plan.id,paymentMethodId:method?method.id:null,agreedPriceMinor:price,manualWhatsAppAgreement:true});
      return json(env,{ok:true,orderId,planName:plan.name,agreedPriceMinor:price,currency:plan.currency||"EGP",paymentMethodId:method?method.id:null});
    }

    const storeMatch=path.match(/^\/owner\/admin\/stores\/([a-f0-9-]{36})\/decision$/i);
    if(storeMatch&&request.method==="POST"){
      const b=await readJson(request);if(!b)return json(env, {error:"invalid_json"},400);
      if(!["preliminary_approved","approved","rejected","suspended"].includes(b.status))return json(env, {error:"invalid_store_status"},400);
      const store=await db.prepare("SELECT id,owner_account_id,status,onboarding_status,onboarding_order_id FROM daga_stores WHERE id=?").bind(storeMatch[1]).first();
      if(!store)return json(env, {error:"store_not_found"},404);
      if(b.status==="approved" && store.onboarding_status!=="preliminary_approved")return json(env,{error:"preliminary_approval_required"},409);
      if(b.status==="preliminary_approved" && store.onboarding_status!=="pending")return json(env,{error:"store_not_pending_preliminary_approval"},409);
      const now=new Date().toISOString();
      if(b.status==="preliminary_approved"){
        const approvalResults=await db.batch([
          db.prepare("UPDATE daga_stores SET status='approved',onboarding_status='preliminary_approved',updated_at=? WHERE id=? AND status='pending'").bind(now,store.id),
          db.prepare("UPDATE daga_accounts SET status='approved',updated_at=? WHERE id=? AND role='store_owner' AND status='pending'").bind(now,store.owner_account_id)
        ]);
        if(approvalResults.some(result=>Number(result?.meta?.changes||0)!==1))return json(env,{error:"company_preliminary_approval_conflict_retry"},409);
      }else if(b.status==="approved"){
        return json(env,{error:"final_payment_confirmation_required",message:"لا يمكن تفعيل الشركه من قرار الموافقة العام. استخدم إجراء التفعيل النهائي بعد مراجعة إثبات الدفع وتأكيد استلام المبلغ."},409);
      }else{
        await db.batch([
          db.prepare("UPDATE daga_stores SET status=?,onboarding_status=?,updated_at=? WHERE id=?").bind(b.status,b.status,now,store.id),
          db.prepare("UPDATE daga_accounts SET status=?,updated_at=? WHERE id=? AND role='store_owner'").bind(b.status,now,store.owner_account_id)
        ]);
      }
      await audit(db,owner.id,"store_status_changed","daga_stores",store.id,{from:store.onboarding_status,to:b.status});
      return json(env, {ok:true,status:b.status});
    }

    if(path==="/owner/admin/payments"&&request.method==="GET"){
      const r=await db.prepare("SELECT ps.id,ps.order_id,ps.payment_method_id,ps.claimed_amount_minor,ps.transaction_reference,ps.receipt_url,ps.submitted_at,ps.status,o.account_id,o.store_id,o.plan_id,o.agreed_price_minor,o.currency,o.status AS order_status,pm.provider,pm.display_label FROM daga_payment_submissions ps JOIN daga_plan_orders o ON o.id=ps.order_id JOIN daga_payment_methods pm ON pm.id=ps.payment_method_id WHERE ps.owner_archived_at IS NULL ORDER BY ps.submitted_at DESC LIMIT 500").all();
      return json(env, {ok:true,payments:r.results||[]});
    }
    const paymentArchiveMatch=path.match(/^\/owner\/admin\/payments\/([a-f0-9-]{36})\/archive$/i);
    if(paymentArchiveMatch&&request.method==="POST"){
      const payment=await db.prepare("SELECT id,status FROM daga_payment_submissions WHERE id=? AND owner_archived_at IS NULL").bind(paymentArchiveMatch[1]).first();
      if(!payment)return json(env,{error:"payment_not_found"},404);
      if(payment.status==="pending_review")return json(env,{error:"pending_payment_cannot_be_archived"},409);
      const now=new Date().toISOString();
      await db.prepare("UPDATE daga_payment_submissions SET owner_archived_at=? WHERE id=? AND owner_archived_at IS NULL").bind(now,payment.id).run();
      await audit(db,owner.id,"payment_record_archived","daga_payment_submissions",payment.id,{status:payment.status});
      return json(env,{ok:true,status:"archived"});
    }
    const reviewMatch=path.match(/^\/owner\/admin\/payments\/([a-f0-9-]{36})\/review$/i);
    if(reviewMatch&&request.method==="POST"){
      const b=await readJson(request);if(!b)return json(env, {error:"invalid_json"},400);
      if(!["confirmed","rejected"].includes(b.status))return json(env, {error:"invalid_payment_decision"},400);
      const sub=await db.prepare("SELECT ps.*,o.account_id,o.store_id,o.plan_id,o.agreed_price_minor,o.currency,o.status AS order_status,p.service,p.duration_days,p.word_quota FROM daga_payment_submissions ps JOIN daga_plan_orders o ON o.id=ps.order_id JOIN daga_plans p ON p.id=o.plan_id WHERE ps.id=?").bind(reviewMatch[1]).first();
      if(!sub)return json(env, {error:"payment_submission_not_found"},404);
      if(sub.status!=="pending_review"||!["payment_submitted","under_review"].includes(sub.order_status))return json(env, {error:"payment_already_reviewed_or_order_not_reviewable"},409);
      if(b.status==="confirmed"&&Number(sub.claimed_amount_minor)!==Number(sub.agreed_price_minor))return json(env, {error:"claimed_amount_does_not_match_order_price"},409);
      const now=new Date().toISOString();
      const statements=[
        db.prepare("UPDATE daga_payment_submissions SET status=?,reviewed_by=?,reviewed_at=? WHERE id=? AND status='pending_review' AND EXISTS (SELECT 1 FROM daga_plan_orders o WHERE o.id=daga_payment_submissions.order_id AND o.status IN ('payment_submitted','under_review'))").bind(b.status,owner.id,now,sub.id),
        db.prepare("UPDATE daga_plan_orders SET status=?,updated_at=? WHERE id=? AND status IN ('payment_submitted','under_review') AND EXISTS (SELECT 1 FROM daga_payment_submissions ps WHERE ps.id=? AND ps.status=? AND ps.reviewed_by=? AND ps.reviewed_at=?)").bind(b.status==="confirmed"?"paid_approved":"rejected",now,sub.order_id,sub.id,b.status,owner.id,now)
      ];
      if(b.status==="confirmed"){
        const entitlementId=crypto.randomUUID(), starts=now, expires=new Date(Date.now()+Number(sub.duration_days)*86400000).toISOString();
        statements.push(db.prepare("INSERT INTO daga_entitlements (id,account_id,store_id,service,order_id,starts_at,expires_at,status) SELECT ?,?,?,?,?,?,?,'active' WHERE EXISTS (SELECT 1 FROM daga_payment_submissions ps JOIN daga_plan_orders o ON o.id=ps.order_id WHERE ps.id=? AND ps.status='confirmed' AND ps.reviewed_by=? AND ps.reviewed_at=? AND o.status='paid_approved')").bind(entitlementId,sub.account_id,sub.store_id,sub.service,sub.order_id,starts,expires,sub.id,owner.id,now));
        if(sub.service==="live_daga"&&Number(sub.word_quota)>0) statements.push(db.prepare("INSERT INTO daga_live_word_ledger (id,account_id,store_id,order_id,event_type,words,request_id,note) SELECT ?,?,?,?,'credit',?,?,? WHERE EXISTS (SELECT 1 FROM daga_payment_submissions ps JOIN daga_plan_orders o ON o.id=ps.order_id WHERE ps.id=? AND ps.status='confirmed' AND ps.reviewed_by=? AND ps.reviewed_at=? AND o.status='paid_approved')").bind(crypto.randomUUID(),sub.account_id,sub.store_id,sub.order_id,Number(sub.word_quota),"order:"+sub.order_id,"Owner-confirmed LIVE DAGA purchase",sub.id,owner.id,now));
        if(sub.service==="store") statements.push(db.prepare("UPDATE daga_stores SET owner_list_removed_at=NULL,onboarding_status=CASE WHEN onboarding_status='preliminary_approved' THEN 'approved' ELSE onboarding_status END,onboarding_order_id=CASE WHEN onboarding_status='preliminary_approved' AND onboarding_order_id IS NULL THEN ? ELSE onboarding_order_id END,updated_at=? WHERE id=? AND status='approved' AND EXISTS (SELECT 1 FROM daga_plan_orders WHERE id=? AND status='paid_approved')").bind(sub.order_id,now,sub.store_id,sub.order_id));
      }
      const reviewResults = await db.batch(statements);
      if (Number(reviewResults?.[0]?.meta?.changes || 0) !== 1 ||
          Number(reviewResults?.[1]?.meta?.changes || 0) !== 1 ||
          reviewResults.slice(2).some(result => Number(result?.meta?.changes || 0) !== 1)) {
        return json(env, {error:"payment_review_state_changed_retry"},409);
      }
      await audit(db,owner.id,"payment_reviewed","daga_payment_submissions",sub.id,{status:b.status,orderId:sub.order_id});
      return json(env, {ok:true,status:b.status});
    }

    if(path==="/owner/admin/words/adjust"&&request.method==="POST"){
      const b=await readJson(request);if(!b)return json(env, {error:"invalid_json"},400);
      const accountId=String(b.accountId||""), storeId=b.storeId?String(b.storeId):null, words=Number(b.words), requestId=String(b.requestId||"").trim(), note=String(b.note||"").trim().slice(0,240);
      if(!/^[a-f0-9-]{36}$/i.test(accountId)||!Number.isSafeInteger(words)||words<1||words>100000000||requestId.length<12||requestId.length>128)return json(env, {error:"invalid_word_adjustment"},400);
      const adjustmentNote=note||"Owner adjustment";
      const account=await db.prepare("SELECT id,role,status,store_id FROM daga_accounts WHERE id=?").bind(accountId).first();
      if(!account||account.status!=="approved"||account.role!=="store_owner")return json(env, {error:"approved_store_owner_required"},404);
      const ownedStore=await db.prepare("SELECT id FROM daga_stores WHERE owner_account_id=? AND status='approved' ORDER BY created_at DESC LIMIT 1").bind(accountId).first();
      if(!ownedStore)return json(env,{error:"approved_owned_store_required"},409);
      const resolvedStoreId=ownedStore.id;
      if(storeId&&storeId!==resolvedStoreId)return json(env, {error:"store_account_mismatch"},409);
      const prior=await db.prepare("SELECT id,account_id,store_id,event_type,words,note FROM daga_live_word_ledger WHERE request_id=?").bind(requestId).first();
      if(prior){
        const same=prior.account_id===accountId&&prior.store_id===resolvedStoreId&&prior.event_type==="credit"&&Number(prior.words)===words&&prior.note===adjustmentNote;
        return same?json(env,{ok:true,duplicate:true,entryId:prior.id}):json(env,{error:"word_adjustment_request_id_conflict"},409);
      }
      const id=crypto.randomUUID();
      try {
        await db.prepare("INSERT INTO daga_live_word_ledger (id,account_id,store_id,event_type,words,request_id,note) VALUES (?,?,?,'credit',?,?,?)").bind(id,accountId,resolvedStoreId,words,requestId,adjustmentNote).run();
      } catch (_) {
        const duplicate = await db.prepare("SELECT id,account_id,store_id,event_type,words,note FROM daga_live_word_ledger WHERE request_id=?").bind(requestId).first();
        if (duplicate) {
          const same=duplicate.account_id===accountId&&duplicate.store_id===resolvedStoreId&&duplicate.event_type==="credit"&&Number(duplicate.words)===words&&duplicate.note===adjustmentNote;
          return same?json(env,{ok:true,duplicate:true,entryId:duplicate.id}):json(env,{error:"word_adjustment_request_id_conflict"},409);
        }
        return json(env, {error:"word_adjustment_conflict"},409);
      }
      await audit(db,owner.id,"live_words_credited","daga_live_word_ledger",id,{accountId,words,requestId});
      return json(env, {ok:true,entryId:id},201);
    }

    if(path==="/owner/admin/dashboard-layout"&&request.method==="GET"){
      const storeId=String(url.searchParams.get("storeId")||"").trim();
      if(storeId){
        const store=await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL").bind(storeId).first();
        if(!store)return json(env,{error:"company_not_found"},404);
      }
      const row=storeId
        ? await db.prepare("SELECT id,scope,store_id,layout_json,version,updated_at FROM daga_dashboard_layouts WHERE scope='store' AND store_id=?").bind(storeId).first()
        : await db.prepare("SELECT id,scope,store_id,layout_json,version,updated_at FROM daga_dashboard_layouts WHERE scope='global' AND store_id IS NULL").first();
      let layout=null;
      if(row){try{layout=JSON.parse(row.layout_json)}catch(_){return json(env,{error:"stored_layout_invalid"},500)}}
      return json(env,{ok:true,scope:storeId?"store":"global",storeId:storeId||null,layout,version:Number(row?.version||0),updatedAt:row?.updated_at||null});
    }
    if(path==="/owner/admin/dashboard-layout"&&request.method==="PUT"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const storeId=b.storeId?String(b.storeId).trim():null;
      if(storeId&&!/^[a-f0-9-]{36}$/i.test(storeId))return json(env,{error:"invalid_company_id"},400);
      if(storeId){
        const store=await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL").bind(storeId).first();
        if(!store)return json(env,{error:"company_not_found"},404);
      }
      const checked=validateDashboardLayout(b.layout);
      if(!checked.ok)return json(env,{error:"invalid_dashboard_layout",detail:checked.error},400);
      const scope=storeId?"store":"global",now=new Date().toISOString(),id=crypto.randomUUID();
      const existing=storeId
        ? await db.prepare("SELECT id,version FROM daga_dashboard_layouts WHERE scope='store' AND store_id=?").bind(storeId).first()
        : await db.prepare("SELECT id,version FROM daga_dashboard_layouts WHERE scope='global' AND store_id IS NULL").first();
      const layoutId=existing?.id||id,nextVersion=Number(existing?.version||0)+1,layoutJson=JSON.stringify(checked.layout);
      const note=String(b.changeNote||"Owner dashboard layout update").trim().slice(0,240);
      const statements=[
        db.prepare("INSERT INTO daga_dashboard_layouts (id,scope,store_id,layout_json,version,updated_by,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT DO UPDATE SET layout_json=excluded.layout_json,version=excluded.version,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(layoutId,scope,storeId,layoutJson,nextVersion,owner.id,now),
        db.prepare("INSERT INTO daga_dashboard_layout_versions (id,layout_id,version,layout_json,changed_by,change_note,created_at) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),layoutId,nextVersion,layoutJson,owner.id,note,now)
      ];
      await db.batch(statements);
      await audit(db,owner.id,"dashboard_layout_saved","daga_dashboard_layouts",layoutId,{scope,storeId,version:nextVersion,columnCount:checked.layout.columns.length});
      return json(env,{ok:true,id:layoutId,scope,storeId,version:nextVersion,layout:checked.layout});
    }
    if(path==="/owner/admin/dashboard-layout/history"&&request.method==="GET"){
      const storeId=String(url.searchParams.get("storeId")||"").trim()||null;
      const row=storeId
        ? await db.prepare("SELECT id FROM daga_dashboard_layouts WHERE scope='store' AND store_id=?").bind(storeId).first()
        : await db.prepare("SELECT id FROM daga_dashboard_layouts WHERE scope='global' AND store_id IS NULL").first();
      if(!row)return json(env,{ok:true,versions:[]});
      const limit=Math.max(1,Math.min(50,Number(url.searchParams.get("limit")||20)));
      const versions=await db.prepare("SELECT version,change_note,created_at FROM daga_dashboard_layout_versions WHERE layout_id=? ORDER BY version DESC LIMIT ?").bind(row.id,limit).all();
      return json(env,{ok:true,versions:versions.results||[]});
    }

    if(path==="/owner/admin/store-labels"&&request.method==="GET"){
      const storeId=String(url.searchParams.get("storeId")||"").trim();
      if(!storeId)return json(env,{error:"storeId_required"},400);
      const store=await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL").bind(storeId).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      const rows=await db.prepare("SELECT target_key,display_name FROM daga_store_layout_labels WHERE store_id=? ORDER BY target_key").bind(storeId).all();
      return json(env,{ok:true,labels:Object.fromEntries((rows.results||[]).map(x=>[x.target_key,x.display_name]))});
    }
    if(path==="/owner/admin/store-labels"&&request.method==="PUT"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const storeId=String(b.storeId||"").trim(),targetKey=String(b.targetKey||"").trim(),displayName=String(b.displayName||"").trim().slice(0,80);
      if(!/^[a-f0-9-]{36}$/i.test(storeId)||! /^(column|entry):[A-Za-z0-9_-]{3,120}$/.test(targetKey)||!displayName)return json(env,{error:"invalid_store_label"},400);
      const store=await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL").bind(storeId).first();
      if(!store)return json(env,{error:"store_not_found"},404);
      const now=new Date().toISOString();
      await db.prepare("INSERT INTO daga_store_layout_labels (id,store_id,target_key,display_name,updated_by,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(store_id,target_key) DO UPDATE SET display_name=excluded.display_name,updated_by=excluded.updated_by,updated_at=excluded.updated_at").bind(crypto.randomUUID(),storeId,targetKey,displayName,owner.id,now).run();
      await audit(db,owner.id,"store_layout_label_updated","daga_store_layout_labels",storeId,{targetKey});
      return json(env,{ok:true,storeId,targetKey,displayName});
    }
    if(path==="/owner/admin/columns"&&request.method==="GET"){
      const r=await db.prepare("SELECT id,scope,store_id,stable_key,display_name,data_type,behavior_json,calculation_key,is_enabled,updated_at FROM daga_column_definitions ORDER BY scope,store_id,stable_key").all();
      return json(env, {ok:true,columns:r.results||[]});
    }
    const columnMatch = path.match(/^\/owner\/admin\/columns\/([a-f0-9-]{36})$/i);
    if(columnMatch&&request.method==="PATCH"){
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const old=await db.prepare("SELECT id,scope,store_id,stable_key,display_name,is_enabled FROM daga_column_definitions WHERE id=?").bind(columnMatch[1]).first();
      if(!old)return json(env,{error:"column_not_found"},404);
      const label=b.displayName===undefined?old.display_name:String(b.displayName).trim().slice(0,80);
      const enabled=b.isEnabled===undefined?old.is_enabled:(b.isEnabled?1:0);
      if(!label)return json(env,{error:"invalid_display_name"},400);
      await db.prepare("UPDATE daga_column_definitions SET display_name=?,is_enabled=?,updated_by=?,updated_at=? WHERE id=?").bind(label,enabled,owner.id,new Date().toISOString(),old.id).run();
      await audit(db,owner.id,"column_definition_updated","daga_column_definitions",old.id,{scope:old.scope,storeId:old.store_id,stableKey:old.stable_key});
      return json(env,{ok:true});
    }

    if(path==="/owner/admin/columns"&&request.method==="POST"){
      const b=await readJson(request);if(!b)return json(env, {error:"invalid_json"},400);
      const scope=String(b.scope||""), storeId=b.storeId?String(b.storeId):null, key=String(b.stableKey||"").trim(), label=String(b.displayName||"").trim().slice(0,80), dataType=String(b.dataType||"text");
      if(!["system_default","store"].includes(scope)||!key||!/^[a-z][a-z0-9_]{1,63}$/.test(key)||!label||!["text","number","currency","date","boolean"].includes(dataType)||(scope==="store"&&!storeId)||(scope==="system_default"&&storeId))return json(env, {error:"invalid_column_definition"},400);
      const behavior=safeObjectJson(b.behavior), calc=b.calculationKey?String(b.calculationKey).slice(0,80):null;
      const id=crypto.randomUUID(),now=new Date().toISOString();
      await db.prepare("INSERT INTO daga_column_definitions (id,scope,store_id,stable_key,display_name,data_type,behavior_json,calculation_key,is_enabled,updated_by,updated_at) VALUES (?,?,?,?,?,?,?,?,1,?,?)").bind(id,scope,storeId,key,label,dataType,behavior,calc,owner.id,now).run();
      await audit(db,owner.id,"column_definition_created","daga_column_definitions",id,{scope,storeId,stableKey:key});
      return json(env, {ok:true,id},201);
    }



    if (path === "/owner/admin/program-team" && request.method === "GET") {
      await ensureProgramStaffTable(db);
      const rows=await db.prepare("SELECT id,display_name,email,program_role,status,permissions_json,created_at,updated_at FROM daga_program_staff ORDER BY created_at DESC").all();
      return json(env,{ok:true,members:(rows.results||[]).map(x=>({...x,permissions:parseProgramPermissions(x.permissions_json)}))});
    }
    if (path === "/owner/admin/program-team" && request.method === "POST") {
      await ensureProgramStaffTable(db);
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const name=String(b.name||"").trim().slice(0,100),email=String(b.email||"").trim().toLowerCase(),role=String(b.role||"");
      if(!name||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!["manager","employee"].includes(role))return json(env,{error:"valid_name_email_and_program_role_required"},400);
      const checked=validateProgramPermissions(b.permissions);if(!checked.ok)return json(env,{error:checked.error},400);
      const existing=await db.prepare("SELECT id,status FROM daga_program_staff WHERE lower(email)=?").bind(email).first();
      if(existing&&existing.status!=="deleted")return json(env,{error:"program_team_email_already_exists"},409);
      const id=existing?.id||crypto.randomUUID(),token=randomProgramToken(),tokenHash=await hashProgramToken(token),now=new Date().toISOString(),expires=new Date(Date.now()+86400000).toISOString();
      const inviteUrl="https://dagamobile10-creator.github.io/DAGA/team/?v=20261212-v30-parity#activate?email="+encodeURIComponent(email)+"&code="+encodeURIComponent(token);
      if(existing){
        await db.prepare("UPDATE daga_program_staff SET display_name=?,email=?,program_role=?,status='invited',permissions_json=?,invite_token_hash=?,invite_expires_at=?,invited_at=?,activated_at=NULL,password_salt=NULL,password_hash=NULL,password_iterations=NULL,updated_at=?,created_by=?,updated_by=NULL WHERE id=?").bind(name,email,role,JSON.stringify(checked.value),tokenHash,expires,now,now,owner.id,id).run();
      }else{
        await db.prepare("INSERT INTO daga_program_staff (id,display_name,email,program_role,status,permissions_json,invite_token_hash,invite_expires_at,invited_at,created_at,updated_at,created_by) VALUES (?,?,?,?,'invited',?,?,?,?,?,?,?)").bind(id,name,email,role,JSON.stringify(checked.value),tokenHash,expires,now,now,now,owner.id).run();
      }
      try{
        if(!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)throw new Error("email_not_configured");
        const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:env.DAGA_EMAIL_FROM,to:[email],subject:"دعوة للانضمام إلى فريق إدارة DAGA",html:"<div dir='rtl'><h2>مرحبًا "+escapeProgramEmail(name)+"</h2><p>تمت دعوتك للانضمام إلى فريق إدارة تطبيق DAGA بدور "+(role==="manager"?"مدير التطبيق":"موظف التطبيق")+".</p><p>رمز الدعوة (صالح 24 ساعة):</p><h1>"+token+"</h1><p>افتح بوابة فريق التطبيق لتفعيل الحساب:</p><p><a href='"+inviteUrl+"'>تفعيل الحساب مباشرة</a></p><p>احتفظ بالرمز لاستخدامه في التفعيل.</p></div>"})});
        if(!response.ok)throw new Error("email_delivery_failed");
      }catch(_){await db.prepare("DELETE FROM daga_program_staff WHERE id=?").bind(id).run();return json(env,{error:"program_team_invitation_delivery_failed"},502);}
      await audit(db,owner.id,"program_team_invited","daga_program_staff",id,{email,role,permissions:checked.value});
      return json(env,{ok:true,id,status:"invited",inviteUrl},201);
    }
    const teamMatch=path.match(/^\/owner\/admin\/program-team\/([a-f0-9-]{36})$/i);
    if(teamMatch&&request.method==="PATCH"){
      await ensureProgramStaffTable(db);
      const b=await readJson(request);if(!b)return json(env,{error:"invalid_json"},400);
      const old=await db.prepare("SELECT id,status,permissions_json FROM daga_program_staff WHERE id=?").bind(teamMatch[1]).first();
      if(!old)return json(env,{error:"program_team_member_not_found"},404);
      if(b.status!==undefined&&!["active","suspended"].includes(String(b.status)))return json(env,{error:"invalid_program_team_status"},400);
      if(b.role!==undefined&&!["manager","employee"].includes(String(b.role)))return json(env,{error:"invalid_program_team_role"},400);
      const checked=b.permissions===undefined?{ok:true,value:parseProgramPermissions(old.permissions_json)}:validateProgramPermissions(b.permissions);
      if(!checked.ok)return json(env,{error:checked.error},400);
      const status=b.status===undefined?old.status:String(b.status),role=b.role===undefined?null:String(b.role),now=new Date().toISOString();
      await db.prepare("UPDATE daga_program_staff SET status=?,program_role=COALESCE(?,program_role),permissions_json=?,updated_at=?,updated_by=? WHERE id=?").bind(status,role,JSON.stringify(checked.value),now,owner.id,old.id).run();
      if(status!=="active")await db.prepare("UPDATE daga_program_staff_sessions SET revoked_at=? WHERE staff_id=? AND revoked_at IS NULL").bind(now,old.id).run();
      await audit(db,owner.id,"program_team_member_updated","daga_program_staff",old.id,{status,permissions:checked.value});
      return json(env,{ok:true});
    }
    if(teamMatch&&request.method==="DELETE"){
      await ensureProgramStaffTable(db);
      const old=await db.prepare("SELECT id,email FROM daga_program_staff WHERE id=?").bind(teamMatch[1]).first();
      if(!old)return json(env,{error:"program_team_member_not_found"},404);
      const now=new Date().toISOString();
      await db.prepare("UPDATE daga_program_staff SET status='deleted',updated_at=?,updated_by=? WHERE id=?").bind(now,owner.id,old.id).run();
      await db.prepare("UPDATE daga_program_staff_sessions SET revoked_at=? WHERE staff_id=? AND revoked_at IS NULL").bind(now,old.id).run();
      await audit(db,owner.id,"program_team_member_deleted","daga_program_staff",old.id,{email:old.email});
      return json(env,{ok:true});
    }

    return json(env, {error:"owner_admin_route_not_found"},404);
  } catch (error) {
    return json(env, {error:"owner_admin_operation_failed",detail:String(error?.message||error).slice(0,240)},500);
  }
}

function validateDashboardLayout(value){
  if(!value||typeof value!=="object"||Array.isArray(value))return {ok:false,error:"layout_object_required"};
  const raw=Array.isArray(value.columns)?value.columns:null;
  if(!raw||raw.length<1||raw.length>30)return {ok:false,error:"columns_count_out_of_range"};
  const ids=new Set(),keys=new Set(),columns=[];
  for(const col of raw){
    if(!col||typeof col!=="object"||Array.isArray(col))return {ok:false,error:"column_object_required"};
    const id=String(col.id||"").trim(),key=String(col.key||"").trim(),name=String(col.name||"").trim();
    if(!/^[A-Za-z0-9_-]{3,100}$/.test(id)||! /^[a-z][a-z0-9_-]{1,63}$/.test(key)||!name||name.length>80)return {ok:false,error:"invalid_column_identity_or_name"};
    if(ids.has(id)||keys.has(key))return {ok:false,error:"duplicate_column_identity"};
    ids.add(id);keys.add(key);
    const entries=Array.isArray(col.entries)?col.entries:[];
    if(entries.length>200)return {ok:false,error:"too_many_entries"};
    const entryIds=new Set();
    const safeEntries=[];
    for(const entry of entries){
      if(!entry||typeof entry!=="object"||Array.isArray(entry))return {ok:false,error:"entry_object_required"};
      const eid=String(entry.id||"").trim(),ekey=String(entry.key||"").trim(),ename=String(entry.name||"").trim();
      const treatment=String(entry.treatment||"standard");
      if(!/^[A-Za-z0-9_-]{3,120}$/.test(eid)||! /^[a-z][a-z0-9_-]{1,63}$/.test(ekey)||!ename||ename.length>80||entryIds.has(eid))return {ok:false,error:"invalid_entry_identity_or_name"};
      if(!["standard","asset","other_company","service"].includes(treatment))return {ok:false,error:"invalid_accounting_treatment"};
      entryIds.add(eid);
      safeEntries.push({id:eid,key:ekey,name:ename,enabled:entry.enabled!==false,treatment,linkedCompany:String(entry.linkedCompany||"").trim().slice(0,100),calculationKey:String(entry.calculationKey||"").trim().slice(0,80)});
    }
    columns.push({id,key,name,enabled:col.enabled!==false,role:String(col.role||"custom").slice(0,40),entries:safeEntries});
  }
  return {ok:true,layout:{version:1,columns}};
}
async function readJson(request){try{return await request.json()}catch(_){return null}}
function normalizeStoreFeatures(value) {
  void value;
  return JSON.stringify({ tier: "single", smartAssistantEnabled: true, historyEnabled: true });
}
function safeObjectJson(value){return JSON.stringify(value&&typeof value==="object"&&!Array.isArray(value)?value:{}) .slice(0,10000)}
async function ensureKnowledgeTable(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS daga_knowledge_entries (id TEXT PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, content TEXT NOT NULL, is_active INTEGER NOT NULL DEFAULT 1, created_by TEXT NOT NULL, updated_by TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_daga_knowledge_active_updated ON daga_knowledge_entries (is_active, updated_at)").run();
}
async function audit(db,actor,action,targetType,targetId,details){
  const payload=JSON.stringify(details||{}).slice(0,4000);
  try{
    const account=await db.prepare("SELECT id FROM daga_accounts WHERE id=?").bind(actor).first();
    if(account){await db.prepare("INSERT INTO daga_audit_log (actor_account_id,action,target_type,target_id,details_json) VALUES (?,?,?,?,?)").bind(actor,action,targetType,targetId,payload).run();return;}
    await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff_audit_log (id TEXT PRIMARY KEY,actor_staff_id TEXT NOT NULL,action TEXT NOT NULL,target_type TEXT NOT NULL,target_id TEXT,details_json TEXT NOT NULL,created_at TEXT NOT NULL)").run();
    await db.prepare("INSERT INTO daga_program_staff_audit_log (id,actor_staff_id,action,target_type,target_id,details_json,created_at) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(),actor,action,targetType,targetId,payload,new Date().toISOString()).run();
  }catch(_){}
}
function json(env,data,status=200){return new Response(JSON.stringify(data),{status,headers:cors(env,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"})})}
function cors(env,extra={}){const allowed=String(env.DAGA_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);const origin=allowed.includes("*")?"*":allowed.length===1?allowed[0]:"";return {...(origin?{"Access-Control-Allow-Origin":origin}:{}),"Access-Control-Allow-Methods":"GET,POST,PUT,PATCH,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization","Access-Control-Max-Age":"600","Vary":"Origin",...extra}}

function programStaffPermissionFor(path, method) {
  const m = String(method || "GET").toUpperCase();
  if (path === "/owner/admin/overview" && m === "GET") return "view_overview";
  if (path === "/owner/admin/dashboard-preview" && m === "POST") return "manage_companies";
  if (path === "/owner/admin/dashboard-layout" && ["GET","PUT"].includes(m)) return "manage_companies";
  if (path === "/owner/admin/dashboard-layout/history" && m === "GET") return "manage_companies";
  if (path === "/owner/admin/audit-log" && m === "GET") return "view_audit";
  if (path === "/owner/admin/audit-log" && m === "DELETE") return null;
  if (/^\/owner\/admin\/audit-log\/[a-f0-9-]{36}\/archive$/i.test(path) && m === "POST") return "view_audit";
  if (path === "/owner/admin/stores" && m === "GET") return "manage_companies";
  if (/^\/owner\/admin\/stores\/[a-f0-9-]{36}$/i.test(path) && m === "PATCH") return "manage_companies";
  if (/^\/owner\/admin\/stores\/[a-f0-9-]{36}\/contact$/i.test(path) && m === "PATCH") return "manage_companies";
  if (/^\/owner\/admin\/stores\/[a-f0-9-]{36}\/(decision|finalize|archive|cancel-subscription)$/i.test(path) && m === "POST") return "manage_companies";
  if (path === "/owner/admin/store-labels" && m === "GET") return "manage_companies";
  if (path === "/owner/admin/accounts" && m === "GET") return "manage_accounts";
  if (path === "/owner/admin/words/adjust" && m === "POST") return "manage_accounts";
  if (path === "/owner/admin/plans" && ["GET","POST"].includes(m)) return "manage_plans";
  if (/^\/owner\/admin\/plans\/[a-f0-9-]{36}$/i.test(path) && m === "PATCH") return "manage_plans";
  if (/^\/owner\/admin\/plans\/[a-f0-9-]{36}\/archive$/i.test(path) && m === "POST") return "manage_plans";
  if (path === "/owner/admin/offers" && ["GET","POST"].includes(m)) return "manage_offers";
  if (/^\/owner\/admin\/offers\/[a-f0-9-]{36}$/i.test(path) && m === "PATCH") return "manage_offers";
  if (path === "/owner/admin/payments" && m === "GET") return "manage_payments";
  if (path === "/owner/admin/payment-methods" && ["GET","POST"].includes(m)) return "manage_payments";
  if (/^\/owner\/admin\/payment-methods\/[a-f0-9-]{36}$/i.test(path) && m === "PATCH") return "manage_payments";
  if (path === "/owner/admin/live-daga-rate" && ["GET","PUT"].includes(m)) return "manage_plans";
  if (/^\/owner\/admin\/payments\/[a-f0-9-]{36}\/review$/i.test(path) && m === "POST") return "manage_payments";
  if (/^\/owner\/admin\/payments\/[a-f0-9-]{36}\/archive$/i.test(path) && m === "POST") return "manage_payments";
  if (path === "/owner/admin/support-contact" && ["GET","PUT"].includes(m)) return "manage_support";
  if (path === "/owner/admin/knowledge" && ["GET","POST"].includes(m)) return "manage_knowledge";
  if (/^\/owner\/admin\/knowledge\/[a-f0-9-]{36}$/i.test(path) && m === "PATCH") return "manage_knowledge";
  return null;
}

function validateProgramPermissions(value){
 const allowed=["view_overview","manage_companies","manage_accounts","manage_plans","manage_payments","manage_offers","manage_support","manage_knowledge","view_audit"];
 const values=Array.isArray(value)?value:[];
 if(values.length>allowed.length||values.some(x=>!allowed.includes(String(x))))return {ok:false,error:"invalid_program_permissions"};
 return {ok:true,value:[...new Set(values.map(String))]};
}
function parseProgramPermissions(value){try{const x=JSON.parse(value||"[]");return Array.isArray(x)?x:[]}catch(_){return []}}
function randomProgramToken(){const value=new Uint32Array(1);crypto.getRandomValues(value);return String(value[0]%1000000).padStart(6,"0")}
async function hashProgramToken(value){const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(value)));return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function escapeProgramEmail(value){return String(value).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
async function ensureProgramStaffTable(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff (id TEXT PRIMARY KEY,display_name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,program_role TEXT NOT NULL CHECK(program_role IN ('manager','employee')),status TEXT NOT NULL DEFAULT 'invited' CHECK(status IN ('invited','active','suspended','deleted')),permissions_json TEXT NOT NULL DEFAULT '[]',invite_token_hash TEXT,invite_expires_at TEXT,invited_at TEXT,activated_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,created_by TEXT NOT NULL,updated_by TEXT)").run();
 for (const col of ["password_salt TEXT","password_hash TEXT","password_iterations INTEGER"]) { try { await db.prepare("ALTER TABLE daga_program_staff ADD COLUMN "+col).run(); } catch (_) {} }
 await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff_sessions (id TEXT PRIMARY KEY,staff_id TEXT NOT NULL,token_hash TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,last_seen_at TEXT,revoked_at TEXT,FOREIGN KEY(staff_id) REFERENCES daga_program_staff(id))").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS idx_daga_program_staff_sessions_token ON daga_program_staff_sessions(token_hash,revoked_at,expires_at)").run();
}
