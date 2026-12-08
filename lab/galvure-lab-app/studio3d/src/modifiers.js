/* Non-destructive modifier stack. Source geometry is never changed: every step works on a copy and the result is cached by the caller. */
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { clamp, rng, uid, DEG } from './util.js';

const F = (k, label, min, max, step, def, extra = {}) => ({ k, label, min, max, step, def, ...extra });
const AXIS = (def = 'y', label = 'Axis') => ({ k: 'axis', label, type: 'select', options: ['x', 'y', 'z'], def });
const SEED = F('seed', 'Seed', 0, 999, 1, 1, { int: true });
const BOOL = (k, label, def) => ({ k, label, type: 'bool', def });
const COL = (def) => ({ k: 'color', label: 'Color', type: 'color', def });
const FALL = F('falloff', 'Falloff', 0, 1, 0.01, 0);

export const MODIFIER_GROUPS = ['Geometry', 'Structure', 'Generators'];
export const MODIFIERS = {
  twist: { label: 'Twist', group: 'Geometry', fields: [F('amount', 'Angle (°)', -720, 720, 1, 90), AXIS(), F('center', 'Center', 0, 1, 0.01, 0.5)] },
  bend: { label: 'Bend', group: 'Geometry', fields: [F('amount', 'Angle (°)', -180, 180, 1, 60), AXIS(), { k: 'bendAxis', label: 'Bend toward', type: 'select', options: ['x', 'y', 'z'], def: 'x' }] },
  taper: { label: 'Taper', group: 'Geometry', fields: [F('amount', 'Amount', -1, 1, 0.01, 0.6), AXIS()] },
  inflate: { label: 'Inflate', group: 'Geometry', fields: [F('amount', 'Amount', -1, 1, 0.01, 0.2), FALL, AXIS()] },
  stretch: { label: 'Stretch', group: 'Geometry', fields: [F('amount', 'Amount', 0, 2, 0.01, 0.5), AXIS()] },
  squash: { label: 'Squash', group: 'Geometry', fields: [F('amount', 'Amount', 0, 0.9, 0.01, 0.4), AXIS()] },
  ripple: { label: 'Ripple', group: 'Geometry', fields: [F('amplitude', 'Amplitude', 0, 1, 0.005, 0.06), F('frequency', 'Frequency', 1, 40, 0.5, 8), F('phase', 'Phase (°)', 0, 360, 1, 0), FALL, AXIS()] },
  noiseDisp: { label: 'Noise displacement', group: 'Geometry', fields: [F('amplitude', 'Amplitude', 0, 1, 0.005, 0.08), F('frequency', 'Frequency', 0.2, 16, 0.1, 3), SEED] },
  waveDisp: { label: 'Wave displacement', group: 'Geometry', fields: [F('amplitude', 'Amplitude', 0, 1, 0.005, 0.08), F('frequency', 'Frequency', 0.2, 16, 0.1, 3), F('phase', 'Phase (°)', 0, 360, 1, 0), AXIS('x', 'Travel axis'), { k: 'direction', label: 'Displace along', type: 'select', options: ['x', 'y', 'z'], def: 'y' }] },
  organic: { label: 'Organic distortion', group: 'Geometry', fields: [F('amplitude', 'Amplitude', 0, 1, 0.005, 0.15), F('frequency', 'Frequency', 0.2, 8, 0.1, 1.5), SEED] },
  fragment: { label: 'Fragmentation', group: 'Geometry', fields: [F('amount', 'Distance', 0, 1, 0.01, 0.4), F('rotation', 'Rotation (°)', 0, 360, 1, 90), F('shrink', 'Shrink', 0, 1, 0.01, 0.2), SEED] },
  explode: { label: 'Explode', group: 'Geometry', fields: [F('amount', 'Distance', 0, 2, 0.01, 0.5), F('randomness', 'Randomness', 0, 1, 0.01, 0.3), SEED] },
  facet: { label: 'Faceting', group: 'Geometry', fields: [F('cell', 'Facet size', 0, 0.5, 0.005, 0.08)] },
  wire: { label: 'Wireframe', group: 'Structure', fields: [COL('#d4fd4f'), BOOL('showMesh', 'Keep surface', false)] },
  edges: { label: 'Edge lines', group: 'Structure', fields: [F('threshold', 'Edge angle (°)', 1, 90, 1, 30), COL('#ffffff'), BOOL('showMesh', 'Keep surface', true)] },
  contours: { label: 'Surface contours', group: 'Structure', fields: [F('count', 'Lines', 2, 80, 1, 16, { int: true }), AXIS(), COL('#ffffff'), BOOL('showMesh', 'Keep surface', true)] },
  points: { label: 'Point cloud', group: 'Structure', fields: [F('size', 'Point size (px)', 1, 20, 0.5, 3), F('density', 'Density', 0.01, 1, 0.01, 1), COL('#ffffff'), BOOL('showMesh', 'Keep surface', false)] },
  vparticles: { label: 'Vertex particles', group: 'Structure', fields: [F('size', 'Size', 0.002, 0.2, 0.002, 0.03), F('density', 'Density', 0.01, 1, 0.01, 0.5), BOOL('showMesh', 'Keep surface', false)] },
  sparticles: { label: 'Surface particles', group: 'Structure', fields: [F('count', 'Count', 10, 5000, 10, 600, { int: true }), F('size', 'Size', 0.002, 0.2, 0.002, 0.025), SEED, BOOL('showMesh', 'Keep surface', false)] },
  voxel: { label: 'Voxel representation', group: 'Structure', fields: [F('resolution', 'Resolution', 4, 48, 1, 16, { int: true }), F('gap', 'Gap', 0, 0.5, 0.01, 0.06), BOOL('showMesh', 'Keep surface', false)] },
  outline: { label: 'Mesh outline', group: 'Structure', fields: [F('thickness', 'Thickness', 0.002, 0.2, 0.002, 0.03), COL('#000000'), BOOL('showMesh', 'Keep surface', true)] },
  linearArray: { label: 'Linear array', group: 'Generators', fields: [F('count', 'Count', 2, 64, 1, 5, { int: true }), F('offX', 'Spacing X', -10, 10, 0.05, 1.2), F('offY', 'Spacing Y', -10, 10, 0.05, 0), F('offZ', 'Spacing Z', -10, 10, 0.05, 0), F('scaleStep', 'Scale / step', 0.5, 1.5, 0.01, 1), F('rotStep', 'Rotate / step (°)', -180, 180, 1, 0), AXIS('y', 'Rotate axis')] },
  radialArray: { label: 'Radial array', group: 'Generators', fields: [F('count', 'Count', 2, 96, 1, 8, { int: true }), F('radius', 'Radius', 0, 20, 0.05, 2), AXIS(), BOOL('orient', 'Face outward', true)] },
  gridArray: { label: 'Grid array', group: 'Generators', fields: [F('countX', 'Count X', 1, 16, 1, 3, { int: true }), F('countY', 'Count Y', 1, 16, 1, 3, { int: true }), F('countZ', 'Count Z', 1, 16, 1, 1, { int: true }), F('spacing', 'Spacing', 0, 10, 0.05, 1.4)] },
  mirror: { label: 'Mirror', group: 'Generators', fields: [AXIS('x'), F('offset', 'Offset', -10, 10, 0.05, 0)] },
  scatter: { label: 'Surface scatter', group: 'Generators', fields: [F('count', 'Count', 1, 2000, 1, 120, { int: true }), F('size', 'Size', 0.01, 1, 0.005, 0.08), { k: 'shape', label: 'Shape', type: 'select', options: ['sphere', 'box', 'cone'], def: 'sphere' }, F('randomScale', 'Size variation', 0, 1, 0.01, 0.5), BOOL('align', 'Align to surface', true), SEED, BOOL('showMesh', 'Keep surface', true)] },
  randomDist: { label: 'Random distribution', group: 'Generators', fields: [F('count', 'Count', 1, 500, 1, 24, { int: true }), F('spread', 'Spread', 0.1, 20, 0.1, 3), F('randomScale', 'Size variation', 0, 1, 0.01, 0.4), F('randomRotate', 'Rotation (°)', 0, 360, 1, 360), SEED, BOOL('showMesh', 'Keep original', true)] },
};
export const MODIFIER_ORDER = Object.keys(MODIFIERS);
export const isGenerator = (t) => MODIFIERS[t]?.group === 'Generators';
export const isStructure = (t) => MODIFIERS[t]?.group === 'Structure';

export function defaultModifier(type) {
  const def = MODIFIERS[type]; if (!def) throw new Error('Unknown modifier ' + type);
  const params = {}; for (const f of def.fields) params[f.k] = f.def;
  return { id: uid('m'), type, enabled: true, intensity: 1, params };
}
export const resetModifier = (m) => { const d = defaultModifier(m.type); m.params = d.params; m.intensity = 1; m.enabled = true; return m; };

/* Resource limits per profile. Heavy effects are clamped, and a warning is returned when it happens. */
export const LIMITS = {
  economy: { maxVerts: 60000, maxInstances: 150, maxPoints: 20000, maxVoxels: 1500, maxParticles: 800, maxTriFrag: 20000 },
  balanced: { maxVerts: 150000, maxInstances: 600, maxPoints: 60000, maxVoxels: 4000, maxParticles: 2500, maxTriFrag: 60000 },
  high: { maxVerts: 400000, maxInstances: 2500, maxPoints: 150000, maxVoxels: 9000, maxParticles: 5000, maxTriFrag: 150000 },
};

/* ---------- noise ---------- */
function h3(x, y, z, s) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647 & 1274126177) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const sm = (t) => t * t * (3 - 2 * t);
export function noise3(x, y, z, seed = 0) {
  const x0 = Math.floor(x); const y0 = Math.floor(y); const z0 = Math.floor(z); const fx = sm(x - x0); const fy = sm(y - y0); const fz = sm(z - z0);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(x0, y0, z0, seed), h3(x0 + 1, y0, z0, seed), fx), l(h3(x0, y0 + 1, z0, seed), h3(x0 + 1, y0 + 1, z0, seed), fx), fy),
    l(l(h3(x0, y0, z0 + 1, seed), h3(x0 + 1, y0, z0 + 1, seed), fx), l(h3(x0, y0 + 1, z0 + 1, seed), h3(x0 + 1, y0 + 1, z0 + 1, seed), fx), fy), fz);
}
const AX = { x: 0, y: 1, z: 2 };

/* ---------- main pipeline ---------- */
export function applyStack(base, stack, { limits = LIMITS.economy } = {}) {
  const warnings = []; const outputs = []; let hideBase = false;
  let g = base; let owned = false;
  const bb = new THREE.Box3().setFromBufferAttribute(base.attributes.position);
  const size = bb.getSize(new THREE.Vector3()); const center = bb.getCenter(new THREE.Vector3()); const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
  const active = (stack || []).filter((m) => m.enabled && m.intensity > 0 && MODIFIERS[m.type]);
  if (!active.length) return { geometry: base, outputs, hideBase, warnings, owned: false };
  if (base.attributes.position.count > limits.maxVerts && active.some((m) => !isGenerator(m.type))) {
    warnings.push('Modifiers skipped: this mesh has ' + base.attributes.position.count.toLocaleString() + ' vertices (limit ' + limits.maxVerts.toLocaleString() + ' for this quality profile).');
    return { geometry: base, outputs, hideBase, warnings, owned: false };
  }
  const writable = (needNonIndexed = false) => {
    if (!owned || (needNonIndexed && g.index)) { g = needNonIndexed && g.index ? g.toNonIndexed() : g.clone(); owned = true; }
    return g;
  };
  const snapshot = () => { owned = false; return g; }; // outputs may reference g; the next deformer must copy

  for (const m of active) {
    const p = { ...Object.fromEntries(MODIFIERS[m.type].fields.map((f) => [f.k, f.def])), ...m.params }; const k = clamp(m.intensity, 0, 1.5);
    const ax = AX[p.axis] ?? 1; const a1 = (ax + 1) % 3; const a2 = (ax + 2) % 3;
    const norm = (v, axis = ax) => (v - bb.min.getComponent(axis)) / Math.max(1e-6, size.getComponent(axis)); // 0..1 along an axis
    const weight = (v) => { const t = Math.abs(2 * norm(v) - 1); return 1 + ((1 - t) - 1) * (p.falloff || 0); };
    const t = m.type;
    if (['twist', 'bend', 'taper', 'inflate', 'stretch', 'squash', 'ripple', 'noiseDisp', 'waveDisp', 'organic'].includes(t)) {
      const geo = writable(); const pos = geo.attributes.position; const n = pos.count;
      if (t === 'inflate' || t === 'noiseDisp') { if (!geo.attributes.normal) geo.computeVertexNormals(); }
      const nor = geo.attributes.normal; const v = [0, 0, 0];
      for (let i = 0; i < n; i++) {
        v[0] = pos.getX(i) - center.x; v[1] = pos.getY(i) - center.y; v[2] = pos.getZ(i) - center.z;
        if (t === 'twist') { const c = v[ax] / size.getComponent(ax) + 0.5; const ang = p.amount * k * DEG * (c - p.center); const cs = Math.cos(ang); const sn = Math.sin(ang); const a = v[a1]; const b = v[a2]; v[a1] = a * cs - b * sn; v[a2] = a * sn + b * cs; }
        else if (t === 'bend') {
          const th = p.amount * k * DEG; const L = size.getComponent(ax); const ba = AX[p.bendAxis]; if (ba === ax || Math.abs(th) < 1e-5) { /* nothing to bend */ } else {
            const R = L / th; const a = v[ax]; const b = v[ba]; const ang = a / R; v[ax] = (R - b) * Math.sin(ang); v[ba] = R - (R - b) * Math.cos(ang);
          }
        }
        else if (t === 'taper') { const s = 1 - p.amount * k * norm(v[ax] + center.getComponent(ax)); v[a1] *= s; v[a2] *= s; }
        else if (t === 'inflate') { const w = weight(v[ax] + center.getComponent(ax)) * p.amount * k * maxDim * 0.25; v[0] += nor.getX(i) * w; v[1] += nor.getY(i) * w; v[2] += nor.getZ(i) * w; }
        else if (t === 'stretch') { v[ax] *= 1 + p.amount * k; }
        else if (t === 'squash') { const s = 1 - p.amount * k; v[ax] *= s; const q = 1 / Math.sqrt(Math.max(0.05, s)); v[a1] *= q; v[a2] *= q; }
        else if (t === 'ripple') { const d = Math.hypot(v[a1], v[a2]) / maxDim; const w = Math.exp(-d * (p.falloff || 0) * 6); v[ax] += Math.sin(d * p.frequency * Math.PI * 2 - p.phase * DEG) * p.amplitude * k * maxDim * w; }
        else if (t === 'noiseDisp') { const f = p.frequency / maxDim; const d = (noise3(v[0] * f + 50, v[1] * f + 50, v[2] * f + 50, p.seed) - 0.5) * 2 * p.amplitude * k * maxDim; v[0] += nor.getX(i) * d; v[1] += nor.getY(i) * d; v[2] += nor.getZ(i) * d; }
        else if (t === 'waveDisp') { const dir = AX[p.direction]; v[dir] += Math.sin((v[ax] / maxDim) * p.frequency * Math.PI * 2 + p.phase * DEG) * p.amplitude * k * maxDim; }
        else if (t === 'organic') { const f = p.frequency / maxDim; const d = p.amplitude * k * maxDim; for (let c = 0; c < 3; c++) v[c] += (noise3(v[0] * f + c * 31, v[1] * f + c * 17, v[2] * f + c * 5, p.seed) * 0.7 + noise3(v[0] * f * 2.3, v[1] * f * 2.3 + c, v[2] * f * 2.3, p.seed + 3) * 0.3 - 0.5) * 2 * d; }
        pos.setXYZ(i, v[0] + center.x, v[1] + center.y, v[2] + center.z);
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    } else if (t === 'fragment' || t === 'explode') {
      const tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (tris > limits.maxTriFrag) { warnings.push(MODIFIERS[t].label + ' skipped: ' + Math.round(tris).toLocaleString() + ' triangles exceed the limit for this profile.'); continue; }
      const geo = writable(true); const pos = geo.attributes.position; const r = rng(p.seed + 7);
      const c = new THREE.Vector3(); const nv = new THREE.Vector3(); const e1 = new THREE.Vector3(); const e2 = new THREE.Vector3(); const a = new THREE.Vector3(); const q = new THREE.Quaternion(); const axis = new THREE.Vector3();
      for (let i = 0; i < pos.count; i += 3) {
        a.fromBufferAttribute(pos, i); e1.fromBufferAttribute(pos, i + 1); e2.fromBufferAttribute(pos, i + 2); c.copy(a).add(e1).add(e2).divideScalar(3);
        const rv = r(); const rr = r(); const rx = r(); const ry = r();
        if (t === 'fragment') {
          nv.copy(e1).sub(a).cross(e2.clone().sub(a)).normalize(); axis.set(rx - 0.5, ry - 0.5, rr - 0.5).normalize(); q.setFromAxisAngle(axis, p.rotation * k * DEG * rv);
          const mv = nv.multiplyScalar(p.amount * k * maxDim * rv); const sc = 1 - p.shrink * k * rv;
          for (let j = 0; j < 3; j++) { a.fromBufferAttribute(pos, i + j).sub(c).multiplyScalar(sc).applyQuaternion(q).add(c).add(mv); pos.setXYZ(i + j, a.x, a.y, a.z); }
        } else {
          nv.copy(c).sub(center).normalize(); const d = p.amount * k * maxDim * (1 + (rv - 0.5) * 2 * p.randomness); nv.multiplyScalar(d);
          for (let j = 0; j < 3; j++) { a.fromBufferAttribute(pos, i + j).add(nv); pos.setXYZ(i + j, a.x, a.y, a.z); }
        }
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    } else if (t === 'facet') {
      const geo = writable(true); const pos = geo.attributes.position; const cell = p.cell * k * maxDim;
      if (cell > 1e-6) for (let i = 0; i < pos.count; i++) pos.setXYZ(i, Math.round(pos.getX(i) / cell) * cell, Math.round(pos.getY(i) / cell) * cell, Math.round(pos.getZ(i) / cell) * cell);
      pos.needsUpdate = true; geo.computeVertexNormals();
    } else if (t === 'wire' || t === 'edges' || t === 'contours') {
      const src = snapshot();
      const lg = t === 'wire' ? new THREE.WireframeGeometry(src) : t === 'edges' ? new THREE.EdgesGeometry(src, p.threshold) : contourGeometry(src, ax, p.count, bb);
      outputs.push({ kind: 'lines', geometry: lg, color: p.color, opacity: clamp(k, 0, 1) }); if (!p.showMesh) hideBase = true;
    } else if (t === 'points') {
      const src = snapshot(); const n = src.attributes.position.count; const keep = Math.min(limits.maxPoints, Math.max(1, Math.round(n * p.density)));
      if (keep < n * p.density) warnings.push('Point cloud limited to ' + keep.toLocaleString() + ' points.');
      const pg = new THREE.BufferGeometry(); const arr = new Float32Array(keep * 3); const step = n / keep;
      for (let i = 0; i < keep; i++) { const j = Math.min(n - 1, Math.floor(i * step)); arr[i * 3] = src.attributes.position.getX(j); arr[i * 3 + 1] = src.attributes.position.getY(j); arr[i * 3 + 2] = src.attributes.position.getZ(j); }
      pg.setAttribute('position', new THREE.BufferAttribute(arr, 3)); outputs.push({ kind: 'points', geometry: pg, color: p.color, size: p.size * k, opacity: clamp(k, 0, 1) }); if (!p.showMesh) hideBase = true;
    } else if (t === 'vparticles') {
      const src = snapshot(); const n = src.attributes.position.count; let keep = Math.max(1, Math.round(n * p.density));
      if (keep > limits.maxParticles) { keep = limits.maxParticles; warnings.push('Vertex particles limited to ' + keep.toLocaleString() + '.'); }
      const mats = []; const step = n / keep; const d = new THREE.Object3D();
      for (let i = 0; i < keep; i++) { const j = Math.min(n - 1, Math.floor(i * step)); d.position.fromBufferAttribute(src.attributes.position, j); d.scale.setScalar(p.size * k * maxDim * 4); d.updateMatrix(); mats.push(d.matrix.clone()); }
      outputs.push({ kind: 'instanced', geometry: new THREE.IcosahedronGeometry(0.5, 0), matrices: mats, ownGeometry: true }); if (!p.showMesh) hideBase = true;
    } else if (t === 'sparticles') {
      const src = snapshot(); let cnt = Math.round(p.count * k); if (cnt > limits.maxParticles) { cnt = limits.maxParticles; warnings.push('Surface particles limited to ' + cnt.toLocaleString() + '.'); }
      outputs.push({ kind: 'instanced', geometry: new THREE.IcosahedronGeometry(0.5, 0), matrices: scatterMatrices(src, cnt, p.seed, p.size * maxDim * 4, 0, false), ownGeometry: true }); if (!p.showMesh) hideBase = true;
    } else if (t === 'voxel') {
      const src = snapshot(); const r = Math.max(2, Math.round(p.resolution)); const cell = maxDim / r;
      const mats = voxelMatrices(src, bb, cell, Math.min(limits.maxVoxels, 9000), (w) => warnings.push(w), 1 - p.gap * k);
      outputs.push({ kind: 'instanced', geometry: new THREE.BoxGeometry(1, 1, 1), matrices: mats, ownGeometry: true }); if (!p.showMesh) hideBase = true;
    } else if (t === 'outline') {
      const src = snapshot(); if (!src.attributes.normal) src.computeVertexNormals(); const og = src.clone(); const pos = og.attributes.position; const nr = og.attributes.normal; const d = p.thickness * k * maxDim;
      for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nr.getX(i) * d, pos.getY(i) + nr.getY(i) * d, pos.getZ(i) + nr.getZ(i) * d);
      outputs.push({ kind: 'hull', geometry: og, color: p.color }); if (!p.showMesh) hideBase = true;
    } else if (t === 'mirror') {
      const src = snapshot(); const mg = src.clone(); const s = new THREE.Vector3(1, 1, 1); s.setComponent(ax, -1);
      const pos = mg.attributes.position; const o = p.offset * k;
      for (let i = 0; i < pos.count; i++) { const v = [pos.getX(i), pos.getY(i), pos.getZ(i)]; v[ax] = -v[ax] + 2 * o; pos.setXYZ(i, v[0], v[1], v[2]); }
      const nr = mg.attributes.normal; if (nr) for (let i = 0; i < nr.count; i++) { const v = [nr.getX(i), nr.getY(i), nr.getZ(i)]; v[ax] = -v[ax]; nr.setXYZ(i, v[0], v[1], v[2]); }
      if (mg.index) { const ix = mg.index.array; for (let i = 0; i < ix.length; i += 3) { const tmp = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = tmp; } mg.index.needsUpdate = true; }
      else { for (let i = 0; i < pos.count; i += 3) { const a = pos.getX(i); const b = pos.getY(i); const c = pos.getZ(i); pos.setXYZ(i, pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1)); pos.setXYZ(i + 1, a, b, c); } }
      pos.needsUpdate = true; mg.computeBoundingBox(); mg.computeBoundingSphere(); outputs.push({ kind: 'mesh', geometry: mg, ownGeometry: true });
    } else if (t === 'linearArray' || t === 'radialArray' || t === 'gridArray' || t === 'scatter' || t === 'randomDist') {
      const src = snapshot(); const mats = []; const d = new THREE.Object3D(); let instGeom = src; let own = false; let cap = limits.maxInstances;
      if (t === 'linearArray') {
        const n = Math.min(Math.round(p.count), cap + 1); for (let i = 1; i < n; i++) { d.position.set(p.offX * i * k, p.offY * i * k, p.offZ * i * k); d.rotation.set(0, 0, 0); d.rotateOnAxis(new THREE.Vector3().setComponent(ax, 1), p.rotStep * i * DEG * k); d.scale.setScalar(Math.pow(p.scaleStep, i)); d.updateMatrix(); mats.push(d.matrix.clone()); }
        if (Math.round(p.count) > n) warnings.push('Linear array limited to ' + n + ' copies.');
      } else if (t === 'radialArray') {
        const n = Math.min(Math.round(p.count), cap + 1); const full = Math.round(p.count); const r = p.radius * k; const rotAxis = new THREE.Vector3().setComponent(ax, 1);
        for (let i = 0; i < n; i++) { const a = (i / full) * Math.PI * 2; d.rotation.set(0, 0, 0); const pv = [0, 0, 0]; pv[a1] = Math.cos(a) * r; pv[a2] = Math.sin(a) * r; d.position.set(pv[0], pv[1], pv[2]); if (p.orient) d.rotateOnAxis(rotAxis, -a); d.scale.setScalar(1); d.updateMatrix(); mats.push(d.matrix.clone()); }
        hideBase = true; if (full > n) warnings.push('Radial array limited to ' + n + ' copies.');
      } else if (t === 'gridArray') {
        const nx = Math.round(p.countX); const ny = Math.round(p.countY); const nz = Math.round(p.countZ); let c = 0;
        outer: for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { if (!x && !y && !z) continue; if (c++ >= cap) { warnings.push('Grid array limited to ' + cap + ' copies.'); break outer; } d.position.set(x * p.spacing * k, y * p.spacing * k, z * p.spacing * k); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); mats.push(d.matrix.clone()); }
      } else if (t === 'scatter') {
        let n = Math.round(p.count * Math.min(1, k)); if (n > limits.maxParticles) { n = limits.maxParticles; warnings.push('Surface scatter limited to ' + n + ' instances.'); }
        instGeom = p.shape === 'box' ? new THREE.BoxGeometry(1, 1, 1) : p.shape === 'cone' ? new THREE.ConeGeometry(0.5, 1, 16) : new THREE.IcosahedronGeometry(0.5, 1); own = true;
        mats.push(...scatterMatrices(src, n, p.seed, p.size * maxDim * 2, p.randomScale, p.align));
        if (!p.showMesh) hideBase = true;
      } else if (t === 'randomDist') {
        const r = rng(p.seed + 3); const n = Math.min(Math.round(p.count), cap);
        for (let i = 0; i < n; i++) { d.position.set((r() - 0.5) * p.spread * k, (r() - 0.5) * p.spread * k, (r() - 0.5) * p.spread * k); d.rotation.set(r() * p.randomRotate * DEG, r() * p.randomRotate * DEG, r() * p.randomRotate * DEG); d.scale.setScalar(1 - p.randomScale * r() * 0.9); d.updateMatrix(); mats.push(d.matrix.clone()); }
        if (!p.showMesh) hideBase = true;
      }
      if (mats.length) outputs.push({ kind: 'instanced', geometry: instGeom, matrices: mats, ownGeometry: own, shareMaterial: true });
    }
  }
  return { geometry: g, outputs, hideBase, warnings, owned };
}

function contourGeometry(src, axis, count, bb) {
  const pos = src.attributes.position; const idx = src.index; const nT = (idx ? idx.count : pos.count) / 3; const lo = bb.min.getComponent(axis); const span = bb.max.getComponent(axis) - lo;
  const out = []; const a = new THREE.Vector3(); const b = new THREE.Vector3(); const c = new THREE.Vector3();
  for (let L = 1; L <= count; L++) {
    const level = lo + (span * L) / (count + 1);
    for (let t = 0; t < nT; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3; const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1; const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      const v = [a.fromBufferAttribute(pos, i0).clone(), b.fromBufferAttribute(pos, i1).clone(), c.fromBufferAttribute(pos, i2).clone()]; const pts = [];
      for (let e = 0; e < 3; e++) { const p = v[e]; const q = v[(e + 1) % 3]; const dp = p.getComponent(axis) - level; const dq = q.getComponent(axis) - level; if ((dp < 0) !== (dq < 0)) { const s = dp / (dp - dq); pts.push(p.clone().lerp(q, s)); } }
      if (pts.length === 2) out.push(pts[0].x, pts[0].y, pts[0].z, pts[1].x, pts[1].y, pts[1].z);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return g;
}

function scatterMatrices(src, count, seed, size, variation, align) {
  const mesh = new THREE.Mesh(src); const sampler = new MeshSurfaceSampler(mesh); const prev = Math.random; Math.random = rng(seed + 11);
  const mats = []; try { sampler.build(); const p = new THREE.Vector3(); const n = new THREE.Vector3(); const d = new THREE.Object3D(); const r = rng(seed + 29); const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < count; i++) { sampler.sample(p, n); d.position.copy(p); d.quaternion.identity(); if (align) d.quaternion.setFromUnitVectors(up, n); d.scale.setScalar(size * (1 - variation * r() * 0.9)); d.updateMatrix(); mats.push(d.matrix.clone()); }
  } finally { Math.random = prev; }
  return mats;
}

function voxelMatrices(src, bb, cell, cap, warn, fill) {
  const pos = src.attributes.position; const idx = src.index; const nT = (idx ? idx.count : pos.count) / 3; const set = new Map(); const a = new THREE.Vector3(); const b = new THREE.Vector3(); const c = new THREE.Vector3(); const q = new THREE.Vector3();
  for (let t = 0; t < nT; t++) {
    a.fromBufferAttribute(pos, idx ? idx.getX(t * 3) : t * 3); b.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + 1) : t * 3 + 1); c.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + 2) : t * 3 + 2);
    const longest = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)); const n = Math.min(24, Math.max(1, Math.ceil(longest / (cell * 0.5))));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const u = i / n; const v = j / n; q.set(a.x * (1 - u - v) + b.x * u + c.x * v, a.y * (1 - u - v) + b.y * u + c.y * v, a.z * (1 - u - v) + b.z * u + c.z * v);
      const key = Math.floor((q.x - bb.min.x) / cell) + ',' + Math.floor((q.y - bb.min.y) / cell) + ',' + Math.floor((q.z - bb.min.z) / cell); if (!set.has(key)) set.set(key, 1);
    }
  }
  if (set.size > cap) warn('Voxels limited to ' + cap.toLocaleString() + ' of ' + set.size.toLocaleString() + '. Lower the resolution.');
  const mats = []; const d = new THREE.Object3D(); let i = 0;
  for (const key of set.keys()) { if (i++ >= cap) break; const [x, y, z] = key.split(',').map(Number); d.position.set(bb.min.x + (x + 0.5) * cell, bb.min.y + (y + 0.5) * cell, bb.min.z + (z + 0.5) * cell); d.scale.setScalar(cell * fill); d.updateMatrix(); mats.push(d.matrix.clone()); }
  return mats;
}
