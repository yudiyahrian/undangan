/* Server lokal yang meniru Vercel. Hanya untuk pengembangan. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TIPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const API = ['halaman', 'ucapan', 'buka', 'admin', 'berkas'];
const port = process.env.PORT || 3000;

createServer(async (q, s) => {
  const url = new URL(q.url, `http://localhost:${port}`);
  try {
    const slug = url.pathname.match(/^\/([a-zA-Z0-9-]+)\/?$/)?.[1];
    if (slug && slug !== 'admin') { url.pathname = '/'; url.searchParams.set('u', slug); }
    const nama = url.pathname === '/' ? 'halaman' : url.pathname.match(/^\/api\/(\w+)$/)?.[1];
    if (API.includes(nama)) {
      const fn = (await import(`./api/${nama}.js`))[q.method];
      if (!fn) return s.writeHead(405).end();
      const isi = []; for await (const c of q) isi.push(c);
      const r = await fn(new Request(url, { method: q.method, headers: q.headers, body: q.method === 'GET' ? undefined : Buffer.concat(isi) }));
      return s.writeHead(r.status, Object.fromEntries(r.headers)).end(Buffer.from(await r.arrayBuffer()));
    }
    const berkas = normalize(decodeURIComponent(url.pathname)) + (extname(url.pathname) ? '' : '.html');
    s.writeHead(200, { 'Content-Type': TIPE[extname(berkas)] || 'application/octet-stream' }).end(await readFile(join(import.meta.dirname, 'public', berkas)));
  } catch (e) { if (e.code !== 'ENOENT') console.error(e); s.writeHead(e.code === 'ENOENT' ? 404 : 500).end(); }
}).listen(port, '127.0.0.1', () => console.log(`Undangan: http://localhost:${port}\nAdmin:    http://localhost:${port}/admin`));
