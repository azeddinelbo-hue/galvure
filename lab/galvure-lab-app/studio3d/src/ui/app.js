/* 3D Studio workspace: layout, shared operations, shortcuts, import/export flows. Panels live in left.js, inspector.js and timeline.js. */
import { Engine, webglSupport } from '../engine.js';
import { Doc } from '../doc.js';
import { newNode } from '../schema.js';
import { PRIMITIVES, defaultParams } from '../geometry.js';
import { MATERIAL_PRESETS, specFromPreset, specFromThreeMaterial } from '../materials.js';
import { defaultProcedural } from '../textures.js';
import { defaultModifier } from '../modifiers.js';
import { newPostItem } from '../post.js';
import { makeLight, LIGHTING_PRESETS, applyLightingPreset, SCENE_PRESETS, LIGHT_TYPES } from '../lighting.js';
import { setKey, findTrack, removeKey, hasKeyAt, snapTime } from '../anim.js';
import { VIEWS, VIEW_LABELS } from '../camera.js';
import { AssetStore, importFiles, restoreAssets, SUPPORTED_TEXT } from '../importer.js';
import { runExport, FORMATS, exportWarnings, makePreset, presetBlob, parsePreset, fileName, ExportCancelled } from '../export.js';
import { PROFILES, PROFILE_ORDER } from '../profiles.js';
import { clone, fmtCount, DEG, uid } from '../util.js';
import { Vector3, Matrix4, Quaternion } from 'three';
import { worldMatrix } from '../doc.js';
import { h, clear, btn, menu, dialog, note, seg, select, field } from './dom.js';
import { buildLeft } from './left.js';
import { buildInspector } from './inspector.js';
import { buildTimeline } from './timeline.js';

export class StudioApp {
  constructor(root, opts = {}) {
    this.root = root; this.opts = opts; this.doc = opts.doc || new Doc(); this.store = opts.store || new AssetStore(); this.openState = new Map(); this.panels = []; this._target = null; this.disposed = false;
    root.classList.add('gv3d'); clear(root); this.listeners = []; this.progress = null; this.abort = null;
    this.build();
    this.engine = new Engine({ host: this.viewHost, doc: this.doc, io: opts.io, font: opts.font, labfx: opts.labfx, logo: opts.logo, forceNoWebGL: opts.forceNoWebGL });
    this.engine.on('selection', () => this.schedule(['selection'])); this.engine.on('notice', (m) => this.notice(m)); this.engine.on('status', (s) => this.status(s));
    this.engine.on('time', () => this.schedule(['time'])); this.engine.on('play', () => this.schedule(['time', 'play'])); this.engine.on('stats', () => this.updateStats()); this.engine.on('layout', () => this.layoutOverlay());
    this.engine.on('camera', () => this.schedule(['camera'])); this.engine.on('drag', () => this.schedule(['transform'])); this.engine.on('profile', () => this.schedule(['prefs']));
    this.engine.on('rendered', () => { this.rendered = true; });
    this.offDoc = this.doc.on('change', (e) => { this.schedule([...e.kinds]); if (!e.kinds.has('camera-live') || true) opts.onChange?.(e); });
    this.offHist = this.doc.on('history', () => { this.schedule(['history']); opts.onHistory?.(); });
    this.panels.forEach((p) => p.build?.()); this.refreshAll(); this.layoutOverlay();
    if (this.engine.failed) this.showFallback(this.engine.failed); this.bindInput();
    this.updateStats(); this.updateProfileUI();
  }

  /* ---------- shared control context ---------- */
  bind(fn) { this._target?.binders.push(fn); }
  precision() { return this.doc.data.prefs.precision ?? 3; }
  commit(label) { this.doc.commit(label); }
  afterSet() {}
  keyState(path) { const a = this.doc.data.anim; const t = findTrack(a, path); return { has: !!t, on: !!t && hasKeyAt(a, path, snapTime(this.engine.time, a.fps)) }; }
  currentValue(path) {
    const d = this.doc.data; const p = path.split(':'); const n = p[0] === 'n' ? d.nodes[p[1]] : null;
    if (p[0] === 'n') { const k = p[2]; if (k === 'position' || k === 'rotation' || k === 'scale') return [...n[k]]; if (k === 'light.intensity') return n.light.intensity; if (k === 'light.color') return hexTo01(n.light.color); const m = /^mod\.(.+)\.intensity$/.exec(k); if (m) return n.modifiers.find((x) => x.id === m[1])?.intensity ?? 1; }
    if (p[0] === 'm') { const m = d.materials[p[1]]; const k = p[2]; return k === 'color' || k === 'emissive' ? hexTo01(m.params[k]) : m.params[k]; }
    if (p[0] === 't') { const m = d.materials[p[1]]; const uv = m.maps?.[p[2]]?.uv || {}; const k = p[3]; return k === 'offset' ? [uv.offsetU ?? 0, uv.offsetV ?? 0] : k === 'scale' ? [uv.scaleU ?? 1, uv.scaleV ?? 1] : uv.rotation ?? 0; }
    if (p[0] === 'cam') { const c = d.camera; return p[1] === 'fov' ? c.fov : [...c[p[1]]]; }
    return 0;
  }
  toggleKey(path) {
    const a = this.doc.data.anim; const t = snapTime(this.engine.time, a.fps); const tr = findTrack(a, path);
    if (tr && hasKeyAt(a, path, t)) { const i = tr.keys.findIndex((k) => Math.abs(k.t - t) < 0.5 / a.fps); removeKey(a, path, i); } else setKey(a, path, t, this.currentValue(path));
    this.doc.touch(['anim']); this.commit('Keyframe'); this.engine.applyTime();
  }
  /* Called by controls after a value changes: keeps existing keyframe tracks in step with the edited value. */
  syncTrack(path) { if (!path) return; const a = this.doc.data.anim; if (findTrack(a, path) || this.doc.data.prefs.autoKey) { setKey(a, path, snapTime(this.engine.time, a.fps), this.currentValue(path)); this.doc.touch(['anim']); } }

  /* ---------- layout ---------- */
  build() {
    const r = this.root;
    this.toolbar = h('div', { class: 'gv-toolbar', role: 'toolbar', 'aria-label': '3D tools' });
    this.leftEl = h('aside', { class: 'gv-left', 'aria-label': 'Scene and libraries' });
    this.viewHost = h('div', { class: 'gv-viewhost' }); this.overlay = h('div', { class: 'gv-overlay', 'aria-hidden': 'false' });
    this.center = h('div', { class: 'gv-center' }, this.viewHost, this.overlay);
    this.rightEl = h('aside', { class: 'gv-right', 'aria-label': 'Inspector' }); this.bottomEl = h('section', { class: 'gv-bottom', 'aria-label': 'Timeline' });
    this.live = h('div', { class: 'gv-live', role: 'status', 'aria-live': 'polite' }); this.toasts = h('div', { class: 'gv-toasts' });
    r.append(this.toolbar, this.leftEl, this.center, this.rightEl, this.bottomEl, this.live, this.toasts);
    this.buildOverlay(); this.buildToolbar();
    this.left = buildLeft(this); this.inspector = buildInspector(this); this.timeline = buildTimeline(this);
    for (const p of [this.left, this.inspector, this.timeline]) { p.binders = []; this.panels.push(p); }
    this.leftEl.append(this.left.el); this.rightEl.append(this.inspector.el); this.bottomEl.append(this.timeline.el);
  }
  buildOverlay() {
    this.frameEl = h('div', { class: 'gv-frame' }); this.guides = h('div', { class: 'gv-guides' }); this.frameEl.append(this.guides);
    this.stats = h('div', { class: 'gv-stats', 'aria-label': 'Scene statistics' }); this.chip = h('div', { class: 'gv-chip', hidden: true, role: 'status' });
    this.dropHint = h('div', { class: 'gv-drop', hidden: true }, h('div', null, h('strong', null, 'Drop to import'), h('span', null, SUPPORTED_TEXT)));
    this.emptyEl = h('div', { class: 'gv-empty-hint' }, h('strong', null, 'Start your 3D scene'), h('span', null, 'Add a shape, pick a scene preset, or drop a model, texture or SVG here.'), h('div', { class: 'gv-btnrow' }, btn('Add cube', () => this.addPrimitive('box'), { variant: 'primary' }), btn('Scene presets', () => { this.openState.set('scenes', true); this.left.el.querySelector('details:nth-of-type(7)')?.setAttribute('open', ''); this.left.el.querySelector('details:nth-of-type(7)')?.scrollIntoView({ block: 'nearest' }); }), btn('Import', () => this.pickFiles())));
    this.overlay.append(this.frameEl, this.stats, this.chip, this.dropHint, this.emptyEl);
  }
  layoutOverlay() {
    const v = this.engine.viewport; if (!v || !this.engine.renderer) return; const f = v.frame; const s = this.frameEl.style; s.left = f.x + 'px'; s.top = f.y + 'px'; s.width = f.w + 'px'; s.height = f.h + 'px';
    const c = this.doc.data.comp; this.frameEl.dataset.on = c.guides.frame ? '1' : '0'; this.frameEl.dataset.safe = c.guides.safe ? '1' : '0'; this.frameEl.dataset.transparent = this.doc.data.env.background.mode === 'transparent' ? '1' : '0';
    this.center.dataset.transparent = this.frameEl.dataset.transparent;
    clear(this.guides); const mk = (cls, st) => this.guides.append(h('i', { class: cls, style: st }));
    if (c.guides.thirds) { mk('gv-gl v', { left: '33.333%' }); mk('gv-gl v', { left: '66.666%' }); mk('gv-gl h', { top: '33.333%' }); mk('gv-gl h', { top: '66.666%' }); }
    if (c.guides.center) { mk('gv-gl v', { left: '50%' }); mk('gv-gl h', { top: '50%' }); }
    if (c.guides.safe) mk('gv-safe', { inset: '8%' });
    this.frameEl.dataset.size = c.width + ' × ' + c.height;
  }
  updateStats() {
    const e = this.engine; if (!e.renderer) { this.stats.textContent = ''; return; } const s = e.sync.stats; const p = this.engine.profile;
    this.stats.textContent = fmtCount(s.triangles) + ' tris · ' + s.meshes + ' meshes' + (e.stats.fps ? ' · ' + e.stats.fps + ' fps' : '') + ' · ' + p.label;
    const sk = e.skipped; const warns = [...e.sync.warnings.values()];
    this.chip.hidden = !(sk.length || warns.length || e.sync.missingAssets.size);
    if (!this.chip.hidden) { const m = []; if (sk.length) m.push(sk.length + ' effect' + (sk.length > 1 ? 's' : '') + ' skipped in preview (Economy). Exports include them.'); if (warns.length) m.push(warns[0]); if (e.sync.missingAssets.size) m.push('Some imported files are missing. See Assets.'); this.chip.textContent = m.join(' · '); }
  }
  status(s) {
    if (s.kind === 'lost') this.showChipMsg(s.message); else if (s.kind === 'restored') this.showChipMsg(s.message, 2500); else if (s.kind === 'unavailable') this.showFallback(s.message);
  }
  showChipMsg(m, ms = 0) { this.chip.hidden = false; this.chip.textContent = m; clearTimeout(this._chipT); if (ms) this._chipT = setTimeout(() => this.updateStats(), ms); }
  showFallback(msg) {
    if (this.fallbackEl) return; this.root.classList.add('gv-nogl');
    this.fallbackEl = h('div', { class: 'gv-fallback', role: 'alert' }, h('h3', null, '3D preview is not available'), h('p', null, msg), h('p', null, 'You can still organise the scene, edit properties and export a scene package or presets. To render, open this project in a browser with WebGL enabled, or turn on hardware acceleration.'),
      btn('Try again', () => location.reload(), { variant: 'primary' }));
    this.center.append(this.fallbackEl);
  }
  notice(msg, kind = 'info') { const t = h('div', { class: 'gv-toast ' + kind, role: kind === 'error' ? 'alert' : 'status' }, h('span', null, msg), btn('×', () => t.remove(), { title: 'Dismiss', aria: 'Dismiss message' })); this.toasts.append(t); while (this.toasts.children.length > 4) this.toasts.firstChild.remove(); if (kind !== 'error') setTimeout(() => t.remove(), 7000); }
  announce(m) { this.live.textContent = ''; setTimeout(() => { this.live.textContent = m; }, 30); }

  /* ---------- toolbar ---------- */
  buildToolbar() {
    const t = this.toolbar; const pr = () => this.doc.data.prefs; this.toolBtns = {};
    const tool = (id, label, key, title) => { const b = btn(label, () => this.setTool(id), { title: title + ' (' + key + ')', aria: title, pressed: false }); b.dataset.tool = id; this.toolBtns[id] = b; return b; };
    const group = (...k) => h('div', { class: 'gv-tg' }, ...k);
    this.addBtn = btn('Add ▾', () => this.addMenu(this.addBtn), { title: 'Add an object' });
    this.spaceBtn = btn('World', () => { pr().space = pr().space === 'world' ? 'local' : 'world'; this.doc.touch(['prefs']); this.engine.refreshGizmo(); this.syncToolbar(); }, { title: 'Transform space: world or local' });
    this.snapBtn = btn('Snap', () => { pr().snap.on = !pr().snap.on; this.doc.touch(['prefs']); this.engine.refreshGizmo(); this.syncToolbar(); }, { title: 'Snap to grid / angle / scale steps', pressed: false });
    this.snapSet = btn('⚙', (e) => this.snapDialog(e.currentTarget), { title: 'Snap settings', aria: 'Snap settings' });
    this.viewBtn = btn('View ▾', () => this.viewMenu(this.viewBtn), { title: 'Camera views and framing' });
    this.undoBtn = btn('Undo', () => this.undo(), { title: 'Undo (Ctrl+Z)' }); this.redoBtn = btn('Redo', () => this.redo(), { title: 'Redo (Ctrl+Shift+Z)' });
    this.importBtn = btn('Import', () => this.pickFiles(), { title: 'Import models, textures, environments or SVG' }); this.exportBtn = btn('Export', () => this.exportDialog(), { title: 'Export images, animation, 3D files or presets', variant: 'primary' }); this.importBtn.classList.add('gv-tb-io'); this.exportBtn.classList.add('gv-tb-io');
    this.profileSel = h('select', { class: 'gv-select gv-profile', 'aria-label': 'Quality profile', title: 'Quality profile' }, PROFILE_ORDER.map((k) => h('option', { value: k }, PROFILES[k].label)));
    this.profileSel.onchange = () => { pr().profile = this.profileSel.value; this.doc.touch(['prefs']); this.syncToolbar(); this.notice(PROFILES[this.profileSel.value].hint); };
    this.viewToggles = h('div', { class: 'gv-tg' }, ...[['grid', 'Grid'], ['axes', 'Axes'], ['helpers', 'Light icons'], ['outline', 'Outline'], ['orient', 'Orientation']].map(([k, l]) => { const b = btn(l, () => { pr()[k] = !pr()[k]; this.doc.touch(['prefs']); this.syncToolbar(); }, { title: 'Show or hide ' + l.toLowerCase(), pressed: true }); b.dataset.pref = k; return b; }));
    t.append(this.addBtn, group(tool('select', 'Select', 'Q', 'Select'), tool('move', 'Move', 'W', 'Move'), tool('rotate', 'Rotate', 'E', 'Rotate'), tool('scale', 'Scale', 'R', 'Scale')), group(this.spaceBtn, this.snapBtn, this.snapSet), this.viewBtn, group(this.undoBtn, this.redoBtn), h('span', { class: 'gv-grow' }), this.viewToggles, this.profileSel, this.importBtn, this.exportBtn);
    this.syncToolbar();
  }
  syncToolbar() {
    const p = this.doc.data.prefs; for (const [k, b] of Object.entries(this.toolBtns)) b.setAttribute('aria-pressed', String(p.tool === k));
    this.spaceBtn.textContent = p.space === 'local' ? 'Local' : 'World'; this.snapBtn.setAttribute('aria-pressed', String(p.snap.on));
    for (const b of this.viewToggles.children) b.setAttribute('aria-pressed', String(!!p[b.dataset.pref])); this.profileSel.value = p.profile;
    this.undoBtn.disabled = !this.doc.canUndo; this.redoBtn.disabled = !this.doc.canRedo;
  }
  updateProfileUI() { this.syncToolbar(); }
  setTool(t) { this.doc.data.prefs.tool = t; this.engine.refreshGizmo(); this.syncToolbar(); this.announce(t + ' tool'); }
  undo() { if (this.doc.undo()) this.announce('Undone'); } redo() { if (this.doc.redo()) this.announce('Redone'); }
  snapDialog(anchor) {
    const sn = this.doc.data.prefs.snap; const body = h('div', { class: 'gv-form' }); const mk = (label, key, step, unit) => { const i = h('input', { type: 'number', value: sn[key], step, min: step / 10, class: 'gv-text', 'aria-label': label }); i.onchange = () => { sn[key] = Math.max(step / 10, parseFloat(i.value) || sn[key]); this.doc.touch(['prefs']); this.engine.refreshGizmo(); }; return field(label + ' (' + unit + ')', i); };
    body.append(mk('Move step', 'move', 0.05, 'units'), mk('Rotate step', 'rotate', 1, '°'), mk('Scale step', 'scale', 0.01, '×'));
    const m = menu(anchor, [{ heading: 'Snap steps' }]); m.el.append(body); m.el.style.minWidth = '220px'; body.querySelector('input')?.focus();
  }
  addMenu(anchor) {
    const items = [{ heading: 'Geometry' }, ...Object.entries(PRIMITIVES).filter(([k]) => k !== 'svg' && k !== 'text').map(([k, v]) => ({ label: v.label, run: () => this.addPrimitive(k) })), { label: 'Extruded text…', run: () => this.addPrimitive('text') }, { label: 'Extruded SVG…', run: () => this.pickFiles('.svg') }, '-', { heading: 'Light' }, ...LIGHT_TYPES.map(([k, l]) => ({ label: l, run: () => this.addLight(k) })), '-', { label: 'Empty group', run: () => this.addGroup() }];
    menu(anchor, items);
  }
  viewMenu(anchor) {
    const c = this.doc.data.camera; const items = [{ heading: 'Camera' }, { label: c.type === 'perspective' ? 'Switch to orthographic' : 'Switch to perspective', run: () => { this.engine.setCameraState({ type: c.type === 'perspective' ? 'orthographic' : 'perspective' }); this.doc.commit('Camera type'); } }, '-',
      ...Object.keys(VIEWS).map((v) => ({ label: VIEW_LABELS[v], run: () => this.engine.setView(v) })), '-', { label: 'Frame selection', hint: 'F', run: () => this.frameSel() }, { label: 'Frame all', hint: 'Shift+F', run: () => this.frameAll() }];
    menu(anchor, items);
  }
  frameSel() { if (!this.engine.frameSelection()) this.notice('Nothing to frame yet.'); } frameAll() { if (!this.engine.frame(null)) this.notice('The scene is empty.'); }

  /* ---------- scheduling ---------- */
  schedule(kinds) {
    for (const k of kinds) (this._pending ||= new Set()).add(k); if (this._raf) return;
    this._raf = requestAnimationFrame(() => { this._raf = 0; const k = this._pending; this._pending = null; if (!this.disposed) this.refresh(k); });
  }
  refresh(kinds) {
    this.syncToolbar(); this.emptyEl.hidden = this.doc.data.nodes.root.children.length > 0; if (kinds.has('prefs') || kinds.has('all') || kinds.has('comp') || kinds.has('env')) this.layoutOverlay();
    for (const p of this.panels) { this._target = p; p.update?.(kinds); }
    this._target = null; this.updateStats();
  }
  refreshAll() { this.refresh(new Set(['all', 'selection', 'structure'])); }

  /* ---------- operations ---------- */
  sel() { return this.engine.selection; }
  node(id) { return this.doc.node(id); }
  select(ids) { this.engine.setSelection([].concat(ids)); }
  addNode(node, label) { const n = this.doc.addNode(node, 'root'); this.doc.touch(['structure']); this.commit(label); this.select(n.id); return n; }
  addPrimitive(type) {
    if (type === 'text' || type === 'svg') { if (type === 'svg') return this.pickFiles('.svg'); }
    const mat = this.doc.addMaterial(specFromPreset('matte')); const ext = this.sizeOf(type);
    const n = newNode('mesh', { name: PRIMITIVES[type].label, geometry: { type, params: defaultParams(type), ...(type === 'text' ? { text: 'GALVURE', font: 'Archivo-700' } : {}) }, material: mat, modifiers: [], position: [0, ext, 0], castShadow: true });
    n.rest = { position: [...n.position], rotation: [0, 0, 0], scale: [1, 1, 1] }; const node = this.addNode(n, 'Add ' + PRIMITIVES[type].label); if (this.doc.data.nodes.root.children.length === 1) this.engine.frame([node.id]); return node;
  }
  sizeOf(type) { const p = defaultParams(type); const v = p.height ?? p.radius ?? p.width ?? 1; return type === 'plane' || type === 'circle' || type === 'ring' ? 0 : (type === 'sphere' || type.endsWith('hedron') ? p.radius : v / 2); }
  addGroup() { const n = this.addNode(newNode('group', { name: 'Group' }), 'Add group'); return n; }
  addLight(type) { const n = makeLight(type, {}, type === 'ambient' || type === 'hemisphere' ? [0, 3, 0] : [3, 4, 3]); return this.addNode(n, 'Add light'); }
  duplicate() { const ids = this.engine.editable(); if (!ids.length) return; const copies = this.doc.duplicate(ids); this.doc.touch(['structure']); this.commit('Duplicate'); this.select(copies); }
  remove() { const ids = this.engine.editable(); if (!ids.length) return; const names = ids.length === 1 ? this.node(ids[0]).name : ids.length + ' objects'; this.doc.remove(ids); this.doc.gcMaterials(); this.doc.touch(['structure']); this.commit('Delete'); this.select([]); this.announce('Deleted ' + names + '. Undo restores it.'); }
  group() { const ids = this.engine.editable(); if (ids.length < 1) return; const g = this.doc.group(ids); if (g) { this.doc.touch(['structure']); this.commit('Group'); this.select(g); } }
  ungroup() { const ids = this.sel().filter((i) => this.node(i)?.type === 'group'); if (!ids.length) { this.notice('Select a group to ungroup.'); return; } const kids = []; for (const id of ids) kids.push(...(this.doc.ungroup(id) || [])); this.doc.touch(['structure']); this.commit('Ungroup'); this.select(kids); }
  setVisible(id, v) { const n = this.node(id); if (!n) return; this.doc.set(id, { visible: v }, ['transform']); this.commit(v ? 'Show' : 'Hide'); }
  setLocked(id, v) { const n = this.node(id); if (!n) return; this.doc.set(id, { locked: v }, ['meta']); this.commit(v ? 'Lock' : 'Unlock'); this.engine.refreshGizmo(); }
  isolate() { const e = this.engine; if (e.sync.isolated) { e.sync.isolated = null; this.notice('Isolation off.'); } else { const ids = this.sel(); if (!ids.length) { this.notice('Select an object to isolate.'); return; } e.sync.isolated = new Set(ids); this.notice('Isolating selection. Use Isolate again to show everything.'); } e.sync.syncVisibility(); e.invalidate(); this.schedule(['structure']); }
  resetTransform() { const ids = this.engine.editable(); if (!ids.length) return; this.doc.resetTransform(ids); this.doc.touch(['transform'], ids); this.commit('Reset transform'); }
  moveWorld(ids, delta) {
    for (const id of ids) { const n = this.node(id); const w = worldMatrix(this.doc.data, id); w.premultiply(new Matrix4().makeTranslation(delta.x, delta.y, delta.z)); const pm = this.engine.parentContent(id).invert(); const local = pm.multiply(w); const p = new Vector3(); local.decompose(p, new Quaternion(), new Vector3()); n.position = [p.x, p.y, p.z]; }
    this.doc.touch(['transform'], ids);
  }
  centerSel() { const ids = this.engine.editable(); if (!ids.length) return; const b = this.engine.boundsOf(ids); if (b.isEmpty()) return; const c = b.getCenter(new Vector3()); this.moveWorld(ids, new Vector3(-c.x, -b.min.y, -c.z)); this.commit('Center on ground'); }
  setPivot(mode) {
    const id = this.sel()[0]; if (!id) return; const n = this.node(id); const b = this.engine.boundsOf([id]); if (b.isEmpty()) { this.notice('This object has no geometry to base a pivot on.'); return; }
    const c = b.getCenter(new Vector3()); const wp = mode === 'center' ? c : mode === 'base' ? new Vector3(c.x, b.min.y, c.z) : new Vector3().setFromMatrixPosition(worldMatrix(this.doc.data, id));
    const content = this.engine.parentContent(id).invert().clone(); void content; const m = worldMatrix(this.doc.data, id); const p = n.pivot || [0, 0, 0]; m.multiply(new Matrix4().makeTranslation(-p[0], -p[1], -p[2])); const local = wp.clone().applyMatrix4(m.invert());
    this.doc.setPivot(id, [local.x, local.y, local.z]); this.doc.touch(['transform']); this.commit('Set pivot');
  }
  /* material helpers */
  ensureMaterial(nodeId) {
    const n = this.node(nodeId); if (n.material && this.doc.data.materials[n.material]) return n.material; const e = this.engine.sync.entries.get(nodeId); const orig = e?.origMat; const spec = orig ? { ...specFromThreeMaterial(Array.isArray(orig) ? orig[0] : orig) } : specFromPreset('matte');
    const id = this.doc.addMaterial(spec); n.material = id; return id;
  }
  meshTargets() { return this.doc.meshesUnder(this.sel()); }
  assignPreset(presetId) {
    const ids = this.meshTargets(); if (!ids.length) { this.notice('Select an object first, then choose a material.'); return; }
    const spec = specFromPreset(presetId); const mid = this.doc.addMaterial(spec); for (const id of ids) this.doc.set(id, { material: mid }, ['material']); this.doc.gcMaterials(); this.doc.touch(['material']); this.commit('Material: ' + MATERIAL_PRESETS[presetId].label);
  }
  assignProcedural(kind, slot = 'map') {
    const ids = this.meshTargets(); if (!ids.length) { this.notice('Select an object first, then choose a texture.'); return; }
    const done = new Set(); for (const id of ids) { const mid = this.ensureMaterial(id); if (done.has(mid)) continue; done.add(mid); const m = this.doc.data.materials[mid]; m.maps = m.maps || {}; m.maps[slot] = defaultProcedural(kind); }
    this.doc.touch(['material']); this.commit('Texture: ' + kind);
  }
  addModifier(type) { const ids = this.meshTargets(); if (!ids.length) { this.notice('Select a mesh first to add an effect.'); return; } for (const id of ids) { const n = this.node(id); n.modifiers = n.modifiers || []; n.modifiers.push(defaultModifier(type)); } this.doc.touch(['modifiers'], ids); this.commit('Add modifier'); }
  addPost(type) { this.doc.data.post.stack.push(newPostItem(type)); this.doc.touch(['post']); this.commit('Add effect'); }
  applyLighting(id) { applyLightingPreset(this.doc, id); this.doc.touch(['structure', 'env']); this.commit('Lighting: ' + LIGHTING_PRESETS[id].label); }
  async applyScene(id) {
    const p = SCENE_PRESETS[id]; const has = this.doc.data.nodes.root.children.length > 0;
    if (has && !(await this.confirm('Replace the scene?', 'The "' + p.label + '" preset replaces the objects in this scene. You can undo this.', 'Replace'))) return;
    const d = this.doc; const kill = d.data.nodes.root.children.filter((c) => d.node(c).type !== 'light'); if (kill.length) d.remove(kill);
    applyLightingPreset(d, p.lighting); const ids = [];
    for (const [type, o] of p.objects) { const mat = d.addMaterial(specFromPreset(o.material || 'matte')); const params = { ...defaultParams(type), ...(o.params || {}) }; const n = newNode('mesh', { name: o.name, geometry: { type, params }, material: mat, modifiers: [], position: [...o.pos], castShadow: true }); n.rest = { position: [...n.position], rotation: [0, 0, 0], scale: [1, 1, 1] }; ids.push(d.addNode(n, 'root').id); }
    if (p.ground) { d.data.env.ground.on = true; d.data.env.ground.mode = 'shadow'; d.data.env.ground.contact = true; } if (p.bg) d.data.env.background = { ...d.data.env.background, mode: 'solid', color: p.bg, color2: p.bg };
    d.gcMaterials(); d.touch(['all']); this.commit('Scene: ' + p.label); this.engine.frame(null); this.select(ids);
  }
  confirm(title, text, action = 'OK') {
    return new Promise((res) => { const d = dialog(title, h('p', null, text), [btn('Cancel', () => { d.close(); res(false); }), btn(action, () => { d.close(); res(true); }, { variant: 'primary' })]); this.root.append(d); d.addEventListener('cancel', () => res(false)); d.showModal(); });
  }

  /* ---------- import ---------- */
  pickFiles(accept) {
    const i = h('input', { type: 'file', multiple: true, accept: accept || '.glb,.gltf,.obj,.mtl,.fbx,.stl,.ply,.dae,.svg,.png,.jpg,.jpeg,.webp,.hdr,.exr,.bin,.blend', hidden: true }); this.root.append(i);
    i.onchange = () => { const f = [...i.files]; i.remove(); if (f.length) this.importFiles(f); }; i.addEventListener('cancel', () => i.remove()); i.click();
  }
  async importFiles(files) {
    this.abort = new AbortController(); this.showProgress('Importing', 0, () => this.abort.abort());
    try {
      const res = await importFiles({ engine: this.engine, store: this.store, signal: this.abort.signal, onProgress: (f, l) => this.showProgress(l, f, () => this.abort.abort()) }, files);
      this.hideProgress(); if (res.ids.length) { const nodeIds = res.ids.filter((i) => this.doc.node(i)); if (nodeIds.length) { this.select(nodeIds); this.engine.frame(nodeIds); } }
      this.importReport(res); this.schedule(['assets', 'structure']);
    } catch (e) { this.hideProgress(); this.notice('Import failed: ' + (e.message || e), 'error'); }
  }
  importReport(res) {
    if (res.imported.length && !res.errors.length && !res.warnings.length) { this.notice('Imported ' + res.imported.join(', ')); return; }
    const body = h('div', { class: 'gv-report' });
    if (res.imported.length) body.append(h('p', null, h('strong', null, 'Imported: '), res.imported.join(', ')));
    if (res.errors.length) body.append(h('h3', null, 'Could not import'), h('ul', null, res.errors.map((e) => h('li', { class: 'err' }, e))));
    if (res.warnings.length) body.append(h('h3', null, 'Notes'), h('ul', null, res.warnings.map((e) => h('li', null, e))));
    const d = dialog(res.errors.length && !res.imported.length ? 'Import problem' : 'Import finished', body, [btn('Close', () => d.close(), { variant: 'primary' })]); this.root.append(d); d.showModal();
  }
  showProgress(label, f, cancel) {
    if (!this.progress) { this.progress = h('div', { class: 'gv-progress', role: 'status' }, h('span', { class: 'gv-pl' }), h('progress', { max: 1, value: 0 }), btn('Cancel', () => this._cancel?.(), { title: 'Cancel' })); this.center.append(this.progress); }
    this._cancel = cancel; this.progress.firstChild.textContent = label; this.progress.querySelector('progress').value = Math.max(0.02, f);
  }
  hideProgress() { this.progress?.remove(); this.progress = null; this._cancel = null; }

  /* ---------- export ---------- */
  exportDialog() {
    const d = this.doc.data; const ex = d.export; const body = h('div', { class: 'gv-form gv-export' }); const warnEl = h('div', { class: 'gv-warns' });
    const fmtSel = h('select', { class: 'gv-select', 'aria-label': 'Format' }); const groups = {}; for (const [k, f] of Object.entries(FORMATS)) (groups[f.group] ||= []).push([k, f]);
    for (const [g, list] of Object.entries(groups)) fmtSel.append(h('optgroup', { label: g }, list.map(([k, f]) => h('option', { value: k }, f.label)))); fmtSel.value = FORMATS[ex.format] ? ex.format : 'png';
    const opt = (label, el) => field(label, el); const tr = h('input', { type: 'checkbox', checked: ex.transparent, class: 'gv-check' }); const scale = h('select', { class: 'gv-select' }, [0.5, 1, 2, 3, 4].map((s) => h('option', { value: s }, s + '×'))); scale.value = ex.scale;
    const bg = h('select', { class: 'gv-select' }, h('option', { value: 'scene' }, 'Scene background'), h('option', { value: 'color' }, 'Solid color')); bg.value = ex.background; const col = h('input', { type: 'color', value: ex.backgroundColor, class: 'gv-color' });
    const aa = h('select', { class: 'gv-select' }, h('option', { value: 'standard' }, 'Standard'), h('option', { value: 'high' }, 'High (supersampled)')); aa.value = ex.aa; const q = h('input', { type: 'range', min: 0.5, max: 1, step: 0.01, value: ex.quality, class: 'gv-range' });
    const fps = h('select', { class: 'gv-select' }, [12, 15, 24, 30, 60].map((s) => h('option', { value: s }, s + ' fps'))); fps.value = ex.fps; const dur = h('input', { type: 'number', min: 0.5, max: 60, step: 0.5, value: ex.duration || d.anim.duration, class: 'gv-text' });
    const anim = h('input', { type: 'checkbox', checked: ex.animations, class: 'gv-check' }); const sizeLine = h('p', { class: 'gv-note' });
    const rows = { alpha: [opt('Transparent background', tr)], bg: [opt('Background', bg), opt('Color', col)], size: [opt('Size multiplier', scale)], aa: [opt('Anti-aliasing', aa)], q: [opt('Quality', q)], fps: [opt('Frame rate', fps), opt('Duration (s)', dur)], anim: [opt('Include transform animation', anim)] };
    const all = Object.values(rows).flat(); const show = (keys) => { all.forEach((r) => { r.hidden = true; }); keys.forEach((k) => rows[k].forEach((r) => { r.hidden = false; })); };
    const refresh = () => {
      const f = FORMATS[fmtSel.value]; const keys = f.model ? (fmtSel.value === 'glb' || fmtSel.value === 'gltf' ? ['anim'] : []) : f.data ? [] : f.anim ? ['bg', 'size', 'aa', 'fps', ...(f.alpha ? ['alpha'] : [])] : ['size', 'aa', 'bg', ...(f.alpha ? ['alpha'] : []), ...(fmtSel.value === 'jpg' || fmtSel.value === 'webp' ? ['q'] : [])]; show(keys);
      const c = d.comp; const s = parseFloat(scale.value); sizeLine.textContent = f.model || f.data ? '' : 'Output ' + Math.round(c.width * s) + ' × ' + Math.round(c.height * s) + ' px. Change the size in Composition.';
      clear(warnEl); for (const w of exportWarnings(this.engine, fmtSel.value)) warnEl.append(h('p', { class: 'gv-note warn' }, w));
    };
    body.append(opt('Format', fmtSel), ...all, sizeLine, warnEl); fmtSel.onchange = refresh; scale.onchange = refresh; refresh();
    const go = btn('Export', async () => {
      Object.assign(ex, { format: fmtSel.value, transparent: tr.checked, scale: parseFloat(scale.value), background: bg.value, backgroundColor: col.value, aa: aa.value, quality: parseFloat(q.value), fps: parseInt(fps.value, 10), duration: parseFloat(dur.value) || d.anim.duration, animations: anim.checked });
      d.export.width = d.comp.width; d.export.height = d.comp.height; dlg.close(); await this.runExport(fmtSel.value);
    }, { variant: 'primary' });
    const dlg = dialog('Export', body, [btn('Cancel', () => dlg.close()), go]); this.root.append(dlg); dlg.showModal();
  }
  async runExport(fmt) {
    if (this.exporting) return; this.exporting = true; this.abort = new AbortController(); this.root.classList.add('gv-exporting'); this.showProgress('Exporting', 0, () => this.abort.abort());
    try {
      const r = await runExport({ engine: this.engine, store: this.store, signal: this.abort.signal, gifEncode: this.opts.gifEncode, onProgress: (f, l) => this.showProgress(l, f, () => this.abort.abort()) }, fmt);
      this.download(r.blob, r.name); this.hideProgress(); this.notice('Saved ' + r.name + (r.width ? ' (' + r.width + '×' + r.height + ')' : ''));
      if (r.warnings.length) this.warnDialog('Export notes', r.warnings);
    } catch (e) { this.hideProgress(); if (e instanceof ExportCancelled || e.cancelled) this.notice('Export cancelled.'); else this.notice('Export failed: ' + (e.message || e), 'error'); }
    finally { this.exporting = false; this.abort = null; this.root.classList.remove('gv-exporting'); this.engine.invalidate(); }
  }
  warnDialog(title, list) { const d = dialog(title, h('ul', { class: 'gv-report' }, list.map((w) => h('li', null, w))), [btn('Close', () => d.close(), { variant: 'primary' })]); this.root.append(d); d.showModal(); }
  download(blob, name) { const a = h('a', { href: URL.createObjectURL(blob), download: name }); this.root.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  exportPreset(kind) {
    try { const mid = this.sel().length ? this.node(this.meshTargets()[0] || this.sel()[0])?.material : null; const p = makePreset(this.doc, kind, mid); this.download(presetBlob(p), fileName(this.doc, 'json', '-' + kind + '-preset')); this.notice('Preset saved.'); } catch (e) { this.notice(e.message, 'error'); }
  }
  async importPresetFile(file) {
    try {
      const p = parsePreset(await file.text()); const d = this.doc;
      if (p.preset === 'material') { const id = d.addMaterial(p.data); const ids = this.meshTargets(); for (const n of ids) d.set(n, { material: id }, ['material']); d.touch(['material']); this.commit('Import material preset'); }
      else if (p.preset === 'texture') { this.assignProcedural(p.data.kind, 'map'); const m = this.meshTargets().map((i) => this.node(i).material).filter(Boolean)[0]; if (m) { d.data.materials[m].maps.map = p.data; d.touch(['material']); this.commit('Import texture preset'); } }
      else if (p.preset === 'effects') { d.data.post.stack = clone(p.data).map((s) => ({ ...s, id: uid('fx') })); d.touch(['post']); this.commit('Import effects'); }
      else if (p.preset === 'scene') { const s = p.data; d.data.env = { ...d.data.env, ...clone(s.env) }; d.data.post.stack = clone(s.post || []); d.data.camera = { ...d.data.camera, ...clone(s.camera || {}) }; const old = Object.values(d.data.nodes).filter((n) => n.type === 'light').map((n) => n.id); if (old.length) d.remove(old); for (const l of s.lights || []) { const n = clone(l); n.id = uid('n'); n.children = []; n.parent = null; d.addNode(n, 'root'); } d.touch(['all']); this.commit('Import scene look'); }
      else throw new Error('Unknown preset type.'); this.notice('Imported preset “' + (p.name || p.preset) + '”.');
    } catch (e) { this.notice(e.message || String(e), 'error'); }
  }

  /* ---------- input ---------- */
  bindInput() {
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); this.listeners.push(() => t.removeEventListener(ev, fn, o)); };
    on(this.root, 'keydown', (e) => { this.onKey(e); if (!((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's')) e.stopPropagation(); });
    let depth = 0; const has = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
    on(this.root, 'dragenter', (e) => { if (!has(e)) return; depth++; this.dropHint.hidden = false; }); on(this.root, 'dragleave', (e) => { if (!has(e)) return; depth = Math.max(0, depth - 1); if (!depth) this.dropHint.hidden = true; });
    on(this.root, 'dragover', (e) => { if (has(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    on(this.root, 'drop', (e) => { if (!has(e)) return; e.preventDefault(); depth = 0; this.dropHint.hidden = true; const f = [...e.dataTransfer.files]; if (f.length) this.importFiles(f); });
  }
  onKey(e) {
    const tag = e.target.tagName; if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.target.isContentEditable) return; const mod = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); } else if (mod && k === 'y') { e.preventDefault(); this.redo(); } else if (mod && k === 'd') { e.preventDefault(); this.duplicate(); } else if (mod && k === 'g') { e.preventDefault(); e.shiftKey ? this.ungroup() : this.group(); }
    else if (mod && k === 'a') { e.preventDefault(); this.select(this.doc.data.nodes.root.children.filter((c) => !this.engine.isLockedChain(c))); }
    else if (k === 'delete' || k === 'backspace') { e.preventDefault(); this.remove(); } else if (!mod && k === 'q') this.setTool('select'); else if (!mod && k === 'w') this.setTool('move'); else if (!mod && k === 'e') this.setTool('rotate'); else if (!mod && k === 'r') this.setTool('scale');
    else if (!mod && k === 'f') { e.preventDefault(); e.shiftKey ? this.frameAll() : this.frameSel(); } else if (!mod && k === 'h') { for (const id of this.sel()) this.doc.set(id, { visible: this.node(id).visible === false }, ['transform']); this.commit('Visibility'); }
    else if (!mod && k === 'escape') this.select([]); else if (k === ' ' && !(tag === 'BUTTON')) { e.preventDefault(); this.engine.toggle(); }
    else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) && this.sel().length && this.engine.editable().length) { e.preventDefault(); const st = e.shiftKey ? 1 : this.doc.data.prefs.snap.on ? this.doc.data.prefs.snap.move : 0.1; const v = new Vector3(k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, 0, k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0); if (e.altKey) { v.set(0, k === 'arrowup' ? st : k === 'arrowdown' ? -st : 0, 0); } this.moveWorld(this.engine.editable(), v); this.commit('Nudge'); this.engine.refreshGizmo(); }
  }

  setActive(on) { this.engine.visible = on && !document.hidden; if (on) { this.engine.layout(); this.engine.invalidate(); this.refreshAll(); } else { cancelAnimationFrame(this.engine.raf); this.engine.raf = 0; this.engine.pause?.(); } }
  /* ---------- scene lifecycle ---------- */
  async loadDoc(raw) {
    const d = Doc.fromJSON(raw); this.doc.data = d.data; this.doc.resetHistory(); this.engine.sync.isolated = null; this.engine.selection = []; this.engine.sync.disposeAll(); this.engine.sync.envKey = null; this.engine.sync.tex.setSources({ imageFor: (id) => this.engine.images.get(id) || null, logo: () => this.opts.logo?.() || null });
    this.engine._lastProfile = null; this.engine.setTime(0, { silent: true }); this.engine.applyPrefs(); this.engine.sync.setQuality(this.engine.profileName); this.engine.sync.sync(new Set(['all'])); this.engine.layout(); this.engine.applyCamera();
    const missing = await restoreAssets({ engine: this.engine, store: this.store }); this.engine.syncMixers(); this.engine.refreshOutlines(); this.refreshAll();
    if (d.migrated) this.notice('This scene was saved by an older version and was updated. The original is untouched until you save.');
    if (missing.length) this.warnDialog('Some files are missing', ['These imported files are not stored in this browser: ' + missing.map((m) => m.name).join(', ') + '.', 'Their objects show as red outlines. Import the files again, or use Relink in Assets.', 'Everything else in the scene opened normally.']);
    return d;
  }
  dispose() {
    if (this.disposed) return; this.disposed = true; cancelAnimationFrame(this._raf); this.offDoc?.(); this.offHist?.(); this.listeners.forEach((f) => f()); this.engine.dispose(); clear(this.root); this.root.classList.remove('gv3d', 'gv-nogl');
  }
}
function hexTo01(hex) { const n = parseInt(String(hex).replace('#', ''), 16) || 0; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
void webglSupport; void seg; void select; void DEG;
