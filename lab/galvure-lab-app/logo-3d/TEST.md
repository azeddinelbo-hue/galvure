# Logo 3D: test results (2026-12-09, DRAFT)

Headless Chromium (Playwright), software WebGL (SwiftShader). No real GPU was used.
Also checked inside the Lab: the Studios home lists Logo 3D (8 cards), its card opens `?studio=logo3d`, Logo 3D loads in the Lab frame with the Lab libraries (12 chrome looks), its own back arrow is hidden there, "← Lab" returns to the home; no console errors.
Inputs: the real GALVURE mark and wordmark SVGs (`assets/`), a 4-point star SVG, the mark as a transparent PNG and as a JPG on white (made from the SVG with sharp).

Run: `node tests/full.cjs OUT` → `python3 -I tests/check-exports.py OUT` → `node tests/phone.cjs OUT2`. `tests/looks-sheet.cjs` renders a contact sheet of the 3D looks.

## Passed (last full run)
- Loads without console errors; opens on Liquid chrome with the GALVURE mark.
- Lab libraries loaded through `lib/galvure-engines.js`: 12 chrome, 16 foil (11 foils, 5 shapes), 24 gradients, 12 patterns, 134 finishes in 14 categories.
- All 28 chrome and foil looks draw the logo (pixel count against the background).
- Engine settings change the picture: Material tile, Edge profile, Environment tile, Bevel size, Turn, Reflection brightness, Blur sliders. Chrome settings land on four tabs: Look 32, Shape 14, Light 28, Motion 4 controls.
- One finish from each of the 14 categories changes the visual; a picked finish (Riso) shows 13 own controls plus Mix; a finish also works on the 3D family; live preview shows it (red share of preview pixels 0.175 with Riso "Ink + Highlight").
- Lab gradients and patterns texture the 3D logo and show their own settings (10 groups).
- 3D family: preview frame matches 1:1, 16:9, 9:16; 10 sliders and 11 chips/colours change the output; transparent background gives alpha 0 corners; all 21 looks show the logo; all 15 textures render; all 11 motions move; loop seam (frame 0 vs last) mean difference 0 to 0.03 / 255; undo and redo.
- Imports: SVG wordmark with a CSS-hidden element (hidden element dropped), SVG star, traced PNG (2 × 2, square kept), traced JPG on white (2 × 2), traced wordmark PNG (2 × 0.32); EPS gives a clear message.
- Exports read back from disk: PNG with and without background (1080), 2K PNG, JPG, WebP, GIF (30 frames, loops), transparent GIF (transparent index), PNG frames ZIP (45), MP4 **H.264** 1080×1080 for the 3D family (44 frames) and the chrome family (29 frames, 1 s), GLB (glTF 2.0, 1 mesh, 1 animation clip), web embed (one 343 KB HTML), look file (logo + settings) which reopens. Chrome PNG transparent and chrome GIF also pass.
- Phone 390 px: no sideways scroll on any of the 5 tabs, tap targets ≥ 30 px, no console errors. Light mode screenshot taken.

## Found by looking or measuring, and fixed
- 3D Studio (Lab app): every post effect failed to compile, and the first effect pass read and wrote the same buffer (blank frame). Fixed in `src/post.js` and patched into both `lib/studio3d.js` copies.
- Flat chrome: the stock studio environment gave a front-facing face nothing to reflect. Generated contrasty reflection maps (horizon + softbox strips).
- Glass, prism, iridescent, frosted, clay and textile were invisible or flat on their backgrounds; retuned.
- Traced PNG/JPG came out half width (doubled grid coordinates wrapped rows). Fixed; widths now measured.
- Full-bleed logo on white was traced inverted. Better background guess, plus an **Invert trace** button.
- SVG classes (e.g. `opacity:0` in the GALVURE wordmark) were ignored. Now resolved through the DOM.
- Engine tile picks did not stick (the shell sets the value, then calls the handler); canvas tile thumbnails; tiles overflowing the panel.
- Phone Finish tab widened the page (grid min-width). Fixed and checked on every tab.
- The live preview starved the page under software WebGL. Added adaptive preview resolution (exports stay full size).
- Planet look disappeared when turned edge-on. Added a fill light.

## Not tested / not done
- Real GPU, Safari, Firefox; real Illustrator/Photoshop exports of other logos; very complex logos (thousands of paths).
- Web embed opened in a browser: it loads three.js from jsDelivr and this machine has no internet in the browser, so only its structure was checked.
- 4K video (falls back to WebM by design), GIF longer than 1.5 s, foil family exports (chrome family covers the Lab-engine export path).
- Light mode beyond one screenshot; keyboard-only use; screen reader labels of engine controls (they use the engines' own labels).
- Every one of the 134 finishes individually (one per category was checked), every engine control.
- Known open item: in the 3D Studio app, a solid background darkens when an effect is on (see `../galvure-lab-app/docs/3D-STUDIO.md`).
