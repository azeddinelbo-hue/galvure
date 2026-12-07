/* ===== GALVURE Lab app: the merged TOOL (Halftone engine + wrapped engines) ===== */
const TOOL=(function(){
const IC=d=>'<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const ICON={grad:IC('<rect x="3" y="3" width="14" height="14" rx="3"/><path d="M3 12c4-1 7-6 14-6"/>'),col:IC('<path d="M10 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z"/>'),
  fin:IC('<path d="M10 2.5l1.8 4.7 4.7 1.8-4.7 1.8L10 15.5l-1.8-4.7L3.5 9l4.7-1.8z"/>'),lines:IC('<path d="M3 15l5-9 4 6 5-8"/>'),ground:IC('<path d="M3 7h14M3 12h14M7 3v14M12 3v14"/>'),
  obj:IC('<path d="M10 2.5l6.5 3.7v7.6L10 17.5l-6.5-3.7V6.2z"/><path d="M3.5 6.2L10 10l6.5-3.8M10 10v7.5"/>'),foil:IC('<path d="M4 16L16 4"/><path d="M4 10l6-6M10 16l6-6"/>'),
  scene:IC('<circle cx="10" cy="10" r="6"/><path d="M4 10c3 2 9 2 12 0"/>'),cg:IC('<rect x="4" y="4" width="12" height="12"/><circle cx="10" cy="10" r="6"/><path d="M4 4l12 12"/>'),reveal:IC('<path d="M3 10h3l2-5 4 10 2-5h3"/>'),obj2:IC('<path d="M10 17s-6-3.8-6-8a3.5 3.5 0 0 1 6-2.4A3.5 3.5 0 0 1 16 9c0 4.2-6 8-6 8z"/>'),text:IC('<path d="M4 5h12M10 5v11"/>'),mask:IC('<circle cx="10" cy="10" r="6.5" stroke-dasharray="3 2.5"/>')};
const HTT=id=>HT.tabs.find(t=>t.id===id),onlyHT=S=>(S.fx||'halftone')==='halftone';
const cgT=id=>CGX.TOOL.tabs.find(t=>t.id===id);const ioT=id=>IOX.TOOL.tabs.find(t=>t.id===id);const lcT=id=>LCX.TOOL.tabs.find(t=>t.id===id);const ciT=id=>CIX.TOOL.tabs.find(t=>t.id===id);const msT=id=>MSX.TOOL.tabs.find(t=>t.id===id);const ggT=id=>GGX.TOOL.tabs.find(t=>t.id===id),bpT=id=>BPX.TOOL.tabs.find(t=>t.id===id),foT=id=>FOILE.TOOL.tabs.find(t=>t.id===id);
const secs=(tab,skip)=>tab.sections.filter(s=>!(skip||[]).includes(s.title));
const isFx=id=>S=>(S.fx||'halftone')===id;
/* Halftone tabs: unchanged, but only for halftone layers; its "where" section moves to the shared Mask tab */
const htWhere=HTT('track').sections.find(s=>s.title==='Where the effect applies');
const tabs=[
  Object.assign({},HTT('effect'),{show:onlyHT}),
  Object.assign({},HTT('track'),{show:onlyHT,sections:secs(HTT('track'),['Where the effect applies'])}),
  Object.assign({},HTT('interact'),{show:onlyHT}),
  {id:'gg-grad',label:'Gradient',icon:ICON.grad,show:isFx('gg'),sections:secs(ggT('look'),['Presets']).concat(ggT('shape').sections).map(s=>wrapSec('gg',s))},
  {id:'gg-col',label:'Colour',icon:ICON.col,show:isFx('gg'),sections:ggT('colour').sections.map(s=>wrapSec('gg',s))},
  {id:'gg-fin',label:'Finish',icon:ICON.fin,show:isFx('gg'),sections:ggT('finish').sections.map(s=>wrapSec('gg',s))},
  {id:'bp-lines',label:'Lines',icon:ICON.lines,show:isFx('bp'),sections:bpT('lines').sections.map(s=>wrapSec('bp',s))},
  {id:'bp-ground',label:'Ground',icon:ICON.ground,show:isFx('bp'),sections:bpT('ground').sections.map(s=>{const w=Object.assign({},s,{controls:s.controls.flatMap(c=>c.type==='background'?
      [{type:'toggle',key:'paper',label:'Paper behind the lines'},{type:'color',key:'bgc',label:'Paper colour',show:S=>S.paper}]:[c])});return wrapSec('bp',w)})},
  {id:'cg-guides',label:'Guides',icon:ICON.cg,show:isFx('cg'),sections:[wrapSec('cg',{title:'Logo from',controls:[{type:'chips',key:'from',items:[['The layers below','below'],['Own logo','own']]}]})].concat(cgT('guides').sections.map(s=>{
      if(s.title!=='Logo')return wrapSec('cg',s);
      return wrapSec('cg',Object.assign({},s,{controls:s.controls.map(c=>c.type==='tiles'||c.type==='file'?Object.assign({},c,{show:()=>S.cg&&S.cg.from==='own'}):c)}))}))},
  {id:'cg-grids',label:'Grids',icon:ICON.ground,show:isFx('cg'),sections:cgT('grids').sections.map(s=>wrapSec('cg',s))},
  {id:'cg-style',label:'Style',icon:ICON.lines,show:isFx('cg'),sections:secs(cgT('style'),['Look','Background']).map(s=>wrapSec('cg',s))},
  {id:'cg-reveal',label:'Reveal',icon:ICON.reveal,show:isFx('cg'),sections:cgT('reveal').sections.map(s=>s.title==='Framing'?wrapSec('cg',s,{show:St=>St.fx==='cg'&&St.cg&&St.cg.from==='own'}):wrapSec('cg',s))},
  {id:'io-icon',label:'Icon',icon:ICON.obj2,show:isFx('io'),sections:secs(ioT('icon'),['Looks']).map(s=>wrapSec('io',s))},
  {id:'io-col',label:'Colour',icon:ICON.col,show:isFx('io'),sections:ioT('look').sections.map(s=>wrapSec('io',Object.assign({},s,{title:s.title==='Accent and background'?'Accent':s.title,controls:s.controls.filter(c=>c.type!=='background')})))},
  {id:'io-text',label:'Text',icon:ICON.text,show:isFx('io'),sections:ioT('text').sections.map(s=>wrapSec('io',s))},
  {id:'io-motion',label:'Motion',icon:ICON.reveal,show:isFx('io'),sections:ioT('motion').sections.map(s=>wrapSec('io',s))},
  {id:'foil-design',label:'Object',icon:ICON.obj,show:isFx('foil'),sections:[wrapSec('foil',{title:'Object from',controls:[{type:'chips',key:'useBelow',items:[['Template or own file',false],['The layers below',true]]}]})].concat(foT('design').sections.map(s=>wrapSec('foil',Object.assign({},s,{show:undefined}),{show:St=>(St.fx||'halftone')==='foil'&&!(St.foil&&St.foil.useBelow)})))},
  {id:'foil-foil',label:'Foil',icon:ICON.foil,show:isFx('foil'),sections:foT('foil').sections.map(s=>wrapSec('foil',s))},
  {id:'foil-scene',label:'Scene',icon:ICON.scene,show:isFx('foil'),sections:secs(foT('scene'),['Background']).map(s=>wrapSec('foil',s))},
  {id:'lc-design',label:'Object',icon:ICON.obj,show:isFx('lc'),sections:secs(lcT('design'),['Looks']).map(s=>wrapSec('lc',s))},
  {id:'lc-form',label:'Form',icon:ICON.scene,show:isFx('lc'),sections:secs(lcT('form'),['Background']).map(s=>wrapSec('lc',s))},
  {id:'lc-metal',label:'Metal',icon:ICON.foil,show:isFx('lc'),sections:lcT('metal').sections.map(s=>wrapSec('lc',s))},
  {id:'lc-liquid',label:'Liquid',icon:ICON.col,show:isFx('lc'),sections:lcT('liquid').sections.map(s=>wrapSec('lc',s))},
  {id:'ci-icons',label:'Icons',icon:ICON.obj2,show:isFx('ci'),sections:ciT('icons').sections.map(s=>wrapSec('ci',s))},
  {id:'ci-look',label:'Look',icon:ICON.foil,show:isFx('ci'),sections:ciT('look').sections.map(s=>wrapSec('ci',s))},
  {id:'ci-set',label:'Set',icon:ICON.ground,show:isFx('ci'),sections:secs(ciT('set'),['Background']).map(s=>wrapSec('ci',s))},
  {id:'ci-motion',label:'Sparkle',icon:ICON.fin,show:isFx('ci'),sections:ciT('motion').sections.map(s=>wrapSec('ci',s))},
  {id:'ms-object',label:'Object',icon:ICON.obj,show:isFx('ms'),sections:[wrapSec('ms',{title:'Artwork from',controls:[{type:'chips',key:'art',items:[['The layers below','below'],['Own artwork','own']]}]})].concat(msT('object').sections.map(s=>{
      if(s.title!=='Artwork')return wrapSec('ms',s);
      return wrapSec('ms',Object.assign({},s,{controls:s.controls.map(c=>c.type==='file'||c.type==='html'?Object.assign({},c,{show:()=>S.ms&&S.ms.art==='own'}):c)}))}))},
  {id:'ms-look',label:'Look',icon:ICON.col,show:isFx('ms'),sections:msT('look').sections.map(s=>wrapSec('ms',s))},
  {id:'ms-light',label:'Light',icon:ICON.fin,show:isFx('ms'),sections:msT('light').sections.map(s=>wrapSec('ms',s))},
  {id:'ms-camera',label:'Camera',icon:ICON.scene,show:isFx('ms'),sections:msT('camera').sections.map(s=>wrapSec('ms',Object.assign({},s,{title:s.title==='Floor and background'?'Floor':s.title,controls:s.controls.filter(c=>c.type!=='background')})))},
  {id:'rs-inks',label:'Inks',icon:ICON.col,show:isFx('rs'),sections:RSX.TOOL.tabs[0].sections.map(s=>wrapSec('rs',s))},
  {id:'rs-screen',label:'Screen',icon:ICON.grad,show:isFx('rs'),sections:RSX.TOOL.tabs[1].sections.map(s=>wrapSec('rs',s))},
  {id:'fx2-treatment',label:'Treatment',icon:ICON.fin,show:isFx('fx2'),sections:FX2.TOOL.tabs[0].sections.map(s=>wrapSec('fx2',s))},
  {id:'fx3-technique',label:'Technique',icon:ICON.fin,show:isFx('fx3'),sections:FX3.TOOL.tabs[0].sections.map(s=>wrapSec('fx3',s))},
  {id:'mask',label:'Mask',icon:ICON.mask,sections:[{title:'Where the effect applies',controls:[
    ...htWhere.controls.filter(c=>c.type!=='mask').map(c=>Object.assign({},c,{show:S=>onlyHT(S)&&(!c.show||c.show(S))})),
    {type:'chips',key:'bp.keep',items:[['Keep the picture elsewhere','picture'],['Empty elsewhere','clear']],show:isFx('bp')},
    {type:'mask',key:'mask'}]}]}];
/* merged state: halftone keys at the top level (as before), each engine under its own key */
const strip=(o,ks)=>{ks.forEach(k=>delete o[k]);return o};
const state=Object.assign(jclone(HT.state),{fx:'halftone',
  gg:strip(jclone(GGX.TOOL.state),['bg','bgc']),
  bp:Object.assign(strip(jclone(BPX.TOOL.state),['bg','mask','zoom','dx','dy','src']),{paper:true}),
  cg:Object.assign(strip(jclone(CGX.TOOL.state),['bg','bgc','place']),{from:'below',place:''}),
  io:strip(jclone(IOX.TOOL.state),['bg','bgc']),
  lc:strip(jclone(LCX.TOOL.state),['bg','bgc']),
  ci:strip(jclone(CIX.TOOL.state),['bg','bgc']),
  ms:Object.assign(strip(jclone(MSX.TOOL.state),['bg','bgc']),{art:'below'}),
  rs:jclone(RSX.TOOL.state),
  fx2:jclone(FX2.TOOL.state),
  fx3:jclone(FX3.TOOL.state),
  foil:Object.assign(strip(jclone(FOILE.TOOL.state),['bg','bgc']),{useBelow:false})});
const pre=(id,ks)=>ks.map(k=>id+'.'+k);
const pose=HT.pose.concat(pre('gg',GGX.TOOL.pose),pre('bp',BPX.TOOL.pose.filter(k=>!/^(mask\.|zoom|dx|dy)/.test(k))),pre('cg',CGX.TOOL.pose.filter(k=>!/^(zoom|dx|dy)$/.test(k))),pre('io',IOX.TOOL.pose),pre('foil',FOILE.TOOL.pose),pre('lc',LCX.TOOL.pose),pre('ci',CIX.TOOL.pose),pre('ms',MSX.TOOL.pose),pre('rs',RSX.TOOL.pose),pre('fx2',FX2.TOOL.pose),pre('fx3',FX3.TOOL.pose));
const motions=(HT.motions||[]).concat((GGX.TOOL.motions||[]).map(m=>wrapMotion('gg','Gradient',m)),(BPX.TOOL.motions||[]).map(m=>wrapMotion('bp','Lines',m)),(CGX.TOOL.motions||[]).map(m=>wrapMotion('cg','Construction',m)),(IOX.TOOL.motions||[]).map(m=>wrapMotion('io','End card',m)),(FOILE.TOOL.motions||[]).map(m=>wrapMotion('foil','3D',m)),(LCX.TOOL.motions||[]).map(m=>wrapMotion('lc','Chrome',m)),(CIX.TOOL.motions||[]).map(m=>wrapMotion('ci','Icons',m)),(MSX.TOOL.motions||[]).map(m=>wrapMotion('ms','Mockup',m)),RSX.TOOL.motions.map(m=>wrapMotion('rs','Riso',m)));
const fxOf=st=>st&&st.fx||'halftone',EN=id=>ENGX[id]&&ENGX[id].T;
const T={
  id:'galvure-lab-app',name:'GALVURE Lab',filePrefix:'GALVURE_LAB_',loopSeconds:4,hint:HT.hint,maskTab:'mask',zoomKey:'zoom',scaleKey:'scale',
  studio:Object.assign({},HT.studio,{workspaces:['static','motion','3d'],wsDefault:'motion'}),
  layers:{shared:HT.layers.shared,name:st=>{const f=fxOf(st),L=LABX.items.find(i=>i.id===st.look);if(f!=='halftone')return L?L.name:ENGX[f].name;return HT.layers.name(st)}},
  state,pose,motions,tabs,noLook:[],presetKeys:HT.presetKeys.concat(['fx','gg','bp','cg','io','foil','lc','ci','ms','rs','fx2','fx3']),presetTitle:'My looks',
  get drag(){const f=fxOf(S);if(f==='halftone')return HT.drag;const E=EN(f);return E&&E.drag?(dx,dy)=>E.drag(dx,dy,PX(f)):null},set drag(v){},
  onChange(key,st){if(key&&key.indexOf('.')>0){const id=key.slice(0,key.indexOf('.')),E=EN(id);if(E&&E.onChange&&id!=='io')E.onChange(key.slice(id.length+1),PX(id))}HT.onChange(key,st)},
  async init(st,api){await HT.init(st,api);for(const id of Object.keys(ENGX)){const E=EN(id);if(E.init&&id!=='bp'&&id!=='io')try{await E.init(PX(id),wapi(id,api))}catch(e){console.warn(id,e)}}},
  tick(dt,st,drag){const f=fxOf(S);if(f==='halftone')return HT.tick(dt,st);const E=EN(f);if(E&&E.tick)E.tick(dt,PX(f),drag)},
  onFile:(f,st,api)=>HT.onFile(f,st,api),useMedia:(m,st,api)=>HT.useMedia(m,st,api),
  async beforeFrame(t,st,input){const f=fxOf(st);if(f==='halftone')return HT.beforeFrame(t,st,input);if(f==='foil'&&EN('foil').beforeFrame)await EN('foil').beforeFrame(t,st.foil);if(f==='ms')await EN('ms').beforeFrame(t,st.ms)},
  async recordStart(st){await HT.recordStart(st);if(fxOf(st)==='ms')await EN('ms').recordStart(st.ms)},
  afterExport(st){HT.afterExport(st);if(fxOf(st)==='ms')EN('ms').afterExport(st.ms)},
  render(c,W,H,st,t,input){const f=fxOf(st);if(f==='halftone')return HT.render(c,W,H,st,t,input);engRender(f,c,W,H,st,t,input)},
  /* workspace switch: 3D makes sure a 3D layer exists and selects it; 2D workspaces leave the layers alone */
  onWorkspace(ws){const lab=window.__lab;if(ws!=='3d'||!lab||!lab.LY.on)return;const all=lab.states(),i=all.findIndex(s=>s.ltype==='effect'&&ENGX[s.fx]&&ENGX[s.fx].three);
    if(i>=0){if(i!==lab.LY.sel)lab.lySelect(i)}else lab.lyAdd(St=>{LABX.items.find(x=>x.id==='foil-gold').apply(St)})}
};
T.useLook=id=>HT.useLook(id);
return T})();
