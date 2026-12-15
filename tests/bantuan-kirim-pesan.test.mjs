import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { createRequire } from "node:module";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { teksKirimPesan } from "../src/halaman/Bantuan/kirimPesan/teks.js";
let bahasa = "id";
const muat = buatPemuatJsx({
  "src/lib/i18n.jsx": { useI18n: () => ({ bahasa }) },
  "src/components/ui/index.js": { PanelLayar: ({ children }) => React.createElement("section", null, children) },
}, { "lucide-react": createRequire(import.meta.url)("lucide-react") });
const Bantuan = muat("src/halaman/Bantuan/Bantuan.jsx").default;
const KirimPesan = muat("src/halaman/Bantuan/kirimPesan/KirimPesan.jsx").default;
const { act } = TestRenderer;
for (const lang of ["id", "en"]) {
  test(`pratinjau ${lang} dapat dibuka dari menu tanpa memulai pengiriman`, () => {
    bahasa = lang; let view;
    act(() => { view = TestRenderer.create(React.createElement(Bantuan)); });
    const ui = teksKirimPesan[lang];
    const menu = view.root.findByProps({ "data-uji": "bantuan-menu" });
    const button = menu.findAllByType("button").find((n) => n.children.includes(ui.judul));
    act(() => button.props.onClick());
    assert.equal(button.props["aria-current"], "page");
    const section = view.root.findByProps({ "data-uji": "bantuan-kirim-pesan" });
    assert.equal(section.parent.parent.props.hidden, false);
    const form = section.findByType("form");
    assert.equal(form.props.action, undefined);
    const fields = form.findAllByType("input");
    assert.deepEqual(fields.map((n) => n.props.type), ["radio", "radio", "radio", "text", "email", "checkbox"]);
    const card = section.findByProps({ "data-uji": "bantuan-kartu-dukungan" });
    assert.equal(card.findByType("a").props.href, "mailto:bantuan@maestrochess.app");
    assert.deepEqual(card.findAllByType("dt").map((n) => n.children.join("")), [ui.emailDukungan, ui.judulTanggapan, ui.judulPrivasi, ui.versi]);
    assert.deepEqual(card.findAllByType("dd").slice(1).map((n) => n.children.join("")), [ui.jadwalTanggapan, ui.catatanPrivasi, "v1.0.0 · build 2026.02"]);
    const textarea = form.findByType("textarea");
    assert.equal(fields[3].props.placeholder, ui.subjek);
    assert.equal(fields[4].props.placeholder, ui.surel);
    assert.equal(fields[4].props.autoComplete, "email");
    assert.equal(fields[3].parent.parent, fields[4].parent.parent);
    assert.equal(textarea.parent.parent, form);
    assert.ok(fields[3].parent.parent.props.className.includes("sm:grid-cols-2"));
    const send = form.findByType("button");
    assert.equal(send.parent.findByType("p").children.join(""), ui.waktuBalasan);
    for (const field of [...fields, textarea]) {
      assert.equal(form.findAllByProps({ htmlFor: field.props.id }).length, 1);
      assert.equal(field.props.required, undefined);
    }
    assert.equal(fields[5].props.disabled, true);
    const group = form.findByType("fieldset");
    assert.equal(group.findByType("legend").children.join(""), ui.jenisLaporan);
    assert.deepEqual(group.findAllByType("span").map((n) => n.children.join("")), ui.pilihanJenis);
    assert.equal(new Set(fields.slice(0, 3).map((n) => n.props.name)).size, 1);
    assert.deepEqual(fields.slice(0, 3).map((n) => n.props.value), ["bug", "fitur", "lain"]);
    assert.ok(group.findByType("div").props.className.includes("sm:grid-cols-3"));
    assert.equal(form.findByType("button").props.disabled, true);
    let prevented = false;
    act(() => form.props.onSubmit({ preventDefault() { prevented = true; } }));
    assert.ok(prevented);
    assert.ok(JSON.stringify(section.toJSON?.() ?? view.toJSON()).includes(ui.keterangan));
    const instance = view.root.findByType(KirimPesan);
    act(() => menu.findAllByType("button").find((n) => n.props["aria-current"] !== "page" && !n.props["aria-controls"]).props.onClick());
    assert.equal(view.root.findByType(KirimPesan), instance);
    assert.equal(section.parent.parent.props.hidden, true);
    act(() => button.props.onClick());
    assert.equal(view.root.findByType(KirimPesan), instance);
    assert.equal(section.parent.parent.props.hidden, false);
    act(() => view.unmount());
  });
}

test("label dan header kontak mengikuti teks yang diminta", () => {
  assert.equal(teksKirimPesan.id.judul, "Kontak & Pelaporan Masalah");
  assert.equal(teksKirimPesan.id.keterangan, "Laporkan bug atau kirim masukan fitur. Balasan dikirim ke email bila Anda mencantumkannya.");
  let view;
  act(() => { view = TestRenderer.create(React.createElement(KirimPesan, { bahasa: "id" })); });
  const header = view.root.findByType("header");
  assert.equal(header.findByType("h2").children.join(""), teksKirimPesan.id.judul);
  assert.equal(header.findAllByType("p").length, 1);
  assert.equal(header.findByType("p").children.join(""), teksKirimPesan.id.keterangan);
  act(() => view.unmount());
});
