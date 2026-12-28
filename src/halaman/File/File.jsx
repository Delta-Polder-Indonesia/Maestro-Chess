/**
 * Layar "File" — pengelola berkas permainan + riwayat main.
 *
 * Status: DUA KEADAAN panel kanan (kosong / rinci) dan datanya NYATA dari
 * penyimpanan file: berkas berasal dari riwayat permainan lokal (tabel `games`,
 * dibaca lewat `src/modul/berkas/riwayatMain.js`), bukan dari basis data layar
 * Database yang khusus report analisa Chess.com/Lichess.
 *
 * Tab penyaring di kepala panel kiri bukan daftar label tetap: isinya fitur
 * yang benar-benar punya berkas di penyimpanan (Main Catur, Play Bots,
 * Variants), masing-masing dengan nama fitur aslinya dari kamus. Fitur yang
 * tidak berisi tidak punya tab, dan satu tab tidak pernah mencampur dua fitur.
 *
 * Pembagian panel (aturan layout layar kerja Maestro): daftar riwayat
 * pertandingan SELALU hidup di panel kiri, bersama daftar berkas. Panel kanan
 * adalah detail berkas terpilih — kepala berkas (nama + lencana), baris aksi
 * berkas + jumlah partai, papan catur + notasi langkah, dan tombol navigasi —
 * dan tidak pernah memuat daftar partai. Jadi riwayat dan papan bisa dilihat
 * sekaligus, dan memilih partai di kiri langsung mengubah papan di kanan.
 *
 * Yang belum ada: bikin/ubah/hapus berkas, folder, ekspor, dan membuka partai ke
 * layar analisa — tombolnya ditandai `aria-disabled` supaya tidak berpura-pura
 * berfungsi.
 */
import { useEffect, useMemo, useState } from "react";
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
import { FITUR_BERKAS, kunciJudulFitur } from "../../modul/berkas/kelompok.js";
import { namaVarian } from "../../modul/berkas/varian.js";
import { useRiwayatMain } from "./logika/useRiwayatMain.js";
import PapanStatis from "./komponen/PapanStatis.jsx";
import "./file.css";

const labelKategori = (t, kunci) =>
  t(
    `analisa.file.kategori${String(kunci || "")
      .slice(0, 1)
      .toUpperCase()}${String(kunci || "").slice(1)}`,
  );

/**
 * Nama berkas = nama fiturnya, dari kamus yang sama dengan kartu fitur layar
 * Papan. Tanpa kunci kamus (fitur baru yang belum diberi nama) `nama` berkas
 * tetap dipakai supaya tidak ada baris berlabel kosong.
 */
const namaBerkas = (item, t) => {
  const kunci = kunciJudulFitur(item?.fitur);
  return kunci ? t(kunci) : item?.nama || "";
};
const tanggal = (nilai, locale) => {
  if (!nilai) return "";
  try {
    return new Intl.DateTimeFormat(locale || "id", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(nilai));
  } catch {
    return "";
  }
};

export default function File() {
  const { t, bahasa } = useI18n();
  const label = (kunci) => t(`analisa.file.${kunci}`);
  const [kueri, setKueri] = useState("");
  const [fitur, setFitur] = useState(null);
  const {
    status,
    galat,
    daftar,
    terpilih,
    pilih,
    partai,
    statusPartai,
    aktifId,
    bukaPartai,
    barisNotasi,
    ply,
    lompat,
    grid,
    varian,
    pratinjauVarian,
    imporVarian,
  } = useRiwayatMain();

  const berkas = daftar.find((item) => item.id === terpilih) ?? null;
  const saring = kueri.trim().toLowerCase();

  /*
   * Panah kiri/kanan (dan Home/End) memindahkan ply pada partai terpilih —
   * kontrak interaksi layar kerja. Fokus kolom ketik tidak dirampas, dan
   * listener hanya hidup selama layar File terpasang.
   */
  useEffect(() => {
    if (!berkas || typeof window === "undefined") return undefined;
    const plyTerakhir = barisNotasi.length
      ? barisNotasi.at(-1).ply.at(-1).ply
      : 0;
    const tekan = (event) => {
      const target = event.target;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      )
        return;
      if (event.key === "ArrowLeft") lompat(Math.max(0, ply - 1));
      else if (event.key === "ArrowRight")
        lompat(Math.min(plyTerakhir, ply + 1));
      else if (event.key === "Home") lompat(0);
      else if (event.key === "End") lompat(plyTerakhir);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [berkas, barisNotasi, ply, lompat]);

  /*
   * Tab penyaring dibangun dari berkas yang benar-benar ada, bukan dari daftar
   * statis: satu tab = satu fitur yang punya penyimpanan (Main Catur, Play Bots,
   * Variants). Fitur yang tidak berisi tidak pernah ditawarkan, jadi tidak ada
   * tab yang menipu; dan karena tiap berkas punya satu `fitur`, satu tab tidak
   * pernah mencampur permainan dari fitur berbeda.
   */
  const tab = useMemo(() => {
    const ada = [...new Set(daftar.map((item) => item.fitur).filter(Boolean))];
    const dikenal = FITUR_BERKAS.filter((item) => ada.includes(item.fitur));
    const lain = ada
      .filter((nilai) => !FITUR_BERKAS.some((item) => item.fitur === nilai))
      .map((nilai) => ({ fitur: nilai, kunciJudul: null }));
    return [...dikenal, ...lain];
  }, [daftar]);

  const tampil = useMemo(
    () =>
      daftar.filter((item) => {
        if (fitur && item.fitur !== fitur) return false;
        if (!saring) return true;
        return (
          namaBerkas(item, t).toLowerCase().includes(saring) ||
          String(item.nama || "")
            .toLowerCase()
            .includes(saring)
        );
      }),
    [daftar, fitur, saring, t],
  );

  /**
   * Tekan tab: daftar tersekat ke fitur itu, dan panel kanan ikut pindah ke
   * berkas fitur tersebut supaya tidak ada partai fitur lain yang tertinggal di
   * papan. Tab aktif ditekan lagi = lepas sekat.
   */
  const pilihTab = (nilai) => {
    const berikutnya = fitur === nilai ? null : nilai;
    setFitur(berikutnya);
    if (!berikutnya) return;
    const milik = daftar.find((item) => item.fitur === berikutnya);
    if (milik && milik.id !== terpilih) pilih(milik.id);
  };

  const jumlah = berkas?.jumlahPartai ?? 0;
  const jumlahTeks =
    jumlah === 1
      ? label("satuPartai")
      : label("jumlahPartai").replace("{jumlah}", String(jumlah));

  /*
   * Pemilih permainan (spec En Croissant / LiveCodes): daftar riwayat di
   * kanan adalah pemilihnya. Label satu partai dipakai untuk baris riwayat
   * SEKALIGUS judul header kanan — satu sumber, jadi header tidak pernah
   * menunjuk partai yang berbeda dari papan. Tanpa partai aktif (memuat /
   * kosong / galat) header jatuh ke nama berkas.
   */
  const labelPartai = (item) =>
    label("berhadapan")
      .replace("{putih}", item?.putih ?? "")
      .replace("{hitam}", item?.hitam ?? "");
  const partaiAktif = partai.find((item) => item.id === aktifId) ?? null;
  const judulKanan = partaiAktif
    ? labelPartai(partaiAktif)
    : namaBerkas(berkas, t);

  return (
    <section
      className="file-layar"
      data-uji="file-halaman"
      aria-label={label("judul")}
    >
      {/* Kepala layar terlihat: judul "File" setinggi 32px + jarak 16px ke
          dua panel, seperti baris page-header pada desain acuan. */}
      <div className="file-kepala-layar" data-uji="file-kepala-layar">
        <h1 className="file-judul-layar">{label("judul")}</h1>
      </div>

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
          <button
            type="button"
            className="file-ikon"
            aria-label={label("berkasBaru")}
            aria-disabled="true"
            data-uji="file-aksi-berkas"
          >
            <FilePlus2 size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="file-ikon"
            aria-label={label("folderBaru")}
            aria-disabled="true"
            data-uji="file-aksi-folder"
          >
            <FolderPlus size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        {/*
          Sekat tab dari jumlah baris: dengan satu fitur saja tabnya tidak
          menawarkan apa-apa, jadi barisnya tidak dipasang. Tidak ada tab
          mati yang membuat pengguna mengira ada fitur yang tersimpan.
        */}
        {tab.length > 1 ? (
          <div
            className="file-filter"
            role="group"
            aria-label={label("filter")}
          >
            {tab.map((item) => {
              const partaiTab = daftar.reduce(
                (jumlah, berkasItem) =>
                  berkasItem.fitur === item.fitur
                    ? jumlah + (berkasItem.jumlahPartai || 0)
                    : jumlah,
                0,
              );
              return (
                <button
                  key={item.fitur}
                  type="button"
                  className="file-pill"
                  aria-pressed={fitur === item.fitur}
                  data-fitur={item.fitur}
                  onClick={() => pilihTab(item.fitur)}
                  data-uji={`file-filter-${item.fitur}`}
                >
                  <span className="file-pill-nama">
                    {item.kunciJudul ? t(item.kunciJudul) : item.fitur}
                  </span>
                  <span className="file-pill-jumlah">{partaiTab}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <ul
          className="file-daftar"
          aria-label={label("daftar")}
          data-uji="file-daftar"
        >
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
                <span>{namaBerkas(item, t)}</span>
                <span className="file-baris-jumlah">{item.jumlahPartai}</span>
              </button>
            </li>
          ))}
          {status === "siap" && !tampil.length ? (
            <li
              className="file-daftar-kosong"
              data-uji={galat ? "file-galat" : "file-daftar-kosong"}
            >
              {galat ? label("galatMuat") : label("belumAdaBerkas")}
            </li>
          ) : null}
        </ul>
        {status === "memuat" ? (
          <div className="file-kosong" data-uji="file-keadaan-memuat">
            <span className="file-kosong-ikon" aria-hidden="true">
              <FileText size={28} strokeWidth={1.8} />
            </span>
            <p className="file-kosong-teks" data-uji="file-memuat-teks">
              {label("memuat")}
            </p>
          </div>
        ) : null}
      </div>

      <div className="file-panel" data-uji="file-panel-rinci">
        {!berkas ? (
          <div className="file-kosong" data-uji="file-keadaan-kosong">
            <span className="file-kosong-ikon" aria-hidden="true">
              <FileText size={28} strokeWidth={1.8} />
            </span>
            <p className="file-kosong-teks" data-uji="file-kosong-teks">
              {label("belumTerpilih")}
            </p>
          </div>
        ) : (
          <div className="file-rinci" data-uji="file-keadaan-rinci">
            <div className="file-rinci-kepala">
              <p
                className="file-rinci-judul"
                data-uji="file-rinci-judul"
                data-partai={partaiAktif?.id ?? null}
              >
                {judulKanan}
              </p>
              <span
                className="file-rinci-lencana"
                data-uji="file-rinci-lencana"
              >
                {labelKategori(t, berkas.kategori)}
              </span>
            </div>

            <div className="file-aksi-bar">
              <div className="file-aksi-isi">
                <button
                  type="button"
                  className="file-aksi-tipis"
                  aria-label={label("analisis")}
                  aria-disabled="true"
                  data-uji="file-aksi-analisis"
                >
                  <SearchCheck size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="file-aksi-tipis"
                  aria-label={label("ubah")}
                  aria-disabled="true"
                  data-uji="file-aksi-ubah"
                >
                  <Pencil size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
              <p className="file-jumlah" data-uji="file-jumlah-partai">
                {jumlahTeks}
              </p>
              <span aria-hidden="true" />
            </div>
            {berkas ? (
              <div className="file-riwayat" data-uji="file-riwayat">
                <ul
                  className="file-partai"
                  aria-label={label("partai")}
                  data-uji="file-partai-daftar"
                >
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
                          {labelPartai(item)}
                        </span>
                        {item.varian ? (
                          <span
                            className="file-partai-varian"
                            data-uji={`file-partai-varian-${item.id}`}
                          >
                            {namaVarian(item.varian, t)}
                          </span>
                        ) : null}
                        <span className="file-partai-tanggal">
                          {tanggal(item.waktu, bahasa)}
                        </span>
                      </button>
                    </li>
                  ))}
                  {statusPartai === "memuat" ? (
                    <li className="file-daftar-kosong">
                      {label("memuatPartai")}
                    </li>
                  ) : null}
                  {statusPartai === "galat" ? (
                    <li className="file-daftar-kosong">{label("galatMuat")}</li>
                  ) : null}
                  {statusPartai === "siap" && !partai.length ? (
                    <li
                      className="file-daftar-kosong"
                      data-uji="file-partai-kosong"
                    >
                      {label("belumAdaPartai")}
                    </li>
                  ) : null}
                </ul>

                {berkas.bacaSaja ? (
                  <div className="file-varian" data-uji="file-varian-bagian">
                    <div className="file-varian-kepala">
                      <div className="file-varian-teks">
                        <p className="file-varian-judul">
                          {label("imporVarianLama")}
                        </p>
                        <p className="file-varian-keterangan">
                          {label("imporVarianKeterangan")}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="file-varian-tombol"
                        data-uji="file-varian-pratinjau"
                        disabled={varian.memuat || varian.mengimpor}
                        onClick={() => void pratinjauVarian()}
                      >
                        {varian.memuat
                          ? label("imporVarianMemuat")
                          : label("imporVarianPratinjau")}
                      </button>
                    </div>
                    {varian.galat ? (
                      <p
                        className="file-varian-galat"
                        role="alert"
                        data-uji="file-varian-galat"
                      >
                        {label("imporVarianGagal")}
                      </p>
                    ) : null}
                    {varian.status && varian.status.status !== "belum" ? (
                      <p
                        className="file-varian-status"
                        role="status"
                        data-uji="file-varian-status"
                      >
                        {varian.status.status === "tertunda"
                          ? label("imporVarianTertunda")
                          : label("imporVarianSelesai")
                              .replace("{jumlah}", varian.status.tersimpan || 0)
                              .replace("{sudah}", varian.status.sudah || 0)
                              .replace(
                                "{gagal}",
                                (varian.status.gagal || 0) +
                                  (varian.status.konflik || 0),
                              )}
                      </p>
                    ) : null}
                    {varian.pratinjau ? (
                      <div
                        className="file-varian-daftar"
                        data-uji="file-varian-pratinjau-hasil"
                      >
                        {varian.pratinjau.length ? (
                          <>
                            <ul className="file-varian-isi">
                              {varian.pratinjau.map((butir, indeks) => (
                                <li
                                  key={butir.id || indeks}
                                  className="file-varian-baris"
                                >
                                  <span className="file-varian-baris-nama">
                                    {namaVarian(butir.variant, t) || butir.id}
                                  </span>
                                  <span className="file-varian-baris-id">
                                    {butir.id}
                                  </span>
                                  <span className="file-varian-baris-status">
                                    {t(
                                      `analisa.file.imporVarianStatus.${butir.status}`,
                                    )}
                                  </span>
                                  {butir.alasan ? (
                                    <span className="file-varian-baris-alasan">
                                      {t(
                                        `analisa.file.imporVarianAlasan.${butir.alasan}`,
                                      )}
                                    </span>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                            <button
                              type="button"
                              className="file-varian-tombol file-varian-tombol-utama"
                              data-uji="file-varian-impor"
                              disabled={
                                varian.mengimpor ||
                                !varian.pratinjau.some(
                                  (butir) =>
                                    butir.status !== "sudah" &&
                                    butir.status !== "terhapus",
                                )
                              }
                              onClick={() => void imporVarian()}
                            >
                              {varian.mengimpor
                                ? label("imporVarianMengimpor")
                                : label("imporVarianMulai")}
                            </button>
                          </>
                        ) : (
                          <p
                            className="file-varian-kosong"
                            data-uji="file-varian-kosong"
                          >
                            {label("imporVarianKosong")}
                          </p>
                        )}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="file-bawah">
              <PapanStatis posisi={grid} label={label("papan")} />
              <div className="file-notasi-kolom">
                <div
                  className="file-notasi"
                  aria-label={label("notasi")}
                  data-uji="file-notasi"
                >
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
                  {!barisNotasi.length ? (
                    <p className="file-notasi-kosong">
                      {label("belumAdaLangkah")}
                    </p>
                  ) : null}
                </div>
                <div
                  className="file-nav"
                  role="group"
                  aria-label={label("navigasi")}
                  data-uji="file-nav"
                >
                  {[
                    {
                      kunci: "awal",
                      tujuan: 0,
                      Ikon: ChevronsLeft,
                      uji: "file-nav-awal",
                    },
                    {
                      kunci: "sebelum",
                      tujuan: ply - 1,
                      Ikon: ChevronLeft,
                      uji: "file-nav-sebelum",
                    },
                    {
                      kunci: "sesudah",
                      tujuan: ply + 1,
                      Ikon: ChevronRight,
                      uji: "file-nav-sesudah",
                    },
                    {
                      kunci: "akhir",
                      tujuan: barisNotasi.length
                        ? barisNotasi.at(-1).ply.at(-1).ply
                        : 0,
                      Ikon: ChevronsRight,
                      uji: "file-nav-akhir",
                    },
                  ].map(({ kunci, tujuan, Ikon, uji }) => (
                    <button
                      key={kunci}
                      type="button"
                      className="file-nav-tombol"
                      aria-label={label(kunci)}
                      onClick={() => lompat(tujuan)}
                      data-uji={uji}
                    >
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
