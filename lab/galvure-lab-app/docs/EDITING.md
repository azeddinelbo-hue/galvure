# Shared creative editing — CPU-first batch 2

Implemented: persistent layer lock and linked flat grouping, Shift/Ctrl-click selection, layer name drag selection, horizontal/vertical center alignment, distribution (3+ layers), optional 5% snap, canvas selection with approximate axis-aligned bounds, move/scale/rotate static unlocked non-keyframed elements, keyboard nudging, history/save serialization for lock/group, duplicate image media reference, idle mask-overlay correction.

Limits: flat linked groups are not nested compositing groups. Direct canvas controls intentionally exclude keyframed elements and Motion workspace; bounds approximate styled typography/rotated artwork. Image duplication shares immutable media; video/camera duplication is blocked. Lock covers inspector, canvas, effect replacement and layer actions; visibility remains toggleable. Browser tests pending.

Smoke test: import image, duplicate, hide, reorder; Shift-click two static text/shape layers; group; select a group member; drag and resize selection; undo/redo; lock/unlock; save/reopen; repeat after studio switch. Check masks don't accumulate while idle, old GLV opens, export unchanged.

Next: complete actual browser checks, layer copy/paste, group nesting/clipping, geometry tools and lightweight static effects. Heavy rendering deferred. Zero new dependencies or costs.
