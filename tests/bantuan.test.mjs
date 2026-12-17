import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { createRequire } from "node:module";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { kelompokBantuan } from "../src/halaman/Bantuan/data/index.js";
import { antarmuka } from "../src/halaman/Bantuan/data/antarmuka.js";
import { sesiBaru, perbaruiTab, bacaSesiTab, simpanSesiTab } from "../src/modul/sesi/tabKerja.js";
const { act } = TestRenderer;
let bahasa = "id";
const muat = buatPemuatJsx({ "src/lib/i18n.jsx": { useI18n: () => ({ bahasa }) }, "src/components/ui/index.js": { PanelLayar: ({ children }) => React.createElement("section", null, children) } }, { "lucide-react": createRequire(import.meta.url)("lucide-react") });
const Bantuan = muat("src/halaman/Bantuan/Bantuan.jsx").default;

test("panduan bilingual lengkap dengan identitas unik dan struktur per fitur", () => {
  const ids = new Set();
  assert.equal(kelompokBantuan.length, 9);
  for (const grup of kelompokBantuan) {
    for (const lang of ["id", "en"]) assert.ok(grup.judul[lang]);
    for (const artikel of grup.artikel) {
      assert.ok(!ids.has(artikel.id)); ids.add(artikel.id);
      for (const lang of ["id", "en"]) {
        assert.ok(artikel.judul[lang]); assert.ok(artikel.ringkasan[lang]);
        assert.ok(artikel.langkah[lang].length >= 4); assert.ok(artikel.catatan[lang].length);
      }
    }
  }
});

for (const lang of ["id", "en"]) {
  test(`kelompok independen, pemilihan artikel, pencarian isi dan Escape (${lang})`, () => {
    bahasa = lang;
    let view; act(() => { view = TestRenderer.create(React.createElement(Bantuan)); });
    const menu = () => view.root.findByProps({ "data-uji": "bantuan-menu" });
    const groupButton = (nomor) => menu().findAllByType("button").filter((n) => n.props["aria-controls"])[nomor];
    assert.equal(groupButton(0).props["aria-expanded"], true);
    act(() => groupButton(1).props.onClick());
    assert.equal(groupButton(0).props["aria-expanded"], true);
    assert.equal(groupButton(1).props["aria-expanded"], true);
    const engine = kelompokBantuan[1].artikel[0];
    act(() => menu().findAllByType("button").find((n) => n.children.includes(engine.judul[lang])).props.onClick());
    assert.equal(menu().findByProps({ "aria-current": "page" }).children[0], engine.judul[lang]);
    assert.equal(view.root.findByProps({ "data-uji": "bantuan-artikel" }).findByType("h2").children[0], engine.judul[lang]);
    const input = view.root.findByProps({ type: "search" });
    assert.equal(input.parent.props.className, "relative w-full sm:w-[200px]");
    assert.ok(menu().props.className.includes("sm:w-[200px]"));
    const halaman = view.root.findByProps({ "data-uji": "bantuan-halaman" });
    assert.ok(halaman.props.className.includes("sm:grid-cols-[200px_minmax(0,1fr)]"));
    const konten = view.root.findByProps({ "data-uji": "bantuan-konten" });
    assert.ok(konten.props.className.includes("sm:row-start-1"));
    assert.ok(konten.props.className.includes("sm:row-span-2"));
    act(() => input.props.onChange({ target: { value: "token" } }));
    assert.ok(view.root.findByProps({ "data-uji": "bantuan-konten" }).findAllByType("button").length >= 2);
    act(() => input.props.onChange({ target: { value: "no-match-zzzz" } }));
    assert.ok(JSON.stringify(view.toJSON()).includes(antarmuka[lang].kosong));
    let stopped = false;
    act(() => input.props.onKeyDownCapture({ key: "Escape", preventDefault() {}, stopPropagation() { stopped = true; } }));
    assert.ok(stopped); assert.equal(input.props.value, "");
    act(() => groupButton(1).props.onClick());
    assert.equal(groupButton(1).props["aria-expanded"], false);
    assert.equal(view.root.findByProps({ id: groupButton(1).props["aria-controls"] }).props.hidden, true);
    assert.equal(view.root.findByProps({ "data-uji": "bantuan-artikel" }).findByType("h2").children[0], engine.judul[lang]);
    act(() => view.unmount());
  });
}

test("bantuan adalah layar samping dan mempertahankan tujuan papan serta sesi", () => {
  const sesi = sesiBaru(); const id = sesi.aktifId;
  const papan = perbaruiTab(sesi, id, { tampilan: "papan-analisis", tampilanPapan: "papan-analisis" });
  const bantuan = perbaruiTab(papan, id, { tampilan: "bantuan" });
  assert.equal(bantuan.daftar.length, 1);
  assert.equal(bantuan.daftar[0].tampilanPapan, "papan-analisis");
  assert.equal(bantuan.daftar[0].layarSamping, "bantuan");
  let data;
  const storage = { setItem(_k, value) { data = value; }, getItem() { return data; } };
  simpanSesiTab(storage, bantuan);
  const baca = bacaSesiTab(storage);
  assert.equal(baca.daftar[0].layarSamping, "bantuan");
  assert.equal(baca.daftar[0].tampilanPapan, "papan-analisis");
});
