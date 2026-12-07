/* ===== GALVURE Lab app: Riso engine. riso-lab is not a shell tool: its RisoEngine and brand presets are taken from riso-lab.html by build.py,
   this file gives them the engine contract (state, tabs, render on the layers below). Sizes are relative to the frame, so preview and 4K match. ===== */
const RSX=(function(S){
/*@@RISO@@*/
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
