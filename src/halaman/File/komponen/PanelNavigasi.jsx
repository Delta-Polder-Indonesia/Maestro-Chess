/**
 * Panel navigasi kiri layar "File": pencarian, pembuatan berkas/folder, chip
 * tipe, dan pohon yang bisa dipilih/dibuka/diurut/dihapus.
 *
 * Alur per kontrol ditiru dari hasil audit `probe-tmp/audit-en-croissant-files.md`
 * (en-croissant commit 2da2fc5, `src/components/files/DirectoryTree.tsx` +
 * `FilesPage.tsx`) dengan perbedaan yang disengaja dan tercatat di laporan:
 *
 *   - Pencarian  : `PageSearch` + `filterQuery`; saat kueri aktif SEMUA folder
 *                  terbuka (`DirectoryTree.tsx:131-160`). Tidak ada tombol
 *                  "bersihkan" — itu tanggung jawab `PageSearch` upstream, jadi
 *                  kita pasang tombol X sendiri supaya kolomnya bisa dikosongkan
 *                  dengan satu klik (dan bisa ditest).
 *   - Chip tipe  : filter TUNGGAL, bukan multi (`FilesPage.tsx:303-314`
 *                  `setFilter(checked ? type : null)`); chip aktif kedua kali
 *                  melepas filter.
 *   - Klik       : memilih. Klik ganda pada BERKAS membukanya; folder tidak
 *                  punya aksi klik ganda (`DirectoryTree.tsx:415,431-440`).
 *   - Context    : tepat dua item — Buka / Hapus (`DirectoryTree.tsx:444-468`),
 *                  Buka nonaktif untuk folder. Menu menempel pada baris (CSP
 *                  ekspor statis menolak posisi koordinat inline).
 *   - Drag-drop  : pindah berkas/folder beserta sidecar metadata-nya
 *                  (`DirectoryTree.tsx:369-374`); folder tujuan terbuka
 *                  otomatis (`:402-406`); seleksi ikut ke nama baru
 *                  (`:375-378`).
 *   - Hotkey     : `Delete` pada pohon → konfirmasi (`FilesPage.tsx:88-97`).
 *                  Berkas BAWAAN (kelompok riwayat main) tidak bisa dihapus
 *                  karena ia turunan tabel `games`, bukan record pohon.
 *   - Buat       : `IconFilePlus`/`IconFolderPlus` → dialog satu kolom,
 *                  "Batal"/"Buat" (`Modals.tsx:16-75`); hasil baru terpilih.
 *                  Upstream menulis `.pgn` + `.info` sekaligus
 *                  (`utils/files.ts:129-134`) — di Maestro isi + metadata satu
 *                  record, jadi keduanya selalu dibuat bersama.
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  Puzzle,
  Search,
  Swords,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import DialogBuat, { DialogHapus } from "./DialogBuat.jsx";
import {
  TIPE_BERKAS,
  anak,
  bacaPohon,
  buatBerkas,
  buatFolder,
  hapusBerkas,
  hapusFolder,
  jumlahPartai,
  pindah,
  saring,
} from "../../../modul/berkas/pohon.js";

const KOSONG = { folder: [], berkas: [] };

/*
 * Ikon per tipe berkas, ditiru dari `FileIcon.tsx` upstream (repertoire=Book,
 * game=Chess, tournament=Trophy, puzzle=Puzzle, other=File). lucide-react tidak
 * punya ikon catur, jadi "partai" dipadankan kepedang — tetap beda bentuk, jadi
 * tipe berkas masih terbaca sekilas.
 */
const IKON_BERKAS = {
  partai: Swords,
  repertoar: BookOpen,
  turnamen: Trophy,
  tekaTeki: Puzzle,
  lainnya: FileText,
};
const ALASAN_GALAT = {
  wajib: "analisa.file.navNamaWajib",
  kembar: "analisa.file.navNamaKembar",
  tipe: "analisa.file.navTipeSalah",
  induk: "analisa.file.navIndukSalah",
  lingkaran: "analisa.file.navLingkaran",
  gudang: "analisa.file.navGudangGalat",
};

/** Kunci kabar per alasan (statis: dijaga tes paritas kamus). */
const kunciAlasan = (alasan) =>
  ALASAN_GALAT[alasan] ?? "analisa.file.navGudangGalat";

/** Simpul = { jenis: "berkas"|"folder"|"bawaan", id, nama }. */
const PanelNavigasi = forwardRef(function PanelNavigasi(
  {
    t,
    status,
    galat,
    kelompok = [],
    pohon,
    terpilih,
    onPilih,
    onPohon,
    onBuka,
    onKabar,
  },
  ref,
) {
  const [kueri, setKueri] = useState("");
  const [tipe, setTipe] = useState(null);
  const [terbuka, setTerbuka] = useState(() => new Set());
  const [dialog, setDialog] = useState(null); // {jenis:"berkas"|"folder", nama}
  const [hapus, setHapus] = useState(null); // {jenis, id, nama, isi}
  const [menu, setMenu] = useState(null); // {jenis, id, nama}
  const [seret, setSeret] = useState(null); // {jenis, id}
  const [tujuan, setTujuan] = useState(null); // "folder:<id>" | "akar"
  const pohonRef = useRef(null);

  const aktif = pohon || KOSONG;
  const cocok = useMemo(() => saring(aktif, kueri), [aktif, kueri]);
  const jumlahBerkas = aktif.berkas.length + aktif.folder.length;

  const terlihat = useCallback(
    (node) => {
      const teks = kueri.trim().toLowerCase();
      if (!teks && !cocok.cocok.size) return true;
      return cocok.cocok.has(node.id);
    },
    [cocok, kueri],
  );

  /* ===== pembuatan berkas / folder ================================ */

  const bukaDialog = (jenis) => setDialog({ jenis, nama: "", tipe: "lainnya" });

  /*
   * Tombol "berkas baru"/"folder baru" dipasang di deretan alat layar File
   * (mock mengunci posisi itu), jadi dialognya dibuka dari luar lewat ref ini.
   */
  useImperativeHandle(ref, () => ({
    buat: bukaDialog,
    segarkan: () => onPohon(bacaPohon()),
  }));

  /*
   * Folder tujuan pembuatan — aturan `createFile` upstream (`utils/files.ts:114-144`):
   * folder terpilih, lalu induk berkas terpilih, lalu akar. Berkas/folder baru
   * juga membuka folder induknya: upstream memilih hasilnya, dan kalau foldernya
   * tertutup baris hasil tidak akan pernah terlihat.
   */
  const indukTujuan = () => {
    if (!terpilih) return null;
    if (terpilih.jenis === "folder") return terpilih.id;
    if (terpilih.jenis === "berkas") return terpilih.induk ?? null;
    return null;
  };

  const bukaInduk = (induk) => {
    if (!induk) return;
    setTerbuka((sebelum) => new Set(sebelum).add(induk));
  };

  /* onSubmit DialogBuat sudah mencegah perilaku default form. */
  const kirimDialog = () => {
    const nama = dialog.nama;
    const ke = indukTujuan();
    const hasil =
      dialog.jenis === "folder"
        ? buatFolder(nama, ke)
        : buatBerkas({ nama, tipe: dialog.tipe, induk: ke });
    if (!hasil.ok) {
      onKabar({
        teks: t(kunciAlasan(hasil.alasan)),
        jenis: "peringatan",
      });
      return;
    }
    onPohon(hasil.pohon);
    const id = hasil.id;
    if (dialog.jenis === "berkas") bukaInduk(ke);
    onPilih({ jenis: dialog.jenis, id, nama: nama.trim(), induk: ke });
    setDialog(null);
    onKabar({
      teks: t(
        dialog.jenis === "folder"
          ? "analisa.file.navFolderDibuat"
          : "analisa.file.navBerkasDibuat",
        { nama: nama.trim() },
      ),
      jenis: "sukses",
    });
  };

  /* ===== hapus (context menu + hotkey Delete) ===================== */

  const mintaHapus = useCallback(
    (node) => {
      if (node.jenis === "bawaan") {
        onKabar({
          teks: t("analisa.file.navBawaanTerkunci"),
          jenis: "peringatan",
        });
        return;
      }
      const isi =
        node.jenis === "folder"
          ? aktif.berkas.filter((item) => item.induk === node.id).length
          : 0;
      setHapus({ ...node, isi });
    },
    [aktif, onKabar, t],
  );

  const jalankanHapus = () => {
    const hasil =
      hapus.jenis === "folder" ? hapusFolder(hapus.id) : hapusBerkas(hapus.id);
    setHapus(null);
    if (!hasil.ok) {
      onKabar({
        teks: t(kunciAlasan(hasil.alasan)),
        jenis: "peringatan",
      });
      return;
    }
    onPohon(hasil.pohon);
    if (terpilih && terpilih.jenis === hapus.jenis && terpilih.id === hapus.id)
      onPilih(null);
    onKabar({
      teks: t(
        hapus.jenis === "folder"
          ? "analisa.file.navFolderTerhapus"
          : "analisa.file.navBerkasTerhapus",
        { nama: hapus.nama },
      ),
      jenis: "sukses",
    });
  };

  useEffect(() => {
    // Render satuan tidak punya document; menu tetap bisa ditutup lewat aksinya.
    if (!menu || typeof document === "undefined") return undefined;
    const tutup = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") return;
      if (
        event.type === "pointerdown" &&
        event.target?.closest?.(".file-tree-menu")
      )
        return;
      setMenu(null);
    };
    document.addEventListener("pointerdown", tutup, true);
    document.addEventListener("keydown", tutup, true);
    return () => {
      document.removeEventListener("pointerdown", tutup, true);
      document.removeEventListener("keydown", tutup, true);
    };
  }, [menu]);

  /* ===== hotkey Delete pada pohon ================================= */

  const tekanPohon = (event) => {
    if (event.key !== "Delete" && event.key !== "Backspace") return;
    if (!terpilih) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    mintaHapus(terpilih);
  };

  /* ===== drag & drop ============================================== */

  const mulaiSeret = (event, node) => {
    if (node.jenis === "bawaan") {
      event.preventDefault();
      return;
    }
    setSeret({ jenis: node.jenis, id: node.id, nama: node.nama });
    event.dataTransfer.effectAllowed = "move";
  };

  const aturTujuan = (id) => {
    setTujuan(id ?? "akar");
  };

  const jatuhkan = (event, node) => {
    event.preventDefault();
    if (!seret) return;
    const ke = node && node.jenis === "folder" ? node.id : null;
    setSeret(null);
    setTujuan(null);
    const hasil = pindah(seret.id, seret.jenis, ke);
    if (!hasil.ok) {
      onKabar({
        teks: t(kunciAlasan(hasil.alasan)),
        jenis: "peringatan",
      });
      return;
    }
    onPohon(hasil.pohon);
    // Folder tujuan ikut terbuka (upstream membuka induk tujuan).
    bukaInduk(ke);
    // Seleksi ikut ke simpul yang dipindah (path baru, tetap terpilih).
    if (terpilih && terpilih.id === seret.id)
      onPilih({ ...terpilih, induk: ke });
    onKabar({
      teks: t("analisa.file.navPindahTersimpan", { nama: seret.nama || "" }),
      jenis: "sukses",
    });
  };

  /* ===== render baris ============================================= */

  const baris = (node, level) => {
    const pilihNode = () =>
      onPilih({ jenis: node.jenis, id: node.id, nama: node.nama });
    const sedangTerpilih =
      !!terpilih && terpilih.jenis === node.jenis && terpilih.id === node.id;
    const bisaDiseret = node.jenis !== "bawaan";
    const kelas = [
      "file-tree-baris",
      sedangTerpilih ? "aktif" : "",
      node.jenis === "folder" && tujuan === node.id ? "drop" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <div key={`${node.jenis}:${node.id}`} className="file-tree-cabang">
        <div
          role="treeitem"
          tabIndex={-1}
          aria-selected={sedangTerpilih}
          aria-expanded={
            node.jenis === "folder" ? terbuka.has(node.id) : undefined
          }
          className={`${kelas} dalam-${Math.min(level, 6)}`}
          draggable={bisaDiseret}
          data-jenis={node.jenis}
          data-id={node.id}
          data-uji={`file-tree-baris-${node.jenis}-${node.id}`}
          onClick={pilihNode}
          onDoubleClick={() => {
            if (node.jenis === "berkas" || node.jenis === "bawaan")
              onBuka({ ...node, tipe: node.tipe });
          }}
          onContextMenu={(event) => {
            event.preventDefault();
            setMenu({ jenis: node.jenis, id: node.id, nama: node.nama });
          }}
          onDragStart={(event) => mulaiSeret(event, node)}
          onDragEnd={() => {
            setSeret(null);
            setTujuan(null);
          }}
          onDragOver={(event) => {
            if (node.jenis === "folder") {
              event.preventDefault();
              aturTujuan(node.id);
            }
          }}
          onDragLeave={() =>
            setTujuan((kini) => (kini === node.id ? null : kini))
          }
          onDrop={(event) => jatuhkan(event, node)}
        >
          {node.jenis === "folder" ? (
            <button
              type="button"
              className="file-tree-panah"
              aria-label={t(
                terbuka.has(node.id)
                  ? "analisa.file.navTutup"
                  : "analisa.file.navBuka",
              )}
              onClick={(event) => {
                event.stopPropagation();
                setTerbuka((sebelum) => {
                  const berikut = new Set(sebelum);
                  if (berikut.has(node.id)) berikut.delete(node.id);
                  else berikut.add(node.id);
                  return berikut;
                });
              }}
              data-uji={`file-tree-panah-${node.id}`}
            >
              {terbuka.has(node.id) ? (
                <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
              ) : (
                <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          ) : (
            <span className="file-tree-panah" aria-hidden="true" />
          )}
          {node.jenis === "folder" ? (
            terbuka.has(node.id) ? (
              <FolderOpen size={15} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Folder size={15} strokeWidth={1.8} aria-hidden="true" />
            )
          ) : (
            (() => {
              const Ikon = IKON_BERKAS[node.tipe] ?? FileText;
              return <Ikon size={15} strokeWidth={1.8} aria-hidden="true" />;
            })()
          )}
          <span className="file-tree-baris-nama">{node.nama}</span>
          {node.jumlah ? (
            <span className="file-tree-baris-jumlah">{node.jumlah}</span>
          ) : null}
          {node.bawaan ? (
            <span className="file-tree-baris-badge">
              {t("analisa.file.navBawaan")}
            </span>
          ) : null}
          {menu && menu.jenis === node.jenis && menu.id === node.id ? (
            <div
              className="file-tree-menu"
              role="menu"
              aria-label={t("analisa.file.navMenu")}
              data-uji="file-tree-menu"
            >
              <button
                type="button"
                role="menuitem"
                disabled={node.jenis === "folder"}
                onClick={(event) => {
                  event.stopPropagation();
                  setMenu(null);
                  onBuka({ ...node, tipe: node.tipe });
                }}
                data-uji="file-tree-menu-buka"
              >
                {t("analisa.file.navMenuBuka")}
              </button>
              <button
                type="button"
                role="menuitem"
                className="file-tree-menu-bahaya"
                disabled={node.jenis === "bawaan"}
                onClick={(event) => {
                  event.stopPropagation();
                  setMenu(null);
                  mintaHapus(node);
                }}
                data-uji="file-tree-menu-hapus"
              >
                <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
                {t("analisa.file.navMenuHapus")}
              </button>
            </div>
          ) : null}
        </div>
        {node.jenis === "folder" &&
        (terbuka.has(node.id) || cocok.bukaSemua) ? (
          <div role="group" className="file-tree-anak">
            {anak(aktif, node.id)
              .folder.filter((item) => terlihat({ ...item, jenis: "folder" }))
              .map((item) =>
                baris(
                  {
                    jenis: "folder",
                    id: item.id,
                    nama: item.nama,
                    induk: node.id,
                  },
                  level + 1,
                ),
              )}
            {anak(aktif, node.id)
              .berkas.filter((item) => terlihat({ ...item, jenis: "berkas" }))
              .filter((item) => !tipe || item.metadata.tipe === tipe)
              .map((item) =>
                baris(
                  {
                    jenis: "berkas",
                    id: item.id,
                    nama: item.nama,
                    tipe: item.metadata.tipe,
                    jumlah: jumlah.get(item.id) ?? 0,
                    induk: node.id,
                  },
                  level + 1,
                ),
              )}
          </div>
        ) : null}
      </div>
    );
  };

  const jumlah = useMemo(() => {
    const peta = new Map();
    for (const item of aktif.berkas) peta.set(item.id, jumlahPartai(item));
    return peta;
  }, [aktif]);
  const akarData = useMemo(() => anak(aktif, null), [aktif]);
  const barisAkar = [
    ...kelompok.map((item) => ({
      jenis: "bawaan",
      id: item.id,
      nama: item.nama,
      tipe: item.tipe,
      jumlah: item.jumlah,
      bawaan: true,
    })),
    ...akarData.folder
      .filter((item) => terlihat({ ...item, jenis: "folder" }))
      .map((item) => ({
        jenis: "folder",
        id: item.id,
        nama: item.nama,
        induk: null,
      })),
    ...akarData.berkas
      .filter((item) => terlihat({ ...item, jenis: "berkas" }))
      .filter((item) => !tipe || item.metadata.tipe === tipe)
      .map((item) => ({
        jenis: "berkas",
        id: item.id,
        nama: item.nama,
        tipe: item.metadata.tipe,
        jumlah: jumlah.get(item.id) ?? 0,
        induk: null,
      })),
  ];

  return (
    <div className="file-tree" data-uji="file-tree">
      <div className="file-tree-cari">
        <Search size={14} strokeWidth={1.8} aria-hidden="true" />
        <input
          className="file-tree-masukan"
          type="text"
          value={kueri}
          placeholder={t("analisa.file.navCari")}
          aria-label={t("analisa.file.navCari")}
          onChange={(event) => setKueri(event.target.value)}
          data-uji="file-tree-kueri"
        />
        {kueri ? (
          <button
            type="button"
            className="file-tree-kosong"
            aria-label={t("analisa.file.navHapusKueri")}
            onClick={() => setKueri("")}
            data-uji="file-tree-kueri-hapus"
          >
            <X size={13} strokeWidth={2} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div
        className="file-tree-chip"
        role="group"
        aria-label={t("analisa.file.navFilterTipe")}
      >
        {TIPE_BERKAS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`file-tree-chip-item ${tipe === item.id ? "aktif" : ""}`}
            aria-pressed={tipe === item.id}
            onClick={() =>
              setTipe((kini) => (kini === item.id ? null : item.id))
            }
            data-uji={`file-tree-chip-${item.id}`}
          >
            {t(item.kunci)}
          </button>
        ))}
      </div>

      {status === "memuat" ? (
        <p className="file-tree-catatan" data-uji="file-tree-memuat">
          {t("analisa.file.navMemuat")}
        </p>
      ) : null}
      {galat ? (
        <p
          className="file-tree-catatan file-tree-catatan-galat"
          data-uji="file-tree-galat"
        >
          {t("analisa.file.navGalatKelompok")}
        </p>
      ) : null}

      <div
        className="file-tree-pohon"
        role="tree"
        aria-label={t("analisa.file.navJudul")}
        tabIndex={0}
        ref={pohonRef}
        onKeyDown={tekanPohon}
        onDragOver={(event) => {
          if (seret) {
            event.preventDefault();
            aturTujuan(null);
          }
        }}
        onDrop={(event) => jatuhkan(event, null)}
        data-uji="file-tree-pohon"
      >
        {barisAkar.length ? (
          barisAkar.map((node) => baris(node, 0))
        ) : (
          <p className="file-tree-catatan" data-uji="file-tree-kosong">
            {jumlahBerkas || kelompok.length
              ? t("analisa.file.navTidakCocok")
              : t("analisa.file.navBelumAda")}
          </p>
        )}
        {tujuan === "akar" && seret ? (
          <p className="file-tree-catatan" data-uji="file-drop-akar">
            {t("analisa.file.navDropAkar")}
          </p>
        ) : null}
      </div>

      {dialog ? (
        <DialogBuat
          t={t}
          jenis={dialog.jenis}
          nilai={dialog.nama}
          tipe={dialog.tipe}
          tipeListrik={TIPE_BERKAS}
          onNilai={(nilai) => setDialog((kini) => ({ ...kini, nama: nilai }))}
          onTipe={(nilai) => setDialog((kini) => ({ ...kini, tipe: nilai }))}
          onKirim={kirimDialog}
          onTutup={() => setDialog(null)}
        />
      ) : null}

      {hapus ? (
        <DialogHapus
          t={t}
          target={hapus}
          onTutup={() => setHapus(null)}
          onKonfirmasi={jalankanHapus}
        />
      ) : null}
    </div>
  );
});

export default PanelNavigasi;
