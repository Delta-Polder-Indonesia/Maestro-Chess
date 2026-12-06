import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

function TooltipTiruan({ children }) { return children; }
const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: TooltipTiruan } });
const implementasi = muat("src/halaman/Analisa/komponen/menu/analysis/ikon/SkipGame.jsx");
const barrel = muat("src/halaman/Analisa/komponen/menu/analysis/ikon/index.js");
const adaptor = muat("src/halaman/Analisa/komponen/svg/skipGame.jsx");

test("barrel lokal dan adaptor lama mempertahankan identitas SkipGame", () => {
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["NextMove", "Pause", "Play", "SkipGame"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.SkipGame, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("SkipGame mempertahankan bentuk dan meneruskan kelas, klik dan label", () => {
  const renderer = TestRenderer.create(React.createElement(barrel.SkipGame));
  const hash = createHash("sha256").update(JSON.stringify(renderer.toJSON())).digest("hex");
  assert.equal(hash, "01a9a7fbc89ba79edfd72be56533b1d6a116b4bbb1a29db02417b28d7d998ed1");
  assert.equal(renderer.root.findByType(TooltipTiruan).props.label, undefined);
  assert.equal(renderer.root.findByType("svg").props["aria-label"], undefined);
  renderer.unmount();

  let jumlahKlik = 0;
  const click = () => { jumlahKlik += 1; };
  const denganProps = TestRenderer.create(React.createElement(barrel.SkipGame, { class: "kelas-uji", className: "diabaikan", click, title: "Akhir" }));
  const svg = denganProps.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 493.796 493.796");
  assert.equal(svg.props.className, "kelas-uji");
  assert.equal(svg.props["aria-label"], "Akhir");
  assert.equal(denganProps.root.findByType(TooltipTiruan).props.label, "Akhir");
  assert.strictEqual(svg.props.onClick, click);
  svg.props.onClick();
  assert.equal(jumlahKlik, 1);
  denganProps.unmount();
});
