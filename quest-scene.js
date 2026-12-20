/* Physical quest actors and evidence. Coordinates are in the same W×H world
   as roads, houses and people, not a row of HUD badges. The journal and all
   save IDs, story branches, rewards and repeat rules remain in index.html. */
const questWorldPlaces={
 bank:[73,249,'у левого берега ручья'],reeds:[91,218,'у камышей слева'],trail:[221,300,'у нижней тропы'],
 grove:[326,244,'у правой опушки'],camp:[197,291,'на краю стоянки'],upper:[244,187,'на верхнем краю поляны'],
 work:[300,292,'у мастерских справа'],ridge:[132,183,'у подножия гор слева'],
 mill:[258,313,'рядом с мельницей'],well:[117,291,'возле источников воды'],
 dock:[112,256,'на сухом берегу у переправы'],loft:[307,215,'у края поселения справа']
}
const questWorldErrands=[
 ['kindling','camp','связку сухого хвороста'],['bucket','well','деревянное ведро'],['gear','mill','запасное колесо механизма'],
 ['pick','ridge','кирку у подъёма'],['plans','work','чертежи мастера'],['crate','ridge','каменный ларец'],
 ['case','upper','груз для лунной экспедиции'],['lens','loft','линзу наблюдателя'],
 ['timber','trail','штабель брёвен'],['gear','work','запасные детали'],['lantern','grove','фонарь ловца искр'],
 ['satchel','dock','сумку разведчиков'],['crate','ridge','ларец с находками'],['plans','loft','свёрнутый чертёж'],
 ['pot','camp','глиняный горшок сторожа'],['sack','work','мешок для ресурсов'],['stakes','trail','межевые колья'],
 ['ticket','upper','пакет с временной меткой'],
 ['tracks','trail','цепочку следов на тропе'],['gear','mill','чужое зубчатое колесо'],['timber','bank','доски для переправы'],
 ['bench','work','летний верстак'],['post','grove','потерянный почтовый ящик'],['kindling','camp','хворост под снегом'],
 ['lantern','grove','фонарь у опушки'],['plans','work','весенний чертёж'],
 ['lantern','bank','глиняный фонарик'],['tablet','trail','серебряную дощечку'],['lens','grove','лунную линзу']
]
// Each former counter quest now has two separate physical discoveries.
const questWorldSecond={
 1:['bottle','bank','бутылку с пробой воды'],2:['bench','work','верстак с подогнанной шестернёй'],
 3:['tablet','upper','табличку с планом выработки'],4:['book','loft','тетрадь с тремя набросками'],
 5:['tablet','upper','плиту со знаком из руин'],6:['case','work','герметичный ящик с лунной пылью'],
 7:['antenna','upper','антенну, на которую пришёл сигнал'],
 8:['hammer','work','молоток мастера рядом с размеченными балками'],
 9:['bench','loft','стенд со сцепленными шестернями'],11:['book','camp','полевой дневник экспедиции'],
 12:['tablet','loft','табличку с выбитой печатью'],13:['bench','work','макет устройства на верстаке'],
 15:['crate','loft','ящик с отсортированной рудой'],16:['plans','work','план участка с обведёнными кольями'],
 17:['ticket','trail','билет с датой следующего цикла'],
 19:['lantern','work','лампу возле запасного механизма'],20:['rope','dock','канат для временной переправы'],
 21:['gear','loft','готовую модель из мастерской'],22:['letter','dock','промокшее письмо с оттиском'],
 25:['plant','well','первый образец из нового проекта']
}
function questErrandStage(id,a=story()){
 return a.quest===id&&a.questSceneStep===1&&questWorldSecond[id]?1:0
}
function questErrandProp(id,a=story()){
 return questErrandStage(id,a)?questWorldSecond[id]:questWorldErrands[id]
}
function questErrandWindow(id){return seasonalQuests[id-18]?.[4]||({7:'night',17:'dusk'})[id]}
function questErrandProgress(id,a=story()){
 const total=questWorldSecond[id]?2:1
 return (a.count>=questGoal[id]?total:questErrandStage(id,a))+'/'+total
}
// Seven physical beats per story (start; A/B; AA/AB/BA/BB). No renumbering.
const questWorldTales=[
 [['tracks','mill','босые следы у мельницы'],['lantern','reeds','фонарь на берегу'],['sack','grove','мешок у старого амбара'],['timber','camp','брёвна для нового дома'],['rope','dock','причальный канат лодочника'],['sack','loft','мешки со спасённым зерном'],['plans','work','карту под досками']],
 [['pick','ridge','кирку у входа в шахту'],['hammer','ridge','молоток у стены'],['timber','ridge','подпорки у шахты'],['lantern','upper','сигнальный фонарь у тропы спасателей'],['plans','ridge','план скрытых тоннелей'],['bucket','bank','ведро у подземной воды'],['lantern','work','шахтёрскую лампу']],
 [['radio','work','радиоприёмник связистки'],['post','camp','стол с предупреждением'],['radio','loft','аномальный передатчик'],['satchel','upper','сумку разведчика перевала'],['timber','ridge','материалы для укрытия'],['antenna','upper','работающую антенну'],['reel','work','плёнку из приёмника']],
 [['case','upper','контейнер с бортовой меткой'],['plans','loft','карту исчезнувшей Земли'],['antenna','upper','приёмник импульсов с орбиты'],['lens','ridge','навигационный визир'],['stakes','work','стойки второго причала'],['lantern','upper','орбитальный маяк'],['book','loft','бортовой журнал']],
 [['bottle','bank','бутылку с красной нитью'],['post','loft','тайник для послания'],['letter','camp','письмо с картой'],['letter','trail','письмо адресату'],['tablet','loft','футляр для музейного письма'],['plans','trail','карту с первой улицей'],['letter','camp','лист с отметкой о доставке']],
 [['gear','mill','деталь от незнакомой мельницы'],['bench','work','верстак с новым крылом'],['lantern','grove','сигнальный фонарь'],['gear','loft','крыло с подписью'],['tablet','mill','дощечку с именем механизма'],['satchel','ridge','сумку гонца соседней долины'],['letter','loft','письма от соседей']],
 [['ticket','trail','билет без станции назначения'],['ticket','camp','два билета у нового костра'],['book','work','журнал рейсов'],['satchel','trail','сумку попутчика'],['ticket','camp','старый проездной'],['book','loft','журнал с исправленными датами'],['tablet','ridge','снимок кондуктора']],
 [['plant','work','горшок с необычным ростком'],['plant','loft','дерево с металлическими листьями'],['sack','trail','пакеты с семенами'],['plant','upper','образец для исследователей'],['plant','grove','дерево в зимнем саду'],['lantern','trail','фонарь на аллее'],['crate','upper','ящик с образцами семян']],
 [['bread','camp','две половинки лепёшки'],['rope','bank','канат старой лодки'],['bread','grove','ужин у тропы'],['bench','work','стол со старой закваской'],['sack','dock','мешок островного зерна'],['tracks','grove','лисьи следы'],['tablet','loft','первую печать долины']],
 [['stakes','dock','опору с отметкой воды'],['bell','bank','колокол под сваями'],['plans','loft','карту старого озера'],['bell','dock','вечерний колокол'],['rope','upper','катушку каната разведчиков'],['timber','dock','доски для пристани'],['plans','camp','карту паводка для нового поселения']]
]
const questWorldResidents=[1,3,4,6,9,14,15,11,1,16]
const questWorldReduced=matchMedia('(prefers-reduced-motion: reduce)')
const questWorldButtons=new Map(),questWorldSites=new Map()
let questWorldLayoutKey='',questWorldDrawn=[]
function questPlaceHint(place){
 return place==='mill'&&s.l[1]?'у мельницы, со стороны костра':questWorldPlaces[place][2]
}
function questTaleClue(p){return questWorldTales[p.id]?.[p.a<0?0:p.b<0?1+p.a:3+p.a*2+p.b]}
function questTaleHint(p){
 const a=questTaleClue(p),req=sagaStages(p).at(-1)?.[2]
 return a?'На поляне осмотрите '+a[2]+' '+questPlaceHint(a[1])+sagaConditionText(req):''
}
function questErrandHint(id){
 const a=questErrandProp(id);return a?'Осмотрите '+a[2]+' '+questPlaceHint(a[1])+' на поляне':''
}
function questWorldCatalogue(){
 const a=story(),rows=[],q=a.quest
 if(offer&&q<0)rows.push({key:'offer',kind:'offer',id:offer.task,resident:offer.who.j,label:residentLabel(resident(offer.who.j))+' · '+questTitles[offer.task],live:offer.who})
 if(q>=0&&questWorldErrands[q]){
  const lq=lunarQuest(q),ready=completed(),found=questErrandProp(q,a),stage=questErrandStage(q,a)
  const open=lq?lunarQuestVisible(lq):questWindow(questErrandWindow(q))
  if(!lq||ready)rows.push({key:'task-'+q,kind:ready?'taskReward':'taskTalk',id:q,prop:questWorldErrands[q],
   resident:questResidentId(a,q),label:residentLabel(resident(questResidentId(a,q)))+' · '+(ready?'Награда: ':'')+questTitles[q]})
  if(!ready&&open)rows.push({key:'task-item-'+q+'-'+stage,kind:'taskItem',id:q,prop:found,label:questTitles[q]+' · '+found[2]})

 }
 if(q<0)for(let k=0;k<lunarQuestRows.length;k++){
  const id=lunarQuestStart+k,lq=lunarQuestRows[k]
  if(!seenQuest(id)&&lunarQuestVisible(lq))rows.push({key:'moon-'+id,kind:'lunarOffer',id,prop:questWorldErrands[id],label:lq.mark})
 }
 const p=a.saga
 if(p&&questTaleClue(p)){
  const id=p.id,req=sagaStages(p).at(-1)[2],ready=sagaReady(p),available=sagaCondition(p,req)
  rows.push({key:'tale-'+id,kind:!ready&&available?'taleItem':'taleTalk',id,prop:questTaleClue(p),resident:questWorldResidents[id],
    label:sagas[id][2]+' · '+(!ready&&available?questTaleClue(p)[2]:sagas[id][1])})
 }else if(!p)for(let id=0;id<sagas.length;id++)if(sagaEligible(id)){
  rows.push({key:'tale-offer-'+id,kind:'taleOffer',id,resident:questWorldResidents[id],prop:questWorldTales[id][0],label:sagas[id][1]+' · '+sagas[id][2]})
 }
 return rows
}
function questWorldLayout(rows){
 const city=urbanEnabled(),key=[epoch,s.c.world,plotKey,city,s.l.map(Boolean).join(''),...rows.map(r=>r.key+r.prop?.[1])].join('|')
 if(key===questWorldLayoutKey)return
 questWorldLayoutKey=key;questWorldSites.clear()
 const paths=city?[cityStreets.n,cityStreets.ew,cityNorthboundRaw].map(v=>ulist(v)):streets
 const lots=targets.flatMap((v,i)=>s.l[i]&&v?[v]:[])
 const houses=city?cityPlan().houses.flatMap(k=>{const box=registeredHouseBounds(k)?.source
  if(!box)return []
  const [x,y,w,h]=box;return [[(x+w*.5)*W/1536,(y+h*.63)*H/1024,w*W/1536,h*H/1024]]
 }):[]
 const used=[]
 for(const r of [...rows].sort((a,b)=>Number(b.kind==='taskItem')-Number(a.kind==='taskItem'))){
  if(r.live)continue
  let [x0,y0]=questWorldPlaces[r.prop?.[1]]||questWorldPlaces.camp
  if(r.prop?.[1]==='mill'&&s.l[1]&&targets[1]){
   const [mx,my]=targets[1],[cx,cy]=hearthPlace(),dx=cx-mx,dy=cy-my
   const gap=Math.max(1,Math.hypot(dx,dy)),offset=Math.max(23,targets[1][2]*.59)
   x0=mx+dx/gap*offset;y0=Math.min(318,my+dy/gap*offset+4)
  }
  let best=-Infinity,site=null
  for(let y=178;y<=318;y+=9)for(let x=45;x<=369;x+=9){
   if(used.some(([u,v])=>Math.hypot(u-x,(v-y)*1.18)<25))continue
   if(lots.some(([u,v,w,h])=>Math.abs(u-x)<Math.max(13,w*.54)&&Math.abs(v-h*.29-y)<Math.max(12,h*.58)))continue
   if(houses.some(([u,v,w,h])=>Math.abs(u-x)<w*.5+7&&Math.abs(v-y)<h*.57+4))continue
   const gap=paths.reduce((dist,path)=>{for(let k=1;k<path.length;k++)dist=Math.min(dist,guestSegDistance(x,y,path[k-1],path[k]));return dist},Infinity)
   if(gap<(city?11:7))continue
   if(city){
    const rx=x*1536/W,ry=y*1024/H
    if(ry<593&&rx>800&&rx<1112||ry<567&&rx>1200||Math.abs(ry-railLineY(rx))<25)continue
   }
   const v=-Math.hypot(x-x0,(y-y0)*1.2)+Math.min(26,gap)*.17
   if(v>best){best=v;site=[x,y]}
  }
  if(site){used.push(site);questWorldSites.set(r.key,site)}
 }
}
function questWorldActivate(row){
 if(document.hidden||vkHidden||overlayPause||document.querySelector('dialog[open]'))return false
 const a=story(),p=a.saga,match=questWorldCatalogue().find(r=>r.key===row.key&&r.kind===row.kind)
 if(!match)return false
 if(row.kind==='lunarOffer'){lunarQuestTake(row.id);return true}
 if(row.kind==='taleOffer'){
  command('taleStart',row.id);book(12);return true
 }
 if(row.kind==='taleItem'&&p?.id===row.id&&!sagaReady(p)&&sagaCondition(p,sagaStages(p).at(-1)[2])){
  p.n=sagaStages(p).at(-1)[2][1];soundFX('quest_step',6);save();render();book(12);return true
 }
 if(row.kind==='taskReward'&&a.quest===row.id&&completed()){
  command('reward',row.id);return true
 }
 if(row.kind==='taskItem'&&a.quest===row.id&&!completed()){
  // Recheck the live row rather than accepting a stale click after the window changed.
  if(questWorldSecond[row.id]&&!questErrandStage(row.id,a)){
   a.questSceneStep=1;soundFX('quest_step',6);save();render();explain(missionText(row.id));return true
  }
  a.count=questGoal[row.id];report(6,row.id);offerDelay=0;soundFX('quest_step',6);save();render()
  explain('Находка записана. Вернитесь за наградой: '+residentLabel(resident(questResidentId(a,row.id)))+' ждёт на поляне.');return true
 }
 book(12);return true
}
function questWorldButton(row,x,y,w,h){
 let button=questWorldButtons.get(row.key)
 if(!button){
  button=document.createElement('button');button.type='button';button.className='quest-world-hit'
  button.addEventListener('keydown',e=>{if(e.code==='Space')e.stopPropagation()})
  button.onclick=()=>questWorldActivate(button.questTarget)
  document.getElementById('scene').append(button);questWorldButtons.set(row.key,button)
 }
 button.questTarget=row
 if(button.getAttribute('aria-label')!==row.label){button.setAttribute('aria-label',row.label);button.title=row.label}
 // Keep the focus/touch box aligned to the physical silhouette.
 const styles={left:(x/W*100).toFixed(2)+'%',top:((y-h*.43)/H*100).toFixed(2)+'%',
   width:'max(30px,'+(w/W*100).toFixed(2)+'%)',height:'max(30px,'+(h/H*100).toFixed(2)+'%)'}
 for(const [k,v] of Object.entries(styles))if(button.style[k]!==v)button.style[k]=v
}
// Brightness-only palettes for procedural evidence, and matching grades for the
// existing character frames. Never run these filters on the map canvas.
const questWorldPalettes=new Map()
function questWorldBrightness(color,grade){
 if(grade===1||!color)return color
 let palette=questWorldPalettes.get(grade)
 if(!palette){palette=new Map();questWorldPalettes.set(grade,palette)}
 if(palette.has(color))return palette.get(color)
 const rgb=color.slice(1,7)
 const toned='#'+[0,2,4].map(k=>Math.round(parseInt(rgb.slice(k,k+2),16)*grade).toString(16).padStart(2,'0')).join('')+color.slice(7)
 palette.set(color,toned)
 return toned
}
function questWorldFoot(rows,t){
 questWorldDrawn=[]
 if(!booted||document.hidden||overlayPause||vkHidden)rows=[]
 questWorldLayout(rows)
 const flood=activeFlood()
 for(const row of rows){
  const pt=row.live?[row.live.x,row.live.y]:questWorldSites.get(row.key);if(!pt)continue
  const [x,y]=pt
  if(floodCutY(flood,y)!=null)continue
  questWorldDrawn.push({row,x,y})
 }
 questWorldDrawn.sort((a,b)=>a.y-b.y)
 const keys=new Set()
 for(const {row,x,y} of questWorldDrawn){
  const motion=questWorldReduced.matches?0:t, type=row.kind, actor=row.resident!=null
  const personH=actor?walkerSceneH(y):0
  const propH=Math.max(7.5,Math.min(13,7.5+(y-180)*.031))*(row.prop?.[0]==='tracks'?1.12:1)
  let px=x, py=y, clickWidth=Math.max(9,personH*.6)
  if(row.live){
   const p=row.live
   drawWalker({...p,moving:!questWorldReduced.matches,walk:motion*3},x,y,motion)
  }else{
   const hasProp=row.prop&&(type==='taleItem'||type==='taskItem'||type==='lunarOffer')
   if(hasProp)questWorldPaintProp(row.prop[0],x,y,propH,motion)
   if(actor){
    const offset=hasProp?Math.max(6,personH*.68):0
    const walking=!questWorldReduced.matches&&Math.cos(t*1.6+x*.01)>.53
    const ax=x-offset+(walking?Math.sin(t*2.7)*.9:0),ay=y-(hasProp?2:0)
    drawWalker({j:row.resident,face:hasProp?'right':'front',moving:walking,walk:t*4,social:0,cargo:false,
     questBrightness:1-.27*sceneNightBand()},ax,ay,motion)
    if(!hasProp){px=ax;py=ay}else{px=(x+ax)/2;clickWidth+=Math.abs(x-ax)}
   }
  }
  questWorldButton(row,px,py,clickWidth,Math.max(personH,propH))
  keys.add(row.key)
 }
 for(const [k,b] of questWorldButtons)if(!keys.has(k)){b.remove();questWorldButtons.delete(k)}
}
function questWorldPaintProp(kind,x,y,h,t,shadow=true){
 const grade=1-.18*sceneNightBand(),shade=color=>questWorldBrightness(color,grade)
 const q=ctx; q.save();q.translate(x,y);q.scale(Math.min(1.35,Math.max(.7,aspect))*h,h)
 if(shadow)oval(.03,-.01,.63,.14,'#17151063')
 const poly=(fill,points,edge='#352819',width=.035)=>{
  q.beginPath();q.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)q.lineTo(points[i],points[i+1])
  q.closePath();q.fillStyle=typeof fill==='string'?shade(fill):fill;q.fill()
  if(edge){q.lineWidth=width;q.strokeStyle=shade(edge);q.stroke()}
 }
 const finish=(a,b)=>{const g=q.createLinearGradient(-.38,-.9,.45,0);g.addColorStop(0,shade(a));g.addColorStop(1,shade(b));return g}
 const wood=finish('#d1a26d','#654328'),cloth=finish('#d9c29b','#806343'),bronze=finish('#dcb578','#806041')
 const iron=finish('#c1c6be','#556168'),paper=finish('#f7e3b4','#b78d5a')
 const patch=(u,v,w,j,c)=>oval(u,v,w,j,shade(c))
 const stroke=(x,y,u,v,c,w=.04)=>line(x,y,u,v,shade(c),w)
 const box=(w=.57,top=-.64)=>{
  poly('#684a31',[-w,-.15,-w,top,w*.4,top,w*.4,0]);poly('#51371f',[w*.4,top,w,top-.14,w,-.16,w*.4,0])
  poly(wood,[-w,top,-w*.45,top-.15,w,top-.14,w*.4,top])
  for(let j=1;j<=3;j++)stroke(-w+.035,top+j*.116,w*.37,top+j*.134,'#aa7e52',.035)
  stroke(-w*.68,top+.015,w*.18,-.05,'#513722',.09)
 }
 switch(kind){
 case 'tracks':
  for(let j=0;j<7;j++){
   const u=.65-j*.205,v=-.035-j*.12,dir=(j%2?1:-1)
   q.save();q.translate(u,v+dir*.08);q.rotate(.8+dir*.12)
   // Exposed soil / compressed snow on the rim, not an emissive badge.
   const snow=climate()===3,edge=snow?'#bac7c7':darkness>.52?'#c2a887':'#ac8964'
   patch(.018,.11,.086,.155,edge);patch(.018,-.033,.125,.141,edge)
   patch(-.013,.11,.062,.131,snow?'#51606a':'#493624')
   patch(-.012,-.041,.103,.119,snow?'#637889':'#59422e')
   for(let k=0;k<4;k++)patch((k-1.6)*.055,-.150-.018*k,.035,.047,snow?'#708499':(k%2?edge:'#85694c'))
   q.restore()
  }break
 case 'lantern':
  q.beginPath();q.arc(0,-.77,.16,3.14,6.28);q.lineWidth=.06;q.strokeStyle=shade('#5e4d35');q.stroke()
  poly(bronze,[-.27,-.67,-.36,-.16,-.25,-.06,.25,-.06,.32,-.16,.22,-.67])
  poly(finish('#eac785','#ab692f'),[-.2,-.60,-.245,-.19,.235,-.19,.17,-.60],'#4f3a29')
  const flicker=questWorldReduced.matches?.0:.07*Math.sin(t*5+x)
  poly('#ffe1a0',[-.078,-.23,-.09,-.34,.01,-.53-flicker,.106,-.32,.08,-.23],null)
  stroke(-.30,-.69,.25,-.69,'#514232',.07);stroke(-.31,-.13,.29,-.13,'#5d4931',.08)
  stroke(-.17,-.62,-.22,-.14,'#553c2a',.046);stroke(.15,-.62,.21,-.14,'#624833',.046)
  break
 case 'bucket':case 'pot':
  poly(kind==='bucket'?wood:bronze,[-.41,-.49,-.30,-.06,.28,-.04,.39,-.48])
  patch(-.01,-.49,.41,.13,'#53382b');patch(-.035,-.48,.33,.079,kind==='bucket'?'#6c939a':'#342b26')
  q.beginPath();q.arc(-.015,-.49,.37,Math.PI,Math.PI*2);q.strokeStyle=shade('#9a8769');q.lineWidth=.045;q.stroke()
  if(kind==='bucket'){for(let i=-2;i<=2;i++)stroke(i*.14,-.38,i*.107,-.09,'#58402c');stroke(-.37,-.35,.35,-.35,'#b1aa94',.067)}
  break
 case 'gear':case 'reel':case 'lens':case 'bell':
  if(kind==='bell'){
   poly(bronze,[-.37,-.1,-.28,-.29,-.16,-.64,0,-.73,.19,-.64,.28,-.29,.40,-.10])
   patch(0,-.10,.4,.10,'#785636');patch(0,-.095,.27,.055,'#3f3026');patch(.04,-.055,.065,.060,'#b99460');break
  }
  if(kind==='gear')for(let i=0;i<10;i++){
   q.save();q.translate(0,-.43);q.rotate(i*Math.PI/5)
   poly(wood,[-.07,-.37,.09,-.37,.09,-.48,-.07,-.48],'#5b402a');q.restore()
  }
  patch(0,-.43,.43,.365,kind==='gear'?'#906d43':'#987552')
  patch(-.03,-.445,.315,.272,kind==='lens'?'#668a99':kind==='reel'?'#42464a':'#bd9461')
  if(kind==='lens'){patch(-.095,-.51,.19,.09,'#86b4ba');stroke(-.13,-.55,.1,-.65,'#d0e7e4',.041)}
  else{for(let i=0;i<5;i++){const a=i*Math.PI*.4;patch(.226*Math.cos(a)-.02,-.44+.18*Math.sin(a),.048,.043,'#4e3b31')}patch(0,-.43,.085,.075,'#a5a18e')}
  break
 case 'pick':case 'hammer':
  stroke(-.51,-.03,.32,-.68,'#503422',.17);stroke(-.51,-.04,.32,-.69,'#a5794a',.095)
  if(kind==='pick')poly(iron,[.13,-.87,.35,-.79,.65,-.48,.34,-.53,.25,-.62,.17,-.54,-.055,-.59])
  else poly(iron,[.14,-.82,.38,-.82,.62,-.52,.47,-.39,.22,-.57,.13,-.64])
  break
 case 'timber':case 'kindling':case 'stakes':
  for(let j=0;j<5;j++){
   const u=-.47+j*.21,v=-(j%2)*.14,jj=(j%3)*.07
   stroke(u,v-.03,u+.3+jj,-.42+v,'#523c2a',kind==='kindling'?.09:.20)
   stroke(u+.012,v-.05,u+.3+jj,-.44+v,kind==='stakes'?'#ac8662':'#916846',kind==='kindling'?.045:.11)
   if(kind==='timber')patch(u,v-.019,.095,.063,'#ba925f')
  }
  if(kind==='kindling')stroke(-.25,-.29,.40,-.25,'#c8af84',.055)
  break
 case 'bottle':
  poly(finish('#7c9a7f','#3d5d49'),[-.33,-.07,-.33,-.46,-.15,-.64,-.14,-.84,.095,-.86,.13,-.64,.29,-.51,.29,-.12,.15,-.03])
  poly(paper,[-.23,-.23,-.23,-.4,.15,-.46,.21,-.27],'#b3a072')
  stroke(-.13,-.79,.13,-.79,'#a6372e',.071);stroke(.096,-.78,.24,-.56,'#ac4133',.047)
  stroke(-.27,-.41,-.25,-.19,'#9fb5a4',.045)
  break
 case 'bread':
  for(const s of [-1,1]){
   patch(s*.27,-.12,.26,.17,'#72441d');patch(s*.27,-.17,.23,.14,'#b67537')
   stroke(s*.37,-.25,s*.20,-.22,'#ecc582',.036);stroke(s*.35,-.201,s*.19,-.17,'#dba767',.025)
  }break
 case 'rope':
  for(let i=0;i<4;i++){q.beginPath();q.ellipse(-.07+i*.04,-.14+i*.018,.36-i*.055,.13-i*.021,-.08,0,Math.PI*2)
   q.strokeStyle=i%2?'#745837':'#aa875a';q.lineWidth=.051;q.stroke()}
  stroke(.2,-.13,.54,-.13,'#ac8c68',.063);break
 case 'plants':case 'plant':
  poly(wood,[-.36,-.35,-.25,-.04,.3,-.03,.38,-.35])
  patch(0,-.35,.37,.11,'#605040')
  for(let j=0;j<6;j++){
   const u=(j-2.5)*.123,v=-.69-.09*(j%3)
   stroke(0,-.36,u,v,'#526838',.036)
   q.save();q.translate(u,v);q.rotate((j-2.5)*.37)
   patch(.027,-.03,.14,.071,j%2?'#9ca66a':'#516d3a');q.restore()
  }break
 case 'paper':case 'letter':case 'plans':case 'ticket':case 'book':case 'tablet':
  poly('#674c33',[-.49,-.12,-.33,-.50,.51,-.44,.36,-.06])
  poly(kind==='tablet'?wood:paper,[-.49,-.16,-.33,-.56,.51,-.49,.36,-.095])
  if(kind==='letter'){stroke(-.44,-.2,.03,-.34,'#987454');stroke(.03,-.34,.43,-.17,'#987454');patch(.026,-.32,.064,.043,'#aa5141')}
  else if(kind==='plans'){stroke(-.28,-.4,.31,-.28,'#657674',.033);stroke(-.22,-.46,-.10,-.2,'#657674',.038);stroke(.08,-.45,.17,-.18,'#657674',.035)}
  else {for(let j=0;j<3;j++)stroke(-.25,-.43+j*.085,.25,-.40+j*.087,kind==='tablet'?'#b9b5a4':'#84684e',.036)}
  break
 case 'radio':case 'antenna':case 'case':case 'post':case 'bench':case 'crate':
  box(kind==='bench'?.67:.57,kind==='radio'?-.68:-.56)
  if(kind==='radio'){patch(-.28,-.38,.13,.145,'#433e35');patch(.16,-.39,.077,.061,'#d6a957');stroke(.22,-.62,.44,-.95,'#b7b3a4')}
  if(kind==='antenna'){stroke(0,-.51,0,-1.03,'#a1aeb0',.075);for(const j of [0,.16,.29])stroke(-.35+j,-.97+j*.60,.35-j,-.97+j*.60,'#a1aeb0',.047)}
  if(kind==='case')poly(iron,[-.32,-.55,.29,-.55,.28,-.25,-.32,-.24])
  if(kind==='post'){poly('#775342',[-.44,-.43,-.27,-.81,.16,-.81,.42,-.50]);stroke(-.28,-.46,.17,-.47,'#d2b37a',.059)}
  if(kind==='bench'){stroke(-.42,-.61,-.12,-.81,'#7f7061',.09);stroke(.18,-.53,.49,-.62,'#444a46',.10)}
  break
 default:
  poly(cloth,[-.46,-.09,-.39,-.48,-.19,-.57,-.19,-.69,.16,-.7,.20,-.57,.37,-.46,.46,-.13,.27,-.04,-.25,0])
  stroke(-.18,-.60,.19,-.615,'#78583d',.062)
  stroke(-.33,-.40,-.22,-.11,'#b29a70',.055);patch(.17,-.33,.115,.076,'#a98a62')
 }
 q.restore()
}
