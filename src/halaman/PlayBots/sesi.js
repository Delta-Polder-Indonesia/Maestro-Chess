import { Chess } from "chess.js";
import { readJson, writeJson } from "../../lib/penyimpananLokal.ts";
import { loadLiveGame } from "../../modul/koleksi/liveGame.ts";
import { DEFAULT_BOT, STANDARD_BOTS } from "../../modul/permainan/standardBots.ts";
import { timeControl } from "../../modul/permainan/timeControl.ts";
import { FEN_AWAL } from "../MainCatur/domain.js";

const KUNCI = "maestro-play-bots:setup";
export const scopeBots = (tabId) => tabId ? `play-bots:${tabId}` : "play-bots";
export const botBots = (id) => STANDARD_BOTS.find((bot) => bot.id === id) ?? DEFAULT_BOT;
export const warnaBots = (warna, acak = Math.random) => warna === "w" || warna === "b" ? warna : acak() < 0.5 ? "w" : "b";

export function bacaPilihanBots() {
  const nilai = readJson(KUNCI);
  return {
    bot: botBots(nilai?.bot),
    color: ["w", "b", "r"].includes(nilai?.color) ? nilai.color : "w",
    tc: timeControl(nilai?.tc).id,
  };
}

export function simpanPilihanBots(pilihan) {
  return writeJson(KUNCI, { bot: pilihan.bot.id, color: pilihan.color, tc: timeControl(pilihan.tc).id });
}

/** A live standard game belongs to this workspace tab and only to a known standard bot. */
export function bacaPartaiBots(scope) {
  const data = loadLiveGame("bot", scope);
  if (!data || !STANDARD_BOTS.some((bot) => bot.id === data.botId) || !["w", "b"].includes(data.userColor)) return null;
  const fen = typeof data.fen === "string" ? data.fen : FEN_AWAL;
  const sans = [];
  try {
    const c = new Chess(fen);
    for (const san of data.sans) { try { c.move(san); sans.push(san); } catch { break; } }
  } catch { return null; }
  if (!sans.length) return null;
  const clock = data.clock && ["w", "b"].every((side) => Number.isFinite(data.clock[side]) && data.clock[side] >= 0) ? data.clock : undefined;
  return { ...data, fen, sans, tc: timeControl(data.tc).id, clock };
}

export function pemainBots(color, bot, anda, namaBot) {
  const user = { type: "human", name: anda };
  const engine = { type: "engine", engine: bot.id };
  return { w: color === "w" ? user : engine, b: color === "b" ? user : engine, engines: [{ id: bot.id, label: namaBot }] };
}

export function pgnBots(fen, sans, color, botName, result = "*", tc = "-", reason, date = Date.now()) {
  const c = new Chess(fen || FEN_AWAL);
  for (const san of sans) { try { c.move(san); } catch { break; } }
  const d = new Date(date);
  const tanggal = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  const headers = { Event: "Play Bots", Site: "Maestro Chess", Date: tanggal, White: color === "w" ? "You" : botName, Black: color === "b" ? "You" : botName, Result: result, TimeControl: tc };
  if (reason) headers.Termination = reason;
  for (const [key, value] of Object.entries(headers)) c.setHeader(key, value);
  const movetext = c.pgn().replace(/^\[[^\n]*\]\n?/gm, "").trim();
  const escape = (value) => String(value).replace(/[\r\n]/g, " ").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `${Object.entries(c.getHeaders()).map(([key, value]) => `[${key} "${escape(value)}"]`).join("\n")}\n\n${movetext || result}`;
}
