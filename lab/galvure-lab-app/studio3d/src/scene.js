/* Document -> three.js scene reconciler. The document is the source of truth; this class only builds and updates objects. */
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DEG, clamp, keyOf, hexToRgb } from './util.js';
import { buildGeometry, projectUVs, disposeGeometry, triCount, vertCount, NeedsIOError } from './geometry.js';
import { buildMaterial, updateMaterial, disposeMaterial, specFromPreset } from './materials.js';
import { applyStack, LIMITS } from './modifiers.js';
import { TextureCache } from './textures.js';
import { collectObjects } from './imported.js';
import { lightTarget } from './lighting.js';
import { PROFILES, EXPORT_QUALITY } from './profiles.js';

const LAYER_HELPER = 2; // grid, light helpers
const LAYER_UI = 1;     // gizmos, selection outlines
export { LAYER_HELPER, LAYER_UI };

const matKeyOf = (n) => n.material || '';

export class SceneSync {
  constructor(engine) {
    this.engine = engine; this.scene = new THREE.Scene();
    this.content = new THREE.Group(); this.content.name = 'content'; this.scene.add(this.content);
    this.envRoot = new THREE.Group(); this.envRoot.name = 'environment'; this.scene.add(this.envRoot);
    this.helperRoot = new THREE.Group(); this.helperRoot.name = 'helpers'; this.scene.add(this.helperRoot);
    this.entries = new Map(); this.geoCache = new Map(); this.mats = new Map(); this.assets = new Map();
    this.tex = new TextureCache(); this.pose = new Map(); this.warnings = new Map();
    this.envCache = new Map(); this.envTex = null; this.bgTex = null; this.ground = null; this.contact = null; this.pmrem = null;
    this.isolated = null; this.stats = { triangles: 0, vertices: 0, meshes: 0, instances: 0 };
    this.quality = { ...PROFILES.economy, limits: LIMITS.economy }; this.missingAssets = new Set();
    this._usedTex = new Set();
  }
  get doc() { return this.engine.doc; }

  /* ---------- quality ---------- */
  setQuality(profileName, forExport = false) {
    const p = PROFILES[profileName] || PROFILES.economy; const q = forExport ? { ...p, ...EXPORT_QUALITY } : { ...p };
    q.limits = forExport ? LIMITS.high : LIMITS[profileName] || LIMITS.economy; q.name = profileName; q.forExport = forExport;
    const texChanged = this.tex.setMaxSize(q.tex); const detailChanged = this.quality.detail !== q.detail; this.quality = q;
    if (texChanged) { this.mats.forEach((m, k) => { m.dispose(); void k; }); this.mats.clear(); }
    if (detailChanged) this.clearGeometryCache();
    return texChanged || detailChanged;
  }
  clearGeometryCache() { for (const e of this.entries.values()) { e.geoKey = null; e.modKey = null; } }

  /* ---------- assets provided by the host ---------- */
  setAssetTemplate(id, tpl) { this.assets.set(id, tpl); this.missingAssets.delete(id); }
  dropAsset(id) { this.assets.delete(id); }
  has(id) { return this.assets.has(id); }

  /* ---------- value access with animation pose ---------- */
  val(path, fallback) { const v = this.pose.get(path); return v === undefined ? fallback : v; }

  /* ---------- main entry ---------- */
  sync(kinds = new Set(['all']), ids = null) {
    const all = kinds.has('all'); const has = (k) => all || kinds.has(k);
    if (has('structure')) this.syncStructure();
    if (has('structure') || has('transform') || has('anim')) this.syncTransforms(ids && !all && !kinds.has('structure') ? ids : null);
    if (has('structure') || has('geometry') || has('modifiers') || has('material') || has('anim')) this.syncMeshes(has('geometry') || has('modifiers') || has('structure') || all ? ids : null, has('geometry') || has('modifiers') || has('structure') || all);
    if (has('structure') || has('light') || has('anim') || has('transform')) this.syncLights();
    if (has('env') || has('structure')) this.syncEnvironment();
    if (has('structure') || has('transform') || has('env') || has('geometry') || has('modifiers')) this.syncGround();
    this.syncVisibility();
    this.updateStats();
  }

  /* ---------- structure ---------- */
  syncStructure() {
    const nodes = this.doc.data.nodes; const seen = new Set();
    const visit = (id, parentEntry) => {
      const n = nodes[id]; seen.add(id); let e = this.entries.get(id);
      if (e && (e.type !== n.type || (n.type === 'model' && e.assetId !== n.src?.asset))) { this.disposeEntry(e); e = null; }
      if (!e) e = this.createEntry(n);
      if (e && !n.src?.idx) this.attach(e, parentEntry);
      for (const c of n.children) visit(c, e);
    };
    for (const c of nodes.root.children) visit(c, null);
    // imported children are part of the model instance: ensure all of them exist even when attach is implicit
    for (const [id, e] of [...this.entries]) if (!seen.has(id)) { this.disposeEntry(e); this.entries.delete(id); }
  }
  attach(e, parentEntry) {
    const parent = parentEntry ? parentEntry.content : this.content;
    if (e.obj.parent !== parent) parent.add(e.obj);
  }
  createEntry(n) {
    const e = { id: n.id, type: n.type, obj: null, content: null, mesh: null, outputs: [], geoKey: null, modKey: null, mat: null, matKey: null, assetId: n.src?.asset, light: null, helper: null };
    if (n.src && n.src.idx > 0) { // imported child: wrap the existing object of the model instance
      const parentModel = this.findModelEntry(n); if (!parentModel?.list) return null;
      const o = parentModel.list[n.src.idx]; if (!o) return null; e.obj = o; e.content = o; e.imported = true; e.model = parentModel;
      o.userData.nodeId = n.id; if (n.type === 'mesh') { e.mesh = o; e.origMat = o.userData.origMat || (o.userData.origMat = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone()); o.castShadow = o.receiveShadow = true; }
      this.entries.set(n.id, e); return e;
    }
    e.obj = new THREE.Group(); e.obj.userData.nodeId = n.id; e.content = new THREE.Group(); e.obj.add(e.content); e.content.userData.nodeId = n.id;
    if (n.type === 'model') {
      const tpl = this.assets.get(n.src.asset);
      if (!tpl) { e.placeholder = true; this.missingAssets.add(n.src.asset); e.content.add(this.placeholderBox()); }
      else { const inst = skClone(tpl.root); inst.traverse((o) => { o.userData.template = false; }); e.inst = inst; e.list = collectObjects(inst); e.content.add(inst); inst.userData.nodeId = n.id; e.clips = tpl.animations; }
    }
    this.entries.set(n.id, e);
    if (n.type === 'model') { for (const cid of n.children) { /* children created by visit after the model entry exists */ void cid; } }
    return e;
  }
  findModelEntry(n) { let p = this.doc.node(n.parent); while (p) { if (p.type === 'model') return this.entries.get(p.id); p = this.doc.node(p.parent); } return null; }
  placeholderBox() {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff3d2e, wireframe: true })); m.userData.placeholder = true; return m;
  }
  disposeEntry(e) {
    for (const o of e.outputs) this.disposeOutput(o); e.outputs = [];
    if (e.modGeo) { disposeGeometry(e.modGeo); e.modGeo = null; }
    if (e.projGeo) { disposeGeometry(e.projGeo); e.projGeo = null; }
    if (e.light) { e.light.dispose?.(); }
    if (e.helper) { e.helper.geometry?.dispose(); e.helper.material?.dispose(); }
    if (!e.imported && e.obj?.parent) e.obj.parent.remove(e.obj);
    if (e.type === 'model') { e.inst?.traverse((o) => { if (o.userData.origMat) [].concat(o.userData.origMat).forEach(disposeMaterial); }); }
  }
  disposeOutput(o) { o.parent?.remove(o); if (o.userData.ownGeometry) o.geometry?.dispose(); o.material?.dispose?.(); o.dispose?.(); }

  /* ---------- transforms ---------- */
  syncTransforms(ids) {
    const nodes = this.doc.data.nodes; const list = ids ? ids.filter((i) => nodes[i]) : Object.keys(nodes);
    for (const id of list) {
      const e = this.entries.get(id); const n = nodes[id]; if (!e || !n || id === 'root') continue;
      const pos = this.val('n:' + id + ':position', n.position); const rot = this.val('n:' + id + ':rotation', n.rotation); const sc = this.val('n:' + id + ':scale', n.scale);
      e.obj.position.set(pos[0], pos[1], pos[2]); e.obj.rotation.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG, 'XYZ'); e.obj.scale.set(sc[0], sc[1], sc[2]);
      if (!e.imported && n.pivot) e.content.position.set(-n.pivot[0], -n.pivot[1], -n.pivot[2]);
      e.obj.visible = n.visible !== false;
    }
    this.contactDirty = true;
  }

  /* ---------- meshes, geometry, modifiers, materials ---------- */
  syncMeshes(ids, rebuildGeometry) {
    const nodes = this.doc.data.nodes; const list = ids ? ids.filter((i) => nodes[i]) : Object.keys(nodes);
    const mats = this.doc.data.materials; if (!ids) this._usedTex.clear(); const posedSpecs = new Map();
    for (const id of list) {
      const n = nodes[id]; const e = this.entries.get(id); if (!e || n.type !== 'mesh') continue;
      if (rebuildGeometry) this.buildNodeGeometry(n, e);
      this.applyMaterial(n, e, mats, posedSpecs);
    }
    if (!ids || this._sweepNeeded) { this.sweepGeometry(); }
    if (!ids) { for (const [k, m] of this.mats) if (!mats[k.split('|')[0]]) { m.dispose(); this.mats.delete(k); } this.tex.sweep(this._usedTex); }
  }
  getTex(ts, slot) { const t = this.tex.get(ts, slot); if (t) { const k = t.userData.cacheKey; this._usedTex.add(k); this._usedTex.add(k.slice(0, k.lastIndexOf('|'))); } return t; }
  setPose(map) { this.pose = map || new Map(); }
  mappingModeOf(n) { const m = n.material ? this.doc.data.materials[n.material] : null; return m && m.mapping && m.mapping !== 'uv' && Object.keys(m.maps || {}).length ? m.mapping : 'uv'; }
  baseGeometry(n) {
    const spec = n.geometry; const detail = this.quality.detail; const key = keyOf({ spec, detail });
    let c = this.geoCache.get(key);
    if (!c) {
      const g = buildGeometry(spec, { detail, assets: this.engine.assetTexts || {} });
      c = { geo: g, key }; this.geoCache.set(key, c);
    }
    c.used = true; return c;
  }
  buildNodeGeometry(n, e) {
    const mesh = e.mesh;
    if (n.geometry?.type === 'imported' || n.geometry?.kind === 'imported' || e.imported) { // geometry stays as imported; modifiers only apply to non-skinned meshes
      if (!mesh) return; const key = 'imp|' + keyOf(n.modifiers || []) + '|' + this.quality.limits.maxVerts + this.mappingModeOf(n);
      if (e.modKey === key) return; e.modKey = key;
      const src = e.srcGeo || (e.srcGeo = mesh.geometry); this.clearOutputs(e); if (e.modGeo) { disposeGeometry(e.modGeo); e.modGeo = null; }
      const stack = n.modifiers || []; const hasMods = stack.some((m) => m.enabled);
      if (!hasMods || mesh.isSkinnedMesh || mesh.isPoints || mesh.isLine) { mesh.geometry = src; mesh.visible = true; if (hasMods && mesh.isSkinnedMesh) this.warn(n.id, 'Modifiers are not applied to animated (skinned) meshes.'); else this.warn(n.id, null); return; }
      const res = applyStack(src, this.poseModifiers(n), { limits: this.quality.limits }); this.finishModifiers(n, e, res, src); return;
    }
    // primitive
    let c; try { c = this.baseGeometry(n); } catch (err) { if (err instanceof NeedsIOError || err.needsFont) { e.pendingIO = err; this.engine.needIO(err); return; } this.warn(n.id, 'Geometry could not be built: ' + err.message); return; }
    const mode = this.mappingModeOf(n); const key = keyOf({ k: c.key, mods: n.modifiers || [], mode, lim: this.quality.limits.maxVerts });
    if (!mesh) { const m = new THREE.Mesh(c.geo, new THREE.MeshBasicMaterial()); m.castShadow = m.receiveShadow = true; m.userData.nodeId = n.id; e.mesh = m; e.content.add(m); }
    if (e.modKey === key && e.mesh.geometry) return; e.modKey = key;
    this.clearOutputs(e); if (e.modGeo) { disposeGeometry(e.modGeo); e.modGeo = null; } if (e.projGeo) { disposeGeometry(e.projGeo); e.projGeo = null; }
    let src = c.geo; if (mode !== 'uv') { e.projGeo = projectUVs(src, mode); src = e.projGeo; }
    const res = applyStack(src, this.poseModifiers(n), { limits: this.quality.limits }); this.finishModifiers(n, e, res, src);
    e.mesh.userData.nodeId = n.id;
  }
  poseModifiers(n) {
    const mods = n.modifiers || []; if (!this.pose.size) return mods;
    return mods.map((m) => { const v = this.pose.get('n:' + n.id + ':mod.' + m.id + '.intensity'); return v === undefined ? m : { ...m, intensity: v }; });
  }
  finishModifiers(n, e, res, src) {
    const mesh = e.mesh; if (res.geometry !== src) { e.modGeo = res.geometry; }
    mesh.geometry = res.geometry; mesh.visible = !res.hideBase; this.warn(n.id, res.warnings.length ? res.warnings.join(' ') : null);
    for (const o of res.outputs) { const obj = this.makeOutput(n, e, o); if (obj) { e.outputs.push(obj); (mesh.isMesh && !e.imported ? e.content : mesh).add(obj); } }
    this._sweepNeeded = true;
  }
  clearOutputs(e) { for (const o of e.outputs) this.disposeOutput(o); e.outputs = []; }
  makeOutput(n, e, o) {
    let obj;
    if (o.kind === 'lines') obj = new THREE.LineSegments(o.geometry, new THREE.LineBasicMaterial({ color: o.color, transparent: true, opacity: o.opacity }));
    else if (o.kind === 'points') obj = new THREE.Points(o.geometry, new THREE.PointsMaterial({ color: o.color, size: o.size, sizeAttenuation: false, transparent: true, opacity: o.opacity }));
    else if (o.kind === 'hull') { obj = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({ color: o.color, side: THREE.BackSide })); }
    else if (o.kind === 'mesh') { obj = new THREE.Mesh(o.geometry, e.mesh.material); obj.castShadow = obj.receiveShadow = true; }
    else if (o.kind === 'instanced') {
      const im = new THREE.InstancedMesh(o.geometry, e.mesh.material, o.matrices.length); o.matrices.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; obj = im; this.stats.instances += o.matrices.length;
    } else return null;
    obj.userData.nodeId = n.id; obj.userData.output = true; obj.userData.ownGeometry = o.kind === 'hull' || o.kind === 'mesh' || o.kind === 'instanced' && o.ownGeometry || o.kind === 'lines' || o.kind === 'points';
    if (o.kind === 'instanced' && !o.ownGeometry) obj.userData.ownGeometry = false;
    obj.userData.sharedMaterial = o.kind === 'mesh' || o.kind === 'instanced';
    return obj;
  }
  sweepGeometry() {
    for (const [k, c] of this.geoCache) { if (!c.used) { disposeGeometry(c.geo); this.geoCache.delete(k); } else c.used = false; }
    // re-mark geometries that are still assigned
    for (const e of this.entries.values()) { const g = e.mesh?.geometry; if (!g) continue; for (const [k, c] of this.geoCache) if (c.geo === g) c.used = true; }
    this._sweepNeeded = false;
  }
  warn(id, msg) { if (msg) this.warnings.set(id, msg); else this.warnings.delete(id); }

  specFor(n, mats) {
    const base = n.material ? mats[n.material] : null; if (!base) return null; if (!this.pose.size) return base;
    const id = base.id; let out = null; const set = (k, v) => { out = out || { ...base, params: { ...base.params } }; out.params[k] = v; };
    for (const k of ['roughness', 'metalness', 'opacity', 'emissiveIntensity']) { const v = this.pose.get('m:' + id + ':' + k); if (v !== undefined) set(k, v); }
    for (const k of ['color', 'emissive']) { const v = this.pose.get('m:' + id + ':' + k); if (v !== undefined) set(k, '#' + new THREE.Color().setRGB(v[0], v[1], v[2], THREE.SRGBColorSpace).getHexString()); }
    for (const slot of Object.keys(base.maps || {})) { const o = this.pose.get('t:' + id + ':' + slot + ':offset'); const s = this.pose.get('t:' + id + ':' + slot + ':scale'); const r = this.pose.get('t:' + id + ':' + slot + ':rotation');
      if (o !== undefined || s !== undefined || r !== undefined) { out = out || { ...base, params: { ...base.params } }; out.maps = { ...(out.maps || base.maps) }; const uv = { ...(base.maps[slot].uv || {}) }; if (o) { uv.offsetU = o[0]; uv.offsetV = o[1]; } if (s) { uv.scaleU = s[0]; uv.scaleV = s[1]; } if (r !== undefined) uv.rotation = r; out.maps[slot] = { ...base.maps[slot], uv }; } }
    return out || base;
  }
  envCtx() { return { texture: this.envTex, intensity: this.doc.data.env.intensity, rotation: this.doc.data.env.rotation * DEG }; }
  applyMaterial(n, e, mats, posed) {
    const mesh = e.mesh; if (!mesh) return;
    const spec = this.specFor(n, mats);
    if (!spec) { // original imported material, or fallback
      if (e.imported && e.origMat) { const orig = e.origMat; if (mesh.material !== orig) { mesh.material = orig; e.matKey = null; } this.applyEnvToOriginal(orig); }
      else if (!e.imported) { mesh.material = e.fallbackMat || (e.fallbackMat = buildMaterial(specFromPreset('matte'), { env: this.envCtx() })); }
    } else {
      const key = spec.inherit ? spec.id + '|' + n.id : spec.id; let m = this.mats.get(key);
      const ctx = { getTexture: (ts, slot) => this.getTex(ts, slot), original: spec.inherit ? (Array.isArray(e.origMat) ? e.origMat[0] : e.origMat) : null, env: this.envCtx() };
      if (m && updateMaterial(m, spec, ctx)) { m.dispose(); m = null; this.mats.delete(key); }
      if (!m) { m = buildMaterial(spec, ctx); this.mats.set(key, m); }
      if (mesh.material !== m) mesh.material = m;
    }
    for (const o of e.outputs) if (o.userData.sharedMaterial) o.material = mesh.material;
    void posed;
  }
  applyEnvToOriginal(m) {
    for (const mm of [].concat(m)) { if (!mm.isMeshStandardMaterial) continue; mm.envMap = this.envTex; mm.envMapIntensity = this.doc.data.env.intensity; mm.envMapRotation?.set(0, this.doc.data.env.rotation * DEG, 0); mm.needsUpdate = true; }
  }
  /* envMap changes need every material refreshed */
  refreshEnvOnMaterials() {
    const mats = this.doc.data.materials;
    for (const [key, m] of this.mats) { const spec = mats[key.split('|')[0]]; if (spec) updateMaterial(m, spec, { getTexture: (ts, slot) => this.getTex(ts, slot), env: this.envCtx() }); }
    for (const e of this.entries.values()) if (e.imported && e.origMat && !this.doc.node(e.id)?.material) this.applyEnvToOriginal(e.origMat);
    for (const e of this.entries.values()) if (e.fallbackMat) updateMaterial(e.fallbackMat, specFromPreset('matte'), { env: this.envCtx() });
  }

  /* ---------- lights ---------- */
  syncLights() {
    const q = this.quality; let shadowBudget = q.shadows ? (q.maxShadowLights ?? 8) : 0;
    for (const n of Object.values(this.doc.data.nodes)) {
      if (n.type !== 'light') continue; let e = this.entries.get(n.id); if (!e) continue; const L = n.light;
      const pose = (k, d) => this.val('n:' + n.id + ':light.' + k, d);
      const color = this.pose.get('n:' + n.id + ':light.color'); const col = color ? new THREE.Color().setRGB(color[0], color[1], color[2], THREE.SRGBColorSpace) : new THREE.Color(L.color);
      if (!e.light || e.lightType !== L.type) {
        if (e.light) { e.content.remove(e.light); e.light.dispose?.(); }
        const l = L.type === 'ambient' ? new THREE.AmbientLight() : L.type === 'hemisphere' ? new THREE.HemisphereLight() : L.type === 'directional' ? new THREE.DirectionalLight() : L.type === 'point' ? new THREE.PointLight() : new THREE.SpotLight();
        e.light = l; e.lightType = L.type; e.content.add(l); l.userData.nodeId = n.id;
        if (l.target) { l.target.position.set(0, 0, -(L.targetDistance || 6)); e.content.add(l.target); }
        this.buildLightHelper(e, n);
      }
      const l = e.light; l.color.copy(col); l.intensity = pose('intensity', L.intensity);
      if (l.isHemisphereLight) l.groundColor.set(L.groundColor);
      if (l.isPointLight || l.isSpotLight) { l.distance = L.distance; l.decay = L.decay; }
      if (l.isSpotLight) { l.angle = clamp(L.angle, 1, 89) * DEG; l.penumbra = L.penumbra; }
      if (l.target) l.target.position.set(0, 0, -(L.targetDistance || 6));
      if (l.castShadow !== undefined) {
        const on = !!L.castShadow && shadowBudget > 0 && !l.isHemisphereLight; if (on) shadowBudget--;
        if (l.castShadow !== on) { l.castShadow = on; this.engine.materialsNeedUpdate = true; }
        if (on) { const res = Math.min(L.shadowRes, q.shadowRes); const s = l.shadow; if (s.mapSize.x !== res) { s.mapSize.set(res, res); s.map?.dispose(); s.map = null; } s.bias = L.shadowBias; s.radius = L.shadowSoft; s.normalBias = 0.02;
          if (l.isDirectionalLight) { const ext = this.engine.sceneExtent(); const c = s.camera; c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.near = 0.1; c.far = Math.max(40, ext * 6); c.updateProjectionMatrix(); } else if (l.isSpotLight) { s.camera.near = 0.1; s.camera.far = Math.max(30, L.distance || 40); } }
      }
      if (e.helper) { e.helper.material.color.copy(col); }
    }
  }
  buildLightHelper(e, n) {
    if (e.helper) { e.content.remove(e.helper); e.helper.geometry.dispose(); e.helper.material.dispose(); e.helper = null; }
    const g = new THREE.BufferGeometry(); const t = n.light.type; const v = [];
    const circle = (r, z = 0) => { for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const b = ((i + 1) / 24) * Math.PI * 2; v.push(Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(b) * r, Math.sin(b) * r, z); } };
    if (t === 'point') { circle(0.18); v.push(0, -0.3, 0, 0, 0.3, 0, -0.3, 0, 0, 0.3, 0, 0); }
    else if (t === 'directional') { circle(0.22); v.push(0, 0, 0, 0, 0, -1.6, 0, 0, -1.6, 0.12, 0, -1.35, 0, 0, -1.6, -0.12, 0, -1.35); }
    else if (t === 'spot') { circle(0.5, -1.2); v.push(0, 0, 0, 0.5, 0, -1.2, 0, 0, 0, -0.5, 0, -1.2, 0, 0, 0, 0, 0.5, -1.2, 0, 0, 0, 0, -0.5, -1.2); }
    else { circle(0.24); v.push(-0.35, 0, 0, 0.35, 0, 0, 0, -0.35, 0, 0, 0.35, 0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const h = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: n.light.color, depthTest: false, transparent: true }));
    h.layers.set(LAYER_HELPER); h.userData.helper = 'light'; h.userData.nodeId = n.id; h.renderOrder = 999; e.helper = h; e.content.add(h);
  }

  /* ---------- environment, background, ground, fog ---------- */
  syncEnvironment() {
    const env = this.doc.data.env; const r = this.engine.renderer; const s = this.scene;
    const wantKey = env.type === 'hdri' ? 'hdri|' + env.hdri : env.type;
    if (r && this.envKey !== wantKey) { this.envKey = wantKey; this.buildEnvTexture(env); this.refreshEnvOnMaterials(); }
    else if (r) this.refreshEnvOnMaterials();
    s.environment = null;
    const bg = env.background; this.bgTex?.dispose?.(); this.bgTex = null;
    if (bg.mode === 'transparent') s.background = null;
    else if (bg.mode === 'gradient') { this.bgTex = gradientTexture(bg.color, bg.color2, bg.angle); s.background = this.bgTex; }
    else if (bg.mode === 'environment' && this.envTex) { s.background = this.envTex; s.backgroundBlurriness = env.blur; s.backgroundRotation.set(0, env.rotation * DEG, 0); s.backgroundIntensity = env.intensity; }
    else s.background = new THREE.Color(bg.color);
    if (bg.mode !== 'environment') s.backgroundBlurriness = 0;
    s.fog = env.fog.on ? new THREE.Fog(env.fog.color, env.fog.near, env.fog.far) : null;
    const tm = { none: THREE.NoToneMapping, linear: THREE.LinearToneMapping, reinhard: THREE.ReinhardToneMapping, aces: THREE.ACESFilmicToneMapping, neutral: THREE.NeutralToneMapping }[env.toneMapping] ?? THREE.ACESFilmicToneMapping;
    if (r) { r.toneMapping = tm; r.toneMappingExposure = env.exposure; }
  }
  buildEnvTexture(env) {
    const r = this.engine.renderer; if (!this.pmrem) this.pmrem = new PMREMGenerator(r);
    const key = this.envKey; let tex = this.envCache.get(key);
    if (!tex) {
      if (env.type === 'none') tex = null;
      else if (env.type === 'hdri') { const src = this.engine.hdriTextures?.get(env.hdri); tex = src ? this.pmrem.fromEquirectangular(src).texture : null; }
      else tex = this.pmrem.fromScene(makeEnvScene(env.type), 0.02).texture;
      this.envCache.set(key, tex);
    }
    this.envTex = tex;
  }
  syncGround() {
    const g = this.doc.data.env.ground; const env = this.doc.data.env;
    if (!g.on) { if (this.ground) { this.envRoot.remove(this.ground); this.ground.geometry.dispose(); this.ground.material.dispose(); this.ground = null; } if (this.contact) { this.envRoot.remove(this.contact); this.contact.material.map?.dispose(); this.contact.material.dispose(); this.contact.geometry.dispose(); this.contact = null; } return; }
    if (!this.ground) { this.ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial()); this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; this.ground.userData.noExport = true; this.envRoot.add(this.ground); this.groundMode = null; }
    if (this.groundMode !== g.mode) { this.ground.material.dispose(); this.ground.material = g.mode === 'shadow' ? new THREE.ShadowMaterial({ opacity: 0.35 }) : new THREE.MeshStandardMaterial(); this.groundMode = g.mode; }
    this.ground.position.y = g.y - 0.0005; this.ground.scale.set(g.size, g.size, 1);
    if (g.mode !== 'shadow') { const m = this.ground.material; m.color.set(g.color); m.roughness = g.roughness; m.metalness = 0; m.envMap = this.envTex; m.envMapIntensity = env.intensity; }
    // approximate contact shadow: a soft blob under the objects
    if (g.contact) {
      if (!this.contact) { this.contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, toneMapped: false })); this.contact.rotation.x = -Math.PI / 2; this.contact.userData.noExport = true; this.contact.renderOrder = 1; this.envRoot.add(this.contact); }
      const box = this.engine.contentBounds(); if (box && !box.isEmpty()) { const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3()); this.contact.position.set(c.x, g.y + 0.002, c.z); this.contact.scale.set(Math.max(0.5, s.x * 1.7), Math.max(0.5, s.z * 1.7), 1); this.contact.material.opacity = g.contactOpacity; this.contact.visible = true; } else this.contact.visible = false;
    } else if (this.contact) { this.contact.visible = false; }
  }
  syncVisibility() {
    const iso = this.isolated; const nodes = this.doc.data.nodes;
    const allowed = (id) => { if (!iso) return true; for (let n = nodes[id]; n; n = nodes[n.parent]) if (iso.has(n.id)) return true; return iso.has(id) || this.doc.descendants ? [...iso].some((x) => x === id || this.doc.isAncestor(x, id) || this.doc.isAncestor(id, x)) : false; };
    for (const [id, e] of this.entries) { const n = nodes[id]; if (!n) continue; e.obj.visible = n.visible !== false && allowed(id); }
  }
  updateStats() {
    let tris = 0; let verts = 0; let meshes = 0;
    this.content.traverseVisible((o) => { if ((o.isMesh || o.isPoints || o.isLine) && o.geometry?.attributes?.position && o.layers.test(this.engine.mainLayerProbe)) { meshes++; verts += vertCount(o.geometry); if (o.isMesh) tris += o.isInstancedMesh ? triCount(o.geometry) * o.count : triCount(o.geometry); } });
    this.stats = { triangles: Math.round(tris), vertices: verts, meshes };
  }

  /* ---------- lifecycle ---------- */
  disposeAll() {
    for (const e of this.entries.values()) this.disposeEntry(e); this.entries.clear();
    for (const c of this.geoCache.values()) disposeGeometry(c.geo); this.geoCache.clear(); this.mats.forEach((m) => m.dispose()); this.mats.clear(); this.tex.disposeAll();
    for (const t of this.envCache.values()) t?.dispose(); this.envCache.clear(); this.pmrem?.dispose(); this.pmrem = null; this.bgTex?.dispose?.();
    this.ground?.geometry.dispose(); this.ground?.material.dispose(); this.contact?.geometry.dispose(); this.contact?.material.map?.dispose(); this.contact?.material.dispose();
    this.envKey = null; this.envTex = null;
  }
  /* After a lost WebGL context: GPU objects from the old context are gone. */
  resetGPU() { for (const t of this.envCache.values()) t?.dispose(); this.envCache.clear(); this.pmrem = null; this.envKey = null; this.envTex = null; this.tex.disposeAll(); this.mats.forEach((m) => m.dispose()); this.mats.clear(); }
}

function gradientTexture(c1, c2, angleDeg) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const a = ((angleDeg - 90) * Math.PI) / 180; const dx = Math.cos(a); const dy = Math.sin(a);
  const g = x.createLinearGradient(128 - dx * 128, 128 - dy * 128, 128 + dx * 128, 128 + dy * 128); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.5, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
/* Small generated environments: cheap to build, no external files. */
function makeEnvScene(type) {
  if (type === 'studio') return new RoomEnvironment();
  const s = new THREE.Scene(); const mk = (w, h, color, intensity, pos, look = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(...look); s.add(m); };
  const room = (c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide })); s.add(m); };
  if (type === 'softbox') { room(0x303236); mk(10, 6, '#ffffff', 4, [0, 8, 4]); mk(6, 8, '#ffffff', 2.5, [-9, 3, 2]); mk(6, 8, '#ffffff', 2, [9, 3, 2]); mk(12, 3, '#ffffff', 1.5, [0, 2, -10]); }
  else if (type === 'neon') { room(0x08060f); mk(8, 3, '#ff2fd0', 5, [-9, 3, 2]); mk(8, 3, '#2ff3ff', 5, [9, 3, 2]); mk(10, 2, '#d4fd4f', 3, [0, 9, -3]); }
  else if (type === 'sky') { const g = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; void main(){ float h=normalize(p).y; vec3 top=vec3(.35,.6,1.1); vec3 hor=vec3(1.,.95,.9); vec3 gr=vec3(.25,.27,.22); gl_FragColor=vec4(h>0.?mix(hor,top,pow(h,.5)):mix(hor,gr,pow(-h,.4)),1.); }' })); s.add(g); mk(5, 5, '#fff4e0', 12, [8, 12, 6]); }
  else if (type === 'mono') { room(0x555555); mk(10, 6, '#ffffff', 3, [0, 8, 4]); mk(6, 8, '#ffffff', 1.5, [-9, 3, 2]); }
  else room(0x222222);
  return s;
}
void hexToRgb;
