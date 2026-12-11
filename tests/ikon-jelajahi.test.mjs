import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const muat = buatPemuatJsx({ "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children } });
const Ikon = muat("src/components/svg/ikon/IkonJelajahi.jsx").default;
const JALUR = "M12,22q-2.07,0-3.9-0.79q-1.82-0.79-3.17-2.14Q3.58,17.73 2.79,15.9T2,12Q2,9.92 2.79,8.1Q3.58,6.27 4.93,4.93Q6.28,3.57 8.1,2.79Q9.93,2 12,2q3.65,0 6.39,2.29t3.41,5.74H19.75Q19.28,8.2 18.04,6.76T15,4.6V5q0,0.82-0.59,1.41T13,7H11V9q0,0.42-0.29,0.71T10,10H8v2h2v3H9L4.2,10.2q-0.08,0.45-0.14,0.9T4,12q0,3.28 2.3,5.63T12,20v2Zm9.1-0.5l-3.2-3.2q-0.53,0.3-1.13,0.5T15.5,19q-1.88,0-3.19-1.31T11,14.5t1.31-3.19T15.5,10t3.19,1.31T20,14.5q0,0.67-0.2,1.28T19.3,16.9l3.2,3.2l-1.4,1.4Zm-3.82-5.23Q18,15.55 18,14.5t-0.72-1.78T15.5,12t-1.77,0.72T13,14.5t0.73,1.77T15.5,17t1.78-0.73Z";

test("ikon jelajahi terpisah diekspor pusat dengan path asli, ukuran 24px, dan warna tema", () => {
  assert.strictEqual(muat("src/components/svg/index.js").IkonJelajahi, Ikon);
  const view = TestRenderer.create(React.createElement(Ikon));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.viewBox, "0 0 24 24");
  assert.equal(svg.props.xmlns, "http://www.w3.org/2000/svg");
  assert.equal(svg.props.className, "h-6 w-6");
  assert.equal(svg.props.fill, "currentColor");
  assert.equal(svg.props["aria-hidden"], true);
  assert.equal(view.root.findByType("path").props.d, JALUR);
  view.unmount();
});

test("ikon jelajahi mendukung ukuran, kelas, label, dan props SVG pemakai", () => {
  let klik = 0;
  const view = TestRenderer.create(React.createElement(Ikon, {
    className: "h-4 w-4", width: 16, height: 16, ariaLabel: "Jelajahi", onClick: () => klik++,
  }));
  const svg = view.root.findByType("svg");
  assert.equal(svg.props.className, "h-4 w-4");
  assert.equal(svg.props.width, 16);
  assert.equal(svg.props.height, 16);
  assert.equal(svg.props.role, "img");
  assert.equal(svg.props["aria-label"], "Jelajahi");
  assert.equal(svg.props["aria-hidden"], undefined);
  svg.props.onClick();
  assert.equal(klik, 1);
  view.unmount();
});

test("tombol Jelajahi menggunakan ikon bersama tanpa menanam path di fitur atau mengubah aksi", () => {
  const kode = readFileSync(new URL("../src/halaman/Database/Database.jsx", import.meta.url), "utf8");
  assert.match(kode, /import \{ Back, IkonJelajahi \} from "\.\.\/\.\.\/components\/svg\/index\.js"/);
  assert.ok(kode.includes('<IkonJelajahi className="h-6 w-6 shrink-0" />'));
  assert.ok(kode.includes('onClick={() => setMode("tabel")}'));
  assert.ok(kode.includes('<span>{t("analisa.basisData.explore")}</span>'));
  assert.ok(!kode.includes('<span aria-hidden="true">→</span>'));
  assert.ok(!kode.includes(JALUR));
});
