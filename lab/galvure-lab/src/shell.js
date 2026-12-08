/* ====================================================================
   GALVURE LAB SHELL (tool-agnostic). Do not edit below the TOOL block
   unless the change belongs in every tool. See tools/galvure-lab/README.md
   ==================================================================== */
const $=id=>document.getElementById(id);
const say=(t,e)=>{const s=$('status');s.textContent=t;s.className=e?'err':''};
const H=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const mix=(a,b,u)=>{const A=hex(a),B=hex(b);return '#'+A.map((v,i)=>Math.round(255*(v+(B[i]-v)*u)).toString(16).padStart(2,'0')).join('')};
const cssGrad=(cols,deg=90)=>'linear-gradient('+deg+'deg,'+cols.join(',')+')';
/* sample a colour list as a smooth ramp: rampAt(stops,0..1) -> [r,g,b] 0..255. Tools use it for gradients. */
function rampAt(stops,u){const n=stops.length;u=Math.max(0,Math.min(1,u))*(n-1);const k=Math.min(n-2,Math.floor(u)),f=u-k,a=hex(stops[k]),b=hex(stops[k+1]);return a.map((v,i)=>255*(v+(b[i]-v)*f))}
const getp=(o,k)=>k.split('.').reduce((a,p)=>a==null?a:a[p],o);
const setp=(o,k,v)=>{const a=k.split('.');const l=a.pop();const t=a.reduce((x,p)=>x==null?undefined:x[p],o);if(t&&typeof t==='object'&&v!==undefined)t[l]=v};
const BRANDC=['#A10700','#740700','#F47F74','#D4FD4F','#C4C8CB','#FFFFFF','#0B0D10'];
const S=JSON.parse(JSON.stringify(TOOL.state));S.bg=S.bg||'ink';S.bgc=S.bgc||'#1E232B';
const DEFAULTS=JSON.parse(JSON.stringify(S));
let LOOP=TOOL.loopSeconds||4;
const POSE=TOOL.pose||[];
let rec=false,paused=false,touched=false,clock=0,drag=null;
const cv=$('view'),cx=cv.getContext('2d');
const regs=[];   // controls: {sync()}
function press(box,pred){[...box.children].forEach(b=>b.setAttribute('aria-pressed',pred(b)))}
const persistKey='galvureLab.'+TOOL.id+'.';
const store={get(k,d){try{return JSON.parse(localStorage.getItem(persistKey+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(persistKey+k,JSON.stringify(v));return true}catch(e){return false}}};
function changed(key){if(TOOL.onChange)TOOL.onChange(key,S);autoKey();if(LY.on)lyAutoName();refresh()}
function refresh(){if(LY.on){LY.ver++;const p=$('panel');if(p&&ELON)p.dataset.lt=LY.proj?'project':S.ltype}regs.forEach(r=>r.sync&&r.sync());syncExport()}

/* ---------- controls (built from the TOOL schema) ---------- */
const GLY={off:'<circle cx="10" cy="10" r="6.5"/><path d="M5.5 14.5l9-9"/>',face:'<circle cx="10" cy="10" r="7"/><circle cx="7.5" cy="8.5" r=".8" fill="currentColor"/><circle cx="12.5" cy="8.5" r=".8" fill="currentColor"/><path d="M7 12.5q3 2.5 6 0"/>',body:'<circle cx="10" cy="5" r="2.3"/><path d="M10 7.5v6M5 9.5h10M7.5 17l2.5-3.5 2.5 3.5"/>',hand:'<path d="M6 11V5.5M9 10V3.5M12 10V4.5M15 11.5V7M6 11l-1.5-1.5a1.4 1.4 0 0 0-2 2L7 17h5.5a3 3 0 0 0 3-3v-2.5"/>',region:'<rect x="3" y="3" width="14" height="14" stroke-dasharray="3 2.5"/>',motion:'<path d="M3 10h6M3 6h4M3 14h4"/><circle cx="14" cy="10" r="3.5"/>',cursor:'<path d="M5 3l11 6.5-5 1.3-2.2 4.7z"/>',mouse:'<path d="M5 3l11 6.5-5 1.3-2.2 4.7z"/>',lens:'<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4"/>',trail:'<circle cx="15" cy="10" r="2.5" fill="currentColor"/><circle cx="9" cy="10" r="1.8"/><circle cx="4" cy="10" r="1"/>',repel:'<circle cx="10" cy="10" r="2" fill="currentColor"/><path d="M10 6V2M10 14v4M6 10H2M14 10h4"/>',attract:'<circle cx="10" cy="10" r="2" fill="currentColor"/><path d="M10 2v4M10 18v-4M2 10h4M18 10h-4"/>',magnif:'<circle cx="9" cy="9" r="5.5"/><path d="M13 13l4 4M9 6.5v5M6.5 9h5"/>',ripple:'<circle cx="10" cy="10" r="2"/><circle cx="10" cy="10" r="5.5"/><circle cx="10" cy="10" r="9" opacity=".5"/>',glitch:'<path d="M3 5h10M7 10h10M3 15h8"/>',reveal:'<path d="M2 10s3.2-5.5 8-5.5 8 5.5 8 5.5-3.2 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.4"/>',self:'<path d="M5 15c0-6 10 0 10-6"/><path d="M12 9h3V6"/>',record:'<circle cx="10" cy="10" r="6"/><circle cx="10" cy="10" r="2.5" fill="currentColor"/>',path:'<path d="M3 15c3-9 5 3 8-4s4-3 6-6"/>',cross:'<path d="M10 2v16M2 10h16"/><circle cx="10" cy="10" r="3"/>',box:'<rect x="3" y="4" width="14" height="12"/>',label:'<path d="M3 4h8l6 6-6 6-8-6z"/>',number:'<path d="M7 3L5.5 17M14 3l-1.5 14M3 7.5h14M2.5 12.5h14"/>',none:'<circle cx="10" cy="10" r="6.5"/><path d="M5.5 14.5l9-9"/>',id:'<path d="M5 6h10M5 10h10M5 14h6"/>',name:'<path d="M5 6h10M5 10h10M5 14h6"/>',code:'<path d="M7 5l-5 5 5 5M13 5l5 5-5 5"/>',words:'<path d="M3 5h14M3 10h14M3 15h9"/>',square:'<rect x="4" y="4" width="12" height="12"/>',circle:'<circle cx="10" cy="10" r="6.5"/>',fit:'<rect x="3" y="5" width="14" height="10"/><rect x="6" y="7" width="8" height="6" opacity=".5"/>',fill:'<rect x="3" y="5" width="14" height="10" fill="currentColor" opacity=".6"/>',mirror:'<path d="M10 2v16M7 6L2 10l5 4zM13 6l5 4-5 4z"/>',invert:'<circle cx="10" cy="10" r="6.5"/><path d="M10 3.5v13a6.5 6.5 0 0 0 0-13z" fill="currentColor"/>',show:'<path d="M2 10s3.2-5.5 8-5.5 8 5.5 8 5.5-3.2 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.4"/>',tone:'<circle cx="10" cy="10" r="6.5"/><path d="M10 3.5v13a6.5 6.5 0 0 0 0-13z" fill="currentColor"/>',size:'<rect x="3" y="11" width="6" height="6"/><rect x="8" y="3" width="9" height="9" opacity=".6"/>',opacity:'<circle cx="8" cy="10" r="5"/><circle cx="12" cy="10" r="5" opacity=".5"/>'};
const GFB=['<circle cx="10" cy="10" r="6"/>','<rect x="4" y="4" width="12" height="12"/>','<path d="M10 3l7 13H3z"/>','<path d="M3 14c3-8 5 4 7-2s4-4 7-6"/>','<path d="M4 16V9M10 16V4M16 16v-5"/>','<circle cx="10" cy="10" r="2.5" fill="currentColor"/><circle cx="10" cy="10" r="7"/>'];
function glyph(lab,i){const k=String(lab||'').toLowerCase();let g=null;for(const n in GLY)if(k.includes(n)){g=GLY[n];break}if(!g)g=GFB[(i||0)%GFB.length];return'<svg viewBox="0 0 20 20" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+g+'</svg>'}
const CTRL={
 tiles(c,host){const box=H('div','tiles');box.style.gridTemplateColumns='repeat('+(c.cols||4)+',1fr)';
  c.items.forEach((it,i)=>{const b=H('button','tile');b.type='button';b.dataset.id=it.id;b.style.setProperty('--i',i);b.setAttribute('aria-label',it.label);
   let th;if(it.draw){th=H('canvas','th');th.width=th.height=120;it.draw(th.getContext('2d'),120,120,S)}else{th=H('span','th');if(it.css)th.style.background=it.css;if(it.svg)th.innerHTML=it.svg}
   b.append(th,H('em','',it.label));b.onclick=()=>{setp(S,c.key,it.id);if(c.onPick)c.onPick(it,S);changed(c.key)};box.appendChild(b)});
  host.appendChild(box);return{sync(){press(box,b=>b.dataset.id===String(getp(S,c.key)));c.items.forEach((it,i)=>{if(it.show)box.children[i].hidden=!it.show(S)});box.hidden=c.show?!c.show(S):false}}},
 slider(c,host){const d=H('div','sr'),id='s_'+c.key,mn=+c.min,mx=+c.max,st=+c.step,dp=c.step<1?Math.max(1,String(c.step).split('.')[1].length):0;
  d.innerHTML='<div class="srh"><label for="'+id+'">'+c.label+(POSE.includes(c.key)?'<i class="kd" title="Animatable: edits are saved to the keyframe at the playhead"></i>':'')+'</label><button type="button" class="rs" hidden title="Reset to default" aria-label="Reset '+c.label+' to default"><svg width="12" height="12" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 9a6 6 0 1 0 2-4.5M3 3v3h3"/></svg></button><input type="text" class="nv" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="'+c.label+', exact value"></div><input type="range" id="'+id+'" min="'+c.min+'" max="'+c.max+'" step="'+c.step+'">';
  const inp=d.querySelector('input[type=range]'),nv=d.querySelector('.nv'),rs=d.querySelector('.rs'),fmt=v=>(+v).toFixed(dp),snap=(v,fine)=>fine?Math.max(mn,Math.min(mx,+v.toFixed(dp+1))):Math.max(mn,Math.min(mx,+(Math.round((v-mn)/st)*st+mn).toFixed(dp+2)));
  const set=v=>{setp(S,c.key,v);inp.value=v;nv.value=fmt(v);changed(c.key)};
  inp.oninput=()=>{setp(S,c.key,+inp.value);nv.value=fmt(inp.value);changed(c.key)};
  inp.ondblclick=()=>{const v=getp(DEFAULTS,c.key);if(v!=null)set(v)};
  rs.onclick=()=>{const v=getp(DEFAULTS,c.key);if(v!=null)set(v)};
  const commit=()=>{const raw=nv.value.trim().replace(',','.'),v=parseFloat(raw);
    if(!isFinite(v)){nv.value=fmt(getp(S,c.key));say('Enter a number between '+mn+' and '+mx+'.',1);return}
    if(v<mn||v>mx)say('That value is out of range. Using '+(v<mn?mn:mx)+' (range '+mn+' to '+mx+').');
    set(snap(v))};
  nv.onchange=commit;nv.onfocus=()=>nv.select();
  nv.onkeydown=e=>{if(e.key==='Enter'){commit();nv.blur();return}if(e.key==='Escape'){nv.value=fmt(getp(S,c.key));nv.blur();e.stopPropagation();return}
    const k={ArrowUp:1,ArrowDown:-1}[e.key];if(!k)return;e.preventDefault();const cur=parseFloat(nv.value.replace(',','.'));set(snap((isFinite(cur)?cur:+getp(S,c.key))+k*st*(e.shiftKey?10:e.altKey?.1:1),e.altKey&&!e.shiftKey))};
  host.appendChild(d);
  return{sync(){const v=getp(S,c.key);inp.value=v;if(document.activeElement!==nv)nv.value=fmt(v);const df=getp(DEFAULTS,c.key);rs.hidden=df==null||Math.abs(+v-+df)<st/2;const kd=d.querySelector('.kd');if(kd)kd.classList.toggle('on',nearKF()>=0);d.hidden=c.show?!c.show(S):false}}},
 chips(c,host){const box=H('div','chips'),ig=c.items.length>2;if(ig)box.classList.add('ig');c.items.forEach((it,ix)=>{const lab=it[0],val=it[1];const b=H('button','chip');if(ig){b.innerHTML=(it[2]||glyph(lab,ix))+'<span>'+lab+'</span>';b.title=lab}else b.textContent=lab;b.type='button';b.dataset.v=val;b.onclick=()=>{setp(S,c.key,val);changed(c.key)};box.appendChild(b)});host.appendChild(box);
  return{sync(){press(box,b=>b.dataset.v===String(getp(S,c.key)));box.hidden=c.show?!c.show(S):false}}},
 toggle(c,host){const box=H('div','chips'),b=H('button','chip tg');b.innerHTML=glyph(c.label,0)+'<span>'+c.label+'</span>';b.type='button';b.onclick=()=>{setp(S,c.key,!getp(S,c.key));changed(c.key)};box.appendChild(b);host.appendChild(box);
  return{sync(){b.setAttribute('aria-pressed',!!getp(S,c.key));box.hidden=c.show?!c.show(S):false}}},
 text(c,host){const i=H('input');i.type='text';i.maxLength=c.max||60;i.setAttribute('aria-label',c.label);i.placeholder=c.label;i.oninput=()=>{setp(S,c.key,i.value);changed(c.key)};
  const w=H('div','fields');w.appendChild(i);host.appendChild(w);return{sync(){if(document.activeElement!==i)i.value=getp(S,c.key)}}},
 color(c,host){const w=H('div'),g=H('div','grp',c.label),row=H('div','chips'),i=H('input');i.type='color';i.setAttribute('aria-label',c.label);
  i.oninput=()=>{setp(S,c.key,i.value);changed(c.key)};row.appendChild(i);const pal=H('div','pal');
  BRANDC.forEach(h=>{const b=H('button');b.type='button';b.style.background=h;b.title=h;b.setAttribute('aria-label','Colour '+h);b.onclick=()=>{setp(S,c.key,h);changed(c.key)};pal.appendChild(b)});
  w.append(g,row,pal);host.appendChild(w);return{sync(){i.value=getp(S,c.key);w.hidden=c.show?!c.show(S):false}}},
 gradient(c,host){const w=H('div'),bar=H('div','gbar'),stops=H('div','stops'),pre=H('div','gpre');w.append(bar,stops,pre);host.appendChild(w);
  const EXTRA=['#ff5bd0','#2fe0ff','#f4ff5a','#5dff8a','#ff9a4a','#6a6cff'];
  (c.presets||GPRE).forEach(([n,cols],i)=>{const b=H('button','tile');b.type='button';b.style.setProperty('--i',i);b.setAttribute('aria-label',n);const sp=H('span','th');sp.style.background=cssGrad(cols);b.append(sp,H('em','',n));b.onclick=()=>{setp(S,c.key,[...cols]);changed(c.key)};pre.appendChild(b)});
  return{sync(){const g=getp(S,c.key);bar.style.background=cssGrad(g);stops.innerHTML='';
   g.forEach((col,i)=>{const s=H('div','stop'),inp=document.createElement('input');inp.type='color';inp.value=col;inp.setAttribute('aria-label','Colour '+(i+1));
    inp.oninput=()=>{g[i]=inp.value;bar.style.background=cssGrad(g);if(TOOL.onChange)TOOL.onChange(c.key,S)};s.appendChild(inp);
    if(g.length>2){const x=H('button','x','×');x.type='button';x.title='Remove colour';x.setAttribute('aria-label','Remove colour '+(i+1));x.onclick=()=>{g.splice(i,1);changed(c.key)};s.appendChild(x)}stops.appendChild(s)});
   const add=H('button','add','+');add.type='button';add.title='Add a colour';add.setAttribute('aria-label','Add a colour');add.disabled=g.length>=(c.max||6);add.onclick=()=>{g.push(EXTRA[g.length%EXTRA.length]);changed(c.key)};stops.appendChild(add);
   const rv=H('button','chip rev','Reverse');rv.type='button';rv.onclick=()=>{g.reverse();changed(c.key)};stops.appendChild(rv);w.hidden=c.show?!c.show(S):false}}},
 background(c,host){const box=H('div','chips');box.setAttribute('role','group');
  [['ink','Ink','#0B0D10;box-shadow:0 0 0 1px #8C97A4'],['red','Red','#A10700'],['white','White','#fff'],['none','Transparent','conic-gradient(#888 25%,#ddd 0 50%,#888 0 75%,#ddd 0) 0 0/10px 10px']].forEach(([id,l,bg])=>{
   const b=H('button','dot');b.type='button';b.dataset.bg=id;b.setAttribute('aria-label',l);b.title=l;b.style.cssText='background:'+bg;b.onclick=()=>{S.bg=id;changed('bg')};box.appendChild(b)});
  const i=H('input');i.type='color';i.setAttribute('aria-label','Custom background');i.oninput=()=>{S.bg='custom';S.bgc=i.value;changed('bg')};box.appendChild(i);host.appendChild(box);
  return{sync(){box.querySelectorAll('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bg===S.bg));i.value=S.bgc;const st=$('stage');st.dataset.bg=S.bg;st.style.setProperty('--bgc',S.bgc)}}},
 html(c,host){const d=H('div');d.innerHTML=c.html||'';host.appendChild(d);const r=c.mount?c.mount(d,S,{changed,say,refresh})||{}:{};return r}
};
const GPRE=[['GALVURE',['#740700','#A10700','#F47F74','#D4FD4F']],['Aurora',['#6a6cff','#2fe0ff','#5dff8a','#f4ff5a']],['Sunset',['#ff4d6d','#ff9a4a','#ffd24a','#ff5bd0']],
  ['Rose gold',['#8a4a45','#f4c2c2','#fff3ea','#d98c8c']],['Ocean',['#0b3d91','#2fe0ff','#effcff','#2fe0ff']],['Candy',['#ff5bd0','#ffd1f0','#9be7ff','#b69bff']]];
const CHEV='<svg width="12" height="12" viewBox="0 0 12 12"><path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
/*@@MODULES@@*/
const SI=d=>'<svg class="shi" width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const SECI=[[/pattern|shape|look/i,SI('<rect x="3" y="3" width="5" height="5"/><rect x="12" y="3" width="5" height="5"/><rect x="3" y="12" width="5" height="5"/><rect x="12" y="12" width="5" height="5"/>')],[/size|angle|cells|detail/i,SI('<path d="M3 6h8M15 6h2M3 14h2M9 14h8"/><circle cx="13" cy="6" r="2"/><circle cx="7" cy="14" r="2"/>')],[/colo|ink|tint|palette|picture/i,SI('<path d="M10 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.500 5-9 5-9z"/>')],[/glow|grain|scan|bloom|light/i,SI('<path d="M10 2.500l1.800 4.700 4.700 1.800-4.700 1.800L10 15.500l-1.800-4.700L3.500 9l4.700-1.800z"/>')],[/glitch|dissolve|rgb|noise/i,SI('<path d="M11 2L5 11h4l-1 7 6-9h-4z"/>')],[/track|box|label|line|dot|hud|detect/i,SI('<circle cx="10" cy="10" r="5.500"/><path d="M10 2v4M10 14v4M2 10h4M14 10h4"/>')],[/cursor|pointer|element|subject|interact/i,SI('<path d="M5 3l11 6.500-5 1.500-2 5z"/>')],[/mask|apply|where|keep/i,SI('<circle cx="10" cy="10" r="6.500" stroke-dasharray="3 2.500"/>')]];
const secIcon=t=>{const m=SECI.find(x=>x[0].test(t));return m?m[1]:SI('<circle cx="10" cy="10" r="2"/>')};
function buildPanel(){
  const tabs=$('tabs'),pages=$('pages');
  const all=ST?[...TOOL.tabs]:[...TOOL.tabs,{id:'save',label:'Export'}];tabs.style.gridTemplateColumns='repeat('+all.length+',1fr)';
  all.forEach((t,i)=>{const b=H('button','',ST&&t.icon?t.icon+'<span>'+t.label+'</span>':t.label);b.type='button';b.setAttribute('role','tab');b.dataset.t=t.id;b.setAttribute('aria-selected',i===0);tabs.appendChild(b)});
  /* v7.4: tab.show(S) and section.show(S) hide what the current state does not use (one tool, several engines) */
  if(all.some(t=>t.show))regs.push({sync(){let n=0,cur=null;TABS().forEach(b=>{const t=all.find(q=>q.id===b.dataset.t),on=!t||!t.show||!!t.show(S);b.hidden=!on;if(on)n++;if(b.getAttribute('aria-selected')==='true')cur=on?b:null});
    tabs.style.gridTemplateColumns='repeat('+n+',1fr)';if(!cur){const f=TABS().find(b=>!b.hidden);if(f)showTab(f.dataset.t)}}});
  TOOL.tabs.forEach((t,i)=>{const p=H('section','page'+(i===0?' on':''));p.dataset.t=t.id;p.setAttribute('role','tabpanel');
    t.sections.forEach(s=>{const sec=H('div','sec');let host=sec;
      if(s.fold){const d=H('details');d.innerHTML='<summary>'+CHEV+s.title+'</summary>';sec.appendChild(d);host=d}
      else sec.appendChild(H('h3','',(ST?secIcon(s.title):'')+s.title+(s.hint&&!ST?' <small>'+s.hint+'</small>':'')));
      s.controls.forEach(c=>{const r=CTRL[c.type](c,host);if(r)regs.push(r)});if(s.show)regs.push({sync(){sec.hidden=!s.show(S)}});p.appendChild(sec)});
    pages.appendChild(p)});
  const first=pages.firstElementChild;if(ST){$('exbody').appendChild($('exportpage'));$('exportpage').classList.add('page','on');$('exportpage').dataset.t='save';$('exdock').appendChild(document.querySelector('.dock'))}else{first.appendChild($('mysec'));pages.appendChild($('exportpage'));$('exportpage').classList.add('page');$('exportpage').dataset.t='save'}
}
const TABS=()=>[...document.querySelectorAll('#tabs button')];
function showTab(t){TABS().forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));document.querySelectorAll('.page').forEach(p=>p.classList.toggle('on',p.dataset.t===t));$('pages').scrollTop=0}

/* ---------- render ---------- */
const PV={m:'auto',q:1,opts:['auto',1,.5,.25,.125]};
function pvQ(){if(PV.m!=='auto')return PV.m;const n=LY.on?LY.list.length:1,sec=TL.dur||4,load=n*Math.max(1,sec/10);if(TOOL.id==='galvure-lab-app')return load>8?.25:.5;return load>12?.25:load>6?.5:1}
function resize(){const zb=VIEW?Math.max(1,Math.min(VIEW.z,2)):1,r={width:cv.offsetWidth*zb,height:cv.offsetHeight*zb};let d=Math.min(devicePixelRatio||1,2)*(PV.q=pvQ());if(TOOL.id==='galvure-lab-app'&&PV.m==='auto'){const cap=(drag||mdrag||TL.playing)?360:540;d=Math.min(d,cap/Math.max(1,r.width,r.height))}const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(!rec&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h}}
const lyc=document.createElement('canvas');
function drawTo(c,W,Hh,t){c.width!==W&&(c.width=W);c.height!==Hh&&(c.height=Hh);const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,Hh);
  if(!LY.on||LY.solo){TOOL.render(c,W,Hh,S,t);return}
  const ls=lyStates(t);if(!ls.length&&!ELON)return;
  if(ELON){lyComposeS(c,x,W,Hh,t,ls);return}
  if(ls.length===1&&ls[0].L.op>=1&&ls[0].L.bl==='source-over'){TOOL.render(c,W,Hh,ls[0].st,t);return}
  lyc.width!==W&&(lyc.width=W);lyc.height!==Hh&&(lyc.height=Hh);const lx=lyc.getContext('2d');
  for(const {L,st} of ls){lx.setTransform(1,0,0,1,0,0);lx.globalAlpha=1;lx.globalCompositeOperation='source-over';lx.clearRect(0,0,W,Hh);TOOL.render(lyc,W,Hh,st,t);
    x.globalAlpha=L.op;x.globalCompositeOperation=L.bl;x.drawImage(lyc,0,0)}
  x.globalAlpha=1;x.globalCompositeOperation='source-over'}
async function drawToA(c,W,Hh,t){if(!ELON||LY.solo){drawTo(c,W,Hh,t);return}c.width!==W&&(c.width=W);c.height!==Hh&&(c.height=Hh);const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,Hh);await lyComposeA(c,x,W,Hh,t,lyStates(t))}
function frame(now){
  const cpu=TOOL.id==='galvure-lab-app',economy=cpu&&PV.m==='auto';
  if(cpu&&(document.hidden||document.body.classList.contains('inhome'))){frame.l=now;frame.paintKey='';requestAnimationFrame(frame);return}
  if(!rec){
    const elapsed=now-(frame.l||now),minInterval=economy?1000/15:cpu?1000/30:0;
    if(frame.l&&elapsed<minInterval){requestAnimationFrame(frame);return}
    resize();const dt=Math.min(.25,elapsed/1000);frame.l=now;let t;
    if(hasKF()){if(TL.playing){TL.head+=dt;if(TL.head>TL.tout||TL.head<TL.tin)TL.head=TL.tin;moveHead();TL.dirty=true}
      if(TL.dirty){TL.dirty=false;TL.pending=false;if(TL.kf.length)applyPose(evalKF(TL.head));refresh();tlStatus()}t=TL.head}
    else if(TL.live){if(TL.playing){TL.head+=dt;if(TL.head>TL.tout||TL.head<TL.tin)TL.head=TL.tin;moveHead()}t=(TL.head-TL.tin)/Math.max(.1,TL.tout-TL.tin)*LOOP}
    else{if(!paused&&!drag)clock+=dt;t=clock%LOOP}
    if(TOOL.tick)TOOL.tick(dt,S,drag);
    if(cpu){
      const selected=LY.list[LY.sel],states=LY.list.map((L,i)=>i===LY.sel?S:L.s);
      const moving=TL.playing||(!paused&&!TL.live&&!hasKF())||LY.list.some(L=>L.vis&&L.media&&['video','cam','anim'].includes(L.media.kind));
      const unknown=LY.list.some((L,i)=>L.vis&&states[i]?.ltype==='effect'&&!['fx2','fx3'].includes(states[i]?.fx));
      const key=[LY.ver,cv.width,cv.height,t,LY.sel,LY.proj,LY.solo,paused,LY.list.map(L=>[L.id,L.vis,L.op,L.bl,L.a,L.b,L.media?.name].join(':')).join('|')].join(';');
      // Legacy engines may update internal media/detection state without calling refresh.
      // Poll those conservatively; pure treatments and static elements render only on changes.
      if(moving||key!==frame.paintKey||drag||mdrag||frame.maskShown!==maskTabOn()||(unknown&&now-(frame.painted||0)>750)){
        drawTo(cv,cv.width,cv.height,t);maskOverlay();frame.maskShown=maskTabOn();frame.paintKey=key;frame.painted=now;
      }
    }else{drawTo(cv,cv.width,cv.height,t);maskOverlay()}}
  requestAnimationFrame(frame)}
let mdrag=null;
cv.addEventListener('pointerdown',e=>{if(TOOL.id==='galvure-lab-app'&&LY.list[LY.sel]?.locked)return;if(maskTabOn()&&S[API.mask].type!=='none'){stopPlay();cv.setPointerCapture(e.pointerId);mdrag=maskPoint(e);if(S[API.mask].type==='paint')maskPaintAt(mdrag);return}if(!TOOL.drag&&!elSel())return;stopPlay();cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};if(!touched){touched=true;$('hint').classList.add('gone')}});
cv.addEventListener('pointermove',e=>{if(mdrag){const p=maskPoint(e),M=S[API.mask];if(M.type==='paint')maskPaintAt(p);else if(['rect','ellipse','linear','radial'].includes(M.type)){M.x=Math.max(0,Math.min(1,M.x+p[0]-mdrag[0]));M.y=Math.max(0,Math.min(1,M.y+p[1]-mdrag[1]))}mdrag=p;autoKey();refresh();return}if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(elSel()){const r=cv.getBoundingClientRect();S.elx+=dx/r.width;S.ely+=dy/r.height}else TOOL.drag(dx,dy,S);autoKey();refresh()});
const endDrag=()=>{if(mdrag&&S[API.mask].type==='paint'){const u=MASKRT.paint.toDataURL();S[API.mask].paint=u;MASKRT.paintSrc=u}mdrag=null;drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
cv.addEventListener('keydown',e=>{if(TOOL.id==='galvure-lab-app'&&LY.list[LY.sel]?.locked)return;const k={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(k&&TOOL.drag){TOOL.drag(k[0],k[1],S);autoKey();refresh();e.preventDefault()}});
$('pause').onclick=e=>{paused=!paused;e.currentTarget.setAttribute('aria-pressed',paused)};
$('reset').onclick=()=>{if(TOOL.id==='galvure-lab-app'&&LY.list[LY.sel]?.locked&&!LY.proj)return;if(elSel()){Object.assign(S,{elx:.5,ely:.5,els:1,elr:0});autoKey();refresh();return}if(TOOL.resetKeys)TOOL.resetKeys.forEach(k=>{S[k]=JSON.parse(JSON.stringify(DEFAULTS[k]))});else{const keep={bg:S.bg,bgc:S.bgc};Object.assign(S,JSON.parse(JSON.stringify(DEFAULTS)),keep)}if(TOOL.reset)TOOL.reset(S);if(TOOL.onChange)TOOL.onChange(null,S);refresh()};

/* ---------- video timeline (keyframes on TOOL.pose keys) ---------- */
const TL={dur:LOOP,tin:0,tout:LOOP,head:0,kf:[],sel:-1,live:false,playing:false,fps:30,q:'high',gifloop:true,defEase:'ease-in-out',auto:true,pending:false,dirty:false};
const capture=()=>{const p={};POSE.forEach(k=>p[k]=getp(S,k));return p};
const applyPose=p=>{if(!p)return;for(const k of POSE)if(Number.isFinite(p[k]))setp(S,k,p[k])};
function evalKF(t){return evalKFof(TL.kf,t)}
function evalKFof(k,t){if(!k.length)return null;if(t<=k[0].t)return k[0].pose;if(t>=k[k.length-1].t)return k[k.length-1].pose;
  let i=0;while(k[i+1].t<t)i++;const a=k[i],b=k[i+1];let u=(t-a.t)/(b.t-a.t);u=easeFn(a.ease,u);
  const p={};for(const q of POSE){const av=a.pose[q],bv=b.pose[q];if(Number.isFinite(av)&&Number.isFinite(bv))p[q]=av+(bv-av)*u;else if(Number.isFinite(av))p[q]=av;else if(Number.isFinite(bv))p[q]=bv}return p}
const clampT=t=>Math.max(0,Math.min(TL.dur,Math.round(t*20)/20));
function sortKF(){const cur=TL.kf[TL.sel];TL.kf.sort((a,b)=>a.t-b.t);TL.sel=cur?TL.kf.indexOf(cur):-1}
function moveHead(){const hd=$('hd');if(hd){hd.style.left=(TL.head/TL.dur*100)+'%';hd.dataset.t=TL.head.toFixed(2)+' s'}const ly=$('layers');if(ly)ly.style.setProperty('--p',TL.head/TL.dur)}
function renderTL(){const tr=$('track');if(!tr)return;tr.innerHTML='';const pc=t=>(t/TL.dur*100)+'%';
  {const tp=$('tlpanel');if(tp){tp.style.setProperty('--tin',TL.tin/TL.dur);tp.style.setProperty('--tout',TL.tout/TL.dur)}}
  const r=H('div','rng');r.style.left=pc(TL.tin);r.style.width=((TL.tout-TL.tin)/TL.dur*100)+'%';tr.appendChild(r);
  for(const [kd,t] of [['in',TL.tin],['out',TL.tout]]){const h=H('div','h');h.dataset.k=kd;h.style.left=pc(t);h.title=kd==='in'?'In point':'Out point';tr.appendChild(h)}
  if(!ELON)TL.kf.forEach((k,i)=>{const b=H('button','k');b.type='button';b.dataset.k='kf';b.dataset.i=i;b.style.left=pc(k.t);b.setAttribute('aria-pressed',i===TL.sel);b.setAttribute('aria-label','Keyframe at '+k.t.toFixed(1)+' s');tr.appendChild(b)});
  const hd=H('div','hd');hd.id='hd';hd.style.left=pc(TL.head);tr.appendChild(hd);
  const tk=$('ticks');tk.innerHTML='';const stp=TL.dur>30?10:TL.dur>12?5:TL.dur>6?2:1;for(let t=0;t<=TL.dur+1e-6;t+=stp){const s=H('span','',t+'s');s.style.left=pc(t);tk.appendChild(s)}
  $('tldur').value=TL.dur;$('tlin').value=TL.tin.toFixed(1);$('tlout').value=TL.tout.toFixed(1);$('tlfps').value=TL.fps;$('tlq').value=TL.q;$('tlloop').value=TL.gifloop?'1':'0';
  renderCurve();
  $('tlplay').innerHTML=TL.playing?'<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>':'<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2l10 6-10 6z"/></svg>';
  $('tlplay').setAttribute('aria-pressed',TL.playing);$('tldel').disabled=TL.sel<0;tlStatus();moveHead();if(LY.on){lyLabel();lyKeys()}
  if(!TL.kf.length&&!ELON){const lab=POSE.map(k=>SLMAP[k]?SLMAP[k].label:k).slice(0,6).join(', ');const h=H('div','trackhint','Change a setting, then press + to place the first keyframe'+(lab?'<span class="hx">. Animatable: '+lab+'</span>':''));tr.appendChild(h)}}
const nearKF=()=>TL.kf.findIndex(k=>Math.abs(k.t-TL.head)<.06);
function tlStatus(){const tt=$('tltime');if(tt)tt.textContent=TL.head.toFixed(2)+' / '+TL.dur+' s';const a=$('tlauto');if(a)a.setAttribute('aria-pressed',TL.auto);
  $('tlupd').classList.toggle('hot',TL.pending);$('tlupd').disabled=!TL.kf.length;regs.forEach(r=>r.kdsync&&r.kdsync());document.querySelectorAll('#panel .kd').forEach(k=>k.classList.toggle('on',nearKF()>=0))}
function stopPlay(){if(TL.playing){TL.playing=false;renderTL()}}
function autoKey(){if(!TL.kf.length||rec||!POSE.length)return false;
  const cur=capture(),base=evalKF(TL.head),ch={};let any=false;
  for(const k of POSE){if(typeof cur[k]==='number'?Math.abs(cur[k]-base[k])>1e-4:cur[k]!==base[k]){ch[k]=cur[k];any=true}}
  if(!any)return false;
  if(TL.playing){TL.playing=false;renderTL()}
  if(!TL.auto){TL.pending=true;tlStatus();return true}
  const near=nearKF();
  if(near>=0){Object.assign(TL.kf[near].pose,ch);if(TL.sel!==near){TL.sel=near;renderTL()}}
  else{TL.kf.push({t:TL.head,pose:{...base,...ch},ease:Array.isArray(TL.defEase)?[...TL.defEase]:TL.defEase});sortKF();TL.sel=nearKF();renderTL()}
  TL.pending=false;tlStatus();return true}
let td=null;const trk=$('track');
const tAt=e=>{const r=trk.getBoundingClientRect();return clampT((e.clientX-r.left)/r.width*TL.dur)};
trk.addEventListener('pointerdown',e=>{const k=e.target.closest('[data-k]');td={kind:k?k.dataset.k:'head',i:k?+k.dataset.i:-1};trk.setPointerCapture(e.pointerId);TL.playing=false;
  if(td.kind==='kf'){TL.sel=td.i;TL.head=TL.kf[td.i].t;TL.live=true}else if(td.kind==='head'){TL.live=true;TL.head=tAt(e);TL.sel=nearKF()}TL.dirty=true;renderTL()});
trk.addEventListener('pointermove',e=>{if(!td)return;const t=tAt(e);
  if(td.kind==='head')TL.head=t;else if(td.kind==='in')TL.tin=Math.min(t,TL.tout-.2);else if(td.kind==='out')TL.tout=Math.max(t,TL.tin+.2);else if(td.kind==='kf'){TL.kf[td.i].t=t;TL.head=t}
  TL.dirty=true;renderTL();syncExport()});
const tdEnd=()=>{if(td&&td.kind==='kf')sortKF();td=null;renderTL()};trk.addEventListener('pointerup',tdEnd);trk.addEventListener('pointercancel',tdEnd);
function addKF(){const t=TL.head,ex=TL.kf.findIndex(k=>Math.abs(k.t-t)<.05);const k={t,pose:capture(),ease:Array.isArray(TL.defEase)?[...TL.defEase]:TL.defEase};
  if(ex>=0){TL.kf[ex].pose=k.pose;TL.sel=ex}else{TL.kf.push(k);TL.sel=TL.kf.length-1;sortKF()}TL.live=true;renderTL()}
$('tladd').onclick=addKF;
$('tlupd').onclick=()=>{const n=nearKF();if(n>=0){TL.kf[n].pose=capture();TL.sel=n;TL.pending=false;renderTL()}else addKF()};
$('tldel').onclick=()=>{if(TL.sel>=0){TL.kf.splice(TL.sel,1);TL.sel=-1;TL.dirty=true;renderTL()}};
$('tlauto').onclick=()=>{TL.auto=!TL.auto;if(TL.auto&&TL.pending)autoKey();renderTL()};
const tlOpen=o=>{$('tlpanel').dataset.open=o?'1':'0';$('tlmore').setAttribute('aria-expanded',o)};
$('tlmore').onclick=()=>tlOpen($('tlpanel').dataset.open!=='1');$('tlclose').onclick=()=>tlOpen(false);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('tlpanel').dataset.open==='1')tlOpen(false)});
$('tlplay').onclick=()=>{TL.playing=!TL.playing;if(TL.playing){TL.live=true;TL.dirty=true;if(TL.head<TL.tin||TL.head>=TL.tout)TL.head=TL.tin}renderTL()};
$('tldur').onchange=e=>{const old=TL.dur;TL.dur=Math.max(1,Math.min(60,+e.target.value||4));if(TL.tout>=old||TL.tout>TL.dur)TL.tout=TL.dur;TL.tin=Math.min(TL.tin,TL.tout-.2);TL.head=Math.min(TL.head,TL.dur);TL.kf.forEach(k=>k.t=Math.min(k.t,TL.dur));renderTL();syncExport()};
$('tlin').onchange=e=>{TL.tin=Math.max(0,Math.min(+e.target.value||0,TL.tout-.2));renderTL();syncExport()};
$('tlout').onchange=e=>{TL.tout=Math.min(TL.dur,Math.max(+e.target.value||TL.dur,TL.tin+.2));renderTL();syncExport()};
$('tlfps').onchange=e=>{TL.fps=+e.target.value};$('tlq').onchange=e=>{TL.q=e.target.value};$('tlloop').onchange=e=>{TL.gifloop=e.target.value==='1'};
$('tlclear').onclick=()=>{TL.kf=[];TL.sel=-1;TL.live=false;TL.playing=false;TL.pending=false;renderTL();syncExport()};

/* ---------- studio layout (opt-in: TOOL.studio) and layers (opt-in: TOOL.layers) ---------- */
const ST=TOOL.studio||null,LYO=TOOL.layers||null;
const LY={on:!!(ST&&LYO),list:[],sel:0,uid:0,solo:false};
const clone=o=>JSON.parse(JSON.stringify(o));
const SHAREDK=new Set(['bg','bgc'].concat(LYO&&LYO.shared||[]));
const pickL=()=>{const o={};for(const k of Object.keys(S))if(!SHAREDK.has(k)&&k[0]!=='_')o[k]=S[k];return o};
const hasKF=()=>TL.kf.length>0||(LY.on&&LY.list.some((L,i)=>{
  const state=i===LY.sel?S:L.s;
  return (i!==LY.sel&&L.kf.length>0)||Object.keys(state?.gvTracks||{}).length>0;
}));
function mkLayer(s,kf,name){const n=++LY.uid;return{id:n,name:name||'Layer '+n,auto:true,vis:true,locked:false,group:null,op:1,bl:'source-over',a:0,b:null,s,kf:kf||[]}}
if(LY.on)LY.list=[mkLayer(null,TL.kf)];
/* the layers to draw at time t, bottom first: {L, st} where st is the state the tool renders with */
function lyStates(t){const out=[];let first=true;
  LY.list.forEach((L,i)=>{if(!L.vis)return;if(t<L.a-1e-6||(L.b!=null&&t>L.b+1e-6))return;let st;
    if(i===LY.sel)st=Object.assign({},S);
    else{st=Object.assign({},S,L.s);if(L.kf.length){st=clone(st);const p=evalKFof(L.kf,t);if(p)for(const k of POSE)if(Number.isFinite(p[k]))setp(st,k,p[k])}}
    if(st.gvTracks&&Object.keys(st.gvTracks).length){
      st=clone(st);
      for(const [property,keys] of Object.entries(st.gvTracks)){
        if(!POSE.includes(property)||!Array.isArray(keys)||!keys.length)continue;
        const next=keys.findIndex(key=>key.t>t);
        const left=next<0?keys.at(-1):keys[Math.max(0,next-1)],right=next<0?left:keys[next];
        if(!Number.isFinite(left.v)||!Number.isFinite(right.v))continue;
        const fraction=left===right||t<=left.t?0:(t-left.t)/(right.t-left.t);
        const blend=left.ease==='hold'?0:easeFn(left.ease||'linear',fraction);
        setp(st,property,left.v+(right.v-left.v)*blend);
      }
    }
    st._ly=i;st._top=ELON?false:!first;first=false;out.push({L,st})});
  return out}
const lySave=L=>{L.s=pickL();L.kf=TL.kf};
function mergeLabState(base,saved){const out=clone(base);for(const [k,v] of Object.entries(saved||{})){if(v===undefined||v===null&&out[k]!=null)continue;if(v&&typeof v==='object'&&!Array.isArray(v)&&out[k]&&typeof out[k]==='object'&&!Array.isArray(out[k]))out[k]=mergeLabState(out[k],v);else out[k]=clone(v)}return out}
function lyLoad(L){if(TOOL.id==='galvure-lab-app'){const base={};for(const k of Object.keys(DEFAULTS))if(!SHAREDK.has(k)&&k[0]!=='_')base[k]=DEFAULTS[k];Object.assign(S,mergeLabState(base,L.s||{}))}else Object.assign(S,L.s);TL.kf=Array.isArray(L.kf)?L.kf:[];L.s=null;L.kf=[];TL.sel=-1;TL.pending=false;TL.dirty=true}
function lyAfter(){if(TOOL.onChange)TOOL.onChange(null,S);LY.proj=false;renderLayers();renderTL();refresh();if(typeof libAuto==='function')libAuto()}
function lySelect(i){if(!LY.list[i]||(i===LY.sel&&!LY.proj))return;stopPlay();LY.proj=false;if(i!==LY.sel){lySave(LY.list[LY.sel]);LY.sel=i;lyLoad(LY.list[i])}lyAfter()}
function lyAdd(patch){if(!LY.on)return;LY.ver++;stopPlay();lySave(LY.list[LY.sel]);const base=clone(DEFAULTS),s={};
  for(const k of Object.keys(base))if(!SHAREDK.has(k)&&k[0]!=='_')s[k]=base[k];if(LYO.fresh)LYO.fresh(s);s.ltype='effect';
  const L=mkLayer(s,[]);LY.list.splice(LY.sel+1,0,L);LY.sel++;lyLoad(L);if(patch)patch(S);lyAutoName(true);lyAfter()}
function lyDup(){if(!LY.on)return;const cur=LY.list[LY.sel];if(TOOL.id==='galvure-lab-app'&&(cur.locked||cur.media&&cur.media.kind!=='image')){say(cur.locked?'Unlock the layer first.':'Duplicate live media by importing it again.',1);return}stopPlay();lySave(cur);const L=mkLayer(clone(cur.s),clone(cur.kf),cur.name+' copy');
  Object.assign(L,{vis:cur.vis,op:cur.op,bl:cur.bl,a:cur.a,b:cur.b,auto:false,media:cur.media||null,locked:false,group:cur.group||null});LY.list.splice(LY.sel+1,0,L);LY.sel++;lyLoad(L);lyAfter()}
function lyDel(){if(!LY.on||LY.list.length<2)return;if(TOOL.id==='galvure-lab-app'&&LY.list[LY.sel].locked){say('Unlock the layer first.',1);return}stopPlay();const i=LY.sel;const dd=LY.list[i];histDrop(dd.media);LY.ver++;LY.list.splice(i,1);LY.sel=Math.min(i,LY.list.length-1);lyLoad(LY.list[LY.sel]);lyAfter()}
function lyMove(d){const i=LY.sel,j=i+d;if(!LY.on||j<0||j>=LY.list.length)return;if(TOOL.id==='galvure-lab-app'&&LY.list[i].locked){say('Unlock the layer first.',1);return}const t=LY.list[i];LY.list[i]=LY.list[j];LY.list[j]=t;LY.sel=j;renderLayers();TL.dirty=true}
function lyAutoName(force){const L=LY.list[LY.sel];if(!L||!LYO.name||!(L.auto||force)||(ELON&&S.ltype!=='effect'))return;const n=LYO.name(S);if(n&&n!==L.name){L.name=n;L.auto=true;lyRefreshNames()}}
function lyRefreshNames(){const L=LY.list[LY.sel];const sp=$('layers').querySelector('.lyrow[aria-selected=true] span:not(.lyeye)');if(sp)sp.textContent=L.name;if(document.activeElement!==$('lyname'))$('lyname').value=L.name;lyLabel()}
function lyLabel(){$('trklab').textContent=''}
function lyKeys(){const box=$('layers');if(!box)return;box.querySelectorAll('.lyk').forEach(x=>x.remove());
  box.querySelectorAll('.lyrow').forEach(row=>{const i=+row.dataset.i;if(i<0)return;const L=LY.list[i],kf=i===LY.sel?TL.kf:L.kf,lb=row.querySelector('.lyb');kf.forEach((k,ki)=>{const d=H('button','lyk');d.type='button';d.dataset.k=ki;d.style.left=(k.t/TL.dur*100)+'%';d.setAttribute('aria-label','Keyframe at '+k.t.toFixed(1)+' s');if(i===LY.sel&&!LY.proj&&TL.sel===ki)d.setAttribute('aria-pressed','true');lb.appendChild(d)})})}
const EYE='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1 8s2.6-4.5 7-4.5S15 8 15 8s-2.6 4.5-7 4.5S1 8 1 8z"/><circle cx="8" cy="8" r="2"/></svg>';
const LYB=(a,t,svg)=>'<button class="ib" type="button" data-a="'+a+'" title="'+t+'" aria-label="'+t+'">'+svg+'</button>';
function renderLayers(){if(!LY.on)return;const box=$('layers');box.innerHTML='';const n=LY.list.length,sel=LY.sel;
  const hd=H('div','lyhd');hd.innerHTML='<div class="lyl"><em>Layers</em>'+
    (ELON?LYB('addel','Add a picture, video, text or shape','<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2.5" y="4" width="11" height="10"/><path d="M2.5 11l3-3 3 3 2-2 3 3M16 3v6M13 6h6"/></svg>')+LYB('addfx','Add an effect layer','<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 3l1.5 4 4 1.5-4 1.5L9 14 7.5 10 3.5 8.5l4-1.5zM16 12v5M13.5 14.5h5"/></svg>'):'')+(ELON?'':LYB('add','Add a layer','<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 2v10M2 7h10"/></svg>'))+
    LYB('dup','Duplicate the layer','<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4.5" y="4.5" width="7.5" height="7.5"/><path d="M9.5 4.5V2h-7.5v7.5h2.5"/></svg>')+
    LYB('up','Move the layer up','<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 8.5L7 4.5l4 4"/></svg>')+
    LYB('down','Move the layer down','<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 5.5l4 4 4-4"/></svg>')+
    LYB('del','Delete the layer','<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 3.5h10M5 3.5V2h4v1.5M3.5 3.5l.7 8.5h5.6l.7-8.5"/></svg>')+'</div><div></div>';
  hd.querySelector('[data-a=del]').disabled=n<2;hd.querySelector('[data-a=up]').disabled=sel>=n-1;hd.querySelector('[data-a=down]').disabled=sel<=0;box.appendChild(hd);
  for(let i=n-1;i>=0;i--){const L=LY.list[i],row=H('div','lyrow');row.dataset.i=i;row.dataset.vis=L.vis?1:0;row.dataset.t=lyTypeOf(L,i);row.setAttribute('role','option');row.setAttribute('aria-selected',i===sel&&!LY.proj);
    row.innerHTML='<div class="lyl"><button class="lyeye" type="button" aria-pressed="'+L.vis+'" aria-label="Show or hide '+L.name.replace(/[<"&]/g,'')+'" title="Show / hide">'+EYE+'</button><svg class="lyi" width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7">'+lyIconOf(L,i)+'</svg><span></span></div><div class="lyb"><div class="lyclip"></div></div>';
    row.querySelector('span').textContent=L.name;if(TOOL.id==='galvure-lab-app'){row.dataset.locked=L.locked?'1':'0';if(L.group)row.dataset.group=L.group;const lock=H('button','suite-layer-lock');lock.type='button';lock.dataset.lock='1';lock.title=L.locked?'Unlock layer':'Lock layer';lock.setAttribute('aria-label',lock.title);lock.setAttribute('aria-pressed',String(!!L.locked));lock.innerHTML='<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="9" width="10" height="8" rx="1"/>'+ (L.locked?'<path d="M7 9V6a3 3 0 0 1 6 0v3"/>':'<path d="M7 9V6a3 3 0 0 1 6 0"/>')+'</svg>';row.querySelector('.lyl').append(lock)}const cl=row.querySelector('.lyclip'),b=L.b==null?TL.dur:L.b;cl.style.left=(L.a/TL.dur*100)+'%';cl.style.width=((b-L.a)/TL.dur*100)+'%';box.appendChild(row)}
  if(HOMEON){const pr=H('div','lyrow lyproj');pr.dataset.i=-1;pr.setAttribute('role','option');pr.setAttribute('aria-selected',!!LY.proj);pr.innerHTML='<div class="lyl"><span class="lyeye"></span><svg class="lyi" width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="14" height="10"/></svg><span>Project</span></div><div class="lyb"></div>';box.appendChild(pr)}
  const ph=H('div','lyph');box.appendChild(ph);box.style.setProperty('--p',TL.head/TL.dur);lyLabel();
  const L=LY.list[sel];if(document.activeElement!==$('lyname'))$('lyname').value=L.name;$('lyop').value=L.op;$('lyopv').textContent=Math.round(L.op*100)+'%';$('lybl').value=L.bl}
function lyPack(){return{sel:LY.sel,list:LY.list.map((L,i)=>({id:L.id,name:L.name,auto:L.auto,vis:L.vis,locked:!!L.locked,group:L.group||null,op:L.op,bl:L.bl,a:L.a,b:L.b,s:clone(i===LY.sel?pickL():L.s),kf:clone(i===LY.sel?TL.kf:L.kf),m:ELON?elMediaDesc(L):null}))}}
async function lyUnpack(o){if(!o||!Array.isArray(o.list)||!o.list.length)return;const out=[],usedIds=new Set();let lost=0;
  for(const layer of o.list)if(Number.isSafeInteger(layer?.id)&&layer.id>0&&layer.id<2147483647)LY.uid=Math.max(LY.uid,layer.id);
  for(const x of o.list){const el=ELON&&x.s&&x.s.ltype==='element'&&x.s.elk==='media';let media=null;if(el){media=await elMediaFrom(x.m).catch(()=>null);if(!media){lost++;continue}}
    const defaults=TOOL.id==='galvure-lab-app'?Object.fromEntries(Object.entries(DEFAULTS).filter(([k])=>!SHAREDK.has(k)&&k[0]!=='_')):null;const L=mkLayer(defaults?mergeLabState(defaults,x.s):x.s,Array.isArray(x.kf)?x.kf:[],x.name);Object.assign(L,{auto:!!x.auto,vis:x.vis!==false,locked:!!x.locked,group:typeof x.group==='string'?x.group:null,op:x.op==null?1:x.op,bl:x.bl||'source-over',a:x.a||0,b:x.b==null?null:x.b,media});if(Number.isSafeInteger(x.id)&&x.id>0&&x.id<2147483647&&!usedIds.has(x.id))L.id=x.id;usedIds.add(L.id);out.push(L)}
  if(!out.length)return;LY.list=out;LY.sel=Math.min(o.sel||0,out.length-1);lyLoad(LY.list[LY.sel]);lyAfter();if(lost)say(lost+' video or webcam layer'+(lost>1?'s were':' was')+' not restored: a saved look keeps pictures, text and shapes only.',1)}
if(LY.on){
  const lyEl=$('layers');let cd=null;
  lyEl.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;({add:()=>lyAdd(null),addfx:()=>lyAdd(null),addel:()=>{$('impop').hidden=false;$('imp').setAttribute('aria-expanded','true')},dup:lyDup,del:lyDel,up:()=>lyMove(1),down:()=>lyMove(-1)})[b.dataset.a]()});
  lyEl.addEventListener('pointerdown',e=>{const row=e.target.closest('.lyrow');if(!row)return;const i=+row.dataset.i,L=LY.list[i];
    if(i<0){lyProject();return}
    const kfe=e.target.closest('.lyk');if(kfe){if(TOOL.id==='galvure-lab-app'&&L.locked)return;const ki=+kfe.dataset.k;if(i!==LY.sel||LY.proj)lySelect(i);TL.sel=ki;TL.head=TL.kf[ki].t;TL.live=true;TL.dirty=true;cd={kind:'kf',idx:ki,w:row.querySelector('.lyb').getBoundingClientRect().width};lyEl.setPointerCapture(e.pointerId);renderTL();return}
    if(e.target.closest('.lyeye')){L.vis=!L.vis;TL.dirty=true;renderLayers();return}if(e.target.closest('.suite-layer-lock'))return;if(TOOL.id==='galvure-lab-app'&&L.locked){if(i!==LY.sel||LY.proj)lySelect(i);return}
    const clip=e.target.closest('.lyclip'),r=row.querySelector('.lyb').getBoundingClientRect();let mode=null;
    if(clip){const cr=clip.getBoundingClientRect(),x=e.clientX-cr.left;mode=x<8?'a':x>cr.width-8?'b':'m'}
    if(i!==LY.sel)lySelect(i);
    if(mode){cd={i,mode,x0:e.clientX,a:L.a,b:L.b==null?TL.dur:L.b,w:r.width};lyEl.setPointerCapture(e.pointerId)}});
  lyEl.addEventListener('pointermove',e=>{if(!cd)return;if(cd.kind==='kf'){const rb=lyEl.querySelector('.lyrow[aria-selected=true] .lyb');if(!rb)return;const r=rb.getBoundingClientRect(),t=clampT((e.clientX-r.left)/r.width*TL.dur);TL.kf[cd.idx].t=t;TL.head=t;TL.dirty=true;lyKeys();moveHead();return}const L=LY.list[cd.i],dt=(e.clientX-cd.x0)/cd.w*TL.dur;let a=cd.a,b=cd.b;
    if(cd.mode==='a')a=Math.max(0,Math.min(cd.b-.2,cd.a+dt));else if(cd.mode==='b')b=Math.min(TL.dur,Math.max(cd.a+.2,cd.b+dt));else{const len=cd.b-cd.a;a=Math.max(0,Math.min(TL.dur-len,cd.a+dt));b=a+len}
    a=Math.round(a*20)/20;b=Math.round(b*20)/20;L.a=a;L.b=b>=TL.dur-1e-6?null:b;
    const cl=lyEl.querySelector('.lyrow[data-i="'+cd.i+'"] .lyclip');if(cl){cl.style.left=(a/TL.dur*100)+'%';cl.style.width=((b-a)/TL.dur*100)+'%'}});
  const lyEnd=()=>{if(cd&&cd.kind==='kf'){sortKF();renderTL()}cd=null};lyEl.addEventListener('pointerup',lyEnd);lyEl.addEventListener('pointercancel',lyEnd);
  $('lyname').oninput=e=>{const L=LY.list[LY.sel];L.name=e.target.value.trim()||L.name;L.auto=false;lyRefreshNames()};
  $('lyop').oninput=e=>{LY.list[LY.sel].op=+e.target.value;$('lyopv').textContent=Math.round(e.target.value*100)+'%'};
  $('lybl').onchange=e=>{LY.list[LY.sel].bl=e.target.value}}
window.__lab={LY,lyEffect,lyAdd,lyAddEl,lyAddSample,lyAddFile,lySelect,lyDup,lyDel,lyMove,lyStates,states:()=>LY.on?LY.list.map((L,i)=>i===LY.sel?S:L.s):[S]};

/* ---------- Jitter-style simplicity: one export menu, floating add toolbar, command palette, shortcuts ---------- */
/* ---- v7.4 workspaces: TOOL.studio.workspaces=['static','motion','3d'] (any subset, in switch order), studio.wsDefault (else the first); TOOL.onWorkspace(id,S,api) ---- */
const WS={cur:'motion',auto:null,list:[]};
const WS_DEF={static:['Static','<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="2"/><path d="M3 13l4-4 3 3 2-2 5 5"/><circle cx="13" cy="7.5" r="1.2"/></svg>'],
  motion:['Animation','<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h14"/><path d="M6 13V9M10 13V6M14 13v-3"/><path d="M8 3.5l3 1.8-3 1.8z" fill="currentColor"/></svg>'],
  '3d':['3D','<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2.5l6.5 3.7v7.6L10 17.5l-6.5-3.7V6.2z"/><path d="M3.5 6.2L10 10l6.5-3.8M10 10v7.5"/></svg>']};
function wsSet(id,quiet){if(!WS.list.includes(id))id=WS.list[0];const prev=WS.cur;WS.cur=id;document.body.dataset.ws=id;
  document.querySelectorAll('#wsw button').forEach(b=>b.setAttribute('aria-checked',b.dataset.ws===id));
  if(id==='static'){stopPlay();if(WS.auto===null)WS.auto=TL.auto;TL.auto=false;const a=document.querySelector('#ptabs [data-p=design]');if(a&&$('panel').dataset.pt==='anim')a.click()}
  else if(WS.auto!==null){TL.auto=WS.auto;WS.auto=null}
  store.set('ws',id);exMenuBuild();if(TOOL.onWorkspace)TOOL.onWorkspace(id,S,API);renderTL();refresh();if(typeof libAuto==='function')libAuto();
  if(!quiet&&prev!==id)say(WS_DEF[id][0]+' workspace')}
function wsBind(){const w=ST&&ST.workspaces;if(!w||!w.length)return;WS.list=w.filter(x=>WS_DEF[x]);const box=$('wsw');box.hidden=false;
  WS.list.forEach(id=>{const b=H('button','',WS_DEF[id][1]+'<span>'+WS_DEF[id][0]+'</span>');b.type='button';b.setAttribute('role','radio');b.dataset.ws=id;b.title=WS_DEF[id][0];b.setAttribute('aria-label',WS_DEF[id][0]+' workspace');b.onclick=()=>wsSet(id);box.appendChild(b)});
  box.onkeydown=e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;const i=WS.list.indexOf(WS.cur),n=WS.list[(i+k+WS.list.length)%WS.list.length];wsSet(n);box.querySelector('[data-ws="'+n+'"]').focus();e.preventDefault()};
  WS.cur=store.get('ws',ST.wsDefault&&WS.list.includes(ST.wsDefault)?ST.wsDefault:WS.list[0]);setTimeout(()=>wsSet(WS.cur,true),0)}
function exMenuBuild(){const m=$('exmenu');m.innerHTML='';const still=WS.cur==='static';
  const it=(lab,sub,fn)=>{if((still&&/^(Video|Animated|Frames)$/.test(lab))||(lab==='Video'&&sub.startsWith('MP4')&&!mp4OK)||(lab==='Video'&&sub.startsWith('WebM')&&!webmOK))return;const b=H('button','exi');b.type='button';b.setAttribute('role','menuitem');b.innerHTML='<span>'+lab+'</span><em>'+sub+'</em>';b.onclick=()=>{m.hidden=true;fn()};m.appendChild(b)};
  const run=(fmt,size)=>()=>{EX.fmt=fmt;if(size)EX.size=size;syncExport();exportRun()};
  it('Image','PNG',run('png'));it('Image','JPG',run('jpg'));
  it('Video','MP4 · 720p',run('mp4',720));it('Video','MP4 · 1080p',run('mp4',1080));it('Video','WebM · 1080p',run('webm',1080));
  it('Animated','GIF · 720',run('gif',720));it('Frames','PNG sequence (ZIP)',run('zip',1080));
  m.appendChild(H('hr'));it('Layers','PSD · Photoshop, After Effects',run('psd',1080));it('Document','PDF',run('pdf',1080));it('Illustrator','AI',run('ai',1080));it('Vector file','SVG',run('svg',1080));it('Project','GLV · editable',run('glv'));
  m.appendChild(H('hr'));it('Size, shape, background…','all options',()=>exOpen())}
function exMenuToggle(){const m=$('exmenu');m.hidden=!m.hidden;if(!m.hidden){const r=$('exp').getBoundingClientRect();m.style.top=(r.bottom+6)+'px';m.style.right=Math.max(8,innerWidth-r.right)+'px'}}
function ftoolBind(){if(!ELON){$('ftool').hidden=true;return}$('ftool').querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;
  if(k==='file')$('impf').click();else if(k==='text')lyAddEl('text',null,'Text');else if(k==='rect')lyAddEl('shape',null,'Shape',{elshape:'rect'});else if(k==='ellipse')lyAddEl('shape',null,'Circle',{elshape:'ellipse'});else if(k==='cam')lyAddCam();else if(k==='fx')lyAdd(null);else if(k==='cmd')cmdOpen()})}
let cmdI=0,cmdList=[];
function cmdItems(){const c=[];const add=(l,k,f)=>c.push({l,k,f});
  if(ELON){add('Add picture or video','',()=>$('impf').click());add('Add text','',()=>lyAddEl('text',null,'Text'));add('Add shape','',()=>lyAddEl('shape',null,'Shape',{elshape:'rect'}));add('Add circle','',()=>lyAddEl('shape',null,'Circle',{elshape:'ellipse'}));add('Add webcam','',lyAddCam);add('Add effect layer','',()=>lyAdd(null))}
  if(LY.on){add('Duplicate layer','Ctrl D',lyDup);add('Delete layer','',lyDel);add('Move layer up','',()=>lyMove(1));add('Move layer down','',()=>lyMove(-1))}
  add('Undo','Ctrl Z',histUndo);add('Redo','Ctrl Shift Z',histRedo);add('Show history','',()=>histMenuToggle(true));add('Zoom to fit','Ctrl 0',viewFit);add('Zoom to actual size','Ctrl 1',viewActual);
  add('Play / pause','Space',()=>$('tlplay').click());add('Add keyframe','',addKF);
  [['Export PNG','png'],['Export JPG','jpg'],['Export MP4 1080p','mp4'],['Export WebM','webm'],['Export GIF','gif'],['Export PNG sequence','zip']].forEach(([l,f])=>add(l,'',()=>{EX.fmt=f;if(FMT[f].anim)EX.size=f==='gif'?720:1080;syncExport();exportRun()}));
  add('Export options…','Ctrl E',exOpen);add('Switch dark / light','',()=>$('theme').click());
  if(ST.commands)ST.commands(S,API).forEach(x=>c.push(x));return c}
function cmdRender(){const q=$('cmdq').value.trim().toLowerCase();cmdList=cmdItems().filter(x=>!q||x.l.toLowerCase().includes(q));cmdI=Math.min(cmdI,Math.max(0,cmdList.length-1));
  const box=$('cmdl');box.innerHTML='';cmdList.forEach((x,i)=>{const b=H('button','cmi');b.type='button';b.setAttribute('role','option');b.setAttribute('aria-selected',i===cmdI);b.innerHTML='<span></span><em>'+(x.k||'')+'</em>';b.firstChild.textContent=x.l;b.onclick=()=>{cmdClose();x.f()};box.appendChild(b)})}
function cmdOpen(){$('cmdk').hidden=false;$('cmdq').value='';cmdI=0;cmdRender();$('cmdq').focus()}
function cmdClose(){$('cmdk').hidden=true}
function cmdBind(){$('cmdq').oninput=()=>{cmdI=0;cmdRender()};$('cmdk').addEventListener('pointerdown',e=>{if(e.target===$('cmdk'))cmdClose()});
  $('cmdq').onkeydown=e=>{if(e.key==='ArrowDown'){cmdI=Math.min(cmdList.length-1,cmdI+1);cmdRender();e.preventDefault()}else if(e.key==='ArrowUp'){cmdI=Math.max(0,cmdI-1);cmdRender();e.preventDefault()}else if(e.key==='Enter'){const x=cmdList[cmdI];if(x){cmdClose();x.f()}}else if(e.key==='Escape')cmdClose()}}
function keysBind(){document.addEventListener('keydown',e=>{const t=e.target,typing=t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);const mod=e.ctrlKey||e.metaKey;
  if(mod&&e.key.toLowerCase()==='k'){e.preventDefault();cmdOpen();return}
  if(typing||busy||HOME.open)return;
  if(mod&&e.key.toLowerCase()==='e'){e.preventDefault();exMenuToggle();return}
  if(mod&&e.key.toLowerCase()==='d'&&LY.on){e.preventDefault();lyDup();return}
  if(e.key===' '&&!e.target.closest('button,[role=button],summary')){e.preventDefault();if(!e.repeat){VIEW.sp=true;VIEW.moved=false}return}
  if((e.key==='Delete'||e.key==='Backspace')&&TL.sel>=0){e.preventDefault();$('tldel').click()}})}
/* ---------- projects: local storage (IndexedDB), autosave, Files home, templates, contextual panels ---------- */
const HOMEON=!!(LY.on&&ST.elements);
const PRJ={id:null,name:'Untitled',sig:''};
const IDB={db:undefined,mem:{projects:new Map(),templates:new Map()},
  async open(){if(this.db!==undefined)return this.db;this.db=await new Promise(res=>{if(!window.indexedDB)return res(null);try{const r=indexedDB.open('galvureLab.'+TOOL.id,1);r.onupgradeneeded=()=>{r.result.createObjectStore('projects',{keyPath:'id'});r.result.createObjectStore('templates',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}});return this.db},
  async put(st,rec){const d=await this.open();if(!d){this.mem[st].set(rec.id,rec);return}await new Promise((res,rej)=>{const t=d.transaction(st,'readwrite');t.objectStore(st).put(rec);t.oncomplete=res;t.onerror=()=>rej(t.error)})},
  async get(st,id){const d=await this.open();if(!d)return this.mem[st].get(id);return new Promise((res,rej)=>{const r=d.transaction(st).objectStore(st).get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  async all(st){const d=await this.open();if(!d)return[...this.mem[st].values()];return new Promise((res,rej)=>{const r=d.transaction(st).objectStore(st).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error)})},
  async del(st,id){const d=await this.open();if(!d){this.mem[st].delete(id);return}await new Promise((res,rej)=>{const t=d.transaction(st,'readwrite');t.objectStore(st).delete(id);t.oncomplete=res;t.onerror=()=>rej(t.error)})}};
const newId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function projPack(){const o=lookOf(lookKeys());o.tl={dur:TL.dur,tin:TL.tin,tout:TL.tout,kf:TL.kf,fps:TL.fps,q:TL.q,gifloop:TL.gifloop};if(LY.on)o.layers=lyPack();o.ex={ratio:EX.ratio,size:EX.size};o._tool=TOOL.id;return o}
async function projOpen(o){applyLook(o,lookKeys());
  if(o.tl)Object.assign(TL,{dur:o.tl.dur,tin:o.tl.tin,tout:o.tl.tout,kf:o.tl.kf||[],fps:o.tl.fps,q:o.tl.q,gifloop:o.tl.gifloop,sel:-1,head:0,live:false,playing:false,dirty:true,pending:false});
  if(o.tl&&o.tl.dur)LOOP=o.tl.dur;if(o.ex){if(RATIOS[o.ex.ratio])EX.ratio=o.ex.ratio;if(o.ex.size)EX.size=o.ex.size}
  if(o.layers&&LY.on)await lyUnpack(o.layers);LY.proj=false;renderTL();syncExport();fitView();libAuto()}
function lyInitial(){LY.uid=0;LY.list=[mkLayer(null,TL.kf)];LY.sel=0;LY.proj=false;
  if(ELON&&ST.samples&&ST.samples.length){const sm=ST.samples.find(q=>q.id===ST.defaultSample)||ST.samples[0],E=mkLayer(elState('media'),[],sm.label);E.auto=false;E.media=lySampleMedia(sm);LY.list.unshift(E);LY.sel=1}}
function projNew(){LY.list.forEach(L=>histDispose(L.media));
  Object.keys(DEFAULTS).forEach(k=>{S[k]=clone(DEFAULTS[k])});const d=TOOL.loopSeconds||4;LOOP=d;
  Object.assign(TL,{dur:d,tin:0,tout:d,head:0,kf:[],sel:-1,live:false,playing:false,pending:false,dirty:true});EX.ratio=Object.keys(RATIOS)[0];
  lyInitial();if(TOOL.onChange)TOOL.onChange(null,S);lyAutoName(true);renderLayers();renderTL();refresh();fitView();libAuto()}
const projSig=()=>JSON.stringify([LY.list.map((L,i)=>[L.name,L.vis,!!L.locked,L.group||null,L.op,L.bl,L.a,L.b,i===LY.sel?pickL():L.s,i===LY.sel?TL.kf:L.kf,L.media&&L.media.name]),TL.dur,TL.tin,TL.tout,S.bg,S.bgc,EX.ratio,PRJ.name]);
function thumbNow(){const [a,b]=RATIOS[EX.ratio],k=360/Math.max(a,b),W=Math.round(a*k),H2=Math.round(b*k),c=document.createElement('canvas');c.width=W;c.height=H2;const x=c.getContext('2d');bgFill(x,W,H2);try{x.drawImage(cv,0,0,W,H2)}catch(e){}return c.toDataURL('image/jpeg',.72)}
async function autosave(force){if(HOME.open||!PRJ.id||rec||busy)return;const sig=projSig();if(sig===PRJ.sig&&!force){if(SAVE.st==='unsaved')saveMark('saved');return}PRJ.sig=sig;saveMark('saving');
  try{await IDB.put('projects',{id:PRJ.id,name:PRJ.name,updated:Date.now(),thumb:thumbNow(),data:projPack()});saveMark('saved')}catch(e){PRJ.sig='';SAVE.st='saved';saveMark('failed');say('This browser would not store the project. Use Export, then Save and open files.',1)}}
async function previewGif(size=220,n=14){const [a,b]=RATIOS[EX.ratio],k=size/Math.max(a,b),W=Math.round(a*k)&~1,H2=Math.round(b*k)&~1,fr=[],snap=JSON.stringify(S),was=rec;rec=true;busy=true;
  const dur=hasKF()?TL.tout-TL.tin:LOOP;let still='';
  try{for(let i=0;i<n;i++){const t=poseAt(hasKF()?i/(n-1):i/n);await prep(t);await shot(W,H2,t,true);fr.push(exx.getImageData(0,0,W,H2).data);if(i===Math.floor(n*.25))still=exo.toDataURL('image/jpeg',.72)}}
  finally{Object.assign(S,JSON.parse(snap));if(TOOL.afterExport)TOOL.afterExport(S);if(ELON)elStop();rec=was;busy=false}
  const blob=new Blob([gifEncode(fr,W,H2,Math.max(4,Math.round(100*dur/n)),false,true)],{type:'image/gif'});
  const url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});return{gif:url,thumb:still}}
/* ---- preview shaped like the export ---- */
function fitView(){if(!ST)return;const st=$('stage'),r=st.getBoundingClientRect();if(!r.width)return;const [a,b]=RATIOS[EX.ratio],phone=matchMedia('(max-width:900px)').matches,padB=phone?12:72,pad=14;
  const k=Math.min((r.width-pad*2)/a,(r.height-pad-padB)/b),w=Math.max(40,a*k),h=Math.max(40,b*k);cv.style.cssText='left:'+Math.round((r.width-w)/2)+'px;top:'+Math.round(pad+(r.height-pad-padB-h)/2)+'px;width:'+Math.round(w)+'px;height:'+Math.round(h)+'px;right:auto;bottom:auto';fitView.r=EX.ratio;if(VIEW){if(VIEW.r!==EX.ratio){VIEW.z=1;VIEW.x=VIEW.y=0;VIEW.r=EX.ratio}applyView()}}
/* ---- contextual panels ---- */
function libAuto(){if(!ELON)return;document.body.dataset.lib=(!LY.proj&&S.ltype==='effect')?'open':'closed'}
function lyProject(){if(!LY.on)return;stopPlay();LY.proj=true;renderLayers();refresh();libAuto()}
function projPanelBuild(){const host=$('projpanel');const sec=(t,n)=>{const d=H('div','sec');d.appendChild(H('h3','',t));host.appendChild(d);return d};
  let d=sec('Background');CTRL.background({},d).sync&&regs.push(CTRL.background({},d));
  d=sec('Shape');const rb=H('div','chips');Object.keys(RATIOS).forEach(k=>{const b=H('button','chip',k);b.type='button';b.dataset.v=k;b.onclick=()=>{EX.ratio=k;syncExport();fitView();TL.dirty=true};rb.appendChild(b)});d.appendChild(rb);
  regs.push({sync(){press(rb,b=>b.dataset.v===EX.ratio)}});
  d=sec('Length');const w=H('div','sr');w.innerHTML='<label for="pjdur">Seconds<output></output></label><input type="range" id="pjdur" min="1" max="60" step="0.5">';const inp=w.querySelector('input'),out=w.querySelector('output');
  inp.oninput=()=>{$('tldur').value=inp.value;$('tldur').dispatchEvent(new Event('change'));out.textContent=(+inp.value).toFixed(1)};d.appendChild(w);regs.push({sync(){inp.value=TL.dur;out.textContent=(+TL.dur).toFixed(1)}});
  d=sec('');d.querySelector('h3').remove();d.appendChild(H('p','note','Select a layer in the timeline to change it. Export is the green button.'))}
/* ---- Files home ---- */
const HOME={open:false,view:'drafts',tpl:[]};
function tplAll(){return (window.GALVURE_TEMPLATES||[]).concat(HOME.user||[])}
function fmtDate(t){const d=new Date(t);return d.toLocaleDateString(undefined,{day:'numeric',month:'short'})+' '+d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}
async function homeOpen(){await autosave();HOME.open=true;document.body.classList.add('inhome');$('home').hidden=false;stopPlay();HOME.user=(await IDB.all('templates').catch(()=>[])).map(t=>Object.assign({},t,{category:t.category||'My templates'}));await homeRender()}
function homeClose(){HOME.open=false;document.body.classList.remove('inhome');$('home').hidden=true;requestAnimationFrame(fitView)}
async function startProject(data,name){projNew();PRJ.id=newId();PRJ.name=name||'Untitled';if(data)await projOpen(data);$('pname').value=PRJ.name;PRJ.sig=projSig();histReset();saveMark('saved');homeClose();say('')}
async function openDraft(id){const r=await IDB.get('projects',id);if(!r)return;projNew();PRJ.id=r.id;PRJ.name=r.name;await projOpen(r.data);$('pname').value=PRJ.name;PRJ.sig=projSig();histReset();saveMark('saved');homeClose()}
async function homeRender(){const nav=$('hnav');nav.innerHTML='';const cats=[...new Set(tplAll().map(t=>t.category))];
  const nb=(lab,v,sub)=>{const b=H('button',sub?'sub':'');b.type='button';b.textContent=lab;b.setAttribute('aria-pressed',HOME.view===v);b.onclick=()=>{HOME.pick=1;HOME.view=v;homeRender()};nav.appendChild(b)};
  nb('Drafts','drafts');nav.appendChild(H('div','hsub','Templates'));nb('All templates','all',1);cats.forEach(c=>nb(c,c,1));
  const dr=await IDB.all('projects').catch(()=>[]);dr.sort((a,b)=>b.updated-a.updated);
  $('htitle').textContent=HOME.view==='drafts'?'Drafts':HOME.view==='all'?'Templates':HOME.view;const g=$('hgrid');g.innerHTML='';
  if(HOME.view==='drafts'){
    if(!dr.length)g.appendChild(H('div','hempty','<b>No projects yet</b><span>Start from a template below, or press New project. Projects save here by themselves, in this browser only.</span>'));
    dr.forEach(r=>{const c=H('div','hcard');c.tabIndex=0;c.innerHTML='<div class="hth"><img alt=""></div><div class="hnm"></div><div class="hmeta"></div><div class="hops"><button type="button" data-a="dup" title="Duplicate" aria-label="Duplicate">⧉</button><button type="button" data-a="file" title="Download project file" aria-label="Download project file">↓</button><button type="button" data-a="tpl" title="Keep as my template" aria-label="Keep as my template">★</button><button type="button" data-a="del" title="Delete" aria-label="Delete">✕</button></div>';
      c.querySelector('img').src=r.thumb||'';c.querySelector('.hnm').textContent=r.name;c.querySelector('.hmeta').textContent='Edited '+fmtDate(r.updated);
      c.onclick=async e=>{const a=e.target.closest('[data-a]');if(!a){openDraft(r.id);return}e.stopPropagation();
        if(a.dataset.a==='del'){if(confirm('Delete “'+r.name+'”? This cannot be undone.')){await IDB.del('projects',r.id);homeRender()}}
        else if(a.dataset.a==='dup'){await IDB.put('projects',Object.assign({},r,{id:newId(),name:r.name+' copy',updated:Date.now()}));homeRender()}
        else if(a.dataset.a==='file')dl(new Blob([JSON.stringify(r.data)],{type:'application/json'}),TOOL.filePrefix+r.name.replace(/[^\w-]+/g,'_')+'.json');
        else if(a.dataset.a==='tpl'){await IDB.put('templates',{id:newId(),name:r.name,category:'My templates',preview:r.thumb,thumb:r.thumb,data:r.data});say('Kept in Templates, My templates.');}};
      c.onkeydown=e=>{if(e.key==='Enter'&&e.target===c)openDraft(r.id)};g.appendChild(c)})}
  else{const list=tplAll().filter(t=>HOME.view==='all'||t.category===HOME.view);
    if(!list.length)g.appendChild(H('div','hempty','<b>No templates here yet</b><span>Add JSON files to the templates folder and run build-templates, or keep one of your drafts with ★.</span>'));
    list.forEach(t=>{const c=H('button','hcard tpl');c.type='button';c.innerHTML='<div class="hth"><img alt=""></div><div class="hnm"></div><div class="hmeta"></div>';c.querySelector('img').src=t.preview||t.thumb||'';c.querySelector('.hnm').textContent=t.name;c.querySelector('.hmeta').textContent=t.category;
      c.onclick=()=>startProject(t.data,t.name);g.appendChild(c)})}}
function homeBind(){$('hnew').onclick=()=>startProject(null,'Untitled');
  $('hopen').onclick=()=>$('hfile').click();$('hfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(/\.psd$/i.test(f.name)){await startProject(null,f.name.replace(/\.psd$/i,''));await psdToLayers(f)}else await openProjectFile(f,f.name.replace(/\.(glv|galvure|json)$/i,'').replace(/^GALVURE_[A-Z]+_/,'')||'Project')}catch(x){alert(x&&x.message||'That is not a project file for this tool.')}};
  $('hpic').onclick=()=>$('hpicf').click();$('hpicf').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;await startProject(null,'Untitled');for(const f of fs)await lyAddFile(f)};
  $('back').onclick=homeOpen;$('pname').oninput=e=>{PRJ.name=e.target.value||'Untitled'};
  {const b=$('pq');b.textContent=pvLab();b.onclick=()=>{const i=PV.opts.indexOf(PV.m);PV.m=PV.opts[(i+1)%PV.opts.length];b.textContent=pvLab();b.title='Preview quality: '+pvLab()+(PV.m==='auto'?' (now '+(PV.q===1?'Full':'1/'+Math.round(1/PV.q))+')':'')}}
  loadScript('lib/templates.js').then(async()=>{if(HOME.open){if(!HOME.pick){const d=await IDB.all('projects').catch(()=>[]);if(!d.length)HOME.view='all'}homeRender()}}).catch(()=>{});
  setInterval(()=>autosave(),2500);document.addEventListener('visibilitychange',()=>{if(document.hidden)autosave()});
  new ResizeObserver(()=>fitView()).observe($('stage'));addEventListener('resize',fitView)}

function exOpen(){$('exmodal').hidden=false;syncExport();$('savebtn').focus()}
function exClose(){$('exmodal').hidden=true}
const impClose=()=>{$('impop').hidden=true;$('imp').setAttribute('aria-expanded','false')};
function studioInit(){if(!ST)return;document.body.classList.add('studio');
  if(ST.library)$('libtitle').textContent=ST.library.title||'Effects';else{$('lib').classList.add('empty');document.querySelector('.app').classList.add('nolib')}
  if(!LY.on){['laybar','layers','trklab'].forEach(i=>$(i).hidden=true)}
  if(!TOOL.onFile&&!ST.import&&!ELON)$('imp').hidden=true;
  $('exclose').onclick=exClose;$('exmodal').addEventListener('pointerdown',e=>{if(e.target===$('exmodal'))exClose()});
  $('imp').onclick=()=>{const o=$('impop').hidden;$('impop').hidden=!o;$('imp').setAttribute('aria-expanded',o)};$('impclose').onclick=impClose;
  document.addEventListener('pointerdown',e=>{if(!$('impop').hidden&&!e.target.closest('#impop,#imp'))impClose()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){exClose();impClose()}});
  $('impfile').onclick=()=>$('impf').click();$('impf').multiple=true;$('impf').onchange=async e=>{const fs=[...e.target.files];e.target.value='';impClose();for(const f of fs){if(ELON)await lyAddFile(f);else if(TOOL.onFile)TOOL.onFile(f,S,API)}};
  if(ELON){TOOL.onFile=f=>lyAddFile(f);impBuild()}
  if(!TOOL.onFile||ST.import||ELON)$('impfile').hidden=true;if((ST.import&&ST.import.note)||ELON)$('impnote').hidden=true;else $('impnote').textContent='You can also drop a file on the preview or paste it.';
  let curM='';const ptab=p=>{$('panel').dataset.pt=p;document.querySelectorAll('#ptabs button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.p===p))};
  const mpSet=m=>{curM=m;document.body.dataset.mp=m==='anim'?'set':m;if(m==='anim')ptab('anim');else if(m==='set')ptab('design');
    document.querySelectorAll('#mtabs button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m))};
  document.querySelectorAll('#mtabs button').forEach(b=>b.onclick=()=>mpSet(curM===b.dataset.m?'':b.dataset.m));
  document.querySelectorAll('#ptabs button').forEach(b=>b.onclick=()=>{ptab(b.dataset.p);if(curM==='set'||curM==='anim')curM=b.dataset.p==='anim'?'anim':'set';document.querySelectorAll('#mtabs button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===curM))});
  $('animpage').appendChild($('tldrawer'));ptab('design');mpSet('');
  $('exp').onclick=e=>{e.stopPropagation();exMenuToggle()};document.addEventListener('pointerdown',e=>{if(!$('exmenu').hidden&&!e.target.closest('#exmenu,#exp'))$('exmenu').hidden=true});
  wsBind();exMenuBuild();ftoolBind();cmdBind();keysBind();
  if(LY.on)renderLayers()}
function studioMount(){if(!ST)return;
  if(ST.library){const r=ST.library.mount($('libbody'),S,API);if(r)regs.push(r);$('libbody').appendChild($('mysec'))}else $('pages').firstElementChild.appendChild($('mysec'));
  if(ST.import&&ST.import.mount){const r=ST.import.mount($('impbody'),S,API);if(r)regs.push(r)}
  if(ELON){elPanelBuild();projPanelBuild();lyInitial();homeBind()}
  if(LY.on){lyAutoName(true);renderLayers();refresh();libAuto();fitView()}
  document.querySelectorAll('#panel .tile,#lib .tile').forEach(t=>{t.title=t.getAttribute('aria-label')||''});
  if(HOMEON){PRJ.id=newId();PRJ.sig=projSig();if(location.hash==='#edit'){$('pname').value=PRJ.name}else homeOpen()}}

/* ---------- element layers (TOOL.studio.elements): picture, video, GIF, text, shape, webcam. Effect layers act on everything below them. ---------- */
const ELON=!!(LY.on&&ST.elements);
const ELDEF={gvTracks:{},elpath:'',ltype:'effect',elk:'none',elx:.5,ely:.5,els:1,elr:0,elflip:false,elfit:'contain',eltext:'Your text',elcol:'#FFFFFF',elbold:true,elshape:'rect',elfont:'Archivo',elstyle:'plain',elwide:1,eltall:1,eltrack:0,ellead:1.15,elskew:0,elstroke:.035,elaccent:'#A10700',elcopies:6,elspread:.18,elangle:45,elwave:.25,elphase:0,elalign:'center',eldirection:'inherit',elradius:2,elglyphscale:.5,elglyphturn:45,elsides:5,elround:.15,elinner:.45};
if(ELON){Object.assign(S,ELDEF);Object.assign(DEFAULTS,clone(ELDEF));['elx','ely','els','elr',...(TOOL.id==='galvure-lab-app'?['elwide','eltall','eltrack','ellead','elskew','elstroke','elspread','elangle','elwave','elphase','elradius','elglyphscale','elglyphturn','elround','elinner']:[])].forEach(k=>{if(!POSE.includes(k))POSE.push(k)})}
const TYPE_KEYS=['elfont','elstyle','elwide','eltall','eltrack','ellead','elskew','elstroke','elaccent','elcopies','elspread','elangle','elwave','elphase','elalign','eldirection','elradius','elglyphscale','elglyphturn','elsides','elround','elinner'];
const typeDefaults=st=>{const q={};for(const k of TYPE_KEYS)q[k]=st[k]??ELDEF[k];return q};
function typeRender(x,st,fs){
 const s=Object.assign({},st,typeDefaults(st)),lines=String(s.eltext||'').split('\n'),style=s.elstyle;
 const fonts={'Archivo':'Archivo, Helvetica, Arial, sans-serif','Sans':'Arial, sans-serif','Serif':'Georgia, serif','Mono':'monospace','System':'system-ui, sans-serif'};
 x.font=(s.elbold?'700 ':'400 ')+fs+'px '+(window.GalvureProjectFonts?.get(s.elfont)||fonts[s.elfont]||fonts.Archivo);x.textBaseline='middle';x.textAlign=s.elalign;if('direction' in x)x.direction=s.eldirection||'inherit';
 x.scale(s.elwide,s.eltall);x.transform(1,0,Math.tan(s.elskew*Math.PI/180),1,0,0);x.lineJoin='round';x.lineWidth=Math.max(.2,fs*s.elstroke);
 const nativeTracking='letterSpacing' in x;if(nativeTracking)x.letterSpacing=(fs*s.eltrack)+'px';
 const paint=(txt,xx,yy,mode)=>{if(mode==='outline')x.strokeText(txt,xx,yy);else{x.fillText(txt,xx,yy);if(mode==='both')x.strokeText(txt,xx,yy)}};
 const line=(txt,y,mode)=>{
  const split=['wave','arc','circle','stack','progressive'].includes(style)||(!nativeTracking&&s.eltrack!==0);
  /* Preserve shaping for Arabic and other joining scripts: no isolated glyph rendering. */
  const joining=/[\u0600-\u08ff\u0900-\u0dff]/u.test(txt);
  if(!split||joining){paint(txt,0,y,mode);return}
  const chars=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(txt)].map(z=>z.segment):Array.from(txt);
  if(!chars.length)return;const widths=chars.map(z=>x.measureText(z).width),gap=fs*s.eltrack,total=widths.reduce((a,b)=>a+b,0)+gap*(chars.length-1);let pos=s.elalign==='left'?0:s.elalign==='right'?-total:-total/2;
  x.save();x.textAlign='center';if(nativeTracking)x.letterSpacing='0px';
  chars.forEach((ch,i)=>{const u=chars.length===1?.5:i/(chars.length-1);let xx=pos+widths[i]/2,yy=y,rot=0,z=1;if(style==='wave'){yy+=Math.sin(u*Math.PI*2+s.elphase*Math.PI*2)*fs*s.elwave;rot=Math.cos(u*Math.PI*2+s.elphase*Math.PI*2)*s.elwave*.5}if(style==='arc'){yy+=Math.pow(u-.5,2)*fs*s.elwave*4;rot=(u-.5)*s.elwave*2}if(style==='circle'){const a=(i/chars.length+s.elphase)*Math.PI*2;xx=Math.sin(a)*fs*s.elradius;yy=y-Math.cos(a)*fs*s.elradius;rot=a}if(style==='stack'){xx=0;yy=y+(i-(chars.length-1)/2)*fs*s.ellead}if(style==='progressive'){z=Math.max(.2,1+(u-.5)*s.elglyphscale*2);rot=(u-.5)*s.elglyphturn*Math.PI/180}x.save();x.translate(xx,yy);x.rotate(rot);x.scale(z,z);paint(ch,0,0,mode);x.restore();pos+=widths[i]+gap});x.restore();
 };
 const row=(mode)=>lines.forEach((ln,i)=>line(ln,(i-(lines.length-1)/2)*fs*s.ellead,mode));
 const n=Math.max(1,Math.min(32,Math.round(s.elcopies))),a=s.elangle*Math.PI/180,dx=Math.cos(a)*fs*s.elspread,dy=Math.sin(a)*fs*s.elspread;
 x.fillStyle=s.elcol;x.strokeStyle=s.elaccent;
 if(style==='shadow'||style==='extrude'||style==='repeat'){for(let i=n;i>=1;i--){x.save();const f=i/n;x.translate(dx*f*(style==='repeat'?n*.35:1),dy*f*(style==='repeat'?n*.35:1));x.fillStyle=s.elaccent;x.strokeStyle=s.elaccent;if(style==='repeat')x.globalAlpha*=.35+.65*(1-f);row(style==='repeat'?'outline':'fill');x.restore()}}
 if(style==='gradient'){const g=x.createLinearGradient(-fs, -fs,fs,fs);g.addColorStop(0,s.elcol);g.addColorStop(1,s.elaccent);x.fillStyle=g}
 if(style==='outline'){x.strokeStyle=s.elcol;row('outline')}else row(style==='stroke'?'both':'fill');
}
const lyTypeOf=(L,i)=>ELON?((i===LY.sel?S:L.s).ltype||'effect'):'effect';
function elDraw(x,L,st,W,Hh,t){const m=Math.min(W,Hh),sc=st.els;x.save();x.translate(W*st.elx,Hh*st.ely);x.rotate(st.elr*Math.PI/180);if(st.elflip)x.scale(-1,1);
  if(st.elk==='text'){typeRender(x,st,m*.12*sc)}
  else if(st.elk==='shape'&&st.elshape==='path'){
    const size=m*.4*sc;x.fillStyle=st.elcol;
    x.scale(size/100,size/100);x.translate(-50,-50);
    if(st.elpath)try{x.fill(new Path2D(st.elpath));}catch(error){/* Invalid imported vector data leaves the layer blank. */}
  }
  else if(st.elk==='shape'){const s=m*.4*sc;x.fillStyle=st.elcol;x.beginPath();if(['line','arc','pie'].includes(st.elshape)){const angle=Math.max(1,Math.min(360,st.elangle??45))*Math.PI/180;if(st.elshape==='line'){x.moveTo(-s/2,0);x.lineTo(s/2,0)}else{if(st.elshape==='pie')x.moveTo(0,0);x.arc(0,0,s/2,-Math.PI/2,-Math.PI/2+angle);if(st.elshape==='pie')x.closePath()}if(st.elshape!=='pie'){x.strokeStyle=st.elcol;x.lineWidth=s*Math.max(.005,st.elstroke??.035);x.lineCap='round';x.stroke()}}else if(st.elshape==='ellipse')x.ellipse(0,0,s/2,s/2,0,0,Math.PI*2);else if(st.elshape==='rounded'&&typeof x.roundRect==='function')x.roundRect(-s/2,-s/2,s,s,s*Math.max(0,Math.min(.5,st.elround)));else if(['polygon','star'].includes(st.elshape)){const n=Math.max(3,Math.min(16,Math.round(st.elsides||5))),star=st.elshape==='star',N=star?n*2:n;for(let i=0;i<N;i++){const a=i/N*Math.PI*2-Math.PI/2,r=s*.5*(star&&i%2?st.elinner:1);i?x.lineTo(Math.cos(a)*r,Math.sin(a)*r):x.moveTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath()}else x.rect(-s/2,-s/2,s,s);if(!['line','arc'].includes(st.elshape))x.fill()}
  else if(L.media){const d=L.media.at(t-L.a);const sw=d&&(d.videoWidth||d.naturalWidth||d.width),sh=d&&(d.videoHeight||d.naturalHeight||d.height);
    if(sw&&sh){const f=(st.elfit==='cover'?Math.max(W/sw,Hh/sh):Math.min(W/sw,Hh/sh))*sc;x.drawImage(d,-sw*f/2,-sh*f/2,sw*f,sh*f)}}
  x.restore()}
const lyIn=document.createElement('canvas');
function lyBlendDraw(x,L,src){x.globalAlpha=L.op;x.globalCompositeOperation=L.bl;x.drawImage(src,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
function lyElPaint(x,W,Hh,t,L,st){x.globalAlpha=L.op;x.globalCompositeOperation=L.bl;elDraw(x,L,st,W,Hh,t);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
function lyInput(x,W,Hh,t,c,effBefore){lyIn.width!==W&&(lyIn.width=W);lyIn.height!==Hh&&(lyIn.height=Hh);const q=lyIn.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.globalCompositeOperation='source-over';q.clearRect(0,0,W,Hh);q.drawImage(c,0,0);
  lyIn.sig=LY.ver+'|'+lyBaseSig()+'|'+W+'x'+Hh+'|'+LY.timeSig(t)+(effBefore?'|'+t.toFixed(3):'');return lyIn}
function lyEffOut(x,W,Hh,L,st,t,inp){lyc.width!==W&&(lyc.width=W);lyc.height!==Hh&&(lyc.height=Hh);const lx=lyc.getContext('2d');lx.setTransform(1,0,0,1,0,0);lx.globalAlpha=1;lx.globalCompositeOperation='source-over';lx.clearRect(0,0,W,Hh);
  TOOL.render(lyc,W,Hh,st,t,inp);x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,Hh);if(L.op<1){x.globalAlpha=1-L.op;x.drawImage(inp,0,0)}x.globalAlpha=L.op<1?L.op:1;x.globalCompositeOperation=L.bl;x.drawImage(lyc,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over'}
/* composite for the preview (sync) and for exports (async: waits for the tool's per-frame work such as detection before each effect) */
function lyComposeS(c,x,W,Hh,t,ls){let eff=false;for(const {L,st} of ls){if(st.ltype==='element')lyElPaint(x,W,Hh,t,L,st);else{if(!eff&&c===cv)LY.snap(c,W,Hh);const inp=lyInput(x,W,Hh,t,c,eff);eff=true;lyEffOut(x,W,Hh,L,st,t,inp)}}
  if(!eff&&c===cv)LY.snap(c,W,Hh)}
async function lyComposeA(c,x,W,Hh,t,ls){let eff=false;for(const {L,st} of ls){if(st.ltype==='element')lyElPaint(x,W,Hh,t,L,st);else{const inp=lyInput(x,W,Hh,t,c,eff);eff=true;if(TOOL.beforeFrame)await TOOL.beforeFrame(t,st,inp);lyEffOut(x,W,Hh,L,st,t,inp)}}}
LY.baseCv=document.createElement('canvas');LY.baseCv.width=256;LY.baseCv.height=256;LY.ver=0;LY.baseSig='';
LY.snap=(c,W,Hh)=>{LY.baseSig=lyBaseSig();const bw=256,bh=Math.max(2,Math.round(256*Hh/W));LY.baseCv.width!==bw&&(LY.baseCv.width=bw);LY.baseCv.height!==bh&&(LY.baseCv.height=bh);const b=LY.baseCv.getContext('2d');b.clearRect(0,0,bw,bh);b.drawImage(c,0,0,bw,bh);LY.baseCv.sig='b'+LY.baseSig};
LY.timeSig=t=>{let s='';LY.list.forEach((L,i)=>{if(!L.vis)return;const m=L.media;if(m&&(m.kind==='video'||m.kind==='cam'||m.kind==='anim'))s+=m.kind==='anim'?t.toFixed(2):(m.el?(m.el.currentTime||0).toFixed(3):performance.now()|0)});return s};
function lyBaseSig(){let s='';LY.list.forEach((L,i)=>{const st=i===LY.sel?S:L.s;if(st.ltype!=='element')return;s+=L.id+(L.vis?'v':'h')+[st.elx,st.ely,st.els,st.elr,L.op,L.bl,L.a,L.b,st.eltext,st.elcol,st.elshape,st.elpath,st.elfit,st.elflip,st.elbold,...TYPE_KEYS.map(k=>st[k]??ELDEF[k])].join(',')+';'});return s}
async function seekEls(t){for(const L of LY.list){const m=L.media;if(L.vis&&m&&(m.kind==='video')&&m.seek)await m.seek(t-L.a)}}
async function elStart(){for(const L of LY.list){const m=L.media;if(L.vis&&m&&m.kind==='video'&&m.start)await m.start()}}
function elStop(){for(const L of LY.list){const m=L.media;if(m&&m.kind==='video'&&m.stop)m.stop()}}
function elState(kind,extra){const base=clone(DEFAULTS),s={};for(const k of Object.keys(base))if(!SHAREDK.has(k)&&k[0]!=='_')s[k]=base[k];return Object.assign(s,{ltype:'element',elk:kind},extra||{})}
function lyAddEl(kind,media,name,extra){stopPlay();lySave(LY.list[LY.sel]);const L=mkLayer(elState(kind==='text'||kind==='shape'?kind:'media',extra),[],name);L.auto=false;L.media=media||null;
  let at=0;LY.list.forEach((q,i)=>{if(lyTypeOf(q,i)==='element')at=i+1});LY.list.splice(at,0,L);LY.sel=at;lyLoad(L);
  if(media&&media.dur>0&&media.dur>TL.dur){const d=Math.min(60,Math.ceil(media.dur*2)/2);LOOP=TL.dur=TL.tout=d;TL.tin=0}
  LY.ver++;lyAfter();return L}
const SAMPLEC=new Map();
function lySampleMedia(sm){let c=SAMPLEC.get(sm.id);if(!c){c=document.createElement('canvas');c.width=c.height=1000;sm.draw(c.getContext('2d'),1000,1000,S);SAMPLEC.set(sm.id,c)}return{kind:'image',name:sm.label,w:1000,h:1000,dur:0,at:()=>c,async seek(){},start(){},stop(){},sample:sm.id}}
function lyAddSample(id){const sm=(ST.samples||[]).find(q=>q.id===id);if(sm)return lyAddEl('media',lySampleMedia(sm),sm.label)}
async function lyAddFile(file){try{if(/\.psd$/i.test(file.name)){say('Opening '+file.name+'…');await psdToLayers(file);return}if(/\.(glv|galvure)$/i.test(file.name)){await openProjectFile(file);return}say('Opening '+file.name+'…');const m=await MEDIA.load(file);if(m.kind==='image'&&m.at){try{const d=m.at(),c=document.createElement('canvas');c.width=Math.min(2048,d.width||d.naturalWidth);c.height=Math.round(c.width*(d.height||d.naturalHeight)/(d.width||d.naturalWidth));c.getContext('2d').drawImage(d,0,0,c.width,c.height);m.dataURL=c.toDataURL('image/png')}catch(e){}}
  lyAddEl('media',m,m.name.replace(/\.[^.]+$/,'')||'Picture');say(m.kind==='video'?'Video added.':'Added.')}catch(e){say(e&&e.message||String(e),1)}}
async function lyAddCam(){try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('This browser has no camera access here.');say('Asking for the camera…');
  const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});const v=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=st;await v.play();
  await new Promise((res,rej)=>{if(v.videoWidth)return res();const to=setTimeout(()=>rej(new Error('The camera gave no picture.')),6000);v.onloadedmetadata=()=>{clearTimeout(to);res()}});
  lyAddEl('media',{kind:'cam',name:'Webcam',w:v.videoWidth,h:v.videoHeight,dur:0,el:v,at:()=>v,dispose(){st.getTracks().forEach(t=>t.stop())}},'Webcam',{elflip:true});say('Webcam on.')}catch(e){say(e&&e.name==='NotAllowedError'?'Camera permission was denied.':(e&&e.message||String(e)),1)}}
function lyEffect(patch){if(!LY.on)return;if(TOOL.id==='galvure-lab-app'&&LY.list[LY.sel].locked){lyAdd(patch);return true}if(!ELON||S.ltype==='effect'){patch(S);lyAutoName(true);return false}lyAdd(patch);return true}
function elMediaDesc(L){const m=L.media;if(!m)return null;if(m.sample)return{t:'sample',id:m.sample};if(m.dataURL)return{t:m.kind==='video'?'vid':'img',url:m.dataURL,name:m.name};return null}
async function elMediaFrom(d){if(!d)return null;if(d.t==='sample'){const sm=(ST.samples||[]).find(q=>q.id===d.id);return sm?lySampleMedia(sm):null}
  if(d.t==='vid'){try{const bl=await (await fetch(d.url)).blob();return await MEDIA.video(new File([bl],d.name||'video.mp4',{type:bl.type}))}catch(e){say('A video in this project could not be restored.',1);return null}}
  if(d.t==='img'){const im=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=d.url});const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);const m=MEDIA.canvasMedia(c,d.name||'Picture');m.dataURL=d.url;return m}return null}
const EL_ICON={text:'<path d="M4 5h12M10 5v11"/>',shape:'<rect x="4" y="4" width="12" height="12"/>',image:'<rect x="3" y="4" width="14" height="12"/><circle cx="7.5" cy="8.5" r="1.3"/><path d="M3 14l4.5-4 3.5 3 2.5-2L17 14"/>',video:'<rect x="3" y="5" width="14" height="10"/><path d="M8.5 8l4 2-4 2z"/>',effect:'<path d="M10 2.5l1.8 4.7 4.7 1.8-4.7 1.8L10 15.5l-1.8-4.7L3.5 9l4.7-1.8z"/>'};
function lyIconOf(L,i){const st=i===LY.sel?S:L.s;if(st.ltype!=='element')return EL_ICON.effect;if(st.elk==='text')return EL_ICON.text;if(st.elk==='shape')return EL_ICON.shape;const k=L.media&&L.media.kind;return k==='video'||k==='cam'||k==='anim'?EL_ICON.video:EL_ICON.image}
/* settings for a selected element (the tool's own tabs show for effect layers) */
function elPanelBuild(){const host=$('elpanel'),B=(list,h)=>list.forEach(c=>{const r=CTRL[c.type](c,h);if(r)regs.push(r)}),sec=(title,show,list)=>{const d=H('div','sec');d.appendChild(H('h3','',title));B(list,d);host.appendChild(d);regs.push({sync(){d.hidden=!show(S)}})};
  const isM=S=>S.elk==='media',isT=S=>S.elk==='text',isS=S=>S.elk==='shape';
  sec('Position and size',()=>true,[{type:'slider',key:'elx',label:'Left / right',min:-.5,max:1.5,step:.005},{type:'slider',key:'ely',label:'Up / down',min:-.5,max:1.5,step:.005},{type:'slider',key:'els',label:'Size',min:.05,max:4,step:.01},{type:'slider',key:'elr',label:'Rotate',min:-180,max:180,step:1}]);
  sec('Text',isT,[{type:'text',key:'eltext',label:'Your text',max:80},{type:'color',key:'elcol',label:'Colour'},{type:'toggle',key:'elbold',label:'Bold'}]);
  if(TOOL.id==='galvure-lab-app'){
    const sl=(key,label,min,max,step=.01)=>({type:'slider',key,label,min,max,step});
    sec('Typeface & spacing',isT,[{type:'chips',key:'elfont',items:[['Archivo','Archivo'],['Sans','Sans'],['Serif','Serif'],['Mono','Mono'],['System','System']]},{type:'chips',key:'elalign',items:[['Left','left'],['Centre','center'],['Right','right']]},{type:'chips',key:'eldirection',items:[['Auto','inherit'],['LTR','ltr'],['RTL','rtl']]},sl('eltrack','Tracking',-.12,.6),sl('ellead','Line height',.6,2.5)]);
    sec('Letterform transform',isT,[sl('elwide','Width',.25,3),sl('eltall','Height',.25,3),sl('elskew','Skew',-45,45,1)]);
    sec('Expressive type',isT,[{type:'chips',key:'elstyle',items:[['Plain','plain'],['Outline','outline'],['Fill + stroke','stroke'],['Gradient','gradient'],['Long shadow','shadow'],['Extrusion','extrude'],['Repeat','repeat'],['Wave','wave'],['Arc','arc'],['Circular','circle'],['Stack','stack'],['Progressive glyphs','progressive']]},{type:'color',key:'elaccent',label:'Accent / stroke'},{...sl('elstroke','Outline weight',.005,.2,.005),show:S=>['outline','stroke','repeat'].includes(S.elstyle)},{...sl('elcopies','Copies',1,32,1),show:S=>['shadow','extrude','repeat'].includes(S.elstyle)},{...sl('elspread','Depth / spacing',0,1),show:S=>['shadow','extrude','repeat'].includes(S.elstyle)},{...sl('elangle','Direction',0,360,1),show:S=>['shadow','extrude','repeat'].includes(S.elstyle)},{...sl('elwave','Curvature',0,1),show:S=>['wave','arc'].includes(S.elstyle)},{...sl('elphase','Wave phase',0,1),show:S=>['wave','circle'].includes(S.elstyle)},{...sl('elradius','Circle radius',.5,6),show:S=>S.elstyle==='circle'},{...sl('elglyphscale','Scale progression',0,1),show:S=>S.elstyle==='progressive'},{...sl('elglyphturn','Rotation progression',-180,180,1),show:S=>S.elstyle==='progressive'}]);
    const note=H('p','note','Typography stays editable in GLV. Styled type is rendered as a raster layer in SVG, PDF and PSD to preserve appearance. Joining scripts use whole-line shaping rather than individual-character wave or arc.');host.appendChild(note);regs.push({sync(){note.hidden=!isT(S)}});
  }
  sec('Shape',isS,[{type:'chips',key:'elshape',items:TOOL.id==='galvure-lab-app'?[['Square','rect'],['Circle','ellipse'],['Rounded','rounded'],['Polygon','polygon'],['Star','star'],['Line','line'],['Arc','arc'],['Pie','pie']]:[['Square','rect'],['Circle','ellipse']]},{type:'color',key:'elcol',label:'Colour'},...(TOOL.id==='galvure-lab-app'?[{type:'slider',key:'elsides',label:'Sides / points',min:3,max:16,step:1,show:S=>['polygon','star'].includes(S.elshape)},{type:'slider',key:'elround',label:'Corner radius',min:0,max:.5,step:.01,show:S=>S.elshape==='rounded'},{type:'slider',key:'elinner',label:'Inner radius',min:.1,max:.9,step:.01,show:S=>S.elshape==='star'},{type:'slider',key:'elangle',label:'Sweep',min:1,max:360,step:1,show:S=>['arc','pie'].includes(S.elshape)},{type:'slider',key:'elstroke',label:'Stroke width',min:.005,max:.2,step:.005,show:S=>['line','arc'].includes(S.elshape)}]:[])]);
  sec('Picture / video',isM,[{type:'chips',key:'elfit',items:[['Fit','contain'],['Fill','cover']]},{type:'toggle',key:'elflip',label:'Mirror left / right'}])}

const elSel=()=>ELON&&!LY.proj&&S.ltype==='element';
function impBuild(){const b=$('impbody');b.innerHTML='';const g=H('div','impgrid');
  const mk=(lab,svg,fn)=>{const x=H('button','impb');x.type='button';x.innerHTML=svg+'<span>'+lab+'</span>';x.onclick=()=>{impClose();fn()};g.appendChild(x)};
  mk('Picture or video','<svg width="26" height="26" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12"/><circle cx="7.5" cy="8.5" r="1.3"/><path d="M3 14l4.5-4 3.5 3 2.5-2L17 14"/></svg>',()=>$('impf').click());
  mk('Text','<svg width="26" height="26" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h12M10 5v11"/></svg>',()=>lyAddEl('text',null,'Text'));
  mk('Shape','<svg width="26" height="26" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="12" height="12"/></svg>',()=>lyAddEl('shape',null,'Shape',{elshape:'rect'}));
  mk('Circle','<svg width="26" height="26" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="6.5"/></svg>',()=>lyAddEl('shape',null,'Circle',{elshape:'ellipse'}));
  mk('Webcam','<svg width="26" height="26" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="9" r="5"/><circle cx="10" cy="9" r="1.8"/><path d="M6 17h8"/></svg>',lyAddCam);
  b.appendChild(g);
  if(ST.samples&&ST.samples.length){b.appendChild(H('div','grp','Samples'));const t=H('div','tiles');t.style.gridTemplateColumns='repeat(5,1fr)';
    ST.samples.forEach((sm,i)=>{const x=H('button','tile'),th=H('canvas','th');th.width=th.height=120;x.type='button';x.style.setProperty('--i',i);x.setAttribute('aria-label',sm.label);try{sm.draw(th.getContext('2d'),120,120,S)}catch(e){}x.append(th,H('em','',sm.label));x.onclick=()=>{impClose();lyAddSample(sm.id)};t.appendChild(x)});b.appendChild(t)}
  b.appendChild(H('p','note','You can also drop files on the preview or paste them. Several pictures, videos and texts can sit in one project, up to 60 seconds. Nothing is uploaded.'))}

/* ---------- export ---------- */
const FMT={png:{anim:0,alpha:1,mime:'image/png',ext:'png',lab:'Image'},jpg:{anim:0,alpha:0,mime:'image/jpeg',ext:'jpg',lab:'Image'},webp:{anim:0,alpha:1,mime:'image/webp',ext:'webp',lab:'Image'},
  gif:{anim:1,alpha:1,ext:'gif',lab:'Animated'},webm:{anim:1,alpha:0,ext:'webm',lab:'Video'},mp4:{anim:1,alpha:0,ext:'mp4',lab:'Video'},zip:{anim:1,alpha:1,ext:'zip',lab:'PNG frames'},
  psd:{anim:0,alpha:1,ext:'psd',lab:'Layers',other:1},pdf:{anim:0,alpha:0,ext:'pdf',lab:'Document',other:1},ai:{anim:0,alpha:0,ext:'ai',lab:'Illustrator',other:1},svg:{anim:0,alpha:1,ext:'svg',lab:'Vector file',other:1},glv:{anim:0,alpha:1,ext:'glv',lab:'Project',other:1}};
const RATIOS=TOOL.ratios||{'1:1':[1,1],'4:5':[4,5],'16:9':[16,9],'9:16':[9,16]};
const EX={fmt:'png',bg:true,ratio:Object.keys(RATIOS)[0],size:2000};
const pvLab=()=>PV.m==='auto'?'Auto':PV.m===1?'Full':'1/'+Math.round(1/PV.m);
const mp4OK=typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported('video/mp4');
const webmOK=typeof MediaRecorder!=='undefined'&&['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].some(t=>MediaRecorder.isTypeSupported(t));
const fm=$('fmts');
Object.entries(FMT).forEach(([k,f],i)=>{const b=H('button','tile');b.type='button';b.dataset.id=k;b.style.setProperty('--i',i);b.innerHTML='<b>'+k.toUpperCase()+'</b><em>'+f.lab+'</em>';
  if((k==='webm'&&!webmOK)||(k==='mp4'&&!mp4OK)){b.disabled=true;b.title='This browser cannot record '+k.toUpperCase()}
  b.onclick=()=>{EX.fmt=k;if(f.anim&&EX.size>1080&&EX.size!==3840)EX.size=1080;syncExport()};fm.appendChild(b)});
for(const k of Object.keys(RATIOS)){const b=H('button','chip',k);b.type='button';b.dataset.v=k;b.onclick=()=>{EX.ratio=k;syncExport()};$('ratios').appendChild(b)}
for(const v of [720,1080,2000,3840]){const b=H('button','chip',v===3840?'4K':String(v));b.type='button';b.dataset.v=v;b.onclick=()=>{EX.size=v;syncExport()};$('sizes').appendChild(b)}
document.querySelectorAll('#bgopt .chip').forEach(b=>b.onclick=()=>{EX.bg=b.dataset.v==='1';syncExport()});
const sizeCap=()=>FMT[EX.fmt].anim?({gif:1080,zip:2160,webm:3840,mp4:3840}[EX.fmt]):4096;
const effSize=()=>{let z=Math.min(EX.size,sizeCap());if(EX.fmt==='mp4'){const [a,b]=RATIOS[EX.ratio];z=Math.min(z,Math.floor(Math.sqrt(8847360*Math.max(a,b)/Math.min(a,b))))}return z};
const dims=size=>{const [a,b]=RATIOS[EX.ratio];const k=size/Math.max(a,b);return [Math.round(a*k)&~1,Math.round(b*k)&~1]};
function syncExport(){if(ST&&fitView.r!==EX.ratio)fitView();const f=FMT[EX.fmt];if(!f.alpha)EX.bg=true;
  press(fm,b=>b.dataset.id===EX.fmt);
  document.querySelectorAll('#bgopt .chip').forEach(b=>{b.setAttribute('aria-pressed',(b.dataset.v==='1')===EX.bg);if(b.dataset.v==='0')b.disabled=!f.alpha});
  document.querySelectorAll('#ratios .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===EX.ratio));
  document.querySelectorAll('#sizes .chip').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.v===EX.size);b.disabled=+b.dataset.v>sizeCap()&&+b.dataset.v!==720});
  $('vidsec').style.display=f.anim?'block':'none';
  const [W,H2]=dims(effSize());$('savelab').innerHTML='Save '+EX.fmt.toUpperCase()+' <small style="font-weight:400;opacity:.7;margin-left:6px">'+W+'×'+H2+(f.anim?' · '+(TL.tout-TL.tin).toFixed(1)+' s':'')+'</small>'}
const BGS={ink:['#1E232B','#0B0D10'],red:['#B20D05','#740700'],white:['#ffffff','#C4C8CB']};
function bgFill(x,w,h){const g=x.createRadialGradient(w/2,h*.42,0,w/2,h*.42,Math.max(w,h)*.75);
  const cm=S.bg==='custom'?[S.bgc,mix(S.bgc,'#000000',.45)]:BGS[S.bg]||BGS.ink;g.addColorStop(0,cm[0]);g.addColorStop(1,cm[1]);x.fillStyle=g;x.fillRect(0,0,w,h)}
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const fname=ext=>TOOL.filePrefix+'EN_'+ext.toUpperCase()+'_v1_DRAFT.'+ext;
const nextTick=()=>new Promise(r=>setTimeout(r,0));
const exo=document.createElement('canvas'),exx=exo.getContext('2d',{willReadFrequently:true}),tcv=document.createElement('canvas');
async function shot(W,H2,t,withBg){await drawToA(tcv,W,H2,t);exo.width=W;exo.height=H2;exx.clearRect(0,0,W,H2);if(withBg)bgFill(exx,W,H2);exx.drawImage(tcv,0,0,W,H2)}
const blobOf=(c,mime,q)=>new Promise(r=>c.toBlob(r,mime,q));
let busy=false;
const prep=async t=>{if(ELON){await seekEls(t);return}if(!TOOL.beforeFrame)return null;if(!LY.on)return TOOL.beforeFrame(t,S);const ls=lyStates(t);return TOOL.beforeFrame(t,ls.length?ls[0].st:S)};
const timeFor=frac=>hasKF()?TL.tin+frac*(TL.tout-TL.tin):frac*LOOP;
function poseAt(frac){if(TL.kf.length)applyPose(evalKF(TL.tin+frac*(TL.tout-TL.tin)));return timeFor(frac)}
const nFrames=(fps,cap)=>Math.max(2,Math.min(cap,Math.round((TL.tout-TL.tin)*fps)));
/* ---- interchange: project file, PSD, PDF/AI, SVG ---- */
const PROJ_EXT='glv';
function projFile(){const o=projPack();o._format='galvure-project';o._v=1;o._saved=new Date().toISOString();o._app=TOOL.title||TOOL.id;return o}
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
/* ---- editable scene export: live text, vector shapes, separate layers ---- */
const cssBl=b=>b==='source-over'?'normal':b==='lighter'?'plus-lighter':b;
const pdfBl=b=>({'source-over':'Normal',lighter:'Normal'})[b]||b.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join('');
const hexRGB=h=>{h=String(h||'#fff').replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');const n=parseInt(h,16)||0;return[(n>>16)&255,(n>>8)&255,n&255]};
function elGeom(L,st,W,H2,t){const m=Math.min(W,H2),g={cx:W*st.elx,cy:H2*st.ely,rot:st.elr||0,flip:!!st.elflip,col:st.elcol||'#FFFFFF'};
  if(st.elk==='text'){const fs=m*.12*st.els,custom=TOOL.id==='galvure-lab-app'&&TYPE_KEYS.some(k=>(st[k]??ELDEF[k])!==ELDEF[k]);if(custom){const c=document.createElement('canvas');c.width=W;c.height=H2;elDraw(c.getContext('2d'),L,st,W,H2,t);return {k:'fx',cv:c,col:g.col}}return Object.assign(g,{k:'text',fs,bold:!!st.elbold,lines:String(st.eltext||'').split('\n')})}
  if(st.elk==='shape'){if(!['rect','ellipse'].includes(st.elshape)){const c=document.createElement('canvas');c.width=W;c.height=H2;elDraw(c.getContext('2d'),L,st,W,H2,t);return{k:'fx',cv:c,col:g.col}}return Object.assign(g,{k:'shape',s:m*.4*st.els,sh:st.elshape})}
  if(L.media){const d=L.media.at(t-L.a),sw=d&&(d.videoWidth||d.naturalWidth||d.width),sh=d&&(d.videoHeight||d.naturalHeight||d.height);if(!sw||!sh)return null;
    const f=(st.elfit==='cover'?Math.max(W/sw,H2/sh):Math.min(W/sw,H2/sh))*st.els,k=Math.min(1,2400/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);c.getContext('2d').drawImage(d,0,0,c.width,c.height);
    return Object.assign(g,{k:'pic',cv:c,dw:sw*f,dh:sh*f})}
  return null}
async function sceneAt(t,W,H2,bg){const items=[],mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H2;return c};
  if(bg){const c=mk();bgFill(c.getContext('2d'),W,H2);items.push({k:'bg',name:'Background',cv:c,op:1,bl:'source-over'})}
  if(!ELON){const c=mk();c.getContext('2d').drawImage(tcv,0,0,W,H2);items.push({k:'fx',name:'Final look',cv:c,op:1,bl:'source-over',eff:1});return items}
  const ls=lyStates(t);
  for(let i=0;i<ls.length;i++){const {L,st}=ls[i];
    if(st.ltype==='element'){const g=elGeom(L,st,W,H2,t);if(g)items.push(Object.assign(g,{name:L.name,op:L.op,bl:L.bl}))}
    else{const c=mk();await lyComposeA(c,c.getContext('2d'),W,H2,t,ls.slice(0,i+1));items.push({k:'fx',name:L.name,cv:c,op:1,bl:'source-over',eff:1})}}
  items.forEach((it,i)=>{it.hidden=it.k!=='bg'&&items.slice(i+1).some(q=>q.eff)});return items}
const xesc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function svgScene(items,W,H2){let o='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="'+W+'" height="'+H2+'" viewBox="0 0 '+W+' '+H2+'">\n';
  items.forEach((it,i)=>{const st=[];if(it.hidden)st.push('display:none');if(it.bl&&it.bl!=='source-over')st.push('mix-blend-mode:'+cssBl(it.bl));
    o+='<g id="layer'+(i+1)+'" inkscape:groupmode="layer" inkscape:label="'+xesc(it.name)+'"'+(it.op<1?' opacity="'+it.op+'"':'')+(st.length?' style="'+st.join(';')+'"':'')+'>';
    const tf=it.k==='bg'||it.k==='fx'?'':' transform="translate('+it.cx.toFixed(2)+' '+it.cy.toFixed(2)+') rotate('+it.rot+')'+(it.flip?' scale(-1 1)':'')+'"';
    if(it.k==='bg'||it.k==='fx')o+='<image width="'+W+'" height="'+H2+'" href="'+it.cv.toDataURL('image/png')+'" xlink:href="'+it.cv.toDataURL('image/png')+'"/>';
    else if(it.k==='pic'){const u=it.cv.toDataURL('image/png');o+='<image'+tf+' x="'+(-it.dw/2).toFixed(2)+'" y="'+(-it.dh/2).toFixed(2)+'" width="'+it.dw.toFixed(2)+'" height="'+it.dh.toFixed(2)+'" preserveAspectRatio="none" href="'+u+'" xlink:href="'+u+'"/>'}
    else if(it.k==='shape')o+=it.sh==='ellipse'?'<circle'+tf+' r="'+(it.s/2).toFixed(2)+'" fill="'+it.col+'"/>':'<rect'+tf+' x="'+(-it.s/2).toFixed(2)+'" y="'+(-it.s/2).toFixed(2)+'" width="'+it.s.toFixed(2)+'" height="'+it.s.toFixed(2)+'" fill="'+it.col+'"/>';
    else if(it.k==='text'){const n=it.lines.length;o+='<text'+tf+' font-family="Archivo, Helvetica, Arial, sans-serif" font-weight="'+(it.bold?700:400)+'" font-size="'+it.fs.toFixed(2)+'" fill="'+it.col+'" text-anchor="middle">'+it.lines.map((ln,j)=>'<tspan x="0" y="'+(((j-(n-1)/2)*it.fs*1.15)+it.fs*.35).toFixed(2)+'">'+xesc(ln)+'</tspan>').join('')+'</text>'}
    o+='</g>\n'});return o+'</svg>'}
async function deflate(u8){const cs=new CompressionStream('deflate'),w=cs.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(cs.readable).arrayBuffer())}
async function pdfScene(items,W,H2){const enc=new TextEncoder(),O=[null,null,null,null],f=n=>(+n).toFixed(3);
  const ob=(dict,stream)=>{O.push({dict,stream});return O.length-1};
  const pstr=s=>'('+Array.from(String(s)).map(c=>c.charCodeAt(0)<256&&c.charCodeAt(0)>=32?c:'?').join('').replace(/([()\\])/g,'\\$1')+')';
  const F1=ob('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding'),F2=ob('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding');
  const imgObj=async cv=>{const w=cv.width,h=cv.height,d=cv.getContext('2d').getImageData(0,0,w,h).data,rgb=new Uint8Array(w*h*3),a=new Uint8Array(w*h);let hasA=false;
    for(let i=0,j=0,k=0;i<d.length;i+=4,j+=3,k++){rgb[j]=d[i];rgb[j+1]=d[i+1];rgb[j+2]=d[i+2];a[k]=d[i+3];if(d[i+3]!==255)hasA=true}
    let sm='';if(hasA){const z=await deflate(a);sm=' /SMask '+ob('<</Type/XObject/Subtype/Image/Width '+w+'/Height '+h+'/ColorSpace/DeviceGray/BitsPerComponent 8/Filter/FlateDecode',z)+' 0 R'}
    const z=await deflate(rgb);return ob('<</Type/XObject/Subtype/Image/Width '+w+'/Height '+h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode'+sm,z)};
  const cm=document.createElement('canvas').getContext('2d');let cs='1 0 0 -1 0 '+H2+' cm\n',xo='',gs='',pr='',ocgs=[],off=[];
  for(let i=0;i<items.length;i++){const it=items[i],ocg=ob('<</Type/OCG/Name'+pstr(it.name));ocgs.push(ocg);if(it.hidden)off.push(ocg);
    pr+='/L'+i+' '+ocg+' 0 R ';gs+='/G'+i+' <</ca '+it.op+'/CA '+it.op+'/BM/'+pdfBl(it.bl||'source-over')+'>> ';
    cs+='/OC /L'+i+' BDC q /G'+i+' gs\n';
    if(it.k==='bg'||it.k==='fx'||it.k==='pic'){const n=await imgObj(it.cv);xo+='/I'+i+' '+n+' 0 R ';
      if(it.k==='pic'){const c=Math.cos(it.rot*Math.PI/180),s=Math.sin(it.rot*Math.PI/180);cs+=[f(c),f(s),f(-s),f(c),f(it.cx),f(it.cy)].join(' ')+' cm '+(it.flip?'-1 0 0 1 0 0 cm ':'')+[f(it.dw),0,0,f(-it.dh),f(-it.dw/2),f(it.dh/2)].join(' ')+' cm /I'+i+' Do\n'}
      else cs+=W+' 0 0 -'+H2+' 0 '+H2+' cm /I'+i+' Do\n'}
    else{const [r,g,b]=hexRGB(it.col).map(v=>f(v/255)),c=Math.cos(it.rot*Math.PI/180),s=Math.sin(it.rot*Math.PI/180);
      if(it.k==='shape'){cs+=r+' '+g+' '+b+' rg '+[f(c),f(s),f(-s),f(c),f(it.cx),f(it.cy)].join(' ')+' cm\n';const h=it.s/2;
        if(it.sh==='ellipse'){const k=.5523*h;cs+=f(h)+' 0 m '+f(h)+' '+f(k)+' '+f(k)+' '+f(h)+' 0 '+f(h)+' c '+f(-k)+' '+f(h)+' '+f(-h)+' '+f(k)+' '+f(-h)+' 0 c '+f(-h)+' '+f(-k)+' '+f(-k)+' '+f(-h)+' 0 '+f(-h)+' c '+f(k)+' '+f(-h)+' '+f(h)+' '+f(-k)+' '+f(h)+' 0 c f\n'}
        else cs+=f(-h)+' '+f(-h)+' '+f(it.s)+' '+f(it.s)+' re f\n'}
      else{cm.font=(it.bold?'bold ':'')+it.fs+'px Helvetica, Arial, sans-serif';const n=it.lines.length;
        it.lines.forEach((ln,j)=>{const w=cm.measureText(ln).width,dy=(j-(n-1)/2)*it.fs*1.15+it.fs*.35,dx=it.flip?w/2:-w/2,px=it.cx+dx*c-dy*s,py=it.cy+dx*s+dy*c,sg=it.flip?-1:1;
          cs+='BT /F'+(it.bold?2:1)+' '+f(it.fs)+' Tf '+r+' '+g+' '+b+' rg '+[f(sg*c),f(sg*s),f(s),f(-c),f(px),f(py)].join(' ')+' Tm '+pstr(ln)+' Tj ET\n'})}}
    cs+='Q EMC\n'}
  const cn=ob('<<',await deflate(enc.encode(cs)));O[cn].dict='<</Filter/FlateDecode';
  O[1]={dict:'<</Type/Catalog/Pages 2 0 R/OCProperties<</OCGs['+ocgs.map(n=>n+' 0 R').join(' ')+']/D<</Order['+ocgs.slice().reverse().map(n=>n+' 0 R').join(' ')+']/OFF['+off.map(n=>n+' 0 R').join(' ')+']>>>>'};
  O[2]={dict:'<</Type/Pages/Kids[3 0 R]/Count 1'};
  O[3]={dict:'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+W+' '+H2+']/Contents '+cn+' 0 R/Resources<</Font<</F1 '+F1+' 0 R/F2 '+F2+' 0 R>>/XObject<<'+xo+'>>/ExtGState<<'+gs+'>>/Properties<<'+pr+'>>>>'};
  const parts=[],offs=[];let len=0;const put=x=>{const u=typeof x==='string'?enc.encode(x):x;parts.push(u);len+=u.length};put('%PDF-1.5\n');
  for(let n=1;n<O.length;n++){const o=O[n];offs[n]=len;put(n+' 0 obj\n'+o.dict+(o.stream?'/Length '+o.stream.length+'>>\nstream\n':'>>'));if(o.stream){put(o.stream);put('\nendstream')}put('\nendobj\n')}
  const x0=len;put('xref\n0 '+O.length+'\n0000000000 65535 f \n');for(let n=1;n<O.length;n++)put(String(offs[n]).padStart(10,'0')+' 00000 n \n');
  put('trailer\n<</Size '+O.length+'/Root 1 0 R>>\nstartxref\n'+x0+'\n%%EOF');const out=new Uint8Array(len);let p=0;parts.forEach(u=>{out.set(u,p);p+=u.length});return out}
const psdBl=b=>({'source-over':'normal',lighter:'linear dodge','color-dodge':'color dodge','color-burn':'color burn','hard-light':'hard light','soft-light':'soft light'})[b]||b;
function psdScene(items,W,H2){const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H2;return c},kids=[];
  for(const it of items){const o={name:it.name,opacity:it.op,hidden:!!it.hidden,blendMode:psdBl(it.bl||'source-over')};let c;
    if(it.cv&&it.k!=='pic')c=it.cv;else{c=mk();const x=c.getContext('2d');x.save();x.translate(it.cx,it.cy);x.rotate(it.rot*Math.PI/180);if(it.flip)x.scale(-1,1);
      if(it.k==='pic')x.drawImage(it.cv,-it.dw/2,-it.dh/2,it.dw,it.dh);
      else if(it.k==='shape'){x.fillStyle=it.col;x.beginPath();if(it.sh==='ellipse')x.arc(0,0,it.s/2,0,7);else x.rect(-it.s/2,-it.s/2,it.s,it.s);x.fill()}
      else{x.font=(it.bold?'700 ':'400 ')+it.fs+'px Archivo,Helvetica,Arial,sans-serif';x.fillStyle=it.col;x.textAlign='center';x.textBaseline='middle';it.lines.forEach((ln,j)=>x.fillText(ln,0,(j-(it.lines.length-1)/2)*it.fs*1.15))}x.restore()}
    o.canvas=c;const [r,g,b]=hexRGB(it.col);
    if(it.k==='text'&&!it.flip){const th=it.rot*Math.PI/180,cs=Math.cos(th),sn=Math.sin(th),dy=-(it.lines.length-1)/2*it.fs*1.15+it.fs*.35;
      o.text={text:it.lines.join('\r'),transform:[cs,sn,-sn,cs,it.cx-dy*sn,it.cy+dy*cs],style:{font:{name:it.bold?'Arial-BoldMT':'ArialMT'},fontSize:it.fs,fillColor:{r,g,b}},paragraphStyle:{justification:'center'}}}
    if(it.k==='shape'){const th=it.rot*Math.PI/180,cs=Math.cos(th),sn=Math.sin(th),h=it.s/2,P=(x,y)=>[it.cx+x*cs-y*sn,it.cy+x*sn+y*cs],kn=[];
      if(it.sh==='ellipse'){const k=.5523*h,q=[[h,0,0,-k,0,k],[0,h,k,0,-k,0],[-h,0,0,k,0,-k],[0,-h,-k,0,k,0]];q.forEach(a=>{const A=P(a[0],a[1]),I=P(a[0]+a[2],a[1]+a[3]),Ou=P(a[0]+a[4],a[1]+a[5]);kn.push({linked:true,points:[...I,...A,...Ou]})})}
      else[[-h,-h],[h,-h],[h,h],[-h,h]].forEach(a=>{const A=P(a[0],a[1]);kn.push({linked:true,points:[...A,...A,...A]})});
      o.vectorFill={type:'color',color:{r,g,b}};o.vectorMask={paths:[{open:false,knots:kn}]}}
    kids.push(o)}return kids}
async function embedVideos(){let skipped=0;for(const L of LY.list){const m=L.media;if(m&&m.kind==='video'&&m.file&&!m.dataURL){if(m.file.size>150e6){skipped++;continue}m.dataURL=await new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(m.file)})}}return skipped}
async function exportOther(fmt,W,H2,bg){const t=(hasKF()||TL.live)?TL.head:clock%LOOP;
  if(fmt==='glv'){say('Packing project…');const sk=await embedVideos();dl(new Blob([JSON.stringify(projFile())],{type:'application/json'}),(PRJ&&PRJ.name?PRJ.name.replace(/[^\w\- ]+/g,''):'project')+'.'+PROJ_EXT);say(sk?'Saved. '+sk+' video over 150 MB was left out.':'Saved project file.',!!sk);return}
  await prep(t);await shot(W,H2,t,bg);const items=await sceneAt(t,W,H2,bg),nl=items.length;
  if(fmt==='pdf'||fmt==='ai'){const u8=await pdfScene(items,W,H2);dl(new Blob([u8],{type:fmt==='ai'?'application/illustrator':'application/pdf'}),fname(fmt));say('Saved '+fmt.toUpperCase()+' '+W+'×'+H2+', '+nl+' layers.')}
  else if(fmt==='svg'){dl(new Blob([svgScene(items,W,H2)],{type:'image/svg+xml'}),fname('svg'));say('Saved SVG '+W+'×'+H2+', '+nl+' layers.')}
  else if(fmt==='psd'){await loadScript('lib/ag-psd.js');const kids=psdScene(items,W,H2);const buf=agPsd.writePsd({width:W,height:H2,children:kids},{generateThumbnail:false});dl(new Blob([buf],{type:'image/vnd.adobe.photoshop'}),fname('psd'));say('Saved PSD with '+kids.length+' layers.')}}
async function openProjectFile(f,name){const o=JSON.parse(await f.text());if(o._tool&&o._tool!==TOOL.id)throw new Error('This project was made in a different tool.');await startProject(o,name||f.name.replace(/\.(glv|galvure|json)$/i,''))}
async function psdToLayers(f){await loadScript('lib/ag-psd.js');const psd=agPsd.readPsd(await f.arrayBuffer(),{skipThumbnail:true,useImageData:false}),flat=[];
  const walk=(ls,hid)=>(ls||[]).forEach(l=>{const h=hid||l.hidden;if(l.children)walk(l.children,h);else if(l.canvas&&!h&&l.canvas.width>0)flat.push(l)});walk(psd.children);
  if(!flat.length&&psd.canvas)flat.push({name:f.name.replace(/\.[^.]+$/,''),canvas:psd.canvas,left:0,top:0,opacity:1});if(!flat.length)throw new Error('This PSD has no visible pixel layers.');
  const asp=psd.width/psd.height;let best=Object.keys(RATIOS)[0],bd=9;for(const k of Object.keys(RATIOS)){const[a,b]=RATIOS[k],d=Math.abs(Math.log(a/b/asp));if(d<bd){bd=d;best=k}}EX.ratio=best;const[ra,rb]=RATIOS[best];
  for(const l of flat){const sw=l.canvas.width,sh=l.canvas.height,m=MEDIA.canvasMedia(l.canvas,l.name||'Layer'),c=l.canvas;try{m.dataURL=c.toDataURL('image/png')}catch(e){}
    const L=lyAddEl('media',m,l.name||'Layer');
    S.elx=(l.left+sw/2)/psd.width;S.ely=(l.top+sh/2)/psd.height;S.els=(sw/psd.width)*ra/(Math.min(ra/sw,rb/sh)*sw);L.op=l.opacity==null?1:l.opacity;lySave(L)}
  syncExport();fitView();renderLayers();say('Opened '+flat.length+' PSD layers.')}
async function exportRun(){
  if(busy)return;busy=true;EXC.cancel=false;document.body.classList.add('exporting');$('savebtn').disabled=true;rec=true;const f=FMT[EX.fmt],bg=EX.bg||!f.alpha;const snap=JSON.parse(JSON.stringify(S));TL.playing=false;
  try{
    const [W,H2]=dims(effSize());
    if(f.other){await exportOther(EX.fmt,W,H2,bg)}
    else if(!f.anim){const t0_=(hasKF()||TL.live)?TL.head:clock%LOOP;await prep(t0_);await shot(W,H2,t0_,bg);
      const blob=await blobOf(exo,f.mime,.95);dl(blob,fname(f.ext));say('Saved '+EX.fmt.toUpperCase()+' '+W+'×'+H2+(bg?'':' (no background)')+'.')}
    else if(EX.fmt==='gif'){const fps=Math.min(TL.fps,20),N=nFrames(fps,150),frames=[];
      for(let i=0;i<N;i++){const t=poseAt(hasKF()?i/(N-1):i/N);await prep(t);await shot(W,H2,t,bg);frames.push(exx.getImageData(0,0,W,H2).data);say('Frame '+(i+1)+' of '+N+'… (Esc cancels)');await nextTick();if(EXC.cancel)throw new Error('cancelled')}
      say('Building GIF…');await nextTick();dl(new Blob([gifEncode(frames,W,H2,Math.round(100/fps),!bg,TL.gifloop)],{type:'image/gif'}),fname('gif'));say('Saved GIF '+W+'×'+H2+', '+N+' frames'+(bg?'':', transparent')+'.')}
    else if(EX.fmt==='zip'){const N=nFrames(TL.fps,300),files=[];
      for(let i=0;i<N;i++){const t=poseAt(hasKF()?i/(N-1):i/N);await prep(t);await shot(W,H2,t,bg);const bl=await blobOf(exo,'image/png');files.push(['frame_'+String(i+1).padStart(4,'0')+'.png',new Uint8Array(await bl.arrayBuffer())]);say('Frame '+(i+1)+' of '+N+'… (Esc cancels)');await nextTick();if(EXC.cancel)throw new Error('cancelled')}
      dl(new Blob([zipStore(files)],{type:'application/zip'}),fname('zip'));say('Saved '+N+' PNG frames '+W+'×'+H2+(bg?'':', transparent')+'.')}
    else{
      const mt=EX.fmt==='mp4'?(()=>{const c=Math.max(W,H2)>1920?['avc1.640033','avc1.42E01E']:['avc1.42E01E'];const k=c.find(q=>MediaRecorder.isTypeSupported('video/mp4;codecs='+q));return k?'video/mp4;codecs='+k:'video/mp4'})():['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
      exo.width=W;exo.height=H2;
      const rc=new MediaRecorder(exo.captureStream(TL.fps),{mimeType:mt,videoBitsPerSecond:Math.min(40e6,Math.round(W*H2*({good:4,high:8,max:16}[TL.q])*TL.fps/30))}),ch=[];rc.ondataavailable=e=>ch.push(e.data);
      const done=new Promise(r=>rc.onstop=r);if(TOOL.recordStart)await TOOL.recordStart(S);if(ELON)await elStart();rc.start();const T=(TL.tout-TL.tin)*1000,s0=performance.now();
      await new Promise(res=>{(function step(){if(EXC.cancel){res();return}const e=Math.min(performance.now()-s0,T)/T,t=poseAt(e);drawTo(tcv,W,H2,t);exx.clearRect(0,0,W,H2);bgFill(exx,W,H2);exx.drawImage(tcv,0,0,W,H2);say('Recording… '+Math.round(e*100)+'% (Esc cancels)');if(e<1)requestAnimationFrame(step);else res()})()});
      rc.stop();await done;if(EXC.cancel)throw new Error('cancelled');dl(new Blob(ch,{type:EX.fmt==='mp4'?'video/mp4':'video/webm'}),fname(f.ext));say('Saved '+EX.fmt.toUpperCase()+' '+W+'×'+H2+', '+(TL.tout-TL.tin).toFixed(1)+' s.')}
  }catch(err){if(err&&err.message==='cancelled')say('Export cancelled. Nothing was saved.');else say('Export failed: '+(err&&err.message||err)+' Try a smaller size or another format.',1)}
  finally{document.body.classList.remove('exporting');Object.assign(S,snap);if(TOOL.afterExport)TOOL.afterExport(S);if(ELON)elStop();rec=false;busy=false;$('savebtn').disabled=false;refresh()}}
$('savebtn').onclick=()=>{if(ST)exClose();exportRun()};$('tosave').onclick=()=>ST?exOpen():showTab('save');
/* ---- GIF encoder (median-cut palette, LZW) ---- */
function gifEncode(frames,W,H2,delay,transparent,loop=true){
  const samples=[];const step=Math.max(1,Math.floor(frames.length*W*H2/60000));
  for(const d of frames)for(let i=0;i<d.length;i+=4*step)if(!transparent||d[i+3]>127)samples.push([d[i],d[i+1],d[i+2]]);
  const pal=medianCut(samples,255);while(pal.length<256)pal.push([0,0,0]);const TI=255;
  const cache=new Map();const idxOf=(r,g,b)=>{const k=(r>>3)<<10|(g>>3)<<5|(b>>3);let v=cache.get(k);if(v===undefined){let best=1e9;v=0;for(let i=0;i<255;i++){const p=pal[i],dr=p[0]-r,dg=p[1]-g,db=p[2]-b,dd=dr*dr+dg*dg+db*db;if(dd<best){best=dd;v=i}}cache.set(k,v)}return v};
  const out=[];const w16=n=>out.push(n&255,n>>8&255);
  out.push(...[71,73,70,56,57,97]);w16(W);w16(H2);out.push(0xF7,0,0);for(const p of pal)out.push(p[0],p[1],p[2]);
  if(loop)out.push(0x21,0xFF,11,...[...'NETSCAPE2.0'].map(c=>c.charCodeAt(0)),3,1,0,0,0);
  for(const d of frames){out.push(0x21,0xF9,4,transparent?(2<<2|1):(1<<2),delay&255,delay>>8,TI,0);
    out.push(0x2C);w16(0);w16(0);w16(W);w16(H2);out.push(0,8);
    const ix=new Uint8Array(W*H2);for(let i=0,j=0;j<ix.length;i+=4,j++)ix[j]=(transparent&&d[i+3]<128)?TI:idxOf(d[i],d[i+1],d[i+2]);
    const data=lzw(ix);for(let i=0;i<data.length;i+=255){const n=Math.min(255,data.length-i);out.push(n);for(let k=0;k<n;k++)out.push(data[i+k])}out.push(0)}
  out.push(0x3B);return new Uint8Array(out)}
function medianCut(px,n){let boxes=[px];while(boxes.length<n){let bi=-1,br=-1,ax=0;
    boxes.forEach((b,i)=>{if(b.length<2)return;for(let c=0;c<3;c++){let lo=255,hi=0;for(const p of b){if(p[c]<lo)lo=p[c];if(p[c]>hi)hi=p[c]}if(hi-lo>br){br=hi-lo;bi=i;ax=c}}});
    if(bi<0||br<=0)break;const b=boxes[bi].sort((p,q)=>p[ax]-q[ax]),h=b.length>>1;boxes.splice(bi,1,b.slice(0,h),b.slice(h))}
  return boxes.map(b=>{let r=0,g=0,bl=0;for(const p of b){r+=p[0];g+=p[1];bl+=p[2]}const k=b.length||1;return [Math.round(r/k),Math.round(g/k),Math.round(bl/k)]})}
function lzw(ix){const MC=8,CLR=256,EOI=257;const out=[];let cur=0,nb=0,size=MC+1,next=EOI+1,dict=new Map();
  const emit=c=>{cur|=c<<nb;nb+=size;while(nb>=8){out.push(cur&255);cur>>>=8;nb-=8}};
  emit(CLR);let pre=ix[0];
  for(let i=1;i<ix.length;i++){const k=ix[i],key=pre<<8|k,v=dict.get(key);
    if(v!==undefined){pre=v}else{emit(pre);
      if(next<4096){dict.set(key,next++);if(next>(1<<size)&&size<12)size++}
      else{emit(CLR);dict=new Map();next=EOI+1;size=MC+1}
      pre=k}}
  emit(pre);emit(EOI);if(nb>0)out.push(cur&255);return out}
/* ---- ZIP (stored, no compression) ---- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zipStore(files){const parts=[],cen=[];let off=0;const enc=new TextEncoder();
  const le=(n,b)=>{const a=[];for(let i=0;i<b;i++)a.push(n>>>(8*i)&255);return a};
  for(const [name,data] of files){const nm=enc.encode(name),crc=crc32(data);
    const lh=new Uint8Array([...le(0x04034b50,4),...le(20,2),...le(0,2),...le(0,2),...le(0,2),...le(0x21,2),...le(crc,4),...le(data.length,4),...le(data.length,4),...le(nm.length,2),...le(0,2),...nm]);
    parts.push(lh,data);
    cen.push(new Uint8Array([...le(0x02014b50,4),...le(20,2),...le(20,2),...le(0,2),...le(0,2),...le(0,2),...le(0x21,2),...le(crc,4),...le(data.length,4),...le(data.length,4),...le(nm.length,2),...le(0,2),...le(0,2),...le(0,2),...le(0,2),...le(0,4),...le(off,4),...nm]));
    off+=lh.length+data.length}
  const cs=cen.reduce((a,c)=>a+c.length,0);
  const end=new Uint8Array([...le(0x06054b50,4),...le(0,2),...le(0,2),...le(files.length,2),...le(files.length,2),...le(cs,4),...le(off,4),...le(0,2)]);
  return new Blob([...parts,...cen,end])}
/* ---------- save / open look, my looks (custom presets) ---------- */
const lookKeys=()=>Object.keys(TOOL.state).filter(k=>!(TOOL.noLook||[]).includes(k)).concat(['bg','bgc']);
const lookOf=keys=>{const o={};keys.forEach(k=>o[k]=JSON.parse(JSON.stringify(S[k]??null)));return o};
function applyLook(o,keys){keys.forEach(k=>{if(o[k]!=null)S[k]=JSON.parse(JSON.stringify(o[k]))});if(TOOL.onChange)TOOL.onChange(null,S);refresh()}
$('save').onclick=async()=>{await embedVideos();dl(new Blob([JSON.stringify(projFile())],{type:'application/json'}),TOOL.filePrefix+'look.'+PROJ_EXT)};
$('load').onclick=()=>$('loadf').click();
$('loadf').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;f.text().then(async t=>{try{const o=JSON.parse(t);if(o._tool&&o._tool!==TOOL.id)throw 0;await projOpen(o);say('Opened.')}catch(x){say('That is not a look file for this tool.',1)}})};
const PK_=TOOL.presetKeys||Object.keys(TOOL.state).filter(k=>!(TOOL.noLook||[]).includes(k)&&!['bg','bgc'].includes(k));
let MINE=store.get('looks',[]);const mineBox=$('mine');
const persistMine=()=>{if(!store.set('looks',MINE))say('This browser would not keep the look. Use Save look under Export.',1)};
function thumbOf(state){const c=document.createElement('canvas');c.className='th';c.width=c.height=96;const keep=JSON.parse(JSON.stringify(S));Object.assign(S,state);LY.solo=true;try{const t=document.createElement('canvas');drawTo(t,96,96,LOOP*.25);const x=c.getContext('2d');bgFill(x,96,96);x.drawImage(t,0,0)}catch(e){}LY.solo=false;Object.assign(S,keep);return c}
function renderMine(){mineBox.innerHTML='';
  MINE.forEach((f,i)=>{const b=H('div','tile');b.setAttribute('role','button');b.tabIndex=0;b.style.setProperty('--i',i);b.setAttribute('aria-label',f.name);
    const x=H('button','x','×');x.type='button';x.title='Remove';x.setAttribute('aria-label','Remove '+f.name);x.onclick=ev=>{ev.stopPropagation();MINE.splice(i,1);persistMine();renderMine()};
    const em=H('em','',f.name);em.title='Double-click to rename';em.ondblclick=ev=>{ev.stopPropagation();const i2=H('input');i2.type='text';i2.value=f.name;i2.maxLength=40;i2.setAttribute('aria-label','Preset name');i2.style.cssText='width:100%;font:inherit;font-size:11px';let done=false;const fin=ok=>{if(done)return;done=true;if(ok&&i2.value.trim()){f.name=i2.value.trim();persistMine()}renderMine()};i2.onclick=e2=>e2.stopPropagation();i2.onkeydown=e2=>{e2.stopPropagation();if(e2.key==='Enter')fin(1);if(e2.key==='Escape')fin(0)};i2.onblur=()=>fin(1);em.replaceWith(i2);i2.focus();i2.select()};
    b.append(x,thumbOf(f.s),em);const go=()=>applyLook(f.s,PK_);b.onclick=go;b.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();go()}};mineBox.appendChild(b)});
  const a=H('button','tile');a.type='button';a.setAttribute('aria-label','Save this as a '+(TOOL.presetNoun||'preset'));a.innerHTML='<span class="addt"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 5v16M5 13h16"/></svg></span><em>Save '+(TOOL.presetNoun||'preset')+'</em>';
  a.onclick=()=>{const f={name:'Mine '+(MINE.length+1),s:lookOf(PK_)};MINE.push(f);persistMine();renderMine();say('Saved as '+f.name+'.')};mineBox.appendChild(a)}
$('foilsout').onclick=()=>dl(new Blob([JSON.stringify({looks:MINE},null,1)],{type:'application/json'}),TOOL.filePrefix+'my-presets.json');
$('foilsin').onclick=()=>$('foilsf').click();
$('foilsf').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(t=>{try{const o=JSON.parse(t);if(!Array.isArray(o.looks))throw 0;MINE=MINE.concat(o.looks.filter(x=>x&&x.s));persistMine();renderMine();say('Presets opened.')}catch(x){say('That is not a presets file.',1)}})};

/*@@WORKSPACE@@*/
/* ---------- start ---------- */
$('toolname').textContent=TOOL.name;document.title=TOOL.name;$('mytitle').textContent=TOOL.presetTitle||'My presets';
if(TOOL.drag&&!(TOOL.studio&&TOOL.studio.elements)){$('hinttext').textContent=TOOL.hint||'Drag to change'}else $('hint').remove();
(function(){const k='galvureLab.theme';let t='dark';try{t=localStorage.getItem(k)||'dark'}catch(e){}const set=v=>{document.documentElement.dataset.theme=v;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=v==='light'?'#ffffff':'#0B0D10';try{localStorage.setItem(k,v)}catch(e){}};set(t);$('theme').onclick=()=>set(document.documentElement.dataset.theme==='light'?'dark':'light')})();
studioInit();
buildPanel();
studioMount();
if(TOOL.tabs.length>3)$('tabs').classList.add('dense');
TABS().forEach((b,i)=>{b.onclick=()=>showTab(b.dataset.t);b.onkeydown=e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k){const all=TABS().filter(q=>!q.hidden),j=all.indexOf(b),n=all[(j+k+all.length)%all.length];n.focus();showTab(n.dataset.t);e.preventDefault()}}});
(async()=>{
  try{await Promise.all([document.fonts.load('700 40px Archivo'),document.fonts.load('600 20px Archivo'),document.fonts.load('400 20px Archivo')])}catch(e){}
  buildTemplates();if(TOOL.init)await TOOL.init(S,API);
  const dz=$('stage');if(TOOL.onFile){['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('drop')}));['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,()=>dz.classList.remove('drop')));
    dz.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)TOOL.onFile(f,S,API)})}
  renderMine();renderTL();refresh();say('');histReset();saveMark('saved');setTimeout(()=>$('panel').classList.add('settled'),1200);requestAnimationFrame(frame)})();
Object.assign(window.__lab,{sceneAt,projNew,projPack,projOpen,startProject,previewGif,homeOpen,homeClose,HOME,PRJ,autosave,IDB,fitView,S,TL,EX,FMT,TOOL,exportRun,showTab,addKF,evalKF,MINE:()=>MINE,drawTo,refresh,setPaused:v=>{paused=v},cv});

