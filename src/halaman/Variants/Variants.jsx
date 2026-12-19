/**
 * Layar Variants Maestro — kini menampilkan port fitur Variants open-chess
 * (GPL-3.0-or-later, lihat ATTRIBUTIONS). Dinamis tanpa SSR karena seluruh
 * port (dexie, i18next, chessground, pekerja mesin) hanya hidup di peramban.
 */
import dynamic from "next/dynamic";

const LayarOpenChess = dynamic(() => import("./LayarOpenChess"), {
  ssr: false,
  // Kerangka kosong: pemuatan chunk lokal cepat; tanpa impor kit di berkas
  // ini agar benar-benar bebas kode peramban saat pratinjau server.
  loading: () => null,
});

export default function Variants() {
  return <LayarOpenChess />;
}
