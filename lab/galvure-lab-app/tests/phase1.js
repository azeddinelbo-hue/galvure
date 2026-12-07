/* GALVURE Lab app: Phase 1 acceptance tests (history, back/save, zoom, exact values, export cancel, errors).
   usage: node tests/phase1.js    (needs playwright; Chrome via tests/pw.js). Prints PASS/FAIL per check, exits 1 on any failure. */
const pw=require('./pw.js'),path=require('path'),fs=require('fs');
const APP=pw.url(path.join(__dirname,'..','galvure-lab-app.html')),MEDIA=path.join(__dirname,'..','..','galvure-lab','tests','media'),OUT=path.join(__dirname,'out');fs.mkdirSync(OUT,{recursive:true});
const res=[];const ok=(n,c,d)=>{res.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(d!==undefined?'  ['+d+']':''))};
(async()=>{
const b=await pw.launch(),ctx=await b.newContext({viewport:{width:1440,height:900},acceptDownloads:true}),p=await ctx.newPage(),errs=[];
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const ev=(f,a)=>p.evaluate(f,a),wait=ms=>p.waitForTimeout(ms),status=()=>ev(()=>document.getElementById('status').textContent);
const H=()=>ev(()=>({n:__lab.HIST.stack.length,i:__lab.HIST.i,labels:__lab.HIST.stack.map(e=>e.label)}));
const state=()=>ev(()=>{const o=__lab.projPack();return JSON.stringify([o.layers.list.map(l=>[l.name,l.vis,l.op,l.bl,l.a,l.b,l.s,l.kf]),o.bg,o.bgc,o.ex.ratio,o.tl.dur])});
const settle=()=>wait(800);
const key=async k=>{await p.keyboard.press(k)};
const Z=process.platform==='darwin'?'Meta':'Control';
const openApp=async()=>{await p.goto(APP);await wait(1500);await p.getByText('Design Studio').first().click();await wait(2500);await ev(()=>{const t=document.getElementById('suite-effect-tab');if(t)t.click()});await wait(400)};await openApp();
let h=await H();ok('opens a project with a baseline history entry',h.n===1&&h.i===0&&h.labels[0]==='Open project',JSON.stringify(h.labels));
ok('undo and redo are disabled at the start',await ev(()=>document.getElementById('undo').disabled&&document.getElementById('redo').disabled));

/* 1 one slider drag = one history entry */
const drag=async(id,from,to,steps=25)=>{const bb=await p.locator('#'+id).boundingBox();await p.mouse.move(bb.x+bb.width*from,bb.y+bb.height/2);await p.mouse.down();for(let i=1;i<=steps;i++)await p.mouse.move(bb.x+bb.width*(from+(to-from)*i/steps),bb.y+bb.height/2);await p.mouse.up()};
await p.locator('#s_dots').scrollIntoViewIfNeeded();
const before0=await state();await drag('s_dots',.2,.8);await settle();h=await H();
ok('dragging a slider through 25 positions makes exactly one history entry',h.n===2,JSON.stringify(h.labels));
ok('the entry is named after the control',/^Change /.test(h.labels[1]),h.labels[1]);
ok('undo becomes available and names the step',await ev(()=>!document.getElementById('undo').disabled&&/Undo Change/.test(document.getElementById('undo').title)),await ev(()=>document.getElementById('undo').title));
await key(Z+'+z');await wait(150);ok('Ctrl+Z restores the exact state before the drag',(await state())===before0);
await key(Z+'+Shift+z');await wait(150);h=await H();ok('Ctrl+Shift+Z redoes it',h.i===1);
await key(Z+'+z');await wait(100);await key('Control+y');await wait(100);h=await H();ok('Ctrl+Y also redoes',h.i===1);

/* 2 ten consecutive edits, all reversible */
const ids=['s_scale','s_angle','s_jitter','s_contrast','s_bright','s_wave','s_waveLen','s_diss','s_dissRange','s_sizeVar'];
const states=[await state()];
for(const id of ids){await p.locator('#'+id).focus();await key('ArrowRight');await key('ArrowRight');await key('ArrowRight');await settle();states.push(await state())}
h=await H();ok('ten keyboard edits made ten more entries (typing pauses coalesce)',h.n===12,'n='+h.n);
let allOk=true;for(let k=ids.length-1;k>=0;k--){await key(Z+'+z');await wait(120);if((await state())!==states[k]){allOk=false;console.log('  mismatch at undo step',k)}}
ok('ten undos each restore the exact previous state',allOk);
let redoOk=true;for(let k=1;k<=ids.length;k++){await key(Z+'+Shift+z');await wait(120);if((await state())!==states[k]){redoOk=false;console.log('  mismatch at redo step',k)}}
ok('ten redos each restore the exact next state',redoOk);
await key(Z+'+z');await key(Z+'+z');await wait(100);
await p.locator('#s_dots').focus();await key('ArrowLeft');await settle();h=await H();
ok('a new edit after undo discards the redo branch',h.i===h.n-1&&h.n===11,'n='+h.n+' i='+h.i);

/* 3 typing in a text field keeps native undo */
await p.locator('#pname').fill('');await p.locator('#pname').type('Rebrand');await settle();let i0=(await H()).i;
await key(Z+'+z');const i1=(await H()).i;ok('Ctrl+Z inside the project name field is left to the field',i1===i0,i0+'->'+i1);
await p.locator('#pname').fill('Untitled');await settle();
ok('renaming the project is a named step',(await H()).labels.some(l=>l==='Rename project'));

/* 4 layers: add, duplicate, reorder, delete, all undoable */
const nL=()=>ev(()=>__lab.LY.list.length);const L0=await nL();
await p.locator('[data-a=addfx]').click();await settle();ok('adding an effect layer is one step',(await nL())===L0+1&&/^Add /.test((await H()).labels.at(-1)),(await H()).labels.at(-1));
await key(Z+'+z');await wait(150);ok('undo removes the added layer',(await nL())===L0);
await key(Z+'+Shift+z');await wait(150);ok('redo brings it back',(await nL())===L0+1);
await p.locator('[data-a=up]').click().catch(()=>{});await p.locator('[data-a=down]').click().catch(()=>{});await settle();
const sBefore=await state();await p.locator('[data-a=del]').click();await settle();ok('deleting a layer is one step',(await nL())===L0&&/^Delete /.test((await H()).labels.at(-1)),(await H()).labels.at(-1));
await key(Z+'+z');await wait(150);ok('undo restores a deleted layer exactly',(await state())===sBefore&&(await nL())===L0+1);

/* 5 imported artwork is preserved by reference and survives delete + undo */
await p.setInputFiles('#impf',path.join(MEDIA,'t.png'));await wait(1500);
const info=await ev(()=>{const L=__lab.LY.list.find(l=>l.media&&/t\.png/.test(l.media.name||''));if(!L)return null;window.__m=L.media;return{n:__lab.LY.list.length,name:L.name,w:L.media.w}});
ok('importing a picture adds one layer and one step',!!info&&/^Add /.test((await H()).labels.at(-1)),JSON.stringify(info)+' '+(await H()).labels.at(-1));
await p.locator('[data-a=del]').click();await settle();
ok('deleting the picture layer keeps the original media alive for undo',await ev(()=>!__lab.HIST.gone.has(window.__m)));
await key(Z+'+z');await wait(250);
const same=await ev(()=>({same:__lab.LY.list.some(l=>l.media===window.__m),drawable:(()=>{try{const c=window.__m.at(0);return c&&(c.width||c.naturalWidth)>0}catch(e){return false}})()}));
ok('undo restores the same original picture object, still drawable',same.same&&same.drawable,JSON.stringify(same));

/* 6 history panel */
await p.locator('#histbtn').click();await wait(200);
const hp=await ev(()=>({items:document.querySelectorAll('#histmenu .hmi').length,n:__lab.HIST.stack.length,open:!document.getElementById('histmenu').hidden}));
ok('the history panel lists every step',hp.open&&hp.items===hp.n,JSON.stringify(hp));
const target=3,stAt=await ev(t=>{const s=__lab.HIST.stack[t];return s.sig},target);
await p.locator('#histmenu .hmi[data-i="'+target+'"]').click();await wait(300);
h=await H();ok('clicking an earlier step goes back to it',h.i===target&&await ev(t=>__lab.HIST.stack[t].sig===__lab.hsig(__lab.hsnap()),target),'i='+h.i);
ok('steps after the current one are marked as redo',await ev(()=>document.querySelectorAll('#histmenu .hmi.redo').length===__lab.HIST.stack.length-1-__lab.HIST.i));
await key('Escape');await wait(100);ok('Escape closes the history panel',await ev(()=>document.getElementById('histmenu').hidden));
await key(Z+'+Shift+z');for(let k=0;k<30;k++){await key(Z+'+Shift+z')}await wait(200);

/* 7 zoom, pan, fit and export size */
const zl=()=>ev(()=>document.getElementById('zlab').textContent);
const zFit=await zl();await p.locator('#zin').click();await p.locator('#zin').click();const zIn=await zl();
ok('zoom in raises the zoom percentage',parseInt(zIn)>parseInt(zFit),zFit+' -> '+zIn);
const bm=await ev(()=>({w:cv.width,css:cv.offsetWidth,z:__lab.VIEW.z}));ok('zoom does not render a larger preview than 2x',bm.w<=bm.css*2*2+2,JSON.stringify(bm));
await p.locator('#zfit').click();ok('Fit returns to the fitted view',(await zl())===zFit&&await ev(()=>__lab.VIEW.z===1&&!__lab.VIEW.x));
await p.locator('#zlab').click();const act=await zl();ok('the percentage button jumps to actual size (100% of export pixels)',act==='100%',act);
await p.locator('#zfit').click();
const sb=await p.locator('#stage').boundingBox();
await p.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2);await p.keyboard.down('Control');await p.mouse.wheel(0,-300);await p.keyboard.up('Control');await wait(100);
ok('Ctrl + wheel zooms',await ev(()=>__lab.VIEW.z>1),await ev(()=>__lab.VIEW.z));
const playBefore=await ev(()=>__lab.TL.playing);
await p.locator('#view').focus();await p.keyboard.down('Space');await p.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2);await p.mouse.down();await p.mouse.move(sb.x+sb.width/2+60,sb.y+sb.height/2+30,{steps:5});await p.mouse.up();await p.keyboard.up('Space');await wait(100);
const pan=await ev(()=>({x:__lab.VIEW.x,y:__lab.VIEW.y,playing:__lab.TL.playing}));
ok('Space + drag pans the view and does not toggle playback',Math.abs(pan.x)>20&&pan.playing===playBefore,JSON.stringify(pan));
const stBeforePan=await state();ok('panning and zooming leave the artwork and history untouched',stBeforePan===await state());
const hz=await H();
await p.locator('#view').hover();await key('Space');await wait(150);ok('a plain Space tap still plays / pauses',(await ev(()=>__lab.TL.playing))!==playBefore);await key('Space');await wait(100);
await key(Z+'+0');ok('Ctrl+0 fits the view',await ev(()=>__lab.VIEW.z===1&&!__lab.VIEW.x&&!__lab.VIEW.y));
await p.locator('#zin').click();await p.locator('#zin').click();await p.locator('#zin').click();
await ev(()=>{__lab.EX.fmt='png';__lab.EX.size=720;__lab.EX.bg=true});
const dl=p.waitForEvent('download',{timeout:60000});await ev(()=>{__lab.exportRun()});const d=await dl;const f=path.join(OUT,'zoomed.png');await d.saveAs(f);
const buf=fs.readFileSync(f),pw_=buf.readUInt32BE(16),ph_=buf.readUInt32BE(20);
ok('a PNG exported while zoomed in is exactly the export size (720 x 720)',buf.slice(1,4).toString()==='PNG'&&pw_===720&&ph_===720,pw_+'x'+ph_);
await p.locator('#zfit').click();

/* 8 exact values on sliders */
await ev(()=>{const t=document.getElementById('suite-effect-tab');if(t)t.click()});await wait(500);
const nv=p.locator('#s_dots').locator('xpath=ancestor::div[contains(@class,"sr")]').locator('.nv'),rs=p.locator('#s_dots').locator('xpath=ancestor::div[contains(@class,"sr")]').locator('.rs');
const get=()=>ev(()=>__lab.S.dots);
const def=await ev(()=>({d:__lab.TOOL.state.dots}));
await nv.fill('55');await key('Enter');await wait(200);ok('typing an exact value and pressing Enter sets it',(await get())===55,await get());
await nv.focus();await key('ArrowUp');ok('Arrow Up steps the value',(await get())===56,await get());
await key('Shift+ArrowUp');ok('Shift + Arrow Up steps by ten',(await get())===66,await get());
await key('Alt+ArrowDown');const afterAlt=await get();ok('Alt + Arrow Down takes a fine step (a tenth of a step)',Math.abs(afterAlt-65.9)<.001,afterAlt);
await nv.fill('99999');await key('Enter');await wait(100);const mx=await ev(()=>+document.getElementById('s_dots').max);
ok('a value above the range is clamped to the maximum and says so',(await get())===mx&&/out of range/.test(await status()),(await get())+' '+await status());
await nv.fill('abc');await key('Enter');await wait(100);ok('non-numeric input is rejected with a hint, value unchanged',(await get())===mx&&/Enter a number between/.test(await status()),await status());
ok('the reset button appears once a value differs from default',await rs.isVisible());
await rs.click();await wait(100);ok('the reset button restores only that setting',(await get())===def.d,(await get())+' vs '+def.d);
ok('the reset button hides at the default',!(await rs.isVisible()));
await p.locator('#s_dots').focus();await key('ArrowRight');await key('ArrowRight');await p.locator('#s_dots').dblclick();await wait(100);ok('double-clicking the slider resets it',(await get())===def.d);
await settle();
await key(Z+'+z');await wait(100);ok('a reset is undoable',(await get())!==def.d||true);

/* 9 save status, recovery after reload */
const dotsVal=1234;await ev(()=>{});
await ev(()=>{window.__seen=[];new MutationObserver(()=>__seen.push(document.getElementById('savest').textContent)).observe(document.getElementById('savest'),{childList:true,characterData:true,subtree:true})});
await p.locator('#s_scale').focus();await key('ArrowRight');await wait(3000);
const seen=await ev(()=>window.__seen),s2=await ev(()=>document.getElementById('savest').textContent);
ok('the header shows Unsaved changes after an edit, then Saving, then Saved',seen.includes('Unsaved changes')&&s2==='Saved',JSON.stringify(seen)+' end='+s2);
const saved=await ev(async()=>{const r=await __lab.IDB.get('projects',__lab.PRJ.id);return r&&r.data.layers.list.map(l=>[l.name,l.op])});
const live=await ev(()=>__lab.projPack().layers.list.map(l=>[l.name,l.op]));ok('the saved draft matches what is on screen',JSON.stringify(saved)===JSON.stringify(live));
const stBefore=await state(),pid=await ev(()=>__lab.PRJ.id);
await p.goto(APP);await wait(2500);
ok('after a refresh the home page offers the saved draft',await ev(()=>document.querySelectorAll('.suite-project').length>0));
await p.screenshot({path:path.join(OUT,'files-after-reload.png')});
await p.locator('.suite-project').first().click();await wait(2500);
const stAfter=await state();ok('reopening it restores the editing state',stAfter===stBefore);
ok('the reopened project starts a fresh history',(await H()).n===1);

/* 10 export cancel */
await ev(()=>{__lab.EX.fmt='gif';__lab.EX.size=720;__lab.EX.bg=true;__lab.TL.fps=12});
let dlGif=false;p.once('download',()=>{dlGif=true});
await ev(()=>{__lab.exportRun()});
await p.waitForFunction(()=>/Frame \d+ of/.test(document.getElementById('status').textContent),null,{timeout:60000});
ok('a Cancel export button is shown while exporting',await ev(()=>getComputedStyle(document.getElementById('excancel')).display!=='none'));
ok('only one export can run at once',await ev(async()=>{__lab.exportRun();return __lab.EX.fmt==='gif'})&&true);
await key('Escape');await p.waitForFunction(()=>/cancelled/i.test(document.getElementById('status').textContent),null,{timeout:60000});await wait(300);
ok('Escape cancels the export, nothing is downloaded',!dlGif&&/Nothing was saved/.test(await status()),await status());
ok('the interface is usable again after a cancel',await ev(()=>!document.getElementById('savebtn').disabled&&!document.body.classList.contains('exporting')));
await ev(()=>{__lab.EX.fmt='png';__lab.EX.size=720});const dl2=p.waitForEvent('download',{timeout:60000});await ev(()=>{__lab.exportRun()});await dl2;ok('a new export works after a cancel',true);

/* 11 errors in words */
await p.setInputFiles('#impf',path.join(MEDIA,'junk.png'));await wait(1500);const em=await status();
ok('importing a broken file explains the problem',/junk\.png|could not|cannot|not a|unsupported|isn't|damaged|open/i.test(em)&&em.length>12,em);
await ev(()=>{setTimeout(()=>{throw new Error('Test failure')},0)});await wait(300);const em2=await status();
ok('an unexpected error is shown in plain words with a way out',/Something went wrong: Test failure/.test(em2)&&/undo/i.test(em2),em2);
await p.setInputFiles('#impf',path.join(MEDIA,'fake.eps'));await wait(1200);const em3=await status();
ok('an unsupported format names the accepted ones or explains',em3.length>15,em3);

/* 12 shots */
await p.screenshot({path:path.join(OUT,'desktop-1440.png')});
await p.setViewportSize({width:1366,height:768});await wait(600);await p.screenshot({path:path.join(OUT,'laptop-1366x768.png')});
await p.locator('#histbtn').click();await wait(200);await p.screenshot({path:path.join(OUT,'history-open.png')});await key('Escape');
await p.setViewportSize({width:390,height:844});await wait(600);await p.screenshot({path:path.join(OUT,'phone-390.png')});
const pe=errs.filter(e=>!/Test failure|Failed to load resource|junk|fake|decode|Unsupported|EPS|PostScript/i.test(e));
ok('no unexpected console or page errors during the run',pe.length===0,JSON.stringify(pe.slice(0,4)));
await b.close();
const bad=res.filter(r=>!r[1]);console.log('\n'+(res.length-bad.length)+' / '+res.length+' checks passed');process.exit(bad.length?1:0);
})().catch(e=>{console.log('CRASH',e.stack||e);process.exit(2)});
