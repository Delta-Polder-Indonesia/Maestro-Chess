# Dialog dan notifikasi bersama

Halaman memakai dua komponen tingkat tinggi. Jangan mengimpor primitive `alert-dialog.jsx` atau pembungkus portal `NotifikasiSudut.jsx` dari `src/halaman`.

## DialogKonfirmasi

```jsx
<DialogKonfirmasi
  terbuka={konfirmasi}
  onTerbuka={setKonfirmasi}
  judul={t("judulHapus")}
  deskripsi={t("konfirmasiHapus")}
  labelBatal={t("batal")}
  labelAksi={t("hapus")}
  onAksi={hapus}
/>
```

- Nonmodal, kanan bawah; tidak mengunci interaksi halaman.
- Escape/klik di luar menutup melalui `onTerbuka(false)`, tanpa mengeksekusi `onAksi`.
- Tanpa `labelBatal`, komponen menjadi dialog informasi dengan satu tombol.
- `paragraf` (array teks) dan `idDeskripsi` mendukung informasi beberapa paragraf.
- `wadah` meneruskan target portal untuk pewarisan tema.
- State domain dan operasi hapus/ulang tetap dimiliki halaman. Susunan tombol, primitive, aksesibilitas, posisi, serta gaya dimiliki komponen.

## Notifikasi

```jsx
const [pesan, setPesan] = useState(null);
// Di handler interaksi: object baru juga mengulang durasi jika teksnya sama.
function tanganiSelesai() {
  setPesan({ teks: t("berhasil"), jenis: "sukses" });
}

<Notifikasi pesan={pesan} aktif={aktif} onTutup={() => setPesan(null)} />
```

- `pesan`: `{ teks, jenis, judul? }`; jenis `sukses`, `gagal`, `info`, atau `peringatan`.
- Hasil interaksi otomatis ditutup setelah **4 detik**. Halaman tidak menulis timer sendiri.
- `progres` berisi teks proses aktif. Selama ada progres, komponen tidak memasang timer hasil; setelah selesai kirim `pesan` dan kosongkan `progres`.
- `aktif={false}` menyembunyikan notifikasi, membatalkan timer, dan meminta halaman membersihkan hasil melalui `onTutup`.
- `persisten` hanya untuk peringatan kritis yang tidak boleh hilang otomatis. Sertakan `labelTutup` terjemahan dan `onTutup` untuk tombol penutup.
- `NotifikasiSudut` adalah detail internal: semua instance berbagi satu tumpukan portal kanan atas, mengikuti tema area kerja, tanpa mengambil ruang layout.
- Timer dibersihkan ketika pesan berganti, panel tersembunyi, atau komponen dilepas. Render ulang biasa tidak memulai ulang timer.

Validasi formulir, galat pemuatan beserta tombol coba ulang, dan isi status utama fitur bukan otomatis notifikasi sementara. Jangan memindahkan pesan tersebut atau menghilangkan aksi pemulihannya tanpa meninjau konteks fitur.
