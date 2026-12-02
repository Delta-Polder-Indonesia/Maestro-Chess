# Modul `tekaTeki` — fondasi fitur teka-teki

Logika bersama untuk fitur teka-teki: bentuk baku soal, pemilihan, penilaian
langkah, statistik sesi, dan pemuat data. **Tanpa React/JSX/DOM**, sehingga bisa
dipinjam layar mana pun lewat satu fasad `index.js` (ekspor dikunci tes batas).

```
src/modul/tekaTeki/
├── index.js     # fasad publik (24 ekspor, dikunci tes)
├── soal.js      # parse langkah + normalisasi tiga sumber data
├── pemilih.js   # saring rating/tema, progresif, pilih soal acak teruji
├── penilai.js   # benar/salah/skakmat, balasan otomatis, petunjuk bertingkat
├── sesi.js      # akurasi, streak, rata-rata waktu, format waktu
├── glicko.js    # rating Glicko-2 (periode, RD jeda, peluang menang)
└── pemuat.js    # fetch malas per sumber + cache janji (gagal tidak di-cache)
```

Tes: `tests/teka-teki-modul.test.mjs` (14 tes, termasuk replay 120 soal nyata
sampai skakmat dan uji cache pemuat dengan `fetch` tiruan).

## Rating Glicko-2 (`glicko.js`)

Mode "Soal Rating" memakai **Glicko-2** (Mark Glickman, 2012) — algoritma
publik, ditulis dari rumusnya, bukan disalin dari proyek lain:

- `perbaruiPeriodeGlicko()` menghitung **satu periode berisi beberapa hasil
  sekaligus** (semua partai memakai RD dan volatilitas awal yang sama). Ini inti
  Glicko; menghitung partai berurutan membuat rating bergerak terlalu jauh.
- `perbaruiRatingGlicko()` adalah kasus satu hasil di atas rumus yang sama.
- `rdSetelahJeda()` menaikkan RD saat lama tidak berlatih (satu hari = satu
  periode), maksimal 350 dan minimal 45.
- `peluangMenangGlicko()` memberi peluang yang diharapkan model.
  **Nama sengaja diberi akhiran `Glicko`**: modul `analisis/kurvaPeluang.js`
  sudah punya `peluangMenang` (win-chance dari centipawn), dan nama fungsi
  global harus punya satu sumber saja.

Rating disimpan per perangkat di lapisan fitur
(`TekaTeki/logika/ratingPemain.js`), bukan di modul ini — modul tetap murni.
Soal **tanpa rating** (sumber harian) tidak menggerakkan rating: tidak ada lawan
yang bisa diukur, jadi lebih jujur tidak menghitung apa pun.

## Sumber data

Berkas di `public/data/` (skema lengkap: `public/data/README.md`):

| Jenis | Berkas | Isi |
| --- | --- | --- |
| `skakmat` | `teka-teki.json` | 5.486 soal (Lichess, CC0) |
| `video` | `teka-teki-video.json` | 6.551 soal, 1.681 bertautan video |
| `harian` | `teka-teki-harian/<tahun>.json` | 7.097 soal 2007–2026 |

**Penyaringan berbeda per sumber karena kelengkapan datanya berbeda:**
`skakmat` dan `video` punya rating dan tema di setiap soal (5.486/5.486 dan
6.551/6.551) sehingga `saringSoal()` menyaring penuh. Soal `harian` **tidak
punya rating maupun tema** (0/7.097) — menerapkan filter itu membuang seluruh
soalnya, termasuk pada rentang bawaan 1000–1500, jadi jenis `harian` dilewati.
Jenis tak dikenal tetap disaring, dan soal reguler yang kehilangan rating tetap
dibuang saat batas rating diminta.

Semua langkah disimpan sebagai pasangan koordinat `c4-c8;b7-c8` (promosi
`f2-f1q`). `parseLangkah` mengubahnya sekali menjadi langkah chess.js; lapisan
UI tidak perlu tahu format berkas.

### Konvensi pihak: pemain jalan lebih dulu

**FEN soal adalah posisi tempat PEMAIN bergerak, dan `langkah[0]` adalah langkah
pemain** — bukan langkah lawan. Balasan lawan ada di indeks ganjil (1, 3, 5…),
jadi pemain bermain di indeks 0, 2, 4… sampai jalur habis.

Ini berbeda dari konvensi Lichess Puzzle API (yang menaruh langkah lawan di
depan) dan sempat keliru diterapkan di sini. Bukti dari data yang dikirim repo
ini, dikunci oleh tes:

- field `first` selalu sama dengan giliran FEN (5.486/5.486 soal skakmat);
- "Mate in One" punya **tepat satu** langkah dan langkah itu skakmat oleh pihak
  FEN (1.377/1.377) — mustahil bila `langkah[0]` milik lawan;
- seluruh jalur solusi berakhir skakmat oleh pihak FEN;
- konvensi ini juga tertulis di `public/data/README.md`.

Bila `langkah[0]` dimainkan otomatis sebagai "pembuka lawan", pemain malah
menerima pihak yang kalah: soal "Mate in One" langsung tampil skakmat (nol
langkah legal, papan mati) dan soal panjang meminta pemain mencari langkah
bertahan yang terpaksa.

## Aturan main (diadopsi dari En Croissant)

Perilaku layar puzzle [En Croissant](https://github.com/franciscoBSalgueiro/en-croissant)
(GPL-3.0) diadopsi sebagai **aturan dan tata letak**, lalu **ditulis ulang** untuk
susunan kode repo ini (MIT) — tidak ada kode sumber yang disalin.

| Perilaku sumber | Padanan di modul ini |
| --- | --- |
| Pemain jalan lebih dulu pada FEN soal | `posisiAwalPemain()` = FEN apa adanya; `pihakPemain()` = giliran FEN |
| Langkah benar → balasan lawan otomatis | `nilaiLangkah().balasan` |
| Skakmat alternatif tetap dianggap benar | `nilaiLangkah()` menerima `isCheckmate()` |
| Permainan berakhir → tidak ada balasan lagi | `balasan = null` bila `mat` atau langkah terakhir |
| Langkah salah ditandai merah lalu posisi dipulihkan | `nilaiLangkah().benar === false` (UI menampilkan langkah lalu mengembalikannya) |
| Langkah ilegal ≠ salah | `nilaiLangkah().sah === false` |
| Petunjuk bertingkat: petak → panah → hapus | `petunjukBerikutnya()` |
| Rentang rating 600–2800, bawaan 1000–1500 | `RENTANG_RATING` |
| Mode progresif: `[rating+50, rating+100]` | `rentangProgresif()` |
| Tema opsional ("semua tema") | `saringSoal({tema})`, `daftarTema()` |
| Akurasi, streak dari ekor, rata-rata waktu soal benar | `hitungStatistik()` |

## Tahap pembangunan

- **Tahap 1 (selesai):** modul bersama ini + tes.
- **Tahap 2 (selesai):** layar `src/halaman/TekaTeki/` — papan di kiri, panel
  kanan atas (pemilih sumber, gigi pengaturan, kartu Rating/Waktu/Akurasi/
  Rantai, tombol Petunjuk & Lihat solusi), kanan bawah (kotak status + daftar
  langkah SAN bernavigasi). Pengaturan latihan kemudian dipindah **ke dalam
  layar** sebagai preferensi milik fitur (Tahap 2b), bukan katalog "satu pintu".
- **Perbaikan audit (selesai):** penyaringan sadar jenis sumber, skakmat
  alternatif tanpa balasan ilegal, pewaktu yang tidak menghitung jeda, dan
  dialog promosi yang ditutup saat posisi berganti.
- **Tahap 3 (rencana):** pemilih tahun harian, penanda video, penyaring tema dari
  data aktif, dan penyimpanan sesi antar kunjungan. Lompat ke analisa posisi
  sudah tersedia lewat jalur titipan PGN `src/modul/sesi/titipan.js`.

Catatan lisensi: mengadopsi **ide/perilaku** tidak menyalin karya GPL. Bila nanti
menyalin berkas (suara, gambar, kode) dari En Croissant, lisensi dan atribusinya
harus dibahas lebih dulu — repo ini MIT.
