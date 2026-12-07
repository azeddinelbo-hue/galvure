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
