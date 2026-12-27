/**
 * Layar "File" — tiruan mock desain manajer berkas + detail repertoar.
 *
 * Status: DESAIN DUA KEADAAN, DATA MASIH STATIS. Panel kanan punya dua keadaan
 * seperti mock: `file-kosong` saat belum ada berkas terpilih dan `file-rinci`
 * saat sebuah berkas dipilih. Yang sudah hidup hanyalah keadaan tampilan lokal
 * (berkas terpilih, teks cari, pill aktif, ply papan) — tidak ada penyimpanan,
 * basis data, engine, atau langganan konteks papan. Saat kontrak data
 * ditentukan, keadaan-keadaan ini yang pertama kali dipindahkan ke sumber nyata.
 */
import { useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FilePlus2,
  FileText,
  FolderPlus,
  Pencil,
  Search,
  SearchCheck,
} from "lucide-react";
import { useI18n } from "../../lib/i18n.jsx";
import {
  BERKAS, KATEGORI_BERKAS, NOTASI, PARTAI_STATIS, PLY_AKHIR, PLY_AWAL, POSISI, REPETO_STATIS,
} from "./dataStatis.js";
import PapanStatis from "./komponen/PapanStatis.jsx";
import "./file.css";

const BATAS_PLY = (nilai) => Math.max(PLY_AWAL, Math.min(PLY_AKHIR, nilai));

export default function File() {
  const { t } = useI18n();
  const label = (kunci) => t(`analisa.file.${kunci}`);
  const [terpilih, setTerpilih] = useState(null);
  const [kueri, setKueri] = useState("");
  const [kategori, setKategori] = useState(null);
  const [ply, setPly] = useState(PLY_AWAL);

  const berkas = BERKAS.find((item) => item.id === terpilih) ?? null;
  const saring = kueri.trim().toLowerCase();
  const daftar = saring ? BERKAS.filter((item) => item.nama.toLowerCase().includes(saring)) : BERKAS;
  const lompat = (tujuan) => setPly(BATAS_PLY(tujuan));

  // Menekan berkas yang sedang terpilih membatalkan pilihan → kembali ke keadaan kosong.
  const pilihBerkas = (id) => setTerpilih((sebelum) => (sebelum === id ? null : id));
  // Pil hanya menandai pilihannya sendiri (persis mock): `kategori` belum
  // menyaring daftar karena kategori berkas nyata belum terdefinisi.
  const pillAktif = (kunci) => setKategori((sebelum) => (sebelum === kunci ? null : kunci));

  const jumlahPartai = PARTAI_STATIS.length === 1
    ? label("satuPartai")
    : label("jumlahPartai").replace("{jumlah}", String(PARTAI_STATIS.length));

  return (
    <section className="file-layar" data-uji="file-halaman" aria-label={label("judul")}>
      <h1 className="sr-only">{label("judul")}</h1>

      <div className="file-panel" data-uji="file-panel-berkas">
        <div className="file-kepala">
          <div className="file-cari">
            <Search size={14} strokeWidth={2} aria-hidden="true" />
            <input
              type="search"
              value={kueri}
              onChange={(event) => setKueri(event.target.value)}
              aria-label={label("cari")}
              placeholder={label("cari")}
            />
          </div>
          <button type="button" className="file-ikon" aria-label={label("berkasBaru")} aria-disabled="true" data-uji="file-aksi-berkas">
            <FilePlus2 size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button type="button" className="file-ikon" aria-label={label("folderBaru")} aria-disabled="true" data-uji="file-aksi-folder">
            <FolderPlus size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="file-filter" role="group" aria-label={label("filter")}>
          {KATEGORI_BERKAS.map((item) => (
            <button
              key={item.kunci}
              type="button"
              className="file-pill"
              aria-pressed={kategori === item.kunci}
              data-kategori={item.kunci}
              onClick={() => pillAktif(item.kunci)}
              data-uji={`file-filter-${item.kunci}`}
            >
              {label(`kategori${item.kunci[0].toUpperCase()}${item.kunci.slice(1)}`)}
            </button>
          ))}
        </div>

        <ul className="file-daftar" aria-label={label("daftar")} data-uji="file-daftar">
          {daftar.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="file-baris"
                aria-pressed={terpilih === item.id}
                onClick={() => pilihBerkas(item.id)}
                data-uji={`file-baris-${item.id}`}
              >
                <BookOpen size={15} strokeWidth={1.8} aria-hidden="true" />
                <span>{item.nama}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="file-panel" data-uji="file-panel-reperto">
        {!berkas ? (
          <div className="file-kosong" data-uji="file-keadaan-kosong">
            <span className="file-kosong-ikon" aria-hidden="true">
              <FileText size={28} strokeWidth={1.8} />
            </span>
            <p className="file-kosong-teks" data-uji="file-kosong-teks">{label("belumTerpilih")}</p>
          </div>
        ) : (
          <div className="file-rinci" data-uji="file-keadaan-rinci">
            <div className="file-rinci-kepala">
              <p className="file-rinci-judul" data-uji="file-rinci-judul">{berkas.nama}</p>
              <span className="file-rinci-lencana" data-uji="file-rinci-lencana">{label(REPETO_STATIS.lencana)}</span>
            </div>

            <div className="file-aksi-bar">
              <div className="file-aksi-isi">
                <button type="button" className="file-aksi-tipis" aria-label={label("analisis")} aria-disabled="true" data-uji="file-aksi-analisis">
                  <SearchCheck size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
                <button type="button" className="file-aksi-tipis" aria-label={label("ubah")} aria-disabled="true" data-uji="file-aksi-ubah">
                  <Pencil size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
              <p className="file-jumlah" data-uji="file-jumlah-partai">{jumlahPartai}</p>
              <span aria-hidden="true" />
            </div>

            <ul className="file-partai" aria-label={label("partai")} data-uji="file-partai-daftar">
              {PARTAI_STATIS.map((partai) => (
                <li key={partai.indeks} className="file-partai-baris">
                  <span className="file-partai-indeks">{partai.indeks}</span>
                  <span className="file-partai-nama">{berkas.nama}</span>
                </li>
              ))}
            </ul>

            <div className="file-bawah">
              <PapanStatis posisi={POSISI[ply]} label={label("papan")} />
              <div className="file-notasi-kolom">
                <div className="file-notasi" aria-label={label("notasi")} data-uji="file-notasi">
                  {NOTASI.map((baris) => (
                    <p key={baris.nomor} className="file-notasi-baris">
                      <span className="file-notasi-nomor">{baris.nomor}.</span>
                      {baris.ply.map((langkah) => (
                        <button
                          key={langkah.ply}
                          type="button"
                          className={`file-notasi-san ${ply === langkah.ply ? "aktif" : ""}`}
                          aria-pressed={ply === langkah.ply}
                          onClick={() => lompat(langkah.ply)}
                          data-uji={`file-langkah-${langkah.ply}`}
                        >
                          {langkah.san}
                        </button>
                      ))}
                    </p>
                  ))}
                </div>
                <div className="file-nav" role="group" aria-label={label("navigasi")} data-uji="file-nav">
                  {[
                    { kunci: "awal", tujuan: PLY_AWAL, Ikon: ChevronsLeft, uji: "file-nav-awal" },
                    { kunci: "sebelum", tujuan: ply - 1, Ikon: ChevronLeft, uji: "file-nav-sebelum" },
                    { kunci: "sesudah", tujuan: ply + 1, Ikon: ChevronRight, uji: "file-nav-sesudah" },
                    { kunci: "akhir", tujuan: PLY_AKHIR, Ikon: ChevronsRight, uji: "file-nav-akhir" },
                  ].map(({ kunci, tujuan, Ikon, uji }) => (
                    <button key={kunci} type="button" className="file-nav-tombol" aria-label={label(kunci)} onClick={() => lompat(tujuan)} data-uji={uji}>
                      <Ikon size={14} strokeWidth={2} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
