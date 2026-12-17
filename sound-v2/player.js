/* Iskra Sound v2: lazy sound banks, one shared effects bus, two ambience slots. */
window.createIskraSound=function(index,allowed){
 const root=new URL('.',document.currentScript?.src||new URL('sound-v2/player.js',document.baseURI))
 const banks=new Map(),buffers=new Map(),last=new Map(),variants=new Map(),shots=new Set(),slots=new Map(),loops=new Set(),retry=new Map()
 let ctx,bus,level=0,version=0,rng=0x9e3779b9,queued=null,timer=0
 const audioTime=()=>ctx.currentTime
 const ready=()=>!!bus&&ctx.state==='running'&&level>0&&allowed()
 for(const [id,r] of Object.entries(index))if(r[7]){if(!variants.has(r[7]))variants.set(r[7],[]);variants.get(r[7]).push(id)}
 function bank(name,suffix){
  const key=name+suffix
  if(!banks.has(key)){
   const pending=fetch(new URL(key,root)).then(r=>{if(!r.ok)throw Error('Sound bank '+r.status);return r.arrayBuffer()})
   banks.set(key,pending);pending.catch(()=>{if(banks.get(key)===pending)banks.delete(key)})
  }
  return banks.get(key)
 }
 // Fallback assets store the same master in 16 kHz μ-law. Decode to a
 // conventional PCM16 WAV before handing it to browsers without Vorbis.
 function wav(bytes){
  const data=new ArrayBuffer(44+bytes.length*2),v=new DataView(data)
  const tag=(i,s)=>{for(let k=0;k<s.length;k++)v.setUint8(i+k,s.charCodeAt(k))}
  tag(0,'RIFF');v.setUint32(4,data.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ')
  v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
  v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true)
  tag(36,'data');v.setUint32(40,bytes.length*2,true)
  for(let i=0;i<bytes.length;i++){
   const x=(~bytes[i])&255,a=(((x&15)<<3)+132)<<((x>>4)&7)
   v.setInt16(44+2*i,x&128?132-a:a-132,true)
  }
  return data
 }
 function buffer(id){
  if(!buffers.has(id)){
   const [name,off,len,fallback,size]=index[id]
   const decode=bytes=>new Promise((resolve,reject)=>ctx.decodeAudioData(bytes,resolve,reject)?.catch(reject))
   const pending=bank(name,'.oggpack').then(b=>decode(b.slice(off,off+len))).catch(async()=>{
    const b=await bank(name,'.pcm8')
    return decode(wav(new Uint8Array(b,fallback,size)))
   })
   buffers.set(id,pending);pending.catch(()=>{if(buffers.get(id)===pending)buffers.delete(id)})
  }
  return buffers.get(id)
 }
 function bind(audio){
  if(!ctx){ctx=audio;bus=ctx.createGain();bus.gain.value=level;bus.connect(ctx.destination)}
 }
 function volume(amount){
  level=Math.max(0,Math.min(1,amount))*.82
  if(bus)bus.gain.setTargetAtTime(level,audioTime(),.055)
  if(level===0)reset()
 }
 function stop(node,fade=0){
  if(!node||node.done)return
  node.done=true
  if(fade&&ctx.state==='running'){
   node.g.gain.cancelScheduledValues(audioTime())
   node.g.gain.setTargetAtTime(0,audioTime(),fade/4.5)
  }
  try{node.source.stop(audioTime()+fade)}catch{}
 }
 function reset(){
  version++;queued=null;clearTimeout(timer);timer=0
  for(const node of shots)stop(node)
  shots.clear()
  for(const node of loops){if(node.done){try{node.source.stop()}catch{}}else stop(node)}
  loops.clear();slots.clear()
 }
 function play(data,id,opt={},loop=false){
  const record=index[id],source=ctx.createBufferSource(),g=ctx.createGain()
  const spatial=Number.isFinite(opt.pan),p=spatial&&ctx.createStereoPanner?ctx.createStereoPanner():null
  const filter=spatial?ctx.createBiquadFilter():null
  source.buffer=data;source.loop=loop
  if(filter){filter.type='lowpass';filter.frequency.value=opt.cutoff??1900;source.connect(filter);filter.connect(g)}
  else source.connect(g)
  if(p){p.pan.value=Math.max(-1,Math.min(1,opt.pan));g.connect(p);p.connect(bus)}
  else g.connect(bus)
  const strength=record[5]*(opt.gain??1)
  g.gain.value=loop?0:strength
  if(loop)g.gain.setTargetAtTime(strength,audioTime(),.32)
  const node={source,g,id}
  source.onended=()=>{shots.delete(node);loops.delete(node);source.disconnect();g.disconnect();filter?.disconnect();p?.disconnect()}
  if(loop)loops.add(node)
  source.start()
  return node
 }
 function one(id,opt={}){
  if(!ready())return false
  const group=variants.get(id)
  if(group){
   const choices=group.filter(i=>i!==last.get(id)?.variant)
   rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5
   id=choices[(rng>>>0)%choices.length]
  }
  const r=index[id]
  if(!r||r[8])return false
  const key=opt.group||r[7]||id,now=performance.now(),prior=last.get(key)
  if(prior&&now-prior.at<Math.max(opt.interval??0,r[6]))return false
  last.set(key,{at:now,variant:id})
  const v=version
  buffer(id).then(data=>{
   if(v!==version||!ready()||performance.now()-now>(opt.maxDelay??2700)||shots.size>=10)return
   shots.add(play(data,id,opt))
  }).catch(()=>{})
  return true
 }
 // Related synchronous UI callbacks compete for a single cue. World events
 // bypass the queue, with independent cooldowns tracked by their own groups.
 function action(id,priority=3,opt){
  if(!ready())return
  if(!queued||priority>=queued.priority)queued={id,priority,opt}
  if(!timer)timer=setTimeout(()=>{timer=0;const top=queued;queued=null;if(top)one(top.id,top.opt)},28)
 }
 function loop(slot,id,gain){
  if(!ready())return
  const old=slots.get(slot)
  if(old?.id===id){
   if(old.voice&&Math.abs(old.gain-gain)>.014)old.voice.g.gain.setTargetAtTime(index[id][5]*gain,audioTime(),.36)
   old.gain=gain
   return
  }
  if(!id){stop(old?.voice??old?.previous,1.45);slots.delete(slot);return}
  if(performance.now()<(retry.get(id)||0))return
  // Keep the old track until the replacement has actually decoded.
  const current=old?.voice??old?.previous
  if(current?.id===id&&!current.done){
   current.g.gain.setTargetAtTime(index[id][5]*gain,audioTime(),.32)
   slots.set(slot,{id,gain,voice:current})
   return
  }
  const next={id,gain,voice:null,previous:current}
  slots.set(slot,next)
  buffer(id).then(data=>{
   if(!ready()||slots.get(slot)!==next)return
   stop(next.previous,1.45);next.previous=null
   next.voice=play(data,id,{gain:next.gain},true)
  }).catch(()=>{
   retry.set(id,performance.now()+12000)
   if(slots.get(slot)===next){
    if(current)slots.set(slot,{id:current.id,gain:old?.gain,voice:current})
    else slots.delete(slot)
   }
  })
 }
 function warm(){
  if(!ready())return
  for(const id of [...(variants.get('energy')||[]),'ui_open','ui_close'])buffer(id).catch(()=>{})
 }
 return {bind,volume,ready,reset,one,action,loop,warm}
}
