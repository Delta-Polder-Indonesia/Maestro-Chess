// UI disalin dari ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba).
import { useState } from "react";
import { Back } from "./sumberBersama.jsx";
import { HARI_MS } from "./sumberKonstanta.js";
import { kelompokkanPerPembukaan, ringkasStatistik, susunDaftarRepertoar } from "./repertoarLogika.js";
export default function StatistikSumber({ model }) {
const { t, kartu, setTampilan, setPesan, sekarang, repertoar, rekorPerJalur } = model;
// Cakupan: "Semua repertoar" (kartu global) atau satu repertoar bernama —
// kartu milik repertoar bernama hanya dihitung untuk repertoar itu.
const [cakupan, setCakupan] = useState("");
const kartuCakupan = cakupan ? kartu.filter((item) => item.repertoarId === cakupan) : kartu;
const statistik = ringkasStatistik(kartuCakupan, { sekarang, rekor: rekorPerJalur });
const daftarPembukaan = kelompokkanPerPembukaan(susunDaftarRepertoar(kartuCakupan, sekarang));
const hariInterval = Math.round(statistik.intervalTertinggiMs / HARI_MS);
const hariTerakhir = statistik.ditinjauTerakhirMs
      ? Math.max(0, Math.round((sekarang - statistik.ditinjauTerakhirMs) / HARI_MS))
      : null;
const maksNilai = Math.max(1, ...Object.values(statistik.nilai));
const kartuAngka = [
      ["papan.repertoarStatJalur", statistik.jalur],
      ["papan.repertoarStatPosisi", statistik.posisi],
      ["papan.repertoarStatJatuhTempo", statistik.jatuhTempo],
      ["papan.repertoarStatMatang", statistik.matang],
    ];
return (<>
      <div
        data-statistik-repertoar
        className="flex h-full min-h-0 flex-col overflow-y-auto p-4"
      >
        <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-[#312e2b] pb-4">
          <div className="flex min-w-0 items-start gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTampilan("koleksi");
                setPesan("");
              }}
              title={t("papan.repertoarKembali")}
              aria-label={t("papan.repertoarKembali")}
              className="-mt-1 shrink-0 rounded-md p-1.5 text-gray-400 transition hover:bg-[#312e2b] hover:text-white"
            >
              <Back />
            </button>
            <h1 className="text-xl font-bold text-white">{t("papan.repertoarStatistikJudul")}</h1>
          </div>
          <select
            aria-label={t("papan.repertoarStatScope")}
            value={cakupan}
            onChange={(event) => setCakupan(event.target.value)}
            className="rounded-md border border-[#363431] bg-[#262421] px-3 py-2 text-xs font-semibold text-white outline-none transition focus:border-[#81b64c]"
          >
            <option value="">{t("papan.repertoarStatScopeSemua")}</option>
            {repertoar.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
          </select>
        </header>

        {!kartuCakupan.length ? (
          <p className="mt-6 rounded-lg border border-dashed border-[#45423d] bg-[#211f1c] px-4 py-8 text-center text-sm text-gray-400">
            {t("papan.repertoarStatistikKosong")}
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {kartuAngka.map(([kunci, nilai]) => (
                <div
                  key={kunci}
                  className="rounded-xl border border-[#312e2b] bg-[#211f1c] p-3"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                    {t(kunci)}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-white">{nilai}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="rounded-xl border border-[#312e2b] bg-[#211f1c] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                  {t("papan.repertoarAkurasi")}
                </p>
                <p className="mt-1 text-3xl font-bold text-[#a3d168]">
                  {statistik.akurasi === null ? "—" : `${statistik.akurasi}%`}
                </p>
                <p className="text-[11px] text-gray-500">
                  {statistik.dinilai
                    ? t("papan.repertoarAkurasiRincian", {
                        benar: statistik.benar,
                        total: statistik.dinilai,
                      })
                    : t("papan.repertoarAkurasiKosong")}
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                    {t("papan.repertoarStatNilai")}
                  </p>
                  {[
                    ["again", "papan.repertoarLagi"],
                    ["hard", "papan.repertoarSulit"],
                    ["good", "papan.repertoarBaik"],
                    ["easy", "papan.repertoarMudah"],
                  ].map(([nilai, label]) => (
                    <div key={nilai} className="flex items-center gap-2 text-[11px]">
                      <span className="w-12 shrink-0 text-gray-400">{t(label)}</span>
                      <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#312e2b]">
                        <span
                          className="block h-full rounded-full bg-[#81b64c]"
                          style={{ width: `${(statistik.nilai[nilai] / maksNilai) * 100}%` }}
                        />
                      </span>
                      <span className="w-6 shrink-0 text-right font-semibold text-gray-200">
                        {statistik.nilai[nilai]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#312e2b] bg-[#211f1c] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                  {t("papan.repertoarStatTantangan")}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-gray-500">
                      {t("papan.repertoarTantanganPoin")}
                    </p>
                    <p className="text-xl font-bold text-white">
                      {statistik.tantangan.poin}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-gray-500">
                      {t("papan.repertoarTantanganStreak")}
                    </p>
                    <p className="text-xl font-bold text-white">
                      {statistik.tantangan.streakTerbaik}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-col gap-1 border-t border-[#312e2b] pt-3 text-[11px] text-gray-500">
                  {hariInterval > 0 && (
                    <p>{t("papan.repertoarStatInterval", { jumlah: hariInterval })}</p>
                  )}
                  {hariTerakhir === null ? (
                    <p>{t("papan.repertoarStatBelumDitinjau")}</p>
                  ) : (
                    <p>{t("papan.repertoarStatTerakhir", { jumlah: hariTerakhir })}</p>
                  )}
                  <p>
                    {t("papan.repertoarJumlahJatuhTempo", { jumlah: statistik.jatuhTempo })}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#312e2b] bg-[#211f1c] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                {t("papan.repertoarStatPerPembukaan")}
              </p>
              <ul className="mt-3 flex flex-col gap-3">
                {daftarPembukaan.map((grup) => (
                  <li key={grup.kunci} className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-xs font-semibold text-gray-200">
                        {grup.nama}
                      </span>
                      <span className="shrink-0 text-[11px] text-gray-500">
                        {t("papan.repertoarJumlahPosisi", { jumlah: grup.jumlah })} ·{" "}
                        {t("papan.repertoarJatuhTempo", { jumlah: grup.jatuhTempo })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#312e2b]">
                        <span
                          className="block h-full rounded-full bg-[#81b64c]"
                          style={{ width: `${grup.persen}%` }}
                        />
                      </span>
                      <span className="w-9 shrink-0 text-right text-[11px] font-semibold text-[#a3d168]">
                        {grup.persen}%
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-[11px] leading-relaxed text-gray-500">
              {t("papan.repertoarJadwalLokal")}
            </p>
          </div>
        )}
      </div>
      </>);
}
