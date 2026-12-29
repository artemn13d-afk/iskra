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
 const OFFSETS=[0,16.5,33,49.5],HEAD=L+OFFSETS.at(-1),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const pAt=d=>[START[0]+ux*d,START[1]+uy*d],edge=d=>smooth(d/11)*smooth((L-d)/11);
 const envelope=(age,life)=>smooth(age/1.1)*smooth(life/1.35);
 let image=null,rails=null;
 function installText(tales,lore){tales[15]=NAME;lore[15]=LORE;const i=window.IskraI18n,row=words[i?.lang];if(row)i.install({[NAME]:row[0],[LORE]:row[1],[WITNESS]:witnessWords[i.lang][0],[WITNESS_LORE]:witnessWords[i.lang][1]});}
 function warm(){if(image)return;image=new Image();image.src='./time-mirage-v1.webp?v=1';}
 function ready(){warm();return image.complete&&image.naturalWidth===576&&image.naturalHeight===496;}
 function art(large=false){return '<span class="mystic-art'+(large?' mystic-art-large time-mirage-card':'')+'"'+(large?' style="display:block;float:none;width:100%;height:auto;margin:0 0 8px;max-height:42vh"':'')+'><img alt="'+window.IskraI18n.t(NAME)+'" src="./time-mirage-card-v1.webp?v=4" style="width:100%;height:auto;max-height:'+(large?'42vh':'100%')+';object-fit:contain;display:block;margin:auto"></span>'}
 function eligible(){return epoch===0&&s.c.world===0&&climate()===1&&night()&&lunarPhase()===4&&visualWeatherTarget()===0&&!activeFirstIce()&&!eventAt(clockNow())&&!window.iskraNordostPrelude?.()&&!window.iskraDryThunder?.();}
 function spawn(){if(!ready())return null;return {i:15,age:0,life:DURATION,frameAt:performance.now(),x:START[0],y:START[1],w:31,h:16}}
 function step(a,dt){a.age+=dt;a.frameAt=performance.now();}
 function phase(a){const extra=Math.min(.30,Math.max(0,(performance.now()-a.frameAt)/1000));const age=Math.min(DURATION,a.age+extra);return {age,life:Math.max(0,a.life-extra)}}
 function carsAt(age,life=DURATION-age){
  const show=envelope(age,life),lead=HEAD*clamp(age/DURATION);
  return OFFSETS.map((off,i)=>{const d=lead-off,[x,y]=pAt(d),size=23-7*clamp((y-START[1])/DY);return {i,d,x,y,size,alpha:show*edge(d)}}).filter(p=>p.d>0&&p.d<L&&p.alpha>.004);
 }
 function railGeometry(){
  if(rails)return rails;
  const lines=Array.from({length:8},()=>new Path2D()),ties=Array.from({length:8},()=>new Path2D());
  for(let d=0;d<L;d+=3){const q=Math.min(L,d+3),k=Math.min(7,Math.floor(edge((d+q)*.5)*8)),[x,y]=pAt(d),[u,v]=pAt(q);
   for(const sign of [-1,1]){lines[k].moveTo(x+ox*1.3*sign,y+oy*1.3*sign);lines[k].lineTo(u+ox*1.3*sign,v+oy*1.3*sign)}
   if(Math.floor(d/3)%2===0){ties[k].moveTo(x-ox*2.15,y-oy*2.15);ties[k].lineTo(x+ox*2.15,y+oy*2.15)}
  }return rails={lines,ties}
 }
 function paintRails(show){
  if(show<.004)return;const {lines,ties}=railGeometry(),a=ctx.globalAlpha;
  ctx.save();ctx.lineCap='round';ctx.lineWidth=.55;
  for(let i=1;i<8;i++){const f=(i+.5)/8;ctx.globalAlpha=a*show*f*.41;ctx.strokeStyle='#c0d8e6';ctx.stroke(lines[i]);ctx.globalAlpha=a*show*f*.23;ctx.strokeStyle='#99b8c5';ctx.stroke(ties[i]);}
  ctx.restore()
 }
 function facing(){const g=urbanRoadFacing(DX,DY,aspect);return {...g,col:g.face===1?2:g.face===3?1:0}}
 function groundShadow(p,g,moon){
  const z=p.size/141,row=p.i?1:0,alpha=p.alpha;
  // One cold compressed silhouette on the ground, thrown away from the
  // actual moon. No shadow painted on top of scenery or moving objects.
  const dx=Math.max(-9,Math.min(9,(p.x-moon.x)*.04)),dy=Math.max(2.5,Math.min(7,(p.y-moon.y)*.035));
  ctx.save();ctx.globalAlpha*=alpha*.42;ctx.translate(p.x+dx,p.y+dy);ctx.scale(aspect,1);ctx.transform(g.c,g.d,g.e,g.f,0,0);
  ctx.drawImage(image,g.col*192,288+row*72,192,72,-96*z,-15*z,192*z,35*z);ctx.restore()
 }
 function paintCar(p,g,age){
  const z=p.size/141,row=p.i?1:0;
  ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha*=p.alpha*.88;ctx.translate(p.x,p.y);ctx.scale(aspect,1);ctx.transform(g.c,g.d,g.e,g.f,0,0);
  ctx.drawImage(image,g.col*192,row*144,192,144,-96*z,-109*z,192*z,144*z);
  if(!p.i){const base=ctx.globalAlpha,hx=([149,143,151][g.col])-96,hy=([78,83,72][g.col])-109;
   for(let j=6;j>=0;j--){const f=(age*.63+j/7)%1,sz=(14+51*f)*z,x=hx*z-f*14,y=hy*z-f*16;
    ctx.globalAlpha=base*.66*smooth(f/.12)*(1-f)**.7;ctx.drawImage(image,0,432,64,64,x-sz/2,y-sz*.6,sz,sz)}
  }ctx.restore()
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
  return carsAt(age,life).some(p=>p.alpha>.18&&Math.abs(x-p.x)<p.size*.61*Math.max(1,aspect)&&y>=p.y-p.size*.60&&y<=p.y+3)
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
 function queueWitness(add){
  if(!witnessVisible())return;
  const r=witness,h=walkerSceneH(r.y);
  add(r.y,'time-mirage-witness',()=>{
   // The authentic idle animation stays at the ground contact. A nervous
   // turn between the two nearby views suggests the villager looking back.
   const t=performance.now()/1000,yaw=Math.sin(t*.85)>.35?24:16;
   witnessReady=!!firstPose('idle',yaw,r.x,r.y,h,Math.floor(t*13),aspect,true);
  },2);
 }
 function hitWitness(x,y){if(!witnessVisible()||!witnessReady)return false;const h=walkerSceneH(witness.y);return Math.abs(x-witness.x)<=h*.42*Math.max(1,aspect)+1&&y>=witness.y-h-2&&y<=witness.y+2}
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
 return {NAME,LORE,installText,warm,ready,art,eligible,spawn,step,queue,hit,status,carsAt,envelope,edge,START,END,DURATION,syncWitness,missed,seen,queueWitness,hitWitness,talk,labWitness,witnessStatus};
})();
