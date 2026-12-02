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

function normalkanSkor(skor) {
  const angka = Number(skor);
  return angka >= 0.75 ? 1 : angka >= 0.25 ? 0.5 : 0;
}

function waktuValid(sekarang) {
  const angka = Number(sekarang);
  return Number.isFinite(angka) ? angka : Date.now();
}

/**
 * Langkah 5 Glicko-2 (algoritma Illinois, Glickman 2012) untuk mencari
 * volatilitas baru σ' dari φ, σ, v, dan Δ. Dipakai bersama oleh pembaruan
 * satu partai maupun multi-partai agar perilakunya identik.
 */
function hitungVolatilitasBaru(phi, vol, v, delta) {
  const a = Math.log(vol * vol);
  const deltaKuadrat = delta * delta;
  const phiKuadrat = phi * phi;
  const f = (x) => {
    const ex = Math.exp(x);
    const penyebut = phiKuadrat + v + ex;
    return ((ex * (deltaKuadrat - phiKuadrat - v - ex)) / (2 * penyebut * penyebut))
      - ((x - a) / (TAU * TAU));
  };

  let A = a;
  let B;
  if (deltaKuadrat > phiKuadrat + v) {
    B = Math.log(deltaKuadrat - phiKuadrat - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0 && k < 100) k++;
    B = a - k * TAU;
  }
  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 100 && Math.abs(B - A) > 1e-6; i++) {
    if (Math.abs(fB - fA) < 1e-15) break;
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
  const kandidat = Math.exp(A / 2);
  return Number.isFinite(kandidat) ? jepit(kandidat, 0.01, 1) : vol;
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
  const capWaktu = waktuValid(sekarang);
  const aku = normalkanRating(pemain);
  const dasarPhi = rdSetelahJeda(aku, capWaktu) / SKALA_GLICKO;
  const mu = (aku.rating - 1500) / SKALA_GLICKO;
  const ratingLawan = Number(lawan?.rating);
  const muLawan = ((Number.isFinite(ratingLawan) ? ratingLawan : 1500) - 1500) / SKALA_GLICKO;
  // RD lawan hanya dijaga dari nilai tak masuk akal; RD_MIN berlaku untuk pemain.
  const rdLawan = Number(lawan?.rd);
  const phiLawan = jepit(Number.isFinite(rdLawan) ? rdLawan : RD_SOAL, 1, RD_MAKS) / SKALA_GLICKO;
  const hasil = normalkanSkor(skor);

  const g = 1 / Math.sqrt(1 + (3 * phiLawan * phiLawan) / (Math.PI * Math.PI));
  const harapan = 1 / (1 + Math.exp(-g * (mu - muLawan)));
  // Kasus ekstrem (harapan 0 atau 1) membuat v tak hingga; jepit supaya angka tetap wajar.
  const e = jepit(harapan, 1e-6, 1 - 1e-6);
  const v = 1 / (g * g * e * (1 - e));
  const selisih = g * (hasil - e);
  const delta = v * selisih;

  const vol = hitungVolatilitasBaru(dasarPhi, aku.vol, v, delta);

  const phiBintang = Math.sqrt(dasarPhi * dasarPhi + vol * vol);
  const phiBaru = 1 / Math.sqrt(1 / (phiBintang * phiBintang) + 1 / v);
  const muBaru = mu + phiBaru * phiBaru * selisih;

  const ratingBaru = Math.round(muBaru * SKALA_GLICKO + 1500);
  return {
    rating: ratingBaru,
    rd: jepit(Math.round(phiBaru * SKALA_GLICKO), RD_MIN, RD_MAKS),
    vol,
    at: capWaktu,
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
  const capWaktu = waktuValid(sekarang);
  const daftar = Array.isArray(lawan)
    ? lawan.filter((l) => l && Number.isFinite(Number(l.rating)) && Number.isFinite(Number(l.skor)))
    : [];
  const aku = normalkanRating(pemain);
  if (!daftar.length) {
    // Periode kosong: Glicko hanya menaikkan RD (langkah 6), rating tidak bergerak.
    const rd = Math.round(rdSetelahJeda(aku, capWaktu));
    return { ...aku, rd: jepit(rd, RD_MIN, RD_MAKS), at: capWaktu, delta: 0 };
  }

  const phi = rdSetelahJeda(aku, capWaktu) / SKALA_GLICKO;
  const mu = (aku.rating - 1500) / SKALA_GLICKO;

  // Langkah 3 & 4 Glickman (2012): kumpulkan g(φj), E(μ, μj, φj), varians v,
  // dan jumlah selisih berbobot Σ g(φj)(sj − Ej) untuk Δ = v × Σ g(φj)(sj − Ej).
  let jumlahInvV = 0;
  let jumlahSelisih = 0;
  for (const l of daftar) {
    const muLawan = (Number(l.rating) - 1500) / SKALA_GLICKO;
    const rdLawan = Number(l.rd);
    const phiLawan = jepit(Number.isFinite(rdLawan) ? rdLawan : RD_SOAL, 1, RD_MAKS) / SKALA_GLICKO;
    const g = 1 / Math.sqrt(1 + (3 * phiLawan * phiLawan) / (Math.PI * Math.PI));
    const e = jepit(1 / (1 + Math.exp(-g * (mu - muLawan))), 1e-6, 1 - 1e-6);
    const hasil = normalkanSkor(l.skor);
    jumlahInvV += g * g * e * (1 - e);
    jumlahSelisih += g * (hasil - e);
  }
  const v = 1 / jumlahInvV;
  const delta = v * jumlahSelisih;

  const vol = hitungVolatilitasBaru(phi, aku.vol, v, delta);

  const phiBintang = Math.sqrt(phi * phi + vol * vol);
  const phiBaru = 1 / Math.sqrt(1 / (phiBintang * phiBintang) + 1 / v);
  const muBaru = mu + phiBaru * phiBaru * jumlahSelisih;

  const ratingBaru = Math.round(muBaru * SKALA_GLICKO + 1500);
  return {
    rating: ratingBaru,
    rd: jepit(Math.round(phiBaru * SKALA_GLICKO), RD_MIN, RD_MAKS),
    vol,
    at: capWaktu,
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
