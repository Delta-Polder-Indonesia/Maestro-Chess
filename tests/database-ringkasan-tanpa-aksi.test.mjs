import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;
const kosong = () => null;
const t = (key) => key;
const Tabel = () => null;
const IkonSemua = buatPemuatJsx()("src/components/svg/ikon/IkonSemuaKoleksi.jsx").default;
const muat = buatPemuatJsx({
  "src/lib/i18n.jsx": { useI18n: () => ({ t }) },
  "src/components/svg/index.js": { Database: kosong, Trash: kosong, IkonSemuaKoleksi: IkonSemua },
  "src/halaman/Database/komponen/tabelRingkasan.jsx": { TabelRingkasan: Tabel },
  "src/halaman/Database/komponen/ikon/index.js": { Download: kosong },
  "src/halaman/Database/komponen/ikonDatabase.jsx": { IkonSearch: kosong },
});
const Panel = muat("src/halaman/Database/komponen/panelRingkasanDatabase.jsx").default;
const Kartu = muat("src/halaman/Database/komponen/kolomKoleksi.jsx").default;

test("Semua Koleksi dan koleksi terpilih tetap merender ringkasan tanpa blok aksi hapus", async () => {
  for (const koleksiTerpilih of ["", "akun:1"]) {
    const stats = { totalPartai: 88 };
    const statKoleksi = { jumlah: 12 };
    const onAnalisa = () => {};
    let view;
    await act(async () => {
      view = TestRenderer.create(React.createElement(Panel, {
        koleksi: koleksiTerpilih ? { username: "akun", jumlahPartai: 12 } : null,
        adaKoleksi: true, koleksiTerpilih, locale: "id", revisiRingkasan: 2,
        tanganiAnalisa: onAnalisa, totalPartai: 88, statsRingkasan: stats, statKoleksi,
      }));
    });
    const ringkasan = view.root.findByType(Tabel);
    assert.equal(ringkasan.props.koleksiId, koleksiTerpilih);
    assert.equal(ringkasan.props.totalKoleksi, koleksiTerpilih ? 12 : 88);
    assert.equal(ringkasan.props.stats, koleksiTerpilih ? statKoleksi : stats);
    assert.equal(ringkasan.props.tanganiAnalisa, onAnalisa);
    assert.equal(view.root.findAllByType("button").length, 0);
    assert.equal(view.root.findAllByType("hr").length, 0);
    assert.doesNotMatch(JSON.stringify(view.toJSON()), /basisData\.(aksi|hapusSemua)/);
    await act(async () => view.unmount());
  }
});

test("tombol hapus kartu tetap mengirim ID koleksi tanpa ikut memilih kartu", async () => {
  const koleksi = { id: "akun:1", label: "Akun Chess.com", jumlahPartai: 12 };
  const hapus = [], pilihan = [];
  let view;
  await act(async () => {
    view = TestRenderer.create(React.createElement(Kartu, {
      mode: "data", koleksiList: [koleksi], daftarKoleksi: [koleksi], statMap: {},
      koleksiTerpilih: "", setKoleksiTerpilih: (id) => pilihan.push(id), setMode() {},
      cariKoleksi: "", setCariKoleksi() {}, tanganiEksporPgn() {},
      tanganiHapusKoleksi: (id) => hapus.push(id),
    }));
  });
  const tombol = view.root.findAllByType("button").find((b) => b.findAllByType("span").some((s) => s.children.includes("analisa.basisData.hapusKoleksi")));
  let berhenti = false;
  await act(async () => tombol.props.onClick({ stopPropagation() { berhenti = true; } }));
  assert.deepEqual(hapus, ["akun:1"]);
  assert.deepEqual(pilihan, []);
  assert.equal(berhenti, true);
  await act(async () => view.unmount());
});

test("Semua Koleksi berada paling bawah di luar scroll sepuluh kartu dan tetap memilih semua", async () => {
  const daftar = Array.from({ length: 10 }, (_, i) => ({ id: `akun:${i}`, label: `Akun ${i}`, jumlahPartai: 12 }));
  const pilihan = [], mode = [];
  let view;
  await act(async () => {
    view = TestRenderer.create(React.createElement(Kartu, {
      mode: "data", koleksiList: daftar, daftarKoleksi: daftar, statMap: {},
      koleksiTerpilih: "akun:1", setKoleksiTerpilih: (id) => pilihan.push(id), setMode: (v) => mode.push(v),
      cariKoleksi: "", setCariKoleksi() {}, tanganiEksporPgn() {}, tanganiHapusKoleksi() {},
    }));
  });
  const tombol = view.root.findAllByType("button").find((b) => b.findAllByType("span").some((s) => s.children.includes("analisa.basisData.semuaKoleksi")));
  const wadah = tombol.parent;
  assert.equal(wadah.children.at(-1), tombol);
  assert.match(tombol.props.className, /mt-auto shrink-0/);
  assert.equal(tombol.props["aria-pressed"], false);
  assert.match(tombol.props.className, /flex items-center justify-center gap-2/);
  const svg = tombol.findByType("svg");
  assert.equal(svg.props.fill, "currentColor");
  assert.equal(svg.props["aria-hidden"], true);
  assert.equal(svg.props.className, "h-6 w-6 shrink-0");
  const scroll = wadah.children.find((n) => /overflow-y-auto/.test(n.props?.className));
  assert.ok(scroll);
  assert.equal(scroll.findAllByProps({ "aria-pressed": false }).length, 9);
  assert.ok(!scroll.findAllByType("button").includes(tombol));
  assert.equal(scroll.children.length, 10);
  for (const kartu of scroll.children) assert.match(kartu.props.className, /shrink-0/);
  await act(async () => tombol.props.onClick());
  assert.deepEqual(pilihan, [""]);
  assert.deepEqual(mode, ["data"]);
  await act(async () => view.unmount());
});
