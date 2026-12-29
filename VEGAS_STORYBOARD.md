# /vegas V5 storyboard: One night in Las Vegas

**From invention to possibility.** The page runs as one continuous night, from the
arrival in deep night to a sunrise over the same skyline. Time passes only through
light, colour temperature, atmosphere and environment. There are no clocks, times
or timestamps anywhere on the page.

This document is the plan V5 was built from. It also lists the assets each section
needs: what is temporary in the preview, and what production should replace.
The image specs and the six-layer hero pipeline are in `VEGAS_ART_DIRECTION.md`.

> **V6:** the asset list here is superseded by `VEGAS_V6_ASSET_MANIFEST.md`, which has exact filenames, sizes, safe areas, prompts and a repeatable import (`tools/vegas_import_assets.py`). The storyboard itself still describes the page.

---

## The night, at a glance

Every section's background is a vertical ramp. It starts with the colour the
section above ends on, so the page never cuts from one flat colour to another.
In particular, the page never jumps from black to white. Where text changes from
light to dark, the change happens inside padding, where no text sits.

| # | Section | Time of night (felt, never shown) | Colour temperature | Ramp (top → bottom) | Text |
|---|---------|-----------------------------------|--------------------|---------------------|------|
| 01 | Arrival | Deep night, the city at full brightness | Magenta / violet city glow | approved art | light |
| 02 | The question | Later; the Sphere's light carries the story | Neutral black, the Sphere's warm and pink light | `#06060a` → `#06060a` | light |
| 03 | Meet Britt | Late evening indoors; lamplight above the city | Warm amber key, cool city behind | `#06060a` → `#0b0910` → `#0a0b12` | light |
| 04 | Capabilities | After midnight; glass and reflections | Cool blue-black, white reflections | `#0a0b12` → `#070a14` → `#070812` | light |
| 05 | Selected work | The quiet middle of the night; product light | Midnight; each product brings its own light | `#070812` → `#070812` | light |
| 06 | What are you building? | First evidence of dawn | Midnight blue → indigo → lavender | `#070812` → `#0d1634` → `#1e1a4a` → `#4a3f7e` → `#8a7cb8` | light (ends before the lavender) |
| 07 | Working together | Early morning | Lavender → warm cream, soft morning light | `#8a7cb8` → `#d8c6d6` → `#f6e5d6` → `#f9e9d8` | dark |
| 08 | The invitation | Sunrise over the opening skyline | Gold horizon, peach, pale morning sky | `#f9e9d8`, then the sunrise scene | dark in the sky, light on the desert |
| — | Footer | Morning on the desert floor | Warm black | `#0b0709` | light |

Motion follows the same rule everywhere: transform and opacity only, no scroll
hijacking, and the page is fully readable without script or motion.

---

## 01 · Arrival (preserved from V4)

- **Frame:** the approved skyline in six aligned layers, with the camera moving
  toward the Sphere. The Sphere adds its own light, headlights cross the desert,
  and the iris closes into night.
- **V5 change:** none. The composition at scroll position 0 is the reference
  frame that section 08 returns to.
- **Assets:** the six temporary layers from V4. The production layer set is still
  required, as listed in `VEGAS_ART_DIRECTION.md`.

## 02 · The question

- **Story:** "What happens after the technology is invented?" The Sphere's light
  separates into particles that carry the story one beat at a time.
- **Particle formations:** one bright point ("discover it"), then a single
  flowing path ("understand it, trust it"), then a loop ("use it, and want to
  come back"), which warms to the accent on "That's where we come in."
- **Removed:** the ordered *grid* formation and every decorative pattern.
- **Kept:** the Sphere particle transition, exactly as in V4.
- **City traces:** a faint band of out-of-focus city light along the bottom of
  the pinned frame. It keeps the visitor in Las Vegas and adds depth behind the
  particles. It sits at 22% opacity and never competes with the type.
- **Mobile:** the same, with the city band shorter.
- **Assets:** *temporary* `city-bokeh` (described under 03), used here as a low
  band. *Production:* the same shared asset (see the manifest).

## 03 · Meet Britt: the overlook

- **Frame:** a late-evening editorial portrait. The founder stands in warm
  lamplight, and behind him the city falls out of focus through glass, as from a
  high floor above the Strip.
- **Portrait:** Britt's actual published portrait (`/brand_assets/Britt_Midgette.webp`).
  It is not regenerated, retouched, cut out or replaced. A CSS grade over it adds
  a warm key on the face side and lets the bright daylight window at the frame's
  right edge fall into shadow, so it reads as evening. The image file itself is
  unchanged.
- **Typography:** editorial and intentional.
  - A small-caps dateline: "Founder · Artifact Digital · San Diego".
  - The headline "Hey, I'm Britt." in display weight.
  - A large first paragraph as a standfirst, then body copy at a reading measure.
  - One pull quote, taken from his own copy: "I'm particularly interested in
    meeting people who are building something ambitious…"
  - A caption line under the portrait.
- **Light:** a warm amber pool falls behind the portrait, with a cool city glow
  at the top edge of the frame.
- **Motion:** the city bokeh drifts slowly with scroll, the portrait frame rises
  slightly, and the lamplight brightens as the section centres.
- **Actions:** "Let's Meet in Vegas", LinkedIn and Save My Contact, all unchanged.
- **Removed:** the paper background and the outlined giant "Hey, I'm Britt."
  watermark.
- **Mobile:** the portrait comes first at full width (4:5), then the copy, with
  the pull quote inline.
- **Assets:**
  - *Temporary:* `city-bokeh-{1600,800}.webp`. It is derived from the approved
    skyline art: the city-light band is blurred into out-of-focus discs that
    take their colours from the art. The tool is `tools/vegas_env_images.py`.
  - *Production:*
    1. An editorial evening portrait of Britt, ideally photographed at night
       with the city behind. If that's not possible, a studio portrait with warm
       key light and a clean background, so it can be composited honestly.
       Specs: 2400×3000, eyes in the upper third, room on the left for type.
    2. A real defocused night plate of the Las Vegas skyline from a high floor.
       Specs: 3200×1800, no text and no identifiable logos.

## 04 · Capabilities: glass

- **Frame:** an architectural environment. A tall glass curtain wall is held by
  a few structural mullions; it is not a grid. City light sits beyond the glass,
  and a reflection streak moves across the glass as the pointer moves or the page
  scrolls.
- **Each discipline has its own interactive demonstration.** The visitor drives
  it with a labelled slider, which works with pointer, touch and keyboard. When a
  discipline becomes active, the demonstration plays once on its own:

  | Discipline | Demonstration | Slider |
  |------------|---------------|--------|
  | Product Strategy | Scattered signals converge on one path to market | "From signals to a plan" |
  | Experience Design | Loose, conflicting screens settle into one considered layout | "From complicated to clear" |
  | Software Development | Separate modules connect, and data starts to flow | "Connect the system" |
  | Applied AI | Noise organises into a readable signal | "From noise to insight" |

- **List:** the discipline list stays on the left. Clicking an item or scrolling
  past it picks the active discipline.
- **Removed:** the square-grid background inside the frame.
- **Mobile:** the glass stage is sticky under the top bar (16:10), with the list
  scrolling beneath it. The slider is a full-width thumb control.
- **Assets:**
  - *Temporary:* `city-bokeh` behind the glass, cooled with CSS. The glass,
    mullions and reflections are drawn in CSS.
  - *Production (optional):* a photographed or rendered glass facade plate
    (2400×2400) with reflections of the city at night.

## 05 · Selected work: the product theatre

- **Principle:** real interfaces only. A device is shown only where approved,
  real screens exist. No empty device frames, no invented UI, and no "coming
  soon" mockups.
- **Featured: Senior-Living Ministry** (client work, kept anonymous).
  - A composed trio of phones, centre and two flanking, with depth, a warm
    brass-gold light and a reflection on the floor below.
  - Interactive: pick Bible / Listen / Study / Discover / Profile. The centre
    phone shows the chosen screen and the flanking phones show its neighbours.
  - On desktop the devices tilt slightly toward the pointer.
  - Problem / Solution / Outcome, the case-study link and the capabilities are
    unchanged.
- **Featured: DropQ** (client work, live).
  - Two phones staggered in depth, over the published case photograph of a line
    of people waiting for a drop, darkened and graded into the night.
  - Interactive: a two-step flow, "Browse the drop" then "Pickup confirmed",
    switches the screens.
  - The live product and case-study links are kept.
- **More from the studio: BITCO, FitBritt, Artifact Intelligence.** None of
  these has approved screens, so they are shown as editorial entries, with no
  device frames:
  - a large name, the relationship and status tags, the tagline and summary;
  - "What we built" as a list;
  - the Problem / Solution / Outcome toggle.
  - A plain-language line: "Screens not yet published". It makes no claim
    about what can be shown.
- **Analytics:** `vegas_project_view` fires once per project when it comes into
  view or is opened. `vegas_case_click` is kept.
- **Capabilities analytics:** a new event, `vegas_capability_demo`, carries only
  the discipline's id. It fires once per discipline that the visitor drives
  with the slider.
- **Mobile:** each featured product is a full-width scene, the device trio
  scaled down and the screen picker scrolling horizontally. The editorial
  entries stack.
- **Assets:**
  - *Real, already published:* `/images/vegas/ministry-*.webp` and
    `/images/vegas/dropq-*.webp` (screens), and
    `/brand_assets/cases/dropq-feature.webp` (the case photograph). It is
    served as `/images/vegas/env/dropq-line-*`, cut before the phones that
    were composited into it, so the same screens never appear twice.
  - *Production:*
    1. Higher-resolution exports of the same Ministry and DropQ screens
       (1179×2556), so the phones stay sharp at 2× density.
    2. Approved BITCO kiosk and admin screens, FitBritt app screens and
       Artifact Intelligence concept screens. With approval, each becomes a
       featured scene like the two above.

## 06 · What are you building? First light

- **Frame:** the first evidence of dawn. Deep midnight blue turns indigo, and a
  thin lavender horizon glows at the bottom of the section.
- **Personalised consultation:** step 1, "Where are you today?", offers the
  eight situations as large options. Choosing one fills a consultation card with:
  - how we'd help (the existing reply);
  - a recommended first step, drawn from the three published engagements;
  - a call to action that carries the choice into the contact form (existing
    behaviour).
  - No pricing, timelines or promises.
- **Analytics:** `vegas_interest_selected` is unchanged.
- **Mobile:** the options stack into a single column of large tap targets, and
  the card follows them inline.
- **Assets:** none. The light is CSS.

## 07 · Working together: morning

- **Frame:** early morning. Lavender warms into cream, with a soft low light from
  the upper right and generous white space.
- **Layout:** spacious editorial columns. The three engagements are set as
  chapters: the question, a large title, the body and "Start here" (existing
  links, which pre-select the form topic).
- **Removed:** the outline numerals.
- **Assets:** none. The light is CSS.

## 08 · The invitation: sunrise over the opening skyline

- **Frame:** the visitor is returned to the exact opening composition: the same
  six layers, the same framing as the hero at scroll position 0, the Sphere in
  the same place. The night sky gives way to sunrise:
  - a pale morning sky, then peach, then a gold glow at the horizon behind the
    mountains, which now read as a silhouette;
  - the city lights still on, as at first light;
  - a warm wash over the desert.
- **Recognition:** the headline sits where the hero's headline sat ("Let's build
  something together."), and the booking call to action sits where the hero's
  call to action sat, on the desert floor.
- **Motion:** as the visitor scrolls, the sun rises behind the mountains, the
  layers settle a few percent into their opening positions, and the stars fade.
- **Then:** the contact form and actions scroll up over the scene on a dark
  glass panel. The form, its validation, the honeypot, `/api/contact`,
  campaign states and analytics are unchanged.
- **Mobile:** the portrait skyline, the same as the mobile hero. The headline
  sits in the sky and the call to action on the desert; the form follows.
- **Fallbacks:** without script or with reduced motion, the scene shows at full
  sunrise and nothing moves.
- **Assets:**
  - *Temporary:* the hero's six layers (already cached by the browser, so no
    extra bytes), plus a CSS sunrise grade: a sky gradient inside the sky layer,
    a sun glow behind the mountains and a warm wash over the scene.
  - *Production (required for launch quality):* a sunrise layer set painted from
    the approved art, with the same camera and composition and the same six
    layers:
    - sky (sunrise gradient, sun behind the ranges);
    - mountains (rim-lit);
    - the Strip and the city (lights on at first light);
    - the desert (warm low light);
    - the Sphere matte.
    - Specs: 3200×2000 desktop and 1290×2732 portrait, no text. Encode with
      `tools/vegas_hero_images.py --layers` under a `sunrise` kind.

---

## Global

- **Brand:** Artifact pink accent, blush, ink, Space Grotesk and DM Sans.
- **Always-available actions:**
  - Top bar: Let's meet, Share.
  - Mobile dock after the hero: coffee and Save contact. The dock hides at the
    form.
  - Each section keeps its own action.
- **Performance budget:**
  - Mobile LCP under 2.5 s and CLS 0.
  - No new above-the-fold bytes.
  - The new environment asset is lazy and under 120 KB.
  - Canvases are skipped on low-power devices.
- **Accessibility:**
  - Text contrast is AA on every ramp stop it sits over.
  - Sliders are native `<input type=range>` with labels.
  - Every interaction works by keyboard.
  - Reduced motion shows final states.
- **Honesty:**
  - Only real screens and published imagery.
  - No invented outcomes, clients, testimonials or numbers.
  - No CES or CTA marks.
  - No clocks or timestamps.

## Asset manifest (V5)

| Asset | Where | Status | Source | Production replacement |
|-------|-------|--------|--------|------------------------|
| Skyline layers × 6 (desktop, mobile) | 01, 08 | Temporary (V4) | Cut from the approved art | Production layer set (`VEGAS_ART_DIRECTION.md`) |
| Sunrise grade | 08 | Temporary (CSS); the Luxor beam stays lit because it is in the night art | — | Sunrise layer set, 6 layers, same composition, Luxor beam off |
| `city-bokeh-{1600,800}.webp` | 02, 03, 04 | Temporary (new) | Derived from the approved art by `tools/vegas_env_images.py` | Real defocused night plate, 3200×1800 |
| `dropq-line-{1200,600}.webp` | 05 | Real, published (cut) | `/brand_assets/cases/dropq-feature.webp`, cut before its composited phones, by `tools/vegas_env_images.py` | — |
| Britt portrait | 03 | Real, published (graded in CSS) | `/brand_assets/Britt_Midgette.webp` | Evening editorial portrait, 2400×3000 |
| Glass, mullions, reflections | 04 | CSS | — | Optional glass facade plate, 2400×2400 |
| Capability demonstrations × 4 | 04 | Final (SVG/CSS) | — | — |
| Ministry screens × 5 | 05 | Real, published | `/images/vegas/ministry-*.webp` | Higher-resolution exports, 1179×2556 |
| DropQ screens × 2 | 05 | Real, published | `/images/vegas/dropq-*.webp` | Higher-resolution exports, 1179×2556 |
| DropQ case photograph | 05 | Real, published | `/brand_assets/cases/dropq-feature.webp` | — |
| BITCO, FitBritt, Artifact Intelligence screens | 05 | Missing (editorial entries instead) | — | Approved screens for each |
| Dawn and morning light | 06, 07 | CSS | — | — |
