/**
 * Komponen UI kecil yang dipakai bersama oleh panel-panel mode Teka-Teki.
 *
 * Setelah panel Review diringkas, satu-satunya bagian yang masih dipakai
 * bersama adalah `TombolAksi` (tombol ikon persegi di kepala panel). Kartu
 * statistik, HeaderPanel, dan BagianBawahPanel dihapus agar tidak ada kode mati:
 * pola panel sekarang seragam — judul + satu blok status + tombol yang dipakai.
 */
export function TombolAksi({ label, onClick, disabled, children, aktif = false, kecil = false }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center rounded-borderRoundness border border-border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        kecil ? "h-[26px] w-[26px]" : "h-[34px] w-[34px]"
      } ${aktif ? "bg-backgroundBoxBoxHover text-backgroundBoxBoxHighlighted" : "bg-backgroundDropdown text-foregroundGrey hover:text-foreground"}`}
    >{children}</button>
  );
}
