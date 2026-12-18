import { berkasPublik, urlWorkerTepercaya } from "../../lib/asets.js";

// Klien pekerja aturan varian (Fairy-Stockfish lewat ffish.js). Seluruh
// keputusan papan berjalan di dalam pekerja; di sini hanya ada penantian
// perintah dan penanganan galat. Pekerja dibuat melalui pabrik yang bisa
// disuntikkan agar uji tidak membutuhkan browser.

/**
 * Buat klien baru dengan satu pekerja aturan.
 * @param {{ buatPekerja?: () => Worker }} opsional pabrik pekerja (uji memakai
 *   pekerja palsu); bila kosong memakai pekerja `engine/ffish-pekerja.js`.
 */
export function buatKlienAturan({ buatPekerja } = {}) {
  const pekerja = (buatPekerja ?? (() => new Worker(urlWorkerTepercaya(berkasPublik("engine/ffish-pekerja.js")))))();
  let berikutnya = 0;
  let tertutup = false;
  const menunggu = new Map();
  let resolveSiap;
  let rejectSiap;
  const siap = new Promise((resolve, reject) => {
    resolveSiap = resolve;
    rejectSiap = reject;
  });

  const tanganiGagal = (pesan) => {
    rejectSiap(new Error(pesan));
    for (const { reject } of menunggu.values()) reject(new Error(pesan));
    menunggu.clear();
  };

  pekerja.onmessage = (event) => {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.jenis === "siap") {
      resolveSiap();
      return;
    }
    if (data.jenis === "gagal") {
      tanganiGagal(String(data.galat || "pekerja aturan gagal"));
      return;
    }
    const janji = menunggu.get(data.id);
    if (!janji) return;
    menunggu.delete(data.id);
    if (data.galat) janji.reject(new Error(String(data.galat)));
    else janji.resolve(data.hasil);
  };
  pekerja.onerror = (galat) => {
    tanganiGagal(galat?.message || "pekerja aturan gagal");
  };

  function kirim(jenis, isi) {
    if (tertutup) return Promise.reject(new Error("pekerja aturan ditutup"));
    const id = ++berikutnya;
    return siap.then(
      () =>
        new Promise((resolve, reject) => {
          if (tertutup) {
            reject(new Error("pekerja aturan ditutup"));
            return;
          }
          menunggu.set(id, { resolve, reject });
          pekerja.postMessage({ id, jenis, ...isi });
        })
    );
  }

  return {
    siap,
    /** Partai baru → { gid, snap }. */
    buat(mesin, fen) {
      return kirim("buat", { mesin, fen });
    },
    /** Dorong satu langkah UCI → { snap, pindah }. */
    langkah(gid, uci) {
      return kirim("langkah", { gid, uci });
    },
    /** Mundur n langkah → { snap }. */
    mundur(gid, n) {
      return kirim("mundur", { gid, n });
    },
    /** Bebaskan papan di pekerja. */
    hapus(gid) {
      return kirim("hapus", { gid });
    },
    /** Tutup pekerja (pemakaian satu sesi berakhir). */
    tutup() {
      tertutup = true;
      pekerja.terminate?.();
      tanganiGagal("pekerja aturan ditutup");
    },
  };
}

let klienBersama;

/** Klien tunggal selama sesi halaman — pekerja & WASM dimuat sekali saja. */
export function klienAturan() {
  if (!klienBersama) klienBersama = buatKlienAturan();
  return klienBersama;
}
