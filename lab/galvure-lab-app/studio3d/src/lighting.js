/* Light node defaults, lighting presets, scene presets. Presets create light nodes and set the environment. */
import { newNode } from './schema.js';
import { clone, DEG } from './util.js';
import { Euler, Vector3, Matrix4 } from 'three';

export const LIGHT_TYPES = [['ambient', 'Ambient'], ['hemisphere', 'Hemisphere'], ['directional', 'Directional'], ['point', 'Point'], ['spot', 'Spotlight']];

export const defaultLight = (type) => ({
  type, color: '#ffffff', groundColor: '#303040', intensity: type === 'ambient' ? 0.4 : type === 'hemisphere' ? 0.6 : type === 'directional' ? 2.5 : 40,
  distance: 0, decay: 2, angle: 40, penumbra: 0.4, castShadow: false, shadowSoft: 2, shadowBias: -0.0005, shadowRes: 1024, targetDistance: 6,
});

/* Rotation (degrees XYZ) that makes an object at `from` look along -Z toward `to` (lights and cameras). */
export function lookRotation(from, to) {
  const f = new Vector3(...from); const t = new Vector3(...to); if (f.distanceToSquared(t) < 1e-9) return [0, 0, 0];
  const up = Math.abs(t.clone().sub(f).normalize().y) > 0.999 ? new Vector3(0, 0, -1) : new Vector3(0, 1, 0);
  const m = new Matrix4().lookAt(f, t, up); const e = new Euler().setFromRotationMatrix(m, 'XYZ');
  return [e.x / DEG, e.y / DEG, e.z / DEG];
}
/* Forward direction (-Z rotated by the node's rotation). */
export function forward(rotation) { return new Vector3(0, 0, -1).applyEuler(new Euler(rotation[0] * DEG, rotation[1] * DEG, rotation[2] * DEG, 'XYZ')); }
export function lightTarget(node) { const f = forward(node.rotation); const d = node.light.targetDistance || 6; return [node.position[0] + f.x * d, node.position[1] + f.y * d, node.position[2] + f.z * d]; }

export function makeLight(type, over = {}, at = [3, 4, 3], aimAt = [0, 0.5, 0], name) {
  const light = { ...defaultLight(type), ...(over.light || {}) };
  const n = newNode('light', { name: name || (LIGHT_TYPES.find((t) => t[0] === type)?.[1] + ' light'), position: [...at], light });
  if (type === 'directional' || type === 'spot') { n.rotation = lookRotation(at, aimAt); light.targetDistance = new Vector3(...at).distanceTo(new Vector3(...aimAt)); }
  return Object.assign(n, over.node || {}, { light });
}

const L = (type, at, color, intensity, extra = {}, aim = [0, 0.5, 0], name) => makeLight(type, { light: { color, intensity, ...extra } }, at, aim, name);
const bgSolid = (color) => ({ mode: 'solid', color, color2: color, angle: 180 });

export const LIGHTING_PRESETS = {
  softStudio: { label: 'Soft studio', env: { type: 'softbox', intensity: 1, background: bgSolid('#c9ccd1') }, lights: () => [L('hemisphere', [0, 6, 0], '#ffffff', 0.7, { groundColor: '#8a8d93' }), L('directional', [4, 6, 4], '#ffffff', 1.6, { castShadow: true, shadowSoft: 6 })] },
  product: { label: 'Product photography', env: { type: 'softbox', intensity: 1.1, background: { mode: 'gradient', color: '#f2f3f5', color2: '#aeb2b9', angle: 180 }, ground: { on: true, mode: 'solid', color: '#e9ebee', roughness: 0.5, contact: true } }, lights: () => [L('directional', [5, 7, 4], '#ffffff', 2.8, { castShadow: true, shadowSoft: 5 }), L('directional', [-5, 3, 4], '#dfe8ff', 1.2, {}), L('point', [0, 3, -5], '#ffffff', 30, {}, [0, 0.5, 0], 'Back light')] },
  threePoint: { label: 'Three-point lighting', env: { type: 'studio', intensity: 0.35, background: bgSolid('#15181d') }, lights: () => [L('directional', [5, 5, 5], '#fff3e6', 3, { castShadow: true }, [0, 0.5, 0], 'Key'), L('directional', [-5, 2, 4], '#cfe0ff', 1.2, {}, [0, 0.5, 0], 'Fill'), L('directional', [-1, 4, -6], '#ffffff', 2.2, {}, [0, 0.5, 0], 'Back')] },
  dramatic: { label: 'Dramatic', env: { type: 'none', intensity: 0.1, background: bgSolid('#050506') }, lights: () => [L('spot', [4, 6, 2], '#ffe9cf', 260, { angle: 28, penumbra: 0.6, castShadow: true, shadowSoft: 3 }), L('ambient', [0, 0, 0], '#3a4150', 0.15)] },
  rim: { label: 'Rim lighting', env: { type: 'none', intensity: 0.08, background: bgSolid('#07080a') }, lights: () => [L('directional', [-4, 3, -5], '#9ec5ff', 4, {}, [0, 0.5, 0], 'Rim L'), L('directional', [4, 3, -5], '#ffb38a', 4, {}, [0, 0.5, 0], 'Rim R'), L('ambient', [0, 0, 0], '#202633', 0.2)] },
  highKey: { label: 'High-key', env: { type: 'softbox', intensity: 1.4, background: bgSolid('#f7f7f8') }, lights: () => [L('hemisphere', [0, 6, 0], '#ffffff', 1.4, { groundColor: '#e6e6ea' }), L('directional', [3, 6, 5], '#ffffff', 2, { castShadow: true, shadowSoft: 8 })] },
  lowKey: { label: 'Low-key', env: { type: 'none', intensity: 0.05, background: bgSolid('#030304') }, lights: () => [L('spot', [3, 5, 3], '#ffffff', 180, { angle: 22, penumbra: 0.7, castShadow: true }), L('ambient', [0, 0, 0], '#10131a', 0.1)] },
  neon: { label: 'Neon studio', env: { type: 'neon', intensity: 0.8, background: { mode: 'gradient', color: '#1b0a33', color2: '#050514', angle: 180 } }, lights: () => [L('point', [-4, 2, 3], '#ff2fd0', 90, {}, [0, 0.5, 0], 'Magenta'), L('point', [4, 2, 3], '#2ff3ff', 90, {}, [0, 0.5, 0], 'Cyan'), L('point', [0, 4, -4], '#d4fd4f', 50, {}, [0, 0.5, 0], 'Lime')] },
  daylight: { label: 'Outdoor daylight', env: { type: 'sky', intensity: 1, background: { mode: 'environment', color: '#9ec5ff', color2: '#ffffff', angle: 180 }, ground: { on: true, mode: 'solid', color: '#7a8a6a', roughness: 0.95, contact: true }, fog: { on: false, color: '#cfe1f5', near: 15, far: 60 } }, lights: () => [L('directional', [6, 9, 4], '#fff4e0', 3.4, { castShadow: true, shadowSoft: 3, shadowRes: 2048 }, [0, 0, 0], 'Sun'), L('hemisphere', [0, 8, 0], '#bcd8ff', 0.6, { groundColor: '#6b7a58' })] },
  mono: { label: 'Monochromatic', env: { type: 'mono', intensity: 0.7, background: bgSolid('#8c1a14') }, lights: () => [L('directional', [4, 5, 4], '#ff9b94', 2.4, { castShadow: true }), L('ambient', [0, 0, 0], '#a1352c', 0.5)] },
  custom: { label: 'Custom', env: null, lights: () => [] },
};

/* Replace all light nodes with a preset's lights and merge its environment. Returns created light ids. */
export function applyLightingPreset(doc, id) {
  const p = LIGHTING_PRESETS[id]; if (!p) throw new Error('Unknown lighting preset');
  const old = Object.values(doc.nodes).filter((n) => n.type === 'light' && n.parent === 'root').map((n) => n.id); if (old.length) doc.remove(old);
  if (p.env) {
    const e = doc.data.env; const set = clone(p.env); if (set.background) e.background = { ...e.background, ...set.background };
    if (set.ground) e.ground = { ...e.ground, ...set.ground }; else e.ground = { ...e.ground, on: false }; if (set.fog) e.fog = { ...e.fog, ...set.fog };
    for (const k of ['type', 'intensity']) if (set[k] !== undefined) e[k] = set[k];
    doc.touch(['env']);
  }
  const ids = []; for (const n of p.lights()) ids.push(doc.addNode(n).id);
  return ids;
}

/* Whole-scene starting points. */
export const SCENE_PRESETS = {
  productShot: { label: 'Product shot', lighting: 'product', objects: [['sphere', { name: 'Product', material: 'glossyPlastic', pos: [0, 0.6, 0] }]], ground: true },
  chromeHero: { label: 'Chrome hero', lighting: 'dramatic', objects: [['torusknot', { name: 'Hero', material: 'chrome', pos: [0, 0.9, 0] }]], bg: '#0b0d10' },
  glassTrio: { label: 'Glass trio', lighting: 'softStudio', objects: [['sphere', { name: 'Sphere', material: 'glass', pos: [-1.4, 0.6, 0] }], ['box', { name: 'Cube', material: 'frostedGlass', pos: [0, 0.5, 0] }], ['icosahedron', { name: 'Crystal', material: 'crystal', pos: [1.4, 0.7, 0] }]], ground: true },
  neonPlinth: { label: 'Neon plinth', lighting: 'neon', objects: [['cylinder', { name: 'Plinth', material: 'matte', pos: [0, 0.2, 0], params: { radiusTop: 1.2, radiusBottom: 1.2, height: 0.4 } }], ['torus', { name: 'Ring', material: 'neon', pos: [0, 1.2, 0] }]] },
  clayStudio: { label: 'Clay studio', lighting: 'highKey', objects: [['capsule', { name: 'Capsule', material: 'clay', pos: [-0.9, 0.7, 0] }], ['sphere', { name: 'Ball', material: 'clay', pos: [0.9, 0.6, 0] }]], ground: true },
};
export { DEG };
