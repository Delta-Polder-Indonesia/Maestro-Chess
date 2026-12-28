/*
`next/image` menyuntik atribut style yang ditolak CSP ekspor statis
(`style-src-attr 'none'`, dijaga scripts/verify-static-export.mjs), jadi papan
ini — seperti papan aplikasi — memakai <img> native untuk aset SVG/PNG lokal.
*/
/* eslint-disable @next/next/no-img-element -- aset bidak statis lokal, tanpa optimizer. */
/**
 * Papan 8×8 statis untuk layar File.
 *
 * Dua hal diikuti dari layar Pengaturan (sumber tunggal `ConfigContext`), sama
 * seperti papan interaktif aplikasi:
 *  - `boardTheme`  -> warna petak terang/gelap (kunci tema dipasang sebagai
 *    `data-tema`; warnanya hidup di CSS lewat custom property, BUKAN atribut
 *    `style` inline — ekspor statis dijaga `style-src-attr 'none'` oleh
 *    `scripts/verify-static-export.mjs`), dan
 *  - `pieceSet`    -> aset bidak lewat `urlBidak()`; id tak dikenal jatuh ke
 *    set bawaan (`idSetBidak`).
 *
 * Petak murni visual: tidak ada klik, drag, atau panah.
 */
import { useContext } from "react";
import {
  SET_BAWAAN,
  idSetBidak,
  urlBidak,
} from "../../../components/chess/setBidak.js";
import { ConfigContext, boardThemes } from "../../../modul/sesi/preferensi.js";

/** Indeks tema aman: apa pun di luar katalog jatuh ke tema pertama. */
const kunciTema = (indeks) => {
  const pilihan = Number.isInteger(indeks) ? boardThemes[indeks] : null;
  return (pilihan ?? boardThemes[0]).kunci;
};

export default function PapanStatis({ posisi, label }) {
  const config = useContext(ConfigContext);
  const tema = kunciTema(config?.boardTheme?.[0]);
  const set = idSetBidak(config?.pieceSet?.[0] ?? SET_BAWAAN);
  return (
    <div
      className="file-papan"
      role="img"
      aria-label={label}
      data-tema={tema}
      data-set={set}
      data-uji="file-papan"
    >
      {posisi.map((baris, barisIndex) =>
        baris.map((kode, kolomIndex) => {
          const sumber = kode ? urlBidak(set, kode) : null;
          const petak = `${"abcdefgh"[kolomIndex]}${8 - barisIndex}`;
          return (
            <div
              key={petak}
              className={`file-kotak ${(barisIndex + kolomIndex) % 2 === 0 ? "terang" : "gelap"}`}
            >
              {/*
                `next/image` menyuntik gaya inline yang ditolak CSP
                (`style-src-attr 'none'`) pada ekspor statis, jadi bidak memakai
                `<img>` native — sama seperti papan aplikasi. Ukuran dikunci CSS.
              */}
              {sumber ? (
                <img src={sumber} alt="" draggable={false} data-petak={petak} />
              ) : null}
            </div>
          );
        }),
      )}
    </div>
  );
}
