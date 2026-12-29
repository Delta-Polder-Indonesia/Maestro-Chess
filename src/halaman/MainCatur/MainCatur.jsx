import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Plus, SearchCheck, X } from "lucide-react";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { DAFTAR_ENGINE, EngineCatur, cariEngine } from "../../modul/analisis/mesin.js";
import { muatGarisPembukaan } from "../../modul/analisis/garisPembukaan.js";
import { latestOpening } from "../../modul/analisis/openings.ts";
import { ambilMesinMaia } from "../../modul/maia/index.js";
import { useClock, useGame } from "../../modul/permainan/index.js";
import { durasiAnimasiPapan, orientasiEfektif } from "../../modul/papan/index.js";
import { timeoutResult } from "../../modul/papan/util.ts";
import { saveGame } from "../../modul/koleksi/games.ts";
import { GameSoundProvider, useGameSound } from "../../lib/suaraPermainan.ts";
import { salinTeks } from "../../lib/clipboard.js";
import PapanMain from "./PapanMain.jsx";
import { bacaDraft, fenDraft, fenValid, FEN_KOSONG, ubahPetak } from "../PapanAnalisis/logika/editorPosisi.js";
import { gambarPapan, unduhKanvas, unduhTeks } from "../PapanAnalisis/logika/tangkapanPapan.js";
import SetupPanel from "./SetupPanel.jsx";
import NotationPanel from "./NotationPanel.jsx";
import { FEN_AWAL, MAIA, bacaSesiMain, hapusSesiMain, hasilAkhir, jamAwal, jumlahTakeback, kontrolWaktu, langkahBuku, manusiaTunggal, namaPemain, opsiPencarian, orientasiAwal, partaiPgn, pemainPartai, samakanWaktu, setupBawaan, simpanSesiMain, tanggalPgn, teksWaktu, tukarWarna, ubahPemain } from "./domain.js";
import "./main-catur.css";

const MESIN = DAFTAR_ENGINE.map((item) => ({ ...item, label: item.id === "stockfish-16.1-lite" ? "Stockfish 16.1" : item.label }));
const lawan = (warna) => warna === "w" ? "b" : "w";

function idPartai() { return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`; }

function MatchPanel({ match, end, berpikir, galat, cobaLagi, menyerah, baru, analisa, t }) {
  const abort = match.w.type === "engine" && match.b.type === "engine";
  return <section className="main-catur__panel main-catur__pertandingan" aria-label={t("match")} data-uji="main-match">
    <div className="main-catur__match-info">
      <div className="main-catur__match-pemain"><strong>{t("white").toUpperCase()}</strong><span title={namaPemain(match.w, MESIN)}>{namaPemain(match.w, MESIN)}</span><small>{t("unknownElo")}</small></div>
      <div className="main-catur__match-tengah"><strong>{t("playerMatch")}</strong><span><span>{t("site")}</span><span>{tanggalPgn(match.date)}</span></span><strong data-uji="main-result">{end?.result ?? "*"}</strong></div>
      <div className="main-catur__match-pemain"><strong>{t("black").toUpperCase()}</strong><span title={namaPemain(match.b, MESIN)}>{namaPemain(match.b, MESIN)}</span><small>{t("unknownElo")}</small></div>
    </div>
    {galat ? <div className="main-catur__galat" role="alert"><span>{t("engineError")}</span><button type="button" onClick={cobaLagi}>{t("retry")}</button></div> : null}
    <div className="main-catur__aksi"><button type="button" onClick={end ? baru : menyerah}>{end ? <Plus size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}<span>{t(end ? "newGame" : abort ? "abort" : "resign")}</span></button><button type="button" onClick={analisa}><SearchCheck size={16} aria-hidden="true" /><span>{t("analyze")}</span></button></div>
    <span className="main-catur__sr" role="status">{berpikir ? t("thinking") : ""}</span>
  </section>;
}

function IsiMain({ aktif, tabId, onAnalisa }) {
  const { t: terjemah } = useI18n();
  const t = (kunci) => terjemah(`analisa.mainCatur.${kunci}`);
  const config = useContext(ConfigContext);
  const [sesi] = useState(() => bacaSesiMain(tabId));
  const [setup, setSetup] = useState(() => sesi?.setup ?? setupBawaan());
  const [match, setMatch] = useState(sesi?.match ?? null);
  const [phase, setPhase] = useState(sesi?.phase ?? "setup");
  const [end, setEnd] = useState(null);
  const [orientasi, setOrientasi] = useState(sesi?.orientation ?? "w");
  const [hidden, setHidden] = useState(false);
  const [editor, setEditor] = useState(null);
  const [resetTanda, setResetTanda] = useState(0);
  const [plySeret, setPlySeret] = useState(null);
  const [opening, setOpening] = useState("");
  const [berpikir, setBerpikir] = useState(false);
  const [galat, setGalat] = useState(false);
  const [simpanGalat, setSimpanGalat] = useState(false);
  const [retry, setRetry] = useState(0);
  const game = useGame(sesi?.fen ?? FEN_AWAL);
  const play = useGameSound();
  const gameRef = useRef(game);
  const phaseRef = useRef(phase);
  const matchRef = useRef(match);
  const endRef = useRef(null);
  const jamRef = useRef({ w: null, b: null });
  const mesinRef = useRef({ w: null, b: null });
  const generasi = useRef(0);
  const pulih = useRef(false);
  const jamPulih = useRef(null);
  const flipTimer = useRef(null);
  const flipFen = useRef(null);
  const mounted = useRef(true);
  const akar = useRef(null);
  const papanRef = useRef(null);
  const riwayatJam = useRef(sesi?.clocks ?? []);
  gameRef.current = game;
  phaseRef.current = phase;
  matchRef.current = match;
  const animasiLangkah = game.slide && plySeret !== game.ply;
  const luncuranRef = useRef({ aktif: false, durasi: 0 });
  luncuranRef.current = { aktif: animasiLangkah && game.atLive, durasi: config?.animateMoves?.[0] === false ? 0 : durasiAnimasiPapan(config?.animationSpeed?.[0]) };
  const batalFlip = useCallback(() => {
    if (flipTimer.current !== null) clearTimeout(flipTimer.current);
    flipTimer.current = null;
    flipFen.current = null;
  }, []);
  const animasiSelesai = useCallback((fen) => {
    if (flipTimer.current !== null && flipFen.current === fen) { batalFlip(); setOrientasi(gameRef.current.turn); }
  }, [batalFlip]);
  useLayoutEffect(() => {
    if (plySeret !== null && game.ply !== plySeret) setPlySeret(null);
    if (!game.atLive && flipTimer.current !== null) { batalFlip(); setOrientasi(game.turn); }
  }, [game.ply, game.atLive, game.turn, plySeret, batalFlip]);

  const simpan = useCallback((hasil) => {
    const m = matchRef.current;
    const g = gameRef.current;
    if (!m) return;
    const c = new Chess(g.startFen || FEN_AWAL);
    for (const san of g.sans) c.move(san);
    const manusia = ["w", "b"].filter((warna) => m[warna].type === "human");
    const w = teksWaktu(m.w), b = teksWaktu(m.b);
    /*
     * Riwayat main disimpan di penyimpanan file — tabel `games` yang dibaca
     * layar File. Sebelumnya partai juga ditulis sebagai koleksi layar
     * Database (`simpanBanyakPartai`, platform "Main Catur"); itu mencampur
     * riwayat main ke layar yang khusus report analisa Chess.com/Lichess,
     * sehingga penulisannya dihapus. `konteks` menandai berkasnya.
     */
    const legacy = saveGame({ chess: c, konteks: "main-catur", source: manusia.length === 2 ? "local" : "bot", white: namaPemain(m.w, MESIN), black: namaPemain(m.b, MESIN), result: hasil.result, timeControl: w === b ? w : `${w}/${b}`, termination: hasil.reason, ...(manusia.length === 1 ? { userColor: manusia[0] } : {}), ...(manusia.length === 1 && m[lawan(manusia[0])].engine !== MAIA ? { botId: m[lawan(manusia[0])].engine } : {}) });
    Promise.allSettled([legacy]).then(([l]) => {
      if (!mounted.current || m.id !== matchRef.current?.id) return;
      setSimpanGalat(l.status !== "fulfilled");
    });
  }, []);

  const selesai = useCallback((hasil) => {
    if (phaseRef.current !== "playing" || endRef.current) return;
    endRef.current = hasil;
    phaseRef.current = "finished";
    generasi.current++;
    batalFlip();
    setEnd(hasil); setPhase("finished"); setBerpikir(false); setGalat(false);
    jamRef.current.w?.stop(); jamRef.current.b?.stop();
    for (const e of Object.values(mesinRef.current)) e?.setop?.();
    play("end");
    hapusSesiMain(tabId);
    simpan(hasil);
  }, [play, simpan, tabId, batalFlip]);

  const w = kontrolWaktu(match?.w ?? setup.w), b = kontrolWaktu(match?.b ?? setup.b);
  const jamW = useClock(w.base, w.inc, (side) => { if (phaseRef.current === "playing") selesai(timeoutResult(gameRef.current.chess, side)); });
  const jamB = useClock(b.base, b.inc, (side) => { if (phaseRef.current === "playing") selesai(timeoutResult(gameRef.current.chess, side)); });
  jamRef.current = { w: jamW, b: jamB };

  const replay = game.replay;
  useLayoutEffect(() => {
    if (pulih.current) return;
    pulih.current = true;
    if (sesi?.match && !riwayatJam.current.length) riwayatJam.current = [jamAwal(sesi.match)];
    if (sesi?.moves.length) replay(sesi.moves, sesi.fen);
  }, [replay, sesi]);

  useEffect(() => {
    if (phase !== "playing" || !match) return;
    const side = game.turn, jam = jamRef.current;
    if (sesi?.match?.id === match.id && sesi.clock && jamPulih.current !== match.id) {
      jamPulih.current = match.id;
      for (const warna of ["w", "b"]) if (jam[warna]?.enabled) jam[warna].restore(sesi.clock, warna);
    }
    jam[lawan(side)]?.start(null);
    jam[side]?.start(side);
  }, [phase, match, game.turn, sesi]);

  useEffect(() => {
    if (phase !== "playing" || !match || match.autoFlip === false || match.w.type !== "human" || match.b.type !== "human") return;
    const { aktif: luncur, durasi } = luncuranRef.current;
    if (luncur && durasi) {
      flipFen.current = game.liveFen;
      // WAAPI melaporkan selesai setelah frame terakhir; fallback untuk papan tanpa animasi.
      flipTimer.current = setTimeout(() => { flipTimer.current = null; flipFen.current = null; setOrientasi(game.turn); }, durasi + 50);
      return batalFlip;
    }
    setOrientasi(game.turn);
  }, [phase, match, game.liveFen, game.turn, batalFlip]);

  useEffect(() => { if (game.over && phase === "playing") selesai(game.over); }, [game.over, phase, selesai]);
  useLayoutEffect(() => {
    const lapisan = akar.current?.closest?.("[data-layar]");
    if (lapisan) lapisan.scrollTop = 0;
  }, [phase]);

  const simpanLive = useCallback(() => {
    const m = matchRef.current;
    if (phaseRef.current === "finished") return;
    const g = gameRef.current;
    simpanSesiMain(tabId, { phase: phaseRef.current, setup, match: m, fen: g.startFen, moves: g.sans, orientation: orientasi, clock: { w: jamRef.current.w?.left("w") ?? 0, b: jamRef.current.b?.left("b") ?? 0 }, clocks: riwayatJam.current.slice(0, g.sans.length + 1) });
  }, [tabId, setup, orientasi]);
  useEffect(() => { simpanLive(); }, [simpanLive, game.liveFen, phase]);
  useEffect(() => {
    window.addEventListener("pagehide", simpanLive);
    const vis = () => { if (document.visibilityState === "hidden") simpanLive(); };
    document.addEventListener("visibilitychange", vis);
    return () => { window.removeEventListener("pagehide", simpanLive); document.removeEventListener("visibilitychange", vis); simpanLive(); };
  }, [simpanLive]);

  useEffect(() => {
    mounted.current = true;
    const engines = mesinRef;
    const hitungan = generasi;
    return () => { mounted.current = false; hitungan.current++; for (const e of Object.values(engines.current)) e?.tamat?.(); };
  }, []);

  useEffect(() => {
    if (phase !== "playing" || !match || match[game.turn].type !== "engine" || game.over) { setBerpikir(false); return; }
    const side = game.turn, fen = game.liveFen, g = gameRef.current, p = match[side];
    const token = ++generasi.current;
    let hidup = true;
    setBerpikir(true); setGalat(false);
    async function cari() {
      try {
        let uci = null;
        if (match.openingBook && g.startFen === FEN_AWAL) {
          try { const garis = await muatGarisPembukaan(); uci = langkahBuku(garis, g.moves.map((m) => m.lan)); } catch (galat) { console.error("[main-catur] buku pembukaan lokal gagal dimuat; pencarian engine dipakai", galat); }
        }
        if (!hidup || token !== generasi.current || phaseRef.current !== "playing") return;
        if (!uci && p.engine === MAIA) {
          const hasil = await ambilMesinMaia().cariLangkah(fen, { ambilTeratas: true });
          uci = hasil.uci;
        } else if (!uci) {
          let e = mesinRef.current[side];
          if (!e || e.url !== cariEngine(p.engine).url) { e?.tamat?.(); e = new EngineCatur({ url: cariEngine(p.engine).url, hash: p.hash, threads: p.threads }); mesinRef.current[side] = e; }
          await e.mulai();
          if (!hidup || token !== generasi.current) return;
          const waktu = jamRef.current[side]?.enabled ? jamRef.current[side].left(side) : undefined;
          const hasil = await e.cari({ fen, ...opsiPencarian(p, waktu) });
          uci = hasil.uci;
        }
        if (!hidup || token !== generasi.current || phaseRef.current !== "playing" || gameRef.current.liveFen !== fen) return;
        if (!uci || !gameRef.current.push(uci)) { setGalat(true); setBerpikir(false); return; }
        jamRef.current[side]?.press(side); jamRef.current[side]?.start(null); catatJam();
        setBerpikir(false);
      } catch (galat) {
        if (hidup && token === generasi.current && phaseRef.current === "playing") {
          console.error("[main-catur] langkah engine gagal", galat);
          setGalat(true); setBerpikir(false);
        }
      }
    }
    void cari();
    return () => { hidup = false; };
    // The position and retry identify a turn; clocks and board browsing must not restart a search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, match?.id, game.liveFen, game.turn, retry]);

  useEffect(() => {
    let hidup = true;
    latestOpening(game.fens.slice(0, game.ply + 1)).then((o) => { if (hidup) setOpening(o?.name ?? ""); }).catch((galat) => {
      if (hidup) {
        console.error("[main-catur] nama pembukaan gagal dimuat; label dikosongkan", galat);
        setOpening("");
      }
    });
    return () => { hidup = false; };
  }, [game.ply, game.fens]);

  const goto = game.goto, ply = game.ply;
  useEffect(() => {
    if (!aktif) return undefined;
    const tekan = (e) => {
      if (e.defaultPrevented || e.target?.closest?.("input, textarea, select, [contenteditable=true], [data-petak], [role=tablist]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") { e.preventDefault(); setHidden((v) => !v); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); goto(ply - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); goto(ply + 1); }
      if (e.shiftKey && e.key === "ArrowUp") { e.preventDefault(); goto(0); }
      if (e.shiftKey && e.key === "ArrowDown") { e.preventDefault(); goto(gameRef.current.sans.length); }
      if (e.key.toLowerCase() === "f") { e.preventDefault(); batalFlip(); setOrientasi((v) => v === "w" ? "b" : "w"); }
    };
    document.addEventListener("keydown", tekan);
    return () => document.removeEventListener("keydown", tekan);
  }, [aktif, goto, ply, batalFlip]);

  function mulai() {
    if (editor && !terapkanEditor()) return;
    const m = { id: idPartai(), date: Date.now(), ...pemainPartai(setup), openingBook: setup.openingBook, autoFlip: setup.autoFlip };
    generasi.current++; endRef.current = null; matchRef.current = m; phaseRef.current = "playing";
    riwayatJam.current = [jamAwal(m)]; jamPulih.current = null; batalFlip(); setPlySeret(null);
    setEnd(null); setMatch(m); setPhase("playing"); setGalat(false); setSimpanGalat(false); setOrientasi(orientasiAwal(m, game.startFen));
    jamW.reset(); jamB.reset();
    play("start");
  }
  function baru() {
    generasi.current++; endRef.current = null; matchRef.current = null; phaseRef.current = "setup";
    batalFlip(); setPlySeret(null);
    setMatch(null); setEnd(null); setPhase("setup"); setGalat(false); setSimpanGalat(false); setBerpikir(false); setOpening(""); setOrientasi("w"); setEditor(null); setResetTanda((v) => v + 1);
    for (const e of Object.values(mesinRef.current)) e?.tamat?.();
    mesinRef.current = { w: null, b: null }; riwayatJam.current = []; jamPulih.current = null;
    jamW.stop(); jamB.stop(); game.reset(FEN_AWAL);
  }
  function catatJam() {
    const ply = gameRef.current.chess.history().length;
    riwayatJam.current[ply] = { w: jamRef.current.w?.left("w") ?? 0, b: jamRef.current.b?.left("b") ?? 0 };
    riwayatJam.current.length = ply + 1;
  }
  function jalan(intent, animasi, fen) {
    const g = gameRef.current, m = matchRef.current;
    if (!aktif || phaseRef.current !== "playing" || !m || endRef.current || !g.atLive) return false;
    const side = g.chess.turn();
    if (m[side].type !== "human" || (fen && g.chess.fen() !== fen)) return false;
    const ply = g.chess.history().length + 1;
    if (!g.move(intent.from, intent.to, intent.promotion)) return false;
    setPlySeret(animasi === false ? ply : null);
    jamRef.current[side]?.press(side); jamRef.current[side]?.start(null); catatJam();
    return true;
  }
  function takeback() {
    const jumlah = jumlahTakeback(match, game.turn, game.sans.length);
    if (phase !== "playing" || !jumlah || endRef.current) return;
    const target = game.sans.length - jumlah;
    const giliran = game.fens[target].split(" ")[1];
    const tersimpan = riwayatJam.current[target];
    generasi.current++;
    for (const e of Object.values(mesinRef.current)) e?.setop?.();
    for (let i = target; i < game.sans.length; i++) {
      const side = game.moves[i]?.color;
      if (side && !tersimpan) jamRef.current[side]?.unpress(side);
    }
    riwayatJam.current.length = target + 1;
    game.undo(jumlah);
    for (const side of ["w", "b"]) {
      const jam = jamRef.current[side];
      if (tersimpan && jam?.enabled) jam.restore(tersimpan, side);
      if (jam?.enabled) jam.start(side === giliran ? side : null);
    }
    setBerpikir(false); setGalat(false);
  }
  function bukaEditor() {
    if (editor) { setEditor(null); return; }
    const fen = game.startFen || FEN_AWAL;
    setEditor({ draft: bacaDraft(fen), teks: fen, bidak: null, galat: false });
  }
  function editorDraft(draft) { setEditor((e) => e && ({ ...e, draft, teks: fenDraft(draft), galat: false })); }
  function editorTeks(teks) { setEditor((e) => e && ({ ...e, teks, draft: bacaDraft(teks) ?? e.draft, galat: false })); }
  function editorPilih(bidak) { setEditor((e) => e && ({ ...e, bidak: e.bidak === bidak ? null : bidak })); }
  function editorPetak(dari, ke, bidak) { setEditor((e) => { if (!e) return e; const draft = ubahPetak(e.draft, dari, ke, bidak); return { ...e, draft, teks: fenDraft(draft), galat: false }; }); }
  function editorLetak(petak, bidak) { editorPetak(null, petak, bidak); }
  function editorPindah(dari, ke) { editorPetak(dari, ke); }
  function terapkanEditor() {
    if (!editor || !fenValid(editor.teks)) { setEditor((e) => e && ({ ...e, galat: true })); return false; }
    game.reset(editor.teks.trim().replace(/\s+/g, " "));
    setEditor(null);
    return true;
  }
  function pgn() { return partaiPgn(game.startFen, game.sans, match ?? setup, end, MESIN); }
  const tema = config?.boardTheme?.[0] ?? 0;
  const orientasiVisual = orientasiEfektif(config?.boardOrientation?.[0], orientasi);
  async function screenshot() {
    try {
      const gambar = await gambarPapan({ fen: game.fen, orientasi: orientasiVisual, tema, setBidak: config?.pieceSet?.[0] ?? "cburnett" });
      const terunduh = await unduhKanvas(gambar, "main-catur.png");
      if (!terunduh) console.error("[main-catur] tangkapan papan gagal diunduh");
    } catch (galat) {
      console.error("[main-catur] tangkapan papan gagal dibuat", galat);
    }
  }
  const flip = () => { batalFlip(); setOrientasi((v) => v === "w" ? "b" : "w"); };
  const clear = () => setResetTanda((v) => v + 1);
  const analisa = () => onAnalisa?.(pgn());
  const board = editor ? fenDraft(editor.draft) : game.fen || FEN_AWAL;
  const active = phase === "playing" && game.atLive && match?.[game.turn]?.type === "human" && !end;
  const waktu = (side) => match && kontrolWaktu(match[side]).base ? (side === "w" ? jamW.time.w : jamB.time.b) : undefined;
  const bisaTakeback = phase === "playing" && !!manusiaTunggal(match);
  return <div ref={akar} className="main-catur main-catur--main" data-uji="main-catur" data-phase={phase}>
    <h1 className="main-catur__sr">{terjemah("analisa.papan.kartu.main.judul")}</h1>
    <div className="main-catur__layout">
      <PapanMain aktif={aktif} papanRef={papanRef} fen={board} game={game} setup={setup} match={match} phase={phase} orientasi={orientasi} boardOrientation={config?.boardOrientation?.[0]} editor={editor} editorLetak={editorLetak} editorPindah={editorPindah} terkunci={!aktif || (!active && !editor)} onLangkah={jalan} animasiLangkah={animasiLangkah} onAnimasiSelesai={animasiSelesai} waktu={waktu} berpikir={berpikir} end={end} resetTanda={resetTanda} engines={MESIN} t={t} terjemah={terjemah} />
      <div className="main-catur__samping">
        {phase === "setup" ? <SetupPanel setup={setup} engines={MESIN} ubah={(warna, perubahan) => setSetup((s) => ubahPemain(s, warna, perubahan))} tukar={() => setSetup(tukarWarna)} samaWaktu={(aktif) => setSetup((s) => samakanWaktu(s, aktif))} buku={(aktif) => setSetup((s) => ({ ...s, openingBook: aktif }))} autoFlip={(aktif) => setSetup((s) => ({ ...s, autoFlip: aktif }))} mulai={mulai} t={t} /> : <MatchPanel match={match} end={end} berpikir={berpikir} galat={galat} cobaLagi={() => setRetry((n) => n + 1)} menyerah={() => selesai(hasilAkhir(match, game.turn))} baru={baru} analisa={analisa} t={t} />}
        {simpanGalat ? <span className="main-catur__galat" role="alert">{t("saveFailed")}</span> : null}
        <NotationPanel phase={phase} end={end} moves={game.sans} startFen={game.startFen} ply={game.ply} goto={game.goto} opening={opening} flip={flip} hidden={hidden} setHidden={setHidden} screenshot={screenshot} save={() => unduhTeks(pgn(), "main-catur.pgn")} share={() => { void salinTeks(pgn()); }} editor={editor} bukaEditor={bukaEditor} editorTeks={editorTeks} editorDraft={editorDraft} editorPilih={editorPilih} editorLetak={editorLetak} editorTerapkan={terapkanEditor} editorReset={() => editorDraft(bacaDraft(FEN_AWAL))} editorKosong={() => editorDraft(bacaDraft(FEN_KOSONG))} setBidak={config?.pieceSet?.[0] ?? "cburnett"} papanRef={papanRef} takeback={bisaTakeback ? takeback : null} takebackDisabled={!jumlahTakeback(match, game.turn, game.sans.length)} analyze={analisa} clear={clear} t={t} />
      </div>
    </div>
  </div>;
}

export default function MainCatur({ aktif = true, tabId, onAnalisa }) {
  const config = useContext(ConfigContext);
  return <GameSoundProvider aktif={aktif} haptics={config?.haptics?.[0] ?? true}><IsiMain aktif={aktif} tabId={tabId} onAnalisa={onAnalisa} /></GameSoundProvider>;
}
