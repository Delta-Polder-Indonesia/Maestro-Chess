import { PanelLayar } from "../../components/ui/index.js";
import { IkonPengaturan } from "../../components/svg/ikon/IkonKontrolPanel.jsx";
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

const actionButtonClass = "action-btn flex w-full items-center justify-center gap-2 rounded-[6px] border border-[#3c3b36] bg-[#33322e] px-[14px] py-[11px] text-[14px] font-semibold leading-[1.45] text-[#dfddd7] shadow-[0_3px_0_#23221f] transition-all duration-150 hover:bg-[#3d3c37] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7fa650] disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass = "primary-btn mb-3 flex w-full items-center justify-center gap-2 rounded-[8px] border-0 bg-[#7fa650] px-[18px] py-[14px] text-[17px] font-bold leading-[1.45] text-white shadow-[0_4px_0_#5b7b35] transition-all duration-150 hover:bg-[#8eb55c] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7fa650] disabled:cursor-not-allowed disabled:opacity-50";

function ActionIcon({ type }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "h-4 w-4 shrink-0",
    "aria-hidden": "true",
  };
  if (type === "hint") {
    return (
      <svg {...props}>
        <path d="M9 18h6" />
        <path d="M10 22h4" />
        <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1v.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z" />
      </svg>
    );
  }
  if (type === "solution") {
    return (
      <svg {...props}>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function ActionButton({ id, testId, label, onClick, disabled = false, icon = "retry" }) {
  return (
    <button id={id} type="button" data-uji={testId} disabled={disabled} onClick={onClick} className={actionButtonClass}>
      {icon ? <ActionIcon type={icon} /> : null}
      {icon ? <span>{label}</span> : label}
    </button>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function PrimaryButton({ id, testId, label, onClick, disabled = false }) {
  return (
    <button id={id} type="button" data-uji={testId} disabled={disabled} onClick={onClick} className={primaryButtonClass}>
      <span>{label}</span>
      <ArrowIcon />
    </button>
  );
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  );
}

function CheckIcon({ size = 13 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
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
  onPengaturan,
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
  const total = pelajaran.steps.length;
  const practice = step?.kind === "practice";
  const langkahSelesai = model.status === "stepDone" && !model.finished;
  const deskripsi = model.indeks === 0 ? t(pelajaran.intro) : "";
  const goal = practice
    ? `${t("lessons.practice")} · ${t("lessons.practiceGoal", { goal: t(`lessons.goal.${step.goal}`) })}`
    : "";
  const prompt = [t(step?.text), goal].filter(Boolean).join(" · ");
  const disabledAksi = !aktif || model.status !== "playing" || model.hintLoading;
  const hintTeks = model.status === "playing" && model.petunjuk?.from && model.petunjuk?.to && !model.sesi?.digunakanSolusi
    ? `${t("puzzles.hint")}: ${model.petunjuk.from} → ${model.petunjuk.to}`
    : "";
  const solusiTeks = model.solusiTampil.length ? `${t("learn.solutionShown")} ${model.solusiTampil.join(" ")}` : "";
  let pesan = "";
  if (model.galatEngine) pesan = t("learn.engineError");
  else if (model.status === "wrong") pesan = t("learn.incorrect");
  else if (model.status === "failed") pesan = t("learn.failure");
  else if (model.status === "thinking" || model.hintLoading) pesan = t("learn.thinking");
  const feedback = model.finished || (langkahSelesai && !solusiTeks)
    ? ""
    : [pesan || hintTeks, solusiTeks].filter(Boolean).join(" ");
  const doneLabel = t("learn.correct");

  return (
    <PanelLayar
      lebarMaks="max-w-[1400px]"
      kelasKonten="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5"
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
            resetTanda={`${pelajaran.id}:${model.indeks}:${model.attempt}`}
          />
        </div>

        <aside className="practice-panel mt-1 w-full min-w-0 flex-1 rounded-[8px] border border-[#33322e] bg-[#262522] px-5 pb-[22px] pt-[18px] text-[14px] leading-[1.45] text-[#e6e4de] max-[960px]:w-full" data-panel-pelajaran>
          <div className="panel-header mb-[14px] flex items-center justify-between gap-3 border-b border-[#33322e] pb-[14px]">
            <div className="panel-title-wrap flex min-w-0 items-center gap-2.5">
              <button
                id="backBtn"
                type="button"
                className="back-btn flex items-center border-0 bg-transparent p-0.5 text-[#9e9b93] transition-colors hover:text-[#e6e4de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7fa650] disabled:cursor-not-allowed disabled:opacity-50"
                data-uji="learn-back"
                title={t("learn.catalog")}
                aria-label={t("learn.catalog")}
                disabled={!aktif}
                onClick={onKembali}
              >
                <BackIcon />
              </button>
              <h1 id="practiceTitle" className="panel-title m-0 min-w-0 truncate text-[16px] font-bold leading-[1.45] text-[#f0eee9]">{t(pelajaran.title)}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <div id="stepLabel" className="step-label shrink-0 text-[13px] leading-[1.45] text-[#9e9b93]">{t("lessons.step", { n: model.indeks + 1, total })}</div>
              {onPengaturan ? (
                <button
                  type="button"
                  data-uji="learn-pengaturan"
                  className="flex h-8 w-8 items-center justify-center border-0 bg-transparent p-0 text-[#9e9b93] transition-colors hover:text-[#e6e4de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7fa650] disabled:cursor-not-allowed disabled:opacity-50"
                  aria-label={t("nav.settings")}
                  title={t("nav.settings")}
                  disabled={!aktif}
                  onClick={onPengaturan}
                >
                  <IkonPengaturan className="h-[18px] w-[18px]" ariaLabel={undefined} />
                </button>
              ) : null}
            </div>
          </div>

          <div id="stepBars" aria-hidden="true" className="step-bars mb-[22px] grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }}>
            {pelajaran.steps.map((_, index) => {
              const done = index < model.indeks || (index === model.indeks && langkahSelesai) || model.finished;
              const current = index === model.indeks && !done;
              return (
                <div
                  key={index}
                  className={`step-bar h-[4px] rounded-[2px] transition-colors duration-200 ${done ? "done bg-[#7fa650]" : current ? "current bg-[#6f6d66]" : "bg-[#3b3a35]"}`}
                />
              );
            })}
          </div>

          <div id="panelBodyMount">
            {model.finished ? (
              <>
                <div className="complete-box flex flex-col items-center pb-6 pt-2 text-center">
                  <div className="complete-circle mb-[14px] flex h-[38px] w-[38px] items-center justify-center rounded-full bg-[#7fa650] text-[#1f211b]">
                    <CheckIcon size={20} />
                  </div>
                  <div className="complete-title text-[20px] font-bold leading-[1.45] text-[#f3f1ec]">{t("learn.finished")}</div>
                </div>
                <PrimaryButton
                  id="nextLessonBtn"
                  testId={model.nextLesson ? "learn-next-lesson" : "learn-finish-catalog"}
                  label={model.nextLesson ? t("lessons.nextLesson") : t("learn.catalog")}
                  onClick={model.nextLesson ? () => model.navigasi(model.nextLesson.id) : onKembali}
                  disabled={!aktif}
                />
                {model.nextLesson ? (
                  <ActionButton
                    id="learnBtn"
                    testId="learn-finish-catalog"
                    label={t("learn.catalog")}
                    onClick={onKembali}
                    disabled={!aktif}
                    icon={null}
                  />
                ) : null}
              </>
            ) : langkahSelesai ? (
              <>
                {deskripsi ? <p id="practiceDesc" className="panel-body mb-[18px] text-[14px] leading-[1.5] text-[#a9a69d]">{deskripsi}</p> : null}
                <p id="practicePrompt" className="panel-prompt mb-5 text-[15px] font-bold leading-[1.45] text-[#eceae4]">{prompt}</p>
                <div className="status-badge mb-[26px] flex items-center gap-2.5 text-[14px] font-bold leading-[1.45] text-[#7fa650]">
                  <span className="status-icon flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#7fa650] text-[#1f211b]">
                    <CheckIcon />
                  </span>
                  <span>{doneLabel}</span>
                </div>
                <PrimaryButton
                  id="nextStepBtn"
                  testId="learn-next-step"
                  label={t("common.next")}
                  onClick={model.next}
                  disabled={!aktif}
                />
                {model.indeks === 0 && total > 1 ? (
                  <ActionButton
                    id="retryStepBtn"
                    testId="learn-retry-step"
                    label={t("common.retry")}
                    onClick={model.retry}
                    disabled={!aktif}
                  />
                ) : null}
              </>
            ) : (
              <>
                {deskripsi ? <p id="practiceDesc" className="panel-body mb-[18px] text-[14px] leading-[1.5] text-[#a9a69d]">{deskripsi}</p> : null}
                <p id="practicePrompt" className="panel-prompt mb-5 text-[15px] font-bold leading-[1.45] text-[#eceae4]">{prompt}</p>
                <div className="panel-spacer h-[38px]" aria-hidden="true" />
                <div className="panel-actions-top mb-2.5 grid grid-cols-2 gap-2.5" data-uji="aksi-pelajaran">
                  <ActionButton id="hintBtn" testId="learn-hint" label={t("puzzles.hint")} onClick={model.hint} disabled={disabledAksi} icon="hint" />
                  <ActionButton id="solutionBtn" testId="learn-solution" label={t("puzzles.solution")} onClick={model.showSolution} disabled={disabledAksi} icon="solution" />
                </div>
                <ActionButton id="retryBtn" testId="learn-retry" label={t("common.retry")} onClick={model.retry} disabled={!aktif} />
              </>
            )}
          </div>

          <div
            id="feedbackText"
            className="panel-feedback mt-[14px] min-h-[18px] text-[13px] leading-[1.45] text-[#9e9b93]"
            data-uji={model.solusiTampil.length ? "solusi-pelajaran" : undefined}
          >
            {feedback}
          </div>
        </aside>
      </div>
    </PanelLayar>
  );
}
