// UI disalin dari ChessClub, MIT © 2025–2026 Delta-Polder-Indonesia (Bintang Toba).
import RepertoarBaru from "./RepertoarBaru.jsx";
import { Back, PapanStatis } from "./sumberBersama.jsx";
import { IkonCari, IkonSampah } from "../../components/svg/ikon/IkonKontrolPanel.jsx";
import { IkonTrofiSelesai } from "../../components/svg/ikon/IkonModeTekaTeki.jsx";
import { KARTU, LENCANA, TOMBOL_AKSEN, TOMBOL_BAHAYA, TOMBOL_SEKUNDER, TOMBOL_UTAMA } from "./sumberKonstanta.js";

const KELAS_BIDANG =
  "rounded-[6px] border border-border bg-backgroundBox px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-foregroundGrey focus:border-backgroundBoxBoxHighlighted";

export default function KatalogSumber({ model }) {
const { t, pp, repertoar = [], buatRepertoar, bukaRepertoarKosong, aktif = true, sibuk = false, memuatKartu, tampilan, setTampilan, bukuSiap, memuatKatalogRepertoar, galatBuku, pencarian, setPencarian, jalurTerpilih, setJalurTerpilih, warnaLatihan, setWarnaLatihan, setPesan, setJalurAkanDihapus, indeksGaris, rekorPerJalur, muatKatalogRepertoar, bukaTambah, setBatasKatalog, jalurCocok, jalurTersaring, pratinjauJalur, teksLangkahPratinjau, daftarRepertoar, pembukaanTerpilih, garisAktif, bukaPembukaan, pindahGaris, tambahJalur, mulaiLatihan, mulaiLatihanMassal, mulaiTantangan, kembaliKeInduk, jumlahJatuhTempo } = model;

return (<>
    <div className="flex h-full min-h-0 flex-col overflow-y-auto p-4">
      {tampilan !== "koleksi" && <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-borderKartu pb-4">
        {/* Tombol kembali satu baris dengan judul. */}
        <div className="flex min-w-0 items-start gap-1.5">
          <button
            type="button"
            onClick={kembaliKeInduk}
            title={t("papan.repertoarKembali")}
            aria-label={t("papan.repertoarKembali")}
            className="-mt-1 shrink-0 rounded-[6px] p-1.5 text-foregroundGrey transition-colors hover:bg-backgroundBoxBox hover:text-foregroundHighlighted"
          >
            <Back />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-foregroundHighlighted">{t("papan.repertoarJudul")}</h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={model.onJelajah} className={TOMBOL_SEKUNDER}>
            {t("papan.repertoarJelajahBuku")}
          </button>
          <button
            type="button"
            onClick={() => {
              setTampilan("statistik");
              setPesan("");
            }}
            className={TOMBOL_SEKUNDER}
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
            className={TOMBOL_AKSEN}
          >
            {t("papan.repertoarMassalMulai", { jumlah: jumlahJatuhTempo })}
          </button>
          <button type="button" onClick={bukaTambah} className={TOMBOL_UTAMA}>
            {t("papan.repertoarTambahJalur")}
          </button>
        </div>
      </header>}


      {tampilan === "tambah" ? (
        <section className="mt-4 flex min-h-0 flex-1 flex-col gap-3">
          <div className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_180px]">
            <label className="flex flex-col gap-1 text-xs font-semibold text-foregroundGrey">
              {t("papan.repertoarCari")}
              <span className="relative block">
                <IkonCari className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foregroundGrey" />
                <input
                  type="search"
                  value={pencarian}
                  onChange={(event) => setPencarian(event.target.value)}
                  placeholder={t("papan.repertoarCariPlaceholder")}
                  className={`${KELAS_BIDANG} w-full pl-9`}
                />
              </span>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-foregroundGrey">
              {t("papan.repertoarWarna")}
              <select
                value={warnaLatihan}
                onChange={(event) => setWarnaLatihan(event.target.value)}
                className={`${KELAS_BIDANG} w-full`}
              >
                <option value="w">{t("papan.pvePutih")}</option>
                <option value="b">{t("papan.pveHitam")}</option>
              </select>
            </label>
          </div>

          {memuatKatalogRepertoar ? (
            <p className="rounded-[6px] border border-borderKartu bg-backgroundBox p-4 text-sm text-foregroundGrey">{t("papan.repertoarMemuatKatalogRepertoar")}</p>
          ) : galatBuku ? (
            <div className="rounded-[6px] border border-[color-mix(in_srgb,var(--lossRed)_40%,transparent)] bg-[color-mix(in_srgb,var(--lossRed)_10%,transparent)] p-4 text-sm text-foreground">
              <p>{t("papan.repertoarGagalMuat")}</p>
              <button type="button" onClick={() => void muatKatalogRepertoar()} className="mt-2 font-semibold text-backgroundBoxBoxHighlighted underline">
                {t("common.cobaLagi")}
              </button>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.8fr)]">
              <div
                data-katalog="pembukaan"
                className="min-h-[220px] overflow-y-auto rounded-xl border border-borderKartu bg-backgroundKartu"
              >
                {!bukuSiap ? null : jalurTersaring.length ? (
                  <ul>
                    {jalurTersaring.map((jalur) => (
                      <li key={jalur.id} className="border-b border-borderKartu last:border-0">
                        <button
                          type="button"
                          onClick={() => setJalurTerpilih(jalur)}
                          aria-pressed={jalurTerpilih?.id === jalur.id}
                          className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                            jalurTerpilih?.id === jalur.id
                              ? "bg-backgroundBoxBox text-foregroundHighlighted"
                              : "text-foreground hover:bg-backgroundBoxBoxHover"
                          }`}
                        >
                          <span className={`${LENCANA} shrink-0 bg-backgroundBoxBoxHighlighted/15 text-backgroundBoxBoxHighlighted`}>{jalur.eco}</span>
                          <span className="min-w-0 flex-1 truncate text-xs" title={jalur.nama}>{jalur.nama}</span>
                          <span className="shrink-0 text-[10px] text-foregroundGrey">
                            {t("papan.repertoarPlyPendek", { jumlah: jalur.moves.length })}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-4 text-sm text-foregroundGrey">{t("papan.repertoarTakAdaHasil")}</p>
                )}
                {bukuSiap && jalurCocok.length > jalurTersaring.length && (
                  <div className="border-t border-borderKartu p-2">
                    <button
                      type="button"
                      onClick={() => setBatasKatalog((batas) => batas + 60)}
                      className={`${TOMBOL_SEKUNDER} w-full`}
                    >
                      {t("papan.repertoarMuatLagi", {
                        ditampilkan: jalurTersaring.length,
                        jumlah: jalurCocok.length,
                      })}
                    </button>
                  </div>
                )}
              </div>

              <div className={`${KARTU} flex min-h-[220px] flex-col gap-3 p-4`}>
                {jalurTerpilih ? (
                  <>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`${LENCANA} bg-backgroundBoxBoxHighlighted/15 text-backgroundBoxBoxHighlighted`}>{jalurTerpilih.eco}</span>
                        <span className={`${LENCANA} bg-backgroundBoxBox text-foregroundGrey`}>
                          {warnaLatihan === "w" ? t("papan.pvePutih") : t("papan.pveHitam")}
                        </span>
                      </div>
                      <h2 className="mt-2 text-base font-bold text-foregroundHighlighted">{jalurTerpilih.nama}</h2>
                      <p className="mt-1 text-xs text-foregroundGrey">{t("papan.repertoarPly", { jumlah: jalurTerpilih.moves.length })}</p>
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
                        <figcaption className="w-full text-center font-mono text-[10px] leading-relaxed text-foregroundGrey">
                          {teksLangkahPratinjau}
                        </figcaption>
                      </figure>
                    )}

                    <button
                      type="button"
                      onClick={() => void tambahJalur()}
                      className={`${TOMBOL_UTAMA} w-full py-2.5 text-sm ${pratinjauJalur ? "" : "mt-auto"}`}
                    >
                      {t("papan.repertoarSimpanJalur")}
                    </button>
                  </>
                ) : (
                  <p className="my-auto text-center text-sm text-foregroundGrey">{t("papan.repertoarPilihJalur")}</p>
                )}
                <button
                  type="button"
                  onClick={() => setTampilan("koleksi")}
                  className={`${TOMBOL_SEKUNDER} w-full`}
                >
                  {t("papan.repertoarKembali")}
                </button>
              </div>
            </div>
          )}
        </section>
      ) : tampilan === "pembukaan" && pembukaanTerpilih && garisAktif ? (
        /*
         * Halaman pembukaan: papan pratinjau besar, identitas pembukaan,
         * progres, dan tombol mulai latihan.
         */
        <section
          aria-label={garisAktif.nama}
          className="mt-4 grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <div className="flex min-h-0 flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-[4px] bg-backgroundBox px-2 py-1 text-[11px] text-foregroundGrey">
                {t("papan.repertoarGaris", {
                  indeks: indeksGaris + 1,
                  total: pembukaanTerpilih.garis.length,
                })}
              </span>
            </div>

            <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-xl border border-borderKartu">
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
                  className={`${TOMBOL_SEKUNDER} px-3 py-1.5`}
                >
                  ←
                </button>
                <span className="text-[11px] text-foregroundGrey">
                  {pembukaanTerpilih.garis
                    .map((baris) => (baris.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam")))
                    .join(" · ")}
                </span>
                <button
                  type="button"
                  onClick={() => pindahGaris(1)}
                  aria-label={t("papan.repertoarGarisBerikutnya")}
                  className={`${TOMBOL_SEKUNDER} px-3 py-1.5`}
                >
                  →
                </button>
              </div>
            )}
          </div>

          <aside className={`${KARTU} flex flex-col gap-3 p-4 text-sm text-foreground`}>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`${LENCANA} bg-backgroundBoxBoxHighlighted/15 text-backgroundBoxBoxHighlighted`}>
                {garisAktif.eco || t("papan.repertoarSesi")}
              </span>
              <span className={`${LENCANA} bg-backgroundBoxBox text-foregroundGrey`}>
                {garisAktif.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam")}
              </span>
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-foregroundHighlighted">{garisAktif.nama}</h1>
              <p className="mt-1 text-xs text-foregroundGrey">
                {t("papan.repertoarSisiDimainkan", {
                  sisi: garisAktif.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam"),
                })}{" "}
                · {t("papan.repertoarJumlahPosisi", { jumlah: garisAktif.jumlah })}
              </p>
            </div>

            <div className="rounded-[6px] border border-borderKartu bg-backgroundBox p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-foregroundGrey">{t("papan.repertoarProgresLatihan")}</span>
                <span className="font-bold text-backgroundBoxBoxHighlighted">{garisAktif.persen}%</span>
              </div>
              <div
                role="progressbar"
                aria-label={t("papan.repertoarProgresLatihan")}
                aria-valuenow={garisAktif.persen}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-backgroundTrack"
              >
                <div
                  className="h-full rounded-full bg-backgroundBoxBoxHighlighted transition-[width] duration-300"
                  style={{ width: `${garisAktif.persen}%` }}
                />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-foregroundGrey">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${garisAktif.jatuhTempo ? "bg-backgroundBoxBoxHighlighted" : "bg-backgroundTrack"}`}
                />
                {t("papan.repertoarJatuhTempo", { jumlah: garisAktif.jatuhTempo })}
              </p>
            </div>

            <p className="text-[11px] leading-relaxed text-foregroundGrey">
              {t("papan.repertoarDetailAlur")}
            </p>

            {/* Repertoar bernama yang masih kosong dinyatakan terus terang di
                sini juga — bukan hanya di kartu koleksi — supaya tombol
                latihan/tantangan yang nonaktif punya alasan yang terbaca.
                Jalur tersimpan tidak pernah nol, jadi nol berarti metadata
                repertoar baru hasil ringkasan tampilan. */}
            {garisAktif.jumlah === 0 && (
              <p role="status" className="rounded-[6px] border border-borderKartu bg-backgroundBox p-3 text-[11px] leading-relaxed text-foregroundGrey">
                {t("papan.repertoarBaruTanpaJalur")}
              </p>
            )}

            <div className="mt-auto flex flex-col gap-2">
              <button
                type="button"
                disabled={!garisAktif.jatuhTempo}
                onClick={() => mulaiLatihan(garisAktif.lineId)}
                className={`${TOMBOL_UTAMA} w-full py-2.5 text-sm`}
              >
                {garisAktif.jatuhTempo ? t("papan.repertoarMulai") : t("papan.repertoarBelumJatuhTempo")}
              </button>
              {/* Tantangan selalu bisa dimulai: seluruh jalur dimainkan dari awal,
                  tidak menunggu kartu jatuh tempo dan tidak menyentuh jadwalnya. */}
              <button
                type="button"
                disabled={!garisAktif.daftarKartu.length}
                title={garisAktif.daftarKartu.length ? t("papan.repertoarTantanganMulai") : t("papan.repertoarTantanganKosong")}
                onClick={() => mulaiTantangan(garisAktif)}
                className={`${TOMBOL_AKSEN} w-full py-2.5 text-sm`}
              >
                {t("papan.repertoarTantanganMulai")}
              </button>
              <button
                type="button"
                onClick={() => setJalurAkanDihapus(garisAktif)}
                className={`${TOMBOL_BAHAYA} w-full`}
              >
                <IkonSampah className="h-3.5 w-3.5" />
                {t("papan.repertoarHapus")}
              </button>
            </div>
          </aside>
        </section>
      ) : (
        <section className="min-h-0 flex-1" aria-label={t("papan.repertoarJudul")}>
          {/* Judul dan aksi utama tetap terlihat tanpa baris header terpisah. */}
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-foregroundHighlighted">{t("papan.repertoarJudul")}</h1>
              <p className="mt-1 max-w-[560px] text-xs leading-relaxed text-foregroundGrey">{t("papan.repertoarAlurTigaLangkah")}</p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button type="button" onClick={model.onJelajah} className={TOMBOL_SEKUNDER}>
                {t("papan.repertoarJelajahBuku")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTampilan("statistik");
                  setPesan("");
                }}
                className={TOMBOL_SEKUNDER}
              >
                {t("papan.repertoarStatistik")}
              </button>
              {!memuatKartu && <RepertoarBaru t={t} aktif={aktif} sibuk={sibuk} kosong={!daftarRepertoar.length && !repertoar.length} onBuat={buatRepertoar} />}
              <button
                type="button"
                onClick={mulaiLatihanMassal}
                disabled={!jumlahJatuhTempo}
                title={
                  jumlahJatuhTempo
                    ? t("papan.repertoarMassalMulai", { jumlah: jumlahJatuhTempo })
                    : t("papan.repertoarMassalKosong")
                }
                className={TOMBOL_AKSEN}
              >
                {t("papan.repertoarMassalMulai", { jumlah: jumlahJatuhTempo })}
              </button>
              <button type="button" onClick={bukaTambah} className={TOMBOL_UTAMA}>
                {t("papan.repertoarTambahJalur")}
              </button>
            </div>
          </div>

          {memuatKartu ? (
            <p className="rounded-[6px] border border-borderKartu bg-backgroundBox p-4 text-sm text-foregroundGrey">{t("papan.repertoarMemuat")}</p>
          ) : !repertoar.length && !daftarRepertoar.length ? (
            <div className="rounded-xl border border-dashed border-borderKartu bg-backgroundBox p-8 text-center">
              <p className="text-sm font-bold text-foregroundHighlighted">{t("papan.repertoarKosong")}</p>
              <p className="mx-auto mt-1 max-w-[420px] text-xs leading-relaxed text-foregroundGrey">{t("papan.repertoarKosongDeskripsi")}</p>
            </div>
          ) : null}

          {repertoar.length > 0 && (
            <>
              <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-foregroundGrey">{t("papan.repertoarKoleksiJudul")}</h2>
              <ul className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {repertoar.map((item) => <li key={item.id} data-repertoar-kosong={item.id} className={`${KARTU} flex min-w-0 flex-col gap-3 p-4`}>
                  <div className="flex items-center gap-1.5">
                    <span className={`${LENCANA} bg-backgroundBoxBoxHighlighted/15 text-backgroundBoxBoxHighlighted`}>
                      {t(item.warna === "w" ? "papan.pvePutih" : "papan.pveHitam")}
                    </span>
                  </div>
                  <div>
                    <h3 className="break-words text-sm font-bold text-foregroundHighlighted">
                      <button type="button" onClick={() => bukaRepertoarKosong(item.id)} className="text-left hover:underline">{item.nama}</button>
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-foregroundGrey">{t("papan.repertoarBaruTanpaJalur")}</p>
                  </div>
                  <div className="mt-auto flex gap-2">
                    <button type="button" disabled={sibuk} onClick={() => bukaRepertoarKosong(item.id)} className={`${TOMBOL_SEKUNDER} flex-1`}>
                      {t("papan.repertoarBuka")}
                    </button>
                    <button type="button" disabled={sibuk} onClick={() => setJalurAkanDihapus({ lineId: item.id, nama: item.nama, jumlah: 0 })} className={TOMBOL_BAHAYA} title={t("papan.repertoarHapus")} aria-label={t("papan.repertoarHapus")}>
                      <IkonSampah className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>)}
              </ul>
            </>
          )}

          {!memuatKartu && daftarRepertoar.length > 0 && (
            <>
              <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-foregroundGrey">{t("papan.repertoarJalurTersimpan")}</h2>
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {daftarRepertoar.map((jalur) => (
                  <li
                    key={jalur.lineId}
                    data-kartu-repertoar={jalur.lineId}
                    className={`${KARTU} flex flex-col gap-3 p-4 transition-colors hover:border-borderHighlighted`}
                  >
                    {/* Papan mini + identitas: meniru kartu katalog pembukaan. */}
                    <div className="flex items-start gap-3">
                      <div className="w-[88px] shrink-0 overflow-hidden rounded-[6px] border border-borderKartu">
                        {jalur.fenAkhir ? (
                          <PapanStatis
                            fen={jalur.fenAkhir}
                            orientasi={jalur.warna}
                            setBidak={pp.bidak}
                            tema={pp.warnaPapan}
                            tampilKoordinat={pp.tampilKoordinat ?? "tepi"}
                            sorotLangkahAkhir={pp.sorotLangkahAkhir !== false}
                            ariaLabel={t("papan.repertoarPratinjau", { nama: jalur.nama })}
                          />
                        ) : (
                          <div className="aspect-square w-full bg-backgroundBox" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`${LENCANA} bg-backgroundBoxBoxHighlighted/15 text-backgroundBoxBoxHighlighted`}>{jalur.eco}</span>
                          <span className={`${LENCANA} bg-backgroundBoxBox text-foregroundGrey`}>
                            {jalur.warna === "w" ? t("papan.pvePutih") : t("papan.pveHitam")}
                          </span>
                        </div>
                        <h3 className="mt-1.5 line-clamp-2 text-sm font-bold text-foregroundHighlighted" title={jalur.nama}>
                          {jalur.nama}
                        </h3>
                        <p className="mt-1 text-[11px] text-foregroundGrey">
                          {t("papan.repertoarJumlahPosisi", { jumlah: jalur.jumlah })}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 rounded-[6px] border border-borderKartu bg-backgroundBox p-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-foregroundGrey">{t("papan.repertoarProgresLatihan")}</span>
                        <span className="font-bold text-backgroundBoxBoxHighlighted">{jalur.persen}%</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={t("papan.repertoarProgresLatihan")}
                        aria-valuenow={jalur.persen}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1.5 w-full overflow-hidden rounded-full bg-backgroundTrack"
                      >
                        <div
                          className="h-full rounded-full bg-backgroundBoxBoxHighlighted transition-[width] duration-300"
                          style={{ width: `${jalur.persen}%` }}
                        />
                      </div>
                      <p className="flex items-center gap-1.5 text-[11px] text-foregroundGrey">
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${jalur.jatuhTempo ? "bg-backgroundBoxBoxHighlighted" : "bg-backgroundTrack"}`}
                        />
                        {t("papan.repertoarJatuhTempo", { jumlah: jalur.jatuhTempo })}
                      </p>
                      {/* Rekor tantangan menempel di kartu, terpisah dari
                          progres SRS — sama seperti acuan "Latihan % /
                          Tantangan %", tapi tanpa mengubah jadwal. */}
                      {rekorPerJalur[jalur.lineId] && (
                        <p className="flex items-center gap-1.5 text-[11px] text-backgroundBoxBoxHighlighted" data-rekor-tantangan>
                          <IkonTrofiSelesai className="h-3.5 w-3.5" />
                          {t("papan.repertoarTantanganRekor", {
                            streak: Number(rekorPerJalur[jalur.lineId].streakTerbaik) || 0,
                            poin: Number(rekorPerJalur[jalur.lineId].poin) || 0,
                          })}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto flex gap-2">
                      <button
                        type="button"
                        onClick={() => bukaPembukaan(jalur)}
                        className={`${TOMBOL_UTAMA} flex-1 px-3 py-2`}
                      >
                        {t("papan.repertoarMulaiBelajar")}
                      </button>
                      <button
                        type="button"
                        onClick={() => mulaiTantangan(jalur)}
                        className={`${TOMBOL_AKSEN} px-3 py-2`}
                        title={t("papan.repertoarTantanganMulai")}
                      >
                        {t("papan.repertoarTantangan")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setJalurAkanDihapus(jalur)}
                        title={t("papan.repertoarHapus")}
                        aria-label={t("papan.repertoarHapus")}
                        className={`${TOMBOL_BAHAYA} px-2.5 py-2`}
                      >
                        <IkonSampah className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
    </>);
}
