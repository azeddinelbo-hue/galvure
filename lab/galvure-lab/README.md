# GALVURE Lab (shell v1.2 DRAFT)

A reusable, tool-agnostic shell for GALVURE tools. It carries the Foil Lab v3 look and behaviour, so any new "make this effect / result / process" tool starts with the same UI, UX and export quality.

**What the shell gives every tool (all tested, see TEST.md)**
- Layout: header with the GALVURE wordmark, stage on the left, 400 px panel on the right, sticky Save button; stacks on phones. **Dark and light mode** (toggle in the header, remembered), both from the GALVURE design system: dark = Ink canvas with Bright Highlight accents and lime CTA; light = white canvas, ink text, Deep Red action, red wordmark. Light-mode greys are [derived] values, to be confirmed against the design system.
- Tabs from your schema (up to 5; the last, **Export**, is always there). The first tab also gets **My presets** (save current settings as a tile with a live thumbnail, remove, move as JSON).
- Controls from a schema: `tiles`, `slider` (dotted keys like `mask.x` work and can be animated), `chips`, `toggle`, `text`, `color` (picker + GALVURE palette), `gradient` (2 to 6 stops, reverse, 6 presets), `background`, **`file`** (button + name + note), **`mask`** (see below), `html` (escape hatch). Every control accepts `show:S=>bool` to hide itself when irrelevant.
- **Import of every common format** (`MEDIA.load`, `{type:'file'}`, drop or paste on the preview; the format is detected from the file's bytes, not its name): PNG, JPG, WebP, AVIF, BMP, ICO, GIF (animated too), SVG/SVGZ (also without width/height), TIFF (LZW, deflate, multi-page), **PDF and Illustrator .ai** saved with PDF compatibility (PDF.js, with a Page box for multi-page files), MP4, WebM, MOV, OGV. Vectors are drawn at 2048 px on their longest side. PDF.js, UTIF and pako sit in `lib/` and load only when such a file is opened (offline, Apache-2.0/MIT, see `lib/LICENCES-third-party.md`). **Not possible offline**: EPS and PostScript-only AI (the user gets a message saying how to export SVG/PDF), PSD, CDR, INDD, HEIC outside Safari. Clear error messages for damaged or unsupported files.
- **Picture, GIF and video input**: `MEDIA.load(file)` returns one object for a still, an animated GIF (WebCodecs ImageDecoder, up to 400 frames) or a video (MP4/WebM/MOV, muted). The tool draws `media.at(t)` and the shell does the rest: `api.setLoop(seconds)` sets the loop and timeline length, and exports step the video frame by frame (`beforeFrame`) so GIF, ZIP and PNG frames are exact; WebM/MP4 record in real time (`recordStart`).
- **Masks (where an effect applies)**: `S.mask` with 12 templates (whole frame, outside/inside a card, circle in/out, band, fades, spot, vignette, image mask, paint mask), sliders for position, size, corner radius, soft edge, direction, invert, drag-to-move and drag-to-paint on the stage, a red tint while the Mask tab is open. A tool draws its effect and original inside `maskBlend(ctx,W,H,S.mask,drawOriginal,drawEffect,extraAlpha)`: the original shows where the mask is 0, the effect where it is 1. All mask values can be animated.
- **Motion panel (v1.3)**: a docked timeline under the preview, visible with every tab and separate from Export (Export only keeps format, size, fps, quality, loop). Play, add/update keyframe at the playhead, delete, **Auto-key** (on by default), time read-out, and a "Motion settings" drawer with the curve editor, templates (Zoom in/out, Grow, Shrink, Pulse, Ease in/out, Overshoot, tool motions) and length/in/out. Any setting in `pose` (small diamond on its slider) can be changed from any tab at any time: with Auto-key on the edit is written into the keyframe at the playhead (or creates one); with it off the edit is a free preview and the diamond button keeps it. Editing while playing pauses and keys. The playhead pose is applied only when the playhead moves or plays, so edits are never overwritten. Curves: per-keyframe easing from 9 presets plus hand-drawn Bezier. (Old v1.2 behaviour: timeline lived in Export and reapplied the pose every frame, which blocked edits.)
- Export: PNG, JPG, WebP, GIF, WebM, MP4 (H.264 where Chrome records it), ZIP of PNG frames; with or without background (alpha formats), ratios, sizes 720 to 4000, file names `GALVURE_<TOOL>_EN_<FMT>_v1_DRAFT.<ext>`. Save look / Open look (including timeline and mask), drag a file on the stage (`onFile`).
- Motion and feel: GALVURE tokens, `cubic-bezier(.23,1,.32,1)`, 160 to 300 ms, press scale .97, hover only on fine pointers, reduced motion, focus rings. Offline, no libraries; Archivo in `fonts/`.

## Files
```
galvure-lab/
  README.md  LICENCES.md  TEST.md  SKILL.md (copy of the skill)
  new-tool.py        <tool.js> <out.html>: puts a TOOL block into the shell, copies fonts
  build-shell.py     rebuilds shell/galvure-lab-shell.html from src/ (edit src/, never the built file)
  src/               shell.css, body.html, shell.js, mod-controls.js (file, MEDIA, mask), mod-curves.js (curves, templates), blank-tool.js, logos
  shell/             galvure-lab-shell.html (built, working Blank Lab), blank-tool.js, example-halftone-tool.js, fonts/, lib/ (PDF.js, UTIF, pako: copied next to every built tool)
  tests/             shell-smoke.js (any tool), tone-check-example.js, export-mask-video-example.js, import-formats-example.js (+ media/ sample files)
```
New tool: copy `shell/blank-tool.js`, edit, run `python3 -I new-tool.py my-tool.js ../my-tool/my-tool.html`. A fix every tool needs goes into `src/` then `build-shell.py`, then rebuild the tools.

## The TOOL contract (the only thing a tool writes)
```js
const TOOL={
  id:'kebab-id', name:'Shown in header', filePrefix:'GALVURE_X_',
  loopSeconds:4,                  // default loop; render() must be seamless over t = 0..loopSeconds
  state:{..., mask:maskDefault()},// every setting, JSON only; bg and bgc are added by the shell
  pose:['size','mask.x'],         // numeric state keys the timeline animates (dotted keys allowed)
  zoomKey:'zoom', scaleKey:'scale', // optional: enables Zoom in/out and Grow/Shrink templates
  maskTab:'mask',                 // id of the tab holding {type:'mask',key:'mask'}: enables stage editing and tint
  presetKeys:[...], noLook:[...], presetTitle:'My foils', resetKeys:['yaw','pitch'],   // resetKeys: Reset only restores these keys
  tabs:[{id,label,sections:[{title,hint?,fold?,controls:[...]}]}],
  motions:[[label,(c,D,mk)=>[mk(t,{key:value},ease?),...]]],   // extra one-tap templates
  ratios:{'1:1':[1,1],...}, drag(dx,dy,S){}, hint:'', tick(dt,S,drag){}, onChange(key,S){}, reset(S){},
  async init(S,api){}, async onFile(file,S,api){},
  async beforeFrame(t,S){}, async recordStart(S){}, afterExport(S){},   // for video input
  render(canvas,W,H,S,t){}        // REQUIRED
};
```
Rules for `render`: never read the screen size or DOM; scale everything from `W,H` (preview and a 4000 px export must look the same); draw no background (the shell adds it or leaves it transparent); WebGL tools render on their own canvas and `drawImage` it in. In scope for tools: `api` (`say, changed, refresh, setLoop, media`), `MEDIA`, `maskDefault, maskCanvas, maskBlend, scratch`, `rampAt, mix, hex, getp, setp`, `LOOP`, `BRANDC`, `easeFn`.

Tiles accept `show:S=>bool` per item and per control. Worked example of a WebGL tool: `tools/foil-lab/` (src/core.js renders on its own canvas; build with its build-foil.py).

## Limits
- Preview and export share one renderer, so heavy tools (WebGL, big loops) set their own caps.
- MP4 relies on MediaRecorder (Chrome, Edge); WebM elsewhere. No alpha in video.
- Cross-browser (Firefox, Safari) and touch are untested.
- Light mode greys, the mask feather on Safari (no canvas `filter`), GIF input without WebCodecs (falls back to the first frame) and video decoding of formats the browser lacks are untested or limited.
- Not in the shell: 3D itself (Foil Lab brings its own WebGL renderer), audio, several pictures per tool.

See `LICENCES.md`.

## Studio layout and layers (v1.5, opt-in)
Add to the TOOL block: `studio:{library:{title,mount(d,S,API)},import:{note,mount(d,S,API)}}` and `layers:{shared:[keys kept the same on every layer],name:S=>label,fresh:s=>{}}`. Result: effects panel left, preview + timeline (layer rows with eye, clip bar, keyframes of the selected layer) centre, settings of the selected layer right, Import popover and Export dialog in the header. Without `studio` the old layout is unchanged, so existing tools need no rebuild. Rules for tools using layers: render(c,W,H,S,t) gets a per-layer copy of S with `S._top` true for layers above the first (draw transparent outside your effect); do not read module state that differs per layer; `window.__lab.lyAdd(patch)` adds a layer, `__lab.states()` lists every layer's state (use it when something must run for all layers, e.g. detection). `API.build(controls,host)` builds schema controls anywhere. Reference: tools/halftone-lab. Test file idea: /tmp-style scripts are in halftone-lab TEST.md.

### Element layers (v1.6, opt-in with `studio.elements:true`)
Add `studio:{elements:true,samples:[{id,label,draw(x,w,h)}],defaultSample}`. The shell then owns the sources: Import adds element layers (picture, video, GIF, text, shape, webcam, samples) with their own transform, clip and keyframes (keys elx, ely, els, elr are added to `pose`). Tool layers become effect layers: `render(c,W,H,S,t,input)` receives `input`, a canvas holding everything beneath, with `input.sig` (changes when the input changes; use it as a cache key) and must return the processed picture on `c` (the shell crossfades by layer opacity). `beforeFrame(t,S,input)` is called per effect layer during exports (await detection there). Do not keep your own picture source; ignore S.zoom/dx/dy when `input` exists. `window.__lab.lyEffect(fn)` applies to the selected effect layer or adds one; `LY.baseCv` is a small copy of the elements for library previews. Reference: tools/halftone-lab.

## Files home and templates (v7)
- Opening a studio tool shows the Files page: Drafts (saved automatically in the browser's IndexedDB `galvureLab.<tool id>`, nothing leaves the device) and a categorised Templates gallery with animated previews. `#edit` in the URL skips the page. Draft cards: duplicate, download, keep as template (star), delete.
- Add a template to a tool: add a line to `<tool>/templates/recipes.js` (`{name,category,look,title?,key?:[setting,from,to,seconds]}`; the tool needs `TOOL.useLook(id)`), or drop `{name,category,data}` JSON (a saved project) in `<tool>/templates/`. Then `node galvure-lab/build-templates.js <tool-dir> <tool.html>` builds the previews and writes `<tool>/lib/templates.js` (`window.GALVURE_TEMPLATES`). New categories appear in the left list on their own.
- Editor is contextual: Project settings (background, ratio, length) open from the Project row under the layers; the effects library shows only when an effect layer is selected; keyframes are diamonds inside each layer's row.

## Interchange (v7.1)
- `.glv` = the project file (older `.galvure` files still open) (plain JSON, `_format:'galvure-project'`, `_v:1`, includes layers, keyframes, pictures, text, shapes, ratio, length). Export menu "Project", Save look, Files page download. Open it on any device with Open on the Files page, Import in the editor, or Open look. Projects open only in the tool that made them (`_tool`); videos and webcam are not embedded.
- Export menu: PSD (background, one layer per element, "Final look" on top; opens in Photoshop and After Effects as layers), PDF, AI (PDF-compatible file named .ai), SVG (picture inside an SVG wrapper), plus PNG/JPG/GIF/WebM/MP4/PNG-sequence ZIP. These file exports are one frame at the playhead.
- Import: PSD (visible pixel layers become element layers), .galvure, plus all earlier formats.
- Cannot be written offline: native .aep (After Effects project), real vector .ai, Lottie of raster effects.

## Export size and preview quality (v7.2)
- Project file extension is `.glv`. Size chips: 720, 1080, 2000, 4K (3840). 4K works for PNG/JPG/WebP/WebM/PSD/PDF; MP4 (H.264) is capped by the codec at about 8.8 megapixels, so 16:9 gets 3840x2160 and 1:1 gets 2974 px. GIF cap 1080, ZIP cap 2160.
- Preview quality button on the preview (Auto, Full, 1/2, 1/4, 1/8) lowers only the on-screen render resolution, like After Effects' resolution menu; exports are never affected. Auto drops to 1/2 or 1/4 when layers x length is large.

## Editable exports (v7.3)
SVG, PDF, AI and PSD are now layered. Per layer: text stays live text, shapes stay vector shapes (PSD: shape layers with vector mask), pictures are raster layers, effect layers are raster. An effect layer's raster already contains everything below it, so layers below the top effect are written hidden (kept for editing); layers above it are visible. SVG layers are `inkscape:groupmode=layer`; PDF/AI layers are Optional Content groups with opacity and blend modes. Fonts: SVG names Archivo with Helvetica/Arial fallback (not embedded); PDF uses Helvetica/Helvetica-Bold; PSD uses Arial. `.glv` embeds pictures and videos up to 150 MB each (webcam is not saved). Exports are one frame at the playhead.

## Workspace: history, saving, view, exact values (v1.7)
Source: `src/mod-workspace.js` (inlined at the end of `shell.js`), plus the slider in `shell.js`, header and stage markup in `src/body.html`, styles at the end of `src/shell.css`. Every tool gets all of it when rebuilt; a tool writes nothing.

- **Undo / redo / history.** Header buttons, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y (not on macOS), and a History list (click a step to go back to it). One finished action = one step: a slider drag, a tile click, an import, a layer add/delete/reorder, a keyframe edit. Typing and arrow-key adjustments settle after about 0.4 s. Steps are named from the control's label ("Change Cells across"), the layer ("Add Dots", "Delete Bloom") or the kind of change ("Change background", "Edit keyframes"). Up to 100 steps or about 48 MB of settings, oldest dropped first. Inside text fields the browser's own undo is left alone.
  - In history: every layer's settings, layer list and order, visibility, opacity, blend, timing, keyframes, background, shape, length, project name.
  - Not in history: zoom, pan, panels, selection, the playhead, export size/format, anything a tool keeps outside `S` (for example an engine's own cached picture).
  - Pictures and videos are kept by reference, never copied. A deleted layer's media is released only when no step can bring it back. A deleted webcam layer cannot be revived (the camera stops at once).
  - History starts fresh whenever a project is opened or created.
- **Save status.** Header text: Saved, Saving…, Unsaved changes, Not saved (storage refused). Autosave runs 0.7 s after each step, every 2.5 s, when the tab hides and on `pagehide`; Ctrl/Cmd+S saves now. The browser asks before closing the tab only when the last save failed.
- **Preview zoom and pan (view only, never the export).** Bottom-left bar: zoom out, percentage, zoom in, fit. The percentage is relative to the export pixels, so 100% is actual size; clicking it switches between actual size and fit. Ctrl/Cmd + wheel (or trackpad pinch) zooms at the cursor; hold Space and drag, or drag with the middle button, to pan; two-finger scroll pans while zoomed in; Ctrl/Cmd+0 fits, +1 actual size, +/- zoom. A plain Space tap still plays and pauses (it now fires on key-up so Space + drag can pan). The preview bitmap is re-rendered at most 2× the fitted size, so deep zoom is soft by design; export size is separate.
- **Exact values.** Every `slider` control now has a typed value (Enter applies, Esc reverts, Arrow Up/Down steps, Shift ×10, Alt ×0.1), out-of-range values are clamped with a message, and a reset icon appears when a setting differs from its default (double-click the slider to reset it too). Not hidden behind keyboard-only paths: every control keeps its pointer path.
- **Export cancel.** While a GIF, PNG sequence, WebM or MP4 export runs, Esc or the Cancel export button stops it and nothing is saved. Single-frame and file-format exports (PSD, PDF, AI, SVG) finish quickly and are not cancellable.
- **Errors in plain words.** Uncaught errors and rejected promises show "Something went wrong: … Try again or undo with Ctrl+Z." in the status line.
- **Tests:** `galvure-lab-app/tests/phase1.js` drives all of the above in headless Chrome (see that tool's TEST.md for results).
