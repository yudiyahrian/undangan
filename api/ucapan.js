import { sql } from '../lib/db.js';
import { aman, badan, bulat, json, teks, terlaluSering } from '../lib/http.js';

const HALAMAN = 8;
const KOLOM = 'id, nama, hadir, pesan, dibuat';

/* Daftar ucapan yang tampil di undangan. ?sebelum=<id> untuk memuat berikutnya. */
export const GET = aman(async req => {
  const q = new URL(req.url).searchParams;
  const sebelum = bulat(q.get('sebelum') || 2147483647, 1, 2147483647);
  const r = await sql(
    `select ${KOLOM} from ucapan where undangan_id = (select n.id from undangan n where n.slug = $3 and n.terbit
         and (n.isi->>'privat' is distinct from 'true' or exists (select 1 from tamu t where t.undangan_id = n.id and t.slug = $4)))
       and not sembunyi and pesan <> '' and id < $1 order by id desc limit $2`, [sebelum, HALAMAN + 1, q.get('u') || '', q.get('to') || '']);
  return json({ ucapan: r.slice(0, HALAMAN), lagi: r.length > HALAMAN });
});

export const POST = aman(async req => {
  const b = await badan(req);
  if (!b) return json({ galat: 'Kiriman tidak terbaca.' }, 400);
  if (b.situs) return json({ ok: true }); // kolom jebakan, hanya terisi oleh bot
  const nama = teks(b.nama, 80), pesan = teks(b.pesan, 600);
  if (!nama) return json({ galat: 'Isi nama Anda lebih dulu.' }, 400);
  if (typeof b.hadir !== 'boolean') return json({ galat: 'Pilih hadir atau belum bisa hadir.' }, 400);
  const [und] = await sql(`select id, terbit, isi->>'privat' = 'true' privat from undangan where slug = $1`, [teks(b.u, 60)]);
  if (!und?.terbit) return json({ galat: 'Undangan ini belum terbit, jadi konfirmasi belum disimpan.' }, 400);
  // Longgar karena satu IP operator seluler bisa dipakai banyak tamu.
  if (await terlaluSering(req, 'ucapan', 20, 10)) return json({ galat: 'Terlalu banyak kiriman. Coba lagi 10 menit lagi.' }, 429);

  const [tamu] = b.slug ? await sql('select id, kuota from tamu where slug = $1 and undangan_id = $2', [teks(b.slug, 120), und.id]) : [];
  if (und.privat && !tamu) return json({ galat: 'Buka undangan lewat tautan pribadi Anda untuk mengirim konfirmasi.' }, 403);
  const jumlah = b.hadir ? bulat(b.jumlah, 1, tamu?.kuota ?? 4) : 0;
  const [u] = await sql(
    `insert into ucapan (tamu_id, nama, hadir, jumlah, pesan, undangan_id) values ($1, $2, $3, $4, $5, $6)
     on conflict (tamu_id) do update set nama = excluded.nama, hadir = excluded.hadir, jumlah = excluded.jumlah, pesan = excluded.pesan
     returning ${KOLOM}`, [tamu?.id ?? null, nama, b.hadir, jumlah, pesan, und.id]);
  return json({ ok: true, ucapan: u });
});
