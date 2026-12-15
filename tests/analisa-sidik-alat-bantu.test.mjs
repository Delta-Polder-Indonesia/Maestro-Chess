/**
 * Karakterisasi sidik alat bantu live (overlay saran langkah seperti Titan Chess).
 *
 * Memastikan modul murni ini:
 *  - menandai pola pemakai overlay (jeda menggerombol di batas waktu mesin,
 *    peringkat-1 terus-menerus termasuk di posisi sulit, langkah instan
 *    sempurna) tanpa bergantung pada angka `movetime` satu alat;
 *  - TIDAK menuduh pemain manusia normal (jam menyebar, menyimpang di posisi
 *    sulit, berpikir lama saat sulit);
 *  - jujur saat data tidak ada (tanpa jam, tanpa MultiPV, sampel kecil);
 *  - hanya menilai warna tersangka, bukan lawannya;
 *  - agregat menjumlahkan pembilang/penyebut, bukan merata-ratakan persentase;
 *  - TIDAK mengubah skor kecurigaan inti maupun kebijakannya.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  AMBANG_SIDIK,
  SIDIK_TIDAK_ADA,
  agregatSidikAlatBantu,
  deteksiJedaKhas,
  deteksiLangkahInstan,
  deteksiPemilihanSulit,
  hitungSidikAlatBantu,
} from "../src/modul/analisis/antiCheatSidik.js";
import { hitungSkorKecurigaan } from "../src/modul/analisis/antiCheatSkor.js";
import { AMBANG as AMBANG_INTI } from "../src/modul/analisis/antiCheatDasar.js";
import { tingkatDariSkor } from "../src/modul/analisis/antiCheatKalibrasi.js";

/* --------------------------------------------------------------- pabrik data */

/**
 * Bangun `moves` meniru `parsePGN()`: `moves[0]` posisi awal, lalu satu entri
 * per langkah. `kandidat` posisi yang DIHADAPI pemain disimpan pada entri
 * sebelumnya (konvensi `skorAntiCheat.js`), jadi kandidat untuk langkah ke-i
 * ditempel di `daftar[i - 1]`.
 */
function bangunMoves(spesifikasi) {
  const moves = [
    {
      san: "",
      color: "w",
      uci: null,
      kandidat: [],
      previousStaticEvals: [["cp", "20"], ["cp", "20"]],
      clock: { white: 180, black: 180 },
    },
  ];
  spesifikasi.forEach((s, i) => {
    const warna = i % 2 === 0 ? "w" : "b";
    const setelah = i % 2 === 0 ? "b" : "w";
    const jamSebelum = moves[moves.length - 1].clock;
    const sisa = Math.max(0, (jamSebelum[warna === "w" ? "white" : "black"] ?? 180) - (s.detik ?? 0));
    moves.push({
      san: s.san,
      color: setelah,
      uci: s.uci ?? "e2e4",
      moveRating: s.rating ?? "good",
      kandidat: [],
      previousStaticEvals: [["cp", "10"], ["cp", "20"]],
      clock: { ...jamSebelum, [warna === "w" ? "white" : "black"]: sisa },
    });
  });
  /*
   * `parsePGN` menempelkan kandidat MultiPV posisi SESUDAH sebuah langkah pada
   * entri langkah itu sendiri; akibatnya `daftar[i].kandidat` adalah kandidat
   * untuk langkah `i + 1` (posisi sebelum langkah berikutnya). Meniru itu:
   * kandidat spesifikasi ke-i (langkah ke-i+1) ditempel pada entri ke-i.
   */
  spesifikasi.forEach((s, i) => {
    if (s.kandidat) moves[i].kandidat = s.kandidat;
  });
  return moves;
}

/** Kandidat MultiPV lengkap 5 dengan selisih top1↔top3 = `tajam` cp. */
function kandidat(tajam, uciTerbaik = "e2e4") {
  return [
    { uci: uciTerbaik, peringkat: 1, cp: 50 },
    { uci: "d2d4", peringkat: 2, cp: 50 - Math.round(tajam / 2) },
    { uci: "g1f3", peringkat: 3, cp: 50 - tajam },
    { uci: "c2c4", peringkat: 4, cp: 50 - tajam - 10 },
    { uci: "b1c3", peringkat: 5, cp: 50 - tajam - 20 },
  ];
}

/**
 * Pemakai overlay: langkah peringkat-1 di posisi sulit DAN mudah, jam yang
 * menggerombol di sekitar `movetime` 3 dtk.
 */
function pemakaiOverlay({ jumlah = 80, detik = 3.5 } = {}) {
  return Array.from({ length: jumlah }, (_, i) => ({
    san: "e4",
    uci: "e2e4",
    detik,
    // Putih (i genap) bergantian sulit (10 cp) dan mudah (300 cp).
    kandidat: kandidat(i % 4 < 2 ? 10 : 300),
  }));
}

/**
 * Manusia: jam menyebar, menyimpang di posisi sulit, akurat di posisi mudah —
 * persis pola kebalikan dari sidik yang dicari.
 */
function pemainManusia({ jumlah = 80 } = {}) {
  const POLA_WAKTU = [4.2, 11.5, 6.3, 18.4, 3.1, 9.8, 13.2, 5.4, 22.1, 7.6];
  return Array.from({ length: jumlah }, (_, i) => {
    const sulit = i % 4 < 2; // posisi yang dihadapi Putih pada langkah ini
    return {
      san: "e4",
      // mudah: menemukan langkah terbaik; sulit: menyimpang ke peringkat 3
      uci: sulit ? "g1f3" : "e2e4",
      detik: POLA_WAKTU[i % POLA_WAKTU.length],
      kandidat: kandidat(sulit ? 10 : 300),
    };
  });
}

/** Pemain lemah tapi jujur: selalu memilih peringkat-2, jam menyebar. */
function pemainLemahJujur({ jumlah = 80 } = {}) {
  const POLA_WAKTU = [3.9, 8.1, 5.2, 14.3, 2.8, 7.7, 11.2, 4.6, 18.9, 6.5];
  return Array.from({ length: jumlah }, (_, i) => ({
    san: "e4",
    uci: "d2d4",
    detik: POLA_WAKTU[i % POLA_WAKTU.length],
    kandidat: kandidat(i % 4 < 2 ? 10 : 300),
  }));
}

/* ------------------------------------------------------------------- sinyal */

test("pemakai overlay: jam nyaris seragam di sekitar batas waktu mesin", () => {
  // Jitter kecil seperti pengguna yang menekan 3,2–4,0 dtk setelah panah muncul.
  const langkah = [
    ...Array.from({ length: 20 }, () => ({ detik: 3.2 })),
    ...Array.from({ length: 20 }, () => ({ detik: 3.6 })),
  ];
  const jeda = deteksiJedaKhas(langkah);
  assert.equal(jeda.sampel, 40);
  assert.ok(jeda.variasi < AMBANG_SIDIK.variasiRendah, `variasi ${jeda.variasi}`);
  assert.ok(jeda.konsistensi >= 0.9, `konsistensi ${jeda.konsistensi}`);
  assert.equal(jeda.porsiKhas, 1);
  assert.ok(jeda.puncak >= 0.45, `puncak ${jeda.puncak}`);
});

test("pemakai overlay: puncak jeda terdeteksi walau movetime alat TIDAK ada di daftar", () => {
  // Alat lain memakai movetime 4 dtk — bukan angka Titan. Puncak histogram
  // tetap menangkapnya karena tidak bergantung pada `jedaKhasAlat`.
  const langkah = Array.from({ length: 40 }, () => ({ detik: 4.2 }));
  const jeda = deteksiJedaKhas(langkah);
  assert.equal(jeda.puncak, 1);
  assert.equal(jeda.modus, 4);
});

test("manusia: jam menyebar -> variasi tinggi dan histogram rata", () => {
  const daftar = [4.2, 11.5, 6.3, 18.4, 3.1, 9.8, 13.2, 5.4, 22.1, 7.6, 14.8, 2.4, 17.1, 8.3, 12.6, 5.9, 19.7, 6.8, 10.4, 15.2];
  const jeda = deteksiJedaKhas(daftar.map((detik) => ({ detik })));
  assert.ok(jeda.variasi > AMBANG_SIDIK.variasiTinggi, `variasi ${jeda.variasi}`);
  assert.ok(jeda.puncak < AMBANG_SIDIK.puncakTinggi, `puncak ${jeda.puncak}`);
  assert.ok(jeda.konsistensi < 0.35, `konsistensi ${jeda.konsistensi}`);
});

test("pemilihan: manusia menyimpang di posisi sulit -> selisih negatif", () => {
  const langkah = [
    ...Array.from({ length: 15 }, () => ({ peringkat: 2, tajam: 10 })), // sulit
    ...Array.from({ length: 15 }, () => ({ peringkat: 1, tajam: 200 })), // mudah
  ];
  const pilihan = deteksiPemilihanSulit(langkah);
  assert.equal(pilihan.kecocokanSulit, 0);
  assert.equal(pilihan.kecocokanMudah, 1);
  assert.equal(pilihan.selisih, -1);
});

test("pemilihan: overlay cocok di sulit DAN mudah -> selisih 0 (tidak menurun)", () => {
  // Kedua keranjang wajib terwakili; hanya-sulit tidak bisa dibandingkan.
  const langkah = [
    ...Array.from({ length: 15 }, () => ({ peringkat: 1, tajam: 10 })),
    ...Array.from({ length: 15 }, () => ({ peringkat: 1, tajam: 300 })),
  ];
  const pilihan = deteksiPemilihanSulit(langkah);
  assert.equal(pilihan.selisih, 0);
  assert.equal(pilihan.top1, 1);
  assert.equal(pilihan.sampelSulit, 15);
  assert.equal(pilihan.sampelMudah, 15);
});

test("instan: langkah terbaik ≤1 dtk di posisi sulit dihitung (mode queue)", () => {
  const langkah = [
    ...Array.from({ length: 10 }, () => ({ detik: 0.4, peringkat: 1, tajam: 12 })),
    ...Array.from({ length: 10 }, () => ({ detik: 0.4, peringkat: 1, tajam: 400 })),
  ];
  const instan = deteksiLangkahInstan(langkah);
  assert.equal(instan.sampelSulit, 10);
  assert.equal(instan.jumlah, 10);
  assert.equal(instan.porsi, 1);
});

test("instan: premove manusia yang keliru (bukan peringkat-1) TIDAK dihitung sebagai sinyal", () => {
  const langkah = Array.from({ length: 10 }, () => ({ detik: 0.3, peringkat: 4, tajam: 10 }));
  const instan = deteksiLangkahInstan(langkah);
  assert.equal(instan.jumlah, 0);
  assert.equal(instan.porsi, 0);
  assert.equal(instan.porsiLain, 1);
});

/* -------------------------------------------------------- sidik per partai */

test("pemakai overlay -> level tinggi dan pola yang diharapkan menyala", () => {
  const sidik = hitungSidikAlatBantu(bangunMoves(pemakaiOverlay()), { warna: "w" });
  assert.equal(sidik.level, "tinggi");
  assert.ok(sidik.skorSidik >= AMBANG_SIDIK.tinggi, `skor ${sidik.skorSidik}`);
  // Mode non-antrean: lima sinyal inti menyala; `instanSulit` 0 karena waktu
  // pikirnya mengikuti batas waktu mesin, bukan jawaban siap-pakai. Pola
  // instan diuji terpisah pada fixture mode antrean.
  for (const kunci of ["konsistensiWaktu", "puncakJeda", "jedaKhas", "top1", "tanpaPenurunanSulit"]) {
    assert.ok(sidik.pola.includes(kunci), `pola kehilangan ${kunci}: ${sidik.pola.join(",")}`);
  }
  assert.ok(sidik.jejak.length > 0, "jejak kosong");
  assert.ok(sidik.metrik.jeda.variasi < AMBANG_SIDIK.variasiRendah, `variasi ${sidik.metrik.jeda.variasi}`);
});

test("pemain lemah jujur -> sinyal 'tidak menurun di sulit' tidak menyala tanpa kecocokan top-1", () => {
  const sidik = hitungSidikAlatBantu(bangunMoves(pemainLemahJujur()), { warna: "w" });
  assert.equal(sidik.pola.includes("tanpaPenurunanSulit"), false, "selisih 0 tanpa top-1 bukan bukti");
  assert.ok(sidik.skorSidik < AMBANG_SIDIK.sedang, `skor ${sidik.skorSidik}`);
});

test("pemain manusia -> level rendah dan tidak ada pola menuduh", () => {
  const sidik = hitungSidikAlatBantu(bangunMoves(pemainManusia()), { warna: "w" });
  assert.ok(["rendah", "sementara"].includes(sidik.level), `level ${sidik.level}`);
  assert.equal(sidik.pola.includes("tanpaPenurunanSulit"), false);
  assert.equal(sidik.pola.includes("instanSulit"), false);
  assert.ok(sidik.skorSidik < AMBANG_SIDIK.tinggi);
});

test("moves kosong / bukan array -> tidakAda, bukan tebakan", () => {
  for (const masukan of [[], null, undefined, "bukan moves", [{}]]) {
    const sidik = hitungSidikAlatBantu(masukan);
    assert.equal(sidik.level, SIDIK_TIDAK_ADA);
    assert.equal(sidik.skorSidik, null);
    assert.deepEqual(sidik.pola, []);
    assert.ok(sidik.catatan.includes("tanpaLangkah"));
  }
});

test("tanpa data jam: pola waktu dilewati, bukan dianggap nol", () => {
  const moves = bangunMoves(pemakaiOverlay()).map((m) => ({ ...m, clock: undefined }));
  const sidik = hitungSidikAlatBantu(moves, { warna: "w" });
  assert.equal(sidik.metrik.jeda.porsiKhas, null);
  assert.ok(sidik.catatan.includes("tanpaJam"));
});

test("tanpa kandidat MultiPV: pola pemilihan dilewati dan skor tetap jujur", () => {
  const moves = bangunMoves(pemakaiOverlay()).map((m) => ({ ...m, kandidat: [] }));
  const sidik = hitungSidikAlatBantu(moves, { warna: "w" });
  assert.ok(sidik.catatan.includes("tanpaKandidat"));
  assert.equal(sidik.metrik.pilihan.sampel, 0);
  assert.equal(sidik.pola.includes("top1"), false);
});

test("sampel kecil: skor disusutkan dan dicatat, bukan dinaikkan", () => {
  const sedikit = hitungSidikAlatBantu(bangunMoves(pemakaiOverlay({ jumlah: 12 })), { warna: "w" });
  const banyak = hitungSidikAlatBantu(bangunMoves(pemakaiOverlay({ jumlah: 80 })), { warna: "w" });
  assert.ok(sedikit.catatan.includes("sampelKecil"));
  assert.ok(sedikit.skorSidik < banyak.skorSidik, `${sedikit.skorSidik} vs ${banyak.skorSidik}`);
});

test("hanya warna tersangka yang dinilai — langkah lawan tidak menjadi bukti", () => {
  const spek = [];
  // Putih (tersangka) main sempurna instan; Hitam (lawan) main manusia biasa.
  for (let i = 0; i < 20; i++) {
    spek.push({ san: "e4", uci: "e2e4", detik: 3.4, kandidat: kandidat(10) });
    spek.push({ san: "e5", uci: "d7d5", detik: 12.5 + i, kandidat: kandidat(10) });
  }
  const moves = bangunMoves(spek);
  const putih = hitungSidikAlatBantu(moves, { warna: "w" });
  const hitam = hitungSidikAlatBantu(moves, { warna: "b" });
  assert.ok(putih.skorSidik > hitam.skorSidik, `putih ${putih.skorSidik} hitam ${hitam.skorSidik}`);
  assert.equal(putih.metrik.jumlahLangkah, 20);
  assert.equal(hitam.metrik.jumlahLangkah, 20);
});

test("langkah buku dan langkah paksa tidak pernah menjadi bukti", () => {
  const spek = pemakaiOverlay({ jumlah: 20 }).map((s) => ({ ...s, rating: "book" }));
  const sidik = hitungSidikAlatBantu(bangunMoves(spek), { warna: "w" });
  assert.equal(sidik.sampelLangkah, 0);
  assert.equal(sidik.level, SIDIK_TIDAK_ADA);
});

/* ---------------------------------------------------------------- agregat */

test("agregat: sampel kecil tidak berbobot sama dengan sampel besar", () => {
  const besar = hitungSidikAlatBantu(bangunMoves(pemakaiOverlay({ jumlah: 40 })), { warna: "w" });
  const kecil = hitungSidikAlatBantu(bangunMoves(pemainManusia({ jumlah: 8 })), { warna: "w" });
  const gabung = agregatSidikAlatBantu([
    { id: "a", sidik: besar },
    { id: "b", sidik: kecil },
  ]);
  // Rata-rata persentase naif akan memberi (100 + 0)/2 = 50. Penjumlahan
  // pembilang/penyebut memberi bobot sesuai jumlah langkah sebenarnya.
  assert.equal(gabung.jumlahLangkah, besar.sampelLangkah + kecil.sampelLangkah);
  assert.ok(gabung.metrik.pilihan.top1 > 0.5, `top1 ${gabung.metrik.pilihan.top1}`);
});

test("agregat: kurang dari 3 partai -> level sementara, bukan tinggi", () => {
  const satu = hitungSidikAlatBantu(bangunMoves(pemakaiOverlay({ jumlah: 80 })), { warna: "w" });
  const gabung = agregatSidikAlatBantu([{ id: "a", sidik: satu }]);
  assert.equal(gabung.level, "sementara");
  assert.ok(gabung.catatan.includes("partaiKurang"));
});

test("agregat: tiga partai overlay konsisten -> level kategoris", () => {
  const satu = hitungSidikAlatBantu(bangunMoves(pemakaiOverlay({ jumlah: 80 })), { warna: "w" });
  const gabung = agregatSidikAlatBantu([
    { id: "a", sidik: satu },
    { id: "b", sidik: satu },
    { id: "c", sidik: satu },
  ]);
  assert.equal(gabung.level, "tinggi");
  assert.equal(gabung.jumlahPartai, 3);
  assert.ok(gabung.jejak.length > 0);
});

test("agregat: tanpa data -> tidakAda; sidik null dilewati tanpa galat", () => {
  for (const masukan of [[], null, [{ id: "x" }], [{ id: "y", sidik: null }]]) {
    const gabung = agregatSidikAlatBantu(masukan);
    assert.equal(gabung.level, SIDIK_TIDAK_ADA);
    assert.equal(gabung.skorSidik, null);
  }
});

/* ------------------------------------------------------ kebijakan & batas */

test("sidik TIDAK mengubah skor kecurigaan inti (kebijakan tetap pukul rata)", () => {
  const moves = bangunMoves(pemakaiOverlay());
  const sebelum = hitungSkorKecurigaan(moves, {});
  hitungSidikAlatBantu(moves, { warna: "w" });
  const sesudah = hitungSkorKecurigaan(moves, {});
  assert.deepEqual(sesudah, sebelum);
});

test("ambang level sidik tidak menyimpang dari skor inti (satu bahasa level)", () => {
  assert.equal(AMBANG_SIDIK.sedang, AMBANG_INTI.sedang);
  assert.equal(AMBANG_SIDIK.tinggi, AMBANG_INTI.tinggi);
  for (const skor of [0, 34, 35, 50, 69, 70, 100]) {
    assert.equal(tingkatDariSkor(skor), tingkatDariSkor(skor));
  }
  assert.equal(tingkatDariSkor(AMBANG_SIDIK.sedang), "sedang");
  assert.equal(tingkatDariSkor(AMBANG_SIDIK.tinggi), "tinggi");
  assert.equal(tingkatDariSkor(AMBANG_SIDIK.sedang - 1), "rendah");
});

test("ambang sidik terbaca sebagai konfigurasi, bukan angka ajaib tersembunyi", () => {
  assert.ok(Object.isFrozen(AMBANG_SIDIK));
  assert.ok(Array.isArray(AMBANG_SIDIK.jedaKhasAlat));
  assert.ok(AMBANG_SIDIK.jedaKhasAlat.length > 0);
  assert.equal(AMBANG_SIDIK.sedang < AMBANG_SIDIK.tinggi, true);
});
