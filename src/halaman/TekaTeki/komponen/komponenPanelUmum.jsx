/**
 * Komponen UI kecil yang dipakai bersama oleh panel-panel mode Teka-Teki
 * (Kartu, TombolAksi, HeaderPanel, BagianBawahPanel).
 */
import PilihRingkas from "../../Analisa/komponen/pengaturan/pilihRingkas.jsx";
import {
  IkonApiRantai,
  IkonCari,
  IkonPengaturan,
  IkonSampah,
  IkonSilangKecil,
  IkonTambah,
} from "../../../components/svg/index.js";
import {
  KELAS_TOMBOL_SEKUNDER,
  KELAS_TOMBOL_UTAMA_PANEL,
  KELAS_TOMBOL_UTAMA_RINGKAS,
} from "./gayaPanelTekaTeki.js";
import { IkonGiliran } from "./ikonGiliran.jsx";
import PengaturanTekaTeki from "./pengaturanTekaTeki.jsx";

export { KELAS_TOMBOL_SEKUNDER, KELAS_TOMBOL_UTAMA_PANEL, KELAS_TOMBOL_UTAMA_RINGKAS };

export function Kartu({ label, nilai, nada = "text-foreground" }) {
  return (
    <div className="flex min-h-[70px] min-w-0 flex-col justify-between rounded-[5px] border border-border bg-backgroundBox px-3 py-2.5">
      <span className="truncate text-[11px] text-foregroundGrey">{label}</span>
      <span className={`mt-1 truncate font-mono text-[17px] font-semibold tabular-nums ${nada}`}>{nilai}</span>
    </div>
  );
}

export function KartuRantai({ label, nilai }) {
  return (
    <div className="flex min-h-[70px] min-w-0 flex-col justify-between rounded-[5px] border border-border bg-backgroundBox px-3 py-2.5">
      <span className="truncate text-[11px] text-foregroundGrey">{label}</span>
      <div className="mt-1 flex items-center gap-1.5">
        <span className="font-mono text-[17px] font-semibold tabular-nums text-foreground">{nilai}</span>
        <IkonApiRantai ukuran={15} warna="#f59f00" />
      </div>
    </div>
  );
}

export function TombolAksi({
  label,
  onClick,
  disabled,
  children,
  aktif = false,
  kecil = false,
  ariaExpanded,
  ariaControls,
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center rounded-borderRoundness border border-border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        kecil ? "h-[26px] w-[26px]" : "h-[34px] w-[34px]"
      } ${aktif ? "bg-backgroundBoxBoxHover text-backgroundBoxBoxHighlighted" : "bg-backgroundDropdown text-foregroundGrey hover:text-foreground"}`}
    >{children}</button>
  );
}

export function HeaderPanel({ t, sesi, sumber, onSumber, prefs, bukaPengaturan, onTogglePengaturan, pilihanSumber }) {
  const idPanelPengaturan = "panel-pengaturan-teka-teki";
  return (
    <>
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
        <TombolAksi label={t("tekaTeki.panel.bersihkanSesi")} onClick={sesi.bersihkanSesi} disabled={!sesi.riwayat.length}>
          <IkonSampah />
        </TombolAksi>
        <TombolAksi
          label={t("tekaTeki.panel.pengaturan")}
          onClick={onTogglePengaturan}
          aktif={bukaPengaturan}
          ariaExpanded={Boolean(bukaPengaturan)}
          ariaControls={bukaPengaturan ? idPanelPengaturan : undefined}
        >
          <IkonPengaturan />
        </TombolAksi>
      </div>
      {bukaPengaturan ? (
        <PengaturanTekaTeki id={idPanelPengaturan} prefs={prefs} t={t} temaTersedia={sesi.temaTersedia} />
      ) : null}
    </>
  );
}

export function BagianBawahPanel({ t, sesi, rating, modeInfo, onAnalisa }) {
  const { soal, status, belumSelesai, solusiBerjalan, riwayat, aktif } = sesi;
  const temaSoal = riwayat[aktif]?.tema ?? [];
  const pesan = sesi.pesan ? t(`tekaTeki.pesan.${sesi.pesan}`) : "";
  const nadaPesan = sesi.pesan === "salah"
    ? "text-lossRed"
    : ["benar", "selesai", "solusi"].includes(sesi.pesan) ? "text-winGreen" : "";
  const statusNada = nadaPesan || (status === "salah"
    ? "text-lossRed"
    : status === "benar" ? "text-winGreen" : "text-foreground");
  const giliran = soal?.pihak === "w" ? t("tekaTeki.panel.giliranPutih") : t("tekaTeki.panel.giliranHitam");
  const judulStatus = pesan
    || (status === "benar"
      ? t("tekaTeki.pesan.selesai")
      : status === "salah" ? t("tekaTeki.pesan.salah") : soal ? giliran : "");
  const tampilkanGiliran = Boolean(soal) && status !== "benar" && status !== "salah";
  const selesai = Boolean(soal) && !belumSelesai;

  return (
    <>
      {modeInfo ? (
        <p className="text-[11px] leading-4 text-foregroundGrey">
          {t("tekaTeki.mode.rentangRating", { min: modeInfo.ratingMin, max: modeInfo.ratingMax })}
        </p>
      ) : null}

      {/* Status giliran dan rating pemain berbagi satu baris supaya panel tidak
          kehilangan tinggi ekstra untuk dua teks pendek. */}
      <div className="flex items-center gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-2">
        {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
        <span
          aria-live="polite"
          title={soal?.id ?? undefined}
          className={`min-w-0 flex-1 truncate text-[12px] font-medium ${statusNada}`}
        >
          {judulStatus}
        </span>
        {rating ? (
          <span className="flex shrink-0 items-baseline gap-1.5">
            <span className="text-[11px] text-foregroundGrey">{t("tekaTeki.panel.ratingPemain")}</span>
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
        ) : null}
      </div>

      {status !== "belum" && temaSoal.length ? (
        <p className="text-[11px] leading-4 text-foregroundGrey" aria-label={t("tekaTeki.panel.temaSoal")}>
          {temaSoal.join(" \u00b7 ")}
        </p>
      ) : null}

      <div className="border-t border-border" />

      <div className="flex items-center justify-end gap-1.5">
        <TombolAksi kecil label={t("tekaTeki.panel.soalBaru")} onClick={sesi.soalBaru} disabled={!soal}>
          <IkonTambah />
        </TombolAksi>
        <TombolAksi kecil label={t("tekaTeki.panel.analisaPosisi")} onClick={onAnalisa} disabled={!soal || solusiBerjalan || Boolean(sesi.pembukaBerjalan)}>
          <IkonCari />
        </TombolAksi>
        <TombolAksi kecil label={t("tekaTeki.panel.ulangSoal")} onClick={sesi.ulangSoal} disabled={!soal}>
          <IkonSilangKecil />
        </TombolAksi>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {selesai ? (
          <>
            <button
              type="button"
              onClick={sesi.ulangSoal}
              disabled={!soal}
              className={KELAS_TOMBOL_SEKUNDER}
            >{t("tekaTeki.panel.ulangSoal")}</button>
            <button
              type="button"
              onClick={sesi.soalBaru}
              disabled={!soal || solusiBerjalan}
              className={KELAS_TOMBOL_UTAMA_RINGKAS}
            >{t("tekaTeki.panel.soalBerikutnya")}</button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={sesi.ambilPetunjuk}
              disabled={!soal || !belumSelesai || solusiBerjalan}
              className={KELAS_TOMBOL_SEKUNDER}
            >{t("tekaTeki.panel.petunjuk")}</button>
            <button
              type="button"
              onClick={sesi.lihatSolusi}
              disabled={!soal || solusiBerjalan}
              className={KELAS_TOMBOL_SEKUNDER}
            >{t("tekaTeki.panel.lihatSolusi")}</button>
          </>
        )}
      </div>
    </>
  );
}
