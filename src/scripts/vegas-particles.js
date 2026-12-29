// /vegas — light from the Sphere into "What happens after the technology is invented?"
//
// One fixed canvas and one set of particles, positioned by scroll (so the
// sequence plays backwards when you scroll up) with a gentle time-based shimmer.
// Each particle begins as one of the art's own illuminated points on the
// Sphere's surface (read by vegas-sphere.js), and the same particles carry on
// into the next section and form its compositions.
//
//   Hero 42–100%   points separate from the surface, brightest first, and travel
//                  toward the viewer in perspective: they grow, spread and speed
//                  up as they near the lens. About a third fly past the camera;
//                  the rest slow to a hover in front of the night.
//   Hand-off       the hovering light comes into focus as the question rises
//   Question       found (one bright point: "discover it")
//                  → a path (one flowing line to follow: "understand it, trust it")
//                  → a loop (the path closes into a ring: "use it, and want to come back")
//                  → the ring warms to the accent: "That's where we come in."
//
// Depth of field: particles nearer or farther than the focal plane soften into
// wider, dimmer discs (energy is conserved, so they never flare). Motion blur:
// each particle streaks along its actual movement since the last frame, so fast
// scrolling reads as speed and slow scrolling stays crisp. Bloom is limited to
// each sprite's own soft falloff.
//
// Formations sit in the question's empty column ([data-field]), so the type
// always sits on clear black.

const TAU = Math.PI * 2;
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t ** 1.5;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Three focus levels per colour: sharp (a bright core), soft, and a wide bokeh disc.
function sprites(rgb, px = 48) {
  return [0, 1, 2].map((level) => {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
    if (level === 0) {
      g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.14, `rgba(${rgb},0.95)`);
      g.addColorStop(0.32, `rgba(${rgb},0.28)`); g.addColorStop(1, `rgba(${rgb},0)`);
    } else if (level === 1) {
      g.addColorStop(0, `rgba(${rgb},0.85)`); g.addColorStop(0.35, `rgba(${rgb},0.5)`);
      g.addColorStop(0.7, `rgba(${rgb},0.12)`); g.addColorStop(1, `rgba(${rgb},0)`);
    } else {
      // A lens disc: nearly flat, a faint brighter rim, a soft edge.
      g.addColorStop(0, `rgba(${rgb},0.32)`); g.addColorStop(0.62, `rgba(${rgb},0.36)`);
      g.addColorStop(0.8, `rgba(${rgb},0.42)`); g.addColorStop(0.92, `rgba(${rgb},0.12)`); g.addColorStop(1, `rgba(${rgb},0)`);
    }
    x.fillStyle = g; x.fillRect(0, 0, px, px);
    return c;
  });
}
const PALETTE = { accent: '255,45,114', magenta: '255,52,160', pink: '255,128,196', blush: '255,214,226', white: '255,246,250' };

export function createParticles(canvas, { field, mobile = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const N = mobile ? 300 : 560;
  const R = rng(2027);
  const SPR = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, sprites(v)]));

  // Stay particles carry on into the question; pass particles fly by the camera.
  const P = Array.from({ length: N }, (_, i) => {
    const pass = R() < 0.34;
    return {
      i, pass,
      t0: 0.42 + (i / N) * 0.34 + R() * 0.05,
      dur: pass ? 0.16 + R() * 0.12 : 0.22 + R() * 0.12,
      zEnd: pass ? 0.045 + R() * 0.03 : 0.34 + R() * 0.38,
      lat: 0.45 + R() * 1.35,
      // Light approaching a lens opens out from the centre in every direction.
      th: R() * TAU, open: 0.35 + R() * 0.9,
      size: 0.6 + R() ** 2.4 * 1.6,
      a: R(), b: R(), c: R(), d: R(), f: R(), g: R(),
      u: 0, v: 0, n: [0, 0, 1], col: 'magenta',
      px: 0, py: 0, seen: false,
    };
  });
  const stay = P.filter((p) => !p.pass);
  stay.forEach((p, j) => { p.j = j; });
  const M = stay.length;

  // Origins: the art's illuminated points (or a lattice until they arrive). They
  // leave region by region across the whole face, brightest first in each, so
  // light separates everywhere at once rather than from one highlight.
  const spread = (points) => {
    const cells = new Map();
    for (const pt of points) {
      const key = `${Math.floor((pt.u + 1) * 5)},${Math.floor((pt.v + 1) * 5)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(pt); // already brightest first
    }
    const lists = [...cells.values()], out = [];
    for (let k = 0; out.length < points.length; k++) for (const l of lists) if (k < l.length) out.push(l[k]);
    return out;
  };
  const assign = (points) => {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const order = points && points.length ? spread(points) : null;
    for (const p of P) {
      let u, v, c = null;
      if (order) {
        const pt = order[p.i % order.length];
        u = pt.u; v = pt.v; c = pt.c;
      } else {
        const rr = Math.sqrt((p.i + 0.5) / N) * 0.95, th = p.i * golden;
        u = Math.cos(th) * rr; v = Math.sin(th) * rr * 0.8 - 0.1;
      }
      p.u = u; p.v = v;
      const zz = Math.sqrt(Math.max(0.05, 1 - u * u - v * v));
      p.n = [u, v, zz];
      if (c) {
        const [r, g, b] = c;
        p.col = g > r * 0.72 ? (b > g ? 'blush' : 'white') : b > r * 0.8 ? 'pink' : 'magenta';
      } else {
        p.col = p.i % 5 === 0 ? 'pink' : 'magenta';
      }
    }
  };
  assign(null);

  let W = 0, H = 0;
  const resize = () => {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  resize();

  let s = { p: 0, e: 0, q: 0, sphere: null };
  let running = false, raf = 0;
  const t0 = performance.now();
  const ZF = 0.55; // the focal plane, as a fraction of the distance to the Sphere

  function frame(now) {
    const time = (now - t0) * 0.001;
    const { p, e, q, sphere } = s;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    const fr = field ? field.getBoundingClientRect() : { left: W * 0.55, top: H * 0.2, width: W * 0.4, height: H * 0.6 };
    const fx = fr.left + fr.width / 2, fy = fr.top + fr.height / 2;
    const fw = Math.max(80, fr.width), fh = Math.max(80, fr.height);
    const ringR = Math.min(fw, fh) * 0.42;
    const vx = sphere ? sphere.x : W * 0.55, vy = sphere ? sphere.y : H * 0.55;
    const sr = sphere ? Math.max(8, sphere.r) : 40;
    const unit = sr * (mobile ? 0.034 : 0.028); // an LED's size on the surface

    const kFound = smooth(seg(q, 0.14, 0.28));
    const kPath = easeInOut(seg(q, 0.3, 0.48));
    const kRing = easeInOut(seg(q, 0.56, 0.74));
    const kWarm = seg(q, 0.82, 0.92);
    const fadeOut = 1 - seg(q, 0.93, 1);
    const maxPx = Math.min(W, H) * (mobile ? 0.16 : 0.12);

    for (const pt of P) {
      // Pass particles keep flying through the hand-off.
      const pp = pt.pass ? p + e * 0.35 : p;
      const f = clamp01((pp - pt.t0) / pt.dur);
      if (f <= 0 || (pt.pass && f >= 1)) { pt.seen = false; continue; }
      const ef = pt.pass ? easeIn(f) : easeOut(f);
      let z = 1 - (1 - pt.zEnd) * ef;
      const m = 1 / z;
      // Perspective about the Sphere: the point leaves along its surface normal
      // and opens away from the centre as it approaches the lens.
      // Spread relative to the frame as well as the Sphere, so a small Sphere on a phone still fills it.
      const o = (m - 1) * Math.max(sr, Math.min(W, H) * 0.16);
      let x = vx + pt.u * sr * m + pt.n[0] * pt.lat * o * 0.6 + Math.cos(pt.th) * pt.open * o * 0.7;
      let y = vy + pt.v * sr * m + pt.n[1] * pt.lat * o * 0.6 + Math.sin(pt.th) * pt.open * o * (mobile ? 0.95 : 0.6) - o * 0.1;
      // Hovering light breathes a little.
      if (!pt.pass) {
        const hover = smooth(seg(f, 0.6, 1));
        x += Math.sin(time * 0.35 + pt.f * TAU) * 10 * hover;
        y += Math.cos(time * 0.3 + pt.g * TAU) * 8 * hover - e * H * 0.05;
        // As the question rises, the hover pulls into focus.
        z = mix(z, ZF, smooth(e) * 0.85);
      }

      let col = pt.col;
      let size = pt.size;
      // Each point brightens as it lifts off the surface, then settles.
      let alpha = Math.min(1, f / 0.05) * (pt.pass ? 0.9 : 0.72);
      if (pt.pass) alpha *= 1 - smooth(seg(f, 0.82, 1));
      if (!pt.pass && q > 0) {
        const j = pt.j;
        // Found: a single bright point in the field.
        const fa = pt.b * TAU, fd = Math.sqrt(pt.c) * Math.min(fw, fh) * 0.06;
        const kf = smooth(clamp01((kFound - pt.d * 0.25) / 0.75));
        x = mix(x, fx + Math.cos(fa) * fd, kf); y = mix(y, fy + Math.sin(fa) * fd, kf);
        // A path: one gentle line across the field that the light flows along.
        const pt2 = ((j / M) + time * 0.012) % 1;
        const kg = smooth(clamp01((kPath - pt.a * 0.3) / 0.7));
        const pw = fw * (mobile ? 0.96 : 0.9), ph = fh * (mobile ? 0.26 : 0.2);
        // A stream with some body: points spread across it, thicker in the middle.
        const across = (pt.f - 0.5) * (pt.c + 0.35) * (mobile ? 26 : 38) * Math.sin(Math.PI * (0.15 + pt2 * 0.7));
        x = mix(x, fx + (pt2 - 0.5) * pw, kg);
        y = mix(y, fy + Math.sin(pt2 * Math.PI * 1.6 - 0.5) * ph * 0.5 + across, kg);
        // A loop: the path closes into a ring that turns.
        const ra = (j / M) * TAU + q * 2.4 + time * 0.05;
        const rad = ringR * (1 + (pt.f - 0.5) * 0.06);
        const kr = smooth(clamp01((kRing - pt.g * 0.3) / 0.7));
        x = mix(x, fx + Math.cos(ra) * rad, kr); y = mix(y, fy + Math.sin(ra) * rad, kr);
        // Formations are in focus and even.
        const kForm = Math.max(kf, kg, kr);
        z = mix(z, ZF, kForm);
        size = mix(size, 1.05, kg);
        if (kg > 0.5 && kr < 0.5) col = j % 4 === 0 ? 'blush' : 'pink';
        // Many points share the line: keep it a glow, not a filament.
        alpha *= 1 - 0.5 * kg * (1 - kr);
        if (kWarm > 0) { col = j % 3 === 0 ? 'white' : 'accent'; alpha *= 1 + kWarm * 0.35; }
        alpha *= fadeOut;
      }
      alpha *= 0.62 + 0.38 * Math.sin(time * (1.1 + pt.a) + pt.b * 20) ** 2;
      if (alpha <= 0.01) { pt.seen = false; continue; }

      // Depth of field: blur grows with distance from the focal plane.
      const blur = Math.min(1.6, Math.abs(1 / z - 1 / ZF) * 0.22);
      const level = blur < 0.25 ? 0 : blur < 0.75 ? 1 : 2;
      const px = Math.min(maxPx, unit * size * (1 / z) * (1 + blur * 1.5) * 4.2);
      const energy = 1 / (1 + blur * blur * 2.4);
      ctx.globalAlpha = Math.min(1, alpha * energy);

      // Motion blur along the real movement since the last frame.
      const dx = pt.seen ? x - pt.px : 0, dy = pt.seen ? y - pt.py : 0;
      pt.px = x; pt.py = y; pt.seen = true;
      const len = Math.min(90, Math.hypot(dx, dy));
      const img = SPR[col][level];
      if (len > 1.5) {
        const c = dx / len, sn = dy / len;
        ctx.setTransform(dpr * c, dpr * sn, -dpr * sn, dpr * c, (x - dx / 2) * dpr, (y - dy / 2) * dpr);
        ctx.globalAlpha = Math.min(1, alpha * energy * Math.min(1, (px * 1.5) / (px + len)));
        ctx.drawImage(img, -(px + len) / 2, -px / 2, px + len, px);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else {
        ctx.drawImage(img, x - px / 2, y - px / 2, px, px);
      }
    }
    if (running) raf = requestAnimationFrame(frame);
  }

  const set = (next) => {
    s = { ...s, ...next };
    const visible = s.p > 0.41 || (s.e > 0 && s.q < 1);
    canvas.style.opacity = visible ? '1' : '0';
    if (visible && !running) { running = true; raf = requestAnimationFrame(frame); }
    if (!visible && running) {
      running = false; cancelAnimationFrame(raf);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const pt of P) pt.seen = false;
    }
  };

  return { set, resize, setPoints: assign, stop: () => { running = false; cancelAnimationFrame(raf); } };
}
