# Deteksi Engine

`DeteksiEngine.jsx` adalah entry layar analisis riwayat yang dimuat lazy oleh area kerja Analisa. Props `onBukaAkun`, `akunTab`, dan `aktif` menjaga integrasi tab. Dua kartu khusus berada di `komponen/`; path lama di `Analisa/komponen/nav/` merupakan adaptor langsung ke implementasi yang sama.

Membuka layar tidak memulai analisis. Panel berbagi engine dengan papan: pencarian yang berjalan dibatalkan ketika panel tersembunyi; penggantian engine atau akun dan penghapusan akun juga mempertahankan penanganan yang telah ada. Hasil merupakan sinyal untuk ditinjau, **bukan bukti kecurangan**; penjelasan dan sanggahan pada antarmuka tetap penting.

Data dan koordinasi memakai fasad `src/modul/koleksi/`; analisis riwayat berada di `logika/`, dengan adaptor path lama. Cache bersama penghapusan akun berada di `src/modul/analisis/cacheRiwayat.js`. Parser engine dan laporan masih memakai dependensi Analisa; migrasi engine bukan cakupan penataan Akun / Database ini.

Tes UI, batas modul, tab, fase dan anti-cheat memakai mock pada sebagian integrasi. Pengujian browser, engine aktual, jaringan, storage dan aksesibilitas visual tetap diperlukan.
