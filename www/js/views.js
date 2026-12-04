/* DonghuaKu App - screens */
const V = {};
const skel = (n = 4) => `<div class="grid" style="padding-top:20px">${Array.from({ length: n }, () => '<div class="sk" style="aspect-ratio:2/3"></div>').join('')}</div>`;
const pcard = (d, o = {}) => {
  const ep = d.latestEp || d.epCount;
  const badge = o.badge ?? (isNew(d.lastUploadedAt) ? `<span class="badge new">Baru · Ep ${ep}</span>` : ep ? `<span class="badge">${o.epsLabel ? ep + ' Eps' : 'Ep ' + ep}</span>` : '');
  return `<a class="card" href="#/d/${esc(d.slug)}"><div class="poster">${posterImg(d)}<div class="shade"></div>${badge}</div><div class="t">${esc(d.title)}</div>${o.sub === false ? '' : `<div class="s">${esc(o.sub ?? (d.lastUploadedAt ? ago(d.lastUploadedAt) : (d.genres || []).slice(0, 2).join(' • ')))}</div>`}</a>`;
};
const avatarCh = () => esc((state.name || 'P')[0].toUpperCase());
const lcard = d => { const ep = d.latestEp || d.epCount; return `<a class="card lc" href="#/d/${esc(d.slug)}"><div class="poster">${posterImg(d)}<div class="shade"></div>${d.rating ? `<span class="rt">${ic('star')}${Number(d.rating).toFixed(2)}</span>` : ''}${isNew(d.lastUploadedAt) ? '<span class="su">Sudah Update!</span>' : ''}${ep ? `<span class="epb">Ep ${ep}</span>` : ''}</div><div class="s2">${d.lastUploadedAt ? ago(d.lastUploadedAt) : ''}</div><div class="t">${esc(d.title)}</div></a>`; };

/* ============ HOME ============ */
V.home = async root => {
  root.innerHTML = `<div class="top"><img class="logo-sm" src="img/logo.png" alt=""><div class="hello"><small>${greet()}</small><b>${esc(state.name)}</b></div><div class="sp"></div>
    <a class="iconbtn" href="#/riwayat">${ic('clock')}</a><a class="iconbtn" href="#/cari">${ic('search')}</a></div>${skel(2)}`;
  const h = await api('/home');
  const latest = h.latest || [];
  const hero = latest.slice(0, 5);
  const hist = Object.values(state.hist).sort((a, b) => b.t - a.t).slice(0, 8);
  root.innerHTML = `
  <div class="top"><img class="logo-sm" src="img/logo.png" alt=""><div class="hello"><small>${greet()}</small><b>${esc(state.name)}</b></div><div class="sp"></div>
    <a class="iconbtn" href="#/riwayat">${ic('clock')}</a><a class="iconbtn" href="#/cari">${ic('search')}</a></div>
  ${hero.length ? `<div class="hero" id="hero">${hero.map(d => `<div class="slide"><div class="in">
      ${(d.banner || d.poster) ? `<img class="bg" src="${esc(abs(d.banner || d.poster))}" alt="">` : ''}
      <div class="info"><h3>${esc(d.title)}</h3><div class="meta">${esc((d.genres || []).slice(0, 3).join(' • '))}${d.latestEp ? ' · Ep ' + d.latestEp : ''}</div>
      <a class="btn sm" href="#/w/${esc(d.slug)}/${d.latestEp || 1}">${ic('play')} Tonton</a>
      <a class="btn sm ghost" style="margin-left:8px" href="#/d/${esc(d.slug)}">Detail</a></div></div></div>`).join('')}</div>
    <div class="dots" id="dots">${hero.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
  ${hist.length ? `<div class="sec"><span class="dot"></span><h2>Lanjutkan Nonton</h2><a href="#/riwayat">Lihat History</a></div>
    <div class="hscroll">${hist.map(x => `<a class="cont" href="#/w/${esc(x.slug)}/${x.ep}"><div class="th">${posterImg(x)}<div class="pl">${ic('play')}</div><span class="tag">Ep ${x.ep}</span><span class="rem">${Math.max(1, Math.round((x.dur - x.pos) / 60))} mnt lagi</span></div>
      <div class="bar"><i style="width:${Math.min(100, x.pos / x.dur * 100)}%"></i></div><div class="b"><b>${esc(x.title)}</b><small>Episode ${x.ep}</small></div></a>`).join('')}</div>` : ''}
  <div class="sec"><span class="dot"></span><h2>Episode Terbaru</h2><a href="#/pustaka/update">Lihat Semua</a></div>
  <div class="grid lg">${latest.slice(0, 12).map(lcard).join('') || '<div class="mu pad">Belum ada episode.</div>'}</div>
  ${(h.popular || []).length ? `<div class="sec"><span class="dot"></span><h2>Populer Minggu Ini</h2></div>${h.popular.map((d, i) => `<a class="rank" href="#/d/${esc(d.slug)}"><span class="n">${i + 1}</span>${posterImg(d)}<div><b>${esc(d.title)}</b><small>${esc((d.genres || []).join(' • '))} · ${fmtNum(d.views)} views</small></div></a>`).join('')}` : ''}
  <a class="promo" href="#/jelajah">${ic('grid', 'style="width:34px;height:34px"')}<div><b>Bingung pilih?</b><small>${(h.genres || []).length} genre siap dijelajahi</small></div><span class="sp"></span><span class="btn light sm">Lihat genre</span></a>
  <div class="sec"><span class="dot"></span><h2>Genre</h2></div>
  <div class="chips" style="flex-wrap:wrap;padding-bottom:8px">${(h.genres || []).slice(0, 14).map(g => `<a class="chip" href="#/genre/${encodeURIComponent(g.name)}">${esc(g.name)} · ${g.count}</a>`).join('')}</div>`;
  const hs = $('#hero'); if (hs) hs.onscroll = () => { const i = Math.round(hs.scrollLeft / hs.clientWidth); $$('#dots i').forEach((e, n) => e.classList.toggle('on', n === i)); };
};

/* ============ LIST HELPERS ============ */
async function loadAll(extra = '') {
  const first = await api(`/donghua?limit=60${extra}`);
  let items = first.items;
  for (let p = 2; p <= (first.pages || 1) && p <= 10; p++) items = items.concat((await api(`/donghua?limit=60&page=${p}${extra}`)).items);
  return items;
}
const SORTS = { update: ['Update Terbaru', 'clock'], newest: ['Terbaru', 'plus'], oldest: ['Terlama', 'film'], az: ['Judul A-Z', 'sort'], za: ['Judul Z-A', 'sort'] };
const sortItems = (items, s) => {
  const a = [...items];
  if (s === 'update') a.sort((x, y) => (y.lastUploadedAt || '') < (x.lastUploadedAt || '') ? -1 : 1);
  else if (s === 'newest') a.sort((x, y) => (y.year || 0) - (x.year || 0));
  else if (s === 'oldest') a.sort((x, y) => (x.year || 9999) - (y.year || 9999));
  else if (s === 'az') a.sort((x, y) => x.title.localeCompare(y.title));
  else if (s === 'za') a.sort((x, y) => y.title.localeCompare(x.title));
  return a;
};

/* ============ PUSTAKA ============ */
V.pustaka = async (root, p) => {
  let sort = p[0] && SORTS[p[0]] ? p[0] : store.get('sort', 'update'), filt = 'all', q = '', showSearch = false;
  root.innerHTML = `<div class="top"><h1>Pustaka</h1></div>${skel(4)}`;
  const items = await loadAll();
  const draw = () => {
    let list = items;
    if (filt === 'fav') list = list.filter(d => state.isFav(d.slug));
    if (filt === 'Ongoing' || filt === 'Completed') list = list.filter(d => (d.status || '').toLowerCase() === filt.toLowerCase());
    if (q) list = list.filter(d => (d.title + ' ' + (d.altTitle || '')).toLowerCase().includes(q.toLowerCase()));
    list = sortItems(list, sort);
    root.innerHTML = `<div class="top"><h1>Pustaka</h1><div class="sp"></div>
      <button class="pillbtn" id="bs">${ic('search')} Cari</button><button class="pillbtn" id="bo">${ic('sort')} Urut</button></div>
      ${showSearch ? `<div class="search" style="margin-bottom:10px">${ic('search')}<input id="qi" placeholder="Cari series di pustaka" value="${esc(q)}"><button id="qx">${ic('x')}</button></div>` : ''}
      <div class="chips" style="margin:4px 0 14px"><span class="chip on">Urut: ${SORTS[sort][0]}</span>
        ${[['all', 'Semua'], ['fav', 'Favorit'], ['Ongoing', 'Ongoing'], ['Completed', 'Tamat']].map(([k, l]) => `<button class="chip gray ${filt === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
      ${list.length ? `<div class="grid big">${list.map(d => pcard(d, { badge: `<span class="badge">${d.epCount || 0} Eps</span>`, sub: false })).join('')}</div>`
        : `<div class="empty"><h3>${filt === 'fav' ? 'Belum ada favorit' : 'Tidak ada hasil'}</h3><p>${filt === 'fav' ? 'Buka sebuah series lalu tap "Simpan".' : 'Coba kata kunci atau filter lain.'}</p></div>`}`;
    $('#bs').onclick = () => { showSearch = !showSearch; if (!showSearch) q = ''; draw(); $('#qi')?.focus(); };
    $('#bo').onclick = () => sheet(`<h3>Urutkan</h3>${Object.entries(SORTS).map(([k, [l, i]]) => `<button class="opt ${k === sort ? 'on' : ''}" data-k="${k}">${ic(i)} ${l}${k === sort ? `<span class="ck">${ic('check')}</span>` : ''}</button>`).join('')}`, (r, close) =>
      $$('.opt', r).forEach(b => b.onclick = () => { sort = b.dataset.k; store.set('sort', sort); close(); draw(); }));
    $$('[data-f]', root).forEach(b => b.onclick = () => { filt = b.dataset.f; draw(); });
    const qi = $('#qi'); if (qi) { qi.oninput = e => { q = e.target.value; const pos = e.target.selectionStart; draw(); const n = $('#qi'); n.focus(); n.setSelectionRange(pos, pos); }; $('#qx').onclick = () => { q = ''; showSearch = false; draw(); }; }
  };
  draw();
};

/* ============ JELAJAH & GENRE ============ */
const GCOL = ['#ff4b1f', '#f5a524', '#7c5cff', '#16b5a0', '#e5457b', '#3b82f6', '#84cc16', '#ef6c00'];
V.jelajah = async root => {
  root.innerHTML = `<div class="top"><h1>Jelajah</h1></div>${skel(4)}`;
  const g = await api('/genres');
  root.innerHTML = `<div class="top"><h1>Jelajah</h1><div class="sp"></div><button class="pillbtn" id="rnd">${ic('compass')} Acak</button></div>
    <a class="search" href="#/cari" style="color:var(--mu)">${ic('search')} Cari judul donghua…</a>
    <div class="sec"><span class="dot"></span><h2>Genre</h2></div>
    <div class="grid">${g.map((x, i) => `<a href="#/genre/${encodeURIComponent(x.name)}" style="height:84px;border-radius:16px;padding:14px;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(135deg,${GCOL[i % 8]}dd,${GCOL[(i + 3) % 8]}55),#17171a"><b style="font-size:16px">${esc(x.name)}</b><small style="opacity:.85">${x.count} series</small></a>`).join('')}</div>`;
  $('#rnd').onclick = async () => { const all = await loadAll(); location.hash = '#/d/' + all[Math.floor(Math.random() * all.length)].slug; };
};
V.genre = async (root, p) => {
  const name = decodeURIComponent(p[0] || '');
  root.innerHTML = `<div class="subhead"><a class="iconbtn" href="javascript:history.back()">${ic('back')}</a><h1>${esc(name)}</h1></div>${skel(4)}`;
  const items = await loadAll('&genre=' + encodeURIComponent(name));
  root.innerHTML = `<div class="subhead"><a class="iconbtn" href="javascript:history.back()">${ic('back')}</a><h1>${esc(name)}</h1><span class="mu">${items.length} series</span></div>
    <div class="grid big">${items.map(d => pcard(d, { badge: `<span class="badge">${d.epCount || 0} Eps</span>`, sub: false })).join('')}</div>`;
};

/* ============ CARI ============ */
V.cari = async root => {
  root.innerHTML = `<div class="subhead"><a class="iconbtn" href="javascript:history.back()">${ic('back')}</a>
    <div class="search" style="flex:1;margin:0">${ic('search')}<input id="qi" placeholder="Cari donghua…" autofocus><button id="qx" class="hide">${ic('x')}</button></div></div>
    <div id="res"><div class="empty"><h3>Cari series</h3><p>Ketik judul atau judul alternatif.</p></div></div>`;
  const qi = $('#qi'); let t, seq = 0;
  qi.oninput = () => {
    $('#qx').classList.toggle('hide', !qi.value); clearTimeout(t);
    t = setTimeout(async () => {
      const q = qi.value.trim(), my = ++seq, res = $('#res');
      if (q.length < 2) { res.innerHTML = '<div class="empty"><h3>Cari series</h3><p>Ketik minimal 2 huruf.</p></div>'; return; }
      res.innerHTML = skel(2);
      try {
        const d = await api('/donghua?limit=60&q=' + encodeURIComponent(q), { ttl: 30000 });
        if (my !== seq) return;
        res.innerHTML = d.items.length ? `<div class="grid big">${d.items.map(x => pcard(x, { badge: `<span class="badge">${x.epCount || 0} Eps</span>`, sub: false })).join('')}</div>` : `<div class="empty"><h3>Tidak ketemu</h3><p>Tidak ada hasil untuk "${esc(q)}".</p></div>`;
      } catch { res.innerHTML = '<div class="err"><p>Gagal mencari. Periksa koneksi/server.</p></div>'; }
    }, 350);
  };
  $('#qx').onclick = () => { qi.value = ''; qi.oninput(); qi.focus(); };
  setTimeout(() => qi.focus(), 100);
};

/* ============ JADWAL ============ */
V.jadwal = async root => {
  root.innerHTML = `<div class="top"><h1>Jadwal Rilis</h1></div>${skel(2)}`;
  let items = await loadAll('&status=Ongoing');
  // fallback: server belum dipatch → ambil detail untuk tanggal rilis
  if (items.length && !items.some(d => d.lastReleaseDate || d.lastUploadedAt)) {
    const part = items.slice(0, 40);
    await Promise.all(part.map(async d => { try { const x = await api('/donghua/' + d.slug, { ttl: 600000 }); d.lastReleaseDate = x.lastReleaseDate; d.lastUploadedAt = x.lastUploadedAt; } catch {} }));
  }
  const dayOf = d => { const s = d.lastReleaseDate || d.lastUploadedAt; if (!s) return -1; const t = new Date(s.length === 10 ? s + 'T12:00:00' : s); return isNaN(t) ? -1 : t.getDay(); };
  const today = new Date(), todayStr = new Date(today.getTime() - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const week = Array.from({ length: 7 }, (_, i) => { const t = new Date(today); t.setDate(t.getDate() + i); return { dow: t.getDay(), date: t.getDate(), i }; });
  let sel = 0, filt = 'all';
  const draw = () => {
    let lastH = ''; const day = week[sel];
    const base = items.filter(d => dayOf(d) === day.dow);
    const list = base.filter(d => filt === 'all' || (filt === 'done' ? d.lastReleaseDate === todayStr || isNew(d.lastUploadedAt) : !(d.lastReleaseDate === todayStr || isNew(d.lastUploadedAt))))
      .sort((a, b) => (wib(a.lastUploadedAt) || '99').localeCompare(wib(b.lastUploadedAt) || '99'));
    root.innerHTML = `<div class="top"><h1>Jadwal Rilis</h1><div class="sp"></div><a class="pillbtn" href="#/cari">${ic('search')} Cari</a></div>
      <div class="days">${week.map(w => `<button class="day ${w.i === sel ? 'on' : ''}" data-i="${w.i}"><small>${DAYS[w.dow]}</small><b>${w.date}</b><span>${w.i === 0 ? 'HARI INI' : items.filter(d => dayOf(d) === w.dow).length + ' rilis'}</span></button>`).join('')}</div>
      <div class="chips" style="margin-bottom:14px">${[['all', `Semua (${base.length})`], ['done', 'Sudah Update'], ['wait', 'Menunggu']].map(([k, l]) => `<button class="chip ${filt === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
      ${list.length ? `<div class="tl">${list.map(d => { const done = d.lastReleaseDate === todayStr || isNew(d.lastUploadedAt); const hh = d.lastUploadedAt ? wib(d.lastUploadedAt).slice(0, 2) + ':00 WIB' : '', hl = hh && hh !== lastH ? (lastH = hh, `<div class="hr">${hh}</div>`) : ''; return `${hl}<a class="ev" href="#/d/${esc(d.slug)}"><div class="p">${posterImg(d)}<small>Ep ${d.latestEp || d.epCount || '?'}</small></div>
        <div style="min-width:0"><span class="pill ${done ? 'ok' : (sel === 0 ? 'wait' : 'gray')}">${done ? 'Sudah Update' : sel === 0 ? 'Menunggu' : 'Dijadwalkan'}</span>
        <h4>${esc(d.title)}</h4><div class="mb">${d.rating ? `<span class="bx star">${ic('star')}${Number(d.rating).toFixed(2)}</span>` : ''}<span class="bx tim">${ic('clock')} ${d.lastUploadedAt ? '± ' + wib(d.lastUploadedAt) + ' WIB' : DAYS_FULL[day.dow]}</span></div></div></a>`; }).join('')}</div>`
        : `<div class="empty"><h3>Tidak ada rilis</h3><p>Belum ada jadwal untuk hari ${DAYS_FULL[day.dow]}.</p></div>`}`;
    $$('.day', root).forEach(b => b.onclick = () => { sel = +b.dataset.i; draw(); });
    $$('[data-f]', root).forEach(b => b.onclick = () => { filt = b.dataset.f; draw(); });
  };
  draw();
};

/* ============ RIWAYAT ============ */
V.riwayat = async root => {
  const hist = Object.values(state.hist).sort((a, b) => b.t - a.t);
  root.innerHTML = `<div class="subhead"><a class="iconbtn" href="javascript:history.back()">${ic('back')}</a><h1>Riwayat Tontonan</h1>${hist.length ? `<span class="sp"></span><button class="pillbtn" id="clr">${ic('trash')} Hapus</button>` : ''}</div>
    ${hist.length ? `<div class="grid">${hist.map(x => `<a class="cont" style="width:auto" href="#/w/${esc(x.slug)}/${x.ep}"><div class="th">${posterImg(x)}<div class="pl">${ic('play')}</div><span class="tag">Ep ${x.ep}</span></div><div class="bar"><i style="width:${Math.min(100, x.pos / x.dur * 100)}%"></i></div><div class="b"><b>${esc(x.title)}</b><small>${ago(new Date(x.t).toISOString())}</small></div></a>`).join('')}</div>`
      : `<div class="empty"><h3>Belum ada riwayat</h3><p>Tontonanmu akan muncul di sini.</p></div>`}`;
  const c = $('#clr'); if (c) c.onclick = () => { store.del('hist'); store.del('prog'); sync.push(500); toast('Riwayat dihapus'); V.riwayat(root); };
};

/* ============ DETAIL ============ */
V.detail = async (root, p) => {
  const slug = decodeURIComponent(p[0]);
  root.innerHTML = `<div class="dhero"><div class="sk" style="height:100%"></div></div><a class="back" href="javascript:history.back()">${ic('back')}</a>`;
  const d = await api('/donghua/' + encodeURIComponent(slug));
  const eps = d.episodes || [];
  const h = state.hist[slug];
  const resume = h && eps.some(e => e.number === h.ep) ? h.ep : (eps[0]?.number);
  const img = abs(d.bannerUrl || d.posterUrl);
  let asc = store.get('epasc', false), fav = state.isFav(slug), eq = '';
  const first = (d.genres || [])[0];
  root.innerHTML = `<div class="dhero">${img ? `<img src="${esc(img)}" alt="">` : ''}</div><a class="back" href="javascript:history.back()">${ic('back')}</a>
  <div class="dbody"><h1>${esc(d.title)}</h1><div class="zh">${esc(d.altTitle || '')}</div>
    <div class="chips" style="padding:0 0 12px;flex-wrap:wrap">${[d.rating ? '★ ' + Number(d.rating).toFixed(1) : '', d.status, d.year, d.epCount ? d.epCount + ' Episode' : '', d.type].filter(Boolean).map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
    <div class="row" style="gap:10px">
      ${resume ? `<a class="btn ghost" style="flex:1" href="#/w/${esc(slug)}/${resume}">${ic('play')} ${h ? 'Lanjut Eps ' + resume : 'Mulai Eps ' + resume}</a>` : `<span class="btn ghost" style="flex:1">Belum ada episode</span>`}
      <button class="btn light" id="fav" style="flex:1">${ic('heart', fav ? 'style="fill:currentColor"' : '')} <span>${fav ? 'Tersimpan' : 'Simpan'}</span></button></div>
    <div class="stat">${d.views ? fmtNum(d.views) + ' views · ' : ''}${esc(d.status || '')}</div>
    <div class="chips" style="padding:0 0 4px">${(d.genres || []).map(g => `<a class="chip" href="#/genre/${encodeURIComponent(g)}">${esc(g)}</a>`).join('')}</div>
    <div class="h3">Sinopsis</div><p class="syn clamp" id="syn">${esc(d.synopsis || 'Belum ada sinopsis.')}</p>
    ${(d.synopsis || '').length > 220 ? `<button class="exp" id="exp">${ic('down')}</button>` : ''}
    <div id="rel"></div>
    <div class="eptools"><b>${eps.length} Episode</b><span class="sp"></span><button id="eq">${ic('search')}</button><button id="eo">${ic('sort')}</button></div>
    <div id="eqw"></div><div id="eps"></div></div>`;
  $('#fav').onclick = () => { fav = state.toggleFav(d); $('#fav').className = 'btn light'; $('#fav').innerHTML = `${ic('heart', fav ? 'style="fill:currentColor"' : '')} <span>${fav ? 'Tersimpan' : 'Simpan'}</span>`; toast(fav ? 'Ditambahkan ke Favorit' : 'Dihapus dari Favorit'); };
  const ex = $('#exp'); if (ex) ex.onclick = () => { const s = $('#syn'); const c = s.classList.toggle('clamp'); ex.style.transform = c ? '' : 'rotate(180deg)'; };
  const drawEps = () => {
    let l = eps.filter(e => !eq || ('episode ' + e.number + ' ' + (e.title || '')).toLowerCase().includes(eq.toLowerCase()));
    l = [...l].sort((a, b) => asc ? a.number - b.number : b.number - a.number);
    $('#eps').innerHTML = l.map(e => { const pr = state.epProg(slug, e.number), pc = pr ? Math.min(100, pr.pos / pr.dur * 100) : 0;
      return `<a class="epi ${h && h.ep === e.number ? 'cur' : ''} ${pc > 92 ? 'done' : ''}" href="#/w/${esc(slug)}/${e.number}"><div class="l"><b>Episode ${e.number}</b>${e.views ? `<span class="vw">${ic('eye')} ${fmtNum(e.views)}</span>` : ''}${e.title ? `<small class="mu">${esc(e.title)}</small>` : ''}<span class="d">${esc(e.releaseDate ? ago(e.releaseDate) : '')}</span></div>${pc ? `<div class="bar"><i style="width:${pc}%"></i></div>` : ''}</a>`; }).join('') || '<div class="empty">Tidak ada episode.</div>';
  };
  drawEps();
  $('#eo').onclick = () => { asc = !asc; store.set('epasc', asc); drawEps(); toast(asc ? 'Terlama dulu' : 'Terbaru dulu'); };
  $('#eq').onclick = () => { const w = $('#eqw'); if (w.innerHTML) { w.innerHTML = ''; eq = ''; drawEps(); return; } w.innerHTML = `<div class="search" style="margin:0 0 8px">${ic('search')}<input id="eqi" placeholder="Cari episode" inputmode="numeric"></div>`; $('#eqi').oninput = e => { eq = e.target.value; drawEps(); }; $('#eqi').focus(); };
  if (first) api(`/donghua?limit=12&genre=${encodeURIComponent(first)}`).then(r => {
    const rel = r.items.filter(x => x.slug !== slug).slice(0, 10); if (!rel.length || !$('#rel')) return;
    $('#rel').innerHTML = `<div class="h3">Series Terkait</div><div class="hscroll" style="margin:0 -16px">${rel.map(x => pcard(x, { sub: false })).join('')}</div>`;
  }).catch(() => {});
};


/* ============ MASUK / DAFTAR ============ */
function authScreen(root, mode) {
  const reg = mode === 'register';
  root.innerHTML = `<div class="subhead"><a class="iconbtn" href="javascript:history.back()">${ic('back')}</a></div>
  <div class="pad" style="text-align:center;margin:6px 0 22px"><img src="img/logo.png" width="68" height="68" style="margin:0 auto 14px;border-radius:18px" alt="">
    <h1 style="font-size:26px;font-weight:800">${reg ? 'Buat akun' : 'Selamat datang'}</h1>
    <p class="mu" style="margin-top:6px">${reg ? 'Favorit & riwayat tontonanmu tersinkron di web dan aplikasi.' : 'Masuk untuk sinkron favorit dan lanjut nonton di mana saja.'}</p></div>
  <form class="pad" id="af" novalidate>${store.get('next') ? `<div class="notice">${ic('lock')} Masuk atau daftar dulu untuk menonton video.</div>` : ''}
    ${reg ? `<label class="field"><span>Username</span><input name="username" autocomplete="username" autocapitalize="off" maxlength="20" placeholder="huruf kecil, angka, _ atau ."></label>
      <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" autocapitalize="off" placeholder="nama@email.com"></label>
      <label class="field"><span>Nama tampilan (opsional)</span><input name="name" maxlength="24"></label>`
    : `<label class="field"><span>Username atau email</span><input name="identifier" autocomplete="username" autocapitalize="off"></label>`}
    <label class="field"><span>Password</span><div style="position:relative"><input name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="${reg ? 'minimal 8 karakter' : ''}" style="padding-right:48px"><button type="button" id="eye" aria-label="Tampilkan password" style="position:absolute;right:6px;top:3px;width:40px;height:40px;display:grid;place-items:center;color:var(--mu)">${ic('lock')}</button></div></label>
    ${reg ? `<label class="field"><span>Ulangi password</span><input name="password2" type="password" autocomplete="new-password"></label>` : ''}
    <p id="aerr" role="alert" class="hide" style="color:#ff7b7b;margin:0 0 12px;font-size:13px"></p>
    <button class="btn block" id="asub" type="submit">${reg ? 'Daftar sekarang' : 'Masuk'}</button>
    <p class="mu" style="text-align:center;margin:18px 0 6px">${reg ? 'Sudah punya akun?' : 'Belum punya akun?'} <a href="#/${reg ? 'masuk' : 'daftar'}" style="color:var(--acc);font-weight:700">${reg ? 'Masuk' : 'Daftar'}</a></p>
    <p class="mu" style="text-align:center;font-size:11px">Terhubung ke ${esc(cfg.server.replace(/^https?:\/\//, ''))} · <a href="javascript:void 0" id="srv" style="text-decoration:underline">ubah server</a></p>
  </form>`;
  const f = $('#af'), err = $('#aerr'), setErr = m => { err.textContent = m || ''; err.classList.toggle('hide', !m); };
  $('#eye').onclick = () => { const i = f.password; i.type = i.type === 'password' ? 'text' : 'password'; };
  $('#srv').onclick = openSettings;
  f.onsubmit = async e => {
    e.preventDefault(); setErr('');
    const d = Object.fromEntries(new FormData(f)); ['username', 'email', 'name', 'identifier'].forEach(k => { if (d[k] != null) d[k] = d[k].trim(); });
    if (reg) {
      if (!/^[a-z0-9_.]{3,20}$/i.test(d.username || '')) return setErr('Username 3–20 karakter: huruf, angka, titik atau garis bawah.');
      if (!/^\S+@\S+\.\S{2,}$/.test(d.email || '')) return setErr('Format email tidak valid.');
      if ((d.password || '').length < 8) return setErr('Password minimal 8 karakter.');
      if (d.password !== d.password2) return setErr('Konfirmasi password tidak sama.');
      delete d.password2;
    } else if (!d.identifier || !d.password) return setErr('Isi username/email dan password.');
    const b = $('#asub'); b.disabled = true; b.textContent = 'Memproses…';
    try {
      const r = await authApi('POST', reg ? '/auth/register' : '/auth/login', d);
      auth.set(r.token, r.user);
      try { await sync.pull(); } catch {}
      toast(reg ? 'Akun berhasil dibuat 🎉' : 'Berhasil masuk');
      renderNav(); const nx = store.get('next'); store.del('next'); location.replace(nx || '#/home');
    } catch (x) { setErr(x.message); b.disabled = false; b.textContent = reg ? 'Daftar sekarang' : 'Masuk'; }
  };
}
V.masuk = async root => authScreen(root, 'login');
V.daftar = async root => authScreen(root, 'register');

/* ============ PROFIL ============ */
V.profil = async root => {
  const hist = Object.keys(state.hist).length, favs = state.favs.length, eps = Object.values(state.prog).filter(p => p.pos / p.dur > .9).length;
  const ci = store.get('checkin', { days: [] }), key = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const t = new Date(), mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const wk = Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return key(x); });
  const done = wk.filter(k => ci.days.includes(k)).length, did = ci.days.includes(key(t));
  root.innerHTML = `<div class="top"><h1>Profil Saya</h1></div>
  <div class="pro"><div class="avatar">${avatarCh()}</div><div style="min-width:0"><h2>${esc(state.name)}</h2><small>${auth.user ? '@' + esc(auth.user.username) : 'Tamu · belum masuk'}</small></div></div>
  <div class="row" style="gap:8px;padding:14px 16px 0">${auth.on ? `<a class="pillbtn" href="#/editprofil">Edit Profil</a><button class="pillbtn" id="sy">${ic('clock')} Sinkron</button>` : `<a class="pillbtn" href="#/masuk">Masuk</a><a class="pillbtn" href="#/daftar" style="background:var(--acc);border-color:var(--acc)">Daftar</a>`}<a class="pillbtn" href="#/riwayat">Riwayat</a></div>
  ${auth.on ? '' : `<div class="box"><b>Masuk untuk menonton</b><p class="mu" style="margin-top:4px">Kamu harus masuk atau daftar dulu sebelum bisa memutar video. Akun juga menyimpan favorit dan riwayat tontonanmu.</p></div>`}
  <div class="box"><div class="stats3"><div><b>${eps}</b><small>Eps selesai</small></div><div><b>${hist}</b><small>Series ditonton</small></div><div><b>${favs}</b><small>Favorit</small></div></div></div>
  <div class="box fire"><div class="row"><div><small class="mu">EVENT MINGGUAN</small><br><b style="font-size:17px">Cek-in Harian</b><br><small class="mu">${done}/7 hari minggu ini</small></div><span class="sp"></span><button class="btn sm" id="ci" ${did ? 'disabled style="opacity:.5"' : ''}>${did ? 'Sudah cek-in' : 'Cek-in'}</button></div>
    <div class="days7">${wk.map((k, i) => `<div><i class="${ci.days.includes(k) ? 'on' : ''}">${ci.days.includes(k) ? ic('check') : ''}</i>${'SSRKJSM'[i]}</div>`).join('')}</div></div>
  <div class="menu">
    <button id="mset">${ic('server')} Server & Pengaturan<span class="c">${ic('chev')}</span></button>
    <button onclick="location.hash='#/pustaka'">${ic('lib')} Pustaka Saya<span class="c">${ic('chev')}</span></button>
    <button onclick="location.hash='#/riwayat'">${ic('clock')} Riwayat Tontonan<span class="c">${ic('chev')}</span></button>
    ${auth.on ? `<button id="lo" style="color:#ff8a66">${ic('out')} Keluar</button>` : ''}
  </div>
  <p class="mu" style="text-align:center;margin:20px 0;font-size:11px">DonghuaKu · terhubung ke ${esc(cfg.server.replace(/^https?:\/\//, ''))}</p>`;
  const en = $('#en'); if (en) en.onclick = () => sheet(`<h3>Edit Profil</h3><label class="field"><span>Nama tampilan</span><input id="nm" maxlength="24" value="${esc(auth.user?.displayName || state.name)}"></label><button class="btn block" id="sv">Simpan</button>`, (r, close) => $('#sv', r).onclick = async () => {
    const v = $('#nm', r).value.trim() || 'Penonton';
    try { const x = await authApi('PATCH', '/auth/me', { displayName: v }); auth.set(x.token, x.user); } catch (e) { return toast(e.message); }
    close(); V.profil(root); renderNav(); });
  const sy = $('#sy'); if (sy) sy.onclick = async () => { sy.disabled = true; try { await sync.pull(); toast('Tersinkron dengan akun'); V.profil(root); } catch (e) { toast(e.message); sy.disabled = false; } };
  const lo = $('#lo'); if (lo) lo.onclick = () => sheet(`<h3>Keluar dari akun?</h3><p class="mu" style="margin-bottom:14px">Data di akun tetap aman di server. Data di perangkat ini dibersihkan.</p><button class="btn block" id="y">Keluar</button><button class="btn ghost block" id="n" style="margin-top:8px">Batal</button>`, (r, close) => {
    $('#n', r).onclick = close;
    $('#y', r).onclick = async () => { try { await sync.pull(); } catch {} authApi('POST', '/auth/logout').catch(() => {}); auth.clear(); ['favs', 'hist', 'prog', 'checkin'].forEach(store.del); close(); toast('Berhasil keluar'); V.profil(root); renderNav(); }; });
  $('#ci').onclick = () => { if (!did) { ci.days.push(key(t)); ci.days = ci.days.slice(-60); store.set('checkin', ci); sync.push(); toast('Cek-in berhasil!'); V.profil(root); } };
  $('#mset').onclick = openSettings;
};
V.editprofil = async root => {
  if (!auth.on) { location.replace('#/masuk'); return; }
  const u = auth.user || {}, name0 = u.displayName || state.name, mask = e => e ? String(e).replace(/^(.{2}).*(@.*)$/, '$1•••$2') : '-';
  root.innerHTML = `<div class="subhead"><a class="iconbtn" href="javascript:history.back()" style="background:none;border:0">${ic('back')}</a><h1>Edit Profil</h1></div>
  <div class="ep-av"><div class="avatar">${avatarCh()}</div><h2>${esc(name0)}</h2></div>
  <div class="grp">Identitas</div>
  <div class="menu flat"><label class="rw"><span>Nama Akun</span><input id="nm" maxlength="24" value="${esc(name0)}"></label>
    <div class="rw"><span>Username</span><em>${u.username ? '@' + esc(u.username) : '-'}</em></div>
    <div class="rw"><span>Email Akun</span><em>${esc(mask(u.email))}</em></div></div>
  <div class="pad" style="margin-top:22px"><button class="btn block" id="sv" disabled>Simpan perubahan</button></div>`;
  const nm = $('#nm'), sv = $('#sv');
  nm.oninput = () => { sv.disabled = !nm.value.trim() || nm.value.trim() === name0; };
  sv.onclick = async () => { sv.disabled = true; try { const x = await authApi('PATCH', '/auth/me', { displayName: nm.value.trim() }); auth.set(x.token || auth.token, x.user); toast('Profil disimpan'); history.back(); } catch (e) { toast(e.message); sv.disabled = false; } };
};
function openSettings() {
  const an = state.s('autonext', true);
  sheet(`<h3>Server & Pengaturan</h3>
    <label class="field"><span>Alamat server web DonghuaKu</span><input id="sv" value="${esc(cfg.server)}" inputmode="url" autocapitalize="off" autocomplete="off"></label>
    <button class="opt" id="an">${ic('next')} Putar episode berikutnya otomatis<span class="switch ${an ? 'on' : ''}"></span></button>
    <button class="opt" id="cc">${ic('trash')} Hapus cache &amp; riwayat</button>
    <button class="btn block" id="ok" style="margin-top:8px">Simpan &amp; muat ulang</button>`, (r, close) => {
    $('#an', r).onclick = e => { const s = $('.switch', r); s.classList.toggle('on'); state.set('autonext', s.classList.contains('on')); };
    $('#cc', r).onclick = () => { ['hist', 'prog'].forEach(store.del); cache.clear(); toast('Cache & riwayat dihapus'); };
    $('#ok', r).onclick = () => { const v = $('#sv', r).value.trim(); if (!/^https?:\/\//i.test(v)) return toast('Alamat harus diawali http:// atau https://'); if (v.replace(/\/+$/, '') !== cfg.server && auth.on) { auth.clear(); } cfg.server = v; close(); location.reload(); };
  });
}
