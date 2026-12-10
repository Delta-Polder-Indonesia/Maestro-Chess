import { Chess } from "chess.js";
import { riwayatDariPgn, pgnPadaPosisi } from "../posisi.js";

// The current board models one line. Reject RAV rather than silently losing it.
export function bacaInfoPgn(teks) {
  const gerak = teks.replace(/\[[^\]]*\]|\{[^}]*\}|;[^\n]*/g, " ");
  if (/[()]/.test(gerak)) throw new Error("variasiBelumDidukung");
  const game = new Chess();
  game.loadPgn(teks);
  const riwayat = riwayatDariPgn(teks);
  const komentar = new Map(game.getComments().map((c) => [c.fen, c.comment]));
  for (const entri of riwayat) entri.komentar = komentar.get(entri.fen) ?? "";
  // Match move tokens after removing headers/comments and move numbers.
  let index = 0;
  for (const token of gerak.replace(/\d+\.(?:\.\.)?/g, " ").replace(/(\$\d+)/g, " $1 ").trim().split(/\s+/)) {
    if (!token || /^(?:1-0|0-1|1\/2-1\/2|\*)$/.test(token)) continue;
    if (/^\$\d+$/.test(token)) {
      if (riwayat[index]) riwayat[index].nag = [riwayat[index].nag, token].filter(Boolean).join(" ");
    } else {
      index++;
      const nag = /[!?]+$/.exec(token)?.[0];
      if (nag && riwayat[index]) riwayat[index].nag = nag;
    }
  }
  return { riwayat, headers: game.getHeaders() };
}

export function eksporInfoPgn(riwayat, headers = {}) {
  const pgn = pgnPadaPosisi(riwayat, riwayat.length - 1);
  const kepala = {};
  for (const [key, value] of Object.entries(headers)) {
    if (/^[A-Za-z][A-Za-z0-9_]*$/.test(key) && !["FEN", "SetUp"].includes(key)) kepala[key] = String(value).replace(/[\r\n]/g, " ");
  }
  // Position headers must describe the actual root, never stale imported data.
  for (const [, key, value] of pgn.matchAll(/\[(FEN|SetUp) "([^"]*)"\]/g)) kepala[key] = value;
  if (riwayat.at(-1)?.klaimDraw) kepala.Result = "1/2-1/2";
  const tags = Object.entries(kepala).map(([k, v]) => `[${k} "${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`).join("\n");
  let body = pgn.replace(/^(?:\[[^\n]*\]\s*)+/, "").replace(/(?:1-0|0-1|1\/2-1\/2|\*)\s*$/, headers.Result ?? "*");
  if (riwayat.at(-1)?.klaimDraw) {
    body = body.replace(/(?:1-0|0-1|1\/2-1\/2|\*)\s*$/, "1/2-1/2");
  }
  const awal = riwayat[0]?.komentar?.replace(/[{}]/g, "").trim();
  return `${tags}\n\n${awal ? `{${awal}} ` : ""}${body}`.trim();
}
