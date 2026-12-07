/* ==== TOOL:BEGIN ==== */
/* name:'GALVURE Lab' id:'galvure-lab-app'. Built by galvure-lab-app/build.py from halftone-lab, grain-gradient, blueprint-lab, construction-grid, icon-outro, foil-lab, liquid-chrome, chrome-icon-set, mockup-stage, riso-lab. Edit sources, not this. */
/* ===== GALVURE Lab app, adapter: lets each tool's engine run inside one editor =====
   Each engine keeps its own code (wrapped in its own scope by build.py) and its own settings under S.<id>.
   PX(id) is a live view of S[id] for the engine's controls; it follows layer switches. */
const jclone=o=>JSON.parse(JSON.stringify(o));
function PX(id){return new Proxy({},{get:(_,k)=>{const o=S[id];return o?o[k]:undefined},set:(_,k,v)=>{S[id][k]=v;return true},has:(_,k)=>!!S[id]&&k in S[id],
  ownKeys:()=>S[id]?Reflect.ownKeys(S[id]):[],getOwnPropertyDescriptor:(_,k)=>S[id]&&k in S[id]?{value:S[id][k],writable:true,enumerable:true,configurable:true}:undefined})}
const ENGX={};   /* id -> {T,name,three?,over?} filled after the engines load */
function wapi(id,api){return Object.assign({},api,{changed:k=>api.changed(k?id+'.'+k:k)})}
function wrapCtl(id,c){const P=PX(id),o=Object.assign({},c);
  if(c.key&&c.type!=='background')o.key=id+'.'+c.key;
  if(c.show)o.show=()=>c.show(P);
  if(c.type==='tiles'&&c.items)o.items=c.items.map(it=>it.show?Object.assign({},it,{show:()=>it.show(P)}):it);
  if(c.onPick)o.onPick=it=>c.onPick(it,P);
  if(c.onmedia)o.onmedia=(m,_S,api)=>c.onmedia(m,P,wapi(id,api));
  if(c.onfile)o.onfile=(f,_S,api)=>c.onfile(f,P,wapi(id,api));
  if(c.mount)o.mount=(d,_S,api)=>{const r=c.mount(d,P,wapi(id,api))||{};return r};
  return o}
function wrapSec(id,s,extra){return Object.assign({},s,{show:S=>(S.fx||'halftone')===id&&(!s.show||s.show(PX(id))),controls:s.controls.map(c=>wrapCtl(id,c))},extra||{})}
function wrapMotion(id,label,[lab,fn]){return [label+': '+lab,(c,D,mk)=>{const cp=new Proxy({},{get:(_,k)=>c[id+'.'+k]});
  return fn(cp,D,(t,o,e)=>{const q={};for(const k in o)q[id+'.'+k]=o[k];return mk(t,q,e)})}]}
const ENGCV={};
function engCanvas(id,W,H){let c=ENGCV[id];if(!c)c=ENGCV[id]=document.createElement('canvas');if(c.width!==W)c.width=W;if(c.height!==H)c.height=H;const x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);return c}
/* render one non-halftone engine for a layer state st (st[id] holds its settings) */
function engRender(id,c,W,H,st,t,input){const E=ENGX[id];if(!E)return;const sub=Object.assign({},st[id]||{},{_top:st._top,mask:st.mask,_in:input||null});
  if(E.ownMask){E.T.render(c,W,H,sub,t,input);return}
  const tmp=engCanvas(id,W,H);E.T.render(tmp,W,H,sub,t,input);const x=c.getContext('2d');
  const orig=input?q=>q.drawImage(input,0,0,W,H):null;
  maskBlend(x,W,H,st.mask,orig,q=>{if((typeof E.over==='function'?E.over(sub):E.over)&&input&&!sub.useBelow)q.drawImage(input,0,0,W,H);q.drawImage(tmp,0,0)})}

const GGX=(function(S){

/* Grain Gradient: mesh, blob, linear, radial, conic and aurora gradients with film grain. Pure 2D canvas, no libraries. */
const GG={
  PI2:6.283185307,
  tri(x){x-=Math.floor(x);return 1-Math.abs(2*x-1)},
  clamp(v,a,b){return v<a?a:v>b?b:v},
  sm(f){return f*f*(3-2*f)},
  rgb(h){return hex(h)},
  /* open ramp over stops with sharpness k (1 = soft, large = hard steps) */
  open(c,u,k){const n=c.length;u=GG.clamp(u,0,1)*(n-1);const i=Math.min(n-2,u|0);let f=u-i;f=GG.sm(GG.clamp((f-.5)*k+.5,0,1));const a=c[i],b=c[i+1];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]},
  closed(c,u,k){u-=Math.floor(u);const n=c.length,s=u*n,i=Math.floor(s)%n;let f=s-Math.floor(s);f=GG.sm(GG.clamp((f-.5)*k+.5,0,1));const a=c[i],b=c[(i+1)%n];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]},
  noise:null,
  noiseTab(){if(GG.noise)return GG.noise;const t=new Uint8Array(1<<20);let s=2463534242;for(let i=0;i<t.length;i++){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;t[i]=s&255}return GG.noise=t},
  layouts:{
    spread:[[.2,.25],[.8,.2],[.5,.55],[.15,.8],[.85,.75],[.5,.1]],
    corners:[[.1,.1],[.9,.1],[.9,.9],[.1,.9],[.5,.5],[.5,.12]],
    diagonal:[[.1,.9],[.28,.72],[.46,.54],[.64,.36],[.82,.18],[.95,.05]],
    orbit:[0,1,2,3,4,5].map(i=>[.5+.32*Math.cos(i*6.283185307/6-1.2),.5+.32*Math.sin(i*6.283185307/6-1.2)]),
    cluster:[[.45,.5],[.58,.42],[.5,.62],[.38,.4],[.62,.6],[.52,.3]],
    bottom:[[.1,.95],[.3,.85],[.5,1],[.7,.85],[.9,.95],[.5,.7]]
  },
  def:{type:'mesh',soft:.55,size:1,angle:35,cx:.5,cy:.5,warp:.25,warpScale:1.2,drift:.5,speed:1,cycle:0,blend:'screen',
    grain:.3,gsize:1.2,gmode:'film',gspeed:12,gcol:false,glow:.15,vig:0,bright:0,contrast:1,sat:1,layout:'spread'},
  /* field at low resolution -> canvas */
  field(W,H,S,t){
    const L=Math.min(420,Math.max(W,H)),asp=W/H,lw=Math.max(8,Math.round(asp>=1?L:L*asp)),lh=Math.max(8,Math.round(asp>=1?L/asp:L));
    const c=scratch('ggf',lw,lh),x=c.x,id=x.createImageData(lw,lh),d=id.data;
    const cols=S.cols.map(GG.rgb),n=cols.length,ph=GG.PI2*t/LOOP,sp=Math.max(1,Math.round(S.speed)),p=S.cycle*t/LOOP;
    const k=1+Math.pow(1-S.soft,2)*13,ex=S.size;
    const base=GG.rgb(S.base),bA=S.clear?0:1;
    /* points (with loop-safe drift) in aspect space */
    const P=[];for(let i=0;i<n;i++){const q=S.pts[i];const a=S.drift*.14;
      P.push([(q[0]+a*Math.sin(ph*sp*(1+i%2)+i*1.7))*asp,q[1]+a*Math.cos(ph*sp*(1+(i+1)%2)+i*2.3)])}
    const pc=cols.map((_,i)=>GG.closed(cols,i/n+p,1));
    const wk=S.warp,ws=S.warpScale,type=S.type,blend=S.blend,ang=S.angle*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang);
    const cx=S.cx*asp,cy=S.cy,pw=3.2-2.4*S.soft; // mesh weight power
    const yh=.45+S.cy*.5;
    for(let j=0;j<lh;j++){for(let i=0;i<lw;i++){
      let u=(i+.5)/lw,v=(j+.5)/lh;
      if(wk>0){const a=wk*.12;const wu=a*(Math.sin(GG.PI2*(v*ws*1.3)+ph*sp+1.3)+.5*Math.sin(GG.PI2*(u*ws*2.1+v*ws*.7)-ph*2*sp));const wv=a*(Math.sin(GG.PI2*(u*ws*1.1)-ph*sp+.4)+.5*Math.sin(GG.PI2*(v*ws*2.3-u*ws*.6)+ph*2*sp));u+=wu;v+=wv}
      const X=u*asp;let r,g,b,al=1;
      if(type==='mesh'){let sw=0;r=g=b=0;for(let q=0;q<n;q++){const dx=(X-P[q][0])/ex,dy=(v-P[q][1])/ex,w=1/Math.pow(dx*dx+dy*dy+.002,pw);sw+=w;r+=pc[q][0]*w;g+=pc[q][1]*w;b+=pc[q][2]*w}r/=sw;g/=sw;b/=sw}
      else if(type==='blobs'||type==='aurora'){
        let PR=base[0]*bA,PG=base[1]*bA,PB=base[2]*bA,PA=bA;
        for(let q=0;q<n;q++){let a;
          if(type==='blobs'){const rr=.3*ex*(.5+.7*S.soft),dx=X-P[q][0],dy=v-P[q][1];a=Math.exp(-(dx*dx+dy*dy)/(2*rr*rr))}
          else{const cxq=((q+.5)/n)*asp+S.drift*.1*Math.sin(ph*sp+q*1.9),xs=X+.07*Math.sin(GG.PI2*(v*1.4+q*.3)+ph*sp+q)-cxq,wd=(.07+.1*S.soft)*ex*asp/1.5*1.5;
            const gx=Math.exp(-(xs*xs)/(2*wd*wd)),H=.55*ex;let vp=v<yh?Math.pow(GG.clamp(1-(yh-v)/H,0,1),1.6):GG.clamp(1-(v-yh)*7,0,1);
            a=gx*vp*(.72+.28*Math.sin(X*70+Math.sin(v*5+ph*sp+q)*2))}
          const cr=pc[q][0],cg=pc[q][1],cb=pc[q][2];
          if(blend==='normal'||(S.clear&&blend==='screen')){a=Math.min(1,a);PR=PR*(1-a)+cr*a;PG=PG*(1-a)+cg*a;PB=PB*(1-a)+cb*a;PA=PA*(1-a)+a}
          else if(blend==='screen'){PR=1-(1-PR)*(1-cr*a);PG=1-(1-PG)*(1-cg*a);PB=1-(1-PB)*(1-cb*a)}
          else{PR+=cr*a;PG+=cg*a;PB+=cb*a;if(S.clear)PA=Math.min(1,PA+a)}}
        if(PA>0){r=PR/PA;g=PG/PA;b=PB/PA;al=PA}else{r=base[0];g=base[1];b=base[2];al=0}
        if(S.clear&&blend!=='normal'){const m=Math.max(PR,PG,PB);al=Math.min(1,m);if(m>0){r=PR/m;g=PG/m;b=PB/m}}}
      else{let uu,c3;
        if(type==='linear'){uu=((X-asp/2)*ca+(v-.5)*sa)/(1.3*ex)+.5;c3=GG.open(cols,GG.tri(GG.clamp(uu,0,1)/2+p),k)}
        else if(type==='radial'){const dx=X-cx,dy=v-cy;uu=Math.sqrt(dx*dx+dy*dy)/(.75*ex);c3=GG.open(cols,GG.tri(GG.clamp(uu,0,1)/2+p),k)}
        else{const dx=X-cx,dy=v-cy;uu=Math.atan2(dy,dx)/GG.PI2+S.angle/360;c3=GG.closed(cols,uu+p,k)}
        r=c3[0];g=c3[1];b=c3[2]}
      /* tone */
      r=(r-.5)*S.contrast+.5+S.bright;g=(g-.5)*S.contrast+.5+S.bright;b=(b-.5)*S.contrast+.5+S.bright;
      if(S.sat!==1){const l=.2126*r+.7152*g+.0722*b;r=l+(r-l)*S.sat;g=l+(g-l)*S.sat;b=l+(b-l)*S.sat}
      const o=(j*lw+i)*4;d[o]=GG.clamp(r,0,1)*255;d[o+1]=GG.clamp(g,0,1)*255;d[o+2]=GG.clamp(b,0,1)*255;d[o+3]=GG.clamp(al,0,1)*255}}
    x.putImageData(id,0,0);return c.c},
  grain(ctx,W,H,S,t){
    const amt=S.grain;if(amt<=0)return;const tab=GG.noiseTab(),img=ctx.getImageData(0,0,W,H),d=img.data;
    const cell=Math.max(1,S.gsize*W/1080),gf=S.gspeed;let f=0;if(gf>0){const nF=Math.max(1,Math.round(LOOP*gf));f=Math.floor(t*gf+1e-6)%nF}
    const ox=(f*7919+31)&1023,oy=(f*104729+977)&1023,mode=S.gmode,col=S.gcol,M=(1<<20)-1;
    const inv=1/cell;
    for(let y=0;y<H;y++){const iy=((y*inv|0)+oy)&1023,row=iy<<10;
      for(let x=0;x<W;x++){const ix=((x*inv|0)+ox)&1023,i0=row|ix,o=(y*W+x)*4,al=d[o+3];if(al===0)continue;
        const r=d[o],g=d[o+1],b=d[o+2],l=(.2126*r+.7152*g+.0722*b)/255;
        if(mode==='speckle'){const v=tab[i0]/255,th=1-amt*.28;if(v>th){const q=(v-th)/(1-th)*(l<.55?1:-1)*200;d[o]=r+q;d[o+1]=g+q;d[o+2]=b+q}}
        else{const amp=mode==='dither'?amt*7:amt*70*(.6+.4*(1-Math.abs(2*l-1)));
          if(col){const n0=(tab[i0]+tab[(i0+0x2F3A1)&M]-255)/255,n1=(tab[(i0+0x5C0DE)&M]+tab[(i0+0x91B7)&M]-255)/255,n2=(tab[(i0+0xA77C3)&M]+tab[(i0+0x3D5E9)&M]-255)/255;d[o]=r+n0*amp;d[o+1]=g+n1*amp;d[o+2]=b+n2*amp}
          else{const q=(tab[i0]+tab[(i0+0x2F3A1)&M]-255)/255*amp;d[o]=r+q;d[o+1]=g+q;d[o+2]=b+q}}}}
    ctx.putImageData(img,0,0)},
  paint(c,W,H,S,t){
    const ctx=c.getContext('2d');ctx.clearRect(0,0,W,H);const f=GG.field(W,H,S,t);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(f,0,0,W,H);
    if(S.glow>0){const sm=scratch('ggg',40,Math.max(8,Math.round(40*H/W)));sm.x.imageSmoothingQuality='high';sm.x.drawImage(f,0,0,sm.c.width,sm.c.height);
      ctx.save();ctx.globalCompositeOperation=S.clear?'lighter':'screen';ctx.globalAlpha=Math.min(1,S.glow*.7);ctx.drawImage(sm.c,0,0,W,H);ctx.restore()}
    if(S.vig>0){const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.hypot(W,H)*.55);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+S.vig+')');
      ctx.save();ctx.globalCompositeOperation=S.clear?'destination-out':'source-over';ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore()}
    GG.grain(ctx,W,H,S,t)},
  /* extract up to 4 colours from a picture (k-means on a 48 px copy), dark to light */
  fromPicture(src,sw,sh){const s=scratch('ggp',48,48);s.x.drawImage(src,0,0,sw,sh,0,0,48,48);const d=s.x.getImageData(0,0,48,48).data,px=[];
    for(let i=0;i<d.length;i+=4)if(d[i+3]>20)px.push([d[i],d[i+1],d[i+2]]);if(px.length<4)return null;
    px.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);let cs=[0,1,2,3].map(i=>px[Math.floor((i+.5)/4*px.length)].slice());
    for(let it=0;it<8;it++){const sum=cs.map(()=>[0,0,0,0]);px.forEach(p=>{let bi=0,bd=1e9;cs.forEach((c,i)=>{const dd=(c[0]-p[0])**2+(c[1]-p[1])**2+(c[2]-p[2])**2;if(dd<bd){bd=dd;bi=i}});const q=sum[bi];q[0]+=p[0];q[1]+=p[1];q[2]+=p[2];q[3]++});
      cs=cs.map((c,i)=>sum[i][3]?[sum[i][0]/sum[i][3],sum[i][1]/sum[i][3],sum[i][2]/sum[i][3]]:c)}
    cs.sort((a,b)=>a[0]+a[1]+a[2]-b[0]-b[1]-b[2]);return cs.map(c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''))}
};
const GGPAL=[ /* id, label, colours, base, group */
 ['deep','Deep Red / Ink',['#740700','#A10700','#0B0D10','#F47F74'],'#0B0D10','g'],
 ['redglow','Red Glow',['#A10700','#F47F74','#740700'],'#0B0D10','g'],
 ['oxblood','Oxblood Night',['#740700','#0B0D10','#A10700'],'#0B0D10','g'],
 ['salmon','Salmon Haze',['#F47F74','#FFFFFF','#A10700','#C4C8CB'],'#FFFFFF','g'],
 ['lime','Lime Pulse',['#D4FD4F','#0B0D10','#A10700'],'#0B0D10','g'],
 ['redlime','Red + Lime',['#A10700','#D4FD4F','#740700','#F47F74'],'#0B0D10','g'],
 ['silver','Silver / Ink',['#C4C8CB','#FFFFFF','#0B0D10','#1E232B'],'#0B0D10','g'],
 ['mist','White Mist',['#FFFFFF','#C4C8CB','#F47F74'],'#FFFFFF','g'],
 ['steel','Ink Steel',['#1E232B','#3A4350','#0B0D10','#C4C8CB'],'#0B0D10','g'],
 ['redwhite','Red on White',['#A10700','#F47F74','#FFFFFF'],'#FFFFFF','g'],
 ['sunset','Sunset',['#FF5E3A','#FF2A68','#FFB36B','#5B1A8C'],'#14091F'],
 ['ocean','Ocean',['#0B4F9C','#18C2D8','#0A1B3D','#7DE3F4'],'#06122B'],
 ['aurora','Aurora',['#19E6A1','#2B6BFF','#8A3FFC','#0B1020'],'#050914'],
 ['violet','Violet Dusk',['#6D28D9','#C026D3','#1E1B4B','#F0ABFC'],'#120A2E'],
 ['peach','Peach',['#FFB199','#FF0844','#FFE3D8','#FFC8A2'],'#FFF1EA'],
 ['mono','Mono',['#FFFFFF','#8A8F96','#2A2D33','#000000'],'#000000'],
 ['candy','Candy',['#FF7AB6','#7AD7FF','#FFE27A','#B28CFF'],'#FFF6FB'],
 ['forest','Forest',['#0F5132','#7FB069','#D4E09B','#07140D'],'#07140D'],
 ['sand','Sand',['#D9B38C','#F2E2C4','#A8744F','#6B4226'],'#2A1A10'],
 ['ice','Ice',['#CFE8FF','#7FB7FF','#FFFFFF','#3E6FB0'],'#0A1A33']];
const GGPRE=[ /* id, label, type, palette, overrides */
 ['p1','Deep Red Mesh','mesh','deep',{}],
 ['p2','Red Glow','blobs','redglow',{soft:.6,glow:.3,blend:'screen',layout:'orbit'}],
 ['p3','Ink Spotlight','radial','redglow',{cx:.5,cy:.42,size:.9,soft:.75}],
 ['p4','Oxblood Aurora','aurora','oxblood',{blend:'screen',glow:.25}],
 ['p5','Lime Spark','blobs','lime',{blend:'add',size:.8,layout:'cluster',grain:.5}],
 ['p6','Silver Sweep','linear','silver',{angle:20,soft:.8}],
 ['p7','Salmon Haze','mesh','salmon',{soft:.7,grain:.3}],
 ['p8','White Mist','mesh','mist',{soft:.9,grain:.28,gmode:'dither'}],
 ['p9','Red / Lime Cone','conic','redlime',{soft:.5,cx:.5,cy:.55,warp:.15}],
 ['p10','Red Horizon','linear','deep',{angle:90,soft:.8,warp:.35}],
 ['p11','Ink Steel','mesh','steel',{soft:.5,layout:'corners'}],
 ['p12','Red on White','blobs','redwhite',{blend:'normal',size:1.1,soft:.7}],
 ['p13','Sunset','mesh','sunset',{layout:'bottom',soft:.6}],
 ['p14','Ocean','blobs','ocean',{blend:'screen',glow:.3,layout:'orbit'}],
 ['p15','Borealis','aurora','aurora',{blend:'screen',size:1.15,glow:.3}],
 ['p16','Violet Dusk','mesh','violet',{layout:'diagonal',soft:.65}],
 ['p17','Peach Glow','blobs','peach',{blend:'normal',size:1.2,soft:.8,grain:.3}],
 ['p18','Mono Film','radial','mono',{soft:.8,gmode:'film',grain:.65,gsize:1.5}],
 ['p19','Candy Pop','mesh','candy',{soft:.45,layout:'corners'}],
 ['p20','Forest Mist','aurora','forest',{blend:'screen',cy:.6}],
 ['p21','Sand Dune','linear','sand',{angle:62,soft:.7,warp:.5,warpScale:.8}],
 ['p22','Ice Beam','conic','ice',{soft:.8,cx:.3,cy:.4}],
 ['p23','Hard Stripes','linear','redlime',{angle:60,soft:.05,grain:.35}],
 ['p24','Vortex','conic','deep',{soft:.35,warp:.7,warpScale:1.6,cx:.5,cy:.5,cycle:1}]];
const GGP=Object.fromEntries(GGPAL.map(p=>[p[0],p]));
function ggApplyPal(S,id){const p=GGP[id];if(!p)return;S.cols=p[2].slice();S.base=p[3]}
function ggApplyPre(S,id){const r=GGPRE.find(q=>q[0]===id);if(!r)return;Object.assign(S,JSON.parse(JSON.stringify(GG.def)));S.type=r[2];ggApplyPal(S,r[3]);Object.assign(S,r[4]);
  S.pts=JSON.parse(JSON.stringify(GG.layouts[S.layout]));S.pal=r[3]}
function ggThumb(x,w,h,st){const c=document.createElement('canvas');c.width=w;c.height=h;const T=JSON.parse(JSON.stringify(Object.assign({},TOOL.state,GG.def,st)));T.grain=0;T.glow=st.glow||0;T.pts=JSON.parse(JSON.stringify(GG.layouts[T.layout]));
  TOOL.render(c,w,h,T,0);x.drawImage(c,0,0,w,h)}
const TOOL={
  id:'grain-gradient', name:'Grain Gradient', filePrefix:'GALVURE_GRAIN_', loopSeconds:10, hint:'Drag to move the selected point',
  state:Object.assign({},GG.def,{cols:GGP.deep[2].slice(),base:'#0B0D10',clear:false,pal:'deep',pre:'p1',sel:0,pts:JSON.parse(JSON.stringify(GG.layouts.spread)),bg:'ink',bgc:'#1E232B'}),
  pose:['soft','size','angle','cx','cy','warp','drift','grain','glow','vig','bright','contrast','sat'].concat([0,1,2,3,4,5].flatMap(i=>['pts.'+i+'.0','pts.'+i+'.1'])),
  noLook:[],
  presetKeys:['type','cols','base','clear','soft','size','angle','cx','cy','warp','warpScale','drift','speed','cycle','blend','grain','gsize','gmode','gspeed','gcol','glow','vig','bright','contrast','sat','pts','layout'],
  presetTitle:'My gradients',
  tabs:[
    {id:'look',label:'Look',sections:[
      {title:'Presets',hint:'24 ready looks, 12 in GALVURE colours',controls:[{type:'tiles',key:'pre',cols:4,items:GGPRE.map(r=>({id:r[0],label:r[1],draw:(x,w,h)=>ggThumb(x,w,h,Object.assign({type:r[2],cols:GGP[r[3]][2],base:GGP[r[3]][3]},r[4]))})),
        onPick:(it,S)=>ggApplyPre(S,it.id)}]},
      {title:'Gradient type',controls:[{type:'tiles',key:'type',cols:3,items:[['mesh','Mesh'],['blobs','Blobs'],['linear','Linear'],['radial','Radial'],['conic','Conic'],['aurora','Aurora']].map(([id,label])=>({id,label,
        draw:(x,w,h)=>ggThumb(x,w,h,{type:id,cols:['#740700','#A10700','#F47F74','#D4FD4F'],base:'#0B0D10'})}))}]}]},
    {id:'colour',label:'Colour',sections:[
      {title:'Palettes',hint:'GALVURE first, then more',controls:[{type:'tiles',key:'pal',cols:4,items:GGPAL.map(p=>({id:p[0],label:p[1],draw:(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);p[2].forEach((c,i)=>g.addColorStop(i/(p[2].length-1),c));x.fillStyle=p[3];x.fillRect(0,0,w,h);x.fillStyle=g;x.fillRect(6,6,w-12,h-12)}})),
        onPick:(it,S)=>ggApplyPal(S,it.id)}]},
      {title:'Your colours',hint:'2 to 6 colour points',controls:[{type:'gradient',key:'cols'},{type:'color',key:'base',label:'Base colour (behind the colours)'},{type:'toggle',key:'clear',label:'Transparent base'}]},
      {title:'Colours from a picture',fold:true,controls:[{type:'file',label:'Pick colours from a picture',note:'Takes 4 colours from any picture or video frame. Nothing is uploaded.',
        onmedia:(m,S,api)=>{const src=m.at?m.at(0):null,w=m.w||(src&&src.width),h=m.h||(src&&src.height);const r=src&&GG.fromPicture(src,w,h);if(!r){api.say('Could not read colours from that file.',1);return}S.cols=r;S.pal='';api.say('Colours taken from '+m.name);api.changed('cols')}}]}]},
    {id:'shape',label:'Shape',sections:[
      {title:'Points',hint:'drag on the preview to move the selected one',controls:[
        {type:'chips',key:'sel',show:S=>['mesh','blobs','aurora'].includes(S.type),items:[['Point 1',0],['2',1],['3',2],['4',3],['5',4],['6',5]]},
        {type:'chips',key:'layout',show:S=>['mesh','blobs','aurora'].includes(S.type),items:[['Spread','spread'],['Corners','corners'],['Diagonal','diagonal'],['Orbit','orbit'],['Cluster','cluster'],['Bottom','bottom'],['Random','random']]}]},
      {title:'Softness and size',controls:[
        {type:'slider',key:'soft',label:'Softness',min:0,max:1,step:.01},
        {type:'slider',key:'size',label:'Size',min:.4,max:2,step:.01},
        {type:'slider',key:'angle',label:'Angle',min:0,max:360,step:1,show:S=>S.type==='linear'||S.type==='conic'},
        {type:'slider',key:'cx',label:'Centre left / right',min:0,max:1,step:.01,show:S=>S.type==='radial'||S.type==='conic'},
        {type:'slider',key:'cy',label:'Centre up / down (horizon for Aurora)',min:0,max:1,step:.01,show:S=>['radial','conic','aurora'].includes(S.type)},
        {type:'chips',key:'blend',items:[['Normal','normal'],['Screen (glow)','screen'],['Add (bright)','add']],show:S=>S.type==='blobs'||S.type==='aurora'}]},
      {title:'Noise warp',hint:'bends the gradient like liquid',controls:[
        {type:'slider',key:'warp',label:'Warp',min:0,max:1,step:.01},
        {type:'slider',key:'warpScale',label:'Warp scale',min:.4,max:3,step:.01,show:S=>S.warp>0}]},
      {title:'Motion',hint:'always loops with no jump',controls:[
        {type:'slider',key:'drift',label:'Point drift',min:0,max:1,step:.01,show:S=>['mesh','blobs','aurora'].includes(S.type)},
        {type:'chips',key:'speed',items:[['Slow',1],['Medium',2],['Fast',3],['Faster',4]]},
        {type:'chips',key:'cycle',items:[['Colours still',0],['Shift once',1],['Twice',2],['Three times',3]]}]},
      {title:'Point positions',hint:'exact values, can be animated',fold:true,controls:[0,1,2,3,4,5].flatMap(i=>[
        {type:'slider',key:'pts.'+i+'.0',label:'Point '+(i+1)+' left / right',min:-.2,max:1.2,step:.01,show:S=>S.cols.length>i},
        {type:'slider',key:'pts.'+i+'.1',label:'Point '+(i+1)+' up / down',min:-.2,max:1.2,step:.01,show:S=>S.cols.length>i}])}]},
    {id:'finish',label:'Finish',sections:[
      {title:'Grain',hint:'film grain, still or live',controls:[
        {type:'slider',key:'grain',label:'Amount',min:0,max:1,step:.01},
        {type:'slider',key:'gsize',label:'Grain size',min:.6,max:4,step:.01,show:S=>S.grain>0},
        {type:'chips',key:'gmode',items:[['Film','film'],['Speckle','speckle'],['Fine dither','dither']]},
        {type:'chips',key:'gspeed',items:[['Still',0],['Slow',6],['Film 12',12],['Fast 24',24]]},
        {type:'toggle',key:'gcol',label:'Colour grain'}]},
      {title:'Glow and tone',controls:[
        {type:'slider',key:'glow',label:'Glow',min:0,max:1,step:.01},
        {type:'slider',key:'vig',label:'Dark edges',min:0,max:1,step:.01},
        {type:'slider',key:'bright',label:'Brightness',min:-.4,max:.4,step:.01},
        {type:'slider',key:'contrast',label:'Contrast',min:.5,max:1.8,step:.01},
        {type:'slider',key:'sat',label:'Saturation',min:0,max:1.8,step:.01}]}]}
  ],
  motions:[['Drift once',(c,D,mk)=>[mk(0,{drift:.2}),mk(D/2,{drift:.9}),mk(D,{drift:.2})]],['Glow pulse',(c,D,mk)=>[mk(0,{glow:.1}),mk(D/2,{glow:.7}),mk(D,{glow:.1})]],['Grain fade',(c,D,mk)=>[mk(0,{grain:0}),mk(D,{grain:.8})]]],
  onChange(key,S){
    if(key==='layout'){if(S.layout==='random')S.pts=[0,1,2,3,4,5].map(()=>[.1+Math.random()*.8,.1+Math.random()*.8]);else S.pts=JSON.parse(JSON.stringify(GG.layouts[S.layout]))}
    if(key==='cols'||key==='base')S.pal='';
    if(key==='cols'){S.sel=Math.min(S.sel,S.cols.length-1)}},
  drag(dx,dy,S){const p=S.pts[S.sel];if(!p)return;p[0]=GG.clamp(p[0]+dx*.0016,-.2,1.2);p[1]=GG.clamp(p[1]+dy*.0016,-.2,1.2)},
  render(c,W,Hh,S,t){GG.paint(c,W,Hh,S,t)}
};


return {TOOL,GG,GGPRE,GGP,ggApplyPre};
})(PX('gg'));
const BPX=(function(S){

const ORDERS=[['Top to bottom','down'],['Left to right','across'],['Diagonal','diag'],['From the centre','centre'],['Outside in','edge'],['Longest first','long'],['Random','random'],['All together','once']];
const BASE={bg:'custom',bgc:'#0B0D10',ink:'#FFFFFF',colMode:'one',glow:.4,weight:2.4,style:'solid',wobble:0,tip:true,mode:'edges',levels:10,detail:.6,sens:.55,
  grid:'blueprint',gridCol:'#FFFFFF',gridOp:.28,gridSize:40,gridWeight:1,gridFade:0,scan:1,photo:.5,photoFade:true,wash:'#740700',washAmt:0,ground:'none',g1:'#6FB1FF',g2:'#1B56C2',gAngle:90};
const LOOKS=[
 ['blueprint','Blueprint',{bgc:'#0B3A8C',grid:'blueprint',gridOp:.32,glow:.25,photo:.35,wash:'#0B3A8C',washAmt:.6}],
 ['sky','Sky scan',{bgc:'#2C7BE5',ground:'gradient',g1:'#8FC4FF',g2:'#1B56C2',grid:'scan',gridOp:.32,glow:.55,photo:.25,gridFade:.3}],
 ['ink','Ink glow',{grid:'square',gridOp:.14,glow:.8,photo:.3}],
 ['red','Red schematic',{bgc:'#740700',grid:'dots',gridOp:.4,glow:.2,weight:2.2,photo:.3,wash:'#A10700',washAmt:.5}],
 ['lime','Lime tech',{ink:'#D4FD4F',grid:'dots',gridCol:'#D4FD4F',gridOp:.3,glow:.65,photo:.2}],
 ['paper','Paper',{bgc:'#FFFFFF',ink:'#0B0D10',grid:'blueprint',gridCol:'#740700',gridOp:.2,glow:0,photo:.12,weight:2}],
 ['xray','X-ray',{ink:'#C4C8CB',mode:'both',levels:14,glow:.7,grid:'none',photo:.45,tip:false}],
 ['topo','Topographic',{ink:'#D4FD4F',mode:'contours',levels:18,glow:.2,grid:'polar',gridCol:'#D4FD4F',gridOp:.12,photo:0,weight:1.6}],
 ['neon','Neon coral',{ink:'#F47F74',glow:1,weight:3,grid:'iso',gridCol:'#F47F74',gridOp:.16,photo:.2}],
 ['chalk','Chalk',{bgc:'#1E232B',ink:'#C4C8CB',style:'dashed',wobble:.7,glow:0,grid:'hatch',gridOp:.1,photo:.15,weight:2.8}],
 ['dash','Hidden lines',{mode:'both',levels:8,style:'solid',grid:'cross',gridOp:.3,glow:.3,photo:.25}],
 ['mono','Mono print',{bgc:'#FFFFFF',ink:'#0B0D10',mode:'edges',levels:10,grid:'none',glow:0,photo:0,weight:1.8,tip:false}]];
function lookThumb(x,w,h,L){const v=Object.assign({},BASE,L[2]);x.fillStyle=v.bgc;x.fillRect(0,0,w,h);if(v.ground==='gradient'){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,v.g1);g.addColorStop(1,v.g2);x.fillStyle=g;x.fillRect(0,0,w,h)}
  if(v.grid!=='none'){x.strokeStyle=v.gridCol;x.globalAlpha=Math.min(1,v.gridOp*2);x.lineWidth=1;x.beginPath();for(let i=0;i<=w;i+=15){x.moveTo(i,0);x.lineTo(i,h);x.moveTo(0,i);x.lineTo(w,i)}x.stroke();x.globalAlpha=1}
  x.strokeStyle=v.ink;x.lineWidth=2.5;x.lineJoin='round';x.shadowColor=v.ink;x.shadowBlur=v.glow*8;x.setLineDash(v.style==='dashed'?[8,5]:[]);x.beginPath();const cx=w/2,cy=h/2,r=h*.3;for(let i=0;i<6;i++){const a=i*Math.PI/3-Math.PI/2;x.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a))}x.closePath();
  x.moveTo(cx,cy-r);x.lineTo(cx,cy);x.lineTo(cx+r*.87,cy+r*.5);x.moveTo(cx,cy);x.lineTo(cx-r*.87,cy+r*.5);x.stroke();if(v.mode!=='edges'){x.globalAlpha=.6;x.setLineDash([3,3]);x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,r*.55,0,7);x.stroke()}}
const TOOL={
  id:'blueprint-lab', name:'Blueprint Lab', filePrefix:'GALVURE_BLUEPRINT_',
  loopSeconds:5, hint:'Drag to move the picture', maskTab:'mask', zoomKey:'zoom',
  state:Object.assign({},BASE,LOOKS[0][2],{src:'cube',lookId:'blueprint',grad:['#FFFFFF','#8FC4FF'],auto:true,draw:1,order:'down',spread:.35,drawStyle:'trace',drawLen:.55,
    zoom:1,dx:0,dy:0,keep:'picture',mask:maskDefault()}),
  pose:['draw','weight','glow','wobble','gridOp','gridFade','photo','washAmt','zoom','dx','dy','mask.x','mask.y','mask.w','mask.h','mask.soft'],
  noLook:[],
  presetKeys:['lookId','mode','detail','sens','levels','weight','style','wobble','tip','ink','colMode','grad','glow','order','spread','drawStyle','drawLen','grid','gridSize','gridWeight','gridFade','gridOp','gridCol','scan','photo','photoFade','wash','washAmt','ground','g1','g2','gAngle','bg','bgc'],
  tabs:[
    {id:'design',label:'Design',sections:[
      {title:'Look library',hint:'12 looks, then fine-tune in the other tabs',controls:[
        {type:'tiles',key:'lookId',cols:4,items:LOOKS.map(L=>({id:L[0],label:L[1],draw:(x,w,h)=>lookThumb(x,w,h,L)})),
          onPick:(it,S)=>{const L=LOOKS.find(l=>l[0]===it.id);Object.assign(S,JSON.parse(JSON.stringify(BASE)),JSON.parse(JSON.stringify(L[2])));S.lookId=it.id}}]},
      {title:'Picture',hint:'sample, picture, GIF or video',controls:[
        {type:'tiles',key:'src',cols:4,items:[
          {id:'cube',label:'Cube',draw:(x,w,h)=>SAMPLES.cube(x,w,h)},{id:'sphere',label:'Sphere',draw:(x,w,h)=>SAMPLES.sphere(x,w,h)},
          {id:'torus',label:'Ring',draw:(x,w,h)=>SAMPLES.torus(x,w,h)},{id:'type',label:'Type',draw:(x,w,h)=>SAMPLES.type(x,w,h)}],
          onPick:(it,S)=>setSource(it.id)},
        {type:'file',label:'Add a photo, logo, vector or video',
          note:'PNG, JPG, WebP, AVIF, BMP, ICO, TIFF, SVG, PDF, Illustrator (.ai saved with PDF compatibility), GIF, MP4, WebM, MOV. Drop or paste it on the preview too. A video or GIF is traced frame by frame. Best results: one clear object, plain or soft background. Nothing is uploaded.',
          onmedia:(m,S,api)=>TOOL.useMedia(m,S,api)}]},
      {title:'Framing',controls:[{type:'slider',key:'zoom',label:'Zoom',min:.5,max:3,step:.01},{type:'slider',key:'dx',label:'Move left / right',min:-1,max:1,step:.01},{type:'slider',key:'dy',label:'Move up / down',min:-1,max:1,step:.01}]}]},
    {id:'lines',label:'Lines',sections:[
      {title:'Drawing',hint:'what becomes a line',controls:[
        {type:'chips',key:'mode',items:[['Edges','edges'],['Contours','contours'],['Both','both']]},
        {type:'slider',key:'detail',label:'Detail',min:0,max:1,step:.01},
        {type:'slider',key:'sens',label:'Sensitivity',min:0,max:1,step:.01,show:S=>S.mode!=='contours'},
        {type:'slider',key:'levels',label:'Contour levels',min:3,max:24,step:1,show:S=>S.mode!=='edges'}]},
      {title:'Line style',controls:[
        {type:'chips',key:'style',items:[['Solid','solid'],['Dashed','dashed'],['Dotted','dotted'],['Dash-dot','dashdot']]},
        {type:'slider',key:'weight',label:'Line weight',min:.6,max:8,step:.1},
        {type:'slider',key:'wobble',label:'Hand-drawn wobble',min:0,max:1,step:.01},
        {type:'toggle',key:'tip',label:'Glowing drawing point'}]},
      {title:'Colour and glow',controls:[
        {type:'chips',key:'colMode',items:[['One colour','one'],['Gradient','grad']]},
        {type:'color',key:'ink',label:'Line colour',show:S=>S.colMode==='one'},
        {type:'gradient',key:'grad',show:S=>S.colMode==='grad'},
        {type:'slider',key:'glow',label:'Glow',min:0,max:1,step:.01}]},
      {title:'Draw-on',hint:'lines appear, hold, then reset',controls:[
        {type:'toggle',key:'auto',label:'Play draw-on in the loop'},
        {type:'slider',key:'draw',label:'Drawn so far',min:0,max:1,step:.01,show:S=>!S.auto},
        {type:'chips',key:'drawStyle',items:[['Trace the lines','trace'],['Fade in','fade'],['Wipe','wipe']]},
        {type:'chips',key:'order',items:ORDERS,show:S=>S.drawStyle!=='wipe'},
        {type:'slider',key:'spread',label:'Overlap',min:.05,max:1,step:.01,show:S=>S.order!=='once'&&S.drawStyle!=='wipe'},
        {type:'slider',key:'drawLen',label:'Share of the loop spent drawing',min:.2,max:.85,step:.01,show:S=>S.auto}]}]},
    {id:'ground',label:'Ground',sections:[
      {title:'Grid',controls:[
        {type:'chips',key:'grid',items:[['None','none'],['Square','square'],['Blueprint','blueprint'],['Dots','dots'],['Crosses','cross'],['Scan lines','scan'],['Isometric','iso'],['Polar','polar'],['Hatch','hatch']]},
        {type:'slider',key:'gridSize',label:'Grid size',min:12,max:120,step:1,show:S=>S.grid!=='none'},
        {type:'slider',key:'gridOp',label:'Grid opacity',min:0,max:1,step:.01,show:S=>S.grid!=='none'},
        {type:'color',key:'gridCol',label:'Grid colour',show:S=>S.grid!=='none'}]},
      {title:'Grid fine-tune',fold:true,controls:[
        {type:'slider',key:'gridWeight',label:'Grid line weight',min:.4,max:4,step:.1,show:S=>S.grid!=='none'},
        {type:'slider',key:'gridFade',label:'Fade toward the edges',min:0,max:1,step:.01,show:S=>S.grid!=='none'},
        {type:'slider',key:'scan',label:'Scan speed (cycles per loop)',min:0,max:4,step:1,show:S=>S.grid==='scan'}]},
      {title:'Original picture',hint:'kept faded under the lines',controls:[
        {type:'slider',key:'photo',label:'Picture strength',min:0,max:1,step:.01},
        {type:'toggle',key:'photoFade',label:'Picture fades as lines draw',show:S=>S.photo>0},
        {type:'color',key:'wash',label:'Tint',show:S=>S.photo>0},
        {type:'slider',key:'washAmt',label:'Tint strength',min:0,max:1,step:.01,show:S=>S.photo>0}]},
      {title:'Ground',hint:'colour behind everything. Gradient and vignette are part of the artwork; Export > Without removes only the flat colour',controls:[
        {type:'chips',key:'ground',items:[['Flat colour','none'],['Gradient','gradient'],['Dark edges','vignette']]},
        {type:'color',key:'g1',label:'Gradient top',show:S=>S.ground==='gradient'},
        {type:'color',key:'g2',label:'Gradient bottom',show:S=>S.ground==='gradient'},
        {type:'slider',key:'gAngle',label:'Gradient angle',min:0,max:360,step:1,show:S=>S.ground==='gradient'},
        {type:'background'}]}]},
    {id:'mask',label:'Mask',sections:[
      {title:'Where the drawing applies',controls:[
        {type:'chips',key:'keep',items:[['Keep the picture elsewhere','picture'],['Empty elsewhere','clear']]},
        {type:'mask',key:'mask'}]}]}
  ],
  motions:[
    ['Draw on',(c,D,mk)=>{S.auto=false;return [mk(0,{draw:0}),mk(D*.65,{draw:1}),mk(D,{draw:1})]}],
    ['Picture to lines',(c,D,mk)=>[mk(0,{photo:.9}),mk(D*.7,{photo:0}),mk(D,{photo:0})]],
    ['Grid in',(c,D,mk)=>[mk(0,{gridOp:0}),mk(D*.5,{gridOp:S.gridOp||.3}),mk(D,{gridOp:S.gridOp||.3})]]],
  drag(dx,dy,S){const k=.004/S.zoom;S.dx=Math.max(-1,Math.min(1,S.dx-dx*k));S.dy=Math.max(-1,Math.min(1,S.dy-dy*k))},
  async init(S,api){await setSource(S.src==='own'?'cube':S.src)},
  async onFile(file,S,api){try{await TOOL.useMedia(await MEDIA.load(file),S,api)}catch(e){api.say(e&&e.message||String(e),1)}},
  async useMedia(m,S,api){if(MED&&MED.kind==='video')MED.el.pause();MED=m;SRC=null;S.src='own';DIRTY=true;
    if(m.dur>0)api.setLoop(Math.min(60,Math.max(1,m.dur)));const what=m.kind==='video'?'Video':m.kind==='anim'?'GIF':m.vector?'Vector':'Picture';
    api.say(what+' loaded: '+m.name+(m.dur?' ('+m.dur.toFixed(1)+' s)':'')+(m.pages>1?' (page '+m.page+' of '+m.pages+')':''));api.changed('src')},
  async beforeFrame(t){if(MED&&MED.kind==='video'){await MED.seek(t);DIRTY=true}},
  async recordStart(){if(MED&&MED.kind==='video')await MED.start()},
  afterExport(){if(MED&&MED.kind==='video')MED.stop();DIRTY=true},
  render(c,W,Hh,S,t,input){const x=c.getContext('2d');if(!feed(S,t,input))return;analyse(S);
    const zz=input?1:(S.zoom||1),ddx=input?0:(S.dx||0),ddy=input?0:(S.dy||0),m=Math.min(W,Hh),k=Math.min(W/SW,Hh/SH)*zz,ox=W/2-SW*k/2-ddx*SW*k*.5,oy=Hh/2-SH*k/2-ddy*SH*k*.5;
    /* timing: draw progress P, line opacity A, return-of-picture q */
    let P=S.draw,A=1,q=0;
    if(S.auto){const u=((t/LOOP)%1+1)%1,dl=Math.min(.85,S.drawLen);if(u<dl){const e=u/dl;P=e*e*(3-2*e)}else P=1;if(u>.88){q=(u-.88)/.12;A=1-q}}
    const photoA=S.photo*(S.photoFade?1-P*(1-q):1);
    const drawPhoto=a=>q2=>{if(a<=0||!SRCCV.width)return;q2.save();q2.globalAlpha=a;q2.drawImage(SRCCV,0,0,SW,SH,ox,oy,SW*k,SH*k);
      if(S.washAmt>0){q2.globalCompositeOperation='source-atop';q2.globalAlpha=a*S.washAmt;q2.fillStyle=S.wash;q2.fillRect(ox,oy,SW*k,SH*k)}q2.restore()};
    const eff=q2=>{if(S.paper){q2.fillStyle=S.bgc;q2.fillRect(0,0,W,Hh)}drawGround(q2,S,W,Hh);drawPhoto(photoA)(q2);drawGrid(q2,S,W,Hh,m,t);if(A>0)drawLines(q2,S,k,ox,oy,P,A,m,W,Hh)};
    maskBlend(x,W,Hh,S.mask,S.keep==='picture'?drawPhoto(S.photo>0?1:0):null,eff)}
};
/* ---- source handling ---- */
let SW=2,SH=2,F=null,MED=null,SRC=null,DIRTY=true,LASTKEY='',PATHS=[],AKEY='',OKEY='';const SRCCV=document.createElement('canvas');
const SAMPLES={
  cube(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const cx=w/2,cy=h/2,s=w*.3,dx=s*.866,dy=s*.5;
    const face=(pts,a,b)=>{const g=x.createLinearGradient(pts[0][0],pts[0][1],pts[2][0],pts[2][1]);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.beginPath();pts.forEach(p=>x.lineTo(p[0],p[1]));x.fill()};
    face([[cx,cy-s*1.05],[cx+dx,cy-s*1.05+dy],[cx,cy-s*1.05+2*dy],[cx-dx,cy-s*1.05+dy]],'#ffffff','#d6d6d6');
    face([[cx-dx,cy-s*1.05+dy],[cx,cy-s*1.05+2*dy],[cx,cy+s*.95],[cx-dx,cy+s*.95-dy]],'#9a9a9a','#6a6a6a');
    face([[cx+dx,cy-s*1.05+dy],[cx,cy-s*1.05+2*dy],[cx,cy+s*.95],[cx+dx,cy+s*.95-dy]],'#555','#2f2f2f')},
  sphere(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const g=x.createRadialGradient(w*.38,h*.34,w*.02,w*.5,h*.5,w*.46);g.addColorStop(0,'#fff');g.addColorStop(.55,'#8a8a8a');g.addColorStop(1,'#1a1a1a');x.fillStyle=g;x.beginPath();x.arc(w/2,h/2,w*.4,0,7);x.fill()},
  torus(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const R=w*.4,g=x.createLinearGradient(w*.2,h*.1,w*.8,h*.9);g.addColorStop(0,'#fff');g.addColorStop(.5,'#8d8d8d');g.addColorStop(1,'#2a2a2a');x.fillStyle=g;x.beginPath();x.arc(w/2,h/2,R,0,7);x.fill();
    x.fillStyle='#000';x.beginPath();x.arc(w/2,h/2,R*.5,0,7);x.fill();const g2=x.createLinearGradient(w*.2,h*.1,w*.8,h*.9);g2.addColorStop(0,'#2a2a2a');g2.addColorStop(1,'#bbb');x.strokeStyle=g2;x.lineWidth=R*.08;x.beginPath();x.arc(w/2,h/2,R*.5,0,7);x.stroke()},
  type(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff');g.addColorStop(1,'#666');x.fillStyle=g;x.font='700 '+Math.round(w*.7)+'px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('G',w/2,h*.54)}};
async function setSource(id){if(id==='own')return;if(MED&&MED.kind==='video')MED.el.pause();MED=null;const c=document.createElement('canvas');c.width=c.height=800;SAMPLES[id](c.getContext('2d'),800,800);SRC=c;DIRTY=true}
function feed(S,t,input){const d=input||(MED?MED.at(t):SRC);if(!d)return false;
  const key=input?'c'+input.sig:MED?(MED.kind==='video'?'v'+(d.currentTime||0).toFixed(3):MED.kind==='anim'?'a'+t.toFixed(2):'i'+MED.name):'s'+S.src;
  if(!DIRTY&&key===LASTKEY&&F)return true;
  const sw=d.videoWidth||d.naturalWidth||d.width,sh=d.videoHeight||d.naturalHeight||d.height;if(!sw||!sh)return !!F;
  const cap=MED&&(MED.kind==='video'||MED.kind==='anim')?440:720,k=Math.min(1,cap/Math.max(sw,sh));SW=Math.max(8,Math.round(sw*k));SH=Math.max(8,Math.round(sh*k));
  if(SRCCV.width!==SW||SRCCV.height!==SH){SRCCV.width=SW;SRCCV.height=SH}const x=SRCCV.getContext('2d',{willReadFrequently:true});x.clearRect(0,0,SW,SH);x.drawImage(d,0,0,SW,SH);
  const px=x.getImageData(0,0,SW,SH).data,N=SW*SH;if(!F||F.length!==N)F=new Float32Array(N);let tr=0;for(let i=0;i<N;i+=5)if(px[i*4+3]<128)tr++;const T=tr>N/5*.02;
  for(let i=0;i<N;i++){const a=px[i*4+3]/255,l=(.2126*px[i*4]+.7152*px[i*4+1]+.0722*px[i*4+2])/255;F[i]=T?a*(.55+.45*l):l*a}
  LASTKEY=key;DIRTY=false;AKEY='';return true}
/* ---- line extraction ---- */
function blur(src,w,h,s){const r=Math.max(1,Math.ceil(s*3)),kr=new Float32Array(2*r+1);let sum=0;for(let i=-r;i<=r;i++){kr[i+r]=Math.exp(-i*i/(2*s*s));sum+=kr[i+r]}for(let i=0;i<kr.length;i++)kr[i]/=sum;
  const tmp=new Float32Array(w*h),out=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=0;for(let i=-r;i<=r;i++){const xx=x+i<0?0:x+i>=w?w-1:x+i;a+=src[y*w+xx]*kr[i+r]}tmp[y*w+x]=a}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=0;for(let i=-r;i<=r;i++){const yy=y+i<0?0:y+i>=h?h-1:y+i;a+=tmp[yy*w+x]*kr[i+r]}out[y*w+x]=a}return out}
function analyse(S){const key=LASTKEY+'|'+S.mode+'|'+S.detail+'|'+S.sens+'|'+S.levels;if(key===AKEY)return;AKEY=key;OKEY='';PATHS=[];
  if(S.mode!=='contours')edgePaths(S);if(S.mode!=='edges')contourPaths(S)}
function addPath(pts,kind){const n=pts.length/2;if(n<2)return;const p=Float32Array.from(pts),cum=new Float32Array(n);let cx=0,cy=0;
  for(let i=0;i<n;i++){cx+=p[i*2];cy+=p[i*2+1];if(i)cum[i]=cum[i-1]+Math.hypot(p[i*2]-p[i*2-2],p[i*2+1]-p[i*2-1])}
  PATHS.push({p,cum,len:cum[n-1]||1,cx:cx/n,cy:cy/n,kind,rnd:((PATHS.length*2654435761)>>>0)/4294967296})}
function edgePaths(S){const N=SW*SH,B=blur(F,SW,SH,2.4-1.7*S.detail),mag=new Float32Array(N),dir=new Uint8Array(N);let mx=0;
  for(let y=1;y<SH-1;y++)for(let x=1;x<SW-1;x++){const i=y*SW+x,gx=(B[i-SW+1]+2*B[i+1]+B[i+SW+1])-(B[i-SW-1]+2*B[i-1]+B[i+SW-1]),gy=(B[i+SW-1]+2*B[i+SW]+B[i+SW+1])-(B[i-SW-1]+2*B[i-SW]+B[i-SW+1]);
    const m=Math.hypot(gx,gy);mag[i]=m;if(m>mx)mx=m;let a=Math.atan2(gy,gx)*57.2958;if(a<0)a+=180;dir[i]=a<22.5||a>=157.5?0:a<67.5?1:a<112.5?2:3}
  if(mx<1e-4)return;const hist=new Uint32Array(256);for(let i=0;i<N;i++)hist[Math.min(255,mag[i]/mx*255|0)]++;let acc=0,p97=mx;for(let b=255;b>=0;b--){acc+=hist[b];if(acc>N*.03){p97=(b+1)/256*mx;break}}
  const hi=.9-.8*S.sens,lo=hi*.45,nm=new Float32Array(N),off=[[1,0],[1,1],[0,1],[-1,1]];
  for(let y=1;y<SH-1;y++)for(let x=1;x<SW-1;x++){const i=y*SW+x,m=mag[i];if(m<=0)continue;const [ax,ay]=off[dir[i]];if(m>=mag[i+ay*SW+ax]&&m>mag[i-ay*SW-ax])nm[i]=m/p97}
  const E=new Uint8Array(N),st=[];for(let i=0;i<N;i++)if(nm[i]>hi){E[i]=1;st.push(i)}
  const nb=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
  while(st.length){const i=st.pop(),x=i%SW,y=(i/SW)|0;for(const [a,b] of nb){const xx=x+a,yy=y+b;if(xx<1||yy<1||xx>=SW-1||yy>=SH-1)continue;const j=yy*SW+xx;if(!E[j]&&nm[j]>lo){E[j]=1;st.push(j)}}}
  const deg=i=>{let c=0,x=i%SW,y=(i/SW)|0;for(const [a,b] of nb){const xx=x+a,yy=y+b;if(xx>=0&&yy>=0&&xx<SW&&yy<SH&&E[yy*SW+xx])c++}return c};
  const vis=new Uint8Array(N),minLen=Math.round(36-30*S.detail);
  const walk=s=>{const pts=[];let i=s;while(i>=0){vis[i]=1;pts.push(i%SW+.5,((i/SW)|0)+.5);let nx=-1,x=i%SW,y=(i/SW)|0;
      for(let q=0;q<8&&nx<0;q++){const xx=x+nb[q][0],yy=y+nb[q][1];if(xx<0||yy<0||xx>=SW||yy>=SH)continue;const j=yy*SW+xx;if(E[j]&&!vis[j])nx=j}i=nx}return pts};
  const fin=pts=>{const n=pts.length/2;if(n<minLen)return;const sm=[];for(let i=0;i<n;i++){let a=0,b=0,c=0;for(let q=-2;q<=2;q++){const j=i+q;if(j<0||j>=n)continue;a+=pts[j*2];b+=pts[j*2+1];c++}sm.push(i===0||i===n-1?pts[i*2]:a/c,i===0||i===n-1?pts[i*2+1]:b/c)}
    const out=[];for(let i=0;i<n;i++)if(i%2===0||i===n-1)out.push(sm[i*2],sm[i*2+1]);addPath(out,0)};
  for(let i=0;i<N;i++)if(E[i]&&!vis[i]&&deg(i)===1)fin(walk(i));
  for(let i=0;i<N;i++)if(E[i]&&!vis[i])fin(walk(i))}
function contourPaths(S){const B=blur(F,SW,SH,1+(1-S.detail)*2.5),L=S.levels,kind=S.mode==='both'?1:0;
  for(let l=0;l<L;l++){const v=(l+1)/(L+1),adj=new Map(),pos=new Map();
    const pt=(id,a,b)=>{if(!pos.has(id)){const x=(id>>1)%SW,y=((id>>1)/SW)|0;if(id&1){const q=(v-a)/(b-a);pos.set(id,[x+.5,y+.5+q])}else{const q=(v-a)/(b-a);pos.set(id,[x+.5+q,y+.5])}}};
    const link=(p,q)=>{(adj.get(p)||adj.set(p,[]).get(p)).push(q);(adj.get(q)||adj.set(q,[]).get(q)).push(p)};
    for(let y=0;y<SH-1;y++)for(let x=0;x<SW-1;x++){const i=y*SW+x,a=B[i],b=B[i+1],c=B[i+SW+1],d=B[i+SW],cs=(a>v?1:0)|(b>v?2:0)|(c>v?4:0)|(d>v?8:0);if(cs===0||cs===15)continue;
      const T=i*2,Bt=(i+SW)*2,Lf=i*2+1,R=(i+1)*2+1;pt(T,a,b);pt(Bt,d,c);pt(Lf,a,d);pt(R,b,c);
      const seg=[null,[Lf,T],[T,R],[Lf,R],[R,Bt],'s5',[T,Bt],[Lf,Bt],[Lf,Bt],[T,Bt],'s10',[R,Bt],[Lf,R],[T,R],[Lf,T]][cs];
      if(seg==='s5'){if((a+b+c+d)/4>v){link(T,R);link(Lf,Bt)}else{link(Lf,T);link(R,Bt)}}
      else if(seg==='s10'){if((a+b+c+d)/4>v){link(Lf,T);link(R,Bt)}else{link(T,R);link(Lf,Bt)}}
      else link(seg[0],seg[1])}
    const seen=new Set(),run=s=>{const pts=[];let cur=s,prev=-1;while(cur>=0){seen.add(cur);const q=pos.get(cur);pts.push(q[0],q[1]);let nx=-1;for(const n of adj.get(cur))if(n!==prev&&!seen.has(n)){nx=n;break}
        if(nx<0){for(const n of adj.get(cur))if(n===s&&prev!==s&&pts.length>6){pts.push(pos.get(s)[0],pos.get(s)[1])}}prev=cur;cur=nx}return pts};
    for(const [id,n] of adj)if(n.length===1&&!seen.has(id)){const p=run(id);if(p.length>=16)addPath(p,kind)}
    for(const [id] of adj)if(!seen.has(id)){const p=run(id);if(p.length>=16)addPath(p,kind)}}}
/* ---- drawing ---- */
function orderKeys(S){const key=AKEY+'|'+S.order;if(key===OKEY)return;OKEY=key;let lo=1e9,hi=-1e9;
  for(const p of PATHS){const d=Math.hypot(p.cx-SW/2,p.cy-SH/2);p.o=S.order==='down'?p.cy:S.order==='across'?p.cx:S.order==='diag'?p.cx+p.cy:S.order==='centre'?d:S.order==='edge'?-d:S.order==='long'?-p.len:S.order==='random'?p.rnd:0;if(p.o<lo)lo=p.o;if(p.o>hi)hi=p.o}
  for(const p of PATHS)p.o=S.order==='once'||hi===lo?0:(p.o-lo)/(hi-lo)}
/* draws the first `frac` of a path; returns the end point when the path is only partly drawn */
function strokePath(q,P,k,ox,oy,frac,wob){const p=P.p,n=p.length/2,Lg=frac*P.len;let end=n;if(frac<1){end=1;while(end<n&&P.cum[end]<Lg)end++}
  const X=j=>ox+p[j*2]*k+(wob?Math.sin(j*.45+P.rnd*50)*wob:0),Y=j=>oy+p[j*2+1]*k+(wob?Math.cos(j*.37+P.rnd*30)*wob:0);
  q.moveTo(X(0),Y(0));for(let j=1;j<end;j++)q.lineTo(X(j),Y(j));
  if(frac<1&&end<n){const a=P.cum[end-1],b=P.cum[end],f=(Lg-a)/((b-a)||1),x=X(end-1)+(X(end)-X(end-1))*f,y=Y(end-1)+(Y(end)-Y(end-1))*f;q.lineTo(x,y);return[x,y]}return null}
function drawLines(q,S,k,ox,oy,P,A,m,W,Hh){orderKeys(S);const wipe=S.drawStyle==='wipe',fade=S.drawStyle==='fade',once=S.order==='once'||wipe,w=once?1:Math.max(.05,S.spread),Pp=once?P:P*(1+w);
  q.save();q.lineCap=q.lineJoin='round';
  if(S.colMode==='grad'){const g=q.createLinearGradient(0,0,W,Hh);S.grad.forEach((c,i)=>g.addColorStop(i/(S.grad.length-1),c));q.strokeStyle=g}else q.strokeStyle=S.ink;
  const base=Math.max(.6,S.weight*m/1000),wob=S.wobble*m/1000*2.4,tipc=S.colMode==='grad'?S.grad[S.grad.length-1]:S.ink,tips=[];
  if(wipe){q.beginPath();if(S.order==='across')q.rect(0,0,W*P,Hh);else if(S.order==='centre'||S.order==='edge')q.arc(W/2,Hh/2,Math.hypot(W,Hh)/2*P,0,7);else q.rect(0,0,W,Hh*P);q.clip()}
  const dashes={solid:[],dashed:[base*4,base*2.4],dotted:[.01,base*2.8],dashdot:[base*5,base*2,.01,base*2]};
  for(const kind of [1,0]){for(let bk=4;bk>=1;bk--){q.beginPath();let any=false;
      for(const p of PATHS){if((p.kind===1)!==(kind===1))continue;
        let f=1,al=1;if(!once&&!fade)f=Math.max(0,Math.min(1,(Pp-p.o)/w));else if(fade)al=once?Math.min(1,P*3):Math.max(0,Math.min(1,(Pp-p.o)/w));
        if(f<=0||al<=0)continue;if(Math.ceil(al*4)!==bk)continue;const e=strokePath(q,p,k,ox,oy,f,wob);if(e)tips.push(e);any=true}
      if(!any)continue;q.globalAlpha=A*(kind===1?.55:1)*bk/4;q.lineWidth=kind===1?base*.65:base*(S.style==='dotted'?1.3:1);q.setLineDash(kind===1?[base*3,base*2.2]:dashes[S.style]||[]);
      if(S.glow>0){q.shadowColor=S.colMode==='grad'?tipc:S.ink;q.shadowBlur=S.glow*m*.025}q.stroke();q.shadowBlur=0}}
  if(S.tip&&!wipe&&!fade){q.setLineDash([]);q.globalAlpha=A;q.fillStyle='#fff';q.shadowColor=tipc;q.shadowBlur=m*.02;for(const [x,y] of tips){q.beginPath();q.arc(x,y,base*1.7,0,7);q.fill()}}
  q.restore()}
function drawGround(q,S,W,Hh){if(S.ground==='gradient'){const a=S.gAngle*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a)*-1,R=Math.hypot(W,Hh)/2,g=q.createLinearGradient(W/2-dx*R,Hh/2-dy*R,W/2+dx*R,Hh/2+dy*R);g.addColorStop(0,S.g1);g.addColorStop(1,S.g2);q.fillStyle=g;q.fillRect(0,0,W,Hh)}
  else if(S.ground==='vignette'){const g=q.createRadialGradient(W/2,Hh/2,Math.min(W,Hh)*.25,W/2,Hh/2,Math.hypot(W,Hh)/2);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.65)');q.fillStyle=g;q.fillRect(0,0,W,Hh)}}
function drawGrid(q0,S,W,Hh,m,t){if(S.grid==='none'||S.gridOp<=0)return;const sc=scratch('grid',W,Hh),q=sc.x,step=Math.max(4,m*S.gridSize/1000),lw=Math.max(1,m/900)*S.gridWeight,cx=W/2,cy=Hh/2,R=Math.hypot(W,Hh)/2;
  q.strokeStyle=q.fillStyle=S.gridCol;q.lineWidth=lw;q.globalAlpha=S.gridOp;
  const fam=(deg,sp,sel)=>{const a=deg*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx,n=Math.ceil(R/sp);q.beginPath();for(let i=-n;i<=n;i++){if(sel&&!sel(i))continue;const px=cx+nx*i*sp,py=cy+ny*i*sp;q.moveTo(px-dx*R,py-dy*R);q.lineTo(px+dx*R,py+dy*R)}q.stroke()};
  const pts=(fn)=>{const nx=Math.ceil(cx/step),ny=Math.ceil(cy/step);for(let i=-nx;i<=nx;i++)for(let j=-ny;j<=ny;j++)fn(cx+i*step,cy+j*step)};
  if(S.grid==='square'){fam(0,step);fam(90,step)}
  else if(S.grid==='blueprint'){q.globalAlpha=S.gridOp*.4;fam(0,step,i=>i%5);fam(90,step,i=>i%5);q.globalAlpha=S.gridOp;q.lineWidth=lw*1.7;fam(0,step,i=>i%5===0);fam(90,step,i=>i%5===0)}
  else if(S.grid==='dots'){const r=lw*1.1;pts((x,y)=>q.fillRect(x-r,y-r,r*2,r*2))}
  else if(S.grid==='cross'){const r=step*.12;q.beginPath();pts((x,y)=>{q.moveTo(x-r,y);q.lineTo(x+r,y);q.moveTo(x,y-r);q.lineTo(x,y+r)});q.stroke()}
  else if(S.grid==='iso'){fam(90,step*.866);fam(30,step*.866);fam(150,step*.866)}
  else if(S.grid==='hatch'){fam(45,step*.5)}
  else if(S.grid==='polar'){q.beginPath();for(let r=step;r<R;r+=step){q.moveTo(cx+r,cy);q.arc(cx,cy,r,0,Math.PI*2)}for(let i=0;i<24;i++){const a=i*Math.PI/12;q.moveTo(cx,cy);q.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R)}q.stroke()}
  else{const sp=Math.max(3,step*.22),o=((t/LOOP)*S.scan*sp)%sp;q.beginPath();for(let y=-sp+o;y<Hh+sp;y+=sp){q.moveTo(0,y);q.lineTo(W,y)}q.stroke()}
  if(S.gridFade>0){q.globalAlpha=1;q.globalCompositeOperation='destination-in';const g=q.createRadialGradient(cx,cy,R*(1-S.gridFade)*.7,cx,cy,R);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,W,Hh);q.globalCompositeOperation='source-over'}
  q0.drawImage(sc.c,0,0)}


return {TOOL,LOOKS,BASE};
})(PX('bp'));
const CGX=(function(S){
/* ==== TOOL:BEGIN ====  Construction Grid: logo construction-guide reveal. Everything this tool adds lives in this block. */
const PHI=1.6180339887, TAU=Math.PI*2;
const LOGOS={white:'PD94bWwgdmVyc2lvbj0iMS4wIj8+PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTA1Ni45ODcgMTY5LjcxMSIgeG1sbnM6YzJwYT0iaHR0cDovL2MycGEub3JnL21hbmlmZXN0Ij4KICA8ZGVmcz4KICA8L2RlZnM+CiAgPHRpdGxlPkdhbHZ1cmUgLSBXb3JkTWFyayBXaGl0ZTwvdGl0bGU+CiAgPGcgaWQ9IkxheWVyXzEiIGRhdGEtbmFtZT0iTGF5ZXIgMSI+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgPC9nPgogICAgPC9nPgogICAgPGc+CiAgICAgIDxnPgogICAgICAgIDxnPgogICAgICAgICAgPGc+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICA8L2c+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8ZyBvcGFjaXR5PSIwIj4KICAgICAgICA8Zz4KICAgICAgICAgIDxnPgogICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik0xNjMuNzYyIDE2Ny4wMiBMMjIzLjY5IDQuNDYzIEwyNzYuMDYgNC40NjMgTDMzNS45ODggMTY3LjAyIEwyOTcuNTk4IDE2Ny4wMiBMMjg0LjM4MyAxMzAuNTU3IEwyMTMuOTAyIDEzMC41NTcgTDIwMC40NDIgMTY3LjAyIFogTTI0Ny42NTggMzUuMzYyIEwyMzUuMDE5IDcyLjc4MyBMMjI1LjM3OSA5OS4xNjkgTDI3Mi45MDQgOTkuMTY5IEwyNjMuMjY0IDcyLjc4NyBMMjUxLjEyIDM1LjM2MiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMzQ5LjY4OCAxNjcuMDIgTDM0OS42ODggNC40NjMgTDM4NC45OTIgNC40NjMgTDM4NC45OTIgMTM1LjM4NyBMNDY5LjY2NSAxMzUuMzg3IEw0NjkuNjY1IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNTAxLjkzOCAxNjcuMDIgTDQ0Mi45ODEgNC40NjMgTDQ4Mi44MzUgNC40NjMgTDUyNC42ODIgMTI3LjMxMSBMNTI4LjEzNiAxMjcuMzExIEw1NjkuMjQ5IDQuNDYzIEw2MDguODU2IDQuNDYzIEw1NDkuODk4IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNjE5LjE5NiAxMDMuODUxIEw2MTkuMTk2IDQuNDYzIEw2NTQuMjU1IDQuNDYzIEw2NTQuMjU1IDk3LjcwNCBDNjU0LjI1NSAxMzEuNDQzIDY2Mi4zOTUgMTQyLjEyNCA2ODguMDAyIDE0Mi4xMjQgTDY5Mi45ODIgMTQyLjEyNCBDNzE5Ljk3OSAxNDIuMTI0IDcyNi4zODMgMTI5LjYzIDcyNi4zODMgOTcuNzA0IEw3MjYuMzgzIDQuNDYzIEw3NjEuNjg3IDQuNDYzIEw3NjEuNjg3IDEwMy44NTEgQzc2MS42ODcgMTQ4LjE3MSA3NDAuNTIxIDE2OS40NjggNjkyLjk4MiAxNjkuNDY4IEM2OTIuOTgyIDE2OS40NjggNjkxLjAwNSAxNjkuNDY4IDY5MC40NDEgMTY5LjQ2OCBDNjkwLjAxNSAxNjkuNDY4IDY4OC4wMDIgMTY5LjQ2OCA2ODguMDAyIDE2OS40NjggQzY0MC43MTMgMTY5LjQ2OCA2MTkuMTk2IDE0NC44OTcgNjE5LjE5NiAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik03ODEuNjM4IDE2OC4wMDcgTDc4MS42MzggNS40NDkgTDg1Ni4zMSA1LjQ0OSBDODkzLjA0MSA1LjQ0OSA5MTYuMDIxIDIwLjI3MyA5MTYuMDIxIDUwLjIzIEw5MTYuMDIxIDU5LjExNSBDOTE2LjAyMSA5MC4wNjkgOTAxLjgxMSA5Ni43MzkgODc1LjgyNyA5OC45OTkgTDg3NS4xODYgOTkuMDU0IEw4NzUuMTg2IDEwMi42NjIgTDg3NS40MzcgMTAyLjY2MiBDODk1LjgzMyAxMDkuMTU2IDkwNy4zMzQgMTE0LjY1MyA5MTIuNjg1IDE0Mi4xMjQgQzkxNC4zNDIgMTUwLjYzIDkxNS4xMjcgMTY4LjAwNyA5MTUuMTI3IDE2OC4wMDcgTDg4MS4xNCAxNjguMDA3IEM4ODEuMTQgMTY4LjAwNyA4ODAuNTYyIDE0NS40ODQgODc1LjgyNyAxMzUuMzM2IEM4NjguMDM0IDExOC42MzggODU3Ljg5NyAxMDkuNzY0IDgzMi4zMjcgMTA5Ljc2NCBMODE2Ljk0MiAxMDkuNzY0IEw4MTYuOTQyIDE2OC4wMDcgWiBNODE2Ljk0MiAzNy4wODIgTDgxNi45NDIgODAuODIyIEw4NTguMDIzIDgwLjgyMiBDODc1Ljg3NSA4MC44MjIgODgxLjQ4NCA3NC4zNTcgODgxLjQ4NCA2My4yMjggTDg4MS40ODQgNTQuMTQyIEM4ODEuNDg0IDQyLjIxNSA4NzYuOTggMzcuMDgyIDg1OC4wMjMgMzcuMDgyIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik05MzMuMzM5IDE2Ny4wMiBMOTMzLjMzOSA0LjQ2MyBMMTA1Ni45ODcgNC40NjMgTDEwNTYuOTg3IDM2LjA5NiBMOTY4LjY0MyAzNi4wOTYgTDk2OC42NDMgNjkuNTU4IEwxMDUzLjMxNiA2OS41NTggTDEwNTMuMzE2IDEwMC45NDYgTDk2OC42NDMgMTAwLjk0NiBMOTY4LjY0MyAxMzUuMzg3IEwxMDU2Ljk4NyAxMzUuMzg3IEwxMDU2Ljk4NyAxNjcuMDIgWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgICAgICAgIDwvZz4KICAgICAgICAgICAgPC9nPgogICAgICAgICAgICA8cGF0aCBkPSJNMTU2LjE4NiA1NS43MzQgTDEyMS4wMDcgNjAuMTk3IEMxMTkuNjcgNTEuODIzIDExNy42OTIgNDQuNTc4IDExMy4xNDcgMzkuMTIzIEMxMDEuMjMzIDI0LjgyNSA2NS4xNyAyNS42MzcgNTAuNTIyIDM1LjA1NCBDNDEuNzY5IDQwLjY4MiAzOC4yMTMgNDkuNjUyIDM2Ljg0NSA2MS4yNzkgQzM1LjE4NiA3NS4zODYgMzQuOTM2IDEwNC4zMiAzNy45MDkgMTE3Ljk3NiBDMzkuNzcyIDEyNi41MzEgNDMuNjUxIDEzMy4zMTQgNTIuMTM1IDEzNy40NTggQzY2LjAwOSAxNDQuMjMzIDk1LjUyNCAxNDMuNjQxIDEwOC41NSAxMzQuOTUzIEMxMTguMDkxIDEyOC41ODkgMTIxLjAwNyAxMTguMzk4IDEyMS4wMDcgMTA2LjUwOCBMNzIuMTc0IDEwNi41MDggTDcyLjE3NCA3Ny4yNzYgTDE1Ni42NjggNzcuMjc2IEwxNTYuNjY4IDEwNy4wMzQgTDE1Mi4zMTIgMTY3LjAwMiBMMTI4LjMzMyAxNjcuMDAyIEwxMjUuNTY0IDE0OC45MjMgTDEyNC4wMTMgMTQ4LjkyMyBDMTE4LjM5MyAxNTUuOTc1IDExMi4zOSAxNjEuMTY3IDEwNS42MzkgMTY0LjU2NyBDOTEuNjQ2IDE3MS42MTUgNjUuMTIgMTcwLjQ5NiA1MC4xIDE2Ni43MTEgQzIxLjc5NiAxNTkuNTc2IDYuOTI0IDEzOS4wMzQgMi4wMzkgMTEwLjU2OSBDLTAuNzU5IDk0LjI2MSAtMC44ODcgNzEuNDY3IDIuOTcyIDU1LjM3MyBDOS44NzggMjYuNTY2IDI5LjUyOSA2LjE4NiA2MC4zOTYgMS4zNzMgQzc2LjkwNSAtMS4yMDIgMTAyLjA2MiAtMC4yOTIgMTE3Ljg2IDUuMjY2IEMxMzkuODQxIDEyLjk5OSAxNTMuNDc4IDI5Ljc1OSAxNTYuMTg2IDU1LjczNCBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICAgIDxnPgogICAgICAgIDxwYXRoIGQ9Ik0xNjUuMTcyIDE2Ni4wMzggTDIyNC4zNzUgNS40NDUgTDI3NS4zNzUgNS40NDUgTDMzNC41NzkgMTY2LjAzOCBMMjk4LjI4NyAxNjYuMDM4IEwyODUuMDcyIDEyOS41NzUgTDIxMy4yMTcgMTI5LjU3NSBMMTk5Ljc1OCAxNjYuMDM4IFogTTI0Ni45NTMgMzQuMzc5IEwyMzQuMDkyIDcyLjQ1OCBMMjIzLjk3MyAxMDAuMTUxIEwyNzQuMzA5IDEwMC4xNTEgTDI2NC4xOTMgNzIuNDY3IEwyNTEuODM0IDM0LjM3OSBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgPHBhdGggZD0iTTM1MC42NzEgMTY2LjAzOCBMMzUwLjY3MSA1LjQ0NSBMMzg0LjAxIDUuNDQ1IEwzODQuMDEgMTM2LjM3IEw0NjguNjgzIDEzNi4zNyBMNDY4LjY4MyAxNjYuMDM4IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNOTM0LjMyMiAxNjYuMDM4IEw5MzQuMzIyIDUuNDQ1IEwxMDU2LjAwNCA1LjQ0NSBMMTA1Ni4wMDQgMzUuMTEzIEw5NjcuNjYxIDM1LjExMyBMOTY3LjY2MSA3MC41NCBMMTA1Mi4zMzMgNzAuNTQgTDEwNTIuMzMzIDk5Ljk2NCBMOTY3LjY2MSA5OS45NjQgTDk2Ny42NjEgMTM2LjM3IEwxMDU2LjAwNCAxMzYuMzcgTDEwNTYuMDA0IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MC41NDcgMi4zNDQgQzc2Ljg5NiAtMC4yMDYgMTAxLjg4OSAwLjY4OSAxMTcuNTM0IDYuMTkzIEMxMzguODg3IDEzLjcwNSAxNTIuMjA0IDI5LjgyOSAxNTUuMTA0IDU0Ljg4MSBMMTIxLjgyNCA1OS4xMDMgQzEyMC40NTcgNTAuOTM5IDExOC40MDMgNDMuODk2IDExMy45MDIgMzguNDk0IEMxMDEuNTk1IDIzLjcyNCA2NC45NjEgMjQuNjAzIDQ5Ljk5IDM0LjIyOCBDNDAuOTcgNDAuMDI3IDM3LjI3MSA0OS4yNDUgMzUuODY5IDYxLjE2NSBDMzQuMTk3IDc1LjM3OSAzMy45NTMgMTA0LjQyMyAzNi45NDkgMTE4LjE4NSBDMzguODc2IDEyNy4wMzQgNDIuOTUgMTM0LjA2NSA1MS43MDQgMTM4LjM0MSBDNjUuODcgMTQ1LjI1OSA5NS43NTMgMTQ0LjY2OCAxMDkuMDk1IDEzNS43NyBDMTE4LjkzIDEyOS4yMSAxMjEuOTg5IDExOC43MzEgMTIxLjk4OSAxMDYuNTA4IEwxMjEuOTg5IDEwNS41MjUgTDczLjE1NyAxMDUuNTI1IEw3My4xNTcgNzguMjU4IEwxNTUuNjg2IDc4LjI1OCBMMTU1LjY4NiAxMDYuOTk4IEwxNTEuMzk4IDE2Ni4wMiBMMTI5LjE3NiAxNjYuMDIgTDEyNi40MDggMTQ3Ljk0MSBMMTIzLjUzOSAxNDcuOTQxIEwxMjMuMjQ0IDE0OC4zMTEgQzExNy43MTMgMTU1LjI1MiAxMTEuODIxIDE2MC4zNTQgMTA1LjE5NyAxNjMuNjkgQzkxLjQ2MyAxNzAuNjA3IDY1LjE2NyAxNjkuNDk1IDUwLjM0MSAxNjUuNzU4IEMyMi40MTQgMTU4LjcxOSA3LjgyNiAxMzguNDg1IDMuMDA4IDExMC40MDMgQzAuMjMyIDk0LjIyNiAwLjEgNzEuNTY3IDMuOTI3IDU1LjYwMiBDMTAuNzQxIDI3LjE4MyAzMC4wNzQgNy4wOTUgNjAuNTQ3IDIuMzQ0IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNTAyLjYxNCAxNjYuMDM4IEw0NDQuMzY5IDUuNDQ1IEw0ODIuMTE4IDUuNDQ1IEw1MjMuOTY1IDEyOC4yOTQgTDUyOC44MyAxMjguMjk0IEw1NjkuOTQzIDUuNDQ1IEw2MDcuNDQxIDUuNDQ1IEw1NDkuMTk2IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MjAuMTY1IDEwMy44NTEgTDYyMC4xNjUgNS40NDUgTDY1My4yNTkgNS40NDUgTDY1My4yNTkgOTcuNzA0IEM2NTMuMjU5IDExNC44MTQgNjU1LjM0NCAxMjYuMDc1IDY2MC43MyAxMzMuMTYxIEM2NjYuMTcyIDE0MC4zMTkgNjc0Ljg3NyAxNDMuMTA2IDY4Ny45ODkgMTQzLjEwNiBMNjkyLjk2OSAxNDMuMTA2IEM3MDYuNzg3IDE0My4xMDYgNzE1LjQyMSAxMzkuODUxIDcyMC41OTggMTMyLjQ0OSBDNzI1LjcxIDEyNS4xNCA3MjcuMzUyIDExMy44OTYgNzI3LjM1MiA5Ny43MDQgTDcyNy4zNTIgNS40NDUgTDc2MC42OTEgNS40NDUgTDc2MC42OTEgMTAzLjg1MSBDNzYwLjY5MSAxMjUuNzM1IDc1NS40OTkgMTQxLjkwMiA3NDQuNDY1IDE1Mi41NzMgQzczMy40MjQgMTYzLjI1MSA3MTYuNDczIDE2OC40ODUgNjkyLjk2OSAxNjguNDg1IEw2ODcuOTg5IDE2OC40ODUgQzY0MS4yNDIgMTY4LjQ4NSA2MjAuMTY1IDE0NC4zNTQgNjIwLjE2NSAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNzgyLjYwNyAxNjcuMDI0IEw3ODIuNjA3IDYuNDMxIEw4NTYuMjk2IDYuNDMxIEM4NzQuNDU2IDYuNDMxIDg4OS4xODIgMTAuMDcyIDg5OS4zNTIgMTcuNDAyIEM5MDkuNDMyIDI0LjY2OCA5MTUuMDI1IDM1LjU2NyA5MTUuMDI1IDUwLjIzIEw5MTUuMDI1IDU5LjExNSBDOTE1LjAyNSA3NC4yOTggOTExLjU4MyA4My40NTEgOTA1LjAxNiA4OS4wNzEgQzg5OC4zOTcgOTQuNzM0IDg4OC40OTUgOTYuOTEgODc1LjcyOCA5OC4wMiBMODc0LjE4OSA5OC4xNTMgTDg3NC4xODkgMTAzLjY0NSBMODc1LjI3MSAxMDMuNjQ1IEM4OTUuMzkzIDExMC4wNiA5MDYuNDY2IDExNS40MDUgOTExLjcwNyAxNDIuMzEyIEM5MTMuMTE0IDE0OS41MzMgOTEzLjg4NiAxNjMuMTg2IDkxNC4wODIgMTY3LjAyNCBMODgyLjA3NiAxNjcuMDI0IEM4ODEuOTA1IDE2Mi42MDQgODgwLjk0NyAxNDQuMDE1IDg3Ni43MDMgMTM0LjkyMSBDODY4Ljc1IDExNy44NzcgODU4LjI2NSAxMDguNzgxIDgzMi4zMTQgMTA4Ljc4MSBMODE1Ljk0NiAxMDguNzgxIEw4MTUuOTQ2IDE2Ny4wMjQgWiBNODE1Ljk0NiAzNi4wOTkgTDgxNS45NDYgODEuODA1IEw4NTguMDA5IDgxLjgwNSBDODY3LjE3OCA4MS44MDUgODczLjIzNyA4MC4xMiA4NzcuMDYxIDc2Ljk1NiBDODgwLjkzIDczLjc1NCA4ODIuNDUzIDY5LjA5MiA4ODIuNDUzIDYzLjIyOCBMODgyLjQ1MyA1NC4xNDIgQzg4Mi40NTMgNDcuODc4IDg4MS4yMTggNDMuMzUyIDg3Ny40NTkgNDAuMzcgQzg3My43NjYgMzcuNDM4IDg2Ny43MzMgMzYuMDk5IDg1OC4wMDkgMzYuMDk5IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgPC9nPgogICAgPC9nPgogIDwvZz4KPG1ldGFkYXRhPjxjMnBhOm1hbmlmZXN0PkFBQVdnbXAxYldJQUFBQWVhblZ0WkdNeWNHRUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lRQUFBQlpjYW5WdFlnQUFBRWRxZFcxa1l6SnRZUUFSQUJDQUFBQ3FBRGliY1FOMWNtNDZZekp3WVRwbVptRTJZVFJqTnkwME1EUmlMVFJrWWpRdE9XVXdOeTAxTlRWaE5ESTJZelZtTTJFQUFBQURsMnAxYldJQUFBQXBhblZ0WkdNeVlYTUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lTNWhjM05sY25ScGIyNXpBQUFBQUx4cWRXMWlBQUFBUkdwMWJXUmpZbTl5QUJFQUVJQUFBS29BT0p0eEUyTXljR0V1YVc1bmNtVmthV1Z1ZEM1Mk13QUFBQUFZWXpKemFPVHdhU1RXZXg2MDZMS2R1T1ZYNDA0QUFBQndZMkp2Y3FOcFpHTTZabTl5YldGMGJXbHRZV2RsTDNOMlp5dDRiV3hxYVc1emRHRnVZMlZKUkhnc2VHMXdPbWxwWkRwa05tRTRORFk0WmkxaFlqTXhMVFJpTkdVdE9UVTFPUzA1WWpJeVpXRTNNVGd5TUdKc2NtVnNZWFJwYjI1emFHbHdhSEJoY21WdWRFOW1BQUFCNG1wMWJXSUFBQUJCYW5WdFpHTmliM0lBRVFBUWdBQUFxZ0E0bTNFVFl6SndZUzVoWTNScGIyNXpMbll5QUFBQUFCaGpNbk5vZE1Kck56YlF6MnZpVUZyM0RYQ1FXQUFBQVpsalltOXlvbWRoWTNScGIyNXpncUptWVdOMGFXOXVhMk15Y0dFdWIzQmxibVZrYW5CaGNtRnRaWFJsY25PaGEybHVaM0psWkdsbGJuUnpnYUpqZFhKc2VDMXpaV3htSTJwMWJXSm1QV015Y0dFdVlYTnpaWEowYVc5dWN5OWpNbkJoTG1sdVozSmxaR2xsYm5RdWRqTmthR0Z6YUZnZ00zV3R5NkxtZ3phMW5kSmd5ZkFvMFpmM2twWUs2N09QaVY5Y0tNb2VrYWVrWm1GamRHbHZibmdkWTI5dExtRnVkR2h5YjNCcFl5NWpiR0YxWkdVdWNISnZkbWxrWldScWNHRnlZVzFsZEdWeWM2RjRIMk52YlM1aGJuUm9jbTl3YVdNdWIzSnBaMmx1TFdOdmJtWnBaR1Z1WTJWbmRXNXJibTkzYm10a1pYTmpjbWx3ZEdsdmJuaG1RMnhoZFdSbElIQnliM1pwWkdWa0lIUm9hWE1nWm1sc1pTQmhkQ0IwYUdVZ2NtVnhkV1Z6ZENCdlppQmhJSFZ6WlhJZ1lXNWtJRzFoZVNCb1lYWmxJR055WldGMFpXUWdiM0lnYlc5a2FXWnBaV1FnZEdobElHWnBiR1VnWTI5dWRHVnVkSE11YlhOdlpuUjNZWEpsUVdkbGJuU2haRzVoYldWbVEyeGhkV1JsY21Gc2JFRmpkR2x2Ym5OSmJtTnNkV1JsWlBVQUFBRElhblZ0WWdBQUFFQnFkVzFrWTJKdmNnQVJBQkNBQUFDcUFEaWJjUk5qTW5CaExtaGhjMmd1WkdGMFlRQUFBQUFZWXpKemFMbGh5cEJwNTdvLzlianBYS3VpS3FFQUFBQ0FZMkp2Y3FWallXeG5abk5vWVRJMU5tTndZV1JNQUFBQUFBQUFBQUFBQUFBQVpHaGhjMmhZSUpsdWpBNWoyTnQ3VXF4cUdsQnRSQml5b291Qys0ZHFyQlZmbENFaDZVZ1haRzVoYldWdWFuVnRZbVlnYldGdWFXWmxjM1JxWlhoamJIVnphVzl1YzRHaVpYTjBZWEowR1JuOFpteGxibWQwYUJrZUJBQUFBajVxZFcxaUFBQUFKMnAxYldSak1tTnNBQkVBRUlBQUFLb0FPSnR4QTJNeWNHRXVZMnhoYVcwdWRqSUFBQUFDRDJOaWIzS2xZMkZzWjJaemFHRXlOVFpwYzJsbmJtRjBkWEpsZUUxelpXeG1JMnAxYldKbVBTOWpNbkJoTDNWeWJqcGpNbkJoT21abVlUWmhOR00zTFRRd05HSXROR1JpTkMwNVpUQTNMVFUxTldFME1qWmpOV1l6WVM5ak1uQmhMbk5wWjI1aGRIVnlaV3BwYm5OMFlXNWpaVWxFZUN4NGJYQTZhV2xrT21Wa1pHVTRNall4TFdRM056Z3ROR1UwTXkwNVlUSmhMVFV3T0RneE1HSXhaRGszTlhKamNtVmhkR1ZrWDJGemMyVnlkR2x2Ym5PRG9tTjFjbXg0TFhObGJHWWphblZ0WW1ZOVl6SndZUzVoYzNObGNuUnBiMjV6TDJNeWNHRXVhVzVuY21Wa2FXVnVkQzUyTTJSb1lYTm9XQ0F6ZGEzTG91YUROcldkMG1ESjhDalJsL2VTbGdycnM0K0pYMXdveWg2UnA2SmpkWEpzZUNwelpXeG1JMnAxYldKbVBXTXljR0V1WVhOelpYSjBhVzl1Y3k5ak1uQmhMbUZqZEdsdmJuTXVkakprYUdGemFGZ2dQdHhFL3F6WjdQcFFvQkk0QjJydzVMaE5uUDJUWmx5Z3ZSTHJncEUyWERHaVkzVnliSGdwYzJWc1ppTnFkVzFpWmoxak1uQmhMbUZ6YzJWeWRHbHZibk12WXpKd1lTNW9ZWE5vTG1SaGRHRmthR0Z6YUZnZ3E3UVRJL1p2dkVEeVRjd3pUMUp1YVNFalZndi9NM2NqZkd5Uk0wa3lyR3AwWTJ4aGFXMWZaMlZ1WlhKaGRHOXlYMmx1Wm0ralpHNWhiV1Z2UVc1MGFISnZjR2xqSUVacGJHVnpaM1psY25OcGIyNWxNUzR3TGpCcmMzQmxZMVpsY25OcGIyNWxNaTQwTGpBQUFCQTRhblZ0WWdBQUFDaHFkVzFrWXpKamN3QVJBQkNBQUFDcUFEaWJjUU5qTW5CaExuTnBaMjVoZEhWeVpRQUFBQkFJWTJKdmN0S0VXUUlTb2dFbUdDRlpBZ293Z2dJR01JSUJqYUFEQWdFQ0FoUkE1YUFLN3NJNTBMNjRnL29HUWdVOVoxVVRBREFLQmdncWhrak9QUVFEQXpCSk1SY3dGUVlEVlFRS0V3NUJiblJvY205d2FXTXNJRkJDUXpFdU1Dd0dBMVVFQXhNbFFXNTBhSEp2Y0dsaklFTnZiblJsYm5RZ1EzSmxaR1Z1ZEdsaGJITWdVbTl2ZENCRFFUQWVGdzB5TmpBNE1EY3hPRFF6TlRaYUZ3MHlPREE0TURZeE9UUXpOVFphTUVReEZ6QVZCZ05WQkFvVERrRnVkR2h5YjNCcFl5d2dVRUpETVNrd0p3WURWUVFERXlCQmJuUm9jbTl3YVdNZ1EyeGhkV1JsSUVOdmJuUmxiblFnVTJsbmJtbHVaekJaTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEEwSUFCSmg2Q212TFVCZ0ZGTlUwdlVLbE9WdEU2ZGpkMTdMNVN1d1gwTGVtRmlzQk0zZGtkLzNjeWp4RkEzUW81UzQ2ZlgwL2loWTBWWjdtZmI5S0Y3MDN0NU9qV0RCV01BNEdBMVVkRHdFQi93UUVBd0lIZ0RBVkJnTlZIU1VFRGpBTUJnb3JCZ0VFQVlQb1hnSUJNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVV6bEhpQklGT1pGc2orT1BFejVvK25NSFhYTUl3Q2dZSUtvWkl6ajBFQXdNRFp3QXdaQUl3TVhNZEZKNEJldExMVlk3T1J1RTlub3FiYkFaT1puL2FBclh5VHdGQVpmS3JQenhGMnZQb0pOZjErVUNkZzFYR0FqQndYMXpkOVdHcVlrcW1MNVNGcXcxUXlTanIxekpmcEpNOSsxcmREd1NQTE1PUE9qS3VpWGpvVS9wVVVlRzlSd21oWTNCaFpGa05uZ0FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQVBaWVFDL3dPbEp4bThEZHNBK0VMd0ViZnNOSHNIaXRadGdCWlVZNzY2SVZzcHBFeEtDSDNxSVJkb3NDelROV1gzL000Um9obktadXZPcjRSRlB1NkpVNitIdz08L2MycGE6bWFuaWZlc3Q+PC9tZXRhZGF0YT48L3N2Zz4=',red:'PD94bWwgdmVyc2lvbj0iMS4wIj8+PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTA1Ni45ODcgMTY5LjcxMSIgeG1sbnM6YzJwYT0iaHR0cDovL2MycGEub3JnL21hbmlmZXN0Ij4KICA8ZGVmcz4KICA8L2RlZnM+CiAgPHRpdGxlPkdhbHZ1cmUgLSBXb3JkTWFyayBEZWVwIFJlZDwvdGl0bGU+CiAgPGcgaWQ9IkxheWVyXzEiIGRhdGEtbmFtZT0iTGF5ZXIgMSI+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgPC9nPgogICAgPC9nPgogICAgPGc+CiAgICAgIDxnPgogICAgICAgIDxnPgogICAgICAgICAgPGc+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICA8L2c+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgICA8Zz4KICAgICAgICAgIDxnPgogICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik0xNjMuNzYyIDE2Ny4wMiBMMjIzLjY5IDQuNDYzIEwyNzYuMDYgNC40NjMgTDMzNS45ODggMTY3LjAyIEwyOTcuNTk4IDE2Ny4wMiBMMjg0LjM4MyAxMzAuNTU3IEwyMTMuOTAyIDEzMC41NTcgTDIwMC40NDIgMTY3LjAyIFogTTI0Ny42NTggMzUuMzYyIEwyMzUuMDE5IDcyLjc4MyBMMjI1LjM3OSA5OS4xNjkgTDI3Mi45MDQgOTkuMTY5IEwyNjMuMjY0IDcyLjc4NyBMMjUxLjEyIDM1LjM2MiBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMzQ5LjY4OCAxNjcuMDIgTDM0OS42ODggNC40NjMgTDM4NC45OTIgNC40NjMgTDM4NC45OTIgMTM1LjM4NyBMNDY5LjY2NSAxMzUuMzg3IEw0NjkuNjY1IDE2Ny4wMiBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNTAxLjkzOCAxNjcuMDIgTDQ0Mi45ODEgNC40NjMgTDQ4Mi44MzUgNC40NjMgTDUyNC42ODIgMTI3LjMxMSBMNTI4LjEzNiAxMjcuMzExIEw1NjkuMjQ5IDQuNDYzIEw2MDguODU2IDQuNDYzIEw1NDkuODk4IDE2Ny4wMiBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNjE5LjE5NiAxMDMuODUxIEw2MTkuMTk2IDQuNDYzIEw2NTQuMjU1IDQuNDYzIEw2NTQuMjU1IDk3LjcwNCBDNjU0LjI1NSAxMzEuNDQzIDY2Mi4zOTUgMTQyLjEyNCA2ODguMDAyIDE0Mi4xMjQgTDY5Mi45ODIgMTQyLjEyNCBDNzE5Ljk3OSAxNDIuMTI0IDcyNi4zODMgMTI5LjYzIDcyNi4zODMgOTcuNzA0IEw3MjYuMzgzIDQuNDYzIEw3NjEuNjg3IDQuNDYzIEw3NjEuNjg3IDEwMy44NTEgQzc2MS42ODcgMTQ4LjE3MSA3NDAuNTIxIDE2OS40NjggNjkyLjk4MiAxNjkuNDY4IEM2OTIuOTgyIDE2OS40NjggNjkxLjAwNSAxNjkuNDY4IDY5MC40NDEgMTY5LjQ2OCBDNjkwLjAxNSAxNjkuNDY4IDY4OC4wMDIgMTY5LjQ2OCA2ODguMDAyIDE2OS40NjggQzY0MC43MTMgMTY5LjQ2OCA2MTkuMTk2IDE0NC44OTcgNjE5LjE5NiAxMDMuODUxIFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik03ODEuNjM4IDE2OC4wMDcgTDc4MS42MzggNS40NDkgTDg1Ni4zMSA1LjQ0OSBDODkzLjA0MSA1LjQ0OSA5MTYuMDIxIDIwLjI3MyA5MTYuMDIxIDUwLjIzIEw5MTYuMDIxIDU5LjExNSBDOTE2LjAyMSA5MC4wNjkgOTAxLjgxMSA5Ni43MzkgODc1LjgyNyA5OC45OTkgTDg3NS4xODYgOTkuMDU0IEw4NzUuMTg2IDEwMi42NjIgTDg3NS40MzcgMTAyLjY2MiBDODk1LjgzMyAxMDkuMTU2IDkwNy4zMzQgMTE0LjY1MyA5MTIuNjg1IDE0Mi4xMjQgQzkxNC4zNDIgMTUwLjYzIDkxNS4xMjcgMTY4LjAwNyA5MTUuMTI3IDE2OC4wMDcgTDg4MS4xNCAxNjguMDA3IEM4ODEuMTQgMTY4LjAwNyA4ODAuNTYyIDE0NS40ODQgODc1LjgyNyAxMzUuMzM2IEM4NjguMDM0IDExOC42MzggODU3Ljg5NyAxMDkuNzY0IDgzMi4zMjcgMTA5Ljc2NCBMODE2Ljk0MiAxMDkuNzY0IEw4MTYuOTQyIDE2OC4wMDcgWiBNODE2Ljk0MiAzNy4wODIgTDgxNi45NDIgODAuODIyIEw4NTguMDIzIDgwLjgyMiBDODc1Ljg3NSA4MC44MjIgODgxLjQ4NCA3NC4zNTcgODgxLjQ4NCA2My4yMjggTDg4MS40ODQgNTQuMTQyIEM4ODEuNDg0IDQyLjIxNSA4NzYuOTggMzcuMDgyIDg1OC4wMjMgMzcuMDgyIFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik05MzMuMzM5IDE2Ny4wMiBMOTMzLjMzOSA0LjQ2MyBMMTA1Ni45ODcgNC40NjMgTDEwNTYuOTg3IDM2LjA5NiBMOTY4LjY0MyAzNi4wOTYgTDk2OC42NDMgNjkuNTU4IEwxMDUzLjMxNiA2OS41NTggTDEwNTMuMzE2IDEwMC45NDYgTDk2OC42NDMgMTAwLjk0NiBMOTY4LjY0MyAxMzUuMzg3IEwxMDU2Ljk4NyAxMzUuMzg3IEwxMDU2Ljk4NyAxNjcuMDIgWiIgZmlsbD0iI2ExMDcwMCI+PC9wYXRoPgogICAgICAgICAgICAgIDwvZz4KICAgICAgICAgICAgPC9nPgogICAgICAgICAgICA8cGF0aCBkPSJNMTU2LjE4NiA1NS43MzQgTDEyMS4wMDcgNjAuMTk3IEMxMTkuNjcgNTEuODIzIDExNy42OTIgNDQuNTc4IDExMy4xNDcgMzkuMTIzIEMxMDEuMjMzIDI0LjgyNSA2NS4xNyAyNS42MzcgNTAuNTIyIDM1LjA1NCBDNDEuNzY5IDQwLjY4MiAzOC4yMTMgNDkuNjUyIDM2Ljg0NSA2MS4yNzkgQzM1LjE4NiA3NS4zODYgMzQuOTM2IDEwNC4zMiAzNy45MDkgMTE3Ljk3NiBDMzkuNzcyIDEyNi41MzEgNDMuNjUxIDEzMy4zMTQgNTIuMTM1IDEzNy40NTggQzY2LjAwOSAxNDQuMjMzIDk1LjUyNCAxNDMuNjQxIDEwOC41NSAxMzQuOTUzIEMxMTguMDkxIDEyOC41ODkgMTIxLjAwNyAxMTguMzk4IDEyMS4wMDcgMTA2LjUwOCBMNzIuMTc0IDEwNi41MDggTDcyLjE3NCA3Ny4yNzYgTDE1Ni42NjggNzcuMjc2IEwxNTYuNjY4IDEwNy4wMzQgTDE1Mi4zMTIgMTY3LjAwMiBMMTI4LjMzMyAxNjcuMDAyIEwxMjUuNTY0IDE0OC45MjMgTDEyNC4wMTMgMTQ4LjkyMyBDMTE4LjM5MyAxNTUuOTc1IDExMi4zOSAxNjEuMTY3IDEwNS42MzkgMTY0LjU2NyBDOTEuNjQ2IDE3MS42MTUgNjUuMTIgMTcwLjQ5NiA1MC4xIDE2Ni43MTEgQzIxLjc5NiAxNTkuNTc2IDYuOTI0IDEzOS4wMzQgMi4wMzkgMTEwLjU2OSBDLTAuNzU5IDk0LjI2MSAtMC44ODcgNzEuNDY3IDIuOTcyIDU1LjM3MyBDOS44NzggMjYuNTY2IDI5LjUyOSA2LjE4NiA2MC4zOTYgMS4zNzMgQzc2LjkwNSAtMS4yMDIgMTAyLjA2MiAtMC4yOTIgMTE3Ljg2IDUuMjY2IEMxMzkuODQxIDEyLjk5OSAxNTMuNDc4IDI5Ljc1OSAxNTYuMTg2IDU1LjczNCBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICAgIDxnPgogICAgICAgIDxwYXRoIGQ9Ik0xNjUuMTcyIDE2Ni4wMzggTDIyNC4zNzUgNS40NDUgTDI3NS4zNzUgNS40NDUgTDMzNC41NzkgMTY2LjAzOCBMMjk4LjI4NyAxNjYuMDM4IEwyODUuMDcyIDEyOS41NzUgTDIxMy4yMTcgMTI5LjU3NSBMMTk5Ljc1OCAxNjYuMDM4IFogTTI0Ni45NTMgMzQuMzc5IEwyMzQuMDkyIDcyLjQ1OCBMMjIzLjk3MyAxMDAuMTUxIEwyNzQuMzA5IDEwMC4xNTEgTDI2NC4xOTMgNzIuNDY3IEwyNTEuODM0IDM0LjM3OSBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgPHBhdGggZD0iTTM1MC42NzEgMTY2LjAzOCBMMzUwLjY3MSA1LjQ0NSBMMzg0LjAxIDUuNDQ1IEwzODQuMDEgMTM2LjM3IEw0NjguNjgzIDEzNi4zNyBMNDY4LjY4MyAxNjYuMDM4IFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNOTM0LjMyMiAxNjYuMDM4IEw5MzQuMzIyIDUuNDQ1IEwxMDU2LjAwNCA1LjQ0NSBMMTA1Ni4wMDQgMzUuMTEzIEw5NjcuNjYxIDM1LjExMyBMOTY3LjY2MSA3MC41NCBMMTA1Mi4zMzMgNzAuNTQgTDEwNTIuMzMzIDk5Ljk2NCBMOTY3LjY2MSA5OS45NjQgTDk2Ny42NjEgMTM2LjM3IEwxMDU2LjAwNCAxMzYuMzcgTDEwNTYuMDA0IDE2Ni4wMzggWiIgZmlsbD0iI2ExMDcwMCI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MC41NDcgMi4zNDQgQzc2Ljg5NiAtMC4yMDYgMTAxLjg4OSAwLjY4OSAxMTcuNTM0IDYuMTkzIEMxMzguODg3IDEzLjcwNSAxNTIuMjA0IDI5LjgyOSAxNTUuMTA0IDU0Ljg4MSBMMTIxLjgyNCA1OS4xMDMgQzEyMC40NTcgNTAuOTM5IDExOC40MDMgNDMuODk2IDExMy45MDIgMzguNDk0IEMxMDEuNTk1IDIzLjcyNCA2NC45NjEgMjQuNjAzIDQ5Ljk5IDM0LjIyOCBDNDAuOTcgNDAuMDI3IDM3LjI3MSA0OS4yNDUgMzUuODY5IDYxLjE2NSBDMzQuMTk3IDc1LjM3OSAzMy45NTMgMTA0LjQyMyAzNi45NDkgMTE4LjE4NSBDMzguODc2IDEyNy4wMzQgNDIuOTUgMTM0LjA2NSA1MS43MDQgMTM4LjM0MSBDNjUuODcgMTQ1LjI1OSA5NS43NTMgMTQ0LjY2OCAxMDkuMDk1IDEzNS43NyBDMTE4LjkzIDEyOS4yMSAxMjEuOTg5IDExOC43MzEgMTIxLjk4OSAxMDYuNTA4IEwxMjEuOTg5IDEwNS41MjUgTDczLjE1NyAxMDUuNTI1IEw3My4xNTcgNzguMjU4IEwxNTUuNjg2IDc4LjI1OCBMMTU1LjY4NiAxMDYuOTk4IEwxNTEuMzk4IDE2Ni4wMiBMMTI5LjE3NiAxNjYuMDIgTDEyNi40MDggMTQ3Ljk0MSBMMTIzLjUzOSAxNDcuOTQxIEwxMjMuMjQ0IDE0OC4zMTEgQzExNy43MTMgMTU1LjI1MiAxMTEuODIxIDE2MC4zNTQgMTA1LjE5NyAxNjMuNjkgQzkxLjQ2MyAxNzAuNjA3IDY1LjE2NyAxNjkuNDk1IDUwLjM0MSAxNjUuNzU4IEMyMi40MTQgMTU4LjcxOSA3LjgyNiAxMzguNDg1IDMuMDA4IDExMC40MDMgQzAuMjMyIDk0LjIyNiAwLjEgNzEuNTY3IDMuOTI3IDU1LjYwMiBDMTAuNzQxIDI3LjE4MyAzMC4wNzQgNy4wOTUgNjAuNTQ3IDIuMzQ0IFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNTAyLjYxNCAxNjYuMDM4IEw0NDQuMzY5IDUuNDQ1IEw0ODIuMTE4IDUuNDQ1IEw1MjMuOTY1IDEyOC4yOTQgTDUyOC44MyAxMjguMjk0IEw1NjkuOTQzIDUuNDQ1IEw2MDcuNDQxIDUuNDQ1IEw1NDkuMTk2IDE2Ni4wMzggWiIgZmlsbD0iI2ExMDcwMCI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MjAuMTY1IDEwMy44NTEgTDYyMC4xNjUgNS40NDUgTDY1My4yNTkgNS40NDUgTDY1My4yNTkgOTcuNzA0IEM2NTMuMjU5IDExNC44MTQgNjU1LjM0NCAxMjYuMDc1IDY2MC43MyAxMzMuMTYxIEM2NjYuMTcyIDE0MC4zMTkgNjc0Ljg3NyAxNDMuMTA2IDY4Ny45ODkgMTQzLjEwNiBMNjkyLjk2OSAxNDMuMTA2IEM3MDYuNzg3IDE0My4xMDYgNzE1LjQyMSAxMzkuODUxIDcyMC41OTggMTMyLjQ0OSBDNzI1LjcxIDEyNS4xNCA3MjcuMzUyIDExMy44OTYgNzI3LjM1MiA5Ny43MDQgTDcyNy4zNTIgNS40NDUgTDc2MC42OTEgNS40NDUgTDc2MC42OTEgMTAzLjg1MSBDNzYwLjY5MSAxMjUuNzM1IDc1NS40OTkgMTQxLjkwMiA3NDQuNDY1IDE1Mi41NzMgQzczMy40MjQgMTYzLjI1MSA3MTYuNDczIDE2OC40ODUgNjkyLjk2OSAxNjguNDg1IEw2ODcuOTg5IDE2OC40ODUgQzY0MS4yNDIgMTY4LjQ4NSA2MjAuMTY1IDE0NC4zNTQgNjIwLjE2NSAxMDMuODUxIFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNzgyLjYwNyAxNjcuMDI0IEw3ODIuNjA3IDYuNDMxIEw4NTYuMjk2IDYuNDMxIEM4NzQuNDU2IDYuNDMxIDg4OS4xODIgMTAuMDcyIDg5OS4zNTIgMTcuNDAyIEM5MDkuNDMyIDI0LjY2OCA5MTUuMDI1IDM1LjU2NyA5MTUuMDI1IDUwLjIzIEw5MTUuMDI1IDU5LjExNSBDOTE1LjAyNSA3NC4yOTggOTExLjU4MyA4My40NTEgOTA1LjAxNiA4OS4wNzEgQzg5OC4zOTcgOTQuNzM0IDg4OC40OTUgOTYuOTEgODc1LjcyOCA5OC4wMiBMODc0LjE4OSA5OC4xNTMgTDg3NC4xODkgMTAzLjY0NSBMODc1LjI3MSAxMDMuNjQ1IEM4OTUuMzkzIDExMC4wNiA5MDYuNDY2IDExNS40MDUgOTExLjcwNyAxNDIuMzEyIEM5MTMuMTE0IDE0OS41MzMgOTEzLjg4NiAxNjMuMTg2IDkxNC4wODIgMTY3LjAyNCBMODgyLjA3NiAxNjcuMDI0IEM4ODEuOTA1IDE2Mi42MDQgODgwLjk0NyAxNDQuMDE1IDg3Ni43MDMgMTM0LjkyMSBDODY4Ljc1IDExNy44NzcgODU4LjI2NSAxMDguNzgxIDgzMi4zMTQgMTA4Ljc4MSBMODE1Ljk0NiAxMDguNzgxIEw4MTUuOTQ2IDE2Ny4wMjQgWiBNODE1Ljk0NiAzNi4wOTkgTDgxNS45NDYgODEuODA1IEw4NTguMDA5IDgxLjgwNSBDODY3LjE3OCA4MS44MDUgODczLjIzNyA4MC4xMiA4NzcuMDYxIDc2Ljk1NiBDODgwLjkzIDczLjc1NCA4ODIuNDUzIDY5LjA5MiA4ODIuNDUzIDYzLjIyOCBMODgyLjQ1MyA1NC4xNDIgQzg4Mi40NTMgNDcuODc4IDg4MS4yMTggNDMuMzUyIDg3Ny40NTkgNDAuMzcgQzg3My43NjYgMzcuNDM4IDg2Ny43MzMgMzYuMDk5IDg1OC4wMDkgMzYuMDk5IFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgPC9nPgogICAgPC9nPgogIDwvZz4KPG1ldGFkYXRhPjxjMnBhOm1hbmlmZXN0PkFBQVdnbXAxYldJQUFBQWVhblZ0WkdNeWNHRUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lRQUFBQlpjYW5WdFlnQUFBRWRxZFcxa1l6SnRZUUFSQUJDQUFBQ3FBRGliY1FOMWNtNDZZekp3WVRvNE1tWm1ZVGhqWmkxak1USTRMVFExWkRJdFlUTTBaaTFsWlRJMllqaGhZV05pWXpRQUFBQURsMnAxYldJQUFBQXBhblZ0WkdNeVlYTUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lTNWhjM05sY25ScGIyNXpBQUFBQUx4cWRXMWlBQUFBUkdwMWJXUmpZbTl5QUJFQUVJQUFBS29BT0p0eEUyTXljR0V1YVc1bmNtVmthV1Z1ZEM1Mk13QUFBQUFZWXpKemFBWForZVAxWGNES2kwZ0xER3l3aWRrQUFBQndZMkp2Y3FOcFpHTTZabTl5YldGMGJXbHRZV2RsTDNOMlp5dDRiV3hxYVc1emRHRnVZMlZKUkhnc2VHMXdPbWxwWkRvMk16ZzFOR001TXkwMk9EVXpMVFJtTXpJdFlUaGlPQzB5WXpWaU1tVTJOREF3T0dac2NtVnNZWFJwYjI1emFHbHdhSEJoY21WdWRFOW1BQUFCNG1wMWJXSUFBQUJCYW5WdFpHTmliM0lBRVFBUWdBQUFxZ0E0bTNFVFl6SndZUzVoWTNScGIyNXpMbll5QUFBQUFCaGpNbk5vaDl6ck85YmpDeXJ1cVhJWTVRbmxiQUFBQVpsalltOXlvbWRoWTNScGIyNXpncUptWVdOMGFXOXVhMk15Y0dFdWIzQmxibVZrYW5CaGNtRnRaWFJsY25PaGEybHVaM0psWkdsbGJuUnpnYUpqZFhKc2VDMXpaV3htSTJwMWJXSm1QV015Y0dFdVlYTnpaWEowYVc5dWN5OWpNbkJoTG1sdVozSmxaR2xsYm5RdWRqTmthR0Z6YUZnZy95dWlrQXl2SldxWllJYjhYT3haQUNqZ3RTTHovMjdjNVpZcFBMN3laTDJrWm1GamRHbHZibmdkWTI5dExtRnVkR2h5YjNCcFl5NWpiR0YxWkdVdWNISnZkbWxrWldScWNHRnlZVzFsZEdWeWM2RjRIMk52YlM1aGJuUm9jbTl3YVdNdWIzSnBaMmx1TFdOdmJtWnBaR1Z1WTJWbmRXNXJibTkzYm10a1pYTmpjbWx3ZEdsdmJuaG1RMnhoZFdSbElIQnliM1pwWkdWa0lIUm9hWE1nWm1sc1pTQmhkQ0IwYUdVZ2NtVnhkV1Z6ZENCdlppQmhJSFZ6WlhJZ1lXNWtJRzFoZVNCb1lYWmxJR055WldGMFpXUWdiM0lnYlc5a2FXWnBaV1FnZEdobElHWnBiR1VnWTI5dWRHVnVkSE11YlhOdlpuUjNZWEpsUVdkbGJuU2haRzVoYldWbVEyeGhkV1JsY21Gc2JFRmpkR2x2Ym5OSmJtTnNkV1JsWlBVQUFBRElhblZ0WWdBQUFFQnFkVzFrWTJKdmNnQVJBQkNBQUFDcUFEaWJjUk5qTW5CaExtaGhjMmd1WkdGMFlRQUFBQUFZWXpKemFMR0w2djJldVp4ZWtPdDQwb1dueGlNQUFBQ0FZMkp2Y3FWallXeG5abk5vWVRJMU5tTndZV1JNQUFBQUFBQUFBQUFBQUFBQVpHaGhjMmhZSUdNQUpDWEpIVldJbnJnMGdTNlV0LzZFK1hFNXEySzZZeEZkVndWaUxNOFRaRzVoYldWdWFuVnRZbVlnYldGdWFXWmxjM1JxWlhoamJIVnphVzl1YzRHaVpYTjBZWEowR1JuelpteGxibWQwYUJrZUJBQUFBajVxZFcxaUFBQUFKMnAxYldSak1tTnNBQkVBRUlBQUFLb0FPSnR4QTJNeWNHRXVZMnhoYVcwdWRqSUFBQUFDRDJOaWIzS2xZMkZzWjJaemFHRXlOVFpwYzJsbmJtRjBkWEpsZUUxelpXeG1JMnAxYldKbVBTOWpNbkJoTDNWeWJqcGpNbkJoT2pneVptWmhPR05tTFdNeE1qZ3RORFZrTWkxaE16Um1MV1ZsTWpaaU9HRmhZMkpqTkM5ak1uQmhMbk5wWjI1aGRIVnlaV3BwYm5OMFlXNWpaVWxFZUN4NGJYQTZhV2xrT21VM01EVTROemMwTFRBd05ETXROREZtWmkwNE9HVTJMVGsyTURoak1tRmtZV00wTUhKamNtVmhkR1ZrWDJGemMyVnlkR2x2Ym5PRG9tTjFjbXg0TFhObGJHWWphblZ0WW1ZOVl6SndZUzVoYzNObGNuUnBiMjV6TDJNeWNHRXVhVzVuY21Wa2FXVnVkQzUyTTJSb1lYTm9XQ0QvSzZLUURLOGxhcGxnaHZ4YzdGa0FLT0MxSXZQL2J0emxsaWs4dnZKa3ZhSmpkWEpzZUNwelpXeG1JMnAxYldKbVBXTXljR0V1WVhOelpYSjBhVzl1Y3k5ak1uQmhMbUZqZEdsdmJuTXVkakprYUdGemFGZ2c2RFBYWWYrZlRsbVZOVzQ0VGJtUjh4dWprWjJHK3hxZXhEZVlTTjhLb1Z5aVkzVnliSGdwYzJWc1ppTnFkVzFpWmoxak1uQmhMbUZ6YzJWeWRHbHZibk12WXpKd1lTNW9ZWE5vTG1SaGRHRmthR0Z6YUZnZ0lwVTJXNGtHVWF5eTBMQklUWnpDOFIrY1JmRSs2V1BycE0xcVcrQ3JFZHQwWTJ4aGFXMWZaMlZ1WlhKaGRHOXlYMmx1Wm0ralpHNWhiV1Z2UVc1MGFISnZjR2xqSUVacGJHVnpaM1psY25OcGIyNWxNUzR3TGpCcmMzQmxZMVpsY25OcGIyNWxNaTQwTGpBQUFCQTRhblZ0WWdBQUFDaHFkVzFrWXpKamN3QVJBQkNBQUFDcUFEaWJjUU5qTW5CaExuTnBaMjVoZEhWeVpRQUFBQkFJWTJKdmN0S0VXUUlTb2dFbUdDRlpBZ293Z2dJR01JSUJqYUFEQWdFQ0FoUkE1YUFLN3NJNTBMNjRnL29HUWdVOVoxVVRBREFLQmdncWhrak9QUVFEQXpCSk1SY3dGUVlEVlFRS0V3NUJiblJvY205d2FXTXNJRkJDUXpFdU1Dd0dBMVVFQXhNbFFXNTBhSEp2Y0dsaklFTnZiblJsYm5RZ1EzSmxaR1Z1ZEdsaGJITWdVbTl2ZENCRFFUQWVGdzB5TmpBNE1EY3hPRFF6TlRaYUZ3MHlPREE0TURZeE9UUXpOVFphTUVReEZ6QVZCZ05WQkFvVERrRnVkR2h5YjNCcFl5d2dVRUpETVNrd0p3WURWUVFERXlCQmJuUm9jbTl3YVdNZ1EyeGhkV1JsSUVOdmJuUmxiblFnVTJsbmJtbHVaekJaTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEEwSUFCSmg2Q212TFVCZ0ZGTlUwdlVLbE9WdEU2ZGpkMTdMNVN1d1gwTGVtRmlzQk0zZGtkLzNjeWp4RkEzUW81UzQ2ZlgwL2loWTBWWjdtZmI5S0Y3MDN0NU9qV0RCV01BNEdBMVVkRHdFQi93UUVBd0lIZ0RBVkJnTlZIU1VFRGpBTUJnb3JCZ0VFQVlQb1hnSUJNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVV6bEhpQklGT1pGc2orT1BFejVvK25NSFhYTUl3Q2dZSUtvWkl6ajBFQXdNRFp3QXdaQUl3TVhNZEZKNEJldExMVlk3T1J1RTlub3FiYkFaT1puL2FBclh5VHdGQVpmS3JQenhGMnZQb0pOZjErVUNkZzFYR0FqQndYMXpkOVdHcVlrcW1MNVNGcXcxUXlTanIxekpmcEpNOSsxcmREd1NQTE1PUE9qS3VpWGpvVS9wVVVlRzlSd21oWTNCaFpGa05uZ0FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQVBaWVFDSkNtanlDZisyU1R2RUNuNVRLRFN2VXNhU3dGK3pTdGdyODlpQlc4VHEvNUszOTd3NlJrSWdFdkJTRnVzcXlFcVhZZk9yZTNPeWlpTVJRZExsREdjYz08L2MycGE6bWFuaWZlc3Q+PC9tZXRhZGF0YT48L3N2Zz4='};
const cl=(q,a=0,b=1)=>Math.max(a,Math.min(b,q)), eo=q=>1-Math.pow(1-cl(q),3), eio=q=>{q=cl(q);return q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2};
let DISP=null,TINT={},ANA=null,AVER=0,LABS=null,SPR=null,PEND=null,BUILT={key:'',P:null},LAYBY={};

/* ---------- 1. read the logo: crop, find the ink, measure it ---------- */
function prepare(media,S){
  const M=media.at(0),sw=M.width||media.w,sh=M.height||media.h;
  const c0=document.createElement('canvas');c0.width=sw;c0.height=sh;const x0=c0.getContext('2d',{willReadFrequently:true});x0.drawImage(M,0,0);
  const id=x0.getImageData(0,0,sw,sh),d=id.data,N=sw*sh;let hasA=false;
  for(let i=3;i<d.length;i+=16)if(d[i]<250){hasA=true;break}
  const al=new Uint8ClampedArray(N);
  if(hasA){for(let i=0;i<N;i++)al[i]=S.inv?255-d[i*4+3]:d[i*4+3]}
  else{ // opaque picture: the background is the colour of the corners
    const pts=[[2,2],[sw-3,2],[2,sh-3],[sw-3,sh-3]],cs=pts.map(([a,b])=>{const k=(b*sw+a)*4;return[d[k],d[k+1],d[k+2]]});
    let best=cs[0],bc=-1;cs.forEach(c=>{const n=cs.filter(o=>Math.hypot(o[0]-c[0],o[1]-c[1],o[2]-c[2])<40).length;if(n>bc){bc=n;best=c}});
    const lo=S.thr*.6,hi=S.thr*1.4+.001;
    for(let i=0;i<N;i++){const k=i*4,dd=Math.hypot(d[k]-best[0],d[k+1]-best[1],d[k+2]-best[2])/441.7;let q=cl((dd-lo)/(hi-lo));q=q*q*(3-2*q);al[i]=255*(S.inv?1-q:q)}
    for(let i=0;i<N;i++)d[i*4+3]=al[i]}
  let x1=sw,y1=sh,x2=-1,y2=-1;
  for(let y=0;y<sh;y++)for(let x=0;x<sw;x++)if(al[y*sw+x]>127){if(x<x1)x1=x;if(x>x2)x2=x;if(y<y1)y1=y;if(y>y2)y2=y}
  if(x2<0)throw new Error('No logo found. Try the Detection slider, Invert, or a picture with a transparent or plain background.');
  const cw=x2-x1+1,ch=y2-y1+1,D=document.createElement('canvas');D.width=cw;D.height=ch;
  if(hasA&&!S.inv){D.getContext('2d').drawImage(M,x1,y1,cw,ch,0,0,cw,ch)}
  else{c0.getContext('2d').putImageData(id,0,0);D.getContext('2d').drawImage(c0,x1,y1,cw,ch,0,0,cw,ch)}
  if(hasA&&S.inv){const dx=D.getContext('2d'),q=dx.getImageData(0,0,cw,ch);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)q.data[(y*cw+x)*4+3]=al[(y+y1)*sw+x+x1];dx.putImageData(q,0,0)}
  D._x=x1;D._y=y1;D._sw=sw;D._sh=sh;return D}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function labelCC(m,w,h,fg,c8){const lab=new Int32Array(w*h),st=[],areas=[0],bb=[null];let n=0;
  for(let s=0;s<w*h;s++){if(m[s]!==fg||lab[s])continue;n++;lab[s]=n;st.push(s);let a=0,x0=w,y0=h,x1=0,y1=0;
    while(st.length){const p=st.pop(),px=p%w,py=(p/w)|0;a++;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;if(!c8&&dx&&dy)continue;const qx=px+dx,qy=py+dy;if(qx<0||qy<0||qx>=w||qy>=h)continue;const q=qy*w+qx;if(m[q]===fg&&!lab[q]){lab[q]=n;st.push(q)}}}
    areas.push(a);bb.push({x0,y0,x1,y1})}
  return{lab,n,areas,bb}}
function dist(f,w,h){const d=new Float32Array(w*h),I=1e9;for(let i=0;i<w*h;i++)d[i]=f[i]?I:0;
  const g=(x,y)=>(x<0||y<0||x>=w||y>=h)?0:d[y*w+x];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(d[i]===0)continue;d[i]=Math.min(d[i],g(x-1,y)+3,g(x,y-1)+3,g(x-1,y-1)+4,g(x+1,y-1)+4)}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(d[i]===0)continue;d[i]=Math.min(d[i],g(x+1,y)+3,g(x,y+1)+3,g(x+1,y+1)+4,g(x-1,y+1)+4)}
  for(let i=0;i<w*h;i++)d[i]/=3;return d}
function circ3(a,b,c){const d=2*(a.x*(b.y-c.y)+b.x*(c.y-a.y)+c.x*(a.y-b.y));if(Math.abs(d)<1e-6)return null;
  const a2=a.x*a.x+a.y*a.y,b2=b.x*b.x+b.y*b.y,c2=c.x*c.x+c.y*c.y,x=(a2*(b.y-c.y)+b2*(c.y-a.y)+c2*(a.y-b.y))/d,y=(a2*(c.x-b.x)+b2*(a.x-c.x)+c2*(b.x-a.x))/d;return{x,y,r:Math.hypot(a.x-x,a.y-y)}}
function analyse(D){
  const k=Math.min(1,1000/Math.max(D.width,D.height)),w=Math.max(2,Math.round(D.width*k)),h=Math.max(2,Math.round(D.height*k));
  const c=document.createElement('canvas');c.width=w;c.height=h;const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(D,0,0,w,h);
  const px=cx.getImageData(0,0,w,h).data,m=new Uint8Array(w*h);for(let i=0;i<w*h;i++)m[i]=px[i*4+3]>127?1:0;
  const mx=Math.max(w,h),R={w,h,k,disp:D.width/w,comps:[],lines:{h:[],v:[],d:[]},unit:h/6};
  // glyphs and counters
  const cc=labelCC(m,w,h,1,true),minA=Math.max(12,w*h*.00025);
  const keep=[];for(let i=1;i<=cc.n;i++)if(cc.areas[i]>=minA)keep.push(i);
  keep.sort((a,b)=>cc.bb[a].x0-cc.bb[b].x0);const top=keep.slice(0,48);
  const idx=new Map();top.forEach((l,i)=>{idx.set(l,i);const b=cc.bb[l];R.comps.push({x0:b.x0,y0:b.y0,x1:b.x1+1,y1:b.y1+1,cx:(b.x0+b.x1+1)/2,cy:(b.y0+b.y1+1)/2,area:cc.areas[l],insc:null,holes:[],circ:[]})});
  const dI=dist(m,w,h);top.forEach((l,i)=>{const b=cc.bb[l];let bv=0,bx=0,by=0;for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){const j=y*w+x;if(cc.lab[j]===l&&dI[j]>bv){bv=dI[j];bx=x;by=y}}R.comps[i].insc={x:bx+.5,y:by+.5,r:bv}});
  const inv=new Uint8Array(w*h);for(let i=0;i<w*h;i++)inv[i]=m[i]?0:1;const bg=labelCC(inv,w,h,1,false),edge=new Set();
  for(let x=0;x<w;x++){edge.add(bg.lab[x]);edge.add(bg.lab[(h-1)*w+x])}for(let y=0;y<h;y++){edge.add(bg.lab[y*w]);edge.add(bg.lab[y*w+w-1])}
  const holeF=new Uint8Array(w*h);for(let i=0;i<w*h;i++)holeF[i]=(inv[i]&&!edge.has(bg.lab[i])&&bg.areas[bg.lab[i]]>=12)?1:0;
  const dH=dist(holeF,w,h);
  for(let l=1;l<=bg.n;l++){if(edge.has(l)||bg.areas[l]<12)continue;const b=bg.bb[l];let bv=0,bx=0,by=0,par=-1;
    for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){const j=y*w+x;if(bg.lab[j]!==l)continue;if(dH[j]>bv){bv=dH[j];bx=x;by=y}
      if(par<0)for(const[ox,oy]of[[1,0],[-1,0],[0,1],[0,-1]]){const q=(y+oy)*w+x+ox;if(q>=0&&q<w*h&&cc.lab[q]&&idx.has(cc.lab[q])){par=idx.get(cc.lab[q]);break}}}
    if(par>=0&&bv>1.5)R.comps[par].holes.push({x:bx+.5,y:by+.5,r:bv})}
  R.labels={lab:cc.lab,idx,w,h};
  const rs=R.comps.map(c=>c.insc.r).sort((a,b)=>a-b);R.unit=rs.length?Math.max(4,2*rs[Math.floor(rs.length/2)]):h/6;
  // boundary points with their outward normal
  const P=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!m[i])continue;
    if((x>0&&m[i-1])&&(x<w-1&&m[i+1])&&(y>0&&m[i-w])&&(y<h-1&&m[i+w]))continue;
    let nx=0,ny=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const qx=x+dx,qy=y+dy,v=(qx<0||qy<0||qx>=w||qy>=h)?0:m[qy*w+qx];if(!v){nx+=dx;ny+=dy}}
    if(!nx&&!ny)continue;const l=cc.lab[i];P.push({x:x+.5,y:y+.5,a:Math.atan2(ny,nx),c:idx.has(l)?idx.get(l):-1,used:false})}
  // straight edges: group points by normal angle, then by offset
  const minSup=Math.max(10,mx*.03),hist=new Float32Array(180);
  P.forEach(p=>{p.b=((Math.round(p.a*180/Math.PI)%180)+180)%180;hist[p.b]++});
  const sm=new Float32Array(180);for(let b=0;b<180;b++)sm[b]=hist[(b+179)%180]+hist[b]+hist[(b+1)%180];
  const peaks=[];for(let b=0;b<180;b++){if(sm[b]<minSup)continue;let ok=true;for(let o=-3;o<=3;o++){const q=sm[(b+o+180)%180];if(q>sm[b]||(q===sm[b]&&o<0)){ok=false;break}}if(ok)peaks.push(b)}
  const all=[];
  peaks.forEach(b=>{const th=b*Math.PI/180,co=Math.cos(th),si=Math.sin(th),sel=P.filter(p=>Math.min(Math.abs(p.b-b),180-Math.abs(p.b-b))<=2).map(p=>({p,r:p.x*co+p.y*si,s:-p.x*si+p.y*co})).sort((u,v)=>u.r-v.r);
    let cur=[];const flush=()=>{if(cur.length>=minSup){cur.sort((u,v)=>u.s-v.s);
      // split the cluster where the points jump along the line (two separate edges at the same offset)
      let seg=[cur[0]];const parts=[];for(let i=1;i<cur.length;i++){if(cur[i].s-cur[i-1].s>6){parts.push(seg);seg=[]}seg.push(cur[i])}parts.push(seg);
      parts.forEach(sg=>{if(sg.length<minSup*.8)return;const s0=sg[0].s,s1=sg[sg.length-1].s,len=s1-s0;if(len<minSup*.8||sg.length<len*.45)return;
        const r=sg.reduce((a,q)=>a+q.r,0)/sg.length;sg.forEach(q=>q.p.used=true);
        const dir=(b+90)%180,ang=dir>90?180-dir:dir;
        all.push({x1:r*co-s0*si,y1:r*si+s0*co,x2:r*co-s1*si,y2:r*si+s1*co,len,ang,dir,b})})}cur=[]};
    sel.forEach((q,i)=>{if(i&&q.r-sel[i-1].r>2.2)flush();cur.push(q)});flush()});
  all.sort((a,b)=>b.len-a.len);
  const hz=all.filter(L=>Math.abs(L.dir-0)<=1||Math.abs(L.dir-180)<=1),vt=all.filter(L=>Math.abs(L.dir-90)<=1),dg=all.filter(L=>!hz.includes(L)&&!vt.includes(L));
  const mergeY=(arr,key)=>{const o=[];arr.forEach(L=>{const v=key==='y'?(L.y1+L.y2)/2:(L.x1+L.x2)/2,e=o.find(q=>Math.abs(q.v-v)<(key==='y'?mx*.006:2.5));
      const a0=key==='y'?Math.min(L.x1,L.x2):Math.min(L.y1,L.y2),a1=key==='y'?Math.max(L.x1,L.x2):Math.max(L.y1,L.y2);
      if(e){e.len+=L.len;e.a0=Math.min(e.a0,a0);e.a1=Math.max(e.a1,a1)}else o.push({v,len:L.len,a0,a1})});return o.sort((a,b)=>b.len-a.len).slice(0,key==='y'?7:24).sort((a,b)=>a.v-b.v)};
  R.lines.h=mergeY(hz,'y').map(o=>({y:o.v,x0:o.a0,x1:o.a1,len:o.len}));R.lines.v=mergeY(vt,'x').map(o=>({x:o.v,y0:o.a0,y1:o.a1,len:o.len}));
  R.lines.d=dg.slice(0,14);
  // curves: circles that fit runs of curved edge (RANSAC), per glyph
  const rnd=mulberry(20261206);
  R.comps.forEach((C,ci)=>{let pts=P.filter(p=>p.c===ci&&!p.used);if(pts.length>600){const st=Math.ceil(pts.length/600);pts=pts.filter((_,i)=>i%st===0)}
    const cd=Math.max(C.x1-C.x0,C.y1-C.y0);
    for(let round=0;round<4&&pts.length>=30;round++){let best=null;
      for(let it=0;it<380;it++){const a=pts[(rnd()*pts.length)|0],b=pts[(rnd()*pts.length)|0],c3=pts[(rnd()*pts.length)|0];
        if(a===b||b===c3||a===c3)continue;const K=circ3(a,b,c3);if(!K||K.r<6||K.r>cd*3)continue;const tl=Math.max(1.4,K.r*.012);let n=0;
        for(const p of pts){if(Math.abs(Math.hypot(p.x-K.x,p.y-K.y)-K.r)>tl)continue;const ra=Math.atan2(p.y-K.y,p.x-K.x),df=Math.abs(Math.cos(ra-p.a));if(df>.93)n++}
        if(!best||n>best.n)best={...K,n}}
      if(!best||best.n<Math.max(40,pts.length*.14))break;
      const tl=Math.max(1.4,best.r*.012),inl=pts.filter(p=>Math.abs(Math.hypot(p.x-best.x,p.y-best.y)-best.r)<=tl&&Math.abs(Math.cos(Math.atan2(p.y-best.y,p.x-best.x)-p.a))>.93),bins=new Set(inl.map(p=>Math.floor(((Math.atan2(p.y-best.y,p.x-best.x)+TAU)%TAU)/(TAU/36))));
      let run=0,mr=0;for(let q=0;q<72;q++){if(bins.has(q%36)){run++;mr=Math.max(mr,run)}else run=0}
      if(mr>=8)C.circ.push({x:best.x,y:best.y,r:best.r});pts=pts.filter(p=>!inl.includes(p))}});
  R.comps.forEach(C=>{const o=[];C.circ.forEach(q=>{if(!o.some(z=>Math.hypot(z.x-q.x,z.y-q.y)<q.r*.08&&Math.abs(z.r-q.r)<q.r*.08))o.push(q)});C.circ=o});
  return R}
function sprites(){ // one picture per glyph, for the "glyph by glyph" logo reveal
  if(SPR&&SPR.v===AVER)return SPR.list;const A=ANA,L=A.labels,out=[],Wd=DISP.width,Hd=DISP.height;
  const mk=document.createElement('canvas');mk.width=A.w;mk.height=A.h;const mx=mk.getContext('2d');
  A.comps.forEach((C,ci)=>{const id=mx.createImageData(A.w,A.h);for(let i=0;i<A.w*A.h;i++){const l=L.lab[i];const g=l&&L.idx.has(l)&&L.idx.get(l)===ci;id.data[i*4+3]=g?255:0}
    mx.putImageData(id,0,0);const cv=document.createElement('canvas');cv.width=Wd;cv.height=Hd;const x=cv.getContext('2d');x.imageSmoothingEnabled=true;x.drawImage(mk,0,0,Wd,Hd);
    x.globalCompositeOperation='source-in';x.drawImage(DISP,0,0);out.push(cv)});
  SPR={v:AVER,list:out};return out}

/* ---------- 2. the guide library: turns the measurements into drawable guides ---------- */
const LAYERS=['frame','align','grid','golden','circles','angles','spacing','manual'];
const BK=['gBox','gCentre','gThirds','gGlyphs','gDims','gAlignH','gAlignV','gAxes','gSpacing','gCurve','gInsc','gCount','gGlyphCirc','gMarkCirc','gAngles','grid','gridN','gPhiLines','gPhiRect','gPhiSpiral','phiFit','phiFlip','extend','lAngles','lNames','lDims','lRatio','man'];
function circPts(cx,cy,r,a0=0,a1=TAU,n){n=n||Math.max(40,Math.min(160,Math.round(r*.7)));const o=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}return o}
function clipLine(px,py,dx,dy,r){let t0=-1e9,t1=1e9;for(const[p,d,lo,hi]of[[px,dx,r[0],r[2]],[py,dy,r[1],r[3]]]){if(Math.abs(d)<1e-9){if(p<lo||p>hi)return null}else{let a=(lo-p)/d,b=(hi-p)/d;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b)}}return t0>=t1?null:[[px+dx*t0,py+dy*t0],[px+dx*t1,py+dy*t1]]}
function fin(it){let L=0;it.cum=[0];for(let i=1;i<it.pts.length;i++){L+=Math.hypot(it.pts[i][0]-it.pts[i-1][0],it.pts[i][1]-it.pts[i-1][1]);it.cum.push(L)}it.len=L;return it}
function build(S){
  const key=AVER+'|'+JSON.stringify(BK.map(k=>S[k]));if(BUILT.key===key)return BUILT.P;
  const A=ANA,w=A.w,h=A.h,mx=Math.max(w,h),un=A.unit,ex=S.extend*mx*.75,P={};LAYERS.forEach(l=>P[l]=[]);
  const push=(l,pts,o)=>P[l].push(fin(Object.assign({pts},o)));
  const ext=(a,b,e)=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;return[[a[0]-dx/d*e,a[1]-dy/d*e],[b[0]+dx/d*e,b[1]+dy/d*e]]};
  const u2=v=>(v/un).toFixed(2)+'u';
  // frame
  if(S.gBox){push('frame',[[0,0],[w,0],[w,h],[0,h],[0,0]],{mk:[[0,0,0],[w,0,0],[w,h,0],[0,h,0]],lab:S.lRatio?{t:(w/h).toFixed(2)+' : 1',x:0,y:-mx*.012,al:'l'}:null})}
  if(S.gCentre){push('frame',ext([0,h/2],[w,h/2],ex),{});push('frame',ext([w/2,0],[w/2,h],ex),{mk:[[w/2,h/2,0]]});push('frame',[[0,0],[w,h]],{});push('frame',[[w,0],[0,h]],{})}
  if(S.gThirds){[1/3,2/3].forEach(f=>{push('frame',ext([w*f,0],[w*f,h],ex),{});push('frame',ext([0,h*f],[w,h*f],ex),{})})}
  if(S.gGlyphs)A.comps.forEach(C=>push('frame',[[C.x0,C.y0],[C.x1,C.y0],[C.x1,C.y1],[C.x0,C.y1],[C.x0,C.y0]],{}));
  if(S.gDims){const o=mx*.07;push('frame',[[0,h+o],[w,h+o]],{mk:[[0,h+o,0,'tick'],[w,h+o,1,'tick']],lab:{t:S.lDims?'W '+u2(w):'W',x:w/2,y:h+o+mx*.02,al:'c'}});
    push('frame',[[-o,0],[-o,h]],{mk:[[-o,0,0,'tick'],[-o,h,1,'tick']],lab:{t:S.lDims?'H '+u2(h):'H',x:-o-mx*.012,y:h/2,al:'r'}})}
  // alignment
  if(S.gAlignH)A.lines.h.forEach((L,i,a)=>{const nm=i===0?'CAP':i===a.length-1?'BASE':'';push('align',ext([0,L.y],[w,L.y],ex),{lab:S.lNames&&nm?{t:nm,x:w+ex+mx*.01,y:L.y,al:'l'}:null})});
  if(S.gAlignV)A.lines.v.forEach(L=>push('align',ext([L.x,0],[L.x,h],ex),{}));
  if(S.gAxes)A.comps.forEach(C=>push('align',ext([C.cx,C.y0],[C.cx,C.y1],ex*.4),{mk:[[C.cx,C.cy,0]]}));
  // circles
  const rl=(cx,cy,r)=>S.lDims?{t:'R '+u2(r),x:cx+r*.72+mx*.004,y:cy-r*.72,al:'l'}:null;
  if(S.gMarkCirc){const cx=w/2,cy=h/2;push('circles',circPts(cx,cy,Math.hypot(w,h)/2),{mk:[[cx,cy,0]],lab:rl(cx,cy,Math.hypot(w,h)/2)});push('circles',circPts(cx,cy,h/2),{lab:rl(cx,cy,h/2)})}
  A.comps.forEach(C=>{
    if(S.gGlyphCirc){const r=Math.hypot(C.x1-C.x0,C.y1-C.y0)/2;push('circles',circPts(C.cx,C.cy,r),{lab:null})}
    if(S.gInsc&&C.insc){const q=C.insc;push('circles',circPts(q.x,q.y,q.r),{mk:[[q.x,q.y,0]],fill:1,lab:rl(q.x,q.y,q.r)})}
    if(S.gCount)C.holes.forEach(q=>push('circles',circPts(q.x,q.y,q.r),{mk:[[q.x,q.y,0]],fill:1,lab:rl(q.x,q.y,q.r)}));
    if(S.gCurve)C.circ.forEach(q=>push('circles',circPts(q.x,q.y,q.r),{mk:[[q.x,q.y,0]],lab:rl(q.x,q.y,q.r)}))});
  // angles
  if(S.gAngles)A.lines.d.forEach(L=>{const bot=L.y1>L.y2?[L.x1,L.y1,L.x2,L.y2]:[L.x2,L.y2,L.x1,L.y1],[vx,vy,ox,oy]=bot,dir=Math.atan2(oy-vy,ox-vx);
    const sgn=ox>=vx?1:-1,ref=sgn>0?0:Math.PI,ra=Math.min(mx*.05,Math.hypot(ox-vx,oy-vy)*.4);
    push('angles',ext([L.x1,L.y1],[L.x2,L.y2],ex),{});
    push('angles',[[vx-sgn*ra*.4,vy],[vx+sgn*ra*2.1,vy]],{});
    let a0=ref,a1=dir;if(Math.abs(a1-a0)>Math.PI){a1+=a1<a0?TAU:-TAU}
    const mid=(a0+a1)/2;push('angles',circPts(vx,vy,ra,a0,a1,24),{lab:S.lAngles?{t:L.ang.toFixed(1)+'°',x:vx+Math.cos(mid)*ra*1.35,y:vy+Math.sin(mid)*ra*1.35,al:sgn>0?'l':'r'}:null})});
  // spacing
  if(S.gSpacing){const cs=A.comps;for(let i=0;i<cs.length-1;i++){const a=cs[i],b=cs[i+1],g=b.x0-a.x1;if(g<1)continue;
    const lo=Math.max(a.y0,b.y0),hi=Math.min(a.y1,b.y1),y=hi>lo?(lo+hi)/2:h/2,e=mx*.03;
    push('spacing',[[a.x1,y],[b.x0,y]],{mk:[[a.x1,y,0,'tick'],[b.x0,y,1,'tick']],lab:{t:S.lDims?(g/un).toFixed(2)+'u':'',x:(a.x1+b.x0)/2,y:y-mx*.014,al:'c'}});
    push('spacing',[[a.x1,y-e],[a.x1,y+e]],{});push('spacing',[[b.x0,y-e],[b.x0,y+e]],{})}}
  // grids
  const cell=h/Math.max(2,S.gridN),pad=S.extend*mx*.3,box=[-pad,-pad,w+pad,h+pad];
  if(S.grid==='square'||S.grid==='dot'||S.grid==='iso'||S.grid==='diag'){
    const fam=(dx,dy,step,ox,oy)=>{const nx=-dy,ny=dx,span=Math.hypot(w,h)+pad*2,n=Math.ceil(span/step);for(let i=-n;i<=n;i++){const px=ox+nx*i*step,py=oy+ny*i*step,s=clipLine(px,py,dx,dy,box);if(s)push('grid',s,{})}};
    if(S.grid==='square'){fam(1,0,cell,w/2,h/2);fam(0,1,cell,w/2,h/2)}
    if(S.grid==='iso'){const r=Math.PI/6;fam(0,1,cell,w/2,h/2);fam(Math.cos(r),Math.sin(r),cell,w/2,h/2);fam(Math.cos(r),-Math.sin(r),cell,w/2,h/2)}
    if(S.grid==='diag'){fam(1,1,cell*1.5,w/2,h/2);fam(1,-1,cell*1.5,w/2,h/2)}
    if(S.grid==='dot'){const nx=Math.ceil((w/2+pad)/cell),ny=Math.ceil((h/2+pad)/cell);for(let j=-ny;j<=ny;j++){const mk=[];for(let i=-nx;i<=nx;i++)mk.push([w/2+i*cell,h/2+j*cell,2]);push('grid',[],{mk,dots:1})}}}
  if(S.grid==='polar'){const R=Math.hypot(w,h)/2+pad,n=Math.ceil(R/cell);for(let i=1;i<=n;i++)push('grid',circPts(w/2,h/2,i*cell),{});for(let i=0;i<12;i++){const a=i*Math.PI/6;push('grid',[[w/2,h/2],[w/2+R*Math.cos(a),h/2+R*Math.sin(a)]],{})}}
  // golden ratio
  if(S.gPhiLines){[1/PHI/PHI,1/PHI].forEach(f=>{push('golden',ext([w*f,0],[w*f,h],ex),{lab:S.lRatio?{t:'φ',x:w*f,y:-mx*.012,al:'c'}:null});push('golden',ext([0,h*f],[w,h*f],ex),{})})}
  if(S.gPhiRect||S.gPhiSpiral){let rw,rh;if(S.phiFit==='around'){rw=Math.max(w,h*PHI);rh=rw/PHI}else{rh=h;rw=h*PHI}
    const rx=w/2-rw/2,ry=h/2-rh/2,fx=S.phiFlip==='tr'||S.phiFlip==='br',fy=S.phiFlip==='bl'||S.phiFlip==='br';
    const T=(a,b)=>[rx+(fx?PHI-a:a)/PHI*rw,ry+(fy?1-b:b)*rh];let r={x:0,y:0,w:PHI,h:1};const sp=[];
    if(S.gPhiRect)push('golden',[T(0,0),T(PHI,0),T(PHI,1),T(0,1),T(0,0)],{lab:S.lRatio?{t:'1 : 1.618',x:rx,y:ry-mx*.012,al:'l'}:null});
    for(let i=0;i<10;i++){const s=i%4;let sq,c,p0,p1;
      if(s===0){const q=r.h;sq=[r.x,r.y,q,q];c=[r.x+q,r.y+q];p0=[r.x,r.y+q];p1=[r.x+q,r.y];r={x:r.x+q,y:r.y,w:r.w-q,h:r.h}}
      else if(s===1){const q=r.w;sq=[r.x,r.y,q,q];c=[r.x,r.y+q];p0=[r.x,r.y];p1=[r.x+q,r.y+q];r={x:r.x,y:r.y+q,w:r.w,h:r.h-q}}
      else if(s===2){const q=r.h;sq=[r.x+r.w-q,r.y,q,q];c=[r.x+r.w-q,r.y];p0=[r.x+r.w,r.y];p1=[r.x+r.w-q,r.y+q];r={x:r.x,y:r.y,w:r.w-q,h:r.h}}
      else{const q=r.w;sq=[r.x,r.y+r.h-q,q,q];c=[r.x+q,r.y+r.h-q];p0=[r.x+q,r.y+r.h];p1=[r.x,r.y+r.h-q];r={x:r.x,y:r.y,w:r.w,h:r.h-q}}
      if(S.gPhiRect&&i>0)push('golden',[T(sq[0],sq[1]),T(sq[0]+sq[2],sq[1]),T(sq[0]+sq[2],sq[1]+sq[3]),T(sq[0],sq[1]+sq[3]),T(sq[0],sq[1])],{});
      else if(S.gPhiRect)push('golden',[T(sq[0]+sq[2],sq[1]),T(sq[0]+sq[2],sq[1]+sq[3])],{});
      const a0=Math.atan2(p0[1]-c[1],p0[0]-c[0]);let d=Math.atan2(p1[1]-c[1],p1[0]-c[0])-a0;d=((d+Math.PI)%TAU+TAU)%TAU-Math.PI;
      const rad=Math.hypot(p0[0]-c[0],p0[1]-c[1]);for(let j=0;j<=16;j++){const a=a0+d*j/16;if(i===0||j>0)sp.push(T(c[0]+rad*Math.cos(a),c[1]+rad*Math.sin(a)))}}
    if(S.gPhiSpiral)push('golden',sp,{})}
  // manual
  (S.man||[]).forEach(g=>{const X=u=>u*w,Y=v=>v*h;
    if(g.t==='h')push('manual',ext([0,Y(g.v)],[w,Y(g.v)],ex),{});
    else if(g.t==='v')push('manual',ext([X(g.u),0],[X(g.u),h],ex),{});
    else if(g.t==='l'){const a=[X(g.u1),Y(g.v1)],b=[X(g.u2),Y(g.v2)],dg=Math.atan2(Math.abs(b[1]-a[1]),Math.abs(b[0]-a[0]))*180/Math.PI;push('manual',ext(a,b,ex),{mk:[[a[0],a[1],0],[b[0],b[1],1]],lab:S.lAngles?{t:dg.toFixed(1)+'°',x:b[0]+mx*.01,y:b[1],al:'l'}:null})}
    else if(g.t==='c'){const cx=X(g.u),cy=Y(g.v),r=g.r*h;push('manual',circPts(cx,cy,r),{mk:[[cx,cy,0]],fill:1,lab:rl(cx,cy,r)})}
    else if(g.t==='r'){const a=[X(g.u1),Y(g.v1)],b=[X(g.u2),Y(g.v2)];push('manual',[a,[b[0],a[1]],b,[a[0],b[1]],a],{mk:[[a[0],a[1],0],[b[0],b[1],0]]})}});
  BUILT={key,P};return P}

/* ---------- 3. the reveal: when each thing happens (fractions of the loop) ---------- */
function plan(S){
  const oo=S.loopOut?S.tOut:0,B=1-oo,g=S.tG,l=S.tL,f=S.gFade?S.tF:0,h=S.tHold,lead=S.logoLead;let gs=0,ge=g,ls,le;
  if(S.order==='logo'){ls=0;le=l;gs=l*(1-lead);ge=gs+g}else if(S.order==='scan'){ls=0;le=g}else{ls=g*(1-lead);le=ls+l}
  const end=Math.max(ge,le),fs=end+h,fe=fs+f,tot=Math.max(.001,f?fe:end+h),k=B/tot,q=v=>v*k;
  return{g:[q(gs),q(ge)],l:[q(ls),q(le)],f:f?[q(fs),q(fe)]:null,o:oo?[B,1]:null,scan:S.order==='scan'}}
const win=(u,a,b)=>b>a?cl((u-a)/(b-a)):(u>=a?1:0);
function lay(W,H,S){if(S.from==='below'&&CGKEY!=='own'&&DISP&&DISP._sw){const s=W/DISP._sw;return{k:s/ANA.k,ox:DISP._x*s,oy:DISP._y*s,W,H}}const k=Math.min(W*S.fit/ANA.w,H*S.fit/ANA.h)*S.zoom;return{k,ox:W/2+S.dx*W-ANA.w*k/2,oy:H/2+S.dy*H-ANA.h*k/2,W,H}}
function tint(col){if(TINT.c===col&&TINT.v===AVER)return TINT.cv;const c=document.createElement('canvas');c.width=DISP.width;c.height=DISP.height;const x=c.getContext('2d');x.drawImage(DISP,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);TINT={c:col,v:AVER,cv:c};return c}
function gvis(S,T,u,edit){if(edit)return 1;const a=T.g[0],b=T.g[1];let v=T.scan?win(u,T.g[0],T.g[1]):Math.max(.0,win(u,a,a+(b-a)*.25));if(T.f)v*=1-(1-S.keepG)*eio(win(u,T.f[0],T.f[1]));return v}
function drawLogo(x,W,H,S,T,u,L,edit){
  const spr=S.sil==='colour'?tint(S.logoC):DISP,{k,ox,oy}=L,w=ANA.w*k,h=ANA.h*k,q=edit?1:eio(win(u,T.l[0],T.l[1])),A=S.logoA;if(q<=0)return;
  const out=(T.o&&!edit?1-eio(win(u,T.o[0],T.o[1])):1)*(1-S.dim*gvis(S,T,u,edit)*(q>=1?1:q));x.save();x.globalAlpha=A*out;
  const mode=S.logoIn;
  if(q>=1||mode==='fade'){x.globalAlpha=A*out*q;x.drawImage(spr,ox,oy,w,h)}
  else if(mode==='wipe'||mode==='wipey'||mode==='iris'){const s=scratch('lw',W,H);s.x.drawImage(spr,ox,oy,w,h);s.x.globalCompositeOperation='destination-in';let g;const soft=.12;
    if(mode==='wipe'){const p=ox+w*(q*(1+soft)),a=w*soft;g=s.x.createLinearGradient(p-a,0,p,0);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');s.x.fillStyle=g;s.x.fillRect(0,0,W,H);s.x.globalCompositeOperation='destination-over';}
    if(mode==='wipey'){const p=oy+h*(q*(1+soft)),a=h*soft;g=s.x.createLinearGradient(0,p-a,0,p);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');s.x.fillStyle=g;s.x.fillRect(0,0,W,H)}
    if(mode==='iris'){const R=Math.hypot(w,h)/2*q*(1+soft),a=Math.hypot(w,h)/2*soft;g=s.x.createRadialGradient(ox+w/2,oy+h/2,Math.max(0,R-a),ox+w/2,oy+h/2,R);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');s.x.fillStyle=g;s.x.fillRect(0,0,W,H)}
    x.drawImage(s.c,0,0)}
  else if(mode==='glyphs'){const sp=sprites(),n=sp.length;sp.forEach((cv,i)=>{const qi=eo(cl(q*(n+2)/3-i/3*1.0)),dy=(1-qi)*h*.16;if(qi<=0)return;x.globalAlpha=A*out*qi;x.drawImage(cv,ox,oy+dy,w,h)})}
  else if(mode==='outline'){ // trace the edge first, then fill
    const lw=Math.max(1.2,S.weight*Math.sqrt(W*H)/900),o1=cl(q/.55),f1=cl((q-.45)/.55),s=scratch('lo',W,H),d=scratch('ld',W,H);
    d.x.drawImage(spr,ox,oy,w,h);s.x.drawImage(spr,ox,oy,w,h);for(let i=0;i<8;i++){const a=i*Math.PI/4;s.x.drawImage(d.c,Math.cos(a)*lw,Math.sin(a)*lw)}
    s.x.globalCompositeOperation='destination-out';s.x.drawImage(d.c,0,0);s.x.globalCompositeOperation='source-in';s.x.fillStyle=S.sil==='colour'?S.logoC:'#fff';s.x.fillRect(0,0,W,H);
    s.x.globalCompositeOperation='destination-in';const p=ox+w*o1;s.x.fillStyle='#000';s.x.fillRect(ox-lw*2,0,p-ox+lw*2,H);
    x.globalAlpha=A*out*(1-f1*0);x.drawImage(s.c,0,0);x.globalAlpha=A*out*eio(f1);x.drawImage(spr,ox,oy,w,h)}
  x.restore()}
const DASH={solid:[],dash:[6,4],long:[14,6],dot:[1,3.2],dashdot:[10,4,1.5,4]};
function pal(S,li,x){const c=S.colMode;if(c==='gradient'){const r=rampAt(S.grad,x);return'rgb('+(r[0]|0)+','+(r[1]|0)+','+(r[2]|0)+')'}
  if(c==='layers')return S.pal[li%S.pal.length];if(c==='two')return(li>=3&&li!==5&&li!==6)||li===7?S.accent:S.lineC;return S.lineC}
function drawGuides(x,W,H,S,T,u,L,edit){
  const P=build(S),act=LAYERS.filter(n=>P[n].length),m=Math.sqrt(W*H),lw=Math.max(.75,S.weight*m/900),{k,ox,oy}=L;
  const gs=T.g[0],ge=T.g[1],ov=S.overlap,n=act.length,lyD=(ge-gs)/(1+Math.max(0,n-1)*(1-ov));
  let ga=S.guideA;if(!edit){if(T.f)ga*=1-(1-S.keepG)*eio(win(u,T.f[0],T.f[1]));if(T.o)ga*=1-eio(win(u,T.o[0],T.o[1]))}
  if(ga<=.002)return;x.save();x.lineCap='round';x.lineJoin='round';
  if(T.scan&&!edit){const sx=ox+ANA.w*k*eio(win(u,T.g[0],T.g[1]));x.beginPath();x.rect(0,0,sx,H);x.clip()}
  const X=p=>ox+p[0]*k,Y=p=>oy+p[1]*k,fs=Math.round(m/75*S.lblSize),dash=DASH[S.dash].map(d=>d*lw*(S.dash==='dot'?1:1));
  const mark=(p,col)=>{const r=lw*1.9*S.nodeSize,px=X(p),py=Y(p);x.save();x.setLineDash([]);x.fillStyle=col;x.strokeStyle=col;x.lineWidth=lw;x.beginPath();
    const nd=p[3]||S.node;if(nd==='dot'){x.arc(px,py,r,0,TAU);x.fill()}else if(nd==='ring'){x.arc(px,py,r*1.15,0,TAU);x.stroke()}else if(nd==='square'){x.fillRect(px-r,py-r,r*2,r*2)}
    else if(nd==='cross'){x.moveTo(px-r*1.4,py);x.lineTo(px+r*1.4,py);x.moveTo(px,py-r*1.4);x.lineTo(px,py+r*1.4);x.stroke()}else if(nd==='tick'){x.moveTo(px,py-r*2);x.lineTo(px,py+r*2);x.stroke()}
    x.restore()};
  act.forEach((name,li)=>{const items=P[name],ls=gs+li*lyD*(1-ov),le=ls+lyD,ni=items.length,iD=(le-ls)/(1+(ni-1)*.5),ci=LAYERS.indexOf(name);
    items.forEach((it,j)=>{const p=edit?1:eo(win(u,ls+j*iD*.5,ls+j*iD*.5+iD));if(p<=0)return;
      const col=pal(S,ci,(it.pts[0]?it.pts[0][0]:ANA.w/2)/ANA.w);x.save();x.globalAlpha=ga;x.strokeStyle=col;x.fillStyle=col;x.lineWidth=lw*(name==='frame'&&it.pts.length===5?1.15:1);x.setLineDash(dash);
      if(S.glow>0){x.shadowColor=col;x.shadowBlur=S.glow*lw*6}
      if(it.fill&&S.circFill>0&&p>=1){x.save();x.globalAlpha=ga*S.circFill;x.beginPath();it.pts.forEach((q,i)=>i?x.lineTo(X(q),Y(q)):x.moveTo(X(q),Y(q)));x.fill();x.restore()}
      if(it.pts.length>1){const tgt=p*it.len;let tip=null;x.beginPath();const wob=S.wobble*lw*1.1;
        const pt=(q,s)=>{if(!wob)return[X(q),Y(q)];const a=j*7.1+1;return[X(q)+Math.sin(s*.043+a)*wob+Math.sin(s*.11+a*2)*wob*.5,Y(q)+Math.cos(s*.037+a*1.3)*wob+Math.cos(s*.13+a)*wob*.5]};
        let moved=false;for(let i=0;i<it.pts.length;i++){const a=it.pts[i],c0=it.cum[i];
          if(i===0){const q=pt(a,0);x.moveTo(q[0],q[1]);moved=true;continue}
          const b0=it.pts[i-1],c1=it.cum[i-1],seg=c0-c1;if(c1>=tgt)break;const f=Math.min(1,(tgt-c1)/(seg||1)),e=[b0[0]+(a[0]-b0[0])*f,b0[1]+(a[1]-b0[1])*f];
          const steps=wob?Math.max(1,Math.ceil(seg*k*f/14)):1;for(let s=1;s<=steps;s++){const t2=s/steps,q=[b0[0]+(e[0]-b0[0])*t2,b0[1]+(e[1]-b0[1])*t2],pp=pt(q,(c1+seg*f*t2)*k);x.lineTo(pp[0],pp[1]);tip=pp}}
        x.stroke();if(S.tip&&p<1&&!edit&&tip){x.setLineDash([]);x.shadowColor=col;x.shadowBlur=lw*10;x.fillStyle=S.tipC;x.beginPath();x.arc(tip[0],tip[1],lw*2.4,0,TAU);x.fill()}}
      if(it.mk){x.shadowBlur=0;const cnt=it.dots?Math.ceil(it.mk.length*p):it.mk.length;it.mk.forEach((q,i)=>{if(i>=cnt)return;if(q[2]===1&&p<1)return;if(S.node==='none'&&!q[3]&&!it.dots)return;mark(q,col)})}
      if(it.lab&&it.lab.t&&p>.7){x.shadowBlur=0;x.setLineDash([]);x.globalAlpha=ga*cl((p-.7)/.3);x.font='600 '+fs+'px Archivo,sans-serif';x.textAlign=it.lab.al==='c'?'center':it.lab.al==='r'?'right':'left';x.textBaseline='middle';x.fillText(it.lab.t,X([it.lab.x,0]),Y([0,it.lab.y]))}
      x.restore()})});
  if(edit&&PEND&&PEND.pts)PEND.pts.forEach(q=>{x.fillStyle=S.tipC;x.beginPath();x.arc(X(q),Y(q),lw*3.2,0,TAU);x.fill()});
  x.restore()}

/* ---------- 4. camera: tilt, roll and orbit the flat drawing (no libraries) ---------- */
function cam(W,H,S,u,z){const m=Math.sqrt(W*H),sw=S.sway*Math.sin(u*TAU),rx=(S.tiltX+sw*.35)*Math.PI/180,ry=(S.tiltY+sw+S.spin*360*u)*Math.PI/180,rz=S.roll*Math.PI/180,d=m*(5.5-4.5*S.persp),Z=z*m;
  const cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
  return(px,py)=>{const X=px-W/2,Y=py-H/2,X1=X*cz-Y*sz,Y1=X*sz+Y*cz,X2=X1*cy+Z*sy,Z2=-X1*sy+Z*cy,Y3=Y1*cx-Z2*sx,Z3=Y1*sx+Z2*cx,s=d/Math.max(d*.05,d-Z3);return[W/2+X2*s,H/2+Y3*s]}}
function warp(ctx,src,W,H,P,N){N=N||14;const g=[];for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const sx=i/N*W,sy=j/N*H;g.push([sx,sy,...P(sx,sy)])}
  const at=(i,j)=>g[j*(N+1)+i],tri=(a,b,c)=>{const det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(Math.abs(det)<1e-9)return;
    const A=((b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]))/det,C=((c[2]-a[2])*(b[0]-a[0])-(b[2]-a[2])*(c[0]-a[0]))/det,E=a[2]-A*a[0]-C*a[1],
      B=((b[3]-a[3])*(c[1]-a[1])-(c[3]-a[3])*(b[1]-a[1]))/det,D=((c[3]-a[3])*(b[0]-a[0])-(b[3]-a[3])*(c[0]-a[0]))/det,F=a[3]-B*a[0]-D*a[1];
    const cx=(a[2]+b[2]+c[2])/3,cy=(a[3]+b[3]+c[3])/3,gr=p=>{const dx=p[2]-cx,dy=p[3]-cy,l=Math.hypot(dx,dy)||1;return[p[2]+dx/l*.8,p[3]+dy/l*.8]};
    const q=[gr(a),gr(b),gr(c)],sx0=Math.floor(Math.min(a[0],b[0],c[0]))-1,sy0=Math.floor(Math.min(a[1],b[1],c[1]))-1,sx1=Math.ceil(Math.max(a[0],b[0],c[0]))+1,sy1=Math.ceil(Math.max(a[1],b[1],c[1]))+1;
    ctx.save();ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);ctx.lineTo(q[1][0],q[1][1]);ctx.lineTo(q[2][0],q[2][1]);ctx.closePath();ctx.clip();ctx.transform(A,B,C,D,E,F);
    ctx.drawImage(src,sx0,sy0,sx1-sx0,sy1-sy0,sx0,sy0,sx1-sx0,sy1-sy0);ctx.restore()};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);tri(a,b,c);tri(a,c,d)}}

/* ---------- 5. looks, sequences, camera presets ---------- */
const LOOKS=[
 ['studio','Studio',{colMode:'two',lineC:'#FFFFFF',accent:'#F47F74',weight:1.4,dash:'solid',node:'dot',glow:0,wobble:0,circFill:0,guideA:.9,bg:'ink',sil:'original'}],
 ['redplan','Red plan',{colMode:'one',lineC:'#FFFFFF',weight:1.2,dash:'dash',node:'cross',glow:0,wobble:0,circFill:0,guideA:.85,bg:'red',sil:'original'}],
 ['arch','Architect',{colMode:'one',lineC:'#C4C8CB',weight:.9,dash:'dashdot',node:'tick',glow:0,wobble:0,circFill:0,guideA:.9,bg:'ink',sil:'original'}],
 ['tech','Technical',{colMode:'two',lineC:'#C4C8CB',accent:'#D4FD4F',weight:1,dash:'solid',node:'square',glow:0,wobble:0,circFill:.06,guideA:.95,bg:'ink',sil:'original'}],
 ['neon','Neon',{colMode:'one',lineC:'#D4FD4F',weight:1.5,dash:'solid',node:'ring',glow:1.4,wobble:0,circFill:0,guideA:.95,bg:'ink',sil:'original'}],
 ['layers','Layered',{colMode:'layers',pal:['#FFFFFF','#F47F74','#D4FD4F','#C4C8CB','#A10700','#FFFFFF','#F47F74','#D4FD4F'],weight:1.3,dash:'solid',node:'dot',glow:0,wobble:0,circFill:0,guideA:.95,bg:'ink',sil:'original'}],
 ['sketch','Sketch',{colMode:'one',lineC:'#FFFFFF',weight:1.6,dash:'solid',node:'none',glow:0,wobble:1.5,circFill:0,guideA:.9,bg:'ink',sil:'original'}],
 ['bold','Bold',{colMode:'two',lineC:'#FFFFFF',accent:'#A10700',weight:3.2,dash:'solid',node:'dot',glow:0,wobble:0,circFill:.12,guideA:.55,bg:'ink',sil:'original'}],
 ['hair','Hairline',{colMode:'one',lineC:'#FFFFFF',weight:.55,dash:'solid',node:'none',glow:0,wobble:0,circFill:0,guideA:.8,bg:'ink',sil:'original'}],
 ['grad','Gradient',{colMode:'gradient',weight:1.7,dash:'solid',node:'dot',glow:.7,wobble:0,circFill:0,guideA:.95,bg:'ink',sil:'original'}],
 ['paper','Ink on white',{colMode:'two',lineC:'#0B0D10',accent:'#A10700',weight:1.3,dash:'solid',node:'dot',glow:0,wobble:0,circFill:0,guideA:.85,bg:'white',sil:'colour',logoC:'#0B0D10',tipC:'#A10700'}],
 ['dots','Dotted',{colMode:'two',lineC:'#FFFFFF',accent:'#D4FD4F',weight:1.5,dash:'dot',node:'dot',nodeSize:1.7,glow:0,wobble:0,circFill:0,guideA:.95,bg:'ink',sil:'original'}]];
const SEQS=[
 ['classic','Classic','Guides draw one by one, the logo fills in, the guides fade',{order:'guides',tG:.42,tL:.16,tHold:.12,tF:.14,logoLead:.25,overlap:.3,gFade:true,keepG:0,logoIn:'fade'}],
 ['logofirst','Logo first','The logo appears, then the guides draw over it and stay',{order:'logo',tG:.4,tL:.12,tHold:.3,tF:.1,logoLead:.1,overlap:.35,gFade:false,keepG:0,logoIn:'fade'}],
 ['cascade','Cascade','Every guide type starts before the last one ends, logo glyph by glyph',{order:'guides',tG:.5,tL:.22,tHold:.12,tF:.12,logoLead:.5,overlap:.75,gFade:true,keepG:.15,logoIn:'glyphs'}],
 ['together','All at once','All guides draw together, logo wipes in',{order:'guides',tG:.3,tL:.2,tHold:.2,tF:.15,logoLead:.3,overlap:1,gFade:true,keepG:0,logoIn:'wipe'}],
 ['scan','Scan','A sweep reveals guides and logo together, left to right',{order:'scan',tG:.5,tL:.2,tHold:.2,tF:.15,logoLead:0,overlap:1,gFade:true,keepG:.2,logoIn:'wipe'}],
 ['trace','Trace and fill','Edge traced first, then filled, guides stay faint',{order:'logo',tG:.38,tL:.22,tHold:.2,tF:.12,logoLead:.15,overlap:.45,gFade:true,keepG:.3,logoIn:'outline'}]];
const CAMS=[['flat','Flat',{tiltX:0,tiltY:0,roll:0,lift:0,sway:0,spin:0,persp:.5}],['tilt','Soft tilt',{tiltX:12,tiltY:-18,roll:0,lift:.18,sway:0,spin:0,persp:.55}],
 ['top','Table top',{tiltX:58,tiltY:0,roll:0,lift:.3,sway:0,spin:0,persp:.6}],['iso','Isometric',{tiltX:52,tiltY:0,roll:-38,lift:.25,sway:0,spin:0,persp:.15}],
 ['orbit','Orbit',{tiltX:10,tiltY:0,roll:0,lift:.22,sway:24,spin:0,persp:.55}],['spin','Full turn',{tiltX:8,tiltY:0,roll:0,lift:.22,sway:0,spin:1,persp:.5}]];
const GUIDE_ORDER_NOTE='';
function thumbBase(x,w,h,bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}
function lookThumb(L){return(x,w,h)=>{const s=L[2],bg=s.bg==='white'?'#fff':s.bg==='red'?'#740700':'#0B0D10',col=s.colMode==='gradient'?'#F47F74':s.lineC||'#fff',ac=s.colMode==='two'?s.accent:s.colMode==='layers'?'#D4FD4F':col;
  thumbBase(x,w,h,bg);x.lineWidth=Math.max(1,s.weight*1.3);x.setLineDash((DASH[s.dash]||[]).map(d=>d*x.lineWidth));x.strokeStyle=col;x.shadowColor=col;x.shadowBlur=s.glow*8;
  x.strokeRect(14,34,92,52);x.beginPath();x.moveTo(14,60);x.lineTo(106,60);x.moveTo(60,34);x.lineTo(60,86);x.stroke();x.strokeStyle=ac;x.beginPath();x.arc(60,60,26,0,TAU);x.stroke();
  x.setLineDash([]);x.fillStyle=ac;x.beginPath();x.arc(60,60,3,0,TAU);x.fill()}}
function seqThumb(Q){return(x,w,h)=>{thumbBase(x,w,h,'#0B0D10');const s=Q[3],tot=s.order==='logo'?s.tL+s.tG*(1-.0):s.tG+s.tL,sc=96/Math.max(.6,tot+s.tHold);
  const bar=(a,b,y,c)=>{x.fillStyle=c;x.fillRect(12+a*sc,y,Math.max(3,(b-a)*sc),14)};
  const gs=s.order==='logo'?s.tL*(1-s.logoLead):0,ls=s.order==='guides'?s.tG*(1-s.logoLead):0;bar(gs,gs+s.tG,34,'#C4C8CB');bar(s.order==='scan'?0:ls,(s.order==='scan'?0:ls)+(s.order==='scan'?s.tG:s.tL),58,'#F47F74');
  if(s.gFade)bar(Math.max(gs+s.tG,ls+s.tL)+s.tHold,Math.max(gs+s.tG,ls+s.tL)+s.tHold+s.tF,82,'#D4FD4F')}}
function camThumb(C){return(x,w,h)=>{thumbBase(x,w,h,'#0B0D10');const s=C[2],f=s.tiltY/30,g=s.tiltX/60;x.strokeStyle='#C4C8CB';x.lineWidth=1.6;x.beginPath();
  const q=[[-44,-26],[44,-26],[44,26],[-44,26]].map(([a,b])=>[60+a*(1-Math.abs(f)*.3)+b*(s.roll?-.7:0)*(s.roll?1:0)+(a>0?-1:1)*0,60+b*(1-Math.abs(g)*.6)+a*f*.3+(s.roll?a*.3:0)]);
  x.moveTo(q[0][0],q[0][1]);q.slice(1).forEach(p=>x.lineTo(p[0],p[1]));x.closePath();x.stroke();x.strokeStyle='#F47F74';x.beginPath();x.arc(60,60-s.lift*40,18,0,TAU);x.stroke()}}

/* ---------- 6. the tool ---------- */
const MULTI=(items,label)=>({type:'html',html:'',mount:(d,S,api)=>{const row=document.createElement('div');row.className='chips';
  const bs=items.map(([k,l])=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=l;b.onclick=()=>{S[k]=!S[k];api.changed(k)};row.appendChild(b);return[k,b]});d.appendChild(row);
  return{sync(){bs.forEach(([k,b])=>b.setAttribute('aria-pressed',!!S[k]))}}}});
const PLACE=[['h','Horizontal'],['v','Vertical'],['l','Line'],['c','Circle'],['r','Box']];
const TOOL={
  id:'construction-grid', name:'Construction Grid', filePrefix:'GALVURE_CONSTRUCTION_',
  loopSeconds:8, hint:'Drag to move the logo', zoomKey:'zoom', scaleKey:'zoom',
  state:{src:'white',thr:.35,inv:false,sil:'original',logoC:'#FFFFFF',logoA:1,fit:.7,zoom:1,dx:0,dy:0,
    gBox:true,gCentre:true,gThirds:false,gGlyphs:false,gDims:false,gAlignH:true,gAlignV:false,gAxes:false,gSpacing:false,
    gCurve:true,gInsc:true,gCount:false,gGlyphCirc:false,gMarkCirc:false,gAngles:true,
    grid:'none',gridN:12,gPhiLines:false,gPhiRect:false,gPhiSpiral:false,phiFit:'inside',phiFlip:'tl',
    colMode:'two',lineC:'#FFFFFF',accent:'#F47F74',pal:['#FFFFFF','#F47F74','#D4FD4F','#C4C8CB','#A10700','#FFFFFF','#F47F74','#D4FD4F'],grad:['#740700','#A10700','#F47F74','#D4FD4F'],tipC:'#D4FD4F',
    weight:1.4,dash:'solid',node:'dot',nodeSize:1,glow:0,wobble:0,circFill:0,guideA:.9,extend:.12,lAngles:true,lNames:false,lDims:false,lRatio:false,lblSize:1,
    seq:'classic',order:'guides',tG:.42,tL:.16,tHold:.12,tF:.14,logoLead:.25,overlap:.3,gFade:true,keepG:0,logoIn:'fade',loopOut:true,tOut:.1,tip:true,over:true,dim:.5,
    cam:'flat',tiltX:0,tiltY:0,roll:0,persp:.5,lift:0,sway:0,spin:0,
    man:[],place:'',snap:true,look:'studio',bg:'ink',bgc:'#1E232B'},
  pose:['zoom','dx','dy','tiltX','tiltY','roll','lift','weight','guideA','extend','logoA','dim'],
  noLook:['place','src'], presetKeys:['look','colMode','lineC','accent','pal','grad','weight','dash','node','nodeSize','glow','wobble','circFill','guideA','extend','sil','logoC','seq','order','tG','tL','tHold','tF','logoLead','overlap','gFade','keepG','logoIn','tip','cam','tiltX','tiltY','roll','persp','lift','sway','spin',
    'gBox','gCentre','gThirds','gGlyphs','gDims','gAlignH','gAlignV','gAxes','gSpacing','gCurve','gInsc','gCount','gGlyphCirc','gMarkCirc','gAngles','grid','gridN','gPhiLines','gPhiRect','gPhiSpiral'],
  presetTitle:'My constructions', resetKeys:['zoom','dx','dy','tiltX','tiltY','roll','lift','weight','guideA','extend','logoA','dim'],
  tabs:[
   {id:'guides',label:'Guides',sections:[
     {title:'Logo',hint:'any vector or picture; the wordmark is the sample',controls:[
       {type:'tiles',key:'src',cols:3,items:[{id:'white',label:'Wordmark white',draw:(x,w,h)=>{thumbBase(x,w,h,'#0B0D10');x.fillStyle='#fff';x.font='700 26px Archivo,sans-serif';x.textAlign='center';x.fillText('GALVURE',60,68)}},
         {id:'red',label:'Wordmark red',draw:(x,w,h)=>{thumbBase(x,w,h,'#fff');x.fillStyle='#A10700';x.font='700 26px Archivo,sans-serif';x.textAlign='center';x.fillText('GALVURE',60,68)}}],onPick:(it,S)=>TOOL.sample(it.id,S)},
       {type:'file',label:'Add your logo',note:'SVG, PDF, AI (PDF compatible), PNG, JPG, WebP, TIFF. A transparent logo works best. A logo on a plain background is cut out for you (Detection below). Nothing is uploaded.',onmedia:(m,S,api)=>TOOL.useMedia(m,S,api)},
       {type:'chips',key:'sil',items:[['Original colours','original'],['One colour','colour']]},{type:'color',key:'logoC',label:'Logo colour',show:S=>S.sil==='colour'}]},
     {title:'Detection',hint:'only for logos on a plain background',fold:true,controls:[{type:'slider',key:'thr',label:'Cut-out strength',min:.05,max:.9,step:.01},{type:'toggle',key:'inv',label:'Invert (logo is the light part)'}]},
     {title:'Frame and alignment',hint:'what the drawing is built on',controls:[
       MULTI([['gBox','Box'],['gCentre','Centre and diagonals'],['gThirds','Thirds'],['gGlyphs','Letter boxes'],['gDims','Dimensions']]),
       MULTI([['gAlignH','Height lines'],['gAlignV','Stem edges'],['gAxes','Letter axes'],['gSpacing','Spacing']])]},
     {title:'Circles and angles',hint:'measured from the real curves and edges',controls:[
       MULTI([['gCurve','Curve circles'],['gInsc','Stroke circles'],['gCount','Counters'],['gGlyphCirc','Letter rings'],['gMarkCirc','Whole mark']]),
       MULTI([['gAngles','Angle lines']]),{type:'slider',key:'extend',label:'Guides run past the logo',min:0,max:1,step:.01}]}]},
   {id:'grids',label:'Grids',sections:[
     {title:'Grid',controls:[{type:'tiles',key:'grid',cols:3,items:[['none','None'],['square','Square'],['dot','Dots'],['iso','Isometric'],['polar','Polar'],['diag','Diagonal']].map(([id,l])=>({id,label:l,draw:(x,w,h)=>{thumbBase(x,w,h,'#0B0D10');x.strokeStyle='#C4C8CB';x.fillStyle='#C4C8CB';x.lineWidth=1.5;
         if(id==='square'){for(let i=1;i<5;i++){x.beginPath();x.moveTo(i*24,10);x.lineTo(i*24,110);x.moveTo(10,i*24);x.lineTo(110,i*24);x.stroke()}}
         if(id==='dot'){for(let i=1;i<5;i++)for(let j=1;j<5;j++){x.beginPath();x.arc(i*24,j*24,3,0,TAU);x.fill()}}
         if(id==='iso'){for(let i=-4;i<8;i++){x.beginPath();x.moveTo(i*24,0);x.lineTo(i*24+70,120);x.moveTo(i*24+70,0);x.lineTo(i*24,120);x.moveTo(i*24,10);x.lineTo(i*24,110);x.stroke()}}
         if(id==='polar'){for(let i=1;i<4;i++){x.beginPath();x.arc(60,60,i*16,0,TAU);x.stroke()}for(let i=0;i<6;i++){x.beginPath();x.moveTo(60,60);x.lineTo(60+55*Math.cos(i*1.047),60+55*Math.sin(i*1.047));x.stroke()}}
         if(id==='diag'){for(let i=-4;i<8;i++){x.beginPath();x.moveTo(i*24,0);x.lineTo(i*24+120,120);x.moveTo(i*24+120,0);x.lineTo(i*24,120);x.stroke()}}
         if(id==='none'){x.font='600 16px Archivo,sans-serif';x.textAlign='center';x.fillText('none',60,66)}}}))},
       {type:'slider',key:'gridN',label:'Cells across the logo height',min:2,max:40,step:1,show:S=>S.grid==='square'||S.grid==='dot'||S.grid==='iso'||S.grid==='polar'||S.grid==='diag'}]},
     {title:'Golden ratio',hint:'1 : 1.618',controls:[MULTI([['gPhiLines','Golden lines'],['gPhiRect','Golden rectangle'],['gPhiSpiral','Spiral']]),
       {type:'chips',key:'phiFit',items:[['Inside the logo height','inside'],['Around the logo','around']],show:S=>S.gPhiRect||S.gPhiSpiral},
       {type:'chips',key:'phiFlip',items:[['Top left','tl'],['Top right','tr'],['Bottom left','bl'],['Bottom right','br']],show:S=>S.gPhiRect||S.gPhiSpiral}]},
     {title:'Your own guides',hint:'pick a type, then click on the preview',controls:[{type:'html',html:'',mount:(d,S,api)=>TOOL.manualUI(d,S,api)}]}]},
   {id:'style',label:'Style',sections:[
     {title:'Look',hint:'12 ready looks; every setting below can be changed after',controls:[{type:'tiles',key:'look',cols:4,items:LOOKS.map(L=>({id:L[0],label:L[1],draw:lookThumb(L)})),onPick:(it,S)=>{const L=LOOKS.find(q=>q[0]===it.id);Object.assign(S,JSON.parse(JSON.stringify(L[2])))}}]},
     {title:'Lines',controls:[
       {type:'chips',key:'colMode',items:[['One colour','one'],['Two colours','two'],['By layer','layers'],['Gradient','gradient']]},
       {type:'color',key:'lineC',label:'Line colour',show:S=>S.colMode==='one'||S.colMode==='two'},{type:'color',key:'accent',label:'Accent (circles, golden, your guides)',show:S=>S.colMode==='two'},
       {type:'gradient',key:'grad',show:S=>S.colMode==='gradient'},
       {type:'slider',key:'weight',label:'Line weight',min:.3,max:5,step:.05},
       {type:'chips',key:'dash',items:[['Solid','solid'],['Dash','dash'],['Long','long'],['Dots','dot'],['Dash-dot','dashdot']]}]},
     {title:'Detail',fold:true,controls:[
       {type:'chips',key:'node',items:[['No nodes','none'],['Dots','dot'],['Rings','ring'],['Squares','square'],['Crosses','cross'],['Ticks','tick']]},
       {type:'slider',key:'nodeSize',label:'Node size',min:.4,max:3,step:.05},{type:'slider',key:'glow',label:'Glow',min:0,max:3,step:.05},
       {type:'slider',key:'wobble',label:'Hand-drawn wobble',min:0,max:4,step:.05},{type:'slider',key:'circFill',label:'Circle tint',min:0,max:.4,step:.01},{type:'slider',key:'guideA',label:'Guide opacity',min:.1,max:1,step:.01}]},
     {title:'Labels',controls:[MULTI([['lAngles','Angles'],['lNames','Names'],['lDims','Measures'],['lRatio','Ratios']]),{type:'slider',key:'lblSize',label:'Label size',min:.5,max:2.5,step:.05}]},
     {title:'Background',hint:'choose Without in Export for a transparent PNG',controls:[{type:'background'}]}]},
   {id:'reveal',label:'Reveal',sections:[
     {title:'Sequence',hint:'what happens in what order',controls:[{type:'tiles',key:'seq',cols:3,items:SEQS.map(Q=>({id:Q[0],label:Q[1],draw:seqThumb(Q)})),onPick:(it,S)=>{const Q=SEQS.find(q=>q[0]===it.id);Object.assign(S,Q[3])}},
       {type:'chips',key:'logoIn',items:[['Fade','fade'],['Wipe','wipe'],['Wipe down','wipey'],['Iris','iris'],['Glyph by glyph','glyphs'],['Trace then fill','outline']]}]},
     {title:'Timing',hint:'relative parts of the loop; the length is in the motion panel',controls:[
       {type:'slider',key:'tG',label:'Guides drawing',min:.05,max:1,step:.01},{type:'slider',key:'overlap',label:'Overlap between guide types',min:0,max:1,step:.01},
       {type:'slider',key:'tL',label:'Logo appearing',min:.03,max:1,step:.01},{type:'slider',key:'logoLead',label:'Logo starts before guides end',min:0,max:.9,step:.01},
       {type:'slider',key:'tHold',label:'Hold',min:0,max:1,step:.01},
       {type:'toggle',key:'gFade',label:'Fade the guides out'},{type:'slider',key:'tF',label:'Guide fade',min:.03,max:.6,step:.01,show:S=>S.gFade},{type:'slider',key:'keepG',label:'Keep guides faintly',min:0,max:.6,step:.01,show:S=>S.gFade},
       {type:'toggle',key:'loopOut',label:'Fade all out at the end (seamless loop)'},{type:'toggle',key:'tip',label:'Bright dot at the drawing tip'},{type:'toggle',key:'over',label:'Guides on top of the logo'}]},
     {title:'Camera',hint:'tilt, roll and orbit the whole drawing',controls:[{type:'tiles',key:'cam',cols:3,items:CAMS.map(C=>({id:C[0],label:C[1],draw:camThumb(C)})),onPick:(it,S)=>Object.assign(S,CAMS.find(q=>q[0]===it.id)[2])},
       {type:'slider',key:'tiltX',label:'Tilt up / down',min:-80,max:80,step:1},{type:'slider',key:'tiltY',label:'Turn left / right',min:-80,max:80,step:1},{type:'slider',key:'roll',label:'Roll',min:-180,max:180,step:1},
       {type:'slider',key:'lift',label:'Guides float above the logo',min:0,max:.6,step:.01},{type:'slider',key:'persp',label:'Perspective',min:0,max:1,step:.01},
       {type:'slider',key:'sway',label:'Sway (degrees, loops)',min:0,max:60,step:1},{type:'slider',key:'spin',label:'Full turns per loop',min:0,max:3,step:1}]},
     {title:'Framing',fold:true,controls:[{type:'slider',key:'zoom',label:'Zoom',min:.3,max:3,step:.01},{type:'slider',key:'dx',label:'Left / right',min:-.8,max:.8,step:.005},{type:'slider',key:'dy',label:'Up / down',min:-.8,max:.8,step:.005},{type:'slider',key:'fit',label:'Logo size in frame',min:.3,max:.95,step:.01},{type:'slider',key:'logoA',label:'Logo opacity',min:0,max:1,step:.01},{type:'slider',key:'dim',label:'Logo dims under guides',min:0,max:.9,step:.01}]}]}
  ],
  motions:[['Draw on (once)',(c,D,mk)=>[mk(0,{guideA:.9,extend:0},'linear'),mk(D*.5,{extend:.2})]],['Tilt in',(c,D,mk)=>[mk(0,{tiltX:0,tiltY:0,lift:0}),mk(D*.6,{tiltX:12,tiltY:-18,lift:.18})]],['Turn',(c,D,mk)=>[mk(0,{tiltY:-30},'linear'),mk(D,{tiltY:30},'linear')]]],
  drag(dx,dy,S){S.dx=cl(S.dx+dx*.0015,-.8,.8);S.dy=cl(S.dy+dy*.0015,-.8,.8)},
  async sample(id,S){const bin=atob(LOGOS[id]);const f=new File([Uint8Array.from(bin,c=>c.charCodeAt(0))],'GALVURE wordmark.svg',{type:'image/svg+xml'});await TOOL.useMedia(await MEDIA.load(f),S,API_);S.src=id},
  async useMedia(m,S,api){try{MEDIA.maxSide=4096;LAST=m;const D=prepare(m,S);OWND=D;if(CGKEY==='own')setSource(D);S.src='own';api.say('Measured '+ANA.comps.length+' letters or shapes, '+ANA.comps.reduce((a,c)=>a+c.circ.length,0)+' curve circles, '+(ANA.lines.d.length)+' angled edges.');api.changed('src')}catch(e){api.say(e&&e.message||String(e),1)}},
  onChange(key,S){if((key==='thr'||key==='inv')&&LAST){try{OWND=prepare(LAST,S);if(CGKEY==='own')setSource(OWND)}catch(e){API_&&API_.say(e.message,1)}}
    if(key==='sil'&&S.sil==='colour'&&(S.logoC==='#FFFFFF')&&S.bg==='white')S.logoC='#0B0D10'},
  async init(S,api){API_=api;MEDIA.maxSide=4096;S.place='';await TOOL.sample('white',S)},
  async onFile(file,S,api){await TOOL.useMedia(await MEDIA.load(file),S,api)},
  manualUI(d,S,api){const row=document.createElement('div');row.className='chips';const bs=PLACE.map(([id,l])=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=l;
      b.onclick=()=>{S.place=S.place===id?'':id;PEND=null;api.say(S.place?'Click on the preview. '+(S.place==='h'||S.place==='v'?'One click places the guide.':'Two clicks: start and end.'):'Placing stopped.');api.changed('place')};row.appendChild(b);return[id,b]});
    const sn=document.createElement('button');sn.type='button';sn.className='chip';sn.textContent='Snap to the drawing';sn.onclick=()=>{S.snap=!S.snap;api.changed('snap')};
    const un=document.createElement('button');un.type='button';un.className='chip';un.textContent='Undo';un.onclick=()=>{S.man.pop();api.changed('man')};
    const cl2=document.createElement('button');cl2.type='button';cl2.className='chip';cl2.textContent='Clear all';cl2.onclick=()=>{S.man.length=0;PEND=null;api.changed('man')};
    const info=document.createElement('div');info.className='oname';row.append(sn,un,cl2);d.append(row,info);MAN_API=api;
    return{sync(){bs.forEach(([id,b])=>b.setAttribute('aria-pressed',S.place===id));sn.setAttribute('aria-pressed',!!S.snap);info.textContent=S.man.length?S.man.length+' of your guides. The view is flat while you place guides.':'None yet.'}}},
  render(c,W,H,S,t){cgFeed(S);if(!ANA)return;const x=c.getContext('2d'),edit=!!S.place,u=cl(t/LOOP,0,1),T=plan(S),L=lay(W,H,S);LAYBY[W]=L;
    const flat=edit||(!S.tiltX&&!S.tiltY&&!S.roll&&!S.sway&&!S.spin&&!S.lift);
    const lg=scratch('lg',W,H),gd=scratch('gd',W,H);drawLogo(lg.x,W,H,S,T,u,L,edit);drawGuides(gd.x,W,H,S,T,u,L,edit);
    const A=S.over?[lg.c,gd.c]:[gd.c,lg.c];
    if(flat){A.forEach(q=>x.drawImage(q,0,0))}
    else{const P0=cam(W,H,S,u,0),P1=cam(W,H,S,u,S.lift);if(S.over){warp(x,lg.c,W,H,P0);warp(x,gd.c,W,H,P1)}else{warp(x,gd.c,W,H,P1);warp(x,lg.c,W,H,P0)}}}
};
let LAST=null,API_=null,MAN_API=null;
function setSource(D){DISP=D;ANA=analyse(D);AVER++;BUILT.key='';TINT={};SPR=null;if(MAN_API)MAN_API.refresh()}
/* click-to-place for your own guides (preview only; the view is flat while placing) */
document.addEventListener('DOMContentLoaded',()=>{});
window.addEventListener('load',()=>{const cv=document.getElementById('view');if(!cv)return;
  cv.addEventListener('pointerdown',e=>{const S=window.__lab&&window.__lab.S&&window.__lab.S.fx==='cg'&&window.__lab.S.cg;if(!S||!S.place||!ANA)return;e.stopImmediatePropagation();e.preventDefault();
    const r=cv.getBoundingClientRect(),L=LAYBY[cv.width];if(!L)return;let px=[(e.clientX-r.left)/r.width*cv.width,(e.clientY-r.top)/r.height*cv.height],ix=(px[0]-L.ox)/L.k,iy=(px[1]-L.oy)/L.k;
    if(S.snap){const A=ANA,cand=[[0,0],[A.w,0],[0,A.h],[A.w,A.h],[A.w/2,A.h/2]];A.comps.forEach(C=>{cand.push([C.x0,C.y0],[C.x1,C.y0],[C.x0,C.y1],[C.x1,C.y1],[C.cx,C.cy]);if(C.insc)cand.push([C.insc.x,C.insc.y]);C.circ.forEach(q=>cand.push([q.x,q.y]));C.holes.forEach(q=>cand.push([q.x,q.y]))});
      A.lines.d.forEach(l=>cand.push([l.x1,l.y1],[l.x2,l.y2]));A.lines.h.forEach(l=>cand.push([l.x0,l.y],[l.x1,l.y]));A.lines.v.forEach(l=>cand.push([l.x,l.y0],[l.x,l.y1]));
      let bd=14/L.k,bp=null;cand.forEach(q=>{const d=Math.hypot(q[0]-ix,q[1]-iy);if(d<bd){bd=d;bp=q}});if(bp){ix=bp[0];iy=bp[1]}
      if(!bp&&(S.place==='h'||S.place==='v')){const arr=S.place==='h'?A.lines.h.map(l=>l.y):A.lines.v.map(l=>l.x),v=S.place==='h'?iy:ix;let b2=10/L.k,bv=null;arr.forEach(q=>{if(Math.abs(q-v)<b2){b2=Math.abs(q-v);bv=q}});if(bv!=null){if(S.place==='h')iy=bv;else ix=bv}}}
    const u=ix/ANA.w,v=iy/ANA.h,pt=S.place;
    if(pt==='h')S.man.push({t:'h',v});else if(pt==='v')S.man.push({t:'v',u});
    else if(!PEND){PEND={u,v,pts:[[ix,iy]]}}
    else{if(pt==='l')S.man.push({t:'l',u1:PEND.u,v1:PEND.v,u2:u,v2:v});else if(pt==='r')S.man.push({t:'r',u1:PEND.u,v1:PEND.v,u2:u,v2:v});
      else if(pt==='c')S.man.push({t:'c',u:PEND.u,v:PEND.v,r:Math.hypot((u-PEND.u)*ANA.w,(v-PEND.v)*ANA.h)/ANA.h});PEND=null}
    API_&&API_.changed('man')},true);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){PEND=null}})});


let CGKEY='own',OWND=null;
function cgFeed(S){if(S.from==='below'&&S._in){const I=S._in,k='in'+(I.sig||'')+'|'+I.width+'x'+I.height+'|'+S.thr+'|'+S.inv;if(k===CGKEY)return;CGKEY=k;
    try{const sc=Math.min(1,1200/Math.max(I.width,I.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(I.width*sc));c.height=Math.max(1,Math.round(I.height*sc));
      c.getContext('2d').drawImage(I,0,0,c.width,c.height);setSource(prepare({at:()=>c,w:c.width,h:c.height},S))}catch(e){ANA=null}}
  else if(CGKEY!=='own'){CGKEY='own';if(OWND)setSource(OWND);else ANA=null}}

return {TOOL,LOOKS};
})(PX('cg'));
const IOX=(function(S){

/* ---------- original icon library: 24 x 24 grid, strokes only, drawn for GALVURE (no platform logos) ---------- */
const ci=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
const rr=(x,y,w,h,r)=>`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w-2*r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h-2*r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const ICONS=[
 ['heart','Heart',['M12 21C4 15 2.5 11.5 2.5 8.6A5 5 0 0 1 12 6.4a5 5 0 0 1 9.5 2.2C21.5 11.5 20 15 12 21z']],
 ['comment','Comment',['M7 3.5h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-5.5L7 21v-3.5a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4z']],
 ['send','Send',['M21.5 3L2.5 10.5l7.5 3 3 7.5z','M21.5 3L10 13.5']],
 ['bookmark','Save',['M6 3h12v18l-6-4.5L6 21z']],
 ['bell','Bell',['M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z','M10 21a2 2 0 0 0 4 0']],
 ['play','Play',[ci(12,12,9.5),'M10 8.5l6 3.5-6 3.5z']],
 ['camera','Camera',[rr(2.5,6.5,19,14,3.5),ci(12,13.5,3.8),'M8 6.5l1.5-3h5l1.5 3']],
 ['image','Photo',[rr(3,4,18,16,3),ci(9,10,1.8),'M3 17l5-5 4 4 3-3 6 5']],
 ['video','Video',[rr(2.5,6,13,12,3),'M15.5 10.5l6-3.5v10l-6-3.5z']],
 ['music','Music',['M9 18V5l11-2v13',ci(6.5,18,2.7),ci(17.5,16,2.7)]],
 ['mic','Mic',[rr(9,2.5,6,11,3),'M5.5 11a6.5 6.5 0 0 0 13 0','M12 17.5V21','M8.5 21h7']],
 ['headphones','Audio',['M4 17v-5a8 8 0 0 1 16 0v5',rr(3,14,4,7,2),rr(17,14,4,7,2)]],
 ['mail','Mail',[rr(2.5,5,19,14,3),'M3.5 7.5l8.5 6 8.5-6']],
 ['phone','Phone',['M5 3.5h4l2 5-2.5 1.5a11 11 0 0 0 5 5l1.5-2.5 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5.5a2 2 0 0 1 2-2z']],
 ['globe','Web',[ci(12,12,9.5),'M2.5 12h19','M12 2.5c3.5 3.2 3.5 15.8 0 19c-3.5-3.2-3.5-15.8 0-19z']],
 ['link','Link',['M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7l-1 1','M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7l1-1']],
 ['pin','Location',['M12 21.5c-5-5.2-7-8.4-7-11.5a7 7 0 0 1 14 0c0 3.1-2 6.3-7 11.5z',ci(12,10,2.6)]],
 ['calendar','Date',[rr(3,4.5,18,16.5,3),'M3 10h18','M8 2.5v4','M16 2.5v4']],
 ['clock','Time',[ci(12,12,9.5),'M12 6.5V12l3.5 2']],
 ['user','Profile',[ci(12,8,4),'M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z']],
 ['users','Team',[ci(9,8,3.5),'M2.5 20c0-3.6 2.8-6 6.5-6s6.5 2.4 6.5 6z','M16 5.5a3 3 0 0 1 0 5.8','M18.5 14.3c2 .7 3 2.6 3 5.7']],
 ['star','Star',['M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8z']],
 ['check','Done',[ci(12,12,9.5),'M7.5 12.5l3 3 6-6.5']],
 ['sparkle','Sparkle',['M12 2.5c.8 5.5 4 8.7 9.5 9.5-5.5.8-8.7 4-9.5 9.5-.8-5.5-4-8.7-9.5-9.5 5.5-.8 8.7-4 9.5-9.5z']],
 ['bolt','Bolt',['M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z']],
 ['flame','Flame',['M12 22c-4.5 0-7-3-7-6.5 0-3 2-5 3.5-7 .3 2 1.2 3 2.5 3.5C11 8 12.5 5 14 2.5c3 2.5 5 6 5 9.5 0 5.500-3 10-7 10z']],
 ['home','Home',['M3 11l9-7.5 9 7.5v9.5a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z']],
 ['bag','Shop',['M5 7.5h14l1 13.5H4z','M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10']],
 ['cart','Cart',['M2.5 3.5h3l2.5 12h11l2-8.5H6.5',ci(9,20,1.4),ci(17.5,20,1.4)]],
 ['tag','Offer',['M3 12.5V4a1 1 0 0 1 1-1h8.5l8.5 8.5-9.5 9.5z',ci(8,8,1.5)]],
 ['gift','Gift',[rr(3,10,18,11,2),rr(2.5,6.5,19,3.5,1.5),'M12 6.5V21','M12 6.5C9 1.5 5.5 3.5 7.5 5.5c1 .9 3 .7 4.500 1z','M12 6.5c3-5 6.500-3 4.500-1-1 .9-3 .7-4.500 1z']],
 ['card','Card',[rr(2.5,5,19,14,3),'M2.5 10h19','M6 15h4']],
 ['search','Search',[ci(10.5,10.5,7),'M16 16l5 5']],
 ['download','Download',['M12 3v12','M7 10.5l5 5 5-5','M4 20.5h16']],
 ['arrow','Go',['M6 18L18 6','M8.5 6H18v9.5']],
 ['at','At',[ci(12,12,3.8),'M15.8 8.2v5.3a2.800 2.800 0 0 0 5.600 0V12a9.500 9.500 0 1 0-3.800 7.600']],
 ['hash','Tag #',['M9 3.5L7.5 20.5','M16.5 3.5L15 20.5','M4 9h17','M3 15.5h17']],
 ['thumb','Like',['M2.5 10.5H7v10H2.5z','M7 10.5l4-7.500a2.200 2.200 0 0 1 2.500 2.800L13 9h6.300a2 2 0 0 1 2 2.400l-1.300 7.500a2 2 0 0 1-2 1.600H7z']],
 ['crown','Crown',['M3 8l4.500 4L12 4l4.500 8L21 8l-2 11H5z']],
 ['diamond','Gem',['M6.500 3.500h11l4 6L12 21 2.500 9.500z','M2.500 9.500h19','M9 3.500l-1.500 6L12 21','M15 3.500l1.500 6L12 21']],
 ['leaf','Leaf',['M20 4C9 4 4 9 4 15a5 5 0 0 0 5 5c6 0 11-5 11-16z','M4 21c2-6 6-10 11-13']],
 ['sun','Sun',[ci(12,12,4.500),'M12 2.500v2.500','M12 19v2.500','M2.500 12H5','M19 12h2.500','M5.300 5.300l1.800 1.800','M16.900 16.900l1.800 1.800','M18.700 5.300l-1.800 1.800','M7.100 16.900l-1.800 1.800']],
 ['moon','Moon',['M20.500 14.500A9 9 0 1 1 9.500 3.500a7 7 0 0 0 11 11z']],
 ['rocket','Launch',['M12 2.500c3.500 2.500 5 6 4.500 11h-9c-.5-5 1-8.500 4.500-11z',ci(12,9.500,1.600),'M7.500 13.500L4.500 17l3.500-.5','M16.500 13.500l3 3.500-3.500-.5','M10.200 17h3.600L12 21.500z']],
 ['trophy','Win',['M7 3.500h10v6a5 5 0 0 1-10 0z','M7 5.500H3.500V7a3.500 3.500 0 0 0 3.700 3.500','M17 5.500h3.500V7a3.500 3.500 0 0 1-3.700 3.500','M12 14.500V18','M8 21h8','M9 18h6']],
 ['book','Learn',['M12 6c-2-1.500-5-2.200-9-2v14c4-.2 7 .5 9 2 2-1.500 5-2.200 9-2V4c-4-.2-7 .5-9 2z','M12 6v14']],
 ['pen','Create',['M16.500 3.500l4 4L8 20l-5 1 1-5z','M14 6l4 4']],
 ['plus','Add',[ci(12,12,9.500),'M12 7.500v9','M7.500 12h9']],
 ['eye','View',['M2 12c3-5.500 6.500-8 10-8s7 2.500 10 8c-3 5.500-6.500 8-10 8s-7-2.500-10-8z',ci(12,12,3.200)]]
];
const ICON_MAP={};ICONS.forEach(i=>ICON_MAP[i[0]]=i);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const EASE={out:u=>1-Math.pow(1-u,3),inout:u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,back:u=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(u-1,3)+c1*Math.pow(u-1,2)},linear:u=>u,
  expo:u=>u>=1?1:1-Math.pow(2,-10*u),bounce:u=>{const n=7.5625,d=2.75;if(u<1/d)return n*u*u;if(u<2/d)return n*(u-=1.5/d)*u+.75;if(u<2.5/d)return n*(u-=2.25/d)*u+.9375;return n*(u-=2.625/d)*u+.984375}};
const eased=(S,u)=>(EASE[S.ease]||EASE.out)(clamp(u));
const hash=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
const rgbOf=h=>hex(h).map(v=>Math.round(v*255));
const rgba=(h,a)=>{const c=rgbOf(h);return `rgba(${c[0]},${c[1]},${c[2]},${a})`};

/* ---------- geometry (paths measured once in a hidden SVG) ---------- */
let GEO=null,GEOKEY='',IMGM=null,_api=null,HOST=null;
function host(){if(!HOST){HOST=document.createElement('div');HOST.style.cssText='position:fixed;left:-9999px;top:0;width:200px;height:200px;visibility:hidden;pointer-events:none';document.body.appendChild(HOST)}return HOST}
const NS='http://www.w3.org/2000/svg';
function geoFromIcon(id){const ic=ICON_MAP[id]||ICONS[0];host();const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width',100);svg.setAttribute('height',100);HOST.appendChild(svg);
  const items=ic[2].map(d=>{const el=document.createElementNS(NS,'path');el.setAttribute('d',d);svg.appendChild(el);let len=1;try{len=el.getTotalLength()||1}catch(e){}
    const P=new Path2D();P.addPath(new Path2D(d),new DOMMatrix().translate(-12,-12));return{path:P,len,closed:/z\s*$/i.test(d),pt:l=>{const p=el.getPointAtLength(clamp(l,0,len));return[p.x-12,p.y-12]},rule:'evenodd'}});
  items.forEach(i=>i.sub=true);return{items,rule:'evenodd',el:svg}}
function shapeD(el){const g=n=>parseFloat(el.getAttribute(n))||0,t=el.tagName.toLowerCase();
  if(t==='path')return el.getAttribute('d')||'';
  if(t==='circle'){const x=g('cx'),y=g('cy'),r=g('r');return ci(x,y,r)}
  if(t==='ellipse'){const x=g('cx'),y=g('cy'),a=g('rx'),b=g('ry');return `M${x-a} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0z`}
  if(t==='rect'){const x=g('x'),y=g('y'),w=g('width'),h=g('height'),r=Math.min(g('rx')||g('ry'),w/2,h/2);return r?rr(x,y,w,h,r):`M${x} ${y}h${w}v${h}h${-w}z`}
  if(t==='line')return `M${g('x1')} ${g('y1')}L${g('x2')} ${g('y2')}`;
  if(t==='polyline'||t==='polygon'){const p=(el.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number);let d='';for(let i=0;i+1<p.length;i+=2)d+=(i?'L':'M')+p[i]+' '+p[i+1];return d+(t==='polygon'?'z':'')}
  return''}
function geoFromSvg(text){host();const doc=new DOMParser().parseFromString(text,'image/svg+xml');const root=doc.documentElement;
  if(!root||root.nodeName.toLowerCase()!=='svg'||doc.querySelector('parsererror'))throw new Error('That file is not a readable SVG.');
  const svg=document.importNode(root,true);svg.setAttribute('width',200);svg.setAttribute('height',200);svg.removeAttribute('style');HOST.appendChild(svg);
  const els=[...svg.querySelectorAll('path,circle,ellipse,rect,line,polyline,polygon')].filter(e=>!e.closest('defs,clipPath,mask,symbol,pattern,marker')&&shapeD(e));
  if(!els.length){svg.remove();throw new Error('That SVG has no outlines to draw (text or embedded pictures are not supported). Convert text to outlines first.')}
  if(els.length>400){svg.remove();throw new Error('That SVG has too many shapes ('+els.length+'). Simplify or merge paths (limit 400).')}
  let bb;try{bb=svg.getBBox()}catch(e){bb={x:0,y:0,width:24,height:24}}
  if(!bb.width||!bb.height)bb={x:bb.x,y:bb.y,width:bb.width||24,height:bb.height||24};
  const s=21/Math.max(bb.width,bb.height),cx=bb.x+bb.width/2,cy=bb.y+bb.height/2,inv=svg.getScreenCTM().inverse();
  const items=els.map(el=>{const M=inv.multiply(el.getScreenCTM()),F=new DOMMatrix().scale(s).translate(-cx,-cy).multiplySelf(M),d=shapeD(el);
    const p=new Path2D();p.addPath(new Path2D(d),F);let len=1;try{len=el.getTotalLength()*Math.sqrt(Math.abs(M.a*M.d-M.b*M.c))*s||1}catch(e){}
    const k=len/Math.max(1e-6,(()=>{try{return el.getTotalLength()}catch(e){return 1}})());
    return{path:p,len,closed:/z/i.test(d)||/^(circle|ellipse|rect|polygon)$/i.test(el.tagName),pt:l=>{let q;try{q=el.getPointAtLength(clamp(l/k,0,1e9))}catch(e){q={x:0,y:0}}const r=new DOMPoint(q.x,q.y).matrixTransform(F);return[r.x,r.y]}}});
  return{items,rule:'nonzero',el:svg}}
function getGeo(S){const key=S.src==='svg'?'svg:'+(S.customSvg||'').length+':'+(S.customSvg||'').slice(0,60)+(S.customSvg||'').slice(-40):(S.src==='img'||S.src==='below')?'img':'lib:'+S.icon;
  if(key===GEOKEY)return GEO;
  try{if(GEO&&GEO.el)GEO.el.remove();
    if(S.src==='svg'&&S.customSvg)GEO=geoFromSvg(S.customSvg);else if((S.src==='img'||S.src==='below'))GEO={items:[],rule:'nonzero'};else GEO=geoFromIcon(S.icon)}
  catch(e){GEO=geoFromIcon('star');S.src='lib';if(_api)_api.say(e.message)}
  GEOKEY=key;return GEO}

/* container outlines: polylines sampled along the shape */
function contLines(kind,R){const N=200,out=[];const sup=n=>{const a=[];for(let i=0;i<N;i++){const th=-Math.PI/2+i/N*Math.PI*2,c=Math.cos(th),s=Math.sin(th);a.push([R*Math.sign(c)*Math.pow(Math.abs(c),2/n),R*Math.sign(s)*Math.pow(Math.abs(s),2/n)])}return a};
  if(kind==='circle')out.push(sup(2));else if(kind==='squircle')out.push(sup(4));else if(kind==='round')out.push(sup(7));
  else if(kind==='ring2'){out.push(sup(2));const a=[];for(let i=0;i<N;i++){const th=-Math.PI/2+i/N*Math.PI*2;a.push([R*.86*Math.cos(th),R*.86*Math.sin(th)])}out.push(a)}
  else if(kind==='hex'){const v=[];for(let i=0;i<=6;i++){const th=-Math.PI/2+i*Math.PI/3;v.push([R*1.06*Math.cos(th),R*1.06*Math.sin(th)])}const a=[];for(let i=0;i<N;i++){const u=i/N*6,k=Math.floor(u),f=u-k;a.push([v[k][0]+(v[k+1][0]-v[k][0])*f,v[k][1]+(v[k+1][1]-v[k][1])*f])}out.push(a)}
  else if(kind==='diamond'){const v=[[0,-R*1.15],[R*1.15,0],[0,R*1.15],[-R*1.15,0],[0,-R*1.15]];const a=[];for(let i=0;i<N;i++){const u=i/N*4,k=Math.floor(u),f=u-k;a.push([v[k][0]+(v[k+1][0]-v[k][0])*f,v[k][1]+(v[k+1][1]-v[k][1])*f])}out.push(a)}
  return out}

/* ---------- timeline: every phase in seconds ---------- */
function timeline(S){const ov=clamp(S.overlap,0,.9);let cur=S.lead,end=0;const T={};
  const place=(k,dur)=>{const s=cur;cur=s+dur*(1-ov);T[k+'S']=s;T[k+'E']=s+dur;end=Math.max(end,s+dur)};
  const hasText=(S.showText&&S.handle)||(S.showSub&&S.sub),hasIcon=S.layout!=='text';
  if(hasIcon&&S.cont!=='none')place('cont',Math.max(.1,S.tDraw*.6));
  if(hasIcon&&S.draw!=='none'&&S.src!=='img')place('draw',S.tDraw);
  if(hasIcon&&(S.fillMode!=='none'||(S.src==='img'||S.src==='below')))place('fill',S.tFill);
  if(hasText&&S.layout!=='icon')place('text',S.tText);
  T.endAnim=Math.max(end,.2);T.fillE=T.fillE==null?T.endAnim:T.fillE;
  T.outS=T.endAnim+S.hold;T.total=Math.max(1,T.outS+(S.exit!=='none'?S.outDur:0));return T}
const TKEYS=['lead','tDraw','tFill','tText','overlap','hold','exit','outDur','cont','draw','fillMode','showText','showSub','layout','src','handle','sub'];

/* ---------- colour helpers ---------- */
function gradAt(g,u){return g.length<2?(g[0]||'#fff'):'#'+rampAt(g,u).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}
function mkGrad(x,S,x0,y0,x1,y1,t,flow){const g=S.grad.length?S.grad:['#fff'],gr=x.createLinearGradient(x0,y0,x1,y1);
  if(!flow){const n=Math.max(1,g.length-1);g.forEach((c,i)=>gr.addColorStop(g.length<2?0:i/n,c));if(g.length<2)gr.addColorStop(1,g[0]);return gr}
  const ph=(t/LOOP*flow)%1;for(let i=0;i<=24;i++){const u=i/24,v=((u*1+ph)%1),w=v<.5?v*2:2-v*2;gr.addColorStop(u,gradAt(g,w))}return gr}

/* ---------- text ---------- */
const SCR='ABCDEFGHJKLMNPQRSTUVWXYZ0123456789@#%&*+=';
function textFont(S,px){return `${S.weight} ${px}px Archivo, system-ui, sans-serif`}
function measureLine(x,str,px,S,tr){x.font=textFont(S,px);const xs=[],n=str.length,tp=tr*px*.1;for(let i=0;i<n;i++)xs.push(x.measureText(str.slice(0,i)).width+i*tp);return{xs,w:(n?x.measureText(str).width+(n-1)*tp:0),n}}
function drawLine(x,S,t,o){
  const str=S.caps?o.str.toUpperCase():o.str;if(!str)return;const px=o.px,L=measureLine(x,str,px,S,S.tracking),p=clamp(o.p);if(p<=0&&o.anim!=='none')return;
  const left=o.align==='center'?o.cx-L.w/2:o.cx,cy=o.cy,an=o.anim,sp=clamp(S.spread,0,.9);
  let fill;if(S.textMode==='grad'){fill=x.createLinearGradient(left,0,left+Math.max(1,L.w),0);const g=S.grad,n=Math.max(1,g.length-1);g.forEach((c,i)=>fill.addColorStop(g.length<2?0:i/n,c));if(g.length<2)fill.addColorStop(1,g[0])}else fill=S.textColor;
  x.save();x.font=textFont(S,px);x.textBaseline='middle';x.textAlign='left';x.fillStyle=fill;
  const n=L.n,ci_=i=>clamp((p-sp*i/Math.max(1,n))/(1-sp)),e=EASE;
  if(an==='wipe'||an==='slide'){const q=e.out(p),dx=an==='slide'?(1-q)*-px*.8:0;x.beginPath();x.rect(left-px*.2,cy-px,(L.w+px*.4)*q,px*2);x.clip();x.globalAlpha*=an==='slide'?clamp(p*3):1;x.fillText(str,left+dx,cy)}
  else if(an==='none'){x.fillText(str,left,cy)}
  else if(an==='track'){const q=e.out(p),k=1+(1-q)*1.1,mid=L.w/2;x.globalAlpha*=clamp(p*2.5);for(let i=0;i<n;i++)x.fillText(str[i],left+mid+(L.xs[i]-mid)*k,cy)}
  else if(an==='type'){const k=Math.floor(p*n+1e-6);x.fillText(str.slice(0,k),left,cy);
    if(S.cursor&&!S.still){const on=p<1?1:(Math.floor(t*2.4)%2===0?1:0),cx=left+(k>=n?L.w:L.xs[k]);if(on&&p>0){x.fillStyle=S.accent;x.fillRect(cx+px*.05,cy-px*.5,Math.max(2,px*.07),px)}}}
  else{for(let i=0;i<n;i++){const c=ci_(i);if(c<=0)continue;let a=1,dx=0,dy=0,sc=1,ch=str[i];
      if(an==='fade')a=e.out(c);else if(an==='rise'){const q=e.out(c);a=clamp(c*3);dy=(1-q)*px*.7}
      else if(an==='drop'){const q=e.bounce(c);a=clamp(c*4);dy=-(1-q)*px*1.1}
      else if(an==='pop'){const q=e.back(c);a=clamp(c*4);sc=Math.max(.01,q)}
      else if(an==='blur'){a=e.out(c);x.filter=`blur(${((1-e.out(c))*px*.35).toFixed(1)}px)`}
      else if(an==='scramble'){if(c<.97){ch=SCR[Math.floor(hash(i,Math.floor(t*28))*SCR.length)];a=.9;const slot=(i<n-1?L.xs[i+1]-L.xs[i]:L.w-L.xs[i]),cw=x.measureText(ch).width;if(cw>slot)sc=Math.max(.4,slot/cw);dx=0}}
      x.save();x.globalAlpha*=a;const wch=x.measureText(str[i]).width;x.translate(left+L.xs[i]+wch/2,cy+dy);if(sc!==1)x.scale(sc,sc);x.textAlign='center';x.fillText(ch,0,0);x.restore();x.filter='none'}}
  x.restore();return L}

/* ---------- reveal clips for the fill ---------- */
function clipReveal(x,style,F){const B=14;x.beginPath();
  if(style==='up')x.rect(-B,B-F*2*B,2*B,F*2*B);else if(style==='down')x.rect(-B,-B,2*B,F*2*B);
  else if(style==='left')x.rect(-B,-B,F*2*B,2*B);else if(style==='right')x.rect(B-F*2*B,-B,F*2*B,2*B);
  else if(style==='radial')x.arc(0,0,F*B*1.5,0,7);
  else if(style==='sweep'){x.moveTo(0,0);x.arc(0,0,B*2,-Math.PI/2,-Math.PI/2+F*Math.PI*2);x.closePath()}
  else if(style==='diag'){x.save();x.rotate(Math.PI/4);x.rect(-B*2,-B*2,4*B,F*4*B);x.restore()}
  else if(style==='blinds'){for(let i=0;i<7;i++)x.rect(-B,-B+i*(2*B/7),2*B,F*(2*B/7))}
  else if(style==='center'){x.rect(-F*B,-B,F*2*B,2*B)}
  else x.rect(-B,-B,2*B,2*B);
  x.clip()}

/* ---------- the render ---------- */
function drawIcon(x,S,G,t,T,u,exitQ){/* unit space: icon centred on 0,0, 24 units wide; u = px per unit */
  const m=u*24;exitQ=exitQ||0;
  const ease=v=>eased(S,v);
  let Pd=ease(clamp((t-T.drawS)/Math.max(.05,T.drawE-T.drawS)));if(T.drawS==null)Pd=S.draw==='none'?1:0;if(S.draw==='none')Pd=1;
  let F=T.fillS==null?(S.fillMode==='none'?0:1):ease(clamp((t-T.fillS)/Math.max(.05,T.fillE-T.fillS)));
  let strokeA=1,fillA=1;
  if(S.exit==='undraw'&&exitQ>0){Pd=1-EASE.inout(exitQ);fillA=1-clamp(exitQ*1.4)}
  const n=G.items.length,Ptot=G.items.reduce((a,b)=>a+b.len,0)||1;let cum=0;
  const strokeStyle=S.strokeMode==='grad'?mkGrad(x,S,-12,-12,12,12,t,S.flow):S.strokeColor;
  const keepA=S.fillMode==='none'&&S.src!=='img'?1:1-(1-clamp(S.keep))*F;
  const drawFill=(S.fillMode!=='none'&&G.items.some(i=>i.closed));
  /* fill */
  if(drawFill&&F>0){x.save();x.globalAlpha*=clamp(S.fillAlpha)*fillA*(S.fillStyle==='fade'?F:1);
    if(S.fillStyle!=='fade'&&S.fillStyle!=='none')clipReveal(x,S.fillStyle,F);
    const a=S.gradAngle*Math.PI/180,gx=Math.cos(a)*12,gy=Math.sin(a)*12;
    x.fillStyle=S.fillMode==='grad'?mkGrad(x,S,-gx,-gy,gx,gy,t,S.flow):S.fillColor;
    if(S.glow>0){x.shadowColor=S.fillMode==='grad'?S.grad[Math.min(1,S.grad.length-1)]:S.fillColor;x.shadowBlur=S.glow*m*.12*F}
    const all=new Path2D();G.items.forEach(i=>{if(i.closed)all.addPath(i.path)});x.fill(all,G.rule);x.restore()}
  /* raster picture */
  const IMX=S.src==='below'&&S._in?{at:()=>S._in,w:S._in.width,h:S._in.height}:IMGM;if((S.src==='img'||S.src==='below')&&IMX){const im=IMX.at(t),k=21/Math.max(IMX.w,IMX.h),w=IMX.w*k,h=IMX.h*k;x.save();x.globalAlpha*=fillA*(S.fillStyle==='fade'?F:1);if(S.fillStyle!=='fade'&&S.fillStyle!=='none')clipReveal(x,S.fillStyle,F);
    if(S.imgTint==='original'){x.drawImage(im,-w/2,-h/2,w,h)}
    else{const sc=scratch('iotint',512,512);const q=512/21;sc.x.drawImage(im,256-w*q/2,256-h*q/2,w*q,h*q);sc.x.globalCompositeOperation='source-in';
      sc.x.fillStyle=S.imgTint==='grad'?mkGrad(sc.x,S,0,0,512,512,t,S.flow):'#fff';sc.x.fillRect(0,0,512,512);x.drawImage(sc.c,-10.5,-10.5,21,21)}
    x.restore()}
  /* strokes */
  if(n&&S.draw!=='none'||(n&&Pd>=1)){x.save();x.lineWidth=S.sw;x.lineCap='round';x.lineJoin='round';x.strokeStyle=strokeStyle;x.globalAlpha*=keepA*strokeA;
    if(S.glow>0){x.shadowColor=S.strokeMode==='grad'?S.grad[Math.min(1,S.grad.length-1)]:S.strokeColor;x.shadowBlur=S.glow*m*.1}
    let head=null;
    G.items.forEach((it,idx)=>{const k=S.reverse?n-1-idx:idx;let w0,w1;
      if(S.draw==='together'||S.draw==='pop'||S.draw==='trace'&&false){w0=0;w1=1}
      else if(S.draw==='stagger'){w0=k/n*.55;w1=w0+.45+.0}
      else{const a=G.items.slice(0,idx).reduce((q,i)=>q+i.len,0)/Ptot;w0=a;w1=a+it.len/Ptot;if(S.reverse){const b=G.items.slice(idx+1).reduce((q,i)=>q+i.len,0)/Ptot;w0=b;w1=b+it.len/Ptot}}
      let p=clamp((Pd-w0)/Math.max(1e-4,w1-w0));
      if(S.draw==='pop'){const q=clamp(Pd*1.4-k/n*.4);x.save();x.globalAlpha*=clamp(q*3);const sc=.6+.4*EASE.back(q);x.scale(sc,sc);x.stroke(it.path);x.restore();return}
      if(p<=0)return;
      if(p>=.9995){x.setLineDash([]);x.stroke(it.path)}
      else{x.setLineDash([it.len*p,it.len*2+10]);x.stroke(it.path);x.setLineDash([]);if(S.draw==='trace'&&p>0)head=it.pt(it.len*p)}});
    x.restore();
    if(head&&Pd<1){x.save();x.fillStyle='#fff';x.shadowColor=S.accent;x.shadowBlur=m*.08;x.beginPath();x.arc(head[0],head[1],S.sw*.9,0,7);x.fill();x.restore()}}
}
function drawDecor(x,S,G,t,T,u){const m=u*24,acc=S.accent,fe=T.fillE!=null?T.fillE:T.endAnim;
  if(S.pulse){for(let k=0;k<2;k++){const q=clamp((t-fe-k*.25)/1.1);if(q>0&&q<1){x.save();x.globalAlpha*=(1-q)*.8;x.strokeStyle=acc;x.lineWidth=S.sw*.6*(1-q)+.3;x.beginPath();x.arc(0,0,(11+EASE.out(q)*10),0,7);x.stroke();x.restore()}}}
  if(S.burst){const q=clamp((t-fe+.1)/.9);if(q>0&&q<1){x.save();x.strokeStyle=acc;x.lineCap='round';x.lineWidth=S.sw*.7;x.globalAlpha*=1-q;const e=EASE.out(q);for(let i=0;i<14;i++){const a=i/14*Math.PI*2+.2,r0=14+e*3,r1=r0+3+e*4*(i%2?1:.6);x.beginPath();x.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);x.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);x.stroke()}x.restore()}}
  if(S.sparkles){const q0=clamp((t-fe+.3)/.5);if(q0>0)for(let i=0;i<5;i++){const a=hash(i,3)*Math.PI*2,r=13.5+hash(i,9)*4,ph=Math.sin((t/LOOP*2+i*.37)*Math.PI*2),sz=(1.2+hash(i,5)*1.6)*clamp(.55+.45*ph)*q0;if(sz<=.1)continue;
      x.save();x.translate(Math.cos(a)*r,Math.sin(a)*r);x.fillStyle=acc;x.beginPath();for(let k=0;k<8;k++){const rr_=k%2?sz*.28:sz,th=k*Math.PI/4;x.lineTo(Math.cos(th)*rr_,Math.sin(th)*rr_)}x.fill();x.restore()}}
  if(S.shine&&G.items.length){const q=clamp((t-fe)/.9);if(q>0&&q<1){x.save();const all=new Path2D();G.items.forEach(i=>all.addPath(i.path));x.clip(all);
      x.rotate(Math.PI/6);const cx=-18+q*36,gr=x.createLinearGradient(cx-5,0,cx+5,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(cx-6,-30,12,60);x.restore()}}}

function render(c,W,H,S,t){
  const x=c.getContext('2d'),m=Math.min(W,H),T=timeline(S);
  if(S.still)t=T.endAnim+.001;
  const G=getGeo(S),hasIcon=S.layout!=='text',hasText=S.layout!=='icon'&&((S.showText&&S.handle)||(S.showSub&&S.sub));
  const exitQ=S.exit!=='none'?clamp((t-T.outS)/Math.max(.05,S.outDur)):0,eq=EASE.inout(exitQ);
  /* layout in local px (group centred on 0,0) */
  const iconPx=S.iconSize*m,tpx=S.textSize*m,gap=S.gap*m,subPx=tpx*S.subSize,hs=(S.showText&&S.handle),ss=(S.showSub&&S.sub);
  const hh=hs?tpx*1.25:0,sh=ss?subPx*1.3:0,tg=hs&&ss?tpx*.28:0,tbh=hh+tg+sh;
  x.save();x.font=textFont(S,tpx);
  const hl=hs?measureLine(x,S.caps?S.handle.toUpperCase():S.handle,tpx,S,S.tracking).w:0;x.font=textFont(S,subPx);const sl=ss?measureLine(x,S.caps?S.sub.toUpperCase():S.sub,subPx,S,S.tracking).w:0;x.restore();
  const tw=Math.max(hl,sl);let ix=0,iy=0,tx=0,ty=0,align='center',gw,gh;
  const lay=S.layout,hasT=hasText&&tbh>0;
  if(lay==='side'&&hasIcon&&hasT){gw=iconPx+gap+tw;gh=Math.max(iconPx,tbh);ix=-gw/2+iconPx/2;tx=-gw/2+iconPx+gap;align='left';ty=-tbh/2}
  else if((lay==='top')&&hasIcon&&hasT){gh=tbh+gap+iconPx;gw=Math.max(iconPx,tw);ty=-gh/2;iy=-gh/2+tbh+gap+iconPx/2}
  else if(lay==='text'||(!hasIcon)){gw=tw;gh=tbh;ty=-tbh/2}
  else if(lay==='icon'||!hasT){gw=iconPx;gh=iconPx}
  else{const g2=lay==='split'?Math.max(gap,m*.3):gap;gh=iconPx+g2+tbh;gw=Math.max(iconPx,tw);iy=-gh/2+iconPx/2;ty=-gh/2+iconPx+g2}
  const fit=Math.min(1,.9*W/Math.max(1,gw),.9*H/Math.max(1,gh));
  x.save();x.translate(W/2+S.dx*m,H/2+S.dy*m);const sc=fit*S.scale*(S.exit==='shrink'?1-.12*eq:1);x.scale(sc,sc);if(S.rot)x.rotate(S.rot*Math.PI/180);
  if(S.exit==='lift')x.translate(0,-eq*m*.06);
  x.globalAlpha*=S.exit==='fade'||S.exit==='shrink'||S.exit==='lift'?1-eq:1;
  /* icon */
  if(hasIcon){x.save();const fl=S.float*m*.012*Math.sin(t/LOOP*Math.PI*2);x.translate(ix,iy+fl);
    const hasC=S.cont!=='none',u=iconPx/(24+(hasC?S.contPad*2:0));x.scale(u,u);
    if(hasC){const R=12+S.contPad,lines=contLines(S.cont,R),cp=T.contS==null?1:eased(S,(t-T.contS)/Math.max(.05,T.contE-T.contS));
      x.save();x.lineCap='round';x.lineJoin='round';x.lineWidth=S.sw;x.strokeStyle=S.strokeMode==='grad'?mkGrad(x,S,-R,-R,R,R,t,S.flow):S.strokeColor;
      if(S.exit==='undraw'&&exitQ>0)x.globalAlpha*=1-clamp(exitQ*1.6);
      if(S.contFill==='solid'&&lines[0]){const f=clamp(cp*1.2-.2);x.save();x.globalAlpha*=f;x.fillStyle=S.contColor;x.beginPath();lines[0].forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();x.restore()}
      if(S.glow>0){x.shadowColor=S.strokeMode==='grad'?S.grad[Math.min(1,S.grad.length-1)]:S.strokeColor;x.shadowBlur=S.glow*iconPx*.08}
      if(cp>0)lines.forEach(L=>{const k=Math.max(2,Math.round(L.length*cp));x.beginPath();for(let i=0;i<k;i++)i?x.lineTo(L[i][0],L[i][1]):x.moveTo(L[i][0],L[i][1]);if(cp>=.999)x.closePath();x.stroke()});x.restore()}
    drawIcon(x,S,G,t,T,u,exitQ);drawDecor(x,S,G,t,T,u);x.restore()}
  /* text */
  if(hasT){const tp=T.textS==null?1:(t-T.textS)/Math.max(.05,T.textE-T.textS);let ta=1;if(S.exit==='undraw')ta=1-clamp(exitQ*1.3);x.save();x.globalAlpha*=ta;
    let cy=ty;const cx=align==='left'?tx:tx;
    if(hs){const L=drawLine(x,S,t,{str:S.handle,cx,cy:cy+hh/2,px:tpx,p:ss?tp/.75:tp,anim:S.tAnim,align});
      if(S.rule&&L){const pp=clamp(((ss?tp/.75:tp)-.5)*2),y=cy+hh+tg*.2,l0=align==='center'?cx-L.w/2:cx;x.fillStyle=S.accent;x.fillRect(l0,y-tpx*.03,L.w*EASE.out(pp),Math.max(2,tpx*.06))}}
    if(ss)drawLine(x,S,t,{str:S.sub,cx,cy:cy+hh+tg+sh/2,px:subPx,p:(tp-.25)/.75,anim:S.tAnim==='none'?'none':'fade',align});
    x.restore()}
  x.restore()}

/* ---------- looks (one tap sets colours, motion and text) ---------- */
const L_GALV=['#740700','#A10700','#F47F74','#D4FD4F'];
const LOOKS=[
 ['galvure','GALVURE',{bg:'ink',strokeColor:'#FFFFFF',strokeMode:'solid',fillMode:'grad',grad:L_GALV,textColor:'#FFFFFF',accent:'#D4FD4F',draw:'seq',fillStyle:'up',tAnim:'type',cursor:true,glow:0,cont:'none'}],
 ['lime','Lime pop',{bg:'ink',strokeColor:'#D4FD4F',fillMode:'grad',grad:['#D4FD4F','#F4FFB8','#FFFFFF'],textColor:'#D4FD4F',accent:'#FFFFFF',draw:'stagger',fillStyle:'radial',tAnim:'rise',glow:.5}],
 ['red','Red field',{bg:'red',strokeColor:'#FFFFFF',fillMode:'solid',fillColor:'#FFFFFF',textColor:'#FFFFFF',accent:'#0B0D10',draw:'seq',fillStyle:'center',tAnim:'wipe',glow:0,cont:'circle',contFill:'none'}],
 ['paper','Paper',{bg:'white',strokeColor:'#0B0D10',fillMode:'grad',grad:['#A10700','#F47F74'],textColor:'#0B0D10',accent:'#A10700',draw:'seq',fillStyle:'diag',tAnim:'fade',glow:0}],
 ['sunset','Sunset',{bg:'ink',strokeColor:'#FFFFFF',fillMode:'grad',grad:['#ff4d6d','#ff9a4a','#ffd24a','#ff5bd0'],textColor:'#FFFFFF',accent:'#ffd24a',draw:'together',fillStyle:'sweep',tAnim:'pop',glow:.3,flow:1}],
 ['aurora','Aurora',{bg:'ink',strokeColor:'#9be7ff',fillMode:'grad',grad:['#6a6cff','#2fe0ff','#5dff8a','#f4ff5a'],textColor:'#FFFFFF',accent:'#2fe0ff',draw:'trace',fillStyle:'left',tAnim:'blur',glow:.6,flow:1}],
 ['gold','Gold',{bg:'ink',strokeColor:'#F5D77A',fillMode:'grad',grad:['#8a5a12','#f5d77a','#fff4c4','#c8921f'],textColor:'#F5D77A',accent:'#fff4c4',draw:'seq',fillStyle:'blinds',tAnim:'track',glow:.2,cont:'ring2'}],
 ['neon','Neon line',{bg:'ink',strokeColor:'#FF4DD2',fillMode:'none',textColor:'#FF4DD2',accent:'#2fe0ff',draw:'trace',fillStyle:'none',tAnim:'scramble',glow:.9,cont:'squircle',contFill:'none'}],
 ['mono','Mono solid',{bg:'ink',strokeColor:'#FFFFFF',fillMode:'solid',fillColor:'#FFFFFF',textColor:'#FFFFFF',accent:'#C4C8CB',draw:'pop',fillStyle:'fade',tAnim:'drop',glow:0,keep:0}],
 ['candy','Candy',{bg:'white',strokeColor:'#0B0D10',fillMode:'grad',grad:['#ff5bd0','#ffd1f0','#9be7ff','#b69bff'],textColor:'#0B0D10',accent:'#ff5bd0',draw:'stagger',fillStyle:'radial',tAnim:'pop',glow:0,cont:'hex'}],
 ['ocean','Ocean',{bg:'ink',strokeColor:'#EFFCFF',fillMode:'grad',grad:['#0b3d91','#2fe0ff','#effcff','#2fe0ff'],textColor:'#EFFCFF',accent:'#2fe0ff',draw:'seq',fillStyle:'down',tAnim:'slide',glow:.35}],
 ['badge','Badge',{bg:'ink',strokeColor:'#FFFFFF',fillMode:'grad',grad:L_GALV,textColor:'#FFFFFF',accent:'#D4FD4F',draw:'seq',fillStyle:'fade',tAnim:'rise',glow:0,cont:'round',contFill:'solid',contColor:'#A10700',layout:'side'}]
];
const BASEKEYS=['bg','bgc','strokeColor','strokeMode','fillMode','fillColor','grad','textColor','accent','draw','fillStyle','tAnim','cursor','glow','cont','contFill','contColor','keep','flow'];
function lookThumb(patch){return(x,w,h)=>{const bgc={ink:'#0B0D10',red:'#A10700',white:'#FFFFFF'}[patch.bg]||'#0B0D10';x.fillStyle=bgc;x.fillRect(0,0,w,h);
  const st=Object.assign(JSON.parse(JSON.stringify(TOOL.state)),patch,{layout:'icon',icon:'heart',scale:1,iconSize:.62,dx:0,dy:0,still:true,float:0,sparkles:false,shine:false,burst:false,pulse:false});
  if(patch.bg==='white'||patch.bg==='red'){}
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;try{TOOL.render(cv,w,h,st,0);x.drawImage(cv,0,0)}catch(e){}}}

const TOOL={
  id:'icon-outro', name:'Icon Outro', filePrefix:'GALVURE_ICONOUTRO_',
  loopSeconds:4.5, hint:'Drag to move the end card', zoomKey:'scale', scaleKey:'scale',
  state:{look:'galvure',src:'lib',icon:'heart',imgTint:'grad',customSvg:'',layout:'stack',iconSize:.4,gap:.08,dx:0,dy:0,scale:1,rot:0,
    cont:'none',contPad:3,contFill:'none',contColor:'#A10700',
    sw:1.6,strokeMode:'solid',strokeColor:'#FFFFFF',keep:.0,glow:0,
    fillMode:'grad',fillColor:'#FFFFFF',grad:L_GALV,gradAngle:45,flow:0,fillAlpha:1,accent:'#D4FD4F',
    showText:true,showSub:true,handle:'@galvure',sub:'Follow for more',weight:'700',textSize:.07,tracking:.5,caps:false,subSize:.55,textMode:'solid',textColor:'#FFFFFF',
    tAnim:'type',spread:.5,cursor:true,rule:false,
    draw:'seq',reverse:false,ease:'out',fillStyle:'up',lead:.3,tDraw:1.2,tFill:.8,tText:1.1,overlap:.35,hold:1.6,exit:'none',outDur:.6,
    shine:true,burst:false,pulse:false,sparkles:false,float:0,still:false,bg:'ink',bgc:'#1E232B'},
  pose:['scale','dx','dy','rot','iconSize','textSize','glow','sw','tracking','fillAlpha','float'],
  noLook:['customSvg'],
  presetKeys:['src','icon','layout','iconSize','gap','cont','contPad','contFill','contColor','sw','strokeMode','strokeColor','keep','glow','fillMode','fillColor','grad','gradAngle','flow','fillAlpha','accent','weight','textSize','tracking','caps','subSize','textMode','textColor','tAnim','spread','cursor','rule','draw','reverse','ease','fillStyle','lead','tDraw','tFill','tText','overlap','hold','exit','outDur','shine','burst','pulse','sparkles','float','bg','bgc'],
  presetTitle:'My end cards',
  tabs:[
   {id:'icon',label:'Icon',sections:[
     {title:'Looks',hint:'one tap sets colours, motion and text style',controls:[{type:'tiles',key:'look',cols:4,items:LOOKS.map(([id,label,patch])=>({id,label,draw:lookThumb(patch)})),
       onPick:(it,S)=>{const p=LOOKS.find(l=>l[0]===it.id)[2];Object.assign(S,JSON.parse(JSON.stringify(p)));S.bgc='#1E232B';if(!('cont' in p))S.cont='none';if(!('keep' in p))S.keep=0;if(!('flow' in p))S.flow=0}}]},
     {title:'Icon',hint:'48 original icons, your SVG, or a picture',controls:[
       {type:'chips',key:'src',items:[['Library','lib'],['Your SVG','svg'],['Picture','img'],['The layers below','below']]},
       {type:'tiles',key:'icon',cols:6,show:S=>S.src==='lib',items:ICONS.map(([id,label,paths])=>({id,label,draw:(x,w,h)=>{x.save();x.translate(12,12);x.scale((w-24)/24,(h-24)/24);x.lineWidth=1.7;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#C4C8CB';paths.forEach(d=>x.stroke(new Path2D(d)));x.restore()}})),onPick:(it,S)=>{S.src='lib'}},
       {type:'file',label:'Add your logo or icon',show:S=>S.src==='svg'||S.src==='img',accept:'.svg,image/*,.pdf,.ai,.tif,.tiff',note:'SVG draws on as outlines (best: a logo or icon made of paths; convert text to outlines). A picture, PDF or AI file is revealed with the fill style instead. Drop it on the preview too.',
         onfile:(f,S,api)=>TOOL.onFile(f,S,api)},
       {type:'chips',key:'imgTint',show:S=>(S.src==='img'||S.src==='below'),items:[['Original','original'],['Gradient','grad'],['White','white']]}]},
     {title:'Layout',controls:[
       {type:'chips',key:'layout',items:[['Icon + handle','stack'],['Side by side','side'],['Handle above','top'],['Wide gap','split'],['Icon only','icon'],['Text only','text']]},
       {type:'slider',key:'iconSize',label:'Icon size',min:.1,max:.8,step:.01,show:S=>S.layout!=='text'},
       {type:'slider',key:'gap',label:'Space between',min:0,max:.4,step:.005,show:S=>['stack','side','top','split'].includes(S.layout)},
       {type:'slider',key:'dy',label:'Move up / down',min:-.5,max:.5,step:.005},{type:'slider',key:'dx',label:'Move left / right',min:-.5,max:.5,step:.005}]},
     {title:'Container',hint:'a frame that draws on around the icon',fold:true,controls:[
       {type:'chips',key:'cont',items:[['None','none'],['Circle','circle'],['Squircle','squircle'],['Rounded','round'],['Hexagon','hex'],['Diamond','diamond'],['Double ring','ring2']]},
       {type:'slider',key:'contPad',label:'Padding',min:1,max:8,step:.1,show:S=>S.cont!=='none'},
       {type:'chips',key:'contFill',show:S=>S.cont!=='none'&&S.cont!=='ring2',items:[['Outline only','none'],['Filled','solid']]},
       {type:'color',key:'contColor',label:'Container colour',show:S=>S.cont!=='none'&&S.contFill==='solid'}]}]},
   {id:'look',label:'Colour',sections:[
     {title:'Stroke',hint:'the line that draws on',controls:[
       {type:'slider',key:'sw',label:'Line weight',min:.5,max:4,step:.05},
       {type:'chips',key:'strokeMode',items:[['Solid','solid'],['Gradient','grad']]},
       {type:'color',key:'strokeColor',label:'Line colour',show:S=>S.strokeMode==='solid'},
       {type:'slider',key:'keep',label:'Line left after fill',min:0,max:1,step:.01,show:S=>S.fillMode!=='none'||(S.src==='img'||S.src==='below')},
       {type:'slider',key:'glow',label:'Glow',min:0,max:1,step:.01}]},
     {title:'Fill',controls:[
       {type:'chips',key:'fillMode',items:[['Gradient','grad'],['Solid','solid'],['None','none']]},
       {type:'gradient',key:'grad',show:S=>S.fillMode==='grad'||S.strokeMode==='grad'||S.textMode==='grad'||S.imgTint==='grad'},
       {type:'color',key:'fillColor',label:'Fill colour',show:S=>S.fillMode==='solid'},
       {type:'slider',key:'gradAngle',label:'Gradient angle',min:0,max:360,step:1,show:S=>S.fillMode==='grad'},
       {type:'slider',key:'flow',label:'Colour flow (cycles per loop)',min:0,max:3,step:1,show:S=>S.fillMode==='grad'||S.strokeMode==='grad'},
       {type:'slider',key:'fillAlpha',label:'Fill opacity',min:0,max:1,step:.01,show:S=>S.fillMode!=='none'}]},
     {title:'Accent and background',hint:'accent colours the cursor, rule and sparks',controls:[{type:'color',key:'accent',label:'Accent'},{type:'background'}]}]},
   {id:'text',label:'Text',sections:[
     {title:'Words',controls:[
       {type:'toggle',key:'showText',label:'Handle or URL'},{type:'text',key:'handle',label:'@handle, URL or name',max:40,show:S=>S.showText},
       {type:'toggle',key:'showSub',label:'Second line'},{type:'text',key:'sub',label:'Call to action',max:60,show:S=>S.showSub}]},
     {title:'Style',controls:[
       {type:'chips',key:'weight',items:[['Regular','400'],['Medium','500'],['Semibold','600'],['Bold','700']]},
       {type:'slider',key:'textSize',label:'Text size',min:.02,max:.14,step:.002},
       {type:'slider',key:'tracking',label:'Letter spacing',min:-1,max:6,step:.05},
       {type:'slider',key:'subSize',label:'Second line size',min:.3,max:1,step:.01,show:S=>S.showSub},
       {type:'toggle',key:'caps',label:'CAPITALS'},
       {type:'chips',key:'textMode',items:[['Solid','solid'],['Gradient','grad']]},
       {type:'color',key:'textColor',label:'Text colour',show:S=>S.textMode==='solid'}]},
     {title:'Animation',controls:[
       {type:'chips',key:'tAnim',items:[['Type','type'],['Fade','fade'],['Rise','rise'],['Drop','drop'],['Pop','pop'],['Blur in','blur'],['Spread','track'],['Scramble','scramble'],['Slide','slide'],['Wipe','wipe'],['None','none']]},
       {type:'slider',key:'spread',label:'Letter delay',min:0,max:.9,step:.01,show:S=>['fade','rise','drop','pop','blur','scramble'].includes(S.tAnim)},
       {type:'toggle',key:'cursor',label:'Blinking cursor',show:S=>S.tAnim==='type'},
       {type:'toggle',key:'rule',label:'Accent line under handle'}]}]},
   {id:'motion',label:'Motion',sections:[
     {title:'Draw-on',hint:'how the outline appears',controls:[
       {type:'chips',key:'draw',items:[['In order','seq'],['Together','together'],['Staggered','stagger'],['Trace dot','trace'],['Pop','pop'],['None','none']]},
       {type:'toggle',key:'reverse',label:'Reverse order',show:S=>['seq','stagger'].includes(S.draw)},
       {type:'chips',key:'ease',items:[['Smooth','out'],['Ease in-out','inout'],['Overshoot','back'],['Snappy','expo'],['Bounce','bounce'],['Linear','linear']]}]},
     {title:'Fill reveal',controls:[{type:'chips',key:'fillStyle',show:S=>S.fillMode!=='none'||(S.src==='img'||S.src==='below'),items:[['Rise','up'],['Drop','down'],['Left to right','left'],['Right to left','right'],['Burst','radial'],['Clock sweep','sweep'],['Diagonal','diag'],['Blinds','blinds'],['From centre','center'],['Fade','fade']]}]},
     {title:'Timing (seconds)',hint:'the loop length follows automatically',controls:[
       {type:'slider',key:'lead',label:'Start delay',min:0,max:2,step:.05},
       {type:'slider',key:'tDraw',label:'Draw-on',min:.2,max:4,step:.05,show:S=>S.draw!=='none'||S.cont!=='none'},
       {type:'slider',key:'tFill',label:'Fill',min:.1,max:3,step:.05,show:S=>S.fillMode!=='none'||(S.src==='img'||S.src==='below')},
       {type:'slider',key:'tText',label:'Text',min:.2,max:4,step:.05},
       {type:'slider',key:'overlap',label:'Overlap between steps',min:0,max:.9,step:.01},
       {type:'slider',key:'hold',label:'Hold at the end',min:0,max:8,step:.1}]},
     {title:'Extras',controls:[
       {type:'toggle',key:'shine',label:'Shine sweep'},{type:'toggle',key:'burst',label:'Ray burst'},{type:'toggle',key:'pulse',label:'Pulse rings'},{type:'toggle',key:'sparkles',label:'Sparkles'},
       {type:'slider',key:'float',label:'Gentle float',min:0,max:1,step:.01}]},
     {title:'Ending and still',controls:[
       {type:'chips',key:'exit',items:[['Hold','none'],['Fade out','fade'],['Shrink out','shrink'],['Lift out','lift'],['Undraw','undraw']]},
       {type:'slider',key:'outDur',label:'Exit time',min:.2,max:2,step:.05,show:S=>S.exit!=='none'},
       {type:'toggle',key:'still',label:'Show the finished card (for PNG, WebP, JPG)'}]}]}
  ],
  motions:[['Slow zoom in',(c,D,mk)=>[mk(0,{scale:.94}),mk(D,{scale:1.04},'linear')]],['Settle',(c,D,mk)=>[mk(0,{scale:1.08}),mk(Math.min(D,1.2),{scale:1})]]],
  drag(dx,dy,S){S.dx=clamp(S.dx+dx*.0015,-.5,.5);S.dy=clamp(S.dy+dy*.0015,-.5,.5)},
  onChange(key,S){const T=timeline(S);if(_api&&Math.abs(T.total-LOOP)>.02)_api.setLoop(Math.round(T.total*100)/100)},
  async init(S,api){_api=api;try{await Promise.all(['400','500','600','700'].map(w=>document.fonts.load(w+' 40px Archivo')))}catch(e){}getGeo(S);api.setLoop(Math.round(timeline(S).total*100)/100)},
  async onFile(file,S,api){
    try{const head=await file.slice(0,400).text();
      if(/\.svgz?$/i.test(file.name)||file.type==='image/svg+xml'||/<svg[\s>]/i.test(head)){const txt=await file.text();geoFromSvg(txt).el.remove();S.customSvg=txt;S.src='svg';GEOKEY='';api.say('Loaded '+file.name+': it will draw on as outlines.')}
      else{const m=await MEDIA.load(file);IMGM=m;S.src='img';GEOKEY='';api.say('Loaded '+file.name+': it is revealed with the fill style.')}
      api.changed('src')}catch(e){api.say(e.message||String(e))}},
  render
};


return {TOOL,LOOKS};
})(PX('io'));
const FOILE=(function(S){
const FOILX=(function(){
const BRAND_SETTINGS={
  filePrefix:"GALVURE_FOIL_",
  red:"#A10700", ink:"#0B0D10", white:"#FFFFFF",
  logoWhite:"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIj8+PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTA1Ni45ODcgMTY5LjcxMSIgeG1sbnM6YzJwYT0iaHR0cDovL2MycGEub3JnL21hbmlmZXN0Ij4KICA8ZGVmcz4KICA8L2RlZnM+CiAgPHRpdGxlPkdhbHZ1cmUgLSBXb3JkTWFyayBXaGl0ZTwvdGl0bGU+CiAgPGcgaWQ9IkxheWVyXzEiIGRhdGEtbmFtZT0iTGF5ZXIgMSI+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgPC9nPgogICAgPC9nPgogICAgPGc+CiAgICAgIDxnPgogICAgICAgIDxnPgogICAgICAgICAgPGc+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICA8L2c+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8ZyBvcGFjaXR5PSIwIj4KICAgICAgICA8Zz4KICAgICAgICAgIDxnPgogICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik0xNjMuNzYyIDE2Ny4wMiBMMjIzLjY5IDQuNDYzIEwyNzYuMDYgNC40NjMgTDMzNS45ODggMTY3LjAyIEwyOTcuNTk4IDE2Ny4wMiBMMjg0LjM4MyAxMzAuNTU3IEwyMTMuOTAyIDEzMC41NTcgTDIwMC40NDIgMTY3LjAyIFogTTI0Ny42NTggMzUuMzYyIEwyMzUuMDE5IDcyLjc4MyBMMjI1LjM3OSA5OS4xNjkgTDI3Mi45MDQgOTkuMTY5IEwyNjMuMjY0IDcyLjc4NyBMMjUxLjEyIDM1LjM2MiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMzQ5LjY4OCAxNjcuMDIgTDM0OS42ODggNC40NjMgTDM4NC45OTIgNC40NjMgTDM4NC45OTIgMTM1LjM4NyBMNDY5LjY2NSAxMzUuMzg3IEw0NjkuNjY1IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNTAxLjkzOCAxNjcuMDIgTDQ0Mi45ODEgNC40NjMgTDQ4Mi44MzUgNC40NjMgTDUyNC42ODIgMTI3LjMxMSBMNTI4LjEzNiAxMjcuMzExIEw1NjkuMjQ5IDQuNDYzIEw2MDguODU2IDQuNDYzIEw1NDkuODk4IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNjE5LjE5NiAxMDMuODUxIEw2MTkuMTk2IDQuNDYzIEw2NTQuMjU1IDQuNDYzIEw2NTQuMjU1IDk3LjcwNCBDNjU0LjI1NSAxMzEuNDQzIDY2Mi4zOTUgMTQyLjEyNCA2ODguMDAyIDE0Mi4xMjQgTDY5Mi45ODIgMTQyLjEyNCBDNzE5Ljk3OSAxNDIuMTI0IDcyNi4zODMgMTI5LjYzIDcyNi4zODMgOTcuNzA0IEw3MjYuMzgzIDQuNDYzIEw3NjEuNjg3IDQuNDYzIEw3NjEuNjg3IDEwMy44NTEgQzc2MS42ODcgMTQ4LjE3MSA3NDAuNTIxIDE2OS40NjggNjkyLjk4MiAxNjkuNDY4IEM2OTIuOTgyIDE2OS40NjggNjkxLjAwNSAxNjkuNDY4IDY5MC40NDEgMTY5LjQ2OCBDNjkwLjAxNSAxNjkuNDY4IDY4OC4wMDIgMTY5LjQ2OCA2ODguMDAyIDE2OS40NjggQzY0MC43MTMgMTY5LjQ2OCA2MTkuMTk2IDE0NC44OTcgNjE5LjE5NiAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik03ODEuNjM4IDE2OC4wMDcgTDc4MS42MzggNS40NDkgTDg1Ni4zMSA1LjQ0OSBDODkzLjA0MSA1LjQ0OSA5MTYuMDIxIDIwLjI3MyA5MTYuMDIxIDUwLjIzIEw5MTYuMDIxIDU5LjExNSBDOTE2LjAyMSA5MC4wNjkgOTAxLjgxMSA5Ni43MzkgODc1LjgyNyA5OC45OTkgTDg3NS4xODYgOTkuMDU0IEw4NzUuMTg2IDEwMi42NjIgTDg3NS40MzcgMTAyLjY2MiBDODk1LjgzMyAxMDkuMTU2IDkwNy4zMzQgMTE0LjY1MyA5MTIuNjg1IDE0Mi4xMjQgQzkxNC4zNDIgMTUwLjYzIDkxNS4xMjcgMTY4LjAwNyA5MTUuMTI3IDE2OC4wMDcgTDg4MS4xNCAxNjguMDA3IEM4ODEuMTQgMTY4LjAwNyA4ODAuNTYyIDE0NS40ODQgODc1LjgyNyAxMzUuMzM2IEM4NjguMDM0IDExOC42MzggODU3Ljg5NyAxMDkuNzY0IDgzMi4zMjcgMTA5Ljc2NCBMODE2Ljk0MiAxMDkuNzY0IEw4MTYuOTQyIDE2OC4wMDcgWiBNODE2Ljk0MiAzNy4wODIgTDgxNi45NDIgODAuODIyIEw4NTguMDIzIDgwLjgyMiBDODc1Ljg3NSA4MC44MjIgODgxLjQ4NCA3NC4zNTcgODgxLjQ4NCA2My4yMjggTDg4MS40ODQgNTQuMTQyIEM4ODEuNDg0IDQyLjIxNSA4NzYuOTggMzcuMDgyIDg1OC4wMjMgMzcuMDgyIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik05MzMuMzM5IDE2Ny4wMiBMOTMzLjMzOSA0LjQ2MyBMMTA1Ni45ODcgNC40NjMgTDEwNTYuOTg3IDM2LjA5NiBMOTY4LjY0MyAzNi4wOTYgTDk2OC42NDMgNjkuNTU4IEwxMDUzLjMxNiA2OS41NTggTDEwNTMuMzE2IDEwMC45NDYgTDk2OC42NDMgMTAwLjk0NiBMOTY4LjY0MyAxMzUuMzg3IEwxMDU2Ljk4NyAxMzUuMzg3IEwxMDU2Ljk4NyAxNjcuMDIgWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgICAgICAgIDwvZz4KICAgICAgICAgICAgPC9nPgogICAgICAgICAgICA8cGF0aCBkPSJNMTU2LjE4NiA1NS43MzQgTDEyMS4wMDcgNjAuMTk3IEMxMTkuNjcgNTEuODIzIDExNy42OTIgNDQuNTc4IDExMy4xNDcgMzkuMTIzIEMxMDEuMjMzIDI0LjgyNSA2NS4xNyAyNS42MzcgNTAuNTIyIDM1LjA1NCBDNDEuNzY5IDQwLjY4MiAzOC4yMTMgNDkuNjUyIDM2Ljg0NSA2MS4yNzkgQzM1LjE4NiA3NS4zODYgMzQuOTM2IDEwNC4zMiAzNy45MDkgMTE3Ljk3NiBDMzkuNzcyIDEyNi41MzEgNDMuNjUxIDEzMy4zMTQgNTIuMTM1IDEzNy40NTggQzY2LjAwOSAxNDQuMjMzIDk1LjUyNCAxNDMuNjQxIDEwOC41NSAxMzQuOTUzIEMxMTguMDkxIDEyOC41ODkgMTIxLjAwNyAxMTguMzk4IDEyMS4wMDcgMTA2LjUwOCBMNzIuMTc0IDEwNi41MDggTDcyLjE3NCA3Ny4yNzYgTDE1Ni42NjggNzcuMjc2IEwxNTYuNjY4IDEwNy4wMzQgTDE1Mi4zMTIgMTY3LjAwMiBMMTI4LjMzMyAxNjcuMDAyIEwxMjUuNTY0IDE0OC45MjMgTDEyNC4wMTMgMTQ4LjkyMyBDMTE4LjM5MyAxNTUuOTc1IDExMi4zOSAxNjEuMTY3IDEwNS42MzkgMTY0LjU2NyBDOTEuNjQ2IDE3MS42MTUgNjUuMTIgMTcwLjQ5NiA1MC4xIDE2Ni43MTEgQzIxLjc5NiAxNTkuNTc2IDYuOTI0IDEzOS4wMzQgMi4wMzkgMTEwLjU2OSBDLTAuNzU5IDk0LjI2MSAtMC44ODcgNzEuNDY3IDIuOTcyIDU1LjM3MyBDOS44NzggMjYuNTY2IDI5LjUyOSA2LjE4NiA2MC4zOTYgMS4zNzMgQzc2LjkwNSAtMS4yMDIgMTAyLjA2MiAtMC4yOTIgMTE3Ljg2IDUuMjY2IEMxMzkuODQxIDEyLjk5OSAxNTMuNDc4IDI5Ljc1OSAxNTYuMTg2IDU1LjczNCBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICAgIDxnPgogICAgICAgIDxwYXRoIGQ9Ik0xNjUuMTcyIDE2Ni4wMzggTDIyNC4zNzUgNS40NDUgTDI3NS4zNzUgNS40NDUgTDMzNC41NzkgMTY2LjAzOCBMMjk4LjI4NyAxNjYuMDM4IEwyODUuMDcyIDEyOS41NzUgTDIxMy4yMTcgMTI5LjU3NSBMMTk5Ljc1OCAxNjYuMDM4IFogTTI0Ni45NTMgMzQuMzc5IEwyMzQuMDkyIDcyLjQ1OCBMMjIzLjk3MyAxMDAuMTUxIEwyNzQuMzA5IDEwMC4xNTEgTDI2NC4xOTMgNzIuNDY3IEwyNTEuODM0IDM0LjM3OSBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgPHBhdGggZD0iTTM1MC42NzEgMTY2LjAzOCBMMzUwLjY3MSA1LjQ0NSBMMzg0LjAxIDUuNDQ1IEwzODQuMDEgMTM2LjM3IEw0NjguNjgzIDEzNi4zNyBMNDY4LjY4MyAxNjYuMDM4IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNOTM0LjMyMiAxNjYuMDM4IEw5MzQuMzIyIDUuNDQ1IEwxMDU2LjAwNCA1LjQ0NSBMMTA1Ni4wMDQgMzUuMTEzIEw5NjcuNjYxIDM1LjExMyBMOTY3LjY2MSA3MC41NCBMMTA1Mi4zMzMgNzAuNTQgTDEwNTIuMzMzIDk5Ljk2NCBMOTY3LjY2MSA5OS45NjQgTDk2Ny42NjEgMTM2LjM3IEwxMDU2LjAwNCAxMzYuMzcgTDEwNTYuMDA0IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MC41NDcgMi4zNDQgQzc2Ljg5NiAtMC4yMDYgMTAxLjg4OSAwLjY4OSAxMTcuNTM0IDYuMTkzIEMxMzguODg3IDEzLjcwNSAxNTIuMjA0IDI5LjgyOSAxNTUuMTA0IDU0Ljg4MSBMMTIxLjgyNCA1OS4xMDMgQzEyMC40NTcgNTAuOTM5IDExOC40MDMgNDMuODk2IDExMy45MDIgMzguNDk0IEMxMDEuNTk1IDIzLjcyNCA2NC45NjEgMjQuNjAzIDQ5Ljk5IDM0LjIyOCBDNDAuOTcgNDAuMDI3IDM3LjI3MSA0OS4yNDUgMzUuODY5IDYxLjE2NSBDMzQuMTk3IDc1LjM3OSAzMy45NTMgMTA0LjQyMyAzNi45NDkgMTE4LjE4NSBDMzguODc2IDEyNy4wMzQgNDIuOTUgMTM0LjA2NSA1MS43MDQgMTM4LjM0MSBDNjUuODcgMTQ1LjI1OSA5NS43NTMgMTQ0LjY2OCAxMDkuMDk1IDEzNS43NyBDMTE4LjkzIDEyOS4yMSAxMjEuOTg5IDExOC43MzEgMTIxLjk4OSAxMDYuNTA4IEwxMjEuOTg5IDEwNS41MjUgTDczLjE1NyAxMDUuNTI1IEw3My4xNTcgNzguMjU4IEwxNTUuNjg2IDc4LjI1OCBMMTU1LjY4NiAxMDYuOTk4IEwxNTEuMzk4IDE2Ni4wMiBMMTI5LjE3NiAxNjYuMDIgTDEyNi40MDggMTQ3Ljk0MSBMMTIzLjUzOSAxNDcuOTQxIEwxMjMuMjQ0IDE0OC4zMTEgQzExNy43MTMgMTU1LjI1MiAxMTEuODIxIDE2MC4zNTQgMTA1LjE5NyAxNjMuNjkgQzkxLjQ2MyAxNzAuNjA3IDY1LjE2NyAxNjkuNDk1IDUwLjM0MSAxNjUuNzU4IEMyMi40MTQgMTU4LjcxOSA3LjgyNiAxMzguNDg1IDMuMDA4IDExMC40MDMgQzAuMjMyIDk0LjIyNiAwLjEgNzEuNTY3IDMuOTI3IDU1LjYwMiBDMTAuNzQxIDI3LjE4MyAzMC4wNzQgNy4wOTUgNjAuNTQ3IDIuMzQ0IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNTAyLjYxNCAxNjYuMDM4IEw0NDQuMzY5IDUuNDQ1IEw0ODIuMTE4IDUuNDQ1IEw1MjMuOTY1IDEyOC4yOTQgTDUyOC44MyAxMjguMjk0IEw1NjkuOTQzIDUuNDQ1IEw2MDcuNDQxIDUuNDQ1IEw1NDkuMTk2IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MjAuMTY1IDEwMy44NTEgTDYyMC4xNjUgNS40NDUgTDY1My4yNTkgNS40NDUgTDY1My4yNTkgOTcuNzA0IEM2NTMuMjU5IDExNC44MTQgNjU1LjM0NCAxMjYuMDc1IDY2MC43MyAxMzMuMTYxIEM2NjYuMTcyIDE0MC4zMTkgNjc0Ljg3NyAxNDMuMTA2IDY4Ny45ODkgMTQzLjEwNiBMNjkyLjk2OSAxNDMuMTA2IEM3MDYuNzg3IDE0My4xMDYgNzE1LjQyMSAxMzkuODUxIDcyMC41OTggMTMyLjQ0OSBDNzI1LjcxIDEyNS4xNCA3MjcuMzUyIDExMy44OTYgNzI3LjM1MiA5Ny43MDQgTDcyNy4zNTIgNS40NDUgTDc2MC42OTEgNS40NDUgTDc2MC42OTEgMTAzLjg1MSBDNzYwLjY5MSAxMjUuNzM1IDc1NS40OTkgMTQxLjkwMiA3NDQuNDY1IDE1Mi41NzMgQzczMy40MjQgMTYzLjI1MSA3MTYuNDczIDE2OC40ODUgNjkyLjk2OSAxNjguNDg1IEw2ODcuOTg5IDE2OC40ODUgQzY0MS4yNDIgMTY4LjQ4NSA2MjAuMTY1IDE0NC4zNTQgNjIwLjE2NSAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNzgyLjYwNyAxNjcuMDI0IEw3ODIuNjA3IDYuNDMxIEw4NTYuMjk2IDYuNDMxIEM4NzQuNDU2IDYuNDMxIDg4OS4xODIgMTAuMDcyIDg5OS4zNTIgMTcuNDAyIEM5MDkuNDMyIDI0LjY2OCA5MTUuMDI1IDM1LjU2NyA5MTUuMDI1IDUwLjIzIEw5MTUuMDI1IDU5LjExNSBDOTE1LjAyNSA3NC4yOTggOTExLjU4MyA4My40NTEgOTA1LjAxNiA4OS4wNzEgQzg5OC4zOTcgOTQuNzM0IDg4OC40OTUgOTYuOTEgODc1LjcyOCA5OC4wMiBMODc0LjE4OSA5OC4xNTMgTDg3NC4xODkgMTAzLjY0NSBMODc1LjI3MSAxMDMuNjQ1IEM4OTUuMzkzIDExMC4wNiA5MDYuNDY2IDExNS40MDUgOTExLjcwNyAxNDIuMzEyIEM5MTMuMTE0IDE0OS41MzMgOTEzLjg4NiAxNjMuMTg2IDkxNC4wODIgMTY3LjAyNCBMODgyLjA3NiAxNjcuMDI0IEM4ODEuOTA1IDE2Mi42MDQgODgwLjk0NyAxNDQuMDE1IDg3Ni43MDMgMTM0LjkyMSBDODY4Ljc1IDExNy44NzcgODU4LjI2NSAxMDguNzgxIDgzMi4zMTQgMTA4Ljc4MSBMODE1Ljk0NiAxMDguNzgxIEw4MTUuOTQ2IDE2Ny4wMjQgWiBNODE1Ljk0NiAzNi4wOTkgTDgxNS45NDYgODEuODA1IEw4NTguMDA5IDgxLjgwNSBDODY3LjE3OCA4MS44MDUgODczLjIzNyA4MC4xMiA4NzcuMDYxIDc2Ljk1NiBDODgwLjkzIDczLjc1NCA4ODIuNDUzIDY5LjA5MiA4ODIuNDUzIDYzLjIyOCBMODgyLjQ1MyA1NC4xNDIgQzg4Mi40NTMgNDcuODc4IDg4MS4yMTggNDMuMzUyIDg3Ny40NTkgNDAuMzcgQzg3My43NjYgMzcuNDM4IDg2Ny43MzMgMzYuMDk5IDg1OC4wMDkgMzYuMDk5IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgPC9nPgogICAgPC9nPgogIDwvZz4KPG1ldGFkYXRhPjxjMnBhOm1hbmlmZXN0PkFBQVdnbXAxYldJQUFBQWVhblZ0WkdNeWNHRUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lRQUFBQlpjYW5WdFlnQUFBRWRxZFcxa1l6SnRZUUFSQUJDQUFBQ3FBRGliY1FOMWNtNDZZekp3WVRwbVptRTJZVFJqTnkwME1EUmlMVFJrWWpRdE9XVXdOeTAxTlRWaE5ESTJZelZtTTJFQUFBQURsMnAxYldJQUFBQXBhblZ0WkdNeVlYTUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lTNWhjM05sY25ScGIyNXpBQUFBQUx4cWRXMWlBQUFBUkdwMWJXUmpZbTl5QUJFQUVJQUFBS29BT0p0eEUyTXljR0V1YVc1bmNtVmthV1Z1ZEM1Mk13QUFBQUFZWXpKemFPVHdhU1RXZXg2MDZMS2R1T1ZYNDA0QUFBQndZMkp2Y3FOcFpHTTZabTl5YldGMGJXbHRZV2RsTDNOMlp5dDRiV3hxYVc1emRHRnVZMlZKUkhnc2VHMXdPbWxwWkRwa05tRTRORFk0WmkxaFlqTXhMVFJpTkdVdE9UVTFPUzA1WWpJeVpXRTNNVGd5TUdKc2NtVnNZWFJwYjI1emFHbHdhSEJoY21WdWRFOW1BQUFCNG1wMWJXSUFBQUJCYW5WdFpHTmliM0lBRVFBUWdBQUFxZ0E0bTNFVFl6SndZUzVoWTNScGIyNXpMbll5QUFBQUFCaGpNbk5vZE1Kck56YlF6MnZpVUZyM0RYQ1FXQUFBQVpsalltOXlvbWRoWTNScGIyNXpncUptWVdOMGFXOXVhMk15Y0dFdWIzQmxibVZrYW5CaGNtRnRaWFJsY25PaGEybHVaM0psWkdsbGJuUnpnYUpqZFhKc2VDMXpaV3htSTJwMWJXSm1QV015Y0dFdVlYTnpaWEowYVc5dWN5OWpNbkJoTG1sdVozSmxaR2xsYm5RdWRqTmthR0Z6YUZnZ00zV3R5NkxtZ3phMW5kSmd5ZkFvMFpmM2twWUs2N09QaVY5Y0tNb2VrYWVrWm1GamRHbHZibmdkWTI5dExtRnVkR2h5YjNCcFl5NWpiR0YxWkdVdWNISnZkbWxrWldScWNHRnlZVzFsZEdWeWM2RjRIMk52YlM1aGJuUm9jbTl3YVdNdWIzSnBaMmx1TFdOdmJtWnBaR1Z1WTJWbmRXNXJibTkzYm10a1pYTmpjbWx3ZEdsdmJuaG1RMnhoZFdSbElIQnliM1pwWkdWa0lIUm9hWE1nWm1sc1pTQmhkQ0IwYUdVZ2NtVnhkV1Z6ZENCdlppQmhJSFZ6WlhJZ1lXNWtJRzFoZVNCb1lYWmxJR055WldGMFpXUWdiM0lnYlc5a2FXWnBaV1FnZEdobElHWnBiR1VnWTI5dWRHVnVkSE11YlhOdlpuUjNZWEpsUVdkbGJuU2haRzVoYldWbVEyeGhkV1JsY21Gc2JFRmpkR2x2Ym5OSmJtTnNkV1JsWlBVQUFBRElhblZ0WWdBQUFFQnFkVzFrWTJKdmNnQVJBQkNBQUFDcUFEaWJjUk5qTW5CaExtaGhjMmd1WkdGMFlRQUFBQUFZWXpKemFMbGh5cEJwNTdvLzlianBYS3VpS3FFQUFBQ0FZMkp2Y3FWallXeG5abk5vWVRJMU5tTndZV1JNQUFBQUFBQUFBQUFBQUFBQVpHaGhjMmhZSUpsdWpBNWoyTnQ3VXF4cUdsQnRSQml5b291Qys0ZHFyQlZmbENFaDZVZ1haRzVoYldWdWFuVnRZbVlnYldGdWFXWmxjM1JxWlhoamJIVnphVzl1YzRHaVpYTjBZWEowR1JuOFpteGxibWQwYUJrZUJBQUFBajVxZFcxaUFBQUFKMnAxYldSak1tTnNBQkVBRUlBQUFLb0FPSnR4QTJNeWNHRXVZMnhoYVcwdWRqSUFBQUFDRDJOaWIzS2xZMkZzWjJaemFHRXlOVFpwYzJsbmJtRjBkWEpsZUUxelpXeG1JMnAxYldKbVBTOWpNbkJoTDNWeWJqcGpNbkJoT21abVlUWmhOR00zTFRRd05HSXROR1JpTkMwNVpUQTNMVFUxTldFME1qWmpOV1l6WVM5ak1uQmhMbk5wWjI1aGRIVnlaV3BwYm5OMFlXNWpaVWxFZUN4NGJYQTZhV2xrT21Wa1pHVTRNall4TFdRM056Z3ROR1UwTXkwNVlUSmhMVFV3T0RneE1HSXhaRGszTlhKamNtVmhkR1ZrWDJGemMyVnlkR2x2Ym5PRG9tTjFjbXg0TFhObGJHWWphblZ0WW1ZOVl6SndZUzVoYzNObGNuUnBiMjV6TDJNeWNHRXVhVzVuY21Wa2FXVnVkQzUyTTJSb1lYTm9XQ0F6ZGEzTG91YUROcldkMG1ESjhDalJsL2VTbGdycnM0K0pYMXdveWg2UnA2SmpkWEpzZUNwelpXeG1JMnAxYldKbVBXTXljR0V1WVhOelpYSjBhVzl1Y3k5ak1uQmhMbUZqZEdsdmJuTXVkakprYUdGemFGZ2dQdHhFL3F6WjdQcFFvQkk0QjJydzVMaE5uUDJUWmx5Z3ZSTHJncEUyWERHaVkzVnliSGdwYzJWc1ppTnFkVzFpWmoxak1uQmhMbUZ6YzJWeWRHbHZibk12WXpKd1lTNW9ZWE5vTG1SaGRHRmthR0Z6YUZnZ3E3UVRJL1p2dkVEeVRjd3pUMUp1YVNFalZndi9NM2NqZkd5Uk0wa3lyR3AwWTJ4aGFXMWZaMlZ1WlhKaGRHOXlYMmx1Wm0ralpHNWhiV1Z2UVc1MGFISnZjR2xqSUVacGJHVnpaM1psY25OcGIyNWxNUzR3TGpCcmMzQmxZMVpsY25OcGIyNWxNaTQwTGpBQUFCQTRhblZ0WWdBQUFDaHFkVzFrWXpKamN3QVJBQkNBQUFDcUFEaWJjUU5qTW5CaExuTnBaMjVoZEhWeVpRQUFBQkFJWTJKdmN0S0VXUUlTb2dFbUdDRlpBZ293Z2dJR01JSUJqYUFEQWdFQ0FoUkE1YUFLN3NJNTBMNjRnL29HUWdVOVoxVVRBREFLQmdncWhrak9QUVFEQXpCSk1SY3dGUVlEVlFRS0V3NUJiblJvY205d2FXTXNJRkJDUXpFdU1Dd0dBMVVFQXhNbFFXNTBhSEp2Y0dsaklFTnZiblJsYm5RZ1EzSmxaR1Z1ZEdsaGJITWdVbTl2ZENCRFFUQWVGdzB5TmpBNE1EY3hPRFF6TlRaYUZ3MHlPREE0TURZeE9UUXpOVFphTUVReEZ6QVZCZ05WQkFvVERrRnVkR2h5YjNCcFl5d2dVRUpETVNrd0p3WURWUVFERXlCQmJuUm9jbTl3YVdNZ1EyeGhkV1JsSUVOdmJuUmxiblFnVTJsbmJtbHVaekJaTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEEwSUFCSmg2Q212TFVCZ0ZGTlUwdlVLbE9WdEU2ZGpkMTdMNVN1d1gwTGVtRmlzQk0zZGtkLzNjeWp4RkEzUW81UzQ2ZlgwL2loWTBWWjdtZmI5S0Y3MDN0NU9qV0RCV01BNEdBMVVkRHdFQi93UUVBd0lIZ0RBVkJnTlZIU1VFRGpBTUJnb3JCZ0VFQVlQb1hnSUJNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVV6bEhpQklGT1pGc2orT1BFejVvK25NSFhYTUl3Q2dZSUtvWkl6ajBFQXdNRFp3QXdaQUl3TVhNZEZKNEJldExMVlk3T1J1RTlub3FiYkFaT1puL2FBclh5VHdGQVpmS3JQenhGMnZQb0pOZjErVUNkZzFYR0FqQndYMXpkOVdHcVlrcW1MNVNGcXcxUXlTanIxekpmcEpNOSsxcmREd1NQTE1PUE9qS3VpWGpvVS9wVVVlRzlSd21oWTNCaFpGa05uZ0FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQVBaWVFDL3dPbEp4bThEZHNBK0VMd0ViZnNOSHNIaXRadGdCWlVZNzY2SVZzcHBFeEtDSDNxSVJkb3NDelROV1gzL000Um9obktadXZPcjRSRlB1NkpVNitIdz08L2MycGE6bWFuaWZlc3Q+PC9tZXRhZGF0YT48L3N2Zz4=", logoRed:"data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIj8+PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTA1Ni45ODcgMTY5LjcxMSIgeG1sbnM6YzJwYT0iaHR0cDovL2MycGEub3JnL21hbmlmZXN0Ij4KICA8ZGVmcz4KICA8L2RlZnM+CiAgPHRpdGxlPkdhbHZ1cmUgLSBXb3JkTWFyayBEZWVwIFJlZDwvdGl0bGU+CiAgPGcgaWQ9IkxheWVyXzEiIGRhdGEtbmFtZT0iTGF5ZXIgMSI+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgPC9nPgogICAgPC9nPgogICAgPGc+CiAgICAgIDxnPgogICAgICAgIDxnPgogICAgICAgICAgPGc+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICA8L2c+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgICA8Zz4KICAgICAgICAgIDxnPgogICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik0xNjMuNzYyIDE2Ny4wMiBMMjIzLjY5IDQuNDYzIEwyNzYuMDYgNC40NjMgTDMzNS45ODggMTY3LjAyIEwyOTcuNTk4IDE2Ny4wMiBMMjg0LjM4MyAxMzAuNTU3IEwyMTMuOTAyIDEzMC41NTcgTDIwMC40NDIgMTY3LjAyIFogTTI0Ny42NTggMzUuMzYyIEwyMzUuMDE5IDcyLjc4MyBMMjI1LjM3OSA5OS4xNjkgTDI3Mi45MDQgOTkuMTY5IEwyNjMuMjY0IDcyLjc4NyBMMjUxLjEyIDM1LjM2MiBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMzQ5LjY4OCAxNjcuMDIgTDM0OS42ODggNC40NjMgTDM4NC45OTIgNC40NjMgTDM4NC45OTIgMTM1LjM4NyBMNDY5LjY2NSAxMzUuMzg3IEw0NjkuNjY1IDE2Ny4wMiBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNTAxLjkzOCAxNjcuMDIgTDQ0Mi45ODEgNC40NjMgTDQ4Mi44MzUgNC40NjMgTDUyNC42ODIgMTI3LjMxMSBMNTI4LjEzNiAxMjcuMzExIEw1NjkuMjQ5IDQuNDYzIEw2MDguODU2IDQuNDYzIEw1NDkuODk4IDE2Ny4wMiBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNjE5LjE5NiAxMDMuODUxIEw2MTkuMTk2IDQuNDYzIEw2NTQuMjU1IDQuNDYzIEw2NTQuMjU1IDk3LjcwNCBDNjU0LjI1NSAxMzEuNDQzIDY2Mi4zOTUgMTQyLjEyNCA2ODguMDAyIDE0Mi4xMjQgTDY5Mi45ODIgMTQyLjEyNCBDNzE5Ljk3OSAxNDIuMTI0IDcyNi4zODMgMTI5LjYzIDcyNi4zODMgOTcuNzA0IEw3MjYuMzgzIDQuNDYzIEw3NjEuNjg3IDQuNDYzIEw3NjEuNjg3IDEwMy44NTEgQzc2MS42ODcgMTQ4LjE3MSA3NDAuNTIxIDE2OS40NjggNjkyLjk4MiAxNjkuNDY4IEM2OTIuOTgyIDE2OS40NjggNjkxLjAwNSAxNjkuNDY4IDY5MC40NDEgMTY5LjQ2OCBDNjkwLjAxNSAxNjkuNDY4IDY4OC4wMDIgMTY5LjQ2OCA2ODguMDAyIDE2OS40NjggQzY0MC43MTMgMTY5LjQ2OCA2MTkuMTk2IDE0NC44OTcgNjE5LjE5NiAxMDMuODUxIFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik03ODEuNjM4IDE2OC4wMDcgTDc4MS42MzggNS40NDkgTDg1Ni4zMSA1LjQ0OSBDODkzLjA0MSA1LjQ0OSA5MTYuMDIxIDIwLjI3MyA5MTYuMDIxIDUwLjIzIEw5MTYuMDIxIDU5LjExNSBDOTE2LjAyMSA5MC4wNjkgOTAxLjgxMSA5Ni43MzkgODc1LjgyNyA5OC45OTkgTDg3NS4xODYgOTkuMDU0IEw4NzUuMTg2IDEwMi42NjIgTDg3NS40MzcgMTAyLjY2MiBDODk1LjgzMyAxMDkuMTU2IDkwNy4zMzQgMTE0LjY1MyA5MTIuNjg1IDE0Mi4xMjQgQzkxNC4zNDIgMTUwLjYzIDkxNS4xMjcgMTY4LjAwNyA5MTUuMTI3IDE2OC4wMDcgTDg4MS4xNCAxNjguMDA3IEM4ODEuMTQgMTY4LjAwNyA4ODAuNTYyIDE0NS40ODQgODc1LjgyNyAxMzUuMzM2IEM4NjguMDM0IDExOC42MzggODU3Ljg5NyAxMDkuNzY0IDgzMi4zMjcgMTA5Ljc2NCBMODE2Ljk0MiAxMDkuNzY0IEw4MTYuOTQyIDE2OC4wMDcgWiBNODE2Ljk0MiAzNy4wODIgTDgxNi45NDIgODAuODIyIEw4NTguMDIzIDgwLjgyMiBDODc1Ljg3NSA4MC44MjIgODgxLjQ4NCA3NC4zNTcgODgxLjQ4NCA2My4yMjggTDg4MS40ODQgNTQuMTQyIEM4ODEuNDg0IDQyLjIxNSA4NzYuOTggMzcuMDgyIDg1OC4wMjMgMzcuMDgyIFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik05MzMuMzM5IDE2Ny4wMiBMOTMzLjMzOSA0LjQ2MyBMMTA1Ni45ODcgNC40NjMgTDEwNTYuOTg3IDM2LjA5NiBMOTY4LjY0MyAzNi4wOTYgTDk2OC42NDMgNjkuNTU4IEwxMDUzLjMxNiA2OS41NTggTDEwNTMuMzE2IDEwMC45NDYgTDk2OC42NDMgMTAwLjk0NiBMOTY4LjY0MyAxMzUuMzg3IEwxMDU2Ljk4NyAxMzUuMzg3IEwxMDU2Ljk4NyAxNjcuMDIgWiIgZmlsbD0iI2ExMDcwMCI+PC9wYXRoPgogICAgICAgICAgICAgIDwvZz4KICAgICAgICAgICAgPC9nPgogICAgICAgICAgICA8cGF0aCBkPSJNMTU2LjE4NiA1NS43MzQgTDEyMS4wMDcgNjAuMTk3IEMxMTkuNjcgNTEuODIzIDExNy42OTIgNDQuNTc4IDExMy4xNDcgMzkuMTIzIEMxMDEuMjMzIDI0LjgyNSA2NS4xNyAyNS42MzcgNTAuNTIyIDM1LjA1NCBDNDEuNzY5IDQwLjY4MiAzOC4yMTMgNDkuNjUyIDM2Ljg0NSA2MS4yNzkgQzM1LjE4NiA3NS4zODYgMzQuOTM2IDEwNC4zMiAzNy45MDkgMTE3Ljk3NiBDMzkuNzcyIDEyNi41MzEgNDMuNjUxIDEzMy4zMTQgNTIuMTM1IDEzNy40NTggQzY2LjAwOSAxNDQuMjMzIDk1LjUyNCAxNDMuNjQxIDEwOC41NSAxMzQuOTUzIEMxMTguMDkxIDEyOC41ODkgMTIxLjAwNyAxMTguMzk4IDEyMS4wMDcgMTA2LjUwOCBMNzIuMTc0IDEwNi41MDggTDcyLjE3NCA3Ny4yNzYgTDE1Ni42NjggNzcuMjc2IEwxNTYuNjY4IDEwNy4wMzQgTDE1Mi4zMTIgMTY3LjAwMiBMMTI4LjMzMyAxNjcuMDAyIEwxMjUuNTY0IDE0OC45MjMgTDEyNC4wMTMgMTQ4LjkyMyBDMTE4LjM5MyAxNTUuOTc1IDExMi4zOSAxNjEuMTY3IDEwNS42MzkgMTY0LjU2NyBDOTEuNjQ2IDE3MS42MTUgNjUuMTIgMTcwLjQ5NiA1MC4xIDE2Ni43MTEgQzIxLjc5NiAxNTkuNTc2IDYuOTI0IDEzOS4wMzQgMi4wMzkgMTEwLjU2OSBDLTAuNzU5IDk0LjI2MSAtMC44ODcgNzEuNDY3IDIuOTcyIDU1LjM3MyBDOS44NzggMjYuNTY2IDI5LjUyOSA2LjE4NiA2MC4zOTYgMS4zNzMgQzc2LjkwNSAtMS4yMDIgMTAyLjA2MiAtMC4yOTIgMTE3Ljg2IDUuMjY2IEMxMzkuODQxIDEyLjk5OSAxNTMuNDc4IDI5Ljc1OSAxNTYuMTg2IDU1LjczNCBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICAgIDxnPgogICAgICAgIDxwYXRoIGQ9Ik0xNjUuMTcyIDE2Ni4wMzggTDIyNC4zNzUgNS40NDUgTDI3NS4zNzUgNS40NDUgTDMzNC41NzkgMTY2LjAzOCBMMjk4LjI4NyAxNjYuMDM4IEwyODUuMDcyIDEyOS41NzUgTDIxMy4yMTcgMTI5LjU3NSBMMTk5Ljc1OCAxNjYuMDM4IFogTTI0Ni45NTMgMzQuMzc5IEwyMzQuMDkyIDcyLjQ1OCBMMjIzLjk3MyAxMDAuMTUxIEwyNzQuMzA5IDEwMC4xNTEgTDI2NC4xOTMgNzIuNDY3IEwyNTEuODM0IDM0LjM3OSBaIiBmaWxsPSIjYTEwNzAwIj48L3BhdGg+CiAgICAgICAgPHBhdGggZD0iTTM1MC42NzEgMTY2LjAzOCBMMzUwLjY3MSA1LjQ0NSBMMzg0LjAxIDUuNDQ1IEwzODQuMDEgMTM2LjM3IEw0NjguNjgzIDEzNi4zNyBMNDY4LjY4MyAxNjYuMDM4IFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNOTM0LjMyMiAxNjYuMDM4IEw5MzQuMzIyIDUuNDQ1IEwxMDU2LjAwNCA1LjQ0NSBMMTA1Ni4wMDQgMzUuMTEzIEw5NjcuNjYxIDM1LjExMyBMOTY3LjY2MSA3MC41NCBMMTA1Mi4zMzMgNzAuNTQgTDEwNTIuMzMzIDk5Ljk2NCBMOTY3LjY2MSA5OS45NjQgTDk2Ny42NjEgMTM2LjM3IEwxMDU2LjAwNCAxMzYuMzcgTDEwNTYuMDA0IDE2Ni4wMzggWiIgZmlsbD0iI2ExMDcwMCI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MC41NDcgMi4zNDQgQzc2Ljg5NiAtMC4yMDYgMTAxLjg4OSAwLjY4OSAxMTcuNTM0IDYuMTkzIEMxMzguODg3IDEzLjcwNSAxNTIuMjA0IDI5LjgyOSAxNTUuMTA0IDU0Ljg4MSBMMTIxLjgyNCA1OS4xMDMgQzEyMC40NTcgNTAuOTM5IDExOC40MDMgNDMuODk2IDExMy45MDIgMzguNDk0IEMxMDEuNTk1IDIzLjcyNCA2NC45NjEgMjQuNjAzIDQ5Ljk5IDM0LjIyOCBDNDAuOTcgNDAuMDI3IDM3LjI3MSA0OS4yNDUgMzUuODY5IDYxLjE2NSBDMzQuMTk3IDc1LjM3OSAzMy45NTMgMTA0LjQyMyAzNi45NDkgMTE4LjE4NSBDMzguODc2IDEyNy4wMzQgNDIuOTUgMTM0LjA2NSA1MS43MDQgMTM4LjM0MSBDNjUuODcgMTQ1LjI1OSA5NS43NTMgMTQ0LjY2OCAxMDkuMDk1IDEzNS43NyBDMTE4LjkzIDEyOS4yMSAxMjEuOTg5IDExOC43MzEgMTIxLjk4OSAxMDYuNTA4IEwxMjEuOTg5IDEwNS41MjUgTDczLjE1NyAxMDUuNTI1IEw3My4xNTcgNzguMjU4IEwxNTUuNjg2IDc4LjI1OCBMMTU1LjY4NiAxMDYuOTk4IEwxNTEuMzk4IDE2Ni4wMiBMMTI5LjE3NiAxNjYuMDIgTDEyNi40MDggMTQ3Ljk0MSBMMTIzLjUzOSAxNDcuOTQxIEwxMjMuMjQ0IDE0OC4zMTEgQzExNy43MTMgMTU1LjI1MiAxMTEuODIxIDE2MC4zNTQgMTA1LjE5NyAxNjMuNjkgQzkxLjQ2MyAxNzAuNjA3IDY1LjE2NyAxNjkuNDk1IDUwLjM0MSAxNjUuNzU4IEMyMi40MTQgMTU4LjcxOSA3LjgyNiAxMzguNDg1IDMuMDA4IDExMC40MDMgQzAuMjMyIDk0LjIyNiAwLjEgNzEuNTY3IDMuOTI3IDU1LjYwMiBDMTAuNzQxIDI3LjE4MyAzMC4wNzQgNy4wOTUgNjAuNTQ3IDIuMzQ0IFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNTAyLjYxNCAxNjYuMDM4IEw0NDQuMzY5IDUuNDQ1IEw0ODIuMTE4IDUuNDQ1IEw1MjMuOTY1IDEyOC4yOTQgTDUyOC44MyAxMjguMjk0IEw1NjkuOTQzIDUuNDQ1IEw2MDcuNDQxIDUuNDQ1IEw1NDkuMTk2IDE2Ni4wMzggWiIgZmlsbD0iI2ExMDcwMCI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MjAuMTY1IDEwMy44NTEgTDYyMC4xNjUgNS40NDUgTDY1My4yNTkgNS40NDUgTDY1My4yNTkgOTcuNzA0IEM2NTMuMjU5IDExNC44MTQgNjU1LjM0NCAxMjYuMDc1IDY2MC43MyAxMzMuMTYxIEM2NjYuMTcyIDE0MC4zMTkgNjc0Ljg3NyAxNDMuMTA2IDY4Ny45ODkgMTQzLjEwNiBMNjkyLjk2OSAxNDMuMTA2IEM3MDYuNzg3IDE0My4xMDYgNzE1LjQyMSAxMzkuODUxIDcyMC41OTggMTMyLjQ0OSBDNzI1LjcxIDEyNS4xNCA3MjcuMzUyIDExMy44OTYgNzI3LjM1MiA5Ny43MDQgTDcyNy4zNTIgNS40NDUgTDc2MC42OTEgNS40NDUgTDc2MC42OTEgMTAzLjg1MSBDNzYwLjY5MSAxMjUuNzM1IDc1NS40OTkgMTQxLjkwMiA3NDQuNDY1IDE1Mi41NzMgQzczMy40MjQgMTYzLjI1MSA3MTYuNDczIDE2OC40ODUgNjkyLjk2OSAxNjguNDg1IEw2ODcuOTg5IDE2OC40ODUgQzY0MS4yNDIgMTY4LjQ4NSA2MjAuMTY1IDE0NC4zNTQgNjIwLjE2NSAxMDMuODUxIFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNzgyLjYwNyAxNjcuMDI0IEw3ODIuNjA3IDYuNDMxIEw4NTYuMjk2IDYuNDMxIEM4NzQuNDU2IDYuNDMxIDg4OS4xODIgMTAuMDcyIDg5OS4zNTIgMTcuNDAyIEM5MDkuNDMyIDI0LjY2OCA5MTUuMDI1IDM1LjU2NyA5MTUuMDI1IDUwLjIzIEw5MTUuMDI1IDU5LjExNSBDOTE1LjAyNSA3NC4yOTggOTExLjU4MyA4My40NTEgOTA1LjAxNiA4OS4wNzEgQzg5OC4zOTcgOTQuNzM0IDg4OC40OTUgOTYuOTEgODc1LjcyOCA5OC4wMiBMODc0LjE4OSA5OC4xNTMgTDg3NC4xODkgMTAzLjY0NSBMODc1LjI3MSAxMDMuNjQ1IEM4OTUuMzkzIDExMC4wNiA5MDYuNDY2IDExNS40MDUgOTExLjcwNyAxNDIuMzEyIEM5MTMuMTE0IDE0OS41MzMgOTEzLjg4NiAxNjMuMTg2IDkxNC4wODIgMTY3LjAyNCBMODgyLjA3NiAxNjcuMDI0IEM4ODEuOTA1IDE2Mi42MDQgODgwLjk0NyAxNDQuMDE1IDg3Ni43MDMgMTM0LjkyMSBDODY4Ljc1IDExNy44NzcgODU4LjI2NSAxMDguNzgxIDgzMi4zMTQgMTA4Ljc4MSBMODE1Ljk0NiAxMDguNzgxIEw4MTUuOTQ2IDE2Ny4wMjQgWiBNODE1Ljk0NiAzNi4wOTkgTDgxNS45NDYgODEuODA1IEw4NTguMDA5IDgxLjgwNSBDODY3LjE3OCA4MS44MDUgODczLjIzNyA4MC4xMiA4NzcuMDYxIDc2Ljk1NiBDODgwLjkzIDczLjc1NCA4ODIuNDUzIDY5LjA5MiA4ODIuNDUzIDYzLjIyOCBMODgyLjQ1MyA1NC4xNDIgQzg4Mi40NTMgNDcuODc4IDg4MS4yMTggNDMuMzUyIDg3Ny40NTkgNDAuMzcgQzg3My43NjYgMzcuNDM4IDg2Ny43MzMgMzYuMDk5IDg1OC4wMDkgMzYuMDk5IFoiIGZpbGw9IiNhMTA3MDAiPjwvcGF0aD4KICAgICAgPC9nPgogICAgPC9nPgogIDwvZz4KPG1ldGFkYXRhPjxjMnBhOm1hbmlmZXN0PkFBQVdnbXAxYldJQUFBQWVhblZ0WkdNeWNHRUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lRQUFBQlpjYW5WdFlnQUFBRWRxZFcxa1l6SnRZUUFSQUJDQUFBQ3FBRGliY1FOMWNtNDZZekp3WVRvNE1tWm1ZVGhqWmkxak1USTRMVFExWkRJdFlUTTBaaTFsWlRJMllqaGhZV05pWXpRQUFBQURsMnAxYldJQUFBQXBhblZ0WkdNeVlYTUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lTNWhjM05sY25ScGIyNXpBQUFBQUx4cWRXMWlBQUFBUkdwMWJXUmpZbTl5QUJFQUVJQUFBS29BT0p0eEUyTXljR0V1YVc1bmNtVmthV1Z1ZEM1Mk13QUFBQUFZWXpKemFBWForZVAxWGNES2kwZ0xER3l3aWRrQUFBQndZMkp2Y3FOcFpHTTZabTl5YldGMGJXbHRZV2RsTDNOMlp5dDRiV3hxYVc1emRHRnVZMlZKUkhnc2VHMXdPbWxwWkRvMk16ZzFOR001TXkwMk9EVXpMVFJtTXpJdFlUaGlPQzB5WXpWaU1tVTJOREF3T0dac2NtVnNZWFJwYjI1emFHbHdhSEJoY21WdWRFOW1BQUFCNG1wMWJXSUFBQUJCYW5WdFpHTmliM0lBRVFBUWdBQUFxZ0E0bTNFVFl6SndZUzVoWTNScGIyNXpMbll5QUFBQUFCaGpNbk5vaDl6ck85YmpDeXJ1cVhJWTVRbmxiQUFBQVpsalltOXlvbWRoWTNScGIyNXpncUptWVdOMGFXOXVhMk15Y0dFdWIzQmxibVZrYW5CaGNtRnRaWFJsY25PaGEybHVaM0psWkdsbGJuUnpnYUpqZFhKc2VDMXpaV3htSTJwMWJXSm1QV015Y0dFdVlYTnpaWEowYVc5dWN5OWpNbkJoTG1sdVozSmxaR2xsYm5RdWRqTmthR0Z6YUZnZy95dWlrQXl2SldxWllJYjhYT3haQUNqZ3RTTHovMjdjNVpZcFBMN3laTDJrWm1GamRHbHZibmdkWTI5dExtRnVkR2h5YjNCcFl5NWpiR0YxWkdVdWNISnZkbWxrWldScWNHRnlZVzFsZEdWeWM2RjRIMk52YlM1aGJuUm9jbTl3YVdNdWIzSnBaMmx1TFdOdmJtWnBaR1Z1WTJWbmRXNXJibTkzYm10a1pYTmpjbWx3ZEdsdmJuaG1RMnhoZFdSbElIQnliM1pwWkdWa0lIUm9hWE1nWm1sc1pTQmhkQ0IwYUdVZ2NtVnhkV1Z6ZENCdlppQmhJSFZ6WlhJZ1lXNWtJRzFoZVNCb1lYWmxJR055WldGMFpXUWdiM0lnYlc5a2FXWnBaV1FnZEdobElHWnBiR1VnWTI5dWRHVnVkSE11YlhOdlpuUjNZWEpsUVdkbGJuU2haRzVoYldWbVEyeGhkV1JsY21Gc2JFRmpkR2x2Ym5OSmJtTnNkV1JsWlBVQUFBRElhblZ0WWdBQUFFQnFkVzFrWTJKdmNnQVJBQkNBQUFDcUFEaWJjUk5qTW5CaExtaGhjMmd1WkdGMFlRQUFBQUFZWXpKemFMR0w2djJldVp4ZWtPdDQwb1dueGlNQUFBQ0FZMkp2Y3FWallXeG5abk5vWVRJMU5tTndZV1JNQUFBQUFBQUFBQUFBQUFBQVpHaGhjMmhZSUdNQUpDWEpIVldJbnJnMGdTNlV0LzZFK1hFNXEySzZZeEZkVndWaUxNOFRaRzVoYldWdWFuVnRZbVlnYldGdWFXWmxjM1JxWlhoamJIVnphVzl1YzRHaVpYTjBZWEowR1JuelpteGxibWQwYUJrZUJBQUFBajVxZFcxaUFBQUFKMnAxYldSak1tTnNBQkVBRUlBQUFLb0FPSnR4QTJNeWNHRXVZMnhoYVcwdWRqSUFBQUFDRDJOaWIzS2xZMkZzWjJaemFHRXlOVFpwYzJsbmJtRjBkWEpsZUUxelpXeG1JMnAxYldKbVBTOWpNbkJoTDNWeWJqcGpNbkJoT2pneVptWmhPR05tTFdNeE1qZ3RORFZrTWkxaE16Um1MV1ZsTWpaaU9HRmhZMkpqTkM5ak1uQmhMbk5wWjI1aGRIVnlaV3BwYm5OMFlXNWpaVWxFZUN4NGJYQTZhV2xrT21VM01EVTROemMwTFRBd05ETXROREZtWmkwNE9HVTJMVGsyTURoak1tRmtZV00wTUhKamNtVmhkR1ZrWDJGemMyVnlkR2x2Ym5PRG9tTjFjbXg0TFhObGJHWWphblZ0WW1ZOVl6SndZUzVoYzNObGNuUnBiMjV6TDJNeWNHRXVhVzVuY21Wa2FXVnVkQzUyTTJSb1lYTm9XQ0QvSzZLUURLOGxhcGxnaHZ4YzdGa0FLT0MxSXZQL2J0emxsaWs4dnZKa3ZhSmpkWEpzZUNwelpXeG1JMnAxYldKbVBXTXljR0V1WVhOelpYSjBhVzl1Y3k5ak1uQmhMbUZqZEdsdmJuTXVkakprYUdGemFGZ2c2RFBYWWYrZlRsbVZOVzQ0VGJtUjh4dWprWjJHK3hxZXhEZVlTTjhLb1Z5aVkzVnliSGdwYzJWc1ppTnFkVzFpWmoxak1uQmhMbUZ6YzJWeWRHbHZibk12WXpKd1lTNW9ZWE5vTG1SaGRHRmthR0Z6YUZnZ0lwVTJXNGtHVWF5eTBMQklUWnpDOFIrY1JmRSs2V1BycE0xcVcrQ3JFZHQwWTJ4aGFXMWZaMlZ1WlhKaGRHOXlYMmx1Wm0ralpHNWhiV1Z2UVc1MGFISnZjR2xqSUVacGJHVnpaM1psY25OcGIyNWxNUzR3TGpCcmMzQmxZMVpsY25OcGIyNWxNaTQwTGpBQUFCQTRhblZ0WWdBQUFDaHFkVzFrWXpKamN3QVJBQkNBQUFDcUFEaWJjUU5qTW5CaExuTnBaMjVoZEhWeVpRQUFBQkFJWTJKdmN0S0VXUUlTb2dFbUdDRlpBZ293Z2dJR01JSUJqYUFEQWdFQ0FoUkE1YUFLN3NJNTBMNjRnL29HUWdVOVoxVVRBREFLQmdncWhrak9QUVFEQXpCSk1SY3dGUVlEVlFRS0V3NUJiblJvY205d2FXTXNJRkJDUXpFdU1Dd0dBMVVFQXhNbFFXNTBhSEp2Y0dsaklFTnZiblJsYm5RZ1EzSmxaR1Z1ZEdsaGJITWdVbTl2ZENCRFFUQWVGdzB5TmpBNE1EY3hPRFF6TlRaYUZ3MHlPREE0TURZeE9UUXpOVFphTUVReEZ6QVZCZ05WQkFvVERrRnVkR2h5YjNCcFl5d2dVRUpETVNrd0p3WURWUVFERXlCQmJuUm9jbTl3YVdNZ1EyeGhkV1JsSUVOdmJuUmxiblFnVTJsbmJtbHVaekJaTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEEwSUFCSmg2Q212TFVCZ0ZGTlUwdlVLbE9WdEU2ZGpkMTdMNVN1d1gwTGVtRmlzQk0zZGtkLzNjeWp4RkEzUW81UzQ2ZlgwL2loWTBWWjdtZmI5S0Y3MDN0NU9qV0RCV01BNEdBMVVkRHdFQi93UUVBd0lIZ0RBVkJnTlZIU1VFRGpBTUJnb3JCZ0VFQVlQb1hnSUJNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVV6bEhpQklGT1pGc2orT1BFejVvK25NSFhYTUl3Q2dZSUtvWkl6ajBFQXdNRFp3QXdaQUl3TVhNZEZKNEJldExMVlk3T1J1RTlub3FiYkFaT1puL2FBclh5VHdGQVpmS3JQenhGMnZQb0pOZjErVUNkZzFYR0FqQndYMXpkOVdHcVlrcW1MNVNGcXcxUXlTanIxekpmcEpNOSsxcmREd1NQTE1PUE9qS3VpWGpvVS9wVVVlRzlSd21oWTNCaFpGa05uZ0FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQVBaWVFDSkNtanlDZisyU1R2RUNuNVRLRFN2VXNhU3dGK3pTdGdyODlpQlc4VHEvNUszOTd3NlJrSWdFdkJTRnVzcXlFcVhZZk9yZTNPeWlpTVJRZExsREdjYz08L2MycGE6bWFuaWZlc3Q+PC9tZXRhZGF0YT48L3N2Zz4="
};

/* ---------- shaders ---------- */
const VS=`#version 300 es
in vec3 aPos,aNor,aTan;in vec2 aUv;in float aFlag;
uniform mat4 uM,uVP;
out vec3 wp,wn,wt;out vec2 uv;out float fl;
void main(){vec4 w=uM*vec4(aPos,1.);wp=w.xyz;wn=mat3(uM)*aNor;wt=mat3(uM)*aTan;uv=aUv;fl=aFlag;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;
in vec3 wp,wn,wt;in vec2 uv;in float fl;out vec4 o;
uniform sampler2D uImg,uRamp;
uniform vec3 uCam,uTintC,uEdge,uF0;
uniform vec2 uTexel;
uniform vec3 uLdir;uniform vec2 uFin;uniform float uExposure,uEnvI,uGrain,uCrinkle,uKind,uPattern,uWhere,uPitch,uAngle,uScale,uAmount,uMetal,uGlint,uThr,uTint,uEmboss,uBrush,uRepeat,uGradOn,uCut;
float g(float x,float mu,float s1,float s2){float t=(x-mu)/(x<mu?s1:s2);return exp(-.5*t*t);}
vec3 wl(float l){ // Wyman, Sloan, Shirley 2013 CIE fit
  float x=1.056*g(l,599.8,37.9,31.)+.362*g(l,442.,16.,26.7)-.065*g(l,501.1,20.4,26.2);
  float y=.821*g(l,568.8,46.9,40.5)+.286*g(l,530.9,16.3,31.1);
  float z=1.217*g(l,437.,11.8,36.)+.681*g(l,459.,26.,13.8);
  mat3 M=mat3(3.2406,-.9689,.0557,-1.5372,1.8758,-.2040,-.4986,.0415,1.0570);
  return max(M*vec3(x,y,z),0.);
}
vec3 ramp(float t){float u=1.-abs(1.-2.*fract(t*.5));return textureLod(uRamp,vec2(mix(.002,.998,u),.5),0.).rgb;}
float h1(vec2 c){return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);}
vec3 spectrum0(float s,float d){vec3 a=vec3(0);for(int m=1;m<=4;m++){a+=wl(d*abs(s)/float(m))/float(m);}return a;}
vec3 env(vec3 r){ // procedural studio: gradient sky, three soft boxes, horizon band
  vec3 c=mix(vec3(.01,.012,.015),vec3(.3,.32,.36),smoothstep(-.2,1.,r.y*.5+.5));
  c+=vec3(1.7)*exp(-14.*(1.-dot(r,normalize(vec3(.5,.6,.6)))));
  c+=vec3(1.1)*exp(-10.*(1.-dot(r,normalize(vec3(-.7,.2,.5)))));
  c+=vec3(.9)*exp(-30.*(1.-dot(r,normalize(vec3(0.,-.3,-1.)))));
  c+=vec3(.45)*exp(-60.*r.y*r.y);
  return c*uEnvI;}
vec3 spectrum(float s,float d){return uGradOn>.5?ramp(d*abs(s)/420.):spectrum0(s,d);}
float lumAt(vec2 p){return dot(texture(uImg,clamp(p,0.,1.)).rgb,vec3(.299,.587,.114));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
  vec3 N=normalize(wn);vec3 T=normalize(wt-N*dot(N,wt));vec3 B=cross(N,T);
  vec3 V=normalize(uCam-wp);vec3 L=normalize(uLdir);
  vec2 fu=uRepeat>.5?fract(uv):clamp(uv,0.,1.);
  vec4 tx=textureGrad(uImg,fu,dFdx(uv),dFdy(uv));vec3 bs=tx.rgb;float al=tx.a;
  if(uCut>.5&&fl<1.5&&al<.2)discard;
  float lum=dot(bs,vec3(.299,.587,.114));
  vec3 base=lin(bs);
  if(uEmboss>0.){float gx=lumAt(fu+vec2(uTexel.x*2.,0.))-lumAt(fu-vec2(uTexel.x*2.,0.));float gy=lumAt(fu+vec2(0.,uTexel.y*2.))-lumAt(fu-vec2(0.,uTexel.y*2.));
    N=normalize(N-(T*gx+B*gy)*uEmboss*2.5);}
  // real foil is never flat: broad crinkle plus fine grain
  if(uCrinkle>0.){vec2 cp=uv*5.;vec2 c1=vec2(vn(cp)-.5,vn(cp+17.)-.5);vec2 c2=vec2(vn(uv*180.)-.5,vn(uv*180.+9.)-.5);
    N=normalize(N+T*(c1.x*uCrinkle+c2.x*uCrinkle*.12)+B*(c1.y*uCrinkle+c2.y*uCrinkle*.12));}
  float m=1.;
  if(uWhere<.5)m=1.;
  else if(uWhere<1.5)m=smoothstep(uThr-.08,uThr+.08,lum);
  else if(uWhere<2.5)m=1.-smoothstep(uThr-.08,uThr+.08,lum);
  else m=smoothstep(.06,.18,distance(bs,uEdge)*(.3+uThr));
  m=max(m,min(fl,1.));
  float ndv=max(dot(N,V),0.);float fr=pow(1.-ndv,5.);
  vec3 R=reflect(-V,N);
  // the printed art, lit by the studio
  vec3 Hl=normalize(L+V);
  vec3 lit=base*(.55+.45*max(dot(N,L),0.)+.25*env(N).x*.4)*(1.+(uGrain>0.?(vn(uv*700.)-.5)*uGrain:0.));
  vec3 fin=vec3(uFin.x*pow(max(dot(N,Hl),0.),uFin.y))+env(R)*uFin.x*.6*(.04+.9*fr)*step(40.,uFin.y);
  vec3 col=lit;
  if(uKind<.5){ // diffraction foil
    float a=radians(uAngle);vec2 gl2=vec2(cos(a),sin(a));vec2 cell=vec2(0.);float fk=0.;
    vec3 gd;
    if(uPattern<.5){gd=T*gl2.x+B*gl2.y;}
    else if(uPattern<1.5){vec2 r=uv-.5;vec3 rad=normalize(T*r.x+B*r.y+1e-4);vec3 tg=cross(N,rad);gd=normalize(tg*cos(a)+rad*sin(a));}
    else if(uPattern<2.5){cell=floor(uv*uScale);float r=h1(cell)*6.2831;gd=T*cos(r)+B*sin(r);fk=h1(cell+7.3);}
    else{gd=T*gl2.x+B*gl2.y;}
    float d=uPitch*(uPattern>1.5&&uPattern<2.5?(.75+.5*fk):1.);
    vec3 Ns=N;
    if(uPattern>1.5&&uPattern<2.5){Ns=normalize(N+T*(h1(cell+1.7)-.5)*.6+B*(h1(cell+4.1)-.5)*.6);}
    vec3 Hh=normalize(L+V);float sg=dot(L+V,gd);
    vec3 f=(spectrum(sg-.035,d)+2.*spectrum(sg,d)+spectrum(sg+.035,d))*.25; // finite source width softens the bands
    if(uPattern>2.5){vec3 g2=cross(N,gd);float s2=dot(L+V,g2);f=.6*(f+(spectrum(s2-.035,d*1.15)+2.*spectrum(s2,d*1.15)+spectrum(s2+.035,d*1.15))*.25);}
    f=lin(clamp(f,0.,1.))*2.2;
    if(uPattern>1.5&&uPattern<2.5){float lit2=pow(max(dot(Ns,Hh),0.),24.);f*=(uScale<20.?.35:.06)+4.*lit2;f+=uGlint*pow(max(dot(Ns,Hh),0.),mix(200.,900.,fk))*8.;}
    else f+=uGlint*pow(max(dot(N,Hh),0.),120.)*1.5;
    float fl2=dot(f,vec3(.3,.59,.11));f=mix(f,fl2*lin(uTintC)*1.8,uTint);
    vec3 under=lit*(1.-uMetal*m);
    vec3 coat=env(R)*(.03+.9*fr)*.5; // clear lacquer sheen
    col=under+(f*uAmount+coat)*m+coat*(1.-m)*.4;
  } else if(uKind<1.5){ // metal
    vec3 Nm=N;
    if(uBrush>0.){Nm=normalize(N+B*(vn(vec2(uv.y*140.,2.))-.5)*uBrush*1.1+B*(vn(vec2(uv.y*520.,5.))-.5)*uBrush*.5);}
    vec3 Rm=reflect(-V,Nm);vec3 e=env(Rm);
    vec3 F0=lin(uF0);if(uGradOn>.5){float tt=dot(Rm,normalize(vec3(.35,.55,.75)))*.5+.5+(uv.x+uv.y-1.)*.3;F0=lin(ramp(tt*1.8));}vec3 Fm=F0+(1.-F0)*pow(1.-max(dot(Nm,V),0.),5.);
    vec3 metal=Fm*e*(.5+.35*lum);
    metal+=uGlint*pow(max(dot(Nm,normalize(L+V)),0.),140.)*Fm*3.;
    vec3 coat=env(R)*.03;
    col=mix(lit,metal,m*uAmount)+coat*m;
  } else { // pearl / thin film
    vec3 f=lin(clamp(spectrum((1.-ndv)*1.8+.35,1100.),0.,1.))*1.2;
    vec3 pearl=mix(vec3(.75),f,.65)*(.4+.6*pow(1.-ndv,1.3))+env(R)*(.04+.7*fr)*.6;
    col=mix(lit,pearl,m*uAmount*.9);
  }
  col+=fin*(1.-m);
  // soft rim light from behind: reads the edge of the object
  col+=vec3(.5)*pow(1.-ndv,3.)*.06;
  col=pow(aces(col*uExposure),vec3(1./2.2));
  o=vec4(col,(uCut>.5&&fl<1.5)?smoothstep(.2,.7,al):1.);
}`;

/* ---------- matrices (column-major) ---------- */
const mmul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
function persp(f,a,n,z){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])}
const DIST=4.1;
/* ---------- materials ---------- */
const MATS=[
 {id:'holo',crinkle:0.05,name:'Holographic',kind:0,pattern:0,rainbow:1400,angle:35,size:26,shine:.5,amount:.65,metal:.35},
 {id:'prism',crinkle:0.02,name:'Prismatic',kind:0,pattern:2,rainbow:1700,angle:0,size:9,shine:.25,amount:.8,metal:.45},
 {id:'glitter',name:'Glitter',kind:0,pattern:2,rainbow:1500,angle:0,size:60,shine:1,amount:.3,tint:.6,metal:.5},
 {id:'rings',crinkle:0.05,name:'Rings',kind:0,pattern:1,rainbow:1600,angle:0,size:26,shine:.4,amount:.9,metal:.35},
 {id:'weave',crinkle:0.05,name:'Weave',kind:0,pattern:3,rainbow:1300,angle:30,size:26,shine:.4,amount:.9,metal:.35},
 {id:'pearl',name:'Pearl',kind:2,pattern:0,rainbow:1400,angle:0,size:26,shine:.3,amount:.9,metal:0},
 {id:'gold',crinkle:0.03,name:'Gold',kind:1,f0:[1,.78,.35],brush:.12,shine:.4,amount:1},
 {id:'silver',crinkle:0.03,name:'Silver',kind:1,f0:[.95,.96,.98],brush:.14,shine:.4,amount:1},
 {id:'copper',crinkle:0.03,name:'Copper',kind:1,f0:[.96,.6,.46],brush:.12,shine:.4,amount:1},
 {id:'chrome',name:'Chrome',kind:1,f0:[.95,.97,1],brush:0,shine:.6,amount:1},
 {id:'red',crinkle:0.03,name:'Deep Red',kind:1,f0:[.8,.07,.02],brush:.06,shine:.5,amount:1}
];
const SHAPES=[
 {id:'card',name:'Card',svg:'<svg width="34" height="34" viewBox="0 0 34 34"><path d="M6 9h22l-3 16H3z" fill="none" stroke="currentColor" stroke-width="2"/></svg>'},
 {id:'disc',name:'Disc',svg:'<svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="17" cy="15" rx="12" ry="9"/><path d="M5 15v4c0 5 5 8 12 8s12-3 12-8v-4"/></svg>'},
 {id:'cube',name:'Cube',svg:'<svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 4l12 6v14l-12 6-12-6V10zM5 10l12 6 12-6M17 16v14"/></svg>'},
 {id:'ball',name:'Ball',svg:'<svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2"><circle cx="17" cy="17" r="12"/><path d="M6 14c6 4 16 4 22 0"/></svg>'},
 {id:'cut',name:'Outline',only:'upload',svg:'<svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M17 4l4 8 9 1-6.500 6.500L25 29l-8-4.500L9 29l1.500-9.500L4 13l9-1z"/></svg>'},
 {id:'ring',name:'Ring',svg:'<svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="17" cy="17" rx="13" ry="12"/><ellipse cx="17" cy="17" rx="5" ry="4"/></svg>'}
];
const WHERE=[['All',0],['Art',3],['Light',1],['Dark',2]];
/* ---------- templates (artwork drawn from brand settings) ---------- */
let LW,LR; // wordmark images
function wm(x,img,cx,y,w,align='left'){const h=w*169.711/1056.987;x.drawImage(img,align==='center'?cx-w/2:cx,y,w,h);return h}
function wrap(x,text,px,py,maxW,lh){const words=text.split(/\s+/);let line='',y=py;for(const w of words){const t=line?line+' '+w:w;if(x.measureText(t).width>maxW&&line){x.fillText(line,px,y);line=w;y+=lh}else line=t}x.fillText(line,px,y);return y}
function fill(x,w,h,c){x.fillStyle=c;x.fillRect(0,0,w,h)}
function dots(x,w,h,cx,cy,R,step,color){x.fillStyle=color;for(let gx=-R;gx<=R;gx+=step)for(let gy=-R;gy<=R;gy+=step){const d=Math.hypot(gx,gy);if(d>R)continue;const r=Math.max(.8,step*.42*(1-d/R));x.beginPath();x.arc(cx+gx,cy+gy,r,0,7);x.fill()}}
const B=BRAND_SETTINGS;
const TPLS=[
 {id:'card',name:'Card',w:1050,h:600,shape:'card',mat:'gold',where:3,t:['Nom Prénom','Direction créative'],draw(x,w,h,t,s){fill(x,w,h,B.red);wm(x,LW,0,64,300);
   x.fillStyle='#fff';x.fillRect(64,h-200,w-128,2);x.font='700 54px Archivo';x.textBaseline='alphabetic';x.fillText(t,64,h-112);x.font='600 20px Archivo';x.letterSpacing='3px';x.fillText(s.toUpperCase(),64,h-64);x.letterSpacing='0px'}},
 {id:'seal',name:'Seal',w:900,h:900,shape:'disc',mat:'silver',where:3,t:['GALVURE','Branding studio · Building visual capital'],draw(x,w,h,t,s){fill(x,w,h,B.ink);x.strokeStyle='#fff';x.lineWidth=6;x.beginPath();x.arc(450,450,400,0,7);x.stroke();x.lineWidth=2;x.beginPath();x.arc(450,450,260,0,7);x.stroke();
   wm(x,LW,450,418,420,'center');x.fillStyle='#fff';x.font='700 26px Archivo';x.textAlign='center';x.letterSpacing='5px';
   const txt=(s.toUpperCase()+'  ·  ').repeat(4),n=txt.length;for(let i=0;i<n;i++){const a=-Math.PI/2+i/n*Math.PI*2;x.save();x.translate(450+Math.cos(a)*330,450+Math.sin(a)*330);x.rotate(a+Math.PI/2);x.fillText(txt[i],0,0);x.restore()}x.textAlign='left';x.letterSpacing='0px'}},
 {id:'label',name:'Label',w:900,h:600,shape:'card',mat:'holo',where:2,t:['Votre métier.','Notre expertise visuelle.'],draw(x,w,h,t,s){fill(x,w,h,'#fff');wm(x,LR,56,56,300);x.fillStyle=B.ink;x.font='700 58px Archivo';x.fillText(t,56,h-170);x.fillStyle=B.red;x.font='700 36px Archivo';x.fillText(s,56,h-110);x.fillRect(56,h-70,w-112,3)}},
 {id:'cover',name:'Cover',w:840,h:1050,shape:'card',mat:'gold',where:3,t:['La qualité doit aussi se voir.','Branding studio'],draw(x,w,h,t,s){fill(x,w,h,B.red);dots(x,w,h,w*.62,300,260,26,B.ink);wm(x,LW,56,56,300);x.fillStyle='#fff';x.font='600 18px Archivo';x.letterSpacing='3px';x.fillText(s.toUpperCase(),56,h-440);x.letterSpacing='0px';x.font='700 92px Archivo';wrap(x,t,56,h-350,w-112,92)}},
 {id:'trading',name:'Collector',w:750,h:1050,shape:'card',mat:'holo',where:1,t:['GALVURE','Édition 01'],draw(x,w,h,t,s){fill(x,w,h,B.ink);x.strokeStyle='#fff';x.lineWidth=4;x.strokeRect(28,28,w-56,h-56);x.fillStyle=B.red;x.fillRect(60,120,w-120,560);dots(x,w,h,w/2,400,250,20,'#fff');
   wm(x,LW,w/2,50,260,'center');x.fillStyle='#fff';x.font='700 60px Archivo';x.textAlign='center';x.fillText(t,w/2,780);x.font='600 22px Archivo';x.letterSpacing='4px';x.fillText(s.toUpperCase(),w/2,830);x.letterSpacing='0px';x.fillRect(60,880,w-120,3);x.font='400 20px Archivo';x.fillText('01 / 99',w/2,940);x.textAlign='left'}},
 {id:'cube',name:'Box',w:800,h:800,shape:'cube',mat:'silver',where:3,t:['GALVURE','Branding studio'],draw(x,w,h,t,s){fill(x,w,h,B.red);wm(x,LW,400,340,560,'center');x.fillStyle='#fff';x.font='600 26px Archivo';x.textAlign='center';x.letterSpacing='5px';x.fillText(s.toUpperCase(),400,560);x.textAlign='left';x.letterSpacing='0px'}},
 {id:'ball',name:'Ornament',w:800,h:800,shape:'ball',mat:'chrome',where:3,t:['GALVURE','2026'],draw(x,w,h,t,s){fill(x,w,h,B.red);wm(x,LW,400,330,520,'center');x.fillStyle='#fff';x.font='600 28px Archivo';x.textAlign='center';x.letterSpacing='6px';x.fillText(s.toUpperCase(),400,540);x.textAlign='left';x.letterSpacing='0px'}},
 {id:'ring',name:'Ring',w:1280,h:1000,shape:'ring',mat:'copper',where:3,t:['GALVURE','Building visual capital'],draw(x,w,h,t,s){fill(x,w,h,B.red);wm(x,LW,640,400,760,'center');x.fillStyle='#fff';x.fillRect(120,300,w-240,3);x.fillRect(120,h-300,w-240,3);x.font='600 34px Archivo';x.textAlign='center';x.letterSpacing='8px';x.fillText(s.toUpperCase(),640,640);x.textAlign='left';x.letterSpacing='0px'}}
];

/* ---------- geometry (interleaved: pos3 nor3 tan3 uv2 flag1) ---------- */
function Mesh(){return{v:[],i:[],n:0}}
function pv(M,p,n,t,u,f){M.v.push(p[0],p[1],p[2],n[0],n[1],n[2],t[0],t[1],t[2],u[0],u[1],f);return M.n++}
const nz=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function face(M,c,u,v,flag,kx=1,ky=1){ // u,v half-vectors, outward normal = u x v
  const n=nz(cr(u,v)),t=nz(u);const k=[];
  for(const [su,sv] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    k.push(pv(M,[c[0]+su*u[0]+sv*v[0],c[1]+su*u[1]+sv*v[1],c[2]+su*u[2]+sv*v[2]],n,t,[.5+su*.5*kx,.5-sv*.5*ky],flag))}
  M.i.push(k[0],k[1],k[2],k[0],k[2],k[3])}
function fit(ar){return ar>=1?[1,ar]:[1/ar,1]} // art uv scale so the art keeps its shape inside a square/circle
function buildCard(ar){const M=Mesh(),w=ar>=1?1:ar,h=ar>=1?1/ar:1,d=.035*S.depth;
  face(M,[0,0,d],[w,0,0],[0,h,0],0);face(M,[0,0,-d],[-w,0,0],[0,h,0],1);
  face(M,[w,0,0],[0,0,-d],[0,h,0],1);face(M,[-w,0,0],[0,0,d],[0,h,0],1);
  face(M,[0,h,0],[w,0,0],[0,0,-d],1);face(M,[0,-h,0],[w,0,0],[0,0,d],1);return M}
function buildCube(ar){const M=Mesh(),s=.8,[kx,ky]=fit(ar);
  face(M,[0,0,s],[s,0,0],[0,s,0],0,kx,ky);face(M,[0,0,-s],[-s,0,0],[0,s,0],0,kx,ky);
  face(M,[s,0,0],[0,0,-s],[0,s,0],0,kx,ky);face(M,[-s,0,0],[0,0,s],[0,s,0],0,kx,ky);
  face(M,[0,s,0],[s,0,0],[0,0,-s],0,kx,ky);face(M,[0,-s,0],[s,0,0],[0,0,s],0,kx,ky);return M}
function buildDisc(ar){const M=Mesh(),hh=.09*S.depth,SG=120,[kx,ky]=fit(ar);
  const cap=(z,flag,nzv)=>{const c=pv(M,[0,0,z],[0,0,nzv],[1,0,0],[.5,.5],flag);const st=M.n;
    for(let j=0;j<=SG;j++){const a=j/SG*Math.PI*2,x=Math.cos(a),y=Math.sin(a);pv(M,[x,y,z],[0,0,nzv],[1,0,0],[.5+x*.5*kx,.5-y*.5*ky],flag)}
    for(let j=0;j<SG;j++)M.i.push(c,st+j,st+j+1)};
  cap(hh,0,1);cap(-hh,1,-1);
  const st=M.n;for(let j=0;j<=SG;j++){const a=j/SG*Math.PI*2,x=Math.cos(a),y=Math.sin(a);
    pv(M,[x,y,hh],[x,y,0],[-y,x,0],[0,0],1);pv(M,[x,y,-hh],[x,y,0],[-y,x,0],[0,0],1)}
  for(let j=0;j<SG;j++){const a=st+j*2;M.i.push(a,a+1,a+2,a+1,a+3,a+2)}return M}
function buildBall(ar){ // the art wraps the front like a printed decal (spherical, not flat-projected); the rest of the ball is the art's edge colour
  const M=Mesh(),R=64,C=128,sp=2.0,sx=ar>=1?sp:sp*ar,sy=ar>=1?sp/ar:sp;
  for(let i=0;i<=R;i++){const th=i/R*Math.PI;for(let j=0;j<=C;j++){const ph=(j/C*2-1)*Math.PI;
    const p=[Math.sin(th)*Math.sin(ph),Math.cos(th),Math.sin(th)*Math.cos(ph)];
    pv(M,p,p,[Math.cos(ph),0,-Math.sin(ph)],[.5+ph/sx,.5-(Math.PI/2-th)/sy],0)}}
  for(let i=0;i<R;i++)for(let j=0;j<C;j++){const a=i*(C+1)+j,b=a+C+1;M.i.push(a,b,a+1,a+1,b,b+1)}return M}
function buildRing(){const M=Mesh(),R=.74,r=.26,A=128,B=48;
  for(let i=0;i<=A;i++){const u=i/A*Math.PI*2;for(let j=0;j<=B;j++){const v=j/B*Math.PI*2;
    const n=[Math.cos(v)*Math.cos(u),Math.cos(v)*Math.sin(u),Math.sin(v)];
    pv(M,[(R+r*Math.cos(v))*Math.cos(u),(R+r*Math.cos(v))*Math.sin(u),r*Math.sin(v)],n,[-Math.sin(u),Math.cos(u),0],[i/A*2,j/B],0)}}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;M.i.push(a,a+1,b,a+1,b+1,b)}return M}
const BUILD={card:buildCard,disc:buildDisc,cube:buildCube,ball:buildBall,ring:buildRing,cut:()=>buildCut()};
let vao=null,vbo,ibo,icount=0;
function setMesh(M){if(vao){gl.deleteVertexArray(vao);gl.deleteBuffer(vbo);gl.deleteBuffer(ibo)}
  vao=gl.createVertexArray();gl.bindVertexArray(vao);vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(M.v),gl.STATIC_DRAW);
  ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(M.i),gl.STATIC_DRAW);icount=M.i.length;
  const L=[['aPos',3],['aNor',3],['aTan',3],['aUv',2],['aFlag',1]];let off=0;
  for(const [n,s] of L){const l=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,48,off*4);off+=s}}

function cornerKey(d,W,H){const pts=[[0,0],[W-4,0],[0,H-4],[W-4,H-4]],cols=[];
  for(const [px,py] of pts){let r=0,g=0,b=0,n=0;for(let y=py;y<py+4;y++)for(let x=px;x<px+4;x++){const i=(y*W+x)*4;if(d[i+3]>200){r+=d[i];g+=d[i+1];b+=d[i+2];n++}}if(n)cols.push([r/n,g/n,b/n])}
  if(!cols.length)return null;let spread=0;for(const a of cols)for(const b of cols)spread=Math.max(spread,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
  return{key:cols.reduce((s,c)=>[s[0]+c[0]/cols.length,s[1]+c[1]/cols.length,s[2]+c[2]/cols.length],[0,0,0]),spread}}
function analyse(c){const W=c.width,H=c.height,d=c.getContext('2d').getImageData(0,0,W,H).data;let tr=0,n=0;for(let i=3;i<d.length;i+=16){n++;if(d[i]<250)tr++}
  const ck=W>8&&H>8?cornerKey(d,W,H):null;return{hasAlpha:tr>n*.005,uniform:!!ck&&ck.spread<40}}
function bleed(d,W,H,passes){const have=new Uint8Array(W*H);for(let p=0;p<W*H;p++)have[p]=d[p*4+3]>40?1:0;
  for(let n=0;n<passes;n++){const nx=have.slice();let any=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=y*W+x;if(have[p])continue;let r=0,g=0,b=0,c=0;
      for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=W)continue;const q=yy*W+xx;if(have[q]){const i=q*4;r+=d[i];g+=d[i+1];b+=d[i+2];c++}}}
      if(c){const i=p*4;d[i]=r/c;d[i+1]=g/c;d[i+2]=b/c;nx[p]=1;any=1}}
    have.set(nx);if(!any)break}}
function processObj(o){
  const raw=o.raw,W=raw.width,H=raw.height,id=raw.getContext('2d').getImageData(0,0,W,H),d=id.data;
  if(o.opts.rm){const ck=cornerKey(d,W,H);if(ck){const t0=10+o.opts.tol*150,t2=t0*t0,k=ck.key,seen=new Uint8Array(W*H),st=new Int32Array(W*H);let sp=0;
    const ok=p=>{const i=p*4;if(d[i+3]<10)return true;const a=d[i]-k[0],b=d[i+1]-k[1],c=d[i+2]-k[2];return a*a+b*b+c*c<=t2};
    const add=p=>{if(!seen[p]&&ok(p)){seen[p]=1;st[sp++]=p}};
    for(let x=0;x<W;x++){add(x);add((H-1)*W+x)}for(let y=0;y<H;y++){add(y*W);add(y*W+W-1)}
    while(sp){const p=st[--sp],x=p%W,y=(p-x)/W;if(x>0)add(p-1);if(x<W-1)add(p+1);if(y>0)add(p-W);if(y<H-1)add(p+W)}
    for(let p=0;p<W*H;p++)if(seen[p])d[p*4+3]=0}}
  let x0=W,y0=H,x1=-1,y1=-1;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)throw new Error('Nothing is visible in that file. Try turning Remove background off.');
  const w=x1-x0+1,h=y1-y0+1,cut=document.createElement('canvas');cut.width=w;cut.height=h;const cx=cut.getContext('2d'),cd=cx.createImageData(w,h);
  for(let y=0;y<h;y++){const s=((y+y0)*W+x0)*4;cd.data.set(d.subarray(s,s+w*4),y*w*4)}
  bleed(cd.data,w,h,6);cx.putImageData(cd,0,0);o.cut=cut;
  // rectangle version: composite over a backdrop that contrasts with the art
  let lum=0,n=0;for(let i=0;i<cd.data.length;i+=16)if(cd.data[i+3]>200){lum+=cd.data[i]*.299+cd.data[i+1]*.587+cd.data[i+2]*.114;n++}
  const rect=document.createElement('canvas');rect.width=W;rect.height=H;const rx=rect.getContext('2d');rx.fillStyle=n&&lum/n>150?'#0B0D10':'#ffffff';rx.fillRect(0,0,W,H);rx.drawImage(raw,0,0);o.rect=rect;
  // alpha grid for the outline tracer (1 empty cell all round so every loop closes)
  const k=GMAX/Math.max(w,h),gw=Math.max(2,Math.round(w*k)),gh=Math.max(2,Math.round(h*k)),gc=document.createElement('canvas');gc.width=gw;gc.height=gh;
  const gx=gc.getContext('2d');gx.imageSmoothingEnabled=true;gx.imageSmoothingQuality='high';gx.drawImage(cut,0,0,gw,gh);
  const gd=gx.getImageData(0,0,gw,gh).data,GW=gw+2,GH=gh+2,A=new Float32Array(GW*GH);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)A[(y+1)*GW+x+1]=gd[(y*gw+x)*4+3]/255;
  o.grid={A,GW,GH,gw,gh};o.loops=traceLoops(A,GW,GH);
  if(!o.loops.length)throw new Error('Could not find an outline in that file.')}
function traceLoops(A,GW,GH){const iso=.5,val=(x,y)=>A[y*GW+x],pos=new Map(),adj=new Map();
  const ek=(x,y,v)=>{const k=(y*GW+x)*2+v;if(!pos.has(k)){if(v===0){const a=val(x,y),b=val(x+1,y);pos.set(k,[x+(iso-a)/(b-a),y])}else{const a=val(x,y),b=val(x,y+1);pos.set(k,[x,y+(iso-a)/(b-a)])}}return k};
  const link=(a,b)=>{(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a)};
  for(let y=0;y<GH-1;y++)for(let x=0;x<GW-1;x++){
    const c=(val(x,y)>=iso?8:0)|(val(x+1,y)>=iso?4:0)|(val(x+1,y+1)>=iso?2:0)|(val(x,y+1)>=iso?1:0);if(c===0||c===15)continue;
    const T=()=>ek(x,y,0),R=()=>ek(x+1,y,1),Bm=()=>ek(x,y+1,0),L=()=>ek(x,y,1);
    switch(c){case 1:case 14:link(L(),Bm());break;case 2:case 13:link(Bm(),R());break;case 3:case 12:link(L(),R());break;case 4:case 11:link(T(),R());break;
      case 6:case 9:link(T(),Bm());break;case 7:case 8:link(T(),L());break;case 5:link(T(),R());link(L(),Bm());break;case 10:link(T(),L());link(Bm(),R());break}}
  const used=new Set(),loops=[];
  for(const k0 of adj.keys()){if(used.has(k0))continue;const pts=[];let prev=-1,cur=k0,guard=0;
    do{used.add(cur);pts.push(pos.get(cur));const nb=adj.get(cur);if(!nb||nb.length<2)break;const nx=nb[0]===prev?nb[1]:nb[0];prev=cur;cur=nx}while(cur!==k0&&!used.has(cur)&&++guard<1e6);
    if(pts.length<8)continue;
    // orient so the outward normal (ty,-tx) points to empty space
    let vote=0;const n=pts.length;for(let s=0;s<8;s++){const i=Math.floor(s*n/8),a=pts[i],b=pts[(i+1)%n];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
      const qx=Math.round(a[0]+ty*1.5),qy=Math.round(a[1]-tx*1.5);vote+=(qx>=0&&qy>=0&&qx<GW&&qy<GH&&val(qx,qy)>=iso)?1:-1}
    if(vote>0)pts.reverse();
    // light smoothing (2 passes) then thin out nearly coincident points
    let q=pts;for(let pass=0;pass<2;pass++){const m=q.length;q=q.map((p,i)=>{const a=q[(i+m-1)%m],b=q[(i+1)%m];return[a[0]*.25+p[0]*.5+b[0]*.25,a[1]*.25+p[1]*.5+b[1]*.25]})}
    const out=[q[0]];for(let i=1;i<q.length;i++){const l=out[out.length-1];if(Math.hypot(q[i][0]-l[0],q[i][1]-l[1])>=1.4)out.push(q[i])}
    if(out.length>=6)loops.push(out)}
  return loops}
function buildCut(){const o=CUR,M=Mesh(),ar=o.cut.width/o.cut.height,w=ar>=1?1:ar,h=ar>=1?1/ar:1,d=.07*S.depth,{gw,gh}=o.grid;
  face(M,[0,0,d],[w,0,0],[0,h,0],0);
  {const k=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>pv(M,[a*w,b*h,-d],[0,0,-1],[1,0,0],[.5+a*.5,.5-b*.5],0));M.i.push(k[0],k[1],k[2],k[0],k[2],k[3])} // back face: same footprint as the front
  const wx=gx=>((gx-.5)/gw-.5)*2*w,wy=gy=>(.5-(gy-.5)/gh)*2*h;
  for(const L of o.loops){const n=L.length,sn=[];
    for(let i=0;i<n;i++){const a=L[i],b=L[(i+1)%n];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;sn.push([tx/l,ty/l])}
    const vn=(i,own)=>{const p=sn[(i+n-1)%n],c=sn[i];if(p[0]*c[0]+p[1]*c[1]<.82)return own;const x=p[0]+c[0],y=p[1]+c[1],l=Math.hypot(x,y)||1;return[x/l,y/l]};
    for(let i=0;i<n;i++){const j=(i+1)%n,a=L[i],b=L[j],t0=vn(i,sn[i]),t1=vn(j,sn[i]);
      const ends=[[a,t0,sn[i]],[b,t1,sn[i]]],ix=[];
      for(const [g,t,own] of ends){const nG=[t[1],-t[0]]; // outward normal in grid space
        const nW=[nG[0],-nG[1]],ul=Math.hypot(nW[0],nW[1])||1,uv=[(g[0]-nG[0]*2-.5)/gw,(g[1]-nG[1]*2-.5)/gh];
        for(const z of [d,-d])ix.push(pv(M,[wx(g[0]),wy(g[1]),z],[nW[0]/ul,nW[1]/ul,0],[0,0,1],uv,2))}
      M.i.push(ix[0],ix[1],ix[3],ix[0],ix[3],ix[2])}}
  return M}

let belowCv=null;
/* ---------- Foil core: WebGL renderer on its own canvas, art + mesh cache, own-object library ---------- */
const D2R=Math.PI/180,MAXTEX=1536,GMAX=420,AA_CUT=true;
const GLC=document.createElement('canvas');
let gl=null,pr=null,tex=null,rampTex=null,UL={},S=null,CUR=null,edge=[0,0,0],glErr=null;
const U=n=>UL[n]??(UL[n]=gl.getUniformLocation(pr,n));
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src});
function shd(t,src){const x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error('Shader error: '+gl.getShaderInfoLog(x));return x}
function glInit(){if(pr)return;
  gl=GLC.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl){glErr='This browser has no WebGL 2. Use a current Chrome, Edge, Firefox or Safari.';throw new Error(glErr)}
  pr=gl.createProgram();gl.attachShader(pr,shd(gl.VERTEX_SHADER,VS));gl.attachShader(pr,shd(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U('uImg'),0);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
  gl.uniform1i(U('uRamp'),1);rampTex=gl.createTexture();gl.enable(gl.DEPTH_TEST)}
const FINISH={matte:[.02,6],satin:[.09,40],gloss:[.3,220],soft:[.01,3],paper:[.015,5],pearl:[.18,90]};
const GRAIN={paper:.22,soft:.06};
const matOf=s=>MATS.find(m=>m.id===s.mat)||MATS[0];
function applyMat(st){const m=matOf(st);if(m.f0)st.f0='#'+m.f0.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
  st.amount=m.amount;st.shine=m.shine;st.angle=m.angle||0;st.crinkle=m.crinkle||0;st.brush=m.brush||0;st.tint=m.tint||0;if(m.kind!==1){st.size=m.size;st.rainbow=m.rainbow}}
function pickTplState(st,id){const t=TPLS.find(q=>q.id===id)||TPLS[0];st.tpl=t.id;st.own=null;st.title=t.t[0];st.sub=t.t[1];st.shape=t.shape;st.mat=t.mat;st.where=t.where;applyMat(st)}
function initialState(){const st={tpl:'card',own:null,title:'',sub:'',shape:'card',mat:'gold',where:3,amount:1,shine:.4,size:26,rainbow:1400,relief:0,angle:35,crinkle:0,brush:0,tint:0,tintc:'#a10700',thr:.5,finish:'satin',
  depth:1,objsize:.9,lightaz:28,lightel:33,exposure:1.05,envi:1,swaycyc:1,swayamt:1,f0:'#ffc759',gradOn:0,grad:['#6a6cff','#2fe0ff','#5dff8a','#f4ff5a'],yaw:0,pitch:0};
  pickTplState(st,'card');return st}
/* ---- own objects (logo, PNG, SVG, JPG, PDF, AI, TIFF ... through the shell's MEDIA loader) ---- */
const LIB=[];let libHook=()=>{};const uid=()=>Math.random().toString(36).slice(2,9);
const ownOf=st=>st.tpl==='upload'?LIB.find(o=>o.id===st.own)||null:null;
const readyOf=o=>!!o&&(!!o.live||(!!o.rect&&!!o.cut&&!!o.loops));
const canCut=st=>{const o=ownOf(st);return !!o&&!o.live};
function mediaToCanvas(m){const src=m.at(0),iw=m.w||src.videoWidth||src.width,ih=m.h||src.videoHeight||src.height;if(!iw||!ih)throw new Error('That file has no picture in it.');
  const k=Math.min(1,MAXTEX/Math.max(iw,ih)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(iw*k));c.height=Math.max(1,Math.round(ih*k));c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c}
function selectOwn(o,st){if(st.tpl!=='upload')st.mat='holo';st.tpl='upload';st.own=o.id;st.shape=o.live?(st.shape==='cut'?'card':st.shape):'cut';st.where=0;applyMat(st)}
function persistLib(){const arr=LIB.filter(o=>o.data).map(o=>({id:o.id,name:o.name,opts:o.opts,data:o.data}));while(arr.length&&!store.set('objects',arr))arr.shift();if(!arr.length)store.set('objects',[])}
async function restoreLib(){try{for(const it of store.get('objects',[])){const i=await loadImg(it.data),c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);
  LIB.push({id:it.id||uid(),name:it.name,raw:c,opts:it.opts,data:it.data,dirty:true,ver:0})}}catch(e){}libHook()}
async function addMedia(m,st,api){
  const live=m.kind==='video'||m.kind==='anim',raw=mediaToCanvas(m),a=analyse(raw);
  let o=m.pages>1?LIB.find(q=>q.srcName===m.name&&q.pages===m.pages):null;
  if(o){o.raw=raw;o.dirty=true;o.ver++;o.data=raw.toDataURL('image/png')}
  else{o={id:uid(),name:(m.name||'File').replace(/\.[^.]+$/,'').slice(0,16)||'File',raw,opts:{rm:!live&&!a.hasAlpha&&a.uniform,tol:.25},live:live?m:null,srcName:m.name,pages:m.pages||0,dirty:true,ver:0};
    LIB.push(o);if(LIB.length>8)LIB.shift();if(!live)o.data=raw.toDataURL('image/png')}
  if(live&&m.dur>0)api.setLoop(Math.min(60,Math.max(1,m.dur)));
  selectOwn(o,st);persistLib();libHook();api.changed('own');
  say(live?(m.kind==='video'?'Video':'GIF')+' loaded: it plays on the object (card, disc, cube, ball or ring).':o.opts.rm?o.name+': plain background removed. Turn it off in Your own 3D object if it cut too much.':!a.hasAlpha?o.name+' has no transparency, so it is a solid block. Use Remove background to cut the shape out.':o.name+' is now a 3D object. Drag to turn it.')}
/* ---- art, mesh and textures: rebuilt only when the inputs change ---- */
let artKey="",meshKey="",rampKey="",curAR=1,SHP="card";
function makeArt(ready,o,shape,st){
  if(ready)return shape==='cut'?o.cut:o.rect;
  const t=TPLS.find(q=>q.id===st.tpl)||TPLS[0],c=document.createElement('canvas');c.width=t.w;c.height=t.h;const x=c.getContext('2d');x.textBaseline='alphabetic';
  t.draw(x,t.w,t.h,st.title||' ',st.sub||' ');return c}
function uploadTex(art){const w=art.width,h=art.height;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform2f(U('uTexel'),1/w,1/h)}
function edgeOf(art){const t=document.createElement('canvas');t.width=t.height=48;const x=t.getContext('2d');x.drawImage(art,0,0,48,48);const d=x.getImageData(0,0,48,48).data;let r=0,g=0,b=0,n=0;
  for(let i=0;i<48;i++)for(const [px,py] of [[i,0],[i,47],[0,i],[47,i]]){const k=(py*48+px)*4;r+=d[k];g+=d[k+1];b+=d[k+2];n++}return[r/n/255,g/n/255,b/n/255]}
function buildRamp(grad){const n=grad.length,cols=grad.map(hex),a=new Uint8Array(256*4);
  for(let i=0;i<256;i++){const t=i/255*(n-1),k=Math.min(n-2,Math.floor(t)),u=t-k;for(let c=0;c<3;c++)a[i*4+c]=Math.round(255*(cols[k][c]+(cols[k+1][c]-cols[k][c])*u));a[i*4+3]=255}
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rampTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,a);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0)}
function ensure(st,t){S=st;glInit();
  const o=ownOf(st);
  if(o&&!o.live&&o.dirty){o.dirty=false;try{processObj(o)}catch(e){if(o.opts.rm){o.opts.rm=false;try{processObj(o)}catch(_){}}say(e.message,1)}}
  const ready=readyOf(o);let shape=st.shape;if(shape==='cut'&&!(ready&&!o.live))shape='card';SHP=shape;CUR=ready&&!o.live?o:null;
  const key=ready?'o'+o.id+'.'+o.ver+'.'+(shape==='cut'?'c':'r'):'t'+st.tpl+'|'+st.title+'|'+st.sub+'|'+(LW?1:0);
  let art=null;if(st.useBelow&&st._in){if(shape==='cut')shape='card';SHP=shape;CUR=null;const I=st._in,k2='in'+(I.sig||'')+'|'+I.width+'x'+I.height;
    if(k2!==artKey){const sc=Math.min(1,MAXTEX/Math.max(I.width,I.height)),b=belowCv||(belowCv=document.createElement('canvas'));b.width=Math.max(1,Math.round(I.width*sc));b.height=Math.max(1,Math.round(I.height*sc));const bx=b.getContext('2d');bx.clearRect(0,0,b.width,b.height);bx.drawImage(I,0,0,b.width,b.height);
      uploadTex(b);edge=edgeOf(b);curAR=b.width/b.height;artKey=k2}}else{
  if(ready&&o.live){const f=o.frame||(o.frame=document.createElement('canvas'));f.width=o.raw.width;f.height=o.raw.height;f.getContext('2d').drawImage(o.live.at(t),0,0,f.width,f.height);art=f}
  else if(key!==artKey)art=makeArt(ready,o,shape,st);
  if(art){uploadTex(art);if(key!==artKey){edge=edgeOf(art);curAR=art.width/art.height}artKey=key}}
  const mk=shape+'|'+curAR.toFixed(4)+'|'+st.depth+'|'+(shape==='cut'?o.id+'.'+o.ver:'');
  if(mk!==meshKey){setMesh(BUILD[shape](curAR));meshKey=mk}
  const rk=st.grad.join();if(rk!==rampKey){buildRamp(st.grad);rampKey=rk}}
function draw(yw,pt,W,Hh){
  if(GLC.width!==W)GLC.width=W;if(GLC.height!==Hh)GLC.height=Hh;
  gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const m=matOf(S),M=mmul(rotX(pt),rotY(yw)),dist=DIST/S.objsize*Math.max(1,Hh/W),V=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,-dist,1]);
  const VP=mmul(persp(.62,W/Hh,.5,20),V);
  gl.uniformMatrix4fv(U('uM'),false,M);gl.uniformMatrix4fv(U('uVP'),false,VP);gl.uniform3f(U('uCam'),0,0,dist);
  gl.uniform1f(U('uKind'),m.kind);gl.uniform1f(U('uPattern'),m.pattern||0);gl.uniform1f(U('uWhere'),S.where);
  gl.uniform1f(U('uPitch'),S.rainbow);gl.uniform1f(U('uAngle'),S.angle);gl.uniform1f(U('uScale'),S.size);
  gl.uniform1f(U('uAmount'),S.amount);gl.uniform1f(U('uMetal'),m.metal||0);gl.uniform1f(U('uGlint'),S.shine);
  gl.uniform1f(U('uThr'),S.thr);gl.uniform1f(U('uTint'),S.tint);gl.uniform3fv(U('uTintC'),hex(S.tintc));gl.uniform3fv(U('uEdge'),edge);
  gl.uniform3fv(U('uF0'),S.f0?hex(S.f0):(m.f0||[1,1,1]));gl.uniform1f(U('uEmboss'),S.relief);gl.uniform1f(U('uBrush'),S.brush);gl.uniform1f(U('uCrinkle'),S.crinkle);
  {const az=S.lightaz*Math.PI/180,el=S.lightel*Math.PI/180;gl.uniform3f(U('uLdir'),Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))}
  gl.uniform2fv(U('uFin'),FINISH[S.finish]);gl.uniform1f(U('uGrain'),GRAIN[S.finish]||0);gl.uniform1f(U('uExposure'),S.exposure);gl.uniform1f(U('uEnvI'),S.envi);
  gl.uniform1f(U('uRepeat'),SHP==='ring'?1:0);gl.uniform1f(U('uGradOn'),S.gradOn?1:0);gl.uniform1f(U('uCut'),SHP==='cut'?1:0);
  if(SHP==='cut'&&AA_CUT)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);else gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,icount,gl.UNSIGNED_INT,0)}
function render(c,W,Hh,st,t){
  try{ensure(st,t)}catch(e){if(!render.w){render.w=1;say(glErr||('Foil Lab: '+(e&&e.message||e)),1)}return}
  let yw=st.yaw*D2R,pt=st.pitch*D2R;
  if(!TL.kf.length){const p=2*Math.PI*Math.max(1,Math.round(st.swaycyc))*t/LOOP;yw+=Math.sin(p)*.6*st.swayamt;pt+=-.08+Math.sin(2*p+1)*.12*st.swayamt}   // loop-safe sway; with keyframes the pose is exact
  draw(yw,pt,W,Hh);c.getContext('2d').drawImage(GLC,0,0,W,Hh)}
/* ---- own-object panel parts ---- */
function objThumb(o,size=96){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d');x.fillStyle='#0B0D10';x.fillRect(0,0,size,size);
  const src=o.cut||o.raw,k=Math.min((size-14)/src.width,(size-14)/src.height);x.drawImage(src,(size-src.width*k)/2,(size-src.height*k)/2,src.width*k,src.height*k);return c}
function libUI(d,st,api){d.innerHTML='<div class="tiles mine" data-r="tiles"></div><p class="note" data-r="hint">Drop a file on the preview or tap Add. Transparent PNG and SVG keep their outline and become a solid object you can cover in foil. A video or GIF plays on a card, disc, cube, ball or ring.</p>';
  const box=d.querySelector('[data-r=tiles]'),hint=d.querySelector('[data-r=hint]');
  function paint(){box.innerHTML='';LIB.forEach((o,i)=>{const b=H('div','tile');b.setAttribute('role','button');b.tabIndex=0;b.style.setProperty('--i',i);b.setAttribute('aria-label',o.name);b.dataset.id=o.id;
    const x=H('button','x','×');x.type='button';x.title='Remove';x.setAttribute('aria-label','Remove '+o.name);
    x.onclick=ev=>{ev.stopPropagation();LIB.splice(i,1);if(st.own===o.id)pickTplState(st,'card');persistLib();paint();api.changed('own')};
    const th=objThumb(o);th.className='th';b.append(x,th,H('em','',o.name));const go=()=>{try{if(!o.live&&o.dirty){processObj(o);o.dirty=false}}catch(e){say(e.message,1);return}selectOwn(o,st);api.changed('own')};
    b.onclick=go;b.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();go()}};box.appendChild(b)});sync()}
  function sync(){[...box.children].forEach(b=>b.setAttribute('aria-pressed',st.tpl==='upload'&&st.own===b.dataset.id));box.hidden=!LIB.length;hint.hidden=LIB.length>0&&st.tpl==='upload'}
  libHook=paint;paint();return{sync}}
function optUI(d,st,api){d.innerHTML='<div class="card"><div class="oname" data-r="name"></div><div class="chips"><button class="chip" data-r="rm" type="button" aria-pressed="false">Remove background</button></div>'
  +'<div class="sr" data-r="tolrow"><label>Colour range<output data-r="tolout"></output></label><input type="range" data-r="tol" min="0" max="1" step="0.01" aria-label="Colour range"></div>'
  +'<p class="note" style="margin:6px 0 0">Thickness and size are in Scene. The Outline tile in Scene switches between the cut-out and a plain card.</p></div>';
  const q=r=>d.querySelector('[data-r='+r+']');let tm;
  const redo=o=>{o.dirty=true;o.ver++;persistLib();api.changed('own')};
  q('rm').onclick=()=>{const o=ownOf(st);if(!o||o.live)return;o.opts.rm=!o.opts.rm;redo(o)};
  q('tol').oninput=e=>{const o=ownOf(st);if(!o||o.live)return;o.opts.tol=+e.target.value;q('tolout').textContent=Math.round(o.opts.tol*100)+'%';clearTimeout(tm);tm=setTimeout(()=>redo(o),120)};
  return{sync(){const o=ownOf(st);d.hidden=!o;if(!o)return;const size=o.cut?o.cut.width+'×'+o.cut.height:o.raw.width+'×'+o.raw.height;
    q('name').textContent=o.name+' · '+size+' px'+(o.live?' · '+(o.live.kind==='video'?'video':'GIF')+' on the object':st.shape==='cut'?' · 3D outline':' · plain card');
    q('rm').hidden=!!o.live;q('tolrow').hidden=!!o.live||!o.opts.rm;q('rm').setAttribute('aria-pressed',o.opts.rm);q('tol').value=o.opts.tol;q('tolout').textContent=Math.round(o.opts.tol*100)+'%'}}}
function redrawThumbs(){TPLS.forEach(t=>{const c=document.querySelector('.tile[data-id="'+t.id+'"] canvas.th');if(c)tplThumb(t,c.getContext('2d'),120,120)})}
function tplThumb(t,x,w,h){const a=document.createElement('canvas');a.width=t.w;a.height=t.h;try{t.draw(a.getContext('2d'),t.w,t.h,t.t[0],t.t[1])}catch(e){}
  x.fillStyle='#0B0D10';x.fillRect(0,0,w,h);const k=Math.min(w/t.w,h/t.h);x.drawImage(a,(w-t.w*k)/2,(h-t.h*k)/2,t.w*k,t.h*k)}
async function loadLogos(){[LW,LR]=await Promise.all([loadImg(B.logoWhite),loadImg(B.logoRed)])}
const kindOf=s=>matOf(s).kind,patOf=s=>matOf(s).pattern||0;
const view={vy:0,vp:0,last:0};
return{TPLS,MATS,WHERE,SHAPES,render,initialState,applyMat,pickTplState,libUI,optUI,addMedia,restoreLib,loadLogos,redrawThumbs,tplThumb,canCut,ownOf,kindOf,patOf,view,get LW(){return LW}};

})();
const FX=FOILX;const {TPLS,MATS,WHERE,SHAPES}=FX;
const clampPitch=v=>Math.max(-68.75,Math.min(68.75,v));
const FOILKEYS=['mat','amount','shine','size','rainbow','angle','crinkle','brush','relief','tint','tintc','f0','finish','gradOn','grad'];
const sw={holo:'conic-gradient(from 20deg,#ff5bd0,#6a6cff,#2fe0ff,#5dff8a,#f4ff5a,#ff9a4a,#ff5bd0)',prism:'linear-gradient(135deg,#6a6cff 0 25%,#2fe0ff 0 45%,#f4ff5a 0 62%,#ff5bd0 0 80%,#5dff8a 0)',
 glitter:'radial-gradient(circle at 20% 30%,#fff 0 2px,transparent 3px),radial-gradient(circle at 70% 25%,#fff 0 2px,transparent 3px),radial-gradient(circle at 45% 70%,#fff 0 2px,transparent 3px),radial-gradient(circle at 82% 78%,#fff 0 2px,transparent 3px),conic-gradient(#ff5bd0,#2fe0ff,#f4ff5a,#ff5bd0)',
 rings:'repeating-radial-gradient(circle at 50% 50%,#ff5bd0 0 6px,#6a6cff 0 12px,#2fe0ff 0 18px,#5dff8a 0 24px,#f4ff5a 0 30px)',
 weave:'repeating-linear-gradient(45deg,rgba(255,255,255,.5) 0 3px,transparent 0 9px),repeating-linear-gradient(-45deg,rgba(255,255,255,.5) 0 3px,transparent 0 9px),conic-gradient(#2fe0ff,#ff5bd0,#f4ff5a,#2fe0ff)',
 pearl:'radial-gradient(circle at 35% 30%,#fff 0,#f6e9ff 25%,#bfe9ff 55%,#ffd9ec 80%)',gold:'linear-gradient(135deg,#6e4f10,#f6d776 30%,#b8892a 52%,#fff0a8 72%,#8a6416)',
 silver:'linear-gradient(135deg,#7d8590,#f4f6f8 30%,#aab1b9 52%,#fff 72%,#8d949c)',copper:'linear-gradient(135deg,#6a2e1d,#f0a283 30%,#b4603f 52%,#ffc8ac 72%,#7c3a24)',
 chrome:'linear-gradient(180deg,#e9f0f7 0 40%,#161a1f 50%,#c9d3de 51% 100%)',red:'linear-gradient(135deg,#4a0400,#d0180d 35%,#A10700 55%,#ff6a5d 75%,#5f0500)'};
const fin={matte:'radial-gradient(circle at 40% 35%,#c4281c,#7a0600)',satin:'radial-gradient(circle at 38% 32%,#f0a09a 0 10%,#c4281c 35%,#6a0500)',gloss:'radial-gradient(circle at 35% 30%,#fff 0 7%,#d83a2e 22%,#5a0400 80%)',
 soft:'radial-gradient(circle at 40% 35%,#9a1a10,#5e0a05)',paper:'repeating-linear-gradient(0deg,#b0160b 0 2px,#a81208 0 4px)',pearl:'radial-gradient(circle at 35% 30%,#fff2 0,#d03c32 30%,#6a0500),linear-gradient(135deg,#ffd6e4,#cfe8ff)'};
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show});
const metalOn=s=>FX.kindOf(s)===1&&!s.gradOn;
const TOOL={
  id:'foil-lab', name:'Foil Lab', filePrefix:'GALVURE_FOIL_',
  loopSeconds:6, hint:'Drag to turn',
  state:FX.initialState(),
  pose:['yaw','pitch','objsize','lightaz','lightel','amount','shine','rainbow','exposure'],
  zoomKey:'objsize',
  presetTitle:'My foils', presetNoun:'foil',
  presetKeys:FOILKEYS,
  resetKeys:['yaw','pitch'],
  tabs:[
    {id:'design',label:'Design',sections:[
      {title:'Template',controls:[
        {type:'tiles',key:'tpl',cols:4,onPick:(it,S)=>FX.pickTplState(S,it.id),items:TPLS.map(t=>({id:t.id,label:t.name,draw:(x,w,h)=>FX.tplThumb(t,x,w,h)}))},
        {type:'text',key:'title',label:'Main text',max:40,show:S=>S.tpl!=='upload'},
        {type:'text',key:'sub',label:'Second line',max:48,show:S=>S.tpl!=='upload'}]},
      {title:'Your own 3D object',hint:'logo, PNG, SVG, JPG, PDF, AI, video',controls:[
        {type:'html',html:'',mount:(d,S,api)=>FX.libUI(d,S,api)},
        {type:'file',label:'Add a logo, picture, vector or video',onmedia:(m,S,api)=>FX.addMedia(m,S,api)},
        {type:'html',html:'',mount:(d,S,api)=>FX.optUI(d,S,api)}]}]},
    {id:'foil',label:'Foil',sections:[
      {title:'Foil',controls:[{type:'tiles',key:'mat',cols:4,onPick:(it,S)=>FX.applyMat(S),items:MATS.map(m=>({id:m.id,label:m.name,css:sw[m.id]}))}]},
      {title:'Foil colours',hint:'works on every foil',controls:[
        {type:'chips',key:'gradOn',items:[['Original',0],['Custom gradient',1]]},
        {type:'gradient',key:'grad',show:S=>!!S.gradOn}]},
      {title:'Foil on',controls:[{type:'chips',key:'where',items:WHERE},sl('amount','Foil amount',0,1.5,.01),sl('shine','Shine',0,1,.01)]},
      {title:'More foil settings',fold:true,controls:[
        sl('rainbow','Colour band width',600,3000,10,S=>FX.kindOf(S)!==1),
        sl('angle','Groove angle',0,180,1,S=>FX.kindOf(S)===0&&FX.patOf(S)!==2),
        sl('size','Sparkle size',4,90,1,S=>FX.kindOf(S)===0&&FX.patOf(S)===2),
        sl('crinkle','Crinkle',0,.3,.005),
        sl('brush','Brushed lines',0,.4,.01,S=>FX.kindOf(S)===1),
        sl('relief','Relief from the art',0,1,.01),
        sl('tint','Tint',0,1,.01,S=>FX.kindOf(S)===0),
        sl('thr','Art threshold',0,1,.01,S=>S.where!==0),
        {type:'color',key:'f0',label:'Metal colour',show:metalOn},
        {type:'color',key:'tintc',label:'Tint colour',show:S=>FX.kindOf(S)===0}]}]},
    {id:'scene',label:'Scene',sections:[
      {title:'Shape',controls:[{type:'tiles',key:'shape',cols:4,items:SHAPES.map(s=>({id:s.id,label:s.name,svg:s.svg,show:s.id==='cut'?(S=>FX.canCut(S)):undefined}))}]},
      {title:'Size and thickness',controls:[sl('objsize','Size',.6,1.5,.01),sl('depth','Thickness',.3,3,.05),sl('yaw','Turn',-720,720,1),sl('pitch','Tilt',-68,68,1)]},
      {title:'Finish',controls:[{type:'tiles',key:'finish',cols:4,items:Object.keys(FINISH_NAMES()).map(f=>({id:f,label:FINISH_NAMES()[f],css:fin[f]}))}]},
      {title:'Background',controls:[{type:'background'}]},
      {title:'Light and sway',fold:true,controls:[
        sl('lightaz','Light direction',-180,180,1),sl('lightel','Light height',5,85,1),sl('exposure','Brightness',.5,2,.01),sl('envi','Reflections',0,2,.01),
        sl('swaycyc','Sway cycles per loop',1,4,1),sl('swayamt','Sway amount',0,1.5,.01)]}]}
  ],
  motions:[
    ['Spin 360°',(c,D,mk)=>[mk(0,{},'linear'),mk(D,{yaw:c.yaw+360})]],
    ['Sway',(c,D,mk)=>[mk(0,{yaw:c.yaw-31.5}),mk(D/2,{yaw:c.yaw+31.5}),mk(D,{yaw:c.yaw-31.5})]],
    ['Push in',(c,D,mk)=>[mk(0,{objsize:.65,yaw:c.yaw-23}),mk(D,{objsize:1.1,yaw:c.yaw+17})]]],
  drag(dx,dy,S){const k=.4584;S.yaw+=dx*k;S.pitch=clampPitch(S.pitch+dy*k);FX.view.vy=dx*k;FX.view.vp=dy*k;FX.view.last=performance.now()},
  tick(dt,S,drag){const v=FX.view;
    if(drag){if(performance.now()-v.last>80){v.vy=v.vp=0}return}
    if(TL.kf.length){v.vy=v.vp=0;return}
    if(Math.abs(v.vy)<.01&&Math.abs(v.vp)<.01)return;
    const f=dt*60;S.yaw+=v.vy*f;S.pitch=clampPitch(S.pitch+v.vp*f);const d=Math.pow(.94,f);v.vy*=d;v.vp*=d;refresh()},
  onChange(key,S){
    if((key==='title'||key==='sub')&&!S[key])S[key]=' ';
    if(key==='f0'&&FX.kindOf(S)!==1){const h=S.f0;S.mat='silver';FX.applyMat(S);S.f0=h}
    if(key==='tintc'&&!S.tint)S.tint=.8},
  reset(S){FX.view.vy=FX.view.vp=0},
  async init(S,api){try{await FX.loadLogos()}catch(e){api.say('The GALVURE logos could not be loaded.',1)}FX.redrawThumbs();await FX.restoreLib()},
  async onFile(file,S,api){try{api.say('Reading '+file.name+'…');await FX.addMedia(await MEDIA.load(file),S,api)}catch(e){api.say(e&&e.message||String(e),1)}},
  async beforeFrame(t,S){const o=FX.ownOf(S);if(o&&o.live&&o.live.kind==='video')await o.live.seek(t)},
  async recordStart(S){const o=FX.ownOf(S);if(o&&o.live&&o.live.kind==='video')await o.live.start()},
  afterExport(S){const o=FX.ownOf(S);if(o&&o.live&&o.live.kind==='video')o.live.stop()},
  render(c,W,H2,S,t){FX.render(c,W,H2,S,t)}
};
function FINISH_NAMES(){return{matte:'Matte',satin:'Satin',gloss:'Gloss',soft:'Soft',paper:'Paper',pearl:'Pearl'}}

return {TOOL,FX:FOILX};
})(PX('foil'));
const LCX=(function(S){
const LOGO_W='PD94bWwgdmVyc2lvbj0iMS4wIj8+PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTA1Ni45ODcgMTY5LjcxMSIgeG1sbnM6YzJwYT0iaHR0cDovL2MycGEub3JnL21hbmlmZXN0Ij4KICA8ZGVmcz4KICA8L2RlZnM+CiAgPHRpdGxlPkdhbHZ1cmUgLSBXb3JkTWFyayBXaGl0ZTwvdGl0bGU+CiAgPGcgaWQ9IkxheWVyXzEiIGRhdGEtbmFtZT0iTGF5ZXIgMSI+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgPC9nPgogICAgPC9nPgogICAgPGc+CiAgICAgIDxnPgogICAgICAgIDxnPgogICAgICAgICAgPGc+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICA8L2c+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8ZyBvcGFjaXR5PSIwIj4KICAgICAgICA8Zz4KICAgICAgICAgIDxnPgogICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik0xNjMuNzYyIDE2Ny4wMiBMMjIzLjY5IDQuNDYzIEwyNzYuMDYgNC40NjMgTDMzNS45ODggMTY3LjAyIEwyOTcuNTk4IDE2Ny4wMiBMMjg0LjM4MyAxMzAuNTU3IEwyMTMuOTAyIDEzMC41NTcgTDIwMC40NDIgMTY3LjAyIFogTTI0Ny42NTggMzUuMzYyIEwyMzUuMDE5IDcyLjc4MyBMMjI1LjM3OSA5OS4xNjkgTDI3Mi45MDQgOTkuMTY5IEwyNjMuMjY0IDcyLjc4NyBMMjUxLjEyIDM1LjM2MiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMzQ5LjY4OCAxNjcuMDIgTDM0OS42ODggNC40NjMgTDM4NC45OTIgNC40NjMgTDM4NC45OTIgMTM1LjM4NyBMNDY5LjY2NSAxMzUuMzg3IEw0NjkuNjY1IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNTAxLjkzOCAxNjcuMDIgTDQ0Mi45ODEgNC40NjMgTDQ4Mi44MzUgNC40NjMgTDUyNC42ODIgMTI3LjMxMSBMNTI4LjEzNiAxMjcuMzExIEw1NjkuMjQ5IDQuNDYzIEw2MDguODU2IDQuNDYzIEw1NDkuODk4IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNjE5LjE5NiAxMDMuODUxIEw2MTkuMTk2IDQuNDYzIEw2NTQuMjU1IDQuNDYzIEw2NTQuMjU1IDk3LjcwNCBDNjU0LjI1NSAxMzEuNDQzIDY2Mi4zOTUgMTQyLjEyNCA2ODguMDAyIDE0Mi4xMjQgTDY5Mi45ODIgMTQyLjEyNCBDNzE5Ljk3OSAxNDIuMTI0IDcyNi4zODMgMTI5LjYzIDcyNi4zODMgOTcuNzA0IEw3MjYuMzgzIDQuNDYzIEw3NjEuNjg3IDQuNDYzIEw3NjEuNjg3IDEwMy44NTEgQzc2MS42ODcgMTQ4LjE3MSA3NDAuNTIxIDE2OS40NjggNjkyLjk4MiAxNjkuNDY4IEM2OTIuOTgyIDE2OS40NjggNjkxLjAwNSAxNjkuNDY4IDY5MC40NDEgMTY5LjQ2OCBDNjkwLjAxNSAxNjkuNDY4IDY4OC4wMDIgMTY5LjQ2OCA2ODguMDAyIDE2OS40NjggQzY0MC43MTMgMTY5LjQ2OCA2MTkuMTk2IDE0NC44OTcgNjE5LjE5NiAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik03ODEuNjM4IDE2OC4wMDcgTDc4MS42MzggNS40NDkgTDg1Ni4zMSA1LjQ0OSBDODkzLjA0MSA1LjQ0OSA5MTYuMDIxIDIwLjI3MyA5MTYuMDIxIDUwLjIzIEw5MTYuMDIxIDU5LjExNSBDOTE2LjAyMSA5MC4wNjkgOTAxLjgxMSA5Ni43MzkgODc1LjgyNyA5OC45OTkgTDg3NS4xODYgOTkuMDU0IEw4NzUuMTg2IDEwMi42NjIgTDg3NS40MzcgMTAyLjY2MiBDODk1LjgzMyAxMDkuMTU2IDkwNy4zMzQgMTE0LjY1MyA5MTIuNjg1IDE0Mi4xMjQgQzkxNC4zNDIgMTUwLjYzIDkxNS4xMjcgMTY4LjAwNyA5MTUuMTI3IDE2OC4wMDcgTDg4MS4xNCAxNjguMDA3IEM4ODEuMTQgMTY4LjAwNyA4ODAuNTYyIDE0NS40ODQgODc1LjgyNyAxMzUuMzM2IEM4NjguMDM0IDExOC42MzggODU3Ljg5NyAxMDkuNzY0IDgzMi4zMjcgMTA5Ljc2NCBMODE2Ljk0MiAxMDkuNzY0IEw4MTYuOTQyIDE2OC4wMDcgWiBNODE2Ljk0MiAzNy4wODIgTDgxNi45NDIgODAuODIyIEw4NTguMDIzIDgwLjgyMiBDODc1Ljg3NSA4MC44MjIgODgxLjQ4NCA3NC4zNTcgODgxLjQ4NCA2My4yMjggTDg4MS40ODQgNTQuMTQyIEM4ODEuNDg0IDQyLjIxNSA4NzYuOTggMzcuMDgyIDg1OC4wMjMgMzcuMDgyIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik05MzMuMzM5IDE2Ny4wMiBMOTMzLjMzOSA0LjQ2MyBMMTA1Ni45ODcgNC40NjMgTDEwNTYuOTg3IDM2LjA5NiBMOTY4LjY0MyAzNi4wOTYgTDk2OC42NDMgNjkuNTU4IEwxMDUzLjMxNiA2OS41NTggTDEwNTMuMzE2IDEwMC45NDYgTDk2OC42NDMgMTAwLjk0NiBMOTY4LjY0MyAxMzUuMzg3IEwxMDU2Ljk4NyAxMzUuMzg3IEwxMDU2Ljk4NyAxNjcuMDIgWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgICAgICAgIDwvZz4KICAgICAgICAgICAgPC9nPgogICAgICAgICAgICA8cGF0aCBkPSJNMTU2LjE4NiA1NS43MzQgTDEyMS4wMDcgNjAuMTk3IEMxMTkuNjcgNTEuODIzIDExNy42OTIgNDQuNTc4IDExMy4xNDcgMzkuMTIzIEMxMDEuMjMzIDI0LjgyNSA2NS4xNyAyNS42MzcgNTAuNTIyIDM1LjA1NCBDNDEuNzY5IDQwLjY4MiAzOC4yMTMgNDkuNjUyIDM2Ljg0NSA2MS4yNzkgQzM1LjE4NiA3NS4zODYgMzQuOTM2IDEwNC4zMiAzNy45MDkgMTE3Ljk3NiBDMzkuNzcyIDEyNi41MzEgNDMuNjUxIDEzMy4zMTQgNTIuMTM1IDEzNy40NTggQzY2LjAwOSAxNDQuMjMzIDk1LjUyNCAxNDMuNjQxIDEwOC41NSAxMzQuOTUzIEMxMTguMDkxIDEyOC41ODkgMTIxLjAwNyAxMTguMzk4IDEyMS4wMDcgMTA2LjUwOCBMNzIuMTc0IDEwNi41MDggTDcyLjE3NCA3Ny4yNzYgTDE1Ni42NjggNzcuMjc2IEwxNTYuNjY4IDEwNy4wMzQgTDE1Mi4zMTIgMTY3LjAwMiBMMTI4LjMzMyAxNjcuMDAyIEwxMjUuNTY0IDE0OC45MjMgTDEyNC4wMTMgMTQ4LjkyMyBDMTE4LjM5MyAxNTUuOTc1IDExMi4zOSAxNjEuMTY3IDEwNS42MzkgMTY0LjU2NyBDOTEuNjQ2IDE3MS42MTUgNjUuMTIgMTcwLjQ5NiA1MC4xIDE2Ni43MTEgQzIxLjc5NiAxNTkuNTc2IDYuOTI0IDEzOS4wMzQgMi4wMzkgMTEwLjU2OSBDLTAuNzU5IDk0LjI2MSAtMC44ODcgNzEuNDY3IDIuOTcyIDU1LjM3MyBDOS44NzggMjYuNTY2IDI5LjUyOSA2LjE4NiA2MC4zOTYgMS4zNzMgQzc2LjkwNSAtMS4yMDIgMTAyLjA2MiAtMC4yOTIgMTE3Ljg2IDUuMjY2IEMxMzkuODQxIDEyLjk5OSAxNTMuNDc4IDI5Ljc1OSAxNTYuMTg2IDU1LjczNCBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICAgIDxnPgogICAgICAgIDxwYXRoIGQ9Ik0xNjUuMTcyIDE2Ni4wMzggTDIyNC4zNzUgNS40NDUgTDI3NS4zNzUgNS40NDUgTDMzNC41NzkgMTY2LjAzOCBMMjk4LjI4NyAxNjYuMDM4IEwyODUuMDcyIDEyOS41NzUgTDIxMy4yMTcgMTI5LjU3NSBMMTk5Ljc1OCAxNjYuMDM4IFogTTI0Ni45NTMgMzQuMzc5IEwyMzQuMDkyIDcyLjQ1OCBMMjIzLjk3MyAxMDAuMTUxIEwyNzQuMzA5IDEwMC4xNTEgTDI2NC4xOTMgNzIuNDY3IEwyNTEuODM0IDM0LjM3OSBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgPHBhdGggZD0iTTM1MC42NzEgMTY2LjAzOCBMMzUwLjY3MSA1LjQ0NSBMMzg0LjAxIDUuNDQ1IEwzODQuMDEgMTM2LjM3IEw0NjguNjgzIDEzNi4zNyBMNDY4LjY4MyAxNjYuMDM4IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNOTM0LjMyMiAxNjYuMDM4IEw5MzQuMzIyIDUuNDQ1IEwxMDU2LjAwNCA1LjQ0NSBMMTA1Ni4wMDQgMzUuMTEzIEw5NjcuNjYxIDM1LjExMyBMOTY3LjY2MSA3MC41NCBMMTA1Mi4zMzMgNzAuNTQgTDEwNTIuMzMzIDk5Ljk2NCBMOTY3LjY2MSA5OS45NjQgTDk2Ny42NjEgMTM2LjM3IEwxMDU2LjAwNCAxMzYuMzcgTDEwNTYuMDA0IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MC41NDcgMi4zNDQgQzc2Ljg5NiAtMC4yMDYgMTAxLjg4OSAwLjY4OSAxMTcuNTM0IDYuMTkzIEMxMzguODg3IDEzLjcwNSAxNTIuMjA0IDI5LjgyOSAxNTUuMTA0IDU0Ljg4MSBMMTIxLjgyNCA1OS4xMDMgQzEyMC40NTcgNTAuOTM5IDExOC40MDMgNDMuODk2IDExMy45MDIgMzguNDk0IEMxMDEuNTk1IDIzLjcyNCA2NC45NjEgMjQuNjAzIDQ5Ljk5IDM0LjIyOCBDNDAuOTcgNDAuMDI3IDM3LjI3MSA0OS4yNDUgMzUuODY5IDYxLjE2NSBDMzQuMTk3IDc1LjM3OSAzMy45NTMgMTA0LjQyMyAzNi45NDkgMTE4LjE4NSBDMzguODc2IDEyNy4wMzQgNDIuOTUgMTM0LjA2NSA1MS43MDQgMTM4LjM0MSBDNjUuODcgMTQ1LjI1OSA5NS43NTMgMTQ0LjY2OCAxMDkuMDk1IDEzNS43NyBDMTE4LjkzIDEyOS4yMSAxMjEuOTg5IDExOC43MzEgMTIxLjk4OSAxMDYuNTA4IEwxMjEuOTg5IDEwNS41MjUgTDczLjE1NyAxMDUuNTI1IEw3My4xNTcgNzguMjU4IEwxNTUuNjg2IDc4LjI1OCBMMTU1LjY4NiAxMDYuOTk4IEwxNTEuMzk4IDE2Ni4wMiBMMTI5LjE3NiAxNjYuMDIgTDEyNi40MDggMTQ3Ljk0MSBMMTIzLjUzOSAxNDcuOTQxIEwxMjMuMjQ0IDE0OC4zMTEgQzExNy43MTMgMTU1LjI1MiAxMTEuODIxIDE2MC4zNTQgMTA1LjE5NyAxNjMuNjkgQzkxLjQ2MyAxNzAuNjA3IDY1LjE2NyAxNjkuNDk1IDUwLjM0MSAxNjUuNzU4IEMyMi40MTQgMTU4LjcxOSA3LjgyNiAxMzguNDg1IDMuMDA4IDExMC40MDMgQzAuMjMyIDk0LjIyNiAwLjEgNzEuNTY3IDMuOTI3IDU1LjYwMiBDMTAuNzQxIDI3LjE4MyAzMC4wNzQgNy4wOTUgNjAuNTQ3IDIuMzQ0IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNTAyLjYxNCAxNjYuMDM4IEw0NDQuMzY5IDUuNDQ1IEw0ODIuMTE4IDUuNDQ1IEw1MjMuOTY1IDEyOC4yOTQgTDUyOC44MyAxMjguMjk0IEw1NjkuOTQzIDUuNDQ1IEw2MDcuNDQxIDUuNDQ1IEw1NDkuMTk2IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MjAuMTY1IDEwMy44NTEgTDYyMC4xNjUgNS40NDUgTDY1My4yNTkgNS40NDUgTDY1My4yNTkgOTcuNzA0IEM2NTMuMjU5IDExNC44MTQgNjU1LjM0NCAxMjYuMDc1IDY2MC43MyAxMzMuMTYxIEM2NjYuMTcyIDE0MC4zMTkgNjc0Ljg3NyAxNDMuMTA2IDY4Ny45ODkgMTQzLjEwNiBMNjkyLjk2OSAxNDMuMTA2IEM3MDYuNzg3IDE0My4xMDYgNzE1LjQyMSAxMzkuODUxIDcyMC41OTggMTMyLjQ0OSBDNzI1LjcxIDEyNS4xNCA3MjcuMzUyIDExMy44OTYgNzI3LjM1MiA5Ny43MDQgTDcyNy4zNTIgNS40NDUgTDc2MC42OTEgNS40NDUgTDc2MC42OTEgMTAzLjg1MSBDNzYwLjY5MSAxMjUuNzM1IDc1NS40OTkgMTQxLjkwMiA3NDQuNDY1IDE1Mi41NzMgQzczMy40MjQgMTYzLjI1MSA3MTYuNDczIDE2OC40ODUgNjkyLjk2OSAxNjguNDg1IEw2ODcuOTg5IDE2OC40ODUgQzY0MS4yNDIgMTY4LjQ4NSA2MjAuMTY1IDE0NC4zNTQgNjIwLjE2NSAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNzgyLjYwNyAxNjcuMDI0IEw3ODIuNjA3IDYuNDMxIEw4NTYuMjk2IDYuNDMxIEM4NzQuNDU2IDYuNDMxIDg4OS4xODIgMTAuMDcyIDg5OS4zNTIgMTcuNDAyIEM5MDkuNDMyIDI0LjY2OCA5MTUuMDI1IDM1LjU2NyA5MTUuMDI1IDUwLjIzIEw5MTUuMDI1IDU5LjExNSBDOTE1LjAyNSA3NC4yOTggOTExLjU4MyA4My40NTEgOTA1LjAxNiA4OS4wNzEgQzg5OC4zOTcgOTQuNzM0IDg4OC40OTUgOTYuOTEgODc1LjcyOCA5OC4wMiBMODc0LjE4OSA5OC4xNTMgTDg3NC4xODkgMTAzLjY0NSBMODc1LjI3MSAxMDMuNjQ1IEM4OTUuMzkzIDExMC4wNiA5MDYuNDY2IDExNS40MDUgOTExLjcwNyAxNDIuMzEyIEM5MTMuMTE0IDE0OS41MzMgOTEzLjg4NiAxNjMuMTg2IDkxNC4wODIgMTY3LjAyNCBMODgyLjA3NiAxNjcuMDI0IEM4ODEuOTA1IDE2Mi42MDQgODgwLjk0NyAxNDQuMDE1IDg3Ni43MDMgMTM0LjkyMSBDODY4Ljc1IDExNy44NzcgODU4LjI2NSAxMDguNzgxIDgzMi4zMTQgMTA4Ljc4MSBMODE1Ljk0NiAxMDguNzgxIEw4MTUuOTQ2IDE2Ny4wMjQgWiBNODE1Ljk0NiAzNi4wOTkgTDgxNS45NDYgODEuODA1IEw4NTguMDA5IDgxLjgwNSBDODY3LjE3OCA4MS44MDUgODczLjIzNyA4MC4xMiA4NzcuMDYxIDc2Ljk1NiBDODgwLjkzIDczLjc1NCA4ODIuNDUzIDY5LjA5MiA4ODIuNDUzIDYzLjIyOCBMODgyLjQ1MyA1NC4xNDIgQzg4Mi40NTMgNDcuODc4IDg4MS4yMTggNDMuMzUyIDg3Ny40NTkgNDAuMzcgQzg3My43NjYgMzcuNDM4IDg2Ny43MzMgMzYuMDk5IDg1OC4wMDkgMzYuMDk5IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgPC9nPgogICAgPC9nPgogIDwvZz4KPG1ldGFkYXRhPjxjMnBhOm1hbmlmZXN0PkFBQVdnbXAxYldJQUFBQWVhblZ0WkdNeWNHRUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lRQUFBQlpjYW5WdFlnQUFBRWRxZFcxa1l6SnRZUUFSQUJDQUFBQ3FBRGliY1FOMWNtNDZZekp3WVRwbVptRTJZVFJqTnkwME1EUmlMVFJrWWpRdE9XVXdOeTAxTlRWaE5ESTJZelZtTTJFQUFBQURsMnAxYldJQUFBQXBhblZ0WkdNeVlYTUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lTNWhjM05sY25ScGIyNXpBQUFBQUx4cWRXMWlBQUFBUkdwMWJXUmpZbTl5QUJFQUVJQUFBS29BT0p0eEUyTXljR0V1YVc1bmNtVmthV1Z1ZEM1Mk13QUFBQUFZWXpKemFPVHdhU1RXZXg2MDZMS2R1T1ZYNDA0QUFBQndZMkp2Y3FOcFpHTTZabTl5YldGMGJXbHRZV2RsTDNOMlp5dDRiV3hxYVc1emRHRnVZMlZKUkhnc2VHMXdPbWxwWkRwa05tRTRORFk0WmkxaFlqTXhMVFJpTkdVdE9UVTFPUzA1WWpJeVpXRTNNVGd5TUdKc2NtVnNZWFJwYjI1emFHbHdhSEJoY21WdWRFOW1BQUFCNG1wMWJXSUFBQUJCYW5WdFpHTmliM0lBRVFBUWdBQUFxZ0E0bTNFVFl6SndZUzVoWTNScGIyNXpMbll5QUFBQUFCaGpNbk5vZE1Kck56YlF6MnZpVUZyM0RYQ1FXQUFBQVpsalltOXlvbWRoWTNScGIyNXpncUptWVdOMGFXOXVhMk15Y0dFdWIzQmxibVZrYW5CaGNtRnRaWFJsY25PaGEybHVaM0psWkdsbGJuUnpnYUpqZFhKc2VDMXpaV3htSTJwMWJXSm1QV015Y0dFdVlYTnpaWEowYVc5dWN5OWpNbkJoTG1sdVozSmxaR2xsYm5RdWRqTmthR0Z6YUZnZ00zV3R5NkxtZ3phMW5kSmd5ZkFvMFpmM2twWUs2N09QaVY5Y0tNb2VrYWVrWm1GamRHbHZibmdkWTI5dExtRnVkR2h5YjNCcFl5NWpiR0YxWkdVdWNISnZkbWxrWldScWNHRnlZVzFsZEdWeWM2RjRIMk52YlM1aGJuUm9jbTl3YVdNdWIzSnBaMmx1TFdOdmJtWnBaR1Z1WTJWbmRXNXJibTkzYm10a1pYTmpjbWx3ZEdsdmJuaG1RMnhoZFdSbElIQnliM1pwWkdWa0lIUm9hWE1nWm1sc1pTQmhkQ0IwYUdVZ2NtVnhkV1Z6ZENCdlppQmhJSFZ6WlhJZ1lXNWtJRzFoZVNCb1lYWmxJR055WldGMFpXUWdiM0lnYlc5a2FXWnBaV1FnZEdobElHWnBiR1VnWTI5dWRHVnVkSE11YlhOdlpuUjNZWEpsUVdkbGJuU2haRzVoYldWbVEyeGhkV1JsY21Gc2JFRmpkR2x2Ym5OSmJtTnNkV1JsWlBVQUFBRElhblZ0WWdBQUFFQnFkVzFrWTJKdmNnQVJBQkNBQUFDcUFEaWJjUk5qTW5CaExtaGhjMmd1WkdGMFlRQUFBQUFZWXpKemFMbGh5cEJwNTdvLzlianBYS3VpS3FFQUFBQ0FZMkp2Y3FWallXeG5abk5vWVRJMU5tTndZV1JNQUFBQUFBQUFBQUFBQUFBQVpHaGhjMmhZSUpsdWpBNWoyTnQ3VXF4cUdsQnRSQml5b291Qys0ZHFyQlZmbENFaDZVZ1haRzVoYldWdWFuVnRZbVlnYldGdWFXWmxjM1JxWlhoamJIVnphVzl1YzRHaVpYTjBZWEowR1JuOFpteGxibWQwYUJrZUJBQUFBajVxZFcxaUFBQUFKMnAxYldSak1tTnNBQkVBRUlBQUFLb0FPSnR4QTJNeWNHRXVZMnhoYVcwdWRqSUFBQUFDRDJOaWIzS2xZMkZzWjJaemFHRXlOVFpwYzJsbmJtRjBkWEpsZUUxelpXeG1JMnAxYldKbVBTOWpNbkJoTDNWeWJqcGpNbkJoT21abVlUWmhOR00zTFRRd05HSXROR1JpTkMwNVpUQTNMVFUxTldFME1qWmpOV1l6WVM5ak1uQmhMbk5wWjI1aGRIVnlaV3BwYm5OMFlXNWpaVWxFZUN4NGJYQTZhV2xrT21Wa1pHVTRNall4TFdRM056Z3ROR1UwTXkwNVlUSmhMVFV3T0RneE1HSXhaRGszTlhKamNtVmhkR1ZrWDJGemMyVnlkR2x2Ym5PRG9tTjFjbXg0TFhObGJHWWphblZ0WW1ZOVl6SndZUzVoYzNObGNuUnBiMjV6TDJNeWNHRXVhVzVuY21Wa2FXVnVkQzUyTTJSb1lYTm9XQ0F6ZGEzTG91YUROcldkMG1ESjhDalJsL2VTbGdycnM0K0pYMXdveWg2UnA2SmpkWEpzZUNwelpXeG1JMnAxYldKbVBXTXljR0V1WVhOelpYSjBhVzl1Y3k5ak1uQmhMbUZqZEdsdmJuTXVkakprYUdGemFGZ2dQdHhFL3F6WjdQcFFvQkk0QjJydzVMaE5uUDJUWmx5Z3ZSTHJncEUyWERHaVkzVnliSGdwYzJWc1ppTnFkVzFpWmoxak1uQmhMbUZ6YzJWeWRHbHZibk12WXpKd1lTNW9ZWE5vTG1SaGRHRmthR0Z6YUZnZ3E3UVRJL1p2dkVEeVRjd3pUMUp1YVNFalZndi9NM2NqZkd5Uk0wa3lyR3AwWTJ4aGFXMWZaMlZ1WlhKaGRHOXlYMmx1Wm0ralpHNWhiV1Z2UVc1MGFISnZjR2xqSUVacGJHVnpaM1psY25OcGIyNWxNUzR3TGpCcmMzQmxZMVpsY25OcGIyNWxNaTQwTGpBQUFCQTRhblZ0WWdBQUFDaHFkVzFrWXpKamN3QVJBQkNBQUFDcUFEaWJjUU5qTW5CaExuTnBaMjVoZEhWeVpRQUFBQkFJWTJKdmN0S0VXUUlTb2dFbUdDRlpBZ293Z2dJR01JSUJqYUFEQWdFQ0FoUkE1YUFLN3NJNTBMNjRnL29HUWdVOVoxVVRBREFLQmdncWhrak9QUVFEQXpCSk1SY3dGUVlEVlFRS0V3NUJiblJvY205d2FXTXNJRkJDUXpFdU1Dd0dBMVVFQXhNbFFXNTBhSEp2Y0dsaklFTnZiblJsYm5RZ1EzSmxaR1Z1ZEdsaGJITWdVbTl2ZENCRFFUQWVGdzB5TmpBNE1EY3hPRFF6TlRaYUZ3MHlPREE0TURZeE9UUXpOVFphTUVReEZ6QVZCZ05WQkFvVERrRnVkR2h5YjNCcFl5d2dVRUpETVNrd0p3WURWUVFERXlCQmJuUm9jbTl3YVdNZ1EyeGhkV1JsSUVOdmJuUmxiblFnVTJsbmJtbHVaekJaTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEEwSUFCSmg2Q212TFVCZ0ZGTlUwdlVLbE9WdEU2ZGpkMTdMNVN1d1gwTGVtRmlzQk0zZGtkLzNjeWp4RkEzUW81UzQ2ZlgwL2loWTBWWjdtZmI5S0Y3MDN0NU9qV0RCV01BNEdBMVVkRHdFQi93UUVBd0lIZ0RBVkJnTlZIU1VFRGpBTUJnb3JCZ0VFQVlQb1hnSUJNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVV6bEhpQklGT1pGc2orT1BFejVvK25NSFhYTUl3Q2dZSUtvWkl6ajBFQXdNRFp3QXdaQUl3TVhNZEZKNEJldExMVlk3T1J1RTlub3FiYkFaT1puL2FBclh5VHdGQVpmS3JQenhGMnZQb0pOZjErVUNkZzFYR0FqQndYMXpkOVdHcVlrcW1MNVNGcXcxUXlTanIxekpmcEpNOSsxcmREd1NQTE1PUE9qS3VpWGpvVS9wVVVlRzlSd21oWTNCaFpGa05uZ0FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQVBaWVFDL3dPbEp4bThEZHNBK0VMd0ViZnNOSHNIaXRadGdCWlVZNzY2SVZzcHBFeEtDSDNxSVJkb3NDelROV1gzL000Um9obktadXZPcjRSRlB1NkpVNitIdz08L2MycGE6bWFuaWZlc3Q+PC9tZXRhZGF0YT48L3N2Zz4=';
const LC=(function(){
/* ---------- Liquid Chrome engine: WebGL2 heightfield renderer (own code; ideas shared with Foil Lab: own canvas, pure render, MP4-safe) ---------- */
const D2R=Math.PI/180,FW=1280,PAD=26,GN=300;
const GLC=document.createElement('canvas');
let gl=null,glErr=null,PM=null,PB=null,PBL=null,PC=null,FMT=null,T=null,fieldTex=null,rampTex=null,eRampTex=null,FIELD=null,fKey='',rKey='',eKey='',OWN=null,LOGOI=null,lastErr='';
const ULC=new WeakMap();
const U=(p,n)=>{let m=ULC.get(p);if(!m)ULC.set(p,m={});return n in m?m[n]:(m[n]=gl.getUniformLocation(p,n))};
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src});
const cvs=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
/* ---- matrices (column-major) ---- */
const mmul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const rotX=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const rotY=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const rotZ=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
/* ---- shaders ---- */
const VS=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D uF;uniform mat4 uM,uVP;uniform vec2 uExt;uniform float uSide,uN;
uniform vec4 uProf;uniform float uPT,uMaxD;
out vec2 vUv;out vec3 vPos;out vec3 vObj;
float prof(float u){
  if(uPT<.5)return sqrt(max(0.,1.-(1.-u)*(1.-u)));
  if(uPT<1.5)return u;
  if(uPT<2.5)return 1.-pow(1.-u,3.);
  if(uPT<3.5)return u*u*(3.-2.*u);
  if(uPT<4.5)return sqrt(max(0.,1.-(1.-u)*(1.-u)));
  return u<.5?.55*sqrt(max(0.,1.-(1.-2.*u)*(1.-2.*u))):.55+.45*(1.-pow(1.-(u-.5)*2.,2.));
}
float H(float d){float u=clamp(d/uProf.y,0.,1.);float s=clamp(d/uMaxD,0.,1.);return uProf.x*(prof(u)+uProf.w*.7*s*s*(3.-2.*s));}
void main(){
  int id=gl_VertexID;int q=id/6,c=id-q*6;int n=int(uN);int cx=q-(q/n)*n,cy=q/n;
  vec2 o=c==0?vec2(0,0):c==1?vec2(1,0):c==2?vec2(0,1):c==3?vec2(1,0):c==4?vec2(1,1):vec2(0,1);
  vec2 uv=(vec2(cx,cy)+o)/uN;
  vec4 f=textureLod(uF,uv,0.);
  float h=H(max(f.r,0.))*uSide;
  vec3 p=vec3((uv.x*2.-1.)*uExt.x,(1.-uv.y*2.)*uExt.y,h);
  vUv=uv;vObj=p;vPos=(uM*vec4(p,1.)).xyz;gl_Position=uVP*vec4(vPos,1.);
}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D uF,uRamp,uERamp;uniform mat4 uM;uniform vec3 uCam;uniform float uSide;
uniform vec4 uProf;uniform float uPT,uMaxD;
uniform float uPh,uSpd,uDamt,uDscale,uDdet,uDdir,uDseed;uniform int uDst;
uniform int uEnv;uniform float uEnvRot,uEnvInt,uContrast,uHor,uSweep,uSweepAmt,uRough,uIrid,uFres,uExp,uMap;
uniform vec3 uF0;uniform float uTime;
in vec2 vUv;in vec3 vPos;in vec3 vObj;out vec4 oC;
const float PI=3.14159265;
float prof(float u){
  if(uPT<.5)return sqrt(max(0.,1.-(1.-u)*(1.-u)));
  if(uPT<1.5)return u;
  if(uPT<2.5)return 1.-pow(1.-u,3.);
  if(uPT<3.5)return u*u*(3.-2.*u);
  if(uPT<4.5)return sqrt(max(0.,1.-(1.-u)*(1.-u)));
  return u<.5?.55*sqrt(max(0.,1.-(1.-2.*u)*(1.-2.*u))):.55+.45*(1.-pow(1.-(u-.5)*2.,2.));
}
float H(float d){float u=clamp(d/uProf.y,0.,1.);float s=clamp(d/uMaxD,0.,1.);return uProf.x*(prof(u)+uProf.w*.7*s*s*(3.-2.*s));}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* liquid field: offsets for the surface normal. Every phase is an integer multiple of 2*PI per loop, so loops are seamless. */
vec2 liquid(vec2 p0){
  float ph=uPh*uSpd;vec2 p=rot(uDdir)*(p0*uDscale)+vec2(uDseed*1.7,uDseed*.9);vec2 w=vec2(0.);
  if(uDst==0){ // flow: domain-warped waves
    vec2 q=p;q+=.6*vec2(sin(q.y*1.3+ph),cos(q.x*1.1-ph));q+=.35*vec2(sin(q.y*2.7-ph*2.),sin(q.x*2.3+ph));
    w=vec2(sin(q.x*2.+q.y*1.5+ph),cos(q.y*2.3-q.x*1.1-ph));
    if(uDdet>0.){q+=.25*vec2(sin(q.y*5.1+ph*2.),cos(q.x*4.7-ph));w+=uDdet*.6*vec2(sin(q.x*4.3-q.y*3.+ph),cos(q.y*4.9+q.x*2.-ph*2.));}
  }else if(uDst==1){ // ripple: rings from two centres
    vec2 a=p-vec2(.25,.1),b=p+vec2(.6,-.3);float ra=length(a)+1e-3,rb=length(b)+1e-3;
    w=a/ra*sin(ra*5.5-ph)*exp(-ra*.25)+.7*b/rb*sin(rb*7.-ph)*exp(-rb*.25);
    if(uDdet>0.)w+=uDdet*.5*(a/ra*sin(ra*13.-ph*2.));
  }else if(uDst==2){ // swirl
    float r=length(p)+1e-3,an=atan(p.y,p.x);float k=an*3.+r*4.-ph;
    w=vec2(sin(k),cos(k))*(.6+.4*sin(r*3.-ph));if(uDdet>0.)w+=uDdet*.5*vec2(sin(an*7.-r*9.+ph*2.),cos(an*5.+r*6.-ph));
  }else if(uDst==3){ // melt: drips run down
    float k=p.x*5.+sin(p.y*2.-ph)*1.4;
    w=vec2(sin(k+p.y*2.),sin(p.y*3.2-ph+sin(p.x*4.)*1.6)*1.1);
    if(uDdet>0.)w+=uDdet*.5*vec2(sin(p.x*11.+p.y*4.-ph*2.),sin(p.y*8.-ph*2.+p.x*3.));
  }else if(uDst==4){ // waves: straight swell
    float k=p.x*3.2+sin(p.y*1.4+ph)*.5-ph;w=vec2(cos(k),.35*sin(p.y*2.+ph)+.25*cos(k*1.7));
    if(uDdet>0.)w+=uDdet*.5*vec2(cos(p.x*7.-ph*2.),sin(p.y*6.+ph));
  }else if(uDst==5){ // blobs: slow big lumps
    w=vec2(sin(p.x*1.6+ph)+sin(p.y*2.1-ph),cos(p.y*1.5+ph)+cos(p.x*2.2-ph))*.6;
    if(uDdet>0.)w+=uDdet*.6*vec2(sin(p.x*3.4-p.y*2.2+ph*2.),cos(p.y*3.1+p.x*1.7-ph));
  }else if(uDst==6){ // turbulence: four octaves
    float a=1.;vec2 q=p;for(int i=0;i<4;i++){q=rot(.7)*q*1.8+vec2(float(i)*3.1,float(i)*1.3);w+=a*vec2(sin(q.x+q.y*.8+ph*float(i+1)),cos(q.y-q.x*.7-ph*float(i+1)));a*=.55;}
    w*=.6;
  }else if(uDst==7){ // ferro: spiky radial pulses
    float r=length(p)+1e-3,an=atan(p.y,p.x);float k=sin(an*6.+ph)*sin(r*7.-ph*2.);w=vec2(cos(an),sin(an))*k+.3*vec2(sin(p.y*5.+ph),cos(p.x*5.-ph));
  }
  return w;
}
float wrapA(float a){return mod(a+PI,2.*PI)-PI;}
float bx(vec2 p,vec2 c,vec2 hs,float s){vec2 q=p-c;q.x=wrapA(q.x);vec2 d=abs(q)-hs;float sd=length(max(d,0.))+min(max(d.x,d.y),0.);return 1.-smoothstep(-s,s,sd);}
vec3 pal(float t){return .5+.5*cos(6.2831*(t+vec3(0.,.33,.67)));}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 envMap(vec3 r){
  float c=cos(uEnvRot),s=sin(uEnvRot);r=vec3(c*r.x+s*r.z,r.y,-s*r.x+c*r.z);
  float el=asin(clamp(r.y,-1.,1.)),az=atan(r.x,r.z);vec2 p=vec2(az,el);vec3 col=vec3(0.);float e=el-uHor;
  if(uEnv==0){ // studio
    col=mix(vec3(.05,.055,.07),vec3(.30,.32,.36),smoothstep(-1.,1.,r.y));
    col+=bx(p,vec2(0.,1.15),vec2(.9,.28),.18)*vec3(3.2);
    col+=bx(p,vec2(-1.3,.2),vec2(.13,.8),.12)*vec3(2.4,2.6,2.9);
    col+=bx(p,vec2(1.4,.1),vec2(.13,.8),.12)*vec3(2.9,2.7,2.4);
    col+=bx(p,vec2(PI,.3),vec2(.5,.12),.12)*vec3(2.);
    col+=bx(p,vec2(0.,-.95),vec2(1.6,.12),.22)*vec3(.9);
  }else if(uEnv==1){ // softbox
    col=mix(vec3(.12),vec3(.95),smoothstep(-.6,1.1,r.y));col+=bx(p,vec2(0.,1.),vec2(1.2,.4),.3)*vec3(1.6);
  }else if(uEnv==2){ // horizon: classic Y2K sky over dark ground
    if(e>0.){col=mix(vec3(.96,.97,1.),vec3(.12,.40,.95),pow(clamp(e/1.2,0.,1.),.55));
      col+=vec3(1.,.8,.5)*pow(max(dot(normalize(vec3(sin(.7),.12,cos(.7))),r),0.),120.)*5.;
      col*=1.+.25*sin(az*3.+e*8.)*smoothstep(.0,.5,e)*.5;
    }else col=mix(vec3(.30,.18,.10),vec3(.015,.015,.025),pow(clamp(-e/1.1,0.,1.),.5));
    col+=vec3(1.8)*(1.-smoothstep(0.,.025,abs(e)));
  }else if(uEnv==3){ // sky
    col=e>0.?mix(vec3(.72,.86,1.),vec3(.10,.34,.88),pow(clamp(e/1.3,0.,1.),.6)):mix(vec3(.46,.5,.5),vec3(.12,.14,.15),pow(clamp(-e/1.2,0.,1.),.5));
    float cl=smoothstep(.45,.9,.5+.25*sin(az*4.+1.)+.2*sin(az*9.-e*14.)+.15*sin(e*20.+az*2.));col=mix(col,vec3(1.),cl*.55*smoothstep(-.1,.4,e));
    vec3 sd=normalize(vec3(sin(.8),.6,cos(.8)));col+=vec3(1.,.95,.85)*(pow(max(dot(sd,r),0.),900.)*14.+pow(max(dot(sd,r),0.),30.)*.6);
  }else if(uEnv==4){ // sunset
    col=e>0.?mix(mix(vec3(1.,.62,.22),vec3(.88,.2,.42),smoothstep(0.,.5,e)),vec3(.07,.04,.26),smoothstep(.3,1.3,e)):mix(vec3(.30,.07,.12),vec3(.05,.02,.07),clamp(-e/1.1,0.,1.));
    vec3 sd=normalize(vec3(sin(.5),.08,cos(.5)));col+=vec3(1.,.85,.5)*(pow(max(dot(sd,r),0.),500.)*14.+pow(max(dot(sd,r),0.),18.)*.8);
  }else if(uEnv==5){ // neon
    col=vec3(.01,.01,.03);float k=az/(PI/5.),fk=fract(k),id=floor(k);float bar=smoothstep(.0,.08,fk)*(1.-smoothstep(.22,.3,fk));
    vec3 bc=hash(id)>.5?vec3(1.,.15,.75):vec3(.1,.85,1.);col+=bc*bar*(2.4*smoothstep(-.7,.5,el));
    col+=vec3(.7,.2,1.)*(1.-smoothstep(0.,.04,abs(e)))*2.;col+=vec3(.05,.0,.1)*smoothstep(0.,-1.,e);
  }else if(uEnv==6){ // galvure colour studio
    col=mix(vec3(.025,.03,.04),vec3(.09,.04,.04),smoothstep(-1.,1.,r.y));
    col+=bx(p,vec2(-.9,.25),vec2(.55,.7),.25)*vec3(.63,.03,0.)*3.4;
    col+=bx(p,vec2(0.,1.1),vec2(.8,.25),.2)*vec3(.96,.5,.45)*2.4;
    col+=bx(p,vec2(1.3,.1),vec2(.1,.9),.1)*vec3(.83,.99,.31)*2.8;
    col+=bx(p,vec2(PI,.3),vec2(.5,.1),.12)*vec3(2.);col+=bx(p,vec2(2.2,-.4),vec2(.4,.08),.2)*vec3(.45,.02,0.)*2.;
  }else if(uEnv==7){ // stripes (venetian)
    float v=smoothstep(.42,.58,fract(el*2.4+.2));col=mix(vec3(.04),vec3(1.5),v);col*=.75+.25*cos(az*1.);
  }else if(uEnv==8){ // rainbow
    col=pal(az/(2.*PI)+el*.25)*(.55+.45*smoothstep(-.5,1.,r.y));col+=bx(p,vec2(0.,1.1),vec2(.8,.25),.2)*vec3(1.6);col+=bx(p,vec2(2.4,.1),vec2(.1,.7),.1)*vec3(1.6);
  }else if(uEnv==9){ // void with light bars
    col=vec3(.005,.006,.01);col+=bx(p,vec2(-.7,.15),vec2(.045,.95),.04)*vec3(5.);col+=bx(p,vec2(.9,.1),vec2(.03,.95),.03)*vec3(4.);
    col+=bx(p,vec2(0.,.9),vec2(1.2,.03),.04)*vec3(4.);col+=bx(p,vec2(PI,0.),vec2(.04,.8),.04)*vec3(3.);
  }else{ // custom gradient (bottom to top), horizon-aware
    float t=clamp(.5+e/2.6,0.,1.);col=texture(uERamp,vec2(t,.5)).rgb;col+=bx(p,vec2(0.,1.1),vec2(.8,.25),.2)*vec3(1.4);col+=bx(p,vec2(1.3,.1),vec2(.1,.8),.1)*vec3(1.2);
  }
  col=pow(max(col,vec3(0.)),vec3(uContrast));
  if(uSweepAmt>0.){float d=abs(wrapA(az-uSweep));col+=vec3(1.)*uSweepAmt*3.5*(1.-smoothstep(0.,.2,d))*(1.-smoothstep(.6,1.4,abs(el-.15)));}
  return col;
}
vec3 envBlur(vec3 r){
  if(uRough<.01)return envMap(r);
  vec3 t=normalize(cross(r,vec3(.3,.9,.1)));vec3 b=cross(r,t);vec3 a=vec3(0.);
  for(int i=0;i<8;i++){float f=float(i)+.5;float an=f*2.39996;float rad=sqrt(f/8.)*uRough*.9;a+=envMap(normalize(r+(t*cos(an)+b*sin(an))*rad));}
  return a/8.;
}
void main(){
  vec4 f=texture(uF,vUv);float d=f.r;float w=fwidth(d)*.75+1e-6;float cov=smoothstep(-w,w,d);
  if(cov<.004)discard;
  float e=max(uProf.y*.012,2e-4),dd=max(d,0.);
  float hp=(H(dd+e)-H(max(dd-e,0.)))/(dd>e?2.*e:dd+e);
  vec2 g=f.gb;
  vec3 n=uSide>0.?vec3(-hp*g.x,-hp*g.y,1.):vec3(hp*g.x,hp*g.y,-1.);
  if(uDamt>0.){vec2 L=liquid(vObj.xy);n.xy+=L*uDamt*.95*uSide;}
  n=normalize(n);
  vec3 Nw=normalize(mat3(uM)*n);vec3 v=normalize(vPos-uCam);
  if(dot(Nw,v)>0.)Nw=-Nw;
  vec3 r=reflect(v,Nw);float cv=clamp(dot(Nw,-v),0.,1.);
  vec3 E=envBlur(r)*uEnvInt;
  vec3 F=mix(uF0,vec3(1.),pow(1.-cv,3.)*uFres);
  vec3 col;
  if(uMap>.5){float lum=dot(E,vec3(.3,.59,.11))*dot(F,vec3(.33));float t=1.-exp(-lum*1.15);col=texture(uRamp,vec2(clamp(t,0.,1.),.5)).rgb*(1.+max(lum-1.,0.));}
  else col=E*F;
  if(uIrid>0.){vec3 ir=pal(cv*1.6+hp*.3+dot(r,vec3(.3,.5,.2))*.4);col*=mix(vec3(1.),ir*1.35,uIrid);}
  col*=uExp;
  oC=vec4(col*cov,cov);
}`;
const VFS=`#version 300 es
precision highp float;out vec2 vT;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vT=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FBR=`#version 300 es
precision highp float;uniform sampler2D uS;uniform vec2 uTx;uniform float uThr;in vec2 vT;out vec4 oC;
void main(){vec4 c=(texture(uS,vT+uTx*vec2(-.5,-.5))+texture(uS,vT+uTx*vec2(.5,-.5))+texture(uS,vT+uTx*vec2(-.5,.5))+texture(uS,vT+uTx*vec2(.5,.5)))*.25;
  if(uThr>=0.){float m=max(c.r,max(c.g,c.b));float k=max(m-uThr,0.)/max(m,1e-3);c.rgb*=k;c.a=0.;}oC=c;}`;
const FBL=`#version 300 es
precision highp float;uniform sampler2D uS;uniform vec2 uD;in vec2 vT;out vec4 oC;
void main(){vec4 s=texture(uS,vT)*.227027;s+=(texture(uS,vT+uD)+texture(uS,vT-uD))*.1945946;s+=(texture(uS,vT+uD*2.)+texture(uS,vT-uD*2.))*.1216216;
  s+=(texture(uS,vT+uD*3.)+texture(uS,vT-uD*3.))*.054054;s+=(texture(uS,vT+uD*4.)+texture(uS,vT-uD*4.))*.016216;oC=s;}`;
const FCO=`#version 300 es
precision highp float;uniform sampler2D uS,uA,uB,uX;uniform float uBl,uSt,uCa;uniform vec3 uTint;in vec2 vT;out vec4 oC;
float tm1(float x){return x<.8?x:.8+.2*(1.-exp(-(x-.8)/.2));}
vec3 tm(vec3 c){return vec3(tm1(c.r),tm1(c.g),tm1(c.b));}
void main(){
  vec2 dc=vT-.5;vec4 s=texture(uS,vT);
  if(uCa>0.){vec2 o=dc*uCa*.012;s.r=texture(uS,vT+o).r;s.b=texture(uS,vT-o).b;s.a=max(s.a,max(texture(uS,vT+o).a,texture(uS,vT-o).a)*.0+s.a);}
  vec3 base=tm(s.rgb/max(s.a,1e-3))*s.a;
  vec3 glow=(texture(uA,vT).rgb*.65+texture(uB,vT).rgb*.9)*uBl+texture(uX,vT).rgb*uSt;glow*=uTint;
  vec3 rgb=base+glow;float a=clamp(max(s.a,max(rgb.r,max(rgb.g,rgb.b))),0.,1.);oC=vec4(min(rgb,vec3(a)),a);}`;
function shd(t,src){const x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error('Shader error: '+gl.getShaderInfoLog(x));return x}
function prog(vs,fs){const p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,vs));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Link error: '+gl.getProgramInfoLog(p));return p}
function glInit(){if(PM)return;
  gl=GLC.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
  if(!gl){glErr='This browser has no WebGL 2. Use a current Chrome, Edge, Firefox or Safari.';throw new Error(glErr)}
  const hdr=gl.getExtension('EXT_color_buffer_float');gl.getExtension('EXT_color_buffer_half_float');
  FMT=hdr?{i:gl.RGBA16F,t:gl.HALF_FLOAT,hdr:true}:{i:gl.RGBA8,t:gl.UNSIGNED_BYTE,hdr:false};
  PM=prog(VS,FS);PB=prog(VFS,FBR);PBL=prog(VFS,FBL);PC=prog(VFS,FCO);
  fieldTex=gl.createTexture();rampTex=gl.createTexture();eRampTex=gl.createTexture();gl.disable(gl.CULL_FACE)}
/* ---- render targets ---- */
function mkTarget(w,h,depth){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,FMT.i,w,h,0,gl.RGBA,FMT.t,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  let rb=null;if(depth){rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
  return{t,fb,rb,w,h}}
function freeT(o){if(!o)return;gl.deleteTexture(o.t);gl.deleteFramebuffer(o.fb);if(o.rb)gl.deleteRenderbuffer(o.rb)}
function ensureTargets(sw,sh,W,H){if(T&&T.sw===sw&&T.sh===sh&&T.W===W&&T.H===H)return;
  if(T){['sc','a1','a2','b1','b2','x1','x2'].forEach(k=>freeT(T[k]));if(T.ms){gl.deleteFramebuffer(T.ms.fb);gl.deleteRenderbuffer(T.ms.cb);gl.deleteRenderbuffer(T.ms.db)}}
  T={sw,sh,W,H};T.sc=mkTarget(sw,sh,true);
  const hw=Math.max(2,W>>1),hh=Math.max(2,H>>1),qw=Math.max(2,W>>2),qh=Math.max(2,H>>2);
  T.a1=mkTarget(hw,hh);T.a2=mkTarget(hw,hh);T.b1=mkTarget(qw,qh);T.b2=mkTarget(qw,qh);T.x1=mkTarget(qw,qh);T.x2=mkTarget(qw,qh);
  T.ms=null;const ns=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)||0);
  if(ns>1&&FMT.hdr){try{const fb=gl.createFramebuffer(),cb=gl.createRenderbuffer(),db=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER,cb);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ns,gl.RGBA16F,sw,sh);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,cb);
    gl.bindRenderbuffer(gl.RENDERBUFFER,db);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ns,gl.DEPTH_COMPONENT24,sw,sh);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,db);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE)T.ms={fb,cb,db};else{gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(cb);gl.deleteRenderbuffer(db)}}catch(e){T.ms=null}}}
/* ---- art -> signed distance field ---- */
function edt1(f,n,v,z,out){let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;
  for(let q=1;q<n;q++){let s;for(;;){const p=v[k];s=((f[q]+q*q)-(f[p]+p*p))/(2*q-2*p);if(s<=z[k]&&k>0)k--;else break}
    if(s<=z[k]){k=0;v[0]=q;z[0]=-1e20;z[1]=1e20}else{k++;v[k]=q;z[k]=s;z[k+1]=1e20}}
  k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const p=v[k];out[q]=(q-p)*(q-p)+f[p]}}
function edt(feat,w,h){ // squared distance to the nearest feature pixel (feat=1)
  const INF=1e12,g=new Float32Array(w*h),n=Math.max(w,h),f=new Float32Array(n),o=new Float32Array(n),v=new Int32Array(n),z=new Float32Array(n+1);
  for(let i=0;i<w*h;i++)g[i]=feat[i]?0:INF;
  for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];edt1(f,h,v,z,o);for(let y=0;y<h;y++)g[y*w+x]=o[y]}
  for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=g[y*w+x];edt1(f,w,v,z,o);for(let x=0;x<w;x++)g[y*w+x]=o[x]}
  return g}
function boxBlur(a,w,h,r){const t=new Float32Array(a.length),k=1/(2*r+1);
  for(let y=0;y<h;y++){let s=0;const b=y*w;for(let x=-r;x<=r;x++)s+=a[b+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[b+x]=s*k;s+=a[b+Math.min(w-1,x+r+1)]-a[b+Math.max(0,x-r)]}}
  for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){a[y*w+x]=s*k;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}}
function buildField(mask){
  const w0=mask.width,h0=mask.height,id=mask.getContext('2d').getImageData(0,0,w0,h0).data;let x0=w0,y0=h0,x1=-1,y1=-1;
  for(let y=0;y<h0;y++)for(let x=0;x<w0;x++)if(id[(y*w0+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)throw new Error('Nothing visible to turn into metal. Check the text or the file settings.');
  const bw=x1-x0+1,bh=y1-y0+1,k=(FW-2*PAD)/Math.max(bw,bh),w=Math.max(8,Math.round(bw*k))+2*PAD,h=Math.max(8,Math.round(bh*k))+2*PAD;
  const c=cvs(w,h),cx=c.getContext('2d');cx.imageSmoothingQuality='high';cx.drawImage(mask,x0,y0,bw,bh,PAD,PAD,w-2*PAD,h-2*PAD);
  const ad=cx.getImageData(0,0,w,h).data,N=w*h,inside=new Uint8Array(N),outside=new Uint8Array(N),A=new Float32Array(N);
  for(let i=0;i<N;i++){const a=ad[i*4+3]/255;A[i]=a;inside[i]=a>.5?1:0;outside[i]=a>.5?0:1}
  const di=edt(outside,w,h),dout=edt(inside,w,h),d=new Float32Array(N);
  for(let i=0;i<N;i++)d[i]=inside[i]?Math.sqrt(di[i])-.5:-(Math.sqrt(dout[i])-.5);
  boxBlur(d,w,h,2);boxBlur(d,w,h,2);
  const s=2/Math.max(w,h),data=new Float32Array(N*4);let maxD=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,xm=d[y*w+Math.max(0,x-1)],xp=d[y*w+Math.min(w-1,x+1)],ym=d[Math.max(0,y-1)*w+x],yp=d[Math.min(h-1,y+1)*w+x];
    const dv=d[i]*s;if(dv>maxD)maxD=dv;data[i*4]=dv;data[i*4+1]=(xp-xm)/2;data[i*4+2]=-(yp-ym)/2;data[i*4+3]=A[i]}
  return{w,h,data,maxD,ax:w/Math.max(w,h),ay:h/Math.max(w,h)}}
/* ---- sources ---- */
function textMask(S){
  let lines=[S.line1,S.line2].filter(l=>l&&l.trim()).map(l=>S.caps?l.toUpperCase():l);if(!lines.length)lines=['GALVURE'];
  const fs=380,c0=cvs(8,8),x0=c0.getContext('2d'),font=S.weight+' '+fs+'px Archivo, sans-serif',ls=(S.track*fs)+'px';
  x0.font=font;if('letterSpacing' in x0)x0.letterSpacing=ls;
  const ws=lines.map(l=>x0.measureText(l).width),lh=fs*(1.0+S.gap),mw=Math.max(...ws)+fs*.8,mh=lh*lines.length+fs*.8;
  const c=cvs(mw,mh),x=c.getContext('2d');x.font=font;if('letterSpacing' in x)x.letterSpacing=ls;x.fillStyle='#fff';x.textBaseline='middle';x.textAlign='center';
  x.translate(mw/2,mh/2);x.transform(1,0,-Math.tan(S.slant*D2R),1,0,0);
  lines.forEach((l,i)=>x.fillText(l,0,(i-(lines.length-1)/2)*lh+fs*.04));return c}
function logoMask(){if(!LOGOI)throw new Error('The GALVURE logo is still loading.');const w=1800,h=Math.round(1800*LOGOI.height/LOGOI.width),c=cvs(w,h);c.getContext('2d').drawImage(LOGOI,0,0,w,h);return c}
const SHAPES=[
 {id:'disc',name:'Disc',d:(x,s)=>{x.beginPath();x.arc(s/2,s/2,s*.46,0,7)}},
 {id:'ring',name:'Ring',d:(x,s)=>{x.beginPath();x.arc(s/2,s/2,s*.46,0,7);x.moveTo(s/2+s*.2,s/2);x.arc(s/2,s/2,s*.2,0,7,true)},rule:'evenodd'},
 {id:'pill',name:'Pill',d:(x,s)=>{x.beginPath();x.roundRect(s*.04,s*.3,s*.92,s*.4,s*.2)}},
 {id:'squircle',name:'Squircle',d:(x,s)=>{x.beginPath();x.roundRect(s*.06,s*.06,s*.88,s*.88,s*.26)}},
 {id:'star',name:'Star',d:(x,s)=>{x.beginPath();for(let i=0;i<10;i++){const r=i%2?s*.2:s*.48,a=i*Math.PI/5-Math.PI/2;x.lineTo(s/2+r*Math.cos(a),s/2+r*Math.sin(a))}x.closePath()}},
 {id:'sparkle',name:'Sparkle',d:(x,s)=>{const c=s/2,r=s*.48,q=s*.07;x.beginPath();x.moveTo(c,c-r);x.quadraticCurveTo(c+q,c-q,c+r,c);x.quadraticCurveTo(c+q,c+q,c,c+r);x.quadraticCurveTo(c-q,c+q,c-r,c);x.quadraticCurveTo(c-q,c-q,c,c-r);x.closePath()}},
 {id:'heart',name:'Heart',d:(x,s)=>{x.beginPath();x.moveTo(s*.5,s*.88);x.bezierCurveTo(s*.05,s*.55,s*.08,s*.12,s*.3,s*.12);x.bezierCurveTo(s*.42,s*.12,s*.5,s*.22,s*.5,s*.3);x.bezierCurveTo(s*.5,s*.22,s*.58,s*.12,s*.7,s*.12);x.bezierCurveTo(s*.92,s*.12,s*.95,s*.55,s*.5,s*.88)}},
 {id:'drop',name:'Drop',d:(x,s)=>{x.beginPath();x.moveTo(s*.5,s*.06);x.bezierCurveTo(s*.5,s*.06,s*.86,s*.46,s*.86,s*.64);x.arc(s*.5,s*.64,s*.36,0,Math.PI);x.bezierCurveTo(s*.14,s*.46,s*.5,s*.06,s*.5,s*.06)}},
 {id:'plus',name:'Plus',d:(x,s)=>{x.beginPath();x.roundRect(s*.38,s*.06,s*.24,s*.88,s*.1);x.roundRect(s*.06,s*.38,s*.88,s*.24,s*.1)}},
 {id:'flower',name:'Flower',d:(x,s)=>{x.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;x.moveTo(s/2+s*.22*Math.cos(a)+s*.2,s/2+s*.22*Math.sin(a));x.arc(s/2+s*.22*Math.cos(a),s/2+s*.22*Math.sin(a),s*.2,0,7)}}},
 {id:'arrow',name:'Arrow',d:(x,s)=>{x.beginPath();x.moveTo(s*.08,s*.4);x.lineTo(s*.55,s*.4);x.lineTo(s*.55,s*.2);x.lineTo(s*.92,s*.5);x.lineTo(s*.55,s*.8);x.lineTo(s*.55,s*.6);x.lineTo(s*.08,s*.6);x.closePath()}},
 {id:'cloud',name:'Cloud',d:(x,s)=>{x.beginPath();x.arc(s*.3,s*.58,s*.2,0,7);x.moveTo(s*.62,s*.5);x.arc(s*.5,s*.42,s*.22,0,7);x.moveTo(s*.86,s*.62);x.arc(s*.72,s*.6,s*.18,0,7);x.rect(s*.3,s*.56,s*.42,s*.22)}}];
function shapeMask(S){const s=900,c=cvs(s,s),x=c.getContext('2d'),sh=SHAPES.find(q=>q.id===S.shape)||SHAPES[0];x.fillStyle='#fff';sh.d(x,s);x.fill(sh.rule||'nonzero');return c}
function ownMask(S){if(!OWN)throw new Error('Add a logo or picture first (Design tab, Your own file).');
  const c=OWN.raw,w=c.width,h=c.height,m=cvs(w,h),mx=m.getContext('2d'),sd=c.getContext('2d').getImageData(0,0,w,h),d=sd.data,o=mx.createImageData(w,h),t=S.ownThr;
  for(let i=0;i<w*h;i++){const a=d[i*4+3]/255,l=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)/255;let v=a;
    if(S.ownMode==='dark')v=a*(1-Math.min(1,Math.max(0,(l-(t-.12))/.24)));else if(S.ownMode==='light')v=a*Math.min(1,Math.max(0,(l-(t-.12))/.24));
    o.data[i*4]=o.data[i*4+1]=o.data[i*4+2]=255;o.data[i*4+3]=Math.round(v*255)}
  mx.putImageData(o,0,0);return m}
function belowMask(S){if(!S._in)throw new Error('Nothing below this layer to turn into metal.');const I=S._in,k=Math.min(1,1600/Math.max(I.width,I.height)),c=cvs(I.width*k,I.height*k);c.getContext('2d').drawImage(I,0,0,c.width,c.height);const keep=OWN;OWN={raw:c};try{return ownMask(S)}finally{OWN=keep}}
function maskFor(S){return S.src==='below'?belowMask(S):S.src==='logo'?logoMask():S.src==='shape'?shapeMask(S):S.src==='own'?ownMask(S):textMask(S)}
function srcKey(S){return S.src==='below'?'b'+(S._in?(S._in.sig||'')+'|'+S._in.width+'x'+S._in.height:'0')+S.ownMode+S.ownThr:S.src==='text'?['t',S.line1,S.line2,S.weight,S.track,S.gap,S.slant,S.caps].join('|'):S.src==='logo'?'l'+(LOGOI?1:0):S.src==='shape'?'s'+S.shape:'o'+(OWN?OWN.ver:0)+S.ownMode+S.ownThr}
function mediaToCanvas(m){const src=m.at(0),iw=m.w||src.videoWidth||src.width,ih=m.h||src.videoHeight||src.height;if(!iw||!ih)throw new Error('That file has no picture in it.');
  const k=Math.min(1,1600/Math.max(iw,ih)),c=cvs(iw*k,ih*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c}
function guessMode(c){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;let tr=0,n=0,lum=0,ln=0;
  for(let i=3;i<d.length;i+=16){n++;if(d[i]<250)tr++}
  if(tr>n*.005)return'alpha';
  const pts=[[0,0],[w-1,0],[0,h-1],[w-1,h-1]];for(const [x,y] of pts){const i=(y*w+x)*4;lum+=d[i]*.299+d[i+1]*.587+d[i+2]*.114;ln++}
  return lum/ln>128?'dark':'light'}
async function addMedia(m,S,api){const c=mediaToCanvas(m);OWN={name:(m.name||'File').replace(/\.[^.]+$/,'').slice(0,24),raw:c,ver:(OWN?OWN.ver:0)+1};
  S.src='own';S.ownMode=guessMode(c);S.ownThr=.5;api.changed('src');
  api.say(OWN.name+': '+(S.ownMode==='alpha'?'transparency becomes the shape.':S.ownMode==='dark'?'dark parts become the shape (plain light background).':'light parts become the shape (plain dark background).')+(m.kind==='video'||m.kind==='anim'?' First frame used.':''))}
/* ---- textures ---- */
function upField(F){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fieldTex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,F.w,F.h,0,gl.RGBA,gl.FLOAT,F.data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
function upRamp(tex,unit,grad){const n=grad.length,cols=grad.map(hex),a=new Uint8Array(256*4);
  for(let i=0;i<256;i++){const t=i/255*(n-1),k=Math.min(n-2,Math.floor(t)),u=t-k;for(let c=0;c<3;c++)a[i*4+c]=Math.round(255*(cols[k][c]+(cols[k+1][c]-cols[k][c])*u));a[i*4+3]=255}
  gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,a);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
const ENVS=['studio','softbox','horizon','sky','sunset','neon','galvure','stripes','rainbow','void','custom'];
const DSTY=['flow','ripple','swirl','melt','waves','blobs','turbulence','ferro'];
const PROFS=['round','chamfer','soft','ogee','flat','ledge'];
function ensure(S){glInit();const k=srcKey(S);
  if(k!==fKey){FIELD=buildField(maskFor(S));fKey=k;upField(FIELD)}
  const rk=S.grad.join();if(rk!==rKey){upRamp(rampTex,gl.TEXTURE1,S.grad);rKey=rk}
  const ek=S.egrad.join();if(ek!==eKey){upRamp(eRampTex,gl.TEXTURE2,S.egrad);eKey=ek}}
const blit=(prg,src,dst,vw,vh,set)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.fb:null);gl.viewport(0,0,vw,vh);gl.useProgram(prg);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,src.t);set&&set();gl.drawArrays(gl.TRIANGLES,0,3)};
function render(c,W,H,S,t){
  try{ensure(S)}catch(e){if(lastErr!==e.message){lastErr=e.message;say(glErr||e.message||String(e),1)}c.getContext('2d').clearRect(0,0,W,H);return}
  if(lastErr){lastErr='';say('')}
  if(GLC.width!==W)GLC.width=W;if(GLC.height!==H)GLC.height=H;
  const maxRb=gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),ss=(W*H<=1.6e6&&W*2<=maxRb&&H*2<=maxRb)?2:1,sw=W*ss,sh=H*ss;ensureTargets(sw,sh,W,H);
  const ph=2*Math.PI*t/LOOP;let yaw=S.yaw,pit=S.pitch,roll=S.roll,sweep=S.sweep;
  if(!TL.kf.length){yaw+=Math.sin(ph*Math.max(1,Math.round(S.swaycyc)))*28*S.sway+360*Math.round(S.spin)*t/LOOP;pit+=Math.sin(ph*Math.max(1,Math.round(S.swaycyc))*2+1)*5*S.sway}
  sweep+=360*Math.round(S.sweepSpin)*t/LOOP;
  const M=mmul(rotZ(roll*D2R),mmul(rotX(pit*D2R),rotY(yaw*D2R))),dist=Math.max(FIELD.ax/(.8*.3207*(W/H)),FIELD.ay/(.8*.3207))/S.objsize,V=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,-dist,1]),VP=mmul(persp(.62,W/H,.5,20),V);
  const md=FIELD.maxD,D=Math.min(.62,S.depth*md*(S.src==='text'?2:1.1)),b=Math.max(.003,S.bevel*md*(S.profile==='flat'?.12:1)),pt=PROFS.indexOf(S.profile);
  const rt=T.ms||T.sc;gl.bindFramebuffer(gl.FRAMEBUFFER,rt.fb);gl.viewport(0,0,sw,sh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  gl.useProgram(PM);const u=n=>U(PM,n);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fieldTex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rampTex);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,eRampTex);
  gl.uniform1i(u('uF'),0);gl.uniform1i(u('uRamp'),1);gl.uniform1i(u('uERamp'),2);
  gl.uniformMatrix4fv(u('uM'),false,M);gl.uniformMatrix4fv(u('uVP'),false,VP);gl.uniform3f(u('uCam'),0,0,dist);gl.uniform2f(u('uExt'),FIELD.ax,FIELD.ay);gl.uniform1f(u('uN'),GN);
  gl.uniform4f(u('uProf'),D,b,0,S.dome);gl.uniform1f(u('uPT'),pt);gl.uniform1f(u('uMaxD'),md);
  gl.uniform1f(u('uPh'),ph);gl.uniform1f(u('uSpd'),Math.round(S.dspeed));gl.uniform1f(u('uDamt'),S.damt);gl.uniform1f(u('uDscale'),S.dscale);gl.uniform1f(u('uDdet'),S.ddetail);gl.uniform1f(u('uDdir'),S.ddir*D2R);gl.uniform1f(u('uDseed'),S.dseed);gl.uniform1i(u('uDst'),DSTY.indexOf(S.dstyle));
  gl.uniform1i(u('uEnv'),ENVS.indexOf(S.env));gl.uniform1f(u('uEnvRot'),S.envrot*D2R);gl.uniform1f(u('uEnvInt'),S.envint);gl.uniform1f(u('uContrast'),S.contrast);gl.uniform1f(u('uHor'),S.hor);
  gl.uniform1f(u('uSweep'),sweep*D2R);gl.uniform1f(u('uSweepAmt'),S.sweepAmt);gl.uniform1f(u('uRough'),S.rough);gl.uniform1f(u('uIrid'),S.irid);gl.uniform1f(u('uFres'),S.fres);gl.uniform1f(u('uMap'),S.mapOn?1:0);
  gl.uniform3fv(u('uF0'),hex(S.f0));gl.uniform1f(u('uExp'),S.exposure*Math.pow(Math.max(0,S.emerge),2));
  for(const side of [1,-1]){gl.uniform1f(u('uSide'),side);gl.drawArrays(gl.TRIANGLES,0,GN*GN*6)}
  if(T.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.ms.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.sc.fb);gl.blitFramebuffer(0,0,sw,sh,0,0,sw,sh,gl.COLOR_BUFFER_BIT,gl.NEAREST)}
  gl.disable(gl.DEPTH_TEST);
  const hdr=FMT.hdr,thr=S.bthr,on=S.bloom>0||S.streak>0;
  if(on){
    const hw=T.a1.w,hh=T.a1.h,qw=T.b1.w,qh=T.b1.h,sc=Math.max(1,hw/540)*S.brad;
    const copy=(src,dst,thrv)=>blit(PB,src,dst,dst.w,dst.h,()=>{gl.uniform1i(U(PB,'uS'),3);gl.uniform2f(U(PB,'uTx'),1/src.w,1/src.h);gl.uniform1f(U(PB,'uThr'),thrv)});
    const blur=(src,dst,dx,dy,step)=>blit(PBL,src,dst,dst.w,dst.h,()=>{gl.uniform1i(U(PBL,'uS'),3);gl.uniform2f(U(PBL,'uD'),dx*step/src.w,dy*step/src.h)});
    copy(T.sc,T.a1,hdr?thr:thr*.9);copy(T.a1,T.b1,-1);
    blur(T.a1,T.a2,1,0,sc);blur(T.a2,T.a1,0,1,sc);blur(T.b1,T.b2,1,0,sc*1.4);blur(T.b2,T.b1,0,1,sc*1.4);
    if(S.streak>0){const q0=T.a1;copy(T.sc,T.x2,hdr?thr:thr*.9);blur(T.x2,T.x1,1,0,4*S.brad);blur(T.x1,T.x2,1,0,9*S.brad);blur(T.x2,T.x1,1,0,16*S.brad)}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(PC);
  const bind=(i,tx)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx.t)};bind(3,T.sc);bind(4,T.a1);bind(5,T.b1);bind(6,T.x1);
  gl.uniform1i(U(PC,'uS'),3);gl.uniform1i(U(PC,'uA'),4);gl.uniform1i(U(PC,'uB'),5);gl.uniform1i(U(PC,'uX'),6);
  gl.uniform1f(U(PC,'uBl'),on?S.bloom*1.1:0);gl.uniform1f(U(PC,'uSt'),on?S.streak*.9:0);gl.uniform1f(U(PC,'uCa'),S.ca);gl.uniform3fv(U(PC,'uTint'),hex(S.btint));
  gl.drawArrays(gl.TRIANGLES,0,3);
  const x=c.getContext('2d');x.clearRect(0,0,W,H);x.drawImage(GLC,0,0,W,H)}

return{render,addMedia,SHAPES,async loadLogo(){LOGOI=await loadImg('data:image/svg+xml;base64,'+LOGO_W)}};
})();
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show});
const MATS=[
 {id:'chrome',name:'Chrome',f0:'#f2f4f7',rough:0,irid:0,fres:.3,css:'linear-gradient(180deg,#e9f0f7 0 40%,#161a1f 50%,#c9d3de 51% 100%)'},
 {id:'mirror',name:'Mirror',f0:'#ffffff',rough:0,irid:0,fres:0,css:'linear-gradient(135deg,#8d949c,#fff 35%,#aab1b9 55%,#fff 78%,#7d8590)'},
 {id:'mercury',name:'Mercury',f0:'#dfe6ee',rough:.04,irid:0,fres:.5,css:'radial-gradient(circle at 35% 30%,#fff,#b8c2cc 45%,#424a52)'},
 {id:'gold',name:'Gold',f0:'#ffcf6b',rough:0,irid:0,fres:.2,css:'linear-gradient(135deg,#6e4f10,#f6d776 30%,#b8892a 52%,#fff0a8 72%,#8a6416)'},
 {id:'rose',name:'Rose gold',f0:'#f1a99a',rough:0,irid:0,fres:.2,css:'linear-gradient(135deg,#7a3f36,#f7c1b4 30%,#c9786a 52%,#ffd9cf 72%,#8a4a40)'},
 {id:'copper',name:'Copper',f0:'#e89a72',rough:.02,irid:0,fres:.2,css:'linear-gradient(135deg,#6a2e1d,#f0a283 30%,#b4603f 52%,#ffc8ac 72%,#7c3a24)'},
 {id:'black',name:'Black chrome',f0:'#4a4f57',rough:0,irid:0,fres:.6,css:'linear-gradient(135deg,#050607,#5b6068 35%,#111316 55%,#7a8088 78%,#050607)'},
 {id:'blue',name:'Blue chrome',f0:'#8fb8ff',rough:0,irid:0,fres:.3,css:'linear-gradient(135deg,#0b2a66,#9cc4ff 35%,#3a6fd0 55%,#dbe9ff 78%,#12307a)'},
 {id:'oil',name:'Oil slick',f0:'#e9ecef',rough:0,irid:1,fres:.4,css:'conic-gradient(from 30deg,#ff5bd0,#6a6cff,#2fe0ff,#5dff8a,#f4ff5a,#ff9a4a,#ff5bd0)'},
 {id:'red',name:'GALVURE red',f0:'#d8392c',rough:0,irid:0,fres:.4,css:'linear-gradient(135deg,#4a0400,#d0180d 35%,#A10700 55%,#F47F74 75%,#5f0500)'},
 {id:'lime',name:'Acid lime',f0:'#D4FD4F',rough:.02,irid:0,fres:.2,css:'linear-gradient(135deg,#3d5a00,#D4FD4F 35%,#9ac41a 55%,#f4ffc0 75%,#4e6c00)'},
 {id:'pearl',name:'Pearl',f0:'#f6efe9',rough:.28,irid:.35,fres:.6,css:'radial-gradient(circle at 35% 30%,#fff 0,#f6e9ff 25%,#bfe9ff 55%,#ffd9ec 80%)'},
 {id:'cyber',name:'Gradient map',f0:'#ffffff',rough:0,irid:0,fres:.2,mapOn:1,grad:['#0B0D10','#6a6cff','#ff5bd0','#ffffff'],css:'linear-gradient(135deg,#0B0D10,#6a6cff 40%,#ff5bd0 70%,#fff)'}];
const ENVTILES=[
 {id:'studio',name:'Studio',css:'linear-gradient(90deg,#111 0 20%,#eee 20% 26%,#111 26% 74%,#eee 74% 80%,#111 80%)'},
 {id:'softbox',name:'Softbox',css:'linear-gradient(180deg,#fff,#cfd3d8 55%,#2a2d31)'},
 {id:'horizon',name:'Horizon',css:'linear-gradient(180deg,#1f63f2,#e8f0ff 49%,#fff 50%,#4a2c18 52%,#050507)'},
 {id:'sky',name:'Sky',css:'linear-gradient(180deg,#1a58e0,#8fbcff 48%,#76807f 52%,#1e2324)'},
 {id:'sunset',name:'Sunset',css:'linear-gradient(180deg,#13084a,#e03a6c 40%,#ff9e38 50%,#4d1220 52%,#0d0612)'},
 {id:'neon',name:'Neon',css:'linear-gradient(90deg,#05050a 0 14%,#ff2fbf 14% 22%,#05050a 22% 46%,#1fd8ff 46% 54%,#05050a 54% 78%,#ff2fbf 78% 86%,#05050a 86%)'},
 {id:'galvure',name:'GALVURE',css:'linear-gradient(90deg,#0B0D10 0 12%,#A10700 12% 40%,#0B0D10 40% 60%,#F47F74 60% 70%,#0B0D10 70% 88%,#D4FD4F 88% 94%,#0B0D10 94%)'},
 {id:'stripes',name:'Stripes',css:'repeating-linear-gradient(180deg,#fff 0 7px,#0b0b0b 7px 14px)'},
 {id:'rainbow',name:'Rainbow',css:'linear-gradient(135deg,#ff5bd0,#6a6cff,#2fe0ff,#5dff8a,#f4ff5a,#ff9a4a)'},
 {id:'void',name:'Void bars',css:'linear-gradient(90deg,#020204 0 25%,#fff 25% 28%,#020204 28% 70%,#fff 70% 72%,#020204 72%)'},
 {id:'custom',name:'Custom',css:'linear-gradient(180deg,#6a6cff,#ff5bd0 50%,#0B0D10)'}];
const ENVDEF={studio:{hor:0,contrast:1,envint:1},softbox:{hor:0,contrast:1,envint:1},horizon:{hor:0,contrast:1,envint:1},sky:{hor:0,contrast:1,envint:1},sunset:{hor:0,contrast:1,envint:1},neon:{hor:0,contrast:1,envint:1},galvure:{hor:0,contrast:1,envint:1},stripes:{hor:0,contrast:1,envint:.9},rainbow:{hor:0,contrast:1,envint:1},void:{hor:0,contrast:1.1,envint:1},custom:{hor:0,contrast:1,envint:1}};
const PROFT=[
 {id:'round',name:'Round',svg:'<svg viewBox="0 0 60 40"><path d="M6 34 Q6 8 32 8 H54 V34" fill="none" stroke="#C4C8CB" stroke-width="3"/></svg>'},
 {id:'chamfer',name:'Chamfer',svg:'<svg viewBox="0 0 60 40"><path d="M6 34 L22 8 H54 V34" fill="none" stroke="#C4C8CB" stroke-width="3"/></svg>'},
 {id:'soft',name:'Soft',svg:'<svg viewBox="0 0 60 40"><path d="M6 34 C8 10 20 8 34 8 H54 V34" fill="none" stroke="#C4C8CB" stroke-width="3"/></svg>'},
 {id:'ogee',name:'Ogee',svg:'<svg viewBox="0 0 60 40"><path d="M6 34 C18 34 18 8 32 8 H54 V34" fill="none" stroke="#C4C8CB" stroke-width="3"/></svg>'},
 {id:'flat',name:'Sharp',svg:'<svg viewBox="0 0 60 40"><path d="M6 34 V12 Q6 8 10 8 H54 V34" fill="none" stroke="#C4C8CB" stroke-width="3"/></svg>'},
 {id:'ledge',name:'Ledge',svg:'<svg viewBox="0 0 60 40"><path d="M6 34 Q6 22 18 22 Q22 22 22 16 Q22 8 34 8 H54 V34" fill="none" stroke="#C4C8CB" stroke-width="3"/></svg>'}];
const DTILES=[['none','None','<svg viewBox="0 0 60 40"><path d="M6 20 H54" stroke="#C4C8CB" stroke-width="3" fill="none"/></svg>'],
 ['flow','Flow','<svg viewBox="0 0 60 40"><path d="M4 26 C14 6 24 34 34 18 S50 10 56 14" stroke="#C4C8CB" stroke-width="3" fill="none"/></svg>'],
 ['ripple','Ripple','<svg viewBox="0 0 60 40"><g fill="none" stroke="#C4C8CB" stroke-width="2.5"><circle cx="30" cy="20" r="5"/><circle cx="30" cy="20" r="11"/><circle cx="30" cy="20" r="18"/></g></svg>'],
 ['swirl','Swirl','<svg viewBox="0 0 60 40"><path d="M30 20 m0 0 a3 3 0 1 1 3 3 a7 7 0 1 1 -8 -7 a12 12 0 1 1 14 14" stroke="#C4C8CB" stroke-width="2.5" fill="none"/></svg>'],
 ['melt','Melt','<svg viewBox="0 0 60 40"><path d="M6 8 H54 M12 8 V30 M24 8 V22 M36 8 V34 M48 8 V18" stroke="#C4C8CB" stroke-width="4" stroke-linecap="round" fill="none"/></svg>'],
 ['waves','Waves','<svg viewBox="0 0 60 40"><path d="M2 14 q7 -9 14 0 t14 0 t14 0 t14 0 M2 28 q7 -9 14 0 t14 0 t14 0 t14 0" stroke="#C4C8CB" stroke-width="2.5" fill="none"/></svg>'],
 ['blobs','Blobs','<svg viewBox="0 0 60 40"><path d="M10 24 C6 10 22 6 28 14 C36 4 54 12 48 26 C46 36 30 36 24 32 C16 36 12 32 10 24Z" stroke="#C4C8CB" stroke-width="2.5" fill="none"/></svg>'],
 ['turbulence','Turbulence','<svg viewBox="0 0 60 40"><path d="M4 20 q4 -12 8 0 t8 0 q2 12 6 0 t8 0 q3 -14 8 0 t8 0" stroke="#C4C8CB" stroke-width="2.5" fill="none"/></svg>'],
 ['ferro','Spikes','<svg viewBox="0 0 60 40"><path d="M30 20 L30 4 M30 20 L46 10 M30 20 L56 20 M30 20 L46 32 M30 20 L30 38 M30 20 L14 32 M30 20 L4 20 M30 20 L14 10" stroke="#C4C8CB" stroke-width="2.5" fill="none"/></svg>']];
const LOOKS=[
 {id:'y2k',name:'Y2K Chrome',css:'linear-gradient(180deg,#1f63f2,#fff 49%,#4a2c18 52%,#050507)',s:{mat:'chrome',env:'horizon',profile:'round',bevel:.85,dome:.35,dstyle:'flow',damt:.7,bloom:.7,streak:.3,ca:.2,exposure:1.1}},
 {id:'mercury',name:'Mercury',css:'radial-gradient(circle at 35% 30%,#fff,#9aa6b2 45%,#2b3138)',s:{mat:'mercury',env:'studio',profile:'round',bevel:1,dome:.5,dstyle:'ripple',damt:.9,dscale:1,bloom:.4,streak:.1,ca:0}},
 {id:'galvure',name:'GALVURE red',css:'linear-gradient(135deg,#0B0D10,#A10700 40%,#F47F74 60%,#D4FD4F)',s:{mat:'red',env:'galvure',profile:'round',bevel:.8,dome:.3,dstyle:'flow',damt:.6,bloom:.8,streak:.35,ca:.1}},
 {id:'goldrush',name:'Gold rush',css:'linear-gradient(180deg,#13084a,#ff9e38 50%,#f6d776)',s:{mat:'gold',env:'sunset',profile:'soft',bevel:.9,dome:.4,dstyle:'waves',damt:.6,bloom:.9,streak:.4,ca:.1}},
 {id:'blacksun',name:'Black ice',css:'linear-gradient(135deg,#050607,#2fe0ff 50%,#ff2fbf)',s:{mat:'black',env:'neon',profile:'chamfer',bevel:.5,dome:.2,dstyle:'turbulence',damt:.6,bloom:1,streak:.5,ca:.3}},
 {id:'oil',name:'Oil slick',css:'conic-gradient(from 30deg,#ff5bd0,#6a6cff,#2fe0ff,#5dff8a,#f4ff5a,#ff5bd0)',s:{mat:'oil',env:'softbox',profile:'round',bevel:1,dome:.5,dstyle:'blobs',damt:.8,bloom:.5,streak:.15,ca:.1}},
 {id:'bluesteel',name:'Blue steel',css:'linear-gradient(180deg,#1a58e0,#8fbcff 48%,#1e2324)',s:{mat:'blue',env:'sky',profile:'ogee',bevel:.7,dome:.3,dstyle:'flow',damt:.5,bloom:.5,streak:.25,ca:.15}},
 {id:'rosemirror',name:'Rose mirror',css:'linear-gradient(135deg,#7a3f36,#f7c1b4 40%,#fff)',s:{mat:'rose',env:'studio',profile:'round',bevel:.9,dome:.35,dstyle:'swirl',damt:.55,bloom:.55,streak:.2,ca:0}},
 {id:'acidmelt',name:'Acid melt',css:'linear-gradient(135deg,#050507,#D4FD4F 50%,#3d5a00)',s:{mat:'lime',env:'void',profile:'soft',bevel:1,dome:.6,dstyle:'melt',damt:.9,bloom:1,streak:.3,ca:.2}},
 {id:'cyber',name:'Cyber map',css:'linear-gradient(135deg,#0B0D10,#6a6cff 40%,#ff5bd0 70%,#fff)',s:{mat:'cyber',env:'rainbow',profile:'round',bevel:.8,dome:.4,dstyle:'flow',damt:.8,bloom:.9,streak:.4,ca:.35}},
 {id:'venetian',name:'Venetian',css:'repeating-linear-gradient(180deg,#fff 0 6px,#111 6px 12px)',s:{mat:'mirror',env:'stripes',profile:'flat',bevel:.5,dome:.3,dstyle:'waves',damt:.4,bloom:.4,streak:.2,ca:.1}},
 {id:'ceramic',name:'Pearl gloss',css:'radial-gradient(circle at 35% 30%,#fff 0,#f6e9ff 25%,#bfe9ff 55%,#ffd9ec 80%)',s:{mat:'pearl',env:'softbox',profile:'round',bevel:1,dome:.5,dstyle:'blobs',damt:.35,bloom:.3,streak:0,ca:0}}];
function lcApplyMat(S,id){const m=MATS.find(q=>q.id===id);if(!m)return;S.f0=m.f0;S.rough=m.rough;S.irid=m.irid;S.fres=m.fres;S.mapOn=m.mapOn||0;if(m.grad)S.grad=m.grad.slice()}
function lcApplyEnv(S,id){const d=ENVDEF[id]||ENVDEF.studio;S.hor=d.hor;S.contrast=d.contrast;S.envint=d.envint}
function lcApplyLook(S,id){const L=LOOKS.find(q=>q.id===id);if(!L)return;const s=L.s;S.mat=s.mat;lcApplyMat(S,s.mat);S.env=s.env;lcApplyEnv(S,s.env);
  for(const k in s)if(k!=='mat'&&k!=='env')S[k]=s[k];S.look=id}
const THUMB=(x,w,h,fn)=>{x.fillStyle='#0B0D10';x.fillRect(0,0,w,h);fn(x,w,h)};
const TOOL={
  id:'liquid-chrome',name:'Liquid Chrome',filePrefix:'GALVURE_CHROME_',loopSeconds:6,hint:'Drag to turn',
  state:{src:'text',line1:'GALVURE',line2:'',weight:700,track:.04,gap:.1,slant:0,caps:1,shape:'sparkle',ownMode:'alpha',ownThr:.5,
    profile:'round',bevel:.85,depth:.9,dome:.35,
    mat:'chrome',f0:'#f2f4f7',rough:0,irid:0,fres:.3,mapOn:0,grad:['#0B0D10','#6a6cff','#ff5bd0','#ffffff'],
    env:'horizon',envrot:0,envint:1,contrast:1,hor:0,egrad:['#0B0D10','#6a6cff','#ff5bd0','#ffffff'],sweep:0,sweepAmt:.5,sweepSpin:1,
    dstyle:'flow',damt:.7,dscale:1.3,dspeed:1,ddetail:.4,ddir:0,dseed:0,
    bloom:.7,bthr:.85,brad:1,btint:'#ffffff',streak:.3,ca:.2,exposure:1.1,emerge:1,
    yaw:0,pitch:0,roll:0,objsize:.9,sway:.5,swaycyc:1,spin:0,look:'y2k'},
  pose:['yaw','pitch','roll','objsize','envrot','sweep','sweepAmt','damt','dscale','bloom','exposure','emerge','depth','bevel','dome','envint'],
  zoomKey:'objsize',presetTitle:'My chrome looks',presetNoun:'look',resetKeys:['yaw','pitch','roll'],
  presetKeys:['profile','bevel','depth','dome','mat','f0','rough','irid','fres','mapOn','grad','env','envrot','envint','contrast','hor','egrad','sweepAmt','sweepSpin','dstyle','damt','dscale','dspeed','ddetail','ddir','dseed','bloom','bthr','brad','btint','streak','ca','exposure'],
  tabs:[
   {id:'design',label:'Design',sections:[
    {title:'Looks',hint:'one tap sets material, light, shape and glow',controls:[{type:'tiles',key:'look',cols:4,onPick:(it,S)=>lcApplyLook(S,it.id),items:LOOKS.map(l=>({id:l.id,label:l.name,css:l.css}))}]},
    {title:'What to turn into metal',controls:[{type:'chips',key:'src',items:[['Text','text'],['GALVURE logo','logo'],['Shape','shape'],['Your file','own'],['The layers below','below']]},
      {type:'text',key:'line1',label:'Text',max:24,show:S=>S.src==='text'},{type:'text',key:'line2',label:'Second line',max:24,show:S=>S.src==='text'},
      {type:'tiles',key:'shape',cols:4,show:S=>S.src==='shape',items:LC.SHAPES.map(s=>({id:s.id,label:s.name,draw:(x,w,h)=>THUMB(x,w,h,(x,w,h)=>{x.save();x.translate(w*.15,h*.15);x.scale(.7,.7);x.fillStyle='#C4C8CB';s.d(x,w);x.fill(s.rule||'nonzero');x.restore()})}))},
      {type:'file',label:'Add a logo or picture (PNG, SVG, JPG, PDF, AI…)',onmedia:(m,S,api)=>LC.addMedia(m,S,api),show:S=>S.src==='own'},
      {type:'chips',key:'ownMode',items:[['Transparency','alpha'],['Dark = shape','dark'],['Light = shape','light']],show:S=>S.src==='own'||S.src==='below'},
      sl('ownThr','Threshold',.05,.95,.01,S=>(S.src==='own'||S.src==='below')&&S.ownMode!=='alpha')]},
    {title:'Type style',fold:true,controls:[{type:'chips',key:'weight',items:[['Regular',400],['Medium',500],['Semibold',600],['Bold',700]],show:S=>S.src==='text'},
      {type:'toggle',key:'caps',label:'Capitals',show:S=>S.src==='text'},sl('track','Letter spacing',-.05,.4,.005,S=>S.src==='text'),sl('gap','Line gap',-.2,.6,.01,S=>S.src==='text'&&!!S.line2),sl('slant','Slant',0,25,1,S=>S.src==='text')]}]},
   {id:'form',label:'Form',sections:[
    {title:'Edge profile',controls:[{type:'tiles',key:'profile',cols:3,items:PROFT.map(p=>({id:p.id,label:p.name,svg:p.svg}))},sl('bevel','Bevel size',.05,1,.01),sl('depth','Thickness',.15,2.5,.01),sl('dome','Face dome',0,1,.01)]},
    {title:'View',controls:[sl('objsize','Size',.4,1.5,.01),sl('yaw','Turn',-720,720,1),sl('pitch','Tilt',-68,68,1),sl('roll','Roll',-180,180,1)]},
    {title:'Motion',hint:'applies when no keyframes are set',fold:true,controls:[sl('sway','Sway amount',0,1.5,.01),sl('swaycyc','Sway cycles per loop',1,4,1),sl('spin','Full turns per loop',0,3,1)]},
    {title:'Background',controls:[{type:'background'}]}]},
   {id:'metal',label:'Metal',sections:[
    {title:'Material',controls:[{type:'tiles',key:'mat',cols:4,onPick:(it,S)=>lcApplyMat(S,it.id),items:MATS.map(m=>({id:m.id,label:m.name,css:m.css}))}]},
    {title:'Material settings',fold:true,controls:[{type:'color',key:'f0',label:'Tint colour',show:S=>!S.mapOn},sl('rough','Blur (brushed to satin)',0,1,.01),sl('irid','Iridescence',0,1,.01),sl('fres','Edge brightness',0,1,.01),
      {type:'toggle',key:'mapOn',label:'Colour map (grade the reflections)'},{type:'gradient',key:'grad',show:S=>!!S.mapOn}]},
    {title:'Environment',hint:'what the metal reflects',controls:[{type:'tiles',key:'env',cols:4,onPick:(it,S)=>lcApplyEnv(S,it.id),items:ENVTILES.map(e=>({id:e.id,label:e.name,css:e.css}))},
      {type:'gradient',key:'egrad',show:S=>S.env==='custom'},sl('envrot','Rotate environment',-180,180,1),sl('envint','Reflection brightness',.2,2.5,.01),sl('contrast','Contrast',.5,2.2,.01),sl('hor','Horizon height',-.6,.6,.01,S=>['horizon','sky','sunset','neon','custom'].includes(S.env))]},
    {title:'Light sweep',fold:true,controls:[sl('sweepAmt','Sweep strength',0,2,.01),sl('sweep','Sweep position',-180,180,1),sl('sweepSpin','Sweeps per loop',0,3,1)]}]},
   {id:'liquid',label:'Liquid',sections:[
    {title:'Distortion style',controls:[{type:'tiles',key:'dstyle',cols:5,items:DTILES.map(d=>({id:d[0],label:d[1],svg:d[2]}))},sl('damt','Amount',0,2,.01,S=>S.dstyle!=='none')]},
    {title:'Flow settings',fold:true,controls:[sl('dscale','Scale',.3,4,.01),sl('dspeed','Speed (cycles per loop)',0,8,1),sl('ddetail','Fine detail',0,1,.01),sl('ddir','Direction',0,360,1),sl('dseed','Pattern seed',0,100,1)]},
    {title:'Glow',controls:[sl('bloom','Bloom',0,2,.01),sl('streak','Light streaks',0,1.5,.01),sl('ca','Colour fringe',0,1,.01),sl('exposure','Exposure',.4,2.2,.01),sl('emerge','Emerge from black',0,1,.01)]},
    {title:'Glow settings',fold:true,controls:[sl('bthr','Bloom threshold',.2,1.6,.01),sl('brad','Bloom size',.4,3,.01),{type:'color',key:'btint',label:'Glow colour'}]}]}],
  motions:[
   ['Spin 360°',(c,D,mk)=>[mk(0,{},'linear'),mk(D,{yaw:c.yaw+360},'linear')]],
   ['Sway',(c,D,mk)=>[mk(0,{yaw:c.yaw-28}),mk(D/2,{yaw:c.yaw+28}),mk(D,{yaw:c.yaw-28})]],
   ['Light sweep',(c,D,mk)=>[mk(0,{sweep:-120,sweepAmt:Math.max(c.sweepAmt,1)},'linear'),mk(D,{sweep:240,sweepAmt:Math.max(c.sweepAmt,1)},'linear')]],
   ['Emerge from black',(c,D,mk)=>[mk(0,{emerge:0,objsize:c.objsize*.85}),mk(D*.6,{emerge:1,objsize:c.objsize}),mk(D,{emerge:1,objsize:c.objsize})]],
   ['Melt in',(c,D,mk)=>[mk(0,{damt:2,bevel:1}),mk(D,{damt:Math.min(c.damt,.8)})]],
   ['Inflate',(c,D,mk)=>[mk(0,{depth:.2,dome:0}),mk(D,{depth:c.depth,dome:c.dome})]],
   ['Push in',(c,D,mk)=>[mk(0,{objsize:c.objsize*.75,yaw:c.yaw-20}),mk(D,{objsize:c.objsize*1.1,yaw:c.yaw+15})]]],
  drag(dx,dy,S){S.yaw+=dx*.46;S.pitch=Math.max(-68,Math.min(68,S.pitch+dy*.46))},
  onChange(key,S){if(!S.line1&&!S.line2)S.line1='GALVURE'},
  async init(S,api){try{await LC.loadLogo()}catch(e){api.say('The GALVURE logo could not be loaded.',1)}
    try{await Promise.all([400,500,600,700].map(w=>document.fonts.load(w+' 100px Archivo')))}catch(e){}api.changed('src')},
  async onFile(file,S,api){try{api.say('Reading '+file.name+'…');await LC.addMedia(await MEDIA.load(file),S,api)}catch(e){api.say(e&&e.message||String(e),1)}},
  render(c,W,H,S,t){LC.render(c,W,H,S,t)}
};

return {TOOL,LOOKS,lcApplyLook};
})(PX('lc'));
const CIX=(function(S){
const ICONS={"star":{"c":"Brand & awards","f":"M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z","b":"M243,96a20.33,20.33,0,0,0-17.74-14l-56.59-4.57L146.83,24.62a20.36,20.36,0,0,0-37.66,0L87.35,77.44,30.76,82A20.45,20.45,0,0,0,19.1,117.88l43.18,37.24-13.2,55.7A20.37,20.37,0,0,0,79.57,233L128,203.19,176.43,233a20.39,20.39,0,0,0,30.49-22.15l-13.2-55.7,43.18-37.24A20.43,20.43,0,0,0,243,96ZM172.53,141.7a12,12,0,0,0-3.84,11.86L181.58,208l-47.29-29.08a12,12,0,0,0-12.58,0L74.42,208l12.89-54.4a12,12,0,0,0-3.84-11.86L41.2,105.24l55.4-4.47a12,12,0,0,0,10.13-7.38L128,41.89l21.27,51.5a12,12,0,0,0,10.13,7.38l55.4,4.47Z"},"heart":{"c":"Brand & awards","f":"M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z","b":"M178,36c-20.09,0-37.92,7.93-50,21.56C115.92,43.93,98.09,36,78,36a66.08,66.08,0,0,0-66,66c0,72.34,105.81,130.14,110.31,132.57a12,12,0,0,0,11.38,0C138.19,232.14,244,174.34,244,102A66.08,66.08,0,0,0,178,36Zm-5.49,142.36A328.69,328.69,0,0,1,128,210.16a328.69,328.69,0,0,1-44.51-31.8C61.82,159.77,36,131.42,36,102A42,42,0,0,1,78,60c17.8,0,32.7,9.4,38.89,24.54a12,12,0,0,0,22.22,0C145.3,69.4,160.2,60,178,60a42,42,0,0,1,42,42C220,131.42,194.18,159.77,172.51,178.36Z"},"crown":{"c":"Brand & awards","f":"M248,80a28,28,0,1,0-51.12,15.77l-26.79,33L146,73.4a28,28,0,1,0-36.06,0L85.91,128.74l-26.79-33a28,28,0,1,0-26.6,12L47,194.63A16,16,0,0,0,62.78,208H193.22A16,16,0,0,0,209,194.63l14.47-86.85A28,28,0,0,0,248,80ZM128,40a12,12,0,1,1-12,12A12,12,0,0,1,128,40ZM24,80A12,12,0,1,1,36,92,12,12,0,0,1,24,80ZM220,92a12,12,0,1,1,12-12A12,12,0,0,1,220,92Z","b":"M252,80a32,32,0,1,0-60,15.45l-20.86,25.66L150.82,74.4a32,32,0,1,0-45.64,0L84.87,121.11,64,95.45a32,32,0,1,0-35,15.78l14,84.06A19.94,19.94,0,0,0,62.78,212H193.22A19.94,19.94,0,0,0,213,195.29l14-84.06A32.05,32.05,0,0,0,252,80Zm-32-8a8,8,0,1,1-8,8A8,8,0,0,1,220,72ZM128,44a8,8,0,1,1-8,8A8,8,0,0,1,128,44ZM36,72a8,8,0,1,1-8,8A8,8,0,0,1,36,72ZM189.83,188H66.17L55.29,122.78l23.4,28.79A12,12,0,0,0,88,156a12.87,12.87,0,0,0,1.63-.11,12,12,0,0,0,9.37-7.1L127.18,84l.82,0,.82,0L157,148.79a12,12,0,0,0,9.37,7.1A12.87,12.87,0,0,0,168,156a12,12,0,0,0,9.31-4.43l23.4-28.79Z"},"crown-simple":{"c":"Brand & awards","f":"M239.75,90.81c0,.11,0,.21-.07.32L217,195a16,16,0,0,1-15.72,13H54.71A16,16,0,0,1,39,195L16.32,91.13c0-.11-.05-.21-.07-.32A16,16,0,0,1,44,77.39l33.67,36.29,35.8-80.29a1,1,0,0,0,0-.1,16,16,0,0,1,29.06,0,1,1,0,0,0,0,.1l35.8,80.29L212,77.39a16,16,0,0,1,27.71,13.42Z","b":"M232.63,70a19.82,19.82,0,0,0-23.55,4.71l-29.52,31.82L146.22,31.76l-.06-.14a20,20,0,0,0-36.32,0l-.06.14L76.44,106.52,46.92,74.7a20,20,0,0,0-34.6,16.81c0,.16.06.31.09.47L35.07,195.76A20,20,0,0,0,54.71,212H201.29a20,20,0,0,0,19.64-16.24L243.59,92c0-.16.07-.31.09-.47A19.82,19.82,0,0,0,232.63,70ZM198.06,188H57.94L39.06,101.51,71.2,136.16A12,12,0,0,0,91,132.89l37-83.07,37,83.07a12,12,0,0,0,19.76,3.27l32.14-34.65Z"},"diamond":{"c":"Brand & awards","f":"M240,128a15.85,15.85,0,0,1-4.67,11.28l-96.05,96.06a16,16,0,0,1-22.56,0h0l-96-96.06a16,16,0,0,1,0-22.56l96.05-96.06a16,16,0,0,1,22.56,0l96.05,96.06A15.85,15.85,0,0,1,240,128Z","b":"M238.16,113.89,142.1,17.83a20,20,0,0,0-28.21,0l-96,96.06a20,20,0,0,0,0,28.22l96.05,96.06h0a20,20,0,0,0,28.21,0l96-96.06a20,20,0,0,0,0-28.22ZM128,218.33,37.68,128,128,37.67,218.32,128Z"},"trophy":{"c":"Brand & awards","f":"M232,64H208V48a8,8,0,0,0-8-8H56a8,8,0,0,0-8,8V64H24A16,16,0,0,0,8,80V96a40,40,0,0,0,40,40h3.65A80.13,80.13,0,0,0,120,191.61V216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16H136V191.58c31.94-3.23,58.44-25.64,68.08-55.58H208a40,40,0,0,0,40-40V80A16,16,0,0,0,232,64ZM48,120A24,24,0,0,1,24,96V80H48v32q0,4,.39,8ZM232,96a24,24,0,0,1-24,24h-.5a81.81,81.81,0,0,0,.5-8.9V80h24Z","b":"M232,60H212V48a12,12,0,0,0-12-12H56A12,12,0,0,0,44,48V60H24A20,20,0,0,0,4,80V96a44.05,44.05,0,0,0,44,44h.77A84.18,84.18,0,0,0,116,195.15V212H96a12,12,0,0,0,0,24h64a12,12,0,0,0,0-24H140V195.11c30.94-4.51,56.53-26.2,67-55.11h1a44.05,44.05,0,0,0,44-44V80A20,20,0,0,0,232,60ZM28,96V84H44v28c0,1.21,0,2.41.09,3.61A20,20,0,0,1,28,96Zm160,15.1c0,33.33-26.71,60.65-59.54,60.9A60,60,0,0,1,68,112V60H188ZM228,96a20,20,0,0,1-16.12,19.62c.08-1.5.12-3,.12-4.52V84h16Z"},"medal":{"c":"Brand & awards","f":"M216,96A88,88,0,1,0,72,163.83V240a8,8,0,0,0,11.58,7.16L128,225l44.43,22.21A8.07,8.07,0,0,0,176,248a8,8,0,0,0,8-8V163.83A87.85,87.85,0,0,0,216,96ZM56,96a72,72,0,1,1,72,72A72.08,72.08,0,0,1,56,96Zm16,0a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z","b":"M220,96A92,92,0,1,0,68,165.69V240a12,12,0,0,0,17.37,10.73L128,229.42l42.64,21.31A12,12,0,0,0,188,240V165.69A91.86,91.86,0,0,0,220,96ZM60,96a68,68,0,1,1,68,68A68.07,68.07,0,0,1,60,96ZM164,220.59l-30.64-15.32a12,12,0,0,0-10.74,0L92,220.58V180.66a92,92,0,0,0,72,0ZM128,148A52,52,0,1,0,76,96,52.06,52.06,0,0,0,128,148Zm0-80a28,28,0,1,1-28,28A28,28,0,0,1,128,68Z"},"seal-check":{"c":"Brand & awards","f":"M225.86,102.82c-3.77-3.94-7.67-8-9.14-11.57-1.36-3.27-1.44-8.69-1.52-13.94-.15-9.76-.31-20.82-8-28.51s-18.75-7.85-28.51-8c-5.25-.08-10.67-.16-13.94-1.52-3.56-1.47-7.63-5.37-11.57-9.14C146.28,23.51,138.44,16,128,16s-18.27,7.51-25.18,14.14c-3.94,3.77-8,7.67-11.57,9.14C88,40.64,82.56,40.72,77.31,40.8c-9.76.15-20.82.31-28.51,8S41,67.55,40.8,77.31c-.08,5.25-.16,10.67-1.52,13.94-1.47,3.56-5.37,7.63-9.14,11.57C23.51,109.72,16,117.56,16,128s7.51,18.27,14.14,25.18c3.77,3.94,7.67,8,9.14,11.57,1.36,3.27,1.44,8.69,1.52,13.94.15,9.76.31,20.82,8,28.51s18.75,7.85,28.51,8c5.25.08,10.67.16,13.94,1.52,3.56,1.47,7.63,5.37,11.57,9.14C109.72,232.49,117.56,240,128,240s18.27-7.51,25.18-14.14c3.94-3.77,8-7.67,11.57-9.14,3.27-1.36,8.69-1.44,13.94-1.52,9.76-.15,20.82-.31,28.51-8s7.85-18.75,8-28.51c.08-5.25.16-10.67,1.52-13.94,1.47-3.56,5.37-7.63,9.14-11.57C232.49,146.28,240,138.44,240,128S232.49,109.73,225.86,102.82Zm-52.2,6.84-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z","b":"M228.75,100.05c-3.52-3.67-7.15-7.46-8.34-10.33-1.06-2.56-1.14-7.83-1.21-12.47-.15-10-.34-22.44-9.18-31.27s-21.27-9-31.27-9.18c-4.64-.07-9.91-.15-12.47-1.21-2.87-1.19-6.66-4.82-10.33-8.34C148.87,20.46,140.05,12,128,12s-20.87,8.46-27.95,15.25c-3.67,3.52-7.46,7.15-10.33,8.34-2.56,1.06-7.83,1.14-12.47,1.21C67.25,37,54.81,37.14,46,46S37,67.25,36.8,77.25c-.07,4.64-.15,9.91-1.21,12.47-1.19,2.87-4.82,6.66-8.34,10.33C20.46,107.13,12,116,12,128S20.46,148.87,27.25,156c3.52,3.67,7.15,7.46,8.34,10.33,1.06,2.56,1.14,7.83,1.21,12.47.15,10,.34,22.44,9.18,31.27s21.27,9,31.27,9.18c4.64.07,9.91.15,12.47,1.21,2.87,1.19,6.66,4.82,10.33,8.34C107.13,235.54,116,244,128,244s20.87-8.46,27.95-15.25c3.67-3.52,7.46-7.15,10.33-8.34,2.56-1.06,7.83-1.14,12.47-1.21,10-.15,22.44-.34,31.27-9.18s9-21.27,9.18-31.27c.07-4.64.15-9.91,1.21-12.47,1.19-2.87,4.82-6.66,8.34-10.33C235.54,148.87,244,140.05,244,128S235.54,107.13,228.75,100.05Zm-17.32,39.29c-4.82,5-10.28,10.72-13.19,17.76-2.82,6.8-2.93,14.16-3,21.29-.08,5.36-.19,12.71-2.15,14.66s-9.3,2.07-14.66,2.15c-7.13.11-14.49.22-21.29,3-7,2.91-12.73,8.37-17.76,13.19C135.78,214.84,130.4,220,128,220s-7.78-5.16-11.34-8.57c-5-4.82-10.72-10.28-17.76-13.19-6.8-2.82-14.16-2.93-21.29-3-5.36-.08-12.71-.19-14.66-2.15s-2.07-9.3-2.15-14.66c-.11-7.13-.22-14.49-3-21.29-2.91-7-8.37-12.73-13.19-17.76C41.16,135.78,36,130.4,36,128s5.16-7.78,8.57-11.34c4.82-5,10.28-10.72,13.19-17.76,2.82-6.8,2.93-14.16,3-21.29C60.88,72.25,61,64.9,63,63s9.3-2.07,14.66-2.15c7.13-.11,14.49-.22,21.29-3,7-2.91,12.73-8.37,17.76-13.19C120.22,41.16,125.6,36,128,36s7.78,5.16,11.34,8.57c5,4.82,10.72,10.28,17.76,13.19,6.8,2.82,14.16,2.93,21.29,3,5.36.08,12.71.19,14.66,2.15s2.07,9.3,2.15,14.66c.11,7.13.22,14.49,3,21.29,2.91,7,8.37,12.73,13.19,17.76,3.41,3.56,8.57,8.94,8.57,11.34S214.84,135.78,211.43,139.34ZM176.49,95.51a12,12,0,0,1,0,17l-56,56a12,12,0,0,1-17,0l-24-24a12,12,0,1,1,17-17L112,143l47.51-47.52A12,12,0,0,1,176.49,95.51Z"},"certificate":{"c":"Brand & awards","f":"M232,86.53V56a16,16,0,0,0-16-16H40A16,16,0,0,0,24,56V184a16,16,0,0,0,16,16H160v24A8,8,0,0,0,172,231l24-13.74L220,231A8,8,0,0,0,232,224V161.47a51.88,51.88,0,0,0,0-74.94ZM128,144H72a8,8,0,0,1,0-16h56a8,8,0,0,1,0,16Zm0-32H72a8,8,0,0,1,0-16h56a8,8,0,0,1,0,16Zm88,98.21-16-9.16a8,8,0,0,0-7.94,0l-16,9.16V172a51.88,51.88,0,0,0,40,0ZM196,160a36,36,0,1,1,36-36A36,36,0,0,1,196,160Z","b":"M128,140a12,12,0,0,1-12,12H72a12,12,0,0,1,0-24h44A12,12,0,0,1,128,140ZM116,88H72a12,12,0,0,0,0,24h44a12,12,0,0,0,0-24Zm120,79.14V228a12,12,0,0,1-17.95,10.42L196,225.82,174,238.42A12,12,0,0,1,156,228V204H40a20,20,0,0,1-20-20V56A20,20,0,0,1,40,36H216a20,20,0,0,1,20,20V88.86a55.87,55.87,0,0,1,0,78.28ZM196,160a32,32,0,1,0-32-32A32,32,0,0,0,196,160Zm-40,20V167.14a56,56,0,0,1,56-92.8V60H44V180Zm56,27.32V181.66a55.87,55.87,0,0,1-32,0v25.66l10.05-5.74a12,12,0,0,1,11.9,0Z"},"shield-check":{"c":"Brand & awards","f":"M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.26,47,25.53a8,8,0,0,0,4.2,0c1-.27,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-34.32,69.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z","b":"M208,36H48A20,20,0,0,0,28,56v56c0,54.29,26.32,87.22,48.4,105.29,23.71,19.39,47.44,26,48.44,26.29a12.1,12.1,0,0,0,6.32,0c1-.28,24.73-6.9,48.44-26.29,22.08-18.07,48.4-51,48.4-105.29V56A20,20,0,0,0,208,36Zm-4,76c0,35.71-13.09,64.69-38.91,86.15A126.28,126.28,0,0,1,128,219.38a126.14,126.14,0,0,1-37.09-21.23C65.09,176.69,52,147.71,52,112V60H204ZM79.51,144.49a12,12,0,1,1,17-17L112,143l47.51-47.52a12,12,0,0,1,17,17l-56,56a12,12,0,0,1-17,0Z"},"shield-star":{"c":"Brand & awards","f":"M208,40H48A16,16,0,0,0,32,56v56c0,52.72,25.52,84.67,46.93,102.19,23.06,18.86,46,25.27,47,25.53a8,8,0,0,0,4.2,0c1-.26,23.91-6.67,47-25.53C198.48,196.67,224,164.72,224,112V56A16,16,0,0,0,208,40Zm-37,87.43-30.31,12.12L158.4,163.2a8,8,0,1,1-12.8,9.6L128,149.33,110.4,172.8a8,8,0,1,1-12.8-9.6l17.74-23.65L85,127.43A8,8,0,1,1,91,112.57l29,11.61V96a8,8,0,0,1,16,0v28.18l29-11.61A8,8,0,1,1,171,127.43Z","b":"M76.86,115.54a12,12,0,0,1,15.6-6.68L116,118.28V96a12,12,0,0,1,24,0v22.28l23.54-9.42a12,12,0,0,1,8.92,22.28L147,141.33,161.6,160.8a12,12,0,1,1-19.2,14.4L128,156l-14.4,19.2a12,12,0,1,1-19.2-14.4L109,141.33,83.54,131.14A12,12,0,0,1,76.86,115.54ZM228,56v56c0,54.29-26.32,87.22-48.4,105.29-23.71,19.39-47.44,26-48.44,26.29a12.1,12.1,0,0,1-6.32,0c-1-.28-24.73-6.9-48.44-26.29C54.32,199.22,28,166.29,28,112V56A20,20,0,0,1,48,36H208A20,20,0,0,1,228,56Zm-24,4H52v52c0,35.71,13.09,64.69,38.91,86.15A126.14,126.14,0,0,0,128,219.38a126.28,126.28,0,0,0,37.09-21.23C190.91,176.69,204,147.71,204,112Z"},"sparkle":{"c":"Brand & awards","f":"M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z","b":"M199,125.31l-49.88-18.39L130.69,57a19.92,19.92,0,0,0-37.38,0L74.92,106.92,25,125.31a19.92,19.92,0,0,0,0,37.38l49.88,18.39L93.31,231a19.92,19.92,0,0,0,37.38,0l18.39-49.88L199,162.69a19.92,19.92,0,0,0,0-37.38Zm-63.38,35.16a12,12,0,0,0-7.11,7.11L112,212.28l-16.47-44.7a12,12,0,0,0-7.11-7.11L43.72,144l44.7-16.47a12,12,0,0,0,7.11-7.11L112,75.72l16.47,44.7a12,12,0,0,0,7.11,7.11L180.28,144ZM140,40a12,12,0,0,1,12-12h12V16a12,12,0,0,1,24,0V28h12a12,12,0,0,1,0,24H188V64a12,12,0,0,1-24,0V52H152A12,12,0,0,1,140,40ZM252,88a12,12,0,0,1-12,12h-4v4a12,12,0,0,1-24,0v-4h-4a12,12,0,0,1,0-24h4V72a12,12,0,0,1,24,0v4h4A12,12,0,0,1,252,88Z"},"seal":{"c":"Brand & awards","f":"M240,128c0,10.44-7.51,18.27-14.14,25.18-3.77,3.94-7.67,8-9.14,11.57-1.36,3.27-1.44,8.69-1.52,13.94-.15,9.76-.31,20.82-8,28.51s-18.75,7.85-28.51,8c-5.25.08-10.67.16-13.94,1.52-3.57,1.47-7.63,5.37-11.57,9.14C146.27,232.49,138.44,240,128,240s-18.27-7.51-25.18-14.14c-3.94-3.77-8-7.67-11.57-9.14-3.27-1.36-8.69-1.44-13.94-1.52-9.76-.15-20.82-.31-28.51-8s-7.85-18.75-8-28.51c-.08-5.25-.16-10.67-1.52-13.94-1.47-3.57-5.37-7.63-9.14-11.57C23.51,146.27,16,138.44,16,128s7.51-18.27,14.14-25.18c3.77-3.94,7.67-8,9.14-11.57,1.36-3.27,1.44-8.69,1.52-13.94.15-9.76.31-20.82,8-28.51s18.75-7.85,28.51-8c5.25-.08,10.67-.16,13.94-1.52,3.57-1.47,7.63-5.37,11.57-9.14C109.73,23.51,117.56,16,128,16s18.27,7.51,25.18,14.14c3.94,3.77,8,7.67,11.57,9.14,3.27,1.36,8.69,1.44,13.94,1.52,9.76.15,20.82.31,28.51,8s7.85,18.75,8,28.51c.08,5.25.16,10.67,1.52,13.94,1.47,3.57,5.37,7.63,9.14,11.57C232.49,109.73,240,117.56,240,128Z","b":"M228.75,100.05c-3.52-3.67-7.15-7.46-8.34-10.33-1.06-2.56-1.14-7.83-1.21-12.47-.15-10-.34-22.44-9.18-31.27s-21.27-9-31.27-9.18c-4.64-.07-9.91-.15-12.47-1.21-2.87-1.19-6.66-4.82-10.33-8.34C148.87,20.46,140.05,12,128,12s-20.87,8.46-27.95,15.25c-3.67,3.52-7.46,7.15-10.33,8.34-2.56,1.06-7.83,1.14-12.47,1.21C67.25,37,54.81,37.14,46,46S37,67.25,36.8,77.25c-.07,4.64-.15,9.91-1.21,12.47-1.19,2.87-4.82,6.66-8.34,10.33C20.46,107.13,12,116,12,128S20.46,148.87,27.25,156c3.52,3.67,7.15,7.46,8.34,10.33,1.06,2.56,1.14,7.83,1.21,12.47.15,10,.34,22.44,9.18,31.27s21.27,9,31.27,9.18c4.64.07,9.91.15,12.47,1.21,2.87,1.19,6.66,4.82,10.33,8.34C107.13,235.54,116,244,128,244s20.87-8.46,27.95-15.25c3.67-3.52,7.46-7.15,10.33-8.34,2.56-1.06,7.83-1.14,12.47-1.21,10-.15,22.44-.34,31.27-9.18s9-21.27,9.18-31.27c.07-4.64.15-9.91,1.21-12.47,1.19-2.87,4.82-6.66,8.34-10.33C235.54,148.87,244,140.05,244,128S235.54,107.13,228.75,100.05Zm-17.32,39.29c-4.82,5-10.28,10.72-13.2,17.76-2.81,6.8-2.92,14.16-3,21.29-.08,5.36-.19,12.71-2.15,14.66s-9.3,2.07-14.66,2.15c-7.13.11-14.49.22-21.29,3-7,2.91-12.74,8.37-17.76,13.19C135.78,214.84,130.4,220,128,220s-7.78-5.16-11.34-8.57c-5-4.82-10.72-10.28-17.76-13.2-6.8-2.81-14.16-2.92-21.29-3-5.36-.08-12.71-.19-14.66-2.15s-2.07-9.3-2.15-14.66c-.11-7.13-.22-14.49-3-21.29-2.92-7-8.38-12.73-13.2-17.76C41.16,135.78,36,130.4,36,128s5.16-7.78,8.57-11.34c4.82-5,10.28-10.72,13.2-17.76,2.81-6.8,2.92-14.16,3-21.29C60.88,72.25,61,64.9,63,63s9.3-2.07,14.66-2.15c7.13-.11,14.49-.22,21.29-3,7-2.91,12.74-8.37,17.76-13.19C120.22,41.16,125.6,36,128,36s7.78,5.16,11.34,8.57c5,4.82,10.72,10.28,17.76,13.2,6.8,2.81,14.16,2.92,21.29,3,5.36.08,12.71.19,14.66,2.15s2.07,9.3,2.15,14.66c.11,7.13.22,14.49,3,21.29,2.92,7,8.38,12.73,13.2,17.76,3.41,3.56,8.57,8.94,8.57,11.34S214.84,135.78,211.43,139.34Z"},"sun":{"c":"Brand & awards","f":"M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm8,24a64,64,0,1,0,64,64A64.07,64.07,0,0,0,128,64ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z","b":"M116,36V20a12,12,0,0,1,24,0V36a12,12,0,0,1-24,0Zm80,92a68,68,0,1,1-68-68A68.07,68.07,0,0,1,196,128Zm-24,0a44,44,0,1,0-44,44A44.05,44.05,0,0,0,172,128ZM51.51,68.49a12,12,0,1,0,17-17l-12-12a12,12,0,0,0-17,17Zm0,119-12,12a12,12,0,0,0,17,17l12-12a12,12,0,1,0-17-17ZM196,72a12,12,0,0,0,8.49-3.51l12-12a12,12,0,0,0-17-17l-12,12A12,12,0,0,0,196,72Zm8.49,115.51a12,12,0,0,0-17,17l12,12a12,12,0,0,0,17-17ZM48,128a12,12,0,0,0-12-12H20a12,12,0,0,0,0,24H36A12,12,0,0,0,48,128Zm80,80a12,12,0,0,0-12,12v16a12,12,0,0,0,24,0V220A12,12,0,0,0,128,208Zm108-92H220a12,12,0,0,0,0,24h16a12,12,0,0,0,0-24Z"},"moon-stars":{"c":"Brand & awards","f":"M240,96a8,8,0,0,1-8,8H216v16a8,8,0,0,1-16,0V104H184a8,8,0,0,1,0-16h16V72a8,8,0,0,1,16,0V88h16A8,8,0,0,1,240,96ZM144,56h8v8a8,8,0,0,0,16,0V56h8a8,8,0,0,0,0-16h-8V32a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16Zm65.14,94.33A88.07,88.07,0,0,1,105.67,46.86a8,8,0,0,0-10.6-9.06A96,96,0,1,0,218.2,160.93a8,8,0,0,0-9.06-10.6Z","b":"M244,96a12,12,0,0,1-12,12H220v12a12,12,0,0,1-24,0V108H184a12,12,0,0,1,0-24h12V72a12,12,0,0,1,24,0V84h12A12,12,0,0,1,244,96ZM144,60h4v4a12,12,0,0,0,24,0V60h4a12,12,0,0,0,0-24h-4V32a12,12,0,0,0-24,0v4h-4a12,12,0,0,0,0,24Zm75.81,90.38A12,12,0,0,1,222,162.3,100,100,0,1,1,93.7,34a12,12,0,0,1,15.89,13.6A85.12,85.12,0,0,0,108,64a84.09,84.09,0,0,0,84,84,85.22,85.22,0,0,0,16.37-1.59A12,12,0,0,1,219.81,150.38ZM190,172A108.13,108.13,0,0,1,84,66,76,76,0,1,0,190,172Z"},"flame":{"c":"Brand & awards","f":"M173.79,51.48a221.25,221.25,0,0,0-41.67-34.34,8,8,0,0,0-8.24,0A221.25,221.25,0,0,0,82.21,51.48C54.59,80.48,40,112.47,40,144a88,88,0,0,0,176,0C216,112.47,201.41,80.48,173.79,51.48ZM96,184c0-27.67,22.53-47.28,32-54.3,9.48,7,32,26.63,32,54.3a32,32,0,0,1-64,0Z","b":"M176.69,48.72a225,225,0,0,0-42.52-35,12,12,0,0,0-12.34,0,225,225,0,0,0-42.52,35C51,78.47,36,111.42,36,144a92,92,0,0,0,184,0C220,111.42,205,78.47,176.69,48.72ZM100,184c0-13.33,5.53-26.26,16.45-38.45A93,93,0,0,1,128,134.72a93,93,0,0,1,11.55,10.83C150.47,157.74,156,170.67,156,184a28,28,0,0,1-56,0Zm79.84,3.94c.09-1.3.16-2.61.16-3.94,0-46.26-44-73.17-45.83-74.29a12,12,0,0,0-12.34,0C120,110.83,76,137.74,76,184c0,1.33.07,2.64.16,3.94A67.68,67.68,0,0,1,60,144c0-26.52,12.21-52.86,36.28-78.3A213.07,213.07,0,0,1,128,38.39C145.82,50.86,196,90.71,196,144A67.68,67.68,0,0,1,179.84,187.94Z"},"lightning":{"c":"Brand & awards","f":"M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z","b":"M219.71,117.38a12,12,0,0,0-7.25-8.52L161.28,88.39l10.59-70.61a12,12,0,0,0-20.64-10l-112,120a12,12,0,0,0,4.31,19.33l51.18,20.47L84.13,238.22a12,12,0,0,0,20.64,10l112-120A12,12,0,0,0,219.71,117.38ZM113.6,203.55l6.27-41.77a12,12,0,0,0-7.41-12.92L68.74,131.37,142.4,52.45l-6.27,41.77a12,12,0,0,0,7.41,12.92l43.72,17.49Z"},"fire":{"c":"Brand & awards","f":"M143.38,17.85a8,8,0,0,0-12.63,3.41l-22,60.41L84.59,58.26a8,8,0,0,0-11.93.89C51,87.53,40,116.08,40,144a88,88,0,0,0,176,0C216,84.55,165.21,36,143.38,17.85Zm40.51,135.49a57.6,57.6,0,0,1-46.56,46.55A7.65,7.65,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z","b":"M177.62,159.6a52,52,0,0,1-34,34,12.2,12.2,0,0,1-3.6.55,12,12,0,0,1-3.6-23.45,28,28,0,0,0,18.32-18.32,12,12,0,0,1,22.9,7.2ZM220,144a92,92,0,0,1-184,0c0-28.81,11.27-58.18,33.48-87.28a12,12,0,0,1,17.9-1.33L107.07,74.5,127,19.89a12,12,0,0,1,18.94-5.12C168.2,33.25,220,82.85,220,144Zm-24,0c0-41.71-30.61-78.39-52.52-99.29l-20.21,55.4a12,12,0,0,1-19.63,4.5L80.71,82.36C67,103.38,60,124.06,60,144a68,68,0,0,0,136,0Z"},"rocket":{"c":"Brand & awards","f":"M152,224a8,8,0,0,1-8,8H112a8,8,0,0,1,0-16h32A8,8,0,0,1,152,224Zm71.62-68.17-12.36,55.63a16,16,0,0,1-25.51,9.11L158.51,200h-61L70.25,220.57a16,16,0,0,1-25.51-9.11L32.38,155.83a16.09,16.09,0,0,1,3.32-13.71l28.56-34.26a123.07,123.07,0,0,1,8.57-36.67c12.9-32.34,36-52.63,45.37-59.85a16,16,0,0,1,19.6,0c9.34,7.22,32.47,27.51,45.37,59.85a123.07,123.07,0,0,1,8.57,36.67l28.56,34.26A16.09,16.09,0,0,1,223.62,155.83Zm-139.23,34Q68.28,160.5,64.83,132.16L48,152.36,60.36,208l.18-.13ZM140,100a12,12,0,1,0-12,12A12,12,0,0,0,140,100Zm68,52.36-16.83-20.2q-3.42,28.28-19.56,57.69l23.85,18,.18.13Z","b":"M156,228a12,12,0,0,1-12,12H112a12,12,0,0,1,0-24h32A12,12,0,0,1,156,228ZM128,116a16,16,0,1,0-16-16A16,16,0,0,0,128,116Zm99.53,40.7-12.36,55.63a19.9,19.9,0,0,1-12.88,14.53A20.16,20.16,0,0,1,195.6,228a19.87,19.87,0,0,1-12.29-4.27L157.17,204H98.83L72.69,223.74A19.87,19.87,0,0,1,60.4,228a20.16,20.16,0,0,1-6.69-1.15,19.9,19.9,0,0,1-12.88-14.53L28.47,156.7a20.1,20.1,0,0,1,4.16-17.14l27.83-33.4A127,127,0,0,1,69.11,69.7c13.27-33.25,37-54.1,46.64-61.52a20,20,0,0,1,24.5,0c9.6,7.42,33.37,28.27,46.64,61.52a127,127,0,0,1,8.65,36.46l27.83,33.4A20.1,20.1,0,0,1,227.53,156.7ZM101.79,180h52.42c19.51-35.7,23-69.78,10.39-101.4C154.4,53,136.2,35.9,128,29.12,119.8,35.9,101.6,53,91.4,78.6,78.78,110.22,82.28,144.3,101.79,180Zm-22.55,8.72a168,168,0,0,1-16.92-47.3l-10,12,10.58,47.64Zm124.43-35.31-10-12a168,168,0,0,1-16.92,47.3l16.33,12.33Z"},"target":{"c":"Brand & awards","f":"M221.87,83.16A104.1,104.1,0,1,1,195.67,49l22.67-22.68a8,8,0,0,1,11.32,11.32L167.6,99.71h0l-37.71,37.71-23.95,23.95a40,40,0,0,0,62-35.67,8,8,0,1,1,16-.9,56,56,0,0,1-95.5,42.79h0a56,56,0,0,1,73.13-84.43L184.3,60.39a87.88,87.88,0,1,0,23.13,29.67,8,8,0,0,1,14.44-6.9Z","b":"M229.26,90.4a108,108,0,0,1-177.63,114A108,108,0,0,1,195.41,43.63l20.1-20.11a12,12,0,0,1,17,17l-96,96a12,12,0,1,1-17-17l24-24a36,36,0,1,0,19.76,39.65,12,12,0,0,1,23.53,4.74,60,60,0,1,1-25.73-62L178.3,60.74a84,84,0,1,0,28.46,38,12,12,0,1,1,22.5-8.35Z"},"flag-banner":{"c":"Brand & awards","f":"M239.22,59.44l-45.63,95.82a3.54,3.54,0,0,1-.16.34l-34.21,71.84a8,8,0,1,1-14.44-6.88L173.62,160H40a8,8,0,0,1-5.66-13.66L76.69,104,34.34,61.66A8,8,0,0,1,40,48H232a8,8,0,0,1,7.22,11.44Z","b":"M242.15,49.59A12,12,0,0,0,232,44H40a12,12,0,0,0-8.48,20.49L71,104,31.52,143.51A12,12,0,0,0,40,164H167.28l-26.11,54.84a12,12,0,1,0,21.66,10.32l80-168A12,12,0,0,0,242.15,49.59ZM178.71,140H69l27.52-27.52a12,12,0,0,0,0-17L69,68H213Z"},"gift":{"c":"Brand & awards","f":"M216,72H180.92c.39-.33.79-.65,1.17-1A29.53,29.53,0,0,0,192,49.57,32.62,32.62,0,0,0,158.44,16,29.53,29.53,0,0,0,137,25.91a54.94,54.94,0,0,0-9,14.48,54.94,54.94,0,0,0-9-14.48A29.53,29.53,0,0,0,97.56,16,32.62,32.62,0,0,0,64,49.57,29.53,29.53,0,0,0,73.91,71c.38.33.78.65,1.17,1H40A16,16,0,0,0,24,88v32a16,16,0,0,0,16,16v64a16,16,0,0,0,16,16h60a4,4,0,0,0,4-4V120H40V88h80v32h16V88h80v32H136v92a4,4,0,0,0,4,4h60a16,16,0,0,0,16-16V136a16,16,0,0,0,16-16V88A16,16,0,0,0,216,72ZM84.51,59a13.69,13.69,0,0,1-4.5-10A16.62,16.62,0,0,1,96.59,32h.49a13.69,13.69,0,0,1,10,4.5c8.39,9.48,11.35,25.2,12.39,34.92C109.71,70.39,94,67.43,84.51,59Zm87,0c-9.49,8.4-25.24,11.36-35,12.4C137.7,60.89,141,45.5,149,36.51a13.69,13.69,0,0,1,10-4.5h.49A16.62,16.62,0,0,1,176,49.08,13.69,13.69,0,0,1,171.49,59Z","b":"M216,68H190.06A33.82,33.82,0,0,0,196,49.69,36.62,36.62,0,0,0,158.31,12,33.44,33.44,0,0,0,134,23.25a54.65,54.65,0,0,0-6,8.3,54.65,54.65,0,0,0-6-8.3A33.44,33.44,0,0,0,97.69,12,36.62,36.62,0,0,0,60,49.69,33.82,33.82,0,0,0,65.94,68H40A20,20,0,0,0,20,88v32a20,20,0,0,0,16,19.6V200a20,20,0,0,0,20,20H200a20,20,0,0,0,20-20V139.6A20,20,0,0,0,236,120V88A20,20,0,0,0,216,68Zm-4,48H140V92h72ZM152,39.17A9.59,9.59,0,0,1,159,36h.35A12.62,12.62,0,0,1,172,49,9.59,9.59,0,0,1,168.83,56c-6.9,6.12-18.25,9.26-27.63,10.76C142.7,57.42,145.84,46.07,152,39.17ZM87.7,39.7A12.8,12.8,0,0,1,96.61,36H97A9.59,9.59,0,0,1,104,39.17c6.12,6.9,9.26,18.24,10.75,27.61C105.45,65.27,94,62.13,87.17,56A9.59,9.59,0,0,1,84,49,12.72,12.72,0,0,1,87.7,39.7ZM44,92h72v24H44Zm16,48h56v56H60Zm80,56V140h56v56Z"},"confetti":{"c":"Brand & awards","f":"M111.49,52.63a15.8,15.8,0,0,0-26,5.77L33,202.78A15.83,15.83,0,0,0,47.76,224a16,16,0,0,0,5.46-1l144.37-52.5a15.8,15.8,0,0,0,5.78-26ZM65.14,161.13l19.2-52.79,63.32,63.32-52.8,19.2ZM160,72a37.8,37.8,0,0,1,3.84-15.58C169.14,45.83,179.14,40,192,40c6.7,0,11-2.29,13.65-7.21A22,22,0,0,0,208,23.94,8,8,0,0,1,224,24c0,12.86-8.52,32-32,32-6.7,0-11,2.29-13.65,7.21A22,22,0,0,0,176,72.06,8,8,0,0,1,160,72ZM136,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm101.66,82.34a8,8,0,1,1-11.32,11.31l-16-16a8,8,0,0,1,11.32-11.32Zm4.87-42.75-24,8a8,8,0,0,1-5.06-15.18l24-8a8,8,0,0,1,5.06,15.18Z","b":"M114.32,49.8A19.79,19.79,0,0,0,81.72,57L29.22,201.41A19.82,19.82,0,0,0,47.75,228a20,20,0,0,0,6.84-1.22L199,174.28a19.79,19.79,0,0,0,7.24-32.6ZM104.19,183.21l-31.4-31.4L82.94,123.9l49.16,49.16Zm-52.42,26.4Zm12-32.91L79.3,192.26l-24.45,8.89ZM157,164,92,99l10-27.58L184.57,154ZM128,40V16a12,12,0,0,1,24,0V40a12,12,0,0,1-24,0Zm116.48,83.51a12,12,0,0,1-17,17l-16-16a12,12,0,0,1,17-17Zm-.69-40.13-24,8a12,12,0,0,1-7.59-22.77l24-8a12,12,0,1,1,7.59,22.77ZM156.6,65.93C159.83,47.47,173.39,36,192,36c6.45,0,8.69-2.49,10-4.92a18,18,0,0,0,2-7.22V24a12,12,0,0,1,24,0c0,14.47-9.59,36-36,36-4.94,0-10.21,1.19-11.76,10.06A12,12,0,0,1,168.43,80a12.35,12.35,0,0,1-2.08-.18A12,12,0,0,1,156.6,65.93Z"},"infinity":{"c":"Brand & awards","f":"M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM204.28,156.28a40,40,0,0,1-56.4.17L97.29,111.34,97,111A24,24,0,1,0,97,145c.36-.36.71-.73,1-1.1a8,8,0,1,1,12,10.6c-.55.62-1.13,1.23-1.71,1.81a40,40,0,1,1-.17-56.73l50.58,45.11.33.31A24,24,0,1,0,159,111c-.36.36-.7.72-1,1.1a8,8,0,0,1-12-10.59c.54-.62,1.12-1.24,1.71-1.82a40,40,0,0,1,56.57,56.56Z","b":"M252,128a60,60,0,0,1-102.43,42.43l-.49-.53L89.22,102.31a36,36,0,1,0,0,51.38l3.08-3.48a12,12,0,1,1,18,15.91l-3.35,3.78-.49.53a60,60,0,1,1,0-84.86l.49.53,59.86,67.59a36,36,0,1,0,0-51.38l-3.08,3.48a12,12,0,1,1-18-15.91l3.35-3.78.49-.53A60,60,0,0,1,252,128Z"},"peace":{"c":"Brand & awards","f":"M136,143.37l46,32.2a71.86,71.86,0,0,1-46,24ZM56,128a71.61,71.61,0,0,0,8.81,34.48L120,123.84V56.46A72.08,72.08,0,0,0,56,128Zm64,71.54V143.37l-46,32.2A71.86,71.86,0,0,0,120,199.54ZM136,56.46v67.38l55.19,38.64A72,72,0,0,0,136,56.46ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm84,108a83.43,83.43,0,0,1-9,37.84l-63-44.09V44.87A84.12,84.12,0,0,1,212,128ZM116,44.87v76.88L53,165.84a83.93,83.93,0,0,1,63-121ZM66.83,185.48,116,151.05v60.08A83.86,83.86,0,0,1,66.83,185.48ZM140,211.13V151.05l49.17,34.43A83.86,83.86,0,0,1,140,211.13Z"},"check":{"c":"Interface","f":"M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM205.66,85.66l-96,96a8,8,0,0,1-11.32,0l-40-40a8,8,0,0,1,11.32-11.32L104,164.69l90.34-90.35a8,8,0,0,1,11.32,11.32Z","b":"M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"},"check-circle":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z","b":"M176.49,95.51a12,12,0,0,1,0,17l-56,56a12,12,0,0,1-17,0l-24-24a12,12,0,1,1,17-17L112,143l47.51-47.52A12,12,0,0,1,176.49,95.51ZM236,128A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Z"},"check-fat":{"c":"Interface","f":"M243.31,90.91l-128.4,128.4a16,16,0,0,1-22.62,0l-71.62-72a16,16,0,0,1,0-22.61l20-20a16,16,0,0,1,22.58,0L104,144.22l96.76-95.57a16,16,0,0,1,22.59,0l19.95,19.54A16,16,0,0,1,243.31,90.91Z","b":"M246.15,65.46l-.07-.08L222.15,41.85a20,20,0,0,0-28.23-.05l-90,88.83L70.06,97.78a20,20,0,0,0-28.21.08l-24,24a20,20,0,0,0,0,28.26l71.62,72a20,20,0,0,0,28.29,0L246.15,93.74A20,20,0,0,0,246.15,65.46ZM103.61,202.33,37.64,136,56,117.61,95.65,156a12,12,0,0,0,16.78-.08L208,61.61l18.32,18Z"},"x-circle":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm37.66,130.34a8,8,0,0,1-11.32,11.32L128,139.31l-26.34,26.35a8,8,0,0,1-11.32-11.32L116.69,128,90.34,101.66a8,8,0,0,1,11.32-11.32L128,116.69l26.34-26.35a8,8,0,0,1,11.32,11.32L139.31,128Z","b":"M168.49,104.49,145,128l23.52,23.51a12,12,0,0,1-17,17L128,145l-23.51,23.52a12,12,0,0,1-17-17L111,128,87.51,104.49a12,12,0,0,1,17-17L128,111l23.51-23.52a12,12,0,0,1,17,17ZM236,128A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Z"},"plus":{"c":"Interface","f":"M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM184,136H136v48a8,8,0,0,1-16,0V136H72a8,8,0,0,1,0-16h48V72a8,8,0,0,1,16,0v48h48a8,8,0,0,1,0,16Z","b":"M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z"},"plus-circle":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104.13,104.13,0,0,0,128,24Zm40,112H136v32a8,8,0,0,1-16,0V136H88a8,8,0,0,1,0-16h32V88a8,8,0,0,1,16,0v32h32a8,8,0,0,1,0,16Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Zm52-84a12,12,0,0,1-12,12H140v28a12,12,0,0,1-24,0V140H88a12,12,0,0,1,0-24h28V88a12,12,0,0,1,24,0v28h28A12,12,0,0,1,180,128Z"},"minus-circle":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm40,112H88a8,8,0,0,1,0-16h80a8,8,0,0,1,0,16Z","b":"M180,128a12,12,0,0,1-12,12H88a12,12,0,0,1,0-24h80A12,12,0,0,1,180,128Zm56,0A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Z"},"info":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-4,48a12,12,0,1,1-12,12A12,12,0,0,1,124,72Zm12,112a16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40a8,8,0,0,1,0,16Z","b":"M108,84a16,16,0,1,1,16,16A16,16,0,0,1,108,84Zm128,44A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Zm-72,36.68V132a20,20,0,0,0-20-20,12,12,0,0,0-4,23.32V168a20,20,0,0,0,20,20,12,12,0,0,0,4-23.32Z"},"warning-circle":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-8,56a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm8,104a12,12,0,1,1,12-12A12,12,0,0,1,128,184Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Zm-12-80V80a12,12,0,0,1,24,0v52a12,12,0,0,1-24,0Zm28,40a16,16,0,1,1-16-16A16,16,0,0,1,144,172Z"},"question":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,168a12,12,0,1,1,12-12A12,12,0,0,1,128,192Zm8-48.72V144a8,8,0,0,1-16,0v-8a8,8,0,0,1,8-8c13.23,0,24-9,24-20s-10.77-20-24-20-24,9-24,20v4a8,8,0,0,1-16,0v-4c0-19.85,17.94-36,40-36s40,16.15,40,36C168,125.38,154.24,139.93,136,143.28Z","b":"M144,180a16,16,0,1,1-16-16A16,16,0,0,1,144,180Zm92-52A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128ZM128,64c-24.26,0-44,17.94-44,40v4a12,12,0,0,0,24,0v-4c0-8.82,9-16,20-16s20,7.18,20,16-9,16-20,16a12,12,0,0,0-12,12v8a12,12,0,0,0,23.73,2.56C158.31,137.88,172,122.37,172,104,172,81.94,152.26,64,128,64Z"},"bell":{"c":"Interface","f":"M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216Z","b":"M225.29,165.93C216.61,151,212,129.57,212,104a84,84,0,0,0-168,0c0,25.58-4.59,47-13.27,61.93A20.08,20.08,0,0,0,30.66,186,19.77,19.77,0,0,0,48,196H84.18a44,44,0,0,0,87.64,0H208a19.77,19.77,0,0,0,17.31-10A20.08,20.08,0,0,0,225.29,165.93ZM128,212a20,20,0,0,1-19.6-16h39.2A20,20,0,0,1,128,212ZM54.66,172C63.51,154,68,131.14,68,104a60,60,0,0,1,120,0c0,27.13,4.48,50,13.33,68Z"},"lock":{"c":"Interface","f":"M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80Zm-80,84a12,12,0,1,1,12-12A12,12,0,0,1,128,164Zm32-84H96V56a32,32,0,0,1,64,0Z","b":"M208,76H180V56A52,52,0,0,0,76,56V76H48A20,20,0,0,0,28,96V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V96A20,20,0,0,0,208,76ZM100,56a28,28,0,0,1,56,0V76H100ZM204,204H52V100H204Zm-60-52a16,16,0,1,1-16-16A16,16,0,0,1,144,152Z"},"lock-open":{"c":"Interface","f":"M208,80H96V56a32,32,0,0,1,32-32c15.37,0,29.2,11,32.16,25.59a8,8,0,0,0,15.68-3.18C171.32,24.15,151.2,8,128,8A48.05,48.05,0,0,0,80,56V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80Zm-80,84a12,12,0,1,1,12-12A12,12,0,0,1,128,164Z","b":"M208,76H100V56a28,28,0,0,1,28-28c13.51,0,25.65,9.62,28.24,22.39a12,12,0,1,0,23.52-4.78C174.87,21.5,153.1,4,128,4A52.06,52.06,0,0,0,76,56V76H48A20,20,0,0,0,28,96V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V96A20,20,0,0,0,208,76Zm-4,128H52V100H204Zm-92-52a16,16,0,1,1,16,16A16,16,0,0,1,112,152Z"},"key":{"c":"Interface","f":"M216.57,39.43A80,80,0,0,0,83.91,120.78L28.69,176A15.86,15.86,0,0,0,24,187.31V216a16,16,0,0,0,16,16H72a8,8,0,0,0,8-8V208H96a8,8,0,0,0,8-8V184h16a8,8,0,0,0,5.66-2.34l9.56-9.57A79.73,79.73,0,0,0,160,176h.1A80,80,0,0,0,216.57,39.43ZM180,92a16,16,0,1,1,16-16A16,16,0,0,1,180,92Z","b":"M196,76a16,16,0,1,1-16-16A16,16,0,0,1,196,76Zm48,22.74A84.3,84.3,0,0,1,160.11,180H160a83.52,83.52,0,0,1-23.65-3.38l-7.86,7.87A12,12,0,0,1,120,188H108v12a12,12,0,0,1-12,12H84v12a12,12,0,0,1-12,12H40a20,20,0,0,1-20-20V187.31a19.86,19.86,0,0,1,5.86-14.14l53.52-53.52A84,84,0,1,1,244,98.74ZM202.43,53.57A59.48,59.48,0,0,0,158,36c-32,1-58,27.89-58,59.89a59.69,59.69,0,0,0,4.2,22.19,12,12,0,0,1-2.55,13.21L44,189v23H60V200a12,12,0,0,1,12-12H84V176a12,12,0,0,1,12-12h19l9.65-9.65a12,12,0,0,1,13.22-2.55A59.58,59.58,0,0,0,160,156h.08c32,0,58.87-26.07,59.89-58A59.55,59.55,0,0,0,202.43,53.57Z"},"eye":{"c":"Interface","f":"M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z","b":"M251,123.13c-.37-.81-9.13-20.26-28.48-39.61C196.63,57.67,164,44,128,44S59.37,57.67,33.51,83.52C14.16,102.87,5.4,122.32,5,123.13a12.08,12.08,0,0,0,0,9.75c.37.82,9.13,20.26,28.49,39.61C59.37,198.34,92,212,128,212s68.63-13.66,94.48-39.51c19.36-19.35,28.12-38.79,28.49-39.61A12.08,12.08,0,0,0,251,123.13Zm-46.06,33C183.47,177.27,157.59,188,128,188s-55.47-10.73-76.91-31.88A130.36,130.36,0,0,1,29.52,128,130.45,130.45,0,0,1,51.09,99.89C72.54,78.73,98.41,68,128,68s55.46,10.73,76.91,31.89A130.36,130.36,0,0,1,226.48,128,130.45,130.45,0,0,1,204.91,156.12ZM128,84a44,44,0,1,0,44,44A44.05,44.05,0,0,0,128,84Zm0,64a20,20,0,1,1,20-20A20,20,0,0,1,128,148Z"},"heart-straight":{"c":"Interface","f":"M240,98a57.63,57.63,0,0,1-17,41L133.7,229.62a8,8,0,0,1-11.4,0L33,139a58,58,0,0,1,82-82.1L128,69.05l13.09-12.19A58,58,0,0,1,240,98Z","b":"M225.84,54.13A62.07,62.07,0,0,0,138.32,54L128,63.58,117.68,54a62,62,0,0,0-87.58,87.8l89.35,90.65a12,12,0,0,0,17.1,0l89.29-90.59a62,62,0,0,0,0-87.7Zm-17,70.79L128,206.9,47.13,124.85a38,38,0,0,1,53.74-53.74c.1.1.2.2.31.29l18.64,17.36a12,12,0,0,0,16.36,0L154.82,71.4c.11-.09.21-.19.31-.29a38,38,0,1,1,53.68,53.81Z"},"bookmark-simple":{"c":"Interface","f":"M184,32H72A16,16,0,0,0,56,48V224a8,8,0,0,0,12.24,6.78L128,193.43l59.77,37.35A8,8,0,0,0,200,224V48A16,16,0,0,0,184,32Z","b":"M184,28H72A20,20,0,0,0,52,48V224a12,12,0,0,0,18.36,10.18l57.63-36,57.65,36A12,12,0,0,0,204,224V48A20,20,0,0,0,184,28Zm-4,174.35-45.65-28.53a12,12,0,0,0-12.72,0L76,202.35V52H180Z"},"gear":{"c":"Interface","f":"M216,130.16q.06-2.16,0-4.32l14.92-18.64a8,8,0,0,0,1.48-7.06,107.6,107.6,0,0,0-10.88-26.25,8,8,0,0,0-6-3.93l-23.72-2.64q-1.48-1.56-3-3L186,40.54a8,8,0,0,0-3.94-6,107.29,107.29,0,0,0-26.25-10.86,8,8,0,0,0-7.06,1.48L130.16,40Q128,40,125.84,40L107.2,25.11a8,8,0,0,0-7.06-1.48A107.6,107.6,0,0,0,73.89,34.51a8,8,0,0,0-3.93,6L67.32,64.27q-1.56,1.49-3,3L40.54,70a8,8,0,0,0-6,3.94,107.71,107.71,0,0,0-10.87,26.25,8,8,0,0,0,1.49,7.06L40,125.84Q40,128,40,130.16L25.11,148.8a8,8,0,0,0-1.48,7.06,107.6,107.6,0,0,0,10.88,26.25,8,8,0,0,0,6,3.93l23.72,2.64q1.49,1.56,3,3L70,215.46a8,8,0,0,0,3.94,6,107.71,107.71,0,0,0,26.25,10.87,8,8,0,0,0,7.06-1.49L125.84,216q2.16.06,4.32,0l18.64,14.92a8,8,0,0,0,7.06,1.48,107.21,107.21,0,0,0,26.25-10.88,8,8,0,0,0,3.93-6l2.64-23.72q1.56-1.48,3-3L215.46,186a8,8,0,0,0,6-3.94,107.71,107.71,0,0,0,10.87-26.25,8,8,0,0,0-1.49-7.06ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z","b":"M128,76a52,52,0,1,0,52,52A52.06,52.06,0,0,0,128,76Zm0,80a28,28,0,1,1,28-28A28,28,0,0,1,128,156Zm92-27.21v-1.58l14-17.51a12,12,0,0,0,2.23-10.59A111.75,111.75,0,0,0,225,71.89,12,12,0,0,0,215.89,66L193.61,63.5l-1.11-1.11L190,40.1A12,12,0,0,0,184.11,31a111.67,111.67,0,0,0-27.23-11.27A12,12,0,0,0,146.3,22L128.79,36h-1.58L109.7,22a12,12,0,0,0-10.59-2.23A111.75,111.75,0,0,0,71.89,31.05,12,12,0,0,0,66,40.11L63.5,62.39,62.39,63.5,40.1,66A12,12,0,0,0,31,71.89,111.67,111.67,0,0,0,19.77,99.12,12,12,0,0,0,22,109.7l14,17.51v1.58L22,146.3a12,12,0,0,0-2.23,10.59,111.75,111.75,0,0,0,11.29,27.22A12,12,0,0,0,40.11,190l22.28,2.48,1.11,1.11L66,215.9A12,12,0,0,0,71.89,225a111.67,111.67,0,0,0,27.23,11.27A12,12,0,0,0,109.7,234l17.51-14h1.58l17.51,14a12,12,0,0,0,10.59,2.23A111.75,111.75,0,0,0,184.11,225a12,12,0,0,0,5.91-9.06l2.48-22.28,1.11-1.11L215.9,190a12,12,0,0,0,9.06-5.91,111.67,111.67,0,0,0,11.27-27.23A12,12,0,0,0,234,146.3Zm-24.12-4.89a70.1,70.1,0,0,1,0,8.2,12,12,0,0,0,2.61,8.22l12.84,16.05A86.47,86.47,0,0,1,207,166.86l-20.43,2.27a12,12,0,0,0-7.65,4,69,69,0,0,1-5.8,5.8,12,12,0,0,0-4,7.65L166.86,207a86.47,86.47,0,0,1-10.49,4.35l-16.05-12.85a12,12,0,0,0-7.5-2.62c-.24,0-.48,0-.72,0a70.1,70.1,0,0,1-8.2,0,12.06,12.06,0,0,0-8.22,2.6L99.63,211.33A86.47,86.47,0,0,1,89.14,207l-2.27-20.43a12,12,0,0,0-4-7.65,69,69,0,0,1-5.8-5.8,12,12,0,0,0-7.65-4L49,166.86a86.47,86.47,0,0,1-4.35-10.49l12.84-16.05a12,12,0,0,0,2.61-8.22,70.1,70.1,0,0,1,0-8.2,12,12,0,0,0-2.61-8.22L44.67,99.63A86.47,86.47,0,0,1,49,89.14l20.43-2.27a12,12,0,0,0,7.65-4,69,69,0,0,1,5.8-5.8,12,12,0,0,0,4-7.65L89.14,49a86.47,86.47,0,0,1,10.49-4.35l16.05,12.85a12.06,12.06,0,0,0,8.22,2.6,70.1,70.1,0,0,1,8.2,0,12,12,0,0,0,8.22-2.6l16.05-12.85A86.47,86.47,0,0,1,166.86,49l2.27,20.43a12,12,0,0,0,4,7.65,69,69,0,0,1,5.8,5.8,12,12,0,0,0,7.65,4L207,89.14a86.47,86.47,0,0,1,4.35,10.49l-12.84,16.05A12,12,0,0,0,195.88,123.9Z"},"magnifying-glass":{"c":"Interface","f":"M168,112a56,56,0,1,1-56-56A56,56,0,0,1,168,112Zm61.66,117.66a8,8,0,0,1-11.32,0l-50.06-50.07a88,88,0,1,1,11.32-11.31l50.06,50.06A8,8,0,0,1,229.66,229.66ZM112,184a72,72,0,1,0-72-72A72.08,72.08,0,0,0,112,184Z","b":"M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z"},"house":{"c":"Interface","f":"M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z","b":"M222.14,105.85l-80-80a20,20,0,0,0-28.28,0l-80,80A19.86,19.86,0,0,0,28,120v96a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V164h24v52a12,12,0,0,0,12,12h64a12,12,0,0,0,12-12V120A19.86,19.86,0,0,0,222.14,105.85ZM204,204H164V152a12,12,0,0,0-12-12H104a12,12,0,0,0-12,12v52H52V121.65l76-76,76,76Z"},"power":{"c":"Interface","f":"M128,24A104,104,0,1,0,232,128,104,104,0,0,0,128,24Zm-8,40a8,8,0,0,1,16,0v64a8,8,0,0,1-16,0Zm8,144A80,80,0,0,1,83.55,61.48a8,8,0,1,1,8.9,13.29,64,64,0,1,0,71.1,0,8,8,0,1,1,8.9-13.29A80,80,0,0,1,128,208Z","b":"M116,128V48a12,12,0,0,1,24,0v80a12,12,0,0,1-24,0Zm66.55-82a12,12,0,0,0-13.1,20.1C191.41,80.37,204,103,204,128a76,76,0,0,1-152,0c0-25,12.59-47.63,34.55-61.95A12,12,0,0,0,73.45,46C44.56,64.78,28,94.69,28,128a100,100,0,0,0,200,0C228,94.69,211.44,64.78,182.55,46Z"},"sliders-horizontal":{"c":"Interface","f":"M32,80a8,8,0,0,1,8-8H77.17a28,28,0,0,1,53.66,0H216a8,8,0,0,1,0,16H130.83a28,28,0,0,1-53.66,0H40A8,8,0,0,1,32,80Zm184,88H194.83a28,28,0,0,0-53.66,0H40a8,8,0,0,0,0,16H141.17a28,28,0,0,0,53.66,0H216a8,8,0,0,0,0-16Z","b":"M40,92H70.06a36,36,0,0,0,67.88,0H216a12,12,0,0,0,0-24H137.94a36,36,0,0,0-67.88,0H40a12,12,0,0,0,0,24Zm64-24A12,12,0,1,1,92,80,12,12,0,0,1,104,68Zm112,96H201.94a36,36,0,0,0-67.88,0H40a12,12,0,0,0,0,24h94.06a36,36,0,0,0,67.88,0H216a12,12,0,0,0,0-24Zm-48,24a12,12,0,1,1,12-12A12,12,0,0,1,168,188Z"},"cursor-click":{"c":"Interface","f":"M220.49,190.83a12,12,0,0,1,0,17L207.8,220.49a12,12,0,0,1-17,0l-56.56-56.57L115,214.09c0,.1-.08.21-.13.32a15.83,15.83,0,0,1-14.6,9.59l-.79,0a15.83,15.83,0,0,1-14.41-11L32.8,52.92A16,16,0,0,1,52.92,32.8L213,85.07a16,16,0,0,1,1.41,29.8l-.32.13-50.17,19.27ZM96,32a8,8,0,0,0,8-8V16a8,8,0,0,0-16,0v8A8,8,0,0,0,96,32ZM16,104h8a8,8,0,0,0,0-16H16a8,8,0,0,0,0,16ZM124.42,39.16a8,8,0,0,0,10.74-3.58l8-16a8,8,0,0,0-14.31-7.16l-8,16A8,8,0,0,0,124.42,39.16Zm-96,81.69-16,8a8,8,0,0,0,7.16,14.31l16-8a8,8,0,1,0-7.16-14.31Z","b":"M224.15,179.17l-46.82-46.82,37.92-13.51c.26-.09.51-.19.76-.3a20,20,0,0,0-1.76-37.27L54.16,29A20,20,0,0,0,29,54.16L81.27,214.24A20,20,0,0,0,118.54,216c.11-.25.21-.5.3-.76l13.51-37.92,46.83,46.82a20,20,0,0,0,28.28,0l16.69-16.68A20,20,0,0,0,224.15,179.17Zm-30.83,25.17-48.48-48.48A20,20,0,0,0,130.7,150a20.47,20.47,0,0,0-3.73.35A20,20,0,0,0,112.35,162c-.11.25-.2.5-.3.76L100.4,195.5,54.29,54.29,195.5,100.4l-32.71,11.65c-.25.09-.51.19-.76.3a20,20,0,0,0-6.16,32.48h0l48.48,48.48ZM84,16V12a12,12,0,0,1,24,0v4a12,12,0,0,1-24,0ZM12,108a12,12,0,0,1,0-24h4a12,12,0,0,1,0,24ZM120.62,24.21l4-12a12,12,0,0,1,22.77,7.58l-4,12a12,12,0,0,1-22.77-7.58Zm-81.23,104a12,12,0,0,1-7.59,15.17l-12,4a12,12,0,1,1-7.59-22.76l12-4A12,12,0,0,1,39.39,128.21Z"},"hand-pointing":{"c":"Interface","f":"M224,104v50.93c0,46.2-36.85,84.55-83,85.06A83.71,83.71,0,0,1,80.6,215.4C58.79,192.33,34.15,136,34.15,136a16,16,0,0,1,6.53-22.23c7.66-4,17.1-.84,21.4,6.62l21,36.44a6.09,6.09,0,0,0,6,3.09l.12,0A8.19,8.19,0,0,0,96,151.74V32a16,16,0,0,1,16.77-16c8.61.4,15.23,7.82,15.23,16.43V104a8,8,0,0,0,8.53,8,8.17,8.17,0,0,0,7.47-8.25V88a16,16,0,0,1,16.77-16c8.61.4,15.23,7.82,15.23,16.43V112a8,8,0,0,0,8.53,8,8.17,8.17,0,0,0,7.47-8.25v-7.28c0-8.61,6.62-16,15.23-16.43A16,16,0,0,1,224,104Z","b":"M196,84a31.94,31.94,0,0,0-11.22,2A32,32,0,0,0,148,69V44a32,32,0,0,0-64,0v66.83A32,32,0,0,0,32.25,148l4.68,8.24C71.11,216.48,86.72,244,136,244a92.1,92.1,0,0,0,92-92V116A32,32,0,0,0,196,84Zm8,68a68.08,68.08,0,0,1-68,68c-34,0-43.49-14.45-78.2-75.65l-4.69-8.28a.16.16,0,0,1,0-.07,8,8,0,0,1,13.86-8c.06.12.13.23.2.35l18.68,30A12,12,0,0,0,108,152V44a8,8,0,0,1,16,0v68a12,12,0,0,0,24,0V100a8,8,0,0,1,16,0v20a12,12,0,0,0,24,0v-4a8,8,0,0,1,16,0Z"},"thumbs-up":{"c":"Interface","f":"M234,80.12A24,24,0,0,0,216,72H160V56a40,40,0,0,0-40-40,8,8,0,0,0-7.16,4.42L75.06,96H32a16,16,0,0,0-16,16v88a16,16,0,0,0,16,16H204a24,24,0,0,0,23.82-21l12-96A24,24,0,0,0,234,80.12ZM32,112H72v88H32Z","b":"M237,77.47A28,28,0,0,0,216,68H164V56a44.05,44.05,0,0,0-44-44,12,12,0,0,0-10.73,6.63L72.58,92H32a20,20,0,0,0-20,20v88a20,20,0,0,0,20,20H204a28,28,0,0,0,27.78-24.53l12-96A28,28,0,0,0,237,77.47ZM36,116H68v80H36ZM220,96.5l-12,96a4,4,0,0,1-4,3.5H92V106.83L126.82,37.2A20,20,0,0,1,140,56V80a12,12,0,0,0,12,12h64a4,4,0,0,1,4,4.5Z"},"thumbs-down":{"c":"Interface","f":"M239.82,157l-12-96A24,24,0,0,0,204,40H32A16,16,0,0,0,16,56v88a16,16,0,0,0,16,16H75.06l37.78,75.58A8,8,0,0,0,120,240a40,40,0,0,0,40-40V184h56a24,24,0,0,0,23.82-27ZM72,144H32V56H72Z","b":"M243.78,156.53l-12-96A28,28,0,0,0,204,36H32A20,20,0,0,0,12,56v88a20,20,0,0,0,20,20H72.58l36.69,73.37A12,12,0,0,0,120,244a44.05,44.05,0,0,0,44-44V188h52a28,28,0,0,0,27.78-31.47ZM68,140H36V60H68Zm151,22.65a4,4,0,0,1-3,1.35H152a12,12,0,0,0-12,12v24a20,20,0,0,1-13.18,18.8L92,149.17V60H204a4,4,0,0,1,4,3.5l12,96A4,4,0,0,1,219,162.65Z"},"arrow-up-right":{"c":"Arrows","f":"M200,64V168a8,8,0,0,1-13.66,5.66L140,127.31,69.66,197.66a8,8,0,0,1-11.32-11.32L128.69,116,82.34,69.66A8,8,0,0,1,88,56H192A8,8,0,0,1,200,64Z","b":"M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z"},"arrow-right":{"c":"Arrows","f":"M221.66,133.66l-72,72A8,8,0,0,1,136,200V136H40a8,8,0,0,1,0-16h96V56a8,8,0,0,1,13.66-5.66l72,72A8,8,0,0,1,221.66,133.66Z","b":"M224.49,136.49l-72,72a12,12,0,0,1-17-17L187,140H40a12,12,0,0,1,0-24H187L135.51,64.48a12,12,0,0,1,17-17l72,72A12,12,0,0,1,224.49,136.49Z"},"arrow-fat-up":{"c":"Arrows","f":"M231.39,123.06A8,8,0,0,1,224,128H184v80a16,16,0,0,1-16,16H88a16,16,0,0,1-16-16V128H32a8,8,0,0,1-5.66-13.66l96-96a8,8,0,0,1,11.32,0l96,96A8,8,0,0,1,231.39,123.06Z","b":"M232.48,111.51l-96-96a12,12,0,0,0-17,0l-96,96A12,12,0,0,0,32,132H68v76a20,20,0,0,0,20,20h80a20,20,0,0,0,20-20V132h36a12,12,0,0,0,8.48-20.49ZM176,108a12,12,0,0,0-12,12v84H92V120a12,12,0,0,0-12-12H61l67-67,67,67Z"},"arrow-fat-right":{"c":"Arrows","f":"M237.66,133.66l-96,96A8,8,0,0,1,128,224V184H48a16,16,0,0,1-16-16V88A16,16,0,0,1,48,72h80V32a8,8,0,0,1,13.66-5.66l96,96A8,8,0,0,1,237.66,133.66Z","b":"M240.49,119.51l-96-96A12,12,0,0,0,124,32V68H48A20,20,0,0,0,28,88v80a20,20,0,0,0,20,20h76v36a12,12,0,0,0,20.49,8.49l96-96A12,12,0,0,0,240.49,119.51ZM148,195V176a12,12,0,0,0-12-12H52V92h84a12,12,0,0,0,12-12V61l67,67Z"},"arrow-circle-right":{"c":"Arrows","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,109.66-32,32a8,8,0,0,1-11.32-11.32L148.69,136H88a8,8,0,0,1,0-16h60.69l-18.35-18.34a8,8,0,0,1,11.32-11.32l32,32A8,8,0,0,1,173.66,133.66Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Zm48.49-92.49a12,12,0,0,1,0,17l-32,32a12,12,0,1,1-17-17L139,140H88a12,12,0,0,1,0-24h51l-11.52-11.51a12,12,0,1,1,17-17Z"},"caret-circle-up":{"c":"Arrows","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,125.66a8,8,0,0,1-11.32,0L128,115.31,93.66,149.66a8,8,0,0,1-11.32-11.32l40-40a8,8,0,0,1,11.32,0l40,40A8,8,0,0,1,173.66,149.66Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Zm48.49-76.49a12,12,0,0,1-17,17L128,121,96.49,152.49a12,12,0,0,1-17-17l40-40a12,12,0,0,1,17,0Z"},"arrow-clockwise":{"c":"Arrows","f":"M240,56v48a8,8,0,0,1-8,8H184a8,8,0,0,1-5.66-13.66l17-17-10.55-9.65-.25-.24a80,80,0,1,0-1.67,114.78,8,8,0,1,1,11,11.63A95.44,95.44,0,0,1,128,224h-1.32A96,96,0,1,1,195.75,60l10.93,10L226.34,50.3A8,8,0,0,1,240,56Z","b":"M244,56v48a12,12,0,0,1-12,12H184a12,12,0,1,1,0-24H201.1l-19-17.38c-.13-.12-.26-.24-.38-.37A76,76,0,1,0,127,204h1a75.53,75.53,0,0,0,52.15-20.72,12,12,0,0,1,16.49,17.45A99.45,99.45,0,0,1,128,228h-1.37A100,100,0,1,1,198.51,57.06L220,76.72V56a12,12,0,0,1,24,0Z"},"arrows-out-simple":{"c":"Arrows","f":"M117.66,138.34a8,8,0,0,1,0,11.32L83.31,184l18.35,18.34A8,8,0,0,1,96,216H48a8,8,0,0,1-8-8V160a8,8,0,0,1,13.66-5.66L72,172.69l34.34-34.35A8,8,0,0,1,117.66,138.34ZM208,40H160a8,8,0,0,0-5.66,13.66L172.69,72l-34.35,34.34a8,8,0,0,0,11.32,11.32L184,83.31l18.34,18.35A8,8,0,0,0,216,96V48A8,8,0,0,0,208,40Z","b":"M220,48V96a12,12,0,0,1-24,0V77l-39.51,39.52a12,12,0,0,1-17-17L179,60H160a12,12,0,0,1,0-24h48A12,12,0,0,1,220,48ZM99.51,139.51,60,179V160a12,12,0,0,0-24,0v48a12,12,0,0,0,12,12H96a12,12,0,0,0,0-24H77l39.52-39.51a12,12,0,0,0-17-17Z"},"trend-up":{"c":"Arrows","f":"M240,56v64a8,8,0,0,1-13.66,5.66L200,99.31l-58.34,58.35a8,8,0,0,1-11.32,0L96,123.31,29.66,189.66a8,8,0,0,1-11.32-11.32l72-72a8,8,0,0,1,11.32,0L136,140.69,188.69,88,162.34,61.66A8,8,0,0,1,168,48h64A8,8,0,0,1,240,56Z","b":"M244,56v64a12,12,0,0,1-24,0V85l-75.51,75.52a12,12,0,0,1-17,0L96,129,32.49,192.49a12,12,0,0,1-17-17l72-72a12,12,0,0,1,17,0L136,135l67-67H168a12,12,0,0,1,0-24h64A12,12,0,0,1,244,56Z"},"chart-line-up":{"c":"Business","f":"M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM200,192H56a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v76.69l34.34-34.35a8,8,0,0,1,11.32,0L128,132.69,172.69,88H144a8,8,0,0,1,0-16h48a8,8,0,0,1,8,8v48a8,8,0,0,1-16,0V99.31l-50.34,50.35a8,8,0,0,1-11.32,0L104,131.31l-40,40V176H200a8,8,0,0,1,0,16Z","b":"M236,208a12,12,0,0,1-12,12H32a12,12,0,0,1-12-12V48a12,12,0,0,1,24,0v99l43.51-43.52a12,12,0,0,1,17,0L128,127l43-43H160a12,12,0,0,1,0-24h40a12,12,0,0,1,12,12v40a12,12,0,0,1-24,0V101l-51.51,51.52a12,12,0,0,1-17,0L96,129,44,181v15H224A12,12,0,0,1,236,208Z"},"briefcase":{"c":"Business","f":"M152,112a8,8,0,0,1-8,8H112a8,8,0,0,1,0-16h32A8,8,0,0,1,152,112Zm80-40V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V72A16,16,0,0,1,40,56H80V48a24,24,0,0,1,24-24h48a24,24,0,0,1,24,24v8h40A16,16,0,0,1,232,72ZM96,56h64V48a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8Zm120,57.61V72H40v41.61A184,184,0,0,0,128,136,184,184,0,0,0,216,113.61Z","b":"M100,100a12,12,0,0,1,12-12h32a12,12,0,0,1,0,24H112A12,12,0,0,1,100,100ZM236,68V196a20,20,0,0,1-20,20H40a20,20,0,0,1-20-20V68A20,20,0,0,1,40,48H76V40a28,28,0,0,1,28-28h48a28,28,0,0,1,28,28v8h36A20,20,0,0,1,236,68ZM100,48h56V40a4,4,0,0,0-4-4H104a4,4,0,0,0-4,4ZM44,72v35.23A180.06,180.06,0,0,0,128,128a180,180,0,0,0,84-20.78V72ZM212,192V133.94A204.27,204.27,0,0,1,128,152a204.21,204.21,0,0,1-84-18.06V192Z"},"chart-bar":{"c":"Business","f":"M232,208a8,8,0,0,1-8,8H32a8,8,0,0,1,0-16h8V136a8,8,0,0,1,8-8H72a8,8,0,0,1,8,8v64H96V88a8,8,0,0,1,8-8h32a8,8,0,0,1,8,8V200h16V40a8,8,0,0,1,8-8h40a8,8,0,0,1,8,8V200h8A8,8,0,0,1,232,208Z","b":"M224,196h-4V40a12,12,0,0,0-12-12H152a12,12,0,0,0-12,12V76H96A12,12,0,0,0,84,88v36H48a12,12,0,0,0-12,12v60H32a12,12,0,0,0,0,24H224a12,12,0,0,0,0-24ZM164,52h32V196H164Zm-56,48h32v96H108ZM60,148H84v48H60Z"},"chart-pie":{"c":"Business","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,16a88,88,0,0,1,71.87,37.27L128,118.76Zm0,176a88,88,0,0,1-71.87-37.27L207.89,91.12A88,88,0,0,1,128,216Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm12,24.87A84,84,0,0,1,194,76.07L140,107.22ZM50,159.17a83.94,83.94,0,0,1,66-114.3v76.2ZM128,212a83.88,83.88,0,0,1-65.95-32.07L206,96.83A84,84,0,0,1,128,212Z"},"credit-card":{"c":"Business","f":"M224,48H32A16,16,0,0,0,16,64V192a16,16,0,0,0,16,16H224a16,16,0,0,0,16-16V64A16,16,0,0,0,224,48ZM136,176H120a8,8,0,0,1,0-16h16a8,8,0,0,1,0,16Zm64,0H168a8,8,0,0,1,0-16h32a8,8,0,0,1,0,16ZM32,88V64H224V88Z","b":"M224,44H32A20,20,0,0,0,12,64V192a20,20,0,0,0,20,20H224a20,20,0,0,0,20-20V64A20,20,0,0,0,224,44Zm-4,24V88H36V68ZM36,188V112H220v76Zm172-24a12,12,0,0,1-12,12H164a12,12,0,0,1,0-24h32A12,12,0,0,1,208,164Zm-68,0a12,12,0,0,1-12,12H116a12,12,0,0,1,0-24h12A12,12,0,0,1,140,164Z"},"coins":{"c":"Business","f":"M184,89.57V84c0-25.08-37.83-44-88-44S8,58.92,8,84v40c0,20.89,26.25,37.49,64,42.46V172c0,25.08,37.83,44,88,44s88-18.92,88-44V132C248,111.3,222.58,94.68,184,89.57ZM56,146.87C36.41,141.4,24,132.39,24,124V109.93c8.16,5.78,19.09,10.44,32,13.57Zm80-23.37c12.91-3.13,23.84-7.79,32-13.57V124c0,8.39-12.41,17.4-32,22.87Zm-16,71.37C100.41,189.4,88,180.39,88,172v-4.17c2.63.1,5.29.17,8,.17,3.88,0,7.67-.13,11.39-.35A121.92,121.92,0,0,0,120,171.41Zm0-44.62A163,163,0,0,1,96,152a163,163,0,0,1-24-1.75V126.46A183.74,183.74,0,0,0,96,128a183.74,183.74,0,0,0,24-1.54Zm64,48a165.45,165.45,0,0,1-48,0V174.4a179.48,179.48,0,0,0,24,1.6,183.74,183.74,0,0,0,24-1.54ZM232,172c0,8.39-12.41,17.4-32,22.87V171.5c12.91-3.13,23.84-7.79,32-13.57Z","b":"M188,86.11V84c0-14.62-10.83-27.55-30.51-36.4C140.87,40.12,119,36,96,36S51.13,40.12,34.51,47.6C14.83,56.45,4,69.38,4,84v40c0,14.62,10.83,27.55,30.51,36.4A131.67,131.67,0,0,0,68,169.88V172c0,14.62,10.83,27.55,30.51,36.4C115.13,215.88,137,220,160,220s44.87-4.12,61.49-11.6C241.17,199.55,252,186.62,252,172V132C252,109.86,226.71,92.08,188,86.11ZM228,132c0,7.75-21.77,22.48-61.81,23.88C180.33,147.4,188,136.3,188,124V110.44C213.88,115.15,228,125.48,228,132ZM107.37,147.63c-3.63.24-7.42.37-11.37.37-5.08,0-9.89-.22-14.43-.61a10.94,10.94,0,0,0-1.14-.09c-1.51-.14-3-.3-4.43-.48V130.93A187,187,0,0,0,96,132a187,187,0,0,0,20-1.07v15.89c-2.49.3-5.07.56-7.75.75C108,147.58,107.66,147.6,107.37,147.63ZM164,117.14V124c0,4.78-8.28,12.21-24,17.54v-15a115.32,115.32,0,0,0,17.49-6.13Q160.93,118.86,164,117.14ZM96,60c44,0,68,15.85,68,24s-24,24-68,24S28,92.15,28,84,52,60,96,60ZM28,124v-6.86q3.08,1.71,6.51,3.26A115.32,115.32,0,0,0,52,126.53v15C36.28,136.21,28,128.78,28,124Zm64,48v0c1.33,0,2.66,0,4,0q5.44,0,10.77-.32,4.45,1.57,9.23,2.86v15C100.28,184.21,92,176.78,92,172Zm48,22.82V178.94A186.45,186.45,0,0,0,160,180a187,187,0,0,0,20-1.07v15.89a170.08,170.08,0,0,1-40,0Zm64-5.28v-15a115.32,115.32,0,0,0,17.49-6.13q3.44-1.54,6.51-3.26V172C228,176.78,219.72,184.21,204,189.54Z"},"currency-dollar":{"c":"Business","f":"M160,152a16,16,0,0,1-16,16h-8V136h8A16,16,0,0,1,160,152Zm72-24A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-56,24a32,32,0,0,0-32-32h-8V88h4a16,16,0,0,1,16,16,8,8,0,0,0,16,0,32,32,0,0,0-32-32h-4V64a8,8,0,0,0-16,0v8h-4a32,32,0,0,0,0,64h4v32h-8a16,16,0,0,1-16-16,8,8,0,0,0-16,0,32,32,0,0,0,32,32h8v8a8,8,0,0,0,16,0v-8h8A32,32,0,0,0,176,152Zm-76-48a16,16,0,0,0,16,16h4V88h-4A16,16,0,0,0,100,104Z","b":"M152,116H140V60h4a28,28,0,0,1,28,28,12,12,0,0,0,24,0,52.06,52.06,0,0,0-52-52h-4V24a12,12,0,0,0-24,0V36h-4a52,52,0,0,0,0,104h4v56H104a28,28,0,0,1-28-28,12,12,0,0,0-24,0,52.06,52.06,0,0,0,52,52h12v12a12,12,0,0,0,24,0V220h12a52,52,0,0,0,0-104Zm-40,0a28,28,0,0,1,0-56h4v56Zm40,80H140V140h12a28,28,0,0,1,0,56Z"},"bank":{"c":"Business","f":"M248,208a8,8,0,0,1-8,8H16a8,8,0,0,1,0-16H240A8,8,0,0,1,248,208ZM16.3,98.18a8,8,0,0,1,3.51-9l104-64a8,8,0,0,1,8.38,0l104,64A8,8,0,0,1,232,104H208v64h16a8,8,0,0,1,0,16H32a8,8,0,0,1,0-16H48V104H24A8,8,0,0,1,16.3,98.18ZM144,160a8,8,0,0,0,16,0V112a8,8,0,0,0-16,0Zm-48,0a8,8,0,0,0,16,0V112a8,8,0,0,0-16,0Z","b":"M24,108H44v48H32a12,12,0,0,0,0,24H224a12,12,0,0,0,0-24H212V108h20a12,12,0,0,0,6.29-22.22l-104-64a12,12,0,0,0-12.58,0l-104,64A12,12,0,0,0,24,108Zm44,0H92v48H68Zm72,0v48H116V108Zm48,48H164V108h24ZM128,46.09,189.6,84H66.4ZM252,208a12,12,0,0,1-12,12H16a12,12,0,0,1,0-24H240A12,12,0,0,1,252,208Z"},"handshake":{"c":"Business","f":"M254.3,107.91,228.78,56.85a16,16,0,0,0-21.47-7.15L182.44,62.13,130.05,48.27a8.14,8.14,0,0,0-4.1,0L73.56,62.13,48.69,49.7a16,16,0,0,0-21.47,7.15L1.7,107.9a16,16,0,0,0,7.15,21.47l27,13.51,55.49,39.63a8.06,8.06,0,0,0,2.71,1.25l64,16a8,8,0,0,0,7.6-2.1l40-40,15.08-15.08,26.42-13.21a16,16,0,0,0,7.15-21.46Zm-54.89,33.37L165,113.72a8,8,0,0,0-10.68.61C136.51,132.27,116.66,130,104,122L147.24,80h31.81l27.21,54.41Zm-41.87,41.86L99.42,168.61l-49.2-35.14,28-56L128,64.28l9.8,2.59-45,43.68-.08.09a16,16,0,0,0,2.72,24.81c20.56,13.13,45.37,11,64.91-5L188,152.66Zm-25.72,34.8a8,8,0,0,1-7.75,6.06,8.13,8.13,0,0,1-1.95-.24L80.41,213.33a7.89,7.89,0,0,1-2.71-1.25L51.35,193.26a8,8,0,0,1,9.3-13l25.11,17.94L126,208.24A8,8,0,0,1,131.82,217.94Z","b":"M253.88,108.11l-25.53-51a20,20,0,0,0-26.83-9L178.34,59.7,131.7,44.58a12.14,12.14,0,0,0-7.4,0L77.66,59.7,54.48,48.11a20,20,0,0,0-26.83,9L2.12,108.11a20,20,0,0,0,9,26.83l26.67,13.34,51.18,37.41A12.15,12.15,0,0,0,93,187.62l62,16a12.27,12.27,0,0,0,3,.38,12,12,0,0,0,8.48-3.52l52.62-52.62,25.83-12.92a20,20,0,0,0,8.95-26.83Zm-58.12,29.15-27.52-26a12,12,0,0,0-16.76.26c-9.66,9.74-25.06,16.81-40.81,9.55l38.19-37h22.72l25.81,51.63ZM47.32,71.37,60.59,78l-22,43.9-13.27-6.63Zm107,107.3L101.23,165l-42-30.66L85.17,82.5,128,68.61l1.69.55L90,107.68l-.13.12a20,20,0,0,0,3.4,31c20.95,13.39,46,12.07,66.33-2.73l19.2,18.15Zm63-56.77-22-43.9,13.27-6.63,21.95,43.9ZM118.55,219a12,12,0,0,1-14.62,8.62l-26.6-6.87a12,12,0,0,1-4.08-1.93L48.92,201a12,12,0,0,1,14.16-19.37l22.47,16.42,24.38,6.29A12,12,0,0,1,118.55,219Z"},"receipt":{"c":"Business","f":"M216,40H40A16,16,0,0,0,24,56V208a8,8,0,0,0,11.58,7.15L64,200.94l28.42,14.21a8,8,0,0,0,7.16,0L128,200.94l28.42,14.21a8,8,0,0,0,7.16,0L192,200.94l28.42,14.21A8,8,0,0,0,232,208V56A16,16,0,0,0,216,40ZM176,144H80a8,8,0,0,1,0-16h96a8,8,0,0,1,0,16Zm0-32H80a8,8,0,0,1,0-16h96a8,8,0,0,1,0,16Z","b":"M68,100A12,12,0,0,1,80,88h96a12,12,0,0,1,0,24H80A12,12,0,0,1,68,100Zm12,52h96a12,12,0,0,0,0-24H80a12,12,0,0,0,0,24ZM236,56V208a12,12,0,0,1-17.37,10.73L192,205.42l-26.63,13.31a12,12,0,0,1-10.74,0L128,205.42l-26.63,13.31a12,12,0,0,1-10.74,0L64,205.42,37.37,218.73A12,12,0,0,1,20,208V56A20,20,0,0,1,40,36H216A20,20,0,0,1,236,56Zm-24,4H44V188.58l14.63-7.31a12,12,0,0,1,10.74,0L96,194.58l26.63-13.31a12,12,0,0,1,10.74,0L160,194.58l26.63-13.31a12,12,0,0,1,10.74,0L212,188.58Z"},"storefront":{"c":"Business","f":"M231.69,93.81,217.35,43.6A16.07,16.07,0,0,0,202,32H54A16.07,16.07,0,0,0,38.65,43.6L24.31,93.81A7.94,7.94,0,0,0,24,96v16a40,40,0,0,0,16,32v72a8,8,0,0,0,8,8H208a8,8,0,0,0,8-8V144a40,40,0,0,0,16-32V96A7.94,7.94,0,0,0,231.69,93.81ZM88,112a24,24,0,0,1-35.12,21.26,7.88,7.88,0,0,0-1.82-1.06A24,24,0,0,1,40,112v-8H88Zm64,0a24,24,0,0,1-48,0v-8h48Zm64,0a24,24,0,0,1-11.07,20.2,8.08,8.08,0,0,0-1.8,1.05A24,24,0,0,1,168,112v-8h48Z","b":"M236,96a12,12,0,0,0-.44-3.3L221.2,42.51A20.08,20.08,0,0,0,202,28H54A20.08,20.08,0,0,0,34.8,42.51L20.46,92.7A12,12,0,0,0,20,96h0v16a43.94,43.94,0,0,0,16,33.92V216a12,12,0,0,0,12,12H208a12,12,0,0,0,12-12V145.92A43.94,43.94,0,0,0,236,112V96ZM57.05,52H199l9.14,32H47.91Zm91,56v4a20,20,0,0,1-40,0v-4ZM53,128.71A20,20,0,0,1,44,112v-4H84v4a20,20,0,0,1-20,20,19.76,19.76,0,0,1-9.07-2.2A11.54,11.54,0,0,0,53,128.71ZM196,204H60V155.81c1.32.12,2.65.19,4,.19a43.86,43.86,0,0,0,32-13.85,43.89,43.89,0,0,0,64,0A43.86,43.86,0,0,0,192,156c1.35,0,2.68-.07,4-.19Zm16-92a20,20,0,0,1-9,16.71,11.66,11.66,0,0,0-1.88,1.09A20,20,0,0,1,172,112v-4h40Z"},"shopping-cart":{"c":"Business","f":"M230.14,58.87A8,8,0,0,0,224,56H62.68L56.6,22.57A8,8,0,0,0,48.73,16H24a8,8,0,0,0,0,16h18L67.56,172.29a24,24,0,0,0,5.33,11.27,28,28,0,1,0,44.4,8.44h45.42A27.75,27.75,0,0,0,160,204a28,28,0,1,0,28-28H91.17a8,8,0,0,1-7.87-6.57L80.13,152h116a24,24,0,0,0,23.61-19.71l12.16-66.86A8,8,0,0,0,230.14,58.87ZM104,204a12,12,0,1,1-12-12A12,12,0,0,1,104,204Zm96,0a12,12,0,1,1-12-12A12,12,0,0,1,200,204Z","b":"M233.21,56.31A12,12,0,0,0,224,52H66L60.53,21.85A12,12,0,0,0,48.73,12H24a12,12,0,0,0,0,24H38.71L63.62,173a28,28,0,0,0,4.07,10.21A32,32,0,1,0,123,196h34a32,32,0,1,0,31-24H91.17a4,4,0,0,1-3.93-3.28L84.92,156H196.1a28,28,0,0,0,27.55-23l12.16-66.86A12,12,0,0,0,233.21,56.31ZM100,204a8,8,0,1,1-8-8A8,8,0,0,1,100,204Zm88,8a8,8,0,1,1,8-8A8,8,0,0,1,188,212Zm12-83.28A4,4,0,0,1,196.1,132H80.56L70.38,76H209.62Z"},"shopping-bag":{"c":"Business","f":"M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm-88,96A48.05,48.05,0,0,1,80,88a8,8,0,0,1,16,0,32,32,0,0,0,64,0,8,8,0,0,1,16,0A48.05,48.05,0,0,1,128,136Z","b":"M216,36H40A20,20,0,0,0,20,56V200a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A20,20,0,0,0,216,36Zm-4,160H44V60H212ZM76,88a12,12,0,0,1,24,0,28,28,0,0,0,56,0,12,12,0,0,1,24,0A52,52,0,0,1,76,88Z"},"tag":{"c":"Business","f":"M243.31,136,144,36.69A15.86,15.86,0,0,0,132.69,32H40a8,8,0,0,0-8,8v92.69A15.86,15.86,0,0,0,36.69,144L136,243.31a16,16,0,0,0,22.63,0l84.68-84.68a16,16,0,0,0,0-22.63ZM84,96A12,12,0,1,1,96,84,12,12,0,0,1,84,96Z","b":"M246.15,133.18,146.83,33.86A19.85,19.85,0,0,0,132.69,28H40A12,12,0,0,0,28,40v92.69a19.85,19.85,0,0,0,5.86,14.14l99.32,99.32a20,20,0,0,0,28.28,0l84.69-84.69A20,20,0,0,0,246.15,133.18Zm-98.83,93.17L52,131V52h79l95.32,95.32ZM104,88A16,16,0,1,1,88,72,16,16,0,0,1,104,88Z"},"percent":{"c":"Business","f":"M176,172a12,12,0,1,1-12-12A12,12,0,0,1,176,172ZM92,96A12,12,0,1,0,80,84,12,12,0,0,0,92,96ZM224,48V208a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32H208A16,16,0,0,1,224,48ZM64,84A28,28,0,1,0,92,56,28,28,0,0,0,64,84Zm128,88a28,28,0,1,0-28,28A28,28,0,0,0,192,172ZM189.66,66.34a8,8,0,0,0-11.32,0l-112,112a8,8,0,0,0,11.32,11.32l112-112A8,8,0,0,0,189.66,66.34Z","b":"M208.49,64.47l-144,144a12,12,0,1,1-17-17l144-144a12,12,0,0,1,17,17ZM47.72,104.27A40,40,0,1,1,76,116,39.72,39.72,0,0,1,47.72,104.27ZM60,76a16,16,0,1,0,4.69-11.31A15.87,15.87,0,0,0,60,76ZM220,180a40,40,0,1,1-11.72-28.29A39.71,39.71,0,0,1,220,180Zm-24,0a15.87,15.87,0,0,0-4.69-11.32h0A16,16,0,1,0,196,180Z"},"package":{"c":"Business","f":"M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,32l80.35,44L178.57,92.29l-80.35-44Zm0,88L47.65,76,81.56,57.43l80.35,44Zm88,55.85h0l-80,43.79V133.83l32-17.51V152a8,8,0,0,0,16,0V107.56l32-17.51v85.76Z","b":"M225.6,62.64l-88-48.17a19.91,19.91,0,0,0-19.2,0l-88,48.17A20,20,0,0,0,20,80.19v95.62a20,20,0,0,0,10.4,17.55l88,48.17a19.89,19.89,0,0,0,19.2,0l88-48.17A20,20,0,0,0,236,175.81V80.19A20,20,0,0,0,225.6,62.64ZM128,36.57,200,76,178.57,87.73l-72-39.42Zm0,78.83L56,76,81.56,62l72,39.41ZM44,96.79l72,39.4v76.67L44,173.44Zm96,116.07V136.19l24-13.13V152a12,12,0,0,0,24,0V109.92l24-13.13v76.65Z"},"truck":{"c":"Business","f":"M255.43,117l-14-35A15.93,15.93,0,0,0,226.58,72H192V64a8,8,0,0,0-8-8H32A16,16,0,0,0,16,72V184a16,16,0,0,0,16,16H49a32,32,0,0,0,62,0h50a32,32,0,0,0,62,0h17a16,16,0,0,0,16-16V120A8.13,8.13,0,0,0,255.43,117ZM80,208a16,16,0,1,1,16-16A16,16,0,0,1,80,208ZM32,136V72H176v64Zm160,72a16,16,0,1,1,16-16A16,16,0,0,1,192,208Zm0-96V88h34.58l9.6,24Z","b":"M255.14,115.54l-14-35A19.89,19.89,0,0,0,222.58,68H196V64a12,12,0,0,0-12-12H32A20,20,0,0,0,12,72V184a20,20,0,0,0,20,20H46.06a36,36,0,0,0,67.88,0h44.12a36,36,0,0,0,67.88,0H236a20,20,0,0,0,20-20V120A21.7,21.7,0,0,0,255.14,115.54ZM196,92h23.88l6.4,16H196ZM80,204a12,12,0,1,1,12-12A12,12,0,0,1,80,204Zm92-41.92A36.32,36.32,0,0,0,158.06,180H113.94a36,36,0,0,0-67.88,0H36V140H172ZM172,116H36V76H172Zm20,88a12,12,0,1,1,12-12A12,12,0,0,1,192,204Zm40-24h-6.06A36.09,36.09,0,0,0,196,156.23V132h36Z"},"calendar-check":{"c":"Business","f":"M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM169.66,133.66l-48,48a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L116,164.69l42.34-42.35a8,8,0,0,1,11.32,11.32ZM48,80V48H72v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80Z","b":"M208,28H188V24a12,12,0,0,0-24,0v4H92V24a12,12,0,0,0-24,0v4H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28ZM68,52a12,12,0,0,0,24,0h72a12,12,0,0,0,24,0h16V76H52V52ZM52,204V100H204V204Zm120.49-84.49a12,12,0,0,1,0,17l-48,48a12,12,0,0,1-17,0l-24-24a12,12,0,0,1,17-17L116,159l39.51-39.52A12,12,0,0,1,172.49,119.51Z"},"clipboard-text":{"c":"Business","f":"M200,32H163.74a47.92,47.92,0,0,0-71.48,0H56A16,16,0,0,0,40,48V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm-72,0a32,32,0,0,1,32,32H96A32,32,0,0,1,128,32Zm32,128H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm0-32H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Z","b":"M172,164a12,12,0,0,1-12,12H96a12,12,0,0,1,0-24h64A12,12,0,0,1,172,164Zm-12-52H96a12,12,0,0,0,0,24h64a12,12,0,0,0,0-24Zm60-64V216a20,20,0,0,1-20,20H56a20,20,0,0,1-20-20V48A20,20,0,0,1,56,28H90.53a51.88,51.88,0,0,1,74.94,0H200A20,20,0,0,1,220,48ZM100.29,60h55.42a28,28,0,0,0-55.42,0ZM196,52H178.59A52.13,52.13,0,0,1,180,64v8a12,12,0,0,1-12,12H88A12,12,0,0,1,76,72V64a52.13,52.13,0,0,1,1.41-12H60V212H196Z"},"envelope":{"c":"Business","f":"M224,48H32a8,8,0,0,0-8,8V192a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A8,8,0,0,0,224,48ZM98.71,128,40,181.81V74.19Zm11.84,10.85,12,11.05a8,8,0,0,0,10.82,0l12-11.05,58,53.15H52.57ZM157.29,128,216,74.18V181.82Z","b":"M224,44H32A12,12,0,0,0,20,56V192a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A12,12,0,0,0,224,44Zm-96,83.72L62.85,68h130.3ZM92.79,128,44,172.72V83.28Zm17.76,16.28,9.34,8.57a12,12,0,0,0,16.22,0l9.34-8.57L193.15,188H62.85ZM163.21,128,212,83.28v89.44Z"},"chat-circle":{"c":"Business","f":"M232,128A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Z","b":"M128,20A108,108,0,0,0,31.85,177.23L21,209.66A20,20,0,0,0,46.34,235l32.43-10.81A108,108,0,1,0,128,20Zm0,192a84,84,0,0,1-42.06-11.27,12,12,0,0,0-6-1.62,12.1,12.1,0,0,0-3.8.62l-29.79,9.93,9.93-29.79a12,12,0,0,0-1-9.81A84,84,0,1,1,128,212Z"},"chat-teardrop":{"c":"Business","f":"M232,124A100.11,100.11,0,0,1,132,224H48a16,16,0,0,1-16-16V124a100,100,0,0,1,200,0Z","b":"M132,20A104.11,104.11,0,0,0,28,124v84a20,20,0,0,0,20,20h84a104,104,0,0,0,0-208Zm0,184H52V124a80,80,0,1,1,80,80Z"},"megaphone":{"c":"Business","f":"M200,72H160.2c-2.91-.17-53.62-3.74-101.91-44.24A16,16,0,0,0,32,40V200a16,16,0,0,0,26.29,12.25c37.77-31.68,77-40.76,93.71-43.3v31.72A16,16,0,0,0,159.12,214l11,7.33A16,16,0,0,0,194.5,212l11.77-44.36A48,48,0,0,0,200,72ZM179,207.89l0,.11-11-7.33V168h21.6ZM200,152H168V88h32a32,32,0,1,1,0,64Z","b":"M252,120a52.06,52.06,0,0,0-52-52H160.32c-3.44-.21-52.6-4-99.46-43.3A20,20,0,0,0,28,40V200a19.8,19.8,0,0,0,11.54,18.12,19.86,19.86,0,0,0,21.32-2.81A192.92,192.92,0,0,1,144,174.47v26.2a20,20,0,0,0,8.9,16.64,11.35,11.35,0,0,0,1.39.8l14.44,7.06A20,20,0,0,0,198.37,213l11.09-41.82A52.07,52.07,0,0,0,252,120ZM52,191.63V48.4c36.17,28.07,72.17,38.1,92,41.66V150C124.17,153.52,88.17,163.55,52,191.63ZM176.39,202.2,168,198.1V172h16.4ZM200,148H168V92h32a28,28,0,1,1,0,56Z"},"newspaper":{"c":"Business","f":"M216,48H56A16,16,0,0,0,40,64V184a8,8,0,0,1-16,0V88A8,8,0,0,0,8,88v96.11A24,24,0,0,0,32,208H208a24,24,0,0,0,24-24V64A16,16,0,0,0,216,48ZM176,152H96a8,8,0,0,1,0-16h80a8,8,0,0,1,0,16Zm0-32H96a8,8,0,0,1,0-16h80a8,8,0,0,1,0,16Z","b":"M92,108a12,12,0,0,1,12-12h72a12,12,0,0,1,0,24H104A12,12,0,0,1,92,108Zm12,52h72a12,12,0,0,0,0-24H104a12,12,0,0,0,0,24ZM236,64V184a28,28,0,0,1-28,28H36A32,32,0,0,1,4,180V88a12,12,0,0,1,24,0v92a8,8,0,0,0,16,0V64A20,20,0,0,1,64,44H216A20,20,0,0,1,236,64Zm-24,4H68V180a32,32,0,0,1-1,8H208a4,4,0,0,0,4-4Z"},"cube":{"c":"Tech","f":"M223.68,66.15,135.68,18a15.88,15.88,0,0,0-15.36,0l-88,48.17a16,16,0,0,0-8.32,14v95.64a16,16,0,0,0,8.32,14l88,48.17a15.88,15.88,0,0,0,15.36,0l88-48.17a16,16,0,0,0,8.32-14V80.18A16,16,0,0,0,223.68,66.15ZM128,120,47.65,76,128,32l80.35,44Zm8,99.64V133.83l80-43.78v85.76Z","b":"M225.6,62.64l-88-48.17a19.91,19.91,0,0,0-19.2,0l-88,48.17A20,20,0,0,0,20,80.19v95.62a20,20,0,0,0,10.4,17.55l88,48.17a19.89,19.89,0,0,0,19.2,0l88-48.17A20,20,0,0,0,236,175.81V80.19A20,20,0,0,0,225.6,62.64ZM128,36.57,200,76,128,115.4,56,76ZM44,96.79l72,39.4v76.67L44,173.44Zm96,116.07V136.19l72-39.4v76.65Z"},"cpu":{"c":"Tech","f":"M104,104h48v48H104Zm136,48a8,8,0,0,1-8,8H216v40a16,16,0,0,1-16,16H160v16a8,8,0,0,1-16,0V216H112v16a8,8,0,0,1-16,0V216H56a16,16,0,0,1-16-16V160H24a8,8,0,0,1,0-16H40V112H24a8,8,0,0,1,0-16H40V56A16,16,0,0,1,56,40H96V24a8,8,0,0,1,16,0V40h32V24a8,8,0,0,1,16,0V40h40a16,16,0,0,1,16,16V96h16a8,8,0,0,1,0,16H216v32h16A8,8,0,0,1,240,152ZM168,96a8,8,0,0,0-8-8H96a8,8,0,0,0-8,8v64a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8Z","b":"M156,88H100a12,12,0,0,0-12,12v56a12,12,0,0,0,12,12h56a12,12,0,0,0,12-12V100A12,12,0,0,0,156,88Zm-12,56H112V112h32Zm88-4H220V116h12a12,12,0,0,0,0-24H220V56a20,20,0,0,0-20-20H164V24a12,12,0,0,0-24,0V36H116V24a12,12,0,0,0-24,0V36H56A20,20,0,0,0,36,56V92H24a12,12,0,0,0,0,24H36v24H24a12,12,0,0,0,0,24H36v36a20,20,0,0,0,20,20H92v12a12,12,0,0,0,24,0V220h24v12a12,12,0,0,0,24,0V220h36a20,20,0,0,0,20-20V164h12a12,12,0,0,0,0-24Zm-36,56H60V60H196Z"},"code":{"c":"Tech","f":"M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM92.8,145.6a8,8,0,1,1-9.6,12.8l-32-24a8,8,0,0,1,0-12.8l32-24a8,8,0,0,1,9.6,12.8L69.33,128Zm58.89-71.4-32,112a8,8,0,1,1-15.38-4.4l32-112a8,8,0,0,1,15.38,4.4Zm53.11,60.2-32,24a8,8,0,0,1-9.6-12.8L186.67,128,163.2,110.4a8,8,0,1,1,9.6-12.8l32,24a8,8,0,0,1,0,12.8Z","b":"M71.68,97.22,34.74,128l36.94,30.78a12,12,0,1,1-15.36,18.44l-48-40a12,12,0,0,1,0-18.44l48-40A12,12,0,0,1,71.68,97.22Zm176,21.56-48-40a12,12,0,1,0-15.36,18.44L221.26,128l-36.94,30.78a12,12,0,1,0,15.36,18.44l48-40a12,12,0,0,0,0-18.44ZM164.1,28.72a12,12,0,0,0-15.38,7.18l-64,176a12,12,0,0,0,7.18,15.37A11.79,11.79,0,0,0,96,228a12,12,0,0,0,11.28-7.9l64-176A12,12,0,0,0,164.1,28.72Z"},"lightbulb":{"c":"Tech","f":"M176,232a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,232Zm40-128a87.55,87.55,0,0,1-33.64,69.21A16.24,16.24,0,0,0,176,186v6a16,16,0,0,1-16,16H96a16,16,0,0,1-16-16v-6a16,16,0,0,0-6.23-12.66A87.59,87.59,0,0,1,40,104.49C39.74,56.83,78.26,17.14,125.88,16A88,88,0,0,1,216,104Zm-32.11-9.34a57.6,57.6,0,0,0-46.56-46.55,8,8,0,0,0-2.66,15.78c16.57,2.79,30.63,16.85,33.44,33.45A8,8,0,0,0,176,104a9,9,0,0,0,1.35-.11A8,8,0,0,0,183.89,94.66Z","b":"M180,232a12,12,0,0,1-12,12H88a12,12,0,0,1,0-24h80A12,12,0,0,1,180,232Zm40-128a91.51,91.51,0,0,1-35.17,72.35A12.26,12.26,0,0,0,180,186v2a20,20,0,0,1-20,20H96a20,20,0,0,1-20-20v-2a12,12,0,0,0-4.7-9.51A91.57,91.57,0,0,1,36,104.52C35.73,54.69,76,13.2,125.79,12A92,92,0,0,1,220,104Zm-24,0a68,68,0,0,0-69.65-68C89.56,36.88,59.8,67.55,60,104.38a67.71,67.71,0,0,0,26.1,53.19A35.87,35.87,0,0,1,100,184h56.1A36.13,36.13,0,0,1,170,157.49,67.68,67.68,0,0,0,196,104Zm-20.07-5.32a48.5,48.5,0,0,0-31.91-40,12,12,0,0,0-8,22.62,24.31,24.31,0,0,1,16.09,20,12,12,0,0,0,23.86-2.64Z"},"atom":{"c":"Tech","f":"M196.12,128c24.65-34.61,37.22-70.38,19.74-87.86S162.61,35.23,128,59.88C93.39,35.23,57.62,22.66,40.14,40.14S35.23,93.39,59.88,128c-24.65,34.61-37.22,70.38-19.74,87.86h0c5.63,5.63,13.15,8.14,21.91,8.14,18.47,0,42.48-11.17,66-27.88C151.47,212.83,175.47,224,194,224c8.76,0,16.29-2.52,21.91-8.14h0C233.34,198.38,220.77,162.61,196.12,128Zm8.43-76.55c7.64,7.64,2.48,32.4-18.52,63.28a300.33,300.33,0,0,0-21.19-23.57A302.47,302.47,0,0,0,141.27,70C172.15,49,196.91,43.81,204.55,51.45Zm-153.1,0c2.2-2.21,5.83-3.35,10.62-3.35C73.89,48.1,92.76,55,114.72,70A304,304,0,0,0,91.16,91.16,300.33,300.33,0,0,0,70,114.73C49,83.85,43.81,59.09,51.45,51.45Zm0,153.1C43.81,196.91,49,172.15,70,141.27a300.33,300.33,0,0,0,21.19,23.57A304.18,304.18,0,0,0,114.73,186C83.85,207,59.09,212.19,51.45,204.55ZM128,140a12,12,0,1,1,12-12A12,12,0,0,1,128,140Zm76.55,64.56c-7.64,7.65-32.4,2.48-63.28-18.52a304.18,304.18,0,0,0,23.57-21.19A300.33,300.33,0,0,0,186,141.27C207,172.15,212.19,196.91,204.55,204.55Z","b":"M219.23,159.2a196.66,196.66,0,0,0-18-31.2,196.66,196.66,0,0,0,18-31.2c11.84-26.31,11.69-47.48-.43-59.6s-33.29-12.27-59.6-.43a196.66,196.66,0,0,0-31.2,18,196.66,196.66,0,0,0-31.2-18c-26.31-11.84-47.48-11.69-59.6.43s-12.27,33.29-.43,59.6a196.66,196.66,0,0,0,18,31.2,196.66,196.66,0,0,0-18,31.2c-11.84,26.31-11.69,47.48.43,59.6h0C43.33,224.93,51.78,228,62,228c10,0,21.77-2.92,34.76-8.77a196.66,196.66,0,0,0,31.2-18,196.66,196.66,0,0,0,31.2,18c13,5.85,24.74,8.77,34.76,8.77,10.26,0,18.71-3.07,24.84-9.2h0C230.92,206.68,231.07,185.51,219.23,159.2Zm-17.41-105c5.25,5.26,1.79,26-16,53.78-5.61-6.66-11.65-13.25-18.07-19.67S154.7,75.83,148,70.22C175.82,52.39,196.56,48.93,201.82,54.18ZM171.24,128a288.6,288.6,0,0,1-20.51,22.73A288.6,288.6,0,0,1,128,171.24a288.6,288.6,0,0,1-22.73-20.51A288.6,288.6,0,0,1,84.76,128,298.55,298.55,0,0,1,128,84.76a286.83,286.83,0,0,1,22.73,20.51A286.83,286.83,0,0,1,171.24,128ZM54.18,54.18c1.46-1.45,4.1-2.24,7.75-2.24,9.53,0,25.94,5.39,46,18.28-6.66,5.61-13.25,11.65-19.67,18.07S75.83,101.3,70.22,108C52.39,80.18,48.93,59.44,54.18,54.18Zm0,147.64c-5.25-5.26-1.79-26,16-53.78,5.61,6.66,11.65,13.25,18.07,19.67s13,12.46,19.67,18.07C80.18,203.61,59.44,207.07,54.18,201.82Zm147.64,0c-5.26,5.25-26,1.79-53.78-16,6.66-5.61,13.25-11.65,19.67-18.07s12.46-13,18.07-19.67C203.61,175.82,207.07,196.56,201.82,201.82ZM144,128a16,16,0,1,1-16-16A16,16,0,0,1,144,128Z"},"globe":{"c":"Tech","f":"M128,24h0A104,104,0,1,0,232,128,104.12,104.12,0,0,0,128,24Zm78.36,64H170.71a135.28,135.28,0,0,0-22.3-45.6A88.29,88.29,0,0,1,206.37,88ZM216,128a87.61,87.61,0,0,1-3.33,24H174.16a157.44,157.44,0,0,0,0-48h38.51A87.61,87.61,0,0,1,216,128ZM128,43a115.27,115.27,0,0,1,26,45H102A115.11,115.11,0,0,1,128,43ZM102,168H154a115.11,115.11,0,0,1-26,45A115.27,115.27,0,0,1,102,168Zm-3.9-16a140.84,140.84,0,0,1,0-48h59.88a140.84,140.84,0,0,1,0,48Zm50.35,61.6a135.28,135.28,0,0,0,22.3-45.6h35.66A88.29,88.29,0,0,1,148.41,213.6Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,187a113.4,113.4,0,0,1-20.39-35h40.82a116.94,116.94,0,0,1-10,20.77A108.61,108.61,0,0,1,128,207Zm-26.49-59a135.42,135.42,0,0,1,0-40h53a135.42,135.42,0,0,1,0,40ZM44,128a83.49,83.49,0,0,1,2.43-20H77.25a160.63,160.63,0,0,0,0,40H46.43A83.49,83.49,0,0,1,44,128Zm84-79a113.4,113.4,0,0,1,20.39,35H107.59a116.94,116.94,0,0,1,10-20.77A108.61,108.61,0,0,1,128,49Zm50.73,59h30.82a83.52,83.52,0,0,1,0,40H178.75a160.63,160.63,0,0,0,0-40Zm20.77-24H173.71a140.82,140.82,0,0,0-15.5-34.36A84.51,84.51,0,0,1,199.52,84ZM97.79,49.64A140.82,140.82,0,0,0,82.29,84H56.48A84.51,84.51,0,0,1,97.79,49.64ZM56.48,172H82.29a140.82,140.82,0,0,0,15.5,34.36A84.51,84.51,0,0,1,56.48,172Zm101.73,34.36A140.82,140.82,0,0,0,173.71,172h25.81A84.51,84.51,0,0,1,158.21,206.36Z"},"wifi-high":{"c":"Tech","f":"M244.35,92.8l-104,125.43A15.93,15.93,0,0,1,128,224h0a15.93,15.93,0,0,1-12.31-5.77L11.65,92.8A15.65,15.65,0,0,1,8.11,80.91,15.93,15.93,0,0,1,14.28,70.1,186.67,186.67,0,0,1,128,32,186.67,186.67,0,0,1,241.72,70.1a15.93,15.93,0,0,1,6.17,10.81A15.65,15.65,0,0,1,244.35,92.8Z","b":"M144,204a16,16,0,1,1-16-16A16,16,0,0,1,144,204ZM239.61,83.91a176,176,0,0,0-223.22,0,12,12,0,1,0,15.23,18.55,152,152,0,0,1,192.76,0,12,12,0,1,0,15.23-18.55Zm-32.16,35.73a128,128,0,0,0-158.9,0,12,12,0,0,0,14.9,18.81,104,104,0,0,1,129.1,0,12,12,0,0,0,14.9-18.81ZM175.07,155.3a80.05,80.05,0,0,0-94.14,0,12,12,0,0,0,14.14,19.4,56,56,0,0,1,65.86,0,12,12,0,1,0,14.14-19.4Z"},"cloud":{"c":"Tech","f":"M160.06,40A88.1,88.1,0,0,0,81.29,88.67h0A87.48,87.48,0,0,0,72,127.73,8.18,8.18,0,0,1,64.57,136,8,8,0,0,1,56,128a103.66,103.66,0,0,1,5.34-32.92,4,4,0,0,0-4.75-5.18A64.09,64.09,0,0,0,8,152c0,35.19,29.75,64,65,64H160a88.09,88.09,0,0,0,87.93-91.48C246.11,77.54,207.07,40,160.06,40Z","b":"M160,36A92.09,92.09,0,0,0,79,84.36,68,68,0,1,0,72,220h88a92,92,0,0,0,0-184Zm0,160H72a44,44,0,0,1-1.82-88A91.86,91.86,0,0,0,68,128a12,12,0,0,0,24,0,68,68,0,1,1,68,68Z"},"database":{"c":"Tech","f":"M128,24C74.17,24,32,48.6,32,80v96c0,31.4,42.17,56,96,56s96-24.6,96-56V80C224,48.6,181.83,24,128,24Zm80,104c0,9.62-7.88,19.43-21.61,26.92C170.93,163.35,150.19,168,128,168s-42.93-4.65-58.39-13.08C55.88,147.43,48,137.62,48,128V111.36c17.06,15,46.23,24.64,80,24.64s62.94-9.68,80-24.64Zm-21.61,74.92C170.93,211.35,150.19,216,128,216s-42.93-4.65-58.39-13.08C55.88,195.43,48,185.62,48,176V159.36c17.06,15,46.23,24.64,80,24.64s62.94-9.68,80-24.64V176C208,185.62,200.12,195.43,186.39,202.92Z","b":"M196,35.52C177.62,25.51,153.48,20,128,20S78.38,25.51,60,35.52C39.37,46.79,28,62.58,28,80v96c0,17.42,11.37,33.21,32,44.48,18.35,10,42.49,15.52,68,15.52s49.62-5.51,68-15.52c20.66-11.27,32-27.06,32-44.48V80C228,62.58,216.63,46.79,196,35.52ZM204,128c0,17-31.21,36-76,36s-76-19-76-36v-8.46a88.9,88.9,0,0,0,8,4.94c18.35,10,42.49,15.52,68,15.52s49.62-5.51,68-15.52a88.9,88.9,0,0,0,8-4.94ZM128,44c44.79,0,76,19,76,36s-31.21,36-76,36S52,97,52,80,83.21,44,128,44Zm0,168c-44.79,0-76-19-76-36v-8.46a88.9,88.9,0,0,0,8,4.94c18.35,10,42.49,15.52,68,15.52s49.62-5.51,68-15.52a88.9,88.9,0,0,0,8-4.94V176C204,193,172.79,212,128,212Z"},"laptop":{"c":"Tech","f":"M232,168h-8V72a24,24,0,0,0-24-24H56A24,24,0,0,0,32,72v96H24a8,8,0,0,0-8,8v16a24,24,0,0,0,24,24H216a24,24,0,0,0,24-24V176A8,8,0,0,0,232,168ZM112,72h32a8,8,0,0,1,0,16H112a8,8,0,0,1,0-16ZM224,192a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8v-8H224Z","b":"M232,156h-4V72a28,28,0,0,0-28-28H56A28,28,0,0,0,28,72v84H24a12,12,0,0,0-12,12v24a28,28,0,0,0,28,28H216a28,28,0,0,0,28-28V168A12,12,0,0,0,232,156ZM52,72a4,4,0,0,1,4-4H200a4,4,0,0,1,4,4v84H52ZM220,192a4,4,0,0,1-4,4H40a4,4,0,0,1-4-4V180H220ZM156,96a12,12,0,0,1-12,12H112a12,12,0,0,1,0-24h32A12,12,0,0,1,156,96Z"},"device-mobile":{"c":"Tech","f":"M176,16H80A24,24,0,0,0,56,40V216a24,24,0,0,0,24,24h96a24,24,0,0,0,24-24V40A24,24,0,0,0,176,16ZM80,32h96a8,8,0,0,1,8,8v8H72V40A8,8,0,0,1,80,32Zm96,192H80a8,8,0,0,1-8-8v-8H184v8A8,8,0,0,1,176,224Z","b":"M176,12H80A28,28,0,0,0,52,40V216a28,28,0,0,0,28,28h96a28,28,0,0,0,28-28V40A28,28,0,0,0,176,12ZM76,76H180V180H76Zm4-40h96a4,4,0,0,1,4,4V52H76V40A4,4,0,0,1,80,36Zm96,184H80a4,4,0,0,1-4-4V204H180v12A4,4,0,0,1,176,220Z"},"monitor":{"c":"Tech","f":"M232,64V176a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V64A24,24,0,0,1,48,40H208A24,24,0,0,1,232,64ZM160,216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Z","b":"M208,36H48A28,28,0,0,0,20,64V176a28,28,0,0,0,28,28H208a28,28,0,0,0,28-28V64A28,28,0,0,0,208,36Zm4,140a4,4,0,0,1-4,4H48a4,4,0,0,1-4-4V64a4,4,0,0,1,4-4H208a4,4,0,0,1,4,4Zm-40,52a12,12,0,0,1-12,12H96a12,12,0,0,1,0-24h64A12,12,0,0,1,172,228Z"},"camera":{"c":"Creative","f":"M208,56H180.28L166.65,35.56A8,8,0,0,0,160,32H96a8,8,0,0,0-6.65,3.56L75.71,56H48A24,24,0,0,0,24,80V192a24,24,0,0,0,24,24H208a24,24,0,0,0,24-24V80A24,24,0,0,0,208,56Zm-44,76a36,36,0,1,1-36-36A36,36,0,0,1,164,132Z","b":"M208,52H182.42L170,33.34A12,12,0,0,0,160,28H96a12,12,0,0,0-10,5.34L73.57,52H48A28,28,0,0,0,20,80V192a28,28,0,0,0,28,28H208a28,28,0,0,0,28-28V80A28,28,0,0,0,208,52Zm4,140a4,4,0,0,1-4,4H48a4,4,0,0,1-4-4V80a4,4,0,0,1,4-4H80a12,12,0,0,0,10-5.34L102.42,52h51.15L166,70.66A12,12,0,0,0,176,76h32a4,4,0,0,1,4,4ZM128,84a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,84Zm0,72a24,24,0,1,1,24-24A24,24,0,0,1,128,156Z"},"microphone":{"c":"Tech","f":"M80,128V64a48,48,0,0,1,96,0v64a48,48,0,0,1-96,0Zm128,0a8,8,0,0,0-16,0,64,64,0,0,1-128,0,8,8,0,0,0-16,0,80.11,80.11,0,0,0,72,79.6V240a8,8,0,0,0,16,0V207.6A80.11,80.11,0,0,0,208,128Z","b":"M128,180a52.06,52.06,0,0,0,52-52V64A52,52,0,0,0,76,64v64A52.06,52.06,0,0,0,128,180ZM100,64a28,28,0,0,1,56,0v64a28,28,0,0,1-56,0Zm40,155.22V240a12,12,0,0,1-24,0V219.22A92.14,92.14,0,0,1,36,128a12,12,0,0,1,24,0,68,68,0,0,0,136,0,12,12,0,0,1,24,0A92.14,92.14,0,0,1,140,219.22Z"},"headphones":{"c":"Tech","f":"M232,128v56a24,24,0,0,1-24,24H192a24,24,0,0,1-24-24V144a24,24,0,0,1,24-24h23.65a87.71,87.71,0,0,0-87-80H128a88,88,0,0,0-87.64,80H64a24,24,0,0,1,24,24v40a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V128A104.11,104.11,0,0,1,201.89,54.66,103.41,103.41,0,0,1,232,128Z","b":"M204.73,51.85A108.07,108.07,0,0,0,20,128v56a28,28,0,0,0,28,28H64a28,28,0,0,0,28-28V144a28,28,0,0,0-28-28H44.84A84.05,84.05,0,0,1,128,44h.64a83.7,83.7,0,0,1,82.52,72H192a28,28,0,0,0-28,28v40a28,28,0,0,0,28,28h16a28,28,0,0,0,28-28V128A107.34,107.34,0,0,0,204.73,51.85ZM64,140a4,4,0,0,1,4,4v40a4,4,0,0,1-4,4H48a4,4,0,0,1-4-4V140Zm148,44a4,4,0,0,1-4,4H192a4,4,0,0,1-4-4V144a4,4,0,0,1,4-4h20Z"},"game-controller":{"c":"Tech","f":"M247.44,173.75a.68.68,0,0,0,0-.14L231.05,89.44c0-.06,0-.12,0-.18A60.08,60.08,0,0,0,172,40H83.89a59.88,59.88,0,0,0-59,49.52L8.58,173.61a.68.68,0,0,0,0,.14,36,36,0,0,0,60.9,31.71l.35-.37L109.52,160h37l39.71,45.09c.11.13.23.25.35.37A36.08,36.08,0,0,0,212,216a36,36,0,0,0,35.43-42.25ZM104,112H96v8a8,8,0,0,1-16,0v-8H72a8,8,0,0,1,0-16h8V88a8,8,0,0,1,16,0v8h8a8,8,0,0,1,0,16Zm40-8a8,8,0,0,1,8-8h24a8,8,0,0,1,0,16H152A8,8,0,0,1,144,104Zm84.37,87.47a19.84,19.84,0,0,1-12.9,8.23A20.09,20.09,0,0,1,198,194.31L167.8,160H172a60,60,0,0,0,51-28.38l8.74,45A19.82,19.82,0,0,1,228.37,191.47Z","b":"M176,116H152a12,12,0,0,1,0-24h24a12,12,0,0,1,0,24ZM104,92h-4V88a12,12,0,0,0-24,0v4H72a12,12,0,0,0,0,24h4v4a12,12,0,0,0,24,0v-4h4a12,12,0,0,0,0-24ZM244.76,202.94a40,40,0,0,1-61,5.35,7,7,0,0,1-.53-.56L144.67,164H111.33L72.81,207.73c-.17.19-.35.38-.53.56A40,40,0,0,1,4.62,173.05a1.18,1.18,0,0,1,0-.2L21,88.79A63.88,63.88,0,0,1,83.88,36H172a64.08,64.08,0,0,1,62.93,52.48,1.8,1.8,0,0,1,0,.19l16.36,84.17a1.77,1.77,0,0,1,0,.2A39.74,39.74,0,0,1,244.76,202.94ZM172,140a40,40,0,0,0,0-80H83.89A39.9,39.9,0,0,0,44.62,93.06a1.55,1.55,0,0,0,0,.21l-16.34,84a16,16,0,0,0,13,18.44,16.07,16.07,0,0,0,13.86-4.21L96.9,144.07a12,12,0,0,1,9-4.07Zm55.76,37.31-7-35.95a63.84,63.84,0,0,1-44.27,22.46l24.41,27.72a16,16,0,0,0,26.85-14.23Z"},"battery-full":{"c":"Tech","f":"M200,56H32A24,24,0,0,0,8,80v96a24,24,0,0,0,24,24H200a24,24,0,0,0,24-24V80A24,24,0,0,0,200,56Zm8,120a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V80a8,8,0,0,1,8-8H200a8,8,0,0,1,8,8ZM192,96v64a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V96a8,8,0,0,1,8-8H184A8,8,0,0,1,192,96Zm64,0v64a8,8,0,0,1-16,0V96a8,8,0,0,1,16,0Z","b":"M196,52H28A28,28,0,0,0,0,80v96a28,28,0,0,0,28,28H196a28,28,0,0,0,28-28V80A28,28,0,0,0,196,52Zm4,124a4,4,0,0,1-4,4H28a4,4,0,0,1-4-4V80a4,4,0,0,1,4-4H196a4,4,0,0,1,4,4Zm-16-72v48a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm-40,0v48a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm-40,0v48a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm-40,0v48a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm192,0v48a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Z"},"plug":{"c":"Tech","f":"M237.66,77.66,203.31,112l26.35,26.34a8,8,0,0,1-11.32,11.32L212,143.31l-53,53a40,40,0,0,1-56.57,0L86.75,180.57,37.66,229.66a8,8,0,0,1-11.32-11.32l49.09-49.09L59.72,153.54a40,40,0,0,1,0-56.57l53-53-6.35-6.34a8,8,0,0,1,11.32-11.32L144,52.69l34.34-34.35a8,8,0,1,1,11.32,11.32L155.31,64,192,100.69l34.34-34.35a8,8,0,0,1,11.32,11.32Z","b":"M240.49,63.51a12,12,0,0,0-17,0L192,95,161,64l31.52-31.51a12,12,0,0,0-17-17L144,47,120.49,23.51a12,12,0,1,0-17,17L107,44,56.89,94.14a44,44,0,0,0,0,62.23l12.88,12.88L23.51,215.51a12,12,0,0,0,17,17l46.26-46.26,12.88,12.88a44,44,0,0,0,62.23,0L212,149l3.51,3.52a12,12,0,0,0,17-17L209,112l31.52-31.51A12,12,0,0,0,240.49,63.51Zm-95.6,118.63a20,20,0,0,1-28.29,0L73.86,139.4a20,20,0,0,1,0-28.29L124,61l71,71Z"},"circuitry":{"c":"Tech","f":"M88,111.31l48,48V220a4,4,0,0,1-4,4H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32H68a4,4,0,0,1,4,4V153.38a24,24,0,1,0,16,0ZM80,184a8,8,0,1,0-8-8A8,8,0,0,0,80,184Zm104-80a8,8,0,1,0-8,8A8,8,0,0,0,184,104Zm24-72H156a4,4,0,0,0-4,4V68.69l13.66,13.66a24,24,0,1,1-11.31,11.31l-16-16A8,8,0,0,1,136,72V36a4,4,0,0,0-4-4H92a4,4,0,0,0-4,4V88.69l61.66,61.65A8,8,0,0,1,152,156v64a4,4,0,0,0,4,4h52a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Z","b":"M208,28H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28ZM52,52H76v95.22a24,24,0,1,0,24,0V125l40,40v39H52ZM204,204H164V160a12,12,0,0,0-3.51-8.49L100,91V52h24V72a12,12,0,0,0,3.51,8.49l17.31,17.3a24,24,0,1,0,17-17L148,67V52h56Z"},"robot":{"c":"Tech","f":"M200,48H136V16a8,8,0,0,0-16,0V48H56A32,32,0,0,0,24,80V192a32,32,0,0,0,32,32H200a32,32,0,0,0,32-32V80A32,32,0,0,0,200,48ZM172,96a12,12,0,1,1-12,12A12,12,0,0,1,172,96ZM96,184H80a16,16,0,0,1,0-32H96ZM84,120a12,12,0,1,1,12-12A12,12,0,0,1,84,120Zm60,64H112V152h32Zm32,0H160V152h16a16,16,0,0,1,0,32Z","b":"M72,104a16,16,0,1,1,16,16A16,16,0,0,1,72,104Zm96,16a16,16,0,1,0-16-16A16,16,0,0,0,168,120Zm68-40V192a36,36,0,0,1-36,36H56a36,36,0,0,1-36-36V80A36,36,0,0,1,56,44h60V16a12,12,0,0,1,24,0V44h60A36,36,0,0,1,236,80Zm-24,0a12,12,0,0,0-12-12H56A12,12,0,0,0,44,80V192a12,12,0,0,0,12,12H200a12,12,0,0,0,12-12Zm-12,82a30,30,0,0,1-30,30H86a30,30,0,0,1,0-60h84A30,30,0,0,1,200,162Zm-80-6v12h16V156ZM86,168H96V156H86a6,6,0,0,0,0,12Zm90-6a6,6,0,0,0-6-6H160v12h10A6,6,0,0,0,176,162Z"},"qr-code":{"c":"Tech","f":"M120,56v48a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V56A16,16,0,0,1,56,40h48A16,16,0,0,1,120,56Zm-16,80H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm96-96H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40ZM144,184a8,8,0,0,0,8-8V144a8,8,0,0,0-16,0v32A8,8,0,0,0,144,184Zm64-32H184v-8a8,8,0,0,0-16,0v56H144a8,8,0,0,0,0,16h32a8,8,0,0,0,8-8V168h24a8,8,0,0,0,0-16Zm0,32a8,8,0,0,0-8,8v16a8,8,0,0,0,16,0V192A8,8,0,0,0,208,184Z","b":"M100,36H56A20,20,0,0,0,36,56v44a20,20,0,0,0,20,20h44a20,20,0,0,0,20-20V56A20,20,0,0,0,100,36ZM96,96H60V60H96Zm4,40H56a20,20,0,0,0-20,20v44a20,20,0,0,0,20,20h44a20,20,0,0,0,20-20V156A20,20,0,0,0,100,136Zm-4,60H60V160H96ZM200,36H156a20,20,0,0,0-20,20v44a20,20,0,0,0,20,20h44a20,20,0,0,0,20-20V56A20,20,0,0,0,200,36Zm-4,60H160V60h36Zm-60,76V148a12,12,0,0,1,24,0v24a12,12,0,0,1-24,0Zm84-8a12,12,0,0,1-12,12H196v32a12,12,0,0,1-12,12H148a12,12,0,0,1,0-24h24V148a12,12,0,0,1,24,0v4h12A12,12,0,0,1,220,164Z"},"palette":{"c":"Creative","f":"M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89ZM84,168a12,12,0,1,1,12-12A12,12,0,0,1,84,168Zm0-56a12,12,0,1,1,12-12A12,12,0,0,1,84,112Zm44-24a12,12,0,1,1,12-12A12,12,0,0,1,128,88Zm44,24a12,12,0,1,1,12-12A12,12,0,0,1,172,112Z","b":"M203.57,51A107.9,107.9,0,0,0,20,128c0,44.72,27.6,82.25,72,97.94A36,36,0,0,0,140,192a12,12,0,0,1,12-12h46.21a35.79,35.79,0,0,0,35.1-28A108.6,108.6,0,0,0,236,127.09,107.23,107.23,0,0,0,203.57,51Zm6.34,95.67a11.91,11.91,0,0,1-11.7,9.3H152a36,36,0,0,0-36,36,12,12,0,0,1-16,11.3c-16.65-5.88-30.65-15.76-40.48-28.56A76,76,0,0,1,44,128a84,84,0,0,1,83.13-84H128a84.35,84.35,0,0,1,84,83.29A84.72,84.72,0,0,1,209.91,146.71ZM144,76a16,16,0,1,1-16-16A16,16,0,0,1,144,76Zm-44,24A16,16,0,1,1,84,84,16,16,0,0,1,100,100Zm0,56a16,16,0,1,1-16-16A16,16,0,0,1,100,156Zm88-56a16,16,0,1,1-16-16A16,16,0,0,1,188,100Z"},"paint-brush":{"c":"Creative","f":"M232,32a8,8,0,0,0-8-8c-44.08,0-89.31,49.71-114.43,82.63A60,60,0,0,0,32,164c0,30.88-19.54,44.73-20.47,45.37A8,8,0,0,0,16,224H92a60,60,0,0,0,57.37-77.57C182.3,121.31,232,76.08,232,32ZM124.42,113.55q5.14-6.66,10.09-12.55A76.23,76.23,0,0,1,155,121.49q-5.9,4.94-12.55,10.09A60.54,60.54,0,0,0,124.42,113.55Zm42.7-2.68a92.57,92.57,0,0,0-22-22c31.78-34.53,55.75-45,69.9-47.91C212.17,55.12,201.65,79.09,167.12,110.87Z","b":"M236,32a12,12,0,0,0-12-12c-44.78,0-90,48.54-115.9,82a64,64,0,0,0-80,62c0,12-3.1,22.71-9.23,31.76A43,43,0,0,1,9.4,206.05a11.88,11.88,0,0,0-4.91,13.38A12.07,12.07,0,0,0,16.11,228h76A64,64,0,0,0,154,148C187.49,122.05,236,76.8,236,32ZM209.62,46.39c-4,12.92-13.15,27.49-26.92,42.91-3,3.39-6.16,6.7-9.35,9.89a104.31,104.31,0,0,0-16.5-16.51c3.19-3.19,6.49-6.32,9.88-9.35C182.15,59.55,196.71,50.43,209.62,46.39ZM92.07,204H42a80.17,80.17,0,0,0,10.14-40,40,40,0,1,1,40,40Zm38.18-91.32c3.12-3.93,6.55-8.09,10.23-12.35a80.52,80.52,0,0,1,15.23,15.24c-4.26,3.68-8.42,7.11-12.35,10.23A64.43,64.43,0,0,0,130.25,112.68Z"},"pen-nib":{"c":"Creative","f":"M243.31,81.36,174.63,12.68a16,16,0,0,0-22.63,0L123.56,41.12l-58,21.76A16,16,0,0,0,55.36,75.23L34.59,199.83a4,4,0,0,0,6.77,3.49l57-57a23.85,23.85,0,0,1-2.29-12.08,24,24,0,1,1,13.6,23.4l-57,57a4,4,0,0,0,3.49,6.77l124.61-20.77a16,16,0,0,0,12.35-10.16l21.77-58.07L243.31,104a16,16,0,0,0,0-22.63ZM208,116.68,139.32,48l24-24L232,92.68Z","b":"M252,92.68a19.86,19.86,0,0,0-5.86-14.14L177.46,9.85a20,20,0,0,0-28.29,0L121.35,37.67,64.11,59.14A20,20,0,0,0,51.4,74.58L28.16,214A12,12,0,0,0,40,228a11.9,11.9,0,0,0,2-.16l139.45-23.25a20.07,20.07,0,0,0,15.44-12.7l21.46-57.25,27.82-27.82A19.85,19.85,0,0,0,252,92.68ZM175.2,181.3,75,198l33-33a34,34,0,1,0-17-17L58,181,74.7,80.8,125,61.94,194.05,131ZM112,134a10,10,0,1,1,10,10A10,10,0,0,1,112,134Zm96-23L145,48l18.34-18.34,63,63Z"},"film-reel":{"c":"Creative","f":"M232,216H183.36A103.95,103.95,0,1,0,128,232H232a8,8,0,0,0,0-16ZM80,148a20,20,0,1,1,20-20A20,20,0,0,1,80,148Zm48,48a20,20,0,1,1,20-20A20,20,0,0,1,128,196Zm0-96a20,20,0,1,1,20-20A20,20,0,0,1,128,100Zm28,28a20,20,0,1,1,20,20A20,20,0,0,1,156,128Z","b":"M232,212H195.8A107.94,107.94,0,1,0,128,236H232a12,12,0,0,0,0-24ZM44,128a84,84,0,1,1,84,84A84.09,84.09,0,0,1,44,128Zm64-44a20,20,0,1,1,20,20A20,20,0,0,1,108,84Zm20,108a20,20,0,1,1,20-20A20,20,0,0,1,128,192Zm24-64a20,20,0,1,1,20,20A20,20,0,0,1,152,128Zm-48,0a20,20,0,1,1-20-20A20,20,0,0,1,104,128Z"},"music-notes":{"c":"Creative","f":"M212.92,17.71a7.89,7.89,0,0,0-6.86-1.46l-128,32A8,8,0,0,0,72,56V166.1A36,36,0,1,0,88,196V102.25l112-28V134.1A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.71Z","b":"M215.38,14.54a12,12,0,0,0-10.29-2.18l-128,32A12,12,0,0,0,68,56V159.35A40,40,0,1,0,92,196V113.37l104-26v40A40,40,0,1,0,220,164V24A12,12,0,0,0,215.38,14.54ZM52,212a16,16,0,1,1,16-16A16,16,0,0,1,52,212ZM92,88.63V65.37l104-26V62.63ZM180,180a16,16,0,1,1,16-16A16,16,0,0,1,180,180Z"},"play-circle":{"c":"Creative","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm40.55,110.58-52,36A8,8,0,0,1,104,164V92a8,8,0,0,1,12.55-6.58l52,36a8,8,0,0,1,0,13.16Z","b":"M176,128a12,12,0,0,1-5.17,9.87l-52,36A12,12,0,0,1,100,164V92a12,12,0,0,1,18.83-9.87l52,36A12,12,0,0,1,176,128Zm60,0A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Z"},"image":{"c":"Creative","f":"M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM156,88a12,12,0,1,1-12,12A12,12,0,0,1,156,88Zm60,112H40V160.69l46.34-46.35a8,8,0,0,1,11.32,0h0L165,181.66a8,8,0,0,0,11.32-11.32l-17.66-17.65L173,138.34a8,8,0,0,1,11.31,0L216,170.07V200Z","b":"M144,96a16,16,0,1,1,16,16A16,16,0,0,1,144,96Zm92-40V200a20,20,0,0,1-20,20H40a20,20,0,0,1-20-20V56A20,20,0,0,1,40,36H216A20,20,0,0,1,236,56ZM44,60v79.72l33.86-33.86a20,20,0,0,1,28.28,0L147.31,147l17.18-17.17a20,20,0,0,1,28.28,0L212,149.09V60Zm0,136H162.34L92,125.66l-48,48Zm168,0V183l-33.37-33.37L164.28,164l32,32Z"},"magic-wand":{"c":"Creative","f":"M248,152a8,8,0,0,1-8,8H224v16a8,8,0,0,1-16,0V160H192a8,8,0,0,1,0-16h16V128a8,8,0,0,1,16,0v16h16A8,8,0,0,1,248,152ZM56,72H72V88a8,8,0,0,0,16,0V72h16a8,8,0,0,0,0-16H88V40a8,8,0,0,0-16,0V56H56a8,8,0,0,0,0,16ZM184,192h-8v-8a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0v-8h8a8,8,0,0,0,0-16ZM219.31,80,80,219.31a16,16,0,0,1-22.62,0L36.68,198.63a16,16,0,0,1,0-22.63L176,36.69a16,16,0,0,1,22.63,0l20.68,20.68A16,16,0,0,1,219.31,80ZM208,68.69,187.31,48l-32,32L176,100.69Z","b":"M252,152a12,12,0,0,1-12,12H228v12a12,12,0,0,1-24,0V164H192a12,12,0,0,1,0-24h12V128a12,12,0,0,1,24,0v12h12A12,12,0,0,1,252,152ZM56,76H68V88a12,12,0,0,0,24,0V76h12a12,12,0,1,0,0-24H92V40a12,12,0,0,0-24,0V52H56a12,12,0,0,0,0,24ZM184,188h-4v-4a12,12,0,0,0-24,0v4h-4a12,12,0,0,0,0,24h4v4a12,12,0,0,0,24,0v-4h4a12,12,0,0,0,0-24ZM222.14,82.83,82.82,222.14a20,20,0,0,1-28.28,0L33.85,201.46a20,20,0,0,1,0-28.29L173.17,33.86a20,20,0,0,1,28.28,0l20.69,20.68A20,20,0,0,1,222.14,82.83ZM159,112,144,97,53.65,187.31l15,15Zm43.31-43.31-15-15L161,80l15,15Z"},"aperture":{"c":"Creative","f":"M232,128A104,104,0,0,0,54.46,54.46,104,104,0,0,0,128,232h.09A104,104,0,0,0,232,128ZM49.18,88.92l51.21,9.35L46.65,161.53A88.39,88.39,0,0,1,49.18,88.92Zm160.17,5.54a88.41,88.41,0,0,1-2.53,72.62l-51.21-9.35Zm-8.08-15.2L167.55,119,139.63,40.78a87.38,87.38,0,0,1,50.6,25A88.74,88.74,0,0,1,201.27,79.26ZM122.43,40.19l17.51,49L58.3,74.32a89.28,89.28,0,0,1,7.47-8.55A87.37,87.37,0,0,1,122.43,40.19ZM54.73,176.74,88.45,137l27.92,78.18a88,88,0,0,1-61.64-38.48Zm78.84,39.06-17.51-49L139.14,171h0l58.52,10.69a87.5,87.5,0,0,1-64.13,34.12Z","b":"M204.41,51.63a108,108,0,1,0,0,152.74A107.38,107.38,0,0,0,204.41,51.63Zm-17,17A83.85,83.85,0,0,1,196.26,79L169,111.09l-23.3-65.21A83.52,83.52,0,0,1,187.43,68.6Zm-118.85,0a83.44,83.44,0,0,1,51.11-24.2l14.16,39.65L65.71,71.61C66.64,70.59,67.59,69.59,68.58,68.6ZM48,153.7a84.48,84.48,0,0,1,3.4-60.3L92.84,101Zm20.55,33.7A83.94,83.94,0,0,1,59.74,177L87,144.91l23.3,65.21A83.53,83.53,0,0,1,68.58,187.4Zm36.36-63.61,15.18-17.85,23.06,4.21,7.88,22.06-15.17,17.85-23.06-4.21Zm82.49,63.61a83.49,83.49,0,0,1-51.11,24.2L122.15,172l68.14,12.44C189.36,185.41,188.41,186.41,187.43,187.4ZM163.16,155,208,102.3a84.43,84.43,0,0,1-3.41,60.3Z"},"lamp":{"c":"Creative","f":"M246.68,156.4A8,8,0,0,1,240,160H208v32a8,8,0,0,1-16,0V160H136v48h24a8,8,0,0,1,0,16H96a8,8,0,0,1,0-16h24V160H16a8,8,0,0,1-7.35-11.15l48-112A8,8,0,0,1,64,32H192a8,8,0,0,1,7.35,4.85l48,112A8,8,0,0,1,246.68,156.4Z","b":"M251,147.27l-48-112A12,12,0,0,0,192,28H64a12,12,0,0,0-11,7.27l-48,112A12,12,0,0,0,16,164H116v40H96a12,12,0,0,0,0,24h64a12,12,0,0,0,0-24H140V164h48v28a12,12,0,0,0,24,0V164h28a12,12,0,0,0,11-16.73ZM34.2,140,71.91,52H184.09l37.71,88Z"},"eyedropper":{"c":"Creative","f":"M224,67.3a35.79,35.79,0,0,0-11.26-25.66c-14-13.28-36.72-12.78-50.62,1.13L138.8,66.2a24,24,0,0,0-33.14.77l-5,5a16,16,0,0,0,0,22.64l2,2.06-51,51a39.75,39.75,0,0,0-10.53,38l-8,18.41A13.68,13.68,0,0,0,36,219.3a15.92,15.92,0,0,0,17.71,3.35L71.23,215a39.89,39.89,0,0,0,37.06-10.75l51-51,2.06,2.06a16,16,0,0,0,22.62,0l5-5a24,24,0,0,0,.74-33.18l23.75-23.87A35.75,35.75,0,0,0,224,67.3ZM97,193a24,24,0,0,1-24,6,8,8,0,0,0-5.55.31l-18.1,7.91L57,189.41a8,8,0,0,0,.25-5.75A23.88,23.88,0,0,1,63,159l51-51,33.94,34Z","b":"M228,67.24a39.77,39.77,0,0,0-12.51-28.52C199.91,24,174.71,24.5,159.29,39.93L142.48,56.84a28,28,0,0,0-35.64,3.29l-9,9a20,20,0,0,0-.73,27.49L48.9,144.84A43.76,43.76,0,0,0,37,185.28l-7.5,17.19a17.66,17.66,0,0,0,3.71,19.65,19.9,19.9,0,0,0,22.15,4.19l16.31-7.13a43.88,43.88,0,0,0,39.45-12.09l48.24-48.26a20,20,0,0,0,27.47-.73l9-9a28.06,28.06,0,0,0,3.26-35.72l17.23-17.33A39.69,39.69,0,0,0,228,67.24ZM94.15,190.11a20,20,0,0,1-20,5,11.93,11.93,0,0,0-8.32.47L57,199.38,60.69,191a12,12,0,0,0,.37-8.64,19.92,19.92,0,0,1,4.81-20.55l48.2-48.22,28.28,28.3Zm105.14-111-25.37,25.52a12,12,0,0,0,0,16.95l4.88,4.89a4,4,0,0,1,0,5.66l-6.14,6.15-55-55.05,6.14-6.14a4,4,0,0,1,5.65,0L134.35,82a12,12,0,0,0,8.49,3.51h0A12,12,0,0,0,151.34,82l24.94-25.08c6.3-6.3,16.48-6.63,22.71-.74a16,16,0,0,1,.3,23Z"},"crop":{"c":"Creative","f":"M208,32H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM120,80h48a8,8,0,0,1,8,8v48a8,8,0,0,1-16,0V96H120a8,8,0,0,1,0-16Zm72,96H176v16a8,8,0,0,1-16,0V176H88a8,8,0,0,1-8-8V96H64a8,8,0,0,1,0-16H80V64a8,8,0,0,1,16,0v96h96a8,8,0,0,1,0,16Z","b":"M244,192a12,12,0,0,1-12,12H204v28a12,12,0,0,1-24,0V204H64a12,12,0,0,1-12-12V76H24a12,12,0,0,1,0-24H52V24a12,12,0,0,1,24,0V180H232A12,12,0,0,1,244,192ZM104,76h76v76a12,12,0,0,0,24,0V64a12,12,0,0,0-12-12H104a12,12,0,0,0,0,24Z"},"coffee":{"c":"Lifestyle","f":"M208,80H32a8,8,0,0,0-8,8v48a96.3,96.3,0,0,0,32.54,72H32a8,8,0,0,0,0,16H208a8,8,0,0,0,0-16H183.46a96.59,96.59,0,0,0,27-40.09A40,40,0,0,0,248,128v-8A40,40,0,0,0,208,80Zm24,48a24,24,0,0,1-17.2,23,95.78,95.78,0,0,0,1.2-15V97.38A24,24,0,0,1,232,120ZM112,56V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0Zm32,0V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0ZM80,56V24a8,8,0,0,1,16,0V56a8,8,0,0,1-16,0Z","b":"M212,76H32A12,12,0,0,0,20,88v48a100.24,100.24,0,0,0,26.73,68H32a12,12,0,0,0,0,24H208a12,12,0,0,0,0-24H193.27a100.75,100.75,0,0,0,20-32A44,44,0,0,0,256,128v-8A44.05,44.05,0,0,0,212,76Zm-16,60a76.27,76.27,0,0,1-42,68H86a76.27,76.27,0,0,1-42-68V100H196Zm36-8a20,20,0,0,1-12.57,18.55A97.17,97.17,0,0,0,220,136V101.68A20,20,0,0,1,232,120ZM68,48V24a12,12,0,0,1,24,0V48a12,12,0,0,1-24,0Zm40,0V24a12,12,0,0,1,24,0V48a12,12,0,0,1-24,0Zm40,0V24a12,12,0,0,1,24,0V48a12,12,0,0,1-24,0Z"},"pizza":{"c":"Lifestyle","f":"M239.54,63a15.91,15.91,0,0,0-7.25-9.9,201.49,201.49,0,0,0-208.58,0,16,16,0,0,0-5.37,22l96,157.27a16,16,0,0,0,27.36,0l96-157.27A15.82,15.82,0,0,0,239.54,63Zm-55.1,68.53a40,40,0,0,0-41.38,67.77L128,224,96.5,172.43a40,40,0,1,0-41.35-67.76L48.8,94.26a152,152,0,0,1,158.39,0Z","b":"M243.43,62.05a19.93,19.93,0,0,0-9.06-12.38,205.51,205.51,0,0,0-212.74,0,20,20,0,0,0-6.7,27.48h0l96,157.26a20,20,0,0,0,34.2,0l96-157.26A19.82,19.82,0,0,0,243.43,62.05ZM128,44a180.93,180.93,0,0,1,90.45,24.14L210,82A164.15,164.15,0,0,0,46,82L37.55,68.14A180.93,180.93,0,0,1,128,44ZM83.88,144.06l-20.74-34A20,20,0,0,1,92,128,20.12,20.12,0,0,1,83.88,144.06ZM128,216.36,96.44,164.65A44,44,0,0,0,91.8,88.72a140.45,140.45,0,0,1,105.71,13.74l-8.95,14.66a44,44,0,0,0-45.75,75ZM148,156a20,20,0,0,1,28-18.32l-20.64,33.83A20,20,0,0,1,148,156Z"},"ice-cream":{"c":"Lifestyle","f":"M208,97.37V96A80,80,0,0,0,48,96v1.37A24,24,0,0,0,56,144h3.29l54.82,95.94a16,16,0,0,0,27.78,0L196.71,144H200a24,24,0,0,0,8-46.63ZM146.89,198.94,115.5,144h19.29l21.75,38.06ZM77.71,144H97.07l40.61,71.06L128,232Zm88,21.94L153.21,144h25.08Z","b":"M228,116a32.14,32.14,0,0,0-16.37-27.92,84,84,0,0,0-167.26,0,32,32,0,0,0,12.51,59.77l53.75,94.07a20,20,0,0,0,34.74,0l53.75-94.07A32,32,0,0,0,228,116ZM58.39,108.16A12,12,0,0,0,68,96.4V96a60,60,0,0,1,120,0v.4a12,12,0,0,0,9.61,11.76A8,8,0,0,1,196,124H60a8,8,0,0,1-1.61-15.84Zm113,39.84-16.5,28.88L138.39,148Zm-86.78,0h26.14l30.32,53.06L128,223.94Z"},"cake":{"c":"Lifestyle","f":"M208,88H136V79a32.06,32.06,0,0,0,24-31c0-28-26.44-45.91-27.56-46.66a8,8,0,0,0-8.88,0C122.44,2.09,96,20,96,48a32.06,32.06,0,0,0,24,31v9H48a24,24,0,0,0-24,24v23.33a40.84,40.84,0,0,0,8,24.24V200a24,24,0,0,0,24,24H200a24,24,0,0,0,24-24V159.57a40.84,40.84,0,0,0,8-24.24V112A24,24,0,0,0,208,88ZM112,48c0-13.57,10-24.46,16-29.79,6,5.33,16,16.22,16,29.79a16,16,0,0,1-32,0Zm104,87.33c0,13.25-10.46,24.31-23.32,24.66A24,24,0,0,1,168,136a8,8,0,0,0-16,0,24,24,0,0,1-48,0,8,8,0,0,0-16,0,24,24,0,0,1-24.68,24C50.46,159.64,40,148.58,40,135.33V112a8,8,0,0,1,8-8H208a8,8,0,0,1,8,8Z","b":"M236,112a28,28,0,0,0-28-28H140V81.94A36.07,36.07,0,0,0,164,48c0-31.06-29.38-46.11-30.63-46.73a12,12,0,0,0-10.74,0C121.38,1.89,92,16.94,92,48a36.07,36.07,0,0,0,24,33.94V84H48a28,28,0,0,0-28,28v23.33a44.7,44.7,0,0,0,8,25.49V200a28,28,0,0,0,28,28H200a28,28,0,0,0,28-28V160.82a44.7,44.7,0,0,0,8-25.49ZM124,29.93a42.49,42.49,0,0,1,4-3.57,41.26,41.26,0,0,1,4,3.57c5.33,5.52,8,11.6,8,18.07a12,12,0,0,1-24,0C116,41.53,118.71,35.45,124,29.93ZM44,112a4,4,0,0,1,4-4H208a4,4,0,0,1,4,4v23.33c0,11.1-8.72,20.37-19.43,20.66A20,20,0,0,1,172,136a12,12,0,0,0-24,0,20,20,0,0,1-40,0,12,12,0,0,0-24,0,20,20,0,0,1-20.57,20C52.72,155.7,44,146.43,44,135.33Zm156,92H56a4,4,0,0,1-4-4V178.29A42.65,42.65,0,0,0,62.77,180a43.68,43.68,0,0,0,31.91-12.44c.46-.44.9-.9,1.33-1.35a44,44,0,0,0,64,0c.43.45.87.91,1.33,1.35A43.66,43.66,0,0,0,192,180l1.25,0A42.65,42.65,0,0,0,204,178.29V200A4,4,0,0,1,200,204Z"},"wine":{"c":"Lifestyle","f":"M205.33,103.67,183.56,29.74A8,8,0,0,0,175.89,24H80.11a8,8,0,0,0-7.67,5.74L50.67,103.67a63.46,63.46,0,0,0,17.42,64.67A87.41,87.41,0,0,0,120,191.63V232H88a8,8,0,1,0,0,16h80a8,8,0,1,0,0-16H136V191.63a87.39,87.39,0,0,0,51.91-23.29A63.48,63.48,0,0,0,205.33,103.67ZM86.09,40h83.82L190,108.19c.09.3.17.6.25.9-21.42,7.68-45.54-1.6-58.63-8.23C106.43,88.11,86.43,86.49,71.68,88.93Z","b":"M209.17,102.54,187.39,28.61A12,12,0,0,0,175.89,20H80.11a12,12,0,0,0-11.5,8.61L46.83,102.54a67.45,67.45,0,0,0,18.53,68.72A91.32,91.32,0,0,0,116,195.2V228H88a12,12,0,0,0,0,24h80a12,12,0,0,0,0-24H140V195.2a91.32,91.32,0,0,0,50.65-23.94A67.45,67.45,0,0,0,209.17,102.54ZM89.08,44h77.84l18.38,62.41c-10.88,2.8-28.05,3-51.88-9.12C110.68,85.78,91.92,83,77.24,84.22ZM128,172a67.5,67.5,0,0,1-46.26-18.27,43.55,43.55,0,0,1-12-43.89c18.44-5.33,38.64,1.66,52.87,8.87,11.55,5.85,30.18,13.28,50.26,13.28a74.15,74.15,0,0,0,14.29-1.35,43.2,43.2,0,0,1-12.87,23.09A67.5,67.5,0,0,1,128,172Z"},"airplane":{"c":"Lifestyle","f":"M240,136v32a8,8,0,0,1-8,8,7.61,7.61,0,0,1-1.57-.16L156,161v23.73l17.66,17.65A8,8,0,0,1,176,208v24a8,8,0,0,1-11,7.43l-37-14.81L91,239.43A8,8,0,0,1,80,232V208a8,8,0,0,1,2.34-5.66L100,184.69V161L25.57,175.84A7.61,7.61,0,0,1,24,176a8,8,0,0,1-8-8V136a8,8,0,0,1,4.42-7.16L100,89.06V44a28,28,0,0,1,56,0V89.06l79.58,39.78A8,8,0,0,1,240,136Z","b":"M237.37,125.27,164,88.58V48a36,36,0,0,0-72,0V88.58L18.63,125.27A12,12,0,0,0,12,136v32a12,12,0,0,0,14.35,11.77L92,166.64V179L79.51,191.51A12,12,0,0,0,76,200v32a12,12,0,0,0,16.46,11.14L128,228.92l35.54,14.22A11.91,11.91,0,0,0,168,244a12,12,0,0,0,12-12V200a12,12,0,0,0-3.51-8.49L164,179V166.64l65.65,13.13A12,12,0,0,0,244,168V136A12,12,0,0,0,237.37,125.27ZM220,153.36l-65.65-13.13A12,12,0,0,0,140,152v32a12,12,0,0,0,3.51,8.49L156,205v9.31l-23.54-9.42a12,12,0,0,0-8.92,0L100,214.28V205l12.49-12.48A12,12,0,0,0,116,184V152a12,12,0,0,0-14.35-11.77L36,153.36v-9.94l73.37-36.69A12,12,0,0,0,116,96V48a12,12,0,0,1,24,0V96a12,12,0,0,0,6.63,10.73L220,143.42Z"},"car":{"c":"Lifestyle","f":"M240,104H229.2L201.42,41.5A16,16,0,0,0,186.8,32H69.2a16,16,0,0,0-14.62,9.5L26.8,104H16a8,8,0,0,0,0,16h8v80a16,16,0,0,0,16,16H64a16,16,0,0,0,16-16v-8h96v8a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V120h8a8,8,0,0,0,0-16ZM80,152H56a8,8,0,0,1,0-16H80a8,8,0,0,1,0,16Zm120,0H176a8,8,0,0,1,0-16h24a8,8,0,0,1,0,16ZM44.31,104,69.2,48H186.8l24.89,56Z","b":"M240,100h-8.2L205.08,39.88A20,20,0,0,0,186.8,28H69.2A20,20,0,0,0,50.92,39.88L24.2,100H16a12,12,0,0,0,0,24h4v76a20,20,0,0,0,20,20H68a20,20,0,0,0,20-20V180h80v20a20,20,0,0,0,20,20h28a20,20,0,0,0,20-20V124h4a12,12,0,0,0,0-24ZM71.8,52H184.2l21.33,48H50.47ZM64,196H44V180H64Zm128,0V180h20v16Zm20-40H44V124H212Z"},"bicycle":{"c":"Lifestyle","f":"M54.46,164.71,82.33,126.5a48,48,0,1,1-12.92-9.44L41.54,155.29a8,8,0,1,0,12.92,9.42ZM208,112a47.81,47.81,0,0,0-16.93,3.09L214.91,156A8,8,0,1,1,201.09,164l-23.83-40.86A48,48,0,1,0,208,112ZM165.93,72H192a8,8,0,0,1,8,8,8,8,0,0,0,16,0,24,24,0,0,0-24-24H152a8,8,0,0,0-6.91,12l11.65,20H99.26L82.91,60A8,8,0,0,0,76,56H48a8,8,0,0,0,0,16H71.41L85.12,95.51,69.41,117.06a47.87,47.87,0,0,1,12.92,9.44l11.59-15.9L125.09,164A8,8,0,1,0,138.91,156l-30.32-52h57.48l11.19,19.17a48.11,48.11,0,0,1,13.81-8.08Z","b":"M204,108a51.82,51.82,0,0,0-15.13,2.25L168.89,76H192a4,4,0,0,1,4,4,12,12,0,0,0,24,0,28,28,0,0,0-28-28H148a12,12,0,0,0-10.37,18l8.14,14H109.56L94.37,58A12,12,0,0,0,84,52H52a12,12,0,0,0,0,24H77.11L88.18,95,74,112.89a52.17,52.17,0,1,0,18.8,14.92l8.37-10.57L118,146.05A12,12,0,1,0,138.7,134L123.56,108h36.21l8.39,14.38A52,52,0,1,0,204,108ZM80,160a28,28,0,1,1-21.71-27.28l-15.7,19.83a12,12,0,0,0,18.82,14.9l15.7-19.83A27.84,27.84,0,0,1,80,160Zm124,28a28,28,0,0,1-23.11-43.79l12.74,21.84A12,12,0,0,0,214.37,154l-12.75-21.84c.79-.07,1.58-.11,2.38-.11a28,28,0,0,1,0,56Z"},"boat":{"c":"Lifestyle","f":"M221.06,110.59,208,106.23V56a16,16,0,0,0-16-16H136V24a8,8,0,0,0-16,0V40H64A16,16,0,0,0,48,56v50.23l-13.06,4.36A16,16,0,0,0,24,125.77V152c0,61.54,97.89,86.72,102.06,87.76a8,8,0,0,0,3.88,0C134.11,238.72,232,213.54,232,152V125.77A16,16,0,0,0,221.06,110.59ZM136,168a8,8,0,0,1-16,0V104.87a8,8,0,0,1,16,0Zm56-67.1L130.53,80.41a8,8,0,0,0-5.06,0L64,100.9V56H192Z","b":"M222.33,106.79,212,103.35V56a20,20,0,0,0-20-20H140V24a12,12,0,0,0-24,0V36H64A20,20,0,0,0,44,56v47.35l-10.33,3.44a20,20,0,0,0-13.67,19V152c0,64.63,100.8,90.57,105.09,91.64a11.94,11.94,0,0,0,5.82,0C135.2,242.57,236,216.63,236,152V125.77A20,20,0,0,0,222.33,106.79ZM68,60H188V95.35L131.79,76.62a11.85,11.85,0,0,0-7.58,0L68,95.35Zm144,92c0,36.69-58.08,60.43-84,67.59-25.94-7.17-84-30.9-84-67.59V128.65l72-24V168a12,12,0,0,0,24,0V104.65l72,24Z"},"tree":{"c":"Lifestyle","f":"M128,187.85a72.44,72.44,0,0,0,8,4.62V232a8,8,0,0,1-16,0V192.47A72.44,72.44,0,0,0,128,187.85ZM198.1,62.59a76,76,0,0,0-140.2,0A71.71,71.71,0,0,0,16,127.8C15.9,166,48,199,86.14,200A72.22,72.22,0,0,0,120,192.47V156.94L76.42,135.16a8,8,0,1,1,7.16-14.32L120,139.06V88a8,8,0,0,1,16,0v27.06l36.42-18.22a8,8,0,1,1,7.16,14.32L136,132.94v59.53A72.17,72.17,0,0,0,168,200l1.82,0C208,199,240.11,166,240,127.8A71.71,71.71,0,0,0,198.1,62.59Z","b":"M201.17,59.62a80,80,0,0,0-146.34,0,76,76,0,0,0,61.17,139V232a12,12,0,0,0,24,0V198.64A76.26,76.26,0,0,0,168,204l1.92,0A76,76,0,0,0,201.17,59.62ZM169.35,180A52,52,0,0,1,140,171.79V135.42l41.37-20.69a12,12,0,1,0-10.74-21.46L140,108.58V88a12,12,0,0,0-24,0v44.58L85.37,117.27a12,12,0,0,0-10.74,21.46L116,159.42v12.37A52.24,52.24,0,0,1,86.65,180c-27.53-.69-50.72-24.56-50.65-52.13a51.81,51.81,0,0,1,32.61-48.1,12,12,0,0,0,6.78-7,56,56,0,0,1,105.22,0,12,12,0,0,0,6.78,7A51.81,51.81,0,0,1,220,127.85C220.08,155.41,196.88,179.29,169.35,180Z"},"flower":{"c":"Lifestyle","f":"M210.35,129.36c-.81-.47-1.7-.92-2.62-1.36.92-.44,1.81-.89,2.62-1.36a40,40,0,1,0-40-69.28c-.81.47-1.65,1-2.48,1.59.08-1,.13-2,.13-3a40,40,0,0,0-80,0c0,.94,0,1.94.13,3-.83-.57-1.67-1.12-2.48-1.59a40,40,0,1,0-40,69.28c.81.47,1.7.92,2.62,1.36-.92.44-1.81.89-2.62,1.36a40,40,0,1,0,40,69.28c.81-.47,1.65-1,2.48-1.59-.08,1-.13,2-.13,2.95a40,40,0,0,0,80,0c0-.94-.05-1.94-.13-2.95.83.57,1.67,1.12,2.48,1.59A39.79,39.79,0,0,0,190.29,204a40.43,40.43,0,0,0,10.42-1.38,40,40,0,0,0,9.64-73.28ZM128,156a28,28,0,1,1,28-28A28,28,0,0,1,128,156Z","b":"M215.64,128a44,44,0,0,0-43.82-75.9,44,44,0,0,0-87.64,0A44,44,0,0,0,40.36,128a44,44,0,0,0,43.82,75.89,44,44,0,0,0,87.64,0A44,44,0,0,0,215.64,128ZM108,128a20,20,0,1,1,20,20A20,20,0,0,1,108,128Zm72.35-53.32a20,20,0,1,1,20,34.64c-2.65,1.53-10.52,4.88-30.1,6.42a44.08,44.08,0,0,0-10.52-18.18C170.86,81.36,177.7,76.21,180.35,74.68ZM128,36a20,20,0,0,1,20,20c0,3.06-1,11.55-9.49,29.28a43.79,43.79,0,0,0-21,0C109,67.55,108,59.06,108,56A20,20,0,0,1,128,36ZM48.33,82a20,20,0,0,1,27.32-7.32c2.65,1.53,9.49,6.68,20.62,22.88a44.08,44.08,0,0,0-10.52,18.18c-19.58-1.54-27.45-4.89-30.1-6.42A20,20,0,0,1,48.33,82Zm27.32,99.32a20,20,0,1,1-20-34.64c2.65-1.53,10.52-4.88,30.1-6.42a44.08,44.08,0,0,0,10.52,18.18C85.14,174.64,78.3,179.79,75.65,181.32ZM128,220a20,20,0,0,1-20-20c0-3.06,1-11.55,9.49-29.28a43.79,43.79,0,0,0,21,0C147,188.45,148,196.94,148,200A20,20,0,0,1,128,220Zm79.67-46a20,20,0,0,1-27.32,7.32c-2.65-1.53-9.49-6.68-20.62-22.88a44.08,44.08,0,0,0,10.52-18.18c19.58,1.54,27.45,4.89,30.1,6.42A20,20,0,0,1,207.67,174Z"},"leaf":{"c":"Lifestyle","f":"M223.45,40.07a8,8,0,0,0-7.52-7.52C139.8,28.08,78.82,51,52.82,94a87.09,87.09,0,0,0-12.76,49A101.72,101.72,0,0,0,46.7,175.2a4,4,0,0,0,6.61,1.43l85-86.3a8,8,0,0,1,11.32,11.32L56.74,195.94,42.55,210.13a8.2,8.2,0,0,0-.6,11.1,8,8,0,0,0,11.71.43l16.79-16.79c14.14,6.84,28.41,10.57,42.56,11.07q1.67.06,3.33.06A86.93,86.93,0,0,0,162,203.18C205,177.18,227.93,116.21,223.45,40.07Z","b":"M227.42,39.86a12,12,0,0,0-11.28-11.28c-39.6-2.33-74.59,2.34-104,13.87C84,53.48,62.31,70.58,49.39,91.9c-17.62,29.11-17.66,64.45-.45,98.19L31.51,207.52a12,12,0,0,0,17,17l17.43-17.43c16.74,8.54,33.88,12.85,50.45,12.85a91.31,91.31,0,0,0,47.74-13.3c21.32-12.92,38.42-34.62,49.45-62.75C225.08,114.46,229.75,79.46,227.42,39.86ZM151.66,186.08C131.57,198.25,108,199.17,83.94,189l84.54-84.54a12,12,0,1,0-17-17L67,172.06c-10.14-24-9.22-47.63,3-67.72,20.91-34.53,70.54-53.72,134-52.25C205.38,115.53,186.19,165.17,151.66,186.08Z"},"butterfly":{"c":"Lifestyle","f":"M128,100.17a108.42,108.42,0,0,0-8-12.64V56a8,8,0,0,1,16,0V87.53A108.42,108.42,0,0,0,128,100.17ZM232.7,50.48C229,45.7,221.84,40,209,40c-16.85,0-38.46,11.28-57.81,30.16A140.07,140.07,0,0,0,136,87.53V180a8,8,0,0,1-16,0V87.53a140.07,140.07,0,0,0-15.15-17.37C85.49,51.28,63.88,40,47,40,34.16,40,27,45.7,23.3,50.48c-6.82,8.77-12.18,24.08-.21,71.2,6.05,23.83,19.51,33,30.63,36.42A44,44,0,0,0,128,205.27a44,44,0,0,0,74.28-47.17c11.12-3.4,24.57-12.59,30.63-36.42C239.63,95.24,244.85,66.1,232.7,50.48Z","b":"M235.79,48c-4.27-5.48-12.4-12-26.88-12-17.86,0-40.5,11.7-60.57,31.3-3,2.89-5.74,5.85-8.34,8.84V56a12,12,0,0,0-24,0V76.14c-2.6-3-5.38-6-8.34-8.84C87.59,47.7,65,36,47.09,36c-14.48,0-22.61,6.54-26.88,12C7,65,12,93.91,19.28,122.66c5.75,22.64,17.8,33,28.88,37.69A48.12,48.12,0,0,0,92,228a47.87,47.87,0,0,0,36-16.28A48,48,0,0,0,212,180a48.51,48.51,0,0,0-4.14-19.65c11.08-4.67,23.13-15,28.88-37.69C244,93.91,249,65,235.79,48ZM92,204a24,24,0,0,1-24-24,24.36,24.36,0,0,1,21.31-24.07,12,12,0,0,0-2.64-23.86A47.63,47.63,0,0,0,65.17,140c-8.19-.29-18-4.92-22.63-23.24-7.41-29.18-8.55-47.35-3.39-54C39.74,62,41.3,60,47.09,60,58.3,60,75.91,69.83,90.9,84.47c15.25,14.9,25.1,31.86,25.1,43.2V180A24,24,0,0,1,92,204Zm121.45-87.25C208.81,135.07,199,139.7,190.82,140a47.54,47.54,0,0,0-21.51-7.92,12,12,0,1,0-2.64,23.86A24.36,24.36,0,0,1,188,180a24,24,0,1,1-48,0V127.67c0-11.34,9.85-28.3,25.1-43.2C180.09,69.83,197.7,60,208.91,60c5.79,0,7.35,2,7.94,2.76C222,69.4,220.87,87.57,213.46,116.75Z"},"paw-print":{"c":"Lifestyle","f":"M240,108a28,28,0,1,1-28-28A28,28,0,0,1,240,108ZM72,108a28,28,0,1,0-28,28A28,28,0,0,0,72,108ZM92,88A28,28,0,1,0,64,60,28,28,0,0,0,92,88Zm72,0a28,28,0,1,0-28-28A28,28,0,0,0,164,88Zm23.12,60.86a35.3,35.3,0,0,1-16.87-21.14,44,44,0,0,0-84.5,0A35.25,35.25,0,0,1,69,148.82,40,40,0,0,0,88,224a39.48,39.48,0,0,0,15.52-3.13,64.09,64.09,0,0,1,48.87,0,40,40,0,0,0,34.73-72Z","b":"M236,108a24,24,0,1,1-24-24A24,24,0,0,1,236,108ZM68,108a24,24,0,1,0-24,24A24,24,0,0,0,68,108ZM92,84A24,24,0,1,0,68,60,24,24,0,0,0,92,84Zm72,0a24,24,0,1,0-24-24A24,24,0,0,0,164,84Zm48,100a44,44,0,0,1-61.1,40.55,60.15,60.15,0,0,0-45.8,0A44,44,0,0,1,67,145.34,31.33,31.33,0,0,0,81.91,126.6a48,48,0,0,1,92.18,0A31.34,31.34,0,0,0,189,145.34,44,44,0,0,1,212,184Zm-24,0a20,20,0,0,0-10.49-17.6l-.1-.06a55.22,55.22,0,0,1-26.37-33,24,24,0,0,0-46.08,0,55.21,55.21,0,0,1-26.37,33.05l-.1.06A20,20,0,0,0,88,204a19.77,19.77,0,0,0,7.8-1.58l.13,0a84,84,0,0,1,64.14,0l.13,0A19.77,19.77,0,0,0,168,204,20,20,0,0,0,188,184Z"},"mountains":{"c":"Lifestyle","f":"M254.88,195.92l-54.56-92.08A15.87,15.87,0,0,0,186.55,96h0a15.85,15.85,0,0,0-13.76,7.84l-15.64,26.39a4,4,0,0,0,0,4.07l26.8,45.47a8.13,8.13,0,0,1-1.89,10.55,8,8,0,0,1-11.8-2.26L101.79,71.88a16,16,0,0,0-27.58,0L1.11,195.94a8,8,0,0,0,1,9.52A8.23,8.23,0,0,0,8.23,208H247.77a8.29,8.29,0,0,0,6.09-2.55A8,8,0,0,0,254.88,195.92ZM64.43,120,88,80l23.57,40ZM140,52a24,24,0,1,1,24,24A24,24,0,0,1,140,52Z","b":"M160,80a32,32,0,1,0-32-32A32,32,0,0,0,160,80Zm0-40a8,8,0,1,1-8,8A8,8,0,0,1,160,40Zm94.32,153.88L199.76,101.8A19.85,19.85,0,0,0,182.55,92h0a19.83,19.83,0,0,0-17.2,9.8l-18.7,31.55-37.42-63.5a20,20,0,0,0-34.46,0L1.66,193.91A12,12,0,0,0,12,212H244a12,12,0,0,0,10.32-18.12ZM92,87.87,108.57,116H75.43ZM33,188l28.28-48h61.44L151,188Zm145.86,0L160.56,157l22-37.1L222.94,188Z"},"umbrella":{"c":"Lifestyle","f":"M240,126.63A112.21,112.21,0,0,0,128,24h0A112.21,112.21,0,0,0,16.05,126.63,16,16,0,0,0,32,144h88v56a32,32,0,0,0,64,0,8,8,0,0,0-16,0,16,16,0,0,1-32,0V144h88a16,16,0,0,0,16-17.37ZM32,128a96.15,96.15,0,0,1,76.2-85.89C96.48,58,81.85,86.11,80.17,128H32Zm143.83,0c-1.68-41.89-16.31-70-28-85.94A96.07,96.07,0,0,1,224,128Z","b":"M243.93,126.3A116.43,116.43,0,0,0,49,50.81a115.45,115.45,0,0,0-37,75.49A20,20,0,0,0,32,148h84v52a36,36,0,0,0,72,0,12,12,0,0,0-24,0,12,12,0,0,1-24,0V148h84a20,20,0,0,0,20-21.7ZM100.41,124c2.67-39.33,18.08-63.51,27.59-74.87,9.52,11.39,24.92,35.56,27.59,74.87ZM65.31,68.46A92,92,0,0,1,99,48.65C88.8,65.25,78.39,90.08,76.36,124H36.44A91.56,91.56,0,0,1,65.31,68.46ZM179.64,124c-2-33.92-12.44-58.75-22.65-75.35A92.19,92.19,0,0,1,219.56,124Z"},"drop":{"c":"Lifestyle","f":"M174,47.75a254.19,254.19,0,0,0-41.45-38.3,8,8,0,0,0-9.18,0A254.19,254.19,0,0,0,82,47.75C54.51,79.32,40,112.6,40,144a88,88,0,0,0,176,0C216,112.6,201.49,79.32,174,47.75Zm9.85,105.59a57.6,57.6,0,0,1-46.56,46.55A8.75,8.75,0,0,1,136,200a8,8,0,0,1-1.32-15.89c16.57-2.79,30.63-16.85,33.44-33.45a8,8,0,0,1,15.78,2.68Z","b":"M134.88,6.17a12,12,0,0,0-13.76,0,259,259,0,0,0-42.18,39C50.85,77.43,36,111.62,36,144a92,92,0,0,0,184,0C220,66.64,138.36,8.6,134.88,6.17ZM128,212a68.07,68.07,0,0,1-68-68c0-33.31,20-63.37,36.7-82.71A249.35,249.35,0,0,1,128,31.11a249.35,249.35,0,0,1,31.3,30.18C176,80.63,196,110.69,196,144A68.07,68.07,0,0,1,128,212Zm49.62-52.4a52,52,0,0,1-34,34,12.2,12.2,0,0,1-3.6.55,12,12,0,0,1-3.6-23.45,28,28,0,0,0,18.32-18.32,12,12,0,0,1,22.9,7.2Z"},"snowflake":{"c":"Lifestyle","f":"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm42.37,119.22,18.94-6.76a8,8,0,1,1,5.38,15.08l-15.48,5.52,4.52,16.87a8,8,0,0,1-5.66,9.8A8.23,8.23,0,0,1,176,184a8,8,0,0,1-7.73-5.93l-5.57-20.8L136,141.86v30.83l13.66,13.65a8,8,0,0,1-11.32,11.32L128,187.31l-10.34,10.35a8,8,0,0,1-11.32-11.32L120,172.69V141.86L93.3,157.27l-5.57,20.8A8,8,0,0,1,80,184a8.23,8.23,0,0,1-2.07-.27,8,8,0,0,1-5.66-9.8l4.52-16.87-15.48-5.52a8,8,0,0,1,5.38-15.08l18.94,6.76L112,128,85.63,112.78l-18.94,6.76A8.18,8.18,0,0,1,64,120a8,8,0,0,1-2.69-15.54l15.48-5.52L72.27,82.07a8,8,0,0,1,15.46-4.14l5.57,20.8L120,114.14V83.31L106.34,69.66a8,8,0,0,1,11.32-11.32L128,68.69l10.34-10.35a8,8,0,0,1,11.32,11.32L136,83.31v30.83l26.7-15.41,5.57-20.8a8,8,0,0,1,15.46,4.14l-4.52,16.87,15.48,5.52A8,8,0,0,1,192,120a8.18,8.18,0,0,1-2.69-.46l-18.94-6.76L144,128Z","b":"M227.65,149.14a12,12,0,0,1-8.79,14.51l-20.67,5.08,5.4,20.16a12,12,0,0,1-23.18,6.22l-7.29-27.2L140,148.78V187l20.48,20.48a12,12,0,0,1-17,17L128,209l-15.51,15.52a12,12,0,0,1-17-17L116,187V148.78L82.88,167.91l-7.29,27.2a12,12,0,0,1-23.18-6.22l5.4-20.16-20.67-5.08a12,12,0,1,1,5.72-23.3l27.89,6.85L104,128,70.75,108.8l-27.89,6.85A11.8,11.8,0,0,1,40,116a12,12,0,0,1-2.85-23.65l20.67-5.08-5.4-20.16a12,12,0,0,1,23.18-6.22l7.29,27.2L116,107.21V69L95.52,48.48a12,12,0,0,1,17-17L128,47l15.51-15.52a12,12,0,1,1,17,17L140,69v38.24l33.12-19.12,7.29-27.2a12,12,0,0,1,23.18,6.22l-5.4,20.16,20.67,5.08A12,12,0,0,1,216,116a11.8,11.8,0,0,1-2.87-.35l-27.89-6.85L152,128l33.25,19.2,27.89-6.85A12,12,0,0,1,227.65,149.14Z"},"sneaker":{"c":"Lifestyle","f":"M228.65,129.11l-28.06-9.35a4,4,0,0,0-2.63,0l-43.23,15.72A8.14,8.14,0,0,1,152,136a8,8,0,0,1-7.71-5.88,8.17,8.17,0,0,1,5.22-9.73L168,113.67a2.54,2.54,0,0,0-.06-4.8,23.93,23.93,0,0,1-8.8-5.25,4,4,0,0,0-4.17-.91l-24.22,8.8a8,8,0,0,1-10.44-5.39,8.17,8.17,0,0,1,5.22-9.73L146,88.93a4,4,0,0,0,2.31-5.34l-3.06-7.16a4,4,0,0,0-5.05-2.19l-25.5,9.27a8,8,0,0,1-10.44-5.39,8.17,8.17,0,0,1,5.22-9.73l24-8.73a4,4,0,0,0,2.31-5.33L130.39,41.6s0-.07,0-.1A16,16,0,0,0,110.25,33L34.53,60.49A16.05,16.05,0,0,0,24,75.53V192a16,16,0,0,0,16,16H240a16,16,0,0,0,16-16V167.06A40,40,0,0,0,228.65,129.11ZM240,192H40V176H240Z","b":"M255.8,162.93l0-.31A43.94,43.94,0,0,0,226,125.36l-56.62-20.2-.24-.09a20,20,0,0,1-11.92-10.78L134.06,40l-.06-.16A20.06,20.06,0,0,0,108.89,29.2L33.17,56.73A20.07,20.07,0,0,0,20,75.53V192a20,20,0,0,0,20,20H236a20,20,0,0,0,20-20V167.06C256,165.67,255.93,164.3,255.8,162.93ZM113.53,53.05l6,14L103.9,72.72a12,12,0,1,0,8.2,22.55L129,89.14l4.54,10.63-13.6,5A12,12,0,0,0,124,128a11.79,11.79,0,0,0,4.1-.73l19.57-7.11a43.86,43.86,0,0,0,13.8,7.64L218.09,148l.23.08a19.89,19.89,0,0,1,6.84,3.91H44V78.33ZM44,188V176H232v12Z"},"t-shirt":{"c":"Lifestyle","f":"M247.59,61.22,195.83,33A8,8,0,0,0,192,32H160a8,8,0,0,0-8,8,24,24,0,0,1-48,0,8,8,0,0,0-8-8H64a8,8,0,0,0-3.84,1L8.41,61.22A15.76,15.76,0,0,0,1.82,82.48l19.27,36.81A16.37,16.37,0,0,0,35.67,128H56v80a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V128h20.34a16.37,16.37,0,0,0,14.58-8.71l19.27-36.81A15.76,15.76,0,0,0,247.59,61.22ZM35.67,112a.62.62,0,0,1-.41-.13L16.09,75.26,56,53.48V112Zm185.07-.14a.55.55,0,0,1-.41.14H200V53.48l39.92,21.78Z","b":"M246.17,57.9,198.09,29.65h0A11.9,11.9,0,0,0,192,28H160a12,12,0,0,0-12,12,20,20,0,0,1-40,0A12,12,0,0,0,96,28H64a11.9,11.9,0,0,0-6.07,1.66h0L9.83,57.9A20.18,20.18,0,0,0,2,84l17.9,36.8A19.62,19.62,0,0,0,37.67,132H52v76a20,20,0,0,0,20,20H184a20,20,0,0,0,20-20V132h14.32a19.64,19.64,0,0,0,17.75-11.17L254,84A20.18,20.18,0,0,0,246.17,57.9ZM40.37,108,25.16,76.73,52,61v47ZM180,204H76V52h9.67a44,44,0,0,0,84.68,0H180Zm35.62-96H204V61l26.83,15.76Z"},"watch":{"c":"Lifestyle","f":"M175.3,63.53l-6.24-34.38A16,16,0,0,0,153.32,16H102.68A16,16,0,0,0,86.94,29.15L80.7,63.53a79.9,79.9,0,0,0,0,128.94l6.24,34.38A16,16,0,0,0,102.68,240h50.64a16,16,0,0,0,15.74-13.15l6.24-34.38a79.9,79.9,0,0,0,0-128.94ZM102.68,32h50.64l3.91,21.55a79.75,79.75,0,0,0-58.46,0Zm50.64,192H102.68l-3.91-21.55a79.75,79.75,0,0,0,58.46,0ZM168,136H128a8,8,0,0,1-8-8V88a8,8,0,0,1,16,0v32h32a8,8,0,0,1,0,16Z","b":"M208,128a79.85,79.85,0,0,0-27.95-60.68L173,28.43A20,20,0,0,0,153.32,12H102.68A20,20,0,0,0,83,28.43L76,67.32a79.84,79.84,0,0,0,0,121.36l7,38.89A20,20,0,0,0,102.68,244h50.64A20,20,0,0,0,173,227.57l7.05-38.89A79.85,79.85,0,0,0,208,128ZM106,36h44l2.9,16a79.76,79.76,0,0,0-49.76,0Zm44,184H106l-2.9-16a79.76,79.76,0,0,0,49.76,0Zm-22-36a56,56,0,1,1,56-56A56.06,56.06,0,0,1,128,184Zm40-56a12,12,0,0,1-12,12H128a12,12,0,0,1-12-12V100a12,12,0,0,1,24,0v16h16A12,12,0,0,1,168,128Z"},"diamonds-four":{"c":"Lifestyle","f":"M82.34,69.66a8,8,0,0,1,0-11.32l40-40a8,8,0,0,1,11.32,0l40,40a8,8,0,0,1,0,11.32l-40,40a8,8,0,0,1-11.32,0Zm51.32,76.68a8,8,0,0,0-11.32,0l-40,40a8,8,0,0,0,0,11.32l40,40a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0,0-11.32Zm104-24-40-40a8,8,0,0,0-11.32,0l-40,40a8,8,0,0,0,0,11.32l40,40a8,8,0,0,0,11.32,0l40-40A8,8,0,0,0,237.66,122.34Zm-128,0-40-40a8,8,0,0,0-11.32,0l-40,40a8,8,0,0,0,0,11.32l40,40a8,8,0,0,0,11.32,0l40-40A8,8,0,0,0,109.66,122.34Z","b":"M119.51,108.49a12,12,0,0,0,17,0l38-38a12,12,0,0,0,0-17l-38-38a12,12,0,0,0-17,0l-38,38a12,12,0,0,0,0,17ZM128,41l21,21L128,83,107,62Zm8.49,106.54a12,12,0,0,0-17,0l-38,38a12,12,0,0,0,0,17l38,38a12,12,0,0,0,17,0l38-38a12,12,0,0,0,0-17ZM128,215l-21-21,21-21,21,21Zm-19.51-95.52-38-38a12,12,0,0,0-17,0l-38,38a12,12,0,0,0,0,17l38,38a12,12,0,0,0,17,0l38-38A12,12,0,0,0,108.49,119.51ZM62,149,41,128l21-21,21,21Zm178.49-29.52-38-38a12,12,0,0,0-17,0l-38,38a12,12,0,0,0,0,17l38,38a12,12,0,0,0,17,0l38-38A12,12,0,0,0,240.49,119.51ZM194,149l-21-21,21-21,21,21Z"},"scissors":{"c":"Lifestyle","f":"M236.52,187.09l-143-97.87a36,36,0,1,0-14.38,17.27l21.39,21.69L79.15,149.54l0,0a35.91,35.91,0,1,0,14.38,17.27l26.91-18.41L170,198.64a32.26,32.26,0,0,0,22.7,9.37,31.52,31.52,0,0,0,4.11-.27l.28,0,36.27-6.11a8,8,0,0,0,3.19-14.5Zm-162.38-97A20,20,0,1,1,80,76,20,20,0,0,1,74.14,90.13Zm0,104A20,20,0,1,1,80,180,20,20,0,0,1,74.14,194.15Zm61-101.5L169.94,57.4a32.19,32.19,0,0,1,26.84-9.14l.28,0,36,6.07a8.21,8.21,0,0,1,6.09,4.42,8,8,0,0,1-2.67,10.12l-69.93,47.85a4,4,0,0,1-4.51,0l-26.31-18A4,4,0,0,1,135.18,92.65Z","b":"M238.78,183.79,98.28,87.65A40.18,40.18,0,0,0,100,76a40,40,0,1,0-15.29,31.45l30,20.56-30,20.56a40,40,0,1,0,3.57,59.74h0A39.73,39.73,0,0,0,100,180a40.18,40.18,0,0,0-1.72-11.66L136,142.54l89.22,61.06a12,12,0,0,0,13.56-19.81ZM71.31,191.33h0A16,16,0,1,1,76,180,16,16,0,0,1,71.31,191.33ZM48.69,87.3a16,16,0,1,1,22.62,0h0A16,16,0,0,1,48.69,87.3Zm112.82,23.24a12,12,0,0,1,3.13-16.68L225.22,52.4a12,12,0,0,1,13.56,19.81l-60.59,41.46a12,12,0,0,1-16.68-3.13Z"},"basketball":{"c":"Lifestyle","f":"M63.6,46.39a103.48,103.48,0,0,1,52-21.65,4,4,0,0,1,4.45,4V120H95.7A103.77,103.77,0,0,0,63.38,52.44,4,4,0,0,1,63.6,46.39ZM46,64.07a103.51,103.51,0,0,0-21.29,51.46,4,4,0,0,0,4,4.47H79.63A87.86,87.86,0,0,0,51.89,63.59,4,4,0,0,0,46,64.07ZM192.4,46.39a103.48,103.48,0,0,0-52-21.65,4,4,0,0,0-4.45,4V120h24.3a103.77,103.77,0,0,1,32.32-67.56A4,4,0,0,0,192.4,46.39Zm38.86,69.14A103.51,103.51,0,0,0,210,64.07a4,4,0,0,0-5.86-.48A87.86,87.86,0,0,0,176.37,120h50.91A4,4,0,0,0,231.26,115.53ZM24.74,140.47A103.51,103.51,0,0,0,46,191.93a4,4,0,0,0,5.86.48A87.86,87.86,0,0,0,79.63,136H28.72A4,4,0,0,0,24.74,140.47ZM210,191.93a103.51,103.51,0,0,0,21.29-51.46,4,4,0,0,0-4-4.47H176.37a87.86,87.86,0,0,0,27.74,56.41A4,4,0,0,0,210,191.93ZM63.6,209.61a103.48,103.48,0,0,0,52,21.65,4,4,0,0,0,4.45-4V136H95.7a103.77,103.77,0,0,1-32.32,67.56A4,4,0,0,0,63.6,209.61ZM160.3,136H136v91.28a4,4,0,0,0,4.45,4,103.48,103.48,0,0,0,52-21.65,4,4,0,0,0,.22-6.05A103.77,103.77,0,0,1,160.3,136Z","b":"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20ZM60,177.28A83.59,83.59,0,0,1,44.87,140H75.14A83.1,83.1,0,0,1,60,177.28ZM44.87,116A83.59,83.59,0,0,1,60,78.72,83.1,83.1,0,0,1,75.14,116ZM116,211.13a83.63,83.63,0,0,1-39-16.46A106.94,106.94,0,0,0,99.34,140H116ZM116,116H99.34A106.94,106.94,0,0,0,77,61.33a83.63,83.63,0,0,1,39-16.46Zm80-37.28A83.59,83.59,0,0,1,211.13,116H180.86A83.1,83.1,0,0,1,196,78.72ZM140,211.13V140h16.66A106.94,106.94,0,0,0,179,194.67,83.63,83.63,0,0,1,140,211.13ZM156.66,116H140V44.87a83.63,83.63,0,0,1,39,16.46A106.94,106.94,0,0,0,156.66,116ZM196,177.28A83.1,83.1,0,0,1,180.86,140h30.27A83.59,83.59,0,0,1,196,177.28Z"}};

/* Chrome Icon Set engine: icon -> mask -> signed distance -> height field -> WebGL ray-marched slab -> 2D composite. Original code. */
const CIS=(function(){
const TAU=Math.PI*2, D2R=Math.PI/180;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hex3=h=>{h=(h||'#000').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};

/* ---------- built-in shapes (original, 256 grid) ---------- */
function burstPath(n,r0,r1){let d='';for(let i=0;i<n*2;i++){const r=i%2?r0:r1,a=i*Math.PI/n-Math.PI/2;d+=(i?'L':'M')+(128+r*Math.cos(a)).toFixed(1)+' '+(128+r*Math.sin(a)).toFixed(1)}return d+'Z'}
const PRIMS={
 disc:{n:'Disc',d:'M128 24a104 104 0 1 0 .01 0z'},
 squircle:{n:'Squircle',d:'M96 24h64c56 0 72 16 72 72v64c0 56-16 72-72 72H96c-56 0-72-16-72-72V96c0-56 16-72 72-72z'},
 ring:{n:'Ring',d:'M128 24a104 104 0 1 0 .01 0zM128 76a52 52 0 1 1-.01 0z',rule:'evenodd'},
 pill:{n:'Pill',d:'M84 68h88a60 60 0 0 1 0 120H84a60 60 0 0 1 0-120z'},
 hexagon:{n:'Hexagon',d:'M128 20L220 74V182L128 236L36 182V74Z'},
 triangle:{n:'Triangle',d:'M128 28L232 208H24Z'},
 burst:{n:'Burst',d:burstPath(10,86,112)},
 badge:{n:'Badge',d:burstPath(16,100,116)},
 blob:{n:'Blob',d:'M128 22c52-4 104 30 106 84s-24 112-86 124S26 206 24 148 66 26 128 22z'},
 cross:{n:'Plus',d:'M92 28h72v64h64v72h-64v64H92v-64H28V92h64z'},
 drop:{n:'Drop',d:'M128 22C172 78 212 118 212 164a84 84 0 0 1-168 0C44 118 84 78 128 22z'},
 chevron:{n:'Chevron',d:'M52 28l112 100L52 228l-20-24 86-76L32 52z'}
};

/* ---------- environments (luminance structure drives the metal ramp) ---------- */
const ENVS=[
 {id:'horizon',name:'Horizon',sky:'#86a9d6',hor:'#f6faff',gnd:'#262a31',soft:.03,css:'linear-gradient(#cfe0f5 0 46%,#fff 46% 50%,#15171b 50%,#3a3330)',boxes:[[0,60,60,30,'#ffffff',1.2]]},
 {id:'studio',name:'Studio',sky:'#6a7480',hor:'#3d434b',gnd:'#1d2025',soft:.3,css:'linear-gradient(90deg,#111 0 12%,#e8edf3 12% 22%,#222 22% 70%,#e8edf3 70% 78%,#111 78%)',
  boxes:[[0,55,80,34,'#ffffff',1.7],[-72,6,16,90,'#ffffff',1.4],[68,0,14,90,'#ffffff',1.1],[20,-28,60,12,'#ffffff',.7]]},
 {id:'sunset',name:'Sunset',sky:'#ff8a4a',hor:'#ffe0a8',gnd:'#2a1a20',soft:.05,mix:.5,css:'linear-gradient(#5b2a73,#ff8a4a 45%,#ffe0a8 50%,#1a0e14 50%)',boxes:[[38,10,24,22,'#fff1c8',2.2]]},
 {id:'galvure',name:'GALVURE',sky:'#6a1510',hor:'#F47F74',gnd:'#1a1013',soft:.06,mix:.45,css:'linear-gradient(#5a0d09,#A10700 40%,#F47F74 49%,#0B0D10 50%)',
  boxes:[[0,58,70,28,'#ffffff',1.5],[64,6,14,80,'#D4FD4F',1.2],[-70,4,14,80,'#ffffff',1.0]]},
 {id:'neon',name:'Neon',sky:'#1a1a3e',hor:'#2a2a60',gnd:'#07070f',soft:.12,mix:.85,css:'linear-gradient(90deg,#000 0 15%,#19e6ff 15% 25%,#05050f 25% 70%,#ff2fb4 70% 80%,#000 80%)',
  boxes:[[-60,4,12,90,'#19e6ff',1.8],[62,4,12,90,'#ff2fb4',1.8],[0,62,50,10,'#ffffff',1.2]]},
 {id:'overcast',name:'Soft',sky:'#aab5c0',hor:'#e2e7eb',gnd:'#3d4247',soft:.7,css:'linear-gradient(#aab5c0,#e2e7eb 48%,#3d4247 52%)',boxes:[[0,50,90,50,'#ffffff',.5]]},
 {id:'stripes',name:'Stripes',sky:'#050607',hor:'#050607',gnd:'#050607',soft:.04,css:'repeating-linear-gradient(90deg,#050607 0 8px,#f4f6f8 8px 14px)',
  boxes:[[-60,10,10,110,'#ffffff',1.6],[-22,10,10,110,'#ffffff',1.6],[22,10,10,110,'#ffffff',1.6],[60,10,10,110,'#ffffff',1.6]]}
];

/* ---------- materials: a colour ramp (dark to light) + reflectivity + options ---------- */
const MATS=[
 {id:'chrome',name:'Chrome',ramp:['#0a0e15','#27313d','#8697aa','#e3ebf5','#ffffff'],refl:1,rough:.04},
 {id:'steel',name:'Steel',ramp:['#0a0c0f','#2c333b','#8b95a1','#e6ebf0'],refl:1,rough:.16},
 {id:'satin',name:'Satin silver',ramp:['#15181c','#4a525b','#aab3bc','#f0f3f6'],refl:.9,rough:.4},
 {id:'black',name:'Black chrome',ramp:['#020304','#0a0d12','#232c36','#6d7c8c','#f2f6fa'],refl:1,rough:.05},
 {id:'gold',name:'Gold',ramp:['#1c1003','#6b4608','#c8921c','#ffdf8a','#fffbe8'],refl:1,rough:.08},
 {id:'rose',name:'Rose gold',ramp:['#1f0d0a','#6f3a30','#d58b7c','#ffd3c5','#fff7f2'],refl:1,rough:.1},
 {id:'copper',name:'Copper',ramp:['#1a0a05','#5c2612','#b4603f','#f6b090','#fff2ea'],refl:1,rough:.12},
 {id:'galvure',name:'GALVURE red',ramp:['#120000','#4a0300','#A10700','#F47F74','#ffffff'],refl:1,rough:.07},
 {id:'oxblood',name:'Oxblood gloss',ramp:['#090000','#2a0200','#6e0a05','#d4574e','#ffe4e0'],refl:.55,rough:.06},
 {id:'ice',name:'Ice blue',ramp:['#020818','#0c2a6e','#3d86e0','#bfe3ff','#ffffff'],refl:1,rough:.05},
 {id:'lime',name:'Lime plastic',ramp:['#1c2a00','#6c9a06','#D4FD4F','#f1ffb0','#ffffff'],refl:.45,rough:.08},
 {id:'pearl',name:'Pearl',ramp:['#b9b4c0','#e8e4ee','#faf8fc','#ffffff'],refl:.5,rough:.12,irid:.35},
 {id:'balloon',name:'Balloon red',ramp:['#3a0300','#c01208','#ff5a4a','#ffd2cc','#ffffff'],refl:.4,rough:.05},
 {id:'ink',name:'Ink gloss',ramp:['#000000','#0B0D10','#2a3038','#8c97a4','#ffffff'],refl:.5,rough:.06},
 {id:'clay',name:'Matte clay',ramp:['#1a1a1c','#6d6f73','#c4c8cb','#f2f3f4'],refl:.04,rough:.9,spec:.2},
 {id:'holo',name:'Holographic',ramp:['#12141c','#6a6f86','#d8dcea','#ffffff'],refl:.9,rough:.08,irid:1},
 {id:'custom',name:'Custom',ramp:null,refl:.9,rough:.08}
];
const matOf=id=>MATS.find(m=>m.id===id)||MATS[0], envOf=id=>ENVS.find(e=>e.id===id)||ENVS[0];

/* ---------- distance transform (Felzenszwalb) ---------- */
function edt1(f,n,off,stride,v,z,d){let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;
  for(let q=1;q<n;q++){let s;const fq=f[off+q*stride]+q*q;
    for(;;){const p=v[k];s=(fq-(f[off+p*stride]+p*p))/(2*q-2*p);if(s<=z[k]&&k>0)k--;else break}
    if(s<=z[k]){v[0]=q;z[0]=-1e20;z[1]=1e20;k=0;continue}k++;v[k]=q;z[k]=s;z[k+1]=1e20}
  k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;const p=v[k];d[q]=(q-p)*(q-p)+f[off+p*stride]}
  for(let q=0;q<n;q++)f[off+q*stride]=d[q]}
function edt(f,n){const v=new Int32Array(n),z=new Float32Array(n+1),d=new Float32Array(n);
  for(let x=0;x<n;x++)edt1(f,n,x,n,v,z,d);for(let y=0;y<n;y++)edt1(f,n,y*n,1,v,z,d)}
function boxBlur(a,n,r,passes){const t=new Float32Array(n*n);r=Math.max(0,Math.round(r));if(!r)return a;const w=2*r+1;
  for(let p=0;p<passes;p++){
    for(let y=0;y<n;y++){let s=0;const o=y*n;for(let x=-r;x<=r;x++)s+=a[o+clamp(x,0,n-1)];for(let x=0;x<n;x++){t[o+x]=s/w;s+=a[o+Math.min(n-1,x+r+1)]-a[o+Math.max(0,x-r)]}}
    for(let x=0;x<n;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[clamp(y,0,n-1)*n+x];for(let y=0;y<n;y++){a[y*n+x]=s/w;s+=t[Math.min(n-1,y+r+1)*n+x]-t[Math.max(0,y-r)*n+x]}}}
  return a}

/* ---------- own icons (user files), kept as small PNG masks in the state ---------- */
const OWN=new Map(); // id -> {img, ver}
function ownImg(o){let e=OWN.get(o.id);if(!e){e={img:new Image(),ok:false};e.img.onload=()=>{e.ok=true;CIS_ownload&&CIS_ownload()};e.img.src=o.url;OWN.set(o.id,e)}return e.ok?e.img:null}
function maskFromMedia(m){ // alpha if the picture has transparency, else dark-on-light or light-on-dark by luminance
  const src=m.at(0),sw=src.videoWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.naturalHeight||src.height,k=256/Math.max(sw,sh);
  const c=document.createElement('canvas');c.width=Math.max(8,Math.round(sw*k));c.height=Math.max(8,Math.round(sh*k));const x=c.getContext('2d');x.drawImage(src,0,0,c.width,c.height);
  const id=x.getImageData(0,0,c.width,c.height),d=id.data;let tr=0,n=0,lum=0,edge=0,en=0;
  for(let i=0;i<d.length;i+=4){n++;if(d[i+3]<200)tr++}
  const out=document.createElement('canvas');out.width=c.width;out.height=c.height;const ox=out.getContext('2d'),od=ox.createImageData(c.width,c.height);
  if(tr>n*.01){for(let i=0;i<d.length;i+=4){od.data[i]=od.data[i+1]=od.data[i+2]=255;od.data[i+3]=d[i+3]}}
  else{const W=c.width,H=c.height;for(const [px,py] of [[0,0],[W-1,0],[0,H-1],[W-1,H-1]]){const i=(py*W+px)*4;edge+=d[i]*.299+d[i+1]*.587+d[i+2]*.114;en++}edge/=en;const lightBg=edge>128;
    for(let i=0;i<d.length;i+=4){const l=d[i]*.299+d[i+1]*.587+d[i+2]*.114,v=lightBg?(edge-l)/Math.max(40,edge):(l-edge)/Math.max(40,255-edge);od.data[i]=od.data[i+1]=od.data[i+2]=255;od.data[i+3]=Math.round(clamp(v*1.6,0,1)*255)}}
  ox.putImageData(od,0,0);return out}

/* ---------- icon -> N x N coverage mask ---------- */
let fontReady=false;
function drawDef(x,def,weight,N){ // draws white shape fitted in a 256-ish box, returns false if not ready
  x.fillStyle='#fff';
  if(def.kind==='path'){const p=new Path2D(def.d);x.save();x.scale(N/256,N/256);x.fill(p,def.rule||'nonzero');x.restore();return true}
  if(def.kind==='text'){x.textAlign='center';x.textBaseline='alphabetic';x.font='700 '+N*.6+'px Archivo,Arial,sans-serif';const tx=def.text||'A',m=x.measureText(tx),w=m.width||1,k=Math.min(1,N*.8/w);
    x.font='700 '+N*.6*k+'px Archivo,Arial,sans-serif';const mm=x.measureText(tx),asc=mm.actualBoundingBoxAscent||N*.4,des=mm.actualBoundingBoxDescent||0;x.fillText(tx,N/2,N/2+(asc-des)/2);return true}
  if(def.kind==='own'){const im=ownImg(def.o);if(!im)return false;const k=N/Math.max(im.width,im.height);x.drawImage(im,(N-im.width*k)/2,(N-im.height*k)/2,im.width*k,im.height*k);return true}
  return false}
function rasterMask(def,N){
  const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');if(!drawDef(x,def,0,N))return null;
  const d=x.getImageData(0,0,N,N).data;let x0=N,y0=N,x1=-1,y1=-1;
  for(let y=0;y<N;y++)for(let xx=0;xx<N;xx++)if(d[(y*N+xx)*4+3]>20){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return null;
  const w=x1-x0+1,h=y1-y0+1,k=N*.84/Math.max(w,h),c2=document.createElement('canvas');c2.width=c2.height=N;const x2=c2.getContext('2d');x2.imageSmoothingQuality='high';
  x2.drawImage(c,x0,y0,w,h,(N-w*k)/2,(N-h*k)/2,w*k,h*k);
  const d2=x2.getImageData(0,0,N,N).data,m=new Float32Array(N*N);for(let i=0;i<N*N;i++)m[i]=d2[i*4+3]/255;return m}

/* ---------- height field ---------- */
const PROF={round:u=>Math.sqrt(Math.max(0,1-(1-u)*(1-u))),chamfer:u=>u,soft:u=>u*u*(3-2*u),pillow:u=>1-Math.pow(1-u,3)};
const pack=g=>{const a=Math.abs(g);return Math.sign(g)*a/(a+8)};
function buildField(def,S,N){
  let m=rasterMask(def,N);if(!m)return null;
  const rs=S.soften*N*.02;if(rs>.4){boxBlur(m,N,rs,3)}
  const NN=N*N,inA=new Float32Array(NN),outA=new Float32Array(NN),INF=1e12;
  for(let i=0;i<NN;i++){const ins=m[i]>=.5;inA[i]=ins?INF:0;outA[i]=ins?0:INF}
  edt(inA,N);edt(outA,N);
  const sd=new Float32Array(NN);let dmax=0;
  for(let i=0;i<NN;i++){const ins=m[i]>=.5;let v=ins?Math.sqrt(inA[i])-.5:-(Math.sqrt(outA[i])-.5);
    sd[i]=v}
  // sub-pixel edge: where the mask is soft, distance = (coverage - .5) / |gradient|, which is smooth instead of stair-stepped
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x,c=m[i];if(c<.04||c>.96)continue;
    const gx=(m[i+1]-m[i-1])*.5,gy=(m[i+N]-m[i-N])*.5,g=Math.hypot(gx,gy);if(g<.03)continue;sd[i]=clamp((c-.5)/g,-4,4)}
  for(let i=0;i<NN;i++)if(sd[i]>dmax)dmax=sd[i];
  boxBlur(sd,N,3,3);
  dmax=Math.max(dmax,2);
  // smooth distance field -> profile height; normals come from the profile derivative times the distance gradient (no stair-steps)
  const sdS=boxBlur(sd.slice(),N,.6+S.smooth*N*.02,2),Rb=Math.max(1.8,S.bevel*dmax),kind=S.prof;
  const P=PROF[kind]||PROF.round,DP={round:u=>(1-u)/Math.sqrt(Math.max(2*u-u*u,1e-4)),chamfer:u=>1,soft:u=>6*u*(1-u),pillow:u=>3*(1-u)*(1-u)}[kind]||(u=>(1-u)/Math.sqrt(Math.max(2*u-u*u,1e-4)));
  const h=new Float32Array(NN),px=new Float32Array(NN*4),S1=(x,y)=>sdS[clamp(y,0,N-1)*N+clamp(x,0,N-1)];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,o=i*4,d=sdS[i],u=clamp(d/Rb,0,1);
    h[i]=d>0?Math.max(.001,P(u)):0;
    const dp=d/Rb>=1?0:DP(Math.max(u,.012))/Rb,gx=(S1(x+1,y)-S1(x-1,y))*.5,gy=(S1(x,y+1)-S1(x,y-1))*.5;
    px[o]=h[i];px[o+1]=pack(dp*gx*N);px[o+2]=pack(dp*gy*N);px[o+3]=d/N}
  // highlight spots for sparkles: bevel points facing the key light, spread apart
  const G=(x,y)=>h[clamp(y,0,N-1)*N+clamp(x,0,N-1)];const cand=[];const pts=[];for(let y=4;y<N-4;y+=3)for(let x=4;x<N-4;x+=3){const i=y*N+x;if(h[i]>.12&&h[i]<.85&&sd[i]>1){
      const gx=(G(x+1,y)-G(x-1,y))*N*.5,gy=(G(x,y+1)-G(x,y-1))*N*.5,gl=Math.hypot(gx,gy);if(gl<.5)continue;
      // light from top-left: surface rises toward bottom-right (gx>0 gy>0 in image coords)
      const sc=(gx*-.6+gy*-.8)/gl*Math.min(1,gl/6)+ (1-Math.abs(h[i]-.5))*.2;pts.push([sc,x,y,h[i]])}}
  pts.sort((a,b)=>b[0]-a[0]);
  for(const p of pts){if(cand.length>=8)break;if(cand.every(c=>Math.hypot(c.x-(p[1]/N-.5),c.y-(.5-p[2]/N))>.16))cand.push({x:p[1]/N-.5,y:.5-p[2]/N,h:p[3]})}
  return{px,N,dmaxCell:dmax/N,spark:cand}}

/* ---------- WebGL ---------- */
const VS=`#version 300 es
in vec2 aP;uniform float uQ;out vec2 vP;void main(){vP=aP*uQ;gl_Position=vec4(aP,0.,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2D;
in vec2 vP;out vec4 oC;
uniform sampler2D uTex,uRamp;uniform mat3 uM,uR;uniform float uH,uRefl,uRough,uIrid,uExp,uSpec,uRimAmt,uEnvRot,uSoft,uEnvMix,uAmb;
uniform vec3 uSky,uHor,uGnd,uLight,uTint,uRim;uniform vec4 uBA[4],uBB[4];
float gUn(float p){p=clamp(p,-.9999,.9999);return 8.*p/(1.-abs(p));}
float gf(vec3 O,vec3 D,float t,out vec4 s){vec3 p=O+D*t;s=texture(uTex,vec2(p.x+.5,.5-p.y));return s.a>0.?abs(p.z)-uH*s.r:1.;}
float boxI(vec3 r,vec4 b,float soft){float el=asin(clamp(r.y,-1.,1.));float az=atan(r.x,r.z)-uEnvRot;float dz=atan(sin(az-b.x),cos(az-b.x));
  vec2 e=vec2(abs(dz),abs(el-b.y))-.5*b.zw;float sdf=length(max(e,0.))+min(max(e.x,e.y),0.);return 1.-smoothstep(-soft,soft,sdf);}
vec3 env(vec3 r,float rough){float s=.02+uSoft+rough*.7;vec3 g=mix(uHor,uGnd,smoothstep(0.,.6+rough,-r.y)),k=mix(uHor,uSky,smoothstep(0.,.6+rough,r.y));
  vec3 c=mix(g,k,smoothstep(-s,s,r.y));float bs=.03+rough*.55;
  for(int i=0;i<4;i++){if(uBB[i].a>0.){c+=uBB[i].rgb*uBB[i].a*boxI(r,uBA[i],bs)*(1.-rough*.55);}}
  return mix(c,vec3(dot(c,vec3(.333))),rough*rough*.5);}
vec3 rampAt(float l){return texture(uRamp,vec2(clamp(l,0.,1.)*.996+.002,.5)).rgb;}
void main(){
  vec3 O=uM*vec3(vP,3.),D=uM*vec3(0.,0.,-1.);
  vec3 iv=1./(D+vec3(1e-6)*sign(D+vec3(1e-9)));vec3 b0=vec3(-.5,-.5,-uH*1.003),b1=vec3(.5,.5,uH*1.003);
  vec3 ta=(b0-O)*iv,tb=(b1-O)*iv,tn=min(ta,tb),tx=max(ta,tb);float t0=max(max(tn.x,tn.y),tn.z),t1=min(min(tx.x,tx.y),tx.z);
  if(t1<=t0){oC=vec4(0.);return;}
  const int NS=64;float dt=(t1-t0)/float(NS),tp=t0,tc=t0;vec4 s;bool hit=false;
  for(int i=1;i<=NS;i++){tc=t0+dt*float(i);if(gf(O,D,tc,s)<=0.){hit=true;break;}tp=tc;}
  if(!hit){oC=vec4(0.);return;}
  float lo=tp,hi=tc;for(int i=0;i<10;i++){float m=.5*(lo+hi);if(gf(O,D,m,s)<=0.)hi=m;else lo=m;}
  vec3 p=O+D*hi;s=texture(uTex,vec2(p.x+.5,.5-p.y));
  float gx=gUn(s.g),gy=gUn(s.b);vec3 n=normalize(vec3(-uH*gx,uH*gy,p.z>=0.?1.:-1.));
  vec3 nc=normalize(uR*n);float ndv=clamp(nc.z,.03,1.);
  vec3 r=reflect(vec3(0.,0.,-1.),nc);
  vec3 ec=env(r,uRough)*uExp;float L=dot(ec,vec3(.299,.587,.114));
  vec3 refl=rampAt(L)+vec3(max(L-1.,0.))*.35;
  refl=mix(refl,refl*(.35+ec*.9),uEnvMix);
  float ndl=dot(nc,uLight)*.5+.5;vec3 dif=rampAt(.08+.82*pow(ndl,1.3)*uExp+uAmb);
  float fr=pow(1.-ndv,4.);float ra=clamp(uRefl+(1.-uRefl)*fr*.9,0.,1.);
  vec3 col=mix(dif,refl,ra);
  vec3 hv=normalize(uLight+vec3(0.,0.,1.));float sp=pow(max(dot(nc,hv),0.),12.+(1.-uRough)*520.)*(1.-uRough*.6)*uSpec;col+=vec3(sp);
  if(uIrid>0.){vec3 ir=.55+.5*cos(6.2832*(ndv*1.15+r.y*.35+vec3(0.,.33,.67)));col=mix(col,col*ir*1.25+ir*.08,uIrid);}
  col+=uRim*pow(1.-ndv,3.)*uRimAmt;col*=uTint;
  oC=vec4(clamp(col,0.,1.),1.);}`;
let gl=null,glc=null,prog=null,U={},quad=null,glFail=null;
const TEX=new Map(),RAMPS=new Map();
function initGL(){if(gl||glFail)return gl;
  try{glc=document.createElement('canvas');glc.width=glc.height=16;gl=glc.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)throw new Error('WebGL 2 is not available in this browser.');
    const mk=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
    prog=gl.createProgram();gl.attachShader(prog,mk(gl.VERTEX_SHADER,VS));gl.attachShader(prog,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);for(const n of ['uTex','uRamp','uM','uR','uH','uRefl','uRough','uIrid','uExp','uSpec','uRimAmt','uEnvRot','uSoft','uEnvMix','uAmb','uSky','uHor','uGnd','uLight','uTint','uRim','uBA','uBB','uQ'])U[n]=gl.getUniformLocation(prog,n);
    quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(prog,'aP');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  catch(e){glFail=e.message||String(e);gl=null}return gl}
function fieldTex(field){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,field.N,field.N,0,gl.RGBA,gl.FLOAT,field.px);
  for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);return t}
function rampTex(stops){const key=stops.join(','),e=RAMPS.get(key);if(e)return e;
  const d=new Uint8Array(256*4),cs=stops.map(hex3);for(let i=0;i<256;i++){const u=i/255*(cs.length-1),a=Math.min(cs.length-2,Math.floor(u)),f=u-a,A=cs[a],B=cs[Math.min(cs.length-1,a+1)];
    for(let k=0;k<3;k++)d[i*4+k]=Math.round((A[k]+(B[k]-A[k])*f)*255);d[i*4+3]=255}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,d);
  for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
  if(RAMPS.size>40){const k0=RAMPS.keys().next().value;gl.deleteTexture(RAMPS.get(k0));RAMPS.delete(k0)}RAMPS.set(key,t);return t}

/* ---------- icon definitions ---------- */
function defOf(id,S){
  if(PRIMS[id.replace(/^prim:/,'')]&&id.startsWith('prim:')){const p=PRIMS[id.slice(5)];return{kind:'path',d:p.d,rule:p.rule,key:id}}
  if(id.startsWith('txt:'))return{kind:'text',text:id.slice(4),key:id+(fontReady?'+':'')};
  if(id.startsWith('own:')){const o=(S.own||[]).find(q=>q.id===id);return o?{kind:'own',o,key:id+(OWN.get(id)&&OWN.get(id).ok?'+':'')}:null}
  const ic=ICONS[id];if(!ic)return null;return{kind:'path',d:ic[S.weight==='b'?'b':'f'],key:id+':'+S.weight}}
function getField(def,S,N){
  const key=[def.key,N,S.soften,S.bevel,S.prof,S.smooth].join('|'),e=TEX.get(key);if(e){TEX.delete(key);TEX.set(key,e);return e}
  const f=buildField(def,S,N);if(!f)return null;const ent={field:f,tex:fieldTex(f)};f.px=null;TEX.set(key,ent);
  if(TEX.size>40){const k0=TEX.keys().next().value;gl.deleteTexture(TEX.get(k0).tex);TEX.delete(k0)}return ent}
/* a field's px array is dropped after upload to save memory; rebuild is deterministic */

/* ---------- matrices ---------- */
const mul=(a,b)=>{const o=new Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j];return o};
const Rx=a=>[1,0,0,0,Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a)],Ry=a=>[Math.cos(a),0,Math.sin(a),0,1,0,-Math.sin(a),0,Math.cos(a)],Rz=a=>[Math.cos(a),-Math.sin(a),0,Math.sin(a),Math.cos(a),0,0,0,1];
const tr=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]; // transpose (row-major in -> column-major out for GL = same data as the matrix itself)
const apply=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];

/* draw one icon sprite: returns the GL canvas (size sz x sz) or null */
function sprite(ent,S,P,sz){ // P: {R (row-major model->camera), mat, env, hWorld, ramp}
  if(glc.width<sz||glc.height<sz){glc.width=glc.height=sz}
  gl.viewport(0,glc.height-sz,sz,sz);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ent.tex);gl.uniform1i(U.uTex,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,P.ramp);gl.uniform1i(U.uRamp,1);
  // GL wants column-major: pass the transpose of the row-major matrix
  gl.uniformMatrix3fv(U.uR,false,new Float32Array(tr(P.R)));gl.uniformMatrix3fv(U.uM,false,new Float32Array(P.R)); // uM = R^T in row-major terms
  gl.uniform1f(U.uQ,P.q);gl.uniform1f(U.uH,P.h);gl.uniform1f(U.uRefl,P.refl);gl.uniform1f(U.uRough,P.rough);gl.uniform1f(U.uIrid,P.irid);gl.uniform1f(U.uExp,P.exp);gl.uniform1f(U.uSpec,P.spec);
  gl.uniform1f(U.uRimAmt,P.rimAmt);gl.uniform1f(U.uEnvRot,P.envRot);gl.uniform1f(U.uSoft,P.env.soft);gl.uniform1f(U.uEnvMix,P.envMix);gl.uniform1f(U.uAmb,P.amb);
  gl.uniform3fv(U.uSky,hex3(P.env.sky));gl.uniform3fv(U.uHor,hex3(P.env.hor));gl.uniform3fv(U.uGnd,hex3(P.env.gnd));gl.uniform3fv(U.uLight,P.light);gl.uniform3fv(U.uTint,P.tint);gl.uniform3fv(U.uRim,P.rim);
  const ba=new Float32Array(16),bb=new Float32Array(16);P.env.boxes.slice(0,4).forEach((b,i)=>{ba.set([b[0]*D2R,b[1]*D2R,b[2]*D2R,b[3]*D2R],i*4);const c=hex3(b[4]);bb.set([c[0],c[1],c[2],b[5]*P.boxGain],i*4)});
  gl.uniform4fv(U.uBA,ba);gl.uniform4fv(U.uBB,bb);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return glc}

let CIS_ownload=null;
return{PRIMS,ENVS,MATS,ICONS,matOf,envOf,defOf,getField,initGL,rampTex,sprite,maskFromMedia,Rx,Ry,Rz,mul,apply,tr,hex3,TAU,D2R,clamp,
  get gl(){return gl},get glFail(){return glFail},setFontReady(v){fontReady=v},clearCache(){if(gl){TEX.forEach(e=>gl.deleteTexture(e.tex))}TEX.clear()},
  set onOwnLoad(f){CIS_ownload=f},get onOwnLoad(){return CIS_ownload}};
})();

/* ---- Chrome Icon Set: TOOL block (engine in engine.js, icon data in icons-data.js) ---- */
const {PRIMS,ENVS,MATS,TAU,D2R,clamp}=CIS;
const FORMS=[
 {id:'puffy',name:'Puffy',v:{depth:.9,bevel:1,smooth:.5,soften:.5,prof:'round',ext:0}},
 {id:'balloon',name:'Balloon',v:{depth:1.25,bevel:1,smooth:1,soften:1,prof:'pillow',ext:0}},
 {id:'soft',name:'Soft block',v:{depth:.7,bevel:.4,smooth:.3,soften:.4,prof:'round',ext:1}},
 {id:'hard',name:'Hard extrude',v:{depth:.8,bevel:.1,smooth:0,soften:0,prof:'chamfer',ext:1}},
 {id:'plate',name:'Plate',v:{depth:.35,bevel:.5,smooth:.2,soften:.3,prof:'soft',ext:1}},
 {id:'slab',name:'Thick slab',v:{depth:1.5,bevel:.25,smooth:.2,soften:.3,prof:'round',ext:1}}];
const FORMKEYS=['depth','bevel','smooth','soften','prof','ext'];
const LAYOUTS=[['row','Row'],['col','Column'],['grid','Grid'],['circle','Circle'],['hero','Hero'],['cascade','Cascade'],['wave','Wave'],['scatter','Scatter']];
const STARTERS=[['Brand starter','star shield-check crown-simple lightning heart'],['Business','briefcase chart-line-up coins handshake target'],['Tech','cube cpu code cloud atom'],['Shop','shopping-bag tag gift credit-card truck'],
 ['Creative','camera music-notes palette play-circle image'],['Interface','check-circle bell lock gear magnifying-glass'],['Shapes','prim:disc prim:squircle prim:ring prim:hexagon prim:burst']].map(([n,s])=>[n,s.split(' ')]);
const rngF=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

function layout(n,S){const g=1+S.gap,o=[];const rr=rngF(7);
  const sc=rngF(11);
  for(let i=0;i<n;i++){let x=0,y=0,s=1;
    switch(S.layout){
      case 'col':y=(i-(n-1)/2)*g;break;
      case 'grid':{const cols=Math.max(1,Math.min(n,S.cols||Math.ceil(Math.sqrt(n)))),r=Math.floor(i/cols),inRow=Math.min(cols,n-r*cols),rows=Math.ceil(n/cols);x=((i%cols)-(inRow-1)/2)*g;y=(r-(rows-1)/2)*g;break}
      case 'circle':{const R=n>1?g/(2*Math.sin(Math.PI/n)):0,a=-Math.PI/2+i*TAU/n;x=R*Math.cos(a);y=R*Math.sin(a);break}
      case 'hero':{if(i===0){s=1.7}else{const m=n-1,R=1.45*g,a=-Math.PI/2+(i-1)*TAU/m+Math.PI/m;x=R*Math.cos(a)*1.15;y=R*Math.sin(a);s=.78}break}
      case 'cascade':x=(i-(n-1)/2)*g*.62;y=(i-(n-1)/2)*g*.42;break;
      case 'wave':x=(i-(n-1)/2)*g;y=Math.sin(i*1.15)*.38*g;break;
      case 'scatter':{const r=Math.sqrt(i+.35)*.78*g,a=i*2.39996+.6;x=r*Math.cos(a)*1.2;y=r*Math.sin(a);s=.8+sc()*.45;break}
      default:x=(i-(n-1)/2)*g}
    s*=1+(rr()-.5)*S.jitter;o.push({x,y,s})}
  return o}

function drawStar(x,cx,cy,r,style,col,alpha){x.save();x.translate(cx,cy);x.globalAlpha=alpha;
  const g=x.createRadialGradient(0,0,0,0,0,r*1.3);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.35,col+'55');g.addColorStop(1,'rgba(255,255,255,0)');
  if(style!=='dot'){x.fillStyle=g;x.beginPath();x.arc(0,0,r*1.3,0,TAU);x.fill()}
  const arm=(R,rot,k)=>{x.save();x.rotate(rot);x.beginPath();x.moveTo(0,-R);x.quadraticCurveTo(R*k,-R*k,R,0);x.quadraticCurveTo(R*k,R*k,0,R);x.quadraticCurveTo(-R*k,R*k,-R,0);x.quadraticCurveTo(-R*k,-R*k,0,-R);x.fill();x.restore()};
  x.fillStyle=col;
  if(style==='dot'){x.fillStyle=g;x.beginPath();x.arc(0,0,r*.9,0,TAU);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(0,0,r*.16,0,TAU);x.fill()}
  else{arm(r,0,.1);if(style==='star8')arm(r*.62,Math.PI/4,.12);x.fillStyle='#fff';x.beginPath();x.arc(0,0,r*.12,0,TAU);x.fill()}
  x.restore()}

const SCR=document.createElement('canvas');
function renderSet(c,W,Hh,S,t){
  const x=c.getContext('2d');const gl=CIS.initGL();
  if(!gl){x.fillStyle='#F47F74';x.font='600 '+Math.round(Math.min(W,Hh)*.03)+'px Archivo,sans-serif';x.textAlign='center';x.fillText('WebGL 2 is needed for this tool.',W/2,Hh/2);return}
  const items=[];for(const id of S.set){const d=CIS.defOf(id,S);if(d)items.push({id,def:d})}
  if(!items.length){x.fillStyle='rgba(255,255,255,.55)';x.font='600 '+Math.round(Math.min(W,Hh)*.03)+'px Archivo,sans-serif';x.textAlign='center';x.fillText('Pick icons in the Icons tab',W/2,Hh/2);return}
  const n=items.length,N=Math.max(W,Hh)>1400?512:384,ph=t/LOOP,lay=layout(n,S);
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;lay.forEach(l=>{x0=Math.min(x0,l.x-l.s/2);x1=Math.max(x1,l.x+l.s/2);y0=Math.min(y0,l.y-l.s/2);y1=Math.max(y1,l.y+l.s/2)});
  const bw=x1-x0,bh=y1-y0,k=Math.min(W*.86/bw,Hh*.86/bh)*S.size,mx=(x0+x1)/2,my=(y0+y1)/2;
  const ss=Math.max(W,Hh)<=1500?2:1,mat=CIS.matOf(S.mat),env=CIS.envOf(S.env);
  const ramp=CIS.rampTex(mat.id==='custom'?S.grad:mat.ramp);
  const la=S.lightaz*D2R,le=S.lightel*D2R,light=[Math.sin(la)*Math.cos(le),Math.sin(le),Math.cos(la)*Math.cos(le)];
  const tint=CIS.hex3(S.tint),rim=CIS.hex3(S.rimc);
  x.save();x.translate(W/2+S.dx*Math.min(W,Hh),Hh/2+S.dy*Math.min(W,Hh));x.rotate(S.rot*D2R);
  const order=lay.map((l,i)=>i);if(S.layout==='hero'){order.push(order.shift())} // hero last
  const sparkLater=[];
  for(const i of order){const it=items[i],l=lay[i],ent=CIS.getField(it.def,S,N);if(!ent)continue;
    const rnd=rngF(101+i*17),v1=rnd()-.5,v2=rnd()-.5,v3=rnd()-.5,phi=i*S.stagger;
    const yaw=(S.yaw+v1*2*S.tiltVar+S.swayYaw*Math.sin(TAU*(S.swayCyc*ph+phi))+360*S.spinCyc*ph+phi*(S.spinCyc?90:0))*D2R,
      pitch=(S.pitch+v2*S.tiltVar+S.swayYaw*.35*Math.cos(TAU*(S.swayCyc*ph+phi)))*D2R,roll=(S.roll+v3*S.tiltVar)*D2R,R=CIS.mul(CIS.mul(CIS.Rx(pitch),CIS.Ry(yaw)),CIS.Rz(roll));
    const hW=S.depth*(ent.field.dmaxCell*1.05<.24?ent.field.dmaxCell*1.05:.24)*(1-S.ext)+S.depth*.16*S.ext*.9;
    const lift=-S.floatAmp*Math.sin(TAU*(S.floatCyc*ph+phi)),cx=(l.x-mx)*k,cy=(l.y-my)*k+lift*.14*k*l.s,size=k*l.s,half=size*.75;
    // plate and shadow (behind)
    if(S.plate!=='none'){const ps=size*S.plateSize,g=x.createLinearGradient(cx-ps/2,cy-ps/2,cx+ps/2,cy+ps/2);g.addColorStop(0,S.platec);g.addColorStop(1,S.platec2);x.fillStyle=g;x.globalAlpha=S.plateAlpha;x.beginPath();
      if(S.plate==='circle')x.arc(cx,cy,ps/2,0,TAU);else{const r=ps*.26;x.roundRect(cx-ps/2,cy-ps/2,ps,ps,r)}x.fill();x.globalAlpha=1}
    if(S.shadow>0){const sa=S.shadow*(1-clamp(lift*.3+.1,-.3,.6)),sy=cy+size*.56;x.save();x.translate(cx,sy);x.scale(1,.16);const g=x.createRadialGradient(0,0,0,0,0,size*.42);g.addColorStop(0,'rgba(0,0,0,'+(.55*sa)+')');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,size*.42,0,TAU);x.fill();x.restore()}
    const sz=Math.min(3072,Math.max(32,Math.round(size*1.5*ss)));
    CIS.sprite(ent,S,{R,q:.75,h:hW,refl:S.refl,rough:S.rough,irid:S.irid,exp:S.exposure,spec:S.spec,rimAmt:S.rimAmt,envRot:S.envrot*D2R,env,envMix:S.envMix,amb:0,light,tint,rim,ramp,boxGain:S.boxGain},sz);
    x.save();x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
    if(S.glow>0){x.shadowColor=S.glowc;x.shadowBlur=S.glow*size*.35;}
    x.drawImage(CIS.gl.canvas,0,0,sz,sz,cx-half,cy-half,half*2,half*2);x.restore();
    // sparkles on the highlights (drawn after, so they sit on top)
    const sp=ent.field.spark;
    for(let j=0;j<S.sparkN&&sp.length;j++){const cnd=sp[j%sp.length],cam=CIS.apply(R,[cnd.x,cnd.y,cnd.h*hW]);if(cam[2]<-.02)continue;
      const tw=S.twCyc>0?Math.pow(Math.max(0,Math.sin(TAU*(S.twCyc*ph+i*.29+j*.41))),2):1;if(tw<.02)continue;
      sparkLater.push([cx+cam[0]*size,cy-cam[1]*size,S.sparkSize*size*.3*(1-j*.1)*(.35+.65*tw),tw])}}
  const bb=Math.min(W,Hh);
  if(S.ambient>0){const rr=rngF(2024);for(let a=0;a<S.ambient;a++){const px=(rr()-.5)*bw*k*1.15,py=(rr()-.5)*bh*k*1.5,sr=.4+rr()*.8,tw=S.twCyc>0?Math.pow(Math.max(0,Math.sin(TAU*(S.twCyc*ph+rr()))),2):.8;
      if(tw>.02)sparkLater.push([px,py,S.sparkSize*k*.2*sr*(.3+.7*tw),tw])}}
  for(const [sx,sy,r,tw] of sparkLater)drawStar(x,sx,sy,r,S.sparkStyle,S.sparkc,Math.min(1,tw*1.1));
  x.restore()}

/* ---------- picker UI ---------- */
const CSS_ID='cis-css';
function ensureCss(){if(document.getElementById(CSS_ID))return;const s=document.createElement('style');s.id=CSS_ID;s.textContent=`
.cis-strip{display:flex;flex-wrap:wrap;gap:8px;min-height:64px;align-items:center}
.cis-chip{position:relative;width:60px;height:60px;border:2px solid transparent;background:var(--surf);color:var(--fg);padding:8px;cursor:pointer;display:grid;place-items:center;transition:transform 160ms var(--ease),border-color 160ms var(--ease)}
.cis-chip:active{transform:scale(.95)}.cis-chip[aria-pressed=true]{border-color:var(--fg)}
.cis-chip svg,.cis-chip img{width:100%;height:100%;display:block;object-fit:contain}
.cis-chip b{position:absolute;left:2px;top:0;font-size:10px;color:var(--muted);font-weight:600}
.cis-bar{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.cis-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px;max-height:300px;overflow:auto;padding-right:2px}
.cis-grid .cis-chip{width:auto;height:auto;aspect-ratio:1;padding:10px}
.cis-grid .cis-chip[data-in="1"]::after{content:"";position:absolute;right:3px;top:3px;width:8px;height:8px;background:var(--red);border-radius:50%}
.cis-row{display:flex;gap:6px;margin-top:10px}.cis-row input{flex:1}
.cis-sm{padding:7px 10px;font-size:12px}
`;document.head.appendChild(s)}
const svgOf=(id,S)=>{const d=CIS.defOf(id,S);if(!d)return'';
  if(d.kind==='path')return'<svg viewBox="0 0 256 256" aria-hidden="true"><path d="'+d.d+'" fill="currentColor"'+(d.rule?' fill-rule="'+d.rule+'"':'')+'/></svg>';
  if(d.kind==='text')return'<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="68" text-anchor="middle" font-family="Archivo,Arial" font-weight="700" font-size="'+(d.text.length>2?34:52)+'" fill="currentColor">'+d.text.replace(/[<&]/g,'')+'</text></svg>';
  return'<img alt="" src="'+d.o.url+'">'};
const labelOf=(id,S)=>id.startsWith('prim:')?PRIMS[id.slice(5)].n:id.startsWith('txt:')?'Text '+id.slice(4):id.startsWith('own:')?((S.own||[]).find(o=>o.id===id)||{}).name||'Your icon':id.replace(/-/g,' ');
const MAXSET=12;
function setUI(d,S,api){ensureCss();
  d.innerHTML='<div class="cis-strip" data-r="strip" role="list"></div><div class="cis-bar" data-r="bar"></div><p class="note" data-r="hint" style="margin:8px 0 0"></p>';
  const strip=d.querySelector('[data-r=strip]'),bar=d.querySelector('[data-r=bar]'),hint=d.querySelector('[data-r=hint]');
  const btn=(lab,fn,label)=>{const b=document.createElement('button');b.type='button';b.className='btn cis-sm';b.textContent=lab;b.setAttribute('aria-label',label||lab);b.onclick=fn;bar.appendChild(b);return b};
  const sel=()=>clamp(S.sel,0,S.set.length-1);
  const up=(i,j)=>{[S.set[i],S.set[j]]=[S.set[j],S.set[i]];S.sel=j;api.changed('set')};
  btn('◀',()=>{const i=sel();if(i>0)up(i,i-1)},'Move earlier');btn('▶',()=>{const i=sel();if(i<S.set.length-1)up(i,i+1)},'Move later');
  btn('Duplicate',()=>{if(S.set.length>=MAXSET)return api.say('A set holds up to '+MAXSET+' icons.',1);const i=sel();S.set.splice(i+1,0,S.set[i]);S.sel=i+1;api.changed('set')});
  btn('Remove',()=>{if(!S.set.length)return;const i=sel();S.set.splice(i,1);S.sel=Math.max(0,i-1);api.changed('set')});
  btn('Clear',()=>{S.set=[];S.sel=0;api.changed('set')});
  return{sync(){strip.innerHTML='';const s=sel();S.set.forEach((id,i)=>{const b=document.createElement('button');b.type='button';b.className='cis-chip';b.setAttribute('role','listitem');b.setAttribute('aria-label',labelOf(id,S)+', position '+(i+1));b.setAttribute('aria-pressed',i===s);
      b.innerHTML=svgOf(id,S)+'<b>'+(i+1)+'</b>';b.onclick=()=>{S.sel=i;api.refresh()};strip.appendChild(b)});
    hint.textContent=S.set.length?S.set.length+' of '+MAXSET+' icons. Tap one to select it, then move, duplicate or remove it.':'Your set is empty. Pick icons below or start from a ready-made set.'}}}
function libUI(d,S,api){ensureCss();
  d.innerHTML='<div class="chips" data-r="cats"></div><div class="cis-row"><input type="text" data-r="q" placeholder="Search 140+ icons" aria-label="Search icons"></div><div class="cis-grid" data-r="grid"></div>'
   +'<div class="cis-row"><input type="text" data-r="txt" maxlength="3" placeholder="Type 1 to 3 letters" aria-label="Letters to turn into an icon"><button type="button" class="btn cis-sm" data-r="addtxt">Add letters</button></div>';
  const cats=['All','Shapes','Your icons',...[...new Set(Object.values(CIS.ICONS).map(v=>v.c))]];let cur='All',query='';
  const catBox=d.querySelector('[data-r=cats]'),grid=d.querySelector('[data-r=grid]'),q=d.querySelector('[data-r=q]'),txt=d.querySelector('[data-r=txt]');
  cats.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=c;b.dataset.v=c;b.onclick=()=>{cur=c;paint()};catBox.appendChild(b)});
  const add=id=>{if(S.set.length>=MAXSET){api.say('A set holds up to '+MAXSET+' icons. Remove one first.',1);return}S.set.push(id);S.sel=S.set.length-1;api.changed('set')};
  function entries(){const all=[];
    if(cur==='All'||cur==='Shapes')Object.keys(PRIMS).forEach(k=>all.push(['prim:'+k,PRIMS[k].n]));
    if(cur==='All'||cur==='Your icons')(S.own||[]).forEach(o=>all.push([o.id,o.name]));
    if(cur!=='Shapes'&&cur!=='Your icons')Object.keys(CIS.ICONS).forEach(k=>{if(cur==='All'||CIS.ICONS[k].c===cur)all.push([k,k.replace(/-/g,' ')])});
    const s=query.trim().toLowerCase();return s?all.filter(e=>e[1].toLowerCase().includes(s)):all}
  function paint(){[...catBox.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===cur));grid.innerHTML='';
    const es=entries();if(!es.length){grid.innerHTML='<p class="note" style="grid-column:1/-1">Nothing found.'+(cur==='Your icons'?' Add a file below.':'')+'</p>';return}
    es.forEach(([id,name])=>{const b=document.createElement('button');b.type='button';b.className='cis-chip';b.title=name;b.setAttribute('aria-label','Add '+name);b.dataset.id=id;b.innerHTML=svgOf(id,S);b.onclick=()=>add(id);grid.appendChild(b)})}
  q.oninput=()=>{query=q.value;paint()};
  d.querySelector('[data-r=addtxt]').onclick=()=>{const v=txt.value.trim();if(v){add('txt:'+v);txt.value=''}};
  txt.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();d.querySelector('[data-r=addtxt]').click()}};
  paint();return{sync(){[...grid.children].forEach(b=>{if(b.dataset.id)b.dataset.in=S.set.includes(b.dataset.id)?'1':'0'});
    const w=grid.dataset.w;if(w!==S.weight+S.own.length){grid.dataset.w=S.weight+S.own.length;paint()}}}}
function startersUI(d,S,api){d.innerHTML='<div class="chips" data-r="b"></div>';const box=d.firstChild;
  STARTERS.forEach(([n,ids])=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=n;b.onclick=()=>{S.set=ids.slice();S.sel=0;api.changed('set')};box.appendChild(b)});return{}}

const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show});
const swatch=m=>'linear-gradient(135deg,'+(m.ramp||['#12141c','#A10700','#F47F74','#D4FD4F','#fff']).map((c,i,a)=>c+' '+Math.round(i/(a.length-1)*100)+'%').join(',')+')';
const profDraw=v=>(x,w,h)=>{x.fillStyle='#0B0D10';x.fillRect(0,0,w,h);const P={round:u=>Math.sqrt(Math.max(0,1-(1-u)*(1-u))),chamfer:u=>u,soft:u=>u*u*(3-2*u),pillow:u=>1-Math.pow(1-u,3)}[v.prof],
  hh=v.depth/1.6*h*.62,bw=Math.max(.06,v.bevel*.5)*w*.8,cx=w/2,base=h*.76,half=w*.34;x.beginPath();x.moveTo(cx-half,base);
  for(let i=0;i<=24;i++){const u=Math.min(1,i/24*(half/Math.max(bw*.9,1)));x.lineTo(cx-half+i/24*half,base-hh*P(Math.min(1,(i/24*half)/Math.max(bw,1))))}
  for(let i=24;i>=0;i--){x.lineTo(cx+half-i/24*half,base-hh*P(Math.min(1,(i/24*half)/Math.max(bw,1))))}x.lineTo(cx+half,base);x.closePath();
  const g=x.createLinearGradient(0,base-hh,0,base);g.addColorStop(0,'#fff');g.addColorStop(.5,'#8c97a4');g.addColorStop(1,'#1e232b');x.fillStyle=g;x.fill()};
const layDraw=id=>(x,w,h)=>{x.fillStyle='#0B0D10';x.fillRect(0,0,w,h);const S0={layout:id,gap:.15,cols:0,jitter:0},L=layout(5,S0);let a=1e9,b=-1e9,c=1e9,d=-1e9;
  L.forEach(l=>{a=Math.min(a,l.x-l.s/2);b=Math.max(b,l.x+l.s/2);c=Math.min(c,l.y-l.s/2);d=Math.max(d,l.y+l.s/2)});const k=Math.min(w*.78/(b-a),h*.78/(d-c));
  x.fillStyle='#C4C8CB';L.forEach(l=>{x.beginPath();x.arc(w/2+(l.x-(a+b)/2)*k,h/2+(l.y-(c+d)/2)*k,l.s*k*.36,0,TAU);x.fill()})};

const TOOL={
  id:'chrome-icon-set', name:'Chrome Icon Set', filePrefix:'GALVURE_ICONS_',
  loopSeconds:6, hint:'Drag to tilt the set',
  state:{set:['star','shield-check','crown-simple','lightning','heart'],sel:0,own:[],weight:'f',
    depth:.9,bevel:1,smooth:.5,soften:.5,prof:'round',ext:0,form:'puffy',
    mat:'chrome',refl:1,rough:.04,irid:0,spec:.8,exposure:1,tint:'#ffffff',envMix:0,grad:['#04060a','#1e2630','#7c8b9c','#dfe8f2','#ffffff'],
    env:'horizon',envrot:0,lightaz:-35,lightel:45,rimc:'#F47F74',rimAmt:0,boxGain:1,
    layout:'row',size:1,gap:.12,cols:0,jitter:0,yaw:-16,pitch:9,roll:0,rot:0,tiltVar:0,dx:0,dy:0,
    plate:'none',platec:'#A10700',platec2:'#0B0D10',plateAlpha:1,plateSize:1.2,shadow:.7,glow:0,glowc:'#F47F74',
    sparkN:1,sparkSize:.45,sparkStyle:'star4',sparkc:'#ffffff',ambient:0,twCyc:2,
    floatAmp:.5,floatCyc:1,swayYaw:12,swayCyc:1,spinCyc:0,stagger:.12,bg:'ink',bgc:'#1E232B'},
  pose:['yaw','pitch','roll','rot','size','gap','depth','exposure','envrot','lightaz','floatAmp','swayYaw'],
  zoomKey:'size', maskTab:null,
  presetTitle:'My looks', presetNoun:'look',
  presetKeys:['set','own','weight','depth','bevel','smooth','soften','prof','ext','form','mat','refl','rough','irid','spec','exposure','tint','envMix','grad','env','envrot','lightaz','lightel','rimc','rimAmt','layout','gap','size','cols','jitter','yaw','pitch','roll','plate','platec','platec2','shadow','glow','glowc','sparkN','sparkSize','sparkStyle','sparkc','ambient','twCyc','floatAmp','floatCyc','swayYaw','swayCyc','spinCyc','stagger'],
  resetKeys:['yaw','pitch','roll','rot','dx','dy'],
  tabs:[
   {id:'icons',label:'Icons',sections:[
     {title:'Your set',hint:'matching icons, same light and camera',controls:[{type:'html',html:'',mount:(d,S,api)=>setUI(d,S,api)}]},
     {title:'Ready-made sets',controls:[{type:'html',html:'',mount:(d,S,api)=>startersUI(d,S,api)}]},
     {title:'Library',hint:'tap to add',controls:[
       {type:'chips',key:'weight',items:[['Solid',"f"],['Bold outline',"b"]]},
       {type:'html',html:'',mount:(d,S,api)=>libUI(d,S,api)}]},
     {title:'Your own icon',hint:'SVG, PNG, JPG, PDF, AI…',controls:[{type:'file',label:'Add a file',onmedia:(m,S,api)=>addOwn(m,S,api)}]}]},
   {id:'look',label:'Look',sections:[
     {title:'Form',hint:'inflated or extruded',controls:[
       {type:'tiles',key:'form',cols:3,onPick:(it,S)=>{Object.assign(S,FORMS.find(f=>f.id===it.id).v)},items:FORMS.map(f=>({id:f.id,label:f.name,draw:profDraw(f.v)}))},
       sl('depth','Thickness',.1,1.6,.01),sl('bevel','Rounding of the edge',.05,1,.01),sl('soften','Round the corners',0,1,.01)]},
     {title:'More form settings',fold:true,controls:[
       sl('smooth','Smooth the surface',0,1,.01),
       {type:'chips',key:'prof',items:[['Round','round'],['Chamfer','chamfer'],['Soft','soft'],['Pillow','pillow']]},
       sl('ext','Same thickness for every icon',0,1,.01)]},
     {title:'Material',controls:[
       {type:'tiles',key:'mat',cols:4,onPick:(it,S)=>{const m=CIS.matOf(it.id);S.refl=m.refl;S.rough=m.rough;S.irid=m.irid||0;S.spec=m.spec!=null?m.spec:.8},items:MATS.map(m=>({id:m.id,label:m.name,css:swatch(m)}))},
       {type:'gradient',key:'grad',show:S=>S.mat==='custom'},
       sl('refl','Reflectivity',0,1,.01),sl('rough','Roughness',0,1,.01)]},
     {title:'More material settings',fold:true,controls:[
       sl('irid','Iridescence',0,1,.01),sl('spec','Highlight',0,1.5,.01),sl('envMix','Colour from the environment',0,1,.01),
       {type:'color',key:'tint',label:'Tint'},sl('rimAmt','Rim light',0,1.5,.01),{type:'color',key:'rimc',label:'Rim colour',show:S=>S.rimAmt>0}]},
     {title:'Environment',hint:'what the metal reflects',controls:[
       {type:'tiles',key:'env',cols:4,onPick:(it,S)=>{S.envMix=CIS.envOf(it.id).mix||0},items:ENVS.map(e=>({id:e.id,label:e.name,css:e.css}))},
       sl('envrot','Rotate reflections',-180,180,1),sl('exposure','Brightness',.5,1.8,.01)]},
     {title:'Key light',fold:true,controls:[sl('lightaz','Direction',-90,90,1),sl('lightel','Height',-10,85,1),sl('boxGain','Softbox strength',0,2,.01)]}]},
   {id:'set',label:'Set',sections:[
     {title:'Layout',controls:[
       {type:'tiles',key:'layout',cols:4,items:LAYOUTS.map(([id,l])=>({id,label:l,draw:layDraw(id)}))},
       sl('size','Size',.4,1.5,.01),sl('gap','Spacing',-.2,1,.01),sl('cols','Columns (0 = auto)',0,6,1,S=>S.layout==='grid')]},
     {title:'Camera',hint:'the same tilt for every icon',controls:[
       sl('yaw','Turn',-80,80,1),sl('pitch','Tilt',-60,60,1),sl('roll','Roll',-45,45,1),sl('tiltVar','Variation between icons',0,30,1)]},
     {title:'More layout settings',fold:true,controls:[sl('rot','Rotate the whole set',-180,180,1),sl('jitter','Size variation',0,.6,.01),sl('dx','Move across',-.5,.5,.005),sl('dy','Move up/down',-.5,.5,.005)]},
     {title:'Plate behind each icon',controls:[
       {type:'chips',key:'plate',items:[['None','none'],['Circle','circle'],['Squircle','squircle']]},
       {type:'color',key:'platec',label:'Colour',show:S=>S.plate!=='none'},{type:'color',key:'platec2',label:'Second colour',show:S=>S.plate!=='none'},
       sl('plateSize','Plate size',.8,1.8,.01,S=>S.plate!=='none'),sl('plateAlpha','Plate opacity',0,1,.01,S=>S.plate!=='none')]},
     {title:'Shadow and glow',controls:[sl('shadow','Ground shadow',0,1,.01),sl('glow','Glow',0,1,.01),{type:'color',key:'glowc',label:'Glow colour',show:S=>S.glow>0}]},
     {title:'Background',controls:[{type:'background'}]}]},
   {id:'motion',label:'Sparkle & motion',sections:[
     {title:'Sparkles',controls:[
       sl('sparkN','Glints on each icon',0,4,1),sl('sparkSize','Size',.3,2.2,.01),
       {type:'chips',key:'sparkStyle',items:[['4 points','star4'],['8 points','star8'],['Soft dot','dot']]},
       {type:'color',key:'sparkc',label:'Sparkle colour'},sl('ambient','Floating sparkles',0,16,1)]},
     {title:'Motion',hint:'every motion loops cleanly',controls:[
       sl('floatAmp','Float',0,1.5,.01),sl('swayYaw','Sway',0,45,1),
       {type:'chips',key:'spinCyc',items:[['No spin',0],['Spin once',1],['Spin twice',2]]},
       sl('twCyc','Twinkles per loop (0 = steady)',0,6,1),sl('stagger','Delay between icons',0,.5,.01)]},
     {title:'Motion speed',fold:true,controls:[sl('floatCyc','Floats per loop',1,4,1),sl('swayCyc','Sways per loop',1,4,1)]}]}
  ],
  motions:[
    ['Turn once',(c,D,mk)=>[mk(0,{yaw:c.yaw},'linear'),mk(D,{yaw:c.yaw+360},'linear')]],
    ['Sway',(c,D,mk)=>[mk(0,{yaw:c.yaw-28}),mk(D/2,{yaw:c.yaw+28}),mk(D,{yaw:c.yaw-28})]],
    ['Light sweep',(c,D,mk)=>[mk(0,{envrot:-80},'linear'),mk(D,{envrot:80},'linear')]],
    ['Inflate',(c,D,mk)=>[mk(0,{depth:.1}),mk(D*.6,{depth:c.depth})]],
    ['Spread out',(c,D,mk)=>[mk(0,{gap:-.15}),mk(D*.7,{gap:c.gap})]]],
  drag(dx,dy,S){S.yaw=clamp(S.yaw+dx*.35,-80,80);S.pitch=clamp(S.pitch+dy*.3,-60,60)},
  onChange(key,S){if(key==='grad'&&S.mat!=='custom'){S.mat='custom'}},
  async init(S,api){CIS.onOwnLoad=()=>api.changed('own');try{await document.fonts.load('700 100px Archivo');CIS.setFontReady(true);api.refresh()}catch(e){}},
  async onFile(file,S,api){try{api.say('Reading '+file.name+'…');await addOwn(await MEDIA.load(file),S,api)}catch(e){api.say(e&&e.message||String(e),1)}},
  render(c,W,Hh,S,t){renderSet(c,W,Hh,S,t)}
};
async function addOwn(m,S,api){
  if(S.set.length>=MAXSET){api.say('A set holds up to '+MAXSET+' icons. Remove one first.',1);return}
  const cv=CIS.maskFromMedia(m),id='own:'+Date.now().toString(36);
  S.own=(S.own||[]).concat([{id,name:(m.name||'Your icon').replace(/\.[^.]+$/,'').slice(0,24),url:cv.toDataURL('image/png')}]).slice(-12);
  S.set.push(id);S.sel=S.set.length-1;api.say('Added '+(m.name||'your icon')+'. Transparent files keep their outline; other pictures use light and dark as the shape.');api.changed('set')}

return {TOOL,STARTERS};
})(PX('ci'));
const MSX=(function(S){
/* ==== TOOL:BEGIN ====  Mockup Stage: built from mockup-tool.js by build.py (placeholders filled). Edit the source, not the built file. */
const MX=(function(){
const D2R=Math.PI/180,TEXMAX=1536,SEG=64;
/* ---------- tiny matrix kit (column-major) ---------- */
const I4=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const T=(x,y,z)=>{const m=I4();m[12]=x;m[13]=y;m[14]=z;return m};
const Sc=(x,y,z)=>{const m=I4();m[0]=x;m[5]=y;m[10]=z;return m};
const RX=a=>{const c=Math.cos(a),s=Math.sin(a),m=I4();m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m};
const RY=a=>{const c=Math.cos(a),s=Math.sin(a),m=I4();m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m};
const RZ=a=>{const c=Math.cos(a),s=Math.sin(a),m=I4();m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m};
const MM=(...a)=>a.reduce((p,q)=>mul(p,q));
const persp=(fy,asp,n,f)=>{const t=1/Math.tan(fy/2),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m};
const xf=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const hexv=h=>{h=String(h||'#000').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const lin=c=>c.map(v=>Math.pow(v,2.2));
const mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
/* ---------- geometry ---------- */
const G=()=>({p:[],n:[],u:[],i:[]});
function addTri(g,a,b,c){g.i.push(a,b,c)}
function roundRect(w,h,r,n){const hw=w/2,hh=h/2;r=Math.max(.003,Math.min(r,hw-1e-4,hh-1e-4));const o=[];
  [[hw-r,hh-r,0],[-hw+r,hh-r,Math.PI/2],[-hw+r,-hh+r,Math.PI],[hw-r,-hh+r,Math.PI*1.5]].forEach(([cx,cy,a0])=>{for(let i=0;i<=n;i++){const a=a0+i/n*Math.PI/2,c=Math.cos(a),s=Math.sin(a);o.push({x:cx+r*c,y:cy+r*s,nx:c,ny:s})}});return o}
function slab(w,h,d,r,b,S=5,N=6){b=Math.max(.0005,Math.min(b,d/2-1e-4,r));const o=roundRect(w,h,r,N),M=o.length;
  const e=G(),rings=[];for(let k=0;k<=S;k++)rings.push([k/S*Math.PI/2,1]);for(let k=S;k>=0;k--)rings.push([k/S*Math.PI/2,-1]);
  rings.forEach(([f,sg])=>{const s=Math.sin(f),c=Math.cos(f);o.forEach(p=>{const ins=b*(1-s);e.p.push(p.x-p.nx*ins,p.y-p.ny*ins,sg*((d/2-b)+b*c));e.n.push(p.nx*s,p.ny*s,sg*c);e.u.push(0,0)})});
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<M;j++){const a=k*M+j,bb=k*M+(j+1)%M,c=(k+1)*M+j,dd=(k+1)*M+(j+1)%M;addTri(e,a,c,bb);addTri(e,bb,c,dd)}
  const cap=(sg)=>{const g=G(),ins=b,z=sg*d/2;o.forEach(p=>{const x=p.x-p.nx*ins,y=p.y-p.ny*ins;g.p.push(x,y,z);g.n.push(0,0,sg);g.u.push(sg>0?x/w+.5:.5-x/w,y/h+.5)});
    g.p.push(0,0,z);g.n.push(0,0,sg);g.u.push(.5,.5);const c=M;for(let j=0;j<M;j++){const a=j,bb=(j+1)%M;sg>0?addTri(g,a,bb,c):addTri(g,bb,a,c)}return g};
  return{edge:e,front:cap(1),back:cap(-1),inner:[w-2*b,h-2*b]}}
function roundProfile(pts,rad,steps=5){const o=[];for(let i=0;i<pts.length;i++){const p=pts[i];
    if(i===0||i===pts.length-1||!rad){o.push(p);continue}
    const a=pts[i-1],c=pts[i+1],la=Math.hypot(p[0]-a[0],p[1]-a[1]),lc=Math.hypot(c[0]-p[0],c[1]-p[1]),rr=Math.min(rad,la*.45,lc*.45);
    const p0=[p[0]+(a[0]-p[0])/la*rr,p[1]+(a[1]-p[1])/la*rr],p1=[p[0]+(c[0]-p[0])/lc*rr,p[1]+(c[1]-p[1])/lc*rr];
    for(let k=0;k<=steps;k++){const t=k/steps,u=1-t;o.push([u*u*p0[0]+2*u*t*p[0]+t*t*p1[0],u*u*p0[1]+2*u*t*p[1]+t*t*p1[1]])}}return o}
function lathe(pts,scaleR=1,seg=SEG){const g=G(),n=pts.length;let y0=1e9,y1=-1e9;pts.forEach(p=>{y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
  const nrm=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],c=pts[Math.min(n-1,i+1)];let tx=c[0]-a[0],ty=c[1]-a[1];const l=Math.hypot(tx,ty)||1;return[ty/l,-tx/l]});
  for(let j=0;j<=seg;j++){const th=j/seg*Math.PI*2-Math.PI,s=Math.sin(th),c=Math.cos(th);
    pts.forEach((p,i)=>{const r=p[0]*scaleR;g.p.push(r*s,p[1],r*c);g.n.push(nrm[i][0]*s,nrm[i][1],nrm[i][0]*c);g.u.push(j/seg,(p[1]-y0)/(y1-y0||1))})}
  for(let j=0;j<seg;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=(j+1)*n+i;addTri(g,a,b,a+1);addTri(g,b,b+1,a+1)}return g}
const gbox=(g,M)=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<g.p.length;i+=3){const q=M?xf(M,g.p[i],g.p[i+1],g.p[i+2]):[g.p[i],g.p[i+1],g.p[i+2]];for(let k=0;k<3;k++){b[k]=Math.min(b[k],q[k]);b[k+3]=Math.max(b[k+3],q[k])}}return b};
/* ---------- objects ---------- */
const FIN={matte:[0,.85],satin:[0,.45],gloss:[0,.14],metal:[1,.3],brushed:[1,.55]};
const P=(g,role,extra)=>Object.assign({g,role,M:null,mode:0},extra||{});
function deviceParts(S,o){const w=o.w,h=o.h,d=o.d*S.thick,r=o.r*S.round,bz=o.bz*S.bez,b=Math.min(d*.42,o.b),sl=slab(w,h,d,r,b),parts=[];
  const fr=Math.max(.006,r-bz*.7);
  parts.push(P(sl.edge,'edge'),P(sl.back,'body'),P(sl.front,'face',{mode:1,face:{size:[w,h],inset:[bz,bz],rad:fr}}));
  const aspect=(w-2*bz)/(h-2*bz);
  if(o.cams&&S.cams>0){const n=S.cams,bw=.2*w/.47,bh=n===1?.13:n===2?.2:.27,bx=w/2-bw/2-.03,by=h/2-bh/2-.03,bd=.014;
    const bs=slab(bw,bh,bd,.045,.005);const mv=MM(T(bx,by,-d/2-bd/2+.002),RY(Math.PI));
    parts.push(P(bs.edge,'edge',{M:mv}),P(bs.front,'bump',{M:mv}));
    const lp=roundProfile([[0,0],[.043,0],[.046,.004],[.046,.014],[.03,.017],[.03,.02],[0,.02]],.004),lg=lathe(lp,1,40),
      spots=n===1?[[0,0]]:n===2?[[0,.045],[0,-.045]]:[[-.0,.085],[0,0],[0,-.085]];
    spots.forEach(s=>{const M=MM(T(bx-s[0],by+s[1],-d/2-bd+.003),RX(-Math.PI/2));parts.push(P(lg,'lens',{M}))})}
  if(o.btn&&S.buttons){const mk=(y,hh,sgn)=>{const bs=slab(.026,hh,.02,.009,.006);parts.push(P(bs.edge,'edge',{M:MM(T(sgn*(w/2+.001),y,0),RY(Math.PI/2))}),P(bs.front,'edge',{M:MM(T(sgn*(w/2+.001),y,0),RY(Math.PI/2))}),P(bs.back,'edge',{M:MM(T(sgn*(w/2+.001),y,0),RY(Math.PI/2))}))};
    mk(.2*h/1,.14*h,1);mk(.22*h,.07*h,-1);mk(.1*h,.07*h,-1)}
  return{parts,aspect,overlay:o.overlay}}
const phoneOverlay=(x,w,h,S)=>{x.fillStyle='#050608';const k=S.island;
  if(k==='pill'){const pw=w*.28,ph=pw*.3;x.beginPath();x.roundRect((w-pw)/2,h*.012,pw,ph,ph/2);x.fill()}
  else if(k==='dot'){x.beginPath();x.arc(w/2,h*.02+w*.02,w*.025,0,7);x.fill()}
  else if(k==='notch'){const nw=w*.4,nh=w*.075;x.beginPath();x.roundRect((w-nw)/2,-nh,nw,nh*2,nh*.5);x.fill()}};
const lapOverlay=(x,w,h)=>{x.fillStyle='#050608';x.beginPath();x.arc(w/2,h*.025,h*.008,0,7);x.fill()};
function lathePart(prof,S,o){const g=lathe(roundProfile(prof,o.rr||.012),S.thick);return g}
function labelObj(S,o,bodyProf,extra){const g=lathePart(bodyProf,S,o),rmid=o.rmid*S.thick,hb=o.hb;
  const parts=[P(g,'label',{mode:2,lab:[S.wrap,o.v0,o.v1],labM:o.labM||0})].concat(extra(S));
  return{parts,aspect:Math.max(.2,Math.min(8,S.wrap*Math.PI*2*rmid/((o.v1-o.v0)*hb))),overlay:null}}
const OBJ={
 phone:{name:'Phone',def:{body:'#12151A',edge:'#C4C8CB',finish:'gloss',edgeMetal:1,bezc:'#050608',thick:1,round:1,bez:1},
   dev:{w:.47,h:1,d:.054,r:.08,bz:.02,b:.02,cams:1,btn:1,overlay:phoneOverlay},slab:1,screen:1},
 tablet:{name:'Tablet',def:{body:'#1B1F26',edge:'#C4C8CB',finish:'gloss',edgeMetal:1,bezc:'#050608',thick:1,round:1,bez:1},
   dev:{w:.72,h:1,d:.04,r:.05,bz:.045,b:.016,cams:1,btn:1,overlay:(x,w,h,S)=>{if(S.island!=='none'){x.fillStyle='#050608';x.beginPath();x.arc(w/2,h*.012,w*.008,0,7);x.fill()}}},slab:1,screen:1},
 laptop:{name:'Laptop',def:{body:'#C4C8CB',edge:'#C4C8CB',finish:'metal',edgeMetal:1,bezc:'#050608',thick:1,round:1,bez:1},slab:1,screen:1,laptop:1},
 monitor:{name:'Display',def:{body:'#C4C8CB',edge:'#C4C8CB',finish:'metal',edgeMetal:1,bezc:'#050608',thick:1,round:1,bez:1},slab:1,screen:1,monitor:1},
 card:{name:'Card',def:{body:'#0B0D10',edge:'#0B0D10',finish:'satin',edgeMetal:.2,bezc:'#0B0D10',thick:1,round:1,bez:0},slab:1,flat:{w:1,h:.63,d:.012,r:.05,b:.005}},
 poster:{name:'Poster',def:{body:'#F4F2EE',edge:'#F4F2EE',finish:'matte',edgeMetal:0,bezc:'#F4F2EE',thick:1,round:0,bez:1},slab:1,flat:{w:.7,h:1,d:.01,r:.004,b:.003,bz:.04}},
 tile:{name:'App icon',def:{body:'#1E232B',edge:'#C4C8CB',finish:'gloss',edgeMetal:1,bezc:'#1E232B',thick:1,round:1,bez:0},slab:1,flat:{w:.9,h:.9,d:.1,r:.2,b:.04}},
 box:{name:'Box',def:{body:'#F4F2EE',edge:'#F4F2EE',finish:'matte',edgeMetal:0,bezc:'#F4F2EE',thick:1,round:1,bez:0},slab:1,flat:{w:.7,h:1,d:.34,r:.02,b:.012}},
 bottle:{name:'Bottle',def:{body:'#F1F3F4',edge:'#C4C8CB',accent:'#0B0D10',finish:'gloss',edgeMetal:1,thick:1,wrap:.6},lathe:'bottle'},
 can:{name:'Can',def:{body:'#C4C8CB',edge:'#C4C8CB',accent:'#C4C8CB',finish:'metal',edgeMetal:1,thick:1,wrap:1},lathe:'can'},
 jar:{name:'Jar',def:{body:'#1E232B',edge:'#C4C8CB',accent:'#A10700',finish:'gloss',edgeMetal:1,thick:1,wrap:.55},lathe:'jar'},
 cup:{name:'Cup',def:{body:'#FFFFFF',edge:'#C4C8CB',accent:'#0B0D10',finish:'matte',edgeMetal:0,thick:1,wrap:1},lathe:'cup'},
 ball:{name:'Ball',def:{body:'#F1F3F4',edge:'#C4C8CB',accent:'#0B0D10',finish:'gloss',edgeMetal:1,thick:1,wrap:1},lathe:'ball'}};
const LATHES={
 bottle:S=>labelObj(S,{rmid:.21,hb:.86,v0:.12,v1:.68,rr:.02,labM:0},[[0,0],[.19,0],[.21,.04],[.21,.62],[.185,.72],[.08,.79],[.075,.86]],S2=>[P(lathe(roundProfile([[0,.84],[.088,.84],[.093,.86],[.093,1.0],[.083,1.02],[0,1.02]],.008),1),'cap')]),
 can:S=>labelObj(S,{rmid:.17,hb:.93,v0:.07,v1:.9,rr:.015,labM:.45},[[0,0],[.14,0],[.16,.03],[.17,.07],[.17,.88],[.16,.91],[.14,.935]],S2=>[P(lathe(roundProfile([[.14,.93],[.15,.955],[.12,.985],[0,.985]],.006),1),'cap')]),
 jar:S=>labelObj(S,{rmid:.31,hb:.5,v0:.1,v1:.9,rr:.025,labM:0},[[0,0],[.29,0],[.32,.04],[.32,.46],[.3,.5]],S2=>[P(lathe(roundProfile([[0,.62],[.3,.62],[.335,.6],[.335,.47],[.31,.46],[0,.46]],.01),1),'cap')]),
 cup:S=>labelObj(S,{rmid:.2,hb:.8,v0:.15,v1:.8,rr:.015,labM:0},[[0,0],[.16,0],[.17,.03],[.235,.78],[.24,.8]],S2=>[P(lathe(roundProfile([[.24,.78],[.26,.8],[.25,.83],[.21,.85],[.1,.89],[0,.89]],.012),1),'cap')]),
 ball:S=>{const pr=[];for(let i=0;i<=28;i++){const a=i/28*Math.PI;pr.push([Math.sin(a)*.5,.5-Math.cos(a)*.5])}return labelObj(S,{rmid:.5,hb:1,v0:.08,v1:.92,rr:0,labM:0},pr,()=>[])}};
function slabObj(S,key){const o=OBJ[key],parts=[];
  if(o.dev)return deviceParts(S,o.dev);
  if(o.flat){const f=o.flat,d=f.d*S.thick,r=f.r*S.round,bz=(f.bz||0)*S.bez,sl=slab(f.w,f.h,d,r,Math.min(f.b,d/2-.0005)),aspect=(f.w-2*bz)/(f.h-2*bz);
    parts.push(P(sl.edge,'edge'),P(sl.back,'body'),P(sl.front,'face',{mode:1,face:{size:[f.w,f.h],inset:[bz,bz],rad:Math.max(.004,r-bz*.5)}}));return{parts,aspect,overlay:null}}
  if(o.laptop){const W=1.5,H=.98,dd=.03*S.thick,dk=.056,bz=.02*S.bez,rr=.03*S.round,deck=slab(W,1.0,dk,.04*S.round,.014),lid=slab(W,H,dd,rr,.01);
    const dM=RX(-Math.PI/2),hinge=[0,dk/2,-.5],ang=-(S.lid-90)*D2R,lM=MM(T(hinge[0],hinge[1]+.004,hinge[2]),RX(ang),T(0,H/2,-dd/2));
    parts.push(P(deck.edge,'edge',{M:dM}),P(deck.back,'body',{M:dM}),P(deck.front,'deck',{M:dM,mode:3}));
    parts.push(P(lid.edge,'edge',{M:lM}),P(lid.back,'body',{M:lM}),P(lid.front,'face',{M:lM,mode:1,face:{size:[W,H],inset:[bz,bz*1.5],rad:Math.max(.005,rr-bz*.6)}}));
    const hg=lathe(roundProfile([[0,-.5],[.012,-.5],[.012,.5],[0,.5]],0),1,12);parts.push(P(hg,'edge',{M:MM(T(0,dk/2+.003,-.5),RZ(Math.PI/2))}));
    return{parts,aspect:(W-2*bz)/(H-2.5*bz),overlay:lapOverlay}}
  if(o.monitor){const W=1.6,H=.9,d=.045*S.thick,bz=.018*S.bez,rr=.025*S.round,sl=slab(W,H,d,rr,.012),nk=slab(.14,.5,.05,.02,.01),mv=T(0,0,0);
    parts.push(P(sl.edge,'edge'),P(sl.back,'body'),P(sl.front,'face',{mode:1,face:{size:[W,H],inset:[bz,bz*1.3],rad:Math.max(.005,rr-bz*.6)}}));
    const nM=T(0,-.62,-.07);parts.push(P(nk.edge,'edge',{M:nM}),P(nk.front,'body',{M:nM}),P(nk.back,'body',{M:nM}));
    parts.push(P(lathe(roundProfile([[0,-.9],[.3,-.9],[.33,-.885],[.33,-.87],[.3,-.86],[.06,-.84],[0,-.84]],.006),1),'edge',{M:T(0,0,-.07)}));
    return{parts,aspect:(W-2*bz)/(H-2.3*bz),overlay:null}}
  return null}
/* ---------- light presets ---------- */
const LIGHTS=[
 {id:'studio',name:'Soft studio',css:'linear-gradient(135deg,#fff,#cfd5dc 55%,#8c96a3)',v:{skyTop:'#EEF1F5',hor:'#C3C9D2',grd:'#6E7681',keyc:'#FFFFFF',keyp:1.15,rima:'#FFFFFF',rimb:'#DDE6F2',rimp:.35,keyaz:-35,keyel:38}},
 {id:'redrim',name:'GALVURE red rim',css:'linear-gradient(135deg,#0B0D10,#740700 45%,#F47F74)',v:{skyTop:'#171A20',hor:'#0C0E12',grd:'#050608',keyc:'#FFFFFF',keyp:.55,rima:'#D01208',rimb:'#F47F74',rimp:1.5,keyaz:-40,keyel:32}},
 {id:'lime',name:'Lime and white',css:'linear-gradient(135deg,#0B0D10,#D4FD4F 60%,#fff)',v:{skyTop:'#14171C',hor:'#0A0C0F',grd:'#040506',keyc:'#FFFFFF',keyp:.5,rima:'#D4FD4F',rimb:'#FFFFFF',rimp:1.4,keyaz:35,keyel:30}},
 {id:'neon',name:'Neon duo',css:'linear-gradient(135deg,#18D6FF,#1a1230 50%,#FF2E93)',v:{skyTop:'#120F24',hor:'#0A0818',grd:'#040310',keyc:'#CFE9FF',keyp:.45,rima:'#18D6FF',rimb:'#FF2E93',rimp:1.7,keyaz:0,keyel:40}},
 {id:'sunset',name:'Sunset',css:'linear-gradient(135deg,#ffd27a,#ff6f61 55%,#4a1d52)',v:{skyTop:'#4A2A62',hor:'#FF9D6C',grd:'#2A1224',keyc:'#FFC38A',keyp:1.1,rima:'#FF4D6D',rimb:'#FFD27A',rimp:1.0,keyaz:-50,keyel:20}},
 {id:'ice',name:'Ice',css:'linear-gradient(135deg,#eaf7ff,#7fc8ff 55%,#1d3b6b)',v:{skyTop:'#CFE8FF',hor:'#7FA9D6',grd:'#1B2C4A',keyc:'#EAF6FF',keyp:1.0,rima:'#7FD0FF',rimb:'#B9A7FF',rimp:1.0,keyaz:-30,keyel:45}},
 {id:'drama',name:'Dark drama',css:'linear-gradient(135deg,#000,#2a2d33 60%,#e8ecef)',v:{skyTop:'#08090B',hor:'#030304',grd:'#010101',keyc:'#FFFFFF',keyp:1.6,rima:'#8fa0b8',rimb:'#8fa0b8',rimp:.6,keyaz:-55,keyel:25}},
 {id:'clean',name:'Clean white',css:'linear-gradient(135deg,#fff,#f1f3f5 60%,#d6dbe0)',v:{skyTop:'#FFFFFF',hor:'#E9ECEF',grd:'#B8BFC7',keyc:'#FFFFFF',keyp:.8,rima:'#FFFFFF',rimb:'#FFFFFF',rimp:.15,keyaz:-20,keyel:55}}];
/* ---------- artwork ---------- */
const ART={media:null,ver:0,logo:null,tex:null,key:'',cv:document.createElement('canvas')};
function loadLogo(){return new Promise(r=>{const i=new Image();i.onload=()=>{ART.logo=i;r()};i.onerror=r;i.src='data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIj8+PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTA1Ni45ODcgMTY5LjcxMSIgeG1sbnM6YzJwYT0iaHR0cDovL2MycGEub3JnL21hbmlmZXN0Ij4KICA8ZGVmcz4KICA8L2RlZnM+CiAgPHRpdGxlPkdhbHZ1cmUgLSBXb3JkTWFyayBXaGl0ZTwvdGl0bGU+CiAgPGcgaWQ9IkxheWVyXzEiIGRhdGEtbmFtZT0iTGF5ZXIgMSI+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8Zz4KICAgICAgPC9nPgogICAgPC9nPgogICAgPGc+CiAgICAgIDxnPgogICAgICAgIDxnPgogICAgICAgICAgPGc+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICA8L2c+CiAgICA8Zz4KICAgICAgPGc+CiAgICAgICAgPGc+CiAgICAgICAgICA8Zz4KICAgICAgICAgIDwvZz4KICAgICAgICA8L2c+CiAgICAgIDwvZz4KICAgIDwvZz4KICAgIDxnPgogICAgICA8ZyBvcGFjaXR5PSIwIj4KICAgICAgICA8Zz4KICAgICAgICAgIDxnPgogICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICA8Zz4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik0xNjMuNzYyIDE2Ny4wMiBMMjIzLjY5IDQuNDYzIEwyNzYuMDYgNC40NjMgTDMzNS45ODggMTY3LjAyIEwyOTcuNTk4IDE2Ny4wMiBMMjg0LjM4MyAxMzAuNTU3IEwyMTMuOTAyIDEzMC41NTcgTDIwMC40NDIgMTY3LjAyIFogTTI0Ny42NTggMzUuMzYyIEwyMzUuMDE5IDcyLjc4MyBMMjI1LjM3OSA5OS4xNjkgTDI3Mi45MDQgOTkuMTY5IEwyNjMuMjY0IDcyLjc4NyBMMjUxLjEyIDM1LjM2MiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNMzQ5LjY4OCAxNjcuMDIgTDM0OS42ODggNC40NjMgTDM4NC45OTIgNC40NjMgTDM4NC45OTIgMTM1LjM4NyBMNDY5LjY2NSAxMzUuMzg3IEw0NjkuNjY1IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNTAxLjkzOCAxNjcuMDIgTDQ0Mi45ODEgNC40NjMgTDQ4Mi44MzUgNC40NjMgTDUyNC42ODIgMTI3LjMxMSBMNTI4LjEzNiAxMjcuMzExIEw1NjkuMjQ5IDQuNDYzIEw2MDguODU2IDQuNDYzIEw1NDkuODk4IDE2Ny4wMiBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICAgICAgICA8cGF0aCBkPSJNNjE5LjE5NiAxMDMuODUxIEw2MTkuMTk2IDQuNDYzIEw2NTQuMjU1IDQuNDYzIEw2NTQuMjU1IDk3LjcwNCBDNjU0LjI1NSAxMzEuNDQzIDY2Mi4zOTUgMTQyLjEyNCA2ODguMDAyIDE0Mi4xMjQgTDY5Mi45ODIgMTQyLjEyNCBDNzE5Ljk3OSAxNDIuMTI0IDcyNi4zODMgMTI5LjYzIDcyNi4zODMgOTcuNzA0IEw3MjYuMzgzIDQuNDYzIEw3NjEuNjg3IDQuNDYzIEw3NjEuNjg3IDEwMy44NTEgQzc2MS42ODcgMTQ4LjE3MSA3NDAuNTIxIDE2OS40NjggNjkyLjk4MiAxNjkuNDY4IEM2OTIuOTgyIDE2OS40NjggNjkxLjAwNSAxNjkuNDY4IDY5MC40NDEgMTY5LjQ2OCBDNjkwLjAxNSAxNjkuNDY4IDY4OC4wMDIgMTY5LjQ2OCA2ODguMDAyIDE2OS40NjggQzY0MC43MTMgMTY5LjQ2OCA2MTkuMTk2IDE0NC44OTcgNjE5LjE5NiAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik03ODEuNjM4IDE2OC4wMDcgTDc4MS42MzggNS40NDkgTDg1Ni4zMSA1LjQ0OSBDODkzLjA0MSA1LjQ0OSA5MTYuMDIxIDIwLjI3MyA5MTYuMDIxIDUwLjIzIEw5MTYuMDIxIDU5LjExNSBDOTE2LjAyMSA5MC4wNjkgOTAxLjgxMSA5Ni43MzkgODc1LjgyNyA5OC45OTkgTDg3NS4xODYgOTkuMDU0IEw4NzUuMTg2IDEwMi42NjIgTDg3NS40MzcgMTAyLjY2MiBDODk1LjgzMyAxMDkuMTU2IDkwNy4zMzQgMTE0LjY1MyA5MTIuNjg1IDE0Mi4xMjQgQzkxNC4zNDIgMTUwLjYzIDkxNS4xMjcgMTY4LjAwNyA5MTUuMTI3IDE2OC4wMDcgTDg4MS4xNCAxNjguMDA3IEM4ODEuMTQgMTY4LjAwNyA4ODAuNTYyIDE0NS40ODQgODc1LjgyNyAxMzUuMzM2IEM4NjguMDM0IDExOC42MzggODU3Ljg5NyAxMDkuNzY0IDgzMi4zMjcgMTA5Ljc2NCBMODE2Ljk0MiAxMDkuNzY0IEw4MTYuOTQyIDE2OC4wMDcgWiBNODE2Ljk0MiAzNy4wODIgTDgxNi45NDIgODAuODIyIEw4NTguMDIzIDgwLjgyMiBDODc1Ljg3NSA4MC44MjIgODgxLjQ4NCA3NC4zNTcgODgxLjQ4NCA2My4yMjggTDg4MS40ODQgNTQuMTQyIEM4ODEuNDg0IDQyLjIxNSA4NzYuOTggMzcuMDgyIDg1OC4wMjMgMzcuMDgyIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICAgICAgICAgIDxwYXRoIGQ9Ik05MzMuMzM5IDE2Ny4wMiBMOTMzLjMzOSA0LjQ2MyBMMTA1Ni45ODcgNC40NjMgTDEwNTYuOTg3IDM2LjA5NiBMOTY4LjY0MyAzNi4wOTYgTDk2OC42NDMgNjkuNTU4IEwxMDUzLjMxNiA2OS41NTggTDEwNTMuMzE2IDEwMC45NDYgTDk2OC42NDMgMTAwLjk0NiBMOTY4LjY0MyAxMzUuMzg3IEwxMDU2Ljk4NyAxMzUuMzg3IEwxMDU2Ljk4NyAxNjcuMDIgWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgICAgICAgIDwvZz4KICAgICAgICAgICAgPC9nPgogICAgICAgICAgICA8cGF0aCBkPSJNMTU2LjE4NiA1NS43MzQgTDEyMS4wMDcgNjAuMTk3IEMxMTkuNjcgNTEuODIzIDExNy42OTIgNDQuNTc4IDExMy4xNDcgMzkuMTIzIEMxMDEuMjMzIDI0LjgyNSA2NS4xNyAyNS42MzcgNTAuNTIyIDM1LjA1NCBDNDEuNzY5IDQwLjY4MiAzOC4yMTMgNDkuNjUyIDM2Ljg0NSA2MS4yNzkgQzM1LjE4NiA3NS4zODYgMzQuOTM2IDEwNC4zMiAzNy45MDkgMTE3Ljk3NiBDMzkuNzcyIDEyNi41MzEgNDMuNjUxIDEzMy4zMTQgNTIuMTM1IDEzNy40NTggQzY2LjAwOSAxNDQuMjMzIDk1LjUyNCAxNDMuNjQxIDEwOC41NSAxMzQuOTUzIEMxMTguMDkxIDEyOC41ODkgMTIxLjAwNyAxMTguMzk4IDEyMS4wMDcgMTA2LjUwOCBMNzIuMTc0IDEwNi41MDggTDcyLjE3NCA3Ny4yNzYgTDE1Ni42NjggNzcuMjc2IEwxNTYuNjY4IDEwNy4wMzQgTDE1Mi4zMTIgMTY3LjAwMiBMMTI4LjMzMyAxNjcuMDAyIEwxMjUuNTY0IDE0OC45MjMgTDEyNC4wMTMgMTQ4LjkyMyBDMTE4LjM5MyAxNTUuOTc1IDExMi4zOSAxNjEuMTY3IDEwNS42MzkgMTY0LjU2NyBDOTEuNjQ2IDE3MS42MTUgNjUuMTIgMTcwLjQ5NiA1MC4xIDE2Ni43MTEgQzIxLjc5NiAxNTkuNTc2IDYuOTI0IDEzOS4wMzQgMi4wMzkgMTEwLjU2OSBDLTAuNzU5IDk0LjI2MSAtMC44ODcgNzEuNDY3IDIuOTcyIDU1LjM3MyBDOS44NzggMjYuNTY2IDI5LjUyOSA2LjE4NiA2MC4zOTYgMS4zNzMgQzc2LjkwNSAtMS4yMDIgMTAyLjA2MiAtMC4yOTIgMTE3Ljg2IDUuMjY2IEMxMzkuODQxIDEyLjk5OSAxNTMuNDc4IDI5Ljc1OSAxNTYuMTg2IDU1LjczNCBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgICA8L2c+CiAgICAgICAgPC9nPgogICAgICA8L2c+CiAgICAgIDxnPgogICAgICAgIDxwYXRoIGQ9Ik0xNjUuMTcyIDE2Ni4wMzggTDIyNC4zNzUgNS40NDUgTDI3NS4zNzUgNS40NDUgTDMzNC41NzkgMTY2LjAzOCBMMjk4LjI4NyAxNjYuMDM4IEwyODUuMDcyIDEyOS41NzUgTDIxMy4yMTcgMTI5LjU3NSBMMTk5Ljc1OCAxNjYuMDM4IFogTTI0Ni45NTMgMzQuMzc5IEwyMzQuMDkyIDcyLjQ1OCBMMjIzLjk3MyAxMDAuMTUxIEwyNzQuMzA5IDEwMC4xNTEgTDI2NC4xOTMgNzIuNDY3IEwyNTEuODM0IDM0LjM3OSBaIiBmaWxsPSIjZmZmZmZmIj48L3BhdGg+CiAgICAgICAgPHBhdGggZD0iTTM1MC42NzEgMTY2LjAzOCBMMzUwLjY3MSA1LjQ0NSBMMzg0LjAxIDUuNDQ1IEwzODQuMDEgMTM2LjM3IEw0NjguNjgzIDEzNi4zNyBMNDY4LjY4MyAxNjYuMDM4IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNOTM0LjMyMiAxNjYuMDM4IEw5MzQuMzIyIDUuNDQ1IEwxMDU2LjAwNCA1LjQ0NSBMMTA1Ni4wMDQgMzUuMTEzIEw5NjcuNjYxIDM1LjExMyBMOTY3LjY2MSA3MC41NCBMMTA1Mi4zMzMgNzAuNTQgTDEwNTIuMzMzIDk5Ljk2NCBMOTY3LjY2MSA5OS45NjQgTDk2Ny42NjEgMTM2LjM3IEwxMDU2LjAwNCAxMzYuMzcgTDEwNTYuMDA0IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MC41NDcgMi4zNDQgQzc2Ljg5NiAtMC4yMDYgMTAxLjg4OSAwLjY4OSAxMTcuNTM0IDYuMTkzIEMxMzguODg3IDEzLjcwNSAxNTIuMjA0IDI5LjgyOSAxNTUuMTA0IDU0Ljg4MSBMMTIxLjgyNCA1OS4xMDMgQzEyMC40NTcgNTAuOTM5IDExOC40MDMgNDMuODk2IDExMy45MDIgMzguNDk0IEMxMDEuNTk1IDIzLjcyNCA2NC45NjEgMjQuNjAzIDQ5Ljk5IDM0LjIyOCBDNDAuOTcgNDAuMDI3IDM3LjI3MSA0OS4yNDUgMzUuODY5IDYxLjE2NSBDMzQuMTk3IDc1LjM3OSAzMy45NTMgMTA0LjQyMyAzNi45NDkgMTE4LjE4NSBDMzguODc2IDEyNy4wMzQgNDIuOTUgMTM0LjA2NSA1MS43MDQgMTM4LjM0MSBDNjUuODcgMTQ1LjI1OSA5NS43NTMgMTQ0LjY2OCAxMDkuMDk1IDEzNS43NyBDMTE4LjkzIDEyOS4yMSAxMjEuOTg5IDExOC43MzEgMTIxLjk4OSAxMDYuNTA4IEwxMjEuOTg5IDEwNS41MjUgTDczLjE1NyAxMDUuNTI1IEw3My4xNTcgNzguMjU4IEwxNTUuNjg2IDc4LjI1OCBMMTU1LjY4NiAxMDYuOTk4IEwxNTEuMzk4IDE2Ni4wMiBMMTI5LjE3NiAxNjYuMDIgTDEyNi40MDggMTQ3Ljk0MSBMMTIzLjUzOSAxNDcuOTQxIEwxMjMuMjQ0IDE0OC4zMTEgQzExNy43MTMgMTU1LjI1MiAxMTEuODIxIDE2MC4zNTQgMTA1LjE5NyAxNjMuNjkgQzkxLjQ2MyAxNzAuNjA3IDY1LjE2NyAxNjkuNDk1IDUwLjM0MSAxNjUuNzU4IEMyMi40MTQgMTU4LjcxOSA3LjgyNiAxMzguNDg1IDMuMDA4IDExMC40MDMgQzAuMjMyIDk0LjIyNiAwLjEgNzEuNTY3IDMuOTI3IDU1LjYwMiBDMTAuNzQxIDI3LjE4MyAzMC4wNzQgNy4wOTUgNjAuNTQ3IDIuMzQ0IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNTAyLjYxNCAxNjYuMDM4IEw0NDQuMzY5IDUuNDQ1IEw0ODIuMTE4IDUuNDQ1IEw1MjMuOTY1IDEyOC4yOTQgTDUyOC44MyAxMjguMjk0IEw1NjkuOTQzIDUuNDQ1IEw2MDcuNDQxIDUuNDQ1IEw1NDkuMTk2IDE2Ni4wMzggWiIgZmlsbD0iI2ZmZmZmZiI+PC9wYXRoPgogICAgICAgIDxwYXRoIGQ9Ik02MjAuMTY1IDEwMy44NTEgTDYyMC4xNjUgNS40NDUgTDY1My4yNTkgNS40NDUgTDY1My4yNTkgOTcuNzA0IEM2NTMuMjU5IDExNC44MTQgNjU1LjM0NCAxMjYuMDc1IDY2MC43MyAxMzMuMTYxIEM2NjYuMTcyIDE0MC4zMTkgNjc0Ljg3NyAxNDMuMTA2IDY4Ny45ODkgMTQzLjEwNiBMNjkyLjk2OSAxNDMuMTA2IEM3MDYuNzg3IDE0My4xMDYgNzE1LjQyMSAxMzkuODUxIDcyMC41OTggMTMyLjQ0OSBDNzI1LjcxIDEyNS4xNCA3MjcuMzUyIDExMy44OTYgNzI3LjM1MiA5Ny43MDQgTDcyNy4zNTIgNS40NDUgTDc2MC42OTEgNS40NDUgTDc2MC42OTEgMTAzLjg1MSBDNzYwLjY5MSAxMjUuNzM1IDc1NS40OTkgMTQxLjkwMiA3NDQuNDY1IDE1Mi41NzMgQzczMy40MjQgMTYzLjI1MSA3MTYuNDczIDE2OC40ODUgNjkyLjk2OSAxNjguNDg1IEw2ODcuOTg5IDE2OC40ODUgQzY0MS4yNDIgMTY4LjQ4NSA2MjAuMTY1IDE0NC4zNTQgNjIwLjE2NSAxMDMuODUxIFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgICA8cGF0aCBkPSJNNzgyLjYwNyAxNjcuMDI0IEw3ODIuNjA3IDYuNDMxIEw4NTYuMjk2IDYuNDMxIEM4NzQuNDU2IDYuNDMxIDg4OS4xODIgMTAuMDcyIDg5OS4zNTIgMTcuNDAyIEM5MDkuNDMyIDI0LjY2OCA5MTUuMDI1IDM1LjU2NyA5MTUuMDI1IDUwLjIzIEw5MTUuMDI1IDU5LjExNSBDOTE1LjAyNSA3NC4yOTggOTExLjU4MyA4My40NTEgOTA1LjAxNiA4OS4wNzEgQzg5OC4zOTcgOTQuNzM0IDg4OC40OTUgOTYuOTEgODc1LjcyOCA5OC4wMiBMODc0LjE4OSA5OC4xNTMgTDg3NC4xODkgMTAzLjY0NSBMODc1LjI3MSAxMDMuNjQ1IEM4OTUuMzkzIDExMC4wNiA5MDYuNDY2IDExNS40MDUgOTExLjcwNyAxNDIuMzEyIEM5MTMuMTE0IDE0OS41MzMgOTEzLjg4NiAxNjMuMTg2IDkxNC4wODIgMTY3LjAyNCBMODgyLjA3NiAxNjcuMDI0IEM4ODEuOTA1IDE2Mi42MDQgODgwLjk0NyAxNDQuMDE1IDg3Ni43MDMgMTM0LjkyMSBDODY4Ljc1IDExNy44NzcgODU4LjI2NSAxMDguNzgxIDgzMi4zMTQgMTA4Ljc4MSBMODE1Ljk0NiAxMDguNzgxIEw4MTUuOTQ2IDE2Ny4wMjQgWiBNODE1Ljk0NiAzNi4wOTkgTDgxNS45NDYgODEuODA1IEw4NTguMDA5IDgxLjgwNSBDODY3LjE3OCA4MS44MDUgODczLjIzNyA4MC4xMiA4NzcuMDYxIDc2Ljk1NiBDODgwLjkzIDczLjc1NCA4ODIuNDUzIDY5LjA5MiA4ODIuNDUzIDYzLjIyOCBMODgyLjQ1MyA1NC4xNDIgQzg4Mi40NTMgNDcuODc4IDg4MS4yMTggNDMuMzUyIDg3Ny40NTkgNDAuMzcgQzg3My43NjYgMzcuNDM4IDg2Ny43MzMgMzYuMDk5IDg1OC4wMDkgMzYuMDk5IFoiIGZpbGw9IiNmZmZmZmYiPjwvcGF0aD4KICAgICAgPC9nPgogICAgPC9nPgogIDwvZz4KPG1ldGFkYXRhPjxjMnBhOm1hbmlmZXN0PkFBQVdnbXAxYldJQUFBQWVhblZ0WkdNeWNHRUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lRQUFBQlpjYW5WdFlnQUFBRWRxZFcxa1l6SnRZUUFSQUJDQUFBQ3FBRGliY1FOMWNtNDZZekp3WVRwbVptRTJZVFJqTnkwME1EUmlMVFJrWWpRdE9XVXdOeTAxTlRWaE5ESTJZelZtTTJFQUFBQURsMnAxYldJQUFBQXBhblZ0WkdNeVlYTUFFUUFRZ0FBQXFnQTRtM0VEWXpKd1lTNWhjM05sY25ScGIyNXpBQUFBQUx4cWRXMWlBQUFBUkdwMWJXUmpZbTl5QUJFQUVJQUFBS29BT0p0eEUyTXljR0V1YVc1bmNtVmthV1Z1ZEM1Mk13QUFBQUFZWXpKemFPVHdhU1RXZXg2MDZMS2R1T1ZYNDA0QUFBQndZMkp2Y3FOcFpHTTZabTl5YldGMGJXbHRZV2RsTDNOMlp5dDRiV3hxYVc1emRHRnVZMlZKUkhnc2VHMXdPbWxwWkRwa05tRTRORFk0WmkxaFlqTXhMVFJpTkdVdE9UVTFPUzA1WWpJeVpXRTNNVGd5TUdKc2NtVnNZWFJwYjI1emFHbHdhSEJoY21WdWRFOW1BQUFCNG1wMWJXSUFBQUJCYW5WdFpHTmliM0lBRVFBUWdBQUFxZ0E0bTNFVFl6SndZUzVoWTNScGIyNXpMbll5QUFBQUFCaGpNbk5vZE1Kck56YlF6MnZpVUZyM0RYQ1FXQUFBQVpsalltOXlvbWRoWTNScGIyNXpncUptWVdOMGFXOXVhMk15Y0dFdWIzQmxibVZrYW5CaGNtRnRaWFJsY25PaGEybHVaM0psWkdsbGJuUnpnYUpqZFhKc2VDMXpaV3htSTJwMWJXSm1QV015Y0dFdVlYTnpaWEowYVc5dWN5OWpNbkJoTG1sdVozSmxaR2xsYm5RdWRqTmthR0Z6YUZnZ00zV3R5NkxtZ3phMW5kSmd5ZkFvMFpmM2twWUs2N09QaVY5Y0tNb2VrYWVrWm1GamRHbHZibmdkWTI5dExtRnVkR2h5YjNCcFl5NWpiR0YxWkdVdWNISnZkbWxrWldScWNHRnlZVzFsZEdWeWM2RjRIMk52YlM1aGJuUm9jbTl3YVdNdWIzSnBaMmx1TFdOdmJtWnBaR1Z1WTJWbmRXNXJibTkzYm10a1pYTmpjbWx3ZEdsdmJuaG1RMnhoZFdSbElIQnliM1pwWkdWa0lIUm9hWE1nWm1sc1pTQmhkQ0IwYUdVZ2NtVnhkV1Z6ZENCdlppQmhJSFZ6WlhJZ1lXNWtJRzFoZVNCb1lYWmxJR055WldGMFpXUWdiM0lnYlc5a2FXWnBaV1FnZEdobElHWnBiR1VnWTI5dWRHVnVkSE11YlhOdlpuUjNZWEpsUVdkbGJuU2haRzVoYldWbVEyeGhkV1JsY21Gc2JFRmpkR2x2Ym5OSmJtTnNkV1JsWlBVQUFBRElhblZ0WWdBQUFFQnFkVzFrWTJKdmNnQVJBQkNBQUFDcUFEaWJjUk5qTW5CaExtaGhjMmd1WkdGMFlRQUFBQUFZWXpKemFMbGh5cEJwNTdvLzlianBYS3VpS3FFQUFBQ0FZMkp2Y3FWallXeG5abk5vWVRJMU5tTndZV1JNQUFBQUFBQUFBQUFBQUFBQVpHaGhjMmhZSUpsdWpBNWoyTnQ3VXF4cUdsQnRSQml5b291Qys0ZHFyQlZmbENFaDZVZ1haRzVoYldWdWFuVnRZbVlnYldGdWFXWmxjM1JxWlhoamJIVnphVzl1YzRHaVpYTjBZWEowR1JuOFpteGxibWQwYUJrZUJBQUFBajVxZFcxaUFBQUFKMnAxYldSak1tTnNBQkVBRUlBQUFLb0FPSnR4QTJNeWNHRXVZMnhoYVcwdWRqSUFBQUFDRDJOaWIzS2xZMkZzWjJaemFHRXlOVFpwYzJsbmJtRjBkWEpsZUUxelpXeG1JMnAxYldKbVBTOWpNbkJoTDNWeWJqcGpNbkJoT21abVlUWmhOR00zTFRRd05HSXROR1JpTkMwNVpUQTNMVFUxTldFME1qWmpOV1l6WVM5ak1uQmhMbk5wWjI1aGRIVnlaV3BwYm5OMFlXNWpaVWxFZUN4NGJYQTZhV2xrT21Wa1pHVTRNall4TFdRM056Z3ROR1UwTXkwNVlUSmhMVFV3T0RneE1HSXhaRGszTlhKamNtVmhkR1ZrWDJGemMyVnlkR2x2Ym5PRG9tTjFjbXg0TFhObGJHWWphblZ0WW1ZOVl6SndZUzVoYzNObGNuUnBiMjV6TDJNeWNHRXVhVzVuY21Wa2FXVnVkQzUyTTJSb1lYTm9XQ0F6ZGEzTG91YUROcldkMG1ESjhDalJsL2VTbGdycnM0K0pYMXdveWg2UnA2SmpkWEpzZUNwelpXeG1JMnAxYldKbVBXTXljR0V1WVhOelpYSjBhVzl1Y3k5ak1uQmhMbUZqZEdsdmJuTXVkakprYUdGemFGZ2dQdHhFL3F6WjdQcFFvQkk0QjJydzVMaE5uUDJUWmx5Z3ZSTHJncEUyWERHaVkzVnliSGdwYzJWc1ppTnFkVzFpWmoxak1uQmhMbUZ6YzJWeWRHbHZibk12WXpKd1lTNW9ZWE5vTG1SaGRHRmthR0Z6YUZnZ3E3UVRJL1p2dkVEeVRjd3pUMUp1YVNFalZndi9NM2NqZkd5Uk0wa3lyR3AwWTJ4aGFXMWZaMlZ1WlhKaGRHOXlYMmx1Wm0ralpHNWhiV1Z2UVc1MGFISnZjR2xqSUVacGJHVnpaM1psY25OcGIyNWxNUzR3TGpCcmMzQmxZMVpsY25OcGIyNWxNaTQwTGpBQUFCQTRhblZ0WWdBQUFDaHFkVzFrWXpKamN3QVJBQkNBQUFDcUFEaWJjUU5qTW5CaExuTnBaMjVoZEhWeVpRQUFBQkFJWTJKdmN0S0VXUUlTb2dFbUdDRlpBZ293Z2dJR01JSUJqYUFEQWdFQ0FoUkE1YUFLN3NJNTBMNjRnL29HUWdVOVoxVVRBREFLQmdncWhrak9QUVFEQXpCSk1SY3dGUVlEVlFRS0V3NUJiblJvY205d2FXTXNJRkJDUXpFdU1Dd0dBMVVFQXhNbFFXNTBhSEp2Y0dsaklFTnZiblJsYm5RZ1EzSmxaR1Z1ZEdsaGJITWdVbTl2ZENCRFFUQWVGdzB5TmpBNE1EY3hPRFF6TlRaYUZ3MHlPREE0TURZeE9UUXpOVFphTUVReEZ6QVZCZ05WQkFvVERrRnVkR2h5YjNCcFl5d2dVRUpETVNrd0p3WURWUVFERXlCQmJuUm9jbTl3YVdNZ1EyeGhkV1JsSUVOdmJuUmxiblFnVTJsbmJtbHVaekJaTUJNR0J5cUdTTTQ5QWdFR0NDcUdTTTQ5QXdFSEEwSUFCSmg2Q212TFVCZ0ZGTlUwdlVLbE9WdEU2ZGpkMTdMNVN1d1gwTGVtRmlzQk0zZGtkLzNjeWp4RkEzUW81UzQ2ZlgwL2loWTBWWjdtZmI5S0Y3MDN0NU9qV0RCV01BNEdBMVVkRHdFQi93UUVBd0lIZ0RBVkJnTlZIU1VFRGpBTUJnb3JCZ0VFQVlQb1hnSUJNQXdHQTFVZEV3RUIvd1FDTUFBd0h3WURWUjBqQkJnd0ZvQVV6bEhpQklGT1pGc2orT1BFejVvK25NSFhYTUl3Q2dZSUtvWkl6ajBFQXdNRFp3QXdaQUl3TVhNZEZKNEJldExMVlk3T1J1RTlub3FiYkFaT1puL2FBclh5VHdGQVpmS3JQenhGMnZQb0pOZjErVUNkZzFYR0FqQndYMXpkOVdHcVlrcW1MNVNGcXcxUXlTanIxekpmcEpNOSsxcmREd1NQTE1PUE9qS3VpWGpvVS9wVVVlRzlSd21oWTNCaFpGa05uZ0FBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQVBaWVFDL3dPbEp4bThEZHNBK0VMd0ViZnNOSHNIaXRadGdCWlVZNzY2SVZzcHBFeEtDSDNxSVJkb3NDelROV1gzL000Um9obktadXZPcjRSRlB1NkpVNitIdz08L2MycGE6bWFuaWZlc3Q+PC9tZXRhZGF0YT48L3N2Zz4='})}
function drawDefault(x,w,h,key,wrap){const g=x.createLinearGradient(0,0,w*.9,h);g.addColorStop(0,'#0B0D10');g.addColorStop(.55,'#4a0400');g.addColorStop(1,'#A10700');x.fillStyle=g;x.fillRect(0,0,w,h);
  const rg=x.createRadialGradient(w*.8,h*.1,0,w*.8,h*.1,Math.max(w,h)*.7);rg.addColorStop(0,'rgba(244,127,116,.55)');rg.addColorStop(1,'rgba(244,127,116,0)');x.fillStyle=rg;x.fillRect(0,0,w,h);
  if(key==='tile'){x.fillStyle='#fff';x.font='700 '+Math.round(h*.62)+'px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('G',w/2,h*.54);return}
  if(ART.logo){const lw=Math.min(w*(wrap?Math.min(.62,.32/wrap):.62),h*.62*1056/170*.9),lh=lw*170/1056;x.drawImage(ART.logo,(w-lw)/2,(h-lh)/2,lw,lh)}
  else{x.fillStyle='#fff';x.font='700 '+Math.round(Math.min(w,h)*.1)+'px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GALVURE',w/2,h/2)}}
function composeArt(S,aspect,overlay,t,key){const AM=S.art==='below'&&S._in?{kind:'image',at:()=>S._in}:ART.media;const live=AM&&(AM.kind==='video'||AM.kind==='anim');
  const k=JSON.stringify([AM&&AM!==ART.media?'b'+(S._in.sig||'')+S._in.width+'x'+S._in.height:'o',key,aspect.toFixed(3),S.fit,S.artzoom,S.artx,S.arty,S.scrbg,S.island,S.wrap,ART.ver,live?t:0]);
  if(k===ART.key&&ART.tex)return;ART.key=k;
  const cv=ART.cv,w=Math.max(16,Math.round(aspect>=1?TEXMAX:TEXMAX*aspect)),h=Math.max(16,Math.round(aspect>=1?TEXMAX/aspect:TEXMAX));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}const x=cv.getContext('2d');x.clearRect(0,0,w,h);x.fillStyle=S.scrbg;x.fillRect(0,0,w,h);
  if(!AM)drawDefault(x,w,h,key,OBJ[key].lathe?S.wrap:0);
  else{const src=AM.at(t),sw=src.videoWidth||src.naturalWidth||src.width,sh=src.videoHeight||src.naturalHeight||src.height;
    if(sw&&sh){let dw,dh;if(S.fit==='stretch'){dw=w;dh=h}else{const sc=(S.fit==='fit'?Math.min(w/sw,h/sh):Math.max(w/sw,h/sh));dw=sw*sc;dh=sh*sc}
      dw*=S.artzoom;dh*=S.artzoom;x.drawImage(src,(w-dw)/2+S.artx*w,(h-dh)/2+S.arty*h,dw,dh)}}
  if(overlay){x.save();x.beginPath();x.rect(0,0,w,h);x.clip();overlay(x,w,h,S);x.restore()}
  ART.up=true}
/* ---------- WebGL ---------- */
const GLC=document.createElement('canvas');let gl=null,prog=null,shp=null,UL={},UL2={},texA=null,dummy=null,err=null;
const VS=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;
uniform mat4 uM,uVP;out vec3 vP;out vec3 vN;out vec2 vUV;
void main(){vec4 w=uM*vec4(aP,1.);vP=w.xyz;vN=mat3(uM)*aN;vUV=aU;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;in vec3 vP;in vec3 vN;in vec2 vUV;out vec4 oC;
uniform sampler2D uTex;uniform vec3 uEye,uCamR;uniform int uMode;uniform vec3 uBase,uBez;uniform float uMetal,uRough,uLabM;
uniform vec2 uSize,uInset;uniform float uRad;uniform vec3 uLab;
uniform vec3 uSky,uHor,uGrd,uKeyC,uRimA,uRimB,uKeyD,uRA,uRB;uniform float uKeyP,uRimP,uEnv,uExp,uAmb,uBright,uMir,uFloor,uFade;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float lobe(vec3 d,vec3 L,float ang,float rg){float c=cos(ang);float w=.015+rg*.55;return smoothstep(c-w,c+w*.2,dot(d,L));}
vec3 env(vec3 d,float rg){float h=d.y;vec3 c=h>0.?mix(uHor,uSky,pow(clamp(h,0.,1.),.55)):mix(uHor,uGrd,pow(clamp(-h,0.,1.),.45));
  c+=uKeyC*uKeyP*lobe(d,uKeyD,.55,rg)*mix(1.4,.55,rg);
  c+=uRimA*uRimP*lobe(d,uRA,.32,rg)*mix(2.2,.7,rg);
  c+=uRimB*uRimP*lobe(d,uRB,.32,rg)*mix(2.2,.7,rg);
  return c;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 N=normalize(vN);vec3 V=normalize(uEye-vP);if(!gl_FrontFacing&&false)N=-N;
  vec3 base=uBase;float metal=uMetal,rough=uRough;float screen=0.;vec3 art=vec3(0.);
  if(uMode==1){vec2 p=(vUV-.5)*uSize;vec2 hb=uSize*.5-uInset;float d=sdRB(p,hb,uRad);float aa=max(fwidth(d),1e-5);screen=1.-smoothstep(-aa,aa,d);
    vec2 tuv=vec2((p.x+hb.x)/(2.*hb.x),1.-(p.y+hb.y)/(2.*hb.y));art=pow(texture(uTex,clamp(tuv,0.,1.)).rgb,vec3(2.2));
    base=uBez;metal=0.;rough=.1;}
  else if(uMode==2){float lu=(vUV.x-.5)/max(uLab.x,.05)+.5;float lv=(vUV.y-uLab.y)/(uLab.z-uLab.y);
    if(lu>0.&&lu<1.&&lv>0.&&lv<1.){vec3 a=texture(uTex,vec2(lu,1.-lv)).rgb;base=pow(a,vec3(2.2));metal=uLabM;rough=.34;}}
  else if(uMode==3){vec2 q=vUV;float keys=0.;vec2 kp=(q-vec2(.06,.44))/vec2(.88,.5);
    if(kp.x>0.&&kp.x<1.&&kp.y>0.&&kp.y<1.){vec2 f=fract(kp*vec2(14.,5.))-.5;keys=1.-smoothstep(.39,.43,max(abs(f.x),abs(f.y)));}
    vec2 tp=(q-vec2(.34,.06))/vec2(.32,.28);float tr=0.;if(tp.x>0.&&tp.x<1.&&tp.y>0.&&tp.y<1.){vec2 e=min(tp,1.-tp);tr=smoothstep(0.,.03,min(e.x,e.y))*.35;}
    base=mix(base,base*.2,keys);base=mix(base,base*.7,tr);rough=mix(rough,.5,keys);}
  float NV=max(dot(N,V),0.);vec3 F0=mix(vec3(.04),base,metal);vec3 F=F0+(1.-F0)*pow(1.-NV,5.);
  vec3 R=reflect(-V,N);vec3 spec=env(R,rough)*uEnv;
  vec3 amb=mix(uGrd,uSky,N.y*.5+.5)*uAmb;vec3 dif=amb+uKeyC*uKeyP*max(dot(N,uKeyD),0.)*.6+uRimA*uRimP*pow(max(dot(N,uRA)*.5+.5,0.),3.)*.35+uRimB*uRimP*pow(max(dot(N,uRB)*.5+.5,0.),3.)*.35;
  float side=smoothstep(-.7,.7,dot(N,uCamR));vec3 rimc=mix(uRimA,uRimB,side);
  vec3 col=base*dif*(1.-metal)+spec*F;
  col+=rimc*uRimP*pow(1.-NV,3.2)*.55*(.4+.6*max(dot(N,-uKeyD),0.)+.3);
  col*=uExp;vec3 o=aces(col*.9);
  if(uMode==1){vec3 glass=spec*F*.9*uExp;vec3 sc=art*uBright+glass*.3;o=mix(o,pow(clamp(sc,0.,1.5),vec3(1./2.2)),screen);oC=vec4(o,1.);}
  else{o=pow(o,vec3(1./2.2));oC=vec4(o,1.);}
  float a=1.;if(uMir>0.){float dd=uFloor-vP.y;a=uMir*clamp(1.-dd/uFade,0.,1.);}
  oC=vec4(oC.rgb*a,a);}`;

const SH_VS=`#version 300 es
layout(location=0) in vec2 aP;uniform mat4 uVP;uniform vec4 uBox;uniform vec2 uC;out vec2 vQ;
void main(){vQ=aP;vec3 w=vec3(uC.x+aP.x*uBox.x,uBox.z,uC.y+aP.y*uBox.y);gl_Position=uVP*vec4(w,1.);}`;
const SH_FS=`#version 300 es
precision highp float;in vec2 vQ;uniform float uA,uSoft;out vec4 oC;
void main(){float r=length(vQ);float a=pow(clamp(1.-smoothstep(0.,1.,r),0.,1.),1.0+uSoft*.8);float core=pow(clamp(1.-r*1.7,0.,1.),2.2)*.55;a=clamp((a*.7+core)*uA,0.,1.);oC=vec4(0.,0.,0.,a);}`;
function sh(t,src){const x=gl.createShader(t);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error('Shader: '+gl.getShaderInfoLog(x));return x}
function mk(v,f){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Link: '+gl.getProgramInfoLog(p));return p}
let quad=null;
function glInit(){if(prog||err)return;try{gl=GLC.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!gl)throw new Error('WebGL 2 is not available in this browser.');
  prog=mk(VS,FS);shp=mk(SH_VS,SH_FS);texA=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texA);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([20,20,20,255]));
  quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,-1,1,1,-1,1]),gl.STATIC_DRAW)}catch(e){err=e}}
const U=n=>UL[n]!==undefined?UL[n]:(UL[n]=gl.getUniformLocation(prog,n));
const U2=n=>UL2[n]!==undefined?UL2[n]:(UL2[n]=gl.getUniformLocation(shp,n));
function upload(cv){gl.bindTexture(gl.TEXTURE_2D,texA);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const ex=gl.getExtension('EXT_texture_filter_anisotropic');if(ex)gl.texParameterf(gl.TEXTURE_2D,ex.TEXTURE_MAX_ANISOTROPY_EXT,8)}
/* geometry cache */
let CACHE={key:'',obj:null};
function toGL(g){if(g.vao)return g;const v=gl.createVertexArray();gl.bindVertexArray(v);const b=(arr,loc,sz)=>{const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,sz,gl.FLOAT,false,0,0)};
  b(g.p,0,3);b(g.n,1,3);b(g.u,2,2);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(g.i),gl.STATIC_DRAW);g.vao=v;g.cnt=g.i.length;gl.bindVertexArray(null);return g}
function getObj(S){const k=JSON.stringify([S.obj,S.thick,S.round,S.bez,S.cams,S.buttons,S.lid,S.wrap]);if(CACHE.key===k)return CACHE.obj;
  const d=OBJ[S.obj];let o=d.lathe?LATHES[d.lathe](S):slabObj(S,S.obj);
  let b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];o.parts.forEach(p=>{toGL(p.g);const q=gbox(p.g,p.M);for(let i=0;i<3;i++){b[i]=Math.min(b[i],q[i]);b[i+3]=Math.max(b[i+3],q[i+3])}});
  o.bbox=b;o.c=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2];CACHE={key:k,obj:o};return o}
function roleMat(p,S){const fm=FIN[S.finish]||FIN.satin,r=p.role;
  switch(r){case'body':return{c:S.body,m:fm[0],r:fm[1]};case'edge':return{c:S.edge,m:S.edgeMetal,r:.27};case'cap':return{c:S.accent,m:S.finish==='matte'?0:1,r:.3};
   case'lens':return{c:'#07080B',m:.2,r:.06};case'bump':return{c:S.body,m:fm[0],r:fm[1]};case'label':return{c:S.body,m:fm[0],r:fm[1]};case'deck':return{c:S.body,m:fm[0]*.3,r:.5};case'face':return{c:S.body,m:fm[0],r:fm[1]};
   default:return{c:S.body,m:0,r:.5}}}
const SETS=[]; /* unused */
function insts(S,bw){const s=S.spread,L=S.layout;
  if(L==='pairback')return[{x:.56*bw*s,y:0,z:.08,yo:-12},{x:-.56*bw*s,y:0,z:-.1,yo:168}];
  if(L==='pairfront')return[{x:.58*bw*s,y:0,z:0,yo:-9},{x:-.58*bw*s,y:0,z:0,yo:9}];
  if(L==='trio')return[{x:0,y:0,z:.18,yo:0},{x:-1.08*bw*s,y:0,z:-.1,yo:14},{x:1.08*bw*s,y:0,z:-.1,yo:-14}];
  if(L==='cascade')return[{x:-.42*bw*s,y:-.05,z:-.35,yo:12},{x:0,y:0,z:0,yo:0},{x:.42*bw*s,y:.05,z:.35,yo:-12}];
  return[{x:0,y:0,z:0,yo:0}]}
function motion(S,t){const ph=((t/LOOP)%1+1)%1,tw=ph*Math.PI*2*S.camcyc,a=S.camamt,m={yaw:0,pitch:0,roll:0,zoom:1,py:0,ls:0};
  switch(S.cam){case'turn':m.yaw=360*ph*S.camcyc*(a>=0?1:-1);break;case'sway':m.yaw=30*a*Math.sin(tw);break;
   case'drift':m.yaw=20*a*Math.sin(tw);m.pitch=9*a*Math.sin(tw+1.57);break;case'push':m.zoom=1+.32*a*(.5-.5*Math.cos(tw));break;
   case'float':m.py=.035*a*Math.sin(tw);m.roll=2.2*a*Math.sin(tw+.8);m.yaw=7*a*Math.sin(tw+1.2);break;case'reveal':m.pitch=24*a*Math.sin(tw);m.yaw=14*a*Math.sin(tw+1.2);m.zoom=1+.1*a*(.5-.5*Math.cos(tw));break}
  if(S.lsweep)m.ls=360*ph;return m}
function render(c,W,H,S,t){glInit();if(err){const x=c.getContext('2d');x.fillStyle='#fff';x.font='14px sans-serif';x.fillText(err.message,20,40);return}
  W=Math.max(2,Math.round(W));H=Math.max(2,Math.round(H));if(GLC.width!==W||GLC.height!==H){GLC.width=W;GLC.height=H}
  const o=getObj(S),mo=motion(S,t),asp=W/H;
  if(o.aspect){composeArt(S,o.aspect,o.overlay,t,S.obj);if(ART.up){upload(ART.cv);ART.up=false}}
  /* pose and layout */
  const lean=S.lean*D2R,orient=S.orient?Math.PI/2:0,Pm=MM(RX(-lean),RZ(-orient)),cen=o.c,b=o.bbox;
  let minY=1e9,half=[0,0,0];const cn=[];for(let i=0;i<8;i++){const q=xf(Pm,(i&1?b[3]:b[0])-cen[0],(i&2?b[4]:b[1])-cen[1],(i&4?b[5]:b[2])-cen[2]);cn.push(q);minY=Math.min(minY,q[1]);for(let k=0;k<3;k++)half[k]=Math.max(half[k],Math.abs(q[k]))}
  const bw=Math.max(half[0]*2,.2),lift=S.lift,floorY=minY-lift-0.0,list=insts(S,bw);
  let R=Math.hypot(half[0],half[1],half[2]);let ext=R;list.forEach(i=>{ext=Math.max(ext,Math.hypot(Math.abs(i.x)+half[0],i.y+half[1],Math.abs(i.z)+half[2]))});
  const fy=S.fov*D2R,fx=2*Math.atan(Math.tan(fy/2)*asp),fit=Math.min(fy,fx);
  let ex=0,ey=0;list.forEach(i=>{ex=Math.max(ex,Math.hypot(i.x,i.z)+Math.hypot(half[0],half[2]));ey=Math.max(ey,Math.abs(i.y)+half[1])});
  const zoom=S.zoom*mo.zoom,dist=Math.max(ey/Math.tan(fy/2),ex/Math.tan(fx/2))*1.2/zoom+Math.hypot(half[0],half[2])*.5,pitch=(S.pitch+mo.pitch)*D2R,roll=(S.roll+mo.roll)*D2R;
  const Rot=MM(RZ(roll),RX(-pitch)),V=mul(T(-S.panx*ext,-S.pany*ext-mo.py,-dist),Rot),PR=persp(fy,asp,dist*.05,dist*6),VP=mul(PR,V);
  const eye=[-(Rot[0]*V[12]+Rot[1]*V[13]+Rot[2]*V[14]),-(Rot[4]*V[12]+Rot[5]*V[13]+Rot[6]*V[14]),-(Rot[8]*V[12]+Rot[9]*V[13]+Rot[10]*V[14])];
  const camR=[Rot[0],Rot[4],Rot[8]];
  /* light rig */
  const ls=(S.lightturn+mo.ls)*D2R,dir=(az,el)=>{az=az*D2R+ls;el*=D2R;return[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)]};
  const kd=dir(S.keyaz,S.keyel),ra=dir(S.keyaz+150,14),rb=dir(S.keyaz-150,14);
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const sky=lin(hexv(S.skyTop)),hor=lin(hexv(S.hor)),grd=lin(hexv(S.grd)),keyc=lin(hexv(S.keyc)),rA=lin(hexv(S.rima)),rB=lin(hexv(S.rimb));
  gl.useProgram(prog);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texA);gl.uniform1i(U('uTex'),0);
  gl.uniformMatrix4fv(U('uVP'),false,VP);gl.uniform3fv(U('uEye'),eye);gl.uniform3fv(U('uCamR'),camR);
  gl.uniform3fv(U('uSky'),sky);gl.uniform3fv(U('uHor'),hor);gl.uniform3fv(U('uGrd'),grd);gl.uniform3fv(U('uKeyC'),keyc);gl.uniform3fv(U('uRimA'),rA);gl.uniform3fv(U('uRimB'),rB);
  gl.uniform3fv(U('uKeyD'),kd);gl.uniform3fv(U('uRA'),ra);gl.uniform3fv(U('uRB'),rb);gl.uniform1f(U('uKeyP'),S.keyp);gl.uniform1f(U('uRimP'),S.rimp);gl.uniform1f(U('uEnv'),S.env);gl.uniform1f(U('uExp'),S.exposure);gl.uniform1f(U('uAmb'),.38);gl.uniform1f(U('uBright'),S.bright);
  gl.uniform1f(U('uFloor'),floorY);gl.uniform1f(U('uFade'),Math.max(.15,ey*1.8));
  const drawAll=(mir)=>{list.forEach(it=>{const yaw=(S.yaw+mo.yaw+it.yo)*D2R,sc=1;let base=MM(T(it.x,it.y,it.z),RY(yaw),Pm,T(-cen[0],-cen[1],-cen[2]));
      if(mir)base=mul(T(0,2*floorY,0),mul(Sc(1,-1,1),base));
      gl.uniform1f(U('uMir'),mir?S.refl:0);
      o.parts.forEach(p=>{const M=p.M?mul(base,p.M):base,rm=roleMat(p,S);gl.uniformMatrix4fv(U('uM'),false,M);
        gl.uniform1i(U('uMode'),p.mode);gl.uniform3fv(U('uBase'),lin(hexv(rm.c)));gl.uniform3fv(U('uBez'),lin(hexv(S.bezc)));gl.uniform1f(U('uMetal'),rm.m);gl.uniform1f(U('uRough'),rm.r);gl.uniform1f(U('uLabM'),p.labM||0);
        if(p.face){gl.uniform2fv(U('uSize'),p.face.size);gl.uniform2fv(U('uInset'),p.face.inset);gl.uniform1f(U('uRad'),p.face.rad)}if(p.lab)gl.uniform3fv(U('uLab'),p.lab);
        gl.bindVertexArray(p.g.vao);gl.drawElements(gl.TRIANGLES,p.g.cnt,gl.UNSIGNED_INT,0)})})};
  if(S.refl>0.001&&Math.abs(Math.cos(pitch))>0){gl.depthMask(true);drawAll(true)}
  drawAll(false);
  /* shadow blobs */
  if(S.shadow>0){gl.useProgram(shp);gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bindVertexArray(null);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.uniformMatrix4fv(U2('uVP'),false,VP);const lf=1/(1+lift*3.2);
    list.forEach(it=>{const yaw=(S.yaw+mo.yaw+it.yo)*D2R,M=RY(yaw);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;cn.forEach(q=>{const w=xf(M,q[0],q[1],q[2]);x0=Math.min(x0,w[0]);x1=Math.max(x1,w[0]);z0=Math.min(z0,w[2]);z1=Math.max(z1,w[2])});
      const grow=1+S.shblur*.9+lift*.8,rx=Math.max((x1-x0)/2,.04)*1.25*grow+.03,rz=Math.max((z1-z0)/2,.03)*1.25*grow+.03;
      gl.uniform4f(U2('uBox'),rx,rz,floorY+.0005,0);gl.uniform2f(U2('uC'),it.x+(x0+x1)/2,it.z+(z0+z1)/2);gl.uniform1f(U2('uA'),S.shadow*lf);gl.uniform1f(U2('uSoft'),S.shblur);gl.drawArrays(gl.TRIANGLES,0,6)});
    gl.depthMask(true);gl.disableVertexAttribArray(0);gl.useProgram(prog)}
  const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.drawImage(GLC,0,0,c.width,c.height)}
return{OBJ,LIGHTS,ART,render,loadLogo,FIN};
})();
const FX=MX,SW=(a,b)=>'linear-gradient(135deg,'+a+','+b+')';
const OBJS=Object.keys(MX.OBJ);
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show});
const isDev=S=>S.obj==='phone'||S.obj==='tablet',isLathe=S=>!!MX.OBJ[S.obj].lathe;
const ic=(x,f)=>{x.fillStyle='#C4C8CB';x.strokeStyle='#C4C8CB';x.lineWidth=5;f(x)};
const rrf=(x,a,b,c,d,r,fill)=>{x.beginPath();x.roundRect(a,b,c,d,r);fill?x.fill():x.stroke()};
const ICONS={phone:x=>rrf(x,38,12,44,96,10),tablet:x=>rrf(x,24,14,72,92,8),laptop:x=>{rrf(x,22,26,76,52,4);rrf(x,10,84,100,10,4,1)},monitor:x=>{rrf(x,14,18,92,58,4);x.fillRect(54,76,12,16);x.fillRect(36,94,48,6)},
 card:x=>rrf(x,12,30,96,60,8),poster:x=>{rrf(x,30,12,60,96,2);rrf(x,38,20,44,56,0)},tile:x=>rrf(x,22,22,76,76,20,1),box:x=>{rrf(x,30,12,60,96,3,1);x.fillStyle='#0B0D10';x.fillRect(36,20,48,10)},
 bottle:x=>{rrf(x,52,6,16,14,2,1);rrf(x,50,20,20,16,6,1);rrf(x,38,34,44,76,12,1)},can:x=>{rrf(x,34,10,52,100,8,1);x.fillStyle='#0B0D10';x.fillRect(34,34,52,2);x.fillRect(34,90,52,2)},
 jar:x=>{rrf(x,26,22,68,16,4,1);rrf(x,22,40,76,58,12,1)},cup:x=>{x.beginPath();x.moveTo(30,36);x.lineTo(90,36);x.lineTo(80,106);x.lineTo(40,106);x.closePath();x.fill();rrf(x,26,22,68,14,5,1)},ball:x=>{x.beginPath();x.arc(60,60,44,0,7);x.fill()}};
const POSEBTN=(S,v)=>S.lean=v;
const TOOL={
  id:'mockup-stage', name:'Mockup Stage', filePrefix:'GALVURE_MOCKUP_',
  loopSeconds:6, hint:'Drag to turn',
  state:{obj:'phone',layout:'single',orient:0,lean:0,lift:.05,body:'#12151A',edge:'#C4C8CB',accent:'#0B0D10',bezc:'#050608',finish:'gloss',edgeMetal:1,thick:1,round:1,bez:1,cams:1,buttons:1,island:'pill',lid:108,wrap:.6,spread:1,
    fit:'fill',artzoom:1,artx:0,arty:0,scrbg:'#0B0D10',bright:1,
    lp:'redrim',skyTop:'#171A20',hor:'#0C0E12',grd:'#050608',keyc:'#FFFFFF',keyp:.55,rima:'#D01208',rimb:'#F47F74',rimp:1.5,keyaz:-40,keyel:32,exposure:1,env:1,lightturn:0,
    yaw:-24,pitch:6,roll:0,zoom:1,fov:28,panx:0,pany:0,cam:'sway',camamt:1,camcyc:1,lsweep:0,shadow:.7,shblur:.5,refl:.18,bg:'ink',bgc:'#1E232B'},
  pose:['yaw','pitch','roll','zoom','panx','pany','lightturn','exposure','rimp','lift','lean','artzoom','artx','arty','lid','bright','keyp'],
  zoomKey:'zoom', resetKeys:['yaw','pitch','roll','zoom','panx','pany'],
  presetTitle:'My mockups', presetNoun:'mockup',
  presetKeys:['obj','layout','orient','lean','lift','body','edge','accent','bezc','finish','edgeMetal','thick','round','bez','cams','buttons','island','lid','wrap','spread','lp','skyTop','hor','grd','keyc','keyp','rima','rimb','rimp','keyaz','keyel','exposure','env','yaw','pitch','roll','zoom','fov','cam','camamt','camcyc','lsweep','shadow','shblur','refl'],
  tabs:[
   {id:'object',label:'Object',sections:[
     {title:'Object',controls:[{type:'tiles',key:'obj',cols:4,onPick:(it,S)=>pickObj(S,it.id),items:OBJS.map(k=>({id:k,label:MX.OBJ[k].name,draw:(x,w,h)=>ic(x,ICONS[k])}))}]},
     {title:'Layout',controls:[{type:'chips',key:'layout',items:[['One','single'],['Front + back','pairback'],['Two fronts','pairfront'],['Three','trio'],['Cascade','cascade']]},
       sl('spread','Spacing',.5,2,.01,S=>S.layout!=='single'),{type:'chips',key:'orient',items:[['Portrait',0],['Landscape',1]],show:S=>!isLathe(S)}]},
     {title:'Artwork',hint:'picture, logo, vector, PDF, AI, GIF or video',controls:[
       {type:'file',label:'Add artwork',onmedia:(m,S,api)=>setArt(m,S,api)},
       {type:'html',html:'',mount:(d,S,api)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent='Use the GALVURE demo screen';b.onclick=()=>{MX.ART.media=null;MX.ART.ver++;api.say('Demo screen restored.');api.changed('art')};d.appendChild(b)}},
       {type:'chips',key:'fit',items:[['Fill','fill'],['Fit','fit'],['Stretch','stretch']],show:S=>!isLathe(S)||true},
       {type:'color',key:'scrbg',label:'Space around the artwork',show:S=>S.fit==='fit'}]},
     {title:'Artwork position',fold:true,controls:[sl('artzoom','Artwork zoom',.5,3,.01),sl('artx','Move left / right',-.5,.5,.005),sl('arty','Move up / down',-.5,.5,.005),sl('bright','Screen brightness',.4,1.4,.01,S=>!!MX.OBJ[S.obj].screen||S.obj==='tile'||S.obj==='card'||S.obj==='poster')]},
     {title:'This object',controls:[
       {type:'chips',key:'cams',items:[['No camera',0],['1 lens',1],['2 lenses',2],['3 lenses',3]],show:isDev},
       {type:'chips',key:'island',items:[['Pill','pill'],['Dot','dot'],['Notch','notch'],['None','none']],show:isDev},
       {type:'toggle',key:'buttons',label:'Side buttons',show:isDev},
       sl('lid','Screen angle',60,140,1,S=>S.obj==='laptop'),
       sl('wrap','Label wraps around',.2,1,.01,isLathe)]}]},
   {id:'look',label:'Look',sections:[
     {title:'Colours',controls:[{type:'color',key:'body',label:'Body'},{type:'color',key:'edge',label:'Frame and details',show:S=>!isLathe(S)||true},{type:'color',key:'accent',label:'Cap or lid',show:isLathe},{type:'color',key:'bezc',label:'Border or bezel',show:S=>!!MX.OBJ[S.obj].slab}]},
     {title:'Finish',controls:[{type:'tiles',key:'finish',cols:5,items:[['matte','Matte','radial-gradient(circle at 40% 35%,#9aa0a6,#5a5f66)'],['satin','Satin','radial-gradient(circle at 38% 32%,#dfe3e7 0 12%,#8a9097 40%,#3f444a)'],['gloss','Gloss','radial-gradient(circle at 35% 30%,#fff 0 8%,#9aa4b0 24%,#1b1f25 80%)'],['metal','Metal','linear-gradient(135deg,#6f7780,#f4f6f8 30%,#aab1b9 52%,#fff 72%,#8d949c)'],['brushed','Brushed','repeating-linear-gradient(90deg,#c8cdd2 0 2px,#a9afb5 0 4px)']].map(a=>({id:a[0],label:a[1],css:a[2]}))},
       sl('edgeMetal','Frame metal',0,1,.01)]},
     {title:'Shape',fold:true,controls:[sl('thick','Thickness',.4,2.5,.01),sl('round','Rounded corners',0,2,.01,S=>!isLathe(S)),sl('bez','Border width',0,2.5,.01,S=>!!MX.OBJ[S.obj].slab&&!(MX.OBJ[S.obj].flat&&S.obj!=='poster'))]}]},
   {id:'light',label:'Light',sections:[
     {title:'Studio light',controls:[{type:'tiles',key:'lp',cols:4,onPick:(it,S)=>pickLight(S,it.id),items:MX.LIGHTS.map(l=>({id:l.id,label:l.name,css:l.css}))}]},
     {title:'Light colours',controls:[{type:'color',key:'rima',label:'Rim light, left'},{type:'color',key:'rimb',label:'Rim light, right'},{type:'color',key:'keyc',label:'Main light'},sl('rimp','Rim strength',0,3,.01),sl('keyp','Main strength',0,2.5,.01),sl('exposure','Brightness',.4,2,.01)]},
     {title:'More light',fold:true,controls:[sl('env','Reflections',0,2,.01),sl('keyaz','Main light direction',-180,180,1),sl('keyel','Main light height',0,80,1),sl('lightturn','Turn all lights',-180,180,1),{type:'color',key:'skyTop',label:'Studio top'},{type:'color',key:'hor',label:'Studio middle'},{type:'color',key:'grd',label:'Studio floor'}]}]},
   {id:'camera',label:'Camera',sections:[
     {title:'Pose',controls:[{type:'chips',key:'lean',items:[['Upright',0],['Leaning',22],['Lying flat',88]]},sl('lean','Lean back',0,90,1),sl('lift','Float above floor',0,.6,.005)]},
     {title:'Camera move',hint:'loops over the timeline length',controls:[{type:'tiles',key:'cam',cols:4,items:[['still','Still','linear-gradient(135deg,#444,#222)'],['sway','Sway','linear-gradient(90deg,#222,#777,#222)'],['turn','Turntable','conic-gradient(#222,#999,#222)'],['drift','Hero drift','radial-gradient(circle,#999,#222)'],['push','Push in','radial-gradient(circle,#222 20%,#aaa)'],['float','Float','linear-gradient(180deg,#222,#999,#222)'],['reveal','Reveal','linear-gradient(135deg,#222,#bbb)']].map(a=>({id:a[0],label:a[1],css:a[2]}))},
       sl('camamt','Amount',-2,2,.01,S=>S.cam!=='still'&&S.cam!=='turn'),sl('camcyc','Repeats per loop',1,4,1,S=>S.cam!=='still'),{type:'toggle',key:'lsweep',label:'Sweep the light around'}]},
     {title:'View',controls:[sl('yaw','Turn',-720,720,1),sl('pitch','Camera height',-30,70,1),sl('zoom','Zoom',.4,2.5,.01),sl('fov','Lens (smaller is flatter)',14,60,1),sl('roll','Roll',-45,45,.5)]},
     {title:'Floor and background',controls:[sl('shadow','Shadow',0,1,.01),sl('shblur','Shadow softness',0,2,.01),sl('refl','Floor reflection',0,.6,.01),{type:'background'},sl('panx','Move left / right',-.6,.6,.005),sl('pany','Move up / down',-.6,.6,.005)]}]}
  ],
  motions:[['Spin 360°',(c,D,mk)=>[mk(0,{},'linear'),mk(D,{yaw:c.yaw+360},'linear')]],['Sway',(c,D,mk)=>[mk(0,{yaw:c.yaw-30}),mk(D/2,{yaw:c.yaw+30}),mk(D,{yaw:c.yaw-30})]],
    ['Push in',(c,D,mk)=>[mk(0,{zoom:.75}),mk(D,{zoom:1.2})]],['Rise and tilt',(c,D,mk)=>[mk(0,{pitch:-8,lift:.02}),mk(D,{pitch:22,lift:.3})]],['Light sweep',(c,D,mk)=>[mk(0,{lightturn:c.lightturn},'linear'),mk(D,{lightturn:c.lightturn+360},'linear')]]],
  drag(dx,dy,S){S.yaw+=dx*.45;S.pitch=Math.max(-30,Math.min(70,S.pitch+dy*.3))},
  onChange(key,S){},
  async init(S,api){try{await MX.loadLogo()}catch(e){}try{await document.fonts.load('700 100px Archivo')}catch(e){}},
  async onFile(file,S,api){try{api.say('Reading '+file.name+'…');await setArt(await MEDIA.load(file),S,api)}catch(e){api.say(e&&e.message||String(e),1)}},
  async beforeFrame(t,S){const m=MX.ART.media;if(m&&m.kind==='video')await m.seek(t)},
  async recordStart(S){const m=MX.ART.media;if(m&&m.kind==='video')await m.start()},
  afterExport(S){const m=MX.ART.media;if(m&&m.kind==='video')m.stop()},
  render(c,W,H,S,t){MX.render(c,W,H,S,t)}
};
function pickObj(S,id){const d=MX.OBJ[id].def;Object.assign(S,d);S.cams=MX.OBJ[id].dev&&MX.OBJ[id].dev.cams?1:0;S.island=id==='tablet'?'dot':S.island;
  if(id==='laptop'||id==='monitor'){S.lean=0;S.yaw=-18}else if(!MX.OBJ[id].lathe){S.lean=0}
  if(MX.OBJ[id].lathe){S.lean=0;S.yaw=0;S.pitch=8}else if(S.yaw===0)S.yaw=-24;
  S.orient=0;if(id==='card')S.lean=14;if(id==='laptop'||id==='monitor')S.pitch=16;else if(!MX.OBJ[id].lathe)S.pitch=6
  if(id==='phone'||id==='tablet'||id==='laptop'||id==='monitor')S.bez=1;
  S.lift=id==='monitor'||id==='laptop'||MX.OBJ[id].lathe?0:.05}
function pickLight(S,id){const l=MX.LIGHTS.find(a=>a.id===id);Object.assign(S,l.v);S.lp=id}
function setArt(m,S,api){MX.ART.media=m;MX.ART.ver++;const live=m.kind==='video'||m.kind==='anim';if(live&&m.dur>0)api.setLoop(Math.min(60,Math.max(1,m.dur)));
  api.say((live?(m.kind==='video'?'Video':'GIF')+' loaded: it plays on the object.':'Artwork loaded.')+' Change how it fits under Artwork.');api.changed('art')}


return {TOOL,MX,OBJS,pickObj};
})(PX('ms'));
/* ===== GALVURE Lab app: Riso engine. riso-lab is not a shell tool: its RisoEngine and brand presets are taken from riso-lab.html by build.py,
   this file gives them the engine contract (state, tabs, render on the layers below). Sizes are relative to the frame, so preview and 4K match. ===== */
const RSX=(function(S){


const BRAND_SETTINGS = {
  brand: "GALVURE",
  source: "design-system/galvure-tokens.json (book values)",
  // name, ink A (shadows), ink B (mid tones), paper
  presets: [
    { name: "Ink + Deep Red",  a: "#0B0D10", b: "#A10700", paper: "#FFFFFF" },
    { name: "Ink + Highlight", a: "#0B0D10", b: "#F47F74", paper: "#FFFFFF" },
    { name: "Oxblood + Silver", a: "#740700", b: "#8C97A4", paper: "#FFFFFF" },
    { name: "Red on Ink",       a: "#F47F74", b: "#A10700", paper: "#0B0D10" },
    { name: "Ink on Silver",    a: "#0B0D10", b: "#A10700", paper: "#C4C8CB" }
  ]
};
const GENERIC_PRESETS = [
  { name: "Pink + Blue",   a: "#0078BF", b: "#FF48B0", paper: "#F2EBDD" },
  { name: "Green + Yellow", a: "#00A95C", b: "#FFE800", paper: "#F2EBDD" },
  { name: "Black + Orange", a: "#1A1A1A", b: "#FF6C2F", paper: "#F2EBDD" }
];



const RisoEngine = (() => {
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  function hexToRgb(h){ h = h.replace("#",""); if (h.length===3) h = h.split("").map(c=>c+c).join(""); const n = parseInt(h,16); return [(n>>16)&255,(n>>8)&255,n&255]; }
  // integer hash -> [0,1), deterministic for (x, y, seed, salt)
  function hash(x, y, seed, salt){
    let h = (Math.imul(x|0, 374761393) + Math.imul(y|0, 668265263) + Math.imul(seed|0, 2147483647) + Math.imul(salt|0, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }
  // Luminance 0..1 from RGBA ImageData-like {data,width,height}
  function luminance(img){
    const n = img.width * img.height, L = new Float32Array(n), d = img.data;
    for (let i = 0, j = 0; i < n; i++, j += 4){
      const a = d[j+3] / 255; // transparent pixels read as white
      const l = (0.2126*d[j] + 0.7152*d[j+1] + 0.0722*d[j+2]) / 255;
      L[i] = l * a + (1 - a);
    }
    return L;
  }
  // 1st and 99th percentile of luminance; {lo:0,hi:1} when disabled or when the image is nearly flat
  function levels(L, on){
    if (!on) return { lo:0, hi:1, flat:false };
    const hist = new Uint32Array(256); for (let i = 0; i < L.length; i++) hist[Math.min(255, (L[i]*255)|0)]++;
    const lowN = L.length * 0.01, hiN = L.length * 0.99; let c = 0, lo = 0, hi = 255;
    for (let i = 0; i < 256; i++){ c += hist[i]; if (c >= lowN){ lo = i; break; } }
    c = 0; for (let i = 0; i < 256; i++){ c += hist[i]; if (c >= hiN){ hi = i; break; } }
    if (hi - lo < 8) return { lo:0, hi:1, flat:true };
    return { lo:lo/255, hi:(hi+1)/255, flat:false };
  }
  function tone(L, w, h, x, y, p){
    x = x < 0 ? 0 : x > w-1 ? w-1 : x; y = y < 0 ? 0 : y > h-1 ? h-1 : y;
    const x0 = x|0, y0 = y|0, x1 = Math.min(x0+1,w-1), y1 = Math.min(y0+1,h-1), fx = x-x0, fy = y-y0;
    const v = (L[y0*w+x0]*(1-fx)+L[y0*w+x1]*fx)*(1-fy) + (L[y1*w+x0]*(1-fx)+L[y1*w+x1]*fx)*fy;
    const lv = (v - p._lo) / (p._hi - p._lo);   // auto-levels stretch (identity when off)
    return clamp((lv - 0.5) * p.contrast + 0.5 + p.bright, 0, 1);
  }
  // coverage 0..1 of one ink at pixel (x,y) given its darkness t (0..1)
  function coverage(mode, x, y, t, cell, angleDeg, L, w, h, p, salt){
    const a = angleDeg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    if (mode === "grain"){
      const g = Math.max(1, cell * 0.35);
      const n = hash(Math.floor(x/g), Math.floor(y/g), p.seed, salt + 11);
      return clamp((t - n) * 6 + 0.5, 0, 1);
    }
    const u = (x*ca + y*sa) / cell, v = (-x*sa + y*ca) / cell;
    if (mode === "stripes"){
      const cv = Math.floor(v) + 0.5;                       // stripe centre row (rotated space)
      // sample tone at the centre of this stripe cell, back in image space
      const uc = u, vc = cv;
      const sx = (uc*ca - vc*sa) * cell, sy = (uc*sa + vc*ca) * cell;
      const tt = sampleInk(L, w, h, sx, sy, p, salt);
      const half = clamp(tt, 0, 1) * 0.5 * 1.0;
      const dist = Math.abs(v - cv);
      return clamp((half - dist) * cell + 0.5, 0, 1);
    }
    // halftone dots: tone sampled at the cell centre so each dot is uniform
    const cu = Math.floor(u) + 0.5, cv2 = Math.floor(v) + 0.5;
    const sx = (cu*ca - cv2*sa) * cell, sy = (cu*sa + cv2*ca) * cell;
    const tt = sampleInk(L, w, h, sx, sy, p, salt);
    const r = dotRadius(tt);
    const dist = Math.hypot(u - cu, v - cv2);
    return clamp((r - dist) * cell + 0.5, 0, 1);
  }
  // Dot radius for a wanted ink coverage t (0..1): inverts the exact area of a circle inside a unit cell,
  // including the corner overlap with neighbouring dots (r > 0.5). Table of 1025 entries.
  const RTAB = (() => {
    const N = 1024, tab = new Float32Array(N + 1), area = r => {
      if (r <= 0.5) return Math.PI * r * r;
      const seg = r*r*Math.acos(0.5/r) - 0.5*Math.sqrt(r*r - 0.25);
      return Math.PI * r * r - 4 * seg;
    };
    let r = 0;
    for (let i = 0; i <= N; i++){ const t = i / N; while (r < 0.7072 && area(r) < t) r += 0.0002; tab[i] = r; }
    return tab;
  })();
  const dotRadius = t => RTAB[Math.round(clamp(t, 0, 1) * 1024)];
  // ink darkness curves: A takes shadows only, B takes a broader range
  function inkDark(l, salt){ const d = 1 - l; return salt === 0 ? smooth(0.42, 1.0, d) : Math.pow(d, 0.8); }
  function sampleInk(L, w, h, x, y, p, salt){
    // x,y are already in the ink layer's own (offset-free) frame; the caller shifts the whole layer
    return inkDark(tone(L, w, h, x, y, p), salt);
  }
  /**
   * Render. src: {data,width,height} already resampled to the output size.
   * p: {inkA,inkB,paper (hex), onA,onB, mode, cellPx, angleA, angleB, contrast, bright, grain, offsetPx, offAngle, seed}
   * Returns Uint8ClampedArray RGBA of the same size.
   */
  function render(src, p){
    const w = src.width, h = src.height, L = luminance(src);
    const A = hexToRgb(p.inkA).map(c => c/255), B = hexToRgb(p.inkB).map(c => c/255), P = hexToRgb(p.paper).map(c => c/255);
    const lv = levels(L, p.autoLevels), oa = p.offAngle * Math.PI / 180, q = Object.assign({}, p, { _ox: Math.cos(oa)*p.offsetPx, _oy: Math.sin(oa)*p.offsetPx, _lo: lv.lo, _hi: lv.hi });
    render.lastFlat = lv.flat;
    const out = new Uint8ClampedArray(w*h*4), cell = Math.max(2, p.cellPx);
    for (let y = 0; y < h; y++){
      for (let x = 0; x < w; x++){
        let covA = 0, covB = 0;
        if (p.onA) covA = coverage(p.mode, x + 0.5, y + 0.5, inkDark(tone(L,w,h,x,y,q),0), cell, p.angleA, L, w, h, q, 0);
        if (p.onB) covB = coverage(p.mode, x + 0.5 - q._ox, y + 0.5 - q._oy, inkDark(tone(L,w,h,x-q._ox,y-q._oy,q),1), cell * (p.cellRatioB || 1), p.angleB, L, w, h, q, 1);
        if (p.grain > 0){
          // ink dropout speckle + fine paper tooth, seeded
          const n1 = hash(x, y, p.seed, 101), n2 = hash(x >> 1, y >> 1, p.seed, 202);
          covA *= 1 - p.grain * 0.9 * smooth(0.62, 0.98, n1 * 0.6 + n2 * 0.4);
          covB *= 1 - p.grain * 0.9 * smooth(0.62, 0.98, hash(x, y, p.seed, 303) * 0.6 + n2 * 0.4);
        }
        const i = (y*w + x) * 4;
        // multiply blend of two transparent inks on paper
        for (let c = 0; c < 3; c++){
          let v = P[c];
          v *= 1 - covA * (1 - A[c]);
          v *= 1 - covB * (1 - B[c]);
          if (p.grain > 0) v *= 1 - p.grain * 0.06 * hash(x, y, p.seed, 404);
          out[i+c] = v * 255;   // Uint8ClampedArray rounds to nearest itself
        }
        out[i+3] = 255;
      }
    }
    return out;
  }
  return { render, hexToRgb, hash, levels, luminance };
})();

const ISO=(x,w,h,p)=>{x.fillStyle=p.paper;x.fillRect(0,0,w,h);x.globalCompositeOperation='multiply';x.fillStyle=p.a;x.beginPath();x.arc(w*.42,h*.5,w*.26,0,7);x.fill();x.fillStyle=p.b;x.beginPath();x.arc(w*.6,h*.5,w*.26,0,7);x.fill();x.globalCompositeOperation='source-over'};
const PRESETS=BRAND_SETTINGS.presets.concat(GENERIC_PRESETS);
const state={inkA:'#0B0D10',inkB:'#A10700',paper:'#FFFFFF',onA:true,onB:true,mode:'halftone',cells:90,angleA:45,angleB:75,contrast:1,bright:0,auto:true,grain:.25,offset:.003,offAngle:30,seed:1234,paperOn:true,pal:'p0'};
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show});
const tabs=[
 {id:'inks',label:'Inks',sections:[
   {title:'Ink pairs',controls:[{type:'tiles',key:'pal',cols:4,items:PRESETS.map((p,i)=>({id:'p'+i,label:p.name,draw:(x,w,h)=>ISO(x,w,h,p)})),onPick:(it,S)=>{const p=PRESETS[+it.id.slice(1)];S.inkA=p.a;S.inkB=p.b;S.paper=p.paper}}]},
   {title:'Colours',controls:[{type:'color',key:'inkA',label:'Ink A (shadows)'},{type:'toggle',key:'onA',label:'Print ink A'},{type:'color',key:'inkB',label:'Ink B (mid tones)'},{type:'toggle',key:'onB',label:'Print ink B'},
     {type:'toggle',key:'paperOn',label:'Paper colour (off: the layers below show through the inks)'},{type:'color',key:'paper',label:'Paper',show:S=>S.paperOn}]}]},
 {id:'screen',label:'Screen',sections:[
   {title:'Screen',controls:[{type:'chips',key:'mode',items:[['Halftone dots','halftone'],['Lines','stripes'],['Grain','grain']]},sl('cells','Cells across',20,260,1),sl('angleA','Angle ink A',0,90,1),sl('angleB','Angle ink B',0,90,1)]},
   {title:'Tone',controls:[sl('contrast','Contrast',.4,2.5,.01),sl('bright','Brightness',-.5,.5,.01),{type:'toggle',key:'auto',label:'Auto levels'}]},
   {title:'Print',controls:[sl('grain','Ink grain',0,1,.01),sl('offset','Misregistration',0,.02,.0005),sl('offAngle','Misregistration direction',0,360,1),sl('seed','Seed',0,9999,1)]}]}];
let CK='',CC=null;
function render(c,W,H,S,t,input){const x=c.getContext('2d');if(!input){x.clearRect(0,0,W,H);return}
  const k=[input.sig||'',W,H,S.inkA,S.inkB,S.paper,S.onA,S.onB,S.mode,S.cells,S.angleA,S.angleB,S.contrast,S.bright,S.auto,S.grain,S.offset,S.offAngle,S.seed,S.paperOn].join('|');
  if(k!==CK||!CC||CC.width!==W||CC.height!==H){const s=document.createElement('canvas');s.width=W;s.height=H;const sx=s.getContext('2d',{willReadFrequently:true});sx.drawImage(input,0,0,W,H);
    const src=sx.getImageData(0,0,W,H),mn=Math.min(W,H),p={inkA:S.inkA,inkB:S.inkB,paper:S.paperOn?S.paper:'#FFFFFF',onA:S.onA,onB:S.onB,mode:S.mode,cellPx:Math.max(2,mn/S.cells),angleA:S.angleA,angleB:S.angleB,
      autoLevels:S.auto,contrast:S.contrast,bright:S.bright,grain:S.grain,offsetPx:S.offset*mn,offAngle:S.offAngle,seed:S.seed|0};
    const out=RisoEngine.render(src,p);src.data.set(out);
    if(!S.paperOn){const d=src.data;for(let i=0;i<d.length;i+=4){const a=255-Math.min(d[i],d[i+1],d[i+2]);d[i+3]=a;if(a>0)for(let q=0;q<3;q++)d[i+q]=255-(255-d[i+q])*255/a}}  /* white paper becomes clear: un-mix the inks from white */
    sx.putImageData(src,0,0);CC=s;CK=k}
  x.clearRect(0,0,W,H);x.drawImage(CC,0,0)}
const TOOL={state,tabs,pose:['cells','angleA','angleB','contrast','bright','grain','offset'],render,
  motions:[['Misregister',(c,D,mk)=>[mk(0,{offset:0}),mk(D/2,{offset:.012}),mk(D,{offset:0})]],['Screen in',(c,D,mk)=>[mk(0,{cells:24}),mk(D,{cells:c.cells||90})]]]};
return {TOOL,PRESETS,ISO};
})(PX('rs'));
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

/* Phase 2: print treatments and procedural graphics. No external dependencies. */
const FX3=(()=>{
const state={kind:'photocopy',ink:'#101113',paper:'#f1f0ec',accent:'#a10700',amount:.8,scale:30,angle:0,seed:42,phase:0,weight:.65,warp:.35,contrast:1.4,threshold:.5,count:24,transparent:false,progress:.65,spacing:.65,turn:45};
const modes=[['Photocopy','photocopy'],['Thermal print','thermal'],['Distressed ink','distress'],['Ink bleed','bleed'],['Atkinson dither','atkinson'],['Floyd–Steinberg','floyd'],['Dot screen','dots'],['Line screen','lines'],['Crosshatch','crosshatch'],['Dot field','dotfield'],['Checkerboard','checker'],['Triangle tiles','triangles'],['Hexagonal tiles','hex'],['Truchet arcs','truchet'],['Fading bowties','bowties'],['Voronoi cells','voronoi'],['Wave ribbons','ribbons'],['Perspective rays','rays'],['Contour waves','contours'],['Radial flower','flower'],['Optical tunnel','tunnel'],['Moiré','moire'],['Houndstooth','hound'],['Eight-point rosettes','rosette'],['Diamond lattice','diamond'],['Scallop tiles','scallop'],['Spiral ribbons','spiralribbon'],['Twisted bands','twisted'],['Wave grid','wavegrid'],['Logo grid','logogrid'],['Logo spiral','logospiral'],['Progressive scale','progressive'],['Radial logo array','logoarray'],['Perspective array','perspective'],['Organic blobs','blobs']];
const repeats=new Set(['logogrid','logospiral','progressive','logoarray','perspective']);
const lines=new Set(['ribbons','rays','contours','flower','tunnel','moire','spiralribbon','twisted','wavegrid']);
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
function pattern(q,W,H,s,input){
 const k=s.kind,m=Math.min(W,H),step=m/Math.max(2,Math.min(60,s.scale)),n=Math.min(100,Math.max(3,Math.round(s.count))),phase=s.phase*2*Math.PI;
 if(!s.transparent){q.fillStyle=s.paper;q.fillRect(0,0,W,H)}
 q.save();q.translate(W/2,H/2);q.rotate(s.angle*Math.PI/180);q.globalAlpha=s.amount;
 const R=Math.hypot(W,H)/2,g=q.createLinearGradient(-R,-R,R,R);g.addColorStop(0,s.ink);g.addColorStop(.5,s.accent);g.addColorStop(1,s.ink);
 q.strokeStyle=g;q.fillStyle=g;q.lineWidth=Math.max(.5,step*s.weight*.2);
 if(repeats.has(k)){
  if(!input){q.restore();return}const n=Math.max(3,Math.min(64,Math.round(s.count))),cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols),size=m/cols*Math.max(.15,s.weight),gap=m*s.spacing,ar=input.width/Math.max(1,input.height);
  for(let i=0;i<n;i++){const f=i/Math.max(1,n-1),u=i%cols,v=Math.floor(i/cols);let x=(u-(cols-1)/2)*gap/cols,y=(v-(rows-1)/2)*gap/rows,z=1,a=0;
   if(k==='logospiral'){const th=f*4*Math.PI+phase;x=Math.cos(th)*f*gap*.5;y=Math.sin(th)*f*gap*.5;a=th;z=.45+.55*f}
   else if(k==='logoarray'){const th=f*2*Math.PI*n/(n+1)+phase;x=Math.cos(th)*gap*.4;y=Math.sin(th)*gap*.4;a=th}
   else if(k==='progressive'){x=(f-.5)*gap;y=Math.sin(f*Math.PI+phase)*m*s.warp*.2;z=.2+f*(.8+s.progress);a=f*s.turn*Math.PI/180}
   else if(k==='perspective'){x=(u-(cols-1)/2)*gap/cols*(.3+.7*v/Math.max(1,rows-1));y=(v/Math.max(1,rows-1)-.5)*gap;z=.3+.7*v/Math.max(1,rows-1)}
   q.save();q.translate(x,y);q.rotate(a+f*s.turn*Math.PI/180);q.scale(z,z);q.globalAlpha=s.amount*(1-s.progress*.5*(1-f));const w=ar>=1?size:size*ar,h=ar>=1?size/ar:size;q.drawImage(input,-w/2,-h/2,w,h);q.restore()
  }
 }else if(k==='blobs'){
  for(let i=0;i<n;i++){const a=rand(i,0,s.seed)*Math.PI*2+phase,d=rand(i,1,s.seed)*R*.75,r=m*(.025+rand(i,2,s.seed)*.12)*s.weight;let x=Math.cos(a)*d,y=Math.sin(a)*d;q.beginPath();for(let j=0;j<=32;j++){const a=j/32*Math.PI*2,rr=r*(1+s.warp*.45*Math.sin(a*3+i)+s.warp*.25*Math.cos(a*5+phase));j?q.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr):q.moveTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}q.closePath();q.fill()}
 }else if(lines.has(k)){
  for(let i=0;i<n;i++){const f=i/(n-1),off=(f-.5)*R*1.5;q.beginPath();
   if(k==='ribbons'||k==='contours'||k==='moire'){for(let j=0;j<=100;j++){let x=-R+2*R*j/100,y=off+Math.sin(x/R*Math.PI*(k==='moire'?3:1)+phase+(k==='contours'?f*2:f*5))*R*s.warp*.55;if(j===0)q.moveTo(x,y);else q.lineTo(x,y)}}
   else if(k==='spiralribbon'){for(let j=0;j<=120;j++){const u=j/120,a=u*Math.PI*4+phase+f*2*Math.PI,rr=R*u*(.6+.4*s.warp);j?q.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):q.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}}
   else if(k==='twisted'||k==='wavegrid'){for(let j=0;j<=80;j++){const u=j/80,x=(u-.5)*2*R,y=off+Math.sin(u*Math.PI*4+phase+f*6)*R*s.warp*(k==='twisted'?.4:.2);j?q.lineTo(x,y):q.moveTo(x,y)}}
   else if(k==='rays'){q.moveTo(Math.cos(phase)*R*s.warp,Math.sin(phase)*R*s.warp);q.lineTo(Math.cos(f*2*Math.PI)*R*1.5,Math.sin(f*2*Math.PI)*R*1.5)}
   else if(k==='flower'){let z=f*2*Math.PI+phase;for(let j=0;j<=80;j++){let a=j/80*2*Math.PI,rad=R*.45*(1+s.warp*Math.cos(4*a+z));let x=rad*Math.cos(a+z),y=rad*Math.sin(a+z);if(!j)q.moveTo(x,y);else q.lineTo(x,y)}}
   else {let rad=R*(.04+f*.96);q.ellipse(Math.sin(phase+f*2)*R*s.warp*.3,Math.cos(phase+f*2)*R*s.warp*.3,rad,rad*(.5+s.weight*.5),f*s.warp*Math.PI,0,2*Math.PI)}
   q.lineWidth=Math.max(.5,m/n*s.weight*(k==='ribbons'?.55:.16));q.stroke();
  }
  if(k==='wavegrid'){q.rotate(Math.PI/2);for(let i=0;i<n;i++){const off=(i/(n-1)-.5)*R*1.5;q.beginPath();for(let j=0;j<=80;j++){let u=j/80,x=(u-.5)*2*R,y=off+Math.sin(u*Math.PI*4+phase+i/n*6)*R*s.warp*.2;j?q.lineTo(x,y):q.moveTo(x,y)}q.stroke()}}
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
   else if(k==='hound'){if((i+j)%2===0){q.fillRect(-step/2,-step/2,step,step);q.beginPath();q.moveTo(step/2,-step/2);q.lineTo(step/2,step/2);q.lineTo(step,step/2);q.closePath();q.fill()}}
   else if(k==='rosette'){q.lineWidth=Math.max(.5,step*s.weight*.08);for(let z=0;z<16;z++){const a=z*Math.PI/8,rad=step*(z%2?.22:.5);z?q.lineTo(Math.cos(a)*rad,Math.sin(a)*rad):q.moveTo(Math.cos(a)*rad,Math.sin(a)*rad)}q.closePath();q.stroke();q.beginPath();q.rect(-step*.22,-step*.22,step*.44,step*.44);q.stroke()}
   else if(k==='diamond'){q.rotate(Math.PI/4);q.strokeRect(-sz*.5,-sz*.5,sz,sz)}
   else if(k==='scallop'){q.translate(j%2*step/2,0);q.arc(0,0,step*.5,Math.PI,2*Math.PI);q.stroke()}
   else if(k==='bowties'){q.moveTo(-sz/2,-sz/2);q.lineTo(sz/2,sz/2);q.lineTo(sz/2,-sz/2);q.lineTo(-sz/2,sz/2);q.closePath();q.fill()}
   q.restore();
  }
 }
 q.restore();
}
function render(c,W,H,s,t,input){s=Object.assign({},state,s);const isPrint=printKinds.has(s.kind),usesInput=isPrint||repeats.has(s.kind);if(usesInput&&!input)return;const key=(!usesInput||input.sig!=null)?JSON.stringify([usesInput?input.sig:null,W,H,s.kind,s.ink,s.paper,s.accent,s.amount,s.scale,s.angle,s.seed,s.phase,s.weight,s.warp,s.contrast,s.threshold,s.count,s.transparent,s.progress,s.spacing,s.turn]):'';const x=c.getContext('2d');if(key&&key===ck&&cached){x.drawImage(cached,0,0);return}const out=document.createElement('canvas');out.width=W;out.height=H;const q=out.getContext('2d',{willReadFrequently:isPrint});if(isPrint)print(q,W,H,s,input);else pattern(q,W,H,s,input);x.drawImage(out,0,0);cached=out;ck=key}
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show}),pr=s=>printKinds.has(s.kind),gp=s=>!pr(s),ribbon=s=>lines.has(s.kind)||repeats.has(s.kind)||s.kind==='blobs';
const tabs=[{id:'effect',label:'Technique',sections:[{title:'Technique',controls:[{type:'chips',key:'kind',items:modes},sl('amount','Strength',0,1,.01),sl('scale','Cells across',4,180,1,s=>!ribbon(s)&&s.kind!=='voronoi'),sl('scale','Cells across',4,35,1,s=>s.kind==='voronoi'),sl('weight','Weight',.05,1,.01),sl('angle','Angle',0,360,1),sl('seed','Seed',0,9999,1),sl('contrast','Contrast',.5,3,.01,pr),sl('threshold','Threshold',0,1,.01,pr),sl('warp','Variation / curvature',0,1,.01,gp),sl('count','Line count',3,100,1,ribbon),sl('phase','Phase',0,1,.01,ribbon),sl('progress','Progression',0,1,.01,s=>repeats.has(s.kind)),sl('spacing','Spacing',.1,1.5,.01,s=>repeats.has(s.kind)),sl('turn','Progressive rotation',-360,360,1,s=>repeats.has(s.kind))]},{title:'Palette',controls:[{type:'color',key:'ink',label:'Ink / primary'},{type:'color',key:'accent',label:'Accent',show:gp},{type:'color',key:'paper',label:'Paper / background'},{type:'toggle',key:'transparent',label:'Transparent paper / background'}]}]}];
function techniqueControl(modes){return {type:'html',mount(host,st,api){const row=document.createElement('label'),label=document.createElement('span'),select=document.createElement('select');row.className='suite-technique-picker';label.textContent='Technique';select.setAttribute('aria-label','Technique');for(const [name,id] of modes){const o=document.createElement('option');o.value=id;o.textContent=name;select.append(o)}row.append(label,select);host.append(row);select.onchange=()=>{st.kind=select.value;api.changed('kind')};return {sync(){select.value=st.kind}}}}}

const fx3Keys={
 amount:modes.map(m=>m[1]),scale:modes.filter(m=>!lines.has(m[1])&&!repeats.has(m[1])&&m[1]!=='blobs').map(m=>m[1]),
 weight:'distress thermal bleed dots lines crosshatch photocopy dotfield triangles hex truchet bowties hound rosette diamond scallop ribbons rays contours flower tunnel moire spiralribbon twisted wavegrid logogrid logospiral progressive logoarray perspective blobs'.split(' '),
 angle:modes.filter(m=>!['atkinson','floyd','photocopy','thermal','distress','bleed'].includes(m[1])).map(m=>m[1]),
 seed:'photocopy thermal distress voronoi truchet blobs'.split(' '),contrast:modes.slice(0,9).map(m=>m[1]),threshold:['thermal','atkinson','floyd'],
 warp:'voronoi bowties dotfield triangles hex truchet hound rosette diamond scallop ribbons rays contours flower tunnel moire spiralribbon twisted wavegrid progressive blobs'.split(' '),
 count:modes.filter(m=>ribbon({kind:m[1]})).map(m=>m[1]),
 phase:'ribbons rays contours flower tunnel moire spiralribbon twisted wavegrid logospiral progressive logoarray blobs'.split(' '),
 progress:[...repeats],spacing:[...repeats],turn:[...repeats]
};
const modeHas=(kind,key)=>!!fx3Keys[key]?.includes(kind);
const vis=(key,filter=()=>true)=>s=>modeHas(s.kind,key)&&filter(s);
const colorVisible=s=>!repeats.has(s.kind);
tabs[0].sections=[
 {title:'Technique',controls:[techniqueControl(modes),sl('amount','Effect strength',0,1,.01,pr),sl('amount','Pattern / artwork opacity',0,1,.01,s=>!pr(s)),sl('scale','Cells across',4,180,1,vis('scale',s=>s.kind!=='voronoi')),sl('scale','Cells across',4,35,1,vis('scale',s=>s.kind==='voronoi')),sl('weight','Weight / size',.05,1,.01,vis('weight')),sl('count','Number of elements',3,100,1,vis('count')),sl('contrast','Contrast',.5,3,.01,vis('contrast')),sl('threshold','Threshold',0,1,.01,vis('threshold')),sl('warp','Curvature / variation',0,1,.01,vis('warp')),sl('spacing','Spacing',.1,1.5,.01,vis('spacing'))]},
 {title:'Color & background',controls:[{type:'color',key:'ink',label:'Ink / primary',show:colorVisible},{type:'color',key:'accent',label:'Accent',show:s=>!pr(s)&&colorVisible(s)},{type:'color',key:'paper',label:'Paper / background',show:s=>!s.transparent||pr(s)},{type:'toggle',key:'transparent',label:'Transparent background'}]},
 {title:'Direction & variation',fold:true,show:s=>['angle','seed','phase','progress','turn'].some(k=>modeHas(s.kind,k)),controls:[sl('angle','Angle (°)',0,360,1,vis('angle')),sl('phase','Phase (cycle)',0,1,.01,vis('phase')),sl('seed','Random seed',0,9999,1,vis('seed')),sl('progress','Progression',0,1,.01,vis('progress')),sl('turn','Progressive rotation (°)',-360,360,1,vis('turn'))]}
];

return {modeHas,TOOL:{state,tabs,pose:['amount','weight','angle','phase','warp','contrast','threshold','progress','spacing','turn','scale'],render},modes,printKinds};
})();

/* ===== GALVURE Lab app: engine registry and extra library entries (read by the Halftone library) ===== */
ENGX.gg={T:GGX.TOOL,name:'Gradient'};
ENGX.bp={T:BPX.TOOL,name:'Line art',ownMask:true};
ENGX.cg={T:CGX.TOOL,name:'Construction',over:s=>s.from!=='below'};
ENGX.io={T:IOX.TOOL,name:'End card',over:s=>s.src!=='below'};
ENGX.lc={T:LCX.TOOL,name:'Liquid chrome',over:s=>s.src!=='below',three:true};
ENGX.ci={T:CIX.TOOL,name:'3D icons',over:true,three:true};
ENGX.ms={T:MSX.TOOL,name:'Mockup',over:s=>s.art!=='below',three:true};
ENGX.rs={T:RSX.TOOL,name:'Riso'};
ENGX.foil={T:FOILE.TOOL,name:'3D foil',over:true,three:true};
/* preview of one look of an engine on a library tile, with the layers below as input */
function engPreview(id,apply,look){return(cv,St,t,inp)=>{const w=cv.width,h=cv.height,x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';
  x.clearRect(0,0,w,h);x.fillStyle=St.bg==='none'?'#1E232B':(St.bgc||'#1E232B');x.fillRect(0,0,w,h);
  const sub=jclone(St[id]||TOOL.state[id]);apply(sub);if(look)look(sub);const st={[id]:sub,mask:maskDefault(),_top:false};
  try{const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;engRender(id,tmp,w,h,st,t,inp);x.drawImage(tmp,0,0)}catch(e){console.error('preview failed',id,e)}}}
function engUse(id,look,apply){return St=>{St.fx=id;if(!St[id])St[id]=jclone(TOOL.state[id]);apply(St[id]);St.look=look}}
const LABX={cats:[{name:'Gradients'},{name:'Line art'},{name:'Riso'},{name:'Construction'},{name:'End cards'},{name:'3D foil',three:true},{name:'3D shapes',three:true},{name:'3D chrome',three:true},{name:'3D icons',three:true},{name:'3D mockups',three:true}],items:[]};
GGX.GGPRE.forEach(r=>{const ap=s=>GGX.ggApplyPre(s,r[0]);LABX.items.push({id:'gg-'+r[0],cat:'Gradients',name:r[1],fx:'gg',apply:engUse('gg','gg-'+r[0],ap),preview:engPreview('gg',ap)})});
BPX.LOOKS.forEach(L=>{const ap=s=>{const keep={paper:s.paper,keep:s.keep};Object.assign(s,jclone(BPX.BASE),jclone(L[2]),keep);delete s.bg;s.lookId=L[0]};
  LABX.items.push({id:'bp-'+L[0],cat:'Line art',name:L[1],fx:'bp',apply:engUse('bp','bp-'+L[0],ap),preview:engPreview('bp',ap)})});
CGX.LOOKS.forEach(L=>{const ap=s=>{Object.assign(s,jclone(L[2]));delete s.bg;s.look=L[0]};
  LABX.items.push({id:'cg-'+L[0],cat:'Construction',name:L[1],fx:'cg',apply:engUse('cg','cg-'+L[0],ap),preview:engPreview('cg',ap)})});
IOX.LOOKS.forEach(L=>{const ap=s=>{const p=jclone(L[2]);delete p.bg;delete p.bgc;Object.assign(s,p);if(!('cont' in p))s.cont='none';if(!('keep' in p))s.keep=0;if(!('flow' in p))s.flow=0;s.look=L[0]};
  LABX.items.push({id:'io-'+L[0],cat:'End cards',name:L[1],fx:'io',apply:engUse('io','io-'+L[0],ap),preview:engPreview('io',ap,s=>{s.still=true})})});
LCX.LOOKS.forEach(L=>{const ap=s=>{LCX.lcApplyLook(s,L.id);s.look=L.id};
  LABX.items.push({id:'lc-'+L.id,cat:'3D chrome',name:L.name,fx:'lc',three:true,apply:engUse('lc','lc-'+L.id,ap),preview:engPreview('lc',ap,s=>{if(s.src==='below')s.src='text'})})});
CIX.STARTERS.forEach(([n,ids])=>{const id='ci-'+n.toLowerCase().replace(/[^a-z0-9]+/g,'-'),ap=s=>{s.set=ids.slice();s.sel=0};
  LABX.items.push({id,cat:'3D icons',name:n,fx:'ci',three:true,apply:engUse('ci',id,ap),preview:engPreview('ci',ap)})});
MSX.OBJS.forEach(k=>{const ap=s=>{MSX.pickObj(s,k);s.obj=k};
  LABX.items.push({id:'ms-'+k,cat:'3D mockups',name:MSX.MX.OBJ[k].name,fx:'ms',three:true,apply:engUse('ms','ms-'+k,ap),preview:engPreview('ms',ap)})});
RSX.PRESETS.forEach((pr,i)=>{const ap=s=>{s.inkA=pr.a;s.inkB=pr.b;s.paper=pr.paper;s.pal='p'+i};
  LABX.items.push({id:'rs-'+i,cat:'Riso',name:pr.name,fx:'rs',apply:engUse('rs','rs-'+i,ap),preview:engPreview('rs',ap)})});
FOILE.FX.MATS.forEach(m=>{const ap=s=>{s.mat=m.id;s.gradOn=0;FOILE.FX.applyMat(s)};
  LABX.items.push({id:'foil-'+m.id,cat:'3D foil',name:m.name,fx:'foil',three:true,apply:engUse('foil','foil-'+m.id,ap),preview:engPreview('foil',ap,s=>{s.where=0;s.useBelow=false})})});
FOILE.FX.SHAPES.filter(s=>s.id!=='cut').forEach(sh=>{const ap=s=>{s.shape=sh.id};
  LABX.items.push({id:'shape-'+sh.id,cat:'3D shapes',name:sh.name,fx:'foil',three:true,apply:engUse('foil','shape-'+sh.id,ap),preview:engPreview('foil',ap,s=>{s.where=0;s.useBelow=false;s.yaw=-28;s.pitch=14})})});

ENGX.fx2={T:FX2.TOOL,name:'Image treatment'};
LABX.cats.push({name:'Image treatments'},{name:'Distortion & repetition'},{name:'Color adjustments'},{name:'Surface & light'});
for(const cat of new Set(FX2.extra.map(e=>e[2])))if(!LABX.cats.some(c=>c.name===cat))LABX.cats.push({name:cat});
FX2.modes.forEach(([name,kind],i)=>{const id='fx2-'+kind,ap=s=>Object.assign(s,jclone(FX2.TOOL.state),{kind,...(kind==='colorcorrect'?{saturation:1,brightness:.08,contrast:1.15}:{}),levels:kind==='posterize'?4:kind==='kaleido'?8:kind==='radial'?6:kind==='repeat'?5:4,scale:FX2.filtrModes.some(e=>e[1]===kind)?12:FX2.batch8.some(e=>e[1]===kind&&e[2]==='Advanced dithering')?160:FX2.extra.some(e=>e[1]===kind)?48:['grain','paper','dust','random'].includes(kind)?300:kind==='bayer'?180:kind==='pixel'?30:80});LABX.items.push({id,cat:FX2.extra.find(e=>e[1]===kind)?.[2]||(i<10?'Image treatments':i<16?'Distortion & repetition':i<21?'Color adjustments':i<27?'Surface & light':'Distortion & repetition'),name,fx:'fx2',apply:engUse('fx2',id,ap),preview:engPreview('fx2',ap)})});

ENGX.fx3={T:FX3.TOOL,name:'Print & procedural graphics'};
LABX.cats.push({name:'Print treatments'},{name:'Procedural patterns'},{name:'Ribbons & line systems'},{name:'Artwork repetition'});
FX3.modes.forEach(([name,kind],i)=>{const id='fx3-'+kind,ap=s=>Object.assign(s,jclone(FX3.TOOL.state),{kind,scale:i<9?120:i===15?12:18,count:kind==='flower'?12:i>=29&&i<=33?16:32,transparent:i>=29&&i<=33});LABX.items.push({id,cat:i<9?'Print treatments':i<16||i>=22&&i<=25||kind==='blobs'?'Procedural patterns':i>=29&&i<=33?'Artwork repetition':'Ribbons & line systems',name,fx:'fx3',apply:engUse('fx3',id,ap),preview:engPreview('fx3',ap)})});

const HT=(function(){
/* ===== 10-core: samples, source handling, object cut-out, stamp ===== */
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const hash3=(a,b,c)=>{let h=(a*374761393+b*668265263+c*2147483647)|0;h=(h^(h>>>13))*1274126177|0;h^=h>>>16;return (h>>>0)/4294967296};
const frac1=v=>((v%1)+1)%1;
let SW=2,SH=2,LUM=null,RGB=null,ALPHA=null,MED=null,SRC=null,DIRTY=true,LASTKEY='';
const SRCCV=document.createElement('canvas'),OBJCV=document.createElement('canvas');let OBJIMG=null,OBJKEY='';
const RN={thumb:false};   /* render flags: thumb = library preview, no input side effects */
function leaf(x,cx,cy,len,ang,col){x.save();x.translate(cx,cy);x.rotate(ang);x.fillStyle=col;x.beginPath();x.ellipse(len/2,0,len/2,len*.2,0,0,TAU);x.fill();x.restore()}
const SAMPLES={
  sphere(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const g=x.createRadialGradient(w*.38,h*.34,w*.02,w*.5,h*.5,w*.46);g.addColorStop(0,'#fff');g.addColorStop(.55,'#8a8a8a');g.addColorStop(1,'#000');x.fillStyle=g;x.beginPath();x.arc(w/2,h/2,w*.44,0,7);x.fill()},
  ramp(x,w,h){const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#000');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,w,h)},
  type(x,w,h){x.fillStyle='#000';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff');g.addColorStop(1,'#555');x.fillStyle=g;x.font='700 '+Math.round(w*.62)+'px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('G',w/2,h*.54)},
  card(x,w,h){const g=x.createRadialGradient(w*.5,h*.5,w*.05,w*.5,h*.5,w*.7);g.addColorStop(0,'#d8d8d8');g.addColorStop(1,'#303030');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle='#fff';x.beginPath();const X=w*.18,Y=h*.3,Wd=w*.64,Ht=h*.4,r=w*.03;x.moveTo(X+r,Y);x.arcTo(X+Wd,Y,X+Wd,Y+Ht,r);x.arcTo(X+Wd,Y+Ht,X,Y+Ht,r);x.arcTo(X,Y+Ht,X,Y,r);x.arcTo(X,Y,X+Wd,Y,r);x.fill();
    x.fillStyle='#111';x.font='700 '+Math.round(w*.075)+'px Archivo,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GALVURE',w/2,h*.45);x.font='400 '+Math.round(w*.04)+'px Archivo,sans-serif';x.fillText('stays sharp inside the card',w/2,h*.56)},
  /* an original colourful flower (drawn in code) so colour-based looks have something to work on */
  bloom(x,w,h){let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1d1226');g.addColorStop(1,'#07050a');x.fillStyle=g;x.fillRect(0,0,w,h);
    g=x.createRadialGradient(w*.5,h*.4,10,w*.5,h*.4,w*.5);g.addColorStop(0,'rgba(255,140,100,.28)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='#2c6b3d';x.lineWidth=w*.024;x.lineCap='round';x.beginPath();x.moveTo(w*.5,h*.46);x.bezierCurveTo(w*.45,h*.68,w*.57,h*.82,w*.5,h*1.0);x.stroke();
    leaf(x,w*.52,h*.76,w*.24,-.55,'#1f5a35');leaf(x,w*.49,h*.86,w*.22,Math.PI+.55,'#2c6b3d');
    const cx=w*.5,cy=h*.4;for(let ring=0;ring<2;ring++)for(let i=0;i<7;i++){const a=(i+ring*.5)/7*TAU-Math.PI/2;x.save();x.translate(cx,cy);x.rotate(a);const len=w*(ring?.22:.31),wid=w*(ring?.07:.1);
      const pg=x.createLinearGradient(0,0,0,-len);pg.addColorStop(0,ring?'#6a0f3a':'#8a1450');pg.addColorStop(.45,ring?'#c43a78':'#d4558c');pg.addColorStop(1,ring?'#f3a6c6':'#ffd0e2');x.fillStyle=pg;
      x.beginPath();x.moveTo(0,0);x.bezierCurveTo(wid*1.5,-len*.25,wid*1.2,-len*.85,0,-len);x.bezierCurveTo(-wid*1.2,-len*.85,-wid*1.5,-len*.25,0,0);x.fill();
      x.strokeStyle='rgba(60,0,30,.45)';x.lineWidth=w*.003;x.stroke();for(let v=-1;v<=1;v++){x.beginPath();x.moveTo(0,-len*.08);x.quadraticCurveTo(v*wid*.7,-len*.5,v*wid*.35,-len*.9);x.stroke()}x.restore()}
    x.fillStyle='#e8a92c';x.beginPath();x.arc(cx,cy,w*.04,0,TAU);x.fill();x.strokeStyle='#f6d58a';x.lineWidth=w*.004;for(let i=0;i<14;i++){const a=i/14*TAU;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*w*.1,cy+Math.sin(a)*w*.1);x.stroke();x.fillStyle='#fff3c9';x.beginPath();x.arc(cx+Math.cos(a)*w*.1,cy+Math.sin(a)*w*.1,w*.008,0,TAU);x.fill()}}
};
async function setSource(id){if(id==='own')return;stopCam();if(MED&&MED.kind==='video')MED.el.pause();MED=null;const c=document.createElement('canvas');c.width=c.height=800;SAMPLES[id](c.getContext('2d'),800,800);SRC=c;DIRTY=true}
/* webcam as a media object: same shape the shell's MEDIA.load returns, kind 'cam' */
let CAMSTREAM=null;
function stopCam(){if(CAMSTREAM){CAMSTREAM.getTracks().forEach(t=>t.stop());CAMSTREAM=null}if(MED&&MED.kind==='cam'){MED.el.srcObject=null;MED=null}}
async function startCam(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('This browser has no camera access here. Open the tool from https or a file, in Chrome, Edge, Safari or Firefox.');
  stopCam();const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});CAMSTREAM=st;
  const v=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=st;await v.play();
  await new Promise((res,rej)=>{if(v.videoWidth)return res();const to=setTimeout(()=>rej(new Error('The camera gave no picture.')),6000);v.onloadedmetadata=()=>{clearTimeout(to);res()}});
  if(MED&&MED.kind==='video')MED.el.pause();MED={kind:'cam',el:v,at:()=>v,name:'Webcam',dur:0,pages:1};SRC=null;DIRTY=true;return MED}
/* copy the current frame into SRCCV (<=640 px, optionally mirrored) and read tone, colour and alpha */
function feed(S,t,input){const d=input||(MED?MED.at(t):SRC);if(!d)return false;const live=!input&&MED&&(MED.kind==='video'||MED.kind==='cam');
  const key=input?'c'+input.sig:MED?(live?'v'+(d.currentTime||0).toFixed(3):MED.kind==='anim'?'a'+t.toFixed(2):'i'+MED.name):'s'+S.src;const fk=key+(!input&&S.flip?'F':'');
  if(!DIRTY&&fk===LASTKEY&&LUM)return true;
  const sw=d.videoWidth||d.naturalWidth||d.width,sh=d.videoHeight||d.naturalHeight||d.height;if(!sw||!sh)return !!LUM;const k=Math.min(1,640/Math.max(sw,sh));SW=Math.max(2,Math.round(sw*k));SH=Math.max(2,Math.round(sh*k));
  if(SRCCV.width!==SW||SRCCV.height!==SH){SRCCV.width=SW;SRCCV.height=SH}const x=SRCCV.getContext('2d',{willReadFrequently:true});x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,SW,SH);
  if(S.flip&&!input){x.translate(SW,0);x.scale(-1,1)}x.drawImage(d,0,0,SW,SH);x.setTransform(1,0,0,1,0,0);
  const px=x.getImageData(0,0,SW,SH).data;RGB=px;if(!LUM||LUM.length!==SW*SH){LUM=new Float32Array(SW*SH);ALPHA=new Float32Array(SW*SH)}
  for(let i=0;i<SW*SH;i++){const a=px[i*4+3]/255;ALPHA[i]=a;LUM[i]=((.2126*px[i*4]+.7152*px[i*4+1]+.0722*px[i*4+2])/255)*a}
  LASTKEY=fk;DIRTY=false;OBJKEY='';BASEC.clear();return true}
/* object cut-out: the picture's own transparency, otherwise the background removed by flood fill from the edges */
function objectMask(S){const key=LASTKEY+'|'+S.tol+'|'+SW+'x'+SH;if(key===OBJKEY&&OBJIMG)return OBJIMG;OBJKEY=key;
  let tr=0;for(let i=0;i<SW*SH;i+=7)if(ALPHA[i]<.5)tr++;const out=new ImageData(SW,SH),o=out.data,N=SW*SH;
  if(tr>N/7*.02){for(let i=0;i<N;i++){o[i*4]=o[i*4+1]=o[i*4+2]=255;o[i*4+3]=Math.round(ALPHA[i]*255)}}
  else{const cs=[[0,0],[SW-1,0],[0,SH-1],[SW-1,SH-1]].map(([a,b])=>{const i=(b*SW+a)*4;return[RGB[i],RGB[i+1],RGB[i+2]]});const bg=[0,1,2].map(q=>cs.reduce((s,c)=>s+c[q],0)/4);const tol=S.tol*255*1.2;
    const isBg=i=>Math.max(Math.abs(RGB[i*4]-bg[0]),Math.abs(RGB[i*4+1]-bg[1]),Math.abs(RGB[i*4+2]-bg[2]))<=tol;const seen=new Uint8Array(N),q=new Int32Array(N);let h=0,tl=0;
    const push=i=>{if(!seen[i]&&isBg(i)){seen[i]=1;q[tl++]=i}};for(let x=0;x<SW;x++){push(x);push((SH-1)*SW+x)}for(let y=0;y<SH;y++){push(y*SW);push(y*SW+SW-1)}
    while(h<tl){const i=q[h++],x=i%SW,y=(i/SW)|0;if(x>0)push(i-1);if(x<SW-1)push(i+1);if(y>0)push(i-SW);if(y<SH-1)push(i+SW)}
    for(let i=0;i<N;i++){o[i*4]=o[i*4+1]=o[i*4+2]=255;o[i*4+3]=seen[i]?0:255}}
  OBJIMG=out;return out}
let STAMP=null;async function loadStamp(src){const i=await new Promise((res,rej)=>{const q=new Image();q.onload=()=>res(q);q.onerror=rej;q.src=src});const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),k=Math.min(88/i.width,88/i.height);x.drawImage(i,(96-i.width*k)/2,(96-i.height*k)/2,i.width*k,i.height*k);
  const d=x.getImageData(0,0,96,96),p=d.data;let a=0;for(let q=3;q<p.length;q+=4)if(p[q]<250)a++;
  for(let q=0;q<p.length;q+=4){if(a<96*96*.05){p[q+3]=Math.round(255-(.2126*p[q]+.7152*p[q+1]+.0722*p[q+2]))*(p[q+3]/255)}p[q]=p[q+1]=p[q+2]=255}x.putImageData(d,0,0);STAMP=c;STAMPT.clear()}
const STAMPT=new Map();function tinted(col){let k=col;if(col[0]==='r'){const n=col.match(/\d+/g).map(v=>(+v>>5)<<5);k='rgb('+n.join(',')+')'}let c=STAMPT.get(k);if(!c){c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.drawImage(STAMP,0,0);x.globalCompositeOperation='source-in';x.fillStyle=k;x.fillRect(0,0,96,96);if(STAMPT.size>600)STAMPT.clear();STAMPT.set(k,c)}return c}
/* shaded pearl sprite (tinted per colour bucket) */
const PEARLT=new Map();function pearl(col){let k=col;if(col[0]==='r'){const n=col.match(/\d+/g).map(v=>(+v>>5)<<5);k='rgb('+n.join(',')+')'}let c=PEARLT.get(k);if(!c){c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=k;x.beginPath();x.arc(32,32,31,0,TAU);x.fill();
  let g=x.createRadialGradient(22,20,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.35,'rgba(255,255,255,.12)');g.addColorStop(.7,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(0,0,64,64);if(PEARLT.size>600)PEARLT.clear();PEARLT.set(k,c)}return c}
/* small LRU map for per-frame caches */
function lru(n){const m=new Map();return{get(k){const v=m.get(k);if(v!==undefined){m.delete(k);m.set(k,v)}return v},set(k,v){m.set(k,v);if(m.size>n)m.delete(m.keys().next().value)},clear(){m.clear()}}}

/* ===== 20-detect: MediaPipe (face, body, hands), no-AI regions and motion, track list ===== */
const BASEC=lru(8);
const DET={loading:'',m:{},ld:{},fs:null,res:{face:[],pose:[],hand:[]},key:null,busy:false,err:'',status:'',mFace:null,mBody:null,mHand:null,found:{face:0,pose:0,hand:0},ver:0};
const b64u8=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
async function mpLoad(kind){
  if(DET.m[kind])return DET.m[kind];if(DET.ld[kind])return DET.ld[kind];
  return DET.ld[kind]=(async()=>{
    try{await loadScript('lib/pako_inflate.min.js');await loadScript('lib/mp-vision.js');await loadScript('lib/mp-wasm.js');await loadScript('lib/mp-loader.js');await loadScript('lib/mp-'+kind+'.js')}
    catch(e){throw new Error('Detection files are missing next to the tool (lib/mp-*.js). '+(e&&e.message||''))}
    if(!DET.fs){const P=window.MPPACK;DET.fs={wasmLoaderPath:URL.createObjectURL(new Blob([pako.inflateRaw(b64u8(P.loader))],{type:'text/javascript'})),wasmBinaryPath:URL.createObjectURL(new Blob([pako.inflateRaw(b64u8(P.wasm))],{type:'application/wasm'}))};delete P.wasm;delete P.loader}
    const V=window.Vision,model=pako.inflateRaw(b64u8(window.MPPACK[kind]));delete window.MPPACK[kind];
    const base={modelAssetBuffer:model,delegate:'CPU'};let h;
    if(kind==='face')h=await V.FaceLandmarker.createFromOptions(DET.fs,{baseOptions:base,runningMode:'IMAGE',numFaces:4,outputFaceBlendshapes:false});
    else if(kind==='pose')h=await V.PoseLandmarker.createFromOptions(DET.fs,{baseOptions:base,runningMode:'IMAGE',numPoses:4,outputSegmentationMasks:false});
    else h=await V.HandLandmarker.createFromOptions(DET.fs,{baseOptions:base,runningMode:'IMAGE',numHands:4});
    DET.m[kind]=h;return h})().catch(e=>{delete DET.ld[kind];throw e})}
const wantOne=S=>({face:!!S.dFace||S.apply==='face',pose:!!S.dBody||S.apply==='body'||S.apply==='notbody',hand:!!S.dHand||S.apply==='hand'});
/* with layers, the detectors run for every layer's needs at once */
const wantKinds=S=>{const lab=window.__lab,L=lab&&lab.states?lab.states():[S];const o={face:false,pose:false,hand:false};for(const s of L){const w=wantOne(s);o.face=o.face||w.face;o.pose=o.pose||w.pose;o.hand=o.hand||w.hand}return o};
const needML=S=>{const w=wantKinds(S);return w.face||w.pose||w.hand};
const FACE_OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const FACE_PARTS={'eye L':[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246],'eye R':[362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398],'mouth':[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185],'nose':[1,2,98,327,168,6,4,5]};
const BODY_PARTS={'head':[0,1,2,3,4,5,6,7,8,9,10],'torso':[11,12,23,24],'hand L':[15,17,19,21],'hand R':[16,18,20,22],'legs':[25,26,27,28,29,30,31,32]};
const bboxOf=(pts,ids,pad)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const i of ids){const p=pts[i];if(!p)continue;if(p.visibility!==undefined&&p.visibility<.3)continue;a=Math.min(a,p.x);b=Math.min(b,p.y);c=Math.max(c,p.x);d=Math.max(d,p.y)}if(a>c)return null;const w=c-a,h=d-b,px=Math.max(w*pad,.006),py=Math.max(h*pad,.006);return{u:a-px,v:b-py,w:w+2*px,h:h+2*py}};
const allIdx=n=>Array.from({length:n},(_,i)=>i);
function maskCv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
/* run the detectors on the current source frame; wait=true is used by exports so every frame is exact */
async function detectRun(S,wait){
  if(DET.busy){if(!wait)return;while(DET.busy)await new Promise(r=>setTimeout(r,12))}
  if(!LUM)return;const want=wantKinds(S);if(!want.face&&!want.pose&&!want.hand)return;
  const sig=LASTKEY+'|'+(want.face?'f':'')+(want.pose?'p':'')+(want.hand?'h':'');if(sig===DET.key)return;
  DET.busy=true;
  try{
    const hs={};for(const k of ['face','pose','hand'])if(want[k]){if(!DET.m[k])DET.loading='Loading the '+({face:'face',pose:'body',hand:'hand'}[k])+' model…';hs[k]=await mpLoad(k)}
    const sig2=LASTKEY+'|'+(want.face?'f':'')+(want.pose?'p':'')+(want.hand?'h':'');   /* the frame may have moved on while loading */
    const out={face:[],pose:[],hand:[]},w=SW,h=SH;DET.mFace=DET.mBody=DET.mHand=null;
    if(hs.face){const r=hs.face.detect(SRCCV);out.face=(r.faceLandmarks||[]).map(l=>l.map(p=>({x:p.x,y:p.y})))}
    if(hs.pose){const r=hs.pose.detect(SRCCV);out.pose=(r.landmarks||[]).map(l=>l.map(p=>({x:p.x,y:p.y,visibility:p.visibility})));
      /* body area from the joints: the pose model's own segmentation mask aborts the WASM module on some photos (tested), so the mask is drawn from landmarks */
      if(out.pose.length){const c=maskCv(w,h),x=c.getContext('2d');x.fillStyle=x.strokeStyle='#fff';x.lineCap=x.lineJoin='round';const V=window.Vision,C=V&&V.PoseLandmarker?V.PoseLandmarker.POSE_CONNECTIONS:[];
        for(const p of out.pose){const ok=i=>p[i]&&(p[i].visibility===undefined||p[i].visibility>.3),sd=ok(11)&&ok(12)?Math.hypot((p[11].x-p[12].x)*w,(p[11].y-p[12].y)*h):Math.min(w,h)*.18,bw=Math.max(sd*.5,6);
          x.lineWidth=bw;for(const cn of C){if(cn.start<11&&cn.end<11)continue;if(ok(cn.start)&&ok(cn.end)){x.beginPath();x.moveTo(p[cn.start].x*w,p[cn.start].y*h);x.lineTo(p[cn.end].x*w,p[cn.end].y*h);x.stroke()}}
          if(ok(11)&&ok(12)&&ok(23)&&ok(24)){x.beginPath();[11,12,24,23].forEach((i,q)=>q?x.lineTo(p[i].x*w,p[i].y*h):x.moveTo(p[i].x*w,p[i].y*h));x.closePath();x.fill();x.lineWidth=bw*.8;x.stroke()}
          const hi=[0,2,5,7,8].filter(ok);if(hi.length){const hx=hi.reduce((q,i)=>q+p[i].x,0)/hi.length*w,hy=hi.reduce((q,i)=>q+p[i].y,0)/hi.length*h;x.beginPath();x.ellipse(hx,hy,sd*.42,sd*.52,0,0,TAU);x.fill()}}
        DET.mBody=c}}
    if(hs.hand){const r=hs.hand.detect(SRCCV);out.hand=(r.landmarks||[]).map(l=>l.map(p=>({x:p.x,y:p.y})))}
    if(out.face.length){const c=maskCv(w,h),x=c.getContext('2d');x.fillStyle='#fff';for(const f of out.face){x.beginPath();FACE_OVAL.forEach((i,q)=>{const p=f[i];q?x.lineTo(p.x*w,p.y*h):x.moveTo(p.x*w,p.y*h)});x.closePath();x.fill()}DET.mFace=c}
    if(out.hand.length){const c=maskCv(w,h),x=c.getContext('2d');x.fillStyle='#fff';x.strokeStyle='#fff';x.lineJoin='round';x.lineWidth=Math.max(6,w*.025);for(const hd of out.hand){const idx=[0,1,5,9,13,17,4,8,12,16,20];const pts=idx.map(i=>hd[i]);const cx=pts.reduce((s,p)=>s+p.x,0)/pts.length,cy=pts.reduce((s,p)=>s+p.y,0)/pts.length;
        pts.sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));x.beginPath();pts.forEach((p,q)=>q?x.lineTo(p.x*w,p.y*h):x.moveTo(p.x*w,p.y*h));x.closePath();x.fill();x.stroke()}DET.mHand=c}
    DET.res=out;DET.key=sig2;DET.found={face:out.face.length,pose:out.pose.length,hand:out.hand.length};DET.ver++;DET.err='';DET.loading='';
    DET.status=['face','pose','hand'].filter(k=>want[k]).map(k=>({face:'faces',pose:'bodies',hand:'hands'}[k])+' '+DET.found[k]).join(' · ');
    const live=MED&&(MED.kind==='video'||MED.kind==='cam');if(!live&&!RN.thumb&&['face','pose','hand'].every(k=>!want[k]||!DET.found[k])&&PT.api)PT.api.say('Nothing was detected in this picture. Try a photo with a person, a video or the webcam.',1);
  }catch(e){DET.err=(e&&e.message)||String(e);DET.status='';DET.loading='';DET.key=LASTKEY+'|err'}
  finally{DET.busy=false}}
/* ---- regions without AI: strongest detail and edges ---- */
const SALC=lru(6);
function salient(n){const key=LASTKEY+'|'+n+'|'+SW+'x'+SH,hit=SALC.get(key);if(hit)return hit;
  const G=96,gw=SW>=SH?G:Math.max(8,Math.round(G*SW/SH)),gh=SH>=SW?G:Math.max(8,Math.round(G*SH/SW));const L=new Float32Array(gw*gh),E=new Float32Array(gw*gh),ES=new Float32Array(gw*gh);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const u0=Math.floor(x/gw*SW),v0=Math.floor(y/gh*SH),u1=Math.min(SW-1,Math.floor((x+1)/gw*SW)),v1=Math.min(SH-1,Math.floor((y+1)/gh*SH));L[y*gw+x]=(LUM[v0*SW+u0]+LUM[v0*SW+u1]+LUM[v1*SW+u0]+LUM[v1*SW+u1])/4}
  let mx=1e-6;for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++){const i=y*gw+x,a=L[i+1]-L[i-1],b=L[i+gw]-L[i-gw],e=Math.hypot(a,b);E[i]=e;if(e>mx)mx=e}
  for(let i=0;i<E.length;i++)E[i]/=mx;const R=3;
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let s=0,c=0;for(let j=-R;j<=R;j++){const yy=y+j;if(yy<0||yy>=gh)continue;for(let q=-R;q<=R;q++){const xx=x+q;if(xx<0||xx>=gw)continue;s+=E[yy*gw+xx];c++}}ES[y*gw+x]=s/c}
  const boxes=[],used=[],ex=Math.max(gw,gh)*.17;
  for(let it=0;it<n;it++){let bi=-1,bv=0;for(let i=0;i<ES.length;i++){if(ES[i]<=bv)continue;const x=i%gw,y=(i/gw)|0;let ok=true;for(const [ux,uy] of used)if(Math.hypot(ux-x,uy-y)<ex){ok=false;break}if(ok){bv=ES[i];bi=i}}
    if(bi<0||bv<.02)break;const px=bi%gw,py=(bi/gw)|0;used.push([px,py]);const win=Math.round(Math.max(gw,gh)*.12),thr=bv*.5;let x0=px,x1=px,y0=py,y1=py;
    for(let y=Math.max(0,py-win);y<=Math.min(gh-1,py+win);y++)for(let x=Math.max(0,px-win);x<=Math.min(gw-1,px+win);x++)if(ES[y*gw+x]>=thr){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    const mw=clamp(x1-x0+1,Math.round(gw*.06),Math.round(gw*.22)),mh=clamp(y1-y0+1,Math.round(gh*.06),Math.round(gh*.22));boxes.push({u:(px+.5-mw/2)/gw,v:(py+.5-mh/2)/gh,w:mw/gw,h:mh/gh,kind:'region',i:it})}
  /* feature points: strongest local maxima of the edge map, one per 5x5 block */
  const dots=[],B=5;for(let by=0;by<gh;by+=B)for(let bx=0;bx<gw;bx+=B){let bi=-1,bv=.22;for(let y=by;y<Math.min(gh,by+B);y++)for(let x=bx;x<Math.min(gw,bx+B);x++){const e=E[y*gw+x];if(e>bv){bv=e;bi=y*gw+x}}if(bi>=0)dots.push([((bi%gw)+.5)/gw,(((bi/gw)|0)+.5)/gh,'edge',bv])}
  const r={boxes,dots};SALC.set(key,r);return r}
/* ---- motion (video and webcam): frames compared on a 48 px grid ---- */
let PREVM=null,PREVMK='',MOTBOX=[];
function motionBoxes(){if(PREVMK===LASTKEY)return MOTBOX;const g=48,gw=SW>=SH?g:Math.max(8,Math.round(g*SW/SH)),gh=SH>=SW?g:Math.max(8,Math.round(g*SH/SW)),L=new Float32Array(gw*gh);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)L[y*gw+x]=LUM[Math.min(SH-1,Math.floor((y+.5)/gh*SH))*SW+Math.min(SW-1,Math.floor((x+.5)/gw*SW))];
  const out=[];if(PREVM&&PREVM.length===L.length){const on=new Uint8Array(gw*gh);for(let i=0;i<L.length;i++)on[i]=Math.abs(L[i]-PREVM[i])>.07?1:0;const seen=new Uint8Array(gw*gh);
    for(let i=0;i<on.length;i++){if(!on[i]||seen[i])continue;const q=[i];seen[i]=1;let x0=gw,x1=0,y0=gh,y1=0,c=0;while(q.length){const j=q.pop(),x=j%gw,y=(j/gw)|0;c++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<gw&&yy<gh&&on[yy*gw+xx]&&!seen[yy*gw+xx]){seen[yy*gw+xx]=1;q.push(yy*gw+xx)}}}
      if(c>=4)out.push({u:x0/gw,v:y0/gh,w:(x1-x0+1)/gw,h:(y1-y0+1)/gh,kind:'motion',c})}
    out.sort((a,b)=>b.c-a.c);out.length=Math.min(out.length,10);out.forEach((b,i)=>b.i=i)}
  PREVM=L;PREVMK=LASTKEY;MOTBOX=out;return out}
/* ---- the track list the HUD draws: boxes, dots, line segments ---- */
const TRKC=lru(8);
function getTracks(S){
  const w=wantKinds(S),useAI=!RN.thumb||DET.res.face.length+DET.res.pose.length+DET.res.hand.length>0;
  const key=[LASTKEY,DET.ver,S.dFace,S.dBody,S.dHand,S.dRegion,S.dMotion,S.trkCount,S.parts,S.dotsOn,S.dotStep,S.lnMode,RN.thumb].join('|'),hit=TRKC.get(key);if(hit)return hit;
  const boxes=[],dots=[],segs=[];const R=DET.res;let any=false;
  const step=Math.max(1,Math.round(S.dotStep||6));
  if(S.dFace&&useAI)R.face.forEach((f,i)=>{any=true;const b=bboxOf(f,allIdx(f.length),.12);if(b)boxes.push({...b,kind:'face',i});
    if(S.parts)for(const [nm,ids] of Object.entries(FACE_PARTS)){const q=bboxOf(f,ids,.25);if(q)boxes.push({...q,kind:'face',i,part:nm})}
    if(S.dotsOn){for(let j=0;j<f.length;j+=step)dots.push([f[j].x,f[j].y,'face'])}});
  if(S.dBody&&useAI)R.pose.forEach((p,i)=>{any=true;const b=bboxOf(p,allIdx(p.length),.08);if(b)boxes.push({...b,kind:'body',i});
    if(S.parts)for(const [nm,ids] of Object.entries(BODY_PARTS)){const q=bboxOf(p,ids,.3);if(q)boxes.push({...q,kind:'body',i,part:nm})}
    if(S.dotsOn){p.forEach(pt=>{if(pt.visibility===undefined||pt.visibility>.3)dots.push([pt.x,pt.y,'body'])});const C=window.Vision&&window.Vision.PoseLandmarker&&window.Vision.PoseLandmarker.POSE_CONNECTIONS||[];for(const c of C){const a=p[c.start],b=p[c.end];if(a&&b&&(a.visibility||1)>.3&&(b.visibility||1)>.3){for(let q=1;q<=2;q++)dots.push([a.x+(b.x-a.x)*q/3,a.y+(b.y-a.y)*q/3,'body'])}}}});
  if(S.dHand&&useAI)R.hand.forEach((hd,i)=>{any=true;const b=bboxOf(hd,allIdx(hd.length),.18);if(b)boxes.push({...b,kind:'hand',i});if(S.dotsOn)hd.forEach(pt=>dots.push([pt.x,pt.y,'hand']))});
  if(S.dMotion&&LUM&&MED&&(MED.kind==='video'||MED.kind==='cam')){const mb=motionBoxes();boxes.push(...mb);if(S.dotsOn)mb.forEach(b=>dots.push([b.u+b.w/2,b.v+b.h/2,'motion']))}
  if(S.dRegion&&LUM||(RN.thumb&&!any&&(S.dFace||S.dBody||S.dHand)&&LUM)){const sl=salient(Math.round(S.trkCount||6));boxes.push(...sl.boxes);if(S.dotsOn&&!any)for(const d of sl.dots)dots.push(d)}
  else if(S.dotsOn&&!any&&!S.dFace&&!S.dBody&&!S.dHand&&!S.dMotion&&LUM){for(const d of salient(Math.round(S.trkCount||6)).dots)dots.push(d)}
  boxes.forEach((b,n)=>{b.n=n;b.id=b.kind+b.i+(b.part||'')});
  const r={boxes,dots,segs};TRKC.set(key,r);return r}
function labelFor(S,b,n){const m=S.lblMode;
  if(m==='numbers')return(b.u+b.w/2).toFixed(3)+' / '+(b.v+b.h/2).toFixed(3);
  if(m==='xy')return 'x: '+Math.round((b.u+b.w/2)*SW*1.5)+' y: '+Math.round((b.v+b.h/2)*SH*1.5);
  if(m==='id')return 'ID '+String(n+1).padStart(2,'0');
  if(m==='names')return (b.part?b.kind+'.'+b.part.replace(' ','_'):b.kind)+' '+String(b.i+1).padStart(2,'0');
  if(m==='words'){const w=(S.words||'').split(',').map(s=>s.trim()).filter(Boolean);return w.length?w[n%w.length]:''}
  if(m==='code'){const a=Math.round((b.u+b.w/2)*65535),c=Math.round((b.v+b.h/2)*255);return '0x'+a.toString(16).toUpperCase().padStart(4,'0')+' '+c.toString(2).padStart(8,'0')}
  return ''}

/* ===== 30-patterns: tone, colour, cursor fields and the pattern library ===== */
const PATS=[['none','None'],['dots','Dots'],['squares','Squares'],['diamonds','Diamonds'],['triangles','Triangles'],['crosses','Crosses'],['ringdots','Ring dots'],['rings','Rings'],['hex','Hex dots'],['lines','Lines'],['waves','Waves'],['concentric','Circles'],['spiral','Swirl'],
  ['ascii','Text'],['bits','Bits'],['stamp','Shape'],['mosaic','Mosaic'],['boxcells','Boxed'],['pixels','Pixel dither'],['led','LED matrix'],['braille','Braille']];
const CHARSETS={classic:' .:-=+*#%@',blocks:' ░▒▓█',binary:' 01',code:' .,;:/\\|{}[]<>#',math:' ·+−×÷=≈∑∞',cyr:' .,бвгдежзиклмнпрст',kata:' ・ｱｲｳｴｵｶｷｸｹｺｻｼｽﾀﾁ',loader:' ⠁⠃⠇⡇⣇⣧⣷⣿',mix:' .+-=|#'};
const CHARSET_LABELS=[['Classic','classic'],['Blocks','blocks'],['Binary','binary'],['Code','code'],['Math','math'],['Cyrillic','cyr'],['Katakana','kata'],['Loader','loader'],['Plus/dash','mix'],['My own','custom']];
const BAYER8=(()=>{const b=[[0,2],[3,1]];let m=b;for(let n=0;n<2;n++){const s=m.length,o=Array.from({length:s*2},()=>Array(s*2));for(let y=0;y<s;y++)for(let x=0;x<s;x++){const v=m[y][x]*4;o[y][x]=v;o[y][x+s]=v+2;o[y+s][x]=v+3;o[y+s][x+s]=v+1}m=o}return m.flat().map(v=>(v+.5)/64)})();
const BR_ORDER=[0,4,2,6,1,5,3,7];
const chars=S=>{const set=S.charset==='custom'?(S.ascii||' .:-=+*#%@'):(CHARSETS[S.charset]||CHARSETS.classic);return Array.from(set)};
/* tone at a point of the output frame */
function pointTone(S,k,ox,oy,cell,W,Hh,t){const grow=S.grow==='light',cxm=W/2,cym=Hh/2,wl=S.waveLen*Math.max(W,Hh),o=cell*.25,off=[[0,0],[o,0],[-o,0],[0,o],[0,-o]];
  return(px,py)=>{let s=0;for(const [ax,ay] of off){const u=Math.max(0,Math.min(SW-1,Math.floor((px+ax-ox)/k))),v=Math.max(0,Math.min(SH-1,Math.floor((py+ay-oy)/k)));s+=LUM[v*SW+u]}
    let L=s/5;L=(L-.5)*S.contrast+.5+S.bright;if(!grow)L=1-L;if(S.wave>0)L+=S.wave*.5*Math.sin(TAU*(t/LOOP)-TAU*((px-cxm)*.8+(py-cym)*.6)/wl);return Math.max(0,Math.min(1,L))}}
/* colour at a point: (px,py,tone,random) -> css colour */
function pointColour(S,k,ox,oy,W,Hh){const n=S.mode;if(n==='ink')return()=>S.ink;
  if(n==='gradient')return(px,py)=>{const [r,g,b]=rampAt(S.grad,(px/W+py/Hh)/2);return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'};
  if(n==='map'||n==='mixed'){const pal=S.pal&&S.pal.length>1?S.pal:['#000','#fff'],lut=Array.from({length:65},(_,i)=>{const [r,g,b]=rampAt(pal,i/64);return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'});
    if(n==='map')return(px,py,L)=>lut[Math.round(clamp(L,0,1)*64)];
    return(px,py,L,h)=>lut[Math.round(clamp(L+(h-.5)*.8,0,1)*64)]}
  return(px,py)=>{const u=Math.max(0,Math.min(SW-1,Math.floor((px-ox)/k))),v=Math.max(0,Math.min(SH-1,Math.floor((py-oy)/k))),i=(v*SW+u)*4;return 'rgb('+RGB[i]+','+RGB[i+1]+','+RGB[i+2]+')'}}
/* ---- the library of patterns ---- */
function drawPattern(x,W,Hh,S,toneAt,colAt,cell,t,F){
  const P=S.pattern;if(P==='none')return;const m=Math.min(W,Hh);
  const ang=S.angle*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),cxm=W/2,cym=Hh/2,by=S.sizeBy,sc=S.scale;
  const rad=L=>cell*sc*(L<.7854?Math.sqrt(L/Math.PI):.5+(L-.7854)/.2146*.2071),szL=L=>by==='opacity'?.62:L,alp=L=>by==='size'?1:by==='opacity'?Math.max(.06,L):.3+.7*L;
  const n=Math.ceil(Math.hypot(W,Hh)/cell/2)+3,inb=(a,b)=>a>-cell*2&&a<W+cell*2&&b>-cell*2&&b<Hh+cell*2;
  const poly=(pts,wf)=>{if(pts.length<2)return;let mid=pts[pts.length>>1];x.fillStyle=colAt(mid[0],mid[1],mid[4],.5);x.beginPath();pts.forEach(([px,py,nx,ny,L])=>{const w=wf(L);x.lineTo(px+nx*w,py+ny*w)});for(let q=pts.length-1;q>=0;q--){const [px,py,nx,ny,L]=pts[q],w=wf(L);x.lineTo(px-nx*w,py-ny*w)}x.closePath();x.fill()};
  if(P==='lines'||P==='waves'){for(let j=-n;j<=n;j++){const pts=[];for(let i=-n;i<=n;i+=.5){let lx=i*cell,ly=j*cell;if(P==='waves')ly+=Math.sin(i*1.4)*cell*.35;const gx=lx*ca-ly*sa+cxm,gy=lx*sa+ly*ca+cym;if(!inb(gx,gy))continue;const L=toneAt(gx,gy);pts.push([gx,gy,-sa,ca,L])}
      x.globalAlpha=1;poly(pts,L=>cell*sc*szL(L)*.5)}x.globalAlpha=1;return}
  if(P==='concentric'||P==='spiral'){const R=Math.hypot(W,Hh)/2+cell;
    if(P==='concentric'){for(let r=cell*.6;r<R;r+=cell){const pts=[],st=Math.max(.02,cell*.45/r);for(let a=0;a<=Math.PI*2+st;a+=st){const gx=cxm+Math.cos(a)*r,gy=cym+Math.sin(a)*r;if(!inb(gx,gy))continue;pts.push([gx,gy,Math.cos(a),Math.sin(a),toneAt(gx,gy)])}poly(pts,L=>cell*sc*szL(L)*.5)}}
    else{const pts=[];for(let a=.5;;){const r=a*cell/(Math.PI*2);if(r>R)break;const gx=cxm+Math.cos(a)*r,gy=cym+Math.sin(a)*r;if(inb(gx,gy))pts.push([gx,gy,Math.cos(a),Math.sin(a),toneAt(gx,gy)]);a+=Math.max(.02,cell*.35/Math.max(r,cell*.5))}poly(pts,L=>cell*sc*szL(L)*.5)}return}
  const hex=P==='hex',mono=P==='ascii'||P==='bits',cs=chars(S),lv=Math.max(2,S.levels|0),gap=clamp(S.gap,0,.6),dis0=S.diss||0,jit=S.jitter||0,sv=S.sizeVar||0;
  const step=Math.floor(frac1(t/LOOP)*Math.max(1,S.flick|0)),rnd=S.charMode==='random';
  const dis=dis0*(S.dissAnim==='breathe'?.5-.5*Math.cos(TAU*t/LOOP):1),dr=S.dissRange*m;
  const fields=F&&F.length?F:null,FO={dx:0,dy:0,s:1,a:1},outline=S.bgc||'#0B0D10';
  if(mono){x.textAlign='center';x.textBaseline='middle';x.font='600 '+Math.round(cell*sc*1.25)+'px ui-monospace,Menlo,Consolas,monospace'}
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const lx=(i+(hex&&(j&1)?.5:0))*cell,ly=j*cell*(hex?.866:1),gx0=lx*ca-ly*sa+cxm,gy0=lx*sa+ly*ca+cym;if(!inb(gx0,gy0))continue;
    let L=toneAt(gx0,gy0);if(L<.025&&P!=='led')continue;
    const h1=hash3(i,j,1),h2=hash3(i,j,2),h3=hash3(i,j,3);let gx=gx0,gy=gy0,szm=1,am=1;
    if(jit>0){gx+=(h1-.5)*jit*cell*1.1;gy+=(h2-.5)*jit*cell*1.1}
    if(sv>0)szm*=1+(h3-.5)*sv*1.6;
    if(dis>.002){const dir=S.dissDir==='out'?Math.atan2(gy0-cym,gx0-cxm)+(h1-.5)*.8:S.dissDir==='up'?-Math.PI/2+(h1-.5)*1:S.dissDir==='wind'?(h1-.5)*.7:h1*TAU,d=dis*dr*(.2+h2*.95);
      if(h3<dis*.45)continue;gx+=Math.cos(dir)*d;gy+=Math.sin(dir)*d;szm*=1-dis*.55*h3;am*=1-dis*.8*h3}
    if(fields){FO.dx=FO.dy=0;FO.s=1;FO.a=1;for(const f of fields)fieldApply(f,gx,gy,t,FO,m);gx+=FO.dx;gy+=FO.dy;szm*=FO.s;am*=FO.a}
    if(szm<.05)continue;const a=alp(L)*am;if(a<.04)continue;x.globalAlpha=Math.min(1,a);
    const Z=clamp(szL(L)*szm,0,1.5),col=colAt(gx0,gy0,L,h1);x.fillStyle=x.strokeStyle=col;
    switch(P){
      case'dots':case'hex':{const r=rad(hex?Z*.866:Z);if(S.shade&&r>.6){const s=r*2.05;x.drawImage(pearl(col),gx-s/2,gy-s/2,s,s)}else{x.beginPath();x.arc(gx,gy,r,0,7);x.fill()}break}
      case'squares':{const s=cell*sc*Math.sqrt(Z);x.save();x.translate(gx,gy);x.rotate(ang);x.fillRect(-s/2,-s/2,s,s);x.restore();break}
      case'diamonds':{const h=cell*sc*(Z<=.5?Math.sqrt(Z/2):1-Math.sqrt((1-Z)/2));x.save();x.translate(gx,gy);x.rotate(ang);x.beginPath();x.moveTo(0,-h);x.lineTo(h,0);x.lineTo(0,h);x.lineTo(-h,0);x.closePath();x.fill();x.restore();break}
      case'triangles':{const r=cell*sc*Math.sqrt(Z)*.9;x.save();x.translate(gx,gy);x.rotate(ang-Math.PI/2);x.beginPath();for(let q=0;q<3;q++){const th=q*Math.PI*2/3;x.lineTo(Math.cos(th)*r,Math.sin(th)*r)}x.closePath();x.fill();x.restore();break}
      case'crosses':{const l=cell*sc*(.3+.7*Math.sqrt(Z)),w=cell*sc*(.1+.2*Z);x.save();x.translate(gx,gy);x.rotate(ang);x.fillRect(-l/2,-w/2,l,w);x.fillRect(-w/2,-l/2,w,l);x.restore();break}
      case'ringdots':{const r=rad(Z);x.globalAlpha=Math.min(1,a)*.5;x.beginPath();x.arc(gx,gy,r*.78,0,7);x.fill();x.globalAlpha=Math.min(1,a);x.lineWidth=Math.max(.7,cell*.07);x.beginPath();x.arc(gx,gy,r,0,7);x.stroke();break}
      case'rings':{x.lineWidth=Math.max(.5,cell*sc*.62*Z);x.beginPath();x.arc(gx,gy,cell*sc*.32,0,7);x.stroke();break}
      case'ascii':{let ch;if(rnd){if(L<.08)break;ch=cs[1+Math.floor(hash3(i,j,step+11)*(cs.length-1))];x.globalAlpha=Math.min(1,a)*(.35+.65*L)}else ch=cs[Math.min(cs.length-1,Math.floor(L*cs.length))];if(ch&&ch!==' ')x.fillText(ch,gx,gy);break}
      case'bits':{x.fillText(((i*73856093^j*19349663)>>>3)&1?'1':'0',gx,gy);break}
      case'stamp':{if(STAMP){const s=cell*sc*(.4+.9*Math.sqrt(Z));x.drawImage(tinted(col),gx-s/2,gy-s/2,s,s)}else{x.beginPath();x.arc(gx,gy,rad(Z),0,7);x.fill()}break}
      case'mosaic':{const Lq=Math.round(clamp(L,0,1)*(lv-1))/(lv-1),c2=colAt(gx0,gy0,Lq,h1),s=cell*sc*(1-gap);x.fillStyle=c2;if(Math.abs(ang)<.001)x.fillRect(gx-s/2,gy-s/2,s,s);else{x.save();x.translate(gx,gy);x.rotate(ang);x.fillRect(-s/2,-s/2,s,s);x.restore()}break}
      case'boxcells':{const Lq=Math.round(clamp(L,0,1)*(lv-1))/(lv-1),c2=colAt(gx0,gy0,Lq,h1),s=cell*sc*.94;x.fillStyle=c2;x.strokeStyle=outline;x.lineWidth=Math.max(.8,cell*.1);x.save();x.translate(gx,gy);x.rotate(ang);x.fillRect(-s/2,-s/2,s,s);x.strokeRect(-s/2,-s/2,s,s);x.restore();break}
      case'pixels':{const th=S.dither==='noise'?hash3(i,j,step+5):BAYER8[((j&7)<<3)+(i&7)];if(L<=th)break;const s=cell*sc*(1-gap);x.fillStyle=colAt(gx0,gy0,L,h1);if(Math.abs(ang)<.001)x.fillRect(gx-s/2,gy-s/2,s,s);else{x.save();x.translate(gx,gy);x.rotate(ang);x.fillRect(-s/2,-s/2,s,s);x.restore()}break}
      case'led':{const r=cell*.5*sc*.86;x.globalAlpha=.055*Math.min(1,am);x.beginPath();x.arc(gx,gy,r,0,7);x.fill();const on=clamp(Math.pow(L,1.15)*(by==='size'?1:1),0,1);if(on>.03){x.globalAlpha=on*Math.min(1,am);x.fillStyle=colAt(gx0,gy0,L,h1);x.beginPath();x.arc(gx,gy,r*(.55+.45*Math.min(1,Z+.2)),0,7);x.fill()}break}
      case'braille':{const r=cell*.13*sc*1.4;x.save();x.translate(gx,gy);x.rotate(ang);for(let q=0;q<8;q++){if(L*8<BR_ORDER[q]+.5)continue;const cx=(q&1?.22:-.22)*cell,cy=(((q>>1)-1.5)*.26)*cell;x.beginPath();x.arc(cx,cy,r,0,7);x.fill()}x.restore();break}
    }}
  x.globalAlpha=1}
/* cursor and subject fields: push, pull, magnify or ripple the cells around a source */
function fieldApply(f,gx,gy,t,O,m){const dx=gx-f.x,dy=gy-f.y,d2=dx*dx+dy*dy,r2=f.r*f.r;if(d2>=r2)return;const d=Math.sqrt(d2)||.001;let q=1-d/f.r;q=q*q*(3-2*q);const s=f.str;
  switch(f.mode){
    case'repel':O.dx+=dx/d*q*s*f.r*.6;O.dy+=dy/d*q*s*f.r*.6;O.s*=1-.4*q*s;break;
    case'attract':O.dx-=dx/d*q*s*f.r*.55;O.dy-=dy/d*q*s*f.r*.55;O.s*=1+.5*q*s;break;
    case'magnify':O.dx+=dx*q*s*.7;O.dy+=dy*q*s*.7;O.s*=1+q*s*1.5;break;
    case'ripple':{const ph=Math.sin(d/f.r*TAU*2.4-TAU*3*t/LOOP);O.dx+=dx/d*ph*q*s*f.r*.14;O.dy+=dy/d*ph*q*s*f.r*.14;O.s*=1+ph*q*.55*s;break}}}
function patThumb(x,w,h,id){x.fillStyle='#0B0D10';x.fillRect(0,0,w,h);if(id==='none'){x.strokeStyle='#5b616b';x.lineWidth=3;x.setLineDash([6,6]);x.strokeRect(24,24,w-48,h-48);return}
  const S2=Object.assign({},STATE0,{pattern:id,angle:id==='lines'||id==='waves'?20:0,scale:1,sizeBy:'size',diss:0,jitter:0,sizeVar:0,shade:false,charMode:'ramp',charset:'classic',levels:5,gap:.12,mode:'ink'});
  const pal=['#740700','#F47F74','#D4FD4F','#FFFFFF'];
  drawPattern(x,w,h,S2,(px,py)=>Math.max(0,Math.min(1,(px+py)/(w+h)*1.15-.05)),(px,py,L)=>{if(id==='mosaic'||id==='boxcells'||id==='pixels'){const [r,g,b]=rampAt(pal,L);return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}return '#C4C8CB'},w/7,0,null);
  if(id==='stamp'){x.fillStyle='#C4C8CB';x.font='700 22px Archivo,sans-serif';x.textAlign='center';x.fillText('★',w/2,h/2+8)}}

/* ===== 40-fx: picture treatments, boxes that show something else, glitch, RGB split, glow, grain, scanlines ===== */
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)||0);
const drawPic=(q,cv,ox,oy,k)=>q.drawImage(cv,0,0,SW,SH,ox,oy,SW*k,SH*k);
/* the picture with a treatment, at source size, cached for the current frame */
function baseCv(S,mode){
  if(mode==='original')return SRCCV;if(mode==='none')return null;
  const key=mode+'|'+(mode==='white'?S.thr:'')+(mode==='xray'?S.xtint:'')+(mode==='poster'?S.levels:'')+(mode==='soft'?S.soft:''),hit=BASEC.get(key);if(hit)return hit;
  const c=document.createElement('canvas');c.width=SW;c.height=SH;const x=c.getContext('2d');const N=SW*SH;
  if(mode==='soft'){const f=Math.max(.02,.2*(1-clamp(S.soft,0,1))+.012),sw=Math.max(2,Math.round(SW*f)),sh=Math.max(2,Math.round(SH*f)),t1=document.createElement('canvas');t1.width=sw;t1.height=sh;const q=t1.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(SRCCV,0,0,sw,sh);
    const t2=document.createElement('canvas');t2.width=Math.max(2,sw*2);t2.height=Math.max(2,sh*2);t2.getContext('2d').drawImage(t1,0,0,t2.width,t2.height);x.imageSmoothingQuality='high';x.drawImage(t2,0,0,SW,SH);BASEC.set(key,c);return c}
  if(mode==='pixel'){const sw=Math.max(4,Math.round(SW/14)),sh=Math.max(4,Math.round(SH/14)),t1=document.createElement('canvas');t1.width=sw;t1.height=sh;t1.getContext('2d').drawImage(SRCCV,0,0,sw,sh);x.imageSmoothingEnabled=false;x.drawImage(t1,0,0,SW,SH);BASEC.set(key,c);return c}
  const id=x.createImageData(SW,SH),o=id.data,p=RGB;
  if(mode==='xray'){const tint=hexRGB(S.xtint||'#9EC8FF');let mean=0;for(let i=0;i<N;i+=5)mean+=LUM[i];mean/=Math.ceil(N/5);const inv=mean>.55,E=new Float32Array(N);let mx=1e-6;
    const lv=i=>inv?1-LUM[i]*(ALPHA[i]>0?1:0):LUM[i];
    for(let y=1;y<SH-1;y++)for(let q=1;q<SW-1;q++){const i=y*SW+q,gx=lv(i+1)-lv(i-1),gy=lv(i+SW)-lv(i-SW),e=Math.hypot(gx,gy);E[i]=e;if(e>mx)mx=e}
    for(let i=0;i<N;i++){const e=E[i]/mx,v=clamp(Math.pow(lv(i),1.3)*.55+Math.pow(e,.75)*1.25,0,1);o[i*4]=tint[0]*v;o[i*4+1]=tint[1]*v;o[i*4+2]=tint[2]*v;o[i*4+3]=Math.round(ALPHA[i]*255)}}
  else for(let i=0;i<N;i++){const r=p[i*4],g=p[i*4+1],b=p[i*4+2],a=p[i*4+3];
    if(mode==='negative'){o[i*4]=255-r;o[i*4+1]=255-g;o[i*4+2]=255-b;o[i*4+3]=a}
    else if(mode==='mono'){const l=(.2126*r+.7152*g+.0722*b);o[i*4]=o[i*4+1]=o[i*4+2]=l;o[i*4+3]=a}
    else if(mode==='poster'){const lv=clamp(S.levels|0,2,8)-1,q=v=>Math.round(clamp((v/255-.5)*1.35+.5,0,1)*lv)/lv*255;o[i*4]=q(r);o[i*4+1]=q(g);o[i*4+2]=q(b);o[i*4+3]=a}
    else if(mode==='white'){const on=LUM[i]>S.thr;o[i*4]=o[i*4+1]=o[i*4+2]=255;o[i*4+3]=on?a:0}}
  x.putImageData(id,0,0);BASEC.set(key,c);return c}
/* boxes that show the picture another way (original, x-ray, negative, pixels...) */
function boxInside(x,W,Hh,S,TR,k,ox,oy,hov,pins){if(!S.boxOn||S.boxIn==='same'||!TR.boxes.length)return;const cv=baseCv(S,S.boxIn);if(!cv)return;
  for(const b of TR.boxes){const live=hov===b.id||pins.has(b.id);if(S.elemHover&&!live)continue;
    const bx=ox+b.u*SW*k,by=oy+b.v*SH*k,bw=b.w*SW*k,bh=b.h*SH*k;if(bx>W||by>Hh||bx+bw<0||by+bh<0)continue;
    x.save();x.beginPath();x.rect(bx,by,bw,bh);x.clip();x.clearRect(bx,by,bw,bh);x.drawImage(cv,0,0,SW,SH,ox,oy,SW*k,SH*k);x.restore()}}
/* glitch: slices, displaced blocks or smeared columns; deterministic, so loops and exports repeat exactly */
function glitchPass(x,W,Hh,S,t,P){const A=S.glitch;if(A<=0)return;const m=Math.min(W,Hh),cp=scratch('ht_gl',W,Hh);cp.x.drawImage(x.canvas,0,0);
  const rate=Math.max(1,S.glRate|0),step=Math.floor(frac1(t/LOOP)*rate),bh=Math.max(2,Math.round(S.glBlock/100*m)),rows=Math.ceil(Hh/bh),cols=Math.ceil(W/bh);
  const cur=S.cursor==='glitch'&&P?{x:P[0]*W,y:P[1]*Hh,r:S.curSize*m*.7}:null,boost=(px,py)=>{if(!cur)return 0;const d=Math.hypot(px-cur.x,py-cur.y);return d<cur.r?(1-d/cur.r)*S.curStr:0};
  if(S.glMode==='slices'){for(let r=0;r<rows;r++){const y=r*bh,bo=boost(cur?cur.x:0,y+bh/2),pr=A*.5+bo*.9;if(hash3(r,step,3)>=pr)continue;const off=(hash3(r,step,5)-.5)*2*(A*.3+bo*.35)*W;
      x.clearRect(0,y,W,bh);for(const o of [0,-W,W])x.drawImage(cp.c,0,y,W,bh,off+o,y,W,bh)}}
  else if(S.glMode==='blocks'){for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){const bo=boost(q*bh+bh/2,r*bh+bh/2);if(hash3(r*977+q,step,3)>=A*.28+bo*.8)continue;
      const wm=1+Math.floor(hash3(r,q,step+9)*4),bw=Math.min(W-q*bh,bh*wm),cx=q*bh,cy=r*bh,dx=(hash3(q,r,step+4)-.5)*2*(A+bo)*bh*4,dy=(hash3(q,r,step+6)-.5)*2*(A+bo)*bh*1.6;
      x.clearRect(cx,cy,bw,bh);x.drawImage(cp.c,cx,cy,bw,bh,cx+dx,cy+dy,bw,bh)}}
  else{for(let r=0;r<rows;r++){const y=r*bh,bo=boost(cur?cur.x:0,y+bh/2);if(hash3(r,step,3)>=A*.55+bo*.9)continue;const x0=Math.floor(hash3(r,step,7)*W),len=hash3(r,step,8)*W*(.25+A*.5)+bh;x.drawImage(cp.c,x0,y,2,bh,x0,y,len,bh)}}}
function rgbPass(x,W,Hh,S,t){const d=S.rgb*Math.min(W,Hh)*.02*(1+.3*Math.sin(TAU*t/LOOP));if(d<.3)return;const c=x.canvas,cp=scratch('ht_rgb0',W,Hh);cp.x.drawImage(c,0,0);
  const ch=['#ff0000','#00ff00','#0000ff'].map((col,q)=>{const s=scratch('ht_rgb'+(q+1),W,Hh);s.x.drawImage(cp.c,0,0);s.x.globalCompositeOperation='multiply';s.x.fillStyle=col;s.x.fillRect(0,0,W,Hh);s.x.globalCompositeOperation='destination-in';s.x.drawImage(cp.c,0,0);return s.c});
  x.clearRect(0,0,W,Hh);x.globalCompositeOperation='lighter';x.drawImage(ch[0],-d,0);x.drawImage(ch[1],0,0);x.drawImage(ch[2],d,0);x.globalCompositeOperation='source-over'}
/* bloom without canvas filters (works in Safari): a chain of halved copies added back */
function glowPass(x,W,Hh,S){const g=S.glow;if(g<=0)return;const levels=[4,8,16,32],lv=[];let prev=x.canvas,pw=W,ph=Hh;
  for(let q=0;q<5;q++){pw=Math.max(2,Math.round(pw/2));ph=Math.max(2,Math.round(ph/2));const s=scratch('ht_g'+q,pw,ph);s.x.imageSmoothingQuality='high';s.x.drawImage(prev,0,0,pw,ph);prev=s.c;lv.push(s)}
  const st=Math.floor(clamp(S.glowSize,0,1)*1.99),use=[lv[1+st],lv[2+st],lv[3+st]];
  x.save();x.globalCompositeOperation='lighter';use.forEach((s,i)=>{if(S.glowThr>0){s.x.globalCompositeOperation='multiply';s.x.drawImage(s.c,0,0);s.x.globalCompositeOperation='source-over'}x.globalAlpha=Math.min(1,g*(1.1-i*.25));x.drawImage(s.c,0,0,s.c.width,s.c.height,0,0,W,Hh);if(g>1){x.globalAlpha=g-1;x.drawImage(s.c,0,0,s.c.width,s.c.height,0,0,W,Hh)}});x.restore()}
let GRAINT=null;function grainTile(){if(GRAINT)return GRAINT;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),id=x.createImageData(256,256),o=id.data;let s=1234567;
  for(let i=0;i<65536;i++){s=(s*1664525+1013904223)>>>0;const v=s>>>24;const w=v>127;o[i*4]=o[i*4+1]=o[i*4+2]=w?255:0;o[i*4+3]=Math.abs(v-127.5)*2*.85}x.putImageData(id,0,0);GRAINT=c;return c}
function grainPass(x,W,Hh,S,t){if(S.grain<=0)return;const m=Math.min(W,Hh),g=Math.max(1,m/640),step=Math.floor(frac1(t/LOOP)*12);x.save();x.globalCompositeOperation='source-atop';x.globalAlpha=clamp(S.grain,0,1)*.75;
  x.setTransform(g,0,0,g,hash3(step,1,1)*256*g,hash3(step,2,2)*256*g);x.fillStyle=x.createPattern(grainTile(),'repeat');x.fillRect(-256,-256,W/g+512,Hh/g+512);x.restore()}
function scanPass(x,W,Hh,S){if(S.scan<=0)return;const m=Math.min(W,Hh),sp=Math.max(2,Math.round(m/180));x.save();x.globalCompositeOperation='source-atop';x.fillStyle='rgba(0,0,0,'+clamp(S.scan,0,1)*.55+')';for(let y=0;y<Hh;y+=sp)x.fillRect(0,y,W,sp*.5);x.restore()}

/* ===== 50-hud: tracking overlay (boxes, labels, lines, points, crosshair, frame) ===== */
const GLOWC=lru(40);
function glowSprite(col){let c=GLOWC.get(col);if(!c){c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),[r,g,b]=hexRGB(col),gr=x.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba('+r+','+g+','+b+',1)');gr.addColorStop(.16,'rgba('+r+','+g+','+b+',.9)');gr.addColorStop(.4,'rgba('+r+','+g+','+b+',.3)');gr.addColorStop(1,'rgba('+r+','+g+','+b+',0)');x.fillStyle=gr;x.fillRect(0,0,64,64);GLOWC.set(col,c)}return c}
const MONO='ui-monospace,Menlo,Consolas,"Courier New",monospace';
function boxPath(x,st,bx,by,bw,bh,lw,col){x.strokeStyle=col;x.fillStyle=col;x.lineWidth=lw;const mn=Math.min(bw,bh),cx=bx+bw/2,cy=by+bh/2;
  switch(st){
    case'corners':{const c=mn*.22;x.beginPath();x.moveTo(bx,by+c);x.lineTo(bx,by);x.lineTo(bx+c,by);x.moveTo(bx+bw-c,by);x.lineTo(bx+bw,by);x.lineTo(bx+bw,by+c);x.moveTo(bx+bw,by+bh-c);x.lineTo(bx+bw,by+bh);x.lineTo(bx+bw-c,by+bh);x.moveTo(bx+c,by+bh);x.lineTo(bx,by+bh);x.lineTo(bx,by+bh-c);
      const t=Math.min(c*.4,mn*.1);x.moveTo(cx,cy-t);x.lineTo(cx,cy+t);x.moveTo(cx-t,cy+t);x.lineTo(cx+t,cy+t);x.stroke();break}
    case'double':{x.strokeRect(bx,by,bw,bh);const s=Math.max(lw*3,mn*.12);x.strokeRect(cx-s/2,cy-s/2,s,s);x.fillRect(bx-lw,by-lw,lw*3,lw*3);break}
    case'handles':{x.strokeRect(bx,by,bw,bh);const s=Math.max(lw*4.5,mn*.07);for(const [px,py] of [[bx,by],[bx+bw,by],[bx,by+bh],[bx+bw,by+bh],[cx,by],[cx,by+bh],[bx,cy],[bx+bw,cy]])x.strokeRect(px-s/2,py-s/2,s,s);break}
    case'cross':{x.strokeRect(bx,by,bw,bh);x.beginPath();x.moveTo(cx,by);x.lineTo(cx,by+bh);x.moveTo(bx,cy);x.lineTo(bx+bw,cy);x.stroke();break}
    default:x.strokeRect(bx,by,bw,bh)}}
function segLines(x,segs){x.beginPath();for(const [a,b,c,d] of segs){x.moveTo(a,b);x.lineTo(c,d)}x.stroke()}
function drawHUD(x,W,Hh,S,TR,k,ox,oy,P,hov,pins,t){
  const m=Math.min(W,Hh),lw=Math.max(.75,S.boxW*m/1000),col=S.hudCol,fs=Math.max(7,S.lblSize*m/1000*1.15),px=(u,v)=>[ox+u*SW*k,oy+v*SH*k];
  const boxes=TR.boxes.map(b=>({b,r:[ox+b.u*SW*k,oy+b.v*SH*k,b.w*SW*k,b.h*SH*k]})),cen=boxes.map(o=>[o.r[0]+o.r[2]/2,o.r[1]+o.r[3]/2]);
  x.save();x.lineCap='butt';x.lineJoin='miter';
  /* frame */
  if(S.hud){x.strokeStyle=col;x.fillStyle=col;x.lineWidth=lw*.8;x.globalAlpha=.55;x.beginPath();for(const y of [Hh*.085,Hh*.915]){x.moveTo(0,y);x.lineTo(W,y)}x.stroke();
    x.setLineDash([lw*5,lw*5]);x.beginPath();for(const u of [.14,.5,.86]){x.moveTo(W*u,Hh*.085);x.lineTo(W*u,Hh*.915)}x.stroke();x.setLineDash([]);x.globalAlpha=1;
    const s=m*.011;for(const [u,v] of [[.14,.14],[.86,.14],[.14,.86],[.86,.86]]){const cx=W*u,cy=Hh*v;for(const [a,b] of [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]])x.fillRect(cx+a*s-s*.45,cy+b*s-s*.45,s*.9,s*.9)}
    x.font='500 '+Math.round(fs*1.05)+'px '+MONO;x.textBaseline='middle';
    const put=(str,y)=>{const p=String(str||'').split('|').map(s=>s.trim());[[p[0],W*.05,'left'],[p[1],W*.5,'center'],[p[2],W*.95,'right']].forEach(([s,xx,al])=>{if(s){x.textAlign=al;x.fillText(s.toUpperCase(),xx,y)}})};put(S.hudHead,Hh*.045);put(S.hudFoot,Hh*.955)}
  /* crosshair lines */
  const cps=S.cross==='all'?cen:S.cross==='first'&&cen.length?[cen[0]]:S.cross==='cursor'&&P?[[P[0]*W,P[1]*Hh]]:[];
  cps.forEach((c,i)=>{x.strokeStyle=col;x.fillStyle=col;x.lineWidth=lw;x.globalAlpha=.9;x.beginPath();x.moveTo(c[0],0);x.lineTo(c[0],Hh);x.moveTo(0,c[1]);x.lineTo(W,c[1]);x.stroke();const s=m*.03;x.strokeRect(c[0]-s/2,c[1]-s/2,s,s);
    x.globalAlpha=.9;x.font='400 '+Math.round(fs*.75)+'px '+MONO;x.textAlign='left';x.textBaseline='top';x.fillText((c[0]/W).toFixed(14),c[0]+s*.8,c[1]+s*.7);x.fillText((c[1]/Hh).toFixed(14),c[0]+s*.8,c[1]+s*.7+fs*.9);x.globalAlpha=1});
  /* lines between tracks */
  const ln=S.lnMode;if(ln!=='none'){x.strokeStyle=col;x.fillStyle=col;x.lineWidth=Math.max(.6,S.lnW*m/1000);x.globalAlpha=.9;x.setLineDash(S.lnDash?[lw*5,lw*4]:[]);const segs=[],joints=new Set();const n=cen.length;
    if(ln==='nearest'){const seen=new Set();for(let i=0;i<n;i++){const d=[];for(let j=0;j<n;j++)if(j!==i)d.push([Math.hypot(cen[i][0]-cen[j][0],cen[i][1]-cen[j][1]),j]);d.sort((a,b)=>a[0]-b[0]);for(const [,j] of d.slice(0,2)){const kk=i<j?i+'-'+j:j+'-'+i;if(seen.has(kk))continue;seen.add(kk);segs.push([cen[i][0],cen[i][1],cen[j][0],cen[j][1]]);joints.add(i);joints.add(j)}}}
    else if(ln==='chain'&&n>1){const left=[...Array(n).keys()],cur=[left.sort((a,b)=>cen[a][0]-cen[b][0]).shift()];while(left.length){const l=cur[cur.length-1];let bi=0,bd=1e18;left.forEach((j,q)=>{const d=Math.hypot(cen[l][0]-cen[j][0],cen[l][1]-cen[j][1]);if(d<bd){bd=d;bi=q}});cur.push(left.splice(bi,1)[0])}for(let q=1;q<cur.length;q++){const a=cen[cur[q-1]],b=cen[cur[q]];segs.push([a[0],a[1],b[0],b[1]]);joints.add(cur[q]);joints.add(cur[q-1])}}
    else if(ln==='star'&&n>1){let bi=0;boxes.forEach((o,i)=>{if(o.r[2]*o.r[3]>boxes[bi].r[2]*boxes[bi].r[3])bi=i});for(let i=0;i<n;i++)if(i!==bi){segs.push([cen[bi][0],cen[bi][1],cen[i][0],cen[i][1]]);joints.add(i)}joints.add(bi)}
    else if(ln==='elbow'&&n>1){const o=[...Array(n).keys()].sort((a,b)=>cen[a][0]-cen[b][0]);for(let q=1;q<o.length;q++){const a=cen[o[q-1]],b=cen[o[q]];segs.push([a[0],a[1],b[0],a[1]],[b[0],a[1],b[0],b[1]]);joints.add(o[q]);joints.add(o[q-1])}}
    else if(ln==='ray'){for(let i=0;i<n;i++){const a=hash3(i,TR.boxes[i].kind.length,5)*TAU,L=m*(.35+.5*hash3(i,3,9));segs.push([cen[i][0],cen[i][1],cen[i][0]+Math.cos(a)*L,cen[i][1]+Math.sin(a)*L])}}
    else if(ln==='cursor'&&P){for(let i=0;i<n;i++){segs.push([P[0]*W,P[1]*Hh,cen[i][0],cen[i][1]]);joints.add(i)}}
    else if(ln==='skeleton'||ln==='mesh'){const V=window.Vision,R=DET.res;
      if(ln==='skeleton'&&V){const add=(pts,C)=>{for(const c of C){const a=pts[c.start],b=pts[c.end];if(!a||!b||(a.visibility!==undefined&&(a.visibility<.3||b.visibility<.3)))continue;const A=px(a.x,a.y),B=px(b.x,b.y);segs.push([A[0],A[1],B[0],B[1]])}};
        if(S.dBody)R.pose.forEach(p=>add(p,V.PoseLandmarker.POSE_CONNECTIONS));if(S.dHand)R.hand.forEach(h=>add(h,V.HandLandmarker.HAND_CONNECTIONS))}
      if(ln==='mesh'&&V&&S.dFace){x.globalAlpha=.45;const C=V.FaceLandmarker.FACE_LANDMARKS_TESSELATION;R.face.forEach(f=>{for(const c of C){const a=f[c.start],b=f[c.end];if(!a||!b)continue;const A=px(a.x,a.y),B=px(b.x,b.y);segs.push([A[0],A[1],B[0],B[1]])}});x.lineWidth=Math.max(.5,x.lineWidth*.6)}}
    segLines(x,segs);x.setLineDash([]);x.globalAlpha=1;const jr=Math.max(1.4,lw*2.2);joints.forEach(i=>{x.beginPath();x.arc(cen[i][0],cen[i][1],jr,0,7);x.stroke()})}
  /* boxes and labels */
  if(S.boxOn){boxes.forEach(({b,r},n)=>{const act=hov===b.id,pin=pins.has(b.id),w2=(act||pin)?lw*1.9:lw;x.globalAlpha=(S.elemHover&&!act&&!pin)?.7:1;boxPath(x,S.boxStyle,r[0],r[1],r[2],r[3],w2,col);
      if(pin){x.fillStyle=col;x.fillRect(r[0],r[1],lw*5,lw*5)}
      const txt=labelFor(S,b,n);if(S.lblMode!=='none'&&txt){x.font=(act?'700 ':'500 ')+Math.round(fs)+'px '+MONO;x.textAlign='left';x.textBaseline='alphabetic';const tw=x.measureText(txt).width;
        if(S.boxStyle==='tag'){const th=fs*1.5,ty=r[1]-th>2?r[1]-th:r[1];x.fillStyle=col;x.fillRect(r[0],ty,tw+fs*.9,th);x.fillStyle=S.bgc&&S.bgc.length===7?S.bgc:'#0B0D10';x.fillText(txt,r[0]+fs*.45,ty+th*.7)}
        else{const ty=r[1]-fs*.45>fs?r[1]-fs*.45:r[1]+fs*1.2;x.fillStyle=col;x.fillText(txt,r[0]+(r[1]-fs*.45>fs?0:fs*.4),ty)}}});x.globalAlpha=1}
  /* points */
  if(S.dotsOn&&TR.dots.length){const ds=Math.max(1,S.dotSize*m/1000),dc=S.dotCol,spr=glowSprite(dc),n=Math.min(TR.dots.length,2500);
    if(S.dotStyle==='glow'){x.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const [u,v]=TR.dots[i],p=px(u,v);x.drawImage(spr,p[0]-ds*3.2,p[1]-ds*3.2,ds*6.4,ds*6.4)}x.globalCompositeOperation='source-over';x.fillStyle='#fff';x.globalAlpha=.8}
    else{x.fillStyle=x.strokeStyle=dc;x.lineWidth=Math.max(.8,ds*.35)}
    for(let i=0;i<n;i++){const [u,v]=TR.dots[i],p=px(u,v);if(S.dotStyle==='ring'){x.beginPath();x.arc(p[0],p[1],ds,0,7);x.stroke()}else if(S.dotStyle==='plus'){x.beginPath();x.moveTo(p[0]-ds*1.4,p[1]);x.lineTo(p[0]+ds*1.4,p[1]);x.moveTo(p[0],p[1]-ds*1.4);x.lineTo(p[0],p[1]+ds*1.4);x.stroke()}else{x.beginPath();x.arc(p[0],p[1],S.dotStyle==='glow'?ds*.55:ds,0,7);x.fill()}}x.globalAlpha=1}
  /* cursor HUD */
  if(S.curHud&&P){const c=[P[0]*W,P[1]*Hh],s=m*.085;x.strokeStyle=col;x.fillStyle=col;x.lineWidth=lw;boxPath(x,'double',c[0]-s/2,c[1]-s/2,s,s,lw,col);x.globalAlpha=.8;
    const d=cen.map((q,i)=>[Math.hypot(q[0]-c[0],q[1]-c[1]),i]).sort((a,b)=>a[0]-b[0]).slice(0,3);x.beginPath();for(const [,i] of d){x.moveTo(c[0],c[1]);x.lineTo(cen[i][0],cen[i][1])}x.stroke();x.globalAlpha=1;
    x.font='500 '+Math.round(fs)+'px '+MONO;x.textAlign='left';x.textBaseline='alphabetic';x.fillText('x: '+Math.round(P[0]*1000)+'  y: '+Math.round(P[1]*1000),c[0]+s*.6,c[1]-s*.6)}
  x.restore()}

/* ===== 60-interact: cursor (live, automatic or recorded), fields, reveal masks, subject masks ===== */
const PT={x:.5,y:.5,sx:.5,sy:.5,in:false,down:false,click:false,exact:false,clk:0,hist:[],recState:'',rec:null,lastIdx:-1,api:null};
const REC_FPS=30;
function wander(t){const u=TAU*t/LOOP;return[.5+.3*Math.sin(u+.6)+.08*Math.sin(3*u+1.1),.5+.26*Math.sin(2*u+.2)+.07*Math.cos(3*u)]}
function recAt(S,tt){const n=S.path.length,f=frac1(tt/LOOP)*n,i=Math.floor(f)%n,j=(i+1)%n,a=f-Math.floor(f);return[S.path[i][0]*(1-a)+S.path[j][0]*a,S.path[i][1]*(1-a)+S.path[j][1]*a]}
function ptr(S,t){if(S.curSrc==='rec'&&S.path&&S.path.length)return recAt(S,t);if(RN.thumb||PT.exact||S.curSrc==='auto')return wander(t);return[PT.sx,PT.sy]}
function trailPos(S,t,i){if(S.curSrc==='rec'&&S.path&&S.path.length)return recAt(S,t-i*.06);if(RN.thumb||PT.exact||S.curSrc==='auto')return wander(t-i*.06);const h=PT.hist,q=h[Math.max(0,h.length-1-i*3)];return q||[PT.sx,PT.sy]}
const usesPointer=S=>S.cursor!=='off'||S.curHud||S.cross==='cursor'||S.lnMode==='cursor'||S.elemHover;
function pointerTick(dt,S){if(!usesPointer(S))return;PT.clk+=dt;const tg=PT.in?[PT.x,PT.y]:wander(PT.clk),k=1-Math.exp(-dt*(PT.in?18:4));PT.sx+=(tg[0]-PT.sx)*k;PT.sy+=(tg[1]-PT.sy)*k;PT.hist.push([PT.sx,PT.sy]);if(PT.hist.length>60)PT.hist.shift()}
function attachPointer(){const cv=document.getElementById('view');if(!cv||cv._htPtr)return;cv._htPtr=1;const set=e=>{const r=cv.getBoundingClientRect();PT.x=clamp((e.clientX-r.left)/r.width,0,1);PT.y=clamp((e.clientY-r.top)/r.height,0,1)};
  cv.addEventListener('pointermove',e=>{set(e);PT.in=true});cv.addEventListener('pointerenter',e=>{set(e);PT.in=true});cv.addEventListener('pointerleave',()=>{PT.in=false});
  cv.addEventListener('pointerdown',e=>{set(e);PT.in=true;PT.down=true;PT.click=true});cv.addEventListener('pointerup',e=>{PT.down=false;if(e.pointerType==='touch')PT.in=false});cv.addEventListener('pointercancel',()=>{PT.in=false;PT.down=false})}
/* record the pointer over one loop; afterwards the path is saved in the look and is used by every export */
function recordStep(S,t){if(!PT.recState||RN.thumb)return;const N=Math.round(LOOP*REC_FPS),idx=Math.floor(frac1(t/LOOP)*N);
  if(PT.recState==='wait'){if(PT.lastIdx>=0&&idx<PT.lastIdx-N/2){PT.recState='go';PT.rec=new Array(N).fill(null);PT.api&&PT.api.say('Recording the pointer: move over the preview for one loop (' + LOOP.toFixed(1)+' s).')}PT.lastIdx=idx;return}
  if(PT.recState==='go'){if(PT.lastIdx>=0&&idx<PT.lastIdx-N/2){
      const a=PT.rec;let first=a.findIndex(v=>v);if(first<0){PT.recState='';PT.api&&PT.api.say('No pointer movement was recorded: move the pointer over the preview.',1);return}
      for(let i=0;i<N;i++){if(!a[i]){let p=null;for(let q=1;q<N&&!p;q++)p=a[(i-q+N)%N];a[i]=p||a[first]}}
      S.path=a.map(v=>[+v[0].toFixed(4),+v[1].toFixed(4)]);S.curSrc='rec';PT.recState='';PT.rec=null;setTimeout(()=>{PT.api&&PT.api.changed('curSrc');PT.api&&PT.api.say('Pointer path recorded. It is saved with the look and used in every export.')},0);return}
    if(PT.in)PT.rec[idx]=[PT.x,PT.y];PT.lastIdx=idx}}
function makeFields(S,TR,k,ox,oy,m,P,W,Hh){const F=[];
  if(P&&['repel','attract','magnify','ripple'].includes(S.cursor))F.push({x:P[0]*W,y:P[1]*Hh,r:S.curSize*m*(S.cursor==='ripple'?.6:.5),str:S.curStr,mode:S.cursor});
  if(S.subj!=='off'){const fw=SW*k,fh=SH*k,small=TR.boxes.filter(b=>b.w*b.h<.3);(small.length?small:TR.boxes).slice(0,14).forEach(b=>F.push({x:ox+(b.u+b.w/2)*fw,y:oy+(b.v+b.h/2)*fh,r:Math.max(b.w*fw,b.h*fh)*.7+m*.04,str:S.subjStr,mode:S.subj}))}
  return F}
/* radial reveal, lens or trail as an alpha mask */
function cursorMask(S,W,Hh,t,P){const mode=S.cursor;if(!P||(mode!=='reveal'&&mode!=='lens'&&mode!=='trail'))return null;const m=Math.min(W,Hh),r=S.curSize*m*.55,c=scratch('ht_cm',W,Hh),x=c.x;
  const blob=(px,py,rr,a)=>{const g=x.createRadialGradient(px,py,rr*.3,px,py,rr);g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(px-rr,py-rr,rr*2,rr*2)};
  if(mode==='trail'){const N=16;for(let i=N-1;i>=0;i--){const q=trailPos(S,t,i);blob(q[0]*W,q[1]*Hh,r*(1-i/N*.55),Math.pow(1-i/N,1.3))}}else blob(P[0]*W,P[1]*Hh,r,1);
  if(mode==='lens'){const c2=scratch('ht_cm2',W,Hh);c2.x.fillStyle='#fff';c2.x.fillRect(0,0,W,Hh);c2.x.globalCompositeOperation='destination-out';c2.x.drawImage(c.c,0,0);return c2.c}
  return c.c}
/* the area the effect applies to besides the shell's own mask: object, face, body, hands, boxes, cursor reveal */
function buildExtra(S,W,Hh,k,ox,oy,TR,cm){const a=S.apply;let e=null;
  const put=(cv,inv)=>{e=scratch('ht_ex',W,Hh);e.x.imageSmoothingQuality='high';if(inv){e.x.fillStyle='#fff';e.x.fillRect(0,0,W,Hh);e.x.globalCompositeOperation='destination-out'}e.x.drawImage(cv,0,0,cv.width,cv.height,ox,oy,SW*k,SH*k);e.x.globalCompositeOperation='source-over'};
  const blank=()=>{e=scratch('ht_ex',W,Hh)};
  if(a==='object'||a==='background'){const o=objectMask(S),tmp=OBJCV;tmp.width=SW;tmp.height=SH;tmp.getContext('2d').putImageData(o,0,0);put(tmp,a==='background')}
  else if(a==='face'){DET.mFace?put(DET.mFace):RN.thumb?e=null:blank()}
  else if(a==='body'){DET.mBody?put(DET.mBody):RN.thumb?e=null:blank()}
  else if(a==='notbody'){DET.mBody?put(DET.mBody,true):e=null}
  else if(a==='hand'){DET.mHand?put(DET.mHand):RN.thumb?e=null:blank()}
  else if(a==='boxes'||a==='outside'){e=scratch('ht_ex',W,Hh);if(a==='outside'){e.x.fillStyle='#fff';e.x.fillRect(0,0,W,Hh);e.x.globalCompositeOperation='destination-out'}e.x.fillStyle='#fff';for(const b of TR.boxes)e.x.fillRect(ox+b.u*SW*k,oy+b.v*SH*k,b.w*SW*k,b.h*SH*k);e.x.globalCompositeOperation='source-over'}
  if(cm){if(!e){e=scratch('ht_ex',W,Hh);e.x.fillStyle='#fff';e.x.fillRect(0,0,W,Hh)}e.x.globalCompositeOperation='destination-in';e.x.drawImage(cm,0,0);e.x.globalCompositeOperation='source-over'}
  return e?e.c:null}

/* ===== 70-library: browsable looks with live hover previews ===== */
const R_='#A10700',DR_='#740700',CO_='#F47F74',LI_='#D4FD4F',W_='#FFFFFF',INK_='#0B0D10',GR_='#C4C8CB';
const CATS=['Halftone','Pixel & mosaic','Type & code','Tracking HUD','Glitch & dissolve','Interactive'];
const LIB=[
 {id:'plain',cat:0,name:'Original picture',set:{pattern:'none',base:'original',under:1}},
 {id:'classic',cat:0,name:'Classic dots',set:{pattern:'dots',dots:70,angle:45}},
 {id:'squares',cat:0,name:'Square grid',set:{pattern:'squares',angle:0,dots:60}},
 {id:'ringdots',cat:0,name:'Ring dots',set:{pattern:'ringdots',dots:56,angle:30}},
 {id:'lines',cat:0,name:'Lines',set:{pattern:'lines',dots:64,angle:20}},
 {id:'waves',cat:0,name:'Waves',set:{pattern:'waves',dots:54,angle:10}},
 {id:'colourdots',cat:0,name:'Colour dots',set:{pattern:'dots',mode:'image',dots:80,angle:30}},
 {id:'photodots',cat:0,name:'Blurred photo + dots',set:{base:'soft',under:.85,soft:.7,pattern:'dots',dots:90,scale:.55,sizeBy:'both',angle:0}},
 {id:'pixeldither',cat:1,name:'Pixel dither',set:{pattern:'pixels',dots:90,angle:0,gap:.08,ink:LI_}},
 {id:'noisepix',cat:1,name:'Noise pixels',set:{pattern:'pixels',dither:'noise',flick:6,dots:120,angle:0,gap:.1,ink:CO_}},
 {id:'mosaic',cat:1,name:'Colour mosaic',set:{pattern:'mosaic',dots:48,angle:0,gap:.1,levels:6,mode:'map',pal:[INK_,DR_,R_,CO_,LI_,W_],contrast:1.4}},
 {id:'boxcells',cat:1,name:'Boxed cells',set:{pattern:'boxcells',dots:36,angle:0,levels:5,mode:'mixed',pal:[W_,'#F5D76E',CO_,R_,'#5B7BFF'],contrast:1.3}},
 {id:'braille',cat:1,name:'Braille',set:{pattern:'braille',dots:46,angle:0}},
 {id:'led',cat:1,name:'LED matrix',set:{pattern:'led',dots:80,angle:0,glow:.5,glowSize:.3,contrast:1.4}},
 {id:'asciibloom',cat:2,name:'ASCII bloom',set:{pattern:'ascii',charset:'classic',dots:80,scale:1.1,angle:0,base:'soft',under:.6,soft:.55,contrast:1.5}},
 {id:'binary',cat:2,name:'Binary rain',set:{pattern:'ascii',charset:'binary',charMode:'random',flick:10,dots:70,angle:0,ink:LI_,glow:.4}},
 {id:'katakana',cat:2,name:'Katakana flicker',set:{pattern:'ascii',charset:'kata',charMode:'random',flick:8,dots:60,angle:0,ink:LI_,glow:.5}},
 {id:'cyr',cat:2,name:'Cyrillic',set:{pattern:'ascii',charset:'cyr',dots:80,angle:0,ink:W_}},
 {id:'code',cat:2,name:'Code symbols',set:{pattern:'ascii',charset:'code',dots:80,angle:0,ink:CO_}},
 {id:'plusdash',cat:2,name:'Plus and dash',set:{pattern:'ascii',charset:'mix',dots:90,scale:1.1,angle:0,base:'soft',under:.45,soft:.6,contrast:1.5}},
 {id:'loader',cat:2,name:'Loader dots',set:{pattern:'ascii',charset:'loader',dots:60,angle:0,ink:W_,glow:.3}},
 {id:'blocks',cat:2,name:'Block shades',set:{pattern:'ascii',charset:'blocks',dots:60,angle:0,ink:GR_}},
 {id:'surveil',cat:3,name:'Surveillance',set:{pattern:'none',base:'mono',under:1,grain:.45,scan:.12,dRegion:true,trkCount:5,dotsOn:true,dotStyle:'glow',dotSize:3.4,dotCol:'#FF6A2B',boxOn:true,boxStyle:'double',hudCol:'#FF6A2B',lnMode:'ray',lnW:1.4,glow:.35,glowSize:.2}},
 {id:'surveilp',cat:3,ai:1,name:'Surveillance · person',set:{pattern:'none',base:'mono',under:1,grain:.45,scan:.12,dFace:true,dBody:true,parts:true,dotsOn:true,dotStep:5,dotStyle:'glow',dotSize:3.2,dotCol:'#FF6A2B',boxOn:true,boxStyle:'double',hudCol:'#FF6A2B',lnMode:'ray',lnW:1.4,glow:.35,glowSize:.2}},
 {id:'facescan',cat:3,ai:1,name:'Face scan',set:{pattern:'none',base:'mono',under:1,dFace:true,parts:true,boxOn:true,boxStyle:'corners',lblMode:'names',hudCol:LI_,lnMode:'mesh',dotsOn:true,dotStep:9,dotStyle:'ring',dotSize:2.2,dotCol:LI_,glow:.25}},
 {id:'skeleton',cat:3,ai:1,name:'Body skeleton',set:{pattern:'none',base:'mono',under:1,dBody:true,parts:true,boxOn:true,boxStyle:'corners',lblMode:'names',hudCol:W_,lnMode:'skeleton',lnW:1.6,dotsOn:true,dotStyle:'glow',dotSize:3.4,dotCol:CO_,glow:.3}},
 {id:'handcode',cat:3,ai:1,name:'Hand code',set:{pattern:'none',base:'original',under:1,dHand:true,boxOn:true,boxStyle:'frame',lblMode:'code',hudCol:W_,lnMode:'skeleton',lnW:1.2,dotsOn:true,dotStyle:'plus',dotSize:2.4,dotCol:CO_}},
 {id:'xrayweb',cat:3,name:'X-ray data web',set:{pattern:'none',base:'xray',under:1,dRegion:true,trkCount:5,boxOn:true,boxStyle:'tag',boxIn:'original',lblMode:'words',words:'butterfly.png, flowers.jpeg, object.peony, xray.effect, not.found, .stem, 647.7468',lnMode:'nearest',hudCol:'#E8EEF2',grain:.4}},
 {id:'whiteglow',cat:3,name:'White glow boxes',set:{pattern:'none',base:'white',under:1,thr:.58,glow:.8,glowSize:.7,dRegion:true,trkCount:6,boxOn:true,boxStyle:'handles',boxIn:'poster',levels:5,lnMode:'nearest',hudCol:W_}},
 {id:'crosslock',cat:3,name:'Crosshair lock',set:{pattern:'none',base:'original',under:1,dRegion:true,trkCount:3,boxOn:true,boxStyle:'frame',cross:'first',lblMode:'numbers',hudCol:'#FF2D2D',grain:.2}},
 {id:'databoxes',cat:3,name:'Data boxes',set:{pattern:'none',base:'none',dRegion:true,trkCount:12,boxOn:true,boxStyle:'frame',boxIn:'original',lblMode:'id',lnMode:'chain',lnW:.9,hudCol:W_,grain:.3}},
 {id:'motion',cat:3,name:'Motion detector',set:{pattern:'none',base:'mono',under:1,dMotion:true,boxOn:true,boxStyle:'corners',lblMode:'xy',hudCol:LI_,dotsOn:true,dotStyle:'ring',dotCol:LI_}},
 {id:'hudframe',cat:3,name:'Retro HUD frame',set:{pattern:'led',dots:70,angle:0,glow:.9,glowSize:.4,contrast:1.4,hud:true,hudHead:'track | /// | design',hudFoot:'lab | /// | galvure',dRegion:true,trkCount:4,boxOn:true,boxStyle:'corners',lblMode:'words',words:'peace, energy, craft, form',hudCol:W_,grain:.2}},
 {id:'gridgl',cat:4,name:'Grid displacement',set:{pattern:'none',base:'mono',under:1,glitch:.7,glMode:'blocks',glBlock:5,glRate:10,glow:.5,glowSize:.4}},
 {id:'slicegl',cat:4,name:'Slice glitch',set:{pattern:'dots',dots:90,angle:0,glitch:.6,glMode:'slices',glBlock:4,glRate:12,rgb:.5}},
 {id:'smear',cat:4,name:'Smear',set:{pattern:'none',base:'original',under:1,glitch:.7,glMode:'smear',glBlock:3,glRate:8}},
 {id:'dust',cat:4,name:'Dust dissolve',set:{pattern:'dots',dots:110,scale:.8,mode:'image',diss:.55,dissDir:'out',dissAnim:'breathe',jitter:.5,sizeVar:.6,angle:0}},
 {id:'pearls',cat:4,name:'Pearl cloud',set:{pattern:'dots',dots:46,scale:1.25,shade:true,jitter:.6,sizeVar:.7,ink:'#F3E9E6',diss:.12,angle:0}},
 {id:'pixelpop',cat:4,name:'Pixel pop',set:{pattern:'mosaic',dots:36,angle:0,gap:.06,mode:'image',diss:.4,dissDir:'wind',dissAnim:'breathe',jitter:.1}},
 {id:'rgbsplit',cat:4,name:'RGB split',set:{pattern:'dots',dots:80,rgb:.8,scan:.25,angle:45}},
 {id:'lens',cat:5,cur:1,name:'Magic lens',set:{pattern:'dots',dots:80,cursor:'lens',curSize:.4}},
 {id:'reveal',cat:5,cur:1,name:'Reveal circle',set:{pattern:'dots',dots:80,cursor:'reveal',curSize:.4}},
 {id:'trail',cat:5,cur:1,name:'Paint trail',set:{pattern:'squares',dots:64,angle:0,cursor:'trail',curSize:.3}},
 {id:'repel',cat:5,cur:1,name:'Repel dots',set:{pattern:'dots',dots:70,cursor:'repel',curStr:.9,curSize:.45}},
 {id:'attract',cat:5,cur:1,name:'Attract dots',set:{pattern:'dots',dots:70,cursor:'attract',curStr:.8,curSize:.45}},
 {id:'magnify',cat:5,cur:1,name:'Magnify',set:{pattern:'dots',dots:60,cursor:'magnify',curStr:.8,curSize:.45}},
 {id:'ripple',cat:5,cur:1,name:'Water ripple',set:{pattern:'dots',dots:70,cursor:'ripple',curStr:.9,curSize:.6}},
 {id:'glzone',cat:5,cur:1,name:'Glitch zone',set:{pattern:'mosaic',dots:70,angle:0,mode:'image',glitch:.1,glMode:'slices',glBlock:4,glRate:12,cursor:'glitch',curSize:.5,curStr:.9}},
 {id:'hudcursor',cat:5,cur:1,name:'HUD follows cursor',set:{pattern:'none',base:'mono',under:1,dRegion:true,trkCount:7,boxOn:true,boxStyle:'corners',lnMode:'cursor',curHud:true,cross:'cursor',hudCol:LI_,lblMode:'xy'}},
 {id:'hoverxray',cat:5,cur:1,name:'Hover x-ray',set:{pattern:'none',base:'original',under:1,dRegion:true,trkCount:8,boxOn:true,boxStyle:'tag',boxIn:'xray',elemHover:true,lblMode:'names',hudCol:W_}},
 {id:'subjpush',cat:5,ai:1,name:'Subject push',set:{pattern:'dots',dots:70,subj:'repel',subjStr:.8,dFace:true,dBody:true,dHand:true}}
];
/* GALVURE Lab app: extra engines join the library */
const CAT3D=new Set();if(typeof LABX!=='undefined'){LABX.cats.forEach(c=>{CATS.push(c.name);if(c.three)CAT3D.add(CATS.length-1)});LABX.items.forEach(it=>LIB.push({id:it.id,cat:CATS.indexOf(it.cat),name:it.name,set:{__x:it}}))}
const LK_KEEP=['src','flip','zoom','dx','dy','bg','bgc','stamp','mask','ascii','path','look'];
function lookState(S,patch){const o=JSON.parse(JSON.stringify(S));for(const k of Object.keys(STATE0))if(!LK_KEEP.includes(k))o[k]=JSON.parse(JSON.stringify(STATE0[k]));o.pins=[];Object.assign(o,JSON.parse(JSON.stringify(patch)));return o}
function thumbIn(){const lab=window.__lab;return lab&&lab.LY&&lab.LY.on&&lab.LY.baseCv&&lab.LY.baseCv.sig?lab.LY.baseCv:undefined}
function renderLookTo(cv,S,patch,t){if(patch&&patch.__x)return patch.__x.preview(cv,S,t,thumbIn());const S2=lookState(S,patch),x=cv.getContext('2d'),w=cv.width,h=cv.height;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,w,h);x.fillStyle=S.bg==='none'?'#1E232B':(S.bgc||'#1E232B');x.fillRect(0,0,w,h);RN.thumb=true;try{TOOL.render(cv,w,h,S2,t,thumbIn())}catch(e){console.error('look preview failed',e)}finally{RN.thumb=false}}
function mountLibrary(d,S,api){
  let q='',hover=null,raf=0,gen=0,lastKey='';const wrap=document.createElement('div'),search=document.createElement('input');search.type='text';search.placeholder='Search effects';search.setAttribute('aria-label','Search effects');search.className='libsearch';wrap.appendChild(search);d.appendChild(wrap);
  const cards=new Map(),secs=CATS.map(c=>{const s=document.createElement('section'),h=document.createElement('h4'),g=document.createElement('div');h.textContent=c;h.className='libh';g.className='tiles';g.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';g.style.gap='6px';s.append(h,g);wrap.appendChild(s);return{s,g}});
  function filter(){const t=q.trim().toLowerCase();cards.forEach(c=>{c.el.hidden=!!t&&!c.look.name.toLowerCase().includes(t)});const w3=document.body.dataset.ws==='3d';secs.forEach((x,i)=>{x.s.hidden=![...x.g.children].some(e=>!e.hidden)||(CAT3D.has(i)!==w3)})}
  search.oninput=()=>{q=search.value;filter()};
  LIB.forEach((L,i)=>{const b=document.createElement('button');b.type='button';b.className='tile';b.dataset.id=L.id;b.style.setProperty('--i',i);b.setAttribute('aria-label',L.name);b.title=L.name;
    const cv=document.createElement('canvas');cv.className='th';cv.width=cv.height=96;const em=document.createElement('em');em.textContent=L.name;b.append(cv,em);
    if(L.ai||L.cur){const bd=document.createElement('i');bd.textContent=L.ai?'AI':'Cursor';bd.title=L.ai?'Uses face / body / hand detection. The preview shows regions until a person is in the picture.':'Reacts to the pointer';bd.style.cssText='position:absolute;top:5px;right:5px;font:700 9px/1 Archivo,sans-serif;letter-spacing:.04em;padding:3px 5px;border-radius:6px;background:rgba(11,13,16,.78);color:#D4FD4F;font-style:normal;pointer-events:none';b.style.position='relative';b.appendChild(bd)}
    b.onclick=()=>{const lab=window.__lab;if(lab&&lab.lyEffect)lab.lyEffect(S=>applyLook(L));else applyLook(L);api.changed('look')};
    if(window.__lab&&window.__lab.LY.on){const ad=document.createElement('i');ad.textContent='+';ad.title='Add as a new layer';ad.setAttribute('role','button');ad.setAttribute('aria-label','Add '+L.name+' as a new layer');ad.className='addly';ad.onclick=ev=>{ev.stopPropagation();window.__lab.lyAdd(S=>applyLook(L))};b.appendChild(ad)}
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='touch'||document.hidden||document.body.dataset.suite==='1'&&PV.m==='auto')return;hover=L.id;const loop=()=>{if(hover!==L.id)return;renderLookTo(cv,S,L.set,performance.now()/1000%LOOP);raf=requestAnimationFrame(loop)};cancelAnimationFrame(raf);loop()});
    b.addEventListener('pointerleave',()=>{if(hover===L.id){hover=null;cancelAnimationFrame(raf);renderLookTo(cv,S,L.set,LOOP*.25)}});
    secs[L.cat].g.appendChild(b);cards.set(L.id,{el:b,cv,look:L})});
  /* GALVURE Lab app: thumbnails are drawn only when their tile is on screen (hidden 3D categories never wake WebGL) */
  const vis=new Set(),drawn=new Set();let io=null;
  function pump(){const g=gen,todo=[...vis].filter(id=>!drawn.has(id));let i=0;(function next(){if(g!==gen||i>=todo.length)return;const id=todo[i++];if(drawn.has(id))return next();drawn.add(id);const c=cards.get(id);if(c&&!document.hidden&&!document.body.classList.contains('inhome')&&c.el.getClientRects().length)renderLookTo(c.cv,S,c.look.set,LOOP*.25);else drawn.delete(id);setTimeout(next,80)})()}
  function build(){++gen;drawn.clear();if(!io){io=new IntersectionObserver(es=>{es.forEach(e=>{const id=e.target.dataset.id;if(e.isIntersecting)vis.add(id);else vis.delete(id)});pump()},{rootMargin:'160px'});cards.forEach(c=>io.observe(c.el))}pump()}
  filter();setTimeout(build,50);
  return{sync(){filter();wrap.querySelectorAll('.tile').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===S.look));
    const key=(window.__lab&&window.__lab.LY.on?window.__lab.LY.baseSig:(MED?MED.name+(MED.kind):'s'+S.src))+'|'+DIRTY+'|'+(LUM?SW+'x'+SH:'');if(key!==lastKey&&LUM){lastKey=key;clearTimeout(mountLibrary._t);mountLibrary._t=setTimeout(build,250)}}}}
function applyLook(L){if(L.set&&L.set.__x){L.set.__x.apply(PT.S);return}PT.S.fx='halftone';const S=PT.S,o=lookState(S,L.set);for(const k of Object.keys(STATE0)){if(LK_KEEP.includes(k))continue;S[k]=o[k]}S.look=L.id;S.pins=[]}

/* ===== 90-tool: state, panel and render ===== */
const STATE0={src:'bloom',look:'',flip:false,zoom:1,dx:0,dy:0,
  pattern:'dots',dots:70,scale:1,angle:45,sizeBy:'size',grow:'light',contrast:1.2,bright:0,wave:.35,waveLen:.6,
  charset:'classic',ascii:' .:-=+*#%@',charMode:'ramp',flick:6,stamp:null,gap:.12,levels:6,dither:'bayer',shade:false,jitter:0,sizeVar:0,
  diss:0,dissDir:'out',dissRange:.35,dissAnim:'static',
  mode:'ink',ink:'#FFFFFF',grad:['#740700','#A10700','#F47F74','#D4FD4F'],pal:['#0B0D10','#740700','#F47F74','#D4FD4F','#FFFFFF'],
  base:'original',under:0,soft:.5,xtint:'#9EC8FF',thr:.5,
  glow:0,glowSize:.5,glowThr:1,grain:0,scan:0,rgb:0,glitch:0,glMode:'slices',glBlock:6,glRate:12,
  dFace:false,dBody:false,dHand:false,dRegion:false,dMotion:false,trkCount:6,parts:false,
  boxOn:false,boxStyle:'frame',boxW:1.6,boxIn:'same',hudCol:'#FFFFFF',lblMode:'none',words:'signal, tracking, object, motion',lblSize:11,
  lnMode:'none',lnW:1.2,lnDash:false,dotsOn:false,dotStyle:'glow',dotSize:3.2,dotStep:6,dotCol:'#FFFFFF',cross:'off',hud:false,hudHead:'track | /// | galvure',hudFoot:'cam 01 | /// | live',
  apply:'all',tol:.18,keep:'picture',mask:maskDefault(),
  cursor:'off',curSize:.4,curStr:.7,curSrc:'live',path:null,curHud:false,elemHover:false,pins:[],subj:'off',subjStr:.6,
  bg:'ink',bgc:'#1E232B'};
const LKEYS=Object.keys(STATE0).filter(k=>!['src','look','flip','zoom','dx','dy','bg','bgc','stamp','path','pins'].includes(k));
const sl=(key,label,min,max,step,show)=>({type:'slider',key,label,min,max,step,show}),ch=(key,items,show)=>({type:'chips',key,items,show}),tg=(key,label,show)=>({type:'toggle',key,label,show});
const ANYP=S=>!['none'].includes(S.pattern),CELL=S=>!['none','lines','waves','concentric','spiral'].includes(S.pattern);
const hctl=(html,mount)=>({type:'html',html,mount});
const multi=(items)=>hctl('<div class="chips"></div>',(d,S,api)=>{const box=d.firstChild,bs=items.map(([lab,key])=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=lab;b.onclick=()=>{S[key]=!S[key];api.changed(key)};box.appendChild(b);return[b,key]});return{sync(){bs.forEach(([b,k])=>b.setAttribute('aria-pressed',!!S[k]))}}});
const txt=(key,label,show,max)=>hctl('<div class="fields"><input type="text"></div>',(d,S,api)=>{const i=d.querySelector('input');i.maxLength=max||60;i.placeholder=label;i.setAttribute('aria-label',label);i.oninput=()=>{S[key]=i.value;api.changed(key)};return{sync(){if(document.activeElement!==i)i.value=S[key];d.hidden=show?!show(S):false}}});
const note=(text,show)=>hctl('<p class="note" style="margin:6px 0 0;opacity:.7;font-size:12px;line-height:1.4"></p>',(d,S)=>{d.firstChild.textContent=text;return{sync(){d.hidden=show?!show(S):false}}});

const TOOL={
  studio:{elements:true,defaultSample:'bloom',samples:['sphere','card','type','ramp','bloom'].map(id=>({id,label:id[0].toUpperCase()+id.slice(1),draw:(x,w,h)=>SAMPLES[id](x,w,h)})),library:{title:'Effects',mount:(d,S,api)=>mountLibrary(d,S,api)}},
  layers:{shared:['stamp','path'],name:S=>{const L=LIB.find(l=>l.id===S.look);if(L)return L.name;const P=PATS.find(p=>p[0]===S.pattern);return P?P[1]:''}},
  id:'halftone-lab',name:'Halftone Lab',filePrefix:'GALVURE_HALFTONE_',loopSeconds:4,hint:'Drag to move the selected element',maskTab:'track',zoomKey:'zoom',scaleKey:'scale',
  state:STATE0,
  pose:['dots','angle','contrast','bright','scale','wave','diss','glow','grain','glitch','under','jitter','curStr','curSize','subjStr','mask.x','mask.y','mask.w','mask.h','mask.soft'],
  noLook:[],presetKeys:LKEYS.concat(['look']),presetTitle:'My looks',
  tabs:[
   {id:'effect',label:'Effect',icon:'<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="5" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="16" cy="16" r="1.6"/></svg>',sections:[
    {title:'Pattern',hint:'21 built in, plus your own',controls:[{type:'tiles',key:'pattern',cols:5,items:PATS.map(([id,label])=>({id,label,draw:(x,w,h)=>patThumb(x,w,h,id)}))}]},
    {title:'Size and angle',controls:[sl('dots','Cells across',16,220,1,ANYP),sl('scale','Shape size',.3,1.5,.01,ANYP),sl('angle','Angle',0,90,1,S=>!['none','concentric','spiral'].includes(S.pattern)),
      ch('sizeBy',[['Tone changes size','size'],['Tone changes opacity','opacity'],['Both','both']],S=>!['none','mosaic','boxcells','pixels','ascii','bits','braille','led'].includes(S.pattern))]},
    {title:'Pattern details',hint:'options for the chosen pattern',controls:[
      ch('charset',CHARSET_LABELS,S=>S.pattern==='ascii'),txt('ascii','Your characters, from empty to full',S=>S.pattern==='ascii'&&S.charset==='custom',24),
      ch('charMode',[['Tone picks the character','ramp'],['Random characters','random']],S=>S.pattern==='ascii'),
      sl('flick','Flicker steps per loop',1,24,1,S=>(S.pattern==='ascii'&&S.charMode==='random')||(S.pattern==='pixels'&&S.dither==='noise')),
      ch('dither',[['Ordered pixels','bayer'],['Random pixels','noise']],S=>S.pattern==='pixels'),
      sl('gap','Gap between cells',0,.5,.01,S=>S.pattern==='mosaic'||S.pattern==='pixels'),
      sl('levels','Tone levels',2,10,1,S=>S.pattern==='mosaic'||S.pattern==='boxcells'||S.base==='poster'||S.boxIn==='poster'),
      tg('shade','Shaded pearls',S=>S.pattern==='dots'||S.pattern==='hex'),
      sl('jitter','Scatter',0,1,.01,CELL),sl('sizeVar','Size variety',0,1,.01,CELL),
      {type:'file',label:'Add a shape (PNG, SVG) for the Shape pattern',accept:'image/png,image/svg+xml,image/webp',note:'Use a shape with a transparent background, or dark on white. It is repeated and scaled by tone.',
        onfile:async(f,S,api)=>{const r=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(f)});S.stamp=r;await loadStamp(r);S.pattern='stamp';api.changed('stamp')}}]},
    {title:'Tone and wave',controls:[ch('grow',[['Grows in light areas','light'],['Grows in dark areas','dark']]),sl('contrast','Contrast',.4,2.5,.01),sl('bright','Brightness',-.5,.5,.01),sl('wave','Wave strength',0,1,.01),sl('waveLen','Wave length',.2,2,.01,S=>S.wave>0)]},
    {title:'Dissolve',hint:'cells drift away',fold:true,controls:[sl('diss','Amount',0,1,.01,CELL),ch('dissDir',[['Outwards','out'],['Up','up'],['Wind','wind'],['Random','rand']],CELL),sl('dissRange','Distance',.05,1,.01,CELL),ch('dissAnim',[['Static','static'],['Breathes in a loop','breathe']],CELL)]},
    {title:'Colour',controls:[ch('mode',[['One colour','ink'],['Gradient','gradient'],['Picture colours','image'],['Tone map','map'],['Mixed palette','mixed']]),
      {type:'color',key:'ink',label:'Colour',show:S=>S.mode==='ink'},{type:'gradient',key:'grad',show:S=>S.mode==='gradient'},{type:'gradient',key:'pal',show:S=>S.mode==='map'||S.mode==='mixed'}]},
    {title:'Picture under the pattern',hint:'blurred, x-ray, white shape...',controls:[ch('base',[['Original','original'],['X-ray','xray'],['Negative','negative'],['Mono','mono'],['Poster','poster'],['White shape','white'],['Soft blur','soft'],['None','none']]),
      sl('under','How much shows',0,1,.01),sl('soft','Blur',0,1,.01,S=>S.base==='soft'),sl('thr','Threshold',.1,.9,.01,S=>S.base==='white'),{type:'color',key:'xtint',label:'X-ray tint',show:S=>S.base==='xray'}]},
    {title:'Finish',controls:[sl('glow','Glow',0,1.5,.01),sl('glowSize','Glow size',0,1,.01,S=>S.glow>0),sl('grain','Grain',0,1,.01),sl('scan','Scanlines',0,1,.01),sl('rgb','Colour split',0,1,.01)]},
    {title:'Glitch',hint:'moves in a loop',controls:[sl('glitch','Glitch',0,1,.01),ch('glMode',[['Slices','slices'],['Blocks','blocks'],['Smear','smear']],S=>S.glitch>0||S.cursor==='glitch'),sl('glBlock','Block size',1,20,1,S=>S.glitch>0||S.cursor==='glitch'),sl('glRate','Steps per loop',1,30,1,S=>S.glitch>0||S.cursor==='glitch')]}]},
   {id:'track',label:'Track',icon:'<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="10" r="5.5"/><path d="M10 2v4M10 14v4M2 10h4M14 10h4"/></svg>',sections:[
    {title:'Detect',hint:'what the boxes and points follow',controls:[multi([['Face','dFace'],['Body','dBody'],['Hands','dHand'],['Regions','dRegion'],['Motion','dMotion']]),
      sl('trkCount','How many regions',1,14,1,S=>S.dRegion),tg('parts','Also eyes, mouth, head, torso, hands',S=>S.dFace||S.dBody),
      hctl('<p style="margin:6px 0 0;opacity:.8;font-size:12px;line-height:1.4" data-st></p>',d=>{const el=d.querySelector('[data-st]');const upd=()=>{const s=PT.S;if(!s)return;let tx='Regions and edges work on any picture. Face, Body and Hands use an offline AI model that loads the first time you switch it on.';
          if(DET.err)tx='Detection problem: '+DET.err;else if(DET.loading)tx=DET.loading;else if(DET.busy&&!DET.status)tx='Detecting…';else if(DET.status)tx='Found: '+DET.status;if(el.textContent!==tx)el.textContent=tx};upd();const id=setInterval(()=>{if(!d.isConnected){clearInterval(id);return}upd()},500);return{sync:upd}})]},
    {title:'Boxes',controls:[tg('boxOn','Show boxes'),ch('boxStyle',[['Frame','frame'],['Corners','corners'],['Tag','tag'],['Double','double'],['Handles','handles'],['Cross','cross']],S=>S.boxOn),
      ch('boxIn',[['Same picture inside','same'],['Original inside','original'],['X-ray inside','xray'],['Negative inside','negative'],['Poster inside','poster'],['Pixels inside','pixel'],['White inside','white']],S=>S.boxOn),sl('boxW','Line weight',.5,6,.1),{type:'color',key:'hudCol',label:'Overlay colour (boxes, lines, text)'}]},
    {title:'Labels',controls:[ch('lblMode',[['None','none'],['Numbers','numbers'],['x / y','xy'],['ID','id'],['Names','names'],['My words','words'],['Code','code']]),txt('words','Words, separated by commas',S=>S.lblMode==='words',80),sl('lblSize','Text size',6,24,1,S=>S.lblMode!=='none'||S.hud)]},
    {title:'Lines and points',controls:[ch('lnMode',[['None','none'],['Nearest','nearest'],['Chain','chain'],['Star','star'],['Right angles','elbow'],['Rays','ray'],['To cursor','cursor'],['Skeleton','skeleton'],['Face mesh','mesh']]),sl('lnW','Line weight',.4,5,.1,S=>S.lnMode!=='none'),tg('lnDash','Dashed lines',S=>S.lnMode!=='none'),
      tg('dotsOn','Feature points'),ch('dotStyle',[['Glow','glow'],['Solid','solid'],['Ring','ring'],['Plus','plus']],S=>S.dotsOn),sl('dotSize','Point size',1,10,.1,S=>S.dotsOn),sl('dotStep','Face point spacing',2,16,1,S=>S.dotsOn&&S.dFace),{type:'color',key:'dotCol',label:'Point colour',show:S=>S.dotsOn}]},
    {title:'Crosshair and frame',fold:true,controls:[ch('cross',[['No crosshair','off'],['First box','first'],['Every box','all'],['At cursor','cursor']]),tg('hud','Frame with header and footer'),txt('hudHead','Header: left | centre | right',S=>S.hud,60),txt('hudFoot','Footer: left | centre | right',S=>S.hud,60)]},
    {title:'Where the effect applies',controls:[ch('apply',[['Everything','all'],['Object only','object'],['Background only','background'],['Face','face'],['Body','body'],['Around the body','notbody'],['Hands','hand'],['Inside boxes','boxes'],['Outside boxes','outside']]),
      sl('tol','Cut-out strictness',.03,.6,.01,S=>S.apply==='object'||S.apply==='background'),ch('keep',[['Keep the picture elsewhere','picture'],['Transparent elsewhere','clear']]),{type:'mask',key:'mask'}]}]},
   {id:'interact',label:'Interact',icon:'<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3l11 6.5-5 1.5-2 5z"/></svg>',sections:[
    {title:'Cursor',hint:'move the pointer over the preview',controls:[ch('cursor',[['Off','off'],['Reveal','reveal'],['Lens','lens'],['Trail','trail'],['Repel','repel'],['Attract','attract'],['Magnify','magnify'],['Ripple','ripple'],['Glitch zone','glitch']]),
      sl('curSize','Size',.1,1,.01,S=>S.cursor!=='off'),sl('curStr','Strength',.1,1,.01,S=>S.cursor!=='off'),
      ch('curSrc',[['Mouse or finger','live'],['Moves by itself','auto'],['My recorded path','rec']]),
      hctl('<div class="chips"><button class="chip" type="button" data-a="rec">Record my pointer for one loop</button></div>',(d,S,api)=>{const b=d.querySelector('button');b.onclick=()=>{if(PT.recState){PT.recState='';api.say('Recording stopped.');return}PT.recState='wait';PT.lastIdx=-1;api.say('Move the pointer over the preview. Recording starts at the next loop start and lasts one loop.')};return{sync(){b.setAttribute('aria-pressed',!!PT.recState);b.textContent=PT.recState?'Recording… (click to cancel)':S.path?'Record the pointer again':'Record my pointer for one loop'}}}),
      tg('curHud','Crosshair box follows the cursor')]},
    {title:'Element',hint:'boxes react to the pointer',controls:[tg('elemHover','Boxes react: hover shows the inside look, click pins'),
      hctl('<div class="chips"><button class="chip" type="button">Clear pinned boxes</button></div>',(d,S,api)=>{const b=d.querySelector('button');b.onclick=()=>{S.pins=[];api.changed('pins')};return{sync(){b.hidden=!(S.pins&&S.pins.length)}}}),
      note('Switch Boxes on in Track and choose what the inside shows (for example X-ray inside).')]},
    {title:'Subject',hint:'detected faces, bodies and regions act like a cursor',controls:[ch('subj',[['Off','off'],['Repel','repel'],['Attract','attract'],['Magnify','magnify'],['Ripple','ripple']]),sl('subjStr','Strength',.1,1,.01,S=>S.subj!=='off'),note('Choose what to follow in Track, under Detect.')]}]}
  ],
  motions:[['Dissolve away',(c,D,mk)=>[mk(0,{diss:0}),mk(D,{diss:.9})]],['Glitch burst',(c,D,mk)=>[mk(0,{glitch:0}),mk(D/2,{glitch:.9}),mk(D,{glitch:0})]],['Glow pulse',(c,D,mk)=>[mk(0,{glow:.2}),mk(D/2,{glow:1}),mk(D,{glow:.2})]]],
  onChange(key,S){const inter=usesPointer(S),cv=document.getElementById('view');TOOL.drag=null;if(cv)cv.style.touchAction=inter?'none':'';const h=document.getElementById('hinttext');if(h)h.textContent=inter?'Move over the preview':'Drag to move the selected element'},
  async init(S,api){PT.api=api;PT.S=S;attachPointer();if(S.src==='own'||!SAMPLES[S.src])S.src='bloom';await setSource(S.src);if(S.stamp)await loadStamp(S.stamp);TOOL.onChange(null,S)},
  tick(dt,S){pointerTick(dt,S)},
  async onFile(file,S,api){try{await TOOL.useMedia(await MEDIA.load(file),S,api)}catch(e){api.say(e&&e.message||String(e),1)}},
  async useMedia(m,S,api){stopCam();if(MED&&MED.kind==='video')MED.el.pause();MED=m;SRC=null;S.src='own';DIRTY=true;
    if(m.dur>0)api.setLoop(Math.min(60,Math.max(1,m.dur)));const what=m.kind==='video'?'Video':m.kind==='anim'?'GIF':m.vector?'Vector':'Picture';
    api.say(what+' loaded: '+m.name+(m.dur?' ('+m.dur.toFixed(1)+' s)':'')+(m.pages>1?' (page '+m.page+' of '+m.pages+')':''));api.changed('src')},
  async beforeFrame(t,S,input){PT.exact=true;if(!input&&MED&&MED.kind==='video'){await MED.seek(t);DIRTY=true}feed(S,t,input);if(needML(S))await detectRun(S,true)},
  async recordStart(){PT.exact=false;if(MED&&MED.kind==='video')await MED.start()},
  afterExport(){PT.exact=false;if(MED&&MED.kind==='video')MED.stop();DIRTY=true},
  render(c,W,Hh,S,t,input){const x=c.getContext('2d');if(!feed(S,t,input))return;const thumb=RN.thumb;
    if(!thumb){if(needML(S))detectRun(S,false);if(!S._top)recordStep(S,t)}
    const m=Math.min(W,Hh),zz=input?1:S.zoom,ddx=input?0:S.dx,ddy=input?0:S.dy,k=Math.max(W/SW,Hh/SH)*zz,ox=W/2-(SW/2)*k-ddx*SW*k*.5,oy=Hh/2-(SH/2)*k-ddy*SH*k*.5;
    const needTR=S.boxOn||S.dotsOn||S.lnMode!=='none'||S.cross==='first'||S.cross==='all'||S.subj!=='off'||S.apply==='boxes'||S.apply==='outside'||S.elemHover;
    const TR=needTR?getTracks(S):{boxes:[],dots:[],segs:[]};const P=usesPointer(S)?ptr(S,t):null;
    const pins=new Set(thumb?[]:S.pins||[]);let hov=null;
    if(S.elemHover&&P){let best=1e18;const px=P[0]*W,py=P[1]*Hh;for(const b of TR.boxes){const bx=ox+b.u*SW*k,by=oy+b.v*SH*k,bw=b.w*SW*k,bh=b.h*SH*k;if(px>=bx&&px<=bx+bw&&py>=by&&py<=by+bh&&bw*bh<best){best=bw*bh;hov=b.id}}}
    if(!thumb&&PT.click){PT.click=false;if(S.elemHover&&hov){const i=S.pins.indexOf(hov);i>=0?S.pins.splice(i,1):S.pins.push(hov);setTimeout(()=>PT.api&&PT.api.changed('pins'),0)}}
    const cell=m/S.dots,toneAt=pointTone(S,k,ox,oy,cell,W,Hh,t),colAt=pointColour(S,k,ox,oy,W,Hh),fields=makeFields(S,TR,k,ox,oy,m,P,W,Hh);
    const drawEff=q=>{if(S.under>0&&S.base!=='none'){const cv=baseCv(S,S.base);if(cv){q.globalAlpha=S.under;drawPic(q,cv,ox,oy,k);q.globalAlpha=1}}drawPattern(q,W,Hh,S,toneAt,colAt,cell,t,fields)};
    const drawOrig=S.keep==='picture'&&!S._top?q=>drawPic(q,SRCCV,ox,oy,k):null;
    const cm=cursorMask(S,W,Hh,t,P),extra=buildExtra(S,W,Hh,k,ox,oy,TR,cm);
    maskBlend(x,W,Hh,S.mask,drawOrig,drawEff,extra);
    if(S.glitch>0)glitchPass(x,W,Hh,S,t,P);if(S.rgb>0)rgbPass(x,W,Hh,S,t);
    boxInside(x,W,Hh,S,TR,k,ox,oy,hov,pins);
    if(S.boxOn||S.dotsOn||S.hud||S.cross!=='off'||S.curHud||S.lnMode!=='none')drawHUD(x,W,Hh,S,TR,k,ox,oy,P,hov,pins,t);
    glowPass(x,W,Hh,S);grainPass(x,W,Hh,S,t);scanPass(x,W,Hh,S)}
};
const DRAGFN=function(dx,dy,S){const k=.004/S.zoom;S.dx=Math.max(-1,Math.min(1,S.dx-dx*k));S.dy=Math.max(-1,Math.min(1,S.dy-dy*k))};
TOOL.drag=DRAGFN;
TOOL.useLook=id=>{const L=LIB.find(q=>q.id===id);if(L)applyLook(L)};
async function useCam(S,api){try{api.say('Asking for the camera…');await startCam();S.src='cam';api.say('Webcam is on. Switch on Face, Body or Hands in Track to detect live.');api.changed('src')}catch(e){api.say(e&&e.name==='NotAllowedError'?'The camera was blocked. Allow it in the browser address bar and try again.':(e&&e.message)||String(e),1)}}
return TOOL;

})();
/* ===== GALVURE Lab app: the merged TOOL (Halftone engine + wrapped engines) ===== */
const TOOL=(function(){
const IC=d=>'<svg width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const ICON={grad:IC('<rect x="3" y="3" width="14" height="14" rx="3"/><path d="M3 12c4-1 7-6 14-6"/>'),col:IC('<path d="M10 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z"/>'),
  fin:IC('<path d="M10 2.5l1.8 4.7 4.7 1.8-4.7 1.8L10 15.5l-1.8-4.7L3.5 9l4.7-1.8z"/>'),lines:IC('<path d="M3 15l5-9 4 6 5-8"/>'),ground:IC('<path d="M3 7h14M3 12h14M7 3v14M12 3v14"/>'),
  obj:IC('<path d="M10 2.5l6.5 3.7v7.6L10 17.5l-6.5-3.7V6.2z"/><path d="M3.5 6.2L10 10l6.5-3.8M10 10v7.5"/>'),foil:IC('<path d="M4 16L16 4"/><path d="M4 10l6-6M10 16l6-6"/>'),
  scene:IC('<circle cx="10" cy="10" r="6"/><path d="M4 10c3 2 9 2 12 0"/>'),cg:IC('<rect x="4" y="4" width="12" height="12"/><circle cx="10" cy="10" r="6"/><path d="M4 4l12 12"/>'),reveal:IC('<path d="M3 10h3l2-5 4 10 2-5h3"/>'),obj2:IC('<path d="M10 17s-6-3.8-6-8a3.5 3.5 0 0 1 6-2.4A3.5 3.5 0 0 1 16 9c0 4.2-6 8-6 8z"/>'),text:IC('<path d="M4 5h12M10 5v11"/>'),mask:IC('<circle cx="10" cy="10" r="6.5" stroke-dasharray="3 2.5"/>')};
const HTT=id=>HT.tabs.find(t=>t.id===id),onlyHT=S=>(S.fx||'halftone')==='halftone';
const cgT=id=>CGX.TOOL.tabs.find(t=>t.id===id);const ioT=id=>IOX.TOOL.tabs.find(t=>t.id===id);const lcT=id=>LCX.TOOL.tabs.find(t=>t.id===id);const ciT=id=>CIX.TOOL.tabs.find(t=>t.id===id);const msT=id=>MSX.TOOL.tabs.find(t=>t.id===id);const ggT=id=>GGX.TOOL.tabs.find(t=>t.id===id),bpT=id=>BPX.TOOL.tabs.find(t=>t.id===id),foT=id=>FOILE.TOOL.tabs.find(t=>t.id===id);
const secs=(tab,skip)=>tab.sections.filter(s=>!(skip||[]).includes(s.title));
const isFx=id=>S=>(S.fx||'halftone')===id;
/* Halftone tabs: unchanged, but only for halftone layers; its "where" section moves to the shared Mask tab */
const htWhere=HTT('track').sections.find(s=>s.title==='Where the effect applies');
const tabs=[
  Object.assign({},HTT('effect'),{show:onlyHT}),
  Object.assign({},HTT('track'),{show:onlyHT,sections:secs(HTT('track'),['Where the effect applies'])}),
  Object.assign({},HTT('interact'),{show:onlyHT}),
  {id:'gg-grad',label:'Gradient',icon:ICON.grad,show:isFx('gg'),sections:secs(ggT('look'),['Presets']).concat(ggT('shape').sections).map(s=>wrapSec('gg',s))},
  {id:'gg-col',label:'Colour',icon:ICON.col,show:isFx('gg'),sections:ggT('colour').sections.map(s=>wrapSec('gg',s))},
  {id:'gg-fin',label:'Finish',icon:ICON.fin,show:isFx('gg'),sections:ggT('finish').sections.map(s=>wrapSec('gg',s))},
  {id:'bp-lines',label:'Lines',icon:ICON.lines,show:isFx('bp'),sections:bpT('lines').sections.map(s=>wrapSec('bp',s))},
  {id:'bp-ground',label:'Ground',icon:ICON.ground,show:isFx('bp'),sections:bpT('ground').sections.map(s=>{const w=Object.assign({},s,{controls:s.controls.flatMap(c=>c.type==='background'?
      [{type:'toggle',key:'paper',label:'Paper behind the lines'},{type:'color',key:'bgc',label:'Paper colour',show:S=>S.paper}]:[c])});return wrapSec('bp',w)})},
  {id:'cg-guides',label:'Guides',icon:ICON.cg,show:isFx('cg'),sections:[wrapSec('cg',{title:'Logo from',controls:[{type:'chips',key:'from',items:[['The layers below','below'],['Own logo','own']]}]})].concat(cgT('guides').sections.map(s=>{
      if(s.title!=='Logo')return wrapSec('cg',s);
      return wrapSec('cg',Object.assign({},s,{controls:s.controls.map(c=>c.type==='tiles'||c.type==='file'?Object.assign({},c,{show:()=>S.cg&&S.cg.from==='own'}):c)}))}))},
  {id:'cg-grids',label:'Grids',icon:ICON.ground,show:isFx('cg'),sections:cgT('grids').sections.map(s=>wrapSec('cg',s))},
  {id:'cg-style',label:'Style',icon:ICON.lines,show:isFx('cg'),sections:secs(cgT('style'),['Look','Background']).map(s=>wrapSec('cg',s))},
  {id:'cg-reveal',label:'Reveal',icon:ICON.reveal,show:isFx('cg'),sections:cgT('reveal').sections.map(s=>s.title==='Framing'?wrapSec('cg',s,{show:St=>St.fx==='cg'&&St.cg&&St.cg.from==='own'}):wrapSec('cg',s))},
  {id:'io-icon',label:'Icon',icon:ICON.obj2,show:isFx('io'),sections:secs(ioT('icon'),['Looks']).map(s=>wrapSec('io',s))},
  {id:'io-col',label:'Colour',icon:ICON.col,show:isFx('io'),sections:ioT('look').sections.map(s=>wrapSec('io',Object.assign({},s,{title:s.title==='Accent and background'?'Accent':s.title,controls:s.controls.filter(c=>c.type!=='background')})))},
  {id:'io-text',label:'Text',icon:ICON.text,show:isFx('io'),sections:ioT('text').sections.map(s=>wrapSec('io',s))},
  {id:'io-motion',label:'Motion',icon:ICON.reveal,show:isFx('io'),sections:ioT('motion').sections.map(s=>wrapSec('io',s))},
  {id:'foil-design',label:'Object',icon:ICON.obj,show:isFx('foil'),sections:[wrapSec('foil',{title:'Object from',controls:[{type:'chips',key:'useBelow',items:[['Template or own file',false],['The layers below',true]]}]})].concat(foT('design').sections.map(s=>wrapSec('foil',Object.assign({},s,{show:undefined}),{show:St=>(St.fx||'halftone')==='foil'&&!(St.foil&&St.foil.useBelow)})))},
  {id:'foil-foil',label:'Foil',icon:ICON.foil,show:isFx('foil'),sections:foT('foil').sections.map(s=>wrapSec('foil',s))},
  {id:'foil-scene',label:'Scene',icon:ICON.scene,show:isFx('foil'),sections:secs(foT('scene'),['Background']).map(s=>wrapSec('foil',s))},
  {id:'lc-design',label:'Object',icon:ICON.obj,show:isFx('lc'),sections:secs(lcT('design'),['Looks']).map(s=>wrapSec('lc',s))},
  {id:'lc-form',label:'Form',icon:ICON.scene,show:isFx('lc'),sections:secs(lcT('form'),['Background']).map(s=>wrapSec('lc',s))},
  {id:'lc-metal',label:'Metal',icon:ICON.foil,show:isFx('lc'),sections:lcT('metal').sections.map(s=>wrapSec('lc',s))},
  {id:'lc-liquid',label:'Liquid',icon:ICON.col,show:isFx('lc'),sections:lcT('liquid').sections.map(s=>wrapSec('lc',s))},
  {id:'ci-icons',label:'Icons',icon:ICON.obj2,show:isFx('ci'),sections:ciT('icons').sections.map(s=>wrapSec('ci',s))},
  {id:'ci-look',label:'Look',icon:ICON.foil,show:isFx('ci'),sections:ciT('look').sections.map(s=>wrapSec('ci',s))},
  {id:'ci-set',label:'Set',icon:ICON.ground,show:isFx('ci'),sections:secs(ciT('set'),['Background']).map(s=>wrapSec('ci',s))},
  {id:'ci-motion',label:'Sparkle',icon:ICON.fin,show:isFx('ci'),sections:ciT('motion').sections.map(s=>wrapSec('ci',s))},
  {id:'ms-object',label:'Object',icon:ICON.obj,show:isFx('ms'),sections:[wrapSec('ms',{title:'Artwork from',controls:[{type:'chips',key:'art',items:[['The layers below','below'],['Own artwork','own']]}]})].concat(msT('object').sections.map(s=>{
      if(s.title!=='Artwork')return wrapSec('ms',s);
      return wrapSec('ms',Object.assign({},s,{controls:s.controls.map(c=>c.type==='file'||c.type==='html'?Object.assign({},c,{show:()=>S.ms&&S.ms.art==='own'}):c)}))}))},
  {id:'ms-look',label:'Look',icon:ICON.col,show:isFx('ms'),sections:msT('look').sections.map(s=>wrapSec('ms',s))},
  {id:'ms-light',label:'Light',icon:ICON.fin,show:isFx('ms'),sections:msT('light').sections.map(s=>wrapSec('ms',s))},
  {id:'ms-camera',label:'Camera',icon:ICON.scene,show:isFx('ms'),sections:msT('camera').sections.map(s=>wrapSec('ms',Object.assign({},s,{title:s.title==='Floor and background'?'Floor':s.title,controls:s.controls.filter(c=>c.type!=='background')})))},
  {id:'rs-inks',label:'Inks',icon:ICON.col,show:isFx('rs'),sections:RSX.TOOL.tabs[0].sections.map(s=>wrapSec('rs',s))},
  {id:'rs-screen',label:'Screen',icon:ICON.grad,show:isFx('rs'),sections:RSX.TOOL.tabs[1].sections.map(s=>wrapSec('rs',s))},
  {id:'fx2-treatment',label:'Treatment',icon:ICON.fin,show:isFx('fx2'),sections:FX2.TOOL.tabs[0].sections.map(s=>wrapSec('fx2',s))},
  {id:'fx3-technique',label:'Technique',icon:ICON.fin,show:isFx('fx3'),sections:FX3.TOOL.tabs[0].sections.map(s=>wrapSec('fx3',s))},
  {id:'mask',label:'Mask',icon:ICON.mask,sections:[{title:'Where the effect applies',controls:[
    ...htWhere.controls.filter(c=>c.type!=='mask').map(c=>Object.assign({},c,{show:S=>onlyHT(S)&&(!c.show||c.show(S))})),
    {type:'chips',key:'bp.keep',items:[['Keep the picture elsewhere','picture'],['Empty elsewhere','clear']],show:isFx('bp')},
    {type:'mask',key:'mask'}]}]}];
/* merged state: halftone keys at the top level (as before), each engine under its own key */
const strip=(o,ks)=>{ks.forEach(k=>delete o[k]);return o};
const state=Object.assign(jclone(HT.state),{fx:'halftone',
  gg:strip(jclone(GGX.TOOL.state),['bg','bgc']),
  bp:Object.assign(strip(jclone(BPX.TOOL.state),['bg','mask','zoom','dx','dy','src']),{paper:true}),
  cg:Object.assign(strip(jclone(CGX.TOOL.state),['bg','bgc','place']),{from:'below',place:''}),
  io:strip(jclone(IOX.TOOL.state),['bg','bgc']),
  lc:strip(jclone(LCX.TOOL.state),['bg','bgc']),
  ci:strip(jclone(CIX.TOOL.state),['bg','bgc']),
  ms:Object.assign(strip(jclone(MSX.TOOL.state),['bg','bgc']),{art:'below'}),
  rs:jclone(RSX.TOOL.state),
  fx2:jclone(FX2.TOOL.state),
  fx3:jclone(FX3.TOOL.state),
  foil:Object.assign(strip(jclone(FOILE.TOOL.state),['bg','bgc']),{useBelow:false})});
const pre=(id,ks)=>ks.map(k=>id+'.'+k);
const pose=HT.pose.concat(pre('gg',GGX.TOOL.pose),pre('bp',BPX.TOOL.pose.filter(k=>!/^(mask\.|zoom|dx|dy)/.test(k))),pre('cg',CGX.TOOL.pose.filter(k=>!/^(zoom|dx|dy)$/.test(k))),pre('io',IOX.TOOL.pose),pre('foil',FOILE.TOOL.pose),pre('lc',LCX.TOOL.pose),pre('ci',CIX.TOOL.pose),pre('ms',MSX.TOOL.pose),pre('rs',RSX.TOOL.pose),pre('fx2',FX2.TOOL.pose),pre('fx3',FX3.TOOL.pose));
const motions=(HT.motions||[]).concat((GGX.TOOL.motions||[]).map(m=>wrapMotion('gg','Gradient',m)),(BPX.TOOL.motions||[]).map(m=>wrapMotion('bp','Lines',m)),(CGX.TOOL.motions||[]).map(m=>wrapMotion('cg','Construction',m)),(IOX.TOOL.motions||[]).map(m=>wrapMotion('io','End card',m)),(FOILE.TOOL.motions||[]).map(m=>wrapMotion('foil','3D',m)),(LCX.TOOL.motions||[]).map(m=>wrapMotion('lc','Chrome',m)),(CIX.TOOL.motions||[]).map(m=>wrapMotion('ci','Icons',m)),(MSX.TOOL.motions||[]).map(m=>wrapMotion('ms','Mockup',m)),RSX.TOOL.motions.map(m=>wrapMotion('rs','Riso',m)));
const fxOf=st=>st&&st.fx||'halftone',EN=id=>ENGX[id]&&ENGX[id].T;
const T={
  id:'galvure-lab-app',name:'GALVURE Lab',filePrefix:'GALVURE_LAB_',loopSeconds:4,hint:HT.hint,maskTab:'mask',zoomKey:'zoom',scaleKey:'scale',
  studio:Object.assign({},HT.studio,{workspaces:['static','motion','3d'],wsDefault:'motion'}),
  layers:{shared:HT.layers.shared,name:st=>{const f=fxOf(st),L=LABX.items.find(i=>i.id===st.look);if(f!=='halftone')return L?L.name:ENGX[f].name;return HT.layers.name(st)}},
  state,pose,motions,tabs,noLook:[],presetKeys:HT.presetKeys.concat(['fx','gg','bp','cg','io','foil','lc','ci','ms','rs','fx2','fx3']),presetTitle:'My looks',
  get drag(){const f=fxOf(S);if(f==='halftone')return HT.drag;const E=EN(f);return E&&E.drag?(dx,dy)=>E.drag(dx,dy,PX(f)):null},set drag(v){},
  onChange(key,st){if(key&&key.indexOf('.')>0){const id=key.slice(0,key.indexOf('.')),E=EN(id);if(E&&E.onChange&&id!=='io')E.onChange(key.slice(id.length+1),PX(id))}HT.onChange(key,st)},
  async init(st,api){await HT.init(st,api);for(const id of Object.keys(ENGX)){const E=EN(id);if(E.init&&id!=='bp'&&id!=='io')try{await E.init(PX(id),wapi(id,api))}catch(e){console.warn(id,e)}}},
  tick(dt,st,drag){const f=fxOf(S);if(f==='halftone')return HT.tick(dt,st);const E=EN(f);if(E&&E.tick)E.tick(dt,PX(f),drag)},
  onFile:(f,st,api)=>HT.onFile(f,st,api),useMedia:(m,st,api)=>HT.useMedia(m,st,api),
  async beforeFrame(t,st,input){const f=fxOf(st);if(f==='halftone')return HT.beforeFrame(t,st,input);if(f==='foil'&&EN('foil').beforeFrame)await EN('foil').beforeFrame(t,st.foil);if(f==='ms')await EN('ms').beforeFrame(t,st.ms)},
  async recordStart(st){await HT.recordStart(st);if(fxOf(st)==='ms')await EN('ms').recordStart(st.ms)},
  afterExport(st){HT.afterExport(st);if(fxOf(st)==='ms')EN('ms').afterExport(st.ms)},
  render(c,W,H,st,t,input){const f=fxOf(st);if(f==='halftone')return HT.render(c,W,H,st,t,input);engRender(f,c,W,H,st,t,input)},
  /* Workspaces only change the interface; adding a 3D layer remains explicit. */
  onWorkspace(ws){}
};
T.useLook=id=>HT.useLook(id);
return T})();

/* ==== TOOL:END ==== */
