#!/usr/bin/env python3
"""One-command isometric asset pipeline: clean -> pack -> validate.

Idempotent and CI-ready: prunes stale cleaned PNGs removed from raw/, then fails
loudly (exit code 1) if any sprite referenced by a tilemap JSON is missing from
the packed atlas or lacks valid integer anchors.

Requires Pillow (`pip install pillow`).
Usage:
  python3 build_assets.py --raw raw/ --out dist/ --map examples/sample-map.json
"""
import argparse
import importlib.util
import json
import sys
from pathlib import Path


def _load_sibling_module(module_name: str, script_path: Path):
    if not script_path.exists():
        raise FileNotFoundError(f"Required pipeline script not found: {script_path}")
    spec = importlib.util.spec_from_file_location(module_name, script_path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not load module from {script_path}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _prune_stale_pngs(raw_dir: Path, cleaned_dir: Path) -> int:
    """Remove PNGs in cleaned_dir that no longer exist in raw_dir for true idempotency."""
    if not cleaned_dir.is_dir():
        return 0
    raw_names = {p.name for p in raw_dir.iterdir() if p.is_file() and p.suffix.lower() == ".png"}
    removed = 0
    for p in cleaned_dir.iterdir():
        if p.is_file() and p.suffix.lower() == ".png" and p.name not in raw_names:
            p.unlink()
            removed += 1
    return removed


def validate_atlas_against_map(atlas_json_path: Path, map_json_path: Path) -> list[str]:
    """Verify every sprite referenced in map_json_path exists in atlas.json with valid anchors."""
    errors: list[str] = []
    with open(atlas_json_path, encoding="utf-8") as f:
        atlas = json.load(f)
    with open(map_json_path, encoding="utf-8") as f:
        tilemap = json.load(f)

    frames = atlas.get("frames", {})
    if not frames:
        errors.append("Atlas has no frames.")
        return errors

    for name, info in frames.items():
        if type(info.get("anchorX")) is not int or type(info.get("anchorY")) is not int:
            errors.append(f"Sprite '{name}' is missing integer anchorX/anchorY.")

    referenced: set[str] = set()
    for layer in tilemap.get("layers", []):
        if layer.get("type") == "objects":
            for item in layer.get("items", []):
                sprite = item.get("sprite")
                if sprite:
                    referenced.add(sprite)

    for sprite in sorted(referenced):
        if sprite not in frames:
            errors.append(f"Map '{map_json_path.name}' references missing sprite '{sprite}'.")

    return errors


def main(argv: list[str] | None = None) -> int:
    skills_root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description="Run isometric asset pipeline: clean -> pack -> validate.")
    parser.add_argument("--raw", required=True, help="Directory containing raw cutout PNG sprites")
    parser.add_argument("--cleaned", help="Directory for cleaned PNGs (default: <out>/cleaned)")
    parser.add_argument("--out", required=True, help="Output directory for atlas.png + atlas.json")
    parser.add_argument("--map", help="Optional tilemap JSON to validate sprite references against")
    parser.add_argument("--erode", type=int, default=0, help="1px alpha erosion passes (default: 0)")
    parser.add_argument("--padding", type=int, default=2, help="Atlas padding in px (default: 2)")
    parser.add_argument("--max-size", type=int, default=2048, help="Max atlas dimension (default: 2048)")
    parser.add_argument("--anchors", help="Optional anchors override JSON")
    parser.add_argument("--preview", help="Optional light/dark halo preview PNG path")
    args = parser.parse_args(argv)

    raw_dir = Path(args.raw)
    out_dir = Path(args.out)
    cleaned_dir = Path(args.cleaned) if args.cleaned else (out_dir / "cleaned")

    cleanup_mod = _load_sibling_module(
        "cleanup_alpha",
        skills_root / "transparent-cutout-cleanup" / "scripts" / "cleanup_alpha.py",
    )
    pack_mod = _load_sibling_module(
        "pack_atlas",
        skills_root / "spritesheet-atlas-packing" / "scripts" / "pack_atlas.py",
    )

    pruned = _prune_stale_pngs(raw_dir, cleaned_dir)
    cleaned_files = cleanup_mod.process_path(
        raw_dir,
        cleaned_dir,
        erode=args.erode,
        preview_path=Path(args.preview) if args.preview else None,
    )
    png_path, json_path = pack_mod.pack_atlas(
        cleaned_dir,
        out_dir,
        padding=args.padding,
        max_size=args.max_size,
        anchors_path=Path(args.anchors) if args.anchors else None,
    )
    prune_note = f" (pruned {pruned} stale)" if pruned else ""
    print(f"[1/3] Cleaned {len(cleaned_files)} sprite(s){prune_note} -> {cleaned_dir}")
    print(f"[2/3] Packed atlas -> {png_path} + {json_path}")

    if args.map:
        errors = validate_atlas_against_map(json_path, Path(args.map))
        if errors:
            print("[3/3] Validation FAILED:", file=sys.stderr)
            for err in errors:
                print(f"  - {err}", file=sys.stderr)
            return 1
        print(f"[3/3] Validated all sprite references against {args.map}")
    else:
        print("[3/3] Validation skipped (no --map provided)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
