/** Ikon semua koleksi bersama; dekoratif secara bawaan, label opsional untuk pemakaian mandiri. */
export default function IkonSemuaKoleksi({ className = "h-6 w-6", ariaLabel, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      className={className}
      {...(ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": true })}
      {...props}
    >
      <path d="M4,6H20q-0.38,0-1.18,0Q18.03,6 17,6q-0.47,0-0.91,0T15.3,6q-0.47,0-1.35,0T12,6q-1.1,0-1.97,0T8.68,6Q8.33,6 7.89,6T7,6Q5.95,6 5.15,6T4,6ZM2,15V6Q2,5.18 2.59,4.59T4,4H20q0.83,0 1.41,0.59Q22,5.18 22,6v9H20V6H4v9H2Zm1,5q0-1.65 1.17-2.82T7,16q0.2,0 0.39,0.01t0.39,0.06q-0.92,0.78-1.46,1.78T5.58,20H3Zm4-5q-0.72,0-1.24-0.51q-0.51-0.51-0.51-1.24q0-0.73 0.51-1.24T7,11.5t1.24,0.51t0.51,1.24T8.24,14.49T7,15Zm0.1,5q0.35-1.73 1.71-2.86T12,16t3.19,1.14T16.9,20H7.1ZM12,14.5q-0.95,0-1.6-0.65t-0.65-1.6t0.65-1.6T12,10t1.6,0.65t0.65,1.6t-0.65,1.6T12,14.5ZM17,15q-0.72,0-1.24-0.51q-0.51-0.51-0.51-1.24q0-0.73 0.51-1.24T17,11.5q0.73,0 1.24,0.51t0.51,1.24t-0.51,1.24T17,15Zm1.43,5q-0.2-1.18-0.76-2.15t-1.44-1.78q0.2-0.05 0.39-0.06T17,16q1.65,0 2.83,1.18T21,20H18.43Z" />
    </svg>
  );
}
