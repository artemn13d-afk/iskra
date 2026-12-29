/* ISKRA_DAWN_INTAKE_V87 — the approved Intake-I-v2 pack, registered to the existing river source. */
window.iskraIntakeV87=(()=>{
 const spec={"w":1280,"h":2100,"r":{"scoop-body":[2,2,400,320],"scoop-mask":[406,2,400,320],"scoop-vessel":[810,2,400,320],"pour-body":[2,326,320,320],"pour-mask":[326,326,320,320],"pour-vessel":[650,326,320,320],"walk-body":[2,650,320,320],"walk-mask":[326,650,320,320],"walk-vessel":[650,650,320,320],"autumn":[974,650,288,288],"deck":[2,974,288,288],"deck-mask":[294,974,288,288],"ice":[586,974,288,288],"night":[878,974,288,288],"spring":[2,1266,288,288],"winter":[294,1266,288,288],"icon-192":[586,1266,192,192],"lift-body":[782,1266,320,160],"lift-mask":[2,1558,320,160],"lift-vessel":[326,1558,320,160],"swivel-body":[650,1558,320,160],"swivel-mask":[2,1722,320,160],"swivel-vessel":[326,1722,320,160],"turn-body":[650,1722,320,160],"turn-mask":[2,1886,320,160],"turn-vessel":[326,1886,320,160],"ripple":[650,1886,240,128],"storage":[894,1886,96,88],"storage-mask":[994,1886,96,88],"flow":[2,2050,320,48],"basin":[326,2050,36,27],"basket":[366,2050,28,26],"jug":[398,2050,18,22]}},art=spec.r,im=new Image();im.decoding='async';
 const count={scoop:20,swivel:8,walk:16,turn:8,lift:8,pour:16};
 const walk=[3,4,5,7,9,10,11,12,13,14,15,0,1,2,6,8],scoopPour=[15,16,17,18,19,19,19,19,19,19,19,19,19,18,17,16],mouthX=[22,23,23,22,20,19],mouthY=[-47,-43,-39,-36,-40,-44];
 const foot={x:155,y:246,half:82.51},endX=430,endY=246,jarX=endX+26,jarY=endY+5;
 const stats={draws:0,casts:0,staticBakes:0,frame:-1,active:false},clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 let poster=null,iconArt=null,staticDeck=null,deckKey='',storeTile=null,storeKey='',requested=false;
 const active=(i=2,a=0)=>+i===2&&+a===0&&epoch===0&&s.c.world===0;
 function warm(){if(!active())return im;if(!requested){requested=true;requestManagedSceneImage(im,'./dawn-intake-v2/atlas.webp?v=87',spec.w,spec.h)}return im}
 function ready(){warm();return im.complete&&im.naturalWidth===spec.w&&im.naturalHeight===spec.h}
 function canvas(w,h){return Object.assign(document.createElement('canvas'),{width:w,height:h})}
 function blit(q,id,x,y,w,h){const r=art[id];if(!r)return;const [sx,sy,sw,sh]=r;q.drawImage(im,sx,sy,sw,sh,x,y,w??sw,h??sh)}
 function cell(q,id,n,cols,cw,ch,x,y,w=cw,h=ch){const r=art[id];q.drawImage(im,r[0]+n%cols*cw,r[1]+Math.floor(n/cols)*ch,cw,ch,x,y,w,h)}
 function pose(q,p,mask=false){const n=Math.min(count[p.id]-1,Math.max(0,p.n)),cols=p.id==='scoop'?5:4;q.save();q.translate(p.x,p.y);if(p.flip)q.scale(-1,1);
  if(mask)cell(q,p.id+'-mask',n,cols,80,80,-40,-76);else{cell(q,p.id+'-body',n,cols,80,80,-40,-76);cell(q,p.id+'-vessel',n,cols,80,80,-40,-76)}q.restore()}
 function artBody(){if(!ready())return null;if(!poster){poster=canvas(288,288);const q=poster.getContext('2d');blit(q,'deck',0,0);blit(q,'basket',156,132,24,22);blit(q,'jug',181,134,16,21);blit(q,'basin',198,140,27,19);blit(q,'basin',71,193,23,17);Object.assign(poster,{isBuildingVariant:true,atelier:120,authoredFirstMillPoster:true,dawnIntakeV87:true,waterMillFlow:false,cityGeneratorFoot:foot,bottom:42})}return poster}
 function icon(){if(!ready())return null;if(!iconArt){iconArt=canvas(192,192);blit(iconArt.getContext('2d'),'icon-192',0,0)}return iconArt}
 const carrier0={},carrier1={},carrierNow={},scooperNow={};
 function carrier(k,out,flood){const f=(k%240+240)%240;let x=95+12*flood,y=204-44*flood,n=7,id='lift',flip=true;
  if(f>=40&&f<48)n=47-f;
  if(f>=48&&f<56){id='turn';n=55-f;flip=false}
  if(f>=56&&f<208){const v=Math.min(64,f-55,208-f)/64;x+=(endX-x)*v;y+=(166-y)*ease((x-95-12*flood)/47)+10*ease((x-142)/64)+(endY-176)*ease((x-206)/(endX-206));
   if(f<120||f>=144){id='walk';n=walk[(f-56)%16];flip=f>=144}else if(f<136){id='pour';n=f-120;flip=false}else{id='turn';n=f-136;flip=false}}
  if(f>=208)n=Math.min(7,f-208);out.x=x;out.y=y;out.id=id;out.n=n;out.flip=flip;return out}
 function state(t){const e=activeFirstIce(),ice=e?clamp(firstIceShare(e)):0,fl=activeFlood(),flood=clamp(fl?.level??0),cold=millRotorClock.iced||window.iskraRiverHydro?.()?.frozen||ice>=.30,night=clamp(darkness),working=night<.51&&!cold&&flood<.82&&!cityGeneratorMotionPreference.matches;
  const phase=((t*20%240)+240)%240,f=Math.floor(phase),fract=phase-f,k=f%48;let id='scoop',n=0,flip=false;
  if(k<15)n=k;else if(k<23){id='swivel';n=k-15}else if(k<39){flip=true;n=scoopPour[k-23]}else if(k<47){id='swivel';n=46-k}
  Object.assign(scooperNow,{x:55+flood*12,y:229-flood*44,id,n,flip});carrier(f,carrier0,flood);carrier(f+1,carrier1,flood);
  Object.assign(carrierNow,carrier0,{x:carrier0.x+(carrier1.x-carrier0.x)*fract,y:carrier0.y+(carrier1.y-carrier0.y)*fract});
  stats.frame=f;stats.active=working;return {f,k,night,ice,flood,working,scooper:scooperNow,carrier:carrierNow}}
 const amount=(x,n=16)=>Math.round(clamp(x)*n)/n,seasonName=k=>k==='summer'?'deck':(art[k]?k:'deck');
 function staticArt(p){const v=physicalBuildingBlend(earthVisual()),keys=earthSeasonNames,a=seasonName(keys[v.a]),b=seasonName(keys[v.b]),mix=amount(v.t??0),night=amount(p.night),ice=amount(p.ice),k=[a,b,mix,night,ice].join('/');
  if(!staticDeck){staticDeck=canvas(288,288)}if(deckKey===k)return staticDeck;deckKey=k;stats.staticBakes++;
  const q=staticDeck.getContext('2d');q.clearRect(0,0,288,288);q.globalAlpha=1;blit(q,a,0,0);if(b!==a&&mix){q.globalAlpha=mix;blit(q,b,0,0);q.globalAlpha=1}
  const snow=ice>.15?ease((ice-.15)/.05):0;if(snow){q.globalAlpha=snow;blit(q,'winter',0,0);q.globalAlpha=1}
  if(night){q.globalAlpha=night;blit(q,'night',0,0);q.globalAlpha=1;if(a==='winter'||b==='winter'||snow){q.globalAlpha=.32*night*Math.max(snow,(a==='winter'?1-mix:0)+(b==='winter'?mix:0));blit(q,'winter',0,0);q.globalAlpha=1}}
  if(ice>.3){q.globalAlpha=ease((ice-.3)/.65)*(1-.55*night);blit(q,'ice',0,0);q.globalAlpha=1}
  return staticDeck}
 function storageArt(p){const key=amount(p.night)+'/'+amount(p.ice);if(!storeTile)storeTile=canvas(96,88);if(key===storeKey)return storeTile;storeKey=key;const q=storeTile.getContext('2d');q.clearRect(0,0,96,88);blit(q,'storage',0,0);q.globalCompositeOperation='source-atop';q.fillStyle='rgba(28,43,65,'+(.35*amount(p.night))+')';q.fillRect(0,0,96,88);if(p.ice>.3){q.fillStyle='rgba(205,225,238,'+(.26*amount(p.ice))+')';q.fillRect(0,0,96,88)}q.globalCompositeOperation='source-over';return storeTile}
 function paint(q,x,y,side,t){if(!artBody())return false;const g=seatGeometry(poster,x,y,side),z=g.w/288,p=state(t);
  q.save();q.translate(g.x,g.y);q.scale(z,z);const alpha=q.globalAlpha,line=237-p.flood*58;
  q.save();q.beginPath();q.moveTo(0,0);q.lineTo(288,0);q.lineTo(288,288);q.lineTo(148,288);q.lineTo(98,line+5);q.lineTo(0,line-4);q.closePath();q.clip();
  q.drawImage(staticArt(p),0,0);q.globalAlpha=alpha*(1-.30*p.night);blit(q,'basket',156,132,24,22);blit(q,'jug',181,134,16,21);blit(q,'basin',198,140,27,19);blit(q,'basin',71+12*p.flood,193-44*p.flood,23,17);q.globalAlpha=alpha;
  if(p.working){pose(q,p.scooper);if(p.k>=25&&p.k<39){const x=p.scooper.x+27,y=p.scooper.y-43;cell(q,'flow',Math.floor((p.k-25)*20/14),20,16,48,x-5,y,10,Math.max(2,(p.f<40||p.f>=215?193:198)-44*p.flood-y))}}q.restore();
  q.drawImage(storageArt(p),jarX-19,jarY-35,38,35);
  if(p.working){const k=p.k-7;if(k>=0&&k<20)cell(q,'ripple',k,5,48,32,12+12*p.flood,217-44*p.flood,44,26);
   pose(q,p.carrier);if(p.f>=127&&p.f<=132){const j=p.f-127,xx=endX+mouthX[j],yy=endY+mouthY[j];cell(q,'flow',[2,5,8,11,14,16][j],20,16,48,xx-2,yy,7,endY-24-yy)}
   if(p.f>=128&&p.f<148){q.save();q.beginPath();q.ellipse(jarX,endY-23,11,3.8,0,0,Math.PI*2);q.clip();cell(q,'ripple',p.f-128,5,48,32,jarX-13,endY-28,22,10);q.restore()}}
  q.restore();stats.draws++;return true}
 function cast(x,y,side,lights,t){if(!artBody())return;const p=state(t);if(window.iskraIntakeNativeCast)window.iskraIntakeNativeCast(2,poster,x,y,side,lights,t);
  const g=seatGeometry(poster,x,y,side),z=g.w/288,rx=Math.min(1,aspect),ry=Math.min(1,1/aspect),cover=solarCloudCoverAt(x,y),opacity=ctx.globalAlpha;
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);ctx.translate(-foot.x*z,-foot.y*z);ctx.scale(z,z);
  /* ISKRA_DAWN_WATER_SHADOW_V88 */
  const casts=typeof dawnWaterCastPlan==='function'?dawnWaterCastPlan(lights,x,y,rx,ry):lights.map(light=>({a:valleyCastCover(light.alpha*shadeLightVisibility(lightShadowCover(light.soft,cover),cover)),p:dawnShadowDirection(light,x,y,rx,ry)})).filter(e=>e.a>=.014);
  for(const entry of casts){const gain=entry.a,ray=entry.p;
   ctx.save();ctx.globalAlpha=opacity*gain*.90;ctx.translate(jarX,jarY);ctx.transform(1,0,-ray.x,-Math.max(.06,ray.y),0,0);blit(ctx,'storage-mask',-19,-35,38,35);ctx.restore();
   if(p.working)for(const mover of [p.scooper,p.carrier]){ctx.save();ctx.globalAlpha=opacity*gain*.95;ctx.translate(mover.x,mover.y);ctx.transform(1,0,-ray.x,-Math.max(.06,ray.y),0,0);pose(ctx,{...mover,x:0,y:0},true);ctx.restore();stats.casts++}
  }ctx.globalAlpha=opacity*.33;ctx.fillStyle='#24282b';const contacts=p.working?[[jarX,jarY,17],[p.scooper.x,p.scooper.y,8],[p.carrier.x,p.carrier.y,8]]:[[jarX,jarY,17]];for(const [a,b,r] of contacts){ctx.beginPath();ctx.ellipse(a,b,r,2.1,0,0,7);ctx.fill()}ctx.restore()}
 function refresh(){if(!active())return;for(const n of document.querySelectorAll('[data-building-art^="2:0:"]')){delete n.dataset.buildingResolved;buildingThumb(n,2,0,!!+n.dataset.buildingArt.split(':')[2])}}
 im.addEventListener('load',refresh);
 window.addEventListener('DOMContentLoaded',()=>{
  const originalArt=window.buildingArt,originalPlace=window.placeHouse,oldStats=window.iskraFirstMillStats;
  window.buildingArt=function(i,a=stage(i),ground=true){if(active(i,a))return artBody();return originalArt.apply(this,arguments)};
  window.placeHouse=function(i,x,y,side,t){if(active(i,stage(i)))return paint(ctx,x,y,side,t);return originalPlace.apply(this,arguments)};
  window.iskraFirstMillStats=()=>active()?ready()?{...stats,frame:Math.max(stats.frame,0),quality:'native',version:'intake-v2',frames:240,fps:20}:null:oldStats?.();
 },{once:true});
 return {active,warm,ready,body:artBody,icon,paint,cast,stats:()=>({...stats,ready:ready(),atlas:[spec.w,spec.h]}),state};
})();
