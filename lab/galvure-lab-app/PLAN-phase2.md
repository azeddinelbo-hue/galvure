# GALVURE Lab app: phase 2 plan (DRAFT, 2026-12-07)

Status 2026-12-07: Step 0, Step 1 and Step 2 done (all six tools merged; checked by syntax only). Step 3 complete: 18 starters built and reopened, previews decoded, sample PNG exported and documentation added. See TEST.md and LICENCES.md for coverage and redistribution checks. Owner review pending.

Goal: the six tools not yet merged become engines in the one editor, without making it too heavy for this computer.

## Rules for this phase (because of the machine)
- **One engine per session.** Build, one short check, stop. No full test suite unless you ask.
- **Load 3D lazily.** A WebGL engine creates its 3D context only when a layer first uses it. Today Foil starts with the page; with 4 WebGL engines that would mean 4 contexts in memory at once.
- **Library thumbnails on demand.** Draw a thumbnail when its category scrolls into view, not all 150+ at start (this is what makes the first seconds slow).
- Stop and report if a step needs more than the computer can handle.

## Step 0: fixes and lighter load (do first, small)
| What | Why |
|---|---|
| Lazy WebGL start for Foil; thumbnails drawn on scroll | keeps the app light before more 3D engines arrive |
| Fix the 3D foil thumbnails (all look the same) | seen in a screenshot of the 3D workspace |
| "Use the layers below" as the 3D object (Foil) | 3D then works on your own picture/text, like the 2D engines |

## Step 1: 2D engines (same pattern as Gradient and Line art)
| Tool | How it joins | Size of work |
|---|---|---|
| construction-grid | effect over the layers below: measures the logo underneath, draws guides on top | medium (its own picture source swapped for the layer input) |
| icon-outro | generator layer: end card drawn over the layers below; its text animations stay its own | medium |
| riso-lab | not built on the shell: port its two-ink effect to the engine contract first | medium-large (port, not wrap) |

## Step 2: 3D engines (3D workspace)
| Tool | How it joins | Size of work |
|---|---|---|
| liquid-chrome | 3D generator, logo/text from its own input or the layers below | medium |
| chrome-icon-set | 3D generator, icon sets; library gets a "3D icons" category | medium (large icon data, loaded on first use) |
| mockup-stage | the layers below become the picture on the mockup (WebGL) | medium |

## Step 3: finish
- Template gallery: build `lib/templates.js` from `templates/recipes.js` (heavy: run once, in the background, or on another machine).
- Docs: TEST.md, LICENCES.md (collect from each tool), sample output.
- motion-studio is not merged: the shell timeline already covers it.

## Order and what you decide
Suggested order: Step 0, then construction-grid, icon-outro, liquid-chrome, chrome-icon-set, mockup-stage, riso-lab (the port last because it is the only rewrite).
Before each step: you say go. After each step: DRAFT until you write APPROVED.

