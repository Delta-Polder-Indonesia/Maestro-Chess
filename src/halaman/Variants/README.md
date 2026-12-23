# Variants — integrasi navigasi Maestro

Fitur ini memakai rak komponen, terjemahan, suara, dan pengaturan bersama Maestro. `Variants.jsx` memuat shell secara dinamis tanpa SSR; `LayarMaestro.jsx` merender layar dari lokasi yang diterima, bukan memasang router kedua.

## Lokasi dan history

- `src/modul/sesi/ruteVarian.js` adalah API murni untuk parser, normalisasi, tautan hash, dan kepemilikan History API. `links.ts` meneruskan API itu dan menyimpan pembuat URL permainan/resume.
- `AreaKerja` adalah satu-satunya pemilik listener `popstate`/`hashchange` dan penulis hash saat Variants berada di workspace. Shell hanya mendengar browser bila dipakai mandiri.
- `lokasiVarian` opsional disimpan per tab dalam envelope sesi v1 yang sudah ada. Deep-link yang sah mengalahkan lokasi tersimpan; tab lama tanpa field tetap valid. Kartu dan riwayat Variants membuka hub secara eksplisit; kembali dari Pengaturan/Database lewat Papan memulihkan lokasi tab tanpa membongkar panel.
- `#/variants` adalah hub kanonis; `/` adalah alias internal. Setup memakai `#/variants/:id`, permainan `#/variants/:id/play`, dan tinjauan `#/review/:id` (atau `#/review` untuk fallback). ID didekode tepat sekali. Query `vs`, `bot`, `color`, `tc`, `flip`, `resume`, dan `game` tetap didukung.
- Navigasi pengguna memakai `push`; pergantian tab, pemulihan, parent, redirect `?game`, dan pembaruan `resume`/warna memakai `replace`. Tautan tetap dapat dibuka dengan modifier/klik tengah. History mempertahankan state Next, pathname, search, dan base path; pemilik tab disimpan di `maestroVariants.tabId`. Bila pemilik ditutup, entri lama kembali ke hub tab aktif, bukan menghidupkan tab tertutup.

## Batas integrasi

- Gear di layar permainan membuka `TAMPILAN_ANALISA.PENGATURAN`. Tombol bantuan terpisah membuka Sheet bantuan hanya saat melawan bot; mode dua pemain tidak menampilkan bantuan bot. Escape pada Sheet tidak meninggalkan Variants, dan fokus kembali ke tombol bantuan.
- Keyboard dan audio hanya aktif pada panel yang terlihat. Panel tersembunyi tetap terpasang agar partai, engine, dan jam tidak dibuat ulang saat berpindah layar.
- Slot partai berjalan tetap `oc-live-variant-${scope}` di `sessionStorage`; partai tersimpan tetap memakai database native `maestro_chess_database_v1` dan alur migrasi opt-in yang sudah ada. Aturan, FEN, papan, dan replay varian tidak dimiliki oleh lapisan navigasi.

Jalankan `npm test`, lint, typecheck, build, `test:build`, dan `test:vercel` seperti pada README utama. Tes navigasi khusus: `node --test tests/variants-navigasi.test.mjs tests/variants-p1.test.mjs tests/analisa-riwayat-navigasi.test.mjs`.
