/**
 * Modal fitur Berkas — kontrak disalin dari Modals.tsx En Croissant:
 * - ModalBuatBerkas (CreateModal): Name + grid 5 jenis (default "game") +
 *   textarea PGN "Kosongkan untuk memulai dari nol" + tombol Create.
 * - ModalEditBerkas (EditModal): Name (awal tanpa ".pgn") + grid jenis +
 *   tombol Edit — TANPA area PGN (EC tidak mengedit PGN di sini).
 * - ModalFolderBaru (CreateDirectoryModal): Name + Create; galat bila
 *   nama kosong / sudah ada.
 * Target folder mengikuti EC: folder terpilih → ke dalamnya; berkas
 * terpilih → induknya; belum ada → akar ("/").
 */
import { useRef, useState } from "react";
import DialogFormulir from "../../../components/ui/DialogFormulir.jsx";
import { IkonJenisBerkas } from "./PohonBerkas.jsx";
import {
  buatBerkas,
  buatFolder,
  ubahBerkas,
} from "../logika/penyimpananBerkas.js";
import { namaTanpaEkstensi } from "../logika/pohonBerkas.js";

const JENIS = ["game", "repertoire", "tournament", "puzzle", "other"];

function GalatNama({ teks }) {
  if (!teks) return null;
  return (
    <p role="alert" data-uji="berkas-nama-galat" className="text-xs text-error">
      {teks}
    </p>
  );
}

/** Grid 5 ubin jenis (SimpleGrid cols=3 milik EC, bergaya GenericCard). */
function PilihJenis({ t, nilai, onPilih }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {JENIS.map((tipe) => {
        const aktif = nilai === tipe;
        return (
          <button
            key={tipe}
            type="button"
            data-uji={`berkas-jenis-${tipe}`}
            aria-pressed={aktif}
            onClick={() => onPilih(tipe)}
            className={`flex flex-col items-center gap-1 rounded-borderRoundness border px-2 py-2 text-xs ${
              aktif
                ? "border-primary text-primary"
                : "border-border bg-backgroundBox text-foregroundGrey hover:border-primary/50 hover:text-foreground"
            }`}
          >
            <IkonJenisBerkas tipe={tipe} className="h-5 w-5" />
            <span>{t(`berkas.jenis.${tipe}`)}</span>
          </button>
        );
      })}
    </div>
  );
}

const kelasInput =
  "w-full rounded-borderRoundness border border-border bg-backgroundBox px-3 py-2 text-sm text-foreground placeholder:text-foregroundGrey focus:border-primary focus:outline-none";
const kelasJudulGrid = "text-sm font-bold text-foreground";

/**
 * Modal "Berkas baru".
 * @param {{t: Function, terbuka: boolean, onTerbuka: Function, induk: string,
 *   onSelesai: (entri: object) => void}} p
 */
export function ModalBuatBerkas({ t, terbuka, onTerbuka, induk, onSelesai }) {
  const [nama, setNama] = useState("");
  const [tipe, setTipe] = useState("game");
  const [pgn, setPgn] = useState("");
  const [galat, setGalat] = useState("");
  const rujukanNama = useRef(null);

  async function simpan(peristiwa) {
    peristiwa.preventDefault();
    const namaBersih = nama.trim();
    if (!namaBersih) {
      setGalat(t("berkas.modal.namaWajib"));
      return;
    }
    try {
      const baru = await buatBerkas({
        nama: namaBersih,
        induk,
        pgn: pgn.trim(),
        metadata: { type: tipe, tags: [] },
      });
      setNama("");
      setPgn("");
      setTipe("game");
      setGalat("");
      onSelesai(baru);
    } catch (e) {
      setGalat(
        e?.kode === "sudah-ada"
          ? t("berkas.modal.sudahAdaBerkas")
          : e?.kode === "nama-kosong"
            ? t("berkas.modal.namaWajib")
            : t("berkas.modal.sudahAdaBerkas"),
      );
    }
  }

  return (
    <DialogFormulir
      terbuka={terbuka}
      onTerbuka={(buka) => {
        if (!buka) setGalat("");
        onTerbuka(buka);
      }}
      judul={t("berkas.modal.buatJudul")}
      deskripsi={t("berkas.modal.buatJudul")}
      labelTutup={t("berkas.modal.tutup")}
      fokusAwal={rujukanNama}
    >
      <form onSubmit={simpan} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-foreground">
          {t("berkas.modal.nama")}
          <input
            ref={rujukanNama}
            data-uji="berkas-nama"
            value={nama}
            placeholder={t("berkas.modal.namaPh")}
            onChange={(peristiwa) => {
              setNama(peristiwa.target.value);
              if (galat) setGalat("");
            }}
            className={kelasInput}
          />
        </label>
        <GalatNama teks={galat} />
        <div className="flex flex-col gap-2">
          <p className={kelasJudulGrid}>{t("berkas.modal.tipe")}</p>
          <PilihJenis t={t} nilai={tipe} onPilih={setTipe} />
        </div>
        <label className="flex flex-col gap-1 text-sm text-foreground">
          {t("berkas.modal.pgn")}
          <textarea
            data-uji="berkas-pgn"
            rows={6}
            value={pgn}
            placeholder={t("berkas.modal.pgnPh")}
            onChange={(peristiwa) => setPgn(peristiwa.target.value)}
            className={`${kelasInput} resize-y font-mono`}
          />
        </label>
        <button
          type="submit"
          data-uji="berkas-simpan"
          className="rounded-borderRoundness bg-primary px-4 py-2 text-sm font-bold text-background hover:bg-primaryHover"
        >
          {t("berkas.modal.simpan")}
        </button>
      </form>
    </DialogFormulir>
  );
}

/**
 * Modal "Folder baru".
 * @param {{t: Function, terbuka: boolean, onTerbuka: Function, induk: string,
 *   onSelesai: (entri: object) => void}} p
 */
export function ModalFolderBaru({ t, terbuka, onTerbuka, induk, onSelesai }) {
  const [nama, setNama] = useState("");
  const [galat, setGalat] = useState("");
  const rujukanNama = useRef(null);

  async function simpan(peristiwa) {
    peristiwa.preventDefault();
    const namaBersih = nama.trim();
    if (!namaBersih) {
      setGalat(t("berkas.modal.namaWajib"));
      return;
    }
    try {
      const baru = await buatFolder({ nama: namaBersih, induk });
      setNama("");
      setGalat("");
      onSelesai(baru);
    } catch (e) {
      setGalat(
        e?.kode === "sudah-ada"
          ? t("berkas.modal.sudahAdaFolder")
          : t("berkas.modal.namaWajib"),
      );
    }
  }

  return (
    <DialogFormulir
      terbuka={terbuka}
      onTerbuka={(buka) => {
        if (!buka) setGalat("");
        onTerbuka(buka);
      }}
      judul={t("berkas.modal.folderJudul")}
      deskripsi={t("berkas.modal.folderJudul")}
      labelTutup={t("berkas.modal.tutup")}
      fokusAwal={rujukanNama}
    >
      <form onSubmit={simpan} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-foreground">
          {t("berkas.modal.nama")}
          <input
            ref={rujukanNama}
            data-uji="berkas-nama"
            value={nama}
            placeholder={t("berkas.modal.folderPh")}
            onChange={(peristiwa) => {
              setNama(peristiwa.target.value);
              if (galat) setGalat("");
            }}
            className={kelasInput}
          />
        </label>
        <GalatNama teks={galat} />
        <button
          type="submit"
          data-uji="berkas-simpan"
          className="rounded-borderRoundness bg-primary px-4 py-2 text-sm font-bold text-background hover:bg-primaryHover"
        >
          {t("berkas.modal.simpan")}
        </button>
      </form>
    </DialogFormulir>
  );
}

/**
 * Modal "Ubah berkas" (EditModal EC: name + jenis saja).
 * @param {{t: Function, terbuka: boolean, onTerbuka: Function,
 *   entri: object|null, onSelesai: (entri: object) => void}} p
 */
export function ModalEditBerkas({ t, terbuka, onTerbuka, entri, onSelesai }) {
  const [nama, setNama] = useState("");
  const [tipe, setTipe] = useState("other");
  const [galat, setGalat] = useState("");
  const rujukanNama = useRef(null);
  const [pernahBuka, setPernahBuka] = useState(false);

  // EC: EditModal dikunci `key={selected.name}` — state di-reset tiap berkas ganti.
  if (terbuka && !pernahBuka && entri) {
    setNama(namaTanpaEkstensi(entri.nama));
    setTipe(entri.metadata?.type ?? "other");
    setGalat("");
    setPernahBuka(true);
  }
  if (!terbuka && pernahBuka) setPernahBuka(false);

  async function simpan(peristiwa) {
    peristiwa.preventDefault();
    const namaBersih = nama.trim();
    if (!namaBersih) {
      setGalat(t("berkas.modal.namaWajib"));
      return;
    }
    try {
      const baru = await ubahBerkas({
        path: entri.path,
        nama: namaBersih,
        metadata: { type: tipe, tags: entri.metadata?.tags ?? [] },
      });
      setGalat("");
      onSelesai(baru);
    } catch (e) {
      setGalat(
        e?.kode === "sudah-ada"
          ? t("berkas.modal.sudahAdaBerkas")
          : t("berkas.modal.namaWajib"),
      );
    }
  }

  return (
    <DialogFormulir
      terbuka={terbuka}
      onTerbuka={(buka) => {
        if (!buka) setGalat("");
        onTerbuka(buka);
      }}
      judul={t("berkas.modal.editJudul")}
      deskripsi={t("berkas.modal.editJudul")}
      labelTutup={t("berkas.modal.tutup")}
      fokusAwal={rujukanNama}
    >
      <form onSubmit={simpan} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-foreground">
          {t("berkas.modal.nama")}
          <input
            ref={rujukanNama}
            data-uji="berkas-nama"
            value={nama}
            placeholder={t("berkas.modal.namaPh")}
            onChange={(peristiwa) => {
              setNama(peristiwa.target.value);
              if (galat) setGalat("");
            }}
            className={kelasInput}
          />
        </label>
        <GalatNama teks={galat} />
        <div className="flex flex-col gap-2">
          <p className={kelasJudulGrid}>{t("berkas.modal.tipe")}</p>
          <PilihJenis t={t} nilai={tipe} onPilih={setTipe} />
        </div>
        <button
          type="submit"
          data-uji="berkas-simpan"
          className="rounded-borderRoundness bg-primary px-4 py-2 text-sm font-bold text-background hover:bg-primaryHover"
        >
          {t("berkas.modal.ubah")}
        </button>
      </form>
    </DialogFormulir>
  );
}
