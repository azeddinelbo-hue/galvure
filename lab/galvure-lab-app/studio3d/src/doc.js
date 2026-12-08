/* Scene document: node operations and undo/redo. The document is plain JSON; three.js objects are derived from it. */
import { Matrix4, Vector3, Euler, Quaternion } from 'three';
import { clone, uid, emitter, DEG } from './util.js';
import { newDoc, newNode, migrate, withDefaults, validate } from './schema.js';

const ROT = new Euler(); const Q = new Quaternion(); const V = new Vector3(); const S = new Vector3();

/* Local matrix of a node: T * R * S. Children live in the node's content space, which is offset by -pivot. */
export function localMatrix(n, m = new Matrix4()) {
  ROT.set(n.rotation[0] * DEG, n.rotation[1] * DEG, n.rotation[2] * DEG, 'XYZ');
  Q.setFromEuler(ROT); V.set(n.position[0], n.position[1], n.position[2]); S.set(n.scale[0], n.scale[1], n.scale[2]);
  return m.compose(V, Q, S);
}
export function worldMatrix(doc, id, m = new Matrix4()) {
  const chain = []; for (let n = doc.nodes[id]; n && n.id !== 'root'; n = doc.nodes[n.parent]) chain.push(n);
  m.identity(); const t = new Matrix4(); const lm = new Matrix4();
  for (let i = chain.length - 1; i >= 0; i--) {
    localMatrix(chain[i], lm); m.multiply(lm);
    const p = chain[i].pivot; if (i > 0 && p && (p[0] || p[1] || p[2])) m.multiply(t.makeTranslation(-p[0], -p[1], -p[2]));
  }
  return m;
}
/* Space of a parent's children: parent world * translate(-pivot). */
function contentMatrix(doc, parentId) {
  if (!parentId || parentId === 'root') return new Matrix4();
  const m = worldMatrix(doc, parentId); const p = doc.nodes[parentId].pivot || [0, 0, 0];
  return m.multiply(new Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
}
function setFromMatrix(n, m) {
  m.decompose(V, Q, S); ROT.setFromQuaternion(Q, 'XYZ');
  n.position = [V.x, V.y, V.z]; n.rotation = [ROT.x / DEG, ROT.y / DEG, ROT.z / DEG]; n.scale = [S.x, S.y, S.z];
}

export class Doc {
  constructor(data) {
    this.data = data ? withDefaults(data) : newDoc();
    this.ev = emitter();
    this.undoStack = []; this.redoStack = []; this.last = null; this.rev = 0; this.maxHistory = 120; this.last = this._snap();
  }
  static fromJSON(raw) { const { doc, migrated, from } = migrate(raw); const d = new Doc(doc); d.migrated = migrated; d.migratedFrom = from; return d; }
  toJSON() { return clone(this.data); }
  get nodes() { return this.data.nodes; }
  node(id) { return this.data.nodes[id]; }
  on(t, f) { return this.ev.on(t, f); }
  /* kinds: structure | transform | geometry | material | modifiers | light | env | camera | post | anim | comp | meta | all */
  touch(kinds = ['all'], ids = null) { this.rev++; this.data.meta.updated = Date.now(); this.ev.emit('change', { kinds: new Set([].concat(kinds)), ids }); }
  validate() { return validate(this.data); }

  /* ---------- history ---------- */
  /* History covers the scene content only. Camera, preferences and meta are view state and are kept across undo/redo. */
  _snap() { const { camera, prefs, meta, ...rest } = this.data; void camera; void prefs; void meta; return JSON.stringify(rest); }
  commit(label = 'Edit') {
    const now = this._snap();
    if (now === this.last) return false;
    this.undoStack.push({ label, json: this.last }); if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
    this.redoStack.length = 0; this.last = now; this.ev.emit('history', null); return true;
  }
  _restore(json) { const { camera, prefs, meta } = this.data; const d = JSON.parse(json); d.camera = camera; d.prefs = prefs; d.meta = meta; this.data = withDefaults(d); this.touch(['all']); this.last = this._snap(); this.ev.emit('history', null); }
  undo() { this.commit('Edit'); const e = this.undoStack.pop(); if (!e) return false; this.redoStack.push({ label: e.label, json: this.last }); this._restore(e.json); return true; }
  redo() { const e = this.redoStack.pop(); if (!e) return false; this.undoStack.push({ label: e.label, json: this.last }); this._restore(e.json); return true; }
  get canUndo() { return this.undoStack.length > 0 || this._snap() !== this.last; }
  get canRedo() { return this.redoStack.length > 0; }
  resetHistory() { this.undoStack.length = 0; this.redoStack.length = 0; this.last = this._snap(); this.ev.emit('history', null); }

  /* ---------- structure ---------- */
  uniqueName(base, excludeId) {
    const names = new Set(Object.values(this.data.nodes).filter((n) => n.id !== excludeId).map((n) => n.name));
    if (!names.has(base)) return base;
    const m = /^(.*?)(?: (\d+))?$/.exec(base); const stem = m[1]; let i = m[2] ? +m[2] + 1 : 2;
    while (names.has(stem + ' ' + i)) i++; return stem + ' ' + i;
  }
  addNode(node, parentId = 'root', index = null) {
    const parent = this.node(parentId); if (!parent) throw new Error('Unknown parent');
    node.parent = parentId; node.name = this.uniqueName(node.name || node.type);
    this.data.nodes[node.id] = node;
    if (index === null || index > parent.children.length) parent.children.push(node.id); else parent.children.splice(Math.max(0, index), 0, node.id);
    this.touch(['structure'], [node.id]); return node;
  }
  create(type, extra = {}, parentId = 'root') { return this.addNode(newNode(type, extra), parentId); }
  descendants(id, out = []) { for (const c of this.node(id)?.children || []) { out.push(c); this.descendants(c, out); } return out; }
  /* Reduce a selection to its topmost members (no node together with its ancestor). */
  topmost(ids) { const set = new Set(ids); return ids.filter((id) => { for (let p = this.node(id)?.parent; p && p !== 'root'; p = this.node(p)?.parent) if (set.has(p)) return false; return this.node(id) && id !== 'root'; }); }
  isAncestor(a, b) { for (let p = this.node(b)?.parent; p; p = this.node(p)?.parent) if (p === a) return true; return false; }
  remove(ids) {
    const kill = new Set(); for (const id of this.topmost(ids)) { kill.add(id); this.descendants(id).forEach((d) => kill.add(d)); }
    const removed = [...kill];
    for (const id of this.topmost(ids)) { const p = this.node(this.node(id).parent); if (p) p.children = p.children.filter((c) => c !== id); }
    for (const id of kill) delete this.data.nodes[id];
    this.data.anim.tracks = this.data.anim.tracks.filter((t) => !kill.has(trackNode(t.path)));
    this.data.anim.clips = this.data.anim.clips.filter((c) => !kill.has(c.node));
    this.touch(['structure', 'anim'], removed); return removed;
  }
  duplicate(ids) {
    const created = [];
    for (const id of this.topmost(ids)) {
      const src = this.node(id); const copyId = this._copyTree(id, src.parent, created);
      const p = this.node(src.parent); p.children.pop(); // _copyTree appended the copy; place it right after the source
      p.children.splice(p.children.indexOf(id) + 1, 0, copyId);
    }
    this.touch(['structure'], created); return created;
  }
  _copyTree(id, parentId, created) {
    const src = this.node(id); const n = clone(src); n.id = uid('n'); n.parent = parentId; n.children = [];
    n.name = this.uniqueName(src.name.replace(/ copy( \d+)?$/, '') + ' copy');
    if (n.modifiers) n.modifiers = n.modifiers.map((m) => ({ ...m, id: uid('m') }));
    this.data.nodes[n.id] = n; this.node(parentId).children.push(n.id); created.push(n.id);
    for (const c of src.children) this._copyTree(c, n.id, created);
    return n.id;
  }
  /* Move nodes under a new parent, keeping their world transform. */
  reparent(ids, parentId, index = null) {
    const targetContent = contentMatrix(this.data, parentId).invert();
    for (const id of this.topmost(ids)) {
      const n = this.node(id); if (!n || id === parentId || this.isAncestor(id, parentId) || n.fixedParent) continue;
      const w = worldMatrix(this.data, id);
      const old = this.node(n.parent); if (old) old.children = old.children.filter((c) => c !== id);
      const np = this.node(parentId); n.parent = parentId;
      if (index === null || index >= np.children.length) np.children.push(id); else np.children.splice(Math.max(0, index), 0, id);
      setFromMatrix(n, new Matrix4().multiplyMatrices(targetContent, w)); // content space of the new parent
    }
    this.touch(['structure', 'transform'], ids);
  }
  group(ids) {
    const tops = this.topmost(ids).filter((id) => !this.node(id).fixedParent); if (!tops.length) return null;
    const first = this.node(tops[0]); const parentId = first.parent; const parent = this.node(parentId);
    const idx = Math.min(...tops.map((id) => parent.children.indexOf(id)).filter((i) => i >= 0));
    const g = newNode('group', { name: this.uniqueName('Group') });
    this.addNode(g, parentId, idx);
    this.reparent(tops, g.id);
    return g;
  }
  ungroup(id) {
    const g = this.node(id); if (!g || g.type !== 'group') return [];
    const parentId = g.parent; const p = this.node(parentId); const at = p.children.indexOf(id); const kids = [...g.children];
    this.reparent(kids, parentId, at + 1);
    this.remove([id]); return kids;
  }
  /* delta: -1 / +1, or absolute index with {to}. Index 0 is first (drawn at the top of the outliner). */
  reorder(id, delta, to = null) {
    const n = this.node(id); const p = n && this.node(n.parent); if (!p || n.fixedParent) return false;
    const i = p.children.indexOf(id); const j = Math.max(0, Math.min(p.children.length - 1, to === null ? i + delta : to));
    if (i === j) return false; p.children.splice(i, 1); p.children.splice(j, 0, id); this.touch(['structure'], [id]); return true;
  }
  rename(id, name) { const n = this.node(id); if (!n || id === 'root') return; n.name = this.uniqueName(String(name || n.type).slice(0, 60), id); this.touch(['meta'], [id]); }
  set(id, patch, kinds = ['transform']) { const n = this.node(id); if (!n) return; Object.assign(n, patch); this.touch(kinds, [id]); }
  setMany(ids, patch, kinds = ['transform']) { for (const id of ids) { const n = this.node(id); if (n) Object.assign(n, clone(patch)); } this.touch(kinds, ids); }
  resetTransform(ids) {
    for (const id of ids) { const n = this.node(id); if (!n) continue; const r = n.rest || { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }; n.position = [...r.position]; n.rotation = [...r.rotation]; n.scale = [...r.scale]; }
    this.touch(['transform'], ids);
  }
  /* Change the pivot (local space) while keeping the object visually in place. */
  setPivot(id, pivot) {
    const n = this.node(id); if (!n) return; const old = n.pivot || [0, 0, 0];
    const d = new Vector3(pivot[0] - old[0], pivot[1] - old[1], pivot[2] - old[2]);
    ROT.set(n.rotation[0] * DEG, n.rotation[1] * DEG, n.rotation[2] * DEG, 'XYZ'); Q.setFromEuler(ROT);
    d.multiply(new Vector3(...n.scale)).applyQuaternion(Q);
    n.position = [n.position[0] + d.x, n.position[1] + d.y, n.position[2] + d.z]; n.pivot = [...pivot];
    // children keep their world place: shift them by the opposite delta in content space
    const shift = new Vector3(pivot[0] - old[0], pivot[1] - old[1], pivot[2] - old[2]);
    for (const c of n.children) { const cn = this.node(c); cn.position = [cn.position[0] + shift.x, cn.position[1] + shift.y, cn.position[2] + shift.z]; }
    this.touch(['transform'], [id]);
  }
  /* ---------- materials & assets ---------- */
  addMaterial(spec) { const id = spec.id || uid('mat'); this.data.materials[id] = { ...spec, id }; this.touch(['material']); return id; }
  gcMaterials() {
    const used = new Set(Object.values(this.data.nodes).map((n) => n.material).filter(Boolean)); let n = 0;
    for (const id of Object.keys(this.data.materials)) if (!used.has(id)) { delete this.data.materials[id]; n++; }
    if (n) this.touch(['material']); return n;
  }
  meshesUnder(ids) { const out = []; const walk = (id) => { const n = this.node(id); if (!n) return; if (n.type === 'mesh') out.push(id); n.children.forEach(walk); }; ids.forEach(walk); return out; }
}

export const trackNode = (path) => { const m = /^n:([^:]+):/.exec(path); return m ? m[1] : null; };
