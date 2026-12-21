export const POLA_PETAK = /^[a-h][1-8]$/;
export const HARI_MS = 24 * 60 * 60 * 1000;
export { BATAS_WAKTU_LANGKAH_MS } from "./tantanganLogika.js";

/*
 * Pesan benar dan menunggu memakai panel netral yang sama.
 * Layar lain memakai token tema aplikasi agar ikut terang/gelap.
 */
export const WARNA_PETUNJUK = {
  menunggu: "border-[#363431] bg-[#262421] text-gray-200",
  benar: "border-[#363431] bg-[#262421] text-gray-200",
  salah: "border-[#6b4c15] bg-[#2c2313] text-amber-200",
  selesai: "border-[#363431] bg-[#262421] text-gray-300",
};

/** Tombol aksi utama (hijau aksen) — sama dengan pola tombol fitur lain. */
export const TOMBOL_UTAMA =
  "inline-flex items-center justify-center gap-1.5 rounded-[6px] bg-backgroundBoxBoxHighlighted px-3 py-2 text-xs font-bold text-foregroundBlackDark transition-colors hover:bg-backgroundBoxBoxHighlightedHover disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-backgroundBoxBoxHighlighted";

/** Tombol aksi kedua (garis tepi netral). */
export const TOMBOL_SEKUNDER =
  "inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-border bg-backgroundBox px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-backgroundBoxBox hover:text-foregroundHighlighted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-backgroundBoxBoxHighlighted";

/** Tombol aksi kedua dengan garis tepi aksen. */
export const TOMBOL_AKSEN =
  "inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-backgroundBoxBoxHighlighted/60 bg-transparent px-3 py-2 text-xs font-bold text-backgroundBoxBoxHighlighted transition-colors hover:bg-backgroundBoxBoxHighlighted/10 hover:text-foregroundHighlighted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-backgroundBoxBoxHighlighted";

/** Tombol hapus yang tenang, merah hanya saat disorot. */
export const TOMBOL_BAHAYA =
  "inline-flex items-center justify-center gap-1.5 rounded-[6px] border border-border bg-transparent px-3 py-2 text-xs font-semibold text-foregroundGrey transition-colors hover:border-[color-mix(in_srgb,var(--lossRed)_60%,transparent)] hover:text-lossRed disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lossRed";

/** Tombol ikon kecil (tutup/keluar). */
export const TOMBOL_IKON =
  "inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-transparent text-foregroundGrey transition-colors hover:bg-backgroundBoxBox hover:text-foregroundHighlighted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-backgroundBoxBoxHighlighted";

/** Permukaan kartu standar. */
export const KARTU = "rounded-xl border border-borderKartu bg-backgroundKartu";

/** Lencana kecil di atas judul. */
export const LENCANA =
  "inline-flex items-center rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide";
