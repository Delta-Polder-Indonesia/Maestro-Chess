# Bantuan dan Dukungan

Pusat panduan lokal yang memakai PanelLayar dan token visual Pengaturan.

- `Bantuan.jsx` memiliki pilihan artikel, pencarian seluruh isi, kelompok terbuka, dan menu ponsel.
- `komponen/MenuBantuan.jsx` adalah navigasi disclosure bertingkat dengan tombol native dan aria-expanded. Kelompok dapat dibuka bersamaan. Ini bukan widget ARIA tab atau tree.
- `komponen/ArtikelBantuan.jsx` merender ringkasan cara kerja, langkah penggunaan, catatan dan tautan dukungan.
- `data/` memisahkan panduan per kelompok fitur. Masing-masing artikel menyediakan isi Indonesia dan Inggris. `antarmuka.js` hanya berisi label UI fitur.

Menu Bantuan di nav utama membuka layar samping melalui konstanta sesi dan area kerja yang ada. Tidak membuat tab kerja, mengubah tujuan Papan, atau mereset laporan. Layar dimuat lazy. Tidak ada permintaan jaringan, pengiriman laporan, engine atau akses storage baru di fitur ini. Tautan Issues adalah navigasi eksternal yang dipilih pengguna.

Pada desktop, menu dan artikel menggulir sendiri. Pada ponsel, tombol daftar topik membuka menu yang dibatasi tingginya. Membuka artikel mengembalikan scroll konten ke atas dan memfokuskan wadah baca. Pencarian Escape hanya membersihkan pencarian, bukan mengendalikan papan.

Panduan ditulis berdasarkan README dan kontrol implementasi PapanAnalisis, TekaTeki, ImporPermainan, Akun, Wawasan, DeteksiEngine, Pengaturan dan Database. Perubahan perilaku fitur harus diikuti pembaruan panduannya. Fitur segera hadir dijelaskan sebagai belum tersedia.

## Aturan untuk fitur baru dan perubahan fitur

**Halaman fitur adalah tempat menggunakan atau memainkan fitur. Bantuan & Dukungan adalah tempat membaca panduan lengkapnya.**

Setiap penambahan fitur yang dapat digunakan, mode permainan, atau perubahan aturan harus disertai pembaruan artikel bantuan yang sesuai. Jangan menumpuk cara bermain, tutorial, penjelasan tombol panjang, FAQ, atau pemecahan masalah di halaman fitur. Tujuannya agar papan, kontrol dan area permainan tetap bersih, tidak terdorong oleh paragraf petunjuk, dan tetap nyaman di layar kecil.

Aturan ini berlaku untuk pekerjaan berikutnya. Dokumen ini tidak memerintahkan penghapusan massal teks pada fitur yang sudah ada. Perubahan UI lama perlu ditinjau sesuai konteksnya terlebih dahulu.

### Teks yang tetap diperlukan di halaman fitur

UI yang bersih bukan berarti tanpa penjelasan sama sekali. Pertahankan informasi yang diperlukan saat melakukan tindakan:

- Judul dan label tombol, input, serta kontrol.
- Giliran pemain, skor, waktu, nyawa, progres, hasil, dan status proses.
- Validasi masukan, pesan kesalahan, keadaan kosong, serta tindakan pemulihan yang relevan.
- Peringatan kehilangan data, penggunaan jaringan, privasi dan konfirmasi tindakan berisiko.
- Batasan penting agar hasil tidak disalahartikan, termasuk bahwa Deteksi Engine bukan bukti kecurangan.
- Label aksesibel dan tooltip singkat untuk kontrol yang artinya tidak jelas.

Bila diperlukan, gunakan petunjuk singkat yang langsung membantu tindakan saat itu. Jangan menjadikan tooltip tempat menyembunyikan tutorial panjang atau peringatan penting. Jangan menghilangkan label aksesibel hanya untuk mengurangi teks yang terlihat.

### Pembagian isi yang benar

| Kebutuhan | Tempat |
| --- | --- |
| Nama tombol seperti Mulai, Periksa, atau Berikutnya | Halaman fitur |
| Status seperti giliran Hitam atau waktu tersisa | Halaman fitur |
| Kesalahan seperti FEN tidak valid | Dekat masukan yang bermasalah |
| Konfirmasi dan akibat menghapus data | Alur konfirmasi tindakan |
| Penjelasan tujuan dan cara kerja fitur | Artikel Bantuan & Dukungan |
| Langkah bermain dari awal sampai selesai | Artikel Bantuan & Dukungan |
| Penjelasan lengkap skor, aturan mode dan contoh | Artikel Bantuan & Dukungan |
| FAQ dan langkah mengatasi kendala umum | Artikel Bantuan & Dukungan |
| Struktur kode, kepemilikan state dan pengujian | README teknis di folder fitur |

Contoh untuk mode permainan baru: halaman permainan menampilkan papan, tombol mulai, skor, waktu dan hasil. Penjelasan tentang tujuan mode, urutan bermain, cara memperoleh skor, kondisi kalah dan cara mengulang ditulis di artikel bantuannya. Jangan menambah kartu tutorial besar di atas papan yang mendorong area permainan ke bawah.

### Struktur dan lokasi artikel

1. Simpan implementasi fitur dalam `src/halaman/<NamaFitur>/` sesuai struktur modular proyek.
2. Simpan panduan pengguna di `src/halaman/Bantuan/data/`, bukan dalam komponen gameplay atau README teknis saja.
3. Jika topiknya masih bagian dari kelompok yang ada, tambahkan artikel di berkas kelompok tersebut. Jika merupakan kelompok fitur baru, buat berkas kelompok tersendiri dan daftarkan pada `data/index.js`.
4. Pertahankan ID kelompok dan artikel yang unik serta stabil. Sediakan `judul`, `ringkasan`, `langkah` dan `catatan` dalam bahasa `id` dan `en`, mengikuti skema artikel yang ada.
5. Jangan menggabungkan seluruh panduan ke dalam satu berkas besar. Bila satu kelompok tumbuh terlalu besar, pisahkan data artikelnya ke subfolder kelompok itu dan rangkai melalui satu entry kelompok.
6. Label antarmuka Bantuan berada di `data/antarmuka.js`. Komponen menu dan pembaca artikel berada di `komponen/`, bukan di berkas data.

README teknis tiap fitur tetap diperlukan untuk pengembang. README tersebut menjelaskan struktur, tanggung jawab, integrasi dan batasan teknis; bukan pengganti artikel yang dapat dibaca pengguna dalam aplikasi.

### Isi panduan yang mudah dipahami

Sebelum menulis, baca implementasi, kontrol, pemanggil dan aturan fitur yang sebenarnya. Jangan menebak perilaku dari nama tombol atau rencana pengembangan.

Artikel perlu menjawab, sesuai kebutuhan fiturnya:

1. Apa kegunaan fitur atau tujuan permainannya?
2. Bagaimana cara kerjanya dalam bahasa sederhana?
3. Bagaimana urutan menggunakan atau memainkannya?
4. Apa arti kontrol, skor, ikon dan hasil yang penting?
5. Kapan selesai, menang, kalah atau bisa mencoba lagi, jika berlaku?
6. Apakah perlu internet, apa yang disimpan, dan apa batasannya?
7. Apa yang dapat dicoba ketika mengalami masalah?

Gunakan ringkasan untuk kegunaan dan cara kerja, langkah bernomor untuk penggunaan, serta catatan untuk aturan dan batasan penting. Pecah menjadi artikel tambahan jika pembahasannya panjang. Tidak semua poin berlaku untuk setiap fitur; jangan mengarang aturan menang pada alat analisis atau menjanjikan sinkronisasi data yang belum tersedia.

Fitur yang masih bertanda Segera hadir hanya dijelaskan sebagai belum tersedia. Jangan menulis tutorial seolah fitur tersebut sudah dapat dimainkan. Jika perilaku berubah atau fitur dihentikan, perbarui artikelnya agar tidak tertinggal.

### Desain dan akses menuju bantuan

- Ikuti komponen, token warna, font, jarak, border dan pola navigasi Maestro Chess yang ada. Jangan menambah gaya atau palet baru untuk tutorial.
- Gunakan menu Bantuan & Dukungan yang sudah tersedia. Jika fitur memerlukan pintasan bantuan kontekstual, hubungkan ke artikel yang benar melalui pola navigasi aplikasi dan sesuai ruang lingkup pekerjaan. Jangan membuat tutorial atau modal panduan kedua sebagai pengganti.
- Jangan menambah tombol bantuan yang belum berfungsi, tautan artikel yang tidak ada, atau layanan dukungan yang seolah bisa menerima laporan padahal belum diimplementasikan.
- Membuka bantuan tidak boleh mereset permainan, laporan, posisi papan atau tab kerja pengguna.

### Checklist sebelum pekerjaan dianggap selesai

- [ ] Panduan tersedia di kelompok fitur yang tepat dan dapat dibuka dari Bantuan & Dukungan.
- [ ] Isi Indonesia dan Inggris lengkap serta menjelaskan perilaku yang sama.
- [ ] Penjelasan telah dicocokkan dengan implementasi, bukan asumsi.
- [ ] UI fitur tidak dipenuhi paragraf tutorial atau kartu petunjuk yang mendorong area utama.
- [ ] Label, status, validasi, peringatan dan aksesibilitas penting tetap dipertahankan.
- [ ] Pencarian bantuan menemukan istilah penting pada artikel baru.
- [ ] Navigasi, collapse, pembacaan artikel dan tampilan ponsel tetap berfungsi.
- [ ] Tes yang relevan, lint dan typecheck dijalankan untuk perubahan kode. Jika mengubah navigasi atau layout, verifikasi juga di browser.

## Pratinjau Kontak & Pelaporan Masalah

Item **Kontak & Pelaporan Masalah** membuka formulir statis dengan folder khusus `kirimPesan/`. Belum ada pengiriman, penyimpanan atau alamat penerima. Lihat [status, batasan, dan prasyarat aktivasi](kirimPesan/README.md) sebelum mengubah fitur ini. Jangan menampilkan klaim berhasil dikirim pada pratinjau.
