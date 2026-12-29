# /vegas images

Images used by the CES 2027 page at `/vegas`.

- Image slots are defined in `src/data/vegas.ts` (`ASSETS` for scenery and the portrait, each project's `screens` for product images).
- To replace an image, put the new file here, then set its `src`, `width` and `height` in `src/data/vegas.ts`. Hero slots left as `null` keep their code-drawn fallback.
- Sizes, crops and prompts for every slot are in `VEGAS_ART_DIRECTION.md` at the repo root.

Current files:

| File | Source | Status |
|---|---|---|
| `ministry-*.webp` (5) | Cropped from the published case study image | Low resolution (194 × 408). Replace with real exports. |
| `dropq-store.webp`, `dropq-order.webp` | Cropped from the published DropQ case image | OK |
| `hero/skyline-*-{sky,mountains,strip,sprawl,ground}-*`, `hero/skyline-*-sphere-matte.webp` | Six aligned depth layers. **Temporary**: cut from the approved skyline art by `tools/vegas_hero_images.py`; production renders replace them file for file (`--layers`, see VEGAS_ART_DIRECTION.md) | In use (hero and closing band) |
| `hero/skyline-<kind>-<width>.*` | The flat approved skyline, untouched, same tool | Source for the link-preview image; not loaded by the page |
| `og-vegas.jpg` | Screenshot of the new hero | In use |
