/**
 * Pratinjau partai (setara GamePreview En Croissant): papan posisi di kiri
 * (viewOnly, tanpa koordinat, putih di bawah), di kanan daftar langkah
 * (notasi) di atas kendali pertama/sebelumnya/berikutnya/akhir di bawah —
 * tinggi kolom kanan mengikuti papan. Roda tikus di papan = maju/mundur
 * satu langkah (perilaku GamePreview). Bidak mengikuti preferensi
 * Pengaturan (`ConfigContext.pieceSet`) lewat <ChessPiece>.
 */
import { useContext, useMemo } from "react";
import { Chess } from "chess.js";
import { ConfigContext } from "../../../modul/sesi/preferensi.js";
import { ChessPiece } from "../../../components/chess/ChessPiece.jsx";

/** Posisi awal diambil dari chess.js (pola LatihanRepertoar/useRepertoarSumber). */
const FEN_AWAL = new Chess().fen();
import {
  IkonAkhirPartai,
  IkonAwalPartai,
  IkonLangkahMaju,
  IkonLangkahMundur,
} from "../../../components/svg/index.js";

/** Susun daftar baris notasi: [{nomor, putih, hitam}]. */
function barisNotasi(langkah) {
  const baris = [];
  for (let i = 0; i < langkah.length; i += 2) {
    baris.push({ nomor: i / 2 + 1, putih: langkah[i], hitam: langkah[i + 1] ?? null });
  }
  return baris;
}

/**
 * @param {object} p
 * @param {Function} p.t
 * @param {string} p.blok PGN satu partai (boleh tanpa langkah)
 * @param {number} p.indeks indeks posisi (0 = awal)
 * @param {Function} p.onPilihIndeks (indeks) — anak meng-clamp ke rentang
 */
export default function PratinjauPartai({ t, blok, indeks, onPilihIndeks }) {
  const config = useContext(ConfigContext);
  const setBidak = config?.pieceSet?.[0] ?? "cburnett";

  // Satu blok = satu partai: loadPgn (pola repo, lihat mesin/engine.js)
  // lalu history() sebagai daftar SAN untuk notasi + replay FEN.
  const langkah = useMemo(() => {
    try {
      const pemuat = new Chess();
      pemuat.loadPgn(blok ?? "", { strict: false });
      return pemuat.history();
    } catch {
      return [];
    }
  }, [blok]);
  const fens = useMemo(() => {
    const daftar = [FEN_AWAL];
    if (langkah.length === 0) return daftar;
    const catur = new Chess();
    for (const san of langkah) {
      try {
        catur.move(san);
        daftar.push(catur.fen());
      } catch {
        break; // SAN rusak berhenti di posisi terakhir yang sah
      }
    }
    return daftar;
  }, [langkah]);

  const aman = Math.max(0, Math.min(indeks, fens.length - 1));
  const baris = barisNotasi(langkah);
  const fenAktif = fens[aman] ?? FEN_AWAL;
  const papanBaris = fenAktif.split(" ")[0].split("/");
  const kotak = [];
  papanBaris.forEach((barisPapan, r) => {
    let f = 0;
    for (const ch of barisPapan) {
      if (/\d/.test(ch)) {
        for (let k = 0; k < Number(ch); k += 1) {
          kotak.push({ r, f, bidak: null });
          f += 1;
        }
      } else {
        kotak.push({ r, f, bidak: ch });
        f += 1;
      }
    }
  });

  const ke = (indeksBaru) => onPilihIndeks(Math.max(0, Math.min(indeksBaru, fens.length - 1)));
  const tombol = (dataUji, label, ikon, nonaktif, aksi) => (
    <button
      type="button"
      data-uji={dataUji}
      aria-label={label}
      title={label}
      disabled={nonaktif}
      onClick={() => aksi()}
      className="flex h-7 w-7 items-center justify-center rounded-borderRoundness text-foregroundGrey hover:bg-backgroundBoxHover disabled:cursor-not-allowed disabled:opacity-30"
    >
      {ikon}
    </button>
  );

  return (
    <div className="flex min-h-0 flex-1 gap-2 overflow-hidden">
      <div
        className="flex h-full min-h-0 items-center justify-center"
        onWheel={(peristiwa) => {
          ke(peristiwa.deltaY > 0 ? aman + 1 : aman - 1);
        }}
        data-uji="berkas-pratinjau"
      >
        <div
          role="img"
          aria-label={fenAktif}
          className="grid aspect-square h-full grid-cols-8 overflow-hidden rounded-borderRoundness border border-border"
        >
          {kotak.map(({ r, f, bidak }) => (
            <div
              key={`${r}-${f}`}
              className={`relative ${(r + f) % 2 === 0 ? "bg-whiteBoard" : "bg-blackBoard"}`}
            >
              {bidak ? (
                <ChessPiece
                  piece={bidak}
                  set={setBidak}
                  className="absolute inset-[6%]"
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <div className="flex h-full w-[46%] max-w-56 shrink-0 flex-col gap-1 overflow-hidden">
        <ol className="min-h-0 flex-1 overflow-y-auto rounded-borderRoundness border border-border bg-backgroundBox p-1" data-uji="berkas-notasi">
          {baris.map((barisNotasiSekarang) => (
            <li key={barisNotasiSekarang.nomor} className="flex gap-1 text-sm">
              <span className="w-6 shrink-0 text-right text-foregroundGrey">
                {barisNotasiSekarang.nomor}.
              </span>
              <button
                type="button"
                onClick={() => ke(barisNotasiSekarang.nomor * 2 - 1)}
                className={`flex-1 rounded px-1 text-left ${
                  aman === barisNotasiSekarang.nomor * 2 - 1
                    ? "bg-backgroundBoxHover text-foregroundHighlighted"
                    : "hover:bg-backgroundBoxHover/60"
                }`}
              >
                {barisNotasiSekarang.putih}
              </button>
              {barisNotasiSekarang.hitam ? (
                <button
                  type="button"
                  onClick={() => ke(barisNotasiSekarang.nomor * 2)}
                  className={`flex-1 rounded px-1 text-left ${
                    aman === barisNotasiSekarang.nomor * 2
                      ? "bg-backgroundBoxHover text-foregroundHighlighted"
                      : "hover:bg-backgroundBoxHover/60"
                  }`}
                >
                  {barisNotasiSekarang.hitam}
                </button>
              ) : (
                <span className="flex-1" />
              )}
            </li>
          ))}
        </ol>
        <div className="flex shrink-0 items-center justify-between gap-1">
          {tombol(
            "berkas-nav-awal",
            t("berkas.kendali.awal"),
            <IkonAwalPartai className="h-4 w-4" />,
            aman <= 0,
            () => ke(0),
          )}
          {tombol(
            "berkas-nav-mundur",
            t("berkas.kendali.mundur"),
            <IkonLangkahMundur className="h-4 w-4" />,
            aman <= 0,
            () => ke(aman - 1),
          )}
          {tombol(
            "berkas-nav-maju",
            t("berkas.kendali.maju"),
            <IkonLangkahMaju className="h-4 w-4" />,
            aman >= fens.length - 1,
            () => ke(aman + 1),
          )}
          {tombol(
            "berkas-nav-akhir",
            t("berkas.kendali.akhir"),
            <IkonAkhirPartai className="h-4 w-4" />,
            aman >= fens.length - 1,
            () => ke(fens.length - 1),
          )}
        </div>
      </div>
    </div>
  );
}
