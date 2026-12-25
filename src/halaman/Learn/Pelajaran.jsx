import { PanelLayar } from "../../components/ui/index.js";
import { cariPelajaran } from "./data.js";
import PapanPelajaran from "./PapanPelajaran.jsx";
import { useBahasaPelajaran, usePelajaran } from "./usePelajaran.js";

const Tombol = ({ children, onClick, disabled = false, primary = false, testId }) => (
  <button
    type="button"
    data-uji={testId}
    disabled={disabled}
    onClick={onClick}
    className={`min-h-10 w-full border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50 ${
      primary
        ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted text-black hover:bg-backgroundBoxBoxHighlightedHover"
        : "border-border bg-backgroundBox text-foreground hover:bg-backgroundBoxBoxHover"
    }`}
  >
    {children}
  </button>
);

function StatusPelajaran({ model, t }) {
  if (model.galatEngine) return <p role="alert" className="text-sm text-red-600">{t("learn.engineError")}</p>;
  if (model.status === "finished") return <p role="status" className="text-lg font-bold text-foreground">{t("learn.finished")}</p>;
  if (model.status === "wrong") return <p role="alert" className="text-sm font-semibold text-red-600">{t("learn.incorrect")}</p>;
  if (model.status === "failed") return <p role="alert" className="text-sm font-semibold text-red-600">{t("learn.failure")}</p>;
  if (model.status === "thinking") return <p role="status" className="text-sm text-foregroundGrey">{t("learn.thinking")}</p>;
  if (model.status === "stepDone") {
    const bersih = !model.sesi?.digunakanHint && !model.sesi?.digunakanSolusi && !model.sesi?.pernahSalah;
    return <p role="status" className="text-sm font-semibold text-green-700">{t(model.sesi?.kind === "practice" || !bersih ? "learn.stepDone" : "learn.correct")}</p>;
  }
  return <p role="status" className="min-h-5 text-sm text-foregroundGrey">{t("learn.yourTurn")}</p>;
}

export default function Pelajaran({
  pelajaran: pelajaranProp,
  id,
  pelajaranId,
  indeksAwal = 0,
  onKembali,
  onNavigasi,
  onSelesai,
  engine,
  penyimpanan,
  bahasa,
  aktif = true,
}) {
  const pelajaran = pelajaranProp ?? cariPelajaran(pelajaranId ?? id);
  const { t } = useBahasaPelajaran(bahasa);
  const model = usePelajaran(pelajaran, { indeksAwal, engine, penyimpanan, onNavigasi, onSelesai, aktif });

  if (!pelajaran) {
    return (
      <PanelLayar lebarMaks="max-w-[720px]">
        <div className="grid flex-1 place-items-center p-6 text-center">
          <div>
            <h1 className="text-xl font-bold text-foreground">{t("learn.notFound")}</h1>
            <div className="mx-auto mt-4 max-w-[240px]">
              <Tombol onClick={onKembali} testId="learn-not-found-back">{t("learn.catalog")}</Tombol>
            </div>
          </div>
        </div>
      </PanelLayar>
    );
  }

  const step = pelajaran.steps[model.indeks];
  const terakhir = model.indeks === pelajaran.steps.length - 1;
  const practice = step?.kind === "practice";
  const kategori = t(`lessons.category.${pelajaran.category}`);

  return (
    <PanelLayar
      lebarMaks="max-w-[1400px]"
      kelasKonten="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5"
      kepalaIsi={(
        <>
          <button type="button" onClick={onKembali} disabled={!aktif} className="min-h-9 border border-border px-3 text-sm text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" data-uji="learn-back">
            {t("learn.catalog")}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-foregroundGrey">{kategori}</p>
            <h1 className="truncate text-base font-extrabold text-foreground">{t(pelajaran.title)}</h1>
          </div>
          <span className="shrink-0 text-xs tabular-nums text-foregroundGrey">{t("lessons.step", { n: model.indeks + 1, total: pelajaran.steps.length })}</span>
        </>
      )}
    >
      <div className="grid min-h-0 flex-1 items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:gap-5">
        <div className="min-w-0" data-kolom-papan-pelajaran>
          <PapanPelajaran
            fen={model.fen}
            orientasi={model.orientasi}
            onLangkah={model.onLangkah}
            terkunci={model.terkunci}
            petunjuk={model.petunjuk}
            kesalahan={model.kesalahan}
            sorotBenar={model.sorotBenar}
            langkahAkhir={model.langkahAkhir}
            t={t}
            bahasa={bahasa}
            aktif={aktif}
          />
        </div>

        <aside className="flex min-w-0 flex-col gap-4 border border-border bg-backgroundBox p-4 sm:p-5" data-panel-pelajaran>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-foregroundGrey">{kategori}</p>
            <h2 className="mt-1 text-xl font-extrabold leading-tight text-foreground">{t(pelajaran.title)}</h2>
            {model.indeks === 0 ? <p className="mt-2 text-sm leading-6 text-foregroundGrey">{t(pelajaran.intro)}</p> : null}
          </div>

          <div aria-hidden="true" className="flex gap-1">
            {pelajaran.steps.map((_, index) => (
              <span key={index} className={`h-1.5 flex-1 ${index < model.indeks || (index === model.indeks && model.status !== "playing") ? "bg-backgroundBoxBoxHighlighted" : "bg-border"}`} />
            ))}
          </div>

          <div>
            <p className="text-base font-bold leading-6 text-foreground">{t(step?.text)}</p>
            {practice ? (
              <p className="mt-2 text-xs leading-5 text-foregroundGrey">
                {t("lessons.practice")} · {t("lessons.practiceGoal", { goal: t(`lessons.goal.${step.goal}`) })}
              </p>
            ) : null}
          </div>

          <StatusPelajaran model={model} t={t} />
          {model.solusiTampil.length ? (
            <div className="border border-border p-3 text-xs" data-uji="solusi-pelajaran">
              <p className="font-semibold text-foreground">{t("learn.solutionShown")}</p>
              <ol className="mt-2 flex flex-wrap gap-2">
                {model.solusiTampil.map((move, index) => <li key={`${move}-${index}`}><code className="border border-border px-1.5 py-0.5">{move}</code></li>)}
              </ol>
            </div>
          ) : null}
          {model.progres ? <p className="text-[11px] text-foregroundGrey">{t("learn.saved")}</p> : null}

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" data-uji="aksi-pelajaran">
            {model.finished ? (
              <>
                {model.nextLesson ? (
                  <Tombol primary disabled={!aktif} testId="learn-next-lesson" onClick={() => model.navigasi(model.nextLesson.id)}>{t("lessons.nextLesson")}</Tombol>
                ) : null}
                <Tombol disabled={!aktif} testId="learn-finish-catalog" onClick={onKembali}>{t("learn.catalog")}</Tombol>
              </>
            ) : model.status === "stepDone" ? (
              <>
                <Tombol primary disabled={!aktif} testId="learn-next-step" onClick={model.next}>{t(terakhir ? "learn.finish" : "common.next")}</Tombol>
                <Tombol disabled={!aktif} testId="learn-retry-step" onClick={model.retry}>{t("common.retry")}</Tombol>
              </>
            ) : (
              <>
                <Tombol testId="learn-hint" disabled={!aktif || model.status !== "playing" || model.hintLoading} onClick={model.hint}>{t("puzzles.hint")}</Tombol>
                <Tombol testId="learn-solution" disabled={!aktif || model.status !== "playing" || model.hintLoading} onClick={model.showSolution}>{t("puzzles.solution")}</Tombol>
                <Tombol testId="learn-retry" disabled={!aktif} onClick={model.retry}>{t("common.retry")}</Tombol>
              </>
            )}
          </div>
        </aside>
      </div>
    </PanelLayar>
  );
}
