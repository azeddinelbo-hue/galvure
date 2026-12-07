/* Phase 1: local, stackable image treatments. Alpha is preserved; sizes scale with the frame. */
const FX2=(()=>{
const state={kind:'duotone',dark:'#101113',mid:'#a10700',light:'#f1f0ec',amount:1,threshold:.5,levels:4,scale:80,angle:0,seed:42,phase:0,hue:45,saturation:1.5,gamma:1.3,black:0.08,white:.92};
const modes=[['Duotone','duotone'],['Tritone','tritone'],['Posterize','posterize'],['Threshold','threshold'],['Solarize','solarize'],['Film grain','grain'],['Bayer dither','bayer'],['Scanlines','scan'],['RGB split','rgb'],['Slice glitch','slice'],['Wave warp','wave'],['Mirror','mirror'],['Kaleidoscope','kaleido'],['Long shadow','shadow'],['Radial repeat','radial'],['Linear repeat','repeat'],['Hue rotation','hue'],['Saturation','sat'],['Levels','levels'],['Gamma curve','gamma'],['Selective color','selective'],['Random dither','random'],['Paper texture','paper'],['Dust and scratches','dust'],['Pixelation','pixel'],['Light leak','leak'],['Emboss','emboss'],['Ripple','ripple'],['Twirl','twirl'],['Bulge','bulge'],['Pinch','pinch'],['Polar remap','polar']];
const rgb=h=>{const n=parseInt(String(h).replace('#',''),16);return [(n>>16)&255,(n>>8)&255,n&255]};
const mix=(a,b,t)=>a+(b-a)*t,cl=v=>Math.max(0,Math.min(1,v));
const rnd=(x,y,s)=>{let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(s+1,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
let cache=null,cacheKey='';
function render(c,W,H,s,t,input){
 const x=c.getContext('2d');if(!input)return;
 s=Object.assign({},state,s);const k=s.kind,a=cl(s.amount),r=s.angle*Math.PI/180,short=Math.min(W,H),step=Math.max(1,Math.round(short/Math.max(1,s.scale))),phase=s.phase*Math.PI*2;
 const key=input.sig==null?'':JSON.stringify([input.sig,W,H,s.kind,s.dark,s.mid,s.light,s.amount,s.threshold,s.levels,s.scale,s.angle,s.seed,s.phase,s.hue,s.saturation,s.gamma,s.black,s.white]);
 if(key&&key===cacheKey&&cache){x.drawImage(cache,0,0);return}
 const out=document.createElement('canvas');out.width=W;out.height=H;const q=out.getContext('2d',{willReadFrequently:true});
 q.drawImage(input,0,0,W,H);
 if(a===0){x.drawImage(input,0,0,W,H);return}
 if(['wave','slice','mirror','kaleido','radial','repeat','shadow'].includes(k)){
  q.clearRect(0,0,W,H);
  const n=Math.max(2,Math.min(32,Math.round(s.levels))),d=short*a*.2;
  if(k==='wave'||k==='slice'){for(let y=0;y<H;y+=step){const dx=k==='wave'?Math.sin(y/H*Math.PI*2*n+phase)*d:(rnd(0,Math.floor(y/step),s.seed)-.5)*d*2;q.drawImage(input,0,y*input.height/H,input.width,Math.min(step,H-y)*input.height/H,dx,y,W,Math.min(step,H-y));}}
  else if(k==='mirror'){q.drawImage(input,0,0,W,H);q.save();q.beginPath();q.rect(W/2,0,W/2,H);q.clip();q.translate(W,0);q.scale(-1,1);q.drawImage(input,0,0,W,H);q.restore()}
  else if(k==='kaleido'){const R=Math.hypot(W,H);for(let i=0;i<n;i++){q.save();q.translate(W/2,H/2);q.rotate(i*2*Math.PI/n+r);q.beginPath();q.moveTo(0,0);q.arc(0,0,R,0,2*Math.PI/n);q.closePath();q.clip();if(i%2)q.scale(1,-1);q.drawImage(input,-W/2,-H/2,W,H);q.restore()}}
  else if(k==='radial'||k==='repeat'){for(let i=0;i<n;i++){q.save();q.translate(W/2,H/2);if(k==='radial'){q.rotate(i*2*Math.PI/n+r+phase);q.translate(d,0)}else{q.translate((i-(n-1)/2)*d/n*Math.cos(r),(i-(n-1)/2)*d/n*Math.sin(r))}const z=1-a*.65;q.scale(z,z);q.drawImage(input,-W/2,-H/2,W,H);q.restore()}}
  else {const sh=document.createElement('canvas');sh.width=W;sh.height=H;const z=sh.getContext('2d');z.drawImage(input,0,0,W,H);z.globalCompositeOperation='source-in';z.fillStyle=s.dark;z.fillRect(0,0,W,H);for(let i=Math.min(64,Math.ceil(d));i>=1;i--)q.drawImage(sh,Math.cos(r)*d*i/Math.min(64,Math.ceil(d)),Math.sin(r)*d*i/Math.min(64,Math.ceil(d)));q.drawImage(input,0,0,W,H)}
 }else if(k==='pixel'){
  const small=document.createElement('canvas');small.width=Math.max(1,Math.round(W/Math.max(1,step*4*a)));small.height=Math.max(1,Math.round(H/Math.max(1,step*4*a)));
  const sx=small.getContext('2d');sx.drawImage(input,0,0,small.width,small.height);q.clearRect(0,0,W,H);q.imageSmoothingEnabled=false;q.drawImage(small,0,0,W,H);
 }else if(['ripple','twirl','bulge','pinch','polar'].includes(k)){
  const img=q.getImageData(0,0,W,H),p=img.data,src=new Uint8ClampedArray(p),cx=(W-1)/2,cy=(H-1)/2,R=short/2,frequency=Math.max(2,Math.min(16,s.levels));
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){
   const u=xx-cx,v=y-cy,d=Math.hypot(u,v),f=d/R,th=Math.atan2(v,u);let sx=xx,sy=y;
   if(k==='polar'){const px=(th/(2*Math.PI)+.5)*(W-1),py=Math.min(1,f)*(H-1);sx=mix(xx,px,a);sy=mix(y,py,a)}
   else if(f<1){let rr=d,aa=th;
    if(k==='twirl')aa+=a*(1-f)*(1-f)*Math.PI*2;
    if(k==='bulge')rr=d*(1-a*.8*(1-f));
    if(k==='pinch')rr=d*(1+a*1.6*(1-f));
    if(k==='ripple')rr=Math.max(0,d+Math.sin(f*frequency*Math.PI*2+phase)*R*.07*a*(1-f));
    sx=cx+Math.cos(aa)*rr;sy=cy+Math.sin(aa)*rr;
   }
   const ix=Math.round(sx),iy=Math.round(sy),i=(y*W+xx)*4;
   if(ix<0||ix>=W||iy<0||iy>=H){p[i]=p[i+1]=p[i+2]=p[i+3]=0;continue}const j=(iy*W+ix)*4;p[i]=src[j];p[i+1]=src[j+1];p[i+2]=src[j+2];p[i+3]=src[j+3];
  }q.putImageData(img,0,0);
 }else{
  const img=q.getImageData(0,0,W,H),p=img.data,src=['rgb','emboss'].includes(k)?new Uint8ClampedArray(p):p,lo=rgb(s.dark),mi=rgb(s.mid),hi=rgb(s.light),n=Math.max(2,Math.round(s.levels)),dx=Math.round(Math.cos(r)*short*a*.025),dy=Math.round(Math.sin(r)*short*a*.025);
  const hc=Math.cos(s.hue*Math.PI/180),hs=Math.sin(s.hue*Math.PI/180),hm=[.213+hc*.787-hs*.213,.715-hc*.715-hs*.715,.072-hc*.072+hs*.928,.213-hc*.213+hs*.143,.715+hc*.285+hs*.140,.072-hc*.072-hs*.283,.213-hc*.213-hs*.787,.715-hc*.715+hs*.715,.072+hc*.928+hs*.072];
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const i=(y*W+xx)*4;if(!p[i+3])continue;const l=(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255;let v=l;
   if(k==='threshold')v=l>=s.threshold?1:0;
   if(k==='bayer')v=l>cl(s.threshold+(B[(Math.floor(y/step)%4)*4+Math.floor(xx/step)%4]/16-.5))?1:0;
   const rr=p[i],gg=p[i+1],bb=p[i+2],noise=rnd(Math.floor(xx/step),Math.floor(y/step),s.seed),dist=Math.hypot(rr-mi[0],gg-mi[1],bb-mi[2])/441.673;
   for(let j=0;j<3;j++){let o=p[i+j];switch(k){
    case 'duotone':case 'threshold':case 'bayer':o=mix(lo[j],hi[j],v);break;
    case 'tritone':o=l<.5?mix(lo[j],mi[j],l*2):mix(mi[j],hi[j],(l-.5)*2);break;
    case 'posterize':o=Math.round(o/255*(n-1))*255/(n-1);break;
    case 'solarize':o=l>=s.threshold?255-o:o;break;
    case 'grain':o+=(rnd(Math.floor(xx/step),Math.floor(y/step),s.seed)-.5)*150;break;
    case 'scan':o*=.5+.5*(Math.floor((y*Math.cos(r)+xx*Math.sin(r))/step)%2===0);break;
    case 'hue':o=hm[j*3]*rr+hm[j*3+1]*gg+hm[j*3+2]*bb;break;
    case 'sat':o=l*255+(o-l*255)*s.saturation;break;
    case 'levels':o=cl((o/255-s.black)/Math.max(.01,s.white-s.black))*255;break;
    case 'gamma':o=Math.pow(o/255,1/Math.max(.1,s.gamma))*255;break;
    case 'selective':o=mix(o,hi[j],cl(1-dist/Math.max(.01,s.threshold)));break;
    case 'random':o=mix(lo[j],hi[j],l>cl(s.threshold+(noise-.5))?1:0);break;
    case 'paper':o+=(noise-.5)*65+(rnd(xx,y,s.seed+31)-.5)*30+Math.sin(y*.7)*5;break;
    case 'dust':{const scratch=rnd(Math.floor(xx/Math.max(1,step)),0,s.seed)>.975&&rnd(Math.floor(xx/Math.max(1,step)),Math.floor(y/Math.max(1,step*24)),s.seed+1)>.4;o=scratch||noise>.985?mix(o,hi[j],.85):noise<.015?lo[j]:o;break}
    case 'leak':{const pos=((xx-W/2)*Math.cos(r)+(y-H/2)*Math.sin(r))/Math.hypot(W,H)+.5;const g=Math.pow(cl(1-Math.abs(pos-s.threshold)*3),2);o=mix(o,hi[j],g);break}
    case 'emboss':{const ix=Math.max(0,Math.min(W-1,xx+Math.round(Math.cos(r)*Math.max(1,step)))),iy=Math.max(0,Math.min(H-1,y+Math.round(Math.sin(r)*Math.max(1,step))));o=128+o-src[(iy*W+ix)*4+j];break}
    case 'rgb':{const sign=j===0?1:j===2?-1:0,ix=Math.max(0,Math.min(W-1,xx+sign*dx)),iy=Math.max(0,Math.min(H-1,y+sign*dy));o=src[(iy*W+ix)*4+j];break}
   }p[i+j]=mix(p[i+j],o,a)}
  }q.putImageData(img,0,0);
 }
 x.drawImage(out,0,0);cache=out;cacheKey=key;
}
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show});
const is=(...k)=>s=>k.includes(s.kind);
const tabs=[{id:'treatment',label:'Treatment',sections:[{title:'Effect',controls:[{type:'chips',key:'kind',items:modes},sl('amount','Strength',0,1,.01),sl('threshold','Threshold',0,1,.01,is('threshold','solarize','bayer','random','selective','leak')),sl('levels','Levels / repetitions',2,32,1,is('posterize','wave','kaleido','radial','repeat','ripple')),sl('scale','Frequency / cells',10,300,1,is('grain','bayer','scan','slice','wave','random','paper','dust','pixel','emboss')),sl('angle','Angle',0,360,1,is('rgb','scan','kaleido','radial','repeat','shadow','leak','emboss')),sl('seed','Seed',0,9999,1,is('grain','slice','random','paper','dust')),sl('phase','Phase',0,1,.01,is('wave','radial','ripple')),sl('hue','Hue',-180,180,1,is('hue')),sl('saturation','Saturation',0,3,.01,is('sat')),sl('gamma','Gamma',.2,3,.01,is('gamma')),sl('black','Black point',0,.95,.01,is('levels')),sl('white','White point',.05,1,.01,is('levels'))]},{title:'Palette',show:is('duotone','tritone','threshold','bayer','shadow','random','dust','selective','leak'),controls:[{type:'color',key:'dark',label:'Shadows / ink',show:is('duotone','tritone','threshold','bayer','shadow','random','dust','selective','leak')},{type:'color',key:'mid',label:'Midtones',show:is('tritone','selective')},{type:'color',key:'light',label:'Highlights / paper',show:is('duotone','tritone','threshold','bayer','random','dust','selective','leak')}]}]}];
return {TOOL:{state,tabs,pose:['amount','threshold','scale','angle','phase','hue','saturation','gamma','black','white'],render},modes};
})();
