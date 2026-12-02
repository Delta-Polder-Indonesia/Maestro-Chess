/**
 * Panel kanan khusus mode Teka-Teki Kilat (Rush / Puzzle Sprint),
 * mengadopsi tata letak `PuzzleRush.tsx` dari open-chess:
 * header ikon petir, skor besar + jam besar, 3 kotak pukulan (X),
 * dan layar hasil akhir dengan trofi + tombol main lagi.
 */
import { formatSisaWaktu, JUMLAH_PUKULAN } from "./modeKilat.js";
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";

export default function PanelKilat({ t, sesi }) {
  const { rush, soal, status } = sesi;
  const strikes = rush?.strikes ?? 0;
  const sisaDetik = rush?.sisaDetik ?? 0;
  const selesai = Boolean(rush?.selesai);
  const tampilkanGiliran = Boolean(soal) && status !== "benar" && status !== "salah";
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");
  // Lewati hanya boleh ditekan saat papan benar-benar menerima langkah; selama
  // pembuka/balasan/solusi meluncur tombol dikunci agar sesi tidak bertumpuk.
  const bisaLewati = Boolean(sesi.lewatiSoal && sesi.belumSelesai
    && !sesi.pembukaBerjalan && !sesi.solusiBerjalan && !sesi.balasanBerjalan);

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      {/* Header: ikon petir + judul mode & durasi */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <svg viewBox="0 0 24 24" fill="#e3742f" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2z" />
        </svg>
        <h2 className="text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.rush.judul")} · {rush.durasi} {t("tekaTeki.kilat.menitSingkat")}
        </h2>
      </div>

      {!selesai ? (
        <div className="flex flex-col gap-4 p-4">
          {/* Skor besar di kiri + Jam besar di kanan */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-bold uppercase tracking-wide text-foregroundGrey">
                {t("tekaTeki.panel.skor")}
              </div>
              <div className="font-mono text-[44px] font-extrabold leading-none tabular-nums text-foreground">
                {rush.skor}
              </div>
            </div>
            <div
              className={`rounded-md px-3 py-1.5 font-mono text-[26px] font-bold tabular-nums ${
                sisaDetik <= 15
                  ? "bg-lossRed text-white"
                  : "border border-border bg-backgroundBox text-foreground"
              }`}
            >
              {formatSisaWaktu(sisaDetik)}
            </div>
          </div>

          {/* 3 Kotak Pukulan (Strikes) + tombol lewati soal */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5" aria-label={t("tekaTeki.panel.pukulan")}>
              {Array.from({ length: JUMLAH_PUKULAN }).map((_, i) => {
                const kena = i < strikes;
                return (
                  <span
                    key={i}
                    // Tiap kotak menyatakan keadaannya sendiri: pembaca layar
                    // hanya mendengar "svg" bila label ini tidak ada.
                    aria-label={kena
                      ? t("tekaTeki.panel.pukulanTerpakai", { n: i + 1, total: JUMLAH_PUKULAN })
                      : t("tekaTeki.panel.pukulanTersisa", { n: i + 1, total: JUMLAH_PUKULAN })}
                    className={`grid h-8 w-8 place-items-center rounded-md transition-colors duration-200 ${
                      kena
                        ? "bg-lossRed text-white"
                        : "border border-border bg-backgroundBox text-foregroundGrey"
                    }`}
                  >
                    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                      <path d="M3 3l8 8M11 3l-8 8" />
                    </svg>
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => sesi.lewatiSoal?.()}
              disabled={!bisaLewati}
              aria-label={t("tekaTeki.kilat.lewatiJudul")}
              title={t("tekaTeki.kilat.lewatiJudul")}
              className="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md bg-[#81b64c] px-2.5 text-[11px] font-bold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M3 3.5 8.5 8 3 12.5V3.5z" />
                <path d="M13 3.5v9" />
              </svg>
              {t("tekaTeki.kilat.lewati")}
            </button>
          </div>

          {/* Blok status singkat */}
          <div className="flex min-h-[56px] items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
            {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
            <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
              {status === "benar"
                ? t("tekaTeki.pesan.benar")
                : status === "salah"
                  ? t("tekaTeki.pesan.salah")
                  : soal
                    ? giliran
                    : t("tekaTeki.status.memuat")}
            </p>
            {soal?.id ? (
              <span className="shrink-0 font-mono text-[11px] text-foregroundGrey">{soal.id}</span>
            ) : null}
          </div>
        </div>
      ) : (
        /* Layar selesai: trofi, skor akhir besar, terbaik, tombol main lagi */
        <div className="flex flex-col items-center p-5 text-center">
          <svg viewBox="0 0 24 24" fill="#e3742f" className="h-10 w-10" aria-hidden="true">
            <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
          </svg>
          <div className="mt-2 text-[14px] font-bold text-foregroundGrey">
            {t("tekaTeki.panel.rushSelesai")}
          </div>
          <div className="font-mono text-[56px] font-extrabold leading-tight tabular-nums text-foreground">
            {rush.skor}
          </div>
          <div className="text-[13px] text-foregroundGrey tabular-nums">
            {t("tekaTeki.panel.terbaik")}: <span className="font-semibold text-foreground">{rush.terbaik}</span>
          </div>
          {/* Sebab selesai sudah dilacak modeKilat tetapi tidak pernah tampil:
              pemain perlu tahu apakah waktu habis atau pukulan habis. */}
          <div className="mt-1 text-[12px] text-foregroundGrey">
            {rush.sebabSelesai === "pukulan"
              ? t("tekaTeki.panel.sebabPukulan")
              : rush.sebabSelesai === "waktu"
                ? t("tekaTeki.panel.sebabWaktu")
                : ""}
          </div>
          <button
            type="button"
            onClick={sesi.mulaiUlangRush}
            className="mt-5 h-10 w-full cursor-pointer rounded-borderRoundness bg-[#81b64c] px-4 text-[14px] font-extrabold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456]"
          >
            {t("tekaTeki.panel.mainLagi")}
          </button>
        </div>
      )}
    </div>
  );
}
