/**
 * Toolbar tabel Database: pemilih koleksi + filter hasil + filter waktu.
 *
 * Dipisah dari `layarDatabase.jsx` supaya layar induk tidak lagi memuat
 * seluruh markup tabel. Nama prop sengaja sama dengan nama state induk agar
 * pemindahannya tidak mengubah satu baris perilaku pun.
 */
import { useI18n } from "../../../lib/i18n.jsx";
import { PilihRingkas } from "../../../components/ui/index.js";

export default function ToolbarTabel({
  bagian = "semua",
  koleksiTerpilih,
  setKoleksiTerpilih,
  koleksiList,
  stats,
  filterHasil,
  setFilterHasil,
  filterWaktu,
  setFilterWaktu,
}) {
  const { t } = useI18n();

  return (
    <div className={bagian === "koleksi" ? "w-[40vw] max-w-[246px] min-w-0" : "w-full min-w-0"}>
  <div data-uji={bagian === "koleksi" ? "database-jelajahi-koleksi" : "database-jelajahi-filter"} className={bagian === "koleksi" ? "min-w-0" : "grid min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end"}>
    {/* Pemilih Koleksi */}
    {bagian !== "filter" ? <PilihRingkas
      ariaLabel={t("analisa.basisData.koleksi")}
      lebar="col-span-2 w-full min-w-0"
      labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
      labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
      nilai={koleksiTerpilih}
      onChange={setKoleksiTerpilih}
      pilihan={[
        {
          id: "",
          label: `${t("analisa.basisData.semuaKoleksi")} (${stats?.totalPartai || 0})`,
        },
        ...koleksiList.map((k) => ({
          id: k.id,
          label: `${k.label} (${k.jumlahPartai})`,
        })),
      ]}
    /> : null}

    {bagian !== "koleksi" ? <>
    {/* Filter Hasil */}
    <PilihRingkas
      ariaLabel={t("analisa.basisData.filterHasil")}
      lebar="w-full min-w-0 sm:w-auto sm:max-w-[246px]"
      labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
      labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
      nilai={filterHasil}
      onChange={setFilterHasil}
      pilihan={[
        { id: "", label: t("analisa.basisData.semuaHasil") },
        { id: "white", label: t("analisa.basisData.menangPutih") },
        { id: "black", label: t("analisa.basisData.menangHitam") },
        { id: "draw", label: t("analisa.basisData.seri") },
        ...(koleksiTerpilih === "variants:local" ? [{ id: "unknown", label: t("analisa.basisData.hasilTidakDiketahui") }] : []),
      ]}
    />

    {/* Filter Waktu — sejajar kanan agar tidak meluber keluar panel */}
    <PilihRingkas
      ariaLabel={t("analisa.basisData.filterWaktu")}
      lebar="w-full min-w-0 sm:w-auto sm:max-w-[246px]"
      labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
      labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
      nilai={filterWaktu}
      onChange={setFilterWaktu}
      pilihan={[
        { id: "", label: t("analisa.basisData.semuaWaktu") },
        { id: "blitz", label: t("analisa.partai.kelas.blitz") },
        { id: "rapid", label: t("analisa.partai.kelas.rapid") },
        { id: "bullet", label: t("analisa.partai.kelas.bullet") },
        { id: "classical", label: t("analisa.partai.kelas.classical") },
      ]}
    />
    </> : null}
  </div>
</div>
  );
}
