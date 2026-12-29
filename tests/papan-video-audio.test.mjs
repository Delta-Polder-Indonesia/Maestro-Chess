import test from "node:test";
import assert from "node:assert/strict";
import { buatKanalAudioVideo } from "../src/halaman/PapanAnalisis/logika/videoAudio.js";

const flush = () => new Promise((resolve) => setImmediate(resolve));

function konteksPalsu() {
  const destinations = [];
  const sources = [];
  const nodes = [];
  class ContextPalsu {
    constructor() { this.state = "running"; }
    createMediaStreamDestination() {
      const destination = { stream: { id: `audio-${destinations.length}` } };
      destinations.push(destination);
      return destination;
    }
    createMediaStreamSource(stream) {
      const node = { stream, connect(target) { this.target = target; }, disconnect() { this.disconnected = true; } };
      nodes.push(node);
      return node;
    }
    createBufferSource() {
      const source = {
        connect(target) { this.target = target; },
        start() { this.started = true; },
        stop() { this.stopped = true; },
        disconnect() { this.disconnected = true; },
      };
      sources.push(source);
      return source;
    }
    decodeAudioData(data) { return Promise.resolve({ data }); }
    close() { this.state = "closed"; return Promise.resolve(); }
  }
  return { ContextPalsu, destinations, sources, nodes };
}

const fetchPalsu = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });

test("audio memakai destination terpisah dan hook tidak di-await", async () => {
  const mock = konteksPalsu();
  const koneksi = [];
  const kanal = buatKanalAudioVideo({
    audioLangkah: true, narration: true, musik: true,
    AudioContextClass: mock.ContextPalsu, fetchImpl: fetchPalsu,
    onNarration: ({ destination }) => {
      koneksi.push(["narration", destination]);
      return { node: { connect(target) { this.target = target; }, disconnect() {} } };
    },
    onMusic: ({ destination }) => {
      koneksi.push(["musik", destination]);
      return { node: { connect(target) { this.target = target; }, disconnect() {} } };
    },
  });
  const awal = kanal.mulai();
  assert.equal(awal.stream, mock.destinations[0].stream);
  assert.equal(new Set(Object.values(awal.streams)).size, 3);
  assert.ok(awal.catatan.some((catatan) => catatan.includes("tidak dicampur otomatis")));
  await flush();
  assert.deepEqual(koneksi.map(([kanalNama]) => kanalNama), ["narration", "musik"]);
  assert.equal(koneksi[0][1], mock.destinations[1]);
  assert.equal(koneksi[1][1], mock.destinations[2]);
  assert.equal(await kanal.putarLangkah({ sebelumnya: "fen w" }), true);
  assert.equal(mock.sources[0].target, mock.destinations[0]);
  kanal.hentikan();
  assert.equal(kanal.status, "dihentikan");
  assert.equal(mock.sources[0].stopped, true);
  assert.equal(mock.destinations.length, 3);
});

test("hook yang tertunda tidak menahan mulai atau pemutaran efek", async () => {
  const mock = konteksPalsu();
  let selesaiHook;
  const kanal = buatKanalAudioVideo({
    audioLangkah: true, narration: true,
    AudioContextClass: mock.ContextPalsu, fetchImpl: fetchPalsu,
    onNarration: () => new Promise((resolve) => { selesaiHook = resolve; }),
  });
  const awal = kanal.mulai();
  assert.equal(awal.status, "narration-menunggu");
  assert.equal(await kanal.putarLangkah({ capture: true }), true);
  kanal.hentikan();
  selesaiHook?.({ node: { connect() {}, disconnect() {} } });
  await flush();
});

test("error hook dicatat dan dikirim ke status UI", async () => {
  const mock = konteksPalsu();
  const status = [];
  const kanal = buatKanalAudioVideo({
    audioLangkah: false, narration: true,
    AudioContextClass: mock.ContextPalsu, fetchImpl: fetchPalsu,
    onNarration: async () => { throw new Error("hook narration gagal"); },
    onStatus: (nilai) => status.push(nilai),
  });
  kanal.mulai();
  await flush();
  await flush();
  assert.ok(status.some((nilai) => nilai.status === "audio-gagal"));
  assert.ok(kanal.catatan.some((catatan) => catatan.includes("hook narration gagal")));
  kanal.hentikan();
});

test("fetch suara yang resolve setelah stop tidak decode atau mengubah status", async () => {
  const mock = konteksPalsu();
  let resolveFetch;
  let decode = 0;
  class ContextPalsu extends mock.ContextPalsu {
    decodeAudioData(data) { decode += 1; return super.decodeAudioData(data); }
  }
  const kanal = buatKanalAudioVideo({
    audioLangkah: true, AudioContextClass: ContextPalsu,
    fetchImpl: () => new Promise((resolve) => { resolveFetch = resolve; }),
  });
  kanal.mulai();
  const putar = kanal.putarLangkah({ sebelumnya: "fen w" });
  await flush();
  kanal.hentikan();
  resolveFetch({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) });
  assert.equal(await putar, false);
  await flush();
  assert.equal(decode, 0);
  assert.equal(kanal.status, "dihentikan");
});

test("hook narration yang resolve setelah stop membersihkan node tanpa audio-gagal", async () => {
  const mock = konteksPalsu();
  let resolveHook;
  const node = { connect() {}, disconnect() { this.disconnected = true; } };
  const kanal = buatKanalAudioVideo({
    audioLangkah: false, narration: true, AudioContextClass: mock.ContextPalsu,
    onNarration: () => new Promise((resolve) => { resolveHook = resolve; }),
  });
  kanal.mulai();
  await flush();
  kanal.hentikan();
  resolveHook({ node });
  await flush();
  assert.equal(node.disconnected, true);
  assert.equal(kanal.status, "dihentikan");
  assert.ok(!kanal.catatan.some((catatan) => catatan.includes("audio-gagal")));
});

test("graph audio diam tetap aktif tanpa suara dan dibersihkan saat berhenti", () => {
  const mock = konteksPalsu();
  const sumberDiam = [];
  class ContextPalsu extends mock.ContextPalsu {
    createConstantSource() {
      const source = {
        offset: { value: 1 },
        connect(target) { this.target = target; },
        start() { this.started = true; },
        stop() { this.stopped = true; },
        disconnect() { this.disconnected = true; },
      };
      sumberDiam.push(source);
      return source;
    }
  }
  const kanal = buatKanalAudioVideo({ audioLangkah: true, AudioContextClass: ContextPalsu });
  kanal.mulai();
  assert.equal(sumberDiam.length, 1);
  assert.equal(sumberDiam[0].offset.value, 0);
  assert.equal(sumberDiam[0].started, true);
  assert.equal(sumberDiam[0].target, mock.destinations[0]);
  kanal.hentikan();
  assert.equal(sumberDiam[0].stopped, true);
});
