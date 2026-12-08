/* Browser tests for the 3D Studio. Run: node tests/browser/studio3d.cjs  (needs Playwright with Chromium; software WebGL is enough).
   Part 1 uses the standalone harness page. Part 2 runs inside the full Lab app (set LAB_URL or let it serve the app folder). */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const http = require('http');

const ROOT = path.resolve(__dirname, '../../..');           // lab/galvure-lab-app
const HARNESS = 'file://' + path.join(__dirname, 'harness.html');
const results = []; let failed = 0;
const log = (ok, name, extra = '') => { results.push([ok, name]); if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  — ' + extra : '')); };
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

/* ---------- fixtures (generated here so no binary files are committed) ---------- */
const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
function triGltf() {
  const pos = Buffer.alloc(36); [0, 0, 0, 1, 0, 0, 0, 1, 0].forEach((v, i) => pos.writeFloatLE(v, i * 4)); const uv = Buffer.alloc(24); [0, 0, 1, 0, 0, 1].forEach((v, i) => uv.writeFloatLE(v, i * 4)); const bin = Buffer.concat([pos, uv]);
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'Tri' }], meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, material: 0 }] }], materials: [{ name: 'M', pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }], textures: [{ source: 0 }], images: [{ uri: 'tex.png' }],
    buffers: [{ uri: 'tri.bin', byteLength: bin.length }], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 24 }], accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [1, 1, 0] }, { bufferView: 1, componentType: 5126, count: 3, type: 'VEC2' }] };
  return { gltf: Buffer.from(JSON.stringify(json)), bin };
}
const OBJ = 'o Quad\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvn 0 0 1\nusemtl Red\nf 1//1 2//1 3//1 4//1\n';
const MTL = 'newmtl Red\nKd 1 0 0\nmap_Kd missing_texture.png\n';
const STL = 'solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t\n';
const b64 = (b) => Buffer.from(b).toString('base64');

async function harnessPage(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (opts.noWebGL) await page.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : o.call(this, t, ...a); }; });
  await page.goto(HARNESS); await page.evaluate((o) => { window.app = window.mountStudio(o); window.E = window.app.engine; window.D = window.app.doc; window.G = window.__GV3D; }, opts.mount || {});
  return { page, ctx, errors };
}
const settle = (page, ms = 120) => page.evaluate((m) => new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), m)), ms);

async function part1(browser) {
  let t;
  // engine init
  t = await harnessPage(browser);
  const init = await t.page.evaluate(() => ({ failed: window.E.failed, canvas: !!document.querySelector('canvas.gv3d-canvas'), gl2: window.E.renderer.capabilities.isWebGL2, profile: window.E.profileName, playing: window.E.playing, selection: window.E.selection.length }));
  log(!init.failed && init.canvas && init.profile === 'economy' && init.playing === false, 'engine initialises with Economy profile and paused playback', JSON.stringify(init));
  log(t.errors.length === 0, 'no console errors on startup', t.errors.join(' | '));

  // selection, transforms, duplication, deletion
  const sel = await t.page.evaluate(async () => {
    const a = window.app; const n = a.addPrimitive('box'); await new Promise((r) => setTimeout(r, 200)); window.E.setSelection([]); window.E.renderViewport(1);
    const o = window.E.sync.entries.get(n.id).obj; const v = new window.__GV3D.THREE.Vector3(); o.getWorldPosition(v); v.project(window.E.camera); const r = window.E.canvas.getBoundingClientRect();
    const id = window.E.pick(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height);
    const miss = window.E.pick(r.left + 4, r.top + 4); return { id, node: n.id, miss };
  });
  log(sel.id === sel.node && sel.miss === null, 'raycast selection picks the object and ignores empty space', JSON.stringify(sel));
  const tr = await t.page.evaluate(async () => {
    const a = window.app; const id = window.E.sync.entries.keys().next().value; a.select(id); window.D.set(id, { position: [1, 2, 3], rotation: [10, 20, 30], scale: [2, 2, 2] }, ['transform']); window.E.renderViewport(1);
    const o = window.E.sync.entries.get(id).obj; const rotOK = Math.abs(o.rotation.y - 20 * Math.PI / 180) < 1e-6;
    a.duplicate(); const count = Object.keys(window.D.data.nodes).length; a.remove(); const afterDel = Object.keys(window.D.data.nodes).length; window.D.undo(); const afterUndo = Object.keys(window.D.data.nodes).length;
    return { pos: o.position.toArray(), rotOK, scale: o.scale.x, count, afterDel, afterUndo };
  });
  log(tr.pos.join() === '1,2,3' && tr.rotOK && tr.scale === 2, 'transforms reach the scene object', JSON.stringify(tr));
  log(tr.count === 3 && tr.afterDel === 2 && tr.afterUndo === 3, 'duplication, deletion and undo restore the hierarchy', JSON.stringify(tr));
  // gizmo drag via the real controls path
  const drag = await t.page.evaluate(() => {
    const a = window.app; const id = a.sel()[0] || window.E.sync.entries.keys().next().value; a.select([id]); a.setTool('move'); const E = window.E; const before = [...window.D.node(id).position];
    E.dragging = true; E.beginDrag(); E.proxy.position.x += 1; E.proxy.updateMatrixWorld(true); E.onDrag(); E.dragging = false; E.endDrag(); return { before, after: window.D.node(id).position, can: window.D.canUndo };
  });
  log(Math.abs(drag.after[0] - drag.before[0] - 1) < 1e-6 && drag.can, 'gizmo drag moves the node and creates one undo step', JSON.stringify(drag));
  await t.ctx.close();

  // materials, textures
  t = await harnessPage(browser);
  const mat = await t.page.evaluate(async () => {
    const a = window.app; const n = a.addPrimitive('sphere'); a.assignPreset('chrome'); const m = window.D.data.materials[window.D.node(n.id).material]; await new Promise((r) => setTimeout(r, 150));
    const e = window.E.sync.entries.get(n.id); const t1 = { kind: m.kind, metal: m.params.metalness, three: e.mesh.material.metalness };
    const kinds = Object.keys(window.G.textures.PROCEDURALS).filter((k) => !window.G.textures.PROCEDURALS[k].needsImage); const failures = [];
    for (const k of kinds) { try { a.assignProcedural(k, 'map'); window.E.renderViewport(1); const tex = window.E.sync.entries.get(n.id).mesh.material.map; if (!tex) failures.push(k + ':nomap'); } catch (err) { failures.push(k + ':' + err.message); } }
    return { t1, kinds: kinds.length, failures };
  });
  log(mat.t1.kind === 'physical' && mat.t1.metal === 1 && mat.t1.three === 1, 'material preset assigns to the mesh', JSON.stringify(mat.t1));
  log(mat.failures.length === 0 && mat.kinds >= 17, 'every procedural texture generates and binds (' + mat.kinds + ' kinds)', mat.failures.join(','));
  const texEdit = await t.page.evaluate(() => { const a = window.app; const id = a.sel()[0]; const m = window.D.data.materials[window.D.node(id).material]; m.maps.map.uv.scaleU = 3; m.maps.map.uv.rotation = 45; window.D.touch(['material']); window.E.renderViewport(1); const tx = window.E.sync.entries.get(id).mesh.material.map; return { rep: tx.repeat.x, rot: tx.rotation }; });
  log(texEdit.rep === 3 && Math.abs(texEdit.rot - Math.PI / 4) < 1e-6, 'texture UV controls reach the GPU texture', JSON.stringify(texEdit));
  await t.ctx.close();

  // modifiers
  t = await harnessPage(browser);
  const mods = await t.page.evaluate(async () => {
    const a = window.app; const n = a.addPrimitive('box'); const E = window.E; const e = E.sync.entries.get(n.id); const base = e.mesh.geometry.uuid; E.sync.sync(new Set(['all']));
    a.addModifier('twist'); await new Promise((r) => setTimeout(r, 100)); const tw = e.mesh.geometry.uuid !== base && window.D.node(n.id).modifiers.length === 1;
    window.D.node(n.id).modifiers[0].enabled = false; window.D.touch(['modifiers'], [n.id]); const back = e.mesh.geometry.uuid === base;
    a.addModifier('wire'); a.addModifier('radialArray'); window.D.touch(['modifiers'], [n.id]); const outs = e.outputs.length; const inst = e.outputs.some((o) => o.isInstancedMesh);
    window.D.node(n.id).modifiers.length = 0; window.D.touch(['modifiers'], [n.id]); const cleaned = e.outputs.length === 0 && e.mesh.visible; return { tw, back, outs, inst, cleaned };
  });
  log(mods.tw && mods.back, 'modifier changes geometry non-destructively and disabling restores the source', JSON.stringify(mods));
  log(mods.outs >= 1 && mods.inst && mods.cleaned, 'structural and generator modifiers create and clean up outputs', JSON.stringify(mods));
  await t.ctx.close();

  // lighting + profiles
  t = await harnessPage(browser);
  const light = await t.page.evaluate(async () => {
    const a = window.app; a.addPrimitive('sphere'); a.applyLighting('product'); await new Promise((r) => setTimeout(r, 100)); const lights = Object.values(window.D.data.nodes).filter((n) => n.type === 'light'); const L = lights.find((n) => n.light.type === 'directional'); L.light.castShadow = true; window.D.touch(['light']);
    const eco = window.E.sync.entries.get(L.id).light.castShadow; window.D.data.prefs.profile = 'high'; window.D.touch(['prefs']); await new Promise((r) => setTimeout(r, 100)); const high = window.E.sync.entries.get(L.id).light.castShadow;
    const tone = window.E.renderer.toneMapping; return { n: lights.length, eco, high, tone };
  });
  log(light.n >= 2 && light.eco === false && light.high === true, 'lighting preset adds lights; shadows are off in Economy and on in High', JSON.stringify(light));
  await t.ctx.close();

  // camera
  t = await harnessPage(browser);
  const cam = await t.page.evaluate(() => {
    const a = window.app; a.addPrimitive('box'); const E = window.E; const c0 = [...window.D.data.camera.position]; E.setView('top'); const top = window.D.data.camera.position; const topOK = top[1] > Math.abs(top[0]) && top[1] > Math.abs(top[2]);
    E.setCameraState({ type: 'orthographic' }); const ortho = E.camera.isOrthographicCamera; E.setCameraState({ type: 'perspective' }); const f = E.frame(null);
    window.D.data.comp.ratio = '16:9'; window.G.camera.setRatio(window.D.data.comp, '16:9'); window.D.touch(['comp']); const fr = E.viewport.frame; const ratioOK = Math.abs(fr.w / fr.h - 16 / 9) < 0.02;
    window.D.data.camera.fov = 60; window.D.touch(['camera']); a.toggleKey = a.toggleKey; return { topOK, ortho, f, ratioOK, moved: c0.join() !== window.D.data.camera.position.join() };
  });
  log(cam.topOK && cam.ortho && cam.f && cam.ratioOK, 'camera views, orthographic switch, framing and aspect ratio frame', JSON.stringify(cam));
  await t.ctx.close();

  // animation
  t = await harnessPage(browser);
  const an = await t.page.evaluate(async () => {
    const a = window.app; const n = a.addPrimitive('torus'); a.select(n.id); const E = window.E; const startPaused = E.playing === false;
    window.G.anim.applyPreset(window.D, 'turntable', n.id); window.D.touch(['anim']); E.setTime(1); const r1 = E.sync.entries.get(n.id).obj.rotation.y; E.setTime(2); E.setTime(1); const r2 = E.sync.entries.get(n.id).obj.rotation.y; const det = r1 === r2 && Math.abs(r1) > 0.01;
    const docRot = window.D.node(n.id).rotation.join(); // pose overlay must not rewrite the document
    E.setTime(0); a.toggleKey('n:' + n.id + ':position'); const keyed = window.D.data.anim.tracks.some((t) => t.path === 'n:' + n.id + ':position');
    E.play(); const t0 = E.time; await new Promise((r) => setTimeout(r, 700)); const adv = E.time > t0 + 0.05; E.pause(); const tp = E.time; await new Promise((r) => setTimeout(r, 300)); const stopped = E.time === tp;
    return { startPaused, det, docRot, keyed, adv, stopped };
  });
  log(an.startPaused && an.det && an.docRot === '0,0,0', 'animation preset evaluates deterministically without mutating the document', JSON.stringify(an));
  log(an.keyed && an.adv && an.stopped, 'keyframes, playback and pause work', JSON.stringify(an));
  await t.ctx.close();

  // serialization / restoration
  t = await harnessPage(browser);
  const ser = await t.page.evaluate(async () => {
    const a = window.app; a.addPrimitive('torusknot'); a.assignPreset('gold'); a.addModifier('twist'); a.applyLighting('dramatic'); window.D.data.env.background.mode = 'gradient'; window.D.touch(['env']);
    const json = JSON.parse(JSON.stringify(window.D.toJSON())); await a.loadDoc(json); const again = window.D.toJSON(); const same = JSON.stringify(json.nodes) === JSON.stringify(again.nodes) && JSON.stringify(json.materials) === JSON.stringify(again.materials);
    const meshes = window.E.sync.entries.size; const old = JSON.parse(JSON.stringify(json)); delete old.schema; old.meta.migratedFrom = undefined; const d = window.G.Doc.fromJSON(old); const mig = d.migrated === true && d.data.schema === window.G.schema.SCHEMA_VERSION && old.schema === undefined;
    let future = false; try { window.G.Doc.fromJSON({ ...json, schema: 99 }); } catch (e) { future = /newer/.test(e.message); }
    return { same, meshes, mig, future, valid: window.D.validate().length };
  });
  log(ser.same && ser.meshes >= 3 && ser.valid === 0, 'scene serialises and restores identically', JSON.stringify(ser));
  log(ser.mig && ser.future, 'migration upgrades old data on a copy and refuses newer schemas', JSON.stringify(ser));
  await t.ctx.close();

  // import: GLB round trip, GLTF + deps, OBJ/MTL, STL, invalid
  t = await harnessPage(browser);
  const gl = triGltf();
  const imp = await t.page.evaluate(async ({ gltf, bin, png, obj, mtl, stl }) => {
    const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0)); const F = (n, d, type = '') => new File([typeof d === 'string' && !/^[A-Za-z0-9+/=]+$/.test(d) ? d : d], n, { type });
    const a = window.app; const out = {}; const before = () => Object.keys(window.D.data.nodes).length;
    // GLTF with separate .bin and texture
    let r = await window.G.importer.importFiles({ engine: window.E, store: a.store }, [new File([bytes(gltf)], 'tri.gltf'), new File([bytes(bin)], 'tri.bin'), new File([bytes(png)], 'tex.png')]);
    out.gltf = { imported: r.imported, errors: r.errors, missing: Object.values(window.D.data.assets)[0]?.missing };
    // same glTF without companions: missing resources are reported, not fatal
    r = await window.G.importer.importFiles({ engine: window.E, store: a.store }, [new File([bytes(gltf)], 'lonely.gltf')]); out.lonely = { errors: r.errors.length, warn: r.warnings.join(' ') };
    // OBJ with MTL whose texture is absent
    r = await window.G.importer.importFiles({ engine: window.E, store: a.store }, [new File([obj], 'quad.obj'), new File([mtl], 'quad.mtl')]); out.obj = { imported: r.imported, errors: r.errors };
    r = await window.G.importer.importFiles({ engine: window.E, store: a.store }, [new File([stl], 'tri.stl')]); out.stl = { imported: r.imported, errors: r.errors };
    // GLB: export the scene then import the result
    const exp = await window.G.exporter.runExport({ engine: window.E, store: a.store }, 'glb'); out.glbHead = new TextDecoder().decode(new Uint8Array(await exp.blob.slice(0, 4).arrayBuffer()));
    const n0 = before(); r = await window.G.importer.importFiles({ engine: window.E, store: a.store }, [new File([exp.blob], 'roundtrip.glb')]); out.glb = { imported: r.imported, errors: r.errors, grew: before() > n0 };
    // invalid inputs
    const n1 = before(); r = await window.G.importer.importFiles({ engine: window.E, store: a.store }, [new File([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])], 'broken.glb'), new File(['x'], 'scene.blend'), new File(['x'], 'notes.xyz'), new File([new Uint8Array(0)], 'empty.stl')]); out.bad = { errors: r.errors, unchanged: before() === n1 };
    out.assets = Object.keys(window.D.data.assets).length; out.sel = window.E.sync.entries.size; return out;
  }, { gltf: b64(gl.gltf), bin: b64(gl.bin), png: b64(PNG_1PX), obj: OBJ, mtl: MTL, stl: STL });
  log(imp.gltf.imported.length === 1 && !imp.gltf.errors.length && !(imp.gltf.missing || []).length, 'GLTF imports with local .bin and texture', JSON.stringify(imp.gltf));
  log(imp.lonely.errors > 0 || /missing/i.test(imp.lonely.warn), 'GLTF with absent dependencies reports missing files', JSON.stringify(imp.lonely));
  log(imp.obj.imported.length === 1 && !imp.obj.errors.length, 'OBJ with MTL imports (absent texture tolerated)', JSON.stringify(imp.obj));
  log(imp.stl.imported.length === 1 && !imp.stl.errors.length, 'STL imports', JSON.stringify(imp.stl));
  log(imp.glbHead === 'glTF' && imp.glb.imported.length === 1 && imp.glb.grew, 'GLB export is valid and re-imports', JSON.stringify({ h: imp.glbHead, ...imp.glb }));
  log(imp.bad.unchanged && imp.bad.errors.length === 4 && imp.bad.errors.some((e) => /Blender/.test(e)), 'invalid, empty, unsupported and .blend files are rejected with clear messages and leave the scene unchanged', JSON.stringify(imp.bad.errors));
  await t.ctx.close();

  // exports: PNG, transparent PNG, size
  t = await harnessPage(browser);
  const ex = await t.page.evaluate(async () => {
    const a = window.app; a.addPrimitive('sphere'); a.assignPreset('glossyPlastic'); a.applyLighting('product'); window.D.data.comp.width = 320; window.D.data.comp.height = 200; window.D.data.comp.ratio = 'custom'; window.D.touch(['comp']);
    const px = async (blob) => { const bm = await createImageBitmap(blob); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return { w: bm.width, h: bm.height, d: x }; };
    const ctx = { engine: window.E, store: a.store }; window.D.data.export.transparent = false; window.D.data.export.background = 'scene';
    const r1 = await window.G.exporter.runExport(ctx, 'png'); const i1 = await px(r1.blob); const corner = i1.d.getImageData(2, 2, 1, 1).data[3]; const centre = i1.d.getImageData(160, 100, 1, 1).data;
    window.D.data.env.background.mode = 'transparent'; window.D.data.export.transparent = true; window.D.touch(['env']);
    const r2 = await window.G.exporter.runExport(ctx, 'png', { transparent: true }); const i2 = await px(r2.blob); const c2 = i2.d.getImageData(2, 2, 1, 1).data[3]; const m2 = i2.d.getImageData(160, 100, 1, 1).data[3];
    const helpers = window.E.sync.helperRoot.visible && window.E.grid.visible; // restored after export
    return { sz: [i1.w, i1.h], corner, centreA: centre[3], t: [i2.w, i2.h], c2, m2, helpers, name: r1.name };
  });
  log(ex.sz.join() === '320,200' && ex.corner === 255 && ex.centreA === 255, 'PNG export has the exact size and is opaque', JSON.stringify(ex));
  log(ex.c2 === 0 && ex.m2 === 255 && ex.t.join() === '320,200', 'transparent PNG keeps alpha 0 around the subject', JSON.stringify(ex));
  log(ex.helpers && /^galvure-3d-.*\.png$/.test(ex.name), 'helpers are restored after export and file names are safe', ex.name);
  // exports exclude helpers: compare a render with and without grid in the exported frame
  const clean = await t.page.evaluate(async () => {
    window.D.data.env.background.mode = 'solid'; window.D.data.env.background.color = '#000000'; window.D.data.env.ground.on = false; window.D.data.prefs.grid = true; window.D.data.prefs.axes = true; window.D.touch(['env', 'prefs']); window.D.data.camera.position = [0, 0.5, 6]; window.D.data.camera.target = [0, 5, 0]; window.D.touch(['camera']);
    const r = await window.G.exporter.runExport({ engine: window.E, store: window.app.store }, 'png', { transparent: false }); const bm = await createImageBitmap(r.blob); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 12) lit++; return lit;
  });
  log(clean === 0, 'exports contain no grid, axes, gizmo or outline pixels', 'lit pixels=' + clean);
  await t.ctx.close();

  // WebGL unavailable
  t = await harnessPage(browser, { noWebGL: true });
  const nogl = await t.page.evaluate(() => { const a = window.app; const f = !!window.E.failed; const fb = !!document.querySelector('.gv-fallback'); a.addPrimitive('box'); const nodes = Object.keys(window.D.data.nodes).length; return { f, fb, nodes, hasRenderer: !!window.E.renderer }; });
  log(nogl.f && nogl.fb && nogl.nodes === 2 && !nogl.hasRenderer, 'WebGL unavailable: clear fallback, scene editing still works', JSON.stringify(nogl));
  const exnogl = await t.page.evaluate(async () => { try { await window.G.exporter.runExport({ engine: window.E, store: window.app.store }, 'png'); return 'no error'; } catch (e) { return e.message; } });
  log(/not available/.test(exnogl), 'WebGL unavailable: rendering export explains the limitation', exnogl);
  await t.ctx.close();

  // cleanup and context loss
  t = await harnessPage(browser);
  const clean2 = await t.page.evaluate(async () => {
    const a = window.app; const E = window.E; E.renderViewport(1); const base = E.renderer.info.memory.geometries;
    for (let i = 0; i < 6; i++) { a.addPrimitive(i % 2 ? 'sphere' : 'torus'); a.assignProcedural('noise'); } E.renderViewport(2); const peak = E.renderer.info.memory.geometries;
    a.select(window.D.data.nodes.root.children); a.remove(); E.renderViewport(3); await new Promise((r) => setTimeout(r, 50)); E.renderViewport(4); const after = E.renderer.info.memory.geometries; const texAfter = E.renderer.info.memory.textures; const mats = E.sync.mats.size; E.sync.sync(new Set(['all'])); const entries = E.sync.entries.size;
    const gl = E.renderer.getContext(); a.dispose(); return { base, peak, after, texAfter, mats, entries, lost: gl.isContextLost(), canvasGone: !document.querySelector('canvas.gv3d-canvas'), root: document.getElementById('root').children.length };
  });
  log(clean2.peak > clean2.base && clean2.after <= clean2.base + 2 && clean2.mats <= 1 && clean2.entries === 0, 'deleting objects releases geometries, materials and entries', JSON.stringify(clean2));
  log(clean2.lost && clean2.canvasGone && clean2.root === 0, 'dispose releases the WebGL context and removes the DOM', JSON.stringify(clean2));
  await t.ctx.close();
  t = await harnessPage(browser);
  const loss = await t.page.evaluate(async () => {
    const a = window.app; const E = window.E; a.addPrimitive('box'); E.renderViewport(1); const ok1 = E.simulateContextLoss(); await new Promise((r) => setTimeout(r, 300)); const lost = E.lost; const ok2 = E.simulateContextRestore(); await new Promise((r) => setTimeout(r, 600)); E.renderViewport(2);
    return { ok1, lost, restored: !E.lost, rendering: E.renderer.info.render.calls > 0, failed: E.failed };
  });
  log(loss.ok1 && loss.lost && loss.restored && loss.rendering && !loss.failed, 'context loss is detected and recovered without losing the scene', JSON.stringify(loss));
  await t.ctx.close();

  // inspector progressive disclosure and compact controls
  t = await harnessPage(browser);
  const ui = await t.page.evaluate(async () => {
    const a = window.app; a.addPrimitive('box'); await new Promise((r) => setTimeout(r, 150)); const q = (s) => document.querySelector(s);
    const geo = [...document.querySelectorAll('.gv-right .gv-section')].map((s) => s.querySelector('.gv-sum-t').textContent);
    a.assignPreset('matte'); await new Promise((r) => setTimeout(r, 100)); const labelsMatte = [...document.querySelectorAll('.gv-right .gv-label')].map((l) => l.textContent);
    a.assignPreset('glass'); await new Promise((r) => setTimeout(r, 100)); const labelsGlass = [...document.querySelectorAll('.gv-right .gv-label')].map((l) => l.textContent);
    const h1 = q('.gv-right .gv-num').getBoundingClientRect().height; document.documentElement.style.setProperty('--gv-rw', '760px'); await new Promise((r) => setTimeout(r, 100));
    const h2 = q('.gv-right .gv-num').getBoundingClientRect().height; const w2 = q('.gv-right .gv-num').getBoundingClientRect().width; const cols = getComputedStyle(q('.gv-right .gv-cols')).gridTemplateColumns.split(' ').length;
    return { geo, glassOnly: labelsGlass.includes('Transmission') && !labelsMatte.includes('Transmission'), h1, h2, w2, cols };
  });
  log(['Transform', 'Geometry', 'Material', 'Modifiers'].every((s) => ui.geo.includes(s)) && ui.geo.length >= 8, 'inspector shows the contextual sections for the selection', JSON.stringify({ geo: ui.geo }));
  log(ui.h1 === ui.h2 && ui.w2 < 300 && ui.cols >= 2, 'controls stay compact when the panel is widened; extra width becomes columns', JSON.stringify({ h1: ui.h1, h2: ui.h2, w2: ui.w2, cols: ui.cols }));
  const kb = await t.page.evaluate(async () => { const a = window.app; const first = document.querySelector('.gv-toolbar button'); first.focus(); const focusRing = getComputedStyle(first).outlineStyle; const labels = [...document.querySelectorAll('button')].filter((b) => !b.textContent.trim() && !b.getAttribute('aria-label') && !b.title).length; const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; return { focusRing, labels, reduced }; });
  log(kb.labels === 0, 'every icon-only button has an accessible name', JSON.stringify(kb));
  await t.ctx.close();
}

/* ---------- part 2: inside the full Lab app ---------- */
function serve() {
  return new Promise((res) => {
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.json': 'application/json' };
    const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/galvure-lab-app.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
    s.listen(0, () => res(s));
  });
}
async function part2(browser) {
  const srv = await serve(); const base = 'http://localhost:' + srv.address().port + '/galvure-lab-app.html'; const ctx = await browser.newContext({ viewport: { width: 1440, height: 860 } }); const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push(m.text()); });
  const states = {};
  for (const s of ['design', 'motion', 'type']) {
    await page.goto(base + '?studio=' + s); await page.waitForFunction(() => window.__lab && document.body.dataset.studio, null, { timeout: 20000 }); await page.waitForTimeout(500);
    states[s] = await page.evaluate(() => ({ studio: document.body.dataset.studio, overlay: !!document.getElementById('gv3d-root'), canvas: !!document.querySelector('#stage canvas, canvas'), gv: document.body.dataset.gv3d || null }));
  }
  log(['design', 'motion', 'type'].every((s) => states[s].studio === s && !states[s].overlay), 'Design, Motion and Typography studios open without the 3D workspace', JSON.stringify(states));
  await page.goto(base + '?studio=3d'); await page.waitForFunction(() => window.__lab?.studio3d?.app?.engine, null, { timeout: 30000 }); await page.waitForTimeout(600);
  const s3 = await page.evaluate(() => ({ on: window.__lab.studio3d.active, failed: window.__lab.studio3d.app.engine.failed, gv: document.body.dataset.gv3d }));
  log(s3.on && !s3.failed && s3.gv === 'on', '3D Studio opens the Three.js workspace inside the Lab app', JSON.stringify(s3));
  // header actions route to the 3D workspace; undo/redo
  const hdr = await page.evaluate(async () => { const S = window.__lab.studio3d.app; S.addPrimitive('torusknot'); await new Promise((r) => setTimeout(r, 150)); const n = Object.keys(S.doc.data.nodes).length; document.getElementById('undo').click(); await new Promise((r) => setTimeout(r, 100)); const n2 = Object.keys(S.doc.data.nodes).length; document.getElementById('redo').click(); await new Promise((r) => setTimeout(r, 100)); const n3 = Object.keys(S.doc.data.nodes).length; return { n, n2, n3 }; });
  log(hdr.n === 2 && hdr.n2 === 1 && hdr.n3 === 2, 'header undo/redo act on the 3D scene while it is in front', JSON.stringify(hdr));
  // save and reopen through the project architecture
  const saved = await page.evaluate(async () => { const S = window.__lab.studio3d.app; S.select(Object.keys(S.doc.data.nodes).filter((i) => S.doc.node(i).type === 'mesh')); S.assignPreset('gold'); await window.__lab.autosave(true); const rec = await window.__lab.IDB.get('projects', window.__lab.PRJ.id); return { has: !!rec?.data?.scene3d, nodes: rec?.data?.scene3d ? Object.keys(rec.data.scene3d.nodes).length : 0, thumb: !!rec?.thumb && rec.thumb.startsWith('data:image') }; });
  log(saved.has && saved.nodes === 2 && saved.thumb, 'autosave stores the scene and a rendered thumbnail in the project record', JSON.stringify(saved));
  const reopened = await page.evaluate(async () => {
    const id = window.__lab.PRJ.id; const rec = await window.__lab.IDB.get('projects', id); window.__lab.studio3d.release(); await window.__lab.projOpen(rec.data); await window.__lab.studio3d.ensure(); await new Promise((r) => setTimeout(r, 400)); const S = window.__lab.studio3d.app; const mats = Object.values(S.doc.data.materials).map((m) => m.preset); return { nodes: Object.keys(S.doc.data.nodes).length, mats, renderer: !!S.engine.renderer };
  });
  log(reopened.nodes === 2 && reopened.mats.includes('gold') && reopened.renderer, 'reopening a project restores the 3D scene', JSON.stringify(reopened));
  const exclusive = await page.evaluate(() => ({
    classic: !!document.getElementById('gv3d-back'),
    library: document.getElementById('lib').getClientRects().length,
    inspector: document.getElementById('panel').getClientRects().length,
    scene: document.getElementById('gv3d-root').getClientRects().length
  }));
  log(!exclusive.classic && !exclusive.library && !exclusive.inspector && exclusive.scene, 'native 3D is the only visible editor', JSON.stringify(exclusive));
  const parent = new URL(page.url()).searchParams.get('project');
  const workspace = page.getByRole('group', { name: 'Switch workspace' });
  await Promise.all([
    page.waitForURL(url => url.searchParams.get('studio') === 'design'),
    workspace.getByRole('button', { name: 'Design Studio' }).click()
  ]);
  await page.waitForFunction(() => !!document.querySelector('.suite-head'));
  const child = await page.evaluate(async () => ({
    parent: (await window.__lab.IDB.get('projects', window.__lab.PRJ.id)).parentId,
    scene: !!document.getElementById('gv3d-root')
  }));
  await Promise.all([
    page.waitForURL(url => url.searchParams.get('studio') === '3d' && url.searchParams.get('project') === parent),
    workspace.getByRole('button', { name: '3D Studio' }).click()
  ]);
  await page.waitForFunction(() => window.__lab?.studio3d?.active && window.__lab.studio3d.app?.doc.data.nodes && Object.keys(window.__lab.studio3d.app.doc.data.nodes).length === 2);
  log(child.parent === parent && !child.scene, 'switching studios preserves the parent project and restores the same 3D scene', JSON.stringify(child));
  log(errors.length === 0, 'no console or page errors during the app session', errors.slice(0, 3).join(' | '));
  await ctx.close(); srv.close();
}

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  try { await part1(browser); await part2(browser); } catch (e) { log(false, 'test run crashed', e.stack || e.message); }
  await browser.close();
  console.log('\n' + results.filter((r) => r[0]).length + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})();
