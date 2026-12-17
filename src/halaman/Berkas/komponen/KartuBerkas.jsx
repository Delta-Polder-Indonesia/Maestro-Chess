/**
 * Kartu detail berkas terpilih (setara FileCard En Croissant):
 * nama tengah (tanpa ".pgn") + lencana jenis, baris ikon Buka (ZoomCheck)
 * dan Ubah metadata (Pencil) dengan label "N Games" di tengah, lalu
 * pemilih partai (flex-1) dan pratinjau papan (55% tinggi kartu).
 */
import { useMemo } from "react";
import {
  blokPartai,
  jumlahPartai,
  judulPartai,
  namaTanpaEkstensi,
} from "../logika/pohonBerkas.js";
import { pecahMultiPgn } from "../../../lib/pgnRingan.js";
import DaftarPartai from "./DaftarPartai.jsx";
import PratinjauPartai from "./PratinjauPartai.jsx";
import {
  IkonPensil,
  IkonPeriksa,
} from "../../../components/svg/index.js";
import { TooltipLabel } from "../../../components/ui/tooltip.jsx";

/**
 * @param {object} p
 * @param {Function} p.t
 * @param {object} p.entri entri berkas terpilih
 * @param {Function} p.onBuka () → buka blok aktif ke papan analisis
 * @param {Function} p.onEdit () → modal ubah metadata
 * @param {number} p.indeksPartai indeks partai aktif
 * @param {Function} p.onPilihPartai (idx) → pindah pratinjau
 */
export default function KartuBerkas({
  t,
  entri,
  onBuka,
  onEdit,
  indeksPartai,
  onPilihPartai,
}) {
  const jumlah = jumlahPartai(entri.pgn ?? "");
  const judul = useMemo(
    () =>
      pecahMultiPgn(entri.pgn ?? "").map(
        (blok) => judulPartai(blok) || t("berkas.partaiTanpaJudul"),
      ),
    [entri.pgn, t],
  );
  const aman = jumlah > 0 ? Math.max(0, Math.min(indeksPartai, jumlah - 1)) : 0;
  const blok = jumlah > 0 ? blokPartai(entri.pgn ?? "", aman) : "";
  const namaTampil = namaTanpaEkstensi(entri.nama);

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 overflow-y-auto lg:overflow-hidden">
      <div className="flex shrink-0 flex-col items-center gap-1.5">
        <h2 className="break-words text-center text-xl font-bold text-foreground">
          {namaTampil}
        </h2>
        <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-foregroundGrey">
          {t(`berkas.jenis.${entri.metadata?.type ?? "other"}`)}
        </span>
      </div>
      <div className="shrink-0 border-t border-border" />

      <div className="flex shrink-0 items-center gap-1 px-1">
        <TooltipLabel label={t("berkas.buka")}>
          <button
            type="button"
            data-uji="berkas-buka"
            onClick={() => onBuka(blok)}
            disabled={jumlah === 0}
            aria-label={t("berkas.buka")}
            className="flex h-7 w-7 items-center justify-center rounded-borderRoundness text-foreground hover:bg-backgroundBoxHover disabled:cursor-not-allowed disabled:opacity-30"
          >
            <IkonPeriksa className="h-4 w-4" />
          </button>
        </TooltipLabel>
        <TooltipLabel label={t("berkas.edit")}>
          <button
            type="button"
            data-uji="berkas-edit"
            onClick={onEdit}
            aria-label={t("berkas.edit")}
            className="flex h-7 w-7 items-center justify-center rounded-borderRoundness text-foreground hover:bg-backgroundBoxHover"
          >
            <IkonPensil className="h-4 w-4" />
          </button>
        </TooltipLabel>
        <p className="min-w-0 flex-1 text-center text-sm text-foregroundGrey">
          {jumlah} {t("berkas.gamesLabel")}
        </p>
        <span className="w-14" aria-hidden="true" />
      </div>

      {jumlah > 0 ? (
        <>
          <div className="flex h-32 min-h-0 shrink-0 flex-col lg:h-auto lg:min-h-0 lg:flex-1">
            <div className="shrink-0 border-t border-border" />
            <DaftarPartai judul={judul} aktif={aman} onPilih={onPilihPartai} />
          </div>
          <div className="h-56 shrink-0 lg:h-[55%]">
            <PratinjauPartai t={t} blok={blok} indeks={aman} onPilihIndeks={onPilihPartai} />
          </div>
        </>
      ) : null}
    </div>
  );
}
