# /vegas — Art Direction and Image Requirements

The CES 2027 page (`/vegas`) ships with procedural, code-drawn art for every scene, so it works today with no generated imagery. Each slot below can be replaced with a generated or photographed image without touching layout code. See "How to replace an image" at the end.

## V6 status: environments, showcases and conversion (December 2026)

V6 keeps the V5 journey and the approved arrival unchanged. **The production asset manifest is now `VEGAS_V6_ASSET_MANIFEST.md`**. It supersedes the V5 manifest in `VEGAS_STORYBOARD.md` for everything except the hero layers (section "Production layers" below, still current).

- Each section has an independent environment layer: `ENVIRONMENTS` in `src/data/vegas.ts`, rendered by `src/components/vegas/VegasEnvironment.astro`. Each layer has its own position, scale, opacity, parallax, feathered edges, overlay and mobile alternative.
- Portfolio projects use one reusable showcase, `src/components/vegas/ProductShowcase.astro`. A showcase stays hidden (`showcase.visible`) until its real screens exist.
- The sunrise is ready for ten production layers. They replace the CSS grade with no layout change.
- Imports: `tools/vegas_import_assets.py` reads `~/Desktop/VEGAS-PRODUCTION-ASSETS/`, writes AVIF and WebP, and records the import in `src/data/vegas-assets.json`. It never writes over the approved hero art or the source files.

## V5 status: one night in Las Vegas (December 2026)

V5 carries the arrival's night through the whole page, ending in a sunrise over the same skyline. The section-by-section storyboard, the colour ramps and the complete V5 asset manifest are in `VEGAS_STORYBOARD.md`. In short:

- The arrival (V4) is unchanged.
- Section 08 now returns to the opening composition, using the same six layers and the same framing, with a **temporary CSS sunrise grade**. The production sunrise layer set described in the storyboard replaces slot 8 below.
- In the temporary grade, the Luxor beam is still lit, because it is part of the night art. In the production sunrise layers it should be off.
- One new temporary plate, `public/images/vegas/env/city-bokeh-*`, comes from the approved art via `tools/vegas_env_images.py`. It is used in the question, Meet Britt and the capabilities.
- `env/dropq-line-*` is the published DropQ case photograph, cut before the phones that were composited into it.

## V4 status: six layers and the Sphere's light (December 2026)

The hero and the closing band use the approved Las Vegas skyline art (one landscape image, one portrait image). **The approved composites are never replaced**: they are exported untouched as `skyline-<kind>-<w>`, and every layer below is derived from them until production layers arrive. The procedural hero layers and the sunrise slot (sections 1–5 and 8 below) are superseded and kept only as reference.

| Item | Source | In use |
|---|---|---|
| Desktop skyline | `vegas-hero-desktop.png`, 1586 × 992 | Landscape screens. AVIF and WebP at 800, 1200 and 1586 wide. |
| Mobile skyline | `vegas-hero-mobile.png`, 862 × 1825 | Portrait screens (phones and portrait tablets). AVIF and WebP at 430, 640 and 862 wide. |

### How the arrival works

The hero is pinned for 140vh of scroll on desktop and 85vh on phones. A camera travels toward the Sphere through six aligned layers. Each layer scales about the Sphere by `z / (z − travel)`, where `z` is its distance (`SKYLINE.layers` in `src/data/vegas.ts`; phones use `zTall` for the two nearest layers, because the camera travels further there). Depth comes from the layers moving against each other: the Strip grows by at most 1.6× (1.85× on phones), while the desert rushes past and the sky barely moves. Layers only translate and scale uniformly, so nothing stretches or warps. Code: `src/scripts/vegas-camera.js`.

| Scroll | What happens |
|---|---|
| 0–20% | Moving from the first pixel: the desert starts to pass, the city lights open, the headline drifts up and the copy sinks. Headline and CTAs stay readable and usable. Headlights run along the desert road. |
| 20–45% | The headline lifts away; the desert foreground rushes past the viewer; the city nears. |
| 45–75% | The journey toward the Strip. The camera settles on the Sphere, and its illuminated points begin to separate from the surface. |
| 75–100% | Night closes in around the Sphere; its light flies toward the viewer. About a third passes the camera; the rest slows to a hover in front of the night. |
| Hand-off | The same light stays with the viewer and comes into focus as the question rises. |
| Question | The same particles form the section's compositions: found (a point), ordered (a grid), a loop (a ring), then the accent. |

**The Sphere** (`src/scripts/vegas-sphere.js`) stays exactly as painted: its brightness, rich magenta and photographic texture. A canvas over it only adds light (screen blend), all taken from the art itself: soft bands of light travelling along the art's own ribbons, the art's LED points glinting, and a restrained halo. It also reads the art's illuminated points (the brightest pixels inside the Sphere's matte); those exact points are where the particles separate from the surface.

**The particles** (`src/scripts/vegas-particles.js`) travel in perspective about the Sphere, so they grow, spread and speed up as they near the lens. Depth of field: particles off the focal plane soften into wider, dimmer discs, with their energy conserved so they never flare. Motion blur follows each particle's real movement between frames. Bloom is limited to each sprite's own falloff.

**The road** (`src/scripts/vegas-road.js`): a few cars on the road the art already paints. Headlights come toward you in one lane, and taillights head for the Strip in the other. They are drawn inside the desert layer so they travel with it.

**Pacing:** the choreography follows the scroll position through a light critical damping (about 75 ms), so a thumb flick or a wheel notch reads as a deliberate move; the page itself scrolls natively.

Reduced motion: no pinning, no camera and no canvases; the layers rest as the approved picture and all copy is shown. Low-power devices and data saver: the camera runs (it is cheap), the canvases don't. Without JavaScript the stacked layers show the approved picture.

### Today's layers: TEMPORARY, cut from the approved art

`python3 tools/vegas_hero_images.py <desktop.png> <mobile.png>` derives them:

| # | File | Temporary content | Depth (z) | Known limits |
|---|---|---|---|---|
| 1 | `skyline-<kind>-sky-<w>` | The sky and the painted ranges; behind the buildings, rows carried sideways | 20 | The far range is part of the sky. |
| 2 | `skyline-<kind>-mountains-<w>` | The ranges from a detected ridge down, feathered | 8 | The ridge is detected by colour; the faint back range on the dark left may stay in the sky. |
| 3 | `skyline-<kind>-strip-<w>` | Buildings, the Sphere and the Luxor beam, from the detected rooftops | 3.4 | Two dark glass towers leave a faint trace. Enlarged up to 1.6× (1.85× on phones), 1586 px art softens at the end. |
| 4 | `skyline-<kind>-sprawl-<w>` | The valley of lights from the Strip's base; below the desert edge, the desert's own tone | 2.5 (2.9 on phones) | The lights band in the art is thin, so it can't fill the lower frame on phones. |
| 5 | `skyline-<kind>-ground-<w>` | The desert and road from the edge of the lights, gently lifted, with local contrast | 1.25 (1.6 on phones) | **The only change from the approved picture at rest:** the foreground is a little brighter so its scrub, gravel and road read at night. |
| 6 | `skyline-<kind>-sphere-matte.webp` | The Sphere's visible surface: the measured circle, minus the warm buildings in front | — | From a circle fit; production should be painted. |

Stacked unmoved, layers 1–4 reproduce the approved picture above the desert (mean difference 0.02 levels; the only larger differences are around the Luxor beam).

### Production image layers still required

Generate these as **one scene, one camera**: the approved composition, unchanged. Every layer must register pixel-for-pixel with the approved image when stacked (same horizon, same landmark positions and sizes). Easiest route: generate a high-resolution master of the approved image, then separate it into layers with masks and clean-plate painting, rather than prompting each layer independently.

**Shared for every layer**

| Property | Desktop | Mobile |
|---|---|---|
| Canvas | **3200 × 2000** (16:10) | **1290 × 2732** (portrait) |
| Composition | Identical to `vegas-hero-desktop.png`, scaled 2.018× | Identical to `vegas-hero-mobile.png`, scaled 1.497× |
| Sphere centre / diameter | x 62.11%, y 66.53% / 9.55% of width | x 65.30%, y 60.78% / 16.76% of width |
| Format | PNG, sRGB, 16-bit if possible; transparent layers with straight (unpremultiplied) alpha | same |

No text, logos, readable signage, people, CES or CTA marks. Palette and mood as in "Rules for every image" below.

| # | File (in the layer folder) | Content | Transparency | Notes |
|---|---|---|---|---|
| 1 | `<kind>-sky.png` | Sky gradient from near-black violet at the top to the ember horizon glow, faint stars. **No mountains, city, beam or haze shapes.** | Opaque | Extend the glow smoothly below the ridge line to the bottom of the frame (it is uncovered as nearer layers move). |
| 2 | `<kind>-mountains.png` | Both mountain ranges, with the warm rim on the far ridges. | Transparent above the ridgeline; opaque below | Continue the lower slopes down behind the city to about 80% of the height, so no gap opens behind the buildings. |
| 3 | `<kind>-strip.png` | The Strip and every landmark: Luxor pyramid and its beam (full height, to the top of the frame), Eiffel Tower, High Roller, the Sphere (with its photographic LED texture and magenta ribbons, as approved), the Strat, the casino towers. | Transparent around the silhouettes | Clean edges with a 1–2 px antialiased fringe; no sky colour baked into the edges. The beam as soft light on transparency. Its base continues about 4% of the height below the Strip's foot. |
| 4 | `<kind>-sprawl.png` | The valley of city lights between the Strip and the desert, **deeper than the approved art**: let it continue toward the viewer to about 78% of the height (desktop) / 70% (mobile), the lights growing larger and sparser with distance. | Transparent above the band | Its upper edge tucks behind the base of the Strip. This depth is what fills the lower frame on phones late in the arrival. |
| 5 | `<kind>-ground.png` | The desert floor at night: scrub, gravel, low ridges at bottom left, and **the road** (two lanes, faint edge lines, a dashed centre line), along today's path. | Transparent above the desert | Its upper edge tucks behind the lights. Enough texture to read at the approved brightness (today's lift is a stand-in). **No cars or lights:** headlights are animated in code along the road. If the road's path changes, update `road` in `SKYLINE`. |
| 6 | `<kind>-sphere-matte.png` | The Sphere alone, white on black, with the buildings in front of its base cut out (black). | Greyscale, any size | The Sphere's light and the particle origins use it as the Sphere's exact visible surface. |

**How to plug them in:** put the twelve files in one folder and run `python3 tools/vegas_hero_images.py <desktop.png> <mobile.png> --layers <folder>`. It encodes them under today's names and widths, so no code changes. If the mobile layers arrive at 1290 wide, also add 1290 to `SKYLINE.mobile.widths` and set `width`/`height` to the new size (the tool lists the widths it wrote).

## The idea in one line

**A night drive into Las Vegas that ends at sunrise.** The page opens at dusk in the Mojave with the city lit on the horizon, moves through the facade of a tower whose windows turn into an interface, steps into daylight on paper for the people and the work, and closes at dawn with an invitation.

## Rules for every image

- **No text, logos or signage** baked into any image. Type is always live HTML.
- **No CES or CTA marks**, and no casino logos or readable signage. Recognizable Las Vegas landmarks (the Luxor, the Eiffel Tower, the High Roller, the Sphere, the Strat) are approved for the skyline as of V2. The superseded procedural briefs below predate that decision.
- **No people** except Britt's real portrait. No generated likeness of Britt.
- **Palette:** near-black violet sky (`#06060a` → `#150c1a`), ember horizon (`#8a3a3a` → `#f0b783`), warm sodium windows (`#ffd6a0`), occasional cool windows (`#dfe8ff`), and a restrained brand magenta (`#d6004a` / blush `#f6c9cf`) used only as thin accent light, never as a flood.
- **Mood:** quiet, cinematic, premium. Think long-lens film still, not neon-cyberpunk. Low contrast in the shadows, highlights held, gentle film grain.
- **Delivery:** AVIF or WebP (plus a JPEG fallback for the OG image), sRGB. Layered sets use PNG→WebP with alpha.

## Shared camera for the layered hero set (slots 1–4)

All four layers must be rendered from **one camera** so they align when stacked:

| Property | Value |
|---|---|
| Canvas | 2880 × 1800 (16:10), delivered also at 1440 × 900 |
| Lens | ~85mm equivalent, eye height ~1.6 m, level (no tilt) |
| Horizon | **72% of image height** (y ≈ 1296 at 1800 tall) |
| Vanishing point | horizontal centre, x = 50% |
| City | centred, spanning ~30%–72% of width, tallest point no higher than ~38% of height |
| Light | sun ~6° below the horizon behind the city (civil dusk); warm rim on ridge tops, city lights on |
| Negative space | the **upper-left 55% × 50%** stays clean dark sky for the headline |

*(Superseded: the V4 production-layer brief above replaces this section.)* The page anchors each layer bottom-centre (`object-position: 50% 100%`) and crops the sides on narrow screens, so **keep everything important inside the centre 60% of the width.** On a phone (9:19.5) only roughly x = 30%–70% is visible.

Parallax: as the visitor scrolls, layers scale up at different rates around a point at 50% / 72% (a camera push-in). Depth values: sky 0.04, far ridges 0.16, skyline 0.30, foreground 0.85. Each layer needs ~6% bleed beyond the visible frame on every side.

## Priority order

| # | Slot | Why it matters |
|---|---|---|
| 1 | `britt-portrait` (real photo) | The single biggest trust signal on the page. The current photo is a webcam-style crop. |
| 2 | Senior-Living Ministry screens (high-res exports) | Current crops are 194 × 408 and look soft on retina. |
| 3 | 2× skyline exports (3200 × 2000 desktop, 1290 × 2732 mobile) | Sharper hero on large and retina screens. |
| 4 | Independent layers 1–6 (see V3 status) | True separation of mountains, Strip, sprawl and desert. |
| 5 | — | — |
| 6 | BITCO, FitBritt, Artifact Intelligence product screens | Those panels currently show "screens coming soon". |
| 7 | — | The closing band now reuses the skyline with a dawn grade. |
| 8 | `vegas-architecture` | Optional texture behind the Question section. |
| 9 | `og-vegas` | Regenerated from the new hero; replace only if a designed card is wanted. |

---

## 1 · `vegas-hero-sky`

- **File:** `public/images/vegas/vegas-hero-sky.webp` · slot `ASSETS.heroSky`
- **Purpose:** the deepest layer: sky gradient, stars and the horizon glow.
- **Size:** 2880 × 1800 (16:10), plus 1440 × 900. **Opaque.**
- **Crops:** desktop full frame. Mobile shows the centre ~40% of width, so the glow must be centred.
- **Focal point:** the warm horizon glow at x 50%, y 72%.
- **Lighting:** civil dusk. Ember band hugging the horizon, fading through dusty rose into violet, then near-black at the top. Sparse, fine stars only in the top 55%.
- **Negative space:** the whole upper half stays calm for the headline. No clouds crossing the upper-left.
- **Parallax:** depth 0.04 (almost fixed).
- **Prompt:**
  > Cinematic wide photograph of a clear desert sky at civil dusk, camera level at eye height, horizon line at 72% of frame height. A narrow ember-orange band of light hugs the horizon, rising into dusty rose, then deep violet, then near-black at the top of frame. Sparse, fine, realistic stars in the upper half only. No land, no buildings, no clouds, no moon, no text. Subtle film grain, 85mm lens, high dynamic range with held highlights, colour palette #06060a, #150c1a, #3a1626, #8a3a3a, #f0b783. 16:10.

## 2 · `vegas-hero-mountains`

- **File:** `vegas-hero-mountains.webp` · slot `ASSETS.heroMountains`
- **Purpose:** far desert ranges silhouetted against the glow.
- **Size:** 2880 × 1800, **transparent above the ridgeline.**
- **Composition:** two broad massifs, higher at ~15% and ~85% of width, low and soft in the centre so the city sits in a saddle. Ridge tops between 58% and 66% of height, all meeting the horizon at 72%.
- **Lighting:** backlit, a faint warm rim on the crests, bodies in deep plum (`#2a1a2b` → `#140d17`) with atmospheric haze.
- **Parallax:** depth 0.16.
- **Prompt:**
  > Silhouette of distant Mojave desert mountain ranges at dusk, backlit, isolated on a transparent background. Two broad massifs rising at the far left and far right, a low soft saddle in the centre. A faint warm rim light on the ridge crests, bodies in deep plum with soft atmospheric haze, no detail in the shadows. Level camera, horizon at 72% of frame height, 85mm. No buildings, no roads, no text. 16:10, PNG with alpha.

## 3 · `vegas-hero-skyline`

- **File:** `vegas-hero-skyline.webp` · slot `ASSETS.heroSkyline`
- **Purpose:** the city on the horizon, the hero's focal point.
- **Size:** 2880 × 1800, **transparent everywhere except the city.**
- **Composition:** a dense, generic cluster of high-rises centred at x 50%, spanning ~30%–72% of width, base sitting exactly on the 72% horizon line. The tallest tower is at ~52% of width and reaches no higher than 38% of height. One slim observation-style mast to the left of the core (generic, not the Strat). Lower buildings taper to the edges.
- **Lighting:** night. Irregular warm windows (about 60% warm sodium, 30% dark, 10% cool white). Some towers mostly dark. One or two thin vertical magenta accent lines on facades. Red aviation beacons on the tallest roofs. A soft glow halo just above the cluster.
- **Must avoid:** any recognizable Las Vegas property (Sphere, Stratosphere, Luxor, Bellagio, Wynn curves, Eiffel or New York replicas). Avoid signage and brand colours.
- **Parallax:** depth 0.30.
- **Prompt:**
  > A dense generic city skyline at night seen from far out in the desert, isolated on a transparent background, base sitting on a level horizon at 72% of frame height, centred, spanning the middle 40% of the frame. Modern glass high-rises of varied heights, the tallest just right of centre, a slim observation mast to the left. Irregular warm sodium-lit windows, many dark floors, a few cool white windows, thin vertical magenta accent light lines on two facades, small red aviation beacons. Soft light halo above the cluster. Long-lens compression, 85mm, cinematic, film grain. No signage, no text, no recognizable landmarks, no casinos, no pyramid, no sphere. 16:10, PNG with alpha.

## 4 · `vegas-hero-foreground`

- **File:** `vegas-hero-foreground.webp` · slot `ASSETS.heroForeground`
- **Purpose:** near ridges, desert floor and the road leading the eye to the city. Replaces both the procedural near ridges and the floor.
- **Size:** 2880 × 1800, **transparent above the near ridgeline.**
- **Composition:** a straight two-lane desert highway from bottom centre to the vanishing point at x 50%, y 72%, with a faint dashed centre line. Dark desert floor with only a hint of creosote texture (no distinct blobs). Low dark foothills enter from the far left and far right edges, rising to ~68% of height, leaving the centre open.
- **Lighting:** almost black floor (`#0d0a0e` → `#050406`), a faint warm sheen on the road surface from the city glow.
- **Parallax:** depth 0.85, the fastest layer.
- **Prompt:**
  > Foreground of a desert at night, isolated on a transparent background above the hills. A straight two-lane highway runs from the bottom centre of the frame to a vanishing point at the centre of a level horizon at 72% of frame height, faint dashed centre line, a soft warm sheen on the asphalt from a distant city glow. Very dark desert floor with subtle sparse scrub texture. Low dark foothills enter from the far left and far right edges only. No cars, no signs, no people, no text. 85mm, cinematic, film grain. 16:10, PNG with alpha.

## 5 · `vegas-hero-atmosphere` (optional)

- **File:** `vegas-hero-atmosphere.webp` (not yet wired; would replace the CSS `.v-haze` layer)
- **Purpose:** a thin band of warm haze at the horizon for depth.
- **Size:** 2880 × 1800, transparent, **low opacity** (it would be composited with `mix-blend-mode: screen`).
- **Prompt:**
  > A thin horizontal band of soft warm atmospheric haze and dust lit from behind, centred on a horizon line at 72% of frame height, fading fully transparent above and below. Isolated on black for screen blending. No objects, no text. 16:10.

## 6 · `vegas-architecture`

- **File:** `vegas-architecture.webp` · slot `ASSETS.architecture`
- **Purpose:** optional texture behind "What happens after the technology is invented?", shown at 18% opacity under the particles. (As of V3 the procedural window grid is gone; the particles carry the section.)
- **Size:** 2400 × 2400 (1:1), opaque.
- **Composition:** looking up at a glass-and-steel high-rise facade at night, strong one-point perspective, a regular grid of windows with some lit warm. Subject weighted to the **right half**; the left half can fall to black.
- **Prompt:**
  > Looking up at a modern high-rise glass facade at night, strong upward one-point perspective, a precise grid of window mullions, scattered warm-lit windows, most dark, deep blue-black glass reflecting a faint ember sky. Subject weighted to the right half of the frame, the left half falls off to black. Minimalist, architectural, cinematic, no people, no signage, no text. Square.

## 7 · `vegas-night` (reserve)

- **File:** `vegas-night.webp` (not wired; reserve for social posts or a future section)
- **Size:** 2400 × 1350 (16:9).
- **Prompt:**
  > Aerial dusk view of a generic desert city grid at blue hour, streets glowing warm, the desert dark around it, mountains on the horizon. No landmarks, no signage, no text. Cinematic, film grain. 16:9.

## 8 · `vegas-sunrise`

> **Superseded in V5** by the sunrise layer set in `VEGAS_STORYBOARD.md` (08): the same six layers as the arrival, at first light, so the closing returns to the exact opening composition.

- **File:** `vegas-sunrise.webp` · slot `ASSETS.sunrise`
- **Purpose:** the sky behind the invitation ("Let's build something together."). Uses the same camera as slots 1–4, so the procedural city and ridges still align.
- **Size:** 2880 × 1800, opaque.
- **Lighting:** first light. A pale gold core at the horizon behind the city, warming to peach and rose, the upper sky still deep violet with the last few stars.
- **Negative space:** the left 55% of the frame carries the headline and the form sits on the right, so keep the sun at centre and the upper corners calm.
- **Prompt:**
  > The same level desert view as a dusk sky, now at first light before sunrise: a pale gold glow centred on a horizon line at 72% of frame height, warming to peach and rose, the upper sky still deep violet with a few fading stars. No sun disc visible, no clouds, no land, no text. 85mm, cinematic, film grain. 16:10.

## 9 · `britt-portrait` (photograph, not generated)

- **File:** `public/images/vegas/britt-portrait.webp` (+ `britt-portrait-640w.webp`) · slot `ASSETS.brittPortrait`
- **Never generated.** A real photo of Britt only.
- **Size:** at least 1600 × 2000 (4:5), opaque.
- **Composition:** chest-up, eyes on the upper third line, slight three-quarter turn, looking at camera. Background neutral and warm (paper, plaster, soft daylight interior) to sit on the page's `#f4f1ec` paper. Leave ~10% margin on all sides: the frame opens from a 12% / 10% inset clip as it scrolls in.
- **Light:** soft window light from camera left, gentle fill, no hard flash.
- **Wardrobe:** whatever Britt will wear at CES, so people recognize Britt in person.
- **Alt text:** update `alt` in `src/data/vegas.ts` to describe the new photo.

## 10 · Product screens

Real exports only. No generated UI. Device mockups are drawn in CSS, so supply **just the screen**, no device frame.

| Project | Device | Screen size to export | Notes |
|---|---|---|---|
| Senior-Living Ministry | phone | 1170 × 2532 (or 390 × 844 @3x) | Replace the five 194 × 408 crops: Bible, Listen, Study, Discover, Profile. The client stays anonymous until they approve being named. |
| BITCO | tablet | 2048 × 1536 (landscape) | Approved public-facing assets only: the iPad giveaway experience, lead capture, website. No attendee data or admin screens with real records. |
| FitBritt | phone | 1170 × 2532 | 3–5 screens: home, a workout, progress. |
| Artifact Intelligence | browser | 2880 × 1800 | Concept dashboard. No customer data or admin screens. |
| DropQ | phone | already set | Storefront and order screens are in place; the admin screen was deliberately left out. |

Add them to the project's `screens` array in `src/data/vegas.ts`: `{ src, label, alt, width, height }`. Delete `pendingNote` once there are screens.

## 11 · `og-vegas`

- **File:** `public/images/vegas/og-vegas.jpg` · slot `ASSETS.ogImage`
- **Size:** 1200 × 630, JPEG, under 300 KB.
- **Current:** a placeholder screenshot of the hero, headline included. The headline is acceptable here because link previews don't render live text.
- **Final:** the layered hero composed at 1200 × 630 with the city right of centre and the headline set in Space Grotesk at left. Keep all type inside the centre 1080 × 560 (some platforms crop).

---

## How to replace an image

1. Export the image at the size above and drop it in `public/images/vegas/`.
2. Open `src/data/vegas.ts`, find the slot in `ASSETS`, and set `src` (and `width` / `height` if they differ). Example:
   ```ts
   architecture: { src: '/images/vegas/vegas-architecture.webp', width: 2400, height: 2400, alt: '' },
   ```
3. Slots left as `null` keep their placeholder. The hero and closing skyline are not `ASSETS` slots: replace them with `tools/vegas_hero_images.py` and the `SKYLINE` values (see V3 status above).
4. Run `npm run build` and check `/vegas` at 390 px and 1440 px wide.

Decorative layers keep `alt: ''`. Only the portrait and product screens need descriptive alt text.
