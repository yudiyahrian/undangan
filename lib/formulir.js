import { CONTOH, kosong } from './isi.js';

/* Membaca teks "Formulir pemesanan undangan" yang ditempel dari WhatsApp menjadi isi undangan. */
const BULAN = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];
const KE = ['', 'pertama', 'kedua', 'ketiga', 'keempat', 'kelima', 'keenam', 'ketujuh', 'kedelapan', 'kesembilan', 'kesepuluh'];
/* Hanya merapikan tulisan yang seluruhnya huruf kecil. "Dr. Budi S.H." dibiarkan. */
const kapital = t => t === t.toLowerCase() ? t.replace(/(^|[\s.'-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : t;
const orangTua = (t, sapaan) => {
  if (!t) return '';
  const [, alm, nama] = t.match(/^((?:alm(?:arhum(?:ah)?|h)?\.?)\s+)?(.*)$/i);
  const tanda = alm ? (/^almh|ah/i.test(alm.trim()) ? ' (Almh.)' : ' (Alm.)') : '';
  return (/^(bapak|bpk|ibu|h\.|hj\.)/i.test(nama) ? '' : sapaan + ' ') + kapital(nama) + tanda;
};
const tanggal = t => {
  const m = t.toLowerCase().match(/(\d{1,2})[\s/-]+([a-z]+|\d{1,2})[\s/-]+(\d{4})/);
  if (!m) return '';
  const b = /\d/.test(m[2]) ? Number(m[2]) : BULAN.findIndex(x => x.slice(0, 3) === m[2].slice(0, 3)) + 1;
  return b >= 1 && b <= 12 ? `${m[3]}-${String(b).padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
};
const rapiTempat = (t = '') => t.replace(/\s*\/\s*(?=Perum|Jl|Jalan|Kp)/gi, ', ').replace(/\s*,?\s*\brt\.?\s*(\d+)\s*\/?\s*rw\.?\s*(\d+)\s*,?\s*/gi, ', RT $1/RW $2, ').replace(/[,\s]+$/, '');
const jam = t => [...t.matchAll(/(\d{1,2})[.:](\d{2})/g)].map(m => `${m[1].padStart(2, '0')}:${m[2]}`);

export function bacaFormulir(teks) {
  const f = { pesan: {}, pria: {}, wanita: {}, akad: {}, resepsi: {} };
  let bagian = 'pesan', akhir = null;
  const taruh = (b, k, v) => { f[b][k] = v; akhir = [b, k]; };
  const aturan = [
    [/^nama\s+(catin|mempelai|calon pengantin)\s+(laki|pria)[\w-]*/i, () => { bagian = 'pria'; return 'nama'; }],
    [/^nama\s+(catin|mempelai|calon pengantin)\s+(perempuan|wanita)/i, () => { bagian = 'wanita'; return 'nama'; }],
    [/^(nama\s+)?panggilan/i, () => 'panggilan'], [/^anak\s*ke/i, () => 'ke'], [/^nama\s+ayah/i, () => 'ayah'], [/^nama\s+ibu/i, () => 'ibu'],
    [/^(tanggal|tgl)\s+akad(\s+nikah)?/i, () => { bagian = 'akad'; return 'tanggal'; }], [/^(tanggal|tgl)\s+resepsi/i, () => { bagian = 'resepsi'; return 'tanggal'; }],
    [/^(waktu|jam|pukul)/i, () => 'waktu'], [/^tempat(\s*\/\s*alamat)?/i, () => 'tempat'],
    [/^turut\s+mengundang[^:]*(laki|pria)[\w-]*/i, () => { bagian = 'pria'; return 'turut'; }], [/^turut\s+mengundang[^:]*(perempuan|wanita)/i, () => { bagian = 'wanita'; return 'turut'; }],
    [/^nama\s+pemesan/i, () => { bagian = 'pesan'; return 'nama'; }], [/^nomor[^:]*/i, () => 'telepon'], [/^alamat/i, () => 'alamat'], [/^kode[^:]*/i, () => 'kode'], [/^jumlah[^:]*/i, () => 'jumlah'],
  ];
  for (const asli of String(teks).slice(0, 10000).split(/\r?\n/)) {
    const b = asli.trim();
    if (!b) { if (akhir?.[1] !== 'turut') akhir = null; continue; }
    const r = aturan.find(([p]) => p.test(b));
    if (r) taruh(...(k => [bagian, k])(r[1]()), b.replace(r[0], '').replace(/^\s*:?\s*/, '').trim());
    else if (akhir) f[akhir[0]][akhir[1]] += (f[akhir[0]][akhir[1]] ? '\n' : '') + b;
  }
  const isi = kosong('', '');
  for (const [k, putra] of [['pria', 'Putra'], ['wanita', 'Putri']]) {
    const m = f[k], nama = kapital(m.nama || '');
    Object.assign(isi[k], { nama, panggilan: kapital(m.panggilan || nama.split(' ')[0]), urutan: KE[parseInt(m.ke)] ? `${putra} ${KE[parseInt(m.ke)]}` : '', ayah: orangTua(m.ayah, 'Bapak'), ibu: orangTua(m.ibu, 'Ibu') });
    isi.turut[k] = m.turut || '';
  }
  for (const [k, nama] of [['akad', 'Akad nikah'], ['resepsi', 'Resepsi']]) {
    const a = f[k], t = tanggal(a.tanggal || ''), [mulai, selesai] = jam(a.waktu || '');
    if (t || mulai) isi.acara.push({ nama, tanggal: t, mulai: mulai || '', selesai: selesai || '', tempat: rapiTempat(a.tempat) });
  }
  const tempat = f.resepsi.tempat || f.akad.tempat || '';
  isi.lokasi.alamat = rapiTempat(tempat).replace(/^rumah\s*,\s*/i, '');
  // Denah gambar yang sudah ada dibuat untuk perumahan ini.
  if (/new\s*land\s*cicada[sz]\s*2/i.test(tempat)) Object.assign(isi.lokasi, { denah: true, maps: CONTOH.lokasi.maps, kota: CONTOH.lokasi.kota, alamat: `${isi.lokasi.alamat}, Cicadas, Kec. Gunung Putri, Kabupaten Bogor 16964` });
  const pesanan = Object.fromEntries(['nama', 'telepon', 'alamat', 'kode', 'jumlah'].map(k => [k, f.pesan[k] || '']));
  return { isi, pesanan };
}
