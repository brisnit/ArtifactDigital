#!/usr/bin/env python3
"""Temporary environment plate for /vegas, derived from the approved skyline art.

    python3 tools/vegas_env_images.py [SOURCE] [--out DIR] [--preview PNG]

SOURCE defaults to the published desktop composite
(public/images/vegas/hero/skyline-desktop-1586.webp). Writes
public/images/vegas/env/city-bokeh-{1600,800}.webp: the art's city-light band
seen out of focus, as through glass from a high floor. It is used behind the
founder portrait (03), behind the capabilities glass (04) and as a faint band
under the question (02).

It also writes public/images/vegas/env/dropq-line-{1200,600}.webp: the left
part of the published DropQ case photograph (a line waiting for a drop), cut
before the phones composited into it, so the stage can set the real screens
in front of it without showing the same screens twice.

Every light disc takes its position and colour from a lit pixel of the
approved art, so the plate is that same city, defocused. Nothing is invented,
and no text is drawn. It is a stand-in until a real defocused night plate is
photographed (3200x1800; see VEGAS_STORYBOARD.md).

The output is deterministic: the same source always gives the same files.
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = os.path.join(ROOT, 'public/images/vegas/hero/skyline-desktop-1586.webp')
DEFAULT_OUT = os.path.join(ROOT, 'public/images/vegas/env')
DROPQ_PHOTO = os.path.join(ROOT, 'public/brand_assets/cases/dropq-feature.webp')
# Where the phones composited into the published photograph begin (of 2520 px).
DROPQ_CUT = 1220
W, H = 1600, 900


def plate(src):
    art = Image.open(src).convert('RGB')
    aw, ah = art.size
    # The city-light band: from just above the Strip's towers to the desert edge.
    band = art.crop((0, int(ah * 0.40), aw, int(ah * 0.86))).resize((W, H), Image.LANCZOS)
    a = np.asarray(band).astype(np.float32)

    # Base: the band, deeply defocused and darkened, so it reads as haze and glow.
    haze = band.filter(ImageFilter.GaussianBlur(38))
    base = np.asarray(haze).astype(np.float32) * 0.55

    # Bokeh: discs at the art's brightest points, in the art's own colours.
    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    ys, xs = np.nonzero(lum > 150)
    rng = np.random.default_rng(7)
    keep = rng.choice(len(xs), size=min(520, len(xs)), replace=False)
    acc = np.zeros_like(base)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    for k in keep:
        x, y = float(xs[k]), float(ys[k])
        col = a[ys[k], xs[k]]
        # Nearer lights (lower in the frame) are larger and softer.
        depth = y / H
        r = 6 + depth * 20 + rng.random() * 10
        alpha = 0.10 + rng.random() * 0.22
        x0, x1 = int(max(0, x - r - 2)), int(min(W, x + r + 3))
        y0, y1 = int(max(0, y - r - 2)), int(min(H, y + r + 3))
        d = np.sqrt((xx[y0:y1, x0:x1] - x) ** 2 + (yy[y0:y1, x0:x1] - y) ** 2)
        # A soft-edged disc with a slightly brighter rim, like a real lens.
        disc = np.clip((r - d) / 2.2, 0, 1) * (0.78 + 0.22 * np.clip(d / r, 0, 1) ** 4)
        acc[y0:y1, x0:x1] += disc[..., None] * col[None, None, :] * alpha
    out = base + acc
    # Settle into the night: deepen the top, keep the glow low in the frame.
    fall = np.linspace(0.55, 1.0, H, dtype=np.float32)[:, None, None]
    out = np.clip(out * fall, 0, 255).astype(np.uint8)
    img = Image.fromarray(out).filter(ImageFilter.GaussianBlur(1.2))
    return img


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('source', nargs='?', default=DEFAULT_SRC)
    ap.add_argument('--out', default=DEFAULT_OUT)
    ap.add_argument('--preview')
    args = ap.parse_args()
    img = plate(args.source)
    os.makedirs(args.out, exist_ok=True)
    for w, q in ((1600, 68), (800, 66)):
        im = img if w == W else img.resize((w, round(H * w / W)), Image.LANCZOS)
        path = os.path.join(args.out, f'city-bokeh-{w}.webp')
        im.save(path, 'WEBP', quality=q, method=6)
        print(f'{path}  {im.size[0]}x{im.size[1]}  {os.path.getsize(path) // 1024} KB')
    if args.preview:
        img.save(args.preview)

    photo = Image.open(DROPQ_PHOTO).convert('RGB')
    cut = photo.crop((0, 0, round(photo.size[0] * DROPQ_CUT / 2520), photo.size[1]))
    for w, q in ((1200, 70), (600, 68)):
        im = cut.resize((w, round(cut.size[1] * w / cut.size[0])), Image.LANCZOS)
        path = os.path.join(args.out, f'dropq-line-{w}.webp')
        im.save(path, 'WEBP', quality=q, method=6)
        print(f'{path}  {im.size[0]}x{im.size[1]}  {os.path.getsize(path) // 1024} KB')


if __name__ == '__main__':
    main()
