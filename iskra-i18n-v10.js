/* ISKRA_I18N_V1: presentation-only translation. Game state and identifiers remain in Russian. */
(function(){
'use strict';
const names={ru:'Русский',en:'English',tr:'Türkçe',de:'Deutsch',fr:'Français',zh:'简体中文',it:'Italiano'};
const defaults={ru:'Язык по умолчанию',en:'Default language',tr:'Varsayılan dil',de:'Standardsprache',fr:'Langue par défaut',zh:'默认语言',it:'Lingua predefinita'};
const headings={ru:'Язык',en:'Language',tr:'Dil',de:'Sprache',fr:'Langue',zh:'语言',it:'Lingua'};
const titles={ru:'Искра',en:'Spark',tr:'Kıvılcım',de:'Funke',fr:'Étincelle',zh:'火花',it:'Scintilla'};
// The lab replaces window.localStorage with a namespaced Proxy after this script starts.
// Capture the original Storage exactly once and use explicit page-local namespaces.
let localeStore=null;try{localeStore=window.localStorage}catch{}
const pageName=(()=>{try{return new URL(location.href).pathname.split('/').pop()}catch{return ''}})();
const labPrefixes={'event-lab.html':'iskraEventLab.v1.','gpu-lab.html':'iskraGpuLab.v1.','river-gpu-lab.html':'iskraRiverGpuLab.v1.','river-lab.html':'iskraRiverGpuLab.v1.','gpu-river-lab.html':'iskraRiverGpuLab.v1.'};
const key=(labPrefixes[pageName]||'')+'iskraLanguageV1';
function supported(v){let l=String(v||'').toLowerCase().split(/[-_]/)[0];return Object.prototype.hasOwnProperty.call(names,l)?l:null}
const system=supported(navigator.language)||'en';
let stored=null,explicit=null;
try{stored=supported(localeStore?.getItem(key))}catch{}
try{explicit=supported(new URL(location.href).searchParams.get('lang'));if(!explicit&&window.parent!==window)explicit=supported(new URL(window.parent.location.href).searchParams.get('lang'))}catch{}
const lang=explicit||stored||system;
const noOp=v=>v;
document.documentElement.lang=lang;
let table=Object.create(null), trie=Object.create(null);
const END=Symbol('value'), MAX_ENTRY=128*1024;
function makeCache(maxEntries,maxBytes){
 const map=new Map();let total=0;
 return {
  get:k=>map.get(k),
  set(k,v){
   const bytes=(k.length+v.length)*2+64;
   if(bytes>MAX_ENTRY||bytes>maxBytes)return;
   if(map.has(k))return;
   while(map.size>=maxEntries||total+bytes>maxBytes){const old=map.keys().next().value,val=map.get(old);total-=(old.length+val.length)*2+64;map.delete(old)}
   map.set(k,v);total+=bytes
  },
  clear(){map.clear();total=0}
 }
}
const textCache=makeCache(4096,2*1024*1024),htmlCache=makeCache(1024,4*1024*1024);
function install(d){
 table=Object.assign(Object.create(null),d||{});trie=Object.create(null);textCache.clear();htmlCache.clear();
 for(const k of Object.keys(table)){if(!/[А-Яа-яЁё]/.test(k)||k.length<2||k.includes('<'))continue;
  let node=trie;
  for(let i=0;i<k.length;i++){const c=k[i];node=node[c]||(node[c]=Object.create(null))}
  node[END]=table[k]
 }
}
function word(c){if(!c)return false;const n=c.charCodeAt(0);return n>=48&&n<=57||n>=65&&n<=90||n>=97&&n<=122||n===95||n===1025||n===1105||n>=1040&&n<=1103}
const isRu=v=>typeof v==='string'&&/[А-Яа-яЁё]/.test(v);
const magnitudes={'к':'K','млн':'M','млрд':'B','трлн':'T','квадр.':'Qa','квинт.':'Qi','секст.':'Sx','септ.':'Sp','окт.':'Oc','нон.':'No','дец.':'Dc','ундец.':'Ud','дуодец.':'Dd'};
const magnitudeRx=/(\d)(млрд|млн|трлн|квадр\.|квинт\.|секст\.|септ\.|окт\.|нон\.|ундец\.|дуодец\.|дец\.|к)(?![А-Яа-яЁёA-Za-z0-9_])/g;
const weatherUnitRx=/(\d)(\s*)(мм\/ч|м\/с)(?![А-Яа-яЁёA-Za-z0-9_])/g;
function displayUnits(v){
 // Compact magnitudes are emitted without a space by fmt(); use universal K/M/B symbols.
 // The weather HUD emits localized unit strings both with and without a space.
 return v.replace(magnitudeRx,(_,digit,unit)=>digit+magnitudes[unit]).replace(weatherUnitRx,(_,digit,space,unit)=>digit+space+(table[unit]||(unit==='м/с'?'m/s':'mm/h')));
}
function localeDynamicQuotePairs(source,value){
 const museum=source.includes('к общему бонусу производства и +1% к отрасли «');
 const turkish=lang==='tr'&&['завершить строительство «','Для открытия «','» или ступень «Космос»','» нужен рекорд','» нужен ресурс «','» нужны выполненные условия и'].some(x=>source.includes(x));
 if(!museum&&!turkish)return value;
 const pair=lang==='de'?['„','“']:lang==='zh'?['「','」']:lang==='en'||lang==='tr'?['“','”']:null;
 return pair?value.replaceAll('«',pair[0]).replaceAll('»',pair[1]):value
}
function tr(v){
 if(lang==='ru'||typeof v!=='string')return v;
 if(Object.prototype.hasOwnProperty.call(table,v))return table[v];
 if(!isRu(v))return v;
 const cached=textCache.get(v);if(cached!==undefined)return cached;
 const key=v;v=displayUnits(v);
 let out='',i=0;
 while(i<v.length){
  let node=trie[v[i]],bestEnd=0,bestValue='';
  if(node&&!(word(v[i])&&word(v[i-1]))){
   for(let j=i+1;node;node=node[v[j++]]){if(node[END]!==undefined&&!(word(v[j-1])&&word(v[j]))){bestEnd=j;bestValue=node[END]}}
  }
  if(bestEnd){out+=bestValue;i=bestEnd}else out+=v[i++];
 }
 // Complete locale quote pairs only for verified split dynamic UI fragments.
 out=localeDynamicQuotePairs(key,out);
 textCache.set(key,out);return out;
}
const escapeAttr=(v,q)=>v.replaceAll('&','&amp;').replaceAll(q,q==='"'?'&quot;':'&#39;');
function html(v){
 if(lang==='ru'||typeof v!=='string')return v;
 if(Object.prototype.hasOwnProperty.call(table,v))return table[v];
 if(!isRu(v))return v;
 if(!v.includes('<'))return tr(v);
 const cached=htmlCache.get(v);if(cached!==undefined)return cached;
 const parts=v.split(/(<!--[\s\S]*?-->|<(?:[^>"']|"[^"]*"|'[^']*')*>)/g);let skipRaw='';
 const out=parts.map((part,i)=>{
  if(i%2===0)return skipRaw?part:tr(part);
  if(part.startsWith('<!--'))return part;
  if(skipRaw){if(new RegExp('^<\\/'+skipRaw+'(?:\\s|>)','i').test(part))skipRaw='';return part}
  const raw=/^<(script|style|textarea)(?:\s|>)/i.exec(part);if(raw)skipRaw=raw[1];
  return part.replace(/(\s+)([^\s=/>]+)(\s*=\s*)(["'])(.*?)\4/g,(_,space,name,eq,q,text)=>space+name+eq+q+(['title','alt','placeholder','aria-label'].includes(name.toLowerCase())&&tr(text)!==text?escapeAttr(tr(text),q):text)+q)
 }).join('');
 htmlCache.set(v,out);return out;
}
function change(pref){
 try{if(pref)localeStore?.setItem(key,pref);else localeStore?.removeItem(key)}catch{}
 try{if(typeof window.save==='function')window.save()}catch{}
 let win=window;try{if(window.parent!==window&&new URL(window.parent.location.href).searchParams.has('lang'))win=window.parent}catch{}
 const url=new URL(win.location.href);url.searchParams.delete('lang');win.location.replace(url.href)
}
function setup(){
 document.title=titles[lang];
 const transfer=document.getElementById('transfer');
 if(transfer&&!document.getElementById('iskraLanguageSettings')){
 const panel=document.createElement('div');panel.id='iskraLanguageSettings';panel.dataset.i18nFixed='1';panel.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;padding:8px;border:1px solid #977e52;border-radius:8px';
 const reset=document.createElement('button');reset.type='button';reset.id='iskraSystemLanguage';reset.textContent=defaults[system];reset.addEventListener('click',()=>change(null));
 const label=document.createElement('label');label.htmlFor='iskraLanguageSelect';label.textContent=headings[lang];
 const select=document.createElement('select');select.id='iskraLanguageSelect';select.style.cssText='background:#1b2236;color:#ffda90;border-radius:8px;padding:7px';select.setAttribute('aria-label',headings[lang]);
 for(const [code,name] of Object.entries(names)){const option=document.createElement('option');option.value=code;option.textContent=name;select.append(option)}
 select.value=lang;select.addEventListener('change',()=>change(select.value));panel.append(reset,label,select);transfer.prepend(panel);
 }
 if(lang!=='ru'){
 const skip=e=>e.closest('script,style,textarea,[contenteditable=true],[data-i18n-fixed],#iskraLoading');
 for(const e of document.querySelectorAll('[title],[alt],[aria-label],[placeholder]'))if(!skip(e))for(const a of ['title','alt','aria-label','placeholder'])if(e.hasAttribute(a)){const val=e.getAttribute(a),next=tr(val);if(val!==next)e.setAttribute(a,next)}
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode;if(n.parentElement&&!skip(n.parentElement)){const next=tr(n.nodeValue);if(next!==n.nodeValue)n.nodeValue=next}}
 }
}
window.IskraI18n={lang,system,t:lang==='ru'?noOp:tr,html:lang==='ru'?noOp:html,install};
if(lang!=='ru')document.write('<script src="./i18n-'+lang+'-v10.js"><\/script>');
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
