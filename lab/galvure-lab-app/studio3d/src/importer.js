/* File intake: classification, validation, import orchestration, local asset storage and portable scene packages.
   Everything stays in the browser. Nothing is uploaded. */
import { uid, fmtBytes, fmtCount, safeName, zipStore } from './util.js';
import { addImportedModel, objectStats } from './imported.js';
import { migrate, SCHEMA_VERSION, DOC_KIND } from './schema.js';
import { PROFILES } from './profiles.js';
import { defaultParams } from './geometry.js';

export const MODEL_EXT = ['glb', 'gltf', 'obj', 'mtl', 'fbx', 'stl', 'ply', 'dae'];
export const MODEL_MAIN = ['glb', 'gltf', 'obj', 'fbx', 'stl', 'ply', 'dae'];
export const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp'];
export const HDR_EXT = ['hdr', 'exr'];
export const SUPPORTED_TEXT = '3D models: GLB, GLTF, OBJ (+MTL), FBX, STL, PLY, DAE · Textures: PNG, JPG, WEBP · Environments: HDR, EXR · Vector: SVG (extruded)';
export const BLEND_MESSAGE = 'Blender .blend files cannot be read in the browser. In Blender, choose File › Export › glTF 2.0 (.glb), then import that file here. Textures can stay embedded.';
export const LIMITS = { modelWarn: 40 * 1048576, modelMax: 400 * 1048576, imageWarn: 16 * 1048576, imageMax: 120 * 1048576, hdrWarn: 40 * 1048576 };

export const extOf = (n) => (/\.([a-z0-9]+)$/i.exec(n || '') || [, ''])[1].toLowerCase();
export function classify(name) {
  const e = extOf(name);
  if (MODEL_MAIN.includes(e)) return { kind: 'model', ext: e }; if (e === 'mtl') return { kind: 'resource', ext: e }; if (e === 'bin') return { kind: 'resource', ext: e };
  if (IMAGE_EXT.includes(e)) return { kind: 'image', ext: e }; if (HDR_EXT.includes(e)) return { kind: 'hdr', ext: e }; if (e === 'svg') return { kind: 'svg', ext: e };
  if (e === 'blend' || e === 'blend1') return { kind: 'blend', ext: e }; if (e === 'galvure3d' || e === 'g3d') return { kind: 'project', ext: e };
  if (['tga', 'tif', 'tiff', 'gif', 'bmp'].includes(e)) return { kind: 'image-unsupported', ext: e }; return { kind: 'unknown', ext: e };
}

/* Quick content check by magic bytes so a renamed or truncated file gets a clear message instead of a loader stack trace. */
export async function sniff(file, ext) {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer()); const txt = new TextDecoder().decode(head);
  const is = (...b) => b.every((v, i) => head[i] === v);
  if (file.size === 0) return 'The file is empty.';
  switch (ext) {
    case 'glb': return is(0x67, 0x6c, 0x54, 0x46) ? null : 'This is not a valid GLB file (missing glTF header).';
    case 'gltf': return /^\s*\{/.test(txt) ? null : 'This is not a valid glTF file (expected JSON).';
    case 'fbx': return txt.startsWith('Kaydara FBX Binary') || txt.startsWith('; FBX') ? null : 'This is not a valid FBX file.';
    case 'ply': return txt.startsWith('ply') ? null : 'This is not a valid PLY file (missing header).';
    case 'dae': return /<\?xml|<COLLADA/i.test(txt) ? null : 'This is not a valid DAE file (expected XML).';
    case 'stl': return null; case 'obj': return /[\x00-\x08]/.test(txt) ? 'This does not look like a text OBJ file.' : null;
    case 'png': return is(0x89, 0x50, 0x4e, 0x47) ? null : 'This is not a valid PNG image.';
    case 'jpg': case 'jpeg': return is(0xff, 0xd8) ? null : 'This is not a valid JPEG image.';
    case 'webp': return txt.startsWith('RIFF') && txt.slice(8, 12) === 'WEBP' ? null : 'This is not a valid WEBP image.';
    case 'hdr': return txt.startsWith('#?') ? null : 'This is not a valid Radiance HDR file.';
    case 'exr': return is(0x76, 0x2f, 0x31, 0x01) ? null : 'This is not a valid OpenEXR file.';
    case 'svg': return /<svg/i.test(await file.slice(0, 4096).text()) ? null : 'This is not a valid SVG file.';
    default: return null;
  }
}

/* ---------- local binary storage ---------- */
export class AssetStore {
  constructor(name = 'galvure-studio3d') { this.name = name; this.mem = new Map(); this.db = null; this.useMem = false; }
  async open() {
    if (this.db || this.useMem) return;
    if (typeof indexedDB === 'undefined') { this.useMem = true; return; }
    try {
      this.db = await new Promise((res, rej) => { const rq = indexedDB.open(this.name, 1); rq.onupgradeneeded = () => rq.result.createObjectStore('blobs'); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); rq.onblocked = () => rej(new Error('blocked')); });
    } catch (e) { this.useMem = true; }
  }
  async put(key, blob) { await this.open(); if (this.useMem) { this.mem.set(key, blob); return; } await this._tx('readwrite', (s) => s.put(blob, key)); }
  async get(key) { await this.open(); if (this.useMem) return this.mem.get(key) || null; return (await this._tx('readonly', (s) => s.get(key))) || null; }
  async del(key) { await this.open(); if (this.useMem) { this.mem.delete(key); return; } await this._tx('readwrite', (s) => s.delete(key)); }
  async keys() { await this.open(); if (this.useMem) return [...this.mem.keys()]; return this._tx('readonly', (s) => s.getAllKeys()); }
  _tx(mode, fn) { return new Promise((res, rej) => { const t = this.db.transaction('blobs', mode); const rq = fn(t.objectStore('blobs')); t.oncomplete = () => res(rq?.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('storage aborted')); }); }
}

/* Group dropped files: each model keeps the companion files that arrived with it. */
export function groupFiles(files) {
  const out = { models: [], images: [], hdrs: [], svgs: [], blends: [], projects: [], unsupported: [], resources: [] };
  for (const f of files) {
    const c = classify(f.name);
    if (c.kind === 'model') out.models.push({ main: f, ext: c.ext }); else if (c.kind === 'image') out.images.push(f); else if (c.kind === 'hdr') out.hdrs.push(f); else if (c.kind === 'svg') out.svgs.push(f);
    else if (c.kind === 'blend') out.blends.push(f); else if (c.kind === 'project') out.projects.push(f); else if (c.kind === 'resource') out.resources.push(f); else out.unsupported.push(f);
  }
  // resources for models: every non-model file of the drop (textures, bins, mtl); images stay importable on their own when no model uses them
  for (const m of out.models) m.resources = [...out.resources, ...out.images];
  return out;
}

const budgetNote = (stats, profileName) => {
  const w = []; const p = PROFILES[profileName]; const budget = { economy: 150000, balanced: 600000, high: 3000000 }[profileName] ?? 150000;
  if (stats.triangles > budget) w.push('This model has ' + fmtCount(stats.triangles) + ' triangles. The ' + p.label + ' profile may feel slow on older hardware. Switch profile or simplify the model in your modeling tool.');
  if (stats.maxTexture > 4096) w.push('The largest texture is ' + stats.maxTexture + ' px. Previews downscale textures to the profile limit; exports use up to 2048 px.');
  if (stats.skinned) w.push('The model has skeletal animation. Modifiers are not applied to skinned meshes.');
  return w;
};

/* ---------- import ---------- */
/* ctx: { engine, store, onProgress(stage, fraction, label), signal } */
export async function importFiles(ctx, fileList) {
  const { engine, store } = ctx; const doc = engine.doc; const files = [...fileList]; const res = { imported: [], warnings: [], errors: [], ids: [] };
  const progress = (f, label) => ctx.onProgress?.(Math.min(1, f), label);
  const g = groupFiles(files); const total = g.models.length + g.images.length + g.hdrs.length + g.svgs.length || 1; let done = 0;
  const step = (label) => progress(done / total, label);
  for (const b of g.blends) res.errors.push(b.name + ': ' + BLEND_MESSAGE);
  for (const f of g.unsupported) res.errors.push(f.name + ': unsupported file type. ' + SUPPORTED_TEXT);
  for (const f of files) if (classify(f.name).kind === 'image-unsupported') res.errors.push(f.name + ': this image format is not supported. Use PNG, JPG or WEBP.');
  const getIO = () => engine.ensureIO();
  const bad = async (f, ext, max) => { if (f.size > max) return f.name + ': too large (' + fmtBytes(f.size) + '). Limit is ' + fmtBytes(max) + '.'; return sniff(f, ext).then((m) => (m ? f.name + ': ' + m : null)); };

  for (const m of g.models) {
    if (ctx.signal?.aborted) break; step('Importing ' + m.main.name);
    try {
      const err = await bad(m.main, m.ext, LIMITS.modelMax); if (err) { res.errors.push(err); done++; continue; }
      if (m.main.size > LIMITS.modelWarn) res.warnings.push(m.main.name + ' is ' + fmtBytes(m.main.size) + '. Large models may be slow to load and preview.');
      const lib = await getIO();
      const r = await lib.loadModel({ name: m.main.name, blob: m.main }, m.resources.map((f) => ({ name: f.name, blob: f })), { onProgress: (p) => progress((done + p.fraction) / total, p.label) });
      const stats = objectStats(r.root); const assetId = uid('a'); const resList = [];
      await store.put(assetId, m.main);
      const used = new Set(); for (const f of m.resources) { const key = assetId + ':' + safeName(f.name); await store.put(key, f); resList.push({ name: f.name, key, size: f.size }); used.add(f.name); }
      doc.data.assets[assetId] = { id: assetId, type: 'model', name: m.main.name, ext: m.ext, size: m.main.size, resources: resList, missing: r.missing, stats, clips: r.animations.map((c, i) => ({ index: i, name: c.name || 'Clip ' + (i + 1), duration: c.duration })) };
      engine.sync.setAssetTemplate(assetId, { root: r.root, animations: r.animations });
      const node = addImportedModel(doc, assetId, r.root, { name: m.main.name.replace(/\.[^.]+$/, '') }); res.ids.push(node.id);
      doc.touch(['structure']); doc.commit('Import model'); res.imported.push(m.main.name);
      if (r.missing.length) res.warnings.push(m.main.name + ': missing files — ' + r.missing.join(', ') + '. Import them together with the model, or use Relink on the asset.');
      res.warnings.push(...budgetNote(stats, engine.profileName).map((w) => m.main.name + ': ' + w));
      if (r.animations.length) res.warnings.push(m.main.name + ' contains ' + r.animations.length + ' animation clip' + (r.animations.length > 1 ? 's' : '') + '. Add them from the Animation panel.');
    } catch (e) { res.errors.push(m.main.name + ': ' + friendly(e)); }
    done++;
  }
  for (const f of g.images) {
    if (ctx.signal?.aborted) break; if (g.models.length && g.models.some((m) => m.resources.includes(f)) && !ctx.keepImages) { done++; continue; }
    step('Importing ' + f.name);
    try {
      const err = await bad(f, extOf(f.name), LIMITS.imageMax); if (err) { res.errors.push(err); done++; continue; } if (f.size > LIMITS.imageWarn) res.warnings.push(f.name + ' is ' + fmtBytes(f.size) + '. It is downscaled in previews.');
      const lib = await getIO(); const img = await lib.loadImage(f); const id = uid('a'); await store.put(id, f);
      doc.data.assets[id] = { id, type: 'image', name: f.name, ext: extOf(f.name), size: f.size, w: img.width, h: img.height }; engine.setImage(id, img); res.imported.push(f.name); res.ids.push(id);
      if (Math.max(img.width, img.height) > 4096) res.warnings.push(f.name + ' is ' + img.width + '×' + img.height + ' px. Previews and exports downscale it.');
    } catch (e) { res.errors.push(f.name + ': ' + friendly(e)); }
    done++;
  }
  for (const f of g.hdrs) {
    if (ctx.signal?.aborted) break; step('Importing ' + f.name);
    try {
      const err = await bad(f, extOf(f.name), LIMITS.modelMax); if (err) { res.errors.push(err); done++; continue; } if (f.size > LIMITS.hdrWarn) res.warnings.push(f.name + ' is ' + fmtBytes(f.size) + '. Environment processing may take a moment.');
      const lib = await getIO(); const tex = await lib.loadHDR(f, f.name); const id = uid('a'); await store.put(id, f);
      doc.data.assets[id] = { id, type: 'hdri', name: f.name, ext: extOf(f.name), size: f.size, w: tex.image?.width, h: tex.image?.height }; engine.hdriTextures.set(id, tex);
      doc.data.env.type = 'hdri'; doc.data.env.hdri = id; engine.sync.envKey = null; doc.touch(['env', 'meta']); doc.commit('Import environment'); res.imported.push(f.name); res.ids.push(id);
    } catch (e) { res.errors.push(f.name + ': ' + friendly(e)); }
    done++;
  }
  for (const f of g.svgs) {
    if (ctx.signal?.aborted) break; step('Importing ' + f.name);
    try {
      const err = await bad(f, 'svg', LIMITS.imageMax); if (err) { res.errors.push(err); done++; continue; }
      const text = await f.text(); const id = uid('a'); doc.data.assets[id] = { id, type: 'svg', name: f.name, ext: 'svg', size: f.size, text }; engine.setAssetText(id, text);
      const node = doc.create('mesh', { name: f.name.replace(/\.svg$/i, ''), geometry: { type: 'svg', asset: id, params: defaultParams('svg') }, material: null, modifiers: [] });
      res.ids.push(node.id); doc.touch(['structure']); doc.commit('Import SVG'); res.imported.push(f.name);
    } catch (e) { res.errors.push(f.name + ': ' + friendly(e)); }
    done++;
  }
  for (const f of g.projects) res.errors.push(f.name + ': open scene packages from the project menu (Open scene package), not as an asset.');
  progress(1, 'Done');
  return res;
}
const friendly = (e) => { const m = String(e?.message || e || 'Unknown error'); return m.length > 220 ? m.slice(0, 217) + '…' : m; };

/* Add missing companion files to an imported model and rebuild it. */
export async function relinkModel(ctx, assetId, files) {
  const { engine, store } = ctx; const a = engine.doc.data.assets[assetId]; if (!a) throw new Error('Asset not found.');
  const main = await store.get(assetId); if (!main) throw new Error('The original model file is not stored in this browser. Re-import the model.');
  const resList = a.resources || []; for (const f of files) { const key = assetId + ':' + safeName(f.name); await store.put(key, f); if (!resList.find((r) => r.key === key)) resList.push({ name: f.name, key, size: f.size }); }
  const lib = await engine.ensureIO(); const resources = []; for (const r of resList) { const b = await store.get(r.key); if (b) resources.push({ name: r.name, blob: b }); }
  const r = await lib.loadModel({ name: a.name, blob: main }, resources); a.resources = resList; a.missing = r.missing; a.stats = objectStats(r.root);
  engine.sync.setAssetTemplate(assetId, { root: r.root, animations: r.animations }); rebuildAssetInstances(engine, assetId);
  return { missing: r.missing };
}
export function rebuildAssetInstances(engine, assetId) {
  for (const n of Object.values(engine.doc.data.nodes)) if (n.src?.asset === assetId) { const e = engine.sync.entries.get(n.id); if (e) { engine.sync.disposeEntry(e); engine.sync.entries.delete(n.id); } }
  engine.sync.sync(new Set(['structure'])); engine.sync.sync(new Set(['all'])); engine.syncMixers(); engine.refreshOutlines(); engine.invalidate();
}

/* Rebuild templates for every stored asset when a scene is opened. Missing binaries are reported, never fatal. */
export async function restoreAssets(ctx) {
  const { engine, store } = ctx; const doc = engine.doc; const missing = []; const getIO = () => engine.ensureIO();
  for (const a of Object.values(doc.data.assets)) {
    try {
      if (a.type === 'svg') { engine.setAssetText(a.id, a.text || ''); continue; }
      if (a.type === 'image') { const b = await store.get(a.id); if (!b) { missing.push(a); continue; } engine.images.set(a.id, await (await getIO()).loadImage(b)); continue; }
      if (a.type === 'hdri') { const b = await store.get(a.id); if (!b) { missing.push(a); continue; } engine.hdriTextures.set(a.id, await (await getIO()).loadHDR(b, a.name)); continue; }
      if (a.type === 'model') {
        const b = await store.get(a.id); if (!b) { missing.push(a); continue; } const l = await getIO(); const resources = [];
        for (const r of a.resources || []) { const rb = await store.get(r.key); if (rb) resources.push({ name: r.name, blob: rb }); }
        const r = await l.loadModel({ name: a.name, blob: b }, resources); a.missing = r.missing; engine.sync.setAssetTemplate(a.id, { root: r.root, animations: r.animations });
      }
    } catch (e) { missing.push(a); }
  }
  engine.sync.envKey = null; engine.sync.sync(new Set(['all'])); engine.syncMixers(); engine.refreshOutlines(); engine.invalidate();
  return missing;
}

/* ---------- editable scene package (.galvure3d = zip: scene.json + assets/) ---------- */
export async function packScene(engine, store, { withAssets = true } = {}) {
  const doc = engine.doc; const json = JSON.stringify(doc.toJSON(), null, 1); const files = [{ name: 'scene.json', data: new TextEncoder().encode(json) }]; const absent = [];
  files.push({ name: 'README.txt', data: new TextEncoder().encode('GALVURE Lab 3D scene package. Open it from GALVURE Lab > 3D Studio > Open scene package.\nscene.json is the editable scene (schema ' + SCHEMA_VERSION + ').\nassets/ holds imported models, textures and environments.\n') });
  if (withAssets) for (const a of Object.values(doc.data.assets)) {
    const keys = [a.id, ...(a.resources || []).map((r) => r.key)];
    for (const k of keys) { const b = await store.get(k); if (!b) { if (k === a.id && a.type !== 'svg') absent.push(a.name); continue; } files.push({ name: 'assets/' + k.replace(/[^\w.:-]+/g, '_') + '.bin', data: new Uint8Array(await b.arrayBuffer()) }); }
  }
  return { blob: zipStore(files), missingAssets: absent };
}
export async function unpackScene(ctx, file) {
  const lib = await ctx.engine.ensureIO(); const u8 = new Uint8Array(await file.arrayBuffer());
  let entries; try { entries = lib.unzip(u8); } catch (e) { throw new Error('This file is not a valid GALVURE 3D scene package.'); }
  if (!entries['scene.json']) throw new Error('The package has no scene.json.'); let raw; try { raw = JSON.parse(new TextDecoder().decode(entries['scene.json'])); } catch (e) { throw new Error('scene.json could not be read.'); }
  const { doc, migrated, from } = migrate(raw);
  for (const [name, data] of Object.entries(entries)) { if (!name.startsWith('assets/')) continue; const key = name.slice(7, -4); await ctx.store.put(unsafeKey(key, doc), new Blob([data])); }
  return { data: doc, migrated, from };
}
/* Package keys replace unsafe characters; map them back to the keys used in the scene. */
function unsafeKey(key, doc) {
  for (const a of Object.values(doc.assets)) { if (a.id.replace(/[^\w.:-]+/g, '_') === key) return a.id; for (const r of a.resources || []) if (r.key.replace(/[^\w.:-]+/g, '_') === key) return r.key; }
  return key;
}
export { DOC_KIND };
