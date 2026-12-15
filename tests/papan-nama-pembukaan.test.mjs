import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
test("nama mengikuti prefix posisi, bertahan di luar buku, mundur dan reset tanpa bocoran masa depan", async () => {
  let calls = 0, resolve;
  const janji = new Promise((r) => { resolve = r; });
  const muat = buatPemuatJsx({ "src/modul/analisis/buku.js": { cariNamaPembukaan: () => { calls++; return janji; } } });
  const useNama = muat("src/halaman/PapanAnalisis/logika/useNamaPembukaan.js").default;
  let nama;
  function Harness(props) { nama = useNama(props); return null; }
  const riwayat = [{ fen: "root" }, { fen: "e4" }, { fen: "e5" }, { fen: "outside" }];
  let view;
  await act(async () => { view = TestRenderer.create(React.createElement(Harness, { riwayat, indeks: 0, aktif: true })); });
  assert.equal(calls, 0, "belum mengunduh hanya untuk posisi awal");
  await act(async () => view.update(React.createElement(Harness, { riwayat, indeks: 3, aktif: true })));
  assert.equal(calls, 1);
  assert.equal(nama, "");
  await act(async () => resolve((fen) => ({ e4: "King's Pawn", e5: "Open Game" })[fen]));
  assert.equal(nama, "Open Game");
  await act(async () => view.update(React.createElement(Harness, { riwayat, indeks: 1, aktif: true })));
  assert.equal(nama, "King's Pawn");
  await act(async () => view.update(React.createElement(Harness, { riwayat, indeks: 0, aktif: true })));
  assert.equal(nama, "");
  await act(async () => view.update(React.createElement(Harness, { riwayat: [{ fen: "root" }, { fen: "new game" }], indeks: 1, aktif: true })));
  assert.equal(nama, "", "tidak membawa nama dari partai sebelumnya");
  assert.equal(calls, 1);
  act(() => view.unmount());
});

test("tab nonaktif tidak memuat buku dan hasil async lama tidak menulis setelah unmount", async () => {
  let calls = 0, resolve;
  const muat = buatPemuatJsx({ "src/modul/analisis/buku.js": { cariNamaPembukaan: () => { calls++; return new Promise((r) => { resolve = r; }); } } });
  const useNama = muat("src/halaman/PapanAnalisis/logika/useNamaPembukaan.js").default;
  function Harness(props) { useNama(props); return null; }
  const props = { riwayat: [{}, { fen: "x" }], indeks: 1, aktif: false };
  let view;
  await act(async () => { view = TestRenderer.create(React.createElement(Harness, props)); });
  assert.equal(calls, 0);
  await act(async () => view.update(React.createElement(Harness, { ...props, aktif: true })));
  assert.equal(calls, 1);
  act(() => view.unmount());
  await act(async () => resolve(() => "Opening"));
});
