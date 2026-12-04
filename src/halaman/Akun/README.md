# Akun

`Akun.jsx` adalah entry layar daftar akun, dimuat lazy oleh area kerja Analisa dengan props `onAkunDihapus`, `akunTab`, dan `aktif`. Path lama `Analisa/komponen/nav/layarAkun.jsx` adalah adaptor langsung ke entry yang sama.

Ini baru pemisahan entry, bukan migrasi seluruh fitur akun. Daftar dan panel tarik partai, koordinasi operasi, data akun, database, migrasi, cache anti-cheat dan panel bersama masih berada di Analisa. Layar memakai fasad sesi untuk konteks dan galat. Penghapusan berurutan, pembatalan operasi, sinkronisasi tab/revisi, pemulihan galat dan kontrak penyimpanan tidak diubah. Logika data tidak boleh diduplikasi; penataan lanjutan perlu peta seluruh pemakai termasuk Wawasan, Deteksi Engine, Database dan tab lain.

Tes UI dan integrasi tab mencakup penghapusan gagal/berhasil dan penyegaran data, tetapi memakai mock sebagian operasi. Pengujian browser, IndexedDB, storage lintas tab dan jaringan nyata masih diperlukan.
