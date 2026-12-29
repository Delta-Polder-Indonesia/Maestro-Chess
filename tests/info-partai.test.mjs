import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { bacaInfoPgn, eksporInfoPgn } from "../src/halaman/PapanAnalisis/logika/infoPartai.js";

test("Info PGN round trip: metadata, comments, result and full line", () => {
  const data = bacaInfoPgn('[White "Alice"]\n[Result "1-0"]\n\n1. e4 {hello} e5 2. Nf3 1-0');
  assert.equal(data.riwayat[1].komentar, "hello");
  const pgn = eksporInfoPgn(data.riwayat, data.headers);
  const game = new Chess(); game.loadPgn(pgn);
  assert.equal(game.getHeaders().White, "Alice");
  assert.equal(game.getHeaders().Result, "1-0");
  assert.equal(game.history().length, 3);
  assert.match(pgn, /hello/);
});
test("Info loads the main line from variations with an explicit flag and preserves glyphs", () => {
  const data = bacaInfoPgn('1. e4 {awal (aman)} (1. d4 (1. c4) d5) e5 *');
  assert.equal(data.variasiDibuang, true);
  assert.deepEqual(data.riwayat.map((entri) => entri.san), [null, "e4", "e5"]);
  assert.doesNotMatch(eksporInfoPgn(data.riwayat, data.headers), /d4|\(1\./);
  assert.equal(bacaInfoPgn('1. e4 $1 e5 *').variasiDibuang, undefined);
  assert.equal(bacaInfoPgn('1. e4 $1 e5 *').riwayat[1].nag, "$1");
  assert.equal(bacaInfoPgn('1. e4! e5 *').riwayat[1].nag, "!");
  assert.throws(() => bacaInfoPgn('1. xyz *'));
});
test("Info annotations after a dropped RAV attach to the filtered main line", () => {
  // Pindaian NAG/glif membaca teksDipakai: anotasi sesudah kurung variasi
  // melekat pada langkah utama yang benar, bukan tersesat oleh token RAV.
  const nag = bacaInfoPgn("1. e4 (1. d4) e5 $1 *");
  assert.equal(nag.variasiDibuang, true);
  assert.deepEqual(nag.riwayat.map((entri) => entri.san), [null, "e4", "e5"]);
  assert.equal(nag.riwayat[2].nag, "$1");
  assert.match(eksporInfoPgn(nag.riwayat, nag.headers), /e5 \$1 \*/);
  assert.equal(bacaInfoPgn("1. e4 (1. d4) e5!? *").riwayat[2].nag, "!?");
  // Glif/NAG di dalam RAV yang dibuang tidak bocor ke jalur utama.
  const dalamRav = bacaInfoPgn("1. e4 (1. d4!? $2) e5 *");
  assert.deepEqual(dalamRav.riwayat.map((entri) => entri.nag), ["", "", ""]);
  // Anotasi sebelum variasi tetap melekat pada langkahnya.
  assert.equal(bacaInfoPgn("1. e4! (1. d4) e5 *").riwayat[1].nag, "!");
});

test("Info preserves custom FEN and does not reuse stale imported root headers", () => {
  const data = bacaInfoPgn('[SetUp "1"]\n[FEN "8/8/8/8/8/5k2/8/4K3 w - - 0 1"]\n\n1. Kd2 *');
  const game = new Chess(); game.loadPgn(eksporInfoPgn(data.riwayat, data.headers));
  assert.equal(game.fen(), data.riwayat.at(-1).fen);
});

test("Info preserves attached/multiple NAGs and root comments", () => {
  const data = bacaInfoPgn('{root} 1. e4$1 $14 e5 *');
  assert.equal(data.riwayat[1].nag, '$1 $14');
  const pgn = eksporInfoPgn(data.riwayat, data.headers);
  assert.match(pgn, /e4 \$1 \$14/);
  assert.match(pgn, /\{root\}/);
  const game = new Chess(); game.loadPgn(pgn);
  assert.equal(game.history().length, 2);
});

test("Info restores its custom non-SAN NAG marker on PGN round trips", () => {
  const data = bacaInfoPgn('1. e4 {[%maestro_nag +-] hello} *');
  assert.equal(data.riwayat[1].nag, "+-");
  assert.equal(data.riwayat[1].komentar, "hello");
  const pgn = eksporInfoPgn(data.riwayat, data.headers);
  const restored = bacaInfoPgn(pgn);
  assert.equal(restored.riwayat[1].nag, "+-");
  assert.equal(restored.riwayat[1].komentar, "hello");
});

test("Info rejects a syntactically accepted FEN with castling rights but no rook", () => {
  const pgn = '[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/8/4K3 w K - 0 1"]\n\n1. Kd2 *';
  assert.throws(() => bacaInfoPgn(pgn), /fenTidakValid/);
});

test("Info header edits escape values, regenerate setup tags and retain draw claims", () => {
  const data = bacaInfoPgn('1. e4 *');
  const pgn = eksporInfoPgn(data.riwayat, { White: 'A "quoted" name', FEN: 'stale', SetUp: '1', Result: '*' });
  assert.doesNotMatch(pgn, /stale|\[SetUp/);
  assert.match(pgn, /\\"quoted\\"/);
  data.riwayat.at(-1).klaimDraw = true;
  const draw = eksporInfoPgn(data.riwayat, { Result: '*' });
  assert.match(draw, /\[Result "1\/2-1\/2"\]/);
  assert.match(draw, /1\/2-1\/2$/);
});
