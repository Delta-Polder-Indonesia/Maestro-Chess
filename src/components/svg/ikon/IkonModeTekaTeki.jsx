/**
 * Ikon domain mode latihan Teka-Teki (kartu beranda, kepala panel mode, dan trofi akhir).
 */
function atributA11y(ariaLabel) {
  return ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": "true" };
}

const JALUR_API = "M12 12c2-2.96 0-7-1-8 0 3.038-1.773 4.741-3 6-1.226 1.26-2 3.24-2 5a6 6 0 1 0 12 0c0-1.532-1.056-3.94-2-5-1.786 3-2.791 3-4 2z";
const JALUR_TROFI = "M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z";

export function IkonApiRantai({ ukuran = 15, warna = "#f59f00", terisi = false, className = "", ariaLabel }) {
  if (terisi) {
    return (
      <svg viewBox="0 0 24 24" fill={warna} className={className} {...atributA11y(ariaLabel)}>
        <path d={JALUR_API} />
      </svg>
    );
  }
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 24 24" fill="none" stroke={warna} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...atributA11y(ariaLabel)}>
      <path d={JALUR_API} />
    </svg>
  );
}

export function IkonPetirKilat({ warna = "#e3742f", className = "h-5 w-5 shrink-0", ariaLabel }) {
  return (
    <svg viewBox="0 0 24 24" fill={warna} className={className} {...atributA11y(ariaLabel)}>
      <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2z" />
    </svg>
  );
}

export function IkonJamBertahan({ warna = "#e3742f", className = "h-5 w-5 shrink-0", ariaLabel }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={warna} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} {...atributA11y(ariaLabel)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 8v4l2.5 2" />
    </svg>
  );
}

export function IkonKalenderHarian({ warna = "var(--backgroundBoxBoxHighlighted)", className = "h-5 w-5 shrink-0", ariaLabel }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke={warna} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} {...atributA11y(ariaLabel)}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 11h18" />
    </svg>
  );
}

export function IkonTrofiSelesai({ warna = "#e3742f", className = "h-10 w-10", ariaLabel }) {
  return (
    <svg viewBox="0 0 24 24" fill={warna} className={className} {...atributA11y(ariaLabel)}>
      <path d={JALUR_TROFI} />
    </svg>
  );
}

export function IkonModeLatihan({ nama, className = "h-[60px] w-[60px]", ariaLabel }) {
  const umum = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...atributA11y(ariaLabel),
  };

  if (nama === "review") {
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} {...atributA11y(ariaLabel)}>
        <path d="M5,19H18V14.4l1.13-0.55q0.4-0.2 0.64-0.55T20,12.5q0-0.43-0.24-0.79t-0.64-0.56L18,10.63V6H13.2L12.95,4.3q-0.08-0.55-0.49-0.92T11.5,3q-0.57,0-0.99,0.38T10.03,4.3L9.78,6H5V8.15q1.4,0.53 2.2,1.7Q8,11.02 8,12.5Q8,14 7.2,15.18T5,16.88V19Zm0,2q-0.85,0-1.42-0.57T3,19V15.2q1.2,0 2.1-0.76T6,12.5q0-1.15-0.9-1.9T3,9.8V6Q3,5.18 3.59,4.59T5,4H8.05Q8.23,2.72 9.2,1.86T11.5,1q1.3,0 2.28,0.86T14.95,4H18q0.82,0 1.41,0.59Q20,5.18 20,6V9.35q0.9,0.45 1.45,1.3T22,12.5q0,1.02-0.55,1.88T20,15.65V19q0,0.85-0.59,1.43T18,21H5Zm7.5-8.5Z" />
      </svg>
    );
  }

  if (nama === "rating") {
    return (
      <svg {...umum}>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M7 15l4-4 3 2 4-5" />
        <path d="M15 8h3v3" />
      </svg>
    );
  }

  if (nama === "kilat") {
    return (
      <svg {...umum}>
        <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
      </svg>
    );
  }

  if (nama === "bertahan") {
    return (
      <svg {...umum}>
        <path d="M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0" />
        <path d="M12 8v4l2.5 2" />
      </svg>
    );
  }

  if (nama === "rentetan") {
    return (
      <svg {...umum}>
        <path d="M12 22c3.9 0 6.5-2.6 6.5-6.2 0-4.3-3.7-6.4-3.1-11.8-2.6.9-4.3 3-4.3 5.3 0 1.4.6 2.2.6 3.2 0 .9-.7 1.6-1.6 1.6-1.1 0-1.9-1-1.9-2.4-1.2 1.3-1.7 3-1.7 4.6C6.5 19.6 8.6 22 12 22z" />
      </svg>
    );
  }

  if (nama === "harian") {
    return (
      <svg {...umum}>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4" />
        <path d="M16 3v4" />
        <path d="M3 10h18" />
        <rect x="8" y="13" width="4" height="4" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return (
    <svg {...umum}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v5" />
      <path d="M12 16h.01" />
    </svg>
  );
}
