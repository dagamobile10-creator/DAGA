(()=>{'use strict';
const KEY='daga.ui.locale.v1';
const countries='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE ER ES ET FI FJ FK FO FR GA GB GD GE GF GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KR KW KY KZ LA LB LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
const langs={EG:'ar',SA:'ar',AE:'ar',BH:'ar',KW:'ar',QA:'ar',OM:'ar',JO:'ar',LB:'ar',IQ:'ar',SY:'ar',YE:'ar',MA:'ar',DZ:'ar',TN:'ar',LY:'ar',SD:'ar',PS:'ar',HT:'ht',GB:'en',US:'en',CA:'en',AU:'en',NZ:'en',IE:'en',ZA:'en',IN:'en',PK:'ur',BD:'bn',FR:'fr',BE:'fr',CH:'de',DE:'de',AT:'de',ES:'es',MX:'es',AR:'es',CL:'es',CO:'es',PE:'es',BR:'pt',PT:'pt',IT:'it',NL:'nl',SE:'sv',NO:'no',DK:'da',FI:'fi',PL:'pl',CZ:'cs',SK:'sk',HU:'hu',RO:'ro',BG:'bg',GR:'el',RU:'ru',UA:'uk',TR:'tr',CN:'zh-CN',TW:'zh-TW',HK:'zh-TW',JP:'ja',KR:'ko',TH:'th',VN:'vi',ID:'id',MY:'ms',PH:'tl',IL:'iw',IR:'fa',AF:'fa',ET:'am',KE:'sw',TZ:'sw',NG:'en',GH:'en',SN:'fr',CM:'fr',AO:'pt',MZ:'pt'};
const names=new Intl.DisplayNames(['ar'],{type:'region'}),languageNames=new Intl.DisplayNames(['ar'],{type:'language'});
const labels={ar:'العربية',en:'English',ht:'Kreyòl ayisyen',fr:'Français',de:'Deutsch',es:'Español',pt:'Português',it:'Italiano',nl:'Nederlands',sv:'Svenska',no:'Norsk',da:'Dansk',fi:'Suomi',pl:'Polski',cs:'Čeština',sk:'Slovenčina',hu:'Magyar',ro:'Română',bg:'Български',el:'Ελληνικά',ru:'Русский',uk:'Українська',tr:'Türkçe','zh-CN':'中文（简体）','zh-TW':'中文（繁體）',ja:'日本語',ko:'한국어',th:'ไทย',vi:'Tiếng Việt',id:'Bahasa Indonesia',ms:'Bahasa Melayu',tl:'Filipino',iw:'עברית',fa:'فارسی',ur:'اردو',bn:'বাংলা',am:'አማርኛ',sw:'Kiswahili'};
const flag=c=>String.fromCodePoint(...c.toUpperCase().split('').map(x=>127397+x.charCodeAt(0)));
const stored=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(_){return {}}};
let selected=stored().country||'EG',locale=langs[selected]||'ar';
const css=document.createElement('style');css.textContent=`
#daga-language{position:fixed!important;z-index:2147482000!important;top:calc(12px + env(safe-area-inset-top,0px))!important;left:12px!important;right:auto!important;direction:ltr!important;font:700 13px system-ui,Arial,sans-serif!important;color:#f5d98e!important}
#daga-language .dlg-trigger{display:flex!important;align-items:center!important;gap:8px!important;min-height:39px!important;padding:7px 13px!important;border:1px solid rgba(230,190,91,.8)!important;border-radius:22px!important;background:linear-gradient(145deg,rgba(33,25,9,.96),rgba(5,5,4,.96))!important;color:#f8dc91!important;box-shadow:0 0 8px rgba(223,173,57,.24),inset 0 0 8px rgba(255,211,104,.08)!important;font:700 13px system-ui,Arial,sans-serif!important;cursor:pointer!important}
 #daga-language .dlg-panel{position:absolute!important;top:46px!important;left:0!important;right:auto!important;z-index:2147483000!important;pointer-events:auto!important;width:min(310px,calc(100vw - 24px))!important;max-height:min(66vh,520px)!important;overflow:hidden!important;border:1px solid #a98742!important;border-radius:16px!important;background:linear-gradient(145deg,#17130a,#090908)!important;box-shadow:0 14px 42px #000c!important;padding:10px!important}
#daga-language[hidden],#daga-language .dlg-panel[hidden]{display:none!important}
#daga-language input{width:100%!important;padding:11px!important;border:1px solid #62502c!important;border-radius:10px!important;background:#201c13!important;color:#fff!important;margin-bottom:8px!important;box-sizing:border-box!important}
#daga-language .dlg-list{overflow:auto!important;max-height:calc(min(66vh,520px) - 72px)!important}
#daga-language .dlg-option{width:100%!important;display:flex!important;justify-content:space-between!important;align-items:center!important;text-align:left!important;border:0!important;border-bottom:1px solid #30291b!important;border-radius:0!important;background:transparent!important;color:#f3e5c3!important;padding:10px 8px!important}
#daga-language .dlg-option:hover,#daga-language .dlg-option[aria-current=true]{background:#3a2b10!important}
#daga-language .dlg-option small{color:#bda875!important}
@media(max-width:520px){#daga-language{top:calc(9px + env(safe-area-inset-top,0px))!important;left:9px!important}#daga-language .dlg-trigger{min-height:36px!important;padding:6px 11px!important;font-size:12px!important}}
`;document.head.appendChild(css);
const root=document.createElement('div');root.id='daga-language';root.className='notranslate';root.innerHTML='<button class="dlg-trigger" type="button" aria-expanded="false" aria-label="Choose country and language"><span class="dlg-flag"></span><span class="dlg-current"></span><span aria-hidden="true">⌄</span></button><section class="dlg-panel" hidden><input type="search" placeholder="ابحث عن دولة أو لغة" aria-label="ابحث عن دولة أو لغة"><div class="dlg-list" role="listbox"></div></section>';document.body.appendChild(root);
const trigger=root.querySelector('button'),panel=root.querySelector('.dlg-panel'),search=root.querySelector('input'),list=root.querySelector('.dlg-list');
const translationCache=new Map();
const originalTextNodes=new Map();
let translationRun=0;
function translateNow(){
  window.dispatchEvent(new CustomEvent('daga:localechange',{detail:{country:selected,locale}}));
  document.documentElement.lang='ar';
  document.documentElement.dir=['ar','fa','ur','iw','he'].includes(locale)?'rtl':'ltr';
  const run=++translationRun;
  if(locale==='ar'){restoreArabic();return;}
  translateVisibleText(run);
}
function restoreArabic(){
  originalTextNodes.forEach((original,node)=>{if(node.isConnected)node.nodeValue=original;});
}
function textElements(){
  const out=[];
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode(n){
    const p=n.parentElement;
    if(!p||!n.nodeValue.trim()||p.closest('#daga-language,script,style,textarea,input,select,option,code,pre,[contenteditable=true],[translate=no],.notranslate,[aria-hidden=true]'))return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }});
  while(walker.nextNode()){const node=walker.currentNode;if(!originalTextNodes.has(node))originalTextNodes.set(node,node.nodeValue);out.push(node);}
  return out;
}
async function translateOne(value,target){
  const key=target+'|'+value;
  if(translationCache.has(key))return translationCache.get(key);
  const saved=stored();const cache=saved.translations||{};
  if(cache[key]){translationCache.set(key,cache[key]);return cache[key];}
  const url='https://api.mymemory.translated.net/get?q='+encodeURIComponent(value)+'&langpair=ar%7C'+encodeURIComponent(target);
  const response=await fetch(url,{mode:'cors',credentials:'omit'});
  if(!response.ok)throw new Error('translation unavailable');
  const data=await response.json();
  const translated=data?.responseData?.translatedText||'';
  if(!translated)throw new Error('empty translation');
  translationCache.set(key,translated);
  try{const next=stored();next.translations=next.translations||{};next.translations[key]=translated;localStorage.setItem(KEY,JSON.stringify(next));}catch(_){}
  return translated;
}
async function translateVisibleText(run){
  const target=locale==='iw'?'he':locale;
  const nodes=textElements();
  const unique=[...new Set(nodes.map(n=>(originalTextNodes.get(n)||n.nodeValue).trim()).filter(t=>t.length>0))];
  const results=new Map();let cursor=0;
  async function worker(){
    while(cursor<unique.length&&run===translationRun){
      const value=unique[cursor++];
      try{results.set(value,await translateOne(value,target));}catch(_){}
    }
  }
  await Promise.all(Array.from({length:4},worker));
  if(run!==translationRun)return;
  nodes.forEach(n=>{
    const original=originalTextNodes.get(n)||n.nodeValue;
    const translated=results.get(original.trim());
    if(translated)n.nodeValue=original.replace(original.trim(),translated);
  });
}
let translationObserver;
function observeNewText(){
  if(translationObserver)translationObserver.disconnect();
  translationObserver=new MutationObserver(()=>{if(locale!=='ar'){const run=++translationRun;translateVisibleText(run)}});
  translationObserver.observe(document.body,{childList:true,subtree:true});
}
function apply(country){selected=country;locale=langs[country]||'en';const data={country,locale};try{localStorage.setItem(KEY,JSON.stringify(data))}catch(_){}document.documentElement.lang='ar';document.documentElement.dir=['ar','fa','ur','iw','he'].includes(locale)?'rtl':'ltr';root.querySelector('.dlg-flag').textContent=flag(country);root.querySelector('.dlg-current').textContent=labels[locale]||languageNames.of(locale)||locale;root.querySelectorAll('.dlg-option').forEach(b=>b.setAttribute('aria-current',String(b.dataset.country===country)));window.dispatchEvent(new CustomEvent('daga:localechange',{detail:data}));}
function render(q=''){list.textContent='';const query=q.trim().toLocaleLowerCase();countries.filter(c=>{const n=names.of(c)||c,l=labels[langs[c]||'en']||langs[c]||'English';return !query||(n+' '+c+' '+l).toLocaleLowerCase().includes(query)}).forEach(c=>{const lang=langs[c]||'en',b=document.createElement('button');b.type='button';b.className='dlg-option';b.dataset.country=c;b.setAttribute('role','option');b.setAttribute('aria-current',String(c===selected));const left=document.createElement('span');left.textContent=flag(c)+' '+names.of(c)+' · '+(labels[lang]||languageNames.of(lang)||lang);const right=document.createElement('small');right.textContent=c;b.append(left,right);b.addEventListener('click',()=>{apply(c);panel.hidden=true;trigger.setAttribute('aria-expanded','false');translateNow()});list.appendChild(b)})}
trigger.addEventListener('click',()=>{panel.hidden=!panel.hidden;trigger.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){search.value='';render();search.focus()}});
search.addEventListener('input',()=>render(search.value));
document.addEventListener('pointerdown',e=>{if(!root.contains(e.target)){panel.hidden=true;trigger.setAttribute('aria-expanded','false')}},{capture:true});
apply(selected);
document.documentElement.classList.add('notranslate');
document.documentElement.setAttribute('translate','no');
const meta=document.createElement('meta');meta.name='google';meta.content='notranslate';document.head.appendChild(meta);
try{document.cookie='googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';document.cookie='googtrans=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/DAGA';}catch(_){}
observeNewText();
translateNow();
})();