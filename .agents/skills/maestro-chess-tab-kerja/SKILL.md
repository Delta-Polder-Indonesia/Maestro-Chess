---
name: maestro-chess-tab-kerja
description: Standar perilaku tab kerja (new tab) di area Analisa Maestro Chess. Tab hanya untuk fitur di lingkungan nav Papan (Report Analisa, Impor, Teka-Teki beserta mode seperti "Soal Rating", Deteksi Engine, Wawasan); Akun, Database, Engine, dan Pengaturan berada di luar sistem tab. Judul tab mengikuti fitur atau mode yang dibuka, dan tab hanya ditutup oleh tombol X pengguna. Gunakan saat membuat, mengubah, mengaudit, atau menyamakan perilaku tab, bilah tab, sesi tab, atau judul tab di area kerja Analisa.
---

# Maestro Chess — Standar Tab Kerja di Area Analisa

## 1. Misi

Tab kerja adalah ruang kerja pengguna di halaman Analisa. Satu tab mewakili satu ruang untuk fitur Papan yang bisa berpindah layar tanpa kehilangan isinya.

Empat aturan yang paling penting:

1. **Tab hanya untuk fitur di lingkungan nav Papan.** Akun, Database, Engine, dan Pengaturan bukan tab dan tidak boleh membuat tab.
2. **Tab hanya ditutup oleh tombol X yang ditekan pengguna.** Berpindah menu, membuka fitur lain, menekan Escape, atau memuat ulang halaman tidak boleh menutup tab.
3. **Berpindah fitur Papan hanya mengubah isi tab yang sedang aktif.** Jumlah dan urutan tab tidak berubah.
4. **Judul tab memberi tahu fitur atau mode Papan yang sedang dibuka.** Judul bukan judul laporan, nama pemain, nama berkas, atau nama layar nav samping.

Acuan yang sudah benar adalah **tab Report Analisa**. Tab itu tetap ada saat pengguna membuka fitur Papan lain atau layar nav samping, bisa dibuka lagi, dan hanya hilang ketika pengguna menekan X. Perbaikan tab di nav papan harus mengikuti perilaku ini.

## 2. Istilah

| Istilah | Arti |
|---|---|
| **Tab kerja** | Satu entri di bilah tab. Setiap tab punya fitur Papan aktif sendiri. |
| **Bilah tab** | Baris tab di atas area kerja, berisi tab dan tombol tambah (+). |
| **Tab aktif** | Tab yang fiturnya sedang terlihat. |
| **New Tab** | Tab kosong yang dibuat lewat tombol tambah (+). |
| **Nav papan** | Menu **Papan** yang membuka beranda berisi kartu fitur. |
| **Fitur Papan** | Fitur yang dibuka dari lingkungan nav Papan: Report Analisa, Impor Permainan, Teka-Teki beserta modenya, Deteksi Engine, dan Wawasan. |
| **Nav samping** | Menu **Akun**, **Database**, **Engine**, dan **Pengaturan**. Berada di luar sistem tab. |
| **Layar nav samping** | Layar Akun, Database, Engine, atau Pengaturan. Boleh tampil tanpa bilah tab karena bukan isi tab. |
| **Tujuan papan** | Layar Papan terakhir yang diingat sebuah tab, misalnya beranda atau laporan. |

## 3. Kapan skill ini wajib digunakan

Gunakan skill ini ketika:

- membuat atau mengubah bilah tab, tombol tambah tab, atau tombol tutup tab;
- mengubah judul tab atau label fitur di tab;
- menambah fitur atau mode baru yang bisa dibuka dari nav papan;
- mengubah perilaku nav Papan, Akun, Database, Engine, atau Pengaturan;
- mengubah penyimpanan sesi tab atau pemulihan tab setelah halaman dimuat ulang;
- memperbaiki tab yang hilang, judul tab yang salah, atau tab yang tertutup sendiri;
- mengaudit konsistensi perilaku tab antar fitur Papan;
- membandingkan perilaku tab dengan Report Analisa.

Jangan gunakan skill ini untuk mengubah tampilan papan catur, aturan catur, atau fitur yang tidak berhubungan dengan tab. Untuk perilaku papan, gunakan `maestro-chess-board-behavior`. Untuk review kode umum, gunakan `maestro-chess-audit-review`.

## 4. Aturan inti

### 4.1 Satu tab menyimpan satu fitur Papan

- Setiap tab menyimpan fitur Papan yang sedang dibuka dan tujuan papan terakhirnya.
- Berpindah fitur Papan hanya mengubah tab aktif. Tab lain tidak ikut berubah.
- Jangan menyimpan satu layar global yang dipakai semua tab. Itu membuat isi tab dan judul tab saling bertentangan.
- Jangan membongkar papan atau menghapus isi tab hanya karena layar berganti. Perilaku ini sudah dijaga oleh `areaKerja.jsx`; pertahankan.

### 4.2 Judul tab mengikuti fitur atau mode Papan yang dibuka

Judul tab harus pendek, stabil, dan bisa diprediksi. Gunakan label terjemahan, jangan menulis teks langsung di komponen.

| Layar yang dibuka | Judul tab | Sumber label |
|---|---|---|
| Tab baru kosong / beranda Papan | New Tab | `analisa.tabKerja.baru` |
| Report Analisa / papan laporan | Report Analisa | `analisa.papan.kartu.report.judul` |
| Impor Permainan | Impor Permainan | `analisa.papan.kartu.impor.judul` |
| Teka-Teki mode review | Teka-Teki | `analisa.papan.kartu.tekaTeki.review.judul` |
| Teka-Teki mode rating | **Soal Rating** | `analisa.papan.kartu.tekaTeki.rating.judul` |
| Teka-Teki mode kilat | Teka-Teki Kilat | `analisa.papan.kartu.tekaTeki.kilat.judul` |
| Teka-Teki mode bertahan | Bertahan | `analisa.papan.kartu.tekaTeki.bertahan.judul` |
| Teka-Teki mode rentetan | Rentetan | `analisa.papan.kartu.tekaTeki.rentetan.judul` |
| Teka-Teki mode harian | Soal Harian | `analisa.papan.kartu.tekaTeki.harian.judul` |
| Teka-Teki mode kesalahan | Kesalahan Saya | `analisa.papan.kartu.tekaTeki.kesalahan.judul` |
| Deteksi Engine | Deteksi engine | `analisa.nav.deteksiEngine` |
| Wawasan | Wawasan | `analisa.nav.wawasan` |

Akun, Database, Engine, dan Pengaturan **tidak** punya judul tab karena bukan tab. Jangan membuat tab untuk layar itu.

Aturan judul:

- **Jangan** memakai judul laporan, nama pemain, nama turnamen, atau nama berkas PGN sebagai judul tab.
- **Jangan** memetakan semua mode Teka-Teki ke satu judul "Teka-Teki". Setiap mode punya nama sendiri.
- **Jangan** membiarkan judul berkedip ke layar lama saat berpindah. Judul harus mengikuti fitur Papan yang benar-benar tampil, bukan catatan yang baru ditulis setelah render.
- **Jangan** mengubah label hanya karena teksnya panjang. Potong secara visual dengan elipsis dan sediakan tooltip; label aslinya tetap.
- Saat memulihkan sesi, tampilkan judul dari fitur Papan yang tersimpan supaya bilah tidak berkedip.
- `analisa.nav.deteksiEngine` saat ini berbunyi "Deteksi engine", sedangkan judul kartunya "Deteksi Engine". Samakan penulisan saat memperbaiki, lalu kunci dengan tes. Perbedaan kapitalisasi bukan alasan menghilangkan tab.

### 4.3 Nav samping berada di luar sistem tab

- Tab kerja hanya mewakili fitur di lingkungan nav **Papan**: beranda/New Tab, Report Analisa, Impor Permainan, Teka-Teki (semua mode), Deteksi Engine, dan Wawasan.
- **Akun**, **Database**, **Engine**, dan **Pengaturan** bukan tab. Membuka menu itu tidak boleh menambah tab, mengganti judul tab, atau menghapus tab.
- Saat salah satu layar nav samping terbuka, bilah tab boleh dan sebaiknya disembunyikan karena layar itu bukan bagian dari ruang kerja tab. Yang wajib: daftar tab dan isinya tetap tersimpan.
- Setelah pengguna kembali ke lingkungan Papan, tab yang tadi terbuka harus muncul lagi dengan fitur Papan yang sama. Jangan mengubahnya menjadi tab kosong atau tab baru.
- Jangan mencatat layar nav samping sebagai identitas tab. Identitas tab tetap fitur Papan terakhir yang dibuka di tab itu.

Contoh yang benar:

1. Dari Papan, buka **Report Analisa**. Tab berubah dari **New Tab** menjadi **Report Analisa**.
2. Buka **Database** atau **Pengaturan** untuk melihat-lihat. Tab Report Analisa tetap tersimpan.
3. Tekan nav **Papan**. Tab masih **Report Analisa**, dan laporan/permainan yang sama masih terbuka. Tidak dimulai ulang.

Contoh yang salah:

- Setelah dari Database, menekan nav Papan menampilkan **New Tab** dan permainan dimulai dari awal.
- Laporan yang tadi terbuka hilang atau dimuat ulang sampai posisi dan hasil analisisnya tereset.
- Membuka nav samping membuat tab Papan berubah judul menjadi nama layar samping itu.

### 4.4 Hanya tombol X yang menutup tab

Yang **tidak boleh** menutup tab:

- berpindah ke Papan atau ke layar nav samping;
- membuka Report Analisa, Impor, Teka-Teki, Deteksi Engine, atau Wawasan;
- menekan Escape atau tombol kembali;
- memuat ulang halaman atau memulihkan sesi;
- klik di luar tab;
- keadaan kosong, galat, atau penyimpanan gagal;
- pergantian bahasa atau tema.

Aturan saat X ditekan:

- **X pada tab yang tidak aktif:** hapus hanya tab itu. Tab aktif dan layarnya tidak berubah.
- **X pada tab aktif:** pilih tab di sebelah kanannya. Jika tidak ada, pilih tab di sebelah kirinya.
- **X pada tab terakhir:** jangan tinggalkan bilah kosong. Ganti dengan satu tab baru yang kosong.
- Penutupan tab hanya menghapus penunjuk tab. Laporan dan draf yang sudah tersimpan tidak boleh ikut dihapus.
- Fungsi programatik yang menghapus tab hanya boleh dipanggil dari alur tombol X yang dipilih pengguna. Jangan memanggilnya dari efek navigasi, pemulihan sesi, atau penggantian layar.

### 4.5 Sesi tab harus aman

- Tab disimpan di `sessionStorage` dengan kunci `maestro-analisa-tab-v1`.
- Bentuk datanya tetap `{ versi: 1, daftar, aktifId }`.
- Saat memulihkan sesi, pertahankan semua tab yang sah, urutannya, tab aktif, fitur Papan, tujuan papan, mode Teka-Teki, pilihan akun, dan penunjuk laporan/draf.
- Jangan membuang seluruh sesi hanya karena satu tab rusak. Buang entri yang benar-benar tidak sah, lalu pertahankan sisanya.
- Jika layar fitur Papan tersimpan sudah tidak dikenal, jangan hapus tabnya. Kembalikan tab itu ke Papan agar pengguna tidak kehilangan ruang kerja.
- Layar nav samping bukan identitas tab. Jangan menyimpannya sebagai `tampilan` tab; simpan fitur Papan terakhir yang dibuka di tab itu.
- Jika penyimpanan tidak tersedia, tab tetap bekerja di memori dan pengguna diberi peringatan. Jangan menutup tab secara diam-diam.
- Pemulihan sesi tidak boleh membuat, menutup, atau mengganti tab tanpa memberi tahu pengguna. Satu-satunya pengecualian: tab yang laporan atau drafnya benar-benar tidak bisa dipulihkan boleh diganti tab baru disertai peringatan, dan jumlah tab lain tidak berubah.

### 4.6 Mode Teka-Teki adalah bagian dari identitas tab

- Mode Teka-Teki yang dibuka harus disimpan **pada tab itu**, bukan hanya pada satu preferensi global.
- Tab yang membuka **Soal Rating** harus berjudul **Soal Rating** saat layar Teka-Teki mode rating tampil, termasuk setelah pengguna kembali dari layar lain dan setelah sesi dipulihkan.
- Dua tab boleh membuka mode berbeda pada saat yang sama. Membuka mode di satu tab tidak boleh mengubah judul atau mode tab lain.
- Preferensi global `puzzleMode` boleh dipakai sebagai nilai awal untuk tab baru. Setelah tab dibuat, mode tab itu menjadi sumber kebenaran untuk judul dan isinya.
- Jika mode tidak dikenal, kembali ke mode bawaan dan jangan hapus tab.

### 4.7 Aksesibilitas bilah tab

- Gunakan pola tab yang benar: `role="tablist"` untuk wadah, `role="tab"` untuk tombol pilih, `role="tabpanel"` untuk isi, `aria-selected`, dan `aria-controls`.
- Setiap tab punya ID stabil dan terhubung ke panelnya.
- Tombol tutup punya nama aksesibel yang menyebut nama tab, misalnya "Tutup tab Soal Rating". Jangan hanya memakai ikon X tanpa label.
- Tombol tambah punya nama aksesibel, misalnya "Tambah tab".
- Navigasi keyboard: panah kiri/kanan berpindah tab, Home ke tab pertama, End ke tab terakhir, Enter/Spasi mengaktifkan.
- Setelah tab ditutup, fokus berpindah ke tab yang baru dipilih. Jangan biarkan fokus jatuh ke `body`.
- Fokus yang terlihat harus jelas. Jangan menghapus outline tanpa pengganti.
- Jangan menaruh kontrol interaktif di dalam elemen `role="tab"`. Tombol tutup harus tetap bisa dijangkau sendiri.

### 4.8 Report Analisa adalah acuan perbaikan

Gunakan lima pemeriksaan ini sebagai pembanding:

1. Dari Papan, tekan kartu **Report Analisa**. Tab aktif menampilkan laporan dan judulnya **Report Analisa**.
2. Pindah ke **Pengaturan**, **Database**, **Engine**, atau **Akun**. Layar nav samping tampil di luar sistem tab; tidak ada tab baru dan tidak ada tab yang hilang. Bilah tab boleh tersembunyi di sana.
3. Kembali ke lingkungan **Papan**. Tab **Report Analisa** masih ada dan bisa dipilih lagi; laporannya bisa dibuka kembali.
4. Muat ulang halaman. Tab, judul, dan laporan kembali seperti semula.
5. Tekan **X**. Hanya tab itu yang hilang, dan tab lain tetap pada layarnya.

Jika fitur dari nav papan berperilaku berbeda dari lima pemeriksaan ini tanpa alasan yang disetujui, itu temuan audit.

## 5. Alur kerja sebelum mengubah

1. Baca `AGENTS.md`, `.agents/skills/git-identity/SKILL.md`, dan `.agents/skills/struktur-fitur-modular/SKILL.md`.
2. Baca dokumentasi yang relevan: `src/halaman/Analisa/README.md`, `src/modul/sesi/README.md`, dan `README.md` root bila ada.
3. Periksa branch, HEAD, dan perubahan lokal. Jangan menimpa pekerjaan pengguna.
4. Telusuri kode pada commit yang sedang dikerjakan, bukan dari catatan lama:
   - pemilik state tab: `src/modul/sesi/TabKerjaProvider.jsx` dan `src/modul/sesi/tabKerja.js`;
   - pengelola layar dan penutupan tab: `src/halaman/Analisa/komponen/areaKerja.jsx`;
   - bilah tab: `src/halaman/Analisa/komponen/tabBar.jsx`;
   - peta judul: `src/modul/pekerjaan/riwayatFitur.js` dan kamus `src/lib/terjemahan/*/analisa.js`;
   - visibilitas bilah: fungsi `tampilkanBilahTab` di `areaKerja.jsx`;
   - menu nav: `src/halaman/Analisa/komponen/nav/nav.jsx`;
   - mode Teka-Teki: `src/halaman/TekaTeki/logika/modeTekaTeki.js`, `TekaTeki.jsx`, dan `usePreferensiTekaTeki.js`;
   - tes: `tests/analisa-tab-bar.test.mjs`, `tests/analisa-tab-kerja.test.mjs`, `tests/analisa-riwayat-navigasi.test.mjs`, dan tes papan terkait.
5. Catat baseline sebelum perubahan: tab yang ada, fitur Papan tiap tab, judul, mode, pilihan akun, dan langkah reproduksi.
6. Bandingkan baseline dengan aturan di skill ini. Tulis celahnya dengan bukti path dan baris kode.
7. Buat perubahan sekecil mungkin. Jangan menambah sistem tab kedua, redesign, atau refactor yang tidak diminta.
8. Tambah atau sesuaikan tes untuk perilaku yang diubah.
9. Verifikasi manual di desktop dan layar kecil, dengan keyboard, serta di kedua bahasa bila tersedia.
10. Laporkan temuan, perubahan, bukti, dan hal yang belum teruji. Jangan menyatakan lulus tanpa bukti.

## 6. Definisi selesai

Pekerjaan tab dianggap selesai hanya jika semua poin ini terpenuhi:

- [ ] Tab baru yang membuka **Soal Rating** berjudul **Soal Rating**.
- [ ] Setiap mode Teka-Teki memakai judul mode yang benar.
- [ ] Tab hanya dibuat untuk fitur Papan; Akun, Database, Engine, dan Pengaturan tidak pernah menjadi tab.
- [ ] Membuka nav samping tidak menambah atau menghapus tab, dan tab Papan tetap ada saat kembali.
- [ ] Report Analisa yang ditinggal ke Database/Pengaturan kembali sebagai tab **Report Analisa** dengan laporan yang sama, bukan **New Tab** dan bukan permainan baru.
- [ ] Bilah tab tidak pernah menampilkan judul Pengaturan, Akun, Database, atau Engine.
- [ ] Hanya tombol X yang menutup tab.
- [ ] X pada tab terakhir menghasilkan satu tab kosong, bukan bilah kosong.
- [ ] Tab lain tidak berubah saat satu tab berpindah layar atau ditutup.
- [ ] Muat ulang halaman memulihkan tab, urutan, tab aktif, judul, mode, dan penunjuk laporan/draf.
- [ ] Keyboard dan pembaca layar bisa memilih, menutup, dan menambah tab.
- [ ] Tes yang relevan lulus, dan pengujian browser disebutkan bila belum dilakukan.

## 7. Jangan lakukan

- Jangan menutup tab dari efek navigasi atau perubahan layar. Pemulihan sesi hanya boleh mengganti tab yang laporan/drafnya benar-benar tidak bisa dipulihkan, dengan peringatan.
- Jangan membuat tab untuk Akun, Database, Engine, atau Pengaturan.
- Jangan mencatat layar nav samping sebagai identitas tab atau judul tab.
- Jangan membuat tab baru setiap kali menu nav ditekan.
- Jangan memakai judul laporan atau nama pemain sebagai judul tab.
- Jangan memakai satu judul "Teka-Teki" untuk semua mode.
- Jangan menyimpan mode Teka-Teki hanya di satu preferensi global yang dibagi semua tab.
- Jangan membuang semua tab saat satu entri sesi rusak.
- Jangan menambah sistem tab kedua atau menduplikasi state tab di komponen lain.
- Jangan mengubah warna, tata letak, atau fitur lain yang tidak berhubungan dengan permintaan.

## 8. Referensi

- [Standar perilaku tab kerja](references/standar-perilaku-tab-kerja.md) — kontrak state, peta judul, peta kode, dan skenario uji.
- [Prosedur audit tab kerja](references/prosedur-audit-tab-kerja.md) — langkah audit, format temuan, dan tingkat keparahan.
- [Kebijakan pengecualian](README.md) — keputusan yang disetujui dan pengecualian yang terdokumentasi.
