# Systems plan: one engine, many identities

Goal: any base effect is a starting engine the user pushes into something branded through
Shape, Pattern, Mapping and Style. Not more filters.

Model: `Effect = Engine x Shape x Pattern x Mapping x Style` (plus Variation, Animation, which already exist as seed/phase and keyframes).

## Fit with the current code
- Engines: FX2 `kind` modes in `src/40-effects.js` (152). Flat `state` object, grouped by technique.
- Presets/history/save already serialise `state`, so new keys must be plain numbers/strings with defaults (old projects load unchanged).
- Do NOT add 200 modes. Add a small **Units** engine family that reads the new keys, and let existing cellular modes (halftone/mosaic/LED/hex/stipple) adopt them one by one.

## New state keys (all optional, defaulted)
| Group | Keys |
|---|---|
| Shape | `shape` (circle, ring, square, rounded, bar-v, bar-h, diamond, triangle, hex, star, cross, line, pill), `shapeSize`, `shapeRatio`, `shapeRadius`, `shapeStroke`, `shapeFill` (solid/outline), `shapeRotate`, `shapeJitter`, `shapeSizeVar` |
| Pattern | `layout` (square, hex, brick, diagonal, concentric, spiral, radial, scanline), `spacing`, `rowOffset`, `radialCount`, `spiralTurns`, `layoutWarp` |
| Mapping | `mapSource` (luma, red, green, blue, hue, saturation, alpha, edge, center-distance, noise), `mapTarget` (size, opacity, rotation, spacing, color, displacement), `mapAmount`, `mapFalloff`, `mapInvert` |
| Style | `palette` (2-3 colour roles: primary, secondary, accent, background), `glow`, `edge` (crisp/soft/noisy), `material` (flat, glossy, neon, matte-grain) |
| System | `seedLock`, preset name |

## UI order (inspector sections)
Effect, Shape, Pattern, Mapping, Style, Variation, Animation. Sections collapse; each has reset.

## Build order
1. **Slice 1 (smallest useful):** Units engine with Shape x Pattern(square, hex, concentric) x Mapping(luma -> size) + 3-colour palette. Done when: one photo gives 3 clearly different identities by changing only these controls, undo/redo and save/reload keep them, export matches preview.
2. **Slice 2:** Saved Style Presets (named, stored with project + export/import as JSON; seed lock). Done when: preset applies to a different image and reproduces the same look.
3. **Slice 3:** More mapping targets and sources (rotation, opacity, edge, hue); remaining shapes; remaining layouts.
4. **Slice 4:** Existing cellular modes adopt Shape/Pattern keys.
5. **Later (needs owner's go):** logo-as-shape/mask (needs SVG/layer input path), recursive modes, materials, template systems, per-layer variation rules.

## Cut or defer
Custom glyph/SVG shapes, nesting, flocking, node maps, 3D-like materials (sphere/cube/tube), mask layer and brush maps. Each is its own feature; add only after Slice 2 is used on real work.

## Constraints
CPU-first, render kernel capped at ~960 px long edge then resampled, deterministic by seed, no dependencies.

## Status (built on galvure-lab-studios)
Done in the Units system (FX2 `units`): shapes (12 + line, glyph, image/logo), layouts (square, hex, brick, concentric, spiral, radial, diagonal, wave rows, flow field, scan lines), mapping sources (brightness, channels, hue, saturation, alpha, edges, centre distance, angle, top-to-bottom, fake lighting, noise) and targets (size, opacity, rotation, colour, push out), palette roles with lock, style (flat, glossy, neon, embossed, nested layers, glow, edge softness, grain), variation (mirror, progressive scale, alternate rows, dropout, scatter, size variation, seed), seven starting looks, presets with rename and JSON export, undo, project save, motion-builder parameters.
Checked: Phase 1 tests 61/61, PNG export matches preview, no slowdown seen at 160 cells in headless Chrome, 390 px width has no horizontal overflow.
Not done: mask/text/layer-as-source mapping, per-layer variation rules, existing cellular modes sharing these controls, true 3D materials, light theme and Safari checks.
