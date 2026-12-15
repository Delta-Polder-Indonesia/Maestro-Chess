# Fitur Teka-teki (`src/halaman/TekaTeki/`)

Latihan taktik dengan soal dari data lokal. Tata letak dan aturan main diadopsi
dari layar **Puzzle** [En Croissant](https://github.com/franciscoBSalgueiro/en-croissant)
(GPL-3.0), lalu **ditulis ulang** untuk repo ini (MIT) — tidak ada kode sumber
yang disalin.

```
src/halaman/TekaTeki/
├── TekaTeki.jsx                  # entry layar: papan kiri, panel + daftar langkah kanan
├── README.md                     # berkas ini
├── bertahan/                     # mode Bertahan (Survival)
│   ├── modeBertahan.js           # logika murni Survival: target 600+n×70, 3 nyawa, tanpa waktu
│   └── PanelBertahan.jsx         # panel khusus mode Bertahan
├── biasa/                        # mode Teka-Teki standar
│   └── PanelTekaTekiBiasa.jsx    # panel khusus mode Teka-Teki standar
├── harian/                       # mode Harian (Daily)
│   ├── modeHarian.js             # logika murni Daily: kalender bebas-DST, streak harian, 1 soal/hari
│   └── PanelHarian.jsx           # panel khusus mode Harian
├── kesalahan/                    # mode Kesalahan (My Mistakes)
│   ├── modeKesalahan.js          # logika murni Kesalahan: koreksi kesalahan lama + batalkanBenar
│   ├── KesalahanKosong.jsx      # panel kosong dengan tombol menuju Soal Rating
│   └── PanelKesalahan.jsx        # panel khusus mode Kesalahan
├── kilat/                        # mode Teka-Teki Kilat (Rush)
│   ├── layarPraRush.jsx          # layar pemilihan durasi / Bertahan sebelum Rush dimulai
│   ├── modeKilat.js              # logika murni Rush: 3 pukulan, skor, terbaik
│   └── PanelKilat.jsx            # panel khusus mode Kilat
├── rating/                       # mode Soal Rating (Rated)
│   ├── PanelSoalRating.jsx       # panel khusus mode Soal Rating
│   ├── ratingPemain.js           # baca/simpan rating Glicko-2 + riwayat selisih
│   ├── riwayatRating.js          # riwayat hasil Soal Rating: anti-ulang lintas sesi + tampilan
│   └── useRatingTekaTeki.js      # state rating per sesi (catat hasil sekali per soal)
├── rentetan/                     # mode Rentetan (Streak)
│   ├── modeRentetan.js           # logika murni Streak: target max(600, rating−300)+n×30, satu salah = game over
│   └── PanelRentetan.jsx         # panel khusus mode Rentetan
├── papan/                        # komponen papan interaktif teka-teki
│   ├── animasiBidak.js           # animasi luncuran bidak (GESER_ISEPIC, prefers-reduced-motion)
│   ├── dialogPromosi.jsx         # pilih bidak promosi saat pion ke baris akhir (atau autoPromote)
│   ├── geometriPapan.js          # rumus murni 64 petak, kontras WCAG AA, & poligon panah lurus/kuda
│   ├── papanInteraktif.jsx       # papan drag/klik/keyboard (bidak hantu, pointer capture, roving tabIndex)
│   └── papanTekaTeki.jsx         # pembungkus: terpilih/sasaran/promosi/tanda + ConfigContext → sesi
├── komponen/                     # komponen UI bersama lintas mode
│   ├── gayaPanelTekaTeki.js      # konstanta kelas tombol & perakit status bersama lintas panel
│   ├── ikonGiliran.jsx           # adaptor penanda giliran ke rak SVG pusat src/components/svg/index.js
│   ├── kartuModeTekaTeki.jsx     # kartu pintu masuk per mode di beranda Papan
│   ├── komponenPanelUmum.jsx     # blok UI bersama untuk panel-panel mode
│   ├── panelTekaTeki.jsx         # router panel kanan-atas sesuai mode aktif
│   ├── pengaturanTekaTeki.jsx    # pengaturan latihan DI DALAM layar (buka/tutup)
│   ├── rentangRating.jsx         # slider dua-thumb rentang rating (scrub + keyboard)
│   ├── riwayatLangkah.jsx        # daftar langkah SAN + navigasi << < > >>
│   └── sakelarRingkas.jsx        # sakelar 38x20 gaya Mantine untuk grid 2x2
└── logika/                       # orkestrasi sesi & utilitas inti lintas mode
    ├── jedaLuncuran.js          # jeda animasi yang dapat dibatalkan dan melepas listener
    ├── jejakLangkah.js           # posisi + SAN jalur yang benar-benar dimainkan
    ├── modeLatihan.js            # pemilih soal rating (±150..seluruh kolam) & target progresif
    ├── modeTekaTeki.js           # daftar mode latihan + urutan tahapnya
    ├── pgnDariSoal.js            # PGN aman (tanpa bocor kunci jawaban saat belum selesai) untuk Analisa
    ├── sesiTersimpan.js          # penyimpanan sesi berjalan mode per-soal (review, rating, harian)
    ├── suaraOtomatis.js          # klasifikasi suara langkah pemain dan otomatis melalui audio bersama
    ├── tandaBantu.js             # toggle mark petak + panah (klik kanan, ala chess.com)
    ├── usePewaktuSoal.js         # sub-hook pewaktu per-soal bebas kebocoran durasi jeda
    ├── usePreferensiTekaTeki.js  # preferensi milik fitur (bukan config umum)
    ├── useSesiTekaTeki.js        # pengorkestrasi daur hidup soal, langkah, petunjuk, & solusi
    ├── useStateModeTekaTeki.js   # sub-hook state, cermin ref, & jam hitung mundur 5 mode khusus
    └── useUkuranPapan.js         # papan persegi mengikuti wadah
```

Seluruh ikon SVG antarmuka fitur ini tidak lagi ditanam inline, melainkan dimuat
terpusat melalui pintu tunggal `src/components/svg/index.js`:

- `src/components/svg/catur/IkonGiliranPapan.jsx`
- `src/components/svg/ikon/IkonKontrolPanel.jsx`
- `src/components/svg/ikon/IkonModeTekaTeki.jsx`
- `src/components/svg/navigasi/IkonAwalPartai.jsx`
- `src/components/svg/navigasi/IkonLangkahMundur.jsx`
- `src/components/svg/navigasi/IkonLangkahMaju.jsx`
- `src/components/svg/navigasi/IkonAkhirPartai.jsx`
- `src/components/svg/status/IkonStatusTekaTeki.jsx`

## Papan interaktif (adopsi ChessClub)

Papan teka-teki memakai papan interaktif sendiri (`papanInteraktif.jsx`),
diadopsi dari **ChessClub** `src/halaman/TekaTeki/PapanTekaTeki.jsx` dan
disambungkan ke aset Maestro (PieceSVG, boardThemes, urlBidak, animasiBidak):

- **Seret**: bidak hantu mengikuti kursor lewat transform DOM langsung (tanpa
  re-render → tanpa lag), `setPointerCapture` pada akar papan, slop **5px** untuk
  membedakan klik dari seret, `select-none` + `preventDefault` non-sentuh sehingga
  teks di sekitar papan tidak ikut terblok. **Klik kanan saat menyeret = batal**
  (bidak kembali ke asal).
- **Klik-untuk-jalan**: klik bidak → titik langkah sah; klik tujuan → main; klik
  ulang bidak terpilih → batal pilih. Klik "hantu" pasca-seret ditelan agar tidak
  dobel.
- **Tanda bantu**: klik kanan petak = mark; seret klik kanan = panah (Shift/Ctrl/
  Alt → merah/hijau/biru); klik kiri = hapus semua tanda.
- **Promosi**: pion ke baris akhir membuka dialog wajib pilih (menteri/benteng/
  gajah/kuda). Dialog **ditutup otomatis** saat FEN berganti atau papan terkunci,
  sehingga dialog soal lama tidak menempel di soal baru dan tombolnya tidak
  mengirim langkah promosi basi. Batal menutup dialog tanpa mengirim langkah.
  **Luncuran** bidak saat FEN berganti memakai GESER_ISEPIC.

Pembungkus (`papanTekaTeki.jsx`) memiliki keadaan interaksi dan membaca tema,
set bidak, koordinat, `showLegalMoves`, `moveHighlight`, `animateMoves`,
`animationSpeed`, `autoPromote`, serta `eraseArrowsOnClick` dari `ConfigContext`
(Pengaturan umum); aturan main tetap di sesi. Papan mendukung navigasi keyboard
penuh (*roving `tabIndex`*, tombol panah 4 arah, `Home`/`End`, dan `Escape` untuk
batal pilih), serta menghormati `prefers-reduced-motion: reduce` pada
`durasiGeser()`. Papan menerima `langkahAkhir` untuk sorotan petak dan
`langkahLuncur` untuk asal luncuran; keduanya dipisah supaya langkah salah bisa
dianimasikan ke petak tujuan lalu kembali tanpa meninggalkan sorotan palsu.

## Kontrak perilaku papan bersama (Teka-Teki ↔ Analisa)

Dua papan di repo ini **tidak** digabung menjadi satu komponen — papan Analisa
(`Analisa/komponen/game/board.jsx`) dan papan Teka-Teki (`papan/papanInteraktif.jsx`)
tetap terpisah karena kebijakan fiturnya berbeda. Yang disamakan adalah kontrak
perilaku dasarnya, dengan `chess.js` sebagai satu-satunya sumber kebenaran aturan:

**Perilaku universal (wajib sama di semua papan):** pemilihan bidak segiliran;
klik bidak lain untuk berpindah pilihan; klik petak yang sama untuk membatalkan;
klik/drag ke tujuan legal; drop di petak ilegal ditolak tanpa mengubah posisi
logis maupun visual (papan Teka-Teki memberi bunyi `illegal` bila suara aktif);
drop di luar papan dan pembatalan drag (klik kanan/`pointercancel`) mengembalikan
bidak ke asal tanpa state sementara; promosi, rokade, en passant, dan jalur
terhalang mengikuti legalitas chess.js; animasi memakai konstanta bersama
`GESER_ISEPIC` (300 ms `ease`, 120 ms saat reduced-motion) dari
`papan/animasiBidak.js`; petak raja yang skak diturunkan dari `isCheck()` chess.js;
langkah sah tapi salah solusi berbunyi `illegal`, sementara langkah benar dan otomatis
memakai suara langkah/menangkap/rokade/promosi/skak dari sistem bersama
`src/lib/suara.js` dan menghormati preferensi `boardSounds` yang sama dengan
Analisa; flip papan hanya mengubah pemetaan visual `daftarPetak(orientasi)`,
tidak pernah mengubah koordinat logis, FEN, atau riwayat.

**Kebijakan khusus fitur (tetap berbeda, tidak diseragamkan):** langkah legal
tetapi salah pada solusi dinilai sesi teka-teki — bidak ditampilkan meluncur ke
tujuan dengan petak asal **dan** tujuan merah, lalu meluncur kembali dan posisi
logis tidak berubah; konsekuensi khas mode (skor Kilat/Bertahan, akhir run
Rentetan/Kesalahan, penyelesaian Harian) diproses sesuai aturan masing-masing,
untuk Harian/Kesalahan/Rentetan baru **setelah** umpan balik visual selesai.
Riwayat dan navigasi langkah analisis tetap menjadi kebijakan halaman Analisa.

## Tata letak (pola En Croissant)

| Wilayah | Isi |
| --- | --- |
| Kiri | Papan persegi, orientasi mengikuti pihak pemain |
| Kanan atas | Panel mode. Pola seragam: judul + **gigi** (buka/tutup pengaturan) + satu blok status + deretan tombol yang dipakai. Mode Review menambahkan satu baris angka ringkas **Rating/Waktu/Akurasi/Rantai**, satu baris gabungan **status giliran + rating pemain**, teks metadata tema soal (tanpa kapsul dekoratif), dan tombol **Petunjuk · Lihat solusi · Soal baru · Analisa posisi · Ulangi soal**; pemilih sumber dan **sampah** (bersihkan sesi) berada di kepala panel. Mode Kilat menampilkan skor + jam + pukulan, mode Bertahan/Rentetan/Harian/Kesalahan mengikuti panel ringkasnya sendiri |
| Kanan bawah | Daftar langkah SAN yang bisa diklik untuk meninjau posisi, baris navigasi **« ‹ › »** |

Kolom kanan dapat digulir; meninjau langkah lama mengunci papan sampai kembali
ke langkah terakhir (live). Di layar sempit semuanya menumpuk vertikal.

Tombol bawah panel mode biasa berganti mengikuti tahap: **Petunjuk · Lihat
solusi** saat soal berjalan, lalu **Ulangi soal ini · Soal berikutnya** setelah
soal tuntas (benar atau solusi ditampilkan). Pemain yang mematikan sakelar
**Langsung ke soal berikutnya** tetap punya jalan keluar dari soal yang sudah
selesai, tanpa menunggu perpindahan otomatis.

## Panel khusus Soal Rating

Mode `rating` tidak memakai `panelTekaTeki.jsx`: ia punya panel sendiri di
`TekaTeki.jsx` yang mengikuti perilaku **Rated puzzles** (`open-chess-main`):
rating pemain + delta di header, satu blok status, metadata soal (rating/tema),
riwayat ringkas, serta tombol yang berganti menurut tahap (Petunjuk/Lihat solusi
saat bermain; Soal berikutnya/Ulangi/Analisa saat selesai). Sumber soal dikunci
ke `rating` oleh mode (`teka-teki-rating.json`), jadi tidak bisa berpindah ke
harian yang tanpa rating.

Perilaku yang diadopsi dari `usePuzzle.ts`/`PuzzleRated.tsx`:

- Lawan membuka langkah pertama (`soal.pembuka`) setelah jeda 550 ms sebelum
  pewaktu pemain dimulai. Konvensi ini hanya berlaku untuk sumber `rating`;
  tiga sumber lain tetap "pemain jalan lebih dulu".
- Langkah salah ditampilkan merah di petak tujuan selama 650 ms, lalu FEN
  dikembalikan (snap back). Riwayat tetap mencatat `failed`, tetapi tombol
  Next/Retry/Analyze **tidak** muncul: soal belum selesai dan pemain boleh
  mencoba lagi.
- Langkah benar disorot hijau, balasan lawan mengikuti setelah 580 ms, dan
  soal selesai **tidak** berpindah otomatis — pemain memilih sendiri tombol
  Next/Retry/Analyze.
- Hasil rating baru dicatat saat soal tuntas (`finish()`), bukan saat bidak
  salah tampil. Bila pemain salah lalu tetap menyelesaikan jalur, panel tetap
  menampilkan "Selesai!" tetapi rating menilainya gagal (`failed=true`).

Aturan ratingnya: satu soal hanya menggerakkan rating sekali — id soal disimpan
di `riwayatRating.js` dan dipakai sebagai daftar `seenIds` saat memilih soal,
termasuk setelah layar dibuka ulang. Petunjuk/lihat solusi menandai soal terbantu
dan **tidak** menggerakkan rating. Bila jendela ±150 tidak punya soal,
`pilihSoalRating` melebarkannya bertahap (±300, ±600, lalu seluruh rentang)
sambil tetap melewati soal lama.

**Pintu masuk hanya di beranda Papan** — tidak ada item di bilah nav kiri,
persis En Croissant yang membuka puzzle dari beranda, bukan menaruhnya sebagai
menu terpisah.

## Kartu per mode (beranda Papan)

Latihan dipecah per mode, dan **tiap mode punya kartunya sendiri** — tidak lagi
satu kartu besar yang mewakili seluruh latihan.

- Kartu tampil sebagai **kelompok terpisah** di bawah grid kartu alat (Report,
  Impor, Deteksi, Wawasan), dengan judul "Latihan Teka-Teki" sebagai pemisah.
- Daftar mode tinggal di **`logika/modeTekaTeki.js`** dan komponennya di
  **`komponen/kartuModeTekaTeki.jsx`** — keduanya milik fitur ini. Beranda Papan
  hanya merender daftar yang diterima lewat prop, jadi menambah mode baru tidak
  perlu menyentuh beranda.
- Urutan array = urutan tahap pembangunan: `review` (sudah hidup), lalu
  `rating`, `kilat`, `bertahan`, `rentetan`, `harian`, `kesalahan`.
- Mode yang belum dibangun tetap tampil dengan teks keterangan "Segera hadir" dan
  **tombol mati**, jadi tidak ada tombol yang membuka layar kosong. Kelompok
  disembunyikan seluruhnya bila tidak ada satu pun mode yang bisa dibuka.
- Mode yang sudah bisa dimainkan tetapi belum final menampilkan teks keterangan
  **"Versi Beta"** (tanpa kapsul/lencana dekoratif) dengan tombol tetap aktif.
  Saat ini Rentetan, Harian, dan Kesalahan memakai status `beta: true`; teksnya
  mengikuti bahasa aktif (en: "Beta version").
- **Bertahan** tidak punya kartu beranda sendiri: ia dipilih dari layar pra-Rush
  (opsi 3 menit / 5 menit / Bertahan), karena masih satu keluarga Rush.
- Semua kartu memakai `onClick` pembuka layar teka-teki yang sama; tahap
  berikutnya cukup mengganti `segera` menjadi `false` dan menyambungkan mode ke
  layar.
- Gaya kartu sengaja mengikuti kartu beranda Papan (padding 24px, ikon 60px,
  tombol 42px, aksen hijau) agar kedua kelompok terbaca sebagai satu halaman.

Begitu dibuka, layar ini menempati **tab bernama "Teka-Teki" di bilah tab atas**
dan bilah itu tetap tampil (lihat `tampilkanBilahTab` di `areaKerja.jsx`). Tidak
ada kepala "Teka-teki / Latih taktik dengan soal dari basis data lokal." di dalam
layar: nama fitur cukup dibaca dari tab, sehingga papan dan panel latihan langsung
mendapat ruang penuh.

Dialog promosi memakai komponen bersama `src/components/chess/DialogPromosi.jsx`, juga dipakai papan Analisa.

## Aturan main

Semua aturan tinggal di modul bersama **`src/modul/tekaTeki/`** (lihat README-nya);
hook di fitur ini hanya mengatur state:

1. **pemain jalan lebih dulu** pada FEN soal (`langkah[0]` milik pemain, pihak
   pemain = giliran FEN); tidak ada langkah pembuka yang dimainkan otomatis;
2. langkah benar → balasan lawan otomatis (indeks ganjil), setelah 500 ms
   (580 ms pada Soal Rating) agar langkah dan suara tidak terlalu berdekatan;
   durasi animasi bidak tidak berubah. Langkah terakhir →
   soal selesai. **Skakmat alternatif mengakhiri soal saat itu juga**: balasan
   jalur solusi awal tidak dikirim (ilegal pada posisi yang sudah mati) dan
   indeks maju satu langkah saja. Daftar langkah memakai jalur yang benar-benar
   dimainkan (`langkahNyata`), bukan jalur solusi awal;
3. langkah salah tetap ditampilkan seperti Soal Rating: bidak melangkah ke
   petak tujuan dan disorot merah selama 650 ms, lalu FEN dikembalikan (snap
   back) dan soal ditandai salah. Latihan biasa tetap bisa dilanjutkan sampai
   jalur selesai. Harian, Kesalahan, dan Rentetan tidak memakai snapback karena
   kesalahan pertama langsung menutup soalnya; papan terkunci hanya bila soal
   sudah benar atau jalurnya dituntaskan;
4. petunjuk bertingkat petak → panah → hapus, dan menandai soal salah;
5. lihat solusi memutar ulang solusi (jeda 450 ms/langkah) dan menandai salah;
6. waktu berhenti pada tanda pertama (benar/salah); rating dan tema soal
   terbuka begitu soal ditandai;
7. mode progresif menaikkan rentang rating dari rating soal terakhir; lompat
   cepat membuka soal berikutnya begitu jalur selesai (benar maupun salah);
8. **pencatatan waktu** bisa dimatikan/dinyalakan di tengah soal. Mematikan
   membekukan waktu yang sudah terkumpul dan melepas interval; menyalakan
   melanjutkan dari angka itu — jeda saat mati **tidak** ikut terhitung, termasuk
   pada waktu yang disimpan di riwayat. Soal yang dibuka saat pencatatan mati
   mulai menghitung sejak sakelar dinyalakan. Ganti soal, ulangi, atau membuka
   riwayat membersihkan state pewaktu; hanya satu interval (200 ms) yang hidup,
   dan pewaktu tidak berjalan selama memuat maupun setelah soal ditandai.

## Sumber data dan penyaringan

Tiga sumber dipilih lewat pemilih di kepala panel; masing-masing dimuat malas
oleh `muatSoal()` (skema lengkap: `public/data/README.md`):

| Sumber | Berkas | Jumlah | Filter rating/tema |
| --- | --- | --- | --- |
| Skakmat | `teka-teki.json` | 5.486 soal | diterapkan penuh (rating 600–2567, 50 tema) |
| Rating | `teka-teki-rating.json` | 240 soal | dikunci mode Soal Rating, Kilat, Bertahan, & Rentetan (rating 1001–1598, 49 tema) |
| Video | `teka-teki-video.json` | 6.551 soal (1.681 bertautan video) | diterapkan penuh (rating 700–2380, 9 tema) |
| Harian | `teka-teki-harian/<tahun>.json` | 7.097 soal 2007–2026 | **dilewati** — data harian tidak punya rating/tema |

Rentang bawaan 1000–1500 tidak mengosongkan sumber Harian. Pada mode **Harian**,
sesi meneruskan tahun dari `tanggalHarian` (dijepit ke `2007`–`2026`) ke
`muatSoal("harian", { tahun })` lalu memilih satu soal per hari kalender melalui
`pilihSoalHarian()`; bila snapshot tahun berjalan belum memuat tanggal tersebut,
dipilih soal cadangan deterministik dan ditandai `harianCadangan`. Pada mode
**Review** dengan pemilih sumber `Harian`, `muatSoal("harian")` memuat arsip
tahun terbaru (`2026`, 293 soal) untuk latihan acak. Tautan `video` belum
diputar karena `media-src 'self'` menolak host `media.chesscomfiles.com` dan
melonggarkan CSP perlu keputusan pemilik.

## Preferensi (milik fitur, bukan pengaturan umum)

Preferensi latihan mengatur **sifat kerja sesi teka-teki itu sendiri**, jadi ia
bersifat personal untuk fitur ini — berbeda dari warna papan / set bidak /
tampilan yang bersifat umum dan tinggal di layar Pengaturan "satu pintu".
Karena itu preferensi ini **disimpan dan disunting di dalam layar teka-teki**:
tombol gigi di kepala panel membuka panel pengaturan (pola En Croissant).

- `usePreferensiTekaTeki.js` membaca/menulis lewat fasad penyimpanan sesi
  (`bacaAngka/bacaTeks/bacaBoolean/tulis/tulisBoolean`), bukan config bersama.
- Isi: rentang rating dua-thumb (600–2800, bawaan 1000–1500, dinonaktifkan saat
  progresif), tema, progresif, sembunyikan rating, langsung ke soal berikutnya,
  catat waktu, dan durasi Kilat (3/5 menit, kunci `puzzleRushDurasi`).
- Katalog `katalogPengaturan.js` dan layar Pengaturan umum **tidak** memuat
  baris/grup/tab teka-teki.

## Titik sambung

- **Papan**: `papan/papanInteraktif.jsx` (dengan geometri murni di
  `papan/geometriPapan.js` dan animasi di `papan/animasiBidak.js`) dibungkus
  `papan/papanTekaTeki.jsx`; langkah diteruskan ke `sesi.mainkan(langkah)` untuk
  dinilai.
- **Analisa posisi**: `pgnDariSoal()` menghasilkan PGN ber-header FEN tanpa
  membocorkan langkah solusi yang belum dimainkan saat soal belum selesai, dan
  mempertahankan jalur nyata (`langkahNyata`, termasuk skakmat alternatif) saat
  soal tuntas, lalu `areaKerja` memuatnya lewat `muatPartai`.
- **Terjemahan**: rak sendiri `src/lib/terjemahan/{id,en}/tekaTeki.js`, kunci
  `tekaTeki.*`. Kartu beranda memakai `analisa.papan.kartu.tekaTeki.<mode>.*`.
- **Beranda Papan**: `layarPapan.jsx` meneruskan `onTekaTeki` yang membuka layar
  ini; satu-satunya pintu masuk fitur.

## Tahap

- **Tahap 1** (selesai): modul bersama + tes.
- **Tahap 2** (selesai): layar, panel, riwayat, i18n, tes.
- **Tahap 2b** (selesai): pengaturan latihan dipindah ke dalam layar (tombol
  gigi), item nav dihapus, preferensi jadi milik fitur; pintu masuk cukup kartu
  beranda Papan.
- **Tahap 2c** (selesai): tata letak diselaraskan dengan mockup "En Croissant
  Replica" — empat kartu statistik mono (rantai berikon api), grid 2x2 sakelar
  ringkas, toolbar aksi, kotak status + daftar langkah SAN dengan navigasi
  « ‹ › » (menggantikan keping riwayat sesi).
- **Tahap 2d** (selesai): papan drag/klik diadopsi dari **ChessClub**
  (`papanInteraktif.jsx`) — bidak hantu, pointer capture, slop 5px, klik-untuk-
  jalan + titik langkah sah, klik-kanan batal seret, tanda bantu, dialog promosi,
  luncuran bidak; menggantikan papan Analisa yang sebelumnya dipakai ulang.
- **Tahap 2e** (selesai): nama fitur tampil sebagai **tab di bilah tab atas**
  (`Teka-Teki`), sama seperti fitur Papan lain (Impor Permainan, Deteksi Engine,
  Wawasan). Kepala penjelasan di dalam layar dihapus — pemain sudah paham main,
  jadi cukup tab; judul tetap ada sebagai `h1 sr-only` untuk pembaca layar.
  Kunjungan fitur kini dicatat ke "File Terbaru" (`FITUR_DICATAT`).
- **Perbaikan pihak pemain** (selesai): pada sumber `skakmat`/`video`/`harian`,
  pihak pemain = giliran FEN dan `langkah[0]` milik pemain; sebelumnya langkah
  pertama dimainkan otomatis sebagai "pembuka lawan" sehingga soal "Mate in One"
  tampil sudah skakmat. Pengecualian disengaja untuk sumber `rating`, yang
  memang berkonvensi FEN sebelum langkah lawan (lihat bagian panel rating).
- **Perbaikan audit** (selesai): filter rating/tema dilewati untuk sumber harian
  (sebelumnya sumber Harian kosong pada rentang bawaan); skakmat alternatif
  tidak lagi mengirim balasan ilegal dan daftar langkah menampilkan jalur nyata;
  pewaktu tidak menghitung jeda saat pencatatan mati dan bisa dinyalakan di
  tengah soal; dialog promosi ditutup saat posisi berganti/papan terkunci.
- **Pintu masuk mode** (selesai): kartu mode di beranda Papan sudah hidup untuk
  `review`, `rating`, `kilat`, `bertahan`, `rentetan`, `harian`, dan `kesalahan`. Kunci mode
  ikut dikirim saat kartu diklik, disimpan pada tab kerja (`modeTekaTeki`, §7
  standar tab), dan dibaca layar untuk menentukan sifat sesi. Preferensi fitur
  (`puzzleMode`, divalidasi `modeSah`) kini hanya nilai awal tab baru, sehingga
  dua tab bisa membuka mode berbeda tanpa saling menimpa. Mode
  `rating` memakai jendela ±150 di sekitar rating pemain
  (`logika/modeLatihan.js`), digeser utuh saat menabrak batas dan dijepit ke
  `RATING_SOAL_TERTINGGI` agar pemain berating sangat tinggi tetap mendapat
  soal. Mode `kilat` (Rush): 3 pukulan, skor = jawaban benar, skor terbaik
  disimpan (`kilat/modeKilat.js`). Pemain bisa menekan **Lewati** untuk
  melewati soal yang tidak terpecahkan; skip dihitung satu pukulan (tanpa
  menampilkan solusi), jadi pukulan ketiga tetap mengakhiri sesi. Sumbernya
  sama dengan Soal Rating
  (`teka-teki-rating.json`, jendela rating pemain), jadi lawan membuka setiap
  soal lebih dulu sebelum giliran pemain. Panel menunjukkan skor/pukulan/terbaik
  alih-alih akurasi/streak saat mode ini aktif. Mode `bertahan` (Survival):
  target rating 600 + n×70 (600, 670, 740, …) naik tiap soal benar lewat
  `pilihSoalTarget`, tiga jawaban salah = game over, skor terbaik disimpan
  (`bertahan/modeBertahan.js`). Panel menunjukkan skor/target/terbaik, tiga
  penanda nyawa, dan jejak hasil per langkah (centang hijau untuk benar, silang
  merah untuk salah) secara berurutan. Kartu hasil selalu tampil di paling
  bawah dan daftarnya digulung sendiri, sehingga banyak jawaban tidak
  menggeser kartu lain. Mode `rentetan` (Streak):
  target max(600, ratingPemain − 300) + n×30 naik tiap soal benar lewat
  `pilihSoalTarget`, satu jawaban salah = game over, skor terbaik disimpan
  seketika (`rentetan/modeRentetan.js`).
  Panelnya sengaja ringkas mengikuti layar Streak `PuzzleRush.tsx` open-chess:
  judul + terbaik, skor besar, satu blok status, lalu layar akhir dengan satu
  tombol Main lagi — tanpa pemilih sumber, kartu statistik, toolbar, petunjuk,
  atau lihat solusi. Mode `harian` (Daily): satu soal per hari berdasarkan tanggal
  kalender bebas-DST dengan perhitungan streak hari berturut-turut, target
  1400 + (hariDalamTahun % 8) × 100, tidak menggerakkan rating Glicko-2
  (`harian/modeHarian.js`). Panelnya ringkas mengikuti `PuzzleRated` mode daily
  open-chess: judul + terbaik, satu blok status, lalu Petunjuk/Lihat solusi saat
  bermain dan Main lagi/Analisa posisi setelah soal hari ini dijawab — tanpa
  kartu statistik, toolbar, pemilih sumber, atau baris rating. Mode `kesalahan` (My Mistakes): pemain
  melihat posisi tepat sebelum kesalahan lama mereka (orientasi diturunkan dari
  giliran FEN kesalahan) dan harus mencari langkah terbaik — bukan mengulangi
  kesalahan. Entri dibangun dari riwayat Soal Rating (`puzzleAttempts`): soal
  yang dijawab salah menyimpan momen FEN sebelum langkah + langkah yang
  seharusnya; satu jawaban salah = game over, skor = jumlah kesalahan yang
  berhasil dikoreksi, skor terbaik disimpan (`kesalahan/modeKesalahan.js`).
  Panelnya ringkas mengikuti `PuzzleMistakes.tsx` open-chess: judul + kemajuan
  `n / N`, satu blok status, lalu Petunjuk/Lihat solusi saat bermain, Soal
  berikutnya/Ulangi soal setelah dikoreksi, dan Main lagi saat latihan berakhir —
  tanpa kartu statistik, toolbar, atau pemilih sumber. Mode lain memakai rentang
  tersimpan seperti biasa, dan pengaturan di dalam layar tetap bisa menimpa
  pilihan mode.
- **Tahap 2 (rating Glicko-2)** (selesai): rating pemain dihitung dengan
  Glicko-2 (metode Illinois pada `src/modul/tekaTeki/glicko.js`) dan disimpan di
  perangkat (`rating/ratingPemain.js`), terisolasi ketat hanya untuk mode
  **Soal Rating**. Panel menampilkan **Rating Anda** beserta selisih hasil
  terakhir (+/−); hasil dicatat **sekali per soal** (id soal sebagai penjaga).
- **Tahap 1 (mode latihan)** (selesai): kartu latihan di beranda Papan dipisah
  per mode — `komponen/kartuModeTekaTeki.jsx` + `logika/modeTekaTeki.js`, dengan
  kelompok sendiri di bawah grid kartu alat. Enam kartu mode tampil di beranda;
  Bertahan dibuka lewat layar pra-Rush. Rentetan, Harian, dan Kesalahan
  bertanda teks "Versi Beta".
- **Audit & Modularisasi Tahap 1–4** (selesai): isolasi rating Glicko-2,
  perbaikan mode Kesalahan/Bertahan/Rentetan/Harian, penyaring tema dinamis dari
  data aktif, penyimpanan sesi per-soal antar kunjungan (`sesiTersimpan.js`),
  pencegahan kebocoran solusi PGN Analisa, penghubungan preferensi papan umum +
  navigasi keyboard + `prefers-reduced-motion`, dekomposisi `useSesiTekaTeki`
  (`usePewaktuSoal` + `useStateModeTekaTeki`), ekstraksi `geometriPapan.js`,
  serta pemusatan seluruh ikon SVG UI ke `src/components/svg/index.js`.

Tes:
- `tests/teka-teki-modul.test.mjs`
- `tests/teka-teki-glicko.test.mjs`
- `tests/teka-teki-layar.test.mjs`
- `tests/teka-teki-harian-pilih.test.mjs`
- `tests/teka-teki-ikon-giliran.test.mjs`
- `tests/teka-teki-mode-bertahan.test.mjs`
- `tests/teka-teki-mode-kesalahan.test.mjs`
- `tests/teka-teki-mode-kilat.test.mjs`
- `tests/teka-teki-mode-rating.test.mjs`
- `tests/teka-teki-panel-biasa.test.mjs`
- `tests/teka-teki-panel-bertahan.test.mjs`
- `tests/teka-teki-panel-harian.test.mjs`
- `tests/teka-teki-panel-kesalahan.test.mjs`
- `tests/teka-teki-rating-riwayat.test.mjs`
- `tests/teka-teki-tahap1-p1.test.mjs`
- `tests/teka-teki-tahap2-p2.test.mjs`
- `tests/teka-teki-tahap3-arsitektur.test.mjs`
- `tests/teka-teki-tahap4-dokumentasi-a11y.test.mjs`


## Layout responsif HP

Di bawah breakpoint `lg`, papan memakai wadah persegi selebar konten yang tidak
menyusut dalam flex column. Pengukuran papan mengizinkan ukuran di bawah 320 px
agar tidak melampaui ruang konten HP. Papan dan panel sejajar tanpa margin kanan
negatif atau gutter panel tambahan; scroll vertikal dimiliki kontainer luar,
bukan panel bersarang. Konten panel dan navigasi dapat dijangkau dengan scroll.
Pada desktop (`lg`), dua kolom, batas tinggi papan, dan scroll panel kanan tetap
dipertahankan. Perubahan layout ini tidak mengubah lifecycle atau aturan soal.

Saat daftar Kesalahan Saya kosong dan pemuatan selesai, `KesalahanKosong.jsx` menggantikan papan serta dasbor latihan. Tombol Mulai teka-teki memakai alur pergantian mode ke Soal Rating. Penjelasan kosong tidak mengembalikan header layar yang sudah dihapus.
