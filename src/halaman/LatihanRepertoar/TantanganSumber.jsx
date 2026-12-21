// UI disalin dari ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba).
import { PapanTekaTeki } from "./sumberBersama.jsx";
import { BATAS_WAKTU_LANGKAH_MS, KARTU, LENCANA, TOMBOL_SEKUNDER, TOMBOL_UTAMA } from "./sumberKonstanta.js";

const KARTU_STATISTIK = "rounded-[6px] border border-borderKartu bg-backgroundBox p-3";

export default function TantanganSumber({ model }) {
const { t, pp, setTampilan, keluarTantangan, fen, langkahAkhir, terpilih, sasaran, tantangan, setTantangan, detikTantangan, rekorTantangan, tanda, tandaPetak, tandaPanah, hapusSemuaTanda, cobaLagiTantangan, pilihPetakTantangan, jawabTantangan } = model;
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
              className={`${KARTU} flex min-w-0 flex-col gap-5 self-start p-4 text-sm text-foreground sm:p-6`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`${LENCANA} bg-backgroundBoxBoxHighlighted/15 text-backgroundBoxBoxHighlighted`}>
                      {tantangan.eco || "—"}
                    </span>
                    <span className={`${LENCANA} bg-backgroundBoxBox text-foregroundGrey`}>
                      {sisiTantangan}
                    </span>
                    <span className={`${LENCANA} bg-backgroundBoxBox text-foregroundGrey`}>
                      {t("papan.repertoarTantanganJudul")}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold leading-tight text-foregroundHighlighted">{tantangan.nama}</h2>
                  <p className="mt-1 text-xs text-foregroundGrey">
                    {t("papan.repertoarSisiDimainkan", { sisi: sisiTantangan })}
                  </p>
                </div>
                {!hasil && keluarTantangan && (
                  <button type="button" onClick={keluarTantangan} className={`${TOMBOL_SEKUNDER} shrink-0 px-2.5 py-1.5 text-[11px]`}>
                    {t("papan.repertoarKeluar")}
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-foregroundGrey">
                    {t("papan.repertoarTantanganLangkah", { sekarang: nomorSoal, total: jumlahSoal })}
                  </span>
                  <span
                    role="timer"
                    className={`text-sm font-bold ${persenWaktu <= 30 && !hasil ? "text-amber-300" : "text-backgroundBoxBoxHighlighted"}`}
                  >
                    {t("papan.repertoarTantanganSisa", { detik: detikTantangan })}
                  </span>
                </div>
                <div aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-backgroundTrack">
                  <div
                    className={`h-full rounded-full transition-[width] duration-200 ${persenWaktu <= 30 && !hasil ? "bg-amber-400" : "bg-backgroundBoxBoxHighlighted"}`}
                    style={{ width: `${persenWaktu}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className={KARTU_STATISTIK}>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-foregroundGrey">
                    {t("papan.repertoarTantanganStreak")}
                  </p>
                  <p className="mt-1 text-base font-bold text-foregroundHighlighted">{tantangan.streak}</p>
                </div>
                <div className={KARTU_STATISTIK}>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-foregroundGrey">
                    {t("papan.repertoarTantanganPoin")}
                  </p>
                  <p className="mt-1 text-base font-bold text-backgroundBoxBoxHighlighted">{tantangan.poin}</p>
                </div>
              </div>

              <p className="text-[11px] text-foregroundGrey">
                {t("papan.repertoarTantanganRekor", {
                  streak: Math.max(rekorTantangan.streakTerbaik, tantangan.streakTerbaik),
                  poin: Math.max(rekorTantangan.poin, tantangan.poin),
                })}
              </p>

              {hasil ? (
                <div
                  data-hasil-tantangan
                  aria-live="polite"
                  className="flex flex-col gap-3 rounded-xl border border-borderKartu bg-backgroundBox p-3"
                >
                  <p className="text-sm font-bold text-foregroundHighlighted">
                    {hasil.selesai
                      ? t("papan.repertoarTantanganBerhasil")
                      : teksAlasan}
                  </p>
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-foregroundGrey">
                        {t("papan.repertoarAkurasi")}
                      </dt>
                      <dd className="font-bold text-foregroundHighlighted">
                        {t("papan.repertoarTantanganAkurasi", { persen: hasil.akurasi })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-foregroundGrey">
                        {t("papan.repertoarTantanganStreak")}
                      </dt>
                      <dd className="font-bold text-foregroundHighlighted">{hasil.streakTerbaik}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-foregroundGrey">
                        {t("papan.repertoarTantanganPoin")}
                      </dt>
                      <dd className="font-bold text-backgroundBoxBoxHighlighted">{hasil.poin}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase tracking-wide text-foregroundGrey">
                        {t("papan.repertoarProgresLatihan")}
                      </dt>
                      <dd className="font-bold text-foregroundHighlighted">
                        {hasil.benar}
                        <span className="text-xs font-semibold text-foregroundGrey">
                          {" / "}
                          {hasil.total}
                        </span>
                      </dd>
                    </div>
                  </dl>
                  {rekorTantangan.baru && (
                    <p className="text-xs font-bold text-backgroundBoxBoxHighlighted">
                      {t("papan.repertoarTantanganRekorBaru")}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={cobaLagiTantangan}
                      className={`${TOMBOL_UTAMA} px-3 py-2.5`}
                    >
                      {t("papan.repertoarTantanganCobaLagi")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (keluarTantangan) keluarTantangan();
                        else {
                          setTampilan(tantangan.asal);
                          setTantangan(null);
                        }
                      }}
                      className={`${TOMBOL_SEKUNDER} px-3 py-2.5`}
                    >
                      {t("papan.repertoarKembali")}
                    </button>
                  </div>
                </div>
              ) : (
                <div aria-live="polite" className="flex flex-col gap-1.5">
                  <p className="rounded-[6px] border border-borderKartu bg-backgroundBox px-3 py-2.5 text-sm text-foreground">
                    {t("papan.repertoarInstruksi")}
                  </p>
                  <p className="text-[11px] leading-relaxed text-foregroundGrey">
                    {t("papan.repertoarTantanganDeskripsi", {
                      detik: Math.round(BATAS_WAKTU_LANGKAH_MS / 1000),
                    })}
                  </p>
                </div>
              )}

              <p className="border-t border-borderKartu pt-3 text-[11px] leading-relaxed text-foregroundGrey">
                {t("papan.repertoarJadwalLokal")}
              </p>
            </aside>
          </div>
        </div>
      </section>
      </>);
}
