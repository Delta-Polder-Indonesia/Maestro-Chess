import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { posisiAwal, tambahLangkah, pgnPadaPosisi } from "../src/halaman/PapanAnalisis/posisi.js";
import { nilaiJalurReport, hitungPenilaianReport, kategoriReport } from "../src/halaman/PapanAnalisis/logika/penilaianReport.js";
import { parsePGN, formatSquare } from "../src/halaman/Analisa/mesin/engine.js";

function buatJalur(n, fen) {
  let riwayat = fen ? [{ fen, san: null }] : posisiAwal();
  for (let i = 0; i < n; i++) {
    const game = new Chess(riwayat.at(-1).fen);
    const daftar = game.moves({ verbose: true });
    if (!daftar.length || game.isGameOver()) break;
    const m = daftar[(i * 7 + 3) % daftar.length];
    riwayat = tambahLangkah(riwayat, riwayat.length - 1, m).riwayat;
  }
  return riwayat;
}
function evaluasiUntuk(riwayat) {
  return riwayat.map(({ fen }, i) => {
    const game = new Chess(fen);
    const daftar = game.moves({ verbose: true }).slice(0, 2);
    const kandidat = daftar.map((m, j) => ({ pv: [`${m.from}${m.to}${m.promotion ?? ""}`], cp: 40 - j * 50, peringkat: j + 1 }));
    return { cp: (i % 5 - 2) * 50, bestUci: kandidat[0]?.pv[0], kandidat };
  });
}

test("penilaian seluruh jalur memakai parseMove Report yang sama, termasuk akar hitam", async () => {
  for (const root of [undefined, "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1"]) {
    const riwayat = buatJalur(32, root);
    assert.equal(riwayat.length, 33);
    const evaluasi = evaluasiUntuk(riwayat);
    const peta = new Map(riwayat.map((e, i) => [e.fen, evaluasi[i]]));
    const mesin = {
      gameBaru() {}, setop() {},
      async cari(fen) {
        const x = peta.get(fen);
        return { staticEval: ["cp", String(x.cp)], bestMove: x.bestUci ? [formatSquare(x.bestUci.slice(0, 2)), formatSquare(x.bestUci.slice(2, 4))] : undefined,
          bestMoveCoronation: x.bestUci?.[4], daftarKandidat: x.kandidat.map((k) => ({ ...k, uci: k.pv[0] })) };
      },
    };
    const report = await parsePGN(mesin, pgnPadaPosisi(riwayat, riwayat.length - 1), 8, undefined, () => {}, undefined, { multiPv: 2 });
    const hasil = await nilaiJalurReport(riwayat, evaluasi);
    assert.equal(hasil.length, 32);
    assert.deepEqual(hasil.map((x) => [x.moveRating, x.isForced, x.kritis]), report.moves.slice(1).map((x) => [x.moveRating, x.isForced, x.kritis]));
    assert.equal(hasil[0].pemain, root ? "b" : "w");
    assert.equal(hasil.every((x) => Boolean(x.moveRating)), true);
    const hitung = hitungPenilaianReport(hasil);
    assert.equal(Object.values(hitung.w).reduce((a, b) => a + b, 0) + Object.values(hitung.b).reduce((a, b) => a + b, 0), 32);
  }
});

test("penilaian tidak diketahui tidak dihitung; paksa dan kritis mengikuti ringkasan Report", () => {
  const langkah = [{ pemain: "w", moveRating: "critical" }, { pemain: "b", moveRating: "good", isForced: true }, { pemain: "w", moveRating: null }];
  assert.equal(kategoriReport(langkah[2]), null);
  assert.deepEqual(hitungPenilaianReport(langkah), { w: { best: 1 }, b: { forced: 1 } });
});
