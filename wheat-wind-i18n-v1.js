window.dawnWheat=(()=>{
let mobile=innerWidth<=800||matchMedia('(pointer:coarse)').matches
function slot(name,w,h,count){
 return {name,nativeW:w,nativeH:h,w:mobile?Math.ceil(w/2):w,h:mobile?Math.ceil(h/2):h,count,images:new Map(),pending:new Map(),retry:new Map(),generation:0,at:0,phase:0,stage:-1,windFrame:-1,windKey:null,windWanted:null,windNext:null}
}
const beds=[slot('mill',246,180,240),slot('farm',73,44,160)]
// ISKRA_RIPE_WHEAT_MOTION_V2: the golden crop begins at frame 12, not 16.
const firstGoldenStage=12,lastUncutStage=17
const stats={requests:0,ready:0,errors:0,draws:0,live:0,retired:0}
function unload(b){
 b.generation++;b.images.clear();b.pending.clear();b.retry.clear();b.at=0;b.phase=0;b.stage=-1;b.windFrame=-1;b.windKey=b.windWanted=b.windNext=null
}
function reset(){for(const b of beds)if(b.images.size||b.pending.size)unload(b)}
function isWind(key){return key.startsWith('wind')}
// Prefer only the requested current/next bank. If both are still decoding,
// retain one already-loaded wind bank for a moving fallback. The decode
// callback trims it immediately as soon as either requested bank is ready.
function trimWind(b){
 const a=b.windWanted,n=b.windNext;let fallback=null;
 if(a&&!b.images.has(a)&&(!n||!b.images.has(n)))for(const key of b.images.keys())if(isWind(key)){fallback=key;break}
 for(const key of b.images.keys())if(isWind(key)&&key!==a&&key!==n&&key!==fallback){b.images.delete(key);stats.retired++}
 for(const key of b.pending.keys())if(isWind(key)&&key!==a&&key!==n)b.pending.delete(key)
}
function availableWind(b,key){
 if(b.images.has(key))return key;
 for(const candidate of b.images.keys())if(isWind(candidate))return candidate;
 return null;
}
function path(b,key){
 const prefix=mobile?'mobile-':'';
 return 'wheat-v2/'+(/^(wind|year)/.test(key)?prefix+b.name+'-'+key+'.webp':key+'.png')
}
function dims(b,key){
 if(key==='year')return [5*(b.w+2),5*(b.h+2)];
 if(key.startsWith('wind'))return [16*(b.w+2),(b.name==='mill'?5:10)*(b.h+2)]
 return key==='circles'?[189,143]:[246,180]
}
function request(b,key){
 if(b.images.has(key)||b.pending.has(key)||performance.now()<(b.retry.get(key)??0))return
 const generation=b.generation,im=new Image();im.decoding='async';stats.requests++;
 b.pending.set(key,im);im.src=path(b,key);
 im.decode().then(()=>{
  if(b.generation!==generation||b.pending.get(key)!==im)return;
  const [w,h]=dims(b,key);
  if(im.naturalWidth!==w||im.naturalHeight!==h)throw Error('Incorrect wheat atlas dimensions '+key);
  b.pending.delete(key);b.images.set(key,im);stats.ready++;if(isWind(key))trimWind(b);
 }).catch(()=>{
  // A late failure from a cancelled wind decode must never discard the new request.
  if(b.generation===generation&&b.pending.get(key)===im){b.pending.delete(key);b.retry.set(key,performance.now()+4000);stats.errors++}
 })
}
function draw(i,q,x,y,w,h,season,air,night,snow,reduced,circle=false){
 const b=beds[i],t=((season%4)+4)%4
 const stage=circle?16:t<1?Math.floor(t*9):t<2?Math.min(16,9+Math.floor((t-1)*11)):Math.min(24,17+Math.floor((t-2)*14))
 request(b,'year');
 if(!i){request(b,'soil');request(b,'fence');if(circle)request(b,'circles')}
 const now=performance.now(),previous=b.at;
 const golden=stage>=firstGoldenStage&&stage<=lastUncutStage;
 const moving=golden&&!reduced&&snow<.995;
 // Warm a single segment one stage ahead: it is ready when the first
 // fully golden frame arrives without increasing the two-segment budget.
 const warming=stage===firstGoldenStage-1&&!reduced&&snow<.995;
 if(previous&&now>=previous&&moving)b.phase=(b.phase+Math.min(250,now-previous)*.02*Math.min(1.7,Math.abs(air)/.34)*Math.sign(air)+b.count)%b.count
 b.at=now;
 const k=Math.floor(b.phase),chunk=i?0:Math.floor(k/80),windKey=i?'wind':'wind-'+chunk;
 const wanted=moving||warming?windKey:null,next=moving&&!i?'wind-'+((chunk+(air<0?2:1))%3):null;
 if(wanted!==b.windWanted||next!==b.windNext){b.windWanted=wanted;b.windNext=next;trimWind(b)}
 if(wanted)request(b,wanted);
 if(next)request(b,next);
 b.stage=stage;b.windFrame=-1;b.windKey=null;
 const year=b.images.get('year'),soil=b.images.get('soil'),fence=b.images.get('fence'),circles=b.images.get('circles');
 if((circle&&!circles)||!year||!i&&(!soil||!fence))return false;
 const keptKey=moving?availableWind(b,windKey):null;
 const wind=keptKey&&b.images.get(keptKey),live=!!(moving&&wind),tile=live?wind:year,cols=live?16:5,cell=live?(i?k:k%80):stage;
 if(live){b.windFrame=i?cell:Number(keptKey.slice(5))*80+cell;b.windKey=keptKey}
 const a=q.globalAlpha;
 q.globalAlpha=a*(1-snow)*(1-.32*night);
 if(!i){q.drawImage(soil,x,y,w,h);q.drawImage(fence,x,y,w,h)}
 q.drawImage(tile,1+cell%cols*(b.w+2),1+Math.floor(cell/cols)*(b.h+2),b.w,b.h,x,y,w,h)
 if(circle)q.drawImage(circles,x+w*42/246,y+h*19/180,w*189/246,h*143/180)
 q.globalAlpha=a;stats.draws++;if(live)stats.live++;return true
}
return {draw,reset,stats:()=>({...stats,bytes:beds.reduce((sum,b)=>sum+[...b.images.values()].reduce((v,i)=>v+i.naturalWidth*i.naturalHeight*4,0),0),frames:beds.map(b=>b.stage),windFrames:beds.map(b=>b.windFrame),windKeys:beds.map(b=>b.windKey),windSlots:beds.map(b=>[...b.images.keys()].filter(k=>k.startsWith('wind')).length)})}
})()
