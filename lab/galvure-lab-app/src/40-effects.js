/* Phase 1: local, stackable image treatments. Alpha is preserved; sizes scale with the frame. */
const FX2=(()=>{
const state={kind:'duotone',dark:'#101113',mid:'#a10700',light:'#f1f0ec',amount:1,threshold:.5,levels:4,scale:80,angle:0,seed:42,phase:0,hue:45,saturation:1.5,gamma:1.3,black:0.08,white:.92};
const modes=[['Duotone','duotone'],['Tritone','tritone'],['Posterize','posterize'],['Threshold','threshold'],['Solarize','solarize'],['Film grain','grain'],['Bayer dither','bayer'],['Scanlines','scan'],['RGB split','rgb'],['Slice glitch','slice'],['Wave warp','wave'],['Mirror','mirror'],['Kaleidoscope','kaleido'],['Long shadow','shadow'],['Radial repeat','radial'],['Linear repeat','repeat'],['Hue rotation','hue'],['Saturation','sat'],['Levels','levels'],['Gamma curve','gamma'],['Selective color','selective'],['Random dither','random'],['Paper texture','paper'],['Dust and scratches','dust'],['Pixelation','pixel'],['Light leak','leak'],['Emboss','emboss'],['Ripple','ripple'],['Twirl','twirl'],['Bulge','bulge'],['Pinch','pinch'],['Polar remap','polar']];
const rgb=h=>{const n=parseInt(String(h).replace('#',''),16);return [(n>>16)&255,(n>>8)&255,n&255]};
const mix=(a,b,t)=>a+(b-a)*t,cl=v=>Math.max(0,Math.min(1,v));
const rnd=(x,y,s)=>{let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(s+1,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
const B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];

/* Independent CPU-first rendering extensions. All effects use the composited layers below. */
const extra=[
['ASCII characters','ascii','Characters & glyphs'],['Dense ASCII','asciidense','Characters & glyphs'],['Block glyphs','blockglyph','Characters & glyphs'],['Braille glyphs','braille','Characters & glyphs'],
['Color mosaic','mosaic','Cellular graphics'],['Hex mosaic','hexmosaic','Cellular graphics'],['Brick studs','brickstud','Cellular graphics'],['Isometric voxels','voxel','Cellular graphics'],['LED matrix','ledmatrix','Cellular graphics'],['Low-poly triangles','lowpoly','Cellular graphics'],['Stippling','stipple','Cellular graphics'],['Pointillism','pointillism','Cellular graphics'],['Cross cells','crosscell','Cellular graphics'],['Diamond cells','diamondcell','Cellular graphics'],['Diagonal cells','diagcell','Cellular graphics'],
['Image contours','topography','Illustration & signal'],['Flow field','flowfield','Illustration & signal'],['Pixel sorting','pixelsort','Illustration & signal'],['CRT display','crt','Illustration & signal'],['Anaglyph','anaglyph','Illustration & signal'],['Cyanotype','cyanotype','Illustration & signal'],
['Vignette','vignette','Focus & light'],['Bloom','bloom','Focus & light'],['Directional blur','motionblur','Focus & light'],['Radial zoom blur','radialblur','Focus & light'],['Soft blur','gaussianblur','Focus & light'],['Sharpen','sharpen','Focus & light'],['Tilt shift','tiltshift','Focus & light'],['Edge glow','edgeglow','Focus & light'],
['Frosted glass','frostglass','Glass & refraction'],['Fluted glass','fluteglass','Glass & refraction'],['Cross-reeded glass','reedglass','Glass & refraction'],['Diamond glass','diamondglass','Glass & refraction'],['Hammered glass','hammerglass','Glass & refraction'],['Glass orb','glassorb','Glass & refraction'],['Pixel glass','pixelglass','Glass & refraction'],['Ripple glass','rippleglass','Glass & refraction'],['Hex glass','hexglass','Glass & refraction'],['Shear','shear','Distortion & repetition'],['Zigzag warp','zigzag','Distortion & repetition']
];
const extraSet=new Set(extra.map(e=>e[1])),glyphSet=new Set(extra.slice(0,4).map(e=>e[1])),cellSet=new Set(extra.slice(4,15).map(e=>e[1]));
modes.push(...extra.map(e=>e.slice(0,2)));
function extendedRender(q,W,H,s,input){
 const k=s.kind,a=cl(s.amount),short=Math.min(W,H),ang=s.angle*Math.PI/180,phase=s.phase*2*Math.PI,co=Math.cos(ang),si=Math.sin(ang);
 const create=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 if(!a){q.drawImage(input,0,0,W,H);return}
 // The sampling grid is bounded independently of the output size; glyphs and geometry draw at output resolution.
 const art=create(W,H),x=art.getContext('2d'),scale=Math.max(8,Math.min(160,s.scale)),step=Math.max(2,short/scale),cw=Math.max(1,Math.ceil(W/step)),ch=Math.max(1,Math.ceil(H/step));
 if(glyphSet.has(k)||cellSet.has(k)||k==='topography'||k==='flowfield'){
  const sm=create(cw,ch),sx=sm.getContext('2d',{willReadFrequently:true});sx.drawImage(input,0,0,cw,ch);const p=sx.getImageData(0,0,cw,ch).data;
  const at=(i,j)=>{let n=(Math.max(0,Math.min(ch-1,j))*cw+Math.max(0,Math.min(cw-1,i)))*4;return [p[n],p[n+1],p[n+2],p[n+3]]};
  const lum=v=>(.2126*v[0]+.7152*v[1]+.0722*v[2])/255;
  const css=(v,f=1)=>'rgba('+Math.round(v[0]*f)+','+Math.round(v[1]*f)+','+Math.round(v[2]*f)+','+v[3]/255+')';
  if(glyphSet.has(k)){x.fillStyle=s.dark;x.fillRect(0,0,W,H);x.textAlign='center';x.textBaseline='middle';x.font=Math.max(2,step*.95)+'px monospace'}
  for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){
   let v=at(i,j),l=lum(v),u=(i+.5)*step,y=(j+.5)*step;if(!v[3])continue;
   x.fillStyle=css(v);x.strokeStyle=css(v);x.lineWidth=Math.max(.5,step*.15);
   if(glyphSet.has(k)){
    let ramp=k==='ascii'?' .:-=+*#%@':k==='asciidense'?' .,:;irsXA253hMHGS#9B&@':k==='blockglyph'?' ░▒▓█':'';
    x.fillStyle=s.light;x.globalAlpha=v[3]/255;
    if(k==='braille'){let n=0;const order=[0,3,1,4,2,5,6,7];for(let b=0;b<8;b++)if(l>rnd(i*2+(b%2),j*4+Math.floor(b/2),s.seed))n|=1<<order[b];x.fillText(String.fromCharCode(0x2800+n),u,y)}
    else x.fillText(ramp[Math.min(ramp.length-1,Math.floor(l*ramp.length))],u,y);x.globalAlpha=1;
   }else if(k==='mosaic'){let gap=step*.08;x.fillRect(i*step+gap,j*step+gap,step-2*gap,step-2*gap)}
   else if(k==='hexmosaic'){u+=(j%2)*step*.5;x.beginPath();for(let z=0;z<6;z++){const t=z*Math.PI/3;x[z?'lineTo':'moveTo'](u+Math.cos(t)*step*.57,y+Math.sin(t)*step*.57)}x.closePath();x.fill()}
   else if(k==='brickstud'){x.fillRect(i*step,j*step,step*.96,step*.96);x.fillStyle=css(v,.68);x.beginPath();x.arc(u+step*.045,y+step*.07,step*.29,0,Math.PI*2);x.fill();x.fillStyle=css(v,1.25);x.beginPath();x.arc(u,y,step*.25,0,Math.PI*2);x.fill()}
   else if(k==='voxel'){let h=step*(.2+.55*l),poly=(pts,f)=>{x.fillStyle=css(v,f);x.beginPath();pts.forEach(([dx,dy],z)=>x[z?'lineTo':'moveTo'](u+dx*step,y+dy*step));x.closePath();x.fill()};poly([[0,-h/step-.35],[.45,-h/step-.1],[0,-h/step+.15],[-.45,-h/step-.1]],1.2);poly([[-.45,-h/step-.1],[0,-h/step+.15],[0,.4],[-.45,.15]],.68);poly([[0,-h/step+.15],[.45,-h/step-.1],[.45,.15],[0,.4]],.88)}
   else if(k==='ledmatrix'){x.fillStyle=s.dark;x.fillRect(i*step,j*step,step,step);x.fillStyle=css(v);x.beginPath();x.arc(u,y,step*.35,0,Math.PI*2);x.fill()}
   else if(k==='lowpoly'){let v2=at(i+1,j+1);x.beginPath();x.moveTo(i*step,j*step);x.lineTo((i+1)*step,j*step);x.lineTo(i*step,(j+1)*step);x.closePath();x.fill();x.fillStyle=css(v2);x.beginPath();x.moveTo((i+1)*step,j*step);x.lineTo((i+1)*step,(j+1)*step);x.lineTo(i*step,(j+1)*step);x.closePath();x.fill()}
   else if(k==='stipple'||k==='pointillism'){x.fillStyle=k==='stipple'?s.dark:css(v);x.beginPath();x.arc(u+(rnd(i,j,s.seed)-.5)*step*.6,y+(rnd(j,i,s.seed+1)-.5)*step*.6,step*(k==='stipple'?Math.sqrt(1-l)*.45:.2+l*.35),0,Math.PI*2);x.fill()}
   else if(k==='crosscell'||k==='diamondcell'||k==='diagcell'){const r=step*(.15+.32*l);x.save();x.translate(u,y);x.rotate(ang);x.beginPath();if(k==='crosscell'){x.moveTo(-r,0);x.lineTo(r,0);x.moveTo(0,-r);x.lineTo(0,r);x.stroke()}else if(k==='diagcell'){x.moveTo(-r,r);x.lineTo(r,-r);x.stroke()}else{x.moveTo(0,-r);x.lineTo(r,0);x.lineTo(0,r);x.lineTo(-r,0);x.closePath();x.fill()}x.restore()}
   else if(k==='topography'){let n=Math.max(2,Math.round(s.levels)),b=Math.floor(l*n),right=Math.floor(lum(at(i+1,j))*n),down=Math.floor(lum(at(i,j+1))*n);x.strokeStyle=s.light;x.lineWidth=Math.max(.5,step*.15);x.beginPath();if(b!==right){x.moveTo((i+1)*step,j*step);x.lineTo((i+1)*step,(j+1)*step)}if(b!==down){x.moveTo(i*step,(j+1)*step);x.lineTo((i+1)*step,(j+1)*step)}x.stroke()}
   else if(k==='flowfield'){let t=ang+phase+l*2*Math.PI+(rnd(i,j,s.seed)-.5)*.4;x.beginPath();x.moveTo(u-step*.65*Math.cos(t),y-step*.65*Math.sin(t));x.lineTo(u+step*.65*Math.cos(t),y+step*.65*Math.sin(t));x.stroke()}
  }
  if(k==='stipple'){x.globalCompositeOperation='destination-over';x.fillStyle=s.light;x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over'}
  x.globalCompositeOperation='destination-in';x.drawImage(input,0,0,W,H);x.globalCompositeOperation='source-over';
 }else{
  // Bound expensive pixel kernels and use a full-size compositing pass. This is an explicitly resolution-limited effect, not a claim of native 4K processing.
  const z=Math.min(1,1200/Math.max(W,H)),w=Math.max(1,Math.round(W*z)),h=Math.max(1,Math.round(H*z)),c=create(w,h),ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(input,0,0,w,h);
  const im=ctx.getImageData(0,0,w,h),p=im.data,src=new Uint8ClampedArray(p),m=Math.min(w,h),cell=Math.max(2,m/scale),amp=m*.055;
  const idx=(u,v)=>(Math.max(0,Math.min(h-1,Math.round(v)))*w+Math.max(0,Math.min(w-1,Math.round(u))))*4;
  const lum=i=>(.2126*src[i]+.7152*src[i+1]+.0722*src[i+2])/255;
  if(k==='pixelsort'){
   // Sort bounded bright runs along rows; no frame-to-frame randomness.
   for(let y=0;y<h;y++){let u=0;while(u<w){while(u<w&&(lum(idx(u,y))<s.threshold||!src[idx(u,y)+3]))u++;let start=u,arr=[];while(u<w&&u-start<Math.max(8,Math.round(cell*8))&&lum(idx(u,y))>=s.threshold&&src[idx(u,y)+3]){arr.push(idx(u,y));u++}arr.sort((a,b)=>lum(a)-lum(b));for(let j=0;j<arr.length;j++){let d=idx(start+j,y),f=arr[j];for(let n=0;n<4;n++)p[d+n]=src[f+n]}}}
  }else if(k==='gaussianblur'||k==='bloom'||k==='tiltshift'||k==='motionblur'||k==='radialblur'){
   const blurred=create(w,h),b=blurred.getContext('2d');const radius=Math.max(1,Math.min(24,cell*.45));b.filter='blur('+radius+'px)';b.drawImage(c,0,0);b.filter='none';const bp=b.getImageData(0,0,w,h).data;
   for(let y=0;y<h;y++)for(let u=0;u<w;u++){let i=idx(u,y),t=k==='tiltshift'?cl(Math.abs(y/h-.5)*3-.25):1;
    for(let n=0;n<3;n++){let v=bp[i+n];if(k==='bloom')v=Math.min(255,src[i+n]+Math.max(0,bp[i+n]-s.threshold*255)*1.6);
     if(k==='motionblur'||k==='radialblur'){v=0;for(let j=-3;j<=3;j++){let f=j/3,dx=k==='motionblur'?co*cell*f:(u-w/2)*.12*f,dy=k==='motionblur'?si*cell*f:(y-h/2)*.12*f;v+=src[idx(u+dx,y+dy)+n]/7}}
     p[i+n]=mix(src[i+n],v,t)}
   }
  }else{
   for(let y=0;y<h;y++)for(let u=0;u<w;u++){
    let i=idx(u,y),l=lum(i),dx=u-w/2,dy=y-h/2,fx=u/cell-Math.floor(u/cell)-.5,fy=y/cell-Math.floor(y/cell)-.5,sx=u,sy=y;
    if(k==='frostglass'){sx+=amp*(rnd(u,y,s.seed)-.5)*.5;sy+=amp*(rnd(y,u,s.seed+1)-.5)*.5}
    else if(k==='fluteglass'){sx+=Math.sin(u/cell*2*Math.PI+phase)*cell*.6}
    else if(k==='reedglass'){sx+=Math.sin(u/cell*2*Math.PI+phase)*cell*.55;sy+=Math.sin(y/cell*2*Math.PI+phase)*cell*.55}
    else if(k==='diamondglass'){sx+=(Math.abs(fx+fy)-.5)*cell;sy+=(Math.abs(fx-fy)-.5)*cell}
    else if(k==='hammerglass'){sx+=cell*Math.sin(u/cell*3+Math.sin(y/cell*4+phase));sy+=cell*Math.cos(y/cell*3+Math.cos(u/cell*4+phase))}
    else if(k==='glassorb'){let r=Math.hypot(dx,dy)/(m*.48);if(r<1){let f=.55+.45*r*r;sx=w/2+dx*f;sy=h/2+dy*f}}
    else if(k==='pixelglass'){sx=u-fx*cell*.7;sy=y-fy*cell*.7}
    else if(k==='rippleglass'){let r=Math.hypot(dx,dy),d=Math.sin(r/cell+phase)*cell*.75;sx+=dx/Math.max(1,r)*d;sy+=dy/Math.max(1,r)*d}
    else if(k==='hexglass'){let row=Math.floor(y/cell),ox=(row%2)*cell*.5,xx=(u-ox)/cell-Math.floor((u-ox)/cell)-.5;sx+=xx*cell*.85;sy+=fy*cell*.65}
    else if(k==='shear'){sx+=dy*.45*co;sy+=dx*.45*si}
    else if(k==='zigzag'){sx+=(1-4*Math.abs((y/cell+phase/(2*Math.PI))%1-.5))*amp}
    else if(k==='crt'){const r=(dx*dx+dy*dy)/(w*w+h*h);sx+=dx*r*.65;sy+=dy*r*.65}
    let j=idx(sx,sy);for(let n=0;n<4;n++)p[i+n]=src[j+n];
    if(k==='vignette'){let f=cl(1-Math.pow(Math.hypot(dx/w,dy/h)*1.65,2));for(let n=0;n<3;n++)p[i+n]=src[i+n]*f}
    else if(k==='sharpen'||k==='edgeglow'){let e=0;for(let n=0;n<3;n++){let av=(src[idx(u-1,y)+n]+src[idx(u+1,y)+n]+src[idx(u,y-1)+n]+src[idx(u,y+1)+n])/4,e1=src[i+n]-av;e+=Math.abs(e1)/3;if(k==='sharpen')p[i+n]=src[i+n]+e1*1.8}if(k==='edgeglow'){let hi=rgb(s.light);for(let n=0;n<3;n++)p[i+n]=Math.min(255,src[i+n]*.3+hi[n]*cl(e/32))}}
    else if(k==='anaglyph'){p[i]=src[idx(u-cell*.5,y)];p[i+1]=src[idx(u+cell*.5,y)+1];p[i+2]=src[idx(u+cell*.5,y)+2]}
    else if(k==='cyanotype'){p[i]=mix(7,225,l);p[i+1]=mix(31,243,l);p[i+2]=mix(83,249,l)}
    else if(k==='crt'){let f=(y%3===0?.55:1)*cl(1-Math.hypot(dx/w,dy/h)*.5);for(let n=0;n<3;n++)p[i+n]*=f}
   }
  }
  ctx.putImageData(im,0,0);x.drawImage(c,0,0,W,H);
 }
 // Crossfade via premultiplied compositing, avoiding additive opacity from drawing source over itself.
 q.save();q.globalAlpha=1-a;q.drawImage(input,0,0,W,H);q.globalCompositeOperation='lighter';q.globalAlpha=a;q.drawImage(art,0,0);q.restore();
}

let cache=null,cacheKey='';
function render(c,W,H,s,t,input){
 const x=c.getContext('2d');if(!input)return;
 s=Object.assign({},state,s);const k=s.kind,a=cl(s.amount),r=s.angle*Math.PI/180,short=Math.min(W,H),step=Math.max(1,Math.round(short/Math.max(1,s.scale))),phase=s.phase*Math.PI*2;
 const key=input.sig==null?'':JSON.stringify([input.sig,W,H,s.kind,s.dark,s.mid,s.light,s.amount,s.threshold,s.levels,s.scale,s.angle,s.seed,s.phase,s.hue,s.saturation,s.gamma,s.black,s.white]);
 if(key&&key===cacheKey&&cache){x.drawImage(cache,0,0);return}
 const out=document.createElement('canvas');out.width=W;out.height=H;const q=out.getContext('2d',{willReadFrequently:true});
 if(extraSet.has(k)){extendedRender(q,W,H,s,input);x.drawImage(out,0,0);cache=out;cacheKey=key;return}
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
const ex=s=>extraSet.has(s.kind);
tabs[0].sections[0].controls.push(sl('scale','Cell density / radius',8,160,1,ex),sl('levels','Contour bands',2,24,1,is('topography')),sl('angle','Direction',0,360,1,is('crosscell','diamondcell','diagcell','flowfield','motionblur','shear')),sl('seed','Seed',0,9999,1,is('braille','stipple','pointillism','flowfield','frostglass')),sl('phase','Phase',0,1,.01,is('flowfield','fluteglass','reedglass','hammerglass','rippleglass','zigzag')),sl('threshold','Threshold',0,1,.01,is('pixelsort','bloom')));
tabs[0].sections.push({title:'Glyph and contour colors',show:is('ascii','asciidense','blockglyph','braille','stipple','ledmatrix','topography','edgeglow'),controls:[{type:'color',key:'dark',label:'Ink / background',show:is('ascii','asciidense','blockglyph','braille','stipple','ledmatrix')},{type:'color',key:'light',label:'Glyph / highlight',show:is('ascii','asciidense','blockglyph','braille','stipple','topography','edgeglow')}]});
return {extra,TOOL:{state,tabs,pose:['amount','threshold','scale','angle','phase','hue','saturation','gamma','black','white'],render},modes};
})();
