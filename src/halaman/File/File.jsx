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
 * Yang sudah hidup:
 *   - pensil kepala = dialog "Ubah berkas" (`./komponen/DialogUbahBerkas.jsx`)
 *     untuk menamai ulang KELOMPOK riwayat main; labelnya di localStorage
 *     (`../../modul/berkas/gantiNama.js`) karena kelompok itu turunan tabel
 *     `games`, bukan baris yang bisa ditulis;
 *   - panel navigasi (`./komponen/PanelNavigasi.jsx`) = pohon berkas nyata
 *     (`../../modul/berkas/pohon.js`): bikin berkas/folder, pilih, buka/tutup
 *     folder, cari (folder terbuka saat kueri aktif), chip tipe tunggal,
 *     context menu Buka/Hapus, drag-drop beserta sidecar metadata, dan hotkey
 *     Delete dengan konfirmasi;
 *   - kartu berkas (`./komponen/LayarBerkas.jsx`) = kepala + DUA tombol (buka
 *     partai, ubah metadata), pemilih partai, papan pratinjau view-only,
 *     kontrol langkah, dan notasi jalur utama.
 *
 * Aksi "buka" mengirim satu blok PGN ke `bukaPapan({ pgn })` — tab baru pada
 * layar Papan Analisis, jalur tujuan yang terverifikasi ada di repo. Pemetaan
 * ke Play Bots / Main Catur / latihan Repertoar BELUM dikonfirmasi (tiga aturan:
 * partai selesai, autosave, cakupan varian) sehingga sengaja tidak dipakai
 * diam-diam; lihat `../../modul/berkas/bukaAksi.js`.
 *
 * Yang tetap belum ada, karena alur target (Files en-croissant 2da2fc5) juga
 * tidak punya: tombol ekspor dan tombol hapus partai. Tombol "analisis" di baris
 * aksi kelompok riwayat masih `aria-disabled` sampai tujuan Play Bots itu
 * dikonfirmasi.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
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
import Notifikasi from "../../components/ui/Notifikasi.jsx";
import { useI18n } from "../../lib/i18n.jsx";
import { FITUR_BERKAS, kunciJudulFitur } from "../../modul/berkas/kelompok.js";
import {
  bacaNamaBerkas,
  simpanNamaBerkas,
} from "../../modul/berkas/gantiNama.js";
import { namaVarian } from "../../modul/berkas/varian.js";
import { useRiwayatMain } from "./logika/useRiwayatMain.js";
import DialogUbahBerkas from "./komponen/DialogUbahBerkas.jsx";
import LayarBerkas from "./komponen/LayarBerkas.jsx";
import PanelNavigasi from "./komponen/PanelNavigasi.jsx";
import { bacaPohon, partaiDariBerkas } from "../../modul/berkas/pohon.js";
import { bolehDibuka } from "../../modul/berkas/bukaAksi.js";
import { useTabKerja } from "../../modul/sesi/index.js";
import PapanStatis from "./komponen/PapanStatis.jsx";
import "./file.css";

/*
 * `useTabKerja` sengaja melempar bila komponennya berada di luar
 * TabKerjaProvider. Layar File juga dirender satuan (tanpa provider) dan di
 * pratinjau statis, jadi konteksnya dibaca lewat pembungkus ini: tanpa provider
 * `bukaPapan` = `null`, dan aksi buka ditandai non-aktif alih-alih layar putih.
 * Urutan hook tetap stabil karena kegagalannya terjadi pada render pertama dan
 * setiap render berikutnya.
 */
function useBukaPapanAman() {
  try {
    return useTabKerja().bukaPapan ?? null;
  } catch {
    return null;
  }
}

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
   * Label kustom hasil dialog "Ubah berkas" (localStorage, bukan skema DB).
   * Ditanggung sendiri di layar ini supaya penggantian nama tidak menunggu
   * muat ulang data: daftar kiri, pill, dan kepala kanan membacanya dari sini.
   */
  const [namaSimpan, setNamaSimpan] = useState(() => bacaNamaBerkas());
  const [dialogUbah, setDialogUbah] = useState(false);
  /*
   * Kabar dialog (validasi nama kosong / nama tersimpan). `{ teks, jenis }`
   * dipakai `<Notifikasi>` bersama — halaman tidak menulis timer sendiri
   * (src/components/ui/INTERAKSI.md), dan pesan tetap terbaca setelah
   * dialognya menutup.
   */
  const [kabar, setKabar] = useState(null);

  /*
   * Pohon berkas (folder + berkas beserta sidecar metadata) dan simpul yang
   * sedang dipilih. Kelompok riwayat main (Main Catur / Play Bots / Variants)
   * BUKAN bagian pohon — ia turunan tabel `games` — jadi panel kanan punya dua
   * keadaan: simpul pohon -> `LayarBerkas`, kelompok -> isi rinci yang sudah ada.
   */
  const [pohon, setPohon] = useState(() => bacaPohon());
  const [simpul, setSimpul] = useState(null);
  const panel = useRef(null);
  const bukaPapan = useBukaPapanAman();

  /** Pilih simpul pohon = lepas kelompok riwayat, dan sebaliknya. */
  const pilihSimpul = (node) => {
    setSimpul(node);
    if (node) pilih(null);
  };

  /** Nama berkas: label kustom > nama fitur dari kamus > nama data. */
  const namaDariBerkas = useCallback(
    (item) => {
      if (!item) return "";
      return namaSimpan[item.id] || namaBerkas(item, t);
    },
    [namaSimpan, t],
  );

  const terapkanNama = (nilai) => {
    const peta = simpanNamaBerkas(berkas?.id, nilai);
    if (peta) setNamaSimpan(peta);
  };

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
      if (dialogUbah) return;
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
  }, [berkas, barisNotasi, ply, lompat, dialogUbah]);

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

  /** Kelompok riwayat sebagai baris pohon bawaan (tak bisa dihapus/dipindah). */
  const barisNav = useMemo(
    () =>
      tab.map((item) => {
        const induk = daftar.find((nilai) => nilai.fitur === item.fitur);
        const jumlah = daftar.reduce(
          (total, nilai) =>
            nilai.fitur === item.fitur
              ? total + (nilai.jumlahPartai || 0)
              : total,
          0,
        );
        return {
          id: item.fitur,
          nama:
            namaDariBerkas(induk) ||
            (item.kunciJudul ? t(item.kunciJudul) : item.fitur),
          tipe: "lainnya",
          jumlah,
        };
      }),
    [daftar, namaDariBerkas, tab, t],
  );

  /**
   * Karena satu fitur = satu berkas riwayat, daftar riwayat yang tampil di
   * kiri adalah daftar partai berkas terpilih; kotak cari menyaringnya
   * (nama pemain, varian, tanggal). Tidak ada lagi lapisan "baris berkas" —
   * pemilih berkas adalah pill di atas.
   */
  const partaiTampil = useMemo(() => {
    if (!saring) return partai;
    return partai.filter((item) => {
      const teks = [
        item.putih,
        item.hitam,
        item.varian ? namaVarian(item.varian, t) : "",
        tanggal(item.waktu, bahasa),
      ]
        .join(" ")
        .toLowerCase();
      return teks.includes(saring);
    });
  }, [partai, saring, t, bahasa]);

  /**
   * Tekan tab = buka berkas fitur itu. Tab aktif ditekan lagi tidak menghapus
   * pilihan: pemilih tunggal tidak boleh mengirim pengguna ke layar kosong
   * tanpa niat.
   */
  const pilihTab = useCallback(
    (nilai) => {
      const milik = daftar.find((item) => item.fitur === nilai);
      setSimpul(null);
      if (milik && milik.id !== terpilih) pilih(milik.id);
    },
    [daftar, pilih, terpilih],
  );

  /*
   * "Buka" dari pohon: satu blok PGN dikirim lewat `bukaPapan({ pgn })`, yang di
   * ruang kerja diteruskan ke `bukaPapanAnalisis` -> tab BARU pada layar Papan
   * Analisis (tujuan yang terverifikasi ada di repo). Pemetaan ke Play Bots /
   * Main Catur / latihan Repertoar BELUM terverifikasi dan sengaja tidak dipakai
   * diam-diam — lihat `src/modul/berkas/bukaAksi.js`.
   */
  const bukaSimpul = useCallback(
    (node, nomor = 0) => {
      if (!node || node.jenis === "folder") return;
      if (node.jenis === "bawaan") {
        pilihTab(node.id);
        return;
      }
      const berkasPohon = pohon.berkas.find((item) => item.id === node.id);
      if (!berkasPohon) return;
      const daftarPartai = partaiDariBerkas(berkasPohon);
      const pgn = daftarPartai[nomor]?.pgn ?? berkasPohon.pgn;
      // Aturan #1: semua partai boleh dibuka; yang ditolak hanya berkas kosong.
      if (!bolehDibuka(pgn)) {
        setKabar({
          teks: t("analisa.file.ruasTanpaPartaiTeks"),
          jenis: "peringatan",
        });
        return;
      }
      if (!bukaPapan) {
        setKabar({
          teks: t("analisa.file.ruasBukaTanpaRuang"),
          jenis: "peringatan",
        });
        return;
      }
      bukaPapan({ pgn });
    },
    // namaDariBerkas/pilih stabil per render; pilihTab dipakai lewat tutupan ini.
    [bukaPapan, pohon, pilihTab, t],
  );

  const jumlah = berkas?.jumlahPartai ?? 0;
  const jumlahTeks =
    jumlah === 1
      ? label("satuPartai")
      : label("jumlahPartai").replace("{jumlah}", String(jumlah));

  /*
   * Pemilih permainan (hasil diskusi): kiri = pill pemilih berkas + daftar
   * history; kanan = kepala (nama berkas -> penanda file mana), baris alat,
   * lalu SATU baris penanda partai aktif (bukan daftar), lalu viewer.
   */
  const labelPartai = (item) =>
    label("berhadapan")
      .replace("{putih}", item?.putih ?? "")
      .replace("{hitam}", item?.hitam ?? "");
  const partaiAktif = partai.find((item) => item.id === aktifId) ?? null;
  /* Posisi partai aktif di daftar (bukan di hasil cari) supaya penanda kanan
     dan indeks baris kiri menunjuk angka yang sama. */
  const indeksAktif = partai.findIndex((item) => item.id === aktifId) + 1;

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
        <PanelNavigasi
          ref={panel}
          t={t}
          status={status}
          galat={galat}
          kelompok={barisNav}
          pohon={pohon}
          terpilih={simpul}
          onPilih={pilihSimpul}
          onPohon={setPohon}
          onBuka={bukaSimpul}
          onKabar={setKabar}
        />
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
            onClick={() => panel.current?.buat("berkas")}
            data-uji="file-aksi-berkas"
          >
            <FilePlus2 size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="file-ikon"
            aria-label={label("folderBaru")}
            onClick={() => panel.current?.buat("folder")}
            data-uji="file-aksi-folder"
          >
            <FolderPlus size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        {/*
          Pill = satu-satunya pemilih berkas (baris berkas duplikat sudah
          dihapus, 2026-12-28): selalu dipasang selama ada fitur berisi,
          termasuk saat cuma satu — supaya status terpilih selalu terlihat.
        */}
        {tab.length ? (
          <div
            className="file-filter"
            role="group"
            aria-label={label("filter")}
          >
            {tab.map((item) => {
              const indukTab = daftar.find(
                (nilai) => nilai.fitur === item.fitur,
              );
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
                  aria-pressed={berkas?.fitur === item.fitur}
                  data-fitur={item.fitur}
                  onClick={() => pilihTab(item.fitur)}
                  data-uji={`file-filter-${item.fitur}`}
                >
                  <span className="file-pill-nama">
                    {namaDariBerkas(indukTab) ||
                      (item.kunciJudul ? t(item.kunciJudul) : item.fitur)}
                  </span>
                  <span className="file-pill-jumlah">{partaiTab}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {status === "siap" && !daftar.length ? (
          <p
            className="file-daftar-kosong"
            data-uji={galat ? "file-galat" : "file-daftar-kosong"}
          >
            {galat ? label("galatMuat") : label("belumAdaBerkas")}
          </p>
        ) : null}
        {status === "siap" && daftar.length && !berkas ? (
          <p className="file-riwayat-kosong" data-uji="file-riwayat-kosong">
            {label("pilihKategori")}
          </p>
        ) : null}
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

        {berkas ? (
          <div className="file-riwayat" data-uji="file-riwayat">
            <ul
              className="file-partai"
              aria-label={label("partai")}
              data-uji="file-partai-daftar"
            >
              {partaiTampil.map((item, indeks) => (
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
                <li className="file-daftar-kosong">{label("memuatPartai")}</li>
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
      </div>

      <div className="file-panel" data-uji="file-panel-rinci">
        {simpul ? (
          <LayarBerkas
            t={t}
            simpul={simpul}
            pohon={pohon}
            onPohon={setPohon}
            onBuka={bukaSimpul}
            onKabar={setKabar}
          />
        ) : !berkas ? (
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
              <p className="file-rinci-judul" data-uji="file-rinci-judul">
                {namaDariBerkas(berkas)}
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
                  onClick={() => setDialogUbah(true)}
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

            {/*
              Baris penanda (bukan tombol, bukan daftar): partai mana yang
              sedang digambar papan + notasinya — indeks, nama, tanggal.
            */}
            <p
              className="file-partai-aktif"
              data-uji="file-partai-aktif"
              data-partai={partaiAktif?.id ?? null}
            >
              {partaiAktif ? (
                <>
                  <span className="file-partai-indeks">{indeksAktif}</span>
                  <span className="file-partai-nama">
                    {labelPartai(partaiAktif)}
                  </span>
                  {partaiAktif.varian ? (
                    <span className="file-partai-varian">
                      {namaVarian(partaiAktif.varian, t)}
                    </span>
                  ) : null}
                  <span className="file-partai-tanggal">
                    {tanggal(partaiAktif.waktu, bahasa)}
                  </span>
                </>
              ) : (
                <span className="file-partai-aktif-kosong">
                  {statusPartai === "memuat"
                    ? label("memuatPartai")
                    : statusPartai === "galat"
                      ? label("galatMuat")
                      : label("belumAdaPartai")}
                </span>
              )}
            </p>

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

      {/*
        Dialog "Ubah berkas": dipasang sebagai anak terakhir section supaya
        kelasnya tetap ter-scope `.file-layar` sambil `position: fixed`
        berpusat ke viewport (tidak ada leluhur bertansform di jalur ini).
      */}
      {dialogUbah && berkas ? (
        <DialogUbahBerkas
          namaAwal={namaDariBerkas(berkas)}
          kategori={berkas.kategori}
          t={t}
          onSimpan={terapkanNama}
          onKabar={setKabar}
          onTutup={() => setDialogUbah(false)}
        />
      ) : null}

      <Notifikasi
        pesan={kabar}
        aktif
        onTutup={() => setKabar(null)}
        dataUji="file-kabar-dialog"
      />
    </section>
  );
}
