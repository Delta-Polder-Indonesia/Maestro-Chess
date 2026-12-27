/**
 * Papan 8×8 statis untuk layar File.
 *
 * Bidak diambil dari aset set bawaan aplikasi lewat `urlBidak()` (cburnett),
 * sama seperti papan interaktif — jadi tidak ada path SVG mock yang diduplikasi
 * dan tidak ada aset baru yang harus dilisensikan ulang. Petak murni visual:
 * tidak ada klik, drag, atau panah.
 */
import { SET_BAWAAN, urlBidak } from "../../../components/chess/setBidak.js";

export default function PapanStatis({ posisi, label }) {
  return (
    <div className="file-papan" role="img" aria-label={label} data-uji="file-papan">
      {posisi.map((baris, barisIndex) =>
        baris.map((kode, kolomIndex) => {
          const sumber = kode ? urlBidak(SET_BAWAAN, kode) : null;
          const petak = `${"abcdefgh"[kolomIndex]}${8 - barisIndex}`;
          return (
            <div
              key={petak}
              className={`file-kotak ${((barisIndex + kolomIndex) % 2 === 0) ? "terang" : "gelap"}`}
            >
              {/*
                `next/image` menyuntik gaya inline yang ditolak CSP
                (`style-src-attr 'none'`) pada ekspor statis, jadi bidak memakai
                `<img>` native — sama seperti papan aplikasi. Ukuran dikunci CSS.
              */}
              {/* eslint-disable-next-line @next/next/no-img-element -- aset SVG statis lokal, tanpa optimizer. */}
              {sumber ? <img src={sumber} alt="" draggable={false} data-petak={petak} /> : null}
            </div>
          );
        }),
      )}
    </div>
  );
}
