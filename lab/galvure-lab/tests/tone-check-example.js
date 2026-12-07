const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file:///mnt/project-files/tools/halftone-lab/halftone-lab.html');await p.waitForTimeout(1200);
const R=await p.evaluate(async()=>{const L=window.__lab,S=L.S,out={};
 document.querySelector('#tabs button').click();
 // use ramp source
 S.src='ramp';await L.TOOL.init(S,{});Object.assign(S,{wave:0,contrast:1,bright:0,scale:1,zoom:1,dx:0,dy:0,angle:45,dots:60,grow:'light',sizeBy:'size',apply:'all',keep:'clear'});
 for(const pat of ['diamonds','crosses','triangles']){S.pattern=pat;const c=document.createElement('canvas');L.drawTo(c,1200,1200,0);
  const d=c.getContext('2d').getImageData(0,0,1200,1200).data;const bands=10,err=[];let mx=0;
  for(let b=0;b<bands;b++){let a=0,n=0;for(let y=100;y<1100;y+=2)for(let x=b*120+10;x<(b+1)*120-10;x+=2){a+=d[(y*1200+x)*4+3]/255;n++}const cov=a/n,exp=((b*120+60)/1200);err.push(+(cov-exp).toFixed(3));mx=Math.max(mx,Math.abs(cov-exp))}
  out[pat]={maxErr:+mx.toFixed(3),err}}
 return out});
console.log(JSON.stringify(R));await b.close()})();
