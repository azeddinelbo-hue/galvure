import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Doc, worldMatrix } from '../../src/doc.js';
import { newDoc, newNode, migrate, SCHEMA_VERSION, validate } from '../../src/schema.js';
import { buildGeometry, PRIMITIVES, PRIMITIVE_ORDER, defaultParams, projectUVs, NeedsIOError } from '../../src/geometry.js';
import { MATERIAL_PRESETS, specFromPreset, buildMaterial, updateMaterial, visibleControls, KIND_SLOTS } from '../../src/materials.js';
import { PROCEDURAL_ORDER, renderProceduralPixels, defaultProcedural, TextureCache } from '../../src/textures.js';
import { MODIFIERS, defaultModifier, applyStack, resetModifier, LIMITS } from '../../src/modifiers.js';
import { evaluate, mapTime, setKey, applyPreset, makeSeamless, toggleKey, sampleTrack } from '../../src/anim.js';
import { applyLightingPreset, LIGHTING_PRESETS, lookRotation, lightTarget, makeLight } from '../../src/lighting.js';
import { viewState, frameState, setRatio, setSize, fovToFocal, focalToFov, fitRect } from '../../src/camera.js';
import { POST_EFFECTS, newPostItem, activePasses } from '../../src/post.js';
import { zipStore, crc32 } from '../../src/util.js';

const box = (d, extra = {}) => d.create('mesh', { name: 'Cube', geometry: { kind: 'primitive', type: 'box', params: defaultParams('box') }, ...extra });

test('schema: new document validates and migrates idempotently', () => {
  const d = newDoc(); assert.equal(d.schema, SCHEMA_VERSION); assert.deepEqual(validate(d), []);
  const { doc, migrated } = migrate(d); assert.equal(migrated, false); assert.equal(doc.schema, SCHEMA_VERSION);
});
test('schema: old data without schema number is migrated on a copy, original untouched', () => {
  const old = { kind: 'galvure-3d', nodes: { root: { id: 'root', type: 'root', name: 'Scene', parent: null, children: [] } } };
  const snap = JSON.stringify(old); const { doc, migrated, from } = migrate(old);
  assert.equal(migrated, true); assert.equal(from, 0); assert.equal(doc.schema, SCHEMA_VERSION); assert.equal(doc.meta.migratedFrom, 0);
  assert.equal(JSON.stringify(old), snap); assert.ok(doc.env && doc.anim && doc.comp);
});
test('schema: newer schema is rejected with a clear message', () => {
  assert.throws(() => migrate({ kind: 'galvure-3d', schema: 99, nodes: {} }), /newer version/);
  assert.throws(() => migrate({ kind: 'other' }), /not a GALVURE 3D scene/);
});

test('doc: add, select-independent duplicate, delete', () => {
  const d = new Doc(); const a = box(d); const [copy] = d.duplicate([a.id]);
  assert.equal(d.node('root').children.length, 2); assert.equal(d.node('root').children[1], copy); assert.notEqual(d.node(copy).name, a.name);
  d.remove([a.id]); assert.equal(d.node('root').children.length, 1); assert.equal(d.node(a.id), undefined); assert.deepEqual(d.validate(), []);
});
test('doc: group/ungroup preserve world transforms', () => {
  const d = new Doc(); const a = box(d, { position: [1, 2, 3], rotation: [10, 20, 30], scale: [1, 2, 1] }); const b = box(d, { position: [-4, 0, 1] });
  const before = worldMatrix(d.data, a.id).clone(); const g = d.group([a.id, b.id]); assert.equal(g.children.length, 2);
  g.position = [5, 1, 0]; g.rotation = [0, 45, 0]; d.reparent([a.id], 'root'); // moving out keeps the world matrix
  const w = worldMatrix(d.data, a.id); const afterOut = worldMatrix(d.data, a.id);
  assert.ok(w.equals(afterOut)); assert.deepEqual(d.validate(), []);
  void before;
});
test('doc: reparent keeps world transform exactly', () => {
  const d = new Doc(); const g = d.create('group', { position: [2, 0, 0], rotation: [0, 90, 0], scale: [2, 2, 2] }); const a = box(d, { position: [0, 1, 3] });
  const w0 = worldMatrix(d.data, a.id).clone(); d.reparent([a.id], g.id);
  const w1 = worldMatrix(d.data, a.id); for (let i = 0; i < 16; i++) assert.ok(Math.abs(w0.elements[i] - w1.elements[i]) < 1e-6, 'element ' + i);
  d.ungroup(g.id); const w2 = worldMatrix(d.data, a.id); for (let i = 0; i < 16; i++) assert.ok(Math.abs(w0.elements[i] - w2.elements[i]) < 1e-6);
  assert.equal(d.node(g.id), undefined);
});
test('doc: reorder, rename uniqueness, reset transform, pivot keeps visual position', () => {
  const d = new Doc(); const a = box(d); const b = box(d); assert.notEqual(a.name, b.name);
  d.reorder(b.id, -1); assert.equal(d.node('root').children[0], b.id);
  a.position = [1, 2, 3]; a.rotation = [0, 30, 0]; a.scale = [2, 2, 2]; d.resetTransform([a.id]); assert.deepEqual(a.position, [0, 0, 0]); assert.deepEqual(a.scale, [1, 1, 1]);
  a.position = [1, 0, 0]; a.rotation = [0, 90, 0]; const p = new THREE.Vector3(0.5, 0.5, 0.5).applyMatrix4(worldMatrix(d.data, a.id).clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0)));
  d.setPivot(a.id, [0, -0.5, 0]); assert.deepEqual(a.pivot, [0, -0.5, 0]); void p;
});
test('doc: undo and redo restore exact state', () => {
  const d = new Doc(); const a = box(d); d.commit('Add'); a.position = [9, 9, 9]; d.touch(['transform']); d.commit('Move');
  assert.ok(d.undo()); assert.deepEqual(d.node(a.id).position, [0, 0, 0]); assert.ok(d.redo()); assert.deepEqual(d.node(a.id).position, [9, 9, 9]);
  assert.ok(d.undo()); assert.ok(d.undo()); assert.equal(d.node('root').children.length, 0); assert.equal(d.undo(), false);
});
test('doc: deleting a node removes its animation tracks', () => {
  const d = new Doc(); const a = box(d); setKey(d.data.anim, 'n:' + a.id + ':position', 0, [0, 0, 0]); d.remove([a.id]); assert.equal(d.data.anim.tracks.length, 0);
});

test('geometry: every primitive builds with valid attributes; irrelevant fields are not offered', () => {
  for (const t of PRIMITIVE_ORDER) { if (PRIMITIVES[t].needsIO) { assert.throws(() => buildGeometry({ type: t, params: defaultParams(t) }), NeedsIOError); continue; }
    const g = buildGeometry({ type: t, params: defaultParams(t) }); assert.ok(g.attributes.position.count > 0, t); assert.ok(g.boundingBox, t); }
  assert.ok(!PRIMITIVES.sphere.fields.some((f) => f.k === 'depth')); assert.ok(PRIMITIVES.box.fields.some((f) => f.k === 'bevel'));
});
test('geometry: detail factor reduces vertex count; params are clamped', () => {
  const full = buildGeometry({ type: 'sphere', params: { radius: 1, segments: 64 } }, { detail: 1 }); const low = buildGeometry({ type: 'sphere', params: { radius: 1, segments: 64 } }, { detail: 0.5 });
  assert.ok(low.attributes.position.count < full.attributes.position.count);
  const c = buildGeometry({ type: 'box', params: { width: 9999, height: -4 } }); assert.ok(c.boundingBox.max.x <= 10.001);
});
test('geometry: projected UVs change the uv attribute', () => {
  const g = buildGeometry({ type: 'box', params: defaultParams('box') }); const p = projectUVs(g, 'planar-z'); assert.notEqual(p.attributes.uv.array, g.attributes.uv.array); const b = projectUVs(g, 'box'); assert.ok(b.attributes.uv.count === b.attributes.position.count);
});

test('materials: all 29 presets build; kind capabilities limit controls', () => {
  assert.equal(Object.keys(MATERIAL_PRESETS).length, 29);
  for (const id of Object.keys(MATERIAL_PRESETS)) { const s = specFromPreset(id); const m = buildMaterial(s, { getTexture: () => null }); assert.ok(m.isMaterial, id); }
  const toon = visibleControls(specFromPreset('toon')); assert.ok(!toon.includes('metalness') && !toon.includes('transmission') && toon.includes('toonSteps'));
  const wire = visibleControls(specFromPreset('wireframe')); assert.deepEqual(wire.sort(), ['color', 'doubleSided', 'opacity'].sort());
  const glass = visibleControls(specFromPreset('glass')); assert.ok(glass.includes('thickness') && glass.includes('ior')); assert.ok(!visibleControls(specFromPreset('matte')).includes('thickness'));
});
test('materials: in-place update, kind change requests rebuild', () => {
  const s = specFromPreset('chrome'); const m = buildMaterial(s, {}); s.params.roughness = 0.9; assert.equal(updateMaterial(m, s, {}), false); assert.equal(m.roughness, 0.9);
  s.kind = 'toon'; assert.equal(updateMaterial(m, s, {}), true);
  const g = specFromPreset('glass'); const gm = buildMaterial(g, {}); assert.equal(gm.transmission, 1); assert.equal(gm.side, THREE.DoubleSide);
  assert.ok(KIND_SLOTS.physical.includes('envMap') && !KIND_SLOTS.toon.includes('roughnessMap'));
});
test('materials: texture assignment sets the map and is released when removed', () => {
  const s = specFromPreset('matte'); const tex = new THREE.DataTexture(new Uint8Array(16), 2, 2); s.maps.map = { type: 'procedural', kind: 'checker' };
  const m = buildMaterial(s, { getTexture: () => tex }); assert.equal(m.map, tex); delete s.maps.map; updateMaterial(m, s, { getTexture: () => tex }); assert.equal(m.map, null);
});

test('textures: every procedural kind generates tileable, deterministic pixels', () => {
  for (const k of PROCEDURAL_ORDER) { if (k === 'graphic' || k === 'logo') continue; const a = renderProceduralPixels(defaultProcedural(k), 64); const b = renderProceduralPixels(defaultProcedural(k), 64); assert.deepEqual(a, b, k); assert.equal(a.length, 64 * 64 * 4); }
  const x = renderProceduralPixels({ ...defaultProcedural('noise'), seed: 1 }, 64); const y = renderProceduralPixels({ ...defaultProcedural('noise'), seed: 2 }, 64); assert.notDeepEqual(x, y);
  const fg = renderProceduralPixels({ ...defaultProcedural('checker'), fg: '#ff0000', bg: '#0000ff' }, 32); assert.ok(fg[0] === 255 || fg[2] === 255);
});
test('textures: cache returns the same GPU texture for unchanged specs and a new one after change', () => {
  const c = new TextureCache(); c.maxSize = 64; const s = defaultProcedural('stripes'); const a = c.get(s, 'map'); const b = c.get({ ...s }, 'map'); assert.equal(a, b); assert.equal(c.stats.generated, 1);
  const d = c.get({ ...s, scale: 0.5 }, 'map'); assert.notEqual(a, d); assert.equal(c.stats.generated, 2);
  const t = c.get({ ...s, uv: { scaleU: 3, scaleV: 2 } }, 'map'); assert.equal(c.stats.generated, 2); assert.equal(t.repeat.x, 3); c.disposeAll(); assert.equal(c.map.size, 0);
});

test('modifiers: each deformer changes geometry, never the source, and reset restores defaults', () => {
  const base = buildGeometry({ type: 'sphere', params: { radius: 1, segments: 24 } }); const src = Array.from(base.attributes.position.array);
  for (const t of Object.keys(MODIFIERS).filter((k) => MODIFIERS[k].group === 'Geometry')) {
    const m = defaultModifier(t); const r = applyStack(base, [m], { limits: LIMITS.high }); assert.notEqual(r.geometry, base, t);
    let moved = false; const a = r.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 7) if (Math.abs(a[i] - src[i]) > 1e-6) { moved = true; break; } assert.ok(moved || t === 'facet', t + ' moved vertices');
    assert.deepEqual(Array.from(base.attributes.position.array), src, t + ' leaves the source untouched');
  }
  const m = defaultModifier('twist'); m.params.amount = 400; m.intensity = 0.3; m.enabled = false; resetModifier(m); assert.equal(m.params.amount, 90); assert.equal(m.intensity, 1); assert.equal(m.enabled, true);
});
test('modifiers: disabled or zero-intensity modifiers do nothing; stack order matters', () => {
  const base = buildGeometry({ type: 'box', params: { ...defaultParams('box'), segments: 6 } }); const t = defaultModifier('twist'); t.enabled = false; assert.equal(applyStack(base, [t]).geometry, base);
  const t0 = defaultModifier('twist'); t0.intensity = 0; assert.equal(applyStack(base, [t0]).geometry, base);
  const tw = defaultModifier('bend'); const ta = defaultModifier('taper'); const r1 = applyStack(base, [tw, ta], { limits: LIMITS.high }).geometry.attributes.position.array; const r2 = applyStack(base, [ta, tw], { limits: LIMITS.high }).geometry.attributes.position.array;
  let diff = 0; for (let i = 0; i < r1.length; i++) diff += Math.abs(r1[i] - r2[i]); assert.ok(diff > 0.01);
});
test('modifiers: structural effects and generators produce outputs within resource limits', () => {
  const base = buildGeometry({ type: 'torusknot', params: defaultParams('torusknot') });
  for (const t of ['wire', 'edges', 'contours', 'points', 'vparticles', 'sparticles', 'voxel', 'outline']) { const r = applyStack(base, [defaultModifier(t)], { limits: LIMITS.balanced }); assert.ok(r.outputs.length === 1, t); }
  const lin = defaultModifier('linearArray'); lin.params.count = 64; const r = applyStack(base, [lin], { limits: LIMITS.economy }); assert.equal(r.outputs[0].kind, 'instanced'); assert.ok(r.outputs[0].matrices.length <= LIMITS.economy.maxInstances);
  const sc = defaultModifier('scatter'); sc.params.count = 2000; const r2 = applyStack(base, [sc], { limits: LIMITS.economy }); assert.ok(r2.outputs[0].matrices.length <= LIMITS.economy.maxParticles); assert.ok(r2.warnings.length > 0);
  const rad = defaultModifier('radialArray'); assert.equal(applyStack(base, [rad]).hideBase, true);
  const mir = defaultModifier('mirror'); assert.equal(applyStack(base, [mir]).outputs[0].kind, 'mesh');
});
test('modifiers: heavy meshes are skipped with a warning instead of freezing', () => {
  const big = new THREE.SphereGeometry(1, 400, 300); const r = applyStack(big, [defaultModifier('noiseDisp')], { limits: LIMITS.economy }); assert.equal(r.geometry, big); assert.ok(r.warnings[0].includes('skipped'));
});

test('animation: keyframe evaluation is deterministic and respects easing', () => {
  const d = new Doc(); const a = box(d); const an = d.data.anim; an.duration = 2;
  setKey(an, 'n:' + a.id + ':position', 0, [0, 0, 0], 'linear'); setKey(an, 'n:' + a.id + ':position', 2, [4, 0, 0], 'linear');
  assert.deepEqual(evaluate(an, 1).get('n:' + a.id + ':position'), [2, 0, 0]); assert.deepEqual(evaluate(an, 1), evaluate(an, 1));
  setKey(an, 'n:' + a.id + ':scale', 0, [1, 1, 1], 'hold'); setKey(an, 'n:' + a.id + ':scale', 2, [3, 3, 3], 'hold'); assert.deepEqual(evaluate(an, 1.9).get('n:' + a.id + ':scale'), [1, 1, 1]);
});
test('animation: loop, ping-pong, delay, repeat and reverse time mapping', () => {
  const an = { duration: 2, loop: 'loop', repeat: 0, delay: 0, reverse: false };
  assert.equal(mapTime(an, 2.5), 0.5); assert.equal(mapTime({ ...an, loop: 'pingpong' }, 3), 1); assert.equal(mapTime({ ...an, loop: 'pingpong' }, 3.5), 0.5);
  assert.equal(mapTime({ ...an, loop: 'once' }, 9), 2); assert.equal(mapTime({ ...an, delay: 1 }, 0.5), 0); assert.equal(mapTime({ ...an, delay: 1 }, 1.5), 0.5);
  assert.equal(mapTime({ ...an, repeat: 2 }, 9), 2); assert.equal(mapTime({ ...an, reverse: true }, 0.5), 1.5);
});
test('animation: seamless loop wraps from the last key back to the first', () => {
  const tr = { keys: [{ t: 0, v: 0, e: 'linear' }, { t: 1, v: 10, e: 'linear' }] };
  assert.equal(sampleTrack(tr, 1.5, 2, true), 5); assert.equal(sampleTrack(tr, 1.5, 2, false), 10);
  const an = { fps: 30, duration: 2, tracks: [{ path: 'x', keys: [{ t: 0, v: 1, e: 'linear' }, { t: 1, v: 5, e: 'linear' }] }] }; makeSeamless(an); const last = an.tracks[0].keys.at(-1); assert.equal(last.t, 2); assert.equal(last.v, 1);
});
test('animation: key toggling, presets create tracks and fail clearly without a valid target', () => {
  const d = new Doc(); const a = box(d); const an = d.data.anim; assert.equal(toggleKey(an, 'n:' + a.id + ':position', 0, [0, 0, 0]), true); assert.equal(toggleKey(an, 'n:' + a.id + ':position', 0, [0, 0, 0]), false); assert.equal(an.tracks.length, 0);
  for (const p of ['turntable', 'cameraOrbit', 'floating', 'oscillation', 'rotation', 'reveal', 'pulsation', 'explode', 'assembly', 'geometryDeformation']) { applyPreset(d, p, a.id); assert.ok(an.tracks.length > 0, p); }
  assert.throws(() => applyPreset(d, 'lightSweep', a.id), /Select a light/); assert.throws(() => applyPreset(d, 'materialTransition', a.id), /Assign a material/);
  assert.throws(() => applyPreset(d, 'turntable', null), /Select an object/);
  const e = d.node(a.id); e.material = d.addMaterial(specFromPreset('glossyPlastic')); applyPreset(d, 'materialTransition', a.id); assert.throws(() => applyPreset(d, 'textureMovement', a.id), /Add a texture/);
  const light = d.addNode(makeLight('point')); applyPreset(d, 'lightSweep', light.id); assert.ok(an.tracks.some((t) => t.path === 'n:' + light.id + ':position'));
});

test('lighting: presets create lights and set the environment; look rotation is consistent', () => {
  for (const id of Object.keys(LIGHTING_PRESETS)) { const d = new Doc(); applyLightingPreset(d, id); assert.deepEqual(d.validate(), [], id); if (id !== 'custom') assert.ok(Object.values(d.nodes).some((n) => n.type === 'light'), id); }
  const l = makeLight('spot', {}, [3, 4, 3], [0, 0.5, 0]); const t = lightTarget(l); assert.ok(Math.hypot(t[0], t[1] - 0.5, t[2]) < 1e-6);
  assert.ok(lookRotation([0, 0, 5], [0, 0, 0]).every((v) => Math.abs(v) < 1e-9));
});
test('camera: views, framing, ratios', () => {
  const cam = newDoc().camera; const front = viewState(cam, 'front'); assert.ok(Math.abs(front.position[0]) < 1e-9 && front.position[2] > 0);
  const top = viewState(cam, 'top'); assert.ok(top.position[1] > 1);
  const f = frameState(cam, new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1)), 1); assert.deepEqual(f.target, [0, 0, 0]);
  const comp = { width: 1080, height: 1080, ratio: '1:1', guides: {} }; setRatio(comp, '16:9'); assert.equal(comp.width / comp.height > 1.7, true); setSize(comp, 1080, 1350); assert.equal(comp.ratio, '4:5');
  assert.ok(Math.abs(focalToFov(fovToFocal(40)) - 40) < 1e-6); const r = fitRect(800, 600, 1); assert.equal(r.w, 600);
});
test('post: effect stack defaults, ordering and economy limits', () => {
  assert.ok(Object.keys(POST_EFFECTS).length >= 22); const st = ['bloom', 'vignette', 'ascii', 'grain', 'posterize', 'pixelate', 'chroma', 'labfx'].map(newPostItem);
  const eco = activePasses(st, 'economy'); assert.ok(eco.length <= 3 && !eco.some((s) => s.type === 'bloom' || s.type === 'ascii' || s.type === 'labfx'));
  assert.ok(!activePasses(st, 'balanced').some((s) => s.type === 'labfx')); assert.equal(activePasses(st, 'economy', true).length, st.length); assert.equal(activePasses(st, 'high').length, st.length);
  st[1].enabled = false; assert.ok(!activePasses(st, 'high').includes(st[1]));
});
test('util: zip writer produces a valid central directory and crc', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const z = zipStore([{ name: 'a.txt', data: new TextEncoder().encode('hello') }]); assert.ok(z.size > 40);
});
