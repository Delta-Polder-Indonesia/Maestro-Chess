import { petakDariFen } from "./logikaBerkas.js";

/**
 * Papan pratinjau 8×8 dari FEN — renderer statis untuk melihat posisi
 * langkah terpilih, tanpa interaksi petak (klik/seret biar milik papan analisa).
 */
export default function PapanPratinjau({ fen }) {
  const petak = petakDariFen(fen);
  return (
    <div
      data-uji="berkas-papan"
      aria-hidden="true"
      className="grid aspect-square w-full select-none grid-cols-8 grid-rows-8 overflow-hidden rounded-borderRoundness border border-border"
    >
      {petak.map((isi, index) => {
        const baris = Math.floor(index / 8);
        const terang = (baris + index) % 2 === 0;
        return (
          <div
            key={index}
            className={`flex items-center justify-center leading-none text-[clamp(14px,2vw,26px)] ${terang ? "bg-[#e9ecef]" : "bg-[#868e96]"}`}
          >
            {isi ? (
              <span className={isi.putih
                ? "text-white drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.85)]"
                : "text-[#141517] drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]"}
              >
                {isi.glif}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
