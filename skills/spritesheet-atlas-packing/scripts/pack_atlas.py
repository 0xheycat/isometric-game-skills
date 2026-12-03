#!/usr/bin/env python3
"""Pack transparent PNG sprites into a power-of-two texture atlas + JSON frame map.

Features:
- Deterministic ordering (idempotent output across runs)
- Power-of-two atlas sizing
- Padding + 1px edge extrusion to prevent texture bleeding at fractional zoom
- Preserves per-sprite anchors (defaults to bottom-center for isometric sprites)

Requires Pillow (`pip install pillow`).
Usage:
  python3 pack_atlas.py --input cleaned/ --out-dir dist/ --padding 2
"""
import argparse
import json
import sys
from pathlib import Path
from PIL import Image


def _candidate_sizes(max_size: int) -> list[tuple[int, int]]:
    powers = []
    s = 64
    while s <= max_size:
        powers.append(s)
        s *= 2
    pairs = [(w, h) for w in powers for h in powers]
    pairs.sort(key=lambda wh: (wh[0] * wh[1], abs(wh[0] - wh[1]), wh[0]))
    return pairs


def _try_shelf_pack(items: list[tuple[str, Image.Image]], atlas_w: int, atlas_h: int, padding: int):
    x = 0
    y = 0
    row_h = 0
    placements = []
    for name, im in items:
        bw = im.width + padding * 2
        bh = im.height + padding * 2
        if bw > atlas_w or bh > atlas_h:
            return None
        if x + bw > atlas_w:
            x = 0
            y += row_h
            row_h = 0
        if y + bh > atlas_h:
            return None
        placements.append((name, im, x + padding, y + padding))
        x += bw
        row_h = max(row_h, bh)
    return placements


def _extrude_edges(atlas: Image.Image, im: Image.Image, x: int, y: int) -> None:
    """Copy 1px border outward into padding to prevent bilinear texture bleeding."""
    w, h = im.size
    if w == 0 or h == 0:
        return
    # Top & bottom strips
    atlas.paste(im.crop((0, 0, w, 1)), (x, y - 1))
    atlas.paste(im.crop((0, h - 1, w, h)), (x, y + h))
    # Left & right strips
    atlas.paste(im.crop((0, 0, 1, h)), (x - 1, y))
    atlas.paste(im.crop((w - 1, 0, w, h)), (x + w, y))
    # Four corner pixels
    atlas.putpixel((x - 1, y - 1), im.getpixel((0, 0)))
    atlas.putpixel((x + w, y - 1), im.getpixel((w - 1, 0)))
    atlas.putpixel((x - 1, y + h), im.getpixel((0, h - 1)))
    atlas.putpixel((x + w, y + h), im.getpixel((w - 1, h - 1)))


def pack_atlas(
    input_dir: Path,
    out_dir: Path,
    *,
    atlas_name: str = "atlas",
    padding: int = 2,
    max_size: int = 2048,
    anchors_path: Path | None = None,
) -> tuple[Path, Path]:
    """Pack all PNG sprites in input_dir into <atlas_name>.png + <atlas_name>.json."""
    if padding < 1:
        raise ValueError("padding must be >= 1 to prevent texture bleeding")
    if not input_dir.is_dir():
        raise FileNotFoundError(f"Input directory does not exist: {input_dir}")

    pngs = sorted(p for p in input_dir.iterdir() if p.is_file() and p.suffix.lower() == ".png")
    if not pngs:
        raise FileNotFoundError(f"No PNG sprites found in {input_dir}")

    anchor_overrides: dict[str, dict[str, int]] = {}
    if anchors_path is not None:
        if not anchors_path.is_file():
            raise FileNotFoundError(f"Anchors file not found: {anchors_path}")
        with open(anchors_path, encoding="utf-8") as f:
            anchor_overrides = json.load(f)

    loaded: list[tuple[str, Image.Image]] = []
    seen_names: set[str] = set()
    for p in pngs:
        if p.stem in seen_names:
            raise ValueError(f"Duplicate sprite stem '{p.stem}' in {input_dir}")
        seen_names.add(p.stem)
        with Image.open(p) as im:
            loaded.append((p.stem, im.convert("RGBA")))

    # Sort tallest first (with deterministic name tie-breaker) for tighter shelf packing
    loaded.sort(key=lambda item: (-item[1].height, -item[1].width, item[0]))

    chosen_size = None
    placements = None
    for w, h in _candidate_sizes(max_size):
        res = _try_shelf_pack(loaded, w, h, padding)
        if res is not None:
            chosen_size = (w, h)
            placements = res
            break

    if chosen_size is None or placements is None:
        raise RuntimeError(f"Sprites do not fit within max atlas size {max_size}x{max_size}")

    atlas_w, atlas_h = chosen_size
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames: dict[str, dict[str, int]] = {}

    for name, im, x, y in placements:
        atlas.paste(im, (x, y))
        _extrude_edges(atlas, im, x, y)
        override = anchor_overrides.get(name, {})
        frames[name] = {
            "x": x,
            "y": y,
            "w": im.width,
            "h": im.height,
            "anchorX": int(override.get("anchorX", im.width // 2)),
            "anchorY": int(override.get("anchorY", im.height)),
        }

    out_dir.mkdir(parents=True, exist_ok=True)
    png_path = out_dir / f"{atlas_name}.png"
    json_path = out_dir / f"{atlas_name}.json"

    atlas.save(png_path, format="PNG")
    manifest = {
        "meta": {
            "image": png_path.name,
            "w": atlas_w,
            "h": atlas_h,
            "padding": padding,
        },
        "frames": dict(sorted(frames.items())),
    }
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    return png_path, json_path


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Pack PNG sprites into a power-of-two atlas + JSON map.")
    parser.add_argument("--input", "-i", required=True, help="Directory of cleaned PNG sprites")
    parser.add_argument("--out-dir", "-o", required=True, help="Output directory for atlas PNG + JSON")
    parser.add_argument("--name", default="atlas", help="Base filename for output (default: atlas)")
    parser.add_argument("--padding", type=int, default=2, help="Padding in px around each sprite (default: 2)")
    parser.add_argument("--max-size", type=int, default=2048, help="Max atlas dimension (default: 2048)")
    parser.add_argument("--anchors", help="Optional JSON file overriding {sprite: {anchorX, anchorY}}")
    args = parser.parse_args(argv)

    png_path, json_path = pack_atlas(
        Path(args.input),
        Path(args.out_dir),
        atlas_name=args.name,
        padding=args.padding,
        max_size=args.max_size,
        anchors_path=Path(args.anchors) if args.anchors else None,
    )
    print(f"Packed atlas -> {png_path} + {json_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
