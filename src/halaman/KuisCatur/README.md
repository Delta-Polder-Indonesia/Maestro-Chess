# Kuis Catur

Adopsi fitur kuis ChessClub milik Delta-Polder-Indonesia, revisi `7871f2415ab60c78765f358bc6d44df003456883`.
Sumber https://github.com/Delta-Polder-Indonesia/ChessClub/tree/7871f2415ab60c78765f358bc6d44df003456883/src/halaman/QuizCatur

Kode dan bank soal disertai lisensi MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba), tersedia di `public/licenses/chessclub-MIT.txt` dan halaman atribusi. Tidak menyalin tema, ikon berwarna, router, mesin, dataset eksternal, atau dependensi aplikasi ChessClub. README sumber menyebut inspirasi mekanik dari borders-quiz, bukan pemakaian data geografi.

## Kepemilikan

- `daftar.js` berisi 115 soal dalam 11 kategori, termasuk 15 soal Grandmaster dengan FEN dan langkah benar. Konten sumber tetap bahasa Indonesia. Kebenaran historis seluruh narasi belum diaudit; tes memeriksa skema, posisi legal dan kecocokan SAN langkah kunci.
- `logika.js` memiliki pengacakan soal/opsi, penilaian sekali per soal, batas 3/5 salah, transisi sesi dan normalisasi peringkat.
- `KuisCatur.jsx` memiliki sesi per instance tab, konfigurasi pemain, penilaian dan integrasi komponen. Ref sesi menahan klik ganda sebelum render berikutnya. Tidak ada worker atau API baru.
- `PapanKuis.jsx` memakai adapter papan Maestro yang sudah dipakai Papan Analisis dan Teka-Teki. Ukuran responsif diamati dan observer dibersihkan. Soal Grandmaster dapat dijawab lewat opsi atau langkah legal di papan. Langkah salah tidak dipetakan ke opsi jawaban palsu.
- `PeringkatKuis.jsx` menampilkan sepuluh nilai benar terbaik, satu entri per nama.
- `teks.js` menyediakan antarmuka Indonesia/Inggris. Bank soal belum diterjemahkan dan UI menyatakannya.

## Siklus hidup dan privasi

Kartu Kuis Catur pada Papan membuka identitas tab `kuis-catur`. Navigasi ke layar lain menyembunyikan panel tanpa menghapus progres dalam tab yang masih terpasang. Muat ulang memulihkan tujuan tab, bukan jawaban kuis. Tidak ada timer aktif saat panel disembunyikan; aksi domain dan papan terkunci saat panel tidak aktif. Mulai ulang di tengah sesi memakai dialog konfirmasi bersama. Menyerah tanpa jawaban tidak mencatat skor.

Peringkat hanya menyimpan `{nama, benar, total}` pada localStorage `maestro-kuis-peringkat-v1`; tidak terhubung akun atau server. Nama bebas, bukan identitas terverifikasi. Skor bukan kompetisi daring atau peringkat anti-curang. JSON rusak dan entri tidak sah diabaikan, kegagalan penyimpanan dilaporkan dengan teks di halaman. Tidak memigrasikan penyimpanan ChessClub.

## Pengujian

`node --test tests/kuis-catur.test.mjs` memeriksa data, FEN/SAN, pengacakan, skor akhir, batas salah, jawaban ganda, langkah Grandmaster, menyerah, peringkat dan pemulihan identitas tab. Uji browser terpisah diperlukan untuk interaksi, layout dan retensi aktual; unit test bukan bukti browser atau layanan daring.
