import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { useEffect, useRef, useState } from "react";

/** Compact metadata keeps placeholders visual only, never writes them to PGN. */
function MetadataInline({ nilai = "", placeholder, label, onUbah, rata = "text-center", pilihan }) {
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState("");
  const input = useRef(null);
  const tombol = useRef(null);
  const selesai = useRef(false);
  const pulihkanFokus = useRef(false);
  useEffect(() => {
    if (edit) { input.current?.focus(); input.current?.select?.(); }
    else if (pulihkanFokus.current) { pulihkanFokus.current = false; tombol.current?.focus(); }
  }, [edit]);
  function akhiri(simpan, fokus = false, nilaiBaru = draft) {
    if (selesai.current) return;
    selesai.current = true;
    pulihkanFokus.current = fokus;
    if (simpan) onUbah(nilaiBaru.trim());
    setEdit(false);
  }
  const kelas = `min-w-0 max-w-full rounded px-1 py-0.5 text-[11px] leading-4 ${rata}`;
  if (edit) {
    const props = {
      ref: input, value: draft, "aria-label": label,
      className: `${kelas} w-full border border-backgroundBoxBoxHighlighted bg-backgroundBoxDarker text-foreground outline-none focus-visible:ring-1 focus-visible:ring-backgroundBoxBoxHighlighted`,
      onBlur: () => akhiri(true),
      onKeyDown: (event) => {
        if (event.nativeEvent?.isComposing) return;
        if (event.key === "Enter" || event.key === "Escape") {
          event.preventDefault(); event.stopPropagation();
          akhiri(event.key === "Enter", true);
        }
      },
    };
    return pilihan ? (
      <select {...props} onChange={(e) => akhiri(true, true, e.target.value)}>
        {pilihan.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
    ) : <input {...props} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} />;
  }
  const teks = !nilai || nilai === "?" ? placeholder : nilai;
  return (
    <TooltipLabel stabil label={`${label}: ${teks}`}><button ref={tombol} type="button" aria-label={label}
      className={`${kelas} truncate border border-transparent text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground focus-visible:outline focus-visible:outline-1 focus-visible:outline-backgroundBoxBoxHighlighted`}
      onClick={() => { selesai.current = false; setDraft(pilihan ? (pilihan.includes(nilai) ? nilai : "*") : nilai === "?" ? "" : nilai); setEdit(true); }}>
      {teks}
    </button></TooltipLabel>
  );
}

export default function MetadataPartai({ headers, onHeaders, label }) {
  const field = (key, placeholder, rata = "text-center", pilihan) => (
    <MetadataInline nilai={headers[key] ?? ""} placeholder={placeholder} label={label(`info${key}`)} rata={rata} pilihan={pilihan}
      onUbah={(value) => onHeaders?.({ ...headers, [key]: value })} />
  );
  return (
    <div className="flex shrink-0 flex-col gap-1 px-1 pt-0.5 text-xs" data-uji="metadata-partai">
      <div className="grid grid-cols-3 items-center gap-1">
        <span className="text-left text-[11px] font-semibold uppercase tracking-wider text-foreground">{label("putih")}</span>
        <div className="flex min-w-0 items-center justify-center gap-1">
          {field("Event", label("eventTidakDiketahui"))}
          {field("Round", `${label("infoRound")} ?`)}
        </div>
        <span className="text-right text-[11px] font-semibold uppercase tracking-wider text-foreground">{label("hitam")}</span>
      </div>
      <div className="grid grid-cols-3 items-center gap-1">
        <div className="flex min-w-0 justify-start">{field("White", label("tidakDiketahui"), "text-left")}</div>
        <div className="flex min-w-0 items-center justify-center gap-1">
          {field("Site", label("situsTidakDiketahui"))}
          {field("Date", "????.??.??")}
        </div>
        <div className="flex min-w-0 justify-end">{field("Black", label("tidakDiketahui"), "text-right")}</div>
      </div>
      <div className="grid grid-cols-3 items-center gap-1">
        <div className="flex min-w-0 justify-start">{field("WhiteElo", label("tidakDiketahuiElo"), "text-left")}</div>
        <div className="flex min-w-0 justify-center">{field("Result", "*", "text-center", ["*", "1-0", "0-1", "1/2-1/2"])}</div>
        <div className="flex min-w-0 justify-end">{field("BlackElo", label("tidakDiketahuiElo"), "text-right")}</div>
      </div>
    </div>
  );
}
