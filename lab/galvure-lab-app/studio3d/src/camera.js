/* Camera views, framing and composition math. Pure functions over camera state objects. */
import { Vector3, Sphere, Euler } from 'three';
import { clamp, clone, uid, DEG } from './util.js';
import { lookRotation } from './lighting.js';

export const VIEWS = {
  front: [0, 0, 1], back: [0, 0, -1], left: [-1, 0, 0], right: [1, 0, 0], top: [0, 1, 0.0001], bottom: [0, -1, 0.0001], iso: [1, 0.9, 1],
};
export const VIEW_LABELS = { front: 'Front', back: 'Back', left: 'Left', right: 'Right', top: 'Top', bottom: 'Bottom', iso: 'Isometric' };

/* Move the camera to look at the target from a standard direction, keeping distance. */
export function viewState(cam, view) {
  const c = clone(cam); const dir = new Vector3(...VIEWS[view]).normalize();
  const dist = new Vector3(...c.position).distanceTo(new Vector3(...c.target)) || 8;
  const p = new Vector3(...c.target).addScaledVector(dir, dist); c.position = [p.x, p.y, p.z]; return c;
}
/* Fit the bounding sphere of `box` in the frame. aspect = width / height of the output. */
export function frameState(cam, box, aspect, margin = 1.25) {
  const c = clone(cam); if (!box || box.isEmpty()) return c;
  const sphere = box.getBoundingSphere(new Sphere()); return fit(c, sphere.center, sphere.radius, aspect, margin);
}
export function fit(c, center, radius, aspect, margin = 1.25) {
  const r = Math.max(radius, 0.05) * margin; const dir = new Vector3(...c.position).sub(new Vector3(...c.target)); if (dir.lengthSq() < 1e-9) dir.set(1, 0.8, 1); dir.normalize();
  if (c.type === 'orthographic') { c.orthoScale = Math.max(0.05, aspect >= 1 ? r : r / aspect); const d = Math.max(r * 3, 5); const p = center.clone().addScaledVector(dir, d); c.position = [p.x, p.y, p.z]; }
  else { const vf = c.fov * DEG; const hf = 2 * Math.atan(Math.tan(vf / 2) * aspect); const d = r / Math.sin(Math.min(vf, hf) / 2); const p = center.clone().addScaledVector(dir, d); c.position = [p.x, p.y, p.z]; c.far = Math.max(c.far, d * 4); }
  c.target = [center.x, center.y, center.z]; return c;
}

/* Rotation shown in the inspector: derived from position and target. */
export const cameraRotation = (c) => lookRotation(c.position, c.target);
export function setCameraRotation(c, rot) {
  const dist = new Vector3(...c.position).distanceTo(new Vector3(...c.target)) || 5;
  const f = new Vector3(0, 0, -1).applyEuler(new Euler(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG, 'XYZ'));
  const t = new Vector3(...c.position).addScaledVector(f, dist); c.target = [t.x, t.y, t.z]; return c;
}

/* Focal length (mm) on a 24 mm tall sensor. */
export const fovToFocal = (fov) => 12 / Math.tan((fov * DEG) / 2);
export const focalToFov = (mm) => (2 * Math.atan(12 / Math.max(1, mm))) / DEG;

export function saveView(doc, name) { const v = { id: uid('v'), name: name || 'View ' + (doc.data.views.length + 1), camera: clone(doc.data.camera) }; doc.data.views.push(v); doc.touch(['meta']); return v; }

/* ---------- composition ---------- */
export const RATIOS = { '1:1': [1, 1], '4:5': [4, 5], '3:4': [3, 4], '2:3': [2, 3], '4:3': [4, 3], '3:2': [3, 2], '16:9': [16, 9], '9:16': [9, 16], '21:9': [21, 9] };
export const SOCIAL = {
  'Instagram post': [1080, 1080], 'Instagram portrait': [1080, 1350], 'Instagram story / Reel': [1080, 1920], 'X / Twitter post': [1600, 900],
  'LinkedIn post': [1200, 627], 'Facebook cover': [1640, 624], 'YouTube thumbnail': [1280, 720], 'Pinterest pin': [1000, 1500], 'Open Graph card': [1200, 630],
  'Website hero': [1920, 1080], 'Square 2K': [2048, 2048],
};
export function setRatio(comp, key) {
  const r = RATIOS[key]; if (!r) return comp; comp.ratio = key;
  const long = Math.max(comp.width, comp.height); comp.width = Math.round(r[0] >= r[1] ? long : (long * r[0]) / r[1]); comp.height = Math.round(r[1] >= r[0] ? long : (long * r[1]) / r[0]);
  if (r[0] === r[1]) comp.width = comp.height = long; return comp;
}
export function setSize(comp, w, h) { comp.width = clamp(Math.round(w), 16, 8192); comp.height = clamp(Math.round(h), 16, 8192); comp.ratio = matchRatio(comp.width, comp.height); return comp; }
export const matchRatio = (w, h) => { for (const [k, [a, b]] of Object.entries(RATIOS)) if (Math.abs(w / h - a / b) < 0.004) return k; return 'custom'; };
export const aspectOf = (comp) => comp.width / comp.height;
/* Largest rectangle of the given aspect fitting a container. */
export function fitRect(cw, ch, aspect, pad = 0) { const w = Math.max(1, cw - pad * 2); const h = Math.max(1, ch - pad * 2); let rw = w; let rh = w / aspect; if (rh > h) { rh = h; rw = h * aspect; } return { x: (cw - rw) / 2, y: (ch - rh) / 2, w: rw, h: rh }; }
export const SAFE_INSET = 0.08;
export function guideLines(comp) { // lines in 0..1 frame coordinates
  const out = []; const g = comp.guides;
  if (g.thirds) out.push(['v', 1 / 3], ['v', 2 / 3], ['h', 1 / 3], ['h', 2 / 3]);
  if (g.center) out.push(['v', 0.5], ['h', 0.5]);
  return out;
}
