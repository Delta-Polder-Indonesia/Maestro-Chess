// Jembatan memuat ffish (Fairy-Stockfish WASM) di Node untuk uji aturan.
// Berkas ffish dirancang untuk peramban/pekerja; di sini dievaluasi lewat
// wrapper CJS di vm dengan `wasmBinary` disuntikkan (pola resmi emscripten)
// supaya tidak mencoba fetch() ke jalur sistem berkas.
import { readFileSync } from "node:fs";
import { runInThisContext } from "node:vm";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

let janjiFfish;

/** Muat ffish sekali per proses uji; resolve instance Modul yang siap pakai. */
export function muatFfish() {
  janjiFfish ??= (async () => {
    const jalur = resolve("public/engine/ffish.js");
    const kode = readFileSync(jalur, "utf8");
    const wasmBinary = readFileSync(resolve("public/engine/ffish.wasm"));
    let selesai;
    const siap = new Promise((r, g) => {
      selesai = r;
      setTimeout(() => g(new Error("ffish tidak siap dalam 20 detik")), 20000);
    });
    const opsikan = {
      wasmBinary,
      print() {},
      printErr(teks) {
        console.error("ffish:", teks);
      },
      onRuntimeInitialized() {
        selesai();
      },
    };
    const modul = { exports: {} };
    // Proses tiruan agar pendaftaran handler global ffish tidak menyentuh
    // runner node:test.
    const prosesPalsu = {
      versions: { node: process.versions.node },
      argv: [],
      on() {},
      exit() {},
    };
    const pembungkus = runInThisContext(
      `(function (module, exports, __dirname, require, process, console, Module) {\n${kode}\n})`,
      { filename: jalur }
    );
    pembungkus(modul, modul.exports, dirname(jalur), createRequire(jalur), prosesPalsu, console, opsikan);
    if (opsikan.calledRun) selesai();
    await siap;
    return modul.exports;
  })();
  return janjiFfish;
}
