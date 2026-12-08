# Audit baseline Unified Board Core — Tahap 0

Status: **audit saja, menunggu persetujuan baseline**. Belum ada kontrak atau implementasi board core baru, dan belum ada klaim bahwa perilaku seluruh consumer sudah identik.

## Cakupan dan versi bukti

- Baseline PRD: `origin/main` pada saat fetch, `f6882b16b9f46a453bbd29f90061c7097aa481b6`. Papan Teka-Teki, board Report Analisa, dialog promosi bersama dan animasi Teka-Teki ada di baseline tersebut; `src/halaman/PapanAnalisis/PapanAnalisis.jsx` belum ada di sana.
- Audit implementasi dan pengujian di bawah mengacu pada branch `arena/e1c8f3e0-maestro-chess`, HEAD sebelum audit `7b9ff61a8888ebabec5f0ad50c39576ba8af7eb1`, **ditambah perubahan lokal belum dikomit**. Ini bukan pernyataan bahwa fitur branch sudah ada pada baseline main. Branch memiliki 14 commit yang tidak ada di main dan main memiliki satu commit yang tidak ada di HEAD (`git rev-list --left-right --count origin/main...HEAD`: `1 14`).
- Working tree juga memuat pekerjaan Maia serta akurasi/ACPL Papan Analisis yang belum dikomit. Khususnya `PapanAnalisis.jsx`, README dan sebagian tesnya telah berubah; hasil tes mencakup seluruh perubahan lokal itu, bukan hanya HEAD bersih. Perubahan tersebut bukan bagian audit ini dan harus dipertahankan.
- PR aktif pada branch adalah [#45](https://github.com/Delta-Polder-Indonesia/Maestro-Chess/pull/45), judul **Tambahkan tata letak Papan Analisis**, base `main`, terbuka. Ini berbeda dari nama PR `ruang kerja` dalam PRD; jangan membuat PR duplikat atau mengganti judul tanpa keputusan pengguna.
- Dibaca: `AGENTS.md`, README root dan README fitur terkait, skill identitas Git, struktur modular, perilaku papan, audit/review dan tab kerja; `DESIGN.md` tidak ditemukan. Pencarian mencakup pemanggil papan, komponen chess, geometri, suara, promosi dan tes.

## Peta consumer dan tanggung jawab

| Consumer | Jalur aktual dan API penting | Tanggung jawab yang harus tetap di consumer |
|---|---|---|
| Teka-Teki | `src/halaman/TekaTeki/TekaTeki.jsx:283` → `papan/papanTekaTeki.jsx:165` → `papanInteraktif.jsx` | sesi, soal, validasi jawaban, petunjuk, status, giliran otomatis dan waktu. Langkah ilegal ditolak oleh wrapper; langkah legal tetapi salah solusi tetap masuk ke sesi dan diberi konsekuensi/animasi sendiri. |
| Papan Analisis | `src/halaman/PapanAnalisis/PapanAnalisis.jsx:151` → `PapanTekaTeki` yang sama | riwayat/cabang, navigasi, analisis engine, anotasi dan keputusan memainkan langkah (`jalan`, sekitar baris 108); bukan tanggung jawab core. |
| Editor posisi | `PapanAnalisis.jsx:151–152` memakai prop `editor` pada `PapanTekaTeki`; aturan draft di `PapanAnalisis/logika/editorPosisi.js` | meletakkan/memindah bidak pada draft yang boleh sementara invalid, lalu memvalidasi FEN saat selesai. Jangan menerapkan legalitas langkah biasa pada operasi editor. |
| Report Analisa | `src/halaman/Analisa/komponen/game/game.jsx:428` → `board.jsx:244` | data report, rating/highlight analisis, navigasi dan aksi analisis tetap di game/fitur; board ini memiliki controller dan renderer sendiri. |

Pemakaian `PieceSVG` juga ada pada dialog promosi, preview pengaturan dan panel editor; `ChessPiece` digunakan material tertangkap. `Arrow` bersama dipakai Report Analisa dan preview pengaturan. Ini bukan consumer papan penuh dan tidak boleh dihapus saat migrasi hanya karena papan sudah diganti.

## Kondisi saat ini dan duplikasi

1. **Rendering dan input:** `papanInteraktif.jsx` menggambar petak, bidak, koordinat, overlay dan panah; mengelola pointer capture, gesture, keyboard, animasi dan cleanup. Report `board.jsx` memiliki `Piece`, gesture mouse/touch, fokus keyboard, petak dan animasi tersendiri (`:24`, `:80–233`, `:448–609`). Keduanya menggunakan `PieceSVG`, tetapi bukan satu jalur rendering/controller papan. Tidak cukup memindahkan satu komponen untuk menyatukan perilaku.
2. **Legalitas dan intent:** `papanTekaTeki.jsx:52–105` membuat `Chess(fen)`, mencari langkah legal dan mengirim `onLangkah({from,to,promotion?})`; editor langsung memanggil `onPindah`/`onLetak`. Report memiliki jalur `jalankanLangkah` sendiri (`board.jsx:448`) dan state/API report. Format intent dan hasil/cancellation lintas consumer belum merupakan kontrak bersama.
3. **Geometri:** `TekaTeki/papan/geometriPapan.js` mengekspor `daftarPetak`, `pusatPetak`, geometri panah dan warna; `animasiBidak.js` juga memiliki `posisiLayar` dan konversi geseran. Report memakai `game/util/adaptSquare.js`, `getSquareId.js`, `castleRookSquares.js`, `flipBoard.js` dan hit-test sendiri (`board.jsx:427`). Konversi orientasi, piksel/petak dan rokade tersebar; perlu uji round-trip dan tepi batas sebelum konsolidasi.
4. **Animasi:** jalur Teka-Teki menggunakan `animasiBidak.js` (`geseranDariFen`, `geseranDenganAsalEksplisit`, `geseranPiksel`, `durasiGeser`) dan lifecycle di `papanInteraktif.jsx:253–345`. Report mengelola animasi sendiri (`board.jsx:505`), bahkan mengimpor `GESER_ISEPIC` dari fitur Teka-Teki (`board.jsx:18`). Navigasi maju/mundur, pembatalan FEN/orientasi, en passant, rokade, promosi, reduced motion dan urutan suara perlu karakterisasi per consumer.
5. **Promosi:** UI pilihan sudah bersama di `src/components/chess/DialogPromosi.jsx`; wrapper Teka-Teki dan `Analisa/komponen/game/komponen/Coronation.jsx` mengadaptasi integrasi. Preview visual dan status sementara tetap dikelola masing-masing controller. Mempertahankan focus trap, Escape, pemulihan fokus, pembatalan pada FEN baru dan tidak mengirim langkah lama adalah syarat migrasi.
6. **Suara:** klasifikasi dan playback bersama di `src/lib/suara.js:367–387`; Teka-Teki memicu langkah di `logika/suaraOtomatis.js`, ilegal di wrapper, Papan Analisis memicu langkah sukses di `PapanAnalisis.jsx:113`, Report mengklasifikasikan kejadian di `board.jsx:322–374`. Pemilik event dan deduplikasi belum disatukan; sentralisasi playback tanpa mengatur kepemilikan dapat menggandakan suara, terutama langkah otomatis/animasi dan ilegal.
7. **Overlay dan konfigurasi:** petunjuk/salah/skak/seleksi/tanda di `papanInteraktif.jsx:68–89`; Report punya highlight rating dan panahnya sendiri (`board.jsx:317–318, 761–765`). Pengaturan seperti legal moves, animasi, auto-promote, koordinat dan hapus panah harus dipetakan tanpa menyeragamkan semantik bisnis atau mengganti tampilan yang sudah ada. `useUkuranPapan.js` sudah bersama untuk Teka-Teki dan Papan Analisis.

## Matriks karakterisasi dan celah

| Area | Bukti tes saat ini | Celah sebelum dinyatakan seragam |
|---|---|---|
| Geometri/orientasi | `teka-teki-tahap3-arsitektur.test.mjs` MC-TT-011; `analisa-p2-board.test.mjs` 64 petak/warna dua orientasi; `analisa-flip-board.test.mjs` | kontrak bersama round-trip setiap petak, batas pointer dan resize/orientasi untuk semua consumer belum terbukti. |
| Klik, seret, sentuh, keyboard, batal | `teka-teki-layar.test.mjs` kasus klik, seret, touch tap/synthetic click; `analisa-p2-board.test.mjs` keyboard, touch drag, pointer cancellation/unmount | tes lintas consumer dengan urutan gesture identik, cancel/lost capture, pergantian posisi dan browser/perangkat nyata masih dibutuhkan. Tes unit/mock bukan bukti pengalaman sentuh nyata. |
| Legal/ilegal/editor | `teka-teki-layar.test.mjs` ilegal tidak dikirim, sorotan jawaban salah; `papan-analisis.test.mjs` langkah chess.js dan draft editor | matriks intent ilegal vs legal-salah-solusi, draft invalid, FEN berganti dan callback tepat sekali di semua adapter. |
| Promosi | `teka-teki-layar.test.mjs` pilihan, preview, fokus, Escape dan FEN baru; `analisa-p2-board.test.mjs` keyboard, preview, FEN baru | karakterisasi semua warna/orientasi, capture, auto-promote dan cancel pada semua consumer di browser nyata. |
| Animasi/langkah khusus | `teka-teki-layar.test.mjs` animasi 1–14 termasuk en passant, rokade, promosi, pergantian soal/orientasi; `analisa-p2-board.test.mjs` koordinat rokade; `teka-teki-tahap2-p2.test.mjs` reduced motion | paritas maju/mundur Report dan Papan Analisis, pembatalan/unmount dan gerak reduksi lintas jalur perlu tes terarah serta visual nyata. |
| Highlight/panah | `teka-teki-layar.test.mjs` warna modifier, tanda, langkah aktual dan riwayat; tes geometri panah | urutan overlay, rating dan opsi masing-masing consumer serta visual sebelum/sesudah migrasi. |
| Audio | `suara-regresi.test.mjs` prioritas, aset, mute dan langkah khusus; `teka-teki-layar.test.mjs` suara otomatis dan ilegal sekali | event tepat sekali untuk seluruh consumer, cancel, navigasi dan suara aktual di browser; jangan menyimpulkan cakupan dari nama tes saja. |
| Ukuran/editor | `ukuran-papan-bersama.test.mjs`; `papan-analisis.test.mjs` draft, validasi dan layout | resize/scroll nyata, orientasi dan interaksi editor mouse/touch/keyboard dengan draft invalid. |

Daftar juga diperiksa melalui pencarian `tests/analisa-sesi-board-{batas,karakterisasi}.test.mjs`, `tests/analisa-keamanan-bidak-*.test.mjs`, `tests/analisa-set-bidak.test.mjs`, `tests/database-papan.test.mjs` dan tes Teka-Teki terkait. Sebagian menguji state, keamanan atau logika database, bukan renderer; jangan memperlakukan semua tes bernama papan sebagai pengujian interaksi browser.

## Rencana setelah persetujuan

1. Bekukan karakterisasi dan definisikan kontrak terkontrol posisi/orientasi, intent langkah/editor, hasil legal/ilegal, promosi dan pembatalan, event suara serta pemiliknya. Buat fungsi geometri murni dengan tes 64 petak, tepi dan orientasi; adapter sementara mempertahankan API lama.
2. Ekstrak rendering bersama secara bertahap, menjaga tema, ukuran, overlay, a11y dan jalur preview non-board. Bandingkan snapshot/visual dan opsi untuk setiap consumer.
3. Satukan input click/drag/touch/keyboard dan cleanup dengan tes gesture/cancellation, tanpa menggabungkan kebijakan editor atau penilaian soal.
4. Satukan model movement/animasi dan klasifikasi event dengan chess.js sebagai otoritas legalitas; uji kasus khusus, perubahan posisi, navigasi, reduced motion dan suara tepat sekali.
5. Migrasikan satu consumer per langkah dengan adapter, verifikasi regresi dan browser nyata sebelum berikutnya. Baru bersihkan kode lama setelah pencarian impor dan bukti bahwa semua consumer/preview telah bermigrasi. Tidak menyentuh engine, database, akun atau tampilan di luar cakupan.

Setiap tahap selanjutnya harus melaporkan API/tanggung jawab, file, tes/lint/typecheck/build, regresi dan risiko, serta status commit/PR. Jika perilaku berbeda tetapi disengaja, keputusan eksplisit diperlukan sebelum menyatukannya.

## Verifikasi Tahap 0

Pada working tree gabungan di atas: `npm test` **1457/1457 lulus**; `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:build`, `npm run test:vercel` dan `git diff --check` lulus. Build menghasilkan static export; output build bukan deliverable audit. Tidak ada pengujian browser baru untuk audit ini: visual, sentuh nyata, keyboard, audio dan lintas consumer tetap wajib sebelum penerimaan akhir. Tidak ada refactor atau perubahan perilaku papan pada Tahap 0.

## Tahap 6 — audit dan pembersihan

Bagian di atas adalah baseline Tahap 0, bukan daftar impor saat ini. Pencarian `rg` di `src`, `tests`, dan `scripts` untuk nama adapter, ekspor fasad, consumer serta impor silang menunjukkan:

| Elemen | Bukti sebelum pembersihan dan keputusan |
|---|---|
| `animasiBidak.js` | `useSesiTekaTeki.js` dan `papanTekaTeki.jsx` memakai re-export gerak; dialihkan langsung ke core. Tes `teka-teki-tahap2-p2` dan `papan-geometri-bersama` masih mengimpor adapter, maka file dan kontrak kompatibilitas dipertahankan. |
| `geometriPapan.js` | `papanInteraktif.jsx` memakai daftar petak, warna dan kontras; tes memakai ekspor geometri kompatibilitas. Konstanta `FILE` tidak memiliki referensi selain definisi (pencarian `\bFILE\b`); hanya konstanta itu dihapus. |
| `dialogPromosi.jsx`, `useUkuranPapan.js` fitur | Dipakai masing-masing oleh `papanTekaTeki.jsx` dan `TekaTeki.jsx`; tetap dipertahankan. Wrapper promosi menyediakan i18n. |
| `getSquareId.js`, `isEven.js` Report | Tidak ditemukan consumer produksi selain ekspor barrel, tetapi tes langsung dan mock barrel masih bergantung padanya; kontrak input lama juga diuji. Dipertahankan, bukan dianggap aman dihapus. |
| Impor silang | Papan Analisis masih memakai `PapanTekaTeki` dan `evaluation.jsx` Analisa; adapter papan masih dibutuhkan untuk integrasi dan perilaku berbeda. Tidak dipindahkan hanya demi menghilangkan impor silang. |
| Mock usang | Beberapa tes Report masih memetakan path animasi Teka-Teki walaupun Report memakai core; dihapus. Mock path animasi pada tes sesi/wrapper dipindahkan ke dependensi core yang sudah tersedia pada harness. |

Core dan komponen visual diperiksa melalui fasad, pemanggil, tes dan pencarian nama ekspor. Perbedaan overlay, input, playback, editor dan kebijakan sesi tetap milik fitur. Tidak ada penghapusan file adapter; tes batas dependensi ditambahkan untuk mencegah ketergantungan core ke fitur/suara serta kembalinya impor adapter animasi pada dua consumer yang dimigrasi.

Verifikasi Tahap 6 pada working tree gabungan (termasuk perubahan Maia dan akurasi yang belum dikomit): `npm test` **1485/1485**, lint, typecheck, build, `test:build` (88 file), `test:vercel` dan `git diff --check` lulus. Chromium headless terhadap static export: drag e2–e4 pada Analisis dan Report, solusi Teka-Teki, serta editor desktop 1366 dan mobile viewport 390 (draft invalid, giliran, rokade, FEN en passant dan pemindahan) lulus tanpa pageerror. Ini bukan uji perangkat sentuh fisik, pembandingan visual menyeluruh, suara aktual, aksesibilitas keyboard lengkap, penyimpanan nyata atau lintas tab; langkah khusus/promosi dan pembatalan gesture juga belum diuji browser dalam tahap ini. Tidak ditemukan regresi dalam cakupan yang diuji.
