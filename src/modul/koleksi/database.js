/**
 * Fasad repository dengan 18 ekspor kompatibel.
 *
 * Tiga bacaan sengaja dipeta ke versi report-only (`ambilSemuaKoleksi`,
 * `ambilDaftarPartai`, `eksporPgnKoleksi`): layar Database — report analisa —
 * dan layar Akun tidak pernah melihat koleksi penyimpanan fitur lain (riwayat
 * main lama, Varian). Nama ekspornya tetap seperti kontrak lama, dan daftar
 * mentah tetap ada di barrel repository untuk layar File.
 */
export {
  bacaRevisiBasis,
  langgananRevisi,
  buatIdPartai,
  normalisasiHasil,
  normalisasiDataPartai,
  hitungStatistikKoleksiRingan,
  simpanBanyakPartai,
  pastikanKoleksi,
  ambilSemuaKoleksiLaporan as ambilSemuaKoleksi,
  ambilDaftarPartaiLaporan as ambilDaftarPartai,
  ambilPartai,
  hapusPartai,
  hapusKoleksi,
  gabungkanPemain,
  bersihkanBasisData,
  hitungStatistikBasisData,
  eksporPgnKoleksiLaporan as eksporPgnKoleksi,
  imporPgnKeBasisData,
} from "./repository/index.js";
