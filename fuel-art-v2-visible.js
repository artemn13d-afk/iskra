/* ISKRA_FUEL_ART_V1 — authored carrier, put poses and stock. Rendering only.
 * Route, production cadence, reserve, storage and money belong to the game.
 * 64 directions × 20 frames per era; actual alpha, feet and contact masks.
 */
(function(){
 const assets=new Map();let ownerEra=-1,draws=0,waits=0,lastPrewarm='';
 const tier=job=>window.ISKRA_RELEASE_MAX_ERA===1||job.mobile===true||
   (job.mobile==null&&(typeof mobileMeadow!=='undefined'&&mobileMeadow.matches||map.width<=800))?32:64;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const cell=(n,k)=>((Math.floor(Number(n)||0)%k)+k)%k;
 function enter(era){
  if(ownerEra===era)return;
  assets.clear();ownerEra=era;lastPrewarm='';
 }
 function art(key,w,h,path='fuel/'+key+'.webp'){
  let im=assets.get(key);
  if(!im){
   im=new Image();im.decoding='async';assets.set(key,im);
   if(typeof requestManagedSceneImage==='function')requestManagedSceneImage(im,path,w,h,true);
   else im.src=path;
  }
  return im.complete&&im.naturalWidth===w&&im.naturalHeight===h?im:null;
 }
 function yawOf(p){const bearing=p.xDir||p.yDir?unisAngle(p.xDir,p.yDir):p.yaw64??32;return cell(bearing+48,64)}
 function colorMask(era,unit,put,yaw){
  const prefix=unit===32?'m':'',stem=put?'put'+era:'walk'+era+'-'+(yaw>>3),w=unit*(put?4:20),h=unit*(put?1:8);
  const raw=art(prefix+stem,w,h),mask=art('s'+prefix+stem,w,h);
  return{raw,mask:mask||raw,unit}
 }
 function prewarm(job){
  if(!job||![0,1].includes(job.era))return;
  enter(job.era);const unit=tier(job),yaw=yawOf(job.actor),key=job.era+':'+unit+':'+(yaw>>3)+':'+job.phase;
  if(lastPrewarm===key)return;lastPrewarm=key;
  colorMask(job.era,unit,false,yaw);colorMask(job.era,unit,true,yaw);
  // One neighboring row only; keep the larger desktop atlases lazy.
  if(job.phase==='empty')colorMask(job.era,unit,false,(yaw+8)%64);
 }
 function contactFallback(p,h){ctx.save();ctx.translate(p.x,p.y);ctx.scale(aspect,1);oval(0,0,h*.23,h*.048,'#1c1c128f');ctx.restore()}
 function bare(job,yaw,h){
  const p=job.actor,frame=cell(job.frame,20);
  if(job.era===0){
   ctx.save();ctx.globalAlpha*=p.alpha??1;
   const ok=firstPose('man',yaw,p.x,p.y,h,frame);ctx.restore();return ok;
  }
  // Existing authorized legacy bare Han atlas; exact same source used in
  // the provided montage, no additional asset in the release.
  const body=art('han-bare',480,2560,'han-legacy64-man-mobile-v1.webp');
  if(!body){
   return !!window.iskraHanExtraWalker?.({...p,hanExtraAppearance:0},p.x,p.y,h,(yaw+16)%64)
  }
  const height=h*4/3*.83333,width=h*4/3*aspect*.5,dx=-width*.5,dy=-height*.95,sx=frame*24,sy=yaw*40;
  ctx.save();ctx.globalAlpha*=p.alpha??1;
  if(!paintMeadowActorShadow(body,sx,sy,24,40,p.x,p.y,dx,dy,width,height))contactFallback(p,h);
  ctx.drawImage(body,sx,sy,24,40,p.x+dx,p.y+dy,width,height);ctx.restore();
  return true
 }
 function courier(job){
  if(!job||![0,1].includes(job.era)||!job.actor||!Number.isFinite(job.actor.x)||!Number.isFinite(job.actor.y))return false;
  enter(job.era);const p=job.actor,yaw=yawOf(p),h=walkerSceneH(p.y),unit=tier(job);
  if(!(h>0))return false;
  if(job.phase==='empty'||job.phase==='return'){prewarm(job);const ok=bare(job,yaw,h);job.nativePainted=!!ok;draws+=Number(ok);return !!ok}
  const put=job.phase==='pickup'||job.phase==='put',frame=put?(job.phase==='pickup'?3-clamp(Math.floor(job.pose)||0,0,3):clamp(Math.floor(job.pose)||0,0,3)):cell(job.frame,20);
  let {raw,mask}=colorMask(job.era,unit,put,yaw),drawUnit=unit;
  // A failed authored tier may use the other supplied native tier. Never
  // pretend a bare Han walker is carrying a parcel while waiting for art.
  if(!raw&&typeof requiredSceneImages!=='undefined'){
   const prefix=unit===32?'m':'',stem=put?'put'+job.era:'walk'+job.era+'-'+(yaw>>3);
   if(requiredSceneImages.get(assets.get(prefix+stem))?.state==='failed'){
    drawUnit=unit===32?64:32;({raw,mask}=colorMask(job.era,drawUnit,put,yaw))
   }
  }
  const sx=drawUnit*frame,sy=put?0:drawUnit*(yaw&7);
  const height=h*4/3,width=height*aspect,dx=-width*.5,dy=-height*.875,flip=put&&(typeof job.flip==='boolean'?job.flip:(p.xDir||0)<0);
  if(!raw){
   waits++;
   // Brief image loading fallback to the current authored actor, no empty
   // placeholder and no additional mechanics. Source-specific art wins.
   if(job.era===0){
    ctx.save();ctx.globalAlpha*=p.alpha??1;const ok=firstPose('wood',yaw,p.x,p.y,h,cell(job.frame,20));ctx.restore();return !!ok;
   }
   return bare(job,yaw,h)
  }
  ctx.save();ctx.globalAlpha*=p.alpha??1;
  if(!paintMeadowActorShadow(mask,sx,sy,drawUnit,drawUnit,p.x,p.y,dx,dy,width,height,'human',flip))contactFallback(p,h);
  ctx.translate(p.x,p.y);if(flip)ctx.scale(-1,1);
  ctx.drawImage(raw,sx,sy,drawUnit,drawUnit,dx,dy,width,height);ctx.restore();job.nativePainted=true;draws++;
  return true
 }
 function stackBounds(site,count,era){
  if(!site||![0,1].includes(era)||!Number.isFinite(site.x)||!Number.isFinite(site.y)||!(count>0))return null;
  const scale=Math.min(1,aspect),w=clamp((site.h||walkerSceneH(site.y))*1.35,4,14)*scale,h=w*.75/aspect;
  return{x:site.x-w*.5,y:site.y-h*.95,w,h}
 }
 function stack(site,count,era){
  if(!site||![0,1].includes(era)||!Number.isFinite(site.x)||!Number.isFinite(site.y))return false;
  count=clamp(Math.floor(Number(count)||0),0,8);if(!count)return false;
  enter(era);const im=art('stock'+era,512,672);if(!im)return false;
  const {x,y,w,h}=stackBounds(site,count,era);
  const col=(count-1)%4*128,row=Math.floor((count-1)/4)*96;
  const snow=clamp01(objectSnowDepth()*1.45),night=clamp01(darkness),fw=w*(count===1?.49:count===2?.75:1);
  ctx.save();ctx.globalAlpha*=.64;ctx.drawImage(im,0,384,128,96,site.x-fw*.5,y,fw,h);ctx.restore();
  ctx.drawImage(im,col,row,128,96,x,y,w,h);
  if(night>.01){ctx.save();ctx.globalAlpha*=night;ctx.drawImage(im,col,480+row,128,96,x,y,w,h);ctx.restore()}
  if(snow>.01){ctx.save();ctx.globalAlpha*=snow*(1-.46*night);ctx.drawImage(im,col,192+row,128,96,x,y,w,h);ctx.restore()}
  return true
 }
 // Authored one-bundle stock, including its correctly registered snow and
 // warm night variant. At the sawmill it uses exactly the same world scale
 // as when that same bundle is subsequently deposited near the hearth.
 window.fuelCourierPaint=courier;window.fuelStackPaint=stack;window.fuelStackBounds=stackBounds;
 window.fuelBundlePaint=(site,era)=>stack(site,1,era);
 window.iskraFuelArtPreload=prewarm;
 window.iskraFuelArtRelease=()=>{assets.clear();ownerEra=-1;lastPrewarm=''};
 window.iskraFuelArtStats=()=>({era:ownerEra,cached:assets.size,draws,waits});
})();
