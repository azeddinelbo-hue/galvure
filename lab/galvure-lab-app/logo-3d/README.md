# GALVURE Logo 3D (DRAFT)

**Problem:** turning a flat logo into a striking 3D visual (chrome, glass, foil, print finishes, motion) means juggling several tools; this one page does it from any SVG or PNG logo, for stills, loops, 3D files and websites.

## Use
1. In the GALVURE Lab, open **Logo 3D** from the Studios home (route `galvure-lab-app.html?studio=logo3d`), or open `logo-3d/logo-3d.html` directly. It is a separate studio: its own page, settings and look files. It opens on Liquid chrome with the GALVURE mark.
2. Drop your logo on the preview (or the import button): SVG is extruded exactly; PNG, JPG and WebP are traced (Shape → Invert trace if logo and background come out swapped).
3. **Look:** pick a family, Chrome, 3D or Foil, then a style. Every style has its own settings below the grid: material, colours, gradients, environment, liquid, glow, foil colours.
4. **Shape · Light · Motion · Finish:** form and view, lighting and background, movement and length, and a Finish from the Lab's 2D libraries (print, riso, dithering, glass, signal…) with its own settings and a mix.
5. **Export:** PNG (with or without background), JPG, WebP, video (MP4 where the browser can, otherwise WebM), GIF, PNG frames, and from the 3D family also a GLB model and a one-file web embed. "Look file" saves logo + settings to reopen later.

## What comes from where
| Part | Source |
|---|---|
| Chrome family (12 looks + material, environment, edge, liquid, glow libraries) | Lab engine `lc` (Liquid chrome) |
| Foil family (11 foils, 5 shapes) | Lab engine `foil` (Foil Lab) |
| 3D family textures: Gradients (24), Lab patterns (12) | Lab engines `gg`, `fx3` |
| Finish (134 effects in 14 categories) | Lab engines `fx2`, `fx3`, `rs` (Riso) |
| 3D family renderer, materials, keyframes, GLB | 3D Studio bundle `../lib/studio3d.js`, `../lib/studio3d-io.js` (shared with the Lab) |
| Logo-specific: 21 3D looks, reflection environments, logo motions, tracing, web embed, the panel | this file |

Location: `lab/galvure-lab-app/logo-3d/`. It shares the Lab app's `../lib/studio3d.js`, `../lib/studio3d-io.js` and `../fonts/` (keep the Lab app folder together). Its only own library, `lib/galvure-engines.js`, is generated, not hand-written: `python3 -I tools/build-engines.py` rebuilds it from `../src/_app-tool.js` and the Lab shell helpers (`../../galvure-lab/src`). Rebuild it whenever a Lab engine or library changes.

## Limits
- GLB and the web embed exist for the 3D family only (the Chrome and Foil engines draw pictures, not 3D models).
- The web embed loads three.js from jsDelivr, so it needs a connection; screen effects and finishes are not in it.
- MP4 needs a browser that records H.264 (Chrome, Edge); MP4 is capped at about 8.8 megapixels, so 4K square falls back to WebM. GIF is limited to 150 frames.
- Lab finishes run on the CPU: on slow machines the live preview lowers its resolution (exports are always full size).
- EPS, PostScript AI, PDF and PSD logos are not read; export SVG or PNG first.
- Settings that need a file, a webcam, text or a mask in the Lab engines are left out on purpose.

## Brand
Interface uses GALVURE tokens (dark #0B0D10, lime CTA #D4FD4F, coral #F47F74; light mode deep red #A10700) and Archivo. Logos are never recoloured unless the user picks a colour.

See [TEST.md](TEST.md) and [LICENCES.md](LICENCES.md).
