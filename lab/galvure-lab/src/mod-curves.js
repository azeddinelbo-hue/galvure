/* ---------- easing curves: presets + hand-drawn cubic Bezier, per keyframe ---------- */
const CURVES={linear:[0,0,1,1],'ease-in':[.42,0,1,1],'ease-out':[0,0,.58,1],'ease-in-out':[.42,0,.58,1],'galvure':[.23,1,.32,1],'strong-in':[.7,0,.84,0],'back-out':[.34,1.56,.64,1],'back-in':[.36,0,.66,-.56]};
const CURVE_NAMES=[['linear','Linear'],['ease-in','Ease in'],['ease-out','Ease out'],['ease-in-out','Ease in-out'],['galvure','GALVURE out'],['strong-in','Strong in'],['back-out','Overshoot'],['back-in','Anticipate'],['hold','Hold']];
function bez(c,u){let lo=0,hi=1,t=u;const X=t=>3*(1-t)*(1-t)*t*c[0]+3*(1-t)*t*t*c[2]+t*t*t,Y=t=>3*(1-t)*(1-t)*t*c[1]+3*(1-t)*t*t*c[3]+t*t*t;for(let i=0;i<26;i++){if(X(t)<u)lo=t;else hi=t;t=(lo+hi)/2}return Y(t)}
function easeFn(e,u){if(e==='hold')return 0;if(!e||e==='smooth')return u*u*(3-2*u);const c=Array.isArray(e)?e:CURVES[e]||CURVES.linear;return bez(c,u)}
const curveOf=e=>Array.isArray(e)?e:CURVES[e]||(e==='smooth'?CURVES['ease-in-out']:CURVES.linear);
const curCurve=()=>TL.sel>=0&&TL.kf[TL.sel]?TL.kf[TL.sel].ease:TL.defEase;
function setCurve(e){if(TL.sel>=0&&TL.kf[TL.sel])TL.kf[TL.sel].ease=e;else TL.defEase=e;renderCurve()}
const CX=x=>20+x*160,CY=y=>150-(y+.5)*65;
function renderCurve(){const svg=$('curvesvg');if(!svg)return;const e=curCurve(),c=e==='hold'?[0,0,1,1]:curveOf(e);
  let g='<rect x="20" y="'+CY(1)+'" width="160" height="65" fill="none" stroke="var(--steel)" stroke-width="1" stroke-dasharray="3 3"/>';
  g+='<path d="M'+CX(0)+' '+CY(0)+' L'+CX(c[0])+' '+CY(c[1])+' M'+CX(1)+' '+CY(1)+' L'+CX(c[2])+' '+CY(c[3])+'" stroke="var(--muted)" stroke-width="1"/>';
  if(e==='hold')g+='<path d="M'+CX(0)+' '+CY(0)+' H'+CX(1)+' V'+CY(1)+'" fill="none" stroke="var(--hl)" stroke-width="2.5"/>';
  else g+='<path d="M'+CX(0)+' '+CY(0)+' C'+CX(c[0])+' '+CY(c[1])+' '+CX(c[2])+' '+CY(c[3])+' '+CX(1)+' '+CY(1)+'" fill="none" stroke="var(--hl)" stroke-width="2.5"/>';
  if(e!=='hold')g+='<circle data-h="0" cx="'+CX(c[0])+'" cy="'+CY(c[1])+'" r="8" fill="var(--fg)" stroke="var(--red)" stroke-width="3" style="cursor:grab"/><circle data-h="1" cx="'+CX(c[2])+'" cy="'+CY(c[3])+'" r="8" fill="var(--fg)" stroke="var(--red)" stroke-width="3" style="cursor:grab"/>';
  svg.innerHTML=g;
  $('curveval').textContent=e==='hold'?'Hold: jumps at the next keyframe.':'cubic-bezier('+c.map(v=>v.toFixed(2)).join(', ')+')';
  $('curvefor').textContent=TL.sel>=0?'Curve leaving the selected keyframe':'Curve for the next keyframes you add';
  document.querySelectorAll('#curvepre .chip').forEach(b=>b.setAttribute('aria-pressed',(typeof e==='string'?e:'')===b.dataset.v))}
const miniCurve=id=>{if(id==='hold')return '<svg viewBox="0 0 40 32"><path d="M4 26H22V6H36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';const c=CURVES[id]||CURVES.linear,X=v=>4+32*v,Y=v=>26-Math.max(-.2,Math.min(1.2,v))*20;return '<svg viewBox="0 0 40 32"><path d="M'+X(0)+' '+Y(0)+'C'+X(c[0])+' '+Y(c[1])+' '+X(c[2])+' '+Y(c[3])+' '+X(1)+' '+Y(1)+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'};
(function(){const pre=$('curvepre');CURVE_NAMES.forEach(([id,l])=>{const b=H('button','chip ct');b.innerHTML=miniCurve(id);b.title=l;b.setAttribute('aria-label',l);b.type='button';b.dataset.v=id;b.onclick=()=>setCurve(id);pre.appendChild(b)});
  const svg=$('curvesvg');let dh=null;const pt=e=>{const r=svg.getBoundingClientRect(),k=200/r.width;return[((e.clientX-r.left)*k-20)/160,(150-(e.clientY-r.top)*k)/65-.5]};
  svg.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-h]');if(!h)return;dh=+h.dataset.h;svg.setPointerCapture(e.pointerId);e.preventDefault()});
  svg.addEventListener('pointermove',e=>{if(dh===null)return;const [x,y]=pt(e),c=[...curveOf(curCurve())];c[dh*2]=Math.max(0,Math.min(1,x));c[dh*2+1]=Math.max(-.5,Math.min(1.5,y));setCurve(c.map(v=>Math.round(v*100)/100))});
  const end=()=>{dh=null};svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
  $('curveall').onclick=()=>{const c=curCurve();TL.kf.forEach(k=>k.ease=Array.isArray(c)?[...c]:c);renderCurve()}})();
/* ---------- animation templates (zoom in / out, grow, shrink, pulse, ease in / out ...) ---------- */
const SLMAP={};(function walk(o){if(o&&typeof o==='object'){if(o.type==='slider'&&o.key)SLMAP[o.key]=o;for(const k in o)if(typeof o[k]==='object')walk(o[k])}})(TOOL.tabs);
function tplIcon(l,cid){const k=l.toLowerCase();if(cid)return miniCurve(cid);const c=k.includes('zoom in')?'zin':k.includes('zoom out')?'zout':k.includes('grow')?'grow':k.includes('shrink')?'shrink':k.includes('pulse')&&!k.includes('glow')?'pulse':k.includes('dissolve')||k.includes('fade')?'diss':k.includes('glitch')?'gl':k.includes('glow')?'glow':'star';
  const sv=p=>'<i class="tp tp-'+c+'"><svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg></i>',G={zin:'<circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4.5 4.5M8.5 6v5M6 8.5h5"/>',zout:'<circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4.5 4.5M6 8.5h5"/>',grow:'<rect x="2" y="12" width="6" height="6"/><rect x="7" y="3" width="11" height="11" opacity=".55"/><path d="M10 10l6-6M11 4h5v5"/>',shrink:'<rect x="2" y="2" width="12" height="12" opacity=".55"/><rect x="11" y="11" width="6" height="6"/><path d="M9 9l-5-5M4 8V4h4"/>',pulse:'<circle cx="10" cy="10" r="2.5" fill="currentColor"/><circle cx="10" cy="10" r="6"/><circle cx="10" cy="10" r="9" opacity=".5"/>'};
  if(G[c])return sv(G[c]);
  return c==='diss'?'<i class="tp tp-diss"><b></b><b></b><b></b></i>':c==='gl'?'<i class="tp tp-gl"><b></b><b></b></i>':'<i class="tp tp-'+c+'"></i>'}
function buildTemplates(){const box=$('tlmot');box.innerHTML='';
  const add=(lab,fn,cid)=>{const b=H('button','chip tpl');b.innerHTML=tplIcon(lab,cid);b.title=lab;b.setAttribute('aria-label',lab);b.type='button';b.onclick=()=>{const c=capture(),D=TL.dur;TL.tin=0;TL.tout=D;TL.kf=fn(c,D);if(!TL.kf.length)return;TL.sel=0;TL.head=0;TL.live=true;TL.playing=true;TL.dirty=true;renderTL();renderCurve();syncExport()};box.appendChild(b)};
  const kf=(t,pose,ease)=>({t,pose,ease:Array.isArray(ease)?[...ease]:ease});
  const two=(k,from,to,ease)=>(c,D)=>[kf(0,{...c,[k]:from(c[k])},ease),kf(D,{...c,[k]:to(c[k])},'linear')];
  const clampK=(k,v)=>{const s=SLMAP[k];return s?Math.max(s.min,Math.min(s.max,v)):v};
  const zk=TOOL.zoomKey,sk=TOOL.scaleKey,mk=zk||sk||POSE[0];
  if(zk){add('Zoom in',two(zk,v=>v,v=>clampK(zk,v*1.7),CURVES.galvure));add('Zoom out',two(zk,v=>clampK(zk,v*1.7),v=>v,CURVES.galvure))}
  if(sk){add('Grow',two(sk,v=>clampK(sk,v*.35),v=>v,CURVES.galvure));add('Shrink',two(sk,v=>v,v=>clampK(sk,v*.35),CURVES['ease-in']))}
  if(mk){add('Pulse',(c,D)=>[kf(0,{...c},'ease-in-out'),kf(D/2,{...c,[mk]:clampK(mk,c[mk]*1.3)},'ease-in-out'),kf(D,{...c},'linear')]);
    for(const [id,l] of [['ease-in','Ease in'],['ease-out','Ease out'],['ease-in-out','Ease in-out'],['back-out','Overshoot']])add(l,two(mk,v=>clampK(mk,v*.5),v=>v,CURVES[id]),id)}
  (TOOL.motions||[]).forEach(([lab,fn])=>add(lab,(c,D)=>fn(c,D,(t,o,ease)=>({t,pose:{...c,...o},ease:ease||TL.defEase}))))}
