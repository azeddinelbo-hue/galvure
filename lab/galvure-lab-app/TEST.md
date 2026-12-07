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
