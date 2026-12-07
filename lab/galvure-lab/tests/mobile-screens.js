const {chromium}=require('playwright');
const fs=require('fs');
(async()=>{
const tool=process.argv[2],out=process.argv[3],theme=process.argv[4]||'dark';
fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+tool);await p.waitForTimeout(2500);
if(theme==='light')await p.click('#theme');
console.log(JSON.stringify(await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,bodyH:document.body.scrollHeight,tabs:[...document.querySelectorAll('#tabs button')].map(b=>b.textContent)}))));
await p.screenshot({path:out+'/0-top.png'});
const n=(await p.$$('#tabs button')).length;
for(let i=0;i<n;i++){
  await p.locator('#tabs button').nth(i).tap();await p.waitForTimeout(300);
  await p.screenshot({path:out+'/t'+(i+1)+'.png'});
  await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(200);
  await p.screenshot({path:out+'/t'+(i+1)+'-bottom.png'});
  await p.evaluate(()=>window.scrollTo(0,0));
}
await p.locator('#tlmore').tap().catch(e=>console.log('tlmore fail'));await p.waitForTimeout(400);
await p.screenshot({path:out+'/drawer.png'});
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(e).display!=='none').slice(0,8).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)))));
console.log(JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,input,select,summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.width<40||r.height<40)}).slice(0,16).map(e=>(e.id||e.className||e.tagName)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)))));
console.log(errs);
await b.close();
})();
