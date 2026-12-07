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
