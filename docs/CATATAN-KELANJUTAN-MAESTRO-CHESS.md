# Catatan kelanjutan Maestro Chess

Catatan ini merangkum pekerjaan yang dicatat sampai **Tahap 25** dan daftar kandidat sesudahnya. Ini adalah **snapshot historis**, bukan status PR, branch, CI, atau pekerjaan terkini; periksa kondisi aktual sebelum mengambil tindakan. Untuk penataan fitur yang bercampur di folder Analisa, gunakan juga [PRD & Todo Penataan Fitur Analisa](.agents/ArsipTodo/PRD-PENATAAN-FITUR-ANALISA.md), yang merinci roadmap lama tanpa menggantinya. Pekerjaan dilanjutkan satu cakupan kecil yang disetujui setiap kali.

## Titik terakhir pada saat catatan ini ditulis (historis)

- Repositori: [Delta-Polder-Indonesia/Maestro-Chess](https://github.com/Delta-Polder-Indonesia/Maestro-Chess).
- Branch kerja aktif: `arena/f7e03724-maestro-chess` (dibuat dari `main` pada `30e7d0e`, setelah [PR #15](https://github.com/Delta-Polder-Indonesia/Maestro-Chess/pull/15) di-merge).
- [PR #16](https://github.com/Delta-Polder-Indonesia/Maestro-Chess/pull/16) masih **terbuka** (`OPEN`) dan belum di-merge ke `main`.
- Commit migrasi kode Modular Monolith terakhir (**Tahap 25**): `a2c49465e67f5f3c60b8944eb943b9be83db2f03` (`skorAntiCheat.js` / `antiCheatSkor.js`). **Modularisasi dijeda setelah Tahap 25** (Tahap 26 belum dimulai dan cakupannya belum disetujui).
- Setelah Tahap 25, dilakukan pembaruan konfigurasi **HTTP Security Headers & CSP strict** untuk deployment statis (`1bfdbe3`: `vercel.json`, `scripts/externalize-inline-scripts.mjs`, `scripts/verify-static-export.mjs`, `package.json`, serta tes pada `tests/security-headers-csp.test.mjs` dan `tests/verify-static-export.test.mjs`). Periksa `git log -1` dan head PR #16 untuk SHA terbaru.
- Jangan mengandalkan file sementara di `/tmp` atau hasil build lokal (`dist/`, `.next/`) untuk sesi mendatang.

## Yang sudah dikerjakan

### Tahap 1–12 (PR #15 — telah ter-merge di `30e7d0e`)

| Tahap | Cakupan yang selesai | Commit utama |
|---|---|---|
| 1 | Memisahkan bus revisi database untuk memutus siklus; perubahan PR #14 ikut terintegrasi. Ini **bukan** migrasi seluruh Koleksi. | `fc1e735`, `469d6a9` |
| 2 | Memodularisasi Profil: fungsi profil, cache dan bendera, dengan path kompatibilitas. | `54bf167` |
| 3 | Memodularisasi Pekerjaan: laporan, draf, riwayat dan singleton, dengan kontrak penyimpanan lama. | `358e2a3` → `277f350` |
| 4 | Sesi: model dan provider Tab Kerja. | `36240c0` → `e8868bc` |
| 5 | Sesi: preferensi, tema papan serta context/provider konfigurasi. | `d89c0ac` → `ba8d3bb` |
| 6 | Sesi: galat dan titipan PGN. | `d362a45` → `6b5a776` |
| 7 | Sesi: context dan provider impor. | `d741b90` → `70fa440` |
| 8 | Sesi: context panel aktif dan hook dropdown. | `987f807` → `38b3643` |
| 9 | Sesi: context, hook dan provider Board. | `a0d7b62` → `335f841` |
| 10 | Sesi: context dan provider Analyze. | `2d56491` → `3768c3f` |
| 11 | Sesi: `KonteksMesin` dan `useMesin`; `MesinProvider` tetap di path lama. | `f940855` → `9733ffc` |
| 12 | Fondasi Analisis: `EngineCatur`, daftar pilihan engine dan pemeriksaan WASM; path lama tetap kompatibel. | `c0d93ab` → `41169d1` |

### Tahap 13–25 & Perbaikan Keamanan (Branch aktif `arena/f7e03724-maestro-chess` / PR #16)

| Tahap | Cakupan yang selesai | Commit utama |
|---|---|---|
| Fondasi | Menambahkan skill `.agents/skills/audit-review-solution-framework/SKILL.md` (kerangka 4 Tahap Evolusi Solusi). | `9eb0811` |
| 13 | Analisis: deteksi fase permainan (`deteksiFase.js` / `fase.js`, shim `mesin/fase.js`). | `3badea5` → `5b761d4` |
| 14 | Analisis: kurva peluang menang (`kurvaPeluang.js` / `peluang.js`, shim `mesin/peluang.js`). | `0d03b68` → `953cf34` |
| 15 | Analisis: pendaftaran hasil analisis sesi di memori (`hasilSesi.js` / `analisisTersimpan.js`, shim `mesin/analisisTersimpan.js`). | `404ee9a` → `efd6f28` |
| 16 | Analisis: konvensi evaluasi langkah & skor UCI (`konvensiEvaluasi.js` / `evaluasi.js`, shim `mesin/evaluasi.js`; barrel `index.js` mencapai **34 ekspor**). | `edeb388` → `e7b8772` |
| 17 | Analisis: deteksi keamanan bidak / baterai (`bateraiBidak.js` / fasad internal `keamananBidak.js`, shim `mesin/keamananBidak.js`). | `fc1c6b6` → `a69895f` |
| 18 | Analisis: buku pembukaan & kunci FEN (`bukuPembukaan.js` / fasad internal `buku.js`, shim `mesin/buku.js` & `mesin/kunciFen.js`). | `ef2cdb2` → `eb0c272` |
| 19 | Analisis: klasifikasi kualitas langkah, pengorbanan & langkah paksa (`penilaianLangkah.js` / fasad internal `penilaian.js`, shim `mesin/penilaian.js`). | `c57f69e` → `b786001` |
| 20 | Analisis: metrik akurasi, CPL, anotasi NAG & agregasi harmonik (`metrikAkurasi.js` / fasad internal `akurasi.js`, shim `mesin/akurasi.js`). | `c73fd7d` → `4932a1e` |
| 21 | Analisis: deteksi langkah kritis MultiPV (`deteksiLangkahKritis.js` / fasad internal `langkahKritis.js`, shim `mesin/langkahKritis.js`). | `d3ec751` → `cda3399` |
| 22 | Analisis: ringkasan hasil analisis partai per warna (`ringkasPartai.js` / fasad internal `ringkasanAnalisis.js`, shim `mesin/ringkasanAnalisis.js`). | `1196787` → `55d7e7c` |
| 23 | Analisis: agregasi wawasan profil pemain (`wawasanProfil.js` / fasad internal `wawasan.js`, shim `mesin/wawasan.js`). | `da846b6` → `ea5551c` |
| 24A | Analisis: konstanta `MULTI_PV` (`konstantaMesin.js` / `multiPv.js`) dan lapisan dasar anti-cheat 26 ekspor (`dasarAntiCheat.js` / `antiCheatDasar.js`, shim `mesin/antiCheat/dasar.js`). | `3a3d394` → `9adb807` |
| 24B | Analisis: kalibrasi komponen anti-cheat 8 ekspor (`kalibrasiAntiCheat.js` / `antiCheatKalibrasi.js`, shim `mesin/antiCheat/kalibrasi.js`). | `47c1006` → `18499b9` |
| 25 | Analisis: skor per partai anti-cheat (`skorAntiCheat.js` / `antiCheatSkor.js`, shim `mesin/antiCheat/skor.js`); barrel publik `src/modul/analisis/index.js` tetap **34 ekspor**. | `2a49d10` → `a2c4946` |
| Keamanan | Perbaikan HTTP Security Headers Mozilla Observatory di `vercel.json` (`Content-Security-Policy` tanpa `script-src 'unsafe-inline'` dengan `'wasm-unsafe-eval'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `COOP: same-origin`, `CORP: same-origin`, `Permissions-Policy`, tanpa `COEP`), eksternalisasi inline script React Flight pada build ekspor statis (`scripts/externalize-inline-scripts.mjs`), serta penegakan CSP di `scripts/verify-static-export.mjs` dan `tests/security-headers-csp.test.mjs`. | `1bfdbe3` |

Pada tabel di atas, panah (`→`) menunjukkan commit tes karakterisasi pra-migrasi diikuti commit migrasi implementasi, fasad, shim kompatibilitas, dan tes batas modul. Pemindahan context Board, Impor, atau Analyze ke Sesi serta modul kalkulasi murni ke `src/modul/analisis/` **tidak berarti** seluruh fitur Papan, Impor, Wawasan UI, atau adaptor `EngineAnalisis` sudah dipindahkan.

### Verifikasi terakhir pada Tahap 25 (`a2c4946`) dan pembaruan keamanan (`1bfdbe3`)

- Pada Tahap 25 (`a2c4946`): `npm run lint` (`0` warning), `npm run typecheck` (`0` error), `npm test` (**721/721 tes top-level / 729/729 subtes lulus**), `npm audit` (`0` kerentanan), build root & subpath `/Maestro-Chess`, verifier statis/Vercel lokal, serta hash SHA-256 **320/320 aset publik (`public/**`)** seluruhnya lulus.
- Setelah pembaruan HTTP Security Headers & CSP strict (`1bfdbe3`): `npm run lint` (`0` warning), `npm run typecheck` (`0` error), `npm test` (**723/723 tes top-level / 731/731 subtes lulus**), `npm audit` (`0` kerentanan), build root & subpath `/Maestro-Chess` + eksternalisasi inline script CSP, `npm run test:build`, `npm run test:vercel`, dan paritas SHA-256 **320/320 aset publik (`public/**`)** seluruhnya lulus. Periksa status GitHub Actions terbaru pada head branch di PR #16.
- Pengujian berjalan di Node.js menggunakan React Test Renderer dan mock terjemahan/provider/buku/fetch/basisData/engine/Worker; ini **bukan** bukti pengujian browser Worker nyata, tampilan visual, jaringan nyata, screen reader, atau data IndexedDB pengguna nyata. `typecheck` memakai `allowJs` tanpa `checkJs`.

## Tambahan: sidik alat bantu live (di luar penomoran Tahap)

Ditambahkan tanpa memulai Tahap 26 dan tanpa menyentuh kebijakan skor inti:

- `src/modul/analisis/sidikAntiCheat.js` (implementasi murni) + `antiCheatSidik.js` (fasad publik, 7 ekspor). Barrel `src/modul/analisis/index.js` **tetap 34 ekspor**.
- `src/halaman/Analisa/mesin/antiCheat.js` mengekspor ulang 7 simbol sidik; `akun/antiCheatRiwayat.js` menghitung sidik per partai (hanya warna tersangka, disimpan bersama cache) lalu mengembalikan `sidik` di samping `agregat`; `komponen/nav/ringkasanSidikAlat.jsx` menampilkannya sebagai kartu terpisah di layar Deteksi Engine.
- Sinyal: jam nyaris seragam (`movetime` tetap), pilihan selalu peringkat-1 termasuk di posisi sulit, dan langkah instan sempurna di posisi sulit. `tanpaPenurunanSulit` dimatikan bila kecocokan peringkat-1 rendah agar pemain lemah jujur tidak tertandai.
- Tes: `tests/analisa-sidik-alat-bantu.test.mjs` (22 kasus) dan `tests/analisa-sidik-alat-bantu-batas.test.mjs` (7 kasus); peta pemanggil `MULTI_PV`/`antiCheatDasar` serta dua tes UI (`analisa-p1-ui`, `analisa-tab-panel`) diperbarui mengikuti dependensi baru.
- Pemetaan level skor memakai `tingkatDariSkor` dari fasad `antiCheatKalibrasi.js` (satu definisi), bukan salinan lokal; ambang `sedang`/`tinggi` dijaga tes agar sama dengan `AMBANG` skor inti.
- **Sinkronisasi PR #25** ("Rapikan kontrol pengaturan analisa dan batas Elo engine", branch `arena/36d60180-maestro-chess`) di-merge ke branch ini tanpa konflik; nol perubahan isi dari kedua sisi karena berkas terjemahan yang disentuh keduanya berada di baris berbeda.
- **Rapikan temuan basis:** pemanggil `sidikAntiCheat.js` didaftarkan pada tes batas fasad `evaluasi` dan `kalibrasi`, sehingga dua kegagalan lama di `c6e2163` selesai sebagai efek samping yang benar (bukan dengan melonggarkan tes).
- Status gerbang setelah sinkronisasi + perapian: `npm run lint` 0 warning, `npm run typecheck` 0 error, `npm test` **1002/1002 lulus (nol kegagalan)**, `npm run build`, `npm run test:build`, dan `npm run test:vercel` lulus. Seluruh temuan basis yang tersisa sudah bersih.

## Daftar pekerjaan todo (status sampai Tahap 25)

### Selesai sampai Tahap 25

- [x] **Tahap 1–12 (PR #15):** bus revisi database, modul `profil`, modul `pekerjaan`, modul `sesi` (`TabKerja`, preferensi/tema/config, galat/titipan, impor, panel aktif/dropdown, context Board/Analyze/Mesin), dan fondasi `EngineCatur`/`cekWasm`.
- [x] **Tahap 13–16 (Analisis publik, `index.js` 34 ekspor):** `deteksiFase.js`, `kurvaPeluang.js`, `hasilSesi.js`, dan `konvensiEvaluasi.js`.
- [x] **Tahap 17–23 (Analisis internal & fasad):** `bateraiBidak.js`, `bukuPembukaan.js`, `penilaianLangkah.js`, `metrikAkurasi.js`, `deteksiLangkahKritis.js`, `ringkasPartai.js`, dan `wawasanProfil.js` beserta seluruh shim kompatibilitasnya.
- [x] **Tahap 24A, 24B, & 25 (Anti-Cheat bertahap):** `konstantaMesin.js` (`MULTI_PV`), `dasarAntiCheat.js`, `kalibrasiAntiCheat.js`, dan `skorAntiCheat.js` beserta fasad internal `multiPv.js`, `antiCheatDasar.js`, `antiCheatKalibrasi.js`, `antiCheatSkor.js`, dan shim di `mesin/antiCheat/{dasar,kalibrasi,skor}.js`.
- [x] **Keamanan ekspor statis & header Vercel:** header keamanan HTTP Observatory (`vercel.json`) + eksternalisasi skrip inline Flight + verifikasi CSP pada `verify-static-export.mjs`.

### Pekerjaan tersisa yang masih perlu dipetakan (Tahap 26+)

- [ ] **Tahap 26 (kandidat lanjutan Analisis):** periksa kondisi terbaru lalu pilih satu cakupan kecil dari sisa `src/halaman/Analisa/mesin/`, misalnya:
  - `src/halaman/Analisa/mesin/antiCheat/agregat.js` dan fasad teratas `src/halaman/Analisa/mesin/antiCheat.js` (seluruh lapisan bawah `dasar`/`kalibrasi`/`skor` sudah siap di `src/modul/analisis/`), **atau**
  - `src/halaman/Analisa/mesin/laporanPeninjauan.js`, **atau**
  - `src/halaman/Analisa/mesin/engine.js` (adaptor `EngineAnalisis` & parser PGN/FEN — dependensi utama yang masih menahan `MesinProvider`).
- [ ] **Sisa Sesi:** `MesinProvider` masih berada di `src/halaman/Analisa/konteks/mesin.jsx` dan masih memakai adaptor `EngineAnalisis` lama. Pertahankan di sana sampai `engine.js` sudah dimodularisasi ke fasad Analisis yang disetujui. Komponen `SelectDaftar` juga ditinjau terpisah jika menjadi cakupan berikutnya.
- [ ] **Koleksi dan Akun:** petakan `basisData.js`, `database/*`, `akun/daftarAkun.js`, `akun/koordinasiAkun.js`, `akun/muatPartaiAkun.js`, `akun/antiCheatRiwayat.js`, transaksi, fallback, dan penghapusan akun. Bagian ini sensitif terhadap data dan membutuhkan tes karakterisasi serta kompatibilitas yang kuat; hanya bus revisinya (`revisiBasis.js`) yang sudah dipisahkan pada Tahap 1.
- [ ] **Wawasan UI, Impor, dan Akun UI:** petakan `layarWawasan.jsx`, `ringkasanAntiCheat.jsx`, `layarDeteksiEngine.jsx`, `layarImpor.jsx`, `validasiImpor.js`, dan komponen UI akun (`akun/*.jsx`). Context/provider impor dan agregasi murni `wawasanProfil.js` sudah selesai, tetapi layar & integrasinya belum dipindah.
- [ ] **Fitur Papan dan Pengaturan:** petakan `komponen/game/*`, `board.jsx`, `komponen/menu/*`, `komponen/pengaturan/*`, suara, dan panah tanpa mengubah tampilan atau perilaku. Context/provider Board di Sesi sudah selesai, tetapi fitur Papan belum selesai secara keseluruhan.
- [ ] **Shell, shared, CSS, dan konfigurasi:** tinjau komposisi provider, navigasi, helper bersama, referensi path, Tailwind, dan CSS sesuai kebutuhan. Jangan memindah atau menghapus file/shim kompatibilitas tanpa bukti dan persetujuan cakupan.
- [ ] **Pengujian akhir & verifikasi browser:** ulangi suite penuh, batas/siklus, audit, build root dan subpath, verifier lokal, hash aset, dan rencanakan pengujian browser nyata (Worker/WASM, visual, jaringan nyata, a11y, IndexedDB). Playwright, axe-core, atau dependensi baru lainnya **tidak boleh ditambahkan tanpa persetujuan terpisah**.
- [ ] **Penutupan:** periksa PR #16 dan GitHub Actions pada SHA yang benar, laporkan hasil, dan tunggu instruksi eksplisit sebelum merge ke `main`. Bug/perilaku lama yang ditemukan tetap dicatat; perbaikannya memerlukan persetujuan tersendiri.

## Aturan yang tetap berlaku

1. Baca `AGENTS.md` dan `.agents/skills/git-identity/SKILL.md` sebelum bekerja. Tetap di branch aktif; jangan membuat, mengganti nama, atau berpindah branch.
2. Tetap **Modular Monolith**, bukan microservices. Jangan mengubah desain, warna, layout, teks, UX, fitur, skema penyimpanan/cache, atau format data.
3. Untuk setiap tahap: petakan target dari kode aktual; tulis dan jalankan tes karakterisasi pada implementasi asli **sebelum** mengubah/memindahkan implementasi; pertahankan ekspor, identitas context/provider/hook, dan path kompatibilitas yang diperlukan; jaga batas dependensi.
4. Jangan memperbaiki bug lama diam-diam, menambah dependensi, menghapus file tanpa bukti, atau melakukan migrasi massal di luar cakupan yang disetujui.
5. Pertahankan seluruh tes lama—baseline saat catatan ini dibuat **723 tes (731 subtes)** termasuk tes keamanan CSP, dan periksa jumlah terbaru saat melanjutkan. Jalankan tes karakterisasi dan batas baru, lint, typecheck, audit dependensi, build root dan `/Maestro-Chess`, kedua verifier lokal, pemeriksaan siklus/batas, dan hash aset publik (`public/**` vs `dist/**`).
6. Jika commit dan push memang diminta untuk tahap yang disetujui, pisahkan commit karakterisasi dan migrasi; push hanya branch aktif setelah gate lokal lulus. Perbarui PR setelah GitHub Actions yang relevan lulus. Jangan merge ke `main` tanpa instruksi eksplisit.
7. **Larangan Vercel:** jangan memanggil tool Vercel, meminta metadata akun/proyek Vercel, atau mengakses/memeriksa deployment maupun preview Vercel. `npm run test:build` dan `npm run test:vercel` adalah verifier **lokal** yang tetap diminta; pemeriksaan CI dibatasi pada GitHub Actions, bukan status/deployment Vercel.

## Arsip audit historis

Lima artefak audit snapshot lama dari masa PR #15 sudah diarsipkan bersama panduan di `.agents/ArsipTodo/` (`README.md`, `AUDIT-PASCASAINTEGRASI-PR15.md`, `INVENTARIS-REFERENSI-MODULAR-MONOLITH.csv`, `LAPORAN-AUDIT-MODULAR-MONOLITH.md`, `PETA-DEPENDENSI-PASCASAINTEGRASI-PR15.csv`, `PETA-FILE-MODULAR-MONOLITH.csv`). Audit tersebut adalah potret historis sebelum Tahap 13–25, bukan status implementasi terkini: selalu cocokkan lagi dengan kode aktual, `src/modul/analisis/README.md`, dan catatan ini.

## Cara melanjutkan besok

Tidak ada tenggat yang harus dipaksakan. Mulai dengan membaca `AGENTS.md`, catatan ini, PRD penataan fitur, dan dokumentasi modul yang relevan; periksa `git status`, branch aktif, HEAD, serta PR yang benar-benar terkait dengan sesi saat itu. Referensi PR #16 dan branch lama dalam catatan ini bersifat historis, bukan arahan untuk berpindah branch atau melanjutkan PR tersebut. Tahap kecil Impor pada PRD telah disetujui dan diterapkan lokal; kandidat **Tahap 26** di atas tetap perlu dipetakan dan disetujui secara terpisah. Sepakati satu cakupan sebelum migrasi; setelah selesai dan dilaporkan, tunggu arahan berikutnya.

Contoh pesan untuk melanjutkan:

> Baca `AGENTS.md`, catatan ini, dan PRD penataan fitur; periksa status terbaru, lalu petakan satu kandidat yang relevan. Jangan ubah implementasi sebelum cakupannya disepakati dan karakterisasi lulus.

### Pembaruan workspace — pengelompokan Impor

Tahap kecil Impor yang disetujui telah diterapkan lokal di `src/halaman/ImporPermainan/` dengan adaptor path lama; parser dan storage tetap di Analisa. Hasil tes dan keterbatasan tercatat dalam PRD. Bagian Tahap 26 di atas adalah snapshot historis, bukan status terkini layar Impor. Belum commit/push; periksa perubahan suara lokal dan PR #43 sebelum tindakan Git.

### Pembaruan workspace — pengelompokan Wawasan UI

Layar dan komponen khusus Wawasan telah dikelompokkan lokal di `src/halaman/Wawasan/` dengan adaptor path lama. Akun, storage, cache dan Deteksi Engine tidak dipindahkan. Hasil tes dan keterbatasannya ada di PRD; uraian Tahap 26 di atas merupakan snapshot historis. Semua perubahan tetap lokal tanpa commit/push.

### Pembaruan workspace — pengelompokan Deteksi Engine UI

Layar dan dua kartu dipindahkan lokal ke `src/halaman/DeteksiEngine/` dengan adaptor path lama. Perhitungan anti-cheat, engine, akun dan storage tidak dipindahkan; hasil pengujian dan keterbatasan ada di PRD. Semua pekerjaan tetap lokal tanpa commit/push.

### Pembaruan workspace — entry Pengaturan

Entry layar Pengaturan dipindah lokal ke `src/halaman/Pengaturan/` dengan adaptor path lama. Kontrol yang juga digunakan Papan dan Teka-Teki belum dipindahkan; ini bukan penyelesaian seluruh roadmap. Lihat PRD untuk tes dan batas verifikasi. Tidak ada commit/push.

### Pembaruan workspace — entry Akun

Entry layar Akun dikelompokkan lokal di `src/halaman/Akun/` dengan adaptor path lama; komponen dan logika data/koordinasi akun masih di Analisa. Lihat PRD untuk tes, keterbatasan dan pekerjaan lanjutan. Tidak ada commit/push.

### Pembaruan workspace — entry Database

Entry layar Database dikelompokkan lokal di `src/halaman/Database/` dengan adaptor lama dan cache sesi tetap satu sumber. Komponen UI dan penyimpanan belum dipindah; lihat PRD untuk pengujian dan risiko. Tahap ini belum commit/push; periksa status Git aktual sebelum melanjutkan.

### Pembaruan workspace — komponen UI Database

Tabel, dialog, format, ikon dan panel khusus Database telah dikelompokkan lokal dalam `src/halaman/Database/komponen/` dengan adaptor path lama. Penyimpanan, transaksi dan migrasi tetap di Analisa. Keterangan entry Database sebelumnya merupakan snapshot sebelum tahap ini; rincian tes dan keterbatasan ada di PRD. Tahap ini belum commit/push.

### Pembaruan workspace — komponen UI Akun

Lima komponen khusus layar Akun dikelompokkan lokal di `src/halaman/Akun/komponen/` dengan adaptor path lama; dashboard lintas fitur dan seluruh data/koordinasi tetap di Analisa. Keterangan entry Akun sebelumnya adalah snapshot sebelum tahap ini; lihat PRD untuk hasil tes dan keterbatasan. Perubahan sejak Database belum commit/push.

### Pembaruan workspace — grup kontrol Pengaturan

Lima grup kontrol dan katalog Pengaturan dikelompokkan lokal di `src/halaman/Pengaturan/komponen/` dengan adaptor lama; primitive lintas fitur dan preferensi tetap di lokasi semula. Snapshot entry Pengaturan di atas mendahului tahap ini. Lihat PRD untuk pengujian dan keterbatasan. Perubahan sejak Database belum commit/push.

### Triase lokal A-01 — koleksi (snapshot sebelum perbaikan)

Tes sintetis mereproduksi hasil objek tanpa record setelah abort serta revisi sebelum abort pada galat baca tersimulasi. Saat triase, implementasi penyimpanan belum diubah dan kontrak perbaikan memerlukan keputusan terpisah. Lihat PRD untuk rincian tahap historis tersebut.

### Perbaikan lokal A-01 dan penanganan UI — koleksi

`pastikanKoleksi` di `src/halaman/Analisa/database/koleksi.js` menunggu commit transaksi IndexedDB, menaikkan revisi setelah penulisan record baru berhasil commit, dan mengembalikan `null` saat gagal atau abort. Fallback memori tidak berubah dan tidak menjamin persistensi.

Layar Akun dan Database telah menangani `null` maupun rejection dengan peringatan; terjemahan Indonesia dan Inggris serta tes terkait telah ditambahkan. Pernyataan UI pada tahap A-01 di PRD adalah catatan historis sebelum penanganan ini. Setelah tahap UI, tes terkait lulus 73/73, suite penuh 1.200/1.200, lint dan typecheck lulus. Validasi setelah pembaruan catatan: 49/49 tes terarah, lint, typecheck, build dan verifikasi static export (83 berkas) lulus. Browser/IndexedDB nyata, kuota perangkat dan perilaku lintas tab nyata belum diverifikasi. Perubahan sejak tahap Database masih lokal; periksa status Git sebelum melanjutkan.

### Titik lanjut sesi — penataan komponen Analisa

- Branch kerja: `arena/e1c8f3e0-maestro-chess`; pemeriksaan terakhir menunjukkan HEAD lokal `9db28c0` dan branch remote `1c908eb`. Objek commit lokal sebelumnya `e54a4f5` tidak tersedia di checkout ini. Push biasa sebelumnya ditolak non-fast-forward; jangan menggabungkan, rebase, reset, atau force-push tanpa arahan eksplisit dan periksa keadaan Git aktual sebelum bertindak.
- Perubahan workspace mencakup penataan komponen bersama dan fitur dengan adaptor kompatibilitas; tahap Analisa terbaru memisahkan `formatAdvantage`, `PIECES_ORDER`, `kodeBendera`, `CapturedPieces`, `formatPlayerLabel`, `getArrows`, `getCapturedPieces`, dan `getMoves`. Rincian path, adaptor dan hasil tahap-tahap terdahulu ada di `.agents/ArsipTodo/PRD-PENATAAN-FITUR-ANALISA.md`. Perubahan yang sudah ada di workspace belum semuanya tercatat dalam riwayat lokal checkout ini.
- Validasi terakhir tahap `getMoves`: 53/53 tes terkait dan 1.393/1.393 tes penuh lulus; lint, typecheck dan `git diff --check` lulus. Build belum dijalankan pada tahap tersebut. Uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan.
- Untuk melanjutkan: baca aturan dan PRD, periksa status kerja serta riwayat lokal dan remote terlebih dahulu, pertahankan seluruh perubahan, lalu petakan satu kandidat kecil dari `Analisa/komponen/` beserta pemanggil, adaptor, dependensi, risiko dan tes. Minta persetujuan sebelum menyunting; jangan mengasumsikan penataan papan, helper Chess.com atau seluruh roadmap sudah selesai.

### Pembaruan penggabungan branch kerja

Penggabungan branch remote `1c908eb` ke pekerjaan lokal `cd8426d` telah diselesaikan setelah konflik diperiksa; isi hasil penggabungan sebelum pembaruan catatan identik dengan commit pekerjaan lokal. Riwayat remote dipertahankan tanpa rebase atau force-push. Hasil validasi setelah penggabungan: 1.393/1.393 tes, lint, typecheck, build, verifikasi static export, verifikasi Vercel lokal dan pemeriksaan whitespace lulus. Pengujian manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Periksa status push dan pemeriksaan PR aktual sebelum melanjutkan; catatan status non-fast-forward pada bagian sebelumnya adalah snapshot historis.

### Akun / Database — pekerjaan lanjutan

Pengguna menyetujui pengerjaan bertahap seluruh area Akun / Database dalam satu rangkaian tanpa persetujuan terpisah untuk setiap tahap, selama tidak mengubah perilaku atau mengambil keputusan berisiko tanpa izin. Audit awal dan pemindahan `rentangTanggal.js` ke `Akun/logika/` dengan adaptor lama tercatat di PRD; 15/15 tes terkait, suite 1.396/1.396, lint dan typecheck lulus. Area ini belum selesai: petakan seluruh pemanggil, state singleton, transaksi, fallback, migrasi data lama, jurnal penghapusan dan koordinasi lintas tab sebelum memindahkan data atau komponen bersama. Uji browser, penyimpanan, jaringan, kuota dan lintas tab nyata belum dilakukan. Periksa status Git aktual; perubahan tahap ini belum di-commit atau di-push.

### Akun / Database — modul koleksi awal

Daftar akun, pesan status simpan, dan parser/perbaikan tanggal PGN kini berada dalam `src/modul/koleksi/`, dengan fasad serta adaptor path lama; repository dan koordinasi masih di Analisa. Lihat PRD dan README modul untuk batas dan audit. Suite penuh 1.400/1.400, lint, typecheck, build, verifikasi static export dan Vercel serta diff-check lulus; browser, IndexedDB, kuota, jaringan dan lintas tab nyata belum diuji. Area Akun / Database belum selesai. Perubahan tahap ini dan rentang tanggal masih lokal, belum di-commit atau di-push; lanjutkan bertahap tanpa meminta izin tiap tahap, menjaga state singleton dan data pengguna.

### Akun / Database — penataan kode selesai

Repository koleksi, revisi, fallback dan pemulihan, penanda serta koordinasi akun telah dikelompokkan di `src/modul/koleksi/` dengan fasad dan adaptor kompatibilitas lama. Layanan tarik berada di Akun, status pemulihan di komponen bersama, dashboard/statistik di Wawasan, cache anti-cheat di modul analisis dan orkestrasi riwayat di Deteksi Engine. Satu instance state tetap dipakai oleh path lama dan baru; API publik database tetap 18 nama. Rincian audit dan tes terarah tercatat di PRD; penataan kode Akun / Database ditandai selesai, bukan seluruh pengujian nyata.

Validasi terakhir: 1.405/1.405 tes otomatis, lint, typecheck, build, verifikasi static export (83 berkas), verifikasi Vercel dan diff-check lulus. Simulasi dua instance memakai fake IndexedDB/storage, bukan dua tab nyata. Browser, visual, keyboard/sentuh, jaringan, IndexedDB/storage, kuota dan lintas tab nyata belum diuji. Semua perubahan setelah `dfe592a` masih lokal dan belum di-commit atau di-push. Snapshot pada entri terdahulu yang menyatakan penataan ini belum selesai adalah historis.

### Validasi sebelum commit penataan Akun / Database

Validasi ulang sebelum commit: 1.405/1.405 tes, lint, typecheck, build, verifikasi static export (83 berkas), verifikasi Vercel dan diff-check lulus. Uji browser, IndexedDB, kuota, jaringan dan lintas tab nyata masih belum dilakukan. Commit lama `11393e7` memakai identitas akun pemilik melalui GitHub dan dipertahankan tanpa mengubah riwayat; commit kerja baru memakai identitas Git pemilik. Periksa status Git dan PR aktual untuk mengetahui apakah perubahan telah di-push.
