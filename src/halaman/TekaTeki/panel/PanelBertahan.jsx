/**
 * Panel khusus mode Bertahan (Survival).
 *
 * Bertahan punya 3 nyawa, sama seperti Kilat. Bedanya: tidak ada batas waktu.
 * UI sengaja ringkas: fokus ke skor, target, nyawa, dan papan.
 */
import { Kartu } from "../komponen/komponenPanelUmum.jsx";
import { daftarHasilBertahan, JUMLAH_NYAWA } from "../Teka-Teki/modeBertahan.js";

export default function PanelBertahan({ t, sesi, prefs }) {
  const { soal, status } = sesi;
  const ratingTerlihat = soal?.rating ?? null;
  const ratingTampil = ratingTerlihat === null ? "-" : (prefs.sembunyiRating && status === "belum" ? "?" : String(ratingTerlihat));
  const nyawa = sesi.bertahan?.nyawa ?? 0;
  const selesai = Boolean(sesi.bertahan?.selesai);
  const hasil = daftarHasilBertahan(sesi.bertahan);

  return (
    <div className="flex shrink-0 flex-col gap-3.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker p-3.5">
      <div className="grid grid-cols-4 gap-2.5">
        <Kartu label={t("tekaTeki.panel.skor")} nilai={String(sesi.bertahan?.skor ?? 0)} />
        <Kartu label={t("tekaTeki.panel.target")} nilai={String(sesi.targetRating ?? "-")} />
        <Kartu label={t("tekaTeki.panel.terbaik")} nilai={String(sesi.bertahan?.terbaik ?? 0)} />
        <Kartu label={t("tekaTeki.panel.rating")} nilai={ratingTampil} />
      </div>

      {/* 3 nyawa — tampil seperti pukulan Rush, tetapi mode ini tanpa jam. */}
      {!selesai ? (
        <div className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
          <span className="text-[11px] font-bold uppercase tracking-wide text-foregroundGrey">
            {t("tekaTeki.panel.pukulan")}
          </span>
          <div className="flex gap-1.5" aria-label={t("tekaTeki.panel.pukulan")}>
            {Array.from({ length: JUMLAH_NYAWA }).map((_, i) => {
              const kena = i < nyawa;
              return (
                <span
                  key={i}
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
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
          <span className="truncate text-[11px] text-foregroundGrey">{t("tekaTeki.panel.bertahanSelesai")}</span>
          <button
            type="button"
            aria-label={t("tekaTeki.panel.ulangSoal")}
            onClick={sesi.mulaiUlangBertahan}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-borderRoundness border border-border bg-backgroundDropdown text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground"
          >
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="h-[13px] w-[13px]" aria-hidden="true"><path d="M7 2.5V11.5M2.5 7H11.5" /></svg>
          </button>
        </div>
      )}

      {/* Jejak per langkah ditaruh PALING BAWAH dan selalu tampil. Daftar
          ikon digulung sendiri, jadi 30/50 jawaban tidak menggeser kartu
          skor/target/terbaik/rating maupun penanda nyawa di atasnya. */}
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
  );
}
