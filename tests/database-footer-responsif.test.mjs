import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import * as table from "@tanstack/react-table";
import * as legacy from "@tanstack/react-table/legacy";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { analisa as id } from "../src/lib/terjemahan/id/analisa.js";
import { analisa as en } from "../src/lib/terjemahan/en/analisa.js";

const { act } = TestRenderer;
const kosong = () => null;

for (const [bahasa, kamus] of [["ID", id], ["EN", en]]) {
  test(`footer ${bahasa}: statistik terpisah dari pagination, tombol tetap mengubah halaman`, async () => {
    const kueri = [];
    const t = (key, data = {}) => {
      let teks = key.split(".").reduce((obj, k) => obj[k], { analisa: kamus });
      for (const [k, v] of Object.entries(data)) teks = teks.replaceAll(`{${k}}`, String(v));
      return teks;
    };
    const muat = buatPemuatJsx({
      "src/modul/koleksi/database.js": { ambilDaftarPartai: async (opsi) => {
        kueri.push(opsi);
        return { total: 21, partai: [{ id: String(opsi.offset), whiteName: "White", blackName: "Black", result: "1-0" }] };
      } },
      "src/halaman/Database/komponen/tabelPartai.jsx": { MenuKolom: kosong, HeaderKolom: kosong },
      "src/halaman/Database/komponen/ikonDatabase.jsx": { IkonSearch: kosong },
      "src/components/ui/index.js": { DualRingSpinner: kosong },
      "src/components/svg/index.js": { Database: kosong, SquareFillEqual: kosong, SquareFillMinus: kosong, SquareFillPlus: kosong },
    }, { "@tanstack/react-table": table, "@tanstack/react-table/legacy": legacy });
    const Tabel = muat("src/halaman/Database/komponen/tabelRingkasan.jsx").TabelRingkasan;
    let view;
    await act(async () => { view = TestRenderer.create(React.createElement(Tabel, {
      t, locale: "en", koleksiId: "a", username: "", totalKoleksi: 21,
      stats: { totalPartai: 21, putihMenang: 10, hitamMenang: 8, seri: 3 }, tanganiAnalisa() {},
    })); });
    try {
      const footer = view.root.findByProps({ "data-uji": "database-footer" });
      assert.match(footer.props.className, /flex-col/);
      const stats = footer.findByProps({ "data-uji": "database-footer-statistik" });
      assert.ok(stats.findAllByType("span").some((node) => node.children.includes("10")));
      const pagination = () => view.root.findByProps({ "data-uji": "database-footer-pagination" });
      assert.match(pagination().props.className, /grid-cols-2/);
      let buttons = pagination().findAllByType("button");
      assert.equal(buttons[0].props.disabled, true);
      assert.equal(buttons[1].props.disabled, false);
      await act(async () => buttons[1].props.onClick());
      assert.equal(kueri.at(-1).offset, 10);
      buttons = pagination().findAllByType("button");
      assert.equal(buttons[0].props.disabled, false);
      await act(async () => buttons[1].props.onClick());
      assert.equal(kueri.at(-1).offset, 20);
      buttons = pagination().findAllByType("button");
      assert.equal(buttons[1].props.disabled, true);
      await act(async () => buttons[0].props.onClick());
      assert.equal(kueri.at(-1).offset, 10);
    } finally { act(() => view.unmount()); }
  });
}
