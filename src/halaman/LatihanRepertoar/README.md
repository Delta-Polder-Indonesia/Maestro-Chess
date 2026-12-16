# Latihan Repertoar

UI disalin langsung dari ChessClub revisi `7871f2415ab60c78765f358bc6d44df003456883`, `src/halaman/LatihanRepertoar/LatihanRepertoar.jsx`. MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba). Lisensi di `public/licenses/chessclub-MIT.txt`. Menggantikan UI adaptasi Maestro sebelumnya atas permintaan pemilik.

## Kepemilikan UI

- `KatalogSumber.jsx` menyalin header, katalog dua kolom, toolbar repertoar (cari, pilih repertoar, hapus, Repertoar baru), pratinjau 210 px dan detail garis 380 px.
- `LatihanSumber.jsx` menyalin papan kiri dan dasbor kanan, identitas, progres, posisi, akurasi, petunjuk, penilaian, riwayat dan target.
- `TantanganSumber.jsx` dan `StatistikSumber.jsx` menyalin layar tantangan dan statistik sumber.
- `PapanStatis.jsx` menyalin renderer pratinjau sumber, disambungkan ke aset/tema papan Maestro. Tidak memiliki interaksi langkah.
- `sumberKonstanta.js` dan `teksSumber.js` berasal dari sumber yang sama. Ikon kembali sumber tersedia lewat pusat ikon Maestro.
- `sumberBersama.jsx` menghubungkan markup profil dan adapter papan interaktif Maestro. Tidak menyalin shell sidebar, router, font, atau dependensi ChessClub.
- `useRepertoarSumber.js` memisahkan state/handler sumber dari markup. Menjaga batas tab tidak aktif, timer, penguncian langkah/penilaian dan API penyimpanan Maestro.
- `LatihanRepertoar.jsx` memilih layar di dalam tab Maestro. Konfirmasi hapus dan notifikasi tetap komponen bersama Maestro. Warna, jarak, radius, ukuran dan label konten fitur mengikuti ChessClub, bukan tema desain baru. Header sumber dengan navigasi aksinya dipulihkan sebagai bagian UI sumber yang diminta.

Tautan Jelajah Buku Pembukaan membuka Papan Analisis Maestro. Kembali dari sublayar detail menuju katalog tambah; keluar dari fitur lewat tab bar Workspace. Identitas tab tetap `latihan-repertoar` dan instance dipertahankan saat pindah menu.

## Data dan aturan

`repertoarLogika.js`, `tantanganLogika.js`, `repertoarStorage.js`, `useKoleksi.js` dan pemuat buku bersama tidak diganti. Koleksi lama tetap dibaca tanpa migrasi atau reset. Buku lokal Maestro berasal dari lichess-org/chess-openings (CC0), dimuat melalui `src/modul/analisis/garisPembukaan.js` dengan percobaan ulang saat galat.

SRS hanya berubah setelah penilaian eksplisit. Interval awal Lagi 10 menit, Sulit 1 hari, Baik 3 hari, Mudah 7 hari, plafon setahun, matang 21 hari. Sesuai UI sumber, jawaban benar menampilkan empat nilai; jawaban salah menampilkan langkah buku dan tombol Ulangi yang menjadwalkan Lagi. Tidak ada tombol Lihat jawaban tambahan dari UI lama. Promosi diterima berdasarkan asal/tujuan dan posisi mengikuti langkah buku.

Tantangan memakai 30 detik per langkah, 10 poin dasar dan bonus 5 poin dalam 3 detik. Salah, waktu habis atau semua benar mengakhiri percobaan. Tidak menulis jadwal SRS. Timer dihentikan saat tidak aktif, tetapi batas Date.now tetap berjalan dan diperiksa ketika kembali. Rekor baru ditulis saat akhir, terpisah dari SRS. Statistik dan pratinjau hanya membaca.

Penyimpanan lokal tetap IndexedDB `maestro-repertoar-v1`, cermin localStorage `maestro.repertoar.v1`, rekor `maestro.repertoar.tantangan.v1`. Snapshot digabung menurut waktu dan tombstone. Operasi memakai antrean dan Web Locks jika tersedia. Jika kedua backend gagal, UI tidak mengaku simpan/hapus berhasil. Tanpa Web Locks, perlindungan antrean hanya dalam satu tab. Tidak ada sync akun, impor PGN atau ekspor cadangan. Membersihkan data situs menghapus koleksi.

## Verifikasi

Aturan dan penyimpanan diuji `tests/repertoar.test.mjs` (SRS, tantangan, statistik murni, antrean/tombstone IndexedDB). `tests/repertoar-ui-sumber.test.mjs` menguji state dan markup dengan react-test-renderer (papan dimock): katalog, pratinjau, simpan jalur, pilih repertoar, langkah nyata, penilaian, dasbor tab, akhir sesi, batas waktu tantangan (termasuk saat tab tidak aktif) dan alur konfirmasi hapus (sukses serta kegagalan simpan). `tests/repertoar-baru.test.mjs` menguji dialog repertoar kosong; `tests/repertoar-tanda-terkendali.test.mjs` menguji adapter penanda papan. Belum ada pengujian browser end-to-end; layar statistik, reload halaman dan navigasi keyboard belum tercakup otomatis. Hasil lokal bukan bukti deployment produksi.

## Tab dasbor latihan

Atas permintaan pemilik, dasbor latihan menggunakan tab Latihan, Langkah dan Progres. Header pembukaan, sisi dan progres singkat tetap terlihat. Latihan berisi posisi, petunjuk, hasil dan penilaian. Langkah berisi riwayat sesi. Progres berisi akurasi dan target. Tab hanya state tampilan lokal, tidak mengganti kartu, FEN, status jawaban atau jadwal SRS. Navigasi keyboard mendukung panah kiri/kanan, Home dan End dengan roving tabindex. Tantangan dan katalog tidak diubah.

## Akhir sesi latihan

Setelah kartu terakhir dinilai dan penyimpanan berhasil, papan tetap menampilkan FEN terakhir dalam keadaan terkunci. Posisi tetap menunjukkan jumlah akhir dan riwayat tidak dikosongkan. Satu tombol Kembali ke repertoar tersedia di footer dasbor, di luar tab, menuju detail jalur yang terakhir dilatih (`pembukaan`), bukan kartu selesai pengganti papan. Untuk latihan massal, tombol membuka jalur terakhir dan membersihkan antrean massal. Bila jalur sudah tidak tersedia, kembali ke katalog tambah. Penjadwalan tetap membutuhkan penilaian eksplisit; kegagalan simpan tidak mengakhiri latihan.

Ringkasan jumlah jalur/jatuh tempo, panel Pohon cabang, dan seluruh halaman kartu koleksi dihapus atas permintaan pemilik. Daftar repertoar kini hidup sebagai pilih repertoar di toolbar katalog tambah. Aturan pengelompokan, penyimpanan, statistik, dan tombol Latih jatuh tempo di header tidak berubah.

Header judul dan deretan aksi selalu tampil; tombol kembali hanya ada di detail pembukaan karena katalog tambah adalah halaman akar. Keadaan kosong tetap memiliki aksi lewat dialog Repertoar baru beserta tombol pemicunya setelah dialog ditutup. Detail pembukaan terbuka lewat tombol Mulai belajar pada pratinjau jalur yang sudah ditambahkan.


## Repertoar kosong bernama

`RepertoarBaru.jsx` mengganti panel kosong dengan dialog yang terbuka otomatis setelah pemuatan selesai. Dialog memakai `components/ui/DialogFormulir.jsx` dan primitive dialog bersama, penutup teks, tanpa CDN, font eksternal atau skrip global. Nama wajib, dipangkas dan dibatasi 100 karakter. Pilihan sisi memakai radio asli. Buat mengunci submit ganda dan tidak mengaku berhasil ketika penulisan gagal. Menutup/Escape tidak membuat data. Dialog disembunyikan ketika fitur tidak aktif.

Metadata disimpan dalam field tambahan `repertoar` di snapshot versi 1 yang sudah ada, melalui `simpanRepertoarKosong` dan `bacaKoleksiRepertoar`. Tidak membuat kartu FEN atau jadwal SRS palsu. Snapshot lama tanpa field ini tetap dibaca. Merge, antrean, Web Locks, IndexedDB/cermin lokal, serta tombstone dipakai bersama data lama. Operasi kartu mempertahankan metadata. Menghapus metadata menggunakan konfirmasi bersama dengan jumlah posisi nol. Versi aplikasi lama yang masih menulis format tanpa metadata belum menjamin retensi metadata baru, jadi jangan memakai versi lama untuk menulis bersamaan.

Koleksi menampilkan nama dan sisi yang tersimpan, dengan keterangan belum ada jalur. Tombol Repertoar baru tersedia untuk membuat lagi atau membuka ulang dialog. Penambahan jalur ke repertoar bernama sengaja belum tersedia, mengikuti keputusan pemilik untuk dilanjutkan pada pembaruan berikutnya. Jalur lama tetap dapat dibuka, dilatih dan dihapus seperti sebelumnya. Metadata kosong tidak dimasukkan ke statistik latihan.

Saat belum ada repertoar sama sekali, pembukaan pertama langsung menampilkan dialog tanpa tombol pemicu di belakangnya. Setelah dialog ditutup, tombol Repertoar baru tetap tampil di toolbar — termasuk selama belum ada repertoar — sehingga dialog selalu bisa dibuka kembali; tombol pemicu tidak pernah hilang begitu saja.

Sesudah Buat berhasil disimpan, langsung tetap di tampilan tambah jalur dengan repertoar baru terpilih pada pilih repertoar di toolbar; sisi latihan mengikuti pilihan warna saat pembuatan. Tidak ada halaman koleksi. Latihan dan tantangan dinonaktifkan selama belum ada jalur. Repertoar tersimpan dapat dipilih ulang melalui pilih repertoar di toolbar, dan repertoar aktif dapat dihapus lewat tombol Hapus di sebelahnya. Tidak menambahkan editor atau mekanik jalur baru.
