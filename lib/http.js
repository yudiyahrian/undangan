import { createHash } from 'node:crypto';
import { sql } from './db.js';

export const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });

/* Hanya menerima JSON: ini sekaligus menahan kiriman formulir dari situs lain. */
export async function badan(req) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return null;
  try { const b = await req.json(); return b && typeof b === 'object' ? b : null; } catch { return null; }
}

export const teks = (v, maks) => (typeof v === 'string' ? v : '').replace(/\u0000/g, '').trim().slice(0, maks);
export const bulat = (v, min, maks) => Math.max(min, Math.min(maks, Math.trunc(Number(v)) || min));

/* Mencatat lalu memeriksa batas. Alamat IP disimpan dalam bentuk hash. */
export async function terlaluSering(req, jenis, batas, menit) {
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'lokal';
  const asal = createHash('sha256').update(ip + process.env.DATABASE_URL).digest('hex').slice(0, 24);
  await sql(`delete from percobaan where waktu < now() - interval '1 day'`);
  await sql('insert into percobaan (jenis, asal) values ($1, $2)', [jenis, asal]);
  const [{ n }] = await sql(
    `select count(*)::int n from percobaan where jenis = $1 and asal = $2 and waktu > now() - make_interval(mins => $3)`,
    [jenis, asal, menit]);
  return n > batas;
}

export const aman = fn => async req => {
  try { return await fn(req); } catch (e) {
    console.error(e);
    return json({ galat: process.env.DATABASE_URL ? 'Server sedang bermasalah. Coba lagi sebentar.' : 'Database belum dihubungkan. Isi DATABASE_URL lebih dulu.' }, 500);
  }
};
