# src/modul/variasi

Domain aturan varian Maestro Chess: satu-satunya tempat aplikasi berbicara
dengan mesin aturan (Fairy-Stockfish lewat `ffish.js`, lisensi GPL-3.0 —
lihat `ATTRIBUTIONS` dan `public/engine/source/`).

## Bentuk

- `klien.js` — klien protokol ke pekerja `public/engine/ffish-pekerja.js`.
  Pekerja memuat WASM sekali per sesi; setiap perintah (`buat`, `langkah`,
  `mundur`, `hapus`) dijawab dengan `snap` fakta papan. `buatKlienAturan`
  menerima pabrik pekerja supaya uji dapat memakai pekerja palsu;
  `klienAturan()` menyediakan satu klien bersama agar WASM tidak dimuat
  berulang.
- `akhir.js` — penafsiran akhir permainan yang murni (diuji tanpa mesin):
  fakta tujuan dari FEN + katalog (`faktaTujuan`) dan pemilihan alasan
  (`tentukanAkhir`) dari snap pekerja: `skakmat`, `pat`, `ulang`,
  `limapuluh`, `insufisien`, `berkit`, `skakTiga`, `balapan`, `varian`,
  `remis`.

## Protokol pekerja (ringkas)

Masuk: `{ id, jenis: "buat"|"langkah"|"mundur"|"hapus", ... }`.
Keluar: `{ jenis: "siap" }` sekali, lalu `{ id, hasil }` atau
`{ id, galat }`; kegagalan muat menghasilkan `{ jenis: "gagal", galat }`.

`snap` memuat: `fen`, `giliran`, `ply`, `langkah[]` (UCI legal yang sudah
dipetakan `dari`/`ke`/`promosi`), `sans[]`, `terakhir`, `skak[]`, `selesai`,
`hasil`, `seri` (`ulang`|`limapuluh`), `pat`, `insufisien`. Jawaban
`langkah` menambah `pindah` (`san`, `tangkap`, `rokade`, `promosi`) untuk
pemanggilan suara.

## Uji

- `tests/varias-aturan-nyata.test.mjs` — memuat ffish sungguhan (jembatan
  CJS) dan memvalidasi seluruh katalog serta skenario akhir.
- `tests/varias-pekerja.test.mjs` — menjalankan skrip pekerja yang dikirim
  ke produksi di dalam vm dengan mesin sungguhan.
- `tests/varias-klien.test.mjs` — klien dengan pekerja palsu (urutan,
  galat, penantian siap).
- `tests/varias-akhir.test.mjs` — logika alasan murni.
