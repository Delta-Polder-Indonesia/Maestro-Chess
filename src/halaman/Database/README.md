# Database permainan

`Database.jsx` adalah entry layar yang dimuat lazy oleh area kerja Analisa dengan props `onTutup`, `onAnalisa`, `onBukaAkun` dan `aktif`. Path lama `Analisa/komponen/nav/layarDatabase.jsx` meneruskan langsung ke entry yang sama agar cache sesi dan pilihan tampilan tetap satu sumber.

Entry, komponen tabel, dialog, format dan ikon khusus berada di folder ini; path lama `Analisa/komponen/nav/database/` tetap menjadi adaptor langsung untuk seluruh ekspor. Basis data, daftar akun, transaksi, revisi, migrasi, fallback dan penyimpanan tetap di Analisa sebagai dependensi warisan. Cache ringkasan, tabel, rekap dan pilihan tampilan tetap dalam entry dan tidak digandakan. Komponen juga memakai panel, navigasi, ikon dan pemuat bersama warisan Analisa; pemindahan data atau komponen bersama memerlukan inventaris semua konsumen dan pengujian tersendiri.

Tes database, siklus data, navigasi, tab, aksesibilitas dan batas panel mencakup sebagian perilaku dengan mock dan fake IndexedDB. Tes tersebut tidak menggantikan pemeriksaan browser, IndexedDB dan operasi pengguna nyata; berhati-hati terutama pada hapus, ekspor, fallback dan data lama.
