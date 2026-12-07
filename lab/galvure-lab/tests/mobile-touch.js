const {chromium}=require('playwright');
(async()=>{
const tool=process.argv[2];
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+tool);await p.waitForTimeout(2500);
const R={};
const cdp=await c.newCDPSession(p);
async function swipe(x1,y1,x2,y2,steps=8){
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});
  for(let i=1;i<=steps;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x1+(x2-x1)*i/steps,y:y1+(y2-y1)*i/steps}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
}
const snap=()=>p.evaluate(()=>JSON.stringify(__lab.S));
// 1. drag the preview with a finger changes state, page does not scroll
const s0=await snap();await swipe(200,150,260,190);await p.waitForTimeout(300);R.stageDragChangesState=s0!==await snap();R.scrollY=await p.evaluate(()=>scrollY);
// 2. scroll the settings with a finger
const t0=await p.evaluate(()=>document.getElementById('pages').scrollTop);await swipe(200,700,200,520);await p.waitForTimeout(400);
R.pagesScrolled=(await p.evaluate(()=>document.getElementById('pages').scrollTop))>t0;R.docScrollY=await p.evaluate(()=>scrollY);
// 3. tap the key button, scrub the track by touch
await p.locator('#tladd').tap();await p.waitForTimeout(200);R.kfAfterTap=await p.evaluate(()=>__lab.TL.kf.length);
const tb=await p.locator('#track').boundingBox();
await swipe(tb.x+20,tb.y+20,tb.x+tb.width*0.6,tb.y+20);await p.waitForTimeout(300);R.headAfterScrub=await p.evaluate(()=>+__lab.TL.head.toFixed(2));
// 4. drawer opens as sheet and closes with Done and Escape
await p.locator('#tlmore').tap();await p.waitForTimeout(500);
R.sheet=await p.evaluate(()=>{const d=document.getElementById('tldrawer'),r=d.getBoundingClientRect();return {visible:getComputedStyle(d).visibility,top:Math.round(r.top),bottom:Math.round(r.bottom),vh:innerHeight}});
await p.locator('#tlclose').tap();await p.waitForTimeout(500);R.sheetClosed=await p.evaluate(()=>getComputedStyle(document.getElementById('tldrawer')).visibility);
// 5. slider by touch on first slider found
await p.evaluate(()=>{document.getElementById('pages').scrollTop=0});
console.log(JSON.stringify(R,null,1));console.log(errs);
await b.close();})();
