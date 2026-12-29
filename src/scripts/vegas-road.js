// /vegas — traffic on the desert road.
//
// A handful of cars on the road the art already paints across the desert:
// headlights coming toward you in one lane, taillights heading for the Strip in
// the other. Drawn in the art's own coordinates on a canvas inside the desert
// layer, so the lights travel with the foreground as the camera passes it.
// Restrained on purpose: a few cars, small lights, a faint pool on the asphalt.
//
// Perspective: each car moves at a steady speed in the world; on screen it
// crawls near the horizon and speeds up and grows as it nears the viewer.

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const smooth = (t) => t * t * (3 - 2 * t);

function glow(rgb, px = 32) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.18, `rgba(${rgb},0.85)`);
  g.addColorStop(0.45, `rgba(${rgb},0.18)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, px, px);
  return c;
}

export function createRoad(canvas, { road, half, mobile = false } = {}) {
  const ctx = canvas.getContext('2d');
  const layer = canvas.parentElement;
  if (!ctx || !layer || !road || road.length < 2) return null;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const HEAD = glow('255,238,214'), TAIL = glow('255,52,44'), POOL = glow('255,226,190', 64);

  // The canvas covers the road's bounding box (in the art's fractions) plus a margin.
  const xs = road.map((p) => p[0]), ys = road.map((p) => p[1]);
  const box = {
    l: Math.max(0, Math.min(...xs) - half * 1.4), r: Math.min(1, Math.max(...xs) + half * 1.4),
    t: Math.max(0, Math.min(...ys) - 0.01), b: Math.min(1, Math.max(...ys) + 0.01),
  };
  Object.assign(canvas.style, {
    left: `${box.l * 100}%`, top: `${box.t * 100}%`, width: `${(box.r - box.l) * 100}%`, height: `${(box.b - box.t) * 100}%`,
  });
  const yH = ys[0] - 0.012; // just above where the road meets the city lights

  let LW = 0, LH = 0, path = null;
  const resize = () => {
    LW = layer.offsetWidth; LH = layer.offsetHeight;
    const w = Math.max(2, Math.round(LW * (box.r - box.l) * dpr)), h = Math.max(2, Math.round(LH * (box.b - box.t) * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // Path in canvas pixels, with cumulative length.
    const pts = road.map(([x, y]) => [(x - box.l) * LW * dpr, (y - box.t) * LH * dpr, y]);
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    path = { pts, len, total: len[len.length - 1] };
  };
  resize();

  // A point at fraction s of the path's length: position, direction, depth (0 far … 1 near).
  const at = (s) => {
    const L = clamp01(s) * path.total;
    let i = 1;
    while (i < path.len.length - 1 && path.len[i] < L) i++;
    const a = path.pts[i - 1], b = path.pts[i];
    const k = (L - path.len[i - 1]) / Math.max(1e-6, path.len[i] - path.len[i - 1]);
    const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, fy = a[2] + (b[2] - a[2]) * k;
    const dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1;
    return { x, y, tx: dx / dl, ty: dy / dl, depth: clamp01((fy - yH) / (1 - yH)) };
  };

  // Oncoming cars in the left lane (as seen from here), cars heading away in the right.
  const cars = (mobile
    ? [{ dir: 1, period: 13, phase: 0.1 }, { dir: 1, period: 13, phase: 0.62 }, { dir: -1, period: 16, phase: 0.35 }]
    : [{ dir: 1, period: 12, phase: 0.05 }, { dir: 1, period: 12, phase: 0.42 }, { dir: 1, period: 12, phase: 0.78 },
       { dir: -1, period: 15, phase: 0.2 }, { dir: -1, period: 15, phase: 0.7 }]);

  let running = false, raf = 0;
  const t0 = performance.now();
  function frame(now) {
    const time = (now - t0) / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    const laneMax = half * LW * dpr; // half the road's width at the viewer's end
    for (const car of cars) {
      let w = (time / car.period + car.phase) % 1; // steady speed in the world
      if (car.dir < 0) w = 1 - w;
      const s = w ** 2.3; // perspective: slow near the horizon, fast near the viewer
      const p = at(s);
      const roadHalf = laneMax * (0.04 + 0.96 * p.depth);
      const lane = roadHalf * 0.5 * (car.dir > 0 ? -1 : 1);
      const nx = -p.ty, ny = p.tx; // the road's normal
      const cx = p.x + nx * lane, cy = p.y + ny * lane;
      const gap = roadHalf * 0.36;
      const size = Math.max(1.6 * dpr, roadHalf * (car.dir > 0 ? 0.5 : 0.36));
      const alpha = smooth(clamp01(s / 0.05)) * (car.dir > 0 ? 0.85 : 0.75);
      if (car.dir > 0) {
        // A faint pool of light on the asphalt ahead of the car.
        ctx.globalAlpha = alpha * 0.16;
        const pl = roadHalf * 1.3;
        ctx.drawImage(POOL, cx + p.tx * pl * 0.7 - pl / 2, cy + p.ty * pl * 0.7 - pl / 2, pl, pl);
      }
      ctx.globalAlpha = alpha;
      const img = car.dir > 0 ? HEAD : TAIL;
      for (const side of [-1, 1]) {
        ctx.drawImage(img, cx + nx * gap * side * 0.5 - size / 2, cy + ny * gap * side * 0.5 - size / 2, size, size);
      }
    }
    ctx.globalAlpha = 1;
    if (running) raf = requestAnimationFrame(frame);
  }

  return {
    resize,
    start() { if (running) return; running = true; canvas.classList.add('is-on'); raf = requestAnimationFrame(frame); },
    stop() { running = false; cancelAnimationFrame(raf); },
  };
}
