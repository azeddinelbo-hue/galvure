/* ==== TOOL:BEGIN ==== */
const PATS=[['dots','Dots'],['squares','Squares'],['diamonds','Diamonds'],['triangles','Triangles'],['crosses','Crosses'],['ringdots','Ring dots'],['rings','Rings'],['hex','Hex dots'],['lines','Lines'],['waves','Waves'],['concentric','Circles'],['spiral','Swirl'],['ascii','Text'],['bits','Bits'],['stamp','Shape']];
const TOOL={
  id:'halftone-lab', name:'Halftone Lab', filePrefix:'GALVURE_HALFTONE_',
  loopSeconds:4, hint:'Drag to move the picture', maskTab:'mask', zoomKey:'zoom', scaleKey:'scale',
  state:{src:'sphere',pattern:'dots',dots:70,scale:1,angle:45,contrast:1.2,bright:0,grow:'light',sizeBy:'size',wave:.35,waveLen:.6,
    zoom:1,dx:0,dy:0,mode:'ink',ink:'#FFFFFF',grad:['#740700','#A10700','#F47F74','#D4FD4F'],
    apply:'all',tol:.18,keep:'picture',ascii:' .:-=+*#%@',stamp:null,mask:maskDefault(),bg:'ink',bgc:'#1E232B'},
  pose:['dots','angle','contrast','bright','scale','wave','zoom','dx','dy','mask.x','mask.y','mask.w','mask.h','mask.soft'],
  noLook:[],
  presetKeys:['pattern','dots','angle','contrast','bright','grow','sizeBy','scale','wave','waveLen','mode','ink','grad','ascii','apply','keep','tol','mask'],
  tabs:[
    {id:'design',label:'Design',sections:[
      {title:'Picture',hint:'sample, picture, GIF or video',controls:[
        {type:'tiles',key:'src',cols:4,items:[
          {id:'sphere',label:'Sphere',draw:(x,w,h)=>SAMPLES.sphere(x,w,h)},{id:'card',label:'Card',draw:(x,w,h)=>SAMPLES.card(x,w,h)},
          {id:'type',label:'Type',draw:(x,w,h)=>SAMPLES.type(x,w,h)},{id:'ramp',label:'Ramp',draw:(x,w,h)=>SAMPLES.ramp(x,w,h)}],
          onPick:(it,S)=>setSource(it.id)},
        {type:'file',label:'Add a picture, vector or video',
          note:'PNG, JPG, WebP, AVIF, BMP, ICO, TIFF, SVG, PDF, Illustrator (.ai saved with PDF compatibility), GIF, MP4, WebM, MOV. Drop or paste it on the preview too. A video or GIF keeps moving and the effect is applied to every frame; for a PDF or AI file the first page is used, choose another with the Page box. Nothing is uploaded.',
          onmedia:(m,S,api)=>TOOL.useMedia(m,S,api)}]},
      {title:'Framing',controls:[{type:'slider',key:'zoom',label:'Zoom',min:1,max:3,step:.01},{type:'slider',key:'dx',label:'Move left / right',min:-1,max:1,step:.01},{type:'slider',key:'dy',label:'Move up / down',min:-1,max:1,step:.01}]}]},
    {id:'effect',label:'Effect',sections:[
      {title:'Pattern',hint:'15 built in, plus your own',controls:[{type:'tiles',key:'pattern',cols:5,items:PATS.map(([id,label])=>({id,label,draw:(x,w,h)=>patThumb(x,w,h,id)}))}]},
      {title:'Your own pattern',hint:'type characters or add a shape',fold:true,controls:[
        {type:'text',key:'ascii',label:'Characters, from empty to full (for Text patterns)',max:24},
        {type:'file',label:'Add a shape (PNG, SVG)',accept:'image/png,image/svg+xml,image/webp',note:'Use a shape with a transparent background, or dark on white. It is repeated in the Shape pattern and scaled by tone.',
          onfile:async(f,S,api)=>{const r=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(f)});S.stamp=r;await loadStamp(r);S.pattern='stamp';api.changed('stamp')}}]},
      {title:'Size and angle',controls:[
        {type:'slider',key:'dots',label:'Cells across',min:16,max:220,step:1},
        {type:'slider',key:'scale',label:'Shape size',min:.3,max:1.5,step:.01},
        {type:'slider',key:'angle',label:'Angle',min:0,max:90,step:1,show:S=>!['concentric','spiral'].includes(S.pattern)},
        {type:'chips',key:'sizeBy',items:[['Tone changes size','size'],['Tone changes opacity','opacity'],['Both','both']]}]},
      {title:'Tone',controls:[
        {type:'chips',key:'grow',items:[['Grows in light areas','light'],['Grows in dark areas','dark']]},
        {type:'slider',key:'contrast',label:'Contrast',min:.4,max:2.5,step:.01},
        {type:'slider',key:'bright',label:'Brightness',min:-.5,max:.5,step:.01}]},
      {title:'Wave',hint:'moves in a loop or video',controls:[
        {type:'slider',key:'wave',label:'Wave strength',min:0,max:1,step:.01},
        {type:'slider',key:'waveLen',label:'Wave length',min:.2,max:2,step:.01,show:S=>S.wave>0}]}]},
    {id:'mask',label:'Mask',sections:[
      {title:'Apply the effect to',controls:[
        {type:'chips',key:'apply',items:[['Everything','all'],['Object only','object'],['Background only','background']]},
        {type:'slider',key:'tol',label:'Cut-out strictness',min:.03,max:.6,step:.01,show:S=>S.apply!=='all'},
        {type:'chips',key:'keep',items:[['Keep the picture elsewhere','picture'],['Transparent elsewhere','clear']]}]},
      {title:'Mask',hint:'choose exactly where',controls:[{type:'mask',key:'mask'}]}]},
    {id:'colour',label:'Colour',sections:[
      {title:'Shape colour',controls:[{type:'chips',key:'mode',items:[['One colour','ink'],['Gradient','gradient'],['From the picture','image']]},
        {type:'color',key:'ink',label:'Colour',show:S=>S.mode==='ink'},
        {type:'gradient',key:'grad',show:S=>S.mode==='gradient'}]},
      {title:'Background',hint:'choose Without in Export for transparent shapes',controls:[{type:'background'}]}]}
  ],
  drag(dx,dy,S){const k=.004/S.zoom;S.dx=Math.max(-1,Math.min(1,S.dx-dx*k));S.dy=Math.max(-1,Math.min(1,S.dy-dy*k))},
  async init(S,api){await setSource(S.src);if(S.stamp)await loadStamp(S.stamp)},
  async onFile(file,S,api){try{await TOOL.useMedia(await MEDIA.load(file),S,api)}catch(e){api.say(e&&e.message||String(e),1)}},
  async useMedia(m,S,api){if(MED&&MED.kind==='video')MED.el.pause();MED=m;SRC=null;S.src='own';DIRTY=true;
    if(m.dur>0)api.setLoop(Math.min(60,Math.max(1,m.dur)));const what=m.kind==='video'?'Video':m.kind==='anim'?'GIF':m.vector?'Vector':'Picture';
    api.say(what+' loaded: '+m.name+(m.dur?' ('+m.dur.toFixed(1)+' s)':'')+(m.pages>1?' (page '+m.page+' of '+m.pages+')':''));api.changed('src')},
  async beforeFrame(t){if(MED&&MED.kind==='video'){await MED.seek(t);DIRTY=true}},
  async recordStart(){if(MED&&MED.kind==='video')await MED.start()},
  afterExport(){if(MED&&MED.kind==='video')MED.stop();DIRTY=true},
  render(c,W,Hh,S,t){const x=c.getContext('2d');if(!feed(S,t))return;
    const k=Math.max(W/SW,Hh/SH)*S.zoom,ox=W/2-(SW/2)*k-S.dx*SW*k*.5,oy=Hh/2-(SH/2)*k-S.dy*SH*k*.5,m=Math.min(W,Hh);
    const toneAt=pointTone(S,k,ox,oy,m/S.dots,W,Hh,t),colAt=pointColour(S,k,ox,oy,W,Hh);
    const drawEff=q=>drawPattern(q,W,Hh,S,toneAt,colAt,m/S.dots,.5,.5);
    const drawOrig=S.keep==='picture'?q=>{q.drawImage(SRCCV,0,0,SW,SH,ox,oy,SW*k,SH*k)}:null;
    let extra=null;if(S.apply!=='all'){const o=objectMask(S);const e=scratch('obj',W,Hh);const tmp=OBJCV;tmp.width=SW;tmp.height=SH;const tx=tmp.getContext('2d');tx.putImageData(OBJIMG,0,0);
      e.x.drawImage(tmp,0,0,SW,SH,ox,oy,SW*k,SH*k);if(S.apply==='background'){e.x.globalCompositeOperation='xor';e.x.fillStyle='#fff';e.x.fillRect(0,0,W,Hh)}extra=e.c}
    maskBlend(x,W,Hh,S.mask,drawOrig,drawEff,extra)}
};
/* ---- source handling ---- */
let SW=2,SH=2,LUM=null,RGB=null,ALPHA=null,MED=null,SRC=null,DIRTY=true,LASTKEY='';const SRCCV=document.createElement('canvas'),OBJCV=document.createElement('canvas');let OBJIMG=null,OBJKEY='';
const SAMPLES={
  sphere(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const g=x.createRadialGradient(w*.38,h*.34,w*.02,w*.5,h*.5,w*.46);g.addColorStop(0,'#fff');g.addColorStop(.55,'#8a8a8a');g.addColorStop(1,'#000');x.fillStyle=g;x.beginPath();x.arc(w/2,h/2,w*.44,0,7);x.fill()},
  ramp(x,w,h){const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,w,h)},
  type(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff');g.addColorStop(1,'#555');x.fillStyle=g;x.font='700 '+Math.round(w*.62)+'px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('G',w/2,h*.54)},
  card(x,w,h){const g=x.createRadialGradient(w*.5,h*.5,w*.05,w*.5,h*.5,w*.7);g.addColorStop(0,'#d8d8d8');g.addColorStop(1,'#303030');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='#fff';x.beginPath();const X=w*.18,Y=h*.3,Wd=w*.64,Ht=h*.4,r=w*.03;x.moveTo(X+r,Y);x.arcTo(X+Wd,Y,X+Wd,Y+Ht,r);x.arcTo(X+Wd,Y+Ht,X,Y+Ht,r);x.arcTo(X,Y+Ht,X,Y,r);x.arcTo(X,Y,X+Wd,Y,r);x.fill();
    x.fillStyle='#111';x.font='700 '+Math.round(w*.075)+'px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GALVURE',w/2,h*.45);x.font='400 '+Math.round(w*.04)+'px Archivo,sans-serif';x.fillText('stays sharp inside the card',w/2,h*.56)}};
async function setSource(id){if(id==='own')return;if(MED&&MED.kind==='video')MED.el.pause();MED=null;const c=document.createElement('canvas');c.width=c.height=800;SAMPLES[id](c.getContext('2d'),800,800);SRC=c;DIRTY=true}
/* copy the current frame into SRCCV (<=640 px) and read tone, colour and alpha; returns false if there is nothing yet */
function feed(S,t){const d=MED?MED.at(t):SRC;if(!d)return false;
  const key=MED?(MED.kind==='video'?'v'+(d.currentTime||0).toFixed(3):MED.kind==='anim'?'a'+(MED.at(t)&&t.toFixed(2)):'i'+MED.name):'s'+S.src;
  if(!DIRTY&&key===LASTKEY&&LUM)return true;
  const sw=d.videoWidth||d.naturalWidth||d.width,sh=d.videoHeight||d.naturalHeight||d.height;if(!sw||!sh)return !!LUM;const k=Math.min(1,640/Math.max(sw,sh));SW=Math.max(2,Math.round(sw*k));SH=Math.max(2,Math.round(sh*k));
  if(SRCCV.width!==SW||SRCCV.height!==SH){SRCCV.width=SW;SRCCV.height=SH}const x=SRCCV.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,SW,SH);x.drawImage(d,0,0,SW,SH);
  const px=x.getImageData(0,0,SW,SH).data;RGB=px;if(!LUM||LUM.length!==SW*SH){LUM=new Float32Array(SW*SH);ALPHA=new Float32Array(SW*SH)}
  for(let i=0;i<SW*SH;i++){const a=px[i*4+3]/255;ALPHA[i]=a;LUM[i]=((.2126*px[i*4]+.7152*px[i*4+1]+.0722*px[i*4+2])/255)*a+(1-a)*0}
  LASTKEY=key;DIRTY=false;OBJKEY='';return true}
/* object cut-out: use the picture's own transparency, otherwise remove the background by flood fill from the edges */
function objectMask(S){const key=LASTKEY+'|'+S.tol+'|'+SW+'x'+SH;if(key===OBJKEY&&OBJIMG)return OBJIMG;OBJKEY=key;
  let tr=0;for(let i=0;i<SW*SH;i+=7)if(ALPHA[i]<.5)tr++;const out=new ImageData(SW,SH),o=out.data,N=SW*SH;
  if(tr>N/7*.02){for(let i=0;i<N;i++){o[i*4]=o[i*4+1]=o[i*4+2]=255;o[i*4+3]=Math.round(ALPHA[i]*255)}}
  else{const cs=[[0,0],[SW-1,0],[0,SH-1],[SW-1,SH-1]].map(([a,b])=>{const i=(b*SW+a)*4;return[RGB[i],RGB[i+1],RGB[i+2]]});const bg=[0,1,2].map(q=>cs.reduce((s,c)=>s+c[q],0)/4);const tol=S.tol*255*1.2;
    const isBg=i=>Math.max(Math.abs(RGB[i*4]-bg[0]),Math.abs(RGB[i*4+1]-bg[1]),Math.abs(RGB[i*4+2]-bg[2]))<=tol;const seen=new Uint8Array(N),q=new Int32Array(N);let h=0,tl=0;
    const push=i=>{if(!seen[i]&&isBg(i)){seen[i]=1;q[tl++]=i}};for(let x=0;x<SW;x++){push(x);push((SH-1)*SW+x)}for(let y=0;y<SH;y++){push(y*SW);push(y*SW+SW-1)}
    while(h<tl){const i=q[h++],x=i%SW,y=(i/SW)|0;if(x>0)push(i-1);if(x<SW-1)push(i+1);if(y>0)push(i-SW);if(y<SH-1)push(i+SW)}
    for(let i=0;i<N;i++){o[i*4]=o[i*4+1]=o[i*4+2]=255;o[i*4+3]=seen[i]?0:255}}
  OBJIMG=out;return out}
let STAMP=null;async function loadStamp(src){const i=await new Promise((res,rej)=>{const q=new Image();q.onload=()=>res(q);q.onerror=rej;q.src=src});const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),k=Math.min(88/i.width,88/i.height);x.drawImage(i,(96-i.width*k)/2,(96-i.height*k)/2,i.width*k,i.height*k);
  const d=x.getImageData(0,0,96,96),p=d.data;let a=0;for(let q=3;q<p.length;q+=4)if(p[q]<250)a++;
  for(let q=0;q<p.length;q+=4){if(a<96*96*.05){p[q+3]=Math.round(255-(.2126*p[q]+.7152*p[q+1]+.0722*p[q+2]))*(p[q+3]/255)}p[q]=p[q+1]=p[q+2]=255}x.putImageData(d,0,0);STAMP=c;STAMPT.clear()}
const STAMPT=new Map();function tinted(col){let k=col;if(col[0]==='r'){const n=col.match(/\d+/g).map(v=>(+v>>5)<<5);k='rgb('+n.join(',')+')'}let c=STAMPT.get(k);if(!c){c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.drawImage(STAMP,0,0);x.globalCompositeOperation='source-in';x.fillStyle=k;x.fillRect(0,0,96,96);if(STAMPT.size>600)STAMPT.clear();STAMPT.set(k,c)}return c}
/* ---- tone and colour at a point of the output frame ---- */
function pointTone(S,k,ox,oy,cell,W,Hh,t){const grow=S.grow==='light',cxm=W/2,cym=Hh/2,wl=S.waveLen*Math.max(W,Hh),o=cell*.25,off=[[0,0],[o,0],[-o,0],[0,o],[0,-o]];
  return(px,py)=>{let s=0;for(const [ax,ay] of off){const u=Math.max(0,Math.min(SW-1,Math.floor((px+ax-ox)/k))),v=Math.max(0,Math.min(SH-1,Math.floor((py+ay-oy)/k)));s+=LUM[v*SW+u]}
    let L=s/5;L=(L-.5)*S.contrast+.5+S.bright;if(!grow)L=1-L;if(S.wave>0)L+=S.wave*.5*Math.sin(2*Math.PI*(t/LOOP)-2*Math.PI*((px-cxm)*.8+(py-cym)*.6)/wl);return Math.max(0,Math.min(1,L))}}
function pointColour(S,k,ox,oy,W,Hh){if(S.mode==='ink')return()=>S.ink;
  if(S.mode==='gradient')return(px,py)=>{const [r,g,b]=rampAt(S.grad,(px/W+py/Hh)/2);return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'};
  return(px,py)=>{const u=Math.max(0,Math.min(SW-1,Math.floor((px-ox)/k))),v=Math.max(0,Math.min(SH-1,Math.floor((py-oy)/k))),i=(v*SW+u)*4;return 'rgb('+RGB[i]+','+RGB[i+1]+','+RGB[i+2]+')'}}
/* ---- the pattern library ---- */
function drawPattern(x,W,Hh,S,toneAt,colAt,cell,fx,fy){
  const P=S.pattern,ang=S.angle*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),cxm=W*fx,cym=Hh*fy,by=S.sizeBy,sc=S.scale;
  const rad=L=>cell*sc*(L<.7854?Math.sqrt(L/Math.PI):.5+(L-.7854)/.2146*.2071),szL=L=>by==='opacity'?.62:L,alp=L=>by==='size'?1:by==='opacity'?Math.max(.06,L):.3+.7*L;
  const n=Math.ceil(Math.hypot(W,Hh)/cell/2)+3,inb=(a,b)=>a>-cell&&a<W+cell&&b>-cell&&b<Hh+cell;
  const poly=(pts,wf)=>{if(pts.length<2)return;let mid=pts[pts.length>>1];x.fillStyle=colAt(mid[0],mid[1]);x.beginPath();pts.forEach(([px,py,nx,ny,L])=>{const w=wf(L);x.lineTo(px+nx*w,py+ny*w)});for(let q=pts.length-1;q>=0;q--){const [px,py,nx,ny,L]=pts[q],w=wf(L);x.lineTo(px-nx*w,py-ny*w)}x.closePath();x.fill()};
  if(P==='lines'||P==='waves'){for(let j=-n;j<=n;j++){const pts=[];for(let i=-n;i<=n;i+=.5){let lx=i*cell,ly=j*cell;if(P==='waves')ly+=Math.sin(i*1.4)*cell*.35;const gx=lx*ca-ly*sa+cxm,gy=lx*sa+ly*ca+cym;if(!inb(gx,gy))continue;const L=toneAt(gx,gy);pts.push([gx,gy,-sa,ca,L])}
      x.globalAlpha=1;poly(pts,L=>cell*sc*szL(L)*.5)}x.globalAlpha=1;return}
  if(P==='concentric'||P==='spiral'){const R=Math.hypot(W,Hh)/2+cell;
    if(P==='concentric'){for(let r=cell*.6;r<R;r+=cell){const pts=[],st=Math.max(.02,cell*.45/r);for(let a=0;a<=Math.PI*2+st;a+=st){const gx=cxm+Math.cos(a)*r,gy=cym+Math.sin(a)*r;if(!inb(gx,gy))continue;pts.push([gx,gy,Math.cos(a),Math.sin(a),toneAt(gx,gy)])}poly(pts,L=>cell*sc*szL(L)*.5)}}
    else{const pts=[];for(let a=.5;;){const r=a*cell/(Math.PI*2);if(r>R)break;const gx=cxm+Math.cos(a)*r,gy=cym+Math.sin(a)*r;if(inb(gx,gy))pts.push([gx,gy,Math.cos(a),Math.sin(a),toneAt(gx,gy)]);a+=Math.max(.02,cell*.35/Math.max(r,cell*.5))}poly(pts,L=>cell*sc*szL(L)*.5)}return}
  const hex=P==='hex',mono=P==='ascii'||P==='bits';const chars=(S.ascii||' .:-=+*#%@').split('');
  if(mono){x.textAlign='center';x.textBaseline='middle';x.font='600 '+Math.round(cell*sc*1.25)+'px ui-monospace,Menlo,Consolas,monospace'}
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const lx=(i+(hex&&(j&1)?.5:0))*cell,ly=j*cell*(hex?.866:1),gx=lx*ca-ly*sa+cxm,gy=lx*sa+ly*ca+cym;if(!inb(gx,gy))continue;
    const L=toneAt(gx,gy),a=alp(L);if(L<.025||a<.04)continue;x.globalAlpha=a;const col=colAt(gx,gy);x.fillStyle=x.strokeStyle=col;const Z=szL(L);
    switch(P){
      case'dots':case'hex':x.beginPath();x.arc(gx,gy,rad(hex?Z*.866:Z),0,7);x.fill();break;
      case'squares':{const s=cell*sc*Math.sqrt(Z);x.save();x.translate(gx,gy);x.rotate(ang);x.fillRect(-s/2,-s/2,s,s);x.restore();break}
      case'diamonds':{const h=cell*sc*(Z<=.5?Math.sqrt(Z/2):1-Math.sqrt((1-Z)/2));x.save();x.translate(gx,gy);x.rotate(ang);x.beginPath();x.moveTo(0,-h);x.lineTo(h,0);x.lineTo(0,h);x.lineTo(-h,0);x.closePath();x.fill();x.restore();break}
      case'triangles':{const r=cell*sc*Math.sqrt(Z)*.9;x.save();x.translate(gx,gy);x.rotate(ang-Math.PI/2);x.beginPath();for(let q=0;q<3;q++){const th=q*Math.PI*2/3;x.lineTo(Math.cos(th)*r,Math.sin(th)*r)}x.closePath();x.fill();x.restore();break}
      case'crosses':{const l=cell*sc*(.3+.7*Math.sqrt(Z)),w=cell*sc*(.1+.2*Z);x.save();x.translate(gx,gy);x.rotate(ang);x.fillRect(-l/2,-w/2,l,w);x.fillRect(-w/2,-l/2,w,l);x.restore();break}
      case'ringdots':{const r=rad(Z);x.globalAlpha=a*.5;x.beginPath();x.arc(gx,gy,r*.78,0,7);x.fill();x.globalAlpha=a;x.lineWidth=Math.max(.7,cell*.07);x.beginPath();x.arc(gx,gy,r,0,7);x.stroke();break}
      case'rings':{x.lineWidth=Math.max(.5,cell*sc*.62*Z);x.beginPath();x.arc(gx,gy,cell*sc*.32,0,7);x.stroke();break}
      case'ascii':{const ch=chars[Math.min(chars.length-1,Math.floor(L*chars.length))];if(ch&&ch!==' ')x.fillText(ch,gx,gy);break}
      case'bits':{x.fillText(((i*73856093^j*19349663)>>>3)&1?'1':'0',gx,gy);break}
      case'stamp':{if(STAMP){const s=cell*sc*(.4+.9*Math.sqrt(Z));x.drawImage(tinted(col),gx-s/2,gy-s/2,s,s)}else{x.beginPath();x.arc(gx,gy,rad(Z),0,7);x.fill()}break}
    }}
  x.globalAlpha=1}
function patThumb(x,w,h,id){x.fillStyle='#0B0D10';x.fillRect(0,0,w,h);const S2={pattern:id,angle:id==='lines'||id==='waves'?20:0,scale:1,sizeBy:'size',ascii:' .:-=+*#%@'};
  drawPattern(x,w,h,S2,(px,py)=>Math.max(0,Math.min(1,(px+py)/(w+h)*1.15-.05)),()=>'#C4C8CB',w/7,.5,.5);if(id==='stamp'){x.fillStyle='#C4C8CB';x.font='700 22px Archivo,sans-serif';x.textAlign='center';x.fillText('★',w/2,h/2+8)}}
/* ==== TOOL:END ==== */
