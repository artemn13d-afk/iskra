/* ISKRA_SHAMAN_V6: original event logic + approved adaptive V6 motion. Real game tap on contact. */
window.iskraShaman=(()=>{
 'use strict';
 const TITLE='По ту сторону мира',WITNESS='Испуганный очевидец',BASE='Больше ни одного гриба! Я видел нашу долину сверху, словно парил над миром. Вокруг были странные знаки.';
 const PC='А потом огромное страшное существо ткнуло меня чем-то, похожим на копьё без древка!',TOUCH='А потом огромное страшное существо ткнуло меня пальцем!',MISSED='Я не понимал, где нахожусь. Всё было совсем не так, как в нашей долине! Никогда больше не буду есть эти грибы.',WLORE='Я видел шамана прошлой ночью. Его глаза были закатаны, он смеялся, а костёр сам собой вспыхивал! Никогда прежде я не видел ничего подобного…';
 const translations={
 en:['Beyond the world','Frightened eyewitness','Never again will I eat those mushrooms! I saw our valley from above, as if I was floating over the world. Strange signs surrounded me.','Then a huge terrifying creature poked me with something like a spear without a shaft!','Then a huge terrifying creature poked me with its finger!','I could not understand where I was. Everything was so unlike our valley! Never again will I eat those mushrooms.','I saw the shaman last night. His eyes rolled back, he laughed, and the campfire flared up by itself! I have never seen anything like it…'],
 de:['Jenseits der Welt','Verängstigter Augenzeuge','Nie wieder esse ich diese Pilze! Ich sah unser Tal von oben, als würde ich über der Welt schweben. Überall waren seltsame Zeichen.','Dann stieß mich ein riesiges schreckliches Wesen mit etwas, das einem Speer ohne Schaft glich!','Dann stieß mich ein riesiges schreckliches Wesen mit seinem Finger!','Ich wusste nicht, wo ich war. Alles war so anders als in unserem Tal! Nie wieder esse ich diese Pilze.','Ich sah den Schamanen letzte Nacht. Seine Augen verdrehten sich, er lachte, und das Lagerfeuer loderte von selbst auf! So etwas habe ich noch nie gesehen…'],
 fr:['Au-delà du monde','Témoin effrayé','Plus jamais de ces champignons ! J’ai vu notre vallée d’en haut, comme si je flottais au-dessus du monde. Des signes étranges m’entouraient.','Puis une immense créature terrifiante m’a piqué avec quelque chose qui ressemblait à une lance sans manche !','Puis une immense créature terrifiante m’a touché du doigt !','Je ne comprenais pas où j’étais. Tout était si différent de notre vallée ! Plus jamais de ces champignons.','J’ai vu le chaman cette nuit. Ses yeux se révulsaient, il riait, et le feu s’embrasait tout seul ! Je n’ai jamais rien vu de pareil…'],
 it:['Oltre il mondo','Testimone spaventato','Mai più quei funghi! Ho visto la nostra valle dall’alto, come se fluttuassi sopra il mondo. Intorno c’erano strani segni.','Poi una creatura enorme e terribile mi ha toccato con qualcosa simile a una lancia senza asta!','Poi una creatura enorme e terribile mi ha toccato con il dito!','Non capivo dove fossi. Era tutto così diverso dalla nostra valle! Mai più quei funghi.','Ho visto lo sciamano la notte scorsa. Roteava gli occhi, rideva e il falò divampava da solo! Non ho mai visto niente di simile…'],
 tr:['Dünyanın ötesinde','Korkmuş tanık','Bir daha o mantarları asla yemeyeceğim! Dünyanın üzerinde süzülür gibi vadimizi yukarıdan gördüm. Etrafımda tuhaf işaretler vardı.','Sonra devasa korkunç bir yaratık beni sapsız mızrağa benzeyen bir şeyle dürttü!','Sonra devasa korkunç bir yaratık beni parmağıyla dürttü!','Nerede olduğumu anlayamadım. Her şey vadimizden çok farklıydı! Bir daha o mantarları asla yemeyeceğim.','Dün gece şamanı gördüm. Gözleri kaymıştı, gülüyordu ve kamp ateşi kendi kendine alevleniyordu! Daha önce böyle bir şey görmedim…'],
 zh:['世界之外','惊恐的目击者','我再也不吃那些蘑菇了！我仿佛漂浮在世界上方，从高处看见了我们的山谷。四周都是奇怪的符号。','接着，一个巨大的可怕生物用类似没有长柄的矛的东西戳了我！','接着，一个巨大的可怕生物用手指戳了我！','我不知道自己在哪里。一切都和我们的山谷完全不同！我再也不吃那些蘑菇了。','昨夜我看见了萨满。他翻着白眼大笑，篝火竟自己猛地燃旺！我从未见过这种事……']};
 const keys=[TITLE,WITNESS,BASE,PC,TOUCH,MISSED,WLORE],T=key=>window.IskraI18n?.t?.(key)||key;
 let translated='';function localize(){const i=window.IskraI18n;if(i?.lang===translated)return;translated=i?.lang||'ru';const r=translations[translated];if(r)i.install(Object.fromEntries(keys.map((k,n)=>[k,r[n]])))}
 const DAY=()=>Math.floor(clockNow()/celestialDayMS),part=()=>mapDayCycle().part,usable=()=>typeof booted!=='undefined'&&booted&&epoch===0&&s.c.world===0;
 const first=()=>usable()&&s.c.runs===0, eligible=()=>first()&&firstIceSources().every(i=>sourceOnField(i))&&s.sum>=earlyPrestigeEarnedTarget(0)*.8&&!activeFirstIce()&&!firstIceArmed()&&!archive()?.firstIce?.started&&!eventAt(clockNow())&&!activeFlood();
 const key=()=> 'iskraShamanV1:'+generation;
 const blank=()=>({run:s.c.runs,lastRoll:-1,ateDay:-1,phase:'fresh',dawn:-1,shamanTold:false,witnessTold:false,exercise:false,flashes:0,method:null,panelPending:false,lastExerciseDay:-1,exerciseStarted:0});
 let touchSeen=false;let state=null,owner=null,run=-1,gen=null,laboratory=false,lastCheck=-Infinity,lastInput=performance.now(),overField=false,play=null,raf=0,layer=null,cx=null,worldHits=[],pendingClick=null,visibleFrame=null,exerciseAt=-1;
 const images={meadow:null};const portraits={};function photoFile(kind){const suffix=['','-summer','-autumn','-winter'][calendarClimate()]||'';return 'shaman-'+kind+suffix+'-v1.webp'}function warmPortraits(){for(const kind of ['story','story-night','witness']){const file=photoFile(kind);if(!portraits[file]){const i=new Image();i.decoding='async';i.src='./'+file+'?v=1';portraits[file]=i}}}
 function persist(){if(!state)return;if(laboratory){if(layer){layer.dataset.phase=state.phase;layer.dataset.flashes=String(state.flashes);layer.dataset.method=state.method||'';layer.dataset.shamanLandings=JSON.stringify(state.labLandings||[]);layer.dataset.shamanLastFrame=String(state.labLandings?.at(-1)?.frame??'');layer.dataset.shamanLastGain=String(state.labLandings?.at(-1)?.gain??'')}return}try{localStorage.setItem(key(),JSON.stringify(state))}catch{}}
 function sync(){if(!usable()){if(play)stopOverlay();worldHits.length=0;return false}if(owner!==s.c||run!==s.c.runs||gen!==generation||!state){stopOverlay();owner=s.c;run=s.c.runs;gen=generation;state=blank();exerciseAt=-1;laboratory=false;try{let v=JSON.parse(localStorage.getItem(key())||'null');if(v&&v.run===run&&['fresh','eating','armed','active','missed','caught'].includes(v.phase))state={...state,...v}}catch{};if(state.phase==='active'){state.phase=state.method?'caught':'missed';state.panelPending=!!state.method;if(state.method){state.shamanTold=true;state.exercise=true}persist()}}return first()||laboratory}
 function load(k,file){if(images[k])return;const im=new Image();im.decoding='async';images[k]=im;im.src='./'+file+'?v=3'}
 function warm(){load('meadow','shaman-meadow-v1.webp')}
 const imgOK=im=>!!im?.complete&&im.naturalWidth>0;
 function canWatch(){if(document.visibilityState!=='visible'||!document.hasFocus()||navigatorOverlayOpen()||!booted||offlineTick)return false;const r=map.getBoundingClientRect();return r.width>80&&r.height>80&&(overField||touchSeen||matchMedia('(pointer:coarse)').matches)&&performance.now()-lastInput>=2000}
 const register=()=>{lastInput=performance.now()};
 function input(e){if(e.pointerType==='touch')touchSeen=true;if(!play){register();return}if(e.type==='pointerdown'){if(play.mode==='scare'||play.mode==='fade'){if(onSprite(e.clientX,e.clientY)){e.preventDefault();e.stopImmediatePropagation();pendingClick={id:e.pointerId,x:e.clientX,y:e.clientY,until:performance.now()+1300}}else register();return}if(!onSprite(e.clientX,e.clientY)){register();return}e.preventDefault();e.stopImmediatePropagation();pendingClick={id:e.pointerId,x:e.clientX,y:e.clientY,until:performance.now()+1300};catchShaman(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents?'touch':'pc');return}if(pendingClick&&performance.now()<pendingClick.until&&(e.pointerId===pendingClick.id||e.type==='click'&&Math.hypot(e.clientX-pendingClick.x,e.clientY-pendingClick.y)<35)){e.preventDefault();e.stopImmediatePropagation();if(e.type==='click')pendingClick=null}}
 document.addEventListener('pointermove',e=>{overField=e.target?.id==='map'},{passive:true});
 document.addEventListener('pointerdown',input,true);document.addEventListener('pointerup',e=>{if(pendingClick&&performance.now()<pendingClick.until&&e.pointerId===pendingClick.id){e.preventDefault();e.stopImmediatePropagation()}},true);document.addEventListener('click',e=>{if(pendingClick&&performance.now()<pendingClick.until&&Math.hypot(e.clientX-pendingClick.x,e.clientY-pendingClick.y)<35){e.preventDefault();e.stopImmediatePropagation();pendingClick=null}},true);document.addEventListener('keydown',register,{passive:true});window.addEventListener('blur',()=>{overField=false;register();if(play&&!laboratory)finishMiss()}, {passive:true});document.addEventListener('visibilitychange',()=>{register();if(document.hidden&&play&&!laboratory)finishMiss()});
 function nextDawn(){const d=DAY(),n=clockNow(),at=d*celestialDayMS+seasonalSolarDay(n).rise*celestialDayMS;return n>=at?d+1:d}
 function dayNight(){return part()==='night'}
 function check(){if(!sync())return;if(state.panelPending&&document.visibilityState==='visible'&&!navigatorOverlayOpen()&&!play){state.panelPending=false;persist();showStory(state.method,true);return}if(laboratory)return;if(!eligible())return;const p=part(),d=DAY();if(p==='evening'&&state.phase==='fresh'&&state.lastRoll!==d&&document.visibilityState==='visible'&&document.hasFocus()&&!offlineTick&&!navigatorOverlayOpen()){state.lastRoll=d;/* Only one rare draw per eligible evening, never every idle check. */if(Math.random()<.018){state.phase='eating';state.ateDay=d;state.eatAt=clockNow();warm();warmPortraits();warmMotion()}persist()}
  if(state.phase==='eating'&&clockNow()-(state.eatAt||0)>=4800){state.phase='armed';persist()}
  if(state.phase==='armed'&&dayNight()&&d>=state.ateDay&&d<=state.ateDay+1&&canWatch()&&ensureTop())begin();
  else if(['armed','eating'].includes(state.phase)&&d>state.ateDay&&p!=='night'){state.phase='fresh';releaseMotion();persist()}
 }
 // V6 motion pack contains the exact lossless, approved preview atlases. It
 // is fetched only for the rare shaman scene (never on regular game start).
 const motionMeta={"walk":{"start":0,"length":1051318,"w":1680,"h":1344,"scale":0.315,"count":20,"rects":[[0,0,336,336,-182,-145],[336,0,336,336,-182,-145],[672,0,336,336,-182,-145],[1008,0,336,336,-182,-145],[1344,11,329,325,-182,-134],[0,336,336,336,-182,-145],[336,336,336,336,-182,-145],[672,336,336,336,-182,-145],[1008,336,336,336,-182,-145],[1344,336,336,336,-182,-145],[0,672,336,336,-182,-145],[336,672,336,336,-182,-145],[672,672,336,336,-182,-145],[1008,672,336,336,-182,-145],[1344,672,336,336,-182,-145],[0,1008,336,336,-182,-145],[336,1008,336,336,-182,-145],[672,1008,336,336,-182,-145],[1008,1008,336,336,-182,-145],[1344,1008,336,336,-182,-145]],"sha256":"950f56b947bdaa3b60387f051ad941eddbdef08a4d3b9d6159734103ec87dba8"},"run":{"start":1051318,"length":1241476,"w":1920,"h":2048,"scale":0.315,"count":20,"rects":[[0,14,384,498,-188,-239],[384,5,384,507,-188,-248],[768,24,384,488,-188,-229],[1152,33,384,479,-188,-220],[1536,58,382,454,-188,-195],[0,512,384,512,-188,-253],[384,512,384,512,-188,-253],[768,512,384,512,-188,-253],[1152,512,384,512,-188,-253],[1536,512,362,512,-188,-253],[0,1024,384,512,-188,-253],[384,1024,384,512,-188,-253],[768,1024,384,512,-188,-253],[1152,1024,384,512,-188,-253],[1536,1024,375,512,-188,-253],[0,1537,384,511,-188,-252],[384,1536,384,512,-188,-253],[768,1536,384,512,-188,-253],[1152,1536,384,512,-188,-253],[1536,1536,379,487,-188,-253]],"sha256":"a0472c5b2d28b75c1be99f4f928345600e0acfe1c53d50905c8a4c056245e93a"},"jump":{"start":2292794,"length":1136960,"w":2688,"h":1536,"scale":0.385,"count":21,"rects":[[27,52,357,459,-165,-157],[384,50,384,462,-192,-159],[768,37,384,475,-192,-172],[1153,11,383,483,-191,-198],[1536,37,384,475,-192,-172],[1920,14,384,498,-192,-195],[2304,24,379,488,-192,-185],[0,512,384,512,-192,-209],[384,512,384,512,-192,-209],[768,512,384,512,-192,-209],[1152,513,384,511,-192,-208],[1536,512,384,512,-192,-209],[1920,512,384,512,-192,-209],[2304,512,384,512,-192,-209],[0,1024,384,512,-192,-209],[384,1024,384,512,-192,-209],[768,1024,384,512,-192,-209],[1152,1024,384,512,-192,-209],[1536,1024,384,512,-192,-209],[1920,1024,384,512,-192,-209],[2304,1024,384,512,-192,-209]],"sha256":"17fe08f69b78a5ffdb4f48db98df97e7e6a0974532271a4fab36a3f23763a8a1"},"turn":{"start":3429754,"length":698288,"w":1920,"h":1152,"scale":0.315,"count":13,"rects":[[0,12,384,372,-192,-158],[384,11,384,373,-192,-159],[768,18,384,366,-192,-152],[1152,18,384,366,-192,-152],[1536,11,377,373,-192,-159],[0,384,384,384,-192,-170],[384,384,384,384,-192,-170],[768,384,384,384,-192,-170],[1152,384,384,384,-192,-170],[1536,384,373,384,-192,-170],[0,768,384,384,-192,-170],[384,768,384,384,-192,-170],[768,768,384,384,-192,-170]],"sha256":"21e76cab9e0d6ea51226460dfa4c5ab9a87b1cd88f0361a78e0590742861a425"},"turn_ccw":{"start":4128042,"length":689776,"w":1920,"h":1152,"scale":0.315,"count":13,"rects":[[0,12,384,372,-192,-158],[384,11,384,373,-192,-159],[768,18,384,366,-192,-152],[1152,18,384,366,-192,-152],[1543,11,377,373,-185,-159],[0,384,384,384,-192,-170],[384,384,384,384,-192,-170],[768,384,384,384,-192,-170],[1152,384,384,384,-192,-170],[1547,384,373,384,-181,-170],[0,768,384,384,-192,-170],[384,768,384,384,-192,-170],[768,768,384,384,-192,-170]],"sha256":"9ba2e260e6b81c3d5910e7424ad7b624e908520c3e9a1add7da8d9a26c3f3745"},"inspect":{"start":4817818,"length":871434,"w":2240,"h":960,"scale":0.315,"count":21,"rects":[[27,11,293,309,-133,-143],[321,24,319,296,-159,-130],[640,10,320,310,-160,-144],[960,27,320,293,-160,-127],[1280,17,320,303,-160,-137],[1600,22,320,298,-160,-132],[1920,24,304,296,-160,-130],[0,320,320,320,-160,-154],[320,320,320,320,-160,-154],[640,320,320,320,-160,-154],[960,320,320,320,-160,-154],[1280,320,320,320,-160,-154],[1600,320,320,320,-160,-154],[1920,320,313,320,-160,-154],[0,640,320,320,-160,-154],[320,640,320,306,-160,-154],[640,640,320,320,-160,-154],[960,641,320,319,-160,-153],[1280,640,320,320,-160,-154],[1600,640,320,320,-160,-154],[1920,640,304,320,-160,-154]],"sha256":"46cae785916458a185d4ff169812e3d9056c2edbd6722e840a6fc7acdb3a227b"},"lean":{"start":5689252,"length":942180,"w":2688,"h":1024,"scale":0.315,"count":14,"rects":[[81,57,303,454,-111,-153],[385,57,383,445,-191,-153],[768,36,378,476,-192,-174],[1152,36,383,466,-192,-174],[1536,29,384,483,-192,-181],[1920,36,384,476,-192,-174],[2306,38,374,474,-190,-172],[41,524,343,434,-151,-198],[385,524,383,500,-191,-198],[768,518,383,494,-192,-204],[1152,524,384,500,-192,-198],[1536,512,374,512,-192,-210],[1922,512,382,483,-190,-210],[2306,513,350,466,-190,-209]],"sha256":"b56dc951852d024cb5c69c935e2edbb2985e6e24804aa4252bdc4ee221b1e663"},"lookup":{"start":6631432,"length":1017552,"w":2016,"h":1344,"scale":0.315,"count":21,"rects":[[43,21,245,420,-101,-311],[288,22,288,377,-144,-310],[576,0,277,441,-144,-332],[881,22,271,377,-127,-310],[1194,30,242,401,-102,-302],[1461,0,266,431,-123,-332],[1755,12,235,382,-117,-320],[40,463,244,409,-104,-317],[322,461,242,434,-110,-319],[610,450,254,446,-110,-330],[864,471,252,425,-144,-309],[1175,448,258,426,-121,-332],[1448,453,277,443,-136,-327],[1731,450,254,446,-141,-330],[33,904,255,382,-111,-324],[288,896,287,415,-144,-332],[579,896,258,369,-141,-332],[883,896,269,417,-125,-332],[1154,909,253,354,-142,-319],[1440,896,282,403,-144,-332],[1728,896,254,377,-144,-332]],"sha256":"c1369cd41f2b91e0493ba9128d02ca4ab9074b268ef282124e526c6ca797e0a5"}};
 const PACK='shaman-motion-v6.bin',PACK_BYTES=7648984;
 let motionImages=null,motionPromise=null,motionURLs=[],motionEpoch=0,retryAt=0,layoutDirty=false,layoutObserver=null,pressTimer=0,hitPixel=null;
 function releaseMotion(){motionEpoch++;for(const url of motionURLs)URL.revokeObjectURL(url);motionURLs=[];motionImages=null;motionPromise=null;retryAt=0}
 function warmMotion(){
  if(motionImages)return Promise.resolve(true);if(motionPromise)return motionPromise;if(performance.now()<retryAt)return Promise.resolve(false);
  const token=++motionEpoch;
  motionPromise=(async()=>{let urls=[];try{
   const response=await fetch('./'+PACK,{cache:'force-cache'});if(!response.ok)throw Error('Shaman motion pack unavailable');
   const buffer=await response.arrayBuffer();if(buffer.byteLength!==PACK_BYTES)throw Error('Shaman motion pack truncated');
   const all={};for(const [n,m] of Object.entries(motionMeta)){
    if(token!==motionEpoch)throw Error('Shaman scene changed');
    const url=URL.createObjectURL(new Blob([new Uint8Array(buffer,m.start,m.length)],{type:'image/webp'}));urls.push(url);
    const im=new Image();im.decoding='async';all[n]=im;im.src=url;
    // Sequential decode avoids a burst of simultaneous high-resolution
    // image decode jobs on A30 and guarantees all clips before the scene.
    await im.decode();if(im.naturalWidth!==m.w||im.naturalHeight!==m.h)throw Error('Invalid shaman atlas: '+n);
   }
   if(token!==motionEpoch)throw Error('Shaman scene changed');
   motionURLs=urls;motionImages=all;return true;
  }catch(error){for(const url of urls)URL.revokeObjectURL(url);if(token===motionEpoch){retryAt=performance.now()+8000;console.warn('Shaman V6:',error.message)}return false}
  finally{if(token===motionEpoch)motionPromise=null}
  })();return motionPromise;
 }
 function ensureTop(){warmMotion();return !!motionImages}
 const LAND=17,soles=[216,216,220,232,245,260,276,294,306,321,332,340,342,334,330,316,307,292,279,260,220],heights=[0,0,0,0,0,0,16.5,55.83,102.78,142.1,158.6,142.1,102.77,55.83,16.49,0,0,0,0,0,0];
 const palms=[210,218,230,252,275,302,330,355,375,394,409,420,430,435],inspectFrames=[10,11,12,13,14,15,16,17,18,19,20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1,0,1,2,3,4,5,6,7,8,9,10];
 const pt=(x,y)=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mix=(a,b,t)=>a+(b-a)*t,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},between=(a,b,t)=>pt(mix(a.x,b.x,t),mix(a.y,b.y,t));
 const angle=(a,b)=>Math.atan2(b.x-a.x,b.y-a.y)*180/Math.PI,vector=a=>pt(Math.sin(a*Math.PI/180),Math.cos(a*Math.PI/180)),norm=a=>((a+180)%360+360)%360-180;
 const inside=(p,r,pad=0)=>p.x>=r.l+pad&&p.x<=r.r-pad&&p.y>=r.t+pad&&p.y<=r.b-pad;
 function rect(e){const r=e?.getBoundingClientRect();return r&&{l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height,c:pt(r.left+r.width/2,r.top+r.height/2)}}
 // Actual DOM geometry, not a crop of a fixed screenshot. The shaman is in a
 // different world and can walk over UI buttons; all map pixels are forbidden
 // to his ground route, and the hands alone touch the viewing edge.
 function getPoints(){
  const m=rect(map),button=document.getElementById('collect'),b=rect(button),panel=rect(document.getElementById('mobileDevelopment')),W=innerWidth,H=innerHeight;
  if(!m||!b||!button||button.hidden||button.disabled||b.w<12||b.h<8||m.w<80||m.h<80||W<H||!inside(b.c,{l:0,t:0,r:W,b:H},1))return null;
  const vertical=b.c.x>=m.r-1,horizontal=b.c.y>=m.b-1;
  if(!vertical&&!horizontal)return null;
  const v=vertical&&(!horizontal||panel?.l>=m.r-3),n=v?pt(-1,0):pt(0,-1);
  // Size remains fixed for the viewport; at narrow actual buttons we
  // constrain the *whole* scene scale before it begins so two feet fit.
  let factor=clamp(Math.min(W/1364,H/936)*1.15,.42,1.05);
  factor=Math.min(factor,(Math.min(b.h,b.w)-2)/(2*24*.385));if(factor<.24)return null;
  const bounds=v?{l:m.r,t:Math.max(1,panel?.t??1),r:W-1,b:H-1}:{l:1,t:m.b,r:W-1,b:H-1};
  if(bounds.r-bounds.l<20||bounds.b-bounds.t<20)return null;
  const margin=Math.max(5,16*factor),near=pt(b.c.x,b.c.y);
  const section=rect(document.getElementById('list')),faceGoal=section?.w>10&&section?.h>10?section.c:v?pt(near.x,Math.max(3,near.y-50)):pt(near.x,Math.max(m.b,near.y-40));
  let face=angle(near,faceGoal);if(!Number.isFinite(face))face=180;
  // Face the buttons, but choose the angle that leaves room for the crouch
  // and still plants both boots on the real button at landing.
  const possible=[face,face+35,face-35,face+70,face-70,180,0,90,-90];
  const jumpReach=(soles[LAND]-209)*.385*factor,feet=24*.385*factor;
  const fits=a=>{const f=vector(a),right=pt(f.y,-f.x),head=pt(near.x-f.x*jumpReach,near.y-f.y*jumpReach);
   return inside(pt(near.x+right.x*feet,near.y+right.y*feet),b,1)&&inside(pt(near.x-right.x*feet,near.y-right.y*feet),b,1)&&inside(head,{l:0,t:0,r:W,b:H},margin*.5)};
  face=possible.find(fits);if(face===undefined)return null;face=norm(face);
  const edgeLength=v?m.h:m.w,reach=(palms[7]-210)*.315*factor,heldReach=(palms[13]-210)*.315*factor,opts=[];
  for(let i=0;i<19;i++){const f=.14+i*.04,edge=v?pt(m.r,m.t+edgeLength*f):pt(m.l+edgeLength*f,m.b),stance=pt(edge.x-n.x*reach,edge.y-n.y*reach),held=pt(edge.x-n.x*heldReach,edge.y-n.y*heldReach);
   if(!inside(stance,bounds,margin*.5)||!inside(held,bounds,margin*.5))continue;
   const dx=Math.abs(near.x-stance.x),dy=Math.abs(near.y-stance.y);
   // Strong preference for diagonal travel, not a right-angle corridor.
   if(dist(near,stance)<Math.max(22,35*factor))continue;
   opts.push({edge,stance,held,score:dist(near,stance)+Math.max(0,22*factor-Math.min(dx,dy))*4});
  }
  if(!opts.length)return null;
  const diagonal=opts.filter(x=>{const dx=Math.abs(x.stance.x-near.x),dy=Math.abs(x.stance.y-near.y);return Math.min(dx,dy)>=Math.max(14,.17*Math.max(dx,dy),26*factor)});
  const candidates=diagonal.length?diagonal:opts;candidates.sort((a,b)=>a.score-b.score);
  const primary=candidates[0],alternate=candidates.slice().sort((a,b)=>a.score-b.score-Math.min(edgeLength*.3,dist(a.edge,primary.edge))*.6+Math.min(edgeLength*.3,dist(b.edge,primary.edge))*.6).find(x=>dist(x.edge,primary.edge)>edgeLength*.15)||primary;
  const axis=v?1:0,spawnOptions=[];
  for(const u of [.22,.42,.66,.82])for(const w of [.18,.38,.62,.82]){
   const p=pt(mix(bounds.l,bounds.r,u),mix(bounds.t,bounds.b,w));
   if(!inside(p,bounds,margin)||dist(p,near)<margin*3)continue;
   const d=dist(p,near),diag=Math.min(Math.abs(p.x-near.x),Math.abs(p.y-near.y));spawnOptions.push({p,score:d+Math.min(diag,d*.55)*1.5})
  }
  spawnOptions.sort((a,b)=>b.score-a.score);const spawn=spawnOptions[0]?.p||primary.stance;
  return {W,H,m,b,bounds,button,near,face,v,n,factor,views:[primary,alternate],spawn,signature:[W,H,b.l,b.t,b.w,b.h,m.l,m.t,m.w,m.h].map(Math.round).join('/')};
 }
 function jumpPos(i,g,zoom=1){const f=vector(g.face),offset=(soles[i]-209)*.385*g.factor*zoom;return pt(g.near.x-f.x*offset,g.near.y-f.y*offset)}
 function footContact(i,g,zoom=1){const q=jumpPos(i,g,zoom),f=vector(g.face),right=pt(f.y,-f.x),dy=(soles[i]-209)*.385*g.factor*zoom,span=24*.385*g.factor,mid=pt(q.x+f.x*dy,q.y+f.y*dy);
  const l=pt(mid.x+right.x*span,mid.y+right.y*span),r=pt(mid.x-right.x*span,mid.y-right.y*span);return {l,r,inside:inside(l,g.b,1)&&inside(r,g.b,1)}}
 function makeLayer(){if(layer)return;layer=document.createElement('canvas');layer.id='iskraShamanOverlay';layer.setAttribute('aria-hidden','true');layer.style.cssText='position:fixed;left:0;top:0;pointer-events:none;z-index:2147482000;will-change:transform;';document.body.appendChild(layer);cx=layer.getContext('2d',{alpha:true});layer.hidden=true}
 function resize(size){
  const d=Math.min(devicePixelRatio||1,2),w=Math.ceil(size*d);if(layer.width!==w||layer.height!==w){layer.width=layer.height=w;layer.style.width=layer.style.height=size+'px'}
  cx.setTransform(w/size,0,0,w/size,0,0);cx.clearRect(0,0,size,size);
 }
 function drawTop(frame,p,a,alpha=1,zoom=1,track='inspect',g=play.g){
  const m=motionMeta[track],im=motionImages?.[track];if(!m||!imgOK(im))return;
  frame=Math.max(0,Math.min(m.count-1,Math.floor(frame)));const [sx,sy,sw,sh,dx,dy]=m.rects[frame],scale=m.scale*g.factor*zoom,rot=-a*Math.PI/180,size=Math.ceil(315*g.factor+34);
  resize(size);layer.style.transform='translate3d('+(p.x-size/2)+'px,'+(p.y-size/2)+'px,0)';layer.style.opacity=alpha;layer.hidden=false;
  cx.save();cx.translate(size/2,size/2);
  // Only a soft local gloss, no second readable silhouette.
  const glow=cx.createRadialGradient(0,5*g.factor,0,0,5*g.factor,23*g.factor);glow.addColorStop(0,'rgba(229,205,158,.14)');glow.addColorStop(1,'rgba(229,205,158,0)');cx.fillStyle=glow;cx.fillRect(-27*g.factor,-20*g.factor,54*g.factor,50*g.factor);
  cx.save();cx.translate(1,6*g.factor);cx.scale(1,.42);cx.rotate(rot);cx.globalAlpha=.085;cx.filter='blur(3px)';cx.drawImage(im,sx,sy,sw,sh,dx*scale,dy*scale,sw*scale,sh*scale);cx.restore();
  cx.rotate(rot);cx.shadowColor='rgba(0,0,0,.42)';cx.shadowBlur=4*g.factor;cx.shadowOffsetX=1.5*g.factor;cx.shadowOffsetY=2*g.factor;
  cx.drawImage(im,sx,sy,sw,sh,dx*scale,dy*scale,sw*scale,sh*scale);cx.restore();
  visibleFrame={frame,x:p.x,y:p.y,angle:a,track,scale,alpha,sx,sy,sw,sh,dx,dy,size,zoom};
 }
 function onSprite(x,y){
  const q=visibleFrame;if(!q||!motionImages||q.alpha<.12)return false;
  const a=-q.angle*Math.PI/180,c=Math.cos(a),sn=Math.sin(a),dx=x-q.x,dy=y-q.y,u=(c*dx+sn*dy)/q.scale-q.dx,v=(-sn*dx+c*dy)/q.scale-q.dy;
  if(u<0||u>=q.sw||v<0||v>=q.sh)return false;
  // One 1-pixel read only on user pointerdown; no per-frame masks/readbacks.
  try{if(!hitPixel){const c=document.createElement('canvas');c.width=c.height=1;hitPixel=c.getContext('2d',{willReadFrequently:true})}hitPixel.clearRect(0,0,1,1);hitPixel.drawImage(motionImages[q.track],q.sx+Math.floor(u),q.sy+Math.floor(v),1,1,0,0,1,1);return hitPixel.getImageData(0,0,1,1).data[3]>=64}catch{return false}
 }
 function setPhase(name,now,extra={}){Object.assign(play,{phase:name,t0:now,...extra})}
 function startMove(name,now,p,q,a,target,speed){
  // One diagonal segment; use eased heading at both ends, with actual
  // partial turn poses during movement instead of rigid 90° pivots.
  const d=dist(p,q),h=d>.01?angle(p,q):target,duration=Math.max(.16,d/(speed*play.g.factor));
  setPhase(name,now,{move:{p,q,a,h,target,duration,kind:name==='walk'?'walk':'run'}});
 }
 function walking(r,dt){
  const m=r.move,u=clamp(dt/m.duration),t=u;
  const p=between(m.p,m.q,t),turnTime=Math.min(.32,m.duration*.30);
  let a=m.h,track=m.kind,i=Math.floor(dt*(m.kind==='walk'?30:42))%motionMeta[track].count;
  // Turn atlas is itself rotationally animated, so orient its base to the
  // start heading rather than rotating both atlas and actor twice.
  const turn=(from,to,f)=>{const delta=norm(to-from);if(Math.abs(delta)<12)return null;const dir=delta>=0?'turn_ccw':'turn';return {track:dir,i:Math.max(0,Math.min(12,Math.round(Math.min(1,Math.abs(delta)/90)*12*ease(f)))),a:from+Math.sign(delta)*Math.max(0,Math.abs(delta)-90)*ease(f)}};
  if(turnTime>0&&dt<turnTime){const x=turn(m.a,m.h,dt/turnTime);if(x){track=x.track;i=x.i;a=x.a}}
  else if(turnTime>0&&dt>=m.duration-turnTime){const x=turn(m.h,m.target,(dt-(m.duration-turnTime))/turnTime);if(x){track=x.track;i=x.i;a=x.a}}
  const heading=dt<turnTime?m.a+norm(m.h-m.a)*ease(dt/turnTime):dt>=m.duration-turnTime?m.h+norm(m.target-m.h)*ease((dt-(m.duration-turnTime))/turnTime):m.h;
  return {p,a,heading,track,i,done:u>=1};
 }
 function begin(){
  if(play||!ensureTop())return false;const g=getPoints();if(!g)return false;
  localize();warmPortraits();makeLayer();state.phase='active';state.dawn=nextDawn();state.method=null;state.flashes=0;state.shamanTold=state.witnessTold=state.exercise=state.panelPending=false;persist();
  const now=performance.now();play={mode:'scene',phase:'inspect',t0:now,start:now,g,view:g.views[0],pos:g.spawn,heading:angle(g.spawn,g.near),jump:0,round:0,latched:false,lastLanding:null};
  layoutDirty=false;layoutObserver?.disconnect();if(typeof ResizeObserver==='function'){layoutObserver=new ResizeObserver(()=>layoutDirty=true);for(const el of [map,g.button,document.getElementById('mobileDevelopment')])if(el)layoutObserver.observe(el)}
  raf=requestAnimationFrame(animate);return true
 }
 function refreshGeometry(r,now){
  if(!layoutDirty&&now-(r.layoutAt||0)<350)return true;layoutDirty=false;r.layoutAt=now;const g=getPoints();if(!g)return false;if(g.signature===r.g.signature)return true;
  const old=r.g;r.g=g;r.view=g.views[Math.min(r.round,1)];r.pos=pt(clamp(r.pos.x,g.bounds.l+2,g.bounds.r-2),clamp(r.pos.y,g.bounds.t+2,g.bounds.b-2));
  if(r.mode!=='scene')return true;
  // Replan from the current visible position, never repeat a paid jump.
  if(r.phase==='inspect'){r.pos=g.spawn;return true}
  if(r.phase==='jump'){if(r.latched)r.jump++;r.latched=false;if(r.jump>=6||r.jump%3===0){startMove('out',now,r.pos,r.view.stance,r.heading,angle(pt(0,0),g.n),320)}else startMove('walk',now,r.pos,jumpPos(0,g),r.heading,g.face,170);return true}
  if(r.phase==='walk'||r.phase==='back'){startMove(r.phase,now,r.pos,jumpPos(0,g),r.heading,g.face,r.phase==='walk'?170:320)}
  else if(r.phase==='out'){startMove('out',now,r.pos,r.view.stance,r.heading,angle(pt(0,0),g.n),320)}
  else if(['lean','hold','unlean','wait'].includes(r.phase)){r.pos=r.view.stance;setPhase(r.phase==='wait'?'wait':'lean',now)}
  return true;
 }
 function landed(r,now){
  if(r.latched||state.flashes>=6)return;r.latched=true;
  const button=r.g.button;if(button.hidden||button.disabled||!footContact(LAND,r.g).inside)return;
  // The actual shared tap handler: ordinary earnings, game tick, fire wave,
  // tap sound and floating numbers, exactly as if the player tapped.
  const gain=performHearthButtonTap(true);if(!(gain>0))return;
  state.flashes++;r.lastLanding={jump:r.jump,frame:LAND,gain};if(laboratory)(state.labLandings??=[]).push({...r.lastLanding,audio:window.iskraTapAudioStats?.().postQueued??null});
  button.setAttribute('data-shaman-pressed','');clearTimeout(pressTimer);pressTimer=setTimeout(()=>button.removeAttribute('data-shaman-pressed'),140);
  persist();
 }
 function animate(now){
  if(!play)return;
  if(!usable()||(!laboratory&&(!first()||activeFirstIce()||firstIceArmed()||document.hidden||navigatorOverlayOpen()))){finishMiss();return}
  const r=play;if(r.mode==='scene'&&!refreshGeometry(r,now)){finishMiss();return}
  const g=r.g,dt=Math.max(0,(now-r.t0)/1000);let track='inspect',i=10,p=r.pos,a=r.heading,alpha=1,zoom=1,pay=false,next=null,heading=a;
  if(r.mode==='scare'||r.mode==='fade'){
   track='lookup';p=r.hit.p;a=r.hit.heading+norm(-r.hit.heading)*ease(dt/.36);i=Math.min(12,Math.floor(dt*30));
   if(r.mode==='scare'&&dt>=13/30+2){r.mode='fade';r.t0=now;return schedule()}
   if(r.mode==='fade'){a=0;i=12;alpha=1-clamp(dt/.6);if(dt>=.6){finishCaught();return}}
  }else if(r.phase==='inspect'){
   i=inspectFrames[Math.min(inspectFrames.length-1,Math.floor(dt*40))];p=g.spawn;alpha=ease(dt/.24);
   if(dt>=1.05)next=()=>startMove('walk',now,p,jumpPos(0,g),a,g.face,170);
  }else if(['walk','out','back'].includes(r.phase)){
   const q=walking(r,dt);({track,i,p,a,heading}=q);
   if(q.done)next=r.phase==='out'?()=>setPhase('lean',now,{pos:r.view.stance,heading:angle(pt(0,0),g.n)}):()=>setPhase('jump',now,{pos:jumpPos(0,g),heading:g.face,latched:false});
  }else if(r.phase==='jump'){
   track='jump';a=heading=g.face;i=Math.min(20,Math.floor(dt*30));
   // Even with a late/slow frame we display the true ground-contact pose
   // before settling one tap; never credit at the start or at apex.
   if(i>=LAND&&!r.latched){i=LAND;pay=footContact(i,g).inside}
   zoom=1+.075*(heights[i]/158.6);p=jumpPos(i,g,zoom);
   if(dt>=21/30&&!pay)next=()=>{r.jump++;if(r.jump%3===0)startMove('out',now,p,r.view.stance,a,angle(pt(0,0),g.n),320);else setPhase('jump',now,{latched:false,pos:jumpPos(0,g)})};
  }else if(['lean','hold','unlean'].includes(r.phase)){
   track='lean';a=heading=angle(pt(0,0),g.n);i=r.phase==='lean'?Math.min(13,Math.floor(dt*30)):r.phase==='hold'?13:Math.max(0,13-Math.floor(dt*30));
   const reach=(palms[Math.max(7,i)]-210)*.315*g.factor;p=pt(r.view.edge.x-g.n.x*reach,r.view.edge.y-g.n.y*reach);
   if(r.phase==='lean'&&dt>=14/30)next=()=>setPhase('hold',now);
   else if(r.phase==='hold'&&dt>=1.2)next=()=>setPhase('unlean',now);
   else if(r.phase==='unlean'&&dt>=14/30)next=()=>{r.round++;if(r.round>=2)setPhase('wait',now);else{r.view=g.views[1];startMove('back',now,p,jumpPos(0,g),a,g.face,320)}};
  }else if(r.phase==='wait'){i=10;a=heading=angle(pt(0,0),g.n);p=r.view.stance;if(dt>=4){finishMiss();return}}
  r.pos=p;r.heading=heading;
  drawTop(i,p,a,alpha,zoom,track,g);if(pay)landed(r,now);if(next)next();schedule();
  function schedule(){if(play)raf=requestAnimationFrame(animate)}
 }
 function stopOverlay(){
  if(raf)cancelAnimationFrame(raf);raf=0;play=null;visibleFrame=null;layoutObserver?.disconnect();layoutObserver=null;clearTimeout(pressTimer);document.getElementById('collect')?.removeAttribute('data-shaman-pressed');
  if(layer){layer.hidden=true;cx?.clearRect(0,0,layer.width,layer.height)}releaseMotion();
 }

 function catchShaman(method){if(!play||play.mode!=='scene'||!visibleFrame)return;state.method=method;state.panelPending=true;persist();play.mode='scare';play.hit={p:pt(visibleFrame.x,visibleFrame.y),heading:play.heading};play.t0=performance.now()}
 function finishCaught(){stopOverlay();state.phase='caught';state.shamanTold=true;state.exercise=true;state.panelPending=true;persist();if(!navigatorOverlayOpen()&&document.visibilityState==='visible'){state.panelPending=false;persist();showStory(state.method,true)}}
 function finishMiss(){if(!state){stopOverlay();return}if(state.method){finishCaught();return}stopOverlay();state.phase='missed';state.panelPending=false;persist()}
 function pic(file,title){return '<img src="./'+file+'?v=1" alt="'+T(title)+'" style="display:block;width:100%;height:auto;max-height:42vh;object-fit:contain;margin:0 auto 8px;border-radius:8px">'}
 function showStory(method,direct){localize();show(TITLE,pic(photoFile(direct?'story-night':'story'),TITLE)+'<p>'+BASE+'</p><p>'+(method==='touch'?TOUCH:method==='pc'?PC:MISSED)+'</p>')}
 let mirroredMeadow=null;
 function mirroredAtlas(){if(mirroredMeadow)return mirroredMeadow;const im=images.meadow,q=document.createElement('canvas');q.width=q.height=384;const g=q.getContext('2d');for(let i=0;i<16;i++){const x=i%4*96,y=Math.floor(i/4)*96;g.save();g.translate(x+96,y);g.scale(-1,1);g.drawImage(im,x,y,96,96,0,0,96,96);g.restore()}return mirroredMeadow=q}
 function meadowPose(frame,x,y,flip=false){if(!imgOK(images.meadow))return false;const sw=96,h=walkerSceneH(y)*1.12,w=h*aspect,art=flip?mirroredAtlas():images.meadow,sx=frame%4*sw,sy=Math.floor(frame/4)*sw;ctx.save();if(!paintMeadowActorShadow(art,sx,sy,sw,sw,x,y,-w*.5,-h*.96,w,h,'human'))oval(x,y,w*.18,h*.035,'#221b1555');if(darkness>.45)ctx.filter='brightness('+Math.max(.45,1-darkness*.45)+')';ctx.drawImage(art,sx,sy,sw,sw,x-w*.5,y-h*.96,w,h);ctx.restore();return true}
 const meadowSite=()=>[W*.51,H*.73],witnessSite=()=>[W*.60,H*.68];
 function queue(add,flood,t){worldHits.length=0;if(!usable())return;const ms=performance.now();if(ms-lastCheck>450){lastCheck=ms;check()}if(!state||(!first()&&!laboratory)||flood||activeFirstIce())return;let [x,y]=meadowSite();const day=DAY(),p=part();
  if(state.phase==='eating'){warm();let frame=8+Math.min(3,Math.floor((clockNow()-(state.eatAt||0))/1200));add(y,'shaman-eating',()=>meadowPose(frame,x,y),2)}
  const morning=!dayNight()&&(day>=state.dawn||laboratory&&state.dawn<=day);
  if(morning&&state.phase==='missed'&&!state.shamanTold){warm();add(y,'shaman-witness-self',()=>{if(meadowPose(8,x,y)){const h=walkerSceneH(y);window.iskraTimeMirage?.drawWitnessBadge(x,y,h);worldHits.push({id:'self',x,y,h})}},2)}
  if(morning&&state.flashes>0&&!state.witnessTold&&['caught','missed'].includes(state.phase)){const [wx,wy]=witnessSite(),h=walkerSceneH(wy);add(wy,'shaman-eyewitness',()=>{if(firstPose('idle',16,wx,wy,h,Math.floor(t*12),aspect,true)){window.iskraTimeMirage?.drawWitnessBadge(wx,wy,h);worldHits.push({id:'witness',x:wx,y:wy,h})}},2)}
  if(state.exercise&&morning&&p==='morning'&&day>=state.dawn){warm();if(state.lastExerciseDay!==day){state.lastExerciseDay=day;exerciseAt=day;state.exerciseStarted=clockNow();persist()}const seconds=(clockNow()-state.exerciseStarted)/1000;if(seconds<18){let q=seconds%6;let xx=x,frame,flip=false;if(q<3){const u=q/3;xx=x+(u<.5?u*2:2-u*2)*W*.08;flip=u>=.5;frame=Math.floor(q*13)%8}else{frame=q<3.4?12:13+(Math.floor((q-3.4)*4)%2);xx=x}add(y,'shaman-exercise',()=>meadowPose(frame,xx,y,flip),2)}}
 }
 function hit(x,y){if(!usable()||!state)return null;return worldHits.find(q=>window.iskraTimeMirage?.hitWitnessBadge(x,y,q.x,q.y,q.h)||Math.abs(x-q.x)<q.h*.48&&Math.abs(y-(q.y-q.h*.48))<q.h*.65)?.id||null}
 function talk(id){if(!state||!worldHits.some(q=>q.id===id)||navigatorOverlayOpen())return false;if(id==='self'&&!state.shamanTold){state.shamanTold=true;state.exercise=true;persist();showStory(null,false);return true}if(id==='witness'&&!state.witnessTold){state.witnessTold=true;persist();localize();show(WITNESS,pic(photoFile('witness'),WITNESS)+'<p>'+WLORE+'</p>');return true}return false}
 async function lab(mode='scene'){if(!window.iskraLabControls||!usable())return false;sync();stopOverlay();laboratory=true;state=blank();state.dawn=DAY();warm();warmPortraits();if(mode==='scene'){const panel=document.getElementById('iskraEventLab'),toggle=panel?.querySelector('[data-toggle]'),body=panel?.querySelector('.lab-body');if(body&&body.getBoundingClientRect().height>0)toggle?.click();state.ateDay=DAY();state.phase='armed';try{if(!await warmMotion())return false;await Promise.all(Object.values(images).map(im=>im.decode()))}catch{return false}return begin()}if(mode==='missed'||mode==='exercise'){state.phase=mode==='missed'?'missed':'caught';state.shamanTold=mode==='exercise';state.exercise=mode==='exercise';state.flashes=6;exerciseAt=-1;return true}if(mode==='eating'){state.phase='eating';state.eatAt=clockNow();return true}return false}
 function status(){return {phase:state?.phase||'fresh',flashes:state?.flashes||0,method:state?.method,exercise:state?.exercise||false,active:!!play,mode:play?.mode,frame:visibleFrame?{...visibleFrame}:null,motion:play?.phase||null,landing:play?.lastLanding||state?.labLandings?.at(-1)||null,landings:laboratory?(state?.labLandings||[]):undefined,geometry:laboratory&&play?{button:play.g.b,edge:play.view.edge,stance:play.view.stance,near:play.g.near,heading:play.g.face,scale:play.g.factor}:null,eligible:usable()&&eligible(),watch:usable()&&canWatch(),lab:laboratory}}
 return {queue,hit,talk,lab,status};
})();
