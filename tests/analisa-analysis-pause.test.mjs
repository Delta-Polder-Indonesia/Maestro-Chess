import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

function TooltipTiruan({ children }) { return children; }
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: TooltipTiruan } });
const implementasi = muat("src/halaman/Analisa/komponen/menu/analysis/ikon/Pause.jsx");
const barrel = muat("src/halaman/Analisa/komponen/menu/analysis/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/pause.jsx");

test("barrel lokal dan adaptor lama mempertahankan identitas Pause", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["NextMove", "Pause", "Play", "SkipGame"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.Pause, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("Pause mempertahankan bentuk dan meneruskan kelas, klik dan label", () => {
  const renderer = TestRenderer.create(React.createElement(barrel.Pause));
  const hash = createHash("sha256").update(JSON.stringify(renderer.toJSON())).digest("hex");
  assert.equal(hash, "7fba857341485ca46f08f708c3651f4127256c62d8ef936c55bedd6c55b7ed92");
  assert.equal(renderer.root.findByType(TooltipTiruan).props.label, undefined);
  assert.equal(renderer.root.findByType("svg").props["aria-label"], undefined);
  renderer.unmount();

  let jumlahKlik = 0;
  const click = () => { jumlahKlik += 1; };
  const denganProps = TestRenderer.create(React.createElement(barrel.Pause, { class: "kelas-uji", className: "diabaikan", click, title: "Jeda" }));
  const svg = denganProps.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 493.796 493.796");
  assert.equal(svg.props.className, "kelas-uji");
  assert.equal(svg.props["aria-label"], "Jeda");
  assert.equal(denganProps.root.findByType(TooltipTiruan).props.label, "Jeda");
  assert.strictEqual(svg.props.onClick, click);
  svg.props.onClick();
  assert.equal(jumlahKlik, 1);
  denganProps.unmount();
});
