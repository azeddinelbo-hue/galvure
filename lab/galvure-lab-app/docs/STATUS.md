# CPU-first studio suite status

Implemented in source: shared four-workspace UI, CPU economy preview, editing tools, 67 additional 2D techniques, effect variations, ten motion presets, expressive typography and grid font workshop.

Validation: syntax and mocked Canvas checks passed. One generated TTF passed strict fontTools parsing and Chromium FontFace loading. Full application browser tests remain blocked by GitHub download DNS access in the isolated test runner. No performance measurement on the owner's computer.

Open: browser interaction and export/persistence regression; reproducible full build with missing original engine sources; embedded font import, outline editing, kerning and advanced shaping; advanced 3D and expensive fluid/cloth/particle simulations deferred. Wider roadmap items not listed as implemented remain open. No paid resources or deployment.

## Procedural expansion — batch 7
40 new independently implemented CPU-first image treatments in the existing FX2 engine: glyphs, cellular graphics, illustration/signal, focus/light and glass/refraction. Existing overlap is not duplicated. Raster sampling kernels are limited to 1200 px long edge and resampled to export size; glyphs and cellular shapes render at output resolution. No external APIs or dependencies. JavaScript engine compilation and exact source/bundle synchronization checked; visual, export and performance regressions still pending. These are independent interpretations, not exact replicas of ASCII Magic; advanced dithering, painterly/material modes and other gaps remain open.

## Procedural expansion — batch 8
45 new FX2 treatments: 10 dither variants, 7 glass variants, 7 print/illustration modes, 9 signal/optical modes, 2 color adjustments, 2 focus modes, 7 material studies and recursive framing. High-pass noise is a deterministic approximation, not a measured blue-noise distribution. Compression glitch is a single-frame simulation, not interframe datamoshing; material studies are 2D approximations. Dither working grid max 300 pixels long edge; other new raster kernels max 900 pixels, then composited at export size. Engine compilation, unique IDs and mocked pixel-fixture execution passed for all 45 branches; full browser visual, export and hardware validation remain open. No dependencies or paid services.

## Inspector and motion workflow — batch 9
Compact technique selector and context-specific controls for FX2/FX3 (152 modes total), grouped color and direction/variation sections, visible layer identity and tab labels, exact-value fields retained. Motion presets filter by layer and actual effect parameter support, with duration, start, motion amount and easing; existing layer keyframes require confirmation. Layer-snapshot keyframe navigation, add/update, delete and clear; named easing presets. Existing project format retained; no independent per-property tracks introduced. Schema visibility/unique control checks for all 152 modes and JavaScript compilation passed; browser interaction and visual regression pending. No dependencies.

Follow-up: removed three unused parameter exposures (radial blur/frostglass scale and checker weight), distinguished procedural opacity from treatment strength, enabled travel/amplitude for rotation and phase presets, retained compatible original engine motion presets, synchronized look IDs on technique changes, and refreshed easing edits with history. Original engine presets remain full-project-duration; independent tracks and GPU/CPU profiling not implemented. Compilation and schema checks passed; actual browser interaction remains unverified due to DNS access failure in isolated runner.

## Inspector precision follow-up
Output-relative pixel center coordinates, scale percentage, degree rotation, center/reset transform, selected CPU effect reset, exact selected-snapshot property and time editing, layer-local keyframe copy/paste, visible auto-key state, unique slider input IDs. No independent animation tracks or new dependencies. Suite JavaScript syntax passed; browser interaction and visuals not verified.

Frame timing follow-up: layer in/out fields, frame stepping and playhead entry based on project FPS, grouped technique dropdowns, immediate pose synchronization when navigating keyframes. Trimming retains keyframes; no independent tracks or new dependencies. Suite script compilation passed. Browser/device tests pending.

## Working inspector refinement
CPU effect exact values display percentages or degrees where appropriate without changing stored values; per-control reset uses the actual selected technique defaults. Shared motion builder creates frame-snapped ramp, return or repeated oscillation snapshot keys for supported numeric parameters, with explicit values, duration, start frame and easing; existing keys require confirmation before replacement. Transform prioritization, compact responsive fields and collapsible exact keyframe details. Source syntax validated; browser, export, hardware and accessibility interaction tests remain pending. No new resources or dependencies. Snapshot keys are still layer-wide, not independent property tracks.

## FILTR-inspired expansion
13 original CPU filters added to FX2: sine/cubic/smooth value-noise/luminance displacement, lens grid, three warp grid modes, stochastic blur, adjustable three-stop gradient map, luminance bands, directional relief lighting, and combined color correction. Displacement supports clamp/repeat/mirror/transparent edges, bilinear premultiplied sampling, direction and applicable animation parameters. Render kernels cap at 960 px long edge. Existing blur/RGB/grain/fills/compositing retained. External media displacement maps and grouped texture masks not implemented; stochastic blur is not true blue noise, smooth noise is value noise rather than simplex, no FILTR shaders copied. Reference: https://antlii.work/filtr-tool and https://antlii.work/WIP-Tool. Syntax, unique controls and typed-pixel fixture execution passed for all 13; live browser and hardware checks pending. No dependencies or fees.

## 3D Studio
Implemented: Three.js workspace (see 3D-STUDIO.md). Verified here: 34 unit and 43 browser tests plus the existing workspace regression, all with software WebGL. Not verified: real GPUs, old hardware performance, MP4/WebM recording in other browsers, Lab-effects adapter. Unsupported: native .blend. No deployment.

