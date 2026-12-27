window.dawnWheat=(()=>{
// ISKRA_WHEAT_PAGED_V1. Original native pixels, full 240-frame crop.
// Yandex release retains its existing compact 80-frame mobile banks and
// WebP static art; ordinary web uses contiguous 32/48-frame pages with original guard pixels at both tiers.
const archive=window.ISKRA_RELEASE_MAX_ERA===1,coarse=matchMedia('(pointer:coarse)');
const pageCount=archive?3:6,pageCols=16;
function millPage(k){const bank=Math.floor(k/80);return archive?bank:bank*2+Number(k%80>=32)}
function millCell(k){return k%80-(archive?0:k%80>=32?32:0)}
function millGuard(page){return archive||!(page&1)?0:mobile?16:32}
let mobile=archive||innerWidth<=800||coarse.matches;
function slot(name,w,h,count){
 return {name,nativeW:w,nativeH:h,w:mobile?Math.ceil(w/2):w,h:mobile?Math.ceil(h/2):h,count,
 images:new Map(),pending:new Map(),retry:new Map(),generation:0,at:0,phase:0,stage:-1,
 windFrame:-1,windKey:null,windWanted:null,windNext:null,lastWindKey:null,lastWindFrame:-1,idleAt:0,idleTimer:0}
}
const beds=[slot('mill',246,180,240),slot('farm',73,44,160)]
// ISKRA_WHEAT_SHADOW_V1. Two compact banks of authored seasonal plant
// silhouettes, excluding harvested stubble. Shared reusable RGBA atlas,
// no image reads, canvas allocations, filters or gradient work per frame.
let wheatShadowImage=null;
const wheatShadowStats={requests:0,draws:0,contacts:0,casts:0,cells:0,bakes:0};
const wheatShadowCells=[null,null];
const wheatShadowLayout=[[96,70,4,0],[48,29,3,390]];
function wheatShadow(b,i,stage,q,x,y,w,h,night){
 if(stage<=0||stage>=24||q.globalAlpha<=.005||
    (typeof activeFlood==='function'&&activeFlood()))return;
 if(!wheatShadowImage){const im=wheatShadowImage=new Image();im.decoding='async';im.src='wheat-v2/wheat-shadow-v1.webp';wheatShadowStats.requests++}
 const im=wheatShadowImage;
 if(im.naturalWidth!==520||im.naturalHeight!==565)return;
 const [mw,mh,pad,ay]=wheatShadowLayout[i],cw=mw+pad*2,ch=mh+pad*2;
 const sx=(stage%5)*cw,sy=ay+Math.floor(stage/5)*ch;
 let cell=wheatShadowCells[i];
 if(!cell||cell.stage!==stage||cell.source!==im){
  if(!cell){const c=document.createElement('canvas');c.width=cw;c.height=ch;cell=wheatShadowCells[i]={c,q:c.getContext('2d'),stage:-1,source:null}}
  cell.q.clearRect(0,0,cw,ch);cell.q.drawImage(im,sx,sy,cw,ch,0,0,cw,ch);cell.stage=stage;cell.source=im;if(cell.join)cell.join.key=null;wheatShadowStats.cells++;
 }
 const sprite=cell.c,alpha=q.globalAlpha;
 // One precomposed crop shadow per bed. Quantize only subpixel shadow
 // motion (half a mask texel) and strength (1/32), not any plant pixels.
 // The cached tile joins diffuse contact and directional cast, so a warm
 // world frame adds just ONE draw; no new canvases during animation.
 const contact=Math.round((.22+.12*Math.max(0,Math.min(1,night)))*32)/32;
 let dx=0,dy=0,cast=0;
 if(typeof dawnShadowDirection==='function'&&typeof valleyKeyLights==='function'){
  const lights=(typeof farmBedFrameLights!=='undefined'&&farmBedFrameLights)||valleyKeyLights();
  let wx=x+w*.5,wy=y+h*.72;
  if(i&&typeof worldSourceFoot==='function'){const foot=worldSourceFoot(15);wx=foot[0];wy=foot[1]}
  const cover=typeof solarCloudCoverAt==='function'?solarCloudCoverAt(wx,wy):0;
  let ray=null,level=0;
  for(const light of lights){
   const soft=typeof lightShadowCover==='function'?lightShadowCover(light.soft,cover):light.soft;
   const visibility=typeof shadeLightVisibility==='function'?shadeLightVisibility(soft,cover):1;
   const strength=typeof valleyCastCover==='function'?valleyCastCover(light.alpha*visibility):light.alpha*visibility;
   if(strength>level){level=strength;ray=light}
  }
  if(ray&&level>.012){
   const dir=dawnShadowDirection(ray,wx,wy),growth=stage<9?.22+.78*stage/9:1;
   dx=Math.round(mw*.075*dir.x*growth*2)/2;dy=Math.round(mh*.13*dir.y*growth*2)/2;
   cast=Math.round(Math.min(.50,level*.72)*32)/32;
  }
 }
 const ex=Math.ceil(mw*.075*1.32)+2,ey=Math.ceil(mh*.13*1.35)+2;
 const key=stage+'|'+contact+'|'+cast+'|'+dx+'|'+dy;
 if(!cell.join){const c=document.createElement('canvas');c.width=cw+2*ex;c.height=ch+2*ey;cell.join={c,q:c.getContext('2d'),key:null,source:null}}
 const join=cell.join;
 if(join.key!==key||join.source!==im){
  const k=join.q;k.clearRect(0,0,join.c.width,join.c.height);
  k.globalAlpha=contact;k.drawImage(sprite,ex,ey+Math.round(mh*.014));wheatShadowStats.contacts++;
  if(cast){k.globalAlpha=cast;k.drawImage(sprite,ex+dx,ey+dy);wheatShadowStats.casts++}
  k.globalAlpha=1;join.key=key;join.source=im;wheatShadowStats.bakes++;
 }
 q.drawImage(join.c,x-(pad+ex)*w/mw,y-(pad+ey)*h/mh,join.c.width*w/mw,join.c.height*h/mh);
 wheatShadowStats.draws++;
}
const firstGoldenStage=12,lastUncutStage=17,idleMS=15000;
const stats={requests:0,ready:0,errors:0,draws:0,live:0,retired:0,cancelled:0,idleClears:0,peakBytes:0,held:0}
function abortPending(b,key){
 const im=b.pending.get(key);if(!im)return;
 b.pending.delete(key);stats.cancelled++;
 // Only pending images have never reached a draw call; cancel them rather
 // than accumulating overlapping native decodes on direction changes.
 try{im.removeAttribute?.('src')}catch{}
}
function unload(b,preserve=false){
 b.generation++;
 for(const key of b.pending.keys())abortPending(b,key);
 stats.retired+=b.images.size;b.images.clear();b.retry.clear();
 if(b.idleTimer){clearTimeout(b.idleTimer);b.idleTimer=0}
 if(!preserve){b.at=0;b.phase=0;b.stage=-1}
 b.windFrame=-1;b.windKey=b.windWanted=b.windNext=b.lastWindKey=null;b.lastWindFrame=-1;
 const shadowSlot=beds.indexOf(b);if(shadowSlot>=0)wheatShadowCells[shadowSlot]=null;
 if(wheatShadowImage&&beds.every(v=>!v.images.size&&!v.pending.size&&!v.idleTimer))wheatShadowImage=null;
}
function reset(){for(const b of beds)if(b.images.size||b.pending.size||b.idleTimer)unload(b);if(wheatShadowImage){wheatShadowImage=null;wheatShadowCells.fill(null)}}
function tier(){
 const next=archive||innerWidth<=800||coarse.matches;
 if(next===mobile)return;mobile=next;
 for(const b of beds){unload(b,true);b.w=mobile?Math.ceil(b.nativeW/2):b.nativeW;b.h=mobile?Math.ceil(b.nativeH/2):b.nativeH}
}
function armIdle(b,now){
 b.idleAt=now;
 if(b.idleTimer)return;
 function settle(){
  b.idleTimer=0;const left=idleMS-(performance.now()-b.idleAt);
  if(left>0){b.idleTimer=setTimeout(settle,Math.ceil(left));return}
  if(b.images.size||b.pending.size){stats.idleClears++;unload(b,true)}
 }
 b.idleTimer=setTimeout(settle,idleMS)
}
function isWind(key){return key.startsWith('wind')}
function trimWind(b){
 const a=b.windWanted,n=b.windNext;
 // Keep the last actually displayed page only until the desired one is
 // decoded. Never substitute arbitrary next-page frames for the current phase.
 const fallback=a&&!b.images.has(a)&&b.lastWindKey&&b.images.has(b.lastWindKey)?b.lastWindKey:null;
 for(const key of b.images.keys())if(isWind(key)&&key!==a&&key!==n&&key!==fallback){b.images.delete(key);stats.retired++}
 for(const key of b.pending.keys())if(isWind(key)&&key!==a&&key!==n)abortPending(b,key)
}
function path(b,key){
 const prefix=mobile?'mobile-':'';
 if(key==='year')return 'wheat-v2/'+prefix+b.name+'-year.webp';
 if(isWind(key)){
  if(b.name==='farm')return 'wheat-v2/'+prefix+'farm-wind.webp';
  const page=Number(key.slice(5));
  return 'wheat-v2/'+prefix+'mill-wind-'+(archive?'':'rg-')+page+'.webp'
 }
 return 'wheat-v2/'+key+(archive?'.webp':'.png')
}
function dims(b,key){
 if(key==='year')return [5*(b.w+2),5*(b.h+2)];
 if(isWind(key)){if(b.name!=='mill')return [16*(b.w+2),10*(b.h+2)];const page=Number(key.slice(5)),rows=archive?5:page&1?3:2,guard=archive?0:mobile?16:32;return [16*(b.w+2),rows*(b.h+2)+guard]}
 return key==='circles'?[189,143]:[246,180]
}
function byteCount(){
 let n=0;for(const b of beds)for(const im of b.images.values())n+=im.naturalWidth*im.naturalHeight*4;
 return n
}
function pendingBytes(){
 let n=0;for(const b of beds)for(const key of b.pending.keys()){const[w,h]=dims(b,key);n+=w*h*4}
 return n
}
function request(b,key){
 if(b.images.has(key)||b.pending.has(key)||performance.now()<(b.retry.get(key)??0))return;
 const generation=b.generation,im=new Image();im.decoding='async';stats.requests++;
 b.pending.set(key,im);
 let loaded;
 if(typeof im.decode==='function'){im.src=path(b,key);loaded=im.decode()}
 else loaded=new Promise((resolve,reject)=>{im.addEventListener('load',resolve,{once:true});im.addEventListener('error',reject,{once:true});im.src=path(b,key)});
 Promise.resolve(loaded).then(()=>{
  if(b.generation!==generation||b.pending.get(key)!==im)return;
  const[w,h]=dims(b,key);
  if(im.naturalWidth!==w||im.naturalHeight!==h)throw Error('Incorrect wheat atlas dimensions '+key);
  b.pending.delete(key);b.images.set(key,im);b.retry.delete(key);stats.ready++;
  if(isWind(key))trimWind(b);stats.peakBytes=Math.max(stats.peakBytes,byteCount());
 }).catch(()=>{
  if(b.generation===generation&&b.pending.get(key)===im){b.pending.delete(key);b.retry.set(key,performance.now()+4000);stats.errors++}
 })
}
function draw(i,q,x,y,w,h,season,air,night,snow,reduced,circle=false){
 tier();
 const b=beds[i],t=((season%4)+4)%4
 const stage=circle?16:t<1?Math.floor(t*9):t<2?Math.min(16,9+Math.floor((t-1)*11)):Math.min(24,17+Math.floor((t-2)*14))
 const now=performance.now(),previous=b.at;armIdle(b,now);
 request(b,'year');
 if(!i){request(b,'soil');request(b,'fence');if(circle)request(b,'circles');else{if(b.images.delete('circles'))stats.retired++;abortPending(b,'circles')}}
 const golden=stage>=firstGoldenStage&&stage<=lastUncutStage;
 const moving=golden&&!reduced&&snow<.995;
 const warming=stage===firstGoldenStage-1&&!reduced&&snow<.995;
 if(previous&&now>=previous&&moving)b.phase=(b.phase+Math.min(250,now-previous)*.02*Math.min(1.7,Math.abs(air)/.34)*Math.sign(air)+b.count)%b.count
 b.at=now;
 const k=Math.floor(b.phase),chunk=i?0:millPage(k),windKey=i?'wind':'wind-'+chunk;
 const wanted=moving||warming?windKey:null,next=moving&&!i&&Math.abs(air)>.0001?'wind-'+((chunk+(air<0?pageCount-1:1))%pageCount):null;
 if(wanted!==b.windWanted||next!==b.windNext){
  b.windWanted=wanted;b.windNext=next;
  if(!wanted){b.lastWindKey=null;b.lastWindFrame=-1}
  trimWind(b)
 }
 if(wanted)request(b,wanted);if(next)request(b,next);
 b.stage=stage;b.windFrame=-1;b.windKey=null;
 const year=b.images.get('year'),soil=b.images.get('soil'),fence=b.images.get('fence'),circles=b.images.get('circles');
 if((circle&&!circles)||!year||!i&&(!soil||!fence))return false;
 let wind=null,shownFrame=-1,keptKey=null;
 if(moving&&b.images.has(windKey)){wind=b.images.get(windKey);shownFrame=k;keptKey=windKey;b.lastWindKey=windKey;b.lastWindFrame=k}
 else if(moving&&b.lastWindKey&&b.images.has(b.lastWindKey)){
  wind=b.images.get(b.lastWindKey);shownFrame=b.lastWindFrame;keptKey=b.lastWindKey;stats.held++;
 }
 const live=!!wind,tile=live?wind:year,cols=live?16:5,cell=live?(i?shownFrame:millCell(shownFrame)):stage,guard=live&&!i?millGuard(millPage(shownFrame)):0;
 if(live){b.windFrame=shownFrame;b.windKey=keptKey}
 const a=q.globalAlpha;
 q.globalAlpha=a*(1-snow)*(1-.32*night);
 if(!i)q.drawImage(soil,x,y,w,h);
wheatShadow(b,i,stage,q,x,y,w,h,night);
if(!i)q.drawImage(fence,x,y,w,h)
 q.drawImage(tile,1+cell%cols*(b.w+2),1+guard+Math.floor(cell/cols)*(b.h+2),b.w,b.h,x,y,w,h)
 if(circle)q.drawImage(circles,x+w*42/246,y+h*19/180,w*189/246,h*143/180)
 q.globalAlpha=a;stats.draws++;if(live)stats.live++;return true
}
return {draw,reset,stats:()=>({...stats,shadow:{...wheatShadowStats,bytes:(wheatShadowImage?.naturalWidth===520?520*565*4:0)+wheatShadowCells.reduce((n,v)=>n+(v?4*(v.c.width*v.c.height+(v.join?v.join.c.width*v.join.c.height:0)):0),0)},bytes:byteCount(),pendingBytes:pendingBytes(),pageFrames:archive?80:[32,48],mobile,frames:beds.map(b=>b.stage),windFrames:beds.map(b=>b.windFrame),windKeys:beds.map(b=>b.windKey),windSlots:beds.map(b=>[...b.images.keys()].filter(k=>k.startsWith('wind')).length)})}
})()
