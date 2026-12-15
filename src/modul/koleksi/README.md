# Modul koleksi

Modul domain bersama untuk Akun, Database, Impor, Wawasan dan Deteksi Engine:

- `index.js`: daftar akun dan pesan status penyimpanan.
- `database.js`: fasad 18 ekspor repository, dengan API yang sama seperti `Analisa/basisData.js`.
- `koordinasi.js`: lock, operasi, generasi dan jurnal penghapusan akun.
- `pemulihan.js`: status, percobaan ulang dan gerbang mutasi pemulihan.
- `tanggal.js`: parser dan perbaikan tanggal PGN lama; `hook.js`: hook akun dan koleksi bersama.
- `repository/`: skema IndexedDB, fallback, pemulihan, CRUD, statistik dan bus revisi privat. Koneksi, cache fallback, pendengar dan lock tetap satu instance untuk impor normal; path lama Analisa menjadi adaptor langsung.

Daftar akun memakai fasad preferensi sesi dan kunci lama. Snapshot dan kunci lama, skema, transaksi, jurnal penghapusan serta perlindungan mutasi saat pemulihan tertunda dipertahankan. Ekspor 18 nama fasad database tetap sama; API internal tidak ditambahkan ke fasad publik. Modul cache anti-cheat berbagi koordinasi penghapusan melalui `src/modul/analisis/cacheRiwayat.js`.

Tes otomatis menggunakan mock dan fake IndexedDB, termasuk simulasi instance terpisah, bukan dua tab browser sungguhan. Uji browser, IndexedDB, storage, jaringan, kuota dan lintas tab nyata tetap diperlukan.
