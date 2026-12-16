// UI disalin dari ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba).
import RepertoarBaru from "./RepertoarBaru.jsx";
import { Back, PapanStatis } from "./sumberBersama.jsx";
import { idJalurPembukaan } from "./repertoarLogika.js";
export default function KatalogSumber({ model }) {
const { t, pp, repertoar = [], buatRepertoar, aktif = true, sibuk = false, memuatKartu, tampilan, setTampilan, bukuSiap, memuatKatalogRepertoar, galatBuku, pencarian, setPencarian, jalurTerpilih, setJalurTerpilih, warnaLatihan, kartu, pilihRepertoar, setPesan, setJalurAkanDihapus, indeksGaris, muatKatalogRepertoar, bukaTambah, setBatasKatalog, jalurCocok, jalurTersaring, pratinjauJalur, teksLangkahPratinjau, daftarRepertoar, pembukaanAktif, pembukaanTerpilih, garisAktif, bukaPembukaan, pindahGaris, tambahJalur, mulaiLatihan, mulaiLatihanMassal, mulaiTantangan, kembaliKeInduk, jumlahJatuhTempo } = model;
const lineIdPratinjau = jalurTerpilih
  ? idJalurPembukaan({ eco: jalurTerpilih.eco, nama: jalurTerpilih.nama, warna: warnaLatihan })
  : null;
const sudahDitambahkan = Boolean(lineIdPratinjau && kartu.some((item) => item.lineId === lineIdPratinjau));

return (<>
    <div className="flex h-full min-h-0 flex-col overflow-y-auto p-4">
      <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-[#312e2b] pb-4">
        {/* Tombol kembali satu baris dengan judul; deskripsi menjorok sejajar judul. */}
        <div className="flex min-w-0 items-start gap-1.5">
          {tampilan !== "tambah" && (
            <button
              type="button"
              onClick={kembaliKeInduk}
              title={t("papan.repertoarKembali")}
              aria-label={t("papan.repertoarKembali")}
              className="-mt-1 shrink-0 rounded-md p-1.5 text-gray-400 transition hover:bg-[#312e2b] hover:text-white"
            >
              <Back />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-white">{t("papan.repertoarJudul")}</h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={model.onJelajah}
            className="rounded-md border border-[#363431] px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-[#312e2b] hover:text-white"
          >
            {t("papan.repertoarJelajahBuku")}
          </button>
          <button
            type="button"
            onClick={() => {
              setTampilan("statistik");
              setPesan("");
            }}
            className="rounded-md border border-[#363431] px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-[#312e2b] hover:text-white"
          >
            {t("papan.repertoarStatistik")}
          </button>
          <button
            type="button"
            onClick={mulaiLatihanMassal}
            disabled={!jumlahJatuhTempo}
            title={
              jumlahJatuhTempo
                ? t("papan.repertoarMassalMulai", { jumlah: jumlahJatuhTempo })
                : t("papan.repertoarMassalKosong")
            }
            className="rounded-md border border-[#81b64c] px-3 py-2 text-xs font-bold text-[#a3d168] transition hover:bg-[#2b3a22] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t("papan.repertoarMassalMulai", { jumlah: jumlahJatuhTempo })}
          </button>
          <button
            type="button"
            onClick={bukaTambah}
            className="rounded-md bg-[#81b64c] px-3 py-2 text-xs font-bold text-[#1e1c18] transition hover:bg-[#91c45a]"
          >
            {t("papan.repertoarTambahJalur")}
          </button>
        </div>
      </header>


      {!(tampilan === "pembukaan" && pembukaanTerpilih && garisAktif) ? (
        <section className="mt-4 flex min-h-0 flex-1 flex-col gap-3">
          <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_240px_auto]">
            <label className="flex flex-col gap-1 text-xs font-semibold text-gray-400">
              {t("papan.repertoarCari")}
              <input
                type="search"
                value={pencarian}
                onChange={(event) => setPencarian(event.target.value)}
                placeholder={t("papan.repertoarCariPlaceholder")}
                className="rounded-md border border-[#363431] bg-[#262421] px-3 py-2 text-sm text-gray-200 outline-none focus:border-[#81b64c]"
              />
            </label>
            <div className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-gray-400">
              {t("papan.repertoarAktif")}
              <div className="flex gap-2">
                <select
                  value={repertoar.some((item) => item.id === pembukaanAktif) ? pembukaanAktif : ""}
                  onChange={(event) => pilihRepertoar(event.target.value)}
                  disabled={!repertoar.length}
                  aria-label={t("papan.repertoarAktif")}
                  className="min-w-0 flex-1 rounded-md border border-[#363431] bg-[#262421] px-3 py-2 text-sm text-gray-200 outline-none focus:border-[#81b64c] disabled:opacity-50"
                >
                  <option value="">{t("papan.repertoarPilih")}</option>
                  {repertoar.map((item) => (
                    <option key={item.id} value={item.id}>{item.nama}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const repertoarDipilih = repertoar.find((item) => item.id === pembukaanAktif);
                    if (repertoarDipilih) setJalurAkanDihapus({ lineId: repertoarDipilih.id, nama: repertoarDipilih.nama, jumlah: 0 });
                  }}
                  disabled={!repertoar.some((item) => item.id === pembukaanAktif) || sibuk}
                  title={t("papan.repertoarHapus")}
                  aria-label={t("papan.repertoarHapus")}
                  className="shrink-0 rounded-md border border-[#363431] px-3 text-xs font-semibold text-gray-400 transition hover:border-red-800 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {t("papan.repertoarHapus")}
                </button>
              </div>
            </div>
            {!memuatKartu && (
              <RepertoarBaru t={t} aktif={aktif} sibuk={sibuk} kosong={!daftarRepertoar.length && !repertoar.length} onBuat={buatRepertoar} />
            )}
          </div>

          {memuatKatalogRepertoar ? (
            <p className="rounded-md bg-[#211f1c] p-4 text-sm text-gray-400">{t("papan.repertoarMemuatBuku")}</p>
          ) : galatBuku ? (
            <div className="rounded-md border border-red-900 bg-red-950/30 p-4 text-sm text-red-300">
              <p>{t("papan.repertoarGagalMuat")}</p>
              <button type="button" onClick={() => void muatKatalogRepertoar()} className="mt-2 underline">
                {t("common.cobaLagi")}
              </button>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.8fr)]">
              <div
                data-katalog="pembukaan"
                className="min-h-[220px] overflow-y-auto rounded-md border border-[#312e2b] bg-[#211f1c]"
              >
                {!bukuSiap ? null : jalurTersaring.length ? (
                  <ul>
                    {jalurTersaring.map((jalur) => (
                      <li key={jalur.id} className="border-b border-[#312e2b] last:border-0">
                        <button
                          type="button"
                          onClick={() => setJalurTerpilih(jalur)}
                          aria-pressed={jalurTerpilih?.id === jalur.id}
                          className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${
                            jalurTerpilih?.id === jalur.id
                              ? "bg-[#363431] text-white"
                              : "text-gray-300 hover:bg-[#2c2926]"
                          }`}
                        >
                          <span className="shrink-0 rounded bg-[#81b64c]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#a3d168]">{jalur.eco}</span>
                          <span className="min-w-0 flex-1 truncate text-xs" title={jalur.nama}>{jalur.nama}</span>
                          <span className="shrink-0 text-[10px] text-gray-500">
                            {t("papan.repertoarPlyPendek", { jumlah: jalur.moves.length })}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-4 text-sm text-gray-400">{t("papan.repertoarTakAdaHasil")}</p>
                )}
                {bukuSiap && jalurCocok.length > jalurTersaring.length && (
                  <div className="border-t border-[#312e2b] p-2">
                    <button
                      type="button"
                      onClick={() => setBatasKatalog((batas) => batas + 60)}
                      className="w-full rounded-md border border-[#363431] px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-[#2c2926] hover:text-white"
                    >
                      {t("papan.repertoarMuatLagi", {
                        ditampilkan: jalurTersaring.length,
                        jumlah: jalurCocok.length,
                      })}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex min-h-[220px] flex-col gap-3 rounded-md border border-[#312e2b] bg-[#211f1c] p-4">
                {jalurTerpilih ? (
                  <>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-[#a3d168]">{jalurTerpilih.eco}</p>
                      <h2 className="mt-1 text-base font-bold text-white">{jalurTerpilih.nama}</h2>
                      <p className="mt-2 text-xs text-gray-500">{t("papan.repertoarPly", { jumlah: jalurTerpilih.moves.length })}</p>
                    </div>

                    {/* Isi ruang kosong di tengah panel: posisi akhir jalur. */}
                    {pratinjauJalur && (
                      <figure className="mt-auto flex flex-col items-center gap-2">
                        <div className="w-full max-w-[210px]">
                          <PapanStatis
                            fen={pratinjauJalur.fen}
                            orientasi={warnaLatihan}
                            terakhir={pratinjauJalur.terakhir}
                            setBidak={pp.bidak}
                            tema={pp.warnaPapan}
                            tampilKoordinat={pp.tampilKoordinat ?? "tepi"}
                            sorotLangkahAkhir={pp.sorotLangkahAkhir !== false}
                            ariaLabel={t("papan.repertoarPratinjau", { nama: jalurTerpilih.nama })}
                          />
                        </div>
                        <figcaption className="w-full text-center font-mono text-[10px] leading-relaxed text-gray-500">
                          {teksLangkahPratinjau}
                        </figcaption>
                      </figure>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (sudahDitambahkan && lineIdPratinjau) bukaPembukaan({ ...jalurTerpilih, lineId: lineIdPratinjau });
                        else void tambahJalur();
                      }}
                      className={`rounded-md bg-[#81b64c] px-3 py-2.5 text-sm font-bold text-[#1e1c18] hover:bg-[#91c45a] ${pratinjauJalur ? "" : "mt-auto"}`}
                    >
                      {sudahDitambahkan ? t("papan.repertoarMulaiBelajar") : t("papan.repertoarSimpanJalur")}
                    </button>
                  </>
                ) : (
                  <p className="my-auto text-sm text-gray-500">{t("papan.repertoarPilihJalur")}</p>
                )}
              </div>
            </div>
          )}
        </section>
      ) : (
        /*
         * Halaman pembukaan bergaya "Garis 1/2": papan pratinjau besar,
         * identitas pembukaan, progres, dan tombol mulai latihan.
         */
        <section
          aria-label={garisAktif.nama}
          className="mt-4 grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <div className="flex min-h-0 flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-[#211f1c] px-2 py-1 text-[11px] text-gray-400">
                {t("papan.repertoarGaris", {
                  indeks: indeksGaris + 1,
                  total: pembukaanTerpilih.garis.length,
                })}
              </span>
            </div>

            <div className="mx-auto w-full max-w-[380px]">
              {garisAktif.fenAkhir ? (
                <PapanStatis
                  fen={garisAktif.fenAkhir}
                  orientasi={garisAktif.warna}
                  setBidak={pp.bidak}
                  tema={pp.warnaPapan}
                  tampilKoordinat={pp.tampilKoordinat ?? "tepi"}
                  sorotLangkahAkhir={pp.sorotLangkahAkhir !== false}
                  ariaLabel={t("papan.repertoarPratinjau", { nama: garisAktif.nama })}
                />
              ) : null}
            </div>

            {pembukaanTerpilih.garis.length > 1 && (
              <div className="mx-auto flex w-full max-w-[380px] items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => pindahGaris(-1)}
                  aria-label={t("papan.repertoarGarisSebelumnya")}
                  className="rounded-md border border-[#363431] px-3 py-1.5 text-xs text-gray-300 transition hover:bg-[#2c2926] hover:text-white"
                >
                  ←
                </button>
                <span className="text-[11px] text-gray-500">
                  {pembukaanTerpilih.garis
                    .map((baris) => (baris.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam")))
                    .join(" · ")}
                </span>
                <button
                  type="button"
                  onClick={() => pindahGaris(1)}
                  aria-label={t("papan.repertoarGarisBerikutnya")}
                  className="rounded-md border border-[#363431] px-3 py-1.5 text-xs text-gray-300 transition hover:bg-[#2c2926] hover:text-white"
                >
                  →
                </button>
              </div>
            )}
          </div>

          <aside className="flex flex-col gap-3 rounded-lg border border-[#312e2b] bg-[#211f1c] p-4 text-sm text-gray-200">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#a3d168]">
              {garisAktif.eco ? `${garisAktif.eco} · ` : ""}{garisAktif.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam")}
            </p>
            <h1 className="text-lg font-bold leading-tight text-white">{garisAktif.nama}</h1>
            <p className="text-xs text-gray-400">
              {t("papan.repertoarSisiDimainkan", {
                sisi: garisAktif.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam"),
              })}
            </p>
            <p className="text-xs text-gray-400">
              {t("papan.repertoarJumlahPosisi", { jumlah: garisAktif.jumlah })}
            </p>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-gray-400">{t("papan.repertoarProgresLatihan")}</span>
                <span className="font-semibold text-[#a3d168]">{garisAktif.persen}%</span>
              </div>
              <div
                role="progressbar"
                aria-label={t("papan.repertoarProgresLatihan")}
                aria-valuenow={garisAktif.persen}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 w-full overflow-hidden rounded-full bg-[#312e2b]"
              >
                <div
                  className="h-full rounded-full bg-[#81b64c] transition-[width] duration-300"
                  style={{ width: `${garisAktif.persen}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-500">
                {t("papan.repertoarJatuhTempo", { jumlah: garisAktif.jatuhTempo })}
              </p>
            </div>

            <button
              type="button"
              disabled={!garisAktif.jatuhTempo}
              onClick={() => mulaiLatihan(garisAktif.lineId)}
              className="mt-auto rounded-md bg-[#81b64c] px-3 py-2.5 text-sm font-bold text-[#1e1c18] hover:bg-[#91c45a] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {garisAktif.jatuhTempo ? t("papan.repertoarMulai") : t("papan.repertoarBelumJatuhTempo")}
            </button>
            {/* Tantangan selalu bisa dimulai: seluruh jalur dimainkan dari awal,
                tidak menunggu kartu jatuh tempo dan tidak menyentuh jadwalnya. */}
            <button
              type="button"
              disabled={!garisAktif.daftarKartu.length}
              onClick={() => mulaiTantangan(garisAktif)}
              className="rounded-md border border-[#81b64c] px-3 py-2.5 text-sm font-bold text-[#a3d168] transition hover:bg-[#2b3a22] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t("papan.repertoarTantanganMulai")}
            </button>
            <button
              type="button"
              onClick={() => setJalurAkanDihapus(garisAktif)}
              className="rounded-md border border-[#363431] px-3 py-2 text-xs text-gray-400 transition hover:border-red-800 hover:text-red-300"
            >
              {t("papan.repertoarHapus")}
            </button>
          </aside>
        </section>
      )}

      {/*
       * Konfirmasi sebelum menghapus. Progres latihan hanya ada di perangkat
       * ini, jadi satu klik tanpa konfirmasi berarti kehilangan jadwal yang
       * tidak bisa dikembalikan.
       */}
    </div>
    </>);
}
