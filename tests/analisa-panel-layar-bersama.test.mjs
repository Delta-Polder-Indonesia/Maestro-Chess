import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children }, "src/components/ui/SelectDaftar.jsx": { default: () => null } });
const implementasi = muat("src/components/ui/PanelLayar.jsx");
const barrel = muat("src/components/ui/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/nav/PanelLayar.jsx");

test("panel, barrel dan adaptor lama mengekspor komponen identik", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.PanelLayar, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("panel tanpa kepala mempertahankan konten dan kelas ukuran bawaan", () => {
  const view = TestRenderer.create(React.createElement(barrel.PanelLayar, null, "Isi"));
  const section = view.root.findByType("section");
  assert.match(section.props.className, /h-full min-h-0 w-full flex-col select-text/);
  assert.equal(view.root.findAllByType("h1").length, 0);
  assert.equal(view.root.findAllByType("p").length, 0);
  const divs = view.root.findAllByType("div");
  assert.equal(divs.length, 2);
  assert.match(divs[0].props.className, /px-3 sm:px-5 py-3 sm:py-4/);
  assert.equal(divs[1].children[0], "Isi");
  view.unmount();
});

test("kepala, subjudul, slot dan kelas responsif mempertahankan props", () => {
  const props = { judul: "Judul", subjudul: "Subjudul", headerKanan: React.createElement("button", null, "Aksi"), className: "kelas-luar", lebarMaks: "max-w-[720px]", kelasKonten: "p-2" };
  const view = TestRenderer.create(React.createElement(barrel.PanelLayar, props, "Konten"));
  assert.equal(view.root.findByType("h1").children[0], "Judul");
  assert.equal(view.root.findByType("p").children[0], "Subjudul");
  assert.equal(view.root.findByType("button").children[0], "Aksi");
  assert.match(view.root.findByType("section").props.className, /kelas-luar/);
  const divs = view.root.findAllByType("div");
  assert.ok(divs.some((x) => /border-b border-border/.test(x.props.className) && /sm:flex-row sm:flex-wrap/.test(x.props.className)));
  assert.ok(divs.some((x) => /p-2/.test(x.props.className)));
  assert.ok(divs.some((x) => /max-w-\[720px\]/.test(x.props.className) && x.children.includes("Konten")));
  view.update(React.createElement(barrel.PanelLayar, { ...props, bawahJudul: "Bawah", kepalaRapat: true, kepalaRapatPb: "pb-9" }, "Konten"));
  assert.equal(view.root.findAllByType("p").length, 0);
  assert.ok(view.root.findAllByType("div").some((x) => x.children.includes("Bawah") && /overflow-x-auto/.test(x.props.className)));
  assert.ok(view.root.findAllByType("div").some((x) => /flex-nowrap/.test(x.props.className) && /pb-9/.test(x.props.className)));
  view.unmount();
});

test("kepala khusus menampung kontrol tanpa h1 dan tanpa menduplikasi kepala bawaan", () => {
  const view = TestRenderer.create(React.createElement(barrel.PanelLayar, {
    kepalaIsi: React.createElement("button", null, "Kembali"), judul: "Tidak ditampilkan", headerKanan: "Kepala lama",
  }, "Tabel"));
  assert.equal(view.root.findAllByType("h1").length, 0);
  assert.equal(view.root.findByProps({ "data-uji": "panel-kepala-khusus" }).findByType("button").children[0], "Kembali");
  assert.equal(view.root.findAllByType("div").some((n) => n.children.includes("Kepala lama")), false);
  view.unmount();
});
