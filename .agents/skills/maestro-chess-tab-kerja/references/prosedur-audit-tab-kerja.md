# Prosedur Audit Tab Kerja

**Skill:** `maestro-chess-tab-kerja`

**Tujuan:** memeriksa apakah tab kerja di area Analisa mengikuti [Standar Perilaku Tab Kerja](standar-perilaku-tab-kerja.md), lalu melaporkan temuan dengan bukti yang bisa diperiksa ulang.

Audit tidak memberi izin untuk mengubah kode. Perubahan hanya dilakukan jika diminta secara terpisah.

---

## 1. Prinsip audit

1. **Audit berdasarkan kode dan perilaku yang benar-benar ada.** Jangan mengarang path, nama komponen, atau hasil uji.
2. **Satu skenario, satu hasil yang diharapkan.** Jangan menyimpulkan "tab sudah benar" hanya karena satu kasus lulus.
3. **Bukti lebih penting daripada opini.** Sertakan path, simbol, langkah reproduksi, dan hasil perintah.
4. **Bedakan lulus, gagal, dan belum diuji.** Jangan menulis "lulus" untuk hal yang belum diperiksa.
5. **Jangan memperluas lingkup.** Audit dulu; perbaikan menyusul hanya jika diminta.
6. **Report Analisa adalah pembanding.** Jika fitur nav papan berbeda dari Report Analisa tanpa alasan yang disetujui, itu temuan.
7. **Bilah tab tersembunyi di nav samping bukan bug.** Akun, Database, Engine, dan Pengaturan berada di luar sistem tab. Yang diperiksa adalah apakah tab Papan tetap tersimpan dan tidak berubah menjadi tab nav samping.

## 2. Persiapan

Sebelum memeriksa:

1. Catat branch, HEAD SHA, dan status working tree.
2. Baca `AGENTS.md`, `.agents/skills/git-identity/SKILL.md`, dan `.agents/skills/struktur-fitur-modular/SKILL.md`.
3. Baca `src/halaman/Analisa/README.md` dan `src/modul/sesi/README.md`.
4. Baca [SKILL.md](../SKILL.md) dan [Standar Perilaku Tab Kerja](standar-perilaku-tab-kerja.md).
5. Periksa tes tab yang sudah ada. Jangan mengubah tes hanya agar hasilnya lulus; tes yang mengharuskan bilah tab hanya tampil di fitur Papan mungkin sudah benar.
6. Siapkan data sintetis. Jangan memakai data pengguna nyata atau PGN pribadi.

Jika dokumentasi atau akses tidak tersedia, catat sebagai keterbatasan. Jangan mengisi celah dengan asumsi.

## 3. Inventarisasi implementasi

Telusuri dan catat:

| Yang dicari | Pertanyaan |
|---|---|
| Cakupan tab | Apakah hanya fitur Papan yang punya tab? Apakah nav samping membuat tab? |
| Pemilik state tab | Di mana daftar tab, tab aktif, dan field tab disimpan? |
| Pembuat tab | Fungsi apa yang menambah tab, dan siapa yang memanggilnya? |
| Penutup tab | Fungsi apa yang menghapus tab, dan dari peristiwa apa saja ia dipanggil? |
| Pengubah layar | Fungsi apa yang mengganti `tampilan`? Apakah ia menulis layar nav samping ke tab? |
| Identitas tab saat nav samping | Apakah membuka Pengaturan/Akun/Database/Engine mengubah fitur Papan yang disimpan tab? |
| Visibilitas bilah | Fungsi atau kondisi apa yang menentukan bilah tab tampil? Apakah hanya fitur Papan? |
| Sumber judul | Dari mana label tab dihitung? Apakah ada pemetaan khusus mode? |
| Mode per tab | Apakah mode Teka-Teki disimpan di tab atau hanya di preferensi global? |
| Penyimpanan | Kunci apa yang dipakai, dan field apa yang ditulis/dibaca? |
| Pemulihan | Apa yang terjadi pada tab dengan layar tidak dikenal, layar nav samping, atau data rusak? |
| Aksesibilitas | Apakah peran, label, keyboard, dan fokus sudah benar? |
| Tes | Tes apa yang mengunci perilaku ini? |

Gunakan pencarian simbol, bukan hanya nama berkas. Nomor baris bisa berubah.

## 4. Baseline perilaku

Sebelum menyimpulkan ada bug, reproduksi perilaku saat ini dan catat:

- jumlah tab sebelum tindakan;
- ID dan judul setiap tab;
- tab aktif;
- fitur Papan setiap tab;
- mode Teka-Teki bila ada;
- pilihan akun dan penunjuk laporan/draf bila relevan;
- apakah bilah tab tampil atau tersembunyi, dan pada layar apa;
- langkah yang dilakukan;
- hasil sesudah tindakan;
- apakah ada perubahan jumlah tab atau identitas tab.

Lakukan baseline untuk lima pemeriksaan Report Analisa lebih dulu. Itu menjadi pembanding yang stabil.

## 5. Skenario audit wajib

Jalankan skenario berikut pada kode terbaru.

### 5.1 Judul tab

1. Buka tab baru.
2. Dari Papan, buka **Soal Rating**.
3. Periksa judul tab.

Harus: satu tab, judul **Soal Rating**, isi mode rating.

Ulangi untuk mode lain:

| Mode | Judul yang diharapkan |
|---|---|
| `review` | Teka-Teki |
| `rating` | Soal Rating |
| `kilat` | Teka-Teki Kilat |
| `bertahan` | Bertahan |
| `rentetan` | Rentetan |
| `harian` | Soal Harian |
| `kesalahan` | Kesalahan Saya |

Periksa juga judul untuk Report Analisa, Impor, Deteksi Engine, dan Wawasan.

Akun, Database, Engine, dan Pengaturan **tidak boleh** muncul sebagai tab atau punya judul tab.

Yang dicari:

- judul memakai nama laporan atau pemain;
- semua mode Teka-Teki memakai judul yang sama;
- judul berkedip ke layar lama;
- judul tidak berubah saat fitur Papan berubah;
- judul kosong atau memakai nama internal;
- layar nav samping muncul sebagai tab berjudul nama layar itu.

### 5.2 Tab Papan bertahan saat membuka nav samping

Mulai dari tab yang sudah membuka fitur Papan, misalnya **Soal Rating**.

1. Catat jumlah tab, ID, judul, dan fitur Papan tab aktif.
2. Tekan **Pengaturan**. Periksa daftar tab dan layar.
3. Tekan **Database**. Periksa lagi.
4. Tekan **Engine**. Periksa lagi.
5. Tekan **Akun**. Periksa lagi.
6. Kembali ke lingkungan **Papan**. Periksa tab dan fiturnya.

Harus:

- jumlah, ID, dan identitas tab Papan tidak berubah di setiap langkah;
- tidak ada tab baru untuk layar nav samping;
- layar nav samping tidak muncul sebagai tab;
- bilah tab boleh tersembunyi di layar nav samping;
- saat kembali ke Papan, tab Soal Rating masih ada dan fiturnya kembali.

Yang dicari:

- tab baru muncul setiap kali nav samping ditekan;
- tab Papan dihapus atau diganti menjadi **New Tab**;
- tab aktif berubah tanpa diminta;
- layar nav samping tersimpan sebagai identitas tab;
- bilah tab menampilkan tab berjudul **Pengaturan**, **Akun**, **Database**, atau **Engine**;
- tab hilang dari daftar setelah kembali ke Papan.

Catatan: bilah tab yang tersembunyi di layar nav samping **bukan** temuan. Yang menjadi temuan adalah tab yang hilang, bertambah, atau berubah identitas.

### 5.3 Hanya X yang menutup tab

Mulai dengan minimal dua tab.

1. Pindah fitur Papan, buka nav samping, tekan Escape, dan Muat ulang. Periksa jumlah tab.
2. Tekan X pada tab yang tidak aktif. Periksa tab aktif dan tab lain.
3. Tekan X pada tab aktif. Periksa tab pengganti.
4. Tutup semua tab satu per satu. Periksa keadaan tab terakhir.

Harus: hanya X yang mengubah jumlah tab. X pada tab terakhir menyisakan satu tab kosong.

Yang dicari:

- pemanggilan penghapus tab dari efek navigasi atau pemulihan;
- tab aktif berubah saat tab lain ditutup;
- bilah menjadi kosong;
- laporan atau draf ikut terhapus;
- Escape menutup tab tanpa keputusan produk.

### 5.4 Mode Teka-Teki per tab

1. Buka dua tab.
2. Di tab pertama, buka **Soal Rating**.
3. Di tab kedua, buka **Teka-Teki**.
4. Pindah-pindah antara kedua tab.
5. Muat ulang halaman.

Harus: tab pertama tetap **Soal Rating**, tab kedua tetap **Teka-Teki**. Isi dan judul tidak tertukar.

Yang dicari:

- satu preferensi global mengubah kedua tab;
- mode tab kembali ke bawaan setelah pindah layar;
- judul dan isi tidak cocok;
- mode hilang setelah muat ulang.

### 5.5 Sesi dan pemulihan

1. Siapkan tiga tab dengan fitur Papan berbeda, salah satunya laporan dan salah satunya Soal Rating.
2. Catat urutan, tab aktif, judul, mode, akun, dan penunjuk laporan/draf.
3. Muat ulang halaman.
4. Bandingkan hasil.

Harus: semua tab kembali dengan urutan dan data yang sama. Tab aktif tetap sama.

Uji juga:

- `sessionStorage` tidak tersedia;
- nilai JSON rusak;
- satu tab punya layar fitur Papan yang tidak dikenal;
- satu tab menyimpan `tampilan` berupa layar nav samping (sesi lama);
- `aktifId` menunjuk tab yang tidak ada;
- ada ID duplikat.

Harus: aplikasi tidak crash, tidak menghapus semua tab karena satu entri rusak, mengembalikan tab nav samping ke tab Papan, dan memberi peringatan bila penyimpanan gagal.

### 5.6 Report Analisa sebagai acuan

1. Dari Papan, buka **Report Analisa**.
2. Pindah ke Pengaturan, Database, Engine, dan Akun. Periksa bahwa tidak ada tab baru atau tab hilang.
3. Kembali ke Papan. Periksa bahwa tab Report Analisa masih ada.
4. Muat ulang.
5. Tekan X.

Bandingkan perilaku fitur nav papan dengan lima langkah ini. Perbedaan tanpa alasan yang disetujui adalah temuan.

### 5.7 Aksesibilitas

Periksa dengan keyboard dan, bila tersedia, pembaca layar:

- Tab masuk ke bilah tab dan berpindah sesuai urutan.
- Panah kiri/kanan, Home, dan End bekerja.
- Enter/Spasi mengaktifkan tab.
- `aria-selected` hanya benar pada satu tab.
- Setiap tab terhubung ke panel yang benar.
- Tombol X dan + punya nama aksesibel.
- Fokus terlihat dan tidak tertutup.
- Setelah X, fokus pindah ke tab pengganti.
- Tab yang tidak aktif tidak bisa difokus dengan Tab biasa.

Jika hanya memeriksa kode dan bukan browser/pembaca layar, tulis itu sebagai keterbatasan.

## 6. Pemeriksaan kode

Setelah perilaku diamati, cocokkan dengan kode.

Periksa minimal:

- fungsi yang menambah tab: apakah dipanggil dari nav, termasuk nav samping?
- fungsi yang menghapus tab: dari peristiwa apa saja ia dipanggil?
- efek yang menulis `tampilan`: apakah menulis layar nav samping ke identitas tab?
- fungsi visibilitas bilah: apakah hanya mengizinkan fitur Papan? Itu benar.
- peta judul: apakah semua mode punya label?
- sumber mode: apakah per tab atau global?
- pemulihan tujuan Papan: apakah semua fitur Papan dipulihkan, atau hanya laporan?
- pembaca sesi: apakah membuang tab yang layarnya tidak dikenal atau berupa nav samping?
- penulis sesi: apakah menulis seluruh daftar?
- tes: apakah mengunci perilaku yang benar atau justru mengunci bug?

Catat path dan simbol. Sertakan kutipan kode singkat bila membantu.

**Tes yang mengunci bug.** Sebagian tes bisa sengaja mengunci perilaku lama. Sebaliknya, tes yang mengharuskan bilah tab hanya tampil di fitur Papan **bukan** bug dan harus dipertahankan. Saat memperbaiki perilaku, ubah hanya tes yang mengunci perilaku lama; jangan menghapus tes tanpa penjelasan. Sebutkan tes mana yang berubah di laporan.

## 7. Klasifikasi temuan

| Tingkat | Kriteria | Contoh |
|---|---|---|
| **P0** | Tab hilang/tertutup tanpa tindakan pengguna dan tidak bisa dipulihkan | Efek navigasi memanggil penghapus tab |
| **P1** | Tab Papan tidak bisa dipulihkan; sesi tidak pulih; tab hilang setelah reload | Semua tab hilang setelah reload; tab dengan layar tak dikenal dibuang |
| **P2** | Judul salah, mode tertukar, identitas tab Papan tertimpa, atau tab baru dibuat tanpa diminta | Soal Rating berjudul Teka-Teki; tab Soal Rating menjadi New Tab setelah membuka Pengaturan |
| **P3** | Label, fokus, atau kosmetik yang tidak menghilangkan tab | Tombol X tanpa nama aksesibel; kapitalisasi "Deteksi engine" |

Jika satu masalah memenuhi beberapa tingkat, pakai tingkat tertinggi.

Catatan: bilah tab yang tersembunyi di Pengaturan, Akun, Database, atau Engine **bukan** temuan. Jangan menaikkan tingkatnya menjadi P1 hanya karena bilah tidak terlihat di sana.

## 8. Format laporan

Gunakan tabel ringkas:

| ID | Tingkat | Skenario | Hasil diharapkan | Hasil aktual | Bukti | Status |
|---|---|---|---|---|---|---|
| TAB-A01 | P2 | Buka Soal Rating di tab baru | Judul "Soal Rating" | Judul "Teka-Teki" | `riwayatFitur.js`, `KUNCI_FITUR` | Gagal |
| TAB-A02 | P2 | Dari Soal Rating, buka Pengaturan lalu kembali | Tab kembali ke Soal Rating | Tab menjadi New Tab | `areaKerja.jsx`, `catat`; `tabKerja.js`, `tujuanPapan` | Gagal |
| TAB-A03 | P1 | Muat ulang dengan satu tab berlayar tak dikenal | Tab tetap ada sebagai tab Papan | Tab dibuang | `tabKerja.js`, `bacaSesiTab` | Gagal |

Setiap temuan juga memuat:

1. Langkah reproduksi.
2. Dampak ke pengguna.
3. Rekomendasi perbaikan sekecil mungkin.
4. Tes yang perlu ditambah.
5. Hal yang belum diuji.

Urutkan temuan dari tingkat tertinggi ke terendah.

## 9. Kesimpulan audit

Gunakan salah satu status berikut:

- **Lulus:** semua skenario wajib lulus dan buktinya lengkap.
- **Lulus dengan catatan:** perilaku utama lulus, ada P3 atau keterbatasan pengujian.
- **Gagal:** ada P0, P1, atau P2.
- **Belum lengkap:** ada skenario yang belum bisa diuji.

Sebutkan branch dan commit yang diaudit. Sebutkan juga apakah pengujian dilakukan di browser, lewat tes Node, atau hanya membaca kode.

## 10. Setelah audit

- Jika pengguna meminta perbaikan, buat perubahan sekecil mungkin sesuai [SKILL.md](../SKILL.md).
- Tambah tes untuk setiap perilaku yang diperbaiki.
- Jangan mengubah perilaku lain yang tidak diminta.
- Jangan commit, push, membuat PR, atau merge tanpa instruksi.
- Patuhi aturan identitas Git di `.agents/skills/git-identity/SKILL.md`.
