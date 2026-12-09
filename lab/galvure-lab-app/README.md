# GALVURE Lab (app), DRAFT v0.1

**Problem:** each GALVURE look lives in its own tool, so stacking them (halftone over gradient, line art under a 3D foil card) means exporting from one tool and importing into the next.

**What it is:** one editor where the tools' engines are stackable effect layers on one timeline. Engines: Halftone Lab (all 50 looks, tracking, cursor), Grain Gradient (24 presets), Blueprint Lab (12 line-art looks), Construction Grid (12 looks; measures the layers below or its own logo), Icon Outro (end cards: 48 icons, own SVG/picture or the layers below, text animations), Foil Lab (11 foils, 5 shapes, WebGL 2), Liquid Chrome (chrome looks; text, logo, shape, own file or the layers below as metal, WebGL 2), Chrome Icon Set (matching 3D chrome icon sets, 7 ready-made sets, own icons, WebGL 2), Mockup Stage (phones, laptops, cards, packaging; the layers below or own artwork on the object, WebGL 2), Riso Lab (two-ink riso print of the layers below: 8 ink pairs, dots, lines or grain, misregistration).

**Workspace switch** (top centre): Static (no timeline, image/layer exports only, Auto-key off), Animation (timeline, all exports), 3D (library shows the 3D foils and shapes; adds or selects a 3D layer).

## Use
1. Open `galvure-lab-app.html` in Chrome or Edge.
2. Choose a starter in Templates, open a saved draft, or create a project. A starter opens as an editable layer stack.
3. Add pictures, text or shapes with the floating toolbar; add effects from the left library (the + on a tile adds a new layer).
4. Choose Static, Animation or 3D at the top; adjust the selected layer on the right.
5. Export (PNG, JPG, PSD, PDF, AI, SVG, GLV; in Animation also MP4, WebM, GIF, PNG sequence).

## Rebuild the editor and gallery

From this folder, run `python -I build.py` to assemble the ten engines and shell. Keep the sibling tool folders alongside this folder when rebuilding. To change a starter, edit `templates/recipes.js`. Run `node ../galvure-lab/build-templates.js . galvure-lab-app.html` with Playwright and Chromium available. This opens a local browser, renders each animated preview and writes `lib/templates.js`. Readers only need the built HTML, fonts and lib folder to use the gallery.
## Limits and open items
- All tools are merged (motion-studio is covered by the shell timeline).
- Step 0 (2026-12-07): 3D Object tab has "Object from: The layers below" (your design becomes the 3D object's face); material thumbnails show the foil over the whole object; library thumbnails are drawn only when on screen, so 3D (WebGL) starts only in the 3D workspace or when a 3D layer is used. Checked by syntax only, not in a browser.
- Construction (2026-12-07): "Logo from: The layers below" (default) measures the picture underneath, redraws it in place and draws the guides; "Own logo" keeps the tool's own logo, sample wordmarks and framing. Its init raises the shell's import size cap to 4096 px for the whole app (as in the tool). Checked by syntax only, not in a browser.
- End card (2026-12-07): drawn over the layers below; Icon source "The layers below" reveals your design with the fill style instead. Unlike the tool, it does not change the project length when its timing changes (set the length in the timeline). Looks that relied on a red background now sit on your composition. Checked by syntax only, not in a browser.
- Liquid chrome (2026-12-07): in the 3D workspace and library "3D chrome"; "What to turn into metal: The layers below" uses your design's transparency (or dark/light) as the shape. Its own Background section is left out (the project background is used). Checked by syntax only, not in a browser.
- 3D icons (2026-12-07): drawn over the layers below; library "3D icons" holds the 7 ready-made sets. Its icon library (about 116 KB) is part of the page, not loaded on first use as the plan said; the page is now about 0.84 MB. Checked by syntax only, not in a browser.
- Mockup (2026-12-07): "Artwork from: The layers below" (default) puts your design on the object; "Own artwork" keeps the tool's file and demo screen. Its Background control is left out (project background). Own video artwork still sets the project length, as in the tool. Checked by syntax only, not in a browser.
- Riso (2026-12-07): riso-lab is not a shell tool, so build.py lifts its engine and presets from riso-lab.html and src/30-riso.js gives them the engine contract. Cell size and misregistration are relative to the frame (riso-lab used lines per inch and mm at a print DPI). The print-size export of riso-lab is not in the app. It is computed pixel by pixel on the CPU: cached while nothing changes, but slow when the layers below are a video or its settings are animated, and at 4K. Checked by syntax only, not in a browser.
- The gallery has 18 recipes across all ten engines. See [test results](TEST.md) and the [sample PNG](sample/example.png).
- Heavy: about 1 s per frame in headless software rendering, the same as Halftone Lab alone.

See [licences and outstanding redistribution checks](LICENCES.md).


## Logo 3D (separate studio, draft)
A separate member of the studios family: open **Logo 3D** on the Studios home or `galvure-lab-app.html?studio=logo3d`. It turns any SVG/PNG logo into Liquid chrome, Foil or real 3D visuals using the Lab's own engines and libraries (chrome, foil, gradients, patterns, 134 finishes), each with its own settings, and exports stills, loops, GLB and a web embed. Lives in `logo-3d/`, keeps its own settings and look files, and shares `lib/studio3d*.js` and `fonts/`. See `logo-3d/README.md`.

## Studio suite (draft)
Open `galvure-lab-app.html` to access the new hub. Design, Motion, 3D and Typography use separate URL routes and independently saved project copies. The creative engines and GLV format are unchanged. The **Studios** action resumes the latest project in the chosen studio; **Send to…** transfers an editable project or a selected layer bundle (including lower dependencies for effects). Shared assets are stored locally using the existing template database. The new project entry in the hub starts a fresh project.

Typography currently reuses the existing text controls; it is not yet a font editor. 3D reuses the existing four WebGL effect engines, not a new general-purpose 3D scene engine. Engine-owned media and video/webcam restoration retain the limits of the existing project format; an incomplete media bundle is blocked from transfer. Serve the app over the same HTTP origin for persistent shared projects; file-URL IndexedDB behavior varies by browser. No external services or new dependencies are required.

UI-only rebuild: `python -I build-suite.py`. The full `build.py` also attaches the suite after building the original engines, but needs the original sibling engine sources (not all are in this branch). Browser-level regression and visual verification are still required.

## Phase 1: image treatments
16 stackable Canvas 2D treatments in Design and Motion: duotone, tritone, posterize, threshold, solarize, grain, Bayer dither, scanlines, RGB split, slice glitch, wave warp, mirror, kaleidoscope, long shadow, radial repeat and linear repeat. Use an image, logo or text layer below the effect. Existing masks, blending, history, presets and export apply. Numeric strength, threshold, scale, angle and phase can be keyframed in Motion. No new external dependencies. Browser regression and visual review pending.

## Phase 2: print and procedural graphics
22 additional looks: nine print treatments, seven procedural patterns and six ribbon/line systems. Print treatments require artwork below; patterns and line systems generate artwork directly. Controls include palette, transparency, scale, weight, angle, seed, contrast, curvature and phase. All integrate with existing effect layers and Motion keyframe parameters. No new dependencies. Browser regression and visual review pending.

## Phase 3: expressive typography
Editable text layers now have local font-family choices, alignment, tracking, line height, independent width/height, skew, outline, fill and stroke, two-color gradient, shadow, pseudo-extrusion, outline repetition, wave and arc. GLV preserves settings. Styled text is rasterized in SVG/PDF/PSD to match preview; plain text retains legacy export. Joining scripts retain whole-line shaping. No actual font creation, glyph outline editor, font-file export or variable font axes yet. Browser testing pending.

## Unified workspace layout
Four header icons switch the active workspace in place: project ID, layers and history remain live. No duplicate project is created. Desktop panel splitters resize left effects, right design, layers/timeline and selected-effect settings; sizes are stored per studio. Effect controls are docked in the left library. Layer names can be dragged to reorder the live stack; arrow buttons remain for accessibility. Shared asset saving is separate from workspace switching. Browser tests pending.

### Compact contextual inspector
Shared asset actions are compact icons in the library header. Effect parameters live in the right inspector's Effect tab alongside Design and (in Motion) Animate; the library uses the remaining left column. Static preview spans both rows using a higher-specificity grid area override. Browser verification pending.

### Compact controls and responsive thumbnail density
Library and inspector tile grids now add columns as panels widen, with capped thumbnail dimensions. Inspector mode tabs are icon buttons; effect category tabs use existing icons when available. Layer opacity, blend and name use a compact wrapping row. Panel sizing reserves at least 32% of desktop width for the preview. Browser visual regression remains pending.

### Shared compact UI
All four studios use shared control sizes, fixed-range tile density, compact icon quick tools, tighter settings spacing, and compact import/export and asset dialogs. Typography shortcuts use labeled icons. Home project cards retain bounded width. No engine changes. Browser verification pending.

## CPU-first stabilization
See [CPU checklist](docs/CPU-FIRST.md). Economy is default; complex simulation and advanced 3D deferred. No paid dependencies.

## Shared editing batch
See [editing checklist](docs/EDITING.md) for lightweight canvas and layer tools, limitations and smoke tests.

## CPU-first static effects batch 3
16 additional Canvas 2D techniques: hue, saturation, levels, gamma, selective replacement, random dithering, paper, dust/scratches, pixelation, light leak, emboss, ripple, twirl, bulge, pinch and polar remap. Selective color uses distance from a chosen midtone color; emboss is a 2D simulation. Distortions use nearest-neighbor sampling, not advanced mesh editing. All use existing layer, mask, state and export paths. Workspace switching no longer creates a 3D layer. Syntax and mocked Canvas branch smoke checks pass; real browser/visual and CPU performance tests pending. No new dependencies.

## CPU-first procedural graphics batch 4
13 additional Canvas 2D modes: houndstooth-inspired tiles, eight-point rosettes, diamond lattice, scallops, spiral ribbons, twisted bands, wave grid, five artwork arrays and organic blobs. Arrays use the composited artwork below the effect; they are not editable independent vector instances. Tile density and repeat counts are bounded. No new dependency. Syntax and mocked Canvas branch checks passed; live visual verification pending.

## CPU-first creative workflow batch 5
Added selected-effect variations (FX2/FX3, deterministic seed, parameter locks, intensity and six low-resolution previews), before/after preview, compatible property copy/paste, ten layer motion presets using existing keyframes, circular/stacked/progressive type, text direction, animated type parameters and rounded/polygon/star shapes. Nonstandard shapes rasterize in interchange exports; joining scripts retain whole-line shaping. Existing keyframes require confirmation before preset replacement. Browser testing pending, syntax checks passed. No paid resources.

## Local font workshop — batch 6
Typography Studio includes a basic 8×12 editable glyph grid, BMP character mapping (maximum 256 glyphs), adjustable advance width, editable JSON projects, specimen preview and a dependency-free TrueType writer. Grid contours are vector outlines; this is a limited grid-font tool, not freeform Bézier glyph editing, kerning, variable fonts or Arabic OpenType shaping. Font files can be exported locally; direct embedded font import is not yet implemented. The writer's SFNT checksum and JavaScript syntax passed. A 1,092-byte single-cell A/space font parsed all tables in fontTools with strict checksums and loaded via Chromium FontFace. Its A measured 72 px at 100 px font size. Full workshop UI and multi-glyph regression testing remain pending.

## 3D Studio (Three.js)
The 3D workspace is now a full Three.js studio: primitives, imported models, PBR materials and procedural textures, modifiers, lighting, camera framing, post effects, animation and export. See `docs/3D-STUDIO.md`. Rebuild with `cd studio3d && npm ci && npm run build`.

