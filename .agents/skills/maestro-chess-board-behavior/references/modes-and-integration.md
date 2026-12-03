# Board Modes & Cross-Feature Integration

Dokumen ini melengkapi [SKILL.md](../SKILL.md). Gunakan saat menyamakan papan antarhalaman, menambah mode, atau mengintegrasikan papan dengan sesi, analisis, puzzle, data dan engine.

## 1. Prinsip integrasi

Maestro Chess adalah Modular Monolith. Papan lintas fitur bukan alasan membuat microservices atau menyalin implementasi. Setiap fitur tetap memiliki batas folder dan tanggung jawab; perilaku bersama dipakai melalui modul/fasad bersama yang sudah ada atau disetujui.

Sebelum implementasi:
- petakan semua halaman yang merender papan;
- petakan provider/context/hook yang menyuplai posisi dan preferensi;
- identifikasi renderer dan interaction controller aktif;
- identifikasi apakah fitur menggunakan posisi Chess.js, PGN, FEN, puzzle data, atau editor;
- petakan notasi, riwayat, evaluasi, engine dan storage yang terhubung;
- baca README fitur dan tes terkait.

Jangan berasumsi satu komponen bernama Board adalah satu-satunya papan. Telusuri runtime render dan seluruh pemanggil.

## 2. Peta konteks Maestro Chess yang terdokumentasi

Dokumentasi repository saat ini menyebut:
- aplikasi Maestro Chess berfokus pada analisis PGN/FEN dan partai publik;
- halaman Analisa memuat papan, laporan, navigasi, impor, akun, database, pengaturan, deteksi engine dan wawasan;
- state Board/Analyze/Import dan beberapa context/hook berada di `src/modul/sesi/`;
- fondasi worker UCI dan pemeriksaan WASM berada di `src/modul/analisis/`;
- komponen visual papan tetap berada pada area halaman Analisa menurut dokumentasi yang dibaca;
- fitur Teka-Teki memiliki modul dan sumber data sendiri; layar Analisa dapat menerima titipan PGN dari soal.

Ini adalah peta awal dokumentasi, bukan inventaris kode lengkap. Verifikasi file, import, exports, runtime consumer dan status migrasi pada branch terkini.

## 3. Konfigurasi mode papan

Gunakan konfigurasi/adapter yang eksplisit. Bentuk API final mengikuti arsitektur aktual, tetapi konsepnya harus dapat menjelaskan:

| Capability | Analysis | Puzzle/Training | Position Editor | Live Game (jika ada) |
|---|---|---|---|---|
| Legal chess moves | Ya | Ya | Tidak untuk operasi edit bebas; validasi posisi terpisah | Ya |
| Select/drag/click | Sesuai kebijakan | Sesuai kebijakan | Untuk memindah/menempatkan piece | Sesuai kebijakan |
| Move side restriction | Sesuai analisis | Ditentukan puzzle | Tidak harus terikat giliran | Pemain yang berhak |
| Puzzle solution check | Tidak | Ya | Tidak | Tidak |
| Variation history | Ya | Sesuai latihan | Biasanya tidak | Sesuai game record |
| Undo/redo | Sesuai analisis | Retry/undo sesuai aturan latihan | Edit history jika tersedia | Sesuai server/game policy |
| Premove | Tidak otomatis | Tidak otomatis | Tidak | Hanya jika benar-benar didukung |
| Clock | Tidak otomatis | Timer latihan bila ada | Tidak | Bila live game punya clock |
| Engine evaluation | Bila fitur analisis aktif | Hint/evaluation sesuai aturan | Opsional | Tidak otomatis |
| FEN/PGN | Input/output analisis | Puzzle source/attempt jika perlu | Position serialization | Game record |

Jangan menambahkan capability yang tidak ada di aplikasi. Jika mode belum ada, tandai sebagai future capability, bukan requirement implementasi saat ini.

## 4. Mode analisis

Kontrak:
- posisi dan node variasi aktif menjadi sumber papan;
- move manual membuat/menavigasi variasi sesuai kontrak fitur;
- navigasi notasi dan navigasi papan harus sinkron;
- evaluasi engine dikaitkan ke posisi/version yang benar;
- respons engine lama tidak boleh menimpa posisi baru;
- undo/redo mengembalikan state khusus (castling/en passant/promotion);
- FEN tanpa history tidak boleh mengarang last move;
- analisis dapat tetap menampilkan posisi terminal untuk tujuan studi.

Jangan menambahkan giliran live, premove atau server acknowledgement pada mode analisis.

## 5. Mode teka-teki dan latihan

Pisahkan tiga konsep:
1. **Chess legality** — apakah langkah sah menurut aturan catur.
2. **Puzzle correctness** — apakah langkah sesuai solusi yang diharapkan.
3. **Puzzle progression** — apakah giliran/respons berikutnya harus dimainkan oleh pengguna atau sistem.

Urutan:
- pengguna mengirim move intent;
- chess rules engine memvalidasi legalitas;
- puzzle controller mengevaluasi kesesuaian dengan solusi;
- jika benar, progression controller memperbarui attempt/solution;
- jika ada balasan lawan, jalankan langkah lawan dari data solusi dan validasi posisi;
- papan menampilkan animasi/indikator dari event yang telah dikonfirmasi;
- jika salah, terapkan kebijakan feedback/retry tanpa mengubah source solution.

Jangan membuat langkah salah terlihat sebagai langkah catur permanen kecuali mode sengaja memiliki trial variation. Jangan menyamakan checkmate dengan puzzle solved.

Periksa side-to-move, orientation, puzzle ID, attempt state, hints, reset dan sesi antar kunjungan. Perubahan panel atau navigasi tidak boleh menggeser sisi yang harus bermain.

## 6. Mode editor posisi

Editor adalah operasi manipulasi posisi, bukan langkah permainan:
- add piece;
- remove piece;
- move/reposition piece;
- select side to move;
- castling rights;
- en passant target;
- reset initial position;
- clear board;
- validate position;
- export FEN.

Editor dapat menghasilkan posisi yang belum legal untuk permainan. Berikan status validasi secara eksplisit. Jangan diam-diam memperbaiki atau membuang bidak/rights. Jangan melewatkan posisi editor ke engine analisis tanpa pemeriksaan prasyarat dan feedback yang jelas.

## 7. Live game — batas masa depan

Jangan mengasumsikan live game telah tersedia. Jika fitur tersebut kelak dibuat, ia membutuhkan:
- authoritative server/game state;
- active side and player color;
- clock synchronization;
- optimistic move/ack/reject contract;
- reconnect and stale event handling;
- premove queue and cancellation;
- resign/draw/game termination;
- network latency and retry semantics.

Premove bukan legal move yang sudah committed. Ia adalah intent yang menunggu giliran dan harus dievaluasi kembali setelah posisi authoritative berubah.

## 8. Konsistensi lintas halaman

Buat daftar semua consumer papan dan catat:
- nama fitur/route;
- board renderer yang digunakan;
- source posisi/state;
- mode policy;
- input methods;
- legal move source;
- indicator/annotation layer;
- animation controller;
- preference source;
- test coverage.

Acceptance lintas halaman:
- aksi dasar yang sama menghasilkan hasil dan feedback yang sama;
- mode-specific policy menjadi satu-satunya alasan perbedaan;
- tema dan ukuran dapat berbeda bila desain mengizinkan, tetapi hit testing dan legal behavior tidak;
- orientasi visual konsisten;
- accessibility/input parity terjaga;
- pergantian halaman tidak meninggalkan listener/worker/gesture;
- tidak ada board state duplikat yang dapat divergen.

## 9. Integrasi dengan engine analisis

- Engine menerima posisi yang tepat (FEN/position command) dan identitas pekerjaan.
- Evaluasi, best move, MultiPV dan arrows harus ditautkan ke position version/node.
- Ketika posisi berubah, abort atau invalidasi pekerjaan sebelumnya sesuai kontrak engine.
- Panah rekomendasi tidak boleh menjadi legal move validator.
- Jika engine tidak aktif, papan tetap berfungsi sesuai rules engine.
- Kegagalan engine tidak boleh merusak interaksi dasar papan.
- Worker lifecycle tetap pada modul engine/analisis yang ada; jangan membuat worker kedua per papan.

## 10. Integrasi data dan sesi

- Papan yang tetap mounted saat panel lain berubah harus mempertahankan state sesuai kontrak sesi.
- Tab/session identity tidak boleh tertukar antarpartai atau antar akun.
- Simpan snapshot hanya melalui mekanisme persistence yang sudah ada.
- Jangan menulis storage pada setiap render atau setiap pointer move.
- Jangan membuat storage key/schema baru tanpa persetujuan.
- Data lama, laporan tersimpan dan draft harus tetap dapat dibuka sesuai kontrak.
- Kegagalan storage harus dibedakan dari posisi kosong atau data belum ada.

## 11. Migrasi menuju satu perilaku bersama

Jika audit menemukan papan yang berbeda:
1. Buat inventaris route dan consumer.
2. Ambil baseline interaksi tiap papan.
3. Bandingkan event, state, rules engine, rendering, animation dan preferences.
4. Klasifikasikan perbedaan sebagai bug, mode policy, desain yang disengaja, atau legacy.
5. Buat tes karakterisasi sebelum perubahan.
6. Tentukan shared contract minimal.
7. Ajukan tahap migrasi kecil kepada pemilik.
8. Pertahankan compatibility paths jika diperlukan.
9. Migrasikan satu consumer/kelompok kecil setiap tahap.
10. Uji semua consumer yang terdampak dan pastikan tidak ada implementasi paralel.

Jangan melakukan pemindahan massal, mengganti API seluruh papan, atau menghapus renderer lama hanya berdasarkan kesamaan tampilan. Setiap migrasi memerlukan persetujuan cakupan dan bukti paritas.

## 12. Larangan integrasi

- Jangan menaruh logika puzzle ke renderer bersama.
- Jangan menaruh aturan catur di fitur Analisa/Teka-Teki secara terpisah.
- Jangan menggabungkan posisi editor bebas dengan langkah legal permainan.
- Jangan membiarkan engine menentukan legalitas UI.
- Jangan membiarkan animasi menjadi sumber posisi.
- Jangan menambahkan premove/jam/server state pada mode yang tidak membutuhkannya.
- Jangan membuat context global baru jika context yang ada sudah memenuhi kontrak.
- Jangan mengubah urutan provider atau identitas context tanpa tes.
- Jangan mengubah penyimpanan/riwayat/format data saat pekerjaan hanya tentang interaksi papan.
