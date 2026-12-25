/**
 * Kurikulum Learn ditulis untuk Maestro, bukan impor dari modul pelajaran lain.
 * Semua string yang terlihat pengguna adalah kunci kamus i18nPermainan; data ini
 * hanya berisi identitas, posisi FEN, dan langkah UCI.
 */

export const KATEGORI = Object.freeze([
  "basics",
  "checkmates",
  "tactics",
  "endgames",
]);

const puzzle = (fen, moves, text) => ({ kind: "puzzle", fen, moves: Object.freeze([...moves]), text });
const practice = (fen, goal, text, elo = 1200) => ({ kind: "practice", fen, goal, text, elo });
const pelajaran = (id, category, steps) => Object.freeze({
  id,
  category,
  title: `lessons.${id}.title`,
  intro: `lessons.${id}.intro`,
  steps: Object.freeze(steps),
});

export const PELAJARAN = Object.freeze([
  pelajaran("langkah-bidak", "basics", [
    puzzle("4k3/8/8/8/8/8/4P3/4K3 w - - 0 1", ["e2e4"], "lessons.langkah-bidak.steps.0"),
    puzzle("4k3/8/8/8/8/8/3P4/4K3 w - - 0 1", ["d2d4"], "lessons.langkah-bidak.steps.1"),
  ]),
  pelajaran("penangkapan-gratis", "basics", [
    puzzle("4k3/8/8/2n5/8/8/8/2R1K3 w - - 0 1", ["c1c5"], "lessons.penangkapan-gratis.steps.0"),
    puzzle("4k3/8/5b2/8/8/8/8/4KR2 w - - 0 1", ["f1f6"], "lessons.penangkapan-gratis.steps.1"),
  ]),
  pelajaran("rokade", "basics", [
    puzzle("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", ["e1g1"], "lessons.rokade.steps.0"),
    puzzle("r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1", ["e8c8"], "lessons.rokade.steps.1"),
  ]),
  pelajaran("promosi-dasar", "basics", [
    puzzle("7k/P7/8/8/8/8/8/7K w - - 0 1", ["a7a8q"], "lessons.promosi-dasar.steps.0"),
    practice("7k/P7/8/8/8/8/8/7K w - - 0 1", "promote", "lessons.promosi-dasar.steps.1", 1000),
  ]),

  pelajaran("skakmat-baris", "checkmates", [
    puzzle("6k1/5ppp/8/8/8/8/8/1R4K1 w - - 0 1", ["b1b8"], "lessons.skakmat-baris.steps.0"),
    puzzle("7k/6pp/8/8/8/8/8/R6K w - - 0 1", ["a1a8"], "lessons.skakmat-baris.steps.1"),
  ]),
  pelajaran("skakmat-dama", "checkmates", [
    puzzle("7k/8/5K2/6Q1/8/8/8/8 w - - 0 1", ["g5g7"], "lessons.skakmat-dama.steps.0"),
    puzzle("7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", ["g1g7"], "lessons.skakmat-dama.steps.1"),
  ]),
  pelajaran("skakmat-kuda", "checkmates", [
    puzzle("6rk/6pp/8/4NK2/8/8/8/8 w - - 0 1", ["e5f7"], "lessons.skakmat-kuda.steps.0"),
    puzzle("6rk/6pp/8/5KN1/8/8/8/8 w - - 0 1", ["g5f7"], "lessons.skakmat-kuda.steps.1"),
  ]),
  pelajaran("skakmat-arab", "checkmates", [
    puzzle("7k/1R6/5N2/8/8/8/8/6K1 w - - 0 1", ["b7h7"], "lessons.skakmat-arab.steps.0"),
    puzzle("7k/8/5N2/8/8/8/6R1/6K1 w - - 0 1", ["g2g8"], "lessons.skakmat-arab.steps.1"),
  ]),

  pelajaran("garpu-kuda", "tactics", [
    puzzle("2r3k1/8/6N1/8/8/8/8/4K3 w - - 0 1", ["g6e7", "g8h8", "e7c8"], "lessons.garpu-kuda.steps.0"),
    puzzle("r3k3/8/N7/8/8/8/8/4K3 w - - 0 1", ["a6c7", "e8d7", "c7a8"], "lessons.garpu-kuda.steps.1"),
  ]),
  pelajaran("clavada", "tactics", [
    puzzle("4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1", ["f1b5", "e8d7", "b5c6"], "lessons.clavada.steps.0"),
    puzzle("6k1/8/8/3q4/8/8/8/4KB2 w - - 0 1", ["f1c4", "g8h8", "c4d5"], "lessons.clavada.steps.1"),
  ]),
  pelajaran("enfilada", "tactics", [
    puzzle("8/8/8/8/4k2q/8/8/R5K1 w - - 0 1", ["a1a4", "e4d5", "a4h4"], "lessons.enfilada.steps.0"),
    puzzle("8/8/8/8/4k2b/8/8/1R4K1 w - - 0 1", ["b1b4", "e4d5", "b4h4"], "lessons.enfilada.steps.1"),
  ]),
  pelajaran("serangan-terbuka", "tactics", [
    puzzle("k3q3/8/8/8/B7/8/8/R5K1 w - - 0 1", ["a4e8"], "lessons.serangan-terbuka.steps.0"),
    puzzle("3q3k/8/8/8/7B/8/8/6KR w - - 0 1", ["h4d8"], "lessons.serangan-terbuka.steps.1"),
  ]),

  pelajaran("raja-dama", "endgames", [
    practice("8/8/8/4k3/8/8/8/4K2Q w - - 0 1", "win", "lessons.raja-dama.steps.0", 1200),
    practice("8/8/8/3k4/8/8/8/3K3Q w - - 0 1", "win", "lessons.raja-dama.steps.1", 1200),
  ]),
  pelajaran("raja-torre", "endgames", [
    practice("8/8/8/4k3/8/8/8/R3K3 w - - 0 1", "win", "lessons.raja-torre.steps.0", 1200),
    practice("8/8/8/3k4/8/8/8/R2K4 w - - 0 1", "win", "lessons.raja-torre.steps.1", 1200),
  ]),
  pelajaran("dua-torre", "endgames", [
    practice("8/8/8/3k4/8/8/8/R3K2R w - - 0 1", "win", "lessons.dua-torre.steps.0", 1400),
    practice("8/8/8/4k3/8/8/8/R3K2R w - - 0 1", "win", "lessons.dua-torre.steps.1", 1400),
  ]),
  pelajaran("promosi-latihan", "endgames", [
    practice("7k/P7/8/8/8/8/8/7K w - - 0 1", "promote", "lessons.promosi-latihan.steps.0", 1000),
    practice("8/P6k/8/8/8/8/8/7K w - - 0 1", "promote", "lessons.promosi-latihan.steps.1", 1000),
  ]),
]);

export const CATEGORIES = KATEGORI;
export const LESSONS = PELAJARAN;
export const DAFTAR_PELAJARAN = PELAJARAN;

export function cariPelajaran(id) {
  return PELAJARAN.find((item) => item.id === id) ?? null;
}

export function pelajaranBerikutnya(id) {
  const indeks = PELAJARAN.findIndex((item) => item.id === id);
  return indeks >= 0 ? PELAJARAN[indeks + 1] ?? null : null;
}

export function jumlahLangkah(pelajaran) {
  return pelajaran?.steps?.length ?? 0;
}

export const TOTAL_PELAJARAN = PELAJARAN.length;
export const TOTAL_LANGKAH = PELAJARAN.reduce((total, item) => total + item.steps.length, 0);
