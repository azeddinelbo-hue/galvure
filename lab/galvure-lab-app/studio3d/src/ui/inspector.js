/* Right panel: contextual inspector. Shows only what applies to the current selection; scene settings sit below. */
import { h, clear, btn, field, num, slider, select, check, color, text, seg, vec3, section, note, keyButton, grid, tile } from './dom.js';
import { PRIMITIVES } from '../geometry.js';
import { MAPPINGS } from '../geometry.js';
import { MATERIAL_PRESETS, MATERIAL_ORDER, visibleControls, KIND_SLOTS, SLOT_LABELS, specFromPreset } from '../materials.js';
import { PROCEDURALS, PROCEDURAL_ORDER, defaultProcedural } from '../textures.js';
import { MODIFIERS, defaultModifier, resetModifier, isGenerator, isStructure } from '../modifiers.js';
import { POST_EFFECTS, newPostItem } from '../post.js';
import { LIGHT_TYPES } from '../lighting.js';
import { ANIM_PRESETS, applyPreset, setKey } from '../anim.js';
import { RATIOS, SOCIAL, setRatio, setSize, fovToFocal, focalToFov, cameraRotation, setCameraRotation, saveView } from '../camera.js';
import { PRESET_KINDS } from '../export.js';
import { clone, uid } from '../util.js';

const MAT_META = {
  metalness: ['Metalness', 0, 1, 0.01], roughness: ['Roughness', 0, 1, 0.01], opacity: ['Opacity', 0, 1, 0.01], reflectivity: ['Reflectivity', 0, 1, 0.01], transmission: ['Transmission', 0, 1, 0.01], thickness: ['Thickness', 0, 5, 0.05], ior: ['Refraction (IOR)', 1, 2.5, 0.01],
  clearcoat: ['Clearcoat', 0, 1, 0.01], clearcoatRoughness: ['Clearcoat roughness', 0, 1, 0.01], emissiveIntensity: ['Glow strength', 0, 10, 0.05], iridescence: ['Iridescence', 0, 1, 0.01], anisotropy: ['Anisotropy', 0, 1, 0.01], sheen: ['Sheen', 0, 1, 0.01], sheenRoughness: ['Sheen roughness', 0, 1, 0.01],
  normalScale: ['Normal strength', 0, 3, 0.01], bumpScale: ['Bump strength', 0, 3, 0.01], displacementScale: ['Displacement', 0, 1, 0.005], envIntensity: ['Reflection strength', 0, 4, 0.05], toonSteps: ['Shading steps', 2, 8, 1],
};
const MAT_COLOR = { color: 'Color', emissive: 'Glow color', sheenColor: 'Sheen color' };
const MAT_BOOL = { doubleSided: 'Double sided', flatShading: 'Flat shading', wireframe: 'Wireframe' };
const MAT_ANIM = new Set(['color', 'roughness', 'metalness', 'opacity', 'emissiveIntensity', 'emissive']);
const FONTS = [['Archivo-400', 'Archivo Regular'], ['Archivo-600', 'Archivo SemiBold'], ['Archivo-700', 'Archivo Bold']];

export function buildInspector(app) {
  const el = h('div', { class: 'gv-panel' }); const P = { el, binders: [], update, build() { rebuild(); } }; const doc = app.doc; let shape = '';
  const D = () => doc.data; const first = () => app.sel()[0]; const kinds0 = new Set();

  function shapeKey() {
    const d = D(); const ids = app.sel(); const n = ids.length === 1 ? d.nodes[ids[0]] : null; const m = n && (n.type === 'mesh' ? d.materials[n.material] : null);
    return JSON.stringify({ ids, t: n?.type, g: n?.geometry?.type, mods: n?.modifiers?.map((x) => x.id + x.enabled), mat: n?.material, mk: m && [m.kind, Object.keys(m.maps || {}), m.mapping, ...Object.values(m.maps || {}).map((t) => t.type + t.kind), visibleControls(m || { kind: 'physical', params: {} }).join(',')], lt: n?.light?.type, anim: d.anim.clips?.length, env: [d.env.type, d.env.background.mode, d.env.ground.on, d.env.ground.mode, d.env.fog.on], post: d.post.stack.map((s) => s.id + s.enabled), cam: d.camera.type, views: d.views.length, comp: d.comp.ratio, lights: Object.values(d.nodes).filter((x) => x.type === 'light').map((x) => x.id), src: n?.src?.asset, wr: n && n.locked });
  }
  function update(kinds) {
    const k = shapeKey(); if (k !== shape || kinds.has('all') && kinds.has('structure')) { rebuild(); return; }
    if (kinds.size === 1 && kinds.has('time') && false) return; P.binders.forEach((f) => { try { f(); } catch (e) { /* control removed */ } });
  }
  function rebuild() {
    shape = shapeKey(); P.binders.length = 0; const keep = el.scrollTop; clear(el); app._target = P; const d = D(); const ids = app.sel(); const nodes = ids.map((i) => d.nodes[i]).filter(Boolean);
    const frag = [];
    if (nodes.length === 1) { const n = nodes[0]; frag.push(header(n), transformSection(n)); if (n.type === 'mesh') { frag.push(...(n.geometry?.type && n.geometry.type !== 'imported' ? [geometrySection(n)] : [importedInfo(n)]), materialSection(n), modifiersSection(n)); } if (n.type === 'model' || n.type === 'group') frag.push(groupMaterialSection(n)); if (n.type === 'light') frag.push(lightSection(n)); if (n.type === 'model') frag.push(modelSection(n)); frag.push(animationSection(n)); }
    else if (nodes.length > 1) { frag.push(h('div', { class: 'gv-selhead' }, h('strong', null, nodes.length + ' objects selected'), h('span', null, 'Use the gizmo to move them together, or group them.')), multiSection(nodes)); }
    else frag.push(h('div', { class: 'gv-selhead' }, h('strong', null, 'Nothing selected'), h('span', null, 'Click an object in the viewport or the hierarchy. Scene settings are below.')));
    const open = nodes.length === 0;
    frag.push(environmentSection(open), cameraSection(open), compositionSection(open), effectsSection(open), exportSection());
    el.append(...frag); el.scrollTop = keep; app._target = null; P.binders.forEach((f) => f()); void kinds0;
  }
  const C = app; // control context
  const setP = (fn) => (v, path) => { fn(v); if (path) app.syncTrack(path); doc.touch(['transform'], ids()); };
  const ids = () => app.sel();
  const fieldK = (label, ctl, path) => field(label, ctl, { keyBtn: path ? keyButton(C, path, label) : null });

  function header(n) {
    const name = text(C, { get: () => n.name, set: (v) => { doc.rename(n.id, v); doc.touch(['meta']); }, label: 'Name', commit: 'Rename' });
    const info = n.type === 'mesh' ? (n.geometry?.type === 'imported' ? 'Imported mesh' : PRIMITIVES[n.geometry?.type]?.label || 'Mesh') : n.type === 'model' ? 'Imported model' : n.type === 'light' ? (LIGHT_TYPES.find((t) => t[0] === n.light.type)?.[1] || 'Light') + ' light' : 'Group';
    return h('div', { class: 'gv-selhead' }, h('div', { class: 'gv-namerow' }, name, h('span', { class: 'gv-type' }, info)), n.locked ? note('Locked. Unlock it in the hierarchy to edit.') : null);
  }
  function transformSection(n) {
    const p = (k) => 'n:' + n.id + ':' + k; const lock = n.locked; const wrap = h('div', { class: 'gv-cols' });
    const mk = (k, label, step, dec, unit) => fieldK(label, vec3(C, { get: () => n[k], set: (v, path) => { n[k] = v; app.syncTrack(path); doc.touch(['transform'], [n.id]); app.engine.refreshGizmo(); }, step, dec, unit, path: p(k) }), p(k));
    wrap.append(mk('position', 'Position', 0.1, null, ''), mk('rotation', 'Rotation', 1, 2, '°'), mk('scale', 'Scale', 0.05, null, ''));
    const uni = check(C, { get: () => n.uniform !== false && n.scale[0] === n.scale[1] && n.scale[1] === n.scale[2], set: (v) => { if (v) { const s = n.scale[0]; n.scale = [s, s, s]; doc.touch(['transform'], [n.id]); } }, label: 'Uniform scale', commit: 'Scale' });
    const acts = h('div', { class: 'gv-btnrow' }, btn('Reset', () => app.resetTransform(), { title: 'Reset position, rotation and scale' }), btn('Pivot: center', () => app.setPivot('center'), { title: 'Move the pivot to the center of the object' }), btn('Pivot: base', () => app.setPivot('base'), { title: 'Move the pivot to the bottom center' }), btn('Pivot: origin', () => app.setPivot('origin'), { title: 'Reset the pivot to the object origin' }), btn('Frame', () => app.frameSel()));
    const sec = section(C, 'Transform', [wrap, field('Uniform scale', uni), acts], { id: 'transform' }); if (lock) sec.querySelectorAll('input,button').forEach((x) => { x.disabled = true; }); return sec;
  }
  function multiSection(nodes) { return section(C, 'Selection', [h('div', { class: 'gv-btnrow' }, btn('Group', () => app.group()), btn('Duplicate', () => app.duplicate()), btn('Delete', () => app.remove()), btn('Center', () => app.centerSel()), btn('Reset', () => app.resetTransform())), note('Assign a material to all selected objects from the Materials library.')], { id: 'multi' }); }

  function geometrySection(n) {
    const def = PRIMITIVES[n.geometry.type]; const body = []; const p = n.geometry.params;
    if (n.geometry.type === 'text') { body.push(field('Text', text(C, { get: () => n.geometry.text, set: (v) => { n.geometry.text = v || ' '; doc.touch(['geometry'], [n.id]); }, label: 'Text', max: 40 }), { wide: true }), field('Font', select(C, { get: () => n.geometry.font || 'Archivo-700', set: (v) => { n.geometry.font = v; doc.touch(['geometry'], [n.id]); }, options: FONTS, label: 'Font' }))); }
    const g = h('div', { class: 'gv-cols' });
    for (const f of def.fields) g.append(field(f.label, slider(C, { get: () => p[f.k], set: (v) => { p[f.k] = f.int ? Math.round(v) : v; doc.touch(['geometry'], [n.id]); }, min: f.min, max: f.max, step: f.step, dec: f.int ? 0 : 2, label: f.label, commit: 'Geometry' })));
    body.push(g);
    if (def.needsIO) body.push(note('The extruder loads the first time it is needed.'));
    body.push(shadowRow(n)); return section(C, 'Geometry', body, { id: 'geometry' });
  }
  function shadowRow(n) { return h('div', { class: 'gv-cols' }, field('Casts shadow', check(C, { get: () => n.castShadow !== false, set: (v) => { n.castShadow = v; doc.touch(['geometry'], [n.id]); }, label: 'Casts shadow' })), field('Receives shadow', check(C, { get: () => n.receiveShadow !== false, set: (v) => { n.receiveShadow = v; doc.touch(['geometry'], [n.id]); }, label: 'Receives shadow' }))); }
  function importedInfo(n) { return section(C, 'Mesh', [note('Imported geometry is kept as it was. Material changes and modifiers can be applied on top.')], { id: 'geometry' }); }

  /* ---------- material ---------- */
  function groupMaterialSection(n) { return section(C, 'Materials', [note('Pick a material in the library to assign it to every mesh in this ' + (n.type === 'model' ? 'model' : 'group') + ', or select a single part (Alt+click in the viewport, or in the hierarchy) to edit its material.'), n.type === 'model' ? note('Original imported materials are kept until you change them.') : null], { id: 'material', open: false }); }
  function materialSection(n) {
    const body = []; let spec = n.material ? D().materials[n.material] : null;
    if (!spec) { body.push(note('This mesh uses its original imported material.'), btn('Edit material', () => { app.ensureMaterial(n.id); doc.touch(['material']); app.commit('Edit material'); }, { title: 'Create an editable copy that keeps the imported look' })); return section(C, 'Material', body, { id: 'material' }); }
    const shared = Object.values(D().nodes).filter((x) => x.material === spec.id).length;
    body.push(h('div', { class: 'gv-cols' }, field('Name', text(C, { get: () => spec.name || '', set: (v) => { spec.name = v; }, label: 'Material name', commit: 'Rename material', max: 40 })),
      field('Preset', select(C, { get: () => '', set: (v) => { if (!v) return; const s = specFromPreset(v); Object.assign(spec, { kind: s.kind, params: s.params, maps: s.maps, preset: v }); doc.touch(['material']); }, options: [['', 'Replace with…'], ...MATERIAL_ORDER.map((k) => [k, MATERIAL_PRESETS[k].label])], label: 'Preset' }))));
    if (shared > 1) body.push(note('Shared by ' + shared + ' objects.'), btn('Make unique', () => { const id = doc.addMaterial({ ...clone(spec), id: undefined }); n.material = id; doc.touch(['material']); app.commit('Unique material'); }, { title: 'Give this object its own copy' }));
    const g = h('div', { class: 'gv-cols' });
    for (const k of visibleControls(spec)) {
      const path = MAT_ANIM.has(k) ? 'm:' + spec.id + ':' + k : null; const set = (v, pth) => { spec.params[k] = v; if (pth) app.syncTrack(pth); doc.touch(['material']); };
      if (MAT_COLOR[k]) g.append(fieldK(MAT_COLOR[k], color(C, { get: () => spec.params[k], set, label: MAT_COLOR[k], commit: 'Material', path }), path));
      else if (MAT_BOOL[k]) g.append(field(MAT_BOOL[k], check(C, { get: () => spec.params[k], set: (v) => { spec.params[k] = v; doc.touch(['material']); }, label: MAT_BOOL[k], commit: 'Material' })));
      else if (MAT_META[k]) { const [lb, mn, mx, st] = MAT_META[k]; g.append(fieldK(lb, slider(C, { get: () => spec.params[k], set, min: mn, max: mx, step: st, dec: st >= 1 ? 0 : 2, label: lb, commit: 'Material', path }), path)); }
    }
    body.push(g); return section(C, 'Material', [body, texturesBlock(spec, n)], { id: 'material' });
  }
  function texturesBlock(spec, n) {
    const out = []; const slots = KIND_SLOTS[spec.kind] || []; const present = slots.filter((s) => spec.maps?.[s]); const free = slots.filter((s) => !spec.maps?.[s] && s !== 'envMap');
    out.push(h('h4', { class: 'gv-sub' }, 'Textures'));
    for (const s of present) out.push(textureCard(spec, s));
    if (free.length) { const add = select(C, { get: () => '', set: (v) => { if (!v) return; spec.maps = spec.maps || {}; spec.maps[v] = defaultProcedural('noise'); doc.touch(['material']); }, options: [['', 'Add texture…'], ...free.map((s) => [s, SLOT_LABELS[s]])], label: 'Add texture' }); out.push(add); }
    if (present.length) out.push(field('Mapping', select(C, { get: () => spec.mapping || 'uv', set: (v) => { spec.mapping = v; doc.touch(['geometry', 'material'], null); }, options: MAPPINGS, label: 'Texture mapping' }), { wide: true }), note('Mapping other than UV re-projects coordinates for generated textures and is applied to non-skinned meshes.'));
    void n; return out;
  }
  function textureCard(spec, slot) {
    const t = spec.maps[slot]; const uv = (t.uv ||= { scaleU: 1, scaleV: 1, offsetU: 0, offsetV: 0, rotation: 0, wrap: 'repeat' }); const tpath = (k) => 't:' + spec.id + ':' + slot + ':' + k;
    const kindSel = t.type === 'procedural' ? select(C, { get: () => t.kind, set: (v) => { const keep = { fg: t.fg, bg: t.bg, uv: t.uv }; spec.maps[slot] = { ...defaultProcedural(v), ...keep }; doc.touch(['material']); }, options: PROCEDURAL_ORDER.filter((k) => !PROCEDURALS[k].needsImage || k === 'graphic' || k === 'logo').map((k) => [k, PROCEDURALS[k].label]), label: 'Pattern' }) : h('span', { class: 'gv-note' }, 'Image: ' + (D().assets[t.asset]?.name || 'missing'));
    const body = h('div', { class: 'gv-cols' }); const upd = () => doc.touch(['material']);
    if (t.type === 'procedural') {
      if (t.kind !== 'graphic') { body.append(field('Color A', color(C, { get: () => t.fg, set: (v) => { t.fg = v; upd(); }, label: 'Color A', commit: 'Texture' })), field('Color B', color(C, { get: () => t.bg, set: (v) => { t.bg = v; upd(); }, label: 'Color B', commit: 'Texture' }))); }
      if (t.kind === 'gradient') body.append(field('Middle color', color(C, { get: () => t.stops3 || t.fg, set: (v) => { t.stops3 = v; upd(); }, label: 'Middle color', commit: 'Texture' })));
      if (t.kind === 'graphic') body.append(field('Image', select(C, { get: () => t.asset || '', set: (v) => { t.asset = v || null; upd(); }, options: [['', 'Choose…'], ...Object.values(D().assets).filter((a) => a.type === 'image').map((a) => [a.id, a.name])], label: 'Image' }), { wide: true }));
      for (const f of PROCEDURALS[t.kind].fields) body.push && body.append(field(f.label, slider(C, { get: () => t[f.k] ?? f.def, set: (v) => { t[f.k] = v; upd(); }, min: f.min, max: f.max, step: f.step, dec: f.step >= 1 ? 0 : 2, label: f.label, commit: 'Texture' })));
    }
    body.append(field('Strength', slider(C, { get: () => t.intensity ?? 1, set: (v) => { t.intensity = v; upd(); }, min: 0, max: 2, step: 0.01, label: 'Strength', commit: 'Texture' })));
    const uvb = h('div', { class: 'gv-cols' }); const U = (label, key, min, max, step) => uvb.append(field(label, slider(C, { get: () => uv[key] ?? (key.startsWith('scale') ? 1 : 0), set: (v) => { uv[key] = v; upd(); }, min, max, step, label, commit: 'Texture UV' })));
    U('Scale U', 'scaleU', 0.05, 20, 0.05); U('Scale V', 'scaleV', 0.05, 20, 0.05); U('Offset U', 'offsetU', -1, 1, 0.01); U('Offset V', 'offsetV', -1, 1, 0.01); U('Rotation', 'rotation', -180, 180, 1);
    uvb.append(field('Wrap', select(C, { get: () => uv.wrap || 'repeat', set: (v) => { uv.wrap = v; upd(); }, options: [['repeat', 'Repeat'], ['mirror', 'Mirror'], ['clamp', 'Clamp']], label: 'Wrap' })));
    const animBtns = h('div', { class: 'gv-btnrow' }, ...[['offset', 'Key offset'], ['scale', 'Key scale'], ['rotation', 'Key rotation']].map(([k, l]) => btn(l, () => app.toggleKey(tpath(k)), { title: 'Add or remove a keyframe for texture ' + k })));
    return h('details', { class: 'gv-tex' }, h('summary', null, h('span', null, SLOT_LABELS[slot]), h('span', { class: 'gv-sum-a' }, btn('Remove', (e) => { e.preventDefault(); delete spec.maps[slot]; doc.touch(['material']); app.commit('Remove texture'); }, { title: 'Remove texture' }))), h('div', { class: 'gv-body' }, field('Pattern', kindSel, { wide: true }), body, h('h5', { class: 'gv-sub' }, 'UV transform'), uvb, animBtns));
  }

  /* ---------- modifiers ---------- */
  function modifiersSection(n) {
    n.modifiers = n.modifiers || []; const list = h('div', { class: 'gv-mods' }); const body = [];
    if (!n.modifiers.length) body.push(note('Modifiers change the shape without altering the original. Add one from Effects in the left panel.'));
    n.modifiers.forEach((m, i) => list.append(modifierCard(n, m, i))); body.push(list);
    const w = app.engine.sync.warnings.get(n.id); if (w) body.push(note(w, 'warn'));
    return section(C, 'Modifiers', body, { id: 'mods', count: n.modifiers.length || null });
  }
  function modifierCard(n, m, i) {
    const def = MODIFIERS[m.type]; const touch = () => doc.touch(['modifiers'], [n.id]); const mv = (d) => { const j = i + d; if (j < 0 || j >= n.modifiers.length) return; [n.modifiers[i], n.modifiers[j]] = [n.modifiers[j], n.modifiers[i]]; touch(); app.commit('Reorder modifier'); };
    const head = h('div', { class: 'gv-modhead' }, check(C, { get: () => m.enabled, set: (v) => { m.enabled = v; touch(); }, label: 'Enable ' + def.label, commit: 'Toggle modifier' }), h('strong', null, def.label), h('span', { class: 'gv-grow' }),
      btn('↑', () => mv(-1), { title: 'Move up (applies earlier)', aria: 'Move modifier up', disabled: i === 0 }), btn('↓', () => mv(1), { title: 'Move down', aria: 'Move modifier down', disabled: i === n.modifiers.length - 1 }), btn('⧉', () => { n.modifiers.splice(i + 1, 0, { ...clone(m), id: uid('m') }); touch(); app.commit('Duplicate modifier'); }, { title: 'Duplicate', aria: 'Duplicate modifier' }), btn('↺', () => { resetModifier(m); touch(); app.commit('Reset modifier'); }, { title: 'Reset to defaults', aria: 'Reset modifier' }), btn('✕', () => { n.modifiers.splice(i, 1); touch(); app.commit('Remove modifier'); }, { title: 'Remove', aria: 'Remove modifier' }));
    const g = h('div', { class: 'gv-cols' }); const ipath = 'n:' + n.id + ':mod.' + m.id + '.intensity';
    g.append(fieldK('Intensity', slider(C, { get: () => m.intensity, set: (v, p) => { m.intensity = v; if (p) app.syncTrack(p); touch(); }, min: 0, max: 1, step: 0.01, label: 'Intensity', commit: 'Modifier', path: ipath }), ipath));
    for (const f of def.fields) {
      if (f.type === 'select') g.append(field(f.label, select(C, { get: () => m.params[f.k], set: (v) => { m.params[f.k] = v; touch(); }, options: f.options.map((o) => [o, o.toUpperCase?.() === o || o.length < 3 ? o.toUpperCase() : o[0].toUpperCase() + o.slice(1)]), label: f.label, commit: 'Modifier' })));
      else if (f.type === 'bool') g.append(field(f.label, check(C, { get: () => m.params[f.k], set: (v) => { m.params[f.k] = v; touch(); }, label: f.label, commit: 'Modifier' })));
      else if (f.type === 'color') g.append(field(f.label, color(C, { get: () => m.params[f.k], set: (v) => { m.params[f.k] = v; touch(); }, label: f.label, commit: 'Modifier' })));
      else g.append(field(f.label, slider(C, { get: () => m.params[f.k], set: (v) => { m.params[f.k] = f.int ? Math.round(v) : v; touch(); }, min: f.min, max: f.max, step: f.step, dec: f.int ? 0 : 2, label: f.label, commit: 'Modifier' })));
    }
    const tag = isGenerator(m.type) ? 'Generator' : isStructure(m.type) ? 'Structure' : 'Geometry';
    return h('div', { class: 'gv-mod', dataset: { off: m.enabled ? '0' : '1' } }, head, h('div', { class: 'gv-modbody' }, h('span', { class: 'gv-tag' }, tag), g));
  }

  /* ---------- light ---------- */
  function lightSection(n) {
    const L = n.light; const g = h('div', { class: 'gv-cols' }); const touch = () => doc.touch(['light'], [n.id]); const ip = 'n:' + n.id + ':light.intensity'; const cp = 'n:' + n.id + ':light.color';
    g.append(field('Type', select(C, { get: () => L.type, set: (v) => { L.type = v; if (v === 'directional' || v === 'spot') L.targetDistance = L.targetDistance || 6; touch(); doc.touch(['structure']); }, options: LIGHT_TYPES, label: 'Light type', commit: 'Light type' })));
    g.append(fieldK('Color', color(C, { get: () => L.color, set: (v, p) => { L.color = v; if (p) app.syncTrack(p); touch(); }, label: 'Color', commit: 'Light', path: cp }), cp));
    if (L.type === 'hemisphere') g.append(field('Ground color', color(C, { get: () => L.groundColor, set: (v) => { L.groundColor = v; touch(); }, label: 'Ground color', commit: 'Light' })));
    g.append(fieldK('Intensity', slider(C, { get: () => L.intensity, set: (v, p) => { L.intensity = v; if (p) app.syncTrack(p); touch(); }, min: 0, max: L.type === 'point' || L.type === 'spot' ? 400 : 20, step: 0.05, label: 'Intensity', commit: 'Light', path: ip }), ip));
    if (L.type === 'point' || L.type === 'spot') { g.append(field('Range (0 = infinite)', slider(C, { get: () => L.distance, set: (v) => { L.distance = v; touch(); }, min: 0, max: 100, step: 0.5, dec: 1, label: 'Range', commit: 'Light' })), field('Falloff', slider(C, { get: () => L.decay, set: (v) => { L.decay = v; touch(); }, min: 0, max: 4, step: 0.1, dec: 1, label: 'Falloff', commit: 'Light' }))); }
    if (L.type === 'spot') g.append(field('Cone angle', slider(C, { get: () => L.angle, set: (v) => { L.angle = v; touch(); }, min: 5, max: 89, step: 1, dec: 0, unit: '°', label: 'Cone angle', commit: 'Light' })), field('Softness', slider(C, { get: () => L.penumbra, set: (v) => { L.penumbra = v; touch(); }, min: 0, max: 1, step: 0.01, label: 'Softness', commit: 'Light' })));
    const body = [g];
    if (L.type === 'directional' || L.type === 'point' || L.type === 'spot') {
      const s = h('div', { class: 'gv-cols' }); s.append(field('Casts shadow', check(C, { get: () => L.castShadow, set: (v) => { L.castShadow = v; touch(); }, label: 'Casts shadow', commit: 'Light' })));
      if (L.castShadow) { s.append(field('Shadow softness', slider(C, { get: () => L.shadowSoft, set: (v) => { L.shadowSoft = v; touch(); }, min: 0, max: 8, step: 0.1, dec: 1, label: 'Shadow softness', commit: 'Light' })), field('Shadow bias', slider(C, { get: () => L.shadowBias, set: (v) => { L.shadowBias = v; touch(); }, min: -0.005, max: 0.005, step: 0.0001, dec: 4, label: 'Shadow bias', commit: 'Light' })), field('Shadow detail', select(C, { get: () => String(L.shadowRes), set: (v) => { L.shadowRes = +v; touch(); }, options: [[512, '512'], [1024, '1024'], [2048, '2048']], label: 'Shadow detail', commit: 'Light' }))); if (app.engine.profileName === 'economy') s.append(note('Shadows are off in the Economy profile. They are included in exports.', 'warn')); }
      body.push(s);
    }
    if (L.type !== 'ambient' && L.type !== 'hemisphere') body.push(note('Move and rotate the light with the gizmo. Directional and spot lights aim along their forward arrow.'));
    return section(C, 'Light', body, { id: 'light' });
  }

  /* ---------- imported model + animation ---------- */
  function modelSection(n) {
    const a = D().assets[n.src.asset]; if (!a) return section(C, 'Imported model', [note('Asset information is missing.', 'warn')], { id: 'model' });
    const rows = [h('p', { class: 'gv-note' }, a.name + ' · ' + (a.stats ? a.stats.triangles.toLocaleString() + ' triangles · ' + a.stats.meshes + ' meshes · ' + a.stats.materials + ' materials' : ''))];
    if (a.missing?.length) rows.push(note('Missing files: ' + a.missing.join(', ') + '. Use Relink in Assets.', 'warn'));
    return section(C, 'Imported model', rows, { id: 'model' });
  }
  function animationSection(n) {
    const body = []; const a = D().anim; const asset = n.type === 'model' ? D().assets[n.src.asset] : null;
    const presets = Object.entries(ANIM_PRESETS).filter(([, p]) => p.needs === 'none' || (p.needs === 'node') || (p.needs === 'mesh' && n.type === 'mesh') || (p.needs === 'light' && n.type === 'light'));
    const sel = h('select', { class: 'gv-select', 'aria-label': 'Animation preset' }, h('option', { value: '' }, 'Apply preset…'), presets.map(([k, p]) => h('option', { value: k }, p.label)));
    sel.onchange = () => { if (!sel.value) return; try { applyPreset(doc, sel.value, n.id); doc.touch(['anim']); app.commit('Animation preset'); app.announce('Preset applied. Press play to preview.'); } catch (e) { app.notice(e.message, 'error'); } sel.value = ''; };
    body.push(field('Preset', sel, { wide: true }), note('Use the ◇ buttons next to values to set keyframes at the current time. Playback is paused until you press play.'));
    if (asset?.clips?.length) { body.push(h('h4', { class: 'gv-sub' }, 'Imported animation clips')); for (const c of asset.clips) { const on = (a.clips || []).find((x) => x.node === n.id && x.clip === c.index); body.push(h('div', { class: 'gv-cliprow' }, h('span', null, c.name + ' · ' + c.duration.toFixed(1) + 's'), btn(on ? 'Remove' : 'Add to timeline', () => { if (on) a.clips = a.clips.filter((x) => x !== on); else { (a.clips ||= []).push({ id: uid('c'), node: n.id, clip: c.index, name: c.name, offset: 0, speed: 1, loop: true, enabled: true }); if (c.duration > a.duration) a.duration = Math.min(60, Math.ceil(c.duration)); } doc.touch(['anim']); app.commit('Clip'); app.engine.syncMixers(); app.engine.applyTime(); }))); } }
    return section(C, 'Animation', body, { id: 'anim', open: false });
  }

  /* ---------- scene sections ---------- */
  function environmentSection(open) {
    const e = D().env; const bg = e.background; const t = () => doc.touch(['env']); const g = h('div', { class: 'gv-cols' }); const hd = Object.values(D().assets).filter((a) => a.type === 'hdri');
    g.append(field('Environment', select(C, { get: () => e.type, set: (v) => { e.type = v; if (v === 'hdri' && !e.hdri && hd[0]) e.hdri = hd[0].id; t(); }, options: [['studio', 'Studio'], ['softbox', 'Softbox'], ['sky', 'Sky'], ['neon', 'Neon'], ['mono', 'Monochrome'], ...(hd.length ? [['hdri', 'Imported HDRI']] : []), ['none', 'None']], label: 'Environment', commit: 'Environment' })));
    if (e.type === 'hdri') g.append(field('HDRI', select(C, { get: () => e.hdri || '', set: (v) => { e.hdri = v; app.engine.sync.envKey = null; t(); }, options: hd.map((a) => [a.id, a.name]), label: 'HDRI', commit: 'Environment' })));
    g.append(field('Reflection strength', slider(C, { get: () => e.intensity, set: (v) => { e.intensity = v; t(); }, min: 0, max: 4, step: 0.05, label: 'Environment strength', commit: 'Environment' })), field('Rotation', slider(C, { get: () => e.rotation, set: (v) => { e.rotation = v; t(); }, min: 0, max: 360, step: 1, dec: 0, unit: '°', label: 'Environment rotation', commit: 'Environment' })));
    if (bg.mode === 'environment') g.append(field('Background blur', slider(C, { get: () => e.blur, set: (v) => { e.blur = v; t(); }, min: 0, max: 1, step: 0.01, label: 'Background blur', commit: 'Environment' })));
    g.append(field('Background', select(C, { get: () => bg.mode, set: (v) => { bg.mode = v; t(); }, options: [['solid', 'Solid color'], ['gradient', 'Gradient'], ['environment', 'Environment'], ['transparent', 'Transparent']], label: 'Background', commit: 'Background' })));
    if (bg.mode === 'solid' || bg.mode === 'gradient') g.append(field(bg.mode === 'gradient' ? 'Top color' : 'Color', color(C, { get: () => bg.color, set: (v) => { bg.color = v; t(); }, label: 'Background color', commit: 'Background' })));
    if (bg.mode === 'gradient') g.append(field('Bottom color', color(C, { get: () => bg.color2, set: (v) => { bg.color2 = v; t(); }, label: 'Gradient bottom color', commit: 'Background' })), field('Angle', slider(C, { get: () => bg.angle, set: (v) => { bg.angle = v; t(); }, min: 0, max: 360, step: 1, dec: 0, unit: '°', label: 'Gradient angle', commit: 'Background' })));
    g.append(field('Tone mapping', select(C, { get: () => e.toneMapping, set: (v) => { e.toneMapping = v; t(); }, options: [['aces', 'Filmic'], ['neutral', 'Neutral'], ['reinhard', 'Reinhard'], ['linear', 'Linear'], ['none', 'None']], label: 'Tone mapping', commit: 'Tone mapping' })), field('Exposure', slider(C, { get: () => e.exposure, set: (v) => { e.exposure = v; t(); }, min: 0.1, max: 4, step: 0.05, label: 'Exposure', commit: 'Exposure' })));
    const gr = e.ground; const gg = h('div', { class: 'gv-cols' }); gg.append(field('Ground', check(C, { get: () => gr.on, set: (v) => { gr.on = v; t(); }, label: 'Ground plane', commit: 'Ground' })));
    if (gr.on) { gg.append(field('Type', select(C, { get: () => gr.mode, set: (v) => { gr.mode = v; t(); }, options: [['solid', 'Solid'], ['shadow', 'Shadow only']], label: 'Ground type', commit: 'Ground' })), field('Height', slider(C, { get: () => gr.y, set: (v) => { gr.y = v; t(); }, min: -5, max: 5, step: 0.01, label: 'Ground height', commit: 'Ground' })));
      if (gr.mode === 'solid') gg.append(field('Color', color(C, { get: () => gr.color, set: (v) => { gr.color = v; t(); }, label: 'Ground color', commit: 'Ground' })), field('Roughness', slider(C, { get: () => gr.roughness, set: (v) => { gr.roughness = v; t(); }, min: 0, max: 1, step: 0.01, label: 'Ground roughness', commit: 'Ground' })));
      gg.append(field('Contact shadow', check(C, { get: () => gr.contact, set: (v) => { gr.contact = v; t(); }, label: 'Contact shadow', commit: 'Ground' }))); if (gr.contact) gg.append(field('Contact strength', slider(C, { get: () => gr.contactOpacity, set: (v) => { gr.contactOpacity = v; t(); }, min: 0, max: 1, step: 0.01, label: 'Contact strength', commit: 'Ground' }))); }
    const fg = e.fog; const fgd = h('div', { class: 'gv-cols' }); fgd.append(field('Fog', check(C, { get: () => fg.on, set: (v) => { fg.on = v; t(); }, label: 'Fog', commit: 'Fog' })));
    if (fg.on) fgd.append(field('Color', color(C, { get: () => fg.color, set: (v) => { fg.color = v; t(); }, label: 'Fog color', commit: 'Fog' })), field('Near', slider(C, { get: () => fg.near, set: (v) => { fg.near = v; t(); }, min: 0, max: 100, step: 0.5, dec: 1, label: 'Fog near', commit: 'Fog' })), field('Far', slider(C, { get: () => fg.far, set: (v) => { fg.far = v; t(); }, min: 1, max: 300, step: 1, dec: 0, label: 'Fog far', commit: 'Fog' })));
    const lights = Object.values(D().nodes).filter((n) => n.type === 'light'); const ll = lights.length ? h('div', { class: 'gv-lightlist' }, lights.map((n) => btn(n.name, () => app.select(n.id), { title: 'Select ' + n.name }))) : note('No lights. Add one from the Add menu or choose a lighting preset.');
    return section(C, 'Environment & lighting', [g, h('h4', { class: 'gv-sub' }, 'Ground'), gg, h('h4', { class: 'gv-sub' }, 'Fog'), fgd, h('h4', { class: 'gv-sub' }, 'Lights'), ll], { id: 'env', open });
  }
  function cameraSection(open) {
    const c = D().camera; const t = () => doc.touch(['camera']); const g = h('div', { class: 'gv-cols' }); const ps = (k) => 'cam:' + k;
    g.append(field('Projection', seg(C, { get: () => c.type, set: (v) => { c.type = v; t(); }, options: [['perspective', 'Perspective'], ['orthographic', 'Orthographic']], label: 'Projection', commit: 'Camera' }), { wide: true }));
    if (c.type === 'perspective') { g.append(fieldK('Field of view', slider(C, { get: () => c.fov, set: (v, p) => { c.fov = v; if (p) app.syncTrack(p); t(); }, min: 8, max: 120, step: 0.5, dec: 1, unit: '°', label: 'Field of view', commit: 'Camera', path: ps('fov') }), ps('fov')), field('Focal length', slider(C, { get: () => fovToFocal(c.fov), set: (v) => { c.fov = focalToFov(v); t(); }, min: 10, max: 200, step: 1, dec: 0, unit: 'mm', label: 'Focal length', commit: 'Camera' }))); }
    else g.append(field('Zoom', slider(C, { get: () => c.orthoScale, set: (v) => { c.orthoScale = v; t(); }, min: 0.1, max: 40, step: 0.05, label: 'Orthographic size', commit: 'Camera' })));
    g.append(field('Near', num(C, { get: () => c.near, set: (v) => { c.near = Math.max(0.001, v); t(); }, step: 0.01, dec: 3, label: 'Near', commit: 'Camera' })), field('Far', num(C, { get: () => c.far, set: (v) => { c.far = Math.max(c.near + 1, v); t(); }, step: 10, dec: 0, label: 'Far', commit: 'Camera' })));
    const pos = fieldK('Position', vec3(C, { get: () => c.position, set: (v, p) => { c.position = v; if (p) app.syncTrack(p); t(); }, step: 0.1, commit: 'Camera', path: ps('position') }), ps('position'));
    const tgt = fieldK('Look at', vec3(C, { get: () => c.target, set: (v, p) => { c.target = v; if (p) app.syncTrack(p); t(); }, step: 0.1, commit: 'Camera', path: ps('target') }), ps('target'));
    const rot = field('Rotation', vec3(C, { get: () => cameraRotation(c), set: (v) => { setCameraRotation(c, v); t(); }, step: 1, dec: 1, unit: '°', commit: 'Camera' }));
    const views = h('div', { class: 'gv-views' }, ...D().views.map((v) => h('div', { class: 'gv-viewrow' }, btn(v.name, () => { Object.assign(c, clone(v.camera)); t(); app.commit('Camera view'); }, { title: 'Restore this camera view' }), btn('✕', () => { D().views = D().views.filter((x) => x !== v); doc.touch(['meta']); app.commit('Delete view'); }, { title: 'Delete view', aria: 'Delete saved view ' + v.name }))));
    const acts = h('div', { class: 'gv-btnrow' }, btn('Save view', () => { saveView(doc, ''); app.commit('Save view'); }), btn('Frame selection', () => app.frameSel()), btn('Frame all', () => app.frameAll()));
    return section(C, 'Camera', [g, pos, tgt, rot, acts, views], { id: 'camera', open });
  }
  function compositionSection(open) {
    const c = D().comp; const t = () => doc.touch(['comp']); const g = h('div', { class: 'gv-cols' });
    g.append(field('Aspect ratio', select(C, { get: () => c.ratio, set: (v) => { if (v !== 'custom') setRatio(c, v); t(); }, options: [...Object.keys(RATIOS).map((k) => [k, k]), ['custom', 'Custom']], label: 'Aspect ratio', commit: 'Composition' })),
      field('Preset size', select(C, { get: () => '', set: (v) => { if (v) { const s = SOCIAL[v]; setSize(c, s[0], s[1]); t(); } }, options: [['', 'Choose…'], ...Object.keys(SOCIAL).map((k) => [k, k + ' · ' + SOCIAL[k].join('×')])], label: 'Social size', commit: 'Composition' })),
      field('Width', num(C, { get: () => c.width, set: (v) => { setSize(c, v, c.height); t(); }, step: 10, dec: 0, min: 16, max: 8192, unit: 'px', label: 'Width', commit: 'Composition' })), field('Height', num(C, { get: () => c.height, set: (v) => { setSize(c, c.width, v); t(); }, step: 10, dec: 0, min: 16, max: 8192, unit: 'px', label: 'Height', commit: 'Composition' })));
    const gd = h('div', { class: 'gv-cols' }, ...[['frame', 'Camera frame'], ['thirds', 'Thirds'], ['center', 'Center'], ['safe', 'Safe area']].map(([k, l]) => field(l, check(C, { get: () => c.guides[k], set: (v) => { c.guides[k] = v; t(); }, label: l, commit: 'Guides' }))));
    return section(C, 'Composition', [g, h('h4', { class: 'gv-sub' }, 'Guides (never exported)'), gd, note('The framed area in the viewport is exactly what exports. Set the background to Transparent for transparent PNG.')], { id: 'comp', open });
  }
  function effectsSection(open) {
    const stack = D().post.stack; const list = h('div', { class: 'gv-mods' }); const body = [];
    if (!stack.length) body.push(note('Image effects run on the final render in order. Add one from Effects in the left panel.'));
    stack.forEach((s, i) => list.append(postCard(s, i))); body.push(list);
    if (app.engine.skipped?.length) body.push(note(app.engine.skipped.length + ' effect(s) are skipped in the Economy preview. Exports always include every enabled effect.', 'warn'));
    return section(C, 'Image effects', body, { id: 'post', open, count: stack.length || null });
  }
  function postCard(s, i) {
    const def = POST_EFFECTS[s.type]; const stack = D().post.stack; const t = () => doc.touch(['post']); const mv = (d) => { const j = i + d; if (j < 0 || j >= stack.length) return; [stack[i], stack[j]] = [stack[j], stack[i]]; t(); app.commit('Reorder effect'); };
    const head = h('div', { class: 'gv-modhead' }, check(C, { get: () => s.enabled, set: (v) => { s.enabled = v; t(); }, label: 'Enable ' + def.label, commit: 'Toggle effect' }), h('strong', null, def.label), h('span', { class: 'gv-grow' }),
      btn('↑', () => mv(-1), { title: 'Move up', aria: 'Move effect up', disabled: i === 0 }), btn('↓', () => mv(1), { title: 'Move down', aria: 'Move effect down', disabled: i === stack.length - 1 }), btn('⧉', () => { stack.splice(i + 1, 0, { ...clone(s), id: uid('fx') }); t(); app.commit('Duplicate effect'); }, { title: 'Duplicate', aria: 'Duplicate effect' }), btn('↺', () => { s.params = newPostItem(s.type).params; s.enabled = true; t(); app.commit('Reset effect'); }, { title: 'Reset', aria: 'Reset effect' }), btn('✕', () => { stack.splice(i, 1); t(); app.commit('Remove effect'); }, { title: 'Remove', aria: 'Remove effect' }));
    const g = h('div', { class: 'gv-cols' });
    for (const p of def.params) { if (p.type === 'color') g.append(field(p.label, color(C, { get: () => s.params[p.k], set: (v) => { s.params[p.k] = v; t(); }, label: p.label, commit: 'Effect' }))); else if (p.type === 'lab-look') { const looks = app.opts.labfxLooks?.() || []; g.append(field(p.label, select(C, { get: () => s.params[p.k] || (looks[0]?.[0] ?? ''), set: (v) => { s.params[p.k] = v; t(); }, options: looks.length ? looks : [['', 'No looks available']], label: p.label, commit: 'Effect' }))); } else g.append(field(p.label, slider(C, { get: () => s.params[p.k] ?? p.def, set: (v) => { s.params[p.k] = v; t(); }, min: p.min, max: p.max, step: p.step, dec: p.step >= 1 ? 0 : p.step >= 0.1 ? 1 : 3, label: p.label, commit: 'Effect' }))); }
    return h('div', { class: 'gv-mod', dataset: { off: s.enabled ? '0' : '1' } }, head, h('div', { class: 'gv-modbody' }, g));
  }
  function exportSection() {
    const kinds = h('div', { class: 'gv-btnrow' }, ...Object.entries(PRESET_KINDS).map(([k, l]) => btn(l, () => app.exportPreset(k), { title: 'Save a ' + l.toLowerCase() + ' preset file' })));
    return section(C, 'Export', [h('div', { class: 'gv-btnrow' }, btn('Export…', () => app.exportDialog(), { variant: 'primary', title: 'PNG, JPG, WEBP, video, GIF, 3D files, scene package' }), btn('Quick PNG', () => app.runExport('png'), { title: 'Export a PNG now using the saved settings' })), h('h4', { class: 'gv-sub' }, 'Save presets'), kinds, note('Helpers, gizmos, outlines, grid and guides are never included in exports.')], { id: 'export', open: false });
  }
  void grid; void tile; void setKey;
  return P;
}
