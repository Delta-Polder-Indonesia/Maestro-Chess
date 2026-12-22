/**
 * Batas modul sidik alat bantu live.
 *
 * Memastikan lapisan ini tetap sesuai arsitektur Modular Monolith repo:
 *  - satu sumber definisi (`sidikAntiCheat.js`), fasad tipis, tanpa deep-import;
 *  - bebas React/DOM/engine/penyimpanan dan aman di server tanpa browser;
 *  - kebijakan anti-cheat tetap memakai modul dasar lewat fasadnya;
 *  - barrel publik `index.js` TETAP 34 ekspor (dikunci tes tahap sebelumnya):
 *    sidik sengaja tidak ditambahkan ke sana.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { relative } from "./bantuPath.mjs";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";
import ts from "typescript";

import * as impl from "../src/modul/analisis/sidikAntiCheat.js";
import * as fasad from "../src/modul/analisis/antiCheatSidik.js";
import * as pintu from "../src/halaman/Analisa/mesin/antiCheat.js";
import * as utama from "../src/modul/analisis/index.js";

const akar = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(akar, "src");
const ekstensi = [".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"];

const implPath = "src/modul/analisis/sidikAntiCheat.js";
const fasadPath = "src/modul/analisis/antiCheatSidik.js";
const pintuPath = "src/halaman/Analisa/mesin/antiCheat.js";
const utamaPath = "src/modul/analisis/index.js";
const dasarFasadPath = "src/modul/analisis/antiCheatDasar.js";
const kalibrasiFasadPath = "src/modul/analisis/antiCheatKalibrasi.js";

const namaSidik = [
  "AMBANG_SIDIK",
  "SIDIK_TIDAK_ADA",
  "agregatSidikAlatBantu",
  "deteksiJedaKhas",
  "deteksiLangkahInstan",
  "deteksiPemilihanSulit",
  "hitungSidikAlatBantu",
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

test("fasad, implementasi, dan pintu antiCheat memakai API sidik yang sama persis", () => {
  assert.deepEqual(Object.keys(impl).sort(), namaSidik);
  assert.deepEqual(Object.keys(fasad).sort(), namaSidik);
  for (const nama of namaSidik) {
    assert.equal(Object.hasOwn(pintu, nama), true, `pintu kehilangan ${nama}`);
    assert.strictEqual(pintu[nama], impl[nama], `${nama} tidak identik`);
  }
  assert.equal(Object.hasOwn(impl, "default"), false);
  assert.equal(Object.hasOwn(fasad, "default"), false);
});

test("barrel publik tetap 34 ekspor — sidik tidak bocor ke fasad utama", () => {
  assert.equal(Object.keys(utama).length, 34);
  for (const nama of namaSidik) assert.equal(Object.hasOwn(utama, nama), false, nama);
});

test("fasad memakai re-ekspor bernama langsung ke implementasi", () => {
  const statements = astBerkas(resolve(akar, fasadPath)).statements;
  assert.equal(statements.length, 1);
  const node = statements[0];
  assert.ok(ts.isExportDeclaration(node));
  assert.equal(tujuan(resolve(akar, fasadPath), node.moduleSpecifier.text), resolve(akar, implPath));
  assert.ok(node.exportClause && ts.isNamedExports(node.exportClause));
  assert.deepEqual(
    node.exportClause.elements.map((el) => (el.propertyName ?? el.name).text).sort(),
    [...namaSidik].sort()
  );
  assert.ok(node.exportClause.elements.every((el) => el.propertyName === undefined));
});

test("setiap simbol sidik punya tepat satu sumber definisi", () => {
  const definisi = Object.fromEntries(namaSidik.map((nama) => [nama, []]));
  for (const path of berkasKode(src)) {
    function kunjungi(node) {
      if ((ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node))
          && node.name && ts.isIdentifier(node.name) && Object.hasOwn(definisi, node.name.text)) {
        definisi[node.name.text].push(relative(akar, path));
      }
      ts.forEachChild(node, kunjungi);
    }
    kunjungi(astBerkas(path));
  }
  for (const nama of namaSidik) assert.deepEqual(definisi[nama], [implPath], nama);
});

test("hanya pemanggil terpetakan yang menyentuh fasad dasar/evaluasi (tanpa deep-import)", () => {
  const izinDasar = new Map([
    [implPath, ["AMBANG", "LEVEL_SEMENTARA", "ketajamanKandidat", "peringkatLangkahDalam", "statistikWaktu", "waktuBerpikir"]],
    [pintuPath, null], // pintu boleh me-re-export seluruh fasad dasar
  ]);
  for (const path of berkasKode(src)) {
    const rel = relative(akar, path);
    for (const ref of referensi(path)) {
      const target = tujuan(path, ref);
      if (target === resolve(akar, implPath)) {
        assert.ok([fasadPath, utamaPath].includes(rel) || rel === implPath, `Deep-import impl: ${rel}`);
      }
    }
  }
  const importDasar = astBerkas(resolve(akar, implPath)).statements.filter(
    (node) => ts.isImportDeclaration(node) && node.moduleSpecifier
      && tujuan(resolve(akar, implPath), node.moduleSpecifier.text) === resolve(akar, dasarFasadPath)
  );
  assert.equal(importDasar.length, 1);
  const elemen = importDasar[0].importClause?.namedBindings?.elements;
  assert.deepEqual(
    elemen.map((el) => (el.propertyName ?? el.name).text).sort(),
    [...izinDasar.get(implPath)].sort()
  );
  assert.ok(izinDasar.has(pintuPath));

  // Pemetaan level dipinjam dari fasad kalibrasi — satu definisi, bukan salinan.
  const importKalibrasi = astBerkas(resolve(akar, implPath)).statements.filter(
    (node) => ts.isImportDeclaration(node) && node.moduleSpecifier
      && tujuan(resolve(akar, implPath), node.moduleSpecifier.text) === resolve(akar, kalibrasiFasadPath)
  );
  assert.equal(importKalibrasi.length, 1);
  assert.deepEqual(
    importKalibrasi[0].importClause?.namedBindings?.elements.map((el) => (el.propertyName ?? el.name).text),
    ["tingkatDariSkor"]
  );
});

test("graf sidik bebas React, DOM, halaman, penyimpanan, dan engine", () => {
  const antrean = [resolve(akar, implPath)];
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
  const berkas = [...diperiksa].map((path) => relative(akar, path)).sort();
  // Graf tertutup di dalam `src/modul/analisis/` saja: rantai fasad tipis
  // (dasar → konvensiEvaluasi → penilaian/peluang) tanpa satu pun berkas
  // halaman, komponen, React, atau penyimpanan.
  assert.ok(berkas.includes(implPath));
  assert.equal(berkas.includes("src/modul/analisis/kalibrasiAntiCheat.js"), true);
  for (const file of berkas) {
    assert.ok(file.startsWith("src/modul/analisis/"), `Berkas di luar modul: ${file}`);
  }
  assert.equal(berkas.includes("src/modul/analisis/penilaian.js"), true);
  assert.equal(berkas.includes("src/modul/analisis/evaluasi.js"), true);
  // `chess.js` dipakai fasad fase/penilaian yang sudah ada; tidak ada paket lain.
  assert.deepEqual([...paket].sort(), ["chess.js"]);
  assert.equal(berkas.some((file) => file.includes("halaman/") || file.includes("komponen/")), false);
});

test("fasad sidik aman di server tanpa browser globals atau worker", () => {
  const url = pathToFileURL(resolve(akar, fasadPath)).href;
  const script = `
    for (const key of ["window", "navigator", "WebAssembly", "localStorage", "sessionStorage", "document"]) {
      Object.defineProperty(globalThis, key, { configurable: true, get() { throw new Error(key + " touched"); } });
    }
    globalThis.Worker = class { constructor() { throw new Error("worker created"); } };
    const api = await import(${JSON.stringify(url)});
    const kosong = api.hitungSidikAlatBantu([]);
    if (kosong.level !== "tidakAda" || kosong.skorSidik !== null) throw new Error("hasil kosong salah");
    if (api.agregatSidikAlatBantu(null).level !== "tidakAda") throw new Error("agregat kosong salah");
    if (typeof api.AMBANG_SIDIK.tinggi !== "number") throw new Error("ambang hilang");
    console.log("ok");
  `;
  const child = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: akar, encoding: "utf8" });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(child.stdout.trim(), "ok");
});
