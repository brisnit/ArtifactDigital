// /vegas — behaviour. Bundled only on this page.
//
// One requestAnimationFrame loop turns scroll position into transforms and
// opacity (and CSS custom properties: --qe, --b, --gx, --dawn, --deep, --page). No animation
// library and no scroll hijacking: native scrolling stays native, which keeps
// mobile Safari smooth and leaves the visitor in control. The choreography's
// progress follows the scroll position through a light critical damping
// (~75 ms), so a quick thumb flick or a wheel notch reads as a deliberate move
// rather than a jump; the page itself scrolls exactly as the visitor scrolls.
//
// Analytics: window.adEvent (defined in BaseLayout when Vercel Analytics is on)
// receives only categories — never anything a visitor typed.

import { createCamera } from './vegas-camera.js';
import { createSphere } from './vegas-sphere.js';
import { createParticles } from './vegas-particles.js';
import { createRoad } from './vegas-road.js';
import { initMagnetic } from './vegas-fx.js';

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const track = (name, data) => { try { window.adEvent && window.adEvent(name, data); } catch {} };
const campaignState = () => root.getAttribute('data-campaign') || 'during';

// ---------------------------------------------------------------------------
// Attribution: first touch per session. Categories only.
// ---------------------------------------------------------------------------
const attribution = (() => {
  const KEY = 'vegas_attr';
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  const q = new URLSearchParams(location.search);
  const clean = (v) => (v || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);
  let ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch {}
  if (ref === location.hostname.replace(/^www\./, '')) ref = '';
  const a = {
    source: clean(q.get('src') || q.get('utm_source')) || (ref ? clean(ref) : 'direct'),
    medium: clean(q.get('utm_medium')),
    campaign: clean(q.get('utm_campaign')) || 'ces-2027',
    content: clean(q.get('utm_content')),
  };
  try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch {}
  return a;
})();

// ---------------------------------------------------------------------------
// Scroll-driven choreography: the arrival's camera (vegas-camera.js), the
// Sphere's screen (vegas-sphere.js), and the particles that carry into the
// question (vegas-particles.js). Everything reads the scroll position; nothing
// takes over scrolling.
// ---------------------------------------------------------------------------
const hero = $('[data-scrub="hero"]');
const question = $('[data-scrub="question"]');
const britt = $('[data-scrub="britt"]');
const invite = $('[data-scrub="invite"]');
const capsSection = $('[data-caps]');
const glass = $('[data-glass]');
const bar = $('[data-bar]');
const opener = $('.v-question__opener');
const beats = $$('.v-beat');
const qClose = $('.v-question__close');
const anchor = hero && $('.v-sky__sphere', hero);

if (reduceMotion) root.classList.add('no-scrub');

// Canvas work is skipped on low-power devices and when data saving is on.
const lowPower = (() => {
  const c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return true;
  if ((navigator.hardwareConcurrency || 8) <= 2) return true;
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return true;
  return false;
})();
const portrait = () => window.innerHeight > window.innerWidth;

const camera = !reduceMotion && hero ? createCamera(hero) : null;

// The Sphere's and the road's geometry for this orientation.
let geo = null;
try { const d = JSON.parse(anchor.dataset.sphere); geo = portrait() ? d.m : d.d; } catch {}
const small = () => portrait() || window.innerWidth < 760;

let sphere = null;
const screenEl = hero && $('[data-sphere-screen]', hero);
const stripImg = hero && $('img[data-art="strip"]', hero);
if (camera && screenEl && anchor && geo && stripImg && !lowPower) {
  sphere = createSphere(screenEl, anchor, { mobile: small(), geo, img: stripImg });
}

let particles = null;
const particlesEl = question && $('[data-particles]', question);
if (camera && particlesEl && !lowPower) {
  particles = createParticles(particlesEl, { field: $('[data-field]', question), mobile: window.innerWidth < 760 });
  // Light separates from the art's own illuminated points.
  if (sphere) sphere.ready.then((r) => { if (r && r.points) particles.setPoints(r.points); });
}

let road = null;
const roadEl = hero && $('[data-road]', hero);
if (camera && roadEl && geo && !lowPower) road = createRoad(roadEl, { road: geo.road, half: geo.roadHalf, mobile: small() });

let vh = window.innerHeight;
let ticking = false;
let sent75 = false;
const clamp01 = (n) => Math.min(1, Math.max(0, n));

function progressThrough(el, mode) {
  const r = el.getBoundingClientRect();
  if (mode === 'pinned') return clamp01(-r.top / Math.max(1, r.height - vh)); // 0 at top, 1 when pin releases
  return clamp01((vh - r.top) / (r.height + vh)); // 0 entering, 1 leaving
}

// Damped progress: what the choreography shows, following what the scroll says.
const shown = { p: -1, e: 0, q: 0 };
let lastT = 0;
const TAU_MS = 75;

let heroOnScreen = true;
function frame(now = performance.now()) {
  ticking = false;
  const docH = document.documentElement.scrollHeight - vh;
  const page = clamp01(window.scrollY / Math.max(1, docH));
  root.style.setProperty('--page', page.toFixed(4));
  if (bar) bar.style.setProperty('--bar-bg', window.scrollY > vh * 0.6 ? '1' : '0');
  if (!sent75 && page >= 0.75) { sent75 = true; track('vegas_scroll_75'); }
  if (reduceMotion) return;

  // Targets from the scroll position.
  let tp = 0, te = 0, tq = 0, hr = null;
  if (hero) { tp = progressThrough(hero, 'pinned'); hr = hero.getBoundingClientRect(); }
  if (question && hero) {
    const qr = question.getBoundingClientRect();
    // The question overlaps the hero's tail: 0 as the hero releases, 1 as the question pins.
    const overlap = Math.max(0, hr.bottom - qr.top);
    const startTop = Math.max(1, vh - overlap);
    te = tp < 1 ? 0 : clamp01(1 - qr.top / startTop);
    tq = progressThrough(question, 'pinned');
  }
  // Follow them, critically damped (the very first frame starts on target).
  const dt = lastT ? Math.min(80, now - lastT) : 16;
  lastT = now;
  const k = 1 - Math.exp(-dt / TAU_MS);
  if (shown.p < 0) { shown.p = tp; shown.e = te; shown.q = tq; }
  shown.p += (tp - shown.p) * k; shown.e += (te - shown.e) * k; shown.q += (tq - shown.q) * k;
  const far = Math.abs(tp - shown.p) + Math.abs(te - shown.e) + Math.abs(tq - shown.q);
  if (far < 0.0004) { shown.p = tp; shown.e = te; shown.q = tq; }
  const p = shown.p, e = shown.e, q = shown.q;

  let cam = null;
  if (camera && heroOnScreen) cam = camera.update(p);
  if (sphere && cam) sphere.setEnergy(cam.energy);
  if (question && hero) {
    question.style.setProperty('--qe', (p < 1 ? 0 : e).toFixed(4));

    // The story lands one line at a time.
    if (opener) opener.classList.toggle('is-shown', q > 0.06);
    const step = (q - 0.16) / 0.62;
    const now2 = Math.floor(step * beats.length + 0.0001);
    beats.forEach((b, i) => {
      b.classList.toggle('is-shown', step >= 0 && i <= now2);
      b.classList.toggle('is-now', step >= 0 && i === Math.min(now2, beats.length - 1) && q < 0.84);
    });
    if (qClose) qClose.classList.toggle('is-shown', q > 0.82);

    if (particles) {
      // The Sphere's position on screen (camera and drift included). Once the
      // hero releases, its light stays with the viewer instead of scrolling away.
      const ar = anchor ? anchor.getBoundingClientRect() : null;
      const held = Math.max(0, vh - hr.bottom);
      const sp = ar ? { x: ar.left + ar.width / 2, y: ar.top + ar.height / 2 + held, r: ar.width / 2 } : null;
      particles.set({ p, e, q, sphere: sp });
    }
  }
  if (britt) britt.style.setProperty('--b', progressThrough(britt).toFixed(4));
  // The reflection crosses the glass as the capabilities pass.
  if (glass && capsSection) glass.style.setProperty('--gx', progressThrough(capsSection).toFixed(4));
  if (invite) {
    // Sunrise: the sun clears the ranges as the opening composition fills the
    // screen; then the morning deepens behind the note as it comes up.
    const ir = invite.getBoundingClientRect();
    const arrive = clamp01(1 - ir.top / vh);
    invite.style.setProperty('--dawn', (arrive * arrive * (3 - 2 * arrive)).toFixed(4));
    invite.style.setProperty('--deep', clamp01((-ir.top - vh * 0.3) / (vh * 0.5)).toFixed(4));
  }

  // Keep following until the choreography has caught up with the scroll.
  if (far >= 0.0004) { ticking = true; requestAnimationFrame(frame); } else { lastT = 0; }
}
const requestFrame = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
window.addEventListener('scroll', requestFrame, { passive: true });
window.addEventListener('resize', () => {
  vh = window.innerHeight;
  if (camera) camera.measure();
  if (particles) particles.resize();
  if (road) road.resize();
  requestFrame();
}, { passive: true });
frame();

// The Sphere's screen runs only while the hero is on screen and the tab is visible.
if (hero && 'IntersectionObserver' in window) {
  new IntersectionObserver(([en]) => {
    heroOnScreen = en.isIntersecting;
    const on = heroOnScreen && !document.hidden;
    if (sphere) (on ? sphere.start : sphere.stop)();
    if (road) (on ? road.start : road.stop)();
    requestFrame();
  }, { threshold: 0 }).observe(hero);
}
document.addEventListener('visibilitychange', () => {
  for (const x of [sphere, road]) {
    if (!x) continue;
    if (document.hidden) x.stop(); else if (heroOnScreen) x.start();
  }
});
// Start the screen after first paint, so it never competes with the hero's LCP.
if (sphere) {
  const go = () => { if (heroOnScreen && !document.hidden) { sphere.start(); if (road) road.start(); } };
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 600);
}

// Entrance: environment, then type. The CTA is interactive from first paint.
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('v-ready')));

// ---------------------------------------------------------------------------
// Pointer: a little depth on the hero, and refined magnetic buttons (desktop only)
// ---------------------------------------------------------------------------
if (finePointer && !reduceMotion && hero && camera) {
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const step = () => {
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    camera.setPointer(cx, cy);
    requestFrame();
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(step) : 0;
  };
  hero.addEventListener('pointermove', (e) => {
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / vh) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(step);
  });
  hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
}

if (finePointer && !reduceMotion) {
  initMagnetic($$('.v-fx.v-magnetic'));
  // The rest of the page keeps its simple magnetic buttons.
  $$('.v-magnetic:not(.v-fx)').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', `${((e.clientX - r.left) / r.width - 0.5) * 10}px`);
      btn.style.setProperty('--my', `${((e.clientY - r.top) / r.height - 0.5) * 8}px`);
    });
    btn.addEventListener('pointerleave', () => { btn.style.setProperty('--mx', '0px'); btn.style.setProperty('--my', '0px'); });
  });
}

// ---------------------------------------------------------------------------
// Reveals
// ---------------------------------------------------------------------------
const reveals = $$('.v-reveal');
if (reduceMotion || !('IntersectionObserver' in window)) {
  reveals.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  reveals.forEach((el) => io.observe(el));
}

// ---------------------------------------------------------------------------
// 04 · Capabilities: scroll position or a click picks the discipline; each
// discipline's demonstration plays once when it becomes active, and its slider
// lets the visitor drive it (--k, 0 → 1).
// ---------------------------------------------------------------------------
const caps = $$('.v-cap');
const capVisuals = $$('[data-cap-visual]');
const demoCtls = $$('[data-demo]');
const capLabel = $('[data-cap-label]');
let activeCap = caps[0] ? caps[0].dataset.cap : '';
const visualFor = (id) => capVisuals.find((v) => v.dataset.capVisual === id);
const rangeFor = (id) => $(`[data-demo-range="${id}"]`);
function playDemo(id) {
  const v = visualFor(id), r = rangeFor(id);
  if (!v || reduceMotion) return;
  v.classList.remove('is-drag');
  v.classList.add('is-reset');
  v.style.setProperty('--k', '0');
  void v.getBoundingClientRect();
  v.classList.remove('is-reset');
  requestAnimationFrame(() => { v.style.setProperty('--k', '1'); if (r) r.value = '100'; });
}
function setCap(id) {
  if (id === activeCap && capVisuals.some((v) => v.classList.contains('is-active'))) return;
  activeCap = id;
  caps.forEach((c) => {
    const on = c.dataset.cap === id;
    c.classList.toggle('is-active', on);
    const b = $('[data-cap-btn]', c);
    if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on && capLabel) capLabel.textContent = `${$('.v-cap__num', c).textContent} · ${$('.v-cap__title', c).textContent}`;
  });
  capVisuals.forEach((v) => v.classList.toggle('is-active', v.dataset.capVisual === id));
  demoCtls.forEach((d) => d.classList.toggle('is-active', d.dataset.demo === id));
  playDemo(id);
}
$$('[data-cap-btn]').forEach((b) => b.addEventListener('click', () => { activeCap = ''; setCap(b.dataset.capBtn); }));
const demoed = new Set();
$$('[data-demo-range]').forEach((r) => {
  const v = visualFor(r.dataset.demoRange);
  if (!v) return;
  r.addEventListener('input', () => { v.classList.add('is-drag'); v.style.setProperty('--k', String(+r.value / 100)); });
  // Counted once per discipline, not per step.
  r.addEventListener('change', () => { if (!demoed.has(r.dataset.demoRange)) { demoed.add(r.dataset.demoRange); track('vegas_capability_demo', { capability: r.dataset.demoRange }); } });
});
if ('IntersectionObserver' in window && caps.length) {
  const capIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setCap(en.target.dataset.cap); });
  }, { rootMargin: '-46% 0px -46% 0px' });
  caps.forEach((c) => capIO.observe(c));
  // The first demonstration plays when the glass first comes into view.
  if (glass) {
    const gIO = new IntersectionObserver(([en]) => { if (en.isIntersecting) { playDemo(activeCap); gIO.disconnect(); } }, { threshold: 0.4 });
    gIO.observe(glass);
  }
}
// The reflection also follows the pointer across the glass (desktop).
if (glass && finePointer && !reduceMotion) {
  glass.addEventListener('pointermove', (e) => {
    const r = glass.getBoundingClientRect();
    glass.style.setProperty('--gp', (((e.clientX - r.left) / r.width - 0.5) * 0.3).toFixed(3));
  });
  glass.addEventListener('pointerleave', () => glass.style.setProperty('--gp', '0'));
}

// ---------------------------------------------------------------------------
// 05 · Selected work: featured products (real screens only) and studio entries
// ---------------------------------------------------------------------------
const work = $('#work');
if (work) {
  const seen = new Set();
  const viewed = (id, via) => { if (id && !seen.has(id)) { seen.add(id); track('vegas_project_view', { project: id, via }); } };

  // Screens: a trio shows the chosen screen in the centre and its neighbours at
  // the sides; a pair brings the chosen step of the flow to the front.
  $$('[data-screens]', work).forEach((feat) => {
    const btns = $$('[data-screen-btn]', feat);
    const rig = $('.v-rig', feat);
    const n = btns.length;
    const show = (phone, k) => $$('[data-screen]', phone).forEach((im) => {
      const on = +im.dataset.screen === k;
      im.classList.toggle('is-on', on);
      if (phone.dataset.slot === 'main') im.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    const select = (i) => {
      btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
      if (rig.classList.contains('v-rig--trio')) {
        $$('.v-phone', rig).forEach((ph) => {
          const off = { prev: -1, main: 0, next: 1 }[ph.dataset.slot] || 0;
          show(ph, (i + off + n) % n);
        });
      } else {
        rig.classList.toggle('is-swap', i === 1);
      }
      viewed(feat.dataset.projectView, 'screens');
    };
    btns.forEach((b, i) => b.addEventListener('click', () => select(i)));
    // Hidden screens in the centre phone are not read out.
    $$('.v-phone[data-slot="main"] [data-screen]', feat).forEach((im) => im.setAttribute('aria-hidden', im.classList.contains('is-on') ? 'false' : 'true'));
  });

  // Problem / Solution / Outcome
  $$('[data-pso]', work).forEach((box) => {
    const pso = $$('[data-pso-btn]', box);
    const texts = $$('[data-pso-text]', box);
    pso.forEach((b) => b.addEventListener('click', () => {
      pso.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      texts.forEach((t) => t.classList.toggle('is-on', t.dataset.psoText === b.dataset.psoBtn));
    }));
  });

  // Restrained tilt toward the pointer (desktop)
  if (finePointer && !reduceMotion) {
    $$('[data-tilt-area]', work).forEach((area) => {
      const rig = $('[data-tilt]', area);
      area.addEventListener('pointermove', (e) => {
        const r = area.getBoundingClientRect();
        rig.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`);
        rig.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -6}deg`);
      });
      area.addEventListener('pointerleave', () => { rig.style.setProperty('--ry', '0deg'); rig.style.setProperty('--rx', '0deg'); });
    });
  }

  // A project counts as viewed once it is on screen.
  if ('IntersectionObserver' in window) {
    const pIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { viewed(en.target.dataset.projectView, 'scroll'); pIO.unobserve(en.target); } });
    }, { threshold: 0.35 });
    $$('[data-project-view]', work).forEach((el) => pIO.observe(el));
  }
  $$('[data-case]', work).forEach((a) => a.addEventListener('click', () => track('vegas_case_click', { project: a.dataset.case })));
}

// ---------------------------------------------------------------------------
// 06 · Interest selection, carried into the form
// ---------------------------------------------------------------------------
const form = $('[data-vegas-form]');
const interestSelect = $('[data-interest-select]');
const meetBox = $('#vf-meet');
let interest = '';
try { interest = sessionStorage.getItem('vegas_interest') || ''; } catch {}
const setInterest = (id) => {
  interest = id;
  try { sessionStorage.setItem('vegas_interest', id); } catch {}
  if (interestSelect && [...interestSelect.options].some((o) => o.value === id)) interestSelect.value = id;
};
if (interest) setInterest(interest);

$$('input[name="opportunity"]').forEach((r) => {
  if (r.value === interest) r.checked = true;
  r.addEventListener('change', () => { if (r.checked) { setInterest(r.value); track('vegas_interest_selected', { interest: r.value }); } });
});
$$('[data-interest]').forEach((a) => a.addEventListener('click', () => setInterest(a.dataset.interest)));

// Meeting buttons: a booking link if configured; otherwise the form, with the
// meeting request already ticked.
$$('[data-meeting]').forEach((a) => a.addEventListener('click', () => {
  track('vegas_meeting_click', { location: a.dataset.meeting, state: campaignState() });
  if (a.getAttribute('href') === '#contact') {
    if (!interest) setInterest('meeting');
    if (meetBox && campaignState() !== 'after') meetBox.checked = true;
  }
}));

// Arriving at the form: move focus to it without a second scroll.
window.addEventListener('hashchange', () => {
  if (location.hash === '#contact') $('#contact')?.focus({ preventScroll: true });
});

// Contact actions
$$('[data-vcard]').forEach((a) => a.addEventListener('click', () => track('vegas_contact_saved', { location: a.dataset.vcard })));
$$('[data-linkedin]').forEach((a) => a.addEventListener('click', () => track('vegas_linkedin_click', { location: a.dataset.linkedin })));
$$('[data-email]').forEach((a) => a.addEventListener('click', () => track('vegas_email_click', { location: a.dataset.email })));

// ---------------------------------------------------------------------------
// Share / copy
// ---------------------------------------------------------------------------
const toastEl = $('[data-toast]');
let toastTimer = 0;
const toast = (msg) => {
  if (!toastEl) return;
  toastEl.textContent = msg; toastEl.classList.add('is-on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2400);
};
const shareUrl = () => `${location.origin}${location.pathname}?utm_source=share&utm_medium=referral&utm_campaign=ces-2027`;
async function copyLink() {
  const url = `${location.origin}${location.pathname}`;
  try { await navigator.clipboard.writeText(url); toast('Link copied'); }
  catch {
    const t = document.createElement('textarea'); t.value = url; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); toast('Link copied'); } catch { toast(url); }
    t.remove();
  }
}
$$('[data-share]').forEach((b) => b.addEventListener('click', async () => {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Artifact Digital in Las Vegas', text: 'Great technology deserves a great experience. Meet Britt Midgette of Artifact Digital in Las Vegas.', url: shareUrl() });
      track('vegas_share_click', { method: 'native' });
    } catch { /* dismissed */ }
  } else {
    await copyLink();
    track('vegas_share_click', { method: 'copy' });
  }
}));
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => { await copyLink(); track('vegas_share_click', { method: 'copy' }); }));

// ---------------------------------------------------------------------------
// Mobile dock: after the hero, out of the way of the form
// ---------------------------------------------------------------------------
const dock = $('[data-dock]');
if (dock && 'IntersectionObserver' in window) {
  let pastHero = false, atForm = false;
  const sync = () => dock.classList.toggle('is-on', pastHero && !atForm);
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting && e.boundingClientRect.top < 0; sync(); }, { threshold: 0, rootMargin: '-60% 0px 0px 0px' }).observe(hero || document.body);
  new IntersectionObserver(([e]) => { atForm = e.isIntersecting; sync(); }, { threshold: 0.05 }).observe($('#invite'));
}

// ---------------------------------------------------------------------------
// Inquiry form → existing /api/contact (server-side validation, honeypot,
// Resend delivery). Adds campaign context; nothing personal goes to analytics.
// ---------------------------------------------------------------------------
if (form) {
  const started = Date.now();
  const status = $('[data-form-status]', form);
  const submit = $('button[type="submit"]', form);
  const label = $('[data-submit-label]', form);
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let begun = false;
  form.addEventListener('focusin', () => { if (!begun) { begun = true; track('vegas_contact_started', { interest: interest || 'none' }); } });

  const setErr = (name, msg) => {
    const field = form.elements[name];
    const err = $(`[data-err="${name}"]`, form);
    if (field) field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg || '';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = ''; status.classList.remove('is-error');
    const d = Object.fromEntries(new FormData(form).entries());
    const errors = {};
    if ((d.name || '').trim().length < 2) errors.name = 'Please enter your name.';
    if (!EMAIL_RE.test((d.email || '').trim())) errors.email = 'Please enter a valid email address.';
    if ((d.message || '').trim().length < 10) errors.message = 'A little more detail, please (10+ characters).';
    ['name', 'email', 'message'].forEach((k) => setErr(k, errors[k]));
    if (Object.keys(errors).length) {
      track('vegas_contact_error', { kind: 'validation' });
      form.elements[Object.keys(errors)[0]].focus();
      return;
    }

    submit.disabled = true; label.textContent = 'Sending…';
    const payload = {
      name: d.name, email: d.email, company: d.company, message: d.message,
      website: d.website, intent: 'vegas',
      interest: d.interest || interest || '',
      meet: d.meet === 'yes',
      campaign: 'ces-2027', state: campaignState(),
      source: attribution.source, medium: attribution.medium, utmCampaign: attribution.campaign, utmContent: attribution.content,
      page: '/vegas', t: Date.now() - started,
    };
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        track('vegas_contact_submitted', { interest: payload.interest || 'none', source: attribution.source, meet: payload.meet ? 'yes' : 'no' });
        const first = String(d.name).trim().split(/\s+/)[0];
        const done = document.createElement('div');
        done.className = 'v-done'; done.setAttribute('tabindex', '-1');
        done.innerHTML = `<h4></h4><p>Your note is on its way. I’ll reply personally${payload.meet ? ' with a few times that work in Las Vegas' : ''}.</p><p>In the meantime, save my contact so it doesn’t get lost in the week.</p><a class="v-btn v-btn--accent" href="/britt-midgette.vcf" data-vcard="thanks">Save My Contact</a>`;
        $('h4', done).textContent = `Thanks, ${first}.`;
        $('[data-vcard]', done).addEventListener('click', () => track('vegas_contact_saved', { location: 'thanks' }));
        form.replaceWith(done);
        done.focus();
      } else {
        if (j.errors) Object.entries(j.errors).forEach(([k, v]) => setErr(k, v));
        status.textContent = j.error || 'Something went wrong. Please email hello@artifactdigital.co.';
        status.classList.add('is-error');
        track('vegas_contact_error', { kind: r.status >= 500 ? 'server' : 'validation' });
      }
    } catch {
      status.textContent = 'Couldn’t reach the server. Please try again, or email hello@artifactdigital.co.';
      status.classList.add('is-error');
      track('vegas_contact_error', { kind: 'network' });
    } finally {
      if (submit.isConnected) { submit.disabled = false; label.textContent = 'Send'; }
    }
  });
}

track('vegas_page_view', { state: campaignState(), source: attribution.source });
