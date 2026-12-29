import { Download } from "lucide-react";
import { IkonSilangKecil, IkonVideoSorotan } from "../../../../components/svg/index.js";

const LUBANG_FILM = Array.from({ length: 36 }, (_, indeks) => indeks);

function StripFilm({ bawah = false }) {
  return <div
    className={`relative z-[3] flex h-4 shrink-0 items-center gap-2 overflow-hidden bg-[#101010] px-2 ${bawah ? "border-t border-[#232323]" : "border-b border-[#232323]"}`}
    aria-hidden="true"
    data-uji={bawah ? "film-strip-bawah" : "film-strip-atas"}
  >
    {LUBANG_FILM.map((indeks) => <span
      key={indeks}
      className="h-2 w-2 shrink-0 rounded-[2px] border border-[#1c1c1c] bg-[#050505]"
      data-uji="lubang-film"
    />)}
  </div>;
}

/**
 * Presentasi banner setelah ekspor selesai. Komponen ini tidak membuat Blob:
 * PanelVideo menyerahkan hasil ekspor dan callback unduhan yang sudah ada.
 */
export default function VideoSorotanBanner({
  onUnduh,
  onTutup,
  namaBerkas = "",
  format = "",
  label = (kunci) => kunci,
}) {
  const formatTampil = String(format ?? "").toUpperCase();
  return <div className="relative w-full">
    <button
      type="button"
      className="absolute -right-1 -top-1 z-20 flex size-8 items-center justify-center rounded-full border border-[#333333] bg-[#111111] text-[#e5e5e5] shadow-lg transition-all hover:border-[#555555] hover:bg-[#1c1c1c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#81b64c] active:scale-95"
      onClick={onTutup}
      aria-label={label("tutup")}
      data-uji="tutup-banner-video"
    >
      <IkonSilangKecil className="size-4" />
    </button>

    <div className="relative overflow-hidden border border-[#2b2b2b] bg-[#0a0a0a] shadow-2xl shadow-black/40">
      <IkonVideoSorotan
        variant="watermark"
        className="pointer-events-none absolute right-10 top-4 z-[1] size-16 opacity-[0.06]"
      />
      <StripFilm />

      <div className="relative z-[2] flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-[#222222] bg-[#0e0e0e] px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-1.5 shrink-0 rounded-full bg-[#81b64c] shadow-[0_0_8px_#81b64c]" aria-hidden="true" />
            <p className="truncate text-[13px] font-medium tracking-wide text-[#e5e5e5]">{label("videoSorotan")}</p>
          </div>
          {formatTampil && <span className="shrink-0 rounded-sm border border-[#2f3b24] bg-[#1d2b10] px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#a5d66f]">{formatTampil}</span>}
        </div>

        <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
          <div className="h-28 w-full shrink-0 overflow-hidden border border-[#2f2f2f] bg-[#121212] sm:h-auto sm:min-h-[92px] sm:w-[34.5%]">
            <IkonVideoSorotan className="block h-full w-full" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <p className="text-[14px] font-medium leading-snug text-[#e0e0e0]">{label("videoSorotanSiap")}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 max-w-full break-all font-mono text-[10px] text-[#8f8f8f]" data-uji="nama-berkas-video">
                {namaBerkas}
              </p>
              <button
                type="button"
                className="flex h-10 shrink-0 items-center justify-center gap-2 border border-[#6fa13e] bg-[#81b64c] px-4 text-sm font-bold text-[#11180b] shadow-[0_4px_16px_rgba(129,182,76,0.2)] transition-all hover:bg-[#95cf5a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d7f7b5] active:scale-[0.97]"
                onClick={onUnduh}
                data-uji="unduh-banner-video"
              >
                <Download size={16} aria-hidden="true" />
                <span>{label("unduh")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <StripFilm bawah />
    </div>
  </div>;
}
