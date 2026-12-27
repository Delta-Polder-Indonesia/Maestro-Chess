import test from "node:test";
import assert from "node:assert/strict";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
import { buatSnapshotVideo } from "../src/halaman/PapanAnalisis/logika/videoData.js";
import { rekamVideo, unduhVideo } from "../src/halaman/PapanAnalisis/logika/videoEncoder.js";
import {
  bersihkanCacheAsetVideo,
  geometriVideo,
  gambarVideoFrame,
  siapkanAsetVideo,
} from "../src/halaman/PapanAnalisis/logika/videoRenderer.js";
import { laporanJalurCocok } from "../src/halaman/PapanAnalisis/logika/lencanaLangkah.js";

const riwayat = riwayatDariPgn("1. e4 d5 2. exd5 Nf6 *");
const kunciJalur = riwayat.map((entri) => `${entri.fen}:${Boolean(entri.klaimDraw)}`).join("|");

function reportUntuk(jalur = riwayat, overrides = {}) {
  return { keadaan: { data: {
    deret: [],
    evaluasi: jalur.map((entri, i) => ({ fen: entri.fen, cp: i * 10, pv: [i === 0 ? "e2e4" : "d2d4"] })),
    penilaian: jalur.map((_, i) => i ? { moveRating: "good" } : null),
    langkah: jalur.map(() => ({})),
    kunciJalur,
    kunciPengaturan: "baru",
    ...overrides,
  } } };
}

function ctxPalsu(calls) {
  return new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { calls.push([key, args]); };
    },
    set(target, key, value) { target[key] = value; calls.push([`set:${key}`, [value]]); return true; },
  });
}

function kanvasPalsu(ctx = ctxPalsu([])) {
  const track = { stop() { this.stopped = true; } };
  return {
    width: 0, height: 0,
    getContext: () => ctx,
    captureStream() { return { addTrack() {}, getTracks: () => [track] }; },
    track,
  };
}

function recorderPalsu() {
  return class RecorderPalsu {
    static isTypeSupported(mime) { return mime === "video/webm"; }
    constructor(stream, { mimeType }) {
      this.stream = stream;
      this.mimeType = mimeType;
      this.state = "inactive";
    }
    start() { this.state = "recording"; queueMicrotask(() => this.onstart?.()); }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["video"], { type: this.mimeType }) });
      this.onstop?.();
    }
  };
}

test("report video menolak kunci, pengaturan, dan FEN yang tidak cocok", () => {
  const laporanBasi = reportUntuk(riwayat, { kunciJalur: "jalur-lama" });
  const snapshotBasi = buatSnapshotVideo({ riwayat, indeks: 1, laporan: laporanBasi, kunciPengaturan: "baru" });
  assert.ok(snapshotBasi.langkah.every((entri) => entri.evaluasi === null && entri.penilaian === null));
  assert.ok(snapshotBasi.langkah.every((entri) => entri.panahSaran.length === 0));

  const laporanPengaturan = reportUntuk(riwayat, { kunciPengaturan: "lama" });
  assert.equal(buatSnapshotVideo({ riwayat, laporan: laporanPengaturan, kunciPengaturan: "baru" }).langkah[1].penilaian, null);

  const laporanFen = reportUntuk(riwayat);
  delete laporanFen.keadaan.data.kunciJalur;
  delete laporanFen.keadaan.data.kunciPengaturan;
  laporanFen.keadaan.data.evaluasi[0].fen = "fen-lama";
  assert.equal(buatSnapshotVideo({ riwayat, laporan: laporanFen }).langkah[1].evaluasi, null);
  assert.equal(laporanJalurCocok(riwayat, laporanFen.keadaan.data), false);

  const valid = buatSnapshotVideo({ riwayat, indeks: 1, laporan: reportUntuk(), kunciPengaturan: "baru" });
  assert.equal(valid.langkah[2].penilaian.moveRating, "good");
  assert.ok(valid.langkah[2].evaluasi);
});

test("PV evaluasi report menjadi fallback saat entri langkah tidak punya bestMove/PV", () => {
  const laporan = reportUntuk();
  laporan.keadaan.data.langkah = riwayat.map(() => ({}));
  const snapshot = buatSnapshotVideo({ riwayat, indeks: 1, laporan, kunciPengaturan: "baru" });
  assert.deepEqual(snapshot.langkah[1].panahSaran, [{ from: "e2", to: "e4" }]);
});

test("rating live hanya mengikuti FEN dan indeks aktif", () => {
  const snapshot = buatSnapshotVideo({
    riwayat, indeks: 1,
    analisa: { fen: riwayat[1].fen, ratingLangkah: "good", baris: [] },
  });
  assert.equal(snapshot.langkah[1].penilaian, "good");
  assert.equal(snapshot.langkah[2].penilaian, null);
  const stale = buatSnapshotVideo({
    riwayat, indeks: 1,
    analisa: { fen: riwayat[0].fen, ratingLangkah: "blunder", baris: [] },
  });
  assert.equal(stale.langkah[1].penilaian, null);
});

test("badge canvas menormalisasi objek moveRating sebelum label", async () => {
  const calls = [];
  const ctx = ctxPalsu(calls);
  const snapshot = buatSnapshotVideo({ riwayat, indeks: 1 });
  const frame = { ...snapshot.langkah[1], penilaian: { moveRating: "good" } };
  await gambarVideoFrame({
    kanvas: kanvasPalsu(ctx), snapshot, frame,
    opsi: { resolusi: "720x720", animasiBidak: false, lencanaLangkah: true },
    labelPenilaian: (key) => `label-${key}`,
  });
  const teks = calls.filter(([name]) => name === "fillText").map(([, args]) => String(args[0]));
  assert.ok(teks.includes("✓"));
  assert.ok(!teks.some((isi) => isi.includes("[object Object]")));
  assert.ok(calls.some(([name, args]) => name === "set:title" && args[0] === "label-good"));
});

test("promosi memperlihatkan pion selama interpolasi dan bidak baru di akhir", async () => {
  const sebelum = "8/P7/8/8/8/8/8/K6k w - - 0 1";
  const sesudah = "Q7/8/8/8/8/8/8/K6k b - - 0 1";
  const frame = {
    indeks: 1, fen: sesudah, sebelumnya: sebelum, from: "a7", to: "a8", promotion: "q",
    san: null, nag: "", penilaian: null, panahSaran: [], panahBalasan: [],
    dimakan: { putih: [], hitam: [] }, material: { selisih: 0 }, progres: 0.5,
  };
  const snapshot = { langkah: [frame], riwayat: [{ fen: sebelum }, { fen: sesudah }], pemain: { putih: {}, hitam: {} } };
  const opsi = { resolusi: "720x720", animasiBidak: true, evaluationBar: false, lencanaLangkah: false };
  const calls = [];
  await gambarVideoFrame({ kanvas: kanvasPalsu(ctxPalsu(calls)), snapshot, frame, opsi });
  const teks = calls.filter(([name]) => name === "fillText").map(([, args]) => String(args[0]));
  assert.ok(teks.includes("P"));
  assert.ok(!teks.includes("Q"));

  const akhirCalls = [];
  await gambarVideoFrame({ kanvas: kanvasPalsu(ctxPalsu(akhirCalls)), snapshot, frame: { ...frame, progres: 1 }, opsi });
  const teksAkhir = akhirCalls.filter(([name]) => name === "fillText").map(([, args]) => String(args[0]));
  assert.ok(teksAkhir.includes("Q"));
});

test("kartu pemain mengikuti orientasi hitamDiBawah", () => {
  const putihDiBawah = geometriVideo(720, 720, { nama: true, hitamDiBawah: false });
  const hitamDiBawah = geometriVideo(720, 720, { nama: true, hitamDiBawah: true });
  assert.ok(putihDiBawah.players.putih.y > putihDiBawah.players.hitam.y);
  assert.ok(hitamDiBawah.players.hitam.y > hitamDiBawah.players.putih.y);
  assert.equal(hitamDiBawah.notation.y, hitamDiBawah.players.hitam.y + hitamDiBawah.players.hitam.h + hitamDiBawah.gap);
});

test("cache aset yang gagal dievict sehingga pemuatan berikutnya retry", async () => {
  const ImageSebelum = globalThis.Image;
  let dibuat = 0;
  globalThis.Image = class ImagePalsu {
    constructor() { dibuat += 1; }
    set src(value) { this._src = value; queueMicrotask(() => this.onerror?.()); }
  };
  bersihkanCacheAsetVideo();
  const snapshot = { langkah: [{ fen: riwayat[0].fen, sebelumnya: riwayat[0].fen }], pemain: {} };
  try {
    await siapkanAsetVideo(snapshot, { setBidak: "cburnett" });
    const setelahPertama = dibuat;
    await siapkanAsetVideo(snapshot, { setBidak: "cburnett" });
    assert.ok(dibuat > setelahPertama, "asset gagal harus dimuat ulang");
  } finally {
    bersihkanCacheAsetVideo();
    if (ImageSebelum === undefined) delete globalThis.Image;
    else globalThis.Image = ImageSebelum;
  }
});

test("abort pada render pertama mengembalikan cancelled sebelum captureStream", async () => {
  const controller = new AbortController();
  const kanvas = kanvasPalsu();
  let captured = false;
  kanvas.captureStream = () => { captured = true; return { addTrack() {}, getTracks: () => [] }; };
  const hasil = await rekamVideo({
    kanvas, snapshot: buatSnapshotVideo({ riwayat }),
    MediaRecorderClass: recorderPalsu(), signal: controller.signal,
    renderFrame: async () => { controller.abort(); },
  });
  assert.equal(hasil.cancelled, true);
  assert.equal(captured, false);
});

test("encoder mengurangi interval dengan waktu render dan melaporkan durasi frame aktual", async () => {
  let clock = 0;
  const waits = [];
  const hasil = await rekamVideo({
    kanvas: kanvasPalsu(), snapshot: buatSnapshotVideo({ riwayat }),
    opsi: { mulai: 1, akhir: 1, fps: 30, durasiLangkah: 0.3, kecepatan: 2 },
    MediaRecorderClass: recorderPalsu(), now: () => clock,
    renderFrame: async (frame) => { if (frame.frame > 0) clock += 10; },
    tunggu: async (ms) => { waits.push(ms); clock += ms; },
  });
  const interval = 1000 / 30;
  assert.deepEqual(waits, [interval, ...Array(4).fill(interval - 10)]);
  assert.equal(hasil.frames, 5);
  assert.equal(hasil.durationMs, 167);
});

test("abort selama render memblokir callback frame dan progres untuk frame itu", async () => {
  const controller = new AbortController();
  const frameCallback = [];
  const progres = [];
  const hasil = await rekamVideo({
    kanvas: kanvasPalsu(), snapshot: buatSnapshotVideo({ riwayat }),
    opsi: { mulai: 1, akhir: 2, fps: 10, durasiLangkah: 0.3, kecepatan: 1 },
    MediaRecorderClass: recorderPalsu(), signal: controller.signal,
    renderFrame: async (frame) => { if (frame.frame === 1) controller.abort(); },
    tunggu: async () => {},
    onFrameRekam: (frame) => frameCallback.push(frame.frame),
    onProgres: (nilai) => progres.push(nilai.frame),
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(hasil.cancelled, true);
  assert.ok(!frameCallback.includes(1));
  assert.ok(!progres.includes(2));
});

test("aset SVG memakai bitmap dengan cache dan fallback image", async (t) => {
  const ImageSebelum = globalThis.Image;
  const BitmapSebelum = globalThis.createImageBitmap;
  let dibuat = 0;
  let diraster = 0;
  globalThis.Image = class ImagePalsu {
    constructor() { dibuat += 1; }
    set src(value) { this._src = value; queueMicrotask(() => this.onload?.()); }
  };
  globalThis.createImageBitmap = async (gambar) => { diraster += 1; return { bitmap: gambar }; };
  bersihkanCacheAsetVideo();
  t.after(() => {
    bersihkanCacheAsetVideo();
    if (ImageSebelum === undefined) delete globalThis.Image;
    else globalThis.Image = ImageSebelum;
    if (BitmapSebelum === undefined) delete globalThis.createImageBitmap;
    else globalThis.createImageBitmap = BitmapSebelum;
  });
  const fen = "8/8/8/8/8/8/4K3/8 w - - 0 1";
  const snapshot = { langkah: [{ fen, sebelumnya: fen }], pemain: {} };
  const opsi = { setBidak: "cburnett", nama: false, avatar: false, gelar: false, bendera: false };
  const pertama = await siapkanAsetVideo(snapshot, opsi);
  const kedua = await siapkanAsetVideo(snapshot, opsi);
  assert.equal(dibuat, 1);
  assert.equal(diraster, 1);
  const [kunci] = pertama.bidak.keys();
  assert.ok(pertama.bidak.get(kunci).bitmap);
  assert.strictEqual(kedua.bidak.get(kunci), pertama.bidak.get(kunci));

  globalThis.createImageBitmap = async () => { throw new Error("bitmap tidak didukung"); };
  bersihkanCacheAsetVideo();
  const fallback = await siapkanAsetVideo(snapshot, opsi);
  assert.ok(fallback.bidak.get(kunci) instanceof globalThis.Image);
  assert.equal(fallback.bidak.get(kunci).bitmap, undefined);
});

test("renderer memakai aset yang sudah disiapkan tanpa memuat ulang", async (t) => {
  const ImageSebelum = globalThis.Image;
  let dibuat = 0;
  globalThis.Image = class ImagePalsu { constructor() { dibuat += 1; } };
  bersihkanCacheAsetVideo();
  t.after(() => {
    bersihkanCacheAsetVideo();
    if (ImageSebelum === undefined) delete globalThis.Image;
    else globalThis.Image = ImageSebelum;
  });
  const fen = "8/8/8/8/8/8/4K3/8 w - - 0 1";
  const frame = {
    indeks: 0, fen, sebelumnya: fen, from: null, to: null,
    panahSaran: [], panahBalasan: [], dimakan: { putih: [], hitam: [] }, material: { selisih: 0 },
  };
  const snapshot = { langkah: [frame], riwayat: [{ fen }], pemain: {} };
  await gambarVideoFrame({
    kanvas: kanvasPalsu(), snapshot, frame, opsi: { resolusi: "720x720" },
    aset: { bidak: new Map(), avatar: {}, bendera: {} },
  });
  assert.equal(dibuat, 0);
});

test("abort selama warm-up browser tidak memanggil captureStream", async (t) => {
  const RafSebelum = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = () => 1;
  t.after(() => {
    if (RafSebelum === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = RafSebelum;
  });
  const controller = new AbortController();
  const kanvas = kanvasPalsu();
  let captured = false;
  const captureAsli = kanvas.captureStream;
  kanvas.captureStream = (...args) => { captured = true; return captureAsli.apply(kanvas, args); };
  const timer = setTimeout(() => controller.abort(), 0);
  t.after(() => clearTimeout(timer));
  const hasil = await rekamVideo({
    kanvas, snapshot: buatSnapshotVideo({ riwayat }),
    MediaRecorderClass: recorderPalsu(), signal: controller.signal,
    renderFrame: async () => {},
  });
  assert.equal(hasil.cancelled, true);
  assert.equal(captured, false);
});

test("unduhVideo memakai object URL banner tanpa melepasnya otomatis", (t) => {
  const documentAsli = globalThis.document;
  const apiUrl = globalThis.URL;
  const createAsli = apiUrl.createObjectURL;
  const revokeAsli = apiUrl.revokeObjectURL;
  const tautan = { style: {}, click() { this.diklik = true; }, remove() { this.diremove = true; } };
  const direvoke = [];
  globalThis.document = { createElement: () => tautan, body: { appendChild() {} } };
  apiUrl.createObjectURL = () => { throw new Error("URL baru tidak boleh dibuat"); };
  apiUrl.revokeObjectURL = (url) => { direvoke.push(url); };
  t.after(() => {
    if (documentAsli === undefined) delete globalThis.document;
    else globalThis.document = documentAsli;
    if (createAsli === undefined) delete apiUrl.createObjectURL;
    else apiUrl.createObjectURL = createAsli;
    if (revokeAsli === undefined) delete apiUrl.revokeObjectURL;
    else apiUrl.revokeObjectURL = revokeAsli;
  });
  assert.equal(unduhVideo(new Blob(["video"], { type: "video/mp4" }), "maestro-chess.mp4", "blob:banner"), true);
  assert.equal(tautan.href, "blob:banner");
  assert.equal(tautan.download, "maestro-chess.mp4");
  assert.equal(tautan.diklik, true);
  assert.equal(tautan.diremove, true);
  assert.deepEqual(direvoke, []);
});
