/**
 * Panel kanan layar "File" untuk simpul pohon (berkas/folder) yang terpilih.
 *
 * Ditiru dari `FileCard` hasil audit (`probe-tmp/audit-en-croissant-files.md`,
 * upstream `src/components/files/FileCard.tsx`):
 *   - folder  → kartu statis ikon + nama + jumlah item, TANPA tombol;
 *   - berkas  → kepala berkas + HANYA dua tombol aksi (`IconZoomCheck` buka,
 *     `IconEdit` ubah metadata) — tidak ada ekspor, tidak ada hapus partai;
 *   - baris partai → `setPage` : memilih partai yang dipratinjau, bukan membuka;
 *   - pratinjau → papan view-only + notasi + kontrol langkah `readOnly`
 *     (`MoveControls.tsx:12,53-59`), wheel pada papan maju/mundur langkah.
 *
 * Dua hal yang TIDAK ikut ditiru dan sengaja dibuat lebih aman:
 *   1. `GamePreview` upstream memuat papan dari nomor partai di dalam berkas
 *      lewat Tauri (`pgn.rs:218`); di Maestro blok PGN sudah ada di record,
 *      jadi tidak ada sinkronisasi ganda yang bisa basi.
 *   2. Tombol hapus per partai (`GameSelector.tsx:148-158`) memang TIDAK
 *      dirender di Files upstream (prop `deleteGame` tak diteruskan,
 *      `FilesPage.tsx:264`) — begitu pula di sini.
 *
 * Semua gaya hidup di `file.css`; komponen ini hanya memasang kelas + atribut
 * aksesibilitas + `data-uji`.
 */
import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronsDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUp,
  ClipboardPaste,
  FileText,
  Folder,
  Pencil,
  Puzzle,
  SearchCheck,
  Swords,
  Trophy,
} from "lucide-react";
import DialogUbahBerkas from "./DialogUbahBerkas.jsx";
import { DialogTempel } from "./DialogBuat.jsx";
import PapanStatis from "./PapanStatis.jsx";
import {
  barisNotasi,
  fenKeGrid,
  riwayatDariPgn,
} from "../../../modul/berkas/posisiPapan.js";
import {
  TIPE_BERKAS,
  jejak,
  jumlahPartai,
  partaiDariBerkas,
  ubahBerkas,
} from "../../../modul/berkas/pohon.js";
import {
  BELUM_TERVERIFIKASI,
  kunciBelumTerverifikasi,
  tujuanBuka,
} from "../../../modul/berkas/bukaAksi.js";
import { isiBerkas } from "../../../modul/berkas/pohon.js";

/*
 * Ikon per tipe — `FileIcon.tsx` upstream (repertoire=Book, game=Chess,
 * tournament=Trophy, puzzle=Puzzle, other=File). lucide-react tidak punya glyph
 * catur, jadi "partai" dipadankan kepedang; yang penting tiap tipe tetap punya
 * bentuk sendiri supaya pohon terbaca sekilas.
 */
const IKON_BERKAS = {
  partai: Swords,
  repertoar: BookOpen,
  turnamen: Trophy,
  tekaTeki: Puzzle,
  lainnya: FileText,
};

const labelTipe = (t, id) =>
  t(
    TIPE_BERKAS.find((item) => item.id === id)?.kunci ??
      "analisa.file.tipeLainnya",
  );

export default function LayarBerkas({
  t,
  simpul,
  pohon,
  onPohon,
  onBuka,
  onKabar,
}) {
  const berkas =
    simpul && simpul.jenis === "berkas"
      ? (pohon?.berkas ?? []).find((item) => item.id === simpul.id)
      : null;
  const folder =
    simpul && simpul.jenis === "folder"
      ? (pohon?.folder ?? []).find((item) => item.id === simpul.id)
      : null;
  const [nomor, setNomor] = useState(0);
  const [ply, setPly] = useState(0);
  const [sunting, setSunting] = useState(false);
  /*
   * Isi PGN berkas. Upstream tidak butuh tombol ini karena berkas `.pgn` benar-
   * benar ada di disk dan papan menulis ke sana; di browser tidak ada berkas,
   * jadi tulis isi dilakukan di kartu berkas (lihat `DialogTempel`).
   */
  const [tempel, setTempel] = useState(null);

  const daftar = useMemo(
    () => (berkas ? partaiDariBerkas(berkas) : []),
    [berkas],
  );
  const partai =
    daftar[Math.min(nomor, Math.max(daftar.length - 1, 0))] || null;
  const riwayat = useMemo(
    () => (partai ? riwayatDariPgn(partai.pgn) : null),
    [partai],
  );
  const maksimal = riwayat ? riwayat.fen.length - 1 : 0;
  const kini = Math.min(Math.max(ply, 0), maksimal);
  const grid = riwayat ? fenKeGrid(riwayat.fen[kini]) : null;
  const notasi = riwayat ? barisNotasi(riwayat.san) : [];
  const jejakFolder = useMemo(
    () =>
      berkas
        ? jejak(pohon || { folder: [] }, berkas.induk)
        : folder
          ? jejak(pohon || { folder: [] }, folder.induk)
          : [],
    [berkas, folder, pohon],
  );

  // Berganti partai terpilih = kembali ke posisi awal partai itu.
  useEffect(() => setPly(0), [nomor, berkas?.id]);

  if (!berkas && !folder) return null;

  if (folder) {
    const isi =
      (pohon?.berkas ?? []).filter((item) => item.induk === folder.id).length +
      (pohon?.folder ?? []).filter((item) => item.induk === folder.id).length;
    return (
      <div className="file-ruas" data-uji="file-folder-kartu">
        <div className="file-ruas-kartu-folder">
          <Folder size={26} strokeWidth={1.7} aria-hidden="true" />
          <div className="file-ruas-kartu-nama">{folder.nama}</div>
          <div className="file-ruas-kartu-keterangan">
            {t("analisa.file.ruasFolderIsi", { jumlah: isi })}
          </div>
        </div>
      </div>
    );
  }

  const tujuan = tujuanBuka(berkas.metadata.tipe);
  const belum =
    tujuan.belumTerverifikasi === BELUM_TERVERIFIKASI.LATIHAN_REPERTOAR.alasan
      ? BELUM_TERVERIFIKASI.LATIHAN_REPERTOAR
      : null;
  const total = jumlahPartai(berkas);

  const simpanMetadata = (nama, tipe) => {
    const hasil = ubahBerkas(berkas.id, { nama, tipe });
    if (!hasil.ok) {
      onKabar({
        teks: t(
          hasil.alasan === "kembar"
            ? "analisa.file.ruasMetadataKembar"
            : "analisa.file.ruasMetadataGalat",
        ),
        jenis: "peringatan",
      });
      return;
    }
    onPohon(hasil.pohon);
  };

  const kontrol = (tekan, label, ikon, uji) => (
    <button
      type="button"
      className="file-ruas-langkah"
      aria-label={label}
      disabled={tekan === null}
      onClick={tekan ?? undefined}
      data-uji={uji}
    >
      {ikon}
    </button>
  );

  return (
    <div className="file-ruas file-ruas-berkas" data-uji="file-ruas-berkas">
      <header className="file-ruas-kepala">
        <span
          className="file-ruas-kepala-ikon"
          aria-hidden="true"
          data-uji="file-ruas-ikon"
          data-tipe={berkas.metadata.tipe}
        >
          {(() => {
            const Ikon = IKON_BERKAS[berkas.metadata.tipe] ?? FileText;
            return <Ikon size={18} strokeWidth={1.8} />;
          })()}
        </span>
        <div className="file-ruas-kepala-teks">
          <h1 className="file-ruas-judul" dir="auto" data-uji="file-ruas-judul">
            {berkas.nama}
          </h1>
          <p className="file-ruas-subjudul">
            {jejakFolder.length ? `${jejakFolder.join(" / ")} · ` : ""}
            {labelTipe(t, berkas.metadata.tipe)}
            {total
              ? ` · ${t("analisa.file.ruasPartai", { jumlah: total })}`
              : ` · ${t("analisa.file.ruasTanpaPartai")}`}
          </p>
        </div>
        <div className="file-ruas-aksi">
          <button
            type="button"
            className="file-ikon"
            aria-label={t("analisa.file.ruasBuka")}
            title={
              belum
                ? t(kunciBelumTerverifikasi(belum.alasan))
                : t("analisa.file.ruasBukaTahan")
            }
            disabled={!total}
            onClick={() => onBuka({ ...berkas, jenis: "berkas" }, nomor)}
            data-uji="file-ruas-buka"
          >
            <SearchCheck size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="file-ikon"
            aria-label={t("analisa.file.ubah")}
            title={t("analisa.file.ubah")}
            onClick={() => setSunting(true)}
            data-uji="file-ruas-sunting"
          >
            <Pencil size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="file-rua">
        <section
          className="file-ruas-daftar"
          aria-label={t("analisa.file.ruasDaftar")}
        >
          {total ? (
            <ol className="file-ruas-daftar-isi">
              {daftar.map((item, indeks) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`file-ruas-partai ${indeks === nomor ? "aktif" : ""}`}
                    aria-pressed={indeks === nomor}
                    onClick={() => setNomor(indeks)}
                    onDoubleClick={() =>
                      onBuka({ ...berkas, jenis: "berkas" }, indeks)
                    }
                    data-uji={`file-ruas-partai-${indeks}`}
                  >
                    <span className="file-ruas-partai-nomor">{indeks + 1}</span>
                    <span className="file-ruas-partai-nama" dir="auto">
                      {item.putih || t("analisa.file.ruasTanpaNama")} —{" "}
                      {item.hitam || t("analisa.file.ruasTanpaNama")}
                    </span>
                    <span className="file-ruas-partai-hasil">
                      {item.hasil || "*"}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <div className="file-ruas-kosong" data-uji="file-ruas-kosong">
              <p className="file-ruas-catatan">
                {t("analisa.file.ruasTanpaPartaiTeks")}
              </p>
              <button
                type="button"
                className="file-ruas-tempel"
                onClick={() => setTempel(berkas.pgn || "")}
                data-uji="file-ruas-tempel"
              >
                <ClipboardPaste
                  size={14}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                {t("analisa.file.tempelTombol")}
              </button>
            </div>
          )}
        </section>

        <section
          className="file-ruas-tile file-ruas-tile-papan"
          aria-label={t("analisa.file.ruasPapan")}
        >
          {grid ? (
            <div
              onWheel={(event) =>
                setPly((nilai) =>
                  Math.min(
                    Math.max(nilai + (event.deltaY > 0 ? 1 : -1), 0),
                    maksimal,
                  ),
                )
              }
            >
              <PapanStatis
                posisi={grid}
                label={t("analisa.file.ruasPapanTahan")}
              />
            </div>
          ) : (
            <p className="file-ruas-catatan">
              {t("analisa.file.ruasTanpaPartaiTeks")}
            </p>
          )}
          <div className="file-ruas-langkah-baris">
            {kontrol(
              kini > 0 ? () => setPly(0) : null,
              t("analisa.file.ruasKeAwal"),
              <ChevronsLeft size={15} strokeWidth={1.8} aria-hidden="true" />,
              "file-ruas-langkah-awal",
            )}
            {kontrol(
              kini > 0 ? () => setPly((n) => n - 1) : null,
              t("analisa.file.ruasKeSebelum"),
              <ChevronsUp size={15} strokeWidth={1.8} aria-hidden="true" />,
              "file-ruas-langkah-mundur",
            )}
            {kontrol(
              kini < maksimal ? () => setPly((n) => n + 1) : null,
              t("analisa.file.ruasKeBerikut"),
              <ChevronsDown size={15} strokeWidth={1.8} aria-hidden="true" />,
              "file-ruas-langkah-maju",
            )}
            {kontrol(
              kini < maksimal ? () => setPly(maksimal) : null,
              t("analisa.file.ruasKeAkhir"),
              <ChevronsRight size={15} strokeWidth={1.8} aria-hidden="true" />,
              "file-ruas-langkah-akhir",
            )}
          </div>
          {riwayat?.galat === "varian" ? (
            <p className="file-ruas-catatan" data-uji="file-ruas-varian">
              {t("analisa.file.ruasVarian")}
            </p>
          ) : null}
        </section>

        <section
          className="file-ruas-tile"
          aria-label={t("analisa.file.ruasNotasi")}
        >
          {notasi.length ? (
            <ol className="file-ruas-notasi">
              {notasi.map((baris) => (
                <li key={baris.nomor} className="file-ruas-notasi-baris">
                  <span className="file-ruas-notasi-nomor">{baris.nomor}.</span>
                  {baris.ply.map((item) => (
                    <button
                      key={item.ply}
                      type="button"
                      className={`file-ruas-notasi-klik ${kini === item.ply ? "aktif" : ""}`}
                      onClick={() => setPly(item.ply)}
                      data-uji={`file-ruas-notasi-${item.ply}`}
                    >
                      {item.san}
                    </button>
                  ))}
                </li>
              ))}
            </ol>
          ) : (
            <p className="file-ruas-catatan">
              {t("analisa.file.ruasTanpaLangkah")}
            </p>
          )}
        </section>
      </div>

      {belum ? (
        <p className="file-ruas-catatan" data-uji="file-ruas-catatan-tipe">
          {t(kunciBelumTerverifikasi(belum.alasan))}
        </p>
      ) : null}

      {berkas && total ? (
        <button
          type="button"
          className="file-ruas-tempel file-ruas-tempel-samping"
          onClick={() => setTempel(berkas.pgn || "")}
          data-uji="file-ruas-tempel"
        >
          <ClipboardPaste size={14} strokeWidth={1.8} aria-hidden="true" />
          {t("analisa.file.tempelGanti")}
        </button>
      ) : null}

      {tempel !== null ? (
        <DialogTempel
          t={t}
          nama={berkas.nama}
          nilai={tempel}
          onNilai={setTempel}
          onKirim={() => {
            const hasil = isiBerkas(berkas.id, tempel);
            if (!hasil.ok) {
              onKabar({
                teks: t(
                  hasil.alasan === "gudang"
                    ? "analisa.file.navGudangGalat"
                    : "analisa.file.tempelGalat",
                ),
                jenis: "peringatan",
              });
              return;
            }
            onPohon(hasil.pohon);
            setNomor(0);
            setTempel(null);
            onKabar({
              teks: t("analisa.file.tempelTersimpan", {
                nama: berkas.nama,
                jumlah: hasil.jumlah,
              }),
              jenis: "sukses",
            });
          }}
          onTutup={() => setTempel(null)}
        />
      ) : null}

      {sunting ? (
        <DialogUbahBerkas
          namaAwal={berkas.nama}
          kategori={berkas.metadata.tipe}
          t={t}
          onSimpan={simpanMetadata}
          onTutup={() => setSunting(false)}
          onKabar={onKabar}
        />
      ) : null}
    </div>
  );
}
