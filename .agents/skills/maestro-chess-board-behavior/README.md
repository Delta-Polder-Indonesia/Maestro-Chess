# README — Kebijakan Pengecualian Perilaku Papan

Dokumen ini menjadi catatan resmi pengecualian dari standar perilaku papan catur pada skill [maestro-chess-board-behavior](SKILL.md) dan [Standar Audit Perilaku Papan Catur dan Konsistensi Audio](references/standar-audit-perilaku-papan-catur.md). Setiap perilaku yang tidak diterapkan pada papan tertentu harus dijelaskan di sini. Jangan menghapus entri pengecualian tanpa memverifikasi bahwa kondisi tersebut sudah berubah.

## Prinsip

- Standar default adalah konsistensi perilaku pada seluruh papan yang relevan.
- Pengecualian bukan cara untuk menutupi implementasi yang belum selesai.
- Setiap pengecualian harus memiliki alasan produk/teknis yang dapat diverifikasi.
- Jika tidak ada pengecualian yang disetujui, tulis **Belum ada pengecualian yang disetujui**.
- Status yang belum ditinjau tidak boleh dianggap sebagai pengecualian.

## Daftar pengecualian

| Papan/fitur | Perilaku yang tidak diterapkan | Alasan terverifikasi | Dampak | Bukti kode | Status |
|---|---|---|---|---|---|
| Belum diisi | — | — | — | — | Belum diaudit |

## Cara menambahkan pengecualian

Untuk setiap pengecualian, tambahkan:

1. Nama papan dan mode penggunaannya.
2. Perilaku yang tidak diperlukan/tidak diterapkan.
3. Alasan spesifik berdasarkan fungsi papan.
4. Dampak terhadap pengguna.
5. Path file dan simbol kode yang membuktikan konteksnya.
6. Tanggal atau commit saat keputusan ditinjau.
7. Pihak/keputusan yang menyetujui, bila tersedia.

## Catatan audit

Isi bagian ini setelah audit repository dilakukan. Jangan mengisi nama papan, path kode, atau alasan pengecualian berdasarkan asumsi.
