/**
 * Klien Maia 3 di peramban — mengurus worker, unduhan 45 MB, dan cache.
 *
 * Pisah dari `maia3.js`: berkas itu murni matematika (bisa diuji Node),
 * berkas ini mengurus hal-hal yang hanya ada di peramban (Worker, IndexedDB,
 * fetch). Pemisahan ini juga menjaga bundle: onnxruntime-web TIDAK diimpor
 * di sini sama sekali — ia dimuat oleh worker lewat `importScripts`, jadi
 * 14 MB runtime-nya tidak pernah masuk ke bundle aplikasi.
 *
 * Satu instance dipakai bersama lewat `ambilMesinMaia()`: model hanya boleh
 * dimuat sekali per tab. Setelah tersimpan di IndexedDB, kunjungan berikutnya
 * langsung siap tanpa mengunduh ulang.
 */
import { berkasPublik, urlWorkerTepercaya } from "../../lib/asets.js";
import { RATING_BAKU, batasRating, contohLangkah, susunBatch, uraiBatch } from "./maia3.js";

/** Runtime dan model dimuat dari origin yang sama, termasuk base path static export. */
export const JALUR_ORT = berkasPublik("engine/maia3/ort/");
export const URL_MODEL_MAIA = berkasPublik("engine/maia3/maia3_simplified.onnx");
export const URL_PEKERJA_MAIA = berkasPublik("engine/maia3/maia-pekerja.js");

/**
 * Penanda versi cache. Naikkan bila berkas model diganti supaya cache lama
 * di peramban pemain dibuang dan model baru diunduh ulang.
 */
export const VERSI_MODEL_MAIA = "maia3-simplified-1";

/** Status yang mungkin dilaporkan ke UI. */
export const STATUS_MAIA = {
  IDLE: "idle",
  MENYIAPKAN: "menyiapkan",
  PERLU_UNDUH: "perluUnduh",
  MENGUNDUH: "mengunduh",
  SIAP: "siap",
  GAGAL: "gagal",
};

export class MesinMaia {
  constructor({ urlModel = URL_MODEL_MAIA, urlPekerja = URL_PEKERJA_MAIA, jalurOrt = JALUR_ORT, versi = VERSI_MODEL_MAIA } = {}) {
    this.urlModel = urlModel;
    this.urlPekerja = urlPekerja;
    this.jalurOrt = jalurOrt;
    this.versi = versi;

    this.pekerja = null;
    this.status = STATUS_MAIA.IDLE;
    this.progres = 0;
    this.galat = null;
    this.dariCache = false;

    this.pendengar = new Set();
    this.antrean = []; // { id, selesai, gagal }
    this.penunggu = []; // { cocok, selesai, gagal }
    this.berikutId = 1;
    this.janjiSiap = null;
    this.generasi = 0;
  }

  /** Ambil keadaan ringkas — dipakai hook React dan panel UI. */
  keadaan() {
    return { status: this.status, progres: this.progres, galat: this.galat, dariCache: this.dariCache };
  }

  /**
   * Daftarkan pemantau keadaan. Mengembalikan fungsi berhenti langganan.
   * Dipanggil setiap kali status/progres berubah (unduhan, siap, gagal).
   */
  langganan(fungsi) {
    this.pendengar.add(fungsi);
    fungsi(this.keadaan());
    return () => this.pendengar.delete(fungsi);
  }

  beriTahu() {
    for (const fungsi of this.pendengar) fungsi(this.keadaan());
  }

  aturKeadaan(status, tambahan = {}) {
    this.status = status;
    if (Number.isFinite(tambahan.progres)) this.progres = tambahan.progres;
    if (status === STATUS_MAIA.SIAP) this.progres = 100;
    if (tambahan.dariCache) this.dariCache = true;
    this.beriTahu();
    // Penunggu yang kondisinya sudah terpenuhi diselesaikan sekarang.
    const selesai = this.penunggu.filter((p) => p.cocok(status));
    this.penunggu = this.penunggu.filter((p) => !p.cocok(status));
    for (const p of selesai) p.selesai(status);
  }

  gagalkan(galat) {
    // Invalidate the old attempt before rejecting its waiters. A retry may start
    // from a subscriber, and its worker must not be caught by this cleanup.
    this.generasi++;
    this.janjiSiap = null;
    this.galat = galat instanceof Error ? galat.message : String(galat || "galat Maia");
    this.lepaskanPekerja();
    this.tolakPermintaan(new Error(this.galat));
    this.aturKeadaan(STATUS_MAIA.GAGAL);
  }

  tolakPermintaan(galat) {
    const menganggur = this.antrean;
    this.antrean = [];
    for (const p of menganggur) p.gagal(galat);
    const menunggu = this.penunggu;
    this.penunggu = [];
    for (const p of menunggu) p.gagal(galat);
  }

  lepaskanPekerja() {
    const pekerja = this.pekerja;
    this.pekerja = null;
    if (!pekerja) return;
    pekerja.onmessage = null;
    pekerja.onerror = null;
    pekerja.terminate();
  }

  buatPekerja() {
    if (this.pekerja) return this.pekerja;
    if (typeof Worker === "undefined") {
      throw new Error("Worker tidak tersedia di lingkungan ini");
    }
    const pekerja = new Worker(urlWorkerTepercaya(this.urlPekerja));
    pekerja.onmessage = (peristiwa) => {
      // A terminated worker can still have a queued message. It must not
      // complete a newer attempt or change its state.
      if (this.pekerja === pekerja) this.terima(peristiwa.data || {});
    };
    pekerja.onerror = (peristiwa) => {
      if (this.pekerja === pekerja) this.gagalkan(new Error(peristiwa?.message || "worker Maia berhenti"));
    };
    this.pekerja = pekerja;
    return pekerja;
  }

  terima(pesan) {
    if ("keadaan" === pesan.jenis) {
      this.aturKeadaan(pesan.status, { progres: pesan.progres, dariCache: pesan.dariCache });
      return;
    }
    if ("inferensi" === pesan.jenis) {
      const menunggu = this.antrean.find((p) => p.id === pesan.id);
      this.antrean = this.antrean.filter((p) => p.id !== pesan.id);
      if (menunggu) menunggu.selesai({ logitsLangkah: pesan.logitsLangkah, logitsNilai: pesan.logitsNilai });
      return;
    }
    if ("galat" === pesan.jenis) {
      const pesanGalat = new Error(pesan.pesan || "galat Maia");
      if (pesan.id !== undefined) {
        const menunggu = this.antrean.find((p) => p.id === pesan.id);
        this.antrean = this.antrean.filter((p) => p.id !== pesan.id);
        if (menunggu) menunggu.gagal(pesanGalat);
      } else {
        this.gagalkan(pesanGalat);
      }
    }
  }

  /** Tunggu sampai status memenuhi `cocok` (atau galat lebih dulu). */
  tungguStatus(cocok) {
    if (cocok(this.status)) return Promise.resolve(this.status);
    if (this.status === STATUS_MAIA.GAGAL) return Promise.reject(new Error(this.galat || "Maia gagal"));
    return new Promise((selesai, gagal) => {
      this.penunggu.push({ cocok, selesai, gagal });
    });
  }

  /**
   * Siapkan sampai model benar-benar bisa dipakai: mulai worker, pakai cache
   * bila ada, atau unduh 45 MB sambil melaporkan kemajuan lewat `langganan`.
   * Aman dipanggil berulang — janji yang sama dikembalikan.
   */
  siapkan() {
    if (this.status === STATUS_MAIA.SIAP && this.pekerja) return Promise.resolve(this.status);
    if (this.janjiSiap) return this.janjiSiap;
    const generasi = this.generasi;
    let pekerja = null;
    const janji = (async () => {
      pekerja = this.buatPekerja();
      this.galat = null;
      this.dariCache = false;
      this.aturKeadaan(STATUS_MAIA.MENYIAPKAN, { progres: 0 });
      pekerja.postMessage({
        jenis: "init",
        urlModel: this.urlModel,
        versiModel: this.versi,
        jalurOrt: this.jalurOrt,
      });
      const awal = await this.tungguStatus((s) => s === STATUS_MAIA.SIAP || s === STATUS_MAIA.PERLU_UNDUH);
      if (generasi !== this.generasi || pekerja !== this.pekerja) throw new Error("penyiapan Maia dibatalkan");
      if (awal === STATUS_MAIA.SIAP) return STATUS_MAIA.SIAP;
      pekerja.postMessage({ jenis: "unduh" });
      await this.tungguStatus((s) => s === STATUS_MAIA.SIAP);
      if (generasi !== this.generasi || pekerja !== this.pekerja) throw new Error("penyiapan Maia dibatalkan");
      return STATUS_MAIA.SIAP;
    })();
    this.janjiSiap = janji;
    // Clear a settled promise as well as a rejected one. Otherwise a later
    // retry receives the old, already-resolved promise and inherits `gagal`.
    janji.then(
      () => { if (this.janjiSiap === janji) this.janjiSiap = null; },
      (galat) => {
        if (this.janjiSiap === janji) this.janjiSiap = null;
        // If gagalkan/tamat already advanced the generation, this failure
        // belongs to the old attempt and must not tear down a new worker.
        if (generasi === this.generasi) this.gagalkan(galat);
      },
    );
    return janji;
  }

  /** Buang cache tersimpan (bobot 45 MB) di peramban pemain. */
  hapusCache() {
    if (!this.pekerja) return;
    this.pekerja.postMessage({ jenis: "hapus" });
    this.dariCache = false;
  }

  /**
   * Jalankan inferensi untuk sekumpulan posisi sekaligus.
   *
   * @param {string[]} daftarFen
   * @param {{rating?: number|number[], ratingLawan?: number|number[]}} [opsi]
   * @returns {Promise<Array<{kebijakan: object, menang: number, cp: number}>>}
   */
  async inferensi(daftarFen, { rating = RATING_BAKU, ratingLawan = null } = {}) {
    if (!Array.isArray(daftarFen) || !daftarFen.length) return [];
    const generasi = this.generasi;
    await this.siapkan();
    if (generasi !== this.generasi || !this.pekerja) throw new Error("mesin Maia sudah dilepas");
    const self = Array.isArray(rating) ? rating : Array(daftarFen.length).fill(rating);
    const oppo = Array.isArray(ratingLawan) ? ratingLawan : Array(daftarFen.length).fill(ratingLawan ?? rating);
    const berkas = susunBatch(daftarFen, self, oppo);

    // `tamat()` bisa berjalan di antara `siapkan()` di atas dan baris ini —
    // pemain berpindah mode tepat saat mesin sedang berpikir. Pekerja dibaca
    // sekali di sini supaya permintaan tidak pernah masuk antrean tanpa
    // pekerja yang bisa menjawabnya: janji terlantar seperti itu tidak ada
    // yang menunggu, dan gema galatnya baru muncul jauh di kemudian hari.
    const pekerja = this.pekerja;
    if (!pekerja) throw new Error("mesin Maia sudah dilepas");

    const id = this.berikutId++;
    const janji = new Promise((selesai, gagal) => {
      this.antrean.push({ id, selesai, gagal });
    });
    try {
      // ArrayBuffer dipindahkan (bukan disalin) supaya 45 MB bobot model tidak
      // ikut digandakan di memori setiap kali giliran mesin.
      pekerja.postMessage(
        {
          jenis: "inferensi",
          id,
          token: berkas.token.buffer,
          eloSelf: berkas.self.buffer,
          eloOppo: berkas.oppo.buffer,
          jumlah: berkas.jumlah,
        },
        [berkas.token.buffer, berkas.self.buffer, berkas.oppo.buffer]
      );
    } catch (galat) {
      // Kiriman gagal: cabut permintaannya supaya tidak ada janji yang
      // menggantung di antrean tanpa penjawab.
      this.antrean = this.antrean.filter((p) => p.id !== id);
      throw galat;
    }
    const keluaran = await janji;
    if (generasi !== this.generasi || pekerja !== this.pekerja) throw new Error("inferensi Maia dibatalkan");
    return uraiBatch(keluaran.logitsLangkah, keluaran.logitsNilai, berkas.posisi);
  }

  /**
   * Satu langkah Maia untuk satu posisi — bentuk yang dipakai mode
   * Manusia vs Mesin.
   *
   * @param {string} fen
   * @param {{rating?: number, ratingLawan?: number, ambilTeratas?: boolean,
   *   acak?: () => number}} [opsi]
   * @returns {Promise<{uci: string|null, kebijakan: object, menang: number,
   *   cp: number, rating: number}>}
   *   `uci` null hanya bila posisi sudah selesai (tidak ada langkah sah).
   */
  async cariLangkah(fen, opsi = {}) {
    const [hasil] = await this.inferensi([fen], opsi);
    if (!hasil) return { uci: null, kebijakan: {}, menang: 0.5, cp: 0, rating: batasRating(opsi.rating) };
    const uci = contohLangkah(hasil.kebijakan, { acak: opsi.acak, ambilTeratas: opsi.ambilTeratas });
    return { uci, ...hasil, rating: batasRating(opsi.rating ?? RATING_BAKU) };
  }

  /** Lepaskan worker. Model di IndexedDB tetap tersimpan. */
  tamat() {
    this.gagalkan(new Error("mesin Maia dihentikan"));
    // A subscriber can start a retry from the `gagal` notification. `tamat`
    // is final for this lifecycle, so invalidate that attempt and its worker
    // too instead of leaving a second worker alive behind the IDLE state.
    this.generasi++;
    this.janjiSiap = null;
    this.lepaskanPekerja();
    this.tolakPermintaan(new Error("mesin Maia dihentikan"));
    this.status = STATUS_MAIA.IDLE;
    this.progres = 0;
    this.janjiSiap = null;
    this.dariCache = false;
    // Mesin yang sengaja dilepas bukan mesin yang gagal: tanpa dibersihkan,
    // pemakaian berikutnya mewarisi pesan galat lama di `keadaan()`.
    this.galat = null;
    this.beriTahu();
  }
}

let tunggal = null;

/**
 * Instance bersama. Worker + sesi ONNX memakan ratusan megabita memori, jadi
 * seluruh aplikasi berbagi satu mesin; memanggil `tamat()` akan memaksa
 * unduh/unggah ulang dari cache pada pemakaian berikutnya.
 */
export function ambilMesinMaia(opsi) {
  if (!tunggal) tunggal = new MesinMaia(opsi);
  return tunggal;
}
