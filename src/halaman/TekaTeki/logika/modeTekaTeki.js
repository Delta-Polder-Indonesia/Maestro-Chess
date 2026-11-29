/**
 * Daftar mode latihan Teka-Teki beserta urutan tahap pembangunannya.
 *
 * KENAPA DIPISAH DARI BERANDA PAPAN
 * Beranda Papan (`komponen/nav/layarPapan.jsx`) hanya tahu "ada kartu latihan";
 * isi kartunya — mode apa saja, ikonnya, dan mana yang sudah jadi — adalah
 * pengetahuan fitur Teka-Teki. Karena itu daftar ini dimiliki fitur ini dan
 * beranda cukup merendernya lewat prop `kartu`.
 *
 * URUTAN TAHAP
 * Urutan array di bawah ini adalah urutan pengerjaan yang disetujui pemilik,
 * dan juga urutan tampil di layar supaya pekerjaan yang sudah jadi terlihat
 * lebih dulu. Menambah mode baru cukup menambah satu entri; beranda tidak perlu
 * disentuh.
 *
 * Status `segera: true` berarti kartunya sudah tampil tetapi latihannya belum
 * ada — memakai pola lencana "Segera hadir" yang sudah dipakai beranda Papan.
 * Tidak ada tombol yang membuka layar kosong.
 */

/**
 * Mode yang kartunya tampil sekarang, berurutan menurut tahap.
 *
 * `sumber` menentukan soal mana yang dipakai layar Teka-Teki saat dibuka
 * (lihat `TekaTeki.jsx`); mode yang belum punya latihan tidak dipakai dulu.
 */
export const MODE_TEKA_TEKI = Object.freeze([
  Object.freeze({
    kunci: "review",
    ikon: "review",
    // Mode yang sudah hidup di layar Teka-Teki: jawab, dinilai, lalu bisa
    // ditinjau kembali lewat daftar langkah.
    sumber: "skakmat",
    segera: false,
  }),
  Object.freeze({
    kunci: "rating",
    ikon: "rating",
    tahap: 2,
    // Alat ratingnya (Glicko-2) sudah ada dan aktif di layar latihan; kartu
    // mode "Soal Rating" sebagai pintu masuk terpisah baru dibuka pada tahap
    // berikutnya. Teks kartunya muncul sesuai status ini.
    segera: true,
  }),
  Object.freeze({
    kunci: "kilat",
    ikon: "kilat",
    tahap: 3,
    segera: true,
  }),
  Object.freeze({
    kunci: "bertahan",
    ikon: "bertahan",
    tahap: 4,
    segera: true,
  }),
  Object.freeze({
    kunci: "rentetan",
    ikon: "rentetan",
    tahap: 5,
    segera: true,
  }),
  Object.freeze({
    kunci: "harian",
    ikon: "harian",
    tahap: 6,
    segera: true,
  }),
  Object.freeze({
    kunci: "kesalahan",
    ikon: "kesalahan",
    tahap: 7,
    segera: true,
  }),
]);

/**
 * Mode yang tombolnya benar-benar membuka layar latihan hari ini.
 *
 * Dipakai beranda untuk memutuskan apakah kelompok kartu dirender (kalau tidak
 * ada satu pun mode hidup, merender tujuh tombol mati hanya jadi kebisingan).
 */
export const adaModeSiap = (daftar = MODE_TEKA_TEKI) => daftar.some((m) => !m.segera);

/**
 * Judul dan label kelompok kartu latihan di beranda.
 *
 * Beranda memakai judulnya sebagai pemisah dari kartu alat (Report Analisa,
 * Impor, dan seterusnya) supaya kedua kelompok tidak tercampur dalam satu grid.
 */
export const KUNCI_GRUP_TEKA_TEKI = Object.freeze({
  judul: "analisa.papan.grup.tekaTeki.judul",
  deskripsi: "analisa.papan.grup.tekaTeki.deskripsi",
});
