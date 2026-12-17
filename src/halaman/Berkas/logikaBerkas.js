/* Logika murni halaman Berkas: pohon, saringan, pemindahan, dan pratinjau langkah. */
import { Chess } from "chess.js";

/** Cari entri (berkas/folder) secara rekursif berdasarkan id. */
export function cariEntri(daftar, id) {
  for (const entri of daftar) {
    if (entri.id === id) return entri;
    if (entri.tipe === "folder") {
      const anak = cariEntri(entri.children ?? [], id);
      if (anak) return anak;
    }
  }
  return null;
}

/** Id folder induk sebuah entri, atau null bila langsung di akar. */
export function indukFolder(daftar, id, induk = null) {
  for (const entri of daftar) {
    if (entri.id === id) return induk;
    if (entri.tipe === "folder") {
      const hasil = indukFolder(entri.children ?? [], id, entri.id);
      if (hasil !== null) return hasil;
    }
  }
  return null;
}

/** Daftar id folder leluhur sebuah entri (dari akar ke induk langsung). */
export function leluhurIds(daftar, id) {
  const jalur = [];
  const jalan = (nodes, rantaian) => {
    for (const entri of nodes) {
      if (entri.id === id) { jalur.push(...rantaian); return true; }
      if (entri.tipe === "folder" && jalan(entri.children ?? [], [...rantaian, entri.id])) return true;
    }
    return false;
  };
  jalan(daftar, []);
  return jalur;
}

/** True bila `kandidat` adalah `sumber` atau berada di dalam sub-pohonnya. */
export function adalahKeturunan(daftar, kandidat, sumber) {
  if (kandidat === sumber) return true;
  return leluhurIds(daftar, kandidat).includes(sumber);
}

/** Salinan daftar dengan `entri` disisipkan ke `targetId` (null = akar). */
export function sisipkan(daftar, targetId, entri) {
  if (targetId === null) return [...daftar, entri];
  return daftar.map((node) => {
    if (node.id === targetId && node.tipe === "folder") {
      return { ...node, children: [...(node.children ?? []), entri] };
    }
    if (node.tipe === "folder") return { ...node, children: sisipkan(node.children ?? [], targetId, entri) };
    return node;
  });
}

/** Salinan daftar tanpa entri ber-id `id` (anak folder ikut terhapus). */
export function hapusEntri(daftar, id) {
  return daftar
    .filter((entri) => entri.id !== id)
    .map((entri) => (entri.tipe === "folder" ? { ...entri, children: hapusEntri(entri.children ?? [], id) } : entri));
}

/** Jumlah entri (rekursif) yang namanya diawali `awalan` — untuk penomoran sesi. */
export function hitungNama(daftar, awalan) {
  let jumlah = 0;
  for (const entri of daftar) {
    if (String(entri.nama).startsWith(awalan)) jumlah += 1;
    if (entri.tipe === "folder") jumlah += hitungNama(entri.children ?? [], awalan);
  }
  return jumlah;
}

const menyaringAktif = (kunci, kategori) => Boolean(kunci || kategori);

const cocokBerkas = (berkas, kunci, kategori) => {
  const cocokNama = !kunci || String(berkas.nama).toLowerCase().includes(kunci);
  const cocokKat = !kategori || berkas.kategori === kategori;
  return cocokNama && cocokKat;
};

/** Saring pohon: hanya berkas yang cocok; folder tetap bila punya anak cocok
 *  (folder sendiri tak dicari nama). Folder kosong dipangkas hanya saat
 *  pencarian/kategori aktif — selalu ada walau tanpa anak. */
function saringNode(nodes, kunci, kategori) {
  const menyaring = menyaringAktif(kunci, kategori);
  const hasil = [];
  for (const entri of nodes) {
    if (entri.tipe === "folder") {
      const anak = saringNode(entri.children ?? [], kunci, kategori);
      if (anak.length > 0 || !menyaring) hasil.push({ ...entri, children: anak });
      continue;
    }
    if (cocokBerkas(entri, kunci, kategori)) hasil.push(entri);
  }
  return hasil;
}

/** Urutkan saudara: folder dulu lalu berkas, masing-masing menurut nama. */
function urutkan(nodes) {
  return [...nodes]
    .sort((a, b) => {
      const bobot = (node) => (node.tipe === "folder" ? 0 : 1);
      if (bobot(a) !== bobot(b)) return bobot(a) - bobot(b);
      return String(a.nama).localeCompare(String(b.nama));
    })
    .map((entri) => (entri.tipe === "folder" ? { ...entri, children: urutkan(entri.children ?? []) } : entri));
}

/**
 * Saring + urutkan pohon tampilan. Pencarian berlaku pada nama berkas;
 * pil kategori hanya pada berkas. Folder induk ikut terbawa (otomatis
 * terluas saat saringan aktif) dan folder tanpa anak cocok dipangkas.
 */
export function saringBerkas(daftar, { pencarian = "", kategori = null } = {}) {
  const kunci = pencarian.trim().toLowerCase();
  return urutkan(saringNode(daftar, kunci, kategori));
}

/**
 * Daftar posisi FEN: posisi awal lalu satu posisi tiap langkah SAN valid.
 * Langkah rusak menghentikan replay (sisa daftar tidak dihitung).
 */
export function daftarPosisi(sanList = []) {
  const game = new Chess();
  const posisi = [game.fen()];
  for (const san of sanList) {
    try {
      if (!game.move(san)) break;
    } catch {
      break;
    }
    posisi.push(game.fen());
  }
  return posisi;
}

const GLIF = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

/** Pecah FEN jadi 64 entri (baris 8 → 1): { glif, putih } atau null di petak kosong. */
export function petakDariFen(fen) {
  const papan = String(fen ?? "").split(" ")[0] ?? "";
  const petak = [];
  for (const karakter of papan) {
    if (karakter === "/") continue;
    if (karakter >= "1" && karakter <= "8") {
      for (let i = 0; i < Number(karakter); i += 1) petak.push(null);
      continue;
    }
    petak.push({ glif: GLIF[karakter] ?? "", putih: karakter === karakter.toUpperCase() });
  }
  return petak;
}

/** Susun daftar SAN jadi pasangan langkah ["1. e4 e5", …] untuk daftar langkah. */
export function pasanganLangkah(sanList = []) {
  const pasangan = [];
  for (let i = 0; i < sanList.length; i += 2) pasangan.push([sanList[i] ?? null, sanList[i + 1] ?? null]);
  return pasangan;
}
