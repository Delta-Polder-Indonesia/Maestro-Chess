/** Chevron navigasi catur; dekoratif secara bawaan, label opsional untuk pemakaian mandiri. */
export default function IkonLangkahMundur({ className = "h-6 w-6", ariaLabel, ...props }) {
  return (
    <svg
      data-glyph="arrow-chevron-left"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      className={className}
      {...(ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": true })}
      {...props}
    >
      <path d="m16.27 21.13-.07.07c-1.13 1.13-1.6 1.13-2.73 0l-6.4-6.37c-1.73-1.77-1.73-3.9 0-5.67l6.4-6.37c1.13-1.13 1.6-1.13 2.73 0l.07.07c1.13 1.13 1.13 1.6 0 2.73l-6.37 6.4 6.37 6.4c1.13 1.13 1.13 1.6 0 2.73zm0 0" />
    </svg>
  );
}
