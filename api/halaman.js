import { akses, boleh } from '../lib/auth.js';
import { sql } from '../lib/db.js';
import { halaman, kabar } from '../lib/halaman.js';
import { CONTOH, rapikan } from '../lib/isi.js';

const kirim = (html, status = 200) => new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } });

/* "/" menampilkan undangan contoh, "/<slug>" menampilkan undangan dari database. */
export async function GET(req) {
  const url = new URL(req.url), slug = (url.searchParams.get('u') || '').toLowerCase(), to = (url.searchParams.get('to') || '').trim().slice(0, 120);
  // ?tema= untuk mencoba warna: di undangan contoh oleh siapa saja, di undangan sungguhan hanya oleh pengelola.
  const coba = url.searchParams.get('tema');
  if (!slug) return kirim(halaman({ isi: coba ? { ...CONTOH, tema: coba } : CONTOH, nama: to.slice(0, 80), asal: url.origin }));
  try {
    const [[und], [tamu]] = await Promise.all([
      sql('select id, terbit, isi from undangan where slug = $1', [slug]),
      sql(`select t.undangan_id, t.slug, t.nama, t.kuota, u.hadir, u.jumlah, u.pesan
           from tamu t left join ucapan u on u.tamu_id = t.id where t.slug = $1`, [to]),
    ]);
    const pengelola = und && (!und.terbit || !tamu) && boleh(await akses(req), und.id);
    if (!und || (!und.terbit && !pengelola)) return kirim(kabar('Undangan tidak ditemukan', 'Periksa lagi tautan yang Anda terima, atau tanyakan kepada pengirimnya.'), 404);
    const t = tamu?.undangan_id === und.id ? tamu : null;
    const isi = rapikan(und.isi);
    if (coba && pengelola) isi.tema = coba;
    if (isi.privat && !t && !pengelola) return kirim(kabar('Undangan ini khusus untuk tamu undangan', 'Buka lewat tautan pribadi yang dikirimkan kepada Anda. Bila tautannya tidak berfungsi, mintalah yang baru kepada mempelai.'), 403);
    // Tautan pribadi yang tamunya sudah dihapus jangan menampilkan kode mentah.
    const nama = t?.nama ?? (/^[a-z0-9-]+-[a-z0-9]{8}$/.test(to) ? '' : to.slice(0, 80));
    return kirim(halaman({ isi, slug, draf: !und.terbit, tamu: t, nama, asal: url.origin }));
  } catch (e) {
    console.error(e);
    return kirim(kabar('Undangan sedang tidak bisa dimuat', 'Tunggu sebentar, lalu muat ulang halaman ini.'), 503);
  }
}
