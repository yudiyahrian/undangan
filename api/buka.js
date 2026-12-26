import { sql } from '../lib/db.js';
import { aman, badan, json, teks } from '../lib/http.js';

/* Dipanggil saat tamu menekan "Buka undangan", jadi pratinjau WhatsApp tidak ikut terhitung. */
export const POST = aman(async req => {
  const slug = teks((await badan(req))?.slug, 120);
  if (slug) await sql('update tamu set dibuka_pada = now() where slug = $1 and dibuka_pada is null', [slug]);
  return json({ ok: true });
});
