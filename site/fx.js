// Fasyazy effects: DOM morphing (so re-renders keep nodes, images and running animations), small animation helpers,
// haptics, confetti and pull-to-refresh. No dependencies.
(() => {
'use strict';
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const SPRING = 'cubic-bezier(.34,1.56,.64,1)', OUT = 'cubic-bezier(.22,1,.36,1)';

// ---------- morph: make the live node `a` look like the freshly built node `b` ----------
// Keyed children (data-k) are matched by key and moved; unkeyed ones are matched in order when they are the same tag.
// data-keep: leave the whole subtree alone (third-party widgets). hooks.inserted(el) / hooks.text(el[data-pop]).
const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-k') : null);
const sameType = (x, y) => x.nodeType === y.nodeType && x.nodeName === y.nodeName;
function morph(a, b, hk) {
  if (a.nodeType === 3 || a.nodeType === 8) {
    if (a.nodeValue !== b.nodeValue) {
      a.nodeValue = b.nodeValue;
      const p = a.parentNode;
      if (hk && hk.text && p && p.nodeType === 1 && p.hasAttribute('data-pop')) hk.text(p);
    }
    return;
  }
  if (a.nodeType !== 1) return;
  if (a.hasAttribute('data-keep') && b.hasAttribute('data-keep')) return;
  const ba = b.attributes, aa = a.attributes;
  for (let i = 0; i < ba.length; i++) { const n = ba[i].name, v = ba[i].value; if (a.getAttribute(n) !== v) a.setAttribute(n, v); }
  for (let i = aa.length - 1; i >= 0; i--) { const n = aa[i].name; if (!b.hasAttribute(n)) a.removeAttribute(n); }
  let keyed = null;
  for (let c = a.firstChild; c; c = c.nextSibling) { const k = keyOf(c); if (k) (keyed || (keyed = new Map())).set(k, c); }
  let ac = a.firstChild, bc = b.firstChild;
  while (bc) {
    const bn = bc.nextSibling, k = keyOf(bc);
    let match = null;
    if (k) { match = keyed ? keyed.get(k) : null; if (match && !sameType(match, bc)) match = null; }
    else if (ac && !keyOf(ac) && sameType(ac, bc)) match = ac;
    if (match) {
      if (match === ac) ac = ac.nextSibling; else a.insertBefore(match, ac);
      if (k) keyed.delete(k);
      morph(match, bc, hk);
    } else {
      a.insertBefore(bc, ac);
      if (hk && hk.inserted && bc.nodeType === 1) hk.inserted(bc);
    }
    bc = bn;
  }
  while (ac) { const n = ac.nextSibling; a.removeChild(ac); ac = n; }
}

// ---------- small animations (Web Animations API, so re-renders can't cut them off) ----------
function anim(el, frames, opts) {
  if (!el || !el.animate || RM()) return null;
  try { return el.animate(frames, opts); } catch (e) { return null; }
}
const popIn = (el) => anim(el, [{ opacity: 0, transform: 'translateY(10px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: OUT });
const pop = (el) => anim(el, [{ transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 420, easing: SPRING });
// dir: +1 = arrives from the left (moving forward in RTL), -1 = from the right, 0 = fade
const slide = (el, dir, dist) => anim(el, [{ opacity: 0, transform: `translateX(${-(dir || 0) * (dist || 34)}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: OUT });
const roll = (el, dir) => anim(el, [{ opacity: 0, transform: `translateY(${dir > 0 ? 70 : -70}%)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: SPRING });
const shake = (el) => anim(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 320, easing: 'ease-out' });
const thud = (el) => anim(el, [{ transform: 'translateY(0)' }, { transform: 'translateY(7px)' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], { duration: 260, easing: 'ease-out' });

// ---------- haptics ----------
// Android: the Vibration API. iPhone (iOS 17.4+): toggling a hidden "switch" checkbox makes a light tap; older iOS: nothing.
const coarse = matchMedia('(pointer: coarse)').matches;
function iosTick() {
  try {
    const l = document.createElement('label');
    l.setAttribute('aria-hidden', 'true'); l.style.display = 'none';
    const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', '');
    l.appendChild(i); document.head.appendChild(l); l.click(); document.head.removeChild(l);
  } catch (e) { /* not supported */ }
}
const PAT = { tick: 8, tap: 14, ok: [12, 50, 22], warn: [30, 40, 30], big: [20, 40, 20, 40, 60] };
function haptic(kind) {
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // browsers ignore it before the first tap anyway
    if (navigator.vibrate) { navigator.vibrate(PAT[kind] || 10); return; }
    if (coarse) { iosTick(); if (kind === 'ok' || kind === 'big') setTimeout(iosTick, 90); }
  } catch (e) { /* ignore */ }
}

// ---------- confetti ----------
let cv = null, ctx = null, parts = [], raf = 0;
function ensureCanvas() {
  if (cv) return;
  cv = document.createElement('canvas');
  cv.className = 'confetti';
  document.body.appendChild(cv);
  ctx = cv.getContext('2d');
  size();
}
function size() {
  if (!cv) return;
  const d = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', size);
function frame() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  const H = innerHeight + 40;
  parts = parts.filter((p) => p.life > 0 && p.y < H);
  for (const p of parts) {
    p.vx *= 0.985; p.vy = p.vy * 0.985 + p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
    const a = Math.min(1, p.life / 24);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
    const w = p.s, h = p.s * p.k * Math.abs(Math.cos(p.r * 1.3)) + 1.5;
    if (p.shape === 1) { ctx.beginPath(); ctx.arc(0, 0, w * 0.45, 0, 6.283); ctx.fill(); } else ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  if (parts.length) raf = requestAnimationFrame(frame);
  else { raf = 0; cv.remove(); cv = null; ctx = null; }
}
// o: { x, y (0..1 of the screen), count, colors, power, spread (radians), angle (radians, -PI/2 = up), rain }
function confetti(o) {
  if (RM()) return;
  o = o || {};
  ensureCanvas();
  const cols = o.colors || ['#C6F432', '#FF4D8D', '#FFD23F', '#3DDCFF', '#B9A3FF', '#FFFFFF'];
  const n = Math.min(260, o.count || 110), W = innerWidth, H = innerHeight;
  for (let i = 0; i < n; i++) {
    const rain = !!o.rain;
    const ang = (o.angle == null ? -Math.PI / 2 : o.angle) + (Math.random() - 0.5) * (o.spread == null ? Math.PI * 1.1 : o.spread);
    const pw = (o.power || 13) * (0.45 + Math.random() * 0.75);
    parts.push({
      x: rain ? Math.random() * W : (o.x == null ? 0.5 : o.x) * W + (Math.random() - 0.5) * 16,
      y: rain ? -20 - Math.random() * H * 0.5 : (o.y == null ? 0.4 : o.y) * H,
      vx: rain ? (Math.random() - 0.5) * 2.4 : Math.cos(ang) * pw,
      vy: rain ? 2 + Math.random() * 3.5 : Math.sin(ang) * pw,
      g: rain ? 0.05 : 0.36, r: Math.random() * 6.283, vr: (Math.random() - 0.5) * 0.42,
      s: 6 + Math.random() * 7, k: 0.45 + Math.random() * 0.5, c: cols[i % cols.length], shape: Math.random() < 0.22 ? 1 : 0,
      life: rain ? 190 + Math.random() * 90 : 100 + Math.random() * 70,
    });
  }
  if (!raf) raf = requestAnimationFrame(frame);
}

// ---------- pull to refresh ----------
// o: { can(): boolean, refresh(): Promise }
function ptr(o) {
  const el = document.createElement('div');
  el.className = 'ptr';
  el.innerHTML = (window.ART ? window.ART.emblem('ball') : '');
  document.body.appendChild(el);
  let y0 = null, x0 = 0, dist = 0, busy = false, on = false;
  const set = (d, live) => {
    el.style.transition = live ? 'none' : 'transform .3s cubic-bezier(.22,1,.36,1), opacity .3s';
    el.style.transform = `translate(-50%, ${d}px) rotate(${d * 5}deg)`;
    el.style.opacity = String(Math.min(1, d / 46));
  };
  addEventListener('touchstart', (e) => {
    if (busy || e.touches.length !== 1 || (document.scrollingElement || document.documentElement).scrollTop > 0 || !o.can()) { y0 = null; return; }
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; dist = 0; on = false;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (y0 === null) return;
    const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (!on) { if (dy > 12 && dy > Math.abs(dx) * 1.5) on = true; else if (dy < -6 || Math.abs(dx) > 24) { y0 = null; return; } else return; }
    const was = dist;
    dist = Math.max(0, Math.min(112, (dy - 12) * 0.5));
    if (was < 68 && dist >= 68) haptic('tick');
    set(dist, true);
  }, { passive: true });
  const end = () => {
    if (y0 === null) return;
    y0 = null;
    if (!on) return;
    if (dist >= 68) {
      busy = true; el.classList.add('spin'); set(72, false);
      const done = () => { busy = false; el.classList.remove('spin'); set(0, false); };
      Promise.resolve().then(() => o.refresh()).then(() => setTimeout(done, 350), done);
    } else set(0, false);
  };
  addEventListener('touchend', end, { passive: true });
  addEventListener('touchcancel', end, { passive: true });
}

// ---------- tilt: moving the phone (or dragging a finger) slides the holographic shine and tips the cards ----------
// Elements opt in with data-tilt; they get --tx/--ty (-1..1) and --hx/--hy (shine position) as inline custom properties.
const root = document.documentElement;
root.classList.add('holo-auto'); // until a real motion source shows up, the shine drifts on its own
let tgt = [0, 0], cur = [0, 0], tRaf = 0, base = null, listening = false;
const cl = (v) => Math.max(-1, Math.min(1, v));
function tloop() {
  tRaf = 0;
  const els = document.querySelectorAll('[data-tilt]');
  cur[0] += (tgt[0] - cur[0]) * 0.16; cur[1] += (tgt[1] - cur[1]) * 0.16;
  for (const el of els) {
    el.style.setProperty('--tx', cur[0].toFixed(3)); el.style.setProperty('--ty', cur[1].toFixed(3));
    el.style.setProperty('--hx', (50 + cur[0] * 46).toFixed(1) + '%'); el.style.setProperty('--hy', (50 + cur[1] * 46).toFixed(1) + '%');
  }
  if (els.length && Math.abs(tgt[0] - cur[0]) + Math.abs(tgt[1] - cur[1]) > 0.003) tRaf = requestAnimationFrame(tloop);
}
function setTilt(x, y) { tgt = [cl(x), cl(y)]; if (!tRaf) tRaf = requestAnimationFrame(tloop); }
function onOri(e) {
  if (e.gamma == null || e.beta == null || RM()) return;
  if (!document.querySelector('[data-tilt]')) { base = null; return; }
  if (!base) base = [e.gamma, e.beta];
  base[0] += (e.gamma - base[0]) * 0.012; base[1] += (e.beta - base[1]) * 0.012; // slowly re-centre on however the phone is held
  root.classList.remove('holo-auto');
  setTilt((e.gamma - base[0]) / 20, (e.beta - base[1]) / 20);
}
function listen() { if (listening) return; listening = true; addEventListener('deviceorientation', onOri, { passive: true }); }
const DOE = window.DeviceOrientationEvent;
const needsAsk = !!(DOE && typeof DOE.requestPermission === 'function'); // iPhone: needs a tap + the system's own permission sheet
if (DOE && !needsAsk) listen();
function askMotion() {
  if (!needsAsk) return Promise.resolve(!!DOE);
  return DOE.requestPermission().then((s) => { if (s === 'granted') { listen(); return true; } return false; }).catch(() => false);
}
// finger: drag across a tilting element
let dragEl = null;
addEventListener('pointerdown', (e) => { const t = e.target.closest && e.target.closest('[data-tilt]'); if (t) dragEl = t; }, { passive: true });
addEventListener('pointermove', (e) => {
  if (!dragEl || RM()) return;
  const r = dragEl.getBoundingClientRect();
  root.classList.remove('holo-auto');
  setTilt(((e.clientX - r.left) / r.width - 0.5) * 2.2, ((e.clientY - r.top) / r.height - 0.5) * 2.2);
}, { passive: true });
const drop = () => { if (!dragEl) return; dragEl = null; if (!listening) { setTilt(0, 0); setTimeout(() => { if (!dragEl) root.classList.add('holo-auto'); }, 600); } };
addEventListener('pointerup', drop, { passive: true });
addEventListener('pointercancel', drop, { passive: true });

window.FX = { RM, morph, anim, popIn, pop, slide, roll, shake, thud, haptic, confetti, ptr, askMotion, needsAsk, SPRING, OUT };
})();
