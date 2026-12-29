/* ISKRA_YETI_V91: authored Work V5 body and synchronized mouth steam, real swept U route. */
window.iskraDawnYetiV5=(()=>{
 const marks=[[296,204],[354,222],[402,226],[436,238],[438,267],[429,300],[427,335],[475,355],[522,343],[539,297],[560,267],[595,246],[617,202]].map(([x,y])=>[x*400/866,y*340/581]);
 const STOP=7,CORRIDOR=.065;
 const P=2, pause=16.2;
 let diag={phase:"idle",spawns:0,queueCalls:0,drawCalls:0,stamps:0,reason:"",route:0,halt:null};
 const height=y=>walkerSceneH(y)*1.70;
 const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function cellFree(x,y,b){return !b.some(r=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3]);}
 function clear(a,b,boxes){const n=Math.max(1,Math.ceil(d(a,b)/.55));for(let k=0;k<=n;k++){let f=k/n;if(!cellFree(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,boxes))return false;}return true}
 function nearest(p,b,range=30){
  if(cellFree(...p,b))return p;
  let best=null,dd=Infinity;
  for(let dy=-range;dy<=range;dy+=P)for(let dx=-range;dx<=range;dx+=P){const r=Math.hypot(dx,dy);if(r>range||r>=dd)continue;const q=[p[0]+dx,p[1]+dy];if(cellFree(...q,b)){best=q;dd=r}}
  return best;
 }
 function join(a,b,boxes){
  if(clear(a,b,boxes))return [a,b];
  const l=Math.floor((Math.min(a[0],b[0])-50)/P)*P,r=Math.ceil((Math.max(a[0],b[0])+50)/P)*P,
        t=Math.floor((Math.min(a[1],b[1])-44)/P)*P,v=Math.ceil((Math.max(a[1],b[1])+44)/P)*P;
  const nodes=new Map(),open=[];
  const id=(x,y)=>x+','+y;
  const add=(x,y,prev,g)=>{const key=id(x,y),old=nodes.get(key);if(old&&old.g<=g)return;
    const n={x,y,prev,g,f:g+Math.hypot(x-b[0],y-b[1])};nodes.set(key,n);open.push(n)};
  for(let y=Math.floor(a[1]/P)*P-P;y<=a[1]+2*P;y+=P)for(let x=Math.floor(a[0]/P)*P-P;x<=a[0]+2*P;x+=P){const q=[x,y];if(clear(a,q,boxes))add(x,y,null,d(a,q))}
  let result=null,iterations=0;
  while(open.length&&iterations++<12000){
   let i=0;for(let j=1;j<open.length;j++)if(open[j].f<open[i].f)i=j;
   const n=open.splice(i,1)[0],p=[n.x,n.y];if(nodes.get(id(n.x,n.y))!==n)continue;
   if(d(p,b)<P*3&&clear(p,b,boxes)){result=[b,p];for(let z=n.prev;z;z=z.prev)result.push([z.x,z.y]);result.push(a);result.reverse();break}
   for(let dy=-P;dy<=P;dy+=P)for(let dx=-P;dx<=P;dx+=P){if(!dx&&!dy)continue;const x=n.x+dx,y=n.y+dy,q=[x,y];if(x<l||x>r||y<t||y>v||!clear(p,q,boxes))continue;add(x,y,n,n.g+Math.hypot(dx,dy))}
  }
  if(!result)return null;
  const out=[result[0]];for(let i=0;i<result.length-1;){let j=result.length-1;while(j>i+1&&!clear(result[i],result[j],boxes))j--;out.push(result[j]);i=j}
  return out;
 }
 // Build one connected swept-free navmesh rather than independently snapping
 // each waypoint: a close free point may be in a pocket unreachable from the
 // previous leg. Choose the component closest to every authored mark.
 function connectedRoute(boxes,waypoints){
  const minX=Math.max(2,Math.floor((Math.min(...waypoints.map(p=>p[0]))-62)/P)*P),
    maxX=Math.min(398,Math.ceil((Math.max(...waypoints.map(p=>p[0]))+62)/P)*P),
    minY=Math.max(2,Math.floor((Math.min(...waypoints.map(p=>p[1]))-60)/P)*P),
    maxY=Math.min(338,Math.ceil((Math.max(...waypoints.map(p=>p[1]))+65)/P)*P);
  const nx=Math.floor((maxX-minX)/P)+1,ny=Math.floor((maxY-minY)/P)+1,N=nx*ny;
  const xy=i=>[minX+(i%nx)*P,minY+Math.floor(i/nx)*P];
  const free=new Uint8Array(N),group=new Int32Array(N);group.fill(-1);
  for(let i=0;i<N;i++)free[i]=cellFree(...xy(i),boxes)?1:0;
  const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
  const edges=new Uint8Array(N);
  for(let i=0;i<N;i++)if(free[i]){
   const x=i%nx,y=Math.floor(i/nx),a=xy(i);
   for(let q=0;q<8;q++){const [dx,dy]=offsets[q],u=x+dx,v=y+dy;if(u<0||u>=nx||v<0||v>=ny)continue;
    const j=v*nx+u;if(free[j]&&clear(a,xy(j),boxes))edges[i]|=1<<q;
   }
  }
  function each(i,fn){for(let q=0;q<8;q++)if(edges[i]&(1<<q)){const [dx,dy]=offsets[q];fn(i+dx+dy*nx,q<4?P:P*Math.SQRT2)}}
  // Entry, halt, exit are joint soft targets, not seven mandatory vertices.
  // The actual U is a preferred corridor: each half has a small per-meter
  // penalty for leaving the drawn centerline. Search both halves from all
  // nearby entrance/exit candidates, then select a common halt once.
  const targetStop=Math.min(STOP,waypoints.length-2);
  const halt=waypoints[targetStop],head=waypoints.slice(0,targetStop+1),tail=waypoints.slice(targetStop);
  const pd=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-dx*f,p[1]-a[1]-dy*f)};
  const corridor=(p,chain)=>Math.min(...chain.slice(1).map((b,i)=>pd(p,chain[i],b)));
  function field(seed,chain){
   const ds=new Float64Array(N);ds.fill(Infinity);
   const prev=new Int32Array(N);prev.fill(-1);
   const soft=new Float32Array(N),heap=[];
   function push(n){heap.push(n);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=n[0])break;heap[i]=heap[p];i=p}heap[i]=n;}
   function pop(){const a=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=last[0])break;heap[i]=heap[j];i=j}heap[i]=last}return a}
   for(let i=0;i<N;i++)if(free[i]){
    const p=xy(i),dev=d(p,seed);soft[i]=Math.min(40,corridor(p,chain));
    // Keep an entrance/exit within 12 if possible; permit 25 only if
    // locally blocked. Moving the endpoints has a distinct strong cost.
    if(dev<=25){ds[i]=dev*3.5+Math.max(0,dev-12)*4;push([ds[i],i])}
   }
   while(heap.length){const [g,i]=pop();if(g!==ds[i])continue;
    each(i,(j,c)=>{const g2=g+c*(1+CORRIDOR*(soft[i]+soft[j])*.5);if(g2<ds[j]){ds[j]=g2;prev[j]=i;push([g2,j])}});
   }
   return {ds,prev,soft};
  }
  const f=field(waypoints[0],head),g=field(waypoints.at(-1),tail);
  let nearestHalt=Infinity,reachableCount=0;
  const reachable=i=>free[i]&&Number.isFinite(f.ds[i])&&Number.isFinite(g.ds[i]);
  for(let i=0;i<N;i++)if(reachable(i)){reachableCount++;nearestHalt=Math.min(nearestHalt,d(xy(i),halt));}
  diag.nearestHalt=Number.isFinite(nearestHalt)?Math.round(nearestHalt*10)/10:null;diag.reachable=reachableCount;
  // Preserve the conspicuous bottom of the U, not a shallow straight
  // shortcut above the village. Only enlarge the target if no safe stop
  // within 20 units is physically connected to both entrances.
  const haltRadius=Math.min(35,Math.max(10,nearestHalt+3));
  let stop=-1,bestCost=Infinity;
  for(let i=0;i<N;i++)if(reachable(i)){
   const delta=d(xy(i),halt);if(delta>haltRadius)continue;
   const score=f.ds[i]+g.ds[i]+delta*5.5+Math.max(0,halt[1]-xy(i)[1]-5)*3;
   if(score<bestCost){bestCost=score;stop=i}
  }
  if(stop<0){diag.reason="no connected halt between entrances";return null;}
  function trace(prev,chain){
   const out=[];for(let i=stop;i!==-1;i=prev[i])out.push(xy(i));return out;
  }
  const forward=trace(f.prev,head).reverse(),backward=trace(g.prev,tail);
  function simplify(c,chain){
   const out=[c[0]];
   for(let k=0;k<c.length-1;){
    let j=c.length-1;
    const cost=(a,b)=>{let l=d(a,b),sum=0,n=Math.max(1,Math.ceil(l/2));for(let i=0;i<=n;i++){const f=i/n;sum+=Math.min(40,corridor([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f],chain));}return l*(1+CORRIDOR*sum/(n+1))};
    const cum=[0];for(let z=k+1;z<c.length;z++)cum.push(cum.at(-1)+cost(c[z-1],c[z]));
    while(j>k+1&&(!clear(c[k],c[j],boxes)||cost(c[k],c[j])>cum[j-k]*1.015+.05))j--;
    out.push(c[j]);k=j;
   }
   return out;
  }
  const a=simplify(forward,head),b=simplify(backward,tail);
  const path=a.concat(b.slice(1)),stopIndex=a.length-1;
  if(path.length<3||stopIndex===0||stopIndex===path.length-1)return null;
  diag.snap=[d(path[0],waypoints[0]),d(path[stopIndex],halt),d(path.at(-1),waypoints.at(-1))].map(x=>Math.round(x*10)/10);
  diag.knots=path.map(p=>p.map(x=>Math.round(x*10)/10));
  return {path,stopIndex};

 }
 function build(boxes,waypoints=marks){
  const solution=connectedRoute(boxes,waypoints);
  if(!solution){diag.reason=diag.reason||"no connected route";return null;}
  const {path,stopIndex}=solution;
  // Rounding is constrained by swept collision; authored halt remains fixed.
  const dense=[path[0]];let stopDense=0;
  for(let i=1;i<path.length;i++){
   const p=path[i],a=path[i-1],b=path[i+1],len=d(a,p),next=b?d(p,b):0;
   if(i!==stopIndex&&b&&len>1&&next>1){
    const R=Math.min(3.2,len*.28,next*.28),u=[p[0]+(a[0]-p[0])*R/len,p[1]+(a[1]-p[1])*R/len],v=[p[0]+(b[0]-p[0])*R/next,p[1]+(b[1]-p[1])*R/next],curve=[u];
    for(let n=1;n<=8;n++){const f=n/8,g=1-f;curve.push([g*g*u[0]+2*f*g*p[0]+f*f*v[0],g*g*u[1]+2*f*g*p[1]+f*f*v[1]])}
    if(clear(dense.at(-1),u,boxes)&&curve.every((q,k)=>!k||clear(curve[k-1],q,boxes))){dense.push(...curve);continue}
   }
   dense.push(p);if(i===stopIndex)stopDense=dense.length-1;
  }
  let total=0;const segments=[];for(let i=1;i<dense.length;i++){const a=dense[i-1],b=dense[i],len=d(a,b);if(len<.001)continue;segments.push({a,b,len,from:total,to:total+len,angle:Math.atan2(b[1]-a[1],b[0]-a[0])});total+=len}
  const stopDistance=dense.slice(1,stopDense+1).reduce((n,p,i)=>n+d(dense[i],p),0)
  return {segments,total,stopDistance,stop:dense[stopDense],start:dense[0],end:dense.at(-1)};
 }
 // Visible buildings and actual ground contacts are different shapes.
 // The walker is tiny near the forest, while base footprints remain solid.
 function obstacles(){
  const strict=[],ground=[],sites=[];
  const low=marks[STOP][1],high=Math.max(marks[0][1],marks.at(-1)[1]);
  const actorH=y=>{const t=Math.max(0,Math.min(1,(y-high)/Math.max(1,low-high)));return height(y)*(.22+.78*t*t*(3-2*t))};
  const body=(x,y,w,h,footW=w*.83,type='hut',left=x-w*.5,top=y-h)=>{
   if(![x,y,w,h,footW,left,top].every(Number.isFinite)||w<=0||h<=0)return;
   const actor=actorH(y),visualPad=actor*.25*Math.max(1,aspect)+.5;
   // Cover visible art, but not a whole actor-height area in front of it.
   strict.push([left-visualPad,top-.8,left+w+visualPad,y+1.6]);
   // Roofs and distant walls may overlap a pedestrian behind them by
   // painter's order. Only the complete base footprint is impassable.
   const footPad=Math.max(.55,actor*.075)*Math.max(1,aspect);
   ground.push([x-footW*.5-footPad,y-Math.max(2.5,h*.22)-footPad,x+footW*.5+footPad,y+Math.max(1.7,h*.08)+footPad]);
   sites.push({type,x,y,w,h,footW});
  };
  for(const a of dawnHutDecorPlan())if(dawnDecorHutPhase(a.id)>0)body(a.x,a.y,a.w,a.h,a.w*.83,'hut:'+a.id);
  for(const a of sceneryQueue){
   if(a.valley){const f=valleyAtlas[a.id];if(f){const w=a.h*f[2]/f[3]*Math.min(1,aspect);body(a.x,a.y,w,a.h,w*.83,'valley:'+a.id)}continue;}
   if(a.leaf)for(const z of a.leaf.firstForestBatch??[a.leaf]){
    if(!z.source||!z.foot||introTreeOutside(z))continue;
    const [x,y]=uxy(z.foot),r=[x-2.7,y-1.6,x+2.7,y+1.5];
    strict.push(r);ground.push(r); // physical roots, never entire tree crowns
   }
  }
  for(const i of order)if(sourceOnField(i)){
   const [x,y]=worldSourceFoot(i);if(x<75||x>350||y<55||y>280)continue;
   const size=earlyVisualSide(i),art=buildingArt(i),g=art?.width>0&&art?.height>0?seatGeometry(art,x,y,size):null;
   if(g?.w>0&&g?.h>0){body(x,y,g.w,g.h,Math.max(g.half*2||0,g.w*.50),'source:'+i,g.x,g.y)}
   else body(x,y,size*.7,size*.75,size*.60,'source:'+i)
  }
  return {strict,ground,sites};
 }
 function position(path,distance){
  const s=path.segments.find(r=>distance<=r.to+.00001)??path.segments.at(-1); if(!s)return null;
  const f=Math.max(0,Math.min(1,(distance-s.from)/s.len));return [s.a[0]+(s.b[0]-s.a[0])*f,s.a[1]+(s.b[1]-s.a[1])*f,s.angle];
 }
 // Native depth: only the feet determine foreground/background.
 function treeDepth(a){return a.y}
 // Some distant trees are drawn as a single cached cluster at the last
 // trunk depth. Split only a nearby cluster whose trunks straddle the
 // actor's feet. Preserve native record indices and sort actual feet.
 function splitForestDepth(a){
  const n=meadowDepthQueue.length;let count=0;
  for(let i=0;i<n;i++){
   const o=meadowDepthQueue[i],leaf=o.kind===1&&o.payload?.leaf,trees=leaf?.firstForestBatch;
   if(!trees?.length||!leaf.bounds)continue;
   const [l,,r]=leaf.bounds,k=W/1536;
   if(a.x+a.h*.46*aspect<l*k||a.x-a.h*.46*aspect>r*k)continue;
   const feet=trees.map(z=>uxy(z.foot)[1]);
   if(!feet.some(y=>y<a.y)||!feet.some(y=>y>a.y))continue;
   const payload=o.payload,rank=o.rank;
   // Reuse existing record for tree 0 (its queue sequence stays valid).
   o.y=feet[0];o.id=trees[0].id;o.payload={...payload,leaf:trees[0],y:feet[0]};
   for(let j=1;j<trees.length;j++)pushMeadowTypedDepth(feet[j],trees[j].id,1,{...payload,leaf:trees[j],y:feet[j]},rank);
   count++;
  }
  return count;
 }
 function sizeFactor(a){
  const p=a.path,forestY=Math.max(p.start[1],p.end[1]);
  // One curve for both legs: at identical world Y the scale is identical.
  const t=Math.max(0,Math.min(1,(a.y-forestY)/Math.max(1,p.stop[1]-forestY)));
  return .22+.78*t*t*(3-2*t);
 }
 const ACTIONS=[0,0,0,0,0,0,0,1,1,2,2,3,3,4,4,5,5,5,5,5,5,5,4,4,3,3,2,2,1,1,6,6,6,6,6,6,7,7,8,8,9,9,10,10,11,11,11,11,11,11,11,11,11,11,11,11,10,10,9,9,8,8,7,7,12,12,12,12,12,12,12,13,13,14,14,15,15,16,16,17,17,18,18,18,18,19,19,20,20,21,21,22,22,23,23,0,0,0,0,0,0,0,0,0,0,0,0,0];
 let image=null,failed=false;
 function warm(){if(image&&!failed)return;failed=false;image=new Image();image.onerror=()=>{failed=true};image.src='./dawn-yeti-v5.webp?v=89';}
 const ready=()=>!!image?.complete&&image.naturalWidth===768;
 function make(){warm();diag={phase:"spawned",spawns:diag.spawns+1,queueCalls:0,drawCalls:0,stamps:0,reason:"",route:0,halt:null};return {i:5,age:0,life:999,ready:false,pending:0,x:marks[0][0],y:marks[0][1],distance:0,gait:0,pauseAge:0,stopped:false,done:false,opacity:0,dir:1}}
 function begin(a){
  const {strict,ground,sites}=obstacles();diag.boxes=ground.length;diag.sites=sites;diag.mode="visual";
  let path=build(strict),visual=path,strictStats={reason:diag.reason,nearestHalt:diag.nearestHalt,reachable:diag.reachable,knots:diag.knots,snap:diag.snap};
  // Keep the visible silhouette clearance whenever feasible; don't turn a
  // nearby roof into a region-wide wall or force a huge backtrack.
  if(!path||path.total>320||d(path.stop,marks[STOP])>15){
   diag.reason="";diag.mode="footprint";path=build(ground);
   if(visual&&(!path||visual.total<=path.total*1.12+8&&d(visual.stop,marks[STOP])<=d(path.stop,marks[STOP])+3)){
    path=visual;diag.mode="visual";Object.assign(diag,strictStats)
   }
  }
  diag.strict=!!visual;
  if(!path){diag.phase="failed";diag.reason=(diag.reason||"no connected route")+" nearest="+(diag.nearestHalt??"-")+" reachable="+diag.reachable;a.done=true;return false}
  a.path=path;a.ready=true;diag.phase="walking";diag.route=path.total;diag.halt=path.stop;locate(a);return true;
 }
 function locate(a){const p=position(a.path,a.distance);if(!p){a.done=true;return}a.x=p[0];a.y=p[1];a.angle=p[2];a.dir= Math.cos(p[2])>0?-1:1;a.h=height(a.y)*sizeFactor(a);a.opacity=Math.min(1,a.distance/5,(a.path.total-a.distance)/5)}
 function currentFrame(a){if(a.standing){const n=Math.min(ACTIONS.length-1,Math.floor(a.pauseAge*20+1e-6)%ACTIONS.length);return {body:20+ACTIONS[n],breath:n>=44&&n<60?n-44:-1}}return {body:Math.floor(a.gait+1e-6)%20,breath:-1}}
 function advance(a,dt,stamp){
  if(!a.ready||a.done)return;
  a.age+=dt;
  for(let n=0;dt>1e-6&&n<100;n++){
   if(!a.stopped&&!a.skipPause&&a.distance>=a.path.stopDistance-1e-5){
    a.standing=true;const u=Math.min(dt,pause-a.pauseAge);a.pauseAge+=u;dt-=u;
    if(a.pauseAge>=pause-1e-6){a.stopped=true;a.standing=false;a.gait=5}continue
   }
   a.standing=false;
   const v=160*a.h/214/Math.hypot(Math.cos(a.angle)/Math.max(.1,aspect),Math.sin(a.angle));
   const gaitEnd=Math.floor(a.gait+1e-6)+1;
   const limit=a.stopped||a.skipPause?a.path.total:a.path.stopDistance;
   const u=Math.min(dt,(gaitEnd-a.gait)/20,Math.max(0,limit-a.distance)/v);
   if(u<1e-7){a.distance=limit;if(limit===a.path.total)a.done=true;locate(a);continue}
   a.distance=Math.min(limit,a.distance+u*v);a.gait+=u*20;dt-=u;
   locate(a);
   if(a.gait>=gaitEnd-1e-6){a.gait=gaitEnd;const c=gaitEnd%20;if(c===0||c===10){
     const side=c===0?-1:1,lead=a.h*.12*Math.max(.7,aspect),lateral=a.h*.045;
     const p=position(a.path,Math.min(a.path.total,a.distance+lead)),angle=p[2];
     diag.stamps++;stamp({x:p[0]-Math.sin(angle)*side*lateral,y:p[1]+Math.cos(angle)*side*lateral,dir:Math.cos(angle)>0?1:-1,angle:angle*180/Math.PI,fade:a.opacity,scale:sizeFactor(a)});
   }}
   if(a.distance>=a.path.total-1e-6){a.done=true;diag.phase="completed";return}
  }
 }
 function paint(a){
  if(!ready()||a.opacity<.01)return;
  diag.drawCalls++;
  const f=currentFrame(a),sx=f.body%8*96,sy=Math.floor(f.body/8)*96,k=a.h/214,side=256*k;
  ctx.save();ctx.globalAlpha*=Math.min(.94,a.opacity);
  paintMeadowActorShadow(image,sx,sy,96,96,a.x,a.y,-side*.5*aspect,-240*k,side*aspect,side,'human',a.dir<0);
  ctx.translate(a.x,a.y);ctx.scale(aspect*a.dir,1);
  ctx.drawImage(image,sx,sy,96,96,-128*k,-240*k,side,side);
  if(f.breath>=0)ctx.drawImage(image,f.breath*36,576,36,36,-130*k,-301*k,96*k,96*k);
  ctx.restore()
 }
 function queue(add,flood,t,a,allowed,stamp){
  if(!a||a.done||flood)return;
  diag.queueCalls++;
  if(!a.ready){if(failed){diag.phase="failed";diag.reason="asset error";a.done=true;return}if(!ready()){diag.phase="waiting image";return;}if(!begin(a))return;}
  const ms=performance.now();const dt=a.lastMS==null?0:Math.min(.20,Math.max(0,(ms-a.lastMS)/1000));a.lastMS=ms;
  if(allowed()){if(!a.done)diag.phase=a.standing?"halt":"walking";advance(a,dt,stamp);}else diag.phase="paused";
  diag.pos=[a.x,a.y].map(x=>Math.round(x*10)/10);diag.pause=a.pauseAge;diag.distance=a.distance;diag.opacity=a.opacity;diag.height=a.h;diag.scale=sizeFactor(a);
  if(!a.done&&a.opacity>.01){diag.splits=splitForestDepth(a);add(treeDepth(a),'yeti-mystic',()=>paint(a),2);}
 }
 function hit(a,x,y){const h=a?.h||0;return a?.i===5&&a.ready&&!a.done&&a.opacity>.12&&Math.abs(x-a.x)<h*.46*Math.max(1,aspect)&&y>=a.y-h-1&&y<=a.y+2}
 function depart(a){return {...a,skipPause:true,stopped:true,standing:false,lastMS:null}}
 const status=()=>({...diag,ready:ready(),failed,loaded:image?.naturalWidth||0});
 return {warm,ready,make,queue,hit,depart,build,position,marks,advance,currentFrame,locate,status,treeDepth,sizeFactor,splitForestDepth,obstacles,begin,actions:ACTIONS};
})();
