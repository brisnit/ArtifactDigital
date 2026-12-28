# /vegas — Art Direction and Image Requirements

The CES 2027 page (`/vegas`) ships with procedural, code-drawn art for every scene, so it works today with no generated imagery. Each slot below can be replaced with a generated or photographed image without touching layout code. See "How to replace an image" at the end.

## V2 status: approved skyline art (December 2026)

The hero and the closing band now use the approved Las Vegas skyline art (one landscape image, one portrait image). The procedural hero layers and the sunrise slot (sections 1–5 and 8 below) are superseded and kept only as reference.

| Item | Source | In use |
|---|---|---|
| Desktop skyline | `vegas-hero-desktop.png`, 1586 × 992 | Landscape screens. Exported to AVIF and WebP at 800, 1200 and 1586 wide. |
| Mobile skyline | `vegas-hero-mobile.png`, 862 × 1825 | Portrait screens (phones and portrait tablets). AVIF and WebP at 430, 640 and 862 wide. |

Re-export with `python3 tools/vegas_hero_images.py <desktop.png> <mobile.png>`. Focal points (the Sphere, the seams, the Luxor beam) are set in `SKYLINE` in `src/data/vegas.ts`. If new art moves any landmark, update those numbers.

**How depth works today.** The page stacks the same picture in three masked bands, which move at different rates as you scroll:
- sky, top to about 46%
- city, from the ridge line down, plus a thin vertical strip that keeps the Luxor beam in one piece
- desert floor, below the city lights

The bands only translate and scale uniformly, so buildings never distort. The seams fall in smooth sky and dark desert, where an offset of a few pixels can't be seen. This gives convincing depth for small movements. It can't give true separation, because the mountains move with the buildings.

### Assets for true independent parallax

Render every layer from the same camera and composition as the approved art, at the sizes below, and keep the horizon and landmark positions identical.

| # | Layer | Content | Transparency |
|---|---|---|---|
| 1 | Sky plate | Sky gradient and stars only. No mountains, city or Luxor beam. | Opaque |
| 2 | Mountains | The far ranges and the warm glow on their ridges | Transparent above the ridge |
| 3 | Skyline | The Strip and its landmarks, including the Luxor beam | Transparent outside the buildings |
| 4 | City sprawl | The low carpet of lights between the Strip and the desert | Transparent elsewhere |
| 5 | Foreground | Dark desert floor, the road and the near ridge at bottom left | Transparent above the ridge |
| 6 | Sphere matte | A white-on-black mask of the Sphere alone, so the glow can follow its exact shape | Greyscale |
| 7 | Sphere loop (optional) | 4–6 second seamless loop of the Sphere's surface, MP4/WebM, under 1.5 MB | Video |

Sizes: **desktop 3200 × 2000** (also covers retina and 4K) and **mobile 1290 × 2732**. The current desktop art is 1586 px wide and looks slightly soft on large or high-density screens, so a 2× export is worth having even if the layers aren't produced.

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

The page anchors each layer bottom-centre (`object-position: 50% 100%`) and crops the sides on narrow screens, so **keep everything important inside the centre 60% of the width.** On a phone (9:19.5) only roughly x = 30%–70% is visible.

Parallax: as the visitor scrolls, layers scale up at different rates around a point at 50% / 72% (a camera push-in). Depth values: sky 0.04, far ridges 0.16, skyline 0.30, foreground 0.85. Each layer needs ~6% bleed beyond the visible frame on every side.

## Priority order

| # | Slot | Why it matters |
|---|---|---|
| 1 | `britt-portrait` (real photo) | The single biggest trust signal on the page. The current photo is a webcam-style crop. |
| 2 | Senior-Living Ministry screens (high-res exports) | Current crops are 194 × 408 and look soft on retina. |
| 3 | 2× skyline exports (3200 × 2000 desktop, 1290 × 2732 mobile) | Sharper hero on large and retina screens. |
| 4 | Parallax layers 1–6 (see V2 status) | True independent depth. |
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
- **Purpose:** texture behind "What happens after the technology is invented?". It sits under the procedural window grid that turns into an interface, at 15–50% opacity, and is covered on the left by a dark gradient.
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
3. Slots left as `null` keep their placeholder. The hero and closing skyline are not `ASSETS` slots: replace them with `tools/vegas_hero_images.py` and the `SKYLINE` values (see V2 status above).
4. Run `npm run build` and check `/vegas` at 390 px and 1440 px wide.

Decorative layers keep `alt: ''`. Only the portrait and product screens need descriptive alt text.
