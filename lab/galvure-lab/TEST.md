# GALVURE Lab shell: test record (2026-12-06, headless Chrome, Playwright, swiftshader not needed)

Run: `node test.js shell/galvure-lab-shell.html out/` (Blank Lab). Facts below are from that run unless marked.

| Check | Result |
|---|---|
| Page loads, 4 tabs (Design, Colour, Scene, Export), no console or page errors | PASS |
| Tile click, drag on stage changes state, preset save creates a tile | PASS |
| PNG 16:9 without background: 1080×608 RGBA, corner alpha 0 | PASS |
| JPG 4:5 1080: 864×1080, opaque | PASS |
| WebP without background 720: RGBA, corner alpha 0 | PASS |
| Timeline: motion chip creates 2 keyframes | PASS |
| GIF transparent 720: 80 frames, opens in Pillow | PASS |
| ZIP of PNG frames: 120 files, zip test clean | PASS |
| WebM 16:9 720: ffprobe reads vp9 720×404 | PASS |
| MP4 is H.264 (ffprobe), after fix | PASS |
| Look at screenshots: Design and Export tabs match Foil Lab layout | PASS (seen) |
| Found by looking: status text unreadable over bright pictures | FIXED (backing plate); found when testing Halftone Lab |
| Found by looking: gradient editor showed when not used | FIXED (`show` on gradient) |

## v1.1 additions (2026-12-06, headless Chrome)
| Check | Result |
|---|---|
| Blank Lab regression: all earlier export checks again, no console errors | PASS |
| Light and dark mode: both seen on Design, Export, Mask tabs; red wordmark in light | PASS (seen) |
| 9 animation templates built from a tool that sets zoomKey and scaleKey; Zoom in gives 2 keyframes 1.0 to 1.7 with the GALVURE curve | PASS |
| Curve editor: dragging a handle changed the keyframe curve to [0.39,1.38,0.32,1] | PASS |
| Mask: tile, drag-to-move on stage, paint mask (stroke saved), outside-a-card export PNG 4000 transparent | PASS |
| Video input MP4 (H.264), WebM (VP9), animated GIF: loop length set from the file (3.0, 2.0, 1.2 s) | PASS |
| Export from MP4: GIF 60 frames with different content (frame difference 39 and 41 of 255), WebM 2.95 s, MP4 H.264 3.0 s | PASS |
| Found by running: video seek waited on an event that never fires headless, export hung forever | FIXED (timeouts) |
| Found by running: module edits did not reach the built shell (two copies of the code) | FIXED (build-shell.py assembles src/) |

## v1.2 import formats (2026-12-06, headless Chrome, file:// and no network)
| Format | Result |
|---|---|
| PNG, JPG, WebP, AVIF, BMP, ICO | PASS (opened, size read) |
| SVG with viewBox; SVG with no width, height or viewBox | PASS (both drawn at 2048 px) |
| TIFF uncompressed, LZW, deflate; 2-page TIFF | PASS (page 1 of 2 reported) |
| PDF (vector, made by Chrome), 2 pages: page 1 drawn, Page box switches to page 2 | PASS (seen) |
| `.ai`: a PDF renamed to .ai (a PDF-compatible Illustrator file is a PDF inside) | PASS; NOT tested with a real Illustrator file |
| GIF (animated), MP4, WebM | PASS |
| EPS / PostScript, PSD, a damaged PNG | PASS: clear message, the previous picture stays loaded |
| PDF.js runs from file:// (its worker falls back to the main thread, no server needed) | PASS |
| Not tested: HEIC, SVGZ, password-protected PDF, a very large or scanned PDF, CMYK or 16-bit TIFF, PDF with transparency groups, real Illustrator files with only an Illustrator layer (no PDF compatibility) | NOT TESTED |

Not tested: Firefox, Safari, touch devices, MP4 on non-Chrome, first-time user, very long loops (60 s), save/open look round trip by file (code path only).

## v1.3 motion panel (headless Chrome, Halftone Lab)
| Check | Result |
| --- | --- |
| Edit a pose slider at a keyframe/between keyframes, Auto-key on: value kept, key created/updated, second edit also kept | PASS |
| Move playhead: pose follows keys (70 at 0 s, ~90 at 1 s mid-way) | PASS |
| Auto-key off: edit kept as preview, no key added; diamond button writes it | PASS |
| Edit while playing: playback stops, key written | PASS |
| Docked in dark and light mode, drawer opens (curve, templates, timing) | PASS (screenshots looked at) |
| Exports PNG/GIF/WebM/MP4 with keyframes, import formats, tone check re-run | PASS, no console errors |
| Not tested: touch, small screens (mobile CSS written, not looked at), dragging the preview or a mask with keys present (code path added, not driven), Firefox/Safari |

## v1.4 phone layout and touch (headless Chrome, 390x844 touch emulation, Halftone Lab and Foil Lab)
| Check | Result |
| --- | --- |
| Phone is an app: header, preview and motion strip stay fixed, only the settings scroll, Save always visible; no horizontal overflow; page never scrolls | PASS (screenshots of every tab looked at, both themes) |
| Motion settings open as a bottom sheet with Done and Escape; preview stays visible | PASS |
| Finger drag on the preview changes the object; finger scroll of settings works; tap adds a keyframe; finger scrub of the track moves the playhead | PASS (scripts tests/mobile-touch.js, tests/mobile-screens.js) |
| Touch targets 42 to 44 px (was 34), 16 px inputs (no iOS zoom), no stuck hover, no long-press text selection, theme-color follows the theme, safe-area padding | In code; the zoom, safe areas, URL bar and keyboard behaviour are **not verified without a real phone** |
| 768x1024 tablet, desktop 1440 light and dark, smoke tests of both tools | PASS, no console errors |
| Not tested: real iPhone/Android, landscape, software keyboard, very small phones (320 px) | Open |

## v1.3 icon settings (2026-12-06, headless Chrome) DRAFT
| Check | Result |
|---|---|
| Halftone Lab Animate panel seen at 1360 px and 390 px (curve, easing tiles, templates, timing) | PASS (seen) |
| Found by looking: zoom/grow/shrink/pulse templates showed as identical white squares | FIXED (distinct glyphs) |
| Found by running: header Import/Export pushed off screen at 390 px | FIXED (name field shrinks) |
| Blank Lab `shell-smoke.js`: tabs, tiles, presets, PNG/JPG/WebP/GIF/ZIP/WebM exports, keyframes, no console errors | PASS |
| `mobile-touch.js`, `mobile-screens.js` on Halftone Lab | NOT RUN OK: they time out on the Files home screen of studio tools (test needs updating, not caused by this change) |
| Other tools (Foil Lab etc.) rebuilt with the new shell | NOT DONE, only Halftone Lab rebuilt |
| Light mode, hover animation of template glyphs, drag of curve handles after restyle | NOT CHECKED |

## v1.3b platform rollout (2026-12-06) DRAFT
Soft-fill, borderless chips and icon tiles now apply to every shell tool (not only studio mode). Rebuilt: blueprint-lab, chrome-icon-set, construction-grid, foil-lab, grain-gradient, icon-outro, liquid-chrome, mockup-stage, halftone-lab. Old builds kept in `tools/_backup-pre-icons-2026-12-06/`.
Checked per tool (headless Chrome, 1360 px): loads, no console errors, every tab clicks, Motion drawer opens with 9 easing tiles and the tool's template tiles. Seen: foil-lab, grain-gradient, halftone-lab. NOT run: per-tool export tests, 390 px runs, light mode for the 8 older tools. NOT rebuilt: motion-studio (own code), riso-lab, bulk-card-maker (standalone pages).

## Scope correction (2026-12-07)
Owner: only Halftone Lab gets the new settings style. The eight other tools were put back from `_backup-pre-icons-2026-12-06/`; their new-shell builds are kept in `_side-new-shell-builds-2026-12-07/` (not deleted). Shell source keeps the changes (icon chips with glyphs, borderless tiles); other tools pick them up only when rebuilt.
Halftone Lab checks: PNG 3.5 MB, JPG, MP4 (H.264 1080x1080) exported from the Export menu; no console errors; 390 px: no horizontal overflow, Effect/Track/Interact tabs seen. Not run: GIF/WebM/ZIP/PSD/PDF exports, light mode.
