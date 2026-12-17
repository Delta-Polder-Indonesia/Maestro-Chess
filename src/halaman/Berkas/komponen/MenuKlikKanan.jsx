/**
 * Menu klik kanan untuk baris berkas (pintasan Delete di En Croissant):
 * dua aksi saja — Buka (mata) dan Hapus (merah, konfirmasi dulu).
 * Menutup diri saat klik di luar atau tombol Esc (guard DOM untuk uji node).
 */
import { useEffect, useRef } from "react";
import { IkonMata, IkonSampah } from "../../../components/svg/index.js";

/**
 * @param {object} p
 * @param {{x: number, y: number}} p.titik posisi klik (clientX/Y)
 * @param {Array<{label: string, ikon: string, bahaya?: boolean, onPilih: Function, dataUji?: string}>} p.items
 * @param {Function} p.onTutup
 */
export default function MenuKlikKanan({ titik, items, onTutup }) {
  const rujukan = useRef(null);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const klikLuar = (peristiwa) => {
      if (rujukan.current && !rujukan.current.contains(peristiwa.target)) onTutup();
    };
    const tekanEsc = (peristiwa) => {
      if (peristiwa.key === "Escape") onTutup();
    };
    document.addEventListener("mousedown", klikLuar);
    document.addEventListener("keydown", tekanEsc);
    return () => {
      document.removeEventListener("mousedown", klikLuar);
      document.removeEventListener("keydown", tekanEsc);
    };
  }, [onTutup]);

  const kiri = typeof window !== "undefined" && titik.x > window.innerWidth - 176 ? titik.x - 176 : titik.x;
  const atas = typeof window !== "undefined" && titik.y > window.innerHeight - 96 ? titik.y - 96 : titik.y;

  return (
    <div
      ref={rujukan}
      role="menu"
      className="fixed z-50 min-w-40 rounded-borderRoundness border border-border bg-backgroundBox py-1 shadow-lg"
      style={{ left: kiri, top: atas }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          data-uji={item.dataUji}
          onClick={() => {
            onTutup();
            item.onPilih();
          }}
          className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-backgroundBoxHover ${
            item.bahaya ? "text-error" : "text-foreground"
          }`}
        >
          {item.ikon === "buka" ? (
            <IkonMata className="h-4 w-4" />
          ) : (
            <IkonSampah className="h-4 w-4" />
          )}
          {item.label}
        </button>
      ))}
    </div>
  );
}
