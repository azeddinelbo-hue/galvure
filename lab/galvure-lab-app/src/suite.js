/* GALVURE Lab suite: separate URL-routed studios, one compatible engine bundle.
   Loaded after the original shell; never changes standalone tools. */
(function(){
'use strict';
if(typeof TOOL==='undefined'||TOOL.id!=='galvure-lab-app')return;
const STUDIO={
 design:{name:'Design Studio',mode:'static',desc:'Create static visuals, effects and brand assets.',library:'Effects & graphics'},
 motion:{name:'Motion Studio',mode:'motion',desc:'Animate artwork, type and visual systems.',library:'Effects & reveals'},
 '3d':{name:'3D Studio',mode:'3d',desc:'Build dimensional objects, materials and mockups.',library:'Objects & materials'},
 type:{name:'Typography Studio',mode:'static',desc:'Compose and manipulate typographic assets.',library:'Type & effects'}
};
const params=new URLSearchParams(location.search),route=params.get('studio'),active=Object.hasOwn(STUDIO,route)?route:null;
const body=document.body;body.dataset.suite='1';body.dataset.studio=active||'home';
const by=id=>document.getElementById(id);
const node=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!==undefined)n.textContent=txt;return n};
const btn=(txt,fn,cl='suite-btn')=>{const b=node('button',cl,txt);b.type='button';b.onclick=fn;return b};
const url=(studio,id,extra)=>{const u=new URL(location.href);u.search='';u.hash='';if(studio)u.searchParams.set('studio',studio);if(id)u.searchParams.set('project',id);if(extra)Object.entries(extra).forEach(([k,v])=>u.searchParams.set(k,v));return u.href};
const mode=active?STUDIO[active].mode:'static';
const typeOf=r=>{if(r.studio&&STUDIO[r.studio])return r.studio;const ls=r.data?.layers?.list||[];if(ls.some(x=>['foil','lc','ci','ms'].includes(x.s?.fx)&&x.s?.ltype==='effect'))return '3d';if(ls.some(x=>x.kf?.length)||r.data?.tl?.kf?.length)return 'motion';if(ls.some(x=>x.s?.elk==='text')&&ls.every(x=>x.s?.elk==='text'||x.s?.ltype==='effect'))return 'type';return 'design'};
const fmt=r=>r.updated?new Date(r.updated).toLocaleDateString(undefined,{month:'short',day:'numeric'}):'Template';
const savedProjects=async()=>{const rows=await IDB.all('projects');return rows.sort((a,b)=>(b.updated||0)-(a.updated||0))};
const assetRows=async()=> (await IDB.all('templates')).filter(r=>r.suiteAsset===true).sort((a,b)=>(b.updated||0)-(a.updated||0));
const write=IDB.put.bind(IDB);IDB.put=async function(storeName,record){if(storeName==='projects'&&active&&record.id===PRJ.id&&!record.studio)record={...record,studio:active};return write(storeName,record)};
/* Never add an object just by entering a studio. */
TOOL.onWorkspace=()=>{};
const oldSet=wsSet;
wsSet=function(id,quiet){oldSet(mode,true);if(active!=='motion'){stopPlay();TL.auto=false;paused=true}if(!quiet&&active)say(STUDIO[active].name)};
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
async function go(studio,id,extra){await saveCurrent();location.href=url(studio,id,extra)}
async function enter(studio){const p=(await savedProjects()).find(r=>typeOf(r)===studio);await go(studio,p?.id,{ ...(p?{}:{new:'1'}) })}
const paths={
 design:'<defs><linearGradient id="d" x2="1" y2="1"><stop stop-color="#fafafa"/><stop offset=".55" stop-color="#777"/><stop offset="1" stop-color="#171719"/></linearGradient><linearGradient id="r"><stop stop-color="#680300"/><stop offset=".7" stop-color="#fd3d32"/><stop offset="1" stop-color="#a10700"/></linearGradient></defs><rect width="320" height="190" fill="#17171a"/><ellipse cx="27" cy="17" rx="176" ry="171" fill="url(#d)"/><path d="M38 190Q146 61 320 42V112Q159 119 38 190" fill="url(#r)"/><path d="M38 190Q146 61 320 42" fill="none" stroke="#ff9b94" opacity=".5"/>',
 motion:'<defs><linearGradient id="m"><stop stop-color="#201b1e"/><stop offset="1" stop-color="#c71d16"/></linearGradient></defs><rect width="320" height="190" fill="#151518"/>'+Array.from({length:10},(_,i)=>'<rect x="'+(27+i*19)+'" y="'+(46-i*2)+'" width="84" height="115" rx="7" fill="url(#m)" fill-opacity="'+(.1+i*.055)+'" stroke="#ed7068" stroke-opacity="'+(.12+i*.07)+'"/>').join(''),
 '3d':'<defs><linearGradient id="metal" x2=".7" y2="1"><stop stop-color="#161619"/><stop offset=".2" stop-color="#f9fafb"/><stop offset=".39" stop-color="#69696d"/><stop offset=".58" stop-color="#17171b"/><stop offset=".77" stop-color="#e0e0e3"/><stop offset="1" stop-color="#3d0c0a"/></linearGradient></defs><rect width="320" height="190" fill="#151518"/><path d="M21 147C3 102 58 47 100 67C150 89 139 10 190 22C233 32 206 104 264 70C322 35 343 126 293 158C245 190 207 144 158 157C105 171 61 198 21 147Z" fill="url(#metal)" stroke="#a9a9ac" stroke-width=".7"/><path d="M45 145C112 103 102 79 145 79S213 153 292 101" fill="none" stroke="#ed7068" stroke-width="3" opacity=".8"/>',
 type:'<defs><linearGradient id="t" x2=".3" y2="1"><stop stop-color="#f9f9f9"/><stop offset=".55" stop-color="#9b9b9d"/><stop offset="1" stop-color="#da342a"/></linearGradient></defs><rect width="320" height="190" fill="#161618"/>'+Array.from({length:8},(_,i)=>'<text x="'+(55+i*6)+'" y="'+(154+i*2)+'" font-family="Arial, sans-serif" font-weight="900" font-size="173" fill="none" stroke="#ba3029" stroke-opacity=".45">A</text>').join('')+'<text x="55" y="154" font-family="Arial, sans-serif" font-weight="900" font-size="173" fill="url(#t)">A</text>'
};
function art(k){const a=node('div','suite-art');a.setAttribute('aria-hidden','true');a.innerHTML='<svg viewBox="0 0 320 190" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'+paths[k]+'</svg>';return a}
function projectCard(r,action,caption){const b=btn('',safe(action),'suite-project');if(r.thumb||r.preview){const im=node('img');im.alt='';im.src=r.thumb||r.preview;b.append(im)}else b.append(node('div','suite-empty-thumb'));b.append(node('strong','',r.name||'Untitled'),node('small','',caption||STUDIO[typeOf(r)].name+' · '+fmt(r)));return b}
function setView(v){hubView=v;query='';renderHub()}
const viewNames={studios:'Studios',projects:'Projects',assets:'Assets',templates:'Templates'};
const themeButton=btn('Toggle theme',()=>by('theme').click());themeButton.setAttribute('aria-label','Toggle light or dark theme');
const navBtns={};Object.entries(viewNames).forEach(([k,v])=>{const b=btn(v,()=>setView(k),'');navBtns[k]=b;nav.append(b)});nav.append(themeButton,node('small','','Local creative workspace'));
async function renderHub(){const e=++hubEpoch;Object.entries(navBtns).forEach(([k,b])=>b.setAttribute('aria-current',k===hubView?'true':'false'));
 const rows=await savedProjects(),assets=await assetRows();
 HOME.user=(await IDB.all('templates')).filter(r=>!r.suiteAsset&&!r.suiteImport).map(r=>({...r,category:r.category||'My templates'}));if(e!==hubEpoch)return;
 const q=query.toLowerCase(),match=r=>!q||String(r.name||'').toLowerCase().includes(q);
 const wasFocused=document.activeElement?.id==='suite-search';const caret=wasFocused?document.activeElement.selectionStart:0;
 main.replaceChildren();const top=node('div','suite-top'),search=node('input');search.id='suite-search';search.type='search';search.placeholder='Search projects, assets, templates…';search.setAttribute('aria-label','Search');search.value=query;search.oninput=()=>{query=search.value;renderHub()};top.append(node('span','suite-eyebrow','CREATIVE WORKSPACE'),search);main.append(top);
 if(hubView==='studios'){
   main.append(node('p','suite-eyebrow','Welcome to'));const title=node('h1');title.append('GALVURE ',node('span','','LAB'));main.append(title,node('p','','A creative suite for brand visuals, motion, 3D and typography.'));
   const cards=node('div','suite-cards');for(const [k,v] of Object.entries(STUDIO)){const b=btn('',safe(()=>enter(k)),'suite-card');b.setAttribute('aria-label','Open '+v.name);const cp=node('div','suite-card-copy');cp.append(node('strong','',v.name),node('span','desc',v.desc),node('span','open','Open studio →'));b.append(art(k),cp);cards.append(b)}main.append(cards);
   const lower=node('div','suite-lower'),recent=node('section','suite-section');recent.append(node('h2','','Recent projects'));const grid=node('div','suite-grid');rows.filter(match).slice(0,4).forEach(r=>grid.append(projectCard(r,()=>go(typeOf(r),r.id))));if(!grid.children.length)recent.append(node('p','suite-note','No saved projects yet. Open a studio to begin.'));else recent.append(grid);lower.append(recent);
   const quick=node('section','suite-section suite-actions');quick.append(node('h2','','Quick actions'),btn('+ New project',()=>chooseStudio('new')),btn('Import project',()=>by('suite-file').click()),btn('Shared assets',()=>setView('assets')),btn('Browse templates',()=>setView('templates')));lower.append(quick);main.append(lower)
 }else{
   main.append(node('h1','',viewNames[hubView]));const grid=node('div','suite-grid');
   if(hubView==='projects'){main.append(btn('+ New project',()=>chooseStudio('new'),'suite-btn suite-primary'));rows.filter(match).forEach(r=>grid.append(projectCard(r,()=>go(typeOf(r),r.id))))}
   if(hubView==='assets'){main.append(node('p','','Reusable layer bundles saved from any studio. Open a copy in the studio you choose.'));assets.filter(match).forEach(r=>grid.append(projectCard(r,()=>chooseStudio('asset',r.id),'Shared asset · '+fmt(r))))}
   if(hubView==='templates'){main.append(node('p','','Existing GALVURE starter projects.'));tplAll().filter(r=>!r.suiteAsset&&match(r)).forEach((r)=>grid.append(projectCard(r,()=>openTemplate(r),r.category||'Template')))}
   const sec=node('section','suite-section');if(grid.children.length)sec.append(grid);else sec.append(node('p','suite-note','Nothing to show yet.'));main.append(sec)
 }
 if(wasFocused){search.focus();try{search.setSelectionRange(caret,caret)}catch(_){}}
}
function chooseStudio(action,id){const d=modal(action==='asset'?'Open asset in…':'Create project','Choose a separate studio.');for(const [k,v] of Object.entries(STUDIO))d.append(btn(v.name,safe(async()=>{close();await go(k,null,action==='asset'?{asset:id}:{new:'1'})})));d.append(node('p','suite-note','Your existing projects remain unchanged.'),btn('Cancel',close))}
async function openTemplate(t){const k=typeOf(t);const id=newId();await write('projects',{id,name:t.name,studio:k,data:clone(t.data),thumb:t.thumb||t.preview,updated:Date.now()});await go(k,id)}
const input=node('input');input.id='suite-file';input.type='file';input.accept='.glv,.galvure,.json,.psd,image/*';input.hidden=true;body.append(input);
input.onchange=safe(async()=>{const f=input.files[0];input.value='';if(!f)return;if(/\.(glv|galvure|json)$/i.test(f.name)){const data=JSON.parse(await f.text());if(data._tool&&data._tool!==TOOL.id)throw Error('This project belongs to a different tool.');const id=newId(),k=typeOf({data});await write('projects',{id,name:f.name.replace(/\.[^.]+$/,''),studio:k,data,updated:Date.now()});await go(k,id)}else{const id=newId(),b=await f.arrayBuffer();await write('templates',{id,suiteImport:true,category:'Pending import',name:f.name,bytes:b,mime:f.type});await go('design',null,{import:id})}});
/* Hub remains separate from the working editor, and never shares its navigation tabs. */
homeRender=async function(){if(!active)await renderHub()};
homeOpen=async function(){if(!suiteReady)return;if(!active){HOME.open=true;body.classList.add('inhome');by('home').hidden=true;await renderHub();return}await saveCurrent();location.href=url(null)};
const suiteHead=node('div','suite-head');
if(active){by('toolname').textContent=STUDIO[active].name;document.title=STUDIO[active].name+' — GALVURE Lab';by('back').title='Back to GALVURE Lab';by('back').setAttribute('aria-label','Back to GALVURE Lab');by('back').onclick=safe(()=>go(null));suiteHead.append(btn('Studios',()=>{const d=modal('Open another studio','Resume its latest project, or start a new one.');for(const [k,v] of Object.entries(STUDIO))if(k!==active)d.append(btn(v.name,safe(()=>enter(k))));d.append(btn('Cancel',close))}),btn('Send to…',()=>transferDialog()));by('histgrp').after(suiteHead);
 by('libtitle').textContent=STUDIO[active].library;
 const libtools=node('div','suite-library-head');
 if(active==='type'){libtools.append(btn('+ Add text',()=>lyAddEl('text',null,'Text')));const presets=node('div','suite-type-presets');for(const [label,style] of [['Outline','outline'],['Stretch','plain'],['Gradient','gradient'],['Wave','wave'],['Repeat','repeat'],['Extrude','extrude']])presets.append(btn(label,()=>{if(LY.proj||S.elk!=='text')lyAddEl('text',null,'Text');S.elstyle=style;if(label==='Stretch'){S.elwide=1.65;S.eltall=.85}changed('elstyle');histCommit('Typography: '+label)}));libtools.append(presets,node('span','suite-note','Select a text layer to edit type, spacing and expressive styles.'))}
 if(active==='3d')libtools.append(node('span','suite-note','Select an object or material below to add it.'));
 if(active==='motion')libtools.append(btn('Animation presets',()=>{by('ptabs').querySelector('[data-p=anim]').click();by('animpage').scrollIntoView({block:'nearest'})}));
 libtools.append(btn('Shared assets',()=>assetsDialog()));by('libtitle').after(libtools);
 by('reset').title='Reset selected settings';by('reset').setAttribute('aria-label','Reset selected settings');
 by('projpanel').querySelectorAll('.sec').forEach(x=>{if(x.querySelector('h3')?.textContent==='Length')x.classList.add('suite-time');const p=x.querySelector('p.note');if(p)p.textContent='Select a layer to edit it. Use Export to save your artwork.'});
 const h=by('tlpanel');if(active!=='motion')h.setAttribute('aria-label',active==='3d'?'Scene layers':active==='type'?'Typography layers':'Layers');
}
function assertTransferable(data){if((data.layers?.list||[]).some(x=>x.s?.ltype==='element'&&x.s?.elk==='media'&&!x.m))throw Error('A video, camera or other media layer cannot be restored as editable data. Export it as a file and import it in the destination studio.')}
function selectedBundle(data){const layers=data.layers;if(!layers?.list?.length)throw Error('There are no layers to transfer.');if(LY.proj)throw Error('Select a layer first.');const i=layers.sel,selected=layers.list[i];if(!selected)throw Error('Select a layer first.');const list=selected.s?.ltype==='effect'?layers.list.slice(0,i+1):[selected];return {...data,layers:{sel:list.length-1,list}}}
async function captureBundle(scope){if(busy||rec)throw Error('Finish or cancel the current export first.');histCommit();const pack=clone(projPack()),data=scope==='layer'?selectedBundle(pack):pack;assertTransferable(data);return data}
function transferDialog(){const d=modal('Send to studio','Create an editable copy. The original project stays in this studio. Selected effects include the layers below them.');const s=node('select');s.id='suite-target';for(const [k,v] of Object.entries(STUDIO))if(k!==active){const o=node('option','',v.name);o.value=k;s.append(o)}const lib=node('option','','Shared asset library');lib.value='library';s.append(lib);const label=node('label','','Destination');label.htmlFor=s.id;d.append(label,s);
 const scope=node('select');scope.id='suite-scope';[['project','Entire project'],['layer','Selected layer / dependent stack']].forEach(([v,l])=>{const o=node('option','',l);o.value=v;scope.append(o)});const sl=node('label','','Transfer');sl.htmlFor=scope.id;d.append(sl,scope);
 const foot=node('footer');const send=btn('Send copy',safe(async()=>{send.disabled=true;try{await saveCurrent();const data=await captureBundle(scope.value),name=scope.value==='layer'?LY.list[LY.sel].name:PRJ.name,id=newId(),thumb=thumbNow();
 if(s.value==='library'){await write('templates',{id,name,category:'Shared assets',suiteAsset:true,studio:active,data,thumb,updated:Date.now()});close();say('Saved to shared assets.')}
 else{await write('projects',{id,name:name+' — '+STUDIO[s.value].name,studio:s.value,data,thumb,updated:Date.now()});close();location.href=url(s.value,id)}
 }finally{send.disabled=false}}),'suite-btn suite-primary');foot.append(btn('Cancel',close),send);d.append(foot)}
async function assetsDialog(){const d=modal('Shared assets','Import a reusable layer bundle into this project.');const rows=await assetRows(),g=node('div','suite-grid');for(const r of rows)g.append(projectCard(r,async()=>{assertTransferable(r.data);const now=clone(projPack()),incoming=clone(r.data.layers?.list||[]);if(!incoming.length)throw Error('This asset contains no transferable layers.');const old=now.layers.list;await lyUnpack({sel:old.length+incoming.length-1,list:old.concat(incoming)});histCommit('Import shared asset');close();say('Added '+r.name+'.')},'Layer bundle · '+fmt(r)));if(!g.children.length)d.append(node('p','suite-note','Use Send to… → Shared asset library to save your first asset.'));else d.append(g);d.append(btn('Close',close))}
function blankLayer(kind){return {name:kind==='text'?'Text':'Background',auto:false,vis:kind==='text',op:1,bl:'source-over',a:0,b:null,s:elState(kind,kind==='text'?{eltext:'TYPE'}:{elshape:'rect'}),kf:[],m:null}}
async function newProject(){await startProject(null,'Untitled '+STUDIO[active].name.replace(' Studio',''));if(active==='type'||active==='3d'){await lyUnpack({sel:0,list:[blankLayer(active==='type'?'text':'shape')]});histReset()}await autosave(true)}
async function boot(){
  /* Keep the original runtime's initialization, but replace its home and mode switch. */
  if(!active){HOME.open=true;body.classList.add('inhome');by('home').hidden=true;stopPlay();paused=true;await renderHub();loadScript('lib/templates.js').then(()=>{if(HOME.open&&hubView==='templates')renderHub()}).catch(()=>{});return}
  HOME.open=false;body.classList.remove('inhome');by('home').hidden=true;wsSet(mode,true);
  const project=params.get('project'),asset=params.get('asset'),imp=params.get('import');
  if(project){const r=await IDB.get('projects',project);if(!r)throw Error('Saved project not found in this browser.');await openDraft(project)}
  else if(asset){const r=await IDB.get('templates',asset);if(!r?.suiteAsset)throw Error('Shared asset not found.');await startProject(clone(r.data),r.name);await autosave(true)}
  else if(imp){const r=await IDB.get('templates',imp);if(!r?.suiteImport)throw Error('Import file not found.');await newProject();await lyAddFile(new File([r.bytes],r.name,{type:r.mime}));await autosave(true);await IDB.del('templates',imp)}
  else await newProject();
  body.dataset.studio=active;by('toolname').textContent=STUDIO[active].name;by('libtitle').textContent=STUDIO[active].library;wsSet(mode,true);
  if(active==='motion'){paused=false;by('ptabs').querySelector('[data-p=anim]').click()}
  else{paused=true;TL.auto=false;stopPlay()}
  if(active==='3d'){const h=by('layers').querySelector('.lyhd em');if(h)h.textContent='Scene'}
  document.title=STUDIO[active].name+' — GALVURE Lab';requestAnimationFrame(fitView);
}
window.addEventListener('galvure-suite-ready',()=>{suiteReady=true;boot().catch(e=>{body.dataset.suiteError='true';modal('Studio could not open',e.message||String(e)).append(btn('Return to studios',()=>{location.href=url(null)}),btn('Retry',()=>location.reload()))})},{once:true});
/* Display the hub before engine initialization completes. No old Files screen flash. */
if(!active){HOME.open=true;body.classList.add('inhome');by('home').hidden=true;paused=true;renderHub().catch(e=>message(e))}
})();
