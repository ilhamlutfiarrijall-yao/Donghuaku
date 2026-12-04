/* DonghuaKu App - router, navigasi bawah, boot */
const TABS = [['home', 'home', '#/home'], ['jadwal', 'cal', '#/jadwal'], ['jelajah', 'compass', '#/jelajah'], ['pustaka', 'lib', '#/pustaka'], ['profil', 'me', '#/profil']];
const MAIN = new Set(['home', 'jadwal', 'jelajah', 'pustaka', 'profil']);
const ROUTES = { home: V.home, jadwal: V.jadwal, jelajah: V.jelajah, pustaka: V.pustaka, profil: V.profil, genre: V.genre, masuk: V.masuk, daftar: V.daftar, editprofil: V.editprofil, cari: V.cari, riwayat: V.riwayat, d: V.detail, w: V.watch };
const scrollPos = {}; let curKey = '', navToken = 0;

function renderNav() {
  const r = (location.hash.slice(2) || 'home').split('/')[0];
  $('#nav').innerHTML = TABS.map(([k, i, h]) => `<button data-h="${h}" class="${k === r ? 'on' : ''} ${i === 'me' ? 'me' : ''}" aria-label="${k}">${i === 'me' ? avatarCh() : ic(i)}</button>`).join('');
  $$('#nav button').forEach(b => b.onclick = () => { location.hash = b.dataset.h; });
}

async function route() {
  const view = $('#view'), token = ++navToken;
  if (view._cleanup) { view._cleanup(); view._cleanup = null; }
  scrollPos[curKey] = view.scrollTop;
  const parts = (location.hash.slice(2) || 'home').split('/'), name = parts[0], params = parts.slice(1);
  if (name === 'w' && !auth.on) { store.set('next', location.hash); toast('Masuk dulu untuk menonton'); location.replace('#/masuk'); return; }
  if (!['masuk', 'daftar', 'w'].includes(name)) store.del('next');
  const fn = ROUTES[name] || V.home;
  curKey = location.hash || '#/home';
  $('#nav').classList.toggle('off', !MAIN.has(name));
  renderNav();
  view.scrollTop = 0;
  try { await fn(view, params); }
  catch (e) {
    if (token !== navToken) return;
    view.innerHTML = `<div class="err"><img src="img/logo.png" width="64" style="margin:0 auto 14px;border-radius:16px" alt=""><h3>Tidak bisa terhubung</h3><p>${esc(e.message || 'Gagal memuat data')}<br>Server: ${esc(cfg.server)}</p><button class="btn" id="rt">Coba lagi</button> <button class="btn ghost" id="ss">Atur server</button></div>`;
    $('#rt').onclick = () => { cache.clear(); route(); }; $('#ss').onclick = openSettings;
    return;
  }
  if (token === navToken && scrollPos[curKey] && history.state?.back) view.scrollTop = scrollPos[curKey];
}
window.addEventListener('hashchange', route);

/* tombol back Android */
(function () {
  const App = native.plug('App');
  if (App) App.addListener('backButton', () => {
    if ($('#sheet-root').innerHTML) { $('#sheet-root').innerHTML = ''; return; }
    if (window.__exitFs && window.__exitFs()) return;
    const h = location.hash.slice(2) || 'home';
    if (MAIN.has(h.split('/')[0]) && h !== 'home') location.hash = '#/home';
    else if (h === 'home' || h === '') App.exitApp();
    else history.back();
  });
})();

native.initBar();
sync.start();
if (!location.hash) location.hash = '#/home';
route().finally(() => setTimeout(() => $('#splash')?.classList.add('gone'), 700));
