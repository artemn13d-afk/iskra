/* Era soundtrack. The scene requests only its current track, never a preload batch. */
(function(root){
 'use strict';
 const titles=Object.freeze({
  'cave':'Пещера','mammoth-hunters':'Охотники на мамонтов','village':'Деревня',
  'ancient-china':'Древний Китай I','ancient-china-2':'Древний Китай II',
  'ancient-rome':'Древний Рим I','ancient-rome-2':'Древний Рим II','middle-ages':'Средневековье','wild-west':'Дикий Запад','industrial':'Промышленная революция',
  'rock-age':'Эпоха рока','megapolis':'Мегаполис','future-city':'Город будущего','internet':'Интернет',
  'internet-2':'Интернет II','sputnik':'Спутник','space-age':'Космическая эра','interstellar':'Межзвёздные полёты',
  'elysium':'Элизиум','charting-the-unknown':'Карты неизведанного'
 });
 const tracks=Object.freeze(Object.keys(titles));
 const files=new Map([
  ['ancient-china','ancient-china-theme-1'],['ancient-china-2','ancient-china-theme-2'],
  ['ancient-rome','ancient-rome-theme-1'],['ancient-rome-2','ancient-rome-theme-2']
 ]);
 const eras=Object.freeze([
  ['cave'],                                //  1 Первая искра
  ['ancient-china','ancient-china-2'],              //  2 Древний Китай
  ['ancient-rome','ancient-rome-2'],               //  3 Древний Рим
  ['middle-ages'],                         //  4 Раннее Средневековье
  ['middle-ages','village'],               //  5 Век замков
  ['middle-ages','charting-the-unknown'],  //  6 Возрождение
  ['charting-the-unknown','middle-ages'],  //  7 Эпоха великих открытий
  ['industrial'],                          //  8 Промышленная революция
  ['industrial','rock-age'],              //  9 Электрический век
  ['megapolis','internet','rock-age'],      // 10 Современность
  ['elysium'],                             // 11 Элизиум
  ['space-age','future-city'],            // 12 Автономные колонии
  ['charting-the-unknown'],               // 13 Пояс астероидов
  ['space-age','sputnik'],                // 14 Солнечный союз
  ['elysium','charting-the-unknown'],     // 15 Живые планеты
  ['internet-2','internet'],              // 16 Квантовое содружество
  ['interstellar','space-age'],           // 17 Двойные звёзды
  ['future-city','internet-2'],           // 18 Архив цивилизаций
  ['charting-the-unknown','interstellar'], // 19 Перекрёсток времени
  ['interstellar','charting-the-unknown'], // 20 Созвездия
  ['elysium','interstellar']                // 21 Хранители галактики
 ].map(Object.freeze));
 function eraTracks(era,history){
  const n=Math.max(0,Math.min(eras.length-1,Number.isInteger(era)?era:0));
  if(n===7&&history===2)return ['wild-west','industrial'];
  return eras[n];
 }
 function trackMode(mode){
  return mode==='auto'||mode==='shuffle'||tracks.includes(mode)?mode:'auto';
 }
 function create({getContext,canPlay,getMode,getEra,getHistory,getVolume,getShuffleTracks=()=>[],notify,directory='./music/',preferNativeVolume=()=>false}){
  let element=null,gain=null,track='',queueKey='',bag=[],lastTrack='',rotation=0;
  let armed=false,awaiting=false,blocked=false,failed=false,empty=false,serial=0;
  let shufflePool='',allowed=[];
  const getStatus=()=>{
   const contextBlocked=!!gain&&gain.context.state!=='running';
   return {track,active:!!(element&&!element.paused&&!failed&&!contextBlocked),failed,blocked,empty,contextBlocked};
  };
  const update=()=>notify?.(getStatus());
  // ISKRA_FOUNDING_MUSIC_FADE_V1: start the fade on the real media playing event,
// not on the input timestamp while audio may still be buffering.
let fadeLength=0,fadePart=1,fadeAt=null,fadeTimer=0;
const fadeClock=()=>gain?gain.context.currentTime:performance.now()/1000;
function stopFadeTimer(){if(fadeTimer)clearInterval(fadeTimer);fadeTimer=0;}
function fadeMeasure(){
 if(fadeAt!==null){const now=fadeClock();fadePart=Math.min(1,fadePart+Math.max(0,now-fadeAt)/fadeLength);fadeAt=now;if(fadePart>=1){fadeAt=null;stopFadeTimer();}}
 return fadePart;
}
function fadeHold(){
 if(fadeAt===null)return;
 fadeMeasure();fadeAt=null;stopFadeTimer();if(fadePart<1)volume();
}
function fadeIn(seconds=2){
 // The native ignition signal calls this once, even if music is disabled.
 fadeAt=null;stopFadeTimer();fadeLength=Math.max(.1,Math.min(5,Number(seconds)||2));fadePart=0;volume();
}
function fadePlaying(){
 if(fadePart>=1||fadeAt!==null||!canPlay()||element.paused||getVolume()<=0)return;
 fadeAt=fadeClock();volume();
 if(!gain)fadeTimer=setInterval(()=>{if(element.paused||!canPlay())fadeHold();else volume()},50);
}

const volume=()=>{
   if(!element)return;
   const v=Math.max(0,Math.min(1,Number(getVolume())||0))*.52;
   const part=fadeMeasure();
if(gain){
const ctx=gain.context,now=ctx.currentTime;
if(part<1){gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(v*part,now);if(fadeAt!==null)gain.gain.linearRampToValueAtTime(v,now+(1-part)*fadeLength);}
else gain.gain.setTargetAtTime(v,now,.075);
}else element.volume=v*part;
  };
  function ensure(){
   if(element)return;
   element=new Audio();
   element.preload='none';
   element.addEventListener('ended',()=>{next(); sync();});
   element.addEventListener('playing',()=>{fadePlaying();update()});
element.addEventListener('pause',()=>{fadeHold();update()});
element.addEventListener('waiting',()=>{fadeHold();update()});
   element.addEventListener('error',()=>{
    if(!element.error)return;
    failed=true;
    update();
   });
   // Native volume avoids routing desktop music through a possibly
   // suspended effects AudioContext; retain Web Audio gain on touch
   // devices (some ignore HTMLMediaElement.volume).
   try{
    const ctx=preferNativeVolume()?null:getContext?.();
    if(ctx?.createMediaElementSource){
     const bus=ctx.createGain(),source=ctx.createMediaElementSource(element);
     bus.gain.value=(Number(getVolume())||0)*.52*fadePart;source.connect(bus);bus.connect(ctx.destination);
     gain=bus;
    }
   }catch{}
   volume();
  }
  function shuffle(){
   if(!bag.length){
    bag=[...allowed];
    for(let i=bag.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];
    }
    if(bag.length>1&&bag[0]===lastTrack)[bag[0],bag[1]]=[bag[1],bag[0]];
   }
   return bag.shift();
  }
  function next(){
   rotation++;
   if(queueKey==='shuffle')track='';
  }
  function pause(){
fadeHold();if(element&&!element.paused)element.pause();
}
  function sync(force=false){
   if(!armed||!canPlay()||getVolume()<=0){pause();return}
   ensure();
   const mode=trackMode(getMode()),list=mode==='auto'?eraTracks(getEra(),getHistory()):null;
   const key=mode==='auto'?'auto:'+list.join('|'):mode;
   if(queueKey!==key){
    const preserve=mode==='auto'&&queueKey.startsWith('auto:')&&track===list[0];
    queueKey=key;rotation=0;
    if(!preserve){serial++;track='';awaiting=false;blocked=false;failed=false;}
   }
   if(mode==='shuffle'){
    const selected=getShuffleTracks(),key=selected.join('|');
    if(key!==shufflePool){
     shufflePool=key;allowed=selected;bag=[];
     if(track&&!allowed.includes(track)){serial++;track='';waitingReset();}
    }
    if(!allowed.length){
     if(!empty){
      pause();serial++;track='';waitingReset();empty=true;
      if(element.hasAttribute('src')){element.removeAttribute('src');element.load();}
      update();
     }
     return
    }
   }
   empty=false;
   const id=mode==='shuffle'?(track||shuffle()):mode==='auto'?list[rotation%list.length]:mode;
   element.loop=mode==='shuffle'?allowed.length===1:!list||list.length===1;
   if(id!==track||force&&failed){
    pause();serial++;track=id;lastTrack=id;waitingReset();
    element.src=directory+(files.get(id)||id)+'.mp3';
    update();
   }
   // A media element can be playing even when its AudioContext is
   // interrupted/suspended. Never report that as audible or skip recovery
   // merely because element.paused is false. Try on genuine gestures and
   // the normal resume path, before checking the media playback state.
   try{if(gain?.context.state!=='running'&&(force||!element.paused))gain?.context.resume().catch(()=>{});}catch{}
   if((blocked&&!force)||failed||awaiting||!element.paused)return;
   const local=serial;
   awaiting=true;
   // Call play directly in the gesture path; don't wait on resume(), which
   // can consume the browser's short user-activation window.
   try{if(!force&&gain?.context.state!=='running')gain?.context.resume().catch(()=>{});}catch{}
   try{
    Promise.resolve(element.play()).then(()=>{
     if(local!==serial)return;
     awaiting=false;blocked=false;
     if(!armed||!canPlay()||getVolume()<=0)pause();
     update();
    },error=>{
     if(local!==serial)return;
     awaiting=false;
     if(error?.name==='NotAllowedError')blocked=true;
     else if(error?.name!=='AbortError')failed=true;
     update();
    });
   }catch{awaiting=false;blocked=true;update()}
  }
  function waitingReset(){awaiting=false;blocked=false;failed=false}
  return Object.freeze({
   gesture(){armed=true;blocked=false;sync(true)},
   sync:()=>sync(),
   volume(){volume();sync()},
fadeIn,pause,
   status:getStatus
  });
 }
 root.IskraSoundtrack=Object.freeze({titles,tracks,eraTracks,trackMode,create});
})(globalThis);
