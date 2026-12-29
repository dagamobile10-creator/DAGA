const TTL=8*60*60, ITERATIONS=100000;
export async function handleProgramTeam(request,env,url){
 const p=url.pathname,db=env.DAGA_APP_DB;
 if(!p.startsWith("/team/"))return null;
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors(env)});
 if(!db)return json(env,{error:"database_not_configured"},503);
 await ensure(db);
 try{
  if(p==="/team/auth/recovery/start"&&request.method==="POST"){
   const b=await body(request),email=String(b?.email||"").trim().toLowerCase();
   if(!emailValid(email))return json(env,{error:"valid_email_required"},400);
   if(!env.DAGA_OTP_PEPPER||!env.RESEND_API_KEY||!env.DAGA_EMAIL_FROM)return json(env,{error:"email_verification_not_configured"},503);
   const staff=await db.prepare("SELECT id,email FROM daga_program_staff WHERE lower(email)=? AND status='active'").bind(email).first();
   if(!staff)return json(env,{ok:true,message:"لو الحساب نشط، هيوصل كود الاسترداد على البريد."});
   const recent=await db.prepare("SELECT COUNT(*) AS n FROM daga_program_staff_recovery WHERE staff_id=? AND created_at>?").bind(staff.id,new Date(Date.now()-3600000).toISOString()).first();
   if(Number(recent?.n||0)>=3)return json(env,{error:"rate_limited"},429);
   const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0"),id=crypto.randomUUID(),now=new Date().toISOString(),expires=new Date(Date.now()+10*60*1000).toISOString();
   await db.prepare("INSERT INTO daga_program_staff_recovery (id,staff_id,email,code_hash,created_at,expires_at) VALUES (?,?,?,?,?,?)").bind(id,staff.id,email,await hash(id+":"+code+":"+env.DAGA_OTP_PEPPER),now,expires).run();
   try{
    const sent=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:env.DAGA_EMAIL_FROM,to:[email],subject:"DAGA team password recovery",html:"<p>Your DAGA team recovery code is <strong>"+code+"</strong>.</p><p>It expires in 10 minutes.</p>"})});
    if(!sent.ok)throw new Error("email_delivery_failed");
   }catch(_){await db.prepare("UPDATE daga_program_staff_recovery SET consumed_at=? WHERE id=?").bind(new Date().toISOString(),id).run();return json(env,{error:"verification_delivery_failed"},502);}
   return json(env,{ok:true,message:"لو الحساب نشط، هيوصل كود الاسترداد على البريد."});
  }
  if(p==="/team/auth/recovery/complete"&&request.method==="POST"){
   const b=await body(request),email=String(b?.email||"").trim().toLowerCase(),code=String(b?.emailCode||"").trim(),password=String(b?.newPassword||"");
   if(!emailValid(email)||!/^\\d{6}$/.test(code)||!validPassword(password))return json(env,{error:"valid_recovery_fields_required"},400);
   if(!env.DAGA_OTP_PEPPER)return json(env,{error:"email_verification_not_configured"},503);
   const row=await db.prepare("SELECT r.id,r.staff_id,r.code_hash,s.status FROM daga_program_staff_recovery r JOIN daga_program_staff s ON s.id=r.staff_id WHERE lower(r.email)=? AND r.consumed_at IS NULL AND r.attempts<5 AND r.expires_at>? ORDER BY r.created_at DESC LIMIT 1").bind(email,new Date().toISOString()).first();
   if(!row||row.status!=="active")return json(env,{error:"invalid_expired_or_used_verification_code"},400);
   await db.prepare("UPDATE daga_program_staff_recovery SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5").bind(row.id).run();
   if(!equal(await hash(row.id+":"+code+":"+env.DAGA_OTP_PEPPER),row.code_hash))return json(env,{error:"invalid_expired_or_used_verification_code"},400);
   const salt=token(16),passwordHash=await derive(password,salt,ITERATIONS),now=new Date().toISOString();
   await db.batch([
    db.prepare("UPDATE daga_program_staff SET password_salt=?,password_hash=?,password_iterations=?,updated_at=? WHERE id=? AND status='active'").bind(salt,passwordHash,ITERATIONS,now,row.staff_id),
    db.prepare("UPDATE daga_program_staff_sessions SET revoked_at=? WHERE staff_id=? AND revoked_at IS NULL").bind(now,row.staff_id),
    db.prepare("UPDATE daga_program_staff_recovery SET consumed_at=? WHERE staff_id=? AND consumed_at IS NULL").bind(now,row.staff_id)
   ]);
   return json(env,{ok:true,message:"تم تغيير كلمة المرور. سجّل الدخول من جديد."});
  }
  if(p==="/team/auth/activate"&&request.method==="POST"){
   const b=await body(request),email=String(b?.email||"").trim().toLowerCase(),code=String(b?.code||"").trim().toUpperCase(),password=String(b?.password||"");
   if(!emailValid(email)||code.length!==6||!/^\d{6}$/.test(code)||!validPassword(password))return json(env,{error:"valid_email_invitation_code_and_password_required"},400);
   const row=await db.prepare("SELECT id,invite_token_hash,invite_expires_at,status FROM daga_program_staff WHERE lower(email)=?").bind(email).first();
   if(!row||row.status!=="invited"||!row.invite_expires_at||row.invite_expires_at<=new Date().toISOString()||!equal(await hash(code),row.invite_token_hash||""))return json(env,{error:"invalid_expired_or_used_invitation"},400);
   const salt=token(16),passwordHash=await derive(password,salt,ITERATIONS),now=new Date().toISOString();
   const changed=await db.prepare("UPDATE daga_program_staff SET status='active',password_salt=?,password_hash=?,password_iterations=?,invite_token_hash=NULL,invite_expires_at=NULL,activated_at=?,updated_at=? WHERE id=? AND status='invited' AND invite_token_hash=?").bind(salt,passwordHash,ITERATIONS,now,now,row.id,row.invite_token_hash).run();
   if((changed?.meta?.changes||0)!==1)return json(env,{error:"invitation_already_used"},409);
   return await issue(db,env,row.id);
  }
  if(p==="/team/auth/login"&&request.method==="POST"){
   const b=await body(request),email=String(b?.email||"").trim().toLowerCase(),password=String(b?.password||"");
   if(!emailValid(email)||!password)return json(env,{error:"credentials_required"},400);
   const row=await db.prepare("SELECT id,password_salt,password_hash,password_iterations,status FROM daga_program_staff WHERE lower(email)=?").bind(email).first();
   if(!row||row.status!=="active"||!row.password_hash||!equal(await derive(password,row.password_salt,row.password_iterations||ITERATIONS),row.password_hash))return json(env,{error:"invalid_credentials"},401);
   return await issue(db,env,row.id);
  }
  if(p==="/team/auth/me"&&request.method==="GET"){
   const staff=await authenticatedProgramStaff(request,db);if(!staff)return json(env,{error:"team_session_required"},401);
   return json(env,{ok:true,member:{id:staff.id,name:staff.display_name,email:staff.email,role:staff.program_role,permissions:staff.permissions}});
  }
  if(p==="/team/auth/logout"&&request.method==="POST"){
   const raw=bearer(request);if(raw)await db.prepare("UPDATE daga_program_staff_sessions SET revoked_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(new Date().toISOString(),await hash(raw)).run();
   return json(env,{ok:true});
  }
  if(p.startsWith("/team/api/")){
   const staff=await authenticatedProgramStaff(request,db);if(!staff)return json(env,{error:"team_session_required"},401);
   const key=p.slice("/team/api/".length),need=({overview:"view_overview",companies:"manage_companies",accounts:"manage_accounts",plans:"manage_plans",payments:"manage_payments",offers:"manage_offers",knowledge:"manage_knowledge",audit:"view_audit"})[key];
   if(!need||!staff.permissions.includes(need))return json(env,{error:"permission_denied"},403);
   if(request.method!=="GET")return json(env,{error:"method_not_allowed"},405);
   const now=new Date().toISOString();
   if(key==="overview"){
    const [stores,payments,plans]=await Promise.all([
     db.prepare("SELECT COUNT(*) AS count FROM daga_stores WHERE owner_list_removed_at IS NULL").first(),
     db.prepare("SELECT COUNT(*) AS count FROM daga_payment_submissions WHERE status='pending_review'").first(),
     db.prepare("SELECT COUNT(*) AS count FROM daga_plans WHERE is_active=1").first()
    ]);
    return json(env,{ok:true,stores:stores?.count||0,pendingPayments:payments?.count||0,activePlans:plans?.count||0});
   }
   if(key==="companies"){
    const r=await db.prepare("SELECT s.id,s.display_name,s.status,s.onboarding_status,s.created_at,a.email,a.display_name AS owner_name FROM daga_stores s JOIN daga_accounts a ON a.id=s.owner_account_id WHERE s.owner_list_removed_at IS NULL ORDER BY s.created_at DESC LIMIT 500").all();return json(env,{ok:true,items:r.results||[]});
   }
   if(key==="accounts"){
    const r=await db.prepare("SELECT id,display_name,role,status,email FROM daga_accounts WHERE role!='program_owner' ORDER BY created_at DESC LIMIT 300").all();return json(env,{ok:true,items:r.results||[]});
   }
   if(key==="plans"){
    const r=await db.prepare("SELECT id,service,name,price_minor,currency,duration_days,is_active FROM daga_plans ORDER BY created_at DESC LIMIT 200").all();return json(env,{ok:true,items:r.results||[]});
   }
   if(key==="payments"){
    const r=await db.prepare("SELECT id,order_id,claimed_amount_minor,currency,provider,status,created_at FROM daga_payment_submissions ORDER BY created_at DESC LIMIT 200").all();return json(env,{ok:true,items:r.results||[]});
   }
   if(key==="offers"){
    const r=await db.prepare("SELECT id,name,service,discount_type,discount_value,is_active,starts_at,ends_at FROM daga_offers ORDER BY created_at DESC LIMIT 200").all();return json(env,{ok:true,items:r.results||[]});
   }
   if(key==="knowledge"){
    const r=await db.prepare("SELECT id,title,category,content,is_active,updated_at FROM daga_knowledge_entries ORDER BY updated_at DESC LIMIT 200").all();return json(env,{ok:true,items:r.results||[]});
   }
   if(key==="audit"){
    const r=await db.prepare("SELECT id,action,target_type,target_id,details_json,created_at FROM daga_audit_log WHERE owner_archived_at IS NULL ORDER BY created_at DESC LIMIT 100").all();return json(env,{ok:true,items:r.results||[]});
   }
  }
  return json(env,{error:"team_route_not_found"},404);
 }catch(e){return json(env,{error:"program_team_operation_failed",detail:String(e?.message||e).slice(0,180)},500)}
}
export async function authenticatedProgramStaff(request,db){
 const raw=bearer(request);if(!raw)return null;const h=await hash(raw),now=new Date().toISOString();
 const row=await db.prepare("SELECT s.id,s.display_name,s.email,s.program_role,s.status,s.permissions_json,ss.expires_at FROM daga_program_staff_sessions ss JOIN daga_program_staff s ON s.id=ss.staff_id WHERE ss.token_hash=? AND ss.revoked_at IS NULL AND ss.expires_at>? AND s.status='active' LIMIT 1").bind(h,now).first();
 if(!row)return null;await db.prepare("UPDATE daga_program_staff_sessions SET last_seen_at=? WHERE token_hash=? AND revoked_at IS NULL").bind(now,h).run();
 let permissions=[];try{permissions=JSON.parse(row.permissions_json||"[]")}catch(_){}
 return {...row,permissions:Array.isArray(permissions)?permissions:[]};
}
async function issue(db,env,id){
 const raw=token(32),now=new Date(),expires=new Date(now.getTime()+TTL*1000).toISOString();
 await db.prepare("INSERT INTO daga_program_staff_sessions (id,staff_id,token_hash,created_at,expires_at,last_seen_at) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(),id,await hash(raw),now.toISOString(),expires,now.toISOString()).run();
 const member=await db.prepare("SELECT id,display_name,email,program_role,permissions_json FROM daga_program_staff WHERE id=?").bind(id).first();
 let permissions=[];try{permissions=JSON.parse(member.permissions_json||"[]")}catch(_){}
 return json(env,{ok:true,sessionToken:raw,expiresAt:expires,member:{id,name:member.display_name,email:member.email,role:member.program_role,permissions}});
}
async function ensure(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff (id TEXT PRIMARY KEY,display_name TEXT NOT NULL,email TEXT NOT NULL UNIQUE,program_role TEXT NOT NULL CHECK(program_role IN ('manager','employee')),status TEXT NOT NULL DEFAULT 'invited' CHECK(status IN ('invited','active','suspended','deleted')),permissions_json TEXT NOT NULL DEFAULT '[]',invite_token_hash TEXT,invite_expires_at TEXT,invited_at TEXT,activated_at TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,created_by TEXT NOT NULL,updated_by TEXT,password_salt TEXT,password_hash TEXT,password_iterations INTEGER)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff_sessions (id TEXT PRIMARY KEY,staff_id TEXT NOT NULL,token_hash TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,last_seen_at TEXT,revoked_at TEXT,FOREIGN KEY(staff_id) REFERENCES daga_program_staff(id))").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS idx_daga_program_staff_sessions_token ON daga_program_staff_sessions(token_hash,revoked_at,expires_at)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS daga_program_staff_recovery (id TEXT PRIMARY KEY,staff_id TEXT NOT NULL,email TEXT NOT NULL,code_hash TEXT NOT NULL,created_at TEXT NOT NULL,expires_at TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,consumed_at TEXT,FOREIGN KEY(staff_id) REFERENCES daga_program_staff(id))").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS idx_daga_program_staff_recovery_email ON daga_program_staff_recovery(email,consumed_at,expires_at)").run();
}
function validPassword(p){return typeof p==="string"&&p.length>=14&&p.length<=128&&/[a-z]/.test(p)&&/[A-Z]/.test(p)&&/[0-9]/.test(p)}
function emailValid(x){return x.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)}
async function derive(p,salt,iterations){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(p),"PBKDF2",false,["deriveBits"]);const b=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations,hash:"SHA-256"},k,256);return hex(new Uint8Array(b))}
async function hash(v){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v));return hex(new Uint8Array(b))}
function hex(b){return [...b].map(x=>x.toString(16).padStart(2,"0")).join("")}
function token(n){return [...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,"0")).join("").toUpperCase()}
function equal(a,b){const x=String(a),y=String(b);let d=x.length^y.length;for(let i=0;i<Math.max(x.length,y.length);i++)d|=(x.charCodeAt(i)||0)^(y.charCodeAt(i)||0);return d===0}
function bearer(r){const v=r.headers.get("Authorization")||"";return v.startsWith("Bearer ")?v.slice(7).trim():""}
async function body(r){try{return await r.json()}catch(_){return null}}
function json(env,d,s=200){return new Response(JSON.stringify(d),{status:s,headers:cors(env,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"})})}
function cors(env,extra={}){const a=String(env.DAGA_ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean),o=a.includes("*")?"*":a.length===1?a[0]:"";return {...(o?{"Access-Control-Allow-Origin":o}:{}),"Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization","Vary":"Origin",...extra}}
