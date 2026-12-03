/**
 * Pintu impor tunggal komponen SVG proyek (`src/components/svg/index.js`).
 *
 * Halaman dan rak fitur harus mengimpor ikon melalui pintu ini, bukan menanam
 * markup `<svg>...</svg>` langsung di komponen fitur.
 */
export { IkonGiliranPapan, JALUR_BIDAK_GILIRAN } from "./catur/IkonGiliranPapan.jsx";
export {
  IkonCari,
  IkonLewati,
  IkonPengaturan,
  IkonSampah,
  IkonSilangKecil,
  IkonTambah,
} from "./ikon/IkonKontrolPanel.jsx";
export {
  IkonApiRantai,
  IkonJamBertahan,
  IkonKalenderHarian,
  IkonModeLatihan,
  IkonPetirKilat,
  IkonTrofiSelesai,
} from "./ikon/IkonModeTekaTeki.jsx";
export { IkonNavigasiLangkah } from "./navigasi/IkonNavigasiLangkah.jsx";
export {
  IkonHasilLangkah,
  IkonLingkaranCentang,
  IkonLingkaranSilang,
} from "./status/IkonStatusTekaTeki.jsx";
