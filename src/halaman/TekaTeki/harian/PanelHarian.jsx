/**
 * Panel khusus mode Soal Harian (Daily) — ringkas, mengikuti layar
 * `PuzzleRated` dengan prop `daily` di open-chess.
 *
 * Soal harian hanya punya satu soal per hari dan tidak menggerakkan rating,
 * jadi panel ini sengaja TIDAK memuat pemilih sumber, tombol bersihkan sesi,
 * tombol pengaturan latihan, empat kartu statistik, toolbar soal baru/analisa/
 * ulangi, maupun baris rating pemain. Yang tersisa: judul + terbaik, satu blok
 * status, dan dua tombol yang memang dipakai (Petunjuk/Lihat solusi saat
 * bermain; Main lagi/Analisa posisi setelah soal hari ini dijawab).
 */
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";

/** Tanggal singkat untuk kepala panel; ISO apa adanya bila Intl gagal. */
function formatTanggal(tanggal, locale) {
  const waktu = new Date(`${tanggal}T00:00:00`);
  if (Number.isNaN(waktu.getTime())) return tanggal;
  try {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(waktu);
  } catch {
    return tanggal;
  }
}

export default function PanelHarian({ t, sesi, onAnalisa, locale = "id" }) {
  const { soal, status } = sesi;
  const selesai = Boolean(sesi.harian?.selesai);
  const terbaik = sesi.harian?.terbaik ?? 0;
  const tanggal = sesi.harian?.tanggal ?? new Date().toISOString().slice(0, 10);
  const tanggalTampil = formatTanggal(tanggal, locale);
  // Soal cadangan: snapshot tahun berjalan tidak punya entri untuk tanggal ini.
  const cadangan = Boolean(sesi.harianCadangan);
  const tampilkanGiliran = Boolean(soal) && status !== "benar" && status !== "salah";
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");
  const judulStatus = status === "benar"
    ? t("tekaTeki.pesan.benar")
    : status === "salah"
      ? t("tekaTeki.pesan.salah")
      : soal
        ? giliran
        : t("tekaTeki.status.memuat");

  const tombolSekunder =
    "h-9 rounded-borderRoundness border border-border bg-backgroundDropdown text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      {/* Kepala: ikon kalender + nama mode, dengan rekor harian sebagai teks kecil. */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <svg viewBox="0 0 24 24" fill="none" stroke="#81b64c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 11h18" />
        </svg>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[16px] font-extrabold text-foreground">
            {t("tekaTeki.mode.harian")}
          </h2>
          {/* Tanggal membuktikan klaim "satu soal per hari"; penanda cadangan
              menjelaskan bila soal itu bukan dari tanggal ini. */}
          <p className="truncate text-[11px] text-foregroundGrey">
            {tanggalTampil}
            {cadangan ? (
              <span className="font-semibold text-[#e3a72f]"> · {t("tekaTeki.panel.soalCadangan")}</span>
            ) : null}
          </p>
        </div>
        <span className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
          {t("tekaTeki.panel.terbaik")}: <b className="text-foreground">{terbaik}</b>
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {/* Satu blok status: giliran / benar / salah. */}
        <div className="flex min-h-[56px] items-center gap-2.5 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
          {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
          <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
            {judulStatus}
          </p>
        </div>

        {!selesai ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={sesi.ambilPetunjuk}
              disabled={!soal || !sesi.belumSelesai || sesi.solusiBerjalan}
              className={tombolSekunder}
            >
              {t("tekaTeki.panel.petunjuk")}
            </button>
            <button
              type="button"
              onClick={sesi.lihatSolusi}
              disabled={!soal || sesi.solusiBerjalan}
              className={tombolSekunder}
            >
              {t("tekaTeki.panel.lihatSolusi")}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => sesi.mulaiUlangHarian?.(tanggal)}
              className="h-10 rounded-borderRoundness bg-[#81b64c] px-4 text-[14px] font-extrabold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456]"
            >
              {t("tekaTeki.panel.mainLagi")}
            </button>
            <button type="button" onClick={onAnalisa} disabled={!soal} className={tombolSekunder}>
              {t("tekaTeki.panel.analisaPosisi")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
