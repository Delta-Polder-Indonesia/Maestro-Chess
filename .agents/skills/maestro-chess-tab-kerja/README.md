# README — Kebijakan Pengecualian Tab Kerja

Dokumen ini mencatat keputusan dan pengecualian resmi dari [Standar Perilaku Tab Kerja](references/standar-perilaku-tab-kerja.md) pada skill [maestro-chess-tab-kerja](SKILL.md).

Setiap perilaku tab yang sengaja tidak mengikuti standar harus dijelaskan di sini. Jangan menghapus atau mengubah pengecualian tanpa memeriksa ulang kode dan menyetujui perubahan tersebut.

## Prinsip

- Standar default adalah tab bertahan sampai pengguna menekan X.
- Tab hanya untuk fitur di lingkungan nav Papan.
- Pengecualian bukan cara untuk menutupi implementasi yang belum selesai.
- Setiap pengecualian harus punya alasan produk atau teknis yang bisa diverifikasi.
- Perilaku yang belum diperiksa bukan pengecualian.
- Jika tidak ada pengecualian yang disetujui, tulis **Belum ada pengecualian yang disetujui**.

## Keputusan yang menjadi dasar standar

| Keputusan | Isi | Alasan |
|---|---|---|
| Cakupan tab | Tab kerja hanya untuk fitur di lingkungan nav Papan: beranda/New Tab, Report Analisa, Impor, Teka-Teki beserta mode, Deteksi Engine, dan Wawasan. | Tab mewakili ruang kerja fitur Papan, bukan seluruh menu aplikasi. |
| Nav samping | Akun, Database, Engine, dan Pengaturan berada di luar sistem tab. Membukanya tidak membuat, mengganti, atau menghapus tab. | Pengguna tidak perlu tab untuk layar pengaturan/akun, dan tab Papan tidak boleh berubah menjadi tab nav samping. |
| Bilah tab di nav samping | Bilah tab boleh tersembunyi di layar nav samping. | Layar itu bukan bagian dari ruang kerja tab. Yang wajib adalah data tab tetap tersimpan. |
| Acuan perilaku | **Report Analisa** menjadi pembanding utama perilaku tab. | Tab Report Analisa bertahan saat berpindah layar, bisa dibuka lagi, dan hanya ditutup lewat X. |
| Judul per mode | Setiap mode Teka-Teki punya judul sendiri. Mode `rating` berjudul **Soal Rating**. | Judul harus memberi tahu fitur/mode yang benar-benar dibuka, bukan satu label umum. |
| Mode per tab | Mode Teka-Teki disimpan pada tab, bukan hanya pada preferensi global. | Dua tab harus bisa membuka dua mode berbeda tanpa saling menimpa. |
| Identitas tab | Fitur Papan terakhir tetap menjadi identitas tab saat pengguna membuka nav samping. | Keluar-masuk Pengaturan/Akun tidak boleh mengubah tab Soal Rating menjadi tab kosong. |
| Tab terakhir | Menutup tab terakhir menghasilkan satu tab kosong. | Bilah tab tidak boleh kosong dan pengguna harus tetap punya ruang kerja. |
| Penutupan tab | Hanya tombol X pengguna yang menutup tab. | Navigasi, pemulihan, Escape, dan perubahan layar bukan tindakan menutup tab. |

## Status implementasi saat ini

Standar ini adalah target perilaku, bukan deskripsi kode saat ini.

Sudah sesuai standar: bilah tab hanya tampil untuk fitur Papan. Menyembunyikannya di Akun, Database, Engine, dan Pengaturan adalah perilaku yang benar, bukan pelanggaran.

Sudah sesuai standar juga: judul tab mengikuti mode Teka-Teki dan mode itu disimpan per tab (`modeTekaTeki`), sehingga dua tab bisa membuka mode berbeda dan bertahan setelah muat ulang.

Sudah sesuai standar juga: tab dengan layar tersimpan yang tidak dikenal tidak dibuang; tab itu dipulihkan sebagai tab Papan.

Sudah sesuai standar juga: membuka Akun, Database, Engine, atau Pengaturan tidak mengubah identitas tab. Fitur Papan terakhir tetap tersimpan (field `layarSamping` hanya mencatat layar yang sedang dilihat), dan menekan Papan dari nav samping membuka lagi fitur itu — bukan New Tab.

Sudah sesuai standar juga: label tab **Deteksi Engine** sama persis dengan judul kartunya di beranda Papan ("Deteksi Engine"; `en`: "Engine Detection"), dikunci oleh tes kamus.

Belum diterapkan:

- GAP-6 (pengujian sinkronisasi judul) di [§10](references/standar-perilaku-tab-kerja.md#10-celah-yang-harus-diperiksa-saat-audit).

Daftar beserta bukti kodenya ada di [Standar Perilaku Tab Kerja §10](references/standar-perilaku-tab-kerja.md#10-celah-yang-harus-diperiksa-saat-audit). Perilaku yang belum diterapkan **bukan** pengecualian yang disetujui; jangan memasukkannya ke tabel pengecualian.

## Daftar pengecualian

| Fitur/layar | Perilaku yang tidak diterapkan | Alasan terverifikasi | Dampak | Bukti kode | Status |
|---|---|---|---|---|---|
| Belum diisi | — | — | — | — | Belum ada pengecualian yang disetujui |

## Cara menambahkan pengecualian

Untuk setiap pengecualian, tambahkan:

1. Nama fitur atau layar.
2. Perilaku standar yang tidak diterapkan.
3. Alasan spesifik yang bisa diverifikasi.
4. Dampak ke pengguna.
5. Path file dan simbol kode yang membuktikan konteksnya.
6. Tanggal atau commit saat keputusan ditinjau.
7. Pihak yang menyetujui, bila tersedia.

Pengecualian yang tidak punya bukti kode atau alasan yang jelas harus ditolak.

## Catatan audit

Isi bagian ini setelah audit dilakukan. Jangan mengisi nama fitur, path, atau alasan berdasarkan asumsi. Temuan audit ditulis dengan format di [Prosedur Audit Tab Kerja](references/prosedur-audit-tab-kerja.md).
