/* Three.js engine: renderer lifecycle, cameras, controls, selection, render loop, frame rendering for export. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { emitter, DEG, clamp } from './util.js';
import { Doc, worldMatrix } from './doc.js';
import { SceneSync } from './scene.js';
import { PROFILES } from './profiles.js';
import { PostPipeline, activePasses, skippedPasses } from './post.js';
import { evaluate, mapTime } from './anim.js';
import { frameState, viewState, fitRect, aspectOf } from './camera.js';
import { registerGeometryIO, NeedsIOError } from './geometry.js';

export function webglSupport() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { ok: false, reason: 'WebGL is not available in this browser or device.' };
    const lose = gl.getExtension('WEBGL_lose_context'); lose?.loseContext();
    return { ok: true, webgl2: !!c.getContext && typeof WebGL2RenderingContext !== 'undefined' };
  } catch (e) { return { ok: false, reason: 'WebGL could not be started: ' + (e.message || e) }; }
}

const FRAME_PAD = 28; // px of context around the camera frame in the viewport
const _v = new THREE.Vector3();

export class Engine {
  /* opts: { host, doc, io(): Promise<ioApi>, font(key): Promise<ArrayBuffer>, labfx, logo, forceNoWebGL } */
  constructor(opts) {
    this.opts = opts; this.host = opts.host; this.doc = opts.doc || new Doc();
    this.ev = emitter(); this.selection = []; this.time = 0; this.playing = false;
    this.disposed = false; this.failed = null; this.lost = false; this.visible = true; this.exporting = false;
    this.dirty = false; this.raf = 0; this.lastFrame = 0; this.lastNow = 0;
    this.images = new Map(); this.hdriTextures = new Map(); this.assetTexts = {}; this.mainLayerProbe = new THREE.Layers();
    this.materialsNeedUpdate = false; this.viewport = { w: 1, h: 1, frame: { x: 0, y: 0, w: 1, h: 1 } };
    this.io = null; this._ioPromise = null; this.mixers = new Map(); this.stats = { fps: 0, triangles: 0, vertices: 0, meshes: 0, calls: 0 };
    this._frames = 0; this._fpsT = 0; this.outlines = []; this.skipped = [];
    this.sync = new SceneSync(this); this.scene = this.sync.scene;
    this._tick = this._tick.bind(this);
    this.init();
  }
  on(t, f) { return this.ev.on(t, f); }
  emit(t, p) { this.ev.emit(t, p); }
  get profileName() { return PROFILES[this.doc.data.prefs.profile] ? this.doc.data.prefs.profile : 'economy'; }
  get profile() { return PROFILES[this.profileName]; }

  /* ---------- setup ---------- */
  init() {
    const sup = this.opts.forceNoWebGL ? { ok: false, reason: 'WebGL is disabled for this session.' } : webglSupport();
    this.cameraP = new THREE.PerspectiveCamera(38, 1, 0.1, 2000); this.cameraO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
    [this.cameraP, this.cameraO].forEach((c) => { c.layers.enable(1); c.layers.enable(2); });
    this.camera = this.cameraP;
    this.sync.tex.setSources({ imageFor: (id) => this.images.get(id) || null, logo: () => this.opts.logo?.() || null });
    this._offDoc = this.doc.on('change', (e) => this.onDocChange(e));
    if (!sup.ok) { this.failed = sup.reason; this.sync.setQuality(this.profileName); this.sync.sync(new Set(['all'])); this.emit('status', { kind: 'unavailable', message: sup.reason }); return; }
    try { this.createRenderer(); } catch (e) { this.failed = 'The 3D renderer could not start: ' + (e.message || e); this.emit('status', { kind: 'unavailable', message: this.failed }); return; }
    this.buildHelpers(); this.buildControls(); this.bindDom();
    this.sync.setQuality(this.profileName); this.applyPrefs();
    this.sync.sync(new Set(['all'])); this.applyCamera(); this.layout(); this.invalidate();
  }
  createRenderer() {
    const canvas = document.createElement('canvas'); canvas.className = 'gv3d-canvas'; canvas.tabIndex = 0; canvas.setAttribute('aria-label', '3D viewport'); canvas.setAttribute('role', 'application');
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: this.profileName === 'high' ? 'high-performance' : 'default' });
    r.setClearColor(0x000000, 0); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;
    this.renderer = r; this.canvas = canvas; this.host.appendChild(canvas);
    this.post = new PostPipeline(r);
    this.maxTex = r.capabilities.maxTextureSize; this.maxRB = r.capabilities.maxRenderbufferSize || this.maxTex;
    this._onLost = (e) => { e.preventDefault(); this.lost = true; cancelAnimationFrame(this.raf); this.raf = 0; this.emit('status', { kind: 'lost', message: 'The graphics context was lost. Trying to recover…' }); };
    this._onRestored = () => { this.lost = false; this.recover(); };
    canvas.addEventListener('webglcontextlost', this._onLost); canvas.addEventListener('webglcontextrestored', this._onRestored);
  }
  recover() {
    try {
      this.sync.resetGPU(); this.post?.dispose(); this.post = new PostPipeline(this.renderer); this.sync.quality = { ...this.sync.quality }; this.sync.envKey = null;
      this.renderer.shadowMap.needsUpdate = true; this.sync.sync(new Set(['all'])); this.emit('status', { kind: 'restored', message: 'Graphics recovered.' }); this.invalidate();
    } catch (e) { this.failed = 'Could not recover the graphics context: ' + (e.message || e); this.emit('status', { kind: 'unavailable', message: this.failed }); }
  }
  /* Used by tests and by users with a flaky driver. */
  simulateContextLoss() { const ext = this._loseExt = this.renderer?.getContext().getExtension('WEBGL_lose_context'); ext?.loseContext(); return !!ext; }
  simulateContextRestore() { const ext = this._loseExt; ext?.restoreContext(); return !!ext; }

  buildHelpers() {
    const css = getComputedStyle(this.host); const line = css.getPropertyValue('--gv3d-grid').trim() || '#3a4252'; const mid = css.getPropertyValue('--gv3d-grid2').trim() || '#262c38';
    this.grid = new THREE.GridHelper(20, 20, new THREE.Color(line), new THREE.Color(mid)); this.grid.material.transparent = true; this.grid.material.opacity = 0.5; this.grid.layers.set(2); this.grid.userData.helper = 'grid';
    this.axes = new THREE.AxesHelper(1.2); this.axes.layers.set(2); this.axes.userData.helper = 'axes'; this.axes.material.depthTest = false; this.axes.renderOrder = 998;
    this.sync.helperRoot.add(this.grid, this.axes);
    // small orientation indicator, drawn in a corner with a scissor
    this.orient = { scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1.35, 1.35, 1.35, -1.35, 0.1, 10) };
    const mk = (dir, color) => { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), dir]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color, depthTest: false })); l.renderOrder = 1; return l; };
    const cols = [0xff5a4d, 0x7fe36b, 0x4da3ff]; const dirs = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
    dirs.forEach((d, i) => { this.orient.scene.add(mk(d, cols[i])); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: letterTex('XYZ'[i], '#' + cols[i].toString(16).padStart(6, '0')), depthTest: false })); s.position.copy(d).multiplyScalar(1.3); s.scale.setScalar(0.5); s.renderOrder = 2; this.orient.scene.add(s); });
    this.orient.cam.position.set(0, 0, 4);
    // outline material shared by all selection outlines
    this.outlineMat = new THREE.ShaderMaterial({
      uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uWidth: { value: 2.2 }, uColor: { value: new THREE.Color('#d4fd4f') } }, side: THREE.BackSide, depthWrite: false, transparent: true,
      vertexShader: 'uniform vec2 uRes; uniform float uWidth; void main(){ vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); vec2 d=normalize((projectionMatrix*vec4(n,0.)).xy+1e-6); p.xy+=d*uWidth*2./uRes*p.w; gl_Position=p; }',
      fragmentShader: 'uniform vec3 uColor; void main(){ gl_FragColor=vec4(uColor,1.); }',
    });
  }
  buildControls() {
    const dom = this.canvas;
    this.orbit = new OrbitControls(this.cameraP, dom); this.orbit.enableDamping = false; this.orbit.screenSpacePanning = true; this.orbit.zoomToCursor = false; this.orbit.minDistance = 0.05; this.orbit.maxDistance = 400;
    this.orbit.addEventListener('change', () => this.onOrbit()); this.orbit.addEventListener('end', () => { this.emit('camera', null); });
    this.tc = new TransformControls(this.cameraP, dom); this.tc.size = 0.8; this.tc.visible = false; this.tc.enabled = false;
    this.proxy = new THREE.Object3D(); this.proxy.name = 'gv3d-proxy'; this.scene.add(this.proxy); this.tcRoot = this.tc.getHelper(); this.tcRoot.userData.helper = 'gizmo'; this.scene.add(this.tcRoot);
    this.tc.addEventListener('dragging-changed', (e) => { this.orbit.enabled = !e.value; this.dragging = e.value; if (e.value) this.beginDrag(); else this.endDrag(); });
    this.tc.addEventListener('objectChange', () => this.onDrag()); this.tc.addEventListener('change', () => this.invalidate());
  }
  bindDom() {
    this.ro = new ResizeObserver(() => { this.layout(); this.invalidate(); }); this.ro.observe(this.host);
    this._onVis = () => { this.visible = !document.hidden; if (this.visible) this.invalidate(); else { cancelAnimationFrame(this.raf); this.raf = 0; this.lastNow = 0; } };
    document.addEventListener('visibilitychange', this._onVis);
    let down = null;
    this.canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), tcAxis: !!this.tc.axis }; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!down || this.dragging || down.tcAxis) { down = null; return; }
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
      if (moved > 4 || e.button !== 0) return; this.clickPick(e);
    });
  }
  /* Layout: canvas fills the host; the camera frame (composition) is the fitted rectangle inside it. */
  layout() {
    if (!this.renderer) return; const w = Math.max(1, this.host.clientWidth); const h = Math.max(1, this.host.clientHeight);
    const aspect = aspectOf(this.doc.data.comp); const fr = fitRect(w, h, aspect, FRAME_PAD); this.viewport = { w, h, frame: fr };
    this.applyPixelRatio(); this.camera.aspect = w / h; this.updateProjection(); this.invalidate(); this.emit('layout', this.viewport);
  }
  applyPixelRatio() {
    const p = this.profile; const dpr = Math.min(window.devicePixelRatio || 1, p.dpr) * p.scale; this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.viewport.w, this.viewport.h, false);
    this.canvas.style.width = this.viewport.w + 'px'; this.canvas.style.height = this.viewport.h + 'px';
    const v = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.post.setSize(v.x, v.y, this.profile.samples); this.outlineMat.uniforms.uRes.value.set(v.x, v.y);
    this.outlineMat.uniforms.uWidth.value = 2 * dpr;
  }
  /* The frame rectangle maps exactly to the exported image: widen the field of view so the frame keeps the document's vertical angle. */
  updateProjection() {
    const c = this.doc.data.camera; const { h, frame } = this.viewport; const k = h / Math.max(1, frame.h);
    const aspect = this.viewport.w / this.viewport.h;
    this.cameraP.fov = 2 * Math.atan(Math.tan(this.pfov() * DEG / 2) * k) / DEG; this.cameraP.aspect = aspect; this.cameraP.near = c.near; this.cameraP.far = c.far; this.cameraP.updateProjectionMatrix();
    const s = this.val('cam:orthoScale', c.orthoScale) * k; this.cameraO.left = -s * aspect; this.cameraO.right = s * aspect; this.cameraO.top = s; this.cameraO.bottom = -s; this.cameraO.near = c.near; this.cameraO.far = c.far; this.cameraO.updateProjectionMatrix();
  }
  pfov() { return this.val('cam:fov', this.doc.data.camera.fov); }
  val(path, d) { const v = this.sync.pose.get(path); return v === undefined ? d : v; }

  /* ---------- camera ---------- */
  applyCamera() {
    if (!this.renderer) return; const c = this.doc.data.camera; const ortho = c.type === 'orthographic';
    this.camera = ortho ? this.cameraO : this.cameraP; if (this.orbit) { this.orbit.object = this.camera; this.tc.camera = this.camera; }
    const pos = this.val('cam:position', c.position); const tgt = this.val('cam:target', c.target);
    for (const cam of [this.cameraP, this.cameraO]) { cam.position.set(pos[0], pos[1], pos[2]); cam.up.set(0, 1, 0); cam.lookAt(tgt[0], tgt[1], tgt[2]); cam.updateMatrixWorld(); }
    if (this.orbit) { this.orbit.target.set(tgt[0], tgt[1], tgt[2]); this._orbitSilent = true; this.orbit.update(); this._orbitSilent = false; }
    this.updateProjection();
  }
  onOrbit() {
    if (this._orbitSilent) return; const c = this.doc.data.camera; const p = this.camera.position; const t = this.orbit.target;
    c.position = [p.x, p.y, p.z]; c.target = [t.x, t.y, t.z]; if (c.type === 'orthographic') { c.orthoScale = Math.max(0.05, c.orthoScale / Math.max(0.01, this.camera.zoom)); this.camera.zoom = 1; }
    this.doc.touch(['camera-live']); this.sync.contactDirty = true; this.invalidate(); this.emit('camera', null);
  }
  setCameraState(state) { Object.assign(this.doc.data.camera, state); this.doc.touch(['camera']); }
  aspect() { return aspectOf(this.doc.data.comp); }
  setView(name) { this.setCameraState(viewState(this.doc.data.camera, name)); this.doc.commit('Camera view'); }
  frame(ids) { const box = ids?.length ? this.boundsOf(ids) : this.contentBounds(); if (!box || box.isEmpty()) return false; this.setCameraState(frameState(this.doc.data.camera, box, this.aspect())); this.doc.commit('Frame'); return true; }
  frameSelection() { return this.frame(this.selection.length ? this.selection : null); }

  /* ---------- bounds ---------- */
  contentBounds() { return this.boundsOf(null); }
  boundsOf(ids) {
    const box = new THREE.Box3(); const roots = ids ? ids.map((i) => this.sync.entries.get(i)?.obj).filter(Boolean) : [this.sync.content];
    this.sync.content.updateMatrixWorld(true); const b = new THREE.Box3();
    for (const root of roots) root.traverse((o) => {
      if (!(o.isMesh || o.isPoints || o.isLine) || o.userData.helper || o.userData.outline || o.userData.placeholder === undefined && o.userData.noBounds) return;
      if (!o.geometry?.attributes?.position) return; let ok = true; for (let p = o; p; p = p.parent) if (p.visible === false) { ok = false; break; } if (!ok) return;
      if (o.isInstancedMesh) { o.computeBoundingBox?.(); if (o.boundingBox) box.union(b.copy(o.boundingBox).applyMatrix4(o.matrixWorld)); return; }
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (o.geometry.boundingBox) box.union(b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    });
    return box;
  }
  sceneExtent() { const b = this.contentBounds(); if (!b || b.isEmpty()) return 6; const s = b.getSize(_v); return clamp(Math.max(s.x, s.y, s.z) * 1.2, 4, 60); }

  /* ---------- selection ---------- */
  setSelection(ids, { silent = false } = {}) {
    const keep = [...new Set(ids)].filter((i) => this.doc.node(i) && i !== 'root'); if (keep.length === this.selection.length && keep.every((v, i) => v === this.selection[i])) return;
    this.selection = keep; this.refreshGizmo(); this.refreshOutlines(); if (!silent) this.emit('selection', keep); this.invalidate();
  }
  select(id, additive = false) { if (id == null) return this.setSelection(additive ? this.selection : []); if (additive) { const s = this.selection.includes(id) ? this.selection.filter((x) => x !== id) : [...this.selection, id]; this.setSelection(s); } else this.setSelection([id]); }
  isLockedChain(id) { for (let n = this.doc.node(id); n && n.id !== 'root'; n = this.doc.node(n.parent)) if (n.locked) return true; return false; }
  pick(clientX, clientY, { exact = false } = {}) {
    if (!this.renderer) return null; const rect = this.canvas.getBoundingClientRect(); const x = ((clientX - rect.left) / rect.width) * 2 - 1; const y = -((clientY - rect.top) / rect.height) * 2 + 1;
    const rc = new THREE.Raycaster(); rc.setFromCamera({ x, y }, this.camera); rc.params.Line.threshold = 0.05; rc.params.Points.threshold = 0.05;
    this.camera.updateMatrixWorld(); this.sync.content.updateMatrixWorld(true);
    rc.layers.set(0); const hits = rc.intersectObject(this.sync.content, true).filter((h) => this.hitOk(h.object));
    rc.layers.set(2); const lh = rc.intersectObject(this.sync.content, true).filter((h) => h.object.userData.helper === 'light');
    const best = [...hits, ...lh].sort((a, b) => a.distance - b.distance)[0]; if (!best) return null;
    let id = null; for (let o = best.object; o; o = o.parent) if (o.userData.nodeId && this.doc.node(o.userData.nodeId)) { id = o.userData.nodeId; break; }
    if (!id) return null;
    if (!exact) { // a click inside an imported model selects the model; Alt-click selects the exact part
      for (let n = this.doc.node(id); n && n.id !== 'root'; n = this.doc.node(n.parent)) if (n.type === 'model') { id = n.id; break; }
    }
    return id;
  }
  hitOk(o) { if (o.userData.outline || o.userData.helper || o.userData.placeholder === false) return false; for (let p = o; p; p = p.parent) if (p.visible === false) return false; return true; }
  clickPick(e) {
    const id = this.pick(e.clientX, e.clientY, { exact: e.altKey }); const add = e.shiftKey || e.metaKey || e.ctrlKey;
    if (!id) { if (!add) this.setSelection([]); return; } if (this.isLockedChain(id)) { this.emit('notice', 'That object is locked. Unlock it in the hierarchy to edit it.'); return; }
    this.select(id, add);
  }

  /* ---------- gizmo / transform ---------- */
  setTool(tool) { this.doc.data.prefs.tool = tool; this.refreshGizmo(); this.emit('tool', tool); }
  refreshGizmo() {
    if (!this.tc) return; const tool = this.doc.data.prefs.tool; const ids = this.editable(); const mode = { move: 'translate', rotate: 'rotate', scale: 'scale' }[tool];
    if (!mode || !ids.length) { this.tc.detach(); this.tc.visible = false; this.tc.enabled = false; this.tcRoot.visible = false; this.invalidate(); return; }
    this.placeProxy(ids); this.tc.setMode(mode); this.tc.setSpace(this.doc.data.prefs.space === 'local' && ids.length === 1 ? 'local' : 'world');
    const sn = this.doc.data.prefs.snap; this.tc.setTranslationSnap(sn.on ? sn.move : null); this.tc.setRotationSnap(sn.on ? sn.rotate * DEG : null); this.tc.setScaleSnap(sn.on ? sn.scale : null);
    this.tc.attach(this.proxy); this.tc.visible = true; this.tc.enabled = true; this.tcRoot.visible = true; this.invalidate();
  }
  editable() { return this.doc.topmost(this.selection).filter((id) => !this.isLockedChain(id) && this.doc.node(id)?.type !== 'root'); }
  placeProxy(ids) {
    this.sync.content.updateMatrixWorld(true);
    const wp = ids.map((id) => { const o = this.sync.entries.get(id)?.obj; return o ? o.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(); });
    const c = new THREE.Vector3(); wp.forEach((p) => c.add(p)); c.divideScalar(Math.max(1, wp.length)); this.proxy.position.copy(c); this.proxy.scale.set(1, 1, 1);
    if (ids.length === 1 && this.doc.data.prefs.space === 'local') { const o = this.sync.entries.get(ids[0])?.obj; o?.getWorldQuaternion(this.proxy.quaternion); } else this.proxy.quaternion.identity();
    this.proxy.updateMatrixWorld(true);
  }
  parentContent(id) {
    const n = this.doc.node(id); const pid = n.parent; if (!pid || pid === 'root') return new THREE.Matrix4();
    const m = worldMatrix(this.doc.data, pid); const p = this.doc.node(pid).pivot || [0, 0, 0]; return m.multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  }
  beginDrag() {
    if (!this.dragging) return; this.drag = { start: this.proxy.matrixWorld.clone(), items: this.editable().map((id) => ({ id, world: worldMatrix(this.doc.data, id), parentInv: this.parentContent(id).invert() })) };
    this.drag.startInv = this.drag.start.clone().invert();
  }
  onDrag() {
    if (!this.drag) return; this.proxy.updateMatrixWorld(true); const delta = this.proxy.matrixWorld.clone().multiply(this.drag.startInv); const q = new THREE.Quaternion(); const p = new THREE.Vector3(); const s = new THREE.Vector3(); const e = new THREE.Euler();
    for (const it of this.drag.items) {
      const n = this.doc.node(it.id); if (!n) continue; const local = it.parentInv.clone().multiply(delta.clone().multiply(it.world)); local.decompose(p, q, s); e.setFromQuaternion(q, 'XYZ');
      // keep the angle on the same branch as the previous value to avoid 360 degree jumps
      const rot = [e.x / DEG, e.y / DEG, e.z / DEG].map((v, i) => { const prev = n.rotation[i]; return v + Math.round((prev - v) / 360) * 360; });
      n.position = [p.x, p.y, p.z]; n.rotation = rot; n.scale = [s.x, s.y, s.z]; if (n.rest && n.src) { /* imported: rest pose stays for reset */ }
    }
    this.doc.touch(['transform'], this.drag.items.map((i) => i.id)); this.emit('drag', null);
  }
  endDrag() { if (this.drag) { this.drag = null; this.doc.commit('Transform'); this.refreshGizmo(); } }

  /* ---------- selection outline ---------- */
  refreshOutlines() {
    for (const o of this.outlines) { o.parent?.remove(o); } this.outlines = []; if (!this.renderer) return;
    if (!this.doc.data.prefs.outline) return;
    const meshes = new Set(); for (const id of this.selection) { const n = this.doc.node(id); if (!n) continue; if (n.type === 'mesh') meshes.add(id); else for (const m of this.doc.meshesUnder([id])) meshes.add(m); }
    for (const id of meshes) {
      const e = this.sync.entries.get(id); const m = e?.mesh; if (!m || !m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.geometry.attributes.normal || !m.visible) continue;
      const h = new THREE.Mesh(m.geometry, this.outlineMat); h.userData.outline = true; h.userData.helper = 'outline'; h.raycast = () => {}; h.renderOrder = 5; h.castShadow = false; h.receiveShadow = false; h.layers.set(1); m.add(h); this.outlines.push(h);
    }
    for (const id of this.selection) { const e = this.sync.entries.get(id); if (e?.helper) e.helper.material.opacity = 1; }
  }
  setHelpersVisible(v) {
    this.sync.helperRoot.visible = v; this.outlines.forEach((o) => { o.visible = v; }); if (this.tcRoot) this.tcRoot.visible = v && this.tc.enabled;
    for (const e of this.sync.entries.values()) if (e.helper) e.helper.visible = v;
  }

  /* ---------- document changes ---------- */
  onDocChange({ kinds, ids }) {
    if (this.disposed) return; const k = kinds;
    if (k.has('camera-live')) { this.invalidate(); return; }
    if (k.has('all') || k.has('structure')) { this.setSelection(this.selection.filter((i) => this.doc.node(i)), { silent: false }); }
    if (k.has('prefs') || k.has('all')) { const changed = this.applyPrefs(); if (changed) k.add('all'); }
    const scene = new Set([...k].filter((x) => ['all', 'structure', 'transform', 'geometry', 'modifiers', 'material', 'light', 'env', 'anim'].includes(x)));
    if (scene.size && this.renderer) { this.sync.setPose(this.poseAt(this.time)); this.sync.sync(scene, ids); }
    else if (scene.size) { this.sync.sync(scene, ids); }
    if (k.has('camera') || k.has('all') || k.has('comp')) { if (k.has('comp') || k.has('all')) this.layout(); this.applyCamera(); }
    if (k.has('all') || k.has('structure') || k.has('geometry') || k.has('modifiers') || k.has('transform') || k.has('material')) { if (!this.dragging) { this.refreshOutlines(); this.refreshGizmo(); } }
    if (k.has('all') || k.has('anim') || k.has('structure')) this.syncMixers();
    this.invalidate(); this.emit('change', { kinds: k, ids });
  }
  applyPrefs() {
    const pr = this.doc.data.prefs; let changed = false; if (!this.renderer) return false;
    const prof = this.profileName; if (this._lastProfile !== prof) { this._lastProfile = prof; changed = this.sync.setQuality(prof) || changed; if (this.canvas) { this.applyPixelRatio(); this.renderer.shadowMap.needsUpdate = true; } this.emit('profile', prof); }
    this.grid.visible = pr.grid; this.axes.visible = pr.axes; this.sync.helperRoot.visible = true; this.refreshGizmo(); this.refreshOutlines();
    for (const e of this.sync.entries.values()) if (e.helper) e.helper.visible = pr.helpers;
    this.invalidate(); return changed;
  }
  poseAt(t) { return this.doc.data.anim.tracks.length ? evaluate(this.doc.data.anim, t) : new Map(); }

  /* ---------- animation ---------- */
  setTime(t, { silent = false } = {}) {
    const a = this.doc.data.anim; this.time = clamp(t, 0, Math.max(a.duration + (a.delay || 0), 0.001)); this.applyTime(); if (!silent) this.emit('time', this.time);
  }
  applyTime() {
    const a = this.doc.data.anim; const pose = this.poseAt(this.time); this.sync.setPose(pose); this.sync.sync(new Set(['anim'])); this.syncModifierTracks(pose); this.applyMixers(); this.applyCamera();
    if (this.dragging) return; this.invalidate(); void a;
  }
  syncModifierTracks(pose) { const ids = new Set(); for (const k of pose.keys()) { const m = /^n:([^:]+):mod\./.exec(k); if (m) ids.add(m[1]); } if (ids.size) this.sync.sync(new Set(['modifiers']), [...ids]); }
  play() { if (this.playing) return; const a = this.doc.data.anim; if (a.loop === 'once' && this.time >= a.duration + (a.delay || 0) - 1e-6) this.time = 0; this.playing = true; this.lastNow = 0; this.emit('play', true); this.invalidate(); }
  pause() { if (!this.playing) return; this.playing = false; this.emit('play', false); }
  toggle() { this.playing ? this.pause() : this.play(); }
  syncMixers() {
    this.mixers.clear(); const clips = this.doc.data.anim.clips || [];
    for (const c of clips) {
      const e = this.sync.entries.get(c.node); const tpl = e && this.sync.assets.get(e.assetId); const clip = tpl?.animations?.[c.clip]; if (!e?.inst || !clip) continue;
      let m = this.mixers.get(c.node); if (!m) { m = new THREE.AnimationMixer(e.inst); this.mixers.set(c.node, m); }
      const act = m.clipAction(clip); act.play(); act.paused = true; act.userData = c; this.mixers.get(c.node).acts = (this.mixers.get(c.node).acts || []).concat(act);
    }
  }
  applyMixers() {
    for (const m of this.mixers.values()) for (const act of m.acts || []) {
      const c = act.userData; const dur = act.getClip().duration || 1; let t = (this.time - (c.offset || 0)) * (c.speed ?? 1); act.enabled = c.enabled !== false && t >= 0;
      t = c.loop === false ? clamp(t, 0, dur) : ((t % dur) + dur) % dur; act.time = t; m.update(0);
    }
  }

  /* ---------- render loop ---------- */
  invalidate() { if (this.disposed || !this.renderer || this.lost || this.failed) return; this.dirty = true; if (!this.raf && this.visible && !this.exporting) this.raf = requestAnimationFrame(this._tick); }
  _tick(now) {
    this.raf = 0; if (this.disposed || this.lost || this.exporting) return;
    if (this.playing) {
      const dt = this.lastNow ? (now - this.lastNow) / 1000 : 0; this.lastNow = now; const interval = 1000 / this.profile.fps;
      if (!this.lastFrame || now - this.lastFrame >= interval - 2) { this.lastFrame = now; this.advance(dt + (this._carry || 0)); this._carry = 0; } else this._carry = (this._carry || 0) + dt;
    }
    if (this.dirty) { this.dirty = false; this.renderViewport(now); }
    if (this.playing || this.dirty) this.raf = requestAnimationFrame(this._tick);
  }
  advance(dt) {
    const a = this.doc.data.anim; const end = a.duration + (a.delay || 0); let t = this.time + dt;
    if (a.loop === 'once' && t >= end) { this.time = end; this.applyTime(); this.pause(); this.emit('time', this.time); return; }
    if (a.loop !== 'once' && a.repeat > 0) { const span = (a.loop === 'pingpong' ? 2 : 1) * a.duration * a.repeat + (a.delay || 0); if (t >= span) { this.time = end; this.applyTime(); this.pause(); this.emit('time', this.time); return; } }
    this.time = t > 1e6 ? 0 : t; this.applyTime(); this.emit('time', this.time); this.dirty = true; void mapTime;
  }
  passes(forExport = false) { return activePasses(this.doc.data.post.stack, this.profileName, forExport); }
  renderViewport(now = 0) {
    if (!this.renderer || this.lost) return; const t0 = performance.now();
    this.updateCamClip(); if (this.sync.contactDirty) { this.sync.contactDirty = false; this.sync.syncGround(); }
    this.tcRoot && (this.tcRoot.visible = this.tc.enabled && this.doc.data.prefs.tool !== 'select');
    const passes = this.passes(); this.skipped = skippedPasses(this.doc.data.post.stack, this.profileName);
    this.drawScene(this.camera, passes, this.time);
    this.drawOrientation();
    this.stats.calls = this.renderer.info.render.calls; this.stats.triangles = this.sync.stats.triangles; this.stats.vertices = this.sync.stats.vertices; this.stats.meshes = this.sync.stats.meshes;
    this._frames++; if (now - this._fpsT > 1000) { this.stats.fps = Math.round((this._frames * 1000) / Math.max(1, now - this._fpsT)); this._frames = 0; this._fpsT = now; this.emit('stats', this.stats); }
    this.stats.ms = performance.now() - t0; this.emit('rendered', null);
  }
  updateCamClip() { /* near/far follow scene extent so large imports are not clipped */ const ext = this.sceneExtent(); const c = this.doc.data.camera; const far = Math.max(c.far, ext * 40); if (this.cameraP.far !== far) { this.cameraP.far = this.cameraO.far = far; this.cameraP.updateProjectionMatrix(); this.cameraO.updateProjectionMatrix(); } }
  drawScene(cam, passes, time) {
    const r = this.renderer; r.setRenderTarget(null);
    if (this.materialsNeedUpdate) { this.materialsNeedUpdate = false; this.sync.mats.forEach((m) => { m.needsUpdate = true; }); this.sync.entries.forEach((e) => { if (e.mesh) [].concat(e.mesh.material).forEach((m) => { m.needsUpdate = true; }); }); }
    if (passes.length) { this.post.render(this.scene, cam, passes, { time, labfx: this.opts.labfx || null, labSource: this.opts.labSource || null }); }
    else { r.autoClear = true; r.render(this.scene, cam); }
  }
  drawOrientation() {
    if (!this.doc.data.prefs.orient || this.exporting) return; const r = this.renderer; const size = Math.round(Math.min(96, this.viewport.w * 0.2) * Math.min(window.devicePixelRatio || 1, this.profile.dpr) * this.profile.scale); if (size < 24) return;
    const buf = r.getDrawingBufferSize(new THREE.Vector2()); this.orient.scene.quaternion.copy(this.camera.quaternion).invert();
    r.setRenderTarget(null); r.autoClear = false; r.setScissorTest(true); r.setViewport(buf.x - size - 8, buf.y - size - 8, size, size); r.setScissor(buf.x - size - 8, buf.y - size - 8, size, size);
    r.clearDepth(); r.render(this.orient.scene, this.orient.cam); r.setScissorTest(false); r.setViewport(0, 0, buf.x, buf.y); r.autoClear = true;
  }
  /* Orientation indicator hit areas are decorative; no interaction. */

  /* ---------- frame rendering for export / thumbnails ---------- */
  /* Prepares quality for export. Returns a restore function. */
  beginExport({ profile = 'high' } = {}) {
    this.exporting = true; cancelAnimationFrame(this.raf); this.raf = 0; const prevPlaying = this.playing; this.playing = false; const prevTime = this.time;
    const prevQ = this.profileName; this.sync.setQuality(profile, true); this.sync.sync(new Set(['all'])); this.setHelpersVisible(false);
    const prevBG = this.scene.background; this.renderer.shadowMap.needsUpdate = true; const sel = this.selection;
    return () => { this.exporting = false; this.sync.setQuality(prevQ); this.sync.sync(new Set(['all'])); this.setHelpersVisible(true); this.applyPrefs(); this.layout(); this.time = prevTime; this.playing = prevPlaying; this.sync.setPose(this.poseAt(prevTime)); this.sync.sync(new Set(['anim'])); this.applyCamera(); this.sync.syncEnvironment(); void prevBG; this.setSelection(sel); this.refreshOutlines(); this.invalidate(); };
  }
  maxEdge() { return Math.min(this.maxTex, this.maxRB, 8192); }
  /* Renders one frame at the exact pixel size into a 2D canvas. opts: width,height,time,transparent,background('scene'|'color'|'transparent'),color,aa */
  renderFrame({ width, height, time = this.time, transparent = false, color = '#ffffff', bgMode = 'scene', flatten = false, passes = null, into = null, aa = 'standard' } = {}) {
    const r = this.renderer; const lim = this.maxEdge(); let w = Math.round(width); let h = Math.round(height); const ss = aa === 'high' && Math.max(w, h) * 2 <= lim ? 2 : 1; const warn = [];
    if (Math.max(w, h) > lim) { const k = lim / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); warn.push('Output size was reduced to ' + w + '×' + h + ' px, the maximum this device supports.'); }
    const rw = w * ss; const rh = h * ss; const prevPR = r.getPixelRatio(); const size = r.getSize(new THREE.Vector2());
    r.setPixelRatio(1); r.setSize(rw, rh, false); this.post.setSize(rw, rh, 4);
    const pose = this.poseAt(time); this.sync.setPose(pose); this.sync.sync(new Set(['anim'])); this.syncModifierTracks(pose); this.applyMixersAt(time);
    // camera for the exact output aspect
    const c = this.doc.data.camera; const cam = c.type === 'orthographic' ? this.cameraO : this.cameraP; const asp = w / h; const cp = pose.get('cam:position') || c.position; const ct = pose.get('cam:target') || c.target;
    const keep = { pos: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, aspect: cam.aspect, l: cam.left, r: cam.right, t: cam.top, b: cam.bottom };
    cam.position.set(cp[0], cp[1], cp[2]); cam.lookAt(ct[0], ct[1], ct[2]);
    if (cam.isPerspectiveCamera) { cam.fov = pose.get('cam:fov') ?? c.fov; cam.aspect = asp; } else { const s = pose.get('cam:orthoScale') ?? c.orthoScale; cam.left = -s * asp; cam.right = s * asp; cam.top = s; cam.bottom = -s; }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const bg = this.scene.background; const bgInt = this.scene.backgroundIntensity; const fog = this.scene.fog;
    if (transparent) { this.scene.background = null; } else if (bgMode === 'color') this.scene.background = new THREE.Color(color);
    r.setClearColor(0x000000, 0);
    this.sync.syncGround(); this.updateCamClip();
    this.drawScene(cam, passes || this.passes(true), time);
    // read back into a 2D canvas
    const out = into || document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d', { alpha: true }); x.clearRect(0, 0, w, h);
    if (flatten) { x.fillStyle = color || '#ffffff'; x.fillRect(0, 0, w, h); }
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, rw, rh, 0, 0, w, h);
    // restore
    this.scene.background = bg; this.scene.backgroundIntensity = bgInt; this.scene.fog = fog; cam.position.copy(keep.pos); cam.quaternion.copy(keep.q);
    if (cam.isPerspectiveCamera) { cam.fov = keep.fov; cam.aspect = keep.aspect; } else { cam.left = keep.l; cam.right = keep.r; cam.top = keep.t; cam.bottom = keep.b; }
    cam.updateProjectionMatrix(); r.setPixelRatio(prevPR); r.setSize(size.x, size.y, false);
    return { canvas: out, width: w, height: h, warnings: warn };
  }
  applyMixersAt(t) { const keep = this.time; this.time = t; this.applyMixers(); this.time = keep; }
  /* Small preview for project cards. Works while the viewport is visible; never leaves helpers in the image. */
  thumbnail(maxEdge = 256) {
    if (!this.renderer || this.lost) return null; const asp = this.aspect(); const w = asp >= 1 ? maxEdge : Math.round(maxEdge * asp); const h = asp >= 1 ? Math.round(maxEdge / asp) : maxEdge;
    this.setHelpersVisible(false); let out = null; try { out = this.renderFrame({ width: w, height: h, time: this.time, passes: this.passes() }).canvas; } finally { this.setHelpersVisible(true); this.refreshGizmo(); this.layout(); this.applyCamera(); this.invalidate(); }
    return out;
  }

  /* ---------- assets ---------- */
  setImage(id, source) { this.images.set(id, source); this.sync.tex.disposeAll(); this.sync.mats.forEach((m) => m.dispose()); this.sync.mats.clear(); this.doc.touch(['material']); }
  setHDRI(id, tex) { this.hdriTextures.set(id, tex); this.sync.envKey = null; this.sync.envCache.delete('hdri|' + id); this.doc.touch(['env']); }
  setAssetText(id, text) { this.assetTexts[id] = { text }; }
  /* Called by the scene when a geometry needs the loader bundle or a font. */
  async ensureIO() { if (!this.io) { if (!this.opts.io) throw new Error('The import tools are not available.'); this.io = await this.opts.io(); registerGeometryIO({ svg: this.io.svgGeometry, text: this.io.textGeometry }); } return this.io; }
  needIO(err) {
    if (this._ioWait) return; this._ioWait = true;
    (async () => {
      try {
        await this.ensureIO();
        if (err?.needsFont && this.io && !this.io.hasFont(err.needsFont)) { const buf = await this.opts.font?.(err.needsFont); if (buf) this.io.registerFont(err.needsFont, buf); else throw new Error('The font ' + err.needsFont + ' is not available.'); }
      } catch (e) { this.emit('notice', 'Could not load the extrusion tools: ' + (e.message || e)); this._ioWait = false; return; }
      this._ioWait = false; this.sync.clearGeometryCache(); this.sync.sync(new Set(['geometry'])); this.refreshOutlines(); this.invalidate();
    })();
    void NeedsIOError;
  }

  /* ---------- teardown ---------- */
  dispose() {
    if (this.disposed) return; this.disposed = true; cancelAnimationFrame(this.raf); this._offDoc?.(); this.ro?.disconnect(); document.removeEventListener('visibilitychange', this._onVis);
    this.tc?.dispose(); this.orbit?.dispose(); this.sync.disposeAll(); this.post?.dispose(); this.outlineMat?.dispose();
    this.orient?.scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
    this.grid?.geometry.dispose(); this.grid?.material.dispose(); this.axes?.geometry.dispose(); this.axes?.material.dispose();
    this.hdriTextures.forEach((t) => t.dispose?.()); this.hdriTextures.clear(); this.images.clear();
    if (this.canvas) { this.canvas.removeEventListener('webglcontextlost', this._onLost); this.canvas.removeEventListener('webglcontextrestored', this._onRestored); }
    if (this.renderer) { this.renderer.dispose(); this.renderer.forceContextLoss?.(); this.canvas.remove(); }
    this.ev.clear(); this.renderer = null;
  }
  resourceCounts() { const i = this.renderer?.info; return { geometries: i?.memory.geometries ?? 0, textures: i?.memory.textures ?? 0, programs: i?.programs?.length ?? 0, entries: this.sync.entries.size, materials: this.sync.mats.size }; }
}

function letterTex(ch, color) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = color; x.font = '700 40px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 32, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
