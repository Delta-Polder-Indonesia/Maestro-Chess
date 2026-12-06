import { useEffect, useRef, useState } from "react";
import { PieceSVG } from "../../../components/svg/index.js";
import { useI18n } from "../../../lib/i18n.jsx";
import { pusatPetak } from "./geometriPapan.js";

const PILIHAN = ["q", "n", "r", "b"];

/** Jendela promosi menempel pada petak tujuan visual; aturan tetap di papan. */
export default function DialogPromosi({ warna, tujuan = "a8", orientasi = "w", setBidak, aktif = true, onPilih, onBatal }) {
  const { t } = useI18n();
  const wadah = useRef(null);
  const batalRef = useRef(onBatal);
  const sudahDipilih = useRef(false);
  const [tampil, setTampil] = useState(false);
  batalRef.current = onBatal;

  useEffect(() => {
    if (!aktif) return undefined;
    sudahDipilih.current = false;
    const pemicu = document.activeElement;
    const tombol = () => Array.from(wadah.current?.querySelectorAll("button") ?? []);
    tombol()[0]?.focus();
    const frame = typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => setTampil(true)) : null;
    function tekan(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation?.(); batalRef.current(); return; }
      if (e.key !== "Tab") return;
      const daftar = tombol();
      if (!daftar.length) return;
      const pertama = daftar[0];
      const terakhir = daftar[daftar.length - 1];
      const diDalam = !!wadah.current?.contains?.(document.activeElement);
      if (e.shiftKey && (!diDalam || document.activeElement === pertama)) { e.preventDefault(); terakhir.focus(); }
      else if (!e.shiftKey && (!diDalam || document.activeElement === terakhir)) { e.preventDefault(); pertama.focus(); }
    }
    document.addEventListener("keydown", tekan);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      document.removeEventListener("keydown", tekan);
      if (pemicu && typeof pemicu.focus === "function" && document.contains?.(pemicu)) pemicu.focus();
    };
  }, [aktif]);

  const { x, y } = pusatPetak(tujuan, orientasi);
  const kolom = Math.max(0, Math.min(7, Math.floor(x / 12.5)));
  const atas = y < 50;
  const terlihat = aktif && (tampil || typeof requestAnimationFrame !== "function");
  return (
    <div
      ref={wadah}
      role="dialog"
      aria-modal={aktif ? "true" : undefined}
      aria-hidden={!aktif}
      aria-label={t("tekaTeki.promosi.judul")}
      className={`absolute left-0 z-[90] flex h-[56.25%] w-[12.5%] overflow-hidden rounded-[6px] bg-white shadow-[0_12px_28px_rgba(0,0,0,0.35),0_0_0_1px_rgba(0,0,0,0.18)] transition-opacity duration-150 motion-reduce:transition-none ${atas ? "top-0 flex-col" : "bottom-0 flex-col-reverse"} ${terlihat ? "opacity-100" : "pointer-events-none opacity-0"}`}
      style={{ transform: `translateX(${kolom * 100}%)` }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {PILIHAN.map((tipe) => (
        <button
          key={tipe}
          type="button"
          disabled={!aktif}
          aria-label={t(`tekaTeki.promosi.${tipe}`)}
          title={t(`tekaTeki.promosi.${tipe}`)}
          onClick={(e) => {
            e.stopPropagation();
            if (!aktif || sudahDipilih.current) return;
            sudahDipilih.current = true;
            onPilih(tipe);
          }}
          className="flex h-[22.2222%] w-full shrink-0 items-center justify-center transition-colors hover:bg-[#e6ebe0] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-backgroundBoxBoxHighlighted"
        >
          <PieceSVG piece={tipe} color={warna} set={setBidak} size="100%" className="pointer-events-none h-[82%] w-[82%]" />
        </button>
      ))}
      <button
        type="button"
        disabled={!aktif}
        onClick={(e) => { e.stopPropagation(); if (aktif && !sudahDipilih.current) { sudahDipilih.current = true; onBatal(); } }}
        aria-label={t("tekaTeki.promosi.batal")}
        title={t("tekaTeki.promosi.batal")}
        className="flex min-h-0 w-full flex-1 items-center justify-center border-t border-black/10 bg-[#ececec] text-lg font-semibold text-[#4a4a4a] transition-colors hover:bg-[#dcdcdc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-backgroundBoxBoxHighlighted"
      >×</button>
    </div>
  );
}
