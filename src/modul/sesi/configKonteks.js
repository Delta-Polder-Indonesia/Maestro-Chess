import { createContext } from "react";

/** Preferensi permainan yang tidak memiliki kontrol di layar Pengaturan native. */
export const BANTUAN_BAWAAN = { eval: false, threats: false, suggest: false, feedback: true, engine: false };
export const KEDALAMAN_BANTUAN_BAWAAN = 14;
export const HAPTIK_BAWAAN = true;

/** Nilai lama/tidak dikenal tidak boleh menimpa bawaan atau memasukkan kunci baru. */
export function bantuanTersimpan(mentah) {
  try {
    const nilai = JSON.parse(mentah);
    if (!nilai || typeof nilai !== "object" || Array.isArray(nilai)) return BANTUAN_BAWAAN;
    return Object.fromEntries(Object.entries(BANTUAN_BAWAAN).map(([kunci, bawaan]) => [kunci, typeof nilai[kunci] === "boolean" ? nilai[kunci] : bawaan]));
  } catch {
    return BANTUAN_BAWAAN;
  }
}

// Palet warna aksen (adopsi En Croissant ColorControl: kisi swatch). "hijau"
// adalah aksen Maestro semula — nilai hex-nya persis variabel CSS lama sehingga
// bawaan tidak mengubah tampilan. Provider menulis pasangan ini ke
// --backgroundBoxBoxHighlighted/--backgroundBoxBoxHighlightedHover saat aktif.
export const DAFTAR_AKSEN = [
  { id: "hijau", dasar: "#81b64c", hover: "#8bc550" },
  { id: "biru", dasar: "#3b82f6", hover: "#60a5fa" },
  { id: "merah", dasar: "#ef4444", hover: "#f87171" },
  { id: "jingga", dasar: "#f97316", hover: "#fb923c" },
  { id: "kuning", dasar: "#eab308", hover: "#facc15" },
  { id: "toska", dasar: "#14b8a6", hover: "#2dd4bf" },
  { id: "ungu", dasar: "#8b5cf6", hover: "#a78bfa" },
  { id: "merahMuda", dasar: "#ec4899", hover: "#f472b6" },
];

// Koleksi suara yang tersedia (adopsi En Croissant SoundSelect). "standard"
// memakai berkas public/sounds/standard/*.mp3; "klasik" memakai set Maestro
// lama di public/sounds/klasik/*.mp3; koleksi lain memakai berkas
// Move/Capture/Check(/Castles) di public/sounds/<koleksi>/. Daftar ini
// adalah sumber tunggal untuk validasi preferensi dan pilihan UI; lib/suara.js
// menjaga daftar asetnya sendiri dan keduanya dikunci sejajar oleh tes.
export const DAFTAR_KOLEKSI_SUARA = ["standard", "klasik", "futuristic", "lisp", "nes", "piano", "robot", "sfx", "woodland"];

export const defaultUsedRatings = {
  brilliant: true,
  great: true,
  best: true,
  critical: true,
  excellent: true,
  good: true,
  book: true,
  inaccuracy: true,
  mistake: true,
  miss: true,
  blunder: true,
  forced: true
};

export const ConfigContext = createContext({
  openedMenu: [null, () => {
  }],
  boardTheme: [0, () => {
  }],
  pieceSet: ["cburnett", () => {
  }],
  usedRatings: [defaultUsedRatings, () => {
  }],
  highlightByRating: [true, () => {
  }],
  showArrows: [true, () => {
  }],
  // Tampilan Papan Analisis; bawaan mempertahankan bilah evaluasi dan garis engine.
  showMoveBadge: [true, () => {}],
  showEvaluationBar: [true, () => {
  }],
  showEngineLine: [true, () => {
  }],
  arrowAfterMove: [true, () => {
  }],
  showLegalMoves: [true, () => {
  }],
  animateMoves: [true, () => {
  }],
  boardSounds: [true, () => {
  }],
  // Bantuan dan kedalaman permainan Variants; kontrol bantuan tetap di layar permainan.
  assist: [BANTUAN_BAWAAN, () => {}],
  reviewDepth: [KEDALAMAN_BANTUAN_BAWAAN, () => {}],
  haptics: [HAPTIK_BAWAAN, () => {}],
  // Preferensi papan adopsi En Croissant (Tier 1). Bawaan mempertahankan
  // tampilan/perilaku Maestro saat ini: koordinat tepi, sorot langkah aktif,
  // promosi manual, dan klik kiri menghapus panah.
  coordinates: ["edge", () => {
  }],
  // `auto` mempertahankan orientasi khusus setiap mode; w/b adalah override
  // visual global yang diatur melalui layar Pengaturan yang sama.
  boardOrientation: ["auto", () => {
  }],
  moveHighlight: [true, () => {
  }],
  autoPromote: [false, () => {
  }],
  eraseArrowsOnClick: [true, () => {
  }],
  // Tier 2 adopsi En Croissant — sumber tunggal preferensi papan ("1 pintu").
  // Bawaan mempertahankan perilaku kini: volume penuh, animasi normal,
  // material tampil semua, notasi huruf (SAN).
  volume: [100, () => {
  }],
  animationSpeed: ["normal", () => {
  }],
  materialDisplay: ["all", () => {
  }],
  moveNotation: ["letters", () => {
  }],
  // Papan analisis: "Panah Berantai" dan "Move Feedback" tersimpan global.
  // panahBerantai = panah jalur engine terbaik pada ply 0, 2, 4 bila bidak
  // yang sama bergerak lagi. Move Feedback = paket bantuan PeshkaChess (chip
  // eval petak tujuan, tabel langkah legal, tooltip, dan panah balasan).
  // Bawaan: panah berantai mati, Move Feedback menyala. Move Feedback diatur
  // lewat Pengaturan → Langkah; Panah Berantai dan sakelar panah lain lewat
  // Pengaturan → Panah. Semuanya tersimpan.
  panahBerantai: [false, () => {
  }],
  tujuanBidak: [true, () => {
  }],
  // Panah balasan lawan saat hover petak tujuan langkah sah / baris tabel
  // engine (gaya answerpv PeshkaChess). Bawaan menyala — perilaku sekarang.
  panahBalasan: [true, () => {
  }],
  // Tier 3 adopsi En Croissant. Bawaan mempertahankan perilaku Maestro:
  // pratinjau hover & gulir langkah belum ada sebelumnya sehingga opt-in
  // (EC menyalakannya), koleksi suara standar, font 100%, aksen hijau asli.
  previewBoardOnHover: [false, () => {
  }],
  boardScroll: [false, () => {
  }],
  soundCollection: ["standard", () => {
  }],
  fontSize: [100, () => {
  }],
  accentColor: ["hijau", () => {
  }],
  // Tema antarmuka (adopsi En Croissant ThemeButton: auto/light/dark). Bawaan
  // "dark" mempertahankan tampilan Maestro semula; "auto" mengikuti sistem.
  theme: ["dark", () => {
  }],
  // Format skor evaluasi (adopsi En Croissant ScoreBubble: klik skor berganti
  // centipawn ↔ WDL). Bawaan "cp" mempertahankan tampilan Maestro semula.
  evalDisplay: ["cp", () => {
  }],
  // Tablebase online Lichess untuk endgame ≤7 bidak (adopsi En Croissant
  // TablebaseInfo). Bawaan mati: opt-in karena mengirim FEN ke server lichess.
  tablebase: [false, () => {
  }],
  boardMenuSettingsRef: { current: null }
});
