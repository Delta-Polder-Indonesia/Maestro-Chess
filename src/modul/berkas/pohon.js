/**
 * Pohon berkas layar "File" — folder + berkas buatan pengguna beserta sidecar
 * metadata-nya.
 *
 * Acuan alur: en-croissant commit 2da2fc5, `src/components/files/*` yang
 * membaca sistem berkas asli: tiap berkas adalah `<nama>.pgn` dan tiap berkas
 * punya sidecar `<nama>.info` berisi `{ type, tags }` (`file.ts:38-48`, tipe dari
 * enum zod `repertoire|game|tournament|puzzle|other`). Maestro tidak punya
 * sistem berkas, jadi kedua catatan itu disimpan sebagai SATU record berlapiskan
 * `metadata` — tetapi semantiknya dipertahankan:
 *   - `buatBerkas` menulis isi (PGN) + sidecar (`metadata`) sekaligus, seperti
 *     `createFile()` yang menulis `.pgn` lalu `.info` (`utils/files.ts:129-134`);
 *   - `ubahBerkas` = rename + sidecar, ISI PGN TIDAK PERNAH disentuh
 *     (`Modals.tsx:148-161`);
 *   - `pindah` memindahkan berkas beserta sidecar-nya (`DirectoryTree.tsx:369-374`);
 *   - `hapusBerkas`/`hapusFolder` membuang keduanya sekaligus
 *     (`FilesPage.tsx:193-198`).
 *
 * Tiga kelemahan upstream yang TIDAK ikut ditiru (hasil audit):
 *   1. `EditModal` tidak memeriksa nama duplikat → rename menimpa berkas lain.
 *      Di sini nama kembar ditolak.
 *   2. Path baru dihitung dengan `path.replace(nama, namaBaru)` (substring) →
 *      bisa kena potongan yang salah. Di sini induk disimpan sebagai `id`, jadi
 *      tidak ada perakan string path sama sekali.
 *   3. Nama hanya-spasi lolos validasi. Di sini nama di-trim dan harus berisi.
 *
 * Berkas bawaan (Main Catur / Play Bots / Variants) TIDAK ada di pohon ini: ia
 * kelompok turunan tabel `games` (`kelompok.js`), jadi tidak bisa dihapus atau
 * dipindah — layar yang menggabungkan keduanya dan menandainya `bawaan`.
 *
 * Penyimpanan: localStorage satu kunci, peta `{ versi, folder, berkas }`. Sama
 * seperti `gantiNama.js`: tidak ada perubahan skema IndexedDB, dan semua fungsi
 * aman dipanggil tanpa gudang (render server / mode penyamaran).
 */
import { pecahMultiPgn } from "../../lib/pgnRingan.js";

export const KUNCI_POHON = "maestro-chess:berkas:pohon:v1";

/** Lima tipe, urutan sama seperti `FILE_TYPES` upstream. */
export const TIPE_BERKAS = Object.freeze([
  { id: "partai", kunci: "analisa.file.tipePartai" },
  { id: "repertoar", kunci: "analisa.file.tipeRepertoar" },
  { id: "turnamen", kunci: "analisa.file.tipeTurnamen" },
  { id: "tekaTeki", kunci: "analisa.file.tipeTekaTeki" },
  { id: "lainnya", kunci: "analisa.file.tipeLainnya" },
]);

const ID_TIPE = new Set(TIPE_BERKAS.map((tipe) => tipe.id));
const MAKS_NAMA = 60;

const gudang = () => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch (error) {
    console.error("Gagal mengakses penyimpanan pohon berkas:", error);
    return null;
  }
};

const buatId = (awal, nilai) => {
  const acak =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${awal}:${String(nilai ?? "").slice(0, 24) || "x"}-${acak}`;
};

/** Nama berkas/folder: trim, spasi dalam dirapatkan, maks 60; `""` bila kosong. */
export function namaSah(nama) {
  return String(nama ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAKS_NAMA);
}

/** Pohon tersimpan; selalu punya bentuk `{ folder, berkas }` walau gudang rusak. */
export function bacaPohon() {
  const mentah = gudang()?.getItem(KUNCI_POHON);
  const kosong = { folder: [], berkas: [] };
  if (!mentah) return kosong;
  try {
    const objek = JSON.parse(mentah);
    const folder = Array.isArray(objek?.folder) ? objek.folder : [];
    const berkas = Array.isArray(objek?.berkas) ? objek.berkas : [];
    return {
      folder: folder
        .filter((item) => item && typeof item.id === "string" && item.nama)
        .map((item) => ({
          id: item.id,
          nama: namaSah(item.nama),
          induk: typeof item.induk === "string" ? item.induk : null,
        })),
      berkas: berkas
        .filter((item) => item && typeof item.id === "string" && item.nama)
        .map((item) => ({
          id: item.id,
          nama: namaSah(item.nama),
          induk: typeof item.induk === "string" ? item.induk : null,
          metadata: {
            tipe: ID_TIPE.has(item.metadata?.tipe)
              ? item.metadata.tipe
              : "lainnya",
            tags: Array.isArray(item.metadata?.tags)
              ? item.metadata.tags.filter(
                  (tag) => typeof tag === "string" && tag.trim(),
                )
              : [],
          },
          pgn: typeof item.pgn === "string" ? item.pgn : "",
          waktuBuat: Number.isFinite(item.waktuBuat) ? item.waktuBuat : null,
        })),
    };
  } catch (error) {
    console.error("Gagal membaca pohon berkas:", error);
    return kosong;
  }
}

function tulisPohon(pohon) {
  const penyimpanan = gudang();
  if (!penyimpanan) return false;
  try {
    penyimpanan.setItem(
      KUNCI_POHON,
      JSON.stringify({ versi: 1, folder: pohon.folder, berkas: pohon.berkas }),
    );
    return true;
  } catch (error) {
    console.error("Gagal menyimpan pohon berkas:", error);
    return false;
  }
}

/** Nama kembar ditolak dalam satu induk dan satu jenis (berkas vs folder). */
function adaNama(pohon, nama, induk, jenis, kecualiId = null) {
  const daftar = jenis === "folder" ? pohon.folder : pohon.berkas;
  const banding = nama.toLowerCase();
  return daftar.some(
    (item) =>
      item.id !== kecualiId &&
      (item.induk ?? null) === (induk ?? null) &&
      item.nama.toLowerCase() === banding,
  );
}

/** Folder tujuan valid: `null` = akar, atau id folder yang ada. */
const indukSah = (pohon, induk) =>
  induk === null || induk === undefined
    ? { ok: true, id: null }
    : pohon.folder.some((folder) => folder.id === induk)
      ? { ok: true, id: induk }
      : { ok: false, id: null };

/** Semua id turunan `folder` (termasuk dirinya) — penjaga anti-lingkaran. */
export function keturunan(pohon, id) {
  const hasil = new Set([id]);
  let tumbuh = true;
  while (tumbuh) {
    tumbuh = false;
    for (const folder of pohon.folder) {
      if (folder.induk && hasil.has(folder.induk) && !hasil.has(folder.id)) {
        hasil.add(folder.id);
        tumbuh = true;
      }
    }
  }
  return hasil;
}

export function buatFolder(nama, induk = null) {
  const pohon = bacaPohon();
  const bersih = namaSah(nama);
  if (!bersih) return { ok: false, alasan: "wajib", pohon };
  const target = indukSah(pohon, induk);
  if (!target.ok) return { ok: false, alasan: "induk", pohon };
  if (adaNama(pohon, bersih, target.id, "folder"))
    return { ok: false, alasan: "kembar", pohon };
  const folder = { id: buatId("fol", bersih), nama: bersih, induk: target.id };
  const berikut = { ...pohon, folder: [...pohon.folder, folder] };
  if (!tulisPohon(berikut)) return { ok: false, alasan: "gudang", pohon };
  return { ok: true, pohon: berikut, id: folder.id };
}

/**
 * Berkas baru + sidecar. `pgn` boleh kosong (upstream menulis PGN kosong dari
 * `defaultGame()` supaya berkasnya tetap ada — di sini string kosong berarti
 * "belum ada partai", dan jumlah partai dihitung dari teksnya).
 */
export function buatBerkas({ nama, tipe = "lainnya", induk = null, pgn = "" }) {
  const pohon = bacaPohon();
  const bersih = namaSah(nama);
  if (!bersih) return { ok: false, alasan: "wajib", pohon };
  if (!ID_TIPE.has(tipe)) return { ok: false, alasan: "tipe", pohon };
  const target = indukSah(pohon, induk);
  if (!target.ok) return { ok: false, alasan: "induk", pohon };
  if (adaNama(pohon, bersih, target.id, "berkas"))
    return { ok: false, alasan: "kembar", pohon };
  const berkas = {
    id: buatId("ber", bersih),
    nama: bersih,
    induk: target.id,
    metadata: { tipe, tags: [] },
    pgn: String(pgn ?? ""),
    waktuBuat: Date.now(),
  };
  const berikut = { ...pohon, berkas: [...pohon.berkas, berkas] };
  if (!tulisPohon(berikut)) return { ok: false, alasan: "gudang", pohon };
  return { ok: true, pohon: berikut, id: berkas.id };
}

/**
 * Rename + sidecar metadata. `pgn` record tidak pernah disentuh: inilah
 * "ubah metadata, bukan isi partai" seperti `EditModal` upstream.
 */
export function ubahBerkas(id, { nama, tipe }) {
  const pohon = bacaPohon();
  const kini = pohon.berkas.find((item) => item.id === id);
  if (!kini) return { ok: false, alasan: "tidakAda", pohon };
  const bersih = nama === undefined ? kini.nama : namaSah(nama);
  if (!bersih) return { ok: false, alasan: "wajib", pohon };
  const baru = tipe === undefined ? kini.metadata.tipe : tipe;
  if (!ID_TIPE.has(baru)) return { ok: false, alasan: "tipe", pohon };
  if (
    bersih.toLowerCase() !== kini.nama.toLowerCase() &&
    adaNama(pohon, bersih, kini.induk, "berkas", id)
  )
    return { ok: false, alasan: "kembar", pohon };
  const berikut = {
    ...pohon,
    berkas: pohon.berkas.map((item) =>
      item.id === id
        ? { ...item, nama: bersih, metadata: { ...item.metadata, tipe: baru } }
        : item,
    ),
  };
  if (!tulisPohon(berikut)) return { ok: false, alasan: "gudang", pohon };
  return { ok: true, pohon: berikut, id };
}

/** Buang satu berkas (record + sidecar-nya ikut, karena satu record). */
export function hapusBerkas(id) {
  const pohon = bacaPohon();
  if (!pohon.berkas.some((item) => item.id === id))
    return { ok: false, alasan: "tidakAda", pohon };
  const berikut = {
    ...pohon,
    berkas: pohon.berkas.filter((item) => item.id !== id),
  };
  if (!tulisPohon(berikut)) return { ok: false, alasan: "gudang", pohon };
  return { ok: true, pohon: berikut };
}

/** Buang folder beserta isinya, seperti `remove(path, {recursive:true})`. */
export function hapusFolder(id) {
  const pohon = bacaPohon();
  if (!pohon.folder.some((folder) => folder.id === id))
    return { ok: false, alasan: "tidakAda", pohon };
  const wilayah = keturunan(pohon, id);
  const berikut = {
    folder: pohon.folder.filter((folder) => !wilayah.has(folder.id)),
    berkas: pohon.berkas.filter((item) => !wilayah.has(item.induk)),
  };
  if (!tulisPohon({ ...pohon, ...berikut }))
    return { ok: false, alasan: "gudang", pohon };
  return { ok: true, pohon: { ...pohon, ...berikut } };
}

/**
 * Pindah berkas atau folder ke folder tujuan (`null` = akar). Sidecar ikut
 * karena ia satu record. Ditolak: tujuan tidak ada, tujuan = dirinya sendiri,
 * folder dipindah ke keturunannya sendiri (anti-lingkaran).
 */
export function pindah(id, jenis, tujuan = null) {
  const pohon = bacaPohon();
  const target = indukSah(pohon, tujuan);
  if (!target.ok) return { ok: false, alasan: "induk", pohon };
  if (jenis === "berkas") {
    const kini = pohon.berkas.find((item) => item.id === id);
    if (!kini) return { ok: false, alasan: "tidakAda", pohon };
    if ((kini.induk ?? null) === target.id) return { ok: true, pohon, id };
    if (adaNama(pohon, kini.nama, target.id, "berkas", id))
      return { ok: false, alasan: "kembar", pohon };
    const berikut = {
      ...pohon,
      berkas: pohon.berkas.map((item) =>
        item.id === id ? { ...item, induk: target.id } : item,
      ),
    };
    if (!tulisPohon(berikut)) return { ok: false, alasan: "gudang", pohon };
    return { ok: true, pohon: berikut, id };
  }
  const folder = pohon.folder.find((item) => item.id === id);
  if (!folder) return { ok: false, alasan: "tidakAda", pohon };
  if (target.id === id || (target.id && keturunan(pohon, id).has(target.id)))
    return { ok: false, alasan: "lingkaran", pohon };
  if (folder.induk === target.id) return { ok: true, pohon, id };
  if (adaNama(pohon, folder.nama, target.id, "folder", id))
    return { ok: false, alasan: "kembar", pohon };
  const berikut = {
    ...pohon,
    folder: pohon.folder.map((item) =>
      item.id === id ? { ...item, induk: target.id } : item,
    ),
  };
  if (!tulisPohon(berikut)) return { ok: false, alasan: "gudang", pohon };
  return { ok: true, pohon: berikut, id };
}

/**
 * Tulis ISI PGN sebuah berkas. Nama + metadata (sidecar) tidak ikut berubah.
 *
 * inilah padanan browser dari jalur tulis upstream: en-croissant membuat berkas
 * `.pgn` kosong lalu MENGISI-nya lewat papan (BoardAnalysis.tsx:103-124
 * append "\n\n<PGN>\n\n" ke berkas). Karena Maestro berjalan tanpa sistem
 * berkas, titik tulis satu-satunya yang jujur adalah layar File sendiri.
 *
 * @param {string} id
 * @param {string} pgn satu atau banyak blok partai
 * @returns {{ ok: boolean, pohon: object, jumlah?: number, alasan?: string }}
 */
export function isiBerkas(id, pgn) {
  const pohon = bacaPohon();
  const kini = pohon.berkas.find((item) => item.id === id);
  if (!kini) return { ok: false, alasan: "tidakAda", pohon };
  const teks = String(pgn ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
  if (teks && !pecahMultiPgn(teks).length)
    return { ok: false, alasan: "isi", pohon };
  const berikut = {
    ...pohon,
    berkas: pohon.berkas.map((item) =>
      item.id === id ? { ...item, pgn: teks } : item,
    ),
  };
  if (!tulisPohon(berikut)) return { ok: false, alasan: "gudang", pohon };
  return { ok: true, pohon: berikut, id, jumlah: pecahMultiPgn(teks).length };
}

/** Rantai nama folder dari akar ke `id`; `[]` untuk akar. */
export function jejak(pohon, id) {
  const rantai = [];
  let kini = id;
  const dikenal = new Set();
  while (kini && !dikenal.has(kini)) {
    dikenal.add(kini);
    const folder = pohon.folder.find((item) => item.id === kini);
    if (!folder) break;
    rantai.unshift(folder.nama);
    kini = folder.induk;
  }
  return rantai;
}

/**
 * Daftar partai dari isi PGN satu berkas (header saja — papan/notasi tetap
 * dibaca lewat `ambilPgnPartai`). Bentuk butir disamakan dengan `keButir`
 * `riwayatMain.js` agar baris daftar tidak perlu dua jalur render.
 */
export function partaiDariBerkas(berkas) {
  const blok = pecahMultiPgn(berkas?.pgn || "");
  return blok.map((pgn, nomor) => {
    const tag = (nama) =>
      new RegExp(`^\\s*\\[${nama}\\s+"([^"]*)"\\s*\\]`, "im").exec(pgn)?.[1] ||
      "";
    const waktu = Date.parse(
      tag("UTCDate") || (tag("Date") || "").replace(/\./g, "-") || "",
    );
    return {
      id: `${berkas.id}:${nomor}`,
      berkasId: berkas.id,
      putih: tag("White"),
      hitam: tag("Black"),
      hasil: tag("Result") || "*",
      waktu: Number.isFinite(waktu)
        ? waktu
        : Number(berkas.waktuBuat ?? Date.now()),
      timeControl: tag("TimeControl"),
      pembukaan: tag("Opening"),
      konteks: "",
      sumber: "pgn",
      pgn,
      buatan: true,
    };
  });
}

/** Jumlah partai sebuah berkas buatan pengguna (untuk lencana/baris pohon). */
export function jumlahPartai(berkas) {
  return pecahMultiPgn(berkas?.pgn || "").length;
}

/**
 * Anak langsung dari satu induk (atau akar), folder dulu lalu berkas, alfabetis.
 * Upstream menyusun pohon lewat `sortBy(name)` per level (`DirectoryTree.tsx:187`).
 */
export function anak(pohon, induk = null) {
  const banding = (a, b) =>
    a.nama.localeCompare(b.nama, "id", { numeric: true });
  return {
    folder: pohon.folder
      .filter((item) => (item.induk ?? null) === (induk ?? null))
      .sort(banding),
    berkas: pohon.berkas
      .filter((item) => (item.induk ?? null) === (induk ?? null))
      .sort(banding),
  };
}

/**
 * Pencocokan kueri pada pohon. Saat kueri aktif, SEMUA folder ikut terbuka
 * (persis `DirectoryTree.tsx:131-160`: `isFilteringActive` membuat folder selalu
 * dirender sebagai `expanded`), sehingga berkas yang cocok tidak pernah
 * tersembunyi di balik folder yang sedang ditutup.
 *
 * @returns {{ cocok: Set<string>, bukaSemua: boolean }}
 */
export function saring(pohon, kueri) {
  const teks = String(kueri ?? "")
    .trim()
    .toLowerCase();
  if (!teks) return { cocok: new Set(), bukaSemua: false };
  const cocok = new Set();
  for (const folder of pohon.folder) {
    if (folder.nama.toLowerCase().includes(teks)) cocok.add(folder.id);
  }
  // Folder yang memuat berkas/berkas bernama cocok ikut ditandai supaya barisnya
  // tidak hilang dari daftar saat difilter.
  for (const berkas of pohon.berkas) {
    if (!berkas.nama.toLowerCase().includes(teks)) continue;
    cocok.add(berkas.id);
    let kini = berkas.induk;
    const kenal = new Set();
    while (kini && !kenal.has(kini)) {
      kenal.add(kini);
      cocok.add(kini);
      kini = pohon.folder.find((item) => item.id === kini)?.induk ?? null;
    }
  }
  return { cocok, bukaSemua: true };
}
