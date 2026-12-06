# Papan Analisis

Fitur Papan Analisis dibuka dari beranda Papan dan memakai papan interaktif,
preferensi papan, aturan chess.js, serta dialog promosi yang sudah ada. Setiap
tab memiliki jalur langkah sementara: navigasi memilih posisi sebelumnya dan
langkah baru dari tengah mengganti kelanjutan. Posisi dan langkah tidak disimpan
setelah halaman dimuat ulang.

Panel kanan menampilkan susunan Analisis, Database, Anotasi, Info, notasi dan
navigasi. Info menunjukkan FEN dan PGN posisi saat ini. Tab Engine sudah
terhubung ke konteks mesin bersama: tombol putar memuat/menghentikan engine,
tombol urutkan membuka daftar engine untuk dipilih tanpa meninggalkan panel,
dan tombol Kelola Engine membuka layar Engine untuk mengatur kedalaman. Panel
Report dan Anotasi sudah aktif; Log dan Database masih nonaktif. Tab Engine kini menampilkan
evaluasi MultiPV nyata dari posisi aktif (skor, PV SAN, kedalaman), bukan data contoh.

Ukuran papan mengikuti wadah melalui hook bersama dengan Teka-Teki, termasuk
batas tinggi dan lebar. Papan Analisis mengizinkan ukuran di bawah 320 piksel
untuk layar sempit; batas minimum Teka-Teki tetap 320 piksel. Report Analisa
masih memakai perhitungan ukurannya sendiri dan belum dimigrasikan ke hook ini.

Panel kanan mengikuti susunan visual referensi en-croissant: tab utama,
subtab vertikal, panel notasi, navigasi dan tampilan editor FEN. Tombol kontak
engine (putar, daftar engine, Kelola Engine), Report, dan Anotasi sudah aktif;
Log, Database, dan penyusunan posisi belum terhubung. Kontrol yang belum
tersedia tetap ditampilkan di tempatnya dalam keadaan nonaktif agar siap
dihubungkan pada pembaruan berikutnya. Editor posisi memperlihatkan FEN, tombol
Start/Empty, giliran, hak rokade, dan palet 12 bidak sebagai pratinjau. Data report tidak diisi angka palsu.

Analisa live berada di `logika/analisaPapan.js`: hook memakai worker engine
bersama dari `MesinProvider` (tidak membuat worker kedua), membatasi pencarian
sesuai opsi engine (`mode`/`movetime`/`nodes`, atau kedalaman tetap 16), lalu
menormalkan skor ke sudut pandang Putih dan mengubah PV UCI menjadi SAN dengan
chess.js. Panel menampilkan 1–5 baris MultiPV; baris terbaik disorot. Mengubah
posisi atau jumlah baris membatalkan pencarian lama sebelum yang baru dimulai,
dan mematikan engine membersihkan hasil. Karena worker dipakai bersama, membuka
Report di tab yang sama berarti analisa papan dan Report tidak berjalan
bersamaan. Tombol sematkan engine sudah terhubung; Log dan Database tetap
belum terhubung.

Saat engine menyala, papan kiri menampilkan bilah evaluasi yang sama dengan
Report Analisa — komponen `Evaluation` di
`src/halaman/Analisa/komponen/game/evaluation.jsx` dipakai ulang lewat kontrak
`size`/`white`/`whiteMoving`/`advantage`, jadi angka dan tampilannya identik,
bukan komponen kedua — dan panah jalur terbaik. Baris pertama MultiPV digambar sebagai satu panah; opsi
**Panah berantai** di pengaturan engine (adopsi "Consecutive Arrows")
menyambung langkah milik pihak yang sama (0, 2, 4 …) sampai tiga panah. Panah
digambar oleh lapisan panah `PapanInteraktif` yang sudah dipakai Teka-Teki,
mewarisi token `--bestArrow`, dan ikut hilang saat engine dimatikan atau posisi
berubah.

## Tab Report

Tombol **Buat report** menjalankan analisa berurutan atas seluruh jalur lewat
worker engine yang sama (`logika/laporan.js`). Selama proses, analisa live dijeda
supaya kedua pencarian tidak saling membatalkan; progres dan tombol Batal tampil
di tempatnya. Hasilnya: akurasi + ACPL per warna dari fasad modul bersama
`src/modul/analisis/akurasi.js` (harmonic mean dan rata-rata kerugian cp, rumus
lichess/En Croissant), grafik evaluasi CP atau WDL yang bisa diklik untuk
melompat ke langkah, serta hitungan NAG per warna dari anotasi pengguna.
Laporan dibatalkan otomatis bila jalur langkah berubah, karena hasilnya terikat
pada urutan FEN.

## Tab Anotasi

Setiap langkah menyimpan satu NAG dan satu komentar (`posisi.js`). Tombol NAG
dasar, simbol keunggulan, dan simbol lanjutan menimpa atau menghapus anotasi
langkah aktif (`logika/anotasi.js`); posisi awal tidak bisa dianotasi. Komentar
ditulis di textarea, dan toolbar memformat pilihan sebagai markah Markdown
(tebal, miring, garis bawah, coret, heading, kutipan, daftar, tautan) tanpa
dependensi baru. NAG tampil di notasi, komentar tampil sebagai tooltip langkah,
dan keduanya ikut tertulis di PGN pada Simpan/Bagikan/Salin PGN serta tab Info.
Simbol yang bukan sufiks SAN disimpan sebagai markup komentar PGN
`[%maestro_nag ...]`; aplikasi lain dapat membacanya sebagai komentar, bukan
selalu sebagai NAG. Filter glif atau markup tambahan dapat membuang markup ini.

