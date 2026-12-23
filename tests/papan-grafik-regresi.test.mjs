import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { susunGrafik, wdlEngine } from "../src/halaman/PapanAnalisis/logika/laporan.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const label = (kunci) => kunci;
const deret = [
  { indeks: 0, san: null, nilai: 0.2, wdl: { putih: 0.4, seri: 0.5, hitam: 0.1 } },
  { indeks: 1, san: "e4", nilai: -0.3, wdl: { putih: 0.3, seri: 0.5, hitam: 0.2 } },
  { indeks: 2, san: "e5", nilai: 0.1, wdl: { putih: 0.5, seri: 0.4, hitam: 0.1 } },
];

function muatGrafik() {
  let renderKurva = 0;
  let dataTerakhir;
  const area = [];
  const Area = (props) => { area.push(props); return React.createElement("path", { "data-seri": props.dataKey }); };
  const AreaChart = ({ children, data }) => { renderKurva++; dataTerakhir = data; return React.createElement("svg", null, children); };
  const muat = buatPemuatJsx({}, { recharts: {
    Area, AreaChart, ResponsiveContainer: ({ children }) => children, XAxis: () => null, YAxis: () => null,
  } });
  const modul = muat("src/halaman/PapanAnalisis/komponen/grafikLaporan.jsx");
  return { Grafik: modul.default, dataGrafik: modul.dataGrafik, renderKurva: () => renderKurva, data: () => dataTerakhir, area };
}

function jalurTigaPly() {
  const game = new Chess();
  const riwayat = [{ fen: game.fen(), san: null }];
  for (const san of ["e4", "e5", "Nf3"]) {
    const langkah = game.move(san);
    riwayat.push({ fen: game.fen(), san: langkah.san });
  }
  return riwayat;
}

const evaluasi = [
  { cp: 120, wdl: [600, 300, 100] },
  { cp: -80, wdl: [200, 500, 300] },
  { cp: -40, wdl: [100, 300, 600] },
  { cp: -60, wdl: [250, 500, 250] },
];

test("kurva CP/WDL tidak dirender ulang saat ply atau sorot berubah; penanda memakai transform", () => {
  const { Grafik, renderKurva, area } = muatGrafik();
  let view;
  const render = (aktif, mode = "cp") => React.createElement(Grafik, { deret, mode, aktif, onPilih() {}, label });
  act(() => { view = TestRenderer.create(render(0)); });
  const penanda = () => view.root.findByProps({ "data-uji": "grafik-penanda" });
  const kurva = view.root.findByType("svg");
  assert.equal(renderKurva(), 1);
  assert.equal(penanda().props.style.transform, "translateX(1px)");
  assert.equal(penanda().props.style.left, undefined);
  for (const props of area) {
    assert.equal(props.isAnimationActive, false);
    assert.equal(props.clipPath, undefined);
    assert.equal(props.mask, undefined);
    assert.equal(props.strokeDashoffset, undefined);
  }
  act(() => view.update(render(1)));
  assert.strictEqual(view.root.findByType("svg"), kurva);
  assert.equal(renderKurva(), 1);
  assert.equal(penanda().props.style.transform, "translateX(50%)");
  act(() => view.update(render(2)));
  assert.equal(renderKurva(), 1);
  assert.equal(penanda().props.style.transform, "translateX(calc(100% - 1px))");
  act(() => view.root.findAllByType("button")[1].props.onMouseEnter());
  assert.equal(renderKurva(), 1);
  const renderDeret = (data, aktif = 2, mode = "cp") => React.createElement(Grafik, { deret: data, mode, aktif, onPilih() {}, label });
  const sama = deret.map((titik) => ({ ...titik, wdl: { ...titik.wdl } }));
  act(() => view.update(renderDeret(sama)));
  assert.equal(renderKurva(), 1);
  act(() => view.update(renderDeret(sama.map((titik, i) => i === 1 ? { ...titik, nag: "!", evalTeks: "+0.30", wdl: { putih: 0.2, seri: 0.6, hitam: 0.2 } } : titik))));
  assert.equal(renderKurva(), 1);
  assert.match(view.root.findAllByType("button")[1].props["aria-label"], /e4!.*\+0\.30/);
  act(() => view.update(renderDeret(sama.map((titik, i) => i === 1 ? { ...titik, nilai: 0.4 } : titik))));
  assert.equal(renderKurva(), 2);
  act(() => view.update(renderDeret(sama, 2, "wdl")));
  assert.equal(renderKurva(), 3);
  assert.equal(area.filter((props) => props.stackId === "wdl").length, 3);
  assert.ok(area.filter((props) => props.stackId === "wdl").every((props) => props.isAnimationActive === false));
  act(() => view.update(render(0, "wdl")));
  assert.equal(renderKurva(), 3);
  assert.equal(penanda().props.style.transform, "translateX(1px)");
  act(() => view.update(renderDeret(sama.map((titik) => ({ ...titik, nilai: 0.9, wdl: { ...titik.wdl } })), 0, "wdl")));
  assert.equal(renderKurva(), 3);
  act(() => view.update(renderDeret(sama.map((titik, i) => i === 1 ? { ...titik, wdl: { putih: 0.2, seri: 0.6, hitam: 0.2 } } : titik), 0, "wdl")));
  assert.equal(renderKurva(), 4);
  act(() => view.update(renderDeret([deret[0]], 0, "cp")));
  assert.equal(penanda().props.style.transform, "translateX(50%)");
  act(() => view.unmount());
});

for (const mode of ["cp", "wdl"]) {
  test(`transisi ply 1 → 2 → 3 ${mode.toUpperCase()}: ujung ditahan tanpa nilai palsu atau interpolasi`, () => {
    const { Grafik, data, area, renderKurva } = muatGrafik();
    const riwayat = jalurTigaPly();
    const render = (panjang, hasil, aktif = panjang - 1) => React.createElement(Grafik, {
      deret: susunGrafik(riwayat.slice(0, panjang), hasil), mode, aktif, onPilih() {}, label,
    });
    const koordinat = (titik) => mode === "cp" ? [titik.positif, titik.negatif] : [titik.putih, titik.seri, titik.hitam];
    const nilaiAsli = (titik) => mode === "cp" ? titik.nilai : titik.wdl;
    let view;
    act(() => { view = TestRenderer.create(render(2, evaluasi.slice(0, 2))); });
    const ply1 = koordinat(data()[1]);
    assert.ok(ply1.some((n) => n > 0));
    act(() => view.update(render(3, [evaluasi[0], evaluasi[1], undefined])));
    assert.equal(nilaiAsli(data()[2]), null);
    assert.deepEqual(koordinat(data()[2]), ply1);
    assert.match(view.root.findAllByType("button")[2].props.title, /grafikBelumAnalisis/);
    assert.equal(view.root.findByProps({ "data-uji": "grafik-penanda" }).props.style.transform, "translateX(calc(100% - 1px))");
    assert.equal(view.root.findByType("svg").findAllByProps({ "data-uji": "grafik-penanda" }).length, 0);
    const renderSebelumNavigasi = renderKurva();
    act(() => view.update(render(3, [evaluasi[0], evaluasi[1], undefined], 1)));
    assert.equal(renderKurva(), renderSebelumNavigasi);
    assert.deepEqual(koordinat(data()[2]), ply1);
    act(() => view.update(render(3, evaluasi.slice(0, 3))));
    const ply2 = koordinat(data()[2]);
    assert.notDeepEqual(ply2, ply1);
    if (mode === "cp") assert.ok(ply2[1] < 0);
    else assert.deepEqual(ply2, [0.1, 0.3, 0.6]);
    act(() => view.update(render(4, [evaluasi[0], evaluasi[1], evaluasi[2], undefined])));
    assert.equal(nilaiAsli(data()[3]), null);
    assert.deepEqual(koordinat(data()[3]), ply2);
    assert.match(view.root.findAllByType("button")[3].props.title, /grafikBelumAnalisis/);
    act(() => view.update(render(4, evaluasi)));
    const ply3 = koordinat(data()[3]);
    assert.notDeepEqual(ply3, ply2);
    if (mode === "cp") assert.ok(ply3[0] > 0);
    else assert.deepEqual(ply3, [0.25, 0.5, 0.25]);
    assert.ok(area.every((props) => props.type === "linear" && props.isAnimationActive === false && props.connectNulls === false && props.clipPath === undefined && props.mask === undefined && props.strokeDashoffset === undefined));
    act(() => view.unmount());
  });
}

test("celah internal tetap kosong, tetapi ujung yang belum dievaluasi mempertahankan nilai terakhir", () => {
  const { Grafik, data } = muatGrafik();
  const render = (mode) => React.createElement(Grafik, { mode, aktif: 4, label, deret: [
    { indeks: 0, nilai: 0.4, wdl: { putih: 0.6, seri: 0.3, hitam: 0.1 } },
    { indeks: 1, nilai: null, wdl: null },
    { indeks: 2, nilai: -0.3, wdl: { putih: 0.2, seri: 0.5, hitam: 0.3 } },
    { indeks: 3, nilai: null, wdl: null },
    { indeks: 4, nilai: null, wdl: null },
  ] });
  let view;
  act(() => { view = TestRenderer.create(render("cp")); });
  assert.deepEqual(data().map(({ positif, negatif }) => [positif, negatif]), [[0.4, 0], [null, null], [0, -0.3], [0, -0.3], [0, -0.3]]);
  act(() => view.update(render("wdl")));
  assert.deepEqual(data().map(({ putih, seri, hitam }) => [putih, seri, hitam]), [[0.6, 0.3, 0.1], [null, null, null], [0.2, 0.5, 0.3], [0.2, 0.5, 0.3], [0.2, 0.5, 0.3]]);
  act(() => view.unmount());
});

test("WDL ekstrem 100% ditahan pada ply berikutnya tanpa mengisi evaluasi palsu", () => {
  const { Grafik, data } = muatGrafik();
  const riwayat = jalurTigaPly();
  const render = (hasil) => React.createElement(Grafik, { deret: susunGrafik(riwayat, hasil), mode: "wdl", aktif: 3, label });
  for (const [awal, akhir, koordinatAwal, koordinatAkhir] of [
    [[1000, 0, 0], [1000, 0, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1000], [0, 0, 1000], [0, 0, 1], [1, 0, 0]],
    [[0, 1000, 0], [0, 1000, 0], [0, 1, 0], [0, 1, 0]],
  ]) {
    let view;
    act(() => { view = TestRenderer.create(render([{ wdl: awal }])); });
    const koordinat = (titik) => [titik.putih, titik.seri, titik.hitam];
    assert.deepEqual(koordinat(data()[0]), koordinatAwal);
    for (const titik of data().slice(1)) {
      assert.equal(titik.wdl, null);
      assert.deepEqual(koordinat(titik), koordinatAwal);
    }
    assert.ok(view.root.findAllByType("button").slice(1).every((tombol) => tombol.props.title.includes("grafikBelumAnalisis")));
    act(() => view.update(render([{ wdl: awal }, undefined, undefined, { wdl: akhir }])));
    assert.deepEqual(koordinat(data()[3]), koordinatAkhir);
    assert.deepEqual(data()[3].wdl, { putih: koordinatAkhir[0], seri: koordinatAkhir[1], hitam: koordinatAkhir[2] });
    assert.equal(data()[1].wdl, null);
    assert.equal(data()[2].wdl, null);
    act(() => view.unmount());
  }
});

test("CP nol yang sah berbeda dari ply yang belum dievaluasi", () => {
  const { Grafik, data } = muatGrafik();
  const riwayat = jalurTigaPly();
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Grafik, { deret: susunGrafik(riwayat, [{ cp: 0 }]), mode: "cp", label })); });
  assert.equal(data()[0].nilai, 0);
  assert.deepEqual(data().map(({ positif, negatif }) => [positif, negatif]), [[0, 0], [0, 0], [0, 0], [0, 0]]);
  assert.ok(data().slice(1).every((titik) => titik.nilai === null));
  assert.ok(view.root.findAllByType("button").slice(1).every((tombol) => tombol.props.title.includes("grafikBelumAnalisis")));
  act(() => view.unmount());
});

test("WDL parsial tidak menjadi nol atau 50% dan tidak menampilkan grafik palsu", () => {
  const { Grafik, dataGrafik } = muatGrafik();
  const parsial = { indeks: 0, nilai: null, wdl: { putih: 0.5, seri: 0.5 } };
  assert.deepEqual(dataGrafik([parsial]).map(({ wdl, putih, seri, hitam }) => [wdl, putih, seri, hitam]), [[null, null, null, null]]);
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Grafik, { deret: [parsial], mode: "wdl", label })); });
  assert.equal(view.root.findByProps({ role: "status" }).children.join(""), "grafikWdlKosong");
  act(() => view.unmount());
});

test("laporan menolak skor bounded dan WDL tidak lengkap, tetapi mempertahankan nol yang sah", () => {
  const riwayat = jalurTigaPly();
  const hasil = susunGrafik(riwayat, [
    { cp: 0, wdl: [0, 1000, 0] },
    { cp: 0, wdl: [500, 500, 0], adaBatas: true },
    { cp: 20, wdl: [0, 0, 0] },
    { cp: null, wdl: [100, 200] },
  ]);
  assert.equal(hasil[0].cp, 0);
  assert.equal(hasil[0].nilai, 0);
  assert.deepEqual(hasil[0].wdl, { putih: 0, seri: 1, hitam: 0 });
  assert.equal(hasil[1].cp, null);
  assert.equal(hasil[1].nilai, null);
  assert.equal(hasil[1].wdl, null);
  assert.equal(hasil[2].cp, 20);
  assert.equal(hasil[2].wdl, null);
  assert.equal(hasil[3].cp, null);
  assert.equal(hasil[3].wdl, null);
  assert.equal(wdlEngine([Number.MAX_VALUE, Number.MAX_VALUE, 0], "w"), null);
});

test("Panel Report mempertahankan referensi deret saat hanya ply berubah", () => {
  let grafik;
  const Grafik = (props) => { grafik = props; return null; };
  const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    "src/components/svg/index.js": { IkonMagnifierChecker: () => null, IkonKlasifikasiLangkah: () => null },
    "src/halaman/PapanAnalisis/komponen/grafikLaporan.jsx": { default: Grafik },
    "src/halaman/PapanAnalisis/logika/penilaianReport.js": { KATEGORI_REPORT: [], kategoriReport: () => false },
  }, { "lucide-react": { X: () => null } });
  const Panel = muat("src/halaman/PapanAnalisis/komponen/analisis/PanelReport.jsx").default;
  const riwayat = [{ nag: "" }, { nag: "!" }, { nag: "" }];
  const grafikLive = deret.map(({ indeks, nilai, wdl }) => ({ indeks, nilai, wdl, cp: indeks === 1 ? null : 20 }));
  const dataLaporan = { deret: deret.map((titik) => ({ ...titik, cp: 40 })) };
  const props = { laporanJalan: false, laporan: {}, engineSiap: true, riwayat, label, keadaanLaporan: { status: "kosong" }, akurasiLive: null, setGrafik() {}, grafik: "cp", grafikLive, dataLaporan, indeks: 0, navigasi() {}, statistikReport: { w: {}, b: {} }, labelPenilaian: label, gaya: { kartu: "", tombol: "" } };
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Panel, props)); });
  const awal = grafik.deret;
  assert.equal(awal[1].cp, 40);
  assert.equal(awal[1].nag, "!");
  act(() => view.update(React.createElement(Panel, { ...props, indeks: 1 })));
  assert.strictEqual(grafik.deret, awal);
  assert.equal(grafik.aktif, 1);
  act(() => view.update(React.createElement(Panel, { ...props, indeks: 1, grafikLive: [...grafikLive] })));
  assert.notStrictEqual(grafik.deret, awal);
  act(() => view.unmount());
});
