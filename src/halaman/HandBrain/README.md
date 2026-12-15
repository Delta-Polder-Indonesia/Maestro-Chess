# Hand & Brain

Adopsi varian lokal ChessClub (MIT © 2025–2026 Delta-Polder-Indonesia / Bintang Toba), revisi `7871f2415ab60c78765f358bc6d44df003456883`. Lisensi tersedia di `public/licenses/chessclub-MIT.txt`.

Dua pemain bergantian pada satu perangkat. Sistem mengundi seragam di antara jenis bidak yang memiliki langkah legal. Pemain memilih langkah, bukan sistem atau engine. Promosi selalu menteri. Skakmat dan remis mengikuti chess.js; seluruh histori UCI direkonstruksi agar deteksi pengulangan tetap benar. Ini bukan mode tim empat pemain, daring, atau melawan AI.

`handBrainLogika.js` memiliki aturan murni. `HandBrain.jsx` memiliki state partai, status dan konfirmasi partai baru. `PapanHandBrain.jsx` membatasi pilihan dan petunjuk jenis undian melalui renderer interaktif Maestro, memakai pengaturan papan, suara, anotasi dan ukuran bersama. Validasi akhir tetap pada aturan, termasuk bila interaksi lolos dari seleksi UI. Riwayat SAN bersifat baca saja.

Tab dimuat malas lalu dipertahankan selama masih terbuka. Mode tidak aktif mengunci gestur papan dan menyembunyikan notifikasi/dialog. Partai tidak disimpan ke browser atau akun. Muat ulang atau tutup tab menghapus partai. Tidak ada dependensi baru, timer, worker atau permintaan jaringan fitur.

Uji aturan teradaptasi di `tests/hand-brain.test.mjs` mencakup undian, penolakan langkah, promosi, mat, pengulangan dan partai acak deterministik.

Saat pertama membuka fitur, panel kanan menampilkan cara bermain dan tombol Mulai. Papan terkunci sampai Mulai ditekan. Sesudah mulai, panel undian, riwayat terpisah dan tombol Partai baru tampil. Pergantian menu mempertahankan tahap ini, sedangkan muat ulang/penutupan tab kembali ke pengantar. Partai baru langsung memulai partai berikutnya tanpa mengulang pengantar.
