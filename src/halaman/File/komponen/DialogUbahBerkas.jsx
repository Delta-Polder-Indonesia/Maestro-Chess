/**
 * Dialog "Ubah berkas" layar File — ukuran dan warna meniru mock pengguna apa
 * adanya (modal #16181d radius 10 pad 24/28 dengan border #262930 dan bayangan
 * 0 12px 32px; judul 20px/400; label 14px/600 + bintang #e5484d; input
 * #21242b/#353942 radius 6 pad 12/14 15px, fokus #81B64C; grid tipe 3 kolom
 * gap 16 dengan kartu 68px radius 8 — 2 kolom + 58px di bawah 600px; tombol
 * penuh #81B64C 15px/600). Angka-angka itu dikunci tes `file-layar-riwayat`.
 *
 * Fungsinya satu: mengganti LABEL berkas riwayat. Nama disimpan lewat
 * `src/modul/berkas/gantiNama.js` (localStorage, bukan skema IndexedDB).
 * Tipe berkas ditampilkan seperti di mock karena berkas-file layar ini adalah
 * kelompok tetap hasil riwayat main — memilih tipe lain tidak mengubah data,
 * dan kartu itu hanya ikut state visual, bukan dipakai diam-diam.
 *
 * Kabar ("Nama wajib diisi", "Berkas ... disimpan") TIDAK dirakit di sini:
 * `src/components/ui/INTERAKSI.md` + tes `interaksi-bersama` melarang halaman
 * menuliskan timer notifikasinya sendiri. Karena toast harus tetap terbaca
 * setelah dialognya tertutup, pesan dinaikkan ke layar lewat `onKabar` dan
 * `File.jsx` yang memasang `<Notifikasi>` bersama (kanan, tema aktif).
 *
 * Semua gaya hidup di `file.css` (ekspor statis menolak atribut `style`
 * inline), jadi komponen ini hanya memasang kelas + atribut aksesibilitas.
 */
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

/** Kartu tipe, urutan sama seperti mock. `kunci` = nilai `kategori` data. */
export const TIPE_BERKAS = [
  { id: "partai", kunci: "analisa.file.tipePartai" },
  { id: "repertoar", kunci: "analisa.file.tipeRepertoar" },
  { id: "turnamen", kunci: "analisa.file.tipeTurnamen" },
  { id: "tekaTeki", kunci: "analisa.file.tipeTekaTeki" },
  { id: "lainnya", kunci: "analisa.file.tipeLainnya" },
];

export default function DialogUbahBerkas({
  namaAwal,
  kategori,
  t,
  onSimpan,
  onTutup,
  onKabar,
}) {
  const [nama, setNama] = useState(namaAwal || "");
  const [tipe, setTipe] = useState(kategori || "partai");
  const kolom = useRef(null);

  // Fokus + seleksi nama saat dibuka; tanpa DOM (render satuan) dilewati.
  useEffect(() => {
    const el = kolom.current;
    if (el && typeof el.focus === "function") {
      el.focus();
      if (typeof el.select === "function") el.select();
    }
  }, []);

  /*
   * Esc menutup dialog SAJA. `areaKerja.jsx` juga mendengar Escape di
   * document untuk "kembali dari layar", dan kontraknya menghormati event yang
   * sudah dicegah — jadi pendengar ini dipasang pada fase capture (lebih dulu
   * daripada pendengar bubble document) lalu mencegah default. Tanpa ini,
   * menutup dialog ikut melempar pengguna keluar dari layar File.
   */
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

  const kirim = (event) => {
    event.preventDefault();
    const bersih = nama.trim();
    if (!bersih) {
      onKabar({ teks: t("analisa.file.ubahWajib"), jenis: "peringatan" });
      const el = kolom.current;
      if (el && typeof el.focus === "function") el.focus();
      return;
    }
    onSimpan(bersih, tipe);
    onKabar({
      teks: t("analisa.file.ubahTersimpan", { nama: bersih }),
      jenis: "sukses",
    });
    // Rename selesai = dialog menutup; toast-nya hidup di layar, bukan di sini.
    onTutup();
  };

  return (
    <div
      className="file-dialog-samar"
      data-uji="file-dialog-samar"
      onClick={onTutup}
    >
      <div
        className="file-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="file-dialog-judul"
        data-uji="file-dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="file-dialog-kepala">
          <h2
            className="file-dialog-judul"
            id="file-dialog-judul"
            data-uji="file-dialog-judul"
          >
            {t("analisa.file.ubahJudul")}
          </h2>
          <button
            type="button"
            className="file-dialog-tutup"
            aria-label={t("analisa.file.ubahTutup")}
            onClick={onTutup}
            data-uji="file-dialog-tutup"
          >
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <form className="file-dialog-form" onSubmit={kirim} noValidate>
          <div className="file-dialog-grup">
            <label className="file-dialog-label" htmlFor="file-dialog-nama">
              {t("analisa.file.ubahNama")}
              <span className="file-dialog-wajib" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="file-dialog-nama"
              ref={kolom}
              className="file-dialog-masukan"
              type="text"
              value={nama}
              maxLength={80}
              placeholder={t("analisa.file.ubahNamaTahan")}
              onChange={(event) => setNama(event.target.value)}
              data-uji="file-dialog-nama"
            />
          </div>

          <div className="file-dialog-grup">
            <span className="file-dialog-label" id="file-dialog-tipe-label">
              {t("analisa.file.ubahTipe")}
            </span>
            <div
              className="file-dialog-tipe"
              role="group"
              aria-labelledby="file-dialog-tipe-label"
              data-uji="file-dialog-tipe"
            >
              {TIPE_BERKAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`file-dialog-kartu ${tipe === item.id ? "aktif" : ""}`}
                  aria-pressed={tipe === item.id}
                  onClick={() => setTipe(item.id)}
                  data-uji={`file-dialog-tipe-${item.id}`}
                >
                  {t(item.kunci)}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="file-dialog-kirim"
            data-uji="file-dialog-kirim"
          >
            {t("analisa.file.ubahSimpan")}
          </button>
        </form>
      </div>
    </div>
  );
}
