/**
 * Glicko-2 untuk rating teka-teki (Mark Glickman, 2012).
 *
 * Dipakai mode latihan "Soal Rating": setiap soal diperlakukan sebagai lawan
 * dengan rating soalnya sendiri dan RD tetap, lalu hasil benar/salah menggeser
 * rating pemain. Rumusnya algoritma publik — tidak ada kode dari proyek lain
 * yang disalin, dan tidak ada dependensi di luar matematika murni.
 *
 * Kenapa Glicko-2, bukan Elo: Glicko membawa RD (ketidakpastian). Pemain baru
 * bergerak cepat, pemain berpengalaman bergerak halus, dan RD naik sendiri bila
 * lama tidak berlatih — tiga perilaku yang tidak dimiliki Elo dan justru penting
 * untuk latihan harian yang naik-turun.
 *
 * Konvensi: rating pada skala 1500, RD pada skala 350, volatilitas σ bawaan 0,06.
 * Semua fungsi murni; waktu disuntik agar hasil dapat diuji deterministik.
 */

/** Skala konversi Glicko-2 (400/ln 10). */
export const SKALA_GLICKO = 173.7178;
/** Batas atas RD; pemain yang lama jeda tidak pernah lebih tidak pasti dari ini. */
export const RD_MAKS = 350;
/** Batas bawah RD; pemain aktif tetap punya sedikit ketidakpastian. */
export const RD_MIN = 45;
/** Volatilitas sistem (τ). Semakin besar, rating makin mudah bergerak. */
export const TAU = 0.5;
/** Satu hari dianggap satu periode rating untuk kenaikan RD saat jeda. */
export const SATU_HARI = 86_400_000;

/** Rating awal pemain: 1200 dengan RD lebar, khas "belum tahu kemampuannya". */
export const RATING_AWAL = Object.freeze({ rating: 1200, rd: 350, vol: 0.06 });

/** RD yang dipakai untuk soal sebagai "lawan": soal dianggap cukup pasti. */
export const RD_SOAL = 80;

function jepit(nilai, min, max) {
  return Math.min(max, Math.max(min, nilai));
}

/**
 * Apakah objek ini rating Glicko yang bisa dipakai.
 * Nilai rusak dari penyimpanan (null, string, NaN) harus jatuh ke rating awal
 * alih-alih menghasilkan NaN yang merambat ke seluruh riwayat.
 */
export function ratingSah(nilai) {
  return Boolean(
    nilai
      && typeof nilai === "object"
      && Number.isFinite(Number(nilai.rating))
      && Number.isFinite(Number(nilai.rd))
      && Number.isFinite(Number(nilai.vol)),
  );
}

/** Rating yang dinormalkan: dibulatkan, dijepit ke rentang wajar, atau rating awal. */
export function normalkanRating(nilai) {
  if (!ratingSah(nilai)) return { ...RATING_AWAL };
  return {
    rating: Math.round(Number(nilai.rating)),
    rd: jepit(Math.round(Number(nilai.rd)), RD_MIN, RD_MAKS),
    vol: jepit(Number(nilai.vol), 0.01, 1),
    at: Number.isFinite(Number(nilai.at)) ? Number(nilai.at) : undefined,
    main: Number.isFinite(Number(nilai.main)) ? Math.max(0, Math.round(Number(nilai.main))) : 0,
  };
}

/**
 * RD setelah `lama` tanpa bermain — langkah 6 Glicko-2 untuk periode kosong.
 * Satu periode = satu hari, jadi latihan yang bolong membuat pemain "dibuka"
 * lagi perlahan, bukan langsung melompat seperti Elo.
 */
export function rdSetelahJeda(rating, sekarang = Date.now()) {
  const dasar = normalkanRating(rating);
  // Cap waktu 0 (epoch) sah; hanya "belum pernah bermain" yang dilewati.
  if (dasar.at === undefined) return dasar.rd;
  const hari = Math.max(0, (Number(sekarang) - dasar.at) / SATU_HARI);
  if (!Number.isFinite(hari) || hari <= 0) return dasar.rd;
  const phi = dasar.rd / SKALA_GLICKO;
  const phiBaru = Math.sqrt(phi * phi + dasar.vol * dasar.vol * hari);
  return jepit(phiBaru * SKALA_GLICKO, RD_MIN, RD_MAKS);
}

/**
 * Satu hasil terhadap satu lawan (satu soal).
 *
 * @param {{rating:number, rd:number, vol:number, at?:number}} pemain rating sekarang
 * @param {{rating:number, rd:number}} lawan rating soal
 * @param {0|0.5|1} skor 1 = benar, 0 = salah
 * @param {number} sekarang waktu hasil dicatat (ms)
 * @returns {{rating:number, rd:number, vol:number, at:number, main:number, delta:number}}
 */
export function perbaruiRatingGlicko(pemain, lawan, skor, sekarang = Date.now()) {
  const aku = normalkanRating(pemain);
  const dasarPhi = rdSetelahJeda(aku, sekarang) / SKALA_GLICKO;
  const mu = (aku.rating - 1500) / SKALA_GLICKO;
  const muLawan = (Number(lawan?.rating ?? 1500) - 1500) / SKALA_GLICKO;
  // RD lawan hanya dijaga dari nilai tak masuk akal; RD_MIN berlaku untuk pemain.
  const phiLawan = jepit(Number(lawan?.rd ?? RD_SOAL), 1, RD_MAKS) / SKALA_GLICKO;
  const hasil = skor >= 0.75 ? 1 : skor >= 0.25 ? 0.5 : 0;

  const g = 1 / Math.sqrt(1 + (3 * phiLawan * phiLawan) / (Math.PI * Math.PI));
  const harapan = 1 / (1 + Math.exp(-g * (mu - muLawan)));
  // Kasus ekstrem (harapan 0 atau 1) membuat v tak hingga; jepit supaya angka tetap wajar.
  const e = jepit(harapan, 1e-6, 1 - 1e-6);
  const v = 1 / (g * g * e * (1 - e));
  const delta = v * g * (hasil - e);

  // Volatilitas baru dengan algoritma Illinois (Glickman, langkah 5).
  const a = Math.log(aku.vol * aku.vol);
  const f = (x) => (
    (Math.exp(x) * (delta * delta - dasarPhi * dasarPhi - v - Math.exp(x)))
    / (2 * (dasarPhi * dasarPhi + v + Math.exp(x)) ** 2)
  ) - (x - a) / (TAU * TAU);

  let A = a;
  let B;
  if (delta * delta > dasarPhi * dasarPhi + v) {
    B = Math.log(delta * delta - dasarPhi * dasarPhi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0 && k < 100) k++;
    B = a - k * TAU;
  }
  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 100 && Math.abs(B - A) > 1e-6; i++) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA /= 2;
    }
    B = C;
    fB = fC;
  }
  const vol = Math.exp(A / 2);

  const phiBintang = Math.sqrt(dasarPhi * dasarPhi + vol * vol);
  const phiBaru = 1 / Math.sqrt(1 / (phiBintang * phiBintang) + 1 / v);
  const muBaru = mu + phiBaru * phiBaru * g * (hasil - e);

  const ratingBaru = Math.round(muBaru * SKALA_GLICKO + 1500);
  return {
    rating: ratingBaru,
    rd: jepit(Math.round(phiBaru * SKALA_GLICKO), RD_MIN, RD_MAKS),
    vol,
    at: Number(sekarang),
    main: aku.main + 1,
    // Selisih untuk ditampilkan ke pemain (mis. "+12" / "−7").
    delta: ratingBaru - aku.rating,
  };
}

/**
 * Satu periode rating dari BEBERAPA hasil sekaligus.
 *
 * Ini inti Glicko: semua partai dalam satu periode dihitung bersama memakai RD
 * dan volatilitas yang SAMA di awal periode, baru diperbarui di akhir. Menghitung
 * partai satu per satu (memakai hasil sebelumnya sebagai masukan berikutnya)
 * membuat rating bergerak terlalu jauh — kesalahan yang mudah terjadi.
 *
 * @param {{rating:number, rd:number, vol:number, at?:number}} pemain
 * @param {Array<{rating:number, rd?:number, skor:0|0.5|1}>} lawan daftar lawan pada periode ini
 * @param {number} sekarang
 */
export function perbaruiPeriodeGlicko(pemain, lawan, sekarang = Date.now()) {
  const daftar = Array.isArray(lawan) ? lawan.filter((l) => l && Number.isFinite(Number(l.rating))) : [];
  const aku = normalkanRating(pemain);
  if (!daftar.length) {
    // Periode kosong: Glicko hanya menaikkan RD (langkah 6), rating tidak bergerak.
    const rd = rdSetelahJeda(aku, sekarang);
    return { ...aku, rd, at: Number(sekarang), delta: 0 };
  }

  const phi = rdSetelahJeda(aku, sekarang) / SKALA_GLICKO;
  const mu = (aku.rating - 1500) / SKALA_GLICKO;

  // Kumpulkan g(φj), E, dan v dari seluruh hasil periode.
  let jumlahV = 0;
  let jumlahSkor = 0;
  const gPer = [];
  const ePer = [];
  for (const l of daftar) {
    const muLawan = (Number(l.rating) - 1500) / SKALA_GLICKO;
    const phiLawan = jepit(Number(l.rd ?? RD_SOAL), 1, RD_MAKS) / SKALA_GLICKO;
    const g = 1 / Math.sqrt(1 + (3 * phiLawan * phiLawan) / (Math.PI * Math.PI));
    const e = jepit(1 / (1 + Math.exp(-g * (mu - muLawan))), 1e-6, 1 - 1e-6);
    gPer.push(g);
    ePer.push(e);
    jumlahV += g * g * e * (1 - e);
    jumlahSkor += g * (Number(l.skor ?? 0) >= 0.75 ? 1 : Number(l.skor ?? 0) >= 0.25 ? 0.5 : 0);
  }
  const v = 1 / jumlahV;
  const delta = v * jumlahSkor;

  // Volatilitas (langkah 5) — sama seperti satu hasil, tetapi v dan delta periode.
  const a = Math.log(aku.vol * aku.vol);
  const f = (x) => (
    (Math.exp(x) * (delta * delta - phi * phi - v - Math.exp(x)))
    / (2 * (phi * phi + v + Math.exp(x)) ** 2)
  ) - (x - a) / (TAU * TAU);
  let A = a;
  let B;
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0 && k < 100) k++;
    B = a - k * TAU;
  }
  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 100 && Math.abs(B - A) > 1e-6; i++) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA /= 2;
    }
    B = C;
    fB = fC;
  }
  const vol = Math.exp(A / 2);

  const phiBintang = Math.sqrt(phi * phi + vol * vol);
  const phiBaru = 1 / Math.sqrt(1 / (phiBintang * phiBintang) + 1 / v);
  let muBaru = mu;
  for (let i = 0; i < daftar.length; i++) {
    const skor = Number(daftar[i].skor ?? 0) >= 0.75 ? 1 : Number(daftar[i].skor ?? 0) >= 0.25 ? 0.5 : 0;
    muBaru += phiBaru * phiBaru * gPer[i] * (skor - ePer[i]);
  }

  const ratingBaru = Math.round(muBaru * SKALA_GLICKO + 1500);
  return {
    rating: ratingBaru,
    rd: jepit(Math.round(phiBaru * SKALA_GLICKO), RD_MIN, RD_MAKS),
    vol,
    at: Number(sekarang),
    main: aku.main + daftar.length,
    delta: ratingBaru - aku.rating,
  };
}

/**
 * Perkiraan peluang menang terhadap lawan ber-rating `lawanRating`.
 * Dipakai untuk menjelaskan mengapa satu soal terasa berat: yang dihitung bukan
 * angka mentah, tetapi peluang yang diharapkan model.
 */
export function peluangMenangGlicko(pemain, lawanRating) {
  const aku = normalkanRating(pemain);
  const mu = (aku.rating - 1500) / SKALA_GLICKO;
  const muLawan = (Number(lawanRating ?? 1500) - 1500) / SKALA_GLICKO;
  return 1 / (1 + Math.exp(-(mu - muLawan)));
}

/**
 * Rating yang ditampilkan ke pemain: dibulatkan dan dijepit ke rentang soal
 * yang tersedia, supaya pencarian soal tidak pernah keluar dari kolam data.
 */
export function ratingTampil(nilai, { min = 600, max = 2800 } = {}) {
  const dasar = normalkanRating(nilai);
  return jepit(dasar.rating, min, max);
}
