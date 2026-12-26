import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useKartuPemain } from "@/modul/profil/index.js";
import { mainkanSuara, SUARA } from "../../lib/suara.js";
import Board from "../Analisa/komponen/game/board.jsx";
import Name from "../Analisa/komponen/game/name.jsx";
import Clock from "../Analisa/komponen/game/komponen/Clock.jsx";
import Evaluation from "../Analisa/komponen/game/komponen/Evaluation.jsx";
import { getCapturedPieces } from "../Analisa/komponen/game/util/getCapturedPieces.js";
import { formatTime, hitungUkuranPapan } from "../Analisa/komponen/game/util/papanLaporan.js";
import { cukupRuangSejajar } from "../Analisa/komponen/useUkuranArea.js";
import { navTop } from "../Analisa/konstanta.js";
import { formatSquare } from "../Analisa/mesin/engine.js";
import { cornerPercent } from "../../modul/papan/geometry.ts";
import { orientasiEfektif } from "../../modul/papan/index.js";
import { RatingSVG } from "../../components/svg/index.js";
import { WARNA_PANAH, WARNA_PETAK, warnaDariPeristiwa } from "../TekaTeki/papan/geometriPapan.js";
import { namaPemain } from "./domain.js";

const NOOP = () => {};
const KOSONG = Object.freeze([]);
const GARIS_KOSONG = Object.freeze({ moveNumber: -1, moves: KOSONG });
const UKURAN_AWAL = { boardSize: 360, gameHeight: 468, gap: 10, sejajar: true, navDiAtas: false, marginRight: 0, evalWidth: 36 };

function useUkuranPapanMain(areaRef, aktif) {
  const [ukuran, setUkuran] = useState(UKURAN_AWAL);
  useLayoutEffect(() => {
    const area = areaRef.current;
    const root = area?.closest?.(".main-catur");
    const layer = root?.closest?.("[data-layar]") ?? root?.parentElement;
    if (!area || !root || !layer || typeof window === "undefined") return undefined;
    let bingkai = null;
    function ukur() {
      const lebar = layer.clientWidth || root.clientWidth;
      const tinggi = layer.clientHeight || root.clientHeight;
      if (!lebar || !tinggi) return;
      const navDiAtas = window.innerWidth < navTop;
      const sejajar = !navDiAtas && cukupRuangSejajar(lebar, tinggi);
      const status = sejajar ? 44 : 28;
      const dasar = hitungUkuranPapan({ lebar, tinggi, componentHeight: sejajar ? tinggi - 16 : tinggi, statusBarHeight: status, sejajar, navDiAtas });
      let boardSize = dasar.boardSize;
      let marginRight = 0;
      const evalWidth = navDiAtas ? boardSize : sejajar ? 36 : 28;
      if (window.innerWidth > 900) {
        const areaRect = area.getBoundingClientRect();
        const rootRect = root.getBoundingClientRect();
        const layerRect = layer.getBoundingClientRect();
        const jarakPanel = parseFloat(getComputedStyle(area.parentElement).columnGap) || 16;
        const panelKiri = areaRect.right + jarakPanel;
        const ruang = panelKiri - rootRect.left;
        const maksimal = Math.max(0, Math.floor((ruang - 10 - evalWidth - dasar.gap) / 8) * 8);
        boardSize = Math.min(boardSize, maksimal);
        if (sejajar) {
          // Report: padding 12, menu papan 17 + gap 16, panel maksimum 600.
          const frame = boardSize + evalWidth + dasar.gap;
          const sisa = lebar - 24 - (frame + 17 + 16 + 16 + 600);
          const kiri = layerRect.left + 12 + Math.max(0, sisa / 2);
          marginRight = areaRect.right - frame - kiri;
        }
      }
      const gameHeight = navDiAtas ? boardSize : boardSize + status * 2 + dasar.gap * 2;
      const berikut = { boardSize, gameHeight, gap: dasar.gap, sejajar, navDiAtas, marginRight, evalWidth: navDiAtas ? boardSize : evalWidth };
      setUkuran((lama) => Object.keys(berikut).every((k) => lama[k] === berikut[k]) ? lama : berikut);
    }
    function jadwalkan() {
      if (typeof window.requestAnimationFrame !== "function") { ukur(); return; }
      if (bingkai !== null) return;
      bingkai = window.requestAnimationFrame(() => { bingkai = null; ukur(); });
    }
    ukur();
    window.addEventListener("resize", jadwalkan);
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(jadwalkan) : null;
    if (observer) { observer.observe(layer); observer.observe(area); }
    return () => {
      window.removeEventListener("resize", jadwalkan);
      if (bingkai !== null) window.cancelAnimationFrame?.(bingkai);
      observer?.disconnect();
    };
  }, [areaRef, aktif]);
  return ukuran;
}

function gerakan(langkah) {
  return langkah ? [formatSquare(langkah.from), formatSquare(langkah.to)] : KOSONG;
}
function rokade(langkah) {
  return langkah?.flags?.includes("k") ? "k" : langkah?.flags?.includes("q") ? "q" : undefined;
}
function samaPanah(a, b) {
  return a[0].col === b[0].col && a[0].row === b[0].row && a[1].col === b[1].col && a[1].row === b[1].row;
}
function gayaTanda(event) {
  const warna = warnaDariPeristiwa(event);
  return { petak: { color: WARNA_PETAK[warna], opacity: 1 }, panah: { color: WARNA_PANAH[warna], opacity: 1 } };
}
function langkahIlegal() { mainkanSuara(SUARA.ilegal); }
function panahBantuan(panah) {
  const titik = (petak) => ({ col: petak.charCodeAt(0) - 97, row: 8 - Number(petak[1]) });
  return Object.assign([titik(panah.from), titik(panah.to)], { gaya: { color: panah.color, opacity: panah.opacity ?? 0.8 } });
}

function Pemain({ side, pemain, engines, kartu, captured, material, waktu, active, thinking, t, terjemah, size }) {
  const value = waktu(side);
  const low = value != null && value < 20000;
  const detik = value == null ? null : low ? value / 1000 : Math.ceil(value / 1000);
  return <div data-uji={`main-pemain-${side}`} style={{ width: size }} className="flex flex-row justify-between">
    <Name white={side === "w"} captured={captured} materialAdvantage={material} avatar={kartu?.avatar} title={kartu?.title} flag={kartu?.flag} status={thinking ? t("thinking") : null}>{namaPemain(pemain[side], engines)}</Name>
    <Clock white={side === "w"} colorMoving={active ? side : undefined} low={low} data-clock={side} data-running={active || undefined}>{formatTime(detik, terjemah, { tenths: low })}</Clock>
  </div>;
}

export default function PapanMain({ aktif, papanRef, fen, game, setup, match, phase, orientasi, boardOrientation, editor, editorLetak, editorPindah, terkunci, onLangkah, animasiLangkah, onAnimasiSelesai, waktu, berpikir, end, resetTanda, engines, t, terjemah, panah = KOSONG, lencana, kartuPemain, evaluasi }) {
  const orientasiAlami = orientasi === "b" ? "b" : "w";
  const orientasiVisual = orientasiEfektif(boardOrientation, orientasiAlami);
  const areaRef = useRef(null);
  const ukuran = useUkuranPapanMain(areaRef, aktif);
  const [drag, setDrag] = useState({ is: false, id: "" });
  const [arrows, setArrows] = useState(KOSONG);
  const [material, setMaterial] = useState(0);
  const onLangkahRef = useRef(onLangkah);
  onLangkahRef.current = onLangkah;
  const analyzeMove = useCallback((fen, intent, _sacrifice, _evaluasi, animasi) => onLangkahRef.current?.(intent, animasi, fen), []);
  const cleanArrows = useCallback(() => setArrows((lama) => lama.length ? KOSONG : lama), []);
  const pushArrow = useCallback((panah) => {
    setArrows((lama) => {
      const index = lama.findIndex((item) => samaPanah(item, panah));
      if (index < 0) return [...lama, panah];
      const satuPetak = panah[0].col === panah[1].col && panah[0].row === panah[1].row;
      if (satuPetak && lama[index].gaya?.color !== panah.gaya?.color) return lama.map((item, i) => i === index ? panah : item);
      return lama.filter((_, i) => i !== index);
    });
  }, []);
  useLayoutEffect(() => { cleanArrows(); }, [resetTanda, cleanArrows]);

  const pemain = match ?? setup;
  const nama = (side) => pemain[side].type === "human" ? namaPemain(pemain[side], engines) : "";
  const namaW = nama("w"), namaB = nama("b");
  const profilW = useKartuPemain(namaW, phase !== "setup" && !!namaW && namaW !== "Player" && !/\s/.test(namaW));
  const profilB = useKartuPemain(namaB, phase !== "setup" && !!namaB && namaB !== "Player" && !/\s/.test(namaB));
  const captured = useMemo(() => getCapturedPieces(game.moves.slice(0, game.ply).map((m) => ({ color: m.color, capture: m.captured })), game.ply - 1, GARIS_KOSONG), [game.moves, game.ply]);
  const langkah = game.moves[game.ply - 1];
  const berikut = game.moves[game.ply];
  const move = useMemo(() => editor ? KOSONG : gerakan(langkah), [editor, langkah]);
  const nextMove = useMemo(() => gerakan(berikut), [berikut]);
  const top = orientasiVisual === "w" ? "b" : "w";
  const putihBergilir = fen?.split(" ")[1] !== "b";
  const nilai = useMemo(() => {
    if (evaluasi === undefined) return ["cp", String(material * 100)];
    if (!evaluasi) return ["cp", "0"];
    const tanda = putihBergilir ? 1 : -1;
    return evaluasi.mate !== undefined ? ["mate", String(evaluasi.mate * tanda)] : ["cp", String((evaluasi.cp ?? 0) * tanda)];
  }, [evaluasi, material, putihBergilir]);
  const editorPapan = editor ? { bidak: editor.bidak, petak: editor.draft.petak, onLetak: editorLetak, onPindah: editorPindah } : null;
  const tanda = useMemo(() => panah.length ? [...arrows, ...panah.filter((p) => p.from && p.to).map(panahBantuan)] : arrows, [arrows, panah]);
  const posisiLencana = lencana?.square ? cornerPercent(lencana.square, orientasiVisual, 1.5) : null;
  const baris = (side) => <Pemain side={side} pemain={pemain} engines={engines} kartu={kartuPemain?.[side] ?? (side === "w" ? profilW : profilB)} captured={captured[side === "w" ? "black" : "white"]} material={material} waktu={waktu} active={phase === "playing" && game.turn === side} thinking={berpikir && game.turn === side} t={t} terjemah={terjemah} size={ukuran.boardSize} />;

  return <section ref={areaRef} className="main-catur__papan group/papan" aria-label={t("board")} data-panel-sejajar={ukuran.sejajar}>
    <div className="main-catur__board-frame" style={{ gap: ukuran.gap, width: ukuran.navDiAtas ? ukuran.boardSize : ukuran.boardSize + ukuran.evalWidth + ukuran.gap, marginRight: ukuran.marginRight }}>
      <div className="flex navTop:flex-row flex-col items-center" style={{ [ukuran.navDiAtas ? "width" : "height"]: ukuran.gameHeight }}>
        <Evaluation size={ukuran.boardSize} navTop={ukuran.navDiAtas} white={orientasiVisual === "w"} advantage={nilai} whiteMoving={evaluasi === undefined || putihBergilir} />
      </div>
      <div className="main-catur__kolom-papan flex h-full flex-col justify-start" style={{ gap: ukuran.gap }}>
        {baris(top)}
        <div ref={papanRef} className="main-catur__board" data-orientation={orientasiVisual} style={{ width: ukuran.boardSize, height: ukuran.boardSize }}>
          <Board t={terjemah} fen={fen} nextFen={berikut?.after} boardSize={ukuran.boardSize} white={orientasiAlami === "w"} orientasiVisual={orientasiVisual} move={move} nextMove={nextMove} forward animation={!editor && (animasiLangkah ?? game.slide)} onAnimasiSelesai={onAnimasiSelesai} gameEnded={!!end && game.atLive} result={end?.result} capture={langkah?.captured} nextCapture={berikut?.captured} castle={rokade(langkah)} nextCastle={rokade(berikut)} sanLangkah={langkah?.san} sanLangkahBerikut={berikut?.san} setAnimation={NOOP} setPlaying={NOOP} setMaterialAdvantage={setMaterial} drag={drag} setDrag={setDrag} arrows={tanda} pushArrow={pushArrow} cleanArrows={cleanArrows} analyzeMove={analyzeMove} analyzingMove={false} terkunci={terkunci} editor={editorPapan} dataPetak warnaTanda={gayaTanda} onLangkahIlegal={langkahIlegal} suaraAktif={false} />
          {posisiLencana ? <RatingSVG rating={lencana.quality} size={Math.max(14, Math.round(ukuran.boardSize / 8 / 2.4))} className="pointer-events-none absolute z-[80]" style={{ ...posisiLencana, transform: "translate(-50%, -50%)" }} /> : null}
        </div>
        {baris(orientasiVisual)}
      </div>
    </div>
  </section>;
}
