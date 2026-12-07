/* ===== GALVURE Lab app: engine registry and extra library entries (read by the Halftone library) ===== */
ENGX.gg={T:GGX.TOOL,name:'Gradient'};
ENGX.bp={T:BPX.TOOL,name:'Line art',ownMask:true};
ENGX.cg={T:CGX.TOOL,name:'Construction',over:s=>s.from!=='below'};
ENGX.io={T:IOX.TOOL,name:'End card',over:s=>s.src!=='below'};
ENGX.lc={T:LCX.TOOL,name:'Liquid chrome',over:s=>s.src!=='below',three:true};
ENGX.ci={T:CIX.TOOL,name:'3D icons',over:true,three:true};
ENGX.ms={T:MSX.TOOL,name:'Mockup',over:s=>s.art!=='below',three:true};
ENGX.rs={T:RSX.TOOL,name:'Riso'};
ENGX.foil={T:FOILE.TOOL,name:'3D foil',over:true,three:true};
/* preview of one look of an engine on a library tile, with the layers below as input */
function engPreview(id,apply,look){return(cv,St,t,inp)=>{const w=cv.width,h=cv.height,x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';
  x.clearRect(0,0,w,h);x.fillStyle=St.bg==='none'?'#1E232B':(St.bgc||'#1E232B');x.fillRect(0,0,w,h);
  const sub=jclone(St[id]||TOOL.state[id]);apply(sub);if(look)look(sub);const st={[id]:sub,mask:maskDefault(),_top:false};
  try{const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;engRender(id,tmp,w,h,st,t,inp);x.drawImage(tmp,0,0)}catch(e){console.error('preview failed',id,e)}}}
function engUse(id,look,apply){return St=>{St.fx=id;if(!St[id])St[id]=jclone(TOOL.state[id]);apply(St[id]);St.look=look}}
const LABX={cats:[{name:'Gradients'},{name:'Line art'},{name:'Riso'},{name:'Construction'},{name:'End cards'},{name:'3D foil',three:true},{name:'3D shapes',three:true},{name:'3D chrome',three:true},{name:'3D icons',three:true},{name:'3D mockups',three:true}],items:[]};
GGX.GGPRE.forEach(r=>{const ap=s=>GGX.ggApplyPre(s,r[0]);LABX.items.push({id:'gg-'+r[0],cat:'Gradients',name:r[1],fx:'gg',apply:engUse('gg','gg-'+r[0],ap),preview:engPreview('gg',ap)})});
BPX.LOOKS.forEach(L=>{const ap=s=>{const keep={paper:s.paper,keep:s.keep};Object.assign(s,jclone(BPX.BASE),jclone(L[2]),keep);delete s.bg;s.lookId=L[0]};
  LABX.items.push({id:'bp-'+L[0],cat:'Line art',name:L[1],fx:'bp',apply:engUse('bp','bp-'+L[0],ap),preview:engPreview('bp',ap)})});
CGX.LOOKS.forEach(L=>{const ap=s=>{Object.assign(s,jclone(L[2]));delete s.bg;s.look=L[0]};
  LABX.items.push({id:'cg-'+L[0],cat:'Construction',name:L[1],fx:'cg',apply:engUse('cg','cg-'+L[0],ap),preview:engPreview('cg',ap)})});
IOX.LOOKS.forEach(L=>{const ap=s=>{const p=jclone(L[2]);delete p.bg;delete p.bgc;Object.assign(s,p);if(!('cont' in p))s.cont='none';if(!('keep' in p))s.keep=0;if(!('flow' in p))s.flow=0;s.look=L[0]};
  LABX.items.push({id:'io-'+L[0],cat:'End cards',name:L[1],fx:'io',apply:engUse('io','io-'+L[0],ap),preview:engPreview('io',ap,s=>{s.still=true})})});
LCX.LOOKS.forEach(L=>{const ap=s=>{LCX.lcApplyLook(s,L.id);s.look=L.id};
  LABX.items.push({id:'lc-'+L.id,cat:'3D chrome',name:L.name,fx:'lc',three:true,apply:engUse('lc','lc-'+L.id,ap),preview:engPreview('lc',ap,s=>{if(s.src==='below')s.src='text'})})});
CIX.STARTERS.forEach(([n,ids])=>{const id='ci-'+n.toLowerCase().replace(/[^a-z0-9]+/g,'-'),ap=s=>{s.set=ids.slice();s.sel=0};
  LABX.items.push({id,cat:'3D icons',name:n,fx:'ci',three:true,apply:engUse('ci',id,ap),preview:engPreview('ci',ap)})});
MSX.OBJS.forEach(k=>{const ap=s=>{MSX.pickObj(s,k);s.obj=k};
  LABX.items.push({id:'ms-'+k,cat:'3D mockups',name:MSX.MX.OBJ[k].name,fx:'ms',three:true,apply:engUse('ms','ms-'+k,ap),preview:engPreview('ms',ap)})});
RSX.PRESETS.forEach((pr,i)=>{const ap=s=>{s.inkA=pr.a;s.inkB=pr.b;s.paper=pr.paper;s.pal='p'+i};
  LABX.items.push({id:'rs-'+i,cat:'Riso',name:pr.name,fx:'rs',apply:engUse('rs','rs-'+i,ap),preview:engPreview('rs',ap)})});
FOILE.FX.MATS.forEach(m=>{const ap=s=>{s.mat=m.id;s.gradOn=0;FOILE.FX.applyMat(s)};
  LABX.items.push({id:'foil-'+m.id,cat:'3D foil',name:m.name,fx:'foil',three:true,apply:engUse('foil','foil-'+m.id,ap),preview:engPreview('foil',ap,s=>{s.where=0;s.useBelow=false})})});
FOILE.FX.SHAPES.filter(s=>s.id!=='cut').forEach(sh=>{const ap=s=>{s.shape=sh.id};
  LABX.items.push({id:'shape-'+sh.id,cat:'3D shapes',name:sh.name,fx:'foil',three:true,apply:engUse('foil','shape-'+sh.id,ap),preview:engPreview('foil',ap,s=>{s.where=0;s.useBelow=false;s.yaw=-28;s.pitch=14})})});

ENGX.fx2={T:FX2.TOOL,name:'Image treatment'};
LABX.cats.push({name:'Image treatments'},{name:'Distortion & repetition'},{name:'Color adjustments'},{name:'Surface & light'});
for(const cat of new Set(FX2.extra.map(e=>e[2])))if(!LABX.cats.some(c=>c.name===cat))LABX.cats.push({name:cat});
FX2.modes.forEach(([name,kind],i)=>{const id='fx2-'+kind,ap=s=>Object.assign(s,jclone(FX2.TOOL.state),{kind,...(kind==='colorcorrect'?{saturation:1,brightness:.08,contrast:1.15}:{}),levels:kind==='posterize'?4:kind==='kaleido'?8:kind==='radial'?6:kind==='repeat'?5:4,scale:FX2.filtrModes.some(e=>e[1]===kind)?12:FX2.batch8.some(e=>e[1]===kind&&e[2]==='Advanced dithering')?160:FX2.extra.some(e=>e[1]===kind)?48:['grain','paper','dust','random'].includes(kind)?300:kind==='bayer'?180:kind==='pixel'?30:80});LABX.items.push({id,cat:FX2.extra.find(e=>e[1]===kind)?.[2]||(i<10?'Image treatments':i<16?'Distortion & repetition':i<21?'Color adjustments':i<27?'Surface & light':'Distortion & repetition'),name,fx:'fx2',apply:engUse('fx2',id,ap),preview:engPreview('fx2',ap)})});

ENGX.fx3={T:FX3.TOOL,name:'Print & procedural graphics'};
LABX.cats.push({name:'Print treatments'},{name:'Procedural patterns'},{name:'Ribbons & line systems'},{name:'Artwork repetition'});
FX3.modes.forEach(([name,kind],i)=>{const id='fx3-'+kind,ap=s=>Object.assign(s,jclone(FX3.TOOL.state),{kind,scale:i<9?120:i===15?12:18,count:kind==='flower'?12:i>=29&&i<=33?16:32,transparent:i>=29&&i<=33});LABX.items.push({id,cat:i<9?'Print treatments':i<16||i>=22&&i<=25||kind==='blobs'?'Procedural patterns':i>=29&&i<=33?'Artwork repetition':'Ribbons & line systems',name,fx:'fx3',apply:engUse('fx3',id,ap),preview:engPreview('fx3',ap)})});
