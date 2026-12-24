import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

test("static export validation rejects undefined asset prefixes", () => {
  const fixture = mkdtempSync(join(tmpdir(), "maestro-export-"));
  const verifyScript = resolve("scripts/verify-static-export.mjs");

  try {
    const files = [
      "index.html",
      "index.txt",
      "404.html",
      "attributions/index.html",
      "attributions/index.txt",
      "favicon.ico",
      "data/buku-analisa.json",
      "data/buku-pembukaan.json",
      "data/teka-teki.json",
      "data/teka-teki-video.json",
      "data/teka-teki-harian/2007.json",
      "data/teka-teki-harian/2008.json",
      "data/teka-teki-harian/2009.json",
      "data/teka-teki-harian/2010.json",
      "data/teka-teki-harian/2011.json",
      "data/teka-teki-harian/2012.json",
      "data/teka-teki-harian/2013.json",
      "data/teka-teki-harian/2014.json",
      "data/teka-teki-harian/2015.json",
      "data/teka-teki-harian/2016.json",
      "data/teka-teki-harian/2017.json",
      "data/teka-teki-harian/2018.json",
      "data/teka-teki-harian/2019.json",
      "data/teka-teki-harian/2020.json",
      "data/teka-teki-harian/2021.json",
      "data/teka-teki-harian/2022.json",
      "data/teka-teki-harian/2023.json",
      "data/teka-teki-harian/2024.json",
      "data/teka-teki-harian/2025.json",
      "data/teka-teki-harian/2026.json",
      "data/teka-teki-harian/indeks.json",
      "data/teka-teki-harian/terbaru.json",
      "images/analisa/chesscom.svg",
      "images/analisa/cross.svg",
      "images/analisa/flip.svg",
      "images/analisa/lichess.svg",
      "images/analisa/settings.svg",
      "images/stockfish.webp",
      "images/atribusi-editorial.jpg",
      "images/garuda-pancasila.svg",
      "images/noise.svg",
      "trusted-types.js",
      "flags/id.svg",
      "sounds/standard/capture.mp3",
      "sounds/standard/castle.mp3",
      "sounds/standard/game-end.mp3",
      "sounds/standard/game-start.mp3",
      "sounds/standard/illegal.mp3",
      "sounds/standard/move-check.mp3",
      "sounds/standard/move-opponent.mp3",
      "sounds/standard/move-self.mp3",
      "sounds/standard/promote.mp3",
      "sounds/klasik/move.mp3",
      "sounds/klasik/capture.mp3",
      "sounds/klasik/illegal.mp3",
      "sounds/klasik/game.mp3",
      "licenses/chessclub-MIT.txt",
      "licenses/brilliant-chess-MIT.txt",
      "licenses/chess-game-reviewer-MIT.txt",
      "licenses/chess-openings-CC0.txt",
      "licenses/flag-icons-MIT.txt",
      "licenses/geist-OFL-1.1.txt",
      "licenses/archivo-OFL-1.1.txt", "licenses/ibm-plex-mono-OFL-1.1.txt",
      "licenses/lichess-AGPL-3.0.txt",
      "engine/maia3/maia3_simplified.onnx",
      "engine/maia3/maia-pekerja.js",
      "engine/maia3/ort/ort.wasm.min.js",
      "engine/maia3/ort/ort-wasm-simd.wasm",
      "engine/maia3/ort/ort-wasm.wasm",
      "engine/stockfish-nnue-16-single.js",
      "engine/stockfish-nnue-16-single.wasm",
      "engine/nn-5af11540bbfe.nnue",
      "engine/source/stockfish.js-efc5758a1cf72ec7644fa771a1f17fcbfdae410e-no-networks.tar.gz",
      "engine/stockfish-16.1-lite-single.js",
      "engine/stockfish-16.1-lite-single.wasm",
      "engine/stockfish-17-lite-single.js",
      "engine/stockfish-17-lite-single.wasm",
      "engine/stockfish-18-lite-single.js",
      "engine/stockfish-18-lite-single.wasm",
      "engine/stockfish-18.0.8-lite-single.js",
      "engine/stockfish-19-lite-single.js",
      "engine/stockfish-19-lite-single.wasm",
      "engine/source/AUTHORS.txt",
      "engine/source/maestro-fairy-build/README.md",
      "engine/source/maestro-fairy-build/LICENSE-open-chess",
      "fairy/fairy-stockfish.js",
      "fairy/fairy-stockfish.wasm",
      "fairy/ffish.js",
      "fairy/ffish.wasm",
      "data/openings.json",
      "engine/source/stockfish.js-082eeba46b0c5f8f8065e5386750aa0ecfa2062c.tar.gz",
      "engine/source/stockfish.js-215df8c6a72847e306644d399733de18fb8e0d6c-source-only.tar.gz",
      "engine/source/stockfish.js-602fd7e1a571a2be71f242942db90483731f2a1f-source-only.tar.gz",
      "engine/source/stockfish.js-93c994592dcf3b4b21052ab925e9b534df9c0918.tar.gz",
      "engine/source/stockfish.js-0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6.tar.gz",
      "engine/source/nn-9067e33176e8.nnue",
      "engine/source/nn-61e7af4bb97d.nnue",
    ];
    for (const file of files) {
      const path = join(fixture, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, "fixture");
    }
    mkdirSync(join(fixture, "_next/static"), { recursive: true });

    // AsetKnown untuk fixture validasi SRI (hash dihitung dari byte final).
    const sriIsi = "console.log(1);\n";
    mkdirSync(join(fixture, "_next/static/chunks"), { recursive: true });
    writeFileSync(join(fixture, "_next/static/chunks/sri.js"), sriIsi);
    const sriHash = "sha384-" + createHash("sha384").update(sriIsi, "utf8").digest("base64");

    const runCheck = () => spawnSync(process.execPath, [verifyScript, fixture], { encoding: "utf8" });
    writeFileSync(join(fixture, "index.html"), '<img src="/Maestro-Chess/images/analisa/settings.svg">');
    let result = runCheck();
    assert.equal(result.status, 0, result.stderr);

    for (const [file, markup, pattern] of [
      ["index.html", '<img src="/Maestro-Chess/images/analisa/settings.svg">', null],
      ["index.html", '<head><script src="/Maestro-Chess/trusted-types.js"></script><script src="/_next/static/chunks/sri.js" async></script></head>', null],
      ["index.html", '<head><script src="/_next/static/chunks/sri.js" async></script><script src="/trusted-types.js"></script></head>', /Trusted Types bootstrap/],
      ["index.html", '<head><script src="/trusted-types.js" async></script></head>', /Trusted Types bootstrap/],
      ["attributions/index.html", '<head><script src="/trusted-types.js"></script><script src="/trusted-types.js"></script></head>', /Trusted Types bootstrap/],
      ["404.html", '<head><meta charset="utf-8"></head>', /Trusted Types bootstrap/],
      ["index.html", '<img src="undefined/images/analisa/settings.svg">', /Invalid exported asset URL/],
      ["404.html", '<img src="undefined/images/error.svg">', /Invalid exported asset URL/],
      ["attributions/index.html", '<link href="undefined/_next/static/app.css">', /Invalid exported asset URL/],
      ["index.html", '<script src="//_next/static/chunks/webpack.js"></script>', /Invalid exported asset URL/],
      ["attributions/index.html", '<link href="//_next/static/css/app.css">', /Invalid exported asset URL/],
      ["index.html", '<script src="https://contoh.test//_next/static/chunks/webpack.js"></script>', null],
      ["index.html", "<script>alert(1)</script>", /Executable inline <script>/],
      ["attributions/index.html", '<script type="module">console.log(1)</script>', /Executable inline <script>/],
      ["index.html", '<script src="/_next/static/csp/missing.js"></script>', /Missing or empty CSP script asset/],
      ["index.html", '<div class="text-foregroundBlackDark">nama</div>', null],
      ["index.html", '<div style="color: var(--foregroundBlackDark)">nama</div>', /Inline style attribute/],
      ["404.html", '<span style="font-weight:700">x</span>', /Inline style attribute/],
      ["index.html", "<style>body{color:red}</style>", /Unexpected inline <style>/],
      ["attributions/index.html", '<style type="text/css">.x{}</style>', /Unexpected inline <style>/],
      ["index.html", `<script src="/_next/static/chunks/sri.js" integrity="${sriHash}" crossorigin="anonymous"></script>`, null],
      ["index.html", '<script src="/_next/static/chunks/sri.js" integrity="sha384-salah" crossorigin="anonymous"></script>', /SRI hash mismatch/],
      ["index.html", '<script src="/_next/static/chunks/hilang.js" integrity="sha384-apa" crossorigin="anonymous"></script>', /SRI references missing asset/],
    ]) {
      writeFileSync(join(fixture, file), markup);
      result = runCheck();
      if (pattern === null) {
        assert.equal(result.status, 0, result.stderr);
      } else {
        assert.equal(result.status, 1, file);
        assert.match(result.stderr, pattern);
      }
      writeFileSync(join(fixture, file), "fixture");
    }

    const asset = join(fixture, "_next/static/chunks/sri.js");
    for (const [source, pattern] of [
      ['const url = "//_next/static/chunks/webpack.js";', /Invalid exported asset URL/],
      ['const url = "\\/\\/_next/static/chunks/webpack.js";', /Invalid exported asset URL/],
      ['const url = "https://contoh.test//_next/static/chunks/webpack.js";', null],
    ]) {
      writeFileSync(asset, source);
      result = runCheck();
      if (pattern) { assert.equal(result.status, 1); assert.match(result.stderr, pattern); }
      else assert.equal(result.status, 0, result.stderr);
    }
    writeFileSync(asset, sriIsi);
    const css = join(fixture, "_next/static/css.css");
    writeFileSync(css, 'body{background:url(//_next/static/media/noise.svg)}');
    result = runCheck();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Invalid exported asset URL/);
    rmSync(css);

    writeFileSync(join(fixture, "index.html"), '<script id="__NEXT_DATA__" type="application/json">{"ok":true}</script>');
    mkdirSync(join(fixture, "_next/static/csp"), { recursive: true });
    writeFileSync(join(fixture, "_next/static/csp/ok.js"), "self.__next_f=[];");
    writeFileSync(join(fixture, "404.html"), '<script src="/Maestro-Chess/_next/static/csp/ok.js"></script>');
    result = runCheck();
    assert.equal(result.status, 0, result.stderr);
    writeFileSync(join(fixture, "index.html"), "fixture");
    writeFileSync(join(fixture, "404.html"), "fixture");

    // Client-side navigation, dynamically selected images/sounds, and every
    // distributed Stockfish build must retain their required exported files.
    for (const file of [
      "index.txt", "attributions/index.txt", "favicon.ico",
      "images/analisa/chesscom.svg", "images/analisa/cross.svg",
      "images/analisa/flip.svg", "images/analisa/lichess.svg", "images/analisa/settings.svg",
      "sounds/standard/capture.mp3", "sounds/standard/castle.mp3", "sounds/standard/game-end.mp3",
      "sounds/standard/game-start.mp3", "sounds/standard/illegal.mp3", "sounds/standard/move-check.mp3",
      "sounds/standard/move-opponent.mp3", "sounds/standard/move-self.mp3", "sounds/standard/promote.mp3",
      "sounds/klasik/move.mp3", "sounds/klasik/capture.mp3", "sounds/klasik/illegal.mp3", "sounds/klasik/game.mp3",
      "licenses/archivo-OFL-1.1.txt", "licenses/ibm-plex-mono-OFL-1.1.txt", "images/atribusi-editorial.jpg", "images/garuda-pancasila.svg", "images/noise.svg", "trusted-types.js",
      "engine/maia3/maia3_simplified.onnx", "engine/maia3/maia-pekerja.js",
      "engine/maia3/ort/ort.wasm.min.js", "engine/maia3/ort/ort-wasm-simd.wasm", "engine/maia3/ort/ort-wasm.wasm",
      "engine/nn-5af11540bbfe.nnue",
      "fairy/fairy-stockfish.js",
      "fairy/fairy-stockfish.wasm",
      "fairy/ffish.js",
      "fairy/ffish.wasm",
      "data/openings.json",
      "engine/source/maestro-fairy-build/README.md",
      "engine/source/maestro-fairy-build/LICENSE-open-chess",
      "engine/source/stockfish.js-efc5758a1cf72ec7644fa771a1f17fcbfdae410e-no-networks.tar.gz",
      "engine/source/stockfish.js-215df8c6a72847e306644d399733de18fb8e0d6c-source-only.tar.gz",
      "engine/source/stockfish.js-602fd7e1a571a2be71f242942db90483731f2a1f-source-only.tar.gz",
      "engine/source/stockfish.js-082eeba46b0c5f8f8065e5386750aa0ecfa2062c.tar.gz",
      "engine/source/stockfish.js-93c994592dcf3b4b21052ab925e9b534df9c0918.tar.gz",
      "engine/source/stockfish.js-0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6.tar.gz",
      "engine/source/nn-9067e33176e8.nnue",
      "engine/source/nn-61e7af4bb97d.nnue",
    ]) {
      rmSync(join(fixture, file));
      result = runCheck();
      assert.equal(result.status, 1, file);
      assert.match(result.stderr, /Missing or empty export file/);
      writeFileSync(join(fixture, file), "fixture");
    }
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
