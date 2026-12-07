#!/usr/bin/env python3
"""GALVURE Lab app build: one editor with every engine.
Reads each engine from its own tool folder (no copies, so a fix in a tool reaches the app on the next build),
wraps it in its own scope, applies small checked patches, adds src/*.js, and assembles with the GALVURE Lab shell.
usage: python -I build.py      Edit the tools' src or this folder's src/, never the built html."""
import os,glob,shutil,subprocess,sys
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(here)
rd=lambda *p:open(os.path.join(root,*p),encoding='utf-8').read()
def patch(s,a,b,name):
    if s.count(a)!=1: sys.exit('patch failed ('+name+'): source changed, update build.py: '+a[:80])
    return s.replace(a,b)
def block(s):  # strip TOOL markers of a tool block file
    s=s.replace('/* ==== TOOL:BEGIN ==== */','').replace('/* ==== TOOL:END ==== */','');return s
app=lambda n:open(os.path.join(here,'src',n),encoding='utf-8').read()

# 1 Grain Gradient engine
gg=block(rd('grain-gradient','tool-block.js'))
gg='const GGX=(function(S){\n'+gg+'\nreturn {TOOL,GG,GGPRE,GGP,ggApplyPre};\n})(PX(\'gg\'));\n'

# 2 Blueprint engine: take the layers below as its picture; optional paper colour
bp=block(rd('blueprint-lab','blueprint-lab-tool-block.js'))
bp=patch(bp,"function feed(S,t){const d=MED?MED.at(t):SRC;if(!d)return false;\n  const key=MED?(",
            "function feed(S,t,input){const d=input||(MED?MED.at(t):SRC);if(!d)return false;\n  const key=input?'c'+input.sig:MED?(",'bp feed')
bp=patch(bp,"render(c,W,Hh,S,t){const x=c.getContext('2d');if(!feed(S,t))return;analyse(S);\n    const m=Math.min(W,Hh),k=Math.min(W/SW,Hh/SH)*S.zoom,ox=W/2-SW*k/2-S.dx*SW*k*.5,oy=Hh/2-SH*k/2-S.dy*SH*k*.5;",
            "render(c,W,Hh,S,t,input){const x=c.getContext('2d');if(!feed(S,t,input))return;analyse(S);\n    const zz=input?1:(S.zoom||1),ddx=input?0:(S.dx||0),ddy=input?0:(S.dy||0),m=Math.min(W,Hh),k=Math.min(W/SW,Hh/SH)*zz,ox=W/2-SW*k/2-ddx*SW*k*.5,oy=Hh/2-SH*k/2-ddy*SH*k*.5;",'bp render')
bp=patch(bp,"const eff=q2=>{drawGround(q2,S,W,Hh);","const eff=q2=>{if(S.paper){q2.fillStyle=S.bgc;q2.fillRect(0,0,W,Hh)}drawGround(q2,S,W,Hh);",'bp paper')
bp='const BPX=(function(S){\n'+bp+'\nreturn {TOOL,LOOKS,BASE};\n})(PX(\'bp\'));\n'

# 3 Foil Lab engine (3D, WebGL 2)
fs=lambda n:rd('foil-lab','src',n)
core=fs('core.js')
core=patch(core,"""  let art=null;
""","""  let art=null;if(st.useBelow&&st._in){if(shape==='cut')shape='card';SHP=shape;CUR=null;const I=st._in,k2='in'+(I.sig||'')+'|'+I.width+'x'+I.height;
    if(k2!==artKey){const sc=Math.min(1,MAXTEX/Math.max(I.width,I.height)),b=belowCv||(belowCv=document.createElement('canvas'));b.width=Math.max(1,Math.round(I.width*sc));b.height=Math.max(1,Math.round(I.height*sc));const bx=b.getContext('2d');bx.clearRect(0,0,b.width,b.height);bx.drawImage(I,0,0,b.width,b.height);
      uploadTex(b);edge=edgeOf(b);curAR=b.width/b.height;artKey=k2}}else{
""",'foil below')
core=patch(core,"""  if(art){uploadTex(art);if(key!==artKey){edge=edgeOf(art);curAR=art.width/art.height}artKey=key}
""","""  if(art){uploadTex(art);if(key!==artKey){edge=edgeOf(art);curAR=art.width/art.height}artKey=key}}
""",'foil below end')
core='let belowCv=null;\n'+core
fo=('const FOILE=(function(S){\nconst FOILX=(function(){\n'+fs('brand.js')+'\n'+fs('shaders.js')+'\n'+fs('scene.js')+'\n'+fs('geometry.js')+'\n'+fs('outline.js')+'\n'+core
    +'\n})();\n'+fs('tool.js')+'\nreturn {TOOL,FX:FOILX};\n})(PX(\'foil\'));\n')

# 3b Construction Grid engine: measures the layers below (or its own logo) and draws the guides
import re
cg=block(rd('construction-grid','src','tool.js'))
built=rd('construction-grid','construction-grid.html')
m=re.search(r"const LOGOS=\{white:'[^']*',red:'[^']*'\};",built)
if not m: sys.exit('construction-grid: build it first (its html holds the wordmark logos)')
cg=patch(cg,"const LOGOS={white:'@@LOGOW@@',red:'@@LOGOR@@'};",m.group(0),'cg logos')
cg=patch(cg,"  return D}","  D._x=x1;D._y=y1;D._sw=sw;D._sh=sh;return D}",'cg crop origin')
cg=patch(cg,"function lay(W,H,S){","function lay(W,H,S){if(S.from==='below'&&CGKEY!=='own'&&DISP&&DISP._sw){const s=W/DISP._sw;return{k:s/ANA.k,ox:DISP._x*s,oy:DISP._y*s,W,H}}",'cg lay')
cg=patch(cg,"render(c,W,H,S,t){if(!ANA)return;","render(c,W,H,S,t){cgFeed(S);if(!ANA)return;",'cg feed')
cg=patch(cg,"const D=prepare(m,S);setSource(D);","const D=prepare(m,S);OWND=D;if(CGKEY==='own')setSource(D);",'cg own')
cg=patch(cg,"setSource(prepare(LAST,S))","OWND=prepare(LAST,S);if(CGKEY==='own')setSource(OWND)",'cg own thr')
cg=patch(cg,"const S=window.__lab&&window.__lab.S;if(!S||","const S=window.__lab&&window.__lab.S&&window.__lab.S.fx==='cg'&&window.__lab.S.cg;if(!S||",'cg place')
cg+="""
let CGKEY='own',OWND=null;
function cgFeed(S){if(S.from==='below'&&S._in){const I=S._in,k='in'+(I.sig||'')+'|'+I.width+'x'+I.height+'|'+S.thr+'|'+S.inv;if(k===CGKEY)return;CGKEY=k;
    try{const sc=Math.min(1,1200/Math.max(I.width,I.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(I.width*sc));c.height=Math.max(1,Math.round(I.height*sc));
      c.getContext('2d').drawImage(I,0,0,c.width,c.height);setSource(prepare({at:()=>c,w:c.width,h:c.height},S))}catch(e){ANA=null}}
  else if(CGKEY!=='own'){CGKEY='own';if(OWND)setSource(OWND);else ANA=null}}
"""
cg='const CGX=(function(S){\n'+cg+'\nreturn {TOOL,LOOKS};\n})(PX(\'cg\'));\n'

# 3c Icon Outro engine: end card over the layers below; the layers below can also be the revealed picture
io=block(rd('icon-outro','icon-outro-tool.js'))
io=patch(io,"  if(S.src==='img'&&IMGM){const im=IMGM.at(t),k=21/Math.max(IMGM.w,IMGM.h),w=IMGM.w*k,h=IMGM.h*k;",
  "  const IMX=S.src==='below'&&S._in?{at:()=>S._in,w:S._in.width,h:S._in.height}:IMGM;if(S.src==='img'&&IMX){const im=IMX.at(t),k=21/Math.max(IMX.w,IMX.h),w=IMX.w*k,h=IMX.h*k;",'io below')
io=io.replace("S.src==='img'","(S.src==='img'||S.src==='below')")
io=patch(io,"{type:'chips',key:'src',items:[['Library','lib'],['Your SVG','svg'],['Picture','img']]}","{type:'chips',key:'src',items:[['Library','lib'],['Your SVG','svg'],['Picture','img'],['The layers below','below']]}",'io src chips')
io=patch(io,"{type:'file',label:'Add your logo or icon',show:S=>S.src!=='lib',","{type:'file',label:'Add your logo or icon',show:S=>S.src==='svg'||S.src==='img',",'io file show')
io='const IOX=(function(S){\n'+io+'\nreturn {TOOL,LOOKS};\n})(PX(\'io\'));\n'

# 3d Liquid Chrome engine (3D, WebGL 2): text, logo, shape, own file or the layers below become liquid metal
ls_=lambda n:rd('liquid-chrome','src',n)
lce=ls_('engine.js')
lce=patch(lce,"function maskFor(S){return ","function belowMask(S){if(!S._in)throw new Error('Nothing below this layer to turn into metal.');const I=S._in,k=Math.min(1,1600/Math.max(I.width,I.height)),c=cvs(I.width*k,I.height*k);c.getContext('2d').drawImage(I,0,0,c.width,c.height);const keep=OWN;OWN={raw:c};try{return ownMask(S)}finally{OWN=keep}}\nfunction maskFor(S){return S.src==='below'?belowMask(S):",'lc below mask')
lce=patch(lce,"function srcKey(S){return ","function srcKey(S){return S.src==='below'?'b'+(S._in?(S._in.sig||'')+'|'+S._in.width+'x'+S._in.height:'0')+S.ownMode+S.ownThr:",'lc below key')
lct=ls_('tool.js')
lct=patch(lct,"[['Text','text'],['GALVURE logo','logo'],['Shape','shape'],['Your file','own']]","[['Text','text'],['GALVURE logo','logo'],['Shape','shape'],['Your file','own'],['The layers below','below']]",'lc src chips')
lct=patch(lct,"['Light = shape','light']],show:S=>S.src==='own'}","['Light = shape','light']],show:S=>S.src==='own'||S.src==='below'}",'lc ownMode show')
lct=patch(lct,"sl('ownThr','Threshold',.05,.95,.01,S=>S.src==='own'&&","sl('ownThr','Threshold',.05,.95,.01,S=>(S.src==='own'||S.src==='below')&&",'lc thr show')
logo=open(os.path.join(root,'galvure-lab','src','logo-white.b64'),encoding='utf-8').read().strip()
lc=("const LCX=(function(S){\nconst LOGO_W='"+logo+"';\nconst LC=(function(){\n"+lce+"\nreturn{render,addMedia,SHAPES,async loadLogo(){LOGOI=await loadImg('data:image/svg+xml;base64,'+LOGO_W)}};\n})();\n"
    +lct+"\nreturn {TOOL,LOOKS,lcApplyLook};\n})(PX('lc'));\n")

# 3e Chrome Icon Set engine (3D, WebGL 2): matching chrome icon sets over the layers below
cs_=lambda n:rd('chrome-icon-set','src',n)
ci='const CIX=(function(S){\n'+cs_('icons-data.js')+'\n'+cs_('engine.js')+'\n'+cs_('tool.js')+'\nreturn {TOOL,STARTERS};\n})(PX(\'ci\'));\n'

# 3f Mockup Stage engine (3D, WebGL 2): the layers below (or own artwork) on a 3D device or package
ms=block(rd('mockup-stage','src','mockup-tool.js'))
ms=ms.replace('__LOGO_WHITE__',open(os.path.join(root,'galvure-lab','src','logo-white.b64'),encoding='utf-8').read().strip())
ms=patch(ms,"function composeArt(S,aspect,overlay,t,key){const live=ART.media&&(ART.media.kind==='video'||ART.media.kind==='anim');\n  const k=JSON.stringify([key,",
  "function composeArt(S,aspect,overlay,t,key){const AM=S.art==='below'&&S._in?{kind:'image',at:()=>S._in}:ART.media;const live=AM&&(AM.kind==='video'||AM.kind==='anim');\n  const k=JSON.stringify([AM&&AM!==ART.media?'b'+(S._in.sig||'')+S._in.width+'x'+S._in.height:'o',key,",'ms below key')
ms=patch(ms,"if(!ART.media)drawDefault","if(!AM)drawDefault",'ms below default')
ms=patch(ms,"else{const src=ART.media.at(t),","else{const src=AM.at(t),",'ms below src')
ms='const MSX=(function(S){\n'+ms+'\nreturn {TOOL,MX,OBJS,pickObj};\n})(PX(\'ms\'));\n'

# 3g Riso engine: riso-lab is a standalone page, so its engine and presets are lifted from its <script> blocks into src/30-riso.js
rh=rd('riso-lab','riso-lab.html')
def tag(i):
    a=rh.index('<script id="'+i+'">')+len('<script id="'+i+'">');return rh[a:rh.index('</script>',a)].replace('"use strict";','')
rs=app('30-riso.js').replace('/*@@RISO@@*/',tag('settings')+'\n'+tag('engine'))

# 4 Halftone engine (base): library learns the extra engines' looks and the workspace filter
ht='\n'.join(open(p,encoding='utf-8').read() for p in sorted(glob.glob(os.path.join(root,'halftone-lab','src','[0-9]*.js'))))
ht=patch(ht,"const LK_KEEP=","/* GALVURE Lab app: extra engines join the library */\nconst CAT3D=new Set();if(typeof LABX!=='undefined'){LABX.cats.forEach(c=>{CATS.push(c.name);if(c.three)CAT3D.add(CATS.length-1)});LABX.items.forEach(it=>LIB.push({id:it.id,cat:CATS.indexOf(it.cat),name:it.name,set:{__x:it}}))}\nconst LK_KEEP=",'ht labx')
ht=patch(ht,"function renderLookTo(cv,S,patch,t){","function renderLookTo(cv,S,patch,t){if(patch&&patch.__x)return patch.__x.preview(cv,S,t,thumbIn());",'ht preview')
ht=patch(ht,"function applyLook(L){const S=PT.S,","function applyLook(L){if(L.set&&L.set.__x){L.set.__x.apply(PT.S);return}PT.S.fx='halftone';const S=PT.S,",'ht apply')
ht=patch(ht,"secs.forEach(x=>{x.s.hidden=![...x.g.children].some(e=>!e.hidden)})}",
            "const w3=document.body.dataset.ws==='3d';secs.forEach((x,i)=>{x.s.hidden=![...x.g.children].some(e=>!e.hidden)||(CAT3D.has(i)!==w3)})}",'ht ws filter')
ht=patch(ht,"function build(){const g=++gen;let i=0;const ids=[...cards.keys()];(function next(){if(g!==gen||i>=ids.length)return;const c=cards.get(ids[i++]);if(!c.el.hidden||true)renderLookTo(c.cv,S,c.look.set,LOOP*.25);setTimeout(next,16)})()}",
  """/* GALVURE Lab app: thumbnails are drawn only when their tile is on screen (hidden 3D categories never wake WebGL) */
  const vis=new Set(),drawn=new Set();let io=null;
  function pump(){const g=gen,todo=[...vis].filter(id=>!drawn.has(id));let i=0;(function next(){if(g!==gen||i>=todo.length)return;const id=todo[i++];if(drawn.has(id))return next();drawn.add(id);const c=cards.get(id);if(c)renderLookTo(c.cv,S,c.look.set,LOOP*.25);setTimeout(next,16)})()}
  function build(){++gen;drawn.clear();if(!io){io=new IntersectionObserver(es=>{es.forEach(e=>{const id=e.target.dataset.id;if(e.isIntersecting)vis.add(id);else vis.delete(id)});pump()},{rootMargin:'160px'});cards.forEach(c=>io.observe(c.el))}pump()}""",'ht lazy thumbs')
ht=patch(ht,"return{sync(){wrap.querySelectorAll('.tile')","return{sync(){filter();wrap.querySelectorAll('.tile')",'ht sync filter')
ht=patch(ht,"b.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;hover=L.id;","b.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||document.hidden||document.body.dataset.suite==='1'&&PV.m==='auto')return;hover=L.id;",'cpu economy 1')
ht=patch(ht,"cv.width=cv.height=160;const em=document.createElement('em');","cv.width=cv.height=96;const em=document.createElement('em');",'cpu economy 2')
ht=patch(ht,"if(c)renderLookTo(c.cv,S,c.look.set,LOOP*.25);setTimeout(next,16)","if(c&&!document.hidden&&!document.body.classList.contains('inhome')&&c.el.getClientRects().length)renderLookTo(c.cv,S,c.look.set,LOOP*.25);else drawn.delete(id);setTimeout(next,80)",'cpu economy 3')
ht='const HT=(function(){\n'+ht+'\n})();\n'

tool=("/* ==== TOOL:BEGIN ==== */\n/* name:'GALVURE Lab' id:'galvure-lab-app'. Built by galvure-lab-app/build.py from halftone-lab, grain-gradient, blueprint-lab, construction-grid, icon-outro, foil-lab, liquid-chrome, chrome-icon-set, mockup-stage, riso-lab. Edit sources, not this. */\n"
      +app('00-adapter.js')+'\n'+gg+bp+cg+io+fo+lc+ci+ms+rs+app('40-effects.js')+'\n'+app('50-print-graphics.js')+'\n'+app('20-labx.js')+'\n'+ht+app('90-app.js')+'\n/* ==== TOOL:END ==== */\n')
tmp=os.path.join(here,'src','_app-tool.js'); open(tmp,'w',encoding='utf-8').write(tool)
out=os.path.join(here,'galvure-lab-app.html')
if os.path.exists(out):
    bk=os.path.join(here,'_backup'); os.makedirs(bk,exist_ok=True); shutil.copy(out,os.path.join(bk,'galvure-lab-app.prev.html'))
subprocess.check_call([sys.executable,'-I',os.path.join(root,'galvure-lab','new-tool.py'),tmp,out])
# detection models and the template gallery from Halftone Lab (offline)
ld=os.path.join(here,'lib'); os.makedirs(ld,exist_ok=True)
for f in glob.glob(os.path.join(root,'halftone-lab','lib','mp-*.js'))+[os.path.join(root,'halftone-lab','lib','LICENSE-mediapipe.txt')]:
    d=os.path.join(ld,os.path.basename(f))
    if not os.path.exists(d) or os.path.getsize(d)!=os.path.getsize(f): shutil.copy(f,d)
print('app built',out)

# Attach the independent studio UI after the existing engine build.
subprocess.check_call([sys.executable,'-I',os.path.join(here,'build-suite.py')])
