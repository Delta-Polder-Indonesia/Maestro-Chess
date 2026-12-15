import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix, win32 } from "node:path";
import { createHash } from "node:crypto";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { relative } from "./bantuPath.mjs";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

test("path assertion konsisten pada Windows/POSIX, termasuk path saudara dan parent", () => {
  assert.equal(relative("E:\\repo", "E:\\repo\\src\\modul\\analisis\\buku.js", win32), "src/modul/analisis/buku.js");
  assert.equal(relative("/repo", "/repo/src/modul/analisis/buku.js", posix), "src/modul/analisis/buku.js");
  assert.equal(relative("E:\\repo\\tests", "E:\\repo\\src", win32), "../src");
  assert.equal(relative("/repo/tests", "/repo/src", posix), "../src");
  assert.equal(relative("E:\\repo", "E:\\repo", win32), "");
});

test("pemuat JSX menghasilkan SVG dan hash identik pada sumber LF dan CRLF", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "maestro-eol-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = 'export default function Icon() {\nreturn <svg viewBox="0 0 10 10"><path d="M0,0\n L10,10" /></svg>;\n}\n';
  const hash = [];
  for (const [nama, teks] of [["lf.jsx", source], ["crlf.jsx", source.replaceAll("\n", "\r\n")]]) {
    const path = join(dir, nama);
    writeFileSync(path, teks);
    const Icon = buatPemuatJsx()(path).default;
    const view = TestRenderer.create(React.createElement(Icon));
    hash.push(createHash("sha256").update(JSON.stringify(view.toJSON())).digest("hex"));
    view.unmount();
  }
  assert.equal(hash[0], hash[1]);
});
