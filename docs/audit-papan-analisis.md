# Audit Papan Analisis

**Pembaruan audit: 12 Desember 2026.** Cakupan meliputi `src/halaman/PapanAnalisis/`, integrasi panel tersembunyi di `Analisa/komponen/areaKerja.jsx`, serta lifecycle papan bersama yang dipakai Papan Analisis. Ditinjau: pemilik state per tab, engine live/anak/report, worker dan fetch Database, callback/identitas query, navigasi/notasi, editor/anotasi, ekspor, suara akhir partai, serta controller pointer/animasi.

Metode: review sumber, pelacakan lifecycle dari komponen ke hook/worker, tes regresi React/Node, suite penuh, lint, typecheck, build produksi, dan pemeriksaan hasil static/Vercel. Ini bukan sertifikasi bahwa tidak mungkin ada bug. Uji browser nyata, profiling heap/WASM, CORS Explorer, dan layanan jaringan eksternal dipisahkan.

## Temuan yang diperbaiki pada audit ini

| Risiko | Temuan | Perbaikan / bukti regresi |
|---|---|---|
| Tinggi (sumber daya) | Workspace mempertahankan panel lama dengan `hidden`, bukan unmount. Hook Database lokal tidak menerima status layar aktif; indeks PGN dan worker dapat bertahan/berjalan di tiap tab workspace tersembunyi. Query Lichess dan pencarian buku juga tidak seluruhnya dibatasi oleh visibilitas layar/subtab. | Status layar/tab Database diteruskan ke hook. Worker lokal melepas handler, diterminasi, dan mengosongkan indeks/data ketika tidak aktif; query Lichess/pembukaan dibatalkan atau dinonaktifkan. Tes memverifikasi berhenti, cegah hasil basi, dan startup kembali. Trade-off: memilih Grandmaster lagi mengunduh/mengindeks ulang. |
| Sedang (sumber daya) | Worker Stockfish kedua untuk penilaian langkah anak tetap memegang instance/WASM setelah panel disembunyikan; posisi akar terminal juga tidak memerlukan worker. | Hook memanggil `tamat()` dan mengosongkan referensi pada penonaktifan/posisi tanpa langkah. Tes memakai engine palsu untuk memverifikasi terminasi saat layar tersembunyi, aktivasi kembali, dan posisi terminal. |
| Sedang (pemulihan) | Jika worker engine bersama gagal setelah izin papan aktif, klik berikutnya hanya mencabut izin; pengguna harus menekan lagi untuk meminta startup ulang. | Toggle mengikuti kesiapan aktual worker provider. Klik saat status gagal mencoba ulang; penolakan promise dan throw sinkron ditangani. Tes regresi memastikan klik kedua benar-benar memanggil startup lagi, tanpa mematikan worker milik Report. |
| Sedang (pemulihan) | Galat impor/kegagalan worker Database lokal hanya menampilkan status, tanpa aksi coba ulang setara dengan sumber Lichess. | Hook mengekspos `cobaUlang`; UI lokal menyediakan tombol retry, menghentikan worker gagal, dan memulai impor baru. Tes mencakup UI dan pergantian worker. |
| Sedang (listener) | Papan yang tersembunyi tetap terpasang, sehingga listener pointer/klik pada `document` dapat tertahan untuk setiap papan workspace yang tidak aktif. Drag/hover sementara juga perlu dibersihkan saat layar dikunci. | Papan Analisis mengunci papan ketika layar tidak aktif. Controller membatalkan gesture, membersihkan hover/indikator sementara, dan melepas listener global sampai aktif lagi. Tes menghitung transisi listener aktif → terkunci → aktif; suite Teka-Teki penuh juga lulus. |
| Rendah (memori) | Set penanda suara akhir partai memakai kunci per game/posisi dan hanya bertambah sepanjang umur instance, termasuk setelah impor game baru. | Set dikosongkan saat identitas game berubah dan dibatasi maksimal 64 entri per game. |
| Rendah (kepemilikan tab) | Peta PGN hasil Database dan peta panel yang dipertahankan per tab memiliki pemilik berbeda; pembersihan PGN sebelumnya berada di jalur tutup-tab, bukan helper pelepasan bersama. | Pembersihan PGN dipusatkan di `lepaskanTab`, bersama pembersihan panel, agar seluruh jalur penghapusan satu tab melepaskan referensi. Tidak ditemukan bukti bahwa jalur tutup-tab yang ada sebelumnya melewatkan `delete`; ini penguatan kepemilikan, bukan klaim kebocoran reproduksi. |
| Rendah (dokumentasi) | README Papan Analisis menyatakan Database belum aktif di bagian awal, tetapi menyebutnya terhubung di bagian berikutnya. | Klaim awal diselaraskan dengan integrasi Database saat ini; perilaku pelepasan dan pemuatan ulang indeks lokal juga dijelaskan. |

Temuan dari audit terdahulu tetap tercakup: hasil engine/Database basi, pagination dan pembukaan partai, penanganan kegagalan report/ekspor, reset/editor FEN, penghapusan tautan anotasi, serta cleanup timer pesan. Tes terkait tersebar di `tests/papan-audit-race.test.mjs`, `tests/papan-analisis.test.mjs`, `tests/penilaian-anak.test.mjs`, `tests/papan-interaksi-bersama.test.mjs`, dan `tests/teka-teki-layar.test.mjs`.

## Batas yang dipertahankan

- Analisis live menggunakan worker bersama `MesinProvider`; worker anak dan Report tetap terpisah agar pencarian tidak saling menghentikan.
- Hash tetap dibatasi 16–128 MB dan thread Stockfish Lite dikunci 1. Log dan model pohon variasi tetap belum terintegrasi ke UI.
- Database Grandmaster, buku pembukaan lokal, dan sumber Lichess/Masters tetap memakai jalur masing-masing. Token opsional hanya disimpan di `localStorage` browser dan dikirim ke host Explorer.
- Notasi, editor, aturan chess.js, komentar/NAG, impor/ekspor PGN/FEN, dan perilaku papan tetap dijaga melalui tes regresi yang ada.

## Yang tidak dibuktikan oleh tes otomatis

- Heap browser dan memori WASM nyata belum diprofilkan. Tes lifecycle memastikan `terminate()`/`tamat()` dipanggil pada jalur tertentu, bukan mengukur pelepasan memori browser secara empiris.
- Pointer capture, hit testing, fokus visual, resize, dialog unduhan, izin clipboard, dan animasi belum diuji lintas browser/perangkat. TestRenderer memakai DOM/event tiruan.
- Koneksi langsung/CORS Explorer, rate limit/autentikasi produksi, serta pemulihan jaringan nyata tidak diuji; fetch memakai mock.
- Keandalan worker Stockfish/WASM nyata pada perangkat pengguna tidak dibuktikan oleh engine stub atau build produksi.
- Tes tidak membuktikan bahwa pengguna berhasil menyimpan file setelah browser menerima dispatch unduhan.

## Hasil verifikasi terkini

- `npm test`: **1.650/1.650** lulus.
- `npm run lint`: lulus tanpa warning.
- `npm run typecheck`: lulus.
- `npm run build`: lulus; static export menghasilkan 89 file dan direktori aset Next.js.
- `npm run test:build` dan `npm run test:vercel`: lulus.
- `git diff --check`: lulus.
