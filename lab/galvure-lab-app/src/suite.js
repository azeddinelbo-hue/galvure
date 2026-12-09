/* GALVURE Lab suite: separate URL-routed studios, one compatible engine bundle.
   Loaded after the original shell; never changes standalone tools. */
(function(){
'use strict';
if(typeof TOOL==='undefined'||TOOL.id!=='galvure-lab-app')return;
const STUDIO={
 design:{name:'Design Studio',mode:'static',desc:'Create static visuals, effects and brand assets.',library:'Effects & graphics'},
 motion:{name:'Motion Studio',mode:'motion',desc:'Animate artwork, type and visual systems.',library:'Animation presets'},
 '3d':{name:'3D Scene Studio',mode:'3d',desc:'Build and render dimensional scenes and objects.',library:'Objects & materials'},
 mockup:{name:'3D Studio',mode:'3d',desc:'Create mockups and apply foil and chrome effects.',library:'3D effects & mockups'},
 type:{name:'Typography Studio',mode:'static',desc:'Compose and manipulate typographic assets.',library:'Typography'}
};
const params=new URLSearchParams(location.search),route=params.get('studio'),bentoRoute=route==='bento',colorRoute=route==='color',logoRoute=route==='logo3d';let active=Object.hasOwn(STUDIO,route)?route:null;
const body=document.body;body.dataset.suite='1';body.dataset.studio=colorRoute?'color':bentoRoute?'bento':logoRoute?'logo3d':active||'home';
const by=id=>document.getElementById(id);
const node=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!==undefined)n.textContent=txt;return n};
const btn=(txt,fn,cl='suite-btn')=>{const b=node('button',cl,txt);b.type='button';b.onclick=fn;return b};
const url=(studio,id,extra)=>{const u=new URL(location.href);u.search='';u.hash='';if(studio)u.searchParams.set('studio',studio);if(id)u.searchParams.set('project',id);if(extra)Object.entries(extra).forEach(([k,v])=>u.searchParams.set(k,v));return u.href};
let typeMode='compose';
const timelineMode=()=>active==='motion'||(active==='type'&&typeMode==='animate');
const mode=()=>timelineMode()?'motion':active?STUDIO[active].mode:'static';
const typeOf=r=>{if(r.studio&&STUDIO[r.studio])return r.studio;if(r.data?.scene3d)return '3d';const ls=r.data?.layers?.list||[];if(ls.some(x=>['foil','lc','ci','ms'].includes(x.s?.fx)&&x.s?.ltype==='effect'))return 'mockup';if(ls.some(x=>x.kf?.length)||r.data?.tl?.kf?.length)return 'motion';if(ls.some(x=>x.s?.elk==='text')&&ls.every(x=>x.s?.elk==='text'||x.s?.ltype==='effect'))return 'type';return 'design'};
let archivedOnly=false;
function projectItem(record){
 const card=node('article','suite-project-item');
 card.append(projectCard(record,()=>go(typeOf(record),record.id)));
 const actions=node('details','suite-project-actions');
 const trigger=node('summary','','Actions');
 trigger.setAttribute('aria-label','Actions for '+(record.name||'Untitled project'));
 const rename=btn('Rename',()=>{
  const name=node('input');name.value=record.name||'';name.setAttribute('aria-label','Project name');
  const d=modal('Rename project');
  d.append(name,btn('Cancel',close),btn('Save',safe(async()=>{
   const value=name.value.trim();if(!value){name.focus();return}
   const latest=await IDB.get('projects',record.id);if(!latest)throw Error('Project no longer exists.');
   await write('projects',{...latest,name:value});close();await renderHub();
  })));
  name.focus();
 });
 const duplicate=btn('Duplicate',safe(async()=>{
  const latest=await IDB.get('projects',record.id);if(!latest)throw Error('Project no longer exists.');
  await write('projects',{...latest,id:newId(),name:(latest.name||'Untitled')+' copy',updated:Date.now()});
  await renderHub();
 }));
 const archive=btn(record.archived?'Restore':'Archive',safe(async()=>{
  const latest=await IDB.get('projects',record.id);if(!latest)throw Error('Project no longer exists.');
  await write('projects',{...latest,archived:!latest.archived});await renderHub();
 }));
 const remove=btn('Delete',safe(async()=>{
  if(!confirm('Delete '+(record.name||'this project')+' and its studio documents from this browser?'))return;
  const documents=(await savedProjects()).filter(r=>r.parentId===record.id);
  for(const document of documents)await IDB.del('projects',document.id);
  await IDB.del('projects',record.id);await renderHub();
 }));
 const backup=btn('Export project backup',safe(()=>exportProject(record)));
 actions.append(trigger,rename,duplicate,archive,backup,remove);card.append(actions);return card;
}
const fmt=r=>r.updated?new Date(r.updated).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'Template';
const savedProjects=async()=>{const rows=await IDB.all('projects');return rows.sort((a,b)=>(b.updated||0)-(a.updated||0))};
const assetRows=async()=> (await IDB.all('templates')).filter(r=>r.suiteAsset===true).sort((a,b)=>(b.updated||0)-(a.updated||0));
let parentProject=null;
const rootId=record=>record.parentId||record.id;
const currentRoot=()=>parentProject?.id||PRJ.id;
const write=IDB.put.bind(IDB);
IDB.put=function(storeName,record){
 if(storeName==='projects'&&active&&record.id===PRJ.id){
  record={...record,studio:active};
  if(parentProject)record.parentId=parentProject.id;
 }
 return write(storeName,record);
};
/* Never add an object just by entering a studio. */
TOOL.onWorkspace=()=>{};
const oldSet=wsSet;let motionTime=null;
wsSet=function(id,quiet){oldSet(mode(),true);if(!timelineMode()){stopPlay();TL.auto=false;paused=true}if(!quiet&&active)say(STUDIO[active].name)};
const oldAuto=libAuto;libAuto=function(){oldAuto();if(active)body.dataset.lib='open'};
const oldHome=homeOpen;
let suiteReady=false;
let hubView='studios',query='',hubEpoch=0;
const hub=node('main','suite-hub');hub.setAttribute('aria-label','GALVURE Lab home');
const nav=node('nav','suite-nav');nav.setAttribute('aria-label','Lab navigation');const wm=node('div','suite-wordmark');wm.append('GALVURE ',node('span','','LAB'));nav.append(wm);
const main=node('section','suite-main');hub.append(nav,main);body.append(hub);
const dialog=node('dialog','suite-dialog');body.append(dialog);
const close=()=>dialog.close();
function modal(title,desc){dialog.replaceChildren(node('h2','',title));if(desc)dialog.append(node('p','',desc));if(!dialog.open)dialog.showModal();return dialog}
function message(error){const text=error instanceof Error?error.message:String(error);if(HOME.open){modal('Could not complete the action',text).append(btn('Close',close))}else say(text,1)}
const safe=fn=>async(...args)=>{try{return await fn(...args)}catch(e){message(e)}};
async function saveCurrent(){if(HOME.open||!PRJ.id)return;if(busy||rec)throw Error('Finish or cancel the current export first.');histCommit();await autosave(true);if(SAVE.st==='failed')throw Error('Your project could not be saved. Export an editable GLV file before leaving.');if(!(await IDB.get('projects',PRJ.id)))throw Error('Project storage is unavailable. Export a GLV file before leaving.')}
function rememberDocumentView(){
 if(!active||!PRJ.id||HOME.open)return;
 store.set('suite.view.'+PRJ.id,{x:VIEW.x,y:VIEW.y,z:VIEW.z,head:TL.head,typeMode,project:LY.proj});
}
function restoreDocumentView(){
 const view=store.get('suite.view.'+PRJ.id,null);
 if(!view)return;
 if([view.x,view.y,view.z].every(Number.isFinite)&&view.z>0){
  Object.assign(VIEW,{x:view.x,y:view.y,z:view.z});applyView();
 }
 if(view.project)lyProject();
 if(timelineMode()&&Number.isFinite(view.head)){
  TL.head=Math.max(0,Math.min(TL.dur,view.head));renderTL();refresh();
 }
}
async function go(studio,id,extra){await saveCurrent();rememberDocumentView();location.href=url(studio,id,extra)}
let switchingStudio=false;
async function enter(studio){
 if(studio===active||switchingStudio)return;
 if(!active){await go(studio,null,{new:'1'});return}
 switchingStudio=true;
 try{
  await saveCurrent();rememberDocumentView();
  const source=await IDB.get('projects',PRJ.id);
  const parent=await IDB.get('projects',rootId(source));
  if(!parent)throw Error('The parent project could not be opened.');
  let target=(await savedProjects()).find(r=>rootId(r)===parent.id&&typeOf(r)===studio);
  if(!target){
   const id=parent.id+'--'+studio;
   const legacy=studio==='design'&&typeOf(parent)==='3d'&&parent.data?.layers?.list?.some(layer=>layer.s?.ltype==='effect');
   if(legacy){
    const data=clone(parent.data);delete data.scene3d;
    target={id,parentId:parent.id,name:parent.name,studio,data,updated:Date.now()};
    await write('projects',target);
   }else{
    location.href=url(studio,null,{parent:parent.id});
    return;
   }
  }
  location.href=url(studio,target.id);
 }finally{switchingStudio=false}
}
const paths={
 color:'<rect width="320" height="190" fill="#151011"/><rect x="26" y="30" width="62" height="130" rx="8" fill="#4a0e12"/><rect x="94" y="30" width="62" height="130" rx="8" fill="#8c1d24"/><rect x="162" y="30" width="62" height="130" rx="8" fill="#d94e57"/><rect x="230" y="30" width="62" height="130" rx="8" fill="#f6f3ee"/>',
 bento:'<rect width="320" height="190" fill="#17171a"/><rect x="18" y="18" width="172" height="101" rx="12" fill="#a10700"/><rect x="202" y="18" width="100" height="47" rx="12" fill="#f1eae3"/><rect x="202" y="77" width="100" height="95" rx="12" fill="#3a3b40"/><rect x="18" y="131" width="80" height="41" rx="12" fill="#76777b"/><rect x="110" y="131" width="80" height="41" rx="12" fill="#eee6e0"/>',
 design:'<defs><linearGradient id="d" x2="1" y2="1"><stop stop-color="#fafafa"/><stop offset=".55" stop-color="#777"/><stop offset="1" stop-color="#171719"/></linearGradient><linearGradient id="r"><stop stop-color="#680300"/><stop offset=".7" stop-color="#fd3d32"/><stop offset="1" stop-color="#a10700"/></linearGradient></defs><rect width="320" height="190" fill="#17171a"/><ellipse cx="27" cy="17" rx="176" ry="171" fill="url(#d)"/><path d="M38 190Q146 61 320 42V112Q159 119 38 190" fill="url(#r)"/><path d="M38 190Q146 61 320 42" fill="none" stroke="#ff9b94" opacity=".5"/>',
 motion:'<defs><linearGradient id="m"><stop stop-color="#201b1e"/><stop offset="1" stop-color="#c71d16"/></linearGradient></defs><rect width="320" height="190" fill="#151518"/>'+Array.from({length:10},(_,i)=>'<rect x="'+(27+i*19)+'" y="'+(46-i*2)+'" width="84" height="115" rx="7" fill="url(#m)" fill-opacity="'+(.1+i*.055)+'" stroke="#ed7068" stroke-opacity="'+(.12+i*.07)+'"/>').join(''),
 '3d':'<defs><linearGradient id="metal" x2=".7" y2="1"><stop stop-color="#161619"/><stop offset=".2" stop-color="#f9fafb"/><stop offset=".39" stop-color="#69696d"/><stop offset=".58" stop-color="#17171b"/><stop offset=".77" stop-color="#e0e0e3"/><stop offset="1" stop-color="#3d0c0a"/></linearGradient></defs><rect width="320" height="190" fill="#151518"/><path d="M21 147C3 102 58 47 100 67C150 89 139 10 190 22C233 32 206 104 264 70C322 35 343 126 293 158C245 190 207 144 158 157C105 171 61 198 21 147Z" fill="url(#metal)" stroke="#a9a9ac" stroke-width=".7"/><path d="M45 145C112 103 102 79 145 79S213 153 292 101" fill="none" stroke="#ed7068" stroke-width="3" opacity=".8"/>',
 type:'<defs><linearGradient id="t" x2=".3" y2="1"><stop stop-color="#f9f9f9"/><stop offset=".55" stop-color="#9b9b9d"/><stop offset="1" stop-color="#da342a"/></linearGradient></defs><rect width="320" height="190" fill="#161618"/>'+Array.from({length:8},(_,i)=>'<text x="'+(55+i*6)+'" y="'+(154+i*2)+'" font-family="Arial, sans-serif" font-weight="900" font-size="173" fill="none" stroke="#ba3029" stroke-opacity=".45">A</text>').join('')+'<text x="55" y="154" font-family="Arial, sans-serif" font-weight="900" font-size="173" fill="url(#t)">A</text>'
};
paths.mockup=paths['3d'];
paths.logo3d='<defs><linearGradient id="lg3" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#eef3ff"/><stop offset=".46" stop-color="#7aa7ff"/><stop offset=".5" stop-color="#140f14"/><stop offset=".56" stop-color="#5a2a1c"/><stop offset="1" stop-color="#f4c9a8"/></linearGradient><radialGradient id="lgg" cx=".5" cy=".5" r=".5"><stop stop-color="#7aa7ff" stop-opacity=".45"/><stop offset="1" stop-color="#7aa7ff" stop-opacity="0"/></radialGradient></defs><rect width="320" height="190" fill="#0b0d10"/><circle cx="160" cy="95" r="92" fill="url(#lgg)"/><path d="M160 18C170 72 184 86 238 95C184 104 170 118 160 172C150 118 136 104 82 95C136 86 150 72 160 18Z" fill="url(#lg3)" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>';
function art(k){const a=node('div','suite-art');a.setAttribute('aria-hidden','true');a.innerHTML='<svg viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'+paths[k]+'</svg>';return a}
function projectCard(r,action,caption){const b=btn('',safe(action),'suite-project');if(r.thumb||r.preview){const im=node('img');im.alt='';im.loading='lazy';im.src=r.thumb||r.preview;b.append(im)}else b.append(node('div','suite-empty-thumb'));b.append(node('strong','',r.name||'Untitled'),node('small','',caption||STUDIO[typeOf(r)].name+' · '+fmt(r)));return b}
function setView(v){hubView=v;query='';renderHub()}
const viewNames={studios:'Studios',projects:'Projects',assets:'Assets',templates:'Templates'};
const themeButton=btn('Toggle theme',()=>by('theme').click());themeButton.setAttribute('aria-label','Toggle light or dark theme');
const navBtns={};Object.entries(viewNames).forEach(([k,v])=>{const b=btn(v,()=>setView(k),'');navBtns[k]=b;nav.append(b)});nav.append(themeButton,node('small','','Local creative workspace'));
async function renderHub(){const e=++hubEpoch;Object.entries(navBtns).forEach(([k,b])=>b.setAttribute('aria-current',k===hubView?'true':'false'));
 const rows=await savedProjects(),assets=await assetRows();
 HOME.user=(await IDB.all('templates')).filter(r=>!r.suiteAsset&&!r.suiteImport&&!r.suiteFont).map(r=>({...r,category:r.category||'My templates'}));if(e!==hubEpoch)return;
 const q=query.toLowerCase(),match=r=>!q||String(r.name||'').toLowerCase().includes(q);
 const wasFocused=document.activeElement?.id==='suite-search';const caret=wasFocused?document.activeElement.selectionStart:0;
 main.replaceChildren();const top=node('div','suite-top'),search=node('input');search.id='suite-search';search.type='search';search.placeholder='Search projects, assets, templates…';search.setAttribute('aria-label','Search');search.value=query;search.oninput=()=>{query=search.value;renderHub()};top.append(btn('New project',()=>chooseStudio('new'),'suite-btn suite-primary'),search);main.append(top);
 if(hubView==='studios'){
   const title=node('h1');title.append('GALVURE ',node('span','','LAB'));main.append(title);
   const cards=node('div','suite-cards');for(const k of ['design','type','motion','mockup','3d','logo3d','bento','color']){const v=k==='color'?{name:'Color Lab',desc:'Build palettes and present color systems in motion.'}:k==='logo3d'?{name:'Logo 3D',desc:'Turn any logo into chrome, glass, foil or 3D visuals: stills, loops, 3D models and web embeds.'}:k==='bento'?{name:'Bento Maker',desc:'Build modular layouts, add media, animate cards and export for design or web.'}:STUDIO[k],b=btn('',safe(()=>k==='bento'||k==='color'||k==='logo3d'?go(k):enter(k)),'suite-card');b.setAttribute('aria-label','Open '+v.name);const cp=node('div','suite-card-copy');cp.append(node('strong','',v.name),node('span','desc',v.desc),node('span','open','Open studio →'));b.append(art(k),cp);cards.append(b)}
   const lower=node('div','suite-lower'),recent=node('section','suite-section');recent.append(node('h2','','Recent projects'));const grid=node('div','suite-grid');rows.filter(r=>!r.parentId&&!r.archived&&match(r)).slice(0,4).forEach(r=>grid.append(projectCard(r,()=>go(typeOf(r),r.id))));if(!grid.children.length)recent.append(node('p','suite-note','No saved projects yet. Open a studio to begin.'));else recent.append(grid);lower.append(recent);
   const quick=node('section','suite-section suite-actions');quick.append(node('h2','','Quick actions'),btn('Import project',()=>by('suite-file').click()),btn('Shared assets',()=>setView('assets')),btn('Browse templates',()=>setView('templates')));lower.append(quick);main.append(lower,cards)
 }else{
   main.append(node('h1','',viewNames[hubView]));const grid=node('div','suite-grid');
   if(hubView==='projects'){
    const groups=node('div','suite-type-modes');groups.setAttribute('role','group');groups.setAttribute('aria-label','Project status');
    for(const [flag,label] of [[false,'Active'],[true,'Archived']]){
      const filter=btn(label,()=>{archivedOnly=flag;renderHub()});
      filter.setAttribute('aria-pressed',String(archivedOnly===flag));groups.append(filter);
    }
    main.append(groups);
    rows.filter(r=>!r.parentId&&Boolean(r.archived)===archivedOnly&&match(r)).forEach(r=>grid.append(projectItem(r)));
   }
   if(hubView==='assets'){main.append(node('p','','Reusable layer bundles saved from any studio. Open a copy in the studio you choose.'));assets.filter(match).forEach(r=>grid.append(projectCard(r,()=>chooseStudio('asset',r.id),'Shared asset · '+fmt(r))))}
   if(hubView==='templates'){main.append(node('p','','Existing GALVURE starter projects.'));tplAll().filter(r=>!r.suiteAsset&&match(r)).forEach((r)=>grid.append(projectCard(r,()=>openTemplate(r),r.category||'Template')))}
   const sec=node('section','suite-section');if(grid.children.length)sec.append(grid);else sec.append(node('p','suite-note','Nothing to show yet.'));main.append(sec)
 }
 if(wasFocused){search.focus();try{search.setSelectionRange(caret,caret)}catch(_){}}
}
function chooseStudio(action,id){const d=modal(action==='asset'?'Open asset in…':'Create project','Choose a separate studio.');for(const [k,v] of Object.entries(STUDIO))d.append(btn(v.name,safe(async()=>{close();await go(k,null,action==='asset'?{asset:id}:{new:'1'})})));if(action==='new')d.append(btn('Bento Maker',safe(async()=>{close();await go('bento',null,{new:'1'})})));d.append(node('p','suite-note','Your existing projects remain unchanged.'),btn('Cancel',close))}
async function openTemplate(t){const k=typeOf(t);const id=newId();await write('projects',{id,name:t.name,studio:k,data:clone(t.data),thumb:t.thumb||t.preview,updated:Date.now()});await go(k,id)}
const projectFonts=window.GalvureProjectFonts=new Map();
const fontRecords=async()=> (await IDB.all('templates')).filter(record=>record.suiteFont===true&&record.parentId===currentRoot());
async function registerFont(record){
 if(projectFonts.has(record.fontKey))return;
 const response=await fetch(record.fontData),family='GalvureLocal'+record.fontKey.replace(/[^a-z0-9]/gi,'');
 const face=new FontFace(family,await response.arrayBuffer());
 await face.load();document.fonts.add(face);projectFonts.set(record.fontKey,family);
}
async function addProjectFont(blob,name,license){
 const record={id:newId(),fontKey:'project-font-'+newId(),name,license,suiteFont:true,parentId:currentRoot(),fontData:await readDataUrl(blob)};
 await registerFont(record);await write('templates',record);
 if(!LY.proj&&S.elk==='text'&&!LY.list[LY.sel]?.locked){histCommit();S.elfont=record.fontKey;changed('elfont');histCommit('Apply project font')}
 say('Font added to this project.');
 return record;
}
async function openProjectFonts(){
 const d=modal('Project fonts','Import a font file you have permission to use and share with this project.');
 const file=node('input');file.type='file';file.accept='.ttf,.otf,.woff,.woff2';
 const license=node('input');license.placeholder='License or permission';license.setAttribute('aria-label','Font license or permission');
 d.append(file,license,btn('Import font',safe(async()=>{
  const font=file.files[0];
  if(!font||!license.value.trim()){say('Select a font and enter its license or permission.',1);return}
  await addProjectFont(font,font.name.replace(/\.[^.]+$/,''),license.value.trim());await openProjectFonts();
 })));
 for(const font of await fontRecords()){
  const apply=btn(font.name,safe(async()=>{
   if(LY.proj||S.elk!=='text'||LY.list[LY.sel]?.locked){say('Select an unlocked text layer.',1);return}
   await registerFont(font);histCommit();S.elfont=font.fontKey;changed('elfont');histCommit('Apply project font');close();
  }));
  apply.style.fontFamily=projectFonts.get(font.fontKey)||'';apply.title=font.license;d.append(apply);
 }
 d.append(btn('Close',close));
}
const projectSchema='galvure-lab-project';
function sceneAssetKeys(documents){
 return [...new Set(documents.flatMap(record=>Object.values(record.data?.scene3d?.assets||{}).flatMap(asset=>[
  ...(asset.type==='svg'?[]:[asset.id]),...(asset.resources||[]).map(resource=>resource.key)
 ]).filter(Boolean)))];
}
const readDataUrl=blob=>new Promise((resolve,reject)=>{
 const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
});
async function exportProject(root){
 const children=(await savedProjects()).filter(record=>record.parentId===root.id);
 const documents=[root,...children];
 const assets=(await assetRows()).filter(asset=>asset.parentId===root.id);
 for(const record of [...documents,...assets])assertTransferable(record.data);
 const keys=sceneAssetKeys([...documents,...assets]),blobs=[];
 if(keys.length){
  const assets3d=await window.__lab.studio3d.assetStore();
  for(const key of keys){
   const blob=await assets3d.get(key);
   if(!blob)throw Error('A 3D dependency is missing. Relink the asset before exporting this project.');
   blobs.push({key,data:await readDataUrl(blob)});
  }
 }
 const fonts=(await IDB.all('templates')).filter(record=>record.suiteFont&&record.parentId===root.id);
 const data={schema:projectSchema,version:1,documents,assets,blobs,fonts};
 dl(new Blob([JSON.stringify(data)],{type:'application/json'}),(root.name||'Galvure project')+'.galvure');
}
async function importProject(bundle){
 const {documents,assets,blobs,fonts=[]}=bundle;
 if(bundle.version!==1||!Array.isArray(documents)||!documents.length||!Array.isArray(assets)||!Array.isArray(blobs))throw Error('Unsupported project backup.');
 if(documents.some(record=>!record?.data||!Object.hasOwn(STUDIO,record.studio||typeOf(record)))||new Set(documents.map(typeOf)).size!==documents.length)throw Error('The backup contains invalid studio documents.');
 const required=sceneAssetKeys([...documents,...assets]),packed=new Map(blobs.map(blob=>[blob.key,blob.data]));
 if(required.some(key=>!/^data:[^,]*;base64,/.test(packed.get(key)||'')))throw Error('The backup is missing a 3D dependency.');
 if(required.length){
  const assets3d=await window.__lab.studio3d.assetStore();
  for(const key of required){
   if(await assets3d.get(key))continue;
   const response=await fetch(packed.get(key));await assets3d.put(key,await response.blob());
  }
 }
 if(!Array.isArray(fonts)||fonts.some(font=>!font?.fontKey||!/^data:[^,]*;base64,/.test(font.fontData||'')))throw Error('The backup contains invalid font data.');
 const root=documents[0],id=newId(),writtenProjects=[],writtenAssets=[];
 try{
  for(const record of documents.slice(1)){
   const studio=typeOf(record),docId=id+'--'+studio;
   await write('projects',{...record,id:docId,parentId:id,studio,archived:false});
   writtenProjects.push(docId);
  }
  for(const asset of assets){
   const assetId=newId();
   await write('templates',{...asset,id:assetId,parentId:id,suiteAsset:true});
   writtenAssets.push(assetId);
  }
  for(const font of fonts){const fontId=newId();await write('templates',{...font,id:fontId,parentId:id,suiteFont:true});writtenAssets.push(fontId)}
  await write('projects',{...root,id,parentId:null,studio:typeOf(root),archived:false,updated:Date.now()});
 }catch(error){
  await Promise.allSettled([...writtenProjects.map(key=>IDB.del('projects',key)),...writtenAssets.map(key=>IDB.del('templates',key))]);
  throw error;
 }
 await go(typeOf(root),id);
}
const input=node('input');input.id='suite-file';input.type='file';input.accept='.glv,.galvure,.json,.psd,image/*';input.hidden=true;body.append(input);
input.onchange=safe(async()=>{const f=input.files[0];input.value='';if(!f)return;if(/\.(glv|galvure|json)$/i.test(f.name)){const data=JSON.parse(await f.text());if(data?.schema===projectSchema){await importProject(data);return}if(data._tool&&data._tool!==TOOL.id)throw Error('This project belongs to a different tool.');const id=newId(),k=typeOf({data});await write('projects',{id,name:f.name.replace(/\.[^.]+$/,''),studio:k,data,updated:Date.now()});await go(k,id)}else{const id=newId(),b=await f.arrayBuffer();await write('templates',{id,suiteImport:true,category:'Pending import',name:f.name,bytes:b,mime:f.type});await go('design',null,{import:id})}});
/* Hub remains separate from the working editor, and never shares its navigation tabs. */
homeRender=async function(){if(!active)await renderHub()};
homeOpen=async function(){if(!suiteReady)return;if(!active){HOME.open=true;body.classList.add('inhome');by('home').hidden=true;await renderHub();return}await go(null)};
const suiteHead=node('div','suite-head');
window.addEventListener('galvure-pick-scene-image',safe(async event=>{
 const root=currentRoot(),assets=(await assetRows()).filter(asset=>!asset.parentId||asset.parentId===root);
 const images=assets.flatMap(asset=>(asset.data?.layers?.list||[]).flatMap(layer=>{
  const url=layer.m?.url;
  return /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/i.test(url||'')?[{name:layer.m.name||asset.name,url}]:[];
 }));
 const d=modal('Project images','Import an image as a scene texture, or extrude an SVG logo.');
 if(!images.length)d.append(node('p','suite-note','Save artwork or a picture layer to Shared assets in this project.'));
 for(const image of images)d.append(btn(image.name,safe(async()=>{
  const response=await fetch(image.url),blob=await response.blob();
  const ext={'image/svg+xml':'svg','image/jpeg':'jpg','image/webp':'webp'}[blob.type]||'png';
  await event.detail(new File([blob],image.name.replace(/\.[^.]+$/,'')+'.'+ext,{type:blob.type}));
  close();
 })));
 d.append(btn('Close',close));
}));
window.addEventListener('galvure-scene-preview',safe(async event=>{
 if(active!=='3d'||!PRJ.id)return;
 const preview=event.detail;
 if(typeof preview!=='string'||!preview.startsWith('data:image/'))throw Error('Could not save the 3D preview.');
 const name=(PRJ.name||'3D scene')+' — preview';
 const layer=blankLayer('shape');
 Object.assign(layer,{name,vis:true,s:elState('media'),m:{t:'img',url:preview,name}});
 await write('templates',{id:newId(),name,parentId:currentRoot(),category:'Shared assets',suiteAsset:true,studio:'design',data:{layers:{sel:0,list:[layer]}},thumb:preview,updated:Date.now()});
 say('3D preview saved to this project’s Shared assets.');
}));
const studioIcons={design:'<rect x="3" y="3" width="14" height="14" rx="2"/><path d="M5 14l4-5 3 3 2-2 3 4"/>',motion:'<rect x="3" y="4" width="14" height="12" rx="2"/><path d="m8 7 5 3-5 3z"/>','3d':'<path d="m10 2 7 4v8l-7 4-7-4V6zM3 6l7 4 7-4M10 10v8"/>',type:'<path d="M4 5h12M10 5v12M7 17h6"/>'};
studioIcons.mockup='<rect x="3" y="4" width="14" height="12" rx="2"/><path d="m5 13 3-3 3 2 3-5"/>';
const studioButtons={};
let libtools,fxInspector,fxHint,fxBrowser,fxTabs,fxSettings,designTitle,resizeHandles=[];
const layout=()=>store.get('suite.layout.'+active,{left:300,right:320,layers:260,timeline:220,effects:270});
function sizes(){const app=document.querySelector('.app'),w=app.clientWidth,h=app.clientHeight,p=layout(),center=Math.max(280,Math.round(w*.32));const l=Math.max(180,Math.min(p.left,w-center-180)),r=Math.max(180,Math.min(p.right,w-l-center));app.style.setProperty('--suite-left',l+'px');app.style.setProperty('--suite-right',r+'px');app.style.setProperty('--suite-layers',Math.max(115,Math.min(p.layers,h-180))+'px');app.style.setProperty('--suite-timeline',Math.max(120,Math.min(p.timeline,h-180))+'px');app.style.setProperty('--suite-effects',Math.max(100,Math.min(p.effects,h-150))+'px');requestAnimationFrame(fitView)}
function resizeGrip(key,orientation,sign,host){const grip=node('div','suite-grip suite-grip-'+key);grip.tabIndex=0;grip.setAttribute('role','separator');grip.setAttribute('aria-orientation',orientation);grip.setAttribute('aria-label','Resize '+key+' panel');const move=d=>{const p=layout();p[key]=Math.max(100,Math.min(2000,p[key]+d*sign));store.set('suite.layout.'+active,p);sizes()};grip.addEventListener('keydown',e=>{const d=orientation==='vertical'?{ArrowLeft:-12,ArrowRight:12}[e.key]:{ArrowUp:-12,ArrowDown:12}[e.key];if(d){e.preventDefault();move(d)}});grip.addEventListener('pointerdown',e=>{if(!matchMedia('(min-width:901px)').matches)return;e.preventDefault();grip.setPointerCapture(e.pointerId);let last=orientation==='vertical'?e.clientX:e.clientY;const drag=e=>{const n=orientation==='vertical'?e.clientX:e.clientY;move(n-last);last=n};const done=()=>{grip.removeEventListener('pointermove',drag);grip.removeEventListener('pointerup',done);grip.removeEventListener('pointercancel',done)};grip.addEventListener('pointermove',drag);grip.addEventListener('pointerup',done);grip.addEventListener('pointercancel',done)});host.append(grip);return grip}
function syncInspector(){if(!active||!fxInspector)return;const panel=by('panel'),selected=!LY.proj&&S.ltype==='effect',effectTab=by('suite-effect-tab');panel.dataset.suiteEffect=selected?'1':'0';effectTab.disabled=!selected;if(!selected&&panel.dataset.pt==='effect')by('ptabs').querySelector('[data-p=design]').click();fxInspector.hidden=panel.dataset.pt!=='effect'||!selected;fxHint.hidden=!selected||panel.dataset.pt!=='design';if(designTitle)designTitle.textContent=active==='type'?'Typography':active==='3d'?'Scene':'Properties';}
async function saveArtworkAsset(){
 if(busy||rec)return;
 const [a,b]=RATIOS[EX.ratio],scale=720/Math.max(a,b),canvas=node('canvas');
 canvas.width=Math.max(1,Math.round(a*scale));canvas.height=Math.max(1,Math.round(b*scale));
 drawTo(canvas,canvas.width,canvas.height,TL.head||0);
 const name=(PRJ.name||'Design')+' — artwork',preview=canvas.toDataURL('image/png');
 const layer=blankLayer('shape');
 Object.assign(layer,{name,vis:true,s:elState('media'),m:{t:'img',url:preview,name}});
 await write('templates',{id:newId(),name,parentId:currentRoot(),category:'Shared assets',suiteAsset:true,studio:'design',data:{layers:{sel:0,list:[layer]}},thumb:preview,updated:Date.now()});
 say('Artwork saved to this project’s Shared assets.');
}
function openPathEditor(){
 const existing=!LY.proj&&S.elk==='shape'&&S.elshape==='path'?LY.list[LY.sel]:null;
 const d=modal(existing?'Edit vector path':'Create vector path','Use the 100 × 100 grid to place anchor points. Edit the path data for Bézier curves.');
 const field=node('textarea');field.rows=4;field.maxLength=16000;field.setAttribute('aria-label','SVG path data');
 field.value=existing?S.elpath:'';
 const error=node('p','note');error.setAttribute('role','status');
 const grid=node('canvas','suite-path-canvas');grid.width=grid.height=320;grid.setAttribute('aria-label','Path canvas. Use the path data field for keyboard editing.');
 const color=node('input');color.type='color';color.value=existing?S.elcol:'#a10700';color.setAttribute('aria-label','Path fill');
 
 const valid=()=>/^[Mm][MmZzLlHhVvCcSsQqTtAaEe0-9.,+\s-]*$/.test(field.value.trim());
 function render(){
  const ctx=grid.getContext('2d');ctx.setTransform(3.2,0,0,3.2,0,0);ctx.clearRect(0,0,100,100);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,100,100);ctx.strokeStyle='#e2e2e2';ctx.lineWidth=.3;
  ctx.beginPath();for(let i=10;i<100;i+=10){ctx.moveTo(i,0);ctx.lineTo(i,100);ctx.moveTo(0,i);ctx.lineTo(100,i)}ctx.stroke();
  if(!valid())return;
  const path=new Path2D(field.value);ctx.fillStyle=color.value;ctx.globalAlpha=.28;ctx.fill(path);ctx.globalAlpha=1;ctx.strokeStyle=color.value;ctx.lineWidth=.65;ctx.stroke(path);
 }
 grid.onclick=event=>{
  const box=grid.getBoundingClientRect(),x=Math.round(100*(event.clientX-box.left)/box.width),y=Math.round(100*(event.clientY-box.top)/box.height);
  const next=(field.value.trim()?'L':'M')+x+' '+y;
  field.value=(field.value.trim()+' '+next).trim();render();
 };
 field.oninput=color.oninput=render;
 const gridActions=node('div','suite-keyframe-row');gridActions.append(
  btn('Close contour',()=>{if(valid()&&!/z$/i.test(field.value.trim())){field.value=field.value.trim()+' Z';render()}}),
  btn('Clear',()=>{field.value='';render()}));
 const commit=btn(existing?'Update vector layer':'Add vector layer',()=>{
  if(!valid()){error.textContent='Enter valid SVG path data starting with M.';return}
  if(existing&&(existing.locked||LY.list[LY.sel]!==existing)){error.textContent='Select the original unlocked layer to update it.';return}
  histCommit();
  if(existing){S.elpath=field.value;S.elcol=color.value;changed('elpath')}
  else lyAddEl('shape',null,'Vector path',{elshape:'path',elpath:field.value,elcol:color.value});
  histCommit('Edit vector path');close();
 });
 const download=btn('Download SVG',()=>{
  if(!valid()){error.textContent='Enter valid SVG path data starting with M.';return}
  const markup='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="'+color.value+'" d="'+field.value.trim()+'"/></svg>';
  dl(new Blob([markup],{type:'image/svg+xml'}),'galvure-path.svg');
 });
 d.append(grid,gridActions,field,color,error,commit,download,btn('Cancel',close));render();
}
function openPatternEditor(){
 const d=modal('Create pattern','Edit a repeating tile, then save it as SVG or insert it into this composition.');
 const controls=node('div','suite-pattern-fields'),preview=node('div','suite-pattern-preview');
 preview.setAttribute('role','img');preview.setAttribute('aria-label','Repeating pattern preview');
 const field=(label,input)=>{const wrap=node('label');wrap.append(node('span','',label),input);controls.append(wrap);return input};
 const select=(label,items)=>{const el=node('select');for(const item of items)el.append(node('option','',item));return field(label,el)};
 const input=(label,type,initial)=>{const el=node('input');el.type=type;el.value=initial;return field(label,el)};
 const motif=select('Motif',['Circle','Square','Diamond','Triangle']);
 const repeat=select('Repeat',['Grid','Brick','Half-drop','Mirror']);
 const fill=input('Motif color','color','#f2eade'),paper=input('Background','color','#251617');
 const size=input('Motif size (%)','range',65),spacing=input('Cell size (px)','range',64),angle=input('Rotation','range',0);
 const variation=input('Size variation (%)','range',0),seed=input('Seed','number',42);
 function range(el,min,max){el.min=min;el.max=max}
 range(size,5,100);range(spacing,16,160);range(angle,0,360);range(variation,0,70);range(seed,0,4294967295);
 const shapes={
  Circle:'<circle r="1"/>',Square:'<rect x="-1" y="-1" width="2" height="2"/>',
  Diamond:'<path d="M0 -1 1 0 0 1 -1 0Z"/>',Triangle:'<path d="M0 -1 1 1 -1 1Z"/>'
 };
 function build(){
  const cell=Number(spacing.value),period=cell*2,base=cell*Number(size.value)/200;
  let state=Number(seed.value)>>>0;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  let marks='';
  for(let row=0;row<2;row++)for(let col=0;col<2;col++){
   const radius=base*(1-Number(variation.value)/100*random());
   const x=(col+.5+(repeat.value==='Brick'?row*.5:0))*cell;
   const y=(row+.5+(repeat.value==='Half-drop'?col*.5:0))*cell;
   const mirror=repeat.value==='Mirror'&&col%2?-1:1;
   for(const offsetX of [-period,0,period])for(const offsetY of [-period,0,period]){
    if(x+offsetX < -cell||x+offsetX > period+cell||y+offsetY < -cell||y+offsetY > period+cell)continue;
    marks+='<g transform="translate('+(x+offsetX)+' '+(y+offsetY)+') rotate('+Number(angle.value)+') scale('+(radius*mirror)+' '+radius+')">'+shapes[motif.value]+'</g>';
   }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+period+' '+period+'" width="'+period+'" height="'+period+'"><rect width="100%" height="100%" fill="'+paper.value+'"/><g fill="'+fill.value+'">'+marks+'</g></svg>';
 }
 const url=()=> 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(build());
 const update=()=>{preview.style.backgroundImage='url("'+url()+'")';preview.style.backgroundSize=Number(spacing.value)*2+'px'};
 controls.addEventListener('input',update);
 d.append(controls,preview);
 d.append(btn('Download SVG tile',()=>dl(new Blob([build()],{type:'image/svg+xml'}),'galvure-pattern.svg')),
  btn('Insert tile',safe(async()=>{
   await lyAddFile(new File([build()],'galvure-pattern.svg',{type:'image/svg+xml'}));close();
  })),btn('Close',close));
 update();
}
let animationLibrary;
function installDesignLibraryNav(){
 const sections=[...by('libbody').querySelectorAll('section')].filter(section=>section.querySelector('.libh'));
 if(!sections.length)return;
 const saved=store.get('suite.design.category','');
 const pick=node('select');pick.setAttribute('aria-label','Browse graphics categories');
 const all=node('option','','All graphics and effects');all.value='';pick.append(all);
 for(const section of sections){
  const label=section.querySelector('.libh').textContent.trim();
  const option=node('option','',label);option.value=label;pick.append(option);
 }
 if([...pick.options].some(option=>option.value===saved))pick.value=saved;
 function apply(){
  for(const section of sections)section.classList.toggle('suite-category-off',!!pick.value&&section.querySelector('.libh').textContent.trim()!==pick.value);
 }
 pick.onchange=()=>{store.set('suite.design.category',pick.value);apply()};
 libtools.append(pick);apply();
}
function refreshTools(){
 libtools.replaceChildren();libtools.hidden=active==='3d'||active==='mockup';
 if(active==='design'){installDesignLibraryNav();libtools.append(btn('Create pattern',openPatternEditor),btn('Edit vector path',openPathEditor),btn('Save artwork to Shared assets',safe(saveArtworkAsset)));}
 const iconAction=(label,svg,fn)=>{const b=btn('',fn,'suite-tool-icon');b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+svg+'</svg>';return b};
 if(active==='type'){
 const strip=node('div','suite-quick-tools');strip.setAttribute('role','group');strip.setAttribute('aria-label','Typography quick tools');
 strip.append(iconAction('Font workshop','<path d="M3 19 10 4h4l7 15M6 14h12M2 21h20"/>',safe(async()=>{if(!window.GalvureFontWorkshop)await loadScript('src/font-workshop.js');window.GalvureFontWorkshop.open({dialog,button:btn,node,download:dl,install:safe(async (data,family)=>{await addProjectFont(new Blob([data],{type:'font/ttf'}),family,'Created in GALVURE Font Workshop');close()})});dialog.classList.add('suite-font-workspace');dialog.addEventListener('close',()=>dialog.classList.remove('suite-font-workspace'),{once:true})})));
 strip.append(iconAction('Add text','<path d="M3 5h12M9 5v14M5 19h8M19 9v8M15 13h8"/>',()=>lyAddEl('text',null,'Text')));
 const presets=[['Outline','outline','<path d="m4 19 6-14h3l7 14M7 13h10"/>'],['Stretch','plain','<path d="M3 6v12m18-12v12M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3"/>'],['Gradient','gradient','<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 8h16M4 12h16M4 16h16" stroke-opacity=".5"/>'],['Wave','wave','<path d="M3 13c3-11 6 11 9 0s6-11 9 0"/>'],['Repeat','repeat','<rect x="3" y="3" width="10" height="10"/><path d="M7 16h9V7M11 20h9v-9"/>'],['Extrude','extrude','<path d="m12 3 8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10"/>']];
 for(const [label,style,svg] of presets)strip.append(iconAction(label,svg,()=>{if(LY.proj||S.elk!=='text')lyAddEl('text',null,'Text');S.elstyle=style;if(label==='Stretch'){S.elwide=1.65;S.eltall=.85}changed('elstyle');histCommit('Typography: '+label)}));
 const modes=node('div','suite-type-modes');
 modes.setAttribute('role','group');modes.setAttribute('aria-label','Typography mode');
 for(const [id,label] of [['compose','Compose'],['lettering','Lettering'],['animate','Animate']]){
  const control=btn(label,()=>setTypeMode(id),'suite-btn');
  control.setAttribute('aria-pressed',String(typeMode===id));
  modes.append(control);
 }
 strip.classList.add('suite-lettering-tools');
 libtools.append(modes,btn('Project fonts',safe(openProjectFonts)),strip);
 }
 if(active==='motion'||active==='type'){
  const showEffects=btn('Browse graphics & effects',()=>{
   const show=body.dataset.suiteEffects!=='open';
   body.dataset.suiteEffects=show?'open':'closed';
   showEffects.setAttribute('aria-expanded',String(show));
  });
  showEffects.setAttribute('aria-expanded',String(body.dataset.suiteEffects==='open'));
  showEffects.setAttribute('aria-controls','libbody');
  libtools.append(showEffects);
 }
 animationLibrary?.();
}
function setTypeMode(next){
 if(active!=='type'||next===typeMode||busy||rec)return;
 stopPlay();paused=true;TL.auto=false;
 rememberPanels();
 typeMode=next;
 body.dataset.typeMode=next;
 body.dataset.suiteEffects='closed';
 wsSet(mode(),true);
 refreshTools();
 restorePanels();
 alignTimelineActions();
 by('ptabs').querySelector(next==='animate'?'[data-p=anim]':'[data-p=design]').click();
 if(next!=='animate'&&!canvasWindows.has('panel'))openCanvasWindow('panel');
 if(next==='animate'){
  if(!canvasWindows.has('lib'))openCanvasWindow('lib');
  if(!canvasWindows.has('tlpanel'))openCanvasWindow('tlpanel');
 }
 renderTL();refresh();syncInspector();
 libtools.querySelector('[aria-pressed="true"]')?.focus();
}
function applyStudio(k,initial=false){if(!STUDIO[k]||(!initial&&k===active))return;if(!initial&&(busy||rec)){say('Finish the current export before switching workspace.',1);return}
 if(!initial&&active==='motion'){motionTime={head:TL.head,auto:TL.auto};stopPlay()}
 active=k;alignTimelineActions();body.dataset.studio=k;body.dataset.lib='open';by('toolname').textContent=STUDIO[k].name;by('libtitle').textContent=STUDIO[k].library;document.title=STUDIO[k].name+' — GALVURE Lab';
 for(const [id,b] of Object.entries(studioButtons))b.setAttribute('aria-pressed',String(id===k));
 wsSet(mode(),true);if(k==='motion'){if(motionTime){TL.head=motionTime.head;TL.auto=motionTime.auto}paused=true}else{stopPlay();paused=true;TL.auto=false}
 by('ptabs').querySelector('[data-p=design]').click();body.dataset.mp='';by('mtabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false'));
 by('tlpanel').setAttribute('aria-label',k==='motion'?'Motion timeline':'Layers');if(k==='type')body.dataset.typeMode=typeMode;refreshTools();restorePanels();syncInspector();sizes();if(!LY.proj&&S.ltype==='effect')by('suite-effect-tab').click();
 if(!initial){try{history.replaceState(null,'',url(k,PRJ.id))}catch(e){}autosave(true)}
}
async function exportCurrentProject(){
 await saveCurrent();
 const record=await IDB.get('projects',currentRoot());
 if(!record)throw Error('Save this project before exporting a backup.');
 await exportProject(record);
}
function openExportPresets(){
 const key='suite.export.presets.'+active;
 const saved=store.get(key,[]),d=modal('Export presets','Save or reuse the current format, frame size and background settings.');
 const name=node('input');name.setAttribute('aria-label','Preset name');name.placeholder='Preset name';
 d.append(name,btn('Save current settings',()=>{
  const label=name.value.trim();if(!label){name.focus();return}
  const preset={name:label,fmt:EX.fmt,bg:EX.bg,ratio:EX.ratio,size:EX.size,fps:TL.fps};
  store.set(key,[...saved.filter(item=>item.name!==label),preset]);openExportPresets();
 }));
 for(const preset of saved){
  const row=node('div','suite-keyframe-row');
  row.append(btn(preset.name,()=>{
   if(!FMT[preset.fmt]||!RATIOS[preset.ratio]||(preset.fmt==='mp4'&&!mp4OK)||(preset.fmt==='webm'&&!webmOK)){
    say('This preset uses a format unavailable in this browser.',1);return;
   }
   Object.assign(EX,{fmt:preset.fmt,bg:preset.bg,ratio:preset.ratio,size:preset.size});
   TL.fps=preset.fps;close();exOpen();
  }),btn('Remove '+preset.name,()=>{store.set(key,saved.filter(item=>item.name!==preset.name));openExportPresets()}));
  d.append(row);
 }
 d.append(btn('Close',close));
}
function installExportMenu(){
 const build=exMenuBuild;
 exMenuBuild=function(){
  build();
  const menu=by('exmenu');
  const backup=btn('Download backup',safe(async()=>{menu.hidden=true;await exportCurrentProject()}),'exi');
  backup.setAttribute('role','menuitem');backup.append(node('em','','All studio documents and supported assets'));
  if(active==='3d'&&window.__lab?.studio3d?.active){
   const native=btn('Scene and render options',()=>{menu.hidden=true;window.__lab.studio3d.app?.exportDialog()},'exi');
   native.setAttribute('role','menuitem');native.append(node('em','','3D models, presets and renders'));
   menu.replaceChildren(backup,native);
  }else {
   const presets=btn('Export presets',()=>{menu.hidden=true;openExportPresets()},'exi');
   presets.setAttribute('role','menuitem');
   menu.lastElementChild?.before(backup,presets);
  }
 };
 const toggle=exMenuToggle;
 exMenuToggle=function(){if(by('exmenu').hidden)exMenuBuild();toggle()};
 by('exp').onclick=exMenuToggle;
 exMenuBuild();
}
function setupEditor(){suiteHead.setAttribute('role','group');suiteHead.setAttribute('aria-label','Switch workspace');for(const k of ['design','type','motion','mockup','3d']){const b=btn('',safe(()=>enter(k)),'suite-icon');b.innerHTML='<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+studioIcons[k]+'</svg>';b.title=STUDIO[k].name;b.setAttribute('aria-label',STUDIO[k].name);studioButtons[k]=b;suiteHead.append(b)}by('histgrp').after(suiteHead);installExportMenu();
 const previousCommands=cmdItems;
 cmdItems=function(){
  const commands=previousCommands();
  const scene=window.__lab?.studio3d?.active;
  const available=scene?[]:commands;
  available.push({l:'Save project',k:'',f:safe(async()=>{await saveCurrent();say('Project saved.')})});
  available.push({l:'Download backup',k:'',f:safe(exportCurrentProject)});
  if(!scene){
   available.push({l:'Find layer',k:'',f:openLayerSearch});
   available.push({l:'Reset panel layout',k:'',f:()=>{
    store.set(panelKey(),null);restorePanels();say('Panel layout reset for this workspace.');
   }});
  }
  return available;
 };
 by('back').title='Back to GALVURE Lab';by('back').setAttribute('aria-label','Back to GALVURE Lab');by('back').onclick=safe(()=>go(null));
 libtools=node('div','suite-library-head');const libhead=node('div','suite-library-bar');by('libtitle').before(libhead);libhead.append(by('libtitle'));const assetIcons=node('div','suite-asset-icons');for(const [label,draw,fn] of [['Shared assets','<rect x="3" y="6" width="14" height="11" rx="1"/><path d="M5 6V3h5l2 3"/>',()=>assetsDialog()],['Save asset','<path d="M10 3v9m-4-4 4 4 4-4M3 13v4h14v-4"/>',()=>transferDialog('library')]]){const b=btn('',fn,'suite-icon');b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+draw+'</svg>';assetIcons.append(b)}libhead.append(assetIcons);libhead.after(libtools);
 fxBrowser=node('div','suite-fx-browser');by('libbody').before(fxBrowser);fxBrowser.append(by('libbody'));
 fxInspector=node('section','suite-fx-inspector');fxInspector.setAttribute('aria-label','Selected effect settings');fxInspector.append(by('tabs'),by('pages'));by('panel').append(fxInspector);const effectTab=btn('Effect',()=>{if(effectTab.disabled)return;by('panel').dataset.pt='effect';by('ptabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===effectTab)));syncInspector()},'');effectTab.id='suite-effect-tab';effectTab.dataset.p='effect';effectTab.setAttribute('aria-pressed','false');by('ptabs').querySelector('[data-p=design]').after(effectTab);by('ptabs').addEventListener('click',()=>{syncInspector();if(by('panel').dataset.pt==='anim')tlStatus()});
 const compactIcon=(button,label,path)=>{button.title=label;button.setAttribute('aria-label',label);button.innerHTML='<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';};
 compactIcon(by('ptabs').querySelector('[data-p=design]'),'Design properties','<path d="M3 5h14M3 10h14M3 15h14"/><circle cx="7" cy="5" r="2" fill="var(--bg)"/><circle cx="13" cy="10" r="2" fill="var(--bg)"/><circle cx="8" cy="15" r="2" fill="var(--bg)"/>');
 compactIcon(effectTab,'Effect settings','<path d="m10 2 2.5 5.5L18 10l-5.5 2.5L10 18l-2.5-5.5L2 10l5.5-2.5z"/>');
 compactIcon(by('ptabs').querySelector('[data-p=anim]'),'Animation settings','<path d="m10 2 8 8-8 8-8-8zM7 10h6"/>');
 const layerBar=by('laybar');const name=by('lyname');const ctl=layerBar.querySelector('.lyctl');name.title='Layer name';by('lyop').title='Layer opacity';const opacityLabel=ctl.querySelector('label');opacityLabel.title='Opacity';opacityLabel.innerHTML='<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M10 3a7 7 0 0 1 0 14z" fill="currentColor"/></svg>';by('lyop').setAttribute('aria-label','Layer opacity');
 const inspectorTabs=by('tabs');for(const button of inspectorTabs.querySelectorAll('button')){const t=TOOL.tabs.find(t=>t.id===button.dataset.t);const label=t?.label||button.textContent.trim();button.title=label;button.setAttribute('aria-label',label);if(!button.querySelector('svg')){const span=node('span','suite-tab-label',label);button.replaceChildren(span)}}

 fxHint=node('p','suite-effect-hint','Open Effect to adjust the selected layer.');by('laybar').after(fxHint);
 designTitle=node('div','suite-design-title','Design');by('panel').prepend(designTitle);
 by('projpanel').querySelectorAll('.sec').forEach(x=>{if(x.querySelector('h3')?.textContent==='Length')x.classList.add('suite-time')});
 const originalSelect=lySelect;lySelect=function(i){originalSelect(i);if(!canvasWindows.has('panel'))openCanvasWindow('panel');if(!LY.proj&&S.ltype==='effect'&&by('panel').dataset.pt!=='anim')by('suite-effect-tab').click();else if(!LY.proj&&S.ltype==='element'&&by('panel').dataset.pt!=='anim')by('ptabs').querySelector('[data-p=design]').click()};regs.push({sync:syncInspector});resizeGrip('left','vertical',1,by('lib'));resizeGrip('right','vertical',-1,by('panel'));resizeGrip('layers','horizontal',-1,by('tlpanel'));resizeGrip('timeline','horizontal',-1,by('tlpanel'));
 installCanvasWorkspace();window.addEventListener('resize',sizes);installLayerDrag();installEditing();alignTimelineActions();installCreativeTools();installInspectorPolish();installInspectorPrecision();installFrameTiming();installPropertyTracks();installWorkflowRefinement();installVisualTechniques();installStartingLooks();const perf=node('button','suite-icon','CPU');perf.type='button';perf.setAttribute('aria-label','Toggle economy preview');perf.title='Economy preview (15 FPS, reduced resolution; export unaffected)';const syncPerf=()=>{perf.setAttribute('aria-pressed',String(PV.m==='auto'));perf.textContent=PV.m==='auto'?'CPU':'HQ'};perf.onclick=()=>{PV.m=PV.m==='auto'?1:'auto';store.set('suite.preview',PV.m);syncPerf();refresh();say(PV.m==='auto'?'Economy preview':'Full preview')};PV.m=store.get('suite.preview','auto')===1?1:'auto';syncPerf();suiteHead.append(perf);regs.push({sync:syncPerf});
}
function alignTimelineActions(){const panel=by('tlpanel'),actions=panel?.querySelector('.suite-layer-actions'),head=panel?.querySelector('.tlhead');if(!actions||!head)return;if(timelineMode())head.append(actions);else panel.prepend(actions)}
let canvasWindow='';
const canvasWindows=new Set(),canvasOrder=['lib','panel','tlpanel'];
const defaultPanels=()=>({lib:{dock:null,w:280,h:490},panel:{dock:null,w:300,h:520},tlpanel:{dock:null,w:300,h:220}});
let canvasPanels=defaultPanels();
const panelKey=()=> 'suite.panels.'+active+(active==='type'?'.'+typeMode:'');
function panelScrollRegions(){return ['libbody','layers','pages','elpanel','animpage','projpanel'].map(by).filter(Boolean)}
function rememberPanels(){
 const scroll=Object.fromEntries(panelScrollRegions().map(element=>[element.id,element.scrollTop]));
 store.set(panelKey(),{panels:canvasPanels,open:[...canvasWindows],order:[...canvasOrder],scroll});
}
function restorePanels(){
 const saved=store.get(panelKey(),null);
 canvasPanels=saved?.panels||defaultPanels();
 const desktop=matchMedia('(min-width: 900px)').matches;
 const defaults=desktop?(timelineMode()?['lib','panel','tlpanel']:['lib','panel']):[];
 canvasWindows.clear();
 for(const id of saved?.open||defaults)if(Object.hasOwn(canvasPanels,id))canvasWindows.add(id);
 if(saved?.order?.length===canvasOrder.length)canvasOrder.splice(0,canvasOrder.length,...saved.order);
 else canvasOrder.splice(0,canvasOrder.length,'lib','panel','tlpanel');
 canvasWindow=[...canvasWindows].at(-1)||'';
 syncCanvasWindows();
 if(saved?.scroll)requestAnimationFrame(()=>{for(const element of panelScrollRegions())element.scrollTop=saved.scroll[element.id]||0});
}
function syncCanvasWindows(){
 body.dataset.canvasWindows=[...canvasWindows].join(' ');
 document.querySelectorAll('.suite-float-nav button').forEach(b=>b.setAttribute('aria-pressed',String(canvasWindows.has(b.dataset.window))));
 layoutCanvasWindow();
}
function layoutCanvasWindow(){
 const app=document.querySelector('.app'),stage=by('stage');if(!app||!stage)return;
 const W=app.clientWidth,H=app.clientHeight;if(!W||!H)return;
 const gap=8,nav=Math.min(56,Math.round(W*.15)),small=W<700,open=canvasOrder.filter(id=>canvasWindows.has(id));
 const dockOf=id=>small?'bottom':canvasPanels[id].dock||(id==='panel'?'right':id==='tlpanel'&&timelineMode()?'bottom':'left');
 const groups={left:[],right:[],bottom:[]};for(const id of open)groups[dockOf(id)].push(id);
 const tucked=(!small&&groups.bottom.length&&!groups.bottom.includes('tlpanel'))?groups.bottom.splice(0):[];groups.left.push(...tucked);
 const maxBottom=Math.max(0,Math.min(Math.floor(H*(small?.48:.34)),H-160)),rows=small?Math.ceil(groups.bottom.length/2):groups.bottom.length?1:0;
 const requested=groups.bottom.length?Math.max(...groups.bottom.map(id=>canvasPanels[id].h)):0;
 const bottomHeight=rows?Math.min(maxBottom,Math.max(Math.min(maxBottom,rows*110+(rows-1)*gap),requested)):0;
 const bottomTop=H-bottomHeight-12,mainHeight=rows?Math.max(0,bottomTop-gap):H-12;
 const sides=(groups.left.length?1:0)+(groups.right.length?1:0),maxSide=sides?Math.max(0,Math.floor((W-nav-240-32)/sides)):0;
 const sideWidth=side=>groups[side].length?Math.min(maxSide,Math.max(0,...groups[side].map(id=>canvasPanels[id].w))):0;
 const leftWidth=sideWidth('left'),rightWidth=sideWidth('right');
 const place=(id,x,y,w,h,dock)=>{const p=by(id);for(const [k,v] of Object.entries({left:Math.round(x)+'px',top:Math.round(y)+'px',width:Math.max(0,Math.round(w))+'px',height:Math.max(0,Math.round(h))+'px',right:'auto',bottom:'auto'}))p.style.setProperty(k,v,'important');p.dataset.dock=dock};
 function split(total,ids,key){if(!ids.length)return[];if(ids.length===1)return[Math.min(total,Math.max(0,canvasPanels[ids[0]][key]))];const usable=Math.max(0,total-gap*(ids.length-1)),base=Math.min(110,usable/ids.length),extra=Math.max(0,usable-base*ids.length),sum=ids.reduce((n,id)=>n+Math.max(1,canvasPanels[id][key]),0);let remaining=usable;return ids.map((id,i)=>{const n=i===ids.length-1?remaining:Math.floor(base+extra*Math.max(1,canvasPanels[id][key])/sum);remaining-=n;return n})}
 for(const side of ['left','right']){const ids=groups[side],width=side==='left'?leftWidth:rightWidth,heights=split(Math.max(0,mainHeight-12),ids,'h');let y=ids.length===1&&tucked.includes(ids[0])?Math.max(12,mainHeight-heights[0]):12;ids.forEach((id,i)=>{place(id,side==='left'?nav+4:W-width-12,y,width,heights[i],tucked.includes(id)?'bottom':side);y+=heights[i]+gap})}
 if(rows){const ids=groups.bottom,available=Math.max(0,W-nav-16),rowHeight=(bottomHeight-gap*(rows-1))/rows;for(let row=0;row<rows;row++){const group=small?ids.slice(row*2,row*2+2):ids;let widths;if(group.length===1){const id=group[0],desired=id==='tlpanel'&&timelineMode()&&!canvasPanels[id].resized?720:canvasPanels[id].w;widths=[small?available:Math.min(available,Math.max(180,desired))]}else widths=split(available,group,'w');let x=nav+4;group.forEach((id,i)=>{place(id,x,bottomTop+row*(rowHeight+gap),widths[i],rowHeight,'bottom');x+=widths[i]+gap})}}
 const left=nav+(leftWidth?leftWidth+16:0),right=rightWidth?rightWidth+24:0,bottom=rows?H-bottomTop+gap:0;
 for(const [k,v] of Object.entries({left:left+'px',right:right+'px',top:'0px',bottom:bottom+'px',width:'auto',height:'auto',gridArea:'1 / 1 / -1 / -1'}))stage.style.setProperty(k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v,'important');
 requestAnimationFrame(fitView);
}
function resizeCanvasPanel(id,w,h){
 const panel=by(id),r=panel.getBoundingClientRect(),isSide=panel.dataset.dock!=='bottom';
 if(isSide)for(const other of canvasWindows){const q=by(other).getBoundingClientRect();if(Math.abs(q.left-r.left)<2&&Math.abs(q.width-r.width)<2)canvasPanels[other].w=w}
 canvasPanels[id].w=Math.max(150,Math.min(2000,w));canvasPanels[id].h=Math.max(105,Math.min(1600,h));canvasPanels[id].resized=true;layoutCanvasWindow();
}
function openCanvasWindow(id){
 if(canvasWindows.has(id)){canvasWindows.delete(id);if(canvasWindow===id)canvasWindow=Array.from(canvasWindows).at(-1)||''}
 else{canvasWindows.add(id);canvasWindow=id}
 syncCanvasWindows();rememberPanels();
}
function installCanvasWorkspace(){
 const app=document.querySelector('.app'),nav=node('nav','suite-float-nav');
 nav.setAttribute('aria-label','Workspace panels');
 const items=[['lib','Effects and assets','<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/>'],['tlpanel','Layers and timeline','<path d="m10 3 7 4-7 4-7-4zM3 10l7 4 7-4M3 13l7 4 7-4"/>'],['panel','Properties and effects','<path d="M3 5h14M3 10h14M3 15h14"/><circle cx="7" cy="5" r="2" fill="currentColor"/><circle cx="13" cy="10" r="2" fill="currentColor"/><circle cx="8" cy="15" r="2" fill="currentColor"/>']];
 for(const [id,label,icon] of items){const b=btn('',()=>openCanvasWindow(id),'suite-float-button');b.dataset.window=id;b.setAttribute('aria-label',label);b.setAttribute('aria-controls',id);b.setAttribute('aria-pressed','false');b.title=label;b.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icon+'</svg>';nav.append(b)}
 app.append(nav);
 for(const [id,label] of [['lib','Effects and assets'],['panel','Properties'],['tlpanel','Layers and timeline']]){
  const p=by(id),head=btn(label,()=>{},'suite-window-head'),resize=btn('Resize',()=>{},'suite-window-resize'),closeButton=btn('×',()=>{if(canvasWindows.has(id))openCanvasWindow(id)},'suite-float-close');
  head.replaceChildren(node('span','suite-window-title',label));head.tabIndex=0;head.setAttribute('role','button');head.setAttribute('aria-label','Move '+label+' window. Use left, right or down arrow keys.');head.title='Drag to move, or use arrow keys';
  head.addEventListener('keydown',e=>{if(app.clientWidth<700){const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2}[e.key];if(delta){e.preventDefault();const from=canvasOrder.indexOf(id),to=Math.max(0,Math.min(canvasOrder.length-1,from+delta));[canvasOrder[from],canvasOrder[to]]=[canvasOrder[to],canvasOrder[from]];layoutCanvasWindow()}return}const dock={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'bottom'}[e.key];if(dock){e.preventDefault();canvasPanels[id].dock=dock;layoutCanvasWindow();rememberPanels()}});
  head.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();head.setPointerCapture(e.pointerId);const r=p.getBoundingClientRect(),ar=app.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;let moved=false;
   const move=ev=>{moved=true;const xx=ev.clientX-ar.left,yy=ev.clientY-ar.top;if(ar.width<700){let nearest=null,dist=Infinity;for(const other of canvasWindows){if(other===id)continue;const q=by(other).getBoundingClientRect(),d=Math.hypot(ev.clientX-(q.left+q.width/2),ev.clientY-(q.top+q.height/2));if(d<dist&&ev.clientX>=q.left&&ev.clientX<=q.right&&ev.clientY>=q.top&&ev.clientY<=q.bottom){nearest=other;dist=d}}if(nearest){const a=canvasOrder.indexOf(id),b=canvasOrder.indexOf(nearest);[canvasOrder[a],canvasOrder[b]]=[canvasOrder[b],canvasOrder[a]]}}else canvasPanels[id].dock=yy>ar.height*.68&&xx>ar.width*.25&&xx<ar.width*.75?'bottom':xx<ar.width/2?'left':'right';layoutCanvasWindow()};
   const done=ev=>{head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',done);head.removeEventListener('pointercancel',done);layoutCanvasWindow();rememberPanels()};
   head.addEventListener('pointermove',move);head.addEventListener('pointerup',done);head.addEventListener('pointercancel',done)
  });
  resize.title='Drag to resize; use arrow keys for precise sizing';resize.setAttribute('aria-label','Resize '+label+' window');
  resize.addEventListener('keydown',e=>{const d={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];if(d){e.preventDefault();const r=p.getBoundingClientRect();resizeCanvasPanel(id,r.width+d[0],canvasPanels[id].h+d[1]);rememberPanels()}});
  resize.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();resize.setPointerCapture(e.pointerId);const sx=e.clientX,sy=e.clientY,rect=p.getBoundingClientRect(),w=rect.width,h=rect.height;canvasPanels[id].resized=true;
   const move=ev=>resizeCanvasPanel(id,w+ev.clientX-sx,h+ev.clientY-sy);
   const done=()=>{resize.removeEventListener('pointermove',move);resize.removeEventListener('pointerup',done);resize.removeEventListener('pointercancel',done);rememberPanels()};
   resize.addEventListener('pointermove',move);resize.addEventListener('pointerup',done);resize.addEventListener('pointercancel',done)
  });
  closeButton.title='Close '+label;closeButton.setAttribute('aria-label','Close '+label);p.prepend(head,resize,closeButton)
 }
 for(const b of by('panel').querySelectorAll('.chips.ig .chip[title]'))b.setAttribute('aria-label',b.title);
 const more=by('tlmore'),settingsIcon=by('ptabs').querySelector('[data-p="design"] svg');if(more&&settingsIcon){more.replaceChildren(settingsIcon.cloneNode(true));more.setAttribute('aria-label','Motion settings');more.title='Motion settings'}
 const autoKey=by('tlauto'),keyIcon=by('tladd').querySelector('svg');if(autoKey&&keyIcon){autoKey.replaceChildren(keyIcon.cloneNode(true));autoKey.setAttribute('aria-label','Auto-key');autoKey.title='Auto-key: changing an animatable setting writes a keyframe'}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&canvasWindow&&!document.querySelector('dialog[open]')){const id=canvasWindow;openCanvasWindow(id);nav.querySelector('[data-window="'+id+'"]').focus()}});
 body.dataset.canvasWindow='';body.dataset.canvasWindows='';
 const originalFit=fitView;
 fitView=function(){originalFit();if(!ST||!matchMedia('(max-width:900px)').matches)return;const r=by('stage').getBoundingClientRect();if(!r.width||!r.height)return;const [a,b]=RATIOS[EX.ratio],pad=14,padB=64,k=Math.min((r.width-pad*2)/a,(r.height-pad-padB)/b),w=Math.max(40,a*k),h=Math.max(40,b*k);cv.style.cssText='left:'+Math.round((r.width-w)/2)+'px;top:'+Math.round(pad+(r.height-pad-padB-h)/2)+'px;width:'+Math.round(w)+'px;height:'+Math.round(h)+'px;right:auto;bottom:auto';if(VIEW)applyView()};
 window.addEventListener('resize',layoutCanvasWindow);requestAnimationFrame(layoutCanvasWindow);
}
function installVisualTechniques(){
 for(const select of by('pages').querySelectorAll('.suite-technique-picker select[aria-label="Technique"]')){
  const parent=select.closest('.page'),prefix=parent?.dataset.t?.startsWith('fx3')?'fx3':'fx2';
  const entries=Array.from(select.options).map(o=>({value:o.value,label:o.textContent,look:typeof LABX!=='undefined'?LABX.items.find(l=>l.id===prefix+'-'+o.value):null})).filter(x=>x.look);
  if(!entries.length)continue;
  const details=node('details','suite-visual-techniques'),summary=node('summary','','Browse visual presets'),search=node('input'),grid=node('div','suite-visual-grid'),more=btn('Show more',()=>{limit+=18;paint()},'suite-btn');let limit=18,epoch=0;
  search.type='search';search.placeholder='Search presets';search.setAttribute('aria-label','Search visual presets');grid.setAttribute('aria-label','Visual presets');details.append(summary,search,grid,more);select.closest('.suite-technique-picker').after(details);
  function paint(){const token=++epoch,query=search.value.trim().toLowerCase(),list=entries.filter(x=>x.label.toLowerCase().includes(query));grid.replaceChildren();
   for(const [i,item] of list.slice(0,limit).entries()){const b=btn('',()=>{select.value=item.value;select.dispatchEvent(new Event('change',{bubbles:true}));details.open=false},'suite-visual-card'),cv=node('canvas'),label=node('span','',item.label);cv.width=cv.height=72;cv.setAttribute('aria-hidden','true');b.setAttribute('aria-label',item.label);b.setAttribute('aria-pressed',String(select.value===item.value));b.append(cv,label);grid.append(b);
    setTimeout(()=>{if(token!==epoch||!details.open||!cv.isConnected)return;try{item.look.preview(cv,S,.25,by('view'))}catch(e){b.title='Preview unavailable'}},i*60)
   }more.hidden=limit>=list.length;if(!list.length)grid.append(node('p','note','No matching presets.'))
  }
  details.addEventListener('toggle',()=>{if(details.open){limit=18;paint()}else epoch++});search.addEventListener('input',()=>{limit=18;paint()});
 }
}
function installStartingLooks(){
 const looks=[
 ['Halftone dots',{shape:'circle',layout:'grid',mapSource:'luma',mapTarget:'size',mapAmount:1,palette:'palette',shapeStroke:0,material:'flat',nest:1,glow:0,edge:0,grain:0,shapeJitter:0,sizeVar:0,scale:60,dark:'#101113',light:'#f1f0ec',shapeSize:.95}],
 ['Hex beads',{shape:'circle',layout:'hex',mapSource:'luma',mapTarget:'size',palette:'source',material:'glossy',shapeSize:.9,scale:48,nest:1,glow:0,edge:0,grain:0,shapeStroke:0}],
 ['LED matrix',{shape:'rounded',layout:'grid',mapSource:'luma',mapTarget:'opacity',palette:'source',material:'neon',shapeSize:.7,scale:70,glow:.5,shapeStroke:0,nest:1,edge:0,grain:0}],
 ['Mosaic tiles',{shape:'square',layout:'grid',mapSource:'luma',mapTarget:'color',palette:'source',material:'flat',shapeSize:.94,scale:56,nest:1,glow:0,edge:0,grain:0,shapeStroke:0}],
 ['Radar rings',{shape:'ring',layout:'concentric',mapSource:'luma',mapTarget:'size',palette:'palette',material:'neon',shapeSize:.85,scale:42,glow:.6,shapeStroke:.15,dark:'#06100c',light:'#7dffb0',mid:'#e8ff6a',nest:1,edge:0,grain:0}],
 ['Signal lines',{shape:'line',layout:'wave',mapSource:'luma',mapTarget:'rotation',palette:'palette',scale:50,shapeSize:1.1,dark:'#0b0d10',light:'#ffffff',layoutWarp:.6,material:'flat',nest:1,glow:0,edge:0,grain:0,shapeStroke:0}],
 ['Seed field',{shape:'circle',layout:'flow',mapSource:'luma',mapTarget:'size',palette:'source',scale:70,shapeSize:.7,layoutWarp:.7,material:'flat',nest:1,glow:0,edge:0,grain:.2,shapeStroke:0}]];
 for(const select of by('pages').querySelectorAll('select[aria-label="Starting look"]')){
  const details=node('details','suite-visual-techniques suite-unit-look-preview'),summary=node('summary','','Browse starting looks'),grid=node('div','suite-visual-grid');details.append(summary,grid);select.closest('.suite-technique-picker').after(details);let epoch=0;
  details.addEventListener('toggle',()=>{const token=++epoch;grid.replaceChildren();if(!details.open)return;
   for(const [i,[label,settings]] of looks.entries()){const b=btn('',()=>{select.value=label;select.dispatchEvent(new Event('change',{bubbles:true}));details.open=false},'suite-visual-card'),cv=node('canvas');cv.width=cv.height=72;cv.setAttribute('aria-hidden','true');b.setAttribute('aria-label',label);b.append(cv,node('span','',label));grid.append(b);
    setTimeout(()=>{if(token!==epoch||!details.open||!cv.isConnected)return;try{const p={...settings};if(S.fx2.paletteLock){delete p.dark;delete p.mid;delete p.light;delete p.palette}FX2.TOOL.render(cv,72,72,{...S.fx2,...p,kind:'units'},0,by('view'))}catch(e){b.title='Preview unavailable'}},i*80)
   }
  });
 }
}
function openLayerSearch(){
 const d=modal('Find a layer','Search by name or layer type, then select it in the canvas.');
 const search=node('input');search.type='search';search.placeholder='Find a layer';search.setAttribute('aria-label','Find a layer');
 const results=node('div','suite-keyframe-row');
 function paint(){
  const query=search.value.trim().toLowerCase();
  results.replaceChildren();
  for(let index=LY.list.length-1;index>=0;index--){
   const layer=LY.list[index],state=index===LY.sel?S:layer.s;
   const kind=state?.ltype==='effect'?'Effect':({text:'Text',shape:'Shape',media:'Media'}[state?.elk]||'Layer');
   if(![layer.name,kind].join(' ').toLowerCase().includes(query))continue;
   const animated=(index===LY.sel?TL.kf:layer.kf)?.length||Object.keys(state?.gvTracks||{}).length;
   const label=(layer.name||'Layer')+' · '+kind+(layer.locked?' · Locked':'')+(animated?' · Animated':'');
   results.append(btn(label,()=>{lySelect(index);close()}));
  }
  if(!results.children.length)results.append(node('p','note','No matching layers.'));
 }
 search.oninput=paint;d.append(search,results,btn('Close',close));paint();search.focus();
}
function installLayerDrag(){const list=by('layers');let drag=null;
 const clear=()=>{list.querySelectorAll('.suite-drop-before,.suite-drop-after,.suite-dragging').forEach(r=>r.classList.remove('suite-drop-before','suite-drop-after','suite-dragging'))};
 const rowAt=e=>{const row=document.elementFromPoint(e.clientX,e.clientY)?.closest('.lyrow');return row&&list.contains(row)&&+row.dataset.i>=0?row:null};
 list.addEventListener('pointerdown',e=>{if(e.button!==0||e.shiftKey||e.ctrlKey||e.metaKey||e.target.closest('button,input,.lyb'))return;const row=e.target.closest('.lyrow');if(!row||+row.dataset.i<0||!e.target.closest('.lyl'))return;e.stopImmediatePropagation();drag={id:e.pointerId,from:+row.dataset.i,x:e.clientX,y:e.clientY,row,moved:false};list.setPointerCapture(e.pointerId)},true);
 list.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;drag.moved=true;clear();drag.row.classList.add('suite-dragging');const row=rowAt(e);if(row){const before=e.clientY<row.getBoundingClientRect().top+row.offsetHeight/2;row.classList.add(before?'suite-drop-before':'suite-drop-after')}const r=list.getBoundingClientRect();if(e.clientY<r.top+25)list.scrollTop-=12;else if(e.clientY>r.bottom-25)list.scrollTop+=12},true);
 const finish=(e,cancel=false)=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;const target=rowAt(e);clear();if(cancel)return;if(!d.moved){selectLayers(d.from,false);return}if(!target||LY.list[d.from].locked)return;let j=+target.dataset.i+(e.clientY<target.getBoundingClientRect().top+target.offsetHeight/2?1:0);if(d.from<j)j--;j=Math.max(0,Math.min(LY.list.length-1,j));if(j===d.from)return;const selected=LY.list[LY.sel];const [layer]=LY.list.splice(d.from,1);LY.list.splice(j,0,layer);LY.sel=LY.list.indexOf(selected);LY.ver++;TL.dirty=true;renderLayers();renderTL();refresh();histCommit('Reorder layer');say('Layer reordered')};
 list.addEventListener('pointerup',finish,true);list.addEventListener('pointercancel',e=>finish(e,true),true)
}

/* Lightweight shared editing. Group tags link selection; compositing stays flat. */
let selectedIds=new Set(),groupSerial=0,editRefresh=()=>{},selectLayers=(i)=>lySelect(i);
function installEditing(){
 const list=by('layers'),stage=by('stage'),overlay=node('div','suite-selection-overlay');stage.append(overlay);
 const box=node('div','suite-selection-box');overlay.append(box);
 const handles={};for(const k of ['nw','ne','sw','se','rotate']){const h=node('button','suite-handle suite-handle-'+k);h.type='button';h.dataset.handle=k;h.title=k==='rotate'?'Rotate selection':'Resize selection';h.setAttribute('aria-label',h.title);box.append(h);handles[k]=h}
 const controls=node('div','suite-layer-actions');by('tlpanel').prepend(controls);
 const actions={};const icon=(key,label,svg,fn)=>{const b=btn('',fn,'suite-tool-icon');b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+svg+'</svg>';controls.append(b);actions[key]=b;return b};
 icon('find','Find layer','<circle cx="8" cy="8" r="4"/><path d="m11 11 5 5"/>',openLayerSearch);
 const state=i=>i===LY.sel?S:LY.list[i].s;
 const selected=()=>LY.list.map((L,i)=>({L,i,st:state(i)})).filter(x=>selectedIds.has(x.L.id)||(!selectedIds.size&&x.i===LY.sel&&!LY.proj));
 const elements=()=>selected().filter(x=>x.L.vis&&!x.L.locked&&x.st?.ltype==='element'&&!(x.i===LY.sel?TL.kf:x.L.kf).length);
 const apply=(label,fn)=>{histCommit();stopPlay();const a=elements();if(!a.length){say('Select unlocked, non-keyframed element layers.',1);return}fn(a);LY.ver++;refresh();histCommit(label);editRefresh()};
 selectLayers=(i,add=false)=>{const L=LY.list[i];if(!L)return;if(add){if(!selectedIds.size&&!LY.proj)selectedIds.add(LY.list[LY.sel].id);if(selectedIds.has(L.id))selectedIds.delete(L.id);else selectedIds.add(L.id);if(!selectedIds.size)selectedIds.add(L.id)}else{selectedIds=new Set(L.group?LY.list.filter(x=>x.group===L.group).map(x=>x.id):[L.id])}lySelect(i);editRefresh()};
 const group=()=>{const a=selected().filter(x=>!x.L.locked);if(a.length<2)return;histCommit();const g='group-'+Date.now().toString(36)+'-'+(++groupSerial);a.forEach(x=>x.L.group=g);renderLayers();refresh();histCommit('Group layers');editRefresh()};
 const ungroup=()=>{const a=selected(),groups=new Set(a.map(x=>x.L.group).filter(Boolean));histCommit();LY.list.forEach(L=>{if(!L.locked&&groups.has(L.group))L.group=null});renderLayers();refresh();histCommit('Ungroup layers');editRefresh()};
 icon('group','Group selected layers','<rect x="2" y="2" width="16" height="16" stroke-dasharray="2 2"/><rect x="5" y="5" width="6" height="6"/><rect x="10" y="10" width="5" height="5"/>',group);
 icon('ungroup','Ungroup selected layers','<rect x="2" y="2" width="7" height="7"/><rect x="11" y="11" width="7" height="7"/>',ungroup);
 icon('alignX','Align horizontal centers','<path d="M10 2v16M4 5h12v4H4zM6 12h8v4H6z"/>',()=>apply('Align horizontal centers',a=>{const v=a.length===1?.5:a.reduce((s,x)=>s+x.st.elx,0)/a.length;a.forEach(x=>x.st.elx=v)}));
 icon('alignY','Align vertical centers','<path d="M2 10h16M5 4h4v12H5zM12 6h4v8h-4z"/>',()=>apply('Align vertical centers',a=>{const v=a.length===1?.5:a.reduce((s,x)=>s+x.st.ely,0)/a.length;a.forEach(x=>x.st.ely=v)}));
 const dist=(axis)=>apply('Distribute centers',a=>{if(a.length<3)return;const k=axis==='x'?'elx':'ely';a.sort((x,y)=>x.st[k]-y.st[k]);const lo=a[0].st[k],hi=a[a.length-1].st[k];a.forEach((x,i)=>x.st[k]=lo+(hi-lo)*i/(a.length-1))});
 icon('distX','Distribute horizontal centers','<path d="M2 3v14M18 3v14M5 8h3v4H5zM12 8h3v4h-3z"/>',()=>dist('x'));
 icon('distY','Distribute vertical centers','<path d="M3 2h14M3 18h14M8 5h4v3H8zM8 12h4v3H8z"/>',()=>dist('y'));
 let snap=store.get('suite.snap',true);const sn=icon('snap','Snap to 5% canvas grid','<path d="M3 3v14h14M3 8h14M3 13h14M8 3v14M13 3v14"/>',()=>{snap=!snap;store.set('suite.snap',snap);sn.setAttribute('aria-pressed',String(snap))});sn.setAttribute('aria-pressed',String(snap));
 list.addEventListener('pointerdown',e=>{const row=e.target.closest('.lyrow');if(!row||+row.dataset.i<0)return;const i=+row.dataset.i;if(e.target.closest('.suite-layer-lock')){e.stopImmediatePropagation();return}if((e.shiftKey||e.ctrlKey||e.metaKey)&&!e.target.closest('button,.lyb')){e.stopImmediatePropagation();selectLayers(i,true)}},true);
 list.addEventListener('click',e=>{const lock=e.target.closest('.suite-layer-lock');if(!lock)return;const L=LY.list[+lock.closest('.lyrow').dataset.i];if(!L)return;histCommit();L.locked=!L.locked;renderLayers();refresh();histCommit(L.locked?'Lock layer':'Unlock layer');editRefresh()});
 const bounds=(L,st,r)=>{if(!st||st.ltype!=='element')return null;const m=Math.min(r.width,r.height),size=st.els||1;let w=m*.4*size,h=w;if(st.elk==='text'){const fs=m*.12*size,lines=String(st.eltext||'').split('\n');const ctx=cv.getContext('2d');ctx.save();ctx.font=(st.elbold?'700 ':'400 ')+fs+'px '+(projectFonts.get(st.elfont)||{Archivo:'Archivo, Arial',Sans:'Arial',Serif:'Georgia',Mono:'monospace',System:'system-ui'}[st.elfont]||'Archivo, Arial');w=Math.max(fs,...lines.map(t=>ctx.measureText(t).width+Math.max(0,t.length-1)*fs*(st.eltrack||0)))*(st.elwide||1);h=fs*(1+Math.max(0,lines.length-1)*(st.ellead||1.15))*(st.eltall||1);ctx.restore()}else if(st.elk==='media'){const mw=L.media?.w,mh=L.media?.h;if(!mw||!mh)return null;const f=(st.elfit==='cover'?Math.max(r.width/mw,r.height/mh):Math.min(r.width/mw,r.height/mh))*size;w=mw*f;h=mh*f}const a=(st.elr||0)*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));return {x:r.left+r.width*st.elx,y:r.top+r.height*st.ely,w:w*c+h*s,h:w*s+h*c}};
 const extent=(a,r)=>{const b=a.map(x=>bounds(x.L,x.st,r)).filter(Boolean);if(!b.length)return null;const l=Math.min(...b.map(x=>x.x-x.w/2)),t=Math.min(...b.map(x=>x.y-x.h/2)),rr=Math.max(...b.map(x=>x.x+x.w/2)),bb=Math.max(...b.map(x=>x.y+x.h/2));return{l,t,w:rr-l,h:bb-t}};
 const fitSelection=icon('fit-selection','Zoom to selection','<path d="M3 7V3h4m6 0h4v4m0 6v4h-4m-6 0H3v-4"/><rect x="7" y="7" width="6" height="6"/>',()=>{
  const surface=stage.getBoundingClientRect(),canvas=cv.getBoundingClientRect(),selection=extent(elements(),canvas);
  if(!selection||!selection.w||!selection.h)return;
  const old=VIEW.z,zoom=Math.max(VMIN,Math.min(VMAX,old*Math.min((surface.width-48)/selection.w,(surface.height-48)/selection.h)));
  const mul=zoom/old,centerX=canvas.left+canvas.width/2,centerY=canvas.top+canvas.height/2;
  VIEW.x+=surface.left+surface.width/2-centerX-(selection.l+selection.w/2-centerX)*mul;
  VIEW.y+=surface.top+surface.height/2-centerY-(selection.t+selection.h/2-centerY)*mul;
  VIEW.z=zoom;viewClamp();applyView();
 });
 let scheduled=0,lastSelection=LY.list[LY.sel]?.id;
 const update=()=>{scheduled=0;const live=new Set(LY.list.map(L=>L.id));selectedIds=new Set([...selectedIds].filter(id=>live.has(id)));if(LY.proj)selectedIds.clear();else if(lastSelection!==LY.list[LY.sel]?.id&&!selectedIds.has(LY.list[LY.sel]?.id))selectedIds.clear();lastSelection=LY.list[LY.sel]?.id;
 const a=selected(),es=elements(),r=cv.getBoundingClientRect(),st=stage.getBoundingClientRect();const b=extent(es,r);fitSelection.disabled=!b;box.hidden=!b||HOME.open||active==='motion'||maskTabOn()||busy||rec;if(!box.hidden){box.style.left=(b.l-st.left)+'px';box.style.top=(b.t-st.top)+'px';box.style.width=b.w+'px';box.style.height=b.h+'px'}
 list.querySelectorAll('.lyrow[data-i]').forEach(row=>{const L=LY.list[+row.dataset.i];row.classList.toggle('suite-multi',!!L&&a.some(x=>x.L===L));row.classList.toggle('suite-grouped',!!L?.group)});
 const locked=!LY.proj&&!!LY.list[LY.sel]?.locked;for(const id of ['laybar','elpanel','tabs','pages','animpage']){const n=by(id);if(n)n.inert=locked}by('panel').dataset.locked=locked?'1':'0';
 actions.group.disabled=a.filter(x=>!x.L.locked).length<2;actions.ungroup.disabled=!a.some(x=>x.L.group&&!x.L.locked);actions.alignX.disabled=actions.alignY.disabled=!es.length;actions.distX.disabled=actions.distY.disabled=es.length<3;
 };
 editRefresh=()=>{if(!scheduled)scheduled=requestAnimationFrame(update)};regs.push({sync:editRefresh});const oldRender=renderLayers;renderLayers=function(){oldRender();editRefresh()};const oldView=applyView;applyView=function(){oldView();editRefresh()};new ResizeObserver(editRefresh).observe(stage);document.addEventListener('visibilitychange',editRefresh);
 let gesture=null;
 const begin=(e,kind)=>{if(gesture||busy||rec||active==='motion'||maskTabOn()||VIEW.sp)return false;const r=cv.getBoundingClientRect(),a=elements(),b=extent(a,r);if(!b)return false;histCommit();stopPlay();gesture={id:e.pointerId,kind,r,b,x:e.clientX,y:e.clientY,items:a.map(x=>({st:x.st,x:x.st.elx,y:x.st.ely,s:x.st.els,r:x.st.elr})),target:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation();return true};
 box.addEventListener('pointerdown',e=>{if(e.button===0&&e.target.dataset.handle)begin(e,e.target.dataset.handle)});
 cv.addEventListener('pointerdown',e=>{if(e.button!==0||busy||rec||active==='motion'||maskTabOn()||VIEW.sp)return;const r=cv.getBoundingClientRect();let hit=-1;for(let i=LY.list.length-1;i>=0;i--){const L=LY.list[i],b=bounds(L,state(i),r);if(L.vis&&!L.locked&&b&&Math.abs(e.clientX-b.x)<=b.w/2&&Math.abs(e.clientY-b.y)<=b.h/2){hit=i;break}}if(hit<0){if(elSel()){e.stopImmediatePropagation();e.preventDefault()}return}if(!selected().some(x=>x.i===hit)||e.shiftKey)selectLayers(hit,e.shiftKey);if(e.shiftKey){e.stopImmediatePropagation();return}begin(e,'move')},true);
 const move=e=>{const g=gesture;if(!g||g.id!==e.pointerId)return;e.stopImmediatePropagation();e.preventDefault();const dx=e.clientX-g.x,dy=e.clientY-g.y,cx=g.b.l+g.b.w/2,cy=g.b.t+g.b.h/2;let mx=dx/g.r.width,my=dy/g.r.height;if(snap&&!e.altKey&&g.kind==='move'){const x=g.items[0].x+mx,y=g.items[0].y+my,xx=Math.round(x*20)/20,yy=Math.round(y*20)/20;if(Math.abs(xx-x)*g.r.width<7)mx=xx-g.items[0].x;if(Math.abs(yy-y)*g.r.height<7)my=yy-g.items[0].y}
 const rot=Math.atan2(e.clientY-cy,e.clientX-cx)-Math.atan2(g.y-cy,g.x-cx),scale=Math.max(.05,Math.min(8,Math.hypot(e.clientX-cx,e.clientY-cy)/Math.max(1,Math.hypot(g.x-cx,g.y-cy))));
 for(const it of g.items){const x=it.x*g.r.width+g.r.left-cx,y=it.y*g.r.height+g.r.top-cy;if(g.kind==='move'){it.st.elx=it.x+mx;it.st.ely=it.y+my}else if(g.kind==='rotate'){it.st.elr=it.r+rot*180/Math.PI;it.st.elx=(cx+x*Math.cos(rot)-y*Math.sin(rot)-g.r.left)/g.r.width;it.st.ely=(cy+x*Math.sin(rot)+y*Math.cos(rot)-g.r.top)/g.r.height}else{it.st.els=Math.max(.05,Math.min(4,it.s*scale));it.st.elx=(cx+x*scale-g.r.left)/g.r.width;it.st.ely=(cy+y*scale-g.r.top)/g.r.height}}
 LY.ver++;editRefresh()};
 const end=(e,cancel=false)=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;e.stopImmediatePropagation();if(cancel)g.items.forEach(it=>Object.assign(it.st,{elx:it.x,ely:it.y,els:it.s,elr:it.r}));refresh();histCommit(cancel?'':'Transform selection');editRefresh()};
 for(const el of [cv,box]){el.addEventListener('pointermove',move,true);el.addEventListener('pointerup',e=>end(e),true);el.addEventListener('pointercancel',e=>end(e,true),true)}
 document.addEventListener('keydown',e=>{if(HOME.open||busy||rec||active==='motion'||e.target.closest('input,textarea,select,[contenteditable],dialog')||e.ctrlKey||e.metaKey)return;const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d||!elements().length||e.target.closest('button,.suite-grip'))return;e.preventDefault();e.stopImmediatePropagation();const r=cv.getBoundingClientRect(),k=e.shiftKey?10:1;apply('Nudge selection',a=>a.forEach(x=>{x.st.elx+=d[0]*k/r.width;x.st.ely+=d[1]*k/r.height}))},true);
 editRefresh();
}


function installCreativeTools(){
 const toolbar=node('div','suite-creative-actions');by('panel').insertBefore(toolbar,by('laybar'));
 const icon=(label,path,fn)=>{const b=btn('',fn,'suite-tool-icon');b.title=label;b.setAttribute('aria-label',label);b.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';toolbar.append(b);return b};
 let copied=null;
 const current=()=>!LY.proj&&LY.list[LY.sel];
 const clipboardId=()=> 'layer-clipboard:'+currentRoot();
 const copyObject=icon('Copy object to project clipboard','<rect x="7" y="7" width="10" height="10"/><path d="M4 13V3h10"/>',safe(async()=>{
  const layer=current();if(!layer||S.ltype!=='element')return;
  const data=await captureBundle('layer');
  await write('templates',{id:clipboardId(),suiteImport:true,data});
  say('Object copied. Paste it in Design, Typography, or Motion in this project.');
 }));
 const pasteObject=icon('Paste object in place','<rect x="4" y="5" width="12" height="12"/><path d="M7 3h6v4H7z"/>',safe(async()=>{
  if(active==='3d'||busy||rec)return;
  const clip=await IDB.get('templates',clipboardId());
  const layer=clip?.data?.layers?.list?.[0];
  if(!layer){say('Copy an object in this project first.',1);return}
  if(active==='type'&&layer.s.elk!=='text'){say('Typography accepts text objects from the project clipboard.',1);return}
  const currentLayers=lyPack();assertTransferable({layers:currentLayers});
  histCommit();
  await lyUnpack({sel:currentLayers.list.length,list:[...currentLayers.list,clone(layer)]});
  histCommit('Paste object in place');
 }));
 const copy=icon('Copy layer properties','<rect x="7" y="7" width="10" height="10"/><path d="M4 13V3h10"/>',()=>{const L=current();if(!L)return;copied={kind:S.ltype,elk:S.elk,fx:S.fx,s:clone(pickL()),op:L.op,bl:L.bl};say('Layer properties copied')});
 const paste=icon('Paste compatible properties','<rect x="4" y="5" width="12" height="12"/><path d="M7 3h6v4H7z"/>',()=>{const L=current();if(!L||L.locked||!copied||copied.kind!==S.ltype||(S.ltype==='element'&&copied.elk!==S.elk)||(S.ltype==='effect'&&copied.fx!==S.fx)){say('Select an unlocked compatible layer first.',1);return}if(TL.kf.length){say('Paste is available on non-keyframed layers.',1);return}histCommit();if(S.ltype==='element'){for(const k of ['elx','ely','els','elr','elflip','elfit','elcol','elbold',...TYPE_KEYS])if(copied.s[k]!==undefined)S[k]=clone(copied.s[k])}else if(['fx2','fx3'].includes(S.fx))S[S.fx]=clone(copied.s[S.fx]);else{say('Property paste currently supports elements and CPU effects.',1);return}L.op=copied.op;L.bl=copied.bl;renderLayers();refresh();histCommit('Paste properties')});
 const vary=icon('Explore effect variations','<rect x="3" y="3" width="14" height="14" rx="2"/><circle cx="7" cy="7" r="1"/><circle cx="13" cy="13" r="1"/><circle cx="10" cy="10" r="1"/>',()=>variations());
 const before=icon('Compare selected effect','<rect x="3" y="3" width="14" height="14"/><path d="M10 3v14"/>',()=>{const L=current();if(!L||S.ltype!=='effect')return;const d=modal('Before / after','Selected effect, with the layers below it. Preview only.');const grid=node('div','suite-compare');const t=TL.head||0,sz=220,[a,b]=RATIOS[EX.ratio],w=Math.max(2,Math.round(sz*a/Math.max(a,b))),h=Math.max(2,Math.round(sz*b/Math.max(a,b)));const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};const ls=lyStates(t),i=ls.findIndex(q=>q.L===L);if(i<0){d.append(node('p','','The selected effect is hidden.'));return}for(const [label,stack] of [['Before',ls.slice(0,i)],['After',ls.slice(0,i+1)]]){const c=mk();lyComposeS(c,c.getContext('2d'),w,h,t,stack);const item=node('div');item.append(node('p','',label),c);grid.append(item)}d.append(grid,btn('Close',close))});
 const motion=node('section','suite-motion-tools');motion.append(node('h3','','Motion presets'));by('animpage').prepend(motion);
 const motionTitle=motion.querySelector('h3');
 const meta=node('p','note'),form=node('div','suite-motion-fields'),grid=node('div','suite-motion-grid');
 const field=(title,input)=>{const l=node('label');l.append(node('span','',title),input);form.append(l);return input};
 const dur=node('input');dur.type='number';dur.min='.1';dur.step='.1';dur.max='60';dur.value='1';field('Duration (s)',dur);
 const power=node('input');power.type='number';power.min='1';power.max='100';power.step='1';power.value='35';field('Travel / amplitude (%)',power);
 const easing=node('select');for(const [v,n] of [['auto','Recommended'],['linear','Linear'],['ease-in','Ease in'],['ease-out','Ease out'],['ease-in-out','Ease in-out'],['galvure','Smooth out'],['back-out','Overshoot']]){const o=node('option','',n);o.value=v;easing.append(o)}field('Easing',easing);
 const start=node('select');for(const [v,n] of [['head','Playhead'],['layer','Layer start']]){const o=node('option','',n);o.value=v;start.append(o)}field('Start at',start);
 const cycles=node('input');cycles.type='number';cycles.min='1';cycles.max='12';cycles.step='1';cycles.value='1';field('Loop cycles',cycles);
 motion.append(meta,form,grid);
 const presets=[['Slide in','slide'],['Orbit','orbit'],['Float','float'],['Pulse','pulse'],['Spin','spin'],['Swing','swing'],['Pop in','pop'],['Type wave','typewave'],['Effect phase','phase'],['Effect strength','strength']];
 const modeHas=(key)=>S.fx==='fx2'?FX2.modeHas(S.fx2.kind,key):S.fx==='fx3'?FX3.modeHas(S.fx3.kind,key):false;
 const compatible=k=>!LY.proj&&(active!=='type'||(typeMode==='animate'&&S.elk==='text'))&&(k==='phase'?S.ltype==='effect'&&modeHas('phase'):k==='strength'?S.ltype==='effect'&&modeHas('amount'):S.ltype==='element'&&(k!=='typewave'||S.elk==='text'));
 const buttons=[];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 for(const [label,k] of presets){const b=btn(label,()=>{const L=current();if(!L||L.locked||!compatible(k)||busy||rec)return;
  const a0=Math.max(0,L.a||0),b0=Math.min(TL.dur,L.b==null?TL.dur:L.b),at=start.value==='layer'?a0:Math.max(a0,TL.head),D=Math.min(clamp(Number(dur.value)||1,.1,60),b0-at);
  if(D<.099){say('Move the playhead earlier in this layer or extend its duration.',1);return}
  if(TL.kf.length&&!confirm('Replace all existing keyframes on this layer? Other layers are unchanged.'))return;
  histCommit();stopPlay();if(k==='typewave')S.elstyle='wave';const repetitions=['orbit','float','swing','pulse','strength'].includes(k)?Math.round(clamp(Number(cycles.value)||1,1,12)):1;
  const base=capture(),v=clamp((Number(power.value)||35)/100,.01,1),n=['orbit','float','swing','pulse','strength'].includes(k)?8*repetitions:k==='pop'?3:1,keys=[];
  for(let i=0;i<=n;i++){const u=i/n,a=u*2*Math.PI*repetitions,o={};if(k==='slide')o.elx=base.elx-v*.65*(1-u);
   if(k==='orbit'){o.elx=base.elx+v*.35*(Math.cos(a)-1);o.ely=base.ely+v*.35*Math.sin(a)}
   if(k==='float')o.ely=base.ely+v*.18*Math.sin(a);if(k==='pulse')o.els=clamp(base.els*(1+v*.5*Math.sin(a)),.05,4);
   if(k==='spin')o.elr=base.elr+360*u*v;if(k==='swing')o.elr=base.elr+v*60*Math.sin(a);
   if(k==='pop')o.els=clamp(base.els*(i===0?1-v*.85:i===1?1+v*.25:1),.05,4);
   if(k==='typewave')o.elphase=u*v;if(k==='phase')o[S.fx+'.phase']=u*v;
   if(k==='strength')o[S.fx+'.amount']=clamp(base[S.fx+'.amount']*(1-v*.5+v*.5*Math.cos(a)),0,1);
   const suggested=['spin','phase','typewave','orbit'].includes(k)?'linear':k==='slide'||k==='pop'?'ease-out':'ease-in-out';
   keys.push({t:at+u*D,pose:{...base,...o},ease:easing.value==='auto'?suggested:easing.value})
  }
  TL.kf=keys;TL.head=at;TL.sel=0;TL.live=true;TL.dirty=true;TL.pending=false;applyPose(keys[0].pose);renderTL();renderCurve();refresh();histCommit('Motion: '+label);say(label+' applied · '+D.toFixed(2)+' s')
 });grid.append(b);buttons.push([k,b])}
 const syncAnimationLibrary=()=>{const show=timelineMode();motionTitle.textContent=active==='type'?'Text animation presets':'Animation presets';if(show)libtools.append(motion);else by('animpage').prepend(motion);motion.hidden=!show};
 animationLibrary=syncAnimationLibrary;
 regs.push({sync(){const L=current(),n=buttons.filter(([k,b])=>{b.hidden=!compatible(k);b.disabled=!L||L.locked;return !b.hidden}).length;form.hidden=!n;grid.hidden=!n;const msg=n?'Applies to the selected layer. Existing keyframes require confirmation.':'Use the timeline keyframe controls to animate this effect.';if(meta.textContent!==msg)meta.textContent=msg}});
 function variations(){
 const L=current(),id=S.fx;if(!L||L.locked||S.ltype!=='effect'||!['fx2','fx3'].includes(id)||TL.kf.length){say('Select an unlocked CPU effect without keyframes.',1);return}
 const origin=clone(S[id]),sid=L.id,prefix=id+'.',sliders=TOOL.tabs.filter(t=>t.id.startsWith(id+'-')).flatMap(t=>t.sections.flatMap(s=>s.controls)).filter(c=>c.type==='slider'&&c.key.startsWith(prefix)&&(!c.show||c.show(S))&&Number.isFinite(origin[c.key.slice(prefix.length)]));
 const d=modal('Explore variations','Randomize unlocked settings, then apply a preview. Only the selected effect is varied.');const label=node('label','','Variation intensity'),strength=node('input');strength.type='range';strength.min='.05';strength.max='1';strength.step='.05';strength.value='.35';label.append(strength);d.append(label);
 const locks=node('div','suite-lock-options');const unique=new Map(sliders.map(c=>[c.key,c]));for(const c of unique.values()){const l=node('label'),ch=node('input');ch.type='checkbox';ch.dataset.key=c.key;l.append(ch,document.createTextNode(c.label||c.key));locks.append(l)}d.append(node('p','','Lock parameters:'),locks);
 const tiles=node('div','suite-variations');d.append(tiles);let epoch=0;
 const seedField=node('input');seedField.type='number';seedField.min='0';seedField.max='4294967295';seedField.step='1';seedField.value='42';
 const seedLabel=node('label','','Seed');seedLabel.append(seedField);tiles.before(seedLabel);
 const generate=()=>{const e=++epoch;tiles.replaceChildren();const locked=new Set([...locks.querySelectorAll('input:checked')].map(x=>x.dataset.key)),t=TL.head||0,[a,b]=RATIOS[EX.ratio],w=Math.max(2,Math.round(144*a/Math.max(a,b))),h=Math.max(2,Math.round(144*b/Math.max(a,b))),ls=lyStates(t),i=ls.findIndex(x=>x.L.id===sid);if(i<0)return;const base=document.createElement('canvas');base.width=w;base.height=h;lyComposeS(base,base.getContext('2d'),w,h,t,ls.slice(0,i));let n=Number(seedField.value)>>>0;const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
 for(let j=0;j<6;j++){const v=clone(origin);for(const c of unique.values()){if(locked.has(c.key))continue;const k=c.key.slice(prefix.length),lo=+c.min,hi=+c.max,step=+c.step||.01;v[k]=Math.min(hi,Math.max(lo,Math.round((v[k]+(random()-.5)*(hi-lo)*Number(strength.value))/step)*step))}if(v.black!=null&&v.white!=null&&v.black>=v.white){if(!locked.has(prefix+'white'))v.white=Math.min(1,v.black+.05);else if(!locked.has(prefix+'black'))v.black=Math.max(0,v.white-.05)}
 const b=btn('',()=>{if(current()?.id!==sid||S.fx!==id||current().locked)return;histCommit();S[id]=clone(v);changed(id+'.kind');histCommit('Apply variation');close()});const c=document.createElement('canvas');c.width=w;c.height=h;b.append(c,node('span','','Variation '+(j+1)));tiles.append(b);setTimeout(()=>{if(e!==epoch||!d.open)return;try{TOOL.render(c,w,h,{...ls[i].st,[id]:v},t,base)}catch(err){b.disabled=true;b.title=String(err)}},j*60)}};
 const footer=node('footer');footer.append(btn('Generate',generate),btn('New seed',()=>{seedField.value=String((Number(seedField.value)+101)>>>0);generate()}),btn('Close',close));d.append(footer);generate()
 }
 regs.push({sync(){const L=current();copyObject.disabled=!L||S.ltype!=='element';pasteObject.disabled=active==='3d';copy.disabled=!L;paste.disabled=!L||!!L.locked;vary.disabled=!L||L.locked||S.ltype!=='effect'||!['fx2','fx3'].includes(S.fx)||!!TL.kf.length;before.disabled=!L||S.ltype!=='effect';motion.hidden=!L;toolbar.hidden=!L}});refresh()
}


function installInspectorPolish(){
 const p=by('panel'),tabs=by('ptabs'),names={design:'Design',effect:'Effect',anim:'Animate'};
 for(const b of tabs.querySelectorAll('[data-p]')){const label=node('span','suite-inspector-tab-label',names[b.dataset.p]);b.append(label)}
 const identity=node('div','suite-inspector-identity'),title=node('strong'),sub=node('span','note');identity.append(title,sub);by('ptabs').after(identity);
 const opacity=by('laybar').querySelector('label');opacity.textContent='Opacity';
 // Keep the timeline's snapshot model explicit. No misleading per-property tracks.
 const keys=node('section','suite-keyframe-tools'),h=node('h3','','Keyframes'),hint=node('p','note'),row=node('div','suite-keyframe-row');
 const act=(label,fn)=>btn(label,()=>{if(LY.proj||LY.list[LY.sel]?.locked||busy||rec)return;fn()});
 const prev=act('Previous',()=>seek(-1)),next=act('Next',()=>seek(1)),add=act('Add / update',()=>{histCommit();stopPlay();addKF();TL.pending=false;renderTL();refresh();histCommit('Set keyframe')});
 let copiedKeyframe=null;
 const copyKey=act('Copy keyframe',()=>{if(TL.sel<0||!TL.kf[TL.sel])return;copiedKeyframe=clone(TL.kf[TL.sel]);pasteKey.disabled=false;say('Keyframe copied.')});
 const pasteKey=act('Paste at playhead',()=>{
  if(!copiedKeyframe)return;
  const t=Math.max(0,Math.min(TL.dur,Math.round(TL.head*TL.fps)/TL.fps));
  histCommit();stopPlay();
  const key={...clone(copiedKeyframe),t},previous=TL.kf.findIndex(item=>Math.abs(item.t-t)<.001);
  if(previous>=0)TL.kf.splice(previous,1,key);else TL.kf.push(key);
  TL.kf.sort((a,b)=>a.t-b.t);TL.sel=TL.kf.indexOf(key);TL.head=t;TL.live=true;TL.dirty=true;
  renderTL();refresh();histCommit('Paste keyframe');
 });
 const remove=act('Delete',()=>{if(TL.sel<0)return;histCommit();stopPlay();by('tldel').click();refresh();histCommit('Delete keyframe')});
 const clear=act('Clear all',()=>{if(!TL.kf.length||!confirm('Remove all keyframes from this layer?'))return;histCommit();by('tlclear').click();refresh();histCommit('Clear keyframes')});
 function seek(d){stopPlay();const arr=TL.kf,eps=.001;let i=d<0?arr.findLastIndex(k=>k.t<TL.head-eps):arr.findIndex(k=>k.t>TL.head+eps);if(i<0)return;TL.sel=i;TL.head=arr[i].t;TL.live=true;applyPose(arr[i].pose);TL.dirty=false;TL.pending=false;renderTL();refresh()}
 row.append(prev,next,add,copyKey,pasteKey,remove,clear);keys.append(h,hint,row);by('animpage').prepend(keys);
 // The existing curve editor is retained; make its preset names visible and keep unused global templates out of this layer-specific view.
 for(const b of by('curvepre').querySelectorAll('button')){b.append(node('span','',b.title));}
 const all=by('curveall');all.textContent='Apply easing to all keyframes';by('tlclear').hidden=true;
 const legacy=by('tlmot'),legacyHost=legacy.parentElement;
 const legacyPrefixes={gg:'Gradient:',bp:'Lines:',cg:'Construction:',io:'End card:',foil:'3D:',lc:'Chrome:',ci:'Icons:',ms:'Mockup:',rs:'Riso:'};
 const legacyButtons=[...legacy.querySelectorAll('button')];
 const legacyTitle=legacyHost.querySelector('.grp');if(legacyTitle)legacyTitle.textContent='Engine motion presets';
 for(const b of legacyButtons){const old=b.onclick;if(!old)continue;b.onclick=e=>{if(LY.proj||LY.list[LY.sel]?.locked||busy||rec)return;if(TL.kf.length&&!confirm('Replace all existing keyframes on this layer?'))return;histCommit();stopPlay();const tin=TL.tin,tout=TL.tout;old.call(b,e);TL.tin=tin;TL.tout=tout;TL.playing=false;TL.dirty=true;renderTL();refresh();histCommit('Engine motion: '+b.title)};b.append(node('span','',b.title.replace(/^[^:]+: /,'')))}
 // Preserve the engine's original, compatible presets as a secondary full-duration option.
 const enginePresetsSync=()=>{let count=0;for(const b of legacyButtons){const pref=legacyPrefixes[S.fx],visible=!LY.proj&&S.ltype==='effect'&&(pref?b.title.startsWith(pref):S.fx==='halftone'&&!Object.values(legacyPrefixes).some(p=>b.title.startsWith(p)));b.hidden=!visible;if(visible)count++}legacyHost.hidden=count===0};
 // Changes to the curve should immediately update the playhead and remain undoable.
 const oldCurve=setCurve;setCurve=function(e){oldCurve(e);if(TL.sel>=0&&TL.kf[TL.sel])TL.dirty=true;LY.ver++};
 by('curvepre').addEventListener('click',()=>histCommit('Change easing'));
 for(const event of ['pointerup','pointercancel'])by('curvesvg').addEventListener(event,()=>histCommit('Change easing curve'));
 const applyAll=all.onclick;all.onclick=e=>{if(!TL.kf.length)return;histCommit();applyAll.call(all,e);TL.dirty=true;refresh();histCommit('Apply easing to all keyframes')};
 const previousChanged=changed;changed=function(key){if((key==='fx2.kind'||key==='fx3.kind')&&S.fx===key.split('.')[0])S.look=S.fx+'-'+S[S.fx].kind;previousChanged(key)};
 const fields=by('elpanel');const secs=[...fields.querySelectorAll(':scope > .sec')];for(const sec of secs){const h=sec.querySelector('h3');if(!h)continue;if(h.textContent==='Position and size')h.textContent='Transform';if(['Letterform transform','Expressive type'].includes(h.textContent)){const d=node('details','suite-design-detail'),summary=node('summary','',h.textContent);d.append(summary);for(const child of [...sec.children])if(child!==h)d.append(child);h.remove();sec.append(d)}}
 const textSec=secs.find(s=>s.querySelector('h3')?.textContent==='Text');
 const typeSec=secs.find(s=>s.querySelector('h3')?.textContent==='Typeface & spacing');
 if(textSec)fields.prepend(textSec);
 if(textSec?.children.length===4&&typeSec?.children.length===6){
  const [heading,font,align,direction,tracking,leading]=typeSec.children;
  const [,content,fill,bold]=textSec.children;
  const paragraph=node('div','sec');
  const appearance=node('div','sec');
  heading.textContent='Character';
  typeSec.replaceChildren(heading,font,bold,tracking);
  paragraph.append(node('h3','','Paragraph'),align,direction,leading);
  appearance.append(node('h3','','Appearance'),fill);
  textSec.replaceChildren(node('h3','','Text'),content);
  textSec.after(typeSec,paragraph,appearance);
  regs.push({sync(){paragraph.hidden=appearance.hidden=S.elk!=='text'}});
 }
 const fxPages=by('pages');
 // Remove empty sections and hide the legacy duplicate whole-catalog controls without modifying original engine tabs.
 const inspect=()=>{if(!active)return;const L=LY.proj?null:LY.list[LY.sel],effect=L&&S.ltype==='effect',label=LY.proj?'Project':L?.name||'No selection',desc=LY.proj?'Canvas & output':effect?'Effect layer':S.elk==='text'?'Text layer':S.elk==='shape'?'Shape layer':'Media layer';
 if(title.textContent!==label)title.textContent=label;if(sub.textContent!==desc)sub.textContent=desc;
 const s=TL.kf.length?TL.kf.length+' keyframe'+(TL.kf.length===1?'':'s')+' · '+TL.head.toFixed(2)+' s':'No keyframes. Add one at the playhead.';if(hint.textContent!==s)hint.textContent=s;prev.disabled=!L||!TL.kf.some(k=>k.t<TL.head-.001);next.disabled=!L||!TL.kf.some(k=>k.t>TL.head+.001);add.disabled=!L||!!L.locked;copyKey.disabled=!L||TL.sel<0;pasteKey.disabled=!L||!!L.locked||!copiedKeyframe;remove.disabled=!L||TL.sel<0;clear.disabled=!L||!TL.kf.length;
 for(const sec of fxPages.querySelectorAll('.page.on > .sec')){const host=sec.querySelector('details')||sec,content=[...host.children].filter(x=>!['H3','SUMMARY'].includes(x.tagName));sec.classList.toggle('suite-empty-section',content.length>0&&content.every(x=>x.hidden))}
 const mask=fxPages.querySelector('.page.on');if(mask&&mask.dataset.t==='mask')mask.classList.remove('suite-empty-section');
 };
 regs.push({sync(){inspect();enginePresetsSync()}});const oldStatus=tlStatus;tlStatus=function(){oldStatus();inspect()};inspect();enginePresetsSync();
}


/* Precise inspector editing without changing layer-snapshot serialization. */
function installInspectorPrecision(){
 const p=by('panel'),el=by('elpanel'),anim=by('animpage'),pages=by('pages');
 const available=()=>!LY.proj&&!!LY.list[LY.sel]&&!LY.list[LY.sel].locked&&!busy&&!rec;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const change=(label,fn)=>{if(!available())return;stopPlay();histCommit();fn();refresh();histCommit(label)};
 const field=(host,label,step,apply)=>{const l=node('label','suite-precise-field'),i=node('input');i.type='number';i.step=step;i.setAttribute('aria-label',label);l.append(node('span','',label),i);host.append(l);i.onchange=()=>{if(available()&&i.value.trim()&&Number.isFinite(i.valueAsNumber))apply(clamp(i.valueAsNumber,+i.min,+i.max));sync()};i.onkeydown=e=>{if(e.key==='Enter')i.blur()};return i};
 const show=(i,v,min,max)=>{i.min=min;i.max=max;if(document.activeElement!==i)i.value=Number.isFinite(v)?String(Number(v.toFixed(4))):''};
 const transform=[...el.children].find(s=>s.querySelector('h3')?.textContent==='Transform'),grid=node('div','suite-precise-grid'),note=node('p','note'),row=node('div','suite-keyframe-row');
 const pos=(k,v)=>change('Set layer position',()=>{const [w,h]=dims(effSize());S[k]=v/(k==='elx'?w:h);changed(k)});
 const x=field(grid,'X center (px)',1,v=>pos('elx',v)),y=field(grid,'Y center (px)',1,v=>pos('ely',v)),scale=field(grid,'Scale (%)',1,v=>change('Set scale',()=>{S.els=v/100;changed('els')})),rotation=field(grid,'Rotation (°)',1,v=>change('Set rotation',()=>{S.elr=v;changed('elr')}));
 const center=btn('Center layer',()=>change('Center layer',()=>{S.elx=S.ely=.5;changed('elx')})),reset=btn('Reset transform',()=>change('Reset transform',()=>{Object.assign(S,{elx:.5,ely:.5,els:1,elr:0});changed('elx')}));
 row.append(center,reset);if(transform){transform.querySelectorAll('.sr').forEach(e=>e.classList.add('suite-old-transform'));transform.append(grid,note,row)}
 const fxHeader=node('div','suite-precise-effect'),fxTitle=node('strong'),fxNote=node('span','note'),fxReset=btn('Reset effect',()=>{if(!available()||TL.kf.length||!['fx2','fx3'].includes(S.fx))return;const id=S.fx,k=S[id].kind;change('Reset selected technique',()=>{const entry=LABX.items.find(e=>e.id===id+'-'+k);if(entry)entry.apply(S);else{S[id]=clone((id==='fx2'?FX2:FX3).TOOL.state);S[id].kind=k}changed(id+'.kind')})});fxHeader.append(fxTitle,fxReset,fxNote);pages.before(fxHeader);
 const details=node('section','suite-precise-keyframe'),hint=node('p','note'),g=node('div','suite-precise-grid'),property=node('select'),pl=node('label','suite-precise-field');property.setAttribute('aria-label','Keyframe property');pl.append(node('span','','Property'),property);
 const v=field(g,'Value',.01,n=>{if(!TL.kf[TL.sel]||!property.value)return;change('Edit keyframe property',()=>{const k=TL.kf[TL.sel];k.pose[property.value]=n;TL.head=k.t;TL.dirty=true;TL.live=true;applyPose(k.pose);renderTL();renderCurve()})});
 const time=field(g,'Time (seconds)',.01,n=>{const k=TL.kf[TL.sel];if(!k)return;if(TL.kf.some(f=>f!==k&&Math.abs(f.t-n)<.001)){say('A keyframe already exists at this time.',1);return}change('Move keyframe',()=>{k.t=n;TL.head=n;sortKF();TL.dirty=true;TL.live=true;renderTL();renderCurve()})});
 const actions=node('div','suite-keyframe-row');let copied=null;
 const copy=btn('Copy keyframe',()=>{if(!available()||!TL.kf[TL.sel])return;copied={id:LY.list[LY.sel].id,key:clone(TL.kf[TL.sel])};sync();say('Keyframe copied')});
 const paste=btn('Paste at playhead',()=>{const L=LY.list[LY.sel];if(!available()||!copied||copied.id!==L.id)return;const t=clamp(TL.head,L.a||0,L.b==null?TL.dur:Math.min(L.b,TL.dur));if(TL.kf.some(k=>Math.abs(k.t-t)<.001)){say('Move the playhead to an empty time.',1);return}change('Paste keyframe',()=>{TL.kf.push({...clone(copied.key),t});TL.sel=TL.kf.length-1;TL.head=t;sortKF();TL.live=true;TL.dirty=true;renderTL();renderCurve()})});
 const auto=btn('Auto-key',()=>{if(available()){by('tlauto').click();sync()}});
 actions.append(copy,paste,auto);details.append(node('h3','','Keyframe details'),hint,pl,g,actions);(anim.querySelector('.suite-keyframe-tools')||anim.firstElementChild)?.after(details);if(!details.parentNode)anim.prepend(details);
 const getProps=()=>{if(S.ltype==='element'){const a=[['elx','X center (fraction)',-.5,1.5,.005],['ely','Y center (fraction)',-.5,1.5,.005],['els','Scale (factor)',.05,4,.01],['elr','Rotation (°)',-3600,3600,1]];if(S.elk==='text'){a.push(['elwide','Width scale',.25,3,.01],['eltall','Height scale',.25,3,.01],['eltrack','Tracking',-.12,.6,.01],['ellead','Line height',.6,2.5,.01],['elskew','Skew',-45,45,1]);if(['wave','circle'].includes(S.elstyle))a.push(['elphase','Phase',0,1,.01]);if(['wave','arc'].includes(S.elstyle))a.push(['elwave','Curvature',0,1,.01])}return a.filter(a=>POSE.includes(a[0]))}
  const a=[];for(const t of TOOL.tabs){if(t.show&&!t.show(S))continue;for(const s of t.sections){if(s.show&&!s.show(S))continue;for(const c of s.controls){if(c.type==='slider'&&POSE.includes(c.key)&&(!c.show||c.show(S))&&!a.some(r=>r[0]===c.key)&&Number.isFinite(getp(S,c.key)))a.push([c.key,c.label,+c.min,+c.max,+c.step||.01])}}}return a};
 let signature='';
 function sync(){
  if(!active)return;const L=LY.proj?null:LY.list[LY.sel],on=available(),k=TL.kf[TL.sel];
  if(L&&S.ltype==='element'){const [w,h]=dims(effSize());show(x,S.elx*w,-w*.5,w*1.5);show(y,S.ely*h,-h*.5,h*1.5);show(scale,S.els*100,5,400);show(rotation,S.elr,-3600,3600);const n='Center coordinates relative to '+w+' × '+h+' output.';if(note.textContent!==n)note.textContent=n}
  for(const i of [x,y,scale,rotation,center,reset])i.disabled=!on;
  const fx=!!L&&S.ltype==='effect';fxHeader.hidden=!fx||p.dataset.pt!=='effect';if(fx){const cpu=['fx2','fx3'].includes(S.fx),name=cpu?(S.fx==='fx2'?FX2:FX3).modes.find(a=>a[1]===S[S.fx].kind)?.[0]:L.name;fxTitle.textContent=name||L.name;fxNote.textContent=cpu?'Effect strength changes the rendering. Layer opacity and blend are separate.':'Controls for the selected effect.';fxReset.hidden=!cpu;fxReset.disabled=!on||!!TL.kf.length;fxReset.title=TL.kf.length?'Reset is disabled while this layer has keyframes':'Reset this technique only'}
  const props=L?getProps():[],sig=JSON.stringify(props);if(sig!==signature){const prev=property.value;signature=sig;property.replaceChildren();for(const a of props){const o=node('option','',a[1]);o.value=a[0];property.append(o)}if(props.some(a=>a[0]===prev))property.value=prev}
  const a=props.find(a=>a[0]===property.value);if(a){v.step=a[4];show(v,k?.pose?.[a[0]],a[2],a[3])}else show(v,NaN,0,1);
  show(time,k?.t,L?.a||0,L?.b==null?TL.dur:Math.min(TL.dur,L.b));property.disabled=!on||!k||!props.length;v.disabled=!on||!k||!a||!Number.isFinite(k.pose[a[0]]);time.disabled=!on||!k;copy.disabled=!on||!k;paste.disabled=!on||!copied||copied.id!==L?.id;auto.disabled=!on;auto.setAttribute('aria-pressed',String(TL.auto));const msg=k?'Snapshot '+(TL.sel+1)+' of '+TL.kf.length+' · edit one value without replacing the other values.':'Select a keyframe to edit its values and time.';if(hint.textContent!==msg)hint.textContent=msg;
 }
 property.onchange=sync;
 const seen=new Map();for(const i of p.querySelectorAll('input[id^="s_"]')){const id=i.id,n=seen.get(id)||0;seen.set(id,n+1);if(n){i.id=id+'_'+n;const label=i.closest('.sr')?.querySelector('label');if(label)label.htmlFor=i.id}}
 regs.push({sync});const old=tlStatus;tlStatus=function(){old();sync()};p.addEventListener('click',e=>{if(e.target.closest('#ptabs,#tabs'))sync()});sync();
}


/* Layer timing and frame navigation, on top of the existing snapshot editor. */

/* Working inspector: explicit units, per-technique defaults, and bounded snapshot animation. */
function installWorkflowRefinement(){
 const panel=by('panel'),anim=by('animpage'),pages=by('pages'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const layer=()=>LY.proj?null:LY.list[LY.sel],editable=()=>!!layer()&&!layer().locked&&!busy&&!rec;
 const fps=()=>Math.max(1,Number(TL.fps)||30),fmt=v=>String(Number(v.toFixed(3)));
 const schema=()=>{const out=[];if(!layer())return out;
  if(S.ltype==='element'){
   const [w,h]=dims(effSize()),add=(key,label,min,max,step,factor=1,unit='')=>{if(POSE.includes(key)&&Number.isFinite(getp(S,key)))out.push({key,label,min,max,step,factor,unit})};
   add('elx','X center',-.5,1.5,.005,w,'px');add('ely','Y center',-.5,1.5,.005,h,'px');add('els','Scale',.05,4,.01,100,'%');add('elr','Rotation',-3600,3600,1,1,'°');
   if(S.elk==='text'){add('elwide','Width scale',.25,3,.01,100,'%');add('eltall','Height scale',.25,3,.01,100,'%');add('eltrack','Tracking',-.12,.6,.01,100,'% em');add('ellead','Line height',.6,2.5,.01,100,'%');add('elskew','Skew',-45,45,1,1,'°');if(['wave','circle'].includes(S.elstyle))add('elphase','Phase',0,1,.01,360,'°');if(['wave','arc'].includes(S.elstyle))add('elwave','Curvature',0,1,.01,100,'%')}
   return out
  }
  for(const t of TOOL.tabs){if(t.show&&!t.show(S))continue;for(const sec of t.sections){if(sec.show&&!sec.show(S))continue;for(const c of sec.controls){if(c.type!=='slider'||c.show&&!c.show(S)||out.some(p=>p.key===c.key)||!Number.isFinite(getp(S,c.key)))continue;out.push(unitFor(c))}}}return out
 };
 function unitFor(c){let label=c.label||c.key,unit='',factor=1;const key=c.key.split('.').pop();
  if(['fx2','fx3'].includes(c.key.split('.')[0])){
   if(key==='phase'){factor=360;unit='°';label='Phase'}
   else if(['amount','threshold','weight','warp','progress','spacing','black','white'].includes(key)){factor=100;unit='%'}
   else if(['angle','turn','hue'].includes(key))unit='°';
   else if(key==='saturation'){factor=100;unit='%'}
   else if(key==='scale'){if(/inverse scale/i.test(label))label=/Radius/.test(label)?'Blur detail':'Detail density';unit='';}
  }return {...c,label:label.replace(/\s*\(°\)$/,''),factor,unit}
 }
 function presetDefault(c){const id=c.key.split('.')[0],k=c.key.split('.').slice(1).join('.');
  if(!['fx2','fx3'].includes(id))return getp(DEFAULTS,c.key);
  const e=LABX.items.find(i=>i.id===id+'-'+S[id].kind),temp={[id]:clone((id==='fx2'?FX2:FX3).TOOL.state)};
  if(e)e.apply(temp);return getp(temp,id+'.'+k)
 }
 const controls=[];
 for(const r of pages.querySelectorAll('.sr')){
  const input=r.querySelector('input[type=range]'),old=r.querySelector('.nv'),reset=r.querySelector('.rs'),label=r.querySelector('label');
  if(!input||!old||!label)continue;
  const key=input.id.replace(/^s_/,'').replace(/_\d+$/,'');if(!/^(fx2|fx3)\./.test(key))continue;
  const raw={key,label:label.firstChild?.textContent||label.textContent,min:+input.min,max:+input.max,step:+input.step};
  const c=unitFor(raw);if(c.factor!==1){
   const v=node('input','nv suite-unit-value');v.type='text';v.inputMode='decimal';v.autocomplete='off';v.setAttribute('aria-label',c.label+' ('+c.unit+'), exact value');old.hidden=true;old.after(v);
   const show=()=>{if(document.activeElement!==v)v.value=fmt(getp(S,key)*c.factor)};
   const commit=()=>{if(!editable())return show();const n=Number(v.value.trim().replace(',','.').replace(/[%°]/g,''));if(!v.value.trim()||!Number.isFinite(n)){show();return}const val=clamp(Math.round((n/c.factor-c.min)/c.step)*c.step+c.min,c.min,c.max);histCommit();stopPlay();setp(S,key,val);changed(key);histCommit('Set '+c.label);v.value=fmt(val*c.factor)};
   v.onchange=commit;v.onfocus=()=>v.select();v.onkeydown=e=>{if(e.key==='Enter'){v.blur()}else if(e.key==='Escape'){v.value=fmt(getp(S,key)*c.factor);v.blur();e.stopPropagation()}else if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const n=Number(v.value);v.value=fmt((Number.isFinite(n)?n:getp(S,key)*c.factor)+(e.key==='ArrowUp'?1:-1)*c.step*c.factor*(e.shiftKey?10:1));commit()}};
   const unit=node('span','suite-value-unit',c.unit);v.after(unit);controls.push({sync(){v.disabled=!editable();show()}});
  }
  if(label.firstChild?.nodeType===3){label.firstChild.textContent=c.label;label.title=c.key.endsWith('.scale')?'Higher density gives smaller marks or a smaller sampling radius.':c.label}
  if(reset){reset.onclick=()=>{if(!editable())return;const n=presetDefault(c);if(!Number.isFinite(n))return;histCommit();stopPlay();setp(S,key,clamp(n,c.min,c.max));changed(key);histCommit('Reset '+c.label)};reset.title='Reset to selected technique default';reset.setAttribute('aria-label','Reset '+c.label);
   input.ondblclick=()=>reset.click();controls.push({sync(){if(r.hidden)return;const n=presetDefault(c);reset.hidden=!Number.isFinite(n)||Math.abs(getp(S,key)-n)<c.step/2;reset.disabled=!editable()}})}
 }
 // One shared motion builder. Every generated value uses the existing serialized pose model.
 const box=node('section','suite-parameter-motion'),title=node('h3','','Animate a property'),hint=node('p','note'),grid=node('div','suite-precise-grid'),actions=node('div','suite-keyframe-row');
 const select=(label,items)=>{const l=node('label','suite-precise-field'),i=node('select');l.append(node('span','',label),i);for(const [v,n] of items){const o=node('option','',n);o.value=v;i.append(o)}grid.append(l);return i};
 const field=(label,min,max,step,value)=>{const l=node('label','suite-precise-field'),name=node('span','',label),i=node('input');i.type='number';i.min=min;i.max=max;i.step=step;i.value=value;l.append(name,i);grid.append(l);return {i,name}};
 const property=select('Property',[]),shape=select('Motion',[['ramp','From → to'],['return','Out and back'],['cycle','Repeated oscillation']]);
 const from=field('From',0,100,1,0),to=field('To',0,100,1,100),start=field('Start (frame)',0,1800,1,0),length=field('Duration (frames)',1,1800,1,30),cycles=field('Cycles',1,12,1,2);
 const easing=select('Easing',[['linear','Linear'],['ease-in-out','Ease in-out'],['ease-out','Ease out'],['ease-in','Ease in'],['hold','Hold']]);easing.value='ease-in-out';
 const apply=btn('Create keyframes',()=>generate()),atHead=btn('Use playhead',()=>{start.i.value=Math.round(TL.head*fps());syncMotion(false)}),useCurrent=btn('Use current value',()=>{const p=selected();if(p)from.i.value=fmt(getp(S,p.key)*p.factor)});
 actions.append(apply,atHead,useCurrent);box.append(title,hint,grid,actions);
 const timing=anim.querySelector('.suite-frame-timing');if(timing)timing.after(box);else anim.prepend(box);
 let props=[],sig='',lastLayer=null;
 const selected=()=>props.find(p=>p.key===property.value);
 function setEndpoints(){const p=selected();if(!p)return;const a=p.min*p.factor,b=p.max*p.factor,d=p.step*p.factor,now=clamp(getp(S,p.key),p.min,p.max);for(const f of [from,to]){f.i.min=a;f.i.max=b;f.i.step=d;f.name.textContent=(f===from?'From':'To')+(p.unit?' ('+p.unit+')':'')}
  from.i.value=fmt(now*p.factor);const target=now+(p.max-p.min)*.25;to.i.value=fmt((target<=p.max?target:Math.max(p.min,now-(p.max-p.min)*.25))*p.factor);
 }
 function syncMotion(reset){
  const L=layer();box.hidden=!L||by('panel').dataset.pt!=='anim';if(!L||box.hidden)return;
  const next=schema().filter(p=>POSE.includes(p.key)&&Number.isFinite(+p.min)&&Number.isFinite(+p.max)&&p.max>p.min&&!/seed|count|levels/i.test(p.key));
  const signature=JSON.stringify(next.map(p=>[p.key,p.label,p.min,p.max,p.factor,p.unit]));if(signature!==sig||lastLayer!==L.id){const old=property.value;props=next;sig=signature;lastLayer=L.id;property.replaceChildren();for(const p of props){const o=node('option','',p.label+(p.unit?' ('+p.unit+')':''));o.value=p.key;property.append(o)}if(props.some(p=>p.key===old))property.value=old;setEndpoints();start.i.value=Math.round(clamp(TL.head,L.a||0,L.b??TL.dur)*fps());length.i.value=Math.max(1,Math.min(fps(),Math.floor((L.b??TL.dur)*fps())-Number(start.i.value)))}
  if(reset)setEndpoints();const a=Math.ceil((L.a||0)*fps()-1e-8),b=Math.floor(Math.min(TL.dur,L.b??TL.dur)*fps()+1e-8);start.i.min=a;start.i.max=Math.max(a,b-1);length.i.max=Math.max(1,b-Math.max(a,Number(start.i.value)||a));cycles.i.parentElement.hidden=shape.value!=='cycle';
  const p=selected();apply.disabled=!editable()||!p||b-a<1;atHead.disabled=!editable();useCurrent.disabled=!editable()||!p;
  const msg=!p?'No supported numeric animation properties on this layer.':TL.kf.length?'Existing keyframes are preserved until you confirm replacement.':'Creates editable layer keyframes. '+fps()+' fps · '+fmt(Number(length.i.value)/fps())+' s.';
  if(hint.textContent!==msg)hint.textContent=msg;
 }
 property.onchange=()=>syncMotion(true);shape.onchange=()=>syncMotion(false);start.i.onchange=length.i.onchange=()=>syncMotion(false);
 function generate(){
  if(!editable())return;const L=layer(),p=selected();if(!p||!POSE.includes(p.key))return;
  const F=fps(),a=Math.ceil((L.a||0)*F-1e-8),b=Math.floor(Math.min(TL.dur,L.b??TL.dur)*F+1e-8),first=clamp(Math.round(start.i.valueAsNumber),a,b-1),D=clamp(Math.round(length.i.valueAsNumber),1,b-first);
  const count=shape.value==='ramp'?1:shape.value==='return'?2:clamp(Math.round(cycles.i.valueAsNumber),1,12)*2;
  const A=from.i.valueAsNumber/p.factor,B=to.i.valueAsNumber/p.factor;if(![first,D,count,A,B].every(Number.isFinite)||b<=a||D<count){say('Use at least one frame for each motion segment.',1);return}
  if(A<p.min||A>p.max||B<p.min||B>p.max){say('Enter values within the displayed property range.',1);return}
  if(TL.kf.length&&!confirm('Replace all keyframes on this layer? Other layers are unchanged.'))return;
  histCommit();stopPlay();const base=TL.kf.length?{...capture(),...evalKF(first/F)}:capture(),keys=[];
  for(let i=0;i<=count;i++){let value=shape.value==='ramp'?A+(B-A)*i/count:i%2?B:A;keys.push({t:(first+Math.round(D*i/count))/F,pose:{...base,[p.key]:value},ease:easing.value})}
  TL.kf=keys;TL.head=keys[0].t;TL.sel=0;TL.live=true;TL.dirty=true;TL.pending=false;applyPose(keys[0].pose);renderTL();renderCurve();refresh();histCommit('Animate '+p.label);say('Created '+keys.length+' keyframes · '+fmt(D/F)+' s')
 }
 // Keep project and layer properties visually separate. Compositing remains shared, rather than being repeated in every effect.
 const lay=by('laybar');lay.setAttribute('aria-label','Layer name, opacity and blending');
 const el=by('elpanel'),transform=[...el.children].find(s=>s.querySelector('h3')?.textContent==='Transform');
 if(transform){const text=[...el.children].find(s=>s.querySelector('h3')?.textContent==='Text');if(text)text.after(transform);else el.prepend(transform)}
 const keyDetails=anim.querySelector('.suite-precise-keyframe');if(keyDetails){const d=node('details','suite-advanced-snapshot'),summary=node('summary','','Edit individual keyframe values');keyDetails.before(d);d.append(summary,keyDetails)}
 const sync=()=>{for(const c of controls)c.sync();syncMotion(false)};regs.push({sync});panel.addEventListener('click',e=>{if(e.target.closest('#ptabs,#tabs'))sync()});sync();
}

function installPropertyTracks(){
 const section=node('section','suite-property-tracks');
 const fields=node('div','suite-precise-grid'),actions=node('div','suite-keyframe-row'),keys=node('div','suite-keyframe-row');
 const property=node('select'),value=node('input'),easing=node('select');
 value.type='number';
 const properties={
  elx:['X position',.01,-.5,1.5],ely:['Y position',.01,-.5,1.5],
  els:['Scale',.01,.05,4],elr:['Rotation',1,-3600,3600],
  eltrack:['Tracking',.01,-.12,.6],ellead:['Line height',.01,.6,2.5],
  elphase:['Wave phase',.01,0,1]
 };
 for(const [id,label] of [['linear','Linear'],['hold','Hold'],['ease-in','Ease in'],['ease-out','Ease out'],['ease-in-out','Ease in-out']]){
  const option=node('option','',label);option.value=id;easing.append(option);
 }
 for(const [label,control] of [['Property',property],['Value',value],['Outgoing easing',easing]]){
  const row=node('label','suite-precise-field');row.append(node('span','',label),control);fields.append(row);
 }
 const current=()=>!LY.proj&&S.ltype==='element'&&LY.list[LY.sel];
 const at=()=>Math.min(TL.dur,Math.round(TL.head*TL.fps)/TL.fps);
 const track=()=>S.gvTracks?.[property.value]||[];
 const keyAt=()=>track().find(key=>Math.abs(key.t-at())<.00001);
 let signature='';
 function sync(force=false){
  const layer=current(),visible=!!layer&&timelineMode();
  section.hidden=!visible;
  if(!visible)return;
  const options=Object.keys(properties).filter(key=>!['eltrack','ellead','elphase'].includes(key)||S.elk==='text');
  if(property.options.length!==options.length){
   const previous=property.value;
   property.replaceChildren(...options.map(key=>{const option=node('option','',properties[key][0]);option.value=key;return option}));
   if(options.includes(previous))property.value=previous;
  }
  const sig=JSON.stringify([layer.id,layer.locked,property.value,at(),track()]);
  if(!force&&signature===sig)return;
  signature=sig;
  const [,step,min,max]=properties[property.value],key=keyAt();
  Object.assign(value,{step,min,max,disabled:!!layer.locked});
  if(document.activeElement!==value)value.value=key?.v??lyStates(at()).find(item=>item.L===layer)?.st[property.value]??S[property.value];
  if(document.activeElement!==easing)easing.value=key?.ease||'linear';
  easing.disabled=add.disabled=!!layer.locked;
  remove.disabled=!!layer.locked||!key;
  keys.replaceChildren(...track().map(item=>btn(item.t.toFixed(2)+' s',()=>{
   stopPlay();TL.head=item.t;TL.live=true;TL.dirty=true;renderTL();refresh();sync(true);
  })));
 }
 function change(deleting){
  const layer=current();
  if(!layer||layer.locked||busy||rec||(!deleting&&!Number.isFinite(value.valueAsNumber)))return;
  const key=property.value,time=at(),[, ,min,max]=properties[key];
  histCommit();stopPlay();
  const list=track().filter(item=>Math.abs(item.t-time)>=.00001);
  if(!deleting)list.push({t:time,v:Math.min(max,Math.max(min,value.valueAsNumber)),ease:easing.value});
  const tracks={...S.gvTracks};
  if(list.length)tracks[key]=list.sort((a,b)=>a.t-b.t);else delete tracks[key];
  S.gvTracks=tracks;LY.ver++;TL.head=time;TL.live=true;TL.dirty=true;
  renderTL();refresh();histCommit(deleting?'Delete property keyframe':'Set property keyframe');sync(true);
 }
 const add=btn('Set property key',()=>change(false)),remove=btn('Remove property key',()=>change(true));
 actions.append(add,remove);
 property.onchange=()=>sync(true);
 section.append(node('h3','','Property tracks'),fields,actions,keys);
 by('animpage').prepend(section);
 regs.push({sync});const oldStatus=tlStatus;tlStatus=function(){oldStatus();sync()};
}
function installFrameTiming(){
 const anim=by('animpage'),section=node('section','suite-frame-timing'),grid=node('div','suite-precise-grid'),row=node('div','suite-keyframe-row'),note=node('p','note');
 const current=()=>LY.proj?null:LY.list[LY.sel],ready=()=>!!current()&&!busy&&!rec,editable=()=>ready()&&!current().locked;
 const fps=()=>Math.max(1,Number(TL.fps)||30),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),snap=t=>clamp(Math.round(t*fps())/fps(),0,TL.dur);
 const fmt=v=>String(Number(v.toFixed(3)));
 const field=(label,step,fn)=>{const l=node('label','suite-precise-field'),i=node('input');i.type='number';i.step=step;i.setAttribute('aria-label',label);l.append(node('span','',label),i);grid.append(l);i.onchange=()=>{if(Number.isFinite(i.valueAsNumber))fn(i.valueAsNumber);sync()};return i};
 const seek=t=>{if(!ready())return;stopPlay();TL.head=snap(t);TL.sel=TL.kf.findIndex(k=>Math.abs(k.t-TL.head)<.00001);TL.live=true;TL.pending=false;if(TL.kf.length)applyPose(evalKF(TL.head));TL.dirty=false;renderTL();refresh()};
 const edit=(label,fn)=>{if(!editable())return;stopPlay();histCommit();fn(current());renderLayers();renderTL();refresh();histCommit(label)};
 const start=field('Layer start (s)',.01,v=>edit('Set layer start',L=>{L.a=clamp(snap(v),0,Math.max(0,(L.b??TL.dur)-1/fps()))}));
 const end=field('Layer end (s)',.01,v=>edit('Set layer end',L=>{const t=clamp(snap(v),Math.min(TL.dur,(L.a||0)+1/fps()),TL.dur);L.b=Math.abs(t-TL.dur)<.00001?null:t}));
 const playhead=field('Playhead (frame)',1,v=>seek(Math.round(v)/fps()));
 const prev=btn('Previous frame',()=>seek(TL.head-1/fps())),next=btn('Next frame',()=>seek(TL.head+1/fps())),first=btn('Layer start',()=>seek(current()?.a||0)),last=btn('Layer end',()=>seek(current()?.b??TL.dur));
 row.append(prev,next,first,last);section.append(node('h3','','Layer timing'),grid,row,note);anim.prepend(section);
 function sync(){const L=current();section.hidden=!L;if(!L||by('panel').dataset.pt!=='anim')return;const set=(i,v,min,max,enabled)=>{i.min=min;i.max=max;i.disabled=!enabled;if(document.activeElement!==i)i.value=fmt(v)};
  set(start,L.a||0,0,TL.dur,editable());set(end,L.b??TL.dur,0,TL.dur,editable());set(playhead,Math.round(TL.head*fps()),0,Math.floor(TL.dur*fps()),ready());
  prev.disabled=!ready()||TL.head<=0;next.disabled=!ready()||TL.head>=TL.dur;first.disabled=last.disabled=!ready();
  const msg=fmt((L.b??TL.dur)-(L.a||0))+' s · '+fps()+' fps. Trimming retains keyframes.';if(note.textContent!==msg)note.textContent=msg
 }
 // Group technique choices with the same categories as the effect library.
 for(const select of by('pages').querySelectorAll('.suite-technique-picker select')){
  if(select.querySelector('optgroup'))continue;const id=select.closest('.page')?.dataset.t?.startsWith('fx3')?'fx3':'fx2',groups=new Map(),value=select.value;
  for(const o of [...select.options]){const label=LABX.items.find(it=>it.id===id+'-'+o.value)?.cat||'Other';if(!groups.has(label)){const g=node('optgroup');g.label=label;groups.set(label,g)}groups.get(label).append(o)}select.replaceChildren(...groups.values());select.value=value
 }
 regs.push({sync});const old=tlStatus;tlStatus=function(){old();sync()};sync()
}

function assertTransferable(data){if((data.layers?.list||[]).some(x=>x.s?.ltype==='element'&&x.s?.elk==='media'&&!x.m))throw Error('A video, camera or other media layer cannot be restored as editable data. Export it as a file and import it in the destination studio.')}
function selectedBundle(data){const layers=data.layers;if(!layers?.list?.length)throw Error('There are no layers to transfer.');if(LY.proj)throw Error('Select a layer first.');const i=layers.sel,selected=layers.list[i];if(!selected)throw Error('Select a layer first.');const list=selected.s?.ltype==='effect'?layers.list.slice(0,i+1):[selected];return {...data,layers:{sel:list.length-1,list}}}
async function captureBundle(scope){if(busy||rec)throw Error('Finish or cancel the current export first.');histCommit();const pack=clone(projPack()),data=scope==='layer'?selectedBundle(pack):pack;assertTransferable(data);return data}
function transferDialog(only){const d=modal('Save shared asset','Save an editable layer bundle. Selected effects include the layers below them.');const s=node('select');s.id='suite-target';if(!only)for(const [k,v] of Object.entries(STUDIO))if(k!==active){const o=node('option','',v.name);o.value=k;s.append(o)}const lib=node('option','','Shared asset library');lib.value='library';s.append(lib);const label=node('label','','Destination');label.htmlFor=s.id;d.append(label,s);
 const scope=node('select');scope.id='suite-scope';[['project','Entire project'],['layer','Selected layer / dependent stack']].forEach(([v,l])=>{const o=node('option','',l);o.value=v;scope.append(o)});const sl=node('label','','Transfer');sl.htmlFor=scope.id;d.append(sl,scope);
 const foot=node('footer');const send=btn('Send copy',safe(async()=>{send.disabled=true;try{await saveCurrent();const data=await captureBundle(scope.value),name=scope.value==='layer'?LY.list[LY.sel].name:PRJ.name,id=newId(),thumb=thumbNow();
 if(s.value==='library'){await write('templates',{id,name,category:'Shared assets',suiteAsset:true,parentId:currentRoot(),studio:active,data,thumb,updated:Date.now()});close();say('Saved to shared assets.')}
 else{await write('projects',{id,name:name+' — '+STUDIO[s.value].name,studio:s.value,data,thumb,updated:Date.now()});close();location.href=url(s.value,id)}
 }finally{send.disabled=false}}),'suite-btn suite-primary');foot.append(btn('Cancel',close),send);d.append(foot)}
function assetKind(asset){
 const layers=asset.data?.layers?.list||[];
 if(!layers.length)return 'Layer bundle';
 if(layers.some(layer=>layer.kf?.length||Object.keys(layer.s?.gvTracks||{}).length))return 'Motion';
 if(layers.every(layer=>layer.s?.elk==='text'))return 'Typography';
 if(layers.every(layer=>layer.s?.elk==='media'))return 'Images';
 if(layers.every(layer=>layer.s?.ltype==='effect'))return 'Effects';
 return 'Graphics';
}
async function assetsDialog(){
 const root=currentRoot(),rows=(await assetRows()).filter(asset=>!asset.parentId||asset.parentId===root);
 const d=modal('Shared assets','Add reusable artwork, type, effects or motion to this document.');
 const search=node('input');search.type='search';search.placeholder='Search assets';search.setAttribute('aria-label','Search shared assets');
 const category=node('select');category.setAttribute('aria-label','Asset category');
 category.append(node('option','','All assets'));
 for(const kind of [...new Set(rows.map(assetKind))].sort())category.append(node('option','',kind));
 const grid=node('div','suite-grid');
 function paint(){
  grid.replaceChildren();
  const matches=rows.filter(asset=>(category.selectedIndex===0||assetKind(asset)===category.value)&&
   String(asset.name||'').toLowerCase().includes(search.value.trim().toLowerCase()));
  for(const asset of matches){
   const item=node('article','suite-project-item');
   const add=projectCard(asset,async()=>{
    if(busy||rec)return;
    assertTransferable(asset.data);
    const current=lyPack();assertTransferable({layers:current});
    const incoming=clone(asset.data.layers?.list||[]).map(layer=>{delete layer.id;return layer});
    if(!incoming.length)throw Error('This asset contains no transferable layers.');
    histCommit();
    await lyUnpack({sel:current.list.length+incoming.length-1,list:current.list.concat(incoming)});
    histCommit('Import shared asset');close();say('Added '+asset.name+'.');
   },assetKind(asset)+' · '+fmt(asset));
   const options=node('div','suite-keyframe-row');
   options.append(btn('Rename',()=>{
    const name=node('input');name.value=asset.name||'';name.setAttribute('aria-label','Asset name');
    const form=modal('Rename shared asset');
    form.append(name,btn('Save name',safe(async()=>{
     if(!name.value.trim())return;
     const latest=await IDB.get('templates',asset.id);
     if(!latest)throw Error('This asset is no longer available.');
     await write('templates',{...latest,name:name.value.trim(),updated:Date.now()});await assetsDialog();
    })),btn('Cancel',safe(assetsDialog)));name.focus();
   }),btn('Duplicate',safe(async()=>{
    await write('templates',{...asset,id:newId(),parentId:root,name:(asset.name||'Asset')+' copy',updated:Date.now()});await assetsDialog();
   })));
   item.append(add,options);grid.append(item);
  }
  if(!matches.length)grid.append(node('p','suite-note',rows.length?'No assets match your search.':'Save a layer or artwork to start this project library.'));
 }
 search.oninput=category.onchange=paint;
 d.append(search,category,grid,btn('Close',close));paint();
}
function blankLayer(kind){return {name:kind==='text'?'Text':'Background',auto:false,vis:kind==='text',op:1,bl:'source-over',a:0,b:null,s:elState(kind,kind==='text'?{eltext:'TYPE'}:{elshape:'rect'}),kf:[],m:null}}
async function newProject(){await startProject(null,parentProject?.name||'Untitled '+STUDIO[active].name.replace(' Studio',''));if(parentProject)PRJ.id=parentProject.id+'--'+active;if(active==='type'||active==='3d'||active==='mockup'){await lyUnpack({sel:0,list:[blankLayer(active==='type'?'text':'shape')]});histReset()}await autosave(true)}
async function openBentoStudio(){
  HOME.open=true;body.classList.add('inhome');body.dataset.studio='bento';by('home').hidden=true;hub.style.display='none';stopPlay();paused=true;
  document.title='Bento Maker — GALVURE Lab';
  const host=node('main','bento-studio-host');host.id='bento-studio';host.setAttribute('aria-label','Bento Maker studio');body.append(host);
  const top=node('div','bento-studio-header'),back=btn('← Lab',()=>host.close(),'suite-btn'),title=node('h1','','Bento Maker'),saved=node('span','','Local draft');
  saved.setAttribute('role','status');top.append(back,title,saved);host.append(top);
  await loadScript('src/bento-maker.js');
  let database=null,pending=Promise.resolve(),failed=false,hasDraft=false;
  try{database=await new Promise((resolve,reject)=>{const req=indexedDB.open('galvure-bento-maker',1);req.onupgradeneeded=()=>req.result.createObjectStore('drafts');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Bento draft storage is blocked.'))})}catch(e){failed=true;saved.textContent='Save JSON to keep your work'}
  const read=()=>new Promise((resolve,reject)=>{const req=database.transaction('drafts','readonly').objectStore('drafts').get('current');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  let initial=null;if(database){try{const raw=await read();hasDraft=!!raw;if(raw&&!params.has('new'))initial=window.GalvureBentoMaker.normalize(raw);if(raw&&params.has('new')&&!confirm('Start a new Bento? This replaces the local draft. Save a JSON copy first if needed.'))initial=window.GalvureBentoMaker.normalize(raw)}catch(e){failed=true;saved.textContent='Draft could not be restored; save JSON'}}
  function persist(data){
    if(!database)return;
    saved.textContent='Saving draft…';
    pending=pending.catch(()=>{}).then(()=>new Promise((resolve,reject)=>{const tx=database.transaction('drafts','readwrite');tx.objectStore('drafts').put(data,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Draft write aborted'))})).then(()=>{failed=false;saved.textContent='Draft saved locally'},()=>{failed=true;saved.textContent='Draft not saved — export JSON'});
  }
  let leaving=false;host.close=async()=>{if(leaving)return;leaving=true;await pending;if(failed&&!confirm('The local draft could not be saved. Return to Lab anyway?')){leaving=false;return}host.dispatchEvent(new Event('close'));await pending;database?.close();location.href=url(null)};
  window.GalvureBentoMaker.open({dialog:host,download:dl,load:loadScript,pdfWriter:typeof pdfScene==='function'?pdfScene:null,projectId:'bento-standalone',standalone:true,initialDoc:initial,onPersist:persist});
  if(initial)saved.textContent='Local draft restored';else if(!failed)saved.textContent='Local draft · edits autosave';
}
function openLogoStudio(){
  HOME.open=true;body.classList.add('inhome');body.dataset.studio='logo3d';by('home').hidden=true;hub.style.display='none';stopPlay();paused=true;
  document.title='Logo 3D — GALVURE Lab';
  const host=node('main','color-studio-host');host.setAttribute('aria-label','Logo 3D studio');
  const top=node('div','color-studio-header');top.append(btn('← Lab',()=>{location.href=url(null)},'suite-btn'),node('h1','','Logo 3D'));
  const frame=node('iframe','color-studio-frame');frame.title='Logo 3D studio';frame.src='logo-3d/logo-3d.html';frame.allow='clipboard-read; clipboard-write; fullscreen';
  host.append(top,frame);body.append(host);
}
function openColorStudio(){
  HOME.open=true;body.classList.add('inhome');body.dataset.studio='color';by('home').hidden=true;hub.style.display='none';stopPlay();paused=true;
  document.title='Color Lab — GALVURE Lab';
  const host=node('main','color-studio-host');host.setAttribute('aria-label','Color Lab studio');
  const top=node('div','color-studio-header');top.append(btn('← Lab',()=>{location.href=url(null)},'suite-btn'),node('h1','','Color Lab'));
  const frame=node('iframe','color-studio-frame');frame.title='Color Lab studio';frame.src='src/color-lab-studio.html';frame.allow='clipboard-read; clipboard-write';
  host.append(top,frame);body.append(host);
}
async function boot(){
  /* Keep the original runtime's initialization, but replace its home and mode switch. */
  if(colorRoute){openColorStudio();return}
  if(logoRoute){openLogoStudio();return}
  if(bentoRoute){await openBentoStudio();return}
  if(!active){HOME.open=true;body.classList.add('inhome');by('home').hidden=true;stopPlay();paused=true;await renderHub();loadScript('lib/templates.js').then(()=>{if(HOME.open&&hubView==='templates')renderHub()}).catch(()=>{});return}
  HOME.open=false;body.classList.remove('inhome');by('home').hidden=true;wsSet(mode(),true);
  const project=params.get('project'),asset=params.get('asset'),imp=params.get('import');
  if(project){
    const r=await IDB.get('projects',project);if(!r)throw Error('Saved project not found in this browser.');
    if(r.parentId)parentProject=await IDB.get('projects',r.parentId);
    await openDraft(project);
  }
  else if(params.has('parent')){
    const parent=await IDB.get('projects',params.get('parent'));
    if(!parent||parent.parentId)throw Error('Parent project not found in this browser.');
    parentProject=parent;
    const existing=await IDB.get('projects',parent.id+'--'+active);
    if(existing)await openDraft(existing.id);else await newProject();
  }
  else if(asset){const r=await IDB.get('templates',asset);if(!r?.suiteAsset)throw Error('Shared asset not found.');await startProject(clone(r.data),r.name);await autosave(true)}
  else if(imp){const r=await IDB.get('templates',imp);if(!r?.suiteImport)throw Error('Import file not found.');await newProject();await lyAddFile(new File([r.bytes],r.name,{type:r.mime}));await autosave(true);await IDB.del('templates',imp)}
  else await newProject();
  const loadedFonts=await Promise.allSettled((await fontRecords()).map(registerFont));
  if(loadedFonts.some(result=>result.status==='rejected'))say('Some project fonts could not be loaded.',1);
  if(loadedFonts.length)refresh();
  const lastView=store.get('suite.view.'+PRJ.id,null);
  if(active==='type'&&['compose','lettering','animate'].includes(lastView?.typeMode))typeMode=lastView.typeMode;
  setupEditor();applyStudio(active,true);restoreDocumentView();
  if(active==='type'&&typeMode==='animate')by('ptabs').querySelector('[data-p=anim]').click();
  window.addEventListener('pagehide',()=>{rememberDocumentView();rememberPanels()});
  window.dispatchEvent(new Event('galvure-editor-mounted'));
  try{history.replaceState(null,'',url(active,PRJ.id))}catch(e){}

}
window.addEventListener('galvure-suite-ready',()=>{suiteReady=true;boot().catch(e=>{body.dataset.suiteError='true';modal('Studio could not open',e.message||String(e)).append(btn('Return to studios',()=>{location.href=url(null)}),btn('Retry',()=>location.reload()))})},{once:true});
/* Display the hub before engine initialization completes. No old Files screen flash. */
if(!active){HOME.open=true;body.classList.add('inhome');by('home').hidden=true;paused=true;if(bentoRoute||colorRoute||logoRoute)hub.style.display='none';else renderHub().catch(e=>message(e))}
})();
