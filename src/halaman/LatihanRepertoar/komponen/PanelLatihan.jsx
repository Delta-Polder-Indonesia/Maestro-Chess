/**
 * Tab "Latihan" — struktur mengikuti PracticePanel En Croissant (GPL-3.0:
 * ide/aturan saja, kode ditulis ulang): bilah progres deck, kartu statistik
 * sesi, keadaan siap/menunggu/benar/salah, panel nilai 1-4, serta tombol
 * tampilkan posisi, tampilkan log, dan atur ulang + modalnya.
 */
import { useState } from "react";
import DialogFormulir from "../../../components/ui/DialogFormulir.jsx";
import DialogKonfirmasi from "../../../components/ui/DialogKonfirmasi.jsx";
import {
  IkonChevronKanan,
  IkonKitab,
  IkonLangkahMaju,
  IkonLangkahMundur,
  IkonLingkaranCentang,
  IkonLingkaranSilang,
  IkonModeLatihan,
  IkonSemuaKoleksi,
  IkonGridLangkah,
  IkonSampah,
} from "../../../components/svg/index.js";
import { notasiPosisi } from "../logika/pohonRepertoar.js";
import { formatInterval, waktuTinjau } from "../logika/deckLogika.js";

/** Warna status EC: Unseen abu, Due kuning, Practiced biru. */
const WARNA_STATUS = {
  belum: "bg-[#868e96]/15 text-[#adb5bd]",
  jatuhTempo: "bg-[#f59f00]/15 text-[#f59f00]",
  dilatih: "bg-[#4dabf7]/15 text-[#4dabf7]",
};

/** Empat tombol nilai EC (lagi/sulit/baik/mudah) dengan warna EC. */
const NILAI = [
  { nilai: 1, kunci: "lagi", hint: "lagiHint", kelas: "border-[#fa5252]/40 text-[#fa5252] hover:bg-[#fa5252]/10" },
  { nilai: 2, kunci: "sulit", hint: "sulitHint", kelas: "border-[#fd7e14]/40 text-[#fd7e14] hover:bg-[#fd7e14]/10" },
  { nilai: 3, kunci: "baik", hint: "baikHint", kelas: "border-[#4dabf7]/40 text-[#4dabf7] hover:bg-[#4dabf7]/10" },
  { nilai: 4, kunci: "mudah", hint: "mudahHint", kelas: "border-[#81b64c]/40 text-[#81b64c] hover:bg-[#81b64c]/10" },
];

const WARNA_NILAI = {
  1: "bg-[#fa5252]/15 text-[#fa5252]",
  2: "bg-[#fd7e14]/15 text-[#fd7e14]",
  3: "bg-[#4dabf7]/15 text-[#4dabf7]",
  4: "bg-[#81b64c]/15 text-[#81b64c]",
};

function formatTanggal(ms, bahasa) {
  return new Date(ms).toLocaleString(bahasa === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * @param {object} p
 * @param {Function} p.t
 * @param {string} p.bahasa
 * @param {string} p.namaRepertoar
 * @param {object} p.statis statistikDeck
 * @param {object} p.sesi keadaan sesi latihan
 * @param {Array} p.posisi deck posisi
 * @param {Array} p.log log latihan
 * @param {boolean} p.pindahPosisi posisi papan menjauh dari kartu aktif
 * @param {object} p.handlers onMulai/onMulaiPenuh/onBerhenti/onNilai/onLanjut/
 *   onKeBangun/onKembaliPosisi/onPilihPosisi/onReset
 */
export default function PanelLatihan({
  t,
  bahasa,
  namaRepertoar,
  statis,
  sesi,
  posisi,
  log,
  pindahPosisi,
  onMulai,
  onMulaiPenuh,
  onBerhenti,
  onNilai,
  onLanjut,
  onKeBangun,
  onKembaliPosisi,
  onPilihPosisi,
  onReset,
}) {
  const [modal, setModal] = useState(null); // null | "posisi" | "log"
  const [resetTerkunci, setResetTerkunci] = useState(false);
  const adaSesi =
    sesi.fase !== "siap" || sesi.benar > 0 || sesi.salah > 0;
  const persen = (n) => (statis.total > 0 ? (n / statis.total) * 100 : 0);
  const kartuAktif = sesi.indeks != null ? posisi[sesi.indeks] : null;
  const jawaban = sesi.mode === "penuh" || !kartuAktif ? null : waktuTinjau(kartuAktif.card, new Date());

  return (
    <div data-uji="panel-latihan" className="flex h-full flex-col gap-3 overflow-y-auto p-3">
      {statis.total === 0 && (
        <div className="rounded-borderRoundness border border-border bg-backgroundBox p-3">
          <p className="text-sm text-foregroundGrey">{t("repertoar.latihan.tanpaLatihan1")}</p>
          <button
            type="button"
            data-uji="ke-bangun"
            onClick={onKeBangun}
            className="mt-2 rounded-borderRoundness border border-border bg-backgroundBoxDarker px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-backgroundBoxHover"
          >
            {t("repertoar.latihan.keBangun")}
          </button>
        </div>
      )}

      {statis.total > 0 && (
        <>
          {/* Progres deck: bilah tiga segmen + tiga kartu angka (EC). */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foregroundGrey">{t("repertoar.latihan.progres")}</span>
              <span className="text-foregroundGrey">{Math.round(persen(statis.dilatih))}%</span>
            </div>
            <div
              className="flex h-2 w-full overflow-hidden rounded-full bg-backgroundBoxDarker"
              role="img"
              aria-label={t("repertoar.latihan.progres")}
            >
              <div title={`${t("repertoar.latihan.dilatih")}: ${statis.dilatih}`} style={{ width: `${persen(statis.dilatih)}%` }} className="bg-[#4dabf7]" />
              <div title={`${t("repertoar.latihan.jatuhTempo")}: ${statis.jatuhTempo}`} style={{ width: `${persen(statis.jatuhTempo)}%` }} className="bg-[#f59f00]" />
              <div title={`${t("repertoar.latihan.belumDilihat")}: ${statis.belum}`} style={{ width: `${persen(statis.belum)}%` }} className="bg-[#868e96]" />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: "dilatih", nilai: statis.dilatih, kelas: "text-[#4dabf7]" },
                { label: "jatuhTempo", nilai: statis.jatuhTempo, kelas: "text-[#f59f00]" },
                { label: "belumDilihat", nilai: statis.belum, kelas: "text-foregroundGrey" },
              ].map((kartu) => (
                <div key={kartu.label} className="rounded-borderRoundness border border-border bg-backgroundBox p-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-foregroundGrey">
                    {t(`repertoar.latihan.${kartu.label}`)}
                  </p>
                  <p className={`text-lg font-bold ${kartu.kelas}`}>{kartu.nilai}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Kartu statistik sesi (muncul saat sesi aktif atau sudah ada jawaban). */}
          {adaSesi && (
            <div className="grid grid-cols-3 gap-1.5">
              <div className="rounded-borderRoundness border border-border bg-backgroundBox p-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-foregroundGrey">
                  {t("repertoar.latihan.sesiBenar")}
                </p>
                <p className="text-lg font-bold text-[#81b64c]">{sesi.benar}</p>
              </div>
              <div className="rounded-borderRoundness border border-border bg-backgroundBox p-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-foregroundGrey">
                  {t("repertoar.latihan.sesiSalah")}
                </p>
                <p className="text-lg font-bold text-[#fa5252]">{sesi.salah}</p>
              </div>
              <div className="rounded-borderRoundness border border-border bg-backgroundBox p-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-foregroundGrey">
                  {sesi.benar + sesi.salah > 0 ? t("repertoar.latihan.akurasi") : t("repertoar.latihan.rentetan")}
                </p>
                <p className={`text-lg font-bold ${sesi.benar + sesi.salah > 0 ? "text-[#20c997]" : "text-[#fd7e14]"}`}>
                  {sesi.benar + sesi.salah > 0
                    ? `${Math.round((sesi.benar / (sesi.benar + sesi.salah)) * 100)}%`
                    : sesi.rentetan}
                </p>
              </div>
            </div>
          )}

          {/* Siap: mulai latihan (jarak jatuh tempo) + latih seluruh repertoar. */}
          {sesi.fase === "siap" && (
            <div className="flex flex-col gap-2">
              {statis.jatuhTempo === 0 && statis.belum === 0 ? (
                <div className="rounded-borderRoundness border border-border bg-backgroundBox p-4 text-center">
                  <IkonLingkaranCentang className="mx-auto h-6 w-6 text-primary" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-foreground">{t("repertoar.latihan.semuaDilatih1")}</p>
                  <p className="mt-1 text-xs text-foregroundGrey">
                    {t("repertoar.latihan.semuaDilatih2", {
                      waktu: statis.berikutnya ? formatTanggal(statis.berikutnya, bahasa) : "—",
                    })}
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  data-uji="mulai-latihan"
                  onClick={onMulai}
                  className="flex w-full items-center justify-between rounded-borderRoundness bg-primary px-3 py-2.5 text-sm font-bold text-background hover:bg-primaryHover"
                >
                  <span className="flex items-center gap-2">
                    <IkonModeLatihan className="h-5 w-5" aria-hidden="true" />
                    {t("repertoar.latihan.mulaiLatihan")}
                  </span>
                  <span className="rounded-full bg-black/15 px-2 py-0.5 text-xs font-bold">
                    {statis.jatuhTempo + statis.belum}
                  </span>
                </button>
              )}
              <button
                type="button"
                data-uji="latihan-penuh"
                onClick={onMulaiPenuh}
                className="flex w-full items-center justify-between rounded-borderRoundness border border-border bg-backgroundBox px-3 py-2.5 text-sm font-medium text-foreground hover:bg-backgroundBoxHover"
              >
                <span className="flex items-center gap-2">
                  <IkonKitab className="h-5 w-5" aria-hidden="true" />
                  {t("repertoar.latihan.latihanPenuh")}
                </span>
                <span className="rounded-full bg-backgroundBoxDarker px-2 py-0.5 text-xs font-bold text-foregroundGrey">
                  {statis.total}
                </span>
              </button>
            </div>
          )}

          {/* Menunggu: buat langkahmu / berhenti — atau posisi papan menjauh. */}
          {sesi.fase === "menunggu" && (
            <div className="rounded-borderRoundness border border-border bg-backgroundBox p-3">
              {pindahPosisi ? (
                <div className="flex flex-col items-center gap-2 text-center">
                  <p className="text-sm text-foregroundGrey">{t("repertoar.latihan.pindahPosisi")}</p>
                  <button
                    type="button"
                    onClick={onKembaliPosisi}
                    className="flex items-center gap-1.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-backgroundBoxHover"
                  >
                    <IkonLangkahMundur className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("repertoar.latihan.kembaliPosisi")}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <p className="text-sm text-foregroundGrey">{t("repertoar.latihan.buatLangkah")}</p>
                  <button
                    type="button"
                    data-uji="berhenti"
                    onClick={onBerhenti}
                    className="rounded-borderRoundness px-2 py-1 text-xs font-semibold text-[#fa5252] hover:bg-[#fa5252]/10"
                  >
                    {t("repertoar.latihan.berhenti")}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Benar (mode ulangan): panel nilai 1-4 dengan jarak tinjauan. */}
          {sesi.fase === "benar" && sesi.mode !== "penuh" && (
            <div className="rounded-borderRoundness border border-border bg-backgroundBox p-3">
              <div className="flex items-center justify-center gap-2">
                <IkonLingkaranCentang className="h-5 w-5 text-[#81b64c]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#81b64c]">{t("repertoar.latihan.benar")}</span>
                {sesi.waktu != null && (
                  <span className="text-xs text-foregroundGrey">({(sesi.waktu / 1000).toFixed(1)}s)</span>
                )}
              </div>
              <p className="mt-2 text-center text-sm text-foregroundGrey">{t("repertoar.latihan.tanyakanSulit")}</p>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {NILAI.map((n) => (
                  <button
                    key={n.nilai}
                    type="button"
                    data-uji={`nilai-${n.kunci}`}
                    title={t(`repertoar.latihan.${n.hint}`)}
                    onClick={() => onNilai(n.nilai)}
                    className={`rounded-borderRoundness border px-1 py-1.5 text-center ${n.kelas}`}
                  >
                    <span className="block text-xs font-semibold">{t(`repertoar.latihan.${n.kunci}`)}</span>
                    <span className="block text-[10px] opacity-75">
                      {jawaban ? formatInterval(jawaban[n.nilai], new Date()) : ""}
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-center text-[10px] text-foregroundGrey">{t("repertoar.latihan.papanPintasan")}</p>
            </div>
          )}

          {/* Salah: langkah benar + Lanjut (spasi). */}
          {sesi.fase === "salah" && (
            <div className="rounded-borderRoundness border border-border bg-backgroundBox p-3 text-center">
              <div className="flex items-center justify-center gap-2">
                <IkonLingkaranSilang className="h-5 w-5 text-[#fa5252]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#fa5252]">{t("repertoar.latihan.salah")}</span>
              </div>
              <p className="mt-2 text-sm text-foregroundGrey">
                {t("repertoar.latihan.langkahBenar", { move: sesi.jawab ?? "—" })}
              </p>
              <button
                type="button"
                data-uji="lanjut"
                onClick={onLanjut}
                className="mt-2 flex items-center gap-1.5 mx-auto rounded-borderRoundness border border-border bg-backgroundBoxDarker px-3 py-1.5 text-xs font-medium text-foreground hover:bg-backgroundBoxHover"
              >
                <IkonLangkahMaju className="h-3.5 w-3.5" aria-hidden="true" />
                {t("repertoar.latihan.lanjut")}
              </button>
            </div>
          )}

          {/* Kaki panel: tampilkan posisi, tampilkan log, atur ulang. */}
          <div className="border-t border-border pt-2">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                data-uji="tampilkan-posisi"
                onClick={() => setModal("posisi")}
                className="flex items-center gap-1.5 rounded-borderRoundness px-2 py-1.5 text-xs text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foreground"
              >
                <IkonSemuaKoleksi className="h-3.5 w-3.5" aria-hidden="true" />
                {t("repertoar.latihan.tampilkanSemua")}
              </button>
              <button
                type="button"
                data-uji="tampilkan-log"
                onClick={() => setModal("log")}
                className="flex items-center gap-1.5 rounded-borderRoundness px-2 py-1.5 text-xs text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foreground"
              >
                <IkonGridLangkah className="h-3.5 w-3.5" aria-hidden="true" />
                {t("repertoar.latihan.tampilkanLog")}
              </button>
              <button
                type="button"
                data-uji="reset-latihan"
                onClick={() => setResetTerkunci(true)}
                className="ml-auto flex items-center gap-1.5 rounded-borderRoundness px-2 py-1.5 text-xs text-[#fa5252] hover:bg-[#fa5252]/10"
              >
                <IkonSampah className="h-3.5 w-3.5" aria-hidden="true" />
                {t("repertoar.umum.reset")}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Modal daftar posisi (EC PositionsModal). */}
      {modal === "posisi" && (
        <DialogFormulir
          terbuka
          onTerbuka={(buka) => { if (!buka) setModal(null); }}
          judul={t("repertoar.latihan.daftarPosisi")}
          deskripsi={t("repertoar.latihan.daftarPosisi")}
          labelTutup={t("repertoar.umum.tutup")}
        >
          {posisi.length === 0 ? (
            <p className="text-sm text-foregroundGrey">{t("repertoar.latihan.tanpaPosisi")}</p>
          ) : (
            <div className="max-h-[50vh] space-y-1 overflow-y-auto">
              {posisi.map((p) => {
                const status = p.card.reps === 0 ? "belum" : new Date(p.card.due) <= new Date() ? "jatuhTempo" : "dilatih";
                return (
                  <div key={p.fen} className="flex items-center justify-between gap-2 rounded-borderRoundness border border-border bg-backgroundBox px-2 py-1.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">{notasiPosisi(p.fen, p.answer)}</p>
                      <p className="text-[11px] text-foregroundGrey">
                        <span className={`rounded px-1 ${WARNA_STATUS[status]}`}>
                          {t(`repertoar.latihan.${status === "belum" ? "belumDilihat" : status === "jatuhTempo" ? "jatuhTempo" : "dilatih"}`)}
                        </span>
                        {" · "}
                        {t("repertoar.latihan.tanggal")}: {formatTanggal(p.card.due, bahasa)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { onPilihPosisi(p.fen); setModal(null); }}
                      aria-label={t("repertoar.latihan.kembaliPosisi")}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-borderRoundness text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foreground"
                    >
                      <IkonChevronKanan className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </DialogFormulir>
      )}

      {/* Modal log latihan (EC LogsModal). */}
      {modal === "log" && (
        <DialogFormulir
          terbuka
          onTerbuka={(buka) => { if (!buka) setModal(null); }}
          judul={t("repertoar.latihan.logLatihan")}
          deskripsi={t("repertoar.latihan.logLatihan")}
          labelTutup={t("repertoar.umum.tutup")}
        >
          {log.length === 0 ? (
            <p className="text-sm text-foregroundGrey">{t("repertoar.latihan.tanpaLog")}</p>
          ) : (
            <div className="max-h-[50vh] space-y-1 overflow-y-auto">
              {[...log].reverse().map((l, i) => (
                <div key={`${l.fen}-${l.review}-${i}`} className="flex items-center justify-between gap-2 rounded-borderRoundness border border-border bg-backgroundBox px-2 py-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">{notasiPosisi(l.fen, l.jawab)}</p>
                    <p className="text-[11px] text-foregroundGrey">
                      <span className={`rounded px-1 ${WARNA_NILAI[l.rating] ?? WARNA_NILAI[3]}`}>
                        {t(`repertoar.latihan.${l.rating === 1 ? "lagi" : l.rating === 2 ? "sulit" : l.rating === 3 ? "baik" : "mudah"}`)}
                      </span>
                      {" · "}
                      {t("repertoar.latihan.tanggal")}: {formatTanggal(l.review, bahasa)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { onPilihPosisi(l.fen); setModal(null); }}
                    aria-label={t("repertoar.latihan.kembaliPosisi")}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-borderRoundness text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foreground"
                  >
                    <IkonChevronKanan className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </DialogFormulir>
      )}

      {/* Konfirmasi atur ulang (EC ConfirmModal reset). */}
      <DialogKonfirmasi
        terbuka={resetTerkunci}
        onTerbuka={setResetTerkunci}
        judul={t("repertoar.latihan.resetJudul")}
        deskripsi={t("repertoar.latihan.resetDeskripsi", { nama: namaRepertoar })}
        labelBatal={t("repertoar.umum.batal")}
        labelAksi={t("repertoar.umum.reset")}
        dataUjiAksi="reset-konfirmasi"
        onAksi={() => { setResetTerkunci(false); onReset(); }}
      />
    </div>
  );
}
