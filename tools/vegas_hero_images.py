#!/usr/bin/env python3
"""Export the /vegas skyline art as responsive, layered AVIF and WebP files.

Usage:
    python3 tools/vegas_hero_images.py <desktop.png> <mobile.png> [--preview DIR]

From each approved composite it derives two depth layers, so the city can
travel toward the viewer while the sky and mountains stay distant:

  far   skyline-<kind>-far-<w>   Sky and mountains. The Luxor beam is removed, and
                                 the area behind the buildings is filled with the
                                 mountain colour just above them, so nothing is
                                 duplicated when the city moves. Opaque.
  near  skyline-<kind>-near-<w>  Buildings, the Sphere, city lights, desert and the
                                 Luxor beam. Transparent above the building tops.

Stacked unmoved, the two layers reproduce the composite exactly. These are
prototypes cut from a flattened image; the dedicated layer renders described in
VEGAS_ART_DIRECTION.md replace them file for file.

Also writes skyline-<kind>-<w> (the flat composite) for the link-preview image.
Sizes never exceed the source width (no upscaling). Re-run whenever the art
changes, then check the numbers in SKYLINE in src/data/vegas.ts.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'public' / 'images' / 'vegas' / 'hero'
WIDTHS = {'desktop': [800, 1200, 1600, 2400, 3200], 'mobile': [430, 640, 860, 1290]}

# Where to look for the sky/city boundary (fractions of height), the Luxor beam,
# and the Sphere (centre x/y and diameter as fractions of width/height/width;
# keep in step with SKYLINE in src/data/vegas.ts).
CUT = {
    'desktop': {'scan': (0.40, 0.72), 'beam_x': 0.0952, 'beam_half': 0.013, 'beam_base': 0.600,
                'sphere': (0.6211, 0.6653, 0.0955)},
    'mobile': {'scan': (0.44, 0.66), 'beam_x': 0.0766, 'beam_half': 0.020, 'beam_base': 0.580,
               'sphere': (0.6530, 0.6078, 0.1676)},
}


def sizes_for(kind: str, w: int) -> list[int]:
    return sorted({x for x in WIDTHS[kind] if x < w * 0.95} | {w})


def remove_beam(a: np.ndarray, cfg: dict) -> np.ndarray:
    """Interpolate across the beam, row by row, above the pyramid's apex."""
    h, w, _ = a.shape
    cx = cfg['beam_x'] * w
    hw = max(4, round(cfg['beam_half'] * w))
    x0, x1 = int(cx - hw), int(cx + hw)
    y_end = int(cfg['beam_base'] * h)
    out = a.copy()
    left = a[:y_end, x0 - 3:x0].mean(axis=1)
    right = a[:y_end, x1:x1 + 3].mean(axis=1)
    t = ((np.arange(x0, x1) - x0) / max(1, x1 - x0))[None, :, None]
    out[:y_end, x0:x1] = left[:, None, :] * (1 - t) + right[:, None, :] * t
    return out


def building_tops(a: np.ndarray, cfg: dict) -> np.ndarray:
    """First row, per column, where a built structure starts (lit, magenta, or near-black)."""
    h, w, _ = a.shape
    blur = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32)
    R, G, B = blur[..., 0], blur[..., 1], blur[..., 2]
    mx = blur.max(axis=2)
    # Lit windows and signs, the Sphere's magenta, or the near-black Luxor pyramid
    # (the night sky is as dark, but has almost no green).
    dark = (mx < 23) & (G >= R - 3)
    dark[: int(cfg['beam_base'] * h)] = False  # the pyramid starts at the beam's base
    # Dark glass towers: their scattered windows sparkle; mountains and sky are smooth.
    g = Image.fromarray(np.clip(blur[..., 1], 0, 255).astype(np.uint8))
    texture = (np.asarray(g.filter(ImageFilter.MaxFilter(5))).astype(np.int16)
               - np.asarray(g.filter(ImageFilter.MinFilter(5))).astype(np.int16)) > 26
    lit = ((mx >= 100) & (G >= 58)) | ((R > 140) & (B > 90)) | dark | texture
    lit &= np.roll(lit, -1, axis=0) & np.roll(lit, -2, axis=0)  # ignore single-pixel stars
    # Join thin spires to the columns beside them, so a pod or antenna isn't split.
    lit |= np.roll(lit, 1, axis=1) | np.roll(lit, -1, axis=1)
    y0, y1 = int(cfg['scan'][0] * h), int(cfg['scan'][1] * h)
    band = lit[y0:y1]
    has = band.any(axis=0)
    tops = np.where(has, band.argmax(axis=0) + y0, y1)
    # The Sphere's dim upper rim isn't 'lit': take its outline from the measured circle.
    sx, sy, sd = cfg['sphere']
    r = sd * w / 2 + 1.5
    xs = np.arange(w)
    inside = np.abs(xs - sx * w) < r
    rim = sy * h - np.sqrt(np.clip(r * r - (xs - sx * w) ** 2, 0, None))
    tops = np.where(inside, np.minimum(tops, np.floor(rim).astype(int)), tops)
    return tops


def split(src: Path, kind: str):
    comp = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    h, w, _ = comp.shape
    cfg = CUT[kind]
    clean = remove_beam(comp, cfg)
    tops = building_tops(clean, cfg)

    rows = np.arange(h)[:, None]
    # Near layer: opaque from the building tops down, with a 2 px feather above.
    alpha = np.clip((rows - (tops[None, :] - 2)) / 2.0, 0, 1)
    # Plus the beam: whatever light the composite has over the cleaned sky.
    excess = np.clip((comp - clean).max(axis=2) / 28.0, 0, 1)
    alpha = np.maximum(alpha, excess)

    # Far layer: the cleaned sky and mountains above the tops. Behind the buildings,
    # each row is filled by interpolating sideways between the sky or mountain
    # pixels either side of them, so the ridges carry on behind the city when it
    # moves. Below the lowest mountains the fill sinks into the desert's dark.
    far = clean.copy()
    mx = clean.max(axis=2)
    unlit = (mx < 90) | (clean[..., 1] < 50)
    xs = np.arange(w)
    floor = int(np.percentile(tops, 90))
    dark = np.array([6, 3, 9], np.float32)
    last = None
    for y in range(int(tops.min()) - 1, h):
        hidden = y >= tops - 3
        if not hidden.any():
            continue
        ok = ~hidden & unlit[y]
        if ok.sum() >= 2:
            row = np.stack([np.interp(xs, xs[ok], clean[y, ok, c]) for c in range(3)], axis=1)
        else:
            row = last if last is not None else np.tile(dark, (w, 1))
        last = row
        fade = np.clip((y - floor) / (0.04 * h), 0, 1)
        far[y, hidden] = row[hidden] * (1 - fade) + dark * fade
    below = (rows >= tops[None, :] - 3)[..., None]
    # Soften the fill so no row-to-row banding survives.
    far_img = Image.fromarray(np.clip(far, 0, 255).astype(np.uint8))
    soft = np.asarray(far_img.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    far = np.where(below, soft, far)

    # Un-mix the near layer's colour where it is partly transparent, so near over far == composite.
    a3 = alpha[..., None]
    near_rgb = np.where(a3 > 0.999, comp, (comp - (1 - a3) * far) / np.maximum(a3, 1e-3))
    near = np.dstack([np.clip(near_rgb, 0, 255), alpha * 255]).astype(np.uint8)
    far = np.clip(far, 0, 255).astype(np.uint8)
    return Image.fromarray(comp.astype(np.uint8)), Image.fromarray(far), Image.fromarray(near), tops


def save(frame: Image.Image, base: Path, avif_q: int, webp_q: int) -> str:
    frame.save(f'{base}.avif', quality=avif_q, speed=4)
    frame.save(f'{base}.webp', quality=webp_q, method=6)
    return f'avif {Path(f"{base}.avif").stat().st_size // 1024} KB, webp {Path(f"{base}.webp").stat().st_size // 1024} KB'


def export(src: Path, kind: str, preview: Path | None) -> None:
    comp, far, near, tops = split(src, kind)
    w, h = comp.size
    sizes = sizes_for(kind, w)
    print(f'{kind}: source {w}x{h} -> {sizes}; building tops between {tops.min() / h:.3f} and {tops.max() / h:.3f} of height')
    for tw in sizes:
        th = round(h * tw / w)
        rs = (lambda im: im) if tw == w else (lambda im: im.resize((tw, th), Image.LANCZOS))
        print(f'  composite {tw}: {save(rs(comp), OUT / f"skyline-{kind}-{tw}", 60, 80)}')
        print(f'  far {tw}: {save(rs(far), OUT / f"skyline-{kind}-far-{tw}", 80, 90)}')
        print(f'  near {tw}: {save(rs(near), OUT / f"skyline-{kind}-near-{tw}", 62, 82)}')
    if preview:
        preview.mkdir(parents=True, exist_ok=True)
        far.save(preview / f'{kind}-far.png')
        near.save(preview / f'{kind}-near.png')
        recon = far.convert('RGBA')
        recon.alpha_composite(near)
        diff = np.abs(np.asarray(recon.convert('RGB')).astype(int) - np.asarray(comp).astype(int))
        print(f'  reconstruction error: max {diff.max()}, mean {diff.mean():.3f}')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    preview = None
    if '--preview' in sys.argv:
        preview = Path(sys.argv[sys.argv.index('--preview') + 1]).expanduser()
        args = [a for a in args if Path(a).expanduser() != preview]
    if len(args) != 2:
        sys.exit(__doc__)
    OUT.mkdir(parents=True, exist_ok=True)
    export(Path(args[0]).expanduser(), 'desktop', preview)
    export(Path(args[1]).expanduser(), 'mobile', preview)
