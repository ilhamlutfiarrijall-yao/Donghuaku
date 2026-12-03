/* DonghuaKu App - halaman nonton + pemutar kustom */
let _sleep = null;
V.watch = async (root, p) => {
  const slug = decodeURIComponent(p[0]), ep = parseInt(p[1], 10) || 1;
  root.innerHTML = `<div class="watch-top"><div class="player loading"><div class="pload"><div class="spin"></div>Memuat video...</div></div></div>${skel(2)}`;
  const [info, det] = await Promise.all([api(`/episode/${encodeURIComponent(slug)}/${ep}`), api('/donghua/' + encodeURIComponent(slug), { ttl: 300000 })]);
  const d = det, e = info.episode, eps = d.episodes || [];
  const quals = e.qualities || [];
  let qi = store.get('q:' + slug, -1);                    // -1 = otomatis (default server)
  if (qi >= quals.length) qi = -1;
  const srcOf = () => abs(qi >= 0 && quals[qi] ? quals[qi].stream : e.stream);
  const qLabel = () => qi >= 0 && quals[qi] ? quals[qi].quality : (quals[quals.length - 1]?.quality || 'Auto');
  let fav = state.isFav(slug), speed = state.s('speed', 1);
  const prog = state.epProg(slug, ep);

  root.innerHTML = `<div class="watch-top"><div class="player loading ui" id="pl">
      <video id="v" playsinline webkit-playsinline preload="auto" poster="${esc(abs(d.bannerUrl || d.posterUrl))}"></video>
      <div class="pload"><div class="spin"></div>Memuat video...</div>
      <div class="pmsg"><b>Video gagal dimuat</b><small class="mu">Periksa koneksi atau coba kualitas lain.</small><button class="btn sm" id="retry">Coba lagi</button></div>
      <div class="skipfx" id="fxl" style="left:12%">« 10s</div><div class="skipfx" id="fxr" style="right:12%">10s »</div>
      <div class="pui" id="pui">
        <div class="tp"><button id="pb" class="iconbtn" style="background:none;border:0">${ic('back')}</button><b>${esc(d.title)} · Eps ${ep}</b><button id="pq" style="padding:6px">${ic('gear')}</button></div>
        <div class="ctr"><button id="pp" class="${info.prev ? '' : 'dis'}">${ic('prev')}</button><button id="pr">${ic('rew')}</button><button id="pt" class="main">${ic('play')}</button><button id="pf">${ic('fwd')}</button><button id="pn" class="${info.next ? '' : 'dis'}">${ic('next')}</button></div>
        <div class="bt"><span class="tm2" id="tc">0:00</span><div class="seek" id="sk"><div class="tr"></div><div class="bf" id="bf"></div><div class="pg" id="pg"></div><div class="kn" id="kn"></div></div><span class="tm2" id="td">0:00</span><button id="pfs">${ic('fs')}</button></div>
      </div></div></div>
    <div class="winfo">${posterImg(d)}<div style="min-width:0"><b>${esc(d.title)}</b><small>Episode ${ep}${e.title ? ' · ' + esc(e.title) : ''}${d.views ? ' · ' + fmtNum(d.views) + ' ditonton' : ''}${e.releaseDate ? ' · ' + ago(e.releaseDate) : ''}</small></div></div>
    <div class="acts"><button id="aq">${ic('film')} <span id="aql">${esc(qLabel())}</span></button><button id="afav" class="${fav ? 'on' : ''}">${ic('heart', fav ? 'style="fill:currentColor"' : '')} ${fav ? 'Tersimpan' : 'Simpan'}</button><button id="asp">${ic('speed')} <span id="aspl">${speed}x</span></button><button id="asl">${ic('moon')} Sleep Timer</button><button id="ash">${ic('share')} Bagikan</button></div>
    <div class="sec"><h2>Daftar Episode</h2><a href="#/d/${esc(slug)}">Lihat Semua</a></div>
    <div class="epchips" id="ec">${[...eps].sort((a, b) => a.number - b.number).map(x => { const pr = state.epProg(slug, x.number); return `<a class="${x.number === ep ? 'on' : ''}" href="#/w/${esc(slug)}/${x.number}" ${x.number === ep ? 'id="cur"' : ''}>${x.number}${pr ? `<i style="width:${Math.min(100, pr.pos / pr.dur * 100)}%"></i>` : ''}</a>`; }).join('')}</div>
    <div id="rel"></div>`;

  const pl = $('#pl'), v = $('#v'), wt = $('.watch-top', root);
  let hideT, seeking = false, fsOn = false, ended = false;
  const showUI = () => { pl.classList.add('ui'); clearTimeout(hideT); if (!v.paused && !seeking) hideT = setTimeout(() => pl.classList.remove('ui'), 3200); };
  const setPlayIcon = () => { $('#pt').innerHTML = ic(v.paused ? 'play' : 'pause'); };
  const load = (resumeAt = 0) => {
    pl.classList.remove('error'); pl.classList.add('loading');
    v.setAttribute('referrerpolicy','no-referrer'); v.src = srcOf(); v.playbackRate = speed;
    const go = () => { if (resumeAt > 3) v.currentTime = resumeAt; v.play().catch(() => {}); };
    v.addEventListener('loadedmetadata', go, { once: true });
  };
  load(prog && prog.pos / prog.dur < .95 ? prog.pos : 0);

  v.onwaiting = () => pl.classList.add('loading');
  v.oncanplay = v.onplaying = () => pl.classList.remove('loading');
  v.onerror = () => { pl.classList.remove('loading'); pl.classList.add('error'); };
  v.onplay = v.onpause = () => { setPlayIcon(); showUI(); };
  $('#retry').onclick = () => load(v.currentTime);
  let lastSave = 0;
  const upd = () => {
    if (!$('#pg')) return;
    const dur = v.duration || 0, cur = v.currentTime || 0, pc = dur ? cur / dur * 100 : 0;
    if (!seeking) { $('#pg').style.width = pc + '%'; $('#kn').style.left = pc + '%'; $('#tc').textContent = fmtT(cur); }
    $('#td').textContent = fmtT(dur);
    if (v.buffered.length && dur) $('#bf').style.width = v.buffered.end(v.buffered.length - 1) / dur * 100 + '%';
    if (Date.now() - lastSave > 3000 && dur && cur > 2) { lastSave = Date.now(); state.saveProg(d, ep, cur, dur); }
  };
  v.ontimeupdate = v.onprogress = v.onloadedmetadata = upd;
  v.onended = () => {
    ended = true; state.saveProg(d, ep, v.duration, v.duration);
    if (_sleep === 'end') { _sleep = null; toast('Sleep timer: selesai'); return; }
    if (info.next && state.s('autonext', true)) { toast('Memutar Episode ' + info.next.number); location.hash = `#/w/${slug}/${info.next.number}`; }
    else showUI();
  };

  /* kontrol */
  const skip = s => { v.currentTime = Math.max(0, Math.min(v.duration || 1e9, v.currentTime + s)); showUI(); };
  const fx = (id) => { const el = $(id); el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 450); };
  $('#pt').onclick = e => { e.stopPropagation(); v.paused ? v.play() : v.pause(); };
  $('#pr').onclick = e => { e.stopPropagation(); skip(-10); };
  $('#pf').onclick = e => { e.stopPropagation(); skip(10); };
  $('#pp').onclick = e => { e.stopPropagation(); info.prev ? location.hash = `#/w/${slug}/${info.prev.number}` : toast('Ini episode pertama'); };
  $('#pn').onclick = e => { e.stopPropagation(); info.next ? location.hash = `#/w/${slug}/${info.next.number}` : toast('Ini episode terbaru'); };
  $('#pb').onclick = e => { e.stopPropagation(); fsOn ? setFs(false) : history.back(); };
  $('#pq').onclick = e => { e.stopPropagation(); openPlayerSettings(); };
  // tap = tampil/sembunyi UI; dobel tap kiri/kanan = ±10 dtk
  let lastTap = 0;
  pl.addEventListener('click', ev => {
    if (ev.target.closest('button,.seek')) return;
    const now = Date.now(), x = ev.clientX - pl.getBoundingClientRect().left, w = pl.clientWidth;
    if (now - lastTap < 300 && (x < w * .35 || x > w * .65)) { x < w * .35 ? (skip(-10), fx('#fxl')) : (skip(10), fx('#fxr')); lastTap = 0; return; }
    lastTap = now;
    pl.classList.contains('ui') && !v.paused ? pl.classList.remove('ui') : showUI();
  });
  // seekbar
  const sk = $('#sk'), seekTo = ev => { const r = sk.getBoundingClientRect(), f = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)); $('#pg').style.width = f * 100 + '%'; $('#kn').style.left = f * 100 + '%'; $('#tc').textContent = fmtT(f * (v.duration || 0)); return f; };
  sk.onpointerdown = ev => { seeking = true; sk.setPointerCapture(ev.pointerId); seekTo(ev); clearTimeout(hideT); };
  sk.onpointermove = ev => { if (seeking) seekTo(ev); };
  sk.onpointerup = ev => { if (!seeking) return; const f = seekTo(ev); seeking = false; if (v.duration) v.currentTime = f * v.duration; showUI(); };
  // fullscreen
  async function setFs(on) {
    fsOn = on; pl.classList.toggle('fs', on); $('#pfs').innerHTML = ic(on ? 'fsx' : 'fs');
    document.getElementById('nav').classList.add('off'); window.__fs = on;
    await native.orient(on ? 'landscape' : 'portrait'); await native.bar(!on);
    wt.style.position = on ? 'static' : '';
  }
  $('#pfs').onclick = e => { e.stopPropagation(); setFs(!fsOn); };
  window.__exitFs = () => { if (fsOn) { setFs(false); return true; } return false; };
  root._cleanup = () => { try { v.pause(); v.removeAttribute('src'); v.load(); } catch {} clearTimeout(hideT); if (fsOn) { native.orient('portrait'); native.bar(true); } window.__fs = false; window.__exitFs = null; };
  showUI();

  /* aksi bawah */
  const openPlayerSettings = () => sheet(`<h3>Pengaturan Pemutar</h3>
    <button class="opt" data-a="q">${ic('film')} Kualitas<span class="mu" style="margin-left:auto">${esc(qLabel())}</span></button>
    <button class="opt" data-a="s">${ic('speed')} Kecepatan<span class="mu" style="margin-left:auto">${speed}x</span></button>
    <button class="opt" data-a="t">${ic('moon')} Sleep Timer<span class="mu" style="margin-left:auto">${_sleep ? 'Aktif' : 'Mati'}</span></button>
    <button class="opt" data-a="n">${ic('next')} Putar otomatis berikutnya<span class="switch ${state.s('autonext', true) ? 'on' : ''}"></span></button>`, (r, close) =>
    $$('.opt', r).forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === 'n') { const s = $('.switch', b); s.classList.toggle('on'); state.set('autonext', s.classList.contains('on')); return; } close(); ({ q: qualSheet, s: speedSheet, t: sleepSheet })[a](); }));
  const qualSheet = () => sheet(`<h3>Kualitas</h3>${[{ quality: 'Otomatis' }, ...quals].map((q, i) => `<button class="opt ${i - 1 === qi ? 'on' : ''}" data-i="${i - 1}">${ic('film')} ${esc(q.quality)}${i - 1 === qi ? `<span class="ck">${ic('check')}</span>` : ''}</button>`).join('')}`, (r, close) =>
    $$('.opt', r).forEach(b => b.onclick = () => { const t = v.currentTime; qi = +b.dataset.i; store.set('q:' + slug, qi); $('#aql').textContent = qLabel(); close(); load(t); }));
  const speedSheet = () => sheet(`<h3>Kecepatan</h3>${[.5, .75, 1, 1.25, 1.5, 2].map(s => `<button class="opt ${s === speed ? 'on' : ''}" data-s="${s}">${ic('speed')} ${s === 1 ? 'Normal' : s + 'x'}${s === speed ? `<span class="ck">${ic('check')}</span>` : ''}</button>`).join('')}`, (r, close) =>
    $$('.opt', r).forEach(b => b.onclick = () => { speed = +b.dataset.s; state.set('speed', speed); v.playbackRate = speed; $('#aspl').textContent = speed + 'x'; close(); }));
  const sleepSheet = () => sheet(`<h3>Sleep Timer</h3><p class="mu" style="margin:-6px 0 12px">Jeda pemutaran otomatis setelah durasi yang dipilih.</p>${[['off', 'Mati'], [15, '15 menit'], [30, '30 menit'], [45, '45 menit'], [60, '60 menit'], ['end', 'Setelah episode ini']].map(([k, l]) => `<button class="opt" data-k="${k}">${ic('moon')} ${l}</button>`).join('')}`, (r, close) =>
    $$('.opt', r).forEach(b => b.onclick = () => { const k = b.dataset.k; clearTimeout(window.__sl); _sleep = null; if (k === 'end') { _sleep = 'end'; toast('Berhenti setelah episode ini'); } else if (k !== 'off') { _sleep = 'time'; window.__sl = setTimeout(() => { v.pause(); _sleep = null; toast('Sleep timer: dijeda'); }, +k * 60000); toast(`Dijeda dalam ${k} menit`); } else toast('Sleep timer dimatikan'); close(); }));
  $('#aq').onclick = qualSheet; $('#asp').onclick = speedSheet; $('#asl').onclick = sleepSheet;
  $('#afav').onclick = () => { fav = state.toggleFav(d); const b = $('#afav'); b.className = fav ? 'on' : ''; b.innerHTML = `${ic('heart', fav ? 'style="fill:currentColor"' : '')} ${fav ? 'Tersimpan' : 'Simpan'}`; toast(fav ? 'Ditambahkan ke Favorit' : 'Dihapus dari Favorit'); };
  $('#ash').onclick = async () => { const url = `${cfg.server}/watch/${slug}/${ep}`; try { if (navigator.share) await navigator.share({ title: d.title, url }); else { await navigator.clipboard.writeText(url); toast('Tautan disalin'); } } catch {} };
  const cur = $('#cur'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
  const g = (d.genres || [])[0];
  if (g) api(`/donghua?limit=12&genre=${encodeURIComponent(g)}`).then(r => { const rel = r.items.filter(x => x.slug !== slug).slice(0, 10); if (rel.length && $('#rel')) $('#rel').innerHTML = `<div class="sec"><span class="dot"></span><h2>Series Terkait</h2></div><div class="hscroll">${rel.map(x => pcard(x, { sub: false })).join('')}</div>`; }).catch(() => {});
};
