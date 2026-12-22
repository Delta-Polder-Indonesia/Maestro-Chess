import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React from "react";
import { createRequire } from "node:module";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { kelompokBantuan } from "../src/halaman/Bantuan/data/index.js";
import { antarmuka } from "../src/halaman/Bantuan/data/antarmuka.js";
import { sesiBaru, perbaruiTab, bacaSesiTab, simpanSesiTab } from "../src/modul/sesi/tabKerja.js";
const { act } = TestRenderer;
let bahasa = "id";
const muat = buatPemuatJsx({ "src/lib/i18n.jsx": { useI18n: () => ({ bahasa }) }, "src/components/ui/index.js": { PanelLayar: ({ children }) => React.createElement("section", null, children) } }, { "lucide-react": createRequire(import.meta.url)("lucide-react") });
const Bantuan = muat("src/halaman/Bantuan/Bantuan.jsx").default;
const artikelVarian = kelompokBantuan[0].artikel.find((item) => item.id === "papan-variants");
const terjemahanVarian = (lang) => JSON.parse(readFileSync(new URL(`../src/lib/terjemahan/${lang}/permainan.json`, import.meta.url), "utf8")).variants;

test("panduan bilingual lengkap dengan identitas unik dan struktur per fitur", () => {
  const ids = new Set();
  assert.equal(kelompokBantuan.length, 8);
  for (const grup of kelompokBantuan) {
    for (const lang of ["id", "en"]) assert.ok(grup.judul[lang]);
    for (const artikel of grup.artikel) {
      assert.ok(!ids.has(artikel.id)); ids.add(artikel.id);
      for (const lang of ["id", "en"]) {
        assert.ok(artikel.judul[lang]); assert.ok(artikel.ringkasan[lang]);
        assert.ok(artikel.langkah[lang].length >= 4); assert.ok(artikel.catatan[lang].length);
      }
    }
  }
});

test("tutorial Variants mencocokkan 18 nama, kelompok, ukuran dan posisi awal dengan katalog", () => {
  const muatVarian = buatPemuatJsx({ "src/modul/permainan/bots.ts": {} });
  const { FAMILIES, VARIANTS } = muatVarian("src/halaman/Variants/catalog.ts");
  const { parsePosition } = muatVarian("src/halaman/Variants/fen.ts");
  assert.deepEqual(FAMILIES, ["mini", "pieces", "armies", "rules"]);
  assert.deepEqual(FAMILIES.map((family) => VARIANTS.filter((v) => v.family === family).length), [4, 4, 5, 5]);
  for (const lang of ["id", "en"]) {
    const terjemahan = terjemahanVarian(lang);
    const baris = artikelVarian.catatan[lang].filter((teks) => teks.includes("FEN: "));
    assert.equal(baris.length, VARIANTS.length);
    assert.equal(new Set(baris).size, VARIANTS.length);
    assert.deepEqual(baris.map((teks) => /\(([a-z]+)\)/.exec(teks)?.[1]), VARIANTS.map((v) => v.id));
    for (const [i, v] of VARIANTS.entries()) {
      const p = parsePosition(v.fen);
      const teks = baris[i];
      assert.ok(teks.startsWith(`${terjemahan.family[v.family].name} — ${terjemahan.v[v.id].name} (${v.id}), ${p.width}×${p.height}:`), `${lang}: ${v.id}`);
      assert.equal(teks.split("FEN: ")[1], v.fen, `${lang}: ${v.id}`);
    }
  }
});

test("tutorial Variants menjelaskan alur, aturan khusus dan batasan dalam dua bahasa", () => {
  const pola = {
    id: {
      langkah: [/#\/variants\b/, /#\/variants\/<slug>.*#\/variants\/<slug>\/play/, /Elo.*Dua pemain.*Putih.*Hitam.*Acak/, /Tanpa jam.*Bullet.*Blitz.*Rapid/, /klik atau ketuk.*seret/, /Panel evaluasi/, /F membalik.*aktif.*terlihat/, /#\/review\/<id>.*daftar langkah/, /ID kosong.*#\/review.*Partai tidak ditemukan.*Varian.*Coba lagi/],
      catatan: [/titik.*langkah sah.*cincin.*tangkapan.*kotak.*langkah terakhir/, /promosi.*otomatis/, /amazon = menteri \+ kuda.*kanselir = benteng \+ kuda.*arskup.*gajah \+ kuda/, /royalKnight.*commoner/, /Maharajah.*0-1.*goal.*bukan pat.*e2e1.*1\/2-1\/2/, /Horde.*Hitam.*Putih.*Raja bukit.*Tiga skak/, /Atomik.*Anticatur.*Balapan raja/, /promosi.*5.*6.*8.*Hitam di baris 1/, /Fairy-Stockfish.*WebAssembly.*pekerja.*perkiraan.*pembukaan.*gaya/, /panah ancaman.*panel jalur engine tidak tersedia/, /Chromium.*Safari.*Firefox.*perangkat fisik belum diverifikasi/],
    },
    en: {
      langkah: [/#\/variants\b/, /#\/variants\/<slug>.*#\/variants\/<slug>\/play/, /strength \(Elo\).*Two players.*White.*Black.*Random/, /No clock.*Bullet.*Blitz.*Rapid/, /click or tap.*drag/, /evaluation panel/, /F flips.*active.*visible/, /#\/review\/<id>.*move list/, /ID is empty.*#\/review.*Game not found.*Variants.*Retry/],
      catatan: [/dot.*legal move.*ring.*capture.*box.*last move/, /promotion.*automatic/, /amazon = queen \+ knight.*chancellor = rook \+ knight.*archbishop = bishop \+ knight/, /royalKnight.*commoner/, /Maharajah.*0-1.*goal.*not stalemate.*e2e1.*1\/2-1\/2/, /Horde.*Black.*White.*King of the hill.*Three-check/, /Atomic.*Antichess.*Racing kings/, /promote.*5.*6.*8.*Black pawns promote on rank 1/, /Fairy-Stockfish.*WebAssembly.*worker.*approximate.*openings.*style/, /threat arrows.*engine-line panel are unavailable/, /Chromium.*Safari.*Firefox.*physical devices have not been verified/],
    },
  };
  for (const lang of ["id", "en"]) for (const bagian of ["langkah", "catatan"]) {
    const isi = artikelVarian[bagian][lang];
    for (const regex of pola[lang][bagian]) assert.ok(isi.some((teks) => regex.test(teks)), `${lang}: ${regex}`);
  }
});

for (const lang of ["id", "en"]) {
  test(`kelompok independen, pemilihan artikel, pencarian isi dan Escape (${lang})`, () => {
    bahasa = lang;
    let view; act(() => { view = TestRenderer.create(React.createElement(Bantuan)); });
    const menu = () => view.root.findByProps({ "data-uji": "bantuan-menu" });
    const groupButton = (nomor) => menu().findAllByType("button").filter((n) => n.props["aria-controls"])[nomor];
    assert.equal(groupButton(0).props["aria-expanded"], true);
    act(() => groupButton(1).props.onClick());
    assert.equal(groupButton(0).props["aria-expanded"], true);
    assert.equal(groupButton(1).props["aria-expanded"], true);
    const engine = kelompokBantuan[1].artikel[0];
    act(() => menu().findAllByType("button").find((n) => n.children.includes(engine.judul[lang])).props.onClick());
    assert.equal(menu().findByProps({ "aria-current": "page" }).children[0], engine.judul[lang]);
    assert.equal(view.root.findByProps({ "data-uji": "bantuan-artikel" }).findByType("h2").children[0], engine.judul[lang]);
    const input = view.root.findByProps({ type: "search" });
    assert.equal(input.parent.props.className, "relative w-full sm:w-[200px]");
    assert.ok(menu().props.className.includes("sm:w-[200px]"));
    const halaman = view.root.findByProps({ "data-uji": "bantuan-halaman" });
    assert.ok(halaman.props.className.includes("sm:grid-cols-[200px_minmax(0,1fr)]"));
    const konten = view.root.findByProps({ "data-uji": "bantuan-konten" });
    assert.ok(konten.props.className.includes("sm:row-start-1"));
    assert.ok(konten.props.className.includes("sm:row-span-2"));
    act(() => input.props.onChange({ target: { value: "token" } }));
    assert.ok(view.root.findByProps({ "data-uji": "bantuan-konten" }).findAllByType("button").length >= 2);
    act(() => input.props.onChange({ target: { value: "no-match-zzzz" } }));
    assert.ok(JSON.stringify(view.toJSON()).includes(antarmuka[lang].kosong));
    let stopped = false;
    act(() => input.props.onKeyDownCapture({ key: "Escape", preventDefault() {}, stopPropagation() { stopped = true; } }));
    assert.ok(stopped); assert.equal(input.props.value, "");
    act(() => groupButton(1).props.onClick());
    assert.equal(groupButton(1).props["aria-expanded"], false);
    assert.equal(view.root.findByProps({ id: groupButton(1).props["aria-controls"] }).props.hidden, true);
    assert.equal(view.root.findByProps({ "data-uji": "bantuan-artikel" }).findByType("h2").children[0], engine.judul[lang]);
    act(() => view.unmount());
  });

  test(`tutorial Variants dapat dicari dan dirender lengkap (${lang})`, () => {
    bahasa = lang;
    let view; act(() => { view = TestRenderer.create(React.createElement(Bantuan)); });
    const input = view.root.findByProps({ type: "search" });
    const konten = () => view.root.findByProps({ "data-uji": "bantuan-konten" });
    for (const kueri of ["Maharajah", "e2e1", "kingofthehill", "Capablanca", "#/review", "FEN", lang === "id" ? "arskup" : "archbishop"]) {
      act(() => input.props.onChange({ target: { value: kueri } }));
      const tombol = konten().findAllByType("button").find((n) => n.children.includes(artikelVarian.judul[lang]));
      assert.ok(tombol, `${lang}: ${kueri}`);
      act(() => tombol.props.onClick());
      assert.equal(input.props.value, "");
      const artikel = view.root.findByProps({ "data-uji": "bantuan-artikel" });
      assert.equal(artikel.findByType("h2").children[0], artikelVarian.judul[lang]);
      assert.equal(artikel.findByType("ol").findAllByType("li").length, artikelVarian.langkah[lang].length);
      assert.equal(artikel.findByType("ul").findAllByType("li").length, artikelVarian.catatan[lang].length);
    }
    act(() => view.unmount());
  });
}

test("bantuan adalah layar samping dan mempertahankan tujuan papan serta sesi", () => {
  const sesi = sesiBaru(); const id = sesi.aktifId;
  const papan = perbaruiTab(sesi, id, { tampilan: "papan-analisis", tampilanPapan: "papan-analisis" });
  const bantuan = perbaruiTab(papan, id, { tampilan: "bantuan" });
  assert.equal(bantuan.daftar.length, 1);
  assert.equal(bantuan.daftar[0].tampilanPapan, "papan-analisis");
  assert.equal(bantuan.daftar[0].layarSamping, "bantuan");
  let data;
  const storage = { setItem(_k, value) { data = value; }, getItem() { return data; } };
  simpanSesiTab(storage, bantuan);
  const baca = bacaSesiTab(storage);
  assert.equal(baca.daftar[0].layarSamping, "bantuan");
  assert.equal(baca.daftar[0].tampilanPapan, "papan-analisis");
});
