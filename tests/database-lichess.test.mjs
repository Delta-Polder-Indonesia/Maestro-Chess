import test from "node:test";
import assert from "node:assert/strict";
import { buatUrlExplorer, normalisasiExplorer } from "../src/halaman/PapanAnalisis/database/useDatabaseLichess.js";

test("buatUrlExplorer: Lichess Semua tanpa filter tidak mengirim speeds/ratings", () => {
  const url = new URL(buatUrlExplorer("lichessAll", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"));
  assert.equal(url.origin + url.pathname, "https://explorer.lichess.ovh/lichess");
  assert.equal(url.searchParams.get("speeds"), null);
  assert.equal(url.searchParams.get("ratings"), null);
  assert.equal(url.searchParams.get("recentGames"), "4");
  assert.equal(url.searchParams.get("moves"), "50");
});

test("buatUrlExplorer: filter kecepatan dan rating dikirim sebagai daftar koma", () => {
  const url = new URL(buatUrlExplorer("lichessAll", "fen-uji", "blitz", "2200"));
  assert.equal(url.searchParams.get("speeds"), "blitz");
  assert.equal(url.searchParams.get("ratings"), "2200");
});

test("buatUrlExplorer: Masters tidak membawa filter dan memakai topGames 15", () => {
  const url = new URL(buatUrlExplorer("lichessMasters", "fen-uji", "blitz", "2200"));
  assert.equal(url.origin + url.pathname, "https://explorer.lichess.ovh/masters");
  assert.equal(url.searchParams.get("speeds"), null);
  assert.equal(url.searchParams.get("ratings"), null);
  assert.equal(url.searchParams.get("topGames"), "15");
});

test("normalisasiExplorer: total dan urutan langkah menurun; partai dari recentGames", () => {
  const json = {
    white: 30,
    draws: 10,
    black: 20,
    moves: [
      { uci: "g1f3", san: "Nf3", averageRating: 2400, white: 4, draws: 2, black: 4 },
      { uci: "e2e4", san: "e4", averageRating: 2500, white: 20, draws: 6, black: 10 },
    ],
    recentGames: [
      { id: "game1", winner: "white", white: { name: "Alice", rating: 2500 }, black: { name: "Bob", rating: 2450 }, month: "2026-11", year: 2026 },
    ],
    topGames: [
      { id: "top1", winner: "draw", white: { name: "GM Satu", rating: 2700 }, black: { name: "GM Dua", rating: 2680 }, month: null, year: 1998 },
    ],
    opening: { eco: "B20", name: "Sicilian Defense" },
  };
  const data = normalisasiExplorer(json, "lichessAll");
  assert.equal(data.total, 60);
  assert.equal(data.langkah[0].san, "e4");
  assert.equal(data.langkah[0].total, 36);
  assert.equal(data.langkah[0].rata, 2500);
  assert.deepEqual(data.daftar.map((p) => p.id), ["game1"]);
  assert.equal(data.daftar[0].hasil, "1-0");
  assert.equal(data.daftar[0].tanggal, "2026-11");
  assert.equal(data.opening.nama, "Sicilian Defense");
});

test("normalisasiExplorer: Masters memakai topGames dan tanggal jatuh ke tahun", () => {
  const json = {
    white: 5,
    draws: 5,
    black: 5,
    moves: [],
    topGames: [
      { id: "top1", winner: "draw", white: { name: "GM Satu", rating: 2700 }, black: { name: "GM Dua", rating: 2680 }, month: null, year: 1998 },
    ],
  };
  const data = normalisasiExplorer(json, "lichessMasters");
  assert.equal(data.total, 15);
  assert.deepEqual(data.daftar.map((p) => p.id), ["top1"]);
  assert.equal(data.daftar[0].hasil, "1/2-1/2");
  assert.equal(data.daftar[0].tanggal, "1998");
});

test("normalisasiExplorer: respons kosong tidak melempar galat", () => {
  const data = normalisasiExplorer({}, "lichessAll");
  assert.deepEqual([data.total, data.langkah.length, data.daftar.length, data.opening], [0, 0, 0, null]);
});
