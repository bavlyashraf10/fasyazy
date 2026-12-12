(() => {
'use strict';
const SB = 'https://utmvffpqagfhwfgcsvvn.supabase.co';
const KEY = 'sb_publishable_DWURXgXQtRPmNHKzsLihKA_G7bjsExI';
const APP_URL = location.origin + location.pathname.replace(/index\.html$/, '');
const COLORS = ['#C6F432', '#3DDCFF', '#FFD23F', '#FF4D8D', '#B9A3FF', '#FF9F43', '#5BE7A9', '#FFFFFF'];
const TITLE = {
  fahl: { t: 'فحل الجولة', i: 'ti-crown', c: '#C6F432' },
  naeb: { t: 'نائب فحل', i: 'ti-medal', c: '#3DDCFF' },
  abugesa: { t: 'أبو جيصة', i: 'ti-mood-sad', c: '#FF4D8D' },
  simeone: { t: 'عادل سيميوني', i: 'ti-zzz', c: '#B9A3FF' },
  exact: { t: 'اتنين قبص هنا', i: 'ti-target', c: '#FFD23F' },
  joker: { t: 'جوكر نجح', i: 'ti-cards', c: '#FF9F43' },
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
const S = { tab: 'home', st: null, pi: null, tbl: 'r', drafts: {}, squads: {}, busy: false, installEvt: null, joinColor: COLORS[0] };
const app = document.getElementById('app');
const ov = document.getElementById('ov');
let M = {}; // members by id

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtWhen = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
const fmtDate = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });
const when = (iso) => fmtWhen.format(new Date(iso));
const pad = (n) => (n < 10 ? '0' : '') + n;
const P = (n) => `<span dir="ltr" style="unicode-bidi:isolate">+${n}</span>`;
const pc = (n) => `<span dir="ltr" style="unicode-bidi:isolate">${n}%</span>`;
const X2 = '<span dir="ltr" style="unicode-bidi:isolate">×2</span>';
function dur(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
  if (d >= 1) return d + ' يوم ' + pad(Math.floor(s % 86400 / 3600)) + ' س';
  return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60);
}
function lum(hex) {
  const n = parseInt((hex || '#888888').slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
}
function av(id, size, ring) {
  const m = M[id] || { name: '؟', color: '#888888' };
  const fg = lum(m.color) > 0.55 ? '#120B2E' : '#FFFFFF';
  const fs = Math.max(12, Math.round(size * 0.42));
  const img = m.avatar && /^https:\/\//.test(m.avatar) ? `<img src="${esc(m.avatar)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  return `<span class="av" style="width:${size}px;height:${size}px;background:${esc(m.color)};color:${fg};font-size:${fs}px;${ring ? `box-shadow:0 0 0 3px ${ring}` : ''}">${esc([...m.name][0] || '؟')}${img}</span>`;
}
const nm = (id) => esc((M[id] || {}).name || 'حد');
function tname(t) {
  if (!t) return '';
  if (t.tracked) return t.short || t.name;
  const d = window.TEAM_AR || {};
  return d[t.en] || d[t.short] || t.short || t.en;
}
function tcolor(t) {
  const c = (t && t.color) || '#888888';
  return lum(c) < 0.18 ? '#8C82C8' : c;
}
function crest(t, size) {
  const ab = esc((t && t.abbr) || '?');
  if (!t || !t.crest) return `<div class="crest ph" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.32)}px">${ab}</div>`;
  return `<div class="crest" style="width:${size}px;height:${size}px"><img src="${esc(t.crest)}" alt="" loading="lazy" data-ab="${ab}"></div>`;
}
function compPill(slug) {
  const c = (S.st && S.st.comps && S.st.comps[slug]) || {};
  return `<span class="pill" style="background:var(--card2);color:var(--mu)">${c.logo ? `<img src="${esc(c.logo)}" alt="" style="background:#fff;border-radius:50%;padding:1px">` : ''}${esc(c.short || '')}</span>`;
}
function sc(h, a, size, color) {
  return `<span class="h" style="display:inline-flex;gap:6px;align-items:center;font-size:${size}px;line-height:1;${color ? 'color:' + color : ''}"><span>${h ?? '–'}</span><span style="opacity:.5">-</span><span>${a ?? '–'}</span></span>`;
}
function toast(msg, err) {
  const d = document.createElement('div');
  d.className = 'toast' + (err ? ' err' : '');
  d.innerHTML = `<i class="ti ${err ? 'ti-alert-circle' : 'ti-check'}" style="font-size:20px"></i><span>${esc(msg)}</span>`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2600);
}
function burst(icon, title, sub, color) {
  const d = document.createElement('div');
  d.className = 'burst';
  d.innerHTML = `<span style="width:100px;height:100px;border-radius:50%;background:${color || 'var(--lime)'};display:flex;align-items:center;justify-content:center"><i class="ti ${icon}" style="font-size:56px;color:#120B2E"></i></span><div class="h" style="font-size:34px;margin-top:14px">${esc(title)}</div>${sub ? `<div style="font-size:15px;color:var(--mu);margin-top:4px">${esc(sub)}</div>` : ''}`;
  d.onclick = () => d.remove();
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 1700);
}
function sheet(html) {
  ov.innerHTML = `<div class="ovl" data-act="close-ovl"><div class="sheet">${html}</div></div>`;
}
function closeSheet() { ov.innerHTML = ''; }
async function share(text) {
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  location.href = 'https://wa.me/?text=' + encodeURIComponent(text);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('اتنسخ'); } catch (e) { toast('مقدرتش أنسخ، انسخه بإيدك', true); }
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
async function load(quiet) {
  if (!TOKEN) return;
  try {
    const [st, gl] = await Promise.all([rpc('get_state', { p_token: TOKEN }), rpc('google_linked', { p_token: TOKEN }).catch(() => null)]);
    S.st = st; S.glinked = gl;
    M = {};
    for (const m of S.st.members) M[m.id] = m;
    if (S.pi === null) S.pi = defaultPi();
    if (S.push === undefined) { S.push = null; checkPush().then(() => { if (!ov.innerHTML) render(); }); }
    render();
    celebrate();
    if (S.tab === 'dash' && S.st.me.admin) loadAdmin(true);
  } catch (e) {
    if (!quiet && e.code !== 'session') toast(errText(e), true);
    if (!S.st) renderOffline();
  }
}
function rnd() { return S.st && S.st.round; }
function matches() { return (rnd() && rnd().matches) || []; }
function defaultPi() {
  const ms = matches();
  let i = ms.findIndex((m) => m.open && !m.my);
  if (i < 0) i = ms.findIndex((m) => m.open);
  if (i < 0) i = ms.findIndex((m) => m.status === 'live');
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

// ---------- celebrations ----------
function celebrate() {
  const st = S.st;
  const all = [...matches(), ...((st.prev && st.prev.matches) || [])];
  for (const m of all) {
    if (m.status === 'finished' && m.mypts && m.mypts.exact && !LS.get('fz_c_' + m.id)) {
      LS.set('fz_c_' + m.id, '1');
      burst('ti-target', 'اتنين قبص هنا!', `${tname(m.home)} ${m.hg}-${m.ag} ${tname(m.away)} · ${m.mypts.s + m.mypts.g} نقط`, 'var(--yellow)');
      return;
    }
  }
  for (const r of [st.round, st.prev]) {
    if (!r || !r.done) continue;
    const mine = r.titles.filter((t) => t.m === st.me.id).map((t) => t.t);
    const k = 'fz_t_' + r.id;
    if (!mine.length || LS.get(k)) continue;
    LS.set(k, '1');
    if (mine.includes('fahl')) return burst('ti-crown', 'إنت فحل الجولة!', 'الجولة ' + r.number, 'var(--lime)');
    if (mine.includes('abugesa')) return burst('ti-mood-sad', 'إنت أبو جيصة الجولة', 'معلش، الجاية أحسن', 'var(--pink)');
    if (mine.includes('simeone')) return burst('ti-zzz', 'عادل سيميوني ضرب', 'نسيت تتوقع يا معلم', 'var(--lilac)');
  }
}

// ---------- ticker ----------
function tickerLines() {
  const st = S.st, r = st.round, lines = [];
  if (r) {
    const fin = r.matches.filter((m) => m.status !== 'scheduled');
    for (const m of r.matches.filter((x) => x.status === 'live')) {
      lines.push(`${tname(m.home)} ${m.hg ?? 0}-${m.ag ?? 0} ${tname(m.away)} دلوقتي`);
    }
    for (const t of r.titles) {
      if (t.t === 'fahl') lines.push(`${(M[t.m] || {}).name} فحل الجولة لحد دلوقتي`);
      if (t.t === 'abugesa') lines.push(`${(M[t.m] || {}).name} أبو جيصة لحد دلوقتي، ربنا يعينه`);
    }
    for (const m of fin) {
      for (const p of m.picks || []) {
        if (p.exact && m.status === 'finished') lines.push(`${(M[p.m] || {}).name} اتنين قبص هنا في ${tname(m.home)} و${tname(m.away)}`);
        if (p.joker && m.status === 'finished' && !p.pts) lines.push(`${(M[p.m] || {}).name} حرق الجوكر على ${tname(m.home)} و${tname(m.away)}`);
        if (p.h == null) lines.push(`عادل سيميوني ضرب تاني: ${(M[p.m] || {}).name}`);
      }
    }
    const miss = r.missing.length;
    if (miss) lines.push(`${miss} من الشلة لسه ماتوقعوش الجولة دي`);
  }
  if (st.prev && st.prev.done) {
    for (const t of st.prev.titles) {
      if (t.t === 'fahl') lines.push(`${(M[t.m] || {}).name} كان فحل الجولة اللي فاتت`);
      if (t.t === 'abugesa') lines.push(`${(M[t.m] || {}).name} كان أبو جيصة الجولة اللي فاتت`);
    }
  }
  if (lines.length < 3) {
    lines.push('النتيجة بالظبط = 5 نقط', 'الجوكر بيضاعف نقط ماتش واحد بس، اختار صح', 'أول هداف صح = +2', 'متبقاش عادل سيميوني وتنسى تتوقع');
  }
  return [...new Set(lines)].slice(0, 12);
}
function ticker() {
  const t = tickerLines().map(esc).join('   ·   ');
  const secs = Math.max(16, Math.round(t.length / 5));
  return `<div class="tk"><b>عاجل</b><div class="tkw"><span style="--dur:${secs}s">${t}</span></div></div>`;
}

// ---------- views ----------
function render() {
  if (!TOKEN) return renderAuth();
  if (!S.st) return;
  if (S.tab === 'dash' && !S.st.me.admin) S.tab = 'home';
  const v = { home, pred, table, cab, dash }[S.tab] || home;
  const missingMine = matches().some((m) => m.open && !m.my);
  app.innerHTML = v() + `<nav class="nav"><div>${[
    ['home', 'ti-home', 'الرئيسية'], ['pred', 'ti-ball-football', 'توقّع', missingMine], ['table', 'ti-podium', 'الترتيب'], ['cab', 'ti-trophy', 'خزانتي'],
  ].concat(S.st.me.admin ? [['dash', 'ti-shield-check', 'الأدمن']] : []).map((b) => `<button class="${S.tab === b[0] ? 'on' : ''}" data-act="tab" data-v="${b[0]}">${b[3] ? '<span class="dot"></span>' : ''}<i class="ti ${b[1]}"></i>${b[2]}</button>`).join('')}</div></nav>`;
  fixImgs();
  tick();
  if (document.getElementById('gbtn-link')) renderGoogle('gbtn-link', 'link');
}
function fixImgs() {
  app.querySelectorAll('img[data-ab]').forEach((im) => {
    im.onerror = () => { const p = im.parentNode; p.classList.add('ph'); p.textContent = im.dataset.ab; };
  });
}
function renderOffline() {
  app.innerHTML = `<div class="boot"><div class="h boot-logo">فسيازي</div><div class="mu">النت فيه مشكلة</div><button class="b3" style="margin-top:12px" data-act="reload"><i class="ti ti-refresh"></i> جرب تاني</button></div>`;
}

function header() {
  const me = S.st.me;
  return `<div class="sb" style="margin-bottom:10px"><span class="h" style="font-size:30px;line-height:1;color:var(--lime)">فسيازي</span><button data-act="tab" data-v="cab" aria-label="خزانتي">${av(me.id, 36)}</button></div>`;
}

function home() {
  const r = rnd();
  let x = header() + ticker();
  if (!r) {
    x += `<div class="cd empty"><i class="ti ti-calendar-time"></i>لسه مفيش ماتشات جاية لفرقنا.<br>أول ما الجولة الجاية تنزل هتلاقيها هنا.</div>`;
    return x + pushBanner() + picksBanner() + installCard();
  }
  const ms = r.matches;
  const open = ms.filter((m) => m.open);
  const done = ms.filter((m) => m.my).length;
  const lock = open.length ? Math.min(...open.map((m) => +new Date(m.kickoff))) : null;
  const next = open.find((m) => !m.my);
  const jm = r.joker && ms.find((m) => m.id === r.joker);
  x += `<div class="cd" style="padding:14px"><div class="sb" style="align-items:flex-start"><div><div class="h" style="font-size:40px;line-height:1">الجولة ${r.number}</div><div class="mu" style="font-size:13px">${r.kind === 'weekend' ? 'جولة آخر الأسبوع' : 'جولة نص الأسبوع'} · ${ms.length} ماتشات</div></div>
    <div style="text-align:left">${lock ? `<div class="mu">أول قفل بعد</div><div class="h" id="cdn" data-t="${lock}" style="font-size:26px;color:var(--pink);line-height:1.1;direction:ltr">${dur(lock - Date.now())}</div>` : `<div class="pill" style="background:var(--card2);color:var(--mu)">${r.done ? 'الجولة خلصت' : 'كل الماتشات بدأت'}</div>`}</div></div>
    <div class="sb" style="margin-top:14px"><span style="font-size:13px">توقعاتك</span><span class="h" style="font-size:24px">${done}<span class="mu" style="font-size:15px"> / ${ms.length}</span></span></div>
    <div style="height:8px;background:var(--card2);border-radius:4px;overflow:hidden;margin-top:4px"><div style="width:${ms.length ? done / ms.length * 100 : 0}%;height:100%;background:var(--lime)"></div></div>
    ${jm ? `<div class="row" style="margin-top:10px"><span class="pill h" style="background:var(--yellow);color:#120B2E;font-size:15px">${X2}</span><span style="font-size:13px">الجوكر على ${esc(tname(jm.home))} و${esc(tname(jm.away))}</span></div>` : open.length ? `<div class="row" style="margin-top:10px"><span class="pill" style="background:#FFD23F26;color:var(--yellow)"><i class="ti ti-cards"></i> الجوكر لسه معاك</span></div>` : ''}
    <div class="row" style="margin-top:14px">${next ? `<button class="b1" data-act="go-pred" data-v="${ms.indexOf(next)}">كمّل توقعاتك <i class="ti ti-chevron-left"></i></button>` : `<button class="b1" data-act="go-pred" data-v="${defaultPi()}">${open.length ? 'راجع توقعاتك' : 'شوف الماتشات'}</button>`}<button class="b2" data-act="tab" data-v="table">الترتيب</button></div></div>`;

  for (const m of ms.filter((m) => m.status === 'live')) x += liveCard(m, ms.indexOf(m));
  x += missingCard(r) + titlesCard();
  x += `<div class="ttl">ماتشات الجولة</div><div class="grid2" style="margin-bottom:12px">${ms.map((m, i) => tile(m, i)).join('')}</div>`;
  return x + pushBanner() + picksBanner() + installCard();
}

function liveCard(m, i) {
  const mine = m.my ? (m.my.h === m.hg && m.my.a === m.ag ? '<span class="pill" style="background:var(--card2);color:var(--lime)"><i class="ti ti-target"></i> توقعك ماشي مظبوط</span>'
    : `<span class="pill" style="background:var(--card2);color:var(--mu)">توقعك ${sc(m.my.h, m.my.a, 13)}</span>`) : '<span class="pill" style="background:var(--card2);color:var(--lilac)"><i class="ti ti-zzz"></i> ماتوقعتش</span>';
  return `<button class="cd" style="width:100%;outline:2px solid var(--pink);display:block;text-align:inherit" data-act="go-pred" data-v="${i}">
    <div class="sb"><span class="pill" style="background:#3A1440;color:var(--pink)"><span class="pl"></span> مباشر ${esc(m.clock === 'HT' ? 'استراحة' : (m.clock || ''))}</span>${mine}</div>
    <div class="sb" style="margin:8px 0"><div class="tcol">${crest(m.home, 50)}<span>${esc(tname(m.home))}</span></div>${sc(m.hg, m.ag, 46)}<div class="tcol">${crest(m.away, 50)}<span>${esc(tname(m.away))}</span></div></div>
    ${m.scorer ? `<div class="mu" style="text-align:center"><i class="ti ti-ball-football"></i> أول جون: ${esc(m.scorer)}</div>` : ''}</button>`;
}

function missingCard(r) {
  const miss = r.missing.filter((x) => M[x.m]);
  if (!miss.length || !r.matches.some((m) => m.open)) return '';
  return `<div class="cd"><div class="sb" style="margin-bottom:10px"><span class="h" style="font-size:20px">لسه ماتوقعوش</span><i class="ti ti-zzz" style="color:var(--lilac);font-size:22px"></i></div>
    <div class="row" style="gap:14px;flex-wrap:wrap">${miss.slice(0, 10).map((x) => `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;width:52px">${av(x.m, 42, x.m === S.st.me.id ? 'var(--pink)' : 'var(--lilac)')}<span style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:52px">${x.m === S.st.me.id ? 'إنت' : nm(x.m)}</span></div>`).join('')}</div>
    <button class="pill" style="margin-top:12px;background:var(--lilac);color:#120B2E;font-size:13px;padding:7px 12px" data-act="nag"><i class="ti ti-speakerphone"></i> انكشهم في الجروب</button></div>`;
}

function titlesCard() {
  const st = S.st, r = st.round;
  let src = r && r.titles.some((t) => t.t === 'fahl') ? r : null, label = 'لحد دلوقتي';
  if (!src && st.prev && st.prev.titles.length) { src = st.prev; label = 'الجولة اللي فاتت'; }
  if (!src) return '';
  const f = src.titles.find((t) => t.t === 'fahl'), a = src.titles.find((t) => t.t === 'abugesa');
  const cell = (t, k) => t && M[t.m] ? `<div class="cd" style="margin:0;text-align:center"><i class="ti ${TITLE[k].i}" style="color:${TITLE[k].c};font-size:26px"></i><div style="margin:4px 0;display:flex;justify-content:center">${av(t.m, 42)}</div><div class="h" style="font-size:17px">${nm(t.m)}</div><div class="mu">${TITLE[k].t} ${label}</div></div>` : '';
  const html = cell(f, 'fahl') + cell(a, 'abugesa');
  return html ? `<div class="grid2" style="margin-bottom:12px">${html}</div>` : '';
}

function tile(m, i) {
  let badge;
  if (m.status === 'live') badge = '<span class="pl" style="position:absolute;top:10px;left:10px"></span>';
  else if (m.status === 'finished' && m.mypts) {
    const p = m.mypts.s + m.mypts.g;
    badge = `<span class="pill h" style="position:absolute;top:5px;left:5px;padding:1px 8px;font-size:14px;background:${m.mypts.exact ? 'var(--yellow)' : p ? 'var(--cyan)' : 'var(--pink)'};color:#120B2E">${P(p)}</span>`;
  } else if (m.open) badge = `<i class="ti ${m.my ? 'ti-circle-check' : 'ti-circle-dashed'}" style="position:absolute;top:6px;left:6px;color:${m.my ? 'var(--lime)' : 'var(--pink)'};font-size:19px"></i>`;
  else badge = '';
  const mid = m.status === 'scheduled' || m.status === 'postponed' ? '<span class="mu">ضد</span>' : sc(m.hg, m.ag, 18);
  const sub = m.status === 'postponed' ? 'اتأجل' : m.status === 'scheduled' ? when(m.kickoff) : m.status === 'live' ? 'مباشر' : 'انتهت';
  return `<button class="cd" style="margin:0;padding:10px 6px;display:flex;flex-direction:column;align-items:center;gap:6px;position:relative;${m.big ? 'outline:1.5px solid var(--yellow)' : ''}" data-act="go-pred" data-v="${i}">
    <div class="row" style="gap:6px">${crest(m.home, 32)}${mid}${crest(m.away, 32)}</div><span class="mu" style="text-align:center;line-height:1.3">${esc(sub)}</span>${badge}</button>`;
}

function picksBanner() {
  const p = S.st.picks;
  if (!p.open) return '';
  const mine = p.mine || {};
  if (mine.cl && mine.pl && mine.laliga) return '';
  return `<button class="cd" style="width:100%;display:flex;align-items:center;gap:12px;text-align:inherit;outline:1.5px dashed var(--yellow)" data-act="picks"><i class="ti ti-trophy" style="font-size:34px;color:var(--yellow)"></i><div><div class="h" style="font-size:19px">توقعات الموسم</div><div class="mu">مين ياخد الأبطال والبريميرليج والليجا؟ لحد ${esc(fmtDate.format(new Date(p.lock)))}</div></div></button>`;
}

function installCard() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone || LS.get('fz_noinstall')) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<div class="cd" style="display:flex;gap:12px;align-items:center"><i class="ti ti-device-mobile-down" style="font-size:32px;color:var(--cyan)"></i><div style="flex:1"><div style="font-weight:600">نزّل فسيازي على موبايلك</div>
    <div class="mu">${S.installEvt ? 'هيبقى ليه أيقونة ويفتح زي أي أبلكيشن' : ios ? 'من Safari دوس زرار المشاركة، وبعدين اختار إضافة إلى الشاشة الرئيسية' : 'افتح قايمة المتصفح (التلت نقط) واختار تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية'}</div></div>
    ${S.installEvt ? '<button class="b3" data-act="install">نزّله</button>' : ''}<button class="mu" data-act="noinstall" aria-label="اقفل"><i class="ti ti-x" style="font-size:18px"></i></button></div>`;
}

// ---------- predict ----------
function pred() {
  const r = rnd();
  if (!r || !r.matches.length) return header() + `<div class="cd empty"><i class="ti ti-ball-football"></i>مفيش ماتشات دلوقتي</div>`;
  const ms = r.matches;
  if (S.pi >= ms.length) S.pi = 0;
  const m = ms[S.pi];
  let x = `<div class="sb" style="margin-bottom:8px"><span class="h" style="font-size:28px">توقّع</span><span class="h" style="font-size:26px">${S.pi + 1}<span class="mu" style="font-size:15px"> / ${ms.length}</span></span></div>
    <div class="row" style="gap:5px;margin-bottom:12px">${ms.map((q, i) => `<button data-act="pi" data-v="${i}" aria-label="ماتش ${i + 1}" style="flex:1;height:7px;border-radius:4px;background:${i === S.pi ? '#F4F1FF' : q.my ? 'var(--lime)' : q.open ? 'var(--line)' : '#5B4F8F'}"></button>`).join('')}</div>`;
  x += `<div id="pcard">${m.open ? openCard(m, r) : closedCard(m)}</div>`;
  x += `<div class="row">${S.pi > 0 ? `<button class="b2" data-act="pi" data-v="${S.pi - 1}"><i class="ti ti-chevron-right"></i> اللي قبله</button>` : ''}${S.pi < ms.length - 1 ? `<button class="${m.my || !m.open ? 'b1' : 'b2'}" data-act="pi" data-v="${S.pi + 1}">اللي بعده <i class="ti ti-chevron-left"></i></button>` : `<button class="b1" data-act="tab" data-v="home">خلصت <i class="ti ti-check"></i></button>`}</div>`;
  return x;
}

function teamsRow(m, middle) {
  return `<div class="sb" style="align-items:center">${`<div class="tcol">${crest(m.home, 58)}<span>${esc(tname(m.home))}</span></div>`}${middle}<div class="tcol">${crest(m.away, 58)}<span>${esc(tname(m.away))}</span></div></div>`;
}
function metaRow(m) {
  return `<div class="sb" style="margin-bottom:12px">${m.big ? '<span class="pill" style="background:var(--yellow);color:#120B2E"><i class="ti ti-flame"></i> ماتش القمة</span>' : compPill(m.comp)}<span class="pill" style="background:var(--card2);color:var(--mu)"><i class="ti ti-calendar"></i>${esc(when(m.kickoff))}</span></div>`;
}

function openCard(m, r) {
  const d = draftOf(m);
  const saved = m.my && !dirty(m);
  const box = (k) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><div class="box ${saved ? 'ok' : ''}">${d[k]}</div><div class="row" style="gap:5px"><button class="sbtn" data-act="inc" data-k="${k}" aria-label="زود">+</button><button class="sbtn" data-act="dec" data-k="${k}" aria-label="قلل">−</button></div></div>`;
  let x = `<div class="cd" style="padding:14px">${metaRow(m)}${teamsRow(m, `<div class="row" style="align-items:flex-start;gap:4px">${box('h')}<span class="h" style="font-size:30px;color:#5B4F8F;margin-top:16px">-</span>${box('a')}</div>`)}`;
  const sv = d.none ? 'مفيش أهداف' : d.sname || 'اختار لاعب';
  x += `<button class="sb" data-act="scorer" style="width:100%;margin-top:14px;background:var(--card2);border-radius:14px;padding:10px 12px"><span class="row"><i class="ti ti-ball-football" style="font-size:20px;color:var(--cyan)"></i><span style="font-size:14px">أول هداف</span><span class="pill" style="background:#3DDCFF26;color:var(--cyan)">${P(2)} اختياري</span></span><span style="font-size:13px;color:${d.sname || d.none ? 'var(--ink)' : 'var(--mu)'};max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(sv)}</span></button>`;
  x += `<div class="sb" style="margin-top:10px;background:var(--card2);border-radius:14px;padding:8px 10px">`;
  const jm = r.joker && r.matches.find((q) => q.id === r.joker);
  if (r.joker === m.id) x += `<span class="pill" style="background:var(--yellow);color:#120B2E;font-size:13px"><i class="ti ti-cards"></i> الجوكر هنا، النقط دبل</span><button class="mu" data-act="joker" data-v="">شيله</button>`;
  else if (jm && !jm.open) x += `<span class="mu row"><i class="ti ti-lock"></i> الجوكر اتلعب على ${esc(tname(jm.home))}</span>`;
  else if (jm) x += `<span class="mu row" style="font-size:12px"><i class="ti ti-cards"></i> الجوكر على ${esc(tname(jm.home))} و${esc(tname(jm.away))}</span><button class="pill" style="background:#FFD23F26;color:var(--yellow)" data-act="joker" data-v="${m.id}">انقله هنا</button>`;
  else x += `<span class="mu">الجوكر لسه معاك</span><button class="pill" style="background:var(--yellow);color:#120B2E" data-act="joker" data-v="${m.id}"><i class="ti ti-cards"></i> حطه هنا</button>`;
  x += `</div>`;
  if (!saved) x += `<button class="b1" style="margin-top:12px" data-act="save" ${S.busy ? 'disabled' : ''}><i class="ti ti-check"></i> ${m.my ? 'عدّل التوقع' : 'سجّل التوقع'}</button>`;
  else x += `<div class="row" style="margin-top:12px;justify-content:center;color:var(--lime);font-size:14px"><i class="ti ti-circle-check"></i> متسجل، وتقدر تعدّل لحد صافرة البداية</div>` + opinion(m);
  return x + `</div>`;
}

function opinion(m) {
  const o = m.opinion;
  if (!o || !o.n || !m.my) return '';
  const me = m.my.h > m.my.a ? 'h' : m.my.h === m.my.a ? 'd' : 'a';
  const top = ['h', 'd', 'a'].reduce((b, k) => (o[k] > o[b] ? k : b), 'h');
  const same = o[me] === o[top];
  return `<div class="sb" style="margin-top:14px"><span class="mu"><i class="ti ti-users"></i> الشلة متوقعة إيه (${o.n})</span><span class="pill" style="background:${same ? 'var(--cyan)' : 'var(--pink)'};color:#120B2E;font-size:13px"><i class="ti ${same ? 'ti-users-group' : 'ti-bolt'}"></i>${same ? 'ماشي مع الشلة' : 'عكس التيار'}</span></div>
    <div class="row" style="margin-top:8px;gap:6px">${crest(m.home, 22)}<div style="flex:1;display:flex;height:10px;border-radius:5px;overflow:hidden;gap:2px">${o.h ? `<div style="width:${o.h}%;background:${tcolor(m.home)}"></div>` : ''}${o.d ? `<div style="width:${o.d}%;background:#5B4F8F"></div>` : ''}${o.a ? `<div style="width:${o.a}%;background:${tcolor(m.away)}"></div>` : ''}</div>${crest(m.away, 22)}</div>
    <div class="sb" style="margin-top:2px"><span class="h" style="font-size:17px">${pc(o.h)}</span><span class="mu">تعادل ${pc(o.d)}</span><span class="h" style="font-size:17px">${pc(o.a)}</span></div>`;
}

function closedCard(m) {
  const fin = m.status === 'finished';
  const st = m.status === 'live' ? `<span class="pill" style="background:#3A1440;color:var(--pink)"><span class="pl"></span> مباشر ${esc(m.clock === 'HT' ? 'استراحة' : (m.clock || ''))}</span>`
    : fin ? '<span class="pill" style="background:var(--card2);color:var(--mu)">انتهت</span>'
    : m.status === 'postponed' ? '<span class="pill" style="background:var(--card2);color:var(--yellow)">اتأجل</span>'
    : '<span class="pill" style="background:var(--card2);color:var(--mu)"><i class="ti ti-lock"></i> اتقفل</span>';
  let x = `<div class="cd" style="padding:14px"><div class="sb" style="margin-bottom:12px">${m.big ? '<span class="pill" style="background:var(--yellow);color:#120B2E"><i class="ti ti-flame"></i> ماتش القمة</span>' : compPill(m.comp)}${st}</div>`;
  x += teamsRow(m, m.hg == null ? '<span class="mu">' + esc(when(m.kickoff)) + '</span>' : sc(m.hg, m.ag, 50));
  if (m.scorer) x += `<div class="mu" style="text-align:center;margin-top:6px"><i class="ti ti-ball-football"></i> أول جون: ${esc(m.scorer)}</div>`;
  const p = m.mypts ? m.mypts.s + m.mypts.g : null;
  const stc = !m.mypts ? '' : m.mypts.exact ? 'var(--yellow)' : p ? 'var(--cyan)' : 'var(--pink)';
  const jok = S.st.round && S.st.round.joker === m.id;
  x += `<div class="sb" style="background:var(--card2);border-radius:16px;padding:8px 12px;margin-top:12px;min-height:60px"><span class="row">${av(S.st.me.id, 32)}${m.my ? sc(m.my.h, m.my.a, 24) : '<span class="mu" style="font-size:14px">ماتوقعتش</span>'}${jok ? '<span class="pill" style="background:var(--yellow);color:#120B2E">' + X2 + '</span>' : ''}${m.my && m.my.sname ? `<span class="mu" style="max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.my.sname)}</span>` : ''}</span>${fin && m.mypts ? `<span class="stamp" style="background:${stc}">${P(p)}</span>` : ''}</div>`;
  const picks = (m.picks || []).filter((q) => q.m !== S.st.me.id);
  if (picks.length) {
    x += `<div class="mu" style="margin:14px 0 6px">الشلة توقعت إيه</div>`;
    x += picks.map((q) => {
      const chip = q.h == null ? '<span class="pill" style="background:#B9A3FF26;color:var(--lilac)"><i class="ti ti-zzz"></i> سيميوني</span>'
        : fin ? `<span class="pill h" style="font-size:15px;background:${q.exact ? 'var(--yellow)' : q.pts ? '#3DDCFF33' : '#FF4D8D26'};color:${q.exact ? '#120B2E' : q.pts ? 'var(--cyan)' : 'var(--pink)'}">${q.exact ? '<i class="ti ti-target"></i>' : ''}${P(q.pts || 0)}</span>` : '';
      return `<div class="sb" style="padding:7px 0;border-top:1px solid #2A2060"><span class="row">${av(q.m, 30)}<span style="font-size:14px">${nm(q.m)}</span>${q.joker ? '<span class="pill" style="background:var(--yellow);color:#120B2E;padding:1px 7px">' + X2 + '</span>' : ''}</span><span class="row">${q.h != null ? sc(q.h, q.a, 18) : ''}${chip}</span></div>`;
    }).join('');
  }
  return x + `</div>`;
}

async function save() {
  const r = rnd(), m = r.matches[S.pi], d = draftOf(m);
  S.busy = true; render();
  try {
    const op = await rpc('save_prediction', { p_token: TOKEN, p_match: m.id, p_home: d.h, p_away: d.a, p_scorer: d.sid || null, p_none: !!d.none });
    m.my = { h: d.h, a: d.a, sid: d.sid || null, sname: d.sname || null, none: !!d.none };
    m.opinion = op;
    r.missing = r.missing.map((x) => (x.m === S.st.me.id ? { m: x.m, n: x.n - 1 } : x)).filter((x) => x.n > 0);
    burst('ti-check', 'اتسجل!', `${tname(m.home)} ${d.h}-${d.a} ${tname(m.away)}`);
  } catch (e) { toast(errText(e), true); if (e.code === 'locked') load(true); }
  S.busy = false; render();
}

async function scorerSheet() {
  const m = rnd().matches[S.pi];
  sheet(`<div class="ttl" style="text-align:center">أول هداف في الماتش</div><div class="empty">بنجيب اللعيبة...</div>`);
  let list = S.squads[m.id];
  if (!list) {
    try { list = S.squads[m.id] = await rpc('get_squads', { p_token: TOKEN, p_match: m.id }); } catch (e) { closeSheet(); return toast(errText(e), true); }
  }
  const d = draftOf(m);
  const pos = { F: 'هجوم', M: 'وسط', D: 'دفاع' };
  const grp = (team) => {
    const ps = list.filter((p) => p.team === team.id);
    if (!ps.length) return `<div class="mu" style="padding:8px">مفيش تشكيلة متاحة لـ ${esc(tname(team))}</div>`;
    return ps.map((p) => `<button class="${d.sid === p.id ? 'on' : ''}" data-act="pick-scorer" data-v="${p.id}" data-n="${esc(p.name)}">${crest(team, 26)}<span style="flex:1">${esc(p.name)}</span><span class="mu">${esc(pos[p.pos] || '')} ${p.no ? '#' + esc(p.no) : ''}</span></button>`).join('');
  };
  sheet(`<div class="ttl" style="text-align:center">أول هداف في الماتش <span class="pill" style="background:#3DDCFF26;color:var(--cyan)">${P(2)}</span></div>
    <div class="row" style="gap:8px;margin-bottom:10px"><button class="b3" style="flex:1;justify-content:center;${d.none ? 'outline:2px solid var(--lime)' : ''}" data-act="pick-scorer" data-v="none"><i class="ti ti-ball-football-off"></i> مفيش أهداف</button><button class="b3" style="flex:1;justify-content:center" data-act="pick-scorer" data-v="">من غير بونص</button></div>
    <div class="plist"><div class="h" style="font-size:17px;margin:6px 0">${esc(tname(m.home))}</div>${grp(m.home)}<div class="h" style="font-size:17px;margin:12px 0 6px">${esc(tname(m.away))}</div>${grp(m.away)}</div>`);
  ov.querySelectorAll('img[data-ab]').forEach((im) => { im.onerror = () => { im.parentNode.textContent = im.dataset.ab; }; });
}

// ---------- table ----------
function table() {
  let x = `<div class="seg"><button class="${S.tbl === 'r' ? 'on' : ''}" data-act="tbl" data-v="r">الجولة</button><button class="${S.tbl === 'p' ? 'on' : ''}" data-act="tbl" data-v="p">اللي فاتت</button><button class="${S.tbl === 's' ? 'on' : ''}" data-act="tbl" data-v="s">الموسم</button></div>`;
  if (S.tbl === 's') return x + seasonTable();
  const r = S.tbl === 'r' ? S.st.round : S.st.prev;
  if (!r) return x + `<div class="cd empty"><i class="ti ti-podium"></i>${S.tbl === 'p' ? 'دي أول جولة، مفيش جولة فاتت' : 'لسه مفيش جولة'}</div>`;
  x += `<div class="mu" style="text-align:center;margin-bottom:8px">الجولة ${r.number} · ${r.done ? 'خلصت' : 'شغالة'}</div>`;
  return x + roundTable(r);
}
function sticker(k) {
  const t = TITLE[k];
  return `<span class="pill" style="background:${t.c}26;color:${t.c};font-size:11px;padding:2px 8px"><i class="ti ${t.i}"></i>${t.t}</span>`;
}
function podium(rows, label) {
  const col = (r, rank, hh) => r ? `<div style="flex:1;display:flex;flex-direction:column;align-items:center;min-width:0">${rank === 1 ? '<i class="ti ti-crown" style="color:var(--lime);font-size:28px"></i>' : '<div style="height:8px"></div>'}${av(r.m, rank === 1 ? 60 : 48, rank === 1 ? 'var(--lime)' : '')}<span style="font-size:13px;margin-top:6px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${nm(r.m)}</span><div style="min-height:22px;margin-top:3px">${label(r)}</div><div style="width:100%;height:${hh}px;background:var(--card2);border-radius:14px 14px 0 0;margin-top:4px;display:flex;flex-direction:column;align-items:center;justify-content:center"><span class="h" style="font-size:30px;line-height:1;color:${rank === 1 ? 'var(--lime)' : 'var(--ink)'}">${r.rank || rank}</span><span class="mu">${r.pts} نقطة</span></div></div>` : '<div style="flex:1"></div>';
  return `<div style="display:flex;align-items:flex-end;gap:8px;margin-bottom:12px">${col(rows[1], 2, 76)}${col(rows[0], 1, 102)}${col(rows[2], 3, 60)}</div>`;
}
function roundTable(r) {
  const tt = {};
  for (const t of r.titles) (tt[t.m] = tt[t.m] || []).push(t.t);
  const rows = r.table.filter((q) => q.pred > 0 && M[q.m]);
  const sims = r.table.filter((q) => q.pred === 0 && M[q.m]);
  if (!r.table.length) return `<div class="cd empty"><i class="ti ti-hourglass"></i>لسه مفيش ماتش خلص في الجولة دي.<br>الترتيب هيتحسب أول ما أول ماتش يخلص.</div>`;
  let rank = 0, last = null;
  rows.forEach((q, i) => { if (q.pts !== last) { rank = i + 1; last = q.pts; } q.rank = rank; });
  const lab = (q) => (tt[q.m] || []).filter((k) => k !== 'simeone').map(sticker).join('') || (q.exact ? sticker('exact') : '');
  let x = podium(rows, lab);
  x += rows.slice(3).map((q) => `<div class="lr ${q.m === S.st.me.id ? 'me' : ''}"><span class="h" style="width:18px;font-size:18px;color:var(--mu)">${q.rank}</span>${av(q.m, 32)}<span style="flex:1;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">${nm(q.m)}${lab(q)}</span><span class="h" style="font-size:22px">${q.pts}</span></div>`).join('');
  x += sims.map((q) => `<div class="lr" style="background:none;border:1.5px dashed #5B4F8F"><i class="ti ti-zzz" style="color:var(--lilac);font-size:20px;width:18px"></i>${av(q.m, 32)}<span style="flex:1;font-size:14px">${nm(q.m)}</span>${(tt[q.m] || []).includes('simeone') ? sticker('simeone') : '<span class="mu">ماتوقعش</span>'}</div>`).join('');
  const simPred = rows.filter((q) => (tt[q.m] || []).includes('simeone'));
  if (simPred.length) x += `<div class="mu" style="text-align:center;margin-top:6px"><i class="ti ti-zzz"></i> عادل سيميوني الجولة دي: ${simPred.map((q) => nm(q.m)).join('، ')}</div>`;
  return x;
}
function seasonTable() {
  const rows = S.st.season.filter((q) => M[q.m]);
  if (!rows.length) return '';
  const arrow = (q) => q.prev > q.rank ? '<i class="ti ti-arrow-up" style="color:var(--lime)"></i>' : q.prev < q.rank ? '<i class="ti ti-arrow-down" style="color:var(--pink)"></i>' : '';
  let x = podium(rows, arrow);
  x += rows.slice(3).map((q) => `<div class="lr ${q.m === S.st.me.id ? 'me' : ''}"><span class="h" style="width:18px;font-size:18px;color:var(--mu)">${q.rank}</span>${av(q.m, 32)}<span style="flex:1;font-size:14px;display:flex;align-items:center;gap:6px">${nm(q.m)}${arrow(q)}</span><span class="h" style="font-size:22px">${q.pts}</span></div>`).join('');
  return x;
}

// ---------- cabinet ----------
function cab() {
  const st = S.st, me = st.me, c = st.cabinet[me.id] || {};
  const srow = st.season.find((q) => q.m === me.id) || {};
  let x = `<div style="text-align:center;margin:6px 0 14px"><div style="display:flex;justify-content:center"><button data-act="photo" aria-label="صورتك" style="position:relative">${av(me.id, 76, 'var(--lime)')}<span style="position:absolute;bottom:-2px;left:-2px;width:28px;height:28px;border-radius:50%;background:var(--lime);color:#120B2E;display:flex;align-items:center;justify-content:center;border:3px solid var(--bg)"><i class="ti ti-camera" style="font-size:15px"></i></span></button></div>${(M[me.id] || {}).avatar ? '' : '<button class="mu" style="margin-top:6px;color:var(--lime)" data-act="photo">حط صورتك عشان الشلة تعرفك</button>'}<div class="h" style="font-size:28px;margin-top:8px;line-height:1.2">${esc(me.name)}</div>
    <div class="row" style="justify-content:center;margin-top:4px"><span class="pill" style="background:var(--card2)">المركز ${srow.rank || '-'}</span><span class="pill" style="background:var(--card2)">${srow.pts || 0} نقطة</span><button class="pill" style="background:var(--card2);color:var(--mu)" data-act="profile"><i class="ti ti-pencil"></i> عدّل</button></div></div>`;
  x += `<div class="ttl">خزانة ألقابك</div><div class="grid2" style="margin-bottom:12px">${['fahl', 'naeb', 'exact', 'abugesa', 'simeone', 'joker'].map((k) => `<div class="cd" style="margin:0;display:flex;align-items:center;gap:10px;padding:10px"><span style="width:44px;height:44px;border-radius:50%;background:${TITLE[k].c}26;display:flex;align-items:center;justify-content:center;flex-shrink:0"><i class="ti ${TITLE[k].i}" style="font-size:24px;color:${TITLE[k].c}"></i></span><div style="min-width:0"><div class="h" style="font-size:26px;line-height:1.1;color:${TITLE[k].c}">${c[k] || 0}</div><div class="mu" style="white-space:nowrap">${TITLE[k].t}</div></div></div>`).join('')}</div>`;
  if (S.glinked === false) x += `<div class="cd" style="padding:14px"><div style="font-weight:600;margin-bottom:4px">اربط حسابك بجوجل</div><div class="mu" style="margin-bottom:10px">عشان تدخل بضغطة من أي موبايل من غير الرقم السري</div>${GBOX('gbtn-link')}</div>`;
  x += seasonPicksCard() + partyCard() + shillaCabinet();
  x += notifCard();
  if (me.admin) x += `<button class="cd" style="width:100%;display:flex;align-items:center;gap:12px;text-align:inherit;outline:1.5px solid var(--lime)" data-act="tab" data-v="dash"><i class="ti ti-shield-check" style="font-size:32px;color:var(--lime)"></i><div style="flex:1"><div class="h" style="font-size:19px">لوحة الأدمن</div><div class="mu">مين اتوقّع، الأعضاء، الإشعارات والتحكم</div></div><i class="ti ti-chevron-left"></i></button>`;
  x += `<div class="row" style="justify-content:center;margin:18px 0 6px"><button class="b3" data-act="logout"><i class="ti ti-logout"></i> خروج</button></div>`;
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
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex:1">${t ? crest(t, 50) : '<div class="crest ph" style="width:50px;height:50px;background:var(--card2);color:var(--mu)">؟</div>'}<span class="mu">${label}</span><span style="font-size:12px">${t ? esc(tname(t)) : '—'}</span><span class="pill" style="background:#C6F43226;color:var(--lime)">${P(pts)}</span></div>`;
  };
  let x = `<div class="cd"><div class="sb" style="margin-bottom:10px"><span class="h" style="font-size:19px">توقعات الموسم</span>${p.open ? `<button class="pill" style="background:var(--lime);color:#120B2E" data-act="picks"><i class="ti ti-pencil"></i> ${mine.cl ? 'غيّر' : 'اختار'}</button>` : '<span class="mu"><i class="ti ti-lock"></i> اتقفلت</span>'}</div>
    <div class="row" style="align-items:flex-start">${slot('cl', 'الأبطال', 30)}${slot('pl', 'البريميرليج', 20)}${slot('laliga', 'الليجا', 20)}</div>`;
  if (p.open) x += `<div class="mu" style="text-align:center;margin-top:8px">بتتقفل ${esc(fmtDate.format(new Date(p.lock)))}، ومحدش هيشوف اختيارك غير بعد القفل</div>`;
  else if (p.all && p.all.length) {
    x += `<div class="mu" style="margin:12px 0 4px">الشلة اختارت</div>` + p.all.filter((q) => M[q.m]).map((q) => `<div class="sb" style="padding:6px 0;border-top:1px solid #2A2060"><span class="row">${av(q.m, 28)}<span style="font-size:13px">${nm(q.m)}</span></span><span class="row" style="gap:4px">${['cl', 'pl', 'laliga'].map((k) => { const t = q[k] && teamById(q[k]); return t ? crest(t, 26) : '<span class="mu">—</span>'; }).join('')}</span></div>`).join('');
  }
  return x + `</div>`;
}
function partyCard() {
  const end = new Date(S.st.picks.end);
  const days = Math.ceil((end - Date.now()) / 86400000);
  if (days > 0) return `<div class="cd" style="display:flex;align-items:center;gap:12px"><i class="ti ti-confetti" style="font-size:36px;color:var(--yellow)"></i><div><span class="h" style="font-size:30px;color:var(--yellow)">${days}</span> <span style="font-size:14px">يوم على حفلة آخر الموسم والجوايز</span></div></div>`;
  const s = S.st.season.filter((q) => M[q.m]);
  if (!s.length) return '';
  const first = s.filter((q) => q.rank === 1), lastPts = s[s.length - 1].pts, last = s.filter((q) => q.pts === lastPts);
  const cab = S.st.cabinet;
  const most = (k) => { let b = null; for (const q of s) { const v = (cab[q.m] || {})[k] || 0; if (v && (!b || v > b.v)) b = { m: q.m, v }; } return b; };
  const award = (icon, color, title, ids, sub) => ids.length ? `<div class="sb" style="padding:10px 0;border-top:1px solid #2A2060"><span class="row"><i class="ti ${icon}" style="font-size:28px;color:${color}"></i><span><div class="h" style="font-size:17px">${title}</div><div class="mu">${sub || ''}</div></span></span><span class="row">${ids.map((id) => av(id, 34)).join('')}</span></div>` : '';
  const ex = most('exact'), sim = most('simeone'), jk = most('joker');
  return `<div class="cd" style="outline:2px solid var(--yellow)"><div class="row"><i class="ti ti-confetti" style="font-size:36px;color:var(--yellow)"></i><div class="h" style="font-size:24px">حفلة آخر الموسم</div></div>
    ${award('ti-crown', 'var(--lime)', 'فحل الموسم', first.map((q) => q.m), first.length ? first[0].pts + ' نقطة' : '')}
    ${award('ti-mood-sad', 'var(--pink)', 'أبو جيصة الموسم', last.map((q) => q.m), lastPts + ' نقطة')}
    ${ex ? award('ti-target', 'var(--yellow)', 'ملك اتنين قبص هنا', [ex.m], ex.v + ' مرة') : ''}
    ${jk ? award('ti-cards', 'var(--orange)', 'ملك الجوكر', [jk.m], jk.v + ' مرة') : ''}
    ${sim ? award('ti-zzz', 'var(--lilac)', 'عادل سيميوني الموسم', [sim.m], sim.v + ' جولة') : ''}</div>`;
}
function shillaCabinet() {
  const s = S.st.season.filter((q) => M[q.m]);
  if (s.length < 2) return '';
  const cab = S.st.cabinet;
  const ic = (k, v) => v ? `<span class="pill" style="background:${TITLE[k].c}26;color:${TITLE[k].c};padding:1px 7px"><i class="ti ${TITLE[k].i}"></i>${v}</span>` : '';
  return `<div class="ttl">خزانة الشلة</div><div class="cd">${s.map((q) => { const c = cab[q.m] || {}; const icons = ['fahl', 'naeb', 'exact', 'abugesa', 'simeone'].map((k) => ic(k, c[k])).join(''); return `<div class="sb" style="padding:7px 0;border-top:1px solid #2A2060"><span class="row">${av(q.m, 30)}<span style="font-size:14px">${nm(q.m)}</span></span><span class="row" style="gap:3px;flex-wrap:wrap;justify-content:flex-end">${icons || '<span class="mu">لسه</span>'}</span></div>`; }).join('')}</div>`;
}
// ---------- notifications (every member) ----------
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function b64u(s) {
  const p = '='.repeat((4 - (s.length % 4)) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}
const swReady = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('sw')), 6000))]);
async function pushFn(body) {
  let r;
  try {
    r = await fetch(`${SB}/functions/v1/push`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch (e) { const er = new Error('net'); er.code = 'net'; throw er; }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) { const er = new Error(d.error || 'net'); er.code = d.error || 'net'; throw er; }
  return d;
}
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
  if (S.push === 'ios') { toast('على الآيفون: ثبّت فسيازي على الشاشة الرئيسية الأول، وافتحه من الأيقونة', true); return; }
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
    burst('ti-bell-ringing', 'الإشعارات اشتغلت!', 'هنفكّرك قبل ما الماتشات تقفل', 'var(--cyan)');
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
  return `<div class="cd" style="display:flex;gap:12px;align-items:center;outline:1.5px dashed var(--cyan)"><i class="ti ti-bell-ringing" style="font-size:32px;color:var(--cyan)"></i><div style="flex:1"><div style="font-weight:600">فعّل الإشعارات</div><div class="mu">هنفكّرك قبل ما الماتشات تقفل، عشان ماتبقاش عادل سيميوني</div></div>
    <button class="b3" style="background:var(--cyan);color:#120B2E" data-act="push-on">فعّل</button><button class="mu" data-act="nopush" aria-label="اقفل"><i class="ti ti-x" style="font-size:18px"></i></button></div>`;
}
function notifCard() {
  const st = S.push;
  if (!st) return '';
  const body = {
    on: ['ti-bell-check', 'var(--lime)', 'الإشعارات شغّالة', 'هيوصلك تنبيه قبل ما الماتشات تقفل', '<button class="b3" data-act="push-test">جرّب</button><button class="b3" data-act="push-off-ask">وقّف</button>'],
    off: ['ti-bell', 'var(--cyan)', 'الإشعارات مقفولة', 'فعّلها عشان نفكّرك قبل القفل', '<button class="b3" style="background:var(--cyan);color:#120B2E" data-act="push-on">فعّل</button>'],
    denied: ['ti-bell-off', 'var(--pink)', 'إنت قافل الإشعارات', 'افتحها من إعدادات الموقع في المتصفح (علامة القفل جنب اللينك)', ''],
    ios: ['ti-device-mobile', 'var(--yellow)', 'الإشعارات على الآيفون', 'ثبّت فسيازي على الشاشة الرئيسية الأول، وافتحه من الأيقونة، وبعدين فعّلها من هنا', ''],
    unsupported: ['ti-bell-off', 'var(--mu)', 'الإشعارات مش مدعومة', 'المتصفح ده مش بيدعم الإشعارات، جرب Chrome', ''],
  }[st];
  return `<div class="cd" style="display:flex;gap:12px;align-items:center"><i class="ti ${body[0]}" style="font-size:30px;color:${body[1]}"></i><div style="flex:1"><div style="font-weight:600">${body[2]}</div><div class="mu">${body[3]}</div></div>${body[4] ? `<div class="row" style="gap:6px">${body[4]}</div>` : ''}</div>`;
}

// ---------- profile photos ----------
async function avatarFn(body) {
  let r;
  try {
    r = await fetch(`${SB}/functions/v1/avatar`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch (e) { const er = new Error('net'); er.code = 'net'; throw er; }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) { const er = new Error(d.error || 'net'); er.code = d.error || 'net'; throw er; }
  return d;
}
function squareJpeg(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const side = Math.min(im.naturalWidth, im.naturalHeight), out = 320;
      const c = document.createElement('canvas'); c.width = out; c.height = out;
      const g = c.getContext('2d');
      g.fillStyle = '#120B2E'; g.fillRect(0, 0, out, out);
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
      closeSheet(); toast('الصورة اتحطت 📸'); load(true); if (S.adm) loadAdmin(true);
    } catch (e) { toast(e.code === 'image' || e.message === 'image' ? 'الصورة دي مش نافعة، جرب صورة تانية' : errText(e), true); }
  };
  inp.click();
}
async function deletePhoto(member) {
  try {
    await avatarFn({ token: TOKEN, member: member || null, image: null });
    const id = member || S.st.me.id;
    if (M[id]) M[id].avatar = null;
    closeSheet(); toast('الصورة اتشالت'); load(true); if (S.adm) loadAdmin(true);
  } catch (e) { toast(errText(e), true); }
}

// ---------- admin dashboard ----------
const LTR = (s) => `<span dir="ltr" style="unicode-bidi:isolate">${s}</span>`;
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
    if (S.tab === 'dash' && !ov.innerHTML) render();
  } catch (e) { if (!quiet) toast(errText(e), true); }
  finally { S.admLoading = false; }
}
const QUICK = ['يلا اتوقّع يا عادل سيميوني 😂', 'الجولة بتقفل قرّب، الحق ⏰', 'النتايج نزلت، شوف الترتيب 👀', 'متنساش توقعات الموسم 🏆'];
function admMissing() {
  const a = S.adm, r = a.round;
  if (!r) return [];
  const open = r.matches.filter((m) => m.open);
  return a.members.filter((mb) => open.some((m) => !m.done.includes(mb.id)));
}
function dash() {
  const a = S.adm;
  let x = `<div class="sb" style="margin-bottom:10px"><span class="h" style="font-size:30px;line-height:1;color:var(--lime)">لوحة الأدمن</span><button class="b3" data-act="adm-refresh"><i class="ti ti-refresh"></i> حدّث</button></div>`;
  if (!a) { setTimeout(() => loadAdmin(), 0); return x + `<div class="cd empty"><i class="ti ti-loader-2"></i>بنجيب البيانات...</div>`; }
  const mem = a.members.filter((m) => M[m.id]), n = mem.length, on = new Set(a.push.on);
  const r = a.round, ms = r ? r.matches : [];
  const fullRound = mem.filter((m) => ms.length && m.round_done >= ms.length).length;
  const season = mem.filter((m) => m.season === 3).length;
  const stat = (icon, color, label, val, tot) => `<div class="cd" style="margin:0;padding:10px;display:flex;align-items:center;gap:10px"><span style="width:40px;height:40px;border-radius:50%;background:${color}26;display:flex;align-items:center;justify-content:center;flex-shrink:0"><i class="ti ${icon}" style="font-size:22px;color:${color}"></i></span><div style="min-width:0"><div class="h" style="font-size:24px;line-height:1.1">${LTR(val + '<span class="mu" style="font-size:14px">/' + tot + '</span>')}</div><div class="mu" style="white-space:nowrap">${label}</div></div></div>`;
  x += `<div class="grid2" style="margin-bottom:12px">${stat('ti-users', 'var(--lime)', 'في الشلة', n, a.max)}${stat('ti-ball-football', 'var(--cyan)', 'خلّصوا الجولة', fullRound, n)}${stat('ti-trophy', 'var(--yellow)', 'اختاروا الموسم', season, n)}${stat('ti-bell-ringing', 'var(--pink)', 'مفعّلين الإشعارات', mem.filter((m) => on.has(m.id)).length, n)}</div>`;

  // round: who predicted what match (never the score before kickoff)
  if (r) {
    const miss = admMissing();
    x += `<div class="ttl">الجولة ${r.number} · مين اتوقّع؟</div><div class="cd"><div class="mu" style="margin-bottom:6px"><i class="ti ti-eye-off"></i> قبل الماتش بتشوف مين اتوقّع بس. النتيجة اللي توقعها كل واحد بتبان للكل أول ما الماتش يبدأ.</div>`;
    x += ms.map((m) => {
      const done = mem.filter((mb) => m.done.includes(mb.id)), left = mem.filter((mb) => !m.done.includes(mb.id));
      const stp = m.open ? `<span class="pill" style="background:#C6F43226;color:var(--lime)">مفتوح</span>` : m.status === 'live' ? `<span class="pill" style="background:#3A1440;color:var(--pink)"><span class="pl"></span> مباشر</span>` : `<span class="pill" style="background:var(--card2);color:var(--mu)"><i class="ti ti-lock"></i> ${m.status === 'finished' ? 'خلص' : 'اتقفل'}</span>`;
      return `<div style="padding:10px 0;border-top:1px solid #2A2060"><div class="sb"><span class="row">${crest(m.home, 26)}<span style="font-size:13px;font-weight:600">${esc(tname(m.home))} × ${esc(tname(m.away))}</span>${crest(m.away, 26)}</span><span class="h" style="font-size:20px">${LTR(done.length + '<span class="mu" style="font-size:13px">/' + n + '</span>')}</span></div>
        <div class="sb" style="margin-top:4px"><span class="mu">${esc(when(m.kickoff))}</span>${stp}</div>
        <div class="row" style="flex-wrap:wrap;gap:4px;margin-top:6px">${done.map((mb) => av(mb.id, 26)).join('')}${left.map((mb) => `<span style="opacity:.3">${av(mb.id, 26)}</span>`).join('')}</div>
        ${m.open && left.length ? `<div class="mu" style="margin-top:4px;color:var(--lilac)"><i class="ti ti-zzz"></i> لسه: ${left.map((mb) => esc(mb.name)).join('، ')}</div>` : ''}</div>`;
    }).join('');
    if (miss.length) x += `<div class="row" style="margin-top:10px"><button class="b3" style="background:var(--cyan);color:#120B2E;flex:1;justify-content:center" data-act="adm-push" data-v="missing"><i class="ti ti-bell-ringing"></i> نبّه اللي لسه (${miss.length})</button><button class="b3" style="flex:1;justify-content:center" data-act="nag"><i class="ti ti-brand-whatsapp"></i> انكشهم واتساب</button></div>`;
    x += `</div>`;
  }

  // members
  x += `<div class="ttl">الأعضاء</div><div class="cd" style="padding:4px 12px">${mem.map((m) => {
    const chip = (ok, txt, c) => `<span class="pill" style="padding:1px 7px;background:${ok ? c + '26' : 'var(--card2)'};color:${ok ? c : 'var(--mu)'}">${txt}</span>`;
    return `<button data-act="adm-member" data-v="${m.id}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:inherit;padding:9px 0;border-top:1px solid #2A2060">${av(m.id, 36)}<div style="flex:1;min-width:0"><div class="sb"><span style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.name)} ${m.admin ? '<i class="ti ti-shield-check" style="color:var(--lime)"></i>' : ''}</span><span class="mu" style="white-space:nowrap">${ago(m.seen)}</span></div>
      <div class="row" style="gap:4px;flex-wrap:wrap;margin-top:3px">${chip(ms.length && m.round_done >= ms.length, `<i class="ti ti-ball-football"></i>${LTR(m.round_done + '/' + ms.length)}`, '#C6F432')}${chip(m.season === 3, `<i class="ti ti-trophy"></i>${m.season === 3 ? 'الموسم' : LTR((m.season || 0) + '/3')}`, '#FFD23F')}${chip(on.has(m.id), `<i class="ti ti-bell${on.has(m.id) ? '' : '-off'}"></i>`, '#3DDCFF')}${m.joker ? chip(true, `<i class="ti ti-cards"></i>جوكر`, '#FF9F43') : ''}${chip(m.google, m.google ? '<i class="ti ti-brand-google"></i>' : '<i class="ti ti-key"></i>', '#B9A3FF')}<span class="mu" style="margin-inline-start:auto">${m.pts} نقطة</span></div></div></button>`;
  }).join('')}</div>`;

  // send a notification
  const opts = `<option value="all">الشلة كلها</option><option value="missing">اللي لسه ماتوقعوش</option>` + mem.filter((m) => m.id !== S.st.me.id).map((m) => `<option value="${m.id}">${esc(m.name)}${on.has(m.id) ? '' : ' (مش مفعّل)'}</option>`).join('');
  x += `<div class="ttl">ابعت إشعار</div><div class="cd"><label class="mu">لمين؟</label><select class="fld" id="ptarget" style="margin:4px 0 10px">${opts}</select>
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">${QUICK.map((q, i) => `<button class="pill" style="background:var(--card2)" data-act="quick" data-v="${i}">${esc(q)}</button>`).join('')}</div>
    <textarea class="fld" id="pmsg" maxlength="180" rows="3" placeholder="اكتب رسالتك..." style="height:auto;padding:10px;resize:none;text-align:right"></textarea>
    <button class="b1" style="margin-top:10px" data-act="adm-send"><i class="ti ti-send"></i> ابعت</button>
    <div class="mu" style="margin-top:6px">بيوصل للي مفعّلين الإشعارات. والتذكير قبل القفل بساعة بيتبعت لوحده.</div></div>`;

  const log = a.push.log.filter((l) => M[l.m]).slice(0, 8);
  if (log.length) x += `<div class="cd"><div style="font-weight:600;margin-bottom:4px">آخر الإشعارات</div>${log.map((l) => `<div style="padding:6px 0;border-top:1px solid #2A2060"><div class="sb"><span class="row" style="gap:6px">${av(l.m, 22)}<span style="font-size:13px">${nm(l.m)}</span><span class="pill" style="padding:0 7px;background:var(--card2);color:var(--mu)">${{ remind: 'تذكير أوتوماتيك', season: 'تذكير الموسم', admin: 'منك', test: 'تجربة' }[l.kind] || ''}</span></span><span class="mu">${ago(l.at)}</span></div><div class="mu">${esc(l.body || l.title)}</div></div>`).join('')}</div>`;

  // activity
  const acts = a.activity.filter((q) => M[q.m]).slice(0, 15);
  if (acts.length) x += `<div class="ttl">آخر النشاط</div><div class="cd" style="padding:4px 12px">${acts.map((q) => `<div class="sb" style="padding:7px 0;border-top:1px solid #2A2060"><span class="row" style="gap:6px">${av(q.m, 24)}<span style="font-size:13px">${nm(q.m)} ${q.kind === 'pred' ? `اتوقّع ${esc(tname(q.home))} × ${esc(tname(q.away))}` : q.kind === 'season' ? 'سجّل توقعات الموسم' : 'دخل الشلة'}</span></span><span class="mu" style="white-space:nowrap">${ago(q.at)}</span></div>`).join('')}</div>`;

  // controls
  const link = APP_URL + '?i=' + a.invite;
  const lock = new Date(a.lock), lv = `${lock.getFullYear()}-${pad(lock.getMonth() + 1)}-${pad(lock.getDate())}T${pad(lock.getHours())}:${pad(lock.getMinutes())}`;
  x += `<div class="ttl">التحكم</div><div class="cd"><div style="font-weight:600;margin-bottom:6px">لينك الدعوة</div><div class="mu" style="direction:ltr;text-align:left;word-break:break-all;margin-bottom:8px">${esc(link)}</div>
    <div class="row" style="flex-wrap:wrap"><button class="b3" data-act="share-invite"><i class="ti ti-share"></i> ابعته للشلة</button><button class="b3" data-act="copy" data-v="${esc(link)}"><i class="ti ti-copy"></i> انسخ</button><button class="b3" data-act="adm-newlink"><i class="ti ti-refresh"></i> لينك جديد</button></div></div>
    <div class="cd"><div style="font-weight:600;margin-bottom:4px">قفل توقعات الموسم</div><div class="mu" style="margin-bottom:8px">دلوقتي: ${esc(fmtDate.format(lock))} الساعة ${esc(new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }).format(lock))}</div>
    <div class="row"><input class="fld" type="datetime-local" id="plock" value="${lv}" style="flex:1;text-align:center;direction:ltr"><button class="b3" data-act="adm-lock">غيّر</button></div></div>
    <div class="cd" style="display:flex;align-items:center;gap:12px"><i class="ti ti-refresh-dot" style="font-size:30px;color:var(--cyan)"></i><div style="flex:1"><div style="font-weight:600">حدّث الماتشات والنتايج</div><div class="mu">بيتحدثوا لوحدهم، ده لو حاسس إن في حاجة متأخرة</div></div><button class="b3" data-act="adm-sync">حدّث</button></div>`;
  x += bigMatchCard();
  return x;
}
function bigMatchCard() {
  const cands = (S.st.admin || {}).candidates || [];
  let x = `<div class="cd"><div style="font-weight:600;margin-bottom:4px">ماتش القمة <i class="ti ti-flame" style="color:var(--yellow)"></i></div><div class="mu" style="margin-bottom:8px">ماتشات دوري الأبطال الجاية من بره فرقنا، ضيف اللي يعجبك للجولة</div>`;
  x += cands.length ? cands.map((m) => `<div class="sb" style="padding:7px 0;border-top:1px solid #2A2060"><span class="row">${crest(m.home, 28)}<span style="font-size:13px">${esc(tname(m.home))} و${esc(tname(m.away))}</span>${crest(m.away, 28)}</span><button class="pill" style="background:${m.big ? 'var(--pink)' : 'var(--yellow)'};color:#120B2E" data-act="big" data-v="${m.id}" data-on="${m.big ? 0 : 1}">${m.big ? 'شيله' : 'ضيفه'}</button></div><div class="mu" style="margin-top:-4px">${esc(when(m.kickoff))}</div>`).join('') : '<div class="mu">مفيش ماتشات أبطال في الأيام الجاية</div>';
  return x + `</div>`;
}
function memberSheet(id) {
  const a = S.adm, m = a.members.find((q) => q.id === id);
  if (!m) return;
  const on = a.push.on.includes(id), me = id === S.st.me.id;
  const ms = a.round ? a.round.matches : [];
  const row = (icon, label, val) => `<div class="sb" style="padding:7px 0;border-top:1px solid #2A2060"><span class="row" style="gap:6px"><i class="ti ${icon}" style="color:var(--mu)"></i><span style="font-size:13px">${label}</span></span><span style="font-size:13px">${val}</span></div>`;
  S.target = id;
  sheet(`<div style="display:flex;flex-direction:column;align-items:center;gap:6px;margin-bottom:8px">${av(id, 60)}<div class="h" style="font-size:24px">${esc(m.name)} ${m.admin ? '<i class="ti ti-shield-check" style="color:var(--lime)"></i>' : ''}</div><div class="mu">دخل الشلة ${esc(fmtDate.format(new Date(m.joined)))} · آخر ظهور ${ago(m.seen)}</div></div>
    ${row('ti-login', 'بيدخل بـ', m.google ? 'جوجل' : 'اسم ورقم سري')}
    ${row('ti-bell', 'الإشعارات', on ? '<span style="color:var(--lime)">شغّالة</span>' : '<span style="color:var(--pink)">مقفولة</span>')}
    ${row('ti-ball-football', 'توقعات الجولة', ms.length ? LTR(m.round_done + '/' + ms.length) + (m.joker ? ' · حط الجوكر' : '') : '—')}
    ${row('ti-trophy', 'توقعات الموسم', m.season === 3 ? 'اختار التلاتة' : `اختار ${LTR((m.season || 0) + '/3')}`)}
    ${row('ti-chart-bar', 'كل توقعاته', m.preds)}
    ${row('ti-star', 'نقطه', m.pts)}
    <div class="mu" style="margin:8px 0 10px"><i class="ti ti-eye-off"></i> اختياراته بتبان للكل بعد القفل: نتيجة كل ماتش أول ما يبدأ، والموسم بعد ${esc(fmtDate.format(new Date(a.lock)))}.</div>
    ${me ? '' : `<button class="b1" data-act="adm-push" data-v="${id}"><i class="ti ti-bell-ringing"></i> ابعتله إشعار</button>
    <div class="row" style="flex-wrap:wrap;margin-top:10px;justify-content:center"><button class="b3" data-act="photo" data-v="${id}"><i class="ti ti-camera"></i> ${M[id] && M[id].avatar ? 'غيّر صورته' : 'حط له صورة'}</button>${M[id] && M[id].avatar ? `<button class="b3" style="color:var(--pink)" data-act="photo-del" data-v="${id}"><i class="ti ti-trash"></i> شيل صورته</button>` : ''}</div>
    <div class="row" style="flex-wrap:wrap;margin-top:10px;justify-content:center">${m.pin ? `<button class="b3" data-act="resetpin" data-v="${id}"><i class="ti ti-key"></i> رقم سري جديد</button>` : ''}<button class="b3" data-act="adm-admin" data-v="${id}" data-on="${m.admin ? 0 : 1}"><i class="ti ti-shield"></i> ${m.admin ? 'شيل الأدمن' : 'اعمله أدمن'}</button><button class="b3" style="color:var(--pink)" data-act="kick" data-v="${id}"><i class="ti ti-user-x"></i> شيله</button></div>`}`);
}
function pushSheet(target) {
  const a = S.adm, name = target === 'missing' ? `اللي لسه ماتوقعوش (${admMissing().length})` : target === 'all' ? 'الشلة كلها' : esc((a.members.find((q) => q.id === target) || {}).name || '');
  const off = target !== 'missing' && target !== 'all' && !a.push.on.includes(target);
  S.pushTarget = target;
  sheet(`<div class="ttl" style="text-align:center">إشعار لـ ${name}</div>
    ${off ? '<div class="mu" style="text-align:center;color:var(--pink);margin-bottom:8px">مفعّلش الإشعارات، هنفتحلك واتساب تبعتهاله</div>' : ''}
    <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">${QUICK.map((q, i) => `<button class="pill" style="background:var(--card2)" data-act="quick" data-v="${i}">${esc(q)}</button>`).join('')}</div>
    <textarea class="fld" id="pmsg" maxlength="180" rows="3" placeholder="اكتب رسالتك..." style="height:auto;padding:10px;resize:none;text-align:right">${target === 'missing' ? esc(QUICK[0]) : ''}</textarea>
    <button class="b1" style="margin-top:10px" data-act="adm-send"><i class="ti ti-send"></i> ابعت</button>`);
}
async function admSend(el) {
  const msg = (document.getElementById('pmsg') || {}).value || '';
  const tEl = document.getElementById('ptarget');
  const target = ov.innerHTML && S.pushTarget ? S.pushTarget : tEl ? tEl.value : 'all';
  if (!msg.trim()) { toast('اكتب الرسالة الأول', true); return; }
  el.disabled = true;
  try {
    const d = await pushFn({ mode: 'admin', token: TOKEN, target, body: msg });
    S.pushTarget = null;
    const txt = `${msg}\n${APP_URL}`;
    if (!d.sent.length && !d.none.length) { closeSheet(); toast('مفيش حد يتبعتله دلوقتي'); return; }
    if (d.none.length) {
      S.waText = txt;
      sheet(`<div class="ttl" style="text-align:center">${d.sent.length ? `وصل لـ ${d.sent.length} ✅` : 'محدش منهم مفعّل الإشعارات'}</div>
        <div class="mu" style="text-align:center;margin-bottom:12px">دول مفعّلوش الإشعارات: ${d.none.map(esc).join('، ')}</div>
        <button class="b1" data-act="wa-send"><i class="ti ti-brand-whatsapp"></i> ابعتلهم واتساب</button><button class="b2" style="margin-top:8px" data-act="close">خلاص</button>`);
    } else { closeSheet(); burst('ti-send', 'اتبعت!', `وصل لـ ${d.sent.length === 1 ? esc(d.sent[0]) : d.sent.length + ' من الشلة'}`, 'var(--cyan)'); }
    if (document.getElementById('pmsg') && !ov.innerHTML) document.getElementById('pmsg').value = '';
    loadAdmin(true);
  } catch (e) { toast(errText(e), true); }
  finally { el.disabled = false; }
}

function picksSheet() {
  const p = S.st.picks, o = p.options || {}, mine = { ...(p.mine || {}) };
  S.pickDraft = mine;
  const sec = (k, comp, label) => `<div class="h" style="font-size:18px;margin:10px 0 6px">${label}</div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${(o[comp] || []).map((t) => `<button data-act="pick-team" data-k="${k}" data-v="${t.id}" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 2px;border-radius:12px;${mine[k] === t.id ? 'background:var(--card2);outline:2px solid var(--lime)' : ''}">${crest(t, 40)}<span style="font-size:11px;line-height:1.2;text-align:center">${esc(tname(t))}</span></button>`).join('') || '<span class="mu">لسه مفيش فرق</span>'}</div>`;
  sheet(`<div class="ttl" style="text-align:center">توقعات الموسم</div><div class="mu" style="text-align:center">اختار بطل كل بطولة، وتقدر تغيّر لحد ${esc(fmtDate.format(new Date(p.lock)))}</div>
    ${sec('cl', 'uefa.champions', 'بطل دوري الأبطال · 30 نقطة')}${sec('pl', 'eng.1', 'بطل البريميرليج · 20 نقطة')}${sec('laliga', 'esp.1', 'بطل الليجا · 20 نقطة')}
    <button class="b1" style="margin-top:16px" data-act="save-picks"><i class="ti ti-check"></i> سجّل</button>`);
  ov.querySelectorAll('img[data-ab]').forEach((im) => { im.onerror = () => { im.parentNode.textContent = im.dataset.ab; }; });
}

function profileSheet() {
  const me = S.st.me;
  S.profColor = me.color;
  const has = (M[me.id] || {}).avatar;
  sheet(`<div class="ttl" style="text-align:center">بياناتك</div><div style="display:flex;flex-direction:column;align-items:center;gap:8px;margin-bottom:12px">${av(me.id, 72)}<div class="row"><button class="b3" data-act="photo"><i class="ti ti-camera"></i> ${has ? 'غيّر صورتك' : 'حط صورتك'}</button>${has ? '<button class="b3" style="color:var(--pink)" data-act="photo-del"><i class="ti ti-trash"></i> شيلها</button>' : ''}</div></div><label class="mu">اسمك في الشلة</label><input class="fld" id="pname" maxlength="16" value="${esc(me.name)}" style="margin:4px 0 12px">
    <div class="mu" style="margin-bottom:6px">لونك</div><div class="row" style="flex-wrap:wrap;gap:10px" id="pcolors">${COLORS.map((c) => `<button class="sw ${c === me.color ? 'on' : ''}" style="background:${c}" data-act="pcolor" data-v="${c}" aria-label="لون"></button>`).join('')}</div>
    <div class="err" id="perr"></div><button class="b1" data-act="save-profile"><i class="ti ti-check"></i> احفظ</button>`);
}

// ---------- auth screens ----------
const GOOGLE_CLIENT_ID = '992962955526-lm551hgc11aaed9a64rrak15g08rodut.apps.googleusercontent.com';
const invite = () => LS.get('fz_inv');
const LOGO = `<div style="text-align:center;margin:34px 0 20px"><div class="h" style="font-size:64px;color:var(--lime);line-height:1">فسيازي</div><div style="font-size:16px;margin-top:6px">دوري توقعات الشلة</div>
  <div class="row" style="justify-content:center;gap:6px;margin-top:10px;flex-wrap:wrap">${['ti-crown', 'ti-target', 'ti-cards', 'ti-mood-sad', 'ti-zzz'].map((i, k) => `<span style="width:38px;height:38px;border-radius:50%;background:var(--card);display:flex;align-items:center;justify-content:center"><i class="ti ${i}" style="font-size:20px;color:${['#C6F432', '#FFD23F', '#FF9F43', '#FF4D8D', '#B9A3FF'][k]}"></i></span>`).join('')}</div></div>`;
const GBOX = (id) => `<div id="${id}" class="gbox" style="display:flex;justify-content:center;min-height:46px"><span class="mu">بنجهز زرار جوجل...</span></div>`;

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
  g.renderButton(el, { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: mode === 'link' ? 'continue_with' : 'signin_with', locale: 'ar', width: Math.min(340, Math.max(220, el.clientWidth || 300)) });
}
async function gauth(body) {
  let r;
  try {
    r = await fetch(`${SB}/functions/v1/google-auth`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch (e) { const er = new Error('net'); er.code = 'net'; throw er; }
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) { const er = new Error(d.error || 'net'); er.code = d.error || 'net'; throw er; }
  return d;
}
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
function welcomeView() {
  const inv = invite();
  app.innerHTML = LOGO + `<div class="cd" style="padding:18px 16px;text-align:center">
    <div style="font-size:15px;margin-bottom:14px">${inv ? 'اتعزمت على دوري الشلة 🎉 ادخل بحساب جوجل وخلاص' : 'ادخل بحساب جوجل بتاعك'}</div>
    ${GBOX('gbtn')}<div class="err" id="gerr" style="margin-top:8px"></div></div>
    <div class="mu" style="text-align:center;line-height:2">
      <button class="mu" data-act="to-login" style="padding:4px"><span style="color:var(--cyan)">ادخل بالاسم والرقم السري</span></button><br>
      ${inv ? '<button class="mu" data-act="to-join" style="padding:4px">مش عايز جوجل؟ <span style="color:var(--cyan)">اعمل حساب باسم ورقم سري</span></button>' : 'أول مرة؟ محتاج لينك الدعوة من الجروب'}</div>`;
  renderGoogle('gbtn', 'login');
}
function googleJoinView() {
  const inv = invite();
  if (!S.gcred) return welcomeView();
  if (!inv) {
    app.innerHTML = LOGO + `<div class="cd empty"><i class="ti ti-link"></i>حساب جوجل بتاعك لسه مش في الشلة.<br>افتح لينك الدعوة اللي في الجروب وجرب تاني.</div>
      <div style="text-align:center"><button class="b3" data-act="gsignout"><i class="ti ti-arrow-right"></i> رجوع</button></div>`;
    return;
  }
  app.innerHTML = LOGO + `<div class="cd" style="padding:16px"><div style="font-size:15px;margin-bottom:12px">خطوة أخيرة: اسمك ولونك 👇</div>
    <label class="mu">اسمك اللي هيظهر للشلة</label><input class="fld" id="gname" maxlength="16" value="${esc(S.gname || '')}" style="margin:4px 0 14px">
    <div class="mu" style="margin-bottom:6px">اختار لونك</div><div class="row" style="flex-wrap:wrap;gap:10px;margin-bottom:6px">${COLORS.map((c) => `<button class="sw ${c === S.joinColor ? 'on' : ''}" style="background:${c}" data-act="jcolor" data-v="${c}" aria-label="لون"></button>`).join('')}</div>
    <div class="err" id="jerr"></div><button class="b1" data-act="gjoin">يلا ندخل <i class="ti ti-chevron-left"></i></button></div>`;
}
function joinView() {
  const inv = invite();
  if (!inv) return welcomeView();
  app.innerHTML = LOGO + `<div class="cd" style="padding:16px"><label class="mu">اسمك اللي هيظهر للشلة</label><input class="fld" id="jname" maxlength="16" autocomplete="nickname" style="margin:4px 0 14px">
    <label class="mu">اعمل رقم سري 4 أرقام (هتدخل بيه بعد كده)</label><input class="fld pin" id="jpin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" style="margin:4px 0 14px">
    <div class="mu" style="margin-bottom:6px">اختار لونك</div><div class="row" style="flex-wrap:wrap;gap:10px;margin-bottom:6px">${COLORS.map((c) => `<button class="sw ${c === S.joinColor ? 'on' : ''}" style="background:${c}" data-act="jcolor" data-v="${c}" aria-label="لون"></button>`).join('')}</div>
    <div class="err" id="jerr"></div><button class="b1" data-act="join">يلا ندخل <i class="ti ti-chevron-left"></i></button></div>
    <div style="text-align:center"><button class="mu" data-act="to-welcome" style="padding:10px"><span style="color:var(--cyan)">ادخل بجوجل أحسن</span></button></div>`;
}
function loginView() {
  app.innerHTML = `<div style="text-align:center;margin:40px 0 22px"><div class="h" style="font-size:64px;color:var(--lime);line-height:1">فسيازي</div><div style="font-size:16px;margin-top:6px">أهلا بيك تاني</div></div>
    <div class="cd" style="padding:16px"><label class="mu">اسمك في الشلة</label><input class="fld" id="lname" maxlength="16" autocomplete="username" style="margin:4px 0 14px">
    <label class="mu">رقمك السري</label><input class="fld pin" id="lpin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="current-password" style="margin:4px 0 6px">
    <div class="err" id="lerr"></div><button class="b1" data-act="login">ادخل <i class="ti ti-chevron-left"></i></button></div>
    <div class="mu" style="text-align:center;line-height:1.8"><button class="mu" data-act="to-welcome" style="padding:6px"><span style="color:var(--cyan)">ادخل بجوجل</span></button><br>نسيت رقمك السري؟ كلم الأدمن يعملك واحد جديد</div>`;
}
function logout(silent) {
  if (TOKEN && !silent) rpc('logout', { p_token: TOKEN }).catch(() => {});
  if (window.google && window.google.accounts) window.google.accounts.id.disableAutoSelect();
  TOKEN = null; LS.del('fz_token'); S.st = null; S.drafts = {}; S.pi = null; S.authMode = null;
  closeSheet(); renderAuth();
}
function cleanUrl() { if (location.search || location.hash) history.replaceState(null, '', location.pathname); }
function signedIn(token) {
  TOKEN = token; LS.set('fz_token', token);
  LS.del('fz_inv'); LS.del('fz_adm');
  cleanUrl();
  app.innerHTML = '<div class="boot"><div class="h boot-logo">فسيازي</div><div class="mu">بنجهز الجولة...</div></div>';
  load();
}

// ---------- actions ----------
const act = {
  tab(v) { S.tab = v; if (v === 'dash' && S.adm) loadAdmin(true); if (v === 'pred' && S.pi === null) S.pi = defaultPi(); render(); scrollTo(0, 0); },
  'go-pred'(v) { S.tab = 'pred'; S.pi = +v; render(); scrollTo(0, 0); },
  pi(v) { S.pi = +v; render(); },
  inc(_, el) { const m = rnd().matches[S.pi], d = draftOf(m); d[el.dataset.k] = Math.min(15, d[el.dataset.k] + 1); render(); },
  dec(_, el) { const m = rnd().matches[S.pi], d = draftOf(m); d[el.dataset.k] = Math.max(0, d[el.dataset.k] - 1); render(); },
  save,
  scorer: scorerSheet,
  'pick-scorer'(v, el) {
    const m = rnd().matches[S.pi], d = draftOf(m);
    if (v === 'none') { d.none = true; d.sid = null; d.sname = null; }
    else if (!v) { d.none = false; d.sid = null; d.sname = null; }
    else { d.none = false; d.sid = +v; d.sname = el.dataset.n; }
    closeSheet(); render();
  },
  async joker(v) {
    const r = rnd();
    const target = v ? +v : null;
    try {
      await rpc('set_joker', { p_token: TOKEN, p_round: r.id, p_match: target });
      r.joker = target;
      if (target) burst('ti-cards', 'الجوكر اتحط!', 'نقط الماتش ده هتتضاعف', 'var(--yellow)');
      render();
    } catch (e) { toast(errText(e), true); load(true); }
  },
  tbl(v) { S.tbl = v; render(); },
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
    const k = el.dataset.k;
    S.pickDraft[k] = S.pickDraft[k] === +v ? null : +v;
    el.parentNode.querySelectorAll('button').forEach((b) => { const on = S.pickDraft[k] === +b.dataset.v; b.style.background = on ? 'var(--card2)' : ''; b.style.outline = on ? '2px solid var(--lime)' : ''; });
  },
  async 'save-picks'() {
    const d = S.pickDraft;
    try {
      await rpc('save_season_picks', { p_token: TOKEN, p_cl: d.cl || null, p_pl: d.pl || null, p_laliga: d.laliga || null });
      S.st.picks.mine = { cl: d.cl || null, pl: d.pl || null, laliga: d.laliga || null };
      closeSheet(); burst('ti-trophy', 'اتسجلت!', 'هنشوف آخر الموسم مين اللي فاهم', 'var(--yellow)'); render();
    } catch (e) { toast(errText(e), true); }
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
  logout() {
    sheet(`<div class="ttl" style="text-align:center">هتخرج؟</div><div class="mu" style="text-align:center;margin-bottom:14px">هتحتاج اسمك ورقمك السري عشان تدخل تاني</div><div class="row"><button class="b2" data-act="close">لأ</button><button class="b1" style="background:var(--pink);color:#fff" data-act="do-logout">اخرج</button></div>`);
  },
  'do-logout'() { logout(false); },
  close: closeSheet,
  'close-ovl'(_, el, ev) { if (ev.target === el) closeSheet(); },
  install() { if (S.installEvt) { S.installEvt.prompt(); S.installEvt = null; render(); } },
  noinstall() { LS.set('fz_noinstall', '1'); render(); },
  copy(v) { copy(v); },
  'share-invite'() {
    const link = APP_URL + '?i=' + S.st.admin.invite;
    share(`تعالى العب معانا فسيازي ⚽ دوري توقعات الشلة\nادخل من هنا واعمل اسمك ورقم سري:\n${link}`);
  },
  async big(v, el) {
    try { await rpc('admin_set_big', { p_token: TOKEN, p_match: +v, p_on: el.dataset.on === '1' }); toast(el.dataset.on === '1' ? 'اتضاف ماتش القمة' : 'اتشال'); load(true); } catch (e) { toast(errText(e), true); }
  },
  resetpin(v) {
    S.target = v;
    sheet(`<div class="ttl" style="text-align:center">رقم سري جديد لـ ${nm(v)}</div><input class="fld pin" id="rpin" inputmode="numeric" maxlength="4" style="margin:8px 0"><div class="err" id="rerr"></div><button class="b1" data-act="do-resetpin">احفظ</button>`);
  },
  async 'do-resetpin'() {
    try { await rpc('admin_reset_pin', { p_token: TOKEN, p_member: S.target, p_pin: document.getElementById('rpin').value }); closeSheet(); toast('اتغير، قوله الرقم الجديد'); } catch (e) { document.getElementById('rerr').textContent = errText(e); }
  },
  kick(v) {
    S.target = v;
    sheet(`<div class="ttl" style="text-align:center">تشيل ${nm(v)} من الشلة؟</div><div class="mu" style="text-align:center;margin-bottom:14px">كل توقعاته ونقطه هتتمسح</div><div class="row"><button class="b2" data-act="close">لأ</button><button class="b1" style="background:var(--pink);color:#fff" data-act="do-kick">شيله</button></div>`);
  },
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
      if (d.error) { errEl.textContent = d.error === 'locked' ? ERR.login_locked : ERR.wrong; el.disabled = false; return; }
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
  reload() { load(); },
  'push-on'(_, el) { enablePush(el); },
  photo(v) { pickPhoto(v || null); },
  'photo-del'(v) { deletePhoto(v || null); },
  nopush() { LS.set('fz_nopush', '1'); render(); },
  async 'push-test'(_, el) {
    el.disabled = true;
    try { await pushFn({ mode: 'test', token: TOKEN }); toast('بعتنالك إشعار تجربة'); } catch (e) { toast(errText(e), true); }
    el.disabled = false;
  },
  'push-off-ask'() {
    sheet(`<div class="ttl" style="text-align:center">توقف الإشعارات؟</div><div class="mu" style="text-align:center;margin-bottom:14px">مش هيوصلك تذكير قبل ما الماتشات تقفل</div><div class="row"><button class="b2" data-act="close">لأ</button><button class="b1" style="background:var(--pink);color:#fff" data-act="push-off">وقّف</button></div>`);
  },
  'push-off'() { disablePush(); },
  'adm-refresh'() { loadAdmin(); load(true); },
  'adm-member'(v) { memberSheet(v); },
  'adm-push'(v) {
    pushSheet(v);
  },
  quick(v) { const t = document.getElementById('pmsg'); if (t) t.value = QUICK[+v]; },
  async 'adm-send'(_, el) {
    const t = S.pushTarget;
    if (ov.innerHTML && t && t !== 'all' && t !== 'missing' && !S.adm.push.on.includes(t)) {
      const msg = document.getElementById('pmsg').value.trim();
      if (!msg) { toast('اكتب الرسالة الأول', true); return; }
      closeSheet(); S.pushTarget = null; share(`${msg}\n${APP_URL}`); return;
    }
    if (!ov.innerHTML) S.pushTarget = null;
    admSend(el);
  },
  'wa-send'() { closeSheet(); share(S.waText || APP_URL); },
  async 'adm-admin'(v, el) {
    const onv = el.dataset.on === '1';
    try { await rpc('admin_set_admin', { p_token: TOKEN, p_member: v, p_on: onv }); closeSheet(); toast(onv ? `${M[v] ? M[v].name : ''} بقى أدمن` : 'اتشال من الأدمن'); loadAdmin(true); load(true); } catch (e) { toast(errText(e), true); }
  },
  'adm-newlink'() {
    sheet(`<div class="ttl" style="text-align:center">تعمل لينك دعوة جديد؟</div><div class="mu" style="text-align:center;margin-bottom:14px">اللينك القديم هيبطل يشتغل لأي حد جديد. اللي دخلوا خلاص مش هيتأثروا.</div><div class="row"><button class="b2" data-act="close">لأ</button><button class="b1" data-act="adm-newlink-do">اعمل جديد</button></div>`);
  },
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
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const fn = act[el.dataset.act];
  if (fn) fn(el.dataset.v, el, ev);
});
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  const b = document.querySelector('[data-act="join"],[data-act="login"]');
  if (b && !TOKEN) b.click();
});

// swipe between matches on the predict screen
let sx = null, sy = null;
document.addEventListener('touchstart', (e) => { if (S.tab === 'pred' && !ov.innerHTML) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  sx = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
  const n = matches().length;
  const ni = dx > 0 ? S.pi + 1 : S.pi - 1; // RTL: swipe right = next
  if (ni >= 0 && ni < n) { S.pi = ni; render(); }
}, { passive: true });

// ---------- timers ----------
function tick() {
  const el = document.getElementById('cdn');
  if (el) {
    const left = +el.dataset.t - Date.now();
    el.textContent = dur(left);
    if (left <= 0 && !S.reloading) { S.reloading = true; setTimeout(() => { S.reloading = false; load(true); }, 4000); }
  }
}
setInterval(tick, 1000);
let lastPoll = Date.now();
setInterval(() => {
  if (!TOKEN || !S.st || document.hidden || ov.innerHTML) return;
  const live = matches().some((m) => m.status === 'live');
  const soon = matches().some((m) => m.status === 'scheduled' && Math.abs(new Date(m.kickoff) - Date.now()) < 3 * 3600000);
  const gap = live ? 45000 : soon ? 90000 : 300000;
  const cm = rnd() && rnd().matches[S.pi];
  const editing = S.tab === 'pred' && cm && cm.open && S.drafts[cm.id] && dirty(cm);
  if (Date.now() - lastPoll >= gap && !S.busy && !editing) { lastPoll = Date.now(); load(true); }
}, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && TOKEN && Date.now() - lastPoll > 30000) { lastPoll = Date.now(); load(true); } });

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; if (S.tab === 'home' && S.st) render(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// ---------- start ----------
(function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('i')) { LS.set('fz_inv', q.get('i')); if (q.get('a')) LS.set('fz_adm', q.get('a')); }
  cleanUrl();
  if (TOKEN) load(); else renderAuth();
})();
})();
