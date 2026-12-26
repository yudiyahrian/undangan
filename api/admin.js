import { randomInt } from 'node:crypto';
import { akses, boleh, cocok, cocokSandi, hashSandi, keluar, masuk, passwordSiap, sandiBaru } from '../lib/auth.js';
import { bacaFormulir } from '../lib/formulir.js';
import { sql } from '../lib/db.js';
import { aman, badan, bulat, json, teks, terlaluSering } from '../lib/http.js';
import { kosong, kurang, rapikan } from '../lib/isi.js';
import { daftarTema, kunciTema } from '../lib/tema.js';

const MAKS_ID = 2147483647;
const id = v => bulat(v, 0, MAKS_ID);
const galat = (pesan, status = 400) => json({ galat: pesan }, status);
const nomorWa = v => { const n = teks(v, 30).replace(/\D/g, ''); return n.startsWith('0') ? '62' + n.slice(1) : n.startsWith('8') ? '62' + n : n; };
const jadiSlug = (t, cadangan = '') =>
  t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50).replace(/^-+|-+$/g, '') || cadangan;
const acak = n => Array.from({ length: n }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('');
const slugSah = s => /^[a-z0-9][a-z0-9-]{2,59}$/.test(s) && !['admin', 'api'].includes(s);
const bentrok = e => { if (e.code === '23505') return galat('Alamat itu sudah dipakai undangan lain.'); throw e; };

const daftar = async () => ({
  undangan: await sql(`select u.id, u.slug, u.terbit, u.isi->'pria'->>'panggilan' pria, u.isi->'wanita'->>'panggilan' wanita,
      (select min(nullif(a->>'tanggal', '')) from jsonb_array_elements(u.isi->'acara') a) tanggal,
      (select count(*)::int from tamu where undangan_id = u.id) tamu,
      (select coalesce(sum(jumlah), 0)::int from ucapan where undangan_id = u.id) hadir
    from undangan u order by u.id desc`),
});
const rinci = async (u, admin) => {
  const [[undangan], tamu, ucapan] = await Promise.all([
    sql(`select id, slug, terbit, isi, pesanan, sandi <> '' ada_sandi from undangan where id = $1`, [u]),
    sql(`select t.id, t.slug, t.nama, t.kelompok, t.wa, t.kuota, t.dibuka_pada, u.hadir, u.jumlah
         from tamu t left join ucapan u on u.tamu_id = t.id where t.undangan_id = $1 order by t.id desc`, [u]),
    sql('select id, tamu_id, nama, hadir, jumlah, pesan, sembunyi, dibuat from ucapan where undangan_id = $1 order by id desc', [u]),
  ]);
  if (!undangan) return galat('Undangan tidak ada.', 404);
  undangan.isi = rapikan(undangan.isi);
  undangan.isi.tema = kunciTema(undangan.isi.tema);
  if (!admin) { delete undangan.pesanan; delete undangan.ada_sandi; }
  return json({ admin, undangan, tamu, ucapan, tema: daftarTema(), kurang: kurang(undangan.isi) });
};

/* Setiap perintah menerima u (id undangan) dan hanya menyentuh data undangan itu. */
const aksi = {
  async buatUndangan(_, b) {
    const f = b.formulir ? bacaFormulir(teks(b.formulir, 8000)) : { isi: kosong(teks(b.pria, 40), teks(b.wanita, 40)), pesanan: {} };
    const pria = f.isi.pria.panggilan, wanita = f.isi.wanita.panggilan;
    if (!pria || !wanita) return galat(b.formulir ? 'Nama catin laki dan perempuan tidak ditemukan di formulir.' : 'Isi nama panggilan kedua mempelai.');
    const dasar = jadiSlug(`${pria} ${wanita}`, 'undangan');
    const isi = JSON.stringify(f.isi);
    let slug = dasar;
    for (let i = 0; i < 5; i++) {
      const [r] = await sql('insert into undangan (slug, isi, pesanan) values ($1, $2, $3) on conflict (slug) do nothing returning id', [slug, isi, JSON.stringify(f.pesanan)]);
      if (r) return json({ id: r.id, ...await daftar() });
      slug = `${dasar}-${acak(5)}`;
    }
    return galat('Undangan belum berhasil dibuat. Coba lagi.');
  },
  async hapusUndangan(u) { await sql('delete from undangan where id = $1', [u]); return json(await daftar()); },
  /* Password hanya ditampilkan sekali. Yang disimpan cuma hash-nya. */
  async sandiKlien(u) {
    const sandi = sandiBaru();
    await sql('update undangan set sandi = $2 where id = $1', [u, hashSandi(sandi)]);
    return json({ sandi });
  },
  async cabutSandi(u) { await sql(`update undangan set sandi = '' where id = $1`, [u]); },
  async simpanPesanan(u, b) {
    const p = Object.fromEntries(['nama', 'telepon', 'alamat', 'kode', 'jumlah'].map(k => [k, teks(b.pesanan?.[k], 300)]));
    await sql('update undangan set pesanan = $2 where id = $1', [u, JSON.stringify(p)]);
  },
  async simpanIsi(u, b, admin) {
    const [lama] = await sql('select terbit, slug from undangan where id = $1', [u]);
    // Alamat undangan hanya boleh diganti admin.
    const isi = rapikan(b.isi); isi.tema = kunciTema(isi.tema);
    const slug = admin ? teks(b.slug, 60).toLowerCase() : lama?.slug || '';
    if (!slugSah(slug)) return galat('Alamat undangan minimal 3 karakter: huruf kecil, angka, dan tanda hubung.');
    const k = kurang(isi);
    if (lama?.terbit && k.length) return galat(`Undangan sudah terbit, jadi ini tidak boleh kosong: ${k.join(', ')}.`);
    const teksIsi = JSON.stringify(isi);
    try { await sql('update undangan set isi = $2, slug = $3 where id = $1', [u, teksIsi, slug]); } catch (e) { return bentrok(e); }
    // Buang foto yang sudah diganti. Yang baru diunggah dibiarkan, mungkin belum disimpan di tab lain.
    await sql(`delete from berkas where undangan_id = $1 and dibuat < now() - interval '1 day' and position(id::text in $2) = 0`, [u, teksIsi]);
  },
  async terbitkan(u, b) {
    if (b.terbit) {
      const [r] = await sql('select isi from undangan where id = $1', [u]), k = r ? kurang(rapikan(r.isi)) : [];
      if (k.length) return galat(`Belum bisa terbit. Lengkapi dulu: ${k.join(', ')}.`);
    }
    await sql('update undangan set terbit = $2 where id = $1', [u, !!b.terbit]);
  },
  async tambah(u, b) {
    const baris = (Array.isArray(b.daftar) ? b.daftar : []).slice(0, 1000)
      .map(t => ({ nama: teks(t?.nama, 80), wa: nomorWa(t?.wa), kelompok: teks(t?.kelompok, 40) })).filter(t => t.nama);
    if (!baris.length) return galat('Tulis minimal satu nama tamu.');
    await sql(`insert into tamu (undangan_id, slug, nama, wa, kelompok, kuota)
      select $1::int, x.*, $6::int from unnest($2::text[], $3::text[], $4::text[], $5::text[]) x`,
      [u, baris.map(t => `${jadiSlug(t.nama, 'tamu')}-${acak(8)}`), ...['nama', 'wa', 'kelompok'].map(k => baris.map(t => t[k])), bulat(b.kuota, 1, 20)]);
  },
  async ubah(u, b) {
    if (!teks(b.nama, 80)) return galat('Nama tamu tidak boleh kosong.');
    await sql('update tamu set nama = $3, wa = $4, kelompok = $5, kuota = $6 where id = $1 and undangan_id = $2',
      [id(b.id), u, teks(b.nama, 80), nomorWa(b.wa), teks(b.kelompok, 40), bulat(b.kuota, 1, 20)]);
  },
  async hapusTamu(u, b) { await sql('delete from tamu where id = $1 and undangan_id = $2', [id(b.id), u]); },
  async sembunyikan(u, b) { await sql('update ucapan set sembunyi = $3 where id = $1 and undangan_id = $2', [id(b.id), u, !!b.sembunyi]); },
  async hapusUcapan(u, b) { await sql('delete from ucapan where id = $1 and undangan_id = $2', [id(b.id), u]); },
};

const KHUSUS_ADMIN = ['buatUndangan', 'hapusUndangan', 'terbitkan', 'sandiKlien', 'cabutSandi', 'simpanPesanan'];

export const GET = aman(async req => {
  const a = await akses(req);
  if (!a) return galat('Masuk dulu.', 401);
  if (!a.admin) return rinci(a.u, false);
  const u = new URL(req.url).searchParams.get('u');
  return u ? rinci(id(u), true) : json(await daftar());
});

export const POST = aman(async req => {
  const b = await badan(req);
  if (!b) return galat('Kiriman tidak terbaca.');
  if (b.aksi === 'masuk') {
    const klien = teks(b.klien, 60).toLowerCase();
    if (klien) {
      if (await terlaluSering(req, 'masuk', 10, 15)) return galat('Terlalu banyak percobaan. Coba lagi 15 menit lagi.', 429);
      const [u] = await sql('select id, sandi from undangan where slug = $1', [klien]);
      return u && cocokSandi(teks(b.password, 100), u.sandi) ? json({ ok: true }, 200, { 'Set-Cookie': masuk(req, u.id, u.sandi) }) : galat('Password salah.', 401);
    }
    if (!passwordSiap()) return galat('ADMIN_PASSWORD belum diisi atau kurang dari 8 karakter.', 500);
    if (await terlaluSering(req, 'masuk', 10, 15)) return galat('Terlalu banyak percobaan. Coba lagi 15 menit lagi.', 429);
    return cocok(b.password) ? json({ ok: true }, 200, { 'Set-Cookie': masuk(req, 'admin', process.env.ADMIN_PASSWORD) }) : galat('Password salah.', 401);
  }
  if (b.aksi === 'keluar') return json({ ok: true }, 200, { 'Set-Cookie': keluar(req) });
  const a = await akses(req);
  if (!a) return galat('Sesi habis. Masuk lagi.', 401);
  if (!Object.hasOwn(aksi, b.aksi)) return galat('Perintah tidak dikenal.');
  const u = id(b.u);
  if (!boleh(a, u) || (!a.admin && KHUSUS_ADMIN.includes(b.aksi))) return galat('Anda tidak punya akses untuk ini.', 403);
  return await aksi[b.aksi](u, b, a.admin) ?? rinci(u, a.admin);
});
