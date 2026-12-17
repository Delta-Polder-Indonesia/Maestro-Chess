/*
 * Halaman Berkas — layar nav samping (tanpa bilah tab).
 *
 * Gambaran UI dua kolom: daftar berkas di kiri (pencarian, aksi, pil
 * kategori, folder terkelompok di atas), pratinjau di kanan (judul +
 * lencana, partai, papan dan langkah). Data masih konsep lokal — lihat
 * `contohBerkas.js`; logika murni di `logikaBerkas.js`, state di
 * `useBerkas.js`, dan tiap panel di berkas sendiri agar mudah dipecah.
 */
import { useI18n } from "../../lib/i18n.jsx";
import { useBerkas } from "./useBerkas.js";
import DaftarBerkas from "./daftarBerkas.jsx";
import PratinjauBerkas from "./pratinjauBerkas.jsx";
import ModalEditBerkas from "./modalEditBerkas.jsx";

export default function Berkas() {
  const { t } = useI18n();
  const b = useBerkas();

  return (
    <div data-uji="layar-berkas" className="flex h-full min-h-0 flex-col overflow-y-auto p-4 md:px-6 md:py-5">
      <div className="mb-5 flex shrink-0 items-center gap-3">
        <h1 className="text-[28px] font-bold leading-none tracking-tight text-foreground">{t("analisa.berkas.judul")}</h1>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        <DaftarBerkas
          tersaring={b.tersaring}
          pencarian={b.pencarian}
          kategori={b.kategori}
          terpilihId={b.terpilih?.id ?? null}
          onPencarian={b.setPencarian}
          onKategori={b.gantiKategori}
          onPilih={b.pilihBerkas}
          onTambahBerkas={b.tambahBerkas}
          onTambahFolder={b.tambahFolder}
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
    </div>
  );
}
