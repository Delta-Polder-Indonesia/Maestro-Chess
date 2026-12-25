import { useEffect, useState } from "react";
import { PanelLayar } from "../../components/ui/index.js";
import { KATEGORI, PELAJARAN, cariPelajaran } from "./data.js";
import PapanPelajaran from "./PapanPelajaran.jsx";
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

const KUNCI_KATEGORI_SINGKAT = {
  basics: "lessons.category.basics",
  checkmates: "puzzles.group.mates",
  tactics: "puzzles.group.tactics",
  endgames: "review.last",
};

function labelKategori(category, t) {
  const kunci = KUNCI_KATEGORI_SINGKAT[category] ?? `lessons.category.${category}`;
  return t(kunci).split(/\s+/)[0];
}

function Katalog({ onBuka, t, progres, aktif = true }) {
  const berikutnya = PELAJARAN.find((item) => !progres.olehId.get(item.id)?.completed) ?? null;
  return (
    <PanelLayar
      lebarMaks="max-w-[1200px]"
      kelasKonten="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5"
      kepalaRapat
      judul="Learn"
      headerKanan={(
        <span className="text-sm font-semibold tabular-nums text-foregroundGrey" data-uji="learn-progress-count">
          {progres.selesai}/{progres.total}
        </span>
      )}
    >
      <div className="flex flex-col gap-5 pb-4">
        {berikutnya ? (
          <section className="border border-border bg-backgroundBox p-4 sm:p-5" aria-labelledby="learn-next-title" data-uji="learn-next-card">
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:gap-5">
              <div className="mx-auto w-full max-w-[330px]">
                <PapanPelajaran fen={berikutnya.steps[0].fen} terkunci aktif={false} preview t={t} />
              </div>
              <div className="flex min-w-0 flex-col items-start">
                <p className="text-xs font-semibold uppercase tracking-wide text-foregroundGrey">{labelKategori(berikutnya.category, t)}</p>
                <h2 id="learn-next-title" className="mt-1 text-xl font-extrabold text-foreground">{t(berikutnya.title)}</h2>
                <p className="mt-2 text-sm leading-6 text-foregroundGrey">{t(berikutnya.intro)}</p>
                <div className="mt-4">
                  <TombolKatalog primary disabled={!aktif} testId={`learn-open-${berikutnya.id}`} onClick={() => onBuka(berikutnya.id)}>
                    {t("lessons.start")}
                  </TombolKatalog>
                </div>
              </div>
            </div>
          </section>
        ) : null}

        <div className="flex flex-col" data-uji="learn-list">
          {KATEGORI.map((category) => (
            <section key={category} data-uji={`learn-category-${category}`} className="flex flex-col">
              {PELAJARAN.filter((item) => item.category === category).map((item) => {
                const done = Boolean(progres.olehId.get(item.id)?.completed);
                return (
                  <button
                    type="button"
                    key={item.id}
                    data-uji={`learn-lesson-${item.id}`}
                    onClick={() => onBuka(item.id)}
                    disabled={!aktif}
                    className="flex min-h-10 w-full items-center gap-3 border-b border-border bg-backgroundBox px-3 py-3 text-left transition-colors hover:bg-backgroundBoxBoxHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center border-2 ${done ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted text-black" : "border-border"}`}>
                      {done ? (
                        <svg viewBox="0 0 16 16" className="h-full w-full" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="m3 8 3 3 7-7" />
                        </svg>
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold leading-5 text-foreground">{t(item.title)}</span>
                      <span className="mt-1 block truncate text-xs leading-5 text-foregroundGrey">{t(item.intro)}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-foregroundGrey">{item.steps.length}</span>
                    <span aria-hidden="true" className="shrink-0 text-sm text-foregroundGrey">&gt;</span>
                  </button>
                );
              })}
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
  return <Katalog onBuka={navigasi} t={t} progres={progres} aktif={aktif} />;
}
