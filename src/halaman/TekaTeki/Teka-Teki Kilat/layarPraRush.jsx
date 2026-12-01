/**
 * Layar pra-permainan Rush Teka-teki — FULL LAYAR.
 * Pemilihan durasi 3/5 menit lalu tombol MULAI RUSH.
 * Hanya presentasi; semua state (durasi, mulai) dikelola di TekaTeki.jsx.
 * jangan merubah tampilanya lagi ini sudah saya perbaiki 
 */
import { gambar } from "../../../lib/asets.js";
import { DURASI_KILAT } from "./modeKilat.js";

export default function LayarPraRush({ t, durasiRush, onPilihDurasi, onMulai }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-[#121212] text-white select-none px-6 py-10">
      <div className="w-full max-w-xl flex flex-col gap-7">
        {/* Baris 1: ikon puzzle di kiri + judul & tagline */}
        <div className="flex items-center gap-4">
          <img
            src={gambar("images/TekaTeki/puzzle-piece.svg")}
            alt=""
            aria-hidden="true"
            className="w-20 h-20 shrink-0 object-contain"
          />
          <div className="text-left">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {t("tekaTeki.rush.judul")}
            </h1>
            <p className="mt-1 text-sm sm:text-base leading-snug text-[#9e9b95]">
              {t("tekaTeki.rush.tagline")}
            </p>
          </div>
        </div>

        {/* Baris 2: label + dua kartu durasi 3/5 menit */}
        <div className="flex flex-col gap-2.5">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#9e9b95]">
            {t("tekaTeki.rush.durasiLabel")}
          </p>
          <div className="grid grid-cols-2 gap-4">
            {DURASI_KILAT.map((menit) => {
              const aktif = durasiRush === menit;
              const kelasDasar =
                "group cursor-pointer rounded-lg border-2 px-6 py-5 flex flex-col items-center justify-center transition-colors duration-150 focus-within:ring-2 focus-within:ring-[#81b64c]/60";
              const kelas = aktif
                ? `${kelasDasar} border-[#81b64c] bg-[#121212] text-[#81b64c]`
                : `${kelasDasar} border-[#3c3a36] bg-[#121212] text-white hover:border-[#4d4b46] hover:bg-[#121212]`;

              return (
                <label key={menit} className={kelas}>
                  <input
                    type="radio"
                    name="durasiRush"
                    value={menit}
                    checked={aktif}
                    onChange={() => onPilihDurasi(menit)}
                    className="sr-only"
                  />
                  <span className="text-3xl font-extrabold tabular-nums leading-none mb-1.5">
                    {menit}
                  </span>
                  <span
                    className={`text-[11px] font-bold uppercase tracking-[0.08em] transition-colors ${
                      aktif ? "text-[#81b64c]" : "text-[#9e9b95] group-hover:text-[#b5b2ab]"
                    }`}
                  >
                    {t("tekaTeki.rush.menitSingkat")}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Baris 3: tombol Mulai Rush selebar kolom */}
        <button
          type="button"
          onClick={onMulai}
          className="w-full cursor-pointer rounded-lg bg-[#81b64c] px-8 py-4 text-base sm:text-lg font-extrabold uppercase tracking-[0.06em] text-[#121212] shadow-[0_4px_0_#5d8734] transition-all duration-150 hover:bg-[#8ec456] active:translate-y-[2px] active:shadow-[0_2px_0_#5d8734] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#81b64c]/70 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t("tekaTeki.rush.mulai")}
        </button>
      </div>
    </div>
  );
}