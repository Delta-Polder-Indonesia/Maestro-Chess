---
name: struktur-fitur-modular
description: Gunakan skill ini saat menambah fitur baru atau menata ulang berkas fitur, komponen bersama, sistem warna, dan SVG Maestro Chess agar struktur modular, warna konsisten, serta aset visual dapat digunakan lintas halaman.
---

# Struktur Fitur Modular: Rak Buku Perpustakaan

Setiap fitur wajib hidup sebagai **satu kelompok folder yang modular dan rapi**, seperti rak buku di perpustakaan: tiap fitur punya rak dan labelnya sendiri, buku sejenis dikelompokkan berdekatan, dan tidak ada berkas yang tercecer di folder fitur lain. Komponen lintas fitur ditempatkan di area bersama yang jelas, bukan disalin ke setiap rak.

Skill ini mengatur tiga batas yang harus dijaga bersamaan:

1. **Kepemilikan fitur:** kode khusus fitur tetap berada di folder fitur tersebut.
2. **Komponen bersama:** perilaku atau tampilan yang dipakai lintas fitur berada di satu tempat bersama dengan satu pintu impor.
3. **Sistem visual bersama:** warna dan SVG mengikuti standar pusat, bukan definisi bebas di setiap halaman.

## Kapan Menggunakan Skill Ini

- Sebelum menambah fitur/layar baru (Main Catur, Repertoar, Papan Analisis, Teka-Teki, dan seterusnya).
- Sebelum memindahkan, menambah, atau memecah berkas milik suatu fitur.
- Saat meninjau PR yang menyentuh banyak folder, komponen visual, warna, ikon, atau SVG.
- Saat menemukan SVG inline, warna hard-coded, komponen duplikat, atau impor silang antarfitur.

## Prinsip Rak Buku

1. **Satu fitur = satu rak bernama jelas.** Seluruh kode khusus fitur berada di bawah satu folder fitur.
2. **Kelompokkan per tanggung jawab.** UI, state/konteks, logika, layanan, data, dan gaya dipisah secara masuk akal di dalam rak fitur.
3. **Label yang jelas.** Nama folder/berkas menggambarkan isinya; setiap fitur memiliki `README.md` yang menjelaskan struktur, kepemilikan, dan titik integrasinya.
4. **Tidak ada berkas tercecer.** Jangan menaruh berkas fitur di root `src/`, folder fitur lain, atau direktori bersama hanya karena lebih mudah.
5. **Pinjam, jangan duplikat.** Logika domain bersama diambil dari `src/modul/` melalui fasadnya. Komponen UI bersama diambil dari area komponen bersama.
6. **Arah dependensi satu arah.** Fitur boleh memakai komponen/modul bersama. Komponen bersama tidak boleh mengimpor halaman, state, atau logika khusus salah satu fitur.
7. **Satu standar visual.** Warna antarmuka dan SVG mengikuti token serta komponen pusat. Jangan membuat variasi warna atau gambar sendiri tanpa kebutuhan desain yang jelas.

## Konvensi Folder Repo Ini

Halaman/fitur dikelompokkan di `src/halaman/<NamaFitur>/` dengan nama PascalCase.

```text
src/halaman/<NamaFitur>/
├── <NamaFitur>.jsx        # entry halaman
├── README.md              # peta struktur + perilaku penting fitur
├── komponen/              # komponen UI khusus fitur
├── konteks/               # provider/state/masa hidup bila perlu
├── logika/                # aturan dan orkestrasi khusus fitur
├── layanan/               # integrasi atau akses data khusus fitur bila perlu
├── data/                  # data khusus fitur bila perlu
└── gaya/                  # CSS khusus fitur bila memang diperlukan
```

Nama subfolder tidak wajib dibuat semuanya. Buat hanya saat ada berkas yang memang menjadi tanggung jawabnya. Jangan memecah satu berkas kecil menjadi banyak folder kosong demi mengikuti contoh.

### Modul domain bersama

Logika yang benar-benar dipakai lintas fitur hidup di `src/modul/<domain>/`:

```text
src/modul/<domain>/
├── index.js               # fasad/barrel publik
└── ...                    # implementasi modular
```

Fasad adalah pintu publik modul. Jangan mengimpor berkas internal modul dari luar jika API tersebut belum diekspor melalui fasad. Jangan menambah ekspor publik tanpa kebutuhan nyata; hormati tes batas modul.

### Komponen UI bersama

Komponen yang benar-benar digunakan oleh dua atau lebih fitur dan tidak memiliki ketergantungan pada fitur tertentu ditempatkan di area komponen bersama yang sesuai dengan konvensi repo, saat ini antara lain:

- `src/components/ui/` untuk primitive UI umum.
- `src/components/chess/` untuk komponen catur lintas fitur.
- `src/components/svg/` sebagai pintu pusat komponen SVG khusus proyek yang digunakan lintas halaman.

Jika direktori `src/components/svg/` belum ada, buat hanya saat ada SVG yang perlu dipusatkan; sertakan `index.js` sebagai pintu ekspor. Jangan memindahkan komponen hanya untuk merapikan nama folder tanpa memeriksa semua pemakai dan batas dependensinya.

Komponen bersama tidak boleh mengimpor apa pun dari `src/halaman/<NamaFitur>/`. Jika komponen memerlukan data atau perilaku khusus, kirimkan melalui props/callback atau letakkan adaptor khusus di dalam fitur pemakai.

## Standar Warna Maestro Chess

### Sumber kebenaran

Palet dasar proyek saat ini didefinisikan pada `src/app/globals.css` di dalam `:root`, lalu dipetakan ke utilitas Tailwind melalui `tailwind.config.ts`. **Gunakan token yang sudah ada sebagai sumber kebenaran**, bukan menyalin nilai HEX ke CSS/JSX setiap halaman.

Nilai berikut adalah palet dasar yang terverifikasi pada kode saat skill ini diperbarui. Jika token diubah pada masa mendatang, perbarui dokumentasi ini bersamaan dengan perubahan sumber token.

### Warna inti

| Peran | Token CSS | Nilai saat ini | Penggunaan |
| --- | --- | --- | --- |
| Latar utama gelap | `--background` | `#302E2B` | Latar dasar aplikasi |
| Teks utama | `--foreground` | `#DEDEDE` | Teks utama di tema gelap |
| Teks paling terang | `--foregroundHighlighted` | `#FFFFFF` | Teks/ikon dengan penekanan tinggi |
| Teks abu-abu | `--foregroundGrey` | `#939291` | Teks sekunder |
| Teks hitam | `--foregroundBlack` | `#505050` | Teks gelap pada permukaan terang |
| Teks hitam pekat | `--foregroundBlackDark` | `#363636` | Teks pada tombol/aksen terang |
| Placeholder | `--placeholder` | `#9E9D9C` | Placeholder input |
| Hijau aksen utama | `--backgroundBoxBoxHighlighted` | `#81B64C` | Aksi utama, state aktif, aksen merek |
| Hijau hover | `--backgroundBoxBoxHighlightedHover` | `#8BC550` | Hover untuk aksen utama |
| Border standar | `--border` | `#5D5D5D` | Garis pemisah/border pada tema gelap |
| Border menonjol | `--borderHighlighted` | `#949494` | Border yang perlu penekanan |
| Permukaan panel | `--backgroundPanel` | `#2A2A2A` | Panel pada tema gelap |
| Permukaan panel hover | `--backgroundPanelHover` | `#3A3A3A` | Hover panel |
| Permukaan dropdown | `--backgroundDropdown` | `#272727` | Dropdown/popover |
| Track | `--backgroundTrack` | `#363636` | Track kontrol |
| Teks muted | `--foregroundMuted` | `#AAAAAA` | Keterangan sekunder |
| Permukaan kartu | `--backgroundKartu` | `#111111` | Kartu gelap khusus |
| Isi kartu dasar | `--backgroundKartuDasar` | `#161616` | Lapisan dasar kartu |
| Isi kartu | `--backgroundKartuIsi` | `#1B1B1B` | Konten kartu |
| Isian kartu | `--backgroundKartuIsian` | `#222222` | Area isian pada kartu |
| Border kartu | `--borderKartu` | `#2B2B2B` | Garis kartu gelap |

### Status dan semantik catur

| Peran | Token CSS | Nilai saat ini |
| --- | --- | --- |
| Menang / langkah terbaik | `--winGreen` / `--highlightBest` | `#81B64C` |
| Kalah / blunder / error | `--lossRed` / `--highlightBlunder` / `--error` | `#FA412D` |
| Peringatan | `--warning` | `#B8860B` |
| Brilliant | `--highlightBrilliant` | `#26C2A3` |
| Great | `--highlightGreat` | `#749BBF` |
| Excellent | `--highlightExcellent` | `#81B64C` |
| Good | `--highlightGood` | `#95B776` |
| Book | `--highlightBook` | `#D5A47D` |
| Inaccuracy | `--highlightInaccuracy` | `#F7C631` |
| Mistake | `--highlightMistake` | `#FFA459` |
| Miss | `--highlightMiss` | `#FF7769` |
| Panah normal | `--normalArrow` | `#FFAA00` |
| Panah terbaik | `--bestArrow` | `#9FCF3F` |
| Panah buruk | `--badArrow` | `#EB6150` |

Warna papan catur adalah domain visual tersendiri dan mengikuti token/tema papan yang sudah ada: `--blackBoard: #779556` dan `--whiteBoard: #EBECD0`. Jangan memakai warna papan sebagai warna aksen tombol atau status UI.

### Tema terang dan batas cakupannya

`src/halaman/Analisa/analisa.css` memiliki palet terang yang di-scope pada `.analisa-root[data-tema="terang"]`, antara lain:

- Latar: `#F5F4F2`
- Teks utama: `#262421`
- Teks terang: `#000000`
- Teks sekunder: `#666563`
- Border: `#CFCDC9`
- Panel: `#EFEEEC`
- Dropdown: `#FFFFFF`

Palet tersebut **saat ini khusus halaman Analisa**, bukan otomatis menjadi tema terang global untuk seluruh aplikasi. Jangan menganggap semua halaman sudah memiliki dukungan tema terang. Jika fitur lain membutuhkan tema terang, integrasikan melalui sistem tema/token bersama setelah memeriksa cakupan dan perilaku yang ada; jangan menyalin blok warna Analisa ke stylesheet fitur lain.

### Aturan pemakaian warna

- Utamakan kelas Tailwind yang telah dipetakan ke token, misalnya `bg-background`, `text-foreground`, `text-foregroundGrey`, `border-border`, `bg-backgroundBoxBoxHighlighted`, dan `hover:bg-backgroundBoxBoxHighlightedHover`.
- Jika perlu CSS biasa, gunakan `var(--namaToken)`, bukan nilai HEX baru yang menduplikasi token.
- Jangan menulis hijau aksen baru seperti `#16A34A`, `#22C55E`, atau variasi hijau lain hanya karena terlihat mirip. Hijau aksen standar saat ini adalah `#81B64C`; hover-nya `#8BC550`.
- Jangan menggunakan `#000000` atau `#FFFFFF` secara bebas untuk semua kebutuhan hitam/putih. Pilih token semantik sesuai peran: teks utama, teks kontras, permukaan, bidak putih/hitam, atau tema.
- Nilai transparansi boleh berasal dari token permukaan yang memang disediakan. Hindari menambahkan opacity/warna baru yang membuat panel satu halaman tampak berbeda tanpa alasan.
- Warna status harus konsisten secara makna di semua halaman. Merah berarti kondisi destruktif/kesalahan, kuning/emas berarti peringatan, hijau berarti berhasil/aksi utama sesuai konteks. Jangan mengandalkan warna saja untuk menyampaikan status; tetap sediakan teks, ikon, atau atribut aksesibilitas.
- Warna khusus domain (mis. evaluasi langkah, panah analisis, papan, bidak) tidak boleh diganti dengan warna dekoratif generik.
- Jika token yang dibutuhkan belum ada, periksa dahulu apakah token semantik yang sudah tersedia dapat dipakai. Penambahan token baru harus dilakukan pada sumber pusat, diberi nama berdasarkan fungsi semantik, dipetakan ke Tailwind bila diperlukan, dan dijelaskan di dokumentasi. Jangan mendefinisikan token yang sama dengan nama berbeda pada setiap fitur.

## Standar SVG dan ikon

### Aturan wajib

1. **Jangan menulis markup `<svg>...</svg>` langsung di file halaman atau file fitur.** Halaman/fitur hanya mengimpor dan menggunakan komponen SVG.
2. SVG khusus proyek ditempatkan di `src/components/svg/` dan diekspor melalui `src/components/svg/index.js` sebagai satu pintu impor lintas halaman.
3. Kelompokkan komponen SVG berdasarkan fungsi/domain (mis. `ikon/`, `navigasi/`, `status/`, `merek/`, `catur/`). Jangan membuat satu file raksasa berisi seluruh path SVG.
4. SVG yang hanya digunakan satu fitur tetap tidak ditulis inline di halaman fitur. Tempatkan implementasinya sebagai komponen SVG terpisah di area pusat, beri nama yang jelas, dan ekspor melalui pintu SVG pusat. Jangan memindahkan logika fitur atau membuat komponen SVG bergantung pada fitur tersebut.
5. Sebelum membuat SVG baru, cari apakah ikon/ilustrasi yang sama sudah tersedia. Gunakan ulang komponen yang ada; jangan menggambar ulang ikon yang sama dengan path atau ukuran berbeda.
6. Komponen SVG bersama tidak boleh mengimpor halaman, komponen, hook, state, atau stylesheet khusus fitur.
7. SVG catur yang memang memiliki perilaku/kontrak catur (mis. bidak) dikelola pada komponen catur bersama seperti `src/components/chess/`, bukan disalin ke masing-masing fitur. Jika berupa ikon SVG umum, gunakan pintu SVG pusat.
8. File aset `.svg` di `public/` bukan alasan untuk menulis ulang path-nya di JSX. Gunakan aset melalui komponen pembungkus/komponen bersama yang sesuai, sehingga pemakai tetap memakai satu pintu dan atribut aksesibilitas konsisten.
9. Penggunaan pustaka ikon yang sudah menjadi dependensi proyek (mis. Lucide) diperbolehkan melalui komponen/pemanggilan ikon yang konsisten. Jangan menyalin markup SVG hasil render pustaka ke file fitur.
10. Pengecualian hanya untuk kebutuhan teknis yang tidak dapat diwakili komponen SVG bersama dan harus dijelaskan sebelum implementasi; jangan membuat pengecualian diam-diam.

### Warna SVG

- Ikon UI satu warna harus menggunakan `currentColor` untuk `fill` atau `stroke` agar mengikuti warna teks/token dari pemanggil.
- Hindari mengunci ikon generik ke `#000000` atau `#FFFFFF`; gunakan `currentColor` kecuali bentuk ikon memang menggambarkan objek dengan warna intrinsik.
- SVG yang memerlukan beberapa warna semantik harus memakai token CSS yang sesuai (mis. `var(--winGreen)`, `var(--error)`, `var(--warning)`) atau menerima warna melalui props yang tervalidasi. Jangan membuat palet baru di dalam path.
- Bidak catur dapat mempertahankan warna intrinsik set bidak (terang/gelap) sesuai desain aset; jangan mengubah warna bidak agar mengikuti warna teks halaman.
- Komponen SVG harus menerima props yang diperlukan secara eksplisit seperti `size`, `className`, `aria-hidden`, `title`, atau warna semantik. Jangan membuat API props berlebihan.
- Ikon dekoratif diberi `aria-hidden="true"`; ikon yang menyampaikan informasi harus memiliki nama aksesibel atau label dari komponen pemanggil.

### Contoh susunan yang dituju

```text
src/components/
├── chess/
│   ├── ChessPiece.jsx
│   └── ...
└── svg/
    ├── index.js             # pintu ekspor SVG lintas halaman
    ├── ikon/
    ├── navigasi/
    ├── status/
    ├── merek/
    └── catur/               # hanya SVG catur yang bukan komponen perilaku papan/bidak
```

Struktur ini adalah panduan pengelompokan, bukan instruksi untuk memindahkan semua aset sekaligus. Pertahankan kontrak impor lama melalui adaptor/barrel bila diperlukan, lalu migrasikan bertahap setelah semua pemakai dan tes ditemukan. Jangan melakukan migrasi massal saat tugasnya hanya menambah satu ikon atau satu fitur.

### Alur menambahkan SVG

1. Cari seluruh repo untuk nama, bentuk, path, atau pemakaian ikon yang setara.
2. Tentukan apakah itu ikon UI, logo/merek, status, ilustrasi, atau aset catur.
3. Pilih komponen pusat yang sudah ada atau buat satu komponen SVG terpisah pada kelompok yang tepat.
4. Gunakan `currentColor` atau token semantik; hindari warna hard-coded yang membuat ikon berbeda antarhalaman.
5. Ekspor melalui `src/components/svg/index.js`; pemakai mengimpor dari pintu tersebut, bukan dari path internal yang tersebar.
6. Tambahkan tes/cek bila proyek memiliki pengujian kontrak komponen atau batas arsitektur. Pastikan aksesibilitas dan ukuran tetap benar.
7. Catat komponen baru pada dokumentasi indeks bila katalog SVG proyek memilikinya.

## Standar Badge dan Notifikasi

### Larangan badge/lencana dekoratif

**Jangan menggunakan badge/lencana sebagai wadah dekoratif** untuk label, teks pendek, ikon, tombol, status, kategori, atau metadata.

Larangan ini berlaku untuk:
- Komponen Badge yang sudah tersedia.
- Komponen baru yang meniru tampilan badge.
- Label berbentuk kapsul atau pill berwarna.
- Chip kategori atau status.
- Ikon yang dibungkus latar berbentuk badge.
- Tombol yang tampilannya menyerupai badge dekoratif.

Jangan menggunakan varian/palet berikut untuk membuat badge, lencana, chip, atau label dekoratif.

**Palet brand:**
- `default`
- `primary`
- `secondary`
- `aegold`
- `aered`
- `aegreen`
- `aeblack`

**Palet aksen/kategori:**
- `techblue`
- `seablue`
- `camel`
- `desert`
- `fuchsia`
- `slate`
- `purple`
- `pink`
- `indigo`
- `lime`

Aturan ini secara khusus melarang penggunaan nama varian/palet tersebut pada badge/lencana. Ini bukan larangan menggunakan token warna semantik yang memang diperlukan oleh komponen antarmuka lain sesuai standar warna proyek.

Gunakan bentuk penyampaian sesuai fungsinya:

1. Label dan metadata ditampilkan sebagai teks biasa dengan hierarki tipografi yang jelas.
2. Ikon ditampilkan sebagai ikon mandiri, tanpa dibungkus badge dekoratif.
3. Aksi ditampilkan sebagai tombol dengan semantik dan perilaku tombol yang benar, bukan tombol yang disamarkan sebagai badge.
4. Status disampaikan melalui teks yang eksplisit. Ikon mandiri boleh ditambahkan bila membantu pemahaman.
5. Jangan mengandalkan warna saja untuk menyampaikan status.
6. Jika komponen lama menggunakan badge, jangan menambah pemakaian baru. Perubahan atau penggantian komponen lama harus mengikuti ruang lingkup tugas dan tidak menjadi alasan melakukan refactor massal.

### Notifikasi dan pesan kesalahan

Notifikasi, toast, dan pesan kesalahan sementara **tidak boleh mengubah alur layout halaman** ketika muncul atau menghilang.

Ketentuan implementasi:

1. Gunakan komponen atau pola notifikasi yang sudah tersedia di proyek. Periksa implementasi dan pemakaiannya terlebih dahulu. Jangan membuat sistem notifikasi baru jika komponen yang ada dapat digunakan.
2. Tampilkan notifikasi sebagai elemen mengambang di **kanan bawah viewport**, mengikuti pola dialog/toast yang sudah digunakan proyek.
3. Tempatkan notifikasi di luar normal document flow, misalnya melalui portal dan/atau `position: fixed`. Notifikasi tidak boleh menambah tinggi parent, mengambil ruang layout, atau mendorong konten di bawahnya.
4. Kemunculan, pergantian isi, penumpukan, dan penutupan notifikasi tidak boleh menyebabkan pergeseran posisi konten halaman (layout shift).
5. Atur lapisan tampilan dan posisi agar notifikasi tidak menutupi kontrol penting, area input aktif, navigasi, atau tindakan yang sedang diperlukan. Perhitungkan beberapa notifikasi sekaligus dan safe area pada perangkat mobile.
6. Sediakan cara menutup notifikasi bila sesuai dengan durasi dan jenis pesannya. Pesan penting tidak boleh hilang terlalu cepat sehingga pengguna tidak sempat membacanya.
7. Pertahankan aksesibilitas: gunakan live region/role yang sesuai dengan tingkat urgensi pesan, label aksesibel untuk tombol tutup, urutan fokus yang wajar, serta kontras teks yang memadai.
8. Jangan mengubah tinggi container utama, menambahkan spacer, atau memakai margin/padding pada konten halaman untuk menyediakan tempat bagi notifikasi.

Jika notifikasi yang sudah ada ternyata berada dalam normal flow atau menimbulkan pergeseran layout, perbaiki pada komponen/pola bersama yang menjadi sumbernya sesuai ruang lingkup tugas. Jangan menambal setiap halaman secara terpisah.

## Pendukung lain

- Terjemahan per fitur: `src/lib/terjemahan/{id,en}/<fitur>.js`.
- Aset publik: `public/` dikelompokkan berdasarkan fungsi, misalnya `public/engine/`, `public/data/`, `public/sounds/`, `public/images/`, dan `public/bidak/`.
- Tes: `tests/` dengan nama yang menyebut fitur/modul terkait.
- Dokumentasi struktur/perilaku fitur: `src/halaman/<NamaFitur>/README.md`.

## Contoh: Menambah Main Catur

```text
src/halaman/MainCatur/
├── MainCatur.jsx
├── README.md
├── komponen/
├── konteks/
└── logika/
```

- Main Catur memiliki kode khususnya sendiri.
- Fondasi engine, preferensi, atau aturan domain yang sudah menjadi modul bersama dipinjam lewat fasad.
- Papan, bidak, dan kontrol catur yang dipakai beberapa fitur diambil dari komponen catur bersama.
- Ikon tombol diambil dari `src/components/svg/` atau pustaka ikon proyek; jangan menulis SVG di `MainCatur.jsx`.
- Terjemahan baru berada di `src/lib/terjemahan/{id,en}/mainCatur.js`.

## Wajib Dipatuhi

- **Jangan** menyebar berkas satu fitur ke banyak direktori yang tidak berhubungan.
- **Jangan** mencampur berkas fitur baru ke folder fitur lain.
- **Jangan** membuat komponen bersama yang mengimpor implementasi dari folder fitur.
- **Jangan** menduplikasi logika, komponen, ikon, atau SVG yang sudah tersedia.
- **Jangan** menulis markup SVG inline di halaman atau file fitur.
- **Jangan** memilih warna aksen/status secara bebas atau menanam nilai HEX yang menduplikasi token pusat.
- **Jangan** memindahkan semua aset/komponen sekaligus tanpa audit pemakai, kontrak impor, dan tes.
- Hormati arah **Modular Monolith**: satu aplikasi dengan modul berbatas jelas, bukan microservices atau refactor besar tanpa persetujuan.
- Perubahan skill/dokumentasi tidak otomatis memberi izin untuk mengubah kode fitur, memigrasikan SVG, mengubah tema, atau merapikan berkas lain.

## Checklist Sebelum Menambah Fitur atau Komponen

- [ ] Folder fitur memiliki entry dan `README.md`.
- [ ] Berkas khusus fitur dikelompokkan menurut tanggung jawabnya.
- [ ] Logika bersama diambil dari `src/modul/` melalui fasad.
- [ ] Komponen UI/catur lintas fitur digunakan ulang dari area bersama.
- [ ] Tidak ada dependensi dari komponen bersama ke folder fitur.
- [ ] Warna menggunakan token pusat; tidak ada warna aksen/status duplikat.
- [ ] Tidak ada markup SVG inline di halaman atau file fitur.
- [ ] SVG baru sudah dicari duplikatnya, diletakkan pada komponen pusat, dan diekspor melalui satu pintu.
- [ ] SVG memiliki warna dan atribut aksesibilitas yang sesuai.
- [ ] Terjemahan, aset, dan tes ditempatkan pada kelompoknya masing-masing.
- [ ] Tes batas modul dan gerbang pemeriksaan terkait tetap lulus.
- [ ] Tidak ada badge/lencana dekoratif untuk label, ikon, tombol, status, kategori, atau metadata; varian palet terlarang tidak digunakan pada badge.
- [ ] Notifikasi menggunakan pola bersama yang mengambang di kanan bawah, tidak mengubah normal flow, dan tidak menyebabkan layout shift.

## Referensi

- [AGENTS.md](../../AGENTS.md) — aturan repo dan identitas Git.
- [Skill identitas Git](../git-identity/SKILL.md) — wajib sebelum commit/push/PR/merge.
- [ArsipTodo & roadmap modularisasi](../../ArsipTodo/README.md) — arah Modular Monolith dan batas tahap.
- [Token warna global](../../../src/app/globals.css) — sumber palet dasar.
- [Pemetaan Tailwind](../../../tailwind.config.ts) — utilitas warna dari token.
- [Tema Analisa](../../../src/halaman/Analisa/analisa.css) — contoh palet terang yang saat ini hanya di-scope untuk Analisa.
- Contoh struktur fitur: [Analisa](../../../src/halaman/Analisa/README.md) dan [Teka-Teki](../../../src/halaman/TekaTeki/README.md).
