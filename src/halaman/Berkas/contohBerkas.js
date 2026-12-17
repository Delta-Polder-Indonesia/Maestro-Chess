/*
 * Data konsep halaman Berkas — gambaran tampilan, bukan penyimpanan nyata.
 * Hierarki mengikuti pohon berkas: folder punya `children` (berkas maupun
 * folder lain), berkas punya kategori dan daftar partai (label + langkah SAN).
 */
export const KATEGORI_BERKAS = ["Game", "Repertoire", "Tournament", "Puzzle", "Other"];

/** Kunci teks label kategori (dipakai daftar, pil, dan lencana pratinjau). */
export const KUNCI_KATEGORI = {
  Game: "analisa.berkas.kategori.game",
  Repertoire: "analisa.berkas.kategori.repertoire",
  Tournament: "analisa.berkas.kategori.tournament",
  Puzzle: "analisa.berkas.kategori.puzzle",
  Other: "analisa.berkas.kategori.other",
  Folder: "analisa.berkas.kategori.folder",
};

export const berkasContoh = [
  {
    id: "folder:latihan",
    nama: "Latihan",
    tipe: "folder",
    children: [
      {
        id: "berkas:partai-latihan",
        nama: "Partai latihan",
        kategori: "Game",
        tipe: "berkas",
        pertandingan: [
          { id: "partai:latihan-1", label: "Latihan vs teman", san: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"] },
        ],
      },
    ],
  },
  {
    id: "berkas:repertoar-putih",
    nama: "Repertoar putih",
    kategori: "Repertoire",
    tipe: "berkas",
    pertandingan: [
      { id: "partai:ruy", label: "Ruy Lopez", san: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6"] },
      { id: "partai:italia", label: "Italia", san: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6"] },
    ],
  },
  {
    id: "folder:turnamen",
    nama: "Turnamen",
    tipe: "folder",
    children: [
      {
        id: "berkas:turnamen-klub",
        nama: "Turnamen klub",
        kategori: "Tournament",
        tipe: "berkas",
        pertandingan: [
          { id: "partai:final", label: "Final — ronde 5", san: ["d4", "d5", "c4", "e6", "Nc3", "Nf6"] },
        ],
      },
    ],
  },
  {
    id: "berkas:taktik-harian",
    nama: "Taktik harian",
    kategori: "Puzzle",
    tipe: "berkas",
    pertandingan: [
      { id: "partai:taktik-1", label: "Skakmat ciri klasik", san: ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"] },
    ],
  },
  {
    id: "berkas:catatan-lain",
    nama: "Catatan lain",
    kategori: "Other",
    tipe: "berkas",
    pertandingan: [
      { id: "partai:catatan-1", label: "Uji coba pembukaan", san: ["c4", "e5", "Nc3", "Nf6"] },
    ],
  },
];
