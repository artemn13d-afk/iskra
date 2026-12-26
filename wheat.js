window.dawnWheat=(()=>{
let mobile=innerWidth<=800||matchMedia('(pointer:coarse)').matches
function slot(name,w,h,count){
 return {name,nativeW:w,nativeH:h,w:mobile?Math.ceil(w/2):w,h:mobile?Math.ceil(h/2):h,count,images:new Map(),pending:new Map(),retry:new Map(),generation:0,at:0,phase:0,stage:-1}
}
const beds=[slot('mill',246,180,240),slot('farm',73,44,160)]
const stats={requests:0,ready:0,errors:0,draws:0,live:0,retired:0}
function unload(b){
 b.generation++;b.images.clear();b.pending.clear();b.retry.clear();b.at=0;b.phase=0;b.stage=-1
}
function reset(){for(const b of beds)if(b.images.size||b.pending.size)unload(b)}
function path(b,key){
 const prefix=mobile?'mobile-':'';
 return 'wheat-v2/'+(/^(wind|year)/.test(key)?prefix+b.name+'-'+key+'.webp':key+'.png')
}
function dims(b,key){
 if(key==='year')return [5*(b.w+2),5*(b.h+2)];
 if(key.startsWith('wind'))return [16*(b.w+2),(b.name==='mill'?5:10)*(b.h+2)]
 return key==='circles'?[189,143]:[246,180]
}
function request(b,key){
 if(b.images.has(key)||b.pending.has(key)||performance.now()<(b.retry.get(key)??0))return
 const generation=b.generation,im=new Image();im.decoding='async';stats.requests++;
 b.pending.set(key,im);im.src=path(b,key);
 im.decode().then(()=>{
  if(b.generation!==generation||b.pending.get(key)!==im)return;
  const [w,h]=dims(b,key);
  if(im.naturalWidth!==w||im.naturalHeight!==h)throw Error('Incorrect wheat atlas dimensions '+key);
  b.pending.delete(key);b.images.set(key,im);stats.ready++;
 }).catch(()=>{
  // A late failure from a cancelled wind decode must never discard the new request.
  if(b.generation===generation&&b.pending.get(key)===im){b.pending.delete(key);b.retry.set(key,performance.now()+4000);stats.errors++}
 })
}
function draw(i,q,x,y,w,h,season,air,night,snow,reduced,circle=false){
 const b=beds[i],t=((season%4)+4)%4
 const stage=circle?16:t<1?Math.floor(t*9):t<2?Math.min(16,9+Math.floor((t-1)*11)):Math.min(24,17+Math.floor((t-2)*14))
 request(b,'year');
 if(!i){request(b,'soil');request(b,'fence');if(circle)request(b,'circles')}
 const now=performance.now();const previous=b.at;
 if(previous&&now>=previous&&!reduced)b.phase=(b.phase+Math.min(250,now-previous)*.02*Math.min(1.7,Math.abs(air)/.34)*Math.sign(air)+b.count)%b.count
 b.at=now;
 const k=Math.floor(b.phase),chunk=i?0:Math.floor(k/80),windKey=i?'wind':'wind-'+chunk;
 if(stage>=14&&stage<=16&&!reduced){
  request(b,windKey);
  if(!i){const next=(chunk+(air<0?2:1))%3;request(b,'wind-'+next);
   // Keep present and next segment only. All authored frames remain in the
   // assets; late/failed decoding uses the mature seasonal frame briefly.
   for(const key of b.images.keys())if(key.startsWith('wind-')&&key!==windKey&&key!=='wind-'+next){b.images.delete(key);stats.retired++}
  }
 }else if(b.stage>=14&&b.stage<=16){for(const key of b.images.keys())if(key.startsWith('wind')){b.images.delete(key);stats.retired++}for(const key of b.pending.keys())if(key.startsWith('wind'))b.pending.delete(key)}
 b.stage=stage;
 const year=b.images.get('year'),soil=b.images.get('soil'),fence=b.images.get('fence'),circles=b.images.get('circles');
 if((circle&&!circles)||!year||!i&&(!soil||!fence))return false;
 const wind=b.images.get(windKey),live=stage===16&&wind&&!reduced,tile=live?wind:year,cols=live?16:5,cell=live?(i?k:k%80):stage
 const a=q.globalAlpha;
 q.globalAlpha=a*(1-snow)*(1-.32*night);
 if(!i){q.drawImage(soil,x,y,w,h);q.drawImage(fence,x,y,w,h)}
 q.drawImage(tile,1+cell%cols*(b.w+2),1+Math.floor(cell/cols)*(b.h+2),b.w,b.h,x,y,w,h)
 if(circle)q.drawImage(circles,x+w*42/246,y+h*19/180,w*189/246,h*143/180)
 q.globalAlpha=a;stats.draws++;if(live)stats.live++;return true
}
return {draw,reset,stats:()=>({...stats,bytes:beds.reduce((sum,b)=>sum+[...b.images.values()].reduce((v,i)=>v+i.naturalWidth*i.naturalHeight*4,0),0),frames:beds.map(b=>b.stage)})}
})()
