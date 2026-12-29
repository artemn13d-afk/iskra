/* ISKRA_TIME_MIRAGE_V1 — a ten-second, silent apparition, not a railway unlock. */
window.iskraTimeMirage=(()=>{
 const NAME='Мираж времени',LORE='В ясную летнюю ночь полнолуния над поляной проступили призрачные рельсы. Беззвучный паровоз с вагонами промчался мимо и растворился в воздухе. Будущее на миг коснулось прошлого.';
 const WITNESS='Испуганный житель',WITNESS_LORE='Ночью я видел огромного призрачного зверя! Сквозь него виднелись деревья. Из головы валил дым, под брюхом вращались большие круги, а за собой он тянул целую вереницу хижин. Они двигались по двум блестящим полосам, а потом растаяли в воздухе…';
 const witnessWords={
 en:['Frightened villager','At night I saw a huge ghostly beast! I could see trees through it. Smoke poured from its head, great circles spun beneath its belly, and it pulled a whole string of huts behind it. They moved along two shining strips, then melted into the air…'],
 tr:['Korkmuş köylü','Gece kocaman hayalet gibi bir yaratık gördüm! İçinden ağaçları görebiliyordum. Başından duman çıkıyor, karnının altında büyük daireler dönüyor, arkasında bir dizi kulübe çekiyordu. İki parlak şerit üzerinde ilerlediler, sonra havada eriyip gittiler…'],
 de:['Verängstigter Dorfbewohner','Nachts sah ich ein riesiges geisterhaftes Untier! Ich konnte die Bäume durch es hindurch sehen. Rauch quoll aus seinem Kopf, unter seinem Bauch drehten sich große Kreise, und es zog eine ganze Reihe Hütten hinter sich her. Sie bewegten sich auf zwei glänzenden Streifen und lösten sich dann in Luft auf…'],
 fr:['Villageois effrayé','Cette nuit, j’ai vu une énorme bête fantomatique ! On distinguait les arbres à travers elle. De la fumée jaillissait de sa tête, de grands cercles tournaient sous son ventre et elle traînait toute une file de huttes. Elles glissaient sur deux bandes brillantes, puis se sont dissipées dans l’air…'],
 it:['Abitante spaventato','Di notte ho visto un’enorme bestia spettrale! Si vedevano gli alberi attraverso il suo corpo. Dalla testa usciva fumo, sotto il ventre giravano grandi cerchi e trascinava un’intera fila di capanne. Si muovevano su due strisce lucenti, poi si sono dissolte nell’aria…'],
 zh:['惊恐的村民','昨夜我看见一头巨大的幽灵怪兽！透过它能看见树林。它的头上冒着烟，肚子下面转动着几个大圆盘，身后拖着一长串屋子。它们沿着两道闪亮的长条移动，然后在空气中消散了……']
 };
 const words={
 en:['Mirage of Time','On a clear summer full-moon night, ghostly rails appeared across the clearing. A silent steam train passed and dissolved into the air. For a moment, the future touched the past.'],
 tr:['Zaman Serabı','Açık bir yaz dolunay gecesinde açıklıkta hayalet raylar belirdi. Sessiz bir buharlı tren vagonlarıyla geçip havada kayboldu. Gelecek bir anlığına geçmişe dokundu.'],
 de:['Fata Morgana der Zeit','In einer klaren sommerlichen Vollmondnacht erschienen geisterhafte Gleise auf der Lichtung. Ein lautloser Dampfzug fuhr vorbei und löste sich in Luft auf. Für einen Augenblick berührte die Zukunft die Vergangenheit.'],
 fr:['Mirage du temps','Par une nuit d’été claire et de pleine lune, des rails fantomatiques apparurent dans la clairière. Un train à vapeur silencieux passa et se dissipa. Un instant, l’avenir effleura le passé.'],
 it:['Miraggio del tempo','In una limpida notte d’estate con la luna piena, nella radura apparvero binari spettrali. Un treno a vapore silenzioso passò e svanì nell’aria. Per un istante il futuro sfiorò il passato.'],
 zh:['时光蜃景','在晴朗的夏日满月之夜，林间空地浮现出幽灵般的铁轨。一列无声的蒸汽火车驶过，消散于空气中。未来与过去在这一刻相遇。']
 };
 const DURATION=10,START=[109*400/864,340*340/603],END=[263*400/864,259*340/603],DX=END[0]-START[0],DY=END[1]-START[1],L=Math.hypot(DX,DY),ux=DX/L,uy=DY/L,ox=-uy,oy=ux;
 const OFFSETS=[0,22.5,45,67.5],HEAD=L+OFFSETS.at(-1),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const pAt=d=>[START[0]+ux*d,START[1]+uy*d],edge=d=>smooth(d/11)*smooth((L-d)/11);
 const envelope=(age,life)=>smooth(age/1.1)*smooth(life/1.35);
 let image=null,rails=null;
 function installText(tales,lore){tales[15]=NAME;lore[15]=LORE;const i=window.IskraI18n,row=words[i?.lang];if(row)i.install({[NAME]:row[0],[LORE]:row[1],[WITNESS]:witnessWords[i.lang][0],[WITNESS_LORE]:witnessWords[i.lang][1]});}
 function warm(){if(image)return;image=new Image();image.src='./time-mirage-rail64.webp?v=1';}
 function ready(){warm();return image.complete&&image.naturalWidth===2048&&image.naturalHeight===960;}
 function art(large=false){return '<span class="mystic-art'+(large?' mystic-art-large time-mirage-card':'')+'"'+(large?' style="display:block;float:none;width:100%;height:auto;margin:0 0 8px;max-height:42vh"':'')+'><img alt="'+window.IskraI18n.t(NAME)+'" src="./time-mirage-card-v1.webp?v=4" style="width:100%;height:auto;max-height:'+(large?'42vh':'100%')+';object-fit:contain;display:block;margin:auto"></span>'}
 function eligible(){return epoch===0&&s.c.world===0&&climate()===1&&night()&&lunarPhase()===4&&visualWeatherTarget()===0&&!activeFirstIce()&&!eventAt(clockNow())&&!window.iskraNordostPrelude?.()&&!window.iskraDryThunder?.();}
 function spawn(){if(!ready())return null;return {i:15,age:0,life:DURATION,frameAt:performance.now(),x:START[0],y:START[1],w:31,h:16}}
 function step(a,dt){a.age+=dt;a.frameAt=performance.now();}
 function phase(a){const extra=Math.min(.30,Math.max(0,(performance.now()-a.frameAt)/1000));const age=Math.min(DURATION,a.age+extra);return {age,life:Math.max(0,a.life-extra)}}
 function carsAt(age,life=DURATION-age){
  const show=envelope(age,life),lead=HEAD*clamp(age/DURATION);
  return OFFSETS.map((off,i)=>{const d=lead-off,[x,y]=pAt(d),size=(23-7*clamp((y-START[1])/DY))*(i?1.40:1.78);return {i,d,x,y,size,alpha:show*edge(d)}}).filter(p=>p.d>0&&p.d<L&&p.alpha>.004);
 }
 function railGeometry(){
  if(rails)return rails;
  const lines=Array.from({length:8},()=>new Path2D()),ties=Array.from({length:8},()=>new Path2D());
  for(let d=0;d<L;d+=3){const q=Math.min(L,d+3),k=Math.min(7,Math.floor(edge((d+q)*.5)*8)),[x,y]=pAt(d),[u,v]=pAt(q);
   for(const sign of [-1,1]){lines[k].moveTo(x+ox*2.15*sign,y+oy*2.15*sign);lines[k].lineTo(u+ox*2.15*sign,v+oy*2.15*sign)}
   if(Math.floor(d/3)%2===0){ties[k].moveTo(x-ox*3.35,y-oy*3.35);ties[k].lineTo(x+ox*3.35,y+oy*3.35)}
  }return rails={lines,ties}
 }
 function paintRails(show){
  if(show<.004)return;const {lines,ties}=railGeometry(),a=ctx.globalAlpha;
  ctx.save();ctx.lineCap='round';ctx.lineWidth=.68;
  for(let i=1;i<8;i++){const f=(i+.5)/8;ctx.globalAlpha=a*show*f*.60;ctx.strokeStyle='#c0d8e6';ctx.stroke(lines[i]);ctx.globalAlpha=a*show*f*.35;ctx.strokeStyle='#99b8c5';ctx.stroke(ties[i]);}
  ctx.restore()
 }
 // The original GitHub rail-yaw atlas is repacked losslessly in layout: 2 types,
 // 64 native views each. Match its convention (0 north, 16 east, 32 south).
 function facing(){const f=(Math.atan2(DX*1536/400,-DY*1024/340/.47)*32/Math.PI+64)%64;return Math.round(f)%64}
 const ghostTiles=new Map();
 function railTile(type,f){
  const key=type*64+f;if(ghostTiles.has(key))return ghostTiles.get(key);
  const art=document.createElement('canvas'),shade=document.createElement('canvas');art.width=shade.width=128;art.height=shade.height=112;
  const q=art.getContext('2d'),m=shade.getContext('2d'),sx=(f%16)*128,sy=(type*4+(f>>4))*112;
  q.filter='grayscale(1) brightness(1.40)';q.drawImage(image,sx,sy,128,112,0,0,128,112);q.filter='none';
  q.globalCompositeOperation='source-atop';q.fillStyle='rgba(166,213,239,.22)';q.fillRect(0,0,128,112);
  m.drawImage(image,sx,sy,128,112,0,0,128,112);m.globalCompositeOperation='source-in';m.fillStyle='#192837';m.fillRect(0,0,128,112);
  const tile={art,shade};if(ghostTiles.size>=8)ghostTiles.delete(ghostTiles.keys().next().value);ghostTiles.set(key,tile);return tile;
 }
 function groundShadow(p,f,moon){
  const z=p.size/110,tile=railTile(p.i?1:0,f),dx=Math.max(-9,Math.min(9,(p.x-moon.x)*.04)),dy=Math.max(2.5,Math.min(7,(p.y-moon.y)*.035));
  ctx.save();ctx.globalAlpha*=p.alpha*.38;ctx.translate(p.x+dx,p.y+dy);ctx.scale(aspect,1);
  ctx.drawImage(tile.shade,-64*z,-13*z,128*z,30*z);ctx.restore();
 }
 function paintCar(p,f,age){
  const z=p.size/110,tile=railTile(p.i?1:0,f);
  ctx.save();const incoming=ctx.globalAlpha;ctx.globalCompositeOperation='source-over';ctx.translate(p.x,p.y);ctx.scale(aspect,1);
  ctx.globalAlpha=incoming*p.alpha*.58;ctx.drawImage(tile.art,-64*z,-75*z,128*z,112*z);
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=incoming*p.alpha*.45;ctx.drawImage(tile.art,-64*z,-75*z,128*z,112*z);
  ctx.restore();
  if(!p.i){ctx.save();ctx.globalCompositeOperation='lighter';const base=ctx.globalAlpha*p.alpha;
   const hx=p.x+ux*p.size*.23,hy=p.y+uy*p.size*.23-p.size*.38;
   for(let j=6;j>=0;j--){const a=(age*.63+j/7)%1,sz=(14+51*a)*z,x=hx-ux*a*14,y=hy-uy*a*14-a*16;
    ctx.globalAlpha=base*.95*smooth(a/.12)*(1-a)**.7;ctx.drawImage(image,0,896,64,64,x-sz/2,y-sz*.6,sz,sz)}
   ctx.restore();
  }
 }
 function queue(add,a){
  if(a?.i!==15||!ready())return;
  const {age,life}=phase(a),show=envelope(age,life);if(show<.004)return;
  paintRails(show);
  const cars=carsAt(age,life),g=facing(),moon=skyObjectPose().moon;
  // Ground plane precedes depth queue, so trees and houses occlude shadows.
  for(const p of cars)groundShadow(p,g,moon);
  for(const p of cars)add(p.y,'time-mirage-car-'+p.i,()=>paintCar(p,g,age),2);
  if(cars.length){a.x=cars[0].x;a.y=cars[0].y;}
 }
 function hit(a,x,y){if(a?.i!==15)return false;const {age,life}=phase(a);
  return carsAt(age,life).some(p=>p.alpha>.18&&Math.abs(x-p.x)<p.size*.61*Math.max(1,aspect)&&y>=p.y-p.size*.70&&y<=p.y+4)
 }
 // Unclaimed apparition leaves an eyewitness, not a second collectible.
 // Run/era scoped, persisted independently of climate/time changes.
 let witness=null,witnessOwner=null,witnessRun=-1,witnessEra=-1,witnessGen=null,witnessReady=false;
 const witnessKey=()=> 'iskraTimeMirageWitnessV1:'+generation;
 const validWitness=()=>epoch===0&&s.c.world===0;
 function syncWitness(){
  if(!validWitness()){
   if(witnessEra!==epoch||witnessOwner!==s.c||witnessRun!==s.c.runs||witnessGen!==generation){try{localStorage.removeItem(witnessKey())}catch{}}
   witness=null;witnessOwner=s.c;witnessRun=s.c.runs;witnessEra=epoch;witnessGen=generation;witnessReady=false;return;
  }
  if(witnessOwner===s.c&&witnessRun===s.c.runs&&witnessEra===epoch&&witnessGen===generation)return;
  witnessOwner=s.c;witnessRun=s.c.runs;witnessEra=epoch;witnessGen=generation;witness=null;witnessReady=false;
  try{const r=JSON.parse(localStorage.getItem(witnessKey())||'null');if(r&&r.run===witnessRun&&r.era===0&&Number.isFinite(r.from)&&Number.isFinite(r.x)&&Number.isFinite(r.y))witness=r;else localStorage.removeItem(witnessKey())}catch{}
 }
 function persistWitness(){try{if(witness)localStorage.setItem(witnessKey(),JSON.stringify(witness));else localStorage.removeItem(witnessKey())}catch{}}
 function nextDawn(now){let day=Math.floor(now/celestialDayMS)*celestialDayMS,from=day+seasonalSolarDay(now).rise*celestialDayMS;if(from<=now){day+=celestialDayMS;from=day+seasonalSolarDay(day).rise*celestialDayMS}return Math.round(from)}
 function missed(a){
  syncWitness();if(!validWitness()||a?.i!==15||a.age<.8||a.life>0||witness?.told||witness)return false;
  const now=clockNow(),[x,y]=pAt(L*.54);
  witness={run:s.c.runs,era:0,from:nextDawn(now),x,y:y+3,told:false,missedAt:now};
  persistWitness();firstStrip('idle',2);firstStrip('idle',3);return true;
 }
 function seen(){syncWitness();if(witness){witness=null;witnessReady=false;persistWitness()}}
 function witnessVisible(){
  syncWitness();return !!(validWitness()&&witness&&!witness.told&&clockNow()>=witness.from&&!night()&&!activeFirstIce());
 }
 // One cached speech badge for all witnesses; no canvas creation or text layout per frame.
 let witnessBadge=null;
 function witnessBadgeMetrics(x,y,h){return {x,y:y-h-5.0,rx:5.0*Math.max(.65,aspect),ry:5.0}}
 function drawWitnessBadge(x,y,h){
  if(!witnessBadge){
   const c=document.createElement('canvas');c.width=64;c.height=64;const q=c.getContext('2d');
   q.fillStyle='#2c2419';q.strokeStyle='#edc875';q.lineWidth=4;q.lineJoin='round';
   q.beginPath();q.moveTo(32,61);q.lineTo(24,51);q.arc(32,29,25,Math.PI*.61,Math.PI*2.39);q.lineTo(40,51);q.closePath();q.fill();q.stroke();
   q.fillStyle='#fff0b0';q.font='bold 34px Arial,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('!?',32,29);witnessBadge=c;
  }
  const b=witnessBadgeMetrics(x,y,h);ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(witnessBadge,b.x-b.rx,b.y-b.ry,b.rx*2,b.ry*2);ctx.restore();
 }
 function hitWitnessBadge(x,y,u,v,h){const b=witnessBadgeMetrics(u,v,h);return Math.abs(x-b.x)<=b.rx+2&&Math.abs(y-b.y)<=b.ry+2}
 function queueWitness(add){
  if(!witnessVisible())return;
  const r=witness,h=walkerSceneH(r.y);
  add(r.y,'time-mirage-witness',()=>{
   // The authentic idle animation stays at the ground contact. A nervous
   // turn between the two nearby views suggests the villager looking back.
   const t=performance.now()/1000,yaw=Math.sin(t*.85)>.35?24:16;
   witnessReady=!!firstPose('idle',yaw,r.x,r.y,h,Math.floor(t*13),aspect,true);
   if(witnessReady)drawWitnessBadge(r.x,r.y,h);
  },2);
 }
 function hitWitness(x,y){if(!witnessVisible()||!witnessReady)return false;const h=walkerSceneH(witness.y);return hitWitnessBadge(x,y,witness.x,witness.y,h)||(Math.abs(x-witness.x)<=h*.42*Math.max(1,aspect)+1&&y>=witness.y-h-2&&y<=witness.y+2)}
 function talk(){
  if(!witnessVisible()||!witnessReady)return false;
  witness.told=true;persistWitness();witnessReady=false;
  show(WITNESS,'<img src="./time-mirage-witness-card.webp?v=1" alt="'+(window.IskraI18n?.t?.(WITNESS)??WITNESS)+'" style="display:block;width:100%;height:auto;max-height:42vh;object-fit:contain;margin:0 auto 8px;border-radius:8px"><p>'+WITNESS_LORE+'</p>');return true;
 }
 function labWitness(){
  if(!window.iskraLabControls||!validWitness())return false;
  syncWitness();const [x,y]=pAt(L*.54);witness={run:s.c.runs,era:0,from:clockNow()-1,x,y:y+3,told:false,missedAt:clockNow()-1000};persistWitness();return true;
 }
 function witnessStatus(){syncWitness();return {witness:witness?{...witness}:null,visible:witnessVisible(),ready:witnessReady}}
 function status(a){const v=a?.i===15?phase(a):null;return {eligible:eligible(),ready:ready(),age:v?.age??null,cars:v?carsAt(v.age,v.life).length:0,pose:v?carsAt(v.age,v.life):null};}
 return {NAME,LORE,installText,warm,ready,art,eligible,spawn,step,queue,hit,status,carsAt,envelope,edge,START,END,DURATION,syncWitness,missed,seen,queueWitness,hitWitness,drawWitnessBadge,hitWitnessBadge,talk,labWitness,witnessStatus};
})();
