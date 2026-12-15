import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { PilihRingkas } from "../../../../components/ui/index.js";

/*
 * Segmented control ala konsol engine referensi (Number of lines / Number of
 * threads): sel aktif terisi aksen, sel lain muted; sel terkunci pudar dan
 * tidak bisa difokus. `pilihan`: [{ nilai, teks, nonaktif?, judul? }].
 */
function SegKonsol({ nilai, pilihan, onPilih, aria }) {
  return (
    <div role="group" aria-label={aria} className="grid w-[46%] min-w-0 shrink-0 overflow-hidden rounded-[4px] border border-border bg-backgroundBoxDarker p-[2px] text-[11px] font-semibold" style={{ gridTemplateColumns: `repeat(${pilihan.length}, minmax(0, 1fr))` }}>
      {pilihan.map((o) => {
        const aktif = o.nilai === nilai;
        const nonaktif = Boolean(o.nonaktif);
        return (
          <TooltipLabel stabil label={o.judul} key={o.nilai}><button
            type="button"
            disabled={nonaktif}
            aria-pressed={aktif}
            onClick={() => { if (!nonaktif) onPilih?.(o.nilai); }}
            className={`rounded-[3px] border-r border-border px-1 py-1 text-center transition-colors last:border-r-0 ${
              aktif
                ? "bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker"
                : nonaktif
                  ? "cursor-not-allowed text-foregroundMuted opacity-40"
                  : "text-foregroundMuted hover:text-foreground"
            }`}
          >
            {o.teks}
          </button></TooltipLabel>
        );
      })}
    </div>
  );
}
/** Controlled view; state and engine/report lifecycles remain in the existing owners. */
export default function PanelPengaturanMesin({
  opsiMode, gantiModeCari, ubahOpsi, t, unavailable, label, linesAktif, HASH_MIN, HASH_MAKS, hashGeser, setHashGeser, terapkanHash, persenHash
}) {
  return (
    <div className="flex shrink-0 flex-col gap-3.5 rounded-[6px] border border-borderKartu bg-backgroundKartuIsi p-3" data-uji="pengaturan-mesin-panel">
      <header className="border-b border-borderKartu pb-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-foregroundGrey">{label("pengaturanEngine")}</h3>
      </header>
      {/* Mode pencarian menggunakan dropdown bersama, seperti pengaturan lain. */}
      <TooltipLabel stabil label={!ubahOpsi ? unavailable : undefined}><fieldset
        disabled={!ubahOpsi}
        className="min-w-0 w-full border-0 p-0 text-left disabled:cursor-not-allowed disabled:opacity-50 sm:w-[46%]"
      >
        <PilihRingkas
          ariaLabel={t("analisa.pengaturan.modeCari")}
          lebar="w-full"
          nilai={opsiMode}
          pilihan={[
            { id: "kedalaman", label: t("analisa.pengaturan.modeKedalaman") },
            { id: "waktu", label: t("analisa.pengaturan.modeWaktu") },
            { id: "node", label: t("analisa.pengaturan.modeNode") },
          ]}
          onChange={(nilai) => { if (ubahOpsi) gantiModeCari(nilai); }}
        />
      </fieldset></TooltipLabel>
      {/* Number of lines */}
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 text-[12px] font-semibold leading-4 text-foregroundMuted">{label("baris")}</span>
        <SegKonsol
          nilai={linesAktif}
          aria={label("baris")}
          onPilih={(n) => ubahOpsi?.({ multiPv: n })}
          pilihan={[1, 2, 3, 4, 5].map((n) => ({ nilai: n, teks: String(n), nonaktif: !ubahOpsi }))}
        />
      </div>
      {/* Number of threads — build ini single-thread, terkunci 1 */}
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 text-[12px] font-semibold leading-4 text-foregroundMuted">{label("utas")}</span>
        <SegKonsol
          nilai={1}
          aria={label("utas")}
          pilihan={[
            { nilai: 1, teks: "1", nonaktif: true, judul: t("analisa.papanAnalisis.utasTerkunci") },
            { nilai: 2, teks: "2", nonaktif: true, judul: t("analisa.papanAnalisis.utasTerkunci") },
          ]}
        />
      </div>
      {/* Size of Hash — slider; commit ke engine saat lepas */}
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 text-[12px] font-semibold leading-4 text-foregroundMuted">{label("hash")}</span>
        <div className="flex w-[55%] min-w-0 shrink-0 items-center gap-2">
          <input
            type="range"
            min={HASH_MIN}
            max={HASH_MAKS}
            step={16}
            value={hashGeser}
            disabled={!ubahOpsi}
            aria-label={label("hash")}
            onChange={(event) => setHashGeser(Number(event.target.value))}
            onPointerUp={terapkanHash}
            onKeyUp={terapkanHash}
            onBlur={terapkanHash}
            className="hash-slider"
            style={{ "--isi-hash": `${persenHash}%` }}
          />
          <span className="w-7 shrink-0 text-right font-mono text-[11px] text-foregroundGrey tabular-nums">{hashGeser}</span>
        </div>
      </div>
    </div>
  );
}
