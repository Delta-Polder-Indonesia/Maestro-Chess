/** Ikon rute panah bersama; dekoratif secara bawaan, label opsional untuk pemakaian mandiri. */
export default function IkonRutePanah({ className = "h-6 w-6", ariaLabel, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      className={className}
      {...(ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": true })}
      {...props}
    >
      <path d="M16.4,21L15,19.6L16.58,18L15,16.43L16.4,15L18,16.6L19.58,15L21,16.43L19.4,18L21,19.6L19.58,21L18,19.43L16.4,21ZM6.71,18.71Q7,18.43 7,18T6.71,17.29T6,17q-0.42,0-0.71,0.29T5,18t0.29,0.71T6,19t0.71-0.29ZM6,21q-1.25,0-2.13-0.88T3,18t0.88-2.13T6,15q0.93,0 1.69,0.51T8.8,16.9q0.97-0.27 1.59-1.07Q11,15.03 11,14V10q0-2.07 1.46-3.54T16,5h1.15L15.58,3.42L17,2l4,4l-4,4L15.58,8.6L17.15,7H16q-1.25,0-2.13,0.88T13,10v4q0,1.82-1.17,3.21T8.85,18.93q-0.3,0.93-1.09,1.5T6,21ZM4.4,9L3,7.6L4.58,6L3,4.42L4.4,3L6,4.6L7.58,3L9,4.42L7.4,6L9,7.6L7.58,9L6,7.43L4.4,9Z" />
    </svg>
  );
}
