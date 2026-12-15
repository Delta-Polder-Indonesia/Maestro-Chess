# Maia 3 untuk bot (persiapan)

Maia memprediksi langkah bergaya manusia berdasarkan rating, bukan mesin
pencarian Stockfish/UCI. Ini menyiapkan alat, **belum** menambahkan bot atau UI.
Model dimuat hanya ketika klien dipanggil; tidak terunduh saat membuka aplikasi.

## Berkas dan asal

- `maia3_simplified.onnx`: model 45.683.686 byte, disalin dari
  [ChessClub](https://github.com/Delta-Polder-Indonesia/ChessClub/tree/7871f2415ab60c78765f358bc6d44df003456883/public/engines/maia3),
  commit `7871f2415ab60c78765f358bc6d44df003456883`.
  SHA-256: `405bf76c15727dad8728b352c06a8f3c1b80fb2760e8d666b32485c63d75b856`.
  Git blob ID: `f8a21282b2a8e8a44257fba20d4b40f9b9678c38` (`git hash-object`).
  Blob ini identik dengan model di [frontend resmi CSSLab pada revisi
  0013cc8](https://github.com/CSSLab/maia-platform-frontend/blob/0013cc8e6ec52c88f5b3d694781d4cc8427cb91a/public/maia3/maia3_simplified.onnx)
  dan [A.C.A.S. saat penambahan Maia 3](https://github.com/Psyyke/A.C.A.S/blob/aa2b26ac3b64bd98a8d24159381c4c590d88e2f1/app/assets/engines/Maia3/model/maia3_simplified.onnx).
  Ini membuktikan kesamaan byte revisi tersebut, bukan proses pembuatan atau
  kesamaan dengan model terbaru CSSLab.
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

## Rantai sumber dan lisensi

- [Frontend Maia CSSLab pada revisi model](https://github.com/CSSLab/maia-platform-frontend/tree/0013cc8e6ec52c88f5b3d694781d4cc8427cb91a)
  menyertakan model identik dan teks GPL-3.0. Repositori terpisah
  [maia3](https://github.com/CSSLab/maia3) berlisensi AGPL-3.0; keberadaannya
  tidak membuktikan bahwa AGPL berlaku untuk file frontend yang identik ini.
- [A.C.A.S. pada revisi penambahan Maia 3](https://github.com/Psyyke/A.C.A.S/blob/aa2b26ac3b64bd98a8d24159381c4c590d88e2f1/app/assets/engines/Maia3/README.md)
  menyebut frontend CSSLab sebagai sumber, GPLv3, dan perubahan ke JavaScript
  serta integrasi UCI. [Kode dan lisensi A.C.A.S. revisi itu](https://github.com/Psyyke/A.C.A.S/tree/aa2b26ac3b64bd98a8d24159381c4c590d88e2f1)
  tersedia untuk penelusuran.
- [ChessClub revisi 7871f24](https://github.com/Delta-Polder-Indonesia/ChessClub/blob/7871f2415ab60c78765f358bc6d44df003456883/docs/MAIA3.md)
  mendokumentasikan perbandingan dengan A.C.A.S. dan menyatakan implementasi
  format model `src/lib/maia3.js` bukan salinan kode hulu. Lisensi umum
  ChessClub adalah MIT, tetapi lisensinya sendiri mengecualikan kode pihak
  ketiga yang tetap mengikuti lisensinya. Klaim implementasi mandiri itu belum
  membuktikan secara hukum bahwa setiap bagian bebas dari karya turunan GPL.
- Maestro mengadaptasi worker dan modul ChessClub, bukan terbukti menyalin
  langsung kode A.C.A.S. Perubahannya termasuk lokasi aset/runtime, cache dan
  penanganan origin worker; lihat riwayat kode untuk rincian. Lisensi MIT
  ChessClub (`public/licenses/chessclub-MIT.txt`) tidak menghapus kewajiban
  lisensi hulu yang mungkin berlaku. ONNX Runtime Web 1.18.0: MIT,
  © Microsoft Corporation (`LICENSE-onnxruntime-MIT.txt`).

## Distribusi dan hal yang masih perlu dipastikan

Jika kode yang didistribusikan merupakan salinan atau versi modifikasi dari
karya GPL-3.0, pemberi distribusi harus mempertahankan pemberitahuan hak
cipta/lisensi dan penyangkalan garansi, menyertakan GPL-3.0, menandai perubahan,
serta melisensikan karya yang tercakup secara keseluruhan di bawah GPL-3.0
(bagian 4–5). Untuk bentuk object code, sediakan **Corresponding Source**
melalui salah satu cara yang diizinkan bagian 6, termasuk kode modifikasi dan
skrip yang diperlukan untuk menghasilkan, memasang, dan menjalankannya;
kewajiban informasi instalasi tambahan berlaku bila syarat *User Product*
terpenuhi. Tidak boleh menambahkan pembatasan lebih lanjut atas hak penerima.
Sekadar menggabungkan karya terpisah dalam satu distribusi tidak otomatis
menjadikan semuanya satu karya GPL; batasnya memerlukan penilaian nyata.
Pengiriman JavaScript ke browser juga perlu ditinjau sebagai distribusi, bukan
hanya mengandalkan bahwa aplikasi di-host sebagai layanan.

Salinan teks GPL-3.0 ada di `LICENSE-maia-chess-GPL-3.0.txt`; sumber Maestro
pada saat integrasi tersedia di [commit ea8a056](https://github.com/Delta-Polder-Indonesia/Maestro-Chess/tree/ea8a056d4179e3603ef8c59e71499032699d50f6).
Itu belum membuktikan bahwa setiap deployment menyediakan Corresponding Source
yang tepat untuk versi yang dikirim atau bahwa seluruh pemberitahuan telah
memenuhi GPL. Identitas byte model juga tidak menetapkan sendiri lisensi
bobot, izin konversinya, atau cakupan hak cipta. Perlu konfirmasi pemegang hak
atas bobot dan penilaian asal kode/lingkup karya serta cara penyediaan sumber
untuk deployment sebelum menyatakan kepatuhan selesai. Ini informasi teknis,
bukan nasihat hukum.
