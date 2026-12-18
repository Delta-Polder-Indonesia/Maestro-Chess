/**
 * Panel pemilihan bidak promosi varian. Berbeda dengan DialogPromosi papan
 * analisa (hanya Q/N/R/B), daftar huruf mengikuti langkah sah mesin —
 * Capablanca menyertakan Kanselir (C) dan Arskup (A). Muncul sebagai
 * dialog terpusat agar tetap terbaca pada papan berapa pun ukurannya.
 */
import { useEffect, useRef } from "react";
import { urlBidak } from "../../../components/chess/index.js";

export default function PromosiVariasi({ opsi = [], warna = "w", bidak, teksJudul, teksBatal, onPilih, onBatal }) {
  const wadah = useRef(null);

  useEffect(() => {
    if (!opsi.length) return undefined;
    const pemicu = document.activeElement;
    const tombol = () => Array.from(wadah.current?.querySelectorAll("button") ?? []);
    tombol()[0]?.focus();
    function tekan(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        onBatal();
        return;
      }
      if (e.key !== "Tab") return;
      const daftar = tombol();
      if (!daftar.length) return;
      const pertama = daftar[0];
      const terakhir = daftar[daftar.length - 1];
      const diDalam = !!wadah.current?.contains?.(document.activeElement);
      if (e.shiftKey && (!diDalam || document.activeElement === pertama)) {
        e.preventDefault();
        terakhir.focus();
      } else if (!e.shiftKey && (!diDalam || document.activeElement === terakhir)) {
        e.preventDefault();
        pertama.focus();
      }
    }
    document.addEventListener("keydown", tekan);
    return () => {
      document.removeEventListener("keydown", tekan);
      if (pemicu && typeof pemicu.focus === "function" && document.contains?.(pemicu)) pemicu.focus();
    };
  }, [opsi.length, onBatal]);

  if (!opsi.length) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/45 p-4"
      role="presentation"
      onPointerDown={(e) => {
        e.stopPropagation();
        onBatal();
      }}
    >
      <div
        ref={wadah}
        role="dialog"
        aria-modal="true"
        aria-label={teksJudul}
        data-testid="varian-promosi"
        className="flex flex-col gap-3 rounded-[8px] border border-border bg-backgroundBox p-4 shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <p className="text-sm font-semibold text-foreground">{teksJudul}</p>
        <div className="flex flex-wrap gap-2">
          {opsi.map((huruf) => (
            <button
              key={huruf}
              type="button"
              data-uji={`varian-promosi-${huruf}`}
              aria-label={huruf.toUpperCase()}
              onClick={() => onPilih(huruf)}
              className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-[6px] border border-border bg-backgroundBoxBox hover:bg-backgroundBoxBoxHighlighted focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted active:scale-95"
            >
              <img src={urlBidak(huruf, warna, bidak)} alt="" draggable={false} className="h-[80%] w-[80%] object-contain" />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onBatal}
          className="cursor-pointer rounded-[6px] border border-border px-3 py-2 text-[13px] font-medium text-foreground hover:bg-backgroundBoxBox focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted"
        >
          {teksBatal}
        </button>
      </div>
    </div>
  );
}
