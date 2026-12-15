# Turing Test

Adopsi mekanik dan impor Lichess dari ChessClub, revisi `7871f2415ab60c78765f358bc6d44df003456883`, MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba). Lisensi di `public/licenses/chessclub-MIT.txt`.

Pemain menebak langkah PGN di antara langkah itu dan pilihan Stockfish lokal pada FEN yang sama. Label manusia mengikuti input, bukan bukti asal langkah atau deteksi kecurangan. Mulai ply kedelapan, minimal dua langkah legal, langkah identik dilewati, pilihan diacak, maksimal 10 soal. Adaptasi Maestro membatasi masukan PGN 1 MB serta pencarian ke 300 kandidat acak agar kerja tidak tak terbatas. Sesi boleh berisi kurang dari 10 soal. PGN dengan SetUp/FEN memakai posisi awal yang sebenarnya.

- `turingLogika.js` aturan dan parsing murni, diadaptasi dari sumber.
- `turingLichess.js` impor publik maksimal 30 partai, validasi nama dan pemetaan galat. Permintaan pengguna langsung ke endpoint Lichess yang sudah diizinkan CSP, tanpa token. Batas waktu UI 30 detik. Tidak mengimpor metadata akun ke koleksi Maestro.
- `siapkanSoal.js` pipeline serial, kedalaman 10, pembatalan dan progres.
- `useSesiTuring.js` pemilik operasi dan skor. Memakai pembungkus EngineCatur Maestro dengan worker khusus satu utas, hash 16 MB, bukan engine analisis bersama. Worker dibuang setelah persiapan selesai/gagal/dibatalkan. Tidak mengubah pengaturan engine workspace. Hasil async lama diperiksa identitas operasi dan sinyal sebelum dipublikasikan. Klik jawaban ganda dicegah melalui ref sinkron.
- `PapanTuring.jsx` papan baca saja dengan anotasi, ukuran dan preferensi visual bersama. Setelah menjawab, menampilkan langkah PGN. Tidak ada klik langkah, engine eval atau panah jawaban sebelum menebak.
- `TuringTest.jsx` UI bilingual dengan komponen panel/dialog/notifikasi Maestro. Persiapan dan impor bisa dibatalkan. Sesi baru perlu konfirmasi.

Tab dimuat malas dan dipertahankan saat navigasi. Meninggalkan layar membatalkan operasi aktif serta membuang worker. Sesi siap tetap tersedia, tetapi tidak ditulis ke penyimpanan browser/akun. Muat ulang atau penutupan tab menghapusnya. PGN tidak dikirim ke server; hanya nama pengguna dikirim jika impor Lichess dipilih.

Uji murni sumber diadaptasi ke node:test. Uji tambahan meliputi FEN awal khusus, pipeline mesin, pembatalan hasil terlambat, worker inactive dan skor satu kali. Tes jaringan tiruan tidak membuktikan API Lichess langsung.
