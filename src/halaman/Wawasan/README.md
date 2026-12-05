# Wawasan

`Wawasan.jsx` adalah entry layar profil dan dimuat lazy oleh area kerja Analisa dengan props `aktif` dan `akunTab`. `komponen/` berisi kartu, grafik, filter, dan opsi yang hanya digunakan layar ini. State filter tetap di layar; permintaan partai usang diabaikan, dan langganan revisi dihentikan ketika tab tidak aktif.

Agregasi berasal dari fasad `src/modul/analisis/wawasan.js`, hasil analisis sesi dari `analisisTersimpan.js`, dan data profil dari fasad `src/modul/profil/index.js`. Data partai/koleksi, akun, panel, komponen akun, navigasi dan beberapa ikon masih merupakan dependensi warisan Analisa, bukan salinan lokal; pemindahan shared dan storage memerlukan audit tersendiri. Layar Deteksi Engine dan anti-cheat bukan bagian tahap ini.

Path lama `Analisa/komponen/nav/layarWawasan.jsx` dan `nav/wawasan/*` adalah adaptor langsung ke implementasi yang sama. Tes karakterisasi dan batas Wawasan, profil, akurasi, sesi serta tab melindungi kontraknya; tes bermock tidak menggantikan pemeriksaan browser, IndexedDB dan layanan profil nyata.
