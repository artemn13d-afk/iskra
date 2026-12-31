// Weir I v2: retain source 2 and its save, economy & shadow hooks.
window.iskraIntakeV87=(()=>{
const art={meta:{"size":[512,416],"anchor":[240,350],"throat":[180,350],"basket":[278,327],"fps":40,"frames":320,"empty":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,187,186,185,184,183,182,181,180,179,178,177,176,175,174,173,172,171,170,169,168,167,166,165,164,163,162,161,160,159,158,157,156,155,154,153,152,151,150,149,148,147,146,145,144,143,142,141,140,139,138,137,136,135,134,133,132,131,130,129,128,127,126,125,124,123,122,121,120,119,118,116,114,112,110,108,107,105,103,101,99,97,95,93,91,89,88,86,84,82,80,78,76,74,72,70,69,67,65,63,61,59,57,55,53,51,49,48,46,44,42,40,38,36,34,32,30,29,27,25,23,21,19,17,15,13,11,10,8,6,4,2],"actor":{"cols":20,"w":160,"h":144,"x":160,"y":222},"foam":{"cols":16,"w":128,"h":64,"x":112,"y":300},"fish":{"cols":16,"w":128,"h":64,"x":196,"y":292}}};
const names=['actor','foam','fish',...['summer','autumn','winter','spring'].flatMap(s=>['rack','weir','front'].map(n=>n+'-'+s))];
const foot={x:256,y:372,half:140};
let requested=false,poster,iconArt,mask,loaded=false,start=null;
 const stats={draws:0,casts:0,staticBakes:0,frame:-1,active:false,actorDraws:0,actorMissing:0}, clamp=v=>Math.max(0,Math.min(1,v)), amount=(v,n=16)=>Math.round(clamp(v)*n)/n, ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 const active=(i=2,a=0)=>+i===2&&+a===0&&epoch===0&&s.c.world===0;
function drawWeir(q,a,time,{season='summer',frozen=false,empty=false,cast=null,fps=40,next=season,mix=0}={}){
 let h=Math.floor(time*40+1e-6)%320; if(fps===20)h-=h%2;let i=empty?a.meta.empty[h]:h
 function tile(n,j){let {cols,w,h,x,y}=a.meta[n];q.drawImage(a[n],j%cols*w,Math.floor(j/cols)*h,w,h,x,y,w,h)}
 let base=a['weir-'+season],front=a['front-'+season],rack=a['rack-'+season]
 if(cast)cast(q,{base,front,rack,actor:frozen?null:a.actor,index:i,meta:a.meta})
 function layer(n,im){q.drawImage(im,0,0);if(next!==season&&mix>0){q.save();q.globalAlpha*=mix;q.drawImage(a[n+'-'+next],0,0);q.restore()}}
 layer('weir',base)
 if(!frozen){tile('actor',i);tile('foam',empty&&h>=192?(h<240?h:h<272?h+48:h):i);if(!empty)tile('fish',h)}
 layer('front',front);layer('rack',rack)
}
function sequence(seconds){
 const t=Math.floor(seconds*40)%1760
 let u=t
 for(const [extra,miss] of [[0,false],[120,false],[40,true],[320,false]]){
 if(u<320+extra)return {time:(u<extra?12-12*Math.cos(2*Math.PI*u/extra):u-extra)/40,empty:miss}
 u-=320+extra
 }
}

function warm(){
 if(active()&&!requested){
 requested=true;
 for(const n of names){
 const im=art[n]=new Image();im.decoding='async';
 const {w,h,cols}=art.meta[n]||{};
 im.addEventListener('load',()=>{if(ready())refresh()},{once:true});
 requestManagedSceneImage(im,'./weir-i-v2/'+n+'.webp',cols?w*cols:512,cols?h*320/cols:416)
 }}
 return art.actor
}
function ready(){warm();return loaded||(loaded=requested&&names.every(n=>art[n]?.complete&&art[n].naturalWidth>0))}
function canvas(w,h){return Object.assign(document.createElement('canvas'),{width:w,height:h})}
function body(){
 if(!ready())return null;
 if(!poster){
 poster=canvas(512,416);drawWeir(poster.getContext('2d'),art,0,{frozen:true});
 Object.assign(poster,{isBuildingVariant:true,atelier:120,authoredFirstMillPoster:true,dawnIntakeV87:true,dawnFishV127:true,waterMillFlow:false,cityGeneratorFoot:foot,bottom:44,hanSawmillCrewReferenceFill:159/220});
 mask=canvas(art.actor.width,art.actor.height);const q=mask.getContext('2d');q.drawImage(art.actor,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#24282b';q.fillRect(0,0,mask.width,mask.height)
 }
 return poster
}
function icon(){if(!body())return null;if(!iconArt){iconArt=canvas(192,192);const q=iconArt.getContext('2d');q.translate(0,-10);q.scale(.375,.375);drawWeir(q,art,4)}return iconArt}
 function state(t=0){
  const e=activeFirstIce(),ice=e?clamp(firstIceShare(e)):0,fl=activeFlood(),flood=clamp(fl?.level??0);
  const cold=millRotorClock.iced||window.iskraRiverHydro?.()?.frozen||ice>=.30;
  const night=clamp(darkness),working=night<.51&&!cold&&flood<.82&&!fl;

 if(!working)start=null;else if(start===null||start>t)start=t;
 const seq=sequence(working&&!cityGeneratorMotionPreference.matches?t-start:0);
 const tick=Math.floor(seq.time*40+1e-6);
 stats.frame=seq.empty?art.meta.empty[tick]:tick;stats.active=working;
 return {...seq,night,ice,flood,cold:!!cold,working}
}
function paint(q,x,y,side,t){
 if(!body())return false;
 const g=seatGeometry(poster,x,y,side),p=state(t),v=physicalBuildingBlend(earthVisual());
 const a=earthSeasonNames[v.a],b=earthSeasonNames[v.b],mix=clamp(v.t||0);
 q.save();q.translate(g.x,g.y);q.scale(g.z,g.z);
 drawWeir(q,art,p.time,{season:p.ice>.15?'winter':a,empty:p.empty,frozen:!p.working,next:b,mix:p.ice>.15?0:mix});
 q.restore();stats.draws++;if(p.working)stats.actorDraws++;return true
}
function cast(x,y,side,lights,t){
 if(!body())return;
 window.iskraIntakeNativeCast?.(2,poster,x,y,side,lights,t);stats.casts++;
 if(!state(t).working)return;
 const i=stats.frame,rx=Math.min(1,aspect),ry=Math.min(1,1/aspect),z=side/512;
 ctx.save();ctx.translate(x,y);ctx.scale(rx*z,ry*z);ctx.translate(240-foot.x,350-foot.y);
 for(const {a,p} of dawnWaterCastPlan(lights,x,y,rx,ry)){
 ctx.save();ctx.globalAlpha*=a*.93;ctx.transform(1,0,-p.x,-Math.max(.06,p.y),0,0);
 ctx.drawImage(mask,i%20*160,Math.floor(i/20)*144,160,144,-80,-128,160,144);ctx.restore()
 }ctx.restore()
}
 function refresh(){
  if(!active())return;
  for(const n of document.querySelectorAll('[data-building-art^="2:0:"]')){
   delete n.dataset.buildingResolved;buildingThumb(n,2,0,!!+n.dataset.buildingArt.split(':')[2])
  }
 }

 window.addEventListener('DOMContentLoaded',()=>{
  const originalArt=window.buildingArt,originalPlace=window.placeHouse,oldStats=window.iskraFirstMillStats;
  window.buildingArt=function(i,a=stage(i),ground=true){if(active(i,a))return body();return originalArt.apply(this,arguments)};
  window.placeHouse=function(i,x,y,side,t){if(active(i,stage(i)))return paint(ctx,x,y,side,t);return originalPlace.apply(this,arguments)};
  
  window.iskraFirstMillStats=()=>active()?ready()?{...stats,frame:Math.max(stats.frame,0),quality:'native',version:'weir-i-v2',frames:320,fps:40}:null:oldStats?.();
 },{once:true});
 return {active,warm,ready,body,icon,paint,cast,state,stats:()=>({...stats,ready:ready(),atlas:[3200,2304]})};
})();
