/**
 * Layar "File" — pengelola berkas permainan + riwayat main.
 *
 * Status: DUA KEADAAN panel kanan seperti mock (kosong / rinci) dan datanya
 * NYATA dari penyimpanan file: berkas berasal dari riwayat permainan lokal
 * (tabel `games`, dibaca lewat `src/modul/berkas/riwayatMain.js`), bukan dari
 * basis data layar Database yang khusus report analisa Chess.com/Lichess.
 *
 * Yang belum ada: bikin/ubah/hapus berkas, folder, ekspor, dan membuka partai ke
 * layar analisa — tombolnya ditandai `aria-disabled` supaya tidak berpura-pura
 * berfungsi.
 */
import { useMemo, useState } from "react";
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
import { KATEGORI_BERKAS } from "./dataStatis.js";
import { useRiwayatMain } from "./logika/useRiwayatMain.js";
import PapanStatis from "./komponen/PapanStatis.jsx";
import "./file.css";

const labelKategori = (t, kunci) => t(`analisa.file.kategori${String(kunci || "").slice(0, 1).toUpperCase()}${String(kunci || "").slice(1)}`);
const tanggal = (nilai, locale) => {
  if (!nilai) return "";
  try {
    return new Intl.DateTimeFormat(locale || "id", { day: "numeric", month: "short", year: "numeric" }).format(new Date(nilai));
  } catch {
    return "";
  }
};

export default function File() {
  const { t, bahasa } = useI18n();
  const label = (kunci) => t(`analisa.file.${kunci}`);
  const [kueri, setKueri] = useState("");
  const [kategori, setKategori] = useState(null);
  const {
    status, galat, daftar, terpilih, pilih,
    partai, statusPartai, aktifId, bukaPartai,
    barisNotasi, ply, lompat, grid,
  } = useRiwayatMain();

  const berkas = daftar.find((item) => item.id === terpilih) ?? null;
  const saring = kueri.trim().toLowerCase();
  const tampil = useMemo(() => daftar.filter((item) => {
    if (kategori && item.kategori !== kategori) return false;
    return !saring || item.nama.toLowerCase().includes(saring);
  }), [daftar, kategori, saring]);

  const jumlah = berkas?.jumlahPartai ?? 0;
  const jumlahTeks = jumlah === 1 ? label("satuPartai") : label("jumlahPartai").replace("{jumlah}", String(jumlah));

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
              onClick={() => setKategori((lama) => (lama === item.kunci ? null : item.kunci))}
              data-uji={`file-filter-${item.kunci}`}
            >
              {labelKategori(t, item.kunci)}
            </button>
          ))}
        </div>

        <ul className="file-daftar" aria-label={label("daftar")} data-uji="file-daftar">
          {tampil.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="file-baris"
                aria-pressed={terpilih === item.id}
                onClick={() => pilih(item.id)}
                data-uji={`file-baris-${item.id}`}
              >
                <BookOpen size={15} strokeWidth={1.8} aria-hidden="true" />
                <span>{item.nama}</span>
                <span className="file-baris-jumlah">{item.jumlahPartai}</span>
              </button>
            </li>
          ))}
          {status === "siap" && !tampil.length ? (
            <li className="file-daftar-kosong" data-uji={galat ? "file-galat" : "file-daftar-kosong"}>
              {galat ? label("galatMuat") : label("belumAdaBerkas")}
            </li>
          ) : null}
        </ul>
      </div>

      <div className="file-panel" data-uji="file-panel-reperto">
        {status === "memuat" ? (
          <div className="file-kosong" data-uji="file-keadaan-memuat">
            <span className="file-kosong-ikon" aria-hidden="true">
              <FileText size={28} strokeWidth={1.8} />
            </span>
            <p className="file-kosong-teks" data-uji="file-memuat-teks">{label("memuat")}</p>
          </div>
        ) : !berkas ? (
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
              <span className="file-rinci-lencana" data-uji="file-rinci-lencana">{labelKategori(t, berkas.kategori)}</span>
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
              <p className="file-jumlah" data-uji="file-jumlah-partai">{jumlahTeks}</p>
              <span aria-hidden="true" />
            </div>

            <ul className="file-partai" aria-label={label("partai")} data-uji="file-partai-daftar">
              {partai.map((item, indeks) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`file-partai-baris ${aktifId === item.id ? "aktif" : ""}`}
                    aria-pressed={aktifId === item.id}
                    onClick={() => bukaPartai(item.id)}
                    data-uji={`file-partai-${item.id}`}
                  >
                    <span className="file-partai-indeks">{indeks + 1}</span>
                    <span className="file-partai-nama">
                      {label("berhadapan").replace("{putih}", item.putih).replace("{hitam}", item.hitam)}
                    </span>
                    <span className="file-partai-tanggal">{tanggal(item.waktu, bahasa)}</span>
                  </button>
                </li>
              ))}
              {statusPartai === "memuat" ? <li className="file-daftar-kosong">{label("memuatPartai")}</li> : null}
              {statusPartai === "galat" ? <li className="file-daftar-kosong">{label("galatMuat")}</li> : null}
              {statusPartai === "siap" && !partai.length ? <li className="file-daftar-kosong" data-uji="file-partai-kosong">{label("belumAdaPartai")}</li> : null}
            </ul>

            <div className="file-bawah">
              <PapanStatis posisi={grid} label={label("papan")} />
              <div className="file-notasi-kolom">
                <div className="file-notasi" aria-label={label("notasi")} data-uji="file-notasi">
                  {barisNotasi.map((baris) => (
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
                  {!barisNotasi.length ? <p className="file-notasi-kosong">{label("belumAdaLangkah")}</p> : null}
                </div>
                <div className="file-nav" role="group" aria-label={label("navigasi")} data-uji="file-nav">
                  {[
                    { kunci: "awal", tujuan: 0, Ikon: ChevronsLeft, uji: "file-nav-awal" },
                    { kunci: "sebelum", tujuan: ply - 1, Ikon: ChevronLeft, uji: "file-nav-sebelum" },
                    { kunci: "sesudah", tujuan: ply + 1, Ikon: ChevronRight, uji: "file-nav-sesudah" },
                    { kunci: "akhir", tujuan: barisNotasi.length ? barisNotasi.at(-1).ply.at(-1).ply : 0, Ikon: ChevronsRight, uji: "file-nav-akhir" },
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
