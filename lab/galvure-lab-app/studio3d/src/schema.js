/* Scene document schema, defaults and migrations. Plain JSON only. */
import { clone, uid } from './util.js';

export const SCHEMA_VERSION = 1;
export const DOC_KIND = 'galvure-3d';

export const defaultEnv = () => ({
  type: 'studio',          // studio | softbox | sky | neon | mono | hdri | none
  hdri: null,              // asset id when type is hdri
  intensity: 1,
  rotation: 0,             // degrees
  blur: 0,
  background: { mode: 'solid', color: '#14171c', color2: '#05060a', angle: 180 }, // solid | gradient | transparent | environment
  ground: { on: false, mode: 'solid', color: '#20252d', roughness: 0.85, y: 0, size: 40, contact: false, contactOpacity: 0.45 },
  fog: { on: false, color: '#14171c', near: 12, far: 40 },
  toneMapping: 'aces',     // none | linear | reinhard | aces | neutral
  exposure: 1,
});

export const defaultCamera = () => ({
  type: 'perspective', fov: 38, near: 0.1, far: 2000, orthoScale: 3,
  position: [4.2, 3.2, 6], target: [0, 0.4, 0],
});

export const defaultComp = () => ({
  ratio: '1:1', width: 1080, height: 1080,
  guides: { frame: true, thirds: false, center: false, safe: false },
});

export const defaultAnim = () => ({
  fps: 30, duration: 4, loop: 'loop', repeat: 0, reverse: false, delay: 0, seamless: true,
  tracks: [], clips: [],
});

export const defaultExport = () => ({
  format: 'png', width: 1080, height: 1080, scale: 1, fps: 30, duration: 4, quality: 0.92,
  transparent: false, background: 'scene', backgroundColor: '#ffffff', aa: 'standard',
  helpers: false, animations: true, binary: true,
});

export const defaultPrefs = () => ({
  profile: 'economy', grid: true, axes: true, helpers: true, outline: true, tool: 'select', space: 'world',
  snap: { on: false, move: 0.25, rotate: 15, scale: 0.1 }, precision: 3, autoKey: false, orient: true,
});

export function newDoc(name = 'Untitled 3D scene') {
  const now = Date.now();
  return {
    kind: DOC_KIND, schema: SCHEMA_VERSION,
    meta: { name, created: now, updated: now, migratedFrom: null },
    root: 'root',
    nodes: { root: { id: 'root', type: 'root', name: 'Scene', parent: null, children: [] } },
    assets: {}, materials: {},
    camera: defaultCamera(), views: [],
    env: defaultEnv(),
    post: { stack: [] },
    anim: defaultAnim(),
    comp: defaultComp(),
    export: defaultExport(),
    prefs: defaultPrefs(),
  };
}

/* Fill any missing branch from defaults without touching what exists. */
export function withDefaults(doc) {
  const d = doc;
  d.kind = DOC_KIND;
  d.meta = Object.assign({ name: 'Untitled 3D scene', created: Date.now(), updated: Date.now(), migratedFrom: null }, d.meta || {});
  d.nodes = d.nodes || {};
  if (!d.nodes.root) d.nodes.root = { id: 'root', type: 'root', name: 'Scene', parent: null, children: [] };
  d.root = 'root';
  d.assets = d.assets || {}; d.materials = d.materials || {}; d.views = d.views || [];
  const merge = (base, over) => { for (const k of Object.keys(base)) { if (over[k] === undefined) over[k] = base[k]; else if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && over[k] && typeof over[k] === 'object') merge(base[k], over[k]); } return over; };
  d.camera = merge(defaultCamera(), d.camera || {});
  d.env = merge(defaultEnv(), d.env || {});
  d.post = merge({ stack: [] }, d.post || {});
  d.anim = merge(defaultAnim(), d.anim || {});
  d.comp = merge(defaultComp(), d.comp || {});
  d.export = merge(defaultExport(), d.export || {});
  d.prefs = merge(defaultPrefs(), d.prefs || {});
  return d;
}

/* Ordered migration steps. Each takes a document of version N and returns a document of version N+1.
   Migration works on a clone; the stored original is never modified here. */
const MIGRATIONS = {
  // Reserved: 0 -> 1 upgrades pre-release scene data that had no schema number.
  0: (d) => { d.schema = 1; d.kind = DOC_KIND; return d; },
};

export function migrate(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('The 3D scene data is missing or unreadable.');
  if (raw.kind && raw.kind !== DOC_KIND) throw new Error('This data is not a GALVURE 3D scene.');
  let d = clone(raw);
  const from = Number.isInteger(d.schema) ? d.schema : 0;
  if (from > SCHEMA_VERSION) throw new Error('This scene was saved by a newer version of GALVURE Lab (schema ' + from + '). Update the app to open it.');
  let v = from;
  while (v < SCHEMA_VERSION) { const step = MIGRATIONS[v]; if (!step) throw new Error('No migration path from schema ' + v + '.'); d = step(d); v += 1; d.schema = v; }
  withDefaults(d);
  if (from !== SCHEMA_VERSION) d.meta.migratedFrom = from;
  return { doc: d, migrated: from !== SCHEMA_VERSION, from };
}

/* Structural validation. Returns a list of problems; repairs nothing. */
export function validate(doc) {
  const issues = [];
  if (!doc || doc.kind !== DOC_KIND) { issues.push('Not a 3D scene document.'); return issues; }
  const { nodes } = doc;
  if (!nodes.root) issues.push('Missing root node.');
  for (const [id, n] of Object.entries(nodes)) {
    if (n.id !== id) issues.push('Node id mismatch: ' + id);
    if (n.parent && !nodes[n.parent]) issues.push('Node ' + id + ' has a missing parent.');
    for (const c of n.children || []) { if (!nodes[c]) issues.push('Node ' + id + ' lists a missing child ' + c + '.'); else if (nodes[c].parent !== id) issues.push('Child ' + c + ' does not point back to ' + id + '.'); }
    if (n.material && !doc.materials[n.material]) issues.push('Node ' + id + ' uses a missing material.');
  }
  return issues;
}

export const newNode = (type, extra = {}) => ({
  id: uid('n'), type, name: type, parent: null, children: [],
  visible: true, locked: false,
  position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], pivot: [0, 0, 0],
  ...extra,
});
