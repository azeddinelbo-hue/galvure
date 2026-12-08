/* Small shared helpers. No DOM and no WebGL here, so everything is testable in Node. */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
export const DEG = Math.PI / 180;
export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

let counter = 0;
export function uid(prefix = 'n') {
  counter = (counter + 1) % 1679616;
  return prefix + Date.now().toString(36).slice(-4) + counter.toString(36).padStart(2, '0') + Math.random().toString(36).slice(2, 5);
}

/* Deterministic PRNG so seeds always give the same result. */
export function rng(seed = 1) {
  let a = (seed | 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const EASINGS = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => 1 - (1 - t) * (1 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  cubicIn: (t) => t * t * t,
  cubicOut: (t) => 1 - Math.pow(1 - t, 3),
  cubicInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  sine: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
  backOut: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  elasticOut: (t) => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  hold: (t) => (t >= 1 ? 1 : 0),
};
export const EASING_LABELS = {
  linear: 'Linear', easeIn: 'Ease in', easeOut: 'Ease out', easeInOut: 'Ease in-out', cubicIn: 'Cubic in', cubicOut: 'Cubic out',
  cubicInOut: 'Cubic in-out', sine: 'Sine', backOut: 'Back out', elasticOut: 'Elastic out', hold: 'Hold',
};
export const ease = (name, t) => (EASINGS[name] || EASINGS.easeInOut)(clamp(t, 0, 1));

export function debounce(fn, ms) {
  let id = 0;
  const d = (...a) => { clearTimeout(id); id = setTimeout(() => fn(...a), ms); };
  d.flush = (...a) => { clearTimeout(id); fn(...a); };
  d.cancel = () => clearTimeout(id);
  return d;
}

export function emitter() {
  const map = new Map();
  return {
    on(type, fn) { (map.get(type) || map.set(type, new Set()).get(type)).add(fn); return () => map.get(type)?.delete(fn); },
    off(type, fn) { map.get(type)?.delete(fn); },
    emit(type, payload) { map.get(type)?.forEach((fn) => { try { fn(payload); } catch (e) { console.error('[studio3d]', e); } }); },
    clear() { map.clear(); },
  };
}

export const fmtBytes = (n) => (n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB');
export const fmtCount = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n));
export const round = (v, p = 3) => { const k = Math.pow(10, p); return Math.round(v * k) / k; };
export const hexToRgb = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); const n = m ? parseInt(m[1], 16) : 0; return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
export const rgbToHex = (r) => '#' + r.slice(0, 3).map((c) => Math.round(clamp(c, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
export const safeName = (s, fallback = 'scene') => String(s || fallback).replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || fallback;

/* Stable JSON key for caches. */
export const keyOf = (o) => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

/* Store-only ZIP writer (PNG sequences). */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function zipStore(files) {
  const enc = new TextEncoder(); const parts = []; const central = []; let offset = 0;
  const u16 = (v) => new Uint8Array([v & 255, (v >> 8) & 255]); const u32 = (v) => new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]);
  for (const f of files) {
    const name = enc.encode(f.name); const data = f.data; const crc = crc32(data);
    const head = [u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), name];
    const size = head.reduce((n, p) => n + p.length, 0);
    parts.push(...head, data);
    central.push([u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), name]);
    offset += size + data.length;
  }
  const cdStart = offset; let cdSize = 0;
  for (const c of central) for (const p of c) { parts.push(p); cdSize += p.length; }
  parts.push(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(cdStart), u16(0));
  return new Blob(parts, { type: 'application/zip' });
}
