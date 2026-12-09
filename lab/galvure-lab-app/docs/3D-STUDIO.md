# GALVURE Lab — 3D Studio

A Three.js 3D design workspace inside the existing Lab app. Opens from the **3D** workspace switch (`?studio=3d`). The earlier layer-based 3D tools stay available through the **Classic layers** button (and **Back to 3D scene**).

## Layout
- Top toolbar: add, select/move/rotate/scale, world/local, snap, views, undo/redo, import/export, quality profile, helper toggles.
- Left: hierarchy (drag to reorder, rename, hide, lock) and libraries (geometry, materials, textures, effects, lighting, scenes, assets).
- Centre: WebGL viewport with composition frame that matches export exactly.
- Right: contextual inspector — only sections that apply to the selection. Controls keep a fixed compact size; extra width becomes extra columns.
- Bottom: timeline (collapsed until used).

## Quality profiles
Economy (default: no shadows, low pixel ratio, 30 fps cap, light geometry), Balanced, High. The renderer only draws when something changes, pauses when the tab is hidden, and recovers from WebGL context loss. If WebGL is unavailable the scene can still be edited and scene packages exported; image/video export explains the limitation.

## Source layout
- `studio3d/src/` — engine, scene sync, document model (plain JSON, schema v1, migration), geometry, materials, textures, modifiers, lighting, camera, post-processing, animation, importer, exporter, UI.
- `lib/studio3d.js` (core) and `lib/studio3d-io.js` (loaders/exporters, loaded on first import/export) are build outputs: `cd studio3d && npm ci && npm run build`.
- `src/studio3d-host.js` connects the studio to project save/open, autosave, thumbnails and workspace switching. `build-suite.py` inserts it into the HTML.

## Formats
Import: GLB, GLTF (+ .bin, textures), OBJ (+ MTL), FBX, STL, PLY, DAE, SVG (extruded); textures PNG/JPG/WEBP/HDR/EXR. Imported binaries are stored in IndexedDB (`galvure-studio3d`); the project keeps references and reports missing assets with a relink action. Export: PNG, transparent PNG, JPG, WEBP, PNG sequence (zip), GIF, WebM/MP4 (only when the browser's MediaRecorder supports it), GLB, GLTF, OBJ, STL, project (`.galvure3d` with assets), presets (JSON). Every export lists warnings for what the format cannot carry. Helpers (grid, axes, gizmo, outlines) are never exported.

## Tests
```
cd studio3d && npm test              # 34 unit tests (document, geometry, materials, modifiers, animation, IO)
cd studio3d && npm run test:browser  # 43 browser checks, needs Playwright + Chromium
node tests/canvas-workspace.cjs      # existing workspace regression (3D runs in Classic layers mode)
```

## Not supported / deferred
- `.blend` files cannot be read in a browser; the importer says how to export GLB from Blender.
- Skinned meshes import and animate through their own clips, but modifiers, outlines and OBJ/STL export do not apply to them.
- Scene binaries are not part of the plain project JSON export; use the `.galvure3d` package to move a scene between machines.
- MP4/WebM are recorded in real time and depend on the browser; MP4 is unavailable where the browser cannot encode it. GIF is limited to 150 frames at 20 fps.
- The Lab-effects adapter in the post stack reuses the app's 2D engine and has not been covered by automated tests.
- Measured only with software WebGL (SwiftShader); no timing on real GPUs or old laptops. Economy exists for that case but is unverified there.

## Fix 2026-12-09 (post effects)
Every post effect failed before: the output shader re-included three.js colour chunks (does not compile) and placed an `#include` mid-line, and the first effect pass read and wrote the same render target (WebGL feedback loop, blank frame). `src/post.js` now tone-maps and sRGB-encodes by hand in `_resolveMat` (three.js switches both off for render targets) and starts the ping-pong on target 2. `lib/studio3d.js` was patched in place to match, because npm was unavailable for a rebuild; a normal `npm run build` gives the same code. Checked: bloom and grain compile and render, no console errors. Open: with a **solid** scene background, turning on any effect darkens the background (it is tone-mapped in the effect path but not in the direct path); a sampled object pixel matched within 1/255 (only one pixel was compared).
