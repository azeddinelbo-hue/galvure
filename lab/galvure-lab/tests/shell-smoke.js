const {chromium}=require('playwright');
(async()=>{
const file=process.argv[2],out=process.argv[3];require('fs').mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1360,height:840},acceptDownloads:true});
const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
await p.goto('file://'+file);await p.waitForTimeout(1500);
const R={};
const tabs=await p.$$eval('#tabs button',a=>a.map(x=>x.textContent));R.tabs=tabs;
await p.screenshot({path:out+'/s-design.png'});
for(let i=1;i<tabs.length;i++){await p.click(`#tabs button:nth-child(${i+1})`);await p.waitForTimeout(400);await p.screenshot({path:out+`/s-${tabs[i]}.png`})}
await p.click('#tabs button:nth-child(1)');
const tiles=await p.$$('.page.on .tile');R.tiles=tiles.length;if(tiles.length>1)await tiles[1].click();
const before=await p.evaluate(()=>JSON.stringify(window.__lab.S));
await p.mouse.move(500,400);await p.mouse.down();await p.mouse.move(560,430,{steps:5});await p.mouse.up();
R.stateChanged=before!==await p.evaluate(()=>JSON.stringify(window.__lab.S));
await p.click('#mine .tile:last-child');await p.waitForTimeout(200);R.presets=await p.evaluate(()=>window.__lab.MINE().length);
await p.click('#tabs button:last-child');await p.waitForTimeout(300);await p.screenshot({path:out+'/s-export.png'});
async function exp(fmt,bg,ratio,size){
  await p.click(`#fmts [data-id=${fmt}]`);
  if(bg!==undefined)await p.click(`#bgopt [data-v="${bg}"]`);
  if(ratio)await p.click(`#ratios [data-v="${ratio}"]`);
  if(size)await p.click(`#sizes [data-v="${size}"]`);
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.click('#savebtn')]);
  const path=out+'/'+d.suggestedFilename();await d.saveAs(path);return path}
R.files=[];
R.files.push(await exp('png',1,'1:1',720));
R.files.push(await exp('png',0,'16:9',1080));
R.files.push(await exp('jpg',1,'4:5',1080));
R.files.push(await exp('webp',0,'1:1',720));
await p.click('#fmts [data-id=gif]');
await p.click('#tlmore');await p.waitForTimeout(400);const m=await p.$('#tlmot .chip');if(m){await m.click();await p.waitForTimeout(300)}
R.kf=await p.evaluate(()=>window.__lab.TL.kf.length);
await p.screenshot({path:out+'/s-timeline.png'});
R.files.push(await exp('gif',0,'1:1',720));
R.files.push(await exp('zip',0,'1:1',720));
R.files.push(await exp('webm',1,'16:9',720));
await p.click('#tlclear');R.files.push(await exp('gif',1,'1:1',720));
R.errs=errs;console.log(JSON.stringify(R,null,1));await b.close()})();
