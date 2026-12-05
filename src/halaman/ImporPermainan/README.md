# Impor Permainan

Fitur ini menyediakan impor partai PGN, FEN, dan tautan Chess.com/Lichess.

- `ImporPermainan.jsx` adalah entry layar yang dimuat secara lazy oleh area kerja Analisa; draf, konfirmasi, pembatalan dan penyimpanan tetap memakai kontrak sebelumnya.
- `validasi.js` adalah fasad untuk validasi PGN/FEN/URL, konversi TCN dan pengambilan PGN. Implementasinya berada di `logika/validasiImpor.js`; area kerja memakai `validasiPgn` untuk titipan PGN.
- Path lama `Analisa/komponen/nav/layarImpor.jsx` dan `validasiImpor.js` adalah adaptor yang meneruskan ke implementasi yang sama. Jangan menyalin logika ke kedua path.
- Sebagai dependensi warisan sementara, parser `bacaPartaiPGN`, penyimpanan koleksi, `PanelLayar` dan logo masih berada di Analisa. Memindahkannya ke modul/komponen bersama memerlukan audit dan cakupan tersendiri; fitur tidak membuat sistem penyimpanan, parser atau UI duplikat.
- Preferensi, galat, pekerjaan dan draf digunakan melalui fasad modul yang sudah ada. Terjemahan berada di kamus Analisa; aset dan token visual tidak berubah.

Tes terkait meliputi `analisa-import.test.mjs`, `analisa-impor-draf.test.mjs`, `analisa-riwayat-navigasi.test.mjs`, `analisa-tab-kerja.test.mjs` serta tes batas sesi/pekerjaan. Tes Node dan mock tidak menggantikan pengujian browser, jaringan dan storage nyata.
