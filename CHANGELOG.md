# Changelog

All notable changes to this project are documented here. This project adheres to
[Semantic Versioning](https://semver.org/) and the
[Keep a Changelog](https://keepachangelog.com/) format.

## [Unreleased]

## [1.1.0] — 2026-12-03

### Added
- **Godot 4 engine reference pack** (`godot4-isometric-tilemap`, skill #21) covering `TileMapLayer`, Diamond Down 2:1 setup, and `y_sort_origin` depth sorting.
- **Reference engine modules (`engine/`):**
  - `engine/pathfinding.js` + unit tests — zero-dependency A* pathfinding on `(col, row)` grid coordinates with 4/8-way movement, diagonal corner-cutting guard, octile/Manhattan heuristics, node budget, and exact collinearity pruning (`simplifyPath`).
  - `engine/camera.js` + unit tests — pan, cursor-anchored zoom (`zoomCameraAt`), bounds clamping, `worldToScreen`/`screenToWorld`, and pixel-snapped canvas transform (`getCanvasTransform`).
  - `engine/autotile.js` + unit tests — 4-bit (16-tile) and 8-bit blob (47-tile with corner masking) bitmask helpers plus `computeBitmaskLayer` caching.
- **Runnable Python asset pipeline scripts (`skills/*/scripts/`):**
  - `skills/transparent-cutout-cleanup/scripts/cleanup_alpha.py` — alpha defringing, `alpha=0` RGB cleanup, optional 1px alpha erosion, and dark/light halo preview sheet generator.
  - `skills/spritesheet-atlas-packing/scripts/pack_atlas.py` — deterministic power-of-two shelf bin-packer with padding, 1px edge extrusion, and JSON frame + anchor manifest.
  - `skills/asset-pipeline-automation/scripts/build_assets.py` — one-command idempotent `clean -> pack -> validate` orchestrator with stale PNG pruning and loud failure on missing map sprites.
- **Live GitHub Pages demo** (`demo/` + `.nojekyll`) playable directly in the browser.
- **Spanish README** (`README.es-ES.md`).

### Changed
- Registered `godot4-isometric-tilemap` in the `using-isometric-skills` routing table.
- Tightened `scripts/validate_skills.py` to enforce trigger-first descriptions, core anatomy sections (`Overview`, `Process`, `Verification`), router table coverage, and CRLF line-ending normalization.
- Updated `engine/README.md` and `SKILL.md` files for `transparent-cutout-cleanup`, `spritesheet-atlas-packing`, and `asset-pipeline-automation` with runnable CLI usage.
- Clarified 21 total skills vs. 20 core pipeline skills across `README.md`, `README.es-ES.md`, `docs/build-a-game.md`, and `assets/pipeline.svg`.

## [1.0.0] — 2026-06-11

First public release. 🎉 A complete, agent-ready toolkit for building isometric games.

### Added
- **20 SKILL.md skills** across the full pipeline: low-VRAM ComfyUI setup, art
  direction, seamless terrain, object/building/character/animated sprite
  generation, cutout cleanup, atlas packing, autotiling, grid math, Canvas2D
  renderer, depth sorting, tilemap format, pathfinding, camera controls, tile
  picking, performance optimization, and asset-pipeline automation — plus the
  `using-isometric-skills` router meta-skill.
- **Live demo** (`demo/`) — a single-file, dependency-free Canvas2D isometric
  renderer with procedural terrain, depth-sorted objects, tile picking, pan/zoom
  camera, and a toggleable **sprite mode** with embedded painterly sprites.
- **Tested engine** (`engine/`) — `iso.js` grid math (`gridToScreen`,
  `screenToGrid`, `tileAt`, `depth`, `depthSort`) with a passing Node test suite.
- **Headless example** (`examples/`) — `sample-map.json` + `render-map.mjs` that
  renders the map to SVG/PNG using the tested engine.
- **Terrain tile set** — water, sand, grass, road (path), field, and **bare
  ground (Dirt / Tanah)**, with the brown path vs. bare-ground distinction made
  explicit in the docs and palette.
- **Style guide** (`STYLE.md`) — locked painterly palette + the "Obsidian & Gold"
  product-UI brand layer.
- **Proof layer** — `GOAL.md`, `docs/build-a-game.md`, `skills.json` catalog, a
  `validate_skills.py` validator, and CI (`.github/workflows/validate.yml`) that
  validates every skill and runs the engine tests on each push.
- **Repo polish** — README with badges, gallery, hero banner, animated demo,
  social preview, FUNDING config, issue/PR templates, code of conduct,
  contributing guide, and MIT license.

[Unreleased]: https://github.com/0xheycat/isometric-game-skills/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/0xheycat/isometric-game-skills/releases/tag/v1.1.0
[1.0.0]: https://github.com/0xheycat/isometric-game-skills/releases/tag/v1.0.0
