// Katalog & logika murni fitur Variants: kelengkapan data, parse FEN
// berbagai ukuran papan, dan pemetaan bidak khusus.
import test from "node:test";
import assert from "node:assert/strict";
import {
  FAMILIES,
  VARIANTS,
  variantById,
  daftarVarian,
} from "../src/halaman/Variants/katalog.js";
import {
  namaPetak,
  parsePosisi,
  jenisBidak,
  DASAR_BIDAK,
} from "../src/halaman/Variants/logika.js";
import { teksVariants } from "../src/halaman/Variants/teks.js";

test("katalog memuat 18 varian pada empat kelompok dengan id unik", () => {
  assert.deepEqual([...FAMILIES], ["mini", "pieces", "armies", "rules"]);
  assert.equal(VARIANTS.length, 18);
  const ids = VARIANTS.map((v) => v.id);
  assert.equal(new Set(ids).size, ids.length, "id unik");
  for (const v of VARIANTS) {
    assert.ok(FAMILIES.includes(v.keluarga), `${v.id} kelompok sah`);
    assert.equal(typeof v.fen, "string");
    assert.ok(v.fen.split(" ")[0].includes("/"), `${v.id} punya baris papan`);
    if (v.bidak) assert.equal(Object.getPrototypeOf(v.bidak), Object.prototype);
    if (v.tanda) {
      const petak = new Set(parsePosisi(v.fen).petak.map((p) => p.sq));
      for (const sq of v.tanda) assert.ok(petak.has(sq), `${v.id} tanda ${sq} ada di papan`);
    }
  }
  assert.equal(daftarVarian("mini").length, 4);
  assert.equal(daftarVarian("pieces").length, 4);
  assert.equal(daftarVarian("armies").length, 5);
  assert.equal(daftarVarian("rules").length, 5);
  assert.equal(variantById("capablanca")?.fen, VARIANTS.find((v) => v.id === "capablanca").fen);
  assert.equal(variantById("tidak-ada"), undefined);
});

test("dimensi papan tiap varian sesuai definisinya", () => {
  const ukuran = Object.fromEntries(
    VARIANTS.map((v) => {
      const p = parsePosisi(v.fen);
      return [v.id, `${p.lebar}×${p.tinggi}`];
    }),
  );
  assert.equal(ukuran.gardner, "5×5");
  assert.equal(ukuran.losalamos, "6×6");
  assert.equal(ukuran.microchess, "4×5");
  assert.equal(ukuran.petty, "5×6");
  assert.equal(ukuran.capablanca, "10×8");
  assert.equal(ukuran.kingofthehill, "8×8");
  assert.equal(ukuran.racingkings, "8×8");
  assert.equal(ukuran.horde, "8×8");
});

test("parsePosisi membaca angka berurutan, warna bidak, dan petak gelap", () => {
  const capablanca = parsePosisi(variantById("capablanca").fen);
  assert.equal(capablanca.lebar, 10, "baris \"10\" dibaca satu angka");
  assert.equal(capablanca.petak.length, 80, "semua petak 10×8 tercatat, termasuk yang kosong");
  const standar = parsePosisi(variantById("kingofthehill").fen);
  assert.equal(standar.petak.length, 64);
  assert.equal(standar.giliran, "w");
  const a1 = standar.petak.find((p) => p.sq === "a1");
  assert.equal(a1.gelap, true, "a1 petak gelap");
  assert.equal(a1.huruf, "r");
  assert.equal(a1.warna, "w");
  const h8 = standar.petak.find((p) => p.sq === "h8");
  assert.equal(h8.warna, "b");
  const b1 = standar.petak.find((p) => p.sq === "b1");
  assert.equal(b1.gelap, false);
  // Huruf besar FEN pada maharajah: M = amazon putih di e1.
  const maharajah = parsePosisi(variantById("maharajah").fen);
  const m = maharajah.petak.find((p) => p.sq === "e1");
  assert.equal(m.huruf, "m");
  assert.equal(m.warna, "w");
  // Tiga-skak: bidang "3+3" tidak merusak pembacaan papan.
  const tiga = parsePosisi(variantById("threecheck").fen);
  assert.equal(tiga.petak.length, 64);
  assert.equal(tiga.giliran, "w");
  assert.equal(namaPetak(9, 9), "j10");
});

test("Horde memasok 36 pion putih tanpa raja dan pasukan hitam lengkap", () => {
  const p = parsePosisi(variantById("horde").fen);
  const pionPutih = p.petak.filter((x) => x.huruf === "p" && x.warna === "w").length;
  const rajaPutih = p.petak.filter((x) => x.huruf === "k" && x.warna === "w").length;
  const rajaHitam = p.petak.filter((x) => x.huruf === "k" && x.warna === "b").length;
  assert.equal(pionPutih, 36);
  assert.equal(rajaPutih, 0, "horde tanpa raja");
  assert.equal(rajaHitam, 1);
});

test("pemetaan bidak khusus dan pasangan komposit pratinjau", () => {
  assert.equal(jenisBidak("a", variantById("capablanca").bidak), "archbishop");
  assert.equal(jenisBidak("c", variantById("capablanca").bidak), "chancellor");
  assert.equal(jenisBidak("k", variantById("knightmate").bidak), "royalKnight");
  assert.equal(jenisBidak("m", variantById("knightmate").bidak), "commoner");
  assert.equal(jenisBidak("m", variantById("maharajah").bidak), "amazon");
  assert.equal(jenisBidak("q", undefined), "q", "bidak biasa memakai hurufnya");
  assert.equal(jenisBidak("p", variantById("capablanca").bidak), "p");
  assert.deepEqual({ ...DASAR_BIDAK }, {
    amazon: ["q", "n"],
    chancellor: ["r", "n"],
    archbishop: ["b", "n"],
    commoner: ["k", "p"],
    royalKnight: ["n", "k"],
  });
  for (const pasangan of Object.values(DASAR_BIDAK)) {
    assert.equal(pasangan.length, 2);
  }
});

test("kamus dwibahasa lengkap untuk 18 varian, kelompok, dan bidak", () => {
  for (const bahasa of ["id", "en"]) {
    const ui = teksVariants[bahasa];
    assert.equal(typeof ui.judul, "string");
    assert.ok(ui.intro.length > 20);
    for (const k of FAMILIES) {
      assert.ok(ui.keluarga[k].nama, `${bahasa} nama ${k}`);
      assert.ok(ui.keluarga[k].hint, `${bahasa} hint ${k}`);
    }
    for (const v of VARIANTS) {
      assert.ok(ui.v[v.id]?.nama, `${bahasa} nama ${v.id}`);
      assert.ok(ui.v[v.id]?.aturan?.length > 30, `${bahasa} aturan ${v.id}`);
    }
    for (const jenis of Object.keys(DASAR_BIDAK)) {
      assert.ok(ui.bidak[jenis], `${bahasa} bidak ${jenis}`);
    }
    assert.ok(ui.mulaiBermain);
    assert.ok(ui.duaPemain);
    assert.ok(ui.main?.memuat && ui.main?.alasan?.skakmat && ui.main?.alasan?.berkit);
    assert.ok(ui.kembali);
    assert.ok(ui.posisiAwal);
  }
  // Nama varian boleh diterjemahkan; yang wajib ada di kedua bahasa.
  for (const v of VARIANTS) {
    assert.ok(teksVariants.id.v[v.id].nama.length > 0, `nama id ${v.id}`);
    assert.ok(teksVariants.en.v[v.id].nama.length > 0, `nama en ${v.id}`);
  }
});
