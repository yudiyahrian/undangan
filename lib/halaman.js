import { DENAH } from './denah.js';
import { kunciTema, warnaTema } from './tema.js';

/* h`...` meloloskan (escape) semua nilai secara otomatis, kecuali hasil h`` lain dan mentah(). */
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const mentah = s => new Html(s);
const lolos = v => v instanceof Html ? v.s : Array.isArray(v) ? v.map(lolos).join('') : v == null || v === false ? ''
  : String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const h = (p, ...v) => mentah(p.reduce((a, s, i) => a + lolos(v[i - 1]) + s));
const tautan = u => /^(https?:\/\/|\/(?!\/))/i.test(u) ? u : '';

const WIB = { timeZone: 'Asia/Jakarta' };
const kapan = (t, j) => { const d = new Date(`${t}T${j || '00:00'}:00+07:00`); return isNaN(d) ? null : d; };
const tanggal = d => d ? d.toLocaleDateString('id-ID', { ...WIB, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
const jam = a => a.mulai && `${a.mulai.replace(':', '.')} sampai ${a.selesai ? `${a.selesai.replace(':', '.')} WIB` : 'selesai'}`;
const kalender = (a, judul, lokasi) => {
  const f = d => d.toISOString().replace(/[-:]|\.000/g, ''), mulai = kapan(a.tanggal, a.mulai);
  // Tanpa jam: acara seharian. Tanpa jam selesai: dianggap dua jam.
  const hari = n => new Date(Date.parse(a.tanggal) + n * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const dates = !a.mulai ? `${hari(0)}/${hari(1)}` : `${f(mulai)}/${f(a.selesai ? kapan(a.tanggal, a.selesai) : new Date(+mulai + 2 * 36e5))}`;
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: judul, dates, location: lokasi });
};

const ikon = d => mentah(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`);
const IKON = {
  mempelai: ikon('<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>'),
  acara: ikon('<path d="M5 6h14v14H5zM5 10.500h14M9 3.500V8M15 3.500V8"/>'),
  lokasi: ikon('<path d="M12 21c-4-5-6.500-8-6.500-11.500a6.500 6.500 0 0 1 13 0C18.500 13 16 16 12 21z"/><circle cx="12" cy="9.500" r="2.300"/>'),
  hadir: ikon('<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>'),
  kado: ikon('<path d="M3.500 6h17v12.500h-17zM3.500 7l8.500 6.500L20.500 7"/>'),
};

const kepala = (judul, isi, tema) => { const { gaya } = warnaTema(tema); return h`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8">
<title>${judul}</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${gaya.paper}">
<link rel="icon" href="/ikon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri&family=Figtree:wght@400;500;600&family=Gilda+Display&family=Imperial+Script&display=swap">
<link rel="stylesheet" href="/undangan.css">
<style>:root{${mentah(Object.entries(gaya).map(([n, c]) => `--${n}:${c}`).join(';'))}}</style>
${isi}</head>`; };

export const kabar = (judul, teks) => String(h`${kepala(judul, h`<meta name="robots" content="noindex">`)}
<body><main class="band" style="min-height:100svh;display:grid;place-content:center;text-align:center;gap:16px"><h2 style="color:var(--g)">${judul}</h2><p style="max-width:32em">${teks}</p></main></body></html>`);

const orang = (m, i) => {
  const ig = m.instagram.replace(/^.*instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '');
  return h`<article><div class="foto">${tautan(m.foto)
    ? h`<img src="${tautan(m.foto)}" alt="Foto ${m.nama}" loading="lazy">`
    : h`<svg data-t="${i}" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi bunga"></svg>`}</div>
    <h2>${m.nama || m.panggilan}</h2>
    ${(m.ayah || m.ibu) && h`<p>${m.urutan || (i ? 'Putri' : 'Putra')} dari<br>${m.ayah && h`<b>${m.ayah}</b>`}${m.ayah && m.ibu && h`<br>dan `}${m.ibu && h`<b>${m.ibu}</b>`}</p>`}
    ${ig && h`<p><a class="ig" href="https://www.instagram.com/${encodeURIComponent(ig)}" target="_blank" rel="noopener">@${ig}</a></p>`}</article>`;
};

export function halaman({ isi, slug = '', draf = false, tamu = null, nama = '', asal }) {
  const { pria, wanita, lokasi, kado } = isi;
  const pasangan = `${pria.panggilan} & ${wanita.panggilan}`;
  const acara = isi.acara.filter(a => kapan(a.tanggal));
  const awal = acara.map(a => kapan(a.tanggal, a.mulai)).sort((a, b) => a - b)[0], hari = tanggal(awal);
  const nama2 = s => s.split('\n').map(x => x.trim()).filter(Boolean), turut = [[pria, nama2(isi.turut.pria)], [wanita, nama2(isi.turut.wanita)]].filter(t => t[1].length);
  const galeri = isi.galeri.map(tautan).filter(Boolean), contoh = !slug;
  const adaGaleri = contoh || galeri.length > 0, adaKado = isi.rekening.length > 0 || !!kado.alamat;
  const skala = (n, batas) => mentah(`--s:${Math.min(1, batas / n).toFixed(3)}`);
  const besar = skala(pasangan.length, 15), kuota = tamu?.kuota ?? 4;
  const data = { slug, tamu: tamu && { slug: tamu.slug, sudah: tamu.hadir != null }, mulai: awal?.toISOString() ?? null, musik: tautan(isi.musik), warna: warnaTema(isi.tema).gambar };
  const peta = tautan(lokasi.maps) || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lokasi.alamat)}`;
  const menu = [['mempelai', 'Mempelai', true], ['acara', 'Acara', acara.length], ['lokasi', 'Lokasi', lokasi.alamat], ['hadir', 'Ucapan', true], ['kado', 'Tanda kasih', adaKado]].filter(m => m[2]);

  return String(h`${kepala(`Undangan ${pasangan}`, h`<meta name="robots" content="noindex">
<meta name="description" content="Undangan pernikahan ${pasangan}. ${hari}">
<meta property="og:title" content="Undangan pernikahan ${pasangan}">
<meta property="og:description" content="${[hari, lokasi.kota].filter(Boolean).join(' di ')}">
<meta property="og:type" content="website"><meta property="og:image" content="${asal}/og-${kunciTema(isi.tema)}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script>document.documentElement.classList.add('kunci')</script>`, isi.tema)}<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs id="defs"></defs></svg>
${(draf || contoh) && h`<p id="pita">${draf ? 'Draf. Hanya pengelola yang bisa melihat halaman ini.' : 'Undangan contoh, semua data fiktif'}</p>`}
<header id="hero">
  <div id="buka">
    <div id="krans"><svg viewBox="-200 -200 400 400" aria-hidden="true"></svg><p style="${skala(Math.max(pria.panggilan.length, wanita.panggilan.length), 7.5)}"><span>${pria.panggilan}</span><i>&amp;</i><span>${wanita.panggilan}</span></p></div>
    <p class="d">${hari}</p><p>${lokasi.kota}</p>
    <p id="gulir">Gulir ke bawah</p>
  </div>
  <canvas id="tirai" aria-hidden="true"></canvas>
  <div id="cover">
    <p>Undangan pernikahan</p>
    <h1 style="${besar}">${pasangan}</h1>
    <p class="to">Kepada Yth.<b>${nama || 'Bapak/Ibu/Saudara/i'}</b></p>
    <button class="btn fill" id="bukaBtn">Buka undangan</button>
  </div>
</header>
<button id="bunyi" aria-pressed="false" aria-label="Musik"><svg class="i" width="22" height="22" viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path class="off" d="M3 3l18 18"/><path class="on" d="M13 9l3-.6"/></svg></button>
<button id="otomatis" aria-pressed="false" aria-label="Gulir otomatis"><svg class="i" width="22" height="22" viewBox="0 0 24 24"><path class="off" d="M12 4v15M6 13l6 6 6-6"/><path class="on" d="M9 6v12M15 6v12"/></svg></button>

<main>
<section class="band" id="ayat"><div class="in">
  <p class="ar" lang="ar" dir="rtl">وَمِنْ اٰيٰتِهٖٓ اَنْ خَلَقَ لَكُمْ مِّنْ اَنْفُسِكُمْ اَزْوَاجًا لِّتَسْكُنُوْٓا اِلَيْهَا وَجَعَلَ بَيْنَكُمْ مَّوَدَّةً وَّرَحْمَةً</p>
  <p>Di antara tanda kebesaran-Nya, Dia menciptakan pasangan bagimu agar kamu merasa tenteram bersamanya, lalu menumbuhkan cinta dan kasih sayang di antara kalian.</p>
  <p class="note" style="margin-top:10px">Makna penggalan QS. Ar-Rum: 21</p>
  <p class="sal">Assalamu'alaikum warahmatullahi wabarakatuh</p>
  <p>Dengan memohon rahmat Allah, kami mengundang Anda untuk hadir dan mendoakan pernikahan putra-putri kami.</p>
</div></section>

<section class="band" id="mempelai"><div class="in">${orang(pria, 0)}${orang(wanita, 1)}</div></section>

${acara.length > 0 && h`<section class="band" id="acara"><div class="in">
  <h2 id="judulHitung">Menuju hari bahagia</h2>
  <div id="hitung" role="timer"><div><b>0</b>hari</div><div><b>0</b>jam</div><div><b>0</b>menit</div><div><b>0</b>detik</div></div>
  <div class="j">${acara.map(a => h`<div><h3>${a.nama}</h3>${a.mulai && h`<p class="t">${jam(a)}</p>`}<p>${tanggal(kapan(a.tanggal))}${a.tempat && h`<br>${a.tempat}`}</p>
    <a class="btn" target="_blank" rel="noopener" href="${kalender(a, `${a.nama} ${pasangan}`, [a.tempat, lokasi.kota].filter(Boolean).join(', '))}">Simpan ke kalender</a>${lokasi.alamat && h`<a class="btn" target="_blank" rel="noopener" href="${peta}">Petunjuk lokasi</a>`}</div>`)}</div>
</div></section>`}

${lokasi.alamat && h`<section class="band" id="lokasi"><div class="in">
  <div><h2>${lokasi.denah ? 'Denah lokasi' : 'Lokasi acara'}</h2>
    <address>${lokasi.alamat}</address>
    ${lokasi.denah && h`<ul><li><b>Dari Cibinong:</b> sekitar 300 m setelah TB Sinar Cicadas belok kiri, lalu kanan ke Jl. Gas Alam. Gang ada di kanan.</li>
    <li><b>Dari Cileungsi:</b> belok kanan ke Gg. Gajah Mada sebelum KUA, lalu kiri ke Jl. Gas Alam. Gang ada di kiri.</li></ul>`}
    <a class="btn fill" target="_blank" rel="noopener" href="${peta}">Buka Google Maps</a></div>
  ${lokasi.denah ? mentah(DENAH) : h`<iframe title="Peta lokasi acara" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(lokasi.alamat)}&output=embed"></iframe>`}
</div></section>`}

${isi.cerita.length > 0 && h`<section class="band" id="cerita"><div class="in"><h2>Cerita kami</h2>
  <ol>${isi.cerita.map((c, i) => h`<li><svg viewBox="-66 -66 132 132" aria-hidden="true"><use href="#${i % 2 ? 'melati' : 'mawar'}"/></svg><h3>${c.judul}</h3>${c.waktu && h`<p class="w">${c.waktu}</p>`}<p>${c.teks}</p></li>`)}</ol></div></section>`}

${adaGaleri && h`<section class="band" id="galeri"><div class="top"><h2>Galeri</h2>
  <div class="geser"><button class="btn" id="prev" aria-label="Sebelumnya">${ikon('<path d="M15 5l-7 7 7 7"/>')}</button><button class="btn" id="next" aria-label="Berikutnya">${ikon('<path d="M9 5l7 7-7 7"/>')}</button></div></div>
  <div id="rel" tabindex="0" role="group" aria-label="Galeri">${galeri.map((g, i) => h`<figure><button aria-label="Perbesar foto ${i + 1}"><img src="${g}" alt="Foto ${pasangan} ${i + 1}" loading="lazy"></button></figure>`)}</div></section>
<dialog id="besar" aria-label="Foto diperbesar"><figure></figure><form method="dialog" style="margin:0"><button class="btn">Tutup</button></form></dialog>`}

<section class="band" id="hadir"><div class="in">
  <div><h2>Konfirmasi kehadiran</h2><p>Kabari kami apakah Anda bisa datang. Ucapan Anda akan tampil di halaman ini.</p>
  <form id="rsvp">
    <label class="k">Nama<input id="nama" required maxlength="80" autocomplete="name" value="${nama}"></label>
    <fieldset><legend>Apakah Anda bisa hadir?</legend>
      <label class="pilih"><input type="radio" name="hadir" value="1" required ${tamu?.hadir === true && 'checked'}><span>Insyaallah hadir</span></label>
      <label class="pilih"><input type="radio" name="hadir" value="0" ${tamu?.hadir === false && 'checked'}><span>Belum bisa hadir</span></label></fieldset>
    <label class="k" id="wadahJumlah" hidden>Jumlah orang<select id="jumlah">${Array.from({ length: kuota }, (_, i) => h`<option ${i + 1 === tamu?.jumlah && 'selected'}>${i + 1}</option>`)}</select></label>
    <label class="k">Ucapan dan doa<textarea id="ucapan" maxlength="600">${tamu?.pesan}</textarea></label>
    <label class="jebakan" aria-hidden="true">Situs<input id="situs" tabindex="-1" autocomplete="off"></label>
    <button class="btn fill" id="kirim">${tamu?.hadir != null ? 'Perbarui konfirmasi' : 'Kirim konfirmasi'}</button>
    <p id="hasil" role="status"></p>
  </form></div>
  <div id="ucap"><h3>Ucapan dan doa</h3><p id="kosong">Memuat ucapan.</p><ul id="daftar"></ul><button class="btn" id="lagi" hidden>Muat ucapan lainnya</button></div>
</div></section>

${turut.length > 0 && h`<section class="band" id="turut"><div class="in"><h2>Turut mengundang</h2>
  <div class="t2">${turut.map(([m, n]) => h`<div><h3>Keluarga ${m.panggilan}</h3><ul>${n.map(x => h`<li>${x}</li>`)}</ul></div>`)}</div></div></section>`}

${adaKado && h`<section class="band" id="kado"><div class="in"><h2>Tanda kasih</h2>
  <p>Doa restu Anda sudah sangat berarti bagi kami. Bila berkenan memberi tanda kasih, Anda dapat menyampaikannya melalui:</p>
  ${isi.rekening.length > 0 && h`<div class="rek">${isi.rekening.map(r => h`<div><p>${r.bank}</p><b>${r.nomor}</b><p>a.n. ${r.atasNama}</p><button class="btn" data-salin="${r.nomor.replace(/[^\dA-Za-z@._+-]/g, '')}">Salin nomor</button></div>`)}</div>`}
  ${kado.alamat && h`<div class="alamat"><h3>Kirim kado</h3><p>${kado.penerima && h`<b>${kado.penerima}</b><br>`}${kado.telepon && h`${kado.telepon}<br>`}${kado.alamat}</p><button class="btn" data-salin="${[kado.penerima, kado.telepon, kado.alamat].filter(Boolean).join('\n')}">Salin alamat</button></div>`}
</div></section>`}
</main>

<footer><canvas id="rumbai" aria-hidden="true"></canvas>
  <p>Merupakan kebahagiaan bagi kami bila Anda berkenan hadir dan memberi doa restu.</p>
  <p style="margin-top:14px">Wassalamu'alaikum warahmatullahi wabarakatuh</p>
  <p class="n" style="${besar}">${pasangan}</p></footer>
<nav id="menu" aria-label="Bagian undangan">${menu.map(([k, t]) => h`<a href="#${k}">${IKON[k]}${t}</a>`)}</nav>
<script type="application/json" id="data">${mentah(JSON.stringify(data).replace(/</g, '\\u003c'))}</script>
<script src="/undangan.js" type="module"></script>
<script src="/gerak.js" type="module"></script>
</body></html>`);
}
