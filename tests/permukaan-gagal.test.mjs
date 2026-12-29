import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const flush = () => new Promise((resolve) => setImmediate(resolve));

function tangkapConsoleError(t) {
  const tercatat = [];
  const asli = console.error;
  console.error = (...args) => { tercatat.push(args); };
  t.after(() => { console.error = asli; });
  return tercatat;
}

test("i18n: kamus Inggris yang gagal dimuat dicatat dan fallback Indonesia dipakai", async (t) => {
  const galatImpor = new Error("kamus en hilang");
  const modulGagal = new Proxy({}, {
    get() { throw galatImpor; },
    ownKeys() { throw galatImpor; },
  });
  const permainanId = JSON.parse(readFileSync(new URL("../src/lib/terjemahan/id/permainan.json", import.meta.url), "utf8"));
  const muat = buatPemuatJsx({
    "src/lib/terjemahan/id/permainan.json": { default: permainanId },
    "src/lib/terjemahan/en/analisa.js": modulGagal,
    "src/lib/terjemahan/en/tekaTeki.js": modulGagal,
    "src/lib/terjemahan/en/permainan.json": modulGagal,
  });
  const { I18nProvider, useI18n } = muat("src/lib/i18n.jsx");

  const deskriptorLocal = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const deskriptorDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => "en", setItem: () => {} },
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { documentElement: {} },
  });
  t.after(() => {
    if (deskriptorLocal) Object.defineProperty(globalThis, "localStorage", deskriptorLocal);
    else delete globalThis.localStorage;
    if (deskriptorDocument) Object.defineProperty(globalThis, "document", deskriptorDocument);
    else delete globalThis.document;
  });

  const tercatat = tangkapConsoleError(t);
  let nilai;
  function Probe() {
    nilai = useI18n();
    return null;
  }
  let view;
  await act(async () => {
    view = TestRenderer.create(React.createElement(I18nProvider, null, React.createElement(Probe)));
    await flush();
    await flush();
  });
  t.after(() => act(() => view.unmount()));

  assert.equal(nilai.bahasa, "en");
  assert.equal(nilai.t("analisa.papan.judul"), "Papan", "fallback Indonesia tetap melayani kunci EN");
  assert.ok(
    tercatat.some((args) => String(args[0]).includes("[i18n] kamus Inggris analisa gagal dimuat") && args[1] === galatImpor),
    "kegagalan kamus analisa tercatat eksplisit",
  );
  assert.ok(
    tercatat.some((args) => String(args[0]).includes("[i18n] kamus Inggris permainan gagal dimuat")),
    "kegagalan kamus permainan tercatat eksplisit",
  );
});

test("useAssist: pencarian yang gagal dicatat dan bantuan kosong tetap aman", async (t) => {
  const galatMesin = new Error("assist engine unavailable");
  const muat = buatPemuatJsx({
    "src/modul/analisis/uci/engine.ts": { legalMoveCount: () => 20 },
    "src/modul/analisis/uci/useOwnEngine.ts": {
      useOwnEngine: () => () => ({ search: async () => { throw galatMesin; } }),
    },
    "src/modul/papan/util.ts": { uciOf: (m) => `${m.from}${m.to}${m.promotion ?? ""}` },
    "src/modul/analisis/review/classify.ts": { classifyMoves: () => [], terminalScore: () => null },
    "src/modul/analisis/openings.ts": { bookChecker: async () => () => false },
    "src/modul/sesi/permainan.ts": { useReviewDepth: () => 12 },
    "src/modul/analisis/review/positionEval.ts": {
      getCachedEval: () => null,
      isCut: () => false,
      putCachedEval: () => {},
      reviewSearchOptions: () => ({}),
      toPositionEval: (fen, r) => ({ fen, lines: r.lines, score: r.lines[0].score }),
    },
  });
  const { useAssist } = muat("src/modul/analisis/useAssist.ts");
  const tercatat = tangkapConsoleError(t);

  let state;
  function Probe() {
    state = useAssist({
      assist: { eval: true, engine: false, suggest: false, threats: false, feedback: false },
      fen: new Chess().fen(),
      moves: [],
      ply: 0,
      rate: "w",
      userTurn: false,
    });
    return null;
  }
  let view;
  await act(async () => {
    view = TestRenderer.create(React.createElement(Probe));
    await flush();
    await flush();
    await flush();
  });
  t.after(() => act(() => view.unmount()));

  assert.deepEqual(state.lines, []);
  assert.equal(state.score, undefined);
  assert.ok(
    tercatat.some((args) => String(args[0]).includes("[assist] pencarian posisi gagal") && args[1] === galatMesin),
    "kegagalan pencarian assist tercatat eksplisit",
  );
});
