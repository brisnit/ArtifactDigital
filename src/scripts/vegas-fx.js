// /vegas — refined button interaction (precise pointers only).
//
// A restrained magnetic pull: within a short distance of the button, it eases
// toward the cursor on a damped spring (no snapping), the label leads a little
// further than the shell, and a soft light follows the pointer across the
// surface. Keyboard focus and touch are untouched.

const MAX_X = 9, MAX_Y = 6, LABEL = 0.55, REACH = 28;

export function initMagnetic(buttons) {
  const items = buttons.map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, active: false }));
  let raf = 0;

  const step = () => {
    let moving = false;
    for (const it of items) {
      // Critically damped-ish spring.
      it.vx = (it.vx + (it.tx - it.x) * 0.16) * 0.74;
      it.vy = (it.vy + (it.ty - it.y) * 0.16) * 0.74;
      it.x += it.vx; it.y += it.vy;
      if (Math.abs(it.tx - it.x) + Math.abs(it.ty - it.y) + Math.abs(it.vx) + Math.abs(it.vy) > 0.02) moving = true;
      const s = it.el.style;
      s.setProperty('--mx', `${it.x.toFixed(2)}px`);
      s.setProperty('--my', `${it.y.toFixed(2)}px`);
      s.setProperty('--ix', `${(it.x * LABEL).toFixed(2)}px`);
      s.setProperty('--iy', `${(it.y * LABEL).toFixed(2)}px`);
    }
    raf = moving ? requestAnimationFrame(step) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      const inside = e.clientX > r.left - REACH && e.clientX < r.right + REACH && e.clientY > r.top - REACH && e.clientY < r.bottom + REACH;
      if (inside) {
        const nx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2 + REACH);
        const ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2 + REACH);
        it.tx = Math.max(-1, Math.min(1, nx)) * MAX_X;
        it.ty = Math.max(-1, Math.min(1, ny)) * MAX_Y;
        it.el.style.setProperty('--lx', `${(e.clientX - r.left).toFixed(0)}px`);
        it.el.style.setProperty('--ly', `${(e.clientY - r.top).toFixed(0)}px`);
        it.active = true;
      } else if (it.active) {
        it.tx = 0; it.ty = 0; it.active = false;
      }
    }
    kick();
  }, { passive: true });
  document.addEventListener('pointerleave', () => { items.forEach((it) => { it.tx = 0; it.ty = 0; it.active = false; }); kick(); });
}
