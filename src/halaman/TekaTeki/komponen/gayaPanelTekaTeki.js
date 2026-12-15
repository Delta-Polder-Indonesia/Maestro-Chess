/**
 * Konstanta kelas tombol dan perakit ringkasan status bersama untuk seluruh
 * panel mode Teka-Teki. Modul ini sengaja bebas dependensi eksternal agar
 * panel ringkas (Kilat, Bertahan, Rentetan, Harian, Kesalahan) tidak ikut
 * menarik komponen pengaturan penuh.
 */

export const KELAS_TOMBOL_SEKUNDER =
  "h-9 rounded-borderRoundness border border-border bg-backgroundDropdown text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

export const KELAS_TOMBOL_UTAMA_RINGKAS =
  "h-9 rounded-borderRoundness bg-[#81b64c] px-4 text-[13px] font-extrabold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456] disabled:cursor-not-allowed disabled:opacity-40";

export const KELAS_TOMBOL_UTAMA_PANEL =
  "h-10 rounded-borderRoundness bg-[#81b64c] px-4 text-[14px] font-extrabold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456] disabled:cursor-not-allowed disabled:opacity-40";

/**
 * Merangkum tampilan baris status giliran/benar/salah yang seragam pada panel
 * mode latihan (Kilat, Bertahan, Rentetan, Harian, Kesalahan).
 */
export function ringkasStatusPanel({ t, soal, status }) {
  const tampilkanGiliran = Boolean(soal) && status !== "benar" && status !== "salah";
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");
  const judulStatus = status === "benar"
    ? t("tekaTeki.pesan.benar")
    : status === "salah"
      ? t("tekaTeki.pesan.salah")
      : soal
        ? giliran
        : t("tekaTeki.status.memuat");
  return { tampilkanGiliran, giliran, judulStatus };
}
