import { pekerjaan } from "./pekerjaan.js";

// Peta label terjemahan untuk setiap fitur. Dipakai saat render (label tab
// kerja maupun baris File Terbaru), bukan disimpan. Beranda bukan entri
// riwayat: setiap kembali ke File Terbaru akan membuka beranda itu sendiri.
export const KUNCI_FITUR = Object.freeze({
  bermain: "analisa.papan.kartu.report.judul",
  "main-catur": "analisa.papan.kartu.main.judul",
  "play-bots": "analisa.papan.kartu.playBots.judul",
  "papan-analisis": "analisa.papan.kartu.analisa.judul",
  akun: "analisa.nav.akun",
  database: "analisa.nav.database",
  engine: "analisa.nav.engine",
  impor: "analisa.papan.kartu.impor.judul",
  "teka-teki": "analisa.papan.kartu.tekaTeki.review.judul",
  "deteksi-engine": "analisa.nav.deteksiEngine",
  wawasan: "analisa.nav.wawasan",
  "kuis-catur": "analisa.papan.kartu.kuisCatur.judul",
  "turing-test": "analisa.papan.kartu.turingTest.judul",
  "hand-brain": "analisa.papan.kartu.handBrain.judul",
  "latihan-repertoar": "analisa.papan.kartu.repertoar.judul",
  variants: "analisa.papan.kartu.variants.judul",
  learn: "analisa.papan.kartu.learn.judul",
  pengaturan: "analisa.nav.pengaturan",
});

/*
 * Label tab untuk setiap mode Teka-Teki.
 *
 * Mode adalah identitas tab, bukan preferensi global: tab yang membuka mode
 * `rating` berjudul "Soal Rating", bukan "Teka-Teki". Peta ini dipakai bilah tab
 * dan pembaca sesi (untuk memvalidasi mode tersimpan), sehingga keduanya tidak
 * perlu mengimpor halaman fitur Teka-Teki — arah dependensi tetap modul → modul.
 */
export const KUNCI_MODE_TEKA_TEKI = Object.freeze({
  review: "analisa.papan.kartu.tekaTeki.review.judul",
  rating: "analisa.papan.kartu.tekaTeki.rating.judul",
  kilat: "analisa.papan.kartu.tekaTeki.kilat.judul",
  bertahan: "analisa.papan.kartu.tekaTeki.bertahan.judul",
  rentetan: "analisa.papan.kartu.tekaTeki.rentetan.judul",
  harian: "analisa.papan.kartu.tekaTeki.harian.judul",
  kesalahan: "analisa.papan.kartu.tekaTeki.kesalahan.judul",
});

/** Mode Teka-Teki bawaan untuk tab baru dan sesi lama tanpa mode tersimpan. */
export const MODE_TEKA_TEKI_BAWAAN = "review";

/** Apakah `mode` adalah mode Teka-Teki yang dikenal model tab? */
export const modeTekaTekiSah = (mode) => Object.hasOwn(KUNCI_MODE_TEKA_TEKI, mode);

/**
 * Kunci label tab untuk sebuah fitur Papan.
 *
 * Teka-Teki memakai label mode yang benar-benar dibuka tab itu, jadi dua tab
 * dengan mode berbeda tidak lagi berbagai satu judul "Teka-Teki". Mode yang
 * tidak dikenal kembali ke label fitur supaya tab tidak kehilangan namanya.
 */
export function kunciJudulTab(fitur, mode) {
  if (fitur === "teka-teki") return KUNCI_MODE_TEKA_TEKI[mode] ?? KUNCI_FITUR[fitur];
  return KUNCI_FITUR[fitur];
}

// Scope "File Terbaru": hanya fitur pada nav papan (beranda) yang dicatat dan
// ditampilkan — Report Analisa (bermain), Impor Permainan, Teka-Teki, Deteksi
// Engine, dan Wawasan. Menu bilah samping (Akun/Database/Engine/Pengaturan)
// sengaja tidak dicatat. Main Catur dicatat sebagai fitur, sedangkan partai selesai
// disimpan terpisah di koleksi permainan.
const FITUR_DICATAT = Object.freeze(["bermain", "main-catur", "play-bots", "impor", "teka-teki", "deteksi-engine", "wawasan", "kuis-catur", "latihan-repertoar", "hand-brain", "turing-test", "variants", "learn"]);

function targetSah(fitur, id) {
  return typeof id === "string" && (
    (fitur === "bermain" && id.startsWith("laporan:")) ||
    (fitur === "impor" && id.startsWith("draf:"))
  );
}

/** Catat kunjungan terakhir per fitur papan, dan per laporan/draf bila ada. */
export function catatFitur(fitur, targetId = null, store = pekerjaan, waktu = Date.now()) {
  if (!FITUR_DICATAT.includes(fitur)) return;
  const target = targetSah(fitur, targetId) ? targetId : null;
  const id = `fitur:${fitur}${target ? `:${target}` : ""}`;
  store.simpan({ id, jenis: "fitur", fitur, targetId: target, waktu });
}

/**
 * Riwayat fitur mencakup laporan/draf yang sudah disimpan versi sebelumnya,
 * tanpa menampilkan dua baris untuk kunjungan dan pekerjaan yang sama.
 */
export function daftarRiwayat(daftar) {
  const items = Array.isArray(daftar) ? daftar : [];
  const pekerjaanLama = items.filter((item) => ["laporan", "draf"].includes(item?.jenis));
  const perId = new Map(pekerjaanLama.map((item) => [item.id, item]));
  const fitur = items.filter((item) => item?.jenis === "fitur" && FITUR_DICATAT.includes(item.fitur) &&
    (!item.targetId || targetSah(item.fitur, item.targetId)));
  const terwakili = new Set(fitur.map((item) => item.targetId).filter(Boolean));
  const waktu = (item) => Number.isFinite(item.waktu) ? item.waktu : 0;
  const terbaruBertarget = new Map();
  for (const item of fitur) {
    if (!item.targetId) continue;
    terbaruBertarget.set(item.fitur, Math.max(terbaruBertarget.get(item.fitur) ?? 0, waktu(item)));
  }
  const entriFitur = fitur
    .filter((item) => item.targetId || waktu(item) > (terbaruBertarget.get(item.fitur) ?? 0) || !terbaruBertarget.has(item.fitur))
    .map((item) => ({ item, fitur: item.fitur, pekerjaan: perId.get(item.targetId) ?? null }));
  const entriLama = pekerjaanLama.filter((item) => !terwakili.has(item.id)).map((item) => ({
    item,
    fitur: item.jenis === "laporan" ? "bermain" : "impor",
    pekerjaan: item,
  }));
  return [...entriFitur, ...entriLama].sort((a, b) => waktu(b.item) - waktu(a.item));
}
