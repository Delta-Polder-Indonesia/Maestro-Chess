// UI ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia.
import { useTeksSumber } from "./teksSumber.js";
import { INTERVAL_MATANG_MS } from "./repertoarLogika.js";
export function SimpulPohon({ simpul, sekarang, onPilihGaris }) {
  const { t } = useTeksSumber();
  const kartuDue = simpul.kartu.some((kartu) => Number(kartu.dueAt) <= sekarang);
  const semuaMatang =
    simpul.kartu.length > 0 &&
    simpul.kartu.every((kartu) => Number(kartu.intervalMs) >= INTERVAL_MATANG_MS);

  return (
    <li
      aria-label={`${simpul.nomor}${simpul.warna === "w" ? "." : "…"} ${simpul.san}`}
      className="flex flex-col gap-1"
    >
      <button
        type="button"
        onClick={() => onPilihGaris(simpul.garisIds[0])}
        title={t("papan.repertoarPohonKembali")}
        className="flex w-fit items-center gap-2 rounded-[4px] px-1 py-0.5 text-left text-xs text-foreground transition-colors hover:bg-backgroundBoxBox hover:text-foregroundHighlighted"
      >
        <span className="tabular-nums text-[10px] font-semibold text-foregroundGrey">
          {simpul.nomor}
          {simpul.warna === "w" ? "." : "…"}
        </span>
        <span className="font-semibold">{simpul.san}</span>
        {kartuDue && (
          <span className="rounded-[4px] bg-backgroundBoxBoxHighlighted/20 px-1 text-[9px] font-bold uppercase tracking-wide text-backgroundBoxBoxHighlighted">
            {t("papan.repertoarPohonJatuhTempo")}
          </span>
        )}
        {!kartuDue && semuaMatang && (
          <span className="rounded-[4px] bg-backgroundBoxBox px-1 text-[9px] font-bold uppercase tracking-wide text-foregroundGrey">
            {t("papan.repertoarPohonMatang")}
          </span>
        )}
      </button>
      {simpul.anak.length > 0 && (
        <ul className="ml-2 flex flex-col gap-1 border-l border-borderKartu pl-2">
          {simpul.anak.map((anak) => (
            <SimpulPohon
              key={anak.kunci}
              simpul={anak}
              sekarang={sekarang}
              onPilihGaris={onPilihGaris}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
