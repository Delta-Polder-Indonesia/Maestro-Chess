import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { alamatSuara, aturKoleksiPengguna, SUARA } from "../src/lib/suara.js";

const { act } = TestRenderer;

test("game ready berbunyi sekali per soal; menunggu pembuka/pra-game dan tidak berulang saat pindah tab", () => {
  const calls = [];
  const hook = buatPemuatJsx({ "src/lib/suara.js": { SUARA: { mulai: "game-start" }, mainkanSuara: (nama) => calls.push(nama) } })("src/lib/useSuaraGameSiap.js").default;
  function Probe({ id, siap = true, nyala = true }) { hook(id, siap, nyala); return null; }
  let view;
  const render = (props) => act(() => {
    const el = React.createElement(Probe, props);
    if (view) view.update(el); else view = TestRenderer.create(el);
  });
  render({ id: null, siap: false });
  render({ id: "soal:1", siap: false });
  assert.equal(calls.length, 0);
  render({ id: "soal:1" });
  render({ id: "soal:1" });
  render({ id: "soal:1", siap: false });
  render({ id: "soal:1" });
  assert.deepEqual(calls, ["game-start"]);
  render({ id: "soal:2", siap: false });
  render({ id: "soal:2" });
  render({ id: "soal:1" });
  assert.equal(calls.length, 2);
  render({ id: "soal:3", nyala: false });
  render({ id: "soal:3", nyala: true });
  assert.equal(calls.length, 2, "unmute tidak membunyikan permainan lama");
  render({ id: "run-baru:1" });
  assert.equal(calls.length, 3);
  act(() => view.unmount());
});

test("game ready selalu menunjuk MP3 yang diminta termasuk koleksi klasik", () => {
  try {
    for (const koleksi of ["standard", "klasik", "lisp"]) {
      aturKoleksiPengguna(koleksi);
      assert.match(alamatSuara(SUARA.mulai), /\/sounds\/standard\/game-start\.mp3$/);
    }
  } finally { aturKoleksiPengguna("standard"); }
});
