/**
 * Layar pra-permainan Rush Teka-teki — FULL LAYAR.
 * Pemilihan durasi 3/5 menit lalu tombol MULAI RUSH.
 * Hanya presentasi; semua state (durasi, mulai) dikelola di TekaTeki.jsx.
 */
export default function LayarPraRush({ t, durasiRush, onPilihDurasi, onMulai }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 bg-[#121212] text-white select-none p-6">
      {/* Header: judul + ikon puzzle, tertusuk di tengah */}
      <div className="flex items-center justify-center gap-4">
        <span className="text-4xl">🧩</span>
        <div className="text-center">
          <div className="text-4xl font-extrabold text-foreground tracking-tight">
            {t("tekaTeki.rush.judul")}
          </div>
          <p className="mt-1 text-base leading-snug text-[#9e9b95]">
            {t("tekaTeki.rush.tagline")}
          </p>
        </div>
      </div>
      {/* Pemilihan durasi: label + dua kartu 3/5 menit */}
      <div className="flex flex-col items-center gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#9e9b95]">
          {t("tekaTeki.rush.durasiLabel")}
        </p>
        <div className="flex gap-6">
          {[3, 5].map((menit) => {
            const aktif = durasiRush === menit;
            const kelasDasar = "cursor-pointer rounded-xl border-2 px-8 py-10 flex flex-col items-center justify-center transition-colors duration-150 min-w-[160px]";
            const kelas = aktif
              ? kelasDasar + " border-[#81b64c] bg-[#2e3229] text-[#81b64c]"
              : kelasDasar + " border-[#3c3a36] bg-[#302e2b] text-white hover:border-[#4d4b46] hover:bg-[#363430]";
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
                <span className="text-6xl font-extrabold tabular-nums leading-none mb-2">
                  {menit}
                </span>
                <span className="text-sm font-bold uppercase tracking-[0.08em] text-[#9e9b95]">
                  {t("tekaTeki.rush.menitSingkat")}
                </span>
              </label>
            );
          })}
        </div>
      </div>
      {/* Tombol Mulai Rush */}
      <button
        type="button"
        onClick={onMulai}
        className="w-full max-w-xs cursor-pointer rounded-xl bg-[#81b64c] px-10 py-5 text-xl font-extrabold uppercase tracking-[0.05em] text-[#1e1d1a] shadow-[0_6px_0_#5d8734] transition-all duration-150 hover:bg-[#8ec456] active:translate-y-[3px] active:shadow-[0_3px_0_#5d8734] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#81b64c]/60 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("tekaTeki.rush.mulai")}
      </button>
    </div>
  );
}
