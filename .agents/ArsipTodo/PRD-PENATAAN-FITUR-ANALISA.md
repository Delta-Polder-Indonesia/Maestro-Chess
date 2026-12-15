# PRD & Todo — Penataan Fitur di Folder Analisa

**Status:** roadmap bertahap; beberapa tahap telah diterapkan, sementara pekerjaan lanjutan tetap terbuka. Lihat hasil tiap tahap di bawah.

**Baseline:** snapshot workspace dan PR saat dokumen ini dibuat; periksa ulang sebelum melanjutkan.

**Acuan:** [roadmap Arsip Todo](README.md), [catatan kelanjutan](../../CATATAN-KELANJUTAN-MAESTRO-CHESS.md), [aturan repositori](../../AGENTS.md), dan [skill struktur fitur modular](../skills/struktur-fitur-modular/SKILL.md).

## 1. Masalah dan tujuan

`src/halaman/Analisa/` saat ini menjadi rumah bagi papan dan area kerja sekaligus layar Impor, Wawasan, Akun, Database, Engine, Pengaturan, serta sebagian mesin dan penyimpanan. Pengelompokan yang bercampur menyulitkan pencarian pemilik kode dan meningkatkan risiko mengubah fitur lain saat merawat satu fitur.

Tujuannya menata kode **secara bertahap menurut tanggung jawab fitur**, dengan modul bersama diambil melalui fasad yang sesuai. Hasil yang diinginkan adalah struktur mudah ditemukan dan dirawat tanpa mengubah tampilan, perilaku, penyimpanan, atau integrasi yang telah ada. Arsitektur tetap satu aplikasi **Modular Monolith**, bukan microservices.

Dokumen ini merinci roadmap lama, **bukan roadmap pengganti atau perintah memindahkan seluruh file sekaligus**. Rencana 0–1 memperinci R-00; Rencana 2 memperinci R-05 (Impor); Rencana 3 terkait R-02–R-07; dan Rencana 4 mengikuti R-08. Tahap pengelompokan Impor telah disetujui dan diterapkan lokal; kandidat Tahap 26 Analisis tetap pilihan terpisah yang belum otomatis disetujui atau wajib berurutan. Pohon dan nama folder tujuan di bawah adalah usulan yang harus dipastikan sebelum tahap terkait.

## 2. Baseline yang diperiksa

Bagian ini adalah snapshot historis saat dokumen dibuat, bukan status Git terkini.

- Branch sesi: `arena/e1c8f3e0-maestro-chess`; HEAD lokal saat pemeriksaan: `9db28c0a11f586c6d6fcd3996c0dc1adf7edaa0c`. Jangan menganggap baseline ini tetap sama pada sesi berikutnya.
- Workspace memiliki perubahan lokal terkait suara papan dan Teka-Teki, termasuk file yang belum terlacak. Perubahan ini harus dipertahankan; jangan melakukan reset, clean, checkout yang menimpa, atau staging massal untuk menyelaraskan workspace.
- PR #43 berstatus **merged** pada saat diperiksa, dengan head `46a904cf184f1b9fc9fc5dca288f42872e488e19`. Perbaikan suara jawaban Teka-Teki setelah PR tersebut masih berada di workspace; status penerbitannya harus diperiksa kembali sebelum tindakan Git.
- `src/halaman/Analisa/` memuat 191 file pada pemeriksaan ini, termasuk `akun/`, `database/`, `mesin/`, `konteks/`, `komponen/game/`, `komponen/pengaturan/`, dan berbagai layar di `komponen/nav/`. Jumlah ini adalah pengamatan, bukan target.
- `src/modul/` sudah memiliki modul bersama `analisis`, `sesi`, `pekerjaan`, `profil`, dan `tekaTeki`. Catatan Tahap 1–25 dan audit lama adalah historis; cocokkan ulang dengan kode, tes dan riwayat aktual sebelum memilih pekerjaan berikutnya.

## 3. Peta awal fitur dan risiko

| Kelompok | Bukti awal di kode saat ini | Risiko yang perlu dijaga |
|---|---|---|
| Area kerja / shell | `Analisa.jsx`, `komponen/areaKerja.jsx`, `tabBar.jsx`, `nav/nav.jsx` | Tab, lazy loading, sesi dan papan tetap terpasang ketika layar berubah. |
| Impor permainan | `komponen/nav/layarImpor.jsx`, `validasiImpor.js`; `areaKerja.jsx` juga memakai `validasiPgn` | Batas PGN/FEN/URL, HTTP/abort, draf, simpan koleksi, error, impor silang dan mock. |
| Wawasan | `komponen/nav/layarWawasan.jsx`, `komponen/nav/wawasan/`, `src/modul/analisis/wawasan.js` | Data akun/partai, filter, revisi, cache analisis, grafik dan state kosong. |
| Akun dan Database | `komponen/nav/layarAkun.jsx`, `layarDatabase.jsx`, `akun/`, `database/`, `basisData.js` | Data IndexedDB/fallback, lock, penghapusan, abort, pemulihan dan koordinasi antar-tab. |
| Papan dan Pengaturan | `komponen/game/`, `boardMenu/`, `menu/`, `pengaturan/`, `suaraPapan.js` | State papan, tab, fokus, seret, sentuh, keyboard, promosi, suara dan animasi. |
| Mesin dan Deteksi Engine | `mesin/`, `konteks/mesin.jsx`, `komponen/nav/layarDeteksiEngine.jsx`, `src/modul/analisis/` | API dan shim lama, worker, abort, output analisis serta batas dependensi. |
| Teka-Teki | Sudah mempunyai kelompok fitur di `src/halaman/TekaTeki/`; area kerja memuatnya secara lazy | Pertahankan perilaku latihan, integrasi papan/analisis, pengaturan, dan perubahan suara lokal. |

Peta ini belum merupakan inventaris seluruh impor, aset, CSS, tes, atau dependensi dinamis. Lengkapi berdasarkan kode aktual sebelum memindahkan setiap kelompok.

## 4. Prinsip dan batas

1. Kerjakan satu cakupan kecil yang disepakati setiap kali. Tugas dokumentasi ini tidak otomatis menyetujui tahap implementasi berikutnya.
2. Fitur khusus dikelompokkan dalam foldernya sendiri dengan entry point dan README; kode lintas fitur gunakan modul/komponen bersama yang sudah ada. Jangan menduplikasi implementasi demi memindahkan file.
3. `Analisa` tetap boleh menjadi shell/komposisi untuk area kerja dan integrasi yang memang menjadi tanggung jawabnya. Nama folder akhir diputuskan berdasarkan pemilik fitur dan dependensi nyata, bukan mengikuti pohon contoh secara mekanis.
4. Pertahankan kontrak import lama dengan adaptor/shim bila diperlukan. Jangan menghapus path, ekspor, singleton, aset, data atau dependensi tanpa bukti pemakaian dan persetujuan.
5. Tidak mengubah desain, teks, UX, hasil analisis, perilaku audio, aturan catur, format data, storage, jaringan, atau izin; bug yang ditemukan dilaporkan dan diperbaiki hanya dalam cakupan yang disetujui terpisah.
6. Hormati lisensi, token, komponen bersama dan standar SVG. Hindari refactor massal, dependensi baru, perubahan UI dan pemindahan data berisiko tanpa persetujuan.
7. Jangan melakukan commit, push, membuat PR, merge, atau memeriksa deployment Vercel hanya karena tertulis dalam roadmap. Ikuti instruksi pemilik, aturan branch sesi, dan skill identitas Git pada saat tindakan memang diminta.

## 5. Roadmap dan Todo bertahap

### Rencana 0 — Amankan baseline dan pekerjaan suara

- [ ] Periksa ulang branch, HEAD, status staged/unstaged/untracked dan perbedaan terhadap commit/PR yang relevan tanpa menimpa pekerjaan.
- [ ] Petakan perubahan suara lokal dan status publikasinya; pisahkan dari migrasi struktur dalam rencana kerja. Jika status Git tidak jelas, hentikan tindakan Git dan minta arahan.
- [ ] Catat tes yang benar-benar dijalankan dan keterbatasan uji browser/audio. Jangan menganggap tes lama sebagai bukti pada SHA baru.

### Rencana 1 — Inventaris dan rancangan batas

- [ ] Untuk fitur yang dipilih, daftar file, entry, ekspor, impor/re-export, alias, lazy import, mock, CSS, aset, penyimpanan, dan dependensi lintas fitur.
- [ ] Tentukan mana kode khusus fitur, shell, komponen catur/UI bersama, dan modul domain bersama. Catat alasan dan pemanggilnya.
- [ ] Ajukan satu cakupan kecil, lokasi tujuan, adaptor kompatibilitas, risiko serta tes kepada pemilik sebelum mengubah implementasi.

### Hasil pemetaan awal — kandidat Impor permainan

Pemetaan berikut dilakukan pada workspace dengan HEAD `9db28c0a11f586c6d6fcd3996c0dc1adf7edaa0c` dan perubahan lokal suara/dokumentasi yang masih ada. PR #43 tercatat merged dengan commit merge `be70666e7fbdc3bfaa07425bd7cd70f1cd08e406`; sebelum tindakan Git, periksa ulang referensi dan perbedaan workspace, jangan menganggap HEAD lokal sudah memuat commit tersebut. Tidak ada perubahan implementasi Impor pada pemetaan ini.

- **Layar:** `src/halaman/Analisa/komponen/nav/layarImpor.jsx`; dimuat lazy oleh `komponen/areaKerja.jsx`. Props publik: `onTutup`, `onImpor`, `onSebelumImpor`, `drafId`, dan `onDrafId`. Shell, panel tab dan pemulihan sesi tidak boleh di-reset.
- **Validasi dan jaringan:** `komponen/nav/validasiImpor.js` mengekspor `BATAS_IMPOR`, `KODE_GALAT`, `galatImpor`, `validasiPgn`, `validasiFen`, `uraikanTautanPartai`, `susunPgnDariTcn`, dan `ambilPgn`. Layar memakai sebagian ekspor; `areaKerja.jsx` memakai `validasiPgn` untuk titipan. Implementasi memakai `chess.js` dan `bacaPartaiPGN` dari `mesin/engine.js`: dependensi ini belum siap untuk dihapus atau dipindah otomatis.
- **Data dan tampilan:** layar memanggil `basisData.js`, `database/statusSimpan.js`, `src/modul/pekerjaan/index.js`, fasad galat sesi, terjemahan Analisa dan komponen panel/logo. Kontrak draf, simpan koleksi, pemulihan/error, URL resmi, ukuran, timeout dan pembatalan perlu dipertahankan.
- **Tes dan referensi:** `tests/analisa-import.test.mjs` mengimpor path validasi lama; `analisa-impor-draf.test.mjs` mengompilasi layar dan menggunakan mock path relatif; `analisa-riwayat-navigasi.test.mjs` memiliki mock lazy layar dan validasi. Tes batas Sesi/Pekerjaan, tab dan terjemahan juga merujuk jalur lama. Perubahan path harus menjaga kompatibilitas atau memperbarui pemanggil dan kontrak tes secara eksplisit.
- **Baseline terarah:** `node --test tests/analisa-import.test.mjs tests/analisa-impor-draf.test.mjs tests/analisa-riwayat-navigasi.test.mjs tests/analisa-tab-kerja.test.mjs tests/analisa-sesi-impor-batas.test.mjs tests/analisa-sesi-impor-karakterisasi.test.mjs` — **69/69 lulus** pada workspace tersebut. Tes ini memakai mock untuk sebagian UI/jaringan dan bukan bukti browser, layanan eksternal, aksesibilitas visual, atau keamanan data pengguna nyata.
- **Celah sebelum implementasi:** verifikasi cakupan karakterisasi untuk streaming respons, abort/timeout, perubahan tab, draf gagal pulih, PGN multi-partai dan output parser; tentukan uji tambahan dari bukti, bukan menganggap semuanya sudah terlindungi. Petakan juga glob Tailwind/CSS, build statis/subpath, impor dinamis, aset dan seluruh pemanggil sebelum menghapus path lama.

**Usulan yang telah disetujui (pemetaan historis):** kelompokkan `layarImpor.jsx` dan logika validasi khusus ke fitur Impor dengan entry point yang jelas, pertahankan adaptor path lama untuk layar/validasi dan identitas ekspor; jangan mengubah parser `engine.js`, storage, perilaku atau UI. Rancang penempatan bersama bila validasi digunakan lintas fitur, sehingga shell menggunakan fasad yang disepakati dan komponen bersama tidak bergantung pada implementasi fitur. Nama folder akhir dan ruang lingkup perlu disepakati setelah peta dependensi lengkap.

### Rencana 2 — Migrasi pertama yang disarankan: Impor permainan

**Status:** tahap kecil yang disetujui telah diterapkan di workspace, belum commit/push. Layar dan logika khusus berada di `src/halaman/ImporPermainan/`, shell memakai fasad validasi dan entry layar, sementara path lama menjadi adaptor dengan identitas ekspor yang sama. Parser `engine.js`, penyimpanan, panel dan logo tetap di Analisa sebagai dependensi warisan; pemindahannya bukan bagian tahap ini. Tahap 26 tetap keputusan terpisah.

**Gerbang:** baseline sebelum pemindahan 72/72, setelahnya 105/105 tes terarah dan 1.182/1.182 suite penuh; lint, typecheck, build dan `git diff --check` lulus. Tes Node memakai mock; browser, layanan eksternal dan storage nyata belum diuji manual. Perubahan suara dan dokumentasi lokal tetap ada; periksa perbedaannya terhadap PR #43 sebelum tindakan Git.

- [x] Audit `layarImpor.jsx`, `validasiImpor.js`, pemanggil `areaKerja.jsx`, penyimpanan draf, `basisData.js`, parser, test mocks, terjemahan dan aset.
- [x] Rancang pengelompokan misalnya `src/halaman/ImporPermainan/` dengan entry, `README.md` dan bagian khusus fitur; tentukan secara eksplisit API validasi yang dipakai shell serta adaptor path lama. Lokasi dan isi disetujui untuk tahap ini.
- [x] Jalankan dan bila perlu tambah tes karakterisasi pada implementasi lama untuk PGN/FEN/URL, batas, kesalahan, timeout/abort, draf, penyimpanan dan integrasi tab sebelum migrasi.
- [x] Migrasikan hanya cakupan yang disetujui, perbarui lazy import dan pemanggil yang relevan, pertahankan kontrak lama, lalu uji regresi dan batas modul.

### Hasil pemetaan awal — kandidat Wawasan UI

Pemetaan berikut dilakukan setelah tahap kecil Impor diterapkan lokal. Pemetaan ini adalah snapshot sebelum migrasi Wawasan; Deteksi Engine tetap di luar cakupan.

- **Entry dan batas:** `Analisa/komponen/areaKerja.jsx` memuat `nav/layarWawasan.jsx` secara lazy, dengan props `aktif` dan `akunTab`. Layar memakai akun tab atau `AnalyzeContext`, mengelola filter dan pembacaan partai, mengabaikan hasil permintaan usang dan berhenti berlangganan revisi saat nonaktif.
- **Komponen khusus:** `nav/wawasan/` berisi `kartuProfil`, `filterBar`, `kpiGrid`, `grafikTrenRating`, `distribusiHasil`, `kartuPembukaan`, `kartuAkurasi` dan `opsiWawasan`. `KELAS_RATING` juga diimpor langsung oleh tes profil. `ringkasanAntiCheat`, `ringkasanSidikAlat` dan `layarDeteksiEngine` terkait deteksi, bukan otomatis bagian dari pemindahan Wawasan.
- **Dependensi lintas batas:** daftar partai dan revisi dari `basisData.js`; akun dan koleksi dari `useAkunKoleksi`, `DashboardAkun`, `DaftarPembukaanAkun`; profil dari fasad `src/modul/profil/index.js`; agregasi melalui `src/modul/analisis/wawasan.js` dan cache hasil sesi melalui `analisisTersimpan.js`; selain itu `PanelLayar`, `SelectDaftar`, navigasi tab, lencana, ikon, tooltip, i18n dan hash PGN. Penyimpanan, langganan, cache, akun dan parser tidak boleh digandakan atau dipindah tanpa audit tersendiri.
- **Kontrak yang perlu dijaga:** pilihan akun dan tab aktif, filter yang tetap hidup antar tab, pemuatan ulang saat revisi, pembatalan logis permintaan usang, penghentian langganan, hasil analisis sesi berdasarkan hash PGN, warna/tooltip, aksesibilitas dan teks. Ada style visual grafik yang sudah ada; pemindahan bukan kesempatan untuk mengubahnya.
- **Tes dan lokasi:** `analisa-wawasan-karakterisasi` menguji agregasi dan integrasi layar dengan mock; `analisa-tab-panel` menguji aktivasi/revisi/filter; tes profil, akurasi, analisis tersimpan, Sesi, tema dan navigasi juga merujuk lokasi atau dependensi saat ini. Beberapa tes mengompilasi JSX dan memetakan path mock secara eksplisit. Tes batas analisis menyatakan hanya layar Wawasan memakai fasad tersebut; dokumentasi modul juga menyebut path konsumen.
- **Baseline:** sembilan suite Wawasan, tab, profil, akurasi, navigasi dan batas analisis tersimpan lulus **82/82** setelah `npm ci --no-audit --no-fund` (direktori dependensi tidak tersedia di awal sesi). Ini termasuk mock dan bukan uji browser, IndexedDB, jaringan profil atau tampilan nyata. Hasil tes penuh 1.182/1.182 tercatat pada tahap Impor sebelumnya, bukan uji ulang di tahap pemetaan ini.
- **Usulan untuk keputusan berikutnya:** pindahkan hanya layar Wawasan dan subkomponen khusus ke `src/halaman/Wawasan/`, tambahkan README dan adaptor path lama yang meneruskan ekspor, perbarui lazy import, mock dan tes batas. Biarkan data/akun, komponen bersama dan modul analisis di lokasi saat ini; catat dependensi warisan. Sebelum migrasi, periksa karakterisasi permintaan usang, unsubscribe, analisis/hash, perubahan akun dan identitas ekspor shim; tambah tes jika ada celah. Deteksi Engine dan migrasi storage tidak termasuk. Cakupan ini disetujui untuk dilanjutkan secara lokal; Deteksi Engine dan storage tetap di luar cakupan.

### Hasil tahap Wawasan UI — diterapkan lokal

Layar dan delapan komponen/opsi khusus kini berada di `src/halaman/Wawasan/`; shell menggunakan lazy entry baru. Path layar dan subkomponen lama menjadi adaptor langsung, termasuk ekspor bernama kartu pembukaan dan identitas konstanta opsi. Parser, akun, IndexedDB, cache, panel, ikon dan Deteksi Engine tidak dipindahkan; dependensi warisan dirinci pada README fitur. Konfigurasi lint untuk gambar native static export diperluas ke lokasi baru tanpa mengubah gambar atau UI.

Sebelum migrasi, tes tab diperluas untuk respons partai usang setelah pergantian akun (17/17 pada dua suite). Setelah migrasi 118/118 tes terarah dan tes adaptor 2/2 lulus; suite penuh **1.184/1.184**, lint, typecheck, build, verifikasi static export (83 berkas), dan `git diff --check` lulus. Tes adaptor JSX memeriksa penerusan dengan kompilasi/mock, opsi JS diuji identitas nyata. Browser, jaringan profil, IndexedDB dan pemeriksaan visual nyata belum diuji. Semua perubahan masih lokal; perubahan suara tetap dipertahankan.

### Hasil tahap Deteksi Engine UI — diterapkan lokal

- **Peta dan cakupan:** `areaKerja.jsx` memuat layar secara lazy dengan `onBukaAkun`, `akunTab`, dan `aktif`. Layar serta dua kartu `ringkasanAntiCheat` dan `ringkasanSidikAlat` dikelompokkan di `src/halaman/DeteksiEngine/`; ketiga path lama adalah adaptor default langsung. Perhitungan, agregasi, engine, cache, basis data, akun, laporan, panel dan aset tidak dipindahkan. Dependensi warisan dan batas fitur dijelaskan di README fitur.
- **Batas perilaku:** membuka layar tidak otomatis menganalisis; engine dipakai bersama papan; pencarian dibatalkan ketika tab tersembunyi; penggantian engine/akun serta penghapusan akun mempertahankan perilaku sebelumnya. Sanggahan dan pernyataan bahwa sinyal bukan bukti kecurangan tetap dipertahankan.
- **Baseline dan gerbang:** sembilan suite terkait sebelum migrasi 98/98; karakterisasi tambahan memastikan membuka layar tidak otomatis menjalankan analisis (16/16 pada dua suite). Setelah migrasi 125/125 tes terarah dan tes adaptor JSX 1/1 lulus. Suite penuh **1.185/1.185**, lint, typecheck, build, verifikasi static export (83 berkas) dan `git diff --check` lulus. Adaptor diuji lewat kompilasi dengan mock; browser, engine nyata, jaringan dan penyimpanan nyata belum diuji. Seluruh perubahan tetap lokal tanpa commit/push.

### Hasil tahap entry Pengaturan — diterapkan lokal

- **Pemetaan:** layar lama dimuat lazy oleh `areaKerja.jsx` dengan prop `aktif`. Ia mengimpor katalog, kontrol papan/rating/langkah/tampilan, preferensi Sesi, i18n, panel dan ikon. `pilihRingkas.jsx` dan `setBidak.js` juga dipakai Teka-Teki; tema/preferensi dan kontrol lain memiliki banyak pemakai serta tes. Maka hanya entry layar dipindah ke `src/halaman/Pengaturan/Pengaturan.jsx`, dengan adaptor default pada path lama. Katalog, kontrol, penyimpanan, tema, suara, SVG dan engine tidak dipindahkan atau diubah; detail dependensi dicatat di README fitur.
- **Gerbang:** delapan suite sebelum pemindahan 181/181; setelah pemindahan sembilan suite 186/186 dan tes adaptor JSX 1/1. Suite penuh **1.186/1.186**, lint, typecheck, build, verifikasi static export (83 berkas), serta `git diff --check` lulus. Tes adaptor memakai kompilasi/mock. Browser, keyboard/sentuh, audio dan penyimpanan nyata belum diverifikasi manual.
- **Belum selesai:** ini belum pengelompokan menyeluruh fitur Pengaturan; kontrol lintas fitur memerlukan inventaris, rancangan komponen bersama dan karakterisasi lanjutan. Papan, Akun, Database, dependensi warisan dan pekerjaan R-08 tetap terbuka. Semua perubahan lokal tanpa commit/push.

### Hasil tahap entry Akun — diterapkan lokal

- **Peta dan cakupan:** `areaKerja.jsx` memuat layar Akun dengan `onAkunDihapus`, `akunTab` dan `aktif`. Layar memiliki integrasi daftar akun, panel tarik, IndexedDB, migrasi, koordinasi operasi/penghapusan dan cache anti-cheat. Hanya entry layar dikelompokkan di `src/halaman/Akun/Akun.jsx`; path lama adalah adaptor default langsung. Komponen, data, cache, engine, storage dan koordinasi tetap pada lokasi semula dan masih merupakan dependensi warisan yang digunakan fitur lain.
- **Kontrak dijaga:** operasi penghapusan berurutan dan galat, pembatalan pekerjaan, penyegaran revisi, sinkronisasi akun lintas tab dan pilihan akun independen. Tidak mengubah skema atau transaksi; rincian di README fitur.
- **Gerbang:** sebelum pemindahan 68/68 tes terarah; setelah pemindahan 68/68 dan tes adaptor JSX 1/1. Suite penuh **1.187/1.187**, lint, typecheck, build, verifikasi static export (83 berkas), serta `git diff --check` lulus. Tes adaptor dan sebagian operasi memakai mock; browser, IndexedDB, storage lintas tab dan jaringan nyata belum diuji manual.
- **Belum selesai:** komponen dan logika akun masih berada di Analisa, serta dipakai Wawasan, Deteksi Engine dan Database. Penataan lanjutan memerlukan inventaris bersama dan tes sebelum migrasi. Seluruh pekerjaan tetap lokal tanpa commit/push.

### Hasil tahap entry Database — diterapkan lokal

- **Pemetaan dan cakupan:** shell memuat layar dengan `onTutup`, `onAnalisa`, `onBukaAkun`, `aktif`. Entry dipindah ke `src/halaman/Database/Database.jsx`; path lama meneruskan default langsung sehingga cache sesi ringkasan, tabel, rekap dan pilihan tampilan tetap satu instance. Subkomponen tabel/dialog/format, `basisData.js`, data akun, transaksi, migrasi, fallback dan revisi tidak dipindahkan. README fitur menjelaskan dependensi yang tersisa.
- **Gerbang:** sembilan suite terkait sebelum dan sesudah pemindahan masing-masing 89/89, tes adaptor 1/1; suite penuh **1.188/1.188**, lint, typecheck, build, verifikasi static export (83 berkas) dan `git diff --check` lulus. Aturan lint pengecualian nama `_` diperluas ke lokasi baru tanpa mengubah perilaku layar. Tes memakai mock dan fake IndexedDB; browser, IndexedDB nyata, penghapusan/ekspor dan data lama belum diuji manual.
- **Status:** baru entry layar, bukan migrasi Database atau data secara menyeluruh. R-04 dan audit subkomponen masih terbuka. Perubahan tahap ini masih lokal; riwayat dan status Git harus dicek ulang sebelum tindakan publikasi.

### Hasil tahap komponen UI Database — diterapkan lokal

Setelah tahap entry di atas, sembilan berkas tabel, panel, dialog, format dan ikon khusus dipindahkan ke `src/halaman/Database/komponen/`. Path lama setiap berkas menjadi adaptor langsung; ekspor bernama/default dan identitas fungsi format dilindungi tes. Layar memanggil lokasi baru, sementara cache tetap satu sumber di entry. `basisData.js`, IndexedDB, transaksi, migrasi, revisi, data akun, navigasi dan ikon warisan Analisa tidak dipindahkan. Laporan tahap entry di atas adalah snapshot historis sebelum komponen dipindahkan.

Baseline 90/90 tes terarah sebelum pemindahan; setelahnya 95/95 tes terarah dan tes batas adaptor 2/2. Suite penuh **1.189/1.189**, lint, typecheck, build, verifikasi static export (83 berkas) dan `git diff --check` lulus. Tes JSX menggunakan kompilasi/mock, sementara fungsi format diuji identitas nyata. Browser, IndexedDB nyata, penghapusan/ekspor dan data lama belum diuji manual. R-04 dan dependensi bersama tetap terbuka; perubahan Database masih lokal.

### Hasil tahap komponen UI Akun — diterapkan lokal

Lima komponen khusus layar Akun (`DaftarAkun`, `FormulirAkun`, `KartuAkun`, `PanelTarikPartai`, dan `PemilihRentang`) dikelompokkan di `src/halaman/Akun/komponen/`; path lama meneruskan ekspor default langsung. Dashboard dan daftar pembukaan digunakan Wawasan dan tetap di Analisa, bersama layanan unduhan, data, koordinasi, cache, tanggal, database dan penyimpanan. Laporan entry Akun di atas adalah snapshot historis sebelum pemindahan lima komponen ini. Kontrak penghapusan, pembatalan, status penyimpanan, progres, revisi dan lintas tab tidak diubah.

Baseline 80/80 tes terarah sebelum dan sesudah pemindahan; tes adaptor 2/2. Suite penuh **1.190/1.190**, lint, typecheck, build, static export (83 berkas) dan `git diff --check` lulus. Konfigurasi lint untuk gambar native static export diterapkan pada lokasi Akun yang baru. Pengujian JSX memakai mock; browser, jaringan, IndexedDB nyata dan sinkronisasi lintas tab nyata belum diuji manual. Data dan komponen bersama lain tetap menjadi pekerjaan lanjutan; semua perubahan sejak tahap Database masih lokal.

### Hasil tahap grup kontrol Pengaturan — diterapkan lokal

Lima grup khusus (`themes`, `ratings`, `moves`, `tampilan`, `bestMoves`) dan katalog dikelompokkan di `src/halaman/Pengaturan/komponen/`; path lama menjadi adaptor langsung, termasuk `daftarRating` dan identitas katalog. Primitive seperti `pilihRingkas`, `setBidak`, slider, sakelar, `Arrow`, gambar dan preferensi tetap pada lokasi semula karena dipakai lintas layar/fitur atau bergantung pada papan. Entry Pengaturan memakai lokasi baru. Snapshot tahap entry di atas mendahului tahap ini; README fitur menjelaskan dependensi tersisa.

Baseline sebelum migrasi 205/205 tes terarah dan sesudahnya 205/205; tes adaptor 2/2. Suite penuh awal menemukan satu tes yang masih membaca adaptor alih-alih implementasi; path assertion diperbaiki, rerun suite **1.191/1.191** lulus. Lint, typecheck, build, verifikasi static export (83 berkas), dan `git diff --check` lulus; aturan lint gambar native diperluas untuk lokasi baru. Tes JSX memakai mock; browser, keyboard/sentuh, audio dan storage nyata belum diverifikasi. Semua perubahan sejak tahap Database masih lokal.

### Triase A-01 — `pastikanKoleksi` (snapshot sebelum perbaikan)

Pengujian baru `tests/analisa-koleksi-pastikan-karakterisasi.test.mjs` memakai fake IndexedDB dan nama akun sintetis, tanpa mengubah implementasi penyimpanan:

1. Pada commit sukses, urutan teramati adalah commit → revisi → hasil; record dapat dibaca kembali.
2. Abort setelah permintaan `put` mengembalikan objek koleksi kepada pemanggil meskipun record tidak tersimpan; revisi tidak naik pada skenario ini.
3. Dengan galat `get` yang disuntik lewat stub dan abort sesudah `put`, fungsi mengembalikan objek dan revisi naik **sebelum** abort, sementara record tidak tersimpan. Ini membuktikan jalur kode pada simulasi, bukan bukti frekuensi atau kondisi galat pada browser nyata.

Tes tersebut sengaja mencatat perilaku lama yang bermasalah, bukan menyatakan perilaku itu benar; setelah kontrak perbaikan disepakati, ubah tes menjadi ekspektasi keselamatan baru. Tes ini plus `analisa-p1-indexeddb` dan `analisa-revisi-storage` lulus 21/21; suite penuh **1.194/1.194**, lint, typecheck dan `git diff --check` lulus. Build tidak diulang pada tahap yang hanya menambah tes/dokumentasi. Browser/IndexedDB nyata dan kegagalan kuota perangkat belum diuji.

**Keputusan pada saat triase:** perlukan kontrak eksplisit untuk membedakan koleksi tersimpan dari kegagalan, notifikasi hanya setelah keberhasilan relevan dan perilaku pemanggil. Tahap perbaikan disetujui setelah triase; lihat hasil terbaru di bawah. A-02 belum dituntaskan oleh triase ini.

### Perbaikan A-01 — diterapkan lokal

Perbaikan disetujui setelah triase: jalur IndexedDB `pastikanKoleksi` kini menunggu `transaction.oncomplete` sebelum mengembalikan record; record baru menaikkan revisi hanya setelah commit, sedangkan galat baca, galat tulis dan abort menghasilkan `null` tanpa revisi palsu. Koleksi yang sudah ada tidak ditulis ulang, dan hasilnya juga menunggu transaksi selesai. Penanganan error menunggu abort agar kunci tidak dilepas sebelum rollback. Schema, data, format dan jalur fallback tidak diubah: fallback tetap dapat mengembalikan objek yang hanya ada di memori jika storage gagal, sehingga itu bukan bukti persistensi permanen. Pemanggil UI saat ini mengabaikan nilai `null`; tidak ada peringatan baru yang ditambahkan pada tahap ini.

Tes karakterisasi lama diubah menjadi ekspektasi keselamatan dan ditambah kasus commit, abort setelah put atau pembacaan record lama, galat baca tersimulasi, quota sinkron, operasi setelah gagal dan fallback memori. Empat suite terarah **28/28**, suite penuh **1.198/1.198**, lint, typecheck, build, verifikasi static export (83 berkas) dan `git diff --check` lulus. Uji menggunakan fake IndexedDB, penyimpanan sintetis dan injeksi; browser/IndexedDB nyata, kuota fisik, serta perilaku lintas tab nyata masih memerlukan verifikasi. A-02 dan notifikasi kegagalan UI tetap di luar tahap ini. Perubahan belum commit/push.

### Triase A-02 — pembacaan daftar akun saat penghapusan parsial

Pada triase sebelum perbaikan A-02, `tests/analisa-a02-karakterisasi.test.mjs` mereproduksi penghapusan satu partai sintetis dengan fake IndexedDB, Web Locks dan localStorage tiruan. Kegagalan baca disuntik setelah commit penghapusan: revisi naik, penghapusan dilaporkan gagal, pilihan tetap pada akun semula dan callback sukses tidak dipanggil, tetapi daftar pada panel menjadi kosong. Daftar pada storage tiruan tetap berisi akun; setelah pembacaan dipulihkan dan panel diaktifkan ulang, daftar muncul kembali. Partai sintetis yang ditargetkan memang sudah terhapus; hasil ini tidak membuktikan kehilangan atau pemulihan data lain.

Penyebab yang teramati: listener revisi membaca ulang daftar melalui `bacaDaftarAkun`, yang mengembalikan daftar kosong baik untuk data kosong maupun kesalahan pembacaan. Tes memakai React Test Renderer dan komponen anak tiruan; browser, IndexedDB, kuota dan lintas tab nyata belum diuji. Ini adalah snapshot triase sebelum perbaikan yang disetujui berikutnya.

### Perbaikan A-02 — diterapkan lokal

Pembaca baru `cobaBacaDaftarAkun` membedakan daftar kosong dari akses gagal atau JSON rusak; `bacaDaftarAkun` lama tetap mempertahankan kontraknya. Layar Akun menjaga daftar terakhir yang berhasil dibaca, menampilkan peringatan dan tombol baca ulang; jika belum ada bacaan yang berhasil, daftar kosong tidak ditampilkan seolah-olah pasti kosong. Penambahan dan pemilihan tidak menulis daftar setelah pembacaan gagal; `tambahKeDaftar` kini mengembalikan `null` pada kegagalan baca. Terjemahan Indonesia dan Inggris ditambahkan. Database dan hook `useAkunKoleksi` juga memakai pembacaan baru: Database memperingatkan dan tidak menyinkronkan daftar yang gagal dibaca, sementara hook mempertahankan daftar terakhir dan menyampaikan galat ke layar Wawasan dan Deteksi Engine. Ketiga layar menyediakan percobaan ulang. Pencarian seluruh `src` menemukan tidak ada pemanggil aplikasi untuk `bacaDaftarAkun` lama; fungsi itu tetap tersedia untuk kompatibilitas. `hapusDariDaftar` juga menolak nilai daftar yang rusak tanpa menulis ulang.

Tes karakterisasi diperbarui untuk mempertahankan daftar, menolak penulisan setelah gagal baca dan mencoba ulang, serta menguji bacaan awal gagal, daftar kosong dan data rusak. Setelah audit pemanggil lain, suite terarah **54/54**, suite penuh **1.203/1.203**, lint, typecheck, build, verifikasi static export (83 berkas) dan `git diff --check` lulus. Tes menggunakan fake IndexedDB, storage dan Web Locks tiruan serta React Test Renderer; browser, IndexedDB, kuota, dan lintas tab nyata belum diuji. Perubahan ini belum commit/push; A-02 memerlukan verifikasi nyata sebelum dinyatakan tuntas.

### Karakterisasi galat baca koleksi dan statistik (sebelum perbaikan)

Pada workspace setelah A-02, `tests/analisa-koleksi-statistik-galat-karakterisasi.test.mjs` menguji data sintetis dengan fake IndexedDB. Stub `getAll` yang memanggil `onerror` menghasilkan `[]` seperti basis yang benar-benar kosong; pada simulasi tersebut ringkasan seluruh basis melaporkan nol koleksi meskipun satu partai masih terbaca. Setelah stub dipulihkan, koleksi terbaca kembali.

Stub `count` yang melempar secara sinkron membuat pembacaan partai mengembalikan `galat: true`, tetapi statistik ringan mengembalikan nilai nol dan menyimpannya sebagai cache. Setelah stub dipulihkan, pembacaan partai menunjukkan satu partai, sedangkan statistik tetap nol sampai revisi berubah. Pada pembacaan cache, hasil juga tidak memuat field `putihMenang`, `hitamMenang` dan `seri`, yang ada pada hasil perhitungan awal. Koleksi yang benar-benar kosong menghasilkan statistik nol dan cache-nya terinvalidasi setelah tulis.

Lima suite terarah **35/35**, lint, typecheck dan `git diff --check` lulus. Galat diinjeksi lewat stub, bukan kegagalan IndexedDB di browser nyata; operasi lintas tab dan kuota nyata belum diuji. Pada saat triase implementasi dan kontrak belum diubah; perbaikan disetujui setelah triase.

### Perbaikan galat baca koleksi dan statistik

`ambilSemuaKoleksi` tetap mengembalikan array pada keberhasilan, tetapi menolak promise pada galat request, transaksi atau data tidak valid. Statistik ringan dan ringkasan seluruh basis meneruskan galat baca, termasuk pembacaan PGN warisan dan kursor; statistik gagal tidak masuk cache. Hasil cache statistik ringan kini memuat field yang sama dengan perhitungan awal. Jalur fallback memori tetap menggunakan kontrak sebelumnya dan tidak membuktikan semua data persisten terbaca.

Database mempertahankan ringkasan terakhir jika pembacaan gagal, menampilkan peringatan dan percobaan ulang. Hook bersama mempertahankan koleksi terakhir serta meneruskan galat dan retry ke Wawasan dan Deteksi Engine. Tes memakai fake IndexedDB, stub serta React Test Renderer. Browser dan IndexedDB nyata, kuota perangkat dan lintas tab nyata belum diuji.

### Karakterisasi gagal tulis daftar akun (sebelum perbaikan)

`tests/analisa-akun-gagal-tulis-karakterisasi.test.mjs` memakai akun dan storage tiruan: pembacaan awal berhasil, lalu `setItem` khusus daftar akun melempar `QuotaExceededError`. `tambahKeDaftar` mengembalikan daftar dengan akun baru meski daftar tersimpan tetap seperti sebelumnya; setelah tulis dipulihkan, percobaan berikutnya menyimpan daftar tersebut.

Pada tes React Test Renderer dengan layar, daftar dan formulir asli, serta kartu, panel tarik dan basis data tiruan tanpa notifikasi revisi, akun baru terpilih dan tampil pada daftar meski tidak tersimpan; tidak ada alert layar atau peringatan global pada skenario tersebut. Setelah panel dinonaktifkan dan diaktifkan lagi, daftar dibaca kembali dari storage dan akun baru tidak lagi ada di daftar, tetapi pilihan tetap akun baru. Pemanggilan penyiapan koleksi diamati melalui stub, bukan bukti koleksi benar-benar tersimpan. Ini karakterisasi sebelum perbaikan yang disetujui; tes kini memeriksa kontrak baru. Browser, kuota fisik, IndexedDB dan lintas tab nyata tidak diuji.

### Perbaikan gagal tulis daftar akun

`cobaTambahKeDaftar` memberikan status berhasil, gagal baca atau gagal tulis; akun yang sudah ada tidak ditulis ulang. API lama `tambahKeDaftar` dipertahankan untuk kompatibilitas dan masih memiliki perilaku lama saat gagal tulis. Layar Akun memakai API baru untuk penambahan, pemilihan dan penyelarasan akun terpilih dari luar. Pada gagal tulis, daftar dan pilihan yang sudah ada dipertahankan, penyiapan koleksi untuk akun baru tidak dimulai, dan peringatan menyediakan coba simpan lagi. Percobaan ulang membaca daftar terbaru di bawah lock. Riwayat formulir ditulis hanya setelah penambahan awal berhasil; percobaan ulang melalui peringatan tidak menulis riwayat formulir.

Pengaktifan kembali akun yang sebelumnya dihapus tetap terjadi sebelum penulisan daftar, keduanya bukan transaksi atomik: jika daftar gagal ditulis, penanda generasi mungkin sudah diaktifkan, meski daftar dan pilihan tidak diubah. Tes memakai storage sintetis, fake IndexedDB dan React Test Renderer dengan sebagian komponen tiruan; browser, kuota fisik, IndexedDB nyata dan lintas tab nyata belum diuji.

### Abort penghapusan satu partai

Karakterisasi dengan fake IndexedDB menunjukkan abort setelah request selesai tanpa event error: sebelum perbaikan, promise `hapusPartai` dan operasi lock berikutnya masih tertunda pada batas pengamatan, meski partai dan metadata tetap utuh. Abort pada request `get` yang masih tertunda memicu error request dalam simulasi tersebut dan menghasilkan `false`.

Jalur IndexedDB `hapusPartai` kini menyelesaikan promise dengan `false` pada `transaction.onabort`; error request atau transaksi ditandai sambil menunggu akhir transaksi, sehingga lock tidak dilepas sebelum abort. Jika penyiapan gagal setelah transaksi dibuat, transaksi dicoba dibatalkan. Revisi tetap hanya naik pada commit. Pada tes abort tanpa error, partai dan metadata tetap ada, revisi tidak berubah, lock lokal dapat dipakai kembali dan layar Database menampilkan pesan gagal yang sudah ada. Tes juga memeriksa commit sukses dan error request. UI diuji dengan React Test Renderer serta sebagian komponen dan pembacaan tiruan; IndexedDB browser nyata, kuota perangkat dan lintas tab nyata belum diuji.

### Karakterisasi dan perbaikan galat baca ekspor PGN

Sebelum perbaikan, pada data sintetis dengan fake IndexedDB, koleksi kosong menghasilkan string ekspor kosong. Setelah satu partai disimpan, stub `count` yang melempar secara sinkron membuat `ambilDaftarPartai` mengembalikan `galat: true`, tetapi `eksporPgnKoleksi` tetap mengembalikan string kosong. Pada React Test Renderer, layar Database dengan pembacaan metadata dan komponen lain sebagian ditirukan membuka dialog ekspor kosong, bukan notifikasi gagal.

Ekspor kini menolak promise saat hasil pembacaan menyatakan galat; hasil kosong yang valid tetap berupa string kosong. Database adalah satu-satunya pemanggil aplikasi dan memakai notifikasi gagal yang sudah tersedia beserta terjemahan ID/EN, tanpa perubahan komponen UI. Tes sintetis memeriksa kegagalan dan abort `count` serta kegagalan penyiapan kursor bersaring, hasil kosong dan PGN berhasil, notifikasi gagal, dialog kosong serta percobaan ulang. Setelah stub dipulihkan, PGN dapat dibaca kembali tanpa perubahan revisi. Jalur fallback memori tidak diubah dan tidak membuktikan semua data persisten terbaca. Browser dan IndexedDB nyata, kuota perangkat dan lintas tab nyata belum diuji.

### Karakterisasi cache tabel partai saat galat baca

Pada tes sintetis dengan fake IndexedDB dan React Test Renderer, tabel Database mula-mula membaca satu partai. Ketika revisi tiruan berubah dan stub `count` melempar, pembacaan mengembalikan `galat: true`; layar menampilkan notifikasi gagal tetapi mengganti baris dan total dengan kosong. Setelah stub dipulihkan, pembacaan langsung membuktikan partai masih ada. Membuka ulang layar dengan kueri dan revisi tiruan yang sama memakai cache kosong tanpa pembacaan baru atau notifikasi; perubahan revisi tiruan berikutnya memicu pembacaan dan baris muncul kembali. Kontrol basis yang benar-benar kosong juga menggunakan cache kosong tanpa notifikasi. Tes memakai layar asli, tetapi metadata, daftar akun, revisi, notifikasi dan komponen anak sebagian ditirukan; tidak membuktikan kejadian lintas tab, IndexedDB atau browser nyata. Ini merupakan hasil sebelum perbaikan berikut.

### Perbaikan cache tabel partai saat galat baca

Database tidak memasukkan hasil gagal atau promise yang ditolak ke cache tabel partai. Saat gagal, baris disembunyikan dan tab Partai menampilkan peringatan serta tombol baca ulang; total sebelumnya dipertahankan secara internal agar retry tetap meminta halaman yang sama. Hasil kosong yang valid tetap masuk cache. Retry memaksa pembacaan kueri terkini, dan token mencegah hasil permintaan lama menimpa keadaan terbaru. Tes memeriksa cache kosong valid, galat sintetis, buka ulang, retry tanpa revisi, pergantian kueri, promise tertunda dan halaman kedua, termasuk panel tabel asli dengan dependensi tiruan. Browser/IndexedDB nyata, kuota perangkat dan lintas tab nyata belum diuji; fallback memori tidak diubah.

### Karakterisasi gagal menulis penanda akhir penghapusan akun

Pada tes sintetis dengan fake IndexedDB, storage memori dan Web Locks tiruan, penulisan status generasi `terhapus` disuntik gagal setelah penghapusan koleksi dan penyimpanan daftar akun berhasil. Layar Akun menampilkan pesan gagal dan mempertahankan daftar serta pilihan lama, tanpa memanggil callback keberhasilan; namun partai dan koleksi akun sudah tidak ada di IndexedDB dan daftar tersimpan sudah tidak memuat akun itu. Penanda kembali `aktif` dengan generasi baru dan tidak ada notifikasi penghapusan `terhapus` pada listener lokal. Akun lain dan partainya tetap ada. Setelah injeksi dilepas, penghapusan ulang melalui handler menyelesaikan penanda, memperbarui daftar dan pilihan, serta memanggil callback. Pembersihan cache anti-cheat, komponen anak dan Web Locks ditirukan; hasil ini tidak membuktikan perilaku browser, IndexedDB, kuota perangkat atau lintas tab nyata. Ini adalah kondisi sebelum perbaikan berikut.

### Pemulihan penghapusan akun parsial

Penghapusan kini menyimpan jurnal sementara berisi platform dan nama akun di localStorage di bawah lock sebelum langkah destruktif; bila jurnal tidak dapat ditulis, penghapusan tidak dimulai. Setelah itu pemulihan basis, penanda `menghapus`, penghapusan koleksi/partai dan cadangan, pembersihan cache deteksi, penghapusan dari daftar, serta penanda `terhapus` dijalankan berurutan. Jurnal dihapus terakhir; nama tetap tersimpan dalam jurnal sampai pembersihan tersebut berhasil. Jika langkah mana pun gagal, jurnal dipertahankan dan tidak ada rollback yang mengklaim data kembali utuh. Jika penanda akhir atau retry gagal, status dapat tetap `menghapus`; jika hanya pembersihan jurnal gagal, status dapat sudah `terhapus`. Keduanya tetap tertunda dan dapat dicoba ulang secara idempoten di bawah lock.

Akun yang tercatat tertunda tidak dapat diaktifkan kembali atau memulai operasi akun; jurnal rusak/tidak terbaca juga menahan operasi untuk menghindari penambahan data yang akan terhapus, dan layar memperingatkan serta menyediakan baca ulang. Layar Akun menampilkan akun tertunda dan tombol menyelesaikan penghapusan, termasuk setelah layar dibuka ulang. Retry usang memeriksa jurnal di bawah lock dan tidak menghapus akun yang sudah tidak tertunda. Sinkronisasi pilihan lintas tab menunggu penanda selesai dan jurnal bersih. Kasus lama yang sudah kehilangan identitas dari daftar sebelum jurnal tersedia tidak dapat ditemukan otomatis dari penanda yang hanya berupa hash.

Tes memakai data sintetis, fake IndexedDB, storage dan Web Locks tiruan serta React Test Renderer: galat penanda akhir dan retry lanjutan, jurnal gagal ditulis atau dihapus, jurnal rusak, pembukaan ulang, retry usang dan sinkronisasi event tiruan. Pembersihan cache anti-cheat dan sebagian komponen ditirukan. Browser/IndexedDB nyata, kuota perangkat, pemulihan setelah restart browser dan lintas tab nyata masih perlu diuji; jurnal tidak dapat memberi pemulihan bila storage tetap tidak terbaca.

### Karakterisasi galat baca PGN pada pengurutan ulang

Pada dua partai sintetis dalam fake IndexedDB, `ambilPartai` mengembalikan `null` baik untuk ID yang tidak ada maupun saat `get` melempar atau transaksi dibatalkan sebelum request selesai. Pada kueri `ambilDaftarPartai` yang mengurutkan ulang berdasarkan putih dan meminta PGN, galat untuk satu ID menghasilkan total dua dan baris metadata tanpa properti PGN untuk ID itu, bersama PGN lengkap untuk ID lain, tanpa `galat: true`. Kueri metadata saja tidak memanggil `get` individual. `eksporPgnKoleksi` dengan opsi urut tersebut menolak dengan `TypeError` saat mengakses PGN yang hilang; ekspor default jalur tanggal dalam tes tetap berhasil, dan handler ekspor Database saat ini tidak meneruskan opsi urut. Setelah injeksi dilepas, kedua PGN kembali terbaca tanpa perubahan revisi. Ini kondisi sebelum perbaikan berikut; UI dan kondisi konkuren nyata tidak diuji. Fake IndexedDB dan injeksi sinkron/abort tidak membuktikan perilaku browser, kuota atau lintas tab nyata.

### Perbaikan pembacaan ulang PGN

`ambilPartai` tetap mengembalikan `null` untuk ID yang tidak ditemukan, tetapi menolak promise pada kegagalan request, transaksi atau penyiapan IndexedDB. Hasil menunggu transaksi selesai, sehingga abort setelah request sukses tidak dilaporkan berhasil. Jika pembacaan ulang pada kueri terurut gagal atau baris sudah hilang, kueri mengembalikan `galat: true` tanpa hasil parsial; ekspor meneruskan galat melalui mekanisme penolakan yang sudah ada. Pembacaan metadata saja tetap tidak membaca ulang PGN. Dua pembacaan bukan snapshot atomik: perubahan rekaman dengan ID yang sama di antaranya masih mungkin menghasilkan data dari versi berbeda.

Database membedakan PGN tidak tersedia dari galat baca dengan notifikasi yang sudah memakai border tipis; percobaan ulang dapat dilakukan melalui aksi yang sama. Tes memakai fake IndexedDB, injeksi dan React Test Renderer dengan sebagian dependensi tiruan, mencakup galat penyiapan, abort sebelum dan sesudah sukses request, baris hilang, ekspor, UI dan pembacaan ulang. Fallback memori saat database tidak terbuka tidak diubah dan `null` di jalur tersebut tidak membuktikan bahwa data persisten tidak ada. Browser/IndexedDB nyata, kuota, kondisi konkuren dan lintas tab nyata belum diuji.

### Karakterisasi gabung pemain pada gagal tulis fallback

Pada tes sintetis tanpa IndexedDB, snapshot awal berisi dua partai dalam satu koleksi dan satu partai koleksi lain. Saat storage tiruan menolak tulisan, `gabungkanPemain` mengembalikan `{ diubah: 2, nama: "Baru" }` dan menaikkan revisi, sementara perubahan nama dan header PGN hanya tampak di memori dan snapshot terakhir tidak berubah. Instance modul cadangan baru membaca nama lama dari snapshot. Setelah tulisan diizinkan lagi, mengulangi penggabungan yang sama dalam sesi awal mengembalikan `diubah: 0` dan tidak menulis snapshot; instance baru masih membaca nama lama. Pada tes yang sama, penyimpanan partai lain yang berhasil kemudian ikut menulis perubahan memori tertunda ke snapshot. Kontrol penggabungan dengan tulisan sukses tersimpan, dan partai koleksi lain tidak diubah.

Ini adalah kondisi sebelum perbaikan berikut; pencarian pemanggil aplikasi hanya menemukan ekspor fasad, bukan aksi gabung pada layar Akun atau Database. Storage memori dan instance modul baru bukan restart browser atau uji kuota fisik; IndexedDB nyata, lintas tab nyata dan kondisi konkuren belum diuji.

### Perbaikan gabung pemain pada fallback

Dipilih rollback, bukan mempertahankan hasil gabung sementara: setelah sinkronisasi snapshot di bawah lock, perubahan nama dan PGN disiapkan lalu disimpan sebagai satu snapshot. Jika penyimpanan gagal, rekaman yang diubah dikembalikan ke kondisi memori sebelumnya, revisi tidak naik, dan hasil `{ diubah: 0, nama: "" }` menunjukkan kegagalan; `{ diubah: 0, nama: tujuan }` menunjukkan tidak ada kecocokan yang terlihat. Hasil dengan `diubah` positif hanya dilaporkan setelah snapshot tersimpan. Retry memproses kembali nama lama, sehingga penyimpanan operasi lain tidak dapat menyimpan perubahan gabung yang sudah dibatalkan. Data sementara lain yang sudah ada tetap dipertahankan; snapshot yang berhasil tetap dapat menyimpan data sementara lain sesuai perilaku fallback sebelumnya.

Tes sintetis mencakup gagal tulis berulang, retry, perubahan akun lain, catatan yang sudah sementara, snapshot lebih baru, snapshot rusak, lock lintas tab tidak tersedia dan pemulihan ke fake IndexedDB. Tidak ada perubahan UI atau pemanggil aplikasi. Jalur fallback tetap hanya melihat data yang tersedia di memori/snapshot; saat IndexedDB tidak terbuka atau snapshot tidak terbaca, hasil tanpa kecocokan tidak membuktikan bahwa data persisten tidak ada. Restart browser, IndexedDB nyata, kuota perangkat, kondisi konkuren dan lintas tab nyata belum diuji.

### Karakterisasi penghapusan snapshot setelah pemulihan (sebelum integrasi)

Pada tes sintetis dengan fake IndexedDB dan storage tiruan, pemulihan satu partai menyelesaikan transaksi IndexedDB, tetapi injeksi galat saat menghapus kunci snapshot membuat snapshot lama tetap ada dan `bukaDB` tetap mengembalikan koneksi. `hapusPartai` kemudian melaporkan `true` dan menaikkan revisi; pembacaan langsung store IndexedDB memastikan partai memang terhapus pada saat itu. Ketika injeksi dihapus, pembacaan partai berikutnya menjalankan pemulihan lagi, mengembalikan partai dari snapshot lama ke IndexedDB, dan membersihkan snapshot tanpa menaikkan revisi lagi. Kontrol dengan pembersihan snapshot yang berhasil tidak memulihkan partai setelah penghapusan. Handler Database memanggil `hapusPartai` dan memakai nilai `true` untuk notifikasi sukses; UI tidak diuji pada karakterisasi ini.

Pada tes sintetis tambahan, kegagalan membaca snapshot saat pemeriksaan setelah commit juga mempertahankan snapshot dan tetap memberikan koneksi; ketika pembacaan pulih, pemulihan berikutnya menghapus snapshot. Ini adalah hasil karakterisasi, bukan perbaikan atau bukti perilaku browser nyata. Injeksi menolak `removeItem` atau pembacaan pada kunci snapshot; restart browser, IndexedDB nyata, kuota perangkat, kondisi konkuren dan lintas tab nyata belum diuji.

Perbaikan masih memerlukan koordinasi eksplisit: kegagalan pemulihan tidak boleh disamakan dengan IndexedDB tidak tersedia jika pemanggil kemudian dapat menulis fallback; snapshot yang berubah/tidak terbaca harus dipertahankan; dan akun dengan penanda penghapusan yang tertahan tidak boleh membuat retry penghapusan dan pemulihan saling menunggu. Tes sintetis tambahan menunjukkan bahwa penanda `menghapus` menahan partai akun dari pemulihan, sementara `hapusKoleksi` dapat membersihkan entri akun tersebut dari snapshot tanpa menghapus akun lain; setelah penanda akhir dan pemulihan ulang, partai akun lain tetap ada. Tes ini memakai API tingkat rendah, bukan retry jurnal layar Akun atau lintas tab nyata.

Rancangan yang masih perlu diterapkan dan diuji: status tertunda yang dapat dibedakan dari gagal buka IndexedDB, penghalang mutasi di dalam lock termasuk jalur fallback, retry pemulihan yang mempertahankan snapshot saat pembacaan/perbandingan gagal, serta jalur penyelesaian khusus untuk jurnal penghapusan yang memeriksa identitas dan hanya menghapus cadangan akun terkait. Status tidak boleh bergantung semata pada memori tab jika harus bertahan restart atau terbaca tab lain: tes sintetis instance modul baru dengan storage dan fake IndexedDB yang sama juga memutar ulang snapshot yang tertahan dan mengembalikan partai terhapus.

Kandidat protokol yang belum diterapkan: di bawah lock lintas tab, catat penanda pemulihan persisten sebelum transaksi pemulihan; jika penanda tidak dapat ditulis atau dibaca, tahan mutasi berisiko. Setelah commit, hapus cadangan hanya setelah membandingkan semua kunci yang relevan, dan hapus penanda terakhir; bila langkah ini gagal atau snapshot berubah, tetap tertunda. Retry memeriksa keadaan terbaru dan tidak menganggap seluruh proses atomik antara IndexedDB dan localStorage. Jika jurnal penghapusan akun sudah ada, jalur khusus perlu memeriksa ulang jurnal di lock dan menghapus hanya cadangan akun tersebut sebelum melanjutkan, tanpa menunggu pemulihan yang menahan akun itu. Penanda yang tersisa setelah snapshot sudah hilang memerlukan retry yang aman dan kasus uji tersendiri. Tanpa lock lintas tab atau akses storage yang dapat dipercaya, kebijakan fail-closed perlu diterapkan secara eksplisit dan diuji bersama kompatibilitas fallback.

Pada tahap awal, modul `database/penandaPemulihan.js` menyediakan operasi baca, mulai dan hapus penanda storage yang idempoten dan fail-closed pada galat atau nilai tak dikenal, tetapi saat karakterisasi itu modul belum terhubung. Penghapusan penanda memerlukan pemanggil memastikan cadangan sudah aman dan memegang lock; helper sendiri tidak memverifikasi prasyarat itu. Tes helper memakai storage tiruan dan instance modul baru, bukan lintas tab atau restart browser nyata.

Tes sintetis tambahan menunjukkan bahwa ketika pembuatan transaksi recovery gagal, `indexedDBGagalDibuka()` menjadi `true` meski koneksi telah dibuka, dan `simpanBanyakPartai` tetap menulis snapshot fallback serta melaporkan media localStorage. Dalam tes lain, penanda persisten yang dipasang secara manual tidak menghalangi `simpanBanyakPartai` menulis fallback ketika IndexedDB tidak tersedia. Tes tambahan di bawah lock menunjukkan bahwa `hapusKoleksi` dengan `dbTerbuka` yang diteruskan juga tetap menghapus partai meskipun penanda itu ada. Tes tersebut memakai marker yang dipasang secara manual, bukan integrasi recovery; pengecualian jurnal yang aman nantinya tidak boleh bergantung pada koneksi yang dapat diteruskan tanpa pemeriksaan identitas dan status. Ini mengkarakterisasi kontrak lama, bukan bukti bahwa operasi tersebut aman; pemisahan kegagalan recovery dan kegagalan buka serta penghalang menyeluruh masih diperlukan.

Tes karakterisasi lanjutan memakai layar Akun, React Test Renderer, fake IndexedDB, storage tiruan dan lock tiruan yang diserialkan. Dengan jurnal dan generasi akun sudah `menghapus`, cadangan berisi dua akun; saat tulisan cadangan ditolak, retry meninggalkan jurnal dan snapshot utuh. Setelah penolakan dicabut, retry menulis cadangan yang hanya menghilangkan akun sasaran, menyelesaikan jurnal dan mempertahankan partai akun lain. Karakterisasi awal tersebut belum memasang penanda pemulihan. Pada tahap itu transaksi recovery dimulai tanpa mencoba menulis penanda.

Rincian rancangan sebelum integrasi: pisahkan hasil pembukaan koneksi dan hasil kesiapan pemulihan, sehingga status tertunda tidak diterjemahkan menjadi `null` yang memicu penulisan fallback. Di dalam satu lock, pastikan snapshot dan penanda dapat dibaca, tulis penanda sebelum memulai transaksi recovery, dan jangan mulai transaksi jika penanda tidak dapat dipastikan. Setelah commit, bandingkan ketiga kunci, pertahankan snapshot berubah atau tak terbaca, bersihkan kunci lama sebelum kanonis, lalu hapus penanda terakhir. Retry dengan penanda tersisa dan snapshot kosong harus memeriksa seluruh kunci dan data memori sebelum membersihkan penanda. Kegagalan awal dan pasca-commit memerlukan status eksplisit; ketersediaan IndexedDB dan kondisi tanpa storage/lock lintas tab harus diuji terpisah, bukan dianggap identik.

Untuk menghindari siklus tunggu, retry jurnal yang identitasnya diverifikasi ulang di bawah lock perlu jalur penyelesaian khusus yang tidak menunggu recovery umum: hapus data akun terkait dari IndexedDB dan cadangan dengan tetap menjaga akun lain, lanjutkan langkah jurnal hanya setelah hasil aman, lalu coba recovery lagi tanpa mengambil ulang lock yang sama. Jalur itu harus menolak retry usang dan cadangan yang tak terbaca, serta menangani kegagalan setiap tahap secara idempoten. Perlu audit semua mutasi, jalur fallback dan penerusan koneksi `dbTerbuka` agar tidak bisa melewati penghalang; pembacaan harus punya kontrak tersendiri dan tidak memberi akses tulis tak terjaga. Tes perlu mencakup seluruh pemanggil, kegagalan penanda sebelum transaksi, pembersihan/pembandingan pasca-commit, snapshot berubah atau rusak, penanda tanpa snapshot, retry jurnal, instance baru, serta lock tiruan yang mendeteksi pemanggilan ulang.

### Integrasi pemulihan snapshot tertunda

Pembukaan koneksi dan kesiapan mutasi kini diperiksa terpisah di bawah lock. Gagal membuka IndexedDB dicatat terpisah dari status pemulihan tertunda; bila transaksi recovery gagal, pembacaan tetap mengikuti jalur fallback sebelumnya, tetapi mutasi tidak memakai `null` sebagai izin menulis fallback. Bila transaksi sudah commit tetapi pembersihan tertunda, koneksi tetap dapat digunakan untuk membaca, sementara mutasi ditahan. Operasi simpan partai menolak dengan galat, operasi hapus/pastikan/gabung/basis mengembalikan kegagalan sesuai kontraknya; reaktivasi akun juga ditahan. Pemanggil tidak lagi dapat meneruskan `dbTerbuka` atau menyatakan sendiri bahwa lock sudah dipegang untuk melewati penghalang mutasi publik.

Snapshot dibandingkan sebelum dan sesudah sinkronisasi serta setelah commit. Penanda persisten ditulis sebelum transaksi pemulihan; transaksi tidak dimulai jika penanda tidak dapat ditulis atau cadangan tidak terbaca. Snapshot yang berubah/tak terbaca dipertahankan, kunci lama dibersihkan sebelum kanonis, dan penanda dihapus terakhir. Retry di bawah lock memeriksa ulang keadaan; penanda yang tersisa setelah snapshot hilang dibersihkan hanya jika kunci dan data memori sudah kosong. Tanpa Web Locks di browser, pemulihan yang memerlukan pemindahan cadangan ditahan. Penyelesaian recovery menaikkan revisi agar cache membaca ulang data.

Penghapusan jurnal menjalankan satu callback di bawah lock wajib; identitas jurnal dan status `menghapus` diperiksa, lalu jalur khusus menghapus hanya akun terkait dari IndexedDB dan cadangan tanpa meneruskan koneksi ke pemanggil. Retry usang tetap diperiksa oleh layar; pembersihan yang gagal mempertahankan jurnal. Kemampuan hapus kedaluwarsa saat callback selesai, dan lock menunggu operasi hapus yang telah dimulai. Recovery umum tidak ditunggu sebagai prasyarat keberhasilan jalur khusus, sehingga akun yang tertahan tidak membuat keduanya saling menunggu. Bila identitas jurnal tidak tersedia, pemulihan data akun yang sudah `terhapus` dapat tetap tertahan dan tidak otomatis diperbaiki.

Akun dan Database menampilkan status serta tombol retry dengan teks ID/EN dan border tipis. Tes menggunakan storage tiruan, fake IndexedDB, instance modul baru, lock tiruan terserialisasi dan React Test Renderer. Tes mencakup kegagalan marker sebelum transaksi, kegagalan transaksi dan pembersihan, pembandingan pasca-commit, snapshot berubah, marker tanpa snapshot, penghalang mutasi termasuk `dbTerbuka`, fallback dan retry jurnal dua akun. Suite 1.266/1.266, lint, typecheck dan pemeriksaan diff/whitespace lulus pada lingkungan ini. Restart browser, IndexedDB nyata, kuota perangkat, kondisi konkuren dan lintas tab nyata belum diuji; lock tiruan dan instance modul baru bukan bukti perilaku lintas tab nyata.

### Kontrol bersama PilihRingkas — tahap kecil

Implementasi `pilihRingkas.jsx` dipindahkan tanpa perubahan isi ke `src/components/ui/`; barrel mengekspor named `PilihRingkas` dan path lama tetap menyediakan default melalui adaptor langsung. Tujuh pemanggil produksi Pengaturan, mesin Analisa dan Teka-Teki memakai barrel. Identitas ekspor implementasi, barrel dan adaptor diuji dengan pemuat bercache; tes perilaku dan mock terkait disesuaikan. `setBidak`, SVG, Arrow dan Papan tidak dipindahkan.

Baseline 197/197 tes terarah lulus sebelum pemindahan; setelahnya 209/209 tes terarah (termasuk tema dan identitas ekspor), lint, typecheck dan pemeriksaan diff/whitespace lulus. Perbandingan isi implementasi dengan versi sebelum pemindahan identik. Tes otomatis dan mock tidak menggantikan pemeriksaan browser, keyboard/sentuh, audio, atau storage nyata; hal-hal tersebut belum diuji pada tahap ini. Suite penuh dan build juga tidak dijalankan pada tahap ini.

### Registri set bidak bersama — tahap kecil

`setBidak.js` dipindahkan tanpa perubahan isi ke `src/components/chess/`. Barrel mengekspor lima nilai bernama; adaptor di path Analisa lama meneruskan nilai yang sama tanpa registri atau pembungkus kedua. Empat pemanggil langsung di Pengaturan, renderer bidak dan pratinjau Analisa, serta papan Teka-Teki memakai barrel. Aset, SVG dan papan tidak dipindahkan.

Baseline 145/145 tes terkait lulus sebelum pemindahan; setelahnya 147/147 lulus, termasuk identitas lima ekspor, fallback dan URL SVG/PNG/base path, kontrol Pengaturan, pratinjau, renderer bidak dan hantu tangkapan Teka-Teki. Lint, typecheck dan pemeriksaan diff/whitespace lulus; isi registri identik dengan versi sebelumnya. Suite penuh melewati batas waktu perintah, tetapi proses yang masih berjalan kemudian mencatat ringkasan TAP 1.269/1.269 lulus; kode keluar perintah tidak tertangkap. Tes memakai renderer dan DOM/storage tiruan; browser, aset dan base path nyata, keyboard/sentuh, audio, serta penyimpanan nyata belum diuji pada tahap ini.

### Sakelar lokal Pengaturan — tahap kecil

`sakelarPengaturan.jsx` dipindahkan tanpa perubahan isi ke `Pengaturan/komponen/`. Barrel lokal mengekspor named `SakelarPengaturan`; adaptor di path Analisa lama meneruskan default yang identik. Tiga pemanggil langsung `ratings`, `moves` dan `bestMoves` memakai barrel lokal. Komponen tetap lokal karena pemanggil langsung saat ini hanya pada fitur Pengaturan; kontrol lain tidak dipindahkan.

Baseline 56/56 tes terkait lulus sebelum pemindahan; setelahnya 57/57 lulus, termasuk identitas ekspor, toggle boolean, role, ARIA, kelas fokus dan warna, integrasi Pengaturan dan preferensi melalui tes tiruan. Lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Suite penuh dan build tidak dijalankan pada tahap ini. Browser, keyboard/sentuh, audio dan penyimpanan nyata belum diuji; React Test Renderer dan mock bukan pengganti verifikasi tersebut.

### Baris lokal Pengaturan — tahap kecil

`barisPengaturan.jsx` dipindahkan tanpa perubahan isi ke `Pengaturan/komponen/`; barrel lokal menambahkan named `BarisPengaturan`, dan adaptor path Analisa lama meneruskan default yang identik. Enam pemanggil langsung di layar Pengaturan dan lima grup kontrol memakai barrel lokal. Kelas utilitas serta CSS tema tetap sama; kontrol lain tidak dipindahkan.

Baseline 64/64 tes terkait lulus sebelum pemindahan; setelahnya 66/66 lulus, termasuk identitas ekspor serta judul, deskripsi dan kontrol opsional dan kelas border. Suite penuh 1.272/1.272, lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Build dan pengujian browser, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer dan storage tiruan tidak membuktikan perilaku nyata.

### Pemilih tema lokal Pengaturan — tahap kecil

`pilihTema.jsx` dipindahkan tanpa perubahan isi ke `Pengaturan/komponen/`; barrel lokal menambahkan named `PilihTema`, dan adaptor path Analisa lama meneruskan default yang identik. Pemanggil langsung `tampilan.jsx` memakai barrel lokal. SVG inline, kelas utilitas dan CSS tema tidak diubah; kontrol lain tetap di tempatnya.

Baseline 56/56 tes terkait lulus sebelum pemindahan; setelahnya 57/57 lulus, termasuk identitas ekspor, radiogroup, ARIA, tab index dan navigasi panah serta integrasi preferensi. Lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Suite penuh dan build tidak dijalankan pada tahap ini. Browser, keyboard/sentuh, audio dan penyimpanan nyata belum diuji; renderer dan penyimpanan tiruan bukan pengganti pengujian nyata.

### Kontrol angka lokal Pengaturan — tahap kecil

`geserPengaturan.jsx` dipindahkan tanpa perubahan isi ke `Pengaturan/komponen/`; barrel lokal menambahkan named `GeserPengaturan`, dan adaptor path Analisa lama meneruskan default yang identik. Pemanggil `tampilan.jsx` dan `moves.jsx` memakai barrel lokal. SVG chevron inline serta aturan `.analisa-root .angka-input` di `analisa.css` tetap tidak berubah; aturan tersebut juga masih dipakai input mesin.

Baseline 84/84 tes terkait lulus sebelum pemindahan; setelahnya 85/85 lulus, termasuk identitas ekspor, draft dan batas angka, keyboard, scrub, pointer capture dan sentuhan tiruan. Suite penuh 1.274/1.274, lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Build dan pengujian browser, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer dan event tiruan tidak membuktikan perilaku nyata.

### Spinner bersama — tahap kecil

`DualRingSpinner.jsx` dipindahkan tanpa perubahan isi ke `src/components/ui/`; barrel UI menambahkan named `DualRingSpinner`, dan adaptor path Analisa lama meneruskan default yang identik. Empat pemanggil langsung di Dashboard Akun dan loading Analisa serta dua panel Database memakai barrel; mock terkait disesuaikan. Warna, skala, durasi, arah, kelas Tailwind dan gaya inline tidak diubah.

Baseline 73/73 tes terkait lulus sebelum pemindahan; setelahnya 75/75 lulus, termasuk identitas ekspor serta pemeriksaan props dan kelas animasi. Suite penuh 1.276/1.276, lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Build serta pengujian browser, animasi/spinner visual nyata, keyboard/sentuh, audio dan penyimpanan nyata belum dijalankan pada tahap ini; renderer dan mock tidak membuktikan tampilan atau animasi nyata.

### Lencana gelar bersama — tahap kecil

`LencanaGelar.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/catur/`; barrel SVG menambahkan named `LencanaGelar`, dan adaptor path Analisa lama meneruskan default yang identik. Pemanggil langsung nama papan Analisa dan kartu profil Wawasan memakai barrel; mock profil disesuaikan. SVG, warna, kelas, normalisasi gelar dan ARIA tidak diubah.

Baseline 55/55 tes terkait lulus sebelum pemindahan; setelahnya 58/58 lulus, termasuk identitas ekspor, gelar kosong, ukuran/warna/ARIA dan render pada kedua pemanggil dengan dependensi tiruan. Suite penuh 1.279/1.279, lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer dan mock bukan pengganti pengujian nyata.

### Gambar bersama — tahap kecil

`Gambar.jsx` dipindahkan ke `src/components/ui/`; isi implementasi tetap sama kecuali path impor relatif `TooltipLabel` yang disesuaikan ke lokasi baru. Barrel UI menambahkan named `Gambar`, dan adaptor path Analisa lama meneruskan default yang identik. Enam pemanggil langsung di Analisa, Akun dan Deteksi Engine memakai barrel; mock disesuaikan. Pengecualian ESLint gambar native ditambahkan hanya untuk file baru, meneruskan kebijakan static export yang sebelumnya berlaku pada folder Analisa.

Baseline 84/84 tes terkait lulus sebelum pemindahan; setelahnya 99/99 tes terkait lulus pada daftar yang diperluas untuk spinner dan set bidak. Tes baru memeriksa identitas ekspor, props, label, tooltip tiruan, loading dan decoding. Suite penuh 1.281/1.281, lint, typecheck dan pemeriksaan diff/whitespace lulus; perbandingan implementasi berbeda hanya pada path impor tooltip. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer dan mock bukan pengganti pengujian nyata.

### Panel layar bersama — tahap kecil

`PanelLayar.jsx` dipindahkan tanpa perubahan isi ke `src/components/ui/`; barrel UI menambahkan named `PanelLayar`, dan adaptor path Analisa lama meneruskan default yang identik. Sembilan pemanggil langsung di Analisa, Akun, Database, Deteksi Engine, Impor Permainan, Pengaturan, Teka-Teki dan Wawasan memakai barrel; mock terkait disesuaikan. SelectDaftar, SVG dan Papan tidak dipindahkan.

Baseline 217/217 tes terkait lulus sebelum pemindahan; setelahnya 300/300 tes terkait lulus pada daftar yang diperluas. Tes baru mencakup identitas ekspor, panel tanpa kepala, subjudul, slot, kepala rapat, ukuran, padding dan kelas responsif. Suite penuh 1.284/1.284, lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Build dan pengujian browser, visual responsif serta scroll nyata, animasi, keyboard/sentuh, audio dan penyimpanan nyata belum dijalankan; renderer dan mock bukan pengganti pengujian nyata.

### Ikon check bersama — tahap kecil

`check.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`; barrel SVG menambahkan named `Check`, dan adaptor path Analisa lama meneruskan default yang identik. Dua pemanggil langsung, `SelectDaftar.jsx` dan `Database/komponen/tabelPartai.jsx`, memakai barrel SVG. `SelectDaftar` sendiri tetap di Analisa; bentuk, atribut dan kelas SVG tidak diubah.

Baseline 51/51 tes terkait lulus sebelum pemindahan; setelahnya 53/53 lulus, termasuk identitas ekspor, bentuk SVG, kelas dan centang terpilih pada kedua dropdown. Suite penuh 1.286/1.286, lint, typecheck dan pemeriksaan diff/whitespace lulus; isi implementasi identik dengan versi sebelumnya. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer dan event tiruan bukan pengganti pengujian nyata.

### SelectDaftar bersama — tahap kecil

`SelectDaftar.jsx` dipindahkan ke `src/components/ui/`; implementasi tetap sama selain penyesuaian path impor barrel SVG `Check` dan fasad `modul/sesi/panel.js`. Barrel UI menambahkan named `SelectDaftar`, dan adaptor path Analisa lama meneruskan default yang identik. Pemanggil langsung Deteksi Engine dan Wawasan memakai barrel; mock dan tes batas panel diperbarui mengikuti lokasi implementasi. Tidak ada hook, context, SVG atau perilaku dropdown baru.

Baseline 91/91 tes terkait lulus sebelum pemindahan; setelahnya 103/103 lulus pada daftar yang diperluas. Tes mencakup identitas, listbox/select, fokus, keyboard, listener dan batas fasad panel menggunakan renderer dan lingkungan tiruan. Suite penuh 1.287/1.287, lint, typecheck dan pemeriksaan diff/whitespace lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; tes tiruan bukan pengganti pengujian nyata.

### Ikon refresh bersama — tahap kecil

`refresh.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`; barrel SVG menambahkan named `Refresh`, dan adaptor path Analisa lama meneruskan default yang identik. Pemanggil langsung kartu profil Wawasan memakai barrel, dengan mock tes profil disesuaikan. Bentuk, atribut, kelas ukuran dan kelas animasi saat memuat tidak diubah.

Baseline 13/13 tes terkait lulus sebelum pemindahan; setelahnya 16/16 lulus, termasuk identitas, bentuk SVG dan kelas sebelum, selama serta sesudah refresh tiruan. Suite penuh 1.290/1.290, lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi refresh, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; tes tiruan bukan pengganti pengujian nyata.

### Navigasi tab bersama — tahap kecil

`navigasiTab.js` dipindahkan tanpa perubahan isi ke `src/components/ui/navigasi/`. Barrel JavaScript ringan mengekspor named `tekanPanahTab`, sedangkan adaptor path Analisa lama meneruskan named langsung ke implementasi tanpa memuat JSX. Menu Analisa, panel tabel Database dan kartu pembukaan Wawasan memakai barrel; mock terkait disesuaikan.

Baseline 37/37 tes terkait lulus sebelum pemindahan; setelahnya 39/39 lulus, termasuk identitas ekspor dan kontrak keyboard pada event tiruan. Suite penuh 1.292/1.292, lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; event tiruan bukan pengganti pengujian nyata.

### Ikon back bersama — tahap kecil

`back.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`; barrel SVG menambahkan named `Back`, dan adaptor path Analisa lama meneruskan default yang identik. Pemanggil langsung layar Database memakai barrel dan mock terkait disesuaikan. Bentuk, atribut, kelas bawaan, ukuran dan warna tidak diubah.

Baseline 33/33 tes terkait lulus sebelum pemindahan; setelahnya 35/35 lulus, termasuk identitas, bentuk SVG dan props. Suite penuh 1.294/1.294, lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer tiruan bukan pengganti pengujian nyata.

### Ikon database bersama — tahap kecil

`Analisa/komponen/svg/database.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/database.jsx`; barrel SVG menambahkan named `Database`, dan adaptor path Analisa lama meneruskan default yang identik. Dashboard Akun dan empat komponen Database memakai barrel; mock terkait disesuaikan. Ikon Database lain di luar Analisa tidak dipindahkan. Bentuk, atribut, ukuran, warna dan prioritas kelas tidak diubah.

Baseline 31/31 tes terkait lulus sebelum pemindahan; setelahnya 35/35 lulus pada daftar yang diperluas, termasuk identitas, bentuk SVG dan props. Suite penuh 1.296/1.296, lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer tiruan bukan pengganti pengujian nyata.

### Ikon trash bersama — tahap kecil

`trash.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`; barrel SVG menambahkan named `Trash`, dan adaptor path Analisa lama meneruskan default yang identik. Pemanggil Kartu Akun dan tiga komponen Database menggunakan barrel; mock terkait disesuaikan. `IkonSampah` tetap terpisah; bentuk, atribut, kelas bawaan dan ARIA `Trash` tidak diubah.

Baseline 41/41 tes terkait lulus sebelum pemindahan; setelahnya 43/43 lulus, termasuk identitas dan bentuk/atribut SVG. Suite penuh 1.298/1.298, lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer tiruan bukan pengganti pengujian nyata.

### Jeda pekerjaan dan titik lanjut

Pekerjaan penataan dijeda sementara setelah tahap ikon `trash.jsx`. Perubahan lokal yang tersedia saat jeda, termasuk berkas baru, disertakan dalam commit jeda untuk diamankan di cabang kerja; status push harus diperiksa di Git, bukan diasumsikan dari catatan ini.

Tahap yang selesai mencakup `PilihRingkas`, helper set bidak, kontrol Pengaturan (sakelar, baris, pilih tema dan geser), `DualRingSpinner`, `LencanaGelar`, `Gambar`, `PanelLayar`, `SelectDaftar`, helper `navigasiTab.js`, serta SVG `check`, `refresh`, `back`, `database` dan `trash`, dengan barrel, adaptor kompatibilitas, pemanggil dan tes terkait sebagaimana dirinci di atas. `navigasiTab.js` sudah selesai; tidak perlu dipindahkan ulang. Perbaikan pemulihan snapshot dan jurnal akun telah dicatat pada bagian sebelumnya.

Saat dilanjutkan, baca status aktual dan petakan kembali pemanggil serta dependensi sebelum memilih satu tahap kecil untuk disetujui. Kandidat yang belum dipindahkan mencakup `svg/profile.jsx`, `svg/piece.jsx` dan `game/board.jsx`; yang terakhir dua memiliki dependensi dan risiko lintas fitur lebih besar. Jangan menganggap kandidat sebagai persetujuan perubahan.

Build belum dijalankan untuk rangkaian pemindahan bersama ini. Pengujian manual browser, visual dan animasi, keyboard/sentuh, audio, serta penyimpanan nyata (IndexedDB, kuota perangkat, kondisi konkuren dan lintas tab) masih diperlukan. Tes dengan renderer, storage, IndexedDB dan lock tiruan tidak membuktikan perilaku browser nyata.

### Ikon profile bersama — tahap kecil setelah jeda

`profile.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`; barrel SVG menambahkan named `Profile`, dan adaptor path Analisa lama meneruskan default yang identik. Empat pemanggil Analisa serta dua pemanggil Akun memakai barrel; mock terkait disesuaikan. Bentuk SVG, ukuran, kelas dan prioritas `class ?? className` tidak diubah. `getPropsDataset.js`, `piece.jsx` dan `board.jsx` tidak dipindahkan.

Baseline 82/82 tes terkait lulus sebelum pemindahan; setelahnya 84/84 lulus, termasuk identitas, bentuk, ukuran dan prioritas props. Suite penuh 1.300/1.300, lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer tiruan bukan pengganti pengujian nyata. Catatan jeda sebelumnya adalah snapshot historis; `profile.jsx` kini sudah dipindahkan.

### Helper dataset SVG bersama — tahap kecil

`getPropsDataset.js` dipindahkan tanpa perubahan isi ke `src/components/svg/util/`. Barrel JavaScript ringan mengekspor named helper dan adaptor path Analisa lama meneruskan named langsung ke implementasi tanpa memuat JSX. Impor pada `piece.jsx`, `rating.jsx` dan `result.jsx` memakai barrel; ketiga komponen dan `board.jsx` tidak dipindahkan. Helper tetap memakai `Object.entries`: kunci string yang sudah berawalan `data-` tetap diberi awalan lagi, kunci numerik menjadi string, simbol tidak disertakan, dan input null/undefined langsung melempar TypeError. Ketiga komponen tetap menormalkan dataset null/undefined menjadi objek kosong sebelum pemanggilan.

Baseline 154/154 tes terkait lulus sebelum pemindahan; setelahnya 157/157 lulus, termasuk identitas, kontrak pemetaan dan tiga komponen pada renderer tiruan. Suite penuh 1.303/1.303, lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan pada tahap ini; renderer tiruan bukan pengganti pengujian nyata.

### SVG hasil bersama — tahap kecil

`result.jsx` dipindahkan ke `src/components/svg/catur/` dengan perubahan path impor helper dataset dan tooltip saja. Barrel SVG menambahkan named `ResultSVG`; adaptor default path Analisa lama meneruskan langsung ke implementasi. Papan Analisa memakai barrel. Bentuk empat hasil, dataset, tooltip dan posisi papan tidak diubah.

Baseline 58/58 tes terkait lulus sebelum pemindahan; sesudahnya 85/85 lulus pada daftar yang diperluas dan 36/36 tes mock terkait tambahan lulus. Penambahan ekspor membuat barrel SVG memuat tooltip: tes barrel dan Teka-Teki yang memakai pemuat JSX disesuaikan dengan mock tooltip; tes tidak mengubah implementasi tooltip. Suite penuh awal menemukan kegagalan mock tersebut; setelah penyesuaian suite ulang 1.305/1.305, lint, typecheck, diff/whitespace dan perbandingan implementasi selain path impor lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer dan tooltip tiruan bukan pengganti pengujian nyata.

### SVG rating bersama — tahap kecil

`rating.jsx` dipindahkan ke `src/components/svg/catur/` dengan perubahan path impor helper dataset dan tooltip saja. Barrel SVG menambahkan named `RatingSVG`; adaptor default path Analisa lama meneruskan langsung ke implementasi. Enam pemanggil Analisa dan satu Pengaturan memakai barrel; mock terkait disesuaikan, termasuk mock papan yang menyediakan `ResultSVG` dan `RatingSVG` bersamaan. Bentuk rating, props, tooltip dan pemetaan `critical` ke ikon dan atribut `best` tidak diubah. `piece.jsx` dan `board.jsx` tidak dipindahkan.

Baseline 86/86 tes terkait lulus sebelum pemindahan; setelahnya 88/88 lulus, termasuk identitas, bentuk semua rating, props, tooltip tiruan dan `critical`/`best`. Suite penuh 1.307/1.307, lint, typecheck, diff/whitespace dan perbandingan implementasi selain path impor lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer dan tooltip tiruan bukan pengganti pengujian nyata.

### Ikon suara mute bersama — tahap kecil

`sound-mute.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`. Barrel SVG menambahkan named `SoundMute`; adaptor default path Analisa lama meneruskan langsung ke implementasi. `Pengaturan/komponen/moves.jsx` memakai barrel dan mock terkait disesuaikan. Ikon suara aktif, `piece.jsx` dan `board.jsx` tidak dipindahkan; bentuk, ukuran dan display ikon mute tidak diubah.

Baseline 47/47 tes terkait lulus sebelum pemindahan; setelahnya 49/49 lulus, termasuk identitas, bentuk, ukuran dan display saat sakelar suara berubah pada renderer tiruan. Suite penuh 1.309/1.309, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer tiruan bukan pengganti pengujian nyata.

### Ikon suara aktif bersama — tahap kecil

`soundMax.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`. Barrel SVG menambahkan named `SoundMax`; adaptor default path Analisa lama meneruskan langsung ke implementasi. `Pengaturan/komponen/moves.jsx` memakai barrel untuk `SoundMax` dan `SoundMute`; mock gabungan terkait disesuaikan. `piece.jsx` dan `board.jsx` tidak dipindahkan; bentuk, ukuran dan display ikon suara tidak diubah.

Baseline 47/47 tes terkait lulus sebelum pemindahan; setelahnya 49/49 lulus, termasuk identitas, bentuk dan ukuran, serta display kedua ikon saat sakelar suara berubah pada renderer tiruan. Suite penuh 1.311/1.311, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer tiruan bukan pengganti pengujian nyata.

### Ikon hasil seri bersama — tahap kecil

`square-fill-equal.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`. Barrel SVG menambahkan named `SquareFillEqual`; adaptor default path Analisa lama meneruskan langsung ke implementasi. `tabelPartai.jsx` dan `tabelRingkasan.jsx` Database memakai barrel dan mock aksesibilitas disesuaikan. Ikon menang/kalah, `piece.jsx` dan `board.jsx` tidak dipindahkan; bentuk, ukuran, prioritas kelas, warna dan ARIA tidak diubah.

Baseline 29/29 tes terkait lulus sebelum pemindahan; setelahnya 31/31 lulus, termasuk identitas, bentuk dan props. Suite penuh 1.313/1.313, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer tiruan bukan pengganti pengujian nyata.

### Ikon hasil menang bersama — tahap kecil

`square-fill-plus.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`. Barrel SVG menambahkan named `SquareFillPlus`; adaptor default path Analisa lama meneruskan langsung ke implementasi. `tabelPartai.jsx` dan `tabelRingkasan.jsx` Database memakai barrel dan mock aksesibilitas disesuaikan. Ikon kalah, `piece.jsx` dan `board.jsx` tidak dipindahkan; bentuk, ukuran, prioritas kelas, warna dan ARIA tidak diubah.

Baseline 29/29 tes terkait lulus sebelum pemindahan; setelahnya 31/31 lulus, termasuk identitas, bentuk dan props. Suite penuh 1.315/1.315, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer tiruan bukan pengganti pengujian nyata.

### Ikon hasil kalah bersama — tahap kecil

`square-fill-minus.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`. Barrel SVG menambahkan named `SquareFillMinus`; adaptor default path Analisa lama meneruskan langsung ke implementasi. `tabelPartai.jsx` dan `tabelRingkasan.jsx` Database memakai barrel dan mock aksesibilitas disesuaikan. `piece.jsx` dan `board.jsx` tidak dipindahkan; bentuk, ukuran, prioritas kelas, warna dan ARIA tidak diubah.

Baseline 31/31 tes terkait lulus sebelum pemindahan; setelahnya 33/33 lulus, termasuk identitas, bentuk dan props. Suite penuh 1.317/1.317, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer tiruan bukan pengganti pengujian nyata.

### Logo Lichess bersama — tahap kecil

`LichessLogo.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`. Barrel SVG menambahkan named `LichessLogo`; adaptor default path Analisa lama meneruskan langsung ke implementasi. Formulir Akun dan layar Impor Permainan memakai barrel dan mock terkait disesuaikan. Logo Chess.com, `piece.jsx` dan `board.jsx` tidak dipindahkan; bentuk, teks, kelas, warna dan ARIA tidak diubah.

Baseline 40/40 tes terkait lulus sebelum pemindahan; setelahnya 42/42 lulus, termasuk identitas, bentuk dan props. Suite penuh 1.319/1.319, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer tiruan bukan pengganti pengujian nyata.

### Logo Chess.com bersama — tahap kecil

`ChessComLogo.jsx` dipindahkan tanpa perubahan isi ke `src/components/svg/ikon/`. Barrel SVG menambahkan named `ChessComLogo`; adaptor default path Analisa lama meneruskan langsung ke implementasi. Formulir Akun dan layar Impor Permainan memakai barrel, mock terkait dan pemeriksaan warna pada tes tema disesuaikan. `piece.jsx` dan `board.jsx` tetap di tempatnya; bentuk, warna, kelas, judul dan ARIA tidak diubah.

Baseline 20/20 tes terkait lulus sebelum pemindahan; setelahnya 22/22 lulus, termasuk identitas, bentuk dan props. Lint, typecheck, pemeriksaan diff/whitespace dan perbandingan byte implementasi lulus. Suite penuh dimulai tetapi melampaui batas waktu 180 detik, sehingga belum dapat dinyatakan lulus. Build dan pengujian browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dijalankan; renderer tiruan bukan pengganti pengujian nyata.

### Titik jeda akhir sesi

Setelah tahap logo Chess.com, validasi ulang seluruh perubahan lokal: suite penuh 1.321/1.321 lulus, lint, typecheck, `git diff --check`, build produksi dan verifikasi static export lulus. Percobaan suite sebelumnya pada tahap logo melewati batas 180 detik; pengulangan dengan waktu lebih panjang selesai. Implementasi logo, profile, ikon suara, ikon hasil dan helper dataset identik dengan sumber sebelumnya; rating dan result identik selain path impor.

Build dan tes otomatis tidak membuktikan tidak adanya semua cacat. Pengujian manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata, kuota dan skenario konkuren/lintas tab belum dilakukan pada titik jeda ini. Kandidat berikutnya masih mencakup `piece.jsx` dan `game/board.jsx`; keduanya perlu pemetaan ulang dependensi dan persetujuan cakupan kecil sebelum disunting. Lanjutkan dengan memeriksa status aktual dan mempertahankan adaptor serta konteks historis di atas.

### Gambar pemuatan awal

SVG gajah yang diunggah dipindahkan tanpa perubahan isi dari `public/ikon-gajah.svg` ke `public/images/ikon-gajah.svg`. Layar pemuatan awal menampilkan gambar dekoratif di atas teks “Memuat Maestro Chess…”, menggunakan helper URL aset agar mendukung root dan subpath; logo serta favicon situs tidak diganti. Checkout disinkronkan dengan fast-forward dan perubahan lokal dipertahankan; identitas commit unggahan sebelumnya tidak diubah.

Setelah sinkronisasi, 6/6 tes terkait lulus, termasuk urutan gambar/teks dan path root/subpath; lint, typecheck, `git diff --check` dan perbandingan isi SVG lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini. Tes renderer tiruan bukan pengganti uji browser.

### Panah papan bersama — tahap kecil

`Arrow` dan helper `isKnightMove` dipisahkan identik dari papan ke `src/components/chess/Arrow.jsx`. Barrel catur mengekspor named `Arrow`; papan mengimpor dan mengekspor ulang identitas yang sama pada path lama, sedangkan pratinjau Pengaturan memakai barrel. Papan dan `piece.jsx` tidak dipindahkan; geometri, kelas dan perilaku panah tidak diubah.

Baseline 69/69 tes terkait lulus; setelah perubahan 71/71, termasuk identitas dan karakterisasi petak tunggal, panah lurus dan kuda pada dua orientasi. Suite penuh 1.324/1.324, lint, typecheck, `git diff --check` dan perbandingan blok implementasi lulus. Karena barrel catur kini mereferensikan JSX, Node tanpa pemuat JSX tidak lagi dapat mengimpor barrel atau adaptor yang meneruskannya secara langsung; tes yang membutuhkan barrel menggunakan pemuat JSX dan mock terkait disesuaikan. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji browser.

### SVG bidak bersama — tahap kecil

`piece.jsx` dipindahkan ke `src/components/svg/catur/` dengan hanya tiga path impor disesuaikan. Barrel SVG menambahkan named `PieceSVG` dan adaptor default path Analisa lama meneruskan langsung ke implementasi. Papan Analisa, `ChessPiece`, dua komponen Teka-Teki dan tiga Pengaturan memakai barrel; mock dan pemeriksaan impor terkait disesuaikan. Bentuk, set aset, dataset, drag dan tooltip tidak diubah. Papan tetap di tempatnya. Aturan lint untuk gambar native yang berlaku pada path Analisa diterapkan secara sempit pada lokasi baru agar implementasi tetap identik.

Baseline 176/176 tes terkait lulus; setelahnya 179/179 lulus termasuk identitas, dua warna untuk enam bidak, set/fallback, dataset, drag dan label tooltip tiruan. Suite penuh 1.327/1.327, lint, typecheck, build, verifikasi static export dan Vercel, diff/whitespace dan perbandingan implementasi selain path impor lulus. Audit statis impor relatif dari barrel SVG dan catur memeriksa 29 modul dan tidak menemukan siklus; audit tidak membuktikan seluruh kemungkinan dependensi dinamis. Pemuat tes JSX kini menyediakan `chess.js` untuk dependensi transitif barrel; keterbatasan impor barrel catur menggunakan Node tanpa pemuat JSX tetap berlaku. Pengujian manual browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dilakukan pada tahap ini; renderer/tooltip tiruan bukan pengganti uji nyata.

### Ikon unduh Database — tahap kecil

`download.jsx` dipindahkan tanpa perubahan isi ke `src/halaman/Database/komponen/ikon/Download.jsx`. Barrel lokal Database mengekspor named `Download`; adaptor default pada path Analisa lama meneruskan langsung ke implementasi. `kolomKoleksi.jsx` memakai barrel lokal dan mock aksesibilitas disesuaikan. Bentuk, kelas dan ARIA tidak diubah; papan, ikon GitHub dan lisensi, serta helper Chess.com tetap di tempatnya.

Baseline 23/23 tes terkait lulus; setelahnya 25/25 lulus, termasuk identitas, bentuk, kelas dan ARIA. Suite penuh 1.329/1.329, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian manual browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Ikon GitHub Pengaturan — tahap kecil

`github.jsx` dipindahkan tanpa perubahan isi ke `src/halaman/Pengaturan/komponen/ikon/GitHub.jsx`. Barrel ikon lokal Pengaturan mengekspor named `GitHub`; adaptor default path Analisa lama meneruskan langsung ke implementasi. Layar Pengaturan memakai barrel lokal dan mock terkait disesuaikan. Bentuk, ukuran 18px dan penerusan `props.class` tidak diubah; ikon lisensi, papan dan helper Chess.com tetap di tempatnya.

Baseline 61/61 tes terkait lulus; setelahnya 63/63 lulus termasuk identitas, bentuk, ukuran dan kelas. Suite penuh 1.331/1.331, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian manual browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Ikon lisensi Pengaturan — tahap kecil

`license.jsx` dipindahkan tanpa perubahan isi ke `src/halaman/Pengaturan/komponen/ikon/License.jsx`. Barrel ikon lokal Pengaturan menambahkan named `License`; adaptor default path Analisa lama meneruskan langsung ke implementasi. Layar Pengaturan memakai barrel lokal; mock dan tes daftar ekspor ikon GitHub disesuaikan. Bentuk, ukuran default, `draggable` dan prioritas `class ?? className` tidak diubah; papan dan helper Chess.com tetap di tempatnya.

Baseline 63/63 tes terkait lulus; setelahnya 65/65 lulus termasuk identitas, bentuk, ukuran, `draggable` dan prioritas kelas. Suite penuh 1.333/1.333, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan pengujian manual browser, visual/animasi, keyboard/sentuh, audio serta penyimpanan nyata belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Helper kapitalisasi Pengaturan — tahap kecil

Hanya `capitalizeFirst` dipisahkan ke `Pengaturan/komponen/util/capitalizeFirst.js` dan diekspor melalui barrel JavaScript lokal `util/index.js`. `ratings.jsx` memakai barrel tersebut; `selectChessComData.js` mempertahankan named re-export langsung untuk kompatibilitas. Implementasi dan perilaku input kosong (TypeError) tetap sama. Logika Chess.com lain dan papan Analisa tetap di tempatnya; mock terkait diperbarui.

Tes terkait 62/62 dan suite penuh 1.335/1.335 lulus, termasuk identitas fungsi dan perilaku kapitalisasi serta input kosong; lint, typecheck dan diff/whitespace lulus. Build tidak dijalankan pada tahap ini. Pengujian manual browser, visual/animasi, keyboard/sentuh, audio dan penyimpanan nyata belum dilakukan pada tahap ini.

### Ikon Lens pemuatan Analisa — tahap kecil

`svg/lens.jsx` dipindahkan identik ke `menu/loading/ikon/Lens.jsx`; barrel lokal mengekspor named `Lens`, sementara path lama menjadi adaptor default langsung. `loading.jsx` memakai barrel lokal dan dua mock karakterisasi disesuaikan. Bentuk, kelas `props.class`, ukuran default 28 dan ukuran 30 pada pemanggil tetap sama. Ikon tidak ditambahkan ke barrel SVG bersama; papan dan sisa helper Chess.com tetap di tempatnya.

Baseline 61/61 tes terkait lulus; sesudahnya 63/63 termasuk identitas, bentuk, kelas dan ukuran. Suite penuh 1.337/1.337, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Ikon Files menu Analisa — tahap kecil

`svg/files.jsx` dipindahkan identik ke `menu/ikon/Files.jsx`; barrel lokal mengekspor named `Files`, sementara path lama menjadi adaptor default langsung. `menu.jsx` memakai barrel lokal dan mock kinerja disesuaikan. Empat path berwarna, awalan kelas `icon ` dan ukuran tetap sama, termasuk perilaku props yang tidak diberikan. Ikon tidak ditambahkan ke barrel SVG bersama; papan, sisa helper Chess.com, Star dan BoardIcon tetap di tempatnya.

Baseline 22/22 tes terkait lulus; sesudahnya 24/24 termasuk identitas, bentuk, warna, kelas dan ukuran. Suite penuh 1.339/1.339, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Ikon Star menu Analisa — tahap kecil

`svg/star.jsx` dipindahkan identik ke `menu/ikon/Star.jsx`; barrel lokal yang sudah ada menambahkan named `Star`, sementara path lama menjadi adaptor default langsung. `menu.jsx` memakai barrel lokal dan mock kinerja serta pemeriksaan daftar ekspor Files disesuaikan. Bentuk, `props.class` dan `props.size`, termasuk tanpa props, tetap sama. Ikon tidak ditambahkan ke barrel SVG bersama; BoardIcon, papan dan sisa helper Chess.com tetap di tempatnya.

Baseline 24/24 tes terkait lulus; sesudahnya 26/26 termasuk identitas, bentuk, kelas dan ukuran. Suite penuh 1.341/1.341, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Ikon BoardIcon menu Analisa — tahap kecil

`svg/boardIcon.jsx` dipindahkan identik ke `menu/ikon/BoardIcon.jsx`; barrel lokal menambahkan named `BoardIcon`, sementara path lama menjadi adaptor default langsung. `menu.jsx` memakai barrel lokal; mock kinerja dan tes daftar ekspor Files dan Star disesuaikan. Bentuk, `props.class` dan kontrak `props.size + "px"` tetap sama, termasuk `undefinedpx` tanpa ukuran. Ikon tidak ditambahkan ke barrel SVG bersama; papan dan sisa helper Chess.com tetap di tempatnya.

Setelah pemasangan dependensi, baseline 26/26 tes terkait lulus; sesudahnya 28/28 termasuk identitas, bentuk, kelas dan ukuran. Suite penuh 1.343/1.343, lint, typecheck, diff/whitespace dan perbandingan byte implementasi lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Ikon NextMove pemutar Analisa — tahap kecil

`svg/nextMove.jsx` dipindahkan ke `menu/analysis/ikon/NextMove.jsx` dengan hanya path relatif impor tooltip disesuaikan. Barrel lokal mengekspor named `NextMove`, path lama menjadi adaptor default langsung dan `gameButtons.jsx` memakai barrel. Bentuk, kelas, klik, `aria-label` dan label tooltip tidak diubah. Play, Pause, SkipGame, papan dan sisa helper Chess.com tetap di tempatnya; ikon tidak ditambahkan ke barrel SVG bersama.

Baseline 88/88 tes terkait lulus; sesudahnya 90/90 termasuk identitas, bentuk, kelas, klik dan label dengan tooltip tiruan. Path tooltip sempat salah pada uji awal dan diperbaiki sebelum validasi ulang. Suite penuh 1.345/1.345, lint, typecheck, diff/whitespace dan perbandingan implementasi selain path impor lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; tooltip tiruan bukan pengganti uji nyata.

### Ikon Play pemutar Analisa — tahap kecil

`svg/play.jsx` dipindahkan ke `menu/analysis/ikon/Play.jsx` dengan hanya path relatif impor tooltip disesuaikan. Barrel lokal menambahkan named `Play`, path lama menjadi adaptor default langsung dan `gameButtons.jsx` memakai barrel; tes daftar ekspor NextMove disesuaikan. Bentuk, kelas, klik, `aria-label` dan label tooltip tidak diubah. Pause, SkipGame, papan dan sisa helper Chess.com tetap di tempatnya; ikon tidak ditambahkan ke barrel SVG bersama.

Baseline 90/90 tes terkait lulus; sesudahnya 92/92 termasuk identitas, bentuk, kelas, klik dan label dengan tooltip tiruan. Suite penuh 1.347/1.347, lint, typecheck, diff/whitespace dan perbandingan implementasi selain path impor lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; tooltip tiruan bukan pengganti uji nyata.

### Ikon Pause pemutar Analisa — tahap kecil

`svg/pause.jsx` dipindahkan ke `menu/analysis/ikon/Pause.jsx` dengan hanya path relatif impor tooltip disesuaikan. Barrel lokal menambahkan named `Pause`, path lama menjadi adaptor default langsung dan `gameButtons.jsx` memakai barrel; tes daftar ekspor NextMove dan Play disesuaikan. Bentuk, kelas, klik, `aria-label` dan label tooltip tidak diubah. SkipGame, papan dan sisa helper Chess.com tetap di tempatnya; ikon tidak ditambahkan ke barrel SVG bersama.

Baseline 92/92 tes terkait lulus; sesudahnya 94/94 termasuk identitas, bentuk, kelas, klik dan label dengan tooltip tiruan. Suite penuh 1.349/1.349, lint, typecheck, diff/whitespace dan perbandingan implementasi selain path impor lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; tooltip tiruan bukan pengganti uji nyata.

### Ikon SkipGame pemutar Analisa — tahap kecil

`svg/skipGame.jsx` dipindahkan ke `menu/analysis/ikon/SkipGame.jsx` dengan hanya path relatif impor tooltip disesuaikan. Barrel lokal menambahkan named `SkipGame`, path lama menjadi adaptor default langsung dan `gameButtons.jsx` memakai barrel; tes daftar ekspor NextMove, Play dan Pause disesuaikan. Bentuk, kelas, klik, `aria-label` dan label tooltip tidak diubah. Papan dan sisa helper Chess.com tetap di tempatnya; ikon tidak ditambahkan ke barrel SVG bersama.

Baseline 94/94 tes terkait lulus; sesudahnya 96/96 termasuk identitas, bentuk, kelas, klik dan label dengan tooltip tiruan. Suite penuh 1.351/1.351, lint, typecheck, diff/whitespace dan perbandingan implementasi selain path impor lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; tooltip tiruan bukan pengganti uji nyata.

### Helper identitas kotak papan Analisa — tahap kecil

Hanya `getSquareId` dipisahkan dari `game/board.jsx` ke `game/util/getSquareId.js` dan diekspor melalui barrel JavaScript ringan `game/util/index.js`. Papan memakai barrel tersebut; tidak ada adaptor path lama karena fungsi sebelumnya privat. Ekspor default papan dan named `Arrow`, perhitungan koordinat, orientasi dan UI tidak diubah. Pemuat tes papan memakai helper aktual.

Baseline 53/53 tes terkait lulus; sesudahnya 56/56 termasuk 64 kotak, urutan render dua orientasi dan karakterisasi input. Suite penuh 1.354/1.354, lint, typecheck dan diff/whitespace lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Helper adaptasi kotak papan Analisa — tahap kecil

Hanya `adaptSquare` dipisahkan dari `game/board.jsx` ke `game/util/adaptSquare.js` dan ditambahkan ke barrel JavaScript ringan `game/util/index.js`. Papan memakai barrel; tidak ada adaptor path lama karena fungsi sebelumnya privat. Ekspor default papan dan named `Arrow`, transformasi `7 - row`, sorotan, promosi, animasi, panah dan orientasi tidak diubah. Pemuat tes papan memakai helper aktual.

Baseline 56/56 tes terkait lulus; sesudahnya 59/59 termasuk identitas, transformasi 64 kotak, input dan sorotan pada kedua orientasi. Suite penuh 1.357/1.357, lint, typecheck dan diff/whitespace lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Helper koordinat benteng rokade Analisa — tahap kecil

Hanya `getCastleRookFromSquare` dan `getCastleRookToSquare` dipisahkan dari `game/board.jsx` ke `game/util/castleRookSquares.js` dan ditambahkan ke barrel JavaScript ringan `game/util/index.js`. Papan memakai barrel; tidak ada adaptor path lama karena fungsi sebelumnya privat. Ekspor default papan dan named `Arrow`, koordinat, memo dan animasi tidak diubah. Pemuat tes papan memakai helper aktual.

Baseline 59/59 tes terkait lulus; sesudahnya 62/62 termasuk identitas, kedua sisi dan warna, input falsy/truthy serta animasi benteng rokade pendek maju/mundur pada kedua orientasi dengan elemen tiruan dan tanpa restart saat perubahan state. Suite penuh 1.360/1.360, lint, typecheck dan diff/whitespace lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; elemen/animasi tiruan bukan pengganti uji nyata.

### Helper pembalikan papan Analisa — tahap kecil

Hanya `flipBoard` privat dipisahkan dari `game/board.jsx` ke `game/util/flipBoard.js` dan ditambahkan ke barrel JavaScript ringan `game/util/index.js`. Papan memakai barrel; tidak ada adaptor path lama karena fungsi sebelumnya privat. Pembalikan setiap baris lalu papan tetap dilakukan di tempat dengan nilai kembali `undefined`; ekspor default papan dan named `Arrow` tidak diubah. Pemuat tes papan memakai helper aktual.

Baseline 62/62 tes terkait lulus; sesudahnya 64/64 termasuk identitas, mutasi, pembalikan dua kali, input dan tes orientasi 64 kotak. Suite penuh 1.362/1.362, lint, typecheck dan diff/whitespace lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Helper paritas kotak papan Analisa — tahap kecil

Hanya `isEven` privat dipisahkan dari `game/board.jsx` ke `game/util/isEven.js` dan ditambahkan ke barrel JavaScript ringan `game/util/index.js`. Papan memakai barrel; tidak ada adaptor path lama karena fungsi sebelumnya privat. Ekspresi `num % 2 === 0`, warna kotak dan panduan, orientasi serta ekspor default papan dan named `Arrow` tidak diubah. Pemuat tes papan memakai helper aktual.

Baseline 64/64 tes terkait lulus; sesudahnya 67/67 termasuk identitas, genap/ganjil, input dan warna 64 kotak pada kedua orientasi. Suite penuh 1.365/1.365, lint, typecheck dan diff/whitespace lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Komponen promosi papan Analisa — tahap kecil

Hanya `Coronation` privat dipisahkan dari `game/board.jsx` ke `game/komponen/Coronation.jsx`, dengan impor dependensi sendiri dan barrel lokal named `Coronation`. Papan memakai barrel; tidak ada adaptor lama karena komponen sebelumnya privat. JSX dan perilaku posisi, pilihan, fokus, Escape, klik luar serta listener tetap sama; ekspor default papan dan named `Arrow` tidak diubah. Pemuat tes papan memuat komponen nyata dengan dependensi tiruan.

Baseline 57/57 tes terkait lulus; sesudahnya 59/59 termasuk identitas, posisi empat kombinasi orientasi/warna, pilihan, fokus, Escape, klik luar dan pembersihan listener. Suite penuh 1.367/1.367, lint, typecheck dan diff/whitespace lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer dan DOM tiruan bukan pengganti uji nyata.

### Data warna sorotan papan Analisa — tahap kecil

Hanya `HIGHLIGHT_COLORS` privat dipisahkan dari `game/board.jsx` ke `game/data/highlightColors.js` dan diekspor melalui barrel JavaScript ringan `game/data/index.js`. Papan memakai barrel; tidak ada adaptor path lama karena objek sebelumnya privat. Objek, urutan kunci, nilai, penyaringan, fallback tema dan ekspor papan tetap sama. Pemuat tes papan memakai objek aktual.

Baseline 60/60 tes terkait termasuk karakterisasi sorotan lulus; sesudahnya 61/61 termasuk identitas dan seluruh pemetaan. Suite penuh 1.369/1.369, lint, typecheck, diff/whitespace dan perbandingan deklarasi selain keyword ekspor lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Data nilai material papan Analisa — tahap kecil

Hanya `PIECES_VALUES` privat dipisahkan dari `game/board.jsx` ke `game/data/piecesValues.js` dan diekspor named melalui barrel JavaScript ringan `game/data/index.js`. Papan memakai barrel; tidak ada adaptor path lama karena objek sebelumnya privat. Urutan, nilai termasuk raja nol, perhitungan material dan ekspor papan tetap sama. Empat pemuat tes papan memakai objek aktual.

Baseline 62/62 tes terkait termasuk karakterisasi nilai setiap jenis non-raja untuk kedua warna dan orientasi, serta posisi seimbang dan raja saja, lulus; sesudahnya 63/63 termasuk identitas dan seluruh pemetaan. Suite penuh 1.371/1.371, lint, typecheck, diff/whitespace dan perbandingan deklarasi selain keyword ekspor lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Helper persentase progres Analisa — tahap kecil

`persenProgres` dipindahkan ke `menu/loading/util/persenProgres.js`, diekspor named melalui barrel JavaScript ringan `menu/loading/util/index.js`, dan dipakai `loading.jsx` melalui barrel. Path lama `menu/loading/persenProgres.js` tetap sebagai adaptor named. Logika konversi, batas, nilai non-finite dan pembulatan tetap sama; `LoadingBar` dan tampilan tidak diubah.

Baseline 71/71 tes terkait termasuk karakterisasi helper lulus; sesudahnya 72/72 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.373/1.373, lint, typecheck dan diff/whitespace lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Komponen jam papan Analisa — tahap kecil

`Clock` dipindahkan ke `game/komponen/Clock.jsx`, diekspor named melalui barrel lokal `game/komponen/index.js` dan dipakai `game/game.jsx` melalui barrel. `game/clock.jsx` tetap sebagai adaptor default langsung. Isi implementasi identik, termasuk JSX, props, kelas warna, opacity dan tata letak. Mock Game dan tes ekspor barrel `Coronation` disesuaikan; papan tidak diubah.

Baseline 62/62 tes terkait termasuk karakterisasi jam lulus; sesudahnya 63/63 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.375/1.375, lint, typecheck, diff/whitespace dan perbandingan implementasi terhadap HEAD lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Komponen evaluasi papan Analisa — tahap kecil

`Evaluation` dipindahkan ke `game/komponen/Evaluation.jsx`, diekspor named melalui barrel lokal dan dipakai `game/game.jsx` melalui barrel. `game/evaluation.jsx` tetap sebagai adaptor default langsung. Selain penyesuaian path fasad evaluasi, implementasi termasuk JSX dan perhitungan tetap identik. Mock Game, tes ekspor barrel `Coronation` dan path implementasi pada tes batas evaluasi disesuaikan; papan tidak diubah.

Baseline 79/79 tes terkait termasuk karakterisasi centipawn, mate terminal dan nonterminal, orientasi dan tata letak lulus; sesudahnya 80/80 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.377/1.377, lint, typecheck, diff/whitespace dan perbandingan implementasi selain path impor terhadap HEAD lulus. Build dan uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan pada tahap ini; renderer tiruan bukan pengganti uji nyata.

### Validasi sebelum commit lokal

Suite penuh 1.377/1.377 lulus; lint, typecheck, `git diff --check`, build produksi, verifikasi static export dan verifikasi Vercel lulus. Pada pemeriksaan, HEAD lokal berada di `9db28c0` dan branch remote lebih maju di `1c908eb`; penggabungan riwayat remote tidak dilakukan. Pengujian manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan.

### Helper teks selisih material Analisa — tahap kecil

Hanya `formatAdvantage` privat dipisahkan dari `game/capturedPieces.jsx` ke `game/util/formatAdvantage.js` dan diekspor named melalui barrel JavaScript ringan `game/util/index.js`. `CapturedPieces` memakai barrel; tidak ada adaptor path lama karena helper sebelumnya privat. Fungsi, JSX, perhitungan selisih dan mode tampilan tetap sama. Pemuat tes Tier 2 menggunakan helper aktual.

Baseline 55/55 tes terkait termasuk tampilan kedua warna dan mode lulus; sesudahnya 67/67 termasuk tes helper dan util papan lain. Suite penuh 1.380/1.380, lint, typecheck, diff/whitespace dan perbandingan fungsi selain keyword ekspor lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Commit lokal `e54a4f5` masih belum ter-push setelah penolakan non-fast-forward; tidak dilakukan perubahan riwayat.

### Urutan bidak tertangkap Analisa — tahap kecil

Hanya `PIECES_ORDER` privat dipisahkan dari `game/capturedPieces.jsx` ke `game/data/piecesOrder.js` dan diekspor named melalui `game/data/index.js`. Barrel data kini bergantung pada `chess.js`. `CapturedPieces` memakai barrel; tidak ada adaptor path lama karena array sebelumnya privat. Isi, urutan, mutabilitas dan algoritme pengurutan tetap sama; pemuat tes Tier 2 menggunakan array aktual. Pemuat papan terkait tidak memerlukan perubahan tambahan dan lulus dengan dependensi barrel baru.

Baseline 66/66 tes terkait termasuk urutan, pengelompokan, kedua warna dan jenis tak dikenal lulus; sesudahnya 67/67 termasuk identitas dan isi array. Suite penuh 1.382/1.382, lint, typecheck dan diff/whitespace lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Commit lokal `e54a4f5` tetap belum ter-push setelah penolakan non-fast-forward; tidak dilakukan perubahan riwayat.

### Helper kode bendera nama pemain Analisa — tahap kecil

Hanya `kodeBendera` privat dipisahkan dari `game/name.jsx` ke `game/util/kodeBendera.js` dan diekspor named melalui barrel JavaScript ringan `game/util/index.js`. `Name` memakai barrel; tidak ada adaptor path lama karena helper sebelumnya privat. Konversi kode dan simbol lama, integrasi `urlBendera` serta tampilan tetap sama. Pemuat tes profil/avatar dan profil integrasi memakai helper aktual; pemuat lencana menyelesaikan impor aktual melalui pemuat JSX.

Baseline 76/76 tes terkait lulus; sesudahnya 78/78 termasuk identitas dan karakterisasi kode, simbol lama, kosong dan input tidak valid. Suite penuh 1.384/1.384, lint, typecheck, diff/whitespace dan perbandingan fungsi selain keyword ekspor lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Commit lokal `e54a4f5` tetap belum ter-push setelah penolakan non-fast-forward; tidak dilakukan perubahan riwayat.

### Komponen bidak tertangkap Analisa — tahap kecil

`CapturedPieces` dipindahkan ke `game/komponen/CapturedPieces.jsx`, diekspor named melalui barrel lokal dan dipakai `game/name.jsx` melalui barrel. `game/capturedPieces.jsx` tetap sebagai adaptor default langsung. Hanya path impor dependensi disesuaikan; JSX, mode material, pengurutan, pengelompokan dan kedua warna tetap sama. Pemuat Tier 2, mock Name, dependensi transitif tes barrel serta path konsumen preferensi pada tes batas sesi disesuaikan.

Baseline 97/97 tes terkait lulus; sesudahnya 98/98 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.385/1.385, lint, typecheck dan diff/whitespace lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Commit lokal `e54a4f5` tetap belum ter-push setelah penolakan non-fast-forward; tidak dilakukan perubahan riwayat.

### Helper label pemain Analisa — tahap kecil

Hanya `formatPlayerLabel` dipindahkan dari `game/getMoves.js` ke `game/util/formatPlayerLabel.js` dan diekspor named melalui barrel JavaScript ringan `game/util/index.js`. `game.jsx` memakai barrel, sedangkan `getMoves.js` mempertahankan re-export named langsung. Fungsi dan helper lain tetap sama; mock Game memakai implementasi aktual.

Baseline 47/47 tes terkait termasuk karakterisasi label lulus; sesudahnya 48/48 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.387/1.387, lint, typecheck, diff/whitespace dan perbandingan implementasi terhadap HEAD lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Commit lokal `e54a4f5` tetap belum ter-push setelah penolakan non-fast-forward; tidak dilakukan perubahan riwayat.

### Helper pemilihan panah Analisa — tahap kecil

Hanya `getArrows` dipindahkan dari `game/getMoves.js` ke `game/util/getArrows.js` dan diekspor named melalui barrel JavaScript ringan `game/util/index.js`. `game.jsx` memakai barrel, sedangkan `getMoves.js` mempertahankan re-export named langsung. Fungsi dan helper lain tetap sama; dua mock Game dipindahkan ke impor barrel.

Baseline 48/48 tes terkait termasuk karakterisasi pemilihan panah lulus; sesudahnya 49/49 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.389/1.389, lint, typecheck, diff/whitespace dan perbandingan implementasi terhadap HEAD lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Commit lokal `e54a4f5` tetap belum ter-push setelah penolakan non-fast-forward; tidak dilakukan perubahan riwayat.

### Helper bidak tertangkap Analisa — tahap kecil

Hanya `getCapturedPieces` dipindahkan dari `game/getMoves.js` ke `game/util/getCapturedPieces.js` dan diekspor named melalui `game/util/index.js`. `game.jsx` memakai barrel, sedangkan `getMoves.js` mempertahankan re-export named langsung. Fungsi dan helper lain tetap sama; dua mock Game disesuaikan. Barrel util kini bergantung transitif pada `chess.js`; pemuat lain terkait lulus tanpa perubahan tambahan.

Baseline 85/85 tes terkait termasuk karakterisasi tangkapan lulus; sesudahnya 86/86 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.391/1.391, lint, typecheck, diff/whitespace dan perbandingan fungsi selain impor sendiri lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Commit lokal `e54a4f5` tetap belum ter-push setelah penolakan non-fast-forward; tidak dilakukan perubahan riwayat.

### Helper pemilihan langkah Analisa — tahap kecil

Hanya `getMoves` dipindahkan dari `game/getMoves.js` ke `game/util/getMoves.js` dan diekspor named melalui `game/util/index.js`. `game.jsx` dan daftar langkah memakai barrel; `game/getMoves.js` mempertahankan re-export named langsung. Fungsi dan helper lain termasuk `getCustomResult` tetap sama; mock Game dan daftar langkah disesuaikan.

Baseline 52/52 tes terkait setelah pemasangan dependensi lulus; sesudahnya 53/53 termasuk identitas implementasi, barrel dan adaptor. Suite penuh 1.393/1.393, lint, typecheck, diff/whitespace dan perbandingan fungsi terhadap HEAD lulus. Build belum dijalankan pada tahap ini; uji manual browser, visual/animasi, keyboard/sentuh, audio, penyimpanan nyata dan lintas tab belum dilakukan. Renderer tiruan bukan pengganti uji nyata. Pada pemeriksaan checkout ini HEAD `9db28c0`, objek commit lokal `e54a4f5` dan referensi remote lokal tidak tersedia; tidak dilakukan penyelarasan atau perubahan riwayat.

### Akun / Database — audit awal dan rentang tanggal

Audit awal: fasad `basisData.js` membekukan 18 ekspor; penyimpanan, revisi, koordinasi akun dan cache memiliki state bersama, sehingga tidak boleh disalin atau dipindah tanpa memeriksa seluruh pemanggil. `migrasi.js` memakai skema IndexedDB versi 3, snapshot fallback dan kunci lama, pemulihan berpenanda serta lock akun; penghapusan koleksi memakai transaksi kedua store dan pembersihan fallback, sementara jurnal penghapusan menyimpan identitas sampai selesai. Bus revisi dan penguncian lintas tab juga harus tetap singleton. Ini peta awal, bukan bukti audit menyeluruh maupun pengujian browser nyata.

`rentangTanggal.js` hanya dipakai dua komponen Akun; implementasi dipindahkan utuh ke `Akun/logika/`, dan path lama menjadi re-export langsung. Tes karakterisasi preset UTC, tahun kabisat, grid dan identitas adaptor ditambahkan; baseline 14/14 tes terkait dan setelah pemindahan 15/15 lulus. Suite penuh 1.396/1.396, lint, typecheck dan pemeriksaan whitespace lulus. Pengujian browser, IndexedDB, jaringan, kuota dan lintas tab nyata belum dilakukan. Data bersama dan komponen lintas fitur masih perlu dipetakan dan ditata; bagian Akun / Database belum selesai.

### Akun / Database — batas koleksi bersama awal

Pesan status simpan dan daftar akun dipindah ke `src/modul/koleksi/` dengan fasad `index.js`; pemanggil Akun, Database, hook koleksi dan Impor memakai fasad, dan path lama adalah re-export bernama. Implementasi daftar akun tidak berubah selain path impor preferensi; kunci, pengolahan kesalahan dan perilaku operasi tetap. Baseline daftar akun 58/58 tes terkait, gabungan setelah pemindahan 70/70 lulus. Tes memeriksa identitas ekspor dan perilaku gagal baca/tulis.

Parsing/perbaikan tanggal PGN dipindah utuh ke modul yang sama melalui fasad khusus `tanggal.js`; path lama tetap adaptor. Repository lama memakai fasad ini tanpa perubahan algoritme migrasi atau skema. Baseline 29/29 tes terkait, setelahnya 30/30 termasuk identitas dan perbaikan data lama lulus. Status simpan dan tanggal PGN identik byte dengan implementasi semula. Seluruh perubahan saat ini: 1.400/1.400 tes, lint, typecheck, build, verifikasi static export (83 berkas), verifikasi Vercel dan diff-check lulus. Uji manual browser, IndexedDB, jaringan, kuota dan lintas tab nyata belum dilakukan. Repository, pemulihan, revisi, koordinasi, cache dan komponen bersama lain masih perlu dipetakan; bagian ini belum selesai.

### Akun / Database — repository, koordinasi dan komponen bersama

Repository IndexedDB, fallback, migrasi, CRUD dan bus revisi dipindahkan ke `src/modul/koleksi/repository/`; koordinasi akun dan penanda pemulihan ke modul koleksi. Fasad `database.js` mempertahankan tepat 18 ekspor; fasad khusus koordinasi, pemulihan, tanggal dan hook memisahkan API. Path lama Analisa tetap adaptor langsung. Instance koneksi, peta memori, bus revisi, lock dan pendengar tidak digandakan. Tes yang menyimulasikan instance/tab terpisah melalui query ESM kini mengimpor implementasi langsung: query pada adaptor ESM tidak menciptakan instance target baru. Skema, kunci, protokol pemulihan dan implementasi repository tetap sama selain path impor; pengujian graf tetap memeriksa tidak ada siklus.

Layanan tarik partai dikelompokkan di Akun; dashboard, daftar pembukaan dan statistiknya di Wawasan; status pemulihan dipusatkan sebagai komponen bersama. Cache anti-cheat bersama dipisahkan ke modul analisis; orkestrasi riwayat berada di Deteksi Engine dan adaptor lama tetap tersedia. Pemanggil Akun/Database memakai fasad domain dan komponen bersama, tanpa impor ke folder fitur Analisa. Pemindahan parser engine dan laporan Deteksi Engine tidak termasuk area ini.

Baseline koordinasi/pemulihan 66/66, setelah pemindahan 67/67; tes repository, fallback, pemulihan, lintas tab simulasi dan bus 66/66; tes layanan tarik 36/36; tes cache/integrasi 69/69 dan tes Wawasan 26/26 lulus. Suite penuh 1.405/1.405, lint, typecheck, build, verifikasi static export (83 berkas), Vercel dan diff-check lulus. Tes mock dan fake IndexedDB tidak membuktikan perilaku di browser nyata; pengujian visual, keyboard/sentuh, jaringan, kuota dan lintas tab nyata belum dilakukan.

### Rencana 3 — Fitur lain secara terpisah

- [x] **Wawasan UI (tahap kecil):** layar dan komponen khusus dikelompokkan lokal; akun, data, cache dan Deteksi Engine tetap pada lokasi semula. Lihat hasil dan batas di atas.
- [x] **Akun / Database (penataan kode):** entry, komponen, layanan, repository dan komponen bersama telah dikelompokkan dengan adaptor; audit dan tes otomatis tercatat di atas. Uji browser, IndexedDB dan lintas tab nyata tetap terbuka dan tidak tersirat selesai.
- [ ] **Papan / Pengaturan:** entry dan grup kontrol khusus Pengaturan sudah dikelompokkan lokal; primitive bersama, Papan, preferensi, tab, suara, pointer, keyboard dan animasi masih perlu dipetakan untuk tahap lanjutan.
- [ ] **Mesin / Analisis:** ikuti kandidat Tahap 26+ di catatan kelanjutan setelah memeriksa status aktual; pilih satu batas kecil, bukan migrasi `engine.js` massal.
- [ ] **Shell / shared:** tinjau setelah batas fitur yang terkait siap; hapus shim hanya dengan bukti semua pemanggil dan izin.

### Rencana 4 — Gerbang dan penutupan per tahap

- [ ] Jalankan tes karakterisasi sebelum migrasi, tes terkait dan batas modul setelahnya, serta lint, typecheck dan suite lengkap sesuai cakupan.
- [ ] Untuk pekerjaan yang memengaruhi aset, engine, data atau build, ikuti gerbang relevan [R-08 roadmap](README.md#r-08--gerbang-setiap-tahap-yang-disetujui), termasuk root/subpath dan perbandingan aset bila diperlukan.
- [ ] Uji browser untuk tab, keyboard, touch, suara dan visual bila tersedia; uji data/fallback secara relevan. Tuliskan hal yang belum diuji, termasuk keterbatasan mock.
- [ ] Catat baseline, perubahan, shim, hasil tes, risiko dan keputusan lanjutan. Tandai selesai hanya setelah bukti tersedia, lalu tunggu arahan untuk tahap berikutnya.

## 6. Kriteria penerimaan keseluruhan

- Fitur yang sudah disetujui dapat ditemukan sebagai kelompok yang jelas; tidak ada duplikasi sumber kebenaran atau dependensi komponen bersama ke implementasi fitur.
- Navigasi, tab, state papan, draf, data, suara dan perilaku pengguna tetap setara sesuai tes dan verifikasi yang benar-benar dilakukan.
- Kontrak lama dan pemanggil tetap berfungsi atau migrasinya disetujui dan terbukti; tidak ada file penting yang dihapus tanpa pemeriksaan.
- Dokumentasi fitur, status TODO, tes dan keterbatasan selalu diperbarui setelah setiap tahap; tidak ada klaim semua aman hanya karena lint atau tes lulus.
