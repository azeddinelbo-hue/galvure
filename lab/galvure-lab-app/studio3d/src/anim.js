/* Keyframe animation: tracks, deterministic evaluation, timeline operations and presets.
   Track path forms:
     n:<node>:position|rotation|scale        n:<node>:light.intensity|light.color     n:<node>:mod.<modifier>.intensity
     m:<material>:color|roughness|metalness|opacity|emissiveIntensity|emissive
     t:<material>:<slot>:offset|scale|rotation          cam:position|target|fov                                          */
import { clamp, ease, uid, clone, hexToRgb, rgbToHex, DEG } from './util.js';
import { defaultModifier } from './modifiers.js';

export const isVec = (v) => Array.isArray(v);
const mixV = (a, b, t) => (isVec(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t);
const eq = (a, b) => (isVec(a) ? a.every((x, i) => Math.abs(x - b[i]) < 1e-9) : Math.abs(a - b) < 1e-9);

/* Map real playback time to local animation time using delay, repeat, reverse and loop mode. */
export function mapTime(anim, time) {
  const dur = Math.max(0.001, anim.duration); const t = time - (anim.delay || 0);
  if (t <= 0) return anim.reverse ? dur : 0;
  let local;
  if (anim.loop === 'once') local = Math.min(t, dur);
  else {
    const pp = anim.loop === 'pingpong'; const span = pp ? dur * 2 : dur; const maxT = anim.repeat > 0 ? span * anim.repeat : Infinity;
    if (t >= maxT) local = pp ? 0 : dur; // finished: hold the last state
    else { const m = t % span; local = pp ? (m <= dur ? m : span - m) : m; }
  }
  return anim.reverse ? dur - local : local;
}

/* Sample one track. When `periodic` the value wraps smoothly from the last key to the first one. */
export function sampleTrack(track, t, duration, periodic) {
  const keys = track.keys; if (!keys.length) return undefined;
  if (keys.length === 1) return clone(keys[0].v);
  const first = keys[0]; const last = keys[keys.length - 1];
  if (periodic && (t > last.t || t < first.t)) {
    const span = first.t + duration - last.t; if (span <= 1e-9) return clone(last.v);
    const local = t >= last.t ? t - last.t : t + duration - last.t;
    return mixV(last.v, first.v, ease(last.e, local / span));
  }
  if (t <= first.t) return clone(first.v); if (t >= last.t) return clone(last.v);
  let i = 0; while (keys[i + 1].t < t) i++;
  const a = keys[i]; const b = keys[i + 1]; return mixV(a.v, b.v, ease(a.e, (t - a.t) / (b.t - a.t)));
}

/* Deterministic: the result depends only on the document and the time. Returns Map(path -> value). */
export function evaluate(anim, time) {
  const t = mapTime(anim, time); const out = new Map();
  for (const tr of anim.tracks) { if (tr.mute) continue; const v = sampleTrack(tr, t, anim.duration, anim.seamless && anim.loop !== 'once'); if (v !== undefined) out.set(tr.path, v); }
  return out;
}

/* ---------- editing ---------- */
export const snapTime = (t, fps) => Math.round(t * fps) / fps;
export function findTrack(anim, path) { return anim.tracks.find((t) => t.path === path); }
export function setKey(anim, path, t, value, easeName = 'easeInOut') {
  let tr = findTrack(anim, path); if (!tr) { tr = { id: uid('tr'), path, keys: [] }; anim.tracks.push(tr); }
  t = clamp(snapTime(t, anim.fps), 0, anim.duration);
  const ex = tr.keys.find((k) => Math.abs(k.t - t) < 0.5 / anim.fps);
  if (ex) { ex.v = clone(value); } else { tr.keys.push({ t, v: clone(value), e: easeName }); tr.keys.sort((a, b) => a.t - b.t); }
  return tr;
}
export function hasKeyAt(anim, path, t) { const tr = findTrack(anim, path); return !!tr?.keys.some((k) => Math.abs(k.t - t) < 0.5 / anim.fps); }
export function removeKey(anim, path, index) { const tr = findTrack(anim, path); if (!tr) return; tr.keys.splice(index, 1); if (!tr.keys.length) anim.tracks = anim.tracks.filter((x) => x !== tr); }
export function moveKey(anim, path, index, t) { const tr = findTrack(anim, path); if (!tr) return; const k = tr.keys[index]; if (!k) return; k.t = clamp(snapTime(t, anim.fps), 0, anim.duration); tr.keys.sort((a, b) => a.t - b.t); }
export function duplicateKey(anim, path, index, dt) { const tr = findTrack(anim, path); const k = tr?.keys[index]; if (!k) return null; const nt = clamp(snapTime(k.t + (dt || 1 / anim.fps * 10), anim.fps), 0, anim.duration); return setKey(anim, path, nt, k.v, k.e); }
export function setEase(anim, path, index, e) { const k = findTrack(anim, path)?.keys[index]; if (k) k.e = e; }
export function clearTracks(anim, pred = () => true) { anim.tracks = anim.tracks.filter((t) => !pred(t)); }
export function toggleKey(anim, path, t, value) {
  const tr = findTrack(anim, path); const i = tr ? tr.keys.findIndex((k) => Math.abs(k.t - t) < 0.5 / anim.fps) : -1;
  if (i >= 0) { removeKey(anim, path, i); return false; } setKey(anim, path, t, value); return true;
}
/* Make every track return to its first value at the end so a loop has no jump. */
export function makeSeamless(anim) {
  anim.seamless = true;
  for (const tr of anim.tracks) { const f = tr.keys[0]; const l = tr.keys[tr.keys.length - 1]; if (f && l && l.t < anim.duration - 1e-6) tr.keys.push({ t: anim.duration, v: clone(f.v), e: l.e }); else if (f && l && !eq(f.v, l.v) && l.t >= anim.duration - 1e-6 && tr.keys.length > 1) l.v = clone(f.v); }
}
export const trackLabel = (doc, path) => {
  const d = doc.data; const [kind, id, ...rest] = path.split(':');
  if (kind === 'n') { const n = d.nodes[id]; const prop = rest.join(':'); const mm = /^mod\.([^.]+)\.intensity$/.exec(prop); const mod = mm && n?.modifiers?.find((x) => x.id === mm[1]);
    return (n?.name || 'Missing object') + ' · ' + (mod ? (MODIFIER_LABEL(mod.type) + ' intensity') : prop.replace('light.', 'light ')); }
  if (kind === 'm') return (d.materials[id]?.name || 'Material') + ' · ' + rest.join(' ');
  if (kind === 't') return (d.materials[id]?.name || 'Material') + ' · ' + rest[0] + ' ' + rest[1];
  if (kind === 'cam') return 'Camera · ' + id;
  return path;
};
const MODIFIER_LABEL = (t) => t.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

/* ---------- presets ---------- */
const loopNote = 'loop';
export const ANIM_PRESETS = {
  turntable: { label: 'Turntable', needs: 'node', seamless: true },
  cameraOrbit: { label: 'Camera orbit', needs: 'none', seamless: true },
  floating: { label: 'Floating', needs: 'node', seamless: true },
  oscillation: { label: 'Oscillation', needs: 'node', seamless: true },
  rotation: { label: 'Rotation', needs: 'node', seamless: true },
  reveal: { label: 'Reveal', needs: 'node', seamless: false },
  assembly: { label: 'Assembly', needs: 'mesh', seamless: false },
  explode: { label: 'Explode', needs: 'mesh', seamless: false },
  materialTransition: { label: 'Material transition', needs: 'mesh', seamless: true },
  textureMovement: { label: 'Texture movement', needs: 'mesh', seamless: true },
  geometryDeformation: { label: 'Geometry deformation', needs: 'mesh', seamless: true },
  pulsation: { label: 'Pulsation', needs: 'node', seamless: true },
  lightSweep: { label: 'Light sweep', needs: 'light', seamless: true },
  seamlessLoop: { label: 'Make loop seamless', needs: 'none' },
};

function ensureMod(doc, nodeId, type) {
  const n = doc.node(nodeId); n.modifiers = n.modifiers || []; let m = n.modifiers.find((x) => x.type === type);
  if (!m) { m = defaultModifier(type); m.intensity = 0; n.modifiers.push(m); }
  return m;
}
function ensureMaterial(doc, nodeId) {
  const n = doc.node(nodeId); if (!n.material) throw new Error('Assign a material to the object first. Imported materials stay unchanged until you edit or replace them.');
  return n.material;
}
const rotKeys = (anim, path, from, axisIdx, total, dur, e = 'linear') => { const to = [...from]; to[axisIdx] += total; setKey(anim, path, 0, from, e); setKey(anim, path, dur, to, e); };

/* Adds tracks for a preset. Returns a short description. Throws a readable Error when the target cannot support it. */
export function applyPreset(doc, name, targetId) {
  const anim = doc.data.anim; const dur = anim.duration; const d = doc.data; const n = targetId ? doc.node(targetId) : null; const P = ANIM_PRESETS[name];
  if (!P) throw new Error('Unknown preset');
  if (P.needs === 'node' && !n) throw new Error('Select an object first.');
  if (P.needs === 'mesh' && (!n || n.type !== 'mesh')) throw new Error('Select a mesh object first.');
  if (P.needs === 'light' && (!n || n.type !== 'light')) throw new Error('Select a light first.');
  const np = (prop) => 'n:' + targetId + ':' + prop;
  clearPresetTracks(anim, name, targetId);
  switch (name) {
    case 'turntable': rotKeys(anim, np('rotation'), n.rotation, 1, 360, dur); break;
    case 'rotation': rotKeys(anim, np('rotation'), n.rotation, 2, 360, dur, 'easeInOut'); break;
    case 'cameraOrbit': {
      const c = d.camera; const dx = c.position[0] - c.target[0]; const dz = c.position[2] - c.target[2]; const r = Math.hypot(dx, dz); const a0 = Math.atan2(dz, dx); const steps = 12;
      for (let i = 0; i <= steps; i++) { const a = a0 + (i / steps) * Math.PI * 2; setKey(anim, 'cam:position', (dur * i) / steps, [c.target[0] + Math.cos(a) * r, c.position[1], c.target[2] + Math.sin(a) * r], 'linear'); }
      break;
    }
    case 'floating': { const y = n.position[1]; const a = 0.2; setKey(anim, np('position'), 0, n.position, 'sine'); setKey(anim, np('position'), dur / 2, [n.position[0], y + a, n.position[2]], 'sine'); setKey(anim, np('position'), dur, n.position, 'sine'); break; }
    case 'oscillation': { const r = n.rotation; const k = (i, v) => setKey(anim, np('rotation'), (dur * i) / 4, [r[0], r[1], r[2] + v], 'sine'); k(0, 0); k(1, 15); k(2, 0); k(3, -15); k(4, 0); break; }
    case 'reveal': { const s = n.scale; const t = Math.min(1.2, dur * 0.4); setKey(anim, np('scale'), 0, [0.001, 0.001, 0.001], 'backOut'); setKey(anim, np('scale'), t, s, 'backOut'); setKey(anim, np('scale'), dur, s, 'linear'); break; }
    case 'pulsation': { const s = n.scale; setKey(anim, np('scale'), 0, s, 'sine'); setKey(anim, np('scale'), dur / 2, s.map((x) => x * 1.12), 'sine'); setKey(anim, np('scale'), dur, s, 'sine'); break; }
    case 'explode': case 'assembly': { const m = ensureMod(doc, targetId, 'explode'); const path = 'n:' + targetId + ':mod.' + m.id + '.intensity'; const t = dur * 0.7;
      if (name === 'explode') { setKey(anim, path, 0, 0, 'easeOut'); setKey(anim, path, t, 1, 'easeOut'); } else { setKey(anim, path, 0, 1, 'easeOut'); setKey(anim, path, t, 0, 'easeOut'); } setKey(anim, path, dur, name === 'explode' ? 1 : 0, 'linear'); break; }
    case 'geometryDeformation': { const m = ensureMod(doc, targetId, 'twist'); const path = 'n:' + targetId + ':mod.' + m.id + '.intensity'; setKey(anim, path, 0, 0, 'sine'); setKey(anim, path, dur / 2, 1, 'sine'); setKey(anim, path, dur, 0, 'sine'); break; }
    case 'materialTransition': {
      const mid = ensureMaterial(doc, targetId); const col = hexToRgb(d.materials[mid].params.color); const b = [1 - col[0], 1 - col[1], 1 - col[2]]; const path = 'm:' + mid + ':color';
      setKey(anim, path, 0, col, 'sine'); setKey(anim, path, dur / 2, b, 'sine'); setKey(anim, path, dur, col, 'sine'); break;
    }
    case 'textureMovement': {
      const mid = ensureMaterial(doc, targetId); const spec = d.materials[mid]; const slot = spec.maps?.map ? 'map' : Object.keys(spec.maps || {})[0];
      if (!slot) throw new Error('Add a texture to the material first (Texture tab).');
      const uv = spec.maps[slot].uv || {}; const o = [uv.offsetU || 0, uv.offsetV || 0]; const path = 't:' + mid + ':' + slot + ':offset'; setKey(anim, path, 0, o, 'linear'); setKey(anim, path, dur, [o[0] + 1, o[1]], 'linear'); break;
    }
    case 'lightSweep': { const p = n.position; setKey(anim, np('position'), 0, [p[0] - 3, p[1], p[2]], 'sine'); setKey(anim, np('position'), dur / 2, [p[0] + 3, p[1], p[2]], 'sine'); setKey(anim, np('position'), dur, [p[0] - 3, p[1], p[2]], 'sine'); break; }
    case 'seamlessLoop': makeSeamless(anim); return 'Loop made seamless';
  }
  if (P.seamless) { anim.seamless = true; anim.loop = anim.loop === 'once' ? 'loop' : anim.loop; }
  doc.touch(['anim', 'modifiers']); return P.label + ' added';
}
function clearPresetTracks(anim, name, targetId) {
  const prefix = { turntable: 'n:' + targetId + ':rotation', rotation: 'n:' + targetId + ':rotation', cameraOrbit: 'cam:position', floating: 'n:' + targetId + ':position', oscillation: 'n:' + targetId + ':rotation', reveal: 'n:' + targetId + ':scale', pulsation: 'n:' + targetId + ':scale', lightSweep: 'n:' + targetId + ':position' }[name];
  if (prefix) clearTracks(anim, (t) => t.path === prefix);
}
void loopNote; void rgbToHex; void DEG;
