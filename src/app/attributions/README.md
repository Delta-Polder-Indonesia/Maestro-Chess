# Atribusi & lisensi

Panduan setiap perubahan pada halaman `/attributions/`. Tujuannya menjaga isi jelas, tidak ambigu, dan tidak menggandakan teks berbeda yang bermaksud sama.

## Kepemilikan konten

- `page.tsx`: susunan halaman, kredit komponen/aset, sumber Stockfish/NNUE, catatan merek, dan navigasi.
- `TeksLisensiMIT.jsx`: teks MIT lengkap dalam bahasa Indonesia dan Inggris; paragraf memakai gaya `kartu-paragraf` halaman.
- `RingkasanLisensiMIT.jsx`: ringkasan MIT untuk kontribusi asli Maestro Chess. Jangan menyalin isinya ke kartu lain.
- `BahasaAtribusi.tsx`: mengikuti preferensi bahasa bersama aplikasi; ekspor statis bawaan tetap Indonesia sebelum hidrasi.
- `RailAtribusi.tsx`: navigasi samping.
- `../../styles/attributions.css`: gaya halaman.
- `../../styles/ringkasan-lisensi-mit.css`: gaya panel MIT yang terisolasi.
- `../../../LICENSE`: teks lisensi utama proyek.
- `../../../ATTRIBUTIONS`: pemberitahuan asal kode dan aset.
- `../../../public/licenses/`: dokumen lisensi yang tersedia dalam ekspor statis; `maestro-chess-MIT.txt` harus sama dengan `LICENSE`.

## Aturan antiambigu dan pengulangan

1. Telusuri repo sebelum menambah teks atau tautan: cari label, maksud, dan URL tujuannya, bukan hanya kata yang persis sama.
2. Satu pesan mempunyai satu tempat utama. Bila dua kalimat berbeda menyampaikan maksud yang sama dalam konteks yang sama, pilih yang paling jelas dan hapus salinannya.
3. Dokumen lisensi pihak ketiga ditautkan pada kartu komponen terkait. Jangan mengulangnya di footer dengan label generik seperti “Lisensi MIT”, karena dapat disalahartikan sebagai lisensi proyek.
4. Banner Pembaruan proyek hanya memuat judul dan pesan kredit pembuat. Jangan menambahkan kembali “Lihat atribusi” atau “Kode sumber proyek”; navigasinya sudah tersedia di tempat lain.
5. Dalam satu kelompok navigasi, satu tujuan cukup satu tautan. Stockfish dan NNUE yang menuju bagian sama memakai satu tautan gabungan. “Kembali ke atas” tidak perlu didampingi “Ringkasan halaman” dengan tujuan sama.
6. Ringkasan MIT tidak berarti seluruh kode, mesin, dataset, font, atau aset berlisensi MIT. Cakupan kontribusi asli dan pengecualian pihak ketiga harus jelas.
7. Jangan menghapus teks lisensi legal atau kredit wajib atas nama deduplikasi. Berkas `LICENSE`, salinannya untuk ekspor, `ATTRIBUTIONS`, dan kredit pada halaman mempunyai fungsi distribusi yang berbeda.
8. Pengulangan URL di dokumen berbeda atau navigasi global bukan otomatis kesalahan. Evaluasi konteks; jangan mengubah seluruh situs hanya demi menghilangkan URL identik.
9. Komponen baru yang mandiri dibuat dalam file terpisah agar perubahan tidak merusak bagian halaman lainnya.
10. Empat kepala bagian memakai nomor berurutan `01–04` dan gaya `atribusi-section-head` yang sama, termasuk garis penggaris; nomor kartu `01–09` serta indeks navigasi samping merupakan urutan terpisah.

## Verifikasi sebelum selesai

- Periksa diff dan pastikan kredit pihak ketiga serta sumber unduhan tetap lengkap.
- Perbarui `tests/attributions-page.test.mjs` untuk isi, hierarki judul, tautan unik, dan base path.
- Jalankan `npm run lint`, `npm run typecheck`, `node --test tests/attributions-page.test.mjs`, `npm run build`, `npm run test:build`, dan `git diff --check`.
- Untuk perubahan tata letak, periksa desktop serta layar kecil dan bedakan hasil tes struktur dari pemeriksaan browser yang benar-benar dilakukan.
