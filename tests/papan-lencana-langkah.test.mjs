import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { posisiAwal, tambahLangkah } from "../src/halaman/PapanAnalisis/posisi.js";
import { nilaiLencanaLangkah } from "../src/halaman/PapanAnalisis/logika/lencanaLangkah.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const jalur = tambahLangkah(posisiAwal(), 0, { from: "e2", to: "e4" }).riwayat;
const skor = [{ cp: 20 }, { cp: -20 }];
test("lencana membutuhkan dua evaluasi selesai, bukan NAG atau skor parsial", async () => {
  assert.equal(await nilaiLencanaLangkah(jalur, 0, skor), null);
  assert.equal(await nilaiLencanaLangkah(jalur, 1, [null, skor[1]]), null);
  assert.equal(await nilaiLencanaLangkah(jalur, 1, [skor[0], { cp: -20, adaBatas: true }]), null);
  assert.equal(await nilaiLencanaLangkah(jalur, 1, skor), "excellent");
  assert.equal(await nilaiLencanaLangkah(jalur, 1, [{ cp: 20 }, { cp: 900 }]), "blunder");
});
test("hasil Report hanya dipakai bila seluruh jalur cocok", async () => {
  const laporan = { evaluasi: jalur.map(({ fen }) => ({ fen })), penilaian: [{ moveRating: "brilliant" }] };
  assert.equal(await nilaiLencanaLangkah(jalur, 1, [], laporan), "brilliant");
  const basi = { ...laporan, evaluasi: [{ fen: "lain" }, laporan.evaluasi[1]] };
  assert.equal(await nilaiLencanaLangkah(jalur, 1, [], basi), null);
});
const Lencana = buatPemuatJsx({
  "src/components/svg/index.js": { RatingSVG: ({ rating, size }) => React.createElement("svg", { "data-rating-icon": rating, width: size }) },
})("src/halaman/PapanAnalisis/komponen/analisis/LencanaLangkah.jsx").default;
test("overlay mengikuti orientasi dan ukuran tanpa mengambil interaksi pointer", () => {
  const gambar = (props) => renderToStaticMarkup(React.createElement(Lencana, { petak: "e4", rating: "best", ukuran: 400, label: "Terbaik", ...props }));
  const putih = gambar({ orientasi: "w" });
  assert.match(putih, /left:62.5%;top:50%/);
  assert.match(putih, /width="24"/);
  assert.match(putih, /pointer-events-none/);
  assert.match(putih, /aria-label="Terbaik"/);
  assert.match(gambar({ orientasi: "b" }), /left:50%;top:37.5%/);
  assert.equal(gambar({ rating: null }), "");
  assert.equal(gambar({ petak: "z9" }), "");
});

test("evaluasi sebelum langkah yang hilang dicari, termasuk saat posisi dibuka langsung", async () => {
  const dicari = [];
  const rating = await nilaiLencanaLangkah(jalur, 1, [null, { cp: -20 }], null, () => "Buku uji", {
    cari: async (fen) => { dicari.push(fen); return { cp: 20 }; },
  });
  assert.deepEqual(dicari, [jalur[0].fen]);
  assert.equal(rating, "book");
});

test("konteks tetap empat posisi sebelumnya sama dengan Report jalur lengkap", async () => {
  const { Chess } = await import("chess.js");
  const { nilaiJalurReport, kategoriReport } = await import("../src/halaman/PapanAnalisis/logika/penilaianReport.js");
  for (const fen of [undefined, "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1"]) {
    let r = fen ? [{ fen, san: null }] : posisiAwal();
    for (let i = 0; i < 24; i++) {
      const game = new Chess(r.at(-1).fen);
      const gerak = game.moves({ verbose: true });
      if (!gerak.length || game.isGameOver()) break;
      r = tambahLangkah(r, r.length - 1, gerak[(i * 11 + 3) % gerak.length]).riwayat;
    }
    const evaluasi = r.map(({ fen }, i) => {
      const moves = new Chess(fen).moves({ verbose: true }).slice(0, 2);
      const kandidat = moves.map((m, j) => ({ pv: [m.from + m.to + (m.promotion ?? "")], cp: (i % 5 - 2) * 120 - j * 100 }));
      return { cp: (i % 5 - 2) * 120, kandidat, bestUci: kandidat[0]?.pv[0] };
    });
    const openings = (f) => f === r[1].fen ? "Buku uji" : undefined;
    const report = await nilaiJalurReport(r, evaluasi, openings);
    for (let i = 1; i < r.length; i++) {
      const dicari = [];
      const rating = await nilaiLencanaLangkah(r, i, [], null, openings, {
        cari: async (f) => { dicari.push(f); return evaluasi[r.findIndex((x) => x.fen === f)]; },
      });
      assert.deepEqual(dicari, r.slice(Math.max(0, i - 4), i + 1).map((x) => x.fen));
      assert.equal(rating, kategoriReport(report[i - 1]), `ply ${i}, akar ${fen ?? "putih"}`);
    }
  }
});

test("hasil terlambat tidak melanjutkan pencarian atau menulis cache", async () => {
  let hidup = true;
  let jumlah = 0;
  const cache = new Map();
  const rating = await nilaiLencanaLangkah(jalur, 1, [], null, undefined, {
    cache, masihAktif: () => hidup,
    cari: async () => { jumlah++; hidup = false; return { cp: 20 }; },
  });
  assert.equal(rating, null);
  assert.equal(jumlah, 1);
  assert.equal(cache.size, 0);
});

test("Report dari opsi atau status klaim lama tidak boleh dipakai meski FEN sama", async () => {
  const { ratingLaporanCocok } = await import("../src/halaman/PapanAnalisis/logika/lencanaLangkah.js");
  const laporan = {
    evaluasi: jalur.map(({ fen }) => ({ fen })), penilaian: [{ moveRating: "book" }],
    kunciJalur: jalur.map((x) => `${x.fen}:false`).join("|"), kunciPengaturan: "lama",
  };
  assert.equal(ratingLaporanCocok(jalur, 1, laporan, "lama"), "book");
  assert.equal(ratingLaporanCocok(jalur, 1, laporan, "baru"), null);
  assert.equal(ratingLaporanCocok(jalur.map((x, i) => i ? { ...x, klaimDraw: true } : x), 1, laporan, "lama"), null);
});
