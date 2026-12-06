import assert from "node:assert/strict";
import test from "node:test";
import * as implementasi from "../src/components/ui/navigasi/navigasiTab.js";
import * as barrel from "../src/components/ui/navigasi/index.js";
import * as adaptor from "../src/halaman/Analisa/komponen/navigasiTab.js";

test("barrel JavaScript dan adaptor named meneruskan fungsi identik", () => {
  for (const modul of [implementasi, barrel, adaptor]) assert.deepEqual(Object.keys(modul), ["tekanPanahTab"]);
  assert.strictEqual(barrel.tekanPanahTab, implementasi.tekanPanahTab);
  assert.strictEqual(adaptor.tekanPanahTab, implementasi.tekanPanahTab);
});

test("navigasi tab memilih hanya tab aktif, membungkus arah dan fokus sebelum klik", () => {
  const operasi = [];
  const tabs = [0, 1, 2].map((nomor) => ({
    disabled: nomor === 1,
    focus() { operasi.push(["focus", nomor]); },
    click() { operasi.push(["click", nomor]); },
  }));
  let selector;
  let dicegah = 0;
  const event = (key, target, tersedia = tabs) => ({
    key, target,
    currentTarget: { querySelectorAll(kueri) { selector = kueri; return tersedia.filter((tab) => !tab.disabled); } },
    preventDefault() { dicegah++; },
  });
  for (const [key, target, tujuan] of [["ArrowRight", tabs[0], 2], ["ArrowRight", tabs[2], 0], ["ArrowLeft", tabs[0], 2], ["Home", tabs[2], 0], ["End", tabs[0], 2]]) {
    barrel.tekanPanahTab(event(key, target));
    assert.equal(selector, '[role="tab"]:not([disabled])');
    assert.deepEqual(operasi.splice(0), [["focus", tujuan], ["click", tujuan]]);
  }
  assert.equal(dicegah, 5);
  barrel.tekanPanahTab(event("Tab", tabs[0]));
  barrel.tekanPanahTab(event("ArrowRight", tabs[1]));
  barrel.tekanPanahTab(event("End", tabs[0], []));
  assert.equal(dicegah, 5);
  assert.deepEqual(operasi, []);
});
