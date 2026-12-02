/**
 * Panel khusus mode Bertahan (Survival) — ringkas, mengikuti `PanelRentetan`.
 *
 * Bertahan punya 3 nyawa, sama seperti Kilat, tetapi tanpa batas waktu. Yang
 * dikejar pemain hanya tiga hal: skor, target rating, dan nyawa. Panel ini
 * sengaja TIDAK memuat pemilih sumber, tombol bersihkan sesi, tombol pengaturan,
 * kartu statistik Rating, maupun toolbar — sama seperti mode minimal lain.
 */
import { daftarHasilBertahan, JUMLAH_NYAWA } from "./modeBertahan.js";
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";

export default function PanelBertahan({ t, sesi }) {
  const { soal, status } = sesi;
  const skor = sesi.bertahan?.skor ?? 0;
  const nyawa = sesi.bertahan?.nyawa ?? 0;
  const terbaik = sesi.bertahan?.terbaik ?? 0;
  const selesai = Boolean(sesi.bertahan?.selesai);
  const hasil = daftarHasilBertahan(sesi.bertahan);
  const tampilkanGiliran = Boolean(soal) && status !== "benar" && status !== "salah";
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");
  const judulStatus = status === "benar"
    ? t("tekaTeki.pesan.benar")
    : status === "salah"
      ? t("tekaTeki.pesan.salah")
      : soal
        ? giliran
        : t("tekaTeki.status.memuat");

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      {/* Kepala: ikon gelang + nama mode, dengan skor terbaik sebagai teks kecil. */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <svg viewBox="0 0 24 24" fill="none" stroke="#e3742f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 8v4l2.5 2" />
        </svg>
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.mode.bertahan")}
        </h2>
        <span className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
          {t("tekaTeki.panel.terbaik")}: <b className="text-foreground">{terbaik}</b>
        </span>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {/* Skor besar + target rating soal berikutnya sebagai teks kecil. */}
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wide text-foregroundGrey">
              {t("tekaTeki.panel.skor")}
            </div>
            <div className="tabular-nums font-mono text-[44px] font-extrabold leading-none text-foreground">
              {skor}
            </div>
          </div>
          <div className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
            {t("tekaTeki.panel.target")}: <b className="text-foreground">{sesi.targetRating ?? "-"}</b>
          </div>
        </div>

        {/* Satu blok status: giliran / benar / salah. */}
        <div className="flex min-h-[56px] items-center gap-2.5 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
          {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
          <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
            {judulStatus}
          </p>
        </div>

        {/* Layar akhir: trofi, skor akhir, terbaik, satu tombol main lagi. */}
        {selesai ? (
          <div className="flex flex-col items-center rounded-[5px] border border-border bg-backgroundBox p-4 text-center">
            <svg viewBox="0 0 24 24" fill="#e3742f" className="h-9 w-9" aria-hidden="true">
              <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
            </svg>
            <div className="mt-1.5 text-[13px] font-bold text-foregroundGrey">
              {t("tekaTeki.panel.bertahanSelesai")}
            </div>
            <button
              type="button"
              onClick={sesi.mulaiUlangBertahan}
              className="mt-3.5 h-10 w-full cursor-pointer rounded-borderRoundness bg-[#81b64c] px-4 text-[14px] font-extrabold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456]"
            >
              {t("tekaTeki.panel.mainLagi")}
            </button>
          </div>
        ) : (
          /* 3 nyawa — tampil seperti pukulan Kilat, tetapi tanpa jam. */
          <div className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-foregroundGrey">
              {t("tekaTeki.panel.nyawa")}
            </span>
            <div className="flex gap-1.5" aria-label={t("tekaTeki.panel.nyawa")}>
              {Array.from({ length: JUMLAH_NYAWA }).map((_, i) => {
                const kena = i < nyawa;
                return (
                  <span
                    key={i}
                    aria-label={kena
                      ? t("tekaTeki.panel.nyawaTerpakai", { n: i + 1, total: JUMLAH_NYAWA })
                      : t("tekaTeki.panel.nyawaTersisa", { n: i + 1, total: JUMLAH_NYAWA })}
                    className={`grid h-8 w-8 place-items-center rounded-md transition-colors duration-200 ${
                      kena
                        ? "bg-lossRed text-white"
                        : "border border-border bg-backgroundBoxBoxHover text-foregroundGrey"
                    }`}
                  >
                    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                      <path d="M3 3l8 8M11 3l-8 8" />
                    </svg>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Jejak per langkah ditaruh PALING BAWAH dan selalu tampil. Daftar ikon
            digulung sendiri, jadi 30/50 jawaban tidak menggeser skor/status. */}
        <div className="flex flex-col gap-1.5 rounded-[5px] border border-border bg-backgroundBox px-3 py-2" data-uji="bertahan-kartu-hasil">
          <span className="text-[11px] font-bold uppercase tracking-wide text-foregroundGrey">
            {t("tekaTeki.panel.hasilLangkah")}
          </span>
          {hasil.length ? (
            <div
              className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto"
              role="list"
              aria-label={t("tekaTeki.panel.hasilLangkah")}
            >
              {hasil.map((benar, i) => {
                const label = t(benar ? "tekaTeki.panel.langkahBenar" : "tekaTeki.panel.langkahSalah", { n: i + 1 });
                return (
                  <span
                    key={i}
                    role="listitem"
                    title={label}
                    aria-label={label}
                    data-uji={`bertahan-hasil-${i + 1}`}
                    className="grid h-5 w-5 place-items-center"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill={benar ? "#34A853" : "#EA4335"} aria-hidden="true">
                      <path d={benar
                        ? "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2m4.2 8.3-4.8 4.8c-.4.4-1 .4-1.4 0l-2.2-2.2c-.4-.4-.4-1 0-1.4s1-.4 1.4 0l1.5 1.5 4.1-4.1c.4-.4 1-.4 1.4 0s.4 1 0 1.4"
                        : "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2m3.7 12.3c.4.4.4 1 0 1.4-.4.4-1 .4-1.4 0L12 13.4l-2.3 2.3c-.4.4-1 .4-1.4 0-.4-.4-.4-1 0-1.4l2.3-2.3-2.3-2.3c-.4-.4-.4-1 0-1.4.4-.4 1-.4 1.4 0l2.3 2.3 2.3-2.3c.4-.4 1-.4 1.4 0 .4.4.4 1 0 1.4L13.4 12l2.3 2.3z"}
                      />
                    </svg>
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-[11px] text-foregroundGrey">{t("tekaTeki.panel.hasilLangkahKosong")}</span>
          )}
        </div>
      </div>
    </div>
  );
}
