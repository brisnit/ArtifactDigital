#!/usr/bin/env python3
"""Export the /vegas skyline art as responsive, layered AVIF and WebP files.

Usage:
    python3 tools/vegas_hero_images.py <desktop.png> <mobile.png> [--preview DIR]
    python3 tools/vegas_hero_images.py <desktop.png> <mobile.png> --layers DIR

The hero is six aligned layers per orientation (see SKYLINE in src/data/vegas.ts):

  sky        skyline-<kind>-sky-<w>        Sky and the painted ranges; filled behind the buildings. Opaque.
  mountains  skyline-<kind>-mountains-<w>  The ranges from the ridge down, feathered.
  strip      skyline-<kind>-strip-<w>      Buildings, the Sphere and the Luxor beam.
  sprawl     skyline-<kind>-sprawl-<w>     The valley of city lights, from the Strip's base down.
  ground     skyline-<kind>-ground-<w>     The desert floor and the road, lifted slightly so it reads.
  matte      skyline-<kind>-sphere-matte   Where the Sphere's own surface shows (white with alpha, 256 px).

Default mode: TEMPORARY layers cut from the approved composite. Stacked unmoved they
reproduce it (apart from the gently lifted desert). The composite itself is also
written, untouched, as skyline-<kind>-<w> (link previews, no-JS fallback reference).

--layers DIR: production mode. Encodes dedicated renders from DIR as they are
(<kind>-<layer>.png, see VEGAS_ART_DIRECTION.md), at the same names and widths, so
nothing else changes. After either mode, check the numbers in SKYLINE.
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
                'sphere': (0.6211, 0.6653, 0.0955), 'sphere_base': 0.36,
                'ridge_scan': 0.44, 'base': 0.709, 'ground_max': 0.80},
    'mobile': {'scan': (0.44, 0.66), 'beam_x': 0.0766, 'beam_half': 0.020, 'beam_base': 0.580,
               'sphere': (0.6530, 0.6078, 0.1676), 'sphere_base': 0.31,
               'ridge_scan': 0.46, 'base': 0.625, 'ground_max': 0.68},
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


def smooth_line(v: np.ndarray, r: int, spikes: int = 0) -> np.ndarray:
    """A running median then mean along x, so a boundary follows the land, not single pixels.
    `spikes` > 0 first takes a running max (rows count down), removing narrow upward spikes."""
    v = v.astype(np.float32)
    if spikes:
        pad = np.pad(v, spikes, mode='edge')
        v = np.array([pad[i:i + 2 * spikes + 1].max() for i in range(len(v))])
    pad = np.pad(v, r, mode='edge')
    med = np.array([np.median(pad[i:i + 2 * r + 1]) for i in range(len(v))])
    k = np.ones(2 * r + 1) / (2 * r + 1)
    return np.convolve(np.pad(med, r, mode='edge'), k, mode='valid')


def ridge_line(clean: np.ndarray, tops: np.ndarray, cfg: dict) -> np.ndarray:
    """Top of the mountains, per column: the sky glows red, the ranges are bluer (more green to red)."""
    h, w, _ = clean.shape
    blur = np.asarray(Image.fromarray(clean.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    ratio = blur[..., 1] / (blur[..., 0] + 4)
    m = ratio > 0.37
    m &= np.roll(m, -1, axis=0) & np.roll(m, -2, axis=0)
    y0 = int(cfg['ridge_scan'] * h)
    band = m[y0:]
    has = band.any(axis=0)
    ridge = np.where(has, band.argmax(axis=0) + y0, tops)
    ridge = np.minimum(ridge, tops)
    return np.minimum(smooth_line(ridge, 3, spikes=2), tops).round().astype(int)


def ground_line(comp: np.ndarray, cfg: dict) -> np.ndarray:
    """Top of the desert floor, per column: the first row below the Strip with no city light beneath it."""
    h, w, _ = comp.shape
    mx = np.asarray(Image.fromarray(comp.astype(np.uint8)).convert('L').filter(ImageFilter.MaxFilter(5))).astype(np.float32)
    y0, look = int(cfg['base'] * h) + 2, int(0.05 * h)
    lit = mx > 46
    out = np.full(w, int(cfg['ground_max'] * h))
    # Rows from which there is no light for `look` rows: scan from the bottom up.
    run = np.zeros(w, int)
    for y in range(h - 1, y0 - 1, -1):
        run = np.where(lit[y], 0, run + 1)
        ok = (run >= look) & (y <= out)
        out = np.where(ok, y, out)
    out = np.clip(out, y0 + 4, int(cfg['ground_max'] * h))
    return smooth_line(out, 10, spikes=14).round().astype(int)


def ramp(rows: np.ndarray, edge: np.ndarray, feather: float) -> np.ndarray:
    """0 above `edge`, 1 from `edge` down, over `feather` px."""
    return np.clip((rows - (edge[None, :] - feather)) / max(feather, 1e-3), 0, 1)


def unmix(comp: np.ndarray, below: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    a3 = alpha[..., None]
    return np.where(a3 > 0.999, comp, (comp - (1 - a3) * below) / np.maximum(a3, 1e-3))


def split(src: Path, kind: str):
    """Six aligned layers from one composite. Stacked unmoved they reproduce it."""
    comp = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
    h, w, _ = comp.shape
    cfg = CUT[kind]
    clean = remove_beam(comp, cfg)
    tops = building_tops(clean, cfg)
    ridge = ridge_line(clean, tops, cfg)
    base = int(cfg['base'] * h)
    gtop = np.maximum(ground_line(comp, cfg), base + 6)
    rows = np.arange(h)[:, None]
    xs = np.arange(w)
    dark = np.array([6, 3, 9], np.float32)

    # 2 · Mountains: from the ridge down. Behind the buildings each row is filled by
    # interpolating sideways between the mountain pixels either side, so the ranges
    # carry on behind the Strip; below the lowest slopes the fill sinks into the dark.
    mtn = clean.copy()
    mx = clean.max(axis=2)
    unlit = (mx < 90) | (clean[..., 1] < 50)
    floor = int(np.percentile(tops, 90))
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
        mtn[y, hidden] = row[hidden] * (1 - fade) + dark * fade
    soft = np.asarray(Image.fromarray(np.clip(mtn, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32)
    mtn = np.where((rows >= tops[None, :] - 3)[..., None], soft, mtn)
    # The mountain layer is the same picture from the ridge down, feathered. The sky
    # keeps its own copy of the ranges beneath it: identical at rest, and as the camera
    # moves the nearer mountains only ever grow over that copy, never away from it.
    a_m = ramp(rows, ridge, 3.0)
    mtn_rgb = mtn

    # 1 · Sky: the sky and the ranges as painted, with the fill behind the buildings.
    sky = mtn

    # 3 · Strip: the buildings, the Sphere and the Luxor beam, from the building tops down.
    a_s = ramp(rows, tops, 2.0)
    excess = np.clip((comp - clean).max(axis=2) / 28.0, 0, 1)
    a_s = np.maximum(a_s, excess)
    strip_rgb = unmix(comp, mtn, a_s)

    # 4 · City lights: the valley of lights in front of the Strip, from its base down.
    # Below the desert's edge (hidden at rest) it settles into the desert's own dark,
    # so no second road appears when the ground moves away.
    a_p = ramp(rows, np.full(w, base), 5.0)
    # The fill is the desert's own tone, row by row (so it has no road), with a fine grain.
    lifted = 255 * (np.clip(comp, 0, 255) / 255) ** 0.72
    tone = np.median(lifted, axis=1, keepdims=True)
    grain = (np.random.default_rng(7).random((h, w, 1)).astype(np.float32) - 0.5) * 5
    desert = np.asarray(Image.fromarray(np.clip(tone + grain, 0, 255).astype(np.uint8).repeat(1, 1)).filter(
        ImageFilter.GaussianBlur(0.6))).astype(np.float32)
    k = np.clip((rows - (gtop[None, :] + 0.025 * h)) / (0.03 * h), 0, 1)[..., None]
    sprawl_rgb = comp * (1 - k) + desert * k

    # 5 · Desert foreground: from the edge of the lights down. Lifted a little and
    # given a touch of local contrast, so the scrub, gravel and road read at night.
    a_g = ramp(rows, gtop, 0.012 * h)
    lum = comp.max(axis=2, keepdims=True)
    detail = np.asarray(Image.fromarray(np.clip(lifted, 0, 255).astype(np.uint8)).filter(
        ImageFilter.UnsharpMask(radius=3, percent=90, threshold=0))).astype(np.float32)
    depth = np.clip((rows - gtop[None, :]) / (0.12 * h), 0, 1)[..., None]  # more lift toward the viewer
    ground_rgb = comp * (1 - depth) + detail * depth
    ground_rgb = np.where(lum > 60, comp, ground_rgb)  # leave city lights at the edge untouched

    # 6 · Sphere matte: where the Sphere's own surface is visible (the buildings in front cut it).
    sx, sy, sd = cfg['sphere']
    cx, cy, r = sx * w, sy * h, sd * w / 2
    S = 256
    gy, gx = np.mgrid[0:S, 0:S]
    px = cx - r + (gx + 0.5) / S * 2 * r
    py = cy - r + (gy + 0.5) / S * 2 * r
    disc = np.clip((r - np.hypot(px - cx, py - cy)) / 1.2 + 0.5, 0, 1)
    samp = comp[np.clip(py.astype(int), 0, h - 1), np.clip(px.astype(int), 0, w - 1)]
    R, G, B = samp[..., 0], samp[..., 1], samp[..., 2]
    front = (G > 0.62 * R) & (R > 120) | (py > cy + cfg['sphere_base'] * r)  # warm buildings, or below the base
    matte = disc * ~front
    matte = np.asarray(Image.fromarray((matte * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))) / 255

    def rgba(rgb, a):
        # Colour under fully transparent pixels is never seen: blank it so it costs nothing.
        a = np.clip(a, 0, 1)
        rgb = np.where((a > 0.002)[..., None], np.clip(rgb, 0, 255), 0)
        return Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8))

    layers = {
        'sky': Image.fromarray(np.clip(sky, 0, 255).astype(np.uint8)),
        'mountains': rgba(mtn_rgb, a_m),
        'strip': rgba(strip_rgb, a_s),
        'sprawl': rgba(sprawl_rgb, a_p),
        'ground': rgba(ground_rgb, a_g),
    }
    mask = Image.fromarray(np.dstack([np.full((S, S, 3), 255), matte * 255]).astype(np.uint8))
    lines = {'ridge': ridge, 'tops': tops, 'base': base, 'ground': gtop}
    return Image.fromarray(comp.astype(np.uint8)), layers, mask, lines


def save(frame: Image.Image, base: Path, avif_q: int, webp_q: int) -> str:
    frame.save(f'{base}.avif', quality=avif_q, speed=4)
    frame.save(f'{base}.webp', quality=webp_q, method=6)
    return f'avif {Path(f"{base}.avif").stat().st_size // 1024} KB, webp {Path(f"{base}.webp").stat().st_size // 1024} KB'


QUALITY = {'sky': (70, 86), 'mountains': (64, 82), 'strip': (62, 82), 'sprawl': (60, 80), 'ground': (64, 82)}


def export(src: Path, kind: str, preview: Path | None) -> None:
    comp, layers, mask, lines = split(src, kind)
    w, h = comp.size
    sizes = sizes_for(kind, w)
    f = lambda v: f'{np.min(v) / h:.3f}-{np.max(v) / h:.3f}'
    print(f"{kind}: source {w}x{h} -> {sizes}; ridge {f(lines['ridge'])}, tops {f(lines['tops'])}, "
          f"base {lines['base'] / h:.3f}, ground {f(lines['ground'])}")
    for tw in sizes:
        th = round(h * tw / w)
        rs = (lambda im: im) if tw == w else (lambda im: im.resize((tw, th), Image.LANCZOS))
        print(f'  composite {tw}: {save(rs(comp), OUT / f"skyline-{kind}-{tw}", 60, 80)}')
        for name, im in layers.items():
            print(f'  {name} {tw}: {save(rs(im), OUT / f"skyline-{kind}-{name}-{tw}", *QUALITY[name])}')
    mask.save(OUT / f'skyline-{kind}-sphere-matte.webp', lossless=True)
    print(f'  sphere matte: {(OUT / f"skyline-{kind}-sphere-matte.webp").stat().st_size // 1024} KB')
    if preview:
        preview.mkdir(parents=True, exist_ok=True)
        recon = layers['sky'].convert('RGBA')
        for name in ['mountains', 'strip', 'sprawl', 'ground']:
            layers[name].save(preview / f'{kind}-{name}.png')
            recon.alpha_composite(layers[name])
        layers['sky'].save(preview / f'{kind}-sky.png')
        mask.save(preview / f'{kind}-sphere-matte.png')
        diff = np.abs(np.asarray(recon.convert('RGB')).astype(int) - np.asarray(comp).astype(int))
        above = diff[: int(lines['ground'].min())]
        print(f'  reconstruction error above the desert: max {above.max()}, mean {above.mean():.3f}; overall mean {diff.mean():.3f}')


def export_layers(src: Path, layer_dir: Path, kind: str) -> None:
    """Production layers: encode dedicated renders as they are, at the same names and widths.

    Expects <layer_dir>/<kind>-{sky,mountains,strip,sprawl,ground}.png and <kind>-sphere-matte.png,
    each registered to the composite <src> (same aspect ratio, any resolution)."""
    comp = Image.open(src).convert('RGB')
    w, h = comp.size
    for name in QUALITY:
        im = Image.open(layer_dir / f'{kind}-{name}.png')
        im = im.convert('RGB' if name == 'sky' else 'RGBA')
        assert abs(im.width / im.height - w / h) < 0.002, f'{kind}-{name}: aspect ratio differs from the composite'
        for tw in sizes_for(kind, im.width):
            out = im if tw == im.width else im.resize((tw, round(im.height * tw / im.width)), Image.LANCZOS)
            print(f'  {name} {tw}: {save(out, OUT / f"skyline-{kind}-{name}-{tw}", *QUALITY[name])}')
    matte = Image.open(layer_dir / f'{kind}-sphere-matte.png').convert('L').resize((256, 256), Image.LANCZOS)
    Image.merge('RGBA', [Image.new('L', matte.size, 255)] * 3 + [matte]).save(OUT / f'skyline-{kind}-sphere-matte.webp', lossless=True)
    print(f'  {kind} sphere matte written (white with alpha, 256 px, framed on the Sphere)')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    preview = None
    if '--preview' in sys.argv:
        preview = Path(sys.argv[sys.argv.index('--preview') + 1]).expanduser()
        args = [a for a in args if Path(a).expanduser() != preview]
    if '--layers' in sys.argv:
        ld = Path(sys.argv[sys.argv.index('--layers') + 1]).expanduser()
        args = [a for a in args if Path(a).expanduser() != ld]
    if len(args) != 2:
        sys.exit(__doc__)
    OUT.mkdir(parents=True, exist_ok=True)
    if '--layers' in sys.argv:
        layer_dir = Path(sys.argv[sys.argv.index('--layers') + 1]).expanduser()
        for kind, src in (('desktop', args[0]), ('mobile', args[1])):
            export_layers(Path(src).expanduser(), layer_dir, kind)
    else:
        export(Path(args[0]).expanduser(), 'desktop', preview)
        export(Path(args[1]).expanduser(), 'mobile', preview)
