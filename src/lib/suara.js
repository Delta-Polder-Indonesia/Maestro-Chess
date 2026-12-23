/**
 * Suara papan bersama — dipakai Papan Interaktif, Teka-Teki, dan Analisa.
 *
 * Sumber bunyi: berkas Lichess MP3 di `public/sounds/standard/` (set standar),
 * `public/sounds/klasik/` (set Maestro lama, sudah dideduplikasi), dan
 * `public/sounds/<koleksi>/` (koleksi tema).
 * Berkasnya dimuat sesuai kebutuhan lalu disimpan di memori.
 *
 * Cara mainnya memakai Web Audio API (fetch → decodeAudioData → AudioBuffer),
 * bukan elemen <audio>, karena:
 *   - langkah cepat beruntun tidak saling memotong (tiap bunyi punya sumber
 *     sendiri, sementara satu elemen <audio> harus di-rewind dulu);
 *   - tidak ada jeda `play()` yang mengembalikan Promise dan bisa ditolak.
 * Bila peramban tidak punya Web Audio, modul jatuh ke HTMLAudioElement; bila
 * itu pun gagal, semua panggilan jadi noop — papan tidak boleh rusak hanya
 * karena bunyi.
 *
 * LISENSI: bunyi Lichess dilisensikan AGPL-3.0 (lihat ATTRIBUTIONS).
 */

import { useCallback, useEffect, useState } from "react";

import { berkasPublik } from "./asets.js";
import { antrekanLatar } from "./waktuSenggang.js";

/** Kunci localStorage untuk sakelar suara (dipakai bersama semua papan). */
const KUNCI_SIMPAN = "maestro-suara-papan";

/** Nama bunyi = nama berkas di `public/sounds/standard/` tanpa `.mp3`. */
export const SUARA = {
  langkahSendiri: "move-self",
  langkahLawan: "move-opponent",
  makan: "capture",
  rokade: "castle",
  skak: "move-check",
  promosi: "promote",
  ilegal: "illegal",
  mulai: "game-start",
  selesai: "game-end",
  menang: "game-win",
  kalah: "game-lose",
  remis: "game-draw",
  klik: "click",
  notifikasi: "notify",
  tesSuara: "soundcheck",
  tekaTekiBenar: "puzzle-correct",
  tekaTekiSalah: "puzzle-wrong",
  tekaTekiTuntas: "lesson-pass",
  prestasi: "achievement",
  waktuSedikit: "tenseconds",
};

/** Bunyi yang dipanaskan lebih dulu supaya langkah pertama tidak telat. */
const INTI = [
  SUARA.langkahSendiri,
  SUARA.langkahLawan,
  SUARA.makan,
  SUARA.rokade,
  SUARA.skak,
  SUARA.ilegal,
];

/** Kekerasan relatif tiap bunyi. */
const VOLUME = {
  [SUARA.langkahLawan]: 0.9,
  [SUARA.ilegal]: 0.7,
  [SUARA.klik]: 0.6,
  [SUARA.tekaTekiTuntas]: 0.8,
  [SUARA.prestasi]: 0.8,
};

const VOLUME_UTAMA = 0.7;

// Master volume pengguna (0..1), sumber tunggal "1 pintu" untuk kekerasan
// suara. Default 1 = perilaku semula (VOLUME_UTAMA yang berlaku). Disetel
// oleh layar Pengaturan Analisa lewat `aturVolumePengguna`; balancing relatif
// tiap bunyi (VOLUME) tetap dipertahankan karena hanya dikalikan, bukan diganti.
let VOLUME_PENGGUNA = 1;
let SUARA_AKTIF = true;
let generasiPemutaran = 0;

/** Membatalkan pemutaran tertunda saat suara dinonaktifkan. */
export function aturSuaraAktif(aktif) {
  if (SUARA_AKTIF && !aktif) generasiPemutaran++;
  SUARA_AKTIF = Boolean(aktif);
}

/** Setel master volume pengguna (0..1). Nilai di luar rentang dijepit. */
export function aturVolumePengguna(nilai) {
  const angka = Number(nilai);
  VOLUME_PENGGUNA = Number.isFinite(angka) ? Math.min(1, Math.max(0, angka)) : 1;
}

/** Baca master volume pengguna saat ini (untuk uji/inspeksi). */
export function bacaVolumePengguna() {
  return VOLUME_PENGGUNA;
}

// Koleksi suara pengguna (adopsi En Croissant SoundSelect, "1 pintu" lewat
// Pengaturan Analisa). "standard" = set Lichess lengkap di
// public/sounds/standard/; "klasik" = set Maestro lama di public/sounds/klasik/
// (satu berkas dipakai bersama beberapa peristiwa); koleksi lain hanya
// menyediakan bunyi langkah/makan/skak/rokade (Move/Capture/Check/Castles dari
// set Lichess yang didistribusikan En Croissant) — peristiwa lain (ilegal,
// mulai/selesai partai, klik, teka-teki, ...) tetap memakai suara standar.
const KOLEKSI_TERSEDIA = new Set(["standard", "klasik", "futuristic", "lisp", "nes", "piano", "robot", "sfx", "woodland"]);
// Nama peristiwa papan → nama berkas dalam koleksi. "Castles" hanya ada di
// koleksi lisp; koleksi lain jatuh kembali ke Move untuk rokade.
const PETA_KOLEKSI = {
  [SUARA.langkahSendiri]: "Move",
  [SUARA.langkahLawan]: "Move",
  [SUARA.makan]: "Capture",
  [SUARA.rokade]: "Castles",
  [SUARA.skak]: "Check",
  [SUARA.promosi]: "Move",
};
// Peta koleksi "klasik" (set Maestro lama). Berkasnya sudah dideduplikasi:
// bunyi yang dulu disalin ke lima berkas (move-self/move-opponent/castle/
// move-check/promote) kini satu berkas "move". Tanda mulai/selesai selalu
// memakai MP3 standar; peristiwa tanpa padanan juga memakai set standar.
const PETA_KLASIK = {
  [SUARA.langkahSendiri]: "move",
  [SUARA.langkahLawan]: "move",
  [SUARA.rokade]: "move",
  [SUARA.skak]: "move",
  [SUARA.promosi]: "move",
  [SUARA.makan]: "capture",
  [SUARA.ilegal]: "illegal",
};
let KOLEKSI_PENGGUNA = "standard";
let generasiKoleksi = 0;

/**
 * Setel koleksi suara aktif. Nilai tak dikenal jatuh ke "standard". Saat
 * koleksi berubah, cache byte/buffer/elemen dibuang supaya bunyi berikutnya
 * memuat berkas koleksi baru (pemuatan malas, tanpa membuat AudioContext).
 */
export function aturKoleksiPengguna(nilai) {
  const baru = KOLEKSI_TERSEDIA.has(nilai) ? nilai : "standard";
  if (baru === KOLEKSI_PENGGUNA) return;
  KOLEKSI_PENGGUNA = baru;
  generasiKoleksi++;
  byteCache.clear();
  bufferCache.clear();
  elemenCache.clear();
}

/** Baca koleksi suara aktif (untuk uji/inspeksi). */
export function bacaKoleksiPengguna() {
  return KOLEKSI_PENGGUNA;
}

/**
 * URL publik satu bunyi menurut koleksi aktif. Diekspor untuk uji/inspeksi:
 * set standar dan peristiwa tanpa padanan koleksi selalu ke
 * /sounds/standard/<nama>.mp3; "klasik" memakai berkas bersama di
 * /sounds/klasik/.
 */
export function alamatSuara(nama) {
  // Tanda mulai/selesai selalu memakai MP3 standar yang sama di seluruh fitur.
  if (nama === SUARA.mulai || nama === SUARA.selesai) return berkasPublik(`/sounds/standard/${nama}.mp3`);
  if (KOLEKSI_PENGGUNA === "standard") return berkasPublik(`/sounds/standard/${nama}.mp3`);
  const berkas = KOLEKSI_PENGGUNA === "klasik" ? PETA_KLASIK[nama] : PETA_KOLEKSI[nama];
  if (!berkas) return berkasPublik(`/sounds/standard/${nama}.mp3`);
  const khusus = berkas === "Castles" && KOLEKSI_PENGGUNA !== "lisp" ? "Move" : berkas;
  return berkasPublik(`/sounds/${KOLEKSI_PENGGUNA}/${khusus}.mp3`);
}

// Reuse Maestro's existing, attributed Lichess sound set.
const alamat = alamatSuara;

/* ------------------------------------------------------------------ mesin */

let ctx = null;
let webAudioMati = false;
const byteCache = new Map(); // nama → Promise<ArrayBuffer | null> (unduhan hangat)
const bufferCache = new Map(); // nama → AudioBuffer | Promise<AudioBuffer> (decoded)
const elemenCache = new Map(); // nama → HTMLAudioElement (jalur cadangan)

function konteksAudio() {
  if (typeof window === "undefined" || webAudioMati) return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    webAudioMati = true;
    return null;
  }
  try {
    // AudioContext sengaja TIDAK dibuat saat pemanasan halaman: peramban
    // menolak memulainya tanpa user gesture dan menulis peringatan autoplay.
    // Konteks dibuat pada GESTUR PERTAMA pemakai (lihat `pasangHangatAudio`)
    // supaya pembuatan konteks + decode bunyi inti (±1 dtk) tidak lagi
    // membebani klik langkah pertama; resume tetap di `bunyikan`.
    ctx ||= new AudioCtx();
  } catch {
    webAudioMati = true;
    return null;
  }
  return ctx;
}

/**
 * Pasang pemanasan audio sekali di gestur pertama (pointerdown/keydown).
 * Pembuatan konteks, `resume`, dan decode bunyi inti pindah ke sini —
 * pekerjaan berat yang dulu berjalan di dalam handler klik langkah pertama
 * (terukur ±1,1 detik blokir main thread) sehingga luncuran bidak tidak
 * lagi menunggunya. Kebijakan autoplay tetap terpenuhi: semuanya terjadi
 * di dalam gestur.
 */
function pasangHangatAudio() {
  if (typeof window === "undefined" || window.__maestroHangatAudio) return;
  window.__maestroHangatAudio = true;
  const hangat = () => {
    window.removeEventListener("pointerdown", hangat, true);
    window.removeEventListener("keydown", hangat, true);
    const audio = konteksAudio();
    if (!audio) return;
    if (audio.state === "suspended") audio.resume().catch(() => {});
    for (const nama of INTI) muat(nama);
  };
  window.addEventListener("pointerdown", hangat, true);
  window.addEventListener("keydown", hangat, true);
}

/**
 * Unduh byte MP3 sekali lalu simpan di memori. Bisa dipanggil kapan saja
 * (termasuk saat pemanasan halaman) karena tidak butuh AudioContext. Gagal
 * unduh → null dan entrinya dibuang supaya pemanggilan berikutnya mencoba lagi.
 */
function unduh(nama) {
  if (!byteCache.has(nama)) {
    const generasi = generasiKoleksi;
    const janji = fetch(alamat(nama))
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
    byteCache.set(
      nama,
      janji.then((data) => {
        if (!data && generasi === generasiKoleksi) byteCache.delete(nama);
        return data;
      })
    );
  }
  return byteCache.get(nama);
}

function muat(nama) {
  // Memanggil konteksAudio() di sini artinya AudioContext baru dibuat pada
  // pemutaran pertama (umumnya di dalam user gesture), bukan saat halaman dimuat.
  const audio = konteksAudio();
  if (!audio) return null;
  const tersimpan = bufferCache.get(nama);
  if (tersimpan) return tersimpan;

  const generasi = generasiKoleksi;
  const janji = unduh(nama)
    .then((data) => {
      if (!data) throw new Error(`suara ${nama}: unduhan kosong`);
      return audio.decodeAudioData(data);
    })
    .then((buffer) => {
      if (generasi === generasiKoleksi) bufferCache.set(nama, buffer);
      return buffer;
    })
    .catch(() => {
      // Gagal unduh/decode: jangan cache kegagalan selamanya, cukup diamkan.
      if (generasi === generasiKoleksi) {
        bufferCache.delete(nama);
        byteCache.delete(nama);
      }
      return null;
    });

  bufferCache.set(nama, janji);
  return janji;
}

function bunyikan(buffer, volume) {
  const audio = konteksAudio();
  if (!audio || !buffer) return;
  // Resume ditaruh tepat sebelum pemutaran (bukan saat pembuatan konteks):
  // dipanggil dari handler langkah sehingga mendapat izin autoplay dari
  // user gesture, sekaligus menghindari peringatan berulang saat load awal.
  if (audio.state === "suspended") {
    audio.resume().catch(() => {});
  }
  const sumber = audio.createBufferSource();
  sumber.buffer = buffer;
  const gain = audio.createGain();
  gain.gain.value = volume;
  sumber.connect(gain).connect(audio.destination);
  sumber.start(0);
}

/** Jalur cadangan untuk peramban tanpa Web Audio. */
function bunyikanElemen(nama, volume) {
  if (typeof Audio === "undefined") return;
  try {
    let contoh = elemenCache.get(nama);
    if (!contoh) {
      contoh = new Audio(alamat(nama));
      contoh.preload = "auto";
      elemenCache.set(nama, contoh);
    }
    const putar = contoh.cloneNode();
    putar.volume = Math.min(1, Math.max(0, volume));
    const hasil = putar.play();
    if (hasil && typeof hasil.catch === "function") hasil.catch(() => {});
  } catch {
    /* diamkan */
  }
}

/* ------------------------------------------------------------------- API  */

/**
 * Bunyikan satu suara. Aman dipanggil kapan saja: kalau berkasnya belum
 * termuat, ia dimuat dulu lalu dibunyikan (hanya kali pertama yang telat).
 */
export function mainkanSuara(nama, { volume, boleh } = {}) {
  if (!nama || typeof window === "undefined" || !SUARA_AKTIF || (boleh && !boleh())) return;
  const generasi = generasiPemutaran;
  const koleksi = generasiKoleksi;
  const putar = (buffer, fallback = false) => {
    if (!SUARA_AKTIF || generasi !== generasiPemutaran || koleksi !== generasiKoleksi || (boleh && !boleh())) return;
    const keras = (volume ?? VOLUME[nama] ?? 1) * VOLUME_UTAMA * VOLUME_PENGGUNA;
    if (keras <= 0) return;
    try {
      if (fallback) bunyikanElemen(nama, keras);
      else bunyikan(buffer, keras);
    } catch { /* audio tidak boleh mengganggu papan */ }
  };
  const audio = konteksAudio();
  if (!audio) { putar(null, true); return; }
  const hasil = muat(nama);
  if (!hasil) { putar(null, true); return; }
  if (typeof hasil.then === "function") {
    hasil.then((buffer) => putar(buffer, !buffer));
    return;
  }
  putar(hasil);
}

/**
 * Panaskan berkas suara (unduh byte-nya saja) supaya pemutaran pertama tidak
 * telat menunggu jaringan. Dipanggil sekali saat halaman papan dipasang; tanpa
 * argumen memuat set inti. AudioContext dan decode ditunda sampai bunyi pertama,
 * sehingga peramban tidak memblokir / memperingatkan soal kebijakan autoplay.
 */
export function panaskanSuara(daftar = INTI) {
  if (typeof window === "undefined") return Promise.resolve();
  // Janji unduhan dikembalikan supaya penjadwal latar (`antrekanLatar`) tahu
  // kapan pemanasan benar-benar selesai. Kalau fungsi ini mengembalikan
  // undefined, antrean menganggapnya selesai seketika dan pemanasan set bidak
  // ikut berjalan bersamaan — puluhan permintaan yang berebut bandwidth.
  return Promise.all(daftar.map((nama) => unduh(nama)));
}

/**
 * Pilih bunyi yang cocok untuk satu langkah chess.js.
 *
 * @param {object} pindah hasil `game.move(...)` (punya `flags`, `captured`).
 * @param {object} game   posisi SESUDAH langkah (untuk cek skak/akhir).
 * @param {{lawan?: boolean}} opsi `lawan: true` bila langkah dijalankan
 *        komputer/solusi, bukan oleh pengguna.
 */
export function suaraLangkah(pindah, game, { lawan = false, akhir = false } = {}) {
  if (!pindah) return SUARA.ilegal;
  const flags = pindah.flags || "";
  try {
    if (akhir || game?.isCheckmate?.()) return SUARA.selesai;
    if (game?.isGameOver?.()) return SUARA.remis;
    if (game?.isCheck?.()) return SUARA.skak;
  } catch {
    /* posisi tidak dapat dibaca — pakai bunyi langkah biasa */
  }
  if (flags.includes("p") || pindah.promotion || /=([QRBN])/.test(pindah.san || "")) return SUARA.promosi;
  if (flags.includes("k") || flags.includes("q") || pindah.castle) return SUARA.rokade;
  if (flags.includes("c") || flags.includes("e") || pindah.captured) return SUARA.makan;
  return lawan ? SUARA.langkahLawan : SUARA.langkahSendiri;
}

/** Gabungan `suaraLangkah` + `mainkanSuara` — pemakaian paling umum. */
export function mainkanSuaraLangkah(pindah, game, opsi) {
  mainkanSuara(suaraLangkah(pindah, game, opsi));
}

/* --------------------------------------------------- sakelar hidup / mati */

/** Baca preferensi tersimpan; bawaannya hidup. */
export function suaraAktifTersimpan() {
  try {
    return localStorage.getItem(KUNCI_SIMPAN) !== "0";
  } catch {
    return true;
  }
}

/**
 * Hook sakelar suara papan: `[nyala, setNyala, mainkan]`.
 *
 * `mainkan(nama)` sudah menghormati sakelar, jadi pemanggil tidak perlu
 * menulis `if (nyala)` di mana-mana. Preferensinya disimpan di localStorage
 * dan dibagi antara Papan Interaktif dan Teka-Teki.
 */
export function useSuara() {
  const [nyala, setNyala] = useState(true);

  // Dibaca setelah mount agar aman untuk render di server / hidrasi.
  useEffect(() => {
    setNyala(suaraAktifTersimpan());
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_SIMPAN, nyala ? "1" : "0");
    } catch {
      /* mode privat / kuota penuh — abaikan */
    }
  }, [nyala]);

  // Berkas dipanaskan hanya bila suara memang dipakai — lewat penjadwal latar
  // bersama, bukan `requestIdleCallback` sendiri: enam MP3 inti yang menyala
  // 5 dtk setelah `load` berebut bandwidth dengan chunk yang menahan LCP pada
  // audit PageSpeed /papan-interaktif. Pemutaran pertama tetap aman karena
  // `muat` mengunduh on-demand lewat `unduh` bila byte belum ada, dan
  // `pasangHangatAudio` sudah memanaskan set inti pada gestur pertama.
  useEffect(() => {
    if (!nyala) return undefined;
    pasangHangatAudio();
    return antrekanLatar(() => panaskanSuara());
  }, [nyala]);

  const mainkan = useCallback(
    (nama, opsi) => {
      if (!nyala) return;
      mainkanSuara(nama, opsi);
    },
    [nyala]
  );

  const mainkanLangkah = useCallback(
    (pindah, game, opsi) => {
      if (!nyala) return;
      mainkanSuaraLangkah(pindah, game, opsi);
    },
    [nyala]
  );

  return { nyala, setNyala, mainkan, mainkanLangkah };
}
