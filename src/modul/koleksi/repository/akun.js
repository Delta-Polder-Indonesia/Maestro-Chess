/**
 * Operasi tingkat akun yang menyentuh banyak baris sekaligus: menggabungkan
 * nama pemain dalam satu koleksi dan mengosongkan seluruh basis data.
 *
 * Dependensi: `./migrasi.js` (koneksi, store, cadangan) dan bus revisi dari
 * `./revisiBasis.js`. Kode dipindahkan apa adanya dari `basisData.js`.
 */
import {
  STORE_PARTAI,
  STORE_KOLEKSI,
  STORE_MIGRASI_VARIAN,
  memoriPartai,
  bukaDBMutasi,
  simpanFallbackKeStorage,
  hapusSeluruhFallback,
  indexedDBGagalDibuka,
} from "./migrasi.js";
import { naikkanRevisi } from "./revisiBasis.js";
import { denganKunciAkun } from "../koordinasi.js";
import { tandaiTombstoneVarian } from "./partaiVarian.js";

/**
 * Gabungkan dua pemain dalam satu koleksi: semua partai yang memakai nama
 * `namaAsli` (baik di baris putih maupun hitam) diganti menjadi `namaTujuan`.
 * Teks PGN ikut diselaraskan pada header `[White "…"]` / `[Black "…"]` agar
 * konsisten saat dianalisa / diekspor. ID partai sengaja dipertahankan agar
 * tidak mengubah kunci utama dan tidak menciptakan duplikat baru.
 *
 * @param {string} koleksiId koleksi tempat nama pemain digabungkan.
 * @param {string} namaAsli nama pemain yang akan diganti.
 * @param {string} namaTujuan nama pemain pengganti (tujuan penggabungan).
 * @returns {Promise<{diubah: number, nama: string}>} Pada kegagalan penyimpanan
 * `{diubah: 0, nama: ""}`; nol dengan nama tujuan berarti tidak ada yang cocok.
 * Pada fallback, perubahan hanya dilaporkan setelah snapshot tersimpan.
 */
export async function gabungkanPemain(koleksiId, namaAsliRaw, namaTujuanRaw) {
  return denganKunciAkun(() => gabungkanPemainTerkunci(koleksiId, namaAsliRaw, namaTujuanRaw));
}
async function gabungkanPemainTerkunci(koleksiId, namaAsliRaw, namaTujuanRaw) {
  const asli = String(namaAsliRaw || "").trim();
  const tujuan = String(namaTujuanRaw || "").trim();
  if (!koleksiId || !asli || !tujuan) return { diubah: 0, nama: "" };

  const cocokNama = (nama) => String(nama || "").trim().toLowerCase() === asli.toLowerCase();

  /** Ganti hanya header `[White "…"]` / `[Black "…"]` pada baris PGN. */
  function gantiTag(pgn, tag) {
    return String(pgn || "")
      .split("\n")
      .map((baris) => {
        const m = new RegExp(`^\\[${tag}\\s+"([^"]*)"\\]$`, "i").exec(baris.trim());
        if (m && m[1].trim().toLowerCase() === asli.toLowerCase()) {
          return `[${tag} "${tujuan}"]`;
        }
        return baris;
      })
      .join("\n");
  }
  const selaraskanPgn = (pgn) => gantiTag(gantiTag(pgn, "White"), "Black");

  let diubah = 0;
  const { db, siap } = await bukaDBMutasi();
  if (!siap) return { diubah: 0, nama: "" };

  /* --- Cadangan memori --- */
  if (!db) {
    const adaCocok = [...memoriPartai.values()].some((p) => p.koleksiId === koleksiId && (cocokNama(p.whiteName) || cocokNama(p.blackName)));
    if (!adaCocok) return { diubah: 0, nama: tujuan };
    const tersimpan = simpanFallbackKeStorage({ ubahAtomik: () => {
      const perubahan = [];
      for (const [id, p] of memoriPartai) {
        if (p.koleksiId !== koleksiId || !(cocokNama(p.whiteName) || cocokNama(p.blackName))) continue;
        const baru = { ...p, pgn: selaraskanPgn(p.pgn) };
        if (cocokNama(p.whiteName)) baru.whiteName = tujuan;
        if (cocokNama(p.blackName)) baru.blackName = tujuan;
        perubahan.push({ id, lama: p, baru });
      }
      if (!perubahan.length) return null;
      for (const { id, baru } of perubahan) memoriPartai.set(id, baru);
      diubah = perubahan.length;
      return () => { for (const { id, lama } of perubahan) memoriPartai.set(id, lama); };
    } });
    if (!tersimpan) return { diubah: 0, nama: "" };
    if (diubah > 0) naikkanRevisi();
    return { diubah, nama: tujuan };
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction([STORE_PARTAI], "readwrite");
      tx.oncomplete = () => {
        if (diubah > 0) naikkanRevisi();
        resolve({ diubah, nama: tujuan });
      };
      tx.onabort = () => resolve({ diubah: 0, nama: "" });
      tx.onerror = () => resolve({ diubah: 0, nama: "" });
      const store = tx.objectStore(STORE_PARTAI);
      const idx = store.index("koleksiWaktu");
      const BAWAH = -Infinity;
      const ATAS = Infinity;
      const req = idx.openCursor(IDBKeyRange.bound([koleksiId, BAWAH], [koleksiId, ATAS]), "next");

      req.onsuccess = (e) => {
        const kursor = e.target.result;
        if (!kursor) return; // tunggu commit sebelum melepas lock
        const p = kursor.value;
        if (p && (cocokNama(p.whiteName) || cocokNama(p.blackName))) {
          const baru = { ...p, pgn: selaraskanPgn(p.pgn) };
          if (cocokNama(p.whiteName)) baru.whiteName = tujuan;
          if (cocokNama(p.blackName)) baru.blackName = tujuan;
          kursor.update(baru);
          diubah++;
        }
        kursor.continue();
      };
      req.onerror = () => { try { tx.abort(); } catch { /* sudah batal */ } };
    } catch {
      resolve({ diubah: 0, nama: "" });
    }
  });
}

/**
 * Kosongkan seluruh basis data (semua partai & koleksi).
 */
export async function bersihkanBasisData() {
  return denganKunciAkun(bersihkanBasisDataTerkunci);
}
async function bersihkanBasisDataTerkunci() {
  const { db, siap } = await bukaDBMutasi();
  if (!siap) return false;
  if (!db) {
    if (indexedDBGagalDibuka()) return false;
    const bersih = hapusSeluruhFallback();
    if (bersih) naikkanRevisi();
    return bersih;
  }

  return new Promise((resolve) => {
    try {
      const stores = [STORE_PARTAI, STORE_KOLEKSI];
      if (db.objectStoreNames.contains(STORE_MIGRASI_VARIAN)) stores.push(STORE_MIGRASI_VARIAN);
      const tx = db.transaction(stores, "readwrite");
      const partai = tx.objectStore(STORE_PARTAI);
      const jurnal = stores.includes(STORE_MIGRASI_VARIAN) ? tx.objectStore(STORE_MIGRASI_VARIAN) : null;
      const req = partai.openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        tandaiTombstoneVarian(jurnal, cursor.value);
        cursor.delete();
        cursor.continue();
      };
      tx.objectStore(STORE_KOLEKSI).clear();
      tx.oncomplete = () => {
        const bersih = hapusSeluruhFallback();
        naikkanRevisi();
        resolve(bersih);
      };
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
