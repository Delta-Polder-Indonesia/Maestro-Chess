// Glicko-2 untuk mode "Soal Rating": validasi rumus, ketahanan masukan rusak,
// dan perilaku yang dijanjikan ke pemain (menang naik, kalah turun, pemain baru
// bergerak lebih jauh daripada pemain berpengalaman).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  RATING_AWAL, RD_MAKS, RD_MIN, RD_SOAL,
  normalkanRating, peluangMenangGlicko, perbaruiPeriodeGlicko, perbaruiRatingGlicko,
  ratingSah, ratingTampil, rdSetelahJeda,
} from "../src/modul/tekaTeki/glicko.js";

const baca = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

/**
 * Pembanding independen: rumus Glicko-2 versi periode ditulis ULANG di sini
 * dengan gaya berbeda (tanpa penjepitan, memakai nama sesuai makalah) supaya
 * salah salin rumus di modul akan terlihat.
 *
 * Catatan kejujuran: nilai contoh di makalah Glickman tidak bisa diverifikasi
 * dari dalam sandbox ini (akses hanya ke GitHub/npm/PyPI), jadi yang dijanjikan
 * tes ini adalah KESAMAAN dengan implementasi kedua — bukan kesesuaian dengan
 * angka di makalah.
 */
function glickoReferensi({ rating, rd, vol }, lawan, tau = 0.5) {
  const SKALA = 173.7178;
  const mu = (rating - 1500) / SKALA;
  const phi = rd / SKALA;
  const g = [];
  const E = [];
  let v = 0;
  for (const l of lawan) {
    const muJ = (l.rating - 1500) / SKALA;
    const phiJ = (l.rd ?? 80) / SKALA;
    const gj = 1 / Math.sqrt(1 + (3 * phiJ * phiJ) / (Math.PI ** 2));
    const Ej = 1 / (1 + Math.exp(-gj * (mu - muJ)));
    g.push(gj);
    E.push(Ej);
    v += gj * gj * Ej * (1 - Ej);
  }
  v = 1 / v;
  let delta = 0;
  lawan.forEach((l, i) => { delta += v * g[i] * (l.skor - E[i]); });

  const a = Math.log(vol ** 2);
  const f = (x) => (
    (Math.exp(x) * (delta ** 2 - phi ** 2 - v - Math.exp(x))) / (2 * (phi ** 2 + v + Math.exp(x)) ** 2)
  ) - ((x - a) / tau ** 2);
  let A = a;
  let B;
  if (delta ** 2 > phi ** 2 + v) {
    B = Math.log(delta ** 2 - phi ** 2 - v);
  } else {
    // Langkah makalah: turunkan B sebesar tau sampai f(B) berpindah tanda.
    let k = 1;
    while (f(a - k * tau) < 0) k++;
    B = a - k * tau;
  }
  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 100 && Math.abs(B - A) > 1e-6; i++) {
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) { A = B; fA = fB; } else { fA /= 2; }
    B = C;
    fB = fC;
  }
  const volBaru = Math.exp(A / 2);
  const phiBintang = Math.sqrt(phi ** 2 + volBaru ** 2);
  const phiBaru = 1 / Math.sqrt(1 / phiBintang ** 2 + 1 / v);
  let muBaru = mu;
  lawan.forEach((l, i) => { muBaru += phiBaru ** 2 * g[i] * (l.skor - E[i]); });
  return {
    rating: Math.round(muBaru * SKALA + 1500),
    rd: Math.round(phiBaru * SKALA),
    vol: volBaru,
  };
}

test("hasil modul sama dengan pembanding independen (rumus yang sama, ditulis ulang)", () => {
  const kasus = [
    { awal: { rating: 1500, rd: 200, vol: 0.06 }, lawan: [{ rating: 1400, rd: 30, skor: 1 }] },
    { awal: { rating: 1500, rd: 200, vol: 0.06 }, lawan: [
      { rating: 1400, rd: 30, skor: 1 }, { rating: 1550, rd: 100, skor: 0 }, { rating: 1700, rd: 300, skor: 1 },
    ] },
    { awal: { rating: 1200, rd: 350, vol: 0.06 }, lawan: [{ rating: 1000, rd: 80, skor: 0 }] },
    { awal: { rating: 2100, rd: 60, vol: 0.04 }, lawan: [
      { rating: 2400, rd: 80, skor: 1 }, { rating: 2350, rd: 80, skor: 1 },
    ] },
    { awal: { rating: 900, rd: 120, vol: 0.09 }, lawan: [{ rating: 1500, rd: 80, skor: 0.5 }] },
  ];
  for (const { awal, lawan } of kasus) {
    const modul = perbaruiPeriodeGlicko({ ...awal, at: 0 }, lawan, 0);
    const acuan = glickoReferensi(awal, lawan);
    assert.equal(modul.rating, acuan.rating, `rating sama untuk ${JSON.stringify(awal)}`);
    assert.ok(Math.abs(modul.rd - acuan.rd) <= 1, `RD sama (±1): ${modul.rd} vs ${acuan.rd}`);
    assert.ok(Math.abs(modul.vol - acuan.vol) < 1e-9, `volatilitas identik: ${modul.vol} vs ${acuan.vol}`);
  }
});

test("contoh benchmark resmi Glickman (2012): tiga partai satu periode cocok angka rujukan", () => {
  // Contoh dari makalah Mark E. Glickman (2012), r=1500, RD=200, σ=0.06, τ=0.5:
  // lawan (1400, RD 30, menang), (1550, RD 100, kalah), (1700, RD 300, kalah)
  // menghasilkan r' ≈ 1464.06 (→ 1464), RD' ≈ 151.52 (→ 152), σ' ≈ 0.05999.
  const hasil = perbaruiPeriodeGlicko(
    { rating: 1500, rd: 200, vol: 0.06, at: 0 },
    [
      { rating: 1400, rd: 30, skor: 1 },
      { rating: 1550, rd: 100, skor: 0 },
      { rating: 1700, rd: 300, skor: 0 },
    ],
    0,
  );
  assert.equal(hasil.rating, 1464);
  assert.equal(hasil.rd, 152);
  assert.equal(hasil.delta, -36);
  assert.equal(hasil.main, 3);
  assert.ok(hasil.vol < 0.06, "volatilitas turun sedikit sesuai contoh Glickman, bukan naik");
  assert.ok(Math.abs(hasil.vol - 0.05999598) < 1e-6, `volatilitas presisi: ${hasil.vol}`);
});

test("konsistensi satu partai: perbaruiPeriodeGlicko identik dengan perbaruiRatingGlicko", () => {
  const skenario = [
    { pemain: { rating: 1200, rd: 350, vol: 0.06, at: 0 }, lawan: { rating: 1200, rd: RD_SOAL }, skor: 1 },
    { pemain: { rating: 1200, rd: 350, vol: 0.06, at: 0 }, lawan: { rating: 1200, rd: RD_SOAL }, skor: 0 },
    { pemain: { rating: 1500, rd: 110, vol: 0.06, at: 0 }, lawan: { rating: 1550, rd: 65 }, skor: 0.5 },
    // Kekalahan mengejutkan pemain mapan (skor = 0): volatilitas wajib naik pada kedua fungsi.
    { pemain: { rating: 1800, rd: 50, vol: 0.06, at: 0 }, lawan: { rating: 1200, rd: 50 }, skor: 0 },
    { pemain: { rating: 1400, rd: 90, vol: 0.05, at: 1_000 }, lawan: { rating: 1950, rd: 140 }, skor: 1 },
  ];
  for (const { pemain, lawan, skor } of skenario) {
    const tunggal = perbaruiRatingGlicko(pemain, lawan, skor, 86_400_000);
    const periode = perbaruiPeriodeGlicko(pemain, [{ ...lawan, skor }], 86_400_000);
    assert.equal(periode.rating, tunggal.rating);
    assert.equal(periode.rd, tunggal.rd);
    assert.equal(periode.delta, tunggal.delta);
    assert.equal(periode.main, tunggal.main);
    assert.equal(periode.at, tunggal.at);
    assert.ok(Math.abs(periode.vol - tunggal.vol) < 1e-12, `vol identik untuk skor ${skor}: ${periode.vol} vs ${tunggal.vol}`);
  }
});

test("multi-partai menang/seri/kalah dan masukan ekstrem bebas NaN atau Infinity", () => {
  const campuran = perbaruiPeriodeGlicko(
    { rating: 1600, rd: 120, vol: 0.06, at: 0 },
    [
      { rating: 1350, rd: 45, skor: 1 },
      { rating: 1600, rd: 80, skor: 0.5 },
      { rating: 1850, rd: 150, skor: 0 },
      { rating: NaN, rd: 80, skor: 1 },
      { rating: 1500, rd: 80, skor: NaN },
      null,
    ],
    Number.NaN,
  );
  assert.equal(campuran.main, 3, "hanya tiga lawan sah yang dihitung");
  for (const field of ["rating", "rd", "vol", "at", "main", "delta"]) {
    assert.ok(Number.isFinite(campuran[field]), `field ${field} harus berhingga, dapat ${campuran[field]}`);
  }
  assert.ok(campuran.rd >= RD_MIN && campuran.rd <= RD_MAKS);
  assert.ok(campuran.vol >= 0.01 && campuran.vol <= 1);

  const ekstrem = perbaruiPeriodeGlicko(
    { rating: 2600, rd: 45, vol: 0.06, at: 0 },
    Array.from({ length: 25 }, () => ({ rating: 600, rd: 45, skor: 0 })),
    Infinity,
  );
  for (const field of ["rating", "rd", "vol", "at", "main", "delta"]) {
    assert.ok(Number.isFinite(ekstrem[field]), `ekstrem ${field} tetap berhingga`);
  }
});

test("satu periode tidak sama dengan tiga pembaruan berurutan", () => {
  // Bukti bahwa fungsi periode benar-benar mengumpulkan hasil: bila hasil
  // dihitung berurutan, rating bergerak terlalu jauh. Dua jalur ini HARUS beda.
  const awal = { rating: 1500, rd: 200, vol: 0.06, at: 0 };
  const lawan = [
    { rating: 1550, rd: 100, skor: 0 },
    { rating: 1700, rd: 300, skor: 1 },
    { rating: 1400, rd: 30, skor: 1 },
  ];
  const periode = perbaruiPeriodeGlicko(awal, lawan, 0);
  let berurutan = awal;
  for (const l of lawan) berurutan = perbaruiRatingGlicko(berurutan, l, l.skor, 0);
  assert.notEqual(periode.rating, berurutan.rating, "dua cara ini tidak boleh menghasilkan angka sama");
  assert.ok(Math.abs(periode.rating - 1500) < Math.abs(berurutan.rating - 1500), "periode bergerak lebih halus");
});

test("periode kosong hanya menaikkan RD, rating tidak bergerak", () => {
  const hasil = perbaruiPeriodeGlicko({ rating: 1500, rd: 60, vol: 0.06, at: 0 }, [], 86_400_000 * 10);
  assert.equal(hasil.rating, 1500, "rating tetap");
  assert.equal(hasil.delta, 0, "delta nol");
  assert.ok(hasil.rd > 60, "RD naik setelah jeda");
});

test("menang menaikkan rating, kalah menurunkannya", () => {
  const awal = { rating: 1500, rd: 100, vol: 0.06 };
  const menang = perbaruiRatingGlicko(awal, { rating: 1500, rd: RD_SOAL }, 1, 0);
  const kalah = perbaruiRatingGlicko(awal, { rating: 1500, rd: RD_SOAL }, 0, 0);
  assert.ok(menang.rating > 1500, "menang menaikkan rating");
  assert.ok(kalah.rating < 1500, "kalah menurunkan rating");
  assert.ok(menang.delta > 0 && kalah.delta < 0, "delta bertanda benar");
  assert.equal(menang.main, 1, "jumlah main bertambah");
});

test("kalah dari soal yang jauh lebih mudah menurunkan lebih banyak daripada kalah dari soal sulit", () => {
  const awal = { rating: 1600, rd: 80, vol: 0.06 };
  const kalahMudah = perbaruiRatingGlicko(awal, { rating: 1000, rd: RD_SOAL }, 0, 0);
  const kalahSulit = perbaruiRatingGlicko(awal, { rating: 2400, rd: RD_SOAL }, 0, 0);
  assert.ok(kalahMudah.delta < kalahSulit.delta, "kalah dari soal mudah lebih mahal");
  // Menang dari soal sulit bernilai lebih besar daripada menang dari soal mudah.
  const menangSulit = perbaruiRatingGlicko(awal, { rating: 2400, rd: RD_SOAL }, 1, 0);
  const menangMudah = perbaruiRatingGlicko(awal, { rating: 1000, rd: RD_SOAL }, 1, 0);
  assert.ok(menangSulit.delta > menangMudah.delta, "menang dari soal sulit lebih bernilai");
});

test("pemain baru bergerak lebih jauh daripada pemain dengan RD kecil", () => {
  const baru = perbaruiRatingGlicko({ rating: 1500, rd: 350, vol: 0.06 }, { rating: 1500, rd: RD_SOAL }, 1, 0);
  const mapan = perbaruiRatingGlicko({ rating: 1500, rd: 50, vol: 0.06 }, { rating: 1500, rd: RD_SOAL }, 1, 0);
  assert.ok(baru.delta > mapan.delta, "RD besar = pergerakan besar");
  assert.ok(baru.rd < 350, "RD menyempit setelah bermain");
});

test("jeda panjang menaikkan RD, dan tidak pernah melewati batas", () => {
  const dasar = { rating: 1400, rd: 60, vol: 0.06, at: 0 };
  const sehari = rdSetelahJeda(dasar, 86_400_000);
  const sebulan = rdSetelahJeda(dasar, 86_400_000 * 30);
  assert.ok(sehari > 60, "satu hari tanpa bermain menaikkan RD");
  assert.ok(sebulan > sehari, "makin lama jeda makin besar RD");
  assert.ok(sebulan <= RD_MAKS, "RD tidak pernah melewati batas atas");
  assert.equal(rdSetelahJeda({ ...dasar, at: undefined }, 86_400_000), dasar.rd, "tanpa cap waktu, RD tetap");
  assert.equal(rdSetelahJeda(dasar, 0), dasar.rd, "waktu mundur tidak mengubah apa pun");
});

test("masukan rusak jatuh ke rating awal, bukan NaN", () => {
  for (const rusak of [null, undefined, {}, "abc", { rating: NaN, rd: 80, vol: 0.06 }, 42]) {
    assert.equal(ratingSah(rusak), false, `masukan ${JSON.stringify(rusak)} ditolak`);
    const normal = normalkanRating(rusak);
    assert.equal(normal.rating, RATING_AWAL.rating);
    assert.equal(normal.rd, RATING_AWAL.rd);
    assert.equal(normal.vol, RATING_AWAL.vol);
  }
  // Hasil dari rating rusak tetap angka yang sah, bukan NaN yang merambat.
  const hasil = perbaruiRatingGlicko(null, { rating: 1200, rd: RD_SOAL }, 1, 0);
  assert.ok(Number.isFinite(hasil.rating) && Number.isFinite(hasil.rd), "hasil tetap angka sah");
});

test("regresi validasi input lawan (satu pertandingan): null, undefined, dan string kosong memakai fallback RD_SOAL/1500, bukan 0", () => {
  const pemain = { rating: 1500, rd: 200, vol: 0.06, at: 0 };

  // Acuan eksplisit dengan fallback baku (rating 1500, RD 80) dan jebakan 0 (rating 0 / RD 1).
  const acuanRdBaku = perbaruiRatingGlicko(pemain, { rating: 1850, rd: RD_SOAL }, 1, 0);
  const jebakanRdNol = perbaruiRatingGlicko(pemain, { rating: 1850, rd: 0 }, 1, 0);
  assert.notEqual(acuanRdBaku.vol, jebakanRdNol.vol, "RD_SOAL (80) berbeda nyata dari RD 0→1");

  for (const rdKosong of [null, undefined, "", "   "]) {
    const hasil = perbaruiRatingGlicko(pemain, { rating: 1850, rd: rdKosong }, 1, 0);
    assert.deepEqual(hasil, acuanRdBaku, `rd=${JSON.stringify(rdKosong)} wajib jatuh ke RD_SOAL`);
    assert.notEqual(hasil.vol, jebakanRdNol.vol, `rd=${JSON.stringify(rdKosong)} tidak boleh dianggap 0`);
  }

  const acuanRatingBaku = perbaruiRatingGlicko(pemain, { rating: 1500, rd: 95 }, 0, 0);
  const jebakanRatingNol = perbaruiRatingGlicko(pemain, { rating: 0, rd: 95 }, 0, 0);
  assert.notEqual(acuanRatingBaku.rating, jebakanRatingNol.rating, "lawan 1500 berbeda jauh dari lawan 0");

  for (const ratingKosong of [null, undefined, "", "   "]) {
    const hasil = perbaruiRatingGlicko(pemain, { rating: ratingKosong, rd: 95 }, 0, 0);
    assert.deepEqual(hasil, acuanRatingBaku, `rating=${JSON.stringify(ratingKosong)} wajib jatuh ke 1500`);
    assert.notEqual(hasil.rating, jebakanRatingNol.rating, `rating=${JSON.stringify(ratingKosong)} tidak boleh dianggap 0`);
  }

  // RD dan rating numerik valid tetap dipakai apa adanya (termasuk string angka valid).
  const acuanValid = perbaruiRatingGlicko(pemain, { rating: 1725, rd: 140 }, 1, 0);
  assert.deepEqual(perbaruiRatingGlicko(pemain, { rating: "1725", rd: "140" }, 1, 0), acuanValid);
  assert.notEqual(acuanValid.rating, perbaruiRatingGlicko(pemain, { rating: 1500, rd: 140 }, 1, 0).rating);
  assert.notEqual(acuanValid.vol, perbaruiRatingGlicko(pemain, { rating: 1725, rd: RD_SOAL }, 1, 0).vol);

  // NaN dan ±Infinity pada satu pertandingan tetap jatuh ke fallback 1500 / RD_SOAL.
  const acuanPenuh = perbaruiRatingGlicko(pemain, { rating: 1500, rd: RD_SOAL }, 1, 0);
  for (const takHingga of [Number.NaN, Infinity, -Infinity]) {
    assert.deepEqual(perbaruiRatingGlicko(pemain, { rating: takHingga, rd: RD_SOAL }, 1, 0), acuanPenuh);
    assert.deepEqual(perbaruiRatingGlicko(pemain, { rating: 1500, rd: takHingga }, 1, 0), acuanPenuh);
  }
});

test("regresi validasi input lawan (multi-pertandingan perbaruiPeriodeGlicko): konsisten memakai fallback dan tidak menganggap kosong sebagai 0", () => {
  const pemain = { rating: 1500, rd: 200, vol: 0.06, at: 0 };

  // 1. Konsistensi penuh dengan jalur satu pertandingan untuk null, undefined, dan "".
  for (const kosong of [null, undefined, "", "   "]) {
    const tunggalRd = perbaruiRatingGlicko(pemain, { rating: 1850, rd: kosong }, 1, 0);
    const periodeRd = perbaruiPeriodeGlicko(pemain, [{ rating: 1850, rd: kosong, skor: 1 }], 0);
    assert.deepEqual(periodeRd, tunggalRd, `periode rd=${JSON.stringify(kosong)} identik dengan satu pertandingan`);

    const tunggalRating = perbaruiRatingGlicko(pemain, { rating: kosong, rd: 95 }, 0, 0);
    const periodeRating = perbaruiPeriodeGlicko(pemain, [{ rating: kosong, rd: 95, skor: 0 }], 0);
    assert.deepEqual(periodeRating, tunggalRating, `periode rating=${JSON.stringify(kosong)} identik dengan satu pertandingan`);
  }

  // 2. Multi-pertandingan sesungguhnya: campuran rd/rating kosong harus identik dengan fallback eksplisit,
  //    serta berbeda dari jebakan konversi 0 (rating 0 atau rd 0→1).
  const periodeKosong = perbaruiPeriodeGlicko(
    pemain,
    [
      { rating: null, rd: null, skor: 0 },
      { rating: undefined, rd: undefined, skor: 1 },
      { rating: "", rd: "", skor: 0 },
      { rating: 1720, rd: 135, skor: 1 },
    ],
    0,
  );
  const periodeAcuan = perbaruiPeriodeGlicko(
    pemain,
    [
      { rating: 1500, rd: RD_SOAL, skor: 0 },
      { rating: 1500, rd: RD_SOAL, skor: 1 },
      { rating: 1500, rd: RD_SOAL, skor: 0 },
      { rating: 1720, rd: 135, skor: 1 },
    ],
    0,
  );
  const periodeJebakanNol = perbaruiPeriodeGlicko(
    pemain,
    [
      { rating: 0, rd: 0, skor: 0 },
      { rating: 1500, rd: RD_SOAL, skor: 1 },
      { rating: 0, rd: 0, skor: 0 },
      { rating: 1720, rd: 135, skor: 1 },
    ],
    0,
  );
  assert.deepEqual(periodeKosong, periodeAcuan, "multi-pertandingan memakai 1500 dan RD_SOAL pada field kosong");
  assert.notEqual(periodeKosong.rating, periodeJebakanNol.rating, "field kosong tidak pernah diperlakukan sebagai angka 0");

  // 3. NaN dan ±Infinity tetap ditangani sesuai validasi yang berlaku:
  //    rating NaN/±Infinity atau skor kosong/NaN/±Infinity diabaikan dari daftar periode,
  //    sedangkan rd NaN/±Infinity pada lawan berating sah memakai RD_SOAL.
  const denganRusak = perbaruiPeriodeGlicko(
    pemain,
    [
      { rating: 1650, rd: Number.NaN, skor: 1 },
      { rating: 1400, rd: Infinity, skor: 0 },
      { rating: Number.NaN, rd: 80, skor: 1 },
      { rating: Infinity, rd: 80, skor: 1 },
      { rating: -Infinity, rd: 80, skor: 0 },
      { rating: 1500, rd: 80, skor: null },
      { rating: 1500, rd: 80, skor: "" },
      { rating: 1500, rd: 80, skor: Infinity },
    ],
    0,
  );
  const hanyaSah = perbaruiPeriodeGlicko(
    pemain,
    [
      { rating: 1650, rd: RD_SOAL, skor: 1 },
      { rating: 1400, rd: RD_SOAL, skor: 0 },
    ],
    0,
  );
  assert.equal(denganRusak.main, 2);
  assert.deepEqual(denganRusak, hanyaSah);
});

test("regresi validasi ratingSah, normalkanRating, dan peluangMenangGlicko terhadap null dan string kosong", () => {
  for (const kosong of [null, undefined, "", "   "]) {
    assert.equal(ratingSah({ rating: kosong, rd: 80, vol: 0.06 }), false);
    assert.equal(ratingSah({ rating: 1500, rd: kosong, vol: 0.06 }), false);
    assert.equal(ratingSah({ rating: 1500, rd: 80, vol: kosong }), false);
    assert.deepEqual(normalkanRating({ rating: kosong, rd: kosong, vol: kosong }), { ...RATING_AWAL });
  }

  // Cap waktu `at: null` atau `at: ""` tidak boleh berubah menjadi epoch 0.
  assert.equal(normalkanRating({ rating: 1500, rd: 80, vol: 0.06, at: null }).at, undefined);
  assert.equal(normalkanRating({ rating: 1500, rd: 80, vol: 0.06, at: "" }).at, undefined);
  assert.equal(normalkanRating({ rating: 1500, rd: 80, vol: 0.06, at: 0 }).at, 0);

  // peluangMenangGlicko dengan lawan kosong/NaN/Infinity memakai fallback 1500, bukan 0.
  const pemain1500 = { rating: 1500, rd: 80, vol: 0.06 };
  for (const lawanKosong of [null, undefined, "", "   ", Number.NaN, Infinity, -Infinity]) {
    assert.ok(
      Math.abs(peluangMenangGlicko(pemain1500, lawanKosong) - 0.5) < 1e-9,
      `peluang terhadap ${JSON.stringify(lawanKosong)} wajib memakai lawan 1500`,
    );
  }
});

test("RD dan volatilitas yang tidak masuk akal dijepit ke rentang wajar", () => {
  const normal = normalkanRating({ rating: 1500, rd: 5, vol: 99, at: 0 });
  assert.equal(normal.rd, RD_MIN, "RD terlalu kecil dijepit ke bawah");
  assert.ok(normal.vol <= 1, "volatilitas dijepit");
  const besar = normalkanRating({ rating: 1500, rd: 5000, vol: 0.06 });
  assert.equal(besar.rd, RD_MAKS, "RD terlalu besar dijepit ke atas");
});

test("peluang menang masuk akal dan simetris", () => {
  const pemain = { rating: 1500, rd: 80, vol: 0.06 };
  assert.ok(Math.abs(peluangMenangGlicko(pemain, 1500) - 0.5) < 1e-9, "rating sama = peluang separuh");
  assert.ok(peluangMenangGlicko(pemain, 1000) > 0.9, "lawan jauh lebih lemah = peluang besar");
  assert.ok(peluangMenangGlicko(pemain, 2200) < 0.1, "lawan jauh lebih kuat = peluang kecil");
});

test("rating yang ditampilkan selalu di dalam rentang soal", () => {
  assert.equal(ratingTampil({ rating: 5000, rd: 80, vol: 0.06 }, { min: 600, max: 2800 }), 2800);
  assert.equal(ratingTampil({ rating: 100, rd: 80, vol: 0.06 }, { min: 600, max: 2800 }), 600);
  assert.equal(ratingTampil({ rating: 1234.6, rd: 80, vol: 0.06 }), 1235, "dibulatkan");
});

test("modul rating tetap murni: tanpa React, DOM, atau jaringan", () => {
  const isi = baca("../src/modul/tekaTeki/glicko.js");
  assert.ok(!/from "react"/.test(isi), "bebas React");
  assert.ok(!/\bdocument\.|\bwindow\.|localStorage/.test(isi), "bebas DOM dan penyimpanan");
  assert.ok(!/\bfetch\(/.test(isi), "bebas jaringan");
  assert.ok(!/chess\.js/.test(isi), "tidak butuh chess.js");
});

/* ==========================================================================
 * Penyimpanan rating pemain — batas antara latihan dan localStorage.
 * Penyimpanan disuntik lewat parameter agar tes tidak menyentuh mesin uji.
 * ========================================================================== */

test("rating tersimpan dibaca kembali, dan data rusak jatuh ke rating awal", async () => {
  const { bacaRatingPemain, simpanRatingPemain, ratingAwal } = await import(
"../src/halaman/TekaTeki/rating/ratingPemain.js"
  );
  const simpan = new Map();
  const tulisKe = (k, v) => simpan.set(k, v);
  const bacaDari = (k, bawaan) => simpan.get(k) ?? bawaan;

  assert.equal(bacaRatingPemain(bacaDari).rating, ratingAwal().rating, "kosong = rating awal");
  simpanRatingPemain({ rating: 1650, rd: 90, vol: 0.06, at: 123, main: 12 }, tulisKe);
  const terbaca = bacaRatingPemain(bacaDari);
  assert.equal(terbaca.rating, 1650);
  assert.equal(terbaca.main, 12);

  // Nilai rusak: bukan JSON, JSON rusak bentuk, dan NaN.
  for (const rusak of ["{bukan json", '{"rating":"x"}', "NaN"]) {
    simpan.set("puzzleRatingGlicko", rusak);
    const hasil = bacaRatingPemain(bacaDari);
    assert.ok(Number.isFinite(hasil.rating), `nilai rusak ${rusak} tetap menghasilkan angka`);
  }
  // Angka lama (bukan JSON) tetap dihormati sebagai rating.
  simpan.set("puzzleRatingGlicko", "1450");
  assert.equal(bacaRatingPemain(bacaDari).rating, 1450, "format angka lama masih dibaca");
});

test("penyimpanan yang diblokir tidak menghentikan latihan", async () => {
  const { simpanRatingPemain, catatDelta } = await import("../src/halaman/TekaTeki/rating/ratingPemain.js");
  const gagal = () => { throw new Error("storage diblokir"); };
  assert.doesNotThrow(() => simpanRatingPemain({ rating: 1500, rd: 80, vol: 0.06 }, gagal));
  assert.doesNotThrow(() => catatDelta([], { delta: 5, dari: 1500, ke: 1505 }, gagal));
});

test("soal tanpa rating tidak menggerakkan rating pemain", async () => {
  const { hitungRatingSetelahSoal } = await import("../src/halaman/TekaTeki/rating/ratingPemain.js");
  const awal = { rating: 1500, rd: 100, vol: 0.06, main: 3 };
  for (const soal of [{}, { rating: null }, { rating: 0 }, { rating: "abc" }]) {
    const hasil = hitungRatingSetelahSoal(awal, soal, true);
    assert.equal(hasil.rating, null, "tidak ada lawan = tidak ada perubahan");
    assert.equal(hasil.delta, 0);
  }
  const berating = hitungRatingSetelahSoal(awal, { rating: 1500 }, true);
  assert.ok(berating.rating && berating.rating.rating > 1500, "soal berating menggerakkan rating");
  assert.ok(berating.delta > 0);
});

test("riwayat perubahan rating dipotong dan diurutkan terbaru dulu", async () => {
  const { catatDelta, bacaDelta, MAKS_DELTA } = await import("../src/halaman/TekaTeki/rating/ratingPemain.js");
  const simpan = new Map();
  const tulisKe = (k, v) => simpan.set(k, v);
  let riwayat = [];
  for (let i = 1; i <= MAKS_DELTA + 5; i++) {
    riwayat = catatDelta(riwayat, { delta: i, dari: 1500, ke: 1500 + i, waktu: i }, tulisKe);
  }
  assert.equal(riwayat.length, MAKS_DELTA, "riwayat dipotong ke batas");
  assert.equal(riwayat[0].delta, MAKS_DELTA + 5, "entri terbaru di depan");
  const terbaca = bacaDelta((k, b) => simpan.get(k) ?? b);
  assert.equal(terbaca.length, MAKS_DELTA);
  // Selisih 0 tidak dicatat: soal tanpa rating tidak mengotori riwayat.
  assert.deepEqual(catatDelta(riwayat, { delta: 0 }, tulisKe), riwayat);
});

/* ==========================================================================
 * Hook rating — regresi bug nyata: selisih hasil hanya muncul di panggilan
 * pertama karena perhitungan dilakukan di dalam pembaruan fungsional React
 * (yang dieksekusi tertunda). Tes ini menjaga agar SETIAP hasil menampilkan
 * selisihnya, bukan hanya yang pertama.
 * ========================================================================== */
test("setiap hasil menampilkan selisih rating, bukan hanya yang pertama", async () => {
  const React = (await import("react")).default;
  const TestRenderer = (await import("react-test-renderer")).default;
  const { act } = TestRenderer;
  const modul = await import("../src/modul/tekaTeki/index.js");

  const berkas = new Map();
  globalThis.localStorage = {
    getItem: (k) => (berkas.has(k) ? berkas.get(k) : null),
    setItem: (k, v) => berkas.set(k, String(v)),
    removeItem: (k) => berkas.delete(k),
  };

  const { readFileSync } = await import("node:fs");
  const ts = (await import("typescript")).default;
  const { createRequire } = await import("node:module");
  const nodeRequire = createRequire(import.meta.url);
  const kompilasi = (path, deps = {}) => {
    const src = readFileSync(new URL(path, import.meta.url), "utf8");
    const js = ts.transpileModule(src, {
      fileName: path,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const m = { exports: {} };
    new Function("require", "module", "exports", js)((id) => {
      if (id === "react" || id === "react/jsx-runtime") return nodeRequire(id);
      if (deps[id]) return deps[id];
      throw new Error(`dep tak terduga: ${id}`);
    }, m, m.exports);
    return m.exports;
  };

  const simpan = { bacaTeks: (k, b) => (berkas.has(k) ? berkas.get(k) : b), tulis: (k, v) => berkas.set(k, String(v)) };
  const ratingPemain = kompilasi("../src/halaman/TekaTeki/rating/ratingPemain.js", {
    "../../../modul/sesi/preferensi.js": simpan,
    "../../../modul/tekaTeki/index.js": modul,
  });
  const hook = kompilasi("../src/halaman/TekaTeki/rating/useRatingTekaTeki.js", {
    "./ratingPemain.js": ratingPemain,
  }).default;

  let h = null;
  function Harness() { h = hook(); return null; }
  act(() => { TestRenderer.create(React.createElement(Harness)); });
  assert.equal(h.rating.rating, modul.RATING_AWAL.rating, "mulai dari rating awal");

  const urutan = [
    { id: "a", rating: 1500, benar: true },
    { id: "b", rating: 2200, benar: true },
    { id: "c", rating: 1500, benar: false },
    { id: "d", rating: 900, benar: true },
  ];
  for (const kasus of urutan) {
    const sebelum = h.rating.rating;
    let delta;
    act(() => { delta = h.catatHasil({ id: kasus.id, rating: kasus.rating }, kasus.benar); });
    assert.notEqual(delta, 0, `soal ${kasus.id} menggerakkan rating`);
    assert.equal(h.rating.rating, sebelum + delta, `rating ${kasus.id} bertambah sesuai delta`);
    assert.equal(h.deltaTerakhir, delta, `selisih ${kasus.id} terlihat di layar, bukan hanya yang pertama`);
  }

  // Soal tanpa rating tidak mengubah apa pun dan tidak mengotori riwayat.
  const panjangRiwayat = h.riwayat.length;
  act(() => { h.catatHasil({ id: "harian", rating: null }, true); });
  assert.equal(h.riwayat.length, panjangRiwayat, "riwayat tidak bertambah");
  assert.equal(h.deltaTerakhir, null, "tidak ada selisih palsu");

  // Nilai bertahan setelah layar dibuka ulang.
  let h2 = null;
  function Harness2() { h2 = hook(); return null; }
  act(() => { TestRenderer.create(React.createElement(Harness2)); });
  assert.equal(h2.rating.rating, h.rating.rating, "rating terbaca kembali dari penyimpanan");
  assert.equal(h2.riwayat.length, panjangRiwayat, "riwayat terbaca kembali");
});
