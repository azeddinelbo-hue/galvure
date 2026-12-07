const {chromium}=require('playwright');
(async()=>{const out='/home/user/t/h4';require('fs').mkdirSync(out,{recursive:true});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1360,height:900},acceptDownloads:true});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///mnt/project-files/tools/halftone-lab/halftone-lab.html');await p.waitForTimeout(1500);
const tab=i=>p.click(`#tabs button:nth-child(${i})`);const R={};
async function exp(fmt,bg,ratio,size,name){await p.click(`#fmts [data-id=${fmt}]`);await p.click(`#bgopt [data-v="${bg}"]`);await p.click(`#ratios [data-v="${ratio}"]`);await p.click(`#sizes [data-v="${size}"]`);
 const t=Date.now();const [d]=await Promise.all([p.waitForEvent('download',{timeout:120000}),p.click('#savebtn')]);const f=out+'/'+name+'-'+d.suggestedFilename();await d.saveAs(f);return [f,Date.now()-t]}
// A: card sample + mask outside card, PNG transparent 4000
await tab(1);await p.click('.page.on .tile[data-id=card]');await tab(3);await p.click('.page.on .tile[data-id=card-out]');await p.click('.page.on .chip[data-v=clear]');
await tab(5);R.a=await exp('png',0,'1:1',4000,'A-card-out-transparent');
// B: video mp4 -> gif export (seek), then webm record
await tab(1);await p.setInputFiles('.page.on input[type=file]','/home/user/t/media/test.mp4');await p.waitForTimeout(1200);
await tab(3);await p.click('.page.on .tile[data-id=none]');await p.click('.page.on .chip[data-v=picture]');
await tab(5);R.b1=await exp('gif',1,'16:9',720,'B-video-gif');R.b2=await exp('webm',1,'16:9',720,'B-video-webm');R.b3=await exp('mp4',1,'16:9',720,'B-video-mp4');
// C: zoom-in template + curve edit
await p.click('#fmts [data-id=gif]');
await p.click('#tlmore');await p.waitForTimeout(400);const tpl=await p.$$eval('#tlmot .chip',a=>a.map(x=>x.textContent));R.templates=tpl;
const zi=await p.$('#tlmot .chip');await zi.click();await p.waitForTimeout(300);
R.kf=await p.evaluate(()=>JSON.stringify(window.__lab.TL.kf.map(k=>[k.t,Array.isArray(k.ease)?k.ease:k.ease,+k.pose.zoom.toFixed(2)])));
// drag a curve handle
console.log(JSON.stringify(R,null,1));console.log(await p.evaluate(()=>[document.querySelector('#curvesvg').innerHTML.slice(0,300),document.querySelector('#tlpanel').dataset.open,TL.sel,JSON.stringify(TL.kf[0].ease)].join('|')));await p.evaluate(()=>document.querySelector('#curvesvg').scrollIntoView());const h=await p.$('#curvesvg [data-h="0"]');const bb=await h.boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+bb.width/2+30,bb.y+bb.height/2-30,{steps:5});await p.mouse.up();
R.curveAfter=await p.evaluate(()=>JSON.stringify(window.__lab.TL.kf[0].ease));
await p.evaluate(()=>document.querySelector('#curvesvg').scrollIntoView());await p.screenshot({path:out+'/curve.png'});
console.log(JSON.stringify(R,null,1),errs);await b.close()})();
