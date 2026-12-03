# 🧮 Reference engine

Pure, zero-dependency, **unit-tested** reference modules backing the isometric engine and gameplay skills. Import them directly so core math, pathfinding, camera transforms, and autotiling bitmasks are proven—not re-implemented from scratch.

| Module | What it provides | Backed skill |
|---|---|---|
| [`iso.js`](iso.js) | `gridToScreen`, `screenToGrid`, `tileAt`, `depth`, `depthSort` (2:1 diamond) | [`isometric-grid-math`](../skills/isometric-grid-math/SKILL.md), [`depth-sorting-occlusion`](../skills/depth-sorting-occlusion/SKILL.md) |
| [`pathfinding.js`](pathfinding.js) | `findPath` (A* with 4/8-way, corner-cut guard, node budget), `heuristic`, `simplifyPath` | [`isometric-pathfinding`](../skills/isometric-pathfinding/SKILL.md) |
| [`camera.js`](camera.js) | `createCamera`, `panCamera`, `zoomCameraAt`, `clampCamera`, `worldToScreen`, `screenToWorld`, `getCanvasTransform` | [`camera-pan-zoom-controls`](../skills/camera-pan-zoom-controls/SKILL.md) |
| [`autotile.js`](autotile.js) | `bitmask4` (16-tile), `bitmask8` (47-tile blob with corner masking), `computeBitmaskLayer` | [`autotiling-transitions`](../skills/autotiling-transitions/SKILL.md) |

```js
import { gridToScreen, tileAt, depthSort } from "./iso.js";
import { findPath } from "./pathfinding.js";
import { createCamera, zoomCameraAt, screenToWorld } from "./camera.js";
import { computeBitmaskLayer } from "./autotile.js";

gridToScreen(3, 2);                          // -> { x, y } pixel anchor
tileAt(mouseX, mouseY);                      // -> { col, row } under cursor
depthSort(sprites);                          // -> back-to-front draw order
findPath(walkable, { col: 0, row: 0 }, { col: 4, row: 3 });
```

## Run the tests

```bash
node --test engine/*.test.mjs
```
