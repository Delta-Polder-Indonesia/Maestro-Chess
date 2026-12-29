/**
 * Pembungkus Stockfish (WebAssembly) untuk analisis catur di peramban.
 *
 * Mesin diambil dari berkas WebAssembly di `public/engine/` (Stockfish 16,
 * 16.1, 17.1, 18, 18.0.8, dan 19). Build satu utas tidak memerlukan
 * SharedArrayBuffer; loader mencari WASM dengan nama yang sama di folder
 * worker. URL menghormati base path static export.
 *
 * Komunikasi memakai protokol UCI lewat `postMessage` string. Perintah yang
 * dikirim sebelum engine siap otomatis ditampung oleh loader engine sendiri,
 * lalu dijalankan berurutan begitu "uciok"/"readyok" terbit.
 */

import { berkasPublik, urlWorkerTepercaya } from "../../lib/asets.js";

// Semua worker dan WASM-nya lokal, satu utas, dan dimuat sesuai permintaan.
const urlEngine = (namaBerkas) => berkasPublik(`engine/${namaBerkas}`);

const URL_ENGINE = urlEngine("stockfish-18-lite-single.js");
const URL_ENGINE_16 = urlEngine("stockfish-nnue-16-single.js");
const URL_ENGINE_16_1 = urlEngine("stockfish-16.1-lite-single.js");
const URL_ENGINE_17 = urlEngine("stockfish-17-lite-single.js");
const URL_ENGINE_18_0_8 = urlEngine("stockfish-18.0.8-lite-single.js");
const URL_WASM_18 = urlEngine("stockfish-18-lite-single.wasm");
const URL_ENGINE_19 = urlEngine("stockfish-19-lite-single.js");

export const DAFTAR_ENGINE = [
  { id: "stockfish-16", label: "Stockfish 16", url: URL_ENGINE_16, elo: "3.500" },
  { id: "stockfish-16.1-lite", label: "Stockfish 16.1 Lite", url: URL_ENGINE_16_1, elo: "3.500" },
  { id: "stockfish-17-lite", label: "Stockfish 17.1 Lite", url: URL_ENGINE_17, elo: "3.515" },
  { id: "stockfish-18-lite", label: "Stockfish 18 Lite", url: URL_ENGINE, elo: "3.530", saran: true },
  // 18.0.8 is the stockfish.js package version; its WASM is identical to 18 Lite.
  { id: "stockfish-18.0.8-lite", label: "Stockfish 18 Lite (JS 18.0.8)", url: URL_ENGINE_18_0_8, elo: "3.530", keterangan: "analisa.engine.paket1808" },
  { id: "stockfish-19-lite", label: "Stockfish 19 Lite", url: URL_ENGINE_19, elo: "3.550" },
];
// Bawaan tetap 18 supaya analisis yang sudah berjalan tidak berubah mesin.
export const ENGINE_BAKU = "stockfish-18-lite";

/** Cari konfigurasi engine berdasarkan id (fallback ke bawaan). */
export function cariEngine(id) {
  return DAFTAR_ENGINE.find((e) => e.id === id) ?? DAFTAR_ENGINE.find((e) => e.id === ENGINE_BAKU);
}

/** Ambil bilangan dari potongan baris UCI, mis. "depth 17" → 17. */
function angkaUci(baris, kunci) {
  const cocok = baris.match(new RegExp(`(?:^| )${kunci} (-?\\d+)`));
  return cocok ? Number(cocok[1]) : null;
}

/** Galat engine dengan kode stabil; pesan tetap memuat sebab yang dapat dibaca. */
function buatGalatEngine(pesan, kode, sebab) {
  const galat = sebab ? new Error(pesan, { cause: sebab }) : new Error(pesan);
  galat.code = kode;
  return galat;
}

export class EngineCatur {
  /**
   * @param {{url?: string, hash?: number, threads?: number}} [opsi]
   *   `url`  — URL skrip worker engine (default: Stockfish 18 Lite lokal),
   *   `hash` — ukuran tabel hash dalam MB (naikkan untuk analisis partai),
   *   `threads` — jumlah utas; build lokal di repo ini satu utas,
   *   `skill` — Skill Level Stockfish 0–20 (null = bawaan engine),
   *   `onError` — callback ketika worker gagal, termasuk saat pencarian.
   *   `batasSiapMs`, `batasDiamMs` — batas startup dan keheningan pencarian.
   */
  constructor({ url = URL_ENGINE, hash = 16, threads = 1, skill = null, limitStrength = false, elo = null, onError = null, batasSiapMs = 120_000, batasDiamMs = 120_000 } = {}) {
    this.url = url;
    this.hash = hash;
    this.threads = threads;
    this.skill = skill;
    // Batas kekuatan berbasis Elo (UCI_LimitStrength + UCI_Elo). Saat aktif,
    // Stockfish mengabaikan Skill Level dan bermain mendekati Elo target.
    this.limitStrength = Boolean(limitStrength);
    this.elo = elo;
    this.onError = onError;
    this.batasSiapMs = batasSiapMs;
    this.batasDiamMs = batasDiamMs;
    this.timerSiap = null;
    this.timerCari = null;
    this.worker = null;
    this.siap = false;
    this.janjiSiap = null;
    this.penyelesaiSiap = null;
    this.padaInfo = null; // callback info pencarian yang sedang berjalan
    this.statistikInfo = false; // metadata UCI hanya untuk pencarian yang memintanya
    this.padaSelesai = null; // callback bestmove pencarian yang sedang berjalan
    this.sedangCari = false;
    this.terakhir = null; // permintaan terbaru yang menunggu pencarian lama selesai
    this.infoTerakhir = null; // baris "info" berskor terakhir dari pencarian aktif
    this.multiPvAktif = 1; // nilai MultiPV yang sedang diset di engine
    this.barisPv = null; // Map peringkat→info saat pencarian MultiPV berjalan
  }

  /**
   * Muat worker + tunggu hingga engine siap ("uciok" lalu "readyok").
   * Aman dipanggil berulang: janji yang sama dikembalikan. Bila gagal
   * (mis. jaringan putus), keadaan direset sehingga percobaan ulang bisa
   * memuat ulang dari awal.
   */
  mulai() {
    if (this.janjiSiap) return this.janjiSiap;
    const janji = new Promise((selesai, gagal) => {
      let worker;
      try {
        // Loader 18.0.8 accepts a WASM URL in its fragment, so both
        // Stockfish 18 loaders share one byte-identical binary.
        const urlWorker = this.url === URL_ENGINE_18_0_8
          ? `${this.url}#${encodeURIComponent(URL_WASM_18)}` : this.url;
        worker = new Worker(urlWorkerTepercaya(urlWorker));
      } catch (galat) {
        gagal(galat);
        return;
      }
      this.worker = worker;
      this.penyelesaiSiap = { selesai, gagal };
      this.timerSiap = setTimeout(() => this.gagalkanWorker(buatGalatEngine(
        `engine tidak siap sebelum batas waktu (${this.batasSiapMs} ms): worker tidak mengirim readyok`,
        "ENGINE_TIMEOUT_SIAP",
      )), this.batasSiapMs);
      const workerSaatIni = worker;
      worker.onmessage = (e) => {
        if (this.worker !== workerSaatIni) return;
        this.terima(String(e.data));
      };
      worker.onerror = (galat) => {
        if (this.worker !== workerSaatIni) return;
        this.gagalkanWorker(buatGalatEngine(galat?.message || "worker engine gagal", "ENGINE_WORKER_GAGAL", galat));
      };
      // Perintah awal — engine menampungnya sendiri sampai siap.
      this.kirim("uci");
      this.kirim(`setoption name Hash value ${this.hash}`);
      this.kirim(`setoption name Threads value ${this.threads}`);
      if (this.skill !== null) this.kirim(`setoption name Skill Level value ${this.skill}`);
      // Batas Elo (opsional). UCI_LimitStrength selalu dikirim agar bisa mati;
      // UCI_Elo hanya saat aktif. Build lama tanpa opsi ini membalas
      // "No such option" dan pencarian tetap normal.
      this.kirim(`setoption name UCI_LimitStrength value ${this.limitStrength ? "true" : "false"}`);
      if (this.limitStrength && Number.isFinite(this.elo)) this.kirim(`setoption name UCI_Elo value ${this.elo}`);
      this.kirim("setoption name Ponder value false");
      // Tampilkan WDL (win/draw/loss permille) pada baris info. Dipakai fitur
      // anti-cheat untuk mengukur kehilangan peluang menang per langkah.
      // Build Stockfish lama yang tidak punya opsi ini hanya membalas
      // "No such option" dan pencarian tetap normal.
      this.kirim("setoption name UCI_ShowWDL value true");
      // Stockfish 16 defaults to the classical evaluator; newer Lite builds
      // always use NNUE and do not expose this option.
      if (this.url === URL_ENGINE_16) this.kirim("setoption name Use NNUE value true");
      this.kirim("isready");
    });
    // Kegagalan tidak boleh "lengket": tanpa ini, `janjiSiap` yang sudah
    // ditolak akan dikembalikan selamanya sehingga tombol "Coba lagi" di
    // panel pengaturan tidak pernah bisa memuat ulang engine.
    const dijaga = janji.catch((galat) => {
      if (this.janjiSiap === dijaga) this.janjiSiap = null;
      throw galat;
    });
    this.janjiSiap = dijaga;
    return dijaga;
  }

  /**
   * Ubah Skill Level tanpa membuat ulang worker. Nilai null berarti bawaan
   * Stockfish (20 = kekuatan penuh); worker yang belum dimuat memakai nilai
   * ini ketika `mulai()` mengirim setoption awal.
   */
  terapkanSkill(skill) {
    this.skill = skill;
    this.kirim(`setoption name Skill Level value ${skill === null ? 20 : skill}`);
  }

  /**
   * Ubah batas kekuatan Elo tanpa membuat ulang worker. `limitStrength` false
   * mematikan UCI_LimitStrength (Stockfish kembali ke kekuatan penuh / Skill
   * Level); true mengirim UCI_Elo bila nilainya sah. Worker yang belum dimuat
   * memakai nilai ini saat `mulai()` mengirim setoption awal.
   */
  terapkanElo({ limitStrength, elo }) {
    if (typeof limitStrength === "boolean") this.limitStrength = limitStrength;
    if (Number.isFinite(elo)) this.elo = elo;
    this.kirim(`setoption name UCI_LimitStrength value ${this.limitStrength ? "true" : "false"}`);
    if (this.limitStrength && Number.isFinite(this.elo)) this.kirim(`setoption name UCI_Elo value ${this.elo}`);
  }

  /** Resolve all waiters on a worker error, including errors reported as UCI text. */
  gagalkanWorker(galat) {
    const penyelesai = this.penyelesaiSiap;
    this.penyelesaiSiap = null;
    this.gagalkanPencarian(galat);
    this.tamat();
    try { this.onError?.(galat); } catch { /* cleanup must not depend on the callback */ }
    if (penyelesai) penyelesai.gagal(galat);
  }

  /**
   * Batalkan pencarian yang menunggu karena engine mati/di-terminate.
   * Tanpa ini janji `cari()` tidak pernah selesai dan pemanggil (analisis
   * partai) berhenti di tengah jalan tanpa pesan apa pun.
   */
  gagalkanPencarian(galat) {
    clearTimeout(this.timerCari);
    this.timerCari = null;
    const selesai = this.padaSelesai;
    const tertunda = this.terakhir;
    this.padaInfo = null;
    this.padaSelesai = null;
    this.terakhir = null;
    this.sedangCari = false;
    if (selesai) selesai("", null, galat ?? new Error("engine berhenti"));
    if (tertunda?.padaSelesai) tertunda.padaSelesai("", null, galat ?? new Error("engine berhenti"));
  }

  kirim(perintah) {
    if (this.worker) this.worker.postMessage(perintah);
  }

  awasiPencarian() {
    clearTimeout(this.timerCari);
    this.timerCari = setTimeout(() => this.gagalkanWorker(buatGalatEngine(
      `pencarian engine tidak merespons (diam ${this.batasDiamMs} ms)`,
      "ENGINE_TIMEOUT_CARI",
    )), this.batasDiamMs);
  }

  terima(baris) {
    if (this.sedangCari && baris.startsWith("info ")) this.awasiPencarian();
    // Stockfish 16 reports a missing/corrupt NNUE as text, not onerror, and
    // can still send readyok afterwards. Without this the first search hangs.
    if (/failed to download eval file|network file was not loaded successfully/i.test(baris)) {
      this.gagalkanWorker(buatGalatEngine(`engine gagal memuat NNUE (eval file): ${baris}`, "ENGINE_NNUE_GAGAL"));
      return;
    }
    if (baris === "readyok") {
      if (!this.siap && this.penyelesaiSiap) {
        this.siap = true;
        clearTimeout(this.timerSiap);
        this.timerSiap = null;
        this.penyelesaiSiap.selesai();
        this.penyelesaiSiap = null;
      }
      return;
    }

    if (baris.startsWith("info ")) {
      const adaBatas = baris.includes(" lowerbound ") || baris.includes(" upperbound ");
      const cp = angkaUci(baris, "cp");
      const mate = angkaUci(baris, "mate");
      if (cp === null && mate === null) return;
      const pv = (baris.split(" pv ")[1] || "")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 14);
      /*
       * MultiPV: engine menerbitkan satu baris info per baris PV
       * (`multipv 1..N`). Peringkat tanpa `multipv` berarti 1 (engine
       * lama/opsi mati). WDL (permille win/draw/loss dari sudut pihak yang
       * bergilir) hanya ada bila UCI_ShowWDL aktif.
       */
      const peringkat = angkaUci(baris, "multipv") ?? 1;
      const cocokWdl = baris.match(/ wdl (\d+) (\d+) (\d+)(?: |$)/);
      const wdl = cocokWdl ? [Number(cocokWdl[1]), Number(cocokWdl[2]), Number(cocokWdl[3])] : null;
      const info = { kedalaman: angkaUci(baris, "depth") ?? 0, cp, mate, pv, adaBatas };
      if (this.statistikInfo) {
        info.waktuMs = angkaUci(baris, "time");
        info.nodes = angkaUci(baris, "nodes");
        info.nps = angkaUci(baris, "nps");
        info.wdl = wdl;
      }

      // Rekam semua peringkat saat pencarian MultiPV — entri peringkat sama
      // ditimpa agar yang tersisa adalah batch terdalam sebelum "bestmove".
      if (this.barisPv) {
        this.barisPv.set(peringkat, { peringkat, cp, mate, pv, wdl, adaBatas });
      }

      // Skor terakhir dipakai fitur Analisa (lihat `cari`). Hanya baris
      // PERINGKAT 1 yang boleh mengisi `infoTerakhir` — pada MultiPV, baris
      // peringkat terakhir justru yang terburuk. Baris dengan batas
      // lower/upperbound hanya dipakai bila belum ada baris PV yang bersih.
      const peringkatPertama = peringkat === 1;
      if (peringkatPertama && (!adaBatas || !this.infoTerakhir)) this.infoTerakhir = info;
      // Hanya baris berguna untuk panah: punya langkah pv dan bukan batas.
      // Alur MultiPV tidak meneruskan baris peringkat 2+ ke callback panah.
      if (this.padaInfo && peringkatPertama && !adaBatas && pv.length) this.padaInfo(info);
      return;
    }

    if (baris.startsWith("bestmove")) {
      clearTimeout(this.timerCari);
      this.timerCari = null;
      const uci = (baris.split(/\s+/)[1] || "").trim();
      this.sedangCari = false;
      const selesai = this.padaSelesai;
      const info = this.infoTerakhir;
      // Kumpulkan hasil MultiPV (terurut peringkat, baris bersih saja) lalu
      // kembalikan opsi ke MultiPV 1 supaya pencarian berikutnya — milik
      // pemanggil lain — tidak ikut terpengaruh.
      const daftarPv = this.barisPv
        ? [...this.barisPv.values()].filter((x) => !x.adaBatas && x.pv.length).sort((a, b) => a.peringkat - b.peringkat)
        : null;
      this.barisPv = null;
      if (this.multiPvAktif !== 1) {
        this.kirim("setoption name MultiPV value 1");
        this.multiPvAktif = 1;
      }
      this.padaInfo = null;
      this.padaSelesai = null;
      if (selesai) selesai(uci, info, undefined, daftarPv);
      // Bila ada permintaan yang lebih baru menunggu, jalankan sekarang.
      if (this.terakhir) {
        const baru = this.terakhir;
        this.terakhir = null;
        this.jalankan(baru);
      }
    }
  }

  /**
   * Minta analisis satu posisi FEN. Bila pencarian lain sedang berjalan,
   * pencarian lama dihentikan dan permintaan ini dijalankan tepat setelah
   * engine menerbitkan "bestmove" (posisi tidak boleh ditukar di tengah
   * pencarian). Permintaan yang datang berikutnya selalu menggantikan yang
   * sebelumnya sehingga hanya analisis terbaru yang ditampilkan.
   */
  analisis(fen, { movetime = 800, kedalaman = null, nodes = null, multiPv = 1, padaInfo, padaSelesai, statistikInfo = false }) {
    const permintaan = { fen, movetime, kedalaman, nodes, multiPv, padaInfo, padaSelesai, statistikInfo };
    if (this.sedangCari) {
      // Permintaan lama yang belum sempat jalan digantikan — pemanggilnya
      // harus diberi tahu, kalau tidak janji `cari()` miliknya menggantung
      // selamanya (ini yang membuat analisis berhenti diam-diam saat
      // pengguna mengetuk beberapa langkah dengan cepat).
      const digantikan = this.terakhir;
      this.terakhir = permintaan;
      if (digantikan?.padaSelesai) {
        digantikan.padaSelesai("", null, new Error("permintaan digantikan"));
      }
      this.kirim("stop");
    } else {
      this.jalankan(permintaan);
    }
  }

  /**
   * Satu pencarian, satu janji (promise) — bentuk yang dipakai fitur Analisa
   * saat menelusuri seluruh partai langkah demi langkah. Beresolusi begitu
   * engine menerbitkan "bestmove"; hasilnya ikut membawa baris "info"
   * terakhir sehingga pemanggil tidak perlu memantau pesan worker sendiri.
   *
   * @returns {Promise<{uci: string, info: object|null, daftarPv: object[]|null}>}
   *   `daftarPv` hanya terisi bila `multiPv > 1`: daftar kandidat
   *   `{ peringkat, cp, mate, pv, wdl }` terurut peringkat (baris bersih).
   */
  cari({ fen, kedalaman = 12, movetime = null, nodes = null, multiPv = 1, padaInfo, statistikInfo = false }) {
    return new Promise((selesai, gagal) => {
      this.analisis(fen, {
        kedalaman,
        movetime,
        nodes,
        multiPv,
        padaInfo,
        statistikInfo,
        padaSelesai: (uci, info, galat, daftarPv) => {
          if (galat) gagal(galat);
          else selesai({ uci, info: info ?? null, daftarPv: daftarPv ?? null });
        },
      });
    });
  }

  jalankan({ fen, movetime, kedalaman, nodes = null, multiPv = 1, padaInfo, padaSelesai, statistikInfo = false }) {
    this.statistikInfo = statistikInfo;
    this.padaInfo = padaInfo;
    this.padaSelesai = padaSelesai;
    this.sedangCari = true;
    this.awasiPencarian();
    this.infoTerakhir = null;
    // Rekam baris MultiPV hanya bila diminta lebih dari satu kandidat.
    this.barisPv = multiPv > 1 ? new Map() : null;
    // Opsi MultiPV dikirim tepat sebelum `go` (pencarian serial dalam satu
    // worker, jadi aman) dan dikembalikan ke 1 pada handler "bestmove".
    if (multiPv !== this.multiPvAktif) {
      this.kirim(`setoption name MultiPV value ${multiPv}`);
      this.multiPvAktif = multiPv;
    }
    this.kirim(`position fen ${fen}`);
    // Batas boleh lebih dari satu: engine berhenti pada batas pertama
    // yang tercapai (mis. depth 12 atau movetime 4000 ms atau nodes 250000).
    const batas = [];
    if (kedalaman) batas.push(`depth ${kedalaman}`);
    if (movetime) batas.push(`movetime ${movetime}`);
    if (nodes) batas.push(`nodes ${nodes}`);
    this.kirim(`go ${batas.length ? batas.join(" ") : `movetime ${movetime || 800}`}`);
  }

  /** Buang tabel hash — panggil saat memulai analisis partai yang baru. */
  gameBaru() {
    this.setop();
    this.kirim("ucinewgame");
    this.kirim("isready");
  }

  /** Hentikan pencarian aktif tanpa menjadwalkan permintaan baru. */
  setop() {
    const tertunda = this.terakhir;
    this.terakhir = null;
    if (tertunda?.padaSelesai) tertunda.padaSelesai("", null, new Error("pencarian dibatalkan"));
    if (this.sedangCari) this.kirim("stop");
  }

  /** Buang worker sepenuhnya (dipakai saat komponen dilepas). */
  tamat() {
    clearTimeout(this.timerSiap);
    this.timerSiap = null;
    this.setop();
    // Pastikan Promise startup tidak menggantung: tolak penunggu `readyok`
    // secara deterministik sebelum worker dibuang. Tanpa ini, `mulai()`
    // yang masih menunggu `readyok` akan menggantung selamanya ketika
    // `gantiEngine()` dipanggil sebelum startup selesai.
    const pendingSiap = this.penyelesaiSiap;
    if (pendingSiap) {
      this.penyelesaiSiap = null;
      pendingSiap.gagal(new Error("engine dihentikan"));
    }
    // Lepaskan penunggu SEBELUM worker dibuang, kalau tidak `cari()` yang
    // sedang berjalan tidak akan pernah beresolusi.
    this.gagalkanPencarian(new Error("engine dihentikan"));
    if (this.worker) {
      this.worker.terminate();
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker = null;
    }
    this.siap = false;
    this.janjiSiap = null;
    this.penyelesaiSiap = null;
    this.padaInfo = null;
    this.padaSelesai = null;
    this.sedangCari = false;
    this.terakhir = null;
    this.infoTerakhir = null;
    this.barisPv = null;
    this.multiPvAktif = 1;
  }
}
