/* Core bundle entry. The IO bundle shares this three.js instance through window.__GV3D. */
import * as THREE from 'three';
import { Engine, webglSupport } from './engine.js';
import { Doc } from './doc.js';
import * as geometry from './geometry.js';
import * as materials from './materials.js';
import * as modifiers from './modifiers.js';
import * as lighting from './lighting.js';
import * as anim from './anim.js';
import * as camera from './camera.js';
import * as post from './post.js';
import * as textures from './textures.js';
import * as schema from './schema.js';
import * as util from './util.js';
import * as imported from './imported.js';
import { PROFILES } from './profiles.js';
import * as importer from './importer.js';
import * as exporter from './export.js';
import { StudioApp } from './ui/app.js';
import css from './ui/studio3d.css';

const api = { importer, exporter, StudioApp, css, THREE, Engine, Doc, webglSupport, geometry, materials, modifiers, lighting, anim, camera, post, textures, schema, util, imported, PROFILES, version: 1 };
/* Injects the stylesheet once and mounts the workspace. Returns the app (engine, doc, store). */
export function mount(root, opts = {}) {
  if (!document.getElementById('gv3d-style')) { const st = document.createElement('style'); st.id = 'gv3d-style'; st.textContent = css; document.head.append(st); }
  return new StudioApp(root, opts);
}
api.mount = mount;
if (typeof window !== 'undefined') { window.__GV3D = api; window.GalvureStudio3D = Object.assign(window.GalvureStudio3D || {}, api); }
export default api;
