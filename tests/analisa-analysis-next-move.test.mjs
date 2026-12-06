import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

function TooltipTiruan({ children }) { return children; }
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: TooltipTiruan } });
const implementasi = muat("src/halaman/Analisa/komponen/menu/analysis/ikon/NextMove.jsx");
const barrel = muat("src/halaman/Analisa/komponen/menu/analysis/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/nextMove.jsx");

test("barrel lokal dan adaptor lama mempertahankan identitas NextMove", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["NextMove", "Pause", "Play", "SkipGame"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.NextMove, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("NextMove mempertahankan bentuk dan meneruskan kelas, klik dan label", () => {
  const renderer = TestRenderer.create(React.createElement(barrel.NextMove));
  const hash = createHash("sha256").update(JSON.stringify(renderer.toJSON())).digest("hex");
  assert.equal(hash, "e1d5764880dba69092edb1e1d89503a63aab336eb925774d8e7190a77bb6fcfe");
  assert.equal(renderer.root.findByType(TooltipTiruan).props.label, undefined);
  assert.equal(renderer.root.findByType("svg").props["aria-label"], undefined);
  renderer.unmount();

  let jumlahKlik = 0;
  const click = () => { jumlahKlik += 1; };
  const denganProps = TestRenderer.create(React.createElement(barrel.NextMove, { class: "kelas-uji", className: "diabaikan", click, title: "Maju" }));
  const svg = denganProps.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 493.796 493.796");
  assert.equal(svg.props.className, "kelas-uji");
  assert.equal(svg.props["aria-label"], "Maju");
  assert.equal(denganProps.root.findByType(TooltipTiruan).props.label, "Maju");
  assert.strictEqual(svg.props.onClick, click);
  svg.props.onClick();
  assert.equal(jumlahKlik, 1);
  denganProps.unmount();
});
