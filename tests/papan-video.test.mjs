import test from "node:test";
import assert from "node:assert/strict";
import { riwayatDariPgn } from "../src/halaman/PapanAnalisis/posisi.js";
import {
  buatLinimasaVideo,
  buatSnapshotVideo,
  evaluasiVideo,
  normalisasiOpsiVideo,
  normalisasiRentangVideo,
  parseResolusiVideo,
} from "../src/halaman/PapanAnalisis/logika/videoData.js";
import {
  ekstensiVideo,
  namaBerkasVideo,
  pilihMimeVideo,
  rekamVideo,
} from "../src/halaman/PapanAnalisis/logika/videoEncoder.js";
import { geometriVideo, gambarVideoFrame } from "../src/halaman/PapanAnalisis/logika/videoRenderer.js";

const headers = { White: "Alice", Black: "Bob", WhiteTitle: "GM", Result: "1-0" };
const riwayat = riwayatDariPgn("1. e4 d5 2. exd5 Nf6 *");

function snapshotMasukan(overrides = {}) {
  return buatSnapshotVideo({ riwayat, headers, indeks: 2, ...overrides });
}

test("opsi video divalidasi tanpa mengubah daftar resolusi/FPS/kecepatan/durasi", () => {
  const opsi = normalisasiOpsiVideo({ resolusi: "1280x720", fps: 60, kecepatan: 2, durasiLangkah: 0.3, hitamDiBawah: true, narration: true });
  assert.equal(opsi.resolusi, "1280x720");
  assert.equal(opsi.fps, 60);
  assert.equal(opsi.kecepatan, 2);
  assert.equal(opsi.durasiLangkah, 0.3);
  assert.equal(opsi.hitamDiBawah, true);
  assert.equal(opsi.narration, true);
  assert.equal(normalisasiOpsiVideo({ fps: 59 }).fps, 30);
  assert.deepEqual(parseResolusiVideo("720x1280"), { kunci: "720x1280", lebar: 720, tinggi: 1280 });
  assert.deepEqual(normalisasiRentangVideo(99, -4, 3), { mulai: 0, akhir: 3, maksimum: 3 });
});

test("snapshot dan linimasa aman tanpa partai, metadata, profil, atau opsi", () => {
  const snapshot = buatSnapshotVideo({ riwayat: null, headers: null, profil: null });
  assert.deepEqual(snapshot.langkah, []);
  assert.equal(snapshot.hasil, "*");
  assert.equal(snapshot.pemain.putih.nama, "Putih");
  assert.deepEqual(buatLinimasaVideo(snapshot, null).frames, []);
  assert.equal(normalisasiOpsiVideo(null).fps, 30);
});

test("snapshot memakai PGN aktif, metadata, material dan bidak yang dimakan tanpa report", () => {
  const snapshot = snapshotMasukan();
  assert.equal(snapshot.langkah.length, 5);
  assert.equal(snapshot.pemain.putih.nama, "Alice");
  assert.equal(snapshot.pemain.putih.gelar, "GM");
  assert.equal(snapshot.hasil, "1-0");
  assert.deepEqual(snapshot.langkah[3].dimakan.hitam, ["p"]);
  assert.equal(snapshot.langkah[3].capture, true);
  assert.ok(snapshot.langkah[3].material.selisih > 0);
  assert.equal(snapshot.langkah[1].evaluasi, null);
  assert.deepEqual(snapshot.langkah[1].panahSaran, []);
});

test("evaluasi engine mentah dibalik untuk Hitam dan mate 0 bukan nilai netral", () => {
  const fenHitam = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
  assert.equal(evaluasiVideo({ cp: 40, mate: null }, fenHitam).cpPutih, -40);
  assert.equal(evaluasiVideo({ cp: 40, mate: null }, fenHitam, { sudutPutih: true }).cpPutih, 40);
  assert.equal(evaluasiVideo({ cp: null, mate: 0 }, fenHitam).matePutih, 1);
  assert.equal(evaluasiVideo({ cp: null, mate: 0 }, fenHitam.replace(" b ", " w ")).matePutih, -1);
  assert.equal(evaluasiVideo(["mate", null], fenHitam), null);
  assert.equal(evaluasiVideo(["cp", ""], fenHitam), null);
});

test("grafik live mate dipertahankan sebagai mate, termasuk terminal #", () => {
  const fenHitam = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
  const terminalPutih = evaluasiVideo({ cp: 1000, evalTeks: "#" }, fenHitam, { sudutPutih: true });
  assert.equal(terminalPutih.jenis, "mate");
  assert.equal(terminalPutih.terminal, true);
  assert.equal(terminalPutih.matePutih, 1);
  assert.equal(terminalPutih.teks, "1-0");
  const terminalHitam = evaluasiVideo({ cp: -1000, evalTeks: "#" }, fenHitam.replace(" b ", " w "), { sudutPutih: true });
  assert.equal(terminalHitam.matePutih, -1);
  assert.equal(terminalHitam.teks, "0-1");
  assert.equal(evaluasiVideo({ cp: 1000, evalTeks: "+M3" }, fenHitam, { sudutPutih: true }).matePutih, 3);
  assert.equal(evaluasiVideo({ cp: -1000, evalTeks: "-M2" }, fenHitam, { sudutPutih: true }).matePutih, -2);
});

test("snapshot mengambil evaluasi, best move dan panah hanya dari data yang tersedia", () => {
  const snapshot = snapshotMasukan({
    grafikLive: [{ cp: 20 }, { cp: -30 }, { cp: 50 }, { cp: 60 }, { cp: 70 }],
    laporan: { keadaan: { data: {
      deret: [], evaluasi: [], penilaian: [null, { moveRating: "good" }, null, null, null],
      langkah: [{ bestMove: ["e2", "e4"] }, {}, {}, {}, {}],
    } } },
    panah: [{ from: "d2", to: "d4" }],
    panahBalasan: [{ from: "d7", to: "d5" }],
  });
  assert.equal(snapshot.langkah[1].evaluasi.cpPutih, -30);
  assert.equal(snapshot.langkah[2].penilaian.moveRating, "good");
  assert.deepEqual(snapshot.langkah[1].panahSaran, [{ from: "e2", to: "e4" }]);
  assert.deepEqual(snapshot.langkah[2].panahSaran, [{ from: "d2", to: "d4" }]);
  assert.deepEqual(snapshot.langkah[2].panahBalasan, [{ from: "d7", to: "d5" }]);
});

test("linimasa menghormati rentang, FPS, durasi dan kecepatan", () => {
  const snapshot = snapshotMasukan();
  const cepat = buatLinimasaVideo(snapshot, { mulai: 1, akhir: 2, fps: 30, durasiLangkah: 0.5, kecepatan: 2 });
  assert.equal(cepat.frames.length, 16);
  assert.equal(cepat.frames[0].indeks, 1);
  assert.equal(cepat.frames.at(-1).indeks, 2);
  const denganAwal = buatLinimasaVideo(snapshot, { mulai: 0, akhir: 0, fps: 24, durasiLangkah: 0.7, kecepatan: 1 });
  assert.equal(denganAwal.frames.length, 1);
  assert.equal(denganAwal.frames[0].progres, 1);
});

test("MIME mengikuti prioritas MP4 lalu WebM dan ekstensi jujur", () => {
  const recorder = (supported) => class { static isTypeSupported(mime) { return supported.includes(mime); } };
  assert.equal(pilihMimeVideo(recorder(["video/mp4;codecs=avc1", "video/mp4", "video/webm"])), "video/mp4;codecs=avc1");
  assert.equal(pilihMimeVideo(recorder(["video/mp4", "video/webm;codecs=vp9"])), "video/mp4");
  assert.equal(pilihMimeVideo(recorder(["video/webm;codecs=vp9", "video/webm"])), "video/webm;codecs=vp9");
  assert.equal(pilihMimeVideo(recorder(["video/webm"])), "video/webm");
  assert.equal(pilihMimeVideo(recorder([])), null);
  assert.equal(ekstensiVideo("video/webm;codecs=vp9"), "webm");
  assert.equal(namaBerkasVideo("video/mp4"), "maestro-chess.mp4");
  assert.equal(namaBerkasVideo("video/webm"), "maestro-chess.webm");
});

function recorderPalsu(supported = ["video/webm"]) {
  return class RecorderPalsu {
    static isTypeSupported(mime) { return supported.includes(mime); }
    constructor(stream, { mimeType }) {
      this.stream = stream;
      this.mimeType = mimeType;
      this.state = "inactive";
      RecorderPalsu.instances.push(this);
    }
    start() { this.state = "recording"; queueMicrotask(() => this.onstart?.()); }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["video"], { type: this.mimeType }) });
      this.onstop?.();
    }
  };
}

function kanvasPalsu() {
  const track = { stopped: false, stop() { this.stopped = true; } };
  return {
    track,
    captureStream(fps) {
      this.fps = fps;
      return { addTrack() {}, getTracks: () => [track] };
    },
  };
}

test("encoder mengatur resolusi dan render pertama sebelum captureStream", async () => {
  const Recorder = recorderPalsu();
  Recorder.instances = [];
  const urutan = [];
  const kanvas = {
    width: 300, height: 150,
    captureStream() {
      urutan.push(["capture", this.width, this.height]);
      return { addTrack() {}, getTracks: () => [] };
    },
  };
  await rekamVideo({
    kanvas, snapshot: snapshotMasukan(), opsi: { resolusi: "1280x720", mulai: 1, akhir: 1 },
    MediaRecorderClass: Recorder, tunggu: async () => {},
    renderFrame: async () => { urutan.push(["render", kanvas.width, kanvas.height]); },
  });
  assert.deepEqual(urutan[0], ["render", 1280, 720]);
  assert.deepEqual(urutan[1], ["capture", 1280, 720]);
});

test("encoder merekam frame canvas, memilih WebM dan melepaskan track", async () => {
  const Recorder = recorderPalsu();
  Recorder.instances = [];
  const kanvas = kanvasPalsu();
  const rendered = [];
  const hasil = await rekamVideo({
    kanvas,
    snapshot: snapshotMasukan(),
    opsi: { mulai: 1, akhir: 1, fps: 24, durasiLangkah: 0.3, kecepatan: 2 },
    MediaRecorderClass: Recorder,
    renderFrame: async (frame) => { rendered.push(frame.indeks); },
    tunggu: async () => {},
  });
  assert.equal(hasil.cancelled, undefined);
  assert.equal(hasil.extension, "webm");
  assert.equal(hasil.namaBerkas, "maestro-chess.webm");
  assert.equal(hasil.blob.type, "video/webm");
  assert.ok(hasil.blob.size > 0);
  // Frame pertama dirender sebelum capture dan diulangi setelah recorder.start.
  assert.equal(rendered.length, hasil.frames + 1);
  assert.equal(kanvas.track.stopped, true);
  assert.equal(Recorder.instances.length, 1);
});

test("encoder meminta frame canvas pada capture track", async () => {
  let requestFrame = 0;
  const track = { requestFrame: () => { requestFrame += 1; }, stop() {} };
  const stream = {
    addTrack() {}, getVideoTracks: () => [track],
    getAudioTracks: () => [], getTracks: () => [track],
  };
  const kanvas = { width: 320, height: 240, captureStream: () => stream };
  const Recorder = recorderPalsu();
  Recorder.instances = [];
  const hasil = await rekamVideo({
    kanvas, snapshot: snapshotMasukan(), opsi: { mulai: 0, akhir: 0 },
    MediaRecorderClass: Recorder, renderFrame: async () => {}, tunggu: async () => {},
  });
  assert.equal(hasil.frames, 1);
  assert.equal(requestFrame, 1);
});

test("encoder menunda stop sampai event start", async () => {
  const events = [];
  class RecorderTerlambat {
    static isTypeSupported(mime) { return mime === "video/webm"; }
    constructor(stream, { mimeType }) {
      this.stream = stream;
      this.mimeType = mimeType;
      this.state = "inactive";
    }
    start() {
      this.state = "recording";
      events.push("start-call");
      setTimeout(() => {
        events.push("start-event");
        this.onstart?.();
      }, 0);
    }
    stop() {
      events.push("stop-call");
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["video"], { type: this.mimeType }) });
      this.onstop?.();
    }
  }
  const hasil = await rekamVideo({
    kanvas: kanvasPalsu(), snapshot: snapshotMasukan(),
    opsi: { mulai: 0, akhir: 0 },
    MediaRecorderClass: RecorderTerlambat,
    renderFrame: async () => {}, tunggu: async () => { events.push("wait"); },
    onFrameRekam: () => { events.push("frame"); },
  });
  assert.equal(hasil.frames, 1);
  assert.ok(events.indexOf("frame") < events.indexOf("start-event"));
  assert.ok(events.indexOf("start-event") < events.indexOf("stop-call"));
});

test("encoder membatalkan perekaman tanpa mengembalikan Blob", async () => {
  const Recorder = recorderPalsu();
  Recorder.instances = [];
  const controller = new AbortController();
  const hasil = await rekamVideo({
    kanvas: kanvasPalsu(), snapshot: snapshotMasukan(),
    opsi: { mulai: 1, akhir: 2, fps: 24, durasiLangkah: 0.3, kecepatan: 1 },
    MediaRecorderClass: Recorder, signal: controller.signal,
    renderFrame: async () => {},
    tunggu: async () => { controller.abort(); },
  });
  assert.equal(hasil.cancelled, true);
  assert.equal(hasil.blob, undefined);
});

test("geometri mengikuti keempat rasio dan renderer menggambar kanvas tanpa aset eksternal", async () => {
  for (const [lebar, tinggi] of [[720, 720], [1080, 1080], [720, 1280], [1280, 720]]) {
    const geometri = geometriVideo(lebar, tinggi, { evaluationBar: true });
    assert.ok(geometri.board.size > 0);
    assert.ok(geometri.board.x >= 0 && geometri.board.y >= 0);
    assert.ok(geometri.board.x + geometri.board.size <= lebar);
    assert.ok(geometri.board.y + geometri.board.size <= tinggi);
  }
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { calls.push([key, args]); };
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  const kanvas = { width: 0, height: 0, getContext: () => ctx };
  const snapshot = snapshotMasukan();
  await gambarVideoFrame({ kanvas, snapshot, opsi: { resolusi: "720x1280", animasiBidak: false }, frame: snapshot.langkah[0] });
  assert.equal(kanvas.width, 720);
  assert.equal(kanvas.height, 1280);
  assert.ok(calls.some(([name]) => name === "fillRect"));
  assert.ok(calls.some(([name]) => name === "fillText"));
});

test("notasi canvas memakai nomor dan warna langkah yang benar", async () => {
  const calls = [];
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => { calls.push([key, args]); };
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  const kanvas = { width: 0, height: 0, getContext: () => ctx };
  const snapshot = snapshotMasukan();
  await gambarVideoFrame({ kanvas, snapshot, frame: snapshot.langkah[1] });
  await gambarVideoFrame({ kanvas, snapshot, frame: snapshot.langkah[2] });
  const teks = calls.filter(([name]) => name === "fillText").map(([, args]) => String(args[0]));
  assert.ok(teks.some((isi) => isi.includes("1. e4")));
  assert.ok(teks.some((isi) => isi.includes("1... d5")));
});

test("encoder meneruskan kanal audio terpisah tanpa menggabungkan graph", async () => {
  const audio = [{ id: "efek", stop() { this.stopped = true; } }, { id: "narration", stop() { this.stopped = true; } }];
  const video = { id: "video", stop() { this.stopped = true; } };
  const added = [];
  const kanvas = {
    captureStream() {
      return {
        addTrack(track) { added.push(track); },
        getTracks() { return [video, ...added]; },
      };
    },
  };
  class RecorderAudio {
    static isTypeSupported(mime) { return mime === "video/webm"; }
    constructor() { this.state = "inactive"; this.mimeType = "video/webm"; }
    start() { this.state = "recording"; queueMicrotask(() => this.onstart?.()); }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["video"], { type: this.mimeType }) });
      this.onstop?.();
    }
  }
  await rekamVideo({
    kanvas, snapshot: snapshotMasukan(), opsi: { mulai: 1, akhir: 1 },
    audioStreams: [{ getAudioTracks: () => [audio[0]] }, { getAudioTracks: () => [audio[1]] }],
    MediaRecorderClass: RecorderAudio, renderFrame: async () => {}, tunggu: async () => {},
  });
  assert.deepEqual(added, audio);
  assert.ok(audio.every((track) => track.stopped));
  assert.equal(video.stopped, true);
});

test("encoder menormalisasi FPS dan memakai MIME aktual browser", async () => {
  class RecorderFallback {
    static isTypeSupported(mime) { return ["video/mp4", "video/webm"].includes(mime); }
    constructor(stream, { mimeType }) {
      this.stream = stream;
      this.requestedMimeType = mimeType;
      this.mimeType = "video/webm";
      this.state = "inactive";
    }
    start() { this.state = "recording"; queueMicrotask(() => this.onstart?.()); }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: new Blob(["video"], { type: this.mimeType }) });
      this.onstop?.();
    }
  }
  const kanvas = kanvasPalsu();
  const hasil = await rekamVideo({
    kanvas, snapshot: snapshotMasukan(),
    opsi: { mulai: 1, akhir: 1, fps: "60", durasiLangkah: "0.3", kecepatan: "2" },
    MediaRecorderClass: RecorderFallback,
    renderFrame: async () => {}, tunggu: async () => {},
  });
  assert.equal(kanvas.fps, 60);
  assert.equal(hasil.extension, "webm");
  assert.equal(hasil.namaBerkas, "maestro-chess.webm");
  assert.equal(hasil.mimeType, "video/webm");
});
