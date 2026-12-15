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
 * Tidak ada tombol yang membuka layar kosong. `beta: true` memakai lencana yang
 * sama dengan teks "Versi Beta": latihan sudah bisa dimainkan, hanya belum
 * dianggap final.
 */

/**
 * Mode yang kartunya tampil sekarang, berurutan menurut tahap.
 *
 * `sumber` menentukan soal mana yang dipakai layar Teka-Teki saat dibuka
 * (lihat `TekaTeki.jsx`); mode yang belum punya latihan tidak dipakai dulu.
 * `rentangDariRating: true` berarti rentang soal mengikuti rating pemain, bukan
 * angka tetap yang tersimpan di preferensi.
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
    // Subset rating memakai konvensi Rated puzzles open-chess: FEN sebelum
    // langkah lawan, moves[0] dibuka lawan, pemain menjawab setelahnya.
    // Rentangnya tetap mengikuti rating pemain (Glicko-2).
    sumber: "rating",
    rentangDariRating: true,
    segera: false,
  }),
  Object.freeze({
    kunci: "kilat",
    ikon: "kilat",
    tahap: 3,
    // Rush: 3 pukulan, skor = jawaban benar, skor terbaik tersimpan.
    // Sumber dan rentangnya sama dengan Soal Rating: `teka-teki-rating.json`
    // satu-satunya berkas berkonvensi "lawan membuka", jadi bidak lawan
    // bergerak lebih dulu setiap soal baru dibuka (jeda 550 ms).
    sumber: "rating",
    rentangDariRating: true,
    segera: false,
  }),
  Object.freeze({
    kunci: "bertahan",
    ikon: "bertahan",
    tahap: 4,
    // Survival: target rating 600 + n×70, 3 nyawa, tanpa waktu, skor terbaik tersimpan.
    // Tidak ditampilkan sebagai kartu sendiri di beranda; dipilih dari dalam Rush.
    // Berkonvensi "lawan membuka": FEN sebelum langkah lawan, moves[0] adalah langkah pembuka lawan.
    // Sumber dan rentangnya sama dengan Soal Rating/Kilat: teka-teki-rating.json.
    sumber: "rating",
    rentangDariRating: true,
    segera: false,
    beta: true,
    tersembunyi: true,
  }),
  Object.freeze({
    kunci: "rentetan",
    ikon: "rentetan",
    tahap: 5,
    // Rentetan: target max(600, rating−300)+n×30, satu salah = game over, skor
    // terbaik tersimpan. Sumber dan rentangnya HARUS sama dengan skala target:
    // soal diambil dari kumpulan rating di sekitar rating pemain (pola Streak
    // open-chess), bukan dari kolam skakmat dengan jendela 1000–1500 yang
    // membuat target dan kesulitan soal tidak nyambung.
    sumber: "rating",
    rentangDariRating: true,
    segera: false,
    beta: true,
  }),
  Object.freeze({
    kunci: "harian",
    ikon: "harian",
    tahap: 6,
    // Harian: satu soal per hari berdasarkan tanggal kalender, tidak ada rating.
    // Sumbernya snapshot `teka-teki-harian/<tahun>.json`, satu-satunya kolam
    // yang punya kolom `tanggal`; tanpa ini soal harian diambil dari kolam
    // skakmat dan tanggal di panel tidak pernah cocok.
    sumber: "harian",
    segera: false,
    beta: true,
  }),
  Object.freeze({
    kunci: "kesalahan",
    ikon: "kesalahan",
    tahap: 7,
    segera: false,
    beta: true,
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
 * Judul kelompok kartu latihan di beranda.
 *
 * Beranda memakai judulnya sebagai pemisah dari kartu alat (Report Analisa,
 * Impor, dan seterusnya) supaya kedua kelompok tidak tercampur dalam satu grid.
 */
export const KUNCI_GRUP_TEKA_TEKI = Object.freeze({
  judul: "analisa.papan.grup.tekaTeki.judul",
});

/** Kunci mode bawaan: latihan biasa tanpa pengaturan khusus. */
export const MODE_BAWAAN = "review";

/** Apakah `kunci` adalah mode yang dikenal? Dipakai saat membaca preferensi. */
export const modeSah = (kunci, daftar = MODE_TEKA_TEKI) => daftar.some((m) => m.kunci === kunci);

/** Entri mode lengkap untuk sebuah kunci; `undefined` bila tidak dikenal. */
export const cariMode = (kunci, daftar = MODE_TEKA_TEKI) => daftar.find((m) => m.kunci === kunci);
