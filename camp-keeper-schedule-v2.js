/* ISKRA_CAMP_KEEPER_SCHEDULE_V1 — genuine authored idle + complete tending action.
 * Uses the existing exact keeper0 and idle0 atlas registration, feet, shadow,
 * depth sort, and bounded image loader. No simulation or new asset. */
(function(){
 function install(){
  if(window.iskraCampKeeperSchedule||typeof campKeepers!=='function')return;
  const old=campKeepers,IDLE_LOOP=2.5,ACTION=2,START_FRAME=34;
  let state=null;
  function hash(x){x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296}
  function mode(){return calamityReduced()||firstIceHearthStrength()<=.05?'hold':darkness>.52?'night':'day'}
  function plan(st,t,kind){
   st.mode=kind;
   if(kind==='hold'){st.next=Infinity;return}
   // Quantize only the next start to the boundary of the idle breathing loop.
   // Gaps from one throw start to the next: 22–44.5s, or 72–124.5s at night.
   const n=kind==='night'?22:10,lo=kind==='night'?70:20;
   const gap=lo+IDLE_LOOP*Math.floor(hash(st.seed+(++st.seq)*0x9e3779b9)*n);
   st.next=st.idleSince+Math.ceil(Math.max(0,t-st.idleSince+gap)/IDLE_LOOP-1e-8)*IDLE_LOOP
  }
  function fresh(t,kind){
   const runs=Number(s.c.runs)||0;
   state={owner:s.c,runs,seed:(Math.imul(runs+1,0x27d4eb2d)^0x4ca51f31)|0,seq:0,idleSince:t,start:-Infinity,next:Infinity,mode:''};
   plan(state,t,kind)
  }
  const exact=role=>firstViewReady(firstViews.get(role+'0'))||!!firstStrip(role,0);
  function pose(t){
   const kind=mode();
   if(!state||state.owner!==s.c||state.runs!==(Number(s.c.runs)||0)||t<state.idleSince)fresh(t,kind);
   const st=state;
   // An action may finish across dusk/dawn, but never into a frozen fire.
   if(kind==='hold'&&st.mode!=='hold'){st.start=-Infinity;st.idleSince=t;plan(st,t,kind)}
   if(Number.isFinite(st.start)){
    const elapsed=t-st.start;
    if(elapsed>=0&&elapsed<ACTION)return {role:'keeper',frame:(START_FRAME+Math.min(39,Math.floor(elapsed*20+1e-8)))%40};
    st.idleSince=st.start+ACTION;st.start=-Infinity;plan(st,Math.max(t,st.idleSince),kind)
   }
   if(st.mode!==kind)plan(st,t,kind);
   if(kind!=='hold'&&t>=st.next){
    // No repeated catch-up throws after backgrounding, pause, or a slow frame.
    if(t-st.next>3)plan(st,t,kind);
    else if(exact('keeper')){st.start=t;return {role:'keeper',frame:START_FRAME}}
    else st.next=st.idleSince+Math.ceil((t-st.idleSince+IDLE_LOOP)/IDLE_LOOP-1e-8)*IDLE_LOOP
   }else if(kind!=='hold'&&st.next-t<2.6&&!firstViewReady(firstViews.get('keeper0')))firstStrip('keeper',0);
   return {role:'idle',frame:Math.max(0,Math.floor((t-st.idleSince)*8+1e-8))%20}
  }
  campKeepers=function(t,flood,add=null){
   if(!add)return old.apply(this,arguments);
   if(firstHearthUnlit()||s.c.world||epoch||!s.l[0]||flood||streetSheltering()){if(state)state=null;return}
   const p=pose(t),[x,y]=hearthPlace(),h=walkerSceneH(y),u=x-h*.79*aspect;
   add(y+.25,'camp-keeper-0',()=>{
    if(p.role==='keeper'){if(exact('keeper'))firstPose('keeper',0,u,y+.25,h,p.frame);else if(exact('idle'))firstPose('idle',0,u,y+.25,h,19);return}
    if(exact('idle'))firstPose('idle',0,u,y+.25,h,p.frame);
    else if(exact('keeper'))firstPose('keeper',0,u,y+.25,h,33)
   },5)
  };
  window.iskraCampKeeperSchedule=()=>state?{revision:'v1',mode:state.mode,next:state.next,start:state.start,idleSince:state.idleSince,seq:state.seq}:null;
 }
 if(typeof campKeepers==='function')install();else document.addEventListener('DOMContentLoaded',install,{once:true})
})();
