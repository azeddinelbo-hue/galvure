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
const gridStyles=['abstract','bento','fibonacci','grow','masonry','mondrian','mosaic','partition','rectangles','recursive','uniform','hero','strips'];
function gridLayout(cols,rows,count,seed,style,settings={}){
 const mw=clamp(Math.round(settings.maxColSpan||12),1,cols),mh=clamp(Math.round(settings.maxRowSpan||12),1,rows),bias=clamp(Number(settings.horizontalBias??50),0,100)/100,cx=clamp(Number(settings.complexity??50),0,100)/100;
 let state=seed>>>0;const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 if(Math.ceil(cols/mw)*Math.ceil(rows/mh)>96)throw Error('Span limits require more than 96 tiles.');
 if(style==='uniform'){if(cols*rows>96)throw Error('Uniform grids support up to 96 tiles.');return Array.from({length:cols*rows},(_,i)=>card(i%cols,Math.floor(i/cols),1,1,i))}
 if(style==='hero'&&cols>=2&&rows>=2&&mw===cols&&mh===rows){const w=Math.max(1,Math.floor(cols*.65)),h=Math.max(1,Math.floor(rows*.65));return [[0,0,w,h],[w,0,cols-w,h],[0,h,w,rows-h],[w,h,cols-w,rows-h]].map((p,i)=>card(...p,i))}
 if(style==='strips'&&mw===cols&&mh===rows){const v=cols>=rows,n=v?cols:rows;return Array.from({length:n},(_,i)=>v?card(i,0,1,rows,i):card(0,i,cols,1,i))}
 if(style==='bento'&&mw===cols&&mh===rows&&bias===.5&&cx===.5)return partition(cols,rows,count,seed);
 let a=[];for(let y=0;y<rows;y+=mh)for(let x=0;x<cols;x+=mw)a.push([x,y,Math.min(mw,cols-x),Math.min(mh,rows-y)]);
 let target=clamp(Math.round(count*(.55+.9*cx)),1,Math.min(96,cols*rows));if(style==='mosaic')target=Math.min(96,Math.max(target,Math.ceil(cols*rows*.55)));if(style==='masonry')target=Math.min(96,Math.max(target,cols));
 while(a.length<target){
  const e=a.map((p,i)=>({p,i})).filter(o=>o.p[2]*o.p[3]>1).sort((u,v)=>v.p[2]*v.p[3]-u.p[2]*u.p[3]);if(!e.length)break;
  const pick=style==='abstract'?Math.floor(rnd()*e.length):style==='grow'?e.length-1:['bento','mondrian','mosaic'].includes(style)?Math.floor(rnd()*Math.min(style==='mosaic'?5:3,e.length)):0;
  const {p:[x,y,w,h],i}=e[pick];
  const v=h===1||(w>1&&(style==='masonry'?true:style==='recursive'||style==='fibonacci'?w>=h:style==='mondrian'?(rnd()<.75?w>=h:rnd()<bias):style==='abstract'||style==='rectangles'?rnd()<bias:rnd()<(.5*bias+.5*w/(w+h))));
  const span=v?w:h;let k=style==='recursive'||style==='mosaic'?Math.floor(span/2):style==='fibonacci'?Math.round(span*.618):style==='grow'?1:style==='rectangles'?Math.round(span*(.35+.3*rnd())):1+Math.floor(rnd()*(span-1));k=clamp(k,1,span-1);
  a.splice(i,1,...(v?[[x,y,k,h],[x+k,y,w-k,h]]:[[x,y,w,k],[x,y+k,w,h-k]]));
 }return a.sort((u,v)=>u[1]-v[1]||u[0]-v[0]).map((p,i)=>card(...p,i));
}
const margins=d=>d.individualMargins?{top:d.marginTop,right:d.marginRight,bottom:d.marginBottom,left:d.marginLeft}:{top:d.padding,right:d.padding,bottom:d.padding,left:d.padding};
const defaultDoc=()=>({version:1,width:1080,height:1080,cols:4,rows:4,gap:16,padding:24,radius:24,background:'#111215',transparent:false,layoutStyle:'bento',complexity:50,horizontalBias:50,maxColSpan:12,maxRowSpan:12,individualMargins:false,marginTop:24,marginRight:24,marginBottom:24,marginLeft:24,palette:['#28292d','#45474c','#35373b','#a10700'],cards:partition(4,4,5,12)});
function valid(d){
 if(d.cards.length>96)return 'The layout supports up to 96 cards.';
 if(d.width*d.height>16777216)return 'Canvas exceeds 16 megapixels.';
 const m=margins(d);
 if(d.width<=m.left+m.right+(d.cols-1)*d.gap||d.height<=m.top+m.bottom+(d.rows-1)*d.gap)return 'Reduce gap or padding, or increase canvas size.';
 let occupied=new Set();
 for(const c of d.cards){
  if(c.x<0||c.y<0||c.w<1||c.h<1||c.x+c.w>d.cols||c.y+c.h>d.rows)return 'A card extends beyond the grid.';
  for(let y=c.y;y<c.y+c.h;y++)for(let x=c.x;x<c.x+c.w;x++){let k=y*d.cols+x;if(occupied.has(k))return 'Cards cannot overlap.';occupied.add(k)}
 }return '';
}
function rect(d,c){
 const m=margins(d),cw=(d.width-m.left-m.right-(d.cols-1)*d.gap)/d.cols,ch=(d.height-m.top-m.bottom-(d.rows-1)*d.gap)/d.rows;
 const w=cw*c.w+d.gap*(c.w-1),h=ch*c.h+d.gap*(c.h-1);
 return {x:m.left+c.x*(cw+d.gap),y:m.top+c.y*(ch+d.gap),w,h,r:Math.min(w/2,h/2,c.radius<0?d.radius:c.radius)};
}
function normalize(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.cards)||raw.cards.length>96)throw Error('Unsupported Bento project.');
 const d={version:1,width:num(raw.width,64,4096,1080),height:num(raw.height,64,4096,1080),cols:num(raw.cols,1,12,4),rows:num(raw.rows,1,12,4),gap:num(raw.gap,0,512,16),padding:num(raw.padding,0,512,24),radius:num(raw.radius,0,512,24),background:color(raw.background,'#111215'),transparent:!!raw.transparent,layoutStyle:gridStyles.includes(raw.layoutStyle)?raw.layoutStyle:'bento',complexity:num(raw.complexity,0,100,50),horizontalBias:num(raw.horizontalBias,0,100,50),maxColSpan:num(raw.maxColSpan,1,12,12),maxRowSpan:num(raw.maxRowSpan,1,12,12),individualMargins:!!raw.individualMargins,marginTop:num(raw.marginTop,0,512,num(raw.padding,0,512,24)),marginRight:num(raw.marginRight,0,512,num(raw.padding,0,512,24)),marginBottom:num(raw.marginBottom,0,512,num(raw.padding,0,512,24)),marginLeft:num(raw.marginLeft,0,512,num(raw.padding,0,512,24)),palette:Array.isArray(raw.palette)&&raw.palette.length?raw.palette.slice(0,8).map(v=>color(v,'#45474c')):['#28292d','#45474c','#35373b','#a10700'],cards:[]};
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
 if(c){const b=rect(d,c);ctx.save();ctx.strokeStyle='#4aa8ff';ctx.lineWidth=2*d.width/canvas.width;ctx.strokeRect(b.x,b.y,b.w,b.h);const handle=10*d.width/canvas.width;ctx.fillStyle='#4aa8ff';ctx.fillRect(b.x+b.w-handle/2,b.y+b.h-handle/2,handle,handle);ctx.restore()}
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
 const m=margins(d),css='.bento-wrap{width:100%;max-width:'+d.width+'px;container-type:inline-size}.bento{box-sizing:border-box;display:grid;grid-template-columns:repeat('+d.cols+',minmax(0,1fr));grid-template-rows:repeat('+d.rows+',minmax(0,1fr));aspect-ratio:'+d.width+'/'+d.height+';width:100%;max-width:'+d.width+'px;gap:'+d.gap/d.width*100+'cqw;padding:'+([m.top,m.right,m.bottom,m.left].map(v=>v/d.width*100+'cqw').join(' '))+';background:'+(d.transparent?'transparent':d.background)+'}.card{position:relative;min-width:0;min-height:0;overflow:hidden;box-sizing:border-box}.card img,.card video{position:absolute;inset:0;width:100%;height:100%;display:block}.card span{position:absolute;inset:0;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;font:600 1em/1.2 Arial,sans-serif;box-sizing:border-box}@media(max-width:600px){.bento{aspect-ratio:auto;grid-template-columns:1fr;grid-template-rows:none;gap:12px;padding:12px}.card{grid-area:auto!important;min-height:160px}.card span{font-size:max(16px,1em)}}';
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
 const root=el('div');root.className='bento-root';
 const sidebar=el('aside'),global=el('section'),middle=el('section'),inspector=el('section'),grip=el('div');
 sidebar.className='bento-sidebar';sidebar.setAttribute('aria-label','Bento settings');global.className='bento-side';middle.className='bento-middle';inspector.className='bento-side';grip.className='bento-sidebar-grip';grip.tabIndex=0;grip.setAttribute('role','separator');grip.setAttribute('aria-orientation','vertical');grip.setAttribute('aria-label','Resize settings sidebar');grip.setAttribute('aria-valuemin','260');grip.setAttribute('aria-valuemax','500');
 const tabs=el('div');tabs.className='bento-tabs';tabs.setAttribute('role','tablist');let activeTab='layout';
 const layoutTab=button('Layout',()=>setTab('layout')),cardTab=button('Tile',()=>setTab('tile'));layoutTab.setAttribute('role','tab');cardTab.setAttribute('role','tab');layoutTab.id='bento-layout-tab';cardTab.id='bento-tile-tab';global.id='bento-layout-panel';inspector.id='bento-tile-panel';global.setAttribute('role','tabpanel');inspector.setAttribute('role','tabpanel');global.setAttribute('aria-labelledby',layoutTab.id);inspector.setAttribute('aria-labelledby',cardTab.id);layoutTab.setAttribute('aria-controls',global.id);cardTab.setAttribute('aria-controls',inspector.id);tabs.append(layoutTab,cardTab);
 function setTab(v){activeTab=v;global.hidden=v!=='layout';inspector.hidden=v!=='tile';layoutTab.setAttribute('aria-selected',String(v==='layout'));cardTab.setAttribute('aria-selected',String(v==='tile'))}
 tabs.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();setTab(e.key==='Home'?'layout':e.key==='End'?'tile':activeTab==='layout'?'tile':'layout');(activeTab==='layout'?layoutTab:cardTab).focus()}};
 sidebar.append(tabs,global,inspector);root.append(sidebar,grip,middle);setTab('layout');
 const style=el('style');style.textContent=`
.bento-studio-host{--b-side:326px;--b-bg:var(--bg,#141416);--b-panel:var(--card,#202124);--b-line:var(--line,#414247);--b-ink:var(--fg,#eee);position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;overflow:hidden;background:var(--b-bg);color:var(--b-ink);font-size:13px;line-height:1.4}
.bento-studio-header{flex:none;display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--b-line);min-height:52px}.bento-studio-header h1{font-size:15px;font-weight:650;letter-spacing:-.02em;margin:0;flex:1}.bento-studio-header>span{font-size:11px;opacity:.72}.bento-studio-host button{font:inherit;white-space:normal;min-height:30px;cursor:pointer}.bento-studio-host button:active{transform:translateY(1px)}.bento-studio-host :is(button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid #4aa8ff;outline-offset:2px}.bento-root{display:grid;grid-template-columns:var(--b-side) 6px minmax(0,1fr);min-height:0;flex:1}.bento-sidebar{background:var(--b-panel);min-width:0;overflow:auto;overscroll-behavior:contain}.bento-tabs{position:sticky;top:0;z-index:2;background:var(--b-panel);display:flex;gap:4px;padding:10px;border-bottom:1px solid var(--b-line)}.bento-tabs button{flex:1}.bento-tabs [aria-selected=true]{background:#a10700;color:#fff;border-color:#a10700}.bento-side[hidden]{display:none!important}.bento-side{padding:0 12px 20px;min-width:0}.bento-side h3{font-size:12px;font-weight:650;margin:12px 0 6px}.bento-section{border-bottom:1px solid var(--b-line);padding:0 0 12px}.bento-section summary{list-style:none;cursor:pointer;font-weight:650;padding:12px 0 7px;display:flex;align-items:center;justify-content:space-between;min-height:30px}.bento-section summary::-webkit-details-marker{display:none}.bento-section summary:after{content:'+';opacity:.7}.bento-section[open] summary:after{content:'−'}.bento-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bento-fields label{display:flex;flex-direction:column;gap:4px;font-size:11px;min-width:0}.bento-fields label.bento-wide,.bento-fields label:has(.bento-slider){grid-column:1/-1}.bento-fields :is(input,select,textarea){width:100%;min-width:0;max-width:100%;box-sizing:border-box;background:var(--b-bg);color:inherit;border:1px solid var(--b-line);border-radius:5px;font:inherit;padding:6px;min-height:30px}.bento-fields input[type=color]{padding:2px}.bento-fields input[type=checkbox]{width:16px;min-height:16px;accent-color:#a10700}.bento-slider{display:grid;grid-template-columns:minmax(0,1fr) 65px;align-items:center;gap:8px}.bento-slider input[type=range]{padding:0;border:0;accent-color:#b84239;background:transparent;min-height:30px}.bento-row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.bento-row button{flex:0 1 auto}.bento-grid-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:8px}.bento-layout-option{display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px!important;min-height:65px!important}.bento-layout-option svg{width:64px;height:40px;display:block;fill:currentColor;opacity:.8}.bento-layout-option[aria-pressed=true]{border-color:#d15449;outline:1px solid #d15449}.bento-sidebar-grip{cursor:col-resize;background:var(--b-line);touch-action:none;position:relative}.bento-sidebar-grip:hover,.bento-sidebar-grip:focus-visible{background:#a10700}.bento-middle{position:relative;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--b-bg)}.bento-canvas-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-bottom:1px solid var(--b-line);flex-wrap:wrap}.bento-canvas-bar .bento-row{margin:0;align-items:center}.bento-stage{position:relative;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;background-color:var(--b-bg);background-image:radial-gradient(var(--b-line) .7px,transparent .7px);background-size:16px 16px}.bento-surface{min-width:100%;min-height:100%;box-sizing:border-box;display:grid;place-items:center;padding:28px}.bento-stage canvas{display:block;max-width:none;max-height:none;touch-action:none;box-shadow:0 2px 16px #0004;cursor:crosshair}.bento-stage[data-pan=true] canvas{cursor:grab}.bento-stage[data-pan=true] canvas:active{cursor:grabbing}.bento-dimensions{font-size:11px;opacity:.72;white-space:nowrap}.bento-status{margin:0;padding:7px 12px;font-size:11px;min-height:28px;box-sizing:border-box;border-top:1px solid var(--b-line);overflow-wrap:anywhere}.bento-status[data-error=true]{color:#ff827b}.bento-export-bar{margin:0;padding:8px 12px;flex:none;border-top:1px solid var(--b-line);display:flex;flex-wrap:wrap;gap:6px}.bento-export-bar select{max-width:200px;min-height:30px;background:var(--b-bg);color:inherit;border:1px solid var(--b-line);border-radius:5px}.bento-swatch{width:30px;height:30px;min-height:30px;border:1px solid var(--b-line);border-radius:5px;padding:0;cursor:pointer}.bento-swatches{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.bento-sidebar-off .bento-root{grid-template-columns:0 0 minmax(0,1fr)}.bento-sidebar-off .bento-sidebar,.bento-sidebar-off .bento-sidebar-grip{visibility:hidden}.bento-exports-note{font-size:11px;opacity:.7;margin:4px 0;line-height:1.5}.bento-file{max-width:100%;font:inherit}.bento-studio-host .suite-btn{border-radius:5px}
@media(max-width:700px){.bento-root{display:flex;flex-direction:column;overflow:auto}.bento-middle{order:-1;flex:none;height:47vh;min-height:240px}.bento-sidebar{flex:1;overflow:visible;min-height:0}.bento-sidebar-grip{display:none}.bento-tabs{position:static}.bento-sidebar-off .bento-sidebar{display:none}.bento-sidebar-off .bento-middle{height:100%;flex:1}.bento-studio-header{padding:8px;gap:6px}.bento-studio-header>span{max-width:100px}.bento-canvas-bar{padding:5px 8px;gap:4px}.bento-canvas-bar button{min-height:28px}.bento-surface{padding:12px}.bento-export-bar{padding:5px 8px}.bento-status{padding:4px 8px}.bento-studio-host button{min-height:32px}}
@media(prefers-reduced-motion:reduce){.bento-studio-host *{transition:none!important;animation:none!important}}
`;
 if(!standalone){dialog.classList.add('suite-bento-workspace');style.textContent+=' .suite-bento-workspace{width:95vw;height:90vh}.suite-bento-workspace .bento-root{min-height:60vh;--b-side:300px}';}
 dialog.append(style,root,status);
 const bar=el('div');bar.className='bento-canvas-bar';const tools=el('div');tools.className='bento-row';const viewTools=el('div');viewTools.className='bento-row';bar.append(tools,viewTools);middle.append(bar);
 const stage=el('div');stage.className='bento-stage';const surface=el('div');surface.className='bento-surface';const canvas=makeCanvas(720,720);canvas.setAttribute('aria-label','Bento layout preview; select cards using the tile list or canvas');canvas.tabIndex=0;surface.append(canvas);stage.append(surface);middle.append(stage);
 let zoom=1,panMode=false,fitMode=true,sidebarWidth=326;
 const dims=el('span');dims.className='bento-dimensions';const zoomLabel=el('span','Fit');zoomLabel.className='bento-dimensions';
 function setSidebar(w){sidebarWidth=clamp(Math.round(w),260,500);dialog.style.setProperty('--b-side',sidebarWidth+'px');grip.setAttribute('aria-valuenow',String(sidebarWidth));sizeCanvas()}
 grip.onpointerdown=e=>{const start=e.clientX,w=sidebarWidth;grip.setPointerCapture(e.pointerId);grip.onpointermove=ev=>setSidebar(w+ev.clientX-start);grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null}};
 grip.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setSidebar(sidebarWidth+(e.key==='ArrowRight'?12:-12))}};
 const panelToggle=button('Settings',()=>{const off=dialog.classList.toggle('bento-sidebar-off');panelToggle.setAttribute('aria-expanded',String(!off));requestAnimationFrame(sizeCanvas)});panelToggle.setAttribute('aria-expanded','true');
 const panButton=button('Pan',()=>setPan(!panMode));panButton.setAttribute('aria-pressed','false');function setPan(on){panMode=on;stage.dataset.pan=String(on);panButton.setAttribute('aria-pressed',String(on))}
 function setZoom(z,fit=false){fitMode=fit;zoom=clamp(z,.1,4);sizeCanvas()}
 function sizeCanvas(){const pad=stage.clientWidth<700?24:56;const fit=Math.max(.02,Math.min((stage.clientWidth-pad)/d.width,(stage.clientHeight-pad)/d.height,1));const scale=fitMode?fit:zoom;canvas.style.width=Math.max(1,Math.round(d.width*scale))+'px';canvas.style.height=Math.max(1,Math.round(d.height*scale))+'px';surface.style.width=Math.max(stage.clientWidth,Math.round(d.width*scale)+pad)+'px';surface.style.height=Math.max(stage.clientHeight,Math.round(d.height*scale)+pad)+'px';zoomLabel.textContent=(fitMode?'Fit · ':'')+Math.round(scale*100)+'%';dims.textContent=d.width+' × '+d.height+' · '+d.cards.length+' tiles'}
 const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>sizeCanvas()):null;ro?.observe(stage);
 function actualZoom(){return fitMode?canvas.getBoundingClientRect().width/d.width:zoom}
 viewTools.append(panelToggle,panButton,button('−',()=>setZoom(actualZoom()/1.25)),zoomLabel,button('+',()=>setZoom(actualZoom()*1.25)),button('Fit',()=>setZoom(1,true)),button('100%',()=>setZoom(1)),dims);
 setSidebar(sidebarWidth);
 const undoButton=button('Undo',()=>undo()),redoButton=button('Redo',()=>undo(true)),randomButton=button('Randomize',()=>generate((Math.random()*4294967296)>>>0,genCount));tools.append(undoButton,redoButton,randomButton);
 let ratioLock=false,gridLock=false;
 const loadPresets=key=>{try{return JSON.parse(localStorage.getItem('galvure.bento.'+key)||'[]')}catch(_){return []}};
 const storePresets=(key,list)=>localStorage.setItem('galvure.bento.'+key,JSON.stringify(list));
 function savePreset(key,value){const name=prompt('Name this preset');if(!name?.trim())return;const list=loadPresets(key);list.push({name:name.trim().slice(0,80),value});storePresets(key,list.slice(-50));sync();report('Preset saved locally.')}
 function presetList(parent,key,applyValue){const list=loadPresets(key);if(!list.length)return;const f=fields(parent),select=field(f,'Saved presets','select','',()=>{},{wide:true,items:[['','Select preset'],...list.map((p,i)=>[String(i),p.name])]});row(parent,button('Load',()=>{if(select.value!=='')applyValue(list[Number(select.value)].value)}),button('Delete',()=>{if(select.value==='')return;list.splice(Number(select.value),1);storePresets(key,list);sync()}))}
 const openGroups=new Map();function group(parent,key,label,initial=true){const a=el('details');a.className='bento-section';a.open=openGroups.has(key)?openGroups.get(key):initial;const summary=el('summary',label);a.append(summary);a.ontoggle=()=>openGroups.set(key,a.open);parent.append(a);return a}
 const fields=(parent)=>{const g=el('div');g.className='bento-fields';parent.append(g);return g};
 const row=(parent,...children)=>{const r=el('div');r.className='bento-row';r.append(...children);parent.append(r);return r};
 function field(g,label,type,value,on,opts={}){
  const wrap=el('label',label),n=type==='select'?el('select'):type==='textarea'?el('textarea'):el('input');
  if(type==='select'){for(const [v,t] of opts.items){const o=el('option',t);o.value=v;n.append(o)}}
  else if(type!=='textarea')n.type=type;
  if(type==='checkbox')n.checked=!!value;else n.value=value;
  if(opts.min!==undefined)n.min=opts.min;if(opts.max!==undefined)n.max=opts.max;if(opts.step!==undefined)n.step=opts.step;
  if(opts.wide)wrap.className='bento-wide';
  const commit=()=>{if(job){report('Finish or cancel the video export first.',true);sync();return}on(type==='checkbox'?n.checked:type==='number'?Number(n.value):n.value)};
  n.onchange=commit;
  if(opts.slider&&type==='number'){
   const pair=el('div');pair.className='bento-slider';const slider=el('input');slider.type='range';slider.min=n.min;slider.max=n.max;slider.step=n.step||1;slider.value=value;slider.setAttribute('aria-label',label+' slider');
   slider.oninput=()=>{n.value=slider.value;if(opts.preview){const draft=copy(d);opts.preview(draft,Number(slider.value));if(!valid(draft))render(canvas,draft,cache,selected)}};
   slider.onchange=()=>{n.value=slider.value;commit()};n.oninput=()=>{slider.value=n.value};
   pair.append(slider,n);wrap.append(pair);
  }else wrap.append(n);g.append(wrap);return n;
 }
 function persist(){const snapshot=copy(d);sessions.set(projectId,snapshot);if(onPersist)onPersist(snapshot)}
 function preview(t){
  const scale=Math.min(1,720/d.width,720/d.height),w=Math.max(1,Math.round(d.width*scale)),h=Math.max(1,Math.round(d.height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}render(canvas,d,cache,selected,t);sizeCanvas();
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
 let genCount=Math.max(1,d.cards.length),genSeed=12;
 function regenerate(next,seed,count,style){
  let fresh;try{fresh=gridLayout(next.cols,next.rows,count,seed,style,next)}catch(e){report(e.message,true);sync();return false}const old=d.cards;
  if(fresh.length<old.length&&old.slice(fresh.length).some(c=>c.media||c.text)&&!confirm('This layout has fewer tiles. Remove the remaining tiles and their content?')){sync();return false}
  next.layoutStyle=style;next.cards=fresh.map((p,i)=>old[i]?{...copy(old[i]),x:p.x,y:p.y,w:p.w,h:p.h}:{...p,fill:(next.palette||defaultDoc().palette)[i%(next.palette||defaultDoc().palette).length]});
  if(apply(next)){genSeed=seed;genCount=count;return true}return false
 }
 function generate(seed,count){return regenerate(copy(d),seed,count,d.layoutStyle||'bento')}
 function setGrid(key,value){const next=copy(d);next[key]=value;if(gridLock)next[key==='cols'?'rows':'cols']=value;regenerate(next,genSeed,genCount,d.layoutStyle||'bento')}
 function setLayout(style){regenerate(copy(d),genSeed,genCount,style)}
 function allCards(fn){const next=copy(d);next.cards.forEach(fn);return apply(next)}
 function paletteChange(index,value){const next=copy(d);next.palette=(next.palette||defaultDoc().palette).slice();next.palette[index]=value;apply(next)}
 function tileAt(p){return d.cards.find(c=>{const b=rect(d,c);return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h})}
 function selectCard(c,show=true){if(!c)return;selected=c.id;if(show)setTab('tile');sync();preview()}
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
  const scroll=sidebar.scrollTop;undoButton.disabled=!history.length;redoButton.disabled=!future.length;
  global.replaceChildren();inspector.replaceChildren();
  const styles=group(global,'styles','Grid style'),optionGrid=el('div');optionGrid.className='bento-grid-options';
  for(const key of gridStyles.filter(k=>!['hero','strips'].includes(k))){
   const label=key[0].toUpperCase()+key.slice(1),thumb=gridLayout(5,4,7,82,key).map(c=>'<rect x="'+(c.x*12.8+1)+'" y="'+(c.y*10+1)+'" width="'+(c.w*12.8-2)+'" height="'+(c.h*10-2)+'" rx="1.5"/>').join('');
   const b=button(label,()=>setLayout(key));b.classList.add('bento-layout-option');b.innerHTML='<svg viewBox="0 0 64 40" aria-hidden="true">'+thumb+'</svg><span>'+label+'</span>';b.setAttribute('aria-pressed',String((d.layoutStyle||'bento')===key));optionGrid.append(b)
  }
  styles.append(optionGrid);
  const dim=group(global,'dimensions','Canvas dimensions'),g=fields(dim);
  for(const [label,key] of [['Width (px)','width'],['Height (px)','height']])field(g,label,'number',d[key],v=>{const n=copy(d),other=key==='width'?'height':'width';n[key]=num(v,64,4096,d[key]);if(ratioLock)n[other]=num(d[other]*n[key]/d[key],64,4096,d[other]);apply(n)},{min:64,max:4096});
  field(g,'Lock aspect ratio','checkbox',ratioLock,v=>{ratioLock=v},{wide:true});
  field(g,'Size preset','select','',v=>{if(!v)return;const [width,height]=v.split('x').map(Number);apply({...copy(d),width,height})},{wide:true,items:[['','Choose a preset'],['1080x1080','Square · 1080 × 1080'],['1080x1350','Social portrait · 1080 × 1350'],['1080x1920','Story / reel · 1080 × 1920'],['1920x1080','HD / slides · 1920 × 1080'],['1280x720','Thumbnail · 1280 × 720'],['2560x1440','QHD · 2560 × 1440'],['1200x627','LinkedIn post · 1200 × 627'],['2480x3508','A4 portrait · 2480 × 3508']]});
  row(dim,button('Save size preset',()=>savePreset('sizes',{width:d.width,height:d.height})));presetList(dim,'sizes',v=>apply({...copy(d),width:v.width,height:v.height}));
  const layout=group(global,'grid','Grid layout'),l=fields(layout);
  for(const [label,key] of [['Columns','cols'],['Rows','rows']])field(l,label,'number',d[key],v=>setGrid(key,num(v,1,12,d[key])),{min:1,max:12,slider:true});
  field(l,'Sync rows & columns','checkbox',gridLock,v=>{gridLock=v},{wide:true});
  field(l,'Tile count','number',genCount,v=>{genCount=num(v,1,96,genCount)},{min:1,max:96,slider:true});
  field(l,'Seed','number',genSeed,v=>{genSeed=num(v,0,4294967295,12)},{min:0,max:4294967295});
  row(layout,button('Generate layout',()=>generate(genSeed,genCount)),button('Randomize grid',()=>generate((Math.random()*4294967296)>>>0,genCount)));
  const advanced=group(global,'advanced','Advanced generation',false),adv=fields(advanced);
  for(const [label,key,min,max] of [['Complexity','complexity',0,100],['Horizontal bias','horizontalBias',0,100],['Max column span','maxColSpan',1,12],['Max row span','maxRowSpan',1,12]])field(adv,label,'number',d[key]??defaultDoc()[key],v=>{const next=copy(d);next[key]=num(v,min,max,defaultDoc()[key]);regenerate(next,genSeed,genCount,d.layoutStyle||'bento')},{min,max,slider:true});
  const spacing=group(global,'spacing','Spacing & corners'),sp=fields(spacing);
  for(const [label,key] of [['Gap','gap'],['Margins','padding'],['Radius','radius']])field(sp,label,'number',d[key],v=>change(key,num(v,0,512,d[key])),{min:0,max:512,slider:true,preview:(q,v)=>{q[key]=v}});
  field(sp,'Individual margins','checkbox',d.individualMargins,v=>{const next=copy(d);next.individualMargins=v;if(v&&!d.individualMargins)for(const k of ['marginTop','marginRight','marginBottom','marginLeft'])next[k]=d.padding;apply(next)},{wide:true});
  if(d.individualMargins)for(const [label,key] of [['Top','marginTop'],['Right','marginRight'],['Bottom','marginBottom'],['Left','marginLeft']])field(sp,label,'number',d[key],v=>change(key,num(v,0,512,d[key])),{min:0,max:512,slider:true,preview:(q,v)=>{q[key]=v}});
  const col=group(global,'color','Color & palette'),cf=fields(col);
  field(cf,'Background','color',d.background,v=>change('background',v));field(cf,'Transparent','checkbox',d.transparent,v=>change('transparent',v));
  const palette=d.palette||defaultDoc().palette,sw=el('div');sw.className='bento-swatches';
  palette.forEach((v,i)=>{const p=el('input');p.type='color';p.value=v;p.className='bento-swatch';p.setAttribute('aria-label','Palette color '+(i+1));p.onchange=()=>paletteChange(i,p.value);sw.append(p)});
  col.append(sw);row(col,button('+ Color',()=>{if(palette.length>=8)return;apply({...copy(d),palette:[...palette,'#ffffff']})}),button('− Color',()=>{if(palette.length>1)apply({...copy(d),palette:palette.slice(0,-1)})}));
  field(cf,'Preset palette','select','',v=>{if(v)apply({...copy(d),palette:v.split(',')})},{wide:true,items:[['','Choose palette'],['#171719,#a10700,#f3eae3,#777777','GALVURE'],['#1d3557,#457b9d,#a8dadc,#f1faee','Ocean'],['#272727,#555555,#aaaaaa,#f5f5f5','Monochrome'],['#e07a5f,#f4f1de,#3d405b,#81b29a','Editorial']]});
  row(col,button('Apply palette',()=>allCards((c,i)=>{c.fill=palette[i%palette.length]})),button('Shuffle colors',()=>allCards(c=>{c.fill=palette[Math.floor(Math.random()*palette.length)]})));
  row(col,button('Save palette',()=>savePreset('palettes',palette)));presetList(col,'palettes',v=>apply({...copy(d),palette:v}));
  const stroke=group(global,'stroke','Global stroke',false),sf=fields(stroke);
  field(sf,'Stroke width','number',d.cards[0]?.strokeWidth||0,v=>allCards(c=>{c.strokeWidth=num(v,0,64,0)}),{min:0,max:64,slider:true,preview:(q,v)=>q.cards.forEach(c=>{c.strokeWidth=v})});
  field(sf,'Stroke color','color',d.cards[0]?.stroke||'#ffffff',v=>allCards(c=>{c.stroke=v}));
  const projects=group(global,'presets','Layout presets',false);row(projects,button('Save layout preset',()=>{const p=copy(d);p.cards=p.cards.map(c=>({...c,media:null,text:''}));savePreset('layouts',p)}));presetList(projects,'layouts',v=>replaceLayout(normalize(v)));
  const ops=group(global,'operations','Tile operations',false);row(ops,button('Add tile',add),button('Split columns',()=>split(true)),button('Split rows',()=>split(false)),button('Remove tile',()=>apply({...copy(d),cards:d.cards.filter(c=>c.id!==selected)})));
  const select=group(inspector,'selection','Selected tile'),f=fields(select);
  field(f,'Tile','select',selected||'',v=>{selected=v;sync();preview()},{items:d.cards.length?d.cards.map(c=>[c.id,c.name]):[['','No tiles']],wide:true});
  const c=d.cards.find(c=>c.id===selected);if(!c){inspector.append(el('p','Select or add a tile.'));return}
  field(f,'Name','text',c.name,v=>cardChange('name',v.slice(0,80)||'Tile'),{wide:true});
  const geometry=group(inspector,'geometry','Position & size'),gf=fields(geometry);
  for(const [label,k,min,max] of [['Column','x',1,d.cols],['Row','y',1,d.rows],['Column span','w',1,d.cols],['Row span','h',1,d.rows]]){const offset=k==='x'||k==='y'?1:0;field(gf,label,'number',c[k]+offset,v=>cardChange(k,num(v,min,max,c[k]+offset)-offset),{min,max})}
  row(geometry,button('Split columns',()=>split(true)),button('Split rows',()=>split(false)),button('Remove tile',()=>apply({...copy(d),cards:d.cards.filter(c=>c.id!==selected)})));
  const appearance=group(inspector,'appearance','Appearance'),af=fields(appearance);
  field(af,'Fill','color',c.fill,v=>cardChange('fill',v));field(af,'Stroke','color',c.stroke,v=>cardChange('stroke',v));
  for(const [label,k,min,max] of [['Radius (−1 = global)','radius',-1,512],['Stroke width','strokeWidth',0,64],['Opacity (%)','opacity',0,100]])field(af,label,'number',c[k],v=>cardChange(k,num(v,min,max,c[k])),{min,max,slider:true,preview:(q,v)=>{q.cards.find(x=>x.id===selected)[k]=v}});
  const swatches=el('div');swatches.className='bento-swatches';palette.forEach((v,i)=>{const b=button('',()=>cardChange('fill',v));b.className='bento-swatch';b.style.background=v;b.setAttribute('aria-label','Apply palette color '+(i+1)+' '+v);b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('application/x-bento-color',v);swatches.append(b)});appearance.append(swatches);
  const content=group(inspector,'content','Text & media'),tf=fields(content);
  field(tf,'Text','textarea',c.text,v=>cardChange('text',v.slice(0,2000)),{wide:true});
  field(tf,'Text color','color',c.ink,v=>cardChange('ink',v));field(tf,'Text alignment','select',c.align,v=>cardChange('align',v),{items:[['left','Left'],['center','Center'],['right','Right']]});
  for(const [label,k,min,max] of [['Font size','font',8,512],['Text padding','pad',0,512]])field(tf,label,'number',c[k],v=>cardChange(k,num(v,min,max,c[k])),{min,max,slider:true,preview:(q,v)=>{q.cards.find(x=>x.id===selected)[k]=v}});
  field(tf,'Media fit','select',c.fit,v=>cardChange('fit',v),{wide:true,items:[['cover','Fill / crop'],['contain','Fit inside']]});
  const file=el('input');file.type='file';file.className='bento-file';file.accept='image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif,video/mp4,video/webm,video/ogg,video/quicktime';file.setAttribute('aria-label','Import tile media');file.onchange=()=>addMedia(file.files[0],c.id).catch(e=>report(e.message,true));content.append(file,el('p',c.media?.name||'Drop an image or video onto any tile.'));row(content,button('Remove media',()=>cardChange('media',null)));
  const motion=group(inspector,'motion','Animation',false),mf=fields(motion);
  field(mf,'Entry animation','select',c.enter||'none',v=>cardChange('enter',v),{items:[['none','None'],['fade','Fade in'],['slide-up','Slide up'],['scale','Scale in']],wide:true});
  field(mf,'Delay (s)','number',c.delay||0,v=>cardChange('delay',clamp(Number.isFinite(v)?v:0,0,29)),{min:0,max:29,step:.1});
  field(mf,'Duration (s)','number',c.enterDuration||.6,v=>cardChange('enterDuration',clamp(Number.isFinite(v)?v:.6,.1,10)),{min:.1,max:10,step:.1});
  sidebar.scrollTop=scroll;
 }
 let drag=null;
 function point(e){const b=canvas.getBoundingClientRect();return{x:(e.clientX-b.left)/b.width*d.width,y:(e.clientY-b.top)/b.height*d.height}}
 canvas.onpointerdown=e=>{if(job)return;const p=point(e);if(panMode||e.button===1){drag={pan:true,x:e.clientX,y:e.clientY,left:stage.scrollLeft,top:stage.scrollTop};canvas.setPointerCapture(e.pointerId);return}const c=tileAt(p);if(c){const b=rect(d,c),tol=12*d.width/Math.max(1,canvas.getBoundingClientRect().width);const resize=selected===c.id&&Math.abs(p.x-b.x-b.w)<=tol&&Math.abs(p.y-b.y-b.h)<=tol;selected=c.id;drag={p,c,resize};canvas.setPointerCapture(e.pointerId);sync();preview()}else{selected=null;sync();preview()}};
 canvas.onpointermove=e=>{
  if(!drag)return;if(drag.pan){stage.scrollLeft=drag.left-(e.clientX-drag.x);stage.scrollTop=drag.top-(e.clientY-drag.y);return}
  const q=point(e),b=rect(d,{x:0,y:0,w:1,h:1,radius:0}),dx=Math.round((q.x-drag.p.x)/(b.w+d.gap)),dy=Math.round((q.y-drag.p.y)/(b.h+d.gap));
  const next=copy(d),n=next.cards.find(c=>c.id===drag.c.id);if(drag.resize){n.w=Math.max(1,n.w+dx);n.h=Math.max(1,n.h+dy)}else{n.x+=dx;n.y+=dy}
  drag.next=next;drag.changed=!!(dx||dy);drag.error=valid(next);render(canvas,d,cache,selected);const ctx=canvas.getContext('2d'),box=rect(next,n);ctx.save();ctx.fillStyle=drag.error?'#e0525240':'#4aa8ff40';ctx.strokeStyle=drag.error?'#e05252':'#4aa8ff';ctx.lineWidth=2*d.width/canvas.width;ctx.fillRect(box.x,box.y,box.w,box.h);ctx.strokeRect(box.x,box.y,box.w,box.h);ctx.restore();
 };
 canvas.onpointerup=()=>{if(!drag)return;const a=drag;drag=null;if(a.pan)return;if(a.changed&&a.next&&!a.error)apply(a.next);else{if(a.error)report(a.error,true);if(!a.changed){setTab('tile');sync()}preview()}};
 canvas.onpointercancel=()=>{drag=null;preview()};
 canvas.ondragover=e=>{if(!job){e.preventDefault();e.dataTransfer.dropEffect='copy'}};
 canvas.ondrop=e=>{e.preventDefault();if(job)return;const c=tileAt(point(e));if(!c)return;selected=c.id;setTab('tile');const col=e.dataTransfer.getData('application/x-bento-color');if(/^#[0-9a-f]{6}$/i.test(col))cardChange('fill',col);else if(e.dataTransfer.files[0])addMedia(e.dataTransfer.files[0],c.id).catch(err=>report(err.message,true));else sync()};
 function frame(t){if(closed)return;if(playing&&t-last>66){last=t;preview(((t-motionStart)/1000)%duration)}raf=requestAnimationFrame(frame)}
 async function requireMedia(){await refreshMedia();if(d.cards.some(c=>c.media&&!cache.has(c.id)))throw Error('One or more media assets could not be decoded.')}
 const toggle=button('Play motion',async()=>{if(job)return;await requireMedia();playing=!playing;motionStart=performance.now();for(const {el} of cache.values())if(el.tagName==='VIDEO'){if(playing)await el.play();else el.pause()}toggle.textContent=playing?'Pause motion':'Play motion';preview()});tools.append(toggle);
 let duration=5;const durationBox=el('label','Video (s) '),durationInput=el('input');durationInput.type='number';durationInput.min=1;durationInput.max=30;durationInput.value=duration;durationInput.style.width='50px';durationInput.setAttribute('aria-label','Video length in seconds');durationInput.onchange=()=>{duration=num(durationInput.value,1,30,5);durationInput.value=duration};durationBox.append(durationInput);tools.append(durationBox);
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
 const exports=el('div');exports.className='bento-export-bar';
 const formats=[['PNG',()=>still('image/png')],['JPG',()=>still('image/jpeg')],['SVG',async()=>{await requireMedia();download(new Blob([svg(d,cache)],{type:'image/svg+xml'}),'bento.svg')}],['PSD · card layers',psd],['PDF · Illustrator',pdf],['HTML / CSS',()=>download(new Blob([html(d)],{type:'text/html'}),'bento.html')],['WebM',()=>video('webm')],['MP4',()=>video('mp4')]];
 const format=el('select');format.setAttribute('aria-label','Export format');formats.forEach(([label],i)=>{const o=el('option',label);o.value=i;format.append(o)});
 const save=()=>download(new Blob([JSON.stringify(d)],{type:'application/json'}),'bento.bento.json');
 const exportButton=button('Export',()=>formats[Number(format.value)][1]());exportButton.classList.add('suite-primary');exports.append(format,exportButton,button('Cancel video',()=>job?.stop?.()),button('Save project',save));
 const importer=el('input');importer.type='file';importer.accept='.json,application/json';importer.setAttribute('aria-label','Open editable Bento project');importer.onchange=async()=>{try{const f=importer.files[0];if(!f)return;if(f.size>105e6)throw Error('Bento file is too large.');const next=normalize(JSON.parse(await f.text()));if(replaceLayout(next))report('Bento project loaded.')}catch(e){report(e.message,true)}finally{importer.value=''}};
 exports.append(button('Open Bento',()=>importer.click()));
 if(typeof insert==='function')exports.append(button('Insert still into Lab',async()=>{await requireMedia();const cv=makeCanvas(d.width,d.height);render(cv,d,cache);await insert(new File([await blobOf(cv)],'bento.png',{type:'image/png'}));report('Still submitted to the Lab layer importer.')}),button('Insert video into Lab',()=>video('webm',true)));
 if(standalone)exports.append(button('New Bento',()=>{if(confirm('Replace this local draft with a blank Bento? Save a JSON copy first if needed.'))apply(defaultDoc())}));
 else exports.append(button('Close',()=>dialog.close()));
 importer.hidden=true;dialog.append(exports,importer);
 const note=el('p','SVG preserves vector tiles. PSD/PDF are raster card layers. Video is silent, up to 1280 px / 15 fps. Save project for full editability.');note.className='bento-exports-note';exports.append(note);
 let spacePan=false;
 function shortcut(e){if(closed||e.defaultPrevented||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable)return;const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();if(mod&&k==='z'){e.preventDefault();undo(e.shiftKey)}else if(mod&&k==='s'){e.preventDefault();save()}else if(mod&&k==='o'){e.preventDefault();importer.click()}else if(mod&&k==='b'){e.preventDefault();panelToggle.click()}else if(mod&&k==='e'){e.preventDefault();Promise.resolve(formats[2][1]()).catch(err=>report(err.message,true))}else if(mod&&k==='p'){e.preventDefault();still('image/png').catch(err=>report(err.message,true))}else if(mod&&k==='r'){e.preventDefault();setZoom(1)}else if(!mod&&k===' '&&e.target?.tagName!=='BUTTON'&&!panMode){e.preventDefault();spacePan=true;setPan(true)}else if(!mod&&k==='0'){e.preventDefault();setZoom(1,true)}else if(!mod&&(k==='+'||k==='='||k==='-')){e.preventDefault();setZoom(actualZoom()*(k==='-'?.8:1.25))}else if(!mod&&k==='escape'){selected=null;sync();preview()}}
 function keyup(e){if(e.key===' '&&spacePan){spacePan=false;setPan(false)}}
 document.addEventListener('keydown',shortcut);document.addEventListener('keyup',keyup);
 dialog.addEventListener('close',()=>{closed=true;job?.stop?.();ro?.disconnect();document.removeEventListener('keydown',shortcut);document.removeEventListener('keyup',keyup);cancelAnimationFrame(raf);for(const entry of cache.values())release(entry);cache.clear();persist();dialog.classList.remove('suite-bento-workspace')},{once:true});
 sync();preview();refreshMedia();raf=requestAnimationFrame(frame);if(standalone&&initialDoc===null)persist();
}
window.GalvureBentoMaker={open,partition,gridLayout,gridStyles,valid,rect,normalize};
})();
