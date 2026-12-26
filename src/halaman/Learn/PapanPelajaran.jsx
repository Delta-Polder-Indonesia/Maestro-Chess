import { useContext, useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { PieceSVG } from "../../components/svg/index.js";
import { ConfigContext, boardThemes } from "../../modul/sesi/preferensi.js";
import { orientasiEfektif } from "../../modul/papan/geometri.js";
import { useBahasaPelajaran } from "./usePelajaran.js";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const PROMOSI = ["q", "r", "b", "n"];

function Bidak({ kode, set }) {
  const putih = kode === kode.toUpperCase();
  return (
    <PieceSVG
      piece={kode.toLowerCase()}
      color={putih ? "w" : "b"}
      size="100%"
      set={set}
      className="pointer-events-none h-full w-full [&>svg]:h-full [&>svg]:w-full [&>img]:h-full [&>img]:w-full"
    />
  );
}

function petakDariPapan(game, orientasi) {
  const ranks = orientasi === "b" ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = orientasi === "b" ? [...FILES].reverse() : FILES;
  return ranks.flatMap((rank, rowIndex) => files.map((file, columnIndex) => {
    const square = `${file}${rank}`;
    return { square, piece: game.get(square), rowIndex, columnIndex };
  }));
}

/** Papan klik-untuk-jalan milik Learn; aturan tetap diverifikasi oleh chess.js. */
export default function PapanPelajaran({
  fen,
  orientasi = "w",
  onLangkah,
  onMove,
  terkunci = false,
  petunjuk = null,
  kesalahan = null,
  sorotBenar = null,
  langkahAkhir = null,
  t: tProp,
  bahasa,
  aktif = true,
  preview = false,
}) {
  const config = useContext(ConfigContext);
  const bahasaHook = useBahasaPelajaran(bahasa);
  const t = tProp ?? bahasaHook.t;
  const [terpilih, setTerpilih] = useState(null);
  const [promosi, setPromosi] = useState(null);
  const setBidak = config?.pieceSet?.[0] ?? "cburnett";
  const tema = boardThemes[config?.boardTheme?.[0] ?? 0] ?? boardThemes[0];
  const autoPromote = config?.autoPromote?.[0] ?? false;
  const coordinates = config?.coordinates?.[0] ?? "edge";
  const showLegalMoves = config?.showLegalMoves?.[0] ?? true;
  const moveHighlight = config?.moveHighlight?.[0] ?? true;
  // `auto` tetap mengikuti giliran/langkah pelajaran. Pilihan global hanya
  // mengubah geometri visual; FEN dan sesi pelajaran tidak ikut dibalik.
  const orientasiVisual = orientasiEfektif(config?.boardOrientation?.[0], orientasi);

  const game = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return null;
    }
  }, [fen]);

  useEffect(() => {
    setTerpilih(null);
    setPromosi(null);
  }, [fen, terkunci, aktif]);

  const sasaran = useMemo(() => {
    if (!game || !terpilih || terkunci) return [];
    try {
      return game.moves({ square: terpilih, verbose: true });
    } catch {
      return [];
    }
  }, [game, terpilih, terkunci]);

  if (!game) {
    return <div role="alert" className="border border-border bg-backgroundBox p-4 text-sm text-foregroundGrey">{t("learn.invalidFen")}</div>;
  }

  const petak = petakDariPapan(game, orientasiVisual);
  const kirim = (from, to, promotion) => {
    if (!aktif || terkunci) return;
    setTerpilih(null);
    setPromosi(null);
    if (onLangkah) onLangkah({ from, to, ...(promotion ? { promotion } : {}) });
    else onMove?.(from, to, promotion);
  };

  const pilih = (square) => {
    if (!aktif || terkunci || promosi) return;
    if (terpilih) {
      const move = sasaran.find((item) => item.to === square);
      if (move) {
        if (move.promotion) {
          if (autoPromote) kirim(terpilih, square, "q");
          else setPromosi({ from: terpilih, to: square });
        } else {
          kirim(terpilih, square);
        }
        return;
      }
    }
    const piece = game.get(square);
    setTerpilih(piece && piece.color === game.turn() ? square : null);
  };

  const labelPetak = (square, piece) => {
    if (!piece) return t("learn.petakKosong", { petak: square });
    const type = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" }[piece.type];
    return t("learn.petakBidak", {
      petak: square,
      bidak: t(`common.piece.${type}`),
      warna: t(piece.color === "w" ? "common.white" : "common.black"),
    });
  };

  return (
    <div className="relative mx-auto w-full max-w-[560px]" data-uji="papan-pelajaran" data-fen={fen} data-orientasi={orientasiVisual}>
      <div
        role="grid"
        aria-label={t("learn.papan")}
        aria-rowcount={8}
        aria-colcount={8}
        className="grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden border border-border bg-backgroundBox"
      >
        {petak.map(({ square, piece, rowIndex, columnIndex }) => {
          const selected = terpilih === square;
          const isHint = petunjuk?.from === square || petunjuk?.to === square;
          const isWrong = kesalahan?.from === square || kesalahan?.to === square;
          const isRight = sorotBenar?.from === square || sorotBenar?.to === square;
          const isLast = langkahAkhir?.from === square || langkahAkhir?.to === square;
          const legal = sasaran.some((move) => move.to === square);
          const light = (rowIndex + columnIndex) % 2 === 0;
          const Petak = preview ? "div" : "button";
          let backgroundColor = light ? tema.white : tema.black;
          if (isLast && moveHighlight) backgroundColor = "rgba(205, 210, 106, 0.48)";
          if (isHint) backgroundColor = "rgba(0, 150, 80, 0.42)";
          if (isRight) backgroundColor = "rgba(0, 150, 80, 0.52)";
          if (selected) backgroundColor = tema.highlight;
          if (isWrong) backgroundColor = "rgba(216, 60, 60, 0.58)";
          return (
            <Petak
              key={square}
              type={preview ? undefined : "button"}
              role="gridcell"
              data-petak={square}
              data-uji={`petak-${square}`}
              data-pilihan={selected ? "true" : undefined}
              data-petunjuk={isHint ? "true" : undefined}
              data-sorot-benar={isRight ? "true" : undefined}
              data-kesalahan={isWrong ? "true" : undefined}
              data-langkah-akhir={moveHighlight && isLast ? "true" : undefined}
              data-legal={showLegalMoves && legal ? "true" : undefined}
              aria-label={labelPetak(square, piece)}
              aria-selected={selected || undefined}
              disabled={preview ? undefined : terkunci || !aktif || Boolean(promosi)}
              onClick={preview ? undefined : () => pilih(square)}
              className="relative flex aspect-square min-w-0 items-center justify-center border-0 p-0 outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-backgroundBoxBoxHighlighted disabled:cursor-default"
              style={{ backgroundColor, touchAction: "manipulation" }}
            >
              {piece ? (
                <span className="pointer-events-none absolute inset-[7%] z-10">
                  <Bidak kode={piece.color === "w" ? piece.type.toUpperCase() : piece.type} set={setBidak} />
                </span>
              ) : null}
              {showLegalMoves && legal && !piece ? <span aria-hidden="true" className="pointer-events-none absolute z-20 h-[22%] w-[22%] rounded-full bg-black/25" /> : null}
              {showLegalMoves && legal && piece ? <span aria-hidden="true" className="pointer-events-none absolute inset-[5%] z-20 rounded-full border-4 border-black/25" /> : null}
              {coordinates === "all" || (coordinates === "edge" && rowIndex === 7) ? <span data-koordinat="file" aria-hidden="true" className="pointer-events-none absolute bottom-0.5 right-1 z-30 text-[9px] font-semibold text-black/60">{square[0]}</span> : null}
              {coordinates === "all" || (coordinates === "edge" && columnIndex === 0) ? <span data-koordinat="rank" aria-hidden="true" className="pointer-events-none absolute left-1 top-0.5 z-30 text-[9px] font-semibold text-black/60">{square[1]}</span> : null}
            </Petak>
          );
        })}
      </div>
      {promosi ? (
        <div className="absolute inset-0 z-40 grid place-items-center bg-black/35 p-4" role="dialog" aria-modal="true" aria-label={t("common.promotion")}>
          <div className="w-full max-w-[330px] border border-border bg-backgroundBox p-4 shadow-none">
            <p className="mb-3 text-sm font-semibold text-foreground">{t("common.promotion")}</p>
            <div className="grid grid-cols-4 gap-2">
              {PROMOSI.map((type) => (
                <button
                  key={type}
                  type="button"
                  data-uji={`promosi-${type}`}
                  aria-label={t(`common.piece.${{ q: "queen", r: "rook", b: "bishop", n: "knight" }[type]}`)}
                  onClick={() => kirim(promosi.from, promosi.to, type)}
                  className="flex aspect-square items-center justify-center border border-border bg-backgroundBoxBox p-2 hover:bg-backgroundBoxBoxHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted"
                >
                  <span className="h-full w-full"><Bidak kode={promosi.from && game.get(promosi.from)?.color === "b" ? type : type.toUpperCase()} set={setBidak} /></span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setPromosi(null)} className="mt-3 w-full border border-border px-3 py-2 text-sm text-foreground hover:bg-backgroundBoxBoxHover">
              {t("common.cancel")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
