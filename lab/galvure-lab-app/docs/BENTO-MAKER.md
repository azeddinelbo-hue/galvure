# Bento Maker Studio

Open the fifth studio card on the Lab home screen, or use `?studio=bento`. This is a dedicated full-page editor, not a Design or Motion tool, and does not create a Design/Motion project. The independent local draft is saved through IndexedDB; use Bento JSON for multiple portable documents, backups and sharing. New Bento replaces the current local draft only after confirmation. The original Lab projects are unchanged. Exports can be imported manually into other studios.



- Grid: fixed canvas presets, 1–12 rows/columns, gaps, padding, corner radius, four presets, seeded rectangular partition, card split/add/remove, drag to move or edit coordinates/spans, collision rejection, undo/redo.
- Card: color, stroke, opacity, individual corner radius, text, local raster/SVG/video import and cover/contain. Optional per-card fade, slide-up or scale entrance with delay and duration. Source assets embedded in the Bento JSON. No remote uploads.
- Output: PNG/JPG, SVG with vector rectangles/text and embedded artwork, layered raster-card PSD using existing ag-psd, layered raster-card PDF (Illustrator-readable) using the Lab PDF writer, standalone responsive HTML/CSS, browser-supported silent MP4/WebM at 15 fps (maximum 1280 px), editable JSON. Static export freezes video at current frame. Import exported files manually in other Lab studios.
- Limits: no native AI writer (use SVG for editable vectors or PDF for Illustrator-readable raster card layers), no per-card timeline/keyframe transfer, no audio, no vector path editing inside imported SVG, no guaranteed MP4 support or Photoshop/Illustrator interchange fidelity. SVG text metrics and browser CSS may differ from Canvas. Independent local draft persistence; no GLV integration. Browser/CPU testing and export compatibility verification are required.
- Next validation: inspect all controls, test layout geometry and invalid moves, media decode/cancel/cleanup, JSON round trip, PSD order and compatibility, SVG appearance, WebM and MP4 where supported, and home card/direct route, local draft reload and other studio project integrity. Do not claim native AI or full editable round-trip until tested.

## Verification
JavaScript syntax and 2,592 deterministic grid/JSON round-trip cases passed, plus collision, bounds, canvas size, media scheme and motion state guards. Source and deployment modules are mirrored. No live browser tests or export decoding were performed.

## Canvas-first UI revision
One resizable settings sidebar with Layout and Tile tabs, collapsible groups, visual layout choices, paired sliders/numeric inputs, global palette and stroke controls, drag/drop image/video and swatches, tile move/resize ghost, zoom/fit/pan, compact export selector and keyboard shortcuts. Layout regeneration reuses existing tile content by order; fewer tiles require confirmation when content would be removed. Four grid algorithms: Bento, Uniform, Hero and Strips. Browser UX verification remains necessary.

## Reference-parity generation
Independent implementations of eleven public reference grid styles, complexity, directional bias, span bounds, individual margins, aspect/row-column locks, local saved size/palette/layout presets, export shortcuts. Algorithm outputs are not identical to the reference. No reference code or assets copied.
