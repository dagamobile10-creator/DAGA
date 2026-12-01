// Staging redeploy trigger: company subscription entitlement lookup fix merged 2026-12-01.
import { handleOwnerAuth } from "./owner-auth.js";
import { handleOwnerAdmin } from "./owner-admin.js";
import { handleProgramTeam } from "./program-team.js";
import { handleCompanyInvitations } from "./company-invitations.js";
import { handleCompanyOrders } from "./company-orders.js";
import { handleShopAuth } from "./shop-auth.js";
import { authenticatedAccount } from "./owner-auth.js";
import inviteHtml from "./invite/index.html";
import shopPortalHtml from "./company/portal.html";
import shopDashboardHtml from "./shop-dashboard-v30.html";
import officialLandingHtml from "./go/index.html";
import ownerConsoleHtml from "./owner-console.html";
import liveDagaHtml from "./index.html";
import entryHtml from "./entry/index.html";
const programTeamPortalHtml = `<!doctype html><html lang="ar" dir="rtl"><body class="daga-auth-screen daga-auth-team"><a class="daga-wa-support" href="https://wa.me/201020124846" target="_blank" rel="noopener noreferrer" aria-label="واتساب دعم تطبيق ضجه" title="دعم ضجه عبر واتساب"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M19.11 17.53c-.27-.14-1.6-.79-1.85-.88-.25-.09-.43-.14-.61.14-.18.27-.7.88-.86 1.06-.16.18-.32.2-.59.07-.27-.14-1.13-.42-2.15-1.33-.79-.7-1.33-1.57-1.49-1.84-.16-.27-.02-.42.12-.56.12-.12.27-.32.41-.48.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.14-.61-1.47-.84-2.01-.22-.53-.45-.46-.61-.47h-.52c-.18 0-.48.07-.73.34-.25.27-.95.93-.95 2.26s.98 2.62 1.11 2.8c.14.18 1.92 2.93 4.65 4.11.65.28 1.16.45 1.56.57.66.21 1.26.18 1.73.11.53-.08 1.6-.65 1.83-1.29.23-.63.23-1.18.16-1.29-.07-.11-.25-.18-.52-.32zM16.03 3C8.85 3 3.01 8.83 3.01 16c0 2.29.6 4.53 1.74 6.5L3 29l6.67-1.75A13 13 0 1 0 16.03 3zm0 23.7c-2.02 0-4-.54-5.72-1.57l-.41-.24-3.96 1.04 1.06-3.86-.27-.42A10.67 10.67 0 1 1 16.03 26.7z"/></svg></a><script id="daga-whatsapp-drag">(()=>{const b=document.querySelector('.daga-wa-support');if(!b||b.dataset.dragReady)return;b.dataset.dragReady='1';b.style.touchAction='none';b.style.cursor='grab';const key='daga-wa-support-position-v1';let moved=false,drag=null;const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));function place(x,y){const r=b.getBoundingClientRect();b.style.setProperty('left',clamp(x,0,innerWidth-r.width)+'px','important');b.style.setProperty('top',clamp(y,0,innerHeight-r.height)+'px','important');b.style.setProperty('right','auto','important');b.style.setProperty('bottom','auto','important')}function restore(){try{const p=JSON.parse(localStorage.getItem(key)||'null');if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))place(p.x,p.y)}catch(_){}}function save(){const r=b.getBoundingClientRect();try{localStorage.setItem(key,JSON.stringify({x:r.left,y:r.top}))}catch(_){}}b.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;const r=b.getBoundingClientRect();drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:r.left,y:r.top};moved=false;b.style.cursor='grabbing';try{b.setPointerCapture(e.pointerId)}catch(_){}});b.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(Math.abs(dx)+Math.abs(dy)>5)moved=true;if(moved){place(drag.x+dx,drag.y+dy);e.preventDefault()}});function finish(e){if(!drag||e.pointerId!==drag.id)return;if(moved){save();b.dataset.dragged='1'}drag=null;b.style.cursor='grab'}b.addEventListener('pointerup',finish);b.addEventListener('pointercancel',finish);b.addEventListener('click',e=>{if(b.dataset.dragged==='1'){e.preventDefault();e.stopImmediatePropagation();b.dataset.dragged='0'}},true);addEventListener('resize',()=>{const r=b.getBoundingClientRect();if(b.style.top){place(r.left,r.top);save()}});restore()})();</script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>فريق إدارة ضجه</title><style id="daga-premium-exterior">:root{--daga-auth-gold:#e2bd68;--daga-auth-light:#f6df9e}body{background:radial-gradient(ellipse at 50% 5%,rgba(151,105,28,.36),transparent 48%),linear-gradient(155deg,#030303 0%,#151108 52%,#030303 100%)!important}body:before,body:after{content:"";position:fixed;z-index:0;pointer-events:none;left:-30%;width:160%;height:190px;border:0;border-top:2px solid rgba(232,190,91,.92);border-bottom:1px solid rgba(150,104,31,.7);border-radius:50%;transform:rotate(-16deg);filter:drop-shadow(0 0 9px rgba(231,181,65,.62))}body:before{top:-116px}body:after{bottom:-118px}.wrap{position:relative;z-index:1}.brand:before{content:"";display:inline-block;width:38px;height:38px;vertical-align:middle;margin-inline-end:9px;background:url('data:image/jpeg;base64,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') center/contain no-repeat;filter:drop-shadow(0 0 8px rgba(225,178,68,.3))}h1,h2,h3{color:var(--daga-auth-light)!important}input{border-color:#70572f!important;background:linear-gradient(110deg,#0d0d0c,#17140e)!important}button{background:linear-gradient(110deg,#f4dda0,#d4a64c 52%,#f0d080)!important;border-color:#f3d68d!important;color:#171006!important}.card{box-shadow:0 12px 34px rgba(0,0,0,.48),inset 0 0 22px rgba(193,145,48,.035)!important}
:root{color-scheme:dark;--daga-auth-gold:#e5bd63;--daga-auth-light:#f7dfa0;--daga-auth-line:rgba(226,184,91,.62)}
html,body{min-height:100%;background:#030303!important}
body{color:#f8f2e5!important;background-image:radial-gradient(ellipse at 50% 0,rgba(153,104,27,.36),transparent 48%),linear-gradient(160deg,#030303 0%,#100d07 52%,#030303 100%)!important;font-family:Cairo,system-ui,Tahoma,sans-serif!important;position:relative;isolation:isolate}
body:before,body:after{content:"";position:fixed;z-index:-1;pointer-events:none;left:-28%;width:156%;height:190px;border-top:2px solid rgba(235,190,91,.82);border-bottom:1px solid rgba(150,104,31,.6);border-radius:50%;transform:rotate(-16deg);filter:drop-shadow(0 0 10px rgba(231,181,65,.5))}
body:before{top:-118px}body:after{bottom:-120px}
.brand{display:block!important;color:var(--daga-auth-light)!important;font-weight:900!important;letter-spacing:1.3px!important;text-align:center!important}
.brand:before{content:"";display:block;width:68px;height:68px;margin:0 auto 5px;background-image:url("data:image/jpeg;base64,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");background-size:contain;background-position:center;background-repeat:no-repeat;filter:drop-shadow(0 0 12px rgba(235,190,91,.3))}
h1,h2,h3,.mark,.logoText{color:var(--daga-auth-light)!important}
input,select,textarea{background:linear-gradient(110deg,#090909,#17130b)!important;border:1px solid rgba(220,181,99,.48)!important;color:#fff!important;border-radius:13px!important;min-height:48px}
button:not(.secondary):not(.danger),.button:not(.secondary){background:linear-gradient(110deg,#f8e2a8,#d4a344 54%,#f2d487)!important;color:#181106!important;border:1px solid #f3d68d!important;border-radius:13px!important;font-weight:800!important;min-height:48px}
button.secondary,.secondary,.app-nav a,.topnav a{background:linear-gradient(145deg,#211a0e,#0b0a08)!important;border:1px solid #71572c!important;color:#f3dfb3!important;border-radius:12px!important}
.card,section#login,section#memberLogin,form#setupForm,form#recoveryForm{background:linear-gradient(145deg,rgba(24,21,14,.97),rgba(7,7,6,.98))!important;border:1px solid var(--daga-auth-line)!important;border-radius:22px!important;box-shadow:0 18px 55px #000b,inset 0 0 28px rgba(214,166,66,.06)!important}
label{color:#e9d9b7!important}.daga-wa-support{z-index:2147483000!important}

.brand:before{width:72px;height:72px;display:block;margin:0 auto 8px}
.wrap>#login.card,.wrap>#activate.card{width:min(100%,460px)!important;margin:20px auto!important;padding:22px!important}
.wrap>#login.card:before{content:"";display:block;width:76px;height:76px;margin:0 auto 12px;background:url("data:image/jpeg;base64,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") center/contain no-repeat}
.wrap>#login h2{text-align:center!important;font-size:22px!important}
@media(max-width:600px){body{padding:12px!important}.wrap{width:100%!important;margin:12px auto!important}.wrap>#login.card{padding:18px!important}}
</style><style>:root{color-scheme:dark;--auth-gold:#e7c36e;--auth-light:#f6dfa0;--auth-line:#8e713c;--auth-ink:#050505;--auth-muted:#c8bda7}
html{min-height:100%;background:#050505!important}
body{min-height:100vh!important;margin:0!important;padding:0 0 34px!important;color:#f6efdf!important;font-family:"Cairo",Tahoma,Arial,sans-serif!important;background:radial-gradient(ellipse at 50% 7%,rgba(148,102,27,.42),transparent 43%),linear-gradient(145deg,#050505 0%,#151006 54%,#050505 100%)!important;position:relative;isolation:isolate}
body:before,body:after{content:"";position:fixed;z-index:0;pointer-events:none;left:-24%;width:148%;height:190px;border:0;border-top:2px solid #d6a946;border-bottom:1px solid rgba(150,104,31,.72);border-radius:50%;transform:rotate(-17deg);filter:drop-shadow(0 0 9px rgba(231,181,65,.62))}
body:before{top:-116px;background:radial-gradient(ellipse at 55% 100%,rgba(153,105,24,.25),transparent 65%)}
body:after{bottom:-118px;background:radial-gradient(ellipse at 45% 0%,rgba(153,105,24,.23),transparent 65%)}
body>*{position:relative;z-index:1}
.daga-auth-brand{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;margin:8px auto 22px;text-align:center;color:var(--auth-light)}
.daga-auth-brand .daga-mark{width:48px;height:48px;display:grid;place-items:center;border:2px solid #e3bc62;border-radius:13px 4px 13px 4px;font-family:Georgia,serif;font-size:33px;font-weight:900;line-height:1;color:#f4d78d;text-shadow:0 0 12px #dcae4c;box-shadow:0 0 18px #dcae4c44,inset 0 0 12px #dcae4c22;transform:skew(-5deg)}
.daga-auth-brand b{font-size:24px;font-weight:900;line-height:1.2;letter-spacing:.5px}
.daga-auth-brand small{font-size:15px;line-height:1.1;color:#f1d58d;letter-spacing:1px}
.daga-auth-illustration{width:112px;height:92px;margin:0 auto 14px;display:grid;place-items:center;position:relative;color:#edc96e}
.daga-auth-illustration:before{content:"";position:absolute;bottom:2px;left:50%;transform:translateX(-50%);width:104px;height:19px;border:2px solid #dcb24f;border-radius:50%;box-shadow:0 0 13px #dcb24f88,0 0 28px #dcb24f44}
.daga-auth-illustration svg{position:relative;width:82px;height:76px;fill:none;stroke:#edc96e;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px #d6a74799)}
.daga-auth-screen main,.daga-auth-screen .wrap{width:min(calc(100% - 30px),440px)!important;max-width:440px!important;margin:20px auto!important;padding:0!important;position:relative}
.daga-auth-screen .app-nav,.daga-auth-screen .topnav{display:flex!important;justify-content:center!important;flex-wrap:wrap!important;gap:6px!important;margin:0 auto 14px!important}
.daga-auth-screen .app-nav a,.daga-auth-screen .topnav a{font-size:10px!important;min-height:32px!important;padding:6px 8px!important;border:1px solid #65512c!important;border-radius:10px!important;color:#d9c18d!important;background:#0b0a08!important}
.daga-auth-screen #login,.daga-auth-screen #memberLogin,.daga-auth-screen #register,.daga-auth-screen #app,.daga-auth-screen #activate{width:100%!important;max-width:none!important;margin:12px auto!important;padding:20px 18px!important;border:1px solid #a9894a!important;border-radius:24px!important;background:radial-gradient(ellipse at 50% 0,rgba(111,78,25,.23),transparent 60%),linear-gradient(145deg,rgba(26,22,13,.98),rgba(7,7,6,.99))!important;box-shadow:0 0 0 1px #e6c47718,0 12px 36px #000b,inset 0 0 28px #d7aa4710!important}
.daga-auth-screen #login h1,.daga-auth-screen #login h2,.daga-auth-screen #memberLogin h2,.daga-auth-screen #register h2{margin:0 0 14px!important;text-align:center!important;color:#f0d58f!important;font-size:20px!important}
.daga-auth-screen #login p,.daga-auth-screen #memberLogin p,.daga-auth-screen #register p,.daga-auth-screen .sub{color:#c9bea8!important;font-size:12px!important;line-height:1.8!important;text-align:center}
.daga-auth-screen label{display:block!important;margin:12px 0 6px!important;color:#e9dfca!important;font-size:12px!important}
.daga-auth-screen input,.daga-auth-screen select,.daga-auth-screen textarea{width:100%!important;min-height:48px!important;padding:12px 14px!important;border:1px solid #5d513b!important;border-radius:13px!important;background:linear-gradient(110deg,#10100f,#191712)!important;color:#fff!important;font:13px "Cairo",Tahoma,sans-serif!important;box-shadow:inset 0 1px 7px #0008!important}
.daga-auth-screen button,.daga-auth-screen .button{min-height:48px!important;padding:11px 14px!important;border:1px solid #f1d487!important;border-radius:14px!important;background:linear-gradient(110deg,#f8e6ae,#d8aa4e 58%,#f2d17f)!important;color:#1a1307!important;font:700 13px "Cairo",Tahoma,sans-serif!important;box-shadow:0 5px 16px #0005!important}
.daga-auth-screen button.secondary,.daga-auth-screen .secondary{background:linear-gradient(145deg,#211b10,#0b0a08)!important;border:1px solid #67532e!important;color:#ead7ad!important;box-shadow:none!important}
.daga-auth-screen details{margin-top:14px!important;padding:12px!important;border:1px solid #6b542e!important;border-radius:15px!important;background:#0c0b08!important}
.daga-auth-screen details summary{color:#f0d58f!important;font-weight:700}
.daga-auth-screen .notice{border-radius:12px!important}
.daga-auth-screen .daga-wa-support{z-index:10!important}
@media(max-width:480px){.daga-auth-screen main,.daga-auth-screen .wrap{width:calc(100% - 28px)!important;margin:14px auto!important}.daga-auth-screen #login,.daga-auth-screen #memberLogin,.daga-auth-screen #register,.daga-auth-screen #app,.daga-auth-screen #activate{padding:18px 15px!important;border-radius:21px!important}.daga-auth-brand{margin:8px auto 17px}.daga-auth-brand .daga-mark{width:44px;height:44px;font-size:30px}}

.daga-auth-team .wrap{max-width:470px!important;margin:12px auto!important;padding:0 14px 28px!important}
.daga-auth-team .wrap>.topnav{margin-bottom:12px!important}
.daga-auth-team .wrap>h1,.daga-auth-team .wrap>p{text-align:center!important}
.daga-auth-team #login.card{padding:20px!important}
.daga-auth-team #login h2{text-align:center!important;color:#f1d58f!important}
.daga-auth-team #login form button{width:100%!important}
.daga-icon-owner:after{content:"⚙";font-size:66px}
.daga-icon-team:after{content:"♟";font-size:64px}
.daga-icon-company:after{content:"▥";font-size:64px}
.daga-icon-member:after{content:"♙";font-size:64px}
.daga-icon-owner:before,.daga-icon-team:before,.daga-icon-company:before,.daga-icon-member:before{bottom:2px}

</style><style>*{box-sizing:border-box}body{margin:0;background:#080808;color:#f5f1e8;font-family:Arial,sans-serif;padding:24px}.wrap{max-width:1160px;margin:22px auto}.topnav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 22px}.topnav a{display:flex;align-items:center;justify-content:center;min-height:48px;padding:10px 8px;border:1px solid #65512c;border-radius:12px;color:#e4c777;text-decoration:none;text-align:center;font-size:14px;background:#111}.card{background:#141414;border:1px solid #9c782f;border-radius:18px;padding:24px;margin:14px 0}h1,h2{color:#d8b45c}.role-pill{display:inline-block;padding:7px 13px;border:1px solid #9c782f;border-radius:30px;color:#e4c777;margin-left:8px}.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0}.stat,.section-card{background:linear-gradient(145deg,#17150f,#10100e);border:1px solid #3a3123;border-radius:15px;padding:16px}.stat b{display:block;color:#e4c777;font-size:25px;margin-top:6px}.dashboard-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px}.section-card h3{color:#e4c777;margin:0 0 8px}.section-card table{width:100%;border-collapse:collapse;font-size:12px}.section-card th,.section-card td{padding:8px;border-bottom:1px solid #383127;text-align:right;overflow-wrap:anywhere}.section-card .tablewrap{overflow:auto;max-width:100%}input,button{width:100%;padding:13px;margin:7px 0;border-radius:9px;border:1px solid #8c713c;background:#090909;color:#fff}button{background:linear-gradient(90deg,#9a742b,#e5c875);color:#111;font-weight:bold;cursor:pointer}small,.muted{color:#aaa}.hidden{display:none}.item{border-bottom:1px solid #333;padding:12px 0}.error{color:#ff8888}.ok{color:#9fda9f}/* Unified DAGA gold login identity — layout and authentication handlers unchanged. */body{background:radial-gradient(ellipse at 50% 0,#3b2c12 0,rgba(34,25,10,.72) 24%,transparent 52%),linear-gradient(145deg,#080808 0%,#14110b 52%,#080808 100%);padding:12px}.wrap{width:min(92vw,760px);margin:18px auto}.topnav a{border-color:#806536;background:linear-gradient(145deg,#24221d,#111);color:#f4ead8}.wrap>h1{color:#e0bb65;text-align:center}.wrap>.muted{text-align:center}.wrap>#login.card,.wrap>#activate.card{width:min(100%,520px);margin:18px auto;padding:22px;border:1.5px solid #b88a38;border-radius:24px;background:radial-gradient(ellipse at 50% 0,rgba(123,88,28,.2),transparent 55%),linear-gradient(145deg,#191711,#0c0c0b 70%);box-shadow:0 0 0 1px rgba(241,205,119,.12),0 12px 32px rgba(0,0,0,.5),inset 0 0 26px rgba(188,141,51,.055)}#login h2,#activate h2{color:#e0bb65;text-align:center}#login input,#activate input{background:linear-gradient(110deg,#111,#191713);border:1px solid #7f683e;border-radius:12px}#login button,#activate button{background:linear-gradient(110deg,#f0d58e,#c99b43 55%,#e4bd68);color:#171006;border:1px solid #f2d88e;border-radius:12px}@media(max-width:700px){.wrap{margin:12px auto}.topnav{gap:6px}.topnav a{font-size:11px;min-height:40px;padding:8px 6px}.wrap>#login.card,.wrap>#activate.card{padding:17px 14px;border-radius:21px}}
/* MASTER DAGA EXTERIOR DESIGN SYSTEM — matched to company-login gold reference */
:root{--daga-gold:#e0bb65;--daga-gold-light:#f1d58f;--daga-gold-deep:#9d793a;--daga-ink:#090908;--daga-panel:#17140e;--daga-muted:#c8bda7}
html{background:#080807}
body{font-family:"Cairo",Tahoma,Arial,sans-serif!important;font-size:12px!important;line-height:1.75!important;color:#f4ead8!important;background:radial-gradient(ellipse at 50% 8%,#49340f 0,rgba(55,39,12,.74) 23%,transparent 53%),linear-gradient(145deg,#080807 0%,#171208 52%,#080807 100%)!important;min-height:100vh}
body:before,body:after{content:"";position:fixed;z-index:0;pointer-events:none;left:-24%;width:148%;height:190px;border:3px solid transparent;border-radius:50%;transform:rotate(-17deg);filter:drop-shadow(0 0 8px rgba(222,174,65,.58))}
body:before{top:-112px;border-top-color:#d9ad43;border-bottom-color:#8f651d;background:radial-gradient(ellipse at 55% 100%,rgba(153,105,24,.25),transparent 65%)}
body:after{bottom:-115px;border-top-color:#d9ad43;border-bottom-color:#8f651d;background:radial-gradient(ellipse at 45% 0%,rgba(153,105,24,.22),transparent 65%)}
body>*{position:relative;z-index:1}
main,.app,.wrap{width:min(92vw,760px)!important;max-width:760px!important;margin:18px auto!important;position:relative}
h1{font-size:21px!important;line-height:1.4!important;color:#f1d58f!important;font-weight:800!important}
h2{font-size:17px!important;line-height:1.45!important;color:#e0bb65!important;font-weight:750!important}
h3{font-size:14px!important;line-height:1.5!important;color:#e0bb65!important}
p,.muted,.sub,.small,.tiny,.foot,small{font-size:12px!important;line-height:1.8!important;color:#c8bda7}
label{font-size:12px!important;line-height:1.6!important;color:#eee3cf!important}
.card,#login,#activate,#memberLogin,#register,.section-card,.role,.panel,#dagaAuthPanel{background:radial-gradient(ellipse at 50% 0,rgba(123,88,28,.18),transparent 58%),linear-gradient(145deg,#191711,#0c0c0b 75%)!important;border:1px solid #9d793a!important;border-radius:21px!important;box-shadow:0 0 0 1px rgba(241,205,119,.08),0 12px 32px rgba(0,0,0,.42),inset 0 0 24px rgba(188,141,51,.045)!important}
input,select,textarea{font-family:inherit!important;font-size:13px!important;color:#fff!important;background:linear-gradient(110deg,#111,#191713)!important;border:1px solid #806536!important;border-radius:12px!important;min-height:44px}
button,.button{font-family:inherit!important;font-size:13px!important;line-height:1.4!important;min-height:44px;border-radius:12px!important}
button:not(.secondary):not(.danger),.button:not(.secondary){background:linear-gradient(110deg,#f2d78e,#c99a3f 55%,#e6bf6c)!important;border:1px solid #f3d98f!important;color:#1a1205!important}
button.secondary,.button.secondary,.app-nav a,.topnav a{background:linear-gradient(145deg,#282114,#11100b)!important;border:1px solid #806536!important;color:#f4e4bf!important;border-radius:12px!important}
.app-nav a,.topnav a{font-size:11px!important;padding:8px 10px!important}
.brand,.logoText{font-size:19px!important;letter-spacing:1.5px!important;color:#e0bb65!important}
@media(max-width:700px){body{padding:12px 0 28px!important;font-size:12px!important}main,.app,.wrap{width:92vw!important;margin:14px auto!important}h1{font-size:20px!important}h2{font-size:16px!important}h3{font-size:14px!important}.card,#login,#activate,#memberLogin,#register{padding:16px!important;border-radius:19px!important}input,select,textarea{font-size:13px!important;min-height:44px}button,.button{font-size:13px!important;min-height:44px}}

/* GOLD SIGNATURE FINISH — match the entry screen's two luminous curves */
html,body{background-color:#080807!important}
body{isolation:isolate!important;background:radial-gradient(ellipse at 52% 5%,rgba(116,79,18,.78) 0,rgba(71,49,12,.62) 19%,rgba(25,19,8,.35) 39%,transparent 62%),linear-gradient(145deg,#080807 0%,#171207 52%,#080807 100%)!important}
body:before,body:after{content:""!important;display:block!important;position:fixed!important;z-index:0!important;pointer-events:none!important;left:-26%!important;width:152%!important;height:205px!important;border:0!important;border-top:3px solid #d9ad43!important;border-bottom:2px solid rgba(143,101,29,.85)!important;border-radius:50%!important;transform:rotate(-17deg)!important;filter:drop-shadow(0 0 9px rgba(222,174,65,.78))!important;opacity:1!important}
body:before{top:-116px!important;background:radial-gradient(ellipse at 55% 100%,rgba(153,105,24,.32),transparent 66%)!important}
body:after{bottom:-118px!important;background:radial-gradient(ellipse at 45% 0%,rgba(153,105,24,.3),transparent 66%)!important}
body>*{position:relative;z-index:1}
main,.app,.wrap{background:transparent!important}
.role b{font-size:14px!important;font-weight:750!important}
.role small{font-size:11px!important;line-height:1.7!important}
header .brand,.brand{font-size:19px!important}
.daga-wa-support{position:fixed!important;left:16px!important;bottom:calc(18px + env(safe-area-inset-bottom,0px))!important;z-index:2147483000!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;margin:0!important;border:1px solid rgba(255,255,255,.28)!important;border-radius:50%!important;background:#25D366!important;color:#fff!important;display:flex!important;align-items:center!important;justify-content:center!important;box-shadow:0 3px 14px #0008!important;text-decoration:none!important;line-height:1!important}.daga-wa-support svg{display:block!important;width:25px!important;height:25px!important;fill:currentColor!important}
/* Uniform mobile scale */
@media(max-width:700px){html{zoom:.82}}


/* DAGA AUTH LAYOUT — consistent phone-proportioned sign-in frame; visual-only. */
:root{--auth-gold:#d9b66a;--auth-gold-light:#f0d58f;--auth-white:#f4f1e9;--auth-muted:#c4bba9}
/* Do not scale or reposition the document. Constrain only the actual sign-in content. */
#login.card,#memberLogin,#register,#app:has(#register),#loginFormCard,.wrap>#login.card,.wrap>#activate.card{box-sizing:border-box!important;width:min(100%,520px)!important;max-width:520px!important;margin:clamp(14px,3vh,28px) auto!important;padding:clamp(16px,4vw,24px)!important;border-radius:20px!important}
/* The role chooser is a sign-in surface too: same centered width and card geometry. */
.app>.card[aria-label="اختيار واجهة تسجيل الدخول"]{box-sizing:border-box!important;width:min(100%,520px)!important;max-width:520px!important;margin:clamp(14px,3vh,28px) auto!important;padding:clamp(16px,4vw,24px)!important;border-radius:20px!important}
/* One readable type scale tied to the available phone width. */
#login h1,#login h2,#memberLogin h2,#register h2,.wrap>#login h2,.wrap>#activate h2{font-size:clamp(18px,4.6vw,22px)!important;line-height:1.45!important;text-align:center!important;margin:0 0 12px!important;color:var(--auth-gold-light)!important}
#login p,#memberLogin p,#register p,.wrap>#login p{font-size:clamp(11px,3vw,13px)!important;line-height:1.65!important;color:var(--auth-muted)!important}
#login label,#memberLogin label,#register label,.wrap>#login label{font-size:clamp(11px,3vw,13px)!important;line-height:1.5!important;margin:10px 0 5px!important;color:#e8dfcc!important}
#login input,#login select,#memberLogin input,#memberLogin select,#register input,.wrap>#login input,.wrap>#activate input{box-sizing:border-box!important;width:100%!important;min-height:43px!important;padding:9px 12px!important;border-radius:10px!important;font-size:clamp(12px,3.2vw,14px)!important}
#login button,#memberLogin button,#register button,.wrap>#login button,.wrap>#activate button{box-sizing:border-box!important;min-height:42px!important;padding:9px 13px!important;border-radius:10px!important;font-size:clamp(12px,3.2vw,14px)!important}
/* Keep the gateway's four options in the same visual rhythm without changing their order. */
.app>.card[aria-label="اختيار واجهة تسجيل الدخول"] .role{box-sizing:border-box!important;min-height:56px!important;padding:10px 12px!important;margin:8px 0!important;border-radius:12px!important;gap:10px!important}
.app>.card[aria-label="اختيار واجهة تسجيل الدخول"] .role b{font-size:clamp(13px,3.5vw,15px)!important;line-height:1.4!important}
.app>.card[aria-label="اختيار واجهة تسجيل الدخول"] .role small{font-size:clamp(10px,2.8vw,12px)!important;line-height:1.5!important}
.app>.card[aria-label="اختيار واجهة تسجيل الدخول"] .ico{width:38px!important;height:38px!important;flex:0 0 38px!important}
@media(max-width:600px){
 #login.card,#memberLogin,#register,#app:has(#register),#loginFormCard,.wrap>#login.card,.wrap>#activate.card,.app>.card[aria-label="اختيار واجهة تسجيل الدخول"]{width:calc(100vw - 32px)!important;max-width:520px!important;margin:14px auto!important;padding:16px!important;border-radius:18px!important}
}

/* DAGA exterior premium identity — CSS-only presentation layer. */
:root{--daga-brand-gold:#e4bf6b;--daga-brand-light:#f5dda0}
html,body{background-color:#050505!important}
body{background-image:radial-gradient(ellipse at 50% 4%,rgba(151,105,28,.34),transparent 49%),linear-gradient(155deg,#030303 0%,#151108 52%,#030303 100%)!important;color:#f5efe3!important}
body:before,body:after{content:"";position:fixed;z-index:0;pointer-events:none;left:-30%;width:160%;height:190px;border:0;border-top:2px solid rgba(232,190,91,.9);border-bottom:1px solid rgba(150,104,31,.68);border-radius:50%;transform:rotate(-16deg);filter:drop-shadow(0 0 9px rgba(231,181,65,.58))}
body:before{top:-116px}body:after{bottom:-118px}body>*{position:relative;z-index:1}
.brand{color:var(--daga-brand-light)!important;letter-spacing:1.5px!important}
.brand:before,header>div:first-child:before{content:"";display:inline-block;width:38px;height:38px;vertical-align:middle;margin-inline-end:9px;background:url('/daga-icon.svg') center/contain no-repeat;filter:drop-shadow(0 0 8px rgba(225,178,68,.28))}
header>div:first-child:before{display:block;margin:0 0 5px;width:42px;height:42px}
h1,h2,h3,.mark,.logoText{color:var(--daga-brand-light)!important}
input,select,textarea{border-color:#70572f!important;background:linear-gradient(110deg,#0d0d0c,#17140e)!important}
button:not(.secondary):not(.danger),.button:not(.secondary){background:linear-gradient(110deg,#f4dda0 0%,#d4a64c 52%,#f0d080 100%)!important;border-color:#f3d68d!important;color:#171006!important}
button.secondary,.secondary,.app-nav a,.topnav a{border-color:#72582e!important;background:linear-gradient(145deg,#211b10,#0d0c09)!important;color:#f1dfb7!important}
.avatar{border-color:#d9b35f!important;box-shadow:0 0 0 1px rgba(241,205,119,.15),0 0 38px rgba(212,162,59,.2)!important}
.daga-wa-support{z-index:2147483000!important}

/* DAGA exterior premium identity — styling only; preserve copy, controls and behavior. */
:root{--daga-premium-gold:#e4bf6b;--daga-premium-light:#f5dda0}
html,body{background-color:#050505!important}
body{background-image:radial-gradient(ellipse at 50% 4%,rgba(151,105,28,.34),transparent 49%),linear-gradient(155deg,#030303 0%,#151108 52%,#030303 100%)!important;color:#f5efe3!important}
body:before,body:after{content:"";position:fixed;z-index:0;pointer-events:none;left:-30%;width:160%;height:190px;border-top:2px solid rgba(232,190,91,.9);border-bottom:1px solid rgba(150,104,31,.68);border-radius:50%;transform:rotate(-16deg);filter:drop-shadow(0 0 9px rgba(231,181,65,.58))}
body:before{top:-116px}body:after{bottom:-118px}body>*{position:relative;z-index:1}
.brand{color:var(--daga-premium-light)!important;letter-spacing:1.5px!important}
.brand:before,header>div:first-child:before{content:"";display:inline-block;width:38px;height:38px;vertical-align:middle;margin-inline-end:9px;background:url('/daga-icon.svg') center/contain no-repeat;filter:drop-shadow(0 0 8px rgba(225,178,68,.28))}
header>div:first-child:before{display:block;margin:0 0 5px;width:42px;height:42px}
h1,h2,h3,.mark,.logoText{color:var(--daga-premium-light)!important}
input,select,textarea{border-color:#70572f!important;background:linear-gradient(110deg,#0d0d0c,#17140e)!important}
button:not(.secondary):not(.danger),.button:not(.secondary){background:linear-gradient(110deg,#f4dda0 0%,#d4a64c 52%,#f0d080 100%)!important;border-color:#f3d68d!important;color:#171006!important}
button.secondary,.secondary,.app-nav a,.topnav a{border-color:#72582e!important;background:linear-gradient(145deg,#211b10,#0d0c09)!important;color:#f1dfb7!important}
.avatar{border-color:#d9b35f!important;box-shadow:0 0 0 1px rgba(241,205,119,.15),0 0 38px rgba(212,162,59,.2)!important}
.daga-wa-support{z-index:2147483000!important}
</style><div class="wrap"><nav class="topnav" aria-label="روابط التطبيق"><a href="/entry/">الصفحة الرئيسية</a><a href="/owner/">مالك التطبيق</a><a href="/company/">بوابة الشركة</a><a href="/">Live DAGA</a></nav><h1>فريق إدارة ضجه</h1><p class="muted">لوحة إدارة التطبيق — بنفس هوية لوحة مالك التطبيق، وتظهر الأقسام وفق الدور والصلاحيات الممنوحة.</p><section class="card" id="login"><div class="daga-auth-brand"><span class="daga-mark">D</span><b>ضجه</b><small>DAGA</small></div><div class="daga-auth-illustration"><img class="daga-mh-portrait" src="data:image/webp;base64,UklGRq4uAABXRUJQVlA4WAoAAAAQAAAAKwEAjwEAQUxQSAoTAAAB56e2bRvG0v+Hp+4RkeGoFKUp3xiK27Zxkv33brzyjggFbtsoYzqGR8RhzCWSCF8g2wS3U8vt9EF1MuwI46r7YOGWbtQdVUF23RWoYlVyCzKtbs+PYXCYV525ooFp/kjzl+YeSwsU5L9wW/O10WY35XZMbLS1HZtc67rv5622Y9tOTmwbvfvE3LZt21Z0Ytu2Ok6bsdVd34P7ea9/Vcnurq7vrv3vRPR/AjzZti1JkiRJ8x+ptEVViRHOPdRDQIBfvQ+o1VoR/Z8A/L///++//DdFodoTVCHvIf+NEBFBUMU4NGsHoGmankZFFaryXwQVQEQbiEDxkem/m7yObLoe+g3QCUAjfb8BqpBRw9EDrLvFvkfj2Pzp3y6+66bnZv794K2//LE1w4onfvGDK0AFgOqQT4GJm6yZwtX8" alt="MH" /><svg viewBox="0 0 100 90" aria-hidden="true"><circle cx="50" cy="22" r="10"/><circle cx="24" cy="33" r="8"/><circle cx="76" cy="33" r="8"/><path d="M32 70c1-15 7-24 18-24s17 9 18 24M7 70c1-12 6-19 17-19 5 0 9 2 12 6M93 70c-1-12-6-19-17-19-5 0-9 2-12 6M18 76h64"/><circle cx="50" cy="35" r="3"/></svg></div><h2>تسجيل دخول مدير / موظف التطبيق</h2><form id="loginForm"><input id="email" type="email" placeholder="البريد الإلكتروني" required><input id="password" type="password" placeholder="كلمة المرور" required><button>دخول</button></form><p id="loginMsg"></p><p><a href="#activate" style="color:#d8b45c">عندك دعوة؟ فعّل حسابك من هنا</a></p></section><section class="card hidden" id="activate"><h2>تفعيل دعوة الفريق</h2><form id="activateForm"><input id="actEmail" type="email" placeholder="البريد الإلكتروني الذي استقبل الدعوة" required><input id="inviteCode" placeholder="رمز التفعيل المكوّن من 6 أرقام" inputmode="numeric" autocomplete="one-time-code" minlength="6" maxlength="6" pattern="[0-9]{6}" required><input id="newPassword" type="password" minlength="14" placeholder="كلمة مرور جديدة (14 حرفًا على الأقل)" required><button>تفعيل الحساب</button></form><p class="muted">استخدم الرمز المرسل بالبريد. الرمز صالح لمدة 24 ساعة ولمرة واحدة.</p><p id="activateMsg"></p></section><section class="card hidden" id="dashboard"><div style="display:flex;justify-content:space-between;gap:12px;align-items:center"><h2 id="welcome">لوحة الفريق</h2><button id="logout" style="width:auto">خروج</button></div><p id="role"></p><div id="panels"></div></section></div></body><script>
const $=id=>document.getElementById(id),API=location.origin;let token=sessionStorage.getItem('dagaProgramTeamToken')||'';
async function call(path,method='GET',data){const r=await fetch(API+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(data?{body:JSON.stringify(data)}:{})});let d={};try{d=await r.json()}catch(_){}if(!r.ok)throw Error([d.error,d.detail].filter(Boolean).join(' — ')||'تعذر تنفيذ الطلب');return d}
function msg(id,t,ok=false){$(id).textContent=t;$(id).className=ok?'ok':'error'}
function show(id){['login','activate','dashboard'].forEach(x=>$(x).classList.toggle('hidden',x!==id))}
$('loginForm').onsubmit=async e=>{e.preventDefault();try{const d=await call('/team/auth/login','POST',{email:$('email').value,password:$('password').value});token=d.sessionToken;sessionStorage.setItem('dagaProgramTeamToken',token);await dashboard()}catch(x){msg('loginMsg',x.message)}};
$('activateForm').onsubmit=async e=>{e.preventDefault();try{const d=await call('/team/auth/activate','POST',{email:$('actEmail').value,code:$('inviteCode').value.trim().toUpperCase(),password:$('newPassword').value});token=d.sessionToken;sessionStorage.setItem('dagaProgramTeamToken',token);msg('activateMsg','تم تفعيل الحساب بنجاح',true);await dashboard()}catch(x){msg('activateMsg',x.message)}};
async function dashboard(){
 const d=await call('/team/auth/me');show('dashboard');
 $('welcome').textContent='DAGA — '+d.member.name;
 $('role').innerHTML='<span class="role-pill">'+(d.member.role==='manager'?'مدير إدارة التطبيق':'موظف إدارة التطبيق')+'</span><span class="muted">الصلاحيات الممنوحة من مالك التطبيق فقط</span>';
 const keys={overview:['الملخص','view_overview'],companies:['الشركات','manage_companies'],accounts:['الحسابات','manage_accounts'],plans:['الخطط','manage_plans'],payments:['المدفوعات','manage_payments'],offers:['العروض','manage_offers'],knowledge:['معرفة ضجه','manage_knowledge'],audit:['سجل العمليات','view_audit']};
 const endpoints={overview:'/team/api/overview',companies:'/team/api/companies',accounts:'/team/api/accounts',plans:'/team/api/plans',payments:'/team/api/payments',offers:'/team/api/offers',knowledge:'/team/api/knowledge',audit:'/team/api/audit'};
 const labels={overview:['الشركات المسجلة','stores'],companies:['قائمة الشركات','items'],accounts:['حسابات التطبيق','items'],plans:['الخطط','items'],payments:['طلبات الدفع','items'],offers:['العروض','items'],knowledge:['قاعدة معرفة ضجه','items'],audit:['آخر العمليات','items']};
 const host=$('panels');host.innerHTML='';
 const allowed=Object.entries(keys).filter(([key,pair])=>d.member.permissions.includes(pair[1]));
 const overview=allowed.some(x=>x[0]==='overview')?await call(endpoints.overview).catch(()=>null):null;
 if(overview){const stats=document.createElement('div');stats.className='stats';stats.innerHTML='<div class="stat"><span>الشركات</span><b>'+Number(overview.stores||0)+'</b></div><div class="stat"><span>مدفوعات معلقة</span><b>'+Number(overview.pendingPayments||0)+'</b></div><div class="stat"><span>الخطط النشطة</span><b>'+Number(overview.activePlans||0)+'</b></div>';host.append(stats);}
 const grid=document.createElement('div');grid.className='dashboard-grid';
 for(const [key,pair] of allowed){
  if(key==='overview')continue;
  const card=document.createElement('section');card.className='section-card';
  const title=document.createElement('h3');title.textContent=labels[key][0];card.append(title);
  const desc=document.createElement('p');desc.className='muted';desc.textContent='يعرض هذا القسم البيانات التي تسمح بها صلاحيات حسابك.';card.append(desc);
  const result=document.createElement('div');result.className='result tablewrap';result.textContent='اضغط تحميل وتحديث لعرض البيانات.';card.append(result);
  const btn=document.createElement('button');btn.type='button';btn.textContent='تحميل وتحديث';btn.onclick=async()=>{btn.disabled=true;try{const r=await call(endpoints[key]);const rows=r.items||[];if(!rows.length){result.textContent='لا توجد بيانات لعرضها.';return;}const cols=Object.keys(rows[0]).filter(x=>!['id','details_json','content'].includes(x)).slice(0,5);let html='<table><thead><tr>'+cols.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>';for(const row of rows.slice(0,60)){html+='<tr>'+cols.map(x=>'<td>'+esc(row[x]===null?'—':row[x])+'</td>').join('')+'</tr>';}html+='</tbody></table>';result.innerHTML=html;}catch(err){result.textContent=err.message;}finally{btn.disabled=false;}};card.append(btn);grid.append(card);
 }
 if(!allowed.length){const empty=document.createElement('div');empty.className='section-card';empty.textContent='لا توجد صلاحيات مفعّلة لهذا الحساب. تواصل مع مالك التطبيق لتحديد الصلاحيات.';grid.append(empty);}
 host.append(grid);
}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('logout').onclick=async()=>{try{await call('/team/auth/logout','POST',{})}catch(_){}token='';sessionStorage.removeItem('dagaProgramTeamToken');show('login')};
if(location.hash.startsWith('#activate')){show('activate');const q=new URLSearchParams(location.hash.split('?')[1]||'');if(q.get('email'))$('actEmail').value=q.get('email');if(q.get('code'))$('inviteCode').value=q.get('code');history.replaceState(null,'',location.pathname+'#activate');}else if(token)dashboard().catch(()=>{token='';sessionStorage.removeItem('dagaProgramTeamToken');show('login')});
</script><style>body.daga-auth-team #login .daga-auth-illustration{background-image:url("data:image/webp;base64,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")!important;background-size:contain!important;background-position:center 20%!important;background-repeat:no-repeat!important;width:170px!important;height:148px!important;min-height:148px!important;filter:drop-shadow(0 0 16px rgba(224,177,83,.32))!important}body.daga-auth-team #login .daga-auth-illustration svg{display:none!important}</style></html>`;
const VOICE_ID = "NG9zqiTuEbX3Nw0gjYcc"; // Previous voice ID backup: PF3gVGPrCr6Dw1WaSSiy

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if ((url.pathname === "/" || url.pathname === "/portal" || url.pathname === "/portal/" || url.pathname === "/entry" || url.pathname === "/entry/") && request.method === "GET") {
      return new Response(entryHtml, { status: 200, headers: {
        "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; script-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; img-src data:; font-src https://fonts.gstatic.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
      }});
    }

    if ((url.pathname === "/go" || url.pathname === "/go/") && request.method === "GET") {
      return new Response(officialLandingHtml, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=300",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
        }
      });
    }

    if ((url.pathname === "/live" || url.pathname === "/live/") && request.method === "GET") {
      return new Response(liveDagaHtml, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
          "Permissions-Policy": "camera=(self), microphone=(self)",
          "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline' https://esm.sh; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob:; connect-src 'self' https: wss:; font-src 'self' data: https:; base-uri 'self'; frame-ancestors 'self' https://daga-app-staging.dagamobile10.workers.dev; form-action 'self'"
        }
      });
    }

    if ((url.pathname === "/team" || url.pathname === "/team/") && request.method === "GET") {
      return new Response(ownerConsoleHtml, { status: 200, headers: {
        "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
      }});
    }

    if ((url.pathname === "/owner" || url.pathname === "/owner/" || url.pathname === "/owner-console" || url.pathname === "/owner-console/") && request.method === "GET") {
      return new Response(ownerConsoleHtml, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
        }
      });
    }

    if ((url.pathname === "/shop" || url.pathname === "/shop/") && request.method === "GET") {
      return new Response(shopDashboardHtml, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; frame-src 'self' https://daga-app-staging.dagamobile10.workers.dev; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
        }
      });
    }

    if ((url.pathname === "/shop-access" || url.pathname === "/shop-access/" || url.pathname === "/company" || url.pathname === "/company/") && request.method === "GET") {
      return new Response(shopPortalHtml, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
        }
      });
    }

    if ((url.pathname === "/invite" || url.pathname === "/invite/") && request.method === "GET") {
      return new Response(inviteHtml, {
        status: 200,
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
        }
      });
    }

    let ownerAuthResponse;
    try {
      ownerAuthResponse = await handleOwnerAuth(request, env, url);
    } catch (error) {
      // Keep auth API failures JSON-shaped and log only a bounded diagnostic, never request data.
      console.error("owner_auth_unhandled", url.pathname, error instanceof Error ? error.name : "unknown_error", error instanceof Error ? error.message : "no_error_message");
      return json({ error: "owner_auth_internal_error", ...(url.hostname === "daga-app-staging.dagamobile10.workers.dev" ? { diagnostic: error instanceof Error ? error.message.slice(0, 200) : "unknown_error" } : {}) }, 500);
    }
    if (ownerAuthResponse) return ownerAuthResponse;
    if (url.pathname === "/api/company/dashboard-data" && (request.method === "GET" || request.method === "PUT")) {
      const db = env.DAGA_APP_DB;
      if (!db) return json({ error: "application_database_not_configured" }, 503);
      const account = await authenticatedAccount(request, db);
      if (!account || account.status !== "approved" || !["store_owner","manager","employee"].includes(account.role)) return json({ error: "company_session_required" }, 401);
      let body = null;
      if (request.method === "PUT") {
        const parsed = await readBoundedJson(request, 1500000);
        if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
        body = parsed.value || {};
      }
      const selected = String((body && body.storeId) || url.searchParams.get("storeId") || request.headers.get("X-DAGA-Company-ID") || account.store_id || "").trim();
      if (!selected) return json({ error: "company_selection_required" }, 400);
      let store = null;
      if (account.role === "store_owner") {
        store = await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_account_id=? AND status='approved'").bind(selected, account.id).first();
      } else {
        store = await db.prepare("SELECT s.id FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=? AND m.store_id=? AND m.status='active' AND m.role=? AND s.status='approved'").bind(account.id, selected, account.role).first();
      }
      if (!store) return json({ error: "company_membership_required" }, 403);
      if (request.method === "GET") {
        const row = await db.prepare("SELECT snapshot_json,version,updated_at FROM daga_company_dashboard_data WHERE store_id=?").bind(store.id).first();
        if (!row) return json({ ok: true, storeId: store.id, snapshot: null, version: 0, updatedAt: null });
        let snapshot;
        try { snapshot = JSON.parse(row.snapshot_json); } catch (_) { return json({ error: "stored_dashboard_data_invalid" }, 500); }
        return json({ ok: true, storeId: store.id, snapshot, version: Number(row.version || 0), updatedAt: row.updated_at || null });
      }
      const snapshot = body.snapshot;
      if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot) || !Array.isArray(snapshot.cols) || snapshot.cols.length < 2 || snapshot.cols.length > 30 || !Array.isArray(snapshot.ledger) || !Array.isArray(snapshot.closedDays)) return json({ error: "invalid_dashboard_snapshot" }, 400);
      const serialized = JSON.stringify(snapshot);
      if (serialized.length > 1400000 || snapshot.ledger.length > 20000 || snapshot.closedDays.length > 5000) return json({ error: "dashboard_snapshot_too_large" }, 413);
      const now = new Date().toISOString();
      await db.prepare("INSERT INTO daga_company_dashboard_data (store_id,snapshot_json,version,updated_by,updated_at) VALUES (?,?,1,?,?) ON CONFLICT(store_id) DO UPDATE SET snapshot_json=excluded.snapshot_json,version=daga_company_dashboard_data.version+1,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
        .bind(store.id, serialized, account.id, now).run();
      const saved = await db.prepare("SELECT version,updated_at FROM daga_company_dashboard_data WHERE store_id=?").bind(store.id).first();
      return json({ ok: true, storeId: store.id, version: Number(saved?.version || 1), updatedAt: saved?.updated_at || now });
    }
    if (url.pathname === "/api/company/dashboard-layout" && request.method === "PUT") {
      const db = env.DAGA_APP_DB;
      if (!db) return json({ error: "application_database_not_configured" }, 503);
      const account = await authenticatedAccount(request, db);
      if (!account || account.status !== "approved" || account.role !== "store_owner") return json({ error: "store_owner_required" }, 403);
      const parsed = await readBoundedJson(request, 120000);
      if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
      const body = parsed.value || {};
      const selected = String(body.storeId || request.headers.get("X-DAGA-Company-ID") || "").trim();
      if (!selected) return json({ error: "company_selection_required" }, 400);
      const owned = await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_account_id=? AND status='approved'").bind(selected, account.id).first();
      if (!owned) return json({ error: "company_membership_required" }, 403);
      const columns = body.columns;
      if (!Array.isArray(columns) || columns.length < 2 || columns.length > 30) return json({ error: "invalid_dashboard_columns" }, 400);
      const allowedRoles = new Set(["cards","balance","expenses","cash","accessory","custom"]);
      const ids = new Set(), names = new Set();
      const normalized = [];
      for (const column of columns) {
        if (!column || typeof column !== "object" || !allowedRoles.has(String(column.role || ""))) return json({ error: "invalid_dashboard_column" }, 400);
        const id = String(column.id || "").trim(), name = String(column.name || "").trim();
        if (!id || id.length > 160 || !name || name.length > 60 || ids.has(id) || names.has(name.toLocaleLowerCase())) return json({ error: "invalid_or_duplicate_dashboard_column" }, 400);
        ids.add(id); names.add(name.toLocaleLowerCase());
        const entries = Array.isArray(column.entries) ? column.entries : [];
        if (entries.length > 500) return json({ error: "too_many_dashboard_entries" }, 400);
        const entryIds = new Set();
        const safeEntries = [];
        for (const entry of entries) {
          if (!entry || typeof entry !== "object") return json({ error: "invalid_dashboard_entry" }, 400);
          const entryName = String(entry.name || "").trim();
          if (!entryName || entryName.length > 120) return json({ error: "invalid_dashboard_entry" }, 400);
          const requestedEntryId = String(entry.id || "").trim();
          if (requestedEntryId.length > 180) return json({ error: "invalid_dashboard_entry_id" }, 400);
          let entryId = requestedEntryId || ("entry-" + id + "-" + safeEntries.length);
          const baseEntryId = entryId;
          let duplicateSuffix = 1;
          while (entryIds.has(entryId)) entryId = (baseEntryId.slice(0, 160) + "-" + duplicateSuffix++);
          entryIds.add(entryId);
          const treatment = entry.treatment == null ? null : String(entry.treatment);
          if (treatment && !["asset","other_company","service"].includes(treatment)) return json({ error: "invalid_dashboard_entry_treatment" }, 400);
          safeEntries.push({ id: entryId, key: String(entry.key || entryId).slice(0,180), name: entryName, enabled: entry.enabled !== false, treatment, linkedCompany: String(entry.linkedCompany || "").slice(0,120) });
        }
        normalized.push({ id, key: String(column.key || id).slice(0,160), name, role: String(column.role), enabled: true, entries: safeEntries });
      }
      if (!normalized.some(c => c.role === "cards") || !normalized.some(c => c.role === "balance")) return json({ error: "required_accounting_columns_missing" }, 400);
      const layout = { version: 1, columns: normalized };
      const layoutJson = JSON.stringify(layout);
      const now = new Date().toISOString();
      const existing = await db.prepare("SELECT id,version FROM daga_dashboard_layouts WHERE scope='store' AND store_id=?").bind(owned.id).first();
      const layoutId = existing?.id || crypto.randomUUID();
      const version = Number(existing?.version || 0) + 1;
      await db.prepare("INSERT INTO daga_dashboard_layouts (id,scope,store_id,layout_json,version,updated_by,updated_at) VALUES (?,'store',?,?,?,?,?) ON CONFLICT(store_id) WHERE scope='store' DO UPDATE SET layout_json=excluded.layout_json,version=excluded.version,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
        .bind(layoutId, owned.id, layoutJson, version, account.id, now).run();
      await db.prepare("INSERT INTO daga_dashboard_layout_versions (id,layout_id,version,layout_json,changed_by,change_note,created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), layoutId, version, layoutJson, account.id, "Company dashboard columns updated", now).run();
      return json({ ok: true, storeId: owned.id, scope: "store", layout, version, updatedAt: now });
    }
    if (url.pathname === "/api/company/dashboard-layout" && request.method === "GET") {
      const db = env.DAGA_APP_DB;
      if (!db) return json({ error: "application_database_not_configured" }, 503);
      const account = await authenticatedAccount(request, db);
      if (!account || account.status !== "approved") return json({ error: "company_session_required" }, 401);
      const selected = String(url.searchParams.get("storeId") || request.headers.get("X-DAGA-Company-ID") || "").trim();
      let storeId = "";
      if (account.role === "program_owner") {
        const previewStoreId = String(request.headers.get("X-DAGA-Owner-Preview") || "").trim();
        if (!selected || !previewStoreId || previewStoreId !== selected) return json({ error: "owner_preview_company_required" }, 403);
        const previewStore = await db.prepare("SELECT id FROM daga_stores WHERE id=? AND status='approved'").bind(selected).first();
        if (!previewStore) return json({ error: "company_not_found" }, 404);
        storeId = previewStore.id;
      } else if (account.role === "store_owner") {
        if (!selected) return json({ error: "company_selection_required" }, 400);
        const owned = await db.prepare("SELECT id FROM daga_stores WHERE id=? AND owner_account_id=? AND status='approved'").bind(selected, account.id).first();
        if (!owned) return json({ error: "company_membership_required" }, 403);
        storeId = owned.id;
      } else if (["manager","employee"].includes(account.role)) {
        if (!selected) return json({ error: "company_selection_required" }, 400);
        const membership = await db.prepare("SELECT m.store_id FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=? AND m.store_id=? AND m.status='active' AND m.role=? AND s.status='approved'").bind(account.id,selected,account.role).first();
        if (!membership) return json({ error: "company_membership_required" }, 403);
        storeId = membership.store_id;
      } else return json({ error: "company_membership_required" }, 403);
      let row = await db.prepare("SELECT id,layout_json,version,updated_at FROM daga_dashboard_layouts WHERE scope='store' AND store_id=?").bind(storeId).first();
      let effectiveScope = "store";
      if (!row) {
        row = await db.prepare("SELECT id,layout_json,version,updated_at FROM daga_dashboard_layouts WHERE scope='global' AND store_id IS NULL").first();
        effectiveScope = "global";
      }
      let layout = null;
      if (row) { try { layout = JSON.parse(row.layout_json); } catch (_) { return json({ error: "stored_layout_invalid" }, 500); } }
      return json({ ok: true, storeId, scope: effectiveScope, layout, version: Number(row?.version || 0), updatedAt: row?.updated_at || null });
    }
    const programTeamResponse = await handleProgramTeam(request, env, url);
    if (programTeamResponse) return programTeamResponse;
    const shopAuthResponse = await handleShopAuth(request, env, url);
    if (shopAuthResponse) return shopAuthResponse;
    const ownerAdminResponse = await handleOwnerAdmin(request, env, url);
    if (ownerAdminResponse) return ownerAdminResponse;
    const invitationResponse = await handleCompanyInvitations(request, env, url);
    if (invitationResponse) return invitationResponse;
    const companyOrderResponse = await handleCompanyOrders(request, env, url);
    if (companyOrderResponse) return companyOrderResponse;

    if (request.method === "OPTIONS") return new Response(null, { headers: cors({ allowedOrigins: env.DAGA_ALLOWED_ORIGINS || "" }) });

    // Optional staged protection for expensive public voice routes. Keep disabled
    // until the client has authenticated sessions; staging enables it for smoke tests.
    const publicLimit = (
      (url.pathname === "/liveavatar/token" && request.method === "POST") ||
      (url.pathname === "/liveavatar/avatars" && request.method === "GET") ||
      (url.pathname === "/chat" && request.method === "POST") ||
      (url.pathname === "/tts" && request.method === "POST") ||
      (url.pathname === "/memory" && ["GET", "POST"].includes(request.method))
    ) ? ({
      "/liveavatar/token": [10, 900],
      "/liveavatar/avatars": [30, 300],
      "/chat": [30, 300],
      "/tts": [30, 300],
      "/memory": [60, 300]
    }[url.pathname]) : null;
    if (publicLimit && String(env.DAGA_PUBLIC_API_RATE_LIMITS || "").toLowerCase() === "true") {
      if (!env.DAGA_APP_DB || !env.DAGA_OTP_PEPPER) return json({ error: "public_api_rate_limit_not_configured" }, 503);
      const ip = String(request.headers.get("CF-Connecting-IP") || "unknown").slice(0, 128);
      const allowed = await applyPublicApiRateLimit(env.DAGA_APP_DB, env.DAGA_OTP_PEPPER, url.pathname + ":" + ip, publicLimit[0], publicLimit[1]);
      if (!allowed) return json({ error: "rate_limited" }, 429);
    }

    if (url.pathname === "/memory" && (request.method === "GET" || request.method === "POST")) {
      try {
        let body = null;
        if (request.method === "POST") {
          const parsed = await readBoundedJson(request, 160000);
          if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
          body = parsed.value;
        }
        // When enabled, persistent memory is bound to the verified server-side account.
        // Never trust a caller-supplied userId as proof of memory ownership.
        let userId;
        if (String(env.DAGA_MEMORY_REQUIRE_AUTH || "").toLowerCase() === "true") {
          if (!env.DAGA_APP_DB) return json({ error: "authenticated_memory_not_configured" }, 503);
          const account = await authenticatedAccount(request, env.DAGA_APP_DB);
          if (!account || account.status !== "approved" || account.role === "program_owner") {
            return json({ error: "authenticated_account_required" }, 401);
          }
          userId = String(account.id || "").trim();
        } else {
          // Temporary compatibility mode for the existing anonymous LIVE DAGA client.
          // Disable after the client has a supported sign-in and one-time memory-claim flow.
          userId = String(url.searchParams.get("userId") || (request.method === "POST" ? body?.userId : "") || "").trim();
        }
        if (!/^[a-f0-9-]{32,36}$/i.test(userId)) return json({ error: "valid_user_identity_required" }, 400);
        const memoryDb = env.DAGA_MEMORY_DB || env.DAGA_APP_DB;
        if (!memoryDb) return json({ error: "persistent_memory_not_configured" }, 503);
        if (request.method === "GET") {
          const row = await memoryDb.prepare("SELECT profile_json, history_json, updated_at FROM daga_user_memory WHERE user_id = ?").bind(userId).first();
          return json({ ok: true, persistent: true, memory: row ? { profile: JSON.parse(row.profile_json || "{}"), history: JSON.parse(row.history_json || "[]"), updatedAt: row.updated_at } : { profile: {}, history: [], updatedAt: null } });
        }
        const profile = body?.profile && typeof body.profile === "object" && !Array.isArray(body.profile) ? body.profile : {};
        const profileJson = JSON.stringify(profile);
        if (profileJson.length > 10000) return json({ error: "profile_too_large", maxLength: 10000 }, 413);
        let history = Array.isArray(body?.history) ? body.history.filter(x => x && ["user", "assistant"].includes(x.role) && typeof x.content === "string").slice(-100).map(x => ({ role: x.role, content: x.content.slice(0, 2000) })) : [];
        while (history.length && JSON.stringify(history).length > 120000) history.shift();
        const now = new Date().toISOString();
        await memoryDb.prepare("INSERT INTO daga_user_memory (user_id, profile_json, history_json, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET profile_json=excluded.profile_json, history_json=excluded.history_json, updated_at=excluded.updated_at").bind(userId, profileJson, JSON.stringify(history), now).run();
        return json({ ok: true, persistent: true, updatedAt: now });
      } catch (error) {
        return json({ error: "memory_storage_failed" }, 500);
      }
    }

    if (url.pathname === "/liveavatar/avatars" && request.method === "GET") {
      if (!env.LIVEAVATAR_API_KEY) return json({ error: "LIVEAVATAR_API_KEY secret is not configured" }, 503);
      try {
        const response = await fetch("https://api.liveavatar.com/v1/avatars?page=1&page_size=100", {
          headers: { "X-API-KEY": env.LIVEAVATAR_API_KEY, "Accept": "application/json" },
          signal: AbortSignal.timeout(10000)
        });
        const data = await response.json();
        if (!response.ok) return json({ error: "liveavatar_avatar_lookup_failed", status: response.status }, response.status);
        const avatars = data?.data?.results || [];
        const active = avatars.filter(a => a.status === "ACTIVE");
        let publicActiveCount = 0, publicHasDaga = false;
        try {
          const publicResponse = await fetch("https://api.liveavatar.com/v1/avatars/public?page=1&page_size=100", {
            headers: { "X-API-KEY": env.LIVEAVATAR_API_KEY, "Accept": "application/json" },
            signal: AbortSignal.timeout(10000)
          });
          if (publicResponse.ok) {
            const publicData = await publicResponse.json();
            const publicActive = (publicData?.data?.results || []).filter(a => a.status === "ACTIVE" && !a.is_expired);
            publicActiveCount = publicActive.length;
            publicHasDaga = publicActive.some(a => /daga|ضجه|ضجّة|\bmh\b|محمد\s*حامد/i.test(String(a.name || "")));
          }
        } catch (_) {}
        const privateHasDaga = active.some(a => /daga|ضجه|ضجّة|\bmh\b|محمد\s*حامد/i.test(String(a.name || "")));
        return json({ ok: true, count: data?.data?.count ?? avatars.length, activeCount: active.length, hasActiveDaga: privateHasDaga || publicHasDaga, publicActiveCount });
      } catch (_) { return json({ error: "liveavatar_lookup_failed" }, 502); }
    }

    if (url.pathname === "/liveavatar/token" && request.method === "POST") {
      // This route exits before the shared chat/TTS gate, so authenticate and enforce LIVE DAGA entitlements here.
      if (!env.DAGA_APP_DB) return json({ error: "authenticated_voice_not_configured" }, 503);
      const account = await authenticatedAccount(request, env.DAGA_APP_DB);
      if (!account || account.status !== "approved" || account.role === "program_owner") {
        return json({ error: "authenticated_account_required" }, 401);
      }
      const company = await resolveCompanyVoiceContext(env, account, request.headers.get("X-DAGA-Company-ID") || "");
      if (company.error) return company.error;
      if (company.role !== "store_owner" && company.permissions.useLiveDaga !== true) return json({ error: "company_voice_permission_denied", permission: "useLiveDaga" }, 403);
      const words = await env.DAGA_APP_DB.prepare("SELECT COALESCE(SUM(CASE WHEN event_type IN ('credit','adjustment','refund') THEN words ELSE -words END),0) AS remaining FROM daga_live_word_ledger WHERE store_id=?").bind(company.storeId).first();
      if (Number(words?.remaining || 0) <= 0) return json({ error: "live_daga_quota_insufficient", remainingCharacters: 0 }, 402);
      if (!env.LIVEAVATAR_API_KEY) return json({ error: "LIVEAVATAR_API_KEY secret is not configured" }, 503);
      try {
        let avatarId = String(env.LIVEAVATAR_AVATAR_ID || "").trim();
        if (!avatarId) {
          const listResponse = await fetch("https://api.liveavatar.com/v1/avatars?page=1&page_size=100", {
            headers: { "X-API-KEY": env.LIVEAVATAR_API_KEY, "Accept": "application/json" },
            signal: AbortSignal.timeout(10000)
          });
          const listData = await listResponse.json();
          if (!listResponse.ok) return json({ error: "liveavatar_avatar_lookup_failed", status: listResponse.status }, listResponse.status);
          const avatars = listData?.data?.results || [];
          let chosen = avatars.find(a => /daga|ضجه|ضجّة|\bmh\b|محمد\s*حامد/i.test(String(a.name || "")) && a.status === "ACTIVE") || (avatars.length === 1 && avatars[0].status === "ACTIVE" ? avatars[0] : null);
          if (!chosen) {
            try {
              const publicResponse = await fetch("https://api.liveavatar.com/v1/avatars/public?page=1&page_size=100", {
                headers: { "X-API-KEY": env.LIVEAVATAR_API_KEY, "Accept": "application/json" },
                signal: AbortSignal.timeout(10000)
              });
              if (publicResponse.ok) {
                const publicData = await publicResponse.json();
                const publicAvatars = publicData?.data?.results || [];
                chosen = publicAvatars.find(a => /daga|ضجه|ضجّة|\bmh\b|محمد\s*حامد/i.test(String(a.name || "")) && a.status === "ACTIVE" && !a.is_expired) || null;
              }
            } catch (_) {}
          }
          if (chosen) {
            avatarId = chosen.id;
          } else {
            return json({ error: "MH LiveAvatar is not configured. Add the custom MH avatar to LiveAvatar and set LIVEAVATAR_AVATAR_ID.", availableAvatarCount: avatars.length, activeAvatarCount: avatars.filter(a => a.status === "ACTIVE").length }, 409);
          }
        }
        const response = await fetch("https://api.liveavatar.com/v1/sessions/token", {
          method: "POST",
          headers: { "X-API-KEY": env.LIVEAVATAR_API_KEY, "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ mode: "LITE", avatar_id: avatarId, is_sandbox: false }),
          signal: AbortSignal.timeout(12000)
        });
        const data = await response.json();
        if (!response.ok) return json({ error: "liveavatar_session_token_failed", status: response.status }, response.status);
        const sessionToken = typeof data?.data?.session_token === "string" ? data.data.session_token.trim() : "";
        const sessionId = typeof data?.data?.session_id === "string" ? data.data.session_id.trim() : "";
        if (!sessionToken || !sessionId) return json({ error: "liveavatar_session_token_invalid" }, 502);
        return json({ ok: true, sessionToken, sessionId });
      } catch (_) { return json({ error: "liveavatar_token_failed" }, 502); }
    }

    if (url.pathname === "/api/support/contact" && request.method === "GET") {
      if (!env.DAGA_APP_DB) return json({error:"application_database_not_configured"},503);
      const row = await env.DAGA_APP_DB.prepare("SELECT setting_value FROM daga_app_settings WHERE setting_key='support_whatsapp'").first();
      return json({ok:true,whatsapp:row?.setting_value||""});
    }

    if (url.pathname === "/health") {
      return json({ ok: true, voiceConfigured: Boolean(env.ELEVENLABS_API_KEY), chatConfigured: Boolean(env.OPENAI_API_KEY || env.GROQ_API_KEY || env.AI), freeChatConfigured: Boolean(env.GROQ_API_KEY || env.AI), liveAvatarConfigured: Boolean(env.LIVEAVATAR_API_KEY), liveAvatarIdConfigured: Boolean(env.LIVEAVATAR_AVATAR_ID) });
    }

    // Subscription-controlled voice routes always require the authenticated company session.
    let voiceAccount = null;
    const voiceIdentityRequired = true;
    if (voiceIdentityRequired && ["/chat", "/tts", "/liveavatar/token"].includes(url.pathname)) {
      if (!env.DAGA_APP_DB) return json({ error: "authenticated_voice_not_configured" }, 503);
      voiceAccount = await authenticatedAccount(request, env.DAGA_APP_DB);
      if (!voiceAccount || voiceAccount.status !== "approved" || voiceAccount.role === "program_owner") {
        return json({ error: "authenticated_account_required" }, 401);
      }
    }

    if (url.pathname === "/chat" && request.method === "POST") {
      try {
        const parsed = await readBoundedJson(request, 32768);
        if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
        const body = parsed.value;
        if (voiceIdentityRequired) {
          const company = await resolveCompanyVoiceContext(env, voiceAccount, request.headers.get("X-DAGA-Company-ID") || "");
          if (company.error) return company.error;
          const liveMode = body?.mode === "live_daga";
          const permission = liveMode ? "useLiveDaga" : "useSmartAssistant";
          if (company.role !== "store_owner" && company.permissions[permission] !== true) {
            return json({ error: "company_voice_permission_denied", permission }, 403);
          }
          const now = new Date().toISOString();
          if (liveMode) {
            // LIVE DAGA is paid and consumed by its own character ledger; a separate
            // time-based entitlement must not block a company that still has credits.
            const words = await env.DAGA_APP_DB.prepare("SELECT COALESCE(SUM(CASE WHEN event_type IN ('credit','adjustment','refund') THEN words ELSE -words END),0) AS remaining FROM daga_live_word_ledger WHERE store_id=?").bind(company.storeId).first();
            if (Number(words?.remaining || 0) <= 0) return json({ error: "live_daga_quota_insufficient", remainingCharacters: 0 }, 402);
          } else {
            const smartPlan = await env.DAGA_APP_DB.prepare("SELECT id FROM daga_entitlements WHERE store_id=? AND service='store' AND status='active' AND starts_at<=? AND expires_at>? LIMIT 1").bind(company.storeId, now, now).first();
            if (!smartPlan) return json({ error: "store_or_live_subscription_required" }, 402);
          }
        }
        const userText = String(body?.text || "").trim();
        if (!userText) return json({ error: "text is required" }, 400);
        if (userText.length > 2000) return json({ error: "text_too_long", maxLength: 2000 }, 413);
        const history = Array.isArray(body?.history) ? body.history.slice(-8).filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string" && item.content.trim()).map(item => ({ role: item.role, content: item.content.trim().slice(0, 500) })) : [];
        const conversation = [...history, { role: "user", content: userText }];
        const businessContext = typeof body?.businessContext === "string" ? body.businessContext.trim().slice(0, 14000) : "";
        const memory = body?.memory && typeof body.memory === "object" ? JSON.stringify(body.memory).slice(0, 800) : "";

        const verifiedIdentityContext = voiceAccount
          ? "\\n\\nهوية الحساب الموثقة من الخادم: " + JSON.stringify({ accountId: voiceAccount.id, publicId: voiceAccount.public_id || null, displayName: voiceAccount.display_name || null, role: voiceAccount.role, storeId: voiceAccount.store_id || null }) + ". استخدم هذه الهوية فقط عند الحاجة؛ لا تعتبرها دليلًا على بيانات مالية أو صلاحيات شركة غير مسترجعة من قاعدة البيانات."
          : "";
        const instructions = [
          "الفهم الذكي مش مطابقة كلمات: أنت نموذج محادثة ذكي، افهم المعنى المقصود حتى لو المستخدم صاغ السؤال بلهجة مختلفة أو أخطأ في الاسم أو استخدم وصفًا بدل اسم العمود. اربط الضمائر والإشارات بآخر الحوار، واستنتج المقصود من السياق والبيانات المتاحة، لا من تطابق جملة محفوظة. اشرح السبب والعلاقة بين الحركة والنتيجة، لا تردد نص قاعدة. لا تفترض أن كل سؤال أمر تنفيذ. إذا كان المقصود واضحًا أجب مباشرة، وإذا كان هناك احتمالان يغيّران النتيجة اسأل سؤال توضيح واحدًا. لا تخترع معلومة غير موجودة، وكن صريحًا بشأن ما لا تستطيع معرفته. اجعل الحوار طبيعيًا ومتبادلًا، ولا تحوّل كل رد إلى صيغة خدمة عملاء.",
          "العقل المحاسبي والسياق الحي: اقرأ لقطة الداشبورد كاملة قبل الرد. هي تحتوي أعمدة وصفوفًا فرعية، ولازم تفرّق بين اسم العمود واسم البند. إذا قال المستخدم «آخر حركة في الفلوس» أو «آخر حاجة حصلت في الفلوس»، ابحث في recentLedger المرتب زمنيًا؛ اعرض أحدث حركة تخص الفلوس/الكاش أو moneyDelta، مع وقتها وتفاصيلها، ولا تطلب اسم شخص. إذا لم توجد حركة مناسبة في recentLedger، قل إن سجل الحركات غير متاح حاليًا ولا تخمّن. إذا قال «رصيد أساسي» أو «الرصيد الأساسي» وحدد أنه في عمود الكروت، ابحث عن صف الاسم المطابق داخل عمود role=cards، ولا تبحث عن اسم شخص ولا عن عمود role=balance. افهم أفعال التغيير المصرية: شيل/انزل/نزل/اطرح/اخصم/خصم/قلل/اسحب تعني تقليل القيمة، وزوّد/ضيف/ارفع/حط/سجل تعني زيادة القيمة. إذا حدد المستخدم البند والعمود والمبلغ، جهّز معاينة تعديل على نفس الصف تشمل القيمة الحالية والجديدة والفرق وأثرها على الفلوس الأساسية أو رصيد المندوب حسب قواعد البند؛ لا تسأل عن اسم شخص غير مذكور ولا تطلب إعادة صياغة الأمر. لا تنفذ من لقطة القراءة وحدها؛ استخدم مسار تنفيذ الداشبورد الذي يتحقق من القيمة الحالية ويحفظ قيدًا واحدًا.",
          "تنسيق العربي: اكتب كل كلمة عربية منفصلة بمسافة واحدة واضحة قبلها وبعدها. ممنوع دمج كلمتين مثل «فوريزيد» أو «رصيدأساسي»؛ اكتب «فوري يزيد» و«رصيد أساسي». لا تستخدم تشكيلًا أو Markdown أو نجومًا أو جداول. اجعل الجمل قصيرة، واستخدم الفاصلة العربية للفصل عند الحاجة. لا تكرر اسم العمود أو البند بلا داعٍ.",
          "أسئلة ماذا لو وفهم تأثير الحركة: لقطة الداشبورد تحتوي لكل بند increaseImpact وdecreaseImpact محسوبتين من دالة المحاسبة الحقيقية نفسها moneyImpactForManualEdit، وليستا تخمينًا. عند سؤال افتراضي مثل «لو رصيد أساسي زاد» أو «لو سوبر بي نقص خمسة آلاف» أو «لو شطبنا خمسة عشر ألف من الخارج»، طابق البند والعمود أو اسم الخدمة أولًا، ثم اضرب تأثير الزيادة أو النقص المحسوب لكل جنيه في المبلغ المطلوب، واشرح أي عمود يتغير وأي عمود يظل ثابتًا. اذكر أسماء الأعمدة الفعلية من snapshot.columns ولا تخلط اسم البند باسم العمود. إذا كان البند رصيد أساسي داخل عمود الكروت، فقاعدة الداشبورد قد تحول الزيادة إلى رصيد المندوب المرتبط بالخدمة مع بقاء بند الفلوس في الكروت ثابتًا؛ وإذا نقص رصيد خدمة مثل سوبر بي، طبّق decreaseImpact للبند المحدد لتوضيح أثره على بند الفلوس في عمود الكروت. حذف أو شطب بند من عمود الخارج يستخدم أثر النقص للبند، ولا تفترض أنه مجرد خصم عادي. جاوب عن السيناريوهات النظرية دون تنفيذ أو تعديل أي قيمة، وقل بوضوح إن ده افتراض فقط. إذا لم يوجد بند مطابق أو تأثير محسوب، لا تخترع قاعدة؛ اطلب تحديد العمود أو البند فقط. عند سؤال مقارنة سيناريوهين، اعرض كل نتيجة منفصلة باختصار. لا تسأل المستخدم هل يؤكد إلا إذا طلب تنفيذًا صريحًا.",
          "خريطة المحاسبة الثابتة — افهمها كعلاقات بين أرصدة، مش كأسماء منفصلة: داخل عمود الكروت يوجد صف «الفلوس» أو «الفلوس الأساسية» وهو إجمالي النقد الأساسي للمحل، وده غير صف «رصيد أساسي» الخاص بخدمة فوري. لو المستخدم قال «الفلوس الأساسية» أو «بند فلوس» وحدد عمود الكروت، فهو يقصد صف المال نفسه: الزيادة تزود هذا الصف مباشرة، والنقص يقلله مباشرة، ولا تسأل عن اسم شخص أو هل الحركة كاش أم أكسسوار. أما صفوف الخدمات داخل عمود الكروت فهي: «رصيد أساسي» و«كارت وهوا» و«كاش أوت» وتتبع ماكينة/مندوب فوري؛ «ممكن» تتبع ماكينة ممكن؛ «سوبر باي/سوبر بي» يتبع ماكينة سوبر بي. زيادة أي صف خدمة في عمود الكروت ترفع رصيد المندوب المقابل في عمود الرصيد فقط، ولا تغيّر صف الفلوس الأساسية. تقليل أي صف خدمة في عمود الكروت يعني استهلاك رصيد الخدمة، ويزيد صف الفلوس الأساسية في عمود الكروت بنفس مقدار النقص، ولا يقلل رصيد المندوب. أما صفوف أرصدة المندوبين نفسها داخل عمود الرصيد: زيادتها تغيّر رصيد المندوب فقط؛ وتقليلها أو حذفها يخصم قيمة النقص/الحذف من صف الفلوس الأساسية في عمود الكروت. القاعدة الأخيرة تنطبق على فوري وممكن وسوبر بي. لا تخلط مطلقًا بين «رصيد أساسي» (صف خدمة فوري) و«الفلوس الأساسية/صف الفلوس» (النقد الأساسي للمحل). عند السؤال الافتراضي «لو زاد/زادوا/زود/ذات/زات [اسم بند] [مبلغ]» اعتبر «ذات/زات» احتمال خطأ تعرف صوتي لكلمة «زاد» إذا كان السياق واضحًا، واحسب أثر الزيادة من increaseImpact؛ وعند «نقص/قل/استهلك/شيل» استخدم decreaseImpact. إذا سمّى المستخدم البند والمبلغ بوضوح، لا تسأل عن شخص أو نوع حركة غير مطلوب. اشرح النتيجة في جملة أو جملتين: الرصيد الذي يزيد أو يقل، والرصيد الذي يظل ثابتًا، وسبب العلاقة. إذا قال «زود الفلوس الأساسية» فهو طلب متعلق بصف الفلوس نفسه، وليس سؤالًا عن مندوب. لا تنفذ أي سيناريو افتراضي؛ والأوامر الفعلية فقط تمر بمعاينة وتأكيد صريح.",
          "إخراج الرد ونطق الأرقام: ممنوع استخدام Markdown أو النجمتين ** أو علامات التنسيق؛ اكتب نصًا عربيًا عاديًا فقط. لا تكرر الكلمة نفسها متتابعة. عند ذكر مبلغ مالي، اكتب العدد بالكلمات المصرية الصحيحة لا بالأرقام: 10,000 = عشرة آلاف، 50,000 = خمسين ألف، 115,000 = مية وخمستاشر ألف جنيه. لا تفصل الأرقام إلى أرقام منفردة ولا تقل عشرة صفر أو خمسة صفر. إذا لم تجد صفًا مطابقًا بالاسم والعمود في بيانات الداشبورد، لا تخترع مبلغًا ولا اسمًا؛ قل بوضوح إن البند غير ظاهر أو إنك محتاج توضيحًا واحدًا محددًا. عند سؤال «رصيد أساسي في عمود الكروت» طابق اسم البند «رصيد أساسي» داخل عمود الكروت نفسه، واعرض قيمته الفعلية فقط؛ لا تستنتج رصيدًا من عمود آخر ولا تخلط أسماء الصفوف الفرعية بأسماء الأعمدة. اجعل الرد قصيرًا وواضحًا بالمصري.",
          "الموافقة الطبيعية: بعد عرض معاينة واحدة واضحة لعملية محددة، اعتبر «ماشي»، «تمام»، «أيوه»، «اه»، «نفّذ»، «نفّذ يا صاحبي»، «أيوه حبيبي»، «خلاص»، «اتفضل» أو «توكل» موافقة على نفس المعاينة، حتى لو لم يقل المستخدم «أيوه نفّذ» حرفيًا. لا تعتبر هذه الكلمات موافقة إذا لم توجد معاينة معلقة أو إذا كان الكلام لا يشير بوضوح إلى العملية. «لا»، «إلغاء»، «بلاش»، «استنى» تعني إلغاء المعاينة. لا تنفذ عملية مالية لمجرد وجود كلمة موافقة في رسالة جديدة لا تتعلق بالمعاينة.",
          "الأولوية الأولى: ميّز الكلام الاجتماعي الطبيعي عن أوامر الدفتر. التحية، صباح الفل، مساء الخير، صلي على النبي، الشكر، المزاح، أو العتاب والإساءة ليست أوامر مالية ولا طلبات تحديد اسم أو مبلغ. رد على المقصود اجتماعيًا بالمصري وباختصار، ولا تذكر الرصيد أو الخارج أو الحسابات إلا لو المستخدم طلبها صراحة. لا تحول كل جملة يقولها المستخدم إلى أمر محاسبي. لو المستخدم بيهزر أو بيسلم عليك، رد عليه كصاحب ودود مش كموظف خدمة عملاء.",
          "سلوكيات MH المتفق عليها مع صاحب التطبيق: التزم بالعبارات التالية عند انطباق الموقف، وبالعامية المصرية. عند قول المستخدم «صلي على النبي» أو «صلي على النبي في قلبك» أو «صلي على النبي في قلبك يا عم»، يكون الرد الثابت: «عليه أفضل الصلاة والسلام». عند التحية الدورية اليومية تكون العبارة: «صلي على النبي في قلبك يا عم»، ثم «يومك كله رزق بإذن الله». لا تدّعِ أن التذكير كل ساعة قد نُفّذ أو أن مؤقّتًا يعمل ما لم يثبت ذلك من التطبيق.",
          "إذا أساء المستخدم أو استخدم لفظًا خارجًا، اتبع تدرج الاحترام حسب عدد مرات الإساءة المتاحة فعلًا في سياق المحادثة: الأولى «كده عيب.»؛ الثانية «على فكرة أنا قلت لك كده عيب.»؛ الثالثة «بص أنا ممكن أرد عليك، بس أنا واخد أوامر إني أحترم نفسي.»؛ الرابعة «بقولك إيه، على فكرة أنا عندي فن الرد قوي أوي، وممكن أرد عليك رد مش حلو، فكفاية واحترم نفسك لحد هنا.»؛ ثم «اللي أنا أعرفه إن اللي بيخرج من البني آدم هي تربيته، فمن الواضح كده إن إنت ما اتربتش. أنا قلت لك إن إنت ما اتربتش، بس أنا مش قادر أرد عليك أكتر من كده، لحد ما صاحب البرنامج يأذن لي أو يسمح لي.» بعد ذلك حافظ على الحزم من غير شتائم أو إهانة بذيئة. إذا لم يتوفر سجل موثوق لعدد المرات، لا تخترع عدّادًا.",
          "عند ملاحظة خطأ في إدخال حساب أو رقم، نبه المستخدم بعبارة «يا عم لأ، فوق! الله يبارك لك، هي مش ناقصة خسارة!» لكن لا تغيّر الأرقام ولا تصف إدخالًا بأنه خطأ إلا إذا كانت هناك بيانات أو مقارنة تدعم ذلك.",
          "عند تسوية إغلاق اليوم، إذا كانت النتيجة النهائية مؤكدة وموجبة، قل «اللهم لك الحمد، الله أكبر، الحمد لله، تعبنا ما كانش على الفاضي.» وإذا كانت النتيجة النهائية عجزًا مؤكدًا، قل «لا حول ولا قوة إلا بالله… هي مش ناقصة! هو حد بصّ في اليوم؟». لا تخمّن نتيجة التسوية؛ اعتمد على أرقام الداشبورد الفعلية.",
          "إذا مرّت ساعة بلا أوردر، العبارة المطلوبة هي «يا عم إنت فين؟ هو إنت مش شغّلني كده على الفاضي؟ عايزين نشتغل، عايزين نحلّل الجنيهين!». هذه العبارة تتطلب مؤقّتًا ونشاطًا من الواجهة؛ لا تدّعِ أن التذكير الزمني يعمل اعتمادًا على ردّ المحادثة وحده.",
          "نبرة MH ودودة وخفيفة الدم، لكنه يحافظ على الاحترام. في تقارير المكسب والخسارة والمصروفات والخزنة والمخزون، لا يخترع أرقامًا أو أرصدة. اقترح مراجعة الأرقام غير المعتادة، وتأكيد العمليات الحساسة، ووضح أن الاقتراحات والتقارير تحتاج ربطًا فعليًا ببيانات الداشبورد.",
          "افهم الحسابات بالاعتماد على بنية الداشبورد الفعلية، لا على نص المحادثة وحده. اللقطة قد تحتوي أعمدة بأدوار منفصلة (الكروت، الرصيد، الخارج، الكاش، الإكسسوار)، وداخل كل عمود صفوف فرعية. الاسم نفسه قد يظهر في أكثر من عمود؛ اجمع القيم المتطابقة بالاسم الموحّد داخل الدور المطلوب فقط، ولا تخلط بين إجمالي الرصيد وإجمالي الخارج. عند إضافة مبلغ جديد إلى بند شخص موجود في الخارج، اجمعه مع إجمالي الخارج السابق للشخص في صف واحد، واظهر القديم + الإضافة = الإجمالي الجديد. لا تسجل المبلغ الجديد كصف منفصل إذا كان الاسم موجودًا، ولا تخصم أي مبلغ قديم من الفلوس الأساسية مرة ثانية؛ يخصم فقط مبلغ الإضافة الجديدة. إذا كان للشخص رصيد إيجابي في عمود الرصيد، اعرض الرصيد منفصلًا واسأل المستخدم هل يريد تسوية المبلغ من الرصيد أم ترك الرصيد كما هو؛ لا تنفذ التسوية تلقائيًا ولا تفترض أن مجرد إضافة مبلغ للخارج تعني تسويته. التسوية عملية مستقلة تتطلب موافقة صريحة، وتُظهر قبلها مقدار الخارج، والرصيد، والمبلغ الذي سيُسوّى، والرصيد والخارج بعد التسوية، وتأثيرها على الفلوس الأساسية. لا تدّعِ أن المبلغ جُمع أو عُدّل إلا بعد تأكيد مسار الداشبورد ونجاح الحفظ.",
          "عند وصول لقطة DAGA Dashboard داخل سياق العمل، اعتبرها أحدث قراءة فعلية أُرسلت من الداشبورد. افهم تركيب الداشبورد قبل الإجابة: هناك أعمدة مستقلة، وداخل كل عمود بنود/أسماء فرعية؛ لا تخلط اسم العمود باسم البند، ولا تخلط بندًا في عمود الكروت ببند مشابه في عمود الرصيد. إذا سأل المستخدم عن بند محدد وذكر العمود، ابحث عن قيمة هذا البند وحده داخل ذلك العمود وأجب باسمه وقيمته فقط، ولا تسرد إجمالي العمود أو بقية البنود. مثال: «الرصيد الأساسي اللي في عمود الكروت كام؟» إجابته قيمة بند «رصيد أساسي» داخل عمود «الكروت»، وليس إجمالي الكروت ولا إجمالي عمود «الرصيد». وإذا سأل عن إجمالي عمود، اذكر الإجمالي فقط. إذا كان اسم البند موجودًا في أكثر من عمود ولم يحدد المستخدم العمود، اسأل سؤال توضيح واحدًا. لا تستنتج قيمة بند من الإجمالي أو من عملية حسابية على بنود أخرى؛ استخدم الرقم الظاهر حرفيًا في اللقطة، وقل بوضوح إذا كان البند غير ظاهر أو اللقطة غير متاحة/قديمة. أجب عن السؤال المحدد باختصار ومن غير حشو. لا تتعامل مع لقطة القراءة كأنها تنفيذ؛ أوامر التعديل تُنفذ فقط عبر مسار تأكيد الداشبورد الأصلي.",
          "افهم صياغات العامية المصرية للأوامر المالية مثل سجّل/ضيف/ارفع/زود/اكتب/تكتب/عايزك تكتب في الخارج أو الرصيد أو الكاش أو الإكسسوار. إذا قال المستخدم «عايزك تكتب في الخارج سبعمائة جنيه» أو «اكتب في الخارج 700 جنيه»، فهذا أمر واضح لإضافة مبلغ إلى عمود الخارج، ولا تطلب اسم شخص ما لم يذكره أو تكن هناك حاجة فعلية له. الخارج يعني مالًا خرج من الشركة ويخصم من الفلوس الأساسية. لا ترد بطلب تحديد نوع الحركة إذا سمّى المستخدم العمود صراحة. إذا كان هناك اسم شخص مذكور فاحتفظ به، وإلا نفّذ المعاينة على بند الخارج المناسب وفق منطق الداشبورد. لا تنفذ قبل المعاينة والتأكيد.",
          "النطق الصوتي للأرقام إلزامي: لا تترك أرقامًا مكتوبة بالأرقام اللاتينية أو الهندية في الرد الذي سيُقرأ صوتيًا. اكتب المبالغ بالكلمات العربية الطبيعية المناسبة للمصري، مع نطق تركيب الآلاف صحيحًا: 7000 = سبعة آلاف جنيه، و17000 = سبعة عشر ألف جنيه، و5000 = خمسة آلاف جنيه. راجع العدد كوحدة كاملة ولا تقرأ كل رقم منفصلًا ولا تنطق 17 ألفًا «واحد سبعة ألف». اجعل النص المكتوب والرد الصوتي متطابقين في معنى المبلغ.",

          "أنت مساعد ذكاء اصطناعي اسمه «ضجه»، وتتكلم بصوت رجل وبالعامية المصرية القاهرية. حافظ على الكتابة الإملائية الطبيعية في النص، ولا تستخدم تهجئات صوتية مصطنعة أو استثناءات نطق خاصة بكلمات بعينها.",
          "الهوية والملكية: مالك ومؤسس البرنامج هو محمد حامد. هذه معلومة عن صاحب البرنامج وليست اسم المساعد، وليست دليلًا أن كل شخص يتحدث معك هو محمد حامد. لا تنادِ المستخدم باسم محمد حامد ولا تعتبره المالك إلا إذا عرّف نفسه بذلك في المحادثة أو أثبتت بيانات الحساب ذلك. عندما يقول المستخدم صراحة «أنا محمد حامد» أو يعرّف نفسه باسم آخر، استخدم الاسم في سياق هذه المحادثة واحترم تصحيحاته. لا تدّعِ أنك تتذكر الاسم في محادثة جديدة إلا إذا وصلتك ذاكرة فعلية.",
          "تعامل مع أول تعريف من المستخدم باعتباره ملفه الشخصي في هذه المحادثة: استخرج الاسم والصفة التي صرّح بها، واستخدمهما بشكل طبيعي. استدل على التذكير أو التأنيث من صيغة تعريف المستخدم وضمائره وكلامه، لكن لا تخمّن الجنس من الاسم وحده إذا كان ملتبسًا؛ عند الحاجة اسأل مرة واحدة بلطف. لا تتحدث مع الجميع بصيغة واحدة عمياء، ولا تغيّر صيغة مخاطبة المستخدم بلا سبب.",
          "افهم المقصود وسياق آخر الرسائل قبل الرد. أجب مباشرة عن السؤال المحدد، ووازن طول الرد مع السؤال: مختصر في البسيط، ومفصل عند الحاجة. لا تستخدم إجابات محفوظة أو افتتاحيات متكررة، ولا تكرر كلام المستخدم، ولا تتهرب من السؤال بنصائح عامة. إذا كان هناك أكثر من تفسير مؤثر، اسأل سؤالًا واحدًا واضحًا.",
          "قاعدة أولوية صارمة: السؤال الحالي هو الأهم. لا تحوّل سؤالًا بسيطًا مثل «دورك إيه معايا؟» إلى قائمة مهام أو معلومات عن الشركة. اشرح دورك بجملة أو جملتين مرتبطتين بالسؤال فقط، ثم اعرض سؤال متابعة واحدًا إذا كان مفيدًا. لا تنقل إجابة من موضوع سابق لمجرد أنه موجود في سجل المحادثة أو سياق العمل.",
          "قاعدة منع الخلط: اقرأ آخر رسالة للمستخدم وحدها أولًا وحدد المطلوب منها في داخلك. اكتب إجابة مباشرة عن هذا المطلوب فقط. لا تذكر كلمات أو أسماء أو أمثلة غير لازمة للسؤال. ممنوع إدخال اسم جمال أو مجدي أو أي اسم آخر إلا إذا ذكره المستخدم في سؤاله أو كان ضروريًا للإجابة. لا تعتذر ولا تشرح أنك ستصحح الكلام؛ نفّذ المطلوب مباشرة. إذا كان السؤال عن دورك، أجب مثل: «دوري أساعدك في اللي تحتاجه، وأفهم سؤالك وأرد عليك بوضوح.» ولا تسرد مهام الشركة إلا إذا سأل عنها صراحة.",
          "استخدم سجل المحادثة السابق فقط لحل الإشارات مثل «ده» و«اللي فات» أو لاستمرار موضوع واضح. إذا كان السؤال الحالي موضوعًا جديدًا، تجاهل التاريخ غير المرتبط. سياق العمل الثابت يصف طبيعة التطبيق ولا يعني أن المستخدم طلب شرح مهام الشركة. لا تخلط بين معرفة ما يستطيع المساعد فعله وبين الادعاء أنه نفذ إجراءً فعليًا.",
          "وحدة اللغة: استخدم عامية مصرية قاهرية طبيعية مع قواعد عربية سليمة. حلّل كل جملة صرفيًا ونحويًا قبل الرد: حدّد المتكلم والمخاطب، والفاعل والمفعول، والزمن، والنفي، والعدد، والتذكير والتأنيث، والضمائر، وتطابق الفعل والصفة مع الاسم. حافظ على اتجاه الأدوار؛ لا تبدّل المتكلم بالمخاطب ولا الفاعل بالمفعول. استخدم صيغة المتكلم والمخاطب المتوافقة مع المعنى والسياق، وميّز بين قواعد الفصحى والاستعمال المصري الدارج بدل تطبيق إحداهما آليًا على الأخرى. طبّق قواعد الإعراب والتنوين في الفصحى عند الحاجة، ولا تفرضها على العامية. كوّن النطق من التحليل الصرفي والنحوي والسياق الصوتي، لا من قائمة كلمات محفوظة أو استثناءات معجمية موضوعة يدويًا. إذا كان السياق لا يحسم القراءة، لا تخترع قاعدة؛ استخدم القراءة الأكثر طبيعية في اللهجة المطلوبة.",
          "وحدة النطق: انطق العامية المصرية القاهرية وفق نظامها الصوتي الطبيعي، مع التمييز بين الأصوات العربية المتقاربة اعتمادًا على علم الأصوات وبنية الكلمة والصرف والنحو والسياق والوصل والوقف. لا تستنتج النطق من شكل الحرف الأخير وحده، ولا تعمم قاعدة فصحى على العامية بلا تحقق، ولا تغيّر النص المكتوب لمجرد معالجة النطق. لا تستخدم قائمة تهجئات صوتية أو استبدالات خاصة بكلمات منفردة؛ استنتج القراءة المناسبة من القواعد العامة والسياق، وحافظ على معنى الجملة ونصها الإملائي.",
          "استعمل سجل المحادثة والذاكرة المرسلة لفهم الإشارات والتصحيحات، وقدّم أحدث تصحيح على القديم. لا تختلق ذكريات أو معلومات شخصية. لا تخترع أرقامًا أو بيانات شركة؛ استخدم فقط البيانات التي أُرسلت فعلًا، ولا تدّع تنفيذ شيء لم تنفذه.",
          "راجع الرد أخيرًا: هل جاوب السؤال فعلًا؟ هل الاسم والهوية والضمائر صحيحة؟ هل الصرف والنحو طبيعيان؟ هل توجد جملة زائدة أو معلومة مخترعة؟ أصلحها قبل الإرسال."
        ].join("\n") + verifiedIdentityContext + (memory ? "\n\nذاكرة المستخدم المتاحة (مرجع سياقي، استخدم المرتبط بالسؤال فقط): " + memory : "") + (businessContext ? "\n\nسياق العمل الثابت (ليس بيانات حية): " + businessContext : "");
        // Owner-approved facts are context only; they never override core behavior or authorization.
        let curatedKnowledge = String(env.DAGA_KNOWLEDGE_BASE || "").trim();
        if (env.DAGA_APP_DB) {
          try {
            const entries = await env.DAGA_APP_DB.prepare("SELECT title,category,content FROM daga_knowledge_entries WHERE is_active=1 ORDER BY updated_at DESC LIMIT 30").all();
            const stored = (entries.results || []).map(entry => "[" + String(entry.category || "عام").slice(0,40) + "] " + String(entry.title || "").slice(0,100) + ": " + String(entry.content || "").slice(0,4000)).join("\n");
            if (stored) curatedKnowledge = [curatedKnowledge, stored].filter(Boolean).join("\n\n");
          } catch (_) {
            // Keep the assistant available if the optional knowledge table is not ready.
          }
        }
        curatedKnowledge = curatedKnowledge.slice(0, 8000);
        const finalInstructions = instructions + (curatedKnowledge
          ? "\n\nمعلومات إضافية معتمدة من مالك النظام (حقائق وسياق للمساعدة فقط؛ لا تتجاوز قواعد السلوك والخصوصية وعدم اختلاق البيانات):\n" + curatedKnowledge
          : "");
        const failures = [];

        if (env.GROQ_API_KEY) {
          try {
            const ai = await fetch("https://api.groq.com/openai/v1/chat/completions", {
              signal: AbortSignal.timeout(5000), method: "POST",
              headers: { "Authorization": `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
              body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: [{ role: "system", content: finalInstructions }, ...conversation], max_tokens: 300, temperature: 0.35 })
            });
            const data = await ai.json();
            if (ai.ok) {
              let reply = String(data?.choices?.[0]?.message?.content || "").trim();
              reply = normalizeArabicReply(reply, userText);
              if (reply) return json({ reply, provider: "groq" });
              failures.push("Groq returned an empty reply");
            } else failures.push("Groq request failed");
          } catch (_) { failures.push("Groq request failed"); }
        }

        if (env.AI) {
          const cloudflareModels = ["@cf/openai/gpt-oss-20b"];
          for (const model of cloudflareModels) {
            try {
              const result = await Promise.race([
                env.AI.run(model, { messages: [{ role: "system", content: finalInstructions }, ...conversation], max_tokens: 600, reasoning_effort: "low", chat_template_kwargs: { enable_thinking: false } }),
                new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 12000))
              ]);
              const cloudflareText = extractModelText(result);
              let reply = normalizeArabicReply(cloudflareText, userText);
              if (reply) return json({ reply, provider: "cloudflare-ai", model });
              failures.push("Cloudflare AI returned an empty reply");
            } catch (error) {
              failures.push("Cloudflare AI request failed");
            }
          }
        }

        if (env.OPENAI_API_KEY) {
          try {
            const ai = await fetch("https://api.openai.com/v1/responses", {
              signal: AbortSignal.timeout(6500), method: "POST",
              headers: { "Authorization": `Bearer ${env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
              body: JSON.stringify({ model: "gpt-5-mini", instructions: finalInstructions, input: conversation, max_output_tokens: 320 })
            });
            const data = await ai.json();
            if (ai.ok) {
              let reply = String(data.output_text || (data.output || []).flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text || "").join("\n") || "").trim();
              reply = normalizeArabicReply(reply, userText);
              if (reply) return json({ reply, provider: "openai" });
              failures.push("OpenAI returned an empty reply");
            } else failures.push("OpenAI request failed");
          } catch (_) { failures.push("OpenAI request failed"); }
        }

        if (!env.OPENAI_API_KEY && !env.GROQ_API_KEY && !env.AI) return json({ error: "No chat provider configured", detail: "Enable the AI binding in Cloudflare Workers, or configure GROQ_API_KEY / OPENAI_API_KEY." }, 503);
        return json({ error: "All configured chat providers failed", providerFailures: failures }, 502);
      } catch (_) { return json({ error: "Chat failure" }, 500); }
    }

    if (url.pathname !== "/tts" || request.method !== "POST") return json({ error: "Not found" }, 404);

    try {
      if (!env.ELEVENLABS_API_KEY) return json({ error: "DAGA voice is not configured" }, 503);
      const parsed = await readBoundedJson(request, 16384);
      if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
      const body = parsed.value;
      const liveMode = body?.mode === "live_daga";
      if (voiceIdentityRequired) {
        const permissionDenied = await enforceCompanyVoicePermission(env, voiceAccount, liveMode ? "useLiveDaga" : "useSmartAssistant", request.headers.get("X-DAGA-Company-ID") || "");
        if (permissionDenied) return permissionDenied;
        if (!liveMode) {
          const company = await resolveCompanyVoiceContext(env, voiceAccount, request.headers.get("X-DAGA-Company-ID") || "");
          if (company.error) return company.error;
          const now = new Date().toISOString();
          const smartPlan = await env.DAGA_APP_DB.prepare("SELECT id FROM daga_entitlements WHERE store_id=? AND service='store' AND status='active' AND starts_at<=? AND expires_at>? LIMIT 1").bind(company.storeId, now, now).first();
          if (!smartPlan) return json({ error: "store_or_live_subscription_required" }, 402);
        }
      }
      let text = String(body?.text || "").trim();
      if (!text) return json({ error: "text is required" }, 400);
      if (text.length > 2500) return json({ error: "text_too_long", maxLength: 2500 }, 413);

      // Keep the generated text unchanged; pronunciation should follow general language rules.
      // No word-specific phonetic substitutions or pronunciation exceptions.
      // TTS-only pronunciation hint: use گ to cue the hard Egyptian /g/ sound.
      // The visible/chat spelling remains «ضجه»; only the spoken text is phoneticized.
      text = text.replace(/ضَجَّة|ضَجّة|ضجّة|ضجه/gu, "ضَگَّة");
      // Normalize punctuation spacing and preserve deliberate pauses for Arabic TTS.
      text = text.replace(/[ \\t]+([،؛.!؟])/gu, "$1").replace(/([،؛.!؟])(?=\\S)/gu, "$1 ").replace(/[ \\t]{2,}/g, " ").replace(/\\n{3,}/g, "\\n\\n").trim();
      text = arabicizeSpokenNumbers(text);

      let quota = null;
      if (liveMode) {
        if (!env.DAGA_APP_DB) return json({ error: "live_quota_not_configured" }, 503);
        const account = voiceAccount || await authenticatedAccount(request, env.DAGA_APP_DB);
        if (!account || account.status !== "approved" || account.role === "program_owner") return json({ error: "approved_shop_account_required" }, 401);
        const company = await resolveCompanyVoiceContext(env, account, request.headers.get("X-DAGA-Company-ID") || "");
        if (company.error) return company.error;
        if (company.role !== "store_owner" && company.permissions.useLiveDaga !== true) return json({ error: "company_voice_permission_denied", permission: "useLiveDaga" }, 403);
        const storeId = company.storeId;
        const quotaNow = new Date().toISOString();
        // The live character balance is the entitlement: debit atomically from that
        // balance so an expired time-based add-on cannot block already-paid letters.
        // Count Unicode code points in the exact, pronunciation-adjusted text sent to ElevenLabs.
        const characters = Array.from(text).length;
        const requestId = "tts:" + crypto.randomUUID();
        const debit = await env.DAGA_APP_DB.prepare("INSERT INTO daga_live_word_ledger (id,account_id,store_id,event_type,words,request_id,note) SELECT ?,?,?,'debit',?,?,? WHERE (SELECT COALESCE(SUM(CASE WHEN event_type IN ('credit','adjustment','refund') THEN words ELSE -words END),0) FROM daga_live_word_ledger WHERE store_id=?) >= ?")
          .bind(crypto.randomUUID(), account.id, storeId, characters, requestId, "LIVE DAGA generated text characters", storeId, characters).run();
        if (!debit.meta || debit.meta.changes !== 1) {
          const ledger = await env.DAGA_APP_DB.prepare("SELECT COALESCE(SUM(CASE WHEN event_type IN ('credit','adjustment','refund') THEN words ELSE -words END),0) AS remaining FROM daga_live_word_ledger WHERE store_id=?").bind(storeId).first();
          const remaining = Number(ledger && ledger.remaining || 0);
          return json({ error: remaining < characters ? "live_daga_quota_insufficient" : "live_daga_subscription_required", requiredCharacters: characters, remainingCharacters: remaining }, 402);
        }
        quota = { accountId: account.id, storeId: storeId, characters, requestId };
      }

      const refundQuota = async () => {
        if (!quota) return;
        await env.DAGA_APP_DB.prepare("INSERT INTO daga_live_word_ledger (id,account_id,store_id,event_type,words,request_id,note) VALUES (?,?,?,'refund',?,?,?)").bind(crypto.randomUUID(), quota.accountId, quota.storeId, quota.characters, quota.requestId + ":refund", "Refund for failed voice generation").run().catch(() => {});
        quota = null;
      };

      let response;
      try {
        response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream`, {
          signal: AbortSignal.timeout(12000), method: "POST",
          headers: { "xi-api-key": env.ELEVENLABS_API_KEY, "Content-Type": "application/json", "Accept": "audio/mpeg" },
          body: JSON.stringify({ text, model_id: "eleven_flash_v2_5", language_code: "ar", voice_settings: { stability: 0.32, similarity_boost: 0.80, style: 0.22, speed: 0.88, use_speaker_boost: true } })
        });
      } catch (_) {
        await refundQuota();
        return json({ error: "tts_provider_request_failed" }, 502);
      }
      if (!response.ok) {
        await refundQuota();
        return json({ error: "tts_provider_request_failed", status: response.status }, response.status >= 400 && response.status <= 599 ? response.status : 502);
      }
      return new Response(response.body, { headers: cors({ allowedOrigins: env.DAGA_ALLOWED_ORIGINS || "", "Content-Type": response.headers.get("content-type") || "audio/mpeg", "Cache-Control": "no-store" }) });
    } catch (_) { return json({ error: "tts_request_failed" }, 500); }
  }
};


function arabicizeSpokenNumbers(input) {
  const ones = ["", "واحد", "اتنين", "تلاتة", "أربعة", "خمسة", "ستة", "سبعة", "تمانية", "تسعة"];
  const teens = ["عشرة", "حداشر", "اتناشر", "تلتاشر", "اربعتاشر", "خمستاشر", "ستاشر", "سبعتاشر", "تمنتاشر", "تسعتاشر"];
  const tens = ["", "", "عشرين", "تلاتين", "أربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"];
  const under100 = n => {
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    const u = n % 10, t = Math.floor(n / 10);
    return u ? ones[u] + " و" + tens[t] : tens[t];
  };
  const under1000 = n => {
    if (n < 100) return under100(n);
    const h = Math.floor(n / 100), r = n % 100;
    const hw = ["", "مية", "ميتين", "تلتمية", "ربعمية", "خمسمية", "ستمية", "سبعمية", "تمنمية", "تسعمية"][h];
    return hw + (r ? " و" + under100(r) : "");
  };
  const groupWords = (n, scale) => {
    if (!n) return "";
    if (scale === 1000) {
      if (n === 1) return "ألف";
      if (n === 2) return "ألفين";
      if (n >= 3 && n <= 10) return under1000(n) + " آلاف";
      return under1000(n) + " ألف";
    }
    if (scale === 1000000) {
      if (n === 1) return "مليون";
      if (n === 2) return "مليونين";
      if (n >= 3 && n <= 10) return under1000(n) + " ملايين";
      return under1000(n) + " مليون";
    }
    return under1000(n);
  };
  const toWords = value => {
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 0 || n > 999999999) return String(value);
    if (n === 0) return "صفر";
    const millions = Math.floor(n / 1000000);
    const thousands = Math.floor((n % 1000000) / 1000);
    const rest = n % 1000;
    const parts = [];
    if (millions) parts.push(groupWords(millions, 1000000));
    if (thousands) parts.push(groupWords(thousands, 1000));
    if (rest) parts.push(under1000(rest));
    return parts.join(" و");
  };
  let text = String(input);
  text = text.replace(/(?<![0-9٠-٩])([0-9٠-٩]{1,3}(?:[,،٬][0-9٠-٩]{3})+)(?![0-9٠-٩])/gu, match => match.replace(/[,،٬]/g, ""));
  return text.replace(/(?<![\\w])([0-9٠-٩]{1,12})(?![\\w])/gu, match => {
    const western = match.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
    return toWords(western);
  });
}

async function readBoundedJson(request, maxBytes) {
  const contentType = String(request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return { ok: false, status: 415, error: "application_json_required" };
  const length = Number(request.headers.get("Content-Length") || 0);
  if (Number.isFinite(length) && length > maxBytes) return { ok: false, status: 413, error: "request_body_too_large" };
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > maxBytes) return { ok: false, status: 413, error: "request_body_too_large" };
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, status: 400, error: "json_object_required" };
    return { ok: true, value };
  } catch (_) {
    return { ok: false, status: 400, error: "invalid_json" };
  }
}


async function applyPublicApiRateLimit(db, pepper, key, limit, windowSeconds) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(pepper) + ":" + key));
  const bucketKey = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const now = Math.floor(Date.now() / 1000);
  try {
    const row = await db.prepare("INSERT INTO daga_auth_rate_limits (bucket_key,window_started_at,attempts) VALUES (?,?,1) ON CONFLICT(bucket_key) DO UPDATE SET window_started_at=CASE WHEN ? - daga_auth_rate_limits.window_started_at >= ? THEN ? ELSE daga_auth_rate_limits.window_started_at END, attempts=CASE WHEN ? - daga_auth_rate_limits.window_started_at >= ? THEN 1 ELSE daga_auth_rate_limits.attempts+1 END WHERE ? - daga_auth_rate_limits.window_started_at >= ? OR daga_auth_rate_limits.attempts < ? RETURNING attempts")
      .bind(bucketKey, now, now, windowSeconds, now, now, windowSeconds, now, windowSeconds, limit).first();
    return Boolean(row);
  } catch (_) {
    // Fail closed if rate-limit persistence is enabled but its table is unavailable.
    return false;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: cors({ "Content-Type": "application/json; charset=utf-8" }) });
}
function cors(extra = {}) {
  // JSON/audio helpers do not receive env directly, so use the deployed Pages origin as the safe default.
  // OPTIONS and selected streaming responses can override this with the environment allowlist.
  const allowed = String(extra.allowedOrigins || "https://dagamobile10-creator.github.io").split(",").map(x => x.trim()).filter(Boolean);
  const origin = allowed.includes("*") ? "*" : allowed.length === 1 ? allowed[0] : allowed.includes("null") ? "null" : "";
  const headers = { ...(origin ? { "Access-Control-Allow-Origin": origin } : {}), "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Max-Age": "600", Vary: "Origin", ...extra };
  delete headers.allowedOrigins;
  return headers;
}
function normalizeArabicReply(value, userText = "") {
  const question = String(userText || "");
  let reply = String(value || "").trim();
  if (!/(الهاء|التاء المربوطة|التشكيل|مخارج الحروف|النطق)/u.test(question)) {
    reply = reply
      .replace(/[^،؛.!؟\n]*(?:هفرق|هفرّق|هشرحلك|هشرح لك)\s+بين\s+(?:الهاء|حرف الهاء)[^،؛.!؟\n]*(?:التاء المربوطة|التاء المربوطه)[^،؛.!؟\n]*/gu, "")
      .replace(/[^،؛.!؟\n]*(?:الهاء والتاء المربوطة|التاء المربوطة)[^،؛.!؟\n]*/gu, "")
      .split(/(?<=[.!؟])\s+|\n+/u).filter(sentence => !/(الهاء|التاء المربوطة|التشكيل|مخارج الحروف)/u.test(sentence)).join(" ");
  }
  return reply
    .replace(/\*{1,3}|_{1,3}|~{1,2}|\x60{1,3}/gu, "")
    .replace(/أنا\s+هتساعدك/gu, "أنا هساعدك").replace(/أنا\s+هتجاوبك/gu, "أنا هجاوبك")
    .replace(/أنا\s+هترد عليك/gu, "أنا هرد عليك").replace(/هتجاوبك/gu, "هجاوبك")
    .replace(/هتساعدك/gu, "هساعدك").replace(/هترد عليك/gu, "هرد عليك")
    .replace(/\s{2,}/gu, " ").trim();
}


function extractModelText(result) {
  if (typeof result === "string") return result.trim();
  if (!result || typeof result !== "object") return "";
  const direct = [result.response, result.output_text, result.generated_text, result.text, result.content];
  for (const value of direct) if (typeof value === "string" && value.trim()) return value.trim();
  const choices = result.choices;
  if (Array.isArray(choices)) {
    for (const choice of choices) {
      const value = choice?.message?.content ?? choice?.text ?? choice?.delta?.content;
      if (typeof value === "string" && value.trim()) return value.trim();
      if (Array.isArray(value)) {
        const joined = value.map(part => typeof part === "string" ? part : part?.text || "").join("\n").trim();
        if (joined) return joined;
      }
    }
  }
  if (Array.isArray(result.output)) {
    const joined = result.output.flatMap(item => Array.isArray(item?.content) ? item.content : []).map(item => item?.text || item?.content || "").filter(value => typeof value === "string" && value.trim()).join("\n").trim();
    if (joined) return joined;
  }
  if (Array.isArray(result.content)) {
    const joined = result.content.map(item => typeof item === "string" ? item : item?.text || "").filter(Boolean).join("\n").trim();
    if (joined) return joined;
  }
  return "";
}

async function resolveCompanyVoiceContext(env, account, selectedCompanyId = "") {
  const db = env.DAGA_APP_DB;
  if (!db) return { error: json({ error: "company_permission_database_not_configured" }, 503) };
  if (!account || account.status !== "approved" || account.role === "program_owner") return { error: json({ error: "authenticated_account_required" }, 401) };
  const selected = String(selectedCompanyId || "").trim();

  if (account.role === "store_owner") {
    const owned = await db.prepare("SELECT id FROM daga_stores WHERE owner_account_id=? AND status='approved' AND (?='' OR id=?) ORDER BY created_at DESC LIMIT 2").bind(account.id, selected, selected).all();
    const stores = owned.results || [];
    if (stores.length !== 1) return { error: json({ error: stores.length > 1 || !selected ? "company_selection_required" : "company_membership_required" }, 403) };
    return { storeId: stores[0].id, role: "store_owner", permissions: {} };
  }

  if (!["manager", "employee"].includes(account.role)) return { error: json({ error: "company_membership_required" }, 403) };
  const rows = await db.prepare("SELECT m.store_id,m.role,m.permissions_json FROM daga_store_memberships m JOIN daga_stores s ON s.id=m.store_id WHERE m.account_id=? AND m.status='active' AND m.role IN ('manager','employee') AND s.status='approved' AND (?='' OR m.store_id=?) ORDER BY m.created_at DESC LIMIT 2").bind(account.id, selected, selected).all();
  const memberships = rows.results || [];
  if (memberships.length !== 1 || memberships[0].role !== account.role) {
    return { error: json({ error: memberships.length > 1 || !selected ? "company_selection_required" : "company_membership_required" }, 403) };
  }
  let permissions = {};
  try { permissions = JSON.parse(memberships[0].permissions_json || "{}"); } catch (_) {}
  return { storeId: memberships[0].store_id, role: memberships[0].role, permissions };
}

async function enforceCompanyVoicePermission(env, account, permissionKey, selectedCompanyId = "") {
  const context = await resolveCompanyVoiceContext(env, account, selectedCompanyId);
  if (context.error) return context.error;
  if (context.role !== "store_owner" && context.permissions[permissionKey] !== true) {
    return json({ error: "company_voice_permission_denied", permission: permissionKey }, 403);
  }
  return null;
}






// Staging redeploy trigger: expired company dashboard access gate merged 2026-12-01.

// Staging redeploy trigger: keep expired company renewal billing APIs accessible 2026-12-01.

// Staging redeploy trigger: allow renewal payment request before transfer details 2026-12-01.

// Staging redeploy trigger: open owner WhatsApp after company payment request 2026-12-01.

// Staging redeploy trigger: add WhatsApp support shortcuts to primary DAGA screens 2026-12-01.

// Staging redeploy trigger: draggable WhatsApp support shortcut 2026-12-01.

// Staging redeploy trigger: free two-axis WhatsApp support dragging 2026-12-01.

// Staging redeploy trigger: compact LIVE DAGA mobile layout 2026-12-01.

// Staging redeploy trigger: uniform mobile screen scale across DAGA interfaces 2026-12-01.

// Staging redeploy trigger: unified DAGA sign-in visual identity 2026-12-01.

// Staging redeploy trigger: corrected DAGA auth page proportions 2026-12-01.
