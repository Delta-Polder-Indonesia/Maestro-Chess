/**
 * Ikon "kembali" — panah ke kiri dengan ekor melingkar.
 *
 * Mengikuti pola ikon lain di folder ini: ukuran diatur lewat `className`, dan
 * warna diambil dari `currentColor` supaya ikut berubah saat tombolnya di-hover.
 */
function Back({ className = "h-6 w-10", size = undefined }) {
  const dim = size ? { width: size, height: size } : {};
  return (
    <svg
      viewBox="0 0 120 72"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...dim}
      aria-hidden="true"
    >
      <path d="M 41 11 L 54 11 L 37 24.5 L 78 24.5 A 19.5 19.5 0 0 1 78 63.5 L 39 63.5 L 51.5 53 L 78 53 A 9 9 0 0 0 78 35 L 37 35 L 54 48.5 L 41 48.5 L 18 29.75 Z" />
    </svg>
  );
}
export { Back as default };
