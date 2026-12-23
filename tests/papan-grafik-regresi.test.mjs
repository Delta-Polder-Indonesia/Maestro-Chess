import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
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
  const area = [];
  const Area = (props) => { area.push(props); return React.createElement("path", { "data-seri": props.dataKey }); };
  const AreaChart = ({ children }) => { renderKurva++; return React.createElement("svg", null, children); };
  const muat = buatPemuatJsx({}, { recharts: {
    Area, AreaChart, ResponsiveContainer: ({ children }) => children, XAxis: () => null, YAxis: () => null,
  } });
  return { Grafik: muat("src/halaman/PapanAnalisis/komponen/grafikLaporan.jsx").default, renderKurva: () => renderKurva, area };
}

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
