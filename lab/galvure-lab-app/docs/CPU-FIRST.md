# CPU-first stabilization — batch 1

## Implemented
- [x] Default economy preview: approximately 15 FPS maximum, 540 px long edge at rest, 360 px during playback/drag. Manual full-preview option uses a 30 FPS cap.
- [x] Skip unchanged static Canvas 2D layers and pure Phase 1/2 effects; legacy engines poll conservatively for untracked updates.
- [x] Suspend preview when hub or browser tab is hidden; disable economy hover animation; smaller, staggered visible thumbnail rendering.
- [x] Start Motion Studio paused rather than automatically animating.
- [x] Safe missing legacy numeric keyframes, recursive defaults for old layer states, prevent nonselected keyframes mutating selected nested parameters.
- [x] Update shell source, compiled bundle, generated HTML and build recipe.
- [x] No new dependencies or paid services.

## Still open
- [ ] Live browser smoke/regression tests; verify image/video, mask, selection, old GLV files, export, and workspace switches.
- [ ] Measure CPU/RAM and frame times on older hardware; validate WebGL fallback.
- [ ] Full reproducible build (missing original engine source inventory).
- [ ] Worker-based CPU effects, per-layer cache, buffer reuse and export cancellation.
- [ ] Advanced 3D, cloth/fluids/large particle counts deferred until CPU viability is proven.
- [ ] Next batch: core layer/canvas editing and lightweight static techniques, after stabilization tests.

## Verification
Source integration checks: {"shell":true,"bundle":true,"html":true,"build":true,"suite":true}. JavaScript syntax compiler: passed. No live browser or hardware benchmarking performed.

Batch 2: shared editing — see [editing checklist](EDITING.md).
