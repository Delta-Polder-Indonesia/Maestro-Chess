# Latihan Repertoar

UI disalin langsung dari ChessClub revisi `7871f2415ab60c78765f358bc6d44df003456883`, `src/halaman/LatihanRepertoar/LatihanRepertoar.jsx`. MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba). Lisensi di `public/licenses/chessclub-MIT.txt`. Menggantikan UI adaptasi Maestro sebelumnya atas permintaan pemilik.

## Kepemilikan UI

- `KatalogSumber.jsx` menyalin header, katalog dua kolom, pemilih sisi, pratinjau 210 px, detail garis 380 px dan kartu koleksi dengan papan mini 88 px.
- `LatihanSumber.jsx` menyalin papan kiri dan dasbor kanan, identitas, progres, posisi, akurasi, petunjuk, penilaian, riwayat dan target.
- `TantanganSumber.jsx` dan `StatistikSumber.jsx` menyalin layar tantangan dan statistik sumber.
- `PapanStatis.jsx` menyalin renderer pratinjau sumber, disambungkan ke aset/tema papan Maestro. Tidak memiliki interaksi langkah.
- `SimpulPohon.jsx`, `sumberKonstanta.js` dan `teksSumber.js` berasal dari sumber yang sama. Ikon kembali sumber tersedia lewat pusat ikon Maestro.
- `sumberBersama.jsx` menghubungkan markup profil dan adapter papan interaktif Maestro. Tidak menyalin shell sidebar, router, font, atau dependensi ChessClub.
- `useRepertoarSumber.js` memisahkan state/handler sumber dari markup. Menjaga batas tab tidak aktif, timer, penguncian langkah/penilaian dan API penyimpanan Maestro.
- `LatihanRepertoar.jsx` memilih layar di dalam tab Maestro. Konfirmasi hapus dan notifikasi tetap komponen bersama Maestro. Warna, jarak, radius, ukuran dan label konten fitur mengikuti ChessClub, bukan tema desain baru. Header sumber dengan navigasi aksinya dipulihkan sebagai bagian UI sumber yang diminta.

Tombol Jelajah Buku Pembukaan diganti select daftar nama repertoar atas permintaan pemilik; memilih nama membuka detail repertoar tersebut. Kembali pada koleksi kembali ke beranda Papan; kembali dari sublayar kembali ke koleksi. Identitas tab tetap `latihan-repertoar` dan instance dipertahankan saat pindah menu.

## Data dan aturan

`repertoarLogika.js`, `tantanganLogika.js`, `repertoarStorage.js`, `useKoleksi.js` dan pemuat buku bersama tidak diganti. Koleksi lama tetap dibaca tanpa migrasi atau reset. Buku lokal Maestro berasal dari lichess-org/chess-openings (CC0), dimuat melalui `src/modul/analisis/garisPembukaan.js` dengan percobaan ulang saat galat.

SRS hanya berubah setelah penilaian eksplisit. Interval awal Lagi 10 menit, Sulit 1 hari, Baik 3 hari, Mudah 7 hari, plafon setahun, matang 21 hari. Sesuai UI sumber, jawaban benar menampilkan empat nilai; jawaban salah menampilkan langkah buku dan tombol Ulangi yang menjadwalkan Lagi. Tidak ada tombol Lihat jawaban tambahan dari UI lama. Promosi diterima berdasarkan asal/tujuan dan posisi mengikuti langkah buku.

Tantangan memakai 30 detik per langkah, 10 poin dasar dan bonus 5 poin dalam 3 detik. Salah, waktu habis atau semua benar mengakhiri percobaan. Tidak menulis jadwal SRS. Timer dihentikan saat tidak aktif, tetapi batas Date.now tetap berjalan dan diperiksa ketika kembali. Rekor baru ditulis saat akhir, terpisah dari SRS. Statistik dan pratinjau hanya membaca.

Penyimpanan lokal tetap IndexedDB `maestro-repertoar-v1`, cermin localStorage `maestro.repertoar.v1`, rekor `maestro.repertoar.tantangan.v1`. Snapshot digabung menurut waktu dan tombstone. Operasi memakai antrean dan Web Locks jika tersedia. Jika kedua backend gagal, UI tidak mengaku simpan/hapus berhasil. Tanpa Web Locks, perlindungan antrean hanya dalam satu tab. Tidak ada sync akun, impor PGN atau ekspor cadangan. Membersihkan data situs menghapus koleksi.

## Verifikasi

Tes aturan/penyimpanan tetap di `tests/repertoar.test.mjs` (termasuk `hapusRepertoar` beserta tombstone-nya). Tes UI sumber dan state ada di `tests/repertoar-ui-sumber.test.mjs`; tes dialog Buat | Masuk di `tests/repertoar-baru.test.mjs`. Guard i18n di `tests/repertoar-teks.test.mjs` memastikan setiap kunci teks yang dipakai source ada di kamus id dan en, dan kedua kamus selalu setara. Pengujian browser mencakup katalog, pratinjau, simpan koleksi, langkah nyata, penilaian, statistik, batas waktu tantangan saat tersembunyi, reload dan konfirmasi hapus. Hasil lokal bukan bukti deployment produksi.

## Tab dasbor latihan

Atas permintaan pemilik, dasbor latihan menggunakan tab Latihan, Langkah dan Progres. Header pembukaan, sisi dan progres singkat tetap terlihat. Latihan berisi posisi, petunjuk, hasil dan penilaian. Langkah berisi riwayat sesi. Progres berisi akurasi dan target. Tab hanya state tampilan lokal, tidak mengganti kartu, FEN, status jawaban atau jadwal SRS. Navigasi keyboard mendukung panah kiri/kanan, Home dan End dengan roving tabindex. Tantangan dan katalog tidak diubah.

## Akhir sesi latihan

Setelah kartu terakhir dinilai dan penyimpanan berhasil, papan tetap menampilkan FEN terakhir dalam keadaan terkunci. Posisi tetap menunjukkan jumlah akhir dan riwayat tidak dikosongkan. Satu tombol Kembali ke repertoar tersedia di footer dasbor, di luar tab, menuju detail jalur yang terakhir dilatih (`pembukaan`), bukan kartu selesai pengganti papan. Untuk latihan massal, tombol membuka jalur terakhir dan membersihkan antrean massal. Bila jalur sudah tidak tersedia, kembali ke koleksi. Penjadwalan tetap membutuhkan penilaian eksplisit; kegagalan simpan tidak mengakhiri latihan.

Ringkasan jumlah jalur/jatuh tempo dan panel Pohon cabang di koleksi dihapus atas permintaan pemilik. Koleksi langsung menampilkan kartu. Aturan pengelompokan, penyimpanan, statistik, dan tombol Latih jatuh tempo di header tidak berubah.

Header judul, kembali, select daftar repertoar, dan deretan aksi kini tampil di semua halaman — termasuk koleksi — atas permintaan pemilik saat redesain beranda. Koleksi tanpa kartu jalur menampilkan empty-state: pesan "Belum ada jalur untuk dilatih." dengan tombol hijau Tambah jalur dan tombol outline Buat / Masuk repertoar. Pada kartu jalur, klik nama membuka detail garis; tombol hijau Latih langsung memulai latihan bila ada yang jatuh tempo (bila tidak, membuka detail dengan pesan "Belum jatuh tempo" — tanpa memulai latihan kosong yang langsung kalah); Tantangan tetap outline; Hapus dinafikkan jadi teks kecil agar tidak bersaing dengan aksi latihan. Header [Tambah jalur] diturunkan menjadi outline netral supaya tiap layar hanya punya satu tombol hijau terisi — aksi utamanya: Latih di koleksi, Simpan ke repertoar di tambah, Mulai latihan di detail.


## Repertoar Buat | Masuk

`RepertoarBaru.jsx` adalah dialog gaya login "Buat | Masuk": satu field Nama (dengan datalist saran nama repertoar yang sudah ada), pilihan sisi radio, lalu dua tombol — Buat dan Masuk. Buat memvalidasi nama, memangkas dan membatasi 100 karakter, menolak nama yang sudah dipakai repertoar lain (tanpa peduli huruf besar/kecil) agar Masuk tetap unik, mengunci submit ganda, dan tidak mengaku berhasil ketika penulisan gagal. Masuk membandingkan nama tanpa memedulikan huruf besar/kecil: nama yang cocok membuka repertoar itu, nama asing menampilkan galat inline; tombol Masuk dinonaktifkan bila belum ada repertoar. Dialog memakai `components/ui/DialogFormulir.jsx` dan primitive dialog bersama, tanpa CDN, font eksternal atau skrip global. Escape selalu bisa menutup; klik luar hanya menutup selama isian masih kosong, sehingga isian terisi terlindungi dari ketukan tidak sengaja dan pengguna HP tidak terjebak. Menutup tidak membuat data. Dialog disembunyikan ketika fitur tidak aktif; pemicunya tombol empty-state dan opsi "＋ Repertoar baru…" di select header, dengan pembukaan otomatis sekali saat koleksi benar-benar kosong setelah pemuatan.

Metadata disimpan dalam field tambahan `repertoar` di snapshot versi 1 yang sudah ada, melalui `simpanRepertoarKosong` dan `bacaKoleksiRepertoar`. Tidak membuat kartu FEN atau jadwal SRS palsu. Snapshot lama tanpa field ini tetap dibaca. Merge, antrean, Web Locks, IndexedDB/cermin lokal, serta tombstone dipakai bersama data lama. Operasi kartu mempertahankan metadata. Menghapus repertoar kosong dari kartu metadata memakai konfirmasi bersama dengan jumlah posisi nol. Repertoar berisi jalur dihapus dari halaman detailnya: konfirmasi menampilkan jumlah posisi sebenarnya, lalu `hapusRepertoar` menombstone metadata beserta seluruh `lineId` miliknya sekaligus — jalur global tidak tersentuh dan penambahan ulang jalur yang sama kelak tetap bisa (kartu baru berstempel lebih baru daripada tombstone). Versi aplikasi lama yang masih menulis format tanpa metadata belum menjamin retensi metadata baru, jadi jangan memakai versi lama untuk menulis bersamaan.

Koleksi menampilkan nama dan sisi yang tersimpan, dengan keterangan belum ada jalur untuk kartu kosong. Penambahan jalur kini menempel ke repertoar yang sedang terbuka: kartu dibuat membawa field `repertoarId` sehingga repertoar bernama benar-benar memiliki jalur (repertoar tanpa jalur tetap tampil sebagai kartu ringkasan). Sisi repertoar otomatis menjadi sisi yang dipilih pada layar tambah. Jalur global yang sudah ada bisa diklaim ke repertoar aktif — jadwal SRS ikut karena kartunya sama, hanya kepemilikan yang berpindah; jalur yang sudah dimiliki repertoar lain ditolak dengan pesan jujur, karena satu jalur tetap hanya bisa milik satu repertoar (id kartu = `lineId:ply`, jadwalnya memang tunggal). Detail repertoar bernama menampilkan garis miliknya sendiri — dikelompokkan dari kartunya — atau ringkasan posisi awal bila belum ada jalur; tanpa repertoar aktif, papan posisi awal tetap sesuai. Jalur lama tetap dapat dibuka, dilatih dan dihapus seperti sebelumnya. Metadata kosong tidak dimasukkan ke statistik latihan.

Pada koleksi kosong benar-benar tanpa apa pun, pembukaan pertama langsung menampilkan dialog (sekali per muat). Pintu Repertoar baru selalu tersedia: opsi "＋ Repertoar baru…" di select header dan tombol Buat / Masuk repertoar pada empty-state — menutup dialog tidak menghilangkan pintu masuknya.

Sesudah Buat berhasil disimpan, langsung masuk ke halaman tambah jalur (katalog pembukaan) atas permintaan pemilik, bukan ke detail repertoar dan tidak berhenti di koleksi. Latihan dan tantangan dinonaktifkan selama belum ada jalur. Repertoar tersimpan dapat dibuka kembali melalui nama pada kartu koleksi atau select daftar repertoar di header. Tidak menambahkan editor atau mekanik jalur baru.

Statistik memakai select cakupan "Semua repertoar" atau satu repertoar bernama di header halaman statistik. Cakupan memfilter kartu sebelum ringkasan dihitung, sehingga repertoar bernama punya statistik sendiri sementara kartu global tetap masuk cakupan "Semua repertoar"; daftar per pembukaan ikut terfilter mengikuti cakupan.
