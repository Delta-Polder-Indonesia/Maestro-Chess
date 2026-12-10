# Audit Papan Analisis

Cakupan: `src/halaman/PapanAnalisis/` (pemilik state, panel dan metadata,
engine live/penilaian anak/laporan, navigasi/notasi, editor/anotasi, ekspor,
Database lokal/Lichess/Pembukaan, model pohon yang belum diintegrasikan).
Metode: review sumber, pemetaan callback/disabled, tes unit/integrasi React dan
worker Node, seluruh suite, lint, typecheck dan build. Ini bukan sertifikasi
bahwa tidak mungkin ada bug; uji browser/WASM dan layanan nyata dipisahkan.

## Temuan yang diperbaiki

| Risiko | Temuan | Perbaikan / bukti regresi |
|---|---|---|
| Tinggi | Baris MultiPV posisi lama bertahan saat navigasi/loading | Identitas query membatasi render dan state, baris dibersihkan; tes hasil lama yang terlambat dan kegagalan sinkron `cari` |
| Tinggi | Worker penilaian anak menggunakan engine lama setelah pilihan engine diganti | Worker lama diterminasi saat ID engine berubah, identitas hasil mencegah label FEN baru pada baris lama; tes dua engine berbeda |
| Tinggi | Galat pencarian Database lokal tidak diberi nomor; respons halaman lama bisa mengganti halaman terakhir; respons partai dapat membuka konteks yang ditinggalkan | Worker mengembalikan nomor query/halaman, hook memvalidasi generasi dan sumber aktif, membersihkan data lama, membatasi buka pada ID hasil; tes respons dibalik dan pergantian FEN/sumber |
| Sedang | Kegagalan konstruktor worker report/anak atau `cari` sinkron dapat lolos dari penanganan async | Ditangani sebagai status gagal; cleanup report tahan worker yang sudah diterminasi; tes factory report melempar |
| Sedang | Salin/unduh melaporkan sukses meski API tidak tersedia, izin ditolak, atau blob PNG kosong | Clipboard mengembalikan status; download PNG menunggu encoding; download teks memeriksa dispatch; tes clipboard ditolak, encoding null/throw dan download gagal |
| Sedang | Reset lewat editor papan mempertahankan Result partai lama; draft FEN dapat tertimpa perubahan anotasi | Reset memakai handler FEN yang sama dan membersihkan galat impor; draft FEN bergantung pada FEN aktual, bukan identitas array; tes integrasi |
| Sedang | Lepas Tautan memakai hapus-format sehingga format lain ikut terhapus dan URL tertinggal | Fungsi khusus link Markdown pada seleksi/kursor, mempertahankan bold/italic; tes seleksi dan kursor |
| Rendah | Timer pesan sukses lama dapat menghapus pesan identik yang lebih baru | Timer lama dibatalkan, dibersihkan saat unmount; hasil async setelah unmount tidak membuat timer pesan baru |

Tes baru: `tests/papan-audit-race.test.mjs` dan tambahan regresi dalam
`tests/papan-analisis.test.mjs`. Tes worker/fetch memakai stub yang dapat
mengirim respons terlambat; tidak diasumsikan bahwa abort selalu dihormati.

## Pemetaan fungsi / batas yang dipertahankan

- Engine: sakelar, penggantian engine, mode, MultiPV, Hash, panah, sematkan,
  menu salin dan Kelola Engine dipetakan ke handler; ketergantungan context/
  callback yang tidak ada menonaktifkan kontrol terkait. Hash tetap 16–128 MB;
  thread sengaja terkunci di 1. Tes pengaturan/engine lama dipertahankan.
- Report: jalankan/batal, progres, grafik dan navigasi titik mengikuti jalur;
  pembatalan/unmount dan hasil terlambat dicakup tes yang ada.
- Database: Grandmaster, pagination dan pembukaan lokal; query Lichess,
  filter, cache, retry, klik SAN, serta perpindahan subtab diuji. Filter Masters
  sengaja tidak berlaku. Tidak ada panel baru atau perubahan layout utama.
- Info: metadata inline (Enter/blur/Escape), validasi FEN/PGN, hasil partai,
  komentar/NAG, salin serta ekspor tetap tercakup tes lama/baru.
- Anotasi: simbol, textarea dan format hanya aktif pada langkah, bukan root.
  Komentar dirender sebagai teks/textarea, bukan HTML yang dieksekusi.
- Navigasi/notasi: awal/sebelum/sesudah/akhir, keyboard, dua kolom, daftar
  vertikal, balik papan, editor bidak dan snapshot dipetakan ke handler.
- Log: refresh/salin/pilih engine belum terhubung dan sengaja disabled;
  filter Log belum mempunyai data backend. Tidak mengimplementasikan Log.
- Model pohon 1A tetap modul murni; mode daftar vertikal bukan UI cabang.
  Parser/editor tetap menolak PGN bercabang agar cabang tidak dibuang.
- Tautan eksternal memakai origin tetap dan `rel=noreferrer`; ID partai
  Lichess divalidasi sebelum dipakai sebagai segmen URL. Audit ini tidak
  mengganti kebijakan token opsional di localStorage yang sudah didokumentasikan.

## Yang tidak dibuktikan oleh tes otomatis

- Koneksi langsung/CORS Explorer serta rate limit/autentikasi produksi:
  host tidak diizinkan oleh jaringan lingkungan pengerjaan; fetch diuji mock.
- Perilaku drag/drop, pointer capture, fokus visual, resize/responsivitas,
  izin clipboard asli, dialog download dan encoding gambar di berbagai browser.
- Performa/memori Stockfish WASM nyata pada perangkat pengguna; tes orkestrasi
  memakai engine stub. Tidak ada jaminan bebas race di seluruh implementasi
  browser hanya berdasarkan tes Node/React.
- Berhasil dispatch download tidak membuktikan pengguna menyimpan file ke disk.
- Multi-partai, pencarian FEN dari nama pembukaan, dan UI pohon variasi bukan
  fitur yang diaktifkan oleh audit ini.

## Hasil verifikasi

- Suite terkait (race audit, panel, worker Database, aturan, Info, Lichess):
  84/84 lolos.
- Suite penuh: 1583/1583 lolos (1575 sebelumnya + 8 tes baru).
- Tes audit/panel diulang setelah peninjauan akhir: 60/60 lolos.
- ESLint (0 warning), TypeScript dan production build lolos.
- Tidak ada tombol sengaja disabled yang diaktifkan oleh audit ini.
