/**
 * Empat dialog konfirmasi Database: ekspor kosong, hapus partai, hapus
 * koleksi, dan kosongkan seluruh basis data.
 *
 * Semuanya dikendalikan state di `layarDatabase.jsx`; berkas ini hanya
 * memindahkan markup-nya. `container` tetap diteruskan agar dialog ikut tema
 * gelap Analisa (lihat `wadahDialog` di layar).
 */
import { useI18n } from "../../../lib/i18n.jsx";
import DialogKonfirmasi from "../../../components/ui/DialogKonfirmasi.jsx";

export default function DialogDatabase({
  wadahDialog,
  dialogEksporKosong,
  setDialogEksporKosong,
  dialogHapusPartai,
  setDialogHapusPartai,
  setTargetHapusPartai,
  tanganiHapusPartai,
  dialogHapusKoleksi,
  setDialogHapusKoleksi,
  koleksiHapus,
  totalPartai,
  konfirmasiHapusKoleksi,
  dialogKosongkanSemua,
  setDialogKosongkanSemua,
  konfirmasiKosongkanSemua,
}) {
  const { t } = useI18n();

  return <>
    <DialogKonfirmasi
      terbuka={dialogEksporKosong} onTerbuka={setDialogEksporKosong} wadah={wadahDialog}
      judul={t("analisa.basisData.eksporKosongJudul")} deskripsi={t("analisa.basisData.eksporKosongIsi")}
      labelAksi={t("analisa.basisData.mengerti")}
    />
    <DialogKonfirmasi
      terbuka={dialogHapusPartai} wadah={wadahDialog}
      onTerbuka={(o) => { setDialogHapusPartai(o); if (!o) setTargetHapusPartai(null); }}
      judul={t("analisa.basisData.hapusPartai")} deskripsi={t("analisa.basisData.konfirmasiHapusPartai")}
      labelBatal={t("analisa.basisData.batal")} labelAksi={t("analisa.basisData.hapus")} onAksi={tanganiHapusPartai}
    />
    <DialogKonfirmasi
      terbuka={Boolean(dialogHapusKoleksi)} wadah={wadahDialog}
      onTerbuka={(o) => { if (!o) setDialogHapusKoleksi(null); }}
      judul={t("analisa.basisData.hapusKoleksi")}
      deskripsi={t("analisa.basisData.konfirmasiHapusKoleksi", { koleksi: koleksiHapus?.label || dialogHapusKoleksi, jumlah: koleksiHapus?.jumlahPartai ?? totalPartai })}
      labelBatal={t("analisa.basisData.batal")} labelAksi={t("analisa.basisData.hapus")} onAksi={konfirmasiHapusKoleksi}
    />
    <DialogKonfirmasi
      terbuka={dialogKosongkanSemua} onTerbuka={setDialogKosongkanSemua} wadah={wadahDialog}
      judul={t("analisa.basisData.hapusSemua")} deskripsi={t("analisa.basisData.konfirmasiHapusSemua")}
      labelBatal={t("analisa.basisData.batal")} labelAksi={t("analisa.basisData.hapusSemuaAksi")} onAksi={konfirmasiKosongkanSemua}
    />
  </>;
}
