/* Mirrors an imported THREE.Object3D tree into document nodes, and finds the matching objects again later.
   Both directions use the same traversal so a node's `src.idx` always points at the same object. */
import { Euler, Box3, Vector3, Quaternion } from 'three';
import { newNode } from './schema.js';
import { DEG } from './util.js';

const skip = (o) => o.isBone || o.isLight || o.isCamera;
export function collectObjects(root) {
  const list = []; const walk = (o) => { for (const c of o.children) { if (skip(c)) continue; list.push(c); walk(c); } }; list.push(root); walk(root); return list;
}
const eul = new Euler();
const toDeg = (o) => { eul.setFromQuaternion(o.quaternion, 'XYZ'); return [eul.x / DEG, eul.y / DEG, eul.z / DEG]; };

export function objectStats(root) {
  let tris = 0; let verts = 0; let meshes = 0; const mats = new Set(); const textures = new Map(); let skinned = 0;
  root.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine) return; meshes++; const g = o.geometry; if (!g?.attributes?.position) return;
    verts += g.attributes.position.count; tris += o.isMesh ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0; if (o.isSkinnedMesh) skinned++;
    for (const m of [].concat(o.material || [])) { mats.add(m); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap']) { const t = m[k]; const im = t?.image; if (im) textures.set(t.uuid, { name: k, w: im.width || im.naturalWidth || 0, h: im.height || im.naturalHeight || 0 }); } }
  });
  const tex = [...textures.values()]; return { triangles: Math.round(tris), vertices: verts, meshes, materials: mats.size, textures: tex.length, maxTexture: tex.reduce((n, t) => Math.max(n, t.w, t.h), 0), skinned };
}

/* Scale/offset that fits the model into ~2 units and sits it on the ground. */
export function normalization(root, target = 2) {
  root.updateMatrixWorld(true); const box = new Box3().setFromObject(root); if (box.isEmpty()) return { scale: 1, offset: [0, 0, 0], size: [0, 0, 0] };
  const size = box.getSize(new Vector3()); const c = box.getCenter(new Vector3()); const max = Math.max(size.x, size.y, size.z) || 1; const s = target / max;
  return { scale: s, offset: [-c.x * s, -box.min.y * s, -c.z * s], size: [size.x, size.y, size.z] };
}

/* Creates a model node with the mirrored hierarchy. Returns the model node. */
export function addImportedModel(doc, assetId, root, { name, normalize = true, parent = 'root' } = {}) {
  const list = collectObjects(root); const idOf = new Map(); const norm = normalize ? normalization(root) : { scale: 1, offset: [0, 0, 0] };
  const model = newNode('model', { name: name || 'Model', src: { asset: assetId, idx: 0 }, position: norm.offset, scale: [norm.scale, norm.scale, norm.scale], rest: { position: [...norm.offset], rotation: [0, 0, 0], scale: [norm.scale, norm.scale, norm.scale] }, norm: { scale: norm.scale } });
  doc.addNode(model, parent); idOf.set(root, model.id);
  const q = new Quaternion(); void q;
  list.forEach((o, idx) => {
    if (idx === 0) return;
    const type = o.isMesh || o.isPoints || o.isLine ? 'mesh' : 'group';
    const n = newNode(type, { name: o.name || (type === 'mesh' ? 'Mesh' : 'Group'), src: { asset: assetId, idx }, fixedParent: true, position: o.position.toArray(), rotation: toDeg(o), scale: o.scale.toArray() });
    n.rest = { position: [...n.position], rotation: [...n.rotation], scale: [...n.scale] };
    if (type === 'mesh') { n.geometry = { type: 'imported', params: {} }; n.material = null; n.modifiers = []; n.skinned = !!o.isSkinnedMesh; n.castShadow = true; }
    doc.addNode(n, idOf.get(o.parent) ?? model.id); idOf.set(o, n.id);
  });
  return model;
}
