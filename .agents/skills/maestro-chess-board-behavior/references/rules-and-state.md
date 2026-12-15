# Rules, Pieces & Board State

Dokumen ini melengkapi [SKILL.md](../SKILL.md). Gunakan ketika pekerjaan menyentuh aturan bidak, posisi, riwayat, legalitas, FEN/PGN, promosi, atau sinkronisasi state.

## 1. Model koordinat dan posisi

- Gunakan satu representasi koordinat logis yang disepakati oleh rules engine (misalnya algebraic square `a1`–`h8`).
- Jangan menyimpan koordinat layar/pixel sebagai identitas petak.
- Transformasi layar↔petak harus mempertimbangkan orientasi papan, ukuran, device pixel ratio bila relevan, dan bounding box aktual.
- Posisi logis tidak boleh bergantung pada CSS order, urutan DOM, atau orientasi visual.
- Pemetaan harus diuji pada empat sudut (`a1`, `h1`, `a8`, `h8`), pusat, tepi, dan kedua orientasi.

## 2. Matriks gerak bidak

| Bidak | Gerak normal | Menangkap | Melompati bidak | Aturan khusus |
|---|---|---|---|---|
| Raja | Satu petak ke delapan arah | Ke petak lawan yang legal | Tidak | Check safety, castling |
| Menteri | Garis lurus/diagonal | Sepanjang jalur legal | Tidak | Tidak boleh meninggalkan raja sendiri dalam check |
| Benteng | Horizontal/vertikal | Sepanjang jalur legal | Tidak | Castling rights |
| Gajah | Diagonal | Sepanjang jalur legal | Tidak | Warna petak tetap |
| Kuda | Pola L | Pada tujuan legal | Ya | Tujuan tidak boleh berisi bidak sendiri |
| Pion | Maju satu; dua dari awal jika sah | Diagonal maju | Tidak | En passant, promotion |

Tabel ini ringkasan domain, bukan implementasi algoritma. Rules engine adalah otoritas legalitas.

## 3. Legal move vs pseudo-legal move

- **Geometris/pseudo-legal:** gerak sesuai bentuk bidak dan jalur.
- **Legal:** gerak memenuhi semua aturan, termasuk tidak membiarkan raja sendiri dalam check.
- UI hanya boleh menampilkan legal destinations dari rules engine.
- Jangan menampilkan petak capture yang hanya geometris tetapi membuat raja sendiri terancam.
- Jangan menyusun legal moves dari koordinat hard-coded dalam komponen.

Tes wajib mencakup pinned piece, check evasion, double check, discovered attack, blocked path, king adjacency, castling through check, en passant yang membuka garis serang, dan promotion.

## 4. State minimum yang harus konsisten

Representasi internal berbeda-beda sesuai arsitektur, tetapi konsep berikut harus dapat diturunkan secara tidak ambigu:

- current position / FEN;
- active side to move;
- move history / variation node;
- last move (from, to, captured square jika berbeda, promotion, flags);
- castling rights;
- en passant target;
- halfmove clock dan fullmove number;
- game status (active/check/checkmate/stalemate/draw/terminated);
- selected square;
- legal destinations;
- drag source/current target;
- promotion pending;
- current orientation;
- current mode policy;
- current analysis/puzzle annotation state.

Jangan menyimpan turunan yang sama pada beberapa tempat jika dapat menyebabkan drift. Bila turunan dicache, tentukan invalidation/versioning yang jelas.

## 5. Transaksi satu langkah

Satu langkah harus diperlakukan sebagai satu perubahan domain atomik:
1. terima intent `{from, to, promotion?}`;
2. verifikasi posisi/mode masih sama dengan saat intent dibuat;
3. validasi legalitas dengan rules engine;
4. terapkan langkah satu kali;
5. catat node riwayat dan metadata khusus;
6. turunkan SAN/FEN/status dan data capture;
7. kirim satu event move untuk UI, audio, analisis dan animasi.

Jika validasi gagal:
- jangan mengubah posisi, giliran, riwayat, FEN atau evaluasi;
- kembalikan bidak visual ke petak asal;
- bersihkan state gesture/selection sesuai kebijakan;
- berikan feedback yang tidak mengganggu.

Jangan memodifikasi board state sebelum rules engine menerima langkah, kecuali arsitektur memiliki optimistic transaction yang eksplisit, rollback teruji dan state identity.

## 6. Aturan khusus

### Castling
Periksa semua kondisi melalui rules engine:
- hak rokade masih ada;
- raja dan benteng terkait berada pada petak yang benar;
- petak di antara keduanya kosong;
- raja tidak sedang check;
- petak yang dilewati raja tidak diserang;
- petak tujuan raja tidak diserang.

Move event harus mencatat rokade sebagai satu ply. Benteng ikut berpindah dalam perubahan posisi yang sama.

### En passant
- Hanya tersedia segera setelah lawan melakukan langkah pion dua petak yang memenuhi syarat.
- Target en passant bersifat sementara dan hilang setelah kesempatan berlalu.
- Capture menghapus pion lawan dari petak yang berbeda dengan tujuan pion penangkap.
- Uji kasus ketika en passant membuka file/diagonal terhadap raja sendiri dan karena itu ilegal.

### Promotion
- Pion putih promosi pada rank 8; pion hitam pada rank 1.
- Opsi promosi standar: queen, rook, bishop, knight.
- Promosi harus menjadi bagian dari move yang sama.
- Jika UI menunda pilihan, state harus menyimpan sumber, tujuan, warna, posisi version dan mode sampai keputusan dibuat.
- Batalkan atau invalidasi chooser ketika posisi berubah, mode berganti atau halaman unmount.
- Underpromotion harus diuji, bukan hanya queen.

## 7. Riwayat dan navigasi

- Riwayat adalah sumber untuk undo/redo dan navigasi variasi.
- Posisi yang ditampilkan, langkah aktif, SAN/PGN, evaluasi dan highlight harus merujuk node yang sama.
- Ketika membuat langkah dari posisi historis, pertahankan kebijakan variasi yang sudah ada; jangan menghapus branch lain tanpa instruksi.
- Undo/redo harus mengembalikan castling rights, en passant, promotion, captured piece, clocks dan status secara tepat.
- FEN tidak menyimpan seluruh move history; jangan mengarang last move dari FEN saja.
- PGN import dapat memiliki beberapa partai dan variasi; jangan mereduksi tanpa kebijakan fitur yang jelas.

## 8. Status terminal

Bedakan:
- check: raja sedang diserang, tetapi ada respons legal;
- checkmate: raja diserang dan tidak ada respons legal;
- stalemate: tidak sedang check dan tidak ada langkah legal;
- draw: hasil remis menurut aturan atau kesepakatan mode;
- puzzle solved: solusi puzzle selesai, bukan sinonim checkmate;
- analysis stopped: proses analisis berhenti, bukan hasil permainan.

Jangan mengakhiri analisis posisi hanya karena checkmate; mode analisis mungkin tetap perlu menampilkan posisi dan variasi. Game mode dapat memiliki kebijakan terminal tersendiri.

## 9. Kasus batas dan fixture

Setiap implementasi/bug fix yang relevan harus punya fixture untuk:
- posisi awal;
- setiap bidak pada edge/corner;
- jalur terhalang;
- tujuan ditempati bidak sendiri;
- capture normal;
- pinned piece;
- check evasion dan double check;
- king adjacency;
- castling kedua sisi dan semua kondisi larangannya;
- en passant sah, kedaluwarsa, dan ilegal karena membuka check;
- queen promotion dan seluruh underpromotion;
- checkmate, stalemate dan draw;
- FEN valid, FEN rusak, PGN kosong, PGN multi-game dan variasi;
- undo/redo melalui special moves.

Gunakan fixture yang kecil, deterministik, dan disertai posisi FEN serta expected SAN/FEN/status. Jangan hanya menulis tes yang memeriksa class CSS atau keberadaan elemen.

## 10. Ketergantungan Maestro Chess

README proyek saat ini menyatakan `chess.js` dipatok ke versi npm `1.1.0` untuk mempertahankan perilaku header PGN. Sebelum perubahan:
- periksa versi sebenarnya pada `package.json` dan lockfile;
- gunakan API yang tersedia pada versi terkunci;
- jangan memperbarui chess.js sebagai bagian sampingan;
- jangan menambahkan validator alternatif;
- verifikasi hasil PGN/FEN dan kompatibilitas data lama.

Jika API engine tidak menyediakan kebutuhan tertentu, laporkan gap dan usulkan pendekatan terpisah; jangan menambal aturan secara lokal di UI.
