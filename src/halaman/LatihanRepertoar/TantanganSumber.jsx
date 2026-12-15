// UI disalin dari ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba).
import { PapanTekaTeki } from "./sumberBersama.jsx";
import { BATAS_WAKTU_LANGKAH_MS } from "./sumberKonstanta.js";
export default function TantanganSumber({ model }) {
const { t, pp, setTampilan, fen, langkahAkhir, terpilih, sasaran, tantangan, setTantangan, detikTantangan, rekorTantangan, tanda, tandaPetak, tandaPanah, hapusSemuaTanda, cobaLagiTantangan, pilihPetakTantangan, jawabTantangan } = model;
const sisiTantangan = tantangan.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam");
const jumlahSoal = tantangan.soal.length;
const nomorSoal = Math.min(tantangan.indeks + 1, jumlahSoal);
const hasil = tantangan.selesai;
const persenWaktu = Math.max(
      0,
      Math.min(100, Math.round((detikTantangan * 1000 * 100) / BATAS_WAKTU_LANGKAH_MS)),
    );
const teksAlasan = hasil
      ? hasil.alasan === "waktu"
        ? t("papan.repertoarTantanganWaktu", { langkah: tantangan.jawabanSalah || "—" })
        : t("papan.repertoarTantanganSalah", { langkah: tantangan.jawabanSalah || "—" })
      : "";
return (<>
      <section aria-label={t("papan.repertoarTantanganJudul")} className="h-full min-h-0 overflow-y-auto">
        <div
          data-bungkus-tantangan
          className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 p-3 sm:gap-5 sm:p-4"
        >
          <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,min(520px,calc(100dvh-100px)))_minmax(0,1fr)] lg:gap-5">
            <div
              data-kolom-papan
              className="mx-auto flex w-full max-w-[520px] min-w-0 flex-col lg:mx-0"
            >

              <div data-papan-tantangan className="relative w-full min-w-0">
                <PapanTekaTeki
                  fen={fen}
                  orientasi={tantangan.warna}
                  terpilih={terpilih}
                  sasaran={sasaran}
                  langkahAkhir={langkahAkhir}
                  terkunci={Boolean(hasil)}
                  membeku={false}
                  tanda={tanda}
                  setBidak={pp.bidak}
                  tema={pp.warnaPapan}
                  tampilKoordinat={pp.tampilKoordinat ?? "tepi"}
                  tampilTitikLangkah={pp.tampilTitikLangkah !== false}
                  sorotLangkahAkhir={pp.sorotLangkahAkhir !== false}
                  onKlik={(square) => {
                    if (terpilih && sasaran.includes(square)) jawabTantangan(terpilih, square);
                    else pilihPetakTantangan(square);
                  }}
                  onJatuh={jawabTantangan}
                  onTandaPetak={tandaPetak}
                  onTandaPanah={tandaPanah}
                  onHapusTanda={hapusSemuaTanda}
                />
              </div>
            </div>

            {/* Dasbor tantangan: waktu, kemajuan langkah, rentetan, poin, rekor. */}
            <aside
              data-dasbor-tantangan
              className="flex min-w-0 flex-col gap-5 self-start rounded-2xl border border-[#312e2b] bg-[#211f1c] p-4 text-sm text-gray-200 shadow-[0_18px_45px_-30px_rgba(0,0,0,0.9)] sm:p-6"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#2c2926] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#a3d168]">
                    {tantangan.eco || "—"}
                  </span>
                  <span className="rounded bg-[#2c2926] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-300">
                    {sisiTantangan}
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-bold leading-tight text-white">{tantangan.nama}</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {t("papan.repertoarSisiDimainkan", { sisi: sisiTantangan })}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    {t("papan.repertoarTantanganLangkah", { sekarang: nomorSoal, total: jumlahSoal })}
                  </span>
                  <span
                    role="timer"
                    className={`text-sm font-bold ${persenWaktu <= 30 && !hasil ? "text-amber-300" : "text-[#a3d168]"}`}
                  >
                    {t("papan.repertoarTantanganSisa", { detik: detikTantangan })}
                  </span>
                </div>
                <div aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-[#312e2b]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ${persenWaktu <= 30 && !hasil ? "bg-amber-400" : "bg-[#81b64c]"}`}
                    style={{ width: `${persenWaktu}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#312e2b] bg-[#262421] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                    {t("papan.repertoarTantanganStreak")}
                  </p>
                  <p className="mt-1 text-base font-bold text-white">{tantangan.streak}</p>
                </div>
                <div className="rounded-xl border border-[#312e2b] bg-[#262421] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                    {t("papan.repertoarTantanganPoin")}
                  </p>
                  <p className="mt-1 text-base font-bold text-[#a3d168]">{tantangan.poin}</p>
                </div>
              </div>

              <p className="text-[11px] text-gray-500">
                {t("papan.repertoarTantanganRekor", {
                  streak: Math.max(rekorTantangan.streakTerbaik, tantangan.streakTerbaik),
                  poin: Math.max(rekorTantangan.poin, tantangan.poin),
                })}
              </p>

              {hasil ? (
                <div
                  data-hasil-tantangan
                  aria-live="polite"
                  className="flex flex-col gap-3 rounded-xl border border-[#312e2b] bg-[#262421] p-3"
                >
                  <p className="text-sm font-bold text-white">
                    {hasil.selesai
                      ? t("papan.repertoarTantanganBerhasil")
                      : teksAlasan}
                  </p>
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-gray-500">
                        {t("papan.repertoarAkurasi")}
                      </dt>
                      <dd className="font-bold text-white">
                        {t("papan.repertoarTantanganAkurasi", { persen: hasil.akurasi })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-gray-500">
                        {t("papan.repertoarTantanganStreak")}
                      </dt>
                      <dd className="font-bold text-white">{hasil.streakTerbaik}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-gray-500">
                        {t("papan.repertoarTantanganPoin")}
                      </dt>
                      <dd className="font-bold text-[#a3d168]">{hasil.poin}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-gray-500">
                        {t("papan.repertoarProgresLatihan")}
                      </dt>
                      <dd className="font-bold text-white">
                        {hasil.benar}
                        <span className="text-xs font-semibold text-gray-500">
                          {" / "}
                          {hasil.total}
                        </span>
                      </dd>
                    </div>
                  </dl>
                  {rekorTantangan.baru && (
                    <p className="text-xs font-bold text-[#a3d168]">
                      {t("papan.repertoarTantanganRekorBaru")}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={cobaLagiTantangan}
                      className="rounded-lg bg-[#81b64c] px-3 py-2.5 text-xs font-bold text-[#1e1c18] transition hover:bg-[#91c45a]"
                    >
                      {t("papan.repertoarTantanganCobaLagi")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTampilan(tantangan.asal);
                        setTantangan(null);
                      }}
                      className="rounded-lg border border-[#363431] bg-[#262421] px-3 py-2.5 text-xs font-semibold text-gray-200 transition hover:border-[#81b64c] hover:text-white"
                    >
                      {t("papan.repertoarKembali")}
                    </button>
                  </div>
                </div>
              ) : (
                <div aria-live="polite" className="flex flex-col gap-1.5">
                  <p className="rounded-xl border border-[#363431] bg-[#262421] px-3 py-2.5 text-sm text-gray-200">
                    {t("papan.repertoarInstruksi")}
                  </p>
                  <p className="text-[11px] leading-relaxed text-gray-500">
                    {t("papan.repertoarTantanganDeskripsi", {
                      detik: Math.round(BATAS_WAKTU_LANGKAH_MS / 1000),
                    })}
                  </p>
                </div>
              )}

              <p className="border-t border-[#312e2b] pt-3 text-[11px] leading-relaxed text-gray-500">
                {t("papan.repertoarJadwalLokal")}
              </p>
            </aside>
          </div>
        </div>
      </section>
      </>);
}
