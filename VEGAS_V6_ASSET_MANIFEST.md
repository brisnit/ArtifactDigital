# /vegas V6 · Production asset manifest

Every production image the page is ready for: where it goes, what size it must be, what it must look like, and how it moves. The page already works without any of them, using temporary treatments derived from the approved art. Each one below **replaces a temporary treatment with no layout change and no code change**.

## How assets get onto the page

1. Put the source file, with its exact filename, in its numbered folder under `~/Desktop/VEGAS-PRODUCTION-ASSETS/`. Each folder has a README listing its files.
2. `python3 tools/vegas_import_assets.py --check` validates size, aspect ratio (±0.5%) and transparency, and lists anything missing.
3. `python3 tools/vegas_import_assets.py` writes responsive AVIF and WebP into `public/images/vegas/` and records the import in `src/data/vegas-assets.json`.
4. Run `npm run build` and review the page. The photograph replaces its temporary treatment.

The tool only reads source files. It never writes into `public/images/vegas/hero/`, so the approved night composites are safe. It never replaces an earlier output unless you pass `--force`. Use `--only <key>` (for example `--only penthouse,sunrise`) to import a subset.

## Rules for every image

- **No text, numbers, logos, signage, watermarks or UI baked into the image.** All copy on the page is live HTML.
- **No CES or CTA marks, and no booth branding that implies exhibiting.** The landmark skyline is approved: the Luxor, Eiffel Tower, High Roller, Sphere and Strat.
- **No people's faces** except Britt's own photographs. Never generate or alter a portrait of Britt; the page uses the approved founder headshot Britt supplied, exactly as supplied (web copies in `public/images/vegas/britt/`). Figures in environments should be distant, turned away or out of focus.
- sRGB PNG, 8-bit. Opaque unless the entry says "transparent".
- Leave the typography safe areas quiet: low detail and low contrast, so live text stays readable at AA contrast.
- Portfolio screens are **real product screens only**, exported from the running product. Never mock up or generate them. Use no real customer data: use demo accounts.

## Priority

| Priority | Asset | Why |
|---|---|---|
| **P1** | 08 Sunrise skyline (10 layers) | The finale. The CSS grade is the most visible stand-in on the page. |
| **P1** | 05 High-res screens: Senior-Living Ministry (5) and DropQ (2) | Today's files are 194 and 313 px wide and look soft in the larger V6 devices. |
| **P1** | 02 Penthouse | The first environment after the arrival; it frames Britt. |
| P2 | 04 DropQ restaurant and Senior-Living Ministry environments | The two visible showcases. |
| P2 | 06 Pre-dawn desert | The turn of the night. |
| P2 | 07 Golden morning | The engagements section. |
| P2 | 05 BITCO, FitBritt and Artifact Intelligence screens | Required before their showcases can be switched on (`showcase.visible`). |
| P3 | 04 BITCO, FitBritt and Artifact Intelligence environments | Only needed when those showcases are visible. |
| P3 | 03 Glass | Shown at 20% opacity; the temporary plate is close. |

## Sizes at a glance

| Kind | Desktop source | Mobile source | Encoded widths (desktop / mobile) |
|---|---|---|---|
| Full-width section environments (penthouse, predawn, morning) | 2560 × 1600 (16:10) | 1290 × 2796 (9:19.5) | 1280, 1920, 2560 / 640, 960, 1290 |
| Capabilities glass | 2048 × 2560 (4:5) | 1290 × 2796 | 1024, 1536, 2048 / 640, 960, 1290 |
| Portfolio stage environments | 1920 × 1920 (1:1) | 1290 × 1935 (2:3) | 960, 1440, 1920 / 640, 960, 1290 |
| Sunrise skyline layers | 3200 × 2002 (= hero 1586 × 992 × 2.018) | 1290 × 2731 (= hero 862 × 1825 × 1.497) | 800–3200 / 430–1290 |
| Phone screens | 1179 × 2556 (iPhone @3x) | — | 420 (1x), 840 (2x) |

Every environment's layer is wider or narrower than its image on some screens. The image is cropped with `object-fit: cover` around its `position` (in `ENVIRONMENTS`, `src/data/vegas.ts`). **Keep the subject inside the central 60% of the width on mobile and the central 80% on desktop.** Measured layer sizes: penthouse 1440 × 1206 at desktop and 390 × 1458 on phones; glass 1440 × 1971; portfolio stages 780 × 756 (and 817 × 860 at 1920); predawn 1440 × 945 (and 1920 × 951); morning 1440 × 1215 (and 390 × 1874).

Mobile files are optional for environments. Without one, phones crop the desktop image. A mobile file is strongly recommended for penthouse, predawn and morning, whose phone layers are very tall.

---

## 01 · Hero and Sphere: no new artwork

**Folder:** `01-hero-sphere/`. Reference only; nothing here is imported.

The approved six-layer night skyline, the Sphere animation and the particles stay exactly as approved. Production layers for the hero are specified in `VEGAS_ART_DIRECTION.md` (section "Production layers") and imported with `tools/vegas_hero_images.py`, not with this tool.

**Source art reference:** `vegas-hero-desktop.png` (1586 × 992) and `vegas-hero-mobile.png` (862 × 1825). Their web exports are `public/images/vegas/hero/skyline-*`.

---

## 02 · Meet Britt: nighttime penthouse

**Key:** `penthouse` · **Priority:** P1

| | |
|---|---|
| Files | `02-penthouse-britt/penthouse-desktop.png` (2560 × 1600), `penthouse-mobile.png` (1290 × 2796) |
| Destination | `public/images/vegas/env/penthouse-{desktop,mobile}-<w>.{avif,webp}` |
| Transparency | None |
| Placement | Anchored to the top of the section, covering 86% of its height and feathered at the bottom (28%). Position 50% 58% (mobile 50% 60%), scale 1.14, opacity 0.42 (mobile 0.40), with a warm overlay at the left. |
| Parallax | 0.08 × viewport height across the section, moving against the scroll |
| Replaces | The city-bokeh plate cut from the approved skyline |

**Composition.** You look out of a high-floor suite window at night. The Strip sits far below and out of focus, as large soft bokeh. The interior shows only as the faintest reflections in the glass: a lamp's warm glow on the left and the edge of a window frame. No furniture in focus and no people.

**Safe areas.**
- Desktop: the portrait occupies the left 5/12 of the width and the copy the right 7/12, from 15% to 75% of the height. Keep the right 60% dark and low in detail: distant bokeh only.
- Desktop: the bottom 30% sits behind the quotation (large text). Keep it the darkest part of the image.
- Mobile: the whole width carries text below the top 40%. Keep everything below 35% of the height dark and soft.

**Light and palette.** Night, with a warm interior key from the left (amber `#f2b27a` at low intensity). The bokeh is mixed: warm sodium, a few magenta `#ff2d72` and cool white points. Blacks are deep violet-black `#0b0910`, never neutral grey.

**Prompt.** "Cinematic interior night photograph from a high-floor luxury hotel suite overlooking the Las Vegas Strip, the city far below rendered as large, soft, out-of-focus bokeh in warm amber, sodium orange, a few magenta and cool white points, faint reflections of a warm table lamp and a slim window mullion on the glass at the left, deep violet-black shadows, no people, no furniture in focus, no text, no signage, no logos, shallow depth of field, 35mm, quiet, premium, editorial, large calm dark areas on the right half for typography, 16:10."

**Mobile prompt addition.** "Vertical 9:19.5 composition, bokeh concentrated in the upper third, lower two-thirds dark and soft."

**Source art reference:** `public/images/vegas/env/city-bokeh-1600.webp` (the current stand-in) and the approved skyline's light palette.

---

## 03 · Capabilities: architectural glass and reflections

**Key:** `glass` · **Priority:** P3

| | |
|---|---|
| Files | `03-glass-capabilities/glass-desktop.png` (2048 × 2560), `glass-mobile.png` (1290 × 2796) |
| Destination | `public/images/vegas/env/glass-{desktop,mobile}-<w>.{avif,webp}` |
| Transparency | None |
| Placement | Fills the section at opacity 0.20 (mobile 0.16), scale 1.2, position 50% 62%, with a cool diagonal sheen overlay. The demonstration glass panel has its own city plate. |
| Parallax | 0.12 × viewport height |
| Replaces | The bokeh plate with a cool filter |

**Composition.** Abstract architecture: a curtain wall of dark glass panels seen at a steep angle, with the city's lights reflected and refracted across them. Vertical mullions only. **No horizontal grid**, so it never reads as a pattern.

**Safe areas.** At 20% opacity the whole frame sits under text. Keep contrast low everywhere and avoid bright points in the left 50% on desktop.

**Light and palette.** After midnight. Cool blue-violet `#0a0b12` → `#070a14`, with reflected points of warm amber and a little magenta.

**Prompt.** "Abstract architectural night photograph of a dark glass curtain wall seen at a steep upward angle, slim vertical mullions, the lights of Las Vegas reflected and softly refracted across the panels, deep blue-violet blacks, a few warm amber and magenta reflections, long soft diagonal sheen, no horizontal grid lines, no text, no logos, minimal, premium, low contrast, 4:5."

**Source art reference:** none beyond the approved skyline's palette.

---

## 04 · Portfolio environments

Each showcase stage is about square on desktop (780 × 756 at 1440 wide) and 2:3 on phones. The devices sit in the centre, from about 15% to 85% of the height. **Keep the centre 50% of the width calm and darker**: the devices and the accent beam stand there. Put detail at the edges and in the floor. The page adds its own top beam of accent light and a floor glow in the project's colour.

### 04a · Senior-Living Ministry: warm and human

**Key:** `work-ministry` · **Priority:** P2 · **Files:** `04-portfolio-environments/work-ministry-desktop.png` (1920 × 1920), `work-ministry-mobile.png` (1290 × 1935)

| | |
|---|---|
| Destination | `public/images/vegas/env/work-ministry-{desktop,mobile}-<w>.{avif,webp}` |
| Placement | Covers the stage; warm overlay; parallax 0.06 |
| Replaces | The project's accent light alone |

**Composition.** A warm community room in a senior-living residence in late evening, out of focus: soft lamplight, a wooden table edge in the foreground, a bookshelf, a window with dusk outside. No identifiable people and no faces; at most a distant, blurred figure. **No church names, signs, crosses or logos.** Keep the client anonymous.

**Light and palette.** Tungsten warmth `#f2b27a` and `#d99a6c`, soft cream highlights, deep warm-brown shadows `#1a1410`.

**Prompt.** "Warm, out-of-focus interior photograph of a cozy community lounge in a senior-living residence at dusk, soft table lamps, wooden table edge in the foreground, bookshelves, window with deep blue dusk outside, gentle tungsten light, deep warm brown shadows, calm dark centre for product placement, no people's faces, no signage, no religious symbols, no text, no logos, shallow depth of field, editorial, square 1:1."

**Source art reference:** the project's accent `tone` in `PROJECTS` (`src/data/vegas.ts`).

### 04b · DropQ: the restaurant counter

**Key:** `work-dropq` · **Priority:** P2 · **Files:** `work-dropq-desktop.png` (1920 × 1920), `work-dropq-mobile.png` (1290 × 1935)

| | |
|---|---|
| Destination | `public/images/vegas/env/work-dropq-{desktop,mobile}-<w>.{avif,webp}` |
| Placement | Covers the stage; overlays; parallax 0.06 |
| Replaces | A darkened crop of the published DropQ case photograph (a line waiting for a drop) |

**Composition.** An independent food counter or pop-up at golden hour, out of focus: a pickup shelf with paper bags, a small chalkboard with no readable words, warm pendant lights, a hint of a queue far in the background (backs only). No brand names and no readable menu.

**Light and palette.** Warm late-afternoon light, coral and salmon accents (DropQ's tone), charcoal shadows.

**Prompt.** "Out-of-focus photograph of an independent food pop-up counter at golden hour, pickup shelf with paper bags, warm pendant lights, a blank chalkboard, a few customers far in the background seen from behind and blurred, coral and warm amber tones, charcoal shadows, calm darker centre for product placement, no readable text, no logos, no faces, shallow depth of field, editorial, 1:1."

**Source art reference:** `public/images/vegas/env/dropq-line-1200.webp` (from the published case study).

### 04c · BITCO: industrial trade-show environment

**Key:** `work-bitco` · **Priority:** P3 (showcase hidden until screens exist) · **Files:** `work-bitco-desktop.png` (1920 × 1920), `work-bitco-mobile.png` (1290 × 1935)

**Composition.** An industrial trade-show hall, out of focus: steel truss, exposed ceiling and booth lighting rigs; an iPad kiosk stand silhouette may sit at one edge. **No booth graphics, company names, show names or badges**, and nothing that suggests CES.

**Light and palette.** Cool industrial white and steel blue, with the project accent as rim light.

**Prompt.** "Out-of-focus photograph of a large industrial trade-show hall, steel trusses, exposed ceiling, booth lighting rigs, polished concrete floor with reflections, a slim tablet kiosk stand silhouette at the far left, cool steel-blue light with a warm rim light, calm darker centre, no signage, no logos, no text, no people's faces, editorial, 1:1."

### 04d · FitBritt: athletic environment

**Key:** `work-fitbritt` · **Priority:** P3 · **Files:** `work-fitbritt-desktop.png` (1920 × 1920), `work-fitbritt-mobile.png` (1290 × 1935)

**Composition.** A premium training space at early morning, out of focus: a rubber floor, a rack of dumbbells, a kettlebell in the foreground and a window with morning light. No people, or one distant figure from behind.

**Light and palette.** Low-angle morning light, energetic but restrained, in the project accent.

**Prompt.** "Out-of-focus photograph of a premium boutique training studio at early morning, rubber floor, a rack of dumbbells, a kettlebell in the foreground, large window with low warm sunlight, deep shadows, calm darker centre for product placement, no people, no text, no logos, no brand marks, editorial, 1:1."

### 04e · Artifact Intelligence: predictive learning

**Key:** `work-intelligence` · **Priority:** P3 · **Files:** `work-intelligence-desktop.png` (1920 × 1920), `work-intelligence-mobile.png` (1290 × 1935)

**Composition.** A calm study space at night: a desk edge, a notebook and a soft monitor glow off-frame, with out-of-focus city lights through a window. Abstract, warm, focused. **No on-screen data and no charts**: data visualisation is live on the page.

**Prompt.** "Out-of-focus photograph of a calm modern study space at night, desk edge and notebook in the foreground, soft cool monitor glow from off-frame, warm desk lamp, city bokeh through a window, deep blue-violet shadows, calm darker centre, no screens visible, no text, no logos, no people, editorial, 1:1."

---

## 05 · Portfolio screens

**Folder:** `05-portfolio-screens/<project>/`. Export them from the real product on a demo account. **Do not generate, mock up or retouch content.**

| | |
|---|---|
| Size | 1179 × 2556 px (iPhone 15/16 Pro @3x), PNG, opaque, no device frame, no status-bar notch cut-out |
| Destination | `public/images/vegas/screens/<name>-{420,840}.{avif,webp}`, used as 1x/2x |
| How they replace today's | By filename: `ministry-bible.png` replaces `/images/vegas/ministry-bible.webp` |

**Senior-Living Ministry** (P1): `senior-living/ministry-bible.png`, `ministry-listen.png`, `ministry-study.png`, `ministry-discover.png`, `ministry-profile.png`. Use the same five screens as today. Every resident name and photo shown must come from a demo account; confirm this before export.

**DropQ** (P1): `dropq/dropq-store.png` (browse the drop) and `dropq-order.png` (pickup confirmed). Optionally add a menu/item screen and a checkout screen for a longer ordering journey; those need new entries in `PROJECTS` (a label and alt text for each).

**Still to capture before these showcases can be switched on** (P2). Each needs new `screens` entries in `PROJECTS` with labels and alt text, then `showcase.visible: true`:

| Project | Screens needed | Device |
|---|---|---|
| BITCO | iPad kiosk (attract / giveaway entry), badge scanning, lead capture form, admin dashboard | iPad 2048 × 1536 landscape, plus a browser dashboard at 2880 × 1800. Use approved public-facing screens only; no real attendee data. |
| FitBritt | Today's workout, an exercise demonstration, progress | Phone, 1179 × 2556 |
| Artifact Intelligence | Next step (recommendation), signals overview (data visualisation), recommendation detail | Browser 2880 × 1800 and/or phone |

---

## 06 · What are you building?: pre-dawn desert and mountains

**Key:** `predawn` · **Priority:** P2

| | |
|---|---|
| Files | `06-predawn-desert/predawn-desktop.png` (2560 × 1600), `predawn-mobile.png` (1290 × 2796) |
| Destination | `public/images/vegas/env/predawn-{desktop,mobile}-<w>.{avif,webp}` |
| Placement | Anchored to the bottom of the section, covering 78%. Feathered top 46% and bottom 22%, so it rises out of the night and hands over to the morning. An indigo overlay sits at the top. |
| Parallax | 0.10 × viewport height |
| Replaces | The section's CSS gradient alone (midnight blue → indigo → lavender) |

**Composition.** The same desert valley as the hero, about an hour before sunrise. The mountain ranges are a dark silhouette across the lower third, with the first band of light along the ridgeline. The city is far away and faint, just a few remaining lights at the base of the ranges. A wide, calm sky.

**Safe areas.**
- Desktop: the options (left) and the consultation panel (right) sit over the upper 60%. Keep the sky smooth there.
- Mobile: text covers the whole width down to about 85% of the height. Keep the ranges in the bottom 20%.

**Light and palette.** Midnight blue `#0d1634` → indigo `#1e1a4a` → lavender `#8a7cb8` → a thin warm line at the horizon. No visible sun.

**Prompt.** "Wide landscape photograph of the Mojave desert outside Las Vegas an hour before sunrise, layered mountain ranges as dark silhouettes in the lower third, a thin band of first light along the ridgeline, the distant city reduced to a few faint lights at the base of the mountains, smooth gradient sky from midnight blue through indigo to soft lavender, no sun visible, calm, vast, premium, no text, no logos, 16:10."

**Source art reference:** the approved skyline's mountain ranges (`vegas-hero-desktop.png`). Match the ridgeline so the morning reads as the same place.

---

## 07 · Engagements: golden morning

**Key:** `morning` · **Priority:** P2

| | |
|---|---|
| Files | `07-golden-morning/morning-desktop.png` (2560 × 1600), `morning-mobile.png` (1290 × 2796) |
| Destination | `public/images/vegas/env/morning-{desktop,mobile}-<w>.{avif,webp}` |
| Placement | Fills the section, feathered at the top (14%), position 70% 30%, scale 1.08, with soft sun-glow overlays at the upper right |
| Parallax | 0.06 × viewport height |
| Replaces | CSS light only (cream to peach gradient) |

**Composition.** Soft early-morning light through sheer curtains or across a pale stone wall: abstract, bright and airy. The section is light with dark text, so the image must stay **very light and low in contrast** (luminance above 85%).

**Light and palette.** Cream `#f9e9d8`, peach `#f6e5d6`, blush lavender `#c2b0d0`, and golden sun at the upper right.

**Prompt.** "Abstract photograph of soft golden early-morning sunlight falling across a pale plaster wall through sheer linen curtains, gentle diagonal light shafts from the upper right, cream, peach and faint lavender tones, very light and low contrast, airy, premium, minimal, no objects, no text, no logos, 16:10."

---

## 08 · Invitation: the opening skyline at sunrise

**Key:** `sunrise` · **Priority:** P1 · **All ten files are required together** (the importer imports none until every layer is present, so layers can never be mixed)

| | |
|---|---|
| Files | `08-sunrise-skyline/sunrise-desktop-{sky,mountains,strip,sprawl,ground}.png` (3200 × 2002) and `sunrise-mobile-{sky,mountains,strip,sprawl,ground}.png` (1290 × 2731) |
| Destination | `public/images/vegas/sunrise/skyline-{desktop,mobile}-<layer>-<w>.{avif,webp}` |
| Transparency | `sky` opaque. `mountains`, `strip`, `sprawl` and `ground` transparent, as for the hero layers. |
| Placement | The same layer stack as the hero, registered pixel-for-pixel with `vegas-hero-desktop.png` / `vegas-hero-mobile.png` (same horizon, landmark positions and sizes). Once imported, the CSS dawn grade switches off; the soft sun glow (`SUNRISE.sunGlow`) still rises behind the ranges. |
| Motion | As the closing scene arrives, the nearer layers settle upward by 1.5% (mountains), 2.5% (Strip), 4% (sprawl) and 6% (ground). Then the scene darkens slightly behind the form. |
| Replaces | The night layers under a CSS sunrise grade |

**Composition.** Exactly the approved arrival composition, the morning after.
- A clear morning sky with golden light at the horizon. The sun is just clearing the ranges at about 30% from the left (28% on mobile), where the CSS glow rises.
- Warm light raking across the desert texture, with long shadows on the scrub. The road matches the hero.
- Mountain depth: haze between the ranges, and the far ranges lighter.
- The city's lights are mostly off. The towers catch the sun, with warm reflections on the glass.
- **The Luxor beam is off.**
- **The Sphere in its morning state:** low brightness, a soft pastel or neutral surface, with no magenta night show.

**Safe areas.**
- Desktop: the headline sits over the top-left 55% from 8% to 40% of the height. Keep that sky smooth.
- Desktop: the body copy and button sit across the bottom 25% over a dark gradient, so the ground can carry detail.
- Mobile: the headline covers the top 40%, and the body and button the bottom 30%.

**Light and palette.** Morning pink-cream sky `#eadfdc` → `#f1d9cd` → peach `#f8cba9` → gold `#ffc68c` at the horizon. Warm terracotta desert, and blue-grey shadows in the ranges.

**Prompt (master, before separating into layers).** "The exact same wide view of the Las Vegas valley as the reference image, same camera, same horizon, same landmark positions and sizes, now at sunrise: clear pink-cream morning sky warming to gold at the horizon, the sun just clearing the mountain ridge left of centre, golden light raking across the desert floor and scrub with long shadows, haze between the mountain ranges, city lights mostly off, casino towers catching warm sunlight with reflections on their glass, the Luxor pyramid's beam switched off, the Sphere dimmed to a soft neutral morning surface with no show, the same road through the desert, no text, no signage, no logos, photographic, premium, calm."

**How to make the layers.** Generate one high-resolution master registered to the approved image, then separate it into the five layers with masks and clean-plate painting, as the hero layers are specified in `VEGAS_ART_DIRECTION.md` (section "Production layers"). The sphere matte is not needed for the sunrise.

**Source art reference:** `vegas-hero-desktop.png` (1586 × 992, scale 2.018×) and `vegas-hero-mobile.png` (862 × 1825, scale 1.497×). Web exports: `public/images/vegas/hero/skyline-{desktop,mobile}-<layer>-<w>.webp`.

---

## After importing

- Review every changed section at 390, 768, 1440 and 1920 px, in normal and reduced motion.
- Check text contrast over the new image. If a section needs it, adjust that environment's `opacity`, `position` or `overlay` in `ENVIRONMENTS`; leave the image itself unchanged.
- Commit the outputs in `public/images/vegas/` and `src/data/vegas-assets.json`. Keep the source PNGs in `VEGAS-PRODUCTION-ASSETS`, not the repository, which is public.
