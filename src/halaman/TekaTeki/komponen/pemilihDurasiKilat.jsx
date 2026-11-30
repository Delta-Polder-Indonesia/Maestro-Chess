/**
 * Pemilih durasi Teka-Teki Kilat — TAMPILAN DEPAN saja, diadopsi dari
 * WebCatur/ChessClub `TekaTekiRush.jsx`: dua kartu radio bernomor besar 3/5
 * dengan label kecil di bawahnya. Alur bermainnya tidak diambil dari sana;
 * timer/skor/pukulan mengikuti open-chess lewat `useSesiTekaTeki.js`.
 */
import { DURASI_KILAT } from "../logika/modeKilat.js";

export default function PemilihDurasiKilat({ t, durasi, onUbah, nama = "durasiRush" }) {
  return (
    <div data-uji="pemilih-durasi-kilat" className="shrink-0">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-foregroundGrey">
        {t("tekaTeki.kilat.durasiLabel")}
      </p>
      <div className="mt-2 flex gap-2.5">
        {DURASI_KILAT.map((menit) => {
          const aktif = Number(durasi) === menit;
          return (
            <label
              key={menit}
              className={`flex-1 cursor-pointer rounded-md border-2 px-3 py-2.5 text-center text-2xl font-extrabold tabular-nums transition ${
                aktif
                  ? "border-[#81b64c] text-[#b8dc8e]"
                  : "border-[#363236] text-slate-300 hover:border-slate-500"
              }`}
            >
              <input
                type="radio"
                name={nama}
                value={menit}
                checked={aktif}
                onChange={() => onUbah(menit)}
                className="sr-only"
              />
              {menit}
              <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                {t("tekaTeki.kilat.menitSingkat")}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
