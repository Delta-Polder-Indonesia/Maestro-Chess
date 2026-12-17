/**
 * Pohon berkas: baris folder (chevron + ikon, klik = rentangkan + pilih,
 * seret = pindah) dan baris berkas (klik = pilih, klik ganda = buka,
 * klik kanan = menu Buka/Hapus, seret = pindah).
 *
 * Penyaringan: saat kueri/filter aktif pohon sudah dipangkas di tingkat
 * induk (saringPohon) dan seluruh folder yang lolos otomatis rentang;
 * selain itu keadaan rentang dibawa `expandedIds` (persisten sessionStorage
 * seperti atom `expandedDirectories` milik En Croissant).
 */
import { useEffect, useRef } from "react";
import { namaDariPath, namaTanpaEkstensi } from "../logika/pohonBerkas.js";
import {
  IkonChevronKanan,
  IkonFolderBerkas,
  IkonFolderTerbuka,
  IkonBerkasPolos,
  IkonKitab,
  IkonPapanKecil,
  IkonPiala,
  IkonPuzzle,
} from "../../../components/svg/index.js";

/** Ikon per jenis berkas (5 chip filter = 5 ikon, gaya FileIcon En Croissant). */
export function IkonJenisBerkas({ tipe, className = "h-4 w-4" }) {
  if (tipe === "repertoire") return <IkonKitab className={className} />;
  if (tipe === "game") return <IkonPapanKecil className={className} />;
  if (tipe === "tournament") return <IkonPiala className={className} />;
  if (tipe === "puzzle") return <IkonPuzzle className={className} />;
  return <IkonBerkasPolos className={className} />;
}

/**
 * @param {object} p
 * @param {Function} p.t
 * @param {object} p.pohon akar pohon (sudah dipangkas bila menyaring)
 * @param {boolean} p.adaPenyaringan true saat kueri/filter aktif (auto-rentang)
 * @param {string[]} p.expandedIds path folder yang terentang
 * @param {Function} p.onToggleExpand
 * @param {object|null} p.terpilih entri terpilih (folder/berkas)
 * @param {Function} p.onSelect pilih entri (klik)
 * @param {Function} p.onBukaFile buka berkas ke papan (klik ganda)
 * @param {Function} p.onMenuKlik (node, titik) → menu klik kanan
 * @param {Function} p.onGeser (path, indukTujuan) → seret-lepas
 * @param {object} p.seret status seret global (draggingPath/hoverPath/dll.)
 */
export default function PohonBerkas({
  t,
  pohon,
  adaPenyaringan,
  expandedIds,
  onToggleExpand,
  terpilih,
  onSelect,
  onBukaFile,
  onMenuKlik,
  onGeser,
  seret,
}) {
  // Susun baris terlihat: akar "/" tidak pernah dirender (virtual, seperti
  // DirectoryTree EC) dan anak folder hanya muncul bila rentang (atau sedang
  // menyaring — EC auto-expand saat kueri/filter aktif).
  const daftar = [];
  const jalan = (folder, level) => {
    for (const anak of folder.anak) {
      daftar.push({ ...anak, jenis: "folder", level: level + 1 });
      if (adaPenyaringan || expandedIds.includes(anak.path)) jalan(anak, level + 1);
    }
    for (const berkas of folder.entriBerkas) {
      daftar.push({
        ...berkas,
        jenis: "file",
        level: level + 1,
        anak: undefined,
        entriBerkas: undefined,
      });
    }
  };
  if (pohon) jalan(pohon, 0);

  if (daftar.length === 0) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-6 text-center text-sm text-foregroundGrey">
        {t("berkas.tidakDitemukan")}
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto" data-uji="berkas-pohon">
      {daftar.map((node) => {
        const iniFolder = node.jenis === "folder";
        const nama = iniFolder ? node.nama : namaTanpaEkstensi(namaDariPath(node.path));
        const dipilih = terpilih?.path === node.path;
        const rentang =
          expandedIds.includes(node.path) || (adaPenyaringan && iniFolder);
        const punyaAnak = iniFolder && ((node.anak?.length ?? 0) + (node.entriBerkas?.length ?? 0) > 0);
        const jadiSumberSeret = seret.draggingPath === node.path;
        const jadiTujuanSeret =
          iniFolder &&
          seret.draggingPath !== null &&
          seret.draggingPath !== node.path &&
          !node.path.startsWith(`${seret.draggingPath}/`) &&
          seret.hoverPath === node.path;

        return (
          <Baris
            key={node.path}
            node={node}
            nama={nama}
            level={node.level}
            iniFolder={iniFolder}
            punyaAnak={punyaAnak}
            rentang={rentang}
            dipilih={dipilih}
            jadiSumberSeret={jadiSumberSeret}
            jadiTujuanSeret={jadiTujuanSeret}
            onToggleExpand={onToggleExpand}
            onSelect={onSelect}
            onBukaFile={onBukaFile}
            onMenuKlik={onMenuKlik}
            onGeser={onGeser}
            seret={seret}
          />
        );
      })}
    </div>
  );
}

function Baris({
  node,
  nama,
  level,
  iniFolder,
  punyaAnak,
  rentang,
  dipilih,
  jadiSumberSeret,
  jadiTujuanSeret,
  onToggleExpand,
  onSelect,
  onBukaFile,
  onMenuKlik,
  onGeser,
  seret,
}) {
  const rujukan = useRef(null);
  const mulai = useRef(null);
  const sedangSeret = useRef(false);
  const tolakKlik = useRef(false);

  useEffect(() => {
    if (!iniFolder) return undefined;
    seret.daftarFolder.set(node.path, rujukan.current);
    return () => {
      seret.daftarFolder.delete(node.path);
    };
  }, [node.path, iniFolder, seret.daftarFolder]);

  const peristiwaSeret = {
    onPointerDown: (peristiwa) => {
      if (peristiwa.button !== 0) return;
      mulai.current = { x: peristiwa.clientX, y: peristiwa.clientY };
      sedangSeret.current = false;
    },
    onPointerMove: (peristiwa) => {
      if (!mulai.current) return;
      const jarak = Math.hypot(
        peristiwa.clientX - mulai.current.x,
        peristiwa.clientY - mulai.current.y,
      );
      if (!sedangSeret.current && jarak >= 8) {
        sedangSeret.current = true;
        seret.setDraggingPath(node.path);
        try {
          peristiwa.currentTarget.setPointerCapture?.(peristiwa.pointerId);
        } catch {
          /* penangkapan pointer opsional */
        }
      }
      if (sedangSeret.current) seret.periksaHover(peristiwa.clientX, peristiwa.clientY);
    },
    onPointerUp: (peristiwa) => {
      const jatuh = sedangSeret.current;
      const tujuan = seret.hoverPath;
      sedangSeret.current = false;
      mulai.current = null;
      if (jatuh) {
        try {
          peristiwa.currentTarget.releasePointerCapture?.(peristiwa.pointerId);
        } catch {
          /* sudah lepas */
        }
        tolakKlik.current = true;
        setTimeout(() => { tolakKlik.current = false; }, 0);
      }
      seret.setDraggingPath(null);
      seret.setHoverPath(null);
      if (jatuh && tujuan) onGeser(node.path, tujuan);
    },
    onPointerCancel: () => {
      mulai.current = null;
      sedangSeret.current = false;
      seret.setDraggingPath(null);
      seret.setHoverPath(null);
    },
  };

  return (
    <div
      ref={rujukan}
      data-uji="berkas-baris"
      data-path={node.path}
      role="treeitem"
      aria-selected={dipilih}
      aria-expanded={iniFolder ? rentang : undefined}
      style={{ paddingLeft: `${12 + level * 16}px` }}
      onClick={() => {
        if (tolakKlik.current) return;
        if (iniFolder) onToggleExpand(node.path);
        onSelect(node);
      }}
      onDoubleClick={() => { if (!iniFolder) onBukaFile(node); }}
      onContextMenu={(peristiwa) => {
        if (iniFolder) return;
        peristiwa.preventDefault();
        onMenuKlik(node, { x: peristiwa.clientX, y: peristiwa.clientY });
      }}
      {...peristiwaSeret}
      className={`group flex cursor-pointer select-none items-center gap-1.5 py-1 pr-2 text-sm ${
        dipilih ? "bg-backgroundBoxHover text-foregroundHighlighted" : "text-foreground hover:bg-backgroundBoxHover/50"
      } ${jadiSumberSeret ? "opacity-40" : ""} ${
        jadiTujuanSeret ? "ring-1 ring-primary" : ""
      }`}
    >
      {iniFolder ? (
        <button
          type="button"
          aria-label={nama}
          onClick={(peristiwa) => {
            peristiwa.stopPropagation();
            if (tolakKlik.current) return;
            onToggleExpand(node.path);
          }}
          className={`flex h-4 w-4 shrink-0 items-center justify-center text-foregroundGrey transition-transform ${
            rentang ? "rotate-90" : ""
          } ${punyaAnak ? "" : "invisible"}`}
        >
          <IkonChevronKanan className="h-3.5 w-3.5" />
        </button>
      ) : (
        <span className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      {iniFolder ? (
        rentang ? (
          <IkonFolderTerbuka className="h-4 w-4 shrink-0" />
        ) : (
          <IkonFolderBerkas className="h-4 w-4 shrink-0" />
        )
      ) : (
        <IkonJenisBerkas tipe={node.metadata?.type} className="h-4 w-4 shrink-0" />
      )}
      <span className="truncate">{nama}</span>
    </div>
  );
}
