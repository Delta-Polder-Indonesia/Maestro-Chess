/**
 * Layar "File" — tiruan statis mock desain manajer berkas + detail repertoar.
 *
 * Status: DESAIN, BELUM ADA PERILAKU. Semua kontrol dirender apa adanya supaya
 * tata letak dan tipografi bisa dinilai, tetapi belum punya penangan klik,
 * input, maupun sumber data nyata: `aria-disabled="true"` menandai bahwa aksi
 * belum aktif (dan `readOnly` pada kolom cari menandai bahwa mengetik belum
 * memiliki efek). Konten dinamis dan interaksinya menyusul begitu kontrak
 * datanya ditentukan.
 *
 * Layar ini juga sengaja tidak menyentuh fitur lain: tidak membaca penyimpanan,
 * tidak berlangganan konteks papan/engine, dan tidak menulis preferensi.
 */
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FilePlus2,
  FolderPlus,
  Pencil,
  Search,
  SearchCheck,
} from "lucide-react";
import { useI18n } from "../../lib/i18n.jsx";
import { BERKAS, KATEGORI_BERKAS, NOTASI, POSISI_AWAL, REPERTO_AKTIF } from "./dataStatis.js";
import PapanStatis from "./komponen/PapanStatis.jsx";
import "./file.css";

export default function File() {
  const { t } = useI18n();
  const label = (kunci) => t(`analisa.file.${kunci}`);
  const jumlahPartai = REPERTO_AKTIF.jumlahPartai === 1
    ? label("satuPartai")
    : label("jumlahPartai").replace("{jumlah}", String(REPERTO_AKTIF.jumlahPartai));

  return (
    <section className="file-layar" data-uji="file-halaman" aria-label={label("judul")}>
      <h1 className="sr-only">{label("judul")}</h1>

      <div className="file-panel" data-uji="file-panel-berkas">
        <div className="file-kepala">
          <div className="file-cari">
            <Search size={15} strokeWidth={2} aria-hidden="true" />
            <input type="text" readOnly aria-label={label("cari")} placeholder={label("cari")} />
          </div>
          <button type="button" className="file-ikon" aria-label={label("berkasBaru")} aria-disabled="true" data-uji="file-aksi-berkas">
            <FilePlus2 size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button type="button" className="file-ikon" aria-label={label("folderBaru")} aria-disabled="true" data-uji="file-aksi-folder">
            <FolderPlus size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="file-filter" role="group" aria-label={label("filter")}>
          {KATEGORI_BERKAS.map((kategori) => (
            <button
              key={kategori.kunci}
              type="button"
              className="file-pill"
              aria-disabled="true"
              data-kategori={kategori.kunci}
              data-uji={`file-filter-${kategori.kunci}`}
            >
              {label(`kategori${kategori.kunci[0].toUpperCase()}${kategori.kunci.slice(1)}`)}
            </button>
          ))}
        </div>

        <ul className="file-daftar" data-uji="file-daftar">
          {BERKAS.map((berkas) => (
            <li key={berkas.id}>
              <button
                type="button"
                className="file-baris"
                aria-disabled="true"
                aria-current={berkas.terpilih ? "true" : undefined}
                data-uji={`file-baris-${berkas.id}`}
              >
                <BookOpen size={15} strokeWidth={1.8} aria-hidden="true" />
                <span>{berkas.nama}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="file-panel" data-uji="file-panel-reperto">
        <div className="file-reperto-kepala">
          <p className="file-reperto-judul" data-uji="file-reperto-judul">{REPERTO_AKTIF.judul}</p>
          <span className="file-reperto-lencana" data-uji="file-reperto-lencana">{label(REPERTO_AKTIF.lencana)}</span>
        </div>

        <div className="file-partai-kepala">
          <div className="file-partai-aksi">
            <button type="button" className="file-ikon-tipis" aria-label={label("analisis")} aria-disabled="true" data-uji="file-aksi-analisis">
              <SearchCheck size={17} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <button type="button" className="file-ikon-tipis" aria-label={label("ubah")} aria-disabled="true" data-uji="file-aksi-ubah">
              <Pencil size={17} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
          <p className="file-partai-jumlah" data-uji="file-partai-jumlah">{jumlahPartai}</p>
        </div>

        <ul className="file-partai-daftar" aria-label={label("partai")} data-uji="file-partai-daftar">
          {REPERTO_AKTIF.partai.map((partai) => (
            <li key={partai.indeks} className="file-partai-baris">
              <span className="file-partai-indeks">{partai.indeks}</span>
              <span>{partai.nama}</span>
            </li>
          ))}
        </ul>

        <div className="file-bawah">
          <PapanStatis posisi={POSISI_AWAL} label={label("papan")} />
          <div className="file-notasi-kolom">
            <div className="file-notasi" aria-label={label("notasi")} data-uji="file-notasi">
              {NOTASI.map((baris) => (
                <p key={baris.nomor} className="file-notasi-baris">
                  <span className="file-notasi-nomor">{baris.nomor}.</span>
                  {baris.ply.map((ply) => (
                    <span key={`${baris.nomor}-${ply}`} className="file-notasi-ply">{ply}</span>
                  ))}
                </p>
              ))}
            </div>
            <div className="file-nav" role="group" aria-label={label("navigasi")} data-uji="file-nav">
              {[
                { kunci: "awal", Ikon: ChevronsLeft, uji: "file-nav-awal" },
                { kunci: "sebelum", Ikon: ChevronLeft, uji: "file-nav-sebelum" },
                { kunci: "sesudah", Ikon: ChevronRight, uji: "file-nav-sesudah" },
                { kunci: "akhir", Ikon: ChevronsRight, uji: "file-nav-akhir" },
              ].map(({ kunci, Ikon, uji }) => (
                <button key={kunci} type="button" className="file-nav-tombol" aria-label={label(kunci)} aria-disabled="true" data-uji={uji}>
                  <Ikon size={15} strokeWidth={2} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
