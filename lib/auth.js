import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { sql } from './db.js';

/* Dua peran: 'admin' (ADMIN_PASSWORD) dan klien (password per undangan, hanya untuk undangannya sendiri). */
const UMUR = 7 * 24 * 3600;
/* Password ikut jadi kunci sesi: mengganti password menggugurkan semua sesi lamanya. */
const tanda = (isi, rahasia) => createHmac('sha256', `${process.env.DATABASE_URL}|${rahasia}`).update(isi).digest('hex');
const sama = (a, b) => { const h = s => createHash('sha256').update(String(s)).digest(); return timingSafeEqual(h(a), h(b)); };
const kuki = (req, nilai, umur) =>
  `sesi=${nilai}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${umur}${new URL(req.url).hostname === 'localhost' ? '' : '; Secure'}`;

export const passwordSiap = () => (process.env.ADMIN_PASSWORD || '').length >= 8;
export const cocok = p => passwordSiap() && sama(p, process.env.ADMIN_PASSWORD);

export const sandiBaru = () => Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('');
export const hashSandi = (p, garam = randomBytes(16).toString('hex')) => `${garam}:${scryptSync(p, garam, 32).toString('hex')}`;
export const cocokSandi = (p, simpanan) => !!simpanan && sama(hashSandi(p, simpanan.split(':')[0]), simpanan);

export const masuk = (req, peran, rahasia) => { const isi = `${Math.floor(Date.now() / 1000) + UMUR}.${peran}`; return kuki(req, `${isi}.${tanda(isi, rahasia)}`, UMUR); };
export const keluar = req => kuki(req, '', 0);

/* { admin: true }, { admin: false, u: <id undangan> }, atau null. */
export async function akses(req) {
  const [habis, peran, t] = (req.headers.get('cookie')?.match(/(?:^|;\s*)sesi=([^;]+)/)?.[1] || '').split('.');
  if (!t || !(Number(habis) > Date.now() / 1000)) return null;
  const sah = rahasia => sama(t, tanda(`${habis}.${peran}`, rahasia));
  if (peran === 'admin') return passwordSiap() && sah(process.env.ADMIN_PASSWORD) ? { admin: true } : null;
  const [u] = /^\d{1,9}$/.test(peran) ? await sql('select id, sandi from undangan where id = $1', [peran]) : [];
  return u?.sandi && sah(u.sandi) ? { admin: false, u: u.id } : null;
}
export const boleh = (a, u) => !!a && (a.admin || a.u === u);
