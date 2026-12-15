# Kontak & Pelaporan Masalah

## Status saat ini

Formulir **statis dan belum terhubung ke layanan apa pun**. Pemilik menentukan alamat dukungan bantuan@maestrochess.app untuk tautan mailto. Layanan pengiriman formulir dan kebijakan data belum ditetapkan. Item Kontak & Pelaporan Masalah berada di menu Bantuan & Dukungan, bukan tab kerja baru.

`KirimPesan.jsx` menampilkan jenis laporan, subjek, email opsional, pesan, bagian persetujuan dan tombol Kirim. `teks.js` menyediakan label Indonesia dan Inggris. Susunan formulir mengacu pada contoh pemilik, tetapi menggunakan font, token warna, border dan kerangka Maestro yang sudah ada. Tidak memakai CDN, font eksternal, latar percikan, logo berulang atau toast khusus.

## Perilaku pratinjau

- Nama dan surel diganti grup radio Jenis laporan dengan pilihan Bug / fungsi tidak berjalan, Masukan fitur dan Pertanyaan lain. Tiga pilihan berjajar pada layar lebar serta bertumpuk pada ponsel. Hanya satu jenis dapat dipilih.
- Kolom dapat dicoba dan memiliki label aksesibel serta batas panjang masukan.
- Tombol Kirim dan checkbox persetujuan dinonaktifkan. Kebijakan privasi belum ditetapkan, jadi pengguna tidak diminta menyetujui syarat yang belum tersedia.
- Submit dicegah tanpa fetch, API, SDK email, penyimpanan browser atau notifikasi keberhasilan.
- Nilai kolom hanya berada pada elemen formulir yang masih terpasang. Berpindah topik atau mencari artikel menyembunyikan formulir tanpa menghapus isinya. Muat ulang atau unmount layar menghilangkan isinya. Tidak ada jaminan penyimpanan draf.
- Peramban dapat menawarkan autofill sesuai pengaturan pengguna. Aplikasi tidak membaca atau menyimpan autofill tersebut di luar kontrol formulir.
- Subjek dan Email (opsional) berdampingan dalam dua kolom pada layar lebar, lalu bertumpuk pada ponsel. Pesan tetap memenuhi lebar formulir di bawah keduanya.
- Teks Balasan 1–2 hari kerja berada di kanan tombol Kirim sesuai permintaan pemilik. Layanan pengiriman belum tersedia; teks ini bukan bukti integrasi email atau waktu layanan yang telah diuji.

Jangan memasukkan data sensitif pada pratinjau. Jangan menambahkan alamat email tebakan, kredensial, atau pesan berhasil palsu. Contoh HTML awal mengklaim pesan terkirim tanpa layanan pengiriman; perilaku tersebut sengaja tidak diikuti.

## Sebelum mengaktifkan pengiriman

1. Pemilik menentukan alamat penerima dan penyedia layanan.
2. Tentukan data yang benar-benar diperlukan, kebijakan privasi, retensi, akses data, dan mekanisme persetujuannya. Hubungkan persetujuan ke kebijakan nyata sebelum mengaktifkannya.
3. Tinjau arsitektur hosting. Aplikasi saat ini diekspor statis; pengiriman memerlukan layanan atau backend yang disetujui. Jangan menaruh secret di komponen browser atau variabel publik.
4. Tambahkan validasi server, pembatasan laju, mitigasi spam dan batas ukuran pesan. Validasi browser saja tidak cukup.
5. Tangani status proses, kegagalan, percobaan ulang dan pencegahan kirim ganda. Jangan menghapus isian ketika gagal.
6. Gunakan komponen notifikasi bersama. Hanya tampilkan keberhasilan sesudah layanan mengonfirmasi penerimaan; penerimaan layanan belum membuktikan pesan sampai ke kotak masuk.
7. Tambahkan pengujian integrasi dan privasi sebelum mengaktifkan tombol. Jangan mengklaim koneksi email telah diuji hanya berdasarkan tes mock atau tampilan statis.
8. Perbarui dokumentasi dan artikel dukungan sesuai perilaku yang benar-benar diterapkan.

## Verifikasi

Tes memeriksa akses menu, kolom dan label bilingual, tombol nonaktif, submit yang dicegah, serta retensi isian saat berpindah topik pada browser. Pengujian ini bukan bukti pengiriman email; belum ada layanan email yang diintegrasikan.

## Kartu dukungan

`KartuDukungan.jsx` menampilkan email dukungan, waktu tanggapan, catatan privasi dan versi di kanan formulir pada layar lebar, lalu di bawahnya pada layar sempit. Tautan email hanya membuka aplikasi email pengguna, bukan mengirim formulir. Jadwal serta `v1.0.0 · build 2026.02` adalah teks yang ditentukan pemilik, bukan hasil deteksi versi package atau deployment. Ketersediaan kotak masuk dan waktu balasan belum diverifikasi. Formulir tidak mengumpulkan partai, report analisa atau hasil latihan dan tetap tidak mengirim data.
