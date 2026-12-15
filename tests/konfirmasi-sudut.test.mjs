import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const require = createRequire(import.meta.url);
const isi = React.forwardRef(function Isi(props, ref) { return React.createElement("div", { ...props, ref }); });
const muat = buatPemuatJsx({}, {
  "@radix-ui/react-dialog": { Root: isi, Portal: ({ children }) => children, Overlay: isi, Content: isi },
  clsx: require("clsx"), "tailwind-merge": require("tailwind-merge"),
});
const { AlertDialog, AlertDialogContent } = muat("src/components/ui/alert-dialog.jsx");

test("konfirmasi sudut responsif tidak mewarisi posisi tengah dan mempertahankan primitive Radix", () => {
  const view = TestRenderer.create(React.createElement(AlertDialogContent, { posisi: "kanan-bawah", className: "bg-backgroundBoxDarker border-border text-foreground" }, "Konfirmasi"));
  const panel = view.root.findAllByType("div").find((n) => n.props["data-slot"] === "alert-dialog-content");
  assert.equal(panel.props["data-posisi"], "kanan-bawah");
  assert.match(panel.props.className, /bottom-4 right-4/);
  assert.match(panel.props.className, /max-w-\[420px\]/);
  assert.match(panel.props.className, /overflow-y-auto/);
  assert.doesNotMatch(panel.props.className, /translate-x|translate-y|left-\[50%\]|top-\[50%\]/);
  assert.equal(view.root.findAllByType("div").filter((n) => n.props["data-slot"] === "alert-dialog-overlay").length, 0);
  let dicegah = 0;
  panel.props.onOpenAutoFocus({ preventDefault() { dicegah++; } });
  panel.props.onCloseAutoFocus({ preventDefault() { dicegah++; } });
  assert.equal(dicegah, 2, "panel tidak mengambil fokus dari halaman");
  view.unmount();
});
test("semua dialog memakai sudut secara bawaan tanpa mengunci halaman", () => {
  const view = TestRenderer.create(React.createElement(AlertDialog, { modal: true }, React.createElement(AlertDialogContent)));
  const panel = view.root.findAllByType("div").find((n) => n.props["data-slot"] === "alert-dialog-content");
  assert.equal(panel.props["data-posisi"], "kanan-bawah");
  assert.match(panel.props.className, /bottom-4 right-4/);
  assert.equal(view.root.findAllByType("div").find((n) => n.props["data-slot"] === "alert-dialog").props.modal, false);
  view.unmount();
});
test("animasi masuk/keluar hanya untuk varian sudut dan menghormati reduced motion", () => {
  const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\[data-posisi="kanan-bawah"\]\[data-state="open"\]\s*\{\s*animation: konfirmasi-sudut-masuk/);
  assert.match(css, /\[data-posisi="kanan-bawah"\]\[data-state="closed"\]\s*\{\s*animation: konfirmasi-sudut-keluar/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\[data-slot="alert-dialog-content"\]\[data-posisi="kanan-bawah"\]\s*\{\s*animation: none/);
});
