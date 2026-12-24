import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { renderToStaticMarkup } from "react-dom/server";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { useMuatPartai } from "../src/halaman/Analisa/komponen/game/useMuatPartai.js";

const require = createRequire(import.meta.url);
const { pathToRegexp } = require("next/dist/compiled/path-to-regexp");
const { act } = TestRenderer;
const baca = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("CSP dokumen menegakkan Trusted Types dengan default policy dan mempertahankan CSP worker", () => {
  const { headers } = JSON.parse(baca("vercel.json"));
  function kebijakan(path) {
    const cocok = headers.filter((rule) => pathToRegexp(rule.source).test(path));
    return cocok.flatMap((rule) => rule.headers).filter((h) => h.key === "Content-Security-Policy").at(-1).value;
  }
  const dasar = kebijakan("/engine/stockfish-18-lite-single.js");
  for (const path of ["/", "/attributions/", "/404.html", "/halaman-tidak-ada/"]) {
    const csp = kebijakan(path);
    assert.ok(csp.startsWith(dasar));
    assert.match(csp, /require-trusted-types-for 'script'/);
    assert.match(csp, /trusted-types nextjs nextjs#bundler maestro-worker default$/);
    assert.doesNotMatch(csp, /(?:img-src|script-src)[^;]*\bdata:/);
    assert.doesNotMatch(csp, /trusted-types[^;]*'allow-duplicates'/);
  }
  for (const path of ["/engine/maia3/maia-pekerja.js", "/engine/maia3/ort/ort.wasm.min.js", "/_next/static/chunks/worker.js"]) {
    assert.equal(kebijakan(path), dasar);
  }
  assert.match(dasar, /script-src 'self' 'wasm-unsafe-eval'/);
  assert.match(dasar, /worker-src 'self'/);
});

test("policy worker hanya menerima aset engine same-origin yang dikenal, termasuk subpath", async (t) => {
  const awal = { trustedTypes: globalThis.trustedTypes, location: globalThis.location };
  const basisAwal = process.env.NEXT_PUBLIC_BASE_PATH;
  t.after(() => {
    for (const [key, value] of Object.entries(awal)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
    if (basisAwal === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH;
    else process.env.NEXT_PUBLIC_BASE_PATH = basisAwal;
  });
  for (const [i, basis] of ["", "/Maestro-Chess"].entries()) {
    process.env.NEXT_PUBLIC_BASE_PATH = basis;
    globalThis.location = new URL(`https://contoh.test${basis}/`);
    let dibuat = 0;
    globalThis.trustedTypes = {
      createPolicy(nama, aturan) {
        assert.equal(nama, "maestro-worker");
        assert.deepEqual(Object.keys(aturan), ["createScriptURL"]);
        dibuat++;
        return { createScriptURL: (value) => ({ trusted: aturan.createScriptURL(value) }) };
      },
    };
    const { urlWorkerTepercaya } = await import(`../src/lib/asets.js?policy-test=${i}`);
    for (const nama of ["stockfish-nnue-16-single.js", "stockfish-16.1-lite-single.js", "stockfish-17-lite-single.js", "stockfish-18-lite-single.js", "stockfish-18.0.8-lite-single.js", "stockfish-19-lite-single.js", "maia3/maia-pekerja.js"]) {
      const url = `${basis}/engine/${nama}`;
      assert.equal(urlWorkerTepercaya(url).trusted, `https://contoh.test${url}`);
    }
    const fairy = `${basis}/fairy/fairy-stockfish.js`;
    assert.equal(urlWorkerTepercaya(fairy).trusted, `https://contoh.test${fairy}`);
    const loader = `${basis}/engine/stockfish-18.0.8-lite-single.js`;
    const wasm = `${basis}/engine/stockfish-18-lite-single.wasm`;
    assert.equal(urlWorkerTepercaya(`${loader}#${encodeURIComponent(wasm)}`).trusted, `https://contoh.test${loader}#${encodeURIComponent(wasm)}`);
    for (const buruk of ["https://asing.test/engine/stockfish-18-lite-single.js", "javascript:alert(1)", "data:text/javascript,alert(1)", "blob:https://contoh.test/id", `${basis}/engine/tidak-dikenal.js`, `${basis}/fairy/tidak-dikenal.js`, `${basis}/fairy/../engine/tidak-dikenal.js`, `${loader}?kode=1`, `${loader}#https%3A%2F%2Fasing.test%2Fx.wasm`, `${basis}/engine/../stockfish-18-lite-single.js`]) {
      assert.throws(() => urlWorkerTepercaya(buruk), TypeError, buruk);
    }
    assert.equal(dibuat, 1);
    delete globalThis.trustedTypes;
    assert.equal(urlWorkerTepercaya(loader), loader, "browser tanpa Trusted Types tetap memakai CSP biasa");
  }
});

test("mount papan kosong tidak mengunduh buku atau menjadwalkan prefetch saat idle", async (t) => {
  const semula = { fetch: globalThis.fetch, window: globalThis.window };
  t.after(() => {
    for (const [key, value] of Object.entries(semula)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  });
  let unduhan = 0;
  let idle = 0;
  globalThis.fetch = async () => { unduhan++; return { ok: true, json: async () => ({}) }; };
  globalThis.window = { requestIdleCallback() { idle++; }, cancelIdleCallback() {} };
  const noop = () => {};
  const input = {
    data: { format: "fen", string: "", pekerjaanId: "laporan:kosong" }, depth: 6,
    analyzeController: new AbortController(), boardSoundsRef: { current: false }, t: (key) => key,
    siapkan: async () => { throw new Error("Papan kosong tidak membutuhkan engine"); },
  };
  for (const key of ["Errors", "AnalyzeController", "PageState", "Tab", "Progress", "LangkahSementara", "Time", "Players", "Game", "Result", "Animation", "Arrows", "CustomLine", "AnalyzingMove", "MoveNumber", "White", "Playing", "Forward", "ReturnedToNormalGame"]) input[`set${key}`] = noop;
  function Probe() { useMuatPartai(input); return null; }
  let view;
  await act(async () => { view = TestRenderer.create(React.createElement(Probe)); });
  await new Promise((resolve) => setTimeout(resolve, 1600)); // Melampaui timer prefetch lama.
  assert.equal(unduhan, 0);
  assert.equal(idle, 0);
  await act(async () => view.unmount());
});

test("panel laporan dipecah secara dinamis, tanpa mengubah pemilik Game", () => {
  const kode = baca("src/halaman/Analisa/komponen/menu/menu.jsx");
  for (const path of ["./loading/grafikMuat.jsx", "./analysis/summary/summary.jsx", "./analysis/moves/moves.jsx"]) {
    assert.ok(kode.includes(`dynamic(() => import("${path}")`));
    assert.ok(!kode.includes(`from "${path}"`));
  }
  const { browserslist } = JSON.parse(baca("package.json"));
  assert.deepEqual(browserslist, ["Chrome >= 111", "Edge >= 111", "Firefox >= 115", "Safari >= 16.4", "ios_saf >= 16.4"]);
});


test("komentar partai merender nama PGN sebagai teks React tanpa sink innerHTML", () => {
  const muat = buatPemuatJsx({
    "src/components/svg/index.js": { RatingSVG: () => null },
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (k) => k }) },
    "src/modul/sesi/preferensi.js": { ConfigContext: React.createContext({}), tulis() {} },
  });
  const Comments = muat("src/halaman/Analisa/komponen/menu/analysis/moves/comments.jsx").default;
  const getComment = muat("src/halaman/Analisa/komponen/menu/analysis/moves/overallGameComment.jsx").default;
  const jahat = '<img src=x onerror="alert(1)"> & \'nama\'';
  const komentar = getComment([jahat, "Lawan"], "1-0", (_key, vars) => `${vars.menang} melawan ${vars.kalah}`);
  const view = TestRenderer.create(React.createElement(Comments, { overallGameComment: komentar }));
  assert.equal(view.root.findByType("div").props.dangerouslySetInnerHTML, undefined);
  assert.deepEqual(view.root.findAllByType("span").map((n) => n.children[0]), [jahat, "Lawan"]);
  const html = renderToStaticMarkup(React.createElement(Comments, { overallGameComment: komentar }));
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;img"));
  assert.ok(html.includes('class="font-extrabold text-foregroundBlackDark"'));
  const markupAsing = renderToStaticMarkup(React.createElement(Comments, { overallGameComment: "<script>alert(1)</script>" }));
  assert.ok(!markupAsing.includes("<script>"));
  view.unmount();
});
