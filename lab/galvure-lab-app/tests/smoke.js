/* Load the app in the editor, check every engine, tab, workspace, library and errors. node smoke.js <app.html> <outdir> */
const {launch,url}=require('./pw');const fs=require('fs');
(async()=>{const out=process.argv[3];fs.mkdirSync(out,{recursive:true});
const b=await launch(),p=await b.newPage({viewport:{width:1360,height:840}});const errs=[];
p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
await p.goto(url(process.argv[2])+'#edit');await p.waitForTimeout(3000);
const R={};const tap=async(sel,w=600)=>{await p.evaluate(q=>{const e=document.querySelector(q);if(!e)throw new Error('missing '+q);e.click()},sel);await p.waitForTimeout(w)};
R.ws=await p.$$eval('#wsw button',a=>a.map(x=>x.dataset.ws+':'+x.getAttribute('aria-checked')));
const visTabs=()=>p.$$eval('#tabs button',a=>a.filter(x=>!x.hidden).map(x=>x.textContent));
const cats=()=>p.$$eval('#libbody section',a=>a.filter(x=>!x.hidden).map(x=>x.querySelector('h4').textContent));
R.tabsVisible=await visTabs();R.libCats=await cats();
await p.screenshot({path:out+'/1-start.png'});
R.start=await p.evaluate(()=>({layers:__lab.states().map(s=>s.ltype+':'+(s.fx||'')),sel:__lab.LY.sel,lib:document.body.dataset.lib}));
const pick=async id=>{await p.evaluate(()=>{const i=__lab.states().findIndex(s=>s.ltype==='effect');if(i>=0&&i!==__lab.LY.sel)__lab.lySelect(i)});await p.waitForTimeout(300);await tap(`#libbody .tile[data-id="${id}"]`,1800)};
const px=()=>p.evaluate(()=>{const c=document.getElementById('view'),x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data;let s=0,n=0;for(let i=0;i<d.length;i+=4*97){s+=d[i]+d[i+1]+d[i+2];n++}return Math.round(s/n)});
R.engines={};
for(const [id,name] of [['classic','halftone'],['gg-p1','gradient'],['bp-blueprint','lineart']]){await pick(id);
  const fx=await p.evaluate(()=>__lab.S.fx);const tabs=await visTabs();await p.screenshot({path:out+'/2-'+name+'.png'});
  R.engines[name]={fx,tabs,mean:await px()};
  for(const t of tabs){await p.evaluate(t=>[...document.querySelectorAll('#tabs button')].find(b=>!b.hidden&&b.textContent===t).click(),t);await p.waitForTimeout(900);await p.screenshot({path:out+`/3-${name}-${t}.png`})}}
R.sliders={};
for(const [id,key,val] of [['gg-p1','gg.soft',0.02],['bp-blueprint','bp.weight',7]]){await pick(id);const a=await px();
  await p.evaluate(([k,v])=>{const [e,kk]=k.split('.');__lab.S[e][kk]=v},[key,val]);await p.waitForTimeout(2500);R.sliders[key]=[a,await px()]}
await tap('#wsw [data-ws=static]',1200);
R.static={tl:await p.$eval('#tlpanel .tlhead',e=>getComputedStyle(e).display),auto:await p.evaluate(()=>__lab.TL.auto)};
await tap('#exp',800);R.static.menu=await p.$$eval('#exmenu .exi',a=>a.map(s=>s.textContent));
await p.screenshot({path:out+'/4-static-menu.png'});await p.evaluate(()=>{document.getElementById('exmenu').hidden=true});await p.waitForTimeout(800);
await p.screenshot({path:out+'/4-static.png'});
await tap('#wsw [data-ws="3d"]',6000);
R.d3={fx:await p.evaluate(()=>__lab.S.fx),layers:await p.evaluate(()=>__lab.states().map(s=>s.ltype+':'+(s.fx||''))),tabs:await visTabs(),libCats:await cats(),mean:await px()};
await p.screenshot({path:out+'/5-3d.png'});
for(const t of R.d3.tabs){await p.evaluate(t=>[...document.querySelectorAll('#tabs button')].find(b=>!b.hidden&&b.textContent===t).click(),t);await p.waitForTimeout(1200);await p.screenshot({path:out+`/6-3d-${t}.png`})}
await tap('#wsw [data-ws=motion]',2500);await p.screenshot({path:out+'/7-motion.png'});
R.motion={tl:await p.$eval('#tlpanel .tlhead',e=>getComputedStyle(e).display),auto:await p.evaluate(()=>__lab.TL.auto),libCats:await cats()};
R.errs=errs;console.log(JSON.stringify(R,null,1));await b.close()})().catch(e=>{console.error('FAILED',e);process.exit(1)});
