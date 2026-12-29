import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Chess } from "chess.js";
import { CaretDown, Flag, Handshake } from "@phosphor-icons/react";
import Refresh from "../../components/svg/ikon/refresh.jsx";
import IkonJamPapan from "../../components/svg/ikon/IkonJamPapan.jsx";
import IkonBantuan from "../../components/svg/ikon/IkonBantuan.jsx";
import { IkonPengaturan, IkonSilangKecil } from "../../components/svg/ikon/IkonKontrolPanel.jsx";
import { ActionButton, ActionRow, AssistToggles, BotCard, BotFailedAlert, BotGrid, BotTitle, botPortrait, ColorPicker, EndActions, GameAnnouncer, GameHeading, GameMoves, GameNav, GameOverDialog, GameSidePanel, HintButton, SetupPanel, TimeControlPicker, useBoardKeys, useBotChat, useBotTurn, useFreshMoves, useGameEnd, useLiveGameAutosave } from "../../components/chess/permainan.js";
import { KELAS_TOMBOL_SEKUNDER, KELAS_TOMBOL_UTAMA_PANEL, Sheet, Toaster, toast } from "../../components/ui/permainan.js";
import { useI18n } from "../../lib/i18n.jsx";
import { applyLanguage, i18nReady } from "../../lib/terjemahan/i18nPermainan.ts";
import { GameSoundProvider, useGameSound } from "../../lib/suaraPermainan.ts";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { useGameAssist, useGameLanguage } from "../../modul/sesi/permainan.ts";
import { botAcceptsDraw, botMood, botMove, botName, PLAYER, takebackPlies, timeControl, useClock, useGame, userOutcome } from "../../modul/permainan/index.js";
import { engineHistory } from "../../modul/permainan/bots.ts";
import { gradeBadge, useAssist, winPercent } from "../../modul/analisis/permainan.js";
import { healthyEngine } from "../../modul/analisis/uci/engine.ts";
import { ambilMesinMaia } from "../../modul/maia/index.js";
import { isUciMove, moveNumbering, parseUci, timeoutResult } from "../../modul/papan/permainan.js";
import { clearLiveGame, saveGame } from "../../modul/koleksi/permainan.js";
import PapanMain from "../MainCatur/PapanMain.jsx";
import { FEN_AWAL } from "../MainCatur/domain.js";
import { bacaPartaiBots, bacaPilihanBots, botBots, pemainBots, pgnBots, scopeBots, simpanPilihanBots, warnaBots } from "./sesi.js";
import ResignDialog from "./ResignDialog.jsx";
import MaiaAccordion from "./MaiaAccordion.jsx";
import { MAIA_BOT_ID, idMesinPapan } from "./maia.js";
import "../../styles/permainan.generated.css";
import "../MainCatur/main-catur.css";
import "./play-bots.css";

const KOSONG = Object.freeze([]);
const BANTUAN = ["threats", "engine"];
const BANTUAN_MATI = { eval: false, threats: false, suggest: false, feedback: false, engine: false };
const lawan = (side) => side === "w" ? "b" : "w";
const idPartai = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const warnaPanah = (uci, color) => isUciMove(uci) ? { ...parseUci(uci), color } : null;

function useTemaPanel(config) {
  const pilihan = config?.theme?.[0] ?? "dark";
  const [terang, setTerang] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-color-scheme: light)")?.matches);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const ubah = () => setTerang(!!media.matches);
    ubah();
    if (media.addEventListener) { media.addEventListener("change", ubah); return () => media.removeEventListener?.("change", ubah); }
    media.addListener?.(ubah);
    return () => media.removeListener?.(ubah);
  }, []);
  return pilihan === "auto" || pilihan === "system" ? (terang ? "light" : "dark") : pilihan;
}

function IsiPlayBots({ aktif, tabId, onAnalisa, onPengaturan }) {
  const { t } = useTranslation();
  const { t: terjemah, bahasa } = useI18n();
  const config = useContext(ConfigContext);
  const tema = useTemaPanel(config);
  const lang = useGameLanguage();
  const [assist] = useGameAssist();
  const play = useGameSound();
  const scope = scopeBots(tabId);
  const [pilihan, setPilihan] = useState(bacaPilihanBots);
  const [saved] = useState(() => bacaPartaiBots(scope));
  const [match, setMatch] = useState(() => saved ? { id: idPartai(), date: Number.isFinite(saved.savedAt) ? saved.savedAt : Date.now(), bot: botBots(saved.botId, saved.botElo), userColor: saved.userColor, tc: saved.tc } : null);
  const [orientasi, setOrientasi] = useState(saved?.userColor ?? (pilihan.color === "b" ? "b" : "w"));
  const [opsi, setOpsi] = useState(false);
  const [bantuan, setBantuan] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [hint, setHint] = useState(null);
  const [offering, setOffering] = useState(false);
  const [resetTanda, setResetTanda] = useState(0);
  const [plySeret, setPlySeret] = useState(null);
  const opsiRef = useRef(null);
  const bantuanRef = useRef(null);
  const akar = useRef(null);
  const papanRef = useRef(null);
  const engine = useRef(null);
  const hintEngine = useRef(null);
  const hintRequest = useRef(0);
  const drawRequest = useRef(0);
  const aborted = useRef(false);
  const restored = useRef(false);
  const clockRestored = useRef(false);
  const clockMatch = useRef(null);
  const clockTurn = useRef(null);
  const clockRef = useRef(null);
  const matchRef = useRef(match);
  const activeRef = useRef(aktif);
  matchRef.current = match;
  activeRef.current = aktif;

  // A hint or draw search belongs to one position and one match. Invalidating
  // it also releases the draw button when the player changes the game.
  const batalkanPencarian = useCallback(() => {
    hintRequest.current++;
    drawRequest.current++;
    setOffering(false);
  }, []);

  const bot = match?.bot ?? pilihan.bot;
  const userColor = match?.userColor ?? (pilihan.color === "b" ? "b" : "w");
  const botSide = lawan(userColor);
  const tc = timeControl(match?.tc ?? pilihan.tc);
  const rivalName = botName(bot, lang);
  const game = useGame(FEN_AWAL);
  const gameRef = useRef(game);
  gameRef.current = game;
  const chat = useBotChat(bot, lang);
  const { say } = chat;
  const sayRef = useRef(say);
  sayRef.current = say;

  const simpan = useCallback(async (hasil) => {
    const m = matchRef.current, g = gameRef.current;
    if (!m) throw new Error("no game");
    const nama = botName(m.bot, lang);
    const pgn = pgnBots(g.startFen, g.sans, m.userColor, nama, hasil.result, timeControl(m.tc).base ? `${timeControl(m.tc).base}+${timeControl(m.tc).inc}` : "-", hasil.reason, m.date);
    const c = new Chess();
    c.loadPgn(pgn);
    /*
     * Simpan di penyimpanan file (tabel `games`, dibaca layar File lewat
     * `src/modul/berkas/riwayatMain.js`). Dulu partai ini juga ditulis sebagai
     * koleksi "Play Bots" di basis data layar Database — campuran yang tidak
     * ada di acuan ChessClub, jadi penulisannya dihapus di sini.
     */
    const tersimpan = saveGame({ chess: c, konteks: "play-bots", source: "bot", white: m.userColor === "w" ? PLAYER.you : nama, black: m.userColor === "b" ? PLAYER.you : nama, whiteElo: m.userColor === "w" ? undefined : m.bot.elo, blackElo: m.userColor === "b" ? undefined : m.bot.elo, result: hasil.result, timeControl: timeControl(m.tc).base ? `${timeControl(m.tc).base}+${timeControl(m.tc).inc}` : "-", termination: hasil.reason, userColor: m.userColor, botId: m.bot.id });
    let galatSimpan;
    const baris = await tersimpan.catch((galat) => {
      galatSimpan = galat;
      console.error("[play-bots] partai selesai gagal disimpan", galat);
      return null;
    });
    if (baris?.id) return baris;
    throw new Error("save failed", galatSimpan ? { cause: galatSimpan } : undefined);
  }, [lang]);

  const { end, endRef, finish, savedId, dialog, setDialog, reset: resetEnd } = useGameEnd({
    sound: (hasil) => { const outcome = userOutcome(hasil.result, matchRef.current?.userColor ?? "w"); return outcome === "loss" ? "lose" : outcome; },
    onEnd: (hasil) => {
      batalkanPencarian();
      setHint(null);
      clockRef.current?.stop();
      engine.current?.stop();
      hintEngine.current?.stop();
      setConfirm(false);
      const outcome = userOutcome(hasil.result, matchRef.current?.userColor ?? "w");
      say(outcome === "draw" ? "draw" : outcome === "win" ? "lose" : "win");
    },
    save: simpan,
    liveKind: "bot",
    liveScope: scope,
    dialogDelay: 450,
  });
  const clock = useClock(tc.base, tc.inc, (side) => {
    if (matchRef.current && !endRef.current) void finish(timeoutResult(gameRef.current.chess, side));
  });
  clockRef.current = clock;
  const { restore: restoreClock, start: startClock } = clock;
  const matchId = match?.id;

  const replay = game.replay;
  useLayoutEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (saved) replay(saved.sans, saved.fen);
  }, [replay, saved]);
  useLayoutEffect(() => { if (opsi) opsiRef.current?.scrollTo?.({ top: 0 }); }, [opsi]);
  useLayoutEffect(() => { if (plySeret !== null && game.ply !== plySeret) setPlySeret(null); }, [game.ply, plySeret]);
  useLayoutEffect(() => { const layer = akar.current?.closest?.("[data-layar]"); if (layer) layer.scrollTop = 0; }, [match]);

  useEffect(() => {
    if (!match || end) return;
    if (saved && !clockRestored.current && saved.clock) restoreClock(saved.clock, game.turn);
    else if (clockMatch.current !== match.id || clockTurn.current !== game.turn) startClock(game.turn);
    clockRestored.current = true;
    clockMatch.current = match.id;
    clockTurn.current = game.turn;
  }, [match, end, saved, game.turn, restoreClock, startClock]);
  useEffect(() => { if (match && game.over) void finish(game.over); }, [match, game.over, finish]);
  useEffect(() => {
    if (!matchId || !aktif || end) return undefined;
    const timer = setTimeout(() => sayRef.current("greet"), 500);
    return () => clearTimeout(timer);
  }, [matchId, aktif, end]);
  useEffect(() => () => { engine.current?.destroy(); hintEngine.current?.destroy(); }, []);

  const fresh = useFreshMoves(game.sans.length, saved?.sans.length ?? 0, (i, count) => {
    if (!matchRef.current || endRef.current) return;
    const m = gameRef.current.moves[i];
    if (m) chat.react({ san: m.san, byBot: m.color === botSide, captured: m.captured }, count);
  });

  const autosave = useLiveGameAutosave("bot", {
    scope,
    position: game.liveFen,
    skip: () => !matchRef.current || !!endRef.current || aborted.current,
    snapshot: () => {
      const m = matchRef.current, g = gameRef.current;
      if (!m || !g.sans.length) return null;
      return { kind: "bot", botId: m.bot.id, ...(m.bot.id === MAIA_BOT_ID ? { botElo: m.bot.elo } : {}), userColor: m.userColor, tc: m.tc, fen: g.startFen, sans: [...g.sans], clock: clock.enabled ? { w: clock.left("w"), b: clock.left("b") } : undefined };
    },
    onLeave: () => { if (matchRef.current && !endRef.current && !aborted.current && gameRef.current.sans.length) toast(t("play.saved")); },
  });

  const botTurn = useBotTurn({
    position: match ? `${match.id}:${game.liveFen}` : game.liveFen,
    side: botSide,
    toMove: () => !!matchRef.current && !endRef.current && !gameRef.current.over && gameRef.current.turn === botSide,
    isOver: () => !!endRef.current || !matchRef.current,
    tempo: bot.tempo,
    clockLeft: () => clock.enabled ? clock.left(botSide) : undefined,
    think: async (alive = () => true) => {
      const g = gameRef.current, m = matchRef.current;
      if (!m) return null;
      if (m.bot.id === MAIA_BOT_ID) {
        const hasil = await ambilMesinMaia().cariLangkah(g.liveFen, { rating: m.bot.elo, ratingLawan: m.bot.elo });
        return alive() ? hasil.uci : null;
      }
      engine.current = healthyEngine(engine.current);
      const history = { startFen: g.startFen, moves: g.chess.history({ verbose: true }) };
      return botMove(m.bot, engine.current, g.liveFen, history, clock.enabled ? { left: clock.left(botSide), inc: tc.inc } : undefined);
    },
    onMove: (uci) => {
      if (gameRef.current.push(uci)) clock.press(botSide);
    },
  });
  const thinking = botTurn.thinking;
  const userTurn = !!match && !end && game.atLive && game.turn === userColor;
  const help = useAssist({ assist: match ? assist : BANTUAN_MATI, fen: game.fen, moves: game.moves, ply: game.ply, rate: userColor, userTurn, paused: thinking || !aktif });
  const quality = (ply) => { const m = game.moves[ply - 1]; return m?.color === userColor ? help.quality(m) : undefined; };
  const badge = assist.feedback && game.ply ? gradeBadge(game.ply, (ply) => { const q = quality(ply); return q ? { square: game.moves[ply - 1].to, quality: q } : null; }, (ply) => { const m = game.moves[ply - 1]; return !!m && new Chess(game.fen).get(m.to)?.color === m.color; }) : null;
  const qualities = game.moves.map((_, i) => quality(i + 1));
  const saran = assist.suggest && userTurn ? help.lines[0]?.pv[0] : undefined;
  const panah = useMemo(() => {
    if (!game.atLive || !match) return KOSONG;
    if (hint) return [{ ...hint, color: "#b5e477" }];
    return saran ? [warnaPanah(saran, "#9fcf3f")].filter(Boolean) : KOSONG;
  }, [game.atLive, match, hint, saran]);
  const flip = () => setOrientasi((value) => lawan(value));
  useBoardKeys({ ply: game.ply, total: game.sans.length, goto: game.goto, flip, active: aktif && !!match });

  const pilih = (perubahan) => setPilihan((lama) => { const berikut = { ...lama, ...perubahan, ...(perubahan.bot?.id === MAIA_BOT_ID ? { maiaElo: perubahan.bot.elo } : {}) }; simpanPilihanBots(berikut); return berikut; });
  function mulai(color = pilihan.color, botBaru = pilihan.bot, tcBaru = pilihan.tc) {
    aborted.current = false;
    batalkanPencarian();
    const user = warnaBots(color);
    const berikut = { id: idPartai(), date: Date.now(), bot: botBaru, userColor: user, tc: timeControl(tcBaru).id };
    resetEnd(); setHint(null); setConfirm(false); setOpsi(false); setBantuan(false); setPlySeret(null); setResetTanda((n) => n + 1);
    autosave.forget(); botTurn.reset(); chat.reset(); fresh.reset();
    clearLiveGame("bot", scope);
    engine.current?.stop(); hintEngine.current?.stop();
    game.reset(FEN_AWAL); clock.reset();
    clockRestored.current = true; clockMatch.current = null; clockTurn.current = null;
    matchRef.current = berikut;
    setMatch(berikut); setOrientasi(user);
    play("start");
  }
  function jalan(intent, animasi, fen) {
    const g = gameRef.current, m = matchRef.current;
    if (!activeRef.current || !m || endRef.current || !g.atLive || g.turn !== m.userColor || (fen && g.chess.fen() !== fen)) return false;
    const ply = g.sans.length + 1;
    if (!g.move(intent.from, intent.to, intent.promotion)) return false;
    batalkanPencarian();
    hintEngine.current?.stop();
    setPlySeret(animasi === false ? ply : null);
    setHint(null); clock.press(m.userColor);
    return true;
  }
  async function petunjuk() {
    const g = gameRef.current, m = matchRef.current;
    if (!m || endRef.current || g.turn !== m.userColor || !g.atLive) return;
    const fen = g.liveFen;
    const request = ++hintRequest.current;
    // Hints and draw offers share an engine; a newer request supersedes the old one.
    drawRequest.current++;
    setOffering(false);
    try {
      hintEngine.current = healthyEngine(hintEngine.current);
      const result = await hintEngine.current.search(fen, { movetime: 1000, history: engineHistory({ startFen: g.startFen, moves: g.chess.history({ verbose: true }) }) });
      if (result.stopped || request !== hintRequest.current || matchRef.current?.id !== m.id || !result.bestmove || !isUciMove(result.bestmove) || endRef.current || gameRef.current.liveFen !== fen || gameRef.current.turn !== m.userColor) return;
      setHint(parseUci(result.bestmove));
    } catch (galat) {
      console.error("[play-bots] petunjuk gagal dicari; papan tetap dapat dimainkan", galat);
    }
  }
  function takeback() {
    const g = gameRef.current, m = matchRef.current;
    if (!m || endRef.current) return;
    const n = takebackPlies(g.turn, m.userColor);
    if (g.sans.length < n) return;
    batalkanPencarian();
    engine.current?.stop(); hintEngine.current?.stop();
    for (let i = g.sans.length - n; i < g.sans.length; i++) clock.unpress(g.moves[i].color);
    g.undo(n); clock.setTurn(g.fens[g.sans.length - n].split(" ")[1]);
    setHint(null); botTurn.dismiss();
  }
  async function offerDraw() {
    const g = gameRef.current, m = matchRef.current;
    if (!m || endRef.current || g.sans.length < 2 || thinking || offering) return;
    const fen = g.liveFen;
    const request = ++drawRequest.current;
    hintRequest.current++;
    setHint(null);
    setOffering(true);
    try {
      hintEngine.current = healthyEngine(hintEngine.current);
      const result = await hintEngine.current.search(fen, { movetime: 800, history: engineHistory({ startFen: g.startFen, moves: g.chess.history({ verbose: true }) }) });
      const now = gameRef.current;
      if (result.stopped || request !== drawRequest.current || matchRef.current?.id !== m.id || !result.lines[0]?.score || endRef.current || now.liveFen !== fen) return;
      if (now.sans.length >= 20 && botAcceptsDraw(winPercent(result.lines[0].score), botSide)) { toast(t("play.drawAccepted")); void finish({ result: "1/2-1/2", reason: "agreement" }); }
      else toast(t("play.drawDeclined", { name: rivalName }));
    } catch (galat) {
      console.error("[play-bots] evaluasi tawaran remis gagal; permainan tidak berubah", galat);
    }
    finally { if (request === drawRequest.current) setOffering(false); }
  }
  function ingatPilihanPartai() { const m = matchRef.current; if (m) pilih({ bot: m.bot, tc: m.tc }); }
  function abort() {
    ingatPilihanPartai();
    batalkanPencarian();
    aborted.current = true; clockRestored.current = true; clock.stop(); engine.current?.stop(); hintEngine.current?.stop();
    clearLiveGame("bot", scope); autosave.forget(); game.reset(FEN_AWAL); matchRef.current = null; setMatch(null); setHint(null); setConfirm(false); toast(t("play.aborted"));
  }
  function baru() {
    ingatPilihanPartai();
    batalkanPencarian();
    resetEnd(); setHint(null); setConfirm(false); setBantuan(false); setPlySeret(null); setResetTanda((n) => n + 1);
    clearLiveGame("bot", scope); autosave.forget(); botTurn.reset(); chat.reset(); fresh.reset();
    clockRestored.current = true; engine.current?.stop(); hintEngine.current?.stop(); clock.stop(); game.reset(FEN_AWAL); matchRef.current = null; setMatch(null); setOrientasi(pilihan.color === "b" ? "b" : "w");
  }
  function rematch() { const m = matchRef.current; if (m) { pilih({ bot: m.bot, color: lawan(m.userColor), tc: m.tc }); mulai(lawan(m.userColor), m.bot, m.tc); } }
  function tinjau() { const m = matchRef.current; if (savedId && m) onAnalisa?.(pgnBots(game.startFen, game.sans, m.userColor, rivalName, end?.result ?? "*", tc.base ? `${tc.base}+${tc.inc}` : "-", end?.reason, m.date)); }

  const phase = match ? end ? "finished" : "playing" : "setup";
  const pemain = pemainBots(userColor, bot, t("common.you"), rivalName);
  // The native board renders this engine label inside its name span; keep session and PGN labels plain.
  const idPapan = idMesinPapan(bot);
  const enginesPapan = useMemo(() => [{ id: idPapan, label: <><span className="play-bots__board-name">{rivalName}</span>{" "}<span className="play-bots__board-rating" data-uji="play-bots-rating">({bot.elo})</span></> }], [idPapan, bot.elo, rivalName]);
  const mood = botMood(end, userColor, (game.moves.reduce((n, m) => n + (m.captured ? ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[m.captured] ?? 0) * (m.color === "w" ? 1 : -1) : 0), 0)) * (botSide === "w" ? 1 : -1));
  const profil = { [botSide]: { avatar: botPortrait(bot, mood) } };
  const waktu = (side) => clock.enabled ? clock.time[side] : undefined;
  const undo = takebackPlies(game.turn, userColor);
  const canAbort = game.sans.length < 2;
  const numbering = useMemo(() => moveNumbering(game.startFen || FEN_AWAL), [game.startFen]);
  const nativeT = (kunci) => terjemah(`analisa.mainCatur.${kunci}`);
  const playLabel = terjemah("analisa.papan.kartu.playBots.judul");

  return <div ref={akar} id={aktif ? "main" : undefined} className="main-catur play-bots" data-uji="play-bots" data-phase={phase} data-evaluasi={assist.eval ? "on" : "off"} lang={bahasa}>
    {!match ? <h1 className="main-catur__sr">{playLabel}</h1> : null}
    <div className="main-catur__layout">
      <PapanMain aktif={aktif} papanRef={papanRef} fen={game.fen || FEN_AWAL} game={game} setup={pemain} match={match ? pemain : null} phase={phase} orientasi={orientasi} boardOrientation={config?.boardOrientation?.[0]} terkunci={!aktif || !userTurn} onLangkah={jalan} animasiLangkah={game.slide && plySeret !== game.ply} waktu={waktu} berpikir={thinking} end={end} resetTanda={resetTanda} engines={enginesPapan} t={nativeT} terjemah={terjemah} panah={panah} lencana={badge} kartuPemain={profil} evaluasi={assist.eval && match ? (help.score ?? null) : undefined} />
      <div className="main-catur__samping play-bots__samping">
        <div className="maestro-app play-bots__panel" data-theme={tema} data-contrast="normal" lang={bahasa}>
          {!match ? <SetupPanel bot={bot} list={<div className="play-bots__categories"><BotGrid selected={bot} onSelect={(value) => pilih({ bot: value })} /><MaiaAccordion selected={bot.id === MAIA_BOT_ID} elo={pilihan.maiaElo} onSelect={(value) => pilih({ bot: value })} /></div>} optionsExpanded={opsi} optionsDrawerRef={opsiRef} optionsHeader={<div className="flex w-full items-center justify-between gap-3"><button type="button" className={`${KELAS_TOMBOL_SEKUNDER} inline-flex h-10 min-w-0 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold${opsi ? " border-accent text-fg" : ""}`} onClick={() => setOpsi((value) => !value)} aria-expanded={opsi} aria-label={t("play.options")}><IkonJamPapan size={17} className="shrink-0 text-fg" /><span className="truncate">{t("play.options")}</span><CaretDown size={14} className={`shrink-0 transition-transform duration-200${opsi ? " -rotate-180" : ""}`} /></button><ColorPicker value={pilihan.color} onChange={(value) => { pilih({ color: value }); setOrientasi(value === "b" ? "b" : "w"); }} /></div>} optionsDrawer={<div className="space-y-4"><TimeControlPicker value={pilihan.tc} onChange={(value) => pilih({ tc: value })} /><div className="border-t border-line pt-4"><AssistToggles hide={BANTUAN} /></div></div>} footer={<button type="button" className={`${KELAS_TOMBOL_UTAMA_PANEL} w-full`} onClick={() => mulai()}>{t("play.play")}</button>} /> : <GameSidePanel heading={<GameHeading title={playLabel} aside={tc.base > 0 ? <span className="tabular shrink-0 text-sm text-fg-3">{tc.label}</span> : undefined} />} card={<BotCard bot={bot} mood={mood} aside={<div className="flex shrink-0 items-center gap-1"><button ref={bantuanRef} type="button" className="btn btn-ghost btn-icon shrink-0" onClick={() => setBantuan(true)} aria-label={t("play.assist")} title={t("play.assist")} aria-haspopup="dialog" data-uji="play-bots-bantuan"><IkonBantuan size={20} /></button>{onPengaturan ? <button type="button" className="btn btn-ghost btn-icon -mr-1 shrink-0" onClick={onPengaturan} aria-label={t("nav.settings")} title={t("nav.settings")} data-uji="play-bots-pengaturan"><IkonPengaturan className="h-5 w-5" ariaLabel={undefined} /></button> : null}</div>}><BotTitle name={rivalName} elo={bot.elo} />{chat.chat ? <p className="mt-0.5 text-xs text-fg-2">{chat.chat.text}</p> : null}</BotCard>} moves={<GameMoves sans={game.sans} ply={game.ply} onSelect={game.goto} qualities={assist.feedback ? qualities : undefined} {...numbering} ordered />} nav={<GameNav ply={game.ply} total={game.sans.length} goto={game.goto} flip={flip} ordered typing={!end ? { fen: game.liveFen, disabled: !userTurn, onMove: (from, to, promotion) => jalan({ from, to, promotion }) } : undefined} />} alert={botTurn.failed && !end ? <BotFailedAlert onRetry={botTurn.retry} /> : null} actions={<ActionRow cols={4} ordered note={!end && canAbort ? t("play.abortNote") : undefined}>{end ? <EndActions savedId={savedId} onReview={tinjau} onRematch={rematch} onNew={baru} /> : <><HintButton onClick={petunjuk} yourTurn={game.turn === userColor} atLive={game.atLive} /><ActionButton icon={<Refresh className="h-5 w-5" />} label={t("play.undo")} onClick={takeback} disabled={game.sans.length < undo} reason={t("play.reasonUndo")} /><ActionButton icon={<Handshake size={22} weight="bold" />} label={t("play.draw")} onClick={offerDraw} disabled={thinking || offering || canAbort} reason={canAbort ? t("play.reasonDraw") : t("play.reasonWait", { name: rivalName })} />{canAbort ? <ActionButton icon={<IkonSilangKecil className="h-[18px] w-[18px]" strokeWidth={2} ariaLabel={undefined} />} label={t("play.abort")} onClick={abort} /> : <ActionButton icon={<Flag size={22} weight="bold" />} label={t("play.resign")} onClick={() => setConfirm(true)} />}</>}</ActionRow>} />}
          <Sheet open={bantuan && !!match} onClose={() => setBantuan(false)} title={t("play.assist")} returnFocus={() => bantuanRef.current}><AssistToggles hide={BANTUAN} /></Sheet>
          <ResignDialog open={confirm} onConfirm={() => { setConfirm(false); if (matchRef.current && !endRef.current) void finish({ result: matchRef.current.userColor === "w" ? "0-1" : "1-0", reason: "resign" }); }} onCancel={() => setConfirm(false)} />
          {end ? <GameOverDialog end={end} userColor={userColor} open={dialog} onClose={() => setDialog(false)} onReview={tinjau} reviewReady={!!savedId} onRematch={rematch} onNew={baru} /> : null}
          {aktif ? <Toaster /> : null}
        </div>
      </div>
    </div>
    <GameAnnouncer moves={game.moves} result={end ? `${t(end.result === "1/2-1/2" ? "play.draw_" : userOutcome(end.result, userColor) === "win" ? "play.youWin" : "play.youLose")} ${t(`play.by.${end.reason}`)}` : null} />
  </div>;
}

export default function PlayBots({ aktif = true, tabId, onAnalisa, onPengaturan } = {}) {
  const config = useContext(ConfigContext);
  const { bahasa } = useI18n();
  const [siap, setSiap] = useState(false);
  const siapRef = useRef(false);
  useLayoutEffect(() => {
    if (siapRef.current) {
      void applyLanguage(bahasa).catch((galat) => {
        console.error("[play-bots] bahasa permainan gagal diterapkan; memakai bahasa aktif", galat);
      });
      return undefined;
    }
    let hidup = true;
    i18nReady.then(() => hidup && applyLanguage(bahasa)).then(() => { if (hidup) { siapRef.current = true; setSiap(true); } }).catch((galat) => {
      console.error("[play-bots] bahasa permainan gagal dimuat; layar tetap dibuka dengan fallback", galat);
      if (hidup) { siapRef.current = true; setSiap(true); }
    });
    return () => { hidup = false; };
  }, [bahasa]);
  if (!siap) return null;
  return <GameSoundProvider aktif={aktif} haptics={config?.haptics?.[0] ?? true}><IsiPlayBots aktif={aktif} tabId={tabId} onAnalisa={onAnalisa} onPengaturan={onPengaturan} /></GameSoundProvider>;
}
