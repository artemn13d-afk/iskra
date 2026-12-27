/* ISKRA_I18N_V1: presentation-only translation. Game state and identifiers remain in Russian. */
(function(){
'use strict';
const names={ru:'Русский',en:'English',tr:'Türkçe',de:'Deutsch',fr:'Français',zh:'简体中文',it:'Italiano'};
const defaults={ru:'Язык по умолчанию',en:'Default language',tr:'Varsayılan dil',de:'Standardsprache',fr:'Langue par défaut',zh:'默认语言',it:'Lingua predefinita'};
const headings={ru:'Язык',en:'Language',tr:'Dil',de:'Sprache',fr:'Langue',zh:'语言',it:'Lingua'};
const titles={ru:'Искра',en:'Spark',tr:'Kıvılcım',de:'Funke',fr:'Étincelle',zh:'火花',it:'Scintilla'};
const key='iskraLanguageV1';
function supported(v){let l=String(v||'').toLowerCase().split(/[-_]/)[0];return Object.prototype.hasOwnProperty.call(names,l)?l:null}
const system=supported(navigator.language)||'en';
let stored=null,explicit=null;
try{stored=supported(localStorage.getItem(key))}catch{}
try{explicit=supported(new URL(location.href).searchParams.get('lang'));if(!explicit&&window.parent!==window)explicit=supported(new URL(window.parent.location.href).searchParams.get('lang'))}catch{}
const lang=explicit||stored||system;
const noOp=v=>v;
document.documentElement.lang=lang;
let table=Object.create(null), groups=Object.create(null), cache=new Map();
function install(d){
 table=Object.assign(Object.create(null),d||{}); groups=Object.create(null);cache.clear();
 for(const k of Object.keys(table)){if(!/[А-Яа-яЁё]/.test(k)||k.length<2||k.includes('<'))continue;
  const c=k[0];(groups[c]||(groups[c]=[])).push(k)
 }
 for(const g of Object.values(groups))g.sort((a,b)=>b.length-a.length)
}
const word=c=>!!c&&/[А-Яа-яЁёA-Za-z0-9_]/.test(c);
function tr(v){
 if(lang==='ru'||typeof v!=='string'||!/[А-Яа-яЁё]/.test(v))return v;
 if(Object.prototype.hasOwnProperty.call(table,v))return table[v];
 if(cache.has(v))return cache.get(v);
 let out='',i=0;
 while(i<v.length){
  let found=null;
  for(const k of (groups[v[i]]||[])){
   if(v.startsWith(k,i)&&!(word(k[0])&&word(v[i-1]))&&!(word(k[k.length-1])&&word(v[i+k.length]))){found=k;break}
  }
  if(found){out+=table[found];i+=found.length}else{out+=v[i++]}
 }
 if(v.length<2048){if(cache.size>=4096)cache.delete(cache.keys().next().value);cache.set(v,out)}
 return out;
}
const escapeAttr=(v,q)=>v.replaceAll('&','&amp;').replaceAll(q,q==='"'?'&quot;':'&#39;');
function html(v){
 if(lang==='ru'||typeof v!=='string'||!/[А-Яа-яЁё]/.test(v))return v;
 if(Object.prototype.hasOwnProperty.call(table,v))return table[v];
 if(!v.includes('<'))return tr(v);
 return v.split(/(<(?:[^>"']|"[^"]*"|'[^']*')*>)/g).map((part,i)=>i%2?
 part.replace(/\b(title|aria-label|placeholder|alt)=(["'])(.*?)\2/g,(_,name,q,text)=>name+'='+q+(tr(text)===text?text:escapeAttr(tr(text),q))+q):tr(part)).join('');
}
function change(pref){
 try{if(pref)localStorage.setItem(key,pref);else localStorage.removeItem(key)}catch{}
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
if(lang!=='ru')document.write('<script src="./i18n-'+lang+'-v1.js"><\/script>');
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
