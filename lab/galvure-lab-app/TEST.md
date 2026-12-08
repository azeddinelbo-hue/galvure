# Starter gallery verification

On 2026-12-07 the local editor generated 18 projects and animated GIF previews in installed headless Chrome with software WebGL. A fresh browser session opened the built app and loaded its packaged gallery. For every entry, both images decoded at 240 pixels wide and reopening its saved project restored an effect layer with the expected engine and library look. The verification session reported zero page and console errors.

| Engine | Starters reopened and checked | Result |
| --- | --- | --- |
| Halftone | Classic halftone, Pulse dots, Mosaic pop, ASCII poster, Surveillance cam, Glitch title | 6 passed |
| Gradient | Deep Red mesh, Borealis | 2 passed |
| Line art | Blueprint, Neon coral lines | 2 passed |
| Foil | Gold foil card, Holographic disc | 2 passed |
| Riso | Two-ink print | Passed |
| Construction | Studio construction | Passed |
| End card | Lime end card | Passed |
| Liquid chrome | Mercury lettering | Passed |
| Chrome Icon Set | Chrome interface icons | Passed |
| Mockup Stage | Phone artwork | Passed |

The editor's PNG export downloaded [Two-ink print](sample/example.png) at 720 × 720 pixels (1,237,346 bytes). The test read the dimensions from the downloaded PNG header.

Coverage is limited to preview decoding, project reopening, effect identity and one PNG export. Visual review of the presets, hardware GPU performance and video export remain open.

# Phase 1 (UX plan): history, saving, view, exact values, export cancel, errors
Run: `node tests/phase1.js` in headless Chrome (software GL), 2026-12-07. **61 of 61 checks passed** on the run before the final phone-header CSS tweak. That tweak changed only CSS at widths up to 560 px; the suite was not run again after it.

Covered: baseline history entry; one slider drag = one step, named from the control; Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y; ten edits undone and redone, each compared with the exact earlier state; redo branch dropped after a new edit; Ctrl+Z left to text fields; project rename; layer add, delete and undo; picture import, delete and undo (same media object, still drawable); history list and jump to an earlier step; zoom, fit, actual size, Ctrl+wheel, Space+drag pan, Space tap still plays, Ctrl+0; PNG exported while zoomed is exactly 720 × 720; typed values, arrow, Shift and Alt steps, clamping, bad input, reset icon, double-click reset; Unsaved, then Saved; saved draft equals the screen; reopening the draft after a page load restores state and starts fresh history; export cancel with Esc, then a new export works; a broken PNG and an unsupported EPS give a message; an uncaught error shows a plain message; no unexpected console errors.

Found by testing and fixed: baseline taken before the starting layers existed (first undo would have removed the sample layer); History and zoom controls rendered stacked because `.studioonly` outranked them; opening a draft from the Files page did not reset history; the Saved label stuck at "Unsaved" when an edit left no net change; Alt fine step did nothing on integer sliders; phone header overflowed (it already did before this work, by 64 px).

Not tested: undo of tool state kept outside the project (an engine's own cached picture, Construction's own logo); undo of a deleted webcam layer (the camera cannot be revived); video input; hardware GPU; Firefox and Safari; touch gestures; light mode; screen reader announcements; 1366 × 768 screenshot reviewed only for the header. The two-finger-scroll pan is untested.

# 3D Studio
`cd studio3d && npm test` (34 unit tests) and `npm run test:browser` (43 browser checks: init, WebGL fallback, imports, selection, transforms, duplicate/delete/undo, materials, procedurals, modifiers, lighting, camera, animation, serialization/migration, PNG/transparent PNG/GLB export, workspace switching, cleanup, context loss, Design/Motion/Typography open without 3D).

