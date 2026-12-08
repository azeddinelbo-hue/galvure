/* Parametric geometry library. Each primitive lists only the parameters that are meaningful for it. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp } from './util.js';

const f = (k, label, min, max, step, def, extra = {}) => ({ k, label, min, max, step, def, ...extra });
const seg = (k, label, min, max, def) => f(k, label, min, max, 1, def, { int: true });

export const PRIMITIVES = {
  box: { label: 'Cube', fields: [f('width', 'Width', 0.01, 20, 0.05, 1), f('height', 'Height', 0.01, 20, 0.05, 1), f('depth', 'Depth', 0.01, 20, 0.05, 1), seg('segments', 'Subdivisions', 1, 32, 1), f('bevel', 'Bevel size', 0, 0.5, 0.01, 0), seg('bevelSegments', 'Bevel segments', 1, 12, 4)] },
  sphere: { label: 'Sphere', fields: [f('radius', 'Radius', 0.01, 10, 0.05, 0.6), seg('segments', 'Segments', 4, 128, 48)] },
  cylinder: { label: 'Cylinder', fields: [f('radiusTop', 'Top radius', 0, 10, 0.05, 0.5), f('radiusBottom', 'Bottom radius', 0, 10, 0.05, 0.5), f('height', 'Height', 0.01, 20, 0.05, 1.2), seg('segments', 'Segments', 3, 128, 48), seg('heightSegments', 'Subdivisions', 1, 32, 1)] },
  cone: { label: 'Cone', fields: [f('radius', 'Radius', 0.01, 10, 0.05, 0.6), f('height', 'Height', 0.01, 20, 0.05, 1.2), seg('segments', 'Segments', 3, 128, 48), seg('heightSegments', 'Subdivisions', 1, 32, 1)] },
  torus: { label: 'Torus', fields: [f('radius', 'Radius', 0.05, 10, 0.05, 0.6), f('tube', 'Tube radius', 0.01, 5, 0.01, 0.22), seg('segments', 'Segments', 3, 160, 64), seg('sides', 'Smoothness', 3, 64, 24)] },
  torusknot: { label: 'Torus knot', fields: [f('radius', 'Radius', 0.05, 10, 0.05, 0.55), f('tube', 'Tube radius', 0.01, 3, 0.01, 0.16), seg('segments', 'Segments', 8, 400, 160), seg('sides', 'Smoothness', 3, 48, 16), seg('p', 'Winds P', 1, 12, 2), seg('q', 'Winds Q', 1, 12, 3)] },
  plane: { label: 'Plane', fields: [f('width', 'Width', 0.01, 40, 0.05, 2), f('height', 'Height', 0.01, 40, 0.05, 2), seg('segments', 'Subdivisions', 1, 128, 1)] },
  capsule: { label: 'Capsule', fields: [f('radius', 'Radius', 0.01, 5, 0.01, 0.35), f('length', 'Length', 0, 10, 0.05, 0.8), seg('capSegments', 'Cap segments', 1, 32, 10), seg('segments', 'Smoothness', 3, 96, 32)] },
  ring: { label: 'Ring', fields: [f('innerRadius', 'Inner radius', 0, 9.9, 0.05, 0.35), f('outerRadius', 'Outer radius', 0.02, 10, 0.05, 0.7), seg('segments', 'Segments', 3, 160, 64)] },
  circle: { label: 'Circle', fields: [f('radius', 'Radius', 0.01, 10, 0.05, 0.7), seg('segments', 'Segments', 3, 160, 64)] },
  icosahedron: { label: 'Icosahedron', fields: [f('radius', 'Radius', 0.01, 10, 0.05, 0.7), seg('detail', 'Subdivisions', 0, 5, 0)] },
  dodecahedron: { label: 'Dodecahedron', fields: [f('radius', 'Radius', 0.01, 10, 0.05, 0.7), seg('detail', 'Subdivisions', 0, 4, 0)] },
  octahedron: { label: 'Octahedron', fields: [f('radius', 'Radius', 0.01, 10, 0.05, 0.7), seg('detail', 'Subdivisions', 0, 5, 0)] },
  tetrahedron: { label: 'Tetrahedron', fields: [f('radius', 'Radius', 0.01, 10, 0.05, 0.7), seg('detail', 'Subdivisions', 0, 5, 0)] },
  svg: { label: 'Extruded SVG', needsIO: true, fields: [f('size', 'Size', 0.1, 20, 0.05, 2), f('depth', 'Extrusion depth', 0, 5, 0.01, 0.25), f('bevelSize', 'Bevel size', 0, 0.3, 0.005, 0.02), seg('bevelSegments', 'Bevel segments', 1, 10, 3), seg('curveSegments', 'Smoothness', 2, 32, 10)] },
  text: { label: 'Extruded text', needsIO: true, fields: [f('size', 'Size', 0.1, 10, 0.05, 1), f('depth', 'Extrusion depth', 0, 5, 0.01, 0.25), f('bevelSize', 'Bevel size', 0, 0.3, 0.005, 0.02), seg('bevelSegments', 'Bevel segments', 1, 10, 3), seg('curveSegments', 'Smoothness', 2, 32, 10)] },
};
export const PRIMITIVE_ORDER = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'torusknot', 'plane', 'capsule', 'ring', 'circle', 'icosahedron', 'dodecahedron', 'octahedron', 'tetrahedron', 'svg', 'text'];

export function defaultParams(type) { const p = {}; for (const fl of PRIMITIVES[type].fields) p[fl.k] = fl.def; return p; }
export function clampParams(type, params) {
  const out = {}; for (const fl of PRIMITIVES[type].fields) { let v = Number(params?.[fl.k]); if (!Number.isFinite(v)) v = fl.def; v = clamp(v, fl.min, fl.max); out[fl.k] = fl.int ? Math.round(v) : v; } return out;
}

/* IO-dependent builders (SVG and text) are provided by the lazy io bundle. */
const io = { svg: null, text: null };
export const registerGeometryIO = (o) => Object.assign(io, o);
export class NeedsIOError extends Error { constructor(kind) { super('The ' + kind + ' extruder is not loaded yet.'); this.needsIO = kind; } }

/* detail < 1 reduces segment counts for the economy preview. Exports build with detail 1. */
export function buildGeometry(spec, { detail = 1, assets = {} } = {}) {
  const type = spec.type; const def = PRIMITIVES[type]; if (!def) throw new Error('Unknown geometry type ' + type);
  const p = clampParams(type, spec.params);
  const d = (n, min = 3) => Math.max(min, Math.round(n * detail));
  let g;
  switch (type) {
    case 'box': {
      const s = Math.max(1, p.segments);
      g = p.bevel > 0 ? new RoundedBoxGeometry(p.width, p.height, p.depth, Math.max(1, d(p.bevelSegments, 1)), Math.min(p.bevel, Math.min(p.width, p.height, p.depth) / 2 - 1e-4)) : new THREE.BoxGeometry(p.width, p.height, p.depth, s, s, s);
      break;
    }
    case 'sphere': g = new THREE.SphereGeometry(p.radius, d(p.segments, 6), d(p.segments / 2 + 1, 4)); break;
    case 'cylinder': g = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, d(p.segments), p.heightSegments); break;
    case 'cone': g = new THREE.ConeGeometry(p.radius, p.height, d(p.segments), p.heightSegments); break;
    case 'torus': g = new THREE.TorusGeometry(p.radius, p.tube, d(p.sides), d(p.segments)); break;
    case 'torusknot': g = new THREE.TorusKnotGeometry(p.radius, p.tube, d(p.segments, 8), d(p.sides), p.p, p.q); break;
    case 'plane': g = new THREE.PlaneGeometry(p.width, p.height, p.segments, p.segments); break;
    case 'capsule': g = new THREE.CapsuleGeometry(p.radius, p.length, d(p.capSegments, 2), d(p.segments)); break;
    case 'ring': g = new THREE.RingGeometry(Math.min(p.innerRadius, p.outerRadius - 0.01), p.outerRadius, d(p.segments)); break;
    case 'circle': g = new THREE.CircleGeometry(p.radius, d(p.segments)); break;
    case 'icosahedron': g = new THREE.IcosahedronGeometry(p.radius, p.detail); break;
    case 'dodecahedron': g = new THREE.DodecahedronGeometry(p.radius, p.detail); break;
    case 'octahedron': g = new THREE.OctahedronGeometry(p.radius, p.detail); break;
    case 'tetrahedron': g = new THREE.TetrahedronGeometry(p.radius, p.detail); break;
    case 'svg': { if (!io.svg) throw new NeedsIOError('SVG'); g = io.svg(assets[spec.asset]?.text ?? spec.svgText ?? '', { ...p, curveSegments: d(p.curveSegments, 2), bevelSegments: d(p.bevelSegments, 1) }); break; }
    case 'text': { if (!io.text) throw new NeedsIOError('text'); g = io.text(spec.text || 'GALVURE', spec.font || 'Archivo-700', { ...p, curveSegments: d(p.curveSegments, 2), bevelSegments: d(p.bevelSegments, 1) }); break; }
  }
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

/* Alternative UV projections for textures. 'uv' keeps the geometry's own coordinates. */
export const MAPPINGS = [['uv', 'UV (model)'], ['planar-z', 'Planar Z'], ['planar-y', 'Planar Y (top)'], ['planar-x', 'Planar X'], ['box', 'Box'], ['spherical', 'Spherical'], ['cylindrical', 'Cylindrical']];
export function projectUVs(geometry, mode) {
  if (!mode || mode === 'uv') return geometry;
  let g = geometry; if (mode === 'box' && g.index) g = g.toNonIndexed();
  if (g === geometry) g = geometry.clone();
  g.computeBoundingBox(); const bb = g.boundingBox; const size = bb.getSize(new THREE.Vector3()); const c = bb.getCenter(new THREE.Vector3());
  const pos = g.attributes.position; const n = pos.count; const uv = new Float32Array(n * 2);
  const sx = size.x || 1; const sy = size.y || 1; const sz = size.z || 1;
  if (mode === 'box' && !g.attributes.normal) g.computeVertexNormals();
  const nor = g.attributes.normal;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i) - c.x; const y = pos.getY(i) - c.y; const z = pos.getZ(i) - c.z; let u; let v;
    if (mode === 'planar-z') { u = x / sx + 0.5; v = y / sy + 0.5; }
    else if (mode === 'planar-y') { u = x / sx + 0.5; v = z / sz + 0.5; }
    else if (mode === 'planar-x') { u = z / sz + 0.5; v = y / sy + 0.5; }
    else if (mode === 'spherical') { u = Math.atan2(z, x) / (2 * Math.PI) + 0.5; v = Math.atan2(y, Math.hypot(x, z)) / Math.PI + 0.5; }
    else if (mode === 'cylindrical') { u = Math.atan2(z, x) / (2 * Math.PI) + 0.5; v = y / sy + 0.5; }
    else { // box: dominant axis of the face normal
      const ax = Math.abs(nor.getX(i)); const ay = Math.abs(nor.getY(i)); const az = Math.abs(nor.getZ(i));
      if (ax >= ay && ax >= az) { u = z / sz + 0.5; v = y / sy + 0.5; } else if (ay >= az) { u = x / sx + 0.5; v = z / sz + 0.5; } else { u = x / sx + 0.5; v = y / sy + 0.5; }
    }
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

export const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
export const vertCount = (g) => g.attributes.position.count;
export function disposeGeometry(g) { try { g.dispose(); } catch (e) { /* already disposed */ } }
