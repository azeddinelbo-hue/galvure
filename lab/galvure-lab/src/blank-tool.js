/* ==== TOOL:BEGIN ====  Everything a new tool changes lives in this block. Contract: see README.md in tools/galvure-lab/. */
const TOOL={
  id:'blank-lab', name:'Blank Lab', filePrefix:'GALVURE_BLANK_',
  loopSeconds:4,                       // length of the default loop; render() must be seamless over t = 0..loopSeconds
  hint:'Drag to move',                 // shown on stage when drag() exists
  state:{shape:'ring',size:.6,spin:0,wobble:.5,label:'GALVURE',grad:['#740700','#A10700','#F47F74','#D4FD4F'],dx:0,dy:0,bg:'ink',bgc:'#1E232B'},
  pose:['size','spin','wobble','dx','dy'],      // numeric keys the timeline can animate
  noLook:[],                           // state keys left out of Save look
  presetKeys:['shape','size','spin','wobble','label','grad'],   // what "Save preset" stores
  tabs:[
    {id:'design',label:'Design',sections:[
      {title:'Shape',controls:[{type:'tiles',key:'shape',cols:4,items:[
        {id:'ring',label:'Ring',draw:(x,w,h)=>{x.strokeStyle='#C4C8CB';x.lineWidth=14;x.beginPath();x.arc(w/2,h/2,34,0,7);x.stroke()}},
        {id:'disc',label:'Disc',draw:(x,w,h)=>{x.fillStyle='#C4C8CB';x.beginPath();x.arc(w/2,h/2,40,0,7);x.fill()}},
        {id:'square',label:'Square',draw:(x,w,h)=>{x.fillStyle='#C4C8CB';x.fillRect(20,20,80,80)}},
        {id:'star',label:'Star',draw:(x,w,h)=>{x.fillStyle='#C4C8CB';x.beginPath();for(let i=0;i<10;i++){const r=i%2?20:46,a=i*Math.PI/5-Math.PI/2;x.lineTo(w/2+r*Math.cos(a),h/2+r*Math.sin(a))}x.fill()}}]}]},
      {title:'Text',controls:[{type:'text',key:'label',label:'Label',max:24}]}]},
    {id:'colour',label:'Colour',sections:[
      {title:'Gradient',hint:'2 to 6 colours',controls:[{type:'gradient',key:'grad'}]}]},
    {id:'scene',label:'Scene',sections:[
      {title:'Size and motion',controls:[
        {type:'slider',key:'size',label:'Size',min:.2,max:1,step:.01},
        {type:'slider',key:'spin',label:'Turn',min:0,max:6.28,step:.01},
        {type:'slider',key:'wobble',label:'Wobble',min:0,max:1,step:.01}]},
      {title:'Background',controls:[{type:'background'}]}]}
  ],
  motions:[['Grow',(c,D,mk)=>[mk(0,{size:.3}),mk(D,{size:.9})]],['Turn once',(c,D,mk)=>[mk(0,{spin:0},'linear'),mk(D,{spin:6.2832},'linear')]]],
  drag(dx,dy,S){S.dx=Math.max(-.5,Math.min(.5,S.dx+dx*.002));S.dy=Math.max(-.5,Math.min(.5,S.dy+dy*.002))},
  /* render(canvas,W,H,S,t): draw on a transparent canvas of ANY size. Never read the screen size. t is in seconds. */
  render(c,W,Hh,S,t){const x=c.getContext('2d'),m=Math.min(W,Hh),r=m*S.size*.5*(1+.04*S.wobble*Math.sin(t/LOOP*Math.PI*2));
    x.save();x.translate(W/2+S.dx*m,Hh/2+S.dy*m);x.rotate(S.spin+t/LOOP*Math.PI*2*(S.wobble>0?.25:0));
    const g=x.createLinearGradient(-r,-r,r,r);S.grad.forEach((col,i)=>g.addColorStop(i/(S.grad.length-1),col));
    x.fillStyle=g;x.strokeStyle=g;x.beginPath();
    if(S.shape==='ring'){x.lineWidth=r*.3;x.arc(0,0,r*.85,0,7);x.stroke()}
    else if(S.shape==='disc'){x.arc(0,0,r,0,7);x.fill()}
    else if(S.shape==='square'){x.fillRect(-r,-r,2*r,2*r)}
    else{for(let i=0;i<10;i++){const q=i%2?r*.45:r,a=i*Math.PI/5-Math.PI/2;x.lineTo(q*Math.cos(a),q*Math.sin(a))}x.fill()}
    x.restore();x.fillStyle='#fff';x.font='700 '+Math.round(m*.05)+'px Archivo,sans-serif';x.textAlign='center';x.fillText(S.label,W/2,Hh/2+m*.5*S.size+m*.08)}
};
/* ==== TOOL:END ==== */
