(() => {
'use strict';
const SB = 'https://utmvffpqagfhwfgcsvvn.supabase.co';
const KEY = 'sb_publishable_DWURXgXQtRPmNHKzsLihKA_G7bjsExI';
const APP_URL = location.origin + location.pathname.replace(/index\.html$/, '');
const COLORS = ['#C6F432', '#3DDCFF', '#FFD23F', '#FF4D8D', '#B9A3FF', '#FF9F43', '#5BE7A9', '#FFFFFF'];
// the titles: label, sticker colour, tabler icon (for plain lists), neon class (for the big moments)
const TITLE = {
  fahl: { t: 'فحل الجولة', i: 'ti-crown', c: '#FFC83D', n: 'am' },
  naeb: { t: 'نائب فحل', i: 'ti-medal', c: '#8CB8FF', n: 'bl' },
  abugesa: { t: 'أبو جيصة', i: 'ti-mood-sad', c: '#FF6FB0', n: '' },
  simeone: { t: 'عادل سيميوني', i: 'ti-zzz', c: '#B88CFF', n: 'vi' },
  exact: { t: 'اتنين قبص هنا', i: 'ti-target', c: '#3BF0B5', n: 'mi' },
  joker: { t: 'جوكر نجح', i: 'ti-cards', c: '#FF8A4C', n: 'am' },
};
const ERR = {
  invite: 'لينك الدعوة ده مش شغال، اطلب لينك جديد من بافلي',
  name_taken: 'الاسم ده محجوز، جرب اسم تاني',
  name_format: 'الاسم لازم يبقى من 2 لـ 16 حرف',
  pin_format: 'الرقم السري 4 أرقام بالظبط',
  full: 'الشلة كملت 30 واحد خلاص',
  wrong: 'الاسم أو الرقم السري غلط',
  locked: 'الماتش بدأ، التوقع اتقفل',
  login_locked: 'جربت كتير، استنى 10 دقايق وجرب تاني',
  joker_locked: 'الجوكر على ماتش بدأ خلاص، مش هينفع تنقله',
  scorer: 'اللاعب ده مش في الماتش',
  team: 'الفريق ده مش في البطولة',
  admin: 'دي للأدمن بس',
  net: 'النت فيه مشكلة، جرب تاني',
  already_linked: 'حساب جوجل ده مربوط بحد تاني في الشلة',
  auth: 'ادخل تاني وجرب',
  past: 'التاريخ ده عدّى خلاص',
  self: 'مينفعش تعمل كده لنفسك',
  empty: 'اكتب الرسالة الأول',
  vapid: 'الإشعارات فيها مشكلة، جرب كمان شوية',
};

const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
};
let TOKEN = LS.get('fz_token');
const S = { tab: 'home', st: null, pi: null, tbl: 'r', drafts: {}, squads: {}, busy: false, installEvt: null, joinColor: COLORS[0], dir: 0 };
const app = document.getElementById('app');
const ov = document.getElementById('ov');
const navEl = document.getElementById('nav');
const FX = window.FX, ART = window.ART;
let M = {}; // members by id
const BAD = new Set(); // crest urls that failed to load

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtWhen = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
const fmtDate = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });
const fmtTime = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
const when = (iso) => fmtWhen.format(new Date(iso));
const pad = (n) => (n < 10 ? '0' : '') + n;
const LTR = (s) => `<span class="ltr">${s}</span>`;
const P = (n) => LTR('+' + n);
const pc = (n) => LTR(n + '%');
const X2 = LTR('×2');
function dur(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
  if (d >= 1) return d + ' يوم ' + pad(Math.floor(s % 86400 / 3600)) + ' س';
  return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60);
}
const hexOk = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
function lum(hex) {
  const n = parseInt((hexOk(hex) ? hex : '#888888').slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
}
function mix(a, b, t) { // t = share of a
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((x >> s) & 255) * t + ((y >> s) & 255) * (1 - t));
  return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
function av(id, size, ring) {
  const m = M[id] || { name: '؟', color: '#888888' };
  const col = hexOk(m.color) ? m.color : '#888888';
  const fg = lum(col) > 0.55 ? '#190C14' : '#FFFFFF';
  const fs = Math.max(12, Math.round(size * 0.46));
  const img = m.avatar && /^https:\/\//.test(m.avatar) ? `<img src="${esc(m.avatar)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  return `<span class="av" style="width:${size}px;height:${size}px;background:${col};color:${fg};font-size:${fs}px;${ring ? `box-shadow:0 0 0 3px ${ring}` : ''}">${esc([...m.name][0] || '؟')}${img}</span>`;
}
const nm = (id) => esc((M[id] || {}).name || 'حد');
const tsc = (h, a) => `${h ?? 0}\u200F-\u200F${a ?? 0}`; // score inside Arabic text: the home number stays beside the home name
const first = (id) => esc(String((M[id] || {}).name || 'حد').trim().split(/\s+/)[0]); // short label under small avatars
const latin = (id) => /^[A-Za-z]/.test(String((M[id] || {}).name || '').trim());
// two Latin names joined by a lone Arabic "و" read like a stray letter, so those get "&"
const names = (ids) => (ids.length === 1 ? nm(ids[0]) : ids.length === 2 ? `${first(ids[0])} ${latin(ids[0]) && latin(ids[1]) ? '&' : 'و'} ${first(ids[1])}` : `${first(ids[0])} و ${ids.length - 1} كمان`);
function tname(t) {
  if (!t) return '';
  if (t.tracked) return t.short || t.name;
  const d = window.TEAM_AR || {};
  return d[t.en] || d[t.short] || t.short || t.en;
}
function tcolor(t) {
  const c = t && hexOk(t.color) ? t.color : '#8C7AB8';
  return lum(c) < 0.18 ? '#8C7AB8' : c;
}
// home and away colours; when the two kits are too alike the away one is lightened so bars and strips stay readable
function pair(m) {
  const h = tcolor(m.home);
  let a = tcolor(m.away);
  const x = parseInt(h.slice(1), 16), y = parseInt(a.slice(1), 16);
  const d = Math.abs((x >> 16) - (y >> 16)) + Math.abs((x >> 8 & 255) - (y >> 8 & 255)) + Math.abs((x & 255) - (y & 255));
  if (d < 120) a = mix(a, lum(a) > 0.6 ? '#6B5A8F' : '#FFFFFF', 0.5);
  return [h, a];
}
// team colours as CSS variables: a soft glow behind each crest (alpha hex), or solid for the thin strip on tiles
const glow = (m, a) => { const p = pair(m); return `--hc:${p[0]}${a || '47'};--ac:${p[1]}${a || '47'}`; };
function crest(t, size) {
  const ab = esc((t && t.abbr) || '?');
  if (!t || !t.crest || BAD.has(t.crest)) return `<div class="crest ph" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.32)}px">${ab}</div>`;
  return `<div class="crest" style="width:${size}px;height:${size}px"><img src="${esc(t.crest)}" alt="" loading="lazy" data-ab="${ab}"></div>`;
}
function compPill(slug) {
  const c = (S.st && S.st.comps && S.st.comps[slug]) || {};
  return `<span class="pill">${c.logo ? `<img src="${esc(c.logo)}" alt="">` : ''}${esc(c.short || '')}</span>`;
}
const bigPill = '<span class="pill solid" style="--c:var(--gold)"><i class="ti ti-flame"></i> ماتش القمة</span>';
// a score as two numbers with the home side first (so it sits on the right, under the home crest)
function sc(h, a, size, cls) {
  return `<span class="sc ${cls || 'h'}" style="font-size:${size}px"><span>${h ?? '–'}</span><i>-</i><span>${a ?? '–'}</span></span>`;
}
const liveClock = (m) => (m.clock === 'HT' ? 'استراحة' : m.clock ? LTR(esc(m.clock)) : '');
function points(ph, pa, ah, aa) {
  if (ph === ah && pa === aa) return 5;
  if (Math.sign(ph - pa) === Math.sign(ah - aa)) return (ph - pa) === (ah - aa) ? 3 : 2;
  return 0;
}
// what my pick is worth if the match ended right now
function provisional(m, pick, joker) {
  if (!pick || pick.h == null || m.hg == null) return null;
  return points(pick.h, pick.a, m.hg, m.ag) * (joker ? 2 : 1);
}
const ptsColor = (exact, p) => (exact ? 'var(--gold)' : p ? 'var(--mint)' : '#FF7A6E');
// stickers
function stk(k, cls) {
  const t = TITLE[k];
  return `<span class="stk ${cls || ''}" style="--c:${t.c}">${ART.emblem(k)}${t.t}</span>`;
}
function bigStk(k, size, holo) {
  const t = TITLE[k];
  return `<span class="bigstk-w"><span class="bigstk ${holo ? 'holo' : ''}" ${holo ? 'data-tilt' : ''} style="--c:${t.c};--s:${size}px">${ART.emblem(k)}</span><span class="rib" style="--c:${t.c}">${t.t}</span></span>`;
}

// ---------- toast, sheet, share ----------
function toast(msg, err) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const d = document.createElement('div');
  d.className = 'toast' + (err ? ' bad' : '');
  d.setAttribute('role', 'status');
  d.innerHTML = `<i class="ti ${err ? 'ti-alert-circle' : 'ti-circle-check-filled'}"></i><span>${esc(msg)}</span>`;
  document.body.appendChild(d);
  if (err) FX.haptic('warn');
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 260); }, err ? 3200 : 2400);
}
const sheetOpen = () => !!ov.firstChild;
function sheet(html) {
  ov.innerHTML = `<div class="ovl" data-act="close-ovl"><div class="sheet"><div class="grab"></div>${html}</div></div>`;
  fixImgs(ov);
  const sh = ov.querySelector('.sheet'), grab = ov.querySelector('.grab');
  let y0 = null, dy = 0;
  grab.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
  grab.addEventListener('touchmove', (e) => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  grab.addEventListener('touchend', () => {
    if (y0 === null) return;
    y0 = null;
    if (dy > 90) closeSheet();
    else { sh.style.transition = 'transform .25s cubic-bezier(.22,1,.36,1)'; sh.style.transform = ''; }
  }, { passive: true });
  grab.addEventListener('click', closeSheet);
}
function closeSheet() {
  const el = ov.firstElementChild;
  if (!el) return;
  ov.removeChild(el); // gone from #ov straight away, so "is a sheet open?" is already false while it animates out
  el.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  el.classList.add('out');
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 230);
}
async function share(text) {
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  location.href = 'https://wa.me/?text=' + encodeURIComponent(text);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('اتنسخ'); } catch (e) { toast('مقدرتش أنسخ، انسخه بإيدك', true); }
}

// ---------- moments: full-screen celebrations, one at a time ----------
const MQ = [];
let momentOn = false;
function moment(o) { MQ.push(o); if (!momentOn) nextMoment(); }
function nextMoment() {
  const o = MQ.shift();
  if (!o) { momentOn = false; return; }
  momentOn = true;
  const c = o.color || '#FFB224';
  const d = document.createElement('div');
  d.className = 'moment ' + (o.cls || '');
  d.style.setProperty('--c', c); d.style.setProperty('--ca', c + '40'); d.style.setProperty('--cr', c + '14');
  d.innerHTML = o.html || `<span class="ring"></span>${bigStk(o.k, 208, o.holo !== false)}
    <div class="moment-t neon ${TITLE[o.k].n}">${esc(o.title)}</div>${o.sub ? `<div class="moment-s">${esc(o.sub)}</div>` : ''}`;
  d.insertAdjacentHTML('beforeend', '<div class="moment-x">دوس في أي حتة عشان تكمّل</div>');
  document.body.appendChild(d);
  fixImgs(d);
  if (o.run) o.run(d);
  setTimeout(() => {
    if (!d.isConnected) return;
    FX.thud(app); FX.haptic(o.hap || 'big');
    if (o.confetti !== false) FX.confetti(Object.assign({ x: 0.5, y: 0.36, count: 130, power: 15 }, o.confetti || {}));
  }, o.html ? 120 : 300);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    d.classList.add('out');
    setTimeout(() => { d.remove(); nextMoment(); }, 250);
  };
  d.addEventListener('click', close);
  setTimeout(close, o.ms || 4000);
}

async function rpc(fn, args) {
  let r;
  try {
    r = await fetch(`${SB}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {}),
    });
  } catch (e) { const er = new Error('net'); er.code = 'net'; throw er; }
  const t = await r.text();
  let d = null;
  try { d = t ? JSON.parse(t) : null; } catch (e) { d = null; }
  if (!r.ok) {
    const er = new Error((d && d.message) || 'net');
    er.code = (d && d.message) || 'net';
    if (er.code === 'session') { logout(true); }
    throw er;
  }
  return d;
}
const errText = (e, map) => (map && map[e.code]) || ERR[e.code] || ERR.net;

// ---------- data ----------
let lastOk = 0;
async function load(quiet) {
  if (!TOKEN) return;
  try {
    const [st, gl] = await Promise.all([rpc('get_state', { p_token: TOKEN }), rpc('google_linked', { p_token: TOKEN }).catch(() => null)]);
    const old = S.st, fresh = Date.now() - lastOk < 4 * 60000;
    S.st = st; S.glinked = gl; lastOk = Date.now();
    M = {};
    for (const m of S.st.members) M[m.id] = m;
    if (S.pi === null) S.pi = defaultPi();
    if (S.push === undefined) { S.push = null; checkPush().then(() => { if (!sheetOpen()) render(); }); }
    render();
    if (old && fresh && !document.hidden) goals(old, st);
    celebrate();
    if (S.tab === 'dash' && S.st.me.admin) loadAdmin(true);
  } catch (e) {
    if (e.code === 'session' || !TOKEN) return; // the session is no longer valid: rpc() already showed the sign-in screen
    if (!quiet) toast(errText(e), true);
    if (!S.st) renderOffline();
  }
}
function rnd() { return S.st && S.st.round; }
function matches() { return (rnd() && rnd().matches) || []; }
function defaultPi() {
  const ms = matches();
  let i = ms.findIndex((m) => m.open && !m.my);
  if (i < 0) i = ms.findIndex((m) => m.status === 'live');
  if (i < 0) i = ms.findIndex((m) => m.open);
  return i < 0 ? 0 : i;
}
function draftOf(m) {
  if (!S.drafts[m.id]) {
    S.drafts[m.id] = m.my ? { h: m.my.h, a: m.my.a, sid: m.my.sid, sname: m.my.sname, none: m.my.none }
      : { h: 0, a: 0, sid: null, sname: null, none: false };
  }
  return S.drafts[m.id];
}
function dirty(m) {
  const d = draftOf(m);
  if (!m.my) return true;
  return d.h !== m.my.h || d.a !== m.my.a || (d.sid || null) !== (m.my.sid || null) || !!d.none !== !!m.my.none;
}

// ---------- goals: the score moved while the app was open ----------
function goals(a, b) {
  const om = {};
  for (const m of (a.round && a.round.matches) || []) om[m.id] = m;
  for (const m of (b.round && b.round.matches) || []) {
    const o = om[m.id];
    if (!o || m.hg == null || o.status === 'finished' || (m.status !== 'live' && m.status !== 'finished')) continue;
    const dh = m.hg - (o.hg || 0), da = m.ag - (o.ag || 0);
    if (dh <= 0 && da <= 0) continue;
    goalMoment(m, dh > 0 && dh >= da ? 'home' : 'away');
  }
}
function goalMoment(m, side) {
  const team = m[side];
  const jk = S.st.round && S.st.round.joker === m.id;
  const pv = provisional(m, m.my, jk);
  moment({
    cls: 'goal', color: '#FFB224', hap: 'big', ms: 4200,
    confetti: { colors: [tcolor(team), '#FFFFFF', '#FFB224', tcolor(team)], count: 150, y: 0.4 },
    html: `<div class="gw neon am" id="gw">جول</div>
      <div class="gs">${crest(m.home, 62).replace('class="crest', `class="crest ${side === 'home' ? 'on' : ''}`)}<span class="ledp score sm led rd g2"><span>${m.hg}</span><i>-</i><span>${m.ag}</span></span>${crest(m.away, 62).replace('class="crest', `class="crest ${side === 'away' ? 'on' : ''}`)}</div>
      <div class="moment-s" style="color:var(--ink);font-weight:700">${esc(tname(team))} سجّل${m.clock && m.status === 'live' ? ' · ' + liveClock(m) : ''}</div>
      ${pv != null ? `<div class="moment-s"><span class="pill ${pv ? 'ok' : 'lv'}" style="font-size:14px;padding:5px 12px">لو خلص كده، توقعك ${P(pv)}</span></div>` : ''}`,
    run(d) { // the commentator's scream gets longer
      const w = d.querySelector('#gw'), N = 7;
      w.textContent = 'ج' + 'و'.repeat(N) + 'ل'; // measure the full scream once so it ends edge to edge
      const fs = parseFloat(getComputedStyle(w).fontSize), full = w.scrollWidth || 1;
      w.style.fontSize = Math.min(fs, fs * (innerWidth * 0.86) / full) + 'px';
      w.textContent = 'جول';
      let n = 1;
      const t = setInterval(() => { n++; if (!w.isConnected || n > N) return clearInterval(t); w.textContent = 'ج' + 'و'.repeat(n) + 'ل'; }, 110);
    },
  });
}

// ---------- celebrations ----------
function celebrate() {
  const st = S.st;
  let shown = 0;
  for (const r of [st.round, st.prev]) {
    if (!r) continue;
    for (const m of r.matches) {
      if (m.status !== 'finished' || !m.mypts || !m.mypts.exact || LS.get('fz_c_' + m.id)) continue;
      LS.set('fz_c_' + m.id, '1');
      if (r.done) continue; // the round is over: its pack reveals the exact hits, no need to say it twice
      if (shown++ < 2) moment({ k: 'exact', color: TITLE.exact.c, title: 'اتنين قبص هنا!', sub: `${tname(m.home)} ${tsc(m.hg, m.ag)} ${tname(m.away)} · ${m.mypts.s + m.mypts.g} نقط${m.mypts.joker ? ' بالجوكر' : ''}` });
    }
  }
}
// a finished round I took part in and haven't opened yet
function packFor(r) {
  if (!r || !r.done) return null;
  const me = S.st.me.id, row = r.table.find((q) => q.m === me);
  if (!row) return null;
  return LS.get('fz_pk_' + r.id) ? null : r;
}
const pendingPack = () => packFor(S.st.round) || packFor(S.st.prev);

// ---------- ticker ----------
function tickerLines() {
  const st = S.st, r = st.round, lines = [];
  if (r) {
    const fin = r.matches.filter((m) => m.status !== 'scheduled');
    for (const m of r.matches.filter((x) => x.status === 'live')) {
      lines.push(`${tname(m.home)} ${tsc(m.hg, m.ag)} ${tname(m.away)} دلوقتي`);
    }
    const sealed = !!packFor(r); // round over and my pack is still closed: no spoilers
    if (sealed) lines.push(`الجولة ${r.number} خلصت، افتح الباكو وشوف جبت إيه`);
    else for (const t of r.titles) {
      if (t.t === 'fahl' && M[t.m]) lines.push(r.done ? `${M[t.m].name} فحل الجولة ${r.number}` : `${M[t.m].name} فحل الجولة لحد دلوقتي`);
      if (t.t === 'abugesa' && M[t.m]) lines.push(r.done ? `${M[t.m].name} أبو جيصة الجولة ${r.number}` : `${M[t.m].name} أبو جيصة لحد دلوقتي، ربنا يعينه`);
    }
    for (const m of fin) {
      for (const p of m.picks || []) {
        if (!M[p.m]) continue;
        if (p.exact && m.status === 'finished') lines.push(`${M[p.m].name} اتنين قبص هنا في ${tname(m.home)} و${tname(m.away)}`);
        if (p.joker && m.status === 'finished' && !p.pts) lines.push(`${M[p.m].name} حرق الجوكر على ${tname(m.home)} و${tname(m.away)}`);
        if (p.h == null) lines.push(`عادل سيميوني ضرب تاني: ${M[p.m].name}`);
      }
    }
    const miss = r.missing.length;
    if (miss && r.matches.some((m) => m.open)) lines.push(`${miss} من الشلة لسه ماتوقعوش الجولة دي`);
  }
  if (st.prev && st.prev.done && packFor(st.prev)) lines.push(`باكو الجولة ${st.prev.number} لسه مقفول، افتحه`);
  else if (st.prev && st.prev.done) {
    for (const t of st.prev.titles) {
      if (t.t === 'fahl' && M[t.m]) lines.push(`${M[t.m].name} كان فحل الجولة اللي فاتت`);
      if (t.t === 'abugesa' && M[t.m]) lines.push(`${M[t.m].name} كان أبو جيصة الجولة اللي فاتت`);
    }
  }
  if (lines.length < 3) {
    lines.push('النتيجة بالظبط = 5 نقط', 'الجوكر بيضاعف نقط ماتش واحد بس، اختار صح', 'أول هداف صح = +2', 'متبقاش عادل سيميوني وتنسى تتوقع');
  }
  return [...new Set(lines)].slice(0, 12);
}
function ticker() {
  const t = tickerLines().map(esc).join('  •  ');
  const secs = Math.max(16, Math.round(t.length / 4.2));
  return `<div class="tk ledp" data-k="tk"><b><span class="pl"></span>عاجل</b><div class="tkw"><span class="led" style="--dur:${secs}s">${t}</span></div></div>`;
}

// ---------- render ----------
const TABS = ['home', 'pred', 'table', 'cab', 'dash'];
const HK = {
  inserted(n) {
    const how = n.getAttribute('data-in');
    if (how === 'slide') FX.slide(n, S.dir || 0);
    else if (how !== 'none' && n.hasAttribute('data-k')) FX.popIn(n);
  },
  text(el) { FX.pop(el); },
};
function render() {
  if (!TOKEN) return renderAuth();
  if (!S.st) return;
  if (S.tab === 'dash' && !S.st.me.admin) S.tab = 'home';
  const v = { home, pred, table, cab, dash }[S.tab] || home;
  const html = v();
  app.classList.remove('auth');
  const cur = app.firstElementChild;
  if (cur && cur.classList.contains('view') && cur.dataset.view === S.tab) {
    const t = document.createElement('div');
    t.className = 'view'; t.dataset.view = S.tab; t.innerHTML = html;
    FX.morph(cur, t, HK);
  } else {
    const prev = cur && cur.dataset ? cur.dataset.view : null;
    app.innerHTML = `<div class="view" data-view="${S.tab}">${html}</div>`;
    FX.slide(app.firstElementChild, prev ? Math.sign(TABS.indexOf(S.tab) - TABS.indexOf(prev)) : 0, 26);
  }
  renderNav();
  fixImgs(app);
  tick();
  const g = document.getElementById('gbtn-link');
  if (g && !g.dataset.done) renderGoogle('gbtn-link', 'link');
}
function renderNav() {
  const tabs = [['home', 'ti-home', 'الرئيسية'], ['pred', 'ti-ball-football', 'توقّع'], ['table', 'ti-podium', 'الترتيب'], ['cab', 'ti-trophy', 'خزانتي']]
    .concat(S.st.me.admin ? [['dash', 'ti-shield-check', 'الأدمن']] : []);
  if (navEl.dataset.n !== String(tabs.length)) {
    navEl.innerHTML = tabs.map((b) => `<button data-act="tab" data-v="${b[0]}"><i class="ti ${b[1]}"></i>${b[2]}${b[0] === 'pred' ? '<span class="dot" hidden></span>' : ''}</button>`).join('');
    navEl.dataset.n = String(tabs.length);
    navEl.style.setProperty('--n', tabs.length);
  }
  navEl.hidden = false;
  const idx = Math.max(0, tabs.findIndex((b) => b[0] === S.tab));
  navEl.style.setProperty('--i', idx);
  [...navEl.children].forEach((b, i) => b.classList.toggle('on', i === idx));
  const dot = navEl.querySelector('.dot');
  if (dot) dot.hidden = !matches().some((m) => m.open && !m.my);
}
// crests that fail to load fall back to the club's three letters (and are remembered, so they don't flash again)
function fixImgs(rootEl) {
  rootEl.querySelectorAll('img[data-ab]').forEach((im) => {
    const bad = () => { BAD.add(im.getAttribute('src')); const p = im.parentNode; if (p) { p.classList.add('ph'); p.style.fontSize = Math.round(parseInt(p.style.width, 10) * 0.32) + 'px'; p.textContent = im.dataset.ab; } };
    if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) bad(); else im.onerror = bad;
  });
}
const BOOT = (line) => `<div class="boot"><div class="neon boot-logo">فسيازي</div><div class="boot-ball">${ART.emblem('ball', '')}</div><div class="boot-sh"></div>${line ? `<div class="mu" style="margin-top:10px">${line}</div>` : ''}</div>`;
function renderOffline() {
  navEl.hidden = true;
  app.innerHTML = `<div class="boot"><div class="neon boot-logo">فسيازي</div><div class="mu">النت فيه مشكلة</div><button class="b3" style="margin-top:12px" data-act="reload"><i class="ti ti-refresh"></i> جرب تاني</button></div>`;
}

function header() {
  return `<div class="hd" data-k="hd"><span class="logo neon">فسيازي</span><button class="hd-av" data-act="tab" data-v="cab" aria-label="خزانتي">${av(S.st.me.id, 38)}</button></div>`;
}

// ---------- home ----------
function home() {
  const r = rnd();
  let x = header() + ticker();
  if (!r) {
    x += `<div class="cd empty" data-k="none"><i class="ti ti-calendar-time"></i>لسه مفيش ماتشات جاية لفرقنا.<br>أول ما الجولة الجاية تنزل هتلاقيها هنا.</div>`;
    return x + nudges();
  }
  const ms = r.matches;
  x += roundStrip(r);
  for (const m of ms.filter((q) => q.status === 'live')) x += liveCard(m, ms.indexOf(m));
  x += roundHero(r) + prevPack(r) + missingCard(r) + titlesCard();
  x += `<div class="ttl" data-k="fxt">ماتشات الجولة</div><div class="grid2" data-k="fx" style="margin-bottom:14px">${ms.map((m, i) => tile(m, i)).join('')}</div>`;
  return x + nudges();
}

function segClass(m, cur) {
  let c;
  if (m.status === 'live') c = 's-live';
  else if (m.status === 'finished') c = !m.mypts ? 's-lock' : m.mypts.exact ? 's-x' : (m.mypts.s + m.mypts.g) > 0 ? 's-p' : 's-z';
  else if (m.open) c = m.my ? 's-done' : 's-miss';
  else c = 's-lock';
  return c + (cur ? ' cur' : '');
}
function segs(ms, cur, cls) {
  return `<div class="segs ${cls || ''}" data-k="segs">${ms.map((m, i) => `<button class="${segClass(m, i === cur)}" data-act="go-pred" data-v="${i}" aria-label="ماتش ${i + 1}"></button>`).join('')}</div>`;
}
function roundStrip(r) {
  const ms = r.matches, done = ms.filter((m) => m.my).length;
  return `<div class="rs" data-k="rs"><div class="sb"><div class="row" style="gap:0;align-items:baseline"><span class="h rs-t">الجولة ${r.number}</span><span class="mu">${r.kind === 'weekend' ? 'آخر الأسبوع' : 'نص الأسبوع'}</span></div>
    <div class="rs-p"><span class="mu">توقعاتك</span><span class="led" data-pop>${done}</span><span class="mu">من ${ms.length}</span></div></div>${segs(ms, -1)}</div>`;
}

function roundHero(r) {
  const ms = r.matches, open = ms.filter((m) => m.open);
  const jm = r.joker && ms.find((m) => m.id === r.joker);
  if (open.length) {
    const nx = open[0], i = ms.indexOf(nx), todo = open.find((m) => !m.my), any = ms.some((m) => m.my);
    const st = nx.my ? `<span class="pill ok"><i class="ti ti-circle-check-filled"></i> توقعك ${sc(nx.my.h, nx.my.a, 15)}</span>`
      : `<span class="pill lv"><i class="ti ti-alert-circle"></i> لسه ماتوقعتش الماتش ده</span>`;
    const jk = jm ? `<span class="pill yl">${X2} الجوكر على ${esc(tname(jm.home))}</span>` : `<span class="pill yl"><i class="ti ti-cards"></i> الجوكر لسه معاك</span>`;
    const left = +new Date(nx.kickoff) - Date.now();
    return `<section class="hero pitch" data-k="hero-n${nx.id}" style="${glow(nx)}">
      <div class="sb">${nx.big ? bigPill : compPill(nx.comp)}<span class="pill"><i class="ti ti-calendar"></i>${esc(when(nx.kickoff))}</span></div>
      <button class="hero-mid" data-act="go-pred" data-v="${i}" aria-label="افتح الماتش">
        <div class="tcol">${crest(nx.home, 68)}<span>${esc(tname(nx.home))}</span></div>
        <div class="hero-c"><span class="mu">بيقفل بعد</span><div class="clock ledp led g2 ${left >= 86400000 ? 'dd' : ''}" id="cdn" data-t="${+new Date(nx.kickoff)}">${dur(left)}</div></div>
        <div class="tcol">${crest(nx.away, 68)}<span>${esc(tname(nx.away))}</span></div>
      </button>
      <div class="hero-st">${st}${jk}</div>
      <div class="row">${todo ? `<button class="b1" data-act="go-pred" data-v="${ms.indexOf(todo)}">${any ? 'كمّل توقعاتك' : 'يلا نتوقّع'} <i class="ti ti-chevron-left"></i></button>`
        : `<button class="b1" data-act="go-pred" data-v="${i}">راجع توقعاتك</button>`}<button class="b2" style="flex:.62" data-act="tab" data-v="table">الترتيب</button></div>
    </section>`;
  }
  const me = S.st.me.id, row = r.table.find((q) => q.m === me);
  if (!r.done) {
    const fin = ms.filter((m) => m.status === 'finished').length;
    return `<section class="hero vi" data-k="hero-w">
      <div class="row" style="justify-content:center;margin-top:4px"><span class="h" style="font-size:26px">كل الماتشات بدأت</span></div>
      <div class="hero-sum"><div class="ledp"><div class="led g2" data-pop>${fin}</div><div class="mu">خلص من ${ms.length}</div></div><div class="ledp"><div class="led g2 mi" data-pop>${row ? row.pts : 0}</div><div class="mu">نقطك لحد دلوقتي</div></div></div>
      <div class="row"><button class="b1" data-act="go-pred" data-v="${defaultPi()}">شوف الماتشات</button><button class="b2" style="flex:.62" data-act="tab" data-v="table">الترتيب</button></div>
    </section>`;
  }
  // the round is over
  if (packFor(r)) {
    return `<section class="hero am" data-k="hero-p${r.id}" style="text-align:center">
      <div class="h" style="font-size:28px;line-height:1.2;margin-top:2px">الجولة ${r.number} خلصت!</div><div class="mu" style="font-size:13px">نتيجتك ولقبك جوه الباكو</div>
      <button data-act="pack" data-v="${r.id}" aria-label="افتح الباكو" style="display:block;margin:18px auto 20px">${packHTML(r, 'bob')}</button>
      <button class="b1" data-act="pack" data-v="${r.id}"><i class="ti ti-sparkles"></i> افتح باكو الجولة</button>
    </section>`;
  }
  const rank = row ? 1 + r.table.filter((q) => q.pred > 0 && q.pts > row.pts).length : null;
  const mine = r.titles.filter((t) => t.m === me && t.t !== 'simeone').map((t) => t.t);
  return `<section class="hero vi" data-k="hero-d${r.id}" style="text-align:center">
    <div class="h" style="font-size:26px;margin-top:2px">الجولة ${r.number} خلصت</div>
    ${row ? `<div class="hero-sum"><div class="ledp"><div class="led g2 mi">${row.pts}</div><div class="mu">نقطك</div></div><div class="ledp"><div class="led g2">${rank}</div><div class="mu">مركزك</div></div></div>
      ${mine.length ? `<div class="row" style="justify-content:center;margin-bottom:14px;flex-wrap:wrap">${mine.map((k, i) => stk(k, i % 2 ? 'alt' : '')).join('')}</div>` : ''}` : '<div class="mu" style="margin:12px 0 16px;font-size:13px">ماكنتش معانا في الجولة دي، الجاية ليك</div>'}
    <div class="row"><button class="b1" data-act="tab" data-v="table">الترتيب</button>${row ? `<button class="b2" style="flex:.62" data-act="pack" data-v="${r.id}">الباكو تاني</button>` : ''}</div>
  </section>`;
}
function packHTML(r, cls) {
  return `<div class="pack ${cls || ''}" data-tilt><div class="pack-t"></div><div class="pack-b"><div class="lg">فسيازي</div><div class="rn">باكو الجولة ${r.number}</div>
    <div class="em3">${['fahl', 'exact', 'abugesa'].map((k) => `<span style="background:${TITLE[k].c}">${ART.emblem(k)}</span>`).join('')}</div></div></div>`;
}
// the previous round's pack, if a new round started before it was opened
function prevPack(r) {
  const p = S.st.prev;
  if (!p || p === r || !packFor(p)) return '';
  return `<button class="nudge pnk" data-k="ppk" data-act="pack" data-v="${p.id}">${packHTML(p, 'sm')}<div class="tx"><b>باكو الجولة ${p.number} مستنيك</b><span>نتيجتك ولقبك في الجولة اللي فاتت، افتحه</span></div><i class="ti ti-chevron-left"></i></button>`;
}

function liveCard(m, i) {
  const jk = S.st.round && S.st.round.joker === m.id;
  const pv = provisional(m, m.my, jk);
  const mine = m.my ? `<span class="pill ${pv ? 'ok' : ''}">توقعك ${sc(m.my.h, m.my.a, 14)} · لو خلص كده ${P(pv)}</span>` : '<span class="pill vi"><i class="ti ti-zzz"></i> ماتوقعتش</span>';
  return `<button class="live" data-k="live${m.id}" data-act="go-pred" data-v="${i}" style="${glow(m)}">
    <svg class="bulbs" aria-hidden="true"><rect class="b" x="0" y="0" width="100%" height="100%" rx="23"/><rect class="a" x="0" y="0" width="100%" height="100%" rx="23"/></svg>
    <div class="sb" style="position:relative"><span class="pill lv"><span class="pl"></span> مباشر ${liveClock(m)}</span>${mine}</div>
    <div class="live-mid"><div class="tcol">${crest(m.home, 58)}<span>${esc(tname(m.home))}</span></div>
      <span class="ledp score led rd g2"><span data-pop>${m.hg ?? 0}</span><i>-</i><span data-pop>${m.ag ?? 0}</span></span>
      <div class="tcol">${crest(m.away, 58)}<span>${esc(tname(m.away))}</span></div></div>
    ${m.scorer ? `<div class="mu" style="text-align:center;position:relative"><i class="ti ti-ball-football"></i> أول جون: ${esc(m.scorer)}</div>` : ''}</button>`;
}

function missingCard(r) {
  const miss = r.missing.filter((x) => M[x.m]);
  if (!miss.length || !r.matches.some((m) => m.open)) return '';
  const me = S.st.me.id;
  return `<div class="cd" data-k="miss"><div class="sb" style="margin-bottom:12px"><span class="h" style="font-size:20px">لسه ماتوقعوش</span>
    <button class="b3 vi" data-act="nag"><i class="ti ti-speakerphone"></i> انكشهم في الجروب</button></div>
    <div class="avrow">${miss.slice(0, 12).map((x) => `<div class="p" data-k="${x.m}"><span class="zz">${av(x.m, 44, x.m === me ? 'var(--red)' : '')}</span><span class="clip" dir="auto">${x.m === me ? 'إنت' : first(x.m)}</span></div>`).join('')}</div></div>`;
}

function titlesCard() {
  const st = S.st, r = st.round;
  let src = r && r.titles.some((t) => t.t === 'fahl') ? r : null, label = r && r.done ? 'الجولة دي' : 'لحد دلوقتي';
  if (!src && st.prev && st.prev.titles.length) { src = st.prev; label = 'الجولة اللي فاتت'; }
  if (!src) return '';
  if (packFor(src)) return ''; // don't spoil the pack
  const cell = (k) => {
    const ids = src.titles.filter((t) => t.t === k && M[t.m]).map((t) => t.m);
    if (!ids.length) return '';
    return `<div class="cd tcard"><span class="avs">${ids.slice(0, 3).map((id) => av(id, ids.length > 1 ? 44 : 54)).join('')}</span>${stk(k)}<span class="nm clip">${names(ids)}</span><span class="mu">${label}</span></div>`;
  };
  const a = cell('fahl'), b = cell('abugesa');
  if (!a && !b) return '';
  return `<div class="${a && b ? 'grid2' : ''}" data-k="titles" style="margin-bottom:12px">${a}${b}</div>`;
}

function tile(m, i) {
  const fin = m.status === 'finished', live = m.status === 'live', sched = m.status === 'scheduled';
  let badge = '';
  if (fin && m.mypts) { const p = m.mypts.s + m.mypts.g; badge = `<span class="pts" style="--c:${ptsColor(m.mypts.exact, p)}">+${p}</span>`; }
  else if (m.open) badge = `<i class="bdg ti ${m.my ? 'ti-circle-check-filled' : 'ti-circle-dashed'}" style="color:${m.my ? 'var(--mint)' : 'var(--red)'}"></i>`;
  const mid = sched || m.status === 'postponed' ? '<span class="mu">ضد</span>' : sc(m.hg, m.ag, 30, `led ${live ? 'rd' : 'wh'}`);
  const sub = m.status === 'postponed' ? 'اتأجل' : sched ? esc(when(m.kickoff)) : live ? `<span style="color:#FF7A6E;font-weight:700">مباشر ${liveClock(m)}</span>` : 'انتهت';
  const mine = m.my ? `<span class="${fin ? 'mu' : 'mine'}">توقعك ${sc(m.my.h, m.my.a, 13)}</span>` : (!m.open ? '<span class="mu">ماتوقعتش</span>' : '');
  return `<button class="fxt ${m.big ? 'big' : ''} ${live ? 'lv' : ''}" data-k="f${m.id}" data-act="go-pred" data-v="${i}" style="${glow(m, 'FF')}">
    <div class="fxt-top">${crest(m.home, 38)}${mid}${crest(m.away, 38)}</div><span class="sub">${sub}</span>${mine}${badge}</button>`;
}

function nudges() {
  return pushBanner() + picksBanner() + installCard();
}
function picksBanner() {
  const p = S.st.picks;
  if (!p.open) return '';
  const mine = p.mine || {};
  if (mine.cl && mine.pl && mine.laliga) return '';
  return `<button class="nudge yl" data-k="n-picks" data-act="picks"><i class="ti ti-trophy"></i><div class="tx"><b>توقعات الموسم</b><span>مين ياخد الأبطال والبريميرليج والليجا؟ لحد ${esc(fmtDate.format(new Date(p.lock)))}</span></div><i class="ti ti-chevron-left" style="color:var(--mu2)"></i></button>`;
}
function installCard() {
  if (isStandalone() || LS.get('fz_noinstall')) return '';
  return `<div class="nudge" data-k="n-inst"><i class="ti ti-device-mobile-down"></i><button class="tx" data-act="install"><b>نزّل فسيازي على موبايلك</b><span>هيبقى ليه أيقونة ويفتح زي أي أبلكيشن، وتوصلك إشعاراته</span></button>
    <button class="b3 bl" data-act="install">إزاي؟</button><button class="xb" data-act="noinstall" aria-label="اقفل"><i class="ti ti-x"></i></button></div>`;
}

// ---------- predict ----------
function pred() {
  const r = rnd();
  if (!r || !r.matches.length) return header() + `<div class="cd empty" data-k="none"><i class="ti ti-ball-football"></i>مفيش ماتشات دلوقتي</div>`;
  const ms = r.matches;
  if (S.pi === null || S.pi >= ms.length) S.pi = 0;
  const m = ms[S.pi];
  let x = `<div class="sb pgh" data-k="ph"><span class="h pt">توقّع</span><span class="h pn"><span data-pop>${S.pi + 1}</span><span class="mu" style="font-size:15px"> / ${ms.length}</span></span></div>${segs(ms, S.pi, 'lg')}`;
  x += m.open ? openTicket(m, r) : closedTicket(m, r);
  const nextLabel = S.pi < ms.length - 1;
  x += `<div class="pnav" data-k="pnav">${S.pi > 0 ? `<button class="b2" data-act="go-pred" data-v="${S.pi - 1}"><i class="ti ti-chevron-right"></i> اللي قبله</button>` : ''}${nextLabel
    ? `<button class="${m.my || !m.open ? 'b1' : 'b2'}" data-act="go-pred" data-v="${S.pi + 1}">اللي بعده <i class="ti ti-chevron-left"></i></button>`
    : `<button class="b1" data-act="tab" data-v="home">خلصت <i class="ti ti-check"></i></button>`}</div>`;
  return x;
}
const tcol = (t, size) => `<div class="tcol">${crest(t, size)}<span>${esc(tname(t))}</span></div>`;
function metaRow(m, right) {
  return `<div class="sb">${m.big ? bigPill : compPill(m.comp)}${right || `<span class="pill"><i class="ti ti-calendar"></i>${esc(when(m.kickoff))}</span>`}</div>`;
}

function openTicket(m, r) {
  const d = draftOf(m), saved = m.my && !dirty(m), jk = r.joker === m.id;
  const stp = (k) => `<div class="stp"><button class="sbtn up" data-act="inc" data-s="${k}" aria-label="زوّد">+</button>
    <button class="box ledp ${saved ? 'ok' : ''}" data-act="inc" data-s="${k}" aria-label="زوّد"><span class="dg led g2 ${saved ? 'mi' : ''}" id="dg-${k}">${d[k]}</span></button>
    <button class="sbtn" data-act="dec" data-s="${k}" aria-label="قلّل">−</button></div>`;
  let x = `<div class="tkt ${jk ? 'jk' : ''}" data-k="t${m.id}o" data-in="slide" style="${glow(m)}">${jk ? `<span class="x2">${X2}</span>` : ''}<div class="tkt-a">${metaRow(m)}
    <div class="vs">${tcol(m.home, 62)}<div class="scr">${stp('h')}<span class="dash">-</span>${stp('a')}</div>${tcol(m.away, 62)}</div></div>
    <div class="tkt-cut">${saved ? `<div class="ink ${S.justSaved === m.id ? 'slam' : ''}">اتسجّل</div>` : ''}</div><div class="tkt-b">`;
  const sv = d.none ? 'مفيش أهداف' : d.sname || 'اختار لاعب';
  x += `<button class="opt" data-act="scorer"><span class="row"><span class="ic"><i class="ti ti-ball-football"></i></span><span><span class="lb">أول هداف</span><span class="mu">اختياري · بونص ${P(2)}</span></span></span>
    <span class="row" style="gap:2px;justify-content:flex-end"><span class="vl clip ${d.sname || d.none ? 'set' : ''}" style="max-width:120px">${esc(sv)}</span><i class="ti ti-chevron-left" style="color:var(--mu2)"></i></span></button>`;
  const jm = r.joker && r.matches.find((q) => q.id === r.joker);
  const jic = `<span class="ic jk">${ART.emblem('joker')}</span>`;
  if (jk) x += `<div class="opt jk-on">${`<span class="row">${jic}<span><span class="lb">الجوكر هنا</span><span class="mu">نقط الماتش ده دبل</span></span></span>`}<button class="b3" data-act="joker" data-v="">شيله</button></div>`;
  else if (jm && !jm.open) x += `<div class="opt"><span class="row">${jic}<span><span class="lb">الجوكر اتلعب</span><span class="mu">على ${esc(tname(jm.home))} و${esc(tname(jm.away))}</span></span></span><i class="ti ti-lock" style="color:var(--mu2);font-size:20px"></i></div>`;
  else if (jm) x += `<div class="opt"><span class="row">${jic}<span><span class="lb">الجوكر ${X2}</span><span class="mu">دلوقتي على ${esc(tname(jm.home))} و${esc(tname(jm.away))}</span></span></span><button class="b3 am" data-act="joker" data-v="${m.id}">انقله هنا</button></div>`;
  else x += `<div class="opt"><span class="row">${jic}<span><span class="lb">الجوكر ${X2}</span><span class="mu">بيضاعف نقط ماتش واحد في الجولة</span></span></span><button class="b3 am" data-act="joker" data-v="${m.id}">حطه هنا</button></div>`;
  if (!saved) x += `<button class="b1" style="margin-top:6px" data-act="save" ${S.busy ? 'disabled' : ''}><i class="ti ti-check"></i> ${m.my ? 'عدّل التوقع' : 'سجّل التوقع'}</button>`;
  else x += `<div class="saved"><i class="ti ti-circle-check-filled"></i> متسجل، وتقدر تعدّل لحد صافرة البداية</div>` + opinion(m);
  return x + `</div></div>`;
}

function opinion(m) {
  const o = m.opinion;
  if (!o || !o.n || !m.my) return '';
  const me = m.my.h > m.my.a ? 'h' : m.my.h === m.my.a ? 'd' : 'a';
  const top = ['h', 'd', 'a'].reduce((b, k) => (o[k] > o[b] ? k : b), 'h');
  const same = o[me] === o[top], cp = pair(m);
  return `<div class="op"><div class="sb"><span class="mu"><i class="ti ti-users"></i> رأي الشلة (${o.n})</span><span class="stk sm" style="--c:${same ? '#8CB8FF' : '#FF6FB0'}"><i class="ti ${same ? 'ti-users-group' : 'ti-bolt'}"></i>${same ? 'ماشي مع الشلة' : 'عكس التيار'}</span></div>
    <div class="row" style="margin-top:10px;gap:6px">${crest(m.home, 24)}<div class="opbar">${o.h ? `<div style="width:${o.h}%;background:${cp[0]}"></div>` : ''}${o.d ? `<div style="width:${o.d}%;background:#4B3A6B"></div>` : ''}${o.a ? `<div style="width:${o.a}%;background:${cp[1]}"></div>` : ''}</div>${crest(m.away, 24)}</div>
    <div class="sb" style="margin-top:4px"><span class="n led">${pc(o.h)}</span><span class="mu">تعادل ${pc(o.d)}</span><span class="n led">${pc(o.a)}</span></div></div>`;
}

function closedTicket(m, r) {
  const fin = m.status === 'finished', live = m.status === 'live', me = S.st.me.id;
  const st = live ? `<span class="pill lv"><span class="pl"></span> مباشر ${liveClock(m)}</span>`
    : fin ? '<span class="pill">انتهت</span>'
    : m.status === 'postponed' ? '<span class="pill yl">اتأجل</span>'
    : '<span class="pill"><i class="ti ti-lock"></i> اتقفل</span>';
  let x = `<div class="tkt" data-k="t${m.id}c" data-in="slide" style="${glow(m)}"><div class="tkt-a">${metaRow(m, st)}
    <div class="vs">${tcol(m.home, 62)}${m.hg == null ? `<span class="mu" style="text-align:center">${esc(when(m.kickoff))}</span>`
      : `<span class="ledp score sm led g2 ${live ? 'rd' : 'wh'}"><span data-pop>${m.hg}</span><i>-</i><span data-pop>${m.ag}</span></span>`}${tcol(m.away, 62)}</div>
    ${m.scorer ? `<div class="mu" style="text-align:center;margin-top:10px"><i class="ti ti-ball-football"></i> أول جون: ${esc(m.scorer)}</div>` : ''}</div><div class="tkt-cut"></div><div class="tkt-b">`;
  const p = m.mypts ? m.mypts.s + m.mypts.g : null;
  const jok = r.joker === m.id;
  const pv = live ? provisional(m, m.my, jok) : null;
  x += `<div class="myrow"><span class="row" style="gap:10px">${av(me, 38)}<span>${m.my ? `<span class="mu" style="display:block">توقعك${m.my.sname ? ' · ' + esc(m.my.sname) : m.my.none ? ' · مفيش أهداف' : ''}</span>${sc(m.my.h, m.my.a, 26)}` : '<span class="mu" style="font-size:14px">ماتوقعتش الماتش ده</span>'}</span>${jok && m.my ? `<span class="pill solid" style="--c:var(--gold)">${X2}</span>` : ''}</span>
    ${fin && m.mypts ? `<span class="stamp ${m.mypts.exact ? 'full' : ''}" style="--c:${ptsColor(m.mypts.exact, p)}">+${p}</span>` : pv != null ? `<span class="pill ${pv ? 'ok' : ''}">لو خلص كده ${P(pv)}</span>` : ''}</div>`;
  const picks = (m.picks || []).filter((q) => q.m !== me && M[q.m]);
  if (picks.length) {
    x += `<div class="mu" style="margin:16px 2px 4px">الشلة توقعت إيه</div>`;
    x += picks.map((q) => {
      let chip = '';
      if (q.h == null) chip = stk('simeone', 'sm');
      else if (fin) chip = `<span class="pts" style="--c:${ptsColor(q.exact, q.pts)}">+${q.pts || 0}</span>`;
      else if (live) { const v = provisional(m, q, q.joker); chip = `<span class="pill ${v ? 'ok' : ''}" style="padding:1px 8px">${P(v)}</span>`; }
      return `<div class="prow" data-k="${q.m}"><span class="row">${av(q.m, 32)}<span class="nm clip" style="max-width:130px">${nm(q.m)}</span>${q.joker ? `<span class="pill solid" style="--c:var(--gold);padding:1px 7px">${X2}</span>` : ''}</span><span class="row">${q.h != null ? sc(q.h, q.a, 20) : ''}${chip}</span></div>`;
    }).join('');
  }
  return x + `</div></div>`;
}

async function save() {
  const r = rnd(), m = r.matches[S.pi], d = draftOf(m);
  if (S.busy) return;
  S.busy = true; render();
  try {
    const op = await rpc('save_prediction', { p_token: TOKEN, p_match: m.id, p_home: d.h, p_away: d.a, p_scorer: d.sid || null, p_none: !!d.none });
    const first = !m.my;
    m.my = { h: d.h, a: d.a, sid: d.sid || null, sname: d.sname || null, none: !!d.none };
    m.opinion = op;
    if (first) r.missing = r.missing.map((x) => (x.m === S.st.me.id ? { m: x.m, n: x.n - 1 } : x)).filter((x) => x.n > 0);
    S.justSaved = m.id; S.busy = false;
    render();
    FX.haptic('ok');
    const ink = app.querySelector('.ink'), tk = app.querySelector('.tkt');
    setTimeout(() => {
      FX.thud(tk);
      if (ink) { const b = ink.getBoundingClientRect(); FX.confetti({ x: (b.left + b.width / 2) / innerWidth, y: (b.top + b.height / 2) / innerHeight, count: 36, power: 8, spread: 6.283, colors: ['#3BF0B5', '#FFFFFF', '#FFB224'] }); }
    }, 240);
    setTimeout(() => { if (S.justSaved === m.id) S.justSaved = null; }, 1200);
    if (first && !r.matches.some((q) => q.open && !q.my)) setTimeout(() => toast('خلصت توقعات الجولة كلها 👏'), 900);
  } catch (e) {
    S.busy = false; render();
    toast(errText(e), true); FX.shake(app.querySelector('.tkt'));
    if (e.code === 'locked') load(true);
  }
}
function step(el, dv) {
  const m = rnd().matches[S.pi];
  if (!m || !m.open) return;
  const d = draftOf(m), k = el.dataset.s, nv = Math.max(0, Math.min(15, d[k] + dv));
  if (nv === d[k]) { FX.shake(el.closest('.stp')); return; }
  d[k] = nv;
  FX.haptic('tick');
  render();
  FX.roll(document.getElementById('dg-' + k), dv);
}

async function scorerSheet() {
  const m = rnd().matches[S.pi];
  sheet(`<div class="ttl">أول هداف في الماتش</div><div class="empty">بنجيب اللعيبة...</div>`);
  let list = S.squads[m.id];
  if (!list) {
    try { list = S.squads[m.id] = await rpc('get_squads', { p_token: TOKEN, p_match: m.id }); } catch (e) { closeSheet(); return toast(errText(e), true); }
  }
  if (!sheetOpen()) return;
  const d = draftOf(m);
  const pos = { F: 'هجوم', M: 'وسط', D: 'دفاع' };
  const grp = (team) => {
    const ps = list.filter((p) => p.team === team.id);
    if (!ps.length) return `<div class="mu" style="padding:8px">مفيش تشكيلة متاحة لـ ${esc(tname(team))}</div>`;
    return ps.map((p) => `<button class="${d.sid === p.id ? 'on' : ''}" data-act="pick-scorer" data-v="${p.id}" data-n="${esc(p.name)}">${crest(team, 28)}<span style="flex:1;font-weight:600">${esc(p.name)}</span><span class="mu">${esc(pos[p.pos] || '')} ${p.no ? LTR('#' + esc(p.no)) : ''}</span></button>`).join('');
  };
  sheet(`<div class="ttl">أول هداف في الماتش <span class="pill ok">${P(2)}</span></div>
    <div class="row" style="gap:8px;margin-bottom:12px"><button class="b3" style="flex:1;${d.none ? 'box-shadow:inset 0 0 0 2px var(--mint)' : ''}" data-act="pick-scorer" data-v="none"><i class="ti ti-ball-football-off"></i> مفيش أهداف</button><button class="b3" style="flex:1" data-act="pick-scorer" data-v="">من غير بونص</button></div>
    <div class="plist"><div class="h" style="font-size:18px;margin:6px 0">${esc(tname(m.home))}</div>${grp(m.home)}<div class="h" style="font-size:18px;margin:14px 0 6px">${esc(tname(m.away))}</div>${grp(m.away)}</div>`);
}

// ---------- table ----------
function table() {
  const i = { r: 0, p: 1, s: 2 }[S.tbl];
  const tb = (v, t) => `<button class="${S.tbl === v ? 'on' : ''}" data-act="tbl" data-v="${v}">${t}</button>`;
  let x = `<div class="sb pgh" data-k="ph" style="margin-bottom:10px"><span class="h pt">الترتيب</span></div>
    <div class="seg" data-k="seg" style="--i:${i}">${tb('r', 'الجولة')}${tb('p', 'اللي فاتت')}${tb('s', 'الموسم')}</div>`;
  if (S.tbl === 's') return x + seasonTable();
  const r = S.tbl === 'r' ? S.st.round : S.st.prev;
  if (!r) return x + `<div class="cd empty" data-k="t-none"><i class="ti ti-podium"></i>${S.tbl === 'p' ? 'دي أول جولة، مفيش جولة فاتت' : 'لسه مفيش جولة'}</div>`;
  if (packFor(r)) {
    return x + `<div class="cd" data-k="t-pack${r.id}" style="text-align:center;padding:20px 14px"><div class="h" style="font-size:24px">الجولة ${r.number} خلصت!</div><div class="mu" style="font-size:13px;margin-bottom:6px">ترتيبك ولقبك جوه الباكو، افتحه الأول</div>
      <button data-act="pack" data-v="${r.id}" aria-label="افتح الباكو" style="display:block;margin:16px auto 20px">${packHTML(r, 'bob')}</button>
      <button class="b1" data-act="pack" data-v="${r.id}"><i class="ti ti-sparkles"></i> افتح باكو الجولة</button>
      <button class="lnk" data-act="skip-pack" data-v="${r.id}">وريني الترتيب على طول</button></div>`;
  }
  x += `<div class="tsum" data-k="ts${r.id}"><span class="h" style="font-size:20px;color:var(--ink)">الجولة ${r.number}</span><span class="pill ${r.done ? '' : 'lv'}">${r.done ? 'خلصت' : '<span class="pl"></span> شغّالة'}</span></div>`;
  return x + roundTable(r);
}
function podium(rows, label, key) {
  const col = (q, pos) => {
    if (!q) return '<div class="pod-c"></div>';
    const first = pos === 1, cls = Math.min(3, q.rank || pos);
    return `<div class="pod-c p${cls}"><div class="who">${cls === 1 && q.pts > 0 ? ART.emblem('crown', 'crown') : ''}${av(q.m, first ? 68 : 54, cls === 1 ? 'var(--gold)' : '')}<span class="nm clip">${nm(q.m)}</span><div class="lab">${label(q)}</div></div>
      <div class="pod-b"><span class="rk">${q.rank || pos}</span><span class="pt"><span class="led" data-pop>${q.pts}</span>نقطة</span></div></div>`;
  };
  return `<div class="pod" data-k="${key}">${col(rows[1], 2)}${col(rows[0], 1)}${col(rows[2], 3)}</div>`;
}
function ranked(list) {
  let rank = 0, last = null;
  return list.map((q, i) => { if (q.pts !== last) { rank = i + 1; last = q.pts; } return Object.assign({}, q, { rank }); });
}
function roundTable(r) {
  const me = S.st.me.id, tt = {};
  for (const t of r.titles) (tt[t.m] = tt[t.m] || []).push(t.t);
  if (!r.table.length) return `<div class="cd empty" data-k="t-wait"><i class="ti ti-hourglass"></i>لسه مفيش ماتش خلص في الجولة دي.<br>الترتيب هيتحسب أول ما أول ماتش يخلص.</div>`;
  const rows = ranked(r.table.filter((q) => q.pred > 0 && M[q.m]));
  const sims = r.table.filter((q) => q.pred === 0 && M[q.m]);
  const lab = (q) => (tt[q.m] || []).filter((k) => k !== 'simeone').map((k, i) => stk(k, 'sm' + (i % 2 ? ' alt' : ''))).join('') || (q.exact ? stk('exact', 'sm') : '');
  let x = podium(rows, lab, 'pod' + r.id);
  x += rows.slice(3).map((q) => `<div class="lr ${q.m === me ? 'me' : ''}" data-k="${q.m}"><span class="rk">${q.rank}</span>${av(q.m, 34)}<span class="nm"><span class="clip" style="max-width:130px">${nm(q.m)}</span>${lab(q)}</span><span class="p led" data-pop>${q.pts}</span></div>`).join('');
  x += sims.map((q) => `<div class="lr sim" data-k="${q.m}"><i class="ti ti-zzz" style="color:var(--violet);font-size:20px;width:20px;text-align:center"></i>${av(q.m, 34)}<span class="nm"><span class="clip" style="max-width:130px">${nm(q.m)}</span></span>${(tt[q.m] || []).includes('simeone') ? stk('simeone', 'sm') : '<span class="mu">ماتوقعش</span>'}</div>`).join('');
  const simPred = rows.filter((q) => (tt[q.m] || []).includes('simeone'));
  if (simPred.length) x += `<div class="mu" data-k="simline" style="text-align:center;margin-top:10px">${stk('simeone', 'sm')} <span style="margin-inline-start:4px">الجولة دي: ${simPred.map((q) => nm(q.m)).join('، ')}</span></div>`;
  return x;
}
function seasonTable() {
  const me = S.st.me.id, rows = S.st.season.filter((q) => M[q.m]);
  if (!rows.length || !rows.some((q) => q.pts > 0)) return `<div class="cd empty" data-k="s-none"><i class="ti ti-podium"></i>الموسم لسه في أوله.<br>أول ما أول ماتش يخلص، ترتيب الموسم هيظهر هنا.</div>`;
  const arrow = (q) => q.prev > q.rank ? '<i class="ti ti-trending-up" style="color:var(--mint);font-size:18px"></i>' : q.prev < q.rank ? '<i class="ti ti-trending-down" style="color:#FF7A6E;font-size:18px"></i>' : '';
  let x = podium(rows, arrow, 'pods');
  x += rows.slice(3).map((q) => `<div class="lr ${q.m === me ? 'me' : ''}" data-k="${q.m}"><span class="rk">${q.rank}</span>${av(q.m, 34)}<span class="nm"><span class="clip" style="max-width:150px">${nm(q.m)}</span>${arrow(q)}</span><span class="p led" data-pop>${q.pts}</span></div>`).join('');
  return x;
}

// ---------- cabinet ----------
function cab() {
  const st = S.st, me = st.me, c = st.cabinet[me.id] || {};
  const srow = st.season.find((q) => q.m === me.id) || {};
  const mem = M[me.id] || me, col = hexOk(mem.color) ? mem.color : '#B88CFF';
  let x = `<div class="pcw" data-k="pc"><div class="pc holo" data-tilt style="--c1:${col}59">
    <button class="ph-b" data-act="photo" aria-label="صورتك">${av(me.id, 86, '#fff')}<span class="cam"><i class="ti ti-camera"></i></span></button>
    <div style="flex:1;min-width:0"><div class="nm clip">${esc(me.name)}</div>
      <div class="st"><div><span class="led g2">${(st.season.some((q) => q.pts > 0) && srow.rank) || '-'}</span><span class="mu">المركز</span></div><div><span class="led g2 mi" data-pop>${srow.pts || 0}</span><span class="mu">نقطة</span></div></div></div>
    <button class="xb" data-act="profile" aria-label="عدّل بياناتك" style="align-self:flex-start;color:var(--ink);background:rgba(255,255,255,.1)"><i class="ti ti-pencil"></i></button></div></div>`;
  const hints = [];
  if (!mem.avatar) hints.push('<button class="lnk" data-act="photo"><i class="ti ti-camera-plus"></i> حط صورتك عشان الشلة تعرفك</button>');
  if (FX.needsAsk && !S.motion) hints.push('<button class="lnk" data-act="motion"><i class="ti ti-sparkles"></i> خلّي الكارت يلمع مع حركة الموبايل</button>');
  if (hints.length) x += `<div data-k="hints" style="text-align:center;margin-bottom:4px">${hints.join('')}</div>`;
  x += `<div class="ttl" data-k="at">خزانة ألقابك</div><div class="album" data-k="album">${['fahl', 'naeb', 'exact', 'joker', 'abugesa', 'simeone'].map((k, i) => {
    const n = c[k] || 0;
    return `<div class="slot ${n ? 'got holo' : 'no'}" ${n ? 'data-tilt' : ''} style="--c:${TITLE[k].c};--r:${[-3, 2, -1.5, 2.5, -2, 3][i]}deg">${ART.emblem(k)}<b>${TITLE[k].t}</b>${n ? `<span class="cnt">×${n}</span>` : ''}</div>`;
  }).join('')}</div>`;
  x += seasonPicksCard() + partyCard() + shillaCabinet();
  x += `<div class="ttl" data-k="st">الإعدادات</div>` + notifCard();
  if (S.glinked === false) x += `<div class="cd" data-k="glink" style="padding:14px"><div style="font-weight:700;margin-bottom:4px">اربط حسابك بجوجل</div><div class="mu" style="margin-bottom:10px">عشان تدخل بضغطة من أي موبايل من غير الرقم السري</div>${GBOX('gbtn-link')}</div>`;
  if (me.admin) x += `<button class="nudge mi" data-k="adm" data-act="tab" data-v="dash"><i class="ti ti-shield-check"></i><div class="tx"><b>لوحة الأدمن</b><span>مين اتوقّع، الأعضاء، الإشعارات والتحكم</span></div><i class="ti ti-chevron-left" style="color:var(--mu2)"></i></button>`;
  x += `<div class="row" data-k="out" style="justify-content:center;margin:18px 0 6px"><button class="b3" data-act="logout"><i class="ti ti-logout"></i> خروج</button></div>`;
  return x;
}
function teamById(id) {
  const o = S.st.picks.options || {};
  for (const k in o) { const t = o[k].find((q) => q.id === id); if (t) return t; }
  return null;
}
function seasonPicksCard() {
  const p = S.st.picks, mine = p.mine || {};
  const slot = (k, label, pts) => {
    const t = mine[k] && teamById(mine[k]);
    return `<div class="s">${t ? crest(t, 52) : '<div class="q">؟</div>'}<span class="mu">${label}</span><span class="clip" style="font-size:12px;font-weight:700;max-width:100%">${t ? esc(tname(t)) : '—'}</span><span class="pill yl">${P(pts)}</span></div>`;
  };
  let x = `<div class="cd" data-k="sp"><div class="sb" style="margin-bottom:12px"><span class="h" style="font-size:20px">توقعات الموسم</span>${p.open ? `<button class="b3 am" data-act="picks"><i class="ti ti-pencil"></i> ${mine.cl || mine.pl || mine.laliga ? 'غيّر' : 'اختار'}</button>` : '<span class="pill"><i class="ti ti-lock"></i> اتقفلت</span>'}</div>
    <div class="picks3">${slot('cl', 'الأبطال', 30)}${slot('pl', 'البريميرليج', 20)}${slot('laliga', 'الليجا', 20)}</div>`;
  if (p.open) x += `<div class="mu" style="text-align:center;margin-top:10px">بتتقفل ${esc(fmtDate.format(new Date(p.lock)))}، ومحدش هيشوف اختيارك غير بعد القفل</div>`;
  else if (p.all && p.all.length) {
    x += `<div class="mu" style="margin:14px 0 4px">الشلة اختارت</div>` + p.all.filter((q) => M[q.m]).map((q) => `<div class="prow"><span class="row">${av(q.m, 30)}<span class="nm clip" style="max-width:150px">${nm(q.m)}</span></span><span class="row" style="gap:4px">${['cl', 'pl', 'laliga'].map((k) => { const t = q[k] && teamById(q[k]); return t ? crest(t, 28) : '<span class="mu" style="width:28px;text-align:center">—</span>'; }).join('')}</span></div>`).join('');
  }
  return x + `</div>`;
}
function partyCard() {
  const end = new Date(S.st.picks.end);
  const days = Math.ceil((end - Date.now()) / 86400000);
  if (days > 0) return `<div class="cd setrow" data-k="party"><i class="ti ti-confetti" style="color:var(--gold);font-size:36px"></i><div class="tx"><span class="led g2" style="font-size:36px;line-height:1;vertical-align:middle">${days}</span> <span style="font-size:14px;font-weight:600">يوم على حفلة آخر الموسم والجوايز</span></div></div>`;
  const s = S.st.season.filter((q) => M[q.m]);
  if (!s.length) return '';
  const first = s.filter((q) => q.rank === 1), lastPts = s[s.length - 1].pts, last = s.filter((q) => q.pts === lastPts);
  const cb = S.st.cabinet;
  const most = (k) => { let b = null; for (const q of s) { const v = (cb[q.m] || {})[k] || 0; if (v && (!b || v > b.v)) b = { m: q.m, v }; } return b; };
  const award = (k, title, ids, sub) => ids.length ? `<div class="prow"><span class="row" style="gap:10px"><span style="width:44px;height:44px;border-radius:50%;background:${TITLE[k].c};border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;flex-shrink:0">${ART.emblem(k).replace('class="em"', 'class="em" style="width:28px;height:28px"')}</span><span><span class="h" style="font-size:18px;display:block;line-height:1.2">${title}</span><span class="mu">${sub || ''}</span></span></span><span class="avs">${ids.slice(0, 4).map((id) => av(id, 36)).join('')}</span></div>` : '';
  const ex = most('exact'), sim = most('simeone'), jk = most('joker');
  return `<div class="cd" data-k="party" style="box-shadow:0 0 0 2px var(--gold),0 0 24px rgba(255,200,61,.4)"><div class="neon am" style="font-size:36px;text-align:center;line-height:1.5">حفلة آخر الموسم</div>
    ${award('fahl', 'فحل الموسم', first.map((q) => q.m), first.length ? first[0].pts + ' نقطة' : '')}
    ${award('abugesa', 'أبو جيصة الموسم', last.map((q) => q.m), lastPts + ' نقطة')}
    ${ex ? award('exact', 'ملك اتنين قبص هنا', [ex.m], ex.v + ' مرة') : ''}
    ${jk ? award('joker', 'ملك الجوكر', [jk.m], jk.v + ' مرة') : ''}
    ${sim ? award('simeone', 'عادل سيميوني الموسم', [sim.m], sim.v + ' جولة') : ''}</div>`;
}
function shillaCabinet() {
  const s = S.st.season.filter((q) => M[q.m]);
  if (s.length < 2) return '';
  const cb = S.st.cabinet;
  const ic = (k, v) => v ? `<span class="stk sm ic" style="--c:${TITLE[k].c}">${ART.emblem(k)}${v}</span>` : '';
  return `<div class="ttl" data-k="sht">خزانة الشلة</div><div class="cd pad0" data-k="shc">${s.map((q) => { const c = cb[q.m] || {}; const icons = ['fahl', 'naeb', 'exact', 'joker', 'abugesa', 'simeone'].map((k) => ic(k, c[k])).join(''); return `<div class="prow" data-k="${q.m}"><span class="row">${av(q.m, 32)}<span class="nm clip" style="max-width:120px">${nm(q.m)}</span></span><span class="row" style="gap:4px;flex-wrap:wrap;justify-content:flex-end">${icons || '<span class="mu">لسه</span>'}</span></div>`; }).join('')}</div>`;
}

// ---------- notifications (every member) ----------
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function b64u(s) {
  const p = '='.repeat((4 - (s.length % 4)) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
const swReady = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('sw')), 6000))]);
async function fnCall(name, body) {
  let r;
  try {
    r = await fetch(`${SB}/functions/v1/${name}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch (e) { const er = new Error('net'); er.code = 'net'; throw er; }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) { const er = new Error(d.error || 'net'); er.code = d.error || 'net'; throw er; }
  return d;
}
const pushFn = (body) => fnCall('push', body);
async function savePushSub(sub) {
  const j = sub.toJSON();
  await rpc('save_push', { p_token: TOKEN, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
}
async function checkPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    S.push = isIOS && !isStandalone() ? 'ios' : 'unsupported'; return;
  }
  if (Notification.permission === 'denied') { S.push = 'denied'; return; }
  try {
    const sub = await (await swReady()).pushManager.getSubscription();
    if (sub && Notification.permission === 'granted') { S.push = 'on'; savePushSub(sub).catch(() => {}); } else S.push = 'off';
  } catch (e) { S.push = 'off'; }
}
async function enablePush(el) {
  if (S.push === 'ios') { installSheet(); return; }
  if (S.push === 'unsupported') { toast('المتصفح ده مش بيدعم الإشعارات، جرب Chrome', true); return; }
  if (el) el.disabled = true;
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      S.push = perm === 'denied' ? 'denied' : 'off'; render();
      toast('من غير إذن الإشعارات مش هيوصلك حاجة', true); return;
    }
    const reg = await swReady();
    const key = await rpc('vapid_public');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(key) });
    await savePushSub(sub);
    S.push = 'on'; render();
    toast('الإشعارات اشتغلت! هنفكّرك قبل ما الماتشات تقفل');
    FX.haptic('ok'); FX.confetti({ y: 0.12, count: 60, power: 10, colors: ['#5C8DFF', '#FFFFFF', '#FFB224'] });
    pushFn({ mode: 'test', token: TOKEN }).catch(() => {});
  } catch (e) {
    toast('الإشعارات مش راضية تشتغل هنا، جرب تاني أو من Chrome', true);
  } finally { if (el) el.disabled = false; }
}
async function disablePush() {
  try {
    const sub = await (await swReady()).pushManager.getSubscription();
    if (sub) { await rpc('drop_push', { p_token: TOKEN, p_endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
  } catch (e) { /* nothing to undo */ }
  S.push = 'off'; closeSheet(); render(); toast('الإشعارات وقفت');
}
function pushBanner() {
  if (S.push !== 'off' || LS.get('fz_nopush')) return '';
  return `<div class="nudge" data-k="n-push"><i class="ti ti-bell-ringing"></i><div class="tx"><b>فعّل الإشعارات</b><span>هنفكّرك قبل ما الماتشات تقفل، عشان ماتبقاش عادل سيميوني</span></div>
    <button class="b3 bl" data-act="push-on">فعّل</button><button class="xb" data-act="nopush" aria-label="اقفل"><i class="ti ti-x"></i></button></div>`;
}
function notifCard() {
  const st = S.push;
  if (!st) return '';
  const b = {
    on: ['ti-bell-check', 'var(--mint)', 'الإشعارات شغّالة', 'هيوصلك تنبيه قبل ما الماتشات تقفل', '<button class="b3" data-act="push-test">جرّب</button><button class="b3" data-act="push-off-ask">وقّف</button>'],
    off: ['ti-bell', '#9DBBFF', 'الإشعارات مقفولة', 'فعّلها عشان نفكّرك قبل القفل', '<button class="b3 bl" data-act="push-on">فعّل</button>'],
    denied: ['ti-bell-off', '#FF7A6E', 'إنت قافل الإشعارات', 'افتحها من إعدادات الموقع في المتصفح (علامة القفل جنب اللينك)', ''],
    ios: ['ti-device-mobile', 'var(--gold)', 'الإشعارات على الآيفون', 'لازم تثبّت فسيازي على الشاشة الرئيسية الأول وتفتحه من الأيقونة', '<button class="b3 bl" data-act="install">إزاي؟</button>'],
    unsupported: ['ti-bell-off', 'var(--mu)', 'الإشعارات مش مدعومة', 'المتصفح ده مش بيدعم الإشعارات، جرب Chrome', ''],
  }[st];
  return `<div class="cd setrow" data-k="notif"><i class="ti ${b[0]}" style="color:${b[1]}"></i><div class="tx"><b>${b[2]}</b><span class="mu">${b[3]}</span></div>${b[4] ? `<div class="row" style="gap:6px;flex-shrink:0">${b[4]}</div>` : ''}</div>`;
}
// how to put the app on the home screen (iPhone needs Safari's share sheet; Android usually offers its own prompt)
function installSheet() {
  if (S.installEvt) { S.installEvt.prompt(); S.installEvt = null; return; }
  const steps = isIOS
    ? [['ti-brand-safari', 'افتح فسيازي من <b>Safari</b> (مش من جوه واتساب أو أي أبلكيشن تاني)'], ['ti-share-2', 'دوس زرار <b>المشاركة</b> اللي تحت في النص (المربع اللي طالع منه سهم)'], ['ti-square-plus', 'انزل شوية واختار <b>إضافة إلى الشاشة الرئيسية</b>'], ['ti-bell-ringing', 'افتح فسيازي من الأيقونة الجديدة، وفعّل الإشعارات']]
    : [['ti-brand-chrome', 'افتح فسيازي من <b>Chrome</b>'], ['ti-dots-vertical', 'دوس على <b>التلت نقط</b> اللي فوق'], ['ti-device-mobile-down', 'اختار <b>تثبيت التطبيق</b> أو <b>إضافة إلى الشاشة الرئيسية</b>'], ['ti-bell-ringing', 'افتحه من الأيقونة الجديدة، وفعّل الإشعارات']];
  sheet(`<div class="ttl">نزّل فسيازي على موبايلك</div><div class="mu" style="text-align:center">أيقونة على الشاشة، شاشة كاملة، وإشعارات قبل القفل</div>
    <div class="steps">${steps.map((s) => `<div class="st"><div>${s[1]}</div><i class="ti ${s[0]}"></i></div>`).join('')}</div>
    <button class="b1" data-act="close">تمام</button>`);
}

// ---------- profile photos ----------
const avatarFn = (body) => fnCall('avatar', body);
function squareJpeg(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const side = Math.min(im.naturalWidth, im.naturalHeight), out = 320;
      const c = document.createElement('canvas'); c.width = out; c.height = out;
      const g = c.getContext('2d');
      g.fillStyle = '#130A1E'; g.fillRect(0, 0, out, out);
      // center square crop, a little higher than the middle so faces stay in frame
      const sx = (im.naturalWidth - side) / 2, sy = Math.max(0, (im.naturalHeight - side) * 0.35);
      g.drawImage(im, sx, sy, side, side, 0, 0, out, out);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.85));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
    im.src = url;
  });
}
function pickPhoto(member) {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    toast('بنرفع الصورة...');
    try {
      const image = await squareJpeg(f);
      const d = await avatarFn({ token: TOKEN, member: member || null, image });
      const id = member || S.st.me.id;
      if (M[id]) M[id].avatar = d.url;
      closeSheet(); toast('الصورة اتحطت 📸'); render(); load(true); if (S.adm) loadAdmin(true);
    } catch (e) { toast(e.code === 'image' || e.message === 'image' ? 'الصورة دي مش نافعة، جرب صورة تانية' : errText(e), true); }
  };
  inp.click();
}
async function deletePhoto(member) {
  try {
    await avatarFn({ token: TOKEN, member: member || null, image: null });
    const id = member || S.st.me.id;
    if (M[id]) M[id].avatar = null;
    closeSheet(); toast('الصورة اتشالت'); render(); load(true); if (S.adm) loadAdmin(true);
  } catch (e) { toast(errText(e), true); }
}

// ---------- admin dashboard ----------
function ago(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 90) return 'دلوقتي';
  if (s < 3600) { const m = Math.round(s / 60); return m <= 10 ? `من ${m} دقايق` : `من ${m} دقيقة`; }
  if (s < 86400) { const h = Math.round(s / 3600); return h === 1 ? 'من ساعة' : h === 2 ? 'من ساعتين' : h <= 10 ? `من ${h} ساعات` : `من ${h} ساعة`; }
  const d = Math.round(s / 86400); return d === 1 ? 'من يوم' : d === 2 ? 'من يومين' : d <= 10 ? `من ${d} أيام` : `من ${d} يوم`;
}
async function loadAdmin(quiet) {
  if (S.admLoading) return;
  S.admLoading = true;
  try {
    const [o, p] = await Promise.all([rpc('admin_overview', { p_token: TOKEN }), rpc('admin_push_status', { p_token: TOKEN })]);
    o.push = p; S.adm = o;
    if (S.tab === 'dash') render();
  } catch (e) { if (!quiet) toast(errText(e), true); }
  finally { S.admLoading = false; }
}
const QUICK = ['يلا اتوقّع يا عادل سيميوني 😂', 'الجولة بتقفل قرّب، الحق ⏰', 'النتايج نزلت، شوف الترتيب 👀', 'متنساش توقعات الموسم 🏆'];
function admMissing() {
  const a = S.adm, r = a.round;
  if (!r) return [];
  const open = r.matches.filter((m) => m.open);
  return a.members.filter((mb) => M[mb.id] && open.some((m) => !m.done.includes(mb.id)));
}
const quickChips = () => `<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">${QUICK.map((q, i) => `<button class="pill" style="font-size:13px;padding:5px 11px;color:var(--ink)" data-act="quick" data-v="${i}">${esc(q)}</button>`).join('')}</div>`;
function dash() {
  const a = S.adm;
  let x = `<div class="sb pgh" data-k="ph" style="margin-bottom:12px"><span class="h pt">لوحة الأدمن</span><button class="b3" data-act="adm-refresh"><i class="ti ti-refresh"></i> حدّث</button></div>`;
  if (!a) { setTimeout(() => loadAdmin(), 0); return x + `<div class="cd empty" data-k="ld"><i class="ti ti-loader-2"></i>بنجيب البيانات...</div>`; }
  const mem = a.members.filter((m) => M[m.id]), n = mem.length, on = new Set(a.push.on);
  const r = a.round, ms = r ? r.matches : [];
  const fullRound = mem.filter((m) => ms.length && m.round_done >= ms.length).length;
  const season = mem.filter((m) => m.season === 3).length;
  const stat = (icon, color, label, val, tot) => `<div class="cd" style="margin:0;padding:10px 12px;display:flex;align-items:center;gap:10px"><i class="ti ${icon}" style="font-size:28px;color:${color};flex-shrink:0"></i><div style="min-width:0"><div class="led g2" style="font-size:32px;line-height:1"><span class="ltr">${val}<span style="font-size:19px;opacity:.6">/${tot}</span></span></div><div class="mu clip">${label}</div></div></div>`;
  x += `<div class="grid2" data-k="stats" style="margin-bottom:6px">${stat('ti-users', 'var(--amber)', 'في الشلة', n, a.max)}${stat('ti-ball-football', 'var(--mint)', 'خلّصوا الجولة', fullRound, n)}${stat('ti-trophy', 'var(--gold)', 'اختاروا الموسم', season, n)}${stat('ti-bell-ringing', '#9DBBFF', 'مفعّلين الإشعارات', mem.filter((m) => on.has(m.id)).length, n)}</div>`;

  // the round: who predicted each match (never the score before kick-off)
  if (r) {
    const miss = admMissing();
    x += `<div class="ttl" data-k="rt">الجولة ${r.number} · مين اتوقّع؟</div><div class="cd" data-k="rc"><div class="mu" style="margin-bottom:4px"><i class="ti ti-eye-off"></i> قبل الماتش بتشوف مين اتوقّع بس. النتيجة اللي توقعها كل واحد بتبان للكل أول ما الماتش يبدأ.</div>`;
    x += ms.map((m) => {
      const done = mem.filter((mb) => m.done.includes(mb.id)), left = mem.filter((mb) => !m.done.includes(mb.id));
      const stp = m.open ? '<span class="pill ok">مفتوح</span>' : m.status === 'live' ? '<span class="pill lv"><span class="pl"></span> مباشر</span>' : `<span class="pill"><i class="ti ti-lock"></i> ${m.status === 'finished' ? 'خلص' : 'اتقفل'}</span>`;
      return `<div class="prow" data-k="${m.id}" style="display:block;padding:11px 0"><div class="sb"><span class="row">${crest(m.home, 26)}<span style="font-size:13px;font-weight:700">${esc(tname(m.home))} × ${esc(tname(m.away))}</span>${crest(m.away, 26)}</span><span class="led" style="font-size:24px;line-height:1"><span class="ltr">${done.length}<span style="font-size:15px;opacity:.6">/${n}</span></span></span></div>
        <div class="sb" style="margin-top:4px"><span class="mu">${esc(when(m.kickoff))}</span>${stp}</div>
        <div class="row" style="flex-wrap:wrap;gap:4px;margin-top:7px">${done.map((mb) => av(mb.id, 26)).join('')}${left.map((mb) => `<span style="opacity:.28">${av(mb.id, 26)}</span>`).join('')}</div>
        ${m.open && left.length ? `<div class="mu" style="margin-top:5px;color:var(--violet)"><i class="ti ti-zzz"></i> لسه: ${left.map((mb) => esc(mb.name)).join('، ')}</div>` : ''}</div>`;
    }).join('');
    if (miss.length) x += `<div class="row" style="margin-top:10px"><button class="b3 bl" style="flex:1" data-act="adm-push" data-v="missing"><i class="ti ti-bell-ringing"></i> نبّه اللي لسه (${miss.length})</button><button class="b3" style="flex:1" data-act="nag"><i class="ti ti-brand-whatsapp"></i> انكشهم واتساب</button></div>`;
    x += `</div>`;
  }

  // members
  x += `<div class="ttl" data-k="mt">الأعضاء</div><div class="cd pad0" data-k="mc">${mem.map((m) => {
    const chip = (ok, txt, cls) => `<span class="pill ${ok ? cls : ''}" style="padding:1px 7px">${txt}</span>`;
    return `<button class="prow" data-k="${m.id}" data-act="adm-member" data-v="${m.id}" style="width:100%;gap:10px;padding:10px 0;justify-content:flex-start">${av(m.id, 38)}<div style="flex:1;min-width:0"><div class="sb"><span class="nm clip">${esc(m.name)} ${m.admin ? '<i class="ti ti-shield-check" style="color:var(--mint)"></i>' : ''}</span><span class="mu" style="white-space:nowrap">${ago(m.seen)}</span></div>
      <div class="row" style="gap:4px;flex-wrap:wrap;margin-top:4px">${chip(ms.length && m.round_done >= ms.length, `<i class="ti ti-ball-football"></i>${LTR(m.round_done + '/' + ms.length)}`, 'ok')}${chip(m.season === 3, `<i class="ti ti-trophy"></i>${m.season === 3 ? 'الموسم' : LTR((m.season || 0) + '/3')}`, 'yl')}${chip(on.has(m.id), `<i class="ti ti-bell${on.has(m.id) ? '' : '-off'}"></i>`, 'bl')}${m.joker ? chip(true, '<i class="ti ti-cards"></i>جوكر', 'yl') : ''}${chip(m.google, m.google ? '<i class="ti ti-brand-google"></i>' : '<i class="ti ti-key"></i>', 'vi')}<span class="mu" style="margin-inline-start:auto">${m.pts} نقطة</span></div></div></button>`;
  }).join('')}</div>`;

  // send a notification
  const opts = `<option value="all">الشلة كلها</option><option value="missing">اللي لسه ماتوقعوش</option>` + mem.filter((m) => m.id !== S.st.me.id).map((m) => `<option value="${m.id}">${esc(m.name)}${on.has(m.id) ? '' : ' (مش مفعّل)'}</option>`).join('');
  x += `<div class="ttl" data-k="nt">ابعت إشعار</div><div class="cd" data-k="nc"><label class="mu" for="ptarget">لمين؟</label><select class="fld" id="ptarget" style="margin:4px 0 10px">${opts}</select>
    ${quickChips()}
    <textarea class="fld" id="pmsg" maxlength="180" rows="3" placeholder="اكتب رسالتك..."></textarea>
    <button class="b1" style="margin-top:10px" data-act="adm-send"><i class="ti ti-send"></i> ابعت</button>
    <div class="mu" style="margin-top:6px">بيوصل للي مفعّلين الإشعارات. والتذكير قبل القفل بساعة بيتبعت لوحده.</div></div>`;

  const log = a.push.log.filter((l) => M[l.m]).slice(0, 8);
  if (log.length) x += `<div class="cd pad0" data-k="lg"><div style="font-weight:700;padding-top:10px">آخر الإشعارات</div>${log.map((l) => `<div class="prow" style="display:block"><div class="sb"><span class="row" style="gap:6px">${av(l.m, 22)}<span style="font-size:13px;font-weight:600">${nm(l.m)}</span><span class="pill" style="padding:0 7px">${{ remind: 'تذكير أوتوماتيك', season: 'تذكير الموسم', admin: 'منك', test: 'تجربة' }[l.kind] || ''}</span></span><span class="mu">${ago(l.at)}</span></div><div class="mu">${esc(l.body || l.title)}</div></div>`).join('')}</div>`;

  // activity
  const acts = a.activity.filter((q) => M[q.m]).slice(0, 15);
  if (acts.length) x += `<div class="ttl" data-k="act">آخر النشاط</div><div class="cd pad0" data-k="acc">${acts.map((q) => `<div class="prow"><span class="row" style="gap:7px">${av(q.m, 26)}<span style="font-size:13px">${nm(q.m)} ${q.kind === 'pred' ? `اتوقّع ${esc(tname(q.home))} × ${esc(tname(q.away))}` : q.kind === 'season' ? 'سجّل توقعات الموسم' : 'دخل الشلة'}</span></span><span class="mu" style="white-space:nowrap">${ago(q.at)}</span></div>`).join('')}</div>`;

  // controls
  const link = APP_URL + '?i=' + a.invite;
  const lock = new Date(a.lock), lv = `${lock.getFullYear()}-${pad(lock.getMonth() + 1)}-${pad(lock.getDate())}T${pad(lock.getHours())}:${pad(lock.getMinutes())}`;
  x += `<div class="ttl" data-k="ct">التحكم</div><div class="cd" data-k="c1"><div style="font-weight:700;margin-bottom:6px">لينك الدعوة</div><div class="mu ltr" style="display:block;text-align:left;word-break:break-all;margin-bottom:10px">${esc(link)}</div>
    <div class="row" style="flex-wrap:wrap"><button class="b3 am" data-act="share-invite"><i class="ti ti-share"></i> ابعته للشلة</button><button class="b3" data-act="copy" data-v="${esc(link)}"><i class="ti ti-copy"></i> انسخ</button><button class="b3" data-act="adm-newlink"><i class="ti ti-refresh"></i> لينك جديد</button></div></div>
    <div class="cd" data-k="c2"><div style="font-weight:700;margin-bottom:4px">قفل توقعات الموسم</div><div class="mu" style="margin-bottom:8px">دلوقتي: ${esc(fmtDate.format(lock))} الساعة ${esc(fmtTime.format(lock))}</div>
    <div class="row"><input class="fld" type="datetime-local" id="plock" value="${lv}" style="flex:1;text-align:center;direction:ltr;font-size:16px"><button class="b3" data-act="adm-lock">غيّر</button></div></div>
    <div class="cd setrow" data-k="c3"><i class="ti ti-refresh-dot" style="color:#9DBBFF"></i><div class="tx"><b>حدّث الماتشات والنتايج</b><span class="mu">بيتحدثوا لوحدهم، ده لو حاسس إن في حاجة متأخرة</span></div><button class="b3" data-act="adm-sync">حدّث</button></div>`;
  x += bigMatchCard();
  return x;
}
function bigMatchCard() {
  const cands = (S.st.admin || {}).candidates || [];
  let x = `<div class="cd" data-k="c4"><div style="font-weight:700;margin-bottom:4px">ماتش القمة <i class="ti ti-flame" style="color:var(--gold)"></i></div><div class="mu" style="margin-bottom:6px">ماتشات دوري الأبطال الجاية من بره فرقنا، ضيف اللي يعجبك للجولة</div>`;
  x += cands.length ? cands.map((m) => `<div class="prow" data-k="${m.id}"><span><span class="row">${crest(m.home, 28)}<span style="font-size:13px;font-weight:600">${esc(tname(m.home))} و${esc(tname(m.away))}</span>${crest(m.away, 28)}</span><span class="mu">${esc(when(m.kickoff))}</span></span><button class="b3 ${m.big ? 'dngt' : 'am'}" data-act="big" data-v="${m.id}" data-on="${m.big ? 0 : 1}">${m.big ? 'شيله' : 'ضيفه'}</button></div>`).join('') : '<div class="mu">مفيش ماتشات أبطال في الأيام الجاية</div>';
  return x + `</div>`;
}
function memberSheet(id) {
  const a = S.adm, m = a.members.find((q) => q.id === id);
  if (!m) return;
  const on = a.push.on.includes(id), me = id === S.st.me.id;
  const ms = a.round ? a.round.matches : [];
  const row = (icon, label, val) => `<div class="prow"><span class="row" style="gap:6px"><i class="ti ${icon}" style="color:var(--mu)"></i><span style="font-size:13px">${label}</span></span><span style="font-size:13px;font-weight:700">${val}</span></div>`;
  S.target = id;
  sheet(`<div style="display:flex;flex-direction:column;align-items:center;gap:6px;margin-bottom:8px">${av(id, 64)}<div class="h" style="font-size:24px">${esc(m.name)} ${m.admin ? '<i class="ti ti-shield-check" style="color:var(--mint)"></i>' : ''}</div><div class="mu">دخل الشلة ${esc(fmtDate.format(new Date(m.joined)))} · آخر ظهور ${ago(m.seen)}</div></div>
    ${row('ti-login', 'بيدخل بـ', m.google ? 'جوجل' : 'اسم ورقم سري')}
    ${row('ti-bell', 'الإشعارات', on ? '<span style="color:var(--mint)">شغّالة</span>' : '<span style="color:#FF7A6E">مقفولة</span>')}
    ${row('ti-ball-football', 'توقعات الجولة', ms.length ? LTR(m.round_done + '/' + ms.length) + (m.joker ? ' · حط الجوكر' : '') : '—')}
    ${row('ti-trophy', 'توقعات الموسم', m.season === 3 ? 'اختار التلاتة' : `اختار ${LTR((m.season || 0) + '/3')}`)}
    ${row('ti-chart-bar', 'كل توقعاته', m.preds)}
    ${row('ti-star', 'نقطه', m.pts)}
    <div class="mu" style="margin:8px 0 12px"><i class="ti ti-eye-off"></i> اختياراته بتبان للكل بعد القفل: نتيجة كل ماتش أول ما يبدأ، والموسم بعد ${esc(fmtDate.format(new Date(a.lock)))}.</div>
    ${me ? '' : `<button class="b1" data-act="adm-push" data-v="${id}"><i class="ti ti-bell-ringing"></i> ابعتله إشعار</button>
    <div class="row" style="flex-wrap:wrap;margin-top:10px;justify-content:center"><button class="b3" data-act="photo" data-v="${id}"><i class="ti ti-camera"></i> ${M[id] && M[id].avatar ? 'غيّر صورته' : 'حط له صورة'}</button>${M[id] && M[id].avatar ? `<button class="b3 dngt" data-act="photo-del" data-v="${id}"><i class="ti ti-trash"></i> شيل صورته</button>` : ''}</div>
    <div class="row" style="flex-wrap:wrap;margin-top:10px;justify-content:center">${m.pin ? `<button class="b3" data-act="resetpin" data-v="${id}"><i class="ti ti-key"></i> رقم سري جديد</button>` : ''}<button class="b3" data-act="adm-admin" data-v="${id}" data-on="${m.admin ? 0 : 1}"><i class="ti ti-shield"></i> ${m.admin ? 'شيل الأدمن' : 'اعمله أدمن'}</button><button class="b3 dngt" data-act="kick" data-v="${id}"><i class="ti ti-user-x"></i> شيله</button></div>`}`);
}
function pushSheet(target) {
  const a = S.adm, name = target === 'missing' ? `اللي لسه ماتوقعوش (${admMissing().length})` : target === 'all' ? 'الشلة كلها' : esc((a.members.find((q) => q.id === target) || {}).name || '');
  const off = target !== 'missing' && target !== 'all' && !a.push.on.includes(target);
  S.pushTarget = target;
  sheet(`<div class="ttl">إشعار لـ ${name}</div>
    ${off ? '<div class="mu" style="text-align:center;color:#FF7A6E;margin-bottom:8px">مفعّلش الإشعارات، هنفتحلك واتساب تبعتهاله</div>' : ''}
    ${quickChips()}
    <textarea class="fld" id="smsg" maxlength="180" rows="3" placeholder="اكتب رسالتك...">${target === 'missing' ? esc(QUICK[0]) : ''}</textarea>
    <button class="b1" style="margin-top:10px" data-act="adm-send"><i class="ti ${off ? 'ti-brand-whatsapp' : 'ti-send'}"></i> ابعت</button>`);
}
async function admSend(el, target, msg, box) {
  el.disabled = true;
  try {
    const d = await pushFn({ mode: 'admin', token: TOKEN, target, body: msg });
    S.pushTarget = null;
    if (box && box.id === 'pmsg') box.value = '';
    if (!d.sent.length && !d.none.length) { closeSheet(); toast('مفيش حد يتبعتله دلوقتي'); return; }
    if (d.none.length) {
      S.waText = `${msg}\n${APP_URL}`;
      sheet(`<div class="ttl">${d.sent.length ? `وصل لـ ${d.sent.length} ✅` : 'محدش منهم مفعّل الإشعارات'}</div>
        <div class="mu" style="text-align:center;margin-bottom:14px">دول مفعّلوش الإشعارات: ${d.none.map(esc).join('، ')}</div>
        <button class="b1" data-act="wa-send"><i class="ti ti-brand-whatsapp"></i> ابعتلهم واتساب</button><button class="b2" style="margin-top:8px" data-act="close">خلاص</button>`);
    } else { closeSheet(); toast(`اتبعت! وصل لـ ${d.sent.length === 1 ? d.sent[0] : d.sent.length + ' من الشلة'}`); FX.haptic('ok'); }
    loadAdmin(true);
  } catch (e) { toast(errText(e), true); }
  finally { el.disabled = false; }
}

// ---------- the round pack: open it to see how your round went ----------
function openPack(rid) {
  const st = S.st, r = [st.round, st.prev].find((q) => q && String(q.id) === String(rid));
  if (!r || !r.done || document.querySelector('.pko')) return;
  const me = st.me.id, row = r.table.find((q) => q.m === me);
  if (!row) return;
  const rows = ranked(r.table.filter((q) => q.pred > 0 && M[q.m])), mine = rows.find((q) => q.m === me);
  const titles = r.titles.filter((t) => t.m === me).map((t) => t.t);
  const exact = r.matches.filter((m) => m.mypts && m.mypts.exact);
  const cards = [];
  cards.push({ c: '#3BF0B5', count: row.pts, html: `<div class="lb">جبت في الجولة ${r.number}</div><div class="big led g2 mi" id="pk-cnt">0</div><div class="mid">نقطة</div>
    <div class="mu">${row.pred} توقعات${row.exact ? ` · ${row.exact} بالظبط` : ''}${row.missed ? ` · نسيت ${row.missed}` : ''}</div>` });
  if (mine) cards.push({ c: '#FFB224', html: `<div class="lb">مركزك في الجولة</div><div class="big led g2">${mine.rank}</div><div class="mid">من ${rows.length}</div>` });
  if (exact.length) cards.push({ c: TITLE.exact.c, party: true, html: `${bigStk('exact', 150, true)}<div class="mid" style="margin-top:30px">${exact.length === 1 ? 'توقع بالظبط!' : exact.length + ' توقعات بالظبط!'}</div>
    <div class="mu">${exact.slice(0, 3).map((m) => `${esc(tname(m.home))} ${tsc(m.hg, m.ag)} ${esc(tname(m.away))}`).join('<br>')}</div>` });
  const LINES = {
    fahl: ['إنت فحل الجولة!', 'الشلة كلها وراك'], naeb: ['نائب فحل', 'قرّبت… الجاية ليك'],
    abugesa: ['أبو جيصة الجولة', 'معلش، الجاية أحسن'], simeone: ['عادل سيميوني ضرب', 'نسيت تتوقع يا معلم'],
  };
  for (const k of ['fahl', 'naeb', 'abugesa', 'simeone']) {
    if (!titles.includes(k)) continue;
    cards.push({ c: TITLE[k].c, party: k === 'fahl' || k === 'naeb', sad: k === 'abugesa', html: `<span class="${k === 'abugesa' ? 'flat' : ''}">${bigStk(k, 160, true)}</span><div class="neon ${TITLE[k].n}" style="font-size:33px;line-height:1.35;margin-top:34px">${LINES[k][0]}</div><div class="mu" style="font-size:13px">${LINES[k][1]}</div>` });
  }
  const fahl = r.titles.filter((t) => t.t === 'fahl' && M[t.m]).map((t) => t.m), abu = r.titles.filter((t) => t.t === 'abugesa' && M[t.m]).map((t) => t.m);
  cards.push({ c: '#FF2E97', html: `<div class="lb" style="color:var(--ink)">منصة الجولة ${r.number}</div>
    <div class="mini">${rows.slice(0, 3).map((q) => `<div class="r ${q.m === me ? 'me' : ''}"><span class="h" style="width:16px;font-size:18px;color:var(--mu)">${q.rank}</span>${av(q.m, 30)}<span class="clip" style="flex:1;text-align:start">${nm(q.m)}</span><span class="led" style="font-size:26px;line-height:1">${q.pts}</span></div>`).join('')}</div>
    ${fahl.length ? `<div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px;margin-top:6px">${stk('fahl', 'sm')}<span style="font-size:13px;font-weight:700">${names(fahl)}</span></div>` : ''}
    ${abu.length ? `<div class="row" style="justify-content:center;flex-wrap:wrap;gap:6px">${stk('abugesa', 'sm alt')}<span style="font-size:13px;font-weight:700">${names(abu)}</span></div>` : ''}` });

  const d = document.createElement('div');
  d.className = 'pko';
  d.innerHTML = `<button class="xb pko-x" data-pk="close" aria-label="اقفل"><i class="ti ti-x"></i></button>
    <div class="pko-h neon">باكو الجولة ${r.number}</div>
    <div class="rcw" id="pk-stage">${packHTML(r, 'bob')}</div>
    <div class="pko-f" id="pk-foot"><span>دوس على الباكو عشان تفتحه</span></div>`;
  document.body.appendChild(d);
  momentOn = true; // hold other celebrations until the pack is closed
  FX.haptic('tap');
  const stage = d.querySelector('#pk-stage'), foot = d.querySelector('#pk-foot');
  let idx = -1, busy = false, gone = false;
  const close = () => {
    if (gone) return;
    gone = true;
    d.classList.add('out');
    setTimeout(() => { d.remove(); render(); nextMoment(); }, 250);
  };
  const show = (i, first) => {
    idx = i;
    const c = cards[i], last = i === cards.length - 1;
    stage.querySelectorAll('.rc').forEach((n) => n.remove());
    const el = document.createElement('div');
    el.className = 'rc holo ' + (first ? 'first' : 'in');
    el.setAttribute('data-tilt', '');
    el.style.setProperty('--c', c.c); el.style.setProperty('--cg', c.c + '80'); el.style.setProperty('--ci', c.c + '1F');
    el.innerHTML = c.html;
    stage.appendChild(el);
    fixImgs(el);
    foot.innerHTML = `<div class="dots">${cards.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>` + (last
      ? `<div class="row" style="width:100%;margin-top:6px"><button class="b1" data-pk="table">شوف الترتيب</button><button class="b2" style="flex:.6" data-pk="close">تمام</button></div>`
      : '<span>دوس عشان تكمّل</span>');
    if (c.count != null) {
      const n = el.querySelector('#pk-cnt'), t0 = performance.now(), dur2 = FX.RM() ? 1 : Math.min(1400, 500 + c.count * 60);
      const stepFn = (t) => { const k = Math.min(1, (t - t0) / dur2); n.textContent = Math.round(c.count * (1 - Math.pow(1 - k, 3))); if (k < 1 && n.isConnected) requestAnimationFrame(stepFn); else if (n.isConnected) { FX.pop(n); FX.haptic('ok'); } };
      requestAnimationFrame(stepFn);
    } else FX.haptic(c.party ? 'big' : c.sad ? 'warn' : 'tap');
    if (c.party) setTimeout(() => FX.confetti({ y: 0.42, count: 120, colors: [c.c, '#FFFFFF', '#FFB224', '#FF2E97'] }), 350);
    busy = true; setTimeout(() => { busy = false; }, FX.RM() ? 200 : 550);
  };
  const advance = () => {
    if (busy || gone) return;
    if (idx === -1) {
      busy = true;
      LS.set('fz_pk_' + r.id, '1');
      const pk = stage.querySelector('.pack');
      pk.classList.remove('bob'); pk.classList.add('shk');
      FX.haptic('big');
      foot.innerHTML = '';
      setTimeout(() => {
        if (gone) return;
        stage.insertAdjacentHTML('beforeend', '<span class="flash"></span>');
        pk.classList.remove('shk'); pk.classList.add('open');
        FX.confetti({ y: 0.45, count: 90, power: 16, colors: ['#FF2E97', '#B13CFF', '#5C8DFF', '#FFFFFF', '#FFB224'] });
        setTimeout(() => { if (!gone) show(0, true); }, 420);
        setTimeout(() => { pk.remove(); const f = stage.querySelector('.flash'); if (f) f.remove(); }, 1100);
      }, FX.RM() ? 0 : 520);
      return;
    }
    if (idx >= cards.length - 1) return;
    busy = true;
    const cur = stage.querySelector('.rc');
    if (cur) cur.classList.add('away');
    setTimeout(() => { if (!gone) show(idx + 1, false); }, FX.RM() ? 0 : 260);
  };
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pk]');
    if (b && b.dataset.pk === 'close') return close();
    if (b && b.dataset.pk === 'table') { S.tab = 'table'; S.tbl = r === st.round ? 'r' : 'p'; close(); scrollTo(0, 0); return; }
    advance();
  });
}

// ---------- sheets ----------
function picksSheet() {
  const p = S.st.picks, o = p.options || {}, mine = { ...(p.mine || {}) };
  S.pickDraft = mine;
  const sec = (k, comp, label) => `<div class="h" style="font-size:18px;margin:14px 0 8px">${label}</div><div class="tgrid">${(o[comp] || []).map((t) => `<button class="${mine[k] === t.id ? 'on' : ''}" data-act="pick-team" data-c="${k}" data-v="${t.id}">${crest(t, 42)}<span>${esc(tname(t))}</span></button>`).join('') || '<span class="mu">لسه مفيش فرق</span>'}</div>`;
  sheet(`<div class="ttl">توقعات الموسم</div><div class="mu" style="text-align:center">اختار بطل كل بطولة، وتقدر تغيّر لحد ${esc(fmtDate.format(new Date(p.lock)))}</div>
    ${sec('cl', 'uefa.champions', `بطل دوري الأبطال <span class="pill yl">${P(30)}</span>`)}${sec('pl', 'eng.1', `بطل البريميرليج <span class="pill yl">${P(20)}</span>`)}${sec('laliga', 'esp.1', `بطل الليجا <span class="pill yl">${P(20)}</span>`)}
    <button class="b1" style="margin-top:18px" data-act="save-picks"><i class="ti ti-check"></i> سجّل</button>`);
}
function profileSheet() {
  const me = S.st.me;
  S.profColor = (M[me.id] || me).color;
  const has = (M[me.id] || {}).avatar;
  sheet(`<div class="ttl">بياناتك</div><div style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-bottom:14px">${av(me.id, 76)}<div class="row"><button class="b3" data-act="photo"><i class="ti ti-camera"></i> ${has ? 'غيّر صورتك' : 'حط صورتك'}</button>${has ? '<button class="b3 dngt" data-act="photo-del"><i class="ti ti-trash"></i> شيلها</button>' : ''}</div></div>
    <label class="mu" for="pname">اسمك في الشلة</label><input class="fld" id="pname" maxlength="16" value="${esc(me.name)}" style="margin:4px 0 14px">
    <div class="mu" style="margin-bottom:8px">لونك</div><div class="row" style="flex-wrap:wrap;gap:10px" id="pcolors">${COLORS.map((c) => `<button class="sw ${c === S.profColor ? 'on' : ''}" style="background:${c}" data-act="pcolor" data-v="${c}" aria-label="لون"></button>`).join('')}</div>
    <div class="err" id="perr" style="margin-top:6px"></div><button class="b1" data-act="save-profile"><i class="ti ti-check"></i> احفظ</button>`);
}
const confirmSheet = (title, sub, yes, act2, danger) => sheet(`<div class="ttl">${title}</div><div class="mu" style="text-align:center;margin-bottom:16px;font-size:13px">${sub}</div><div class="row"><button class="b2" data-act="close">لأ</button><button class="b1 ${danger ? 'dng' : ''}" data-act="${act2}">${yes}</button></div>`);

// ---------- auth screens ----------
const GOOGLE_CLIENT_ID = '992962955526-lm551hgc11aaed9a64rrak15g08rodut.apps.googleusercontent.com';
const invite = () => LS.get('fz_inv');
const LOGO = (sub) => `<div class="wel"><div class="logo neon flick">فسيازي</div><div class="tag">${sub || 'دوري توقعات الشلة'}</div>
  <div class="stks">${['fahl', 'exact', 'joker', 'abugesa', 'simeone'].map((k, i) => `<span class="stk ${i % 2 ? 'alt' : ''}" style="--c:${TITLE[k].c};--q:${i}">${ART.emblem(k)}${TITLE[k].t}</span>`).join('')}</div></div>`;
const GBOX = (id) => `<div id="${id}" class="gbox" data-keep style="display:flex;justify-content:center;min-height:46px"><span class="mu">بنجهز زرار جوجل...</span></div>`;
function authShell(html) {
  navEl.hidden = true;
  app.classList.add('auth');
  app.innerHTML = html;
}

// Google Identity Services: renders Google's own button; the ID token goes to our google-auth function
let gisInit = false;
function renderGoogle(id, mode) {
  const el = document.getElementById(id);
  if (!el) return;
  const g = window.google && window.google.accounts && window.google.accounts.id;
  if (!g) { setTimeout(() => renderGoogle(id, mode), 400); return; }
  S.gmode = mode;
  if (!gisInit) {
    g.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r) => onGoogle(r.credential), ux_mode: 'popup', auto_select: false, itp_support: true, use_fedcm_for_prompt: true });
    gisInit = true;
  }
  el.innerHTML = '';
  el.dataset.done = '1';
  g.renderButton(el, { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: mode === 'link' ? 'continue_with' : 'signin_with', locale: 'ar', width: Math.min(340, Math.max(220, el.clientWidth || 300)) });
}
const gauth = (body) => fnCall('google-auth', body);
async function onGoogle(credential) {
  S.gcred = credential;
  try {
    if (S.gmode === 'link') {
      await gauth({ mode: 'link', credential, token: TOKEN });
      S.glinked = true; toast('حسابك اتربط بجوجل'); render();
      return;
    }
    const d = await gauth({ mode: 'login', credential });
    if (d.token) return signedIn(d.token);
    S.gname = d.name; S.authMode = 'gjoin'; renderAuth();
  } catch (e) { toast(errText(e), true); }
}

function renderAuth() {
  if (S.authMode === 'login') return loginView();
  if (S.authMode === 'join') return joinView();
  if (S.authMode === 'gjoin') return googleJoinView();
  return welcomeView();
}
const colorRow = () => `<div class="mu" style="margin-bottom:8px">اختار لونك</div><div class="row" style="flex-wrap:wrap;gap:10px;margin-bottom:8px">${COLORS.map((c) => `<button class="sw ${c === S.joinColor ? 'on' : ''}" style="background:${c}" data-act="jcolor" data-v="${c}" aria-label="لون"></button>`).join('')}</div>`;
function welcomeView() {
  const inv = invite();
  authShell(LOGO() + `<div class="cd" style="padding:20px 16px;text-align:center;margin-top:8px">
    <div style="font-size:15px;font-weight:600;margin-bottom:14px">${inv ? 'اتعزمت على دوري الشلة 🎉 ادخل بحساب جوجل وخلاص' : 'ادخل بحساب جوجل بتاعك'}</div>
    ${GBOX('gbtn')}<div class="err" id="gerr" style="margin-top:8px"></div></div>
    <div style="text-align:center;line-height:2.1">
      <button class="lnk" data-act="to-login">ادخل بالاسم والرقم السري</button><br>
      ${inv ? '<button class="lnk" data-act="to-join">مش عايز جوجل؟ اعمل حساب باسم ورقم سري</button>' : '<span class="mu">أول مرة؟ محتاج لينك الدعوة من الجروب</span>'}</div>`);
  renderGoogle('gbtn', 'login');
}
function googleJoinView() {
  const inv = invite();
  if (!S.gcred) return welcomeView();
  if (!inv) {
    authShell(LOGO() + `<div class="cd empty"><i class="ti ti-link"></i>حساب جوجل بتاعك لسه مش في الشلة.<br>افتح لينك الدعوة اللي في الجروب وجرب تاني.</div>
      <div style="text-align:center"><button class="b3" data-act="gsignout"><i class="ti ti-arrow-right"></i> رجوع</button></div>`);
    return;
  }
  authShell(LOGO('خطوة أخيرة: اسمك ولونك') + `<div class="cd" style="padding:16px;margin-top:8px">
    <label class="mu" for="gname">اسمك اللي هيظهر للشلة</label><input class="fld" id="gname" maxlength="16" value="${esc(S.gname || '')}" style="margin:4px 0 14px">
    ${colorRow()}<div class="err" id="jerr"></div><button class="b1" data-act="gjoin">يلا ندخل <i class="ti ti-chevron-left"></i></button></div>`);
}
function joinView() {
  const inv = invite();
  if (!inv) return welcomeView();
  authShell(LOGO() + `<div class="cd" style="padding:16px;margin-top:8px"><label class="mu" for="jname">اسمك اللي هيظهر للشلة</label><input class="fld" id="jname" maxlength="16" autocomplete="nickname" style="margin:4px 0 14px">
    <label class="mu" for="jpin">اعمل رقم سري 4 أرقام (هتدخل بيه بعد كده)</label><input class="fld pin" id="jpin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" style="margin:4px 0 14px">
    ${colorRow()}<div class="err" id="jerr"></div><button class="b1" data-act="join">يلا ندخل <i class="ti ti-chevron-left"></i></button></div>
    <div style="text-align:center"><button class="lnk" data-act="to-welcome">ادخل بجوجل أحسن</button></div>`);
}
function loginView() {
  authShell(LOGO('أهلا بيك تاني') + `<div class="cd" style="padding:16px;margin-top:8px"><label class="mu" for="lname">اسمك في الشلة</label><input class="fld" id="lname" maxlength="16" autocomplete="username" style="margin:4px 0 14px">
    <label class="mu" for="lpin">رقمك السري</label><input class="fld pin" id="lpin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="current-password" style="margin:4px 0 6px">
    <div class="err" id="lerr"></div><button class="b1" data-act="login">ادخل <i class="ti ti-chevron-left"></i></button></div>
    <div style="text-align:center;line-height:2"><button class="lnk" data-act="to-welcome">ادخل بجوجل</button><br><span class="mu">نسيت رقمك السري؟ كلم الأدمن يعملك واحد جديد</span></div>`);
}
function logout(silent) {
  if (TOKEN && !silent) rpc('logout', { p_token: TOKEN }).catch(() => {});
  if (window.google && window.google.accounts) window.google.accounts.id.disableAutoSelect();
  TOKEN = null; LS.del('fz_token'); S.st = null; S.adm = null; S.drafts = {}; S.pi = null; S.authMode = null; S.tab = 'home';
  closeSheet(); renderAuth();
}
function cleanUrl() { if (location.search || location.hash) history.replaceState(null, '', location.pathname); }
function signedIn(token) {
  TOKEN = token; LS.set('fz_token', token);
  LS.del('fz_inv'); LS.del('fz_adm');
  cleanUrl();
  navEl.hidden = true;
  app.classList.remove('auth');
  app.innerHTML = BOOT('بنجهز الجولة...');
  load();
}

// ---------- actions ----------
const act = {
  tab(v) {
    if (S.tab === v) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    S.tab = v; S.dir = 0;
    if (v === 'dash' && S.adm) loadAdmin(true);
    if (v === 'pred' && S.pi === null) S.pi = defaultPi();
    FX.haptic('tick');
    render(); scrollTo(0, 0);
  },
  'go-pred'(v) {
    const i = +v;
    if (S.tab === 'pred') {
      if (i === S.pi) return;
      S.dir = Math.sign(i - S.pi); S.pi = i;
      FX.haptic('tick'); render();
      return;
    }
    S.tab = 'pred'; S.pi = i; S.dir = 0;
    FX.haptic('tick');
    render(); scrollTo(0, 0);
  },
  inc(_, el) { step(el, 1); },
  dec(_, el) { step(el, -1); },
  save,
  scorer: scorerSheet,
  'pick-scorer'(v, el) {
    const m = rnd().matches[S.pi], d = draftOf(m);
    if (v === 'none') { d.none = true; d.sid = null; d.sname = null; }
    else if (!v) { d.none = false; d.sid = null; d.sname = null; }
    else { d.none = false; d.sid = +v; d.sname = el.dataset.n; }
    FX.haptic('tick');
    closeSheet(); render();
  },
  async joker(v, el) {
    const r = rnd();
    const target = v ? +v : null;
    if (el) el.disabled = true;
    try {
      await rpc('set_joker', { p_token: TOKEN, p_round: r.id, p_match: target });
      r.joker = target;
      render();
      if (target) {
        FX.haptic('ok'); toast('الجوكر اتحط، نقط الماتش ده هتتضاعف');
        const s = app.querySelector('.x2');
        if (s) { const b = s.getBoundingClientRect(); FX.confetti({ x: (b.left + b.width / 2) / innerWidth, y: (b.top + b.height / 2) / innerHeight, count: 44, power: 9, spread: 6.283, colors: ['#FFC83D', '#FFFFFF', '#FF8A4C'] }); }
      } else FX.haptic('tick');
    } catch (e) { toast(errText(e), true); load(true); }
  },
  tbl(v) { if (S.tbl === v) return; S.tbl = v; FX.haptic('tick'); render(); },
  nag() {
    const r = rnd();
    const names = r.missing.filter((x) => M[x.m] && x.m !== S.st.me.id).map((x) => M[x.m].name);
    const lock = Math.min(...r.matches.filter((m) => m.open).map((m) => +new Date(m.kickoff)));
    const left = dur(lock - Date.now());
    const txt = names.length
      ? `يا ${names.join(' ويا ')} 😂 يا عادل سيميوني، اتوقعوا بقى! أول ماتش في الجولة ${r.number} بيقفل بعد ${left} ⏰\n${APP_URL}`
      : `الجولة ${r.number} بتقفل بعد ${left} ⏰ اتوقعوا يا شلة\n${APP_URL}`;
    share(txt);
  },
  picks: picksSheet,
  'pick-team'(v, el) {
    const k = el.dataset.c;
    S.pickDraft[k] = S.pickDraft[k] === +v ? null : +v;
    FX.haptic('tick');
    el.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('on', S.pickDraft[k] === +b.dataset.v));
  },
  async 'save-picks'(_, el) {
    const d = S.pickDraft;
    el.disabled = true;
    try {
      await rpc('save_season_picks', { p_token: TOKEN, p_cl: d.cl || null, p_pl: d.pl || null, p_laliga: d.laliga || null });
      S.st.picks.mine = { cl: d.cl || null, pl: d.pl || null, laliga: d.laliga || null };
      closeSheet(); render();
      toast('اتسجلت! هنشوف آخر الموسم مين اللي فاهم');
      FX.haptic('ok'); FX.confetti({ y: 0.3, count: 80, colors: ['#FFC83D', '#FFFFFF', '#FF2E97'] });
    } catch (e) { toast(errText(e), true); el.disabled = false; }
  },
  profile: profileSheet,
  pcolor(v) { S.profColor = v; document.querySelectorAll('#pcolors .sw').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); },
  async 'save-profile'() {
    const name = document.getElementById('pname').value;
    try {
      await rpc('update_profile', { p_token: TOKEN, p_name: name, p_color: S.profColor });
      closeSheet(); toast('اتحفظ'); load(true);
    } catch (e) { document.getElementById('perr').textContent = errText(e); }
  },
  logout() { confirmSheet('هتخرج؟', 'هتدخل تاني بحساب جوجل أو باسمك ورقمك السري', 'اخرج', 'do-logout', true); },
  'do-logout'() { logout(false); },
  close: closeSheet,
  'close-ovl'(_, el, ev) { if (ev.target === el) closeSheet(); },
  install() { installSheet(); },
  noinstall() { LS.set('fz_noinstall', '1'); render(); },
  copy(v) { copy(v); },
  'share-invite'() {
    const link = APP_URL + '?i=' + ((S.adm && S.adm.invite) || S.st.admin.invite);
    share(`تعالى العب معانا فسيازي ⚽ دوري توقعات الشلة\nادخل من هنا بحساب جوجل:\n${link}`);
  },
  async big(v, el) {
    try { await rpc('admin_set_big', { p_token: TOKEN, p_match: +v, p_on: el.dataset.on === '1' }); toast(el.dataset.on === '1' ? 'اتضاف ماتش القمة' : 'اتشال'); load(true); } catch (e) { toast(errText(e), true); }
  },
  resetpin(v) {
    S.target = v;
    sheet(`<div class="ttl">رقم سري جديد لـ ${nm(v)}</div><input class="fld pin" id="rpin" inputmode="numeric" maxlength="4" style="margin:8px 0"><div class="err" id="rerr"></div><button class="b1" data-act="do-resetpin">احفظ</button>`);
  },
  async 'do-resetpin'() {
    try { await rpc('admin_reset_pin', { p_token: TOKEN, p_member: S.target, p_pin: document.getElementById('rpin').value }); closeSheet(); toast('اتغير، قوله الرقم الجديد'); } catch (e) { document.getElementById('rerr').textContent = errText(e); }
  },
  kick(v) { S.target = v; confirmSheet(`تشيل ${nm(v)} من الشلة؟`, 'كل توقعاته ونقطه هتتمسح', 'شيله', 'do-kick', true); },
  async 'do-kick'() {
    try { await rpc('admin_remove_member', { p_token: TOKEN, p_member: S.target }); closeSheet(); toast('اتشال'); load(true); loadAdmin(true); } catch (e) { toast(errText(e), true); }
  },
  jcolor(v) { S.joinColor = v; document.querySelectorAll('.sw').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); },
  async join(v, el) {
    const name = document.getElementById('jname').value, pin = document.getElementById('jpin').value;
    const errEl = document.getElementById('jerr');
    if (name.trim().length < 2) { errEl.textContent = ERR.name_format; return; }
    if (!/^[0-9]{4}$/.test(pin)) { errEl.textContent = ERR.pin_format; return; }
    el.disabled = true;
    try {
      const d = await rpc('join_league', { p_invite: invite(), p_name: name, p_pin: pin, p_color: S.joinColor, p_admin: LS.get('fz_adm') || null });
      signedIn(d.token);
    } catch (e) { errEl.textContent = errText(e); el.disabled = false; }
  },
  async login(_, el) {
    const name = document.getElementById('lname').value, pin = document.getElementById('lpin').value;
    const errEl = document.getElementById('lerr');
    el.disabled = true;
    try {
      const d = await rpc('login', { p_name: name, p_pin: pin });
      if (d.error) { errEl.textContent = d.error === 'locked' ? ERR.login_locked : ERR.wrong; el.disabled = false; FX.shake(el); return; }
      signedIn(d.token);
    } catch (e) { errEl.textContent = errText(e); el.disabled = false; }
  },
  'to-login'() { S.authMode = 'login'; renderAuth(); },
  'to-join'() { S.authMode = 'join'; renderAuth(); },
  'to-welcome'() { S.authMode = null; renderAuth(); },
  gsignout() { S.gcred = null; logout(true); },
  async gjoin(_, el) {
    const name = document.getElementById('gname').value, errEl = document.getElementById('jerr');
    if (name.trim().length < 2) { errEl.textContent = ERR.name_format; return; }
    el.disabled = true;
    try {
      const d = await gauth({ mode: 'join', credential: S.gcred, invite: invite(), name, color: S.joinColor, admin: LS.get('fz_adm') || null });
      signedIn(d.token);
    } catch (e) { errEl.textContent = errText(e); el.disabled = false; }
  },
  reload() { if (!TOKEN) return renderAuth(); app.innerHTML = BOOT(''); load(); },
  'push-on'(_, el) { enablePush(el); },
  photo(v) { pickPhoto(v || null); },
  'photo-del'(v) { deletePhoto(v || null); },
  nopush() { LS.set('fz_nopush', '1'); render(); },
  async 'push-test'(_, el) {
    el.disabled = true;
    try { await pushFn({ mode: 'test', token: TOKEN }); toast('بعتنالك إشعار تجربة'); } catch (e) { toast(errText(e), true); }
    el.disabled = false;
  },
  'push-off-ask'() { confirmSheet('توقف الإشعارات؟', 'مش هيوصلك تذكير قبل ما الماتشات تقفل', 'وقّف', 'push-off', true); },
  'push-off'() { disablePush(); },
  pack(v) { openPack(v); },
  'skip-pack'(v) { LS.set('fz_pk_' + v, '1'); render(); },
  motion() {
    FX.askMotion().then((ok) => { S.motion = true; render(); toast(ok ? 'حرّك الموبايل وشوف الكارت ✨' : 'تمام، تقدر تحرّك الكارت بصباعك برضه', false); });
  },
  'adm-refresh'() { loadAdmin(); load(true); },
  'adm-member'(v) { memberSheet(v); },
  'adm-push'(v) { pushSheet(v); },
  quick(v, el) { const box = el.closest('.sheet') ? ov.querySelector('#smsg') : document.getElementById('pmsg'); if (box) { box.value = QUICK[+v]; box.focus(); } },
  'adm-send'(_, el) {
    const inSheet = !!el.closest('.sheet');
    const box = inSheet ? ov.querySelector('#smsg') : document.getElementById('pmsg');
    const msg = (box ? box.value : '').trim();
    if (!msg) { toast('اكتب الرسالة الأول', true); return; }
    const target = inSheet ? S.pushTarget : ((document.getElementById('ptarget') || {}).value || 'all');
    if (target !== 'all' && target !== 'missing' && !S.adm.push.on.includes(target)) {
      if (inSheet) closeSheet();
      S.pushTarget = null;
      share(`${msg}\n${APP_URL}`);
      return;
    }
    admSend(el, target, msg, box);
  },
  'wa-send'() { closeSheet(); share(S.waText || APP_URL); },
  async 'adm-admin'(v, el) {
    const onv = el.dataset.on === '1';
    try { await rpc('admin_set_admin', { p_token: TOKEN, p_member: v, p_on: onv }); closeSheet(); toast(onv ? `${M[v] ? M[v].name : ''} بقى أدمن` : 'اتشال من الأدمن'); loadAdmin(true); load(true); } catch (e) { toast(errText(e), true); }
  },
  'adm-newlink'() { confirmSheet('تعمل لينك دعوة جديد؟', 'اللينك القديم هيبطل يشتغل لأي حد جديد. اللي دخلوا خلاص مش هيتأثروا.', 'اعمل جديد', 'adm-newlink-do'); },
  async 'adm-newlink-do'() {
    try { const c = await rpc('admin_new_invite', { p_token: TOKEN }); S.adm.invite = c; if (S.st.admin) S.st.admin.invite = c; closeSheet(); render(); toast('اللينك الجديد جاهز، ابعته للشلة'); } catch (e) { toast(errText(e), true); }
  },
  async 'adm-lock'() {
    const v = document.getElementById('plock').value;
    const d = v && new Date(v);
    if (!d || isNaN(d)) { toast('اختار تاريخ وساعة', true); return; }
    if (d < Date.now()) { toast('التاريخ ده عدّى خلاص', true); return; }
    try { await rpc('admin_set_lock', { p_token: TOKEN, p_at: d.toISOString() }); toast('ميعاد القفل اتغيّر'); loadAdmin(true); load(true); } catch (e) { toast(errText(e), true); }
  },
  async 'adm-sync'(_, el) {
    el.disabled = true;
    try { await rpc('admin_sync_now', { p_token: TOKEN }); toast('بنحدّث... استنى دقيقة'); setTimeout(() => { load(true); loadAdmin(true); }, 25000); } catch (e) { toast(errText(e), true); }
    setTimeout(() => { el.disabled = false; }, 25000);
  },
};
document.addEventListener('click', (ev) => {
  const el = ev.target.closest && ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = act[el.dataset.act];
  if (fn) fn(el.dataset.v, el, ev);
});
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  const b = document.querySelector('[data-act="join"],[data-act="login"],[data-act="gjoin"]');
  if (b && !TOKEN) b.click();
});

// swipe between matches on the predict screen
let sx = null, sy = null;
document.addEventListener('touchstart', (e) => { if (S.tab === 'pred' && TOKEN && !sheetOpen() && !momentOn) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } else sx = null; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  sx = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.7 || S.tab !== 'pred') return;
  const n = matches().length;
  const ni = dx > 0 ? S.pi + 1 : S.pi - 1; // RTL: swipe right = next
  if (ni >= 0 && ni < n) act['go-pred'](ni);
  else FX.shake(app.querySelector('.tkt'));
}, { passive: true });

// ---------- timers ----------
function tick() {
  const el = document.getElementById('cdn');
  if (!el) return;
  const left = +el.dataset.t - Date.now(), txt = dur(left);
  if (el.textContent !== txt) el.textContent = txt;
  el.classList.toggle('dd', left >= 86400000);
  if (left <= 0 && !S.reloading) {
    // kick-off reached: ask the server for the new state; back off if a wrong phone clock keeps us here
    S.reloading = true;
    S.cdN = S.cdT === el.dataset.t ? (S.cdN || 0) + 1 : 0; S.cdT = el.dataset.t;
    setTimeout(() => { S.reloading = false; load(true); }, Math.min(60000, 4000 * 2 ** S.cdN));
  }
}
setInterval(tick, 1000);
let lastPoll = Date.now();
setInterval(() => {
  if (!TOKEN || !S.st || document.hidden || sheetOpen() || S.busy) return;
  const live = matches().some((m) => m.status === 'live');
  const soon = matches().some((m) => m.status === 'scheduled' && Math.abs(new Date(m.kickoff) - Date.now()) < 3 * 3600000);
  const gap = live ? 45000 : soon ? 90000 : 300000;
  if (Date.now() - lastPoll >= gap) { lastPoll = Date.now(); load(true); }
}, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && TOKEN && Date.now() - lastPoll > 30000) { lastPoll = Date.now(); load(true); } });

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
FX.ptr({
  can: () => !!(TOKEN && S.st) && !sheetOpen() && !momentOn,
  refresh: () => { lastPoll = Date.now(); return load(true).then(() => { if (S.tab === 'dash' && S.st && S.st.me.admin) return loadAdmin(true); }); },
});

// ---------- start ----------
(function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('i')) { LS.set('fz_inv', q.get('i')); if (q.get('a')) LS.set('fz_adm', q.get('a')); }
  cleanUrl();
  if (TOKEN) load(); else renderAuth();
})();
})();
