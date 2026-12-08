import { Chess, validateFen } from "chess.js";
import { gridKePetak } from "../../../modul/papan/index.js";

export const FEN_KOSONG = "8/8/8/8/8/8/8/8 w - - 0 1";
const FILES = "abcdefgh";

// Draft dapat tidak memiliki raja; validasi sintaks dipisahkan dari validasi
// posisi yang akan diserahkan ke chess.js dan engine.
export function bacaDraft(fen) {
  const bagian = String(fen).trim().split(/\s+/);
  if (bagian.length !== 6) return null;
  const [papan, giliran, rokade, ep, setengah, penuh] = bagian;
  const baris = papan.split("/");
  if (baris.length !== 8 || !/^[wb]$/.test(giliran) || !/^(?:-|K?Q?k?q?)$/.test(rokade) || !rokade || !/^(?:-|[a-h][36])$/.test(ep) || !/^\d+$/.test(setengah) || !/^[1-9]\d*$/.test(penuh)) return null;
  const petak = {};
  for (let y = 0; y < 8; y++) {
    let x = 0;
    for (const c of baris[y]) {
      if (/[1-8]/.test(c)) x += Number(c);
      else if (/[prnbqkPRNBQK]/.test(c) && x < 8) petak[gridKePetak(x++, y, "w")] = c;
      else return null;
    }
    if (x !== 8) return null;
  }
  return { petak, giliran, rokade, ep, setengah, penuh };
}

export function fenDraft(draft) {
  const baris = [];
  for (let y = 8; y >= 1; y--) {
    let hasil = "", kosong = 0;
    for (const x of FILES) {
      const bidak = draft.petak[`${x}${y}`];
      if (!bidak) kosong++;
      else { if (kosong) hasil += kosong; kosong = 0; hasil += bidak; }
    }
    if (kosong) hasil += kosong;
    baris.push(hasil);
  }
  return `${baris.join("/")} ${draft.giliran} ${draft.rokade || "-"} ${draft.ep} ${draft.setengah} ${draft.penuh}`;
}

export function ubahPetak(draft, dari, ke, bidak) {
  const petak = { ...draft.petak };
  const isi = bidak ?? petak[dari];
  if (dari) delete petak[dari];
  if (ke && isi) petak[ke] = isi;
  // Hak rokade yang kehilangan raja/benteng tidak dapat dipertahankan.
  const syarat = { K: petak.e1 === "K" && petak.h1 === "R", Q: petak.e1 === "K" && petak.a1 === "R", k: petak.e8 === "k" && petak.h8 === "r", q: petak.e8 === "k" && petak.a8 === "r" };
  const rokade = [...draft.rokade].filter((r) => syarat[r]).join("") || "-";
  return { ...draft, petak, rokade, ep: "-" };
}

export function fenValid(fen) {
  fen = String(fen).trim().replace(/\s+/g, " ");
  const draft = bacaDraft(fen);
  if (!draft || !validateFen(fen).ok) return false;
  const { petak, rokade, giliran, ep } = draft;
  for (const putih of [true, false]) {
    const semua = Object.values(petak).filter((p) => (p === p.toUpperCase()) === putih);
    const count = (p) => semua.filter((v) => v.toLowerCase() === p).length;
    const promosi = Math.max(0, count("q") - 1) + Math.max(0, count("r") - 2) + Math.max(0, count("b") - 2) + Math.max(0, count("n") - 2);
    if (semua.length > 16 || count("p") > 8 || promosi > 8 - count("p")) return false;
  }
  const syarat = { K: petak.e1 === "K" && petak.h1 === "R", Q: petak.e1 === "K" && petak.a1 === "R", k: petak.e8 === "k" && petak.h8 === "r", q: petak.e8 === "k" && petak.a8 === "r" };
  if ([...rokade].some((r) => r !== "-" && !syarat[r])) return false;
  if (ep !== "-") {
    const file = ep[0];
    if (petak[ep] || (giliran === "w" ? ep[1] !== "6" || petak[`${file}5`] !== "p" || petak[`${file}7`] : ep[1] !== "3" || petak[`${file}4`] !== "P" || petak[`${file}2`])) return false;
  }
  try {
    // Pihak yang baru melangkah tidak boleh meninggalkan rajanya dalam skak.
    const lawan = new Chess(`${fen.split(" ")[0]} ${giliran === "w" ? "b" : "w"} - - 0 1`);
    return !lawan.isCheck();
  } catch { return false; }
}
