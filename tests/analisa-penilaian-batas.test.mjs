import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { relative } from "./bantuPath.mjs";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import ts from "typescript";
import * as lamaPenilaian from "../src/halaman/Analisa/mesin/penilaian.js";
import * as implementasi from "../src/modul/analisis/penilaianLangkah.js";
import * as fasadPenilaian from "../src/modul/analisis/penilaian.js";
import * as utama from "../src/modul/analisis/index.js";
import * as engine from "../src/halaman/Analisa/mesin/engine.js";

const akar = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(akar, "src");
const ekstensi = [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"];
const lamaPath = "src/halaman/Analisa/mesin/penilaian.js";
const implPath = "src/modul/analisis/penilaianLangkah.js";
const fasadPath = "src/modul/analisis/penilaian.js";
const keamananPath = "src/modul/analisis/keamananBidak.js";
const bateraiPath = "src/modul/analisis/bateraiBidak.js";
const peluangPath = "src/modul/analisis/peluang.js";
const kurvaPeluangPath = "src/modul/analisis/kurvaPeluang.js";
const evaluasiPath = "src/modul/analisis/evaluasi.js";
const konvensiEvaluasiPath = "src/modul/analisis/konvensiEvaluasi.js";
const utamaPath = "src/modul/analisis/index.js";

const namaPenilaian = [
  "AMBANG_KERUGIAN_PELUANG",
  "JUMLAH_VARIAN",
  "KUNCI_KOMENTAR",
  "getMoveRating",
  "invertColor",
  "isForced",
  "isSacrifice",
];

function berkasKode(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entri) => {
    const path = resolve(dir, entri.name);
    if (entri.isDirectory()) return berkasKode(path);
    return entri.isFile() && ekstensi.includes(extname(path)) ? [path] : [];
  });
}

function astBerkas(path) {
  return ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true);
}

function referensi(path) {
  const hasil = [];
  function kunjungi(node) {
    let argumen;
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) argumen = node.moduleSpecifier;
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword
        || (ts.isIdentifier(node.expression) && node.expression.text === "require"))) argumen = node.arguments[0];
    if (argumen) {
      if (!ts.isStringLiteralLike(argumen) && /webpackIgnore:\s*true/.test(node.getText())) return;
      assert.ok(ts.isStringLiteralLike(argumen), `Referensi nonliteral: ${relative(akar, path)}`);
      if (!/\.(?:css|json)$/.test(argumen.text)) hasil.push(argumen.text);
    }
    ts.forEachChild(node, kunjungi);
  }
  kunjungi(astBerkas(path));
  return hasil;
}

function tujuan(source, ref) {
  const bersih = ref.split(/[?#]/, 1)[0];
  let dasar;
  if (bersih.startsWith("@/")) dasar = resolve(src, bersih.slice(2));
  else if (bersih.startsWith(".")) dasar = resolve(dirname(source), bersih);
  else return null;
  const kandidat = [dasar, ...ekstensi.map((ext) => dasar + ext), ...ekstensi.map((ext) => resolve(dasar, `index${ext}`))];
  const ditemukan = kandidat.find((path) => existsSync(path) && statSync(path).isFile());
  assert.ok(ditemukan, `Referensi tidak terpecahkan: ${relative(akar, source)} -> ${ref}`);
  return ditemukan;
}

function grafDari(awal) {
  const antrean = [resolve(akar, awal)];
  const diperiksa = new Set();
  const paket = new Set();
  while (antrean.length) {
    const path = antrean.shift();
    if (diperiksa.has(path)) continue;
    diperiksa.add(path);
    for (const ref of referensi(path)) {
      const target = tujuan(path, ref);
      if (target === null) paket.add(ref);
      else antrean.push(target);
    }
  }
  return { files: [...diperiksa].map((path) => relative(akar, path)).sort(), paket: [...paket].sort() };
}

function deklarasiReexport(sumberPath, targetPath, nama) {
  const file = resolve(akar, sumberPath);
  const statements = astBerkas(file).statements;
  assert.equal(statements.length, 1, sumberPath);
  const node = statements[0];
  assert.ok(ts.isExportDeclaration(node), sumberPath);
  assert.equal(tujuan(file, node.moduleSpecifier.text), resolve(akar, targetPath), sumberPath);
  assert.ok(node.exportClause && ts.isNamedExports(node.exportClause), sumberPath);
  assert.deepEqual(
    node.exportClause.elements.map((element) => (element.propertyName ?? element.name).text).sort(),
    [...nama].sort(),
    sumberPath,
  );
  assert.ok(node.exportClause.elements.every((element) => element.propertyName === undefined), sumberPath);
}

test("legacy shim, internal facade and implementation share exact penilaian APIs without touching main barrel", () => {
  for (const api of [implementasi, fasadPenilaian, lamaPenilaian]) {
    assert.deepEqual(Object.keys(api).sort(), namaPenilaian);
    assert.equal(Object.hasOwn(api, "default"), false);
  }
  for (const nama of namaPenilaian) {
    assert.strictEqual(fasadPenilaian[nama], implementasi[nama], nama);
    assert.strictEqual(lamaPenilaian[nama], implementasi[nama], nama);
    assert.equal(Object.hasOwn(utama, nama), false, nama);
  }
  assert.strictEqual(engine.invertColor, implementasi.invertColor);

  // Tahap 19 menjaga barrel publik index.js tetap pada 34 ekspor tanpa menambahkan penilaian.
  assert.equal(Object.hasOwn(utama, "default"), false);
  assert.equal(Object.keys(utama).length, 34);
});

test("mixed import paths share exact KUNCI_KOMENTAR mutable array and frozen AMBANG_KERUGIAN_PELUANG identities", () => {
  assert.equal(Object.isFrozen(implementasi.AMBANG_KERUGIAN_PELUANG), true);
  assert.strictEqual(lamaPenilaian.AMBANG_KERUGIAN_PELUANG, implementasi.AMBANG_KERUGIAN_PELUANG);
  assert.strictEqual(fasadPenilaian.AMBANG_KERUGIAN_PELUANG, implementasi.AMBANG_KERUGIAN_PELUANG);

  assert.equal(Object.isFrozen(lamaPenilaian.KUNCI_KOMENTAR), false);
  assert.strictEqual(lamaPenilaian.KUNCI_KOMENTAR, implementasi.KUNCI_KOMENTAR);
  assert.strictEqual(fasadPenilaian.KUNCI_KOMENTAR, implementasi.KUNCI_KOMENTAR);
  const panjangAwal = implementasi.KUNCI_KOMENTAR.length;
  try {
    lamaPenilaian.KUNCI_KOMENTAR.push("uji-batas-penilaian");
    assert.equal(fasadPenilaian.KUNCI_KOMENTAR.at(-1), "uji-batas-penilaian");
    assert.equal(implementasi.KUNCI_KOMENTAR.length, panjangAwal + 1);
  } finally {
    lamaPenilaian.KUNCI_KOMENTAR.pop();
  }
  assert.equal(implementasi.KUNCI_KOMENTAR.length, panjangAwal);
});

test("legacy shim and internal facade use direct named re-exports pointing to penilaianLangkah", () => {
  deklarasiReexport(fasadPath, implPath, namaPenilaian);
  deklarasiReexport(lamaPath, implPath, namaPenilaian);
});

test("penilaian entries depend only on penilaianLangkah, modul/analisis facades and chess.js without React or main barrel leak", () => {
  const dependensi = [
    implPath,
    keamananPath,
    bateraiPath,
    peluangPath,
    kurvaPeluangPath,
    evaluasiPath,
    konvensiEvaluasiPath,
  ];
  for (const awal of [fasadPath, lamaPath]) {
    const graph = grafDari(awal);
    assert.deepEqual(graph.files, [awal, ...dependensi].sort(), awal);
    assert.deepEqual(graph.paket, ["chess.js"], awal);
    assert.ok(graph.files.every((file) => extname(file) === ".js"), awal);
    assert.equal(
      graph.files.some((file) => file.startsWith("src/halaman/") && file !== awal),
      false,
      awal,
    );
    assert.equal(graph.files.some((file) => file.startsWith("src/modul/sesi/")), false, awal);
    assert.equal(graph.paket.includes("react"), false, awal);
  }

  const graphUtama = grafDari(utamaPath);
  for (const jalur of [fasadPath, implPath, keamananPath, bateraiPath]) {
    assert.equal(graphUtama.files.includes(jalur), false, jalur);
  }
});

test("penilaian imports stay safe on a server without touching browser globals, fetch or Worker", () => {
  for (const entryPath of [fasadPath, lamaPath]) {
    const url = pathToFileURL(resolve(akar, entryPath)).href;
    const script = `
      for (const key of ["window", "navigator", "WebAssembly", "localStorage", "sessionStorage", "document", "fetch"]) {
        Object.defineProperty(globalThis, key, { configurable: true, get() { throw new Error(key + " touched"); } });
      }
      globalThis.Worker = class { constructor() { throw new Error("worker created"); } };
      const api = await import(${JSON.stringify(url)});
      const forced = api.isForced({ before: "7k/6p1/4BKN1/8/8/8/8/8 b - - 0 1" });
      const rating = api.getMoveRating({
        staticEval: ["cp", "-20"],
        previousStaticEvals: [["cp", "20"]],
        bestMoveSan: "e4",
        moveSan: "e4",
        fen: "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -",
        color: "w",
        sacrifice: false,
        previousSacrifice: false,
        openings: {},
      });
      if (api.invertColor("w") !== "b" || forced !== true || rating.moveRating !== "best") {
        throw new Error("unexpected penilaian result: " + JSON.stringify({ forced, rating }));
      }
      console.log("ok");
    `;
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: akar, encoding: "utf8" });
    assert.equal(child.status, 0, `${entryPath}: ${child.stderr}`);
    assert.equal(child.stdout.trim(), "ok", entryPath);
  }
});

test("penilaian symbols have exactly one source definition in penilaianLangkah", () => {
  const simbolEkspor = [...namaPenilaian, "kerugianPeluang", "angkaAcak", "getAttackersDefenders", "couldBeSaved"];
  const definisi = Object.fromEntries(simbolEkspor.map((nama) => [nama, []]));
  const definisiEkspor = Object.fromEntries(namaPenilaian.map((nama) => [nama, []]));

  for (const path of berkasKode(src)) {
    const rel = relative(akar, path);
    const sf = astBerkas(path);
    function adaModifierEkspor(node) {
      return Boolean(node.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword));
    }
    function kunjungi(node) {
      if ((ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node))
          && node.name && ts.isIdentifier(node.name)) {
        const nama = node.name.text;
        if (Object.hasOwn(definisi, nama)) definisi[nama].push(rel);
        const targetNode = ts.isVariableDeclaration(node) ? node.parent?.parent : node;
        if (Object.hasOwn(definisiEkspor, nama) && targetNode && adaModifierEkspor(targetNode)) {
          definisiEkspor[nama].push(rel);
        }
      }
      ts.forEachChild(node, kunjungi);
    }
    kunjungi(sf);
  }

  for (const nama of namaPenilaian) {
    assert.deepEqual(definisiEkspor[nama], [implPath], `export ${nama}`);
  }
  for (const nama of simbolEkspor) {
    if (nama === "JUMLAH_VARIAN") {
      // overallGameComment.jsx mendefinisikan konstanta internal private JUMLAH_VARIAN = 4 tanpa ekspor.
      assert.deepEqual(
        definisi[nama].slice().sort(),
        [implPath, "src/halaman/Analisa/komponen/menu/analysis/moves/overallGameComment.jsx"].sort(),
      );
      continue;
    }
    assert.deepEqual(definisi[nama], [implPath], nama);
  }
});

test("only the four mapped application callers import penilaian symbols through the internal facade", () => {
  const callers = new Map([
    ["src/halaman/PapanAnalisis/logika/laporan.js", ["isSacrifice"]],
    ["src/modul/analisis/metrikAkurasi.js", ["invertColor"]],
    ["src/modul/analisis/dasarAntiCheat.js", ["invertColor"]],
    ["src/halaman/Analisa/mesin/engine.js", ["getMoveRating", "invertColor", "isForced", "isSacrifice"]],
  ]);
  for (const path of berkasKode(src)) {
    const imports = astBerkas(path).statements.filter((node) => ts.isImportDeclaration(node) && node.moduleSpecifier
      && tujuan(path, node.moduleSpecifier.text) === resolve(akar, fasadPath));
    if (imports.length === 0) continue;
    const file = relative(akar, path);
    assert.ok(callers.has(file), `Pemanggil tak terpetakan: ${file}`);
    assert.equal(imports.length, 1, file);
    const binding = imports[0].importClause?.namedBindings;
    assert.ok(binding && ts.isNamedImports(binding), file);
    assert.deepEqual(binding.elements.map((item) => (item.propertyName ?? item.name).text).sort(), callers.get(file).slice().sort(), file);
    callers.delete(file);
  }
  assert.deepEqual([...callers.keys()], []);
});

test("application code does not deep-import the legacy penilaian shim or private implementation", () => {
  const lama = resolve(akar, lamaPath);
  const internal = resolve(akar, implPath);
  const allowed = new Set([lamaPath, fasadPath].map((file) => resolve(akar, file)));
  for (const path of berkasKode(src)) {
    for (const ref of referensi(path)) {
      const target = tujuan(path, ref);
      assert.notEqual(target, lama, `${relative(akar, path)} -> ${ref}`);
      if (target === internal) assert.ok(allowed.has(path), `${relative(akar, path)} -> ${ref}`);
    }
  }
  // MesinProvider tetap di path lama dan modul Sesi tidak bergantung pada Analisis.
  assert.equal(existsSync(resolve(akar, "src/halaman/Analisa/konteks/mesin.jsx")), true);
  assert.equal(grafDari("src/modul/sesi/index.js").files.some((file) => file.startsWith("src/modul/analisis/")), false);
});
