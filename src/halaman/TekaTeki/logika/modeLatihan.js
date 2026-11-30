/**
 * Menjembatani kartu mode di beranda Papan dengan layar Teka-Teki.
 *
 * MASALAH YANG DISELESAIKAN
 * Kartu beranda hanya tahu "buka latihan", sedangkan mode menentukan sifat
 * sesi: mode "Soal Rating" memakai rentang rating di sekitar rating pemain,
 * mode "Review" memakai rentang tersimpan apa adanya. Mode itu harus sampai ke
 * layar, padahal layar dibuka lewat peta tampilan yang tidak membawa argumen.
 *
 * KENAPA LEWAT PENYIMPANAN PREFERENSI
 * Mode adalah sifat kerja sesi latihan, jadi tempatnya bersama preferensi
 * latihan lain (rentang, tema, progresif) — bukan state global aplikasi.
 * Efek sampingnya menguntungkan: mode terakhir bertahan saat layar ditutup dan
 * dibuka lagi, sama seperti rentang rating. Penyimpanan memakai fasad sesi yang
 * sudah aman terhadap localStorage yang diblokir (gagal menyimpan hanya berarti
 * mode tidak diingat, bukan layar rusak).
 *
 * Modul ini murni: tidak menyentuh React maupun DOM.
 */
import { pilihSoal, rentangProgresif } from "../../../modul/tekaTeki/pemilih.js";
import { cariMode, modeSah } from "./modeTekaTeki.js";

/**
 * Jendela rating di sekitar rating pemain untuk mode "Soal Rating".
 *
 * 150 ke bawah dan 150 ke atas dipilih supaya: (a) cukup lebar untuk selalu ada
 * soal di kumpulan 5.486 soal, dan (b) cukup sempit agar soal terasa "pas" —
 * soal di bawah −150 terlalu mudah (menang hampir pasti, informasi rating
 * hampir nol), soal di atas +150 terlalu sering berakhir salah total.
 */
export const JENDELA_RATING = Object.freeze({ bawah: 150, atas: 150 });

/** Batas rentang yang bisa dipilih di pengaturan latihan. */
export const BATAS_RATING = Object.freeze({ min: 600, maks: 2800 });

/**
 * Rating soal tertinggi di kumpulan data sekarang (5.486 soal, maks 2567).
 *
 * Dipakai sebagai patokan "paling sulit yang tersedia": jendela yang seluruhnya
 * di atas angka ini tidak berisi soal sama sekali, jadi titik tengahnya dijepit
 * ke sini agar pemain berating sangat tinggi tetap mendapat soal, bukan layar
 * kosong. Angka ini sengaja konstanta, bukan hasil memindai data: layar tidak
 * boleh menunggu unduhan data hanya untuk menghitung rentang.
 */
export const RATING_SOAL_TERTINGGI = 2500;

/** Bangun jendela di sekitar rating; lebarnya bisa diperluas bertahap. */
function jendelaSekitar(angka, jendela, batas) {
  const pusat = Math.min(Math.round(angka), RATING_SOAL_TERTINGGI);
  let bawah = pusat - jendela.bawah;
  let atas = pusat + jendela.atas;
  if (bawah < batas.min) {
    atas += batas.min - bawah;
    bawah = batas.min;
  }
  if (atas > batas.maks) {
    bawah -= atas - batas.maks;
    atas = batas.maks;
  }
  return { ratingMin: Math.max(batas.min, bawah), ratingMax: Math.min(batas.maks, atas) };
}

/**
 * Rentang soal untuk sebuah mode.
 *
 * @param {object} mode entri dari MODE_TEKA_TEKI
 * @param {number} ratingPemain rating Glicko-2 pemain sekarang
 * @param {{min:number,maks:number}} [batas] batas rentang pengaturan
 * @returns {{ratingMin:number,ratingMax:number}|null} `null` bila mode memakai
 *   preferensi tersimpan apa adanya.
 */
export function rentangUntukMode(mode, ratingPemain, batas = BATAS_RATING, jendela = JENDELA_RATING) {
  if (!mode?.rentangDariRating) return null;
  const angka = Number(ratingPemain);
  // Rating belum masuk akal (belum pernah main / data rusak): jangan menebak,
  // biarkan preferensi tersimpan yang dipakai.
  if (!Number.isFinite(angka) || angka <= 0) return null;

  /*
   * Titik tengah jendela dijepit ke rating soal tertinggi yang tersedia.
   * Tanpa ini, pemain di rating 2600 mendapat jendela 2450–2750 — nyaris tidak
   * berisi soal — dan latihan berhenti karena "tidak ada kandidat". Menjepit
   * titik tengah membuat soal tersulit tetap terjangkau, dengan konsekuensi
   * jujur: di rating setinggi itu lawan yang dipakai memang lebih rendah.
   * Rentang digeser utuh bila menabrak batas, tidak dipotong.
   */
  return jendelaSekitar(angka, jendela, batas);
}

/**
 * Pilih soal rating dengan perluasan bertahap: jendela ±150 dicoba lebih
 * dulu, lalu ±300, ±600, dan terakhir seluruh rentang. Pola ini mengambil
 * bucket rating di `open-chess-main` (mulai dari rating pemain, melebar bila
 * perlu), dengan satu perbedaan: di sini soal yang sudah pernah dikerjakan
 * tetap dilewati di setiap tahap.
 *
 * Fungsi murni; pengacak disuntik supaya bisa diuji deterministik.
 */
export function pilihSoalRating(daftar, {
  ratingPemain, terpakai = [], tema = null, acak = Math.random, batas = BATAS_RATING,
} = {}) {
  const semua = daftar ?? [];
  // `pilihSoal` sengaja jatuh ke seluruh kandidat bila semua sudah terpakai.
  // Untuk mode rating itu tidak boleh terjadi di tengah perluasan: soal lama
  // harus dilewati dulu, baru dipakai lagi bila memang tidak ada yang segar.
  const sudah = new Set(terpakai);
  const segar = semua.filter((soal) => !sudah.has(soal.id));
  const pilih = (kolam, jendela) => pilihSoal(kolam, { ...jendela, tema, acak });
  const seluruh = { ratingMin: batas.min, ratingMax: batas.maks };

  if (!Number.isFinite(Number(ratingPemain)) || Number(ratingPemain) <= 0) {
    return pilih(segar, seluruh) ?? pilih(semua, seluruh);
  }
  const angka = Number(ratingPemain);
  // null = tahap terakhir: seluruh rentang, bukan lagi jendela di sekitar rating.
  const perluasan = [0, JENDELA_RATING.bawah, JENDELA_RATING.bawah * 3, null];
  for (const tambah of perluasan) {
    const jendela = tambah === null
      ? seluruh
      : jendelaSekitar(angka, {
        bawah: JENDELA_RATING.bawah + tambah,
        atas: JENDELA_RATING.atas + tambah,
      }, batas);
    const dipilih = pilih(segar, jendela);
    if (dipilih) return dipilih;
  }
  // Semua soal sudah pernah dikerjakan: lebih baik mengulang daripada layar
  // kosong, tetapi ini terjadi hanya setelah seluruh jendela dicoba.
  return pilih(semua, seluruh);
}

/**
 * Rentang efektif yang dipakai layar: dari mode bila mode menentukan, selain
 * itu dari preferensi tersimpan.
 *
 * Progresif tetap dihormati pada mode tanpa rentang sendiri; mode rating tidak
 * memakai progresif karena rentangnya sudah bergerak mengikuti hasil.
 */
export function rentangEfektif({ mode, ratingPemain, prefs, batas = BATAS_RATING }) {
  const dariMode = rentangUntukMode(mode, ratingPemain, batas);
  // `dariMode` dipakai panel untuk memutuskan apakah keterangan rentang perlu
  // ditampilkan: hanya mode yang menentukan rentangnya sendiri yang dijelaskan.
  if (dariMode) return { ...dariMode, progresif: false, dariMode: true };
  if (prefs?.progresif) {
    const [bawah, atas] = rentangProgresif(prefs.ratingMin ?? batas.min);
    return { ratingMin: bawah, ratingMax: atas, progresif: true, dariMode: false };
  }
  return {
    ratingMin: prefs?.ratingMin ?? batas.min,
    ratingMax: prefs?.ratingMax ?? batas.maks,
    progresif: false,
    dariMode: false,
  };
}

/**
 * Nama mode untuk ditampilkan pada layar, mis. "Soal Rating".
 *
 * Hanya mode yang benar-benar dibuka yang punya nama; mode tak dikenal
 * mengembalikan `null` supaya layar tidak menampilkan label karangan.
 */
export function namaModeUntukLayar(kunci) {
  if (!modeSah(kunci)) return null;
  return `tekaTeki.mode.${kunci}`;
}

/**
 * Apakah mode ini membawa pengaturan sendiri yang perlu dijelaskan ke pemain
 * (mis. rentang rating yang mengikuti rating pemainnya).
 */
export function modeMemberiRentang(modul) {
  return Boolean(cariMode(modul)?.rentangDariRating);
}
