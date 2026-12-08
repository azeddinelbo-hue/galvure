/* Left panel: hierarchy and libraries (geometry, materials, textures, effects, lighting, scenes, assets). */
import { h, clear, btn, section, tile, grid, note, menu } from './dom.js';
import { PRIMITIVES, PRIMITIVE_ORDER } from '../geometry.js';
import { MATERIAL_PRESETS, MATERIAL_ORDER } from '../materials.js';
import { PROCEDURALS, PROCEDURAL_ORDER } from '../textures.js';
import { MODIFIERS, MODIFIER_GROUPS, MODIFIER_ORDER } from '../modifiers.js';
import { POST_EFFECTS, POST_ORDER } from '../post.js';
import { LIGHTING_PRESETS, SCENE_PRESETS, LIGHT_TYPES } from '../lighting.js';
import { fmtBytes } from '../util.js';
import { relinkModel } from '../importer.js';

const TYPE_GLYPH = { group: '▸', mesh: '◼', light: '☀', model: '◈' };

export function buildLeft(app) {
  const el = h('div', { class: 'gv-panel' }); const P = { el, binders: [], update, build };
  const doc = app.doc; let treeEl; let treeKey = ''; let assetsKey = ''; let assetsBox; const collapsed = new Set(); let dragId = null;

  function build() { render(); }
  function update(kinds) {
    if (kinds.has('all') || kinds.has('structure') || kinds.has('meta') || kinds.has('transform') && false) renderTree();
    if (kinds.has('selection') || kinds.has('all')) markSelection();
    if (kinds.has('assets') || kinds.has('all') || kinds.has('structure')) renderAssets();
    if (kinds.has('transform')) { const sig = treeSig(); if (sig !== treeKey) renderTree(); }
  }
  const treeSig = () => JSON.stringify(Object.values(doc.data.nodes).map((n) => [n.id, n.name, n.visible, n.locked, n.parent, n.children.length]));

  function render() {
    clear(el);
    const actions = h('div', { class: 'gv-acts', role: 'toolbar', 'aria-label': 'Object actions' },
      ...[['Duplicate', 'Duplicate (Ctrl+D)', () => app.duplicate()], ['Delete', 'Delete (Del)', () => app.remove()], ['Group', 'Group (Ctrl+G)', () => app.group()], ['Ungroup', 'Ungroup (Ctrl+Shift+G)', () => app.ungroup()], ['Isolate', 'Show only the selection', () => app.isolate()], ['Center', 'Center on the ground', () => app.centerSel()], ['Frame', 'Frame selection (F)', () => app.frameSel()], ['Reset', 'Reset transform', () => app.resetTransform()]].map(([l, t, f]) => btn(l, f, { title: t })));
    treeEl = h('div', { class: 'gv-tree', role: 'tree', 'aria-label': 'Scene hierarchy', tabIndex: 0 });
    treeEl.addEventListener('keydown', onTreeKey);
    el.append(section(app, 'Hierarchy', [actions, treeEl], { id: 'hier', count: Object.keys(doc.data.nodes).length - 1 }));
    el.append(section(app, 'Geometry', libGeometry(), { id: 'geo' }), section(app, 'Materials', libMaterials(), { id: 'mat', open: false }), section(app, 'Textures', libTextures(), { id: 'tex', open: false }), section(app, 'Effects', libEffects(), { id: 'fx', open: false }),
      section(app, 'Lighting', libLighting(), { id: 'light', open: false }), section(app, 'Scenes', libScenes(), { id: 'scenes', open: false }));
    assetsBox = h('div', { class: 'gv-assets' }); el.append(section(app, 'Assets', assetsBox, { id: 'assets', open: false })); renderTree(); renderAssets();
  }

  /* ---------- hierarchy ---------- */
  function renderTree() {
    if (!treeEl) return; treeKey = treeSig(); clear(treeEl); const nodes = doc.data.nodes; const row = (id, depth) => {
      const n = nodes[id]; const kids = n.children.length; const isCollapsed = collapsed.has(id); const sel = app.sel().includes(id);
      const r = h('div', { class: 'gv-row', role: 'treeitem', 'aria-level': depth + 1, 'aria-selected': String(sel), 'aria-expanded': kids ? String(!isCollapsed) : null, draggable: n.src?.idx ? null : true, dataset: { id }, style: { '--d': depth } });
      const tw = kids ? h('button', { type: 'button', class: 'gv-twist', 'aria-label': (isCollapsed ? 'Expand ' : 'Collapse ') + n.name, tabIndex: -1, onclick: (e) => { e.stopPropagation(); isCollapsed ? collapsed.delete(id) : collapsed.add(id); renderTree(); } }, isCollapsed ? '▸' : '▾') : h('span', { class: 'gv-twist' });
      const name = h('span', { class: 'gv-name', title: n.name }, n.name); name.ondblclick = (e) => { e.stopPropagation(); rename(id, name); };
      const warn = app.engine.sync.warnings.get(id); const vis = h('button', { type: 'button', class: 'gv-ico', tabIndex: -1, title: n.visible === false ? 'Show' : 'Hide', 'aria-label': (n.visible === false ? 'Show ' : 'Hide ') + n.name, 'aria-pressed': String(n.visible !== false), onclick: (e) => { e.stopPropagation(); app.setVisible(id, n.visible === false); } }, n.visible === false ? '○' : '●');
      const lock = h('button', { type: 'button', class: 'gv-ico', tabIndex: -1, title: n.locked ? 'Unlock' : 'Lock', 'aria-label': (n.locked ? 'Unlock ' : 'Lock ') + n.name, 'aria-pressed': String(!!n.locked), onclick: (e) => { e.stopPropagation(); app.setLocked(id, !n.locked); } }, n.locked ? '🔒︎' : '·');
      r.append(...[tw, h('span', { class: 'gv-glyph', 'aria-hidden': 'true' }, TYPE_GLYPH[n.type] || '◼'), name, warn ? h('span', { class: 'gv-warn', title: warn }, '!') : null, vis, lock].filter(Boolean));
      r.addEventListener('click', (e) => { if (e.shiftKey || e.metaKey || e.ctrlKey) app.engine.select(id, true); else app.select(id); });
      r.addEventListener('dragstart', (e) => { dragId = id; e.dataTransfer.setData('text/x-gv-node', id); e.dataTransfer.effectAllowed = 'move'; });
      r.addEventListener('dragend', () => { dragId = null; treeEl.querySelectorAll('.drop-before,.drop-after,.drop-in').forEach((x) => x.classList.remove('drop-before', 'drop-after', 'drop-in')); });
      r.addEventListener('dragover', (e) => { if (!dragId || dragId === id) return; e.preventDefault(); const b = r.getBoundingClientRect(); const y = (e.clientY - b.top) / b.height; r.classList.toggle('drop-before', y < 0.25); r.classList.toggle('drop-after', y > 0.75); r.classList.toggle('drop-in', y >= 0.25 && y <= 0.75 && (n.type === 'group' || n.type === 'model' && false)); });
      r.addEventListener('dragleave', () => r.classList.remove('drop-before', 'drop-after', 'drop-in'));
      r.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); const mode = r.classList.contains('drop-before') ? 'before' : r.classList.contains('drop-after') ? 'after' : 'in'; r.classList.remove('drop-before', 'drop-after', 'drop-in'); if (dragId) dropOn(dragId, id, mode); dragId = null; });
      treeEl.append(r); if (kids && !isCollapsed) for (const c of n.children) row(c, depth + 1);
    };
    for (const c of nodes.root.children) row(c, 0);
    if (!nodes.root.children.length) treeEl.append(note('The scene is empty. Add a shape from Geometry, or drop a model here.'));
    markSelection();
  }
  function dropOn(id, target, mode) {
    const t = doc.node(target); if (!t || id === target || doc.isAncestor(id, target)) return; const ids = app.sel().includes(id) ? doc.topmost(app.sel()) : [id];
    if (mode === 'in') { if (t.type !== 'group') { app.notice('Drop onto a group to put objects inside it, or between rows to reorder.'); return; } doc.reparent(ids, target); }
    else { const parent = t.parent || 'root'; const idx = doc.node(parent).children.indexOf(target) + (mode === 'after' ? 1 : 0); doc.reparent(ids, parent, idx); }
    doc.touch(['structure']); app.commit('Reorder');
  }
  function rename(id, nameEl) {
    const n = doc.node(id); const i = h('input', { class: 'gv-rename', value: n.name, 'aria-label': 'Rename', maxLength: 60 }); nameEl.replaceWith(i); i.focus(); i.select(); let done = false;
    const finish = (ok) => { if (done) return; done = true; if (ok && i.value.trim() && i.value !== n.name) { doc.rename(id, i.value.trim()); doc.touch(['meta']); app.commit('Rename'); } renderTree(); };
    i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') finish(true); else if (e.key === 'Escape') finish(false); }; i.onblur = () => finish(true);
  }
  function markSelection() { const s = new Set(app.sel()); treeEl?.querySelectorAll('.gv-row').forEach((r) => { const on = s.has(r.dataset.id); r.setAttribute('aria-selected', String(on)); r.classList.toggle('sel', on); }); }
  function onTreeKey(e) {
    const rows = [...treeEl.querySelectorAll('.gv-row')]; const cur = rows.findIndex((r) => r.classList.contains('sel')); const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); const i = Math.max(0, Math.min(rows.length - 1, (cur < 0 ? -1 : cur) + (k === 'ArrowDown' ? 1 : -1))); const r = rows[i]; if (r) { app.select(r.dataset.id); r.scrollIntoView({ block: 'nearest' }); } }
    else if (k === 'ArrowRight' || k === 'ArrowLeft') { const r = rows[cur]; if (!r) return; const id = r.dataset.id; if (doc.node(id).children.length) { k === 'ArrowLeft' ? collapsed.add(id) : collapsed.delete(id); renderTree(); } }
    else if (k === 'F2') { const r = rows[cur]; if (r) rename(r.dataset.id, r.querySelector('.gv-name')); } else if (k === 'Enter') { app.frameSel(); }
    else if (k === 'Delete') { app.remove(); } else if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'd') { e.preventDefault(); app.duplicate(); }
  }

  /* ---------- libraries ---------- */
  function libGeometry() {
    const g = grid(); for (const k of PRIMITIVE_ORDER) { const p = PRIMITIVES[k]; g.append(tile(p.label, { onClick: () => app.addPrimitive(k), title: 'Add ' + p.label, sub: k === 'svg' ? 'from file' : k === 'text' ? '' : '' })); }
    const L = grid(...LIGHT_TYPES.map(([k, l]) => tile(l + ' light', { onClick: () => app.addLight(k), title: 'Add a ' + l.toLowerCase() + ' light' })));
    return [note('Click to add at the center of the scene.'), g, h('h4', { class: 'gv-sub' }, 'Lights'), L, btn('Empty group', () => app.addGroup(), { title: 'Add an empty group to organise objects' })];
  }
  function libMaterials() {
    const out = [note('Applies to the selected objects. Imported materials stay until you change them.')]; const groups = {};
    for (const k of MATERIAL_ORDER) (groups[MATERIAL_PRESETS[k].group] ||= []).push(k);
    for (const [gname, list] of Object.entries(groups)) out.push(h('h4', { class: 'gv-sub' }, gname), grid(...list.map((k) => tile(MATERIAL_PRESETS[k].label, { onClick: () => app.assignPreset(k), swatch: swatchOf(k), title: 'Apply ' + MATERIAL_PRESETS[k].label }))));
    return out;
  }
  function swatchOf(k) { const p = MATERIAL_PRESETS[k].params; const c = p.emissive && p.emissive !== '#000000' && p.emissiveIntensity > 1 ? p.emissive : p.color; return p.metalness > 0.7 ? 'linear-gradient(135deg,' + c + ',#222 85%)' : p.transmission > 0.5 ? 'linear-gradient(135deg,rgba(255,255,255,.7),' + c + '55)' : c; }
  function libTextures() {
    const slot = h('select', { class: 'gv-select', 'aria-label': 'Apply texture to' }, [['map', 'Base color'], ['bumpMap', 'Bump'], ['roughnessMap', 'Roughness'], ['normalMap', 'Normal'], ['emissiveMap', 'Emissive'], ['alphaMap', 'Alpha']].map(([v, l]) => h('option', { value: v }, l)));
    return [h('div', { class: 'gv-row-inline' }, h('label', { class: 'gv-label' }, 'Apply to'), slot), grid(...PROCEDURAL_ORDER.filter((k) => !PROCEDURALS[k].needsImage).map((k) => tile(PROCEDURALS[k].label, { onClick: () => app.assignProcedural(k, slot.value), title: 'Generate a ' + PROCEDURALS[k].label.toLowerCase() + ' texture' }))),
      btn('Add image…', () => app.pickFiles('.png,.jpg,.jpeg,.webp'), { title: 'Import PNG, JPG or WEBP' })];
  }
  function libEffects() {
    const mods = []; for (const g of MODIFIER_GROUPS) mods.push(h('h4', { class: 'gv-sub' }, g), grid(...MODIFIER_ORDER.filter((k) => MODIFIERS[k].group === g).map((k) => tile(MODIFIERS[k].label, { onClick: () => app.addModifier(k), title: 'Add ' + MODIFIERS[k].label + ' to the selected mesh' }))));
    return [h('h4', { class: 'gv-sub first' }, 'Object modifiers (non-destructive)'), ...mods, h('h4', { class: 'gv-sub' }, 'Image effects'), grid(...POST_ORDER.map((k) => tile(POST_EFFECTS[k].label, { onClick: () => app.addPost(k), title: 'Add ' + POST_EFFECTS[k].label + ' to the final image' })))];
  }
  function libLighting() { return [note('Replaces the scene lights and environment.'), grid(...Object.entries(LIGHTING_PRESETS).map(([k, p]) => tile(p.label, { onClick: () => app.applyLighting(k), title: p.label })))]; }
  function libScenes() { return [note('Starting points with objects, materials and lights.'), grid(...Object.entries(SCENE_PRESETS).map(([k, p]) => tile(p.label, { onClick: () => app.applyScene(k), title: p.label })))]; }

  /* ---------- assets ---------- */
  function renderAssets() {
    if (!assetsBox) return; const a = Object.values(doc.data.assets); const sig = JSON.stringify(a.map((x) => [x.id, x.name, x.missing?.length])) + app.engine.sync.missingAssets.size; if (sig === assetsKey) return; assetsKey = sig; clear(assetsBox);
    assetsBox.append(btn('Import files…', () => app.pickFiles(), { title: 'Models, textures, environments, SVG', variant: 'primary' }), note('Everything stays on this device. You can also drop files onto the viewport.'));
    const presetIn = h('input', { type: 'file', accept: '.json', hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) app.importPresetFile(f); } });
    assetsBox.append(presetIn, btn('Import preset…', () => presetIn.click(), { title: 'Load a material, texture, effect or scene preset' }));
    if (!a.length) { assetsBox.append(note('No imported assets yet.')); return; }
    const list = h('ul', { class: 'gv-assetlist' });
    for (const x of a) {
      const miss = app.engine.sync.missingAssets.has(x.id) || (x.missing && x.missing.length); const uses = Object.values(doc.data.nodes).some((n) => n.src?.asset === x.id || n.geometry?.asset === x.id) || Object.values(doc.data.materials).some((m) => Object.values(m.maps || {}).some((t) => t.asset === x.id)) || doc.data.env.hdri === x.id;
      const li = h('li', null, h('div', { class: 'gv-a-main' }, h('strong', null, x.name), h('span', { class: 'gv-a-meta' }, x.type + ' · ' + fmtBytes(x.size || 0) + (x.stats ? ' · ' + x.stats.triangles.toLocaleString() + ' tris' : '') + (x.w ? ' · ' + x.w + '×' + x.h : ''))));
      if (miss) li.append(h('p', { class: 'gv-note warn' }, x.missing?.length ? 'Missing: ' + x.missing.join(', ') : 'File not found in this browser.'), btn('Relink…', () => relink(x), { title: 'Add the missing files' }));
      const acts = h('div', { class: 'gv-a-acts' });
      if (x.type === 'image') acts.append(btn('Use as base color', () => useImage(x), { title: 'Apply to the selected object’s base color' }));
      if (x.type === 'hdri') acts.append(btn('Use as environment', () => { doc.data.env.type = 'hdri'; doc.data.env.hdri = x.id; app.engine.sync.envKey = null; doc.touch(['env']); app.commit('Environment'); }));
      acts.append(btn(uses ? 'Remove (in use)' : 'Remove', () => removeAsset(x, uses), { title: 'Remove this asset' })); li.append(acts); list.append(li);
    }
    assetsBox.append(list);
  }
  function useImage(x) {
    const ids = app.meshTargets(); if (!ids.length) { app.notice('Select an object first.'); return; } const done = new Set(); for (const id of ids) { const mid = app.ensureMaterial(id); if (done.has(mid)) continue; done.add(mid); const m = doc.data.materials[mid]; m.maps = m.maps || {}; m.maps.map = { type: 'image', asset: x.id, intensity: 1, uv: { scaleU: 1, scaleV: 1, offsetU: 0, offsetV: 0, rotation: 0, wrap: 'repeat' } }; } doc.touch(['material']); app.commit('Image texture');
  }
  async function removeAsset(x, uses) {
    if (uses && !(await app.confirm('Remove “' + x.name + '”?', 'Objects that use it will be removed or lose the texture. You can undo this.', 'Remove'))) return;
    const gone = Object.values(doc.data.nodes).filter((n) => n.src?.asset === x.id && n.src.idx === 0).map((n) => n.id); if (gone.length) doc.remove(gone);
    for (const m of Object.values(doc.data.materials)) for (const [s, t] of Object.entries(m.maps || {})) if (t.asset === x.id) delete m.maps[s];
    if (doc.data.env.hdri === x.id) { doc.data.env.hdri = null; doc.data.env.type = 'studio'; }
    delete doc.data.assets[x.id]; app.engine.sync.dropAsset(x.id); app.engine.images.delete(x.id); app.engine.hdriTextures.delete(x.id); doc.touch(['all']); app.commit('Remove asset'); assetsKey = ''; renderAssets();
  }
  function relink(x) {
    const i = h('input', { type: 'file', multiple: true, hidden: true }); app.root.append(i);
    i.onchange = async () => { const f = [...i.files]; i.remove(); try { const r = await relinkModel({ engine: app.engine, store: app.store }, x.id, f); app.notice(r.missing.length ? 'Still missing: ' + r.missing.join(', ') : 'All files found.'); assetsKey = ''; renderAssets(); } catch (e) { app.notice(e.message || String(e), 'error'); } };
    i.click();
  }
  void menu;
  return P;
}
