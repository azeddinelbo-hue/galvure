/* Bento Maker: CPU-first composition editor for the existing Lab studios. */
(function(){
'use strict';
const sessions=new Map(), clamp=(v,min,max)=>Math.max(min,Math.min(max,v)), copy=o=>JSON.parse(JSON.stringify(o));
const num=(v,min,max,fallback)=>Number.isFinite(Number(v))?clamp(Math.round(Number(v)),min,max):fallback;
const color=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2);
const card=(x,y,w,h,i=0)=>({id:id(),x,y,w,h,name:'Card '+(i+1),fill:['#28292d','#45474c','#35373b','#a10700'][i%4],stroke:'#ffffff',strokeWidth:0,radius:-1,opacity:100,text:'',ink:'#ffffff',font:48,align:'left',pad:24,fit:'cover',enter:'none',delay:0,enterDuration:.6,media:null});
function partition(cols,rows,count,seed){
 let a=[[0,0,cols,rows]],s=seed>>>0; const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 while(a.length<Math.min(count,cols*rows)){
  let eligible=a.map((p,i)=>({p,i})).filter(o=>o.p[2]*o.p[3]>1);
  eligible.sort((u,v)=>v.p[2]*v.p[3]-u.p[2]*u.p[3]);if(!eligible.length)break;
  const {p:[x,y,w,h],i}=eligible[Math.floor(rnd()*Math.min(3,eligible.length))];
  const vertical=h===1||(w>1&&(w===h?rnd()>.5:w>h));
  const k=1+Math.floor(rnd()*((vertical?w:h)-1));
  a.splice(i,1,...(vertical?[[x,y,k,h],[x+k,y,w-k,h]]:[[x,y,w,k],[x,y+k,w,h-k]]));
 }
 return a.sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map((p,i)=>card(...p,i));
}
const defaultDoc=()=>({version:1,width:1080,height:1080,cols:4,rows:4,gap:16,padding:24,radius:24,background:'#111215',transparent:false,cards:partition(4,4,5,12)});
function valid(d){
 if(d.cards.length>96)return 'The layout supports up to 96 cards.';
 if(d.width*d.height>16777216)return 'Canvas exceeds 16 megapixels.';
 if(d.width<=2*d.padding+(d.cols-1)*d.gap||d.height<=2*d.padding+(d.rows-1)*d.gap)return 'Reduce gap or padding, or increase canvas size.';
 let occupied=new Set();
 for(const c of d.cards){
  if(c.x<0||c.y<0||c.w<1||c.h<1||c.x+c.w>d.cols||c.y+c.h>d.rows)return 'A card extends beyond the grid.';
  for(let y=c.y;y<c.y+c.h;y++)for(let x=c.x;x<c.x+c.w;x++){let k=y*d.cols+x;if(occupied.has(k))return 'Cards cannot overlap.';occupied.add(k)}
 }return '';
}
function rect(d,c){
 const cw=(d.width-2*d.padding-(d.cols-1)*d.gap)/d.cols,ch=(d.height-2*d.padding-(d.rows-1)*d.gap)/d.rows;
 const w=cw*c.w+d.gap*(c.w-1),h=ch*c.h+d.gap*(c.h-1);
 return {x:d.padding+c.x*(cw+d.gap),y:d.padding+c.y*(ch+d.gap),w,h,r:Math.min(w/2,h/2,c.radius<0?d.radius:c.radius)};
}
function normalize(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.cards)||raw.cards.length>96)throw Error('Unsupported Bento project.');
 const d={version:1,width:num(raw.width,64,4096,1080),height:num(raw.height,64,4096,1080),cols:num(raw.cols,1,12,4),rows:num(raw.rows,1,12,4),gap:num(raw.gap,0,512,16),padding:num(raw.padding,0,512,24),radius:num(raw.radius,0,512,24),background:color(raw.background,'#111215'),transparent:!!raw.transparent,cards:[]};
 let size=0;
 for(const [i,v] of raw.cards.entries()){
  const c=card(num(v.x,0,11,0),num(v.y,0,11,0),num(v.w,1,12,1),num(v.h,1,12,1),i);
  Object.assign(c,{name:String(v.name||c.name).slice(0,80),fill:color(v.fill,c.fill),stroke:color(v.stroke,c.stroke),strokeWidth:num(v.strokeWidth,0,64,0),radius:num(v.radius,-1,512,-1),opacity:num(v.opacity,0,100,100),text:String(v.text||'').slice(0,2000),ink:color(v.ink,c.ink),font:num(v.font,8,512,48),align:['left','center','right'].includes(v.align)?v.align:'left',pad:num(v.pad,0,512,24),fit:v.fit==='contain'?'contain':'cover',enter:['none','fade','slide-up','scale'].includes(v.enter)?v.enter:'none',delay:Number.isFinite(Number(v.delay))?clamp(Number(v.delay),0,29):0,enterDuration:Number.isFinite(Number(v.enterDuration))?clamp(Number(v.enterDuration),.1,10):.6});
  if(v.media){
   const src=String(v.media.src||''),kind=v.media.kind;
   if(!['image','video'].includes(kind)||!new RegExp('^data:'+kind+'/(?:png|jpeg|webp|gif|svg\\+xml|avif|mp4|webm|ogg|quicktime);base64,','i').test(src))throw Error('Unsupported embedded media.');
   size+=src.length;if(size>100e6)throw Error('Project media exceeds the 100 MB encoded limit.');
   c.media={kind,src,name:String(v.media.name||kind).slice(0,120)};
  }d.cards.push(c);
 }
 const error=valid(d);if(error)throw Error(error);return d;
}
function fitBox(b,sw,sh,fit){
 const s=(fit==='contain'?Math.min:Math.max)(b.w/sw,b.h/sh),w=sw*s,h=sh*s;
 return {x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h};
}
function textLines(c){return c.text.split('\n').slice(0,80)}
function textX(c,b){return c.align==='center'?b.x+b.w/2:c.align==='right'?b.x+b.w-c.pad:b.x+c.pad}
function paintCard(ctx,d,c,media,t){
 const b=rect(d,c);ctx.save();let progress=1;if(Number.isFinite(t)&&c.enter!=='none'){const u=clamp((t-c.delay)/c.enterDuration,0,1);progress=1-Math.pow(1-u,3);if(c.enter==='slide-up')ctx.translate(0,(1-progress)*Math.min(80,b.h*.2));if(c.enter==='scale'){const k=.9+.1*progress;ctx.translate(b.x+b.w/2,b.y+b.h/2);ctx.scale(k,k);ctx.translate(-b.x-b.w/2,-b.y-b.h/2)}}ctx.globalAlpha=c.opacity/100*progress;ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,b.r);ctx.clip();ctx.fillStyle=c.fill;ctx.fillRect(b.x,b.y,b.w,b.h);
 if(media){const sw=media.videoWidth||media.naturalWidth,sh=media.videoHeight||media.naturalHeight;if(sw&&sh&&(!media.videoWidth||media.readyState>=2)){const p=fitBox(b,sw,sh,c.fit);ctx.drawImage(media,p.x,p.y,p.w,p.h)}}
 if(c.text){ctx.fillStyle=c.ink;ctx.font='600 '+c.font+'px Arial, sans-serif';ctx.textAlign=c.align;ctx.textBaseline='top';textLines(c).forEach((line,i)=>ctx.fillText(line,textX(c,b),b.y+c.pad+i*c.font*1.2,Math.max(1,b.w-2*c.pad)))}
 if(c.strokeWidth){ctx.lineWidth=c.strokeWidth*2;ctx.strokeStyle=c.stroke;ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,b.r);ctx.stroke()}ctx.restore();
}
function render(canvas,d,cache,selection,t){
 const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.scale(canvas.width/d.width,canvas.height/d.height);
 if(!d.transparent){ctx.fillStyle=d.background;ctx.fillRect(0,0,d.width,d.height)}
 for(const c of d.cards)paintCard(ctx,d,c,cache.get(c.id)?.el,t);
 const c=d.cards.find(c=>c.id===selection);
 if(c){const b=rect(d,c);ctx.save();ctx.strokeStyle='#00aaff';ctx.lineWidth=3*d.width/canvas.width;ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.restore()}
}
function svg(d,cache){
 let body=d.transparent?'':'<rect width="'+d.width+'" height="'+d.height+'" fill="'+d.background+'"/>';
 let defs='';
 for(const [i,c] of d.cards.entries()){
  const b=rect(d,c),clip='bento-clip-'+i,box='x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" rx="'+b.r+'"';
  defs+='<clipPath id="'+clip+'"><rect '+box+'/></clipPath>';
  body+='<g opacity="'+c.opacity/100+'" clip-path="url(#'+clip+')"><rect '+box+' fill="'+c.fill+'"/>';
  let src=c.media?.src;
  if(c.media?.kind==='video'){
   const v=cache.get(c.id)?.el;if(!v?.videoWidth||v.readyState<2)throw Error('Wait for the video preview before exporting a frame.');
   const p=document.createElement('canvas');const s=Math.min(1,1920/v.videoWidth,1920/v.videoHeight);p.width=Math.max(1,Math.round(v.videoWidth*s));p.height=Math.max(1,Math.round(v.videoHeight*s));p.getContext('2d').drawImage(v,0,0,p.width,p.height);src=p.toDataURL('image/png');
  }
  if(src)body+='<image x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" preserveAspectRatio="xMidYMid '+(c.fit==='contain'?'meet':'slice')+'" href="'+esc(src)+'"/>';
  const a={left:'start',center:'middle',right:'end'}[c.align];
  if(c.text)textLines(c).forEach((line,j)=>{body+='<text x="'+textX(c,b)+'" y="'+(b.y+c.pad+c.font*.82+j*c.font*1.2)+'" font-family="Arial,sans-serif" font-size="'+c.font+'" font-weight="600" text-anchor="'+a+'" fill="'+c.ink+'">'+esc(line)+'</text>'});
  if(c.strokeWidth)body+='<rect '+box+' fill="none" stroke="'+c.stroke+'" stroke-width="'+c.strokeWidth*2+'"/>';
  body+='</g>';
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+d.width+'" height="'+d.height+'" viewBox="0 0 '+d.width+' '+d.height+'"><defs>'+defs+'</defs>'+body+'</svg>';
}
function html(d){
 const css='.bento-wrap{width:100%;max-width:'+d.width+'px;container-type:inline-size}.bento{box-sizing:border-box;display:grid;grid-template-columns:repeat('+d.cols+',minmax(0,1fr));grid-template-rows:repeat('+d.rows+',minmax(0,1fr));aspect-ratio:'+d.width+'/'+d.height+';width:100%;max-width:'+d.width+'px;gap:'+d.gap/d.width*100+'cqw;padding:'+d.padding/d.width*100+'cqw;background:'+(d.transparent?'transparent':d.background)+'}.card{position:relative;min-width:0;min-height:0;overflow:hidden;box-sizing:border-box}.card img,.card video{position:absolute;inset:0;width:100%;height:100%;display:block}.card span{position:absolute;inset:0;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;font:600 1em/1.2 Arial,sans-serif;box-sizing:border-box}@media(max-width:600px){.bento{aspect-ratio:auto;grid-template-columns:1fr;grid-template-rows:none;gap:12px;padding:12px}.card{grid-area:auto!important;min-height:160px}.card span{font-size:max(16px,1em)}}';
 const cards=d.cards.map(c=>{
  const style='grid-area:'+(c.y+1)+' / '+(c.x+1)+' / span '+c.h+' / span '+c.w+';background:'+c.fill+';border-radius:'+(c.radius<0?d.radius:c.radius)/d.width*100+'cqw;opacity:'+c.opacity/100+';box-shadow:inset 0 0 0 '+c.strokeWidth/d.width*100+'cqw '+c.stroke;
  const media=c.media?(c.media.kind==='video'?'<video muted loop autoplay playsinline aria-label="'+esc(c.media.name)+'" src="'+esc(c.media.src)+'" style="object-fit:'+c.fit+'"></video>':'<img alt="'+esc(c.media.name)+'" src="'+esc(c.media.src)+'" style="object-fit:'+c.fit+'">'):'';
  return '<div class="card" style="'+style+'">'+media+'<span style="color:'+c.ink+';text-align:'+c.align+';padding:'+c.pad/d.width*100+'cqw;font-size:'+c.font/d.width*100+'cqw">'+esc(c.text)+'</span></div>';
 }).join('\n');
 return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bento layout</title><style>'+css+'</style></head><body><div class="bento-wrap"><main class="bento" aria-label="Bento layout">\n'+cards+'\n</main></div></body></html>';
}
const mediaLoad=m=>new Promise((resolve,reject)=>{
 const el=m.kind==='video'?document.createElement('video'):new Image();
 let done=false;const timer=setTimeout(()=>finish(false),12000);
 function finish(ok){if(done)return;done=true;clearTimeout(timer);el.onerror=null;el.onloadeddata=null;el.onload=null;ok?resolve(el):reject(Error('This media cannot be decoded by your browser.'))}
 el.onerror=()=>finish(false);
 if(m.kind==='video'){el.muted=true;el.loop=true;el.playsInline=true;el.preload='auto';el.onloadeddata=()=>finish(true)}
 else el.onload=()=>finish(true);
 el.src=m.src;
});
function readData(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read file.'));r.readAsDataURL(file)})}
function blobOf(canvas,type='image/png'){return new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('Canvas export failed.')),type,.94))}
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function open(api){
 const {dialog,download,insert,load,pdfWriter,projectId,standalone=false,initialDoc,onPersist}=api;
 let d=copy(initialDoc||sessions.get(projectId)||defaultDoc()),selected=d.cards[0]?.id,cache=new Map(),pending=new Map(),closed=false,playing=false,motionStart=0,raf=0,last=0,job=null,history=[],future=[];
 const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
 const button=(txt,fn)=>{const b=el('button',txt);b.type='button';b.className='suite-btn';b.onclick=()=>Promise.resolve().then(fn).catch(e=>report(e.message||String(e),true));return b};
 const status=el('p','Select a card to edit its contents.');status.setAttribute('role','status');status.className='bento-status';
 const report=(msg,error=false)=>{status.textContent=msg;status.dataset.error=String(error)};
 const root=el('div');root.className='bento-root';const global=el('section'),middle=el('section'),inspector=el('section');global.className='bento-side';middle.className='bento-middle';inspector.className='bento-side';root.append(global,middle,inspector);
 const style=el('style');style.textContent='.suite-bento-workspace{width:min(1200px,96vw)!important;max-width:96vw!important;max-height:94vh!important;overflow:auto}.bento-root{display:grid;grid-template-columns:minmax(170px,1fr) minmax(240px,2.6fr) minmax(190px,1.1fr);gap:14px;align-items:start}.bento-side,.bento-middle{min-width:0}.bento-side h3{font-size:13px;margin:8px 0}.bento-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:8px}.bento-fields label{display:flex;flex-direction:column;gap:4px;font-size:12px;min-width:0}.bento-fields input,.bento-fields select,.bento-fields textarea{max-width:100%;min-width:0;box-sizing:border-box}.bento-row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.bento-stage{display:flex;justify-content:center;align-items:center;min-height:200px;background:#191a1c;border:1px solid #45474c;padding:8px}.bento-stage canvas{display:block;max-width:100%;max-height:58vh;object-fit:contain;touch-action:none}.bento-status{font-size:12px;overflow-wrap:anywhere}.bento-status[data-error=true]{color:#ff827b}.bento-wide{grid-column:1/-1}@media(max-width:850px){.bento-root{grid-template-columns:1fr 1fr}.bento-middle{grid-column:1/-1;grid-row:1}.bento-stage canvas{max-height:42vh}}';
 if(standalone){
  style.textContent+=' .bento-studio-host{position:fixed;inset:0;z-index:200;overflow:auto;box-sizing:border-box;background:var(--bg,#141416);color:var(--fg,#eee);padding:0 18px 18px;display:flex;flex-direction:column;gap:12px}.bento-studio-header{position:sticky;top:0;z-index:2;background:var(--bg,#141416);display:flex;gap:14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line,#444)}.bento-studio-header h1{font-size:18px;margin:0;flex:1}.bento-studio-header span{font-size:12px;color:var(--muted,#a0a0a0)}.bento-studio-host .bento-root{grid-template-columns:minmax(210px,260px) minmax(0,1fr) minmax(230px,300px);gap:12px;flex:1;min-height:0}.bento-studio-host .bento-side{padding:12px;background:var(--card,#202124);border:1px solid var(--line,#444);border-radius:8px;overflow:auto;max-height:calc(100vh - 150px)}.bento-studio-host .bento-stage{min-height:50vh;height:calc(100vh - 260px);max-height:70vh}.bento-studio-host .bento-stage canvas{max-height:100%;max-width:100%;width:auto;height:auto}.bento-studio-host .bento-row{flex-wrap:wrap}.bento-studio-host .bento-fields input,.bento-studio-host .bento-fields select,.bento-studio-host .bento-fields textarea{width:100%;font:inherit;padding:5px;border:1px solid var(--line,#444);border-radius:4px;background:var(--bg,#141416);color:inherit}.bento-studio-host .bento-fields input[type=checkbox]{width:auto}.bento-studio-host>p{margin:0;font-size:12px}.bento-studio-host .bento-export-bar{position:sticky;bottom:0;background:var(--bg,#141416);padding:8px 0;border-top:1px solid var(--line,#444)}@media(max-width:900px){.bento-studio-host .bento-root{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.bento-studio-host .bento-middle{grid-column:1/-1;grid-row:1}.bento-studio-host .bento-side{max-height:none}.bento-studio-host .bento-stage{height:40vh;min-height:180px}}@media(max-width:520px){.bento-studio-host{padding:0 10px 10px}.bento-studio-host .bento-root{grid-template-columns:minmax(0,1fr)}.bento-studio-host .bento-studio-header{gap:8px}.bento-studio-host .bento-side{padding:10px}.bento-studio-host .bento-stage{height:32vh}}';
 }else dialog.classList.add('suite-bento-workspace');
 dialog.append(style,root,status);
 const stage=el('div');stage.className='bento-stage';const canvas=makeCanvas(720,720);canvas.setAttribute('aria-label','Bento layout preview; select cards using the card list or canvas');stage.append(canvas);middle.append(stage);
 const tools=el('div');tools.className='bento-row';middle.append(tools);
 const fields=(parent)=>{const g=el('div');g.className='bento-fields';parent.append(g);return g};
 const row=(parent,...children)=>{const r=el('div');r.className='bento-row';r.append(...children);parent.append(r);return r};
 function field(g,label,type,value,on,opts={}){
  const wrap=el('label',label),n=type==='select'?el('select'):type==='textarea'?el('textarea'):el('input');
  if(type==='select'){for(const [v,t] of opts.items){const o=el('option',t);o.value=v;n.append(o)}}
  else if(type!=='textarea')n.type=type;
  if(type==='checkbox')n.checked=!!value;else n.value=value;
  if(opts.min!==undefined)n.min=opts.min;if(opts.max!==undefined)n.max=opts.max;if(opts.step!==undefined)n.step=opts.step;
  if(opts.wide)wrap.className='bento-wide';
  n.onchange=()=>{if(job){report('Finish or cancel the video export first.',true);sync();return}on(type==='checkbox'?n.checked:type==='number'?Number(n.value):n.value)};wrap.append(n);g.append(wrap);return n;
 }
 function persist(){const snapshot=copy(d);sessions.set(projectId,snapshot);if(onPersist)onPersist(snapshot)}
 function preview(t){
  const scale=Math.min(1,720/d.width,720/d.height),w=Math.max(1,Math.round(d.width*scale)),h=Math.max(1,Math.round(d.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}render(canvas,d,cache,selected,t);
 }
 function release(entry){if(entry?.el?.tagName==='VIDEO'){entry.el.pause();entry.el.removeAttribute('src');entry.el.load()}}
 async function refreshMedia(){
  for(const [key,v] of cache){if(!d.cards.some(c=>c.id===key&&c.media?.src===v.src)){release(v);cache.delete(key)}}
  for(const c of d.cards){if(!c.media||cache.has(c.id))continue;const src=c.media.src,key=c.id;
   if(pending.get(key)?.src===src){await pending.get(key).task;continue}
   const record={src,task:null};pending.set(key,record);
   record.task=(async()=>{try{const media=await mediaLoad(c.media);if(closed||!d.cards.some(x=>x.id===key&&x.media?.src===src)){release({el:media});return}const previous=cache.get(key);if(previous)release(previous);cache.set(key,{src,el:media});if(playing&&media.tagName==='VIDEO')media.play().catch(()=>{});preview()}
   catch(e){if(!closed)report(c.name+': '+e.message,true)}finally{if(pending.get(key)===record)pending.delete(key)}})();
   await record.task;
  }
 }
 function apply(next,rebuild=true){
  if(job){report('Finish or cancel the video export first.',true);return false}
  const err=valid(next);if(err){report(err,true);sync();return false}
  history.push(copy(d));if(history.length>24)history.shift();future=[];d=next;if(!d.cards.some(c=>c.id===selected))selected=d.cards[0]?.id;persist();if(rebuild)sync();preview();refreshMedia();return true;
 }
 function change(key,value){const next=copy(d);next[key]=value;apply(next)}
 function cardChange(key,value){const next=copy(d),c=next.cards.find(c=>c.id===selected);if(c){c[key]=value;apply(next)}}
 function undo(redo=false){if(job)return;const from=redo?future:history,to=redo?history:future;if(!from.length)return;to.push(copy(d));d=from.pop();selected=d.cards.find(c=>c.id===selected)?.id||d.cards[0]?.id;persist();sync();preview();refreshMedia()}
 function replaceLayout(next){if(d.cards.some(c=>c.media||c.text)&&!confirm('Replace the current cards and their contents?'))return false;return apply(next)}
 function generate(seed,count){const next=copy(d);next.cards=partition(d.cols,d.rows,count,seed);replaceLayout(next)}
 function add(){
  for(let y=0;y<d.rows;y++)for(let x=0;x<d.cols;x++)if(!d.cards.some(c=>x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h)){const next=copy(d),c=card(x,y,1,1,d.cards.length);next.cards.push(c);if(apply(next)){selected=c.id;sync();preview()}return}
  report('Grid is full. Split a card or increase the grid dimensions.',true)
 }
 function split(vertical){
  const next=copy(d),c=next.cards.find(c=>c.id===selected);if(!c)return;
  const span=vertical?c.w:c.h;if(span<2){report('Select a card spanning at least two '+(vertical?'columns.':'rows.'),true);return}
  const half=Math.floor(span/2),n=card(vertical?c.x+half:c.x,vertical?c.y:c.y+half,vertical?span-half:c.w,vertical?c.h:span-half,next.cards.length);
  if(vertical)c.w=half;else c.h=half;next.cards.push(n);apply(next);
 }
 function preset(name){
  const next=copy(d);next.cols=4;next.rows=4;
  const p={hero:[[0,0,3,3],[3,0,1,2],[3,2,1,2],[0,3,3,1]],editorial:[[0,0,2,4],[2,0,2,2],[2,2,1,2],[3,2,1,2]],balanced:[[0,0,2,2],[2,0,2,2],[0,2,2,2],[2,2,2,2]],dashboard:[[0,0,4,1],[0,1,2,2],[2,1,2,1],[2,2,2,1],[0,3,1,1],[1,3,1,1],[2,3,2,1]]}[name];
  next.cards=p.map((r,i)=>card(...r,i));replaceLayout(next);
 }
 async function addMedia(file,target){
  if(!file||job)return;const kind=file.type.startsWith('video/')?'video':file.type.startsWith('image/')?'image':null;
  if(!kind||file.size>30e6)throw Error('Use a browser-supported image or video up to 30 MB.');
  const src=await readData(file),m={kind,src,name:file.name},media=await mediaLoad(m);
  if(closed||!d.cards.some(c=>c.id===target)){release({el:media});return}
  const next=copy(d),c=next.cards.find(c=>c.id===target);c.media=m;
  if(next.cards.reduce((n,c)=>n+(c.media?.src.length||0),0)>100e6){release({el:media});throw Error('Total encoded media limit is 100 MB.')}
  release({el:media});if(apply(next))report('Media added to '+c.name+'.')
 }
 function sync(){
  if(closed)return;
  global.replaceChildren(el('h3','Layout'));const g=fields(global);
  const specs=[['Width (px)','width',64,4096],['Height (px)','height',64,4096],['Columns','cols',1,12],['Rows','rows',1,12],['Gap (px)','gap',0,512],['Outer padding','padding',0,512],['Corners (px)','radius',0,512]];
  for(const [label,key,min,max] of specs)field(g,label,'number',d[key],v=>change(key,num(v,min,max,d[key])),{min,max});
  field(g,'Background','color',d.background,v=>change('background',v));field(g,'Transparent','checkbox',d.transparent,v=>change('transparent',v));
  row(global,...[[1080,1080,'1:1'],[1080,1350,'4:5'],[1920,1080,'16:9'],[1080,1920,'9:16']].map(([w,h,label])=>button(label,()=>apply({...copy(d),width:w,height:h}))));
  global.append(el('h3','Layouts'));row(global,...['hero','editorial','balanced','dashboard'].map(v=>button(v[0].toUpperCase()+v.slice(1),()=>preset(v))));
  let count=5,seed=12;const gen=fields(global);field(gen,'Card count','number',count,v=>{count=num(v,1,96,5)},{min:1,max:96});field(gen,'Seed','number',seed,v=>{seed=num(v,0,4294967295,12)},{min:0,max:4294967295});row(global,button('Generate',()=>generate(seed,count)),button('Variation',()=>generate((Math.random()*4294967296)>>>0,count)));
  global.append(el('h3','Card operations'));row(global,button('Add card',add),button('Split columns',()=>split(true)),button('Split rows',()=>split(false)));
  row(global,button('Remove card',()=>apply({...copy(d),cards:d.cards.filter(c=>c.id!==selected)})),button('Undo',()=>undo()),button('Redo',()=>undo(true)));
  inspector.replaceChildren(el('h3','Selected card'));const f=fields(inspector);
  field(f,'Card','select',selected||'',v=>{selected=v;sync();preview()},{items:d.cards.length?d.cards.map(c=>[c.id,c.name]):[['','No cards']],wide:true});
  const c=d.cards.find(c=>c.id===selected);if(!c)return;
  field(f,'Name','text',c.name,v=>cardChange('name',v.slice(0,80)||'Card'),{wide:true});
  for(const [label,k,min,max] of [['Column','x',1,d.cols],['Row','y',1,d.rows],['Column span','w',1,d.cols],['Row span','h',1,d.rows],['Corners (-1 = global)','radius',-1,512],['Stroke width','strokeWidth',0,64],['Opacity (%)','opacity',0,100],['Font size','font',8,512],['Text padding','pad',0,512]]){
   const offset=k==='x'||k==='y'?1:0;
   field(f,label,'number',c[k]+offset,v=>cardChange(k,num(v,min,max,c[k]+offset)-offset),{min,max})
  }
  field(f,'Fill','color',c.fill,v=>cardChange('fill',v));field(f,'Stroke','color',c.stroke,v=>cardChange('stroke',v));field(f,'Text color','color',c.ink,v=>cardChange('ink',v));field(f,'Text alignment','select',c.align,v=>cardChange('align',v),{items:[['left','Left'],['center','Center'],['right','Right']]});
  field(f,'Text','textarea',c.text,v=>cardChange('text',v.slice(0,2000)),{wide:true});
  field(f,'Media fit','select',c.fit,v=>cardChange('fit',v),{items:[['cover','Fill / crop'],['contain','Fit inside']]});
  field(f,'Entry animation','select',c.enter||'none',v=>cardChange('enter',v),{items:[['none','None'],['fade','Fade in'],['slide-up','Slide up'],['scale','Scale in']],wide:true});
  field(f,'Delay (seconds)','number',c.delay||0,v=>cardChange('delay',clamp(Number.isFinite(v)?v:0,0,29)),{min:0,max:29,step:.1});
  field(f,'Entry duration (s)','number',c.enterDuration||.6,v=>cardChange('enterDuration',clamp(Number.isFinite(v)?v:.6,.1,10)),{min:.1,max:10,step:.1});
  const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif,video/mp4,video/webm,video/ogg,video/quicktime';file.setAttribute('aria-label','Import card media');file.onchange=()=>addMedia(file.files[0],c.id).catch(e=>report(e.message,true));inspector.append(file,el('p',c.media?.name||'No media'));
  row(inspector,button('Remove media',()=>cardChange('media',null)));
 }
 let drag=null;
 function point(e){const b=canvas.getBoundingClientRect();return{x:(e.clientX-b.left)/b.width*d.width,y:(e.clientY-b.top)/b.height*d.height}}
 canvas.onpointerdown=e=>{if(job)return;const p=point(e),c=d.cards.find(c=>{const b=rect(d,c);return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h});if(c){selected=c.id;drag={p,c};canvas.setPointerCapture(e.pointerId);sync();preview()}};
 canvas.onpointerup=e=>{if(!drag)return;const {p,c}=drag;drag=null;const q=point(e),b=rect(d,{x:0,y:0,w:1,h:1,radius:0});const dx=Math.round((q.x-p.x)/(b.w+d.gap)),dy=Math.round((q.y-p.y)/(b.h+d.gap));if(!dx&&!dy)return;const next=copy(d),n=next.cards.find(x=>x.id===c.id);if(!n)return;n.x+=dx;n.y+=dy;apply(next)};
 canvas.onpointercancel=()=>{drag=null};
 function frame(t){if(closed)return;if(playing&&t-last>66){last=t;preview(((t-motionStart)/1000)%duration)}raf=requestAnimationFrame(frame)}
 async function requireMedia(){await refreshMedia();if(d.cards.some(c=>c.media&&!cache.has(c.id)))throw Error('One or more media assets could not be decoded.')}
 const toggle=button('Play motion',async()=>{if(job)return;await requireMedia();playing=!playing;motionStart=performance.now();for(const {el} of cache.values())if(el.tagName==='VIDEO'){if(playing)await el.play();else el.pause()}toggle.textContent=playing?'Pause motion':'Play motion';preview()});tools.append(toggle);
 let duration=5;const dur=fields(middle);field(dur,'Video length (seconds)','number',duration,v=>{duration=num(v,1,30,5)},{min:1,max:30});
 async function still(type){if(job)throw Error('Video export in progress.');await requireMedia();const cv=makeCanvas(d.width,d.height);render(cv,d,cache);download(await blobOf(cv,type),type==='image/jpeg'?'bento.jpg':'bento.png')}
 async function psd(){
  if(job)throw Error('Video export in progress.');await requireMedia();await load('lib/ag-psd.js');
  const children=[];if(!d.transparent){const bg=makeCanvas(d.width,d.height);const x=bg.getContext('2d');x.fillStyle=d.background;x.fillRect(0,0,d.width,d.height);children.push({name:'Background',canvas:bg})}
  for(const c of d.cards){const b=rect(d,c),left=Math.floor(b.x),top=Math.floor(b.y),cv=makeCanvas(Math.ceil(b.x+b.w)-left,Math.ceil(b.y+b.h)-top);const ctx=cv.getContext('2d');ctx.translate(-left,-top);paintCard(ctx,d,c,cache.get(c.id)?.el);children.push({name:c.name,left,top,canvas:cv})}
  const composite=makeCanvas(d.width,d.height);render(composite,d,cache);const data=window.agPsd.writePsd({width:d.width,height:d.height,children,canvas:composite},{generateThumbnail:false});download(new Blob([data],{type:'image/vnd.adobe.photoshop'}),'bento.psd')
 }
 async function pdf(){
  if(job)throw Error('Video export in progress.');if(typeof pdfWriter!=='function')throw Error('The Lab PDF export engine is unavailable.');
  await requireMedia();const items=[];
  if(!d.transparent){const bg=makeCanvas(d.width,d.height);const x=bg.getContext('2d');x.fillStyle=d.background;x.fillRect(0,0,d.width,d.height);items.push({k:'bg',name:'Background',op:1,bl:'source-over',cv:bg})}
  for(const c of d.cards){const b=rect(d,c),left=Math.floor(b.x),top=Math.floor(b.y),cv=makeCanvas(Math.ceil(b.x+b.w)-left,Math.ceil(b.y+b.h)-top);const x=cv.getContext('2d');x.translate(-left,-top);paintCard(x,d,c,cache.get(c.id)?.el);items.push({k:'pic',name:c.name,op:1,bl:'source-over',cv,rot:0,cx:left+cv.width/2,cy:top+cv.height/2,dw:cv.width,dh:cv.height})}
  const bytes=await pdfWriter(items,d.width,d.height);download(new Blob([bytes],{type:'application/pdf'}),'bento.pdf');
 }
 async function video(format,toLab=false){
  if(job)throw Error('Video export already running.');if(closed)return;
  const types=format==='mp4'?['video/mp4']:['video/webm;codecs=vp8','video/webm'];const mime=types.find(t=>globalThis.MediaRecorder?.isTypeSupported(t));
  if(!mime)throw Error(format.toUpperCase()+' recording is unavailable in this browser. Try WebM.');
  const ratio=Math.min(1,1280/Math.max(d.width,d.height)),cv=makeCanvas(Math.max(2,Math.round(d.width*ratio/2)*2),Math.max(2,Math.round(d.height*ratio/2)*2));
  if(!cv.captureStream)throw Error('Canvas video recording is unavailable in this browser.');
  const state={cancelled:false,stop(){state.cancelled=true}};job=state;const tracks=[],chunks=[];let timer,recorder;
  try{
   await requireMedia();if(closed||state.cancelled)return;
   playing=false;toggle.textContent='Play motion';
   for(const {el} of cache.values())if(el.tagName==='VIDEO'){el.currentTime=0;await el.play()}
   if(closed||state.cancelled)return;
   render(cv,d,cache,undefined,0);const stream=cv.captureStream(15);tracks.push(...stream.getTracks());recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});
   const done=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=resolve;recorder.onerror=()=>reject(Error('Video encoding failed.'))});
   state.stop=()=>{state.cancelled=true;if(recorder.state!=='inactive')recorder.stop()};
   recorder.start(250);const start=performance.now();timer=setInterval(()=>{if(recorder.state==='inactive')return;const elapsed=(performance.now()-start)/1000;render(cv,d,cache,undefined,elapsed);report('Recording '+Math.min(duration,elapsed).toFixed(1)+' / '+duration+' s (silent, 15 fps).');if(elapsed>=duration)recorder.stop()},67);
   await done;if(state.cancelled||closed)return;
   const blob=new Blob(chunks,{type:mime.split(';')[0]});if(!blob.size)throw Error('Browser produced an empty video.');
   if(toLab)await insert(new File([blob],'bento.'+format,{type:blob.type}));else download(blob,'bento.'+format);
   report('Video rendered at '+cv.width+' × '+cv.height+'.')
  }finally{clearInterval(timer);if(recorder&&recorder.state!=='inactive')recorder.stop();tracks.forEach(t=>t.stop());for(const {el} of cache.values())if(el.tagName==='VIDEO')el.pause();job=null;if(!closed)preview()}
 }
 const exports=el('div');exports.className='bento-row'+(standalone?' bento-export-bar':'');
 exports.append(button('PNG',()=>still('image/png')),button('JPG',()=>still('image/jpeg')),button('SVG',async()=>{await requireMedia();download(new Blob([svg(d,cache)],{type:'image/svg+xml'}),'bento.svg')}),button('PSD (card layers)',psd),button('PDF / Illustrator',pdf),button('HTML / CSS',()=>download(new Blob([html(d)],{type:'text/html'}),'bento.html')),button('WebM',()=>video('webm')),button('MP4',()=>video('mp4')),button('Cancel video',()=>job?.stop?.()),button('Save editable Bento',()=>download(new Blob([JSON.stringify(d)],{type:'application/json'}),'bento.bento.json')));
 const importer=el('input');importer.type='file';importer.accept='.json,application/json';importer.setAttribute('aria-label','Open editable Bento project');importer.onchange=async()=>{try{const f=importer.files[0];if(!f)return;if(f.size>105e6)throw Error('Bento file is too large.');const next=normalize(JSON.parse(await f.text()));if(replaceLayout(next))report('Bento project loaded.')}catch(e){report(e.message,true)}finally{importer.value=''}};
 exports.append(button('Open Bento',()=>importer.click()));
 if(typeof insert==='function')exports.append(button('Insert still into Lab',async()=>{await requireMedia();const cv=makeCanvas(d.width,d.height);render(cv,d,cache);await insert(new File([await blobOf(cv)],'bento.png',{type:'image/png'}));report('Still submitted to the Lab layer importer.')}),button('Insert video into Lab',()=>video('webm',true)));
 if(standalone)exports.append(button('New Bento',()=>{if(confirm('Replace this local draft with a blank Bento? Save a JSON copy first if needed.'))apply(defaultDoc())}));
 else exports.append(button('Close',()=>dialog.close()));
 importer.hidden=true;dialog.append(exports,importer,el('p','Video export is silent, up to 1280 px and 15 fps. PNG/JPG/PSD/PDF/SVG export the final static card state and current video frame. PSD and PDF contain raster card layers; SVG contains vector cards and embedded artwork. PDF opens in Illustrator; it is not native AI. Save editable Bento JSON for portable projects.'));
 dialog.addEventListener('close',()=>{closed=true;job?.stop?.();cancelAnimationFrame(raf);for(const entry of cache.values())release(entry);cache.clear();persist();dialog.classList.remove('suite-bento-workspace')},{once:true});
 sync();preview();refreshMedia();raf=requestAnimationFrame(frame);if(standalone&&initialDoc===null)persist();
}
window.GalvureBentoMaker={open,partition,valid,rect,normalize};
})();
