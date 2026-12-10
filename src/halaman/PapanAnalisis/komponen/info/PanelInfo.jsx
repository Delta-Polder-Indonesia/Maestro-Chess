import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { Copy } from "lucide-react";
import MetadataPartai from "./MetadataPartai.jsx";

/** Controlled Info view. Game data and draft/export state stay with their
 * existing owners, so leaving this tab does not reset drafts or filters.
 * Shared styling comes from PanelAnalisis; no duplicated style constants.
 */
export default function PanelInfo({
  headers, onHeaders, label, fenAktual, jumlahLangkah,
  fenDraftInfo, setFenDraftInfo, pgnDraftInfo, setPgnDraftInfo, pgnInfo,
  opsiPgn, setOpsiPgn, galatInfo, terapkanInfo, salinDenganPesan, gaya,
}) {
  const { input, tombol, ikon } = gaya;
  return (
    <div className="flex h-full min-h-[260px] flex-col gap-3 overflow-y-auto p-3">
      <MetadataPartai headers={headers} onHeaders={onHeaders} label={label} />
      <label className="flex flex-col gap-1 text-xs text-foregroundGrey">FEN
        <input aria-label="FEN" className={`${input} w-full font-mono`} value={fenDraftInfo} onChange={(e) => setFenDraftInfo(e.target.value)} />
      </label>
      <div className="flex gap-2">
        <button type="button" className={tombol} disabled={fenDraftInfo === fenAktual} onClick={() => terapkanInfo("fen")}>{label("perbarui")}</button>
        <button type="button" className={ikon} onClick={() => salinDenganPesan(fenDraftInfo)} aria-label={label("salinFen")}><Copy size={14} /></button>
      </div>
      {galatInfo && <p role="alert" className="text-xs text-foreground">{galatInfo}</p>}
      <div className="flex flex-1 flex-col gap-2">
        <h3 className="text-[13px] font-bold text-foreground">PGN</h3>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {["komentar", "glif", "markupTambahan"].map((kunci) => (
            <label key={kunci} className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={opsiPgn[kunci]}
                onChange={(e) => setOpsiPgn((kini) => ({ ...kini, [kunci]: e.target.checked }))}
                className="accent-backgroundBoxBoxHighlighted"
              />
              <span className="text-foreground">{label(kunci)}</span>
            </label>
          ))}
        </div>
        <div className="relative flex-1">
          <TooltipLabel stabil label={label("salinPgn")}><button
            type="button"
            className={`${ikon} absolute right-2 top-2 h-7 w-7`}
            onClick={() => salinDenganPesan(pgnDraftInfo)}
            aria-label={label("salinPgn")}
          >
            <Copy size={14} />
          </button></TooltipLabel>
          <textarea aria-label="PGN" className={`${input} min-h-[160px] w-full resize-y whitespace-pre-wrap pr-10 font-mono text-xs`} value={pgnDraftInfo} onChange={(e) => setPgnDraftInfo(e.target.value)} />
          <button type="button" className={tombol} disabled={pgnDraftInfo === pgnInfo} onClick={() => terapkanInfo("pgn")}>{label("perbarui")}</button>
          <p className="mt-2 text-xs text-foregroundGrey">{label("totalLangkah")}: {jumlahLangkah} · {label("kedalamanMaks")}: {jumlahLangkah}</p>
          <p className="text-xs text-foregroundGrey">{label("infoJalurTunggal")}</p>
        </div>
      </div>
    </div>
  );
}
