/**
 * Pratinjau papan statis untuk posisi awal varian (berbagai ukuran, tanpa
 * aturan langkah). Murni presentasional, mengikuti pola pratinjau mini yang
 * sudah ada di repo: petak CSS grid + <img> dari urlBidak, sehingga set bidak
 * pengguna (SVG maupun PNG) ikut terpakai tanpa jalur render kedua.
 *
 * - Warna petak memakai `boardThemes` lewat ConfigContext — sumber yang sama
 *   dengan papan utama — jadi ikut tema papan yang dipilih pengguna.
 * - Bidak khusus digambar komposit: bidak dasar yang menyerupai gerakannya
 *   plus lencana bidak kecil untuk kekuatan tambahannya (lihat DASAR_BIDAK).
 * - Tanpa `label`, kontainer disembunyikan dari pembaca layar (kartu sudah
 *   menyebut nama varian); dengan `label`, ia menjadi gambar bermakna.
 */
import { useContext } from "react";
import { urlBidak } from "../../../components/chess/index.js";
import { ConfigContext, boardThemes } from "../../../modul/sesi/preferensi.js";
import { parsePosisi, jenisBidak, DASAR_BIDAK } from "../logika.js";

export default function PapanPratinjau({ fen, bidak, tanda = [], label, className = "" }) {
  const config = useContext(ConfigContext);
  const indeksTema = config?.boardTheme?.[0] ?? 0;
  const tema = boardThemes[indeksTema] ?? boardThemes[0];
  const set = config?.pieceSet?.[0];
  const posisi = parsePosisi(fen);
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      data-uji="varian-papan"
      className={`relative grid aspect-square w-full overflow-hidden rounded-[4px] ${className}`}
      style={{
        gridTemplateColumns: `repeat(${posisi.lebar}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${posisi.tinggi}, minmax(0, 1fr))`,
      }}
    >
      {posisi.petak.map((petak) => {
        const jenis = petak.huruf ? jenisBidak(petak.huruf, bidak) : null;
        const pasangan = jenis ? DASAR_BIDAK[jenis] : null;
        const dasar = jenis ? (pasangan ? pasangan[0] : petak.huruf) : null;
        const kode = dasar ? (petak.warna === "w" ? dasar.toUpperCase() : dasar) : null;
        const src = kode ? urlBidak(set, kode) : null;
        const lencana = pasangan ? pasangan[1] : null;
        const srcLencana = lencana ? urlBidak(set, petak.warna === "w" ? lencana.toUpperCase() : lencana) : null;
        return (
          <span
            key={petak.sq}
            data-petak={petak.sq}
            className="relative"
            style={{ backgroundColor: petak.gelap ? tema.black : tema.white }}
          >
            {tanda.includes(petak.sq) ? (
              <span
                className="absolute inset-0"
                style={{ backgroundColor: tema.highlight, opacity: 0.45 }}
                data-tanda-bukit={petak.sq}
              />
            ) : null}
            {src ? (
              <img
                src={src}
                alt=""
                draggable={false}
                className="absolute inset-0 h-full w-full select-none object-contain"
              />
            ) : null}
            {srcLencana ? (
              <img
                src={srcLencana}
                alt=""
                draggable={false}
                className="absolute bottom-[2%] right-[2%] h-[44%] w-[44%] select-none object-contain drop-shadow-[0_0_1.5px_rgba(0,0,0,0.9)]"
                data-lencana={jenis}
              />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
