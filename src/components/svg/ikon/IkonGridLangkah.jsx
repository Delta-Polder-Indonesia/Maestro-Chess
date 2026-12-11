/** Ikon grid bersama; dekoratif secara bawaan, label opsional untuk pemakaian mandiri. */
export default function IkonGridLangkah({ className = "h-6 w-6", ariaLabel, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      className={className}
      {...(ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": true })}
      {...props}
    >
      <path d="M10,20h4V16H10v4ZM4,14H8V10H4v4Zm6,0h4V10H10v4Zm6,0h4V10H16v4Zm0-6h4V4H16V8ZM8,22V16H2V8H14V2h8V16H16v6H8Z" />
    </svg>
  );
}
