/**
 * Panel khusus mode Teka-Teki (Latih taktik standar).
 */
import { formatWaktu } from "../../../modul/tekaTeki/index.js";
import { BagianBawahPanel, HeaderPanel, Kartu, KartuRantai } from "../komponen/komponenPanelUmum.jsx";

export default function PanelTekaTekiBiasa({
  t, sesi, sumber, onSumber, prefs, rating, modeInfo, bukaPengaturan, onTogglePengaturan,
  onAnalisa, pilihanSumber,
}) {
  const { soal, statistik, waktu, status } = sesi;
  const ratingTerlihat = soal?.rating ?? null;
  const ratingTampil = ratingTerlihat === null ? "-" : (prefs.sembunyiRating && status === "belum" ? "?" : String(ratingTerlihat));
  const nadaAkurasi = statistik.akurasi === null ? "text-foregroundGrey" : (statistik.akurasi >= 50 ? "text-winGreen" : "text-lossRed");

  return (
    <div className="flex shrink-0 flex-col gap-3.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker p-3.5">
      <HeaderPanel
        t={t}
        sesi={sesi}
        sumber={sumber}
        onSumber={onSumber}
        prefs={prefs}
        bukaPengaturan={bukaPengaturan}
        onTogglePengaturan={onTogglePengaturan}
        pilihanSumber={pilihanSumber}
      />

      <div className="grid grid-cols-4 gap-2.5">
        <Kartu label={t("tekaTeki.panel.rating")} nilai={ratingTampil} />
        <Kartu label={t("tekaTeki.panel.waktu")} nilai={prefs.catatWaktu ? formatWaktu(waktu) : "-"} />
        <Kartu label={t("tekaTeki.panel.akurasi")} nilai={statistik.akurasi === null ? "-" : `${statistik.akurasi}%`} nada={nadaAkurasi} />
        <KartuRantai label={t("tekaTeki.panel.streak")} nilai={String(statistik.streak)} />
      </div>

      <BagianBawahPanel t={t} sesi={sesi} rating={rating} modeInfo={modeInfo} onAnalisa={onAnalisa} />
    </div>
  );
}
