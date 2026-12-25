/**
 * Tangkapan papan sebagai PNG — pengganti `dom-to-image` milik en-croissant
 * (`BoardControls.takeSnapshot`) tanpa menambah dependensi.
 *
 * Papan digambar ulang di kanvas dari FEN, tema papan, set bidak, dan panah
 * yang sedang tampil, lalu diunduh sebagai berkas. Semua warna diambil dari
 * token/tema papan proyek; tidak ada palet baru di sini.
 */
import { urlBidak } from "../../../components/chess/index.js";
import { boardThemes } from "../../../modul/sesi/preferensi.js";

const FILE = ["a", "b", "c", "d", "e", "f", "g", "h"];
const UKURAN_BAKU = 720;

/** FEN → peta petak → kode bidak ("P"/"p"). */
export function petaBidakFen(fen) {
  const peta = {};
  const [posisi] = String(fen ?? "").split(" ");
  const baris = String(posisi ?? "").split("/");
  if (baris.length !== 8) return peta;
  baris.forEach((teks, indeksBaris) => {
    let kolom = 0;
    for (const karakter of teks) {
      if (/[1-8]/.test(karakter)) {
        kolom += Number(karakter);
        continue;
      }
      peta[FILE[kolom] + (8 - indeksBaris)] = karakter;
      kolom += 1;
    }
  });
  return peta;
}

/** Petak → kolom/baris tampilan (0–7) sesuai orientasi. */
export function petakKeKotak(petak, orientasi = "w") {
  const kolom = FILE.indexOf(petak[0]);
  const baris = Number(petak[1]);
  if (kolom < 0 || !Number.isFinite(baris)) return null;
  return {
    kolom: orientasi === "w" ? kolom : 7 - kolom,
    baris: orientasi === "w" ? 8 - baris : baris - 1,
  };
}

function muatGambar(url) {
  return new Promise((selesai) => {
    if (typeof Image === "undefined" || !url) {
      selesai(null);
      return;
    }
    const gambar = new Image();
    gambar.onload = () => selesai(gambar);
    gambar.onerror = () => selesai(null);
    gambar.src = url;
  });
}

/** Warna panah dari token CSS; kosong bila token tidak terbaca. */
function warnaPanah() {
  const gaya = globalThis.getComputedStyle?.(document.documentElement);
  return gaya?.getPropertyValue("--bestArrow")?.trim() || "";
}

function gambarPanah(konteks, dari, ke, kotak, warna) {
  const a = dari;
  const b = ke;
  const sudut = Math.atan2(b.y - a.y, b.x - a.x);
  const kepala = kotak * 0.3;
  konteks.strokeStyle = warna;
  konteks.fillStyle = warna;
  konteks.lineWidth = kotak * 0.13;
  konteks.lineCap = "round";
  konteks.beginPath();
  konteks.moveTo(a.x, a.y);
  konteks.lineTo(b.x, b.y);
  konteks.stroke();
  konteks.beginPath();
  konteks.moveTo(b.x, b.y);
  konteks.lineTo(b.x - Math.cos(sudut - 0.5) * kepala, b.y - Math.sin(sudut - 0.5) * kepala);
  konteks.lineTo(b.x - Math.cos(sudut + 0.5) * kepala, b.y - Math.sin(sudut + 0.5) * kepala);
  konteks.closePath();
  konteks.fill();
}

/**
 * Gambar papan ke kanvas. Mengembalikan elemen kanvas; pemanggil yang
 * mengunduhnya (lihat `unduhKanvas`).
 */
export async function gambarPapan({
  fen,
  orientasi = "w",
  tema = 0,
  setBidak = "cburnett",
  palet = null,
  panah = [],
  ukuran = UKURAN_BAKU,
}) {
  if (typeof document === "undefined" || typeof document.createElement !== "function") {
    throw new Error("Kanvas tidak tersedia di lingkungan ini.");
  }
  const kanvas = document.createElement("canvas");
  kanvas.width = ukuran;
  kanvas.height = ukuran;
  const konteks = kanvas.getContext("2d");
  if (!konteks) throw new Error("Kanvas tidak tersedia di lingkungan ini.");

  const pilihan = palet ?? boardThemes[tema] ?? boardThemes[0];
  const kotak = ukuran / 8;
  const peta = petaBidakFen(fen);
  const daftarPetak = Object.keys(peta);
  const bidak = await Promise.all(daftarPetak.map((petak) => muatGambar(urlBidak(setBidak, peta[petak]))));

  for (let baris = 0; baris < 8; baris += 1) {
    for (let kolom = 0; kolom < 8; kolom += 1) {
      konteks.fillStyle = (baris + kolom) % 2 === 0 ? pilihan.white : pilihan.black;
      konteks.fillRect(kolom * kotak, baris * kotak, kotak, kotak);
    }
  }

  daftarPetak.forEach((petak, indeks) => {
    const posisi = petakKeKotak(petak, orientasi);
    const gambar = bidak[indeks];
    if (!posisi || !gambar) return;
    const sisi = kotak * 0.88;
    konteks.drawImage(
      gambar,
      posisi.kolom * kotak + (kotak - sisi) / 2,
      posisi.baris * kotak + (kotak - sisi) / 2,
      sisi,
      sisi,
    );
  });

  const warna = panah.length > 0 ? warnaPanah() : "";
  if (warna) {
    for (const langkah of panah) {
      const asal = petakKeKotak(langkah.from, orientasi);
      const tujuan = petakKeKotak(langkah.to, orientasi);
      if (!asal || !tujuan) continue;
      gambarPanah(
        konteks,
        { x: (asal.kolom + 0.5) * kotak, y: (asal.baris + 0.5) * kotak },
        { x: (tujuan.kolom + 0.5) * kotak, y: (tujuan.baris + 0.5) * kotak },
        kotak,
        warna,
      );
    }
  }
  return kanvas;
}

/** Dispatch a browser download and always release the temporary object URL.
 * Success means dispatch succeeded, not that the user saved the file to disk.
 */
function unduhBlob(blob, nama) {
  if (typeof document === "undefined" || typeof globalThis.URL?.createObjectURL !== "function") return false;
  let url;
  try {
    url = URL.createObjectURL(blob);
    const tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = nama;
    tautan.click();
    return true;
  } catch { return false; }
  finally { if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

/** Await asynchronous PNG encoding; a null blob must not report success. */
export async function unduhKanvas(kanvas, nama = "papan-analisis.png") {
  if (typeof kanvas?.toBlob !== "function") return false;
  return new Promise((resolve) => {
    try { kanvas.toBlob((blob) => resolve(blob ? unduhBlob(blob, nama) : false), "image/png"); }
    catch { resolve(false); }
  });
}

export function unduhTeks(isi, nama, tipe = "application/x-chess-pgn") {
  try { return unduhBlob(new Blob([isi], { type: tipe }), nama); }
  catch { return false; }
}
