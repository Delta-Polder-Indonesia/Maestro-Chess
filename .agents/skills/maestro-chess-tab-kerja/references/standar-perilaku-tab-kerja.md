# Standar Perilaku Tab Kerja

**Skill:** `maestro-chess-tab-kerja`

**Tujuan:** memberi satu acuan yang jelas tentang kapan tab dibuat, bagaimana judulnya ditentukan, kapan tab bertahan, dan kapan tab boleh ditutup.

Dokumen ini melengkapi [SKILL.md](../SKILL.md). Prosedur pemeriksaannya ada di [Prosedur Audit Tab Kerja](prosedur-audit-tab-kerja.md). Keputusan dan pengecualian yang disetujui dicatat di [README.md](../README.md).

> **Status dokumen.** §1–§8 adalah **standar target**, bukan deskripsi perilaku aplikasi hari ini. Selisih antara standar dan kode saat ini dicatat di [§10](#10-celah-yang-harus-diperiksa-saat-audit). Jangan memakai §1–§8 untuk menyimpulkan bahwa sebuah perilaku sudah diterapkan; periksa §10 dan kode terbaru.

## Cara memakai dokumen ini

| Bagian | Isi | Baca saat… |
|---|---|---|
| [§1](#1-model-dasar) | Model tab dan field yang disimpan | perlu tahu apa yang diwakili sebuah tab |
| [§2](#2-judul-tab) | Aturan dan peta judul tab | menyentuh judul tab atau menambah mode |
| [§3](#3-kapan-tab-dibuat) | Dua keadaan yang boleh membuat tab | ada usulan menambah tab |
| [§4](#4-kapan-tab-bertahan) | Kejadian yang tidak boleh menghapus tab | tab hilang atau berubah saat navigasi |
| [§5](#5-kapan-tab-ditutup) | Aturan tombol X | mengubah penutupan tab |
| [§6](#6-sesi-dan-pemulihan) | Bentuk data sesi dan aturan pemulihan | mengubah `sessionStorage` atau pemulihan |
| [§7](#7-mode-teka-teki-per-tab) | Mode Teka-Teki sebagai identitas tab | menyentuh mode Teka-Teki |
| [§8](#8-aksesibilitas) | Peran, keyboard, label, fokus | mengubah markup bilah tab |
| [§9](#9-peta-kode) | Peta tanggung jawab ke berkas | mulai menelusuri kode |
| [§10](#10-celah-yang-harus-diperiksa-saat-audit) | Selisih standar dan kode saat ini | menyiapkan audit atau perbaikan |
| [§11](#11-skenario-uji-minimum) | Skenario TAB-01 sampai TAB-16 | menentukan bukti yang harus dikumpulkan |
| [§12](#12-perintah-verifikasi) | Perintah tes | menjalankan verifikasi |
| [§13](#13-format-temuan-audit) | Format temuan dan tingkat keparahan | menulis laporan |

Untuk ringkasan aturan sebelum mengubah kode, baca [empat aturan inti di SKILL.md](../SKILL.md#1-misi) lebih dulu, lalu buka bagian yang relevan di sini.

---

## 1. Model dasar

Anggap tab seperti ruang kerja untuk fitur Papan, bukan seperti halaman.

- Tab kerja **hanya** untuk fitur di lingkungan nav **Papan**: beranda (New Tab), Report Analisa, Impor Permainan, Teka-Teki beserta modenya, Deteksi Engine, dan Wawasan.
- **Akun**, **Database**, **Engine**, dan **Pengaturan** bukan tab. Layar itu tampil di luar sistem tab.
- Satu tab punya satu layar fitur Papan yang aktif.
- Satu tab juga punya satu tujuan papan, yaitu layar Papan yang terakhir dipakai.
- Berpindah fitur Papan mengubah isi tab aktif. Tab lain tidak ikut berubah.
- Tab tetap ada sampai pengguna menutupnya dengan X.
- Membuka nav samping tidak mengubah fitur Papan yang tersimpan dan tidak mereset laporan, permainan, atau progres latihan.

Model data yang dipakai saat ini:

| Field | Arti |
|---|---|
| `id` | Identitas tab. Stabil selama tab hidup. |
| `tampilan` | Fitur Papan yang sedang dibuka di tab ini. |
| `tampilanPapan` | Tujuan Papan terakhir, misalnya beranda atau laporan. |
| `laporanId` | Penunjuk laporan yang terikat pada tab. |
| `drafId` | Penunjuk draf impor yang terikat pada tab. |
| `modeTekaTeki` | Mode Teka-Teki yang dibuka tab ini. Sumber kebenaran judul tab (§7). |
| `akun` | Pilihan akun milik tab. |

**Mode Teka-Teki** disimpan per tab pada `modeTekaTeki`; mode asing dikembalikan ke `review` tanpa membuang tab. Preferensi global `puzzleMode` hanya nilai awal untuk tab baru, bukan identitas tab.

## 2. Judul tab

Judul tab adalah nama fitur Papan atau mode yang sedang dibuka. Bukan isi di dalamnya, dan bukan nama layar nav samping.

Alasannya:

- Judul laporan bisa sama untuk dua tab, sehingga tab sulit dibedakan.
- Nama pemain dan nama berkas bisa panjang dan berubah-ubah.
- Nama fitur stabil dan mudah dicari pengguna.
- Akun, Database, Engine, dan Pengaturan bukan tab, jadi tidak perlu dan tidak boleh punya judul tab.

### 2.1 Peta judul

| Layar | Judul | Kunci terjemahan |
|---|---|---|
| Papan kosong | New Tab | `analisa.tabKerja.baru` |
| Report Analisa | Report Analisa | `analisa.papan.kartu.report.judul` |
| Impor Permainan | Impor Permainan | `analisa.papan.kartu.impor.judul` |
| Teka-Teki `review` | Teka-Teki | `analisa.papan.kartu.tekaTeki.review.judul` |
| Teka-Teki `rating` | Soal Rating | `analisa.papan.kartu.tekaTeki.rating.judul` |
| Teka-Teki `kilat` | Teka-Teki Kilat | `analisa.papan.kartu.tekaTeki.kilat.judul` |
| Teka-Teki `bertahan` | Bertahan | `analisa.papan.kartu.tekaTeki.bertahan.judul` |
| Teka-Teki `rentetan` | Rentetan | `analisa.papan.kartu.tekaTeki.rentetan.judul` |
| Teka-Teki `harian` | Soal Harian | `analisa.papan.kartu.tekaTeki.harian.judul` |
| Teka-Teki `kesalahan` | Kesalahan Saya | `analisa.papan.kartu.tekaTeki.kesalahan.judul` |
| Deteksi Engine | Deteksi Engine | `analisa.nav.deteksiEngine` |
| Wawasan | Wawasan | `analisa.nav.wawasan` |

Catatan:

- `bertahan` tidak tampil sebagai kartu di beranda, tetapi bisa dibuka dari dalam mode Kilat. Jika dibuka, judulnya tetap **Bertahan**.
- Label harus berasal dari kamus bahasa. Jangan menulis teks Indonesia atau Inggris langsung di komponen.
- Jika sebuah layar belum punya label, tambahkan kunci terjemahan. Jangan memakai nama internal seperti `teka-teki` atau `deteksi-engine` sebagai judul.
- Akun, Database, Engine, dan Pengaturan **tidak** termasuk peta ini karena bukan tab.

### 2.2 Judul harus mengikuti fitur Papan yang benar-benar tampil

Saat pengguna berpindah fitur Papan, judul boleh berubah, tetapi harus berubah ke fitur yang benar.

Contoh yang benar:

1. Tab berjudul **Report Analisa**.
2. Pengguna menekan kartu **Impor Permainan**.
3. Tab yang sama berjudul **Impor Permainan** dan isinya Impor Permainan.

Contoh yang salah:

- Tab sempat berjudul **Impor Permainan** lalu berubah menjadi **New Tab** setelah render berikutnya.
- Tab menampilkan Teka-Teki mode rating tetapi judulnya masih **Teka-Teki**.
- Tab menampilkan laporan tetapi judulnya nama pemain.
- Tab menampilkan **Pengaturan** sebagai tab berjudul **Pengaturan**.

Saat sesi dipulihkan, judul dihitung dari fitur Papan yang tersimpan. Jangan menampilkan judul bawaan lebih dulu lalu berkedip.

## 3. Kapan tab dibuat

Tab baru hanya dibuat dalam keadaan berikut:

1. Pengguna menekan tombol tambah (+).
2. Pengguna menutup tab terakhir, lalu sistem menggantinya dengan satu tab kosong agar bilah tidak kosong.

Yang **bukan** alasan membuat tab baru:

- berpindah ke Akun, Database, Engine, atau Pengaturan;
- membuka fitur dari nav papan;
- memuat ulang halaman;
- memulihkan sesi;
- membuka laporan dari riwayat;
- menerima PGN dari halaman lain.

Membuka fitur dari nav papan memakai tab yang sedang aktif. Jika pengguna ingin ruang terpisah, ia menekan tombol tambah lebih dulu.

Membuka layar nav samping bukan tindakan membuat tab, bukan pula tindakan mengganti identitas tab. Layar itu tampil di luar sistem tab.

## 4. Kapan tab bertahan

Tab Papan bertahan pada semua keadaan berikut:

| Kejadian | Yang terjadi pada tab |
|---|---|
| Pindah ke Papan | Tab aktif kembali ke tujuan papan. Tab lain tidak berubah. |
| Membuka Akun | Layar Akun tampil di luar sistem tab. Bilah tab boleh tersembunyi. Tidak ada tab dibuat atau dihapus. |
| Membuka Database | Layar Database tampil di luar sistem tab. Bilah tab boleh tersembunyi. Tidak ada tab dibuat atau dihapus. |
| Membuka Engine | Layar Engine tampil di luar sistem tab. Bilah tab boleh tersembunyi. Tidak ada tab dibuat atau dihapus. |
| Membuka Pengaturan | Layar Pengaturan tampil di luar sistem tab. Bilah tab boleh tersembunyi. Tidak ada tab dibuat atau dihapus. |
| Membuka fitur Papan lain | Tab aktif berganti layar. Tab tetap ada. |
| Menekan Escape | Kembali ke papan atau menutup dialog. Tab tidak ditutup. |
| Memuat ulang halaman | Sesi dipulihkan. Tab tidak ditutup. |
| Penyimpanan gagal | Tab tetap bekerja di memori. Tab tidak ditutup. |

Bilah tab wajib tampil di layar fitur Papan. Di layar nav samping, bilah tab boleh tersembunyi karena layar itu bukan bagian dari ruang kerja tab.

Yang tetap wajib di layar nav samping:

- daftar tab dan isinya tidak dihapus;
- tab Papan tidak diganti menjadi tab kosong;
- tidak ada tab baru untuk Akun, Database, Engine, atau Pengaturan;
- layar nav samping tidak muncul sebagai tab berjudul nama layar itu.

Contoh lengkap yang diminta:

1. Dari Papan, buka **Report Analisa**. Tab **New Tab** berubah menjadi **Report Analisa**.
2. Buka **Database** atau **Pengaturan** untuk melihat-lihat.
3. Tekan nav **Papan**. Tab harus tetap **Report Analisa** dengan laporan dan permainan yang sama. Tab tidak boleh menjadi **New Tab**, dan permainan tidak boleh dimulai ulang.

Perilaku ini berlaku untuk semua fitur Papan, bukan hanya Report Analisa. Tab Soal Rating, Impor, Wawasan, dan Deteksi Engine juga harus kembali ke fiturnya, bukan ke beranda kosong.

## 5. Kapan tab ditutup

Hanya tombol X pada tab yang boleh menutup tab.

### 5.1 X pada tab tidak aktif

- Hapus hanya tab itu.
- Tab aktif tetap sama.
- Layar tab aktif tidak berubah.
- Laporan atau draf yang tersimpan tidak dihapus.

### 5.2 X pada tab aktif

- Pilih tab di sebelah kanan.
- Jika tidak ada tab di kanan, pilih tab di sebelah kiri.
- Jika tab itu satu-satunya, ganti dengan tab baru yang kosong.

### 5.3 Yang tidak boleh menutup tab

- Perubahan `tampilan` karena nav, termasuk membuka layar nav samping.
- Efek pemulihan sesi.
- Efek pembersihan saat komponen di-unmount.
- Perpindahan fokus atau klik di luar.
- Penutupan dialog, dropdown, atau panel.
- Galat baca/tulis penyimpanan.
- Perubahan bahasa, tema, atau ukuran layar.
- Menekan Escape, kecuali Escape memang secara eksplisit berarti "tutup tab" dan itu keputusan produk yang tercatat. Saat ini bukan.

## 6. Sesi dan pemulihan

Kunci penyimpanan: `maestro-analisa-tab-v1`.

Bentuk data:

```json
{
  "versi": 1,
  "daftar": [
    {
      "id": "tab:...",
      "tampilan": "teka-teki",
      "tampilanPapan": "papan",
      "laporanId": null,
      "drafId": null,
      "modeTekaTeki": "rating",
      "akun": { "platform": "chessCom", "username": "" }
    }
  ],
  "aktifId": "tab:..."
}
```

Bentuk di atas adalah data yang benar-benar ditulis kode saat ini, termasuk `modeTekaTeki` per tab. `modeTekaTeki` wajib ikut dipulihkan agar judul tab tidak berkedip dan dua tab bisa memakai mode berbeda (§7).

Aturan pemulihan:

1. Baca versi. Jika versi tidak dikenal, jangan rusak data; gunakan sesi baru.
2. Saring entri dengan `id` yang tidak sah atau duplikat.
3. Untuk entri dengan layar fitur Papan yang tidak dikenal, ubah layarnya menjadi Papan. Jangan buang tabnya.
4. Untuk entri yang menyimpan layar nav samping, kembalikan tab ke fitur Papan terakhirnya atau ke Papan. Jangan jadikan layar samping sebagai identitas tab dan jangan buang tabnya.
5. Pastikan `aktifId` ada di daftar. Jika tidak, pilih tab pertama.
6. Normalisasi `akun`, `laporanId`, dan `drafId` seperti biasa.
7. Jangan menutup, menambah, atau mengganti tab karena pemulihan tanpa memberi tahu pengguna. Pengecualian: tab yang laporan atau drafnya tidak bisa dipulihkan boleh diganti tab baru disertai peringatan; tab lain tidak berubah.
8. Jika penyimpanan tidak bisa dibaca, tampilkan peringatan dan lanjutkan dengan sesi baru di memori.

Layar nav samping bukan identitas tab. Jangan menyimpannya sebagai `tampilan` tab; simpan fitur Papan terakhir yang dibuka di tab itu.

Saat menulis sesi, simpan seluruh daftar tab dan `aktifId`. Jangan menulis sebagian.

## 7. Mode Teka-Teki per tab

Judul **Soal Rating** hanya benar jika tab benar-benar membuka mode `rating`. Karena itu mode harus ikut disimpan di tab.

Alur yang benar:

1. Pengguna membuat tab baru.
2. Di beranda Papan, pengguna menekan kartu **Soal Rating**.
3. Tab aktif menyimpan mode `rating`.
4. Judul tab menjadi **Soal Rating**.
5. Pengguna pindah ke Pengaturan. Pengaturan tampil di luar sistem tab; bilah tab boleh tersembunyi. Tab Soal Rating tidak dihapus dan tidak berubah menjadi tab Pengaturan.
6. Pengguna kembali ke lingkungan Papan. Tab Soal Rating masih ada; membukanya kembali menampilkan mode `rating` dengan judul **Soal Rating**.
7. Setelah muat ulang, tab tetap mode `rating` dan berjudul **Soal Rating**.

Contoh Report Analisa:

1. Dari Papan, buka **Report Analisa**. Tab **New Tab** berubah menjadi **Report Analisa**.
2. Buka **Database**.
3. Tekan nav **Papan**. Tab tetap **Report Analisa**, laporan yang sama masih terbuka, dan papan tidak dimulai ulang.

Alur yang salah:

- Mode disimpan hanya di satu kunci global, lalu tab lain ikut berubah.
- Tab berjudul **Soal Rating** tetapi isinya mode `review`.
- Tab kembali ke mode `review` setelah muat ulang.
- Dua tab tidak bisa membuka dua mode berbeda.
- Tab Soal Rating berubah menjadi tab kosong **New Tab** setelah pengguna keluar dari nav samping.
- Layar Pengaturan atau Akun tercatat sebagai identitas tab.

Preferensi global `puzzleMode` boleh menjadi nilai awal. Setelah tab dibuat, mode tab menjadi sumber kebenaran untuk tab itu.

## 8. Aksesibilitas

### 8.1 Semantik

- Wadah tab: `role="tablist"` dengan `aria-label`.
- Tombol pilih: `role="tab"`, `aria-selected`, `aria-controls`, `id` stabil.
- Panel isi: `role="tabpanel"`, `aria-labelledby` ke tab yang aktif.
- Tab yang tidak aktif: `tabIndex={-1}`.
- Tab yang aktif: `tabIndex={0}`.

### 8.2 Keyboard

- `ArrowLeft` dan `ArrowRight`: pindah tab, melingkar.
- `Home`: tab pertama.
- `End`: tab terakhir.
- `Enter` atau `Spasi`: aktifkan tab.
- Fokus mengikuti tab yang dipilih.
- Setelah X ditekan, fokus pindah ke tab pengganti.

### 8.3 Label

- Tombol tutup: "Tutup tab {nama}".
- Tombol tambah: "Tambah tab".
- Jangan memakai ikon X tanpa nama aksesibel.
- Jangan menaruh tombol tutup di dalam elemen `role="tab"`. Jika perlu, letakkan sebagai saudara di dalam item tab.

### 8.4 Fokus yang terlihat

- Fokus keyboard harus terlihat jelas di latar gelap.
- Jangan menghapus `outline` tanpa memberi pengganti.
- Pastikan fokus tidak tertutup oleh scroll horizontal bilah tab. Gulir tab aktif ke tampilan.

## 9. Peta kode

Peta ini membantu audit. Verifikasi ulang pada commit yang sedang dikerjakan; nama simbol lebih tahan lama daripada nomor baris.

| Tanggung jawab | Lokasi |
|---|---|
| Model tab, sesi, normalisasi akun | `src/modul/sesi/tabKerja.js` |
| Fasad model tanpa JSX | `src/modul/sesi/model.js` |
| Provider state tab dan persistensi | `src/modul/sesi/TabKerjaProvider.jsx` |
| Layar, pemulihan, pemilihan, penutupan tab | `src/halaman/Analisa/komponen/areaKerja.jsx` |
| Visibilitas bilah tab | fungsi `tampilkanBilahTab` di `areaKerja.jsx` |
| Bilah tab, judul, keyboard, tombol X dan + | `src/halaman/Analisa/komponen/tabBar.jsx` |
| Peta layar ke kunci label | `src/modul/pekerjaan/riwayatFitur.js` |
| Label bahasa | `src/lib/terjemahan/id/analisa.js`, `src/lib/terjemahan/en/analisa.js` |
| Menu nav dan layar yang dipilih | `src/halaman/Analisa/komponen/nav/nav.jsx` |
| Beranda kartu fitur | `src/halaman/Analisa/komponen/nav/layarPapan.jsx` |
| Mode Teka-Teki dan labelnya | `src/halaman/TekaTeki/logika/modeTekaTeki.js`, `src/halaman/TekaTeki/TekaTeki.jsx` |
| Preferensi mode Teka-Teki | `src/halaman/TekaTeki/logika/usePreferensiTekaTeki.js` |
| Tes bilah tab | `tests/analisa-tab-bar.test.mjs` |
| Tes model sesi tab | `tests/analisa-tab-kerja.test.mjs` |
| Tes papan dan riwayat fitur | `tests/analisa-papan.test.mjs` |
| Tes nav, bilah tab, dan panel per tab | `tests/analisa-riwayat-navigasi.test.mjs` |
| Tes panel aktif dan dropdown per tab | `tests/analisa-tab-panel.test.mjs` |

## 10. Celah yang harus diperiksa saat audit

Bagian ini mencatat kondisi yang terverifikasi saat skill dibuat. Ini **bukan** vonis permanen; periksa ulang pada commit terbaru dengan mencari **nama simbol**, bukan nomor baris.

**Sudah sesuai standar dan harus dipertahankan:** bilah tab hanya tampil untuk fitur Papan. `tampilkanBilahTab` di `areaKerja.jsx` mengizinkan PAPAN, BERMAIN, IMPOR, TEKA_TEKI, DETEKSI_ENGINE, dan WAWASAN; Akun, Database, Engine, dan Pengaturan tidak termasuk. Tes yang mengunci perilaku ini di `tests/analisa-tab-bar.test.mjs` dan `tests/analisa-riwayat-navigasi.test.mjs` **benar** dan jangan diubah hanya karena bilah tab tersembunyi di nav samping.

GAP-1, GAP-2, GAP-3, dan GAP-4 sudah dikerjakan (mode Teka-Teki per tab, judul tab per mode, tab berlayar tak dikenal tetap dipulihkan sebagai tab Papan, dan layar nav samping tidak lagi menimpa identitas tab). Dua catatan lain di bawah masih terbuka. Setiap celah memakai urutan yang sama: **gejala → bukti → dampak → rujukan standar**, agar mudah dibandingkan dengan temuan audit.

### GAP-1 — Semua mode Teka-Teki memakai satu judul (P2) — **selesai**

- **Dulu:** tab mode `rating` berjudul **Teka-Teki**, bukan **Soal Rating**; `KUNCI_FITUR["teka-teki"]` hanya menunjuk label mode `review`.
- **Sekarang:** `kunciJudulTab(fitur, mode)` di `src/modul/pekerjaan/riwayatFitur.js` memakai `KUNCI_MODE_TEKA_TEKI` (tujuh mode), dan `namaTab` di `tabBar.jsx` membaca `tab.modeTekaTeki`. Mode asing tetap memakai label fitur.
- **Bukti uji:** `tests/analisa-tab-bar.test.mjs` (judul tiap mode + kesesuaian peta label dengan daftar mode fitur).
- **Rujukan:** §2.1, §7.

### GAP-2 — Mode Teka-Teki masih global, bukan per tab (P2) — **selesai**

- **Dulu:** `onTekaTeki` di `areaKerja.jsx` hanya menulis `puzzleMode` global; `tabBaru` tidak menyimpan mode.
- **Sekarang:** field `modeTekaTeki` ada di model tab (`tabKerja.js`), ditulis lewat `catat(tab.id, { modeTekaTeki })`, divalidasi `modeTekaTekiSah`, dipulihkan `bacaSesiTab`, dan disalurkan ke layar sebagai `modeAwal`/`onMode`. `puzzleMode` hanya nilai awal tab baru.
- **Bukti uji:** `tests/analisa-tab-kerja.test.mjs` (dua tab dengan mode berbeda, bertahan setelah muat ulang, mode asing tidak membuang tab).
- **Rujukan:** §1, §7.

### GAP-3 — Pemulihan sesi membuang tab dengan layar tak dikenal (P1) — **selesai**

- **Dulu:** `bacaSesiTab` di `tabKerja.js` melewati entri yang `tampilan`-nya bukan `papan` dan bukan kunci `KUNCI_FITUR`, sehingga satu entri rusak mengurangi jumlah tab.
- **Sekarang:** `bacaSesiTab()` hanya menyaring entri tanpa identitas, bukan tab karena layarnya; layar tak dikenal dikembalikan ke Papan dan penunjuk `laporanId`/`drafId` yang sah tetap dipertahankan.
- **Bukti uji:** `tests/analisa-tab-kerja.test.mjs` (skenario TAB-16: layar asing dan `tampilan` bukan teks tetap menjadi tab Papan) dan `tests/analisa-sesi-model-karakterisasi.test.mjs`.
- **Rujukan:** §6 aturan 3.

### GAP-4 — Layar nav samping menimpa identitas tab (P2) — **selesai**

- **Dulu:** efek `catat` di `areaKerja.jsx` menulis `tampilan` tab aktif untuk setiap perubahan layar, termasuk Akun, Database, Engine, dan Pengaturan, sehingga tab Soal Rating berubah menjadi **New Tab** setelah pengguna kembali ke Papan. `tujuanPapan` juga hanya mengenali `papan` dan `bermain`, jadi Teka-Teki, Impor, Wawasan, dan Deteksi Engine kembali ke beranda.
- **Sekarang:** `tabKerja.js` memisahkan fitur Papan (kunci `KUNCI_FITUR` selain nav samping) dari layar nav samping. `perbaruiTab` tidak lagi memakai layar nav samping sebagai `tampilan` (identitas); layar itu hanya dicatat di field `layarSamping` milik tab, yang dipakai `areaKerja.jsx` saat memilih tab, memulihkan sesi, dan menentukan visibilitas bilah. `bacaSesiTab` mengembalikan sesi lama berlayar samping ke tujuan Papan terakhirnya, dan `bukaRuangPapanRef` membuka lagi fitur Papan tab itu (termasuk Impor lewat `keImpor`) ketika pengguna menekan Papan dari nav samping.
- **Dampak yang dijaga:** `laporanId`/`drafId`/`modeTekaTeki` tidak berubah, laporan tidak dimuat ulang (`bukaLaporanAktif` tetap memakai `kePapan()` bila `data.pekerjaanId` sama), dan muat ulang saat Pengaturan terbuka tetap menampilkan Pengaturan.
- **Bukti uji:** `tests/analisa-tab-kerja.test.mjs` (layar samping tidak mengubah identitas, sesi lama dinormalkan), `tests/analisa-sesi-model-karakterisasi.test.mjs`, dan `tests/analisa-riwayat-navigasi.test.mjs` (skenario TAB-03/TAB-04: buka Teka-Teki, buka Akun/Database/Engine/Pengaturan, kembali ke Papan → Teka-Teki mode yang sama di tab yang sama).
- **Rujukan:** §3, §4, §6 aturan 4.

### GAP-5 — Label "Deteksi engine" berbeda kapitalisasi (P3) — **selesai**

- **Dulu:** tab memakai "Deteksi engine" (`analisa.nav.deteksiEngine`), kartu memakai "Deteksi Engine" (`analisa.papan.kartu.deteksiEngine.judul`).
- **Sekarang:** label nav di kedua kamus memakai bentuk judul kartunya — "Deteksi Engine" (`id`) dan "Engine Detection" (`en`) — jadi label tab dan judul kartu beranda berbunyi sama persis. Bentuk kartu yang dipilih karena itu nama fitur; label nav hanya mengikutinya. Judul aksesibel di dalam layar (`analisa.antiCheat.judul`) memakai penulisan yang sama.
- **Dampak:** kosmetik; bukan alasan menghilangkan tab.
- **Bukti uji:** `tests/analisa-tab-bar.test.mjs` (label tab setiap fitur Papan dibandingkan dengan judul kartunya di kamus `id` dan `en`, termasuk "Deteksi Engine").
- **Rujukan:** §4.2.

### GAP-6 — Sinkronisasi judul saat pindah dan memulihkan (belum terbukti celah)

- **Bukti:** `namaTab` memakai `tampilanAktif` untuk tab aktif dan `tab.tampilan` untuk tab lain; saat pemulihan, `layarBilah` di `areaKerja.jsx` memakai `tampilan` tersimpan agar tidak berkedip. Rancangan ini dinilai sudah benar.
- **Yang perlu diuji:** judul tetap tepat setelah tab ditutup, setelah laporan gagal dimuat, dan saat kembali dari layar nav samping.
- **Rujukan:** §2.2.

## 11. Skenario uji minimum

| ID | Skenario | Hasil yang diharapkan |
|---|---|---|
| TAB-01 | Buka tab baru, lalu tekan kartu **Soal Rating** | Satu tab, judul **Soal Rating**, isi mode rating |
| TAB-02 | Buka tab baru, lalu tekan kartu **Teka-Teki** | Satu tab, judul **Teka-Teki**, isi mode review |
| TAB-03 | Dari tab **Soal Rating**, buka **Pengaturan** | Pengaturan tampil di luar sistem tab; tidak ada tab baru; tab Soal Rating tetap tersimpan; bilah tab boleh tersembunyi |
| TAB-04 | Dari **Pengaturan**, kembali ke lingkungan Papan | Tab Soal Rating masih ada dan kembali menampilkan mode rating dengan judul **Soal Rating** |
| TAB-05 | Ulangi TAB-03 untuk Akun, Database, dan Engine | Tidak ada tab baru atau tab hilang di ketiganya |
| TAB-06 | Buka dua tab dengan mode berbeda | Kedua tab punya judul dan mode sendiri |
| TAB-07 | Tekan X pada tab tidak aktif | Hanya tab itu hilang; tab aktif tidak berubah |
| TAB-08 | Tekan X pada tab aktif | Tab tetangga dipilih; layarnya benar |
| TAB-09 | Tekan X pada tab terakhir | Muncul satu tab kosong, bukan bilah kosong |
| TAB-10 | Muat ulang halaman | Tab, urutan, tab aktif, judul, mode, dan penunjuk laporan kembali |
| TAB-11 | Buka Report Analisa, pindah layar, kembali ke Papan | Laporan yang sama terbuka lagi |
| TAB-12 | Navigasi keyboard di bilah tab | Panah, Home, End, Enter/Spasi bekerja; fokus terlihat |
| TAB-13 | Baca dengan pembaca layar | Nama tab, jumlah tab, tombol tutup, dan tombol tambah terbaca |
| TAB-14 | Gagal baca/tulis `sessionStorage` | Tab tetap bekerja di memori dan peringatan muncul |
| TAB-15 | Buka Akun, Database, Engine, dan Pengaturan bergantian | Tidak pernah muncul tab berjudul nama layar samping itu |
| TAB-16 | Sesi lama menyimpan `tampilan: "pengaturan"` | Tab dipulihkan sebagai tab Papan, bukan tab Pengaturan dan tidak dibuang |

## 12. Perintah verifikasi

Jalankan tes yang relevan dari root repository:

```bash
node --test tests/analisa-tab-bar.test.mjs
node --test tests/analisa-tab-kerja.test.mjs
node --test tests/analisa-riwayat-navigasi.test.mjs
node --test tests/analisa-tab-panel.test.mjs
node --test tests/analisa-papan.test.mjs
```

Untuk perubahan yang lebih luas, jalankan `npm test`. Untuk pemeriksaan tipe dan gaya:

```bash
npm run typecheck
npm run lint
```

Tes Node dan React Test Renderer bukan pengganti pengujian browser. Jika perilaku hanya bisa dibuktikan di browser, tulis bahwa pengujian browser belum dilakukan. Jangan mengklaim lulus tanpa bukti.

## 13. Format temuan audit

Setiap temuan minimal memuat:

- ID temuan, misalnya `TAB-A01`.
- Tingkat keparahan.
- Skenario dan langkah reproduksi.
- Hasil yang diharapkan menurut skill ini.
- Hasil aktual.
- Bukti path, simbol, atau baris kode.
- Dampak ke pengguna.
- Rekomendasi perbaikan sekecil mungkin.
- Status verifikasi dan tanggal/commit.

Tingkat keparahan:

| Tingkat | Arti |
|---|---|
| **P0** | Tab hilang atau tertutup tanpa tindakan pengguna; data tab tidak bisa dipulihkan. |
| **P1** | Tab disembunyikan atau tidak bisa dipilih pada layar penting; sesi tidak dipulihkan. |
| **P2** | Judul tab salah; mode tab tertukar; identitas tab Papan tertimpa; tab baru dibuat tanpa diminta. |
| **P3** | Masalah label, fokus, atau kosmetik yang tidak menghilangkan tab. |

Tingkat keparahan ini sama dengan §7 di [Prosedur Audit Tab Kerja](prosedur-audit-tab-kerja.md). Jika keduanya berbeda, prosedur audit yang berlaku saat menulis laporan.
