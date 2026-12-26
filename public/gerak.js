/* Animasi undangan: kelopak beterbangan, bunga merangkai diri, dan efek tiap bagian saat digulir.
   Terpisah dari undangan.js: kalau berkas ini gagal dimuat, semua isi tetap tampil. */
const $ = i => document.getElementById(i), akar = document.documentElement;
const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
const acak = (a, b) => a + Math.random() * (b - a);

/* ---------- rangkaian bunga di sudut bagian ---------- */
/* [bunga, x, y, skala, putar] pada bidang 200x200, sudut kiri atas sebagai pangkal */
const SUDUT = [
  ['daun', 40, 40, .95, 100], ['daun', 36, 44, .95, 168], ['daun', 44, 40, .9, 134], ['daun', 86, 22, .6, 78], ['daun', 20, 88, .6, 196],
  ['kantil', 108, 26, .42, 75], ['kantil', 26, 112, .42, 10], ['kuncup', 128, 14, .36, 80], ['kuncup', 12, 134, .36, 190],
  ['melati', 84, 38, .52, 10], ['melati', 36, 86, .56, 30], ['melati', 72, 74, .42, 50], ['mawar', 34, 34, .86, 0]];
const rangkai = (kelas, isi = SUDUT) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 200 200'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', `rangkai ${kelas}`);
  s.innerHTML = isi.map(([k, x, y, z, a], i) => {
    const d = acak(0, 6.28), j = acak(220, 420);
    return `<g class="b" style="--x:${(Math.cos(d) * j).toFixed(0)}px;--y:${(Math.sin(d) * j).toFixed(0)}px;--a:${acak(-300, 300).toFixed(0)}deg;--i:${i}"><use href="#${k}" transform="translate(${x} ${y}) rotate(${a}) scale(${z})"/></g>`;
  }).join('');
  return s;
};
const hias = (id, ...kelas) => { const e = $(id); if (e) { e.classList.add('berhias'); e.prepend(...kelas.map(k => rangkai(k))); } };
hias('ayat', 'ki at', 'ka at'); hias('acara', 'ki at', 'ka ba'); hias('kado', 'ka at', 'ki ba');
document.querySelectorAll('#mempelai .foto').forEach((f, i) => {
  const b = document.createElement('div'); b.className = 'bingkai'; f.replaceWith(b); b.append(f, rangkai(i ? 'ka ba' : 'ki ba'));
});

if (!tenang) {
  akar.classList.add('gerak');

  /* ---------- efek saat digulir ---------- */
  const EFEK = [
    ['.band h2:not(#mempelai h2), #ucap h3, #turut h3', 'judul'], ['#ayat .ar', 'kanan'], ['#ayat p:not(.ar), #lokasi address, #lokasi li, #lokasi .btn, #hadir h2+p, #rsvp, #kado h2+p, #kado .rek>div, #kado .alamat, #turut ul, #acara .j>div, footer p:not(.n)', 'kabut'],
    ['#mempelai article', 'lengkung'], ['#hitung', 'angka'], ['#peta, #lokasi iframe', 'peta'], ['#cerita li', 'simpul'], ['#rel', 'kipas'], ['footer .n', 'tulis'], ['.rangkai', 'terbang']];
  /* Posisi dihitung langsung, bukan dengan IntersectionObserver: elemen yang masih terpotong clip-path dianggap
     tidak terlihat olehnya. Semua yang sudah terlewati ikut ditampilkan, jadi tidak ada isi yang tertinggal. */
  let sisa = [], amatan = false;
  const periksa = () => {
    if (!amatan || !sisa.length) return;
    const batas = innerHeight * .9, ujung = innerHeight + scrollY >= akar.scrollHeight - 4;
    const kena = sisa.map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => ujung || r.top < batas);
    if (!kena.length) return;
    sisa = sisa.filter(e => !kena.some(k => k[0] === e));
    for (const [e, r] of kena) { e.classList.add('tampil'); if (r.bottom > 0 && e.matches('#hitung, #kado .rek>div:first-child, footer .n')) hembus(14); }
  };
  for (const [s, k] of EFEK) document.querySelectorAll(s).forEach(e => { e.classList.add('r', `r-${k}`); });
  document.querySelectorAll('#hitung>div, #rel figure').forEach(e => e.style.setProperty('--i', [...e.parentElement.children].indexOf(e)));
  [...document.querySelectorAll('#peta > path')].slice(0, 2).forEach(e => e.classList.add('pin'));
  const amati = () => { sisa = [...document.querySelectorAll('.r')]; amatan = true; periksa(); new ResizeObserver(periksa).observe(document.body); addEventListener('resize', periksa); };

  /* roncean cerita memanjang mengikuti guliran */
  const tali = document.querySelector('#cerita ol'); let antre = 0, yLama = scrollY, angin = 0;
  const gulir = () => {
    antre = 0; periksa(); angin = Math.max(-9, Math.min(9, angin + (scrollY - yLama) * .05)); yLama = scrollY;
    if (tali) { const r = tali.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > -200) tali.style.setProperty('--sisa', `${(100 - Math.max(0, Math.min(1, (innerHeight * .72 - r.top) / r.height)) * 100).toFixed(1)}%`); }
  };
  addEventListener('scroll', () => { antre ||= requestAnimationFrame(gulir); }, { passive: true });

  /* ---------- karangan bunga merangkai diri ---------- */
  const krans = document.querySelector('#krans svg'), semua = [...krans.children], besar = semua.slice(-18), dasar = semua.slice(0, -18);
  const g = document.createElementNS(krans.namespaceURI, 'g'); g.setAttribute('class', 'dasar'); g.append(...dasar); krans.prepend(g);
  besar.forEach((b, i) => { const d = acak(0, 6.28); b.classList.add('datang'); b.style.setProperty('--t', `${(Math.cos(d) * 420).toFixed(0)}px ${(Math.sin(d) * 420).toFixed(0)}px`); b.style.setProperty('--i', i); });

  /* ---------- kelopak beterbangan ---------- */
  const cv = document.createElement('canvas'); cv.id = 'kelopak'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const c = cv.getContext('2d'); let W, H, P = [], raf = 0, lalu = 0, jeda = 0, buka = false, rata = 16, bingkaiKe = 0, hemat = false;
  const ukur = () => { const d = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.3 : 1.6); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
  ukur(); addEventListener('resize', ukur);
  const isi = k => $(k).innerHTML, warna = JSON.parse($('data').textContent).warna, KELOPAK = (a, b) => `<path fill="${warna[a] || a}" d="M0 52C-44 30-48-22-20-50-10-58-4-48 0-42 4-48 10-58 20-50 48-22 44 30 0 52Z"/><path fill="${warna[b] || b}" d="M0 52C44 30 48-22 20-50 28-14 22 24 0 52Z"/>`;
  const gambar = s => new Promise(ok => { const m = new Image(); m.onload = () => { const k = document.createElement('canvas'); k.width = k.height = 96; k.getContext('2d').drawImage(m, 0, 0, 96, 96); ok(k); }; m.onerror = () => ok(null); m.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-66 -66 132 132">${s}</svg>`); });
  let RUPA = [];
  /* kelopak mawar paling sering, bunga utuh sesekali */
  const siap = Promise.all([KELOPAK('#f3cbc4', '#e3a5a1'), KELOPAK('#eebfbd', '#f3cbc4'), KELOPAK('#d98c8d', '#dd9896'), KELOPAK('#f6d8d2', '#ecbcb8'), isi('melati'), isi('mawar'), `<g transform="translate(0 50)">${isi('daun')}</g>`].map(gambar)).then(r => { RUPA = r.filter(Boolean); });
  const DERET = [0, 1, 2, 3, 0, 1, 3, 4, 4, 5, 6], kecil = () => W < 700;
  const tambah = o => { if (P.length > (kecil() ? 70 : 120) || !RUPA.length) return; const k = DERET[acak(0, DERET.length) | 0]; P.push({ m: RUPA[k % RUPA.length], z: k > 3 ? acak(24, 36) : acak(13, 24), a: acak(0, 6.28), va: acak(-.03, .03), f: acak(0, 6.28), vf: acak(.02, .06), jatuh: acak(.9, 2.6), u: 1, ...o }); };
  const jalan = () => { if (!raf && !document.hidden) { lalu = performance.now(); raf = requestAnimationFrame(bingkai); } };
  const bingkai = t => {
    // HP yang tidak kuat (di bawah kira-kira 30 bingkai per detik) otomatis tanpa kelopak santai.
    rata += (Math.min(120, t - lalu) - rata) * .03; if (!hemat && ++bingkaiKe > 120 && rata > 32) hemat = true;
    const d = Math.min(3, (t - lalu) / 16.7); lalu = t; jeda -= d; angin *= .94 ** d;
    c.clearRect(0, 0, W, H);
    const sibuk = document.body.classList.contains('mengisi');
    // Kelopak santai turun hanya di tepi supaya tulisan tetap terbaca.
    if (buka && !hemat && !sibuk && jeda <= 0 && P.length < (kecil() ? 9 : 18)) { jeda = acak(18, 50); const tepi = Math.random() < .5 ? acak(-.03, .09) : acak(.91, 1.03); tambah({ x: tepi * W, y: -30, vx: acak(-.25, .25), vy: acak(.7, 1.5) }); }
    P = P.filter(p => {
      const gesek = .985 ** d; if (p.ledak) { p.vx *= gesek; p.vy = p.vy * gesek + .045 * d; if (p.vy > p.jatuh) p.vy = p.jatuh; }
      p.f += p.vf * d; p.a += p.va * d; p.x += (p.vx + Math.sin(p.f) * .7) * d; p.y += (p.vy - angin * .6) * d;
      if (sibuk || p.ledak) p.u -= (sibuk ? .03 : .0085) * d;
      if (p.u <= 0 || p.y > H + 40 || p.y < -H * .5 || p.x < -90 || p.x > W + 90) return false;
      c.save(); c.globalAlpha = Math.min(1, p.u * 2); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, .35 + .65 * Math.abs(Math.cos(p.f))); c.drawImage(p.m, -p.z / 2, -p.z / 2, p.z, p.z); c.restore(); return true;
    });
    raf = document.hidden || (!P.length && (hemat || !buka)) ? 0 : requestAnimationFrame(bingkai);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else jalan(); });
  const ledakkan = (x, y, n, kuat = 1) => siap.then(() => { for (let i = 0; i < n; i++) { const a = acak(0, 6.28), v = acak(2, 11) * kuat; tambah({ ledak: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5 * kuat }); } jalan(); });
  /* hembusan dari kedua sisi layar */
  function hembus(n) { if (!buka) return; siap.then(() => { for (let i = 0; i < (hemat ? n / 2 : kecil() ? n : n * 1.6); i++) { const ki = i % 2; tambah({ ledak: 1, x: ki ? -30 : W + 30, y: acak(H * .25, H * .85), vx: acak(3, 8.5) * (ki ? 1 : -1), vy: acak(-4, -1) }); } jalan(); }); }

  const mulai = () => { if (buka) return; buka = true; ledakkan(W / 2, H * .44, kecil() ? 34 : 70, kecil() ? .85 : 1.3); setTimeout(amati, 300); jalan(); };
  addEventListener('sibak', mulai); if (document.body.classList.contains('open')) mulai();
  addEventListener('rayakan', e => { const r = e.detail.getBoundingClientRect(); ledakkan(r.left + r.width / 2, r.top, 36, .8); });
}
