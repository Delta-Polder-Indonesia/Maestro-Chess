import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const pemuat = buatPemuatJsx();
const BahasaAtribusi = pemuat("src/app/attributions/BahasaAtribusi.tsx").default;
const TeksLisensiMIT = pemuat("src/app/attributions/TeksLisensiMIT.jsx").default;

test("the static attribution export defaults to Indonesian before hydration", () => {
  const sebelumnya = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => "en" } });
  try {
    const markup = renderToStaticMarkup(React.createElement(BahasaAtribusi, {
      judulId: "Atribusi dan Lisensi — Maestro Chess", judulEn: "Attributions and Licenses — Maestro Chess",
      deskripsiId: "ID", deskripsiEn: "EN",
    }, React.createElement(TeksLisensiMIT)));
    assert.ok(markup.includes("Lisensi MIT"));
    assert.ok(!markup.includes("MIT License"));
    assert.ok(markup.includes("Hak cipta (c) 2026 Delta Polder Indonesia"));
  } finally {
    if (sebelumnya) Object.defineProperty(globalThis, "localStorage", sebelumnya);
    else delete globalThis.localStorage;
  }
});
