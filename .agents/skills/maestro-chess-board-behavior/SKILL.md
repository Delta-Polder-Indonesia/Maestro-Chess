---
name: maestro-chess-board-behavior
description: Standar bersama perilaku bidak dan papan catur Maestro Chess: aturan langkah, seleksi, drag/tap, legal moves, capture, animasi, highlight, orientasi, aksesibilitas, suara, mode analisis/latihan/editor, integrasi papan lintas halaman, serta audit konsistensi perilaku dan audio antar papan. Gunakan setiap kali membuat, mengubah, mengaudit, atau menyamakan perilaku papan catur dan suaranya.
---

# Maestro Chess — Board & Piece Behavior Standard

## 1. Misi skill

Skill ini adalah **standar perilaku tunggal** untuk seluruh papan catur Maestro Chess. Setiap halaman atau fitur yang menampilkan papan harus menghasilkan interaksi yang konsisten untuk perilaku umum, tanpa menduplikasi aturan catur atau membuat implementasi papan yang saling menyimpang.

Acuan pengalaman interaksi adalah Chess.com. Yang ditiru adalah kualitas dan pola perilakunya—bukan source code, merek, aset, atau keharusan menyalin tampilan visual Chess.com. Identitas visual Maestro Chess tetap mengikuti desain dan komponen repository.

Hasil yang dituju:
- perilaku dasar bidak konsisten di semua papan;
- klik, tap, drag, keyboard, dan touch menghasilkan state yang setara;
- perpindahan bidak terlihat halus dan tidak seperti teleportasi;
- indikator legal move, capture, selected square, last move, check, dan analisis konsisten;
- aturan catur hanya memiliki satu sumber kebenaran;
- mode analisis, teka-teki, editor posisi, dan permainan dapat memiliki kebijakan berbeda tanpa menduplikasi fondasi papan;
- state, animasi, suara, notasi, dan posisi tidak pernah saling bertentangan.

**Aturan utama:** satu fondasi perilaku papan, satu sumber kebenaran posisi/aturan, banyak konfigurasi mode. Jangan membuat papan kedua hanya karena halaman atau fiturnya berbeda.

## 2. Kapan skill ini wajib digunakan

Gunakan skill ini ketika:
- menambah papan catur baru;
- mengubah perilaku bidak atau interaksi papan yang sudah ada;
- memperbaiki drag-and-drop, click-to-move, tap, keyboard, atau touch;
- mengubah legal move dots, capture indicators, highlight, arrows, coordinates, atau board orientation;
- mengubah animasi gerakan, capture, castling, promotion, atau transisi posisi;
- menambah mode latihan, teka-teki, editor posisi, atau permainan;
- menyamakan perilaku papan pada dua halaman atau lebih;
- mengaudit regresi visual/interaksi papan;
- mengaudit kesetaraan perilaku dan konsistensi audio lintas papan;
- mengubah integrasi chess.js, state papan, atau adaptor rendering.

Jangan gunakan skill ini untuk mengubah desain halaman yang tidak menyentuh papan, atau untuk mengubah aturan permainan tanpa kebutuhan yang jelas.

## 3. Prosedur wajib sebelum implementasi

### 3.1 Baca dokumentasi repository

Sebelum mengubah berkas apa pun:
1. Baca `README.md`, `AGENTS.md`, dan `.agents/skills/git-identity/SKILL.md`.
2. Baca `.agents/skills/struktur-fitur-modular/SKILL.md`.
3. Baca `src/halaman/Analisa/README.md`, `src/modul/sesi/README.md`, dan `src/modul/analisis/README.md` jika tersedia.
4. Baca dokumentasi/README fitur yang papan catur-nya akan disentuh.
5. Periksa skill audit `.agents/skills/maestro-chess-audit-review/SKILL.md` bila pekerjaan dimulai dari audit atau review.

Jika dokumen tidak tersedia, catat sebagai tidak ditemukan. Jangan mengarang isinya.

### 3.2 Pahami implementasi terkini

Jangan menganggap nama/path dari catatan lama masih benar. Telusuri implementasi pada branch dan SHA yang sedang dikerjakan:
- komponen yang benar-benar merender 64 petak dan bidak;
- pemilik state posisi, riwayat, giliran, FEN dan PGN;
- event handler click, pointer, drag, touch dan keyboard;
- sumber legal move dan validasi langkah;
- controller animasi dan sinkronisasi render;
- sumber highlight, panah, koordinat dan suara;
- provider/context/hook serta siklus hidupnya;
- pengaturan dan persistensi preferensi;
- seluruh halaman/fitur yang memakai papan atau komponen bersama;
- tes yang mengunci perilaku saat ini.

Dokumentasi halaman Analisa saat ini menyebut papan tetap terpasang saat navigasi layar berubah, mendukung drag sentuh dan dua ketuk, serta navigasi keyboard: Tab memfokuskan papan, tombol panah berpindah petak, Enter/Spasi memilih atau melangkah, Escape membatalkan pilihan atau promosi. Pertahankan kontrak yang benar-benar ada dan verifikasi lagi pada kode terkini; jangan menghapus perilaku ini secara tidak sengaja.

### 3.3 Buat baseline dan batas pekerjaan

Catat branch, HEAD SHA, working tree, halaman, viewport, mode, posisi awal, preferensi, dan perilaku sebelum perubahan. Gunakan fixture posisi sintetis. Jangan menimpa perubahan pengguna.

Audit dahulu jika akar masalah atau cakupan belum jelas. Implementasi hanya untuk hal yang diminta. Jangan menyelipkan redesign, refactor luas, perubahan engine, perubahan data, atau fitur baru.

## 4. Prinsip arsitektur dan sumber kebenaran

### 4.1 Pisahkan tanggung jawab

Pertahankan batas konseptual berikut dengan memanfaatkan modul yang sudah ada:

1. **Chess Rules / Position Model** — posisi, langkah legal, status permainan, FEN, SAN/UCI, castling rights, en passant dan riwayat.
2. **Board Interaction Controller** — seleksi, click/tap, pointer, drag, keyboard, pembatalan dan dispatch intent.
3. **Board View / Renderer** — 64 petak, bidak, orientasi, koordinat dan layout.
4. **Visual State / Indicators** — selected, legal targets, capture targets, last move, check, arrows dan square annotations.
5. **Animation Controller** — transisi posisi visual, capture, castling, promotion dan pembatalan.
6. **Mode Policy** — izin input, warna yang boleh digerakkan, validasi tujuan, puzzle solution, editor atau premove jika didukung.
7. **Board Preferences** — tema, koordinat, suara, animasi, legal move visibility dan preferensi interaksi.
8. **Game/Analysis Integration** — notasi, variasi, navigasi langkah, evaluasi, puzzle state dan data permainan.

Jangan memaksa delapan folder atau modul baru jika struktur saat ini sudah menyediakan pemisahan tersebut. Ini batas tanggung jawab, bukan perintah refactor.

### 4.2 Satu sumber kebenaran aturan

- Gunakan chess.js/aturan posisi yang sudah dipakai repository sebagai sumber legalitas.
- README utama saat ini mematok `chess.js@1.1.0`; verifikasi versi dan lockfile sebelum mengandalkannya.
- Jangan menulis ulang algoritma legal move di komponen React, CSS, event handler, atau tiap halaman.
- Jangan menggunakan daftar gerak visual sebagai validasi.
- Semua jalur input (click, drag, touch, keyboard, premove bila ada) harus berakhir pada satu jalur validasi/dispatch langkah.
- Setelah langkah diterima, posisi baru harus menjadi sumber untuk render, FEN, notasi, riwayat, evaluasi dan indikator.
- Jika aturan belum didukung engine saat ini, jangan membuat perkiraan sendiri. Laporkan kebutuhan dan minta keputusan teknis.

### 4.3 Satu fondasi bersama, konfigurasi per mode

Papan lintas halaman harus memakai perilaku umum yang sama. Perbedaan harus berasal dari konfigurasi kebijakan mode yang eksplisit, bukan conditional acak tersebar di komponen.

Contoh kemampuan mode:
- apakah pengguna boleh memindahkan bidak;
- warna/bidak mana yang dapat dipilih;
- apakah langkah harus legal menurut giliran;
- apakah legal move dots ditampilkan;
- apakah posisi boleh diedit bebas;
- apakah langkah harus cocok dengan solusi puzzle;
- apakah variasi/undo/redo diizinkan;
- apakah premove tersedia;
- apakah suara, animasi, koordinat, panah dan highlight aktif.

Mode yang belum tersedia tidak boleh dianggap sudah diimplementasikan.

## 5. Kontrak perilaku enam jenis bidak

Semua input dan indikator harus mengikuti aturan standar catur. Aturan detail tetap divalidasi engine; daftar berikut adalah kontrak perilaku yang wajib dicakup.

### 5.1 Raja — King
- Bergerak satu petak ke delapan arah jika petak tujuan sah.
- Tidak boleh pindah ke petak yang diserang lawan.
- Tidak boleh bersebelahan dengan raja lawan.
- Dapat rokade pendek atau panjang hanya jika seluruh hak dan kondisi rokade terpenuhi.
- Rokade tidak sah ketika raja sedang skak, melewati petak yang diserang, atau berakhir pada petak yang diserang.
- Raja dan benteng harus berpindah sebagai satu langkah logis.
- Hak rokade hilang sesuai aturan ketika raja/benteng terkait bergerak atau benteng awal tertangkap.
- Indikator check harus menunjuk raja yang benar, bukan sekadar petak raja yang terakhir dipilih.

### 5.2 Menteri — Queen
- Bergerak horizontal, vertikal, dan diagonal sejauh jalur kosong.
- Tidak melompati bidak.
- Dapat menangkap bidak lawan pada petak tujuan yang sah.
- Tidak boleh berakhir pada petak yang ditempati bidak sendiri atau membuat rajanya sendiri skak.

### 5.3 Benteng — Rook
- Bergerak horizontal atau vertikal sepanjang jalur kosong.
- Tidak melompati bidak.
- Dapat menangkap bidak lawan pada petak tujuan.
- Hak rokade terkait harus dikelola oleh position model, bukan UI.

### 5.4 Gajah — Bishop
- Bergerak diagonal sepanjang jalur kosong.
- Tidak melompati bidak.
- Tetap berada pada warna petak yang sama sepanjang gerak normal.
- Dapat menangkap bidak lawan pada petak tujuan yang sah.

### 5.5 Kuda — Knight
- Bergerak pola L: dua petak pada satu sumbu dan satu petak pada sumbu lainnya.
- Dapat melompati bidak lain.
- Tidak boleh mendarat pada petak yang ditempati bidak sendiri.
- Dapat menangkap bidak lawan pada petak tujuan yang sah.

### 5.6 Pion — Pawn
- Bergerak satu petak ke depan sesuai warna.
- Dapat maju dua petak dari posisi awal hanya jika kedua petak kosong dan syarat terpenuhi.
- Menangkap satu petak diagonal ke depan.
- Tidak bergerak mundur dan tidak menangkap lurus.
- Mendukung en passant hanya pada kondisi dan jendela langkah yang sah.
- Saat mencapai rank terakhir, memerlukan promosi ke queen, rook, bishop, atau knight.
- Promosi harus tercatat pada posisi, notasi, riwayat, FEN dan variasi dengan benar.
- Underpromotion harus tersedia jika mode dan UI mendukung promosi penuh; jangan memaksa queen tanpa kebijakan eksplisit.

### 5.7 Kondisi permainan
Validasi pula:
- check dan checkmate;
- stalemate;
- insufficient material;
- threefold/fivefold repetition;
- 50-move/75-move rules;
- draw claims bila mode mendukung;
- game termination dan posisi terminal.

Jangan mencampur kondisi terminal permainan dengan status puzzle selesai atau analisis dihentikan.

## 6. Kontrak interaksi papan

### 6.1 Select dan deselect
- Klik/tap bidak sendiri yang dapat digerakkan memilih bidak.
- Bidak terpilih memiliki indikator yang jelas.
- Klik/tap bidak terpilih lagi membatalkan seleksi.
- Klik/tap petak kosong yang bukan tujuan legal membatalkan seleksi sesuai kebijakan mode.
- Memilih bidak sendiri lain mengganti seleksi.
- Klik/tap bidak lawan hanya menjadi capture jika petak tersebut legal; selain itu ikuti kebijakan deselect/select mode tanpa mengirim langkah ilegal.
- Seleksi tidak boleh mengubah posisi, riwayat, giliran, FEN atau evaluasi.

### 6.2 Click-to-move / tap-to-move
- Input pertama memilih bidak.
- Input kedua pada tujuan legal mengirim satu intent langkah.
- Input kedua pada tujuan ilegal tidak boleh mengubah posisi.
- Input pada petak sumber/tujuan yang sama harus konsisten dengan kebijakan deselect.
- Dua ketukan mobile harus memiliki perilaku yang setara dengan click-to-move desktop.
- Jangan menganggap tap kedua sebagai double-click browser; gunakan urutan pointer/touch yang stabil.

### 6.3 Drag-and-drop
- Bidak mengikuti pointer/touch secara visual saat drag tanpa mengubah posisi logis.
- Gunakan pointer lifecycle yang konsisten: start, move, release, cancel, lost capture.
- Drag dimulai hanya dari bidak yang dapat digerakkan menurut mode.
- Petak tujuan legal memberi feedback; tujuan ilegal tidak boleh menerima langkah.
- Lepas pada tujuan legal mengirim satu intent langkah.
- Lepas di luar papan, di luar petak, pada tujuan ilegal, atau membatalkan gesture mengembalikan bidak ke posisi asal dengan transisi yang konsisten.
- Jangan meninggalkan bidak duplikat, hilang, atau berada di posisi visual yang tidak sesuai state.
- Cegah event click setelah drag menghasilkan langkah kedua.
- Tangani pointer capture dan cleanup saat unmount, tab berubah, pointercancel atau orientasi layar berubah.
- Drag dan click-to-move harus dapat hidup berdampingan sesuai preferensi dan kemampuan perangkat.

### 6.4 Touch
- Tap-to-move harus dapat digunakan tanpa drag.
- Drag touch harus memiliki target petak yang akurat dan tidak memicu scroll halaman secara tidak sengaja ketika gesture dimulai di bidak.
- Jangan memblokir pinch zoom atau scroll di luar area papan.
- Tangani pointercancel, gesture yang terputus, perubahan orientasi dan jari keluar dari papan.
- Ukuran petak dan target interaksi harus memadai di layar kecil.
- Jangan mengandalkan hover untuk menyampaikan informasi penting di perangkat touch.

### 6.5 Keyboard
Pertahankan kontrak keyboard yang sudah didokumentasikan dan diverifikasi:
- Tab dapat memfokuskan papan melalui urutan fokus normal.
- Arrow keys memindahkan fokus/kursor petak.
- Enter/Space memilih bidak atau mengonfirmasi petak tujuan.
- Escape membatalkan seleksi atau menutup/membatalkan pemilih promosi sesuai state.
- Fokus petak terlihat jelas dan tidak hilang ketika papan berubah.
- Koordinat/nama bidak/petak tersedia melalui accessible name yang bermakna.
- Jangan mengambil alih tombol panah global ketika fokus berada di input, textarea, menu atau kontrol lain.
- Jangan membuat keyboard trap.
- Perilaku keyboard harus diuji tanpa mouse.

### 6.6 Input concurrency
- Satu interaksi menghasilkan paling banyak satu langkah.
- Saat langkah sedang commit/animasi, input berikutnya mengikuti kebijakan yang jelas: dikunci singkat atau diantrekan hanya jika memang dirancang.
- Jangan menerima click, drag dan keyboard yang saling tumpang tindih sebagai beberapa langkah.
- Gunakan identitas posisi/versi state untuk menolak event stale.
- Ketika halaman/mode berganti, batalkan gesture dan bersihkan state sementara tanpa menghapus state permainan yang harus dipertahankan.

## 7. Legal move dan indikator interaksi

### 7.1 Legal move indicators
- Saat bidak dipilih, tampilkan semua tujuan legal jika preferensi/mode mengizinkan.
- Tujuan kosong menggunakan indikator titik atau bentuk netral yang konsisten.
- Tujuan capture menggunakan indikator berbeda yang mudah dibedakan.
- Jangan tampilkan tujuan yang hanya tampak geometris tetapi tidak legal karena pin, check, blocking atau aturan khusus.
- Indikator berasal dari hasil rules engine untuk posisi saat ini.
- Hapus/perbarui indikator setelah move, deselect, flip yang mengubah koordinat visual, pergantian posisi atau perubahan mode.
- Preferensi Show Legal Moves boleh menonaktifkan indikator tanpa mengubah validasi langkah.

### 7.2 Highlight
Standarkan layer dan prioritas:
- selected square;
- source/destination last move;
- legal destinations;
- capture target;
- check/checkmate king square;
- keyboard focus;
- hover/drag target;
- puzzle feedback;
- premove (hanya jika mode live mendukung);
- custom analysis square highlights.

Jika beberapa indikator bertumpuk, tentukan prioritas visual agar selected/focus/check tidak tertutup. Warna bukan satu-satunya pembeda; gunakan bentuk, outline, pola atau label bila perlu.

### 7.3 Last move
- Sorot petak asal dan tujuan langkah terakhir.
- Untuk castling, representasikan gerakan raja dan benteng tanpa membuat sorotan membingungkan.
- Untuk en passant, sorot petak asal dan tujuan pion; capture square khusus dapat diberi penanda bila dibutuhkan.
- Untuk promotion, sorot langkah pion dan tampilkan bidak hasil promosi.
- Saat navigasi ke langkah lama, last move mengikuti node riwayat yang sedang aktif, bukan langkah terbaru global.
- Saat posisi FEN tanpa riwayat dibuka, jangan mengarang last move.

### 7.4 Check dan terminal state
- Check menandai raja yang sedang diserang.
- Checkmate harus dibedakan dari check biasa.
- Stalemate/remis/hasil akhir menggunakan status mode/game, bukan mengandalkan warna petak saja.
- Jangan menampilkan check pada raja yang salah karena perspektif papan dibalik.

### 7.5 Arrows dan square annotations
- Panah analisis memiliki sumber/tujuan koordinat logis yang stabil.
- Panah tidak boleh menghalangi klik atau drag bidak.
- Dapat dibedakan berdasarkan kategori jika fitur sudah ada: variasi, best move, ancaman, atau anotasi pengguna.
- Highlight petak manual tidak boleh mengubah posisi atau riwayat.
- Gestur mouse sekunder/right-click boleh digunakan untuk panah/highlight jika tidak bertabrakan dengan menu konteks dan perilaku yang sudah ada.
- Di touch, sediakan cara yang eksplisit jika fitur anotasi tersedia; jangan bergantung pada right-click.
- Hapus/pertahankan anotasi mengikuti kontrak navigasi dan mode yang berlaku.

## 8. Animasi gerakan dan sinkronisasi

### 8.1 Prinsip
- Posisi logis berubah melalui rules/state layer; animasi hanya mempresentasikan transisi.
- Bidak harus terlihat bergerak dari petak asal ke tujuan, bukan hilang lalu muncul seketika kecuali animasi dinonaktifkan atau reduced motion aktif.
- Tidak boleh ada dua representasi bidak yang terlihat menetap setelah animasi.
- Animasi tidak menentukan legalitas langkah.
- Render akhir harus identik dengan posisi state setelah animasi selesai.

### 8.2 Jenis animasi
Standarkan dan uji:
- piece movement;
- capture (bidak tertangkap keluar dari papan dengan transisi yang tidak mengganggu);
- castling (raja dan benteng bergerak sinkron sebagai satu langkah);
- en passant (pion target dihapus dari petak yang benar);
- promotion (pion berubah menjadi bidak promosi tanpa flash/duplikasi);
- undo/redo;
- navigasi langkah/variasi;
- reset/load FEN;
- flip board;
- invalid drop/cancel;
- check/checkmate/game result feedback;
- puzzle success/failure bila mode mendukung.

### 8.3 Aturan teknis
- Animasi memiliki durasi/easing yang konsisten dan dapat dikonfigurasi jika ada preferensi.
- Hindari animasi bertumpuk saat langkah baru, undo, flip atau navigation terjadi.
- Setiap animasi harus memiliki lifecycle/cancellation yang jelas.
- Gunakan identitas move/position untuk menghindari callback animasi lama memodifikasi tampilan state baru.
- Saat posisi dimuat ulang, navigasi jauh, unmount atau mode berubah, batalkan animasi lama dan render state final.
- Jangan mengunci input tanpa batas waktu jika animationend tidak terpanggil; sediakan fallback yang aman.
- Hormati `prefers-reduced-motion` dan pengaturan animasi pengguna.
- Animasi nonaktif harus tetap menghasilkan hasil akhir yang sama secara sinkron.
- Hindari layout thrashing, forced reflow, dan timer per petak.
- Jangan menambahkan dependency animasi baru tanpa persetujuan.

### 8.4 Urutan commit dan render
Tetapkan satu urutan yang konsisten:
1. terima intent input;
2. verifikasi identitas posisi dan kebijakan mode;
3. validasi langkah pada rules engine;
4. commit posisi/riwayat satu kali;
5. turunkan notasi, indikator, evaluasi dan suara dari event/state yang sama;
6. animasikan transisi visual dari posisi sebelumnya ke posisi baru;
7. selesaikan/cancel animasi dan pastikan render final sesuai state.

Jika arsitektur yang ada menggunakan urutan berbeda, petakan dahulu dan jangan mengubah urutan tanpa tes karakterisasi.

## 9. Perilaku khusus aturan langkah

### 9.1 Capture
- Capture hanya terjadi pada tujuan legal.
- Bidak yang ditangkap hilang dari papan tepat satu kali.
- Material/captured pieces diperbarui dari move event yang sama.
- En passant menghapus pion pada petak capture yang benar, bukan petak tujuan.
- Jangan menghapus bidak saat drag dimulai.

### 9.2 Castling
- Click-to-move king ke petak rokade dan drag king harus menghasilkan hasil setara sesuai kebijakan.
- Bila ada pilihan metode rokade, kebijakan tersebut eksplisit dan konsisten.
- Benteng tidak boleh bergerak sebagai langkah terpisah ketika rokade diproses.
- Animasi kedua bidak sinkron; undo mengembalikan keduanya.

### 9.3 En passant
- Legalitas bergantung pada langkah pion lawan sebelumnya dan hanya berlaku pada jendela yang sah.
- UI tidak boleh menampilkan capture target yang sudah kedaluwarsa.
- Riwayat, FEN dan undo harus mempertahankan target en passant yang benar.

### 9.4 Promotion
- Saat pion mencapai rank terakhir, hentikan penyelesaian input biasa dan buka promotion chooser sesuai mode.
- Pilihan queen, rook, bishop, knight harus jelas, dapat diakses keyboard/touch, dan sesuai warna pion.
- Escape membatalkan chooser sesuai kontrak mode; jangan meninggalkan pion pada rank terakhir tanpa keputusan jika aturan mengharuskan promosi.
- Tidak boleh mengirim langkah promosi dua kali.
- Undo/redo, SAN, FEN, variasi, evaluasi dan animasi harus mencerminkan jenis promosi yang dipilih.
- Jika mode memiliki auto-queen, itu preferensi eksplisit dan tetap dapat melakukan underpromotion melalui mekanisme yang tersedia.

### 9.5 Undo, redo dan variasi
- Undo/redo mengubah posisi melalui model riwayat, bukan manipulasi DOM.
- Navigasi langkah harus sinkron dengan papan, notasi, evaluasi dan variasi.
- Membuat langkah baru dari node lama mengikuti aturan branch history yang sudah digunakan fitur; jangan diam-diam menghapus variasi tersimpan.
- Papan tidak boleh menampilkan posisi satu langkah lebih maju/mundur dibanding notasi aktif.

## 10. Mode papan dan batas kemampuan

Fondasi umum sama; kebijakan tiap mode berbeda. Periksa implementasi nyata sebelum memilih mode.

### 10.1 Mode Analisis
- Pengguna dapat memindahkan bidak untuk mengeksplorasi variasi sesuai model analisis.
- Posisi, notasi, variasi, evaluasi dan navigasi harus sinkron.
- Undo/redo dan kembali ke posisi awal mengikuti riwayat/variasi.
- Engine result lama tidak boleh diterapkan ke posisi baru.
- Langkah manual/FEN harus mempertahankan semantik riwayat yang ada.
- Jangan menganggap mode analisis sama dengan permainan kompetitif; premove/jam tidak otomatis relevan.

### 10.2 Mode Teka-Teki / Latihan
- Input papan tunduk pada aturan puzzle: sisi yang harus bergerak, solusi yang diharapkan, respons lawan otomatis, dan status selesai/gagal.
- Langkah legal secara catur belum tentu benar sebagai jawaban puzzle.
- Feedback benar/salah harus berasal dari puzzle controller, bukan dari warna highlight semata.
- Animasi respons lawan harus sinkron dengan urutan solusi.
- Retry/reset mengembalikan posisi, langkah, indikator dan status puzzle ke titik awal yang benar.
- Jangan membocorkan langkah solusi jika mode tidak mengizinkannya.
- Jangan mengubah aturan umum papan hanya untuk menyelesaikan satu teka-teki.

### 10.3 Mode Editor / Set Up Position
- Mode editor harus dipisahkan secara eksplisit dari mode bermain.
- Mendukung penempatan, pemindahan dan penghapusan bidak sesuai UI yang tersedia.
- Pilihan warna giliran, hak rokade, en passant, reset dan clear board mengikuti kemampuan editor.
- Editor boleh melewati aturan gerakan normal untuk menyusun posisi, tetapi harus memberi validasi posisi yang jelas.
- Jangan mengirim operasi editor melalui jalur move normal jika operasi tersebut bukan langkah catur.
- FEN yang dihasilkan harus konsisten dengan konfigurasi posisi.
- Posisi tidak sah tidak boleh diam-diam dinormalisasi menjadi posisi lain.

### 10.4 Mode Live Game (hanya jika kelak benar-benar ada)
- Validasi giliran, warna pemain, jam, server acknowledgement dan game result.
- Jangan menganggap langkah terkirim berhasil sebelum state authoritative mengonfirmasi sesuai arsitektur.
- Premove adalah intent terpisah, bukan langkah legal yang sudah commit.
- Premove dapat batal jika setelah lawan bergerak kondisi tidak lagi sah.
- Premove harus ditandai visual berbeda dan tidak boleh mengubah posisi sebelum dieksekusi.
- Jam, jaringan, reconnect dan server state memerlukan kontrak tersendiri.
- Jangan menambahkan premove atau jam pada aplikasi analisis hanya karena Chess.com memilikinya.

### 10.5 Perbedaan mode bukan perbedaan fondasi
Setiap mode harus mengonfigurasi:
- input yang diizinkan;
- sisi/bidak yang dapat dipilih;
- aturan legalitas;
- aturan validasi jawaban;
- perilaku undo/reset;
- animasi dan suara;
- indikator yang ditampilkan;
- respons setelah move;
- lifecycle ketika mode berubah.

Mode tidak boleh membuat implementasi drag, click, koordinat, renderer atau aturan catur kedua.

## 11. Orientasi, koordinat dan layout papan

- Flip board hanya mengubah transformasi/perspektif visual; posisi logis, FEN, SAN, riwayat dan warna bidak tidak berubah.
- Semua koordinat interaksi harus diterjemahkan melalui satu fungsi pemetaan visual↔aljabar yang benar.
- Drag, click, keyboard, arrows, highlight dan coordinates harus menggunakan pemetaan orientasi yang sama.
- Setelah flip, fokus/seleksi/drag state harus dipertahankan atau dibersihkan sesuai kontrak yang eksplisit; jangan membuat koordinat stale.
- Koordinat file a–h dan rank 1–8 harus benar untuk kedua orientasi.
- Pilihan lokasi koordinat (di dalam, luar, tersembunyi) hanya diterapkan jika pengaturan tersedia.
- Resize harus menjaga rasio papan 1:1 dan hit testing harus sesuai ukuran aktual.
- Papan responsif tidak boleh memotong petak, bidak, menu promosi atau kontrol penting.
- Jangan mengubah ukuran, warna, tema atau layout papan tanpa permintaan desain.

## 12. Preferensi, tema dan suara

### 12.1 Preferensi
Jika pengaturan tersedia, gunakan satu sumber preferensi bersama untuk:
- board theme;
- piece theme;
- koordinat;
- show legal moves;
- highlight last move;
- move method (drag, click squares, atau keduanya);
- piece animation/duration;
- move sounds dan sound theme;
- board orientation/white-at-bottom jika memang didukung.

Jangan menambahkan preferensi baru atau mengganti storage key/schema tanpa persetujuan dan pemeriksaan kompatibilitas. Preferensi tampilan tidak boleh mengubah aturan catur.

### 12.2 Tema
- Tema papan dan bidak hanya mengubah tampilan, bukan hit testing atau aturan.
- Kontras bidak/petak harus cukup untuk membedakan warna dan status.
- Aset harus berasal dari lisensi/sumber yang sudah diizinkan repository.
- Jangan menyalin aset Chess.com atau mengklaim desainnya milik Maestro Chess.

### 12.3 Suara
- Suara move/capture/check/game-end hanya dipicu oleh event/state yang benar.
- Jangan memutar suara untuk drag start, invalid move atau rerender.
- Hormati toggle suara dan browser autoplay policy.
- Jangan memuat ulang audio asset pada setiap langkah.
- Tangani audio belum siap atau gagal tanpa menggagalkan langkah catur.
- Hindari suara ganda akibat event handler ganda atau render ulang.
- Katalog peristiwa audio (SND-01…SND-20), aturan pemicu, dan prosedur auditnya ada di [Standar Audit Perilaku Papan Catur dan Konsistensi Audio](references/standar-audit-perilaku-papan-catur.md). Pengecualian yang disetujui dicatat di [README.md](README.md).

## 13. Aksesibilitas dan input alternatif

- Gunakan semantik dan accessible name yang menjelaskan papan, petak, bidak, pilihan dan status.
- Sediakan keyboard interaction yang setara dengan pointer untuk operasi utama.
- Fokus harus terlihat, dapat dipulihkan, dan tidak hilang setelah langkah.
- Status check, promotion, puzzle feedback dan error harus dapat diumumkan secara tepat tanpa membanjiri screen reader.
- Jangan mengandalkan warna saja untuk legal, capture, check, last move atau puzzle success.
- Hormati reduced motion.
- Pastikan zoom, high contrast dan ukuran teks tidak membuat papan/controls tidak dapat digunakan.
- Hindari aria-live yang mengumumkan seluruh 64 petak setiap render.
- Jangan menambahkan role/ARIA yang bertentangan dengan semantik native.
- Uji keyboard-only dan, jika tersedia, screen reader; scanner otomatis bukan pengganti uji interaksi.

## 14. Konsistensi lintas halaman dan fitur

Untuk semua halaman yang memakai papan:
- gunakan fondasi renderer/interaksi/aturan bersama yang sudah ada;
- gunakan satu mapping koordinat;
- gunakan satu format event move;
- gunakan satu kontrak indikator;
- gunakan satu sistem animasi;
- gunakan preferensi bersama;
- gunakan komponen promotion chooser dan dialog yang konsisten jika dibutuhkan;
- pastikan cleanup dan lifecycle sama;
- bedakan hanya kebijakan mode dan konteks fitur.

Bila ditemukan dua implementasi papan:
1. petakan semua konsumen, fitur dan perbedaan perilaku;
2. tentukan mana fondasi yang aktif dan mana yang legacy;
3. karakterisasi kedua perilaku;
4. identifikasi gap dan kontrak yang harus dipertahankan;
5. ajukan rencana penyatuan minimal;
6. tunggu persetujuan sebelum refactor atau penghapusan;
7. jangan membuat shim atau barrel publik baru tanpa kebutuhan dan tes batas.

Skill struktur modular wajib dipatuhi. Logika lintas fitur diletakkan pada modul bersama yang sesuai melalui fasad publiknya; jangan menyalin logika ke setiap halaman. Jangan memindahkan file atau mengubah ekspor hanya demi memaksakan struktur ideal.

## 15. Standar pengujian dan penerimaan

Baca `.agents/skills/maestro-chess-board-behavior/references/verification-matrix.md` untuk matriks pengujian lengkap. Untuk audit lintas papan dan konsistensi audio, gunakan [Standar Audit Perilaku Papan Catur dan Konsistensi Audio](references/standar-audit-perilaku-papan-catur.md); temuan dan pengecualian yang belum dibenarkan tidak boleh dinyatakan lulus, dan setiap pengecualian yang disetujui dicatat di [README.md](README.md). Minimal, perubahan papan harus diuji pada:
- seluruh enam bidak dan kondisi legal/ilegal;
- click, tap, drag, keyboard, cancel dan input ganda;
- capture, castling, en passant, promotion;
- legal indicators, selected, last move, check dan annotations;
- animation, reduced motion dan state interruption;
- flip board dan koordinat;
- mode yang disentuh;
- desktop, tablet dan mobile;
- regresi halaman lain yang menggunakan papan.

Gunakan chess.js/fixture untuk unit dan integration test; gunakan browser nyata untuk gesture, rendering, animasi, focus, ukuran dan touch jika tersedia. Mock bukan bukti browser behavior.

### Gerbang penerimaan
Perubahan hanya dapat dinyatakan selesai jika:
1. posisi akhir benar dan sesuai rules engine;
2. semua input menghasilkan hasil yang konsisten;
3. tidak ada teleportasi/duplikasi bidak atau animasi stale;
4. indikator berasal dari state yang benar;
5. papan sinkron dengan notasi/riwayat/evaluasi;
6. flip tidak mengubah posisi logis;
7. mode lain tidak mengalami regresi;
8. keyboard/touch tetap dapat digunakan;
9. tes yang relevan lulus;
10. keterbatasan browser/perangkat yang belum diuji dinyatakan.

Jangan mengklaim seluruh papan setara Chess.com hanya karena satu halaman lulus tes.

## 16. Batas perubahan dan aturan kerja

- Jangan mengubah fitur, tampilan, warna, ukuran, copywriting, layout atau perilaku yang tidak diminta.
- Jangan membuat papan/engine/validator kedua.
- Jangan menambah dependency tanpa persetujuan.
- Jangan mengubah format FEN/PGN, storage, preferensi, atau kontrak sesi tanpa persetujuan.
- Jangan menganggap premove, jam live, chat, matchmaking, atau server game termasuk fitur Maestro Chess saat ini.
- Jangan menyalin kode/aset proprietary Chess.com.
- Jangan menghapus implementasi lama sebelum semua pemanggil dan kompatibilitas terbukti.
- Ikuti `AGENTS.md`, skill Modular Monolith, dan skill identitas Git.
- Untuk pekerjaan audit saja, jangan mengubah kode.
- Untuk implementasi, lakukan hanya cakupan yang diminta, uji, lalu laporkan perubahan dan keterbatasan.
- Commit/push hanya jika diminta. Gunakan PR berjudul `ruang kerja`, verifikasi identitas pemilik, dan jangan merge tanpa instruksi eksplisit.

## 17. Dokumen pendukung

Baca referensi sesuai kebutuhan:
- [Aturan bidak, posisi dan state](references/rules-and-state.md)
- [Interaksi, indikator dan animasi](references/interaction-and-animation.md)
- [Mode papan dan integrasi lintas fitur](references/modes-and-integration.md)
- [Matriks verifikasi dan acceptance criteria](references/verification-matrix.md)
- [Standar audit perilaku papan dan konsistensi audio](references/standar-audit-perilaku-papan-catur.md)
- [Kebijakan pengecualian perilaku papan](README.md)
- [Referensi perilaku Chess.com dan batas adaptasi](references/chesscom-reference.md)

## 18. Prinsip akhir

Papan yang baik bukan sekadar papan yang dapat menampilkan bidak. Ia harus menjaga kesesuaian antara aturan, posisi, input, animasi, indikator, notasi, aksesibilitas dan konteks mode.

**Semua papan Maestro Chess wajib konsisten pada fondasi perilakunya. Perbedaan hanya boleh muncul dari kebijakan mode yang eksplisit dan disengaja.**
