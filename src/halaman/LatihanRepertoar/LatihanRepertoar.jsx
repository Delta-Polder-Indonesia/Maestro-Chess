import { useMemo } from "react";
import { PanelLayar } from "../../components/ui/index.js";
import DialogKonfirmasi from "../../components/ui/DialogKonfirmasi.jsx";
import Notifikasi from "../../components/ui/Notifikasi.jsx";
import useRepertoarSumber from "./useRepertoarSumber.js";
import { KonteksRepertoarAktif } from "./sumberBersama.jsx";
import KatalogSumber from "./KatalogSumber.jsx";
import LatihanSumber from "./LatihanSumber.jsx";
import TantanganSumber from "./TantanganSumber.jsx";
import StatistikSumber from "./StatistikSumber.jsx";

/** Markup layar disalin dari ChessClub; shell/tab dan penyimpanan milik Maestro. */
export default function LatihanRepertoar({ aktif = true, onKembali, onJelajah }) {
  const model = useRepertoarSumber({ aktif, onKembali, onJelajah });
  const { t, tampilan, tantangan, pesan, setPesan, jalurAkanDihapus, setJalurAkanDihapus, hapusJalur, hapusRepertoarAktif, sibuk } = model;
  const konfirmasiRepertoar = Boolean(jalurAkanDihapus?.repertoar);
  const notifikasi = useMemo(() => pesan ? { teks: pesan, jenis: "info" } : null, [pesan]);
  return <PanelLayar className="bg-[#262421]" kelasKonten="p-0">
    <KonteksRepertoarAktif.Provider value={aktif}>
      <div className="flex min-h-0 flex-1 flex-col text-gray-200" data-uji="latihan-repertoar" style={{ backgroundColor: "#262421" }} aria-busy={sibuk} inert={!aktif || sibuk ? true : undefined}>
        {tampilan === "latihan" ? <LatihanSumber model={model} /> : tampilan === "tantangan" && tantangan ? <TantanganSumber model={model} /> : tampilan === "statistik" ? <StatistikSumber model={model} /> : <KatalogSumber model={model} />}
      </div>
    </KonteksRepertoarAktif.Provider>
    <DialogKonfirmasi terbuka={aktif && Boolean(jalurAkanDihapus) && !sibuk} onTerbuka={(buka) => { if (!buka) setJalurAkanDihapus(null); }} judul={t(konfirmasiRepertoar ? "papan.repertoarHapusRepertoarJudul" : "papan.repertoarHapusJudul")} deskripsi={t(konfirmasiRepertoar ? "papan.repertoarHapusRepertoarDeskripsi" : "papan.repertoarHapusDeskripsi", { nama: jalurAkanDihapus?.nama ?? "", jumlah: jalurAkanDihapus?.jumlah ?? 0 })} labelBatal={t("papan.repertoarBatal")} labelAksi={t(konfirmasiRepertoar ? "papan.repertoarHapusRepertoar" : "papan.repertoarHapus")} onAksi={() => { const id = jalurAkanDihapus?.lineId; if (!id) return; if (jalurAkanDihapus?.repertoar) void hapusRepertoarAktif(); else void hapusJalur(id); }} />
    <Notifikasi aktif={aktif} pesan={notifikasi} progres={sibuk ? t("papan.repertoarMemuat") : null} onTutup={() => setPesan("")} labelTutup={t("papan.repertoarTutup")} />
  </PanelLayar>;
}
