/* Exports: images, animation, 3D files and presets. Helpers, gizmos, outlines, grid and guides never appear in output. */
import * as THREE from 'three';
import { safeName, zipStore, fmtBytes, clone, DEG } from './util.js';
import { packScene } from './importer.js';
import { POST_EFFECTS } from './post.js';
import { MAX_EXPORT_EDGE } from './profiles.js';

export class ExportCancelled extends Error { constructor() { super('Export cancelled.'); this.cancelled = true; } }
const stamp = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); };
export const fileName = (doc, ext, suffix = '') => 'galvure-3d-' + safeName(doc.data.meta.name, 'scene') + suffix + '-' + stamp() + '.' + ext;

export const FORMATS = {
  png: { label: 'PNG', group: 'Image', mime: 'image/png', ext: 'png', alpha: true },
  jpg: { label: 'JPG', group: 'Image', mime: 'image/jpeg', ext: 'jpg', alpha: false },
  webp: { label: 'WEBP', group: 'Image', mime: 'image/webp', ext: 'webp', alpha: true },
  webm: { label: 'WebM video', group: 'Animation', mime: 'video/webm', ext: 'webm', anim: true },
  mp4: { label: 'MP4 video', group: 'Animation', mime: 'video/mp4', ext: 'mp4', anim: true },
  gif: { label: 'GIF', group: 'Animation', mime: 'image/gif', ext: 'gif', anim: true, alpha: true },
  seq: { label: 'PNG sequence (.zip)', group: 'Animation', mime: 'application/zip', ext: 'zip', anim: true, alpha: true },
  glb: { label: 'GLB', group: '3D model', ext: 'glb', model: true },
  gltf: { label: 'GLTF', group: '3D model', ext: 'gltf', model: true },
  obj: { label: 'OBJ', group: '3D model', ext: 'obj', model: true },
  stl: { label: 'STL', group: '3D model', ext: 'stl', model: true },
  project: { label: 'Scene package (.galvure3d)', group: 'Editable', ext: 'galvure3d', data: true },
};

export function videoSupport() {
  const has = typeof MediaRecorder !== 'undefined'; if (!has) return { webm: false, mp4: false };
  const webm = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
  const mp4 = ['video/mp4;codecs=avc1.640033', 'video/mp4;codecs=avc1.42E01E', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
  return { webm: webm || false, mp4: mp4 || false };
}

/* What cannot be preserved in the chosen format. Shown before the export starts. */
export function exportWarnings(engine, fmt) {
  const d = engine.doc.data; const f = FORMATS[fmt]; const w = []; if (!f) return w;
  const hasMods = Object.values(d.nodes).some((n) => n.modifiers?.some((m) => m.enabled));
  const hasPost = d.post.stack.some((s) => s.enabled);
  if (f.model) {
    if (hasMods) w.push('Modifiers are baked into the exported geometry. They are not editable afterwards, and instancing becomes real copies.');
    if (hasPost) w.push('Post-processing effects are not part of 3D files.');
    w.push('Environment, background, fog, ground and contact shadows are not exported.');
    if (fmt === 'obj' || fmt === 'stl') w.push((fmt === 'stl' ? 'STL' : 'OBJ') + ' has no materials or textures. Only geometry is written.');
    if (fmt === 'stl') w.push('STL contains triangles only. Lines and points are left out, and all meshes are merged into one solid.');
    if (fmt === 'glb' || fmt === 'gltf') {
      if (Object.values(d.nodes).some((n) => n.type === 'light' && ['ambient', 'hemisphere'].includes(n.light?.type))) w.push('Ambient and hemisphere lights are not supported by glTF and are left out.');
      if (d.anim.tracks.some((t) => !t.path.startsWith('n:') || /:(light|mod)\./.test(t.path))) w.push('Only object position, rotation and scale animation is exported. Material, light, modifier and camera animation is left out.');
      w.push('Procedural textures are baked into images. Some material features (for example sheen on older viewers) depend on the receiving application.');
    }
    if (Object.values(d.nodes).some((n) => n.skinned)) w.push('Skinned (rigged) meshes are not re-exported. Their static pose is skipped.');
  }
  if (f.anim) {
    if (fmt === 'mp4' && !videoSupport().mp4) w.push('This browser cannot record MP4. Use WebM, or GIF / PNG sequence.');
    if (fmt === 'webm' && !videoSupport().webm) w.push('This browser cannot record video. Use GIF or PNG sequence.');
    if (fmt === 'mp4' || fmt === 'webm') w.push('Video keeps the scene background; transparency is kept only in PNG sequence and GIF.');
    if (fmt === 'mp4' || fmt === 'webm') w.push('Video is recorded frame by frame in real time, so it takes about as long as the clip.');
    if (fmt === 'gif') w.push('GIF is limited to 256 colours and 20 fps.');
    if (!d.anim.tracks.length && !(d.anim.clips || []).length) w.push('The timeline has no keyframes, so every frame will be identical.');
  }
  if (f.alpha === false && d.export.transparent) w.push(f.label + ' cannot store transparency. The background color is used.');
  const skipped = engine.skipped?.length ? engine.skipped : []; void skipped;
  return w;
}

/* The exported size: scale option on top of the composition size, limited to the device. */
export function outputSize(engine, opts = {}) {
  const c = engine.doc.data.comp; const e = engine.doc.data.export; const scale = opts.scale ?? e.scale ?? 1; let w = Math.round(c.width * scale); let h = Math.round(c.height * scale); const lim = engine.renderer ? engine.maxEdge() : MAX_EXPORT_EDGE; const warn = [];
  if (Math.max(w, h) > lim) { const k = lim / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); warn.push('Size reduced to ' + w + '×' + h + ' px (device limit).'); }
  return { w: Math.max(16, w), h: Math.max(16, h), warn };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tick = () => new Promise((r) => requestAnimationFrame(() => r()));
const toBlob = (canvas, mime, q) => new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('The browser could not encode this image.'))), mime, q));

/* ctx: { engine, store, signal, onProgress(f, label), gifEncode } -> { blob, name, warnings } */
export async function runExport(ctx, fmt, overrides = {}) {
  const { engine } = ctx; const doc = engine.doc; const f = FORMATS[fmt]; if (!f) throw new Error('Unknown export format.');
  const opts = { ...doc.data.export, ...overrides }; const warnings = exportWarnings(engine, fmt); const check = () => { if (ctx.signal?.aborted) throw new ExportCancelled(); };
  const prog = (p, l) => ctx.onProgress?.(p, l);
  if (f.data) { prog(0.1, 'Packing scene'); const r = await packScene(engine, ctx.store); if (r.missingAssets.length) warnings.push('These assets are not stored in this browser and were not included: ' + r.missingAssets.join(', ') + '.'); return { blob: r.blob, name: fileName(doc, f.ext), warnings }; }
  if (f.model) return exportModel(ctx, fmt, opts, warnings);
  if (!engine.renderer) throw new Error('3D rendering is not available on this device, so images and video cannot be rendered. Scene packages and presets can still be exported.');
  const size = outputSize(engine, opts); warnings.push(...size.warn); const transparent = !!opts.transparent && f.alpha !== false; const bgColor = opts.backgroundColor || '#ffffff';
  const restore = engine.beginExport({ profile: 'high' }); 
  try {
    const frame = (time, into) => engine.renderFrame({ width: size.w, height: size.h, time, transparent, color: bgColor, bgMode: opts.background, flatten: f.alpha === false || (!transparent && (fmt === 'mp4' || fmt === 'webm')) , aa: opts.aa, into });
    if (!f.anim) {
      prog(0.1, 'Rendering'); await tick(); check(); const r = frame(engine.time); warnings.push(...r.warnings);
      const mime = fmt === 'png' ? 'image/png' : fmt === 'jpg' ? 'image/jpeg' : 'image/webp'; prog(0.8, 'Encoding'); const blob = await toBlob(r.canvas, mime, opts.quality);
      if (fmt === 'webp' && blob.type !== 'image/webp') warnings.push('This browser cannot encode WEBP; a PNG was saved instead.');
      return { blob, name: fileName(doc, blob.type === 'image/webp' || fmt !== 'webp' ? f.ext : 'png', transparent ? '-transparent' : ''), warnings, width: r.width, height: r.height };
    }
    const a = doc.data.anim; const fps = clamp(fmt === 'gif' ? Math.min(20, opts.fps) : opts.fps, 1, 60); const dur = Math.max(0.1, opts.duration ?? a.duration); const total = Math.max(1, Math.round(dur * fps));
    const tOf = (i) => (a.loop === 'once' ? (total === 1 ? 0 : (i / (total - 1)) * dur) : i / fps);
    if (fmt === 'seq' || fmt === 'gif') {
      const cap = fmt === 'gif' ? 150 : 900; if (total > cap) throw new Error('This clip has ' + total + ' frames; the limit for ' + f.label + ' is ' + cap + '. Shorten the duration or lower the frame rate.');
      const frames = []; const files = []; let bytes = 0;
      if (fmt === 'gif') { const m = Math.max(size.w, size.h); if (m > 960) warnings.push('GIFs larger than 960 px are very slow to encode. Consider a smaller size.'); }
      for (let i = 0; i < total; i++) {
        check(); prog(i / total * 0.9, 'Frame ' + (i + 1) + ' of ' + total); await tick(); const r = frame(tOf(i)); await sleep(0);
        if (fmt === 'seq') { const b = await toBlob(r.canvas, 'image/png'); bytes += b.size; if (bytes > 700 * 1048576) throw new Error('The sequence is larger than 700 MB. Reduce the size or the number of frames.'); files.push({ name: 'frame_' + String(i + 1).padStart(4, '0') + '.png', data: new Uint8Array(await b.arrayBuffer()) }); }
        else frames.push(r.canvas.getContext('2d').getImageData(0, 0, r.width, r.height).data);
      }
      if (fmt === 'seq') { prog(0.95, 'Packing'); return { blob: zipStore(files), name: fileName(doc, 'zip', '-frames'), warnings, width: size.w, height: size.h, frames: total }; }
      const enc = ctx.gifEncode || (typeof window !== 'undefined' ? window.gifEncode : null); if (!enc) throw new Error('The GIF encoder is not available in this build.');
      prog(0.92, 'Building GIF'); await tick(); const blob = new Blob([enc(frames, size.w, size.h, Math.round(100 / fps), transparent, a.loop !== 'once')], { type: 'image/gif' });
      return { blob, name: fileName(doc, 'gif'), warnings, width: size.w, height: size.h, frames: total };
    }
    // video
    const vs = videoSupport(); const mime = fmt === 'mp4' ? vs.mp4 : vs.webm; if (!mime) throw new Error(fmt === 'mp4' ? 'This browser cannot record MP4. Use WebM, GIF or a PNG sequence.' : 'This browser cannot record video. Use GIF or a PNG sequence.');
    const canvas = document.createElement('canvas'); const first = frame(tOf(0), canvas); const stream = canvas.captureStream(0); const track = stream.getVideoTracks()[0]; const chunks = [];
    const bitrate = clamp(size.w * size.h * fps * 0.1, 2e6, 40e6); const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); }; const stopped = new Promise((res) => { rec.onstop = res; }); rec.start(250);
    const t0 = performance.now(); void first;
    try {
      for (let i = 0; i < total; i++) {
        check(); prog(i / total * 0.95, 'Frame ' + (i + 1) + ' of ' + total); frame(tOf(i), canvas); track.requestFrame?.();
        const wait = t0 + ((i + 1) * 1000) / fps - performance.now(); if (wait > 0) await sleep(wait); else await sleep(0);
      }
    } finally { if (rec.state !== 'inactive') rec.stop(); await stopped; stream.getTracks().forEach((t) => t.stop()); }
    const blob = new Blob(chunks, { type: mime.split(';')[0] }); if (!blob.size) throw new Error('The browser produced an empty video.');
    return { blob, name: fileName(doc, f.ext), warnings, width: size.w, height: size.h, frames: total };
  } finally { restore(); }
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- 3D models ---------- */
function buildExportGroup(engine, fmt, warnings) {
  const root = new THREE.Group(); root.name = 'GALVURE scene'; const sync = engine.sync; sync.content.updateMatrixWorld(true); let skipped = 0; let instanced = 0;
  const visible = (o) => { for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; };
  sync.content.traverse((o) => {
    if (o.userData.helper || o.userData.outline || o.userData.placeholder || !visible(o)) return;
    if (o.isMesh || o.isLine || o.isPoints) {
      if (o.isSkinnedMesh) { skipped++; return; } if (fmt === 'stl' && !o.isMesh) return; if (!o.geometry?.attributes?.position) return;
      const nodeId = (() => { for (let p = o; p; p = p.parent) if (p.userData.nodeId) return p.userData.nodeId; return null; })(); const name = engine.doc.node(nodeId)?.name || o.name || 'Mesh';
      if (o.isInstancedMesh) { const max = Math.min(o.count, 3000); if (o.count > max) warnings.push('Instancing was limited to ' + max + ' copies in the export.'); for (let i = 0; i < max; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); const c = new THREE.Mesh(o.geometry, o.material); c.name = name + '.' + (i + 1); c.applyMatrix4(o.matrixWorld.clone().multiply(m)); root.add(c); } instanced += max; return; }
      const c = o.isMesh ? new THREE.Mesh(o.geometry, o.material) : o.isLine ? new THREE.LineSegments(o.geometry, o.material) : new THREE.Points(o.geometry, o.material);
      c.name = name; c.applyMatrix4(o.matrixWorld); if (nodeId) c.userData.srcNode = nodeId; root.add(c);
    } else if (o.isLight && fmt !== 'obj' && fmt !== 'stl') {
      if (o.isAmbientLight || o.isHemisphereLight) return; const c = o.clone(); c.shadow = undefined; o.updateWorldMatrix(true, false); c.applyMatrix4(o.matrixWorld); c.name = engine.doc.node(o.userData.nodeId)?.name || 'Light'; root.add(c);
      if (c.target) { const t = new THREE.Object3D(); const wp = new THREE.Vector3(); o.target.getWorldPosition(wp); t.position.copy(wp); root.add(t); c.target = t; }
    }
  });
  if (skipped) warnings.push(skipped + ' skinned mesh' + (skipped > 1 ? 'es were' : ' was') + ' skipped.');
  void instanced; return root;
}
function animationClips(engine, group) {
  const a = engine.doc.data.anim; const byNode = new Map(); group.children.forEach((c) => { if (c.userData.srcNode) byNode.set(c.userData.srcNode, c); });
  const dur = a.duration; const fps = Math.min(a.fps, 30); const times = []; for (let t = 0; t <= dur + 1e-6; t += 1 / fps) times.push(+t.toFixed(5)); if (!times.length || times.length > 900) return [];
  const tracks = []; const q = new THREE.Quaternion(); const e = new THREE.Euler();
  for (const tr of a.tracks) {
    const m = /^n:([^:]+):(position|rotation|scale)$/.exec(tr.path); if (!m) continue; const obj = byNode.get(m[1]); if (!obj) continue;
    // animated values are local to the node; only top-level nodes keep identical meaning in a flat export
    const n = engine.doc.node(m[1]); if (!n || (n.parent && n.parent !== 'root')) continue; obj.name = obj.name + '#' + m[1].slice(-4);
    const vals = []; times.forEach((t) => { const pose = engine.poseAt(t); const v = pose.get(tr.path); if (v === undefined) return; if (m[2] === 'rotation') { e.set(v[0] * DEG, v[1] * DEG, v[2] * DEG, 'XYZ'); q.setFromEuler(e); vals.push(q.x, q.y, q.z, q.w); } else vals.push(v[0], v[1], v[2]); });
    if (vals.length) tracks.push(m[2] === 'rotation' ? new THREE.QuaternionKeyframeTrack(obj.name + '.quaternion', times, vals) : new THREE.VectorKeyframeTrack(obj.name + '.' + m[2], times, vals));
  }
  return tracks.length ? [new THREE.AnimationClip('Timeline', dur, tracks)] : [];
}
async function exportModel(ctx, fmt, opts, warnings) {
  const { engine } = ctx; const doc = engine.doc; const io = await engine.ensureIO(); ctx.onProgress?.(0.2, 'Preparing scene');
  const group = buildExportGroup(engine, fmt, warnings); if (!group.children.some((c) => c.isMesh || c.isLine || c.isPoints)) throw new Error('There is nothing visible to export. Add or show an object first.');
  let blob; ctx.onProgress?.(0.5, 'Writing ' + fmt.toUpperCase());
  if (fmt === 'obj') blob = io.exportOBJ(group); else if (fmt === 'stl') blob = io.exportSTL(group);
  else { const clips = opts.animations ? animationClips(engine, group) : []; group.updateMatrixWorld(true); blob = await io.exportGLTF(group, { binary: fmt === 'glb', animations: clips, maxTextureSize: 2048 }); }
  if (blob.size > 150 * 1048576) warnings.push('The file is ' + fmtBytes(blob.size) + '.');
  return { blob, name: fileName(doc, FORMATS[fmt].ext), warnings };
}

/* ---------- presets ---------- */
export const PRESET_KINDS = { scene: 'Scene look', material: 'Material', texture: 'Texture', effects: 'Effect stack' };
export function makePreset(doc, kind, id) {
  const d = doc.data; const base = { kind: 'galvure-3d-preset', preset: kind, schema: 1, name: '', created: Date.now() };
  if (kind === 'material') { const m = d.materials[id]; if (!m) throw new Error('Select an object with a material first.'); const spec = clone(m); delete spec.id; for (const s of Object.values(spec.maps || {})) if (s.type === 'image' || s.asset) { delete s.asset; s.type = 'procedural'; s.kind = 'noise'; } return { ...base, name: m.name || 'Material', data: spec, note: 'Image textures are not included in presets.' }; }
  if (kind === 'texture') { const m = d.materials[id]; const slot = m && Object.keys(m.maps || {})[0]; if (!slot) throw new Error('The selected material has no texture to export.'); const t = clone(m.maps[slot]); if (t.type === 'image') throw new Error('Image textures are exported with the scene package. Only procedural textures can be saved as presets.'); return { ...base, name: m.name + ' ' + slot, data: t }; }
  if (kind === 'effects') { if (!d.post.stack.length) throw new Error('Add at least one effect first.'); return { ...base, name: d.meta.name + ' effects', data: clone(d.post.stack) }; }
  const nodes = Object.values(d.nodes).filter((n) => n.type === 'light').map((n) => clone(n));
  return { ...base, name: d.meta.name + ' look', data: { env: clone(d.env), lights: nodes, post: clone(d.post.stack), camera: clone(d.camera), comp: clone(d.comp) } };
}
export function presetBlob(p) { return new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' }); }
export function parsePreset(text) {
  let p; try { p = JSON.parse(text); } catch (e) { throw new Error('This preset file could not be read.'); }
  if (p?.kind !== 'galvure-3d-preset' || !p.data) throw new Error('This is not a GALVURE 3D preset.'); if (p.schema > 1) throw new Error('This preset was made by a newer version.'); return p;
}
void POST_EFFECTS;
