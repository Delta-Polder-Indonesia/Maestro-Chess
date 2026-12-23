import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { Copy, X } from "lucide-react";
import { PieceSVG } from "../../../../components/svg/index.js";
import { PilihRingkas } from "../../../../components/ui/index.js";

/** Controlled view: canonical history, UI state, refs and handlers stay in the parents. */
export default function PanelEditorPosisi({
  editor,
  label,
  onTeksEditor,
  salinDenganPesan,
  onResetEditor,
  onMulaiDariEditor,
  onDraftEditor,
  onTutupEditor,
  rokade,
  seretPalet,
  abaikanKlikPalet,
  onJatuhBidakEditor,
  onPilihBidakEditor,
  setBidak,
  gaya,
}) {
  const { input, ikon, tombol } = gaya;
  return (
    <section className="shrink-0 rounded border border-border bg-backgroundBox p-3" aria-label={label("editPosisi")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <strong className="text-[13px] font-bold tracking-wide text-foreground">FEN</strong>
          <div className="relative flex items-center">
            <input
              value={editor.teks}
              onChange={(e) => onTeksEditor(e.target.value)}
              aria-invalid={editor.galat || undefined}
              aria-label="FEN"
              className={`${input} h-[30px] w-full py-0 pr-8 font-mono text-[11.5px]`}
            />
            <TooltipLabel stabil label={label("salinFen")}><button
              type="button"
              className={`${ikon} absolute right-1 h-6 w-6`}
              onClick={() => salinDenganPesan(editor.teks)}
              aria-label={label("salinFen")}
            >
              <Copy size={14} />
            </button></TooltipLabel>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={`${tombol} h-[30px]`} onClick={() => onMulaiDariEditor()}>{label("mulai")}</button>
            <button type="button" className={`${tombol} h-[30px]`} onClick={() => onResetEditor(true)}>{label("kosong")}</button>
            <PilihRingkas
              ariaLabel={label("giliran")}
              lebar="min-w-0 flex-1"
              nilai={editor.draft.giliran}
              pilihan={[{ id: "w", label: label("giliranPutih") }, { id: "b", label: label("giliranHitam") }]}
              onChange={(giliran) => onDraftEditor({ ...editor.draft, giliran, ep: "-" })}
            />
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <TooltipLabel stabil label={label("tutupEditor")}><button
            type="button"
            className={ikon}
            onClick={onTutupEditor}
            aria-label={label("tutupEditor")}
          >
            <X size={16} />
          </button></TooltipLabel>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            <span className="font-semibold text-foreground">{label("putih")}</span>
            <span className="font-semibold text-foreground">{label("hitam")}</span>
            {[
              ["K", "O-O"],
              ["k", "O-O"],
              ["Q", "O-O-O"],
              ["q", "O-O-O"],
            ].map(([v, teks]) => (
              <label key={v} className="flex items-center gap-1.5">
                <input type="checkbox" checked={rokade.includes(v)} onChange={(e) => { const hak = new Set(rokade === "-" ? [] : rokade); if (e.target.checked) hak.add(v); else hak.delete(v); onDraftEditor({ ...editor.draft, rokade: [..."KQkq"].filter((x) => hak.has(x)).join("") || "-" }); }} className="accent-backgroundBoxBoxHighlighted" />
                <span>{teks}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 rounded border border-border bg-backgroundBoxDarker p-1.5">
        <div className="grid grid-cols-6 gap-1.5">
          {["P", "N", "B", "R", "Q", "K", "p", "n", "b", "r", "q", "k"].map((v) => (
            <button key={v} type="button" className={`${tombol} h-[35px] px-0 text-2xl ${editor.bidak === v ? "ring-2 ring-inset ring-backgroundBoxBoxHighlighted" : ""}`} aria-label={`${label(v === v.toUpperCase() ? "putih" : "hitam")} ${label(`bidak_${v.toLowerCase()}`)}`} aria-pressed={editor.bidak === v} style={{ touchAction: "none" }}
              onPointerDown={(e) => { if (e.button !== 0) return; seretPalet.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
              onPointerUp={(e) => { const awal = seretPalet.current; seretPalet.current = null; if (!awal || Math.hypot(e.clientX - awal.x, e.clientY - awal.y) < 5) return; abaikanKlikPalet.current = true; setTimeout(() => { abaikanKlikPalet.current = false; }, 0); onJatuhBidakEditor(v, e.clientX, e.clientY); }}
              onPointerCancel={() => { seretPalet.current = null; }}
              onClick={() => { if (abaikanKlikPalet.current) { abaikanKlikPalet.current = false; return; } onPilihBidakEditor(v); }}>
              <PieceSVG piece={v.toLowerCase()} color={v === v.toUpperCase() ? "w" : "b"} set={setBidak} size="28px" className="pointer-events-none" />
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-[11px] text-foregroundGrey" role="status">{editor.galat ? label("fenTidakValid") : label("petunjukEditor")}</p>
    </section>
  );
}
