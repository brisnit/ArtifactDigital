// /vegas — the arrival's camera.
//
// The hero is pinned for 140vh of scroll (90vh on phones). Across that distance
// a camera travels toward the Sphere. Each depth layer of the skyline scales
// about the Sphere by z / (z − travel), where z is its distance (data-z): the
// desert floor rushes toward and past the viewer, the Strip approaches, and the
// sky and mountains stay distant. Layers only translate and scale uniformly, so
// buildings never stretch or warp.
//
//   0–20%    the complete composition; headline and CTA in place
//   20–45%   the headline lifts away, the foreground starts to pass, the city nears
//   45–75%   the journey toward the Strip; the camera settles on the Sphere
//   75–100%  night closes in around the Sphere (vegas-particles.js takes over)
//
// Native scrolling throughout: this only reads the scroll position.

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const seg = (p, a, b) => clamp01((p - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) ** 3;

// Monotone cubic through key points: travel accelerates and settles without
// stopping at stage boundaries.
function monotone(xs, ys) {
  const n = xs.length;
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

export function createCamera(hero) {
  const sky = hero.querySelector('[data-sky="hero"]');
  if (!sky) return null;
  const stage = sky.querySelector('.v-sky__stage');
  const anchor = sky.querySelector('.v-sky__sphere');
  const iris = sky.querySelector('[data-iris]');
  const head = hero.querySelector('[data-hero-head]');
  const base = hero.querySelector('[data-hero-base]');
  const cue = hero.querySelector('[data-hero-cue]');
  const layers = Array.from(sky.querySelectorAll('.v-sky__layer')).map((el) => ({ el, id: el.dataset.layer, z: parseFloat(el.dataset.z) || 10 }));
  const city = layers.find((l) => l.id === 'city') || layers[layers.length - 1];

  // The city's scale at each stage boundary, converted to camera travel.
  const cityScale = [1, 1.03, 1.22, 1.95, 2.12];
  const travel = monotone([0, 0.2, 0.45, 0.75, 1], cityScale.map((s) => city.z * (1 - 1 / s)));

  let g = null; // geometry at rest, in pin pixels
  const measure = () => {
    const vw = sky.clientWidth, vh = sky.clientHeight;
    const sw = stage.offsetWidth, sh = stage.offsetHeight, sl = stage.offsetLeft, st = stage.offsetTop;
    const ox = sl + anchor.offsetLeft, oy = st + anchor.offsetTop;
    const portrait = vh > vw;
    g = {
      vw, vh, ox, oy, d: anchor.offsetWidth,
      box: { l: sl, t: st, r: sl + sw, b: st + sh },
      // Where the camera settles the Sphere on screen.
      tx: vw * (portrait ? 0.5 : 0.55), ty: vh * (portrait ? 0.5 : 0.54),
    };
  };
  measure();

  // The smallest scale at which a layer still covers the frame after panning.
  const cover = (pan) => {
    const { box, ox, oy, vw } = g;
    let s = 1;
    if (ox > box.l) s = Math.max(s, (ox + pan.x) / (ox - box.l));
    if (box.r > ox) s = Math.max(s, (vw - ox - pan.x) / (box.r - ox));
    if (oy > box.t) s = Math.max(s, (oy + pan.y) / (oy - box.t));
    return s;
  };

  let pointer = { x: 0, y: 0 };
  const setPointer = (x, y) => { pointer = { x, y }; };

  const state = { p: 0, sphere: { x: 0, y: 0, r: 0 }, energy: 0 };

  function update(p) {
    if (!g) measure();
    const d = travel(p);
    const k = smooth(seg(p, 0.22, 0.8));
    const pan = { x: (g.tx - g.ox) * k, y: (g.ty - g.oy) * k };
    const minS = cover(pan);
    for (const l of layers) {
      let s = l.z / Math.max(0.05, l.z - d);
      if (l.id !== 'ground') s = Math.max(s, minS);
      // Pointer depth (desktop only): near layers shift a little more.
      const pd = 9 / l.z;
      const x = pan.x - pointer.x * pd * 6, y = pan.y - pointer.y * pd * 3.5;
      l.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      if (l.id === 'ground') {
        // The desert floor passes the viewer: gone before it would reach the lens.
        const fade = 1 - seg(s, 2.1, 3.1);
        l.el.style.opacity = fade.toFixed(3);
        l.el.style.visibility = fade <= 0.001 ? 'hidden' : '';
      }
    }
    const sCity = city.z / Math.max(0.05, city.z - d);

    // The headline lifts away on its own; the copy and actions sink with the desert.
    if (head) {
      const up = easeOut(seg(p, 0.2, 0.45));
      const o = 1 - smooth(seg(p, 0.2, 0.34));
      head.style.transform = `translate3d(0, ${(-(seg(p, 0, 0.2) * 1.2 + up * 10) * g.vh / 100).toFixed(1)}px, 0)`;
      head.style.opacity = o.toFixed(3);
      head.style.visibility = o <= 0.001 ? 'hidden' : '';
    }
    if (base) {
      const o = 1 - smooth(seg(p, 0.18, 0.34));
      base.style.transform = `translate3d(0, ${(easeOut(seg(p, 0.17, 0.42)) * 12 * g.vh / 100).toFixed(1)}px, 0)`;
      base.style.opacity = o.toFixed(3);
      base.style.visibility = o <= 0.001 ? 'hidden' : '';
    }
    if (cue) cue.style.opacity = (1 - seg(p, 0, 0.07)).toFixed(3);

    // Night closes in around the Sphere.
    const sx = g.ox + pan.x, sy = g.oy + pan.y;
    if (iris) {
      const ik = seg(p, 0.7, 1);
      iris.style.opacity = smooth(seg(p, 0.68, 0.88)).toFixed(3);
      iris.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${(3.4 - smooth(ik) * 2.6).toFixed(3)})`;
    }

    state.p = p;
    state.sphere = { x: sx, y: sy, r: (g.d / 2) * sCity };
    state.energy = 0.82 + seg(p, 0.4, 0.75) * 0.18 + seg(p, 0.75, 0.95) * 0.35;
    return state;
  }

  return { update, measure, setPointer, state };
}
