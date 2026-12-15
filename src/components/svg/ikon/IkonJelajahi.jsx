/** Ikon jelajah bersama; dekoratif secara bawaan, label opsional untuk pemakaian mandiri. */
export default function IkonJelajahi({ className = "h-6 w-6", ariaLabel, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      fill="currentColor"
      className={className}
      {...(ariaLabel ? { role: "img", "aria-label": ariaLabel } : { "aria-hidden": true })}
      {...props}
    >
      <path d="M12,22q-2.07,0-3.9-0.79q-1.82-0.79-3.17-2.14Q3.58,17.73 2.79,15.9T2,12Q2,9.92 2.79,8.1Q3.58,6.27 4.93,4.93Q6.28,3.57 8.1,2.79Q9.93,2 12,2q3.65,0 6.39,2.29t3.41,5.74H19.75Q19.28,8.2 18.04,6.76T15,4.6V5q0,0.82-0.59,1.41T13,7H11V9q0,0.42-0.29,0.71T10,10H8v2h2v3H9L4.2,10.2q-0.08,0.45-0.14,0.9T4,12q0,3.28 2.3,5.63T12,20v2Zm9.1-0.5l-3.2-3.2q-0.53,0.3-1.13,0.5T15.5,19q-1.88,0-3.19-1.31T11,14.5t1.31-3.19T15.5,10t3.19,1.31T20,14.5q0,0.67-0.2,1.28T19.3,16.9l3.2,3.2l-1.4,1.4Zm-3.82-5.23Q18,15.55 18,14.5t-0.72-1.78T15.5,12t-1.77,0.72T13,14.5t0.73,1.77T15.5,17t1.78-0.73Z" />
    </svg>
  );
}
