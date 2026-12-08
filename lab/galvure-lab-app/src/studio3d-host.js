/* Native 3D workspace lifecycle and shared header commands. */
(function () {
'use strict';
if (typeof TOOL === 'undefined' || TOOL.id !== 'galvure-lab-app') return;
const body = document.body;
let app = null, mounting = null, root = null, pending = null, classic = false, saveTimer = 0, editorMounted = false, switching = false;
const $ = (id) => document.getElementById(id);
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src + '. Check your connection and reload.')); document.head.append(s); });
let coreP = null, ioP = null, sharedAssetStore = null;
const loadCore = () => coreP || (coreP = loadScript('lib/studio3d.js?v=1').then(() => window.GalvureStudio3D).catch((e) => { coreP = null; throw e; }));
const loadIO = () => ioP || (ioP = loadCore().then(() => loadScript('lib/studio3d-io.js?v=1')).then(() => window.__GV3D_IO).catch((e) => { ioP = null; throw e; }));
const assetStore = async () => {
  const G = await loadCore();
  return sharedAssetStore ||= new G.importer.AssetStore();
};
const isActive = () => body.dataset.studio === '3d' && !body.classList.contains('inhome') && !(typeof HOME !== 'undefined' && HOME.open);
const nativeOn = () => !classic && editorMounted && isActive();
const blank = () => window.GalvureStudio3D.schema.newDoc('Untitled 3D scene');

/* ---------- Lab effect adapter: runs existing 2D image treatments on a rendered frame ---------- */
const FXCATS = new Set(['Image treatments', 'Distortion & repetition', 'Color adjustments', 'Surface & light']);
const fxItems = () => (typeof LABX !== 'undefined' && LABX.items ? LABX.items.filter((i) => FXCATS.has(i.cat) && !i.three) : []);
const labfxLooks = () => fxItems().map((i) => [i.id, i.name]);
function labfx(canvas, params) {
  try {
    const item = fxItems().find((i) => i.id === params.look); if (!item || typeof engRender !== 'function') return null;
    const st = {}; item.apply(st); const W = canvas.width, H = canvas.height; const out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d'); x.drawImage(canvas, 0, 0);
    const res = document.createElement('canvas'); res.width = W; res.height = H; engRender(item.fx, res, W, H, st, 0, out);
    const mix = params.mix == null ? 1 : params.mix; if (mix >= 0.999) return res; const f = document.createElement('canvas'); f.width = W; f.height = H; const fx = f.getContext('2d'); fx.drawImage(canvas, 0, 0); fx.globalAlpha = mix; fx.drawImage(res, 0, 0); return f;
  } catch (e) { console.warn('[3D Studio] Lab effect failed', e); return null; }
}

/* ---------- mounting ---------- */
function persist() { clearTimeout(saveTimer); if (typeof saveMark === 'function') saveMark('unsaved'); saveTimer = setTimeout(() => { if (typeof autosave === 'function') autosave(true); }, 900); }
async function ensure() {
  if (app) return app; if (mounting) return mounting;
  mounting = (async () => {
    const G = await loadCore(); root = document.createElement('div'); root.id = 'gv3d-root'; root.classList.add('gv-hosted'); const host = document.querySelector('.app'); host.append(root);
    app = G.mount(root, { store: await assetStore(), io: loadIO, font: (k) => fetch('fonts/' + k + '.ttf').then((r) => { if (!r.ok) throw new Error('Font file not found'); return r.arrayBuffer(); }), labfx, labfxLooks, gifEncode: typeof gifEncode === 'function' ? gifEncode : null, onChange: persist, onHistory: syncHeader });
    app.importBtn.title = 'Import a supported 3D model or scene asset. For Blender projects, export as GLB first.';
    applyMode();
    app.importBtn.hidden = true;
    app.exportBtn.hidden = true;
    const share = document.createElement('button');
    share.type = 'button';
    share.className = 'gv-btn';
    share.textContent = 'Save preview to project';
    share.disabled = !app.engine.renderer;
    share.onclick = () => {
      const preview = app.engine.thumbnail(720);
      if (preview) window.dispatchEvent(new CustomEvent('galvure-scene-preview', { detail: preview.toDataURL('image/png') }));
    };
    const images = document.createElement('button');
    images.type = 'button';
    images.className = 'gv-btn';
    images.textContent = 'Project images';
    images.onclick = () => window.dispatchEvent(new CustomEvent('galvure-pick-scene-image', { detail: file => app.importFiles([file]) }));
    app.toolbar.append(images, share);
    await app.loadDoc(pending || blank()); pending = null; applyMode(); syncHeader(); return app;
  })().catch((e) => { mounting = null; if (root) { root.remove(); root = null; } app = null; classic = true; applyMode(); if (typeof say === 'function') say('The 3D Studio could not load: ' + (e.message || e), 1); throw e; }).then((a) => { mounting = null; return a; });
  return mounting;
}
function release() {
  if (!app) return; pending = app.doc.toJSON(); app.dispose(); app = null; root?.remove(); root = null; classic = false; restoreInactiveRegions(); body.dataset.gv3d = 'off';
}
const inactiveRegions = new Map();
function applyMode() {
  const on = nativeOn();
  if (root) root.hidden = !on;
  app?.setActive?.(on);
  body.dataset.gv3d = on ? 'on' : 'off';
  const editor = document.querySelector('.app');
  const regions = new Set([...editor.children, ...['stage','lib','panel','tlpanel','ftool','mtabs'].map($).filter(Boolean)]);
  if (on) {
    for (const region of regions) {
      if (region === root || region.contains(root) || inactiveRegions.has(region)) continue;
      inactiveRegions.set(region, {
        inert: region.inert,
        display: region.style.getPropertyValue('display'),
        priority: region.style.getPropertyPriority('display')
      });
      region.inert = true;
      region.style.setProperty('display', 'none', 'important');
    }
  } else restoreInactiveRegions();
}
function restoreInactiveRegions() {
  for (const [region, previous] of inactiveRegions) {
    region.inert = previous.inert;
    if (previous.display) region.style.setProperty('display', previous.display, previous.priority);
    else region.style.removeProperty('display');
  }
  inactiveRegions.clear();
}
const frame2d = frame;
frame = function renderWorkspace(now) {
  if (nativeOn()) {
    frame.l = now;
    frame.paintKey = '';
    requestAnimationFrame(frame);
    return;
  }
  frame2d(now);
};
function syncHeader() { if (!app || !nativeOn()) return; const u = $('undo'), r = $('redo'); if (u) u.disabled = !app.doc.canUndo; if (r) r.disabled = !app.doc.canRedo; }
async function sync() {
  if (switching || !editorMounted) return; switching = true;
  try { if (isActive()) { await ensure(); applyMode(); } else if (app) release(); } catch (e) { /* message shown by ensure */ } finally { switching = false; }
}

/* ---------- project integration ---------- */
const oldPack = projPack; projPack = function () { const o = oldPack.apply(this, arguments); if (app) o.scene3d = app.doc.toJSON(); else if (pending) o.scene3d = pending; return o; };
const oldOpen = projOpen; projOpen = async function (o) {
  const r = await oldOpen.apply(this, arguments); const data = o && o.scene3d ? o.scene3d : null; pending = data;
  if (app) { await app.loadDoc(data || blank()); pending = null; applyMode(); }
  return r;
};
const oldNew = projNew; projNew = function () { const r = oldNew.apply(this, arguments); pending = null; classic = false; if (app) app.loadDoc(blank()).then(applyMode); return r; };
const oldThumb = thumbNow; thumbNow = function () { if (nativeOn() && app?.engine.renderer) { try { const c = app.engine.thumbnail(360); if (c) return c.toDataURL('image/jpeg', 0.82); } catch (e) { /* fall back */ } } return oldThumb.apply(this, arguments); };

/* Header actions go to the 3D workspace while it is in front. */
document.addEventListener('click', (e) => {
  if (!app || !nativeOn()) return; const t = e.target.closest && e.target.closest('#imp,#exp,#undo,#redo'); if (!t) return;
  e.stopImmediatePropagation(); e.preventDefault(); if (t.id === 'imp') app.pickFiles(); else if (t.id === 'exp') app.exportDialog(); else if (t.id === 'undo') app.undo(); else app.redo();
}, true);
document.addEventListener('keydown', (e) => {
  if (!app || !nativeOn() || !(e.ctrlKey || e.metaKey)) return; const k = e.key.toLowerCase(); const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName); if (inField) return;
  if (k === 'z' || k === 'y') { e.stopImmediatePropagation(); e.preventDefault(); if (k === 'y' || e.shiftKey) app.redo(); else app.undo(); }
}, true);

new MutationObserver(() => sync()).observe(body, { attributes: true, attributeFilter: ['data-studio', 'class'] });
window.addEventListener('galvure-editor-mounted', () => { editorMounted = true; sync(); });
window.addEventListener('pagehide', () => { if (app) pending = app.doc.toJSON(); });
Object.assign(window.__lab || {}, { studio3d: { get app() { return app; }, ensure, release, assetStore, get active() { return nativeOn(); }, setClassic(v) { classic = !!v; applyMode(); } } });
if (document.readyState !== 'loading') setTimeout(sync, 0); else document.addEventListener('DOMContentLoaded', () => sync());
})();
