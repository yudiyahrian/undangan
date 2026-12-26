import { akses, boleh } from '../lib/auth.js';
import { sql } from '../lib/db.js';
import { aman, json } from '../lib/http.js';

const TIPE = ['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4'];
const MAKS = 4 * 1024 * 1024; // batas badan permintaan Vercel 4,5 MB

/* Isi berkas tidak pernah berubah untuk id yang sama, jadi aman disimpan lama di CDN. */
export const GET = aman(async req => {
  const id = new URL(req.url).searchParams.get('id') || '';
  const [b] = /^[0-9a-f-]{36}$/.test(id) ? await sql('select tipe, data from berkas where id = $1', [id]) : [];
  if (!b) return json({ galat: 'Berkas tidak ada.' }, 404);
  const kepala = { 'Content-Type': b.tipe, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', 'X-Content-Type-Options': 'nosniff' };
  // Safari hanya mau memutar lagu dari server yang melayani permintaan sebagian (Range).
  const m = req.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/), n = b.data.length;
  if (!m) return new Response(b.data, { headers: kepala });
  const dari = Number(m[1]), ke = Math.min(m[2] ? Number(m[2]) : n - 1, n - 1);
  if (dari > ke) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(b.data.subarray(dari, ke + 1), { status: 206, headers: { ...kepala, 'Content-Range': `bytes ${dari}-${ke}/${n}` } });
});

export const POST = aman(async req => {
  const u = Number(new URL(req.url).searchParams.get('u')) | 0;
  if (!boleh(await akses(req), u)) return json({ galat: 'Sesi habis. Masuk lagi.' }, 401);
  const tipe = req.headers.get('content-type') || '';
  if (!TIPE.includes(tipe)) return json({ galat: 'Pakai foto JPG, PNG, atau WebP, atau musik MP3.' }, 400);
  const data = Buffer.from(await req.arrayBuffer());
  if (!data.length || data.length > MAKS) return json({ galat: 'Ukuran berkas maksimal 4 MB.' }, 400);
  const [b] = await sql('insert into berkas (undangan_id, tipe, data) select id, $2, $3 from undangan where id = $1 returning id', [u, tipe, data]);
  return b ? json({ url: `/api/berkas?id=${b.id}` }) : json({ galat: 'Undangan tidak ada.' }, 404);
});
