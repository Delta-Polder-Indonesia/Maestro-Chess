function SegmentedToggle({ label, value, onChange }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid w-[213.438px] max-w-[48%] min-w-0 shrink-0 grid-cols-2 overflow-hidden select-none rounded-[4px] border border-border bg-backgroundBoxDarker p-[2px] text-[11px] font-semibold leading-[16.5px] text-foreground"
    >
      {[false, true].map((pilihan) => {
        const aktif = value === pilihan;
        return (
          <button
            key={String(pilihan)}
            type="button"
            data-value={pilihan ? "on" : "off"}
            aria-pressed={aktif}
            disabled={aktif}
            onClick={() => onChange?.(pilihan)}
            className={`flex items-center justify-center rounded-[3px] px-1 py-1 text-center transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-default disabled:opacity-100 ${
              aktif
                ? "bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker"
                : "cursor-pointer bg-transparent text-foregroundGrey hover:bg-white/5 hover:text-foreground"
            }`}
          >
            {pilihan ? "ON" : "OFF"}
          </button>
        );
      })}
    </div>
  );
}

function BarisToggle({ label, value, onChange, dipisah = false }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${dipisah ? "mt-3 border-t border-borderKartu pt-3" : "py-1.5"}`}>
      <span className="min-w-0 pr-4 text-[12px] font-medium text-foreground">{label}</span>
      <SegmentedToggle label={label} value={value} onChange={onChange} />
    </div>
  );
}

/** Quick board-display preferences alongside the existing engine controls. */
export default function PanelPengaturanPapan({
  t = (kunci) => kunci,
  evaluationBar = true,
  engineLine = true,
  suggestionArrow = true,
  replyArrow = true,
  moveFeedback = true,
  moveBadge = true,
  onEvaluationBarChange,
  onEngineLineChange,
  onSuggestionArrowChange,
  onReplyArrowChange,
  onMoveFeedbackChange,
  onMoveBadgeChange,
}) {
  const baris = [
    { label: t("analisa.pengaturan.bilahEvaluasi"), value: evaluationBar, onChange: onEvaluationBarChange },
    { label: t("analisa.pengaturan.barisEngine"), value: engineLine, onChange: onEngineLineChange },
    { label: t("analisa.pengaturan.panahSaran"), value: suggestionArrow, onChange: onSuggestionArrowChange },
    { label: t("analisa.pengaturan.panahBalasanLawan"), value: replyArrow, onChange: onReplyArrowChange },
    { label: t("analisa.pengaturan.lencanaLangkah"), value: moveBadge, onChange: onMoveBadgeChange },
    { label: t("analisa.pengaturan.tujuanBidak"), value: moveFeedback, onChange: onMoveFeedbackChange },
  ];

  return (
    <section
      data-uji="pengaturan-papan-panel"
      className="flex shrink-0 flex-col rounded-[6px] border border-borderKartu bg-backgroundKartuIsi px-3 py-5 shadow-2xl"
    >
      <header className="mb-4 flex items-center justify-between border-b border-borderKartu pb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
          {t("analisa.pengaturan.pengaturanPapan")}
        </h3>
      </header>
      {baris.map((baris, indeks) => (
        <BarisToggle
          key={baris.label}
          label={baris.label}
          value={baris.value}
          onChange={baris.onChange}
          dipisah={indeks > 0}
        />
      ))}
    </section>
  );
}
