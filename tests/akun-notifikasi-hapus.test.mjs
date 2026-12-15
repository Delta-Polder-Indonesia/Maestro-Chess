import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { NotifikasiUji } from "./bantuInteraksi.mjs";

const { act } = TestRenderer;
const alice = { platform: "chessCom", username: "AliceSynthetic" };
const bob = { platform: "lichessOrg", username: "BobSynthetic" };
const flush = () => new Promise((resolve) => setImmediate(resolve));

async function layar(t, awal = [alice, bob]) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let daftar = [...awal], selesaikan, gagal = false, usang = false, view, pilihan;
  const callback = [];
  const AnalyzeContext = React.createContext(null);
  const ErrorsContext = React.createContext({ errors: [[], () => {}] });
  const PanelLayar = ({ children }) => React.createElement("section", null, children);
  const Daftar = ({ daftar, onHapus, disabled }) => React.createElement("div", { "data-uji": "daftar" },
    ...daftar.map((a) => React.createElement("button", {
      key: `${a.platform}:${a.username}`, "data-uji": "kartu", disabled,
      onClick: () => onHapus(a.platform, a.username),
    }, a.username)));
  const muat = buatPemuatJsx({
    "src/components/ui/Notifikasi.jsx": { default: NotifikasiUji },
    "src/components/ui/index.js": { PanelLayar },
    "src/components/koleksi/index.js": { StatusPemulihan: () => null },
    "src/lib/i18n.jsx": { useI18n: () => ({ t: (key, nilai) => nilai?.nama ? `${key}: ${nilai.nama}` : key }) },
    "src/halaman/Akun/komponen/DaftarAkun.jsx": { default: Daftar },
    "src/halaman/Akun/komponen/PanelTarikPartai.jsx": { default: () => null },
    "src/modul/sesi/analisa.js": { AnalyzeContext },
    "src/modul/sesi/galat.js": { ErrorsContext, pushPageWarning() {} },
    "src/modul/analisis/cacheRiwayat.js": { bersihkanCacheAntiCheat: () => true },
    "src/modul/koleksi/index.js": {
      cobaBacaDaftarAkun: () => ({ berhasil: true, daftar }),
      cobaTambahKeDaftar: () => ({ status: "berhasil", daftar }),
      hapusDariDaftar: (platform, nama) => {
        daftar = daftar.filter((a) => a.platform !== platform || a.username !== nama);
        return { tersimpan: true, daftar };
      },
    },
    "src/modul/koleksi/database.js": { bacaRevisiBasis: () => 0, langgananRevisi: () => () => {}, pastikanKoleksi: async () => ({}) },
    "src/modul/koleksi/pemulihan.js": {
      bukaDBMutasi() {},
      denganJurnalPenghapusan: async (_platform, _nama, fn) => {
        await new Promise((resolve) => { selesaikan = resolve; });
        if (gagal) return null;
        if (usang) return { usang: true };
        return fn(async () => true);
      },
    },
    "src/modul/koleksi/koordinasi.js": {
      akunSedangDihapus: () => false, aktifkanKembaliAkun: () => true,
      bacaGenerasiAkun: () => ({ tersedia: true, status: "aktif" }),
      bacaHapusTertunda: () => ({ berhasil: true, daftar: [] }),
      catatHapusTertunda: () => true, denganKunciAkun: async (fn) => fn(),
      hapusCatatanTertunda: () => true, KUNCI_HAPUS_TERTUNDA: "synthetic-pending",
      mulaiPenghapusanAkun: () => () => {}, tandaiPenghapusanAkun: () => ({ selesai: () => true }),
    },
  });
  const Akun = muat("src/halaman/Akun/Akun.jsx").default;
  function Harness({ aktif = true }) {
    pilihan = React.useState(alice);
    return React.createElement(AnalyzeContext.Provider, { value: { akun: pilihan } },
      React.createElement(Akun, { aktif, onAkunDihapus: (...args) => callback.push(args) }));
  }
  await act(async () => { view = TestRenderer.create(React.createElement(Harness)); await flush(); });
  t.after(() => act(() => view.unmount()));
  return {
    view, callback,
    get pilihan() { return pilihan[0]; },
    kartu: () => view.root.findAllByProps({ "data-uji": "kartu" }),
    notifikasi: () => view.root.findByType(NotifikasiUji).props,
    status: () => view.root.findAllByProps({ role: "status" }),
    mulai: async () => { await act(async () => { void view.root.findAllByProps({ "data-uji": "kartu" })[0].props.onClick(); await flush(); }); },
    selesai: async (opsi = {}) => {
      gagal = opsi.gagal ?? false; usang = opsi.usang ?? false;
      await act(async () => { selesaikan(); await flush(); });
    },
    tick: (ms) => act(() => t.mock.timers.tick(ms)),
    render: (aktif = true) => act(() => view.update(React.createElement(Harness, { aktif }))),
  };
}

for (const daftar of [[alice, bob], [alice]]) {
  test(`hasil hapus bertahan empat detik penuh setelah kartu hilang (${daftar.length} akun awal)`, async (t) => {
    const h = await layar(t, daftar);
    await h.mulai();
    assert.equal(h.notifikasi().progres, "analisa.akun.menghapus");
    assert.equal(h.notifikasi().pesan, null);
    h.tick(1000);
    assert.equal(h.kartu().length, daftar.length);
    await h.selesai();
    assert.equal(h.kartu().length, daftar.length - 1);
    assert.deepEqual(h.pilihan, daftar.length === 1 ? { platform: "", username: "" } : bob);
    assert.equal(h.callback.length, 1);
    assert.equal(h.notifikasi().progres, null);
    assert.equal(h.notifikasi().pesan.jenis, "sukses");
    assert.equal(h.notifikasi().pesan.teks, `analisa.akun.hapusSukses: ${alice.username}`);
    h.tick(3000); // Sudah 4 detik sejak klik, baru 3 detik sejak berhasil.
    assert.equal(h.status().length, 1);
    const pesan = h.notifikasi().pesan;
    h.render();
    assert.equal(h.notifikasi().pesan, pesan, "render biasa tidak mengganti identitas hasil");
    h.tick(999);
    assert.equal(h.status().length, 1);
    h.tick(1);
    assert.equal(h.status().length, 1, "hasil masih ditampilkan selama fase keluar");
    // Portal ditiru, maka penyelesaian menggunakan watchdog, bukan event CSS.
    h.tick(500);
    assert.equal(h.status().length, 0);
    assert.equal(h.notifikasi().pesan, null);
  });
}

test("progres penghapusan lama tidak kedaluwarsa; kegagalan dan retry usang tidak mengumumkan sukses", async (t) => {
  const h = await layar(t);
  await h.mulai(); h.tick(10000);
  assert.equal(h.notifikasi().progres, "analisa.akun.menghapus");
  await h.selesai({ gagal: true });
  assert.equal(h.notifikasi().pesan, null);
  assert.equal(h.kartu().length, 2);
  assert.equal(h.callback.length, 0);
  assert.equal(h.view.root.findAllByProps({ "data-uji": "hapus-akun-gagal" }).length, 1);
  await h.mulai(); await h.selesai({ usang: true });
  assert.equal(h.notifikasi().pesan, null);
  assert.equal(h.kartu().length, 2);
  assert.equal(h.callback.length, 0);
});

test("operasi berikutnya mengganti hasil lama tanpa timer stale; panel nonaktif membersihkan hasil", async (t) => {
  const h = await layar(t);
  await h.mulai(); await h.selesai(); h.tick(3000);
  await h.mulai();
  assert.equal(h.notifikasi().pesan, null);
  h.tick(2000);
  assert.equal(h.notifikasi().progres, "analisa.akun.menghapus");
  assert.equal(h.status().length, 1);
  await h.selesai();
  assert.match(h.notifikasi().pesan.teks, /BobSynthetic/);
  h.tick(3000);
  assert.equal(h.status().length, 1);
  h.render(false);
  assert.equal(h.status().length, 0);
  assert.equal(h.notifikasi().pesan, null);
  h.tick(10000); h.render();
  assert.equal(h.status().length, 0);
});
