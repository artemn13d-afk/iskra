/* Iskra meteor cinematic renderer. Local procedural Canvas2D sprites only.
   Timeline in seconds: flight entry 1.716667, contact 2.46, reset midpoint 5.56.
   The game owns time, saves, reset, scene, weather and all controls.
*/
(function(root){
'use strict';
const timeline=Object.freeze({duration:8.4,entry:2.46-(2.46-.23)/3,hit:2.46,resetAt:5.56});
let assets=null;
function makeRenderer(){
const W=960,H=540,hit=2.46,end=8.4,resetAt=5.56,IX=745,IY=99,entry=hit-(hit-.23)/3;
const cap=x=>Math.min(1,Math.max(0,x)), smooth=x=>{x=cap(x);return x*x*(3-2*x)};
const make=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
const rng=(seed)=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
function radial(colors,x=0){
 const c=make(96,96),q=c.getContext('2d'),g=q.createRadialGradient(48+x,44,0,48,48,46);
 for(const [a,ink] of colors)g.addColorStop(a,ink);
 q.fillStyle=g;q.fillRect(0,0,96,96);return c;
}
const halo=radial([[0,'#fff6d8'],[.11,'#ffdea6e8'],[.31,'#ffad5c9e'],[.57,'#ff7b301f'],[1,'#ff7b3000']]);
const rockGlow=radial([[0,'#fffdf0'],[.09,'#ffe9b9'],[.32,'#ffbe5eaa'],[.61,'#ff792f2e'],[1,'#ff792f00']]);
const mote=radial([[0,'#f9d5a4'],[.22,'#ffad61bf'],[.55,'#ee6d4040'],[1,'#dd5b3000']]);
const dust=[];
for(let k=0;k<4;k++){
 const c=make(96,64),q=c.getContext('2d'),r=rng(881+k);
 const col=[['155,117,96','70,61,73'],['136,115,105','53,55,72'],['184,146,112','87,73,91'],['149,120,115','60,60,78']][k];
 for(let j=0;j<13;j++){
  const a=r()*6.283,x=48+Math.cos(a)*(r()*24),y=32+Math.sin(a)*(r()*13),s=8+r()*15;
  const g=q.createRadialGradient(x-.17*s,y-.24*s,0,x,y,s);
  g.addColorStop(0,'rgba('+col[0]+',.38)');g.addColorStop(.38,'rgba('+col[1]+',.36)');g.addColorStop(1,'rgba('+col[1]+',0)');
  q.fillStyle=g;q.fillRect(x-s,y-s,2*s,2*s);
 }
 dust.push(c)
}
// Fixed mountain cut. The rock sample is drawn once, onto a beveled negative
// volume whose U axis follows the existing ledge up towards screen right.
const crater=make(256,126),cq=crater.getContext('2d',{willReadFrequently:true});
const cutW=94,cutH=49, rockSlope=-.24;
function bakeMountainCut(){
 const r=rng(64622),A=2*Math.PI,N=90;
 const variation=Array.from({length:N},(_,i)=>(r()-.5)*.11+.10*Math.sin(i/N*A*3+1.6)+.042*Math.sin(i/N*A*8));
 const px=(a,s,d=0)=>{const u=Math.cos(a)*s,v=Math.sin(a)*s;return [128+u,63+rockSlope*u+v*.335+d]};
 const loop=(radius,depth=0)=>{
  cq.beginPath();
  for(let i=0;i<N;i++){const a=i/N*A; const [x,y]=px(a,radius*(1+variation[i]),depth);i?cq.lineTo(x,y):cq.moveTo(x,y);}
  cq.closePath();
 };
 const fill=(radius,depth,ink)=>{loop(radius,depth);cq.fillStyle=ink;cq.fill()};
 cq.clearRect(0,0,256,126);
 cq.save();cq.translate(128,63);cq.transform(1,rockSlope,0,.37,0,0);
 const contact=cq.createRadialGradient(0,0,53,0,0,112);
 [[0,'#2b3639e8'],[.47,'#50636b75'],[.78,'#43556732'],[1,'#43556700']].forEach(([a,c])=>contact.addColorStop(a,c));
 cq.fillStyle=contact;cq.fillRect(-112,-112,224,224);cq.restore();
 const face=cq.createLinearGradient(98,18,151,108);
 [[0,'#344e5b'],[.23,'#4a6270'],[.40,'#607476'],[.57,'#54696d'],[.78,'#354e53'],[1,'#435f61']].forEach(([a,c])=>face.addColorStop(a,c));
 fill(91,0,face);
 // Procedural slate chips along the cut. Feathering lets natural terrain
 // color show through instead of importing the demo landscape.
 cq.save();loop(93);cq.clip();
 const grit=rng(767218);
 for(let i=0;i<960;i++){
  const x=27+grit()*202,y=21+grit()*87,g=grit(),z=.32+grit()*1.14;
  cq.fillStyle=g>.48?'#aab5ac35':'#3048515c';
  cq.fillRect(x,y,z*(1+grit()*2.2),z*.63);
 }
 for(let i=0;i<13;i++){
  const x=29+grit()*193,y=33+grit()*64;
  cq.strokeStyle=i%2?'#344d5984':'#9dafaa66';
  cq.lineWidth=.43+grit()*.65;
  cq.beginPath();cq.moveTo(x,y);cq.lineTo(x+3+grit()*10,y-2-grit()*2.2);cq.stroke();
 }
 const wall=cq.createLinearGradient(106,25,128,91);
 [[0,'#627887'],[.22,'#70858d'],[.42,'#506777'],[.64,'#2a3c4d'],[.84,'#202e3d'],[1,'#455c6b']].forEach(([a,c])=>wall.addColorStop(a,c));
 fill(78,2,wall);
 cq.save();loop(77,2);cq.clip();
 // The bowl's base is displaced downhill and hidden by the near wall.
 const pit=cq.createLinearGradient(116,36,140,96);
 [[0,'#4e6370'],[.35,'#394d59'],[.7,'#182633'],[1,'#253745']].forEach(([a,c])=>pit.addColorStop(a,c));
 fill(56,15,pit);
 for(let i=0;i<110;i++){
  const a=3.16+r()*3.14,m=.59+r()*.38,d=2+r()*9;
  const [x,y]=px(a,77*m,d),[tx,ty]=px(a,77*(m+.04+r()*.15),d-1);
  cq.strokeStyle=['#a5b3b462','#899a9c5c','#262f38aa','#d4c9ad46','#536c7d80'][i%5];
  cq.lineWidth=.48+r()*1.14;cq.beginPath();cq.moveTo(x,y);cq.lineTo(tx,ty);cq.stroke();
 }
 // Angular wall facets fan into the cut. The near side occludes their feet.
 for(let i=0;i<9;i++){
  const a=3.25+i*.30+r()*.14;
  const [x0,y0]=px(a,74,2),[x1,y1]=px(a+.22,73,3),
   [x2,y2]=px(a+.10,48,13),[x3,y3]=px(a-.02,57,9);
  cq.fillStyle=['#7b939b72','#b1ae9b66','#314b61bc','#64839290','#353f46ae'][i%5];
  cq.beginPath();cq.moveTo(x0,y0);cq.lineTo(x1,y1);cq.lineTo(x2,y2);cq.lineTo(x3,y3);cq.fill();
 }
 cq.restore();
 // Set the near edge in front of the hole. Its faceted crest joins the natural ledge.
 for(let i=0;i<33;i++){
  const a=.1+i/33*2.88, v=Math.sin(a),[x0,y0]=px(a,89+variation[i]*36,0),
   [x1,y1]=px(a+.15,84+variation[i+3]*25,1),[x2,y2]=px(a+.075,69+variation[i]*25,5.5*v);
  cq.fillStyle=['#516a6b93','#40565d9c','#5a717494','#65797884','#3f5b5e89'][i%5];
  cq.beginPath();cq.moveTo(x0,y0);cq.lineTo(x1,y1);cq.lineTo(x2,y2);cq.fill();
 }
 // Broken stones add a few dark cracks; never trace the outer edge.
 for(let i=0;i<30;i++){
  const a=(i/30)*A,side=Math.sin(a),s=73+r()*11,[x,y]=px(a,s),[nx,ny]=px(a+.018+r()*.067,s-r()*9);
  cq.strokeStyle=side>0?['#3c515678','#596e7169','#526b6870'][i%3]:['#475e686e','#526a6b79','#3d526575'][i%3];
  cq.lineWidth=.48+r()*1.28;cq.beginPath();cq.moveTo(x,y);cq.lineTo(nx,ny+r()*1.2);cq.stroke();
 }
 cq.restore();
 // Short downhill scars and scattered stones tie the low lip into the ridge.
 for(let i=0;i<57;i++){
  const a=.12+r()*2.75,m=93+r()*21,[x,y]=px(a,m,r()*4);
  cq.globalAlpha=(1-(m-93)/25)*(.23+r()*.49);
  cq.fillStyle=['#6c848d','#34495b','#83989d','#5f757e'][i%4];
  cq.beginPath();cq.moveTo(x-1,y);cq.lineTo(x+r()*3,y-r()*1.1);cq.lineTo(x+r()*3,y+.8+r()*1.3);cq.fill();
 }
 cq.globalAlpha=1;
 // Dissolve rock chips into the existing hillside without a pale halo.
 const tile=cq.getImageData(0,0,256,126),p=tile.data;
 for(let y=0;y<126;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4;if(!p[i+3])continue;
  const u=x-128,v=(y-63-rockSlope*u)/.375,radius=Math.hypot(u,v);
  const a=1-smooth((radius-80)/(32+3*Math.sin(u*.32)));
  p[i+3]*=a;
 }
 cq.putImageData(tile,0,0);
}

const meteorHead=make(80,48),mh=meteorHead.getContext('2d'),mr=rng(2048);
const hp=[[23,21],[31,14],[42,13],[50,15],[54,21],[57,26],[52,32],[44,34],[32,29],[27,29]];
mh.beginPath();hp.forEach(([x,y],i)=>i?mh.lineTo(x,y):mh.moveTo(x,y));mh.closePath();
const headTone=mh.createLinearGradient(30,30,57,15);
[[0,'#41352a'],[.36,'#654531'],[.66,'#da9a54'],[.8,'#fff2cd'],[1,'#fffdf3']].forEach(([a,c])=>headTone.addColorStop(a,c));
mh.fillStyle=headTone;mh.fill();mh.save();mh.clip();
for(let i=0;i<160;i++){
 const x=24+mr()*33,y=12+mr()*24;
 mh.fillStyle=x<47?(i%2?'#211d1e87':'#da754a87'):(i%3?'#fbcd966f':'#fff5ceba');
 mh.fillRect(x,y,.4+mr()*2,.4+mr()*1.3);
}
mh.restore();
const makeSet=(n,seed,fn)=>{const r=rng(seed);return Array.from({length:n},(_,i)=>fn(r,i))};
const plume=makeSet(17,34253,(r,i)=>({delay:.06+i*.095+r()*.16,vx:(r()-.47)*(27+i*3.1),vy:26+r()*37,w:31+r()*63,h:19+r()*29,a:.38+r()*.31,tile:i%4}));
const blast=makeSet(12,42112,(r,i)=>({offset:(i/11-.5)*140,vx:(i/11-.5)*170,vy:4+r()*14,w:45+r()*48,h:16+r()*14,a:.44+r()*.20,tile:(i+2)%4}));
const sparks=makeSet(20,51221,(r,i)=>({vx:(r()-.45)*209,vy:-19-r()*124,delay:r()*.42,s:2.4+r()*4,streak:3+r()*8}));
const flareBand=make(640,170),flareCtx=flareBand.getContext('2d');
const band=flareCtx.createLinearGradient(0,0,0,170);
band.addColorStop(0,'#ffc39900');band.addColorStop(.53,'#ffb476b2');band.addColorStop(1,'#d6805100');
flareCtx.fillStyle=band;flareCtx.fillRect(0,0,640,170);
const bandEdges=flareCtx.createLinearGradient(0,0,640,0);
for(const [x,a] of [[0,0],[.18,.16],[.48,.86],[.66,1],[.84,.64],[1,0]])bandEdges.addColorStop(x,'rgba(255,255,255,'+a+')');
flareCtx.globalCompositeOperation='destination-in';flareCtx.fillStyle=bandEdges;flareCtx.fillRect(0,0,640,170);
flareCtx.globalCompositeOperation='source-over';
// Each procedural texture is baked once. Noise erodes the silhouette and
// modulates its lit/shaded side, so overlapping smoke looks like atmosphere.
const v5Mix=(a,b,u)=>a+(b-a)*u;
function volumetricTiles(count,kind){
 const tiles=[],C=72;
 for(let i=0;i<count;i++){
  const c=make(C,C),q=c.getContext('2d'),img=q.createImageData(C,C),data=img.data,r=rng(25742+i*1163+kind*17);
  const oct=[5,9,16,30].map(n=>({n,a:Float32Array.from({length:n*n},r)}));
  const noise=(j,x,y)=>{
   const {n,a}=oct[j],u=cap(x)*(n-1),v=cap(y)*(n-1),ix=Math.floor(u),iy=Math.floor(v),fx=smooth(u-ix),fy=smooth(v-iy),jx=Math.min(n-1,ix+1),jy=Math.min(n-1,iy+1);
   return v5Mix(v5Mix(a[iy*n+ix],a[iy*n+jx],fx),v5Mix(a[jy*n+ix],a[jy*n+jx],fx),fy);
  };
  for(let y=0;y<C;y++)for(let x=0;x<C;x++){
   const ix=x/(C-1),iy=y/(C-1),xx=(ix-.5)*2,yy=(iy-.5)*2;
   const f=noise(0,ix,iy)*.48+noise(1,ix,iy)*.28+noise(2,ix,iy)*.16+noise(3,ix,iy)*.08,
    rad=Math.hypot(xx,yy),detail=noise(2,ix,iy)-.5,
    den=smooth((1.14-rad+(f-.5)*.8)*1.95)*(1-smooth((rad-.79)/.23));
   if(den<.002)continue;
   const grain=(noise(3,ix,iy)-.5)*12,
    light=cap(.49-.22*xx-.31*yy+(f-.5)*1.95+detail*.29);
   let rgb;
   if(kind===0)rgb=[26+light*94,35+light*104,47+light*112];
   else if(kind===1)rgb=[71+light*120,80+light*122,95+light*119];
   else if(kind===3)rgb=[119+light*131,136+light*117,155+light*99];
   else {
    const z=cap((light-.26)*1.38);rgb=[88+z*168,54+z*163,48+z*131];
   }
   const k=(y*C+x)*4;
   data[k]=rgb[0]+grain;data[k+1]=rgb[1]+grain;data[k+2]=rgb[2]+grain;
   data[k+3]=255*den*(kind===1?.59:kind===2?.86:kind===3?.79:.91);
  }
  q.putImageData(img,0,0);tiles.push(c);
 }
 return tiles;
}
const silver=volumetricTiles(6,1);

function at(u){
 const e=.71*u+.29*u*u,x=-36+(IX+36)*e;
 return [x,9+(x-74)*.157+(IY-9-(IX-74)*.157)*e**2.9];
}
const vaporSteps=makeSet(36,88715,(r,i)=>({lag:.018+(i+.39*r())*.0225,p:r()*6.28,spread:.88+r()*.29,k:i%7}));
const boreSeeds=makeSet(17,94511,(r,i)=>({lag:.003+i*.00435,side:(r()-.47)*2,heat:r(),phase:r()*6.28,k:i%4}));
const capillarySeeds=makeSet(12,99848,(r,i)=>({lag:.004+i*.00621,k:i%4,v:(r()-.45)*2,p:r()*6.28,w:.7+r()*.45}));
const wakeIce=volumetricTiles(5,3);
function billowAtlas(count,kind){
 const tiles=[],C=84;
 for(let i=0;i<count;i++){
  const c=make(C,C),q=c.getContext('2d'),img=q.createImageData(C,C),data=img.data,r=rng(63482+i*1193+kind*147);
  const lobes=Array.from({length:7},(_,j)=>{
   const a=j*r()*.89+j*.64,s=.18+r()*.28;return {x:Math.cos(a)*s,y:Math.sin(a)*s,radius:.28+r()*.31};
  });
  const octave=[5,10,19,30].map(n=>({n,a:Float32Array.from({length:n*n},r)}));
  const n2=(s,x,y)=>{
   const {n,a}=octave[s],u=cap(x)*(n-1),v=cap(y)*(n-1),ix=Math.floor(u),iy=Math.floor(v),fx=smooth(u-ix),fy=smooth(v-iy),jx=Math.min(n-1,ix+1),jy=Math.min(n-1,iy+1);
   return v5Mix(v5Mix(a[iy*n+ix],a[iy*n+jx],fx),v5Mix(a[jy*n+ix],a[jy*n+jx],fx),fy);
  };
  for(let y=0;y<C;y++)for(let x=0;x<C;x++){
   const ix=x/(C-1),iy=y/(C-1),xx=(ix-.5)*2,yy=(iy-.5)*2,R=Math.hypot(xx,yy);
   const v=n2(0,ix,iy)*.43+n2(1,ix,iy)*.30+n2(2,ix,iy)*.18+n2(3,ix,iy)*.09;
   let best=0,light=0;
   for(const p of lobes){
    const dx=(xx-p.x)/p.radius,dy=(yy-p.y)/p.radius,d=Math.hypot(dx,dy),s=(1.03-d)+(v-.48)*.68;
    if(s>best){
     best=s;
     light=cap(.48-.29*dx-.40*dy+Math.sqrt(Math.max(0,1-d*d))*.30+(v-.50)*.53);
    }
   }
   const shape=smooth(best*2.7)*(1-smooth((R-.89)/.11));
   if(shape<=.002)continue;
   const shade=cap((light-.09)*1.12+(n2(1,ix,iy)-.5)*.24);
   const surface=(n2(2,ix,.95*iy)-.5)*19+(n2(3,ix,iy)-.5)*6;
   let rgb;
   if(kind===0)rgb=[44+shade*121,52+shade*121,65+shade*117];
   else if(kind===1)rgb=[92+shade*126,104+shade*126,121+shade*119];
   else rgb=[81+shade*167,54+shade*145,53+shade*123];
   const k=(y*C+x)*4;
   data[k]=rgb[0]+surface;data[k+1]=rgb[1]+surface;data[k+2]=rgb[2]+surface;
   data[k+3]=255*shape*(kind===1?.93:kind===2?.94:.97);
  }
  q.putImageData(img,0,0);tiles.push(c);
 }
 return tiles;
}
const sootBillow=billowAtlas(7,0),slateBillow=billowAtlas(7,1),heatBillow=billowAtlas(5,2);

const plasma=[];
for(let i=0;i<4;i++){
 const c=make(94,23),q=c.getContext('2d'),r=rng(1411+i*457);
 for(let j=0;j<20;j++){
  const x=6+j*4+r()*2,y=11+Math.sin(j*.52+i)*2+(r()-.5)*1.8;
  const g=q.createRadialGradient(x-.35,y,0,x,y,4.7);
  g.addColorStop(0,j%4===0?'#fffef3d9':'#ffe6b1a1');
  g.addColorStop(.15,j%3===0?'#fff4d8c9':'#ffd78b9d');
  g.addColorStop(.50,'#feb55b55');g.addColorStop(1,'#ed916000');
  q.fillStyle=g;q.fillRect(x-5,y-5,10,10);
 }
 plasma.push(c);
}
const fineFleck=make(35,7),ff=fineFleck.getContext('2d'),gl=ff.createLinearGradient(0,0,35,0);
[[0,'#ffb88800'],[.47,'#ffd7a658'],[.83,'#fff6d8d1'],[.98,'#fffdfcee'],[1,'#fffef680']].forEach(([a,c])=>gl.addColorStop(a,c));
ff.fillStyle=gl;ff.beginPath();ff.moveTo(0,4);ff.quadraticCurveTo(32,0,35,3.8);ff.quadraticCurveTo(34,7,0,4);ff.fill();
const whiteGrain=make(32,12),wg=whiteGrain.getContext('2d');
const whiteGradient=wg.createLinearGradient(0,0,32,0);
whiteGradient.addColorStop(0,'#f2dfc000');whiteGradient.addColorStop(.51,'#fff0c860');whiteGradient.addColorStop(.88,'#fffbedf1');whiteGradient.addColorStop(1,'#ffffffcd');
wg.fillStyle=whiteGradient;
wg.beginPath();wg.moveTo(0,6);wg.bezierCurveTo(16,3,28,2.1,31,4);wg.quadraticCurveTo(34,7,30,8);wg.bezierCurveTo(22,9,8,7.3,0,6);wg.fill();


const hotAura=radial([[0,'#fff9e9c2'],[.23,'#ffe8b5a3'],[.52,'#ffba6f5c'],[1,'#ed814900']]);

let draws=0;
function blit(q,img,x,y,w,h,alpha=1){
 if(alpha<.006)return;
 q.globalAlpha=cap(alpha);q.drawImage(img,x-w/2,y-h/2,w,h);draws++;
}
function meteor(q,t,quietMode,onlySmoke=false){
 const f=cap((t-entry)/(hit-entry)); if(t<entry)return;
 const [x,y]=at(f),[a,b]=at(f-.035),angle=Math.atan2(y-b,x-a),step=quietMode?2:1,co=Math.cos(angle),si=Math.sin(angle);
 // Paint live positions from the very same parcel function baked at contact.
 for(let i=vaporSteps.length-1;i>=0;i-=step){
  const p=vaporSteps[i],past=f-p.lag;if(past<0)continue;
  const parcel=vaporParcel(past,t,p,angle);
  paintVaporParcel(q,i,p,parcel,parcel.x,parcel.y,quietMode);
 }
 if(onlySmoke)return;
 q.save();q.translate(x,y);q.rotate(angle);
 for(let i=boreSeeds.length-1;i>=0;i-=step){
  const p=boreSeeds[i],old=f-p.lag;if(old<0)continue;
  const [px,py]=at(old),ux=px-x,uy=py-y,u=ux*co+uy*si,v=-ux*si+uy*co,s=p.lag/.079;
  const off=p.side*(.54+5.9*s)+Math.sin(p.phase+t*7.1)*s;
  blit(q,plasma[p.k],u,v+off,18+s*15,2.1+3.4*s,(1-s)**.71*.82);
  if(i%3===0)blit(q,hotAura,u,v+off,16+s*11,5+s*6,(1-s)**1.17*.71);
 }
 for(let i=capillarySeeds.length-1;i>=0;i-=step){
  const p=capillarySeeds[i],old=f-p.lag;if(old<0)continue;
  const [px,py]=at(old),ux=px-x,uy=py-y,u=ux*co+uy*si,v=-ux*si+uy*co,s=p.lag/.101;
  const split=p.v*(.7+7.5*s**.77)+Math.sin(p.p+t*9.4)*s*2.7;
  blit(q,fineFleck,u,v+split,(5+18*s)*p.w,(.70+1.19*s)*p.w,(1-s)**.63*.94);
 }
 blit(q,hotAura,1,0,20+10*f,14+5*f,quietMode?.62:.87);
 blit(q,whiteGrain,-5.7,0,11,2.17,.92);
 blit(q,meteorHead,-1.7,0,13+10*f,8+6*f,1);
 q.restore();
}

function vaporParcel(past,t,p,angle){
 const [px,py]=at(past),s=p.lag/.83,u=past+s*.23;
 const a=Math.sin(u*19+1.3)*.51+Math.sin(u*38-.2)*.34+Math.sin(u*6.4+1)*.52;
 const wash=smooth(.41+.47*a),twist=past*13+2.7*Math.sin(past*16)+s*6.1+t*.15;
 const roll=(Math.sin(past*14+1)*7.8+Math.sin(past*26+1.2)*4.6)*(s+.2)*(.54+wash);
 const age=(1-s)**.52*smooth((p.lag+.035)/.115);
 if(angle===undefined){
  const u=cap((t-entry)/(hit-entry)),[x,y]=at(u),[xx,yy]=at(u-.035);angle=Math.atan2(y-yy,x-xx);
 }
 const co=Math.cos(angle),si=Math.sin(angle);
 const x1=px-si*roll+12*s*s,y1=py+co*roll-9*s;
 const w=(37+62*s)*p.spread,h=(11+69*s**.77)*(.67+.60*wash)*p.spread;
 const dx=Math.sin(twist)*(1+9*s)*s,dy=Math.cos(twist)*(2+9*s);
 return {s,w,h,x:x1,y:y1,dx,dy,age,wash,twist};
}
function paintVaporParcel(q,i,p,a,x,y,quietMode){
 const {s,w,h,dx,dy,age,wash,twist}=a;
 blit(q,slateBillow[(p.k+4)%7],x-dx*.4,y+dy*.39,w*1.40,h*1.21,age*.48);
 blit(q,sootBillow[p.k],x+dx*.5,y+h*.094,w*1.02,h*.98,age*(.66+.23*wash));
 blit(q,slateBillow[p.k],x-3+dx,y-h*(.16+.05*wash)+dy*.28,w*(.88+.20*wash),h*.88,
      age*(.70+.14*Math.sin(twist)));
 if(i%3===0&&!quietMode&&s>.20)
  blit(q,wakeIce[(p.k+2)%5],x-1-dx,y-h*.24,w*.88,h*.94,age*(.59+.19*wash));
}
function cacheCoastingWake(){
 return vaporSteps.map((p,i)=>{
  const a=vaporParcel(1-p.lag,hit,p),s=a.s;
  const w=Math.ceil(a.w*1.72+22),h=Math.ceil(a.h*1.70+13);
  function bake(quietMode){
   const tile=make(w,h);tile.getContext('2d').imageSmoothingQuality='high';
   paintVaporParcel(tile.getContext('2d'),i,p,a,w/2,h/2,quietMode);
   return tile;
  }
  const main=bake(false),quiet=i%6===0&&s>.20?bake(true):main;
  const r=rng(84311+i*955);
  const old=smooth(s),fresh=1-old;
  // Velocity is expressed in scene pixels per second. Old smoke has already
  // spread and follows the breeze; newer dense parcels resist it for longer.
  const vx=6+14*old+r()*8+(a.y/IY)*2,vy=-3-8*old-r()*6;
  const time=.70+1.44*fresh+r()*.34,delay=.10+.58*fresh+r()*.24;
  return {x:a.x,y:a.y,w,h,main,quiet,vx,vy,time,delay,
          gust:(1+r()*2.2)*(.60+old),spread:.13+old*.23+r()*.08,phase:r()*6.28,turn:(r()-.5)*.11};
 });
}
const coastingWake=cacheCoastingWake();
function wakeParcelAt(p,d){
 const u=cap((d-p.delay)/Math.max(.15,p.time-p.delay));
 const a=(1-smooth(u))**1.03;
 const gust=p.gust*(Math.sin(p.phase+d*1.76)-Math.sin(p.phase))*smooth(d/.38);
 const n=1+p.spread*(1-Math.exp(-d*.95));
 return {x:p.x+p.vx*d+gust,y:p.y+p.vy*d+gust*.43,n,a};
}
function advectWake(q,d,quietMode){
 if(d<0)return;
 const step=quietMode?2:1;
 for(let i=coastingWake.length-1;i>=0;i-=step){
  const p=coastingWake[i],v=wakeParcelAt(p,d);
  if(v.a<.004)continue;
  if(d>.14&&!quietMode&&Math.abs(p.turn)>.027){
   q.save();q.translate(v.x,v.y);q.rotate(p.turn*(1-Math.exp(-d)));
   blit(q,p.main,0,0,p.w*v.n,p.h*v.n,v.a);q.restore();
  }else{
   blit(q,quietMode?p.quiet:p.main,v.x,v.y,p.w*v.n,p.h*v.n,v.a);
  }
 }
}

const capsBack=[
 [-.76,.10,.95,.77,4],[-.44,-.45,1.04,.98,0],[-.12,-.66,1.18,1.03,5],
 [.27,-.55,1.21,.99,3],[.58,-.18,.97,.78,2],[.86,.19,.80,.62,6],
 [.13,-.86,.67,.67,1],[-.46,-.70,.57,.60,5],[.47,-.50,.65,.66,0]
];
const capsFace=[
 [-.85,.29,.80,.71,2],[-.60,.07,1.02,.91,4],[-.32,-.25,1.04,1.04,1],
 [.02,-.26,1.12,1.10,3],[.37,-.24,.88,.85,5],[.67,.02,.99,.85,6],
 [.90,.26,.72,.68,0],[-.46,.53,1.07,.72,1],[-.06,.53,1.22,.91,5],
 [.42,.46,1.0,.74,2],[-.20,.05,.68,.75,2],[.22,.13,.69,.76,1]
];
const neckPuffs=makeSet(17,530933,(r,i)=>({side:(r()-.5)*2,y:(i+r())/17,size:17+r()*15,drift:r()*6.28,k:i%7}));
const crownFringe=makeSet(11,417472,(r,i)=>({x:(i/10-.5)*1.95,y:-.39-r()*.51,s:11+r()*12,k:i%7,p:r()*6.28}));
const emberDust=makeSet(15,62231,(r,i)=>({x:(r()-.52)*2,y:r(),p:r()*6.28,s:.65+r()*2.2}));
const denseGround=makeSet(9,813413,(r,i)=>({x:(i/8-.5)*1.97,k:i%7,h:11+14*r(),w:20+r()*23}));
function mushroom(q,d,quietMode){
 const ad=smooth((d-.08)/.37);if(ad<.006)return;
 const u=smooth((d-.10)/1.44),h=46+10*u,top=IY-h*u-3;
 const cool=1-.50*smooth((d-.84)/1.45),t=Math.min(d,2.4),step=quietMode?2:1;
 // Back first: low rolling root vapour and a continuous shaded pillar.
 for(let i=0;i<denseGround.length;i+=step){
  const k=denseGround[i],dx=k.x*(10+27*u);
  blit(q,slateBillow[k.k],IX+dx,IY+2+rockSlope*dx,k.w*(.51+.91*u),
    k.h*(.50+.67*u),ad*(.52-.26*Math.abs(k.x)));
 }
 for(let i=0;i<neckPuffs.length;i+=step){
  const p=neckPuffs[i],v=p.y,swell=(.67+Math.sin(v*Math.PI)*.52+v*.49)*(.42+.70*u);
  const x=IX+p.side*(3+8*v)*u,y=IY+3-(IY-top)*(v*.91+.05);
  blit(q,sootBillow[p.k],x,y,p.size*swell*1.35,p.size*swell*1.63,ad*.98);
  if(i%2===0)blit(q,heatBillow[p.k%5],x+p.side*2,y+2,p.size*swell*.95,p.size*swell*1.39,ad*cool*.78);
  if(i%3===0)blit(q,slateBillow[(p.k+2)%7],x-4-p.side*3,y-3,p.size*swell*.93,p.size*swell*1.20,ad*.82);
 }
 const w=17+44*u,h2=9+13*u,ws=24+41*u,hs=18+31*u;
 for(let i=0;i<capsBack.length;i+=step){
  const [dx,dy,lw,lh,k]=capsBack[i],p=t*2.7+i*.62;
  const x=IX+dx*w+.8*u*Math.cos(p),y=top+dy*h2+1.6*u*Math.sin(p);
  blit(q,sootBillow[k],x,y,ws*lw,hs*lh,ad);
  if(i%2===0)blit(q,slateBillow[(k+3)%7],x-3,y-3,ws*lw*.85,hs*lh*.87,ad*.73);
 }
 // Heat pockets light the creases in the canopy rather than making a band.
 for(const i of [1,3,6,7,9]){
  if(quietMode&&i===7)continue;
  const [dx,dy,lw,lh,k]=capsFace[i],x=IX+dx*w*.92,y=top+dy*h2+4+5*u;
  blit(q,heatBillow[k%5],x,y,ws*lw*.89,hs*lh*.90,ad*cool*(.78+(i%3)*.10));
 }
 for(let i=0;i<capsFace.length;i+=step){
  const [dx,dy,lw,lh,k]=capsFace[i],p=t*2.7+i*.84;
  const x=IX+dx*w+.72*u*Math.cos(p),y=top+dy*h2+2.6*u*Math.sin(p);
  blit(q,sootBillow[(k+2)%7],x+1,y+1,ws*lw,hs*lh,ad*(i>6?.81:.93));
  if(i<7||i%3===0)
   blit(q,slateBillow[k],x-4,y-4,ws*lw*.93,hs*lh*.88,ad*(.78-.18*Math.max(0,dy)));
  if(i>6&&i%2===0)blit(q,heatBillow[k%5],x+4,y+3,ws*lw*.44,hs*lh*.49,ad*cool*.78);
 }
 for(let i=0;i<crownFringe.length;i+=step){
  const p=crownFringe[i],x=IX+p.x*w+1.5*Math.cos(t*2.3+p.p)*u,y=top+p.y*h2+Math.sin(t*2+p.p)*1.9*u;
  blit(q,slateBillow[p.k],x,y,p.s*(.56+.72*u),p.s*(.49+.72*u),ad*.83);
 }
 for(let i=0;i<emberDust.length;i+=step){
  const p=emberDust[i],f=p.y*u,x=IX+p.x*(5+f*10)+3*Math.sin(p.p+t*4),y=IY-2-f*(IY-top)*.90;
  blit(q,mote,x,y,p.s,p.s,ad*cool*(1-p.y*.6)*.79);
 }
}

const waveBeg=0,waveArrive=1.38;
const frontTiles=[];
for(let i=0;i<6;i++){
 const c=make(144,70),q=c.getContext('2d'),r=rng(41331+i*7931);
 for(let j=0;j<21;j++){
  const x=72+(r()-.5)*95,y=38+(r()-.5)*24,
   s=9+r()*21,g=q.createRadialGradient(x-.06*s,y+.10*s,0,x,y,s);
  g.addColorStop(0,j%3===0?'#fff5dcc9':j%3===1?'#e1c4a0b7':'#dad3c4a4');
  g.addColorStop(.38,j%3===0?'#ead4b6a1':j%3===1?'#caa989a1':'#c5b7a09d');
  g.addColorStop(.74,'#b49d8354');g.addColorStop(1,'#b49d8300');
  q.fillStyle=g;q.fillRect(x-s,y-s,2*s,2*s);
 }
 frontTiles.push(c);
}
const frontSeeds=makeSet(31,522612,(r,i)=>({u:(i-15)/15,jitter:r()*2-1,w:.77+r()*.45,v:.73+r()*.54,sh:r()*6.28,k:i%6}));
// Depth of the dust belt behind the crest; cached at a modest resolution.
const waveWake=make(384,132);
{
 const q=waveWake.getContext('2d'),im=q.createImageData(384,132),p=im.data,r=rng(7039);
 const grid=Array.from({length:20*10},r);
 const get=(x,y)=>grid[y*20+x];
 const noise=(x,y)=>{
  const gx=x*18,gy=y*8,i=Math.floor(gx),j=Math.floor(gy),u=smooth(gx-i),v=smooth(gy-j);
  const a=get(i,j)+(get(i+1,j)-get(i,j))*u,b=get(i,j+1)+(get(i+1,j+1)-get(i,j+1))*u;
  return a+(b-a)*v;
 };
 for(let y=0;y<132;y++)for(let x=0;x<384;x++){
  const u=x/383,v=y/131,n=noise(u,v),center=.73+.04*Math.cos(u*6.28)+.024*Math.sin(u*19),
   d=(v-center-.08*(n-.5))/(v<center?.62:.22),a=(1-smooth(Math.abs(d)))*
    smooth(u/.15)*smooth((1-u)/.15)*(.23+.39*n);
  const j=(y*384+x)*4,k=cap(v*1.16);
  p[j]=120+90*k+n*18;p[j+1]=130+54*k+n*17;p[j+2]=123+27*k+n*17;p[j+3]=255*a;
 }
 q.putImageData(im,0,0);
}
function waveProjection(d){
 const p=cap((d-waveBeg)/(waveArrive-waveBeg));
 return {p,cx:IX+(W*.53-IX)*p**1.21,cy:IY+H*.87*p**1.16,radius:8+W*.80*p**.91,depth:3+H*.083*p};
}
function towardCamera(q,d,quietMode){
 if(d<waveBeg||d>waveArrive+.31)return;
 const {p,cx,cy,radius,depth}=waveProjection(d);
 const vanish=1-smooth((d-waveArrive)/.31),scale=.07+.93*p**1.42;
 const alpha=(.56+.43*smooth(p/.34))*vanish*(quietMode?.52:.94);
 if(alpha<=.005)return;
 // The first crest is a compressed rim attached to the rock face at (IX,IY).
 if(d<.19){
  const swell=smooth(d/.19),rise=2+7*swell,tint=(1-swell)*.77;
  blit(q,frontTiles[2],IX,IY+rise,23+96*swell,7+15*swell,tint);
  blit(q,rockGlow,IX,IY+rise*.41,17+50*swell,5+7*swell,tint*.50);
 }
 const Y=(x)=>cy-depth*(x*x)+smooth(p/.16)*(Math.sin(x*11+d*5)*(2+8*scale)+Math.sin(x*23+d*3)*3.2*scale);
 const step=p<.13?5:quietMode?2:1,band=16+scale*94;
 // A long shallow blanket softens into clear air behind the wave; the dense
 // crest is a much smaller part of the footprint than the fading dust.
 if(p>.055){
  const u=smooth((p-.055)/.19),wide=radius*2.35,tall=32+227*scale;
  blit(q,waveWake,cx,cy-tall*.265,wide,tall,alpha*u*(quietMode?.62:1));
 }
 // First pass: cool low dust falling back behind the sharply lit edge.
 for(let i=0;i<frontSeeds.length;i+=step){
  const z=frontSeeds[i],x=cx+z.u*radius,y=Y(z.u)-band*.74+z.jitter*depth*.24;
  const w=(25+132*scale)*z.w,h=(10+104*scale)*z.v;
  if(x+w*.52<0||x-w*.52>W||y-h*.52>H)continue;
  const endFade=1-smooth((Math.abs(z.u)-.65)/.4);
  blit(q,silver[z.k],x,y,w*1.56,h*1.29,alpha*endFade*.52);
  if(i%3===0)blit(q,frontTiles[(z.k+2)%6],x,y-h*.35,w*1.82,h*1.60,alpha*endFade*.22);
 }
 // The front throws a bright ragged crest toward the camera. It widens
 // in projection and rolls down the ground instead of growing in place.
 for(let i=0;i<frontSeeds.length;i+=step){
  const z=frontSeeds[i],x=cx+z.u*radius,y=Y(z.u)+z.jitter*depth*.13;
  const w=(22+155*scale)*z.w,h=(12+104*scale)*z.v;
  if(x+w*.54<0||x-w*.54>W||y-h*.58>H)continue;
  const endFade=1-smooth((Math.abs(z.u)-.70)/.34);
  blit(q,frontTiles[z.k],x,y,w,h,alpha*endFade*.79);
  if(i%3===1 && !quietMode)
   blit(q,frontTiles[(z.k+3)%6],x+5*z.jitter,y+h*.12,w*.90,h*.62,alpha*endFade*.65);
 }
}

function whiteout(d){
 const exposureBeg=.97;
 if(d<exposureBeg)return 0;
 if(d<2.73)return smooth((d-exposureBeg)/(2.73-exposureBeg))**.75;
 if(d<3.25)return 1;
 return 1-smooth((d-3.25)/1.00);
}
function impact(q,d,quietMode){
 
 const hot=1-smooth(d/.77);
 if(hot>.01){
  blit(q,flareBand,IX,IY-.03*H,W*.84,H*.30,hot*(quietMode?.23:.49));
  blit(q,halo,IX,IY,140+d*275,115+d*165,hot*(quietMode?.50:.93));
  blit(q,rockGlow,IX,IY,34+d*106,29+d*79,hot);
  // The initial light remains local; the later whiteout is one smooth exposure transition.
 }
 const lift=smooth(d/.81);
 for(const p of blast){
  const u=cap(d/3.6),life=Math.sin(Math.PI*u)**.65;
  blit(q,dust[p.tile],IX+p.offset*(.15+.66*lift)+p.vx*u*.60,IY+p.vy*u + rockSlope*(p.offset*(.15+.66*lift)+p.vx*u*.60),
   p.w*(.38+u*.88),p.h*(.50+u*.58),p.a*.53*life*(quietMode?.56:1));
 }
 for(const p of plume){
  const v=d-p.delay;if(v<0)continue;
  const u=cap(v/4.55),alpha=p.a*smooth(v/.55)*(1-.67*smooth((v-2.7)/2.3));
  const size=.34+1.01*Math.sqrt(u),x=IX+p.vx*(u+u*u*.72),y=IY-4-p.vy*(u*1.83)+u*u*5;
  blit(q,dust[p.tile],x,y,p.w*size,p.h*size,alpha*(quietMode?.30:.40));
 }
 if(!quietMode)for(const p of sparks){
  const v=d-p.delay;
  if(v<0||v>1.31)continue;
  const x=IX+p.vx*v,y=IY+p.vy*v+49*v*v;
  if(y>IY+4)continue;
  blit(q,mote,x,y,p.s,p.s,(1-v/1.31)*.8);
 }
 mushroom(q,d,quietMode);

}

bakeMountainCut();
const craterNight=make(crater.width,crater.height),cn=craterNight.getContext('2d');
cn.drawImage(crater,0,0);
cn.globalCompositeOperation='source-atop';cn.fillStyle='#0c15289d';
cn.fillRect(0,0,craterNight.width,craterNight.height);
function validDimensions(width,height){
 return Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0;
}
function paint(ctx,opt){
 const {elapsed,width=W,height=H,reduced=false}=opt;
 if(!ctx||!validDimensions(width,height)||!Number.isFinite(elapsed)||elapsed<entry||elapsed>=end)return 0;
 const d=elapsed-hit;
 draws=0;ctx.save();
 try{
  ctx.scale(width/W,height/H);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  if(d<0)meteor(ctx,elapsed,reduced);
  else if(elapsed<resetAt){
   advectWake(ctx,d,reduced);impact(ctx,d,reduced);towardCamera(ctx,d,reduced);
  }
  const light=whiteout(d);
  if(light>.001){
   ctx.globalAlpha=light*(reduced?.49:1);
   ctx.fillStyle=reduced?'#e7d4be':'#fff8e6';ctx.fillRect(0,0,W,H);draws++;
  }
 }finally{ctx.restore()}
 return draws;
}
function paintCrater(ctx,opt){
 const {width=W,height=H,night=false,opacity=1}=opt;
 if(!ctx||!validDimensions(width,height)||!Number.isFinite(opacity)||opacity<=0)return 0;
 ctx.save();
 try{
  ctx.scale(width/W,height/H);ctx.globalCompositeOperation='source-over';
  ctx.globalAlpha=cap(opacity);
  const x=IX-cutW/2,y=IY+2-cutH/2;
  const dark=cap(night===true?1:Number(night)||0);
  if(dark>.995){ctx.drawImage(craterNight,x,y,cutW,cutH);return 1}
  ctx.drawImage(crater,x,y,cutW,cutH);
  if(dark>.005){
   ctx.globalAlpha=cap(opacity)*dark;
   ctx.drawImage(craterNight,x,y,cutW,cutH);
  }
  return dark>.005?2:1;
 }finally{ctx.restore()}
}
return {paint,paintCrater};
}
function prepare(){
 if(!assets)assets=makeRenderer();
 return true;
}
function paint(ctx,opt={}){
 const elapsed=opt.elapsed;
 if(!ctx||!Number.isFinite(elapsed)||elapsed<timeline.entry||elapsed>=timeline.duration)return 0;
 prepare();
 return assets.paint(ctx,opt);
}
function paintCrater(ctx,opt={}){
 if(!ctx||opt.opacity===0)return 0;
 prepare();
 return assets.paintCrater(ctx,opt);
}
root.IskraMeteorImpact=Object.freeze({timeline,prepare,paint,paintCrater});
})(globalThis);
