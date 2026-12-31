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
uniform sampler2D albedo,normals,trees,ridges,hills,original,vegetation,otherPlate;uniform float transition;
uniform usampler2D heights,rangeH;
uniform vec3 sun; uniform vec4 phase;uniform vec3 season;
uniform float useHills,angle,castEnabled,bumpEnabled;
out vec4 color;
float ht(ivec2 p){return float(texelFetch(heights,p,0).r)/65535.;}
float heightAt(ivec2 p){return 63.*float(texelFetch(rangeH,p,0).r)/65535.+ht(p)*9.;}
// Elevation projection in the inclined plane of the valley, independent of fine relief.
float ridgeShadow(ivec2 p,vec3 L){
 float base=max(heightAt(p),texelFetch(hills,p,0).b*7.);float exposure=1.;
 vec2 slope=normalize(vec2(1.1*sun.x,-max(.54,sun.y)));
 float pitch=.155+.245*angle*angle;
 for(int i=1;i<=88;i++){
  float d=float(i)*1.6+.024*float(i*i);
  ivec2 at=ivec2(floor(vec2(p)+.5+slope*d));
  if(at.y<60)break; at.x=at.x<0?-at.x:(at.x>1535?3070-at.x:at.x);
  float sampleH=max(heightAt(at),texelFetch(hills,at,0).b*7.);
  if(sampleH<.001)continue;
  float excess=sampleH-base-pitch*d;
  float softness=2.5+.079*d;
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
 return 1.-smoothstep(-.14,.22,horizon);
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
 vec4 hill=texelFetch(hills,p,0);
 float slopeLight=1.;if(hill.a>.01 && useHills>.5){
 vec2 n=hill.rg*2.-1.;
 vec3 slopeN=vec3(n,sqrt(max(.001,1.-dot(n,n))));
 vec3 key=normalize(vec3(sun.x,.26+angle*.65,.22+angle*.44));
 float nd=clamp(dot(key,slopeN),0.,1.);
 float visible=1.;
 vec2 march=normalize(vec2(sun.x,-.32-.46*angle));
 if(castEnabled>.5)for(int j=1;j<=36;j++){
 float d=float(j)*(1.2+.102*float(j));
 ivec2 at=p+ivec2(round(march*d));
 if(at.x<0||at.x>=1536||at.y<0)break;
 vec4 q=texelFetch(hills,at,0);
 float overlap=(q.b-hill.b)*63.75-d*(.085+.54*angle)-.65;
 visible=min(visible,1.-.8*smoothstep(-1.,5.2+d*.11,overlap)*q.a);
 }
 slopeLight=(.78+.57*nd)*(.83+.17*visible)*1.;lit=mix(lit,.84*nd+.12*lit+.075,hill.a);
 visibility*=mix(1.,visible,hill.a);
 ambient*=mix(vec3(1.),vec3(.46,.59,.78),hill.a*(1.-visible));
 }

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
 
 vec3 moonlit=a.rgb*(vec3(.42,.52,.67)+phase.z*vec3(.56,.64,.76)*(.20+lit)*visibility*exposureR);
 vec3 diffuse=a.rgb*mix(vec3(.77,.83,.88),vec3(.45,.54,.67),phase.x);
 diffuse*=mix(vec3(1.),vec3(.48,.44,.49),phase.w);terrain=mix(diffuse,mix(terrain,moonlit,phase.x),phase.y);
 

 vec4 grain=texelFetch(original,p,0);
 float detail=dot(grain,vec4(season.x,1.-season.x-season.y-season.z,season.y,season.z))-.502;
 vec3 originalColor=mix(vec3(.365,.485,.221),vec3(.36,.485,.214),season.x);
 originalColor=mix(originalColor,vec3(.61,.385,.157),season.y);
 originalColor=mix(originalColor,vec3(.73,.81,.875),season.z);

 vec3 crown=mix(texelFetch(vegetation,p,0).rgb,texelFetch(otherPlate,p,0).rgb,transition);
 vec3 local=mix(textureLod(vegetation,(pixel+.5)/vec2(1536.,384.),4.).rgb,textureLod(otherPlate,(pixel+.5)/vec2(1536.,384.),4.).rgb,transition);
 vec3 tonal=clamp((crown+.075)/(local+.075),.56,1.52);
 float clearing=smoothstep(.04,.31,crown.g-crown.b);
 vec3 palette=mix(originalColor*vec3(.69,.85,1.26),originalColor*vec3(1.13,1.07,.75),clearing);
 originalColor=mix(palette,originalColor,max(season.z,season.y*.55))*(.96+detail*.32)*mix(vec3(1.),tonal,.69);
 vec3 skyTint=mix(mix(vec3(1.),vec3(1.,.79,.61),warmth),vec3(.36,.44,.63),phase.x);
 vec3 hillsLit=originalColor*mix(mix(mix(vec3(.81,.86,.92),vec3(.65,.55,.49),phase.w),vec3(.16,.22,.35),phase.x),skyTint*slopeLight,phase.y);
 
 if(castEnabled>.5 && useHills>.5){
  vec2 stepDir=vec2(1.34*sun.x,-1.);
  float shield=0.;
  for(int j=1;j<=84;j++){
   float sy=float(j)*3.; ivec2 at=p+ivec2(round(sy*stepDir));
   if(at.y<65||at.x<0||at.x>1535)break;
   float reach=(149.-float(at.y))*(3.56-1.93*angle)-sy-hill.b*18.;
   float pen=log2(1.5+sy*.082);float coverage=textureLod(albedo,(vec2(at)+.5)/vec2(1536.,360.),pen).a;shield=max(shield,coverage*smoothstep(-22.,26.,reach));
  }
  exposureR=min(.76+.24*exposureR,1.-shield);
  terrain*=1.-.19*phase.y*shield;
 }
 float shadowWeight=(1.-exposureR)*phase.y*useHills;
 hillsLit*=mix(vec3(1.),vec3(.53,.65,.82),shadowWeight);
 
 hillsLit*=1.+phase.y*phase.w*vec3(.27,.06,-.035)*smoothstep(.91,1.21,slopeLight)*(1.-shadowWeight);
 terrain=mix(terrain,hillsLit,hill.a);
 float fade=1.-smoothstep(268.,336.,pixel.y);
 color=vec4(terrain,a.a*fade);
}`));
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const u=n=>gl.getUniformLocation(prog,n);
function tex(n,i,data){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(u(n),i);
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 if(i===3||i===5)gl.texImage2D(gl.TEXTURE_2D,0,gl.R16UI,1536,360,0,gl.RED_INTEGER,gl.UNSIGNED_SHORT,data);
 else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data)}

 const files=['albedo','normals','ridges','heights','rangeH','hills'];
 await Promise.all(files.map(async (n,j)=>{
  const res=await fetch(j===5?'hills.bin':bins[j]);if(!res.ok)throw Error(n+' HTTP '+res.status);
  const bytes=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(bytes.byteLength!==1536*360*((j<3||j===5)?4:2))throw Error(n+' size');
  const i=[0,1,4,3,5,6][j];
  if((j<3||j===5)){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(u(n),i);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1536,360,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bytes));if(j===0){gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D)}}
  else tex(n,i,new Uint16Array(bytes))
 }));
 gl.uniform1f(u('castEnabled'),1);gl.uniform1f(u('bumpEnabled'),1);
 
 const response=await fetch('canopy.bin');
 const packed=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.uniform1i(u('original'),7);
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1536,360,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(packed));


 const plates=new Map();
 return m=>{
  for(const [id,tex] of plates)if(!m.keys.includes(id)){gl.deleteTexture(tex);plates.delete(id)}
  for(const [id,bm] of m.fresh){
   const tx=gl.createTexture();plates.set(id,tx);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,tx);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bm);bm.close();
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.generateMipmap(gl.TEXTURE_2D);
  }
  m.keys.forEach((id,j)=>{if(!plates.has(id))throw Error('Missing plate');gl.activeTexture(gl.TEXTURE8+j);gl.bindTexture(gl.TEXTURE_2D,plates.get(id));gl.uniform1i(u(j?'otherPlate':'vegetation'),8+j)});
  gl.uniform1f(u('transition'),m.blend);
  gl.uniform1f(u('useHills'),1);gl.uniform1f(u('castEnabled'),m.cast);gl.uniform3fv(u('sun'),m.xyz);gl.uniform1f(u('angle'),m.angle);
  gl.uniform4fv(u('phase'),m.phase);gl.uniform3fv(u('season'),m.season);
  gl.drawArrays(gl.TRIANGLES,0,3);
  if(gl.isContextLost()||gl.getError())throw Error('GL');
  const image=c.transferToImageBitmap();self.postMessage({image,key:m.key},[image]);
 }
}

const bins=[0,1,2,3,4].map(n=>"../ridge-light-v5/"+n+".bin");
self.onmessage=async e=>{try{draw??=await setup();draw(e.data)}catch(error){self.postMessage({error:String(error)})}};