import test from "node:test";
import assert from "node:assert/strict";
import { muatPartaiChessCom, muatPartaiLichess } from "../src/halaman/Akun/layanan/muatPartaiAkun.js";

test("Chess.com mengambil arsip pada hari terakhir bulan yang beririsan cutoff", async (t) => {
  const fetchLama = globalThis.fetch;
  const nowLama = Date.now;
  t.after(() => { globalThis.fetch = fetchLama; Date.now = nowLama; });
  Date.now = () => Date.parse("2026-12-07T12:00:00Z");
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(url);
    return { ok: true, json: async () => url.endsWith("/archives")
      ? { archives: ["https://api.chess.com/pub/player/audit-cutoff/games/2026/11"] }
      : { games: [] } };
  };
  await muatPartaiChessCom("audit-cutoff", { periode: "mingguan", paksa: true });
  assert.equal(urls.length, 2);
});

test("permintaan hari sama dengan filter berbeda tidak berbagi unduhan", async (t) => {
  const fetchLama = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchLama; });
  const resolvers = [];
  globalThis.fetch = () => new Promise((resolve) => resolvers.push(resolve));
  const a = muatPartaiLichess("audit-key", { tanggal: "2026-01-02", waktu: ["blitz"] });
  const b = muatPartaiLichess("audit-key", { tanggal: "2026-01-02", waktu: ["rapid"] });
  await Promise.resolve();
  assert.equal(resolvers.length, 2);
  resolvers.forEach((resolve) => resolve({ ok: true, body: null, text: async () => "" }));
  await Promise.all([a, b]);
});

test("tanggal lokal menghormati perubahan DST", async (t) => {
  const fetchLama = globalThis.fetch;
  const tzLama = process.env.TZ;
  t.after(() => { globalThis.fetch = fetchLama; if (tzLama === undefined) delete process.env.TZ; else process.env.TZ = tzLama; });
  process.env.TZ = "America/New_York";
  let url;
  globalThis.fetch = async (u) => { url = new URL(u); return { ok: true, body: null, text: async () => "" }; };
  await muatPartaiLichess("audit-dst", { tanggal: "2026-03-08", paksa: true });
  assert.equal(Number(url.searchParams.get("until")) + 1, new Date(2026, 2, 9).getTime());
  await muatPartaiLichess("audit-dst", { tanggal: "2026-11-01", paksa: true });
  assert.equal(Number(url.searchParams.get("until")) + 1, new Date(2026, 10, 2).getTime());
});

test("pembatalan penunggu unduhan bersama terpisah dan progres dikirim ke penunggu aktif", async (t) => {
  const fetchLama = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchLama; });
  for (const pertamaBatal of [true, false]) {
    let resolveFetch;
    let signalFetch;
    let calls = 0;
    const progress = [0, 0];
    globalThis.fetch = (_url, opsi) => {
      calls++;
      signalFetch = opsi.signal;
      return new Promise((resolve) => { resolveFetch = resolve; });
    };
    const controllers = [new AbortController(), new AbortController()];
    const promises = controllers.map((controller, i) => muatPartaiLichess(`audit-shared-${pertamaBatal}`, {
      signal: controller.signal, onProgress: () => { progress[i]++; },
    }));
    await Promise.resolve();
    assert.equal(calls, 1);
    assert.deepEqual(progress, [1, 1]);
    const index = pertamaBatal ? 0 : 1;
    controllers[index].abort();
    await assert.rejects(promises[index], { name: "AbortError" });
    assert.equal(signalFetch.aborted, false);
    resolveFetch({ ok: true, body: null, text: async () => "" });
    await promises[1 - index];
  }
});

test("unduhan bersama dihentikan ketika semua penunggu batal", async (t) => {
  const fetchLama = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchLama; });
  let signalFetch;
  globalThis.fetch = (_url, opsi) => {
    signalFetch = opsi.signal;
    return new Promise((_resolve, reject) => opsi.signal.addEventListener("abort", () => reject(Object.assign(new Error("dibatalkan"), { name: "AbortError" }))));
  };
  const a = new AbortController();
  const b = new AbortController();
  const first = muatPartaiLichess("audit-all-cancel", { signal: a.signal });
  const second = muatPartaiLichess("audit-all-cancel", { signal: b.signal });
  await Promise.resolve();
  a.abort(); b.abort();
  await Promise.all([assert.rejects(first, { name: "AbortError" }), assert.rejects(second, { name: "AbortError" })]);
  assert.equal(signalFetch.aborted, true);
});

test("filter Lichess memindai partai lebih lama hingga batas hasil cocok", async (t) => {
  const fetchLama = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchLama; });
  let max;
  const pgn = '[White "audit-filter"]\n[Black "Bob"]\n\n1. e4 e5 *';
  globalThis.fetch = async (url) => {
    max = Number(new URL(url).searchParams.get("max"));
    const games = ["blitz", "rapid"].map((speed, i) => ({ id: `game${i}`, pgn, speed, createdAt: 1000 - i, players: { white: { user: { name: "audit-filter" } }, black: { user: { name: "Bob" } } } }));
    return { ok: true, body: null, text: async () => games.slice(0, max).map(JSON.stringify).join("\n") };
  };
  const hasil = await muatPartaiLichess("audit-filter", { paksa: true, maks: 1, waktu: ["rapid"] });
  assert.equal(max, 5000);
  assert.equal(hasil.partai.length, 1);
  assert.equal(hasil.partai[0].timeClass, "rapid");
  assert.equal(hasil.pemindaianTerbatas, false);
});

test("Lichess melaporkan batas pemindaian ketika belum cukup hasil cocok", async (t) => {
  const fetchLama = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchLama; });
  const pgn = '[White "scan"]\n[Black "Bob"]\n\n1. e4 e5 *';
  const baris = JSON.stringify({ id: "abcdefgh", pgn, speed: "blitz", createdAt: 1000, players: { white: {}, black: {} } });
  globalThis.fetch = async () => ({ ok: true, body: null, text: async () => Array(5000).fill(baris).join("\n") });
  const hasil = await muatPartaiLichess("audit-scan-cap", { paksa: true, maks: 1, waktu: ["rapid"] });
  assert.equal(hasil.partai.length, 0);
  assert.equal(hasil.pemindaianTerbatas, true);
});

test("Chess.com berhenti setelah batch arsip terbaru mencukupi filter dan batas", async (t) => {
  const fetchLama = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetchLama; });
  const root = "https://api.chess.com/pub/player/audit-batch/games/2025";
  const daftar = Array.from({ length: 8 }, (_, i) => `${root}/${String(i + 1).padStart(2, "0")}`);
  const dimuat = [];
  globalThis.fetch = async (url) => {
    if (url.endsWith("/archives")) return { ok: true, json: async () => ({ archives: daftar }) };
    dimuat.push(url);
    const bulan = Number(url.slice(-2));
    return { ok: true, json: async () => ({ games: [{ url: `${url}/game`, pgn: '[White "audit-batch"]\n[Black "Bob"]\n\n1. e4 e5 *', end_time: Date.UTC(2025, bulan - 1, 15) / 1000, time_class: bulan === 8 ? "blitz" : "rapid", white: { username: "audit-batch" }, black: { username: "Bob" } }] }) };
  };
  const hasil = await muatPartaiChessCom("audit-batch", { paksa: true, maks: 2, waktu: ["rapid"] });
  assert.equal(dimuat.length, 4);
  assert.deepEqual(hasil.partai.map((g) => new Date(g.timestamp).getUTCMonth() + 1), [7, 6]);
});
