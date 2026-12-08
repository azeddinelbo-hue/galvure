import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import io from '../../src/io/index.js';
import { registerGeometryIO, buildGeometry, defaultParams } from '../../src/geometry.js';
import { Doc } from '../../src/doc.js';
import { addImportedModel, collectObjects, objectStats, normalization } from '../../src/imported.js';

const font = readFileSync(new URL('../../../fonts/Archivo-700.ttf', import.meta.url));
const blobOf = (parts, type = '') => new Blob(parts, { type });

test('text extrusion builds from a real font and is centred and sized', () => {
  io.registerFont('Archivo-700', font.buffer.slice(font.byteOffset, font.byteOffset + font.byteLength));
  const g = io.textGeometry('GALVURE', 'Archivo-700', { size: 1, depth: 0.25, bevelSize: 0.01, bevelSegments: 2, curveSegments: 6 });
  const s = g.boundingBox.getSize(new THREE.Vector3()); assert.ok(s.x > 2 && s.y > 0.4 && s.y < 1.2, 'size ' + s.toArray()); assert.ok(Math.abs(s.z - 0.25) < 0.1);
  assert.ok(Math.abs((g.boundingBox.min.x + g.boundingBox.max.x) / 2) < 1e-3); assert.throws(() => io.textGeometry('x', 'missing', { size: 1 }), (e) => e.needsFont === 'missing');
  registerGeometryIO({ text: io.textGeometry }); const g2 = buildGeometry({ type: 'text', text: 'AB', font: 'Archivo-700', params: defaultParams('text') }); assert.ok(g2.attributes.position.count > 100);
});
test('OBJ import with MTL parses geometry and materials', async () => {
  const obj = 'mtllib a.mtl\nusemtl red\nv 0 0 0\nv 1 0 0\nv 0 1 0\nvn 0 0 1\nf 1//1 2//1 3//1\n'; const mtl = 'newmtl red\nKd 1 0 0\n';
  const r = await io.loadModel({ name: 'a.obj', blob: blobOf([obj]) }, [{ name: 'a.mtl', blob: blobOf([mtl]) }]); const st = objectStats(r.root);
  assert.equal(st.triangles, 1); const m = []; r.root.traverse((o) => o.isMesh && m.push(o.material)); assert.equal(m[0].color.r, 1);
});
test('STL import (ASCII and binary) and PLY import', async () => {
  const ascii = 'solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t\n';
  const a = await io.loadModel({ name: 't.stl', blob: blobOf([ascii]) }, []); assert.equal(objectStats(a.root).triangles, 1);
  const bin = new DataView(new ArrayBuffer(84 + 50)); bin.setUint32(80, 1, true); [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0].forEach((v, i) => bin.setFloat32(84 + i * 4, v, true));
  const b = await io.loadModel({ name: 'b.stl', blob: blobOf([bin.buffer]) }, []); assert.equal(objectStats(b.root).triangles, 1);
  const ply = 'ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n0 0 0\n1 0 0\n0 1 0\n3 0 1 2\n';
  const p = await io.loadModel({ name: 'p.ply', blob: blobOf([ply]) }, []); assert.equal(objectStats(p.root).triangles, 1);
});
test('invalid model data is rejected with a readable error', async () => {
  await assert.rejects(io.loadModel({ name: 'x.glb', blob: blobOf(['not a glb file at all']) }, []), /./);
  await assert.rejects(io.loadModel({ name: 'x.stl', blob: blobOf(['']) }, []), /./);
  await assert.rejects(io.loadModel({ name: 'x.xyz', blob: blobOf(['']) }, []), /Unsupported/);
});
test('imported nodes mirror the hierarchy and are found again by index', async () => {
  const root = new THREE.Group(); const arm = new THREE.Group(); arm.name = 'Arm'; arm.position.set(1, 0, 0); const mesh = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshStandardMaterial()); mesh.name = 'Part'; arm.add(mesh); root.add(arm);
  const d = new Doc(); const model = addImportedModel(d, 'a1', root, { name: 'Robot' }); assert.equal(d.descendants(model.id).length, 2);
  const list = collectObjects(root); assert.equal(list.length, 3); const part = Object.values(d.nodes).find((n) => n.name === 'Part'); assert.equal(list[part.src.idx], mesh); assert.equal(part.fixedParent, true); assert.equal(part.material, null);
  assert.ok(Math.abs(model.scale[0] - 0.2) < 0.02, 'normalised to ~2 units: ' + model.scale[0]); assert.deepEqual(d.validate(), []);
  const n = normalization(root); assert.ok(n.size[0] >= 10);
});
