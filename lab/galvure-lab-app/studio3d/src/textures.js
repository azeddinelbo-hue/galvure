/* Procedural texture generation (pure CPU pixels, tileable) and texture specs -> three.js textures, with caching. */
import * as THREE from 'three';
import { clamp, rng, keyOf, hexToRgb } from './util.js';

const f = (k, label, min, max, step, def) => ({ k, label, min, max, step, def });
/* Common controls: scale (pattern size), density, contrast, frequency, amplitude, distortion, seed. Each kind lists the ones it uses. */
const SCALE = f('scale', 'Pattern size', 0.02, 1, 0.01, 0.2);
const DENS = f('density', 'Density', 0, 1, 0.01, 0.5);
const CONT = f('contrast', 'Contrast', 0, 1, 0.01, 0.5);
const FREQ = f('frequency', 'Frequency', 1, 24, 1, 6);
const AMP = f('amplitude', 'Amplitude', 0, 1, 0.01, 0.4);
const DIST = f('distortion', 'Distortion', 0, 1, 0.01, 0.2);
const SEED = f('seed', 'Random seed', 0, 999, 1, 1);
const ANGLE = f('angle', 'Angle', 0, 180, 1, 0);

export const PROCEDURALS = {
  noise: { label: 'Noise', fields: [SCALE, CONT, DIST, SEED] },
  grain: { label: 'Grain', fields: [DENS, CONT, SEED] },
  checker: { label: 'Checkerboard', fields: [SCALE, CONT, ANGLE] },
  grid: { label: 'Grid', fields: [SCALE, DENS, CONT, ANGLE] },
  stripes: { label: 'Stripes', fields: [SCALE, DENS, CONT, ANGLE, DIST, SEED] },
  halftone: { label: 'Halftone', fields: [SCALE, DENS, CONT, ANGLE] },
  dots: { label: 'Dots', fields: [SCALE, DENS, CONT, DIST, SEED] },
  waves: { label: 'Waves', fields: [FREQ, AMP, CONT, ANGLE, DIST, SEED] },
  voronoi: { label: 'Voronoi', fields: [SCALE, CONT, DIST, SEED] },
  cells: { label: 'Cells', fields: [SCALE, DENS, CONT, SEED] },
  marble: { label: 'Marble', fields: [SCALE, FREQ, CONT, DIST, SEED] },
  wood: { label: 'Wood', fields: [SCALE, FREQ, CONT, DIST, SEED] },
  brushed: { label: 'Brushed lines', fields: [SCALE, DENS, CONT, ANGLE, SEED] },
  crosshatch: { label: 'Crosshatch', fields: [SCALE, DENS, CONT, ANGLE] },
  hex: { label: 'Hexagonal', fields: [SCALE, DENS, CONT] },
  weave: { label: 'Weave', fields: [SCALE, CONT] },
  gradient: { label: 'Gradient', fields: [ANGLE, f('radial', 'Radial (0 linear, 1 radial)', 0, 1, 1, 0), CONT] },
  graphic: { label: 'Custom graphic', fields: [], needsImage: true },
  logo: { label: 'Brand logo', fields: [f('scale', 'Logo size', 0.1, 1, 0.01, 0.6)], needsImage: true },
};
export const PROCEDURAL_ORDER = ['noise', 'grain', 'checker', 'grid', 'stripes', 'halftone', 'dots', 'waves', 'voronoi', 'cells', 'marble', 'wood', 'brushed', 'crosshatch', 'hex', 'weave', 'gradient', 'graphic', 'logo'];

export const defaultProcedural = (kind) => {
  const s = { type: 'procedural', kind, fg: '#ffffff', bg: '#101216', intensity: 1, uv: { scaleU: 1, scaleV: 1, offsetU: 0, offsetV: 0, rotation: 0, wrap: 'repeat' } };
  for (const fl of PROCEDURALS[kind].fields) s[fl.k] = fl.def; return s;
};
export const defaultImageTex = (asset) => ({ type: 'image', asset, intensity: 1, uv: { scaleU: 1, scaleV: 1, offsetU: 0, offsetV: 0, rotation: 0, wrap: 'repeat' } });

/* ---------- periodic value noise so every pattern tiles ---------- */
function hash2(x, y, seed) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const smooth = (t) => t * t * (3 - 2 * t);
function vnoise(u, v, period, seed) {
  const x = u * period; const y = v * period; const x0 = Math.floor(x); const y0 = Math.floor(y); const fx = smooth(x - x0); const fy = smooth(y - y0);
  const m = (a) => ((a % period) + period) % period;
  const a = hash2(m(x0), m(y0), seed); const b = hash2(m(x0 + 1), m(y0), seed); const c = hash2(m(x0), m(y0 + 1), seed); const d = hash2(m(x0 + 1), m(y0 + 1), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (u, v, period, seed, oct = 4) => { let s = 0; let a = 0.5; let p = period; for (let i = 0; i < oct; i++) { s += a * vnoise(u, v, p, seed + i * 17); a *= 0.5; p *= 2; } return s / 0.9375; };
const rot = (u, v, deg) => { const a = (deg * Math.PI) / 180; const c = Math.cos(a); const s = Math.sin(a); return [c * (u - 0.5) - s * (v - 0.5) + 0.5, s * (u - 0.5) + c * (v - 0.5) + 0.5]; };
const fract = (x) => x - Math.floor(x);
/* integer cell count from pattern size: smaller size -> more cells. Rounded so tiles wrap. */
const cellsOf = (scale) => Math.max(1, Math.round(1 / clamp(scale, 0.02, 1)));
const contrastCurve = (t, c) => clamp((t - 0.5) * (0.4 + c * 3) + 0.5, 0, 1);

/* value field in [0,1] for u,v in [0,1) */
const FIELDS = {
  noise: (u, v, p) => contrastCurve(fbm(u + (vnoise(u, v, 4, p.seed + 91) - 0.5) * p.distortion * 0.3, v, cellsOf(p.scale), p.seed), p.contrast),
  grain: (u, v, p) => { const h = hash2(Math.floor(u * 512), Math.floor(v * 512), p.seed); return contrastCurve(h < p.density ? h / Math.max(0.01, p.density) : 0.5, p.contrast); },
  checker: (u, v, p) => { const [a, b] = rot(u, v, p.angle); const n = cellsOf(p.scale); return contrastCurve(((Math.floor(fract(a) * n) + Math.floor(fract(b) * n)) & 1) ? 1 : 0, p.contrast + 0.5); },
  grid: (u, v, p) => { const [a, b] = rot(u, v, p.angle); const n = cellsOf(p.scale); const w = 0.02 + p.density * 0.2; const x = fract(a * n); const y = fract(b * n); return x < w || y < w ? 1 : 0; },
  stripes: (u, v, p) => { const [a] = rot(u, v, p.angle); const n = cellsOf(p.scale); const w = fract(a * n + (vnoise(u, v, 6, p.seed) - 0.5) * p.distortion * 2); return smoothStep(p.density - 0.02, p.density + 0.02, 1 - w); },
  halftone: (u, v, p) => { const [a, b] = rot(u, v, p.angle || 45); const n = cellsOf(p.scale) * 2; const x = fract(a * n) - 0.5; const y = fract(b * n) - 0.5; const r = Math.hypot(x, y); return r < p.density * 0.7 ? 1 : 0; },
  dots: (u, v, p) => { const n = cellsOf(p.scale) * 2; const cx = Math.floor(u * n); const cy = Math.floor(v * n); const jx = (hash2(cx, cy, p.seed) - 0.5) * p.distortion; const jy = (hash2(cx, cy, p.seed + 7) - 0.5) * p.distortion; const x = fract(u * n) - 0.5 - jx; const y = fract(v * n) - 0.5 - jy; return Math.hypot(x, y) < 0.15 + p.density * 0.3 ? 1 : 0; },
  waves: (u, v, p) => { const [a, b] = rot(u, v, p.angle); const k = Math.round(p.frequency); const w = Math.sin((b * k + Math.sin(a * Math.PI * 2 * 2) * p.amplitude + vnoise(u, v, 4, p.seed) * p.distortion) * Math.PI * 2); return contrastCurve(w * 0.5 + 0.5, p.contrast); },
  voronoi: (u, v, p) => voro(u, v, cellsOf(p.scale), p, false),
  cells: (u, v, p) => voro(u, v, cellsOf(p.scale), p, true),
  marble: (u, v, p) => { const k = Math.round(p.frequency); const t = Math.sin((u * k + fbm(u, v, cellsOf(p.scale), p.seed) * (2 + p.distortion * 8)) * Math.PI * 2) * 0.5 + 0.5; return contrastCurve(t, p.contrast); },
  wood: (u, v, p) => { const k = Math.round(p.frequency) * 2; const warp = fbm(u, v, 3, p.seed) * (0.5 + p.distortion * 3); const r = Math.hypot(u - 0.5, v - 0.5) * k + warp; return contrastCurve(fract(r), p.contrast); },
  brushed: (u, v, p) => { const [a, b] = rot(u, v, p.angle); const n = Math.round(160 * p.density + 40); const h = hash2(Math.floor(b * n), 0, p.seed); return contrastCurve(0.5 + (h - 0.5) * 0.9 + (vnoise(a, b, 24, p.seed) - 0.5) * 0.3, p.contrast); },
  crosshatch: (u, v, p) => { const n = cellsOf(p.scale) * 3; const [a] = rot(u, v, p.angle || 45); const [, b] = rot(u, v, (p.angle || 45) + 90); const w = 0.12 + p.density * 0.3; return fract(a * n) < w || fract(b * n) < w ? 1 : 0; },
  hex: (u, v, p) => { const n = cellsOf(p.scale) * 2; const q = hexMetric(u * n, v * n * 1.7320508); const w = 0.03 + p.density * 0.15; return q > 0.5 - w ? 1 : 0; },
  weave: (u, v, p) => { const n = cellsOf(p.scale) * 2; const x = fract(u * n); const y = fract(v * n); const ix = Math.floor(u * n); const iy = Math.floor(v * n); const over = (ix + iy) & 1; const t = over ? 0.5 + 0.5 * Math.sin(Math.PI * y) : 0.5 + 0.5 * Math.sin(Math.PI * x); return contrastCurve(t * (over ? 1 : 0.7), p.contrast); },
  gradient: (u, v, p) => { const [, b] = rot(u, v, p.angle); const t = p.radial >= 0.5 ? clamp(Math.hypot(u - 0.5, v - 0.5) * 2, 0, 1) : clamp(b, 0, 1); return clamp((t - 0.5) * (0.5 + p.contrast) + 0.5, 0, 1); },
};
function smoothStep(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function voro(u, v, n, p, cellMode) {
  const x = u * n; const y = v * n; const ix = Math.floor(x); const iy = Math.floor(y); let d1 = 9; let d2 = 9; let id = 0;
  const m = (a) => ((a % n) + n) % n;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ix + i; const cy = iy + j; const px = cx + hash2(m(cx), m(cy), p.seed) * (0.4 + p.distortion * 0.6) + 0.3; const py = cy + hash2(m(cx), m(cy), p.seed + 5) * (0.4 + p.distortion * 0.6) + 0.3;
    const d = Math.hypot(px - x, py - y); if (d < d1) { d2 = d1; d1 = d; id = hash2(m(cx), m(cy), p.seed + 9); } else if (d < d2) d2 = d;
  }
  if (cellMode) return contrastCurve(p.density > 0.5 ? id : (d2 - d1 > 0.05 ? id : 0), p.contrast);
  return contrastCurve(clamp(d1 * 1.2, 0, 1), p.contrast);
}
/* distance metric to the nearest hexagon centre (hex inradius 0.5); lattice repeats every 1 x 1.732 */
function hexMetric(x, y) {
  const m = (px, py) => { const ax = Math.abs(px); const ay = Math.abs(py); return Math.max(ax, ax * 0.5 + ay * 0.866025); };
  const ax = x - Math.round(x); const ay = y - 1.7320508 * Math.round(y / 1.7320508);
  const bx = x - 0.5 - Math.round(x - 0.5); const by = y - 0.8660254 - 1.7320508 * Math.round((y - 0.8660254) / 1.7320508);
  return Math.min(m(ax, ay), m(bx, by));
}

/* Pixels for a procedural spec. Returns Uint8ClampedArray RGBA of size*size, row 0 at the top. */
export function renderProceduralPixels(spec, size = 256, gradientStops = null) {
  const kind = spec.kind; const fn = FIELDS[kind]; if (!fn) throw new Error('Procedural kind ' + kind + ' has no pixel generator.');
  const p = Object.assign(defaultProcedural(kind), spec); const fg = hexToRgb(p.fg); const bg = hexToRgb(p.bg); const k = clamp(p.intensity ?? 1, 0, 1);
  const out = new Uint8ClampedArray(size * size * 4); const mid = gradientStops ? hexToRgb(gradientStops) : null;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size; const v = 1 - (y + 0.5) / size; let t = fn(u, v, p);
    let r; let g; let b;
    if (kind === 'gradient' && mid) { const a = t < 0.5 ? bg : mid; const c = t < 0.5 ? mid : fg; const q = t < 0.5 ? t * 2 : (t - 0.5) * 2; r = a[0] + (c[0] - a[0]) * q; g = a[1] + (c[1] - a[1]) * q; b = a[2] + (c[2] - a[2]) * q; }
    else { r = bg[0] + (fg[0] - bg[0]) * t; g = bg[1] + (fg[1] - bg[1]) * t; b = bg[2] + (fg[2] - bg[2]) * t; }
    // intensity: blend toward the background colour
    r = bg[0] + (r - bg[0]) * k; g = bg[1] + (g - bg[1]) * k; b = bg[2] + (b - bg[2]) * k;
    const i = (y * size + x) * 4; out[i] = r * 255; out[i + 1] = g * 255; out[i + 2] = b * 255; out[i + 3] = 255;
  }
  return out;
}

/* ---------- texture cache ---------- */
export class TextureCache {
  constructor() { this.map = new Map(); this.images = new Map(); this.stats = { generated: 0, hits: 0 }; }
  /* sources: { imageFor(assetId) -> HTMLImageElement|ImageBitmap|canvas|null, logo() -> image|null } provided by the host */
  setSources(src) { this.sources = src; }
  maxSize = 512;
  get(spec, slot, { colorSpace = true } = {}) {
    const base = { ...spec }; const uv = base.uv || {}; delete base.uv;
    const gen = keyOf({ base, size: this.maxSize, slot: COLOR_SLOTS_SET.has(slot) ? 'c' : 'd' });
    let tex = this.map.get(gen);
    if (tex) this.stats.hits++;
    else {
      tex = this._make(spec, slot); if (!tex) return null;
      tex.userData.cacheKey = gen; this.map.set(gen, tex); this.stats.generated++;
    }
    // transform is cheap and applied on a per-use basis through a shallow clone sharing the image
    return this._withTransform(tex, uv);
  }
  _withTransform(tex, uv) {
    const key = tex.userData.cacheKey + '|' + keyOf(uv); let t = this.map.get(key); if (t) return t;
    t = tex.clone(); t.userData.derived = true; t.userData.cacheKey = key;
    const wrap = uv.wrap === 'mirror' ? THREE.MirroredRepeatWrapping : uv.wrap === 'clamp' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.wrapS = t.wrapT = wrap; t.repeat.set(uv.scaleU ?? 1, uv.scaleV ?? 1); t.offset.set(uv.offsetU ?? 0, uv.offsetV ?? 0);
    t.center.set(0.5, 0.5); t.rotation = ((uv.rotation ?? 0) * Math.PI) / 180; t.needsUpdate = true;
    this.map.set(key, t); return t;
  }
  _make(spec, slot) {
    const isColor = COLOR_SLOTS_SET.has(slot);
    let t;
    if (spec.type === 'procedural' && (spec.kind === 'graphic' || spec.kind === 'logo')) {
      const img = spec.kind === 'logo' ? (spec.asset ? this.sources?.imageFor?.(spec.asset) : this.sources?.logo?.()) : this.sources?.imageFor?.(spec.asset);
      if (!img) return placeholder(isColor);
      t = canvasTexture(img, this.maxSize, spec, spec.kind === 'logo');
    } else if (spec.type === 'image') {
      const img = this.sources?.imageFor?.(spec.asset); if (!img) return placeholder(isColor);
      t = canvasTexture(img, this.maxSize * 2, spec, false);
    } else {
      const size = this.maxSize; const stops = spec.kind === 'gradient' ? spec.stops3 : null;
      const px = renderProceduralPixels(spec, size, stops);
      t = new THREE.DataTexture(px, size, size, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    }
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  setMaxSize(n) { if (n !== this.maxSize) { this.maxSize = n; this.disposeAll(); return true; } return false; }
  /* Remove textures not requested since the last sweep. */
  sweep(usedKeys) { for (const [k, t] of this.map) if (!usedKeys.has(k)) { t.dispose(); this.map.delete(k); } }
  disposeAll() { for (const t of this.map.values()) t.dispose(); this.map.clear(); }
}
const COLOR_SLOTS_SET = new Set(['map', 'emissiveMap']);
function placeholder(isColor) {
  const d = new Uint8Array([255, 0, 255, 255, 40, 40, 40, 255, 40, 40, 40, 255, 255, 0, 255, 255]);
  const t = new THREE.DataTexture(d, 2, 2, THREE.RGBAFormat); t.magFilter = THREE.NearestFilter; t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.userData.missing = true; t.needsUpdate = true; return t;
}
function canvasTexture(img, max, spec, fitLogo) {
  const w = img.naturalWidth || img.width; const h = img.naturalHeight || img.height; const k = Math.min(1, max / Math.max(w, h));
  let cw = Math.max(1, Math.round(w * k)); let ch = Math.max(1, Math.round(h * k));
  const c = document.createElement('canvas');
  if (fitLogo) { // logo is centred on a square tile in the background colour
    c.width = c.height = max; const x = c.getContext('2d'); x.fillStyle = spec.bg || '#101216'; x.fillRect(0, 0, max, max);
    const s = clamp(spec.scale ?? 0.6, 0.1, 1) * max / Math.max(w, h); x.drawImage(img, (max - w * s) / 2, (max - h * s) / 2, w * s, h * s);
  } else { c.width = cw; c.height = ch; c.getContext('2d').drawImage(img, 0, 0, cw, ch); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
