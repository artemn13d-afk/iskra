/* ISKRA_YANDEX_SDK_V1. Loaded only as part of the explicit Yandex package.
   Ordinary browser/VK builds make no Yandex network calls. */
(()=>{
'use strict';
const mode=window.IskraYandexPackage;
const enabled=mode==='archive'||mode==='domain';
const key='iskraSaveV1',prefix='iskraYandex.v1.',ownerKey='iskraYandexCloudOwnerV1',revKey='iskraYandexCloudRevisionV1';
let sdk=null,player=null,owner=null,paused=false,accountPause=false,ready=false,playing=false,loadingSent=false,handlers=null,initPromise=null,adPending=false;
let cloudMode='disabled',remoteRev=null,lastSent=null,lastAttempt=0,queued=null,cloudBusy=false,cloudTimer=null,storage=null;
const sleepDeadline=(promise,ms)=>new Promise((resolve,reject)=>{let t=setTimeout(()=>reject(new Error('SDK timeout')),ms);Promise.resolve(promise).then(v=>{clearTimeout(t);resolve(v)},e=>{clearTimeout(t);reject(e)})});
const log=(msg)=>{if(enabled)console.warn('[Iskra Yandex SDK]',msg)};
function localGet(k){try{return window.iskraGameStorage.getItem(k)}catch{return null}}
function localSet(k,v){try{window.iskraGameStorage.setItem(k,v);return true}catch{return false}}
function localRemove(k){try{window.iskraGameStorage.removeItem(k)}catch{}}
function memoryStorage(){
 const map=new Map(),api={getItem:k=>map.get(String(k))??null,setItem:(k,v)=>map.set(String(k),String(v)),removeItem:k=>map.delete(String(k)),clear:()=>map.clear(),key:i=>Array.from(map.keys())[Number(i)]??null};
 return new Proxy(Object.create(null),{get:(_,k)=>k==='length'?map.size:k===Symbol.toStringTag?'Storage':typeof k==='symbol'?undefined:Object.hasOwn(api,k)?api[k]:api.getItem(k)??undefined,set:(_,k,v)=>{api.setItem(k,v);return true},deleteProperty:(_,k)=>{api.removeItem(k);return true},ownKeys:()=>[...map.keys()],has:(_,k)=>Object.hasOwn(api,k)||api.getItem(k)!==null,getOwnPropertyDescriptor:(_,k)=>api.getItem(k)!==null?{value:api.getItem(k),enumerable:true,configurable:true,writable:true}:undefined});
}
function isolateStorage(){
 // The Yandex namespace is deliberately separate even on a developer's custom domain.
 // Never clear ordinary browser/VK saves.
 try{
  const raw=window.localStorage;const probe=prefix+'storageProbe';raw.setItem(probe,'1');raw.removeItem(probe);storage=raw;
  const keys=()=>Array.from({length:raw.length},(_,i)=>raw.key(i)).filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length));
  const api={getItem:k=>raw.getItem(prefix+String(k)),setItem:(k,v)=>raw.setItem(prefix+String(k),String(v)),removeItem:k=>raw.removeItem(prefix+String(k)),clear:()=>{for(const k of keys())raw.removeItem(prefix+k)},key:i=>keys()[Number(i)]??null};
  const proxy=new Proxy(Object.create(null),{get:(_,k)=>k==='length'?keys().length:k===Symbol.toStringTag?'Storage':typeof k==='symbol'?undefined:Object.hasOwn(api,k)?api[k]:api.getItem(k)??undefined,set:(_,k,v)=>{api.setItem(k,v);return true},deleteProperty:(_,k)=>{api.removeItem(k);return true},ownKeys:()=>keys(),has:(_,k)=>Object.hasOwn(api,k)||api.getItem(k)!==null,getOwnPropertyDescriptor:(_,k)=>api.getItem(k)!==null?{value:api.getItem(k),enumerable:true,configurable:true,writable:true}:undefined});
  Object.defineProperty(window,'iskraGameStorage',{value:proxy,configurable:false,writable:false});
 }catch{log('Persistent storage unavailable; game uses isolated session memory and cloud sync is disabled.');storage=null;Object.defineProperty(window,'iskraGameStorage',{value:memoryStorage(),configurable:false,writable:false})}
}
function loadSDK(){
 if(window.YaGames?.init)return Promise.resolve();
 return new Promise((resolve,reject)=>{const script=document.createElement('script');script.async=true;script.src=mode==='domain'?'https://sdk.games.s3.yandex.net/sdk.js':'/sdk.js';script.onload=()=>window.YaGames?.init?resolve():reject(new Error('SDK missing'));script.onerror=()=>reject(new Error('SDK script unavailable'));(document.head||document.documentElement).append(script)});
}
function refresh(){
 if(!sdk||!ready||!loadingSent||!handlers)return;
 let canPlay=false;try{canPlay=!paused&&!accountPause&&!adPending&&handlers.canPlay()}catch{}
 if(canPlay===playing)return;
 try{if(canPlay)sdk.features?.GameplayAPI?.start?.();else sdk.features?.GameplayAPI?.stop?.();playing=canPlay}catch{log('Gameplay event not acknowledged')}
}
function notifyPause(){try{handlers?.onPause?.(paused||accountPause)}catch{log('Pause handler failed')}refresh()}
function bind(h){handlers=h;notifyPause()}
function markReady(){
 ready=true;
 if(sdk&&!loadingSent){try{sdk.features?.LoadingAPI?.ready?.();loadingSent=true}catch{log('Game ready event failed')}}
 refresh();
}
function stop(){if(playing){try{sdk?.features?.GameplayAPI?.stop?.()}catch{}playing=false}}
function hookEvents(){
 try{
  sdk.on?.('game_api_pause',()=>{paused=true;notifyPause()});
  sdk.on?.('game_api_resume',()=>{paused=false;notifyPause()});
  const ev=sdk.EVENTS||{};
  if(ev.ACCOUNT_SELECTION_DIALOG_OPENED)sdk.on(ev.ACCOUNT_SELECTION_DIALOG_OPENED,()=>{accountPause=true;cloudMode='suspended';notifyPause()});
  if(ev.ACCOUNT_SELECTION_DIALOG_CLOSED)sdk.on(ev.ACCOUNT_SELECTION_DIALOG_CLOSED,()=>{accountPause=false;cloudMode='suspended';notifyPause();try{handlers?.beforeAccountReload?.()}catch{}location.reload()});
 }catch{log('SDK events unavailable')}
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',refresh);
 const onChange=()=>refresh();
 try{matchMedia('(orientation: portrait)').addEventListener('change',onChange)}catch{}
 // Only dialog open/close attribute changes; no per-frame observer.
 try{new MutationObserver(records=>{if(records.some(r=>r.target.tagName==='DIALOG'))refresh()}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']})}catch{}
}
async function initialize(){
 if(!enabled)return false;
 if(initPromise)return initPromise;
 initPromise=(async()=>{
  try{await sleepDeadline(loadSDK(),5000);sdk=await sleepDeadline(window.YaGames.init(),5000)}
  catch(e){sdk=null;log('SDK unavailable; local game remains active.');return false}
  if(!sdk)return false;
  hookEvents();
  try{player=await sleepDeadline(sdk.getPlayer(),2500);const id=player?.getUniqueID?.();if(typeof id==='string'&&id.length>0&&id.length<=512)owner='ya:'+id}catch{player=null;owner=null;log('Player unavailable; no cloud writes.')}
  if(ready)markReady();
  return true;
 })();
 return initPromise
}
const localeKey='iskraYandexSdkLangV1',supportedLocale=v=>['ru','en','tr','de','fr','zh','it'].includes(String(v||'').toLowerCase().split(/[-_]/)[0])?String(v).toLowerCase().split(/[-_]/)[0]:null;
function platformLocale(){try{return supportedLocale(sdk?.environment?.i18n?.lang)}catch{return null}}
function prepareLocale(){
 if(!enabled)return false;
 const target=platformLocale()||supportedLocale(navigator.language)||'en';
 try{
  sessionStorage.setItem(localeKey,target);
  if(sessionStorage.getItem(localeKey)===target&&window.IskraI18n?.system&&window.IskraI18n.system!==target)return true;
 }catch{}
 document.documentElement.removeAttribute('data-iskra-yandex-locale-pending');return false
}
function serverTime(){try{const n=sdk?.serverTime?.();return Number.isFinite(n)&&n>=1e12?n:null}catch{return null}}
function validEnvelope(x){return x&&x.v===1&&typeof x.raw==='string'&&x.raw.length>0&&x.raw.length<=190000&&Number.isSafeInteger(x.generation)&&x.generation>=0&&typeof x.rev==='string'&&x.rev.length>0&&x.rev.length<180}
function byteLength(s){try{return new TextEncoder().encode(s).length}catch{return s.length*3}}
function revision(){return typeof window.crypto?.randomUUID==='function'?window.crypto.randomUUID():String(serverTime()||0)+'-'+Math.random().toString(36).slice(2)}
async function prepareCloud({validate}={}){
 if(!sdk||!player||!owner||!storage||accountPause||typeof validate!=='function')return {status:'disabled'};
 const bound=localGet(ownerKey),knownRev=localGet(revKey),localRaw=localGet('iskra3'),localGeneration=Number(localGet('iskraGeneration'))||0;
 let remote;
 try{const data=await sleepDeadline(player.getData([key]),2500);remote=data?.[key]??null}catch{cloudMode='suspended';return {status:'unavailable'}}
 if(bound&&bound!==owner&&localRaw){cloudMode='conflict';return {status:'account-conflict'}}
 if(remote&&!validEnvelope(remote)){cloudMode='conflict';return {status:'invalid-remote'}}
 remoteRev=remote?.rev??null;
 if(remote&&!localRaw&&localGeneration<=remote.generation){
  try{const parsed=validate(remote.raw);if(!parsed||parsed.generation!==remote.generation)throw Error('Generation mismatch')
   const priorGeneration=localGet('iskraGeneration');
   if(!localSet('iskraGeneration',String(remote.generation)))throw Error('Generation write failed');
   if(!localSet('iskra3',remote.raw)){if(priorGeneration===null)localRemove('iskraGeneration');else localSet('iskraGeneration',priorGeneration);throw Error('Local write failed')}
   localSet(ownerKey,owner);localSet(revKey,remote.rev);
   if(remote.clock?.source==='yandex-server'&&remote.clock?.saved===parsed.time&&Number.isFinite(remote.clock.net)&&remote.clock.net>=1e12)localSet('iskraClockV1',JSON.stringify(remote.clock));
   else localRemove('iskraClockV1');
   cloudMode='ready';lastSent=remote.raw;return {status:'restored',reload:true}
  }catch{cloudMode='conflict';return {status:'invalid-restore'}}
 }
 if(remote&&localRaw!==remote.raw&&!(bound===owner&&knownRev===remote.rev)){cloudMode='conflict';return {status:'progress-conflict'}}
 // A higher generation is an intentional local full reset, never restore its old cloud.
 if(remote&&!localRaw&&localGeneration>remote.generation&&!(bound===owner&&knownRev===remote.rev)){cloudMode='conflict';return {status:'generation-conflict'}}
 localSet(ownerKey,owner);if(remote)localSet(revKey,remote.rev);else localRemove(revKey);
 cloudMode='ready';lastSent=remote?.raw??null;return {status:'ready'}
}
async function flushCloud(){
 if(cloudMode!=='ready'||cloudBusy||!queued||!player||accountPause)return;
 const item=queued;queued=null;if(item.raw===lastSent)return;
 cloudBusy=true;lastAttempt=performance.now();
 try{
  const prior=(await sleepDeadline(player.getData([key]),4000))?.[key]??null;
  if(cloudMode!=='ready'||accountPause)return;
  if((prior?.rev??null)!==remoteRev||(prior&&!validEnvelope(prior))){cloudMode='conflict';return}
  const rev=revision(),env={v:1,raw:item.raw,generation:item.generation,rev,clock:item.clock??null,savedAt:serverTime()};
  if(byteLength(JSON.stringify({[key]:env}))>190000){cloudMode='oversize';return}
  await sleepDeadline(player.setData({[key]:env},true),5000);
  remoteRev=rev;lastSent=item.raw;localSet(revKey,rev);
 }catch{cloudMode='suspended';log('Cloud save paused after network failure; local save preserved')}
 finally{cloudBusy=false;if(queued&&cloudMode==='ready')scheduleFlush()}
}
function scheduleFlush(){if(cloudTimer!==null||cloudBusy)return;cloudTimer=setTimeout(()=>{cloudTimer=null;void flushCloud()},Math.max(0,20000-(performance.now()-lastAttempt)))}
function scheduleSave(raw,generation,clock){
 if(cloudMode!=='ready'||typeof raw!=='string'||!Number.isSafeInteger(generation)||generation<0)return;
 queued={raw,generation,clock};scheduleFlush()
}
function canReward(){return typeof sdk?.adv?.showRewardedVideo==='function'&&!adPending&&!accountPause&&!paused}
function rewarded(){
 if(!canReward())return Promise.resolve(false);
 adPending=true;refresh();
 return new Promise(resolve=>{
  let done=false,confirmed=false;
  const finish=allowReward=>{if(done)return;done=true;clearTimeout(timer);adPending=false;refresh();resolve(allowReward===true&&confirmed)};
  const timer=setTimeout(()=>finish(false),120000);
  try{sdk.adv.showRewardedVideo({callbacks:{onOpen:()=>refresh(),onRewarded:()=>{if(!done)confirmed=true},onClose:wasShown=>finish(wasShown!==false),onError:()=>finish(false)}})}
  catch{finish(false)}
 })
}
function paymentsFoundation(){
 // No product IDs or payment methods are activated in this build. A future
 // signed server integration must verify each receipt, durably grant once,
 // and only then consume the verified token with the latest SDK.
 return Object.freeze({enabled:false,requiresSignedServerVerification:true,consumeOnlyAfterPersistedGrant:true})
}
if(enabled){isolateStorage();try{if(!sessionStorage.getItem(localeKey))document.documentElement.setAttribute('data-iskra-yandex-locale-pending','')}catch{};void initialize()}
window.IskraYandex=Object.freeze({enabled,initialize,bind,markReady,refresh,prepareLocale,serverTime,prepareCloud,scheduleSave,rewarded,canReward,paymentsFoundation,get active(){return !!sdk},get locale(){return platformLocale()},get persistentStorage(){return !!storage},get owner(){return owner},get cloudMode(){return cloudMode}});
})();
