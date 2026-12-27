/**
 * CRUD koleksi (satu koleksi = satu akun/platform) + ekspor PGN koleksi.
 *
 * Dependensi: `./migrasi.js` (koneksi, store, cadangan), bus revisi dari
 * `./revisiBasis.js`, dan `ambilDaftarPartai` dari `./partai.js` untuk ekspor.
 * Kode dipindahkan apa adanya dari `basisData.js`.
 */
import {
  STORE_PARTAI,
  STORE_KOLEKSI,
  STORE_MIGRASI_VARIAN,
  KOLEKSI_VARIAN,
  memoriKoleksi,
  bukaDB,
  bukaDBMutasi,
  simpanFallbackKeStorage,
  hapusFallbackKoleksi,
  indexedDBGagalDibuka,
} from "./migrasi.js";
import { naikkanRevisi } from "./revisiBasis.js";
import { akunSedangDihapus, daftarkanOperasiAkun, denganKunciAkun } from "../koordinasi.js";
import { ambilDaftarPartai } from "./partai.js";
import { tandaiTombstoneVarian } from "./partaiVarian.js";
import { adalahKoleksiLaporan } from "../platformLaporan.js";

/**
 * Pastikan sebuah koleksi akun ada di basis (meski belum ada partai).
 * Dipakai saat user mendaftar akun baru — agar langsung muncul di Database
 * tanpa harus tarik data dulu.
 */
export async function pastikanKoleksi({ platform = "", username = "" } = {}) {
  const plat = String(platform || "").trim();
  const user = String(username || "").trim();
  if (!plat || !user || akunSedangDihapus(plat, user)) return null;
  const operasi = daftarkanOperasiAkun(plat, user);
  try {
    return await denganKunciAkun(() => pastikanKoleksiTerkunci(plat, user, operasi), { signal: operasi.signal });
  } catch (error) {
    if (error?.name === "AbortError") return null;
    throw error;
  } finally {
    operasi.selesai();
  }
}

async function pastikanKoleksiTerkunci(plat, user, operasi) {
  operasi.periksa();
  if (operasi.signal.aborted || akunSedangDihapus(plat, user)) return null;
  const koleksiId = `${plat}:${user.toLowerCase()}`;
  const label = koleksiId === KOLEKSI_VARIAN ? "Variants" : user
    ? `${user} ${plat === "chessCom" ? "Chess.com" : plat === "lichessOrg" ? "Lichess.org" : plat}`
    : plat;

  const { db, siap } = await bukaDBMutasi();
  if (!siap) return null;
  operasi.periksa();
  if (operasi.signal.aborted || akunSedangDihapus(plat, user)) return null;
  if (!db) {
    if (!memoriKoleksi.has(koleksiId)) {
      memoriKoleksi.set(koleksiId, {
        id: koleksiId,
        platform: plat,
        username: user,
        label,
        jumlahPartai: 0,
        terakhirDisinkronkan: Date.now(),
        dibuatPada: Date.now(),
      });
      simpanFallbackKeStorage();
      naikkanRevisi();
    }
    return memoriKoleksi.get(koleksiId) || null;
  }

  return new Promise((resolve) => {
    let tx;
    try {
      tx = db.transaction([STORE_KOLEKSI], "readwrite");
      let hasil = null;
      let dibuat = false;
      let gagal = false;
      const batalkan = () => {
        gagal = true;
        try { tx.abort(); } catch { resolve(null); }
      };
      tx.oncomplete = () => {
        if (gagal || !hasil) { resolve(null); return; }
        if (dibuat) naikkanRevisi();
        resolve(hasil);
      };
      tx.onabort = () => resolve(null);
      // Kesalahan request biasanya bergelembung ke transaksi; tunggu abort
      // agar kunci akun tidak dilepas sebelum rollback selesai.
      tx.onerror = () => { gagal = true; };
      const store = tx.objectStore(STORE_KOLEKSI);
      const reqGet = store.get(koleksiId);
      reqGet.onsuccess = () => {
        if (reqGet.result) {
          hasil = reqGet.result;
          return;
        }
        hasil = {
          id: koleksiId,
          platform: plat,
          username: user,
          label,
          jumlahPartai: 0,
          terakhirDisinkronkan: Date.now(),
          dibuatPada: Date.now(),
        };
        try {
          store.put(hasil);
          dibuat = true;
        } catch {
          batalkan();
        }
      };
      reqGet.onerror = batalkan;
    } catch {
      if (!tx) { resolve(null); return; }
      try { tx.abort(); } catch { resolve(null); }
    }
  });
}


/**
 * Ambil daftar semua koleksi / akun yang tersimpan di basis data.
 */
export async function ambilSemuaKoleksi() {
  const db = await bukaDB();
  if (!db) {
    return Array.from(memoriKoleksi.values()).sort((a, b) => b.terakhirDisinkronkan - a.terakhirDisinkronkan);
  }

  return new Promise((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_KOLEKSI], "readonly");
      tx.onabort = () => reject(new Error("Gagal membaca koleksi"));
      const store = tx.objectStore(STORE_KOLEKSI);
      const req = store.getAll();
      req.onsuccess = () => {
        if (!Array.isArray(req.result)) { reject(new Error("Data koleksi tidak valid")); return; }
        const daftar = req.result;
        daftar.sort((a, b) => (b.terakhirDisinkronkan || 0) - (a.terakhirDisinkronkan || 0));
        resolve(daftar);
      };
      req.onerror = () => reject(new Error("Gagal membaca koleksi"));
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Koleksi report analisa saja — inilah yang boleh dilihat layar Database.
 *
 * Fasad `database.js` mengekspor fungsi ini dengan nama `ambilSemuaKoleksi`,
 * jadi layar Database (dan layar Akun, yang membaca lewat fasad yang sama) tidak
 * pernah menerima koleksi penyimpanan fitur lain: riwayat main lama maupun
 * koleksi Varian disaring di sumber datanya, bukan di tiap layar. Daftar mentah
 * (`ambilSemuaKoleksi` dari barrel repository) tetap tersedia bagi pemindahan
 * riwayat di layar File, yang justru mencari koleksi-koleksi itu.
 */
export async function ambilSemuaKoleksiLaporan() {
  return (await ambilSemuaKoleksi()).filter(adalahKoleksiLaporan);
}

/**
 * Hapus seluruh partai dalam satu koleksi akun.
 */
export async function hapusKoleksi(koleksiId) {
  if (!koleksiId) return false;
  return denganKunciAkun(() => hapusKoleksiTerkunci(koleksiId));
}
async function hapusKoleksiTerkunci(koleksiId) {
  const { db, siap } = await bukaDBMutasi();
  if (!siap) return false;
  return hapusKoleksiDenganDB(koleksiId, db);
}

async function hapusKoleksiDenganDB(koleksiId, db) {
  if (!db) {
    // Bila IndexedDB ada tetapi gagal dibuka, mungkin masih ada partai di
    // sana; tidak aman mengaku semuanya terhapus hanya dari cadangan.
    if (indexedDBGagalDibuka() || !hapusFallbackKoleksi(koleksiId)) return false;
    naikkanRevisi();
    return true;
  }

  return new Promise((resolve) => {
    let selesai = false;
    const akhiri = (ok) => {
      if (!selesai) {
        selesai = true;
        resolve(ok);
      }
    };
    let tx;
    const gagal = () => {
      try { tx?.abort(); } catch { /* transaksi sudah batal */ }
      akhiri(false);
    };
    try {
      const stores = [STORE_PARTAI, STORE_KOLEKSI];
      if (koleksiId === KOLEKSI_VARIAN && db.objectStoreNames.contains(STORE_MIGRASI_VARIAN)) stores.push(STORE_MIGRASI_VARIAN);
      tx = db.transaction(stores, "readwrite");
      const storePartai = tx.objectStore(STORE_PARTAI);
      const storeKoleksi = tx.objectStore(STORE_KOLEKSI);
      const jurnal = stores.includes(STORE_MIGRASI_VARIAN) ? tx.objectStore(STORE_MIGRASI_VARIAN) : null;

      tx.oncomplete = () => {
        // Data fallback dari sesi lama bisa tetap ada meski IndexedDB kini
        // berfungsi. Bersihkan juga agar tidak muncul kembali atau bocor.
        const cadanganBersih = hapusFallbackKoleksi(koleksiId);
        naikkanRevisi();
        akhiri(cadanganBersih);
      };
      tx.onerror = () => akhiri(false);
      tx.onabort = () => akhiri(false);

      storeKoleksi.delete(koleksiId);

      /* Rekaman lama tanpa timestamp tidak tercakup indeks koleksiWaktu.
       * Pindai kursor store agar penghapusan benar-benar mencakup semuanya,
       * tanpa memuat seluruh PGN ke memori sekaligus lewat getAll(). */
      const req = storePartai.openCursor();
      req.onsuccess = (e) => {
        try {
          const kursor = e.target.result;
          if (!kursor) return; // selesai — tx.oncomplete yang menyelesaikan
          if (kursor.value?.koleksiId === koleksiId) {
            tandaiTombstoneVarian(jurnal, kursor.value);
            kursor.delete();
          }
          kursor.continue();
        } catch { gagal(); }
      };
      req.onerror = gagal;
    } catch {
      gagal();
    }
  });
}

/**
 * Ekspor semua partai (atau hasil filter) menjadi satu berkas string PGN multi-game.
 * Hasil kosong adalah string kosong; kegagalan baca menolak promise.
 */
/**
 * Kueri daftar partai khusus koleksi report analisa — inilah yang dipakai fasad
 * `database.js` dengan nama lama `ambilDaftarPartai`.
 *
 * Penyaringan hanya dinyalakan bila basis data memang masih punya koleksi
 * penyimpanan fitur lain (riwayat main lama / Varian). Tanpa itu jalur cepat
 * indeks — lompat offset + hitungCepat — tetap dipakai, sehingga Database dengan
 * ribuan partai report tidak melambat hanya karena pernah ada koleksi "Main
 * Catur". Daftar mentah (`ambilDaftarPartai`) tetap utuh bagi pemanggil lain.
 */
export async function ambilDaftarPartaiLaporan(opsi = {}) {
  const semua = await ambilSemuaKoleksi().catch(() => []);
  const adaLain = Array.isArray(semua) && semua.some((koleksi) => !adalahKoleksiLaporan(koleksi));
  return ambilDaftarPartai(adaLain ? { ...opsi, hanyaLaporan: true } : opsi);
}

/** Ekspor PGN hanya dari koleksi report analisa. */
export async function eksporPgnKoleksiLaporan(opsi = {}) {
  const { partai, galat } = await ambilDaftarPartaiLaporan({ ...opsi, limit: 0, sertakanPgn: true });
  if (galat) throw new Error("Gagal membaca partai untuk ekspor PGN");
  return partai.map((p) => (typeof p.pgn === "string" ? p.pgn.trim() : "")).filter(Boolean).join("\n\n");
}

export async function eksporPgnKoleksi(opsi = {}) {
  const { partai, galat } = await ambilDaftarPartai({ ...opsi, limit: 0, sertakanPgn: true });
  if (galat) throw new Error("Gagal membaca partai untuk ekspor PGN");
  return partai.map((p) => typeof p.pgn === "string" ? p.pgn.trim() : "").filter(Boolean).join("\n\n");
}
