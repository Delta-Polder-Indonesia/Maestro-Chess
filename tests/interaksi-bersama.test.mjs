import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import TestRenderer from "react-test-renderer";
import { NotifikasiUji, buatDialogKonfirmasi } from "./bantuInteraksi.mjs";
const { act } = TestRenderer;

test("kebijakan notifikasi terpusat: hasil 4 detik, render ulang tidak memperpanjang, pesan baru mengulang", (tes) => {
  tes.mock.timers.enable({ apis: ["setTimeout"] });
  let ditutup = 0;
  let view;
  const pesan = { teks: "Tersimpan", jenis: "sukses" };
  const elemen = (p) => React.createElement(NotifikasiUji, { pesan: p, onTutup: () => ditutup++ });
  act(() => { view = TestRenderer.create(elemen(pesan)); });
  tes.after(() => act(() => view.unmount()));
  act(() => tes.mock.timers.tick(3000));
  act(() => view.update(elemen(pesan)));
  act(() => tes.mock.timers.tick(999));
  assert.equal(view.root.findAllByProps({ role: "status" }).length, 1);
  act(() => tes.mock.timers.tick(1));
  assert.equal(view.root.findAllByProps({ role: "status" }).length, 1, "kartu bertahan selama exit");
  act(() => tes.mock.timers.tick(500)); // Portal DOM ditiru: gunakan watchdog tanpa event CSS.
  assert.equal(view.root.findAllByProps({ role: "status" }).length, 0);
  assert.equal(ditutup, 1);
  act(() => view.update(elemen({ ...pesan })));
  assert.equal(view.root.findAllByProps({ role: "status" }).length, 1);
  act(() => tes.mock.timers.tick(4000));
  act(() => tes.mock.timers.tick(500));
  assert.equal(ditutup, 2);
});

test("progres tidak kedaluwarsa; sukses, gagal, dan info memakai durasi yang sama", (tes) => {
  tes.mock.timers.enable({ apis: ["setTimeout"] });
  let view;
  act(() => { view = TestRenderer.create(React.createElement(NotifikasiUji, { progres: "Memuat…" })); });
  tes.after(() => act(() => view.unmount()));
  act(() => tes.mock.timers.tick(10000));
  assert.equal(view.root.findAllByProps({ role: "status" }).length, 1);
  for (const jenis of ["sukses", "gagal", "info"]) {
    act(() => view.update(React.createElement(NotifikasiUji, { pesan: { teks: jenis, jenis } })));
    const role = jenis === "gagal" ? "alert" : "status";
    act(() => tes.mock.timers.tick(3999));
    assert.equal(view.root.findAllByProps({ role }).length, 1);
    act(() => tes.mock.timers.tick(1));
    assert.equal(view.root.findAllByProps({ role }).length, 1, "exit belum selesai");
    act(() => tes.mock.timers.tick(500));
    assert.equal(view.root.findAllByProps({ role }).length, 0);
  }
});

test("timer lama dibatalkan saat pesan diganti, panel tersembunyi, atau unmount", (tes) => {
  tes.mock.timers.enable({ apis: ["setTimeout"] });
  const tutup = [];
  let view;
  const elemen = (teks, aktif = true) => React.createElement(NotifikasiUji, { pesan: { teks }, aktif, onTutup: () => tutup.push(teks) });
  act(() => { view = TestRenderer.create(elemen("lama")); });
  act(() => tes.mock.timers.tick(3000));
  act(() => view.update(elemen("baru")));
  act(() => tes.mock.timers.tick(1000));
  assert.deepEqual(tutup, []);
  act(() => view.update(elemen("tersembunyi", false)));
  assert.deepEqual(tutup, ["tersembunyi"]);
  act(() => tes.mock.timers.tick(10000));
  assert.deepEqual(tutup, ["tersembunyi"]);
  act(() => view.update(elemen("dilepas")));
  act(() => view.unmount());
  act(() => tes.mock.timers.tick(10000));
  assert.deepEqual(tutup, ["tersembunyi"]);
});

test("dialog bersama memisahkan pembatalan dan aksi; dialog informasi tanpa tombol Batal", () => {
  const bungkus = ({ children }) => React.createElement(React.Fragment, null, children);
  const primitives = Object.fromEntries(["AlertDialogContent", "AlertDialogHeader", "AlertDialogFooter", "AlertDialogTitle", "AlertDialogDescription", "AlertDialogCancel", "AlertDialogAction"].map((k) => [k, bungkus]));
  const Root = ({ children }) => children;
  primitives.AlertDialog = Root;
  const Dialog = buatDialogKonfirmasi(primitives).default;
  let aksi = 0, perubahan;
  const props = { terbuka: true, onTerbuka: (v) => { perubahan = v; }, judul: "Hapus", deskripsi: "Tidak dapat dibatalkan", labelBatal: "Batal", labelAksi: "Hapus", onAksi: () => aksi++ };
  const view = TestRenderer.create(React.createElement(Dialog, props));
  const root = view.root.findByType(Root);
  act(() => root.props.onOpenChange(false));
  assert.equal(perubahan, false);
  assert.equal(aksi, 0);
  const bagian = view.root.findAllByType(bungkus);
  assert.equal(bagian.find((n) => n.children.includes("Batal")).props.onClick, undefined);
  act(() => bagian.find((n) => n.children.includes("Hapus") && n.props.onClick).props.onClick());
  assert.equal(aksi, 1);
  view.update(React.createElement(Dialog, { ...props, labelBatal: undefined, paragraf: ["Paragraf satu", "Paragraf dua"] }));
  assert.equal(view.root.findAllByType(bungkus).some((n) => n.children.includes("Batal")), false);
  assert.equal(view.root.findAllByType("p").length, 2);
  view.unmount();
});

test("halaman hanya memanggil komponen tingkat tinggi, tidak merakit primitive atau timer notifikasi", () => {
  function telusuri(path) {
    return readdirSync(path, { withFileTypes: true }).flatMap((entri) => entri.isDirectory() ? telusuri(join(path, entri.name)) : /\.jsx$/.test(entri.name) ? [join(path, entri.name)] : []);
  }
  for (const path of telusuri("src/halaman")) {
    const kode = readFileSync(path, "utf8");
    assert.doesNotMatch(kode, /from ["'][^"']*(?:alert-dialog|NotifikasiSudut)\.jsx["']/, path);
    assert.doesNotMatch(kode, /<(?:AlertDialog\w*|NotifikasiSudut)\b/, path);
    assert.doesNotMatch(kode, /notifikasiTimer|timerPesan|setTimeout\([^\n]*(?:setPesan|setNotifikasi)/, path);
  }
});
