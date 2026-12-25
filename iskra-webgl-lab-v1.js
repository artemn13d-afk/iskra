/* ISKRA WEBGL LAB: experimental ordered sprite runs, never included by production. */
(()=>{
'use strict';
const Q=new URLSearchParams(location.search);
const cfg={mode:Q.get('gpu')==='canvas'?'canvas':Q.get('gpu')==='force'?'force':'auto',reason:'',backend:'Canvas',renderer:'',count:0};
const stats={frames:0,sprites:0,batched:0,groups:0,drawCalls:0,canvasDraws:0,uploads:0,uploadBytes:0,textureBytes:0,flushMs:0,errors:0,barriers:0,eligible:0};
let engine=null,failed=false,activeCapture=null;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
class Renderer{
 constructor(force=false,isolated=false){
  this.isolated=isolated;
  const c=this.canvas=document.createElement('canvas');
  const g=this.gl=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!force});
  if(!g)throw Error('WebGL 2 недоступен или программный');
  const ext=g.getExtension('WEBGL_debug_renderer_info');
  cfg.renderer=ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER);
  if(!force&&/swiftshader|llvmpipe|software|softpipe|swrast|basic render/i.test(cfg.renderer)){g.getExtension('WEBGL_lose_context')?.loseContext();throw Error('Программный WebGL; оставлен Canvas')}
  this.max=g.getParameter(g.MAX_TEXTURE_SIZE);this.units=Math.min(8,g.getParameter(g.MAX_TEXTURE_IMAGE_UNITS));this.budget=(innerWidth<=900?24:64)*1024*1024;
  if(this.max<1024||this.units<4)throw Error('Недостаточно ресурсов WebGL');
  const vs=shader(g,g.VERTEX_SHADER,`#version 300 es
   precision highp float;layout(location=0) in vec2 pos;layout(location=1) in vec2 uv;layout(location=2) in vec4 bounds;layout(location=3) in vec2 texel;layout(location=4) in float opacity;layout(location=5) in float slot;
   uniform vec2 size;out vec2 vUV;flat out vec4 vBound;flat out vec2 vTexel;flat out float vAlpha;flat out int vSlot;
   void main(){gl_Position=vec4(pos.x/size.x*2.-1.,1.-pos.y/size.y*2.,0.,1.);vUV=uv;vBound=bounds;vTexel=texel;vAlpha=opacity;vSlot=int(slot+.5);}`);
  const fs=shader(g,g.FRAGMENT_SHADER,`#version 300 es
   precision highp float;in vec2 vUV;flat in vec4 vBound;flat in vec2 vTexel;flat in float vAlpha;flat in int vSlot;out vec4 outColor;
   uniform sampler2D tex[${this.units}];
   vec4 sampleTex(vec2 p){p=clamp(p,vBound.xy,vBound.zw);switch(vSlot){${Array.from({length:this.units},(_,i)=>'case '+i+':return texture(tex['+i+'],p);').join('')}default:return vec4(0.);}}
   void main(){
    // Area sampling for minified artwork; bounds prevent atlas-cell bleeding.
    vec2 d=max(abs(dFdx(vUV)),abs(dFdy(vUV)));vec4 col;
    if(max(d.x/vTexel.x,d.y/vTexel.y)>1.45){
     vec2 a=d*.25;col=(sampleTex(vUV+vec2(-a.x,-a.y))+sampleTex(vUV+vec2(a.x,-a.y))+sampleTex(vUV+vec2(-a.x,a.y))+sampleTex(vUV+a))*.25;
    }else col=sampleTex(vUV);
    outColor=col*vAlpha;
   }`);
  this.program=g.createProgram();g.attachShader(this.program,vs);g.attachShader(this.program,fs);g.linkProgram(this.program);g.deleteShader(vs);g.deleteShader(fs);
  if(!g.getProgramParameter(this.program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(this.program));
  g.useProgram(this.program);g.uniform1iv(g.getUniformLocation(this.program,'tex[0]'),Int32Array.from({length:this.units},(_,i)=>i));this.size=g.getUniformLocation(this.program,'size');
  this.vao=g.createVertexArray();g.bindVertexArray(this.vao);this.vbo=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.vbo);
  const lens=[2,2,4,2,1,1];let off=0;for(let i=0;i<lens.length;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,lens[i],g.FLOAT,false,48,off*4);off+=lens[i]}
  g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.BROWSER_DEFAULT_WEBGL);
  this.cache=new Map();this.bytes=0;this.pool=new Float32Array(6*12*256);
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;this.cache?.clear();this.bytes=0;if(!this.isolated&&!this.intentionalDestroy){failed=true;cfg.backend='Canvas';cfg.reason='Потерян контекст WebGL';stats.errors++}});
 }
 destroy(){this.intentionalDestroy=true;const g=this.gl;for(const e of this.cache.values())g.deleteTexture(e.tex);this.cache.clear();this.bytes=0;stats.textureBytes=0;try{g.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}
 texture(im,locked){
  const g=this.gl,w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
  const tag=im.currentSrc||im.src||'',old=this.cache.get(im);
  if(old&&old.w===w&&old.h===h&&old.tag===tag){this.cache.delete(im);this.cache.set(im,old);return old}
  const bytes=w*h*4;if(!w||!h||w>this.max||h>this.max||bytes>this.budget*.75)return null;
  if(old){g.deleteTexture(old.tex);this.bytes-=old.bytes;this.cache.delete(im)}
  for(const [key,e] of this.cache){if(this.bytes+bytes<=this.budget)break;if(locked.has(e))continue;g.deleteTexture(e.tex);this.cache.delete(key);this.bytes-=e.bytes}
  if(this.bytes+bytes>this.budget)return null;
  const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  try{g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);if(g.getError()!==g.NO_ERROR)throw Error('texture upload')}catch(e){g.deleteTexture(tex);return null}
  const r={tex,w,h,tag,bytes};this.cache.set(im,r);this.bytes+=bytes;if(!this.isolated){stats.uploads++;stats.uploadBytes+=bytes;stats.textureBytes=this.bytes}return r;
 }
 render(list,box,mapW,mapH){
  const g=this.gl,c=this.canvas;if(this.lost||g.isContextLost())return false;
  const w=box.r-box.l,h=box.d-box.u;if(w<1||h<1||w>this.max||h>this.max)return false;
  // Stable backing surface; only the affected top-left rectangle is copied.
  const tw=Math.min(this.max,Math.max(w,Math.min(mapW,2048))),th=Math.min(this.max,Math.max(h,Math.min(mapH,1536)));
  if(c.width!==tw||c.height!==th){c.width=tw;c.height=th}
  const locked=new Set(),tiles=[];for(const r of list){const tex=this.texture(r.im,locked);if(!tex)return false;locked.add(tex);tiles.push(tex)}
  g.useProgram(this.program);g.bindVertexArray(this.vao);g.bindBuffer(g.ARRAY_BUFFER,this.vbo);
  g.viewport(0,c.height-h,w,h);g.enable(g.SCISSOR_TEST);g.scissor(0,c.height-h,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.uniform2f(this.size,w,h);
  let count=0,used=[],index=new Map(),vertices=this.pool;
  const draw=()=>{if(!count)return;for(let i=0;i<used.length;i++){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,used[i].tex)}
   g.bufferData(g.ARRAY_BUFFER,vertices.subarray(0,count*12),g.STREAM_DRAW);g.drawArrays(g.TRIANGLES,0,count);this.drawCalls=(this.drawCalls||0)+1;if(!this.isolated)stats.drawCalls++;count=0;used=[];index=new Map()};
  for(let j=0;j<list.length;j++){
   const r=list[j],tex=tiles[j];let slot=index.get(tex);if((slot===undefined&&used.length===this.units)||count+6>vertices.length/12){draw();slot=undefined}
   if(slot===undefined){slot=used.length;used.push(tex);index.set(tex,slot)}
   const {sx,sy,sw,sh,dx,dy,dw,dh,m,alpha}=r,iw=tex.w,ih=tex.h;
   const l=(sx+.5)/iw,u=(sy+.5)/ih,rr=(sx+sw-.5)/iw,bb=(sy+sh-.5)/ih;
   const emit=(x,y,U,V)=>{let i=count++*12;vertices[i++]=m.a*x+m.c*y+m.e-box.l;vertices[i++]=m.b*x+m.d*y+m.f-box.u;vertices[i++]=U;vertices[i++]=V;vertices[i++]=l;vertices[i++]=u;vertices[i++]=rr;vertices[i++]=bb;vertices[i++]=1/iw;vertices[i++]=1/ih;vertices[i++]=alpha;vertices[i]=slot};
   const a=sx/iw,b=sy/ih,e=(sx+sw)/iw,f=(sy+sh)/ih;
   emit(dx,dy,a,b);emit(dx+dw,dy,e,b);emit(dx,dy+dh,a,f);emit(dx,dy+dh,a,f);emit(dx+dw,dy,e,b);emit(dx+dw,dy+dh,e,f);
  }
  draw();g.disable(g.SCISSOR_TEST);return !g.isContextLost();
 }
}
function select(mode){
 if(!['auto','canvas','force'].includes(mode))return;cfg.mode=mode;cfg.reason='';failed=false;
 if(mode==='canvas'){cfg.backend='Canvas';cfg.reason='Выбран Canvas';return}
 if(engine&&!engine.lost){
  if(mode==='auto'&&/swiftshader|llvmpipe|software|softpipe|swrast|basic render/i.test(cfg.renderer)){cfg.backend='Canvas';cfg.reason='Программный WebGL; оставлен Canvas';return}
  cfg.backend='WebGL 2 + Canvas';return
 }
 try{engine=new Renderer(mode==='force');cfg.backend='WebGL 2 + Canvas'}catch(e){failed=true;cfg.backend='Canvas';cfg.reason=String(e.message||e)}
}
const immutable=im=>(typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap)||(im instanceof HTMLImageElement&&im.complete&&im.naturalWidth>0);
function normalized(im,a,q){
 const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;let sx=0,sy=0,sw=iw,sh=ih,dx,dy,dw,dh;
 if(a.length===2){[dx,dy]=a;dw=iw;dh=ih}else if(a.length===4){[dx,dy,dw,dh]=a}else if(a.length===8){[sx,sy,sw,sh,dx,dy,dw,dh]=a}else return null;
 if(![sx,sy,sw,sh,dx,dy,dw,dh].every(Number.isFinite)||sw<1||sh<1||dw<=0||dh<=0||sx<0||sy<0||sx+sw>iw||sy+sh>ih)return null;
 const m=q.getTransform();if(![m.a,m.b,m.c,m.d,m.e,m.f].every(Number.isFinite)||Math.abs(m.a*m.d-m.b*m.c)<1e-10)return null;
 const xx=[m.a*dx+m.c*dy+m.e,m.a*(dx+dw)+m.c*dy+m.e,m.a*dx+m.c*(dy+dh)+m.e,m.a*(dx+dw)+m.c*(dy+dh)+m.e],
 yy=[m.b*dx+m.d*dy+m.f,m.b*(dx+dw)+m.d*dy+m.f,m.b*dx+m.d*(dy+dh)+m.f,m.b*(dx+dw)+m.d*(dy+dh)+m.f];
 const box={l:clamp(Math.floor(Math.min(...xx))-1,0,map.width),r:clamp(Math.ceil(Math.max(...xx))+1,0,map.width),u:clamp(Math.floor(Math.min(...yy))-1,0,map.height),d:clamp(Math.ceil(Math.max(...yy))+1,0,map.height)};
 if(box.r<=box.l||box.d<=box.u)return null;
 return {im,a,sx,sy,sw,sh,dx,dy,dw,dh,m,alpha:q.globalAlpha,smooth:q.imageSmoothingEnabled,quality:q.imageSmoothingQuality,box};
}
const merge=(a,b)=>a?{l:Math.min(a.l,b.l),r:Math.max(a.r,b.r),u:Math.min(a.u,b.u),d:Math.max(a.d,b.d)}:b;
function depthGPU(run){
 const q=ctx,raw=q.drawImage,save=q.save,restore=q.restore,methods=new Map();let list=[],box=null,clipped=false,stack=[],disabled=false;
 const direct=(r)=>{save.call(q);q.setTransform(r.m.a,r.m.b,r.m.c,r.m.d,r.m.e,r.m.f);q.globalAlpha=r.alpha;q.imageSmoothingEnabled=r.smooth;q.imageSmoothingQuality=r.quality;q.globalCompositeOperation='source-over';q.filter='none';q.shadowBlur=q.shadowOffsetX=q.shadowOffsetY=0;raw.call(q,r.im,...r.a);restore.call(q);stats.canvasDraws++};
 function flush(){
  if(!list.length)return;const batch=list,bounds=box;list=[];box=null;
  if(batch.length<4||failed||engine?.lost){for(const r of batch)direct(r);return}
  const start=performance.now();let ok=false;
  try{ok=engine.render(batch,bounds,map.width,map.height);if(ok){
   save.call(q);try{q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.globalCompositeOperation='source-over';q.filter='none';q.shadowBlur=q.shadowOffsetX=q.shadowOffsetY=0;q.imageSmoothingEnabled=false;
   raw.call(q,engine.canvas,0,0,bounds.r-bounds.l,bounds.d-bounds.u,bounds.l,bounds.u,bounds.r-bounds.l,bounds.d-bounds.u)}finally{restore.call(q)}
  }}catch(e){failed=true;cfg.reason='Ошибка GPU: '+String(e.message||e);cfg.backend='Canvas';stats.errors++}
  if(ok){stats.groups++;stats.batched+=batch.length}else for(const r of batch)direct(r);
  stats.flushMs+=performance.now()-start;
 }
 function barrier(){if(list.length){stats.barriers++;flush()}}
 function patch(name,fn){if(typeof q[name]!=='function')return;methods.set(name,q[name]);q[name]=fn(q[name])}
 const oldClose=typeof ImageBitmap!=='undefined'?ImageBitmap.prototype.close:null;let closePatched=false;
 try{
  patch('save',f=>function(...a){stack.push(clipped);return f.apply(this,a)});
  patch('restore',f=>function(...a){if(clipped)barrier();clipped=stack.length?stack.pop():false;return f.apply(this,a)});
  patch('clip',f=>function(...a){barrier();clipped=true;return f.apply(this,a)});
  patch('reset',f=>function(...a){barrier();disabled=true;return f.apply(this,a)});
  for(const method of ['fill','stroke','fillRect','strokeRect','clearRect','putImageData','fillText','strokeText','drawFocusIfNeeded','getImageData'])patch(method,f=>function(...a){barrier();return f.apply(this,a)});
  patch('drawImage',f=>function(im,...a){
   stats.sprites++;
   const valid=!disabled&&!clipped&&!failed&&!engine?.lost&&immutable(im)&&(!(typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap)||closePatched)&&q.globalCompositeOperation==='source-over'&&q.filter==='none'&&!q.shadowBlur&&!q.shadowOffsetX&&!q.shadowOffsetY&&q.imageSmoothingEnabled&&q.globalAlpha>0;
   const r=valid?normalized(im,a,q):null;
   if(!r){barrier();stats.canvasDraws++;return f.call(this,im,...a)}
   stats.eligible++;const combined=merge(box,r.box);
   if(list.length&&(list.length>=128||(combined.r-combined.l)*(combined.d-combined.u)>Math.min(map.width*map.height,360000)))flush();
   list.push(r);box=merge(box,r.box);
  });
  // No deferred Canvas draw may refer to a bitmap after its owner closes it.
  if(oldClose)try{ImageBitmap.prototype.close=function(...a){if(list.some(r=>r.im===this))flush();return oldClose.apply(this,a)};closePatched=ImageBitmap.prototype.close!==oldClose}catch{}
  try{return run()}finally{flush()}
 }finally{
  for(const [name,f] of methods)q[name]=f;
  if(closePatched)ImageBitmap.prototype.close=oldClose;
 }
}

let sampleRequest=null,replay=null,lastReplay=null;
function captureRealDepth(run){
 const q=ctx,methods=new Map(),commands=[],pages=[],seen=new WeakMap();let clipped=false,stack=[],disabled=false,skipped=0,total=0,bytes=0;
 const limit=(innerWidth<=900?19:48)*1048576;
 const patch=(n,fn)=>{if(typeof q[n]!=='function')return;methods.set(n,q[n]);q[n]=fn(q[n])};
 function pageFor(w,h){
  for(const p of pages){
   if(w>p.c.width||h>p.c.height)continue;
   if(p.x+w>p.c.width){if(p.y+p.row+h>p.c.height)continue;p.y+=p.row;p.x=0;p.row=0}
   if(p.y+h<=p.c.height)return p;
  }
  const n=Math.max(512,2**Math.ceil(Math.log2(Math.max(w,h,1024))));
  if(n>4096||bytes+n*n*4>limit)return null;
  const c=document.createElement('canvas');c.width=c.height=n;const p={c,q:c.getContext('2d'),x:0,y:0,row:0};p.q.imageSmoothingEnabled=false;pages.push(p);bytes+=n*n*4;return p;
 }
 function record(im,a){
  total++;
  if(disabled||clipped||q.globalCompositeOperation!=='source-over'||q.filter!=='none'||q.shadowBlur||q.shadowOffsetX||q.shadowOffsetY||!q.imageSmoothingEnabled||q.globalAlpha<=0){skipped++;return}
  const r=normalized(im,a,q);if(!r||![r.sx,r.sy,r.sw,r.sh].every(Number.isInteger)||r.sw>2046||r.sh>2046){skipped++;return}
  const key=[r.sx,r.sy,r.sw,r.sh].join(':');let tile=null,bank=immutable(im)?seen.get(im):null;
  if(bank)tile=bank.get(key);
  if(!tile){
   const p=pageFor(r.sw+2,r.sh+2);if(!p){skipped++;return}
   const x=p.x+1,y=p.y+1;
   try{p.q.drawImage(im,r.sx,r.sy,r.sw,r.sh,x,y,r.sw,r.sh)}catch{skipped++;return}
   p.x+=r.sw+2;p.row=Math.max(p.row,r.sh+2);
   tile={im:p.c,x,y};if(immutable(im)){if(!bank){bank=new Map();seen.set(im,bank)}bank.set(key,tile)}
  }
  commands.push({...r,im:tile.im,sx:tile.x,sy:tile.y,a:[tile.x,tile.y,r.sw,r.sh,r.dx,r.dy,r.dw,r.dh]});
 }
 try{
  patch('save',f=>function(...a){stack.push(clipped);return f.apply(this,a)});
  patch('restore',f=>function(...a){clipped=stack.length?stack.pop():false;return f.apply(this,a)});
  patch('clip',f=>function(...a){clipped=true;return f.apply(this,a)});
  patch('reset',f=>function(...a){disabled=true;return f.apply(this,a)});
  patch('drawImage',f=>function(im,...a){try{record(im,a)}catch{skipped++}return f.call(this,im,...a)});
  return run();
 }finally{
  for(const [n,f] of methods)q[n]=f;
  const x={commands,pages,total,skipped,bytes,width:map.width,height:map.height,era:epoch};
  const cb=sampleRequest;sampleRequest=null;queueMicrotask(()=>cb?.(x));
 }
}
function beginReplay(sample){
 if(replay||!sample.commands.length)return;
 const {width:w,height:h,commands,pages,total,skipped}=sample;
 const wrap=document.createElement('section');wrap.style.cssText='position:fixed;inset:0;z-index:2147483645;background:#141a17;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#f5ebd3;font:14px Arial,sans-serif;padding:8px;overflow:auto';
 wrap.innerHTML='<header style="max-width:92vw;text-align:center"><b>Прямой тест отрисовки реальных спрайтов</b><div style="font-size:12px;margin:5px">Один зафиксированный кадр слоя глубины. Без отрисовки фона, частиц и остальных операций Canvas; не FPS всей игры.</div></header><div id="replaySurface" style="position:relative;max-width:92vw;max-height:62dvh;overflow:hidden;background:#323d31"></div><pre id="replayStatus" style="white-space:pre-wrap;max-width:92vw;margin:4px 0"></pre><div style="display:flex;gap:8px"><button id="replayClose" style="background:#3a4337;color:#f5ebd3;border:1px solid #ad936a;border-radius:4px;padding:8px 18px;font:inherit">Вернуться в игру</button><button id="replayCopy" style="background:#3a4337;color:#f5ebd3;border:1px solid #ad936a;border-radius:4px;padding:8px 12px;font:inherit">Копировать</button><button id="replayView" disabled style="background:#3a4337;color:#f5ebd3;border:1px solid #ad936a;border-radius:4px;padding:8px 12px;font:inherit">Вид: WebGL</button></div>';
 document.body.append(wrap);const surface=wrap.querySelector('#replaySurface'),status=wrap.querySelector('#replayStatus');
 const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d',{alpha:true});q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
 const fit=()=>{const scale=Math.min(innerWidth*.90/w,innerHeight*.58/h,1.5);surface.style.width=Math.floor(w*scale)+'px';surface.style.height=Math.floor(h*scale)+'px'};
 fit();let gl=null;try{gl=new Renderer(cfg.mode==='force',true)}catch(e){status.textContent='WebGL недоступен: '+e.message}
 const box={l:0,u:0,r:w,d:h}; 
 function canvasDraw(){q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.clearRect(0,0,w,h);for(const r of commands){q.setTransform(r.m.a,r.m.b,r.m.c,r.m.d,r.m.e,r.m.f);q.globalAlpha=r.alpha;q.imageSmoothingEnabled=r.smooth;q.imageSmoothingQuality=r.quality;q.drawImage(r.im,...r.a)}}
 function gpuDraw(){return gl?.render(commands,box,w,h)}
 const fitCanvas=a=>{a.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain';surface.append(a)};
 fitCanvas(c);if(gl)fitCanvas(gl.canvas);
 function visible(mode){c.style.visibility=mode==='canvas'?'visible':'hidden';if(gl)gl.canvas.style.visibility=mode==='gpu'?'visible':'hidden'}
 let comp=null;
 // Compare the same native-resolution commands outside the timing loop.
 try{canvasDraw();if(gl&&gpuDraw()){
  const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=w;a.height=b.height=h;
  const qa=a.getContext('2d',{willReadFrequently:true}),qb=b.getContext('2d',{willReadFrequently:true});for(const x of [qa,qb]){x.fillStyle='#323d31';x.fillRect(0,0,w,h)}qa.drawImage(c,0,0);qb.drawImage(gl.canvas,0,0,w,h,0,0,w,h);
  const x=qa.getImageData(0,0,w,h).data,y=qb.getImageData(0,0,w,h).data;let sum=0,big=0,max=0,active=0,nonzero=0;
  for(let i=0;i<x.length;i+=4){if(x[i]!==50||x[i+1]!==61||x[i+2]!==49||y[i]!==50||y[i+1]!==61||y[i+2]!==49)active++;let d=0;for(let j=0;j<3;j++){const v=Math.abs(x[i+j]-y[i+j]);sum+=v;d=Math.max(d,v);max=Math.max(max,v)}if(d)nonzero++;if(d>12)big++}
  comp={mae:sum/Math.max(1,active*3),big,max,active,nonzero,pixels:w*h};
 }}catch(e){status.textContent='Сравнение пикселей: '+e.message}
 const modes=gl&&comp?['canvas','gpu','gpu','canvas']:['canvas','canvas'];
 const samples={canvas:[],gpu:[]},calls={canvas:0,gpu:0};let index=-1,last=0,start=performance.now(),raf=0,closed=false,ended=false,reason='';
 const line=(n,a)=>{if(!a.length)return n+': нет замеров';const d=a.map(x=>x.dt).sort((a,b)=>a-b),t=a.map(x=>x.cpu).sort((a,b)=>a-b);return n+': '+(1000*d.length/d.reduce((s,n)=>s+n,0)).toFixed(1)+' FPS, медиана '+d[Math.floor(d.length/2)].toFixed(1)+' мс, p95 '+d[Math.floor(d.length*.95)].toFixed(1)+', CPU '+t[Math.floor(t.length/2)].toFixed(2)+' мс'}
 const format=()=>`Эпоха ${sample.era+1} · ${w}×${h}\n${commands.length} реальных команд из ${total}; ${pages.length} атлас(а); ${(sample.bytes/1048576).toFixed(1)} МБ\n${line('Canvas',samples.canvas)}\n${line('WebGL',samples.gpu)}\nВызовы отрисовки: Canvas ${commands.length}; GPU ${calls.gpu||'—'} за кадр`+(comp?'\nОтличие цветов на видимых пикселях: '+comp.mae.toFixed(2)+'/255; >12: '+comp.big+'/'+comp.active:'');
 replay={sample,close:()=>{closed=true;cancelAnimationFrame(raf);wrap.remove();gl?.destroy();replay=null},status};
 wrap.querySelector('#replayClose').onclick=replay.close;wrap.querySelector('#replayCopy').onclick=()=>navigator.clipboard?.writeText(status.textContent+'\n'+cfg.renderer).catch(()=>{});let view='gpu';wrap.querySelector('#replayView').onclick=()=>{if(!ended||!gl||gl.lost||!comp)return;view=view==='gpu'?'canvas':'gpu';visible(view);wrap.querySelector('#replayView').textContent='Вид: '+(view==='gpu'?'WebGL':'Canvas')};
 const loop=t=>{
  if(closed)return;if(document.hidden){start=t;index=-1;last=0;samples.canvas.length=samples.gpu.length=0;raf=requestAnimationFrame(loop);return}
  const next=Math.floor((t-start)/3500);
  if(next>=modes.length){
   ended=true;view=gl&&comp&&!gl.lost?'gpu':'canvas';visible(view);wrap.querySelector('#replayView').disabled=view!=='gpu';wrap.querySelector('#replayView').textContent='Вид: '+(view==='gpu'?'WebGL':'Canvas');lastReplay={sample:{total,skipped,count:commands.length,pages:pages.length,w,h,bytes:sample.bytes},samples,calls:{canvas:commands.length,gpu:calls.gpu},comp,renderer:cfg.renderer,reason};
   status.textContent='Готово. '+format()+(cfg.renderer?'\n'+cfg.renderer.slice(0,98):'')+(reason?'\n'+reason:'');return
  }
  if(next!==index){index=next;last=0;visible(modes[index]);status.textContent='Этап '+(index+1)+'/'+modes.length+' · '+(modes[index]==='gpu'?'WebGL':'Canvas')+'\n'+format()}
  const mode=modes[index],beg=performance.now(),before=gl?.drawCalls||0;
  if(mode==='gpu'){if(!gpuDraw()){reason='WebGL потерял контекст: переход на Canvas';visible('canvas');canvasDraw();modes[index]='canvas';last=0}else calls.gpu=(gl.drawCalls||0)-before}
  else canvasDraw();
  if(last&&(t-start)%3500>=650)samples[mode].push({dt:t-last,cpu:performance.now()-beg});last=t;raf=requestAnimationFrame(loop)
 };
 if(gl&&!comp)reason='WebGL не смог построить тестовый пакет; Canvas сохранён.';
 if(!gl)reason='WebGL недоступен на устройстве; Canvas сохранён.';
 raf=requestAnimationFrame(loop);
}
function install(){
 if(window.iskraGpuLab)return;
 const nativeDepth=dispatchDawnDepthPlates;
 dispatchDawnDepthPlates=function(records,t,ms,flood,historic,scene){
  if(sampleRequest&&!flood&&historic&&epoch<2&&ctx===map.getContext('2d')){const old=window.iskraDawnDepthPlateOptOut;window.iskraDawnDepthPlateOptOut=true;try{return captureRealDepth(()=>nativeDepth.apply(this,arguments))}finally{window.iskraDawnDepthPlateOptOut=old}}
  if(cfg.backend!=='WebGL 2 + Canvas'||failed||!engine||engine.lost||epoch>1||s.c.world||flood||!historic||lastEvent===2||!scene||ctx!==map.getContext('2d')||!window.iskraDawnDepthPlateOptOut)
   return nativeDepth.apply(this,arguments);
  stats.frames++;return depthGPU(()=>nativeDepth.apply(this,arguments));
 };
 const snapshot=()=>({...stats,...cfg,textureBytes:engine?.bytes||0});
 let meter=null,last=0,run=null;
 const orig=drawWorldFrame;
 drawWorldFrame=function(...a){
  const t=performance.now();
  if(replay)return false;
  const oldPose=window.iskraLabWarPoseAge;
  if(run){
   const index=Math.floor((t-run.start)/5000);
   if(index>=4||epoch!==run.era||document.hidden){finish(index>=4?'A/B завершён':'A/B остановлен: изменилась сцена')}
   else{
    if(index!==run.index){run.index=index;run.last=0;select(run.modes[index]);run.baseline=snapshot()}
    if(run.fight&&tribeState().war.fight===run.fight){
     run.fight.elapsed=5.5+((t-run.start)%5000)/5000*.8;
     // Keep the controlled movement sample but exercise the actual native
     // animation at full speed for both the GPU and Canvas comparison.
     window.iskraLabWarPoseAge=5.5+((t-run.start)%5000)/1000;
    }
   }
  }
  try{return orig.apply(this,a)}finally{
   window.iskraLabWarPoseAge=oldPose;
   const end=performance.now();if(t-last>1&&t-last<1000){if(!meter)meter={d:[],cpu:[]};meter.d.push(t-last);meter.cpu.push(end-t);if(meter.d.length>150){meter.d.shift();meter.cpu.shift()}}
   last=t;
   if(run&&run.last&&((t-run.start)%5000)>1200){const d=t-run.last;if(d>0){const k=run.modes[run.index];run.samples[k].push({dt:d,cpu:end-t})}}
   if(run)run.last=t;
  }
 };
 const oldTick=tribeWarTick;tribeWarTick=function(...a){if(run?.fight&&a[0]?.war?.fight===run.fight)return false;return oldTick.apply(this,a)};
 function result(a){const d=a.map(x=>x.dt).sort((a,b)=>a-b),cpu=a.map(x=>x.cpu).sort((a,b)=>a-b);return d.length?{fps:1000*d.length/d.reduce((s,n)=>s+n,0),median:d[Math.floor(d.length*.5)],p95:d[Math.floor(d.length*.95)],cpu:cpu[Math.floor(cpu.length*.5)],n:d.length}:null}
 function finish(msg){if(!run)return;const r=run;run=null;select(r.original);if(r.fight)r.fight.elapsed=r.originalAge;const a=result(r.samples.canvas),b=result(r.samples[r.gpuMode]);const line=(name,v)=>name+': '+(v?v.fps.toFixed(1)+' FPS, медиана '+v.median.toFixed(1)+' мс, p95 '+v.p95.toFixed(1)+' мс, CPU '+v.cpu.toFixed(1)+' мс, n='+v.n:'нет данных');document.querySelector('#gpuABResult').textContent=msg+'\n'+line('Canvas',a)+'\n'+line('WebGL + Canvas',b);document.querySelector('#gpuAB').textContent='A/B сцены 20 сек';window.iskraGpuABLast={a,b};}
 window.iskraGpuLab={select,snapshot,reset:()=>{for(const k of Object.keys(stats))stats[k]=0},device:()=>cfg.renderer,stop:()=>finish('A/B остановлен'),lose:()=>engine?.gl.getExtension('WEBGL_lose_context')?.loseContext(),replay:()=>{if(!booted||epoch>1||activeFlood())return false;sampleRequest=beginReplay;return true},replayResult:()=>lastReplay};
 const box=document.createElement('section');box.id='gpuLab';box.style.cssText='position:fixed;left:8px;top:8px;z-index:2147483641;color:#f5ebd3;background:#242a24ef;border:1px solid #bba273;border-radius:8px;padding:8px;width:min(315px,45vw);font:12px/1.35 Arial,sans-serif;box-shadow:0 3px 12px #0008';
 box.innerHTML='<header style="display:flex;justify-content:space-between"><b>Эксперимент · GPU спрайты</b><button id="gpuFold">−</button></header><div id="gpuBody"><p style="margin:5px 0">Механики и порядок глубины прежние. WebGL рисует подходящие группы спрайтов, Canvas — остальные операции.</p><div style="display:flex;gap:4px;flex-wrap:wrap"><button id="gpuCanvas">Canvas</button><button id="gpuAuto">WebGL авто</button><button id="gpuForce" title="Принудительно, даже если WebGL реализован программно">WebGL тест</button></div><pre id="gpuStatus" style="white-space:pre-wrap;margin:6px 0"></pre><button id="gpuAB">A/B сцены 20 сек</button> <button id="gpuReplay">A/B пакета</button> <button id="gpuReset">Сброс</button> <button id="gpuCopy">Копировать</button><pre id="gpuABResult" style="white-space:pre-wrap"></pre><small>Авто оставит Canvas при несовместимости. Тест использует отдельное сохранение.</small></div>';
 document.body.append(box);for(const b of box.querySelectorAll('button'))b.style.cssText='color:#f5ebd3;background:#3a4337;border:1px solid #a48b60;border-radius:4px;padding:4px 6px;font:inherit;cursor:pointer';
 const $=s=>box.querySelector(s);
 $('#gpuFold').onclick=()=>{$('#gpuBody').hidden=!$('#gpuBody').hidden;$('#gpuFold').textContent=$('#gpuBody').hidden?'+':'−'};
 for(const [id,mode] of [['#gpuCanvas','canvas'],['#gpuAuto','auto'],['#gpuForce','force']])$(id).onclick=()=>{if(run)finish('A/B остановлен');select(mode);if(cfg.backend==='Canvas'&&engine){engine.destroy();engine=null}update()};
 $('#gpuReplay').onclick=()=>{if(run)finish('A/B остановлен');if(!window.iskraGpuLab.replay())$('#gpuABResult').textContent='Выберите I/II эпоху без наводнения.'};
 $('#gpuCopy').onclick=()=>navigator.clipboard?.writeText($('#gpuStatus').textContent+'\n'+$('#gpuABResult').textContent).catch(()=>{});
 $('#gpuReset').onclick=()=>{window.iskraGpuLab.reset();meter=null;update()};
 $('#gpuAB').onclick=()=>{if(run){finish('A/B остановлен');return}if(!booted||epoch>1){$('#gpuABResult').textContent='Выберите I или II эпоху';return}const original=cfg.mode,gpuMode=original==='force'?'force':'auto';select(gpuMode);if(cfg.backend==='Canvas'){$('#gpuABResult').textContent=cfg.reason;select(original);return}const fight=tribeState()?.war?.fight;run={original,era:epoch,fight,originalAge:fight?.elapsed,gpuMode,modes:['canvas',gpuMode,gpuMode,'canvas'],samples:{canvas:[],[gpuMode]:[]},start:performance.now(),index:-1,last:0};$('#gpuAB').textContent='Стоп A/B';$('#gpuABResult').textContent='Прогрев…'};
 function update(){const x=snapshot(),m=meter&&result(meter.d.map((dt,i)=>({dt,cpu:meter.cpu[i]})));
  $('#gpuStatus').textContent=x.backend+(x.reason?'\n'+x.reason:'')+(x.renderer?'\n'+x.renderer.slice(0,95):'')+'\nFPS: '+(m?m.fps.toFixed(1):'—')+(m?' · p95 '+m.p95.toFixed(1)+' мс':'')+'\nСпрайты GPU: '+x.batched+' / '+x.sprites+'\nГруппы: '+x.groups+' · draw calls: '+x.drawCalls+'\nCanvas: '+x.canvasDraws+' · загрузки GPU: '+x.uploads+'\nТекстуры: '+(x.textureBytes/1048576).toFixed(1)+' МБ'+(run?'\nA/B: этап '+(run.index+1)+'/4':'');
 }
 select(cfg.mode);update();setInterval(update,500);
}
install();
})();
