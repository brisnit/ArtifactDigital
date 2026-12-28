// /vegas — behaviour. Bundled only on this page.
//
// One requestAnimationFrame loop turns scroll position into CSS custom
// properties (--p, --q, --b, --dawn, --page); CSS does the drawing with
// transforms and opacity. No animation library: native scrolling stays native,
// which keeps mobile Safari smooth and leaves the visitor in control.
//
// Analytics: window.adEvent (defined in BaseLayout when Vercel Analytics is on)
// receives only categories — never anything a visitor typed.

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
// Scroll-scrubbed progress
// ---------------------------------------------------------------------------
const hero = $('[data-scrub="hero"]');
const question = $('[data-scrub="question"]');
const britt = $('[data-scrub="britt"]');
const invite = $('[data-scrub="invite"]');
const bar = $('[data-bar]');
const beats = $$('.v-beat');
const qClose = $('.v-question__close');
$$('.v-layer[data-depth]').forEach((el) => el.style.setProperty('--depth', el.dataset.depth));

if (reduceMotion) root.classList.add('no-scrub');

let vh = window.innerHeight;
let ticking = false;
let sent75 = false;
const clamp01 = (n) => Math.min(1, Math.max(0, n));

function progressThrough(el, mode) {
  const r = el.getBoundingClientRect();
  if (mode === 'pinned') return clamp01(-r.top / Math.max(1, r.height - vh)); // 0 at top, 1 when pin releases
  return clamp01((vh - r.top) / (r.height + vh)); // 0 entering, 1 leaving
}

function frame() {
  ticking = false;
  const docH = document.documentElement.scrollHeight - vh;
  const page = clamp01(window.scrollY / Math.max(1, docH));
  root.style.setProperty('--page', page.toFixed(4));
  if (bar) bar.style.setProperty('--bar-bg', window.scrollY > vh * 0.6 ? '1' : '0');
  if (!sent75 && page >= 0.75) { sent75 = true; track('vegas_scroll_75'); }
  if (reduceMotion) return;

  if (hero) hero.style.setProperty('--p', progressThrough(hero, 'pinned').toFixed(4));
  if (question) {
    const q = progressThrough(question, 'pinned');
    question.style.setProperty('--q', q.toFixed(4));
    // Beats light up across 22%–82% of the pin; the close lands after.
    const step = (q - 0.22) / 0.6;
    const lit = Math.floor(step * beats.length + 0.0001);
    beats.forEach((b, i) => {
      b.classList.toggle('is-lit', i <= lit && step >= 0);
      b.classList.toggle('is-now', i === lit && step >= 0 && step < 1);
    });
    if (qClose) qClose.classList.toggle('is-lit', q > 0.86);
  }
  if (britt) britt.style.setProperty('--b', progressThrough(britt).toFixed(4));
  if (invite) invite.style.setProperty('--dawn', clamp01(progressThrough(invite) * 1.6 - 0.2).toFixed(4));
}
const requestFrame = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
window.addEventListener('scroll', requestFrame, { passive: true });
window.addEventListener('resize', () => { vh = window.innerHeight; requestFrame(); }, { passive: true });
frame();

// Entrance: environment, then type. The CTA is interactive from first paint.
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('v-ready')));
if (hero) setTimeout(() => hero.classList.add('is-lit'), reduceMotion ? 0 : 700);

// ---------------------------------------------------------------------------
// Pointer depth on the hero (desktop only)
// ---------------------------------------------------------------------------
if (finePointer && !reduceMotion && hero) {
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const step = () => {
    cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
    hero.style.setProperty('--mx', cx.toFixed(3));
    hero.style.setProperty('--my', cy.toFixed(3));
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(step) : 0;
  };
  hero.addEventListener('pointermove', (e) => {
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / vh) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(step);
  });
  hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
}

// Magnetic buttons
if (finePointer && !reduceMotion) {
  $$('.v-magnetic').forEach((btn) => {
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
// 04 · Capabilities: scroll position or a click picks the visual
// ---------------------------------------------------------------------------
const caps = $$('.v-cap');
const capVisuals = $$('[data-cap-visual]');
const capLabel = $('[data-cap-label]');
function setCap(id) {
  caps.forEach((c) => {
    const on = c.dataset.cap === id;
    c.classList.toggle('is-active', on);
    const b = $('[data-cap-btn]', c);
    if (b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (on && capLabel) capLabel.textContent = `${$('.v-cap__num', c).textContent} · ${$('.v-cap__title', c).textContent}`;
  });
  capVisuals.forEach((v) => v.classList.toggle('is-active', v.dataset.capVisual === id));
}
$$('[data-cap-btn]').forEach((b) => b.addEventListener('click', () => setCap(b.dataset.capBtn)));
if ('IntersectionObserver' in window && caps.length) {
  const capIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setCap(en.target.dataset.cap); });
  }, { rootMargin: '-46% 0px -46% 0px' });
  caps.forEach((c) => capIO.observe(c));
}

// ---------------------------------------------------------------------------
// 05 · Product stage
// ---------------------------------------------------------------------------
const stage = $('[data-stage]');
if (stage) {
  const tabs = $$('[role="tab"]', stage);
  const panels = $$('[data-panel]', stage);
  const indexEl = $('[data-stage-index]', stage);
  const seen = new Set();
  let current = 0;

  const select = (i, { focus = false, source = 'tab' } = {}) => {
    current = (i + tabs.length) % tabs.length;
    tabs.forEach((t, n) => {
      const on = n === current;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p, n) => p.classList.toggle('is-active', n === current));
    if (indexEl) indexEl.textContent = String(current + 1).padStart(2, '0');
    tabs[current].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    if (focus) tabs[current].focus();
    const id = tabs[current].dataset.project;
    if (!seen.has(id)) { seen.add(id); track('vegas_project_view', { project: id, via: source }); }
  };

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i));
    t.addEventListener('keydown', (e) => {
      const map = { ArrowRight: 1, ArrowLeft: -1 };
      if (e.key in map) { e.preventDefault(); select(current + map[e.key], { focus: true }); }
      if (e.key === 'Home') { e.preventDefault(); select(0, { focus: true }); }
      if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, { focus: true }); }
    });
  });
  $('[data-stage-prev]', stage)?.addEventListener('click', () => select(current - 1, { source: 'arrow' }));
  $('[data-stage-next]', stage)?.addEventListener('click', () => select(current + 1, { source: 'arrow' }));

  // Swipe between projects on touch; vertical scrolling stays untouched.
  const swipe = $('[data-swipe]', stage);
  let sx = 0, sy = 0, tracking = false;
  swipe.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('button, a')) return;
    tracking = true; sx = e.clientX; sy = e.clientY;
  });
  swipe.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) select(current + (dx < 0 ? 1 : -1), { source: 'swipe' });
  });
  swipe.addEventListener('pointercancel', () => { tracking = false; });

  // Screens inside a device
  panels.forEach((p) => {
    const btns = $$('[data-screen-btn]', p);
    const imgs = $$('[data-screen]', p);
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      imgs.forEach((im) => im.classList.toggle('is-on', im.dataset.screen === b.dataset.screenBtn));
    }));
    // Problem / Solution / Outcome
    const pso = $$('[data-pso-btn]', p);
    const texts = $$('[data-pso-text]', p);
    pso.forEach((b) => b.addEventListener('click', () => {
      pso.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      texts.forEach((t) => t.classList.toggle('is-on', t.dataset.psoText === b.dataset.psoBtn));
    }));
  });

  // Restrained device tilt (desktop)
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]', stage).forEach((dev) => {
      const area = dev.closest('.v-proj__visual');
      area.addEventListener('pointermove', (e) => {
        const r = area.getBoundingClientRect();
        dev.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
        dev.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -8}deg`);
      });
      area.addEventListener('pointerleave', () => { dev.style.setProperty('--ry', '0deg'); dev.style.setProperty('--rx', '0deg'); });
    });
  }

  // Count the first project as viewed once the stage is on screen.
  if ('IntersectionObserver' in window) {
    const sIO = new IntersectionObserver((en) => {
      if (en[0].isIntersecting) { const id = tabs[current].dataset.project; if (!seen.has(id)) { seen.add(id); track('vegas_project_view', { project: id, via: 'scroll' }); } sIO.disconnect(); }
    }, { threshold: 0.35 });
    sIO.observe(stage);
  }
  $$('[data-case]', stage).forEach((a) => a.addEventListener('click', () => track('vegas_case_click', { project: a.dataset.case })));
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
