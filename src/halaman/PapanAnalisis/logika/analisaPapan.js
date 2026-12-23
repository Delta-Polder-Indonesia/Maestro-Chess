/**
 * Analisa posisi untuk Papan Analisis.
 *
 * Memakai satu worker engine bersama dari `<MesinProvider>` (lihat
 * `konteks/mesin.jsx` di halaman Analisa) — tidak membuat worker kedua, karena
 * tiap worker memuat WASM Stockfish sendiri. Bentuk yang diadopsi dari
 * en-croissant: skor selalu dinormalkan ke sudut pandang PUTIH, PV engine
 * ditampilkan sebagai SAN, dan beberapa baris MultiPV ditampilkan sekaligus.
 *
 * Batas pencarian mengikuti opsi engine global (`mode`/`movetime`/`nodes`);
 * mode "kedalaman" memakai nilai dari pengaturan Engine. Pencarian dibatasi (bukan `go infinite`) supaya papan tetap responsif
 * dan hasilnya punya titik selesai yang jelas.
 *
 * Semua fungsi di bawah murni kecuali hook; tidak ada yang menyentuh layout.
 */
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { nilaiLencanaLangkah } from "./lencanaLangkah.js";
import { evaluasiTerminalJalur } from "./peraturan.js";
import { cariNamaPembukaan } from "../../../modul/analisis/buku.js";
import { KonteksMesin } from "../../../modul/sesi/mesin.js";

/** Jumlah baris MultiPV bawaan (sama dengan tampilan awal panel). */
export const GARIS_BAKU = 3;

const KEADAAN_AWAL = { baris: [], kedalaman: 0, statistik: null, fenStatistik: null, menghitung: false, galat: "", evaluasi: null, evaluasiTerakhir: null };

/** Giliran dari FEN: "w" atau "b". */
function giliranDariFen(fen) {
  return String(fen ?? "").split(" ")[1] === "b" ? "b" : "w";
}

/**
 * Batas `go` dari opsi engine global. Mode "waktu"/"node" memakai nilai
 * pengguna; selain itu memakai kedalaman yang dipilih di nav Engine.
 */
export function batasPencarian({ mode, movetime, nodes, kedalaman } = {}) {
  // `kedalaman: null` eksplisit supaya `EngineCatur.cari` tidak memakai
  // kedalaman bawaannya saat batasnya waktu/node.
  if (mode === "waktu") return { kedalaman: null, movetime };
  if (mode === "node") return { kedalaman: null, nodes };
  return { kedalaman };
}

/**
 * Skor UCI (relatif pihak yang bergilir) → teks perspektif Putih.
 * cp: "+0.34" / "-1.20"; mate: "M5" / "-M3" (M = Putih memberi mat).
 */
export function skorPutih({ cp, mate } = {}, giliran) {
  const tanda = giliran === "b" ? -1 : 1;
  if (mate !== null && mate !== undefined && mate !== "") {
    const nilai = Number(mate);
    if (Number.isFinite(nilai)) {
      const putaran = Math.trunc(nilai) * tanda;
      if (putaran === 0) return "#";
      return `${putaran > 0 ? "" : "-"}M${Math.abs(putaran)}`;
    }
  }
  if (cp === null || cp === undefined || cp === "") return "";
  const nilai = Number(cp);
  if (!Number.isFinite(nilai)) return "";
  const pawn = (nilai * tanda) / 100;
  return `${pawn > 0 ? "+" : ""}${pawn.toFixed(2)}`;
}

/**
 * Skor mentah UCI → `[tipe, nilai]` relatif pihak yang bergilir, bentuk yang
 * dipakai komponen bilah evaluasi Report Analisa (`Evaluation.jsx`).
 */
export function evaluasiMentah(info) {
  const { cp, mate } = info ?? {};
  const adaMate = mate !== null && mate !== undefined && mate !== "";
  if (adaMate) {
    const nilai = Number(mate);
    if (Number.isFinite(nilai)) return ["mate", String(nilai)];
  }
  if (cp === null || cp === undefined || cp === "") return null;
  const nilai = Number(cp);
  return Number.isFinite(nilai) ? ["cp", String(nilai)] : null;
}

function evaluasiPosisi(info, fen) {
  if (info?.adaBatas) return null;
  const advantage = evaluasiMentah(info);
  return advantage ? { advantage, whiteMoving: giliranDariFen(fen) === "w", fen } : null;
}

/** Jumlah panah maksimum untuk satu jalur (sama dengan en-croissant). */
export const PANAH_MAKS = 3;

/**
 * Panah balasan lawan dari satu baris MultiPV (PV[1]) — padanan visual
 * "answerpv" PeshkaChess saat papan menyorot langkah kandidat. Langkah itu
 * sendiri sudah ditampilkan oleh panah jalur terbaik; yang digambarkan
 * di sini hanya balasan lawan yang diantisipasi engine.
 */
export function panahBalasan(baris) {
  const pv = Array.isArray(baris?.pv) ? baris.pv : [];
  const uci = typeof pv[1] === "string" ? pv[1] : "";
  if (uci.length < 4) return null;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4) };
}

/**
 * PV UCI → panah papan. Tanpa `berantai` hanya langkah terbaik (indeks 0).
 * Dengan `berantai`, langkah milik pihak yang sama (0, 2, 4 …) disambung
 * menjadi beberapa panah, maksimum tiga — perilaku "Consecutive Arrows"
 * en-croissant.
 */
export function panahPv(pv, berantai = false) {
  if (!Array.isArray(pv) || pv.length === 0) return [];
  const hasil = [];
  let petakSebelumnya = null; // tujuan panah terakhir yang digambar (gaya En Croissant)
  for (let i = 0; i < pv.length && hasil.length < PANAH_MAKS; i += 2) {
    if (i >= 5) break; // maksimal tiga panah: ply 0, 2, 4 (gaya En Croissant)
    const uci = String(pv[i] ?? "");
    if (uci.length < 4) break;
    const dari = uci.slice(0, 2);
    const tujuan = uci.slice(2, 4);
    // Berantai hanya berlaku bila bidak yang sama bergerak lagi dari petak
    // tujuan panah sebelumnya — selain itu rantai berhenti (gaya En Croissant
    // "Consecutive Arrows": best line yang melibatkan bidak yang sama
    // bergerak beberapa kali).
    if (i > 0 && dari !== petakSebelumnya) break;
    hasil.push({ from: dari, to: tujuan });
    petakSebelumnya = tujuan;
    if (!berantai) break;
  }
  return hasil;
}

/** Deret langkah UCI dari engine → SAN, dimainkan dari FEN posisi sekarang. */
export function pvKeSan(fen, pv) {
  const hasil = [];
  if (!Array.isArray(pv) || pv.length === 0) return hasil;
  let game;
  try {
    game = new Chess(fen);
  } catch {
    return hasil;
  }
  for (const uci of pv) {
    const teks = String(uci ?? "");
    if (teks.length < 4) break;
    try {
      const langkah = game.move({
        from: teks.slice(0, 2),
        to: teks.slice(2, 4),
        promotion: teks.length > 4 ? teks[4] : undefined,
      });
      if (!langkah) break;
      hasil.push(langkah.san);
    } catch {
      break;
    }
  }
  return hasil;
}

/** SAN berderet → teks bernomor langkah ("1. e4 e5 2. Nf3"). */
export function teksPv(fen, daftarSan) {
  const bagian = String(fen ?? "").split(" ");
  let nomor = Number(bagian[5]);
  if (!Number.isFinite(nomor) || nomor < 1) nomor = 1;
  let putih = giliranDariFen(fen) === "w";
  let teks = "";
  for (const san of daftarSan ?? []) {
    if (putih) teks += `${nomor}. `;
    else if (!teks) teks += `${nomor}... `;
    teks += `${san} `;
    if (!putih) nomor += 1;
    putih = !putih;
  }
  return teks.trim();
}

/**
 * Nilai cp yang setara untuk membandingkan baris (mate disarankan sebagai
 * sentinel besar; jarak mate makin kecil makin baik).
 */
export function nilaiCpBaris({ cp, mate } = {}) {
  const adaMate = mate !== null && mate !== undefined && mate !== "";
  if (adaMate) {
    const n = Number(mate);
    if (Number.isFinite(n) && n !== 0) {
      return Math.sign(n) * (10000 - Math.min(999, Math.abs(Math.trunc(n))));
    }
  }
  const n = Number(cp);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Mutu baris dibanding baris terbaik (gaya PeshkaChess): selisih evaluasi
 * dalam pion — ≤ 1 pion = "ok", ≤ 3 pion = "mi", selebihnya = "bl".
 * Dibandingkan dari sudut pandang pihak yang sama (baris satu posisi
 * selalu sepihak), jadi cp bertanda langsung bisa dipakai.
 */
export function kualitasBaris(nilaiBaris, nilaiTerbaik) {
  const lost = Math.abs(nilaiTerbaik - nilaiBaris);
  if (lost <= 100) return "ok";
  if (lost <= 300) return "mi";
  return "bl";
}

/**
 * Daftar PV engine → baris siap tampil (skor Putih + SAN bernomor).
 * MultiPV 1 tidak mengisi `daftarPv` (null); barisnya diambil dari `info`.
 * Kolom `langkah`/`balasan` mengikuti tabel PeshkaChess: langkah = SAN PV[0],
 * balasan = SAN PV[1] (respon lawan yang diantisipasi engine).
 */
export function susunBaris(fen, daftarPv, info) {
  const giliran = giliranDariFen(fen);
  const sumber =
    Array.isArray(daftarPv) && daftarPv.length > 0
      ? daftarPv
      : info
        ? [{ peringkat: 1, cp: info.cp, mate: info.mate, pv: info.pv, adaBatas: info.adaBatas }]
        : [];
  const kedalaman = Number(info?.kedalaman) || 0;
  return sumber
    .filter((baris) => Array.isArray(baris?.pv) && baris.pv.length > 0)
    .map((baris) => {
      const san = pvKeSan(fen, baris.pv);
      return {
        peringkat: baris.peringkat ?? 1,
        skor: skorPutih(baris, giliran),
        evaluasi: baris.adaBatas ? null : evaluasiMentah(baris),
        pv: [...baris.pv],
        teks: teksPv(fen, san),
        langkah: san[0] ?? "",
        balasan: san[1] ?? "",
        kedalaman,
        nilaiCp: nilaiCpBaris(baris),
      };
    })
    .sort((a, b) => a.peringkat - b.peringkat);
}

/** Pembatalan/penggantian pencarian bukan galat yang perlu ditampilkan. */
function galatDiabaikan(galat) {
  const pesan = String(galat?.kunci ?? galat?.message ?? galat ?? "");
  return /dibatalkan|digantikan|dihentikan|aborterror/i.test(pesan);
}

/**
 * Analisa posisi aktif. `aktif` diisi `true` hanya saat engine benar-benar
 * siap, sehingga mematikan engine menghentikan pencarian dan membersihkan
 * baris. Pencarian lama selalu dibatalkan sebelum yang baru dimulai.
 */
export function useAnalisaPapan({ fen, aktif, multiPv = GARIS_BAKU, kedalaman, kunciPengaturan, konteksPenilaian }) {
  const mesin = useContext(KonteksMesin);
  // Nilai context dibuat ulang tiap render provider; simpan di ref supaya efek
  // tidak memicu pencarian berulang hanya karena induknya render ulang.
  const mesinRef = useRef(mesin);
  mesinRef.current = mesin;
  const urutan = useRef(0);
  const cachePenilaian = useRef({ kunci: null, data: new Map() });
  const [keadaan, setKeadaan] = useState(KEADAAN_AWAL);

  const idEngine = mesin?.idEngine ?? "";
  const status = mesin?.status ?? "mati";
  const mode = mesin?.opsi?.mode ?? "";
  const movetime = mesin?.opsi?.movetime ?? null;
  const nodes = mesin?.opsi?.nodes ?? null;

  const identitas = useMemo(() => ({ aktif, fen, multiPv, idEngine, status, mode, movetime, nodes, kedalaman, kunciPengaturan, konteksPenilaian }), [aktif, fen, multiPv, idEngine, status, mode, movetime, nodes, kedalaman, kunciPengaturan, konteksPenilaian]);
  const identitasRef = useRef(identitas);
  identitasRef.current = identitas;
  useEffect(() => {
    const nomor = urutan.current + 1;
    urutan.current = nomor;
    const tulis = (nilai) => setKeadaan((lama) => {
      if (identitasRef.current !== identitas || urutan.current !== nomor) return lama;
      const berikut = typeof nilai === "function" ? nilai(lama) : nilai;
      return { ...berikut, identitas, evaluasiTerakhir: berikut.evaluasiTerakhir ?? lama.evaluasiTerakhir ?? null };
    });
    const saatIni = mesinRef.current;
    if (!aktif || !saatIni || !fen) {
      tulis({ ...KEADAAN_AWAL });
      return undefined;
    }
    const engine = saatIni.ambilMesin?.()?.engine;
    if (!engine) {
      tulis({ ...KEADAAN_AWAL });
      return undefined;
    }

    tulis({ ...KEADAAN_AWAL, menghitung: true });
    let hidup = true;
    let mulai = false;
    const batas = batasPencarian({ mode, movetime, nodes, kedalaman });
    const kunciCache = JSON.stringify([idEngine, mode, movetime, nodes, kedalaman, multiPv, kunciPengaturan]);
    if (cachePenilaian.current.kunci !== kunciCache) cachePenilaian.current = { kunci: kunciCache, data: new Map() };
    const cache = cachePenilaian.current.data;
    const masihAktif = () => hidup && urutan.current === nomor && identitasRef.current === identitas;
    const jumlahPv = konteksPenilaian ? Math.max(2, multiPv) : multiPv;
    const evaluasiHasil = (hasil) => ({ ...hasil?.info, bestUci: hasil?.uci ?? hasil?.info?.pv?.[0], kandidat: hasil?.daftarPv ?? [] });
    // Jeda kecil meredam pencarian beruntun saat pengguna menekan panah cepat.
    const timer = setTimeout(() => {
      if (!masihAktif()) return;
      mulai = true;
      Promise.resolve().then(() => {
        if (!masihAktif()) return null;
        return engine.cari({
          fen, multiPv: jumlahPv, ...batas, statistikInfo: true,
          padaInfo: (info) => {
            if (!masihAktif()) return;
            const evaluasi = evaluasiPosisi(info, fen);
            tulis((sebelum) => ({ ...sebelum, statistik: info, fenStatistik: fen, kunciPengaturan, ...(evaluasi ? { evaluasi, evaluasiTerakhir: evaluasi } : {}) }));
          },
        });
      })
        .then(async (hasil) => {
          mulai = false;
          if (!masihAktif()) return;
          const baris = susunBaris(fen, hasil?.daftarPv, hasil?.info).slice(0, multiPv);
          const evaluasi = evaluasiPosisi(hasil?.info, fen);
          const terbaik = baris[0]?.evaluasi;
          const skor = terbaik ? { advantage: terbaik, whiteMoving: giliranDariFen(fen) === "w", fen } : evaluasi;
          tulis((sebelum) => ({
            ...sebelum,
            baris,
            kedalaman: hasil?.info?.kedalaman ?? 0,
            statistik: hasil?.info ?? null,
            fenStatistik: fen,
            kunciPengaturan,
            menghitung: false,
            galat: "",
            ...(skor ? { evaluasi: skor, evaluasiTerakhir: skor } : {}),
          }));
          try {
            if (!konteksPenilaian) return;
            if (cache.size >= 512) cache.delete(cache.keys().next().value);
            cache.set(fen, evaluasiHasil(hasil));
            const { riwayat, indeks } = konteksPenilaian;
            if (indeks < 1) return;
            const terminal = evaluasiTerminalJalur(riwayat.slice(0, indeks + 1));
            const openings = typeof window === "undefined" ? undefined : await cariNamaPembukaan();
            if (!masihAktif()) return;
            const ratingLangkah = await nilaiLencanaLangkah(riwayat, indeks, [], null, openings, {
              cache, terminal, masihAktif,
              cari: async (posisi) => {
                mulai = true;
                try {
                  const data = await engine.cari({ fen: posisi, multiPv: jumlahPv, ...batas, statistikInfo: true });
                  return evaluasiHasil(data);
                } finally {
                  mulai = false;
                }
              },
            });
            if (masihAktif()) tulis((sebelum) => ({ ...sebelum, ratingLangkah }));
          } catch (error) {
            if (masihAktif() && !galatDiabaikan(error)) {
              tulis((sebelum) => ({ ...sebelum, ratingLangkah: null, galat: String(error?.message ?? error) }));
            }
          } finally {
            mulai = false;
          }
        })
        .catch((galat) => {
          mulai = false;
          if (!masihAktif()) return;
          tulis((sebelum) => ({
            ...sebelum,
            baris: [],
            kedalaman: 0,
            statistik: null,
            fenStatistik: null,
            menghitung: false,
            galat: galatDiabaikan(galat) ? "" : String(galat?.message ?? galat),
          }));
        });
    }, 150);

    return () => {
      hidup = false;
      clearTimeout(timer);
      // Hanya hentikan pencarian yang memang dimulai di sini; jangan membatalkan
      // pekerjaan lain (mis. Report) yang memakai worker yang sama.
      if (mulai && urutan.current === nomor) engine.setop();
    };
  }, [aktif, fen, multiPv, idEngine, status, mode, movetime, nodes, kedalaman, kunciPengaturan, konteksPenilaian, identitas]);

  const terakhir = keadaan.evaluasiTerakhir ?? null;
  if (!aktif) return { ...KEADAAN_AWAL, evaluasiTerakhir: terakhir };
  return keadaan.identitas === identitas ? keadaan : { ...KEADAAN_AWAL, menghitung: true, evaluasiTerakhir: terakhir };
}
