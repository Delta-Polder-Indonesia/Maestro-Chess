import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { analisa as id } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as en } from "../src/lib/terjemahan/en/analisa.js";

const { act } = TestRenderer;
const kosong = () => null;
const Baris = () => React.createElement("tr");

for (const [bahasa, kamus] of [["ID", id], ["EN", en]]) {
  test(`Jelajahi ${bahasa}: tab, pencarian dan pagination mempertahankan callback`, () => {
    const t = (key) => key.split(".").reduce((o, k) => o[k], { analisa: kamus });
    const muat = buatPemuatJsx({
      "src/lib/i18n.jsx": { useI18n: () => ({ t }) },
      "src/components/ui/navigasi/index.js": { tekanPanahTab() {} },
      "src/components/svg/index.js": { Database: kosong },
      "src/components/ui/index.js": { DualRingSpinner: kosong },
      "src/halaman/Database/komponen/tabelPartai.jsx": { HeaderTabel: kosong, BarisSkeleton: kosong, BarisPartai: Baris },
      "src/halaman/Database/komponen/ikonDatabase.jsx": { IkonSearch: kosong },
    });
    const Panel = muat("src/halaman/Database/komponen/panelTabelData.jsx").default;
    const Toolbar = muat("src/halaman/Database/komponen/ToolbarJelajahi.jsx").default;
    function Jelajahi(props) {
      return React.createElement(React.Fragment, null,
        React.createElement(Toolbar, { ...props, idTab: "uji-jelajahi" }),
        React.createElement(Panel, { ...props, idTab: "uji-jelajahi" }));
    }
    let page = 1, tab, cari;
    const buka = () => {}, hapus = () => {};
    const props = { tampilan: "partai", setTampilan: (v) => { tab = v; }, cari: "", setCari: (v) => { cari = v; }, daftarPartai: [{ id: "a" }], memuat: false, urut: { kolom: "tanggal", arah: "desc" }, totalHal: 23, totalPartai: 229, aktifHal: page, setHal: (v) => { page = typeof v === "function" ? v(page) : v; }, tanganiAnalisa: buka, bukaDialogHapusPartai: hapus };
    let view;
    act(() => { view = TestRenderer.create(React.createElement(Jelajahi, props)); });
    try {
      const tabs = view.root.findAllByProps({ role: "tab" });
      assert.equal(tabs.length, 3);
      const panel = view.root.findByProps({ role: "tabpanel" });
      assert.equal(tabs[0].props["aria-controls"], panel.props.id);
      assert.equal(panel.props["aria-labelledby"], tabs[0].props.id);
      assert.match(tabs[0].props.className, /flex-1/);
      act(() => tabs[1].props.onClick());
      assert.equal(tab, "pemain");
      act(() => view.root.findByProps({ type: "search" }).props.onChange({ target: { value: "nama" } }));
      assert.equal(cari, "nama");
      const row = view.root.findByType(Baris);
      assert.equal(row.props.tanganiAnalisa, buka);
      assert.equal(row.props.bukaDialogHapusPartai, hapus);
      const arah = () => view.root.findByProps({ "data-uji": "database-jelajahi-arah" }).findAllByType("button");
      assert.equal(arah()[0].props.disabled, true);
      act(() => arah()[1].props.onClick());
      assert.equal(page, 2);
      const numbers = view.root.findByProps({ "data-uji": "database-jelajahi-nomor" }).findAllByType("button");
      act(() => numbers[4].props.onClick());
      assert.equal(page, 5);
      page = 23;
      act(() => view.update(React.createElement(Jelajahi, { ...props, aktifHal: 23 })));
      assert.equal(arah()[1].props.disabled, true);
      act(() => arah()[0].props.onClick());
      assert.equal(page, 22);
      const table = view.root.findByType("table");
      assert.ok(!table.props.className.split(" ").includes("h-full"));
      assert.ok(!table.parent.props.className.includes("-mx-3"));
      act(() => view.update(React.createElement(Jelajahi, { ...props, daftarPartai: [], totalHal: 1, onBukaAkun: buka })));
      const tabelKosong = view.root.findByType("table");
      assert.ok(tabelKosong.props.className.split(" ").includes("h-full"));
      assert.match(tabelKosong.props.className, /\[&_thead\]:h-px/);
      const selKosong = view.root.findByProps({ "data-uji": "database-jelajahi-kosong" });
      assert.match(selKosong.props.className, /align-middle/);
      assert.doesNotMatch(selKosong.props.className, /h-24/);
      assert.match(selKosong.findByType("div").props.className, /items-center justify-center/);
      assert.equal(selKosong.findByType("button").props.type, "button");
      act(() => view.update(React.createElement(Jelajahi, { ...props, daftarPartai: [], memuat: true })));
      assert.ok(!view.root.findByType("table").props.className.split(" ").includes("h-full"));
      assert.equal(view.root.findAllByProps({ "data-uji": "database-jelajahi-kosong" }).length, 0);

    } finally { act(() => view.unmount()); }
  });
}
