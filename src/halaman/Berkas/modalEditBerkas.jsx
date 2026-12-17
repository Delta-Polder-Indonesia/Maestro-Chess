import { useRef } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import DialogFormulir from "../../components/ui/DialogFormulir.jsx";
import { KATEGORI_BERKAS, KUNCI_KATEGORI } from "./contohBerkas.js";

/**
 * Dialog "Edit berkas": ganti nama (wajib) dan, untuk berkas biasa, jenis
 * kategori. Folder hanya bisa diganti namanya — jenisnya memang folder.
 * Dialog formulir bersama menahan Escape/klik luar selama mengetik aman.
 */
export default function ModalEditBerkas({ terbuka, onTerbuka, nama, kategori, tipe, onNama, onKategori, onSimpan }) {
  const { t } = useI18n();
  const fokusNama = useRef(null);
  const berkasBiasa = tipe !== "folder";
  const namaSah = nama.trim().length > 0;

  return (
    <DialogFormulir
      terbuka={terbuka}
      onTerbuka={onTerbuka}
      judul={t("analisa.berkas.editJudul")}
      fokusAwal={fokusNama}
    >
      <form
        data-uji="berkas-form-edit"
        onSubmit={(event) => { event.preventDefault(); if (namaSah) onSimpan(); }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="berkas-edit-nama" className="mb-1.5 block text-xs font-medium text-foreground">
            {t("analisa.berkas.namaLabel")} <span className="text-[#fa5252]" aria-hidden="true">*</span>
          </label>
          <input
            id="berkas-edit-nama"
            data-uji="berkas-edit-nama"
            ref={fokusNama}
            type="text"
            required
            aria-required="true"
            value={nama}
            onChange={(event) => onNama(event.target.value)}
            className="w-full rounded border border-border bg-backgroundBoxBox px-3 py-2 text-xs text-foreground focus:border-[#1971c2] focus:outline-none"
          />
        </div>

        {berkasBiasa ? (
          <div>
            <span className="mb-2 block text-xs font-medium text-foreground">{t("analisa.berkas.tipeLabel")}</span>
            <div className="grid grid-cols-3 gap-2.5">
              {KATEGORI_BERKAS.map((kat) => {
                const aktif = kategori === kat;
                return (
                  <button
                    key={kat}
                    type="button"
                    data-uji={`berkas-edit-${kat.toLowerCase()}`}
                    aria-pressed={aktif}
                    onClick={() => onKategori(kat)}
                    className={`cursor-pointer rounded border px-2 py-3.5 text-xs font-medium transition-colors ${
                      aktif
                        ? "border-[#1971c2] bg-backgroundBoxBox text-foreground ring-1 ring-[#1971c2]"
                        : "border-border bg-backgroundBoxBox text-foregroundGrey hover:bg-backgroundBoxBoxHover"
                    }`}
                  >
                    {t(KUNCI_KATEGORI[kat])}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            data-uji="berkas-edit-batal"
            onClick={() => onTerbuka(false)}
            className="cursor-pointer rounded border border-border px-4 py-2 text-xs font-semibold text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground"
          >
            {t("analisa.berkas.batal")}
          </button>
          <button
            type="submit"
            data-uji="berkas-edit-simpan"
            disabled={!namaSah}
            className="cursor-pointer rounded bg-backgroundBoxBoxHighlighted px-4 py-2 text-xs font-bold text-foregroundBlackDark transition-colors hover:bg-backgroundBoxBoxHighlightedHover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("analisa.berkas.simpan")}
          </button>
        </div>
      </form>
    </DialogFormulir>
  );
}
