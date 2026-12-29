// /vegas — the Sphere's light.
//
// The approved art's Sphere stays exactly as painted: its brightness, rich
// magenta and photographic texture. This canvas only adds light on top of it
// (screen blend), taken from the art itself:
//
//   · flow     the art's own magenta ribbons, lit by soft bands of light that
//              travel along them, so the screen's energy moves the way the
//              painting already suggests
//   · sparkle  the art's individual LED points glint now and then
//   · halo     a restrained bloom around the ball that grows as you approach
//
// It also reads the art's illuminated points (the brightest pixels on the
// Sphere's surface, inside its matte), which vegas-particles.js uses as the
// exact places light separates from the surface.
//
// Canvas 2D only, paused whenever the hero is off screen or the tab is hidden.
// Skipped under reduced motion and on low-power devices; the art's Sphere remains.

const clamp01 = (n) => Math.min(1, Math.max(0, n));

function sprite(px, rgb) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.25, `rgba(${rgb},0.75)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, px, px);
  return c;
}

const loadImage = (src) => new Promise((resolve, reject) => {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => resolve(im);
  im.onerror = reject;
  im.src = src;
});

// Reads the Sphere out of the art: its ribbons (as a light map) and its LED points.
async function readArt(img, geo, CS) {
  if (!img.complete || !img.naturalWidth) await new Promise((r) => img.addEventListener('load', r, { once: true }));
  // A srcset image reports density-corrected dimensions, but drawing reads the
  // file's own pixels: load the chosen file plainly (it is already cached).
  const [file, matte] = await Promise.all([loadImage(img.currentSrc || img.src), loadImage(geo.matte).catch(() => null)]);
  const nw = file.naturalWidth, nh = file.naturalHeight;
  const cx = geo.x * nw, cy = geo.y * nh, r = (geo.d * nw) / 2;
  const art = document.createElement('canvas');
  art.width = art.height = CS;
  const a = art.getContext('2d', { willReadFrequently: true });
  a.drawImage(file, cx - r, cy - r, 2 * r, 2 * r, 0, 0, CS, CS);
  if (matte) { a.globalCompositeOperation = 'destination-in'; a.drawImage(matte, 0, 0, CS, CS); a.globalCompositeOperation = 'source-over'; }

  const ribbon = document.createElement('canvas');
  ribbon.width = ribbon.height = CS;
  const points = [];
  let hasFlow = false;
  try {
    const src = a.getImageData(0, 0, CS, CS);
    const d = src.data;
    const out = new ImageData(CS, CS);
    const o = out.data;
    const L = new Float32Array(CS * CS);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) {
      const R = d[i], G = d[i + 1], B = d[i + 2], A = d[i + 3] / 255;
      L[j] = Math.max(R, G, B) * A;
      // The ribbons: bright, saturated magenta, in their own colour.
      const magenta = R > G * 1.7 && B > G * 1.2 ? 1 : 0.35;
      const v = clamp01((R - 96) / 150) * magenta * A;
      o[i] = R; o[i + 1] = G; o[i + 2] = B;
      o[i + 3] = Math.round(255 * v * v * (3 - 2 * v));
    }
    ribbon.getContext('2d').putImageData(out, 0, 0);
    hasFlow = true;
    // LED points: local maxima above a threshold.
    for (let y = 2; y < CS - 2; y++) {
      for (let x = 2; x < CS - 2; x++) {
        const j = y * CS + x, v = L[j];
        if (v < 150) continue;
        if (v < L[j - 1] || v < L[j + 1] || v < L[j - CS] || v < L[j + CS] || v < L[j - CS - 1] || v < L[j + CS + 1]) continue;
        const i = j * 4;
        points.push({ u: ((x + 0.5) / CS) * 2 - 1, v: ((y + 0.5) / CS) * 2 - 1, b: v / 255, c: [d[i], d[i + 1], d[i + 2]] });
      }
    }
  } catch {
    /* Pixels unreadable: no flow map; points fall back to the lattice below. */
  }
  if (points.length < 60) {
    // Fallback: a Fibonacci lattice over the visible face, above the occluding buildings.
    const n = 500, golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const rr = Math.sqrt((i + 0.5) / n), th = i * golden;
      const u = Math.cos(th) * rr, v = Math.sin(th) * rr;
      if (v < geo.base) points.push({ u, v, b: 0.7, c: [255, 90, 180] });
    }
  }
  points.sort((p, q) => q.b - p.b);
  return { ribbon, points: points.slice(0, 1400), hasFlow };
}

export function createSphere(canvas, anchor, { mobile = false, geo, img } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !geo || !img) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const MARGIN = 1.8; // canvas size as a multiple of the Sphere's diameter (room for the halo)
  const CS = 256;

  let art = null;
  const glint = sprite(32, '255,226,240');
  const flow = document.createElement('canvas');
  flow.width = flow.height = CS;
  const fx = flow.getContext('2d');
  const soft = document.createElement('canvas');
  soft.width = soft.height = CS / 4;
  const sx = soft.getContext('2d');

  let size = 0;
  const allocate = (cssDiameter) => {
    const want = Math.min(1400, Math.ceil((cssDiameter * MARGIN * dpr) / 64) * 64);
    if (want === size || (want < size && want > size * 0.7)) return;
    size = want;
    canvas.width = canvas.height = size;
  };

  let energy = 0.85;
  let running = false, raf = 0, last = 0, t = 0;
  const screen = { x: 0, y: 0, r: 0 };

  function draw(now) {
    const dt = Math.min(64, now - (last || now)); last = now;
    t += dt * 0.001;
    const host = canvas.offsetParent || canvas.parentElement;
    const hr = host.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    const cssD = ar.width;
    if (cssD < 2 || !art) { if (running) raf = requestAnimationFrame(draw); return; }
    allocate(cssD);
    const cssSize = cssD * MARGIN;
    screen.x = ar.left + ar.width / 2; screen.y = ar.top + ar.height / 2; screen.r = cssD / 2;
    const cx = screen.x - hr.left, cy = screen.y - hr.top;
    canvas.style.width = canvas.style.height = `${size / dpr}px`;
    canvas.style.transform = `translate3d(${(cx - cssSize / 2).toFixed(2)}px, ${(cy - cssSize / 2).toFixed(2)}px, 0) scale(${(cssSize / (size / dpr)).toFixed(4)})`;

    const S = size, C = S / 2, R = S / (2 * MARGIN);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, S, S);
    ctx.globalCompositeOperation = 'lighter';

    // Halo: a restrained bloom, cut where the buildings in front begin.
    const halo = ctx.createRadialGradient(C, C, R * 0.92, C, C, R * 1.75);
    halo.addColorStop(0, `rgba(255, 46, 150, ${(0.2 * energy).toFixed(3)})`);
    halo.addColorStop(0.35, `rgba(255, 46, 150, ${(0.07 * energy).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255, 46, 150, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, S, C + geo.base * R);

    if (art.hasFlow) {
      // Flow: bands of light travel along the art's own ribbons.
      fx.globalCompositeOperation = 'source-over';
      fx.clearRect(0, 0, CS, CS);
      fx.drawImage(art.ribbon, 0, 0);
      fx.globalCompositeOperation = 'source-in';
      const band = fx.createLinearGradient(0, CS * 0.15, CS, CS * 0.85);
      const ph = (t * 0.085) % 1;
      const peaks = [0, 1, 2].map((i) => (ph + i / 3) % 1).sort((a, b) => a - b);
      band.addColorStop(0, 'rgba(255,255,255,0)');
      for (const c of peaks) {
        band.addColorStop(Math.max(0, c - 0.09), 'rgba(255,255,255,0)');
        band.addColorStop(c, 'rgba(255,255,255,1)');
        band.addColorStop(Math.min(1, c + 0.09), 'rgba(255,255,255,0)');
      }
      fx.fillStyle = band; fx.fillRect(0, 0, CS, CS);
      // A low shimmer across the whole ribbon, so it never looks static.
      fx.globalCompositeOperation = 'destination-over';
      fx.globalAlpha = 0.28 + 0.1 * Math.sin(t * 0.7);
      fx.drawImage(art.ribbon, 0, 0);
      fx.globalAlpha = 1;
      sx.clearRect(0, 0, soft.width, soft.height);
      sx.drawImage(flow, 0, 0, soft.width, soft.height);
      ctx.globalAlpha = 0.34 * energy;
      ctx.drawImage(soft, C - R, C - R, 2 * R, 2 * R);
      ctx.globalAlpha = 0.42 * energy;
      ctx.drawImage(flow, C - R, C - R, 2 * R, 2 * R);
    }

    // Sparkle: a few of the art's LED points glint.
    const pts = art.points;
    const g = R * (mobile ? 0.085 : 0.07);
    for (let i = 0; i < pts.length; i += 3) {
      const p = pts[i];
      const w = Math.sin(t * (0.9 + (i % 7) * 0.23) + i * 1.7);
      if (w < 0.93) continue;
      ctx.globalAlpha = clamp01((w - 0.93) / 0.07) * 0.9 * energy;
      ctx.drawImage(glint, C + p.u * R - g, C + p.v * R - g, g * 2, g * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (running) raf = requestAnimationFrame(draw);
  }

  const api = {
    screen,
    points: null,
    start() {
      if (running) return;
      running = true; last = 0;
      raf = requestAnimationFrame(draw);
      canvas.classList.add('is-on');
    },
    stop() { running = false; cancelAnimationFrame(raf); },
    setEnergy(e) { energy = e; },
  };
  api.ready = readArt(img, geo, CS).then((r) => { art = r; api.points = r.points; return r; }).catch(() => null);
  return api;
}
