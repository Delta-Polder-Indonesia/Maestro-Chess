/**
 * Logika murni pohon berkas: penggabungan path, perataan, penyaringan,
 * dan penilaian partai. Tidak menyentuh IndexedDB, React, atau DOM —
 * semua pengujian berjalan langsung (node:test) tanpa DOM.
 *
 * Kesepakatan path (idempoten):
 * - Akar selalu "/".
 * - Folder: path tanpa ekstensi ("parent/nama"), induk = path induknya.
 * - Berkas: path selalu berakhiran ".pgn" ("parent/nama.pgn").
 * - `induk` selalu berupa path folder ("…/", "/") — pohon dibangun dari induk.
 */
import { parsePgnHeaders } from "../../../modul/analisis/wawasan.js";
import {
  hitungPlyPgn,
  pecahMultiPgn,
} from "../../../lib/pgnRingan.js";

/** Gabungkan induk + nama jadi path baru (akar "/" tidak digandakan). */
export function gabungPath(induk, nama) {
  const bersihInduk = induk === "/" ? "" : induk;
  const bersihNama = nama.replace(/^\/+|\/+$/g, "");
  return `${bersihInduk}/${bersihNama}`;
}

/** Nama tampilan dari path: potongan terakhir (dengan ekstensi .pgn). */
export function namaDariPath(path) {
  const bagian = path.split("/").filter(Boolean);
  return bagian.length ? bagian[bagian.length - 1] : "/";
}

/** Nama tanpa ekstensi .pgn (dipakai saat membuka/ubah berkas). */
export function namaTanpaEkstensi(nama) {
  return nama.replace(/\.pgn$/i, "");
}

/** Validasi nama folder/baris (En Croissant: tanpa "/" dan bukan kosong). */
export function validNamaFolder(nama) {
  return nama.trim().length > 0 && !nama.includes("/");
}

/** Apakah `path` berada di dalam (atau sama dengan) `kandidatInduk`? */
export function dalamInduk(path, kandidatInduk) {
  if (kandidatInduk === "/") return path.startsWith("/") && path !== "/";
  return path.startsWith(`${kandidatInduk}/`);
}

/**
 * Bentuk daftar entri (folder + berkas) jadi pohon tersusun.
 * Entri cacat yang induknya tak dikenal diperlakukan sebagai anak akar.
 *
 * @param {Array} entri entri mentah dari penyimpanan
 * @returns {{path: string, nama: string, jenis: "dir", lastModified: number,
 *   entriBerkas: object[], anak: Array}|Array} pohon berakar `"/"`,
 *   tiap node `dir` memuat anak folder (turunan) + entriBerkas miliknya.
 */
export function bangunPohon(entri) {
  const berkasPeta = new Map();
  const folderPeta = new Map();
  for (const entriSekarang of entri) {
    if (entriSekarang.jenis === "folder") {
      folderPeta.set(entriSekarang.path, entriSekarang);
    } else {
      berkasPeta.set(entriSekarang.path, entriSekarang);
    }
  }

  // Normalisasi: metadata wajib ada (baca lama bisa tanpa {type,tags}).
  for (const [path, entriBerkas] of berkasPeta) {
    if (!entriBerkas.metadata || typeof entriBerkas.metadata !== "object") {
      entriBerkas.metadata = { type: "other", tags: [] };
    }
    if (!Array.isArray(entriBerkas.metadata.tags)) entriBerkas.metadata.tags = [];
    entriBerkas.path = path;
  }

  const anakFolder = new Map();
  const anakBerkas = new Map();
  const indukValid = (induk) => folderPeta.has(induk) || induk === "/";
  for (const path of folderPeta.keys()) {
    const induk = indukDariPath(path);
    anakFolder.set(indukValid(induk) ? induk : "/", [
      ...(anakFolder.get(indukValid(induk) ? induk : "/") ?? []),
      path,
    ]);
  }
  for (const path of berkasPeta.keys()) {
    const induk = indukDariPath(path);
    anakBerkas.set(indukValid(induk) ? induk : "/", [
      ...(anakBerkas.get(indukValid(induk) ? induk : "/") ?? []),
      path,
    ]);
  }

  const bangunFolder = (path, nama) => {
    const folderSekarang = {
      path,
      nama,
      induk: indukDariPath(path),
      jenis: "folder",
      lastModified: folderPeta.get(path)?.lastModified ?? 0,
      anak: [],
      entriBerkas: [],
    };
    for (const anakPath of anakFolder.get(path) ?? []) {
      folderSekarang.anak.push(bangunFolder(anakPath, namaDariPath(anakPath)));
    }
    for (const anakPath of anakBerkas.get(path) ?? []) {
      folderSekarang.entriBerkas.push(berkasPeta.get(anakPath));
    }
    urutkanAnak(folderSekarang);
    return folderSekarang;
  };

  const akar = bangunFolder("/", "/");
  urutkanAnak(akar);
  return akar;
}

/** Induk dari sebuah path: potongan sebelum nama terakhir ("/" untuk akar). */
export function indukDariPath(path) {
  const tanpaSlash = path.replace(/\/+$/, "");
  const idx = tanpaSlash.lastIndexOf("/");
  if (idx <= 0) return "/";
  return tanpaSlash.slice(0, idx) || "/";
}

/** Folder dulu, lalu nama huruf besar-kecil acak (En Croissant sortFn). */
export function urutkanAnak(folder) {
  folder.anak.sort((a, b) => {
    if (a.jenis === b.jenis) return a.nama.localeCompare(b.nama, undefined, { sensitivity: "base" });
    return a.jenis === "folder" ? -1 : 1;
  });
  folder.entriBerkas.sort((a, b) => {
    const aNama = namaDariPath(a.path);
    const bNama = namaDariPath(b.path);
    return aNama.localeCompare(bNama, undefined, { sensitivity: "base" });
  });
  return folder;
}

/** Perataan pohon jadi daftar berurutan (folder dulu, rekursif). */
export function ratakanBerkas(root, level = 0) {
  if (!root) return [];
  const keluaran = [
    {
      path: root.path,
      nama: root.nama,
      induk: root.induk ?? indukDariPath(root.path),
      jenis: "folder",
      lastModified: root.lastModified ?? 0,
      level,
      anak: root.anak,
      entriBerkas: root.entriBerkas ?? [],
    },
  ];
  for (const folderAnak of root.anak) {
    keluaran.push(...ratakanBerkas(folderAnak, level + 1));
  }
  for (const berkas of root.entriBerkas) {
    keluaran.push({
      ...berkas,
      jenis: "file",
      level: level + 1,
      anak: undefined,
      entriBerkas: undefined,
    });
  }
  return keluaran;
}

/**
 * Pruning penyaringan: dipanggil saat kueri/filter aktif.
 * Subtree dipertahankan bila dirinya cocok atau mengandung yang cocok.
 * Berkas hanya bertahan bila tipe-nya cocok DAN (kueri kosong atau nama cocok).
 */
export function saringPohon(folder, { kueri = "", tipe = null } = {}) {
  const kata = kueri.trim().toLowerCase();
  const namaCocok = (nama) => nama.toLowerCase().includes(kata);
  const angsur = (node) => {
    if (node.jenis === "folder") {
      const anak = (node.anak ?? [])
        .map(angsur)
        .filter(Boolean);
      const anakBerkas = (node.entriBerkas ?? []).filter(
        (berkas) =>
          (tipe === null || berkas.metadata?.type === tipe) &&
          (kata === "" || namaCocok(namaDariPath(berkas.path))),
      );
      const dirKokoh = kata === "" || namaCocok(node.nama);
      if (anak.length === 0 && anakBerkas.length === 0 && !dirKokoh) return null;
      return {
        ...node,
        anak,
        entriBerkas: anakBerkas,
      };
    }
    if (tipe !== null && node.metadata?.type !== tipe) return null;
    if (kata !== "" && !namaCocok(namaDariPath(node.path))) return null;
    return node;
  };
  return angsur(folder);
}

/** Cari entri (folder atau berkas) berdasarkan path; null bila tak ada. */
export function cariEntri(root, path) {
  return ratakanBerkas(root).find((node) => node.path === path) ?? null;
}

/** Cari node folder dalam pohon (bukan lewat ratakan, langsung turun). */
export function cariFolder(root, path) {
  if (root.path === path) return root;
  for (const anak of root.anak) {
    const hasil = cariFolder(anak, path);
    if (hasil) return hasil;
  }
  return null;
}

/** Judul partai dari header PGN: "Putih - Hitam" bila bukan "?", lalu Event.
 * Bila diberikan PGN multi-partai, hanya blok pertama yang dinilai. */
export function judulPartai(pgn) {
  const blok = pecahMultiPgn(pgn ?? "")[0] ?? "";
  if (!blok) return "";
  const kepala = parsePgnHeaders(blok);
  const putih = kepala.White ?? "";
  const hitam = kepala.Black ?? "";
  const adaNama = putih !== "" || hitam !== "";
  if (adaNama && (putih !== "?" || hitam !== "?")) return `${putih} - ${hitam}`;
  if (kepala.Event) return kepala.Event;
  return "";
}

/** Jumlah partai dalam satu berkas PGN (blok non-kosong). */
export function jumlahPartai(pgn) {
  return pecahMultiPgn(pgn ?? "").length;
}

/** Ambil satu blok partai (0-based) dari PGN multi-partai. */
export function blokPartai(pgn, indeks) {
  return pecahMultiPgn(pgn ?? "")[indeks] ?? "";
}

/** True bila blok PGN memuat setidaknya satu langkah (bukan sekadar header). */
export function adaLangkah(pgn) {
  return hitungPlyPgn(pgn ?? "") > 0;
}
