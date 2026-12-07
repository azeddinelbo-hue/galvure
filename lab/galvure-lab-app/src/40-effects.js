/* Phase 1: local, stackable image treatments. Alpha is preserved; sizes scale with the frame. */
const FX2=(()=>{
const state={kind:'duotone',dark:'#101113',mid:'#a10700',light:'#f1f0ec',amount:1,threshold:.5,levels:4,scale:80,angle:0,seed:42,phase:0};
const modes=[['Duotone','duotone'],['Tritone','tritone'],['Posterize','posterize'],['Threshold','threshold'],['Solarize','solarize'],['Film grain','grain'],['Bayer dither','bayer'],['Scanlines','scan'],['RGB split','rgb'],['Slice glitch','slice'],['Wave warp','wave'],['Mirror','mirror'],['Kaleidoscope','kaleido'],['Long shadow','shadow'],['Radial repeat','radial'],['Linear repeat','repeat']];
const rgb=h=>{const n=parseInt(String(h).replace('#',''),16);return [(n>>16)&255,(n>>8)&255,n&255]};
const mix=(a,b,t)=>a+(b-a)*t,cl=v=>Math.max(0,Math.min(1,v));
const rnd=(x,y,s)=>{let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(s+1,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let cache=null,cacheKey='';
function render(c,W,H,s,t,input){
 const x=c.getContext('2d');if(!input)return;
 s=Object.assign({},state,s);const k=s.kind,a=cl(s.amount),r=s.angle*Math.PI/180,short=Math.min(W,H),step=Math.max(1,Math.round(short/Math.max(1,s.scale))),phase=s.phase*Math.PI*2;
 const key=input.sig==null?'':JSON.stringify([input.sig,W,H,s.kind,s.dark,s.mid,s.light,s.amount,s.threshold,s.levels,s.scale,s.angle,s.seed,s.phase]);
 if(key&&key===cacheKey&&cache){x.drawImage(cache,0,0);return}
 const out=document.createElement('canvas');out.width=W;out.height=H;const q=out.getContext('2d',{willReadFrequently:true});
 q.drawImage(input,0,0,W,H);
 if(['wave','slice','mirror','kaleido','radial','repeat','shadow'].includes(k)){
  q.clearRect(0,0,W,H);
  const n=Math.max(2,Math.min(32,Math.round(s.levels))),d=short*a*.2;
  if(k==='wave'||k==='slice'){for(let y=0;y<H;y+=step){const dx=k==='wave'?Math.sin(y/H*Math.PI*2*n+phase)*d:(rnd(0,Math.floor(y/step),s.seed)-.5)*d*2;q.drawImage(input,0,y*input.height/H,input.width,Math.min(step,H-y)*input.height/H,dx,y,W,Math.min(step,H-y));}}
  else if(k==='mirror'){q.drawImage(input,0,0,W,H);q.save();q.beginPath();q.rect(W/2,0,W/2,H);q.clip();q.translate(W,0);q.scale(-1,1);q.drawImage(input,0,0,W,H);q.restore()}
  else if(k==='kaleido'){const R=Math.hypot(W,H);for(let i=0;i<n;i++){q.save();q.translate(W/2,H/2);q.rotate(i*2*Math.PI/n+r);q.beginPath();q.moveTo(0,0);q.arc(0,0,R,0,2*Math.PI/n);q.closePath();q.clip();if(i%2)q.scale(1,-1);q.drawImage(input,-W/2,-H/2,W,H);q.restore()}}
  else if(k==='radial'||k==='repeat'){for(let i=0;i<n;i++){q.save();q.translate(W/2,H/2);if(k==='radial'){q.rotate(i*2*Math.PI/n+r+phase);q.translate(d,0)}else{q.translate((i-(n-1)/2)*d/n*Math.cos(r),(i-(n-1)/2)*d/n*Math.sin(r))}const z=1-a*.65;q.scale(z,z);q.drawImage(input,-W/2,-H/2,W,H);q.restore()}}
  else {const sh=document.createElement('canvas');sh.width=W;sh.height=H;const z=sh.getContext('2d');z.drawImage(input,0,0,W,H);z.globalCompositeOperation='source-in';z.fillStyle=s.dark;z.fillRect(0,0,W,H);for(let i=Math.min(64,Math.ceil(d));i>=1;i--)q.drawImage(sh,Math.cos(r)*d*i/Math.min(64,Math.ceil(d)),Math.sin(r)*d*i/Math.min(64,Math.ceil(d)));q.drawImage(input,0,0,W,H)}
 }else{
  const img=q.getImageData(0,0,W,H),p=img.data,src=k==='rgb'?new Uint8ClampedArray(p):p,lo=rgb(s.dark),mi=rgb(s.mid),hi=rgb(s.light),n=Math.max(2,Math.round(s.levels)),dx=Math.round(Math.cos(r)*short*a*.025),dy=Math.round(Math.sin(r)*short*a*.025);
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const i=(y*W+xx)*4;if(!p[i+3])continue;const l=(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255;let v=l;
   if(k==='threshold')v=l>=s.threshold?1:0;
   if(k==='bayer')v=l>cl(s.threshold+(B[(Math.floor(y/step)%4)*4+Math.floor(xx/step)%4]/16-.5))?1:0;
   for(let j=0;j<3;j++){let o=p[i+j];switch(k){
    case 'duotone':case 'threshold':case 'bayer':o=mix(lo[j],hi[j],v);break;
    case 'tritone':o=l<.5?mix(lo[j],mi[j],l*2):mix(mi[j],hi[j],(l-.5)*2);break;
    case 'posterize':o=Math.round(o/255*(n-1))*255/(n-1);break;
    case 'solarize':o=l>=s.threshold?255-o:o;break;
    case 'grain':o+=(rnd(Math.floor(xx/step),Math.floor(y/step),s.seed)-.5)*150;break;
    case 'scan':o*=.5+.5*(Math.floor((y*Math.cos(r)+xx*Math.sin(r))/step)%2===0);break;
    case 'rgb':{const sign=j===0?1:j===2?-1:0,ix=Math.max(0,Math.min(W-1,xx+sign*dx)),iy=Math.max(0,Math.min(H-1,y+sign*dy));o=src[(iy*W+ix)*4+j];break}
   }p[i+j]=mix(p[i+j],o,a)}
  }q.putImageData(img,0,0);
 }
 x.drawImage(out,0,0);cache=out;cacheKey=key;
}
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show});
const is=(...k)=>s=>k.includes(s.kind);
const tabs=[{id:'treatment',label:'Treatment',sections:[{title:'Effect',controls:[{type:'chips',key:'kind',items:modes},sl('amount','Strength',0,1,.01),sl('threshold','Threshold',0,1,.01,is('threshold','solarize','bayer')),sl('levels','Levels / repetitions',2,32,1,is('posterize','wave','kaleido','radial','repeat')),sl('scale','Frequency / cells',10,300,1,is('grain','bayer','scan','slice','wave')),sl('angle','Angle',0,360,1,is('rgb','scan','kaleido','radial','repeat','shadow')),sl('seed','Seed',0,9999,1,is('grain','slice')),sl('phase','Phase',0,1,.01,is('wave','radial'))]},{title:'Palette',show:is('duotone','tritone','threshold','bayer','shadow'),controls:[{type:'color',key:'dark',label:'Shadows / ink',show:is('duotone','tritone','threshold','bayer','shadow')},{type:'color',key:'mid',label:'Midtones',show:is('tritone')},{type:'color',key:'light',label:'Highlights / paper',show:is('duotone','tritone','threshold','bayer')}]}]}];
return {TOOL:{state,tabs,pose:['amount','threshold','scale','angle','phase'],render},modes};
})();
