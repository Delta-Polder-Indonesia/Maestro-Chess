/**
 * Katalog varian catur yang ditawarkan fitur Variants.
 *
 * Berkas ini hanya DATA: posisi awal, kelompok, dan penanda bidak khusus —
 * bukan aturan bermain. Aturan varian sendiri dijalankan modul pihak ketiga
 * pada tahap berikutnya; posisi awal di bawah adalah definisi publik tiap
 * varian (FEN standar), sehingga pratinjau papan dapat dirender tanpa memuat
 * mesin apa pun.
 *
 * Penamaan lapangan memakai bahasa Indonesia mengikuti konvensi fitur repo;
 * nilai `bidak` memakai pengenal teknis internasional (amazon, chancellor,
 * archbishop, commoner, royalKnight) agar cocok dengan definisi mesin nanti.
 */

/** Urutan kelompok pada hub; juga menjadi kunci label di teks.js. */
export const FAMILIES = Object.freeze(["mini", "pieces", "armies", "rules"]);

/**
 * Daftar varian, terurut per kelompok.
 *
 * - `fen`     : posisi awal varian.
 * - `bidak`   : (opsional) peta huruf FEN → jenis bidak khusus pada varian ini.
 * - `tanda`   : (opsional) petak yang ditandai pada pratinjau (mis. bukit King of the Hill).
 */
export const VARIANTS = Object.freeze([
  // ── Papan kecil (mini) ─────────────────────────────────────────────
  Object.freeze({
    id: "gardner",
    keluarga: "mini",
    fen: "rnbqk/ppppp/5/PPPPP/RNBQK w - - 0 1",
  }),
  Object.freeze({
    id: "losalamos",
    keluarga: "mini",
    fen: "rnqknr/pppppp/6/6/PPPPPP/RNQKNR w - - 0 1",
  }),
  Object.freeze({
    id: "microchess",
    keluarga: "mini",
    fen: "rbnk/p3/4/3P/RBNK w - - 0 1",
  }),
  Object.freeze({
    id: "petty",
    keluarga: "mini",
    fen: "qkbnr/ppppp/5/5/PPPPP/QKBNR w - - 0 1",
  }),

  // ── Bidak khusus (pieces) ──────────────────────────────────────────
  Object.freeze({
    id: "capablanca",
    keluarga: "pieces",
    fen: "rnabqkbcnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNABQKBCNR w KQkq - 0 1",
    bidak: Object.freeze({ a: "archbishop", c: "chancellor" }),
  }),
  Object.freeze({
    id: "amazon",
    keluarga: "pieces",
    fen: "rnbakbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBAKBNR w KQkq - 0 1",
    bidak: Object.freeze({ a: "amazon" }),
  }),
  Object.freeze({
    id: "almost",
    keluarga: "pieces",
    fen: "rnbckbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBCKBNR w KQkq - 0 1",
    bidak: Object.freeze({ c: "chancellor" }),
  }),
  Object.freeze({
    id: "knightmate",
    keluarga: "pieces",
    fen: "rmbqkbmr/pppppppp/8/8/8/8/PPPPPPPP/RMBQKBMR w KQkq - 0 1",
    bidak: Object.freeze({ k: "royalKnight", m: "commoner" }),
  }),

  // ── Pasukan tak seimbang (armies) ──────────────────────────────────
  Object.freeze({
    id: "horde",
    keluarga: "armies",
    fen: "rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP w kq - 0 1",
  }),
  Object.freeze({
    id: "maharajah",
    keluarga: "armies",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/8/4M3 w kq - 0 1",
    bidak: Object.freeze({ m: "amazon" }),
  }),
  Object.freeze({
    id: "peasant",
    keluarga: "armies",
    fen: "1nn1k1n1/4p3/8/8/8/8/PPPPPPPP/4K3 w - - 0 1",
  }),
  Object.freeze({
    id: "weak",
    keluarga: "armies",
    fen: "nnnnknnn/pppppppp/2p2p2/1pppppp1/8/8/PPPPPPPP/RNBQKBNR w KQ - 0 1",
  }),
  Object.freeze({
    id: "brigade",
    keluarga: "armies",
    fen: "nnnnknnn/pppppppp/8/8/8/8/PPPPPPPP/1Q1QK1Q1 w - - 0 1",
  }),

  // ── Aturan menang lain (rules) ─────────────────────────────────────
  Object.freeze({
    id: "kingofthehill",
    keluarga: "rules",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    tanda: Object.freeze(["d4", "e4", "d5", "e5"]),
  }),
  Object.freeze({
    id: "threecheck",
    keluarga: "rules",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 3+3 0 1",
    // Nama yang dikenal pustaka aturan berbeda dari id fitur.
    mesin: "3check",
  }),
  Object.freeze({
    id: "atomic",
    keluarga: "rules",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  }),
  Object.freeze({
    id: "antichess",
    keluarga: "rules",
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1",
  }),
  Object.freeze({
    id: "racingkings",
    keluarga: "rules",
    fen: "8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - - 0 1",
    // Menang dengan raja mencapai baris terakhir — dipakai penentu akhir.
    balapan: true,
  }),
]);

/** Cari varian berdasarkan id; undefined bila tidak dikenal. */
export function variantById(id) {
  return VARIANTS.find((v) => v.id === id);
}

/** Nama varian yang dikenal pustaka aturan (bila berbeda dari id fitur). */
export function namaMesin(varian) {
  return varian.mesin ?? varian.id;
}

/** Seluruh varian dalam satu kelompok, mengikuti urutan katalog. */
export function daftarVarian(keluarga) {
  return VARIANTS.filter((v) => v.keluarga === keluarga);
}
