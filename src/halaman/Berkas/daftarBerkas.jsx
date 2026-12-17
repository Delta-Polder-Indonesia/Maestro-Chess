import { useI18n } from "../../lib/i18n.jsx";
import { KATEGORI_BERKAS, KUNCI_KATEGORI } from "./contohBerkas.js";
import { kelompokkanBerkas } from "./logikaBerkas.js";
import { IkonBerkasKecil, IkonCari, IkonFolder, IkonTambahBerkas, IkonTambahFolder } from "./ikonBerkas.jsx";

const KELAS_TOMBOL_AKSI = "flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded border border-border bg-backgroundBox text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground";

/**
 * Panel kiri: pencarian, aksi berkas/folder baru, pil kategori, dan daftar
 * berkelompok — folder dulu, lalu berkas (urutan asli dipertahankan).
 */
export default function DaftarBerkas({
  tersaring,
  pencarian,
  kategori,
  terpilihId,
  onPencarian,
  onKategori,
  onPilih,
  onTambahBerkas,
  onTambahFolder,
}) {
  const { t } = useI18n();
  const kelompok = kelompokkanBerkas(tersaring);
  const baris = [...kelompok.folder, ...kelompok.berkas];

  return (
    <section
      data-uji="daftar-berkas"
      className="flex min-h-[320px] flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBox md:min-h-0"
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-border p-2.5">
        <div className="relative min-w-0 flex-1">
          <IkonCari className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foregroundGrey" />
          <input
            data-uji="berkas-cari"
            type="text"
            value={pencarian}
            onChange={(event) => onPencarian(event.target.value)}
            placeholder={t("analisa.berkas.cari")}
            aria-label={t("analisa.berkas.cari")}
            className="w-full rounded border border-border bg-backgroundBoxBox py-1.5 pl-9 pr-3 text-sm text-foreground placeholder-foregroundGrey transition-colors focus:border-[#1971c2] focus:outline-none"
          />
        </div>
        <button type="button" data-uji="berkas-tambah" title={t("analisa.berkas.berkasBaru")} aria-label={t("analisa.berkas.berkasBaru")} onClick={onTambahBerkas} className={KELAS_TOMBOL_AKSI}>
          <IkonTambahBerkas className="h-4 w-4" />
        </button>
        <button type="button" data-uji="folder-tambah" title={t("analisa.berkas.folderBaru")} aria-label={t("analisa.berkas.folderBaru")} onClick={onTambahFolder} className={KELAS_TOMBOL_AKSI}>
          <IkonTambahFolder className="h-4 w-4" />
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-border px-2.5 py-2.5">
        {KATEGORI_BERKAS.map((kat) => {
          const aktif = kategori === kat;
          return (
            <button
              key={kat}
              type="button"
              data-uji={`berkas-kategori-${kat.toLowerCase()}`}
              aria-pressed={aktif}
              onClick={() => onKategori(kat)}
              className={`shrink-0 cursor-pointer rounded-full border px-4 py-1 text-xs font-medium transition-colors ${
                aktif
                  ? "border-foregroundGrey bg-backgroundBoxBoxHover text-foreground"
                  : "border-border bg-backgroundBox text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"
              }`}
            >
              {t(KUNCI_KATEGORI[kat])}
            </button>
          );
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {baris.length === 0 ? (
          <p data-uji="berkas-tidak-ditemukan" className="p-4 text-center text-xs text-foregroundGrey">{t("analisa.berkas.tidakDitemukan")}</p>
        ) : (
          <ul className="space-y-0.5">
            {baris.map((item) => {
              const aktif = item.id === terpilihId;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    data-uji={`berkas-baris-${item.id}`}
                    aria-pressed={aktif}
                    onClick={() => onPilih(item.id)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded px-3 py-1.5 text-left text-xs transition-colors ${
                      aktif ? "bg-backgroundBoxBoxHover text-foreground" : "text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"
                    }`}
                  >
                    {item.tipe === "folder"
                      ? <IkonFolder className="h-3.5 w-3.5 shrink-0" />
                      : <IkonBerkasKecil className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate font-medium">{item.nama}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
