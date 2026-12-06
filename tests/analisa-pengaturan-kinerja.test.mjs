import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { runInThisContext } from "node:vm";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import * as configContext from "../src/halaman/Analisa/konteks/configKonteks.js";
import { boardThemes } from "../src/halaman/Analisa/komponen/pengaturan/boardThemes.js";
import * as setBidak from "../src/components/chess/setBidak.js";
import { analisa as indonesia } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as english } from "../src/lib/terjemahan/en/analisa.js";

const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const noop = () => {};
function kompilasi(path, dependencies) {
  const filename = new URL(path, import.meta.url);
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    fileName: filename.pathname,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const factory = runInThisContext(`(function (require, module, exports) {\n${compiled}\n})`);
  const result = { exports: {} };
  factory((id) => {
    if (id === "react" || id === "react/jsx-runtime" || id === "chess.js") return require(id);
    if (id in dependencies) return dependencies[id];
    if (id === "./index.js" && ("./sakelarPengaturan.jsx" in dependencies || "./barisPengaturan.jsx" in dependencies)) return {
      SakelarPengaturan: dependencies["./sakelarPengaturan.jsx"]?.default,
      BarisPengaturan: dependencies["./barisPengaturan.jsx"]?.default,
      PilihTema: dependencies["./pilihTema.jsx"]?.default,
      GeserPengaturan: dependencies["./geserPengaturan.jsx"]?.default,
    };
    if (id === "../../../components/ui/index.js" && "./pilihRingkas.jsx" in dependencies) return { PilihRingkas: dependencies["./pilihRingkas.jsx"].default };
    if (id === "../../../components/svg/index.js" && ("../svg/piece.jsx" in dependencies || "../svg/rating.jsx" in dependencies || "../svg/sound-mute.jsx" in dependencies || "../svg/soundMax.jsx" in dependencies)) return { PieceSVG: dependencies["../svg/piece.jsx"]?.default, RatingSVG: dependencies["../svg/rating.jsx"]?.default, SoundMute: dependencies["../svg/sound-mute.jsx"]?.default, SoundMax: dependencies["../svg/soundMax.jsx"]?.default };
    if (id === "../../../components/chess/index.js" && filename.pathname.endsWith("/bestMoves.jsx") && "../game/board.jsx" in dependencies) return dependencies["../game/board.jsx"];
    if (filename.pathname.includes("/halaman/Pengaturan/komponen/")) {
      const lama = {"../../../modul/sesi/preferensi.js": "../../../../modul/sesi/preferensi.js", "../../../lib/i18n.jsx": "../../../../lib/i18n.jsx", "../../Analisa/komponen/pengaturan/pilihRingkas.jsx": "./pilihRingkas.jsx", "../../../components/chess/index.js": "./setBidak.js", "../../Analisa/komponen/svg/piece.jsx": "../svg/piece.jsx", "../../Analisa/komponen/svg/rating.jsx": "../svg/rating.jsx", "../../Analisa/komponen/svg/soundMax.jsx": "../svg/soundMax.jsx", "../../Analisa/komponen/svg/sound-mute.jsx": "../svg/sound-mute.jsx", "../../Analisa/komponen/game/board.jsx": "../game/board.jsx"}[id];
      if (lama && lama in dependencies) return dependencies[lama];
    }
    throw new Error(`Unexpected dependency: ${id}`);
  }, result, result.exports);
  return result.exports.default;
}

test("a setting updates only the relevant panels while theme changes reach every preview", async () => {
  const renders = { themes: 0, ratings: 0, moves: 0, best: 0 };
  const kosong = () => null;
  const saklar = (bagian) => function SwitchMock({ checked, onCheckedChange, "aria-label": label }) {
    renders[bagian]++;
    return React.createElement("button", { "aria-label": label, "aria-checked": checked, onClick: () => onCheckedChange(!checked) });
  };
  // Tema/set bidak kini dropdown ringkas; stub ini menghitung render dan
  // memetakan tiap pilihan ke tombol uji agar memoization tetap terukur.
  const pilih = (bagian) => function PilihMock({ nilai, pilihan, onChange }) {
    renders[bagian]++;
    return React.createElement("div", null, pilihan.map((p) => React.createElement("button", {
      key: p.id, "aria-label": p.label, "aria-checked": p.id === nilai, onClick: () => onChange(p.id),
    })));
  };
  const umum = {
    "../../../../modul/sesi/preferensi.js": { ...configContext, boardThemes, bacaTeks: () => null, tulis: noop },
    "../../../../lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
    "../svg/piece.jsx": { default: kosong },
    "../svg/rating.jsx": { default: kosong },
    "./barisPengaturan.jsx": { default: function BarisPengaturanUji({ children }) { return React.createElement("div", null, children); } },
  };
  const Themes = kompilasi("../src/halaman/Pengaturan/komponen/themes.jsx", {
    ...umum, "./pilihRingkas.jsx": { default: pilih("themes") }, "./setBidak.js": setBidak,
  });
  const Ratings = kompilasi("../src/halaman/Pengaturan/komponen/ratings.jsx", {
    ...umum, "./util/index.js": { capitalizeFirst: (value) => value[0].toUpperCase() + value.slice(1) },
    "./sakelarPengaturan.jsx": { default: saklar("ratings") },
    "./pilihRingkas.jsx": { default: pilih("ratings") },
  });
  const Moves = kompilasi("../src/halaman/Pengaturan/komponen/moves.jsx", {
    ...umum, "../svg/soundMax.jsx": { default: kosong }, "../svg/sound-mute.jsx": { default: kosong },
    "./sakelarPengaturan.jsx": { default: saklar("moves") },
    "./pilihRingkas.jsx": { default: pilih("moves") }, "./geserPengaturan.jsx": { default: kosong },
  });
  const BestMoves = kompilasi("../src/halaman/Pengaturan/komponen/bestMoves.jsx", {
    ...umum, "../game/board.jsx": { Arrow: kosong },
    "./sakelarPengaturan.jsx": { default: saklar("best") }, "./pilihRingkas.jsx": { default: pilih("best") },
  });
  function Harness() {
    const boardTheme = React.useState(0);
    const pieceSet = React.useState("cburnett");
    const usedRatings = React.useState(configContext.defaultUsedRatings);
    const highlightByRating = React.useState(true);
    const showArrows = React.useState(true);
    const arrowAfterMove = React.useState(true);
    const showLegalMoves = React.useState(true);
    const animateMoves = React.useState(true);
    const boardSounds = React.useState(true);
    const value = { boardTheme, pieceSet, usedRatings, highlightByRating, showArrows, arrowAfterMove, showLegalMoves, animateMoves, boardSounds };
    return React.createElement(configContext.ConfigContext.Provider, { value },
      React.createElement(Themes), React.createElement(Ratings), React.createElement(Moves, { aktif: false }), React.createElement(BestMoves));
  }
  let renderer;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); });
  const tombol = (label) => renderer.root.findAllByType("button").find((node) => node.props["aria-label"] === label);
  const awal = { ...renders };
  await act(async () => { tombol("analisa.pengaturan.suara").props.onClick(); });
  assert.equal(tombol("analisa.pengaturan.suara").props["aria-checked"], false);
  assert.equal(renders.themes, awal.themes);
  assert.equal(renders.ratings, awal.ratings);
  assert.equal(renders.best, awal.best);
  assert.ok(renders.moves > awal.moves);

  const setelahSuara = { ...renders };
  await act(async () => { tombol("Best").props.onClick(); });
  assert.equal(tombol("Best").props["aria-checked"], false);
  assert.ok(renders.ratings > setelahSuara.ratings);
  assert.equal(renders.moves, setelahSuara.moves);
  assert.equal(renders.themes, setelahSuara.themes);
  assert.equal(renders.best, setelahSuara.best);

  const setelahRating = { ...renders };
  await act(async () => { tombol("analisa.tema.biru").props.onClick(); });
  assert.equal(tombol("analisa.tema.biru").props["aria-checked"], true);
  for (const bagian of Object.keys(renders)) assert.ok(renders[bagian] > setelahRating[bagian], bagian);
  await act(async () => { renderer.unmount(); });
});

test("theme dropdown names match the visible colour labels while state and persistence stay correct", async () => {
  const Baris = kompilasi("../src/halaman/Pengaturan/komponen/barisPengaturan.jsx", {});
  const PilihRingkas = kompilasi("../src/components/ui/pilihRingkas.jsx", {});
  const previousDocument = globalThis.document;
  globalThis.document = { addEventListener() {}, removeEventListener() {} };
  const labelSpan = (node) => node.findAllByType("span").find((s) => typeof s.props.className === "string" && s.props.className.includes("truncate"));
  try {
    for (const dictionary of [indonesia, english]) {
      const saved = [];
      const Themes = kompilasi("../src/halaman/Pengaturan/komponen/themes.jsx", {
        "../../../../modul/sesi/preferensi.js": { ...configContext, boardThemes, bacaTeks: () => "0", tulis: (key, value) => saved.push([key, value]) },
        "../../../../lib/i18n.jsx": { useI18n: () => ({ t: (key) => key.split(".").reduce((value, part) => value?.[part], { analisa: dictionary }) }) },
        "./pilihRingkas.jsx": { default: PilihRingkas },
        "./setBidak.js": setBidak,
        "./barisPengaturan.jsx": { default: Baris },
      });
      function Harness() {
        const boardTheme = React.useState(0);
        const pieceSet = React.useState("cburnett");
        return React.createElement(configContext.ConfigContext.Provider, { value: { boardTheme, pieceSet } }, React.createElement(Themes));
      }
      let renderer;
      await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); });
      const labels = boardThemes.map((theme) => dictionary.tema[theme.kunci]);
      const temaLabel = dictionary.pengaturan.temaPapan;
      const trigger = () => renderer.root.findAllByProps({ "aria-haspopup": "listbox" }).find((n) => n.props["aria-label"] === temaLabel);
      const listbox = () => renderer.root.findAllByProps({ role: "listbox" }).find((n) => n.props["aria-label"] === temaLabel);
      const opsi = () => listbox().findAllByProps({ role: "option" });
      const bukaTema = async () => { if (!trigger().props["aria-expanded"]) await act(async () => { trigger().props.onClick(); }); };
      // Trigger menampilkan label tema terpilih (bawaan indeks 0).
      assert.equal(labelSpan(trigger()).children.join(""), labels[0]);
      await act(async () => { trigger().props.onClick(); });
      assert.equal(opsi().length, labels.length);
      opsi().forEach((li, index) => assert.equal(labelSpan(li.findByType("button")).children.join(""), labels[index]));
      // Memilih tiap opsi mempersist indeks yang benar dan menutup dropdown.
      for (let selected = 0; selected < labels.length; selected++) {
        await bukaTema();
        await act(async () => { opsi()[selected].findByType("button").props.onClick(); });
        assert.deepEqual(saved.at(-1), ["boardTheme", String(selected)]);
        assert.equal(trigger().props["aria-expanded"], false);
        assert.equal(labelSpan(trigger()).children.join(""), labels[selected]);
      }
      await act(async () => { renderer.unmount(); });
    }
  } finally {
    if (previousDocument === undefined) delete globalThis.document; else globalThis.document = previousDocument;
  }
});

test("barrel lokal dan adaptor lama mengekspor sakelar yang sama", () => {
  const muat = buatPemuatJsx();
  const implementasi = muat("src/halaman/Pengaturan/komponen/sakelarPengaturan.jsx");
  const barrel = muat("src/halaman/Pengaturan/komponen/index.js");
  const adaptor = muat("src/halaman/Analisa/komponen/pengaturan/sakelarPengaturan.jsx");
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(barrel).sort(), ["BarisPengaturan", "GeserPengaturan", "PilihTema", "SakelarPengaturan"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.SakelarPengaturan, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("baris lokal dan adaptor lama mengekspor komponen identik", () => {
  const muat = buatPemuatJsx();
  const implementasi = muat("src/halaman/Pengaturan/komponen/barisPengaturan.jsx");
  const barrel = muat("src/halaman/Pengaturan/komponen/index.js");
  const adaptor = muat("src/halaman/Analisa/komponen/pengaturan/barisPengaturan.jsx");
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.BarisPengaturan, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("baris mempertahankan judul, deskripsi opsional, kontrol dan garis tipis", () => {
  const Baris = buatPemuatJsx()("src/halaman/Pengaturan/komponen/index.js").BarisPengaturan;
  let renderer;
  act(() => { renderer = TestRenderer.create(React.createElement(Baris, { judul: "Judul", deskripsi: "Keterangan" }, React.createElement("button", null, "Kontrol"))); });
  assert.match(renderer.root.findAllByType("div")[0].props.className, /border-t border-border.*first:border-t-0/);
  assert.equal(renderer.root.findByType("p").children[0], "Keterangan");
  assert.equal(renderer.root.findByType("button").children[0], "Kontrol");
  assert.ok(JSON.stringify(renderer.toJSON()).includes("Judul"));
  act(() => renderer.update(React.createElement(Baris, { judul: "Judul" })));
  assert.equal(renderer.root.findAllByType("p").length, 0);
  assert.equal(renderer.root.findAllByType("button").length, 0);
  act(() => renderer.unmount());
});

test("settings switch preserves its boolean toggle behaviour", () => {
  const Sakelar = kompilasi("../src/halaman/Pengaturan/komponen/sakelarPengaturan.jsx", {});
  for (const checked of [true, false]) {
    const changes = [];
    const renderer = TestRenderer.create(React.createElement(Sakelar, {
      checked, onCheckedChange: (value) => changes.push(value), "aria-label": "Tampilkan panah",
    }));
    const button = renderer.root.findByType("button");
    assert.equal(button.props.type, "button");
    assert.equal(button.props.role, "switch");
    assert.match(button.props.className, /focus-visible:outline/);
    assert.ok(button.props.className.includes(checked ? "bg-backgroundBoxBoxHighlighted" : "bg-backgroundTrack"));
    assert.equal(button.props["aria-label"], "Tampilkan panah");
    assert.equal(button.props["aria-checked"], checked);
    assert.equal(button.findAllByType("span")[0].props["aria-hidden"], "true");
    act(() => button.props.onClick());
    assert.deepEqual(changes, [!checked]);
    renderer.unmount();
  }
});
