# Deteksi Engine

`DeteksiEngine.jsx` adalah entry layar analisis riwayat yang dimuat lazy oleh area kerja Analisa. Props `onBukaAkun`, `akunTab`, dan `aktif` menjaga integrasi tab. Dua kartu khusus berada di `komponen/`; path lama di `Analisa/komponen/nav/` merupakan adaptor langsung ke implementasi yang sama.

Membuka layar tidak memulai analisis. Panel berbagi engine dengan papan: pencarian yang berjalan dibatalkan ketika panel tersembunyi; penggantian engine atau akun dan penghapusan akun juga mempertahankan penanganan yang telah ada. Hasil merupakan sinyal untuk ditinjau, **bukan bukti kecurangan**; penjelasan dan sanggahan pada antarmuka tetap penting.

Akun, koordinasi operasi/penghapusan, database, analisis riwayat dan cache, laporan, panel dan gambar masih menggunakan dependensi warisan Analisa. Modul analisis/sesi dipakai melalui fasad yang ada. Pemindahan logika, cache, data atau engine memerlukan audit tersendiri; tahap ini hanya mengelompokkan layar dan dua kartu.

Tes UI, batas modul, tab, fase dan anti-cheat memakai mock pada sebagian integrasi. Pengujian browser, engine aktual, jaringan, storage dan aksesibilitas visual tetap diperlukan.
