# File

Layar **File** adalah peramban berkas permainan: satu tempat untuk menyimpan,
menata, dan membuka partai **sebagai arsip** — bukan sebagai laporan analisa.
Ia sengaja dipisah dari layar Database: Database menyimpan report analisa
Chess.com/Lichess, File menyimpan berkas parties milik pengguna sendiri.

Ada dua lapis berkas di layar yang sama, dan itu disengaja:

| Lapis               | Contoh                          | Sumber data                                                                               | Bisa diubah?                                   |
| ------------------- | ------------------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Kelompok bawaan** | Main Catur, Play Bots, Variants | tabel `games` (riwayat main), dikelompokkan per fitur oleh `src/modul/berkas/kelompok.js` | hanya LABEL-nya (localStorage, `gantiNama.js`) |
| **Berkas pohon**    | "Maret", "Repertoar Sisilia"    | record bikinan pengguna di localStorage satu kunci (`pohon.js`)                           | nama, tipe, isi PGN, induk (pindah), hapus     |

Kelompok bawaan tidak bisa dihapus atau diseret karena ia bukan berkas — ia
sudut pandang atas tabel permainan. Barisnya ditandai `bawaan`.

## Alur kerja

```
cari ─┐
tipe ─┤→ pohon kiri ─klik→ pilih ─┬→ kartu berkas (kanan) ─buka→ TAB BARU: Papan Analisis
bikin─┘        │                  │
               ├─klik ganda───buka┤
               ├─kanan-klik───menu┤  (Buka / Hapus — dua item, tidak lebih)
               └─seret→folder───pindah (metadata ikut)
Delete pada baris terpilih → konfirmasi → hapus (folder: beserta isinya)
```

1. **Pilih** berkas di pohon → panel kanan menjadi kartu berkas: kepala (ikon
   tipe + nama + jalur folder + jumlah partai) dan **dua tombol**: buka dan ubah
   metadata.
2. **Pilih partai** di daftar kartu → papan + notasi pratinjau ikut pindah.
   Pratinjau hanya menampilkan jalur utama dan menandai PGN yang punya variasi.
3. **Buka** → satu blok PGN dikirim ke `bukaPapan({ pgn })`
   (`TabKerjaProvider` → `AnalisaWorkspace.bukaPapanAnalisis`) yang membuka
   **tab baru** pada layar Papan Analisis. Tab lama dan layar File tidak berubah.
4. **Ubah metadata** (pensil) → dialog "Ubah berkas": nama + tipe. Isi PGN tidak
   pernah disentuh oleh aksi ini.
5. **Tempel PGN** → satu-satunya jalur tulis isi berkas. Boleh banyak partai,
   dipisah baris kosong; nama dan tipe tetap.
6. **Bikin** berkas/folder dari deretan alat; sasarannya folder terpilih, lalu
   induk berkas terpilih, lalu akar. Folder induk otomatis dibuka supaya hasilnya
   terlihat.
7. **Hapus** hanya lewat konfirmasi, dan tidak pernah untuk kelompok bawaan.

## Tiga aturan aksi "buka"

Diputuskan dari cara kerja Files en-croissant commit `2da2fc5` (bukan terkaan;
rujukan baris ada di `src/modul/berkas/bukaAksi.js` dan
`probe-tmp/audit-en-croissant-files.md`):

1. **Partai selesai atau berjalan?** Keduanya boleh dibuka. Upstream tidak
   menyaring hasil sama sekali. Yang ditolak hanya berkas kosong — itu dikatakan
   apa adanya, bukan dibuka jadi papan kosong.
2. **Autosave?** Tidak. Pratinjau berkas adalah papan baca-saja (kontrol langkah
   hanya navigasi), dan tab tujuan tidak menulis balik ke berkas asalnya. Yang
   menulis isi berkas hanyalah aksi eksplisit "Tempel PGN" di kartu.
3. **Cakupan varian?** Berkas disimpan utuh (variasi `(...)` ikut) dan tab tujuan
   menerima PGN penuh. Yang dipangkas hanya PRATINJAU: jalur utama + keterangan
   "ada variasi", sama seperti `GamePreview` upstream yang membaca satu partai.

## Yang tidak ada di layar ini (dan kenapa)

- **Tombol ekspor / unduh.** Halaman Files upstream tidak punya; partainya sudah
  berupa teks PGN yang bisa dibuka di kartu.
- **Hapus satu partai dari berkas.** Upstream menyembunyikan aksi itu di Files
  (prop `deleteGame` tidak diteruskan ke `GameSelector`).
- **Buka ke Play Bots / Main Catur.** Kedua layar itu butuh lawan, jam, dan
  laporan permainan — bukan PGN. Memetakannya ke sana akan membuka layar kosong.
- **Latihan Repertoar untuk berkas bertipe repertoar.** Butuh game tersimpan di
  `db.games`; menyalin berkas ke sana berarti mencampur arsip File ke koleksi
  Database. Berkas repertoar dibuka di papan analisis dengan keterangan yang
  jujur, dan penanda itu ikut diuji.
- **Buka folder sistem.** Maestro berjalan di browser; gantinya pohon ini hidup di
  penyimpanan browser satu kunci.

## Gaya

Semua kelas baru memakai dua namespace agar tidak menabrak gaya yang sudah
dikunci tes: `file-tree-*` (pohon kiri) dan `file-ruas-*` (kartu kanan). Tidak
ada atribut `style` inline di komponen pohon — diekspor statis menolak
`style-src-attr 'none'`; indentasi pohon lewat kelas `dalam-0…6`.
