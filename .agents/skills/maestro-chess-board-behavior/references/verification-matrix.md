# Verification Matrix — Chessboard Behavior

Dokumen ini melengkapi [SKILL.md](../SKILL.md). Gunakan sebagai checklist pengujian sebelum menyatakan perubahan papan selesai.

## 1. Aturan dan gerakan bidak

| Area | Skenario minimum | Hasil yang diharapkan |
|---|---|---|
| Raja | 8 arah, tepi papan, petak diserang | Hanya tujuan legal tersedia |
| Raja | Raja bersebelahan, pinned/check | Langkah ilegal ditolak |
| Rokade | Pendek/panjang | Raja dan benteng pindah satu langkah |
| Rokade | Tidak punya hak, bidak penghalang | Ditolak |
| Rokade | Raja sedang/ melewati/berakhir di check | Ditolak |
| Menteri | Horizontal, vertikal, diagonal | Jalur legal dihitung benar |
| Menteri | Jalur terhalang, bidak sendiri | Tidak melompati atau menangkap sendiri |
| Benteng | Horizontal/vertikal dan hak rokade | Hasil sesuai rules engine |
| Gajah | Diagonal dan warna petak | Tetap pada warna petak yang sama |
| Kuda | Semua pola L, melompati bidak | Tujuan legal benar |
| Pion | Maju satu/dua | Hanya kondisi yang sah |
| Pion | Capture diagonal | Tidak menangkap lurus |
| Pion | En passant | Target dan pion yang dihapus tepat |
| Pion | En passant membuka check | Ditolak jika raja sendiri terancam |
| Pion | Promotion | Queen, rook, bishop, knight |
| Semua | Check evasion/double check/pin | Hanya langkah legal ditawarkan |
| Posisi | Checkmate/stalemate/draw | Status dibedakan dan tepat |

## 2. Input parity

Jalankan setiap skenario pada setiap input yang didukung:
- click-to-move;
- tap-to-move;
- drag mouse;
- drag touch;
- keyboard-only.

| Skenario | Hasil yang diharapkan |
|---|---|
| Select bidak sendiri | Highlight dan legal destinations tampil sesuai preferensi |
| Select bidak lawan | Tidak mengirim langkah |
| Select bidak sama | Deselect sesuai kontrak |
| Select bidak sendiri lain | Seleksi berpindah |
| Tujuan legal kosong | Satu move committed |
| Tujuan legal berisi lawan | Satu capture committed |
| Tujuan ilegal | Posisi dan riwayat tidak berubah |
| Drop di luar papan | Bidak kembali ke sumber |
| Pointer cancel/lost capture | Gesture dibersihkan; posisi tidak berubah |
| Click setelah drag | Tidak menghasilkan move kedua |
| Input cepat/ganda | Maksimal satu commit |
| Papan disabled | Tidak ada move intent yang diterima |
| Mode berubah saat drag | Gesture dibatalkan dengan aman |
| Resize saat drag | Hit testing tidak memakai koordinat stale |

## 3. Visual indicators

- [ ] Selected square tepat.
- [ ] Legal dots hanya untuk legal move.
- [ ] Capture indicator berbeda dari empty target.
- [ ] Last move menandai source dan destination yang tepat.
- [ ] Castling tidak memberi highlight yang menyesatkan.
- [ ] En passant menandai capture dan tujuan yang benar.
- [ ] Check menandai raja yang benar.
- [ ] Checkmate tidak tertukar dengan check biasa.
- [ ] Keyboard focus terlihat.
- [ ] Hover/drag target tidak menutupi check/focus.
- [ ] Panah tetap melekat pada koordinat logis setelah flip/resize.
- [ ] Annotation tidak menangkap event move.
- [ ] Indikator dibersihkan saat posisi/mode berubah.
- [ ] Tanpa last move pada FEN yang tidak memiliki history.

## 4. Animasi

| Skenario | Pemeriksaan |
|---|---|
| Normal move | Bidak bergerak dari source ke target, tanpa teleportasi |
| Capture | Bidak target hilang satu kali; tidak tertinggal |
| Castling | Raja dan benteng bergerak sinkron |
| En passant | Pion yang ditangkap hilang dari petak yang benar |
| Promotion | Tidak ada frame akhir dengan pion dan bidak promosi duplikat |
| Undo/redo | Final position cocok dengan history |
| Navigate variation | Tidak ada callback animasi lama yang menimpa posisi |
| Rapid input | Tidak ada animasi bertumpuk atau ghost tertinggal |
| Flip during animation | Animasi dibatalkan/ditransformasikan sesuai kontrak |
| Unmount | Listener/timer/animation callback dibersihkan |
| Animation disabled | Hasil akhir tetap benar dan langsung |
| Reduced motion | Motion dikurangi tanpa mengubah hasil |
| Animationend missing | Fallback menyelesaikan state visual |

## 5. Orientation, coordinates and responsive

Uji kedua orientasi:
- [ ] Koordinat a–h dan 1–8 tepat.
- [ ] Pemetaan sudut benar.
- [ ] Click/drag/keyboard menunjuk petak logis yang sama.
- [ ] Panah dan highlight mengikuti flip.
- [ ] Flip tidak mengubah FEN, SAN, side-to-move atau riwayat.
- [ ] Rasio papan tetap 1:1.
- [ ] Tidak ada clipping bidak, menu promosi, atau kontrol.

Viewport minimum yang disarankan:
- mobile portrait: 360×800;
- mobile landscape: 800×360;
- tablet: 768×1024;
- desktop: 1366×768;
- desktop wide: 1920×1080.

Jika viewport target produk berbeda, gunakan ukuran yang ditetapkan proyek dan catat ukuran aktual. Jangan menyatakan browser coverage dari satu viewport.

## 6. Keyboard and accessibility

- [ ] Tab mencapai papan secara logis.
- [ ] Focus visible.
- [ ] Arrow keys menavigasi petak.
- [ ] Enter/Space memilih dan mengonfirmasi.
- [ ] Escape membatalkan seleksi.
- [ ] Escape pada promotion chooser mengikuti kontrak.
- [ ] Fokus dipulihkan setelah move dan dialog.
- [ ] Tidak ada keyboard trap.
- [ ] Tombol/menu di luar papan tidak tertangkap handler papan.
- [ ] Status check/promotion/error dapat diumumkan.
- [ ] Indikator tidak bergantung pada warna saja.
- [ ] Reduced motion dihormati.
- [ ] Zoom/high contrast tidak merusak interaksi.

## 7. Mode-specific tests

### Analysis
- [ ] Move membuat/mengubah variasi sesuai kontrak.
- [ ] Notasi dan papan menunjuk node sama.
- [ ] Engine result stale ditolak.
- [ ] Undo/redo dan navigation sinkron.
- [ ] FEN tanpa history tidak menampilkan last move palsu.

### Puzzle / Training
- [ ] Legal move benar tetapi bukan solusi ditangani sebagai jawaban salah, bukan illegal chess move.
- [ ] Solusi benar memperbarui progression satu kali.
- [ ] Respons lawan berasal dari data solusi dan posisi tetap legal.
- [ ] Reset/retry mengembalikan posisi dan attempt.
- [ ] Side-to-move tetap benar setelah flip/navigation.
- [ ] Hint/feedback tidak membocorkan solusi tanpa izin mode.

### Position Editor
- [ ] Add/remove/reposition piece.
- [ ] Clear/reset.
- [ ] Side to move dan castling rights.
- [ ] En passant field.
- [ ] FEN output.
- [ ] Posisi tidak sah dilaporkan, tidak dinormalisasi diam-diam.

### Live Game (jika ada)
- [ ] Hanya sisi berhak bergerak.
- [ ] Pending move/rejection ditangani.
- [ ] Server acknowledgement mengatur state authoritative.
- [ ] Premove tidak mengubah posisi sebelum dieksekusi.
- [ ] Premove batal jika tidak lagi legal.
- [ ] Clock/reconnect sesuai kontrak.

## 8. State, history and persistence

- [ ] FEN sebelum/sesudah benar.
- [ ] SAN/PGN benar.
- [ ] Castling rights dipulihkan.
- [ ] En passant target dipulihkan.
- [ ] Halfmove/fullmove counters benar.
- [ ] Captured pieces/material benar.
- [ ] Undo/redo special move benar.
- [ ] Tab/route navigation tidak mencampur state dua partai.
- [ ] Mount/unmount tidak meninggalkan listener.
- [ ] Storage failure tidak disamakan dengan data kosong.
- [ ] Tidak ada write per render atau pointer move.

## 9. Cross-board regression

Buat daftar semua consumer papan yang ditemukan di kode dan jalankan minimal smoke test pada setiap consumer:
- [ ] Halaman Analisa.
- [ ] Fitur Teka-Teki/latihan jika memakai renderer bersama.
- [ ] Editor posisi jika tersedia.
- [ ] Fitur lain yang ditemukan saat pencarian consumer.

Jangan centang halaman yang tidak ada atau tidak diuji. Catat route/komponen dan SHA.

## 10. Tooling and evidence

Gunakan tooling yang sudah tersedia:
- unit tests untuk aturan, mapping, state machine dan reducers;
- integration tests untuk komponen, event dan mode policy;
- browser automation yang sudah terpasang untuk pointer/touch/keyboard;
- screenshot/manual visual inspection untuk layout dan animasi;
- accessibility scanner sebagai tambahan, bukan satu-satunya verifikasi.

Jangan menambah Playwright, Cypress, axe, animation library atau dependency lain tanpa persetujuan. Jika browser automation tidak tersedia, nyatakan bahwa interaksi browser nyata belum diverifikasi.

Setiap laporan pengujian mencatat:
- commit SHA;
- file/fitur;
- command atau langkah manual;
- browser/OS/perangkat/viewport bila visual;
- mode, posisi/FEN dan input method;
- hasil expected vs actual;
- pass/fail/not tested;
- keterbatasan.

## 11. Template hasil verifikasi

```text
Fitur/route:
Commit SHA:
Mode:
Viewport/device:
Browser:
Position/FEN:
Input method:

Skenario:
Expected:
Actual:
Status: PASS | FAIL | NOT TESTED
Bukti:
Catatan/keterbatasan:
```

Jangan menggunakan "semua lolos" jika ada skenario not tested. Bedakan tes unit, integration, browser, visual dan manual.

## 12. Kriteria selesai

Perubahan papan selesai hanya jika:
- rules engine dan posisi benar;
- input yang didukung setara;
- indikator benar dan dapat dipahami;
- animasi sinkron dengan state;
- mode policy tidak tercampur;
- orientasi/responsive/keyboard tetap benar;
- seluruh consumer yang terdampak diuji;
- tidak ada perubahan di luar scope;
- hasil dan keterbatasan dilaporkan secara jujur.
