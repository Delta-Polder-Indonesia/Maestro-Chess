/**
 * Panel khusus mode "Soal Rating".
 */
import { STATUS_SOAL } from "../../../modul/tekaTeki/index.js";

function IkonStatus({ nama }) {
  const bingkai = "h-6 w-6 shrink-0";
  if (nama === "check") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${bingkai} text-winGreen`} aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="m8 12 2.7 2.7L16 9.5" />
      </svg>
    );
  }
  if (nama === "cross") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${bingkai} text-lossRed`} aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" />
      </svg>
    );
  }
  if (nama === "spinner") {
    return <span className={`${bingkai} animate-spin rounded-full border-2 border-border border-t-foregroundGrey`} aria-hidden="true" />;
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`${bingkai} text-foregroundGrey`} aria-hidden="true">
      <path d="M5 18h14M7 18v-4h10v4M9 14V8l3-3 3 3v6M9.5 9.5h5" />
    </svg>
  );
}

export default function PanelSoalRating({ t, sesi, rating, attempts, onAnalisa, onSertakanSeen, bisaSertakanSeen }) {
  const {
    soal, status, belumSelesai, dibantu, pesan, memuat, solusiBerjalan,
    pembukaBerjalan, salahSementara, indeks,
  } = sesi;
  const selesai = !!soal && !belumSelesai;
  const delta = rating.deltaTerakhir;
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");

  let statusJudul = t("tekaTeki.rating.status.giliran");
  let statusDetail = t("tekaTeki.rating.status.cari");
  let statusIkon = "raja";
  if (memuat) {
    statusJudul = t("tekaTeki.status.memuat");
    statusDetail = "";
    statusIkon = "spinner";
  } else if (solusiBerjalan) {
    statusJudul = t("tekaTeki.pesan.solusi");
    statusDetail = "";
  } else if (!soal) {
    statusJudul = t(`tekaTeki.status.${pesan === "gagal" ? "gagal" : "kosong"}`);
    statusDetail = "";
    statusIkon = "cross";
  } else if (status === STATUS_SOAL.BENAR) {
    statusJudul = !belumSelesai ? t("tekaTeki.rating.status.selesai") : t("tekaTeki.rating.status.benar");
    statusDetail = !belumSelesai ? t("tekaTeki.rating.status.selesaiDetail") : giliran;
    statusIkon = "check";
  } else if (pembukaBerjalan) {
    statusJudul = t("tekaTeki.rating.status.menunggu");
    statusDetail = t("tekaTeki.rating.status.menungguDetail");
  } else if (status === STATUS_SOAL.SALAH && dibantu) {
    statusJudul = t("tekaTeki.rating.status.terbantu");
    statusDetail = t("tekaTeki.rating.status.terbantuDetail");
    statusIkon = "cross";
  } else if (status === STATUS_SOAL.SALAH && salahSementara) {
    statusJudul = t("tekaTeki.rating.status.salah");
    statusDetail = t("tekaTeki.pesan.salah");
    statusIkon = "cross";
  } else if (status === STATUS_SOAL.SALAH) {
    const sebelumLangkah = indeks <= (soal?.pembuka ? 1 : 0);
    statusJudul = t("tekaTeki.rating.status.giliran");
    statusDetail = sebelumLangkah ? t("tekaTeki.rating.status.cobaLagi") : t("tekaTeki.rating.status.cari");
  }

  const tombolSekunder =
    "h-9 rounded-borderRoundness border border-border bg-backgroundDropdown text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex shrink-0 flex-col gap-3.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-foreground">{t("tekaTeki.rating.judul")}</p>
          <p className="mt-0.5 text-[11px] leading-4 text-foregroundGrey">{t("tekaTeki.rating.keterangan")}</p>
        </div>
        <div className="flex shrink-0 items-baseline gap-1.5 rounded-full border border-border bg-backgroundBox px-2.5 py-1" aria-label={t("tekaTeki.panel.ratingPemain")}>
          <span className="font-mono text-[15px] font-semibold tabular-nums text-foreground">{rating.rating.rating}</span>
          {delta ? (
            <span aria-live="polite" className={`font-mono text-[11px] font-semibold tabular-nums ${delta > 0 ? "text-winGreen" : "text-lossRed"}`}>
              {delta > 0 ? "+" : "\u2212"}{Math.abs(delta)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex min-h-[76px] items-center gap-3 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-3">
        <IkonStatus nama={statusIkon} />
        <div className="min-w-0">
          <p aria-live="polite" className="text-[13px] font-semibold text-foreground">{statusJudul}</p>
          {statusDetail ? <p className="mt-0.5 text-[11px] leading-4 text-foregroundGrey">{statusDetail}</p> : null}
        </div>
      </div>

      {soal ? (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-foregroundGrey">
          <span>{t("tekaTeki.rating.ratingSoal")}: <span className="font-mono text-foreground">{soal.rating ?? "\u2014"}</span></span>
          {soal.tema?.length ? <span className="truncate">{"\u00b7"} {soal.tema.slice(0, 4).join(" \u00b7 ")}</span> : null}
        </p>
      ) : null}

      {!soal && !memuat ? (
        <div className="flex flex-col gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-3">
          <button type="button" onClick={sesi.soalBaru} className={tombolSekunder}>{t("tekaTeki.panel.soalBaru")}</button>
          {bisaSertakanSeen ? (
            <button type="button" onClick={onSertakanSeen} className="h-9 rounded-borderRoundness border border-border bg-backgroundBox text-[12px] text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground">
              {t("tekaTeki.rating.sertakanSeen")}
            </button>
          ) : null}
        </div>
      ) : null}

      {attempts.length ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-medium text-foregroundGrey">{t("tekaTeki.rating.riwayat")}</p>
          {attempts.slice(0, 4).map((entri) => (
            <div key={entri.id} className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-2.5 py-1.5 text-[11px]">
              <span className={`font-medium ${entri.terbantu ? "text-foregroundGrey" : entri.benar ? "text-winGreen" : "text-lossRed"}`}>
                {entri.terbantu ? "?" : entri.benar ? "\u2713" : "\u2715"} {entri.rating ?? "\u2014"}
              </span>
              <span className="font-mono tabular-nums text-foregroundGrey">{entri.ratingAfter ?? "\u2014"}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="border-t border-border" />

      {soal && selesai ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={sesi.soalBaru}
            className="h-10 rounded-borderRoundness border border-border bg-backgroundBoxBoxHighlighted font-bold text-black transition-colors hover:bg-backgroundBoxBoxHighlightedHover"
          >
            {t("tekaTeki.rating.soalBerikutnya")}
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={sesi.ulangSoal} className={tombolSekunder}>{t("tekaTeki.panel.ulangSoal")}</button>
            <button type="button" onClick={onAnalisa} className={tombolSekunder}>{t("tekaTeki.panel.analisaPosisi")}</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={sesi.ambilPetunjuk} disabled={!soal || !belumSelesai || solusiBerjalan} className={tombolSekunder}>{t("tekaTeki.panel.petunjuk")}</button>
          <button type="button" onClick={sesi.lihatSolusi} disabled={!soal || solusiBerjalan} className={tombolSekunder}>{t("tekaTeki.panel.lihatSolusi")}</button>
        </div>
      )}
    </div>
  );
}
