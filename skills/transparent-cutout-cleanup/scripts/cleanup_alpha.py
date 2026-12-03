#!/usr/bin/env python3
"""Clean alpha edges on cutout PNG sprites to eliminate halo/fringe pixels.

Requires Pillow (`pip install pillow`).
Usage:
  python3 cleanup_alpha.py --input raw/ --output cleaned/ --erode 1 --preview preview.png
"""
import argparse
import sys
from pathlib import Path
from PIL import Image, ImageFilter


def clean_image(img: Image.Image, *, erode: int = 0, alpha_cutoff: int = 8) -> Image.Image:
    """Return a straight-alpha RGBA image with defringed edges and clean alpha=0 RGB."""
    rgba = img.convert("RGBA")
    w, h = rgba.size
    r_ch, g_ch, b_ch, a_ch = rgba.split()

    # Optional morphological 1px alpha erosion (iterated `erode` times)
    for _ in range(max(0, erode)):
        a_ch = a_ch.filter(ImageFilter.MinFilter(3))

    rgba = Image.merge("RGBA", (r_ch, g_ch, b_ch, a_ch))
    src = rgba.load()
    out = rgba.copy()
    dst = out.load()

    # Decontaminate semi-transparent fringe pixels using nearby opaque RGB
    for y in range(h):
        for x in range(w):
            r, g, b, a = src[x, y]
            if a <= alpha_cutoff:
                dst[x, y] = (0, 0, 0, 0)
            elif a < 250:
                sr = sg = sb = count = 0
                for ny in range(max(0, y - 1), min(h, y + 2)):
                    for nx in range(max(0, x - 1), min(w, x + 2)):
                        nr, ng, nb, na = src[nx, ny]
                        if na >= 240:
                            sr += nr
                            sg += ng
                            sb += nb
                            count += 1
                if count > 0:
                    dst[x, y] = (sr // count, sg // count, sb // count, a)

    return out


def make_preview_sheet(images: list[tuple[str, Image.Image]], scale: int = 2) -> Image.Image:
    """Render each cleaned sprite side-by-side on dark and light backgrounds for halo inspection."""
    if not images:
        raise ValueError("No images to preview")
    pad = 12
    row_h = max(im.height * scale for _, im in images) + pad * 2
    col_w = max(im.width * scale for _, im in images) + pad * 2
    sheet = Image.new("RGB", (col_w * 2, row_h * len(images)), (18, 18, 24))

    for idx, (_, im) in enumerate(images):
        y0 = idx * row_h
        dark_bg = Image.new("RGBA", (col_w, row_h), (16, 18, 24, 255))
        light_bg = Image.new("RGBA", (col_w, row_h), (242, 244, 248, 255))
        scaled = im.resize((im.width * scale, im.height * scale), Image.Resampling.NEAREST)
        ox = (col_w - scaled.width) // 2
        oy = (row_h - scaled.height) // 2
        dark_bg.alpha_composite(scaled, (ox, oy))
        light_bg.alpha_composite(scaled, (ox, oy))
        sheet.paste(dark_bg.convert("RGB"), (0, y0))
        sheet.paste(light_bg.convert("RGB"), (col_w, y0))

    return sheet


def process_path(
    input_path: Path,
    output_path: Path,
    *,
    erode: int = 0,
    alpha_cutoff: int = 8,
    preview_path: Path | None = None,
) -> list[Path]:
    """Clean a single PNG or all PNGs in a directory (sorted deterministically)."""
    written: list[Path] = []
    preview_items: list[tuple[str, Image.Image]] = []

    if input_path.is_file():
        out_file = (output_path / input_path.name) if output_path.is_dir() else output_path
        out_file.parent.mkdir(parents=True, exist_ok=True)
        with Image.open(input_path) as im:
            cleaned = clean_image(im, erode=erode, alpha_cutoff=alpha_cutoff)
            cleaned.save(out_file, format="PNG")
            written.append(out_file)
            preview_items.append((input_path.stem, cleaned))
    elif input_path.is_dir():
        output_path.mkdir(parents=True, exist_ok=True)
        pngs = sorted(p for p in input_path.iterdir() if p.is_file() and p.suffix.lower() == ".png")
        if not pngs:
            raise FileNotFoundError(f"No PNG files found in {input_path}")
        for p in pngs:
            out_file = output_path / p.name
            with Image.open(p) as im:
                cleaned = clean_image(im, erode=erode, alpha_cutoff=alpha_cutoff)
                cleaned.save(out_file, format="PNG")
                written.append(out_file)
                preview_items.append((p.stem, cleaned))
    else:
        raise FileNotFoundError(f"Input path does not exist: {input_path}")

    if preview_path and preview_items:
        preview_path.parent.mkdir(parents=True, exist_ok=True)
        make_preview_sheet(preview_items).save(preview_path, format="PNG")

    return written


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Clean alpha edges and defringe cutout PNG sprites.")
    parser.add_argument("--input", "-i", required=True, help="Input PNG file or directory")
    parser.add_argument("--output", "-o", required=True, help="Output PNG file or directory")
    parser.add_argument("--erode", type=int, default=0, help="1px alpha erosion passes (default: 0)")
    parser.add_argument("--cutoff", type=int, default=8, help="Alpha <= cutoff becomes 0 (default: 8)")
    parser.add_argument("--preview", help="Optional path for light/dark halo inspection sheet PNG")
    args = parser.parse_args(argv)

    written = process_path(
        Path(args.input),
        Path(args.output),
        erode=args.erode,
        alpha_cutoff=args.cutoff,
        preview_path=Path(args.preview) if args.preview else None,
    )
    print(f"Cleaned {len(written)} sprite(s) -> {args.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
