/* ---------- file control, MEDIA (image / GIF / video input), MASK (where an effect applies) ---------- */
const loadScript=src=>new Promise((res,rej)=>{if(document.querySelector('script[data-lib="'+src+'"]'))return res();const q=document.createElement('script');q.src=src;q.dataset.lib=src;q.onload=res;q.onerror=()=>{q.remove();rej(new Error('the file "'+src+'" is missing next to the tool (copy the lib folder with it)'))};document.head.appendChild(q)});
const withTimeout=(p,ms,msg)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(msg)),ms))]);
CTRL.file=(c,host)=>{const w=H('div'),row=H('div','chips'),b=H('button','chip',c.label||'Add a file'),i=H('input'),nm=H('div','oname'),pg=H('div','chips');i.type='file';i.accept=c.accept||MEDIA.accept;i.hidden=true;
  const pin=H('input');pin.type='number';pin.min=1;pin.value=1;pin.setAttribute('aria-label','Page');pin.style.cssText='width:72px;padding:6px;border:1px solid var(--steel);background:var(--bg);color:var(--fg);font:inherit';const pl=H('span','note','');pl.style.margin='0';pg.append(H('span','note','Page'),pin,pl);pg.hidden=true;pg.style.alignItems='center';
  let cur=null;const use=async m=>{cur=m;if(c.onmedia)await c.onmedia(m,S,API);pg.hidden=!(m.pages>1);if(m.pages>1){pin.max=m.pages;pin.value=m.page||1;pl.textContent='of '+m.pages}};
  pin.onchange=async()=>{if(!cur||!cur.setPage)return;const n=Math.max(1,Math.min(cur.pages,Math.round(+pin.value||1)));pin.value=n;try{await use(await cur.setPage(n))}catch(e){say('Page could not be drawn: '+(e&&e.message||e),1)}};
  b.type='button';b.onclick=()=>i.click();i.onchange=async()=>{const f=i.files[0];if(!f)return;nm.textContent=f.name;try{if(c.onmedia)await use(await MEDIA.load(f));else await c.onfile(f,S,API)}catch(e){say(e&&e.message||String(e),1)}i.value=''};
  row.append(b,i);w.append(row,nm,pg);if(c.note)w.appendChild(H('p','note',c.note));host.appendChild(w);return{sync(){w.hidden=c.show?!c.show(S):false}}};
/* every import format the shell understands. Natively: PNG JPG WebP AVIF GIF BMP ICO APNG SVG + MP4 WebM MOV OGV (as far as the browser decodes them).
   With the small libs in lib/ (loaded only when needed, offline): PDF and PDF-compatible AI (PDF.js), TIFF (UTIF). Not possible offline: EPS, PostScript AI, PSD, CDR, INDD, HEIC outside Safari. */
const MEDIA={
  accept:'image/*,video/*,.png,.jpg,.jpeg,.webp,.avif,.gif,.bmp,.ico,.svg,.svgz,.tif,.tiff,.pdf,.ai,.psd,.glv,.galvure,.heic,.heif,.mp4,.m4v,.mov,.webm,.ogv',
  maxSide:2048,
  async sniff(file){const b=new Uint8Array(await file.slice(0,1536).arrayBuffer()),t=String.fromCharCode(...b.slice(0,1536));
    if(t.includes('%PDF-'))return'pdf';if(t.startsWith('%!PS')||(b[0]==0xC5&&b[1]==0xD0&&b[2]==0xD3&&b[3]==0xC6))return'eps';
    if((b[0]==73&&b[1]==73&&b[2]==42&&b[3]==0)||(b[0]==77&&b[1]==77&&b[2]==0&&b[3]==42))return'tiff';if(t.startsWith('8BPS'))return'psd';
    if(/^\s*(<\?xml|<svg|<!DOCTYPE svg)/i.test(t)&&/<svg/i.test(t))return'svg';if(b[0]==0x1f&&b[1]==0x8b&&/\.svgz$/i.test(file.name))return'svgz';
    if(t.slice(4,12)==='ftypheic'||t.slice(4,12)==='ftypheix'||t.slice(4,12)==='ftypmif1'||t.slice(4,12)==='ftyphevc')return'heic';
    if(/^(video\/)/.test(file.type)||/\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name)||(t.slice(4,8)==='ftyp'&&!/avif|avis/.test(t.slice(8,16)))||(b[0]==0x1A&&b[1]==0x45&&b[2]==0xDF&&b[3]==0xA3))return'video';
    if(t.startsWith('GIF8'))return'gif';return'image'},
  canvasMedia(cv,name,extra){return Object.assign({kind:'image',name,w:cv.width,h:cv.height,dur:0,at(){return cv},async seek(){},start(){},stop(){}},extra||{})},
  async load(file){const name=file.name,kind=await MEDIA.sniff(file);
    if(kind==='eps')throw new Error('This is a PostScript file (EPS, or an Illustrator file saved without PDF compatibility). Browsers cannot draw it offline. In Illustrator use Save As > Illustrator and tick "Create PDF Compatible File", or export SVG or PDF, then open that.');
    if(kind==='psd')throw new Error('Photoshop (PSD) files cannot be opened here. Export a PNG or JPG first (File > Export).');
    if(kind==='pdf')return MEDIA.pdf(file,1);
    if(kind==='tiff')return MEDIA.tiff(file,0);
    if(kind==='svg'||kind==='svgz')return MEDIA.svg(file);
    if(kind==='gif'&&'ImageDecoder' in window){const m=await MEDIA.gif(file);if(m)return m}
    if(kind==='video')return MEDIA.video(file);
    return MEDIA.raster(file,kind)},
  async raster(file,kind){const url=URL.createObjectURL(file);
    const img=await withTimeout(new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error(kind==='heic'?'This browser cannot open HEIC. Use Safari, or export a JPG or PNG first.':'This browser cannot open that file as a picture. Supported: PNG, JPG, WebP, AVIF, GIF, BMP, ICO, SVG, TIFF, PDF and Illustrator (.ai) saved with PDF compatibility, MP4, WebM, MOV.'));i.src=url}),20000,'The picture took too long to open.');
    return{kind:'image',name:file.name,w:img.naturalWidth||img.width,h:img.naturalHeight||img.height,dur:0,at(){return img},async seek(){},start(){},stop(){}}},
  async svg(file){let txt;if(/\.svgz$/i.test(file.name)||(await file.slice(0,2).arrayBuffer().then(b=>new Uint8Array(b)).then(b=>b[0]==0x1f&&b[1]==0x8b))){txt=await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).text()}else txt=await file.text();
    const doc=new DOMParser().parseFromString(txt,'image/svg+xml'),el=doc.documentElement;if(!el||el.nodeName.toLowerCase()!=='svg'||doc.querySelector('parsererror'))throw new Error('That SVG file is damaged or not valid SVG.');
    let vb=(el.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number),pw=parseFloat(el.getAttribute('width')),ph=parseFloat(el.getAttribute('height'));
    if(!(pw>0)||/%/.test(el.getAttribute('width')||''))pw=vb.length===4&&vb[2]>0?vb[2]:1000;if(!(ph>0)||/%/.test(el.getAttribute('height')||''))ph=vb.length===4&&vb[3]>0?vb[3]:pw;
    if(vb.length!==4||!(vb[2]>0))el.setAttribute('viewBox','0 0 '+pw+' '+ph);const k=MEDIA.maxSide/Math.max(pw,ph);el.setAttribute('width',Math.round(pw*k));el.setAttribute('height',Math.round(ph*k));
    const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)],{type:'image/svg+xml'}));
    const img=await withTimeout(new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('This browser could not draw that SVG (external images or fonts inside an SVG are not loaded; embed or outline them).'));i.src=url}),20000,'The SVG took too long to open.');
    const c=document.createElement('canvas');c.width=Math.round(pw*k);c.height=Math.round(ph*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return MEDIA.canvasMedia(c,file.name,{vector:true})},
  async pdf(file,page){await loadScript('lib/pdf.min.js');const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
    const data=new Uint8Array(await file.arrayBuffer());let doc;try{doc=await withTimeout(lib.getDocument({data,isEvalSupported:false}).promise,30000,'The PDF took too long to open.')}catch(e){throw new Error(e&&e.name==='PasswordException'?'This PDF is password protected.':'This PDF (or AI) file could not be read: '+(e&&e.message||e))}
    const n=doc.numPages,pg=await doc.getPage(Math.min(page,n)),v1=pg.getViewport({scale:1}),k=MEDIA.maxSide/Math.max(v1.width,v1.height),vp=pg.getViewport({scale:k});
    const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    await withTimeout(pg.render({canvasContext:x,viewport:vp}).promise,60000,'The PDF page took too long to draw.');
    return MEDIA.canvasMedia(c,file.name,{vector:true,pages:n,page:Math.min(page,n),setPage:p=>MEDIA.pdf(file,p)})},
  async tiff(file,idx){await loadScript('lib/pako_inflate.min.js');await loadScript('lib/UTIF.js');const buf=await file.arrayBuffer(),ifds=UTIF.decode(buf);if(!ifds.length)throw new Error('That TIFF could not be read.');
    const f=ifds[Math.min(idx,ifds.length-1)];UTIF.decodeImage(buf,f);const rgba=UTIF.toRGBA8(f),c=document.createElement('canvas');c.width=f.width;c.height=f.height;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba.buffer,rgba.byteOffset,rgba.length),f.width,f.height),0,0);
    return MEDIA.canvasMedia(c,file.name,{pages:ifds.length,page:idx+1,setPage:p=>MEDIA.tiff(file,p-1)})},
  async gif(file){try{const dec=new ImageDecoder({data:await file.arrayBuffer(),type:'image/gif'});await dec.tracks.ready;const n=dec.tracks.selectedTrack.frameCount;
      if(n>1){const fr=[];let tot=0;for(let i=0;i<Math.min(n,400);i++){const {image}=await dec.decode({frameIndex:i});const bmp=await createImageBitmap(image);const d=Math.max(.02,(image.duration||100000)/1e6);fr.push({bmp,d,t0:tot});tot+=d;image.close()}
        return{kind:'anim',name:file.name,w:fr[0].bmp.width,h:fr[0].bmp.height,dur:tot,at(t){t=((t%tot)+tot)%tot;let k=fr.length-1;while(k>0&&fr[k].t0>t)k--;return fr[k].bmp},async seek(){},start(){},stop(){}}}}catch(e){}return null},
  async video(file){const name=file.name,url=URL.createObjectURL(file),v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.preload='auto';v.src=url;
      await withTimeout(new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=()=>rej(new Error('This browser cannot decode that video. MP4 (H.264) and WebM work in Chrome and Edge; convert other formats first.'))}),30000,'The video took too long to open.');
      const dur=v.duration;try{await v.play()}catch(e){}
      return{kind:'video',name,file,w:v.videoWidth,h:v.videoHeight,dur:isFinite(dur)?dur:0,el:v,at(){return v},
        async seek(t){v.pause();const tt=Math.min(Math.max(0,t%(v.duration||1)),(v.duration||1)-.001);if(Math.abs(v.currentTime-tt)<.001)return;await new Promise(r=>{const to=setTimeout(r,1500);v.onseeked=()=>{clearTimeout(to);r()};v.currentTime=tt});await new Promise(r=>{let d=false;const f=()=>{if(!d){d=true;r()}};if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(f);setTimeout(f,120)})},
        start(){v.currentTime=0;return v.play().catch(()=>{})},stop(){v.play().catch(()=>{})}}}
};
document.addEventListener('paste',e=>{const f=e.clipboardData&&e.clipboardData.files&&e.clipboardData.files[0];if(f&&TOOL.onFile){e.preventDefault();TOOL.onFile(f,S,API)}});
/* the helpers a tool can call */
const API={say,changed,refresh,
  build(list,host){list.forEach(c=>{const r=CTRL[c.type](c,host);if(r)regs.push(r)})},   /* build controls from a schema into any element (studio library / import) */
  setLoop(sec){LOOP=Math.max(1,Math.min(60,sec));TL.dur=LOOP;TL.tin=0;TL.tout=LOOP;TL.kf=[];TL.sel=-1;TL.live=false;renderTL();syncExport()},
  media:MEDIA,mask:null};
/* MASK: S.mask={type,x,y,w,h,r,soft,ang,inv,brush,erase,img,paint}. Alpha of maskCanvas() = how strongly the effect applies there. */
function maskDefault(){return{type:'none',x:.5,y:.5,w:.6,h:.36,r:.05,soft:.02,ang:90,inv:false,brush:.06,erase:false,img:null,paint:null}}
const MASKRT={paint:document.createElement('canvas'),paintSrc:null,img:null,imgSrc:null,ver:0};MASKRT.paint.width=MASKRT.paint.height=512;
const MT=[ // templates; the tool may override with TOOL.maskTemplates
 {id:'none',label:'Whole frame',m:{type:'none'}},
 {id:'card-out',label:'Outside a card',m:{type:'rect',x:.5,y:.5,w:.62,h:.36,r:.05,soft:.004,inv:true}},
 {id:'card-in',label:'Inside a card',m:{type:'rect',x:.5,y:.5,w:.62,h:.36,r:.05,soft:.004,inv:false}},
 {id:'circle-in',label:'Inside circle',m:{type:'ellipse',x:.5,y:.5,w:.6,h:.6,soft:.02,inv:false}},
 {id:'circle-out',label:'Outside circle',m:{type:'ellipse',x:.5,y:.5,w:.6,h:.6,soft:.02,inv:true}},
 {id:'band',label:'Centre band',m:{type:'rect',x:.5,y:.5,w:1.2,h:.3,r:0,soft:.02,inv:false}},
 {id:'fade-down',label:'Fade down',m:{type:'linear',x:.5,y:.5,ang:90,soft:.7,inv:false}},
 {id:'fade-up',label:'Fade up',m:{type:'linear',x:.5,y:.5,ang:90,soft:.7,inv:true}},
 {id:'spot',label:'Centre spot',m:{type:'radial',x:.5,y:.5,w:.9,soft:.5,inv:false}},
 {id:'vignette',label:'Vignette',m:{type:'radial',x:.5,y:.5,w:1,soft:.6,inv:true}},
 {id:'image',label:'Image mask',m:{type:'image'}},
 {id:'paint',label:'Paint mask',m:{type:'paint'}}];
const _mc=document.createElement('canvas'),_mt=document.createElement('canvas');let _mk='';
function rrect(x,X,Y,W,Hh,r){r=Math.max(0,Math.min(r,W/2,Hh/2));x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+Hh,r);x.arcTo(X+W,Y+Hh,X,Y+Hh,r);x.arcTo(X,Y+Hh,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
function maskEnsure(){const M=S.mask;if(!M)return;
  if(M.paint&&M.paint!==MASKRT.paintSrc){MASKRT.paintSrc=M.paint;const i=new Image();i.onload=()=>{const x=MASKRT.paint.getContext('2d');x.clearRect(0,0,512,512);x.drawImage(i,0,0,512,512);MASKRT.ver++};i.src=M.paint}
  if(!M.paint&&MASKRT.paintSrc){MASKRT.paintSrc=null;MASKRT.paint.getContext('2d').clearRect(0,0,512,512);MASKRT.ver++}
  if(M.img&&M.img!==MASKRT.imgSrc){MASKRT.imgSrc=M.img;const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,768/Math.max(i.width,i.height));c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const x=c.getContext('2d');x.drawImage(i,0,0,c.width,c.height);
      const d=x.getImageData(0,0,c.width,c.height),p=d.data;let hasA=false;for(let q=3;q<p.length;q+=4)if(p[q]<250){hasA=true;break}
      if(!hasA)for(let q=0;q<p.length;q+=4){p[q+3]=Math.round((.2126*p[q]+.7152*p[q+1]+.0722*p[q+2]));p[q]=p[q+1]=p[q+2]=255}  // opaque picture: brightness becomes the mask
      else for(let q=0;q<p.length;q+=4){p[q]=p[q+1]=p[q+2]=255}
      x.putImageData(d,0,0);MASKRT.img=c;MASKRT.ver++};i.src=M.img}
  if(!M.img&&MASKRT.imgSrc){MASKRT.imgSrc=null;MASKRT.img=null;MASKRT.ver++}}
function maskCanvas(M,W,Hh){
  const key=JSON.stringify([M.type,M.x,M.y,M.w,M.h,M.r,M.soft,M.ang,M.inv,MASKRT.ver,W,Hh]);if(key===_mk&&_mc.width===W&&_mc.height===Hh)return _mc;_mk=key;
  const c=_mc;c.width=W;c.height=Hh;const x=c.getContext('2d');x.clearRect(0,0,W,Hh);
  if(!M||M.type==='none'){x.fillStyle='#fff';x.fillRect(0,0,W,Hh);return c}
  const m=Math.min(W,Hh),cx=M.x*W,cy=M.y*Hh,soft=Math.max(0,M.soft)*m,t=_mt;t.width=W;t.height=Hh;const y=t.getContext('2d');y.clearRect(0,0,W,Hh);y.fillStyle='#fff';
  if(M.type==='rect'||M.type==='ellipse'){if(soft>.5&&'filter' in y)y.filter='blur('+(soft/2)+'px)';
    if(M.type==='rect'){rrect(y,cx-M.w*W/2,cy-M.h*Hh/2,M.w*W,M.h*Hh,M.r*m);y.fill()}else{y.beginPath();y.ellipse(cx,cy,Math.max(1,M.w*W/2),Math.max(1,M.h*Hh/2),0,0,7);y.fill()}y.filter='none'}
  else if(M.type==='linear'){const a=(M.ang||0)*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),L=Math.hypot(W,Hh),h=Math.max(.002,M.soft)*L/2;
    const g=y.createLinearGradient(cx-dx*h,cy-dy*h,cx+dx*h,cy+dy*h);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');y.fillStyle=g;y.fillRect(0,0,W,Hh)}
  else if(M.type==='radial'){const R=Math.max(2,M.w*m/2),g=y.createRadialGradient(cx,cy,R*Math.max(0,1-M.soft*1.6),cx,cy,R);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');y.fillStyle=g;y.fillRect(0,0,W,Hh)}
  else if(M.type==='image'){if(MASKRT.img)y.drawImage(MASKRT.img,0,0,W,Hh)}
  else if(M.type==='paint'){y.drawImage(MASKRT.paint,0,0,W,Hh)}
  if(M.inv){x.fillStyle='#fff';x.fillRect(0,0,W,Hh);x.globalCompositeOperation='destination-out';x.drawImage(t,0,0);x.globalCompositeOperation='source-over'}else x.drawImage(t,0,0);
  return c}
const _sc={};function scratch(n,W,Hh){const c=_sc[n]||(_sc[n]=document.createElement('canvas'));c.width=W;c.height=Hh;const x=c.getContext('2d');x.clearRect(0,0,W,Hh);return{c,x}}
/* result = original where the mask is 0, effect where it is 1. extra = optional canvas whose alpha also limits the effect (e.g. an object cut-out). */
function maskBlend(ctx,W,Hh,M,drawOrig,drawEff,extra){
  const none=!M||M.type==='none';if(none&&!extra){drawEff(ctx);return}
  const mk=scratch('mk',W,Hh);mk.x.drawImage(maskCanvas(M,W,Hh),0,0);if(extra){mk.x.globalCompositeOperation='destination-in';mk.x.drawImage(extra,0,0)}
  const B=scratch('b',W,Hh);drawEff(B.x);B.x.globalCompositeOperation='destination-in';B.x.drawImage(mk.c,0,0);
  if(drawOrig){const A=scratch('a',W,Hh);drawOrig(A.x);A.x.globalCompositeOperation='destination-out';A.x.drawImage(mk.c,0,0);ctx.drawImage(A.c,0,0)}
  ctx.drawImage(B.c,0,0)}
CTRL.mask=(c,host)=>{const key=c.key||'mask',w=H('div'),tiles=H('div','tiles');tiles.style.gridTemplateColumns='repeat(4,1fr)';
  const tpls=TOOL.maskTemplates||MT;
  const thumb=(m,x)=>{x.fillStyle='#0B0D10';x.fillRect(0,0,120,120);const tmp=Object.assign(maskDefault(),m),r=document.createElement('canvas');r.width=r.height=120;const rx=r.getContext('2d');
    rx.fillStyle='#C4C8CB';for(let i=0;i<120;i+=10)for(let j=0;j<120;j+=10){rx.beginPath();rx.arc(i+5,j+5,3.4,0,7);rx.fill()}
    const sv=_mk;_mk='';const cc=maskCanvas(tmp,120,120);rx.globalCompositeOperation='destination-in';rx.drawImage(cc,0,0);_mk='';x.fillStyle='#2a303a';x.fillRect(0,0,120,120);x.drawImage(r,0,0)};
  tpls.forEach((t,i)=>{const b=H('button','tile'),th=H('canvas','th');th.width=th.height=120;b.type='button';b.dataset.id=t.id;b.style.setProperty('--i',i);b.setAttribute('aria-label',t.label);
    if(t.m.type==='image'||t.m.type==='paint'){const x=th.getContext('2d');x.fillStyle='#1E232B';x.fillRect(0,0,120,120);x.strokeStyle='#C4C8CB';x.lineWidth=3;x.lineCap='round';x.beginPath();if(t.m.type==='paint'){x.moveTo(26,86);x.bezierCurveTo(40,20,70,110,94,34)}else{x.rect(28,28,64,64);x.moveTo(28,70);x.lineTo(52,50);x.lineTo(72,68);x.lineTo(92,48)}x.stroke()}
    else thumb(t.m,th.getContext('2d'));
    b.append(th,H('em','',t.label));
    b.onclick=()=>{const keepImg=S[key].img,keepPaint=S[key].paint;S[key]=Object.assign(maskDefault(),S[key].type===t.m.type?S[key]:{},t.m);S[key].img=keepImg;S[key].paint=keepPaint;if(t.m.type==='image'&&!S[key].img)fi.click();changed(key+'.type')};tiles.appendChild(b)});
  w.appendChild(tiles);
  const fi=H('input');fi.type='file';fi.accept='image/*';fi.hidden=true;w.appendChild(fi);
  fi.onchange=()=>{const f=fi.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const cv2=document.createElement('canvas'),k=Math.min(1,768/Math.max(i.width,i.height));cv2.width=Math.round(i.width*k);cv2.height=Math.round(i.height*k);cv2.getContext('2d').drawImage(i,0,0,cv2.width,cv2.height);S[key].img=cv2.toDataURL('image/png');S[key].type='image';changed(key+'.img')};i.src=r.result};r.readAsDataURL(f);fi.value=''};
  const isShape=()=>['rect','ellipse'].includes(S[key].type),has=t=>S[key].type===t;
  const add=(ctl)=>{const r=CTRL[ctl.type](ctl,w);if(r)regs.push(r)};
  const mk=(k,l,mn,mx,st,sh)=>add({type:'slider',key:key+'.'+k,label:l,min:mn,max:mx,step:st,show:sh});
  mk('x','Position left / right',0,1,.005,()=>['rect','ellipse','linear','radial'].includes(S[key].type));
  mk('y','Position up / down',0,1,.005,()=>['rect','ellipse','linear','radial'].includes(S[key].type));
  mk('w','Width',.05,1.4,.005,()=>isShape()||has('radial'));
  mk('h','Height',.05,1.4,.005,isShape);
  mk('r','Corner radius',0,.5,.005,()=>has('rect'));
  mk('soft','Soft edge',0,1,.005,()=>['rect','ellipse','linear','radial'].includes(S[key].type));
  mk('ang','Direction (degrees)',0,360,1,()=>has('linear'));
  mk('brush','Brush size',.01,.3,.005,()=>has('paint'));
  add({type:'chips',key:key+'.erase',items:[['Paint',false],['Erase',true]],show:()=>has('paint')});
  add({type:'toggle',key:key+'.inv',label:'Invert (swap inside and outside)',show:()=>S[key].type!=='none'});
  const clr=H('div','chips');const cb=H('button','chip','Clear painting'),ib=H('button','chip','Choose another image');cb.type=ib.type='button';
  cb.onclick=()=>{S[key].paint=null;MASKRT.ver++;changed(key+'.paint')};ib.onclick=()=>fi.click();clr.append(cb,ib);w.appendChild(clr);
  w.appendChild(H('p','note','Drag on the preview to move the shape or paint. The red tint shows where the effect applies.'));
  host.appendChild(w);regs.push({sync(){maskEnsure();const M=S[key],cur=tpls.find(t=>t.m.type===M.type&&(['image','paint','none'].includes(M.type)||!!t.m.inv===!!M.inv));press(tiles,b=>!!cur&&b.dataset.id===cur.id);cb.hidden=!has('paint');ib.hidden=!has('image')}});
  API.mask=key};
/* on-stage mask editing + red tint overlay while the mask tab is open */
let paintDown=false;
function maskPoint(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]}
function maskPaintAt(p){const M=S[API.mask],x=MASKRT.paint.getContext('2d'),R=M.brush*512;x.save();x.globalCompositeOperation=M.erase?'destination-out':'source-over';x.fillStyle='#fff';x.beginPath();x.arc(p[0]*512,p[1]*512,R,0,7);x.fill();x.restore();MASKRT.ver++}
const maskTabOn=()=>!!API.mask&&!!TOOL.maskTab&&document.querySelector('.page.on')&&document.querySelector('.page.on').dataset.t===TOOL.maskTab;
function maskOverlay(){if(!maskTabOn())return;const M=S[API.mask];if(M.type==='none')return;const W=cv.width,Hh=cv.height,m=maskCanvas(M,W,Hh),t=scratch('ov',W,Hh);t.x.fillStyle='#FF4545';t.x.fillRect(0,0,W,Hh);t.x.globalCompositeOperation='destination-in';t.x.drawImage(m,0,0);cx.globalAlpha=.32;cx.drawImage(t.c,0,0);cx.globalAlpha=1}
