/**
 * Layar Berkas — pengelola berkas & folder PGN (adopsi Files En Croissant).
 *
 * Tata letak dua panel seperti FilesPage EC: kiri Paper berisi pencarian +
 * tombol buat berkas/folder + 5 chip filter + pohon; kanan Paper berisi
 * panel folder (ikon + nama + jumlah item), panel kosong, atau kartu berkas
 * (nama, lencana jenis, Buka/Ubah, daftar partai, pratinjau). Pohon bisa
 * diseret (pointer, ambang 8px, penjaga diri-sendiri/keturunan), klik kanan
 * = menu Buka/Hapus, Delete = konfirmasi hapus, Ctrl/Cmd+F = fokus pencarian.
 *
 * Penyimpanan virtual IndexedDB (bukan disk) — lihat logika/penyimpananBerkas.js.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import { PanelLayar } from "../../components/ui/index.js";
import Notifikasi from "../../components/ui/Notifikasi.jsx";
import DialogKonfirmasi from "../../components/ui/DialogKonfirmasi.jsx";
import {
  IkonBerkasPolos,
  IkonBerkasTambah,
  IkonFolderBerkas,
  IkonFolderTambah,
  IkonSilangKecil,
} from "../../components/svg/index.js";
import PohonBerkas from "./komponen/PohonBerkas.jsx";
import KartuBerkas from "./komponen/KartuBerkas.jsx";
import MenuKlikKanan from "./komponen/MenuKlikKanan.jsx";
import {
  ModalBuatBerkas,
  ModalEditBerkas,
  ModalFolderBaru,
} from "./komponen/ModalBerkas.jsx";
import {
  bangunPohon,
  blokPartai,
  cariEntri,
  indukDariPath,
  jumlahPartai,
  namaTanpaEkstensi,
  saringPohon,
} from "./logika/pohonBerkas.js";
import {
  geserEntri,
  hapusEntri,
  muatSemuaEntri,
} from "./logika/penyimpananBerkas.js";
import { hitungPlyPgn } from "../../lib/pgnRingan.js";

const JENIS_FILTER = ["repertoire", "game", "tournament", "puzzle", "other"];
const KUNCI_RENTANG = "maestro-berkas-folder";

/**
 * @param {{aktif?: boolean, onAnalisa: (partai: object) => boolean|void}} p
 */
export default function Berkas({ aktif = true, onAnalisa }) {
  const { t } = useI18n();

  const [pohon, setPohon] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [gagal, setGagal] = useState(false);
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState(null);
  const [expandedIds, setExpandedIds] = useState(() => {
    try {
      const tersimpan = JSON.parse(
        globalThis.sessionStorage?.getItem(KUNCI_RENTANG) ?? "[]",
      );
      return Array.isArray(tersimpan) ? tersimpan : [];
    } catch {
      return [];
    }
  });
  const [terpilih, setTerpilih] = useState(null);
  const [indeksPartai, setIndeksPartai] = useState(0);
  const [menuKlik, setMenuKlik] = useState(null);
  const [modalBuat, setModalBuat] = useState(false);
  const [modalFolder, setModalFolder] = useState(false);
  const [modalEdit, setModalEdit] = useState(false);
  const [hapusTerbuka, setHapusTerbuka] = useState(false);
  const [pesan, setPesan] = useState(null);
  const [draggingPath, setDraggingPath] = useState(null);
  const [hoverPath, setHoverPath] = useState(null);

  const daftarFolderRef = useRef(new Map());
  const akarKiriRef = useRef(null);
  const rujukanCari = useRef(null);

  // --- pemuatan & penyegaran ---
  const muatUlang = useCallback(async () => {
    const entri = await muatSemuaEntri();
    const baru = bangunPohon(entri);
    setPohon(baru);
    return baru;
  }, []);

  useEffect(() => {
    let aktif = true;
    setMemuat(true);
    muatUlang()
      .then(() => { if (aktif) { setGagal(false); setMemuat(false); } })
      .catch(() => { if (aktif) { setGagal(true); setMemuat(false); } });
    return () => { aktif = false; };
  }, [muatUlang]);

  // --- keadaan rentang folder (persisten seperti atom expandedDirectories) ---
  useEffect(() => {
    try {
      globalThis.sessionStorage?.setItem(KUNCI_RENTANG, JSON.stringify(expandedIds));
    } catch {
      /* penyimpanan sisi opsional */
    }
  }, [expandedIds]);

  const toggleRentang = useCallback((path) => {
    setExpandedIds((lama) =>
      lama.includes(path) ? lama.filter((p) => p !== path) : [...lama, path],
    );
  }, []);

  // --- pilihan kanonik (EC: canonicalSelection) ---
  // `cariEntri` selalu menghasilkan objek baru, jadi jangan ganti hanya
  // karena identitas berbeda: perbarui hanya bila entri di balik pilihan
  // benar-benar berubah (lastModified/jenis) atau path-nya hilang.
  useEffect(() => {
    if (!terpilih || !pohon) return;
    const kanonik = cariEntri(pohon, terpilih.path);
    if (!kanonik) setTerpilih(null);
    else if (
      kanonik.lastModified !== terpilih.lastModified ||
      kanonik.jenis !== terpilih.jenis
    ) {
      setTerpilih(kanonik);
    }
  }, [pohon, terpilih]);

  // --- partai aktif kembali ke awal saat berkas ganti (EC: reset games) ---
  useEffect(() => {
    setIndeksPartai(0);
  }, [terpilih?.path]);

  // --- pohon tampil (penyaringan kueri + chip tipe) ---
  const pohonTampil = useMemo(() => {
    if (!pohon) return null;
    if (!cari.trim() && !filter) return pohon;
    return saringPohon(pohon, { kueri: cari, tipe: filter });
  }, [pohon, cari, filter]);
  const adaPenyaringan = Boolean(cari.trim() || filter);

  // --- tujuan pembuatan (EC: selected dir → dalamnya; file → induknya) ---
  const indukTujuan = useMemo(() => {
    if (!terpilih) return "/";
    return terpilih.jenis === "folder" ? terpilih.path : indukDariPath(terpilih.path);
  }, [terpilih]);

  // --- buka partai ke papan analisis ---
  const bukaBlok = useCallback(
    (blok) => {
      const pgn = blok ?? "";
      if (!pgn.trim() || hitungPlyPgn(pgn) === 0) {
        onAnalisa?.({ format: "fen", string: "" });
        return;
      }
      onAnalisa?.({ format: "pgn", string: pgn });
    },
    [onAnalisa],
  );

  const bukaBerkas = useCallback(
    (node, nomorPartai = 0) => {
      const jumlah = jumlahPartai(node.pgn ?? "");
      const aman = jumlah > 0 ? Math.max(0, Math.min(nomorPartai, jumlah - 1)) : 0;
      bukaBlok(blokPartai(node.pgn ?? "", aman));
    },
    [bukaBlok],
  );

  // --- seret-lepas (pengecekan hover ala EC checkHover) ---
  const periksaHover = useCallback((clientX, clientY) => {
    if (typeof document === "undefined") return;
    let hovered = null;
    let minArea = Infinity;
    for (const [path, el] of daftarFolderRef.current.entries()) {
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left && clientX <= rect.right &&
        clientY >= rect.top && clientY <= rect.bottom
      ) {
        const area = rect.width * rect.height;
        if (area < minArea) {
          minArea = area;
          hovered = path;
        }
      }
    }
    if (!hovered && akarKiriRef.current) {
      const rect = akarKiriRef.current.getBoundingClientRect();
      if (
        clientX >= rect.left && clientX <= rect.right &&
        clientY >= rect.top && clientY <= rect.bottom
      ) {
        hovered = "/";
      }
    }
    setHoverPath(hovered);
  }, []);

  const seret = useMemo(
    () => ({
      draggingPath,
      hoverPath,
      setDraggingPath,
      setHoverPath,
      daftarFolder: daftarFolderRef.current,
      periksaHover,
    }),
    [draggingPath, hoverPath, periksaHover],
  );

  const onGeser = useCallback(
    async (path, indukTujuanSeret) => {
      try {
        const { pathBaru } = await geserEntri({ path, indukTujuan: indukTujuanSeret });
        const baru = await muatUlang();
        setExpandedIds((lama) =>
          lama.includes(indukTujuanSeret) ? lama : [...lama, indukTujuanSeret],
        );
        setTerpilih((lama) => {
          if (!lama) return lama;
          let pathBaruTerpilih = null;
          if (lama.path === path) pathBaruTerpilih = pathBaru;
          else if (lama.path.startsWith(`${path}/`)) {
            pathBaruTerpilih = `${pathBaru}${lama.path.slice(path.length)}`;
          }
          return pathBaruTerpilih ? cariEntri(baru, pathBaruTerpilih) ?? null : lama;
        });
      } catch {
        setPesan({ teks: t("berkas.geserGagal"), jenis: "gagal" });
      }
    },
    [muatUlang, t],
  );

  // --- aksi modal ---
  const selesaiBuat = useCallback(
    async (baru) => {
      setModalBuat(false);
      const pohonBaru = await muatUlang();
      setTerpilih(cariEntri(pohonBaru, baru.path) ?? null);
    },
    [muatUlang],
  );

  const selesaiFolder = useCallback(
    async (baru) => {
      setModalFolder(false);
      await muatUlang();
      setExpandedIds((lama) =>
        lama.includes(baru.path) ? lama : [...lama, baru.path],
      );
      if (indukTujuan && indukTujuan !== "/") {
        setExpandedIds((lama) =>
          lama.includes(indukTujuan) ? lama : [...lama, indukTujuan],
        );
      }
    },
    [muatUlang, indukTujuan],
  );

  const selesaiEdit = useCallback(
    async (baru) => {
      setModalEdit(false);
      const pohonBaru = await muatUlang();
      setTerpilih(cariEntri(pohonBaru, baru.path) ?? null);
    },
    [muatUlang],
  );

  const konfirmasiHapus = useCallback(async () => {
    if (!terpilih) return;
    try {
      await hapusEntri(terpilih.path);
      await muatUlang();
      setTerpilih(null);
    } catch {
      /* entri sudah hilang — biarkan kanonik membersihkan */
    } finally {
      setHapusTerbuka(false);
    }
  }, [terpilih, muatUlang]);

  // --- pintasan papan tik (EC: Delete + mod+f) ---
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const onKey = (peristiwa) => {
      const target = peristiwa.target;
      const mengetik = Boolean(
        target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable),
      );
      if (peristiwa.key === "Delete" && !mengetik && terpilih && !hapusTerbuka) {
        setHapusTerbuka(true);
      }
      if (
        (peristiwa.ctrlKey || peristiwa.metaKey) &&
        peristiwa.key.toLowerCase() === "f" &&
        !mengetik
      ) {
        peristiwa.preventDefault();
        rujukanCari.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [terpilih, hapusTerbuka]);

  const pilihNode = useCallback((node) => {
    setTerpilih(node);
    setMenuKlik(null);
  }, []);

  const menuBerkas = useCallback(
    (node, titik) => {
      setMenuKlik({ node, titik });
    },
    [],
  );

  const jumlahItem = terpilih
    ? (terpilih.anak?.length ?? 0) + (terpilih.entriBerkas?.length ?? 0)
    : 0;

  return (
    <PanelLayar
      judul={t("berkas.judul")}
      headerKanan={
        <span className="text-xs font-normal text-foregroundGrey">
          {t("berkas.infoPenyimpanan")}
        </span>
      }
    >
      <div className="flex min-h-full flex-col gap-3 lg:h-full lg:min-h-0 lg:flex-row">
        {/* Panel kiri: pohon + alat + filter */}
        <section
          ref={akarKiriRef}
          className="flex h-44 shrink-0 flex-col overflow-hidden rounded-borderRoundness border-2 border-border bg-backgroundBox lg:h-auto lg:min-h-0 lg:flex-1"
        >
          <div className="flex shrink-0 items-center gap-1.5 border-b border-border p-2">
            <div className="relative min-w-0 flex-1">
              <input
                ref={rujukanCari}
                data-uji="berkas-cari"
                type="text"
                value={cari}
                aria-label={t("berkas.cari")}
                placeholder={t("berkas.cari")}
                onChange={(peristiwa) => setCari(peristiwa.target.value)}
                onKeyDown={(peristiwa) => {
                  if (
                    (peristiwa.ctrlKey || peristiwa.metaKey) &&
                    peristiwa.key.toLowerCase() === "f"
                  ) {
                    peristiwa.preventDefault();
                  }
                  if (peristiwa.key === "Escape") {
                    setCari("");
                    peristiwa.currentTarget.blur();
                  }
                }}
                className="w-full rounded-borderRoundness border border-border bg-backgroundBoxDarker px-8 py-1.5 text-sm text-foreground placeholder:text-foregroundGrey focus:border-primary focus:outline-none"
              />
              {cari ? (
                <button
                  type="button"
                  data-uji="berkas-cari-bersih"
                  aria-label={t("berkas.cariBersih")}
                  onClick={() => {
                    setCari("");
                    rujukanCari.current?.focus();
                  }}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-foregroundGrey hover:text-foreground"
                >
                  <IkonSilangKecil className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
            <button
              type="button"
              data-uji="berkas-buat-file"
              aria-label={t("berkas.buatFile")}
              title={t("berkas.buatFile")}
              onClick={() => setModalBuat(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-borderRoundness border border-border text-foreground hover:bg-backgroundBoxHover"
            >
              <IkonBerkasTambah className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-uji="berkas-buat-folder"
              aria-label={t("berkas.buatFolder")}
              title={t("berkas.buatFolder")}
              onClick={() => setModalFolder(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-borderRoundness border border-border text-foreground hover:bg-backgroundBoxHover"
            >
              <IkonFolderTambah className="h-4 w-4" />
            </button>
          </div>

          <div
            role="group"
            aria-label={t("berkas.modal.tipe")}
            className="flex shrink-0 flex-wrap items-center gap-1 border-b border-border px-2 py-1.5"
          >
            {JENIS_FILTER.map((tipe) => {
              const aktif = filter === tipe;
              return (
                <button
                  key={tipe}
                  type="button"
                  data-uji={`berkas-filter-${tipe}`}
                  aria-pressed={aktif}
                  onClick={() => setFilter(aktif ? null : tipe)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs ${
                    aktif
                      ? "border-primary text-primary"
                      : "border-border text-foregroundGrey hover:text-foreground"
                  }`}
                >
                  {t(`berkas.jenis.${tipe}`)}
                </button>
              );
            })}
          </div>

          {memuat ? (
            <p className="flex-1 px-3 py-4 text-sm text-foregroundGrey">
              {t("berkas.memuat")}
            </p>
          ) : gagal ? (
            <p className="flex-1 px-3 py-4 text-sm text-error">
              {t("berkas.gagalMemuat")}
            </p>
          ) : (
            <PohonBerkas
              t={t}
              pohon={pohonTampil}
              adaPenyaringan={adaPenyaringan}
              expandedIds={expandedIds}
              onToggleExpand={toggleRentang}
              terpilih={terpilih}
              onSelect={pilihNode}
              onBukaFile={(node) => bukaBerkas(node, 0)}
              onMenuKlik={menuBerkas}
              onGeser={onGeser}
              seret={seret}
            />
          )}
        </section>

        {/* Panel kanan: folder / kosong / kartu berkas */}
        <section className="flex min-h-0 flex-1 flex-col rounded-borderRoundness border-2 border-border bg-backgroundBox p-3 lg:flex-1">
          {terpilih && terpilih.jenis === "folder" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-backgroundBoxDarker text-foregroundGrey">
                <IkonFolderBerkas className="h-10 w-10" />
              </span>
              <p className="text-lg font-semibold text-foreground">
                {terpilih.nama}
              </p>
              <p className="text-sm text-foregroundGrey">
                {t(
                  jumlahItem === 1 ? "berkas.itemJumlahTunggal" : "berkas.itemJumlah",
                  { jumlah: jumlahItem },
                )}
              </p>
            </div>
          ) : terpilih && terpilih.jenis === "file" ? (
            <KartuBerkas
              t={t}
              entri={terpilih}
              onBuka={(blok) => bukaBlok(blok)}
              onEdit={() => setModalEdit(true)}
              indeksPartai={indeksPartai}
              onPilihPartai={setIndeksPartai}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-backgroundBoxDarker text-foregroundGrey">
                <IkonBerkasPolos className="h-10 w-10" />
              </span>
              <p className="text-sm font-medium text-foregroundGrey">
                {t("berkas.kosong")}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Modal & menu & notifikasi */}
      <ModalBuatBerkas
        t={t}
        terbuka={modalBuat}
        onTerbuka={setModalBuat}
        induk={indukTujuan}
        onSelesai={selesaiBuat}
      />
      <ModalFolderBaru
        t={t}
        terbuka={modalFolder}
        onTerbuka={setModalFolder}
        induk={indukTujuan}
        onSelesai={selesaiFolder}
      />
      <ModalEditBerkas
        t={t}
        terbuka={modalEdit}
        onTerbuka={setModalEdit}
        entri={terpilih && terpilih.jenis === "file" ? terpilih : null}
        onSelesai={selesaiEdit}
      />
      {terpilih ? (
        <DialogKonfirmasi
          terbuka={hapusTerbuka}
          onTerbuka={setHapusTerbuka}
          judul={t("berkas.hapus.judul")}
          paragraf={[
            t("berkas.hapus.pesan", { nama: namaTanpaEkstensi(terpilih.nama) }),
            t("berkas.hapus.takBisaBatal"),
          ]}
          labelBatal={t("berkas.hapus.batal")}
          labelAksi={t("berkas.hapus.konfirmasi")}
          onAksi={konfirmasiHapus}
          dataUjiAksi="berkas-hapus-konfirmasi"
        />
      ) : null}
      {menuKlik ? (
        <MenuKlikKanan
          titik={menuKlik.titik}
          onTutup={() => setMenuKlik(null)}
          items={[
            {
              label: t("berkas.menu.buka"),
              ikon: "buka",
              dataUji: "berkas-menu-buka",
              onPilih: () => bukaBerkas(menuKlik.node, 0),
            },
            {
              label: t("berkas.menu.hapus"),
              ikon: "hapus",
              bahaya: true,
              dataUji: "berkas-menu-hapus",
              onPilih: () => {
                setTerpilih(menuKlik.node);
                setHapusTerbuka(true);
              },
            },
          ]}
        />
      ) : null}
      <Notifikasi pesan={pesan} aktif={aktif} onTutup={() => setPesan(null)} />
    </PanelLayar>
  );
}
