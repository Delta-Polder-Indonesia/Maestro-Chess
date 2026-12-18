/**
 * Penyimpanan repertoar — IndexedDB baru `maestro_repertoar_v2`
 * (struktur gaya En Croissant: satu rekaman per repertoar berisi pohon +
 * deck posisi + log latihan).
 *
 * Data lama (`maestro-repertoar-v1` / cermin localStorage) TIDAK dibaca dan
 * tidak dihapus — hanya ditinggalkan.
 *
 * Pola janji koneksi tunggal + galat `{ kode }` mengikuti
 * `Berkas/logika/penyimpananBerkas.js`. Kegagalan operasi melempar
 * `{ kode }`: `db-gagal` | `baca-gagal` | `simpan-gagal` |
 * `transaksi-gagal` | `rekaman-tidak-sah`.
 */

const NAMA_DB = "maestro_repertoar_v2";
const NAMA_STORE = "repertoar";

/** @type {IDBDatabase|null} */ let dbAktif = null;
/** @type {Promise<IDBDatabase>|null} */ let janjiDb = null;

function galatRepertoar(kode, pesan) {
  const galat = new Error(pesan ?? kode);
  galat.kode = kode;
  return galat;
}

/**
 * Buka koneksi DB (janji tunggal).
 * @param {IDBDatabase} [sumber] dipakai uji: koneksi fiksif hasil injeksi.
 */
export async function bukaRepertoarDb(sumber) {
  if (sumber) {
    dbAktif = sumber;
    janjiDb = Promise.resolve(sumber);
    return sumber;
  }
  if (dbAktif) return dbAktif;
  if (!janjiDb) {
    janjiDb = new Promise((resolve, reject) => {
      const permintaan = globalThis.indexedDB.open(NAMA_DB, 1);
      permintaan.onupgradeneeded = () => {
        const db = permintaan.result;
        if (!db.objectStoreNames.contains(NAMA_STORE)) {
          db.createObjectStore(NAMA_STORE, { keyPath: "id" });
        }
      };
      permintaan.onsuccess = () => {
        const db = permintaan.result;
        db.onversionchange = () => {
          db.close();
          dbAktif = null;
          janjiDb = null;
        };
        dbAktif = db;
        resolve(db);
      };
      permintaan.onerror = () => {
        janjiDb = null;
        reject(galatRepertoar("db-gagal", "Gagal membuka penyimpanan repertoar"));
      };
    });
  }
  return janjiDb;
}

/** Tutup koneksi (uji & pembersihan). */
export async function tutupRepertoarDb() {
  if (dbAktif) dbAktif.close();
  dbAktif = null;
  janjiDb = null;
}

/** Jalankan transaksi readwrite pada store `repertoar`. */
async function transaksiRepertoar(tulis) {
  const db = await bukaRepertoarDb();
  const tx = db.transaction(NAMA_STORE, "readwrite");
  const store = tx.objectStore(NAMA_STORE);
  const hasil = tulis(store);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(hasil);
    tx.onerror = () => reject(galatRepertoar("transaksi-gagal", "Transaksi repertoar gagal"));
    tx.onabort = () => reject(galatRepertoar("transaksi-gagal", "Transaksi repertoar dibatalkan"));
  }).then((nilai) => nilai);
}

/** Seluruh rekaman repertoar (diurutkan pemanggil sesuai kebutuhan). */
export async function semuaRepertoar() {
  const db = await bukaRepertoarDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NAMA_STORE, "readonly");
    const permintaan = tx.objectStore(NAMA_STORE).getAll();
    permintaan.onsuccess = () => resolve(permintaan.result ?? []);
    permintaan.onerror = () => reject(galatRepertoar("baca-gagal", "Gagal membaca repertoar"));
  });
}

/** Satu rekaman; null bila tidak ada. */
export async function ambilRepertoar(id) {
  const db = await bukaRepertoarDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NAMA_STORE, "readonly");
    const permintaan = tx.objectStore(NAMA_STORE).get(id);
    permintaan.onsuccess = () => resolve(permintaan.result ?? null);
    permintaan.onerror = () => reject(galatRepertoar("baca-gagal", "Gagal membaca repertoar"));
  });
}

/** Rekaman minimum yang sah untuk disimpan. */
export function repertoarSah(rekaman) {
  return Boolean(
    rekaman &&
      typeof rekaman.id === "string" &&
      rekaman.id &&
      typeof rekaman.nama === "string" &&
      rekaman.nama.trim() &&
      (rekaman.warna === "w" || rekaman.warna === "b") &&
      rekaman.pohon &&
      Array.isArray(rekaman.posisi) &&
      Array.isArray(rekaman.log),
  );
}

/** Simpan (put) satu rekaman; melempar `rekaman-tidak-sah` / `simpan-gagal`. */
export async function simpanRepertoar(rekaman) {
  if (!repertoarSah(rekaman)) {
    throw galatRepertoar("rekaman-tidak-sah", "Rekaman repertoar tidak sah");
  }
  return transaksiRepertoar((store) => {
    store.put(rekaman);
    return true;
  });
}

/** Hapus satu rekaman; melempar `transaksi-gagal` bila gagal. */
export async function hapusRepertoar(id) {
  return transaksiRepertoar((store) => {
    store.delete(id);
    return true;
  });
}
