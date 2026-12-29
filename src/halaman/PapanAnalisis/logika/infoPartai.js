import { Chess } from "chess.js";
import { riwayatDariPgn, pgnPadaPosisi, saringPgn } from "../posisi.js";
import { fenValid } from "./editorPosisi.js";

// The current board models one line. RAVs are dropped to the main line with an
// explicit `variasiDibuang` flag instead of rejecting the whole import.
export function bacaInfoPgn(teks) {
  const gerakAsli = teks.replace(/\[[^\]]*\]|\{[^}]*\}|;[^\n]*/g, " ");
  const variasiDibuang = /[()]/.test(gerakAsli);
  const teksDipakai = variasiDibuang ? saringPgn(teks, { variasi: false }) : teks;
  // Pindaian anotasi di bawah membaca PGN yang sudah disaring agar indeks
  // token tetap sinkron dengan jalur utama: glif/NAG di dalam RAV yang
  // dibuang tidak boleh menggeser atau menimpa anotasi langkah utama.
  const gerak = teksDipakai.replace(/\[[^\]]*\]|\{[^}]*\}|;[^\n]*/g, " ");
  const game = new Chess();
  game.loadPgn(teksDipakai);
  const headers = game.getHeaders();
  // chess.js accepts syntactically valid FENs with impossible castling rights;
  // those can make it generate O-O/O-O-O without the required rook. Apply the
  // same position checks as the position editor before exposing this history.
  if (headers.FEN && !fenValid(headers.FEN)) throw new Error("fenTidakValid");
  const riwayat = riwayatDariPgn(teksDipakai);
  const komentar = new Map(game.getComments().map((c) => [c.fen, c.comment]));
  for (let i = 0; i < riwayat.length; i += 1) {
    const entri = riwayat[i];
    const teksKomentar = komentar.get(entri.fen) ?? "";
    const penanda = i > 0 ? [...teksKomentar.matchAll(/\[%maestro_nag\s+([^\]]+)\]/g)] : [];
    entri.komentar = penanda.length
      ? teksKomentar.replace(/\s*\[%maestro_nag\s+[^\]]+\]\s*/g, " ").trim()
      : teksKomentar;
    // Non-SAN symbols are serialized in this private PGN comment marker. Restore
    // them to the annotation field instead of leaving the marker in user text.
    if (penanda.length) entri.nag = penanda.at(-1)[1].trim();
  }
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
  return { riwayat, headers, ...(variasiDibuang ? { variasiDibuang: true } : {}) };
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
  const hasil = riwayat.at(-1)?.klaimDraw ? "1/2-1/2" : (kepala.Result || "*");
  let body = pgn.replace(/^(?:\[[^\n]*\]\s*)+/, "").trim();
  if (/(?:1-0|0-1|1\/2-1\/2|\*)\s*$/.test(body)) {
    body = body.replace(/(?:1-0|0-1|1\/2-1\/2|\*)\s*$/, hasil);
  } else {
    body = `${body} ${hasil}`.trim();
  }
  const awal = riwayat[0]?.komentar?.replace(/[{}]/g, "").trim();
  return `${tags}\n\n${awal ? `{${awal}} ` : ""}${body}`.trim();
}
