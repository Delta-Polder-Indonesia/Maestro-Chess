import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { ChevronDown, List, Share2, X } from "lucide-react";
import { NAG_LANJUTAN, NAG_TAMBAHAN, NAG_UTAMA, toggleNag } from "../../logika/anotasi.js";

/** Controlled annotation view; step data, expansion state, textarea ref and
 * editing handlers retain their existing owners across tab changes. */
export default function PanelAnotasi({
  posisi, nagAktif, bisaAnotasi, nagTambahan, setNagTambahan,
  ubah, sisip, buangFormat, refKomentar, label, gaya,
}) {
  const { tombol, kartu } = gaya;
  return (
    <div className="flex h-full min-h-[260px] flex-col gap-2.5 overflow-y-auto p-3">
      <div className="grid grid-cols-6 gap-1.5">
        {NAG_UTAMA.map(([simbol, warna, kunci]) => {
          const aktif = nagAktif === simbol;
          return (
            <TooltipLabel stabil label={bisaAnotasi ? label(kunci) : label("belumLangkah")} key={simbol}><button
              type="button"
              onClick={() => ubah({ nag: toggleNag(nagAktif, simbol) })}
              disabled={!bisaAnotasi}
              aria-pressed={aktif}
              aria-label={label(kunci)}
              className={`h-[28px] rounded border font-bold text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                aktif
                  ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker"
                  : `border-border bg-backgroundBoxBox hover:bg-backgroundBoxBoxHover ${warna}`
              }`}
            >
              {simbol}
            </button></TooltipLabel>
          );
        })}
      </div>
      <div className="flex justify-center">
        <TooltipLabel stabil label={label("nagTambahan")}><button
          type="button"
          onClick={() => setNagTambahan((v) => !v)}
          aria-expanded={nagTambahan}
          aria-label={label("nagTambahan")}
          className="rounded p-0.5 text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground"
        >
          <ChevronDown size={14} className={nagTambahan ? "rotate-180 transition-transform" : "transition-transform"} />
        </button></TooltipLabel>
      </div>
      {nagTambahan && (
        <div className="flex flex-col gap-1.5" data-uji="nag-lanjutan">
          <div className="grid grid-cols-6 gap-1.5">
            {NAG_TAMBAHAN.map((simbol) => (
              <TooltipLabel stabil label={bisaAnotasi ? `${label("anotasi")} ${simbol}` : label("belumLangkah")} key={simbol}><button
                type="button"
                onClick={() => ubah({ nag: toggleNag(nagAktif, simbol) })}
                disabled={!bisaAnotasi}
                aria-pressed={nagAktif === simbol}
                aria-label={`${label("anotasi")} ${simbol}`}
                className={`${tombol} h-[26px] px-0 text-[11.5px] ${
                  nagAktif === simbol ? "border-backgroundBoxBoxHighlighted text-foreground" : ""
                }`}
              >
                {simbol}
              </button></TooltipLabel>
            ))}
          </div>
          <div className="grid grid-cols-6 gap-1.5" role="group" aria-label={label("nagLanjutan")}>
            {NAG_LANJUTAN.map((simbol) => (
              <TooltipLabel stabil label={bisaAnotasi ? `${label("nagLanjutan")} ${simbol}` : label("belumLangkah")} key={simbol}><button
                type="button"
                onClick={() => ubah({ nag: toggleNag(nagAktif, simbol) })}
                disabled={!bisaAnotasi}
                aria-pressed={nagAktif === simbol}
                aria-label={`${label("nagLanjutan")} ${simbol}`}
                className={`${tombol} h-[26px] px-0 text-[11.5px] ${
                  nagAktif === simbol ? "border-backgroundBoxBoxHighlighted text-foreground" : ""
                }`}
              >
                {simbol}
              </button></TooltipLabel>
            ))}
          </div>
        </div>
      )}
      <div className={`${kartu} flex flex-1 flex-col`}>
        <div className="flex flex-wrap items-center gap-1 border-b border-border p-1.5">
          <div className="flex overflow-hidden rounded border border-border">
            <TooltipLabel stabil label={label("tebal")}><button type="button" onClick={() => sisip("**")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center text-[11px] font-bold text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("tebal")}>B</button></TooltipLabel>
            <TooltipLabel stabil label={label("miring")}><button type="button" onClick={() => sisip("*")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] italic text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("miring")}>I</button></TooltipLabel>
            <TooltipLabel stabil label={label("garisBawah")}><button type="button" onClick={() => sisip("<u>", "</u>")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] text-foreground underline hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("garisBawah")}>U</button></TooltipLabel>
            <TooltipLabel stabil label={label("coret")}><button type="button" onClick={() => sisip("~~")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] text-foreground line-through hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("coret")}>S</button></TooltipLabel>
            <TooltipLabel stabil label={label("hapusFormat")}><button type="button" onClick={buangFormat} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("hapusFormat")}>Tx</button></TooltipLabel>
          </div>
          <div className="flex overflow-hidden rounded border border-border">
            {["H1", "H2", "H3", "H4"].map((h, i) => (
              <button key={h} type="button" onClick={() => sisip(`${"#".repeat(i + 1)} `, "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[10px] font-semibold text-foreground first:border-l-0 hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={h}>{h}</button>
            ))}
          </div>
          <div className="flex overflow-hidden rounded border border-border">
            <TooltipLabel stabil label={label("kutipan")}><button type="button" onClick={() => sisip("> ", "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center text-[12px] text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("kutipan")}>❝</button></TooltipLabel>
            <TooltipLabel stabil label={label("pemisah")}><button type="button" onClick={() => sisip("\n---\n")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[12px] text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("pemisah")}>—</button></TooltipLabel>
            <TooltipLabel stabil label={label("daftarPoin")}><button type="button" onClick={() => sisip("- ", "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("daftarPoin")}><List size={12} /></button></TooltipLabel>
            <TooltipLabel stabil label={label("daftarNomor")}><button type="button" onClick={() => sisip("1. ", "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[10px] font-semibold text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("daftarNomor")}>1.</button></TooltipLabel>
          </div>
          <div className="flex overflow-hidden rounded border border-border">
            <TooltipLabel stabil label={label("tautan")}><button type="button" onClick={() => sisip("[", "](https://)")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("tautan")}><Share2 size={12} /></button></TooltipLabel>
            <TooltipLabel stabil label={label("lepasTautan")}><button type="button" onClick={() => buangFormat(true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("lepasTautan")}><X size={12} /></button></TooltipLabel>
          </div>
        </div>
        <textarea
          ref={refKomentar}
          value={posisi?.komentar ?? ""}
          onChange={(e) => ubah({ komentar: e.target.value })}
          disabled={!bisaAnotasi}
          className="min-h-[140px] flex-1 resize-none bg-transparent p-3 text-[13px] text-foreground placeholder:text-foregroundGrey focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          placeholder={bisaAnotasi ? label("tulisKomentar") : label("petunjuk")}
          aria-label={label("tulisKomentar")}
          data-uji="komentar-langkah"
        />
      </div>
    </div>
  );
}
