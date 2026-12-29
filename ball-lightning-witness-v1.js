/* ISKRA_BALL_LIGHTNING_WITNESS_V1 — evidence only; never alters the ball or rewards. */
window.iskraBallWitness=(()=>{
 const TITLE='Удивлённый житель',LORE='У самой опушки я видел маленькое солнце, которое висело над землёй. Оно плыло между деревьями, светило холодным светом, а затем исчезло.';
 const words={
 en:['Surprised villager','At the edge of the forest I saw a little sun hanging above the ground. It floated between the trees, glowed with a cold light and then disappeared.'],
 tr:['Şaşkın köylü','Ormanın hemen kenarında yerin üzerinde asılı duran küçük bir güneş gördüm. Ağaçların arasından süzüldü, soğuk bir ışık saçtı, sonra kayboldu.'],
 de:['Überraschter Dorfbewohner','Am Waldrand sah ich eine kleine Sonne, die über dem Boden schwebte. Sie glitt zwischen den Bäumen hindurch, leuchtete mit kaltem Licht und verschwand dann.'],
 fr:['Villageois surpris','À la lisière de la forêt, j’ai vu un petit soleil suspendu au-dessus du sol. Il flottait entre les arbres, brillait d’une lumière froide, puis a disparu.'],
 it:['Abitante sorpreso','Ai margini del bosco ho visto un piccolo sole sospeso sopra il terreno. Fluttuava tra gli alberi, emanava una luce fredda e poi è scomparso.'],
 zh:['惊讶的村民','就在树林边缘，我看见一个小太阳悬在地面上方。它在树木之间缓缓飘动，发出冰冷的光，然后消失了。']
 };
 let owner=null,run=-1,era=-1,gen=null,state=null,ready=false;
 const key=()=> 'iskraBallWitnessV1:'+generation;
 const valid=()=>epoch===0&&s.c.world===0;
 const blank=()=>({run:s.c.runs,era:epoch,pending:null,witness:null,handledTag:null});
 const translate=x=>window.IskraI18n?.t?.(x)??x;
 function installText(){const i=window.IskraI18n,row=words[i?.lang];if(row)i.install({[TITLE]:row[0],[LORE]:row[1]});}
 function persist(){try{if(state&&(state.pending||state.witness||state.handledTag))localStorage.setItem(key(),JSON.stringify(state));else localStorage.removeItem(key())}catch{}}
 function nextDawn(now){let day=Math.floor(now/celestialDayMS)*celestialDayMS,from=day+seasonalSolarDay(now).rise*celestialDayMS;if(from<=now){day+=celestialDayMS;from=day+seasonalSolarDay(day).rise*celestialDayMS}return Math.round(from)}
 function claimed(tag){try{return localStorage.getItem('iskraBallLightningClaim')===tag}catch{return false}}
 function convert(record,now){
  if(!state||!record||state.handledTag===record.tag||claimed(record.tag)){if(state?.pending?.tag===record?.tag)state.pending=null;persist();return false}
  state.pending=null;state.handledTag=record.tag;
  if(state.witness&&!state.witness.told){persist();return false}
  // The resident waits on the ground below the last seen luminous sphere.
  state.witness={tag:record.tag,x:record.x,y:record.y,from:nextDawn(record.until??now),missedAt:record.until??now,told:false};
  ready=false;persist();return true
 }
 function sync(deferPending=false){
  const different=owner!==s.c||run!==s.c.runs||era!==epoch||gen!==generation;
  if(!valid()){
   if(different){try{localStorage.removeItem(key())}catch{};owner=s.c;run=s.c.runs;era=epoch;gen=generation;state=null;ready=false}
   return false
  }
  if(different||!state){
   owner=s.c;run=s.c.runs;era=epoch;gen=generation;state=blank();ready=false;
   try{const r=JSON.parse(localStorage.getItem(key())||'null');if(r&&r.run===run&&r.era===era)state=r;else localStorage.removeItem(key())}catch{}
  }
  const now=clockNow();
  if(!deferPending&&state.pending&&now>=state.pending.until)convert(state.pending,now);
  return true
 }
 function observe(ball){
  if(!sync()||!ball||state.handledTag===ball.tag||state.pending?.tag===ball.tag||claimed(ball.tag)||!Number.isFinite(ball.until))return;
  // Only an actually rendered visible ball records potential evidence.
  // Restoring this record never respawns a ball or awards anything.
  state.pending={tag:ball.tag,x:ball.x,y:ball.y+8,until:ball.until};persist()
 }
 function missed(ball){
  if(!valid()||!state||!ball||state.pending?.tag!==ball.tag||clockNow()<ball.until)return false;
  return convert({...state.pending,x:ball.x,y:ball.y+8},clockNow())
 }
 function collect(tag){
  if(!sync()||!tag)return;
  if(state.pending?.tag===tag)state.pending=null;
  if(state.witness?.tag===tag){state.witness=null;ready=false}
  state.handledTag=tag;persist()
 }
 function visible(){return sync()&&!!(state.witness&&!state.witness.told&&clockNow()>=state.witness.from&&!night()&&!activeFirstIce()&&!activeFlood())}
 function queue(add,flood){
  if(flood||!visible())return;
  const r=state.witness,h=walkerSceneH(r.y);
  add(r.y,'ball-lightning-witness',()=>{
   // Authentic idle resident; a quiet turn toward the forest, not panic.
   const t=performance.now()/1000,yaw=Math.sin(t*.55)>.55?24:16;
   ready=!!firstPose('idle',yaw,r.x,r.y,h,Math.floor(t*12),aspect,true);
   if(ready)window.iskraTimeMirage?.drawWitnessBadge(r.x,r.y,h);
  },2);
 }
 function hit(x,y){if(!visible()||!ready)return false;const r=state.witness,h=walkerSceneH(r.y);return !!window.iskraTimeMirage?.hitWitnessBadge(x,y,r.x,r.y,h)||(Math.abs(x-r.x)<=h*.42*Math.max(1,aspect)+1&&y>=r.y-h-2&&y<=r.y+2)}
 function portrait(file,title){return '<img src="./'+file+'?v=2" alt="'+translate(title)+'" style="display:block;width:100%;height:auto;max-height:42vh;object-fit:contain;margin:0 auto 8px;border-radius:8px">'}
 function photo(){return portrait('ball-lightning-photo.webp','Шаровая молния')}
 function talk(){
  if(!visible()||!ready)return false;
  state.witness.told=true;ready=false;persist();
  show(TITLE,portrait('ball-lightning-witness-card.webp',TITLE)+'<p>'+LORE+'</p>');return true
 }
 function lab(){
  if(!window.iskraLabControls||!sync())return false;
  state.pending=null;state.witness={tag:'lab-witness:'+clockNow(),x:W*.59,y:H*.365+8,from:clockNow()-1,missedAt:clockNow()-1000,told:false};ready=false;persist();return true
 }
 function status(){sync();return {witness:state?.witness?{...state.witness}:null,pending:state?.pending?{...state.pending}:null,visible:visible(),ready}}
 return {TITLE,LORE,installText,sync,observe,missed,collect,queue,hit,talk,photo,lab,status};
})();
