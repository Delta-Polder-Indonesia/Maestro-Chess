# Standar Audit Perilaku Papan Catur dan Konsistensi Audio

**Skill:** `maestro-chess-board-behavior`

**Tujuan:** memastikan seluruh implementasi papan catur dalam aplikasi memiliki perilaku permainan dan audio yang konsisten, dapat diuji, serta memiliki pengecualian yang terdokumentasi.

Dokumen ini melengkapi [SKILL.md](../SKILL.md). Pengecualian yang disetujui dicatat di [README.md](../README.md).

---

## 1. Tujuan dan prinsip kerja

Skill ini digunakan untuk mengaudit, membandingkan, dan bila secara eksplisit diminta memperbaiki perilaku papan catur pada seluruh aplikasi.

Prinsip wajib:

1. **Satu peristiwa catur, satu standar perilaku.** Peristiwa permainan yang sama harus menghasilkan perilaku yang sama pada seluruh papan yang mendukungnya.
2. **Tidak boleh ada ketimpangan tanpa alasan.** Jika Papan A memiliki perilaku tertentu sedangkan Papan B tidak, kondisi tersebut harus dianggap sebagai temuan sampai terbukti sebagai pengecualian yang disengaja.
3. **Kesetaraan perilaku, bukan keseragaman tampilan.** Papan boleh berbeda dalam tata letak, tema, kontrol, atau konteks penggunaan. Perbedaan visual tidak membenarkan hilangnya perilaku inti permainan.
4. **Jangan mengarang fitur.** Audit berdasarkan kode, konfigurasi, dokumentasi, dan perilaku yang benar-benar ditemukan di repository.
5. **Jangan memperluas ruang lingkup.** Jangan mengubah fitur, desain, arsitektur, atau file lain yang tidak diperlukan untuk permintaan.
6. **Perbaikan harus dapat diverifikasi.** Setiap temuan menyertakan bukti lokasi kode, dampak, langkah reproduksi, dan hasil pengujian.
7. **Pengecualian harus terdokumentasi.** Perilaku yang memang tidak diperlukan pada papan tertentu wajib dijelaskan dalam `README.md` di folder skill ini.

## 2. Persiapan sebelum audit

Sebelum melakukan perubahan:

1. Baca dokumentasi repository yang relevan, minimal:
   - `README.md` root repository.
   - `AGENTS.md`, jika tersedia.
   - Instruksi dalam `.agents/` dan skill terkait.
   - `DESIGN.md` atau pedoman desain, jika tersedia.
   - Dokumentasi dan pengujian yang berkaitan dengan papan catur/audio.
2. Periksa status Git, branch aktif, perubahan lokal, dan commit dasar. Jangan menimpa atau membuang perubahan pengguna.
3. Inventarisasi semua halaman, komponen, mode, dan implementasi papan catur.
4. Telusuri sumber event permainan, pengelola state posisi, sistem audio, pengaturan mute/volume, serta jalur input pemain dan lawan.
5. Catat bagian yang belum dapat diperiksa. Jangan menyatakan audit lengkap jika masih ada implementasi yang belum terinventarisasi.

Jika repository tidak dapat diakses atau dokumentasi/file penting tidak tersedia, laporkan keterbatasannya dan minta akses yang diperlukan. Jangan mengasumsikan struktur repository.

## 3. Katalog perilaku suara

Gunakan katalog berikut sebagai baseline audit. Nama berkas suara dan nama event aktual mengikuti konvensi proyek; jangan mengganti nama atau menambah aset tanpa kebutuhan yang terbukti.

| ID | Peristiwa | Perilaku yang diharapkan | Catatan audit |
|---|---|---|---|
| SND-01 | Langkah pemain sendiri | Suara langkah (`move`) | Dipicu satu kali untuk langkah legal yang benar-benar diterapkan |
| SND-02 | Langkah lawan | Suara langkah (`move`) | Berlaku untuk langkah lawan yang diterima/diproses pada papan |
| SND-03 | Menangkap bidak | Suara tangkapan (`capture`) | Menggantikan suara langkah biasa, kecuali desain audio proyek secara eksplisit mengatur layering |
| SND-04 | Rokade | Suara langkah/rokade sesuai standar audio proyek | Harus konsisten untuk rokade pendek dan panjang |
| SND-05 | Raja terkena skak | Suara skak (`check`) | Dipicu ketika posisi baru menyebabkan raja berada dalam skak |
| SND-06 | Langkah ilegal | Suara ilegal (`illegal`) | Hanya jika interaksi memang menghasilkan percobaan langkah ilegal dan proyek menyediakan umpan balik audio |
| SND-07 | Permainan dimulai | Suara mulai (`game-start`) | Satu kali ketika permainan benar-benar memasuki status berjalan |
| SND-08 | Skakmat | Suara skakmat (`checkmate`) | Tidak boleh tertukar dengan suara skak biasa |
| SND-09 | Pemain menang | Suara kemenangan (`victory`) | Mengikuti hasil akhir yang telah ditetapkan sistem permainan |
| SND-10 | Pemain kalah | Suara kekalahan (`defeat`) | Mengikuti perspektif pemain pada papan tersebut |
| SND-11 | Remis | Suara remis (`draw`) | Untuk semua hasil remis yang didukung |
| SND-12 | Permainan berakhir | Suara akhir (`game-end`) bila memang menjadi bagian desain audio | Jangan memutar suara akhir dua kali bersama suara hasil akhir tanpa keputusan desain yang terdokumentasi |
| SND-13 | Promosi pion | Suara promosi (`promotion`) | Dipicu setelah promosi sah diterapkan; periksa interaksi pemilihan bidak promosi |
| SND-14 | En passant | Suara tangkapan (`capture`) | Diklasifikasikan sebagai tangkapan, bukan langkah biasa |
| SND-15 | Penawaran remis | Umpan balik penawaran bila tersedia | Bukan suara hasil remis |
| SND-16 | Remis diterima | Umpan balik penerimaan/hasil remis | Tidak boleh terpicu hanya karena penawaran dikirim |
| SND-17 | Waktu habis | Suara hasil waktu habis bila tersedia | Pastikan hasil permainan ditetapkan sebelum suara hasil dipicu |
| SND-18 | Peringatan jam | Suara peringatan bila tersedia | Periksa ambang waktu dan pencegahan pemutaran berulang |
| SND-19 | Undo/redo atau navigasi riwayat | Sesuai kebijakan produk | Jangan menyamakan navigasi riwayat dengan langkah baru tanpa alasan |
| SND-20 | Memulai ulang permainan | Sesuai kebijakan produk | Jangan memicu suara mulai berulang akibat render ulang |

### 3.1 Aturan pemicu suara

- Suara harus terikat pada **transisi state/peristiwa permainan yang sah**, bukan sekadar render komponen atau perubahan state UI yang tidak relevan.
- Satu peristiwa tidak boleh menghasilkan suara ganda akibat listener terpasang berulang, render ulang, sinkronisasi jaringan, atau pemrosesan event yang sama.
- Langkah yang ditolak tidak boleh memicu suara langkah legal.
- Untuk langkah yang menghasilkan tangkapan, klasifikasi `capture` harus konsisten di seluruh papan.
- Skakmat adalah hasil terminal yang berbeda dari skak biasa. Hindari pemutaran dua suara yang saling bertentangan kecuali memang ditetapkan oleh desain audio.
- Suara langkah lawan harus dipicu ketika langkah lawan benar-benar diterapkan pada papan, bukan ketika pesan jaringan belum tervalidasi.
- Kegagalan memuat aset audio tidak boleh merusak fungsi permainan.
- Pengaturan mute, volume, preferensi pengguna, dan kebijakan autoplay browser harus dihormati secara konsisten.
- Audio tidak boleh menjadi sumber kebenaran status permainan. Status permainan berasal dari aturan dan state permainan.

### 3.2 Pembedaan event yang wajib diperiksa

Audit harus membedakan setidaknya:

- `move` dan `capture`.
- `check` dan `checkmate`.
- `draw-offer` dan `draw-accepted`.
- `game-start` dan `game-resume`.
- `game-end` dan suara hasil (`victory`, `defeat`, `draw`).
- Langkah legal yang diterapkan dan percobaan langkah ilegal.
- Langkah baru dan navigasi ke posisi lama melalui riwayat.

Jangan memaksakan nama event di atas ke kode jika proyek menggunakan kontrak event berbeda. Petakan nama aktual ke makna yang sama dan dokumentasikan pemetaannya.

## 4. Standar kesetaraan seluruh papan

Setiap implementasi papan harus dibandingkan menggunakan matriks yang sama.

### 4.1 Cakupan pemeriksaan

Periksa perilaku berikut jika relevan dengan fitur papan:

- Gerakan legal seluruh jenis bidak.
- Validasi langkah ilegal.
- Giliran putih/hitam dan pergantian giliran.
- Tangkapan biasa.
- Rokade pendek dan panjang.
- En passant.
- Promosi pion ke pilihan bidak yang didukung.
- Skak, skakmat, dan stalemate.
- Kondisi remis yang didukung aturan permainan.
- Deteksi kemenangan/kekalahan.
- Jam catur, timeout, dan sinkronisasi waktu jika tersedia.
- Sinkronisasi langkah lawan pada mode online/multiplayer.
- Status koneksi, reconnect, dan pemulihan state jika tersedia.
- Riwayat langkah, undo/redo, replay, FEN, dan PGN jika didukung.
- Suara, mute, volume, serta kegagalan pemuatan audio.
- Input mouse, sentuh, drag-and-drop, klik asal-tujuan, keyboard, atau input lain yang benar-benar didukung.
- Rotasi/flip papan dan orientasi warna.
- Perilaku saat permainan dimulai, dijeda, dilanjutkan, diakhiri, atau dimulai ulang.

Jangan menandai fitur yang memang tidak didukung produk sebagai kerusakan. Catat status dukungannya dan alasan berdasarkan bukti.

### 4.2 Matriks konsistensi

Buat tabel perbandingan untuk semua papan yang ditemukan. Contoh format:

| Perilaku | Papan A | Papan B | Papan C | Status | Bukti/temuan |
|---|---|---|---|---|---|
| Suara langkah sendiri | Ada | Ada | Ada | Konsisten | Referensi file/baris |
| Suara langkah lawan | Ada | Tidak ada | Ada | Tidak konsisten | Referensi file/baris |
| Suara capture | Ada | Ada | Tidak ada | Tidak konsisten | Referensi file/baris |
| Suara rokade | Ada | Ada | Tidak diperlukan | Perlu justifikasi | README pengecualian |
| Skakmat | Ada | Ada | Ada | Konsisten | Referensi file/baris |

Gunakan status yang jelas:

- **Konsisten** — perilaku tersedia dan bekerja sama pada semua papan yang relevan.
- **Tidak konsisten** — implementasi berbeda tanpa pengecualian yang sah.
- **Pengecualian terdokumentasi** — perbedaan disengaja, dibenarkan, dan tercatat.
- **Tidak didukung** — produk memang tidak menyediakan fitur tersebut; alasannya harus jelas.
- **Belum diverifikasi** — bukti belum cukup; tidak boleh dianggap lulus.

## 5. Kebijakan pengecualian

Pengecualian hanya dapat diterima bila kebutuhan produk atau konteks teknis memang membuat perilaku tersebut tidak relevan atau tidak mungkin digunakan.

Contoh alasan yang mungkin sah (harus dibuktikan pada proyek):

- Papan hanya menampilkan diagram statis dan tidak menerima input langkah.
- Mode analisis memutar ulang posisi historis sehingga tidak memperlakukan navigasi sebagai langkah permainan baru.
- Papan latihan tertentu sengaja menonaktifkan audio berdasarkan kebutuhan aksesibilitas atau desain produk.
- Mode penonton tidak menyediakan kontrol permainan untuk mengirim langkah.

Alasan yang **tidak cukup**:

- "Belum sempat dibuat."
- "Komponen ini berbeda."
- "Tidak ada yang mengeluh."
- "Lebih mudah dibiarkan."
- "Kode lama memang begitu."

Setiap pengecualian wajib ditulis dalam `README.md` folder skill dengan format:

| Papan/fitur | Perilaku yang dikecualikan | Alasan | Dampak pengguna | Bukti kode | Tanggal/versi tinjauan |
|---|---|---|---|---|---|
| Nama papan | Nama perilaku | Alasan spesifik dan terverifikasi | Dampak yang jelas | Path dan simbol terkait | Tanggal/commit |

Jika alasan tidak dapat dibuktikan, tandai sebagai **belum dibenarkan**, bukan pengecualian yang diterima.

## 6. Prosedur audit

### Tahap A — Inventarisasi

1. Cari semua halaman dan komponen papan catur.
2. Catat nama papan, rute/halaman, konteks penggunaan, mode permainan, dan sumber komponen.
3. Identifikasi komponen bersama dan implementasi khusus.
4. Telusuri sistem aturan catur, pengelola state, event bus/callback, sistem jaringan, jam, dan audio.
5. Catat semua titik masuk langkah dari pemain, lawan, bot, replay, dan sinkronisasi server.

**Keluaran:** daftar inventaris papan dan peta aliran event.

### Tahap B — Pemetaan event dan audio

1. Temukan definisi event aktual.
2. Petakan setiap event ke katalog pada bagian 3.
3. Temukan sumber aset audio dan mekanisme pemutarannya.
4. Periksa pengaturan mute/volume serta fallback jika audio gagal.
5. Periksa listener, cleanup, deduplikasi, dan kemungkinan event ganda.
6. Pastikan event berasal dari transisi permainan yang tervalidasi.

**Keluaran:** tabel event-to-sound dan daftar celah implementasi.

### Tahap C — Perbandingan lintas papan

1. Terapkan skenario uji yang sama pada setiap papan yang mendukung skenario tersebut.
2. Bandingkan hasil aturan, state, umpan balik visual, audio, dan status terminal.
3. Isi matriks konsistensi.
4. Tandai semua perbedaan yang belum memiliki justifikasi.
5. Jangan menganggap kemiripan nama komponen sebagai bukti kesamaan perilaku.

**Keluaran:** matriks konsistensi dan daftar temuan.

### Tahap D — Pengujian

Gunakan pengujian otomatis jika tersedia dan pengujian manual terarah bila interaksi browser/perangkat diperlukan.

Skenario minimum:

- Langkah legal oleh pemain putih dan hitam.
- Langkah lawan yang masuk melalui mekanisme sinkronisasi.
- Tangkapan biasa.
- Rokade pendek dan panjang.
- En passant.
- Promosi pion untuk setiap pilihan yang didukung.
- Langkah yang menyebabkan skak.
- Skakmat.
- Stalemate.
- Remis berdasarkan kondisi yang didukung.
- Langkah ilegal, termasuk langkah yang membuat raja sendiri terkena skak.
- Permainan mulai, jeda, lanjut, restart, dan end.
- Timeout dan hasil permainan terkait.
- Mute aktif/nonaktif dan volume minimum/maksimum.
- Aset audio gagal dimuat.
- Event yang sama diterima lebih dari sekali.
- Render ulang atau mount/unmount komponen.
- Input mouse dan sentuh jika keduanya didukung.
- Navigasi riwayat/replay agar tidak menghasilkan suara langkah baru secara keliru.

Untuk setiap skenario, catat:

- Papan dan mode.
- Kondisi awal.
- Aksi.
- Hasil state/aturan yang diharapkan.
- Suara yang diharapkan.
- Jumlah pemutaran yang diharapkan.
- Hasil aktual.
- Bukti pengujian.

### Tahap E — Perbaikan (hanya jika diminta)

1. Prioritaskan akar masalah bersama jika beberapa papan memakai alur event yang sama.
2. Hindari menambahkan pemutar audio terpisah pada setiap papan bila proyek sudah memiliki layanan audio bersama yang sesuai.
3. Jangan melakukan refactor besar hanya demi keseragaman jika perubahan kecil dapat memperbaiki ketidakkonsistenan.
4. Pertahankan API, perilaku, dan fitur yang tidak termasuk ruang lingkup.
5. Tambahkan atau perbarui tes regresi untuk setiap perbaikan.
6. Perbarui dokumentasi pengecualian jika keputusan perilaku berubah.
7. Jalankan tes, lint, typecheck, dan build yang relevan sesuai skrip proyek.
8. Laporkan hasil yang benar-benar dijalankan. Jangan mengklaim lulus untuk tes yang tidak dijalankan.

## 7. Kriteria penerimaan

Audit dinyatakan selesai hanya jika:

- Seluruh papan yang relevan telah diinventarisasi.
- Seluruh event inti telah dipetakan.
- Semua perilaku memiliki status pada matriks konsistensi.
- Tidak ada perbedaan tanpa status dan penjelasan.
- Setiap pengecualian memiliki alasan yang dapat diverifikasi dan tercatat di `README.md`.
- Skenario uji yang relevan telah dijalankan atau keterbatasannya dicatat.
- Temuan dilengkapi bukti path, simbol, dan/atau baris kode.
- Tidak ada klaim bahwa semua papan konsisten jika masih terdapat status **Tidak konsisten** atau **Belum diverifikasi**.

Perbaikan dinyatakan selesai hanya jika kriteria audit terpenuhi untuk ruang lingkup yang diperbaiki dan pengujian regresi terkait lulus.

## 8. Format laporan audit

Gunakan format berikut:

```markdown
# Laporan Audit Perilaku Papan Catur

## Ringkasan
- Jumlah papan ditemukan:
- Jumlah papan diaudit:
- Jumlah event diperiksa:
- Konsisten:
- Tidak konsisten:
- Pengecualian terdokumentasi:
- Belum diverifikasi:

## Inventaris Papan
| Papan | Lokasi | Mode | Status audit |
|---|---|---|---|

## Matriks Konsistensi
| Perilaku | Papan A | Papan B | Papan C | Status | Bukti |
|---|---|---|---|---|---|

## Temuan
### [ID] Judul temuan
- Keparahan:
- Lokasi:
- Kondisi:
- Perilaku aktual:
- Perilaku yang diharapkan:
- Langkah reproduksi:
- Dampak:
- Rekomendasi minimal:

## Pengecualian
| Papan | Perilaku | Alasan | Referensi README |
|---|---|---|---|

## Pengujian
| Skenario | Papan | Hasil harapan | Hasil aktual | Status |
|---|---|---|---|---|

## File yang berubah
- Daftar file dan alasan perubahan.

## Verifikasi
- Perintah yang dijalankan:
- Hasil:
- Tes yang tidak dapat dijalankan dan alasannya:

## Kesimpulan
- Status audit:
- Risiko tersisa:
- Tindak lanjut yang memerlukan persetujuan:
```

## 9. Batas kewenangan skill

Skill ini tidak otomatis memberi izin untuk:

- Mengubah aturan permainan atau engine catur.
- Mengubah desain visual papan.
- Mengganti atau membuat aset suara.
- Mengubah pengaturan audio global.
- Menghapus perilaku yang sudah ada.
- Mengubah papan yang tidak termasuk ruang lingkup.
- Melakukan refactor lintas modul tanpa bukti kebutuhan.
- Membuat commit, push, atau merge tanpa mengikuti instruksi dan alur kerja repository/pemilik.

Jika permintaan hanya audit, lakukan audit dan laporkan temuan; jangan mengubah kode. Jika pengguna meminta perbaikan, batasi perubahan pada temuan yang disetujui atau jelas termasuk ruang lingkup permintaan.
