/* Phase 1: local, stackable image treatments. Alpha is preserved; sizes scale with the frame. */
const FX2=(()=>{
const state={kind:'duotone',dark:'#101113',mid:'#a10700',light:'#f1f0ec',amount:1,threshold:.5,levels:4,scale:80,angle:0,seed:42,phase:0,hue:45,saturation:1.5,gamma:1.3,black:0.08,white:.92,warp:.5,contrast:1,brightness:0,wrap:'clamp'};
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

const batch8=[
 ['Bayer 2×2','bayer2','Advanced dithering'],['Bayer 8×8','bayer8','Advanced dithering'],['Bayer 16×16','bayer16','Advanced dithering'],['Stucki diffusion','stucki','Advanced dithering'],['Sierra Lite','sierra','Advanced dithering'],['High-pass noise dither','highpassdither','Advanced dithering'],['Radial dither','radialdither','Advanced dithering'],['Horizontal line dither','hdither','Advanced dithering'],['Vertical line dither','vdither','Advanced dithering'],['Diagonal line dither','ddither','Advanced dithering'],
 ['Tinted glass','tintglass','Glass & refraction'],['Shattered glass','shatterglass','Glass & refraction'],['Vitrine glass','vitrineglass','Glass & refraction'],['Ice crackle','iceglass','Glass & refraction'],['Chevron prism','chevronglass','Glass & refraction'],['Seeded bubble glass','bubbleglass','Glass & refraction'],['Jelly refraction','jellyglass','Glass & refraction'],
 ['Comic ink','comicink','Illustration & signal'],['Pencil sketch','pencilsketch','Illustration & signal'],['Engraved lines','engraved','Illustration & signal'],['Woodcut','woodcut','Illustration & signal'],['Mezzotint','mezzotint','Illustration & signal'],['Pop art','popart','Illustration & signal'],['CMYK ink dots','cmykdots','Illustration & signal'],
 ['Block corruption','blockglitch','Signal & optics'],['Compression glitch','compressglitch','Signal & optics'],['Low fidelity','lofi','Signal & optics'],['Forensic edges','forensic','Signal & optics'],['Signal sweep','signalsweep','Signal & optics'],['Optical prism','prism','Signal & optics'],['Lens aberration','lensaberr','Signal & optics'],['Thermal palette','heatmap','Signal & optics'],['Neon contours','neoncontour','Signal & optics'],['Grayscale','grayscale','Color adjustments'],['Color wash','colorwash','Color adjustments'],['Median denoise','median','Focus & light'],['Diffuse pixels','diffuse','Focus & light'],
 ['Oil brush','oilbrush','Material studies'],['Watercolor wash','waterwash','Material studies'],['Iridescent film','thinfilm','Material studies'],['Marble veins','marble','Material studies'],['Liquid metal study','liquidmetal2d','Material studies'],['Crystalline facets','crystal','Material studies'],['Relief waves','reliefwaves','Material studies'],['Recursive frame','recursive','Distortion & repetition']
];
const batch8Set=new Set(batch8.map(e=>e[1])),dither8=new Set(batch8.slice(0,10).map(e=>e[1]));
extra.push(...batch8);
const bayerValue=(x,y,n)=>{let v=0;for(let bit=1;bit<n;bit*=2){const a=(x&bit)?1:0,b=(y&bit)?1:0;v=v*4+[0,2,3,1][a+2*b]}return (v+.5)/(n*n)};
function batch8Render(q,W,H,s,input){
 const k=s.kind,amount=cl(s.amount);if(!amount){q.drawImage(input,0,0,W,H);return}
 const mk=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const cap=dither8.has(k)?Math.max(12,Math.min(300,Math.round(s.scale))):900,ratio=Math.min(1,cap/Math.max(W,H)),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio)),c=mk(w,h),x=c.getContext('2d',{willReadFrequently:true});
 x.drawImage(input,0,0,w,h);
 const im=x.getImageData(0,0,w,h),p=im.data,src=new Uint8ClampedArray(p),m=Math.min(w,h),size=Math.max(2,m/Math.max(4,s.scale)*3),angle=s.angle*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle),phase=s.phase*2*Math.PI,lo=rgb(s.dark),mid=rgb(s.mid),hi=rgb(s.light);
 const at=(u,v)=>(Math.max(0,Math.min(h-1,Math.round(v)))*w+Math.max(0,Math.min(w-1,Math.round(u))))*4;
 const L=i=>(.2126*src[i]+.7152*src[i+1]+.0722*src[i+2])/255;
 const frac=v=>v-Math.floor(v),noise=(u,v)=>rnd(u,v,s.seed),paint=(i,a,b,t)=>{for(let z=0;z<3;z++)p[i+z]=mix(a[z],b[z],cl(t))},tone=(i,t)=>paint(i,lo,hi,t);
 const gradient=(u,v)=>{let gx=L(at(u+1,v))-L(at(u-1,v)),gy=L(at(u,v+1))-L(at(u,v-1));return [gx,gy,Math.hypot(gx,gy)]};
 if(k==='recursive'){
  x.clearRect(0,0,w,h);for(let i=0;i<Math.max(2,Math.min(10,Math.round(s.levels)));i++){let f=Math.pow(.68,i);x.save();x.translate(w/2,h/2);x.rotate(angle*i);x.drawImage(input,-w*f/2,-h*f/2,w*f,h*f);x.restore()}
 }else if(dither8.has(k)){
  const diff=k==='stucki'||k==='sierra',field=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let u=0;u<w;u++)field[y*w+u]=L(at(u,y));
  const add=(u,v,e)=>{if(u>=0&&u<w&&v>=0&&v<h&&src[at(u,v)+3])field[v*w+u]+=e};
  for(let y=0;y<h;y++)for(let u=0;u<w;u++){const i=at(u,y);if(!src[i+3])continue;let l=field[y*w+u],t=s.threshold;
   if(k.startsWith('bayer')){let n=Number(k.slice(5));t+=bayerValue(u,y,n)-.5}
   else if(k==='highpassdither'){t+=cl(.5+noise(u,y)-(noise(u-1,y)+noise(u+1,y)+noise(u,y-1)+noise(u,y+1))/4)-.5}
   else if(k==='radialdither')t+=frac(Math.hypot(u-w/2,y-h/2)/3+phase/(2*Math.PI))-.5;
   else if(k==='hdither')t+=frac(y/3)-.5;
   else if(k==='vdither')t+=frac(u/3)-.5;
   else if(k==='ddither')t+=frac((u+y)/4)-.5;
   let out=l>=t?1:0; if(diff){const e=l-out,weights=k==='stucki'?[[1,0,8],[2,0,4],[-2,1,2],[-1,1,4],[0,1,8],[1,1,4],[2,1,2],[-2,2,1],[-1,2,2],[0,2,4],[1,2,2],[2,2,1]]:[[1,0,2],[-1,1,1],[0,1,1]];for(const [dx,dy,a] of weights)add(u+dx,y+dy,e*a/(k==='stucki'?42:4))}
   tone(i,out);
  }x.putImageData(im,0,0)
 }else{
  const sites=(u,y)=>{const gx=Math.floor(u/size),gy=Math.floor(y/size);let d1=Infinity,d2=Infinity,sx=0,sy=0;for(let j=-1;j<=1;j++)for(let n=-1;n<=1;n++){let a=(gx+n+noise(gx+n,gy+j))*size,b=(gy+j+rnd(gx+n,gy+j,s.seed+1))*size,d=(a-u)*(a-u)+(b-y)*(b-y);if(d<d1){d2=d1;d1=d;sx=a;sy=b}else if(d<d2)d2=d}return [sx,sy,Math.sqrt(d2)-Math.sqrt(d1)]};
  for(let y=0;y<h;y++)for(let u=0;u<w;u++){
   const i=at(u,y);if(!src[i+3])continue;let l=L(i),dx=u-w/2,dy=y-h/2,fx=frac(u/size)-.5,fy=frac(y/size)-.5,theta=(u*co+y*si)/size,rx=u,ry=y,highlight=0, j=i;
   if(k==='tintglass'){paint(i,src.subarray(i,i+3),mid,.32);continue}
   if(k==='shatterglass'||k==='iceglass'||k==='crystal'){const [a,b,e]=sites(u,y);if(k==='crystal'){j=at(a,b);for(let z=0;z<3;z++)p[i+z]=src[j+z]*(.75+.25*noise(Math.floor(a/size),Math.floor(b/size)));if(e<.7)for(let z=0;z<3;z++)p[i+z]*=.65;continue}rx+=(a-u)*.4;ry+=(b-y)*.4;highlight=k==='iceglass'?cl(1-e/(size*.09))*.7:cl(1-e/(size*.05))*.5}
   else if(k==='vitrineglass'){rx+=Math.sin(theta*2*Math.PI+phase)*size*.12;highlight=Math.pow(cl(1-Math.abs(frac(u/w+y/h*.35)-.3)*9),3)*.7}
   else if(k==='chevronglass'){rx+=Math.sin((u/size+Math.abs(fy))*Math.PI*2+phase)*size*.7;ry+=Math.sin(fy*Math.PI*2)*size*.23}
   else if(k==='bubbleglass'){let gx=Math.floor(u/size),gy=Math.floor(y/size),a=fx-(noise(gx,gy)-.5)*.4,b=fy-(rnd(gx,gy,s.seed+7)-.5)*.4,r=Math.hypot(a,b),R=.18+.25*noise(gy,gx);if(r<R){rx-=a*size*.65;ry-=b*size*.65;highlight=cl(1-Math.abs(r-R*.85)/(R*.25))*.45}}
   else if(k==='jellyglass'){rx+=Math.sin(y/size*.9+phase+Math.sin(u/size))*size*.8;ry+=Math.cos(u/size*.9+phase+Math.sin(y/size))*size*.8}
   else if(k==='blockglitch'||k==='compressglitch'){let bx=Math.floor(u/size),by=Math.floor(y/size);if(noise(bx,by)>s.threshold){rx+=(noise(bx,by)-.5)*size*7;ry+=k==='compressglitch'?(noise(by,bx)-.5)*size*2:0}if(k==='compressglitch'&&noise(bx,by)>.75){rx=Math.floor(rx/4)*4;ry=Math.floor(ry/4)*4}}
   else if(k==='lofi'){rx=Math.floor(u/Math.max(2,size*.35))*Math.max(2,size*.35);ry=Math.floor(y/Math.max(2,size*.35))*Math.max(2,size*.35)}
   else if(k==='diffuse'){rx+=(noise(u,y)-.5)*size;ry+=(rnd(u,y,s.seed+1)-.5)*size}
   if(rx!==u||ry!==y||highlight){j=at(rx,ry);for(let z=0;z<3;z++)p[i+z]=mix(src[j+z],255,highlight);p[i+3]=src[j+3]}
   if(k==='comicink'||k==='pencilsketch'||k==='woodcut'||k==='forensic'||k==='neoncontour'){
    let [gx,gy,e]=gradient(u,y),v=cl(e*5),bands=Math.max(2,Math.round(s.levels));if(k==='comicink')for(let z=0;z<3;z++)p[i+z]=Math.round(src[i+z]/255*(bands-1))*255/(bands-1)*(1-v);
    else if(k==='pencilsketch')tone(i,cl(.8+.2*l-v*.9+(noise(u,y)-.5)*.1));
    else if(k==='woodcut')tone(i,(l>.58||l>.27&&frac(theta*2)>.45)&&v<.45?1:0);
    else if(k==='forensic')paint(i,lo,hi,cl(v*1.5+(frac(u/size)<.04||frac(y/size)<.04?.2:0)));
    else paint(i,lo,hi,cl(Math.pow(v,.55)));
   }else if(k==='engraved'){tone(i,Math.abs(Math.sin(theta*Math.PI+phase))<1-l?0:1)}
   else if(k==='mezzotint'){tone(i,cl(l+(noise(u,y)-.5)*.85)>.5?1:0)}
   else if(k==='popart'){paint(i,l<.5?lo:mid,l<.5?mid:hi,l<.5?Math.round(l*4)/2:Math.round((l-.5)*4)/2)}
   else if(k==='cmykdots'){const r=src[i]/255,g=src[i+1]/255,b=src[i+2]/255,black=1-Math.max(r,g,b),inks=[(1-r-black)/Math.max(.001,1-black),(1-g-black)/Math.max(.001,1-black),(1-b-black)/Math.max(.001,1-black),black],angles=[.26,1.31,0,.79],out=[255,255,255];for(let z=0;z<4;z++){let a=angles[z]+angle,X=frac((u*Math.cos(a)+y*Math.sin(a))/size)-.5,Y=frac((-u*Math.sin(a)+y*Math.cos(a))/size)-.5;if(Math.hypot(X,Y)<Math.sqrt(inks[z])*.65){if(z===3)out.fill(25);else out[z]*=.12}}for(let z=0;z<3;z++)p[i+z]=out[z]}
   else if(k==='lofi'){for(let z=0;z<3;z++)p[i+z]=Math.round(p[i+z]/51)*51*(.9+.1*noise(u,y))}
   else if(k==='signalsweep'){const a=Math.pow(cl(1-Math.abs(frac(y/h-phase/(2*Math.PI))-.5)*7),2);paint(i,src.subarray(i,i+3),hi,a*.8)}
   else if(k==='prism'||k==='lensaberr'){let d=k==='prism'?size*.9:Math.hypot(dx,dy)*.07;p[i]=src[at(u+co*d,y+si*d)];p[i+2]=src[at(u-co*d,y-si*d)+2]}
   else if(k==='heatmap'){let colors=[[8,6,65],[75,0,130],[215,25,70],[255,145,0],[255,250,190]],t=l*4,n=Math.min(3,Math.floor(t));paint(i,colors[n],colors[n+1],t-n)}
   else if(k==='grayscale'){for(let z=0;z<3;z++)p[i+z]=l*255}
   else if(k==='colorwash'){paint(i,src.subarray(i,i+3),mid,.45)}
   else if(k==='median'){for(let z=0;z<3;z++){let a=[];for(let v=-1;v<=1;v++)for(let n=-1;n<=1;n++)a.push(src[at(u+n,y+v)+z]);a.sort((a,b)=>a-b);p[i+z]=a[4]}}
   else if(k==='oilbrush'||k==='waterwash'){const n=k==='oilbrush'?2:1,step=Math.max(1,Math.round(size*.22));for(let z=0;z<3;z++){let sum=0,count=0;for(let v=-n;v<=n;v++)for(let a=-n;a<=n;a++){sum+=src[at(u+a*step,y+v*step)+z];count++}let value=sum/count;if(k==='oilbrush')value=Math.round(value/32)*32;else value=mix(value,hi[z],.16)+(noise(u,y)-.5)*15;p[i+z]=value}}
   else if(k==='thinfilm'){let [gx,gy,e]=gradient(u,y),a=l*6+gx*2+gy*3+phase;for(let z=0;z<3;z++)p[i+z]=mix(src[i+z],127+127*Math.sin(a+z*2*Math.PI/3),.7)}
   else if(k==='marble'){let a=Math.sin(theta*.85+Math.sin(y/size*.4+phase)*2+Math.cos(u/size*.28)*1.5+l*3),v=Math.pow(Math.abs(a),.22);tone(i,v)}
   else if(k==='liquidmetal2d'){let [gx,gy,e]=gradient(u,y),a=l*7+gx*4+gy*3+phase,v=.5+.5*Math.sin(a);paint(i,lo,hi,v)}
   else if(k==='reliefwaves'){let a=Math.sin(theta*2*Math.PI+phase+l*4),b=Math.cos(theta*2*Math.PI+phase+l*4);for(let z=0;z<3;z++)p[i+z]=mix(src[i+z],cl(.5+a*.27+b*.18)*255,.65)}
  }x.putImageData(im,0,0)
 }
 q.save();q.globalAlpha=1-amount;q.drawImage(input,0,0,W,H);q.globalCompositeOperation='lighter';q.globalAlpha=amount;q.imageSmoothingEnabled=!dither8.has(k);q.drawImage(c,0,0,W,H);q.restore();
}


/* FILTR-inspired original CPU kernels. */
const filtrModes=[
['Sine displacement','sinedisplace','Displacement & refraction'],['Cubic grid displacement','cubicdisplace','Displacement & refraction'],['Smooth noise displacement','noisedisplace','Displacement & refraction'],['Luminance displacement','lumadisplace','Displacement & refraction'],['Lens grid','lensgrid','Displacement & refraction'],['Warp grid 1D','warpgrid1','Displacement & refraction'],['Warp grid 2D','warpgrid2','Displacement & refraction'],['Separated warp grid','warpgridsep','Displacement & refraction'],['Stochastic blur','stochasticblur','Focus & light'],['Gradient map','gradientmap','Color adjustments'],['Luminance bands','lumabands','Color adjustments'],['Relief lighting','relieflight','Surface & light'],['Color correction','colorcorrect','Color adjustments']];
const filtrSet=new Set(filtrModes.map(e=>e[1])),filtrDisplace=new Set(filtrModes.slice(0,8).map(e=>e[1]));extra.push(...filtrModes);
function filtrRender(q,W,H,s,input){
 const k=s.kind,amount=cl(s.amount);if(!amount){q.drawImage(input,0,0,W,H);return}
 const ratio=Math.min(1,960/Math.max(W,H)),w=Math.max(1,Math.round(W*ratio)),h=Math.max(1,Math.round(H*ratio)),c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(input,0,0,w,h);const im=x.getImageData(0,0,w,h),p=im.data,src=new Uint8ClampedArray(p);
 const m=Math.min(w,h),freq=Math.max(2,Math.min(80,s.scale)),cell=m/freq,angle=s.angle*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle),phase=s.phase*Math.PI*2,depth=cl(s.warp),amp=m*.14*depth;
 const lo=rgb(s.dark),mid=rgb(s.mid),hi=rgb(s.light),idx=(u,v)=>(Math.max(0,Math.min(h-1,Math.round(v)))*w+Math.max(0,Math.min(w-1,Math.round(u))))*4;
 const lum=i=>(.2126*src[i]+.7152*src[i+1]+.0722*src[i+2])/255,fract=v=>v-Math.floor(v),smooth=t=>t*t*(3-2*t);
 const noise=(u,v,seed)=>{const a=Math.floor(u),b=Math.floor(v),X=smooth(fract(u)),Y=smooth(fract(v));return mix(mix(rnd(a,b,seed),rnd(a+1,b,seed),X),mix(rnd(a,b+1,seed),rnd(a+1,b+1,seed),X),Y)};
 const wrap=(v,n)=>{if(s.wrap==='repeat')return ((v%n)+n)%n;if(s.wrap==='mirror'){const a=((v%(2*n))+2*n)%(2*n);return Math.max(0,Math.min(n-1,a<n?a:2*n-a-1))}return Math.max(0,Math.min(n-1,v))};
 const sample=(u,v,out,i)=>{if(s.wrap==='transparent'&&(u<0||u>w-1||v<0||v>h-1)){out.fill(0,i,i+4);return}const a=wrap(u,w),b=wrap(v,h),a0=Math.floor(a),b0=Math.floor(b),a1=wrap(a0+1,w),b1=wrap(b0+1,h),fx=a-a0,fy=b-b0;
 const j=(b0*w+a0)*4,j1=(b0*w+a1)*4,j2=(b1*w+a0)*4,j3=(b1*w+a1)*4,alpha=mix(mix(src[j+3],src[j1+3],fx),mix(src[j2+3],src[j3+3],fx),fy);out[i+3]=alpha;
 for(let z=0;z<3;z++)out[i+z]=alpha>0?mix(mix(src[j+z]*src[j+3],src[j1+z]*src[j1+3],fx),mix(src[j2+z]*src[j2+3],src[j3+z]*src[j3+3],fx),fy)/alpha:0};
 const radius=depth*m*.035,pivot=Math.max(.01,Math.min(.99,s.threshold)),n=Math.max(2,Math.round(s.levels));
 for(let y=0;y<h;y++)for(let u=0;u<w;u++){let i=(y*w+u)*4,l=lum(i),X=(u*co+y*si)/Math.max(.01,cell),Y=(-u*si+y*co)/Math.max(.01,cell),a=fract(X)-.5,b=fract(Y)-.5,dx=0,dy=0,shade=0;
 if(filtrDisplace.has(k)){
 if(k==='sinedisplace')dx=Math.sin(Y*2*Math.PI+phase)*amp;
 else if(k==='cubicdisplace'){const f=v=>Math.pow(Math.sin(v*2*Math.PI+phase),3);dx=f(Y)*amp;dy=f(X)*amp*.55}
 else if(k==='noisedisplace'){dx=(noise(X+Math.cos(phase),Y+Math.sin(phase),s.seed)-.5)*amp*2;dy=(noise(X+Math.cos(phase),Y+Math.sin(phase),s.seed+1)-.5)*amp*2}
 else if(k==='lumadisplace')dx=(l-.5)*amp*2;
 else if(k==='lensgrid'){const f=Math.max(0,1-Math.hypot(a,b)/.7);dx=-a*cell*f*depth*2;dy=-b*cell*f*depth*2;shade=(a*.7+b*.7)*f*depth*.8}
 else if(k==='warpgrid1')dx=Math.sin(Y*2*Math.PI+phase)*cell*depth;
 else if(k==='warpgrid2'){dx=Math.sin(Y*2*Math.PI+phase)*cell*depth;dy=Math.sin(X*2*Math.PI+phase)*cell*depth}
 else if(k==='warpgridsep'){dx=Math.sin(X*2*Math.PI+phase)*cell*depth;dy=Math.sin(Y*2*Math.PI+phase)*cell*depth}
 sample(u+co*dx-si*dy,y+si*dx+co*dy,p,i);if(shade&&p[i+3])for(let z=0;z<3;z++)p[i+z]=cl(p[i+z]/255+shade)*255;
 }else if(k==='stochasticblur'){let r=0,g=0,b=0,A=0;for(let j=0;j<9;j++){const t=j*2.399963+phase+rnd(u,y,s.seed)*.5,d=radius*Math.sqrt(j/8),a=idx(u+Math.cos(t)*d,y+Math.sin(t)*d),v=src[a+3]/255;r+=src[a]*v;g+=src[a+1]*v;b+=src[a+2]*v;A+=v}p[i]=A?r/A:0;p[i+1]=A?g/A:0;p[i+2]=A?b/A:0;p[i+3]=A*255/9}
 else if(k==='gradientmap'){const a=l<pivot?lo:mid,b=l<pivot?mid:hi,t=l<pivot?l/pivot:(l-pivot)/(1-pivot);for(let z=0;z<3;z++)p[i+z]=mix(a[z],b[z],t)}
 else if(k==='lumabands'){const v=cl(l+(s.threshold-.5)),f=.5+.5*Math.cos((v*n+s.phase)*Math.PI*2);for(let z=0;z<3;z++)p[i+z]=mix(lo[z],hi[z],mix(v,f,depth))}
 else if(k==='relieflight'){const d=Math.max(1,Math.round(m/freq)),gx=lum(idx(u+d,y))-lum(idx(u-d,y)),gy=lum(idx(u,y+d))-lum(idx(u,y-d)),light=cl(.5+(gx*co+gy*si)*depth*3);for(let z=0;z<3;z++)p[i+z]=cl(src[i+z]/255*.45+light*.55)*255}
 else if(k==='colorcorrect'){for(let z=0;z<3;z++){let v=l+(src[i+z]/255-l)*s.saturation;p[i+z]=cl((v-.5)*s.contrast+.5+s.brightness)*255}}
 }
 x.putImageData(im,0,0);q.save();q.globalAlpha=1-amount;q.drawImage(input,0,0,W,H);q.globalCompositeOperation='lighter';q.globalAlpha=amount;q.drawImage(c,0,0,W,H);q.restore();
}

/* Units system: Shape x Pattern x Mapping x Palette. One engine, many identities. */
extra.push(['Units system','units','Shape systems']);
Object.assign(state,{shape:'circle',layout:'grid',shapeSize:.85,shapeRatio:1,shapeRadius:.3,shapeStroke:0,shapeRotate:0,shapeJitter:0,sizeVar:0,mapSource:'luma',mapTarget:'size',mapAmount:1,mapInvert:0,palette:'source',nest:1,material:'flat',glow:0,edge:0,grain:0,layoutWarp:.5,glyph:'A',shapeImg:'',mirror:'none',progress:0,altRows:0,dropout:0,paletteLock:0});
const UNIT_SHAPES=[['Circle','circle'],['Ring','ring'],['Square','square'],['Rounded','rounded'],['Vertical bar','barv'],['Horizontal bar','barh'],['Diamond','diamond'],['Triangle','triangle'],['Hexagon','hexagon'],['Star','star'],['Cross','cross'],['Pill','pill'],['Line','line'],['Glyph','glyph'],['Image / logo','image']];
const UNIT_ICONS={circle:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><circle cx='10' cy='10' r='6' fill='currentColor'/></svg>",ring:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><circle cx='10' cy='10' r='6'/></svg>",square:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><rect x='4' y='4' width='12' height='12' fill='currentColor'/></svg>",rounded:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><rect x='4' y='4' width='12' height='12' rx='4' fill='currentColor'/></svg>",barv:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><rect x='7.5' y='3' width='5' height='14' fill='currentColor'/></svg>",barh:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><rect x='3' y='7.5' width='14' height='5' fill='currentColor'/></svg>",diamond:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><path d='M10 3l7 7-7 7-7-7z' fill='currentColor'/></svg>",triangle:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><path d='M10 3l7.5 13h-15z' fill='currentColor'/></svg>",hexagon:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><path d='M10 3l6 3.5v7L10 17l-6-3.5v-7z' fill='currentColor'/></svg>",star:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><path d='M10 2.5l2.2 4.8 5.2.6-3.9 3.5 1.1 5.2L10 14l-4.6 2.6 1.1-5.2L2.6 7.9l5.2-.6z' fill='currentColor'/></svg>",cross:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><path d='M8 3h4v5h5v4h-5v5H8v-5H3V8h5z' fill='currentColor'/></svg>",pill:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><rect x='2.5' y='6.5' width='15' height='7' rx='3.5' fill='currentColor'/></svg>",line:"<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linejoin='round'><path d='M4 16L16 4'/></svg>"};
UNIT_ICONS.glyph="<svg width='20' height='20' viewBox='0 0 20 20' fill='currentColor'><text x='10' y='15' font-size='14' font-weight='700' text-anchor='middle'>A</text></svg>";UNIT_ICONS.image="<svg width='20' height='20' viewBox='0 0 20 20' fill='none' stroke='currentColor' stroke-width='1.6'><rect x='3' y='4' width='14' height='12'/><path d='M3 14l4-4 3 3 3-3 4 4'/></svg>";
UNIT_SHAPES.forEach(e=>{e[2]=UNIT_ICONS[e[1]]});
let unitImgVer=0;const unitImgs=new Map();function unitImg(src){if(!src)return null;let e=unitImgs.get(src);if(!e){e={img:new Image(),ok:false};e.img.onload=()=>{e.ok=true;unitImgVer++;try{TL.dirty=true}catch(err){}};e.img.src=src;unitImgs.set(src,e)}return e.ok?e.img:null}
const UNIT_LAYOUTS=[['Square grid','grid'],['Hex grid','hex'],['Brick','brick'],['Concentric','concentric'],['Spiral','spiral'],['Radial','radial'],['Diagonal','diagonal'],['Wave rows','wave'],['Flow field','flow'],['Scan lines','lines']];
const UNIT_SOURCES=[['Brightness','luma'],['Red','red'],['Green','green'],['Blue','blue'],['Hue','hue'],['Saturation','sat'],['Alpha','alpha'],['Edges','edge'],['Centre distance','center'],['Angle','angle'],['Fake lighting','light'],['Top to bottom','ydown'],['Noise','noise']];
const UNIT_MATERIALS=[['Flat','flat'],['Glossy','glossy'],['Neon','neon'],['Embossed','emboss']];
const UNIT_TARGETS=[['Size','size'],['Opacity','opacity'],['Rotation','rotation'],['Colour','color'],['Push out','push']];
function unitPath(x,shape,w,h,r,stroke){
 const a=w/2,b=h/2;x.beginPath();
 switch(shape){
  case 'ring':x.ellipse(0,0,a,b,0,0,Math.PI*2);break;
  case 'line':x.moveTo(-a,0);x.lineTo(a,0);break;
  case 'square':case 'barv':case 'barh':x.rect(-a,-b,w,h);break;
  case 'rounded':{const rr=Math.min(a,b)*Math.max(0,Math.min(1,r*2));x.roundRect?x.roundRect(-a,-b,w,h,rr):x.rect(-a,-b,w,h);break}
  case 'pill':{const rr=Math.min(a,b);x.roundRect?x.roundRect(-a,-b,w,h,rr):x.rect(-a,-b,w,h);break}
  case 'diamond':x.moveTo(0,-b);x.lineTo(a,0);x.lineTo(0,b);x.lineTo(-a,0);x.closePath();break;
  case 'triangle':x.moveTo(0,-b);x.lineTo(a,b*.8);x.lineTo(-a,b*.8);x.closePath();break;
  case 'hexagon':for(let i=0;i<6;i++){const t=i*Math.PI/3;x[i?'lineTo':'moveTo'](Math.cos(t)*a,Math.sin(t)*b)}x.closePath();break;
  case 'star':for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,m=i%2?.45:1;x[i?'lineTo':'moveTo'](Math.cos(t)*a*m,Math.sin(t)*b*m)}x.closePath();break;
  case 'cross':{const t=.32;x.rect(-a*t,-b,2*a*t,h);x.rect(-a,-b*t,w,2*b*t);break}
  default:x.ellipse(0,0,a,b,0,0,Math.PI*2)
 }
}
const tintCache=new Map();
function tint(im,css,px){const key=css+'|'+px+'|'+im.src.length;let c=tintCache.get(key);if(c)return c;const n=Math.max(2,Math.min(128,px)),cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d');const r=Math.min(n/im.width,n/im.height);g.drawImage(im,(n-im.width*r)/2,(n-im.height*r)/2,im.width*r,im.height*r);g.globalCompositeOperation='source-in';g.fillStyle=css;g.fillRect(0,0,n,n);if(tintCache.size>400)tintCache.clear();tintCache.set(key,cv);return cv}
function unitsRender(q,W,H,s,input){
 const a=cl(s.amount);if(!a){q.drawImage(input,0,0,W,H);return}
 const short=Math.min(W,H),step=Math.max(3,short/Math.max(8,Math.min(160,s.scale)));
 const sr=Math.min(1,700/Math.max(W,H)),sw=Math.max(2,Math.round(W*sr)),sh=Math.max(2,Math.round(H*sr)),sm=document.createElement('canvas');sm.width=sw;sm.height=sh;
 const sx=sm.getContext('2d',{willReadFrequently:true});sx.drawImage(input,0,0,sw,sh);const p=sx.getImageData(0,0,sw,sh).data;
 const px=(X,Y)=>(Math.max(0,Math.min(sh-1,Math.round(Y*sr)))*sw+Math.max(0,Math.min(sw-1,Math.round(X*sr))))*4;
 const lum=i=>(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255;
 const hsv=i=>{const r=p[i]/255,g=p[i+1]/255,b=p[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4}return [h/6,mx?d/mx:0]};
 const src=(X,Y)=>{const i=px(X,Y);switch(s.mapSource){case 'red':return p[i]/255;case 'green':return p[i+1]/255;case 'blue':return p[i+2]/255;case 'hue':return hsv(i)[0];case 'sat':return hsv(i)[1];case 'alpha':return p[i+3]/255;
  case 'edge':{const d=Math.max(1,Math.round(step*sr*.5)*4),L=lum(i),g=Math.abs(lum(Math.max(0,i-d))-L)+Math.abs(lum(Math.min(p.length-4,i+d))-L);return cl(g*3)}
  case 'center':return cl(1-Math.hypot(X-W/2,Y-H/2)/(Math.hypot(W,H)/2));
  case 'light':{const d=Math.max(1,Math.round(step*sr*.5))*4,i1=Math.max(0,i-d),i2=Math.min(p.length-4,i+d),i3=Math.max(0,i-d*sw),i4=Math.min(p.length-4,i+d*sw);return cl(.5+((lum(i1)-lum(i2))+(lum(i3)-lum(i4)))*1.6)}case 'angle':return (Math.atan2(Y-H/2,X-W/2)/Math.PI+1)/2;case 'ydown':return cl(Y/H);case 'noise':return rnd(Math.round(X/step),Math.round(Y/step),s.seed);default:return lum(i)}};
 const bg=rgb(s.dark),c1=rgb(s.light),c2=rgb(s.mid),mixc=(u,v,t)=>[mix(u[0],v[0],t),mix(u[1],v[1],t),mix(u[2],v[2],t)];
 const art=document.createElement('canvas');art.width=W;art.height=H;const x=art.getContext('2d');
 x.fillStyle=s.dark;x.fillRect(0,0,W,H);
 const pts=[];const L=s.layout;
 if(L==='concentric'){const cx=W/2,cy=H/2,R=Math.hypot(W,H)/2;pts.push([cx,cy,0]);for(let r=step;r<R;r+=step){const n=Math.max(6,Math.round(2*Math.PI*r/step));for(let i=0;i<n;i++){const t=i/n*Math.PI*2+(s.phase||0)*Math.PI*2,X=cx+Math.cos(t)*r,Y=cy+Math.sin(t)*r;if(X>-step&&X<W+step&&Y>-step&&Y<H+step)pts.push([X,Y,t])}}}
 else if(L==='spiral'){const cx=W/2,cy=H/2,R=Math.hypot(W,H)/2,pitch=step*1.0;let t=Math.PI*2*.5;pts.push([cx,cy,0]);while(true){const r=pitch*t/(Math.PI*2);if(r>R)break;const X=cx+Math.cos(t+(s.phase||0)*6.283)*r,Y=cy+Math.sin(t+(s.phase||0)*6.283)*r;if(X>-step&&X<W+step&&Y>-step&&Y<H+step)pts.push([X,Y,t+(s.phase||0)*6.283]);t+=step/Math.max(step*.5,r)}}
 else if(L==='radial'){const cx=W/2,cy=H/2,R=Math.hypot(W,H)/2,n=Math.max(6,Math.round(2*Math.PI*(short*.28)/step));for(let k=0;k<n;k++){const t=k/n*Math.PI*2+(s.phase||0)*6.283;for(let r=step;r<R;r+=step){const X=cx+Math.cos(t)*r,Y=cy+Math.sin(t)*r;if(X>-step&&X<W+step&&Y>-step&&Y<H+step)pts.push([X,Y,t])}}}
 else if(L==='diagonal'){const cx=W/2,cy=H/2,R=Math.hypot(W,H)/2,c=Math.SQRT1_2;let j=0;for(let v=-R;v<R;v+=step,j++)for(let u=-R,i=0;u<R;u+=step,i++){const X=cx+(u-v)*c,Y=cy+(u+v)*c;if(X>-step&&X<W+step&&Y>-step&&Y<H+step)pts.push([X,Y,0,i,j])}}
 else if(L==='wave'||L==='flow'||L==='lines'){const cx=L==='lines'?step*.45:step,rowH=step;let j=0;const A=s.layoutWarp*step*2.2,f=Math.PI*2/(step*10),ph=(s.phase||0)*6.283;for(let Y=rowH/2;Y<H+rowH;Y+=rowH,j++){for(let X=cx/2,i=0;X<W+cx;X+=cx,i++){if(L==='wave')pts.push([X,Y+Math.sin(X*f+j*.6+ph)*A,Math.cos(X*f+j*.6+ph)*s.layoutWarp,i,j]);else if(L==='flow'){const ang=(rnd(Math.floor(X/(step*6)),Math.floor(Y/(step*6)),s.seed)+Math.sin(X*f*.5+Y*f*.3+ph)*.5)*Math.PI*2,m=s.layoutWarp*step*1.4;pts.push([X+Math.cos(ang)*m,Y+Math.sin(ang)*m,ang,i,j])}else pts.push([X,Y,0,i,j])}}}
 else{const rowH=L==='hex'?step*.866:step;let j=0;for(let Y=rowH/2;Y<H+rowH;Y+=rowH,j++){const off=(L==='hex'||L==='brick')&&j%2?step/2:0;for(let X=step/2+off,i=0;X<W+step;X+=step,i++)pts.push([X,Y,0,i,j])}}
 const rot0=s.shapeRotate*Math.PI/180,ratio=Math.max(.2,s.shapeRatio),wk=ratio>1?1:ratio,hk=ratio>1?1/ratio:1,amt=cl(s.mapAmount);
 x.lineJoin='round';
 for(let n=0;n<pts.length;n++){
  const P=pts[n],i=P[3]===undefined?n:P[3],j=P[4]===undefined?0:P[4];
  let X=P[0],Y=P[1];if(s.shapeJitter){X+=(rnd(i,j+n%7,s.seed)-.5)*step*s.shapeJitter;Y+=(rnd(j,i+n%5,s.seed+1)-.5)*step*s.shapeJitter}
  if(s.dropout&&rnd(i+n,j,s.seed+5)<s.dropout)continue;
  let SX=X,SY=Y;if(s.mirror==='h'||s.mirror==='quad'){if(SX>W/2)SX=W-SX}if(s.mirror==='v'||s.mirror==='quad'){if(SY>H/2)SY=H-SY}
  const k0=px(SX,SY);if(!p[k0+3])continue;
  let v=src(SX,SY);if(s.mapInvert)v=1-v;v=cl(v);
  let sz=1,op=1,rot=rot0+(P[2]&&s.shape!=='circle'&&s.shape!=='ring'?P[2]:0),col;
  const tg=s.mapTarget;
  if(tg==='size')sz=mix(1,Math.max(.06,v),amt);else if(tg==='opacity')op=mix(1,v,amt);else if(tg==='rotation')rot+=v*Math.PI*amt;else if(tg==='push'){const dx=X-W/2,dy=Y-H/2,d=Math.hypot(dx,dy)||1;X+=dx/d*v*step*2*amt;Y+=dy/d*v*step*2*amt}
  if(s.sizeVar)sz*=1-s.sizeVar*rnd(i+n,j,s.seed+2);
  if(s.progress)sz*=mix(1,.25+1.5*(Y/H),Math.abs(s.progress))*(s.progress<0?1:1);
  if(s.altRows&&(j%2||(L==='concentric'&&n%2)))sz*=1-s.altRows*.6;
  if(s.palette==='source')col=[p[k0],p[k0+1],p[k0+2]];else col=mixc(c1,c2,tg==='color'?mix(0,v,amt):0);
  if(tg==='color'&&s.palette==='source')col=mixc(col,mixc(c1,c2,v),amt);
  const size=step*s.shapeSize*sz*(L==='hex'?1.05:1);if(size<.6)continue;
  const w=size*wk*(s.shape==='barv'?.35:1),h=size*hk*(s.shape==='barh'?.35:1);
  x.save();x.translate(X,Y);x.rotate(rot);x.globalAlpha=op*(p[k0+3]/255);
  const css='rgb('+Math.round(col[0])+','+Math.round(col[1])+','+Math.round(col[2])+')';
  const outline=s.shape==='ring'||s.shape==='line'||s.shapeStroke>0;
  if(s.shape==='glyph'||s.shape==='image'){
   if(s.shape==='glyph'){x.fillStyle=css;x.textAlign='center';x.textBaseline='middle';x.font='700 '+Math.max(2,Math.min(w,h)*1.1)+'px Archivo,Arial,sans-serif';x.fillText((s.glyph||'A').slice(0,2),0,Math.min(w,h)*.04)}
   else{const im=unitImg(s.shapeImg);if(im){const t=tint(im,css,Math.max(2,Math.round(Math.max(w,h))));x.drawImage(t,-w/2,-h/2,w,h)}}
   x.restore();continue}
  unitPath(x,s.shape,w,h,s.shapeRadius,s.shapeStroke);
  const nest=Math.max(1,Math.round(s.nest||1)),mat=s.material||'flat';
  if(mat==='neon'){x.shadowColor=css;x.shadowBlur=Math.max(2,size*.6)}
  if(outline){x.lineCap='round';x.lineWidth=Math.max(.6,size*(s.shapeStroke>0?s.shapeStroke*.5:s.shape==='line'?.14:.18));x.strokeStyle=css;x.stroke()}else{x.fillStyle=css;x.fill()}
  x.shadowBlur=0;
  for(let q2=1;q2<nest;q2++){const f=1-q2/nest;unitPath(x,s.shape,w*f,h*f,s.shapeRadius,0);x.fillStyle=q2%2?s.dark:css;x.globalAlpha=op;x.fill()}
  if(mat==='glossy'&&!outline){const g=x.createRadialGradient(-w*.2,-h*.25,0,-w*.2,-h*.25,Math.max(w,h)*.55);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(1,'rgba(255,255,255,0)');unitPath(x,s.shape,w,h,s.shapeRadius,0);x.fillStyle=g;x.fill()}
  if(mat==='emboss'&&!outline){x.lineWidth=Math.max(.5,size*.08);unitPath(x,s.shape,w,h,s.shapeRadius,0);x.strokeStyle='rgba(255,255,255,.5)';x.save();x.translate(-size*.04,-size*.04);x.stroke();x.restore();x.strokeStyle='rgba(0,0,0,.45)';x.save();x.translate(size*.04,size*.04);x.stroke();x.restore()}
  x.restore();
 }
 let fin=art;
 if(s.edge>0&&typeof x.filter==='string'){const f=document.createElement('canvas');f.width=W;f.height=H;const fx=f.getContext('2d');fx.filter='blur('+(s.edge*step*.35).toFixed(2)+'px)';fx.drawImage(art,0,0);fin=f}
 if(s.glow>0&&typeof x.filter==='string'){const g=document.createElement('canvas');g.width=W;g.height=H;const gx=g.getContext('2d');gx.drawImage(fin,0,0);gx.filter='blur('+(step*.9).toFixed(2)+'px) brightness(1.6)';gx.globalCompositeOperation='lighter';gx.globalAlpha=Math.min(1,s.glow);gx.drawImage(fin,0,0);fin=g}
 if(s.grain>0){const gc=document.createElement('canvas');gc.width=fin.width;gc.height=fin.height;const gx=gc.getContext('2d');gx.drawImage(fin,0,0);const gr=Math.max(1,Math.round(short/500)),id=gx.getImageData(0,0,W,H),d=id.data;for(let y=0;y<H;y+=gr)for(let u=0;u<W;u+=gr){const n=(rnd(u/gr|0,y/gr|0,s.seed+9)-.5)*s.grain*110;for(let yy=0;yy<gr&&y+yy<H;yy++)for(let xx=0;xx<gr&&u+xx<W;xx++){const i=((y+yy)*W+u+xx)*4;d[i]+=n;d[i+1]+=n;d[i+2]+=n}}gx.putImageData(id,0,0);fin=gc}
 q.save();q.drawImage(input,0,0,W,H);q.globalAlpha=a;q.drawImage(fin,0,0);q.restore();
}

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
 const key=input.sig==null?'':JSON.stringify([input.sig,W,H,s.kind,s.dark,s.mid,s.light,s.amount,s.threshold,s.levels,s.scale,s.angle,s.seed,s.phase,s.hue,s.saturation,s.gamma,s.black,s.white,s.warp,s.contrast,s.brightness,s.wrap,s.shape,s.layout,s.shapeSize,s.shapeRatio,s.shapeRadius,s.shapeStroke,s.shapeRotate,s.shapeJitter,s.sizeVar,s.mapSource,s.mapTarget,s.mapAmount,s.mapInvert,s.palette,s.nest,s.material,s.glow,s.edge,s.grain,s.layoutWarp,s.glyph,s.shapeImg&&s.shapeImg.length,unitImgVer,s.mirror,s.progress,s.altRows,s.dropout]);
 if(key&&key===cacheKey&&cache){x.drawImage(cache,0,0);return}
 const out=document.createElement('canvas');out.width=W;out.height=H;const q=out.getContext('2d',{willReadFrequently:true});
 if(extraSet.has(k)){(k==='units'?unitsRender:filtrSet.has(k)?filtrRender:batch8Set.has(k)?batch8Render:extendedRender)(q,W,H,s,input);x.drawImage(out,0,0);cache=out;cacheKey=key;return}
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
tabs[0].sections[0].controls.push(sl('scale','Cell density / radius',8,160,1,s=>ex(s)&&!dither8.has(s.kind)),sl('scale','Dither resolution',12,300,1,s=>dither8.has(s.kind)),sl('levels','Contour bands',2,24,1,is('topography','recursive','comicink')),sl('angle','Direction',0,360,1,is('crosscell','diamondcell','diagcell','flowfield','motionblur','shear','engraved','cmykdots','prism','lensaberr','marble','reliefwaves','recursive')),sl('seed','Seed',0,9999,1,is('braille','stipple','pointillism','flowfield','frostglass','highpassdither','shatterglass','iceglass','bubbleglass','crystal','blockglitch','compressglitch','lofi','diffuse','pencilsketch','mezzotint','waterwash')),sl('phase','Phase',0,1,.01,is('flowfield','fluteglass','reedglass','hammerglass','rippleglass','zigzag','radialdither','vitrineglass','chevronglass','jellyglass','signalsweep','engraved','thinfilm','marble','liquidmetal2d','reliefwaves')),sl('threshold','Threshold',0,1,.01,s=>dither8.has(s.kind)||['pixelsort','bloom','blockglitch','compressglitch'].includes(s.kind)));
tabs[0].sections.push({title:'Glyph and contour colors',show:is('ascii','asciidense','blockglyph','braille','stipple','ledmatrix','topography','edgeglow'),controls:[{type:'color',key:'dark',label:'Ink / background',show:is('ascii','asciidense','blockglyph','braille','stipple','ledmatrix')},{type:'color',key:'light',label:'Glyph / highlight',show:is('ascii','asciidense','blockglyph','braille','stipple','topography','edgeglow')}]});
tabs[0].sections.push({title:'Ink and material palette',show:s=>dither8.has(s.kind)||['tintglass','pencilsketch','woodcut','forensic','neoncontour','engraved','mezzotint','popart','signalsweep','colorwash','waterwash','marble','liquidmetal2d'].includes(s.kind),controls:[{type:'color',key:'dark',label:'Dark ink',show:s=>dither8.has(s.kind)||['pencilsketch','woodcut','forensic','neoncontour','engraved','mezzotint','popart','marble','liquidmetal2d'].includes(s.kind)},{type:'color',key:'mid',label:'Tint / midtone',show:is('tintglass','popart','colorwash')},{type:'color',key:'light',label:'Light ink',show:s=>dither8.has(s.kind)||['pencilsketch','woodcut','forensic','neoncontour','engraved','mezzotint','popart','signalsweep','waterwash','marble','liquidmetal2d'].includes(s.kind)}]});
const UNIT_LOOKS=[
 ['Halftone dots',{shape:'circle',layout:'grid',mapSource:'luma',mapTarget:'size',mapAmount:1,palette:'palette',shapeStroke:0,material:'flat',nest:1,glow:0,edge:0,grain:0,shapeJitter:0,sizeVar:0,scale:60,dark:'#101113',light:'#f1f0ec',shapeSize:.95}],
 ['Hex beads',{shape:'circle',layout:'hex',mapSource:'luma',mapTarget:'size',palette:'source',material:'glossy',shapeSize:.9,scale:48,nest:1,glow:0,edge:0,grain:0,shapeStroke:0}],
 ['LED matrix',{shape:'rounded',layout:'grid',mapSource:'luma',mapTarget:'opacity',palette:'source',material:'neon',shapeSize:.7,scale:70,glow:.5,shapeStroke:0,nest:1,edge:0,grain:0}],
 ['Mosaic tiles',{shape:'square',layout:'grid',mapSource:'luma',mapTarget:'color',palette:'source',material:'flat',shapeSize:.94,scale:56,nest:1,glow:0,edge:0,grain:0,shapeStroke:0}],
 ['Radar rings',{shape:'ring',layout:'concentric',mapSource:'luma',mapTarget:'size',palette:'palette',material:'neon',shapeSize:.85,scale:42,glow:.6,shapeStroke:.15,dark:'#06100c',light:'#7dffb0',mid:'#e8ff6a',nest:1,edge:0,grain:0}],
 ['Signal lines',{shape:'line',layout:'wave',mapSource:'luma',mapTarget:'rotation',palette:'palette',scale:50,shapeSize:1.1,dark:'#0b0d10',light:'#ffffff',layoutWarp:.6,material:'flat',nest:1,glow:0,edge:0,grain:0,shapeStroke:0}],
 ['Seed field',{shape:'circle',layout:'flow',mapSource:'luma',mapTarget:'size',palette:'source',scale:70,shapeSize:.7,layoutWarp:.7,material:'flat',nest:1,glow:0,edge:0,grain:.2,shapeStroke:0}]
];
function unitsExtras(){return {type:'html',mount(host,st,api){
 const box=document.createElement('div');box.className='suite-units-extras';
 const mk=(label,el)=>{const l=document.createElement('label');l.className='suite-technique-picker';const sp=document.createElement('span');sp.textContent=label;l.append(sp,el);box.append(l)};
 const look=document.createElement('select');look.setAttribute('aria-label','Starting look');look.append(new Option('Choose a starting look…',''));UNIT_LOOKS.forEach(([n])=>look.append(new Option(n,n)));
 look.onchange=()=>{const f=UNIT_LOOKS.find(l=>l[0]===look.value);if(!f)return;const lk=Object.assign({},f[1]);if(st.paletteLock){delete lk.dark;delete lk.mid;delete lk.light;delete lk.palette}Object.assign(st,lk);look.value='';api.changed('kind')};mk('Starting look',look);
 const g=document.createElement('input');g.type='text';g.maxLength=2;g.setAttribute('aria-label','Glyph character');g.oninput=()=>{st.glyph=g.value||'A';api.changed('glyph')};mk('Glyph (for Glyph shape)',g);
 const f=document.createElement('input');f.type='file';f.accept='image/png,image/svg+xml,image/jpeg,image/webp';f.setAttribute('aria-label','Logo or image for shape');
 f.onchange=()=>{const file=f.files[0];if(!file)return;if(file.size>600000){alert('Use an image under 600 KB.');return}const r=new FileReader();r.onload=()=>{const src=String(r.result),im=new Image();im.onload=()=>{unitImgs.set(src,{img:im,ok:true});unitImgVer++;st.shapeImg=src;st.shape='image';api.changed('shapeImg')};im.onerror=()=>alert('That image could not be read.');im.src=src};r.readAsDataURL(file)};mk('Logo / image (for Image shape)',f);
 const clr=document.createElement('button');clr.type='button';clr.className='chip';clr.textContent='Remove image';clr.onclick=()=>{st.shapeImg='';api.changed('shapeImg')};box.append(clr);
 host.append(box);return {sync(){g.value=st.glyph||'A'}}}}}
function techniqueControl(modes){return {type:'html',mount(host,st,api){const row=document.createElement('label'),label=document.createElement('span'),select=document.createElement('select');row.className='suite-technique-picker';label.textContent='Technique';select.setAttribute('aria-label','Technique');for(const [name,id] of modes){const o=document.createElement('option');o.value=id;o.textContent=name;select.append(o)}row.append(label,select);host.append(row);select.onchange=()=>{st.kind=select.value;api.changed('kind')};return {sync(){select.value=st.kind}}}}}

/* Only expose controls actually read by the current renderer. Mode IDs remain stable for saved projects. */
const controlsByKey={
 amount:modes.map(m=>m[1]),
 scale:'grain bayer scan slice wave random paper dust pixel emboss ascii asciidense blockglyph braille mosaic hexmosaic brickstud voxel ledmatrix lowpoly stipple pointillism crosscell diamondcell diagcell topography flowfield pixelsort motionblur gaussianblur bloom tiltshift fluteglass reedglass diamondglass hammerglass pixelglass rippleglass hexglass zigzag bayer2 bayer8 bayer16 stucki sierra highpassdither radialdither hdither vdither ddither shatterglass vitrineglass iceglass chevronglass bubbleglass jellyglass woodcut engraved cmykdots blockglitch compressglitch lofi prism diffuse oilbrush waterwash marble crystal reliefwaves forensic anaglyph'.split(' '),
 levels:'posterize wave kaleido radial repeat ripple topography recursive comicink'.split(' '),
 angle:'rgb scan kaleido radial repeat shadow leak emboss crosscell diamondcell diagcell flowfield motionblur shear engraved cmykdots prism lensaberr marble reliefwaves recursive woodcut vitrineglass'.split(' '),
 phase:'wave radial ripple flowfield fluteglass reedglass hammerglass rippleglass zigzag radialdither vitrineglass chevronglass jellyglass signalsweep engraved thinfilm marble liquidmetal2d reliefwaves'.split(' '),
 threshold:'threshold solarize bayer random selective leak pixelsort bloom blockglitch compressglitch bayer2 bayer8 bayer16 stucki sierra highpassdither radialdither hdither vdither ddither'.split(' '),
 seed:'grain slice random paper dust braille stipple pointillism flowfield frostglass highpassdither shatterglass iceglass bubbleglass crystal blockglitch compressglitch lofi diffuse pencilsketch mezzotint waterwash'.split(' '),
 hue:['hue'],saturation:['sat'],gamma:['gamma'],black:['levels'],white:['levels']
};
for(const [key,list] of Object.entries({
 scale:'sinedisplace cubicdisplace noisedisplace lensgrid warpgrid1 warpgrid2 warpgridsep relieflight',
 angle:'sinedisplace cubicdisplace noisedisplace lumadisplace lensgrid warpgrid1 warpgrid2 warpgridsep relieflight',
 phase:'sinedisplace cubicdisplace noisedisplace warpgrid1 warpgrid2 warpgridsep stochasticblur lumabands',
 seed:'noisedisplace stochasticblur',threshold:'gradientmap lumabands',levels:'lumabands',saturation:'colorcorrect',
 warp:'sinedisplace cubicdisplace noisedisplace lumadisplace lensgrid warpgrid1 warpgrid2 warpgridsep stochasticblur lumabands relieflight',
 contrast:'colorcorrect',brightness:'colorcorrect'
}))controlsByKey[key]=(controlsByKey[key]||[]).concat(list.split(' '));
controlsByKey.scale.push('units');controlsByKey.seed.push('units');controlsByKey.phase.push('units');
const modeHas=(kind,key)=>!!controlsByKey[key]?.includes(kind);
const showKey=(key,filter=()=>true)=>s=>modeHas(s.kind,key)&&filter(s);
const densityKinds=new Set('units ascii asciidense blockglyph braille mosaic hexmosaic brickstud voxel ledmatrix lowpoly stipple pointillism crosscell diamondcell diagcell topography flowfield'.split(' '));
const radiusKinds=new Set('motionblur gaussianblur bloom tiltshift'.split(' '));

const primary=[
 sl('amount','Effect strength',0,1,.01),
 sl('scale','Cells across',8,160,1,showKey('scale',s=>densityKinds.has(s.kind))),
 sl('scale','Dither resolution',12,300,1,showKey('scale',s=>dither8.has(s.kind))),
 sl('scale','Radius (inverse scale)',8,160,1,showKey('scale',s=>radiusKinds.has(s.kind))),
 sl('scale','Pattern frequency',8,300,1,showKey('scale',s=>!densityKinds.has(s.kind)&&!dither8.has(s.kind)&&!radiusKinds.has(s.kind)&&!['pixelsort','anaglyph','prism','diffuse','oilbrush','waterwash'].includes(s.kind))),
 sl('scale','Detail / offset (inverse scale)',8,160,1,showKey('scale',s=>['pixelsort','anaglyph','prism','diffuse','oilbrush','waterwash'].includes(s.kind))),
 sl('levels','Tonal bands',2,24,1,showKey('levels',s=>['posterize','topography','comicink','lumabands'].includes(s.kind))),
 sl('levels','Repetitions',2,32,1,showKey('levels',s=>!['posterize','topography','comicink','lumabands'].includes(s.kind))),
 sl('threshold','Threshold',0,1,.01,showKey('threshold')),
 sl('hue','Hue (°)',-180,180,1,showKey('hue')),sl('saturation','Saturation',0,3,.01,showKey('saturation')),sl('gamma','Gamma',.2,3,.01,showKey('gamma')),
 sl('black','Black point',0,.95,.01,showKey('black')),sl('white','White point',.05,1,.01,showKey('white')),sl('warp','Displacement / depth',0,1,.01,showKey('warp',s=>!['stochasticblur','lumabands','relieflight'].includes(s.kind))),sl('warp','Blur radius',0,1,.01,is('stochasticblur')),sl('warp','Band intensity',0,1,.01,is('lumabands')),sl('warp','Relief depth',0,1,.01,is('relieflight')),sl('contrast','Contrast',0,3,.01,showKey('contrast')),sl('brightness','Brightness',-1,1,.01,showKey('brightness'))
];
const colorModes={
 dark:'duotone tritone threshold bayer shadow random dust ascii asciidense blockglyph braille stipple ledmatrix bayer2 bayer8 bayer16 stucki sierra highpassdither radialdither hdither vdither ddither pencilsketch woodcut forensic neoncontour engraved mezzotint popart marble liquidmetal2d'.split(' '),
 mid:'tritone selective tintglass popart colorwash'.split(' '),
 light:'duotone tritone threshold bayer random dust selective leak ascii asciidense blockglyph braille stipple topography edgeglow bayer2 bayer8 bayer16 stucki sierra highpassdither radialdither hdither vdither ddither pencilsketch woodcut forensic neoncontour engraved mezzotint popart signalsweep waterwash marble liquidmetal2d'.split(' ')
};
colorModes.dark.push('gradientmap','lumabands','units');colorModes.mid.push('units');colorModes.light.push('units');colorModes.mid.push('gradientmap');colorModes.light.push('gradientmap','lumabands');
const secondary=[sl('angle','Direction (°)',0,360,1,showKey('angle')),sl('phase','Phase (cycle)',0,1,.01,showKey('phase')),sl('seed','Random seed',0,9999,1,showKey('seed'))];
tabs[0].sections=[
 {title:'Effect',controls:[techniqueControl(modes),...primary]},
 {title:'Starting look and custom units',show:is('units'),controls:[unitsExtras()]},
 {title:'Shape',show:is('units'),controls:[{type:'chips',key:'shape',items:UNIT_SHAPES},sl('shapeSize','Size',.1,1.3,.01),sl('shapeRatio','Width / height',.25,3,.01),sl('shapeRadius','Corner radius',0,.5,.01,is('units')),sl('shapeStroke','Outline (0 = solid)',0,1,.01),sl('shapeRotate','Rotation (°)',0,360,1)]},
 {title:'Style',show:is('units'),controls:[{type:'chips',key:'material',items:UNIT_MATERIALS},sl('nest','Nested layers',1,5,1),sl('glow','Glow',0,1,.01),sl('edge','Edge softness',0,1,.01),sl('grain','Grain',0,1,.01)]},
 {title:'Variation and symmetry',show:is('units'),controls:[{type:'chips',key:'mirror',items:[['No mirror','none'],['Mirror left-right','h'],['Mirror top-bottom','v'],['Four-way','quad']]},sl('progress','Progressive scale (top to bottom)',0,1,.01),sl('altRows','Alternate rows smaller',0,1,.01),sl('dropout','Broken / dissolving',0,.9,.01)]},
 {title:'Pattern',show:is('units'),controls:[{type:'chips',key:'layout',items:UNIT_LAYOUTS},sl('shapeJitter','Scatter',0,1,.01),sl('layoutWarp','Wave / flow strength',0,1,.01,s=>['wave','flow'].includes(s.layout)),sl('sizeVar','Size variation',0,1,.01)]},
 {title:'Mapping',show:is('units'),controls:[{type:'chips',key:'mapSource',items:UNIT_SOURCES},{type:'chips',key:'mapTarget',items:UNIT_TARGETS},sl('mapAmount','Influence',0,1,.01),{type:'chips',key:'mapInvert',items:[['Normal',0],['Invert',1]]},{type:'chips',key:'palette',items:[['Picture colours','source'],['Palette','palette']]},{type:'chips',key:'paletteLock',items:[['Palette unlocked',0],['Palette locked',1]]}]},
 {title:'Color',show:s=>Object.values(colorModes).some(a=>a.includes(s.kind)),controls:[['dark','Dark / ink'],['mid','Tint / midtone'],['light','Light / highlight']].map(([key,label])=>({type:'color',key,label,show:s=>colorModes[key].includes(s.kind)}))},
 {title:'Direction & variation',fold:true,show:s=>secondary.some(c=>c.show(s)),controls:secondary},
 {title:'Edge handling',show:s=>filtrDisplace.has(s.kind),controls:[{type:'chips',key:'wrap',items:[['Clamp','clamp'],['Repeat','repeat'],['Mirror','mirror'],['Transparent','transparent']]}]}
];

return {extra,batch8,filtrModes,modeHas,TOOL:{state,tabs,pose:['progress','altRows','dropout','layoutWarp','glow','edge','shapeSize','shapeRotate','mapAmount','shapeJitter','amount','threshold','scale','angle','phase','hue','saturation','gamma','black','white','warp','contrast','brightness'],render},modes};
})();
