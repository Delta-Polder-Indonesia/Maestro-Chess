/*
 * Halaman Berkas — layar nav samping (tanpa bilah tab).
 *
 * Perilaku pohon mengadopsi cara kerja file-nav En Croissant (audit di
 * komentar PR): folder buka/tutup sekaligus dipilih, chevron hanya ekspans,
 * pencarian hanya pada nama berkas dengan folder induk ikut terbuka, pil
 * kategori menyisakan folder beranak cocok, urut folder-dulu-lalu-nama,
 * seret-ant-folder dengan pengaman tak-ke-diri/keturunan, pilihan yang
 * hilang dari pohon otomatis dibersihkan, dan hapus lewat konfirmasi
 * (tombol tempat sampah / tombol Delete). Data masih konsep lokal —
 * lihat `contohBerkas.js`; logika murni di `logikaBerkas.js`, state di
 * `useBerkas.js`, pohon di `pohonBerkas.jsx`.
 */
import { useI18n } from "../../lib/i18n.jsx";
import { useBerkas } from "./useBerkas.js";
import DaftarBerkas from "./daftarBerkas.jsx";
import PratinjauBerkas from "./pratinjauBerkas.jsx";
import ModalEditBerkas from "./modalEditBerkas.jsx";
import KonfirmasiHapus from "./konfirmasiHapus.jsx";

export default function Berkas() {
  const { t } = useI18n();
  const b = useBerkas();

  /* Delete pada entri terpilih membuka konfirmasi — diikat ke wadah layar
     (panel nonaktif memakai `hidden`, jadi tak bisa menerima keydown). */
  const tanganiTombol = (event) => {
    if (event.key !== "Delete" || !b.terpilih || b.editTerbuka || b.hapusTerbuka) return;
    const target = event.target;
    if (target && typeof target.closest === "function" && target.closest("input, textarea")) return;
    event.preventDefault();
    b.mintaHapus();
  };

  return (
    <div data-uji="layar-berkas" onKeyDown={tanganiTombol} className="flex h-full min-h-0 flex-col overflow-y-auto p-4 md:px-6 md:py-5">
      <div className="mb-5 flex shrink-0 items-center gap-3">
        <h1 className="text-[28px] font-bold leading-none tracking-tight text-foreground">{t("analisa.berkas.judul")}</h1>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        <DaftarBerkas
          tersaring={b.tersaring}
          pencarian={b.pencarian}
          kategori={b.kategori}
          terpilihId={b.terpilih?.id ?? null}
          diperluas={b.diperluas}
          paksaPerluas={b.paksaPerluas}
          idSedangDiseret={b.idSedangDiseret}
          idSorot={b.idSorot}
          onPencarian={b.setPencarian}
          onKategori={b.gantiKategori}
          onKlik={b.klikBaris}
          onKlikChevron={b.klikChevron}
          onTambahBerkas={b.tambahBerkas}
          onTambahFolder={b.tambahFolder}
          onSeretMulai={b.seretMulai}
          onSeretSelesai={b.seretSelesai}
          onSorot={b.sorotTarget}
          onJatuhkan={b.jatuhkanKe}
          onJatuhkanAkar={() => b.jatuhkanKe(null)}
        />
        <PratinjauBerkas
          terpilih={b.terpilih}
          partai={b.partai}
          posisi={b.posisi}
          ply={b.ply}
          plyMaks={b.plyMaks}
          onPilihPartai={b.pilihPartai}
          onLangkah={b.langkahKe}
          onBukaEdit={b.bukaEdit}
          onMintaHapus={b.mintaHapus}
        />
      </div>

      <ModalEditBerkas
        terbuka={b.editTerbuka}
        onTerbuka={(buka) => { if (!buka) b.tutupEdit(); }}
        nama={b.editNama}
        kategori={b.editKategori}
        tipe={b.terpilih?.tipe ?? "berkas"}
        onNama={b.setEditNama}
        onKategori={b.setEditKategori}
        onSimpan={b.simpanEdit}
      />

      <KonfirmasiHapus
        terbuka={b.hapusTerbuka}
        onTerbuka={(buka) => b.setHapusTerbuka(buka)}
        nama={b.terpilih?.nama ?? ""}
        onKonfirmasi={b.konfirmasiHapus}
      />
    </div>
  );
}
