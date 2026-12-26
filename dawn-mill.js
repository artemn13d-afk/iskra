window.dawnRotor=(()=>{
const api={ready:false,frame:0,velocity:0,phase:0},art={},wall=new Path2D('M65 136 L99 128 L126 163 L125 228 L65 193Z')
let generation=0,loading=false,w,h,old=0,retry=0
function reset(){
 if(!loading&&!api.ready)return
 generation++;loading=false;api.ready=false;old=0
 for(const key in art)delete art[key]
}
function load(width){
 if(loading||api.ready||performance.now()<retry)return
 loading=true
 const id=++generation,p=width<=430?'s-':width<=950?'m-':''
 w=p==='s-'?28:p?56:110;h=p==='s-'?40:p?80:156
 return Promise.all(['spring','summer','autumn','winter','night','wet','light','contact','caster','rotor','shade'].map(async k=>{
 const im=new Image()
 im.src='dawn-mill/'+(k==='rotor'||k==='shade'?p:'')+k+'.webp'
 await im.decode();const expected=(k==='rotor'||k==='shade')?[16*(w+2),10*(h+2)]:[170,152];if(im.naturalWidth!==expected[0]||im.naturalHeight!==expected[1])throw Error('Wrong mill atlas '+k);if(id===generation)art[k]=im
 })).then(()=>{if(id===generation){
 const mask=document.createElement('canvas');mask.width=mask.height=288
 mask.getContext('2d').drawImage(art.caster,60,80)
 mask.cityGeneratorFoot={x:154,y:242,half:63.8};art.bodyMask=mask;api.ready=true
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
 q.save();q.scale(z,z);q.globalAlpha*=gain*.68
 q.transform(1,0,-dx,-dy,-154+242*dx,242*dy)
 cell(q,art.shade);q.restore()
}
function draw(q,x,y,z,season,night,snow,rain,slope,power){
 q.save();q.translate(x,y);q.scale(z,z)
 const a=q.globalAlpha
 q.drawImage(art[season==='winter'?'autumn':season]||art.summer,60,80)
 if(rain){q.globalAlpha=a*rain;q.drawImage(art.wet,60,80)}
 if(snow){q.globalAlpha=a*snow;q.drawImage(art.winter,60,80)}
 if(night){
 // Shared meadow night pass already grades the whole valley. Keep only a
 // small cool material contribution here; windows remain a separate emission.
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
