/* Loaders, exporters and extruders. Loaded on first import/export so the studio opens without them. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { ColladaLoader } from 'three/addons/loaders/ColladaLoader.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import opentype from 'opentype.js';
import { unzipSync } from 'three/addons/libs/fflate.module.js';

const extOf = (n) => (/\.([a-z0-9]+)$/i.exec(n || '') || [, ''])[1].toLowerCase();
const base = (p) => decodeURIComponent(String(p).split(/[?#]/)[0]).replace(/\\/g, '/').split('/').pop().toLowerCase();
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const IMG_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tga', 'tif', 'tiff']);

/* files: [{name, blob}] -> { root, animations, missing, warnings, kind } */
export async function loadModel(main, resources, { onProgress = () => {} } = {}) {
  const missing = new Set(); const urls = new Map(); const made = [];
  for (const r of resources) { const u = URL.createObjectURL(r.blob); made.push(u); urls.set(base(r.name), u); }
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    if (/^(data:|blob:)/.test(url)) return url; const b = base(url); if (urls.has(b)) return urls.get(b);
    missing.add(base(url)); if (IMG_EXT.has(extOf(b))) return PIXEL; throw new Error('Missing resource: ' + b);
  });
  const ext = extOf(main.name); let root; let animations = [];
  try {
    onProgress({ stage: 'read', fraction: 0.1, label: 'Reading ' + main.name });
    if (ext === 'glb' || ext === 'gltf') {
      const l = new GLTFLoader(manager); l.setMeshoptDecoder(MeshoptDecoder); const data = ext === 'glb' ? await main.blob.arrayBuffer() : await main.blob.text();
      const gltf = await new Promise((res, rej) => l.parse(data, '', res, (e) => rej(e instanceof Error ? e : new Error(e?.message || 'Could not parse the glTF file.')))); root = gltf.scene; animations = gltf.animations || [];
    } else if (ext === 'obj') {
      let mats = null; const mtl = resources.find((r) => extOf(r.name) === 'mtl');
      if (mtl) { const ml = new MTLLoader(manager); mats = ml.parse(await mtl.blob.text(), ''); mats.preload(); }
      const ol = new OBJLoader(manager); if (mats) ol.setMaterials(mats); root = ol.parse(await main.blob.text());
      if (!mats) root.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.6 }); });
    } else if (ext === 'fbx') {
      const fl = new FBXLoader(manager); root = fl.parse(await main.blob.arrayBuffer(), ''); animations = root.animations || [];
    } else if (ext === 'dae') {
      const cl = new ColladaLoader(manager); const col = cl.parse(await main.blob.text(), ''); root = col.scene; animations = col.animations || [];
    } else if (ext === 'stl') {
      const g = new STLLoader(manager).parse(await main.blob.arrayBuffer()); if (!g.attributes.normal) g.computeVertexNormals(); root = new THREE.Group(); root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.5, metalness: 0.1 })));
    } else if (ext === 'ply') {
      const g = new PLYLoader(manager).parse(await main.blob.arrayBuffer()); if (!g.attributes.normal && g.index) g.computeVertexNormals(); root = new THREE.Group();
      if (g.index || g.attributes.position.count % 3 === 0 && !g.attributes.color) root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.55, vertexColors: !!g.attributes.color })));
      else root.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.02, vertexColors: !!g.attributes.color })));
    } else throw new Error('Unsupported model type .' + ext);
    if (!root) throw new Error('The file did not contain a scene.');
    let meshes = 0; root.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine) meshes++; });
    if (!meshes) throw new Error('The file loaded but contains no geometry.');
    onProgress({ stage: 'done', fraction: 1, label: 'Parsed ' + main.name });
    return { root, animations, missing: [...missing] };
  } finally { setTimeout(() => made.forEach((u) => URL.revokeObjectURL(u)), 4000); }
}

/* Environment images */
export async function loadHDR(blob, name) {
  const ext = extOf(name); const url = URL.createObjectURL(blob);
  try {
    const loader = ext === 'exr' ? new EXRLoader() : new HDRLoader(); const tex = await loader.loadAsync(url); tex.mapping = THREE.EquirectangularReflectionMapping; tex.needsUpdate = true; return tex;
  } finally { URL.revokeObjectURL(url); }
}
export async function loadImage(blob) {
  if (typeof createImageBitmap === 'function') { try { const bmp = await createImageBitmap(blob); return bmp; } catch (e) { /* fall through */ } }
  const url = URL.createObjectURL(blob);
  try { return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('The image could not be decoded.')); i.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 2000); }
}

/* ---------- extrusion ---------- */
function finishExtruded(geoms, size) {
  const g = geoms.length === 1 ? geoms[0] : mergeGeometries(geoms.map((x) => (x.index ? x.toNonIndexed() : x)), false); g.computeBoundingBox(); const bb = g.boundingBox; const s = bb.getSize(new THREE.Vector3()); const c = bb.getCenter(new THREE.Vector3());
  const k = size / (Math.max(s.x, s.y) || 1); g.translate(-c.x, -c.y, -c.z); g.scale(k, k, k); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
export function svgGeometry(text, p) {
  if (!text || !/<svg/i.test(text)) throw new Error('Add an SVG file to extrude (Assets > Add SVG).');
  const data = new SVGLoader().parse(text); const geoms = []; const depth = Math.max(0.001, p.depth);
  for (const path of data.paths) {
    const fill = path.userData?.style?.fill; if (fill === 'none') continue;
    for (const shape of SVGLoader.createShapes(path)) {
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: p.bevelSize > 0, bevelSize: p.bevelSize * 50, bevelThickness: p.bevelSize * 0.5, bevelOffset: 0, bevelSegments: p.bevelSegments, curveSegments: p.curveSegments });
      g.scale(1, -1, 1); const ix = g.index; if (ix) { const a = ix.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } } geoms.push(g);
    }
  }
  if (!geoms.length) throw new Error('This SVG has no filled shapes to extrude. Convert strokes to outlines first.');
  return finishExtruded(geoms, p.size);
}
const fonts = new Map();
export const hasFont = (k) => fonts.has(k);
export function registerFont(key, buffer) { fonts.set(key, opentype.parse(buffer)); }
export function textGeometry(text, fontKey, p) {
  const font = fonts.get(fontKey); if (!font) throw Object.assign(new Error('Font not loaded'), { needsFont: fontKey });
  const path = font.getPath(text || ' ', 0, 0, 100); const sp = new THREE.ShapePath(); let cx = 0; let cy = 0;
  for (const c of path.commands) {
    if (c.type === 'M') { sp.moveTo(c.x, -c.y); cx = c.x; cy = c.y; } else if (c.type === 'L') { sp.lineTo(c.x, -c.y); cx = c.x; cy = c.y; }
    else if (c.type === 'Q') { sp.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y); cx = c.x; cy = c.y; } else if (c.type === 'C') { sp.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y); cx = c.x; cy = c.y; }
    else if (c.type === 'Z') { sp.currentPath?.closePath?.(); }
  }
  void cx; void cy;
  const shapes = sp.toShapes(false); if (!shapes.length) throw new Error('This text has no outline to extrude.');
  const scale = p.size / 100; const depth = Math.max(0.001, p.depth) / scale;
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: p.bevelSize > 0, bevelSize: (p.bevelSize * 100) , bevelThickness: p.bevelSize * 50, bevelSegments: p.bevelSegments, curveSegments: p.curveSegments });
  g.scale(scale, scale, scale); g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

/* ---------- exporters ---------- */
export async function exportGLTF(object, { binary = true, animations = [], onlyVisible = true, maxTextureSize = 4096 } = {}) {
  const ex = new GLTFExporter(); const result = await ex.parseAsync(object, { binary, animations, onlyVisible, maxTextureSize, includeCustomExtensions: false });
  return binary ? new Blob([result], { type: 'model/gltf-binary' }) : new Blob([JSON.stringify(result)], { type: 'model/gltf+json' });
}
export const exportOBJ = (object) => new Blob([new OBJExporter().parse(object)], { type: 'text/plain' });
export const exportSTL = (object) => { const d = new STLExporter().parse(object, { binary: true }); return new Blob([d.buffer ? d : d], { type: 'model/stl' }); };

export const unzip = (u8) => unzipSync(u8);
const api = { unzip, loadModel, loadHDR, loadImage, svgGeometry, textGeometry, registerFont, hasFont, exportGLTF, exportOBJ, exportSTL, extOf, version: 1 };
if (typeof window !== 'undefined') window.__GV3D_IO = api;
export default api;
