# Fondasi papan bersama

Fasad `index.js` mengekspor geometri murni; `src/components/chess/PapanVisual.jsx` menyediakan kerangka dan primitive visual papan. `chess.js@1.1.0` tetap sumber legalitas; geometri dan controller tidak memeriksa apakah langkah legal.

## Geometri yang tersedia

- `petakKeGrid(petak, orientasi)` → `{kolom, baris}` dengan titik asal kiri atas dan rentang 0–7, atau `null` untuk input tidak valid. Petak adalah `a1`–`h8`; orientasi persis `w` atau `b`.
- `gridKePetak(kolom, baris, orientasi)` adalah inversnya dan mengembalikan `null` untuk bilangan non-integer/di luar papan atau orientasi invalid.
- `titikKePetak(x, y, rect, orientasi)` menerima koordinat client dan `{left, top, width, height}` dalam satuan CSS pixel. Kiri/atas inklusif, kanan/bawah eksklusif; pointer di luar, ukuran tidak positif dan nilai non-finite menghasilkan `null`. Rect dapat tidak persegi. Pembacaan DOM/resize tetap tanggung jawab pemanggil.

- `daftarGridPapan(orientasi)` menyediakan 64 entri `{petak, kolom, baris}` dalam urutan layar; orientasi invalid menghasilkan array kosong. `petakTerang(kolom, baris)` menentukan pola terang/gelap layar; `pusatPetak` mengembalikan pusat dalam viewBox dan mempertahankan fallback adapter lama.

`TekaTeki/papan/geometriPapan.js` adalah adapter API lama untuk urutan dan pusat petak. Ia mempertahankan perilaku orientasi lama (semua nilai selain `w` diperlakukan sebagai hitam); API baru hanya menerima `w` atau `b`. Hit-test Report juga memakai `titikKePetak`.

## Visual dan adapter

`PapanVisual` merender `div` dengan slot `sebelum`, daftar `petak`, lalu `sesudah`, meneruskan ref dan atribut DOM. Primitive `petak(jenis, atribut, ...lapisan)` dan `sorot(jenis, atribut)` membuat node langsung tanpa wrapper; `sorotan` mengurutkan lapisan berdasarkan nilai prioritas unik, dari rendah ke tinggi; `bidak({komponen, ...atribut})` memakai normalisasi `propertiBidak` yang sama dengan `ChessPiece`; `panah(jenis, atribut, komponen?)` merender polygon atau `Arrow`. Callback, pemilihan slot dan z-index tetap disediakan adapter agar target fokus, hit-test dan animasi tidak berubah. `setBidak`, `PieceSVG`, `Arrow` dan hook ukuran yang sudah ada tetap digunakan.

Teka-Teki/Papan Analisis/Editor memakai grid dalam akar pointer; Report memakai grid sebagai akar. `sorotTekaTeki`, `sorotReport`, `panahTekaTeki` dan `panahReport` di `PapanVisual` memilih dan mengurutkan lapisan berdasarkan state yang diberikan adapter, tanpa mengambil alih state atau gesture. Prioritas Teka-Teki: langkah terakhir → petunjuk → salah → skak → seleksi → tanda, lalu koordinat/bidak dan target; panah berada di luar grid. Report: promosi mengalahkan sorot langkah terakhir, sementara seleksi hanya digunakan jika langkah terakhir tidak disorot; ikon, bidak dan panah mempertahankan z-index asal. Urutan DOM slot saja tidak mengalahkan stacking CSS.

Geometri panah poligon dipusatkan di `src/modul/papan/panah.js`, tersedia melalui fasad modul dan ekspor kompatibilitas `TekaTeki/papan/geometriPapan.js`. `Arrow` memakai klasifikasi gerak kuda yang sama dan menawarkan `points`/`poligon` untuk jalur poligon. Kedua **varian visual** tetap berbeda: Report memakai `Arrow` berbasis piksel/garis, Teka-Teki memakai poligon viewBox; mengganti rumus satu dengan lainnya akan mengubah bentuk/ukuran dan tidak dilakukan tanpa keputusan visual. Adapter masih menyediakan ukuran, tema, slot, label, state dan callback; ini bukan penggabungan controller atau jaminan pixel identik antar fitur.

## Interaksi bersama

`interaksi.js` menyediakan state gesture murni `mulaiSeretPapan`, `perbaruiSeretPapan`, `akhiriSeretPapan` dan `batalkanSeretPapan`. Mode `jarak` memakai ambang default >5 CSS pixel; mode `petak` mencatat perpindahan petak untuk mempertahankan perilaku Report. Perpindahan tetap tercatat setelah kembali ke asal. `pointerSeretCocok` memeriksa identitas pointer; `tangkapPointer` dan `lepasPointer` menangani capture yang tidak tersedia atau sudah dilepas. `petakKeyboard` menggunakan geometri dan orientasi; `buatIntentLangkah` membuat `{from, to, promotion?}` tanpa memeriksa legalitas.

`buatControllerInteraksi()` mengelola satu gesture aktif, `mulai`/`gerak`/`lepas`/`batal`, pointer capture, listener yang didaftarkan melalui `pasangListeners` dan pembersihannya, serta flag klik kompatibilitas (`tundaKlik`, `ambilKlik`, `resetKlik`). Pointer lain tidak dapat menggerakkan, melepas atau membatalkan gesture. `aksiPilihan` mengklasifikasi seleksi, tujuan dan pembatalan menurut kemampuan yang diberikan adapter. Adapter mempertahankan perbedaan jalur DOM: Report mengirim mouse dan pointer melalui listener dokumen; Teka-Teki/Editor meneruskan pointer dari akar dan mengatur pencegatan klik dokumen. Penentuan waktu penekanan klik serta kebijakan seleksi spesifik tetap di adapter. Pergantian FEN/orientasi membatalkan drag aktif; aturan editor, legalitas, promosi, solusi dan suara tetap di fitur. API ini tidak mengubah jenis event editor.

## Gerakan dan animasi

`buatTransisiLangkah(fen, intent)` membuat posisi baru lewat `chess.js`, mengembalikan `{game, hasil, fen}`, dan meneruskan error langkah atau FEN invalid ke adapter. `periksaIntentLangkah(game, intent)` memeriksa daftar legal chess.js tanpa mengubah posisi dan mengklasifikasikan `legal`, `ilegal`, atau `promosi`. Pemilik riwayat, keputusan solusi, editor dan audio tetap pada fitur; modul ini tidak memutar suara. Report, penilai Teka-Teki dan riwayat Papan Analisis memakai transisi bersama.

`gerak.js` menyediakan deteksi visual perubahan FEN, asal eksplisit, durasi dan geometri luncuran; ini adalah heuristik presentasi, bukan validator legalitas. `TekaTeki/papan/animasiBidak.js` tetap menjadi ekspor kompatibilitas untuk consumer lama. `buatControllerAnimasi()` mengelola WAAPI, penggantian dan pembatalan per elemen, pembersihan gaya/ghost dan seluruh animasi papan. Adapter masih memilih elemen, keyframe, kecepatan, status promosi dan kebijakan navigasi. Perubahan posisi cepat, flip, nonaktif dan unmount membatalkan animasi lama. Suara tetap dipicu sekali oleh pemilik event masing-masing, bukan controller animasi.

## Kontrak integrasi yang dituju (belum diimplementasikan)

- Consumer memiliki posisi/FEN dan orientasi; papan menerima snapshot dan mengeluarkan intent, bukan mengubah riwayat/posisi bisnis sendiri. Pergantian snapshot membatalkan gesture atau promosi yang terikat pada snapshot lama.
- Intent langkah `{from, to, promotion?}` terpisah dari intent editor untuk meletakkan atau memindah bidak. Editor boleh menyimpan draft invalid; core tidak memaksakan legalitas catur pada operasi editor.
- Hasil harus membedakan langkah ilegal menurut chess.js, permintaan promosi, pembatalan, dan langkah legal yang diserahkan ke consumer. Keputusan apakah langkah legal cocok solusi hanya milik sesi teka-teki, bukan core.
- Pemilihan promosi tidak menerbitkan langkah sebelum pilihan dibuat; Escape/pergantian posisi membatalkan tanpa mengirim intent lama. Visual preview tidak mengubah FEN logis.
- Suara harus berasal dari satu pemilik event per aksi setelah hasil diketahui; consumer tetap mengendalikan kebijakan bunyi otomatis, mute dan konsekuensi soal. Bentuk event dan mekanisme deduplikasi belum difinalkan dan belum mengubah pemicu saat ini.

Kontrak target ini adalah batas tanggung jawab untuk tahap berikutnya, bukan klaim dukungan runtime. Sebelum implementasi API intent/event, karakterisasi setiap adapter dan pilih representasi berdasarkan consumer aktual; jangan memindahkan aturan sesi atau menggandakan playback.

## Integrasi consumer

- Report Analisa memakai `PapanVisual`, controller interaksi/animasi dan transisi langkah bersama. Navigasi, variasi, evaluasi engine, anotasi dan suara Report tetap di fitur; pemrosesan engine membangun snapshot chess.js melalui transisi yang sama.
- Teka-Teki memakai adapter `PapanTekaTeki`/`PapanInteraktif`, lalu `penilai` membandingkan langkah legal dengan solusi. Suara pemain, balasan dan langkah ilegal tetap dimiliki sesi; penyiapan posisi suara memakai transisi bersama tanpa memutar suara di core.
- Papan Analisis memakai adapter yang sama. Editor meneruskan operasi draft terpisah dari intent langkah, dapat memuat draft invalid dan memakai geometri core untuk koordinat FEN; validasi, giliran, rokade dan en passant tetap di editor.

Adapter tersebut masih diperlukan: Report dan Teka-Teki tidak identik dalam DOM, overlay, jalur input, animasi atau kebijakan suara. Tidak ada klaim bahwa seluruh perilaku sudah dipindahkan atau bahwa visual kedua adapter identik.

## Pembersihan dan batas dependensi

Sesi dan wrapper Teka-Teki mengambil fungsi gerak dari fasad core; `animasiBidak.js` hanya re-export kompatibilitas yang masih diuji. `geometriPapan.js` masih dipakai untuk warna, kontras dan daftar petak; wrapper promosi dan hook ukuran Teka-Teki masih punya pemanggil produksi. Papan Analisis masih menggunakan wrapper papan Teka-Teki: ini dependensi nyata, bukan implementasi bisnis yang dipindahkan ke core. Utilitas Report `getSquareId` dan `isEven` tidak ditemukan consumer produksi, tetapi masih memiliki tes kontrak/ekspor sehingga belum dihapus. `tests/papan-batas-dependensi.test.mjs` menjaga arah dependensi core dan jalur gerak sesi/wrapper.
