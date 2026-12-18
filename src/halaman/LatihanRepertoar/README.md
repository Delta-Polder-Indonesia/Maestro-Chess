# Latihan Repertoar

Layar nav "Latihan Repertoar" — total rebuild mengikuti tab **Train/Build** panel
praktik En Croissant (GPL-3.0: ide/aturan saja; seluruh kode ditulis ulang untuk
repo ini, menyesuaikan komponen & token Maestro). Papan kiri + panel kanan
bertab **Latihan** (sesi jawab + penilaian FSRS) dan **Bangun** (pohon
repertoar, preset, statistik).

## Peran

- `LatihanRepertoar.jsx` — shell layar: memuat daftar, pemilih repertoar,
  state sesi, routing langkah papan (jawab vs bangun), penyimpanan.
- `komponen/PapanLatihan.jsx` — adapter `PapanTekaTeki` (ukuran = min(sel
  kolom), orientasi `pihak` = warna repertoar, kunci mengikuti fase sesi).
- `komponen/PanelLatihan.jsx` — tab Latihan: bilah progres deck, kartu
  statistik sesi, keadaan siap/menunggu/benar/salah, panel nilai 1-4 dengan
  jarak tinjauan, tampilkan posisi / tampilkan log / atur ulang + modal dan
  konfirmasinya.
- `komponen/PanelBangun.jsx` — tab Bangun: peringatan posisi sebelum awal,
  tandai posisi awal, mulai cepat (preset EC), daftar langkah posisi ini,
  bilah statistik pohon.
- `komponen/DialogRepertoarBaru.jsx` — dialog nama + pilihan Putih/Hitam
  (struktur `CreateRepertoireModal` EC).
- `logika/pohonRepertoar.js` — pohon murni: `buatPohon`, `tambahLangkah`
  (structural sharing), `cariFen`, `statistikPohon`, `awalan`, `notasiLangkah`,
  `notasiPosisi`, `langkahTerakhir`.
- `logika/deckLogika.js` — deck murni: `bangunDeck`/`sinkronDeck` (setara
  `buildFromTree`/`syncDeck` EC), status & statistik kartu, `indeksKartuTinjau`,
  `perbaruiKartu`/`waktuTinjau` (FSRS via `ts-fsrs`, `enable_fuzz`), `formatInterval`.
- `logika/penyimpananRepertoar.js` — IndexedDB `maestro_repertoar_v2`, store
  `repertoar` keyPath `id`; kegagalan melempar `{ kode }`
  (`db-gagal` | `baca-gagal` | `simpan-gagal` | `transaksi-gagal` |
  `rekaman-tidak-sah`).

## Data

- Rekaman: `{ id, nama, warna: "w"|"b", awal: number[]|null, pohon, posisi[],
  log[], dibuat, diubah }`.
- Pohon: akar `{ fen, anak }`; anak `{ san, uci, fen, anak }` (`san`/`uci`
  langkah menuju node); jalur = `number[]` indeks anak.
- Posisi kartu: `{ fen, answer, card }` (`card` = FSRS Card); log:
  `{ ...fsrsLog, fen, jawab }`.
- Deck dibangun dari pohon saat langkah Bangun/preset; `sinkronDeck`
  mempertahankan kartu lama per `fen`, menyegarkan `answer`, menghitung
  tambah/hapus (pesan "Deck tersinkron").
- Data lama `maestro-repertoar-v1` + cermin localStorage **tidak dibaca dan
  tidak dihapus** — hanya ditinggalkan.

## Sesi latihan

- Fase `siap → menunggu → benar | salah`; mode `anki` (kartu jatuh tempo,
  nilai 1-4) dan `penuh` (seluruh deck berurutan, auto-lanjut 300 ms).
- Salah: mode anki langsung menilai kartu (grade 1), notifikasi "Langkah
  benar adalah …", papan maju ke jawaban setelah 500 ms (`goToNext` EC);
  spasi = Lanjut.
- Papan terkunci saat fase `benar`/`salah`; tab Bangun selalu bebas; saat
  `menunggu` papan menjauh dari kartu → kartu "Kembali ke posisi".
- Pintasan papan ketik: `1`-`4` menilai, `Spasi` lanjut.
- Reset ("Atur ulang") membangun ulang deck dari pohon dan mengosongkan log.

## Uji

- `tests/repertoar-pohon.test.mjs` — pohon + deck murni (bangun, sinkron,
  status, tinjau, interval, notasi).
- `tests/repertoar-penyimpanan.test.mjs` — IDB v2: CRUD, validasi rekaman,
  galat `{ kode }`.
- `tests/repertoar-layar.test.mjs` — layar: muat kosong → dialog, buat
  repertoar, pindah tab, alur latihan (benar/salah/nilai/lanjut), bangun
  (preset, daftar langkah, tandai awal).
- Kontrak luar: `analisa-sesi-batas` (daftar konsumen `preferensi.js`),
  `analisa-sesi-analyze-karakterisasi` (`REPERTOAR: "latihan-repertoar"`).

## Batas lingkup

- Tanpa basis data referensi: kolom coverage, hasil W-D-B, lompatan celah, dan
  "Rare moves" EC tidak dipakai (lingkup Build ringan).
- Pengaturan `Auto-select Difficulty` (EC) tidak diikutkan.
- Perubahan lintas-tab ditulis tanpa Web Locks: terakhir-menulis-menang.
