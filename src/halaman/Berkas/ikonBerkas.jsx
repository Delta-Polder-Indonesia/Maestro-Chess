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

/** Chevron putar — tanda buka/tutup folder (dirotasi kelas saat terbuka). */
export function IkonChevron({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/** Folder terbuka — saat entri folder sedang ekspans. */
export function IkonFolderBuka({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V10H3V7z" />
      <path d="M3 10h18l-2.2 8.2A2 2 0 0 1 16.9 20H5a2 2 0 0 1-2-2v-8z" />
    </svg>
  );
}

/** Ikon kategori Game — kisi papan catur mini. */
export function IkonPapanKecil({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M4 4h7v7H4V4zM13 4h7v7h-7V4zM4 13h7v7H4v-7zM13 13h7v7h-7v-7z" />
    </svg>
  );
}

/** Ikon kategori Repertoire — buku terbuka. */
export function IkonRepertoar({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M12 6.5C10.5 5 8.5 4.5 4 4.8V18c4.5-.3 6.5.2 8 1.7 1.5-1.5 3.5-2 8-1.7V4.8c-4.5-.3-6.5.2-8 1.7z" />
      <path d="M12 6.5V19.7" />
    </svg>
  );
}

/** Ikon kategori Tournament — piala. */
export function IkonTurnamen({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4.5a0 0 0 0 0 0 0c0 2.5 1.2 4 3 4.5M17 6h2.5c0 2.5-1.2 4-3 4.5" />
      <path d="M12 14v3M8.5 20h7M10 17h4v3h-4z" />
    </svg>
  );
}

/** Ikon kategori Puzzle — bidikan sasaran. */
export function IkonTeka({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  );
}

/** Tempat sampah — aksi hapus dengan konfirmasi. */
export function IkonHapus({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...GARIS}>
      <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6.5 7l1 12a2 2 0 0 0 2 1.9h5a2 2 0 0 0 2-1.9l1-12" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}
