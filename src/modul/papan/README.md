# Fondasi papan bersama

Fasad `index.js` mengekspor geometri murni; `src/components/chess/PapanVisual.jsx` menyediakan kerangka grid visual bersama. Ini **belum** merupakan renderer lengkap atau controller papan terpadu: markup petak, sorotan, bidak dan panah masih dikelola adapter masing-masing. `chess.js@1.1.0` tetap sumber legalitas; geometri tidak memeriksa apakah langkah legal.

## Geometri yang tersedia

- `petakKeGrid(petak, orientasi)` → `{kolom, baris}` dengan titik asal kiri atas dan rentang 0–7, atau `null` untuk input tidak valid. Petak adalah `a1`–`h8`; orientasi persis `w` atau `b`.
- `gridKePetak(kolom, baris, orientasi)` adalah inversnya dan mengembalikan `null` untuk bilangan non-integer/di luar papan atau orientasi invalid.
- `titikKePetak(x, y, rect, orientasi)` menerima koordinat client dan `{left, top, width, height}` dalam satuan CSS pixel. Kiri/atas inklusif, kanan/bawah eksklusif; pointer di luar, ukuran tidak positif dan nilai non-finite menghasilkan `null`. Rect dapat tidak persegi. Pembacaan DOM/resize tetap tanggung jawab pemanggil.

- `daftarGridPapan(orientasi)` menyediakan 64 entri `{petak, kolom, baris}` dalam urutan layar; orientasi invalid menghasilkan array kosong. `petakTerang(kolom, baris)` menentukan pola terang/gelap layar.

`TekaTeki/papan/geometriPapan.js` adalah adapter API lama untuk urutan dan pusat petak. Ia mempertahankan perilaku orientasi lama (semua nilai selain `w` diperlakukan sebagai hitam); API baru hanya menerima `w` atau `b`. Jalur input Report, hit-test dan animasi belum dimigrasi.

## Kerangka visual sementara

`PapanVisual` merender sebuah `div` dengan slot `sebelum`, daftar elemen `petak`, lalu `sesudah`, meneruskan ref dan atribut DOM. Teka-Teki/Papan Analisis/Editor menggunakannya pada grid di dalam akar pointer; Report Analisa menggunakannya sebagai akar grid, dengan petunjuk sebelum dan panah/dialog sesudah. Adapter tetap bertanggung jawab atas ukuran, tema, petak, fokus, bidak dan animasi. Komponen tidak mengatur z-index atau menyatukan gaya: Teka-Teki menumpuk sorotan langkah terakhir → petunjuk → salah → skak → seleksi → tanda, lalu koordinat/bidak dan target; panahnya berada pada lapisan luar. Report mempertahankan sorotan, bidak, ikon dan panah serta prioritas z-index lama. Urutan DOM slot saja tidak mengalahkan aturan stacking CSS. Penyatuan lapisan dan visual petak lintas adapter, termasuk pemetaan perbedaan yang disengaja, masih diperlukan sebelum Tahap 2 dinyatakan selesai.

## Kontrak integrasi yang dituju (belum diimplementasikan)

- Consumer memiliki posisi/FEN dan orientasi; papan menerima snapshot dan mengeluarkan intent, bukan mengubah riwayat/posisi bisnis sendiri. Pergantian snapshot membatalkan gesture atau promosi yang terikat pada snapshot lama.
- Intent langkah `{from, to, promotion?}` terpisah dari intent editor untuk meletakkan atau memindah bidak. Editor boleh menyimpan draft invalid; core tidak memaksakan legalitas catur pada operasi editor.
- Hasil harus membedakan langkah ilegal menurut chess.js, permintaan promosi, pembatalan, dan langkah legal yang diserahkan ke consumer. Keputusan apakah langkah legal cocok solusi hanya milik sesi teka-teki, bukan core.
- Pemilihan promosi tidak menerbitkan langkah sebelum pilihan dibuat; Escape/pergantian posisi membatalkan tanpa mengirim intent lama. Visual preview tidak mengubah FEN logis.
- Suara harus berasal dari satu pemilik event per aksi setelah hasil diketahui; consumer tetap mengendalikan kebijakan bunyi otomatis, mute dan konsekuensi soal. Bentuk event dan mekanisme deduplikasi belum difinalkan dan belum mengubah pemicu saat ini.

Kontrak target ini adalah batas tanggung jawab untuk tahap berikutnya, bukan klaim dukungan runtime. Sebelum implementasi API intent/event, karakterisasi setiap adapter dan pilih representasi berdasarkan consumer aktual; jangan memindahkan aturan sesi atau menggandakan playback.
