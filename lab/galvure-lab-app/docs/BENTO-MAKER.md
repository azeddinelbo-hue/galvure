# Bento Maker — initial integrated release

Available from the Design and Motion Studio library. A modal operates on the current project without making a new studio or changing the current project ID. Save the separate editable .bento.json document before reloading; session edits are retained in memory while the page stays open.

- Grid: fixed canvas presets, 1–12 rows/columns, gaps, padding, corner radius, four presets, seeded rectangular partition, card split/add/remove, drag to move or edit coordinates/spans, collision rejection, undo/redo.
- Card: color, stroke, opacity, individual corner radius, text, local raster/SVG/video import and cover/contain. Optional per-card fade, slide-up or scale entrance with delay and duration. Source assets embedded in the Bento JSON. No remote uploads.
- Output: PNG/JPG, SVG with vector rectangles/text and embedded artwork, layered raster-card PSD using existing ag-psd, layered raster-card PDF (Illustrator-readable) using the Lab PDF writer, standalone responsive HTML/CSS, browser-supported silent MP4/WebM at 15 fps (maximum 1280 px), editable JSON. Static export freezes video at current frame. Insert still or recorded video as one media layer in the current Lab project.
- Limits: no native AI writer (use SVG for editable vectors or PDF for Illustrator-readable raster card layers), no per-card timeline/keyframe transfer, no audio, no vector path editing inside imported SVG, no guaranteed MP4 support or Photoshop/Illustrator interchange fidelity. SVG text metrics and browser CSS may differ from Canvas. No persistence into GLV yet. Browser/CPU testing and export compatibility verification are required.
- Next validation: inspect all controls, test layout geometry and invalid moves, media decode/cancel/cleanup, JSON round trip, PSD order and compatibility, SVG appearance, WebM and MP4 where supported, and Design/Motion insertion and existing project integrity. Do not claim native AI or full editable round-trip until tested.

## Verification
JavaScript syntax and 2,592 deterministic grid/JSON round-trip cases passed, plus collision, bounds, canvas size, media scheme and motion state guards. Source and deployment modules are mirrored. No live browser tests or export decoding were performed.
