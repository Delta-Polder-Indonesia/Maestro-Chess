import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { analisa as id } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as en } from "../src/lib/terjemahan/en/analisa.js";

const { act } = TestRenderer;

async function siapkan(kamus = id, koleksiList = [{ id: "akun:a", label: "Nama Chess.com", jumlahPartai: 88 }], bagian = "semua") {
  const t = (key) => key.split(".").reduce((obj, part) => obj?.[part], { analisa: kamus }) ?? key;
  const muatPilih = buatPemuatJsx();
  const Pilih = muatPilih("src/components/ui/pilihRingkas.jsx").default;
  const muat = buatPemuatJsx({
    "src/lib/i18n.jsx": { useI18n: () => ({ t }) },
    "src/components/ui/index.js": { PilihRingkas: Pilih },
  });
  const Toolbar = muat("src/halaman/Database/komponen/toolbarTabel.jsx").default;
  const panggilan = [];
  function Harness() {
    const [koleksiTerpilih, setKoleksi] = React.useState("");
    const [filterHasil, setHasil] = React.useState("");
    const [filterWaktu, setWaktu] = React.useState("");
    return React.createElement(Toolbar, {
      bagian, koleksiTerpilih, filterHasil, filterWaktu, koleksiList, stats: { totalPartai: 88 },
      setKoleksiTerpilih: (v) => { panggilan.push(["koleksi", v]); setKoleksi(v); },
      setFilterHasil: (v) => { panggilan.push(["hasil", v]); setHasil(v); },
      setFilterWaktu: (v) => { panggilan.push(["waktu", v]); setWaktu(v); },
    });
  }
  let view;
  await act(async () => { view = TestRenderer.create(React.createElement(Harness)); });
  const kontrol = (i) => view.root.findAllByType(Pilih)[i];
  const pemicu = (i) => kontrol(i).findByProps({ "aria-haspopup": "listbox" });
  const panah = (i, arah) => kontrol(i).findAllByProps({ "data-stepper": "true" })[arah];
  return { view, kontrol, pemicu, panah, panggilan, t };
}

test("tiga filter Database memakai PilihRingkas dengan daftar dan label ID/EN yang sama", async () => {
  for (const kamus of [id, en]) {
    const h = await siapkan(kamus);
    assert.match(h.view.root.findByProps({ "data-uji": "database-jelajahi-filter" }).props.className, /grid-cols-2/);
    assert.match(h.kontrol(0).props.lebar, /col-span-2/);
    for (const [i, kunci] of ["koleksi", "filterHasil", "filterWaktu"].entries()) {
      assert.equal(h.pemicu(i).props["aria-label"], h.t(`analisa.basisData.${kunci}`));
      assert.equal(h.pemicu(i).props["aria-expanded"], false);
      assert.equal(h.panah(i, 0).props["aria-label"], h.t("analisa.pengaturan.opsiSebelumnya"));
      assert.equal(h.panah(i, 1).props["aria-label"], h.t("analisa.pengaturan.opsiBerikutnya"));
      assert.match(h.pemicu(i).parent.props.className, /h-8/);
    }
    assert.deepEqual(h.kontrol(0).props.pilihan.map((p) => p.id), ["", "akun:a"]);
    assert.equal(h.kontrol(0).props.pilihan[1].label, "Nama Chess.com (88)");
    assert.deepEqual(h.kontrol(1).props.pilihan.map((p) => p.id), ["", "white", "black", "draw"]);
    assert.deepEqual(h.kontrol(2).props.pilihan.map((p) => p.id), ["", "blitz", "rapid", "bullet", "classical"]);
    await act(async () => h.view.unmount());
  }
});

test("hasil tidak diketahui hanya tersedia untuk koleksi Variants", async () => {
  const h = await siapkan(id, [{ id: "variants:local", label: "Variants", jumlahPartai: 1 }]);
  assert.deepEqual(h.kontrol(1).props.pilihan.map((p) => p.id), ["", "white", "black", "draw"]);
  await act(async () => h.panah(0, 1).props.onClick());
  assert.deepEqual(h.kontrol(1).props.pilihan.map((p) => p.id), ["", "white", "black", "draw", "unknown"]);
  assert.equal(h.kontrol(1).props.pilihan.at(-1).label, id.basisData.hasilTidakDiketahui);
  await act(async () => h.panah(0, 1).props.onClick());
  assert.deepEqual(h.kontrol(1).props.pilihan.map((p) => p.id), ["", "white", "black", "draw"]);
  await act(async () => h.view.unmount());
});

test("panah berpindah dan membungkus pilihan tanpa membuka daftar, callback filter tetap sama", async () => {
  const h = await siapkan();
  for (const [i, jenis, berikut, terakhir] of [[0, "koleksi", "akun:a", "akun:a"], [1, "hasil", "white", "draw"], [2, "waktu", "blitz", "classical"]]) {
    await act(async () => h.panah(i, 1).props.onClick());
    assert.deepEqual(h.panggilan.at(-1), [jenis, berikut]);
    assert.equal(h.kontrol(i).props.nilai, berikut);
    await act(async () => h.panah(i, 0).props.onClick());
    assert.deepEqual(h.panggilan.at(-1), [jenis, ""]);
    await act(async () => h.panah(i, 0).props.onClick());
    assert.deepEqual(h.panggilan.at(-1), [jenis, terakhir]);
    assert.equal(h.pemicu(i).props["aria-expanded"], false);
  }
  await act(async () => h.view.unmount());
});

test("area nilai membuka listbox, klik opsi dan keyboard tetap memfilter", async () => {
  const h = await siapkan();
  await act(async () => h.pemicu(1).props.onClick());
  assert.equal(h.pemicu(1).props["aria-expanded"], true);
  const opsi = h.kontrol(1).findAllByProps({ role: "option" });
  await act(async () => opsi[3].props.onClick());
  assert.deepEqual(h.panggilan.at(-1), ["hasil", "draw"]);
  assert.equal(h.pemicu(1).props["aria-expanded"], false);
  await act(async () => h.pemicu(1).props.onKeyDown({ key: "ArrowDown", preventDefault() {} }));
  assert.deepEqual(h.panggilan.at(-1), ["hasil", ""]);
  await act(async () => h.view.unmount());
});

test("koleksi kosong tetap menyediakan Semua Koleksi dan toolbar dilepas saat panel tidak aktif", async () => {
  const h = await siapkan(id, []);
  assert.equal(h.kontrol(0).props.pilihan.length, 1);
  await act(async () => h.panah(0, 1).props.onClick());
  assert.deepEqual(h.panggilan.at(-1), ["koleksi", ""]);
  await act(async () => h.view.unmount());
  const kode = readFileSync(new URL("../src/halaman/Database/Database.jsx", import.meta.url), "utf8");
  assert.match(kode, /aktif \? <ToolbarTabel bagian="koleksi"/);
});


test("toolbar terpisah: header hanya koleksi, baris filter hanya Hasil/Waktu ID/EN", async () => {
  for (const kamus of [id, en]) {
    const header = await siapkan(kamus, undefined, "koleksi");
    assert.equal(header.view.root.findAllByType(header.kontrol(0).type).length, 1);
    assert.equal(header.pemicu(0).props["aria-label"], header.t("analisa.basisData.koleksi"));
    await act(async () => header.panah(0, 1).props.onClick());
    assert.deepEqual(header.panggilan.at(-1), ["koleksi", "akun:a"]);
    await act(async () => header.view.unmount());
    const filter = await siapkan(kamus, undefined, "filter");
    assert.equal(filter.view.root.findAllByType(filter.kontrol(0).type).length, 2);
    assert.equal(filter.pemicu(0).props["aria-label"], filter.t("analisa.basisData.filterHasil"));
    assert.equal(filter.pemicu(1).props["aria-label"], filter.t("analisa.basisData.filterWaktu"));
    await act(async () => filter.panah(0, 1).props.onClick());
    assert.deepEqual(filter.panggilan.at(-1), ["hasil", "white"]);
    await act(async () => filter.panah(1, 1).props.onClick());
    assert.deepEqual(filter.panggilan.at(-1), ["waktu", "blitz"]);
    await act(async () => filter.view.unmount());
  }
});

test("toolbar berada di kepala bersama Kembali, bukan di atas isi tabel", () => {
  const toolbar = readFileSync(new URL("../src/halaman/Database/komponen/ToolbarJelajahi.jsx", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../src/halaman/Database/komponen/panelTabelData.jsx", import.meta.url), "utf8");
  const induk = readFileSync(new URL("../src/halaman/Database/Database.jsx", import.meta.url), "utf8");
  assert.match(toolbar, /data-uji="database-jelajahi-toolbar"[^>]*lg:flex-row[^>]*lg:items-center/);
  assert.match(toolbar, /data-uji="database-jelajahi-baris-filter" className="min-w-0 lg:ml-auto"/);
  assert.doesNotMatch(panel, /database-jelajahi-toolbar|role="tablist"|type="search"/);
  assert.match(induk, /kepalaIsi=\{mode === "tabel"/);
  assert.match(induk, /<ToolbarJelajahi\s+idTab=\{idTabJelajahi\}/);
  assert.match(induk, /<PanelTabelData\s+idTab=\{idTabJelajahi\}/);
  assert.doesNotMatch(induk, /koleksi\.username\} /);
  assert.equal((induk.match(/bagian="filter"/g) ?? []).length, 1);
});
