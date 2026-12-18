// Uji aturan varian dengan mesin NYATA (ffish/Fairy-Stockfish WASM di Node):
// seluruh katalog wajib cocok FEN awalnya dengan mesin dan bergerak sah,
// plus skenario akhir tiap keluarga aturan. Uji ini membuktikan isi
// katalog + variants.ini, bukan perilaku peramban.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { muatFfish } from "./bantuFfish.mjs";
import { VARIANTS } from "../src/halaman/Variants/katalog.js";

async function siapkan() {
  const ffish = await muatFfish();
  ffish.loadVariantConfig(readFileSync(resolve("public/engine/variants.ini"), "utf8"));
  return ffish;
}

test("seluruh 18 varian katalog cocok FEN mesin dan bergerak sah", async () => {
  const ffish = await siapkan();
  assert.equal(VARIANTS.length, 18);
  for (const varian of VARIANTS) {
    const papan = new ffish.Board(varian.mesin ?? varian.id);
    try {
      assert.equal(papan.fen(), varian.fen, `FEN ${varian.id}`);
      assert.ok(papan.numberLegalMoves() > 0, `langkah sah ${varian.id}`);
    } finally {
      papan.delete();
    }
  }
});

test("king of the hill berakhir saat raja putih menginjak e4", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("kingofthehill");
  for (const uci of ["f2f3", "g7g5", "e1f2", "d7d6", "f2e3", "c7c6", "e3e4"]) {
    assert.equal(papan.push(uci), true, uci);
  }
  assert.equal(papan.isGameOver(), true);
  assert.equal(papan.result(), "1-0");
  papan.delete();
});

test("tiga skak: skak ketiga mengakhiri partai untuk putih", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("3check", "k7/8/8/8/8/8/1Q6/K7 w - - 1+3 0 1");
  assert.equal(papan.push("b2b7"), true);
  assert.equal(papan.isGameOver(), true);
  assert.equal(papan.result(), "1-0");
  assert.match(papan.fen(), /- 0\+3 /);
  papan.delete();
});

test("maharajah: amazon mengurung raja hitam (skakmat putih)", async () => {
  const ffish = await siapkan();
  // Amazon (satu-satunya bidak putih) di b6 memeriksa raja a8 lewat lompatan
  // kuda; petak kabur a7/b7/b8 semuanya terjangkau amazon.
  const papan = new ffish.Board("maharajah", "k7/8/1M6/8/8/8/8/8 b - - 0 1");
  assert.equal(papan.isGameOver(), true);
  assert.equal(papan.result(), "1-0", "raja hitam terkurung oleh amazon");
  papan.delete();
});

test("antichess: putih tanpa bidak langsung menang", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("antichess", "8/8/8/8/8/8/8/1k6 w - - 0 1");
  assert.equal(papan.isGameOver(), true);
  assert.equal(papan.result(), "1-0");
  papan.delete();
});

test("horde: seluruh pion habis membuat hitam menang", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("horde", "k7/8/8/8/8/8/8/8 b - - 0 1");
  assert.equal(papan.isGameOver(), true);
  assert.equal(papan.result(), "0-1");
  papan.delete();
});

test("racing kings: raja putih di baris kedelapan menang", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("racingkings", "1K6/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - - 0 1");
  assert.equal(papan.isGameOver(), true);
  assert.equal(papan.result(), "1-0");
  papan.delete();
});

test("atomic: tangkapan meledak dan membersihkan petak sekitar", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("atomic");
  assert.equal(papan.push("e2e4"), true);
  assert.equal(papan.push("d7d5"), true);
  assert.equal(papan.push("e4d5"), true);
  const baris = papan.fen().split(" ")[0].split("/");
  assert.equal(baris[3], "8", "baris 5 (d5) kosong setelah ledakan");
  assert.equal(baris[4], "8", "pion putih e4 yang ikut meledak");
  assert.equal(papan.isGameOver(), false, "raja tidak tersentuh");
  papan.delete();
});

test("seri klaim: posisi berulang dapat diklaim tanpa mengakhiri otomatis", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("chess");
  for (const uci of ["g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1", "f6g8"]) {
    assert.equal(papan.push(uci), true, uci);
  }
  assert.equal(papan.isGameOver(), false, "belum berakhir tanpa klaim");
  assert.equal(papan.isGameOver(true), true, "dapat diklaim");
  assert.equal(papan.result(true), "1/2-1/2");
  papan.delete();
});

test("sanMove membaca SAN tanpa menggeser posisi (asumsi pekerja)", async () => {
  const ffish = await siapkan();
  const papan = new ffish.Board("chess");
  assert.equal(papan.push("e2e4"), true);
  const sebelum = papan.fen();
  const san = papan.sanMove("d7d5");
  assert.equal(san, "d5");
  assert.equal(papan.fen(), sebelum, "sanMove tidak mendorong langkah");
  assert.equal(papan.push("d7d5"), true);
  assert.notEqual(papan.fen(), sebelum, "push tetap yang mendorong");
  papan.delete();
});

test("promosi pion bekerja di varian kecil (mikro, petty, brigade, peasant, weak)", async () => {
  const ffish = await siapkan();
  const coba = (varian, fen, uci, sanHarapan) => {
    const p = new ffish.Board(varian, fen);
    try {
      assert.equal(p.sanMove(uci), sanHarapan, `${varian}: SAN promosi`);
      assert.equal(p.push(uci), true, `${varian}: promosi ${uci} diterima`);
    } finally {
      p.delete();
    }
  };
  // Papan 4x5: pion putih d4 naik ke d5 (baris teratas)
  coba("microchess", "k1b1/3P/4/4/RBNK w - - 0 1", "d4d5q", "d5=Q");
  // Petty 5x6: pion putih e5 naik ke e6
  coba("petty", "1kbn1/ppppP/5/5/PPPPP/QKBNR w - - 0 1", "e5e6q", "e6=Q");
  // Brigade: pion putih a7 naik ke a8
  coba("brigade", "1nnnknn1/P7/8/8/8/8/8/1Q1QK1Q1 w - - 0 1", "a7a8q", "a8=Q");
  // Peasant: pion putih h7 naik ke h8
  coba("peasant", "1nn1k1n1/4p2P/8/8/8/8/8/4K3 w - - 0 1", "h7h8q", "h8=Q");
  // Weak: pion putih a7 naik ke a8
  coba("weak", "1nnnknn1/Pnnnknnn/8/8/8/8/8/RNBQKBNR w - - 0 1", "a7a8q", "a8=Q");
  // Maharajah: pion sepoy hitam d2 naik ke d1
  coba("maharajah", "k7/8/8/7M/8/8/3p4/8 b - - 0 1", "d2d1q", "d1=Q");
});
