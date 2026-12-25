import { useEffect, useState } from "react";
import { PanelLayar } from "../../components/ui/index.js";
import { KATEGORI, PELAJARAN, cariPelajaran } from "./data.js";
import Pelajaran from "./Pelajaran.jsx";
import { useBahasaPelajaran, useProgresPelajaran } from "./usePelajaran.js";

function TombolKatalog({ children, onClick, primary = false, testId, disabled = false }) {
  return (
    <button
      type="button"
      data-uji={testId}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-10 border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50 ${
        primary
          ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted text-black hover:bg-backgroundBoxBoxHighlightedHover"
          : "border-border bg-backgroundBox text-foreground hover:bg-backgroundBoxBoxHover"
      }`}
    >
      {children}
    </button>
  );
}

function Katalog({ onBuka, onBeranda, t, progres, aktif = true }) {
  const berikutnya = PELAJARAN.find((item) => !progres.olehId.get(item.id)?.completed) ?? null;
  return (
    <PanelLayar
      lebarMaks="max-w-[1200px]"
      kelasKonten="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5"
      judul={t("learn.title")}
      subjudul={t("learn.subtitle")}
      headerKanan={(
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold tabular-nums text-foregroundGrey" data-uji="learn-progress-count">
            {t("learn.progressCount", { done: progres.selesai, total: progres.total })}
          </span>
          {onBeranda ? <TombolKatalog disabled={!aktif} onClick={onBeranda} testId="learn-home">{t("common.back")}</TombolKatalog> : null}
        </div>
      )}
    >
      <div className="flex flex-col gap-5 pb-4">
        <div
          role="progressbar"
          aria-label={t("learn.progress")}
          aria-valuemin={0}
          aria-valuemax={progres.total}
          aria-valuenow={progres.selesai}
          className="h-2 w-full bg-border"
        >
          <div className="h-full bg-backgroundBoxBoxHighlighted" style={{ width: `${progres.total ? (progres.selesai / progres.total) * 100 : 0}%` }} />
        </div>

        {berikutnya ? (
          <section className="border border-backgroundBoxBoxHighlighted bg-backgroundBox p-4 sm:p-5" aria-labelledby="learn-next-title" data-uji="learn-next-card">
            <p className="text-xs font-semibold uppercase tracking-wide text-foregroundGrey">{t(`lessons.category.${berikutnya.category}`)}</p>
            <h2 id="learn-next-title" className="mt-1 text-xl font-extrabold text-foreground">{t(berikutnya.title)}</h2>
            <p className="mt-2 max-w-[75ch] text-sm leading-6 text-foregroundGrey">{t(berikutnya.intro)}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <TombolKatalog primary disabled={!aktif} testId={`learn-open-${berikutnya.id}`} onClick={() => onBuka(berikutnya.id)}>
                {t(progres.selesai ? "lessons.continue" : "lessons.start")}
              </TombolKatalog>
              <span className="text-xs text-foregroundGrey">{t("learn.stepsCount", { count: berikutnya.steps.length })}</span>
            </div>
          </section>
        ) : <p className="border border-border bg-backgroundBox p-4 text-sm text-foreground">{t("learn.allDone")}</p>}

        <div className="flex flex-col gap-5">
          {KATEGORI.map((category) => (
            <section key={category} aria-labelledby={`learn-category-${category}`} data-uji={`learn-category-${category}`}>
              <h2 id={`learn-category-${category}`} className="mb-2 text-base font-bold text-foreground">{t(`lessons.category.${category}`)}</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {PELAJARAN.filter((item) => item.category === category).map((item) => {
                  const done = Boolean(progres.olehId.get(item.id)?.completed);
                  const stepsDone = progres.olehId.get(item.id)?.stepsDone ?? 0;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      data-uji={`learn-lesson-${item.id}`}
                      onClick={() => onBuka(item.id)}
                      disabled={!aktif}
                      className="flex min-h-[112px] w-full items-start gap-3 border border-border bg-backgroundBox p-4 text-left transition-colors hover:bg-backgroundBoxBoxHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span aria-hidden="true" className={`mt-1 h-4 w-4 shrink-0 border-2 ${done ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted" : "border-border"}`} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-bold leading-5 text-foreground">{t(item.title)}</span>
                          <span className="shrink-0 text-[11px] tabular-nums text-foregroundGrey">{stepsDone}/{item.steps.length}</span>
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-5 text-foregroundGrey">{t(item.intro)}</span>
                        {done ? <span className="mt-2 block text-[11px] font-semibold text-green-700">{t("lessons.completed")}</span> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </PanelLayar>
  );
}

export default function Learn({
  pelajaranId,
  id,
  onNavigasi,
  onSelesai,
  onBeranda,
  engine,
  penyimpanan,
  bahasa,
  aktif = true,
}) {
  const controlled = pelajaranId !== undefined ? pelajaranId : id;
  const [internalId, setInternalId] = useState(controlled ?? null);
  const { t } = useBahasaPelajaran(bahasa);
  const progres = useProgresPelajaran();
  useEffect(() => {
    if (controlled !== undefined) setInternalId(controlled);
  }, [controlled]);
  const selectedId = controlled !== undefined ? controlled : internalId;
  const selected = selectedId ? cariPelajaran(selectedId) : null;

  const navigasi = (nextId) => {
    if (!aktif) return;
    setInternalId(nextId ?? null);
    onNavigasi?.(nextId ?? null);
  };

  if (selectedId && !selected) {
    return <Pelajaran id={selectedId} onKembali={() => navigasi(null)} bahasa={bahasa} aktif={aktif} />;
  }
  if (selected) {
    return (
      <Pelajaran
        key={selected.id}
        pelajaran={selected}
        onKembali={() => navigasi(null)}
        onNavigasi={navigasi}
        onSelesai={onSelesai}
        engine={engine}
        penyimpanan={penyimpanan}
        bahasa={bahasa}
        aktif={aktif}
      />
    );
  }
  return <Katalog onBuka={navigasi} onBeranda={onBeranda} t={t} progres={progres} aktif={aktif} />;
}
