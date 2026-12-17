/*
 * Ikon stroke kecil khusus halaman Berkas — digambar sendiri mengikuti
 * gaya garis konten (1.8, round), bukan ikon fill milik bilah navigasi.
 */
const GARIS = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export function IkonCari({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4.3-4.3" />
    </svg>
  );
}

export function IkonFolder({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
    </svg>
  );
}

export function IkonBerkasKecil({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M6 3h8l4 4v14H6V3z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 16h6" />
    </svg>
  );
}

export function IkonTambahBerkas({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M6 3h8l4 4v14H6V3z" />
      <path d="M14 3v4h4" />
      <path d="M12 11v6M9 14h6" />
    </svg>
  );
}

export function IkonTambahFolder({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
      <path d="M12 11v6M9 14h6" />
    </svg>
  );
}

export function IkonEdit({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z" />
      <path d="M14.5 6.5l3 3" />
    </svg>
  );
}

export function IkonPetakKosong({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M6 3h8l4 4v14H6V3z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  );
}

/** Tombol navigasi langkah: arah = "awal" | "sebelumnya" | "berikutnya" | "akhir". */
export function IkonArah({ arah, className }) {
  const panah = {
    awal: "M11 12L17 6v12M6 6v12",
    sebelumnya: "M14 6l-6 6 6 6",
    berikutnya: "M10 6l6 6-6 6",
    akhir: "M7 6v12M8 12l6-6v12",
  }[arah];
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d={panah} />
    </svg>
  );
}
