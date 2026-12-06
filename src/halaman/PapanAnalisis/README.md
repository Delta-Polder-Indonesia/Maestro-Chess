# Papan Analisis

Fitur Papan Analisis dibuka dari beranda Papan dan memakai papan interaktif,
preferensi papan, aturan chess.js, serta dialog promosi yang sudah ada. Setiap
tab memiliki jalur langkah sementara: navigasi memilih posisi sebelumnya dan
langkah baru dari tengah mengganti kelanjutan. Posisi dan langkah tidak disimpan
setelah halaman dimuat ulang.

Panel kanan menampilkan susunan Analisis, Database, Anotasi, Info, notasi dan
navigasi. Info menunjukkan FEN dan PGN posisi saat ini. Panel Engine, Report,
Log, Database dan Anotasi secara eksplisit belum terhubung; tidak ada evaluasi,
statistik atau data contoh yang ditampilkan sebagai hasil nyata.

Ukuran papan mengikuti wadah melalui hook bersama dengan Teka-Teki, termasuk
batas tinggi dan lebar. Papan Analisis mengizinkan ukuran di bawah 320 piksel
untuk layar sempit; batas minimum Teka-Teki tetap 320 piksel. Report Analisa
masih memakai perhitungan ukurannya sendiri dan belum dimigrasikan ke hook ini.

Panel kanan mengikuti susunan visual referensi en-croissant: tab utama,
subtab vertikal, panel notasi, navigasi dan tampilan editor FEN. Tombol untuk
engine, report, log, database, anotasi, dan penyusunan posisi belum terhubung;
kontrol yang belum tersedia dinonaktifkan. Data report tidak diisi angka palsu.
