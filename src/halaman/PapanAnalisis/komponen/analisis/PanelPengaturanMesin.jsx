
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
          <button
            key={o.nilai}
            type="button"
            disabled={nonaktif}
            aria-pressed={aktif}
            title={o.judul}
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
          </button>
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
      {/* Pilih mode pencarian — gaya select dengan border aksen */}
      <label className="relative flex w-full items-center sm:w-[46%]">
        <select
          value={opsiMode}
          onChange={(event) => gantiModeCari(event.target.value)}
          disabled={!ubahOpsi}
          aria-label={t("analisa.pengaturan.modeCari")}
          title={!ubahOpsi ? unavailable : undefined}
          className="h-8 w-full cursor-pointer appearance-none rounded-[4px] border border-backgroundBoxBoxHighlighted bg-backgroundBoxDarker pl-2 pr-7 text-[11px] text-foreground outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="kedalaman">{t("analisa.pengaturan.modeKedalaman")}</option>
          <option value="waktu">{t("analisa.pengaturan.modeWaktu")}</option>
          <option value="node">{t("analisa.pengaturan.modeNode")}</option>
        </select>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-2 size-3 text-foregroundGrey" aria-hidden="true">
          <polyline points="7 15 12 20 17 15" />
          <polyline points="7 9 12 4 17 9" />
        </svg>
      </label>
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
