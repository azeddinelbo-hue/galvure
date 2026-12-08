/* PBR material library, per-kind capabilities and the spec -> three.js material builder. */
import * as THREE from 'three';
import { clamp, clone } from './util.js';

const P = (o) => ({
  color: '#d9dde3', metalness: 0, roughness: 0.5, opacity: 1, reflectivity: 0.5, transmission: 0, thickness: 0, ior: 1.5,
  clearcoat: 0, clearcoatRoughness: 0.1, emissive: '#000000', emissiveIntensity: 1, iridescence: 0, anisotropy: 0,
  sheen: 0, sheenRoughness: 0.5, sheenColor: '#ffffff', normalScale: 1, bumpScale: 1, displacementScale: 0, envIntensity: 1,
  doubleSided: false, flatShading: false, wireframe: false, toonSteps: 4, ...o,
});
const grad = (a, b, extra = {}) => ({ type: 'procedural', kind: 'gradient', fg: a, bg: b, angle: 90, ...extra });

/* group: used only for the library grid */
export const MATERIAL_PRESETS = {
  matte: { label: 'Matte', group: 'Plastic', kind: 'physical', params: P({ roughness: 0.92, reflectivity: 0.2 }) },
  glossyPlastic: { label: 'Glossy plastic', group: 'Plastic', kind: 'physical', params: P({ color: '#e8332a', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.08 }) },
  softPlastic: { label: 'Soft plastic', group: 'Plastic', kind: 'physical', params: P({ color: '#f1efe9', roughness: 0.55, sheen: 0.3, sheenRoughness: 0.6 }) },
  rubber: { label: 'Rubber', group: 'Plastic', kind: 'physical', params: P({ color: '#1b1c1f', roughness: 0.85, reflectivity: 0.25 }) },
  ceramic: { label: 'Ceramic', group: 'Plastic', kind: 'physical', params: P({ color: '#f4f1ea', roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.05 }) },
  clay: { label: 'Clay', group: 'Plastic', kind: 'physical', params: P({ color: '#b98a6a', roughness: 0.96, reflectivity: 0.1 }) },
  chrome: { label: 'Chrome', group: 'Metal', kind: 'physical', params: P({ color: '#f3f4f6', metalness: 1, roughness: 0.04 }) },
  gold: { label: 'Gold', group: 'Metal', kind: 'physical', params: P({ color: '#f2c14e', metalness: 1, roughness: 0.2 }) },
  silver: { label: 'Silver', group: 'Metal', kind: 'physical', params: P({ color: '#d7dade', metalness: 1, roughness: 0.14 }) },
  copper: { label: 'Copper', group: 'Metal', kind: 'physical', params: P({ color: '#c8744f', metalness: 1, roughness: 0.22 }) },
  brushedMetal: { label: 'Brushed metal', group: 'Metal', kind: 'physical', params: P({ color: '#c9ccd1', metalness: 1, roughness: 0.38, anisotropy: 0.8 }), maps: { roughnessMap: { type: 'procedural', kind: 'brushed', fg: '#ffffff', bg: '#555555', scale: 0.5, density: 0.8, contrast: 0.6, seed: 3, uv: { scaleU: 1, scaleV: 1 } } } },
  aluminum: { label: 'Aluminum', group: 'Metal', kind: 'physical', params: P({ color: '#b9bec5', metalness: 1, roughness: 0.32 }) },
  glass: { label: 'Glass', group: 'Glass', kind: 'physical', params: P({ color: '#ffffff', roughness: 0.02, transmission: 1, thickness: 0.6, ior: 1.5 }) },
  frostedGlass: { label: 'Frosted glass', group: 'Glass', kind: 'physical', params: P({ color: '#f4fbff', roughness: 0.45, transmission: 1, thickness: 0.8, ior: 1.45 }) },
  crystal: { label: 'Crystal', group: 'Glass', kind: 'physical', params: P({ color: '#eaf6ff', roughness: 0, transmission: 1, thickness: 1.2, ior: 2.1, iridescence: 0.5, flatShading: true }) },
  acrylic: { label: 'Acrylic', group: 'Glass', kind: 'physical', params: P({ color: '#d9f1ff', roughness: 0.08, transmission: 0.85, thickness: 0.5, ior: 1.49, clearcoat: 0.4 }) },
  pearlescent: { label: 'Pearlescent', group: 'Special', kind: 'physical', params: P({ color: '#f6f1ff', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, iridescence: 0.7, sheen: 0.6, sheenColor: '#e2d4ff' }) },
  iridescent: { label: 'Iridescent', group: 'Special', kind: 'physical', params: P({ color: '#1a1a22', metalness: 0.6, roughness: 0.2, iridescence: 1 }) },
  holographic: { label: 'Holographic', group: 'Special', kind: 'physical', params: P({ color: '#ffffff', metalness: 0.7, roughness: 0.18, iridescence: 1, clearcoat: 1 }), maps: { map: grad('#ff5fd2', '#4fe3ff', { angle: 35, stops3: '#fff35a' }) } },
  emissive: { label: 'Emissive', group: 'Special', kind: 'physical', params: P({ color: '#222222', emissive: '#ffffff', emissiveIntensity: 1.6, roughness: 0.6 }) },
  neon: { label: 'Neon', group: 'Special', kind: 'physical', params: P({ color: '#101010', emissive: '#d4fd4f', emissiveIntensity: 3, roughness: 0.4 }) },
  fabric: { label: 'Fabric', group: 'Surface', kind: 'physical', params: P({ color: '#5b6b8a', roughness: 0.95, sheen: 1, sheenRoughness: 0.4, sheenColor: '#c9d4ee', bumpScale: 0.6 }), maps: { bumpMap: { type: 'procedural', kind: 'crosshatch', fg: '#ffffff', bg: '#444444', scale: 0.12, density: 0.7, contrast: 0.6, uv: { scaleU: 6, scaleV: 6 } } } },
  stone: { label: 'Stone', group: 'Surface', kind: 'physical', params: P({ color: '#8d8a84', roughness: 0.85, bumpScale: 1 }), maps: { bumpMap: { type: 'procedural', kind: 'noise', fg: '#ffffff', bg: '#202020', scale: 0.25, contrast: 0.7, seed: 11, uv: { scaleU: 2, scaleV: 2 } } } },
  concrete: { label: 'Concrete', group: 'Surface', kind: 'physical', params: P({ color: '#9b9b98', roughness: 0.95, bumpScale: 0.8 }), maps: { bumpMap: { type: 'procedural', kind: 'grain', fg: '#ffffff', bg: '#303030', scale: 0.1, density: 0.8, contrast: 0.6, seed: 5, uv: { scaleU: 3, scaleV: 3 } } } },
  carbonFiber: { label: 'Carbon fiber', group: 'Surface', kind: 'physical', params: P({ color: '#ffffff', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, bumpScale: 0.5 }), maps: { map: { type: 'procedural', kind: 'weave', fg: '#2a2c31', bg: '#0b0c0e', scale: 0.12, uv: { scaleU: 5, scaleV: 5 } }, bumpMap: { type: 'procedural', kind: 'weave', fg: '#ffffff', bg: '#202020', scale: 0.12, uv: { scaleU: 5, scaleV: 5 } } } },
  wireframe: { label: 'Wireframe', group: 'Stylized', kind: 'wireframe', params: P({ color: '#d4fd4f', wireframe: true }) },
  flat: { label: 'Flat shading', group: 'Stylized', kind: 'physical', params: P({ color: '#e8e9ec', roughness: 0.7, flatShading: true }) },
  toon: { label: 'Toon shading', group: 'Stylized', kind: 'toon', params: P({ color: '#ff6a4f', toonSteps: 4 }) },
  gradient: { label: 'Gradient', group: 'Stylized', kind: 'physical', params: P({ color: '#ffffff', roughness: 0.4 }), maps: { map: grad('#ff3d2e', '#3a1cff', { angle: 90 }) } },
};
export const MATERIAL_ORDER = Object.keys(MATERIAL_PRESETS);

/* What each material kind can show. Controls not listed are not offered. */
const PHYS = ['color', 'metalness', 'roughness', 'opacity', 'reflectivity', 'transmission', 'thickness', 'ior', 'clearcoat', 'clearcoatRoughness', 'emissive', 'emissiveIntensity', 'iridescence', 'anisotropy', 'sheen', 'sheenRoughness', 'sheenColor', 'normalScale', 'bumpScale', 'displacementScale', 'envIntensity', 'doubleSided', 'flatShading', 'wireframe'];
export const KIND_CONTROLS = {
  physical: PHYS,
  toon: ['color', 'opacity', 'emissive', 'emissiveIntensity', 'toonSteps', 'normalScale', 'bumpScale', 'displacementScale', 'doubleSided', 'wireframe'],
  wireframe: ['color', 'opacity', 'doubleSided'],
};
export const KIND_SLOTS = {
  physical: ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'displacementMap', 'aoMap', 'emissiveMap', 'alphaMap', 'envMap'],
  toon: ['map', 'normalMap', 'bumpMap', 'displacementMap', 'aoMap', 'emissiveMap', 'alphaMap'],
  wireframe: ['map', 'alphaMap'],
};
export const SLOT_LABELS = { map: 'Base color', normalMap: 'Normal', bumpMap: 'Bump', roughnessMap: 'Roughness', metalnessMap: 'Metallic', displacementMap: 'Displacement', aoMap: 'Ambient occlusion', emissiveMap: 'Emissive', alphaMap: 'Alpha', envMap: 'Environment' };
export const COLOR_SLOTS = new Set(['map', 'emissiveMap']);

/* Controls that only make sense in a given state (progressive disclosure inside a kind). */
export function visibleControls(spec) {
  const base = KIND_CONTROLS[spec.kind] || PHYS; const p = spec.params || {};
  return base.filter((k) => {
    if (k === 'thickness' || k === 'ior') return p.transmission > 0;
    if (k === 'clearcoatRoughness') return p.clearcoat > 0;
    if (k === 'sheenRoughness' || k === 'sheenColor') return p.sheen > 0;
    if (k === 'emissiveIntensity') return !(p.emissive === '#000000' && !spec.maps?.emissiveMap);
    if (k === 'normalScale') return !!spec.maps?.normalMap;
    if (k === 'bumpScale') return !!spec.maps?.bumpMap;
    if (k === 'displacementScale') return !!spec.maps?.displacementMap;
    return true;
  });
}

export function specFromPreset(id) {
  const pr = MATERIAL_PRESETS[id]; if (!pr) throw new Error('Unknown material preset ' + id);
  return { name: pr.label, kind: pr.kind, preset: id, params: clone(pr.params), maps: clone(pr.maps || {}), mapping: 'uv' };
}

/* Capture the visible parameters of an imported material so the user can edit them while the maps stay. */
export function specFromThreeMaterial(m) {
  const col = (c) => '#' + (c ? c.getHexString() : '000000');
  const p = P({ color: col(m.color), metalness: m.metalness ?? 0, roughness: m.roughness ?? 0.5, opacity: m.opacity ?? 1, emissive: col(m.emissive), emissiveIntensity: m.emissiveIntensity ?? 1, doubleSided: m.side === THREE.DoubleSide, flatShading: !!m.flatShading, wireframe: !!m.wireframe });
  if (m.transmission) p.transmission = m.transmission;
  if (m.thickness) p.thickness = m.thickness;
  if (m.ior) p.ior = m.ior;
  if (m.clearcoat) p.clearcoat = m.clearcoat;
  if (m.iridescence) p.iridescence = m.iridescence;
  if (m.sheen) p.sheen = m.sheen;
  return { name: m.name || 'Imported material', kind: 'physical', preset: null, inherit: true, params: p, maps: {}, mapping: 'uv' };
}

const toonRamps = new Map();
function toonRamp(steps) {
  if (toonRamps.has(steps)) return toonRamps.get(steps);
  const d = new Uint8Array(steps * 4); for (let i = 0; i < steps; i++) { const v = Math.round(255 * (0.25 + 0.75 * (i / Math.max(1, steps - 1)))); d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, steps, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; toonRamps.set(steps, t); return t;
}

const MAP_PROPS = ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'displacementMap', 'aoMap', 'emissiveMap', 'alphaMap'];

/* ctx: { getTexture(texSpec, slot) -> Texture|null, original?: Material, env?: {texture, intensity, rotation} } */
export function buildMaterial(spec, ctx = {}) {
  const p = Object.assign(P({}), spec.params || {}); const kind = spec.kind || 'physical';
  let m;
  if (kind === 'toon') m = new THREE.MeshToonMaterial({ gradientMap: toonRamp(clamp(Math.round(p.toonSteps), 2, 8)) });
  else if (kind === 'wireframe') m = new THREE.MeshBasicMaterial({ wireframe: true });
  else m = new THREE.MeshPhysicalMaterial();
  m.name = spec.name || ''; m.userData.specKind = kind;
  updateMaterial(m, spec, ctx);
  return m;
}

/* In-place update. Returns true when the material kind changed and the caller must rebuild. */
export function updateMaterial(m, spec, ctx = {}) {
  const p = Object.assign(P({}), spec.params || {}); const kind = spec.kind || 'physical';
  if (m.userData.specKind !== kind) return true;
  const set = (k, v) => { if (k in m) m[k] = v; };
  m.color.set(p.color);
  m.opacity = clamp(p.opacity, 0, 1);
  const hasAlphaMap = !!spec.maps?.alphaMap;
  const transparent = m.opacity < 1 || hasAlphaMap;
  if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
  const side = p.doubleSided || p.transmission > 0 ? THREE.DoubleSide : THREE.FrontSide;
  if (m.side !== side) { m.side = side; m.needsUpdate = true; }
  if (m.wireframe !== !!p.wireframe || kind === 'wireframe') { m.wireframe = kind === 'wireframe' ? true : !!p.wireframe; m.needsUpdate = true; }
  if (kind !== 'wireframe') {
    if (m.emissive) { m.emissive.set(p.emissive); m.emissiveIntensity = p.emissiveIntensity; }
    if (kind === 'physical') {
      m.metalness = clamp(p.metalness, 0, 1); m.roughness = clamp(p.roughness, 0, 1);
      m.specularIntensity = clamp(p.reflectivity * 2, 0, 1); // 0.5 reflectivity = three.js default specular
      m.transmission = clamp(p.transmission, 0, 1); m.thickness = Math.max(0, p.thickness); m.ior = clamp(p.ior, 1, 2.333);
      m.clearcoat = clamp(p.clearcoat, 0, 1); m.clearcoatRoughness = clamp(p.clearcoatRoughness, 0, 1);
      m.iridescence = clamp(p.iridescence, 0, 1); m.iridescenceIOR = 1.3; m.iridescenceThicknessMinimum = 100; m.iridescenceThicknessMaximum = 600;
      m.anisotropy = clamp(p.anisotropy, 0, 1);
      m.sheen = clamp(p.sheen, 0, 1); m.sheenRoughness = clamp(p.sheenRoughness, 0, 1); m.sheenColor.set(p.sheenColor);
      m.flatShading = !!p.flatShading;
      m.envMapIntensity = Math.max(0, p.envIntensity) * (ctx.env?.intensity ?? 1);
    }
    if (m.normalScale) m.normalScale.set(p.normalScale, p.normalScale);
    m.bumpScale = p.bumpScale; m.displacementScale = p.displacementScale; m.displacementBias = -0.5 * p.displacementScale;
  }
  // maps
  const orig = spec.inherit ? ctx.original : null;
  let changed = false;
  for (const slot of MAP_PROPS) {
    if (!(slot in m)) continue;
    const ts = spec.maps?.[slot]; let tex = ts && ctx.getTexture ? ctx.getTexture(ts, slot) : null;
    if (!tex && orig && orig[slot]) tex = orig[slot];
    if ((m[slot] || null) !== (tex || null)) { m[slot] = tex || null; changed = true; }
  }
  if (kind === 'physical') {
    const envSpec = spec.maps?.envMap; const envTex = envSpec && ctx.getTexture ? ctx.getTexture(envSpec, 'envMap') : ctx.env?.texture || null;
    if (m.envMap !== envTex) { m.envMap = envTex; changed = true; }
    if (ctx.env?.rotation !== undefined && m.envMapRotation) m.envMapRotation.set(0, ctx.env.rotation, 0);
  }
  if (changed) m.needsUpdate = true;
  return false;
}

export function disposeMaterial(m) { try { m.dispose(); } catch (e) { /* ignore */ } }
