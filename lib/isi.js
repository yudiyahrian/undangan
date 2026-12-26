/* Isi undangan contoh di halaman depan (/). Sekaligus menentukan bentuk data setiap undangan. */
export const CONTOH = {
  /* Salah satu kunci di tema.js. */
  tema: 'anggrek',
  pria: { panggilan: 'Raka', nama: 'Raka Pradipta', urutan: 'Putra pertama', ayah: 'Bapak Hadi Santoso', ibu: 'Ibu Ratna Dewi', instagram: '', foto: '' },
  wanita: { panggilan: 'Laras', nama: 'Laras Kinanthi', urutan: 'Putri kedua', ayah: 'Bapak Surya Wijaya', ibu: 'Ibu Sri Lestari', instagram: '', foto: '' },
  acara: [
    { nama: 'Akad nikah', tanggal: '2027-06-12', mulai: '08:00', selesai: '10:00', tempat: 'Cluster New Land Cicadas 2' },
    { nama: 'Resepsi', tanggal: '2027-06-12', mulai: '11:00', selesai: '14:00', tempat: 'Cluster New Land Cicadas 2' },
  ],
  lokasi: {
    kota: 'Gunung Putri, Bogor',
    alamat: 'Cluster New Land Cicadas 2, Jl. Gas Alam, Cicadas, Kec. Gunung Putri, Kabupaten Bogor 16964',
    maps: 'https://maps.app.goo.gl/DwgPDpLkR3oJzbYw7',
    denah: true,
  },
  cerita: [
    { judul: 'Pertama bertemu', waktu: 'Agustus 2022', teks: 'Contoh cerita. Dikenalkan seorang teman, lalu mengobrol sampai lupa pulang.' },
    { judul: 'Lamaran', waktu: 'Oktober 2026', teks: 'Contoh cerita. Dua keluarga duduk bersama dan sepakat menentukan hari.' },
    { judul: 'Menikah', waktu: 'Juni 2027', teks: 'Contoh cerita. Hari yang kami tunggu, dan kami ingin Anda ada di sana.' },
  ],
  galeri: [],
  rekening: [
    { bank: 'Bank Contoh', nomor: '0000 0000 00', atasNama: 'Laras Kinanthi' },
    { bank: 'Dompet Contoh', nomor: '0800 0000 0000', atasNama: 'Raka Pradipta' },
  ],
  kado: { penerima: 'Laras Kinanthi', telepon: '', alamat: 'Cluster New Land Cicadas 2, Jl. Gas Alam, Cicadas, Gunung Putri, Bogor 16964' },
  /* Satu nama per baris. */
  turut: { pria: 'Keluarga besar Bapak Hadi Santoso\nKeluarga besar Ibu Ratna Dewi', wanita: 'Keluarga besar Bapak Surya Wijaya\nKeluarga besar Ibu Sri Lestari' },
  musik: '',
  /* Privat: hanya tamu dengan tautan pribadi yang bisa membuka. */
  privat: false,
  pesanWa: `Assalamu'alaikum warahmatullahi wabarakatuh

Yth. {nama}

Dengan memohon rahmat Allah, kami mengundang Anda ke pernikahan kami, {pasangan}.

Undangan lengkapnya ada di sini:
{tautan}

Merupakan kebahagiaan bagi kami bila Anda berkenan hadir dan memberi doa restu.`,
};

const BENTUK = { galeri: '' };
/* Menyaring masukan admin supaya bentuknya selalu sama dengan CONTOH. */
export function rapikan(masuk, contoh = CONTOH, kunci = '') {
  if (Array.isArray(contoh)) {
    const pola = kunci in BENTUK ? BENTUK[kunci] : contoh[0];
    return (Array.isArray(masuk) ? masuk : []).slice(0, 30).map(x => rapikan(x, pola))
      .filter(x => typeof x === 'string' ? x : Object.values(x).some(Boolean));
  }
  if (typeof contoh === 'object') return Object.fromEntries(Object.keys(contoh).map(k => [k, rapikan(masuk?.[k], contoh[k], k)]));
  if (typeof contoh === 'boolean') return !!masuk;
  return (typeof masuk === 'string' ? masuk : '').replace(/\u0000/g, '').trim().slice(0, 2000);
}

/* Undangan baru mulai kosong, supaya rekening atau nama contoh tidak pernah sampai ke tamu sungguhan. */
export const kosong = (pria, wanita) => {
  const isi = rapikan({ pesanWa: CONTOH.pesanWa, privat: true });
  isi.pria.panggilan = pria; isi.wanita.panggilan = wanita;
  return isi;
};

const tanggalSah = t => /^\d{4}-\d\d-\d\d$/.test(t) && !isNaN(Date.parse(t));
/* Hal yang harus lengkap sebelum undangan boleh terbit. */
export function kurang(isi) {
  const k = [];
  for (const [sisi, m] of [['pria', isi.pria], ['wanita', isi.wanita]]) if (!m.panggilan || !m.nama) k.push(`nama mempelai ${sisi}`);
  if (!isi.acara.length) k.push('minimal satu acara');
  else if (isi.acara.some(a => !a.nama || !tanggalSah(a.tanggal))) k.push('nama dan tanggal setiap acara');
  else if (isi.acara.some(a => a.selesai && a.selesai <= a.mulai)) k.push('jam selesai yang lebih lambat dari jam mulai');
  if (!isi.lokasi.alamat) k.push('alamat lokasi');
  return k;
}
