// /vegas — particles from the Sphere into "What happens after the technology is invented?"
//
// One fixed canvas, one set of particles, positioned entirely by scroll (so the
// sequence plays backwards when you scroll up) with a gentle time-based shimmer.
//
//   Hero 75–100%      light lifts off the Sphere's surface into the dark
//   Hand-off          the particles drift up the screen as the question rises
//   Question          scattered → found (a single point: "discover it")
//                     → ordered (a grid: "understand it, trust it")
//                     → a loop (a ring: "use it, and want to come back")
//                     → the ring warms to the accent: "That's where we come in."
//
// Formations are placed in the question's empty column ([data-field]), so the
// type always sits on clear black.

const TAU = Math.PI * 2;
const clamp01 = (n) => Math.min(1, Math.max(0, n));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) ** 3;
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

function sprite(rgb, px = 32) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.22, `rgba(${rgb},0.9)`);
  g.addColorStop(0.5, `rgba(${rgb},0.28)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, px, px);
  return c;
}

export function createParticles(canvas, { field, mobile = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const N = mobile ? 220 : 400;
  const R = rng(2027);
  const P = Array.from({ length: N }, (_, i) => ({
    i, a: R(), b: R(), c: R(), d: R(), e: R(), f: R(), g: R(),
    hue: R() < 0.72 ? 0 : R() < 0.6 ? 1 : 2, // accent, pink, blush
    size: 0.7 + R() ** 2 * 1.9,
  }));
  const SPR = [sprite('255,45,114'), sprite('255,120,190'), sprite('255,214,206'), sprite('255,255,255')];

  let W = 0, H = 0;
  const resize = () => {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  resize();

  // Grid layout for the "ordered" formation, fitted to the field.
  const gridFor = (fw, fh) => {
    const cols = Math.max(4, Math.round(Math.sqrt((N * fw) / fh)));
    const rows = Math.ceil(N / cols);
    const step = Math.min(fw / cols, fh / rows) * 0.86;
    return { cols, rows, step };
  };

  let s = { p: 0, e: 0, q: 0, sphere: null, visible: false };
  let running = false, raf = 0, t0 = performance.now();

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
    const grid = gridFor(fw * 0.82, fh * 0.82);
    const sx = sphere ? sphere.x : W * 0.6, sy = sphere ? sphere.y : H * 0.6, sr = sphere ? Math.max(6, sphere.r) : 30;

    // Formation weights across the question's scroll.
    const kFound = smooth(seg(q, 0.14, 0.28));
    const kGrid = easeInOut(seg(q, 0.3, 0.48));
    const kRing = easeInOut(seg(q, 0.56, 0.74));
    const kWarm = seg(q, 0.82, 0.92);
    const fadeOut = 1 - seg(q, 0.93, 1);

    for (const pt of P) {
      // 1 · Lift-off: born on the Sphere's visible face, released into the dark.
      const born = 0.74 + pt.a * 0.18;
      const age = clamp01((p - born) / 0.16);
      if (age <= 0 && e <= 0) continue;
      const ang = pt.b * TAU, rr = Math.sqrt(pt.c) * sr * 0.92;
      const spawnX = sx + Math.cos(ang) * rr, spawnY = sy - Math.abs(Math.sin(ang)) * rr * 0.85;
      const dir = -Math.PI / 2 + (pt.d - 0.5) * 2.6;
      const dist = sr * 1.3 + pt.e ** 1.6 * Math.min(W, H) * 0.62;
      const lift = easeOut(age);
      let x = spawnX + Math.cos(dir) * dist * lift + Math.sin(time * 0.6 + pt.f * 9) * 6 * lift;
      let y = spawnY + Math.sin(dir) * dist * lift - lift * lift * H * 0.05;

      // 2 · Hand-off: drift into an open scatter across the screen as the question rises.
      const scatterX = (0.06 + pt.f * 0.88) * W + Math.sin(time * 0.25 + pt.g * TAU) * 14;
      const scatterY = (0.08 + pt.g * 0.84) * H + Math.cos(time * 0.21 + pt.f * TAU) * 12 - e * 30;
      const ke = easeInOut(clamp01((e - pt.a * 0.25) / 0.75));
      x = mix(x, scatterX, ke); y = mix(y, scatterY, ke);

      // 3 · Found: a single bright point in the field.
      const fa = pt.b * TAU, fd = Math.sqrt(pt.c) * Math.min(fw, fh) * 0.06;
      const foundX = fx + Math.cos(fa) * fd, foundY = fy + Math.sin(fa) * fd;
      const kf = smooth(clamp01((kFound - pt.d * 0.25) / 0.75));
      x = mix(x, foundX, kf); y = mix(y, foundY, kf);

      // 4 · Ordered: a grid.
      const col = pt.i % grid.cols, row = (pt.i / grid.cols) | 0;
      const gx = fx + (col - (grid.cols - 1) / 2) * grid.step, gy = fy + (row - (grid.rows - 1) / 2) * grid.step;
      const kg = smooth(clamp01((kGrid - pt.e * 0.3) / 0.7));
      x = mix(x, gx, kg); y = mix(y, gy, kg);

      // 5 · A loop: the grid unrolls into a ring that turns.
      const ra = (pt.i / N) * TAU + q * 2.4 + time * 0.05;
      const rad = ringR * (1 + (pt.f - 0.5) * 0.06);
      const kr = smooth(clamp01((kRing - pt.g * 0.3) / 0.7));
      x = mix(x, fx + Math.cos(ra) * rad, kr); y = mix(y, fy + Math.sin(ra) * rad, kr);

      // Alpha and size by stage.
      let alpha = age > 0 ? Math.min(1, age * 3) : 1;
      alpha *= 0.55 + 0.45 * Math.sin(time * (1.1 + pt.a) + pt.b * 20) ** 2;
      alpha *= fadeOut;
      let size = pt.size * (1 + kf * (1 - kg) * 0.6) * (1 - kg * 0.25 + kr * 0.15);
      // In the grid, particles become quieter and more uniform; the loop brings the accent back.
      let sprIdx = kg > 0.5 && kr < 0.5 ? 2 : pt.hue;
      if (kWarm > 0) { sprIdx = pt.i % 3 === 0 ? 3 : 0; alpha *= 1 + kWarm * 0.4; }
      if (alpha <= 0.01) continue;
      const px = size * (mobile ? 5 : 6);
      ctx.globalAlpha = Math.min(1, alpha);
      // While light is lifting off the Sphere it streaks along its path.
      const streak = age > 0 && age < 1 && ke < 0.5 ? (1 - lift) * 5 * (1 - ke * 2) : 0;
      if (streak > 0.15) {
        const vx = Math.cos(dir), vy = Math.sin(dir);
        ctx.setTransform(dpr * vx, dpr * vy, -dpr * vy, dpr * vx, x * dpr, y * dpr);
        ctx.drawImage(SPR[sprIdx], -px * (0.5 + streak), -px / 2, px * (1 + streak), px);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else {
        ctx.drawImage(SPR[sprIdx], x - px / 2, y - px / 2, px, px);
      }
    }
    if (running) raf = requestAnimationFrame(frame);
  }

  const set = (next) => {
    s = { ...s, ...next };
    const visible = s.p > 0.72 || (s.e > 0 && s.q < 1);
    canvas.style.opacity = visible ? '1' : '0';
    if (visible && !running) { running = true; raf = requestAnimationFrame(frame); }
    if (!visible && running) { running = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  };

  return { set, resize, stop: () => { running = false; cancelAnimationFrame(raf); } };
}
