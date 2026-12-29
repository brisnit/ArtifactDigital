// /vegas — CES 2027 business-development experience.
//
// Everything a campaign needs to change lives here: dates, state override,
// verified contact details, image slots and copy. The page and its script read
// only from this file, so a future trip is a config edit, not a rebuild of the
// page.
//
// Independent Artifact Digital page. No affiliation with CES or the Consumer
// Technology Association is implied anywhere: keep it that way.

import { SITE } from './site';
import IMPORTED from './vegas-assets.json';

// ---------------------------------------------------------------------------
// Campaign lifecycle
// ---------------------------------------------------------------------------
export type CampaignState = 'before' | 'during' | 'after';

export const CAMPAIGN = {
  id: 'ces-2027',
  /** Inclusive dates, evaluated in `timeZone` in the visitor's browser. */
  start: '2027-01-04',
  end: '2027-01-09',
  timeZone: 'America/Los_Angeles',
  /**
   * Pin a state for testing or after the event. Leave null to follow the
   * calendar. A visitor-side override also works without a deploy:
   * /vegas?campaign=before | during | after
   */
  forceState: null as CampaignState | null,
};

/** State at build time — the no-JS default. The browser recomputes on load. */
export function stateFor(dateISO: string): CampaignState {
  if (CAMPAIGN.forceState) return CAMPAIGN.forceState;
  if (dateISO < CAMPAIGN.start) return 'before';
  if (dateISO > CAMPAIGN.end) return 'after';
  return 'during';
}

// ---------------------------------------------------------------------------
// Verified contact details only. Every value below already appears on
// artifactdigital.co (site.ts, capabilities.astro). Fill the empty ones when
// they exist; the page adapts instead of rendering a dead button.
// ---------------------------------------------------------------------------
export const CONTACT = {
  name: 'Britt Midgette',
  firstName: 'Britt',
  lastName: 'Midgette',
  title: 'Founder',
  org: 'Artifact Digital',
  email: SITE.email, // hello@artifactdigital.co
  phone: '+16195045736', // published on /capabilities as Britt's point of contact
  phoneDisplay: '619-504-5736',
  city: 'San Diego',
  region: 'CA',
  website: SITE.url,
  /** Personal LinkedIn. NOT VERIFIED YET — add Britt's /in/ URL to enable "Connect". */
  linkedinPersonal: '',
  linkedinCompany: SITE.linkedin,
  /**
   * Scheduling link (Cal.com, Calendly, SavvyCal…). None exists yet, so
   * "Book a 20-minute conversation" opens the inquiry form with a meeting
   * request pre-selected. Paste a URL here and every booking button links to it.
   */
  bookingUrl: '',
  vcard: '/britt-midgette.vcf',
};

// ---------------------------------------------------------------------------
// Image slots. `src: null` renders the built-in art-directed fallback (code-
// drawn SVG/CSS). Drop a file into /public/images/vegas/ and set `src` to swap
// it in. Specs for every slot: VEGAS_ART_DIRECTION.md.
// ---------------------------------------------------------------------------
export interface Slot {
  src: string | null;
  /** Optional mobile crop (portrait). */
  srcMobile?: string | null;
  /** Optional responsive candidates, e.g. '/images/vegas/sky-1440.avif 1440w, /images/vegas/sky-2880.avif 2880w'. */
  srcset?: string;
  width: number;
  height: number;
  alt: string;
}

/**
 * The approved Las Vegas skyline art (CES 2027 creative direction).
 * Exported by tools/vegas_hero_images.py into public/images/vegas/hero/.
 * Positions are measured from the source art, as fractions of its size
 * (x and diameter of width, y of height).
 *
 * Depth: `layers` lists the scene from far to near, six aligned layers in all
 * (five pictures plus the Sphere's matte). `z` is each layer's distance from
 * the camera; as the camera travels toward the Sphere, a layer scales by
 * z / (z − travel), so near layers grow and pass the viewer while far ones
 * barely move. Every layer only translates and scales uniformly.
 *
 * TEMPORARY: today every layer is cut from the one approved composite (which
 * stays untouched as skyline-<kind>-<w>). The production renders listed in
 * VEGAS_ART_DIRECTION.md replace them file for file: same names, same sizes.
 */
export interface SkylineLayer {
  id: 'sky' | 'mountains' | 'strip' | 'sprawl' | 'ground';
  /** File stem under the orientation's base, e.g. 'strip' → skyline-desktop-strip-<w>. */
  file: string;
  z: number;
  /** Depth on portrait screens, where the camera travels further: keeps the near layers in frame longer. */
  zTall?: number;
}

export const SKYLINE = {
  desktop: {
    base: '/images/vegas/hero/skyline-desktop',
    widths: [800, 1200, 1586],
    width: 1586,
    height: 992,
    /** `base`: where the buildings in front start to cover it, as a fraction of its radius below centre. */
    sphere: { x: 0.6211, y: 0.6653, d: 0.0955, base: 0.36 },
    /** The road across the desert, horizon to viewer (points as [x, y] fractions), for the headlights. */
    road: [[0.6274, 0.7863], [0.6557, 0.8417], [0.6936, 0.8821], [0.7566, 0.9173], [0.8386, 0.9526], [0.9016, 0.9829], [0.9458, 1.0]],
    /** Half the road's width at the bottom of the frame, as a fraction of the art's width. */
    roadHalf: 0.05,
  },
  mobile: {
    base: '/images/vegas/hero/skyline-mobile',
    widths: [430, 640, 862],
    width: 862,
    height: 1825,
    sphere: { x: 0.6530, y: 0.6078, d: 0.1676, base: 0.31 },
    road: [[0.522, 0.664], [0.615, 0.677], [0.673, 0.690], [0.719, 0.704], [0.812, 0.718], [0.905, 0.728], [1.0, 0.734]],
    roadHalf: 0.016,
  },
  layers: [
    { id: 'sky', file: 'sky', z: 20 },
    { id: 'mountains', file: 'mountains', z: 8 },
    { id: 'strip', file: 'strip', z: 3.4 },
    { id: 'sprawl', file: 'sprawl', z: 2.5, zTall: 2.9 },
    { id: 'ground', file: 'ground', z: 1.25, zTall: 1.6 },
  ] as SkylineLayer[],
  /** The sixth layer: where the Sphere's own surface shows (white, with alpha), framed on the Sphere. */
  sphereMatte: 'sphere-matte',
  /** Edge colours of the art, used to fill any area the picture doesn't cover. */
  skyColor: '#0b0212',
  groundColor: '#020102',
};

// ---------------------------------------------------------------------------
// Environments: the photographic layer behind each section, so the visitor
// keeps travelling through Las Vegas between the opening and the sunrise.
// Every environment is an independent background layer (VegasEnvironment.astro)
// with its own position, scale, opacity, parallax, overlay and mobile
// alternative. Until a production photograph is imported
// (tools/vegas_import_assets.py, see VEGAS_V6_ASSET_MANIFEST.md), the
// `temporary` treatment shows instead. The importer records each import in
// vegas-assets.json and the photograph is switched on at the next build. Edges are feathered (`fade`) so no environment ends on a hard line.
// ---------------------------------------------------------------------------
export type EnvId = 'penthouse' | 'glass' | 'work-ministry' | 'work-dropq' | 'work-bitco' | 'work-fitbritt' | 'work-intelligence' | 'predawn' | 'morning';
export interface EnvImage { base: string; widths: number[]; width: number; height: number }
export interface Environment {
  id: EnvId;
  /** Production photograph (responsive AVIF + WebP at `<base>-<w>.<ext>`). null → the temporary treatment. */
  desktop: EnvImage | null;
  mobile: EnvImage | null;
  /** Shown until production art exists. Derived from approved art or published imagery only. */
  temporary: { src: string; srcMobile?: string; width: number; height: number; filter?: string } | null;
  /** object-position of the image, desktop / mobile. */
  position: string;
  positionMobile?: string;
  /** Extra scale (≥ 1); also the room the parallax moves within. */
  scale: number;
  opacity: number;
  opacityMobile?: number;
  /** How far the image travels against the scroll, as a fraction of the viewport height, across the section. 0 = still. */
  parallax: number;
  /** Where the layer sits in its section: the whole section, or a band from the top or the bottom. */
  anchor: 'fill' | 'top' | 'bottom';
  /** Height of the band when anchored (CSS length). */
  extent?: string;
  /** Feathered edges, % of the layer's height: [top, bottom]. */
  fade: [number, number];
  /** CSS backgrounds painted over the image (light, colour grade, legibility). */
  overlay: string;
}

const BOKEH = { src: '/images/vegas/env/city-bokeh-1600.webp', srcMobile: '/images/vegas/env/city-bokeh-800.webp', width: 1600, height: 900 };

export const ENVIRONMENTS: Record<EnvId, Environment> = {
  penthouse: {
    id: 'penthouse', desktop: null, mobile: null,
    temporary: BOKEH,
    position: '50% 58%', positionMobile: '50% 60%', scale: 1.14, opacity: 0.42, opacityMobile: 0.4,
    parallax: 0.08, anchor: 'top', extent: '86%', fade: [22, 40],
    overlay: 'radial-gradient(60% 70% at 22% 55%, rgba(242,178,122,0.16), rgba(242,178,122,0) 70%)',
  },
  glass: {
    id: 'glass', desktop: null, mobile: null,
    temporary: { ...BOKEH, filter: 'saturate(0.7) hue-rotate(-28deg) brightness(0.8)' },
    position: '50% 62%', scale: 1.2, opacity: 0.2, opacityMobile: 0.16,
    parallax: 0.12, anchor: 'fill', fade: [18, 18],
    overlay: 'linear-gradient(100deg, rgba(160,190,255,0) 30%, rgba(160,190,255,0.06) 48%, rgba(160,190,255,0) 62%)',
  },
  'work-ministry': {
    id: 'work-ministry', desktop: null, mobile: null, temporary: null,
    position: '50% 50%', scale: 1.08, opacity: 1, parallax: 0.06, anchor: 'fill', fade: [0, 0],
    overlay: 'radial-gradient(70% 60% at 50% 38%, rgba(201,164,106,0.30), rgba(201,164,106,0) 72%), radial-gradient(40% 30% at 78% 18%, rgba(255,214,170,0.10), rgba(255,214,170,0) 70%)',
  },
  'work-dropq': {
    id: 'work-dropq', desktop: null, mobile: null,
    // The published case photograph, cut before the phones composited into it.
    temporary: { src: '/images/vegas/env/dropq-line-1200.webp', srcMobile: '/images/vegas/env/dropq-line-600.webp', width: 1200, height: 1062, filter: 'brightness(0.5) saturate(0.85) contrast(1.05)' },
    position: '40% 50%', scale: 1.1, opacity: 1, parallax: 0.06, anchor: 'fill', fade: [0, 0],
    overlay: 'radial-gradient(56% 50% at 54% 46%, rgba(255,122,89,0.18), rgba(255,122,89,0) 72%), linear-gradient(90deg, rgba(7,8,18,0.15), rgba(7,8,18,0.55)), linear-gradient(to top, rgba(7,8,18,0.9) 4%, rgba(7,8,18,0) 42%)',
  },
  'work-bitco': {
    id: 'work-bitco', desktop: null, mobile: null, temporary: null,
    position: '50% 50%', scale: 1.08, opacity: 1, parallax: 0.06, anchor: 'fill', fade: [0, 0],
    overlay: 'radial-gradient(70% 60% at 50% 38%, rgba(255,45,114,0.22), rgba(255,45,114,0) 72%)',
  },
  'work-fitbritt': {
    id: 'work-fitbritt', desktop: null, mobile: null, temporary: null,
    position: '50% 50%', scale: 1.08, opacity: 1, parallax: 0.06, anchor: 'fill', fade: [0, 0],
    overlay: 'radial-gradient(70% 60% at 50% 38%, rgba(255,201,196,0.24), rgba(255,201,196,0) 72%)',
  },
  'work-intelligence': {
    id: 'work-intelligence', desktop: null, mobile: null, temporary: null,
    position: '50% 50%', scale: 1.08, opacity: 1, parallax: 0.06, anchor: 'fill', fade: [0, 0],
    overlay: 'radial-gradient(70% 60% at 50% 38%, rgba(143,183,255,0.26), rgba(143,183,255,0) 72%)',
  },
  predawn: {
    id: 'predawn', desktop: null, mobile: null,
    // The approved art's own sky and painted ranges, re-graded toward indigo and lavender.
    // No temporary plate: the hero's sky, re-graded, left a hard horizon line. The section's own gradient carries the pre-dawn until the photograph arrives.
    temporary: null,
    position: '50% 38%', positionMobile: '50% 34%', scale: 1.06, opacity: 0.9, opacityMobile: 0.85,
    parallax: 0.1, anchor: 'bottom', extent: '78%', fade: [46, 22],
    overlay: 'linear-gradient(to bottom, rgba(13,22,52,0.55), rgba(13,22,52,0) 45%), radial-gradient(60% 40% at 62% 70%, rgba(214,190,255,0.18), rgba(214,190,255,0) 70%)',
  },
  morning: {
    id: 'morning', desktop: null, mobile: null, temporary: null,
    position: '70% 30%', scale: 1.08, opacity: 1, parallax: 0.06, anchor: 'fill', fade: [14, 0],
    overlay: 'radial-gradient(48% 60% at 86% 8%, rgba(255,238,210,0.85), rgba(255,228,196,0) 70%), linear-gradient(115deg, rgba(255,255,255,0) 40%, rgba(255,246,232,0.35) 55%, rgba(255,255,255,0) 70%)',
  },
};

// Imported production photographs replace the temporary treatments.
type Imported = {
  env: Partial<Record<EnvId, { desktop: EnvImage; mobile?: EnvImage }>>;
  sunrise: { desktop: { base: string; widths: number[] }; mobile: { base: string; widths: number[] } } | null;
  screens: Record<string, { src: string; src2x: string; width: number; height: number }>;
};
const imported = IMPORTED as unknown as Imported;
for (const [id, img] of Object.entries(imported.env) as [EnvId, { desktop: EnvImage; mobile?: EnvImage }][]) {
  if (!ENVIRONMENTS[id] || !img) continue;
  ENVIRONMENTS[id].desktop = img.desktop;
  ENVIRONMENTS[id].mobile = img.mobile ?? null;
}

/**
 * Sunrise (08). The closing scene returns to the opening composition. Until the
 * production sunrise layers exist it uses the night layers under a temporary
 * CSS grade; once the importer has written them (the same layer names as the
 * hero, under /images/vegas/sunrise/) `ready` turns on and the grade switches off. The
 * layout does not change.
 */
export const SUNRISE = {
  ready: !!imported.sunrise,
  desktop: imported.sunrise?.desktop ?? { base: '/images/vegas/sunrise/skyline-desktop', widths: [800, 1200, 1600, 2400, 3200] },
  mobile: imported.sunrise?.mobile ?? { base: '/images/vegas/sunrise/skyline-mobile', widths: [430, 640, 860, 1290] },
  /** Keep the soft sun glow rising behind the ranges over the production art. */
  sunGlow: true,
};

export const ASSETS = {
  architecture: { src: null, width: 2400, height: 2400, alt: '' } as Slot,
  /** Temporary: the approved art's city lights, out of focus (tools/vegas_env_images.py). Replace with a real defocused night plate. */
  cityBokeh: { src: '/images/vegas/env/city-bokeh-1600.webp', srcSmall: '/images/vegas/env/city-bokeh-800.webp', width: 1600, height: 900 },
  /** The approved founder headshot (square, 1254 px). Web copies only, never retouched: public/images/vegas/britt/. */
  brittPortrait: {
    src: '/images/vegas/britt/britt-midgette-800.webp',
    srcset: '/images/vegas/britt/britt-midgette-480.webp 480w, /images/vegas/britt/britt-midgette-800.webp 800w, /images/vegas/britt/britt-midgette-1254.webp 1254w',
    srcsetAvif: '/images/vegas/britt/britt-midgette-480.avif 480w, /images/vegas/britt/britt-midgette-800.avif 800w, /images/vegas/britt/britt-midgette-1254.avif 1254w',
    width: 1254,
    height: 1254,
    alt: 'Britt Midgette, founder of Artifact Digital, smiling in a navy button-down shirt',
  } as Slot & { srcsetAvif: string },
  ogImage: { src: '/images/vegas/og-vegas.jpg', width: 1200, height: 630, alt: 'Artifact Digital in Las Vegas — Great technology deserves a great experience.' } as Slot,
};

// ---------------------------------------------------------------------------
// Copy
// ---------------------------------------------------------------------------
export const HERO = {
  eyebrow: ['Artifact Digital', 'Las Vegas / January 2027'],
  lines: ['Great technology', 'deserves a great', 'experience.'],
  lede: 'We help ambitious companies turn complex technology into digital products people understand, use and love.',
  detail: {
    before: 'Heading to Las Vegas · January 4–9, 2027',
    during: 'In Las Vegas now · through January 9',
    after: 'Great meeting you in Las Vegas.',
  } as Record<CampaignState, string>,
  primary: { before: 'Let’s Meet in Vegas', during: 'Let’s Meet in Vegas', after: 'Let’s Talk' } as Record<CampaignState, string>,
};

/**
 * One vocabulary for every action. The primary action is always the same:
 * meet Britt (a conversation after the event). Everything else is secondary.
 */
export const CTA = {
  meet: { before: 'Let’s Meet in Vegas', during: 'Let’s Meet in Vegas', after: 'Let’s Talk' } as Record<CampaignState, string>,
  meetShort: { before: 'Let’s Meet', during: 'Let’s Meet', after: 'Let’s Talk' } as Record<CampaignState, string>,
  work: 'Explore Our Work',
  project: 'Discuss a Project Like This',
  save: 'Save My Contact',
  start: 'Start a Project',
};

/** The discreet menu in the top bar. Anchors only; Save Contact downloads the vCard. */
export const NAV = [
  { label: 'Meet Britt', href: '#britt' },
  { label: 'Our Work', href: '#work' },
  { label: 'Start a Project', href: '#building' },
];

export const QUESTION = {
  lines: ['What happens after', 'the technology', 'is invented?'],
  opener: 'You’ve built something remarkable.',
  beats: ['Now someone has to discover it.', 'Understand it.', 'Trust it.', 'Use it.', 'And want to come back.'],
  close: 'That’s where we come in.',
};

export const BRITT = {
  heading: 'Hey, I’m Britt.',
  body: [
    'I’m the founder of Artifact Digital, a San Diego-based digital product studio.',
    'I spent eight years leading experience design at Valtech, working with enterprise organizations to solve complex digital challenges.',
    'Today, I’m bringing that experience together with AI-assisted development to help companies move from an idea to a working product faster.',
    'I’m particularly interested in meeting people who are building something ambitious and figuring out how to get it into the hands of real people.',
  ],
};

/** `demo`: the label of the slider that drives this discipline's demonstration. */
export interface Capability { id: string; num: string; title: string; body: string; items: string[]; demo: string }
export const CAPABILITIES: Capability[] = [
  { id: 'strategy', num: '01', title: 'Product Strategy', body: 'We identify the right problems to solve, define the opportunity and create a clear path to market.', items: ['Discovery', 'Customer research', 'Product roadmaps', 'Experience strategy', 'Rapid prototyping'], demo: 'From signals to a plan' },
  { id: 'design', num: '02', title: 'Experience Design', body: 'We make complicated products feel intuitive, accessible and beautifully simple.', items: ['UX and UI design', 'Customer journeys', 'Mobile applications', 'Design systems', 'Accessibility'], demo: 'From complicated to clear' },
  { id: 'software', num: '03', title: 'Software Development', body: 'We build digital products and custom software around the way your business actually works.', items: ['Web applications', 'Mobile applications', 'Customer portals', 'Internal business tools', 'API integrations'], demo: 'Connect the system' },
  { id: 'ai', num: '04', title: 'Applied AI', body: 'We help businesses identify where artificial intelligence can make a meaningful difference and build it into their products and operations.', items: ['AI-enabled products', 'Intelligent workflows', 'Automation', 'Predictive experiences', 'AI implementation strategy'], demo: 'From noise to insight' },
];

// Projects. `relationship` must be accurate: client work, founder-built
// product, or Artifact venture. Never present prior-agency (Valtech) clients
// as Artifact clients. Statuses come from the published case studies or from
// Britt's brief — no invented outcomes, numbers or testimonials.
/** `src2x`: an optional high-resolution export of the same screen (used at 2× density). `device` places it in a mixed-device showcase. */
export interface Screen { src: string; src2x?: string; label: string; alt: string; width: number; height: number; device?: 'phone' | 'tablet' | 'browser' }

/**
 * The product showcase (ProductShowcase.astro). `visible` keeps a showcase off
 * the page until its approved screens exist; its data and component stay ready.
 *   phone-trio  three phones: the chosen screen centre, its neighbours either side
 *   phone-pair  two phones: the chosen step of a flow comes forward
 *   devices     mixed devices (tablet kiosk, phone, browser dashboard): the chosen one comes forward
 */
export interface Showcase {
  visible: boolean;
  layout: 'phone-trio' | 'phone-pair' | 'devices';
  environment: EnvId;
  /** The screens this showcase is designed around, for the asset manifest (not rendered). */
  needs?: string[];
}
export interface Project {
  id: string;
  num: string;
  name: string;
  tagline: string;
  relationship: string;
  status: string;
  device: 'phone' | 'tablet' | 'browser';
  /** Accent used for the stage light — drawn from the product's own palette. */
  tone: string;
  summary: string;
  problem: string;
  solution: string;
  outcome: string;
  capabilities: string[];
  screens: Screen[];
  caseUrl?: string;
  liveUrl?: string;
  /** A published case photograph set behind the devices, graded into the night. */
  backdrop?: { src: string; srcSmall: string; width: number; height: number; position: string };
  /** Labels for the screen picker when the screens tell a short flow. */
  flow?: boolean;
  showcase: Showcase;
  /** Listed in "More from the studio" (text only) while its showcase is hidden. */
  listed?: boolean;
}

export const PROJECTS: Project[] = [
  {
    id: 'senior-living',
    num: '01',
    // Anonymous, matching the main site's case study, until the client approves being named.
    name: 'Senior-Living Ministry',
    tagline: 'A more connected community.',
    relationship: 'Client work',
    status: 'Working prototype',
    device: 'phone',
    tone: '#c9a46a',
    summary: 'A mobile experience designed to help older adults engage with daily devotionals, multimedia content, events and their community.',
    problem: 'Designing for an audience most software ignores: residents aged 70 and over, and staff who aren’t technical.',
    solution: 'A Scripture-first daily app with an audio Bible and follow-along reading, plus an admin portal that lets staff run content, events and messaging without a developer.',
    outcome: 'Both products deployed as a working prototype, ready for a pilot.',
    capabilities: ['iOS and Android applications', 'Accessible experience design', 'Audio experiences', 'Community engagement', 'Content management', 'Administrative tools'],
    screens: [
      { src: '/images/vegas/ministry-bible.webp', label: 'Bible', alt: 'Bible screen showing today’s reading plan and progress', width: 194, height: 408 },
      { src: '/images/vegas/ministry-listen.webp', label: 'Listen', alt: 'Audio Bible player above Genesis chapter 1', width: 194, height: 408 },
      { src: '/images/vegas/ministry-study.webp', label: 'Study', alt: 'Study Bible screen with the Observe, Interpret, Apply method', width: 193, height: 408 },
      { src: '/images/vegas/ministry-discover.webp', label: 'Discover', alt: 'Discover screen with a grid of devotional reading plans', width: 194, height: 408 },
      { src: '/images/vegas/ministry-profile.webp', label: 'Profile', alt: 'Resident profile with reading streak and library', width: 194, height: 408 },
    ],
    caseUrl: '/case-senior-living-ministry',
    showcase: { visible: true, layout: 'phone-trio', environment: 'work-ministry' },
  },
  {
    id: 'bitco',
    num: '02',
    name: 'BITCO',
    tagline: 'Turning trade show conversations into business opportunities.',
    relationship: 'Client work',
    status: 'Trade show experience',
    device: 'tablet',
    tone: '#ff2d72',
    summary: 'Trade show technology for BITCO: an interactive iPad giveaway experience, lead capture, the admin tools behind them, a website and supporting creative.',
    problem: 'Booth conversations end, and the follow-up depends on a stack of business cards.',
    solution: 'An interactive iPad giveaway experience that draws visitors in and captures their details, a lead capture system and admin tools for the BITCO team, plus the website and creative materials that support the booth.',
    outcome: 'Designed and developed end to end by Artifact Digital, from the booth experience to the follow-up.',
    capabilities: ['Trade show technology', 'Interactive iPad experience', 'Lead capture', 'Administrative tools', 'Website', 'Creative materials'],
    screens: [],
    showcase: {
      visible: false, layout: 'devices', environment: 'work-bitco',
      needs: ['iPad kiosk: giveaway entry (tablet)', 'Badge scan (tablet or phone)', 'Lead capture confirmation (tablet)', 'Admin dashboard: leads (browser)'],
    },
    listed: true,
  },
  {
    id: 'fitbritt',
    num: '03',
    name: 'FitBritt',
    tagline: 'A more personal approach to fitness.',
    relationship: 'Founder-built product',
    status: 'Progressive web app',
    device: 'phone',
    tone: '#ffc9c4',
    summary: 'A digital product exploring personalized exercise experiences, strength training, consistency and long-term progress.',
    problem: 'Most fitness apps are built for people who are already consistent.',
    solution: 'A progressive web app with personalized workouts, exercise demonstrations and progress tracking designed around showing up again tomorrow.',
    outcome: 'Designed and built by Britt as a founder project — our own proving ground for rapid product development.',
    capabilities: ['Product strategy', 'Progressive web application', 'Personalized experiences', 'Exercise demonstrations', 'Progress tracking', 'Rapid product development'],
    screens: [],
    showcase: {
      visible: false, layout: 'phone-trio', environment: 'work-fitbritt',
      needs: ['Today’s workout (phone)', 'Exercise demonstration (phone)', 'Progress over time (phone)'],
    },
    listed: true,
  },
  {
    id: 'artifact-intelligence',
    num: '04',
    name: 'Artifact Intelligence',
    tagline: 'Making learning more personal.',
    relationship: 'Artifact venture',
    status: 'Exploration',
    device: 'browser',
    tone: '#8fb7ff',
    summary: 'An exploration of how artificial intelligence can turn learning signals into meaningful next steps for students and organizations.',
    problem: 'Institutions see learning outcomes too late to change them.',
    solution: 'An AI layer that reads the signals learning already produces and suggests the next useful step for a student, an instructor or an organization.',
    outcome: 'An ongoing Artifact exploration, grounded in our predictive learning research.',
    capabilities: ['Predictive learning', 'Artificial intelligence', 'Product innovation', 'Experience strategy'],
    screens: [],
    showcase: {
      visible: false, layout: 'devices', environment: 'work-intelligence',
      needs: ['Personalized next step for a student (phone)', 'Learning signals overview (browser)', 'Recommendation detail (tablet)'],
    },
    listed: true,
  },
  {
    id: 'dropq',
    num: '05',
    name: 'DropQ',
    tagline: 'An operating system for independent sellers.',
    relationship: 'Client work',
    status: 'Live',
    device: 'phone',
    tone: '#ff7a59',
    summary: 'Timed product drops for independent sellers — preorder windows, live QR sales, pickup scheduling, inventory and messaging.',
    problem: 'Independent sellers were running drops through DMs, forms and spreadsheets.',
    solution: 'One platform for the whole drop: a storefront, preorder windows, QR sales at the table and scheduled pickup.',
    outcome: 'A live Stripe Connect marketplace in fourteen days. It took its first real payment on July 4.',
    capabilities: ['Product strategy', 'Experience design', 'Full-stack build', 'Payments'],
    screens: [
      { src: '/images/vegas/dropq-store.webp', label: 'Browse the drop', alt: 'DropQ storefront inviting every kind of seller to run a drop', width: 313, height: 678 },
      { src: '/images/vegas/dropq-order.webp', label: 'Pickup confirmed', alt: 'DropQ order confirmation with pickup time', width: 313, height: 678 },
    ],
    caseUrl: '/case-dropq',
    liveUrl: 'https://www.drop-q.com',
    // The published case photograph (a line waiting for a drop), cut before the phones in it.
    backdrop: { src: '/images/vegas/env/dropq-line-1200.webp', srcSmall: '/images/vegas/env/dropq-line-600.webp', width: 1200, height: 1062, position: '40% 50%' },
    flow: true,
    showcase: { visible: true, layout: 'phone-pair', environment: 'work-dropq' },
  },
];

// High-resolution replacements for published screens, keyed by file name
// (e.g. ministry-bible), take over once imported.
for (const p of PROJECTS) {
  p.screens = p.screens.map((sc) => {
    const key = sc.src.split('/').pop()!.replace(/\.[a-z0-9]+$/, '');
    const hd = imported.screens[key];
    return hd ? { ...sc, ...hd } : sc;
  });
}

/** `start`: the published engagement (ENGAGEMENTS[].num) that is a sensible first step. */
export interface Opportunity { id: string; label: string; reply: string; cta: string; start: string }
export const OPPORTUNITIES: Opportunity[] = [
  { id: 'hardware-app', label: 'We have hardware that needs an app.', reply: 'We design and build the companion app — setup, pairing, controls and the everyday moments that decide whether people keep using the device. iOS, Android or web, with the product strategy to choose.', cta: 'Let’s talk about your app', start: '02' },
  { id: 'improve-product', label: 'We need to improve an existing product.', reply: 'We start with a focused product assessment: where people struggle, what they never find, and which changes would matter most. Then we can design and build them with you.', cta: 'Let’s look at your product', start: '01' },
  { id: 'prototype', label: 'We have an idea and need a prototype.', reply: 'A product sprint turns the idea into something people can click, test and react to — and a clear plan for what to build first.', cta: 'Let’s explore your idea', start: '02' },
  { id: 'us-market', label: 'We’re entering the US market.', reply: 'We’re a US team based in San Diego. We can help design the US-facing experience — the website, onboarding and sales tools that make sense to American customers.', cta: 'Let’s talk about your launch', start: '01' },
  { id: 'ai', label: 'We want to integrate AI.', reply: 'We help find where AI makes a real difference in your product or operations, then build it into the workflow with evaluation and guardrails — not a chatbot bolted onto a corner.', cta: 'Let’s talk about AI', start: '02' },
  { id: 'custom-software', label: 'We need custom business software.', reply: 'We build software around the way your business actually works: portals, internal tools and integrations with the systems you already run.', cta: 'Let’s talk about your software', start: '03' },
  { id: 'product-partner', label: 'We need a digital product partner.', reply: 'We can work as an extension of your team — product strategy, design leadership and engineering — for as long as it’s useful.', cta: 'Let’s talk about working together', start: '03' },
  { id: 'partnership', label: 'We’re exploring a strategic partnership.', reply: 'We like partnering with technology companies, hardware makers and agencies that need a senior product and design team they can rely on.', cta: 'Let’s discuss a partnership', start: '03' },
];

// `focus` / `leave` restate the published body in two lines, so the three are
// easy to tell apart at a glance. No durations or prices.
export const ENGAGEMENTS = [
  { num: '01', title: 'Product Assessment', ask: 'Already have a product?', focus: 'Look closely at what exists', leave: 'The improvements that would matter most', body: 'We’ll help identify usability challenges, missed opportunities and the improvements that could make the biggest difference.', interest: 'improve-product', cta: 'Start With an Assessment', glyph: 'lens' },
  { num: '02', title: 'Product Sprint', ask: 'Have an idea?', focus: 'Make the idea real enough to test', leave: 'An interactive prototype and a plan to build', body: 'We’ll help you define the experience, build an interactive prototype and establish a plan for development.', interest: 'prototype', cta: 'Start With a Sprint', glyph: 'arrow' },
  { num: '03', title: 'Digital Product Partner', ask: 'Need an ongoing team?', focus: 'Work alongside your team', leave: 'Strategy, design and engineering, for as long as it’s useful', body: 'We can provide product strategy, design leadership and software development capabilities as an extension of your organization.', interest: 'product-partner', cta: 'Discuss a Partnership', glyph: 'loop' },
] as const;

// The closing headline completes the opening one:
// "Great technology deserves a great experience." → "Let's make yours unforgettable."
export const INVITE = {
  heading: ['Let’s make yours', 'unforgettable.'],
  body: 'You’re building something worth sharing. Let’s talk about how to turn it into an experience people understand, trust and love.',
  /** A short line under the call to action, by campaign state (echoes the hero's). */
  detail: {
    before: 'In Las Vegas January 4–9 · coffee during the week, or a call afterwards',
    during: 'In Las Vegas now, through January 9',
    after: 'Thanks for a great week in Las Vegas. Let’s keep talking.',
  } as Record<CampaignState, string>,
};

export const SEO = {
  title: 'Meet Artifact Digital in Las Vegas | CES 2027',
  description:
    'Meet Britt Midgette, founder of Artifact Digital, in Las Vegas. Let’s talk about product strategy, experience design, AI and custom software development.',
  path: '/vegas',
};
