import { authenticatedAccount, authenticatedOwner } from "./owner-auth.js";
import { authenticatedProgramStaff } from "./program-team.js";

const OTP_TTL_SECONDS = 600;
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const ITERATIONS = 100000;

export async function handleShopAuth(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const routes = new Set([
    "/api/shop/registration/start", "/api/shop/registration/verify",
    "/api/shop/auth/setup/start", "/api/shop/auth/setup/verify",
    "/api/shop/auth/login", "/api/shop/auth/me", "/api/shop/auth/business-activity", "/api/shop/auth/logout", "/api/shop/auth/recovery/start", "/api/shop/auth/recovery/complete"
  ]);
  if (!routes.has(path)) return null;
  if (request.method === "OPTIONS") return new Response(null, {status:204,headers:cors(env)});
  const db = env.DAGA_APP_DB;
  if (!db) return json(env,{error:"application_database_not_configured"},503);
  try {
    if (path === "/api/shop/registration/start" && request.method === "POST") return await registrationStart(request,env,db);
    if (path === "/api/shop/registration/verify" && request.method === "POST") return await registrationVerify(request,env,db);
    if (path === "/api/shop/auth/setup/start" && request.method === "POST") return await setupStart(request,env,db);
    if (path === "/api/shop/auth/setup/verify" && request.method === "POST") return await setupVerify(request,env,db);
    if (path === "/api/shop/auth/login" && request.method === "POST") return await login(request,env,db);
    if (path === "/api/shop/auth/recovery/start" && request.method === "POST") return await recoveryStart(request,env,db);
    if (path === "/api/shop/auth/recovery/complete" && request.method === "POST") return await recoveryComplete(request,env,db);
    if (path === "/api/shop/auth/me" && request.method === "GET") return await me(request,env,db);
    if (path === "/api/shop/auth/business-activity" && request.method === "POST") return await updateBusinessActivity(request,env,db);
    if (path === "/api/shop/auth/logout" && request.method === "POST") return await logout(request,env,db);
    return json(env,{error:"method_not_allowed"},405);
  } catch (e) {
    console.error("shop_auth_error",path,e instanceof Error?e.name:"unknown");
    return json(env,{error:"shop_auth_operation_failed"},500);
  }
}

async function registrationStart(request,env,db){
  if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return json(env,{error:"email_verification_not_configured"},503);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const name=String(b.shopName||"").trim().slice(0,120),owner=String(b.ownerName||"").trim().slice(0,100),email=normalizeEmail(b.email),contactPhone=String(b.contactPhone||"").replace(/[^0-9+]/g,"").slice(0,20),businessActivity=String(b.businessActivity||"").trim().replace(/\s+/g," ").slice(0,140);
  const ip=request.headers.get("CF-Connecting-IP")||"unknown";
  if(!await rateLimit(db,env,"shop-register-ip:"+ip,8,3600)||!await rateLimit(db,env,"shop-register-email:"+email,3,3600))return json(env,{error:"rate_limited"},429);
  if(name.length<2||owner.length<2||!validEmail(email))return json(env,{error:"valid_shop_owner_name_and_email_required"},400);
  if(businessActivity.length<2)return json(env,{error:"company_business_activity_required"},400);
  if(contactPhone&&contactPhone.replace(/[^0-9]/g,"").length<10)return json(env,{error:"valid_optional_company_contact_phone_required"},400);
  const existing=await db.prepare("SELECT a.id,a.public_id,a.status AS account_status,a.store_id,s.id AS archived_store_id,s.owner_list_removed_at,s.status AS store_status,EXISTS(SELECT 1 FROM daga_entitlements e WHERE e.store_id=s.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>?) AS has_active_subscription FROM daga_accounts a LEFT JOIN daga_stores s ON s.id=a.store_id AND s.owner_account_id=a.id WHERE lower(a.email)=? AND a.role='store_owner' LIMIT 1").bind(new Date().toISOString(),new Date().toISOString(),email).first();
  if(existing&&(!existing.archived_store_id||!["approved","suspended"].includes(existing.account_status)||!["approved","suspended"].includes(existing.store_status)||Number(existing.has_active_subscription||0)===1))return json(env,{error:"account_email_already_exists"},409);
  const code=digits(),id=crypto.randomUUID(),now=new Date(),expires=new Date(now.getTime()+OTP_TTL_SECONDS*1000).toISOString();
  const [codeHash,destinationHash]=await Promise.all([sha(id+":"+code+":"+env.DAGA_OTP_PEPPER),sha("email:"+email)]);
  const internalIdentity="request:"+crypto.randomUUID();
  await db.prepare("INSERT INTO daga_shop_registration_challenges (id,email,owner_name,shop_name,contact_phone,business_activity,internal_identity,destination_hash,code_hash,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .bind(id,email,owner,name,contactPhone,businessActivity,internalIdentity,destinationHash,codeHash,expires).run();
  try { await sendEmail(env,email,"DAGA shop registration verification","<p>Your DAGA company registration code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes. The company remains pending until app-owner approval.</p>"); }
  catch(e){await db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=? WHERE id=?").bind(new Date().toISOString(),id).run();const diagnostic={error:"verification_delivery_failed"};if(Number.isInteger(e?.providerStatus))diagnostic.providerStatus=e.providerStatus;if(typeof e?.providerCode==="string")diagnostic.providerCode=e.providerCode;return json(env,diagnostic,502);}
  return json(env,{ok:true,emailMasked:maskEmail(email),expiresInSeconds:OTP_TTL_SECONDS});
}

async function registrationVerify(request,env,db){
  if(!env.DAGA_OTP_PEPPER)return json(env,{error:"email_verification_not_configured"},503);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const email=normalizeEmail(b.email),code=String(b.emailCode||"").trim();
  if(!validEmail(email)||!/^[0-9]{6}$/.test(code))return json(env,{error:"valid_email_and_verification_code_required"},400);
  const ch=await db.prepare("SELECT * FROM daga_shop_registration_challenges WHERE lower(email)=? AND internal_identity LIKE 'request:%' AND consumed_at IS NULL AND attempts<5 AND expires_at>? ORDER BY created_at DESC LIMIT 1").bind(email,new Date().toISOString()).first();
  if(!ch)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  const claimed=await db.prepare("UPDATE daga_shop_registration_challenges SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5 AND expires_at>? RETURNING attempts").bind(ch.id,new Date().toISOString()).first();
  if(!claimed||!same(await sha(ch.id+":"+code+":"+env.DAGA_OTP_PEPPER),ch.code_hash))return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  const now=new Date().toISOString(),internalIdentity="internal:"+crypto.randomUUID();
  const existing=await db.prepare("SELECT a.id,a.public_id,a.status AS account_status,a.store_id,s.id AS archived_store_id,s.owner_list_removed_at,s.status AS store_status,EXISTS(SELECT 1 FROM daga_entitlements e WHERE e.store_id=s.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>?) AS has_active_subscription FROM daga_accounts a LEFT JOIN daga_stores s ON s.id=a.store_id AND s.owner_account_id=a.id WHERE lower(a.email)=? AND a.role='store_owner' LIMIT 1").bind(now,now,email).first();
  const accountId=existing?.id||crypto.randomUUID(),storeId=existing?.archived_store_id||crypto.randomUUID();
  const userPublicId=existing?.public_id||"DAGA-USER-"+accountId.replace(/-/g,"").toUpperCase(),storePublicId=existing?.archived_store_id?(await db.prepare("SELECT public_id FROM daga_stores WHERE id=?").bind(storeId).first())?.public_id:"DAGA-SHOP-"+storeId.replace(/-/g,"").toUpperCase();
  if(existing&&(!existing.archived_store_id||!["approved","suspended"].includes(existing.account_status)||!["approved","suspended"].includes(existing.store_status)||Number(existing.has_active_subscription||0)===1))return json(env,{error:"account_email_already_exists"},409);
  try {
    const statements=[
      db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=?,claim_id=? WHERE id=? AND consumed_at IS NULL").bind(now,accountId,ch.id)
    ];
    if(existing){
      statements.push(
        db.prepare("UPDATE daga_accounts SET display_name=?,status='pending',email_verified_at=?,updated_at=? WHERE id=? AND role='store_owner' AND status IN ('approved','suspended') AND NOT EXISTS (SELECT 1 FROM daga_entitlements e WHERE e.account_id=daga_accounts.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>?)").bind(ch.owner_name,now,now,accountId,now,now),
        db.prepare("UPDATE daga_stores SET display_name=?,contact_phone=?,business_activity=?,status='pending',onboarding_status='pending',onboarding_order_id=NULL,onboarding_payment_method_id=NULL,onboarding_offer_name=NULL,owner_list_removed_at=NULL,updated_at=? WHERE id=? AND owner_account_id=? AND status IN ('approved','suspended') AND NOT EXISTS (SELECT 1 FROM daga_entitlements e WHERE e.store_id=daga_stores.id AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>?)").bind(ch.shop_name,ch.contact_phone,ch.business_activity||"",now,storeId,accountId,now,now)
      );
    }else{
      statements.push(
        db.prepare("INSERT INTO daga_accounts (id,public_id,email,display_name,role,status,store_id,email_verified_at,created_at,updated_at) VALUES (?,?,?,?,'store_owner','pending',?,?,?,?)").bind(accountId,userPublicId,email,ch.owner_name,storeId,now,now,now),
        db.prepare("INSERT INTO daga_stores (id,public_id,owner_account_id,legal_identity,display_name,contact_phone,business_activity,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(storeId,storePublicId,accountId,internalIdentity,ch.shop_name,ch.contact_phone,ch.business_activity||"",now,now)
      );
    }
    const results=await db.batch(statements);
    if(existing&&(Number(results?.[1]?.meta?.changes||0)!==1||Number(results?.[2]?.meta?.changes||0)!==1))return json(env,{error:"shop_registration_conflict_retry"},409);
  } catch(_) {return json(env,{error:"shop_registration_conflict"},409);}
  return json(env,{ok:true,status:"pending",message:"تم تأكيد البريد. طلب الشركة اتبعت لمالك التطبيق للموافقة المبدئية. هيوصلك تنبيه بعد القرار."},201);
}

async function setupStart(request,env,db){
  if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return json(env,{error:"email_verification_not_configured"},503);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const email=normalizeEmail(b.email);if(!validEmail(email))return json(env,{error:"valid_email_required"},400);
  if(!await rateLimit(db,env,"shop-setup:"+email+":"+(request.headers.get("CF-Connecting-IP")||"unknown"),4,3600))return json(env,{error:"rate_limited"},429);
  const account=await db.prepare("SELECT id,email,display_name FROM daga_accounts WHERE lower(email)=? AND role='store_owner' AND status='approved' LIMIT 1").bind(email).first();
  if(!account)return json(env,{ok:true,message:"لو الحساب موافق عليه ومحتاج إعداد كلمة مرور، هيوصل كود على البريد."});
  if(await db.prepare("SELECT account_id FROM daga_account_credentials WHERE account_id=?").bind(account.id).first())return json(env,{ok:true,message:"لو الحساب محتاج إعداد، هيوصل كود على البريد."});
  const code=digits(),id=crypto.randomUUID(),expires=new Date(Date.now()+OTP_TTL_SECONDS*1000).toISOString(),[codeHash,destinationHash]=await Promise.all([sha(id+":"+code+":"+env.DAGA_OTP_PEPPER),sha("email:"+email)]);
  await db.prepare("INSERT INTO daga_shop_registration_challenges (id,email,owner_name,shop_name,internal_identity,destination_hash,code_hash,expires_at) VALUES (?,?,?,'__setup__',?,?,?,?)").bind(id,email,account.display_name,"setup:"+account.id,destinationHash,codeHash,expires).run();
  try{await sendEmail(env,email,"DAGA shop account setup","<p>Your DAGA account setup code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes.</p>");}
  catch(_){await db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=? WHERE id=?").bind(new Date().toISOString(),id).run();return json(env,{error:"verification_delivery_failed"},502);}
  return json(env,{ok:true,emailMasked:maskEmail(email),expiresInSeconds:OTP_TTL_SECONDS});
}

async function setupVerify(request,env,db){
  if(!env.DAGA_OTP_PEPPER)return json(env,{error:"account_setup_not_configured"},503);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const email=normalizeEmail(b.email),code=String(b.emailCode||"").trim(),password=String(b.password||""),recovery=String(b.recoveryCode||"");
  if(!validEmail(email)||!/^[0-9]{6}$/.test(code)||!validPassword(password)||recovery.length<20||recovery.length>128)return json(env,{error:"valid_account_setup_fields_required"},400);
  const ch=await db.prepare("SELECT * FROM daga_shop_registration_challenges WHERE lower(email)=? AND internal_identity LIKE 'setup:%' AND consumed_at IS NULL AND attempts<5 AND expires_at>? ORDER BY created_at DESC LIMIT 1").bind(email,new Date().toISOString()).first();
  if(!ch)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  await db.prepare("UPDATE daga_shop_registration_challenges SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5").bind(ch.id).run();
  if(!same(await sha(ch.id+":"+code+":"+env.DAGA_OTP_PEPPER),ch.code_hash))return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  const accountId=ch.internal_identity.slice(6),account=await db.prepare("SELECT id FROM daga_accounts WHERE id=? AND lower(email)=? AND role='store_owner' AND status='approved'").bind(accountId,email).first();
  if(!account)return json(env,{error:"shop_not_approved_yet"},403);
  const salt=token(24),hash=await passwordHash(password,salt),recoveryHash=await sha(recovery+":"+env.DAGA_OTP_PEPPER),now=new Date().toISOString();
  try{await db.batch([
    db.prepare("INSERT INTO daga_account_credentials (account_id,password_hash,password_salt,password_iterations,recovery_code_hash,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").bind(account.id,hash,salt,ITERATIONS,recoveryHash,now,now),
    db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL").bind(now,ch.id)
  ]);}catch(_){return json(env,{error:"account_credentials_already_set"},409);}
  return json(env,{ok:true,message:"تم إنشاء كلمة المرور. سجّل الدخول."});
}

async function login(request,env,db){
  if(!env.DAGA_OTP_PEPPER)return json(env,{error:"shop_login_not_configured"},503);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const email=normalizeEmail(b.email),password=String(b.password||"");
  if(!validEmail(email)||password.length>128)return json(env,{error:"invalid_credentials"},401);
  if(!await rateLimit(db,env,"shop-login:"+email+":"+(request.headers.get("CF-Connecting-IP")||"unknown"),8,900))return json(env,{error:"rate_limited"},429);
  const now=new Date().toISOString();
  const account=await db.prepare("SELECT a.id,a.role,a.status,a.email,a.display_name,a.store_id,c.password_hash,c.password_salt,c.password_iterations FROM daga_accounts a JOIN daga_account_credentials c ON c.account_id=a.id JOIN daga_stores s ON s.id=a.store_id AND s.owner_account_id=a.id WHERE lower(a.email)=? AND a.role='store_owner' AND a.status='approved' AND s.status='approved' AND s.owner_list_removed_at IS NULL LIMIT 1").bind(email).first();
  if(!account)return json(env,{error:"invalid_credentials"},401);
  const attempt=await passwordHash(password,account.password_salt,Number(account.password_iterations)||ITERATIONS);
  if(!same(attempt,account.password_hash))return json(env,{error:"invalid_credentials"},401);
  const store=await db.prepare("SELECT id,status,owner_list_removed_at FROM daga_stores WHERE id=? AND owner_account_id=? LIMIT 1").bind(account.store_id,account.id).first();
  if(!store||store.owner_list_removed_at||store.status!=="approved"){
    const now=new Date().toISOString();
    await db.batch([
      db.prepare("UPDATE daga_accounts SET status='suspended',updated_at=? WHERE id=? AND role='store_owner'").bind(now,account.id),
      db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE account_id=? AND revoked_at IS NULL").bind(now,account.id)
    ]);
    return json(env,{error:"company_access_revoked",message:"تم إيقاف الوصول لهذه الشركة. تواصل مع مالك التطبيق."},403);
  }
  const session=await createSession(db,account.id);
  return json(env,{ok:true,account:{id:account.id,role:account.role,displayName:account.display_name,emailMasked:maskEmail(account.email)},sessionToken:session.token,expiresAt:session.expiresAt});
}

async function recoveryStart(request,env,db){
  if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return json(env,{error:"email_verification_not_configured"},503);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const email=normalizeEmail(b.email);if(!validEmail(email))return json(env,{error:"valid_email_required"},400);
  if(!await rateLimit(db,env,"shop-recovery:"+email+":"+(request.headers.get("CF-Connecting-IP")||"unknown"),3,3600))return json(env,{error:"rate_limited"},429);
  const account=await db.prepare("SELECT id,email,display_name FROM daga_accounts WHERE lower(email)=? AND role='store_owner' AND status='approved' LIMIT 1").bind(email).first();
  if(!account)return json(env,{ok:true,message:"لو الحساب مؤهل للاسترداد، هيوصل كود على البريد."});
  const code=digits(),id=crypto.randomUUID(),expires=new Date(Date.now()+OTP_TTL_SECONDS*1000).toISOString(),[codeHash,destinationHash]=await Promise.all([sha(id+":"+code+":"+env.DAGA_OTP_PEPPER),sha("email:"+email)]);
  await db.prepare("INSERT INTO daga_shop_registration_challenges (id,email,owner_name,shop_name,internal_identity,destination_hash,code_hash,expires_at) VALUES (?,?,?,'__recovery__',?,?,?,?)").bind(id,email,account.display_name,"recovery:"+account.id,destinationHash,codeHash,expires).run();
  try{await sendEmail(env,email,"DAGA shop account recovery","<p>Your DAGA account recovery code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes.</p>");}
  catch(_){await db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=? WHERE id=?").bind(new Date().toISOString(),id).run();return json(env,{error:"verification_delivery_failed"},502);}
  return json(env,{ok:true,emailMasked:maskEmail(email),expiresInSeconds:OTP_TTL_SECONDS});
}
async function recoveryComplete(request,env,db){
  if(!env.DAGA_OTP_PEPPER)return json(env,{error:"account_recovery_not_configured"},503);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const email=normalizeEmail(b.email),code=String(b.emailCode||"").trim(),oldRecovery=String(b.recoveryCode||""),newRecovery=String(b.newRecoveryCode||""),password=String(b.newPassword||"");
  if(!validEmail(email)||!/^[0-9]{6}$/.test(code)||oldRecovery.length<20||oldRecovery.length>128||newRecovery.length<20||newRecovery.length>128||!validPassword(password))return json(env,{error:"valid_recovery_fields_required"},400);
  const ch=await db.prepare("SELECT * FROM daga_shop_registration_challenges WHERE lower(email)=? AND internal_identity LIKE 'recovery:%' AND consumed_at IS NULL AND attempts<5 AND expires_at>? ORDER BY created_at DESC LIMIT 1").bind(email,new Date().toISOString()).first();
  if(!ch)return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  await db.prepare("UPDATE daga_shop_registration_challenges SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5").bind(ch.id).run();
  if(!same(await sha(ch.id+":"+code+":"+env.DAGA_OTP_PEPPER),ch.code_hash))return json(env,{error:"invalid_expired_or_used_verification_code"},400);
  const accountId=ch.internal_identity.slice(9),account=await db.prepare("SELECT a.id,c.recovery_code_hash FROM daga_accounts a JOIN daga_account_credentials c ON c.account_id=a.id WHERE a.id=? AND lower(a.email)=? AND a.role='store_owner' AND a.status='approved'").bind(accountId,email).first();
  if(!account||!account.recovery_code_hash||!same(await sha(oldRecovery+":"+env.DAGA_OTP_PEPPER),account.recovery_code_hash))return json(env,{error:"invalid_recovery_credentials"},400);
  const salt=token(24),hash=await passwordHash(password,salt),recoveryHash=await sha(newRecovery+":"+env.DAGA_OTP_PEPPER),now=new Date().toISOString();
  await db.batch([
    db.prepare("UPDATE daga_account_credentials SET password_hash=?,password_salt=?,password_iterations=?,recovery_code_hash=?,updated_at=? WHERE account_id=?").bind(hash,salt,ITERATIONS,recoveryHash,now,account.id),
    db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE account_id=? AND revoked_at IS NULL").bind(now,account.id),
    db.prepare("UPDATE daga_shop_registration_challenges SET consumed_at=? WHERE id=? AND consumed_at IS NULL").bind(now,ch.id)
  ]);
  return json(env,{ok:true,message:"تم تغيير كلمة المرور وإلغاء الجلسات السابقة."});
}
async function me(request,env,db){
  let account=await authenticatedAccount(request,db);
  const previewStoreId=String(request.headers.get("X-DAGA-Owner-Preview")||"").trim();
  if(previewStoreId){
    if(!/^[a-f0-9-]{36}$/i.test(previewStoreId))return json(env,{error:"valid_preview_company_required"},400);
    const owner=await authenticatedOwner(request,db);
    const staff=owner?null:await authenticatedProgramStaff(request,db);
    if(!owner&&(!staff||!staff.permissions.includes("manage_companies")))return json(env,{error:"owner_preview_permission_required"},403);
    const previewStore=await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL").bind(previewStoreId).first();
    if(!previewStore)return json(env,{error:"company_not_found_or_not_approved"},404);
    const actor=owner||staff;
    account={id:actor.id,role:"store_owner",display_name:actor.display_name||"مالك التطبيق",email:actor.email||"",status:"approved",store_id:previewStore.id,programOwnerPreview:true};
  }
  if(!account||account.status!=="approved"||!["store_owner","manager","employee"].includes(account.role))return json(env,{error:"authentication_required"},401);
  const now=new Date().toISOString();
  let store=null,permissions={};
  if(account.role==="store_owner"){
    store=account.programOwnerPreview
      ? await db.prepare("SELECT id,public_id,display_name,business_activity,status FROM daga_stores WHERE id=? AND status='approved' AND owner_list_removed_at IS NULL").bind(account.store_id).first()
      : await db.prepare("SELECT id,public_id,display_name,business_activity,status FROM daga_stores WHERE id=? AND owner_account_id=? AND status='approved' AND owner_list_removed_at IS NULL").bind(account.store_id,account.id).first();
  }else{
    const membership=await db.prepare("SELECT s.id,s.public_id,s.display_name,s.business_activity,s.status,m.role,m.permissions_json FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=? AND m.status='active' AND s.status='approved' AND s.owner_list_removed_at IS NULL ORDER BY s.created_at DESC LIMIT 1").bind(account.id).first();
    if(membership){
      store=membership;
      try{
        const saved=JSON.parse(membership.permissions_json||"{}");
        for(const key of ["inviteEmployees","manageUsers","manageInventory","viewReports","useSmartAssistant","useLiveDaga"])permissions[key]=saved[key]===true;
      }catch(_){}
    }
  }
  if(!store)return json(env,{error:"shop_not_approved"},403);
  // The store subscription belongs to the company, not to each individual
  // manager/employee account. Team members inherit the company's active plan.
  const entitlement=await db.prepare("SELECT e.id,p.name,p.features_json FROM daga_entitlements e LEFT JOIN daga_plan_orders o ON o.id=e.order_id LEFT JOIN daga_plans p ON p.id=o.plan_id WHERE (e.store_id=? OR (e.store_id IS NULL AND e.account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?))) AND e.service='store' AND e.status='active' AND e.starts_at<=? AND e.expires_at>? ORDER BY e.starts_at DESC,e.created_at DESC LIMIT 1").bind(store.id,store.id,now,now).first();
  if(!entitlement&&!account.programOwnerPreview&&account.role!=="store_owner")return json(env,{error:"company_subscription_inactive"},403);
  const liveWordBalance=await db.prepare("SELECT COALESCE(SUM(CASE WHEN event_type IN ('credit','adjustment','refund') THEN words ELSE -words END),0) AS remaining FROM daga_live_word_ledger WHERE store_id=?").bind(store.id).first();
  const liveEntitlement=await db.prepare("SELECT id FROM daga_entitlements WHERE store_id=? AND service='live_daga' AND status='active' AND starts_at<=? AND expires_at>? ORDER BY starts_at DESC,created_at DESC LIMIT 1").bind(store.id,now,now).first();
  let features={};try{features=JSON.parse(entitlement?.features_json||"{}");if(!features||typeof features!=="object"||Array.isArray(features))features={};}catch(_){}
  const ownerPreview=account.programOwnerPreview===true;
  const storeEnabled=Boolean(entitlement)||ownerPreview;
  const company={id:store.id,publicId:store.public_id,displayName:store.display_name,businessActivity:String(store.business_activity||""),role:account.role,permissions,ledgerEnabled:storeEnabled,subscriptionActive:Boolean(entitlement)||ownerPreview,subscriptionStatus:storeEnabled?"active":"expired_or_missing",smartAssistantEnabled:storeEnabled,historyEnabled:storeEnabled,liveDagaEnabled:Number(liveWordBalance?.remaining||0)>0,liveWordsRemaining:Number(liveWordBalance?.remaining||0),ownerPreview};
  const publicAccount={id:account.id,role:account.role,displayName:account.display_name,emailMasked:maskEmail(account.email),publicId:store.public_id};
  return json(env,{ok:true,account:publicAccount,companies:[company],shops:[company]});
}
async function updateBusinessActivity(request,env,db){
  const account=await authenticatedAccount(request,db);
  if(!account||account.status!=="approved"||account.role!=="store_owner")return json(env,{error:"company_owner_only"},403);
  const b=await body(request);if(!b)return json(env,{error:"invalid_json"},400);
  const businessActivity=String(b.businessActivity||"").trim().replace(/\\s+/g," ").slice(0,140);
  if(businessActivity.length<2)return json(env,{error:"company_business_activity_required"},400);
  const now=new Date().toISOString();
  const result=await db.prepare("UPDATE daga_stores SET business_activity=?,updated_at=? WHERE id=? AND owner_account_id=? AND status='approved' AND owner_list_removed_at IS NULL").bind(businessActivity,now,account.store_id,account.id).run();
  if(Number(result?.meta?.changes||0)!==1)return json(env,{error:"company_not_found_or_not_approved"},404);
  return json(env,{ok:true,businessActivity});
}
async function logout(request,env,db){
  const t=bearer(request);if(!t)return json(env,{error:"authentication_required"},401);
  await db.prepare("UPDATE daga_auth_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(new Date().toISOString(),await sha(t)).run();
  return json(env,{ok:true});
}
async function createSession(db,accountId){const raw=token(32),now=new Date(),expires=new Date(now.getTime()+SESSION_TTL_SECONDS*1000).toISOString();await db.prepare("INSERT INTO daga_auth_sessions (id,account_id,token_hash,created_at,expires_at,last_seen_at) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),accountId,await sha(raw),now.toISOString(),expires,now.toISOString()).run();return {token:raw,expiresAt:expires};}
async function passwordHash(password,salt,iterations=ITERATIONS){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations,hash:"SHA-256"},key,256);return hex(new Uint8Array(bits));}
function validPassword(p){return p.length>=14&&p.length<=128&&/[a-z]/.test(p)&&/[A-Z]/.test(p)&&/[0-9]/.test(p);}
async function rateLimit(db,env,key,limit,windowSeconds){
  const hashed=await sha(key+":"+(env.DAGA_OTP_PEPPER||"daga-rate-limit")),now=Math.floor(Date.now()/1000);
  const row=await db.prepare("INSERT INTO daga_auth_rate_limits (bucket_key,window_started_at,attempts) VALUES (?,?,1) ON CONFLICT(bucket_key) DO UPDATE SET window_started_at=CASE WHEN ? - daga_auth_rate_limits.window_started_at >= ? THEN ? ELSE daga_auth_rate_limits.window_started_at END, attempts=CASE WHEN ? - daga_auth_rate_limits.window_started_at >= ? THEN 1 ELSE daga_auth_rate_limits.attempts+1 END WHERE ? - daga_auth_rate_limits.window_started_at >= ? OR daga_auth_rate_limits.attempts < ? RETURNING attempts").bind(hashed,now,now,windowSeconds,now,now,windowSeconds,now,windowSeconds,limit).first();
  return Boolean(row);
}
async function sendEmail(env,email,subject,html){
  const r=await fetch("https://api.resend.com/emails",{
    method:"POST",
    headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},
    body:JSON.stringify({from:env.DAGA_EMAIL_FROM,to:[email],subject,html}),
    signal:AbortSignal.timeout(10000)
  });
  if(!r.ok){
    let providerCode="unknown";
    try {
      const detail=await r.json();
      providerCode=String(detail?.name||detail?.statusCode||"unknown").slice(0,100);
    } catch(_) {}
    console.error("shop_email_provider_rejected",JSON.stringify({status:r.status,providerCode}));
    const error=new Error("email_delivery_failed");
    error.providerStatus=r.status;
    error.providerCode=providerCode;
    throw error;
  }
}
async function body(request){try{return await request.json()}catch(_){return null}}
function normalizeEmail(v){return String(v||"").trim().toLowerCase()}
function validEmail(v){return v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)}
function digits(){return String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0")}
function token(size){return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(size)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"")}
async function sha(v){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))))}
function hex(v){return [...v].map(x=>x.toString(16).padStart(2,"0")).join("")}
function same(a,b){const x=String(a),y=String(b);let d=x.length^y.length;for(let i=0;i<Math.max(x.length,y.length);i++)d|=(x.charCodeAt(i%x.length)||0)^(y.charCodeAt(i%y.length)||0);return d===0}
function maskEmail(v){const [u,d]=String(v||"").split("@");return u&&d?u.slice(0,2)+"•••@"+d:"••••"}
function bearer(request){const v=request.headers.get("Authorization")||"";return v.startsWith("Bearer ")?v.slice(7).trim():""}
function json(env,data,status=200){return new Response(JSON.stringify(data),{status,headers:cors(env,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"})})}
function cors(env,extra={}){const allowed=String(env.DAGA_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);const origin=allowed.includes("*")?"*":allowed.length===1?allowed[0]:"";return {...(origin?{"Access-Control-Allow-Origin":origin}:{}),"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization,X-DAGA-Company-ID,X-DAGA-Owner-Preview","Access-Control-Max-Age":"600","Vary":"Origin",...extra}}
