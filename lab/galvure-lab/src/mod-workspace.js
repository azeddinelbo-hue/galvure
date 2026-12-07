/* ====================================================================
   WORKSPACE MODULE (shell v1.7): history (undo / redo), save status,
   preview zoom and pan, export cancel, plain-language error capture.
   Inlined at the end of shell.js, so it sees S, LY, TL, EX, PRJ, HOME.
   ==================================================================== */

/* ---------- history ----------
   One snapshot per finished action. A snapshot holds the settings of every layer, the layer
   list, keyframes, background, shape and length. Pictures and videos are kept by reference
   (never copied) and are only released when history no longer needs them.
   Not in history: zoom, pan, panels, the playhead, export size, selection. */
var HIST={stack:[],i:-1,max:100,maxChars:48e6,chars:0,down:false,timer:0,applying:false,limbo:new Set(),gone:new WeakSet(),ids:new WeakMap(),nid:0,lab:{}};
const hclone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const hmid=m=>{if(!m)return 0;let v=HIST.ids.get(m);if(!v){v=++HIST.nid;HIST.ids.set(m,v)}return v};
function histDispose(m){if(m&&m.dispose&&!HIST.gone.has(m)){HIST.gone.add(m);try{m.dispose()}catch(e){}}}
/* a deleted layer's media stays alive while Undo can still bring the layer back; a camera cannot be revived, so it stops now */
function histDrop(m){if(!m)return;if(m.kind==='cam')histDispose(m);else HIST.limbo.add(m)}
function histGC(extra){const live=new Set();HIST.stack.forEach(e=>e.sn.ly&&e.sn.ly.list.forEach(x=>x.media&&live.add(x.media)));
  if(LY.on)LY.list.forEach(L=>L.media&&live.add(L.media));HIST.limbo.forEach(m=>{if(!live.has(m)){histDispose(m);HIST.limbo.delete(m)}})}
function hsnap(){
  const sn={s:{},ly:null,tl:{dur:TL.dur,tin:TL.tin,tout:TL.tout},ratio:EX.ratio,loop:LOOP,pname:PRJ.name};
  if(LY.on){
    Object.keys(S).forEach(k=>{if(SHAREDK.has(k))sn.s[k]=hclone(S[k])});
    sn.ly={sel:LY.sel,list:LY.list.map((L,i)=>({id:L.id,name:L.name,auto:L.auto,vis:L.vis,locked:!!L.locked,group:L.group||null,op:L.op,bl:L.bl,a:L.a,b:L.b,s:hclone(i===LY.sel?pickL():L.s),kf:hclone(i===LY.sel?TL.kf:L.kf),media:L.media||null}))}}
  else{Object.keys(S).forEach(k=>{if(k[0]!=='_')sn.s[k]=hclone(S[k])});sn.kf=hclone(TL.kf)}
  return sn}
function hdelp(o,path){const a=path.split('.'),l=a.pop();let t=o;for(const p of a){if(t==null||typeof t!=='object')return;t=t[p]}if(t&&typeof t==='object')delete t[l]}
/* what counts as "changed": everything in the snapshot except what keyframes derive from the playhead and what only moves the view */
function hsig(sn){
  const sel=sn.ly?sn.ly.list[sn.ly.sel]:null,kf=sel?sel.kf:sn.kf,derived=kf&&kf.length&&POSE.length;let s=sn.s,ss=sel&&sel.s;
  if(derived){if(sel){ss=hclone(ss);POSE.forEach(k=>hdelp(ss,k))}else{s=hclone(s);POSE.forEach(k=>hdelp(s,k))}}
  return JSON.stringify([s,sn.tl,sn.ratio,sn.pname,sn.ly&&sn.ly.list.map((x,i)=>[x.id,x.name,x.vis,!!x.locked,x.group||null,x.op,x.bl,x.a,x.b,hmid(x.media),x===sel?ss:x.s,x.kf])||sn.kf])}
function hflat(o,pre,out,d){if(o&&typeof o==='object'&&!Array.isArray(o)&&d<4){Object.keys(o).forEach(k=>hflat(o[k],pre?pre+'.'+k:k,out,d+1))}else out[pre]=JSON.stringify(o);return out}
function hdiff(a,b){const x=hflat(a||{},'',{},0),y=hflat(b||{},'',{},0),ks=[];new Set(Object.keys(x).concat(Object.keys(y))).forEach(k=>{if(x[k]!==y[k])ks.push(k)});return ks}
const hhuman=k=>{const t=String(k).split('.').pop().replace(/([a-z])([A-Z])/g,'$1 $2').replace(/_/g,' ');return t.charAt(0).toUpperCase()+t.slice(1)};
const hname=k=>HIST.lab[k]||hhuman(k);
function hlabelKeys(ks){if(!ks.length)return 'Edit';const ls=[...new Set(ks.map(hname))];return ls.length<=2?'Change '+ls.join(' and '):'Apply look'}
function hlabel(a,b){
  if(!a)return 'Open project';
  if(b.pname!==a.pname)return 'Rename project';
  if(b.ly&&a.ly){const la=a.ly.list,lb=b.ly.list;
    if(lb.length>la.length){const n=lb.find(x=>!la.some(y=>y.id===x.id));return 'Add '+(n?n.name:'layer')}
    if(lb.length<la.length){const n=la.find(x=>!lb.some(y=>y.id===x.id));return 'Delete '+(n?n.name:'layer')}
    if(lb.some((x,i)=>x.id!==la[i].id))return 'Reorder layers';
    for(let i=0;i<lb.length;i++){const x=la[i],y=lb[i];
      if(x.name!==y.name)return 'Rename layer';if(x.locked!==y.locked)return y.locked?'Lock layer':'Unlock layer';if(x.group!==y.group)return y.group?'Group layers':'Ungroup layers';if(x.vis!==y.vis)return (y.vis?'Show ':'Hide ')+y.name;if(x.op!==y.op)return 'Layer opacity';if(x.bl!==y.bl)return 'Blend mode';
      if(x.a!==y.a||x.b!==y.b)return 'Layer timing';if(hmid(x.media)!==hmid(y.media))return 'Replace '+y.name;
      const ks=hdiff(x.s,y.s);if(ks.length)return hlabelKeys(ks);
      if(JSON.stringify(x.kf)!==JSON.stringify(y.kf))return 'Edit keyframes'}}
  const gk=hdiff(a.s,b.s);if(gk.length){if(gk.every(k=>k==='bg'||k==='bgc'))return 'Change background';return hlabelKeys(gk)}
  if(b.ratio!==a.ratio)return 'Change shape';
  if(b.tl.dur!==a.tl.dur||b.tl.tin!==a.tl.tin||b.tl.tout!==a.tl.tout)return 'Change length';
  if(!b.ly&&JSON.stringify(a.kf)!==JSON.stringify(b.kf))return 'Edit keyframes';
  return 'Edit'}
function histCommit(label){
  if(HIST.applying||HIST.down||busy||rec||HOME.open||!HIST.stack.length)return false;
  const sn=hsnap(),sig=hsig(sn),top=HIST.stack[HIST.i];if(top&&top.sig===sig)return false;
  while(HIST.stack.length>HIST.i+1)HIST.chars-=HIST.stack.pop().n;
  const e={sn,sig,n:sig.length,t:Date.now(),label:label||hlabel(top&&top.sn,sn)};HIST.stack.push(e);HIST.i=HIST.stack.length-1;HIST.chars+=e.n;
  while(HIST.stack.length>2&&(HIST.stack.length>HIST.max||HIST.chars>HIST.maxChars)){HIST.chars-=HIST.stack.shift().n;HIST.i--}
  histGC();histUI();saveMark('unsaved');clearTimeout(histCommit.t);histCommit.t=setTimeout(()=>autosave(),700);return true}
function histReset(){HIST.stack.forEach(e=>e.sn.ly&&e.sn.ly.list.forEach(x=>x.media&&HIST.limbo.add(x.media)));if(LY.on)LY.list.forEach(L=>L.media&&HIST.limbo.delete(L.media));
  HIST.stack.length=0;HIST.i=-1;HIST.chars=0;histGC();const sn=hsnap(),sig=hsig(sn);HIST.stack.push({sn,sig,n:sig.length,t:Date.now(),label:'Open project'});HIST.i=0;HIST.chars=sig.length;histUI()}
function histApply(sn){
  HIST.applying=true;
  try{
    stopPlay();Object.keys(sn.s).forEach(k=>{S[k]=hclone(sn.s[k])});
    TL.dur=sn.tl.dur;TL.tin=sn.tl.tin;TL.tout=sn.tl.tout;LOOP=sn.loop;TL.head=Math.min(TL.head,TL.dur);
    if(RATIOS[sn.ratio])EX.ratio=sn.ratio;
    PRJ.name=sn.pname;const pn=$('pname');if(pn)pn.value=PRJ.name;
    if(sn.ly){const proj=LY.proj;
      LY.list=sn.ly.list.map(x=>({id:x.id,name:x.name,auto:x.auto,vis:x.vis,locked:!!x.locked,group:x.group||null,op:x.op,bl:x.bl,a:x.a,b:x.b,s:hclone(x.s),kf:hclone(x.kf),media:x.media}));
      LY.uid=Math.max(LY.uid,...LY.list.map(x=>x.id));LY.sel=Math.min(sn.ly.sel,LY.list.length-1);LY.ver++;lyLoad(LY.list[LY.sel]);lyAfter();if(proj)lyProject()}
    else{TL.kf=hclone(sn.kf)||[];TL.sel=-1;TL.dirty=true;if(TOOL.onChange)TOOL.onChange(null,S);renderTL();refresh()}
    renderTL();syncExport();fitView();if(typeof libAuto==='function')libAuto();TL.dirty=true;
  }finally{HIST.applying=false}
  const e=HIST.stack[HIST.i];e.sig=hsig(hsnap());histUI();saveMark('unsaved');clearTimeout(histCommit.t);histCommit.t=setTimeout(()=>autosave(),700)}
function histUndo(){histCommit();if(HIST.down)return;if(HIST.i<=0){say('Nothing to undo.');return}const e=HIST.stack[HIST.i];HIST.i--;histApply(HIST.stack[HIST.i].sn);say('Undid: '+e.label+'.')}
function histRedo(){histCommit();if(HIST.i>=HIST.stack.length-1){say('Nothing to redo.');return}HIST.i++;histApply(HIST.stack[HIST.i].sn);say('Redid: '+HIST.stack[HIST.i].label+'.')}
function histGo(i){histCommit();if(i<0||i>=HIST.stack.length||i===HIST.i)return;HIST.i=i;histApply(HIST.stack[i].sn);say('Went back to: '+HIST.stack[i].label+'.')}
const MACK=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent||''),MODK=MACK?'Cmd':'Ctrl';
function histUI(){
  const u=$('undo'),r=$('redo');if(!u)return;
  const un=HIST.i>0,rn=HIST.i<HIST.stack.length-1;u.disabled=!un;r.disabled=!rn;
  const ut=un?'Undo '+HIST.stack[HIST.i].label+' ('+MODK+'+Z)':'Nothing to undo',rt=rn?'Redo '+HIST.stack[HIST.i+1].label+' ('+MODK+'+Shift+Z)':'Nothing to redo';
  u.title=ut;u.setAttribute('aria-label',ut);r.title=rt;r.setAttribute('aria-label',rt);
  const m=$('histmenu');if(m&&!m.hidden)histMenuRender()}
function histMenuRender(){const m=$('histmenu');m.innerHTML='';m.appendChild(H('div','hmh','History'));
  const list=H('div','hml');for(let i=HIST.stack.length-1;i>=0;i--){const e=HIST.stack[i],b=H('button','hmi');b.type='button';b.dataset.i=i;
    b.setAttribute('aria-current',i===HIST.i?'true':'false');if(i>HIST.i)b.classList.add('redo');b.innerHTML='<i></i><span></span>';b.querySelector('span').textContent=e.label;
    b.onclick=()=>histGo(i);list.appendChild(b)}m.appendChild(list);
  if(!HIST.stack.length)m.appendChild(H('div','hmn','Nothing yet.'));
  const cur=list.querySelector('[aria-current=true]');if(cur&&cur.scrollIntoView)cur.scrollIntoView({block:'nearest'})}
function histMenuToggle(force){const m=$('histmenu'),on=force===undefined?m.hidden:force;if(on){histCommit();const r=$('histbtn').getBoundingClientRect();m.style.top=(r.bottom+6)+'px';m.style.left=Math.max(8,Math.min(r.left,innerWidth-250))+'px';m.hidden=false;histMenuRender()}else m.hidden=true;$('histbtn').setAttribute('aria-expanded',on)}
/* label every control by its key so entries read "Change Rotation", not "Edit" */
Object.keys(CTRL).forEach(t=>{const f=CTRL[t];if(typeof f!=='function')return;CTRL[t]=function(c,h){if(c&&c.key&&c.label&&!HIST.lab[c.key])HIST.lab[c.key]=c.label;return f.call(this,c,h)}});
/* finish-of-action detection: a drag is one action (commit on release); typing and arrow keys settle after a short pause */
const hsched=d=>{clearTimeout(HIST.timer);HIST.timer=setTimeout(()=>{if(HIST.down){hsched(200);return}histCommit()},d)};
document.addEventListener('pointerdown',()=>{HIST.down=true},true);
['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,()=>{HIST.down=false;hsched(90)},true));
addEventListener('blur',()=>{HIST.down=false});
['click','change','drop'].forEach(ev=>document.addEventListener(ev,()=>hsched(90),true));
document.addEventListener('input',()=>hsched(500),true);document.addEventListener('keyup',e=>{if(e.key!==' ')hsched(400)},true);
/* actions that finish later than the click that started them */
const hwrap=f=>async function(...a){try{return await f.apply(this,a)}finally{hsched(150)}};
if(typeof lyAddFile==='function')lyAddFile=hwrap(lyAddFile);if(typeof psdToLayers==='function')psdToLayers=hwrap(psdToLayers);if(typeof lyAddCam==='function')lyAddCam=hwrap(lyAddCam);

/* ---------- save status ---------- */
var SAVE={st:'saved',t:0};
function saveMark(st){if(SAVE.st==='failed'&&st==='unsaved')return;SAVE.st=st;if(st==='saved')SAVE.t=Date.now();const el=$('savest');if(!el)return;
  el.dataset.st=st;el.textContent={saved:'Saved',saving:'Saving…',unsaved:'Unsaved changes',failed:'Not saved'}[st]||'';
  el.title={saved:'Saved in this browser at '+new Date(SAVE.t||Date.now()).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}),saving:'Saving to this browser…',unsaved:'Saving in a moment…',failed:'This browser would not store the project. Use Export, then Save a .glv file.'}[st]||''}
addEventListener('beforeunload',e=>{if(SAVE.st==='failed'){e.preventDefault();e.returnValue=''}});
addEventListener('pagehide',()=>{try{autosave(true)}catch(x){}});

/* ---------- preview zoom and pan (view only: never changes the artwork or the export) ---------- */
var VIEW={z:1,x:0,y:0,r:null,sp:false,moved:false,pan:null};
const VMIN=.2,VMAX=24;
function viewPct(){try{const w=cv.offsetWidth;if(!w)return 100;return Math.round(w*VIEW.z/dims(effSize())[0]*100)}catch(e){return Math.round(VIEW.z*100)}}
function applyView(){if(!ST)return;const z=VIEW.z,still=z===1&&!VIEW.x&&!VIEW.y;cv.style.transformOrigin='50% 50%';cv.style.transform=still?'':'translate('+VIEW.x+'px,'+VIEW.y+'px) scale('+z+')';
  const l=$('zlab');if(l){l.textContent=viewPct()+'%';$('zfit').setAttribute('aria-pressed',still)}$('stage').classList.toggle('zoomed',!still)}
function viewClamp(){const st=$('stage').getBoundingClientRect(),w=cv.offsetWidth*VIEW.z,h=cv.offsetHeight*VIEW.z,mx=w/2+st.width/2-48,my=h/2+st.height/2-48;VIEW.x=Math.max(-mx,Math.min(mx,VIEW.x));VIEW.y=Math.max(-my,Math.min(my,VIEW.y))}
function viewZoom(z2,cx,cy){z2=Math.max(VMIN,Math.min(VMAX,z2));if(z2===VIEW.z)return;const st=$('stage').getBoundingClientRect(),c=cv.getBoundingClientRect();
  /* keep the point under (cx,cy) fixed; default is the middle of the preview */
  const mx=(cx==null?st.left+st.width/2:cx),my=(cy==null?st.top+st.height/2:cy),ox=c.left+c.width/2,oy=c.top+c.height/2,k=z2/VIEW.z;
  VIEW.x+=(mx-ox)*(1-k);VIEW.y+=(my-oy)*(1-k);VIEW.z=z2;viewClamp();applyView()}
function viewFit(){VIEW.z=1;VIEW.x=0;VIEW.y=0;applyView()}
function viewActual(){const w=cv.offsetWidth;if(!w)return;const z=dims(effSize())[0]/w;VIEW.x=0;VIEW.y=0;VIEW.z=Math.max(VMIN,Math.min(VMAX,z));applyView()}
const VSTEP=1.25;
$('zin').onclick=()=>viewZoom(VIEW.z*VSTEP);$('zout').onclick=()=>viewZoom(VIEW.z/VSTEP);$('zfit').onclick=viewFit;
$('zlab').onclick=()=>{if(Math.abs(viewPct()-100)<1)viewFit();else viewActual()};
$('stage').addEventListener('wheel',e=>{if(HOME.open)return;if(e.ctrlKey||e.metaKey){e.preventDefault();viewZoom(VIEW.z*Math.exp(-e.deltaY*(e.deltaMode?.05:.0025)),e.clientX,e.clientY)}
  else if(VIEW.z>1.001||VIEW.x||VIEW.y){e.preventDefault();VIEW.x-=e.deltaX;VIEW.y-=e.deltaY;viewClamp();applyView()}},{passive:false});
/* pan: hold Space and drag, drag with the middle button, or two-finger scroll while zoomed in */
$('stage').addEventListener('pointerdown',e=>{if(!((VIEW.sp&&e.button===0)||e.button===1))return;e.preventDefault();e.stopPropagation();VIEW.moved=true;VIEW.pan={x:e.clientX,y:e.clientY,vx:VIEW.x,vy:VIEW.y,id:e.pointerId};$('stage').classList.add('panning');try{$('stage').setPointerCapture(e.pointerId)}catch(x){}},true);
$('stage').addEventListener('pointermove',e=>{const p=VIEW.pan;if(!p||e.pointerId!==p.id)return;VIEW.x=p.vx+e.clientX-p.x;VIEW.y=p.vy+e.clientY-p.y;viewClamp();applyView()});
['pointerup','pointercancel'].forEach(ev=>$('stage').addEventListener(ev,e=>{if(VIEW.pan&&e.pointerId===VIEW.pan.id){VIEW.pan=null;$('stage').classList.remove('panning')}}));
$('stage').addEventListener('dblclick',e=>{if(e.shiftKey)viewFit()});

/* ---------- keyboard: history, save, view, cancel ---------- */
const typingIn=t=>!!t&&(t.isContentEditable||t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&!/^(range|color|checkbox|radio|button|file|submit)$/.test(t.type)));
document.addEventListener('keydown',e=>{
  const t=e.target,mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(k==='escape'){if(busy&&rec){EXC.cancel=true;say('Cancelling the export…');return}const m=$('histmenu');if(m&&!m.hidden){histMenuToggle(false);$('histbtn').focus()}return}
  if(HOME.open||!$('cmdk').hidden)return;
  if(e.key===' '&&!typingIn(t)&&!t.closest('button,[role=button],summary'))$('stage').classList.add('pan');
  if(!mod||e.altKey)return;
  if(k==='s'){e.preventDefault();histCommit();autosave(true).then(()=>{if(SAVE.st==='saved')say('Saved in this browser. Use Export to make a file.')});return}
  if(typingIn(t)||busy)return;
  if(k==='z'){e.preventDefault();e.shiftKey?histRedo():histUndo()}
  else if(k==='y'&&!MACK){e.preventDefault();histRedo()}
  else if(e.key==='0'){e.preventDefault();viewFit()}
  else if(e.key==='1'){e.preventDefault();viewActual()}
  else if(e.key==='='||e.key==='+'){e.preventDefault();viewZoom(VIEW.z*VSTEP)}
  else if(e.key==='-'){e.preventDefault();viewZoom(VIEW.z/VSTEP)}},true);
document.addEventListener('keyup',e=>{if(e.key!==' ')return;$('stage').classList.remove('pan');
  if(VIEW.sp){VIEW.sp=false;if(!VIEW.moved&&!HOME.open&&!busy)$('tlplay').click();VIEW.moved=false}});
addEventListener('blur',()=>{VIEW.sp=false;VIEW.moved=false;$('stage').classList.remove('pan')});
$('undo').onclick=histUndo;$('redo').onclick=histRedo;$('histbtn').onclick=()=>histMenuToggle();
document.addEventListener('pointerdown',e=>{const m=$('histmenu');if(m&&!m.hidden&&!e.target.closest('#histmenu,#histbtn'))histMenuToggle(false)},true);

/* ---------- export: cancel ---------- */
var EXC={cancel:false};
$('excancel').onclick=()=>{EXC.cancel=true;say('Cancelling the export…')};

/* ---------- errors in plain words ---------- */
(function(){let last='',at=0;const show=m=>{m=String(m||'').replace(/^Uncaught (\w*Error: )?/,'').slice(0,140);if(!m||/ResizeObserver/.test(m))return;const now=Date.now();if(m===last&&now-at<4000)return;last=m;at=now;
    say('Something went wrong: '+m+' Try again or undo with '+MODK+'+Z.',1)};
  addEventListener('error',e=>{if(e&&e.message)show(e.message)});addEventListener('unhandledrejection',e=>{const r=e&&e.reason;show(r&&r.message||r)})})();

/* ---------- start ---------- */
saveMark('saved');histReset();
Object.assign(window.__lab,{LY,hsnap,hsig,exportRun,HIST,histCommit,histUndo,histRedo,histGo,histReset,VIEW,viewFit,viewZoom,viewActual,SAVE,saveMark});
