/**
 * Ikon fitur Berkas (pengelola berkas PGN).
 *
 * Ikon nav `IkonBerkas` memakai goresan isi (fill) mengikuti ikon bilah
 * navigasi lain (Papan/Database/Engine) yang menerima kelas `fill-*`.
 * Sisanya goresan `currentColor` bergaya ikon kontrol panel.
 * Seluruh ikon fitur diimpor lewat pintu tunggal `src/components/svg/index.js`.
 */
function atributA11y(ariaLabel) {
  return ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": "true" };
}

/** Ikon nav "Berkas": folder pekat dengan lembaran dokumen di belakang kanan atas. */
export default function IkonBerkas({ className }) {
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true">
      <path className={className} d="M16.5 2.5h3.3L22.5 5.2v4h-2V7h-4V2.5z" />
      <path
        className={className}
        d="M3 7a2 2 0 0 1 2-2h4.4l1.8 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"
      />
    </svg>
  );
}

function IkonGaris({ className = "h-4 w-4", ariaLabel, children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...atributA11y(ariaLabel)}
    >
      {children}
    </svg>
  );
}

/** Folder tertutup (baris pohon & tombol buka folder). */
export function IkonFolderBerkas({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M3 7a2 2 0 0 1 2-2h4.4l1.8 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </IkonGaris>
  );
}

/** Folder terbuka (baris pohon saat direntangkan). */
export function IkonFolderTerbuka({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M6 14l1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
    </IkonGaris>
  );
}

/** Berkas baru (lembaran bertanda plus). */
export function IkonBerkasTambah({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
      <path d="M14 3v5h5" />
      <path d="M12 11.5v5" />
      <path d="M9.5 14h5" />
    </IkonGaris>
  );
}

/** Folder baru (folder bertanda plus). */
export function IkonFolderTambah({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M3 7a2 2 0 0 1 2-2h4.4l1.8 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
      <path d="M12 11.5v5" />
      <path d="M9.5 14h5" />
    </IkonGaris>
  );
}

/** Chevron penanda rentang folder. */
export function IkonChevronKanan({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M9 6l6 6-6 6" />
    </IkonGaris>
  );
}

/** Mata — aksi "Buka" pada menu klik kanan. */
export function IkonMata({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </IkonGaris>
  );
}

/** Pensil — aksi "Ubah metadata". */
export function IkonPensil({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
      <path d="m15 5 4 4" />
    </IkonGaris>
  );
}

/** Kaca pembesar bertanda centang — aksi "Buka" pada kartu berkas. */
export function IkonPeriksa({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.8-3.8" />
      <path d="M8.4 11l1.8 1.8 3.5-3.6" />
    </IkonGaris>
  );
}

/** Kitab — jenis berkas Repertoar. */
export function IkonKitab({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </IkonGaris>
  );
}

/** Papan kecil — jenis berkas Partai. */
export function IkonPapanKecil({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M4 4h16v16H4z" />
      <path d="M4 9.33h16" />
      <path d="M4 14.67h16" />
      <path d="M9.33 4v16" />
      <path d="M14.67 4v16" />
    </IkonGaris>
  );
}

/** Piala — jenis berkas Turnamen. */
export function IkonPiala({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </IkonGaris>
  );
}

/** Puzzle — jenis berkas Teka-teki. */
export function IkonPuzzle({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H9a2.5 2.5 0 1 1 5 0h2.5A2.5 2.5 0 0 1 19 7.5v2a2.5 2.5 0 1 1 0 5v2A2.5 2.5 0 0 1 16.5 19h-2.5a2.5 2.5 0 1 1-5 0H6.5A2.5 2.5 0 0 1 4 16.5v-2a2.5 2.5 0 1 1 0-5v-2z" />
    </IkonGaris>
  );
}

/** Lembaran polos — jenis berkas Lainnya. */
export function IkonBerkasPolos({ className, ariaLabel }) {
  return (
    <IkonGaris className={className} ariaLabel={ariaLabel}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
      <path d="M14 3v5h5" />
    </IkonGaris>
  );
}
