import test from "node:test";
import assert from "node:assert/strict";
import { buatUrlExplorer, normalisasiExplorer } from "../src/halaman/PapanAnalisis/database/useDatabaseLichess.js";

test("buatUrlExplorer: Lichess Semua tanpa filter tidak mengirim speeds/ratings", () => {
  const url = new URL(buatUrlExplorer("lichessAll", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"));
  assert.equal(url.origin + url.pathname, "https://explorer.lichess.ovh/lichess");
  assert.equal(url.searchParams.get("speeds"), null);
  assert.equal(url.searchParams.get("ratings"), null);
  assert.equal(url.searchParams.get("recentGames"), "4");
  assert.equal(url.searchParams.get("moves"), "50");
});

test("buatUrlExplorer: filter kecepatan dan rating dikirim sebagai daftar koma", () => {
  const url = new URL(buatUrlExplorer("lichessAll", "fen-uji", "blitz", "2200"));
  assert.equal(url.searchParams.get("speeds"), "blitz");
  assert.equal(url.searchParams.get("ratings"), "2200");
});

test("buatUrlExplorer: Masters tidak membawa filter dan memakai topGames 15", () => {
  const url = new URL(buatUrlExplorer("lichessMasters", "fen-uji", "blitz", "2200"));
  assert.equal(url.origin + url.pathname, "https://explorer.lichess.ovh/masters");
  assert.equal(url.searchParams.get("speeds"), null);
  assert.equal(url.searchParams.get("ratings"), null);
  assert.equal(url.searchParams.get("topGames"), "15");
});

test("normalisasiExplorer: total dan urutan langkah menurun; partai dari recentGames", () => {
  const json = {
    white: 30,
    draws: 10,
    black: 20,
    moves: [
      { uci: "g1f3", san: "Nf3", averageRating: 2400, white: 4, draws: 2, black: 4 },
      { uci: "e2e4", san: "e4", averageRating: 2500, white: 20, draws: 6, black: 10 },
    ],
    recentGames: [
      { id: "game1", winner: "white", white: { name: "Alice", rating: 2500 }, black: { name: "Bob", rating: 2450 }, month: "2026-11", year: 2026 },
    ],
    topGames: [
      { id: "top1", winner: "draw", white: { name: "GM Satu", rating: 2700 }, black: { name: "GM Dua", rating: 2680 }, month: null, year: 1998 },
    ],
    opening: { eco: "B20", name: "Sicilian Defense" },
  };
  const data = normalisasiExplorer(json, "lichessAll");
  assert.equal(data.total, 60);
  assert.equal(data.langkah[0].san, "e4");
  assert.equal(data.langkah[0].total, 36);
  assert.equal(data.langkah[0].rata, 2500);
  assert.deepEqual(data.daftar.map((p) => p.id), ["game1"]);
  assert.equal(data.daftar[0].hasil, "1-0");
  assert.equal(data.daftar[0].tanggal, "2026-11");
  assert.equal(data.opening.nama, "Sicilian Defense");
});

test("normalisasiExplorer: Masters memakai topGames dan tanggal jatuh ke tahun", () => {
  const json = {
    white: 5,
    draws: 5,
    black: 5,
    moves: [],
    topGames: [
      { id: "top1", winner: "draw", white: { name: "GM Satu", rating: 2700 }, black: { name: "GM Dua", rating: 2680 }, month: null, year: 1998 },
    ],
  };
  const data = normalisasiExplorer(json, "lichessMasters");
  assert.equal(data.total, 15);
  assert.deepEqual(data.daftar.map((p) => p.id), ["top1"]);
  assert.equal(data.daftar[0].hasil, "1/2-1/2");
  assert.equal(data.daftar[0].tanggal, "1998");
});

test("normalisasiExplorer: posisi tanpa partai valid", () => {
  const data = normalisasiExplorer({ white: 0, draws: 0, black: 0, moves: [] }, "lichessAll");
  assert.deepEqual([data.total, data.langkah.length, data.daftar.length, data.opening], [0, 0, 0, null]);
});

test("Explorer rejects malformed payloads and illegal or mismatched moves", () => {
  for (const json of [{}, null, { white: -1, draws: 0, black: 0, moves: [] }, { white: 1, draws: 0, black: 0, moves: [{ san: 'e4', uci: 'e2e4', white: '1', draws: 0, black: 0 }] }]) {
    assert.throws(() => normalisasiExplorer(json, 'lichessAll'), /responsInvalid/);
  }
  assert.throws(() => normalisasiExplorer(payload(), 'lichessAll', '8/8/8/8/8/5k2/8/4K3 w - - 0 1'), /responsInvalid/);
  assert.throws(() => normalisasiExplorer({ ...payload(), moves: [{ ...payload().moves[0], uci: 'd2d4' }] }, 'lichessAll', FEN), /responsInvalid/);
  assert.throws(() => buatUrlExplorer('invalid', FEN), /filterInvalid/);
  assert.throws(() => buatUrlExplorer('lichessAll', FEN, 'unknown'), /filterInvalid/);
});

// Real hook tests: no network, including fetch implementations that ignore abort.
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { Chess } from 'chess.js';
import { useDatabaseLichess } from '../src/halaman/PapanAnalisis/database/useDatabaseLichess.js';
const { act } = TestRenderer;
const FEN = new Chess().fen();
function payload() { return { white: 3, draws: 1, black: 2, moves: [{ san: 'e4', uci: 'e2e4', white: 3, draws: 1, black: 2 }] }; }
function deferred() { let resolve; let reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
const response = (data = payload()) => ({ ok: true, json: async () => data });
function harness(t, fetcher, props = {}) {
  const asli = globalThis.fetch;
  globalThis.fetch = fetcher;
  let state; let view;
  function Probe(p) { state = useDatabaseLichess(p); return null; }
  let current = { aktif: true, sumber: 'lichessAll', fen: FEN, token: 'test-only', ...props };
  act(() => { view = TestRenderer.create(React.createElement(Probe, current)); });
  t.after(() => { act(() => view.unmount()); globalThis.fetch = asli; });
  return { get state() { return state; }, update(p) { current = { ...current, ...p }; act(() => view.update(React.createElement(Probe, current))); } };
}
const flush = () => act(async () => { await Promise.resolve(); });

test('hook: clears previous data on FEN/filter change, aborts and ignores late responses', async (t) => {
  const requests = [];
  const h = harness(t, (url, options) => { const d = deferred(); requests.push({ ...d, url, options }); return d.promise; });
  await act(async () => requests[0].resolve(response()));
  assert.equal(h.state.status, 'siap');
  const game = new Chess(); game.move('d4');
  h.update({ fen: game.fen() });
  assert.equal(h.state.data, null);
  assert.equal(requests[0].options.signal.aborted, true);
  assert.equal(new URL(requests[1].url).searchParams.get('fen'), game.fen());
  h.update({ kecepatan: 'blitz', rating: '1800' });
  assert.equal(requests[1].options.signal.aborted, true);
  await act(async () => requests[1].resolve(response()));
  assert.equal(h.state.status, 'cari');
  assert.equal(h.state.data, null);
  await act(async () => requests[2].reject(new TypeError('Failed to fetch')));
  assert.equal(h.state.status, 'galat');
  assert.equal(h.state.galat, 'jaringanGagal');
  assert.equal(h.state.data, null);
});

test('hook: retry recovers HTTP/network/JSON/schema failures without retaining data', async (t) => {
  const replies = [
    { ok: false, status: 429 }, { ok: false, status: 401 }, { ok: false, status: 403 }, { ok: false, status: 503 },
    { ok: true, json: async () => { throw new Error('bad json'); } }, response({}), response(),
  ];
  let count = 0;
  const h = harness(t, async () => replies[count++]);
  for (const expected of ['HTTP 429', 'HTTP 401', 'HTTP 403', 'HTTP 503', 'responsInvalid', 'responsInvalid']) {
    await flush();
    assert.equal(h.state.galat, expected);
    assert.equal(h.state.data, null);
    act(() => h.state.cobaUlang());
    assert.equal(h.state.status, 'cari');
  }
  await flush();
  assert.equal(h.state.status, 'siap');
  assert.equal(count, 7);
});

test('hook: pending response cannot overwrite cache hit or inactive source', async (t) => {
  const requests = [];
  const h = harness(t, (url, options) => { const d = deferred(); requests.push({ ...d, url, options }); return d.promise; }, { token: '', rating: '1000' });
  await act(async () => requests[0].resolve(response()));
  h.update({ rating: '1200' });
  h.update({ rating: '1000' }); // cached
  assert.equal(h.state.status, 'siap');
  assert.equal(requests.length, 2);
  await act(async () => requests[1].resolve(response({ white: 0, draws: 0, black: 0, moves: [] })));
  assert.equal(h.state.data.total, 6);
  h.update({ rating: '1200' });
  assert.equal(requests.length, 3); // stale result did not enter cache
  h.update({ aktif: false });
  await act(async () => requests[2].resolve(response()));
  assert.equal(h.state.status, 'kosong');
  assert.equal(h.state.data, null);
  h.update({ aktif: true, rating: '1000' });
  assert.equal(h.state.status, 'siap');
  act(() => h.state.cobaUlang());
  assert.equal(requests.length, 4); // force a fresh request, bypass the cache once
  await act(async () => requests[3].resolve(response({ white: 0, draws: 0, black: 0, moves: [] })));
  h.update({ rating: '1400' });
  h.update({ rating: '1000' });
  assert.equal(requests.length, 5); // cache works again after retry
  assert.equal(h.state.data.total, 0);
  const now = Date.now;
  t.after(() => { Date.now = now; });
  Date.now = () => now() + 6 * 60 * 1000;
  h.update({ rating: '1400' });
  h.update({ rating: '1000' });
  assert.equal(h.state.status, 'cari'); // expired entries never render
  assert.equal(h.state.data, null);
  assert.equal(requests.length, 7);
});

test('hook: Masters omits filters; authenticated results do not leak into anonymous cache', async (t) => {
  const requests = [];
  const h = harness(t, async (url, options) => { requests.push({ url, options }); return response(); }, { sumber: 'lichessMasters', rating: '2200', kecepatan: 'blitz' });
  await flush();
  const url = new URL(requests[0].url);
  assert.equal(url.searchParams.has('ratings'), false);
  assert.equal(url.searchParams.has('speeds'), false);
  assert.equal(requests[0].options.headers.Authorization, 'Bearer test-only');
  h.update({ rating: '1800', kecepatan: 'rapid' });
  await flush();
  assert.equal(requests.length, 1);
  h.update({ token: '' });
  await flush();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].options.headers.Authorization, undefined);
});
