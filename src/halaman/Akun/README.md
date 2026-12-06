# Akun

`Akun.jsx` adalah entry layar akun yang dimuat lazy oleh area kerja Analisa. Komponen khusus berada di `komponen/`, perhitungan rentang tanggal di `logika/`, dan layanan pengambilan partai di `layanan/`. Path Analisa lama tetap adaptor langsung.

Daftar akun, repository, koordinasi dan pemulihan berasal dari fasad `src/modul/koleksi/`; penghapusan cache deteksi dari `src/modul/analisis/cacheRiwayat.js`. Layar memakai fasad sesi untuk konteks dan galat. Penghapusan tetap berurutan; penambahan memakai pembaca/penulis berstatus, mempertahankan daftar dan pilihan saat gagal tulis serta menyediakan percobaan ulang. Pengaktifan ulang dan penulisan daftar bukan satu transaksi.

Tes UI dan integrasi tab memakai mock sebagian operasi. Pengujian browser, IndexedDB, storage lintas tab dan jaringan nyata masih diperlukan.
