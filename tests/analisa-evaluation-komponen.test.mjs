import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({
  "src/components/chess/ChessPiece.jsx": { ChessPiece: () => null },
  "src/halaman/Analisa/komponen/game/komponen/Coronation.jsx": { default: () => null },
});
const Evaluation = muat("src/halaman/Analisa/komponen/game/komponen/Evaluation.jsx").default;

test("implementasi, barrel named dan adaptor default beridentitas sama", () => {
  const barrel = muat("src/halaman/Analisa/komponen/game/komponen/index.js");
  const adaptor = muat("src/halaman/Analisa/komponen/game/evaluation.jsx");
  assert.strictEqual(barrel.Evaluation, Evaluation);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(adaptor.default, Evaluation);
});

test("bar evaluasi mempertahankan skor dan perspektif saat data berikutnya belum tersedia", () => {
  const { act } = TestRenderer;
  let view;
  const render = (advantage, whiteMoving = true, white = true) => React.createElement(Evaluation, { size: 320, white, advantage, whiteMoving });
  act(() => { view = TestRenderer.create(render(null)); });
  const bar = () => view.root.find((n) => typeof n.props.className === "string" && n.props.className.includes("bg-evaluationBarBlack"));
  const awal = bar();
  assert.equal(bar().children[0].props.style.transform, "scaleY(0.5)");
  assert.equal(bar().children[1].children[0].children[0], "—");
  act(() => view.update(render(["cp", "200"], false)));
  assert.equal(bar().children[0].props.style.transform, "scaleY(0.275)");
  assert.strictEqual(bar(), awal);
  for (const kosong of [null, undefined, ["cp", ""], ["tidak-valid", "900"]]) {
    act(() => view.update(render(kosong, true)));
    assert.strictEqual(bar(), awal);
    assert.equal(bar().children[0].props.style.transform, "scaleY(0.275)");
    assert.equal(bar().children[1].children[0].children[0], "2.0");
    assert.equal(bar().children[0].props.style.transition, "transform 0.4s");
  }
  act(() => view.update(render(null, true, false)));
  assert.strictEqual(bar(), awal);
  assert.equal(bar().children[0].props.style.transformOrigin, "top");
  assert.equal(bar().children[0].props.style.transform, "scaleY(0.275)");
  act(() => view.update(render(["cp", "0"], true)));
  assert.equal(bar().children[0].props.style.transform, "scaleY(0.5)");
  assert.equal(bar().children[1].children[0].children[0], "0.0");
  act(() => view.unmount());
});

test("bar evaluasi mempertahankan centipawn, mate, orientasi dan tata letak", () => {
  const kasus = [
    { advantage: ["cp", "200"], whiteMoving: true, percent: 72.5, label: "2.0" },
    { advantage: ["cp", "200"], whiteMoving: false, percent: 27.5, label: "2.0" },
    { advantage: ["cp", "999"], whiteMoving: true, percent: 95, label: "10.0" },
    { advantage: ["cp", "-999"], whiteMoving: true, percent: 5, label: "10.0" },
    { advantage: ["mate", "0"], whiteMoving: true, percent: 0, label: "0-1" },
    { advantage: ["mate"], whiteMoving: false, percent: 100, label: "1-0" },
    { advantage: ["mate", "3"], whiteMoving: true, percent: 100, label: "M3" },
    { advantage: ["mate", "3"], whiteMoving: false, percent: 0, label: "M3" },
    { advantage: ["mate", "-2"], whiteMoving: true, percent: 0, label: "M2" },
  ];
  for (const white of [true, false]) for (const navTop of [true, false]) for (const { advantage, whiteMoving, percent, label } of kasus) {
    const view = TestRenderer.create(React.createElement(Evaluation, { size: 320, white, navTop, advantage, whiteMoving }));
    const node = view.toJSON();
    const dimensi = navTop ? "width" : "height";
    assert.equal(node.props.style[dimensi], 320);
    assert.ok(node.props.className.includes(white ? "navTop:justify-end justify-start" : "navTop:justify-start justify-end"));
    assert.equal(node.children[0].props.style[dimensi], undefined);
    assert.equal(node.children[0].props.style.transform, `${navTop ? "scaleX" : "scaleY"}(${percent / 100})`);
    assert.equal(node.children[0].props.style.transformOrigin, navTop ? (white ? "left" : "right") : (white ? "bottom" : "top"));
    assert.equal(node.children[0].props.style.transition, "transform 0.4s");
    assert.equal(node.children[0].props.style.willChange, "transform");
    const labels = node.children[1].children;
    assert.deepEqual(labels.map((n) => n.children[0]), [label, label]);
    const winning = white ? percent >= 50 : percent <= 50;
    assert.deepEqual(labels.map((n) => n.props.style.opacity), winning ? [0, 100] : [100, 0]);
    assert.deepEqual(labels.map((n) => n.props.className), white ? ["text-foreground", "text-background"] : ["text-background", "text-foreground"]);
    view.unmount();
  }
});
