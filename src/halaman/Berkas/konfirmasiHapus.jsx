import { useI18n } from "../../lib/i18n.jsx";
import DialogFormulir from "../../components/ui/DialogFormulir.jsx";

/**
 * Konfirmasi hapus — satu pintu untuk tombol tempat sampah maupun tombol
 * Delete: tampilkan nama entri, pembatalan aman, konfirmasi menghapus
 * permanen (folder ikut beserta isinya).
 */
export default function KonfirmasiHapus({ terbuka, onTerbuka, nama, onKonfirmasi }) {
  const { t } = useI18n();

  return (
    <DialogFormulir
      terbuka={terbuka}
      onTerbuka={onTerbuka}
      judul={t("analisa.berkas.hapusJudul")}
    >
      <div data-uji="berkas-form-hapus" className="space-y-4">
        <p className="text-xs leading-relaxed text-foregroundGrey">
          {t("analisa.berkas.hapusDeskripsi", { nama: nama ?? "" })}
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            data-uji="berkas-hapus-batal"
            onClick={() => onTerbuka(false)}
            className="cursor-pointer rounded border border-border px-4 py-2 text-xs font-semibold text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground"
          >
            {t("analisa.berkas.batal")}
          </button>
          <button
            type="button"
            data-uji="berkas-hapus-konfirmasi"
            onClick={onKonfirmasi}
            className="cursor-pointer rounded bg-[#c92a2a] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#b02525]"
          >
            {t("analisa.berkas.hapusAksi")}
          </button>
        </div>
      </div>
    </DialogFormulir>
  );
}
