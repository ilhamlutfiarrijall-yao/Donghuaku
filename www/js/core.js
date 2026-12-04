/* DonghuaKu App - core: config, API, storage, helpers */
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const store = {
  get(k, d) { try { const v = localStorage.getItem('dk_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('dk_' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('dk_' + k); } catch {} }
};

/* ---- Server (web) ---- */
const DEFAULT_SERVER = 'https://liyamu.my.id';
const cfg = {
  get server() { return (store.get('server', DEFAULT_SERVER) || DEFAULT_SERVER).replace(/\/+$/, ''); },
  set server(v) { store.set('server', String(v || DEFAULT_SERVER).trim().replace(/\/+$/, '')); cache.clear(); }
};
const abs = u => !u ? '' : /^(https?:|data:|blob:)/.test(u) ? u : cfg.server + (u[0] === '/' ? '' : '/') + u;

const cache = new Map();
async function api(path, { ttl = 90000, force = false } = {}) {
  const key = cfg.server + path, hit = cache.get(key);
  if (!force && hit && Date.now() - hit.t < ttl) return hit.d;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(cfg.server + '/api' + path, { signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    cache.set(key, { t: Date.now(), d });
    store.set('c_' + path, d);           // salinan offline untuk beranda
    return d;
  } catch (e) {
    const old = hit?.d ?? (path === '/home' ? store.get('c_' + path) : null);
    if (old) return old;
    throw e;
  } finally { clearTimeout(to); }
}

/* ---- Local state ---- */
const state = {
  get name() { const u = auth.user; return (u && (u.displayName || u.username)) || store.get('name', 'Penonton'); },
  set name(v) { store.set('name', v); },
  get hist() { return store.get('hist', {}); },       // slug -> {slug,title,poster,ep,pos,dur,t}
  get prog() { return store.get('prog', {}); },       // "slug:ep" -> {pos,dur}
  get favs() { return store.get('favs', []); },       // [{slug,title,poster,t}]
  isFav(slug) { return this.favs.some(f => f.slug === slug); },
  toggleFav(d) {
    let f = this.favs;
    const del = store.get('favdel', {});
    if (f.some(x => x.slug === d.slug)) { f = f.filter(x => x.slug !== d.slug); store.set('favs', f); del[d.slug] = Date.now(); store.set('favdel', del); sync.push(); return false; }
    f.unshift({ slug: d.slug, title: d.title, poster: d.posterUrl || d.poster || '', t: Date.now() });
    delete del[d.slug]; store.set('favdel', del); store.set('favs', f); sync.push(); return true;
  },
  saveProg(d, ep, pos, dur) {
    if (!dur || !isFinite(dur)) return;
    const h = this.hist, p = this.prog;
    h[d.slug] = { slug: d.slug, title: d.title, poster: d.posterUrl || d.poster || '', ep, pos, dur, t: Date.now() };
    p[d.slug + ':' + ep] = { pos, dur };
    store.set('hist', h); store.set('prog', p); sync.push(15000);
  },
  epProg(slug, ep) { const p = this.prog[slug + ':' + ep]; return p && p.dur ? p : null; },
  set(k, v) { store.set('s_' + k, v); },
  s(k, d) { return store.get('s_' + k, d); }
};

/* ---- Akun (MongoDB di server web) + sinkron ---- */
const auth = {
  get token() { return store.get('token', null); },
  get user() { return store.get('user', null); },
  set(token, user) { store.set('token', token); store.set('user', user); },
  clear() { store.del('token'); store.del('user'); store.del('favdel'); },
  get on() { return !!this.token; }
};
async function authApi(method, path, body) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(cfg.server + '/api' + path, {
      method, signal: ctl.signal,
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...(auth.token ? { Authorization: 'Bearer ' + auth.token } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    let d = {}; try { d = await r.json(); } catch {}
    if (r.status === 401 && auth.token && !path.startsWith('/auth/login')) { auth.clear(); }
    if (!r.ok) throw Object.assign(new Error(d.error || 'Gagal (HTTP ' + r.status + ')'), { status: r.status });
    return d;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Server tidak merespons. Periksa koneksi.');
    if (e instanceof TypeError) throw new Error('Tidak bisa terhubung ke server.');
    throw e;
  } finally { clearTimeout(to); }
}
const sync = {
  _t: null, busy: false,
  local() { return { favs: store.get('favs', []), hist: store.get('hist', {}), prog: store.get('prog', {}), checkin: store.get('checkin', { days: [] }) }; },
  merge(r) {
    const l = this.local(), del = store.get('favdel', {});
    const fm = new Map(); [...(r.favs || []), ...l.favs].forEach(f => { const o = fm.get(f.slug); if (!o || (f.t || 0) > (o.t || 0)) fm.set(f.slug, f); });
    const favs = [...fm.values()].filter(f => !(del[f.slug] && del[f.slug] > (f.t || 0))).sort((a, b) => b.t - a.t);
    const hist = { ...(r.hist || {}) }; Object.values(l.hist).forEach(h => { if (!hist[h.slug] || h.t > hist[h.slug].t) hist[h.slug] = h; });
    const prog = { ...(r.prog || {}) }; Object.entries(l.prog).forEach(([k, v]) => { if (!prog[k] || v.pos > prog[k].pos) prog[k] = v; });
    const days = [...new Set([...(r.checkin?.days || []), ...(l.checkin.days || [])])].sort();
    store.set('favs', favs); store.set('hist', hist); store.set('prog', prog); store.set('checkin', { days });
  },
  async pull() {
    if (!auth.on) return;
    const r = await authApi('GET', '/user/data'); this.merge(r.data || {});
    await authApi('PUT', '/user/data', { data: this.local() }); store.set('favdel', {});
  },
  push(delay = 2500) {
    if (!auth.on) return;
    clearTimeout(this._t);
    this._t = setTimeout(async () => { try { await authApi('PUT', '/user/data', { data: this.local() }); } catch {} }, delay);
  },
  async start() {            // dipanggil saat app dibuka
    if (!auth.on) return;
    try { const m = await authApi('GET', '/auth/me'); auth.set(auth.token, m.user); await this.pull(); } catch {}
  }
};

/* ---- Helpers ---- */
function ago(iso) {
  if (!iso) return '';
  const t = new Date(iso).getTime(); if (isNaN(t)) return '';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'baru saja';
  if (s < 3600) return Math.floor(s / 60) + ' mnt lalu';
  if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
  if (s < 2592000) return Math.floor(s / 86400) + ' hari lalu';
  if (s < 31536000) return Math.floor(s / 2592000) + ' bln lalu';
  return Math.floor(s / 31536000) + ' thn lalu';
}
const fmtNum = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'jt' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'rb' : String(n || 0);
const fmtT = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Selamat Pagi' : h < 15 ? 'Selamat Siang' : h < 18 ? 'Selamat Sore' : 'Selamat Malam'; };
const isNew = iso => iso && Date.now() - new Date(iso).getTime() < 864e5;
const wib = iso => { try { return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).replace('.', ':'); } catch { return ''; } };
const DAYS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
const DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

let _tt;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('on'), 2200); }

/* ---- Icons ---- */
const P = {
  home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/><path d="M8 14h3M13 14h3M8 17h3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  lib: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 3v18M3 9h5M3 15h5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
  pause: '<path d="M7 4h4v16H7zM13 4h4v16h-4z" fill="currentColor" stroke="none"/>',
  prev: '<path d="M6 5v14M19 5l-10 7 10 7z"/>',
  next: '<path d="M18 5v14M5 5l10 7-10 7z"/>',
  rew: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="8.2" y="15.6" font-size="7.5" fill="currentColor" stroke="none" font-weight="700">10</text>',
  fwd: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="8.2" y="15.6" font-size="7.5" fill="currentColor" stroke="none" font-weight="700">10</text>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  fs: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  fsx: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  heart: '<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 5 5 10-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sort: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  q: '<circle cx="12" cy="12" r="9"/><path d="M9 9.5a3 3 0 1 1 4 2.8c-.7.3-1 .8-1 1.7M12 17.5h.01"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z"/>',
  speed: '<path d="M4 18a9 9 0 1 1 16 0"/><path d="m12 14 4-5"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  out: '<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M16 8l4 4-4 4M20 12H9"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
};
const ic = (n, extra = '') => `<svg viewBox="0 0 24 24" ${extra}>${P[n] || ''}</svg>`;

/* ---- Native (Capacitor) bridge ---- */
const native = {
  plug: n => (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins[n]) || null,
  async orient(mode) {
    try {
      const so = this.plug('ScreenOrientation');
      if (so) await so.lock({ orientation: mode });
      else if (screen.orientation?.lock) await screen.orientation.lock(mode);
    } catch {}
  },
  async bar(show) {
    try { const sb = this.plug('StatusBar'); if (sb) show ? await sb.show() : await sb.hide(); } catch {}
  },
  async initBar() {
    try { const sb = this.plug('StatusBar'); if (sb) { await sb.setStyle({ style: 'DARK' }); await sb.setBackgroundColor({ color: '#0e0e10' }); } } catch {}
  }
};

/* ---- Reusable renderers ---- */
const posterImg = (d, cls = '') => {
  const u = abs(d.poster || d.posterUrl);
  return u ? `<img ${cls ? `class="${cls}"` : ''} src="${esc(u)}" referrerpolicy="no-referrer" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph',textContent:'动'}))">`
    : `<div class="ph">动</div>`;
};
const sheet = (html, onMount) => {
  const r = $('#sheet-root');
  r.innerHTML = `<div class="scrim"></div><div class="sheet">${html}</div>`;
  const close = () => { r.innerHTML = ''; };
  $('.scrim', r).onclick = close;
  onMount && onMount(r, close);
  return close;
};
