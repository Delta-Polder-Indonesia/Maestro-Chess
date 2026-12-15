import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { posisiAwal, tambahLangkah, pgnPadaPosisi } from "../src/halaman/PapanAnalisis/posisi.js";
import { statusPeraturan, klaimDraw } from "../src/halaman/PapanAnalisis/logika/peraturan.js";

const akar = (fen) => [{ fen, san: null, from: null, to: null, nag: "", komentar: "" }];
const status = (fen) => statusPeraturan(akar(fen), 0);
function jalur(riwayat, langkah) {
  for (const [from, to] of langkah) riwayat = tambahLangkah(riwayat, riwayat.length - 1, { from, to }).riwayat;
  return riwayat;
}
const putaran = [["g1", "f3"], ["g8", "f6"], ["f3", "g1"], ["f6", "g8"]];

test("skak dan skakmat memetakan pihak bergilir dan mendahului aturan draw", () => {
  let s = status("7k/6Q1/5K2/8/8/8/8/8 b - - 150 1");
  assert.equal(s.skakmat, true); assert.equal(s.skak, true); assert.equal(s.giliran, "b"); assert.equal(s.otomatis, false); assert.equal(s.bisaKlaim, false);
  s = status("7K/6q1/5k2/8/8/8/8/8 w - - 0 1");
  assert.equal(s.skakmat, true); assert.equal(s.giliran, "w");
  s = status("4k3/8/8/8/8/8/4R3/4K3 b - - 0 1");
  assert.equal(s.skak, true); assert.equal(s.skakmat, false); assert.equal(s.otomatis, false);
});

test("stalemate dan materi tidak cukup otomatis; 50 langkah adalah klaim", () => {
  assert.equal(status("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1").stalemate, true);
  assert.equal(status("4k3/8/8/8/8/8/8/4K3 w - - 0 1").materi, true);
  const fen = "4k3/8/8/8/8/8/4R3/4K3 w - - 100 1";
  assert.equal(new Chess(fen).isDraw(), true);
  assert.equal(status(fen).limaPuluh, true); assert.equal(status(fen).bisaKlaim, true); assert.equal(status(fen).otomatis, false);
  assert.equal(status(fen.replace(" 100 ", " 99 ")).bisaKlaim, false);
  assert.equal(status(fen.replace(" 100 ", " 150 ")).tujuhPuluhLima, true);
  assert.equal(status(fen.replace(" 100 ", " 150 ")).otomatis, true);
});

test("pengulangan mengikuti jalur dan navigasi, klaim tersimpan dan cabang menghapus hasil", () => {
  const riwayat = jalur(posisiAwal(), [...putaran, ...putaran]);
  assert.equal(statusPeraturan(riwayat, 4).tigaKali, false);
  assert.equal(statusPeraturan(riwayat, 8).tigaKali, true);
  assert.equal(statusPeraturan(riwayat, 8).otomatis, false);
  assert.strictEqual(klaimDraw(riwayat, 4), riwayat);
  const diklaim = klaimDraw(riwayat, 8);
  assert.equal(statusPeraturan(diklaim, 8).diklaim, true);
  assert.match(pgnPadaPosisi(diklaim, 8), /1\/2-1\/2/);
  assert.doesNotMatch(pgnPadaPosisi(diklaim, 4), /1\/2-1\/2/);
  const cabang = jalur(diklaim, [["e2", "e4"]]);
  assert.equal(cabang[8].klaimDraw, false);
  assert.doesNotMatch(pgnPadaPosisi(cabang, 9), /1\/2-1\/2/);
  const lima = jalur(posisiAwal(), [...putaran, ...putaran, ...putaran, ...putaran]);
  assert.equal(statusPeraturan(lima, 16).limaKali, true);
  assert.equal(statusPeraturan(lima, 16).bisaKlaim, false);
  assert.equal(statusPeraturan(lima, 16).otomatis, true);
  const dipotong = klaimDraw(lima, 8);
  assert.equal(dipotong.length, 9);
  assert.equal(statusPeraturan(dipotong, 8).diklaim, true);
});

test("FEN akar tanpa riwayat tidak mengarang pengulangan, dan jalur rusak ditolak", () => {
  const riwayat = jalur(posisiAwal(), [...putaran, ...putaran]);
  assert.equal(status(riwayat[8].fen).tigaKali, false);
  assert.equal(statusPeraturan([{...riwayat[0]}, {...riwayat[1], fen: riwayat[0].fen}], 1), null);
});

test("pengulangan membedakan hak en passant legal dan rokade", () => {
  const ep = akar("4k1n1/8/8/3pP3/8/8/8/4K1N1 w - d6 0 1");
  const duaPutaran = jalur(ep, [...putaran, ...putaran]);
  assert.equal(statusPeraturan(duaPutaran, 8).tigaKali, false);
  const tigaPutaran = jalur(duaPutaran, putaran);
  assert.equal(statusPeraturan(tigaPutaran, 12).tigaKali, true);
  const tidakLegal = akar("4k1n1/8/8/3p4/8/8/8/4K1N1 w - d6 0 1");
  assert.equal(statusPeraturan(jalur(tidakLegal, [...putaran, ...putaran]), 8).tigaKali, true);
  const rokade = akar("4k2r/8/8/8/8/8/8/4K2R w Kk - 0 1");
  const pindah = [["h1", "h2"], ["h8", "h7"], ["h2", "h1"], ["h7", "h8"]];
  assert.equal(statusPeraturan(jalur(rokade, [...pindah, ...pindah]), 8).tigaKali, false);
});

test("evaluasi terminal membedakan hak klaim, klaim aktual, dan seri otomatis", async () => {
  const { evaluasiTerminal } = await import("../src/halaman/PapanAnalisis/logika/peraturan.js");
  const dapatKlaim = akar("4k3/8/8/8/8/8/4R3/4K3 w - - 100 1");
  assert.equal(evaluasiTerminal(dapatKlaim, 0), null);
  assert.equal(evaluasiTerminal(klaimDraw(dapatKlaim, 0), 0).cp, 0);
  assert.equal(evaluasiTerminal(akar(dapatKlaim[0].fen.replace(" 100 ", " 150 ")), 0).cp, 0);
  const tiga = jalur(posisiAwal(), [...putaran, ...putaran]);
  assert.equal(evaluasiTerminal(tiga, 8), null);
  assert.equal(evaluasiTerminal(klaimDraw(tiga, 8), 8).cp, 0);
  const lima = jalur(posisiAwal(), [...putaran, ...putaran, ...putaran, ...putaran]);
  assert.equal(evaluasiTerminal(lima, 16).cp, 0);
});
