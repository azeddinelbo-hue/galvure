/* Logo 3D full check. Run: node tests/full.cjs [outdir]
   Loads the tool in headless Chromium (software WebGL), drives every tab and control, imports real logos,
   exports every format to disk and prints PASS/FAIL lines. Files are checked afterwards by tests/check-exports.py. */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const crypto = require('crypto');
const URL = 'file://' + path.resolve(__dirname, '../logo-3d.html'); const OUT = path.resolve(process.argv[2] || '/tmp/l3d-full'); fs.mkdirSync(OUT, { recursive: true });
const MEDIA = path.resolve(__dirname, 'media');
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'];
let fails = 0; const log = (ok, name, extra = '') => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  — ' + extra : '')); };
const T = (ms) => ({ timeout: ms });

async function open(browser, vp = { width: 1360, height: 860 }) {
  const ctx = await browser.newContext({ viewport: vp, acceptDownloads: true }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* file url */ } });
  await p.goto(URL); await p.waitForFunction(() => window.LOGO3D && LOGO3D.engine && document.getElementById('busy').hidden, null, T(90000));
  return { p, ctx, errs };
}
/* hash of a small rendered frame: used to prove a control changes the output */
const frameHash = (p) => p.evaluate(async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const r = LOGO3D.engine.renderFrame({ width: 96, height: 96, time: LOGO3D.engine.time }); return r.canvas.toDataURL(); }).then((u) => crypto.createHash('md5').update(u).digest('hex'));
async function setSlider(p, tab, label, value) {
  await p.click('.tabs button[data-tab=' + tab + ']');
  return p.evaluate(({ label, value, tab }) => { const inp = [...document.querySelectorAll('#p-' + tab + ' input[type=range]')].find((i) => i.getAttribute('aria-label') === label); if (!inp) return false; inp.value = value; inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new Event('change')); return true; }, { label, value, tab });
}
async function exportAs(p, fmt, { size = '1080', alpha = false, name } = {}) {
  await p.click('#bExport'); await p.click('#fmts .chip[data-f=' + fmt + ']');
  if (!['glb', 'web', 'look'].includes(fmt)) await p.click('#sizes button[data-s="' + size + '"]');
  const on = await p.getAttribute('#tAlpha', 'aria-pressed'); if ((on === 'true') !== alpha && await p.isVisible('#tAlpha')) await p.click('#tAlpha');
  const [dl] = await Promise.all([p.waitForEvent('download', T(240000)), p.click('#bDo')]);
  const file = path.join(OUT, name || dl.suggestedFilename()); await dl.saveAs(file); await p.click('#bCancel'); return file;
}

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  const { p, ctx, errs } = await open(browser);
  log(errs.length === 0, 'loads without console errors', errs.join(' | '));
  const st = await p.evaluate(() => ({ family: LOGO3D.S.family, view: getComputedStyle(document.getElementById('view')).display, mesh: [...LOGO3D.engine.sync.entries.values()].some((e) => e.mesh) }));
  log(st.family === 'chrome' && st.view === 'block' && st.mesh, 'opens on Liquid chrome with the GALVURE mark (3D mesh ready behind it)', JSON.stringify(st));

  // ---- Lab families (Liquid chrome, Foil), textures and finishes from the GALVURE Lab engines
  const fam = await p.evaluate(() => ({ family: LOGO3D.S.family, chrome: LOGO3D.labItems(['3D chrome']).length, foil: LOGO3D.labItems(['3D foil', '3D shapes']).length, grad: LOGO3D.labItems(['Gradients']).length, pat: LOGO3D.labItems(['Procedural patterns']).length }));
  log(fam.family === 'chrome' && fam.chrome === 12 && fam.foil === 16 && fam.grad === 24 && fam.pat === 12, 'Lab libraries are loaded (12 chrome, 16 foil, 24 gradients, 12 patterns)', JSON.stringify(fam));
  const labLooks = await p.evaluate(() => { const L = LOGO3D; const out = {}; const sx = document.createElement('canvas'); const N = 200; const items = [...L.labItems(['3D chrome']), ...L.labItems(['3D foil', '3D shapes'])]; sx.width = 6 * N; sx.height = Math.ceil(items.length / 6) * N; const x = sx.getContext('2d');
    items.forEach((it, k) => { L.setFamily(it.fx === 'lc' ? 'chrome' : 'foil'); L.pickLab(it.id); const c = L.labFrame(N, N, 1, false); const d = c.getContext('2d').getImageData(0, 0, N, N).data; const bg = [d[0], d[1], d[2]]; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 40) n++; out[it.id] = n; x.drawImage(c, (k % 6) * N, Math.floor(k / 6) * N); });
    return { out, sheet: sx.toDataURL('image/jpeg', 0.85) }; });
  fs.writeFileSync(path.join(OUT, 'lab-looks.jpg'), Buffer.from(labLooks.sheet.split(',')[1], 'base64'));
  const weakLab = Object.entries(labLooks.out).filter(([, v]) => v < 1500); log(weakLab.length === 0, 'every chrome and foil look draws the logo (>1500 of 40000 px differ from the corner)', weakLab.map(([k, v]) => k + ':' + v).join(', ') || Object.keys(labLooks.out).length + ' looks');
  // engine settings change the picture (chrome family): one slider, one tile, one colour per routed tab
  await p.evaluate(() => { LOGO3D.setFamily('chrome'); LOGO3D.pickLab('lc-y2k'); LOGO3D.play(false); LOGO3D.rebuildPanes(); });
  const labHash = () => p.evaluate(() => LOGO3D.labFrame(96, 96, 1, false).toDataURL()).then((u) => crypto.createHash('md5').update(u).digest('hex'));
  for (const [tab, sel, name] of [['look', '#p-look .etile:has-text("Gold")', 'Look · Material tile Gold'], ['shape', '#p-shape .etile:has-text("Chamfer")', 'Shape · Edge profile Chamfer'], ['light', '#p-light .etile:has-text("Neon")', 'Light · Environment Neon']]) {
    await p.click('.tabs button[data-tab=' + tab + ']'); const a = await labHash(); await p.click(sel); await p.waitForTimeout(250); const b2 = await labHash(); log(a !== b2, 'engine setting changes output: ' + name); }
  for (const [tab, label, v] of [['shape', 'Bevel size', 0.2], ['shape', 'Turn', 30], ['light', 'Reflection brightness', 1.8], ['look', 'Blur (brushed to satin)', 0.5]]) { const a = await labHash(); const ok = await setSlider(p, tab, label, v); await p.waitForTimeout(200); const b2 = await labHash(); log(ok && a !== b2, 'engine slider changes output: ' + label, ok ? '' : 'slider not found'); }
  const labCount = await p.evaluate(() => { const n = (id) => document.querySelectorAll('#p-' + id + ' input[type=range]').length + document.querySelectorAll('#p-' + id + ' .etile').length + document.querySelectorAll('#p-' + id + ' input[type=color]').length; return { look: n('look'), shape: n('shape'), light: n('light'), motion: n('motion') }; });
  log(labCount.look > 8 && labCount.shape > 5 && labCount.light > 5 && labCount.motion > 2, 'chrome style settings are spread over Look, Shape, Light and Motion', JSON.stringify(labCount));
  await p.screenshot({ path: path.join(OUT, 'chrome-look.png') });
  // foil family settings
  await p.evaluate(() => { LOGO3D.setFamily('foil'); }); await p.click('.tabs button[data-tab=look]'); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, 'foil-look.png') });
  // finishes: one item per category draws on the current visual
  const fin = await p.evaluate(() => { const L = LOGO3D; L.setFamily('chrome'); L.pickLab('lc-mercury'); const cats = ['Print treatments', 'Riso', 'Advanced dithering', 'Glass & refraction', 'Signal & optics', 'Image treatments', 'Focus & light', 'Surface & light', 'Displacement & refraction', 'Cellular graphics', 'Characters & glyphs', 'Material studies', 'Color adjustments', 'Distortion & repetition'];
    const base = L.labFrame(120, 120, 1, false).toDataURL(); const out = {}; const N = 160; const sx = document.createElement('canvas'); sx.width = 7 * N; sx.height = 2 * N; const x = sx.getContext('2d');
    cats.forEach((c, k) => { const it = L.labItems([c])[0]; if (!it) { out[c] = 'none'; return; } L.pickFinish(it.id); const f = L.labFrame(120, 120, 1, false); out[c] = f.toDataURL() !== base; x.drawImage(L.labFrame(N, N, 1, false), (k % 7) * N, Math.floor(k / 7) * N); x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText(it.name, (k % 7) * N + 4, Math.floor(k / 7) * N + 14); });
    L.pickFinish(null); return { out, sheet: sx.toDataURL('image/jpeg', 0.85), total: cats.reduce((a, c) => a + L.labItems([c]).length, 0) }; });
  fs.writeFileSync(path.join(OUT, 'finishes.jpg'), Buffer.from(fin.sheet.split(',')[1], 'base64'));
  log(Object.values(fin.out).every((v) => v === true), 'a finish from each of 14 categories changes the visual (' + fin.total + ' finishes in all)', JSON.stringify(fin.out));
  await p.click('.tabs button[data-tab=finish]'); await p.waitForTimeout(300); await p.click('#p-finish .look:has-text("Riso")').catch(() => {});
  await p.click('#p-finish .seg button:has-text("Riso")'); await p.waitForTimeout(300); await p.click('#p-finish .looks .look:nth-child(2)'); await p.waitForTimeout(400);
  const finCtl = await p.evaluate(() => ({ id: LOGO3D.S.finishId, ctl: document.querySelectorAll('#p-finish input[type=range]').length + document.querySelectorAll('#p-finish input[type=color]').length }));
  log(!!finCtl.id && finCtl.ctl >= 5, 'a picked finish shows its own settings (colours, sliders) and a mix', JSON.stringify(finCtl));
  await p.screenshot({ path: path.join(OUT, 'finish-tab.png') });
  await p.evaluate(() => { LOGO3D.pickFinish(null); LOGO3D.apply(); LOGO3D.rebuildPanes(); });
  // 3D textures from the Lab (Gradients, Procedural patterns) with their own settings
  const tex = await p.evaluate(() => { const L = LOGO3D; L.setFamily('3d'); L.S.motion = 'still'; L.apply(); const out = {}; for (const cat of ['Gradients', 'Procedural patterns']) { const it = L.labItems([cat])[2]; L.pickTexture(it.id); L.apply(); const r = L.engine.renderFrame({ width: 96, height: 96, time: 0 }).canvas.toDataURL(); L.pickTexture('none'); L.apply(); const r0 = L.engine.renderFrame({ width: 96, height: 96, time: 0 }).canvas.toDataURL(); out[it.name] = r !== r0; } return out; });
  log(Object.values(tex).every(Boolean), 'Lab gradients and patterns texture the 3D logo', JSON.stringify(tex));
  await p.evaluate(() => { const L = LOGO3D; L.pickTexture(L.labItems(['Gradients'])[0].id); L.apply(); L.rebuildPanes(); }); await p.click('.tabs button[data-tab=look]'); await p.waitForTimeout(300);
  const texCtl = await p.evaluate(() => [...document.querySelectorAll('#p-look details.grp summary')].map((s) => s.textContent).filter((t) => t.startsWith('Texture')).length);
  log(texCtl >= 2, 'a Lab texture shows its own settings groups', texCtl + ' groups');
  // finish on the 3D family goes through the 3D engine
  const fin3d = await p.evaluate(() => { const L = LOGO3D; L.pickTexture('none'); const a = L.engine.renderFrame({ width: 96, height: 96, time: 0 }).canvas.toDataURL(); L.pickFinish(L.labItems(['Print treatments'])[0].id); L.apply(); const b = L.engine.renderFrame({ width: 96, height: 96, time: 0 }).canvas.toDataURL(); L.pickFinish(null); L.apply(); return a !== b; });
  log(fin3d, 'a finish also applies to the 3D family');
  await p.evaluate(() => { LOGO3D.setFamily('3d'); });

  // frame matches export ratio
  for (const r of ['16:9', '9:16', '1:1']) { await p.click('#ratios button:has-text("' + r + '")'); await p.waitForTimeout(200); const fr = await p.evaluate(() => { const b = document.getElementById('frame').getBoundingClientRect(); return b.width / b.height; }); const [a, b] = r.split(':').map(Number); log(Math.abs(fr - a / b) < 0.02, 'preview frame matches ' + r, fr.toFixed(3)); }

  // every tab, screenshot
  for (const t of ['look', 'shape', 'light', 'motion']) { await p.click('.tabs button[data-tab=' + t + ']'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'desk-' + t + '.png') }); }

  // controls change the output (paused, still, so only the control differs)
  await p.evaluate(() => { LOGO3D.S.motion = 'still'; LOGO3D.apply(); LOGO3D.play(false); });
  const sliders = [['look', 'Finish', 0.6], ['look', 'Reflections', 0.3], ['shape', 'Depth', 0.9], ['shape', 'Roundness', 1], ['shape', 'Smoothness', 4], ['shape', 'Turn', 40], ['shape', 'Size', 0.7], ['light', 'Direction', 90], ['light', 'Brightness', 1.8], ['light', 'Glow', 0.8]];
  for (const [tab, label, v] of sliders) { const a = await frameHash(p); const ok = await setSlider(p, tab, label, v); await p.waitForTimeout(150); const b = await frameHash(p); log(ok && a !== b, 'slider changes output: ' + label); }
  // chips: looks, patterns, effects, lights, views, backgrounds, colours
  const chipTests = [['look', '.look:has-text("Gold")', 'look Gold'], ['look', '#p-look .chip:has-text("Marble")', 'texture Marble'], ['look', '#p-look .chip:has-text("Pixel")', 'texture Pixel'], ['finish', '#p-finish .chip:has-text("Pixel")', 'lens Pixel'], ['finish', '#p-finish .chip:has-text("Prism split")', 'lens Prism split'], ['look', '#p-look .dot[title="#A10700"]', 'colour #A10700'],
    ['shape', '#p-shape .chip:has-text("Angled")', 'view Angled'], ['light', '#p-light .chip:has-text("Neon")', 'light Neon'], ['light', '#p-light .chip:has-text("Solid")', 'background Solid'], ['light', '#p-light .chip:has-text("None")', 'background None (transparent)']];
  for (const [tab, sel, name] of chipTests) { await p.click('.tabs button[data-tab=' + tab + ']'); const a = await frameHash(p); await p.click(sel); await p.waitForTimeout(200); const b = await frameHash(p); log(a !== b, 'control changes output: ' + name); }
  const alphaPx = await p.evaluate(() => { const r = LOGO3D.engine.renderFrame({ width: 64, height: 64, transparent: LOGO3D.S.bgMode === 'transparent' }); return r.canvas.getContext('2d').getImageData(1, 1, 1, 1).data[3]; });
  log(alphaPx === 0, 'transparent background leaves corners transparent', 'alpha ' + alphaPx);
  // every look renders something different from the background
  const lookStats = await p.evaluate(() => { const out = {}; for (const id of Object.keys(LOGO3D.LOOKS)) { LOGO3D.pickLook(id); LOGO3D.S.motion = 'still'; LOGO3D.S.bgMode = 'gradient'; LOGO3D.apply({ quiet: true }); const r = LOGO3D.engine.renderFrame({ width: 64, height: 64, time: 0 }); const d = r.canvas.getContext('2d').getImageData(0, 0, 64, 64).data; const bg = [d[0], d[1], d[2]]; let diff = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 40) diff++; out[id] = diff; } return out; });
  const weak = Object.entries(lookStats).filter(([, v]) => v < 150); log(weak.length === 0, 'every look shows the logo against its background (>150 of 4096 px differ)', weak.map(([k, v]) => k + ':' + v).join(', ') || Object.keys(lookStats).length + ' looks');
  // every pattern and motion runs
  const pat = await p.evaluate(() => { const bad = []; for (const id of Object.keys(LOGO3D.PATTERNS)) { try { LOGO3D.S.pattern = id; LOGO3D.apply({ quiet: true }); LOGO3D.engine.renderFrame({ width: 48, height: 48 }); } catch (e) { bad.push(id + ':' + e.message); } } return bad; });
  log(pat.length === 0, 'every texture renders', pat.join(', '));
  const mot = await p.evaluate(() => { const out = {}; LOGO3D.pickLook('holo'); for (const id of Object.keys(LOGO3D.MOTIONS)) { LOGO3D.S.motion = id; LOGO3D.apply({ quiet: true }); const D = LOGO3D.S.duration; const a = LOGO3D.engine.renderFrame({ width: 48, height: 48, time: 0 }).canvas.toDataURL(); const b = LOGO3D.engine.renderFrame({ width: 48, height: 48, time: D * 0.37 }).canvas.toDataURL(); out[id] = a !== b; } return out; });
  log(Object.entries(mot).every(([k, v]) => k === 'still' ? !v : v), 'every motion moves (Still stays still)', JSON.stringify(mot));
  // loop seam: frame at 0 vs frame at duration for seamless motions
  const seam = await p.evaluate(() => { const out = {}; LOGO3D.pickLook('chrome'); for (const id of ['spin', 'swing', 'float', 'wobble', 'pulse', 'flip', 'orbit', 'glint', 'flow']) { LOGO3D.S.motion = id; if (id === 'flow') LOGO3D.S.pattern = 'rainbow'; LOGO3D.apply({ quiet: true }); const D = LOGO3D.S.duration; const g = (t) => LOGO3D.engine.renderFrame({ width: 64, height: 64, time: t }).canvas.getContext('2d').getImageData(0, 0, 64, 64).data; const a = g(0), b = g(D - 1e-4); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); out[id] = +(s / a.length).toFixed(2); } return out; });
  log(Object.values(seam).every((v) => v < 1.5), 'loops are seamless (mean |frame 0 − last frame| < 1.5 / 255)', JSON.stringify(seam));

  // undo / redo
  await p.evaluate(() => { LOGO3D.pickLook('chrome'); LOGO3D.S.motion = 'swing'; LOGO3D.apply(); });
  await p.click('.tabs button[data-tab=look]'); await p.click('.look:has-text("Neon")'); const l1 = await p.evaluate(() => LOGO3D.S.look);
  await p.keyboard.press('Control+z'); const l0 = await p.evaluate(() => LOGO3D.S.look); await p.keyboard.press('Control+Shift+z'); const l2 = await p.evaluate(() => LOGO3D.S.look);
  log(l1 === 'neon' && l0 !== 'neon' && l2 === 'neon', 'undo and redo', [l1, l0, l2].join(' → '));

  // imports: real SVGs (with a CSS-hidden element), PNG with alpha, JPG on white, rejected formats
  for (const [file, name] of [['galvure-wordmark.svg', 'SVG wordmark (class-hidden rect)'], ['star.svg', 'SVG star'], ['mark-transparent.png', 'PNG with transparency (traced)'], ['mark-white.jpg', 'JPG on white (traced)']]) {
    await p.evaluate(() => { document.getElementById('toast').textContent = ''; }); await p.setInputFiles('#file', path.join(MEDIA, file)); await p.waitForFunction(() => /Logo loaded|could|No logo|Use an/.test(document.getElementById('toast').textContent), null, T(60000));
    const msg = await p.textContent('#toast'); await p.waitForTimeout(400);
    const info = await p.evaluate(() => { const e = [...LOGO3D.engine.sync.entries.values()].find((x) => x.mesh); const bb = e.mesh.geometry.boundingBox || (e.mesh.geometry.computeBoundingBox(), e.mesh.geometry.boundingBox); return { tri: LOGO3D.engine.sync.stats.triangles, w: +(bb.max.x - bb.min.x).toFixed(2), h: +(bb.max.y - bb.min.y).toFixed(2) }; });
    log(/Logo loaded/.test(msg) && info.tri > 20, 'import ' + name, msg + ' ' + JSON.stringify(info));
    await p.evaluate(() => { LOGO3D.pickLook('chrome'); LOGO3D.S.motion = 'still'; LOGO3D.apply(); LOGO3D.fitCamera(); });
    const img = await p.evaluate(() => LOGO3D.engine.renderFrame({ width: 360, height: 360, time: 0 }).canvas.toDataURL('image/png'));
    fs.writeFileSync(path.join(OUT, 'import-' + file.replace(/\W+/g, '-') + '.png'), Buffer.from(img.split(',')[1], 'base64'));
  }
  fs.writeFileSync(path.join(OUT, 'fake.eps'), 'not an eps'); await p.evaluate(() => { document.getElementById('toast').textContent = ''; }); await p.setInputFiles('#file', path.join(OUT, 'fake.eps')); await p.waitForFunction(() => document.getElementById('toast').textContent.length > 0, null, T(20000));
  log(/SVG/.test(await p.textContent('#toast')), 'EPS gives a clear message', await p.textContent('#toast'));

  // exports, using the GALVURE mark and a still + an animated look
  await p.setInputFiles('#file', path.join(__dirname, '../sample/galvure-mark.svg')); await p.waitForTimeout(800);
  await p.evaluate(() => { LOGO3D.setFamily('3d'); LOGO3D.pickLook('chrome'); LOGO3D.S.motion = 'swing'; LOGO3D.S.duration = 1.5; LOGO3D.S.bgMode = 'gradient'; LOGO3D.S.ratio = '1:1'; LOGO3D.apply(); LOGO3D.fitCamera(); });
  const files = {};
  const t0 = Date.now();
  files.png = await exportAs(p, 'png', { name: 'out-bg.png' });
  files.pngA = await exportAs(p, 'png', { alpha: true, name: 'out-transparent.png' });
  files.png4k = await exportAs(p, 'png', { size: '2K', name: 'out-2k.png' });
  files.jpg = await exportAs(p, 'jpg', { name: 'out.jpg' });
  files.webp = await exportAs(p, 'webp', { name: 'out.webp' });
  files.gif = await exportAs(p, 'gif', { name: 'out.gif' });
  files.gifA = await exportAs(p, 'gif', { alpha: true, name: 'out-transparent.gif' });
  files.seq = await exportAs(p, 'seq', { name: 'out-frames.zip' });
  try { files.video = await exportAs(p, 'video', { name: 'out-video' }); } catch (e) { log(false, 'video export', e.message.slice(0, 200)); }
  files.glb = await exportAs(p, 'glb', { name: 'out.glb' });
  files.web = await exportAs(p, 'web', { name: 'out-embed.html' });
  files.look = await exportAs(p, 'look', { name: 'out.logo3d.json' });
  log(true, 'exports written in ' + Math.round((Date.now() - t0) / 1000) + ' s', Object.values(files).map((f) => path.basename(f)).join(', '));
  const vidHead = files.video ? fs.readFileSync(files.video).subarray(0, 12) : Buffer.alloc(0); const vext = vidHead.includes(Buffer.from('ftyp')) ? 'mp4' : 'webm'; if (files.video) { fs.renameSync(files.video, files.video + '.' + vext); files.video += '.' + vext; }
  fs.writeFileSync(path.join(OUT, 'files.json'), JSON.stringify(files, null, 1));
  // chrome family exports (Lab engine frames)
  await p.evaluate(() => { const L = LOGO3D; L.setFamily('chrome'); L.pickLab('lc-oilslick'); L.S.duration = 1; L.apply(); });
  files.cPng = await exportAs(p, 'png', { name: 'chrome.png' });
  files.cPngA = await exportAs(p, 'png', { alpha: true, name: 'chrome-transparent.png' });
  files.cGif = await exportAs(p, 'gif', { name: 'chrome.gif' });
  try { files.cVideo = await exportAs(p, 'video', { name: 'chrome-video' }); const hd = fs.readFileSync(files.cVideo).subarray(0, 12); const e = hd.includes(Buffer.from('ftyp')) ? 'mp4' : 'webm'; fs.renameSync(files.cVideo, files.cVideo + '.' + e); files.cVideo += '.' + e; } catch (e) { log(false, 'chrome video export', e.message.slice(0, 200)); }
  await p.click('#bExport'); await p.click('#fmts .chip[data-f=glb]'); const note = await p.textContent('#expNote'); await p.click('#bCancel');
  log(/3D family/.test(note), 'GLB in a Lab family explains it comes from the 3D family', note);
  fs.writeFileSync(path.join(OUT, 'files.json'), JSON.stringify(files, null, 1));
  await p.evaluate(() => { LOGO3D.setFamily('3d'); });
  // reopen the look file
  await p.evaluate(() => { LOGO3D.pickLook('neon'); LOGO3D.apply(); });
  await p.setInputFiles('#file', files.look); await p.waitForTimeout(800); const re = await p.evaluate(() => LOGO3D.S.look);
  log(re === 'chrome', 'look file reopens (3D look Chrome)', re);
  log(errs.filter((e) => !/GPU stall|GL Driver/.test(e)).length === 0, 'no console errors during the whole run', errs.slice(0, 5).join(' | '));

  // light mode and phone width
  await p.click('#bTheme'); await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, 'desk-light.png') }); await p.click('#bTheme');
  await ctx.close();
  const ph = await open(browser, { width: 390, height: 844 });
  await ph.p.screenshot({ path: path.join(OUT, 'phone-top.png') });
  for (const t of ['look', 'light', 'motion']) { await ph.p.click('.tabs button[data-tab=' + t + ']'); await ph.p.waitForTimeout(250); await ph.p.screenshot({ path: path.join(OUT, 'phone-' + t + '.png'), fullPage: true }); }
  const over = await ph.p.evaluate(() => document.documentElement.scrollWidth - innerWidth); log(over <= 0, 'no sideways scroll at 390 px', 'overflow ' + over + ' px');
  const small = await ph.p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.closest('dialog') && (b.getBoundingClientRect().height < 32 || b.getBoundingClientRect().width < 30)).map((b) => (b.title || b.textContent).trim().slice(0, 20) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)));
  log(small.length === 0, 'phone tap targets ≥ 30 px (sliders excluded)', small.join(', '));
  log(ph.errs.length === 0, 'phone: no console errors', ph.errs.join(' | '));
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('CRASH', e); process.exit(2); });
