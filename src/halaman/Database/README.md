# Database permainan

`Database.jsx` adalah entry layar yang dimuat lazy oleh area kerja Analisa. Tabel, dialog, format dan ikon khusus berada di `komponen/`; path lama tetap adaptor. Cache ringkasan, tabel, rekap dan pilihan tampilan tetap satu sumber dalam entry.

Repository, daftar akun, transaksi, revisi, migrasi, fallback dan koordinasi memakai fasad `src/modul/koleksi/`; status pemulihan bersama berada di `src/components/koleksi/`. Path lama Analisa tetap adaptor langsung. Tidak ada perubahan skema atau kontrak 18 ekspor fasad database.

Tes database, navigasi, tab dan aksesibilitas memakai mock dan fake IndexedDB. Pengujian browser, IndexedDB, storage lintas tab dan operasi pengguna nyata masih diperlukan, terutama hapus, ekspor, fallback dan data lama.


## Footer ringkasan pada layar sempit

Footer `komponen/tabelRingkasan.jsx` memisahkan jumlah partai dan ringkasan hasil
dari pagination. Pada HP, jumlah partai berada di baris sendiri, ringkasan hasil
boleh membungkus antaritem (bukan memecah label), lalu nomor halaman berada di
atas dua tombol sejajar. Pada layar lebar (`xl`) statistik dan pagination dapat
berdampingan kembali. Kueri, state filter, ukuran halaman, dan callback tabel
tidak berubah.


## Jelajahi pada HP

Header Jelajahi menempatkan tombol kembali dan nama koleksi di kiri, dengan
pemilih koleksi di kanan. Toolbar mendukung bagian `koleksi` dan `filter` agar
kontrol tidak diduplikasi: filter Hasil/Waktu berada pada baris tersendiri selebar
konten sebelum tab, dalam dua kolom pada HP dan tetap ringkas pada desktop. Tab Partai/Pemain/Event berbagi lebar pada HP. Wadah tabel
sejajar dengan konten (tanpa margin negatif); kolom yang tidak muat dapat
dijangkau melalui scroll horizontal di dalam wadah. Baris tabel Partai tidak
dipaksa meregang untuk memenuhi seluruh tinggi panel. Pagination memisahkan
informasi halaman, nomor halaman, dan dua tombol arah pada HP; layar lebar
tetap memakai susunan ringkas. State, kueri, sorting, dan callback tetap pada
pemilik sebelumnya.
