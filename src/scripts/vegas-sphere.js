// /vegas — the Sphere's screen.
//
// A canvas laid exactly over the Sphere in the skyline art and drawn as what it
// is: an LED display wrapped around a ball. Several thousand LEDs sit on a
// Fibonacci lattice; a custom artwork (two flowing magenta ribbons through a
// slow field of light, with sparkle) plays across them. Each LED dims and
// shrinks as the surface turns away (foreshortening and limb darkening), a soft
// key light gives the ball its volume, and a cheap two-pass bloom (downsample,
// upsample) lets the brightest light spill a little. The buildings in front of
// the Sphere stay in front: the screen fades out where they begin.
//
// Canvas 2D only (no WebGL), paused whenever the hero is off screen or the tab
// is hidden. Skipped entirely under reduced motion and on low-power devices;
// the picture's own Sphere remains.

const TAU = Math.PI * 2;
const clamp01 = (n) => Math.min(1, Math.max(0, n));

// Deep magenta → accent → pink-white.
const STOPS = [
  [0, [96, 6, 64]], [0.3, [222, 26, 138]], [0.6, [255, 48, 150]], [0.85, [255, 110, 190]], [1, [255, 196, 228]],
];
function colorAt(t) {
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (t - a) / (b - a);
      return ca.map((v, j) => Math.round(v + (cb[j] - v) * k));
    }
  }
  return STOPS[STOPS.length - 1][1];
}

function makeSprites(n, px) {
  return Array.from({ length: n }, (_, i) => {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const x = c.getContext('2d');
    const [r, g, b] = colorAt(i / (n - 1));
    const grd = x.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
    grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grd.addColorStop(0.45, `rgba(${r},${g},${b},0.8)`);
    grd.addColorStop(0.7, `rgba(${r},${g},${b},0.18)`);
    grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grd; x.fillRect(0, 0, px, px);
    return c;
  });
}

export function createSphere(canvas, anchor, { mobile = false, base = 0.34 } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const MARGIN = 1.9; // canvas size as a multiple of the Sphere's diameter (room for bloom)

  // LED lattice (unit sphere, viewed down +z; y up).
  const N = mobile ? 2800 : 5200;
  const leds = new Float32Array(N * 5); // x, y, z, lon, lat
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) * (2 / N);
    const r = Math.sqrt(1 - y * y);
    const th = i * golden;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    leds.set([x, y, z, Math.atan2(z, x), Math.asin(y)], i * 5);
  }
  const sparkle = Float32Array.from({ length: N }, (_, i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1);
  const sprites = makeSprites(18, 24);

  // Offscreen layers: the screen itself, and two bloom buffers.
  const body = document.createElement('canvas');
  const bodyCtx = body.getContext('2d');
  const bloomA = document.createElement('canvas');
  const bloomB = document.createElement('canvas');
  const bA = bloomA.getContext('2d'), bB = bloomB.getContext('2d');

  let size = 0; // backing store, px
  const allocate = (cssDiameter) => {
    // Re-allocate only in steps, as the camera brings the Sphere closer.
    const want = Math.min(1600, Math.ceil((cssDiameter * MARGIN * dpr) / 64) * 64);
    if (want === size || (want < size && want > size * 0.7)) return;
    size = want;
    canvas.width = canvas.height = body.width = body.height = size;
    bloomA.width = bloomA.height = Math.max(8, size >> 2);
    bloomB.width = bloomB.height = Math.max(4, size >> 3);
  };

  let energy = 0.85;
  let running = false, raf = 0, last = 0, t = 0;
  const screen = { x: 0, y: 0, r: 0 };

  function draw(now) {
    const dt = Math.min(64, now - (last || now)); last = now;
    t += dt * (0.6 + energy * 0.55);

    // Track the anchor exactly (camera, drift and entrance included).
    const host = canvas.offsetParent || canvas.parentElement;
    const hr = host.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    const cssD = ar.width;
    if (cssD < 2) { raf = requestAnimationFrame(draw); return; }
    allocate(cssD);
    const cssSize = cssD * MARGIN;
    screen.x = ar.left + ar.width / 2; screen.y = ar.top + ar.height / 2; screen.r = cssD / 2;
    const cx = screen.x - hr.left, cy = screen.y - hr.top;
    canvas.style.width = canvas.style.height = `${size / dpr}px`;
    canvas.style.transform = `translate3d(${(cx - cssSize / 2).toFixed(2)}px, ${(cy - cssSize / 2).toFixed(2)}px, 0) scale(${(cssSize / (size / dpr)).toFixed(4)})`;

    const S = size, C = S / 2, R = S / (2 * MARGIN);
    const b = bodyCtx;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.globalAlpha = 1;
    b.clearRect(0, 0, S, S);

    // The screen's dark glass, with a whisper of key light for volume.
    const glass = b.createRadialGradient(C - R * 0.35, C - R * 0.4, R * 0.1, C, C, R * 1.02);
    glass.addColorStop(0, 'rgba(40, 10, 40, 0.97)');
    glass.addColorStop(0.7, 'rgba(18, 4, 22, 0.97)');
    glass.addColorStop(1, 'rgba(8, 2, 12, 0.96)');
    b.fillStyle = glass;
    b.beginPath(); b.arc(C, C, R * 1.008, 0, TAU); b.fill();

    // LEDs, additively.
    b.globalCompositeOperation = 'lighter';
    const time = t * 0.001;
    const tilt = 0.12, ct = Math.cos(tilt), st = Math.sin(tilt);
    const dot = R * (mobile ? 0.032 : 0.026);
    const lx = -0.42, ly = 0.52, lz = 0.74; // key light, upper left
    for (let i = 0; i < N; i++) {
      const o = i * 5;
      const x = leds[o], y0 = leds[o + 1], z0 = leds[o + 2];
      // Slight downward view onto the ball.
      const y = y0 * ct - z0 * st, z = y0 * st + z0 * ct;
      if (z <= 0.02) continue;
      const lon = leds[o + 3], lat = leds[o + 4];
      // The artwork, in the screen's own coordinates.
      const u = lon - time * 0.16;
      // A slow field of light across the whole surface, so the ball always reads as lit.
      let f = 0.2 + 0.16 * (0.5 + 0.5 * Math.sin(lat * 2.2 + u * 0.8 + time * 0.3));
      const c1 = 0.22 + 0.24 * Math.sin(u * 1.6 + time * 0.9) + 0.07 * Math.sin(u * 3.4 - time * 1.4);
      const c2 = -0.3 + 0.2 * Math.sin(u * 1.25 - time * 0.7 + 2.1) + 0.06 * Math.sin(u * 4.1 + time * 1.1);
      const a1 = (lat - c1) / 0.12, a2 = (lat - c2) / 0.1;
      f += Math.exp(-a1 * a1) * 1.05 + Math.exp(-a2 * a2) * 0.78;
      f += 0.16 * (0.5 + 0.5 * Math.sin(u * 5 + lat * 7 - time * 2.2)) * (0.5 + 0.5 * Math.sin(lat * 4 + time * 0.8));
      const sp = sparkle[i];
      const tw = Math.sin(time * (1.4 + sp * 2.6) + sp * 40);
      if (tw > 0.95) f += (tw - 0.95) * 7 * (0.3 + sp);
      f *= energy;
      // Viewing angle and key light.
      const facing = Math.pow(z, 0.65);
      const lit = 0.8 + 0.3 * (x * lx + y * ly + z * lz);
      const v = clamp01(f * (0.22 + 0.78 * facing) * lit);
      if (v < 0.03) continue;
      const s = dot * (0.45 + 0.55 * facing) * (0.8 + v * 0.35);
      b.globalAlpha = Math.min(1, 0.35 + v);
      b.drawImage(sprites[Math.min(sprites.length - 1, (v * sprites.length) | 0)], C + x * R - s, C - y * R - s, s * 2, s * 2);
    }

    // A thin rim, as light catches the edge of the screen.
    b.globalAlpha = 0.8 * energy;
    b.globalCompositeOperation = 'lighter';
    const rim = b.createRadialGradient(C, C, R * 0.9, C, C, R * 1.02);
    rim.addColorStop(0, 'rgba(255, 60, 150, 0)');
    rim.addColorStop(0.85, 'rgba(255, 70, 160, 0.35)');
    rim.addColorStop(1, 'rgba(255, 70, 160, 0)');
    b.fillStyle = rim; b.beginPath(); b.arc(C, C, R * 1.02, 0, TAU); b.fill();

    // The buildings in front of the Sphere stay in front.
    b.globalAlpha = 1;
    b.globalCompositeOperation = 'destination-in';
    const cut = C + base * R;
    const occ = b.createLinearGradient(0, cut - R * 0.08, 0, cut + R * 0.015);
    occ.addColorStop(0, 'rgba(0,0,0,1)'); occ.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = occ; b.fillRect(0, 0, S, S);

    // Bloom: downsample twice, add back softly.
    bA.clearRect(0, 0, bloomA.width, bloomA.height);
    bA.drawImage(body, 0, 0, bloomA.width, bloomA.height);
    bB.clearRect(0, 0, bloomB.width, bloomB.height);
    bB.drawImage(bloomA, 0, 0, bloomB.width, bloomB.height);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, S, S);
    ctx.imageSmoothingEnabled = true;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.62 * energy;
    ctx.drawImage(bloomB, 0, 0, S, S);
    ctx.globalAlpha = 0.46 * energy;
    ctx.drawImage(bloomA, 0, 0, S, S);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(body, 0, 0);

    if (running) raf = requestAnimationFrame(draw);
  }

  const start = () => {
    if (running) return;
    running = true; last = 0;
    raf = requestAnimationFrame(draw);
    canvas.classList.add('is-on');
  };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  const setEnergy = (e) => { energy = e; };

  return { start, stop, setEnergy, screen };
}
