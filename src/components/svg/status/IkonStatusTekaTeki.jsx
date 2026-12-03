/**
 * Ikon indikator status jawaban Teka-Teki (centang/silang lingkaran & jejak langkah).
 */
const JALUR_HASIL_BENAR =
  "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2m4.2 8.3-4.8 4.8c-.4.4-1 .4-1.4 0l-2.2-2.2c-.4-.4-.4-1 0-1.4s1-.4 1.4 0l1.5 1.5 4.1-4.1c.4-.4 1-.4 1.4 0s.4 1 0 1.4";
const JALUR_HASIL_SALAH =
  "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2m3.7 12.3c.4.4.4 1 0 1.4-.4.4-1 .4-1.4 0L12 13.4l-2.3 2.3c-.4.4-1 .4-1.4 0-.4-.4-.4-1 0-1.4l2.3-2.3-2.3-2.3c-.4-.4-.4-1 0-1.4.4-.4 1-.4 1.4 0l2.3 2.3 2.3-2.3c.4-.4 1-.4 1.4 0 .4.4.4 1 0 1.4L13.4 12l2.3 2.3z";

export function IkonLingkaranCentang({ className = "h-6 w-6 shrink-0 text-winGreen", ariaLabel }) {
  const a11y = ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": "true" };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...a11y}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 2.7 2.7L16 9.5" />
    </svg>
  );
}

export function IkonLingkaranSilang({ className = "h-6 w-6 shrink-0 text-lossRed", ariaLabel }) {
  const a11y = ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": "true" };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...a11y}>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </svg>
  );
}

export function IkonHasilLangkah({ benar, ukuran = 18, ariaLabel }) {
  const a11y = ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": "true" };
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 24 24" fill={benar ? "var(--winGreen)" : "var(--lossRed)"} {...a11y}>
      <path d={benar ? JALUR_HASIL_BENAR : JALUR_HASIL_SALAH} />
    </svg>
  );
}
