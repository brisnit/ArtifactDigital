#!/usr/bin/env python3
"""Export the /vegas skyline art as responsive AVIF and WebP files.

Usage:
    python3 tools/vegas_hero_images.py <desktop.png> <mobile.png>

Writes public/images/vegas/hero/skyline-{desktop,mobile}-<width>.{avif,webp}.
Sizes never exceed the source width (no upscaling). Re-run whenever the art
changes, then update widths in src/data/vegas.ts if the source size changed.
"""
import sys
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'public' / 'images' / 'vegas' / 'hero'
WIDTHS = {'desktop': [800, 1200, 1600, 2400, 3200], 'mobile': [430, 640, 860, 1290]}


def export(src: Path, kind: str) -> None:
    im = Image.open(src).convert('RGB')
    w, h = im.size
    sizes = sorted({x for x in WIDTHS[kind] if x < w * 0.95} | {w})
    print(f'{kind}: source {w}x{h} -> {sizes}')
    for tw in sizes:
        th = round(h * tw / w)
        frame = im if tw == w else im.resize((tw, th), Image.LANCZOS)
        base = OUT / f'skyline-{kind}-{tw}'
        frame.save(f'{base}.avif', quality=60, speed=4)
        frame.save(f'{base}.webp', quality=80, method=6)
        print(f'  {base.name}: avif {Path(f"{base}.avif").stat().st_size // 1024} KB, webp {Path(f"{base}.webp").stat().st_size // 1024} KB')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    OUT.mkdir(parents=True, exist_ok=True)
    export(Path(sys.argv[1]).expanduser(), 'desktop')
    export(Path(sys.argv[2]).expanduser(), 'mobile')
