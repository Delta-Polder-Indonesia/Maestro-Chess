import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { PELAJARAN } from "../src/halaman/Learn/data.js";

const { act } = TestRenderer;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const dictionaries = Object.fromEntries(["id", "en", "es"].map((lang) => [
  lang,
  JSON.parse(readFileSync(new URL(`../src/lib/terjemahan/${lang}/permainan.json`, import.meta.url), "utf8")),
]));

function lookup(lang, key) {
  return key.split(".").reduce((value, part) => value?.[part], dictionaries[lang]);
}

function interpolate(value, options = {}) {
  if (typeof value !== "string") return value;
  return value.replace(/\{\{(\w+)\}\}/g, (_, key) => String(options[key] ?? `{{${key}}}`));
}

function translate(lang, key, options) {
  for (const candidate of [lang, "en", "es"]) {
    const value = lookup(candidate, key);
    if (typeof value === "string") return interpolate(value, options);
  }
  return key;
}

function PanelLayar({ children, kepalaIsi, judul, subjudul, headerKanan }) {
  return React.createElement("section", null,
    kepalaIsi ?? (judul || subjudul || headerKanan ? React.createElement("header", null,
      judul ? React.createElement("h1", null, judul) : null,
      subjudul ? React.createElement("p", null, subjudul) : null,
      headerKanan,
    ) : null),
    children,
  );
}

function lingkungan() {
  const rows = new Map();
  let clock = 0;
  const fakeI18n = {
    language: "id",
    getFixedT: (lang) => (key, options) => translate(lang, key, options),
    on() {},
    off() {},
  };
  const fakeDb = {
    lessonProgress: {
      toArray: async () => [...rows.values()],
      get: async (id) => rows.get(id),
    },
  };
  const fakePut = async (_table, row) => {
    const saved = { ...row, updatedAt: ++clock };
    rows.set(row.id, saved);
    return saved;
  };
  const engine = {
    calls: [],
    newGame: async () => {},
    search: async (fen, options) => {
      engine.calls.push({ fen, options });
      return { bestmove: "h8h7" };
    },
  };
  const ConfigContext = React.createContext({ pieceSet: ["cburnett"], boardTheme: [0], autoPromote: [false] });
  const load = buatPemuatJsx({
    "src/lib/terjemahan/i18nPermainan.ts": { default: fakeI18n, i18nReady: Promise.resolve() },
    "src/modul/koleksi/db.ts": { db: fakeDb, put: fakePut },
    "src/modul/analisis/uci/engine.ts": { sharedEngine: () => engine },
    "src/components/svg/index.js": {
      PieceSVG: ({ piece, color }) => React.createElement("span", { "data-piece": piece, "data-color": color }),
    },
    "src/modul/sesi/preferensi.js": {
      ConfigContext,
      boardThemes: [{ white: "#ffffff", black: "#000000", highlight: "#ffff00" }],
    },
    "src/components/ui/index.js": { PanelLayar },
  });
  return { load, rows, engine, fakePut };
}

async function render(element) {
  let renderer;
  await act(async () => { renderer = TestRenderer.create(element); });
  return renderer;
}

async function click(node) {
  await act(async () => { node.props.onClick(); });
}

function byTest(renderer, id) {
  return renderer.root.findByProps({ "data-uji": id });
}

function allText(node) {
  return node.children.map((child) => typeof child === "string" ? child : allText(child)).join(" ");
}

function flattenKeys(value, prefix = "", output = []) {
  for (const [key, child] of Object.entries(value ?? {})) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object" && !Array.isArray(child)) flattenKeys(child, path, output);
    else output.push(path);
  }
  return output;
}

function placeholders(value) {
  return [...String(value).matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort();
}

test("kamus Learn ID/EN/ES lengkap dan seluruh kunci kurikulum dapat diterjemahkan", () => {
  const learnKeys = Object.fromEntries(["id", "en", "es"].map((lang) => [lang, flattenKeys(dictionaries[lang].learn).sort()]));
  assert.deepEqual(learnKeys.en, learnKeys.id);
  assert.deepEqual(learnKeys.es, learnKeys.id);
  for (const lang of ["id", "en", "es"]) {
    assert.equal(typeof lookup(lang, "learn.title"), "string");
    for (const lesson of PELAJARAN) {
      for (const key of [lesson.title, lesson.intro, ...lesson.steps.map((step) => step.text)]) {
        assert.equal(typeof lookup(lang, key), "string", `${lang}: ${key}`);
      }
    }
  }
  assert.equal(lookup("id", "learn.title"), "Belajar catur");
  assert.equal(lookup("en", "learn.title"), "Learn chess");
  assert.equal(lookup("es", "learn.title"), "Aprende ajedrez");
  for (const key of flattenKeys(dictionaries.id.learn)) {
    assert.deepEqual(placeholders(lookup("id", key)), placeholders(lookup("en", key)), `EN ${key}`);
    assert.deepEqual(placeholders(lookup("es", key)), placeholders(lookup("id", key)), `ES ${key}`);
  }
});

test("katalog menampilkan 16 pelajaran dan navigasi kembali ke katalog", async () => {
  const env = lingkungan();
  const Learn = env.load("src/halaman/Learn/Learn.jsx").default;
  const renderer = await render(React.createElement(Learn));
  assert.equal(renderer.root.findAll((node) => String(node.props["data-uji"] ?? "").startsWith("learn-lesson-")).length, 16);
  assert.equal(renderer.root.findAll((node) => String(node.props["data-uji"] ?? "").startsWith("learn-category-")).length, 4);
  await click(byTest(renderer, "learn-lesson-langkah-bidak"));
  assert.ok(byTest(renderer, "papan-pelajaran"));
  assert.equal(allText(renderer.root.findByType("h1")), "Langkah bidak");
  await click(byTest(renderer, "learn-back"));
  assert.ok(byTest(renderer, "learn-lesson-langkah-bidak"));
  await act(async () => renderer.unmount());
});

test("papan mengirim langkah benar, melanjutkan langkah, dan retry memulihkan posisi", async () => {
  const env = lingkungan();
  const Pelajaran = env.load("src/halaman/Learn/Pelajaran.jsx").default;
  const renderer = await render(React.createElement(Pelajaran, { pelajaran: PELAJARAN[0] }));
  await click(byTest(renderer, "petak-e2"));
  await click(byTest(renderer, "petak-e4"));
  assert.ok(byTest(renderer, "learn-next-step"));
  assert.match(allText(renderer.root), /Benar!/);
  await click(byTest(renderer, "learn-next-step"));
  assert.equal(byTest(renderer, "papan-pelajaran").props["data-fen"], PELAJARAN[0].steps[1].fen);
  await act(async () => renderer.unmount());

  const second = await render(React.createElement(Pelajaran, { pelajaran: PELAJARAN[0] }));
  await click(byTest(second, "petak-e2"));
  await click(byTest(second, "petak-e3"));
  assert.match(allText(second.root), /belum tepat/);
  await click(byTest(second, "learn-retry"));
  assert.equal(byTest(second, "papan-pelajaran").props["data-fen"], PELAJARAN[0].steps[0].fen);
  await act(async () => second.unmount());
});

test("hint, solusi, dan fallback bahasa ES/EN bekerja pada layar", async () => {
  const env = lingkungan();
  const Pelajaran = env.load("src/halaman/Learn/Pelajaran.jsx").default;
  const renderer = await render(React.createElement(Pelajaran, { pelajaran: PELAJARAN[0], bahasa: "es" }));
  assert.equal(allText(renderer.root.findByType("h1")), "Movimiento del peón");
  await click(byTest(renderer, "learn-hint"));
  assert.equal(renderer.root.findAll((node) => node.props["data-petunjuk"] === "true").length, 2);
  await click(byTest(renderer, "learn-solution"));
  assert.ok(byTest(renderer, "solusi-pelajaran"));
  assert.ok(byTest(renderer, "learn-next-step"));
  await act(async () => renderer.unmount());

  const Probe = () => {
    const { t } = env.load("src/halaman/Learn/usePelajaran.js").useBahasaPelajaran("en");
    return React.createElement("span", null, t("learn.title"));
  };
  const probe = await render(React.createElement(Probe));
  assert.equal(allText(probe.root), "Learn chess");
  await act(async () => probe.unmount());
});

test("practice memanggil engine dan menerapkan balasan pada papan", async () => {
  const env = lingkungan();
  const Pelajaran = env.load("src/halaman/Learn/Pelajaran.jsx").default;
  const lesson = {
    id: "practice-test",
    category: "endgames",
    title: "lessons.raja-dama.title",
    intro: "lessons.raja-dama.intro",
    steps: [{ kind: "practice", fen: "7k/8/5K2/8/8/8/8/6Q1 w - - 0 1", goal: "win", text: "lessons.raja-dama.steps.0", elo: 1200 }],
  };
  const renderer = await render(React.createElement(Pelajaran, { pelajaran: lesson, engine: env.engine }));
  await click(byTest(renderer, "petak-g1"));
  await click(byTest(renderer, "petak-g2"));
  assert.equal(env.engine.calls.length, 1);
  assert.match(byTest(renderer, "papan-pelajaran").props["data-fen"], /^8\/7k\//);
  await act(async () => renderer.unmount());
});

test("panel nonaktif mengunci papan dan seluruh aksi tanpa mengubah sesi", async () => {
  const env = lingkungan();
  const Pelajaran = env.load("src/halaman/Learn/Pelajaran.jsx").default;
  const renderer = await render(React.createElement(Pelajaran, { pelajaran: PELAJARAN[0], aktif: false }));
  const initialFen = byTest(renderer, "papan-pelajaran").props["data-fen"];
  assert.ok(renderer.root.findAll((node) => node.props["data-petak"]).every((node) => node.props.disabled));
  for (const id of ["learn-hint", "learn-solution", "learn-retry"]) assert.equal(byTest(renderer, id).props.disabled, true);
  await click(byTest(renderer, "petak-e2"));
  await click(byTest(renderer, "petak-e4"));
  await click(byTest(renderer, "learn-hint"));
  assert.equal(byTest(renderer, "papan-pelajaran").props["data-fen"], initialFen);
  assert.equal(env.engine.calls.length, 0);
  await act(async () => renderer.update(React.createElement(Pelajaran, { pelajaran: PELAJARAN[0], aktif: true })));
  assert.equal(byTest(renderer, "learn-hint").props.disabled, false);
  await act(async () => renderer.unmount());
});

test("petak Learn terkunci tetap dapat difokuskan tetapi tidak mengirim langkah", async () => {
  const env = lingkungan();
  const PapanPelajaran = env.load("src/halaman/Learn/PapanPelajaran.jsx").default;
  const calls = [];
  const renderer = await render(React.createElement(PapanPelajaran, {
    fen: PELAJARAN[0].steps[0].fen,
    terkunci: true,
    onLangkah: (intent) => calls.push(intent),
    t: (key) => key,
  }));
  try {
    const squares = renderer.root.findAll((node) => node.props["data-petak"]);
    assert.equal(squares.length, 64);
    assert.ok(squares.every((node) => node.props.disabled === false), "jangan matikan tombol yang sedang memegang fokus");
    await click(byTest(renderer, "petak-e2"));
    await click(byTest(renderer, "petak-e4"));
    assert.deepEqual(calls, [], "controller bersama tetap menolak langkah saat terkunci");
  } finally {
    await act(async () => renderer.unmount());
  }
});

test("atribut petak bersama dapat menonaktifkan tab stop pada papan statis", async () => {
  const env = lingkungan();
  const PapanTekaTeki = env.load("src/halaman/TekaTeki/papan/papanTekaTeki.jsx").default;
  const { I18nContext } = env.load("src/lib/i18n.jsx");
  const renderer = await render(React.createElement(
    I18nContext.Provider,
    { value: { bahasa: "id", setBahasa: () => {}, t: (key) => key } },
    React.createElement(PapanTekaTeki, {
      fen: PELAJARAN[0].steps[0].fen,
      ukuran: 320,
      terkunci: true,
      atributPetak: () => ({ tabIndex: -1, disabled: true }),
      atributPapan: { role: "img", "aria-label": "Pratinjau" },
    }),
  ));
  const squares = renderer.root.findAll((node) => node.props["data-petak"]);
  assert.equal(squares.length, 64);
  assert.ok(squares.every((node) => node.props.tabIndex === -1 && node.props.disabled));
  await act(async () => renderer.unmount());
});

test("tombol Settings Learn tersedia pada katalog dan pelajaran tanpa mengubah sesi", async () => {
  const env = lingkungan();
  const calls = [];
  const Learn = env.load("src/halaman/Learn/Learn.jsx").default;
  const catalog = await render(React.createElement(Learn, { onPengaturan: () => calls.push("katalog") }));
  await click(byTest(catalog, "learn-pengaturan"));
  assert.deepEqual(calls, ["katalog"]);
  await act(async () => catalog.unmount());

  const Pelajaran = env.load("src/halaman/Learn/Pelajaran.jsx").default;
  const practice = await render(React.createElement(Pelajaran, {
    pelajaran: PELAJARAN[0],
    onPengaturan: () => calls.push("pelajaran"),
  }));
  const fen = byTest(practice, "papan-pelajaran").props["data-fen"];
  await click(byTest(practice, "learn-pengaturan"));
  assert.deepEqual(calls, ["katalog", "pelajaran"]);
  assert.equal(byTest(practice, "papan-pelajaran").props["data-fen"], fen);
  await act(async () => practice.unmount());
});

test("progres lokal monoton dan tidak mundur saat simpan berulang", async () => {
  const env = lingkungan();
  const previous = globalThis.localStorage;
  const values = new Map();
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  try {
    const { simpanProgres } = env.load("src/halaman/Learn/usePelajaran.js");
    await simpanProgres(PELAJARAN[0], 1, false);
    const second = await simpanProgres(PELAJARAN[0], 0, false);
    assert.equal(second.stepsDone, 1);
    const third = await simpanProgres(PELAJARAN[0], 2, true);
    assert.equal(third.stepsDone, 2);
    assert.equal(third.completed, true);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});
