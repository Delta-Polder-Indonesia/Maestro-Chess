/**
 * Ikon navigasi riwayat langkah catur (awal, sebelum, berikut, akhir).
 */
export function IkonNavigasiLangkah({ arah, className = "h-[15px] w-[15px]", ariaLabel }) {
  const umum = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    ...(ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": true }),
  };
  if (arah === "awal") {
    return (
      <svg {...umum}>
        <polyline points="11 17 6 12 11 7" />
        <polyline points="18 17 13 12 18 7" />
      </svg>
    );
  }
  if (arah === "sebelum") {
    return (
      <svg {...umum}>
        <polyline points="15 18 9 12 15 6" />
      </svg>
    );
  }
  if (arah === "berikut") {
    return (
      <svg {...umum}>
        <polyline points="9 18 15 12 9 6" />
      </svg>
    );
  }
  return (
    <svg {...umum}>
      <polyline points="13 17 18 12 13 7" />
      <polyline points="6 17 11 12 6 7" />
    </svg>
  );
}
