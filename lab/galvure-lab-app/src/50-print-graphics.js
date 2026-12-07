/* Phase 2: print treatments and procedural graphics. No external dependencies. */
const FX3=(()=>{
const state={kind:'photocopy',ink:'#101113',paper:'#f1f0ec',accent:'#a10700',amount:.8,scale:30,angle:0,seed:42,phase:0,weight:.65,warp:.35,contrast:1.4,threshold:.5,count:24,transparent:false};
const modes=[['Photocopy','photocopy'],['Thermal print','thermal'],['Distressed ink','distress'],['Ink bleed','bleed'],['Atkinson dither','atkinson'],['Floyd–Steinberg','floyd'],['Dot screen','dots'],['Line screen','lines'],['Crosshatch','crosshatch'],['Dot field','dotfield'],['Checkerboard','checker'],['Triangle tiles','triangles'],['Hexagonal tiles','hex'],['Truchet arcs','truchet'],['Fading bowties','bowties'],['Voronoi cells','voronoi'],['Wave ribbons','ribbons'],['Perspective rays','rays'],['Contour waves','contours'],['Radial flower','flower'],['Optical tunnel','tunnel'],['Moiré','moire']];
const printKinds=new Set(modes.slice(0,9).map(m=>m[1]));
const clamp=v=>Math.max(0,Math.min(1,v)),rand=(a,b,s)=>{let n=Math.imul(a+1,374761393)^Math.imul(b+1,668265263)^Math.imul(s+1,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const color=h=>{let n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255]};
let cached=null,ck='';
function print(q,W,H,s,input){
 if(!input)return;
 q.drawImage(input,0,0,W,H);const img=q.getImageData(0,0,W,H),p=img.data,src=new Uint8ClampedArray(p),a=color(s.ink),b=color(s.paper),k=s.kind,step=Math.max(2,Math.round(Math.min(W,H)/s.scale)),r=s.angle*Math.PI/180,co=Math.cos(r),si=Math.sin(r);
 const diff=k==='atkinson'||k==='floyd',cw=Math.ceil(W/step),ch=Math.ceil(H/step);let field=null;
 if(diff){field=new Float32Array(cw*ch);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){let i=(Math.min(H-1,Math.floor((y+.5)*step))*W+Math.min(W-1,Math.floor((x+.5)*step)))*4;field[y*cw+x]=clamp((.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255*s.contrast+(1-s.contrast)*.5)}
 const add=(x,y,e)=>{if(x>=0&&x<cw&&y<ch)field[y*cw+x]+=e};
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){let i=y*cw+x,v=field[i],z=v>=s.threshold?1:0,e=v-z;field[i]=z;if(k==='atkinson'){for(const [dx,dy] of [[1,0],[2,0],[-1,1],[0,1],[1,1],[0,2]])add(x+dx,y+dy,e/8)}else{add(x+1,y,e*7/16);add(x-1,y+1,e*3/16);add(x,y+1,e*5/16);add(x+1,y+1,e/16)}}}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(!src[i+3])continue;let l=clamp((.2126*src[i]+.7152*src[i+1]+.0722*src[i+2])/255*s.contrast+(1-s.contrast)*.5),v=l;
 const gx=(x*co+y*si)/step,gy=(-x*si+y*co)/step,fx=gx-Math.floor(gx)-.5,fy=gy-Math.floor(gy)-.5,n=rand(Math.floor(x/Math.max(1,step/5)),Math.floor(y/Math.max(1,step/5)),s.seed);
 if(diff)v=field[Math.floor(y/step)*cw+Math.floor(x/step)];
 else if(k==='photocopy')v=l+(n-.5)*s.weight>.5?1:0;
 else if(k==='thermal')v=l+(rand(0,y,s.seed)-.5)*s.weight>s.threshold?1:0;
 else if(k==='distress')v=n<s.weight*.2?1:l;
 else if(k==='bleed'){const d=Math.max(1,Math.floor(step*s.weight*.2));let min=l;for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d]]){let j=(Math.max(0,Math.min(H-1,y+dy))*W+Math.max(0,Math.min(W-1,x+dx)))*4;if(src[j+3])min=Math.min(min,(src[j]+src[j+1]+src[j+2])/765)}v=min}
 else if(k==='dots')v=Math.hypot(fx,fy)<Math.sqrt(1-l)*.65*s.weight?0:1;
 else if(k==='lines')v=Math.abs(fy)<(1-l)*.5*s.weight?0:1;
 else if(k==='crosshatch')v=Math.abs(fy)<(1-l)*.4*s.weight||Math.abs(fx)<Math.max(0,.5-l)*.6*s.weight?0:1;
 v=clamp(v);for(let j=0;j<3;j++)p[i+j]=src[i+j]*(1-s.amount)+(a[j]+(b[j]-a[j])*v)*s.amount;
 if(s.transparent)p[i+3]=src[i+3]*(1-v*s.amount);
 }q.putImageData(img,0,0);
}
function pattern(q,W,H,s){
 const k=s.kind,m=Math.min(W,H),step=m/Math.max(2,s.scale),n=Math.min(100,Math.max(3,Math.round(s.count))),phase=s.phase*2*Math.PI;
 if(!s.transparent){q.fillStyle=s.paper;q.fillRect(0,0,W,H)}
 q.save();q.translate(W/2,H/2);q.rotate(s.angle*Math.PI/180);q.globalAlpha=s.amount;
 const R=Math.hypot(W,H)/2,g=q.createLinearGradient(-R,-R,R,R);g.addColorStop(0,s.ink);g.addColorStop(.5,s.accent);g.addColorStop(1,s.ink);
 q.strokeStyle=g;q.fillStyle=g;q.lineWidth=Math.max(.5,step*s.weight*.2);
 if(['ribbons','rays','contours','flower','tunnel','moire'].includes(k)){
  for(let i=0;i<n;i++){const f=i/(n-1),off=(f-.5)*R*1.5;q.beginPath();
   if(k==='ribbons'||k==='contours'||k==='moire'){for(let j=0;j<=100;j++){let x=-R+2*R*j/100,y=off+Math.sin(x/R*Math.PI*(k==='moire'?3:1)+phase+(k==='contours'?f*2:f*5))*R*s.warp*.55;if(j===0)q.moveTo(x,y);else q.lineTo(x,y)}}
   else if(k==='rays'){q.moveTo(Math.cos(phase)*R*s.warp,Math.sin(phase)*R*s.warp);q.lineTo(Math.cos(f*2*Math.PI)*R*1.5,Math.sin(f*2*Math.PI)*R*1.5)}
   else if(k==='flower'){let z=f*2*Math.PI+phase;for(let j=0;j<=80;j++){let a=j/80*2*Math.PI,rad=R*.45*(1+s.warp*Math.cos(4*a+z));let x=rad*Math.cos(a+z),y=rad*Math.sin(a+z);if(!j)q.moveTo(x,y);else q.lineTo(x,y)}}
   else {let rad=R*(.04+f*.96);q.ellipse(Math.sin(phase+f*2)*R*s.warp*.3,Math.cos(phase+f*2)*R*s.warp*.3,rad,rad*(.5+s.weight*.5),f*s.warp*Math.PI,0,2*Math.PI)}
   q.lineWidth=Math.max(.5,m/n*s.weight*(k==='ribbons'?.55:.16));q.stroke();
  }
  if(k==='moire'){q.rotate(.15+s.warp*.8);for(let i=0;i<n;i++){let y=(i/(n-1)-.5)*2*R;q.beginPath();q.moveTo(-R,y);q.lineTo(R,y);q.stroke()}}
 }else if(k==='voronoi'){
  const pts=[];for(let j=-Math.ceil(R/step)-1;j<=Math.ceil(R/step)+1;j++)for(let i=-Math.ceil(R/step)-1;i<=Math.ceil(R/step)+1;i++)pts.push([(i+(rand(i,j,s.seed)-.5)*s.warp)*step,(j+(rand(j,i,s.seed+1)-.5)*s.warp)*step,i,j]);
  const map=new Map(pts.map(p=>[p[2]+','+p[3],p]));
  for(const p of pts){let poly=[[p[0]-2*step,p[1]-2*step],[p[0]+2*step,p[1]-2*step],[p[0]+2*step,p[1]+2*step],[p[0]-2*step,p[1]+2*step]];
   for(let dy=-2;dy<=2&&poly.length;dy++)for(let dx=-2;dx<=2&&poly.length;dx++){if(!dx&&!dy)continue;let b=map.get((p[2]+dx)+','+(p[3]+dy));if(!b)continue;let nx=b[0]-p[0],ny=b[1]-p[1],mx=(b[0]+p[0])/2,my=(b[1]+p[1])/2;let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],c=poly[(i+1)%poly.length],da=(a[0]-mx)*nx+(a[1]-my)*ny,dc=(c[0]-mx)*nx+(c[1]-my)*ny;if(da<=0)out.push(a);if((da<=0)!==(dc<=0)){let t=da/(da-dc);out.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t])}}poly=out}
   if(poly.length){q.beginPath();poly.forEach((a,i)=>i?q.lineTo(...a):q.moveTo(...a));q.closePath();q.stroke()}
  }
 }else{
  const lim=Math.ceil(R/step)+1;for(let j=-lim;j<=lim;j++)for(let i=-lim;i<=lim;i++){let x=i*step,y=j*step,sz=step*s.weight*(1-s.warp*.7*(j+lim)/(2*lim));q.save();q.translate(x,y);q.beginPath();
   if(k==='dotfield'){q.arc(0,0,sz*.48,0,2*Math.PI);q.fill()}
   else if(k==='checker'){if((i+j)%2===0)q.fillRect(-step/2,-step/2,step,step)}
   else if(k==='triangles'){if((i+j)%2)q.rotate(Math.PI);q.moveTo(0,-sz/2);q.lineTo(sz/2,sz/2);q.lineTo(-sz/2,sz/2);q.closePath();q.fill()}
   else if(k==='hex'){q.translate(j%2*step*.5,0);for(let z=0;z<6;z++){let a=z*Math.PI/3;z?q.lineTo(Math.cos(a)*sz*.58,Math.sin(a)*sz*.58):q.moveTo(Math.cos(a)*sz*.58,Math.sin(a)*sz*.58)}q.closePath();q.stroke()}
   else if(k==='truchet'){if(rand(i,j,s.seed)>.5)q.rotate(Math.PI/2);q.arc(-step/2,-step/2,step/2,0,Math.PI/2);q.stroke();q.beginPath();q.arc(step/2,step/2,step/2,Math.PI,Math.PI*1.5);q.stroke()}
   else if(k==='bowties'){q.moveTo(-sz/2,-sz/2);q.lineTo(sz/2,sz/2);q.lineTo(sz/2,-sz/2);q.lineTo(-sz/2,sz/2);q.closePath();q.fill()}
   q.restore();
  }
 }
 q.restore();
}
function render(c,W,H,s,t,input){s=Object.assign({},state,s);const isPrint=printKinds.has(s.kind);if(isPrint&&!input)return;const key=(!isPrint||input.sig!=null)?JSON.stringify([isPrint?input.sig:null,W,H,s.kind,s.ink,s.paper,s.accent,s.amount,s.scale,s.angle,s.seed,s.phase,s.weight,s.warp,s.contrast,s.threshold,s.count,s.transparent]):'';const x=c.getContext('2d');if(key&&key===ck&&cached){x.drawImage(cached,0,0);return}const out=document.createElement('canvas');out.width=W;out.height=H;const q=out.getContext('2d',{willReadFrequently:isPrint});if(isPrint)print(q,W,H,s,input);else pattern(q,W,H,s);x.drawImage(out,0,0);cached=out;ck=key}
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show}),pr=s=>printKinds.has(s.kind),gp=s=>!pr(s),ribbon=s=>modes.slice(16).some(m=>m[1]===s.kind);
const tabs=[{id:'effect',label:'Technique',sections:[{title:'Technique',controls:[{type:'chips',key:'kind',items:modes},sl('amount','Strength',0,1,.01),sl('scale','Cells across',4,180,1,s=>!ribbon(s)&&s.kind!=='voronoi'),sl('scale','Cells across',4,35,1,s=>s.kind==='voronoi'),sl('weight','Weight',.05,1,.01),sl('angle','Angle',0,360,1),sl('seed','Seed',0,9999,1),sl('contrast','Contrast',.5,3,.01,pr),sl('threshold','Threshold',0,1,.01,pr),sl('warp','Variation / curvature',0,1,.01,gp),sl('count','Line count',3,100,1,ribbon),sl('phase','Phase',0,1,.01,ribbon)]},{title:'Palette',controls:[{type:'color',key:'ink',label:'Ink / primary'},{type:'color',key:'accent',label:'Accent',show:gp},{type:'color',key:'paper',label:'Paper / background'},{type:'toggle',key:'transparent',label:'Transparent paper / background'}]}]}];
return {TOOL:{state,tabs,pose:['amount','weight','angle','phase','warp','contrast','threshold'],render},modes,printKinds};
})();
