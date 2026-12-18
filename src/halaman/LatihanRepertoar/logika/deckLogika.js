/**
 * Deck latihan — logika murni tanpa React/DOM.
 *
 * Perilaku mengikuti modul `opening.ts` En Croissant (GPL-3.0: ide dan
 * aturan main; kode ditulis ulang untuk repo ini), termasuk FSRS dari
 * `ts-fsrs` (MIT) dengan `enable_fuzz` seperti referensi:
 * - `bangunDeck` = buildFromTree: kartu per posisi giliran pemain yang punya
 *   anak, di luar awalan `start`, fen unik, anak pertama = jawaban.
 * - `sinkronDeck` = syncDeck: gabung kartu lama dengan pohon baru (jawaban
 *   disegarkan, kartu lama dipertahankan, hitung tambah/hapus).
 * - Status kartu: `belum` (reps 0) | `jatuhTempo` (due ≤ sekarang) | `dilatih`.
 */
import { createEmptyCard, fsrs, generatorParameters } from "ts-fsrs";
import { awalan } from "./pohonRepertoar.js";

const parameter = generatorParameters({ enable_fuzz: true });
const fsrsAktif = fsrs(parameter);

/** Sisi yang bergilir pada fen ("w" | "b"). */
export function giliran(fen) {
  return String(fen).split(" ")[1] === "b" ? "b" : "w";
}

/** DFS pre-order: semua node + jalurnya (akar pertama). */
function semuaNode(pohon) {
  const hasil = [];
  const telusuri = (node, jalur) => {
    hasil.push({ node, jalur });
    node.anak.forEach((anak, i) => telusuri(anak, [...jalur, i]));
  };
  telusuri(pohon, []);
  return hasil;
}

/**
 * Susun deck dari pohon (EC buildFromTree).
 * @param {object} pohon
 * @param {"w"|"b"} warna sisi pemain repertoar
 * @param {number[]} start jalur posisi awal (kosong = tanpa batas)
 * @param {Date} sekarang jam pembuatan kartu (uji menginjeksi)
 * @returns {Array<{fen: string, answer: string, card: object}>}
 */
export function bangunDeck(pohon, warna, start = [], sekarang = new Date()) {
  const posisi = [];
  const pernah = new Set();
  for (const { node, jalur } of semuaNode(pohon)) {
    if (node.anak.length === 0) continue;
    if (awalan(jalur, start || [])) continue;
    if (!node.anak[0]?.san) continue;
    if (pernah.has(node.fen)) continue;
    if (giliran(node.fen) !== warna) continue;
    pernah.add(node.fen);
    posisi.push({
      fen: node.fen,
      answer: node.anak[0].san,
      card: createEmptyCard(sekarang),
    });
  }
  return posisi;
}

/**
 * Sinkronkan deck lama dengan pohon terbaru (EC syncDeck).
 * @returns {{posisi: Array, ditambah: number, dihapus: number}}
 */
export function sinkronDeck(lama, pohon, warna, start = [], sekarang = new Date()) {
  const segar = bangunDeck(pohon, warna, start, sekarang);
  const peta = new Map((lama || []).map((p) => [p.fen, p]));
  let ditambah = 0;
  const hasil = segar.map((p) => {
    const lamaP = peta.get(p.fen);
    if (lamaP) return { ...lamaP, answer: p.answer };
    ditambah += 1;
    return p;
  });
  const fensSegar = new Set(segar.map((p) => p.fen));
  const dihapus = (lama || []).filter((p) => !fensSegar.has(p.fen)).length;
  return { posisi: hasil, ditambah, dihapus };
}

/** Status satu kartu (EC getPositionStatus). */
export function statusKartu(card, sekarang = new Date()) {
  if (!card || card.reps === 0) return "belum";
  return new Date(card.due) <= sekarang ? "jatuhTempo" : "dilatih";
}

/** Ringkasan deck (EC getStats): belum/jatuhTempo/dilatih + tinjauan terdekat. */
export function statistikDeck(posisi, sekarang = new Date()) {
  const statistik = { belum: 0, jatuhTempo: 0, dilatih: 0, berikutnya: null, total: (posisi || []).length };
  for (const p of posisi || []) {
    const status = statusKartu(p.card, sekarang);
    statistik[status] += 1;
    if (status === "dilatih") {
      const due = new Date(p.card.due);
      if (!statistik.berikutnya || due < statistik.berikutnya) statistik.berikutnya = due;
    }
  }
  return statistik;
}

/**
 * Indeks kartu berikutnya untuk tinjauan (EC getCardForReview): kartu pertama
 * ber-`due` ≤ sekarang (kartu belum dilihat ikut — due = saat dibuat).
 * @returns {number|null}
 */
export function indeksKartuTinjau(posisi, sekarang = new Date()) {
  const i = (posisi || []).findIndex((p) => new Date(p.card.due) <= sekarang);
  return i >= 0 ? i : null;
}

/** Nilai satu kartu (EC updateCardPerformance): hasil `fsrs.repeat` grade 1-4. */
export function perbaruiKartu(card, nilai, sekarang = new Date()) {
  const hasil = fsrsAktif.repeat(card, sekarang)[nilai];
  return { kartu: hasil.card, log: hasil.log };
}

/** Empat tinjauan berikutnya per grade (EC getNextReviewTimes). */
export function waktuTinjau(card, sekarang = new Date()) {
  const hasil = fsrsAktif.repeat(card, sekarang);
  return { 1: hasil[1].card.due, 2: hasil[2].card.due, 3: hasil[3].card.due, 4: hasil[4].card.due };
}

/** Label jarak waktu gaya EC formatReviewInterval: "< 1m", "10m", "3h", "5d", "2mo". */
export function formatInterval(due, sekarang = new Date()) {
  const selisihMs = new Date(due).getTime() - sekarang.getTime();
  const menit = Math.round(selisihMs / 60000);
  const jam = Math.round(selisihMs / 3600000);
  const hari = Math.round(selisihMs / 86400000);
  if (menit < 1) return "< 1m";
  if (menit < 60) return `${menit}m`;
  if (jam < 24) return `${jam}h`;
  if (hari < 30) return `${hari}d`;
  return `${Math.round(hari / 30)}mo`;
}
