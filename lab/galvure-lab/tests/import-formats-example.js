const {chromium}=require('playwright');
(async()=>{const out='/home/user/t/fmt';require('fs').mkdirSync(out,{recursive:true});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1360,height:900}});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file:///mnt/project-files/tools/halftone-lab/halftone-lab.html');await p.waitForTimeout(1300);
const files=['t.png','t.jpg','t.webp','t.avif','t.bmp','t.ico','t.svg','nosize.svg','t.tif','t_lzw.tif','t_deflate.tif','multi.tif','vec.pdf','logo.ai','test.gif','test.mp4','test.webm','fake.eps','fake.psd','junk.png'];
const R={};
for(const f of files){await p.evaluate(()=>{document.querySelector('#tabs button').click()});
 await p.setInputFiles('.page.on input[type=file]','/home/user/t/media/'+f);await p.waitForTimeout(f.endsWith('.pdf')||f.endsWith('.ai')?2500:900);
 R[f]=await p.evaluate(()=>{const s=document.getElementById('status');return (s.className?'ERR ':'ok ')+s.textContent.slice(0,150)+' | media '+(typeof MED!=='undefined'&&MED?MED.kind+' '+MED.w+'x'+MED.h:'-')});
 if(['t.svg','vec.pdf','multi.tif','t.avif'].includes(f))await p.screenshot({path:out+'/'+f+'.png',clip:{x:0,y:56,width:960,height:844}})}
// page chooser for multi page pdf
await p.setInputFiles('.page.on input[type=file]','/home/user/t/media/multi.pdf');await p.waitForTimeout(2500);
const pin=await p.$('.page.on input[type=number][aria-label=Page]');R.pageUI=await pin.isVisible();await pin.fill('2');await pin.dispatchEvent('change');await p.waitForTimeout(1500);
R.page2=await p.evaluate(()=>document.getElementById('status').textContent);
console.log(JSON.stringify(R,null,1),errs);await b.close()})();
