/* Panel admin. Semua teks dari database masuk lewat textContent/value, tidak pernah sebagai HTML. */
const app = document.getElementById('app');
function el(tag, sifat, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(sifat || {})) {
    if (v == null || v === false) continue;
    if (k in e && !k.startsWith('aria')) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...anak.flat(9).filter(a => a != null && a !== false));
  return e;
}
const garis = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
let hilang;
const kabar = t => { const k = document.getElementById('kabar'); k.textContent = t; clearTimeout(hilang); hilang = setTimeout(() => k.textContent = '', 3500); };

async function minta(url, opsi) {
  let r;
  try { r = await fetch(url, opsi); } catch { throw new Error('Tidak ada koneksi. Periksa internet, lalu coba lagi.'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && layar !== 'masuk') { tampilMasuk(d.galat); throw new Error(d.galat); }
  if (!r.ok) throw new Error(d.galat || (r.status === 413 ? 'Berkas terlalu besar.' : 'Server sedang bermasalah. Coba lagi.'));
  return d;
}
const kirim = isi => minta('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
/* Mengunci tombol selama proses, lalu memberi tahu hasilnya. */
const jalankan = async (tombol, fn) => { tombol.disabled = true; try { return await fn(); } catch (e) { kabar(e.message); } finally { tombol.disabled = false; } };
const tombol = (teks, fn, kelas = '', lain) => { const b = el('button', { type: 'button', className: kelas, ...lain }, teks); b.onclick = () => jalankan(b, () => fn(b)); return b; };
const isian = (label, sifat, bantuan) => { const i = el(sifat?.tag || 'input', { ...sifat, tag: null }); return Object.assign(el('label', null, label, bantuan && el('small', null, bantuan), i), { i }); };
const salin = async (teks, pesan) => { try { await navigator.clipboard.writeText(teks); kabar(pesan); } catch { prompt('Salin teks ini:', teks); } };

/* Tautan /admin?klien=<slug> membuka halaman masuk untuk klien. */
const klien = new URLSearchParams(location.search).get('klien') || '';
let layar = '', D = null, tab = 'tamu', kotor = false, cari = '', saring = '';
addEventListener('beforeunload', e => { if (kotor) e.preventDefault(); });
const bolehPergi = () => !kotor || confirm('Perubahan isi undangan belum disimpan. Tinggalkan?');

/* ---------- masuk ---------- */
function tampilMasuk(pesan = '') {
  layar = 'masuk'; kotor = false;
  const p = isian('Password', { type: 'password', autocomplete: 'current-password', required: true });
  const g = el('p', { className: 'galat', role: 'alert' }, pesan === 'Masuk dulu.' ? '' : pesan), b = el('button', { className: 'utama' }, 'Masuk');
  const f = el('form', null, el('h1', null, klien ? 'Panel undangan Anda' : 'Admin undangan'), p, b, g);
  f.onsubmit = async e => {
    e.preventDefault(); b.disabled = true; g.textContent = '';
    try { await kirim({ aksi: 'masuk', klien, password: p.i.value }); await arahkan(); } catch (x) { g.textContent = x.message; p.i.select(); }
    b.disabled = false;
  };
  app.replaceChildren(el('main', { id: 'masuk' }, f)); p.i.focus();
}
const kerangka = (kiri, ...isi) => app.replaceChildren(
  el('header', { className: 'atas' }, el('div', null, kiri, tombol('Keluar', async () => { if (!bolehPergi()) return; await kirim({ aksi: 'keluar' }); tampilMasuk(); }))),
  el('main', { className: 'isi' }, ...isi));

/* ---------- daftar undangan ---------- */
const tgl = w => w && !isNaN(new Date(w)) ? new Date(w).toLocaleDateString('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }) : 'Belum ada tanggal';
function tampilDaftar({ undangan }) {
  layar = 'daftar'; D = null; tab = 'tamu';
  const pria = isian('Panggilan mempelai pria', { required: true, maxLength: 40 }), wanita = isian('Panggilan mempelai wanita', { required: true, maxLength: 40 }), b = el('button', null, 'Buat undangan');
  const form = isian('Formulir pemesanan', { tag: 'textarea', rows: 9, placeholder: 'Nama Catin Laki : ...\nNama panggilan : ...' }, 'Tempel balasan formulir dari klien. Nama, orang tua, tanggal, dan tempat terisi sendiri.');
  const buka = r => { tab = 'isi'; location.hash = r.id; };
  const f = el('form', { className: 'panel', hidden: undangan.length > 0 }, el('h2', null, 'Undangan baru'), form,
    tombol('Buat dari formulir', async () => { if (!form.i.value.trim()) throw new Error('Tempel dulu formulirnya.'); buka(await kirim({ aksi: 'buatUndangan', formulir: form.i.value })); }, 'utama'),
    el('p', { className: 'redup' }, 'Atau mulai dari dua nama panggilan saja.'), el('div', { className: 'dua' }, pria, wanita), b);
  f.onsubmit = e => { e.preventDefault(); jalankan(b, async () => { const r = await kirim({ aksi: 'buatUndangan', pria: pria.i.value, wanita: wanita.i.value }); buka(r); }); };
  kerangka(el('b', null, 'Admin undangan'),
    el('div', { className: 'baris antar' }, el('h1', null, 'Undangan'), undangan.length > 0 && tombol('Undangan baru', () => { f.hidden = !f.hidden; if (!f.hidden) form.i.focus(); }, 'utama')),
    f,
    undangan.length ? el('table', null,
      el('thead', null, el('tr', null, ['Pasangan', 'Tanggal', 'Status', 'Tamu', ''].map(t => el('th', null, t)))),
      el('tbody', null, undangan.map(u => el('tr', null,
        el('td', null, el('a', { href: '#' + u.id }, el('b', null, `${u.pria} & ${u.wanita}`)), el('br'), el('span', { className: 'redup' }, '/' + u.slug)),
        el('td', null, tgl(u.tanggal)),
        el('td', null, el('span', { className: 'lencana ' + (u.terbit ? 'ya' : '') }, u.terbit ? 'Terbit' : 'Draf')),
        el('td', null, `${u.tamu} tamu, ${u.hadir} orang hadir`),
        el('td', null, el('a', { className: 'b', href: '#' + u.id }, 'Kelola')))))) :
      el('p', { className: 'redup' }, 'Belum ada undangan. Isi dua nama di atas untuk membuat yang pertama.'));
}

/* ---------- satu undangan ---------- */
const alamat = (t = D) => `${location.origin}/${D.undangan.slug}${t.slug ? '?to=' + t.slug : ''}`;
const pasangan = () => `${D.undangan.isi.pria.panggilan} & ${D.undangan.isi.wanita.panggilan}`;
const pesanWa = t => (D.undangan.isi.pesanWa || '{tautan}').replace(/\{(nama|pasangan|tautan)\}/g, (_, k) => ({ nama: t.nama, pasangan: pasangan(), tautan: alamat(t) })[k]);
const aksi = async (nama, isi, pesan) => { D = await kirim({ aksi: nama, u: D.undangan.id, ...isi }); tampilUndangan(); if (pesan) kabar(pesan); };

function tampilUndangan() {
  layar = 'undangan';
  const { undangan: u, kurang, admin } = D, kembali = !admin ? el('b', null, 'Panel undangan') : el('a', { href: '#', style: 'color:#fff' }, 'Semua undangan');
  kerangka(kembali,
    el('div', { className: 'baris antar' },
      el('div', null, el('h1', null, pasangan()), el('p', { className: 'redup' }, `${alamat()}${u.isi.privat ? ', privat' : ', terbuka untuk umum'}`)),
      el('div', { className: 'baris' }, el('span', { className: 'lencana ' + (u.terbit ? 'ya' : '') }, u.terbit ? 'Terbit' : 'Draf'),
        el('a', { className: 'b', href: '/' + u.slug, target: '_blank' }, 'Lihat undangan'),
        admin && (u.terbit ? tombol('Jadikan draf', () => confirm('Tamu tidak akan bisa membuka undangan ini. Lanjutkan?') && bolehPergi() && (kotor = false, aksi('terbitkan', { terbit: false }, 'Undangan jadi draf')))
          : tombol('Terbitkan', () => { if (kotor) throw new Error('Simpan dulu perubahan isi undangan.'); return aksi('terbitkan', { terbit: true }, 'Undangan sudah terbit'); }, 'utama')))),
    !u.terbit && kurang.length > 0 && el('p', null, `Sebelum terbit, lengkapi: ${kurang.join(', ')}.`),
    u.isi.acara.some(a => a.tanggal && !a.mulai) && el('p', { className: 'redup' }, 'Jam acara belum diisi, jadi undangan hanya menampilkan tanggalnya.'),
    el('div', { className: 'tab', role: 'tablist' }, [['tamu', `Tamu (${D.tamu.length})`], ['ucapan', `Kehadiran (${D.ucapan.length})`], ['isi', 'Isi undangan'], ...(admin ? [['klien', 'Klien']] : [])].map(([k, t]) =>
      tombol(t, () => { if (k === tab || !bolehPergi()) return; kotor = false; tab = k; tampilUndangan(); }, '', { role: 'tab', 'aria-selected': String(tab === k) }))),
    el('div', { role: 'tabpanel', style: 'display:grid;gap:24px' }, { tamu: panelTamu, ucapan: panelUcapan, isi: panelIsi, klien: panelKlien }[tab]()));
  // Di layar sempit tab bisa digeser, jadi pastikan tab aktif terlihat.
  const t = app.querySelector('[aria-selected=true]'); t.parentElement.scrollLeft = t.offsetLeft - t.parentElement.offsetLeft - 40;
}

const status = t => t.hadir === true ? ['hadir', `Hadir, ${t.jumlah} orang`, 'ya'] : t.hadir === false ? ['tidak', 'Tidak hadir', 'tidak'] : t.dibuka_pada ? ['dibuka', 'Sudah dibuka', ''] : ['belum', 'Belum dibuka', ''];
/* Mengenali satu baris tempelan: "1. Pak Budi 0812-3456-7890", baris Excel, atau nama saja. */
function bacaBaris(b) {
  b = b.replace(/^\s*(\d{1,3}[.)]|[-•*])\s+/, '').trim();
  if (/[;\t]/.test(b)) { const [nama, wa, kelompok] = b.split(/[;\t]/); return { nama, wa, kelompok }; }
  const m = b.match(/(?:\+?62|0)[\s-]?8[\d\s-]{7,}\d/);
  return m ? { nama: b.replace(m[0], '').replace(/[\s,:()-]+$/, '').trim(), wa: m[0] } : { nama: b };
}
/* cara: '' tertutup, 'satu' formulir biasa, 'banyak' tempel daftar, 'kontak' hasil pilih kontak HP. */
let cara = '', kontak = [], ingat = { kelompok: '', kuota: '2' };
const fokusNama = () => document.getElementById('namaTamu')?.focus();
function panelTambah() {
  const pertama = !D.tamu.length;
  if (!cara && !pertama) return el('div', { hidden: true });
  const mode = cara || 'satu', ganti = m => { cara = m; tampilUndangan(); };
  const kelompokAda = [...new Set(D.tamu.map(t => t.kelompok).filter(Boolean))].sort();
  const kelompok = isian('Kelompok (boleh dikosongkan)', { value: ingat.kelompok, maxLength: 40, placeholder: 'Keluarga, kantor, tetangga', autocomplete: 'off' });
  kelompok.i.setAttribute('list', 'kelompokAda'); kelompok.i.oninput = () => { ingat.kelompok = kelompok.i.value; };
  const kuota = isian('Boleh datang berapa orang?', { tag: 'select' });
  kuota.i.append(...Array.from({ length: 10 }, (_, i) => el('option', { value: String(i + 1) }, `${i + 1} orang`)));
  kuota.i.value = ingat.kuota; kuota.i.onchange = () => { ingat.kuota = kuota.i.value; };
  const umum = [el('div', { className: 'dua' }, kuota, kelompok), el('datalist', { id: 'kelompokAda' }, kelompokAda.map(k => el('option', { value: k })))];
  const simpan = async (baris, pesan) => {
    baris = baris.filter(t => t.nama?.trim()).map(t => ({ ...t, kelompok: t.kelompok || ingat.kelompok }));
    await aksi('tambah', { daftar: baris, kuota: ingat.kuota }, pesan || `${baris.length} tamu ditambahkan`);
  };
  const pilihKontak = 'contacts' in navigator && 'ContactsManager' in window && tombol('Pilih dari kontak HP', async () => {
    const r = await navigator.contacts.select(['name', 'tel'], { multiple: true }).catch(() => { throw new Error('Kontak tidak bisa dibuka. Isi nama secara manual saja.'); });
    if (!r.length) return;
    kontak = r.map(k => ({ nama: k.name?.[0] || '', wa: k.tel?.[0] || '' })); ganti('kontak');
  });
  const kepala = (judul, ket) => el('div', { className: 'baris antar', style: 'width:100%;flex-wrap:nowrap;align-items:start' }, el('div', null, el('h2', null, judul), ket && el('p', { className: 'redup' }, ket)),
    !pertama && tombol('Tutup', () => ganti(''), 'polos'));

  if (mode === 'banyak') {
    const t = isian('Daftar nama', { tag: 'textarea', rows: 8, placeholder: 'Lilis Maryati & Suami\nPak Budi 0812 3456 7890\nKeluarga Bu Siti' });
    const b = tombol('Simpan semua', () => simpan(t.i.value.split('\n').map(bacaBaris)).then(() => ganti('')), 'utama');
    t.i.oninput = () => { const n = t.i.value.split('\n').filter(x => bacaBaris(x).nama?.trim()).length; b.textContent = n ? `Simpan ${n} tamu` : 'Simpan semua'; };
    return el('div', { className: 'panel' }, kepala('Tambah banyak tamu', 'Tulis atau tempel satu nama di setiap baris. Nomor WhatsApp boleh ditulis di belakang nama.'), t, ...umum,
      el('div', { className: 'baris' }, b, tombol('Kembali isi satu per satu', () => { ganti('satu'); fokusNama(); })));
  }
  if (mode === 'kontak') {
    const w = el('div', { className: 'kontak' }), b = tombol('', () => simpan(kontak).then(() => { kontak = []; ganti('satu'); }), 'utama');
    const g = () => {
      if (!kontak.length) return ganti('satu');
      b.textContent = `Simpan ${kontak.length} tamu`;
      w.replaceChildren(...kontak.map((k, i) => el('div', null, el('div', null, el('input', { value: k.nama, maxLength: 80, 'aria-label': `Nama tamu ${i + 1}`, oninput: e => { k.nama = e.target.value; } }), el('small', { className: 'redup' }, k.wa || 'Tanpa nomor')), tombol('Hapus', () => { kontak.splice(i, 1); g(); }, 'bahaya polos', { 'aria-label': `Hapus ${k.nama}` }))));
    };
    g();
    return el('div', { className: 'panel' }, kepala('Periksa nama tamu', 'Nama ini akan tertulis di undangan. Rapikan dulu bila perlu, misalnya "Budi Kantor" menjadi "Bapak Budi".'), w, ...umum,
      el('div', { className: 'baris' }, b, tombol('Batal', () => { kontak = []; ganti('satu'); })));
  }
  const nama = isian('Nama tamu', { id: 'namaTamu', required: true, maxLength: 80, placeholder: 'Contoh: Lilis Maryati & Suami', autocomplete: 'off' }, 'Tulis persis seperti yang ingin tampil di undangan.');
  const wa = isian('Nomor WhatsApp (boleh dikosongkan)', { type: 'tel', placeholder: '0812 3456 7890', autocomplete: 'off' });
  const b = el('button', { className: 'utama' }, 'Tambah tamu');
  const f = el('form', { className: 'panel' }, kepala('Tambah tamu'), nama, wa, ...umum, b,
    el('div', { className: 'lain' }, el('p', { className: 'redup' }, 'Tamunya banyak?'), el('div', { className: 'baris' }, pilihKontak, tombol('Tempel daftar nama', () => ganti('banyak')))));
  f.onsubmit = e => { e.preventDefault(); jalankan(b, async () => {
    const n = nama.i.value.trim();
    if (D.tamu.some(t => t.nama.toLowerCase() === n.toLowerCase()) && !confirm(`${n} sudah ada di daftar. Tambahkan lagi?`)) return;
    cara = 'satu'; await simpan([{ nama: n, wa: wa.i.value }], `${n} ditambahkan`); fokusNama();
  }); };
  return f;
}
function panelTamu() {
  const n = k => D.tamu.filter(t => status(t)[0] === k).length;
  const panel = panelTambah();
  const badan = el('tbody'), kosong = el('p', { className: 'redup' }, 'Tidak ada tamu yang cocok.');
  const isiTabel = () => {
    const c = cari.toLowerCase(), r = D.tamu.filter(t => (!saring || status(t)[0] === saring) && `${t.nama} ${t.kelompok}`.toLowerCase().includes(c));
    badan.replaceChildren(...r.map(baris)); kosong.hidden = r.length > 0;
  };
  const baris = t => {
    const [, teks, kelas] = status(t);
    return el('tr', null, el('td', null, el('b', null, t.nama)), el('td', null, t.kelompok), el('td', null, el('span', { className: 'lencana ' + kelas }, teks)),
      el('td', null, el('div', { className: 'baris' },
        tombol('Salin pesan', () => salin(pesanWa(t), 'Pesan dan tautan tersalin')),
        el('a', { className: 'b', target: '_blank', rel: 'noopener', href: `https://wa.me/${t.wa}?text=${encodeURIComponent(pesanWa(t))}` }, 'Kirim WhatsApp'),
        tombol('Ubah', b => b.closest('tr').replaceWith(ubah(t)), 'polos'))));
  };
  const ubah = t => {
    const f = { nama: isian('Nama', { value: t.nama, maxLength: 80 }), wa: isian('Nomor WhatsApp', { value: t.wa, inputMode: 'tel' }), kelompok: isian('Kelompok', { value: t.kelompok, maxLength: 40 }), kuota: isian('Boleh datang berapa orang?', { type: 'number', min: 1, max: 20, value: t.kuota }) };
    return el('tr', null, el('td', { colSpan: 4, style: 'text-align:left' }, el('div', { className: 'panel' }, el('div', { className: 'dua' }, Object.values(f)),
      el('div', { className: 'baris' }, tombol('Simpan', () => aksi('ubah', { id: t.id, ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.i.value])) }, 'Tamu disimpan'), 'utama'), tombol('Batal', isiTabel),
        tombol('Hapus tamu', () => confirm(`Hapus ${t.nama}? Tautan pribadinya tidak akan berlaku lagi.`) && aksi('hapusTamu', { id: t.id }, 'Tamu dihapus'), 'bahaya')))));
  };
  isiTabel();
  const kotakCari = el('input', { type: 'search', placeholder: 'Cari nama atau kelompok', 'aria-label': 'Cari tamu', value: cari, style: 'flex:1 1 220px;width:auto', oninput: e => { cari = e.target.value; isiTabel(); } });
  const pilih = el('select', { 'aria-label': 'Saring status', style: 'width:auto', onchange: e => { saring = e.target.value; isiTabel(); } },
    [['', `Semua (${D.tamu.length})`], ['belum', `Belum dibuka (${n('belum')})`], ['dibuka', `Dibuka, belum menjawab (${n('dibuka')})`], ['hadir', `Hadir (${n('hadir')})`], ['tidak', `Tidak hadir (${n('tidak')})`]].map(([v, t]) => el('option', { value: v }, t)));
  pilih.value = saring;
  return [D.tamu.length > 0 && el('div', { className: 'baris' }, kotakCari, pilih, !cara && tombol('Tambah tamu', () => { cara = 'satu'; tampilUndangan(); fokusNama(); }, 'utama')),
    !D.undangan.terbit && D.tamu.length > 0 && el('p', { className: 'redup' }, 'Tautan baru bisa dibuka tamu setelah undangan terbit.'),
    panel, D.tamu.length > 0 && el('table', null, el('thead', null, el('tr', null, ['Nama', 'Kelompok', 'Status', ''].map(t => el('th', null, t)))), badan), D.tamu.length > 0 && kosong].filter(Boolean);
}

function panelUcapan() {
  const r = D.ucapan, hadir = r.filter(u => u.hadir);
  if (!r.length) return [el('p', { className: 'redup' }, 'Belum ada konfirmasi. Jawaban tamu akan muncul di sini setelah Anda membagikan undangan.')];
  const unduh = () => {
    // Awali tanda petik bila sel diawali karakter rumus, supaya Excel tidak menjalankannya.
    const sel = v => `"${String(v).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
    const isi = [['Nama', 'Kehadiran', 'Jumlah', 'Ucapan', 'Waktu'], ...r.map(u => [u.nama, u.hadir ? 'Hadir' : 'Tidak hadir', u.jumlah, u.pesan, new Date(u.dibuat).toLocaleString('id-ID')])];
    const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + isi.map(b => b.map(sel).join(';')).join('\r\n')], { type: 'text/csv' })), download: `kehadiran-${D.undangan.slug}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  };
  return [el('div', { className: 'baris antar' }, el('p', null, `${hadir.length} konfirmasi hadir dengan total ${hadir.reduce((a, u) => a + u.jumlah, 0)} orang. ${r.length - hadir.length} tidak bisa hadir.`), tombol('Unduh untuk Excel', unduh)),
    el('ul', { className: 'ucap' }, r.map(u => el('li', null,
      el('div', { className: u.sembunyi ? 'sembunyi' : '' }, el('b', null, u.nama), ' ', el('span', { className: 'lencana ' + (u.hadir ? 'ya' : 'tidak') }, u.hadir ? `Hadir, ${u.jumlah} orang` : 'Tidak hadir'), !u.tamu_id && el('span', { className: 'redup' }, ' lewat tautan umum'),
        el('p', { className: 'p' }, u.pesan || 'Tanpa ucapan'), u.sembunyi && el('p', { className: 'redup' }, 'Disembunyikan dari undangan')),
      el('div', { className: 'baris' }, u.pesan && tombol(u.sembunyi ? 'Tampilkan' : 'Sembunyikan', () => aksi('sembunyikan', { id: u.id, sembunyi: !u.sembunyi })),
        tombol('Hapus', () => confirm(`Hapus konfirmasi dari ${u.nama}?`) && aksi('hapusUcapan', { id: u.id }, 'Konfirmasi dihapus'), 'bahaya')))))];
}

/* ---------- klien: hanya untuk admin ---------- */
function panelKlien() {
  const u = D.undangan, p = { ...u.pesanan }, tautan = `${location.origin}/admin?klien=${u.slug}`;
  const k = (n, label, lain) => { const l = isian(label, { ...lain, value: p[n] || '' }); l.i.oninput = () => { p[n] = l.i.value; }; return l; };
  const hasil = el('div', { className: 'panel', hidden: true });
  const buat = async () => {
    if (u.ada_sandi && !confirm('Password lama klien langsung tidak berlaku. Lanjutkan?')) return;
    const { sandi } = await kirim({ aksi: 'sandiKlien', u: u.id }); u.ada_sandi = true;
    const pesan = `Panel undangan ${pasangan()}\n${tautan}\nPassword: ${sandi}`;
    hasil.replaceChildren(el('p', null, 'Password klien: ', el('b', null, sandi)), el('p', { className: 'redup' }, 'Salin sekarang. Password ini tidak bisa ditampilkan lagi.'), tombol('Salin tautan dan password', () => salin(pesan, 'Tersalin, siap dikirim ke klien'), 'utama')); hasil.hidden = false;
  };
  return [el('div', { className: 'kosong', style: 'padding:0' }, el('h2', null, 'Panel klien'),
      el('p', null, 'Klien bisa mengubah isi undangan, mengelola tamu, dan melihat konfirmasi untuk undangan ini saja. Menerbitkan, mengganti alamat, dan menghapus tetap di tangan Anda.'),
      el('p', { className: 'redup' }, tautan),
      el('div', { className: 'baris' }, tombol(u.ada_sandi ? 'Ganti password klien' : 'Buat password klien', buat, 'utama'), u.ada_sandi && tombol('Cabut akses', () => confirm('Klien tidak akan bisa masuk lagi. Lanjutkan?') && aksi('cabutSandi', {}, 'Akses klien dicabut'), 'bahaya'))), hasil,
    el('h2', null, 'Data pemesanan'), el('p', { className: 'redup' }, 'Catatan untuk Anda. Klien dan tamu tidak melihatnya.'),
    el('div', { className: 'dua' }, k('nama', 'Nama pemesan'), k('telepon', 'Nomor yang bisa dihubungi', { inputMode: 'tel' }), k('kode', 'Kode undangan'), k('jumlah', 'Jumlah pesanan')), k('alamat', 'Alamat', { tag: 'textarea', rows: 3 }),
    el('div', null, tombol('Simpan data pemesanan', () => aksi('simpanPesanan', { pesanan: p }, 'Data pemesanan disimpan'), 'utama'))];
}

/* ---------- isi undangan ---------- */
/* Foto dikecilkan di peramban sebelum diunggah supaya hemat kuota database. */
async function unggah(file) {
  let isi = file;
  if (file.type.startsWith('image/')) {
    const g = await createImageBitmap(file).catch(() => { throw new Error(`${file.name} tidak bisa dibaca. Pakai foto JPG atau PNG.`); });
    const k = Math.min(1, 1500 / Math.max(g.width, g.height)), c = el('canvas', { width: Math.round(g.width * k), height: Math.round(g.height * k) });
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height);
    isi = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
  }
  if (isi.size > 4 * 1024 * 1024) throw new Error(`${file.name} lebih dari 4 MB.`);
  return (await minta(`/api/berkas?u=${D.undangan.id}`, { method: 'POST', headers: { 'Content-Type': isi.type.replace('audio/x-m4a', 'audio/mp4') }, body: isi })).url;
}
const pilihBerkas = (teks, accept, multiple, fn) => {
  const f = el('input', { type: 'file', accept, multiple, hidden: true }), b = tombol(teks, () => f.click());
  f.onchange = () => jalankan(b, async () => { b.textContent = 'Mengunggah'; try { for (const x of [...f.files]) fn(await unggah(x)); kotor = true; } finally { b.textContent = teks; f.value = ''; } });
  return el('span', null, b, f);
};

function panelIsi() {
  const isi = structuredClone(D.undangan.isi), u = D.undangan;
  const ubah = () => { kotor = true; };
  const kolom = (o, k, label, sifat, bantuan) => { const l = isian(label, { ...sifat, value: o[k] }, bantuan); l.i.oninput = () => { o[k] = l.i.value; ubah(); }; return l; };
  const bagian = (judul, ket, ...anak) => el('section', null, el('div', null, el('h2', null, judul), ket && el('p', { className: 'redup' }, ket)), el('div', { className: 'kol' }, anak));
  const satuFoto = o => { const w = el('div', { className: 'unggah' }); const g = () => w.replaceChildren(...[o.foto && el('img', { src: o.foto, alt: 'Foto terpilih' }), pilihBerkas(o.foto ? 'Ganti foto' : 'Unggah foto', 'image/*', false, x => { o.foto = x; g(); }), o.foto && tombol('Hapus foto', () => { o.foto = ''; ubah(); g(); }, 'bahaya')].filter(Boolean)); g(); return w; };
  const daftar = (arr, baru, teks, buat) => { const w = el('div', { className: 'kol' }); const g = () => w.replaceChildren(...arr.map((o, i) => el('div', { className: 'item' }, buat(o), el('div', { className: 'baris' }, i > 0 && tombol('Naikkan', () => { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); ubah(); g(); }, 'polos'), tombol('Hapus', () => { arr.splice(i, 1); ubah(); g(); }, 'bahaya polos')))), tombol(teks, () => { arr.push({ ...baru }); ubah(); g(); w.querySelector('.item:last-of-type input')?.focus(); })); g(); return w; };
  const dua = (...a) => el('div', { className: 'dua' }, a);
  const orang = (o, j) => bagian(j, 'Panggilan tampil besar di sampul. Tanpa foto, undangan memakai ilustrasi bunga.',
    dua(kolom(o, 'panggilan', 'Nama panggilan', { maxLength: 40 }), kolom(o, 'nama', 'Nama lengkap', { maxLength: 100 })),
    dua(kolom(o, 'ayah', 'Nama ayah', { placeholder: 'Bapak ...' }), kolom(o, 'ibu', 'Nama ibu', { placeholder: 'Ibu ...' })),
    dua(kolom(o, 'urutan', 'Urutan anak', { placeholder: o === isi.pria ? 'Putra pertama' : 'Putri kedua' }), kolom(o, 'instagram', 'Instagram', { placeholder: '@nama' })), satuFoto(o));
  const foto = el('div', { className: 'foto' });
  const gFoto = () => foto.replaceChildren(...isi.galeri.map((g, i) => el('figure', null, el('img', { src: g, alt: `Foto ${i + 1}` }), el('div', { className: 'baris' },
    tombol(garis('M15 5l-7 7 7 7'), () => { if (i) { isi.galeri.splice(i - 1, 0, isi.galeri.splice(i, 1)[0]); ubah(); gFoto(); } }, 'polos', { 'aria-label': `Geser foto ${i + 1} ke depan` }),
    tombol('Hapus', () => { isi.galeri.splice(i, 1); ubah(); gFoto(); }, 'bahaya polos', { 'aria-label': `Hapus foto ${i + 1}` })))));
  gFoto();
  const musik = el('div', { className: 'unggah' });
  const gMusik = () => musik.replaceChildren(...[el('span', null, isi.musik ? 'Lagu sudah terpasang.' : 'Memakai gamelan bawaan.'), pilihBerkas(isi.musik ? 'Ganti lagu' : 'Unggah lagu', 'audio/mpeg,audio/mp4,.mp3,.m4a', false, x => { isi.musik = x; gMusik(); }), isi.musik && el('audio', { controls: true, src: isi.musik, style: 'height:40px;max-width:100%' }), isi.musik && tombol('Hapus lagu', () => { isi.musik = ''; ubah(); gMusik(); }, 'bahaya')].filter(Boolean));
  gMusik();
  const bungaTema = t => { const d = el('span', { className: 'contoh', style: `background:linear-gradient(${t.latar},${t.tepi})` }); d.innerHTML = `<svg viewBox="0 0 96 60" aria-hidden="true" stroke="none"><path fill="${t.daun}" d="M30 34C14 32 8 22 6 12c14 0 24 8 28 18zM66 34c16-2 22-12 24-22-14 0-24 8-28 18z"/>${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="48" cy="17" r="9" fill="${t.bunga[0]}" transform="rotate(${a} 48 27)"/>`).join('')}<circle cx="48" cy="27" r="9.5" fill="${t.bunga[1]}"/><circle cx="48" cy="27" r="4.5" fill="${t.bunga[2]}"/><rect x="30" y="49" width="36" height="7" rx="3.5" fill="${t.aksen}"/></svg>`; return d; };
  const coba = el('a', { target: '_blank', rel: 'noopener' }, 'Coba lihat undangan dengan warna ini');
  const gCoba = () => { coba.href = `/${u.slug}?tema=${isi.tema}`; };
  gCoba();
  const tema = el('div', { className: 'tema', role: 'radiogroup', 'aria-label': 'Tema warna' }, D.tema.map(t => el('label', null, el('input', { type: 'radio', name: 'tema', value: t.kunci, checked: t.kunci === isi.tema, onchange: () => { isi.tema = t.kunci; ubah(); gCoba(); } }), bungaTema(t), el('span', null, t.nama))));
  const denah = el('input', { type: 'checkbox', checked: isi.lokasi.denah, onchange: e => { isi.lokasi.denah = e.target.checked; ubah(); } });
  const privat = el('input', { type: 'checkbox', checked: isi.privat, onchange: e => { isi.privat = e.target.checked; ubah(); } });
  const slug = { v: u.slug };
  return [el('div', { id: 'isian' }, ...[
    bagian('Tema warna', 'Berlaku untuk latar, bunga, tombol, dan gambar pratinjau tautan. Tekan Simpan perubahan setelah memilih.', tema, coba),
    orang(isi.pria, 'Mempelai pria'), orang(isi.wanita, 'Mempelai wanita'),
    bagian('Acara', 'Jam ditulis dalam WIB. Tanpa jam selesai, undangan menulis "sampai selesai".', daftar(isi.acara, { nama: '', tanggal: '', mulai: '', selesai: '', tempat: '' }, 'Tambah acara', o => el('div', { className: 'dua dua2' }, kolom(o, 'nama', 'Nama acara', { placeholder: 'Akad nikah' }), kolom(o, 'tempat', 'Tempat'), kolom(o, 'tanggal', 'Tanggal', { type: 'date' }), el('div', { className: 'jam' }, kolom(o, 'mulai', 'Jam mulai', { type: 'time' }), kolom(o, 'selesai', 'Jam selesai', { type: 'time' }))))),
    bagian('Lokasi', 'Peta dibuat otomatis dari alamat.', kolom(isi.lokasi, 'alamat', 'Alamat lengkap', { tag: 'textarea', rows: 3 }), dua(kolom(isi.lokasi, 'kota', 'Kota di sampul', { placeholder: 'Gunung Putri, Bogor' }), kolom(isi.lokasi, 'maps', 'Tautan Google Maps', { type: 'url', placeholder: 'https://maps.app.goo.gl/...' })), el('label', { style: 'display:flex;gap:10px;align-items:center' }, denah, 'Pakai denah gambar Cluster New Land Cicadas 2')),
    bagian('Cerita', 'Bagian ini hilang dari undangan bila dikosongkan.', daftar(isi.cerita, { judul: '', waktu: '', teks: '' }, 'Tambah cerita', o => [dua(kolom(o, 'judul', 'Judul'), kolom(o, 'waktu', 'Waktu', { placeholder: 'Agustus 2022' })), kolom(o, 'teks', 'Cerita', { tag: 'textarea', rows: 3 })])),
    bagian('Galeri', 'Maksimal 30 foto. Foto dikecilkan otomatis.', foto, pilihBerkas('Unggah foto', 'image/*', true, x => { if (isi.galeri.length < 30) isi.galeri.push(x); gFoto(); })),
    bagian('Turut mengundang', 'Satu nama per baris. Hilang dari undangan bila dikosongkan.', dua(kolom(isi.turut, 'pria', 'Pihak pria', { tag: 'textarea', rows: 5 }), kolom(isi.turut, 'wanita', 'Pihak wanita', { tag: 'textarea', rows: 5 }))),
    bagian('Rekening', 'Tamu bisa menyalin nomornya dengan satu ketukan.', daftar(isi.rekening, { bank: '', nomor: '', atasNama: '' }, 'Tambah rekening', o => dua(kolom(o, 'bank', 'Bank atau dompet digital'), kolom(o, 'nomor', 'Nomor', { inputMode: 'numeric' }), kolom(o, 'atasNama', 'Atas nama')))),
    bagian('Alamat kado', 'Kosongkan alamat bila tidak menerima kiriman.', dua(kolom(isi.kado, 'penerima', 'Penerima'), kolom(isi.kado, 'telepon', 'Telepon')), kolom(isi.kado, 'alamat', 'Alamat', { tag: 'textarea', rows: 3 })),
    bagian('Musik', 'Lagu khusus undangan ini, diputar setelah tamu membuka undangan. MP3 atau M4A, maksimal 4 MB.', musik),
    bagian('Pesan WhatsApp', 'Tulis {nama}, {pasangan}, dan {tautan} di tempat yang diinginkan.', kolom(isi, 'pesanWa', 'Isi pesan', { tag: 'textarea', rows: 12 })),
    bagian('Siapa yang bisa membuka', 'Dalam mode privat, setiap orang hanya bisa masuk lewat tautan pribadinya dari tab Tamu.', el('label', { style: 'display:flex;gap:10px;align-items:center' }, privat, 'Privat, hanya untuk tamu di daftar')),
    D.admin && bagian('Alamat undangan', 'Mengganti alamat membuat tautan yang sudah dibagikan tidak berlaku.', kolom(slug, 'v', `${location.host}/`, { maxLength: 60 })),
    D.admin && bagian('Hapus undangan', 'Tamu, ucapan, dan fotonya ikut terhapus.', tombol('Hapus undangan', async () => { if (prompt(`Ketik ${u.slug} untuk menghapus undangan ini selamanya.`) !== u.slug) return; await kirim({ aksi: 'hapusUndangan', u: u.id }); kotor = false; kabar('Undangan dihapus'); location.hash = ''; }, 'bahaya'))].filter(Boolean)),
  el('div', { className: 'simpan' }, tombol('Simpan perubahan', async () => { const y = scrollY; const d = await kirim({ aksi: 'simpanIsi', u: u.id, isi, slug: slug.v }); kotor = false; D = d; tampilUndangan(); scrollTo(0, y); kabar('Perubahan disimpan'); }, 'utama'), el('span', { className: 'redup' }, u.terbit ? 'Perubahan langsung terlihat oleh tamu.' : 'Masih draf, tamu belum bisa melihat.'))];
}

/* ---------- alamat halaman: #id membuka satu undangan ---------- */
let kini = '';
async function arahkan() {
  const id = location.hash.slice(1);
  if (id !== kini && !bolehPergi()) { history.replaceState(null, '', '#' + kini); return; }
  if (id !== kini) { cari = saring = cara = ''; if (layar !== 'daftar') tab = 'tamu'; }
  kini = id; kotor = false;
  try {
    const d = await minta('/api/admin' + (id ? '?u=' + encodeURIComponent(id) : ''));
    if (d.undangan.id) { D = d; tampilUndangan(); } else tampilDaftar(d);
    scrollTo(0, 0);
  } catch (e) {
    if (layar === 'masuk') return;
    kerangka(el('a', { href: '#', style: 'color:#fff' }, 'Semua undangan'), el('div', { className: 'kosong' }, el('p', null, e.message), tombol('Muat ulang', arahkan)));
  }
}
addEventListener('hashchange', arahkan);
arahkan();
