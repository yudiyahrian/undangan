import pg from 'pg';

const SKEMA = `
create table if not exists undangan (
  id serial primary key,
  slug text not null unique,
  isi jsonb not null,
  pesanan jsonb not null default '{}',
  sandi text not null default '',
  terbit boolean not null default false,
  dibuat timestamptz not null default now()
);
create table if not exists tamu (
  id serial primary key,
  undangan_id int not null references undangan(id) on delete cascade,
  slug text not null unique,
  nama text not null,
  kelompok text not null default '',
  wa text not null default '',
  kuota int not null default 2,
  dibuka_pada timestamptz,
  dibuat timestamptz not null default now()
);
create table if not exists ucapan (
  id serial primary key,
  undangan_id int not null references undangan(id) on delete cascade,
  tamu_id int unique references tamu(id) on delete set null,
  nama text not null,
  hadir boolean not null,
  jumlah int not null default 0,
  pesan text not null default '',
  sembunyi boolean not null default false,
  dibuat timestamptz not null default now()
);
create table if not exists berkas (
  id uuid primary key default gen_random_uuid(),
  undangan_id int not null references undangan(id) on delete cascade,
  tipe text not null,
  data bytea not null,
  dibuat timestamptz not null default now()
);
create index if not exists tamu_undangan_idx on tamu (undangan_id);
create index if not exists ucapan_undangan_idx on ucapan (undangan_id, id);
create table if not exists percobaan (jenis text not null, asal text not null, waktu timestamptz not null default now());
create index if not exists percobaan_idx on percobaan (jenis, asal, waktu);
`;

let pool;
const kolam = () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL belum diisi');
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 });
    pool.on('error', e => console.error('Koneksi database terputus:', e.message));
  }
  return pool;
};

/* Tabel dibuat sendiri saat pertama dipakai, jadi tidak perlu langkah migrasi. */
export async function sql(teks, nilai = []) {
  try {
    return (await kolam().query(teks, nilai)).rows;
  } catch (e) {
    if (e.code !== '42P01') throw e;
    // Kunci ini mencegah dua permintaan pertama membuat tabel bersamaan.
    await kolam().query(`begin; select pg_advisory_xact_lock(812027); ${SKEMA} commit;`);
    return (await kolam().query(teks, nilai)).rows;
  }
}
