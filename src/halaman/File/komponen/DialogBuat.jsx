/**
 * Dialog kecil layar File: "Berkas baru", "Folder baru", dan konfirmasi hapus.
 *
 * Kenapa dirakit tangan dan bukan `DialogFormulir`/`ConfirmSheet` dari
 * `src/components/ui`: keduanya menarik Radix (`alert-dialog.jsx`, `sheet.tsx`)
 * dan pemuat pengujian (`tests/bantuImporJsx.mjs`) hanya mengenal react,
 * chess.js, dan paket yang dideklarasikan tes — layar File dijaga lewat render
 * satuan, jadi jalur dependensinya harus tetap ringan. Kerangka visualnya
 * dipakai ulang dari `file-dialog-*` (satu bahasa dengan dialog "Ubah berkas"
 * yang angkanya dikunci tes `file-layar-riwayat`).
 *
 * Escape ditutup pada fase CAPTURE + `preventDefault`, sama seperti
 * `DialogUbahBerkas`: tanpa itu, menutup dialog ikut mengeluarkan pengguna dari
 * layar File (pendengar Escape `areaKerja.jsx` mendengar di document).
 */
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Escape milik dialog, bukan milik layar. */
function useEscapeDialog(onTutup) {
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const tangani = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      onTutup();
    };
    document.addEventListener("keydown", tangani, true);
    return () => document.removeEventListener("keydown", tangani, true);
  }, [onTutup]);
}

export function Sambar({ onTutup, judul, children, uji }) {
  return (
    <div
      className="file-dialog-samar"
      data-uji={`${uji}-samar`}
      onClick={onTutup}
    >
      <div
        className="file-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        data-uji={uji}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Satu kolom nama (+ pilihan tipe bila `jenis === "berkas`), tombol
 * "Batal"/"Buat" — bentuk dialog `CreateModal` upstream (`Modals.tsx:16-75`).
 */
export default function DialogBuat({
  t,
  jenis,
  nilai,
  tipe,
  tipeListrik = [],
  onNilai,
  onTipe,
  onKirim,
  onTutup,
}) {
  const kolom = useRef(null);
  useEscapeDialog(onTutup);
  useEffect(() => {
    const el = kolom.current;
    if (el && typeof el.focus === "function") {
      el.focus();
      if (typeof el.select === "function") el.select();
    }
  }, []);

  const judul = t(
    jenis === "folder"
      ? "analisa.file.navJudulFolder"
      : "analisa.file.navJudulBerkas",
  );
  return (
    <Sambar onTutup={onTutup} judul={judul} uji="file-tree-dialog">
      <div className="file-dialog-kepala">
        <h2 className="file-dialog-judul">{judul}</h2>
        <button
          type="button"
          className="file-dialog-tutup"
          aria-label={t("analisa.file.ubahTutup")}
          onClick={onTutup}
          data-uji="file-tree-dialog-tutup"
        >
          <X size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <form
        className="file-tree-form"
        onSubmit={(event) => {
          event.preventDefault();
          onKirim();
        }}
        noValidate
      >
        <div className="file-dialog-grup">
          <label className="file-dialog-label" htmlFor="file-tree-dialog-nama">
            {t("analisa.file.navNama")}
            <span className="file-dialog-wajib" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="file-tree-dialog-nama"
            ref={kolom}
            className="file-dialog-masukan"
            type="text"
            maxLength={60}
            value={nilai}
            placeholder={t(
              jenis === "folder"
                ? "analisa.file.navNamaTahanFolder"
                : "analisa.file.navNamaTahan",
            )}
            onChange={(event) => onNilai(event.target.value)}
            data-uji="file-tree-dialog-nama"
          />
        </div>
        {jenis === "berkas" ? (
          <div className="file-dialog-grup">
            <span className="file-dialog-label" id="file-tree-dialog-tipe">
              {t("analisa.file.navTipe")}
            </span>
            <div
              className="file-dialog-tipe"
              role="group"
              aria-labelledby="file-tree-dialog-tipe"
            >
              {tipeListrik.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`file-dialog-kartu ${tipe === item.id ? "aktif" : ""}`}
                  aria-pressed={tipe === item.id}
                  onClick={() => onTipe(item.id)}
                  data-uji={`file-tree-dialog-tipe-${item.id}`}
                >
                  {t(item.kunci)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="file-tree-selangkar">
          <button
            type="button"
            className="file-tree-batal"
            onClick={onTutup}
            data-uji="file-tree-dialog-batal"
          >
            {t("analisa.file.navBatal")}
          </button>
          <button
            type="submit"
            className="file-tree-kirim"
            data-uji="file-tree-dialog-kirim"
          >
            {t("analisa.file.navBuat")}
          </button>
        </div>
      </form>
    </Sambar>
  );
}

/** Konfirmasi hapus: berkas, atau folder beserta isinya. */
export function DialogHapus({ t, target, onTutup, onKonfirmasi }) {
  useEscapeDialog(onTutup);
  const folder = target.jenis === "folder";
  return (
    <Sambar
      onTutup={onTutup}
      judul={t(
        folder
          ? "analisa.file.navHapusJudulFolder"
          : "analisa.file.navHapusJudul",
      )}
      uji="file-tree-hapus"
    >
      <div className="file-dialog-kepala">
        <h2 className="file-dialog-judul">
          {t(
            folder
              ? "analisa.file.navHapusJudulFolder"
              : "analisa.file.navHapusJudul",
          )}
        </h2>
        <button
          type="button"
          className="file-dialog-tutup"
          aria-label={t("analisa.file.ubahTutup")}
          onClick={onTutup}
          data-uji="file-tree-hapus-tutup"
        >
          <X size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <p className="file-tree-hapus-teks" data-uji="file-tree-hapus-teks">
        {folder && target.isi
          ? t("analisa.file.navHapusIsi", {
              nama: target.nama,
              jumlah: target.isi,
            })
          : t("analisa.file.navHapusTeks", { nama: target.nama })}
      </p>
      <div className="file-tree-selangkar">
        <button
          type="button"
          className="file-tree-batal"
          onClick={onTutup}
          data-uji="file-tree-hapus-batal"
        >
          {t("analisa.file.navBatal")}
        </button>
        <button
          type="button"
          className="file-tree-kirim file-tree-kirim-bahaya"
          onClick={onKonfirmasi}
          data-uji="file-tree-hapus-konfirmasi"
        >
          {t("analisa.file.navHapusKonfirmasi")}
        </button>
      </div>
    </Sambar>
  );
}

/**
 * Tempel PGN ke berkas pohon.
 *
 * Ini satu-satunya jalur tulis isi berkas di Maestro, dan ia ada karena
 * perbedaan platform, bukan karena hiasan: upstream menulis berkas `.pgn` lewat
 * sistem berkas desktop — `createFile` menuliskan PGN kosong
 * (`utils/files.ts:129-134`) lalu papan "menambah partai" ke berkas dengan
 * append `\n\n<PGN>\n\n` (`BoardAnalysis.tsx:103-124`). Aplikasi browser tidak
 * punya berkas untuk ditimpa, jadi titik tulis dipindah ke kartu berkasnya
 * sendiri. Nama + tipe (sidecar) tidak ikut berubah: yang ditulis hanya isinya.
 */
export function DialogTempel({ t, nama, nilai, onNilai, onKirim, onTutup }) {
  const kolom = useRef(null);
  useEscapeDialog(onTutup);
  useEffect(() => {
    const el = kolom.current;
    if (el && typeof el.focus === "function") el.focus();
  }, []);
  return (
    <Sambar
      onTutup={onTutup}
      judul={t("analisa.file.tempelJudul")}
      uji="file-tree-tempel"
    >
      <div className="file-dialog-kepala">
        <h2 className="file-dialog-judul">{t("analisa.file.tempelJudul")}</h2>
        <button
          type="button"
          className="file-dialog-tutup"
          aria-label={t("analisa.file.ubahTutup")}
          onClick={onTutup}
          data-uji="file-tree-tempel-tutup"
        >
          <X size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <form
        className="file-tree-form"
        onSubmit={(event) => {
          event.preventDefault();
          onKirim();
        }}
        noValidate
      >
        <div className="file-dialog-grup">
          <label className="file-dialog-label" htmlFor="file-tree-tempel-isi">
            {t("analisa.file.tempelNama", { nama })}
          </label>
          <textarea
            id="file-tree-tempel-isi"
            ref={kolom}
            className="file-tree-kolom"
            rows={10}
            spellCheck={false}
            value={nilai}
            placeholder={
              '[Event "…"]\n[White "…"]\n[Black "…"]\n\n1. e4 e5 2. Nf3 1-0'
            }
            onChange={(event) => onNilai(event.target.value)}
            data-uji="file-tree-tempel-isi"
          />
          <p className="file-tree-catatan">
            {t("analisa.file.tempelKeterangan")}
          </p>
        </div>
        <div className="file-tree-selangkar">
          <button
            type="button"
            className="file-tree-batal"
            onClick={onTutup}
            data-uji="file-tree-tempel-batal"
          >
            {t("analisa.file.navBatal")}
          </button>
          <button
            type="submit"
            className="file-tree-kirim"
            data-uji="file-tree-tempel-kirim"
          >
            {t("analisa.file.tempelSimpan")}
          </button>
        </div>
      </form>
    </Sambar>
  );
}
