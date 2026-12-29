#!/usr/bin/env python3
"""
/vegas production assets: check, scaffold and import.

Reads production artwork from ~/Desktop/VEGAS-PRODUCTION-ASSETS (or --src),
validates each file against VEGAS_V6_ASSET_MANIFEST.md, and writes responsive
AVIF + WebP into public/images/vegas/. Each import is recorded in
src/data/vegas-assets.json, which src/data/vegas.ts reads at build time, so an
imported photograph replaces its temporary treatment at the next build with no
code change.

Guarantees
  * Source artwork is only ever read. Nothing in the source folder is written,
    moved or re-saved.
  * The approved hero composites (public/images/vegas/hero/) are never written.
  * Existing outputs are not replaced unless --force is given.

Usage
  python3 tools/vegas_import_assets.py --scaffold   # create the numbered folders + READMEs
  python3 tools/vegas_import_assets.py --check      # what is present, missing or out of spec
  python3 tools/vegas_import_assets.py              # import everything present and in spec
  python3 tools/vegas_import_assets.py --only penthouse,sunrise
  python3 tools/vegas_import_assets.py --force      # re-import over earlier outputs

Requires Pillow with AVIF support (system python3 on this machine has it:
python3 -c "from PIL import features; print(features.check('avif'))").
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

try:
    from PIL import Image, features
except ImportError:  # pragma: no cover
    sys.exit('Pillow is required: python3 -m pip install pillow')

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
OUT_JSON = ROOT / 'src' / 'data' / 'vegas-assets.json'
DEFAULT_SRC = Path.home() / 'Desktop' / 'VEGAS-PRODUCTION-ASSETS'
PROTECTED = PUBLIC / 'images' / 'vegas' / 'hero'

AVIF_Q = 52
WEBP_Q = 80

# Aspect ratios the art must match (layers must align with the approved hero art).
HERO_D = 1586 / 992
HERO_M = 862 / 1825
SCREEN = 1179 / 2556

SECTIONS = {
    '01-hero-sphere': {
        'title': 'Hero and Sphere (reference only)',
        'priority': '—',
        'note': 'The approved six-layer night skyline stays as it is. This folder holds reference copies only; the importer never writes to public/images/vegas/hero/.',
    },
    '02-penthouse-britt': {'title': 'Meet Britt: nighttime penthouse', 'priority': 'P1'},
    '03-glass-capabilities': {'title': 'Capabilities: architectural glass and reflections', 'priority': 'P3'},
    '04-portfolio-environments': {'title': 'Portfolio environments, one per project', 'priority': 'P2'},
    '05-portfolio-screens': {'title': 'Portfolio screens (real product screens only)', 'priority': 'P1 (Senior-Living Ministry, DropQ) · P2 (others)'},
    '06-predawn-desert': {'title': 'What are you building?: pre-dawn desert and mountains', 'priority': 'P2'},
    '07-golden-morning': {'title': 'Engagements: golden morning light', 'priority': 'P2'},
    '08-sunrise-skyline': {'title': 'Invitation: the opening skyline at sunrise (layered)', 'priority': 'P1'},
}


# Desktop / mobile sizes per kind of environment, matched to the layers they fill
# (measured at 1440, 1920 and 390 px wide; object-fit: cover crops the rest).
WIDE = {'d': (2560, 1600), 'dw': [1280, 1920, 2560], 'm': (1290, 2796), 'mw': [640, 960, 1290]}   # full-width sections
TALL = {'d': (2048, 2560), 'dw': [1024, 1536, 2048], 'm': (1290, 2796), 'mw': [640, 960, 1290]}   # the capabilities glass
STAGE = {'d': (1920, 1920), 'dw': [960, 1440, 1920], 'm': (1290, 1935), 'mw': [640, 960, 1290]}   # portfolio stages


def env(key, folder, title, size=WIDE):
    (dw, dh), (mw, mh) = size['d'], size['m']
    return {
        'key': key, 'kind': 'env', 'folder': folder, 'title': title,
        'files': {
            'desktop': {'name': f'{key}-desktop.png', 'min': (dw, dh), 'aspect': dw / dh, 'alpha': False,
                        'out': f'/images/vegas/env/{key}-desktop', 'widths': size['dw']},
            'mobile': {'name': f'{key}-mobile.png', 'min': (mw, mh), 'aspect': mw / mh, 'alpha': False,
                       'out': f'/images/vegas/env/{key}-mobile', 'widths': size['mw'], 'optional': True},
        },
    }


SUNRISE_LAYERS = [('sky', False), ('mountains', True), ('strip', True), ('sprawl', True), ('ground', True)]


def sunrise():
    files = {}
    for layer, alpha in SUNRISE_LAYERS:
        files[f'desktop-{layer}'] = {'name': f'sunrise-desktop-{layer}.png', 'min': (3200, 2001), 'aspect': HERO_D, 'alpha': alpha,
                                     'out': f'/images/vegas/sunrise/skyline-desktop-{layer}', 'widths': [800, 1200, 1600, 2400, 3200]}
        files[f'mobile-{layer}'] = {'name': f'sunrise-mobile-{layer}.png', 'min': (1290, 2731), 'aspect': HERO_M, 'alpha': alpha,
                                    'out': f'/images/vegas/sunrise/skyline-mobile-{layer}', 'widths': [430, 640, 860, 1290]}
    return {'key': 'sunrise', 'kind': 'sunrise', 'folder': '08-sunrise-skyline', 'title': 'Sunrise skyline, five aligned layers', 'files': files}


def screens(project, slugs):
    return {
        'key': f'screens-{project}', 'kind': 'screens', 'folder': f'05-portfolio-screens/{project}', 'title': f'{project} screens',
        'files': {slug: {'name': f'{slug}.png', 'min': (1179, 2556), 'aspect': SCREEN, 'alpha': False,
                         'out': f'/images/vegas/screens/{slug}', 'widths': [420, 840], 'optional': True} for slug in slugs},
    }


ASSETS = [
    env('penthouse', '02-penthouse-britt', 'Nighttime penthouse above the Strip'),
    env('glass', '03-glass-capabilities', 'Architectural glass and city reflections', TALL),
    env('work-ministry', '04-portfolio-environments', 'Senior-Living Ministry: warm, human, community', STAGE),
    env('work-dropq', '04-portfolio-environments', 'DropQ: independent restaurant / food-drop counter', STAGE),
    env('work-bitco', '04-portfolio-environments', 'BITCO: industrial trade-show booth', STAGE),
    env('work-fitbritt', '04-portfolio-environments', 'FitBritt: athletic training space', STAGE),
    env('work-intelligence', '04-portfolio-environments', 'Artifact Intelligence: predictive learning space', STAGE),
    env('predawn', '06-predawn-desert', 'Pre-dawn desert and mountains'),
    env('morning', '07-golden-morning', 'Golden morning light'),
    sunrise(),
    # Published screens: replacements keyed by the existing file name.
    screens('senior-living', ['ministry-bible', 'ministry-listen', 'ministry-study', 'ministry-discover', 'ministry-profile']),
    screens('dropq', ['dropq-store', 'dropq-order']),
]


def load_json():
    if OUT_JSON.exists():
        return json.loads(OUT_JSON.read_text())
    return {'_note': '', 'env': {}, 'sunrise': None, 'screens': {}}


def inspect(path: Path, spec):
    """Return (ok, problems, image-info)."""
    problems = []
    with Image.open(path) as im:
        w, h = im.size
        has_alpha = im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info)
    mw, mh = spec['min']
    if w < mw or h < mh:
        problems.append(f'{w}×{h} is smaller than {mw}×{mh}')
    if abs((w / h) / spec['aspect'] - 1) > 0.005:
        problems.append(f'aspect {w / h:.4f} ≠ {spec["aspect"]:.4f} (±0.5%)')
    if spec['alpha'] and not has_alpha:
        problems.append('needs transparency (RGBA PNG)')
    return (not problems), problems, (w, h, has_alpha)


def outputs_for(spec):
    return [PUBLIC / f'{spec["out"]}-{w}.{ext}'.lstrip('/') for w in spec['widths'] for ext in ('avif', 'webp')]


def write(path: Path, spec, force: bool):
    targets = outputs_for(spec)
    for t in targets:
        if PROTECTED in t.parents:
            raise SystemExit(f'Refusing to write into the approved hero art: {t}')
    if not force and any(t.exists() for t in targets):
        return 'exists (use --force to replace)'
    with Image.open(path) as src:
        src.load()
        keep_alpha = spec['alpha']
        base = src.convert('RGBA' if keep_alpha else 'RGB')  # a new image: the source is never modified
    for w in spec['widths']:
        h = round(w * base.height / base.width)
        im = base if w == base.width else base.resize((w, h), Image.LANCZOS)
        out = PUBLIC / f'{spec["out"]}-{w}'.lstrip('/')
        out.parent.mkdir(parents=True, exist_ok=True)
        im.save(out.with_suffix('.avif'), 'AVIF', quality=AVIF_Q, speed=4)
        im.save(out.with_suffix('.webp'), 'WEBP', quality=WEBP_Q, method=6)
    return 'imported'


def record(data, asset, fkey, spec, size):
    w, h, _ = size
    ratio = h / w
    top = spec['widths'][-1]
    if asset['kind'] == 'env':
        slot = data['env'].setdefault(asset['key'], {})
        slot['desktop' if fkey == 'desktop' else 'mobile'] = {
            'base': spec['out'], 'widths': spec['widths'], 'width': top, 'height': round(top * ratio)}
    elif asset['kind'] == 'screens':
        lo, hi = spec['widths']
        data['screens'][fkey] = {'src': f'{spec["out"]}-{lo}.webp', 'src2x': f'{spec["out"]}-{hi}.webp', 'width': lo, 'height': round(lo * ratio)}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--src', type=Path, default=DEFAULT_SRC)
    ap.add_argument('--check', action='store_true', help='validate only; write nothing')
    ap.add_argument('--scaffold', action='store_true', help='create the numbered source folders and their READMEs')
    ap.add_argument('--only', default='', help='comma-separated asset keys (e.g. penthouse,sunrise,screens-dropq)')
    ap.add_argument('--force', action='store_true', help='replace earlier outputs')
    a = ap.parse_args()

    if a.scaffold:
        scaffold(a.src)
        return
    if not a.check and not features.check('avif'):
        sys.exit('This Pillow build has no AVIF support.')
    if not a.src.exists():
        sys.exit(f'No source folder at {a.src}. Run with --scaffold first.')

    only = {k for k in a.only.split(',') if k}
    data = load_json()
    changed = False
    print(f'Source: {a.src}\n')
    for asset in ASSETS:
        if only and asset['key'] not in only:
            continue
        print(f'[{asset["key"]}] {asset["title"]}')
        found_all = True
        results = {}
        for fkey, spec in asset['files'].items():
            p = a.src / asset['folder'] / spec['name']
            if not p.exists():
                found_all = found_all and spec.get('optional', False)
                print(f'   · missing   {asset["folder"]}/{spec["name"]}{" (optional)" if spec.get("optional") else ""}')
                continue
            ok, problems, size = inspect(p, spec)
            if not ok:
                found_all = False
                print(f'   ✗ rejected  {spec["name"]}: ' + '; '.join(problems))
                continue
            results[fkey] = (p, spec, size)
            print(f'   ✓ in spec   {spec["name"]} ({size[0]}×{size[1]})')
        if a.check:
            continue
        # The sunrise is all or nothing: its layers must arrive together to stay aligned.
        if asset['kind'] == 'sunrise' and (not found_all or len(results) != len(asset['files'])):
            if results:
                print('   → not imported: the sunrise needs every layer, desktop and mobile')
            continue
        if asset['kind'] == 'env' and 'desktop' not in results:
            continue
        for fkey, (p, spec, size) in results.items():
            status = write(p, spec, a.force)
            print(f'   → {spec["out"]}-*.avif/webp: {status}')
            if status == 'imported' or a.force:
                record(data, asset, fkey, spec, size)
                changed = True
        if asset['kind'] == 'sunrise' and results:
            data['sunrise'] = {
                'desktop': {'base': '/images/vegas/sunrise/skyline-desktop', 'widths': [800, 1200, 1600, 2400, 3200]},
                'mobile': {'base': '/images/vegas/sunrise/skyline-mobile', 'widths': [430, 640, 860, 1290]},
            }
            changed = True
    if changed:
        data['_note'] = ('Written by tools/vegas_import_assets.py. Records the production images that have been imported; '
                         'src/data/vegas.ts switches them on at build time. Do not edit by hand.')
        OUT_JSON.write_text(json.dumps(data, indent=2) + '\n')
        print(f'\nUpdated {OUT_JSON.relative_to(ROOT)}. Run npm run build and review the page.')
    elif not a.check:
        print('\nNothing new to import.')


def scaffold(src: Path):
    src.mkdir(parents=True, exist_ok=True)
    for folder, meta in SECTIONS.items():
        d = src / folder
        d.mkdir(parents=True, exist_ok=True)
        lines = [f'# {folder} · {meta["title"]}', '', f'Priority: {meta["priority"]}', '']
        if meta.get('note'):
            lines += [meta['note'], '']
        rows = [(asset, fk, spec) for asset in ASSETS for fk, spec in asset['files'].items()
                if asset['folder'] == folder or asset['folder'].startswith(folder + '/')]
        if rows:
            lines += ['Put these exact files here (PNG, sRGB). The importer reads them and never changes them.', '',
                      '| File | Minimum size | Transparency | Becomes |', '|---|---|---|---|']
            for asset, fk, spec in rows:
                sub = asset['folder'][len(folder) + 1:]
                name = f'{sub}/{spec["name"]}' if sub else spec['name']
                lines.append(f'| `{name}`{" (optional)" if spec.get("optional") else ""} | {spec["min"][0]}×{spec["min"][1]} | '
                             f'{"yes" if spec["alpha"] else "no"} | `public{spec["out"]}-<w>.avif/webp` |')
                if sub:
                    (d / sub).mkdir(parents=True, exist_ok=True)
            lines.append('')
        lines += ['Composition, palette, safe areas, parallax and the generation prompt for every file are in',
                  '`VEGAS_V6_ASSET_MANIFEST.md` (a copy sits in the top folder).', '',
                  'No text, logos or watermarks in any image. No real people’s faces except Britt’s own photographs.', '',
                  'Then, from the repository: `python3 tools/vegas_import_assets.py --check`, then without `--check` to import.', '']
        (d / 'README.md').write_text('\n'.join(lines))
    print(f'Scaffolded {src}')


if __name__ == '__main__':
    main()
