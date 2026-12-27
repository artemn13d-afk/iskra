window.dawnRotor=(()=>{
const api={ready:false,frame:0,velocity:0,phase:0},art={},wall=new Path2D('M65 136 L99 128 L126 163 L125 228 L65 193Z')
let generation=0,loading=false,w,h,old=0,retry=0
// ISKRA_ROTOR_BITMAP_LAB_V1 — lab opt-in only, exact original atlas geometry.
const rotorBitmapWanted=new URLSearchParams(location.search).get('rotorbitmap')==='1';
let rotorBitmap=null,rotorBitmapPending=null,rotorBitmapIdle=0,rotorBitmapProbe=null;
const rotorBitmapStats={state:rotorBitmapWanted?'waiting':'off',checks:0,hits:0,direct:0,bytes:0,firstMismatch:null};
function rotorBitmapRelease(){
 if(rotorBitmapIdle)cancelIdleCallback(rotorBitmapIdle);rotorBitmapIdle=0;
 rotorBitmap?.close();rotorBitmapPending?.close();rotorBitmap=rotorBitmapPending=null;rotorBitmapProbe=null;
 rotorBitmapStats.bytes=0;rotorBitmapStats.state=rotorBitmapWanted?'waiting':'off';rotorBitmapStats.checks=0;rotorBitmapStats.firstMismatch=null
}
function rotorBitmapPrepare(id,im){
 if(!rotorBitmapWanted)return;
 if(typeof createImageBitmap!=='function'||typeof requestIdleCallback!=='function'||typeof cancelIdleCallback!=='function'){rotorBitmapStats.state='unsupported';return}
 rotorBitmapStats.state='creating';
 createImageBitmap(im).then(bitmap=>{
  if(id!==generation||!api.ready||art.shade!==im){bitmap.close();return}
  if(bitmap.width!==im.naturalWidth||bitmap.height!==im.naturalHeight){bitmap.close();rotorBitmapStats.state='size mismatch';return}
  rotorBitmapPending=bitmap;rotorBitmapStats.bytes=bitmap.width*bitmap.height*4;
  // Use native 2D Canvas at representative screen transform, opacity, light
  // slopes and all authored phases. No readback of the live game canvas.
  const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=a.height=b.width=b.height=144;
  const qa=a.getContext('2d',{alpha:false}),qb=b.getContext('2d',{alpha:false});
  if(!qa||!qb){bitmap.close();rotorBitmapPending=null;rotorBitmapStats.state='no probe context';rotorBitmapStats.bytes=0;return}
  rotorBitmapProbe={qa,qb,im,bitmap,j:0,id};rotorBitmapStats.state='verifying';
  rotorBitmapIdle=requestIdleCallback(rotorBitmapVerify)
 }).catch(()=>{if(id===generation)rotorBitmapStats.state='decode failed'})
}
function rotorBitmapVerify(deadline){
 rotorBitmapIdle=0;const p=rotorBitmapProbe;if(!p||p.id!==generation)return;
 const {qa,qb,im,bitmap}=p;
 const draw=(q,src,j)=>{
  q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.fillStyle='#71835e';q.fillRect(0,0,144,144);
  q.imageSmoothingEnabled=true;q.imageSmoothingQuality=['high','medium','low'][j%3];
  const z=.075+(j%7)*.018,dx=Math.sin(j*.83)*1.32,dy=.05+(j%11)*.11;
  q.setTransform(2.4+(j%6)*.61,0,0,2.1+(j%4)*.68,72+(j%5)*.11,76+(j%3)*.17);
  q.scale(z,z);q.globalAlpha=(.15+(j%8)*.075)*.68;q.transform(1,0,-dx,-dy,-154+242*dx,242*dy);
  q.drawImage(src,1+j%16*(w+2),1+Math.floor(j/16)*(h+2),w,h,23,52,128,182)
 };
 try{
  // Idle slices only, no timeout that could steal an actual frame. Original
  // atlas remains active until all 160 probes have passed byte for byte.
  for(let n=0;n<3&&p.j<160&&deadline.timeRemaining()>1;n++,p.j++){
   draw(qa,im,p.j);draw(qb,bitmap,p.j);const x=qa.getImageData(0,0,144,144).data,y=qb.getImageData(0,0,144,144).data;
   rotorBitmapStats.checks++;
   for(let i=0;i<x.length;i++)if(x[i]!==y[i]){rotorBitmapStats.firstMismatch={frame:p.j,byte:i,original:x[i],bitmap:y[i]};throw Error('Native pixel mismatch')}
  }
  if(p.j===160){rotorBitmap=bitmap;rotorBitmapPending=null;rotorBitmapProbe=null;rotorBitmapStats.state='ready';return}
  rotorBitmapIdle=requestIdleCallback(rotorBitmapVerify)
 }catch(e){bitmap.close();rotorBitmapPending=null;rotorBitmapProbe=null;rotorBitmapStats.bytes=0;rotorBitmapStats.state=rotorBitmapStats.firstMismatch?'pixel mismatch':'probe failed'}
}
function rotorCastArt(){if(rotorBitmap){rotorBitmapStats.hits++;return rotorBitmap}rotorBitmapStats.direct++;return art.shade}
window.iskraRotorBitmapStats=()=>({...rotorBitmapStats,atlas:art.shade?[art.shade.naturalWidth,art.shade.naturalHeight]:null,version:'v1'});

function reset(){
if(!loading&&!api.ready)return
rotorBitmapRelease();generation++;loading=false;api.ready=false;old=0
for(const key in art)delete art[key]
}
const bodyMaterialKeys=new Set(['spring','summer','autumn','winter','wet']);
const materialClamp=x=>Math.max(0,Math.min(1,x));
function bodyMaterial(im,key){
if(!bodyMaterialKeys.has(key))return im;
const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0);
const pixels=q.getImageData(0,0,c.width,c.height),p=pixels.data;
for(let y=0;y<c.height;y++){
const facade=materialClamp((y-28)/87),shade=.55+.45*facade;
for(let x=0;x<c.width;x++){
const j=(y*c.width+x)*4;if(!p[j+3])continue;
const r=p[j],g=p[j+1],b=p[j+2],lum=.2126*r+.7152*g+.0722*b;
const snow=key==='winter'?materialClamp((lum-155)/60)*materialClamp((b-r+18)/24):0;
const weight=shade*materialClamp((lum-24)/80)*(1-.88*snow)*(key==='wet'?.70:1);
const warmth=weight*(.60+.40*facade);
p[j]=r*(1-.12*weight)+4*warmth;
p[j+1]=g*(1-.17*weight)+.2*warmth;
p[j+2]=b*(1-.20*weight)-warmth;
}
}
q.putImageData(pixels,0,0);return c;
}
function load(width){
if(loading||api.ready||performance.now()<retry)return
loading=true
const id=++generation,p=width<=430?'s-':width<=950?'m-':''
w=p==='s-'?28:p?56:110;h=p==='s-'?40:p?80:156
return Promise.all(['spring','summer','autumn','winter','night','wet','light','contact','caster','rotor','shade'].map(async k=>{
const im=new Image()
im.src='dawn-mill/'+(k==='rotor'||k==='shade'?p:'')+k+'.webp'
await im.decode();const expected=(k==='rotor'||k==='shade')?[16*(w+2),10*(h+2)]:[170,152];if(im.naturalWidth!==expected[0]||im.naturalHeight!==expected[1])throw Error('Wrong mill atlas '+k);if(id===generation)art[k]=bodyMaterial(im,k)
})).then(()=>{if(id===generation){
const mask=document.createElement('canvas');mask.width=mask.height=288
mask.getContext('2d').drawImage(art.caster,60,80)
mask.cityGeneratorFoot={x:154,y:242,half:63.8};art.bodyMask=mask;api.ready=true;rotorBitmapPrepare(id,art.shade)
}}).catch(()=>{if(id===generation){reset();retry=performance.now()+5000}})
}
function tick(t,v,ice,stopped,quiet){
const dt=old?Math.max(0,Math.min(1,t-old)):0;old=t
if(stopped||quiet){api.velocity=0;return}
const speed=v<=0?0:v<=2?v/36:v<=4?1/18+(v-2)/72:v<=6?1/12+(v-4)/48:v<=12?.125+(v-6)/144:Math.min(.2,1/6+(v-12)/240)
const target=speed*(1-.82*ice),d=target-api.velocity
api.velocity+=Math.sign(d)*Math.min(Math.abs(d),dt*(d>0?.03125:.021))
api.phase=(api.phase+dt*api.velocity)%1
api.frame=Math.floor(api.phase*160)
}
function cell(q,im){const k=api.frame;q.drawImage(im,1+k%16*(w+2),1+Math.floor(k/16)*(h+2),w,h,23,52,128,182)}
function cast(q,z,dx,dy,gain){
 const source=rotorCastArt(),trace=window.iskraRotorTraceStep;
 if(!trace){q.save();q.scale(z,z);q.globalAlpha*=gain*.68;q.transform(1,0,-dx,-dy,-154+242*dx,242*dy);cell(q,source);q.restore();return}
 let at=performance.now();q.save();q.scale(z,z);q.globalAlpha*=gain*.68;q.transform(1,0,-dx,-dy,-154+242*dx,242*dy);trace('Тень: лопасти · setup',performance.now()-at);
 at=performance.now();cell(q,source);trace('Тень: лопасти · drawImage',performance.now()-at);
 at=performance.now();q.restore();trace('Тень: лопасти · restore',performance.now()-at)
}
function draw(q,x,y,z,season,night,snow,rain,slope,power){
q.save();q.translate(x,y);q.scale(z,z)
const a=q.globalAlpha
q.drawImage(art[season==='winter'?'autumn':season]||art.summer,60,80)
if(rain){q.globalAlpha=a*rain;q.drawImage(art.wet,60,80)}
if(snow){q.globalAlpha=a*snow;q.drawImage(art.winter,60,80)}
if(night){
q.globalAlpha=a*.24*night*(1-.5*snow);q.drawImage(art.night,60,80)
q.globalAlpha=a*night;q.drawImage(art.light,60,80)
}
if(power>.01){q.save();q.clip(wall);q.translate(11+slope*12,6);q.globalAlpha=a*power*.46;cell(q,art.shade);q.restore()}
q.globalAlpha=a;cell(q,art.rotor)
if(night>0||rain>0){q.globalAlpha=a*Math.min(.54,.24*night+.19*rain);cell(q,art.shade)}
q.restore()
}
document.addEventListener('visibilitychange',()=>{old=0});
return Object.assign(api,{load,reset,draw,tick,cast,art})
})()