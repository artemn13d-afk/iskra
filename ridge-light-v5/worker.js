'use strict';
let draw;
async function setup(){
 const c=new OffscreenCanvas(1536,360),gl=c.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false,stencil:false});
 if(!gl)throw Error('WebGL2 unavailable');
 c.addEventListener('webglcontextlost',()=>self.postMessage({error:'context lost'}));
 const shader=(type,s)=>{let o=gl.createShader(type);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
const prog=gl.createProgram();
gl.attachShader(prog,shader(gl.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;precision highp usampler2D;
uniform sampler2D albedo,normals,trees,ridges;
uniform usampler2D heights,rangeH;
uniform vec3 sun; uniform vec4 phase;uniform vec3 season;
uniform float angle,castEnabled,bumpEnabled;
out vec4 color;
float ht(ivec2 p){return float(texelFetch(heights,p,0).r)/65535.;}
float heightAt(ivec2 p){return 63.*float(texelFetch(rangeH,p,0).r)/65535.+ht(p)*9.;}
// Elevation projection in the inclined plane of the valley, independent of fine relief.
float ridgeShadow(ivec2 p,vec3 L){
 float base=heightAt(p);float exposure=1.;
 vec2 slope=normalize(vec2(1.48*L.x,-max(.37,L.y)));
 float pitch=.105+.285*angle*angle;
 for(int i=1;i<=88;i++){
  float d=float(i)*1.6+.024*float(i*i);
  ivec2 at=ivec2(floor(vec2(p)+.5+slope*d));
  if(at.y<60)break; at.x=at.x<0?-at.x:(at.x>1535?3070-at.x:at.x);
  float sampleH=heightAt(at);
  if(sampleH<.001)break;
  float excess=sampleH-base-pitch*d;
  float softness=1.5+.048*d;
  exposure=min(exposure,1.-smoothstep(-softness,softness,excess)*smoothstep(8.,30.,d));
 }
 return exposure;
}
float shadow(ivec2 p,vec3 L){
 float h=heightAt(p);float horizon=-3.;
 vec2 slope=normalize(vec2(L.x,-L.y));float rise=.15+.93*pow(angle,2.5);
 for(int i=1;i<=88;i++){
 float d=float(i)+.016*float(i*i);
 ivec2 at=ivec2(floor(vec2(p)+.5+slope*d));
 if(at.y<60)break; at.x=at.x<0?-at.x:(at.x>1535?3070-at.x:at.x);
 float sampleH=ht(at);if(sampleH<.001)break;
 float delta=heightAt(at)-h-.65;
 horizon=max(horizon,delta/d-rise);
 }
 return 1.-smoothstep(-.085,.14,horizon);
}
void main(){
 vec2 pixel=vec2(gl_FragCoord.x,360.-gl_FragCoord.y);ivec2 p=ivec2(pixel);
 // Positive Z points out of the relief towards the viewer. At transit the sun is behind the ridge.
 float back=1.-smoothstep(.0,.85,abs(sun.x));
 vec3 light=normalize(vec3(sun.x,sun.y,sun.z*.38-.67*back));
 float warmth=1.-smoothstep(.18,.85,angle);
 vec2 pos=vec2(768.+sun.x*679.68,210.82-sun.y*322.26);
 float dist=length(pos-pixel);
 vec3 sky=mix(vec3(.18,.43,.72),vec3(1.,.66,.42),warmth*.45+pixel.y/850.);
 sky=mix(sky,vec3(1.,.77,.48),warmth*.83*exp(-dist/370.));
 sky+=vec3(.94,.73,.47)*(exp(-dist/44.)*.72+1.-smoothstep(10.,12.,dist));
 vec4 a=texelFetch(albedo,p,0);
 vec3 N=normalize(texelFetch(normals,p,0).rgb*2.-1.);
 vec4 ridge=texelFetch(ridges,p,0);N=normalize(mix(vec3(0.,0.,1.),N,.25));N=normalize(mix(N,normalize(ridge.rgb*2.-1.),.88*ridge.a));
 float lit=mix(max(0.,light.z),max(0.,dot(N,light)),bumpEnabled);
 float rock=smoothstep(-.07,.06,a.b-a.g);
 float edge=0.;
 if(a.a>.1&&rock>.0){
  for(int j=1;j<=9;j++){
   ivec2 at=p+ivec2(round(normalize(vec2(light.x,-light.y))*float(j)));
   if(at.x<0||at.x>=1536)break;
   if(ht(at)<.001){edge=exp(-float(j-1)*.43);break;}
  }
 }
 lit+=edge*rock*(.44+back*.7);
 float visibility=1.;
 if(a.a>.03&&castEnabled>.5)visibility=shadow(p,light);
 vec3 ambient=mix(vec3(.40,.49,.59),vec3(.145,.195,.32),warmth);
 vec3 direct=mix(vec3(.78,.76,.70),vec3(1.62,.82,.39),warmth);
 ambient*=mix(vec3(1.),vec3(.49,.57,.72),back*rock);
 ambient*=mix(vec3(.44,.55,.72),vec3(1.),visibility);
 float exposureR=1.;
 if(castEnabled>.5&&a.a>.03)exposureR=ridgeShadow(p,light);
 float pine=1.-rock;
 float crest=clamp(1.-ridge.a,0.,1.);
 float lee=1.-exposureR;
 // Shadow strength fades with distance; avoid multiplying a second full shadow on rocks.
 ambient*=mix(vec3(1.),vec3(.30,.39,.56),lee*pine);
 visibility*=mix(1.,exposureR,.87*pine);
 float facing=max(0.,dot(normalize(ridge.rgb*2.-1.),light));
 float snow=smoothstep(.43,.88,a.r)*ridge.a;
 float glitter=warmth*smoothstep(.14,.72,facing)*snow*(.54+.46*edge);
 vec3 pineCol=mix(a.rgb,a.rgb*vec3(.86,.95,1.04),season.x);
 pineCol=mix(pineCol,vec3(1.43,.88,.40)*dot(a.rgb,vec3(.25,.62,.13)),season.y*.93);
 pineCol=mix(pineCol,vec3(.82,.89,.98)*(.19+dot(a.rgb,vec3(.24,.65,.11))*1.28),season.z);
 a.rgb=mix(a.rgb,pineCol,pine);
 vec3 terrain=pow(max(vec3(0.),pow(a.rgb,vec3(2.2))*(ambient+direct*lit*visibility)),vec3(1./2.2));
 terrain+=vec3(.47,.185,.049)*glitter*mix(.48,1.,visibility);
 terrain=mix(terrain,sky,.032+.025*warmth);
 float fog=pine*(1.-smoothstep(169.,345.,pixel.y));
 float band=.65+.35*sin(pixel.x*.018+sin(pixel.x*.007)*2.+pixel.y*.036);
 float air=(1.-.4*lee)*fog*(.12+.10*band);
 vec3 haze=mix(vec3(.48,.65,.82),vec3(.46,.51,.63),warmth);
 terrain=mix(terrain,vec3(dot(terrain,vec3(.22,.7,.08))),fog*.26);
 terrain=mix(terrain,haze,air);
 
 vec3 moonlit=a.rgb*(vec3(.42,.52,.67)+phase.z*vec3(.56,.64,.76)*(.20+lit)*visibility*exposureR);
 vec3 diffuse=a.rgb*mix(vec3(.77,.83,.88),vec3(.45,.54,.67),phase.x);
 terrain=mix(diffuse,mix(terrain,moonlit,phase.x),phase.y);
 float fade=1.-smoothstep(257.,349.,pixel.y);
 color=vec4(terrain,a.a*fade);
}`));
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const u=n=>gl.getUniformLocation(prog,n);
function tex(n,i,data){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(u(n),i);
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 if(i===3||i===5)gl.texImage2D(gl.TEXTURE_2D,0,gl.R16UI,1536,360,0,gl.RED_INTEGER,gl.UNSIGNED_SHORT,data);
 else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data)}

 const files=['albedo','normals','ridges','heights','rangeH'];
 await Promise.all(files.map(async (n,j)=>{
  const res=await fetch(j+'.bin');if(!res.ok)throw Error(n+' HTTP '+res.status);
  const bytes=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(bytes.byteLength!==1536*360*(j<3?4:2))throw Error(n+' size');
  const i=[0,1,4,3,5][j];
  if(j<3){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(u(n),i);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1536,360,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bytes))}
  else tex(n,i,new Uint16Array(bytes))
 }));
 gl.uniform1f(u('castEnabled'),1);gl.uniform1f(u('bumpEnabled'),1);
 return m=>{
  gl.uniform3fv(u('sun'),m.xyz);gl.uniform1f(u('angle'),m.angle);
  gl.uniform4fv(u('phase'),m.phase);gl.uniform3fv(u('season'),m.season);
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(gl.isContextLost()||gl.getError())throw Error('GL');
  const image=c.transferToImageBitmap();self.postMessage({image,key:m.key},[image])
 }
}
self.onmessage=async e=>{try{draw??=await setup();draw(e.data)}catch(error){self.postMessage({error:String(error)})}};
