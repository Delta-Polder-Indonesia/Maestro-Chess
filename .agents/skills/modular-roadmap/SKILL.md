---
name: modular-roadmap
description: Cetak biru pemisahan styling, UI dasar, dan lapisan fitur roadmap Maestro Chess. Gunakan saat merencanakan, membangun, atau merefaktor fitur secara bertahap tanpa mengubah kepemilikan state dan struktur Next.js yang sudah ada.
---

# Cetak Biru Roadmap Modular

## Kapan digunakan dan batas izin

Baca skill ini bersama [struktur fitur modular](../struktur-fitur-modular/SKILL.md) sebelum membangun fitur roadmap atau memecah implementasi yang sudah ada. Skill struktur fitur menentukan lokasi, batas modul, token, dan komponen bersama; skill ini melengkapinya dengan pembagian isi file dan urutan pengerjaan.

Roadmap dan contoh direktori bukan izin untuk refaktor seluruh aplikasi, mengubah perilaku/UI, menambah dependensi, commit, push, atau merge. Sepakati satu cakupan kecil terlebih dahulu. Jangan membuat struktur paralel atau memindahkan kode hanya untuk menyamakan nama folder dengan cetak biru generik.

## Pemetaan cetak biru ke repositori ini

Maestro Chess memakai Next.js, bukan aplikasi dengan entry `main.jsx`. Gunakan lokasi aktual berikut; ini menggantikan contoh generik `features/`, `pages/`, `layouts/`, dan `components/atoms|molecules|organisms/`.

| Lapisan generik | Lokasi Maestro Chess | Aturan |
| --- | --- | --- |
| Token warna, tipografi, spacing | Sumber token yang sudah ada di `src/app/globals.css`, dipetakan melalui `tailwind.config.ts` | Jangan menduplikasi token ke `styles/tokens/`. Pemecahan sumber token memerlukan cakupan tersendiri dan pemeriksaan semua import/tema. |
| Reset dan gaya global | `src/app/globals.css` | Jangan membuat reset global kedua atau mengganti entry stylesheet tanpa kebutuhan yang disetujui. |
| Stylesheet bersama | `src/styles/` | CSS lintas halaman yang benar-benar bersama; CSS khusus fitur tetap bersama fitur. Animasi dipakai ulang dari sumber yang ada sebelum membuat definisi baru. |
| Atom, molekul, organisme UI | `src/components/ui/`, `src/components/chess/`, `src/components/svg/` | Gunakan primitive dan ekspor yang sudah ada. Jangan membuat Button/Input/Modal pembungkus duplikat tanpa kebutuhan. |
| Fitur | `src/halaman/<NamaFitur>/` | Satu fitur satu kelompok; pisahkan UI, lifecycle, integrasi, logika murni, dan data statis. |
| Domain lintas fitur | `src/modul/<domain>/` | Akses melalui fasad publik, bukan menyalin implementasi ke fitur. |
| Layout dan rute | `src/app/**/layout.tsx`, `src/app/**/page.tsx` | Pertahankan App Router dan batas server/client. Rute mengutamakan perakitan, bukan penampungan logika bisnis fitur. |
| Entry aplikasi | Entry Next.js yang sudah ada | Jangan menambah `src/main.jsx` atau router kedua. |
| Terjemahan | `src/lib/terjemahan/{id,en}/<fitur>.js` | Label antarmuka diterjemahkan pada kedua bahasa, bukan array label hard-coded di JSX. |
| Tes | `tests/` | Ikuti harness dan konvensi tes yang ada. |

## Kerangka fitur yang disesuaikan

```text
src/halaman/<NamaFitur>/
├── <NamaFitur>.jsx          # perakitan UI dan integrasi fitur
├── README.md                # struktur, kepemilikan, kontrak penting
├── komponen/                # UI khusus fitur
│   └── <Bagian>/
│       ├── <Bagian>.jsx
│       ├── <Bagian>.css     # hanya jika ada styling khusus
│       └── index.js         # hanya jika diperlukan sebagai pintu publik
├── konteks/                 # provider/state bersama fitur bila perlu
├── logika/
│   ├── use<NamaFitur>Data.js # hook: state dan lifecycle
│   ├── use<NamaFitur>Form.js # hook input/validasi bila perlu
│   ├── format<NamaFitur>.js  # fungsi murni
│   └── validate<NamaFitur>.js
├── layanan/                 # API, database, storage khusus fitur
│   └── <namaFitur>Api.js
├── data/                    # opsi/default/konfigurasi statis non-terjemahan
│   └── <namaFitur>Constants.js
└── gaya/                    # CSS tingkat fitur bila diperlukan
```

Nama internal boleh mengikuti konvensi fitur yang sedang disentuh. Jangan mengganti nama berkas lama secara massal. Jangan membuat semua folder atau file kosong terlebih dahulu: buat hanya berkas yang benar-benar digunakan dalam cakupan tugas.

Untuk komponen baru yang memang membutuhkan CSS khusus dan pintu ekspor, pisahkan `<Nama>.jsx`, `<Nama>.css`, dan `index.js`. Jangan memaksakan CSS kosong pada komponen yang cukup menggunakan utilitas Tailwind bertoken, atau barrel tambahan untuk setiap komponen privat. Barrel hanya mengekspor API publik yang dibutuhkan; hindari wildcard yang membuka internal fitur dan siklus impor.

## Isi yang diizinkan per jenis file

| Jenis | Isi yang diizinkan | Hindari |
| --- | --- | --- |
| CSS komponen | Aturan khusus komponen dengan token pusat dan selector terlingkup | Reset/global `body` atau `*` yang bocor ke fitur lain; warna duplikat hard-coded |
| Primitive UI bersama | Markup dasar, props tampilan, aksesibilitas, interaksi lokal UI yang diperlukan | API atau aturan bisnis fitur; impor dari `src/halaman/` |
| Komponen fitur | JSX, props/callback, pemanggilan hook fitur, komponen bersama | Fetch langsung, state kompleks, kalkulasi domain, array konfigurasi statis besar |
| Hook `use*.js` | State, effect, memoization, orkestrasi service dan utilitas | JSX, CSS, menduplikasi state kanonis milik provider/fitur lain |
| Service `layanan/*.js` | API/database/storage, termasuk akses browser dengan penjagaan lingkungan | State React, JSX, manipulasi DOM UI |
| Utilitas murni | Transformasi input menjadi output, format/filter/kalkulasi/validasi | React, API, akses storage, side effect |
| Data/konstanta | Opsi, default, konfigurasi statis non-terjemahan | Lifecycle, fetch, label UI di luar kamus i18n |
| Rute/layout | Perakitan dan integrasi routing/server Next.js yang diperlukan | State/rumus bisnis fitur, stylesheet khusus yang ditulis inline |

Tidak ada styling statis baru melalui `style={{ ... }}`; gunakan CSS khusus atau utilitas Tailwind yang memakai token. Nilai runtime seperti ukuran papan atau koordinat popover boleh tetap dinamis jika memang diperlukan; jangan memindahkannya ke state duplikat atau mengubah perilaku hanya demi menghapus atribut style.

## Kepemilikan dan arah dependensi

- Komponen fitur memakai hook; hook mengorkestrasi layanan dan utilitas. Utilitas tidak mengimpor React atau layanan. Komponen bersama tidak bergantung pada fitur.
- State dan lifecycle tetap pada pemilik kanonisnya. Memisahkan hook bukan alasan membuat provider kedua, menyalin state, atau memindahkan kepemilikan worker.
- Pertahankan riwayat, indeks posisi, anotasi, headers PGN, navigasi, izin pencarian engine, serta lifecycle tab/Report. Berpindah tab bukan penutupan eksplisit dan tidak boleh otomatis mereset atau menghentikan pekerjaan.
- Ikon/SVG dipakai melalui komponen bersama atau pustaka ikon yang sudah tersedia, bukan markup SVG baru di file fitur.
- Patuhi batas server/client Next.js; jangan menambahkan `use client` ke rute/layout secara menyeluruh hanya untuk mempermudah pemindahan kode.
- Jangan menggabungkan pemecahan file dengan redesign, perubahan algoritme, atau penambahan fitur yang tidak diminta.

## Urutan menjalankan roadmap

1. Baca aturan repo dan README fitur; cari implementasi, komponen bersama, hook, token, tes, seluruh pemanggil, dan batas impor yang relevan.
2. Petakan file aktual ke lapisan di atas. Tentukan pemilik state, effect, worker, cache, dan API publik sebelum memecah file.
3. Sampaikan rencana singkat: file yang disentuh, tanggung jawab yang dipisah, perilaku yang dipertahankan, dan verifikasi. Minta keputusan jika arah migrasi belum disepakati.
4. Untuk refaktor, buat/jalankan tes karakterisasi kode asli terlebih dahulu. Catat baseline agar kegagalan lama tidak disalahartikan sebagai regresi baru.
5. Buat hanya berkas yang dibutuhkan. Urutan dependensi: gunakan token/primitive yang ada → konstanta → utilitas → layanan → hook → komponen fitur → integrasi rute. Mengubah sumber token bukan langkah wajib tiap fitur.
6. Perbarui import/ekspor, pemanggil, dan mock tes; hapus implementasi lama yang sudah benar-benar diganti. Jangan meninggalkan dua sumber kebenaran.
7. Jalankan tes perilaku dan batas modul terkait, lint, typecheck, build, serta pemeriksaan ekspor statis bila relevan. Jalankan tes penuh untuk perubahan lintas fitur/lifecycle. Perubahan visual/interaksi perlu pemeriksaan browser bila tersedia.
8. Tinjau diff untuk perubahan di luar cakupan, dependensi melingkar, kebocoran CSS, duplikasi token/komponen/state, dan perubahan lifecycle. Perbarui dokumentasi lalu laporkan hasil faktual beserta keterbatasannya.

## Checklist selesai

- [ ] Lokasi fitur sesuai konvensi repo; tidak ada pohon `features/` atau entry aplikasi paralel.
- [ ] UI, styling khusus, lifecycle, integrasi eksternal, logika murni, dan konstanta memiliki tanggung jawab jelas.
- [ ] Tidak ada file/folder kosong sekadar memenuhi template.
- [ ] Modul, primitive, ikon, token dan kamus ID/EN yang sudah ada digunakan ulang.
- [ ] Kepemilikan state/worker/tab serta kontrak publik dan perilaku lama tetap terjaga.
- [ ] Tes dan pemeriksaan yang relevan lulus; pemeriksaan browser tidak diklaim jika belum dilakukan.
- [ ] Tidak ada refaktor luas atau tindakan Git tanpa izin.

## Referensi lokal

- [Aturan repositori](../../../AGENTS.md)
- [Struktur fitur modular](../struktur-fitur-modular/SKILL.md)
- [Arsip dan roadmap](../../ArsipTodo/README.md)
- [Token global](../../../src/app/globals.css)
- [Pemetaan Tailwind](../../../tailwind.config.ts)

Skill ini adalah pedoman yang disimpan dalam repositori. Penautan dari `AGENTS.md` membantu penemuannya oleh alat yang membaca aturan repo; ini bukan klaim bahwa konfigurasi skill global platform telah dipasang atau otomatis aktif pada semua agent.
