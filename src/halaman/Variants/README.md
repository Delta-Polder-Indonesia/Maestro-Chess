# Fitur Variants

Katalog varian catur: hub empat kelompok (papan kecil, bidak khusus, pasukan tak seimbang, aturan menang lain) dan layar detail per varian dengan pratinjau posisi awal berbagai ukuran papan. Diadaptasi dari konsep fitur Variants open-chess (GPL-3.0) tanpa menyalin kode sumbernya; seluruh implementasi di sini ditulis untuk Maestro Chess dengan lisensi repositori.

## Struktur

```
src/halaman/Variants/
├── Variants.jsx              # entry layar: hub + detail (state `terpilih`)
├── katalog.js                # data 18 varian: id, keluarga, fen, bidak khusus, tanda
├── logika.js                 # murni: parse FEN ukuran berapa pun, nama petak, DASAR_BIDAK
├── teks.js                   # teks dwibahasa id/en (nama, aturan, label UI)
├── komponen/
│   └── PapanPratinjau.jsx    # papan statis grid ukuran berapa pun (tanpa aturan langkah)
└── README.md
```

## Titik integrasi

- `src/modul/sesi/analyzeKonteks.js` — `TAMPILAN_ANALISA.VARIANTS = "variants"`.
- `src/halaman/Analisa/komponen/areaKerja.jsx` — impor lazy `LayarVariants`, entri dalam `tampilkanBilahTab` (fitur Papan, punya tab), tombol kartu `onVariants`, dan render panel per tab.
- `src/halaman/Analisa/komponen/nav/layarPapan.jsx` — kartu `variants` memakai `onVariants`; tanpa handler kartu tetap bertanda "Segera hadir" (terkunci tes).
- `src/modul/pekerjaan/riwayatFitur.js` — `KUNCI_FITUR.variants` (judul tab) dan `FITUR_DICATAT` (catatan File Terbaru).
- `src/halaman/Bantuan/data/papan.js` — artikel panduan `papan-variants`.

## Perilaku penting

- Tahap ini murni katalog/penampil: tanpa engine, jaringan, maupun penyimpanan. Posisi awal adalah FEN publik definisi tiap varian.
- Nama varian memakai nama internasionalnya; deskripsi aturan ditulis dalam bahasa Indonesia dan Inggris di `teks.js`.
- Pratinjau memakai `boardThemes` + `pieceSet` dari `ConfigContext` (satu sumber dengan papan utama) dan `urlBidak` dari komponen catur bersama.
- Bidak khusus digambar komposit (bidak dasar + lencana kecil) sesuai `DASAR_BIDAK` di `logika.js`; tanpa aset seni baru.
- Petak bukit King of the Hill ditandai `tanda` dari katalog dengan warna `highlight` tema papan.
- Detail membuka/menutup tanpa menyimpan pilihan; pilihan hilang saat tab ditutup (state per panel tab).
- Mode bermain (dua pemain, lawan mesin) dan analisis varian adalah tahap berikutnya — memerlukan aset aturan/mesin Fairy-Stockfish (GPL) mengikuti pola `public/engine/` dan persetujuan terpisah.

## Pengujian

- `tests/varias-katalog.test.mjs` — kelengkapan katalog, parse FEN semua varian, batas logika murni.
- `tests/varias-tampilan.test.mjs` — render hub/detail/id/en, kartu, navigasi, bidak komposit, label aksesibilitas.
- Aktivasi kartu di beranda Papan terkunci pada `tests/analisa-papan.test.mjs`; kontrak `TAMPILAN_ANALISA` pada `tests/analisa-sesi-analyze-karakterisasi.test.mjs`.
