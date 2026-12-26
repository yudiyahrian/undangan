# Undangan pernikahan digital

CMS undangan untuk banyak pasangan. Satu panel admin (`/admin`, cukup password), setiap undangan punya alamat sendiri seperti `/bayu-puput`, dan setiap tamu punya tautan pribadi.

## Memasang di Vercel dan Neon

1. Buat project di [neon.tech](https://neon.tech), lalu salin **Pooled connection string**. Region Singapura paling dekat dari Indonesia.
2. Import repositori ini di Vercel (framework: Other, tanpa build command).
3. Isi Environment Variables: `DATABASE_URL` dari langkah 1, dan `ADMIN_PASSWORD` minimal 8 karakter.
4. Deploy, lalu buka `/admin`. Tabel database dibuat sendiri saat pertama dipakai.

Functions berjalan di Singapura (`sin1`, diatur di `vercel.json`), jadi pilih region Singapura juga di Neon.

## Menjalankan di komputer sendiri

    cp .env.example .env   # isi kedua nilainya
    npm install
    npm run dev            # http://localhost:3000

Perlu Node 22 atau lebih baru.

## Cara pakai

1. **Undangan baru**: tempel formulir pemesanan dari klien, atau isi dua nama panggilan. Undangan mulai sebagai draf.
2. **Isi undangan**: tema warna, mempelai, acara, lokasi, cerita, galeri, rekening, alamat kado, musik, pesan WhatsApp.
3. **Terbitkan**.
4. **Tamu**: isi satu per satu, pilih dari kontak HP (Chrome Android), atau tempel daftar nama. Lalu tekan "Kirim WhatsApp" pada setiap tamu.
5. **Kehadiran dan ucapan**: lihat jawaban, sembunyikan ucapan, unduh untuk Excel.

## Panel klien

Di tab **Klien**, buat password lalu kirim tautan `/admin?klien=bayu-puput` ke klien. Mereka hanya bisa mengelola undangannya sendiri: isi, tamu, ucapan, musik. Menerbitkan, mengganti alamat, dan menghapus tetap khusus admin.

## Privasi

Undangan baru bersifat **privat**: hanya terbuka lewat tautan pribadi tamu. Bila mode ini dimatikan, siapa pun bisa membuka, dan `/bayu-puput?to=Lilis+Maryati+%26+Suami` juga berlaku.

Siapa pun yang memegang tautan pribadi bisa membukanya, jadi tamu masih bisa meneruskan tautannya ke orang lain.

## Catatan

- Halaman `/` adalah undangan contoh dengan data fiktif (`lib/isi.js`).
- Foto (dikecilkan ke 1500 px) dan musik disimpan di Neon. Pantau pemakaian penyimpanan bila undangannya sudah banyak.
- Mengganti `ADMIN_PASSWORD` mengeluarkan semua sesi admin.
