// UI disalin dari ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba).
import { useId, useState } from "react";
import { PapanTekaTeki } from "./sumberBersama.jsx";
import { WARNA_PETUNJUK } from "./sumberKonstanta.js";
export default function LatihanSumber({ model }) {
const { t, pp, kembaliSetelahLatihan, kartuAktif, fen, langkahAkhir, terpilih, sasaran, statusLatihan, langkahSalah, menyimpan, massalAktif, antreanMassal, tanda, tandaPetak, tandaPanah, hapusSemuaTanda, pilihPetak, jawabLangkah, nilaiKartu, sesiLatihan } = model;
const [tabAktif, setTabAktif] = useState("latihan");
const idTab = useId();
const daftarTab = ["latihan", "langkah", "progres"];
function navigasiTab(event, indeks) {
  let tujuan;
  if (event.key === "ArrowRight") tujuan = (indeks + 1) % daftarTab.length;
  else if (event.key === "ArrowLeft") tujuan = (indeks + daftarTab.length - 1) % daftarTab.length;
  else if (event.key === "Home") tujuan = 0;
  else if (event.key === "End") tujuan = daftarTab.length - 1;
  else return;
  event.preventDefault();
  setTabAktif(daftarTab[tujuan]);
  event.currentTarget.parentElement.querySelectorAll("[role=tab]")[tujuan].focus();
}
const sisiAktif = sesiLatihan?.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam");
return (<>
      <section aria-label={t("papan.repertoarJudul")} className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        <div
          data-bungkus-latihan
          className="mx-auto flex w-full max-w-[1200px] min-h-0 flex-col gap-4 p-3 sm:gap-5 sm:p-4 lg:h-full"
        >
          {/* Lebar kolom mengikuti papan agar tidak menyisakan ruang kosong sebelum dasbor. */}
          <div className="grid min-h-0 min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,min(520px,calc(100dvh-100px)))_minmax(0,1fr)] lg:flex-1 lg:gap-5">
            <div
              data-kolom-papan
              className="mx-auto flex w-full max-w-[520px] min-w-0 flex-col lg:mx-0"
            >

              {(kartuAktif || statusLatihan === "selesai") && (
                <div data-papan-latihan className="relative w-full min-w-0">
                  <PapanTekaTeki
                    fen={fen}
                    orientasi={kartuAktif?.warna ?? sesiLatihan?.warna ?? "w"}
                    terpilih={terpilih}
                    sasaran={sasaran}
                    langkahAkhir={langkahAkhir}
                    terkunci={statusLatihan !== "menunggu"}
                    membeku={false}
                    tanda={tanda}
                    setBidak={pp.bidak}
                    tema={pp.warnaPapan}
                    tampilKoordinat={pp.tampilKoordinat ?? "tepi"}
                    tampilTitikLangkah={pp.tampilTitikLangkah !== false}
                    sorotLangkahAkhir={pp.sorotLangkahAkhir !== false}
                    onKlik={(square) => {
                      if (terpilih && sasaran.includes(square)) jawabLangkah(terpilih, square);
                      else pilihPetak(square);
                    }}
                    onJatuh={jawabLangkah}
                    onTandaPetak={tandaPetak}
                    onTandaPanah={tandaPanah}
                    onHapusTanda={hapusSemuaTanda}
                  />
                </div>
              )}
            </div>

            {/* Dasbor latihan: identitas, progres, posisi, akurasi, petunjuk,
                riwayat langkah, dan target. */}
            <aside
              data-dasbor-latihan
              className="flex min-h-0 min-w-0 flex-col gap-4 self-start lg:max-h-full lg:overflow-y-auto lg:[scrollbar-gutter:stable] lg:[&>*]:shrink-0 rounded-2xl border border-[#312e2b] bg-[#211f1c] p-4 text-sm text-gray-200 shadow-[0_18px_45px_-30px_rgba(0,0,0,0.9)] sm:p-5"
            >
              {massalAktif && (
                <div
                  data-latihan-massal
                  className="flex flex-col gap-1 rounded-xl border border-[#3f5a26] bg-[#243016] px-3 py-2"
                >
                  <p className="text-xs font-bold text-[#cfe8a6]">{t("papan.repertoarMassal")}</p>
                  <p className="text-[11px] text-gray-300">
                    {t("papan.repertoarMassalSisa", {
                      jumlah: Math.max(0, antreanMassal.length - (kartuAktif ? 1 : 0)),
                    })}
                  </p>
                </div>
              )}

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[#2c2926] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#a3d168]">
                    {sesiLatihan?.eco || "—"}
                  </span>
                  <span className="rounded bg-[#2c2926] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gray-300">
                    {sisiAktif}
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-bold leading-tight text-white">
                  {sesiLatihan?.nama || t("papan.repertoarSesi")}
                </h2>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    {t("papan.repertoarProgresLatihan")}
                  </span>
                  <span className="text-sm font-bold text-[#a3d168]">
                    {sesiLatihan?.persen ?? 0}%
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={t("papan.repertoarProgresLatihan")}
                  aria-valuenow={sesiLatihan?.persen ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-[#312e2b]"
                >
                  <div
                    className="h-full rounded-full bg-[#81b64c] transition-[width] duration-500"
                    style={{ width: `${sesiLatihan?.persen ?? 0}%` }}
                  />
                </div>
                <p className="text-[11px] text-gray-500">
                  {t("papan.repertoarJatuhTempo", { jumlah: sesiLatihan?.jatuhTempo ?? 0 })}
                </p>
              </div>

              <div role="tablist" aria-label={t("papan.repertoarTabLabel")} className="flex shrink-0 border-b border-[#363431]">
                {daftarTab.map((tab, indeks) => (
                  <button key={tab} id={`${idTab}-${tab}`} type="button" role="tab"
                    aria-selected={tabAktif === tab} aria-controls={`${idTab}-${tab}-panel`}
                    tabIndex={tabAktif === tab ? 0 : -1}
                    onClick={() => setTabAktif(tab)} onKeyDown={(event) => navigasiTab(event, indeks)}
                    className={`min-h-10 flex-1 border-b-2 px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#81b64c] ${tabAktif === tab ? "border-[#81b64c] text-[#a3d168]" : "border-transparent text-gray-400 hover:text-white"}`}>
                    {t(`papan.repertoarTab.${tab}`)}
                  </button>
                ))}
              </div>
              {tabAktif === "latihan" && (
                <div role="tabpanel" id={`${idTab}-latihan-panel`} aria-labelledby={`${idTab}-latihan`} tabIndex={0} className="flex min-w-0 flex-col gap-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#81b64c]">
                <div className="rounded-xl border border-[#312e2b] bg-[#262421] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                    {t("papan.repertoarPosisiSaatIni")}
                  </p>
                  <p className="mt-1 text-base font-bold text-white">
                    {sesiLatihan?.posisi ?? 0}
                    <span className="text-xs font-semibold text-gray-500">
                      {" / "}
                      {sesiLatihan?.total ?? 0}
                    </span>
                  </p>
                </div>
              <div className="flex flex-col gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                  {t("papan.repertoarPetunjuk")}
                </p>
                <div
                  aria-live="polite"
                  className={`rounded-xl border px-3 py-2.5 text-sm ${WARNA_PETUNJUK[statusLatihan] || WARNA_PETUNJUK.menunggu}`}
                >
                  {statusLatihan === "benar"
                    ? t("papan.repertoarJawabanBenar")
                    : statusLatihan === "salah"
                      ? t("papan.repertoarJawabanSalah")
                      : statusLatihan === "selesai"
                        ? massalAktif
                          ? t("papan.repertoarMassalSelesai")
                          : t("papan.repertoarSesiSelesai")
                        : t("papan.repertoarInstruksi")}
                  {statusLatihan === "salah" && (
                    <p className="mt-1 text-xs font-semibold text-amber-300">
                      {t("papan.repertoarJawaban", { san: kartuAktif?.expectedSan || "" })}
                      {langkahSalah ? ` (${langkahSalah})` : ""}
                    </p>
                  )}
                </div>

                {statusLatihan === "benar" && (
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["again", "papan.repertoarLagi"],
                      ["hard", "papan.repertoarSulit"],
                      ["good", "papan.repertoarBaik"],
                      ["easy", "papan.repertoarMudah"],
                    ].map(([nilai, label]) => (
                      <button
                        key={nilai}
                        type="button"
                        onClick={() => void nilaiKartu(nilai)}
                        disabled={menyimpan}
                        className="rounded-lg border border-[#363431] bg-[#262421] px-3 py-2 text-xs font-semibold text-gray-200 transition hover:border-[#81b64c] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {t(label)}
                      </button>
                    ))}
                  </div>
                )}
                {statusLatihan === "salah" && (
                  <button
                    type="button"
                    onClick={() => void nilaiKartu("again")}
                    disabled={menyimpan}
                    className="rounded-lg bg-[#81b64c] px-3 py-2.5 text-sm font-bold text-[#1e1c18] transition hover:bg-[#91c45a] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t("papan.repertoarUlangi")}
                  </button>
                )}

              </div>
                </div>
              )}
              {tabAktif === "langkah" && (
                <div role="tabpanel" id={`${idTab}-langkah-panel`} aria-labelledby={`${idTab}-langkah`} tabIndex={0} className="flex min-w-0 flex-col gap-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#81b64c]">
              <div className="flex flex-col gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                  {t("papan.repertoarRiwayatLangkah")}
                </p>
                {sesiLatihan?.riwayat.length ? (
                  <ol className="flex flex-wrap gap-1.5">
                    {sesiLatihan.riwayat.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-md border border-[#363431] bg-[#262421] px-2 py-1 text-[11px] font-semibold text-gray-200"
                      >
                        <span className="text-gray-500">{Math.floor(item.ply / 2) + 1}.</span>{" "}
                        {item.expectedSan}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-[11px] text-gray-500">{t("papan.repertoarRiwayatKosong")}</p>
                )}
              </div>
                </div>
              )}
              {tabAktif === "progres" && (
                <div role="tabpanel" id={`${idTab}-progres-panel`} aria-labelledby={`${idTab}-progres`} tabIndex={0} className="flex min-w-0 flex-col gap-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#81b64c]">
                <div className="rounded-xl border border-[#312e2b] bg-[#262421] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                    {t("papan.repertoarAkurasi")}
                  </p>
                  <p className="mt-1 text-base font-bold text-white">
                    {sesiLatihan?.akurasi === null || sesiLatihan?.akurasi === undefined
                      ? "—"
                      : `${sesiLatihan.akurasi}%`}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-snug text-gray-500">
                    {sesiLatihan?.dinilai
                      ? t("papan.repertoarAkurasiRincian", {
                          benar: sesiLatihan.benar,
                          total: sesiLatihan.dinilai,
                        })
                      : t("papan.repertoarAkurasiKosong")}
                  </p>
                </div>
              <div className="flex flex-col gap-1 rounded-xl border border-[#312e2b] bg-[#262421] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                  {t("papan.repertoarTarget")}
                </p>
                <p className="text-xs text-gray-300">
                  {t("papan.repertoarMatang", {
                    matang: sesiLatihan?.matang ?? 0,
                    total: sesiLatihan?.total ?? 0,
                  })}
                </p>
                <p className="text-xs text-gray-500">
                  {t("papan.repertoarJatuhTempo", { jumlah: sesiLatihan?.jatuhTempo ?? 0 })}
                </p>
              </div>

              <p className="border-t border-[#312e2b] pt-3 text-[11px] leading-relaxed text-gray-500">
                {t("papan.repertoarJadwalLokal")}
              </p>
                </div>
              )}
              {statusLatihan === "selesai" && (
                <button type="button" data-uji="repertoar-selesai-kembali" onClick={kembaliSetelahLatihan}
                  className="w-full rounded-lg bg-[#81b64c] px-3 py-2.5 text-sm font-bold text-[#1e1c18] transition hover:bg-[#91c45a]">
                  {t("papan.repertoarKembali")}
                </button>
              )}
            </aside>
          </div>
        </div>
      </section>
      </>);
}
