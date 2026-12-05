# Akun

`Akun.jsx` adalah entry layar daftar akun, dimuat lazy oleh area kerja Analisa dengan props `onAkunDihapus`, `akunTab`, dan `aktif`. Path lama `Analisa/komponen/nav/layarAkun.jsx` adalah adaptor langsung ke entry yang sama.

Entry, daftar, formulir, kartu, panel tarik partai dan pemilih rentang khusus Akun berada dalam fitur ini; path lama kelima komponen adalah adaptor langsung. Dashboard dan daftar pembukaan dipakai Wawasan dan tetap di Analisa bersama koordinasi operasi, data akun, layanan unduhan, rentang tanggal, database, migrasi, cache anti-cheat dan panel bersama. Ini bukan migrasi seluruh data atau fitur akun. Layar memakai fasad sesi untuk konteks dan galat. Penghapusan tetap berurutan. Penambahan memakai pembaca/penulis berstatus, mempertahankan daftar dan pilihan saat gagal tulis, serta menyediakan percobaan ulang; API daftar lama tetap tersedia. Pengaktifan ulang dan penulisan daftar bukan satu transaksi. Logika data tidak boleh diduplikasi; penataan lanjutan perlu peta seluruh pemakai termasuk Wawasan, Deteksi Engine, Database dan tab lain.

Tes UI dan integrasi tab mencakup penghapusan gagal/berhasil dan penyegaran data, tetapi memakai mock sebagian operasi. Pengujian browser, IndexedDB, storage lintas tab dan jaringan nyata masih diperlukan.
