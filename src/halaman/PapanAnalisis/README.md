# Papan Analisis

Fitur Papan Analisis dibuka dari beranda Papan dan memakai papan interaktif,
preferensi papan, aturan chess.js, serta dialog promosi yang sudah ada. Setiap
tab memiliki jalur langkah sementara: navigasi memilih posisi sebelumnya dan
langkah baru dari tengah mengganti kelanjutan. Posisi dan langkah tidak disimpan
setelah halaman dimuat ulang.

Panel kanan menampilkan susunan Analisis, Database, Anotasi, Info, notasi dan
navigasi. Info menunjukkan FEN dan PGN posisi saat ini. Tab Engine sudah
terhubung ke konteks mesin bersama: tombol putar memuat/menghentikan engine,
tombol urutkan membuka daftar engine untuk dipilih tanpa meninggalkan panel,
dan tombol Kelola Engine membuka layar Engine untuk mengatur kedalaman. Panel
Report, Anotasi, dan Database sudah terhubung; Log belum terhubung. Tab Engine kini menampilkan
evaluasi MultiPV nyata dari posisi aktif (skor dan PV SAN), bukan data contoh.
Header menampilkan evaluasi, depth, nodes, waktu, serta kecepatan kn/s dari
informasi UCI engine bila tersedia; angka tidak disimulasikan.

Ukuran papan mengikuti wadah melalui hook bersama dengan Teka-Teki, termasuk
batas tinggi dan lebar. Papan Analisis mengizinkan ukuran di bawah 320 piksel
untuk layar sempit; batas minimum Teka-Teki tetap 320 piksel. Report Analisa
masih memakai perhitungan ukurannya sendiri dan belum dimigrasikan ke hook ini.

Panel kanan mengikuti susunan visual referensi en-croissant: tab utama,
subtab vertikal, panel notasi, navigasi dan tampilan editor FEN. Tombol kontak
engine (putar, daftar engine, Kelola Engine), Report, dan Anotasi sudah aktif;
Database sudah terhubung; Log belum terhubung. Kontrol Log yang belum tersedia
tetap ditampilkan di tempatnya dalam keadaan nonaktif agar siap dihubungkan
pada pembaruan berikutnya. Editor posisi menyediakan FEN, tombol Mulai/Kosong, giliran, hak rokade, dan palet 12 bidak yang memakai set bidak papan. Data report tidak diisi angka palsu.

Analisa live berada di `logika/analisaPapan.js`: hook memakai worker engine
bersama dari `MesinProvider` (tidak membuat worker kedua), membatasi pencarian
sesuai pengaturan Engine (`mode`, kedalaman, waktu atau nodes), lalu
menormalkan skor ke sudut pandang Putih dan mengubah PV UCI menjadi SAN dengan
chess.js. Jumlah 1–5 baris MultiPV diatur di nav Engine dan ditampilkan sebagai
tabel bergaya PeshkaChess: kolom **Langkah** (SAN PV[0], tombol yang menerapkan
langkah ke papan), **Evaluasi** (skor Putih), **Balasan** (SAN PV[1], respon
lawan yang diantisipasi engine), dan **Kedalaman**; titik warna sebelum langkah
mengikuti mutu baris dibanding baris terbaik (selisih ≤1 pion `ok`, ≤3 pion
`mi`, selebihnya `bl`), sedangkan baris pertama tetap dianggap terbaik
(urutan MultiPV). Tooltip tiap baris berisi PV bernomor penuh. Mengubah
posisi atau jumlah baris membatalkan pencarian lama sebelum yang baru dimulai,
dan mematikan engine membersihkan hasil posisi aktif. Report menggunakan worker
terpisah agar analisa live tetap berjalan. Tombol sematkan engine sudah
terhubung; Log tetap belum terhubung; Database sudah terhubung.

Saat engine menyala dan **Evaluation Bar** aktif, papan kiri menampilkan
bilah evaluasi yang sama dengan Report Analisa — komponen `Evaluation` di
`src/halaman/Analisa/komponen/game/evaluation.jsx` dipakai ulang lewat kontrak
`size`/`white`/`whiteMoving`/`advantage`, jadi angka dan tampilannya identik,
bukan komponen kedua — dan panah jalur terbaik. Baris pertama MultiPV digambar sebagai satu panah; opsi
**Panah Berantai** di Pengaturan → tab Panah (adopsi En Croissant
"Consecutive Arrows"; sakelar tersimpan sebagai preferensi global, bawaan
mati) menyambung jalur engine terbaik hanya bila bidak yang sama bergerak
lagi berturut-turut (ply 0, 2, 4), maksimal tiga panah dan rantai berhenti
segera setelah bidak berbeda bergerak. Panah
digambar oleh lapisan panah `PapanInteraktif` yang sudah dipakai Teka-Teki,
mewarisi token `--bestArrow`, dan ikut hilang saat engine dimatikan atau posisi
berubah.

Kursor di atas petak sasaran langkah sah (sesudah bidak dipilih) atau di atas
baris tabel engine menggambar satu panah gelap transparan untuk balasan lawan
— PV[1] dari baris MultiPV terkait, padanan "answerpv" PeshkaChess saat
hover — lewat prop `panahBalasan` pada papan yang sama. Baris hanya
memberi panah bila hasil pencarian adalah posisi yang sedang tampil (baris
berasal dari posisi lain yang kedaluwarsa tidak pernah digambar).

**Umpan Balik Langkah (Move Feedback)** di Pengaturan → tab Langkah (sakelar
tersimpan sebagai preferensi global, bawaan menyala) mengendalikan paket
PeshkaChess penuh ini. Mematikannya mengembalikan tabel MultiPV dan
menyembunyikan chip eval/panah balasan.

Subtab Pengaturan pada panel Engine mempertahankan kontrol mode pencarian,
jumlah garis, utas, dan Hash. Kartu **Pengaturan papan** di bawahnya memberi
akses cepat ke **Evaluation Bar**, **Engine Line**, **Suggestion Arrow**, dan
**Move Feedback** melalui toggle OFF/ON. Semuanya menyala secara bawaan untuk
mempertahankan tampilan sekarang dan tersimpan sebagai preferensi. **Engine
Line** hanya menyembunyikan tabel PV; engine tetap berjalan untuk evaluasi dan
panah.

**Satu paket PeshkaChess untuk klik DAN seret**: bidak yang dipilih (klik)
maupun diangkat (seret) sama-sama mendapat chip eval pada petak tujuan sah,
titik sasaran, dan — lewat hover petak tujuan — panah gelap balasan lawan
("answerpv" PeshkaChess). Saat seret, hover dilaporkan dari jalur
`elementFromPoint` pada akar papan (pointer capture menekan `mouseover`),
sehingga perilakunya seragam dengan mode klik; tidak ada paket bantuan
terpisah seperti "Bantuan Langkah" ChessClub yang dulu hidup berdampingan.

## Editor posisi

Editor memakai draft terpisah: posisi yang belum lengkap tetap dapat disusun,
dan engine live dihentikan sementara editor terbuka. Pilih bidak palet lalu
petak, seret dari palet, atau pindahkan bidak di papan. Bidak dapat dihapus
dengan menyeretnya keluar atau tombol Delete/Backspace saat petak fokus.
FEN dapat ditulis langsung; teks yang belum dapat dibaca tidak mengubah papan.
Tutup editor menerapkan posisi hanya setelah validasi; posisi tidak valid tetap
di editor dengan pesan kesalahan. Mulai memulihkan posisi standar dan Kosong
mengosongkan papan draft. Perubahan papan membersihkan en passant dan hak rokade
yang tidak lagi memiliki raja/benteng yang sesuai.

Menerapkan posisi yang berbeda menjadikannya akar baru dan menghapus jalur,
anotasi, dan cache evaluasi sebelumnya, seperti `setFen` di En Croissant;
menutup posisi yang tidak berubah mempertahankan riwayat. Nomor langkah dan PGN
mengikuti giliran dan nomor pada FEN akar. Posisi editor hanya sementara.

## Tab Report

Kartu akurasi dan ACPL diperbarui tanpa menekan **Buat report**. Skor posisi
awal memakai hasil engine bila tersedia, atau +15 cp dari sudut Putih bila
belum tersedia (termasuk FEN awal dengan Hitam melangkah). Seperti En Croissant,
setiap posisi sesudah langkah yang memiliki skor dibandingkan dengan skor
terakhir yang tersedia; posisi tanpa skor tidak dihitung. Jika ada celah,
selisihnya dapat mencakup beberapa ply, tetapi diatribusikan ke langkah dengan
skor berikutnya: itu perkiraan, bukan penilaian langkah terisolasi. Jumlah
langkah yang dinilai menunjukkan cakupan, bukan jumlah pasangan tanpa celah.

Untuk kartu, hanya skor final pencarian live yang disimpan, satu kali per FEN
dan konfigurasi engine; info sementara dan batas upper/lowerbound tidak dipakai.
Skor stabil dipertahankan saat navigasi ulang, sedangkan grafik tetap mengikuti
info live. Perubahan konfigurasi engine atau posisi akar menghapus cache skor.
Hasil report yang selesai melengkapi posisi tanpa skor stabil, dan dapat mengubah
statistik; skor stabil live tetap berprioritas. Mematikan engine menampilkan —,
dan menghidupkannya kembali memakai skor yang masih tersimpan. Mate 0 berarti
pihak yang bergilir sudah skakmat (±1000 cp), tidak disamakan dengan 0 cp;
ini berbeda dari normalisasi mate 0 pada versi referensi En Croissant yang
memakai `Math.sign(0)`. Akurasi adalah rata-rata harmonik dan ACPL rata-rata
aritmetik: keduanya dapat membaik ketika langkah bagus ditambahkan.

Grafik CP/WDL diperbarui dari analisa live ketika engine menyala. Setiap titik
menggunakan hasil engine untuk posisi yang pernah dianalisis; posisi tanpa hasil
tetap kosong. WDL memakai angka UCI engine (bila tersedia), bukan perkiraan CP;
posisi skakmat atau remis yang terdeteksi memakai hasil aturan catur. Grafik
menggunakan area kontinu berukuran 150 px: CP berskala tetap dan WDL terdiri
atas area Putih/Seri/Hitam. Celah internal tetap kosong; ujung yang belum
dievaluasi menahan nilai terakhir secara visual, tanpa mengklaim hasil pada
posisi itu. Garis vertikal menandai posisi aktif; klik atau fokus titik untuk
melihat data dan berpindah posisi. Posisi awal tetap tersedia sebagai titik grafik live. Penanda fase
permainan En Croissant belum diterapkan.

Tombol **Buat report** menganalisis seluruh jalur dengan worker terpisah
(`logika/laporan.js`), sehingga analisa live tidak terhenti. Progres dan tombol
Batal tampil selama proses. Report memakai engine, hash, utas, skill, Elo,
dan batas pencarian dari pengaturan Engine. Report menggunakan sekurangnya dua
kandidat untuk klasifikasi (atau jumlah MultiPV lebih besar bila dipilih).
Evaluasi kandidat dan deteksi pengorbanan
mendukung klasifikasi enam anotasi, menggunakan aturan bersama yang mengacu
pada En Croissant. Anotasi manual tetap berprioritas dan tidak ditimpa;
tabel report menghitung kualitas engine, bukan NAG manual. Anotasi otomatis ditampilkan sementara dan ikut
pada PGN yang diekspor, tetapi tidak mengubah anotasi manual. Laporan juga
melengkapi perhitungan akurasi dan ACPL per warna. Hasil report dibatalkan bila jalur
berubah; analisa posisi lain baru terisi setelah dikunjungi atau report selesai.
Klasifikasi adalah perkiraan engine, bukan penilaian pasti.

## Tab Anotasi

Setiap langkah menyimpan satu NAG dan satu komentar (`posisi.js`). Tombol NAG
dasar, simbol keunggulan, dan simbol lanjutan menimpa atau menghapus anotasi
langkah aktif (`logika/anotasi.js`); posisi awal tidak bisa dianotasi. Komentar
ditulis di textarea, dan toolbar memformat pilihan sebagai markah Markdown
(tebal, miring, garis bawah, coret, heading, kutipan, daftar, tautan) tanpa
dependensi baru. NAG tampil di notasi, komentar tampil sebagai tooltip langkah,
dan keduanya ikut tertulis di PGN pada Simpan/Bagikan/Salin PGN serta tab Info.
Simbol yang bukan sufiks SAN disimpan sebagai markup komentar PGN
`[%maestro_nag ...]`; aplikasi lain dapat membacanya sebagai komentar, bukan
selalu sebagai NAG. Filter glif atau markup tambahan dapat membuang markup ini.


## Database lokal

Pilih Grandmaster pada tab Database untuk mengunduh dan mengindeks PGN A00 dan
A01 dalam Web Worker. A02 tidak dimuat karena identik dengan A00; sumber yang
byte-nya identik juga disaring dengan SHA-256. Partai berbeda yang kebetulan
berisi permainan yang sama tidak dideduplikasi. Indeks dan cache 16 posisi hanya
berada di memori worker dan tidak disimpan persisten. Worker dihentikan saat
layar Papan Analisis tidak aktif atau pilihan berpindah dari Grandmaster; saat
Grandmaster dibuka lagi, PGN perlu diunduh dan diindeks ulang. File PGN dan
indeks disimpan di memori, sehingga beban memori dan waktu impor dapat tinggi.
Galat impor/worker menampilkan **Coba ulang**; percobaan baru memulai worker dan
indeks dari awal. Partai yang tidak dapat dibaca dilewati
dan jumlahnya ditampilkan; data tanpa langkah tetap dihitung pada posisi
awalnya sebagai akhir partai. Hasil belum selesai dihitung dalam total tetapi
tidak dalam kolom menang atau seri.

Pencarian menggunakan posisi empat field FEN (termasuk giliran, hak rokade,
dan en passant), memilih kandidat dengan dua hash lalu memverifikasi posisi
melalui replay. Hasil mencakup satu kemunculan pertama per partai. Tabel partai
menampilkan 20 per halaman dan memilih partai membuka tab analisis baru. Tab
baru memuat jalur utama dan posisi awal PGN, bukan variasi, komentar, header,
atau anotasi; tab tersebut dan indeks tidak dipulihkan setelah reload. Asal dan
lisensi dataset Grandmaster yang tersedia di repositori belum diverifikasi.

## Sumber Lichess (Opening Explorer)

Sumber **Lichess Semua** dan **Lichess Masters** pada tab Database mengambil
statistik langsung dari Lichess Opening Explorer
(`explorer.lichess.ovh`), tanpa menyimpan PGN:

- `lichess` (seluruh partai lichess.org) mendukung filter **kecepatan**
  (bullet, blitz, rapid, classical, correspondence) dan **rating**
  (0–999, 1000–1199, 1200–1399, 1400–1599, 1600–1799, 1800–1999,
  2000–2199, 2200–2499, 2500+). Pilihan adalah bucket rata-rata rating kedua
  pemain, bukan batas minimum. Keduanya
  opsional dan hanya berlaku untuk Lichess Semua.
- `masters` (partai catur elite over-the-board) tidak mengenal filter
  kecepatan/rating, sehingga kedua pilihan dinonaktifkan (dengan keterangan
  di UI dan tooltip) saat Masters dipilih; sumber ini menampilkan partai master
  teratas untuk posisi aktif.

Tabel Statistik merender langkah, total, putih, seri, hitam dari respons
per langkah, diurutkan menurun berdasarkan total, dan tombol langkah sama
dengan sumber lokal (menerapkan SAN ke posisi). Jumlah pertandingan pada
bilang toolbar adalah total putih + seri + hitam. Tab Partai menampilkan
partai teratas/terbaru dari respons (hingga 15 partai master untuk Masters;
4 partai terbaru untuk Lichess Semua, sesuai batas maksimum API) dan membuka
partai di lichess.org pada tab baru. Permintaan dibatalkan saat posisi berubah, hasil di-cache di memori
tab (maksimal 30 entri, TTL 5 menit, tidak persisten) untuk query anonim;
permintaan bertoken tidak memakai cache bersama. Kegagalan tidak di-cache.
Hasil dari permintaan yang dibatalkan tidak boleh menulis state/cache.
Statistik dan jumlah lama disembunyikan saat query berubah atau gagal.
Galat HTTP, jaringan, atau respons tidak valid menyediakan Coba ulang di
area status yang sama. Respons memvalidasi hitungan serta SAN/UCI terhadap FEN. Domain
`explorer.lichess.ovh` tercantum di `connect-src` pada `vercel.json`.

### Token API opsional dan batas verifikasi

Tanpa token, permintaan dicoba secara anonim. HTTP 401/403 ditampilkan sebagai
penolakan akses; bukan bukti bahwa semua pengguna selalu memerlukan token.
Di sub-tab **Opsi** (khusus sumber Lichess) terdapat kolom **Token API
Lichess** yang disimpan hanya di `localStorage` peramban Anda — tidak pernah
masuk kode sumber, tidak dikirim ke pihak lain selain `explorer.lichess.ovh`,
dan bisa dihapus kapan pun lewat tombol Hapus. Token dibuat di
<https://lichess.org/account/oauth/token> **tanpa scope** (biarkan semua
sakelar mati), lalu diterapkan dengan tombol Terapkan (atau Enter / pindah
dari kolom). Hanya permintaan dengan token terisi yang menyertakan
`Authorization: Bearer <token>`; token hanya berlaku di browser dan asal
situs ini. Jangan tempel token di perangkat bersama.

Tes otomatis memakai fetch mock, termasuk respons terlambat yang mengabaikan
abort. Koneksi nyata/CORS dari browser ke Explorer belum diverifikasi dalam
lingkungan pengerjaan yang membatasi host keluar. CSP sudah mengizinkan host,
tetapi kelolosan build dan tes mock tidak membuktikan API dapat diakses langsung.

## Rambu peraturan dan hasil terminal

Rambu menggunakan posisi dan jalur hingga indeks aktif, dibangun kembali dengan
chess.js. Skakmat menyebut pemenang dan pihak kalah; skak ditampilkan terpisah.
Stalemate, materi tidak cukup, pengulangan lima kali dan 75 langkah tanpa gerak
pion/tangkapan ditandai draw otomatis (skakmat didahulukan). Pengulangan tiga
kali dan 50 langkah pada posisi saat ini adalah hak klaim, bukan draw otomatis,
meskipun `chess.js.isDraw()` mencakup keduanya. Lima kali dihitung dari posisi
FEN yang dinormalisasi chess.js, termasuk giliran, hak rokade dan en passant
legal; jam setengah langkah diambil dari FEN. Impor FEN/editor tidak memiliki
riwayat sebelum akar, sehingga tidak dapat membuktikan pengulangan sebelumnya.

Mode ini adalah papan analisis, bukan permainan aktif, jadi tidak menyediakan
aksi klaim remis. Hasil terminal yang otomatis (stalemate, materi tidak cukup,
pengulangan lima kali, atau 75 langkah) dan skakmat langsung dicatat di bawah
notasi sebagai seri atau kemenangan. Hak klaim tiga kali pengulangan dan 50
langkah tetap bukan hasil otomatis; fitur klaim remis akan ditempatkan di mode
Main Catur saat mode bermain itu dikembangkan. Deteksi materi
mengikuti `isInsufficientMaterial()` chess.js, bukan pembuktian umum seluruh
posisi mati menurut aturan FIDE.

Ringkasan kualitas langkah report memakai `parseMove` Report Analisa pada
seluruh jalur, termasuk posisi akar sebagai pembanding dan buku pembukaan yang
sama bila tersedia. Tiap langkah yang berhasil dinilai diberi kategori di
notasi; tabel menghitung kategori engine per warna, terpisah dari NAG manual.
Kategori paksa dihitung tersendiri dan kritis masuk hitungan terbaik seperti
Report Analisa. Angka `dinilai/total` menunjukkan bila skor engine tidak cukup
untuk menilai semua langkah. Hasil mengikuti engine dan batas pencarian yang
dipilih; ini tidak menjamin hasil identik jika konfigurasi atau hasil engine
berbeda. Mengubah jalur atau pengaturan membatalkan hasil lama.

## Editor Info partai

Header PGN disimpan di pemilik state papan, bukan sebagai placeholder panel.
Nama pemain, Elo, event, lokasi, tanggal, babak dan hasil dapat diedit. FEN
mengikuti posisi aktif; menerapkan FEN valid mereset jalur. PGN memakai seluruh
jalur (navigasi tidak memotong ekspor), metadata, komentar, dan NAG. Tombol
Perbarui memvalidasi sebelum mengganti state, sehingga kegagalan tidak mengubah
partai. Salin PGN di Info menyalin isi editor; ekspor berkas memakai data yang
sudah diterapkan beserta filter. Filter mengubah keluaran PGN, bukan data papan.
Perubahan masih bersifat sesi: unduh PGN untuk menyimpan secara permanen.

Belum setara penuh dengan InfoPanel En Croissant: model posisi masih satu jalur,
bukan pohon RAV. Impor variasi ditolak secara eksplisit untuk mencegah kehilangan
cabang. Belum ada pemilih berkas multi-partai, reload berkas lokal, pencarian
nama pembukaan pada input FEN, atau impor gambar. Statistik kedalaman/jumlah
langkah hanya merujuk jalur tunggal; tidak ditampilkan angka variasi palsu.

## Tahap 1A — model pohon variasi (belum dihubungkan ke UI)

`logika/pohonPosisi.js` adalah modul murni, tanpa React/storage/engine/parser.
Dokumen `GameTree` berisi `rootId`, `currentNodeId`, `nodes` dan `headers`.
Setiap `MoveNode` memiliki `id`, `parentId`, `san`, `fen`, `comment`, `nags`,
`children`; koordinat langkah dan `klaimDraw` bersifat opsional. Root menyimpan
FEN kanonis, SAN/parent null. `children[0]` adalah kelanjutan utama di simpul
itu, sisanya variasi dari posisi yang sama. Header dicopy; nilai harus string.

Kontrak API:

- `buatPohon(fen?, headers?)` membuat root; default posisi standar.
- `tambahLangkahPohon(tree, nodeId, langkah)` menerima SAN atau objek
  `{from,to,promotion}`. Mengembalikan tree dengan anak aktif; alternatif baru
  ditambahkan tanpa memotong subtree. Langkah yang sama memilih ID anak lama.
  Melanjutkan simpul dengan klaim remis membersihkan klaim induk tersebut.
- `pilihSimpul(tree, nodeId)` hanya mengganti penunjuk aktif.
- `ubahAnotasiSimpul(tree, nodeId, {comment?, nags?})` menyalin array NAG;
  tidak mengizinkan perubahan topologi/FEN lewat patch anotasi.
- `promosikanVariasi(tree, childId)` memindahkan anak ke indeks 0 di induknya
  saja. Urutan saudara lain, semua ID, anotasi, subtree dan penunjuk aktif tetap.
- `jalurKeSimpul(tree, nodeId?)` menghasilkan root sampai simpul (default aktif).
- `jalurUtama(tree)` menghasilkan root lalu semua anak indeks 0 sampai daun.
- `validasiPohon(tree)` mengembalikan `true` atau melempar Error: bentuk data,
  identitas, induk-anak dua arah, keunikan anak/langkah, keterjangkauan, siklus,
  FEN kanonis, SAN legal dan kecocokan koordinat/FEN diperiksa. Traversal
  iteratif. Mutasi/selector publik memvalidasi input; belum dioptimalkan untuk
  pemanggilan hot-path UI pada dokumen besar.

Semua operasi immutable dan melempar Error pada input salah tanpa perubahan
parsial. ID deterministik lokal dokumen, bukan FEN/indeks langkah. Posisi yang
sama lewat dua jalur tetap dua simpul. Subobjek yang tidak berubah boleh dibagi
referensinya; keluaran selector simpul adalah view read-only, bukan deep clone.

`adaptasiJalurTunggal(tree)` menghasilkan:

- `riwayat`: leluhur simpul aktif, lalu kelanjutan utama dari simpul itu;
- `indeks`: posisi simpul aktif di `riwayat`;
- `riwayatLeluhur`: root sampai aktif saja, untuk aturan pengulangan/repetisi.

Entri adaptor memakai `komentar`, `nag`, koordinat, `klaimDraw` bila ada,
serta `nodeId`. Koordinat diturunkan kembali dari langkah legal sehingga model
minimal tanpa koordinat tetap kompatibel. Entri adaptor merupakan objek baru,
bukan state kedua yang dimutasi bersama pohon. Jangan gunakan masa depan pada
`riwayat` tampilan untuk menghitung repetisi.

Tahap ini **tidak** mengubah `posisi.js`, state/UI papan, Database, parser atau
serializer PGN. Impor PGN bercabang di editor tetap ditolak. Parser/ekspor
rekursif adalah Tahap 1B, dan pemasangan state/UI memerlukan tahap integrasi
tersendiri. Tes unit memeriksa pohon/adaptor; belum ada klaim integrasi UI pohon.

## Pemisahan panel — Langkah 1 (Info)

`komponen/info/PanelInfo.jsx` menyusun seluruh tampilan Info (metadata inline,
editor FEN/PGN, opsi keluaran, statistik dan pesan galat); `MetadataPartai.jsx`
berada di folder yang sama. Komponen Info terkontrol dan menerima nilai serta
callback dari `PanelAnalisis.jsx`, termasuk kelas gaya bersama. Tidak ada
perubahan markup/CSS atau parser/ekspor pada ekstraksi ini.

State partai/header tetap di `PapanAnalisis.jsx`. Draft FEN/PGN, galat dan opsi
PGN tetap di `PanelAnalisis.jsx` agar umur state tidak berubah ketika tab Info
unmount, dan opsi tetap dipakai bersama oleh Simpan/Bagikan/menu Salin PGN.
Jangan membuat salinan state partai/opsi ekspor di dalam komponen tampilan.
Panel Anotasi, Engine/Report, dan Notasi belum diekstrak; Database dipisahkan
pada Langkah 2 berikut.


## Pemisahan panel — Langkah 2 (Database)

`komponen/database/PanelDatabase.jsx` adalah satu unit tampilan untuk pemilih
sumber, filter, statistik, pembukaan lokal, daftar partai/pagination dan opsi
token Lichess. Helper TabelStatistik/TabelPembukaan berada di berkas yang sama,
bukan dipecah per tombol. Markup, kelas CSS, ID token dan kondisi disabled tetap.

State sumber/filter/database lokal/subtab/token dan ketiga hook Database tetap
di `PanelAnalisis.jsx`; hasil, cache, worker, pembatalan serta aktivasi query
saat berpindah tab tidak dipindahkan atau diubah. Komponen baru terkontrol
melalui props. Strip subtab yang sama disuplai sebagai node React, dan kelas
tombol bersama diteruskan melalui `gaya`. Tidak ada salinan state hasil/filter
di dalam view. Handler SAN ke papan dan buka partai tetap milik induknya.

Tes regresi memeriksa pilihan Grandmaster, hasil/halaman dan callback lokal,
filter Lichess, subtab/hasil, serta draft token dan ID yang tetap setelah view
Database unmount/remount. Ini tidak menambahkan uji jaringan Explorer nyata.

## Pemisahan panel — Langkah 3 (Anotasi)

`komponen/anotasi/PanelAnotasi.jsx` menyusun pemilih NAG utama/tambahan/lanjutan
serta toolbar dan textarea komentar sebagai satu unit terkontrol. Markup dan
kelas CSS dipertahankan. State perluasan simbol, ref textarea, guard dan handler
penyuntingan/pemulihan seleksi tetap di `PanelAnalisis.jsx`; helper format di
`logika/anotasi.js` tidak berubah. Komentar langsung memperbarui data langkah
melalui callback yang sama, bukan draft lokal baru di view.

`riwayat`, override NAG pengguna dan penggabungan NAG laporan tetap dimiliki
`PapanAnalisis.jsx`. Unmount view saat berganti tab tidak mereset komentar atau
perluasan simbol. Tes regresi memeriksa persistensi lintas tab, isolasi komentar
per langkah, toggle simbol, kondisi akar nonaktif dan wiring toolbar komentar.
Pemulihan fokus/seleksi DOM nyata belum diuji melalui browser dalam ekstraksi ini.
Engine/Report dan Notasi/Navigasi masih belum diekstrak.

## Pemisahan panel — Langkah 4 (Engine/Pengaturan/Report/Log)

`komponen/analisis/PanelEngine.jsx`, `PanelPengaturanMesin.jsx`, `PanelReport.jsx`
dan `PanelLog.jsx` menampung empat unit tampilan terkontrol, bukan komponen per
slider/tombol. Helper ringkasan nodes dan SegKonsol ikut unit terkait; grafik
Report tetap menggunakan `komponen/grafikLaporan.jsx`. Markup dan kelas CSS tetap.

Context mesin, state subtab/menu/pin/grafik/filter log/draft hash serta handler
on/off, perubahan opsi dan commit hash tetap di `PanelAnalisis.jsx`. Fasad mesin
tetap diimpor dari induk; view menerima daftar/lookup yang sama lewat props.
Hook live, penilaian anak, laporan dan state evaluasi tetap di `PapanAnalisis.jsx`;
lifecycle worker di logika terkait tidak diubah. Pergantian tab panel bukan
penonaktifan tab kerja (`aktif`) dan tidak menambah stop/reset laporan/analisis.

Regresi tambahan memeriksa pencarian live yang masih tertunda saat view berganti,
draft hash dan filter Log yang bertahan, serta worker laporan tertunda, mode
WDL dan pembatalan eksplisit setelah Report unmount/remount. Tes ini memakai
engine tiruan, bukan WASM/browser nyata. Log tetap placeholder dengan kontrol
nonaktif seperti sebelumnya; utas tetap terkunci 1. Notasi/Navigasi masih tersisa.

## Pemisahan panel — Langkah 5 (Notasi/Navigasi, terakhir)

`komponen/notasi/PanelNotasi.jsx` menyatukan toolbar, daftar langkah (helper
Notasi), baris engine tersemat, hasil partai dan empat tombol navigasi. Mode
inline/dua kolom/“pohon” mempertahankan markup dan perilaku lama: “pohon” masih
berupa daftar jalur linear, bukan UI pohon variasi bercabang. Langkah baru dari
tengah tetap mengganti kelanjutan menurut `posisi.js`; model/parser variasi
belum diintegrasikan dan tidak berubah dalam refactor ini.

Tampilan alternatif editor dipisahkan sebagai unit terkontrol di
`komponen/editor/PanelEditorPosisi.jsx`, termasuk palet bidak dan kontrol FEN.
Ref drag/pencegah klik, state mode notasi/pin/pesan, efek dan handler tetap di
`PanelAnalisis.jsx`. `PapanAnalisis.jsx` tetap memiliki riwayat/indeks, guard
navigasi/editor dan pintasan keyboard; tidak ada salinan riwayat pada view.
Header tab, ID/ARIA panel dan strip subtab tetap berada di shell koordinator.
Impor/helper tampilan yang tidak lagi dipakai di shell sudah dipindah/dihapus.

Tes tambahan memeriksa loncat SAN di tiap mode, batas awal/akhir, pergantian
kelanjutan, guard pintasan, pembatasan indeks dan navigasi selama editor aktif.
JSX editor/notasi dibandingkan secara mekanis setelah normalisasi whitespace;
helper Notasi serta state/efek/handler shell tetap identik. Ini bukan pengganti
uji visual, pointer/fokus/clipboard/download atau WASM di browser nyata.

Ukuran `PanelAnalisis.jsx`: sebelum Langkah 1 (commit `345e4b3`) **1520 baris**,
setelah Langkah 4 **814 baris**, setelah Langkah 5 **582 baris** (berkurang 938
baris, sekitar 61,7%). Pengurangan ini merupakan pemindahan unit tampilan,
bukan penghapusan fitur. Kelima tahap ekstraksi tampilan telah selesai;
state tetap sengaja berada di induk untuk mempertahankan umur dan kepemilikannya.

## Pembaruan UI setelah ekstraksi

Tab Log dan `PanelLog.jsx` telah dihapus karena masih berupa placeholder, bukan
log engine yang terhubung. State filter dan wiring khusus Log ikut dihapus.
Strip analisis kini hanya Engine, Report dan Setting; lifecycle mesin/laporan
tidak berubah. Catatan Log pada bagian sebelumnya adalah riwayat implementasi.


## Ikon bidak pada hasil engine

Kolom Langkah dan Balasan menampilkan ikon bidak di samping SAN asli melalui
`komponen/analisis/NotasiBidak.jsx`. Helper murni `logika/bidakNotasi.js` membaca
jenis dan warna bidak dengan memainkan SAN pada salinan FEN posisi aktif;
Balasan dibaca setelah Langkah diterapkan. Promosi tetap memakai ikon pion yang
bergerak, sedangkan SAN menjelaskan hasil promosinya. Ikon memakai `PieceSVG`
dan set bidak preferensi pengguna. FEN/SAN kosong atau tidak valid tetap
menampilkan notasi tanpa ikon. Tidak ada perubahan skor, pencarian, worker,
riwayat kanonis, hover panah, atau callback klik langkah.


## Pratinjau hover riwayat notasi

Mengadopsi pola `DaftarRiwayat`/`PratinjauLangkah` ChessClub: hover atau fokus
pada langkah menampilkan papan view-only maksimal 250 px setelah langkah itu,
dengan petak asal/tujuan dan raja yang diskak disorot. FEN berasal langsung dari
entri riwayat, bukan dari engine atau state posisi baru. Tema, set bidak, dan
orientasi mengikuti papan utama. Portal ke `document.body` mencegah popup
terpotong panel scroll; letaknya dijepit ke viewport dan berpindah ke atas bila
ruang bawah tidak cukup. Preview tidak menerima pointer dan ditutup saat keluar,
blur, klik langkah, Escape, scroll, resize, navigasi, riwayat berubah, ganti mode
notasi, tab dinonaktifkan, atau unmount. Ketiga tampilan notasi (inline, dua kolom,
dan pohon linear) memakai handler yang sama; callback klik tetap milik induk.
Implementasi berada di `komponen/notasi/PratinjauNotasi.jsx` dan hook
`logika/usePratinjauNotasi.js`, memakai komponen bidak bersama Maestro.

## Nama pembukaan pada header notasi

Header menampilkan Posisi Awal pada indeks 0. Setelah ada langkah, hook
`logika/useNamaPembukaan.js` memuat pencari dari fasad buku analisis bersama
(cache yang sama dengan Report), tanpa menyalakan engine. Nama diambil dari
FEN buku terakhir pada prefix riwayat sampai indeks terpilih: tetap tersedia
setelah keluar teori, mengikuti navigasi mundur dan tidak membawa nama dari
partai sebelumnya. Nama panjang tetap truncate dengan tooltip lengkap.
Jika buku belum tersedia atau posisi belum dikenali, header memakai label
Pembukaan belum dikenali. Pesan tindakan sementara tetap memiliki prioritas.

Kartu Database › Lokal › Pembukaan diturunkan langsung dari entri buku lokal:
memilih garis terpanjang yang sudah dimainkan, bukan calon garis kelanjutan.
Nama, ECO dan statistik kartu berasal dari entri yang sama; tidak dipasok dari
header notasi atau dijumlahkan dari variasi lain. Daftar tetap menampilkan
calon kelanjutan. Saat keluar buku, kartu mempertahankan entri terakhir yang
sudah tercapai. Bidang statistik yang tidak tersedia ditampilkan `—`, bukan
nol buatan; rasio nol dengan sampel pertandingan positif tetap tampil 0.0%.
