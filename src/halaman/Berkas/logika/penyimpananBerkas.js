/**
 * Penyimpanan Berkas: IndexedDB virtual (folder + berkas PGN).
 *
 * Meniru kebiasaan modul `pekerjaan.js` (janji koneksi tunggal, satu store
 * `entri` keyPath `path`, index `induk`, peristiwa `versi` untuk perubahan).
 * Tidak ada disk/FS — semua "folder" hanya entri di IndexedDB, sehingga
 * perilaku lintas browser identik.
 *
 * Skema `maestro_chess_berkas_v1` / store `entri`:
 * - Folder: `{ path, nama, induk, jenis: "folder", lastModified }`
 * - Berkas: `{ path, nama, induk, jenis: "file", lastModified, pgn, metadata: { type, tags[] } }`
 * - `induk` selalu path folder ("/" untuk anak akar); akar tidak pernah disimpan.
 * - Path berkas selalu berakhiran ".pgn", folder tidak — keduanya boleh
 *   sebidang nama ("x" folder vs "x.pgn" berkas) selama path persis unik.
 *
 * Kegagalan operasi melempar `{ kode }` agar pemanggil bisa menampilkan
 * pesan terjemahan (sudah-ada | tidak-ada | ke-diri-sendiri |
 * tujuan-tidak-ada | tujuan-dipakai | nama-tidak-valid | nama-kosong).
 */
import {
  gabungPath,
  namaDariPath,
  indukDariPath,
  namaTanpaEkstensi,
} from "./pohonBerkas.js";

const NAMA_DB = "maestro_chess_berkas_v1";
const NAMA_STORE = "entri";
const NAMA_INDEX = "induk";

/** @type {IDBDatabase|null} */ let dbAktif = null;
/** @type {Promise<IDBDatabase>|null} */ let janjiDb = null;

function galatBerkas(kode, pesan) {
  const galat = new Error(pesan ?? kode);
  galat.kode = kode;
  return galat;
}

/**
 * Buka koneksi DB (janji tunggal seperti modul pekerjaan).
 * @param {IDBDatabase} [sumber] dipakai uji: koneksi fiksif hasil injeksi.
 */
export async function bukaBerkasDb(sumber) {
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
          const store = db.createObjectStore(NAMA_STORE, { keyPath: "path" });
          store.createIndex(NAMA_INDEX, "induk", { unique: false });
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
        reject(galatBerkas("db-gagal", "Gagal membuka penyimpanan berkas"));
      };
    });
  }
  return janjiDb;
}

/** Tutup koneksi (uji & pembersihan) — janji koneksi dibuang agar bisa buka ulang. */
export async function tutupBerkasDb() {
  if (dbAktif) dbAktif.close();
  dbAktif = null;
  janjiDb = null;
}

/** Jalankan transaksi readwrite pada store `entri`, selesaikan janji tx. */
async function transaksiBerkas(tulis) {
  const db = await bukaBerkasDb();
  const tx = db.transaction(NAMA_STORE, "readwrite");
  const store = tx.objectStore(NAMA_STORE);
  const hasil = tulis(store);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(hasil);
    tx.onerror = () => reject(galatBerkas("transaksi-gagal", "Transaksi berkas gagal"));
    tx.onabort = () => reject(galatBerkas("transaksi-gagal", "Transaksi berkas dibatalkan"));
  }).then((nilai) => nilai);
}

/** Baca seluruh entri (dipakai bangunPohon & uji). */
export async function semuaEntriBerkas() {
  const db = await bukaBerkasDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NAMA_STORE, "readonly");
    const permintaan = tx.objectStore(NAMA_STORE).getAll();
    permintaan.onsuccess = () => resolve(permintaan.result ?? []);
    permintaan.onerror = () => reject(galatBerkas("baca-gagal", "Gagal membaca entri berkas"));
  });
}

/** Ambil satu entri; null bila tak ada. */
export async function ambilEntri(path) {
  const db = await bukaBerkasDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NAMA_STORE, "readonly");
    const permintaan = tx.objectStore(NAMA_STORE).get(path);
    permintaan.onsuccess = () => resolve(permintaan.result ?? null);
    permintaan.onerror = () => reject(galatBerkas("baca-gagal", "Gagal membaca entri berkas"));
  });
}

/** True bila path persis sudah terpakai. */
export async function adaEntri(path) {
  return (await ambilEntri(path)) !== null;
}

/** Anak-anak langsung dari sebuah folder (index `induk`). */
export async function anakEntri(induk) {
  const db = await bukaBerkasDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(NAMA_STORE, "readonly");
    const permintaan = tx.objectStore(NAMA_STORE).index(NAMA_INDEX).getAll(induk);
    permintaan.onsuccess = () => resolve(permintaan.result ?? []);
    permintaan.onerror = () => reject(galatBerkas("baca-gagal", "Gagal membaca anak folder"));
  });
}

/**
 * Buat folder baru.
 * @returns {Promise<object>} entri folder tersimpan
 * @throws {{kode: string}} sudah-ada | nama-tidak-valid | nama-kosong
 */
export async function buatFolder({ nama, induk = "/" }) {
  const namaBersih = (nama ?? "").trim();
  if (!namaBersih) throw galatBerkas("nama-kosong", "Nama folder wajib diisi");
  if (namaBersih.includes("/")) throw galatBerkas("nama-tidak-valid", "Nama folder tak boleh memuat /");
  const path = gabungPath(induk, namaBersih);
  if (await adaEntri(path)) throw galatBerkas("sudah-ada", `Folder "${namaBersih}" sudah ada`);
  const entri = {
    path,
    nama: namaBersih,
    induk,
    jenis: "folder",
    lastModified: Date.now(),
  };
  await transaksiBerkas((store) => store.add(entri));
  return entri;
}

/**
 * Buat berkas baru (metadata wajib {type,tags} — sisi sidecar .info En Croissant).
 * @param {{nama: string, induk?: string, pgn?: string, metadata?: {type: string, tags?: string[]}}} p
 * @returns {Promise<object>} entri berkas tersimpan
 * @throws {{kode: string}} sudah-ada | nama-kosong
 */
export async function buatBerkas({ nama, induk = "/", pgn = "", metadata }) {
  const namaBersih = (nama ?? "").trim();
  if (!namaBersih) throw galatBerkas("nama-kosong", "Nama berkas wajib diisi");
  const path = gabungPath(induk, `${namaBersih}.pgn`);
  if (await adaEntri(path)) throw galatBerkas("sudah-ada", `Berkas "${namaBersih}.pgn" sudah ada`);
  const entri = {
    path,
    nama: `${namaBersih}.pgn`,
    induk,
    jenis: "file",
    lastModified: Date.now(),
    pgn: pgn ?? "",
    metadata: {
      type: metadata?.type ?? "other",
      tags: Array.isArray(metadata?.tags) ? metadata.tags : [],
    },
  };
  await transaksiBerkas((store) => store.add(entri));
  return entri;
}

/**
 * Ubah metadata berkas (nama &/atau tipe &/atau isi PGN).
 * Path ikut berganti bila nama berubah (descendants ikut dipindah prefix).
 * @returns {Promise<object>} entri hasil ubah
 * @throws {{kode: string}} tidak-ada | sudah-ada | nama-kosong
 */
export async function ubahBerkas({ path, nama, pgn, metadata }) {
  const entri = await ambilEntri(path);
  if (!entri || entri.jenis !== "file") throw galatBerkas("tidak-ada", "Berkas tidak ditemukan");
  if (nama !== undefined && !String(nama).trim()) throw galatBerkas("nama-kosong", "Nama berkas wajib diisi");

  const entriBaru = { ...entri, lastModified: Date.now() };
  if (nama !== undefined && String(nama).trim() !== namaTanpaEkstensi(entri.nama)) {
    const namaBaru = gabungPath(entri.induk, `${String(nama).trim()}.pgn`);
    if (namaBaru !== path && (await adaEntri(namaBaru))) {
      throw galatBerkas("sudah-ada", `Berkas "${nama}.pgn" sudah ada`);
    }
    entriBaru.nama = namaBaru.split("/").pop();
    entriBaru.path = namaBaru;
  }
  if (pgn !== undefined) entriBaru.pgn = pgn;
  if (metadata !== undefined) {
    entriBaru.metadata = {
      type: metadata.type ?? entri.metadata?.type ?? "other",
      tags: Array.isArray(metadata.tags) ? metadata.tags : (entri.metadata?.tags ?? []),
    };
  }

  if (entriBaru.path !== path) {
    // Pindah ke nama baru: catat lama dihapus, entri baru ditulis dalam satu tx.
    await transaksiBerkas((store) => {
      store.delete(path);
      store.put(entriBaru);
    });
    return entriBaru;
  }
  await transaksiBerkas((store) => store.put(entriBaru));
  return entriBaru;
}

/**
 * Pindahkan folder/berkas ke folder tujuan (dengan penjagaan konflik).
 * @param {{path: string, indukTujuan: string}} p
 * @returns {Promise<{path: string, pathBaru: string}>} path lama & baru
 * @throws {{kode: string}} tidak-ada | ke-diri-sendiri | tujuan-tidak-ada |
 *   tujuan-dipakai | sudah-ada
 */
export async function geserEntri({ path, indukTujuan }) {
  const entri = await ambilEntri(path);
  if (!entri) throw galatBerkas("tidak-ada", "Folder tidak ditemukan");
  if (path === indukTujuan) throw galatBerkas("ke-diri-sendiri", "Folder tidak bisa dipindahkan ke dirinya sendiri");
  if (indukTujuan === path || indukTujuan.startsWith(`${path}/`)) {
    throw galatBerkas("ke-diri-sendiri", "Folder tidak bisa dipindahkan ke dalam dirinya sendiri");
  }
  if (indukTujuan !== "/") {
    // Akar "/" tidak pernah disimpan sebagai entri — hanya perlu dicek bila
    // tujuannya folder sungguhan.
    const tujuan = await ambilEntri(indukTujuan);
    if (!tujuan || tujuan.jenis !== "folder") {
      throw galatBerkas("tujuan-tidak-ada", "Folder tujuan tidak ada");
    }
  }

  const nama = namaDariPath(path);
  const pathBaru = gabungPath(indukTujuan, nama);
  if (pathBaru === path) return { path, pathBaru };
  if (await adaEntri(pathBaru)) throw galatBerkas("sudah-ada", "Tujuan sudah memuat nama itu");

  const keturunan = await semuaKeturunan(path);
  await transaksiBerkas((store) => {
    // KeyPath = path: catat lama dihapus dulu, lalu tulis dengan path baru
    // (untuk diri sendiri dan seluruh keturunan) dalam satu transaksi.
    store.delete(path);
    store.put({ ...entri, induk: indukTujuan, path: pathBaru, lastModified: Date.now() });
    for (const anak of keturunan) {
      const pathAnakBaru = `${pathBaru}${anak.path.slice(path.length)}`;
      store.delete(anak.path);
      store.put({ ...anak, path: pathAnakBaru, induk: indukDariPath(pathAnakBaru) });
    }
  });
  return { path, pathBaru };
}

/** Seluruh entri keturunan (prefix `<path>/`), termasuk diri sendiri tidak. */
export async function semuaKeturunan(path) {
  const semua = await semuaEntriBerkas();
  return semua.filter((e) => e.path.startsWith(`${path}/`));
}

/**
 * Hapus entri + seluruh keturunan (folder rekursif).
 * @param {string} path
 * @throws {{kode: string}} tidak-ada
 */
export async function hapusEntri(path) {
  const entri = await ambilEntri(path);
  if (!entri) throw galatBerkas("tidak-ada", "Folder/berkas tidak ditemukan");
  const keturunan = await semuaKeturunan(path);
  await transaksiBerkas((store) => {
    store.delete(path);
    for (const anak of keturunan) store.delete(anak.path);
  });
}

/** Muat seluruh entri sekaligus (pemuatan awal pohon). */
export async function muatSemuaEntri() {
  return semuaEntriBerkas();
}
