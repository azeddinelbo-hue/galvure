/* Build a tool's template gallery.
   usage: node build-templates.js <tool-dir> <tool.html>
   Reads <tool-dir>/templates/recipes.js (module.exports=[{name,category,look,title?,key?:[setting,from,to,seconds]}]),
   builds each project in the real editor, renders an animated preview, writes <tool-dir>/lib/templates.js.
   Plain JSON templates also work: <tool-dir>/templates/*.json = {name,category,data}. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const dir=path.resolve(process.argv[2]),html=path.resolve(process.argv[3]);
const rp=path.join(dir,'templates','recipes.js'),recipes=fs.existsSync(rp)?require(rp):[];
const jsons=fs.existsSync(path.join(dir,'templates'))?fs.readdirSync(path.join(dir,'templates')).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(dir,'templates',f)))):[];
const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+html+'#edit');await p.waitForTimeout(2500);
const out=[];let n=0;
for(const r of recipes.concat(jsons)){
  const data=r.data||await p.evaluate(async r=>{const lab=__lab,T=lab.TOOL;await lab.startProject(null,'T');
    lab.lyEffect(S=>T.useLook(r.look));
    if(r.design){
      const project=lab.projPack(), effect=project.layers.list.find(l=>l.s.ltype==='effect');
      const background=project.layers.list.find(l=>l.s.ltype==='element');
      background.name='Solid background'; background.m=null;
      Object.assign(background.s,{elk:'shape',elshape:'rect',elcol:r.design.background,els:8,elx:.5,ely:.5});
      Object.assign(effect.s[effect.s.fx],r.design.settings);
      project.ex.ratio='16:9';
      await lab.startProject(project,r.name);
    }
    if(r.title){lab.lyAddEl('text',null,r.title,{eltext:r.title,els:.9});lab.lyMove(1);lab.lySelect(1)}
    if(r.key){const[k,a,b,t]=r.key;lab.S[k]=a;lab.TL.head=0;lab.addKF();lab.TL.head=t;lab.S[k]=b;lab.addKF();lab.TL.head=0}
    await new Promise(q=>setTimeout(q,400));return lab.projPack()},r);
  const pv=await p.evaluate(async ({data,finished})=>{await __lab.startProject(data,'T');if(finished)__lab.S.io.still=true;await new Promise(r=>setTimeout(r,500));return __lab.previewGif(240,14)},{data,finished:r.design?.finishedPreview});
  out.push({id:'t'+(++n)+'-'+r.name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:r.name,category:r.category,preview:pv.gif,thumb:pv.thumb,data});console.log('built',r.name)}
fs.mkdirSync(path.join(dir,'lib'),{recursive:true});
fs.writeFileSync(path.join(dir,'lib','templates.js'),'window.GALVURE_TEMPLATES='+JSON.stringify(out)+';');
console.log(out.length,'templates',errs.length?('ERRORS '+errs):'');await b.close()})();
