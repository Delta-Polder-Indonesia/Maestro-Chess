# Maia 3 untuk bot (persiapan)

Maia memprediksi langkah bergaya manusia berdasarkan rating, bukan mesin
pencarian Stockfish/UCI. Ini menyiapkan alat, **belum** menambahkan bot atau UI.
Model dimuat hanya ketika klien dipanggil; tidak terunduh saat membuka aplikasi.

## Berkas dan asal

- `maia3_simplified.onnx`: model 45.683.686 byte, disalin dari
  [ChessClub](https://github.com/Delta-Polder-Indonesia/ChessClub/tree/7871f2415ab60c78765f358bc6d44df003456883/public/engines/maia3),
  commit `7871f2415ab60c78765f358bc6d44df003456883`.
  SHA-256: `405bf76c15727dad8728b352c06a8f3c1b80fb2760e8d666b32485c63d75b856`.
  Ini model ONNX *simplified* yang dipakai ChessClub, bukan dipastikan identik
  dengan rilis resmi Maia 3.
- `maia-pekerja.js`: worker klasik diadaptasi dari ChessClub. Perubahan:
  lokasi runtime berada di `ort/` di dalam folder ini, nama cache terpisah,
  dan pesan Dedicated Worker dengan origin kosong diterima.
- `ort/`: tiga berkas runtime **hasil salinan**, tidak di-commit. Dependensi
  `onnxruntime-web` dikunci ke 1.18.0. `npm run dev` dan `npm run build`
  menyalinnya otomatis; untuk menyiapkan manual jalankan `npm install` lalu
  `npm run salin:maia-ort`. Jangan menghapus skrip ini dari deployment.
- `src/modul/maia/`: enkoder posisi, dekoder keluaran, dan klien worker yang
  diadaptasi dari ChessClub. Gunakan fasad `index.js`, bukan URL internal.

## Contoh integrasi kelak

```js
import { ambilMesinMaia } from "@/modul/maia/index.js";

const maia = ambilMesinMaia();
const berhentiMemantau = maia.langganan((status) => console.log(status));
try {
  await maia.siapkan(); // unduh model dan siapkan sesi pada pemakaian pertama
  const hasil = await maia.cariLangkah(fen, {
    rating: 1500, ratingLawan: 1500,
    // ambilTeratas: true, // opsional: deterministik, bukan sampling
  });
  // hasil.uci: mis. "e2e4" atau "a7a8q"; null bila tidak ada langkah legal.
  // hasil.kebijakan: peluang tiap langkah legal; hasil.menang: peluang putih.
} finally {
  berhentiMemantau();
  maia.tamat(); // lepaskan worker dan memori saat mode bot selesai
}
```

`ambilMesinMaia()` adalah singleton per tab. Jangan memanggil `tamat()` selama
pemakai lain masih membutuhkannya. `hapusCache()` mengirim permintaan menghapus
bobot di IndexedDB bila worker masih aktif. Cache adalah upaya terbaik: bila
IndexedDB tidak tersedia atau kuota habis, unduhan ulang bisa diperlukan.
`berkasPublik` memasukkan `NEXT_PUBLIC_BASE_PATH` pada URL aset. Worker hanya
menerima model/runtime dari lokasi relatif same-origin yang ditentukan worker.

Model memakai token `[N,64,12]` kanal `P N B R Q K p n b r q k`, rating
`elo_self`/`elo_oppo` `[N]`, dan mengeluarkan `logits_move` `[N,4352]` serta
`logits_value` `[N,3]`. Klien menangani pencerminan hitam, promosi, topeng
langkah legal dan sampling. Rating dijepit 600–2600; di luar kisaran latihan
sekitar 1100–1900 itu ekstrapolasi, bukan jaminan kekuatan Elo. Nilai `cp`
adalah konversi perkiraan dari keluaran model, bukan evaluasi Stockfish.

Model 43,6 MiB ditambah runtime SIMD sekitar 10,1 MiB perlu diunduh pada
pemakaian awal; cache model dapat menggunakan sekitar 43,6 MiB penyimpanan,
dan sesi inferensi menggunakan memori tambahan yang besar. Runtime memakai
satu utas tanpa COEP/SharedArrayBuffer. Waktu, memori, kuota, dukungan WASM,
dan perilaku aktual bergantung perangkat/peramban. Jangan menaikkan versi
runtime tanpa menguji dukungan satu utas dan kebijakan keamanan deployment.

## Lisensi dan sumber

Kode adaptasi ChessClub: MIT, © 2025–2026 Delta-Polder-Indonesia;
lihat `public/licenses/chessclub-MIT.txt`. ONNX Runtime Web: MIT,
© Microsoft Corporation; lihat `LICENSE-onnxruntime-MIT.txt` dan
[onnxruntime-web 1.18.0](https://www.npmjs.com/package/onnxruntime-web/v/1.18.0).

ChessClub menyebut Maia Chess GPL-3.0. Repositori
[maia-chess](https://github.com/CSSLab/maia-chess) mencantumkan GPL-3.0;
repositori [maia3](https://github.com/CSSLab/maia3) mencantumkan AGPL-3.0.
Salinan teks keduanya disertakan di folder ini. **Lisensi, asal konversi, dan
hak distribusi bobot ONNX yang spesifik ini belum terverifikasi secara
independen**; periksa dengan sumber/pemilik bobot sebelum redistribusi publik
atau penggunaan produksi. Jangan menganggap bahwa lisensi kode otomatis
menetapkan lisensi bobot model.
