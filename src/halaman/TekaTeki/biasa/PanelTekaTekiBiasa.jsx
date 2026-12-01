/**
 * Panel mode Latihan bebas (Review) — ringkas, mengikuti pola minimal lima mode
 * lain: judul + satu blok status + deretan tombol yang dipakai.
 *
 * Yang sengaja TIDAK lagi memenuhi panel: empat kartu statistik, baris rating
 * pemain, chip tema, dan toolbar tiga ikon. Angka ringkas (rating soal, waktu,
 * akurasi, rantai) diringkas menjadi satu baris teks supaya informasi tetap ada
 * tanpa mengulang bahasa desain panel lama.
 *
 * Pengaturan latihan, pemilih sumber, dan tombol hapus sesi pindah ke dalam
 * panel gigi: ketiganya adalah sifat kerja sesi, bukan angka yang dibaca tiap
 * langkah, jadi tidak perlu memenuhi panel utama.
 */
import { formatWaktu } from "../../../modul/tekaTeki/index.js";
import PilihRingkas from "../../Analisa/komponen/pengaturan/pilihRingkas.jsx";
import { TombolAksi } from "../komponen/komponenPanelUmum.jsx";
import PengaturanTekaTeki from "../komponen/pengaturanTekaTeki.jsx";

export default function PanelTekaTekiBiasa({
  t, sesi, sumber, onSumber, prefs, rating, modeInfo, bukaPengaturan, onTogglePengaturan,
  onAnalisa, pilihanSumber,
}) {
  const { soal, statistik, waktu, status, riwayat, aktif } = sesi;
  const ratingSoal = soal?.rating ?? null;
  const ratingTampil = ratingSoal === null ? "-" : (prefs.sembunyiRating && status === "belum" ? "?" : String(ratingSoal));
  const nadaAkurasi = statistik.akurasi === null ? "text-foregroundGrey" : (statistik.akurasi >= 50 ? "text-winGreen" : "text-lossRed");
  const temaSoal = riwayat[aktif]?.tema ?? [];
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
      {/* Kepala: nama mode + tombol gigi (pengaturan, sumber, hapus sesi). */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.mode.review")}
        </h2>
        <TombolAksi label={t("tekaTeki.panel.pengaturan")} onClick={onTogglePengaturan} aktif={bukaPengaturan}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </TombolAksi>
      </div>

      <div className="flex flex-col gap-4 p-4">
        {bukaPengaturan ? (
          <div className="flex flex-col gap-3.5">
            <PengaturanTekaTeki prefs={prefs} t={t} temaTersedia={sesi.temaTersedia} />
            {/* Sumber soal adalah sifat sesi, jadi tempatnya bersama pengaturan
                latihan — bukan di kepala panel yang dibaca tiap langkah. */}
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <PilihRingkas
                  ariaLabel={t("tekaTeki.sumber.label")}
                  lebar="w-full"
                  nilai={sumber}
                  pilihan={pilihanSumber}
                  onChange={onSumber}
                  labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
                  labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
                />
              </div>
              <TombolAksi label={t("tekaTeki.panel.bersihkanSesi")} onClick={sesi.bersihkanSesi} disabled={!riwayat.length}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </TombolAksi>
            </div>
          </div>
        ) : null}

        {/* Satu blok status: giliran / benar / salah. */}
        <div className="flex min-h-[56px] items-center rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
          <p aria-live="polite" className="truncate text-[13px] font-semibold text-foreground">
            {judulStatus}
          </p>
        </div>

        {/* Angka ringkas: satu baris, bukan empat kartu. */}
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-foregroundGrey">
          <span>{t("tekaTeki.panel.rating")}: <b className="font-mono text-foreground">{ratingTampil}</b></span>
          <span>{t("tekaTeki.panel.waktu")}: <b className="font-mono text-foreground">{prefs.catatWaktu ? formatWaktu(waktu) : "-"}</b></span>
          <span>{t("tekaTeki.panel.akurasi")}: <b className={`font-mono ${nadaAkurasi}`}>{statistik.akurasi === null ? "-" : `${statistik.akurasi}%`}</b></span>
          <span>{t("tekaTeki.panel.streak")}: <b className="font-mono text-foreground">{statistik.streak}</b></span>
        </p>

        {modeInfo ? (
          <p className="text-[11px] leading-4 text-foregroundGrey">
            {t("tekaTeki.mode.rentangRating", { min: modeInfo.ratingMin, max: modeInfo.ratingMax })}
          </p>
        ) : null}

        {rating ? (
          <div className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
            <span className="truncate text-[11px] text-foregroundGrey">{t("tekaTeki.panel.ratingPemain")}</span>
            <span className="flex shrink-0 items-baseline gap-2">
              <span className="font-mono text-[15px] font-semibold tabular-nums text-foreground">{rating.rating.rating}</span>
              {rating.deltaTerakhir ? (
                <span
                  aria-live="polite"
                  className={`font-mono text-[11.5px] font-semibold tabular-nums ${
                    rating.deltaTerakhir > 0 ? "text-winGreen" : "text-lossRed"
                  }`}
                >
                  {rating.deltaTerakhir > 0 ? "+" : "\u2212"}{Math.abs(rating.deltaTerakhir)}
                </span>
              ) : null}
            </span>
          </div>
        ) : null}

        {status !== "belum" && temaSoal.length ? (
          <div className="flex flex-wrap gap-1" aria-label={t("tekaTeki.panel.temaSoal")}>
            {temaSoal.map((tema) => (
              <span key={tema} className="rounded-full border border-border bg-backgroundBox px-2 py-0.5 text-[10.5px] text-foregroundGrey">{tema}</span>
            ))}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={sesi.ambilPetunjuk}
            disabled={!soal || !sesi.belumSelesai || sesi.solusiBerjalan}
            className={tombolSekunder}
          >{t("tekaTeki.panel.petunjuk")}</button>
          <button
            type="button"
            onClick={sesi.lihatSolusi}
            disabled={!soal || sesi.solusiBerjalan}
            className={tombolSekunder}
          >{t("tekaTeki.panel.lihatSolusi")}</button>
          <button
            type="button"
            onClick={sesi.soalBaru}
            disabled={!soal}
            className={tombolSekunder}
          >{t("tekaTeki.panel.soalBaru")}</button>
          <button
            type="button"
            onClick={onAnalisa}
            disabled={!soal}
            className={tombolSekunder}
          >{t("tekaTeki.panel.analisaPosisi")}</button>
        </div>

        <button
          type="button"
          onClick={sesi.ulangSoal}
          disabled={!soal}
          className={tombolSekunder}
        >{t("tekaTeki.panel.ulangSoal")}</button>
      </div>
    </div>
  );
}
