/**
 * Ilustrasi khusus banner Video Sorotan. Dipisahkan dari komponen fitur agar
 * markup SVG tidak tersebar ke halaman atau komponen produksi lainnya.
 */
export default function IkonVideoSorotan({ variant = "thumbnail", className = "" }) {
  if (variant === "watermark") {
    return (
      <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true" focusable="false">
        <circle cx="50" cy="50" r="44" stroke="#d4d4d4" strokeWidth="4" />
        <rect x="28" y="34" width="44" height="34" rx="4" fill="#d4d4d4" />
        <polygon points="45,44 45,60 59,52" fill="#0a0a0a" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 210 118" preserveAspectRatio="none" className={className} aria-hidden="true" focusable="false">
      <rect width="210" height="118" fill="#121212" />
      <g opacity="0.25" transform="rotate(-7 105 35)">
        <rect x="-15" y="14" width="240" height="32" fill="#070707" />
        <g fill="#525252">
          <rect x="0" y="17" width="8" height="5" rx="1" />
          <rect x="16" y="17" width="8" height="5" rx="1" />
          <rect x="32" y="17" width="8" height="5" rx="1" />
          <rect x="48" y="17" width="8" height="5" rx="1" />
          <rect x="64" y="17" width="8" height="5" rx="1" />
          <rect x="80" y="17" width="8" height="5" rx="1" />
          <rect x="96" y="17" width="8" height="5" rx="1" />
          <rect x="112" y="17" width="8" height="5" rx="1" />
          <rect x="128" y="17" width="8" height="5" rx="1" />
          <rect x="144" y="17" width="8" height="5" rx="1" />
          <rect x="160" y="17" width="8" height="5" rx="1" />
          <rect x="176" y="17" width="8" height="5" rx="1" />
          <rect x="192" y="17" width="8" height="5" rx="1" />
        </g>
      </g>
      <path d="M-10,96 Q45,74 105,94 T220,86 L220,122 L-10,122 Z" fill="#1b1b1b" />
      <path d="M-10,104 Q60,82 125,102 T220,95 L220,122 L-10,122 Z" fill="#232323" />
      <path d="M25,84 Q75,55 182,42" stroke="#81b64c" strokeWidth="1.6" fill="none" opacity="0.65" />
      <path d="M132,39 Q162,36 186,43" stroke="#95cf5a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M31,42 L33,48 L39,50 L33,52 L31,58 L29,52 L23,50 L29,48 Z" fill="#81b64c" opacity="0.75" />
      <path d="M186,25 L189,35 L199,38 L189,41 L186,51 L183,41 L173,38 L183,35 Z" fill="#e5e5e5" />
      <path d="M196,47 L197.5,51.5 L202,53 L197.5,54.5 L196,59 L194.5,54.5 L190,53 L194.5,51.5 Z" fill="#95cf5a" />
      <g transform="translate(77, 26)">
        <g transform="rotate(-7 27 8)">
          <rect x="1" y="1" width="52" height="10" rx="2" fill="#e5e5e5" />
          <polygon points="10,1 16,1 12,11 6,11" fill="#181818" />
          <polygon points="24,1 30,1 26,11 20,11" fill="#181818" />
          <polygon points="38,1 44,1 40,11 34,11" fill="#181818" />
        </g>
        <rect x="1" y="14" width="53" height="39" rx="4" fill="#e5e5e5" />
        <polygon points="22,23 22,44 39,33.5" fill="#81b64c" />
      </g>
    </svg>
  );
}
