# Pengaturan

`Pengaturan.jsx` adalah entry layar pengaturan umum yang dimuat lazy oleh area kerja Analisa; `aktif` diteruskan seperti sebelumnya. Pencarian, kategori, bahasa dan kontrol tetap menggunakan perilaku dan preferensi yang ada. Path lama `Analisa/komponen/nav/layarPengaturan.jsx` adalah adaptor langsung ke entry ini.

Layar dan lima grup kontrol khusus beserta katalog berada di `komponen/`; path lama adalah adaptor langsung. Primitive kontrol, panel dan ikon di Analisa masih menjadi dependensi warisan; beberapa primitive dan `setBidak.js` digunakan pula oleh Teka-Teki atau papan. Jangan memindahkannya sebagai kumpulan khusus fitur tanpa memetakan semua konsumen, identitas ekspor, aksesibilitas, tema, audio dan preferensi. State dan penyimpanan preferensi tetap melalui modul Sesi yang ada; pengaturan mesin memiliki layar tersendiri.

Tes layar, tier pengaturan, tema, Sesi, navigasi dan Teka-Teki melindungi sebagian kontrak dengan mock. Tes Node tidak menggantikan pengujian keyboard, sentuh, audio, tema dan penyimpanan di browser nyata.
