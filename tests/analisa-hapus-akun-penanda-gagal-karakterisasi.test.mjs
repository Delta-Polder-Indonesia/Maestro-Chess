import { NotifikasiUji } from "./bantuInteraksi.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInThisContext } from "node:vm";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import ts from "typescript";
import { indexedDB, IDBKeyRange } from "fake-indexeddb";
import { storageMemori } from "./bantuStorage.mjs";

// Data sintetis, fake IndexedDB dan lock tiruan; bukan dua tab/browser nyata.
const storage = storageMemori();
globalThis.localStorage = storage;
globalThis.window = { indexedDB, addEventListener() {}, removeEventListener() {} };
globalThis.IDBKeyRange = IDBKeyRange;
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { request: async (_name, _options, fn) => fn() } } });
const basis = await import("../src/halaman/Analisa/basisData.js");
const daftarAkun = await import("../src/halaman/Analisa/akun/daftarAkun.js");
const koordinasi = await import("../src/halaman/Analisa/akun/koordinasiAkun.js");
const migrasi = await import("../src/halaman/Analisa/database/migrasi.js");
const require = createRequire(import.meta.url);
const { act } = TestRenderer;
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise((resolve) => setImmediate(resolve)); };
const AnalyzeContext = React.createContext(null);
const kosong = () => null;
const wrapper = ({ children }) => React.createElement(React.Fragment, null, children);
const dependencies = {
  "../../components/ui/Notifikasi.jsx": { default: NotifikasiUji },
  "../../lib/i18n.jsx": { useI18n: () => ({ t: (key) => key }) },
  "../../components/ui/index.js": { PanelLayar: wrapper },
  "./komponen/DaftarAkun.jsx": { default: (props) => React.createElement("div", { "data-uji": "daftar", ...props }) },
  "./komponen/PanelTarikPartai.jsx": { default: kosong },
  "../../modul/koleksi/index.js": daftarAkun,
  "../../modul/koleksi/pemulihan.js": migrasi,
  "../../modul/koleksi/database.js": basis,
  "../../modul/sesi/analisa.js": { AnalyzeContext },
  "../../modul/sesi/galat.js": { ErrorsContext: React.createContext({ errors: [[], () => {}] }), pushPageWarning() {} },
  // Bersihkan cache ditirukan berhasil agar kegagalan terbatas pada penanda.
  "../../modul/analisis/cacheRiwayat.js": { bersihkanCacheAntiCheat: () => true },
  "../../modul/koleksi/koordinasi.js": koordinasi,
};
const file = new URL("../src/halaman/Akun/Akun.jsx", import.meta.url);
const compiled = ts.transpileModule(readFileSync(file, "utf8"), { fileName: file.pathname, compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const modul = { exports: {} };
runInThisContext(`(function(require, module, exports) {\n${compiled}\n})`)((id) => {
  if (["react", "react/jsx-runtime"].includes(id)) return require(id);
  if (id === "../../components/koleksi/index.js") return { StatusPemulihan: () => null };
    if (id in dependencies) return dependencies[id];
  throw new Error(`Unexpected dependency: ${id}`);
}, modul, modul.exports);
const Akun = modul.exports.default;

test("failed final marker keeps a durable pending journal and retry after remount finishes deletion", async (t) => {
  const alice = { platform: "chessCom", username: "AliceSynthetic" };
  const bob = { platform: "chessCom", username: "BobSynthetic" };
  const pgn = '[Event "Synthetic"]\n[White "Alice"]\n[Black "Bob"]\n\n1. e4 e5 *';
  const listKey = "maestro-analisa-daftar-akun";
  storage.setItem(listKey, JSON.stringify([alice, bob]));
  assert.equal((await basis.simpanBanyakPartai([{ id: "penanda-alice", pgn, timestamp: 1 }], alice)).tersimpan, 1);
  assert.equal((await basis.simpanBanyakPartai([{ id: "penanda-bob", pgn, timestamp: 2 }], bob)).tersimpan, 1);
  const awalGenerasi = koordinasi.bacaGenerasiAkun(alice.platform, alice.username);
  assert.equal(awalGenerasi.status, "aktif");
  const revisiAwal = basis.bacaRevisiBasis();
  const peristiwa = [];
  const berhenti = koordinasi.langgananPenghapusanAkun((status) => peristiwa.push(status));
  t.after(berhenti);
  let pilihan;
  const callback = [];
  function Harness() {
    pilihan = React.useState(alice);
    return React.createElement(AnalyzeContext.Provider, { value: { akun: pilihan } }, React.createElement(Akun, { aktif: true, onAkunDihapus: (...args) => callback.push(args) }));
  }
  let renderer;
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); await flush(); });
  const panel = () => renderer.root.findByProps({ "data-uji": "daftar" }).props;
  assert.deepEqual(panel().daftar, [alice, bob]);
  const setAsli = storage.setItem;
  let jumlahGagal = 0;
  let blokirPenanda = false;
  let cobaRollback = 0;
  storage.setItem = function (key, value) {
    if (key.startsWith("maestro-analisa-generasi-akun-")) {
      const status = JSON.parse(value).status;
      if (status === "aktif") cobaRollback++;
      if (status === "terhapus" || blokirPenanda) {
        blokirPenanda = true;
        jumlahGagal++;
        throw new DOMException("synthetic marker failure", "QuotaExceededError");
      }
    }
    return setAsli.call(this, key, value);
  };
  t.after(() => { storage.setItem = setAsli; });
  await act(async () => { await panel().onHapus(alice.platform, alice.username); await flush(); });
  assert.equal(jumlahGagal, 1);
  assert.equal(renderer.root.findByProps({ "data-uji": "hapus-akun-gagal" }).props.role, "alert");
  assert.deepEqual(panel().daftar, [alice, bob]);
  assert.deepEqual(pilihan[0], alice);
  assert.deepEqual(callback, []);
  assert.deepEqual(JSON.parse(storage.getItem(listKey)), [bob]);
  assert.equal(await basis.ambilPartai("penanda-alice"), null);
  assert.equal((await basis.ambilPartai("penanda-bob")).id, "penanda-bob");
  assert.equal((await basis.ambilSemuaKoleksi()).some((k) => k.id === "chessCom:alicesynthetic"), false);
  assert.equal(basis.bacaRevisiBasis(), revisiAwal + 1);
  const sesudah = koordinasi.bacaGenerasiAkun(alice.platform, alice.username);
  assert.equal(sesudah.status, "menghapus");
  assert.notEqual(sesudah.versi, awalGenerasi.versi);
  assert.equal(koordinasi.akunSedangDihapus(alice.platform, alice.username), true);
  assert.equal(koordinasi.aktifkanKembaliAkun(alice.platform, alice.username), false);
  assert.equal(peristiwa.includes("terhapus"), false);
  assert.deepEqual(koordinasi.bacaHapusTertunda(), { berhasil: true, daftar: [alice] });
  assert.equal(renderer.root.findByProps({ "data-uji": "hapus-akun-tertunda" }).props.role, "alert");
  assert.equal(cobaRollback, 0);
  await act(async () => { renderer.root.findByProps({ "data-uji": "hapus-akun-tertunda" }).findByType("button").props.onClick(); await flush(); });
  assert.equal(jumlahGagal, 2);
  assert.equal(cobaRollback, 0);
  assert.deepEqual(koordinasi.bacaHapusTertunda(), { berhasil: true, daftar: [alice] });
  assert.equal(koordinasi.bacaGenerasiAkun(alice.platform, alice.username).status, "menghapus");
  assert.deepEqual(callback, []);

  storage.setItem = setAsli;
  act(() => renderer.unmount());
  renderer = null;
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); await flush(); });
  assert.deepEqual(panel().daftar, [bob]);
  assert.equal(renderer.root.findAllByProps({ "data-uji": "hapus-akun-tertunda" }).length, 1);
  await act(async () => { renderer.root.findByProps({ "data-uji": "hapus-akun-tertunda" }).findByType("button").props.onClick(); await flush(); });
  assert.equal(renderer.root.findAllByProps({ "data-uji": "hapus-akun-gagal" }).length, 0);
  assert.deepEqual(JSON.parse(storage.getItem(listKey)), [bob]);
  assert.deepEqual(panel().daftar, [bob]);
  assert.deepEqual(pilihan[0], bob);
  assert.deepEqual(callback, [[alice.platform, alice.username, bob]]);
  assert.equal(koordinasi.bacaGenerasiAkun(alice.platform, alice.username).status, "terhapus");
  assert.equal(storage.getItem(koordinasi.KUNCI_HAPUS_TERTUNDA), null);
  assert.equal(await basis.ambilPartai("penanda-alice"), null);
  assert.equal((await basis.ambilPartai("penanda-bob")).id, "penanda-bob");
});

async function layarUntuk(t, akun) {
  let pilihan;
  let renderer;
  const callback = [];
  function Harness() {
    pilihan = React.useState(akun);
    return React.createElement(AnalyzeContext.Provider, { value: { akun: pilihan } }, React.createElement(Akun, { aktif: true, onAkunDihapus: (...args) => callback.push(args) }));
  }
  t.after(() => { if (renderer) act(() => renderer.unmount()); });
  await act(async () => { renderer = TestRenderer.create(React.createElement(Harness)); await flush(); });
  return { renderer: () => renderer, panel: () => renderer.root.findByProps({ "data-uji": "daftar" }).props, pilihan: () => pilihan[0], callback };
}

test("journal write failure stops deletion before touching games and list", async (t) => {
  const akun = { platform: "chessCom", username: "JournalFail" };
  const listKey = "maestro-analisa-daftar-akun";
  storage.setItem(listKey, JSON.stringify([akun]));
  assert.equal((await basis.simpanBanyakPartai([{ id: "journal-fail-game", pgn: "1. e4 *", timestamp: 1 }], akun)).tersimpan, 1);
  const layar = await layarUntuk(t, akun);
  const asli = storage.setItem;
  storage.setItem = function (key, value) {
    if (key === koordinasi.KUNCI_HAPUS_TERTUNDA) throw new DOMException("journal full", "QuotaExceededError");
    return asli.call(this, key, value);
  };
  t.after(() => { storage.setItem = asli; });
  await act(async () => { await layar.panel().onHapus(akun.platform, akun.username); await flush(); });
  assert.equal(layar.renderer().root.findByProps({ "data-uji": "hapus-akun-gagal" }).props.role, "alert");
  assert.deepEqual(JSON.parse(storage.getItem(listKey)), [akun]);
  assert.equal((await basis.ambilPartai("journal-fail-game")).id, "journal-fail-game");
  assert.equal(koordinasi.bacaGenerasiAkun(akun.platform, akun.username).status, "aktif");
  assert.equal(storage.getItem(koordinasi.KUNCI_HAPUS_TERTUNDA), null);
  storage.setItem = asli;
  await act(async () => { await layar.panel().onHapus(akun.platform, akun.username); await flush(); });
  assert.equal(await basis.ambilPartai("journal-fail-game"), null);
  assert.deepEqual(JSON.parse(storage.getItem(listKey)), []);
});

test("failed journal removal keeps deletion pending and prevents reactivation until retry", async (t) => {
  const akun = { platform: "chessCom", username: "CleanupFail" };
  const listKey = "maestro-analisa-daftar-akun";
  storage.setItem(listKey, JSON.stringify([akun]));
  assert.equal((await basis.simpanBanyakPartai([{ id: "cleanup-fail-game", pgn: "1. d4 *", timestamp: 1 }], akun)).tersimpan, 1);
  const layar = await layarUntuk(t, akun);
  const asli = storage.removeItem;
  storage.removeItem = function (key) {
    if (key === koordinasi.KUNCI_HAPUS_TERTUNDA) throw new DOMException("cleanup blocked", "SecurityError");
    return asli.call(this, key);
  };
  t.after(() => { storage.removeItem = asli; });
  await act(async () => { await layar.panel().onHapus(akun.platform, akun.username); await flush(); });
  assert.equal(await basis.ambilPartai("cleanup-fail-game"), null);
  assert.deepEqual(JSON.parse(storage.getItem(listKey)), []);
  assert.equal(koordinasi.bacaGenerasiAkun(akun.platform, akun.username).status, "terhapus");
  assert.equal(koordinasi.aktifkanKembaliAkun(akun.platform, akun.username), false);
  assert.equal(layar.renderer().root.findAllByProps({ "data-uji": "hapus-akun-tertunda" }).length, 1);
  assert.deepEqual(layar.callback, []);
  storage.removeItem = asli;
  await act(async () => { layar.renderer().root.findByProps({ "data-uji": "hapus-akun-tertunda" }).findByType("button").props.onClick(); await flush(); });
  assert.equal(storage.getItem(koordinasi.KUNCI_HAPUS_TERTUNDA), null);
  assert.equal(layar.renderer().root.findAllByProps({ "data-uji": "hapus-akun-tertunda" }).length, 0);
  assert.equal(layar.callback.length, 1);
  assert.equal(koordinasi.aktifkanKembaliAkun(akun.platform, akun.username), true);
});

test("stale retry does not delete a newly re-added account after another tab completed the journal", async (t) => {
  const akun = { platform: "chessCom", username: "StaleRetry" };
  storage.setItem("maestro-analisa-daftar-akun", JSON.stringify([akun]));
  assert.equal((await basis.simpanBanyakPartai([{ id: "stale-retry-game", pgn: "1. e4 *", timestamp: 1 }], akun)).tersimpan, 1);
  assert.equal(koordinasi.catatHapusTertunda(akun.platform, akun.username), true);
  const layar = await layarUntuk(t, akun);
  const tombol = layar.renderer().root.findByProps({ "data-uji": "hapus-akun-tertunda" }).findByType("button");
  // Simulasi perubahan tab lain tanpa mengirim event ke layar ini.
  storage.removeItem(koordinasi.KUNCI_HAPUS_TERTUNDA);
  await act(async () => { tombol.props.onClick(); await flush(); });
  assert.equal((await basis.ambilPartai("stale-retry-game")).id, "stale-retry-game");
  assert.deepEqual(JSON.parse(storage.getItem("maestro-analisa-daftar-akun")), [akun]);
  assert.deepEqual(layar.callback, []);
  assert.equal(layar.renderer().root.findAllByProps({ "data-uji": "hapus-akun-tertunda" }).length, 0);
});

test("unreadable journal is not overwritten and blocks unsafe account operations", async (t) => {
  const key = koordinasi.KUNCI_HAPUS_TERTUNDA;
  storage.setItem(key, "{broken");
  t.after(() => storage.removeItem(key));
  assert.equal(koordinasi.bacaHapusTertunda().berhasil, false);
  assert.equal(koordinasi.catatHapusTertunda("chessCom", "Corrupt"), false);
  assert.equal(koordinasi.hapusCatatanTertunda("chessCom", "Corrupt"), false);
  assert.equal(koordinasi.aktifkanKembaliAkun("chessCom", "Corrupt"), false);
  const operasi = koordinasi.daftarkanOperasiAkun("chessCom", "Corrupt");
  assert.equal(operasi.signal.aborted, true);
  operasi.selesai();
  assert.equal(storage.getItem(key), "{broken");
});

test("journal retry clears only the deleting account from a held snapshot after a failed cleanup", { timeout: 5000 }, async (t) => {
  const alice = { platform: "chessCom", username: "HeldJournal" };
  const bob = { platform: "chessCom", username: "HeldOther" };
  const aliceId = "chessCom:heldjournal";
  const bobId = "chessCom:heldother";
  const key = "maestro-analisa-db-snapshot-v2";
  const game = (id, koleksiId, username) => ({ id, koleksiId, platform: "chessCom", username, timestamp: 1, disimpanPada: 1, pgn: "1. e4 *" });
  const snapshot = { koleksi: [{ id: aliceId, ...alice }, { id: bobId, ...bob }], partai: [game("held-journal-game", aliceId, alice.username), game("held-other-game", bobId, bob.username)] };
  const navigatorLama = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let antrean = Promise.resolve();
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { locks: { request(_name, _options, fn) {
    const hasil = antrean.then(fn);
    antrean = hasil.catch(() => {});
    return hasil;
  } } } });
  t.after(() => Object.defineProperty(globalThis, "navigator", navigatorLama));
  storage.setItem("maestro-analisa-daftar-akun", JSON.stringify([alice, bob]));
  assert.equal(koordinasi.catatHapusTertunda(alice.platform, alice.username), true);
  assert.ok(koordinasi.tandaiPenghapusanAkun(alice.platform, alice.username));
  storage.setItem(key, JSON.stringify(snapshot));
  const layar = await layarUntuk(t, alice);
  assert.equal(koordinasi.bacaGenerasiAkun(alice.platform, alice.username).status, "menghapus");
  assert.deepEqual(JSON.parse(storage.getItem(key)), snapshot);

  const setAsli = storage.setItem;
  let penolakan = 0;
  let setelahPembersihan;
  storage.setItem = function (k, value) {
    if (k === key) { penolakan++; throw new DOMException("synthetic snapshot write failure", "QuotaExceededError"); }
    return setAsli.call(this, k, value);
  };
  t.after(() => { storage.setItem = setAsli; });
  await act(async () => { layar.renderer().root.findByProps({ "data-uji": "hapus-akun-tertunda" }).findByType("button").props.onClick(); for (let i = 0; i < 20 && !penolakan; i++) await flush(); });
  assert.ok(penolakan > 0);
  assert.deepEqual(JSON.parse(storage.getItem(key)), snapshot);
  assert.deepEqual(koordinasi.bacaHapusTertunda().daftar, [alice]);
  assert.equal(koordinasi.bacaGenerasiAkun(alice.platform, alice.username).status, "menghapus");
  assert.equal(layar.renderer().root.findByProps({ "data-uji": "hapus-akun-gagal" }).props.role, "alert");

  storage.setItem = function (k, value) {
    if (k === key) setelahPembersihan = JSON.parse(value);
    return setAsli.call(this, k, value);
  };
  await act(async () => { layar.renderer().root.findByProps({ "data-uji": "hapus-akun-tertunda" }).findByType("button").props.onClick(); for (let i = 0; i < 20 && koordinasi.bacaHapusTertunda().daftar.length; i++) await flush(); });
  assert.deepEqual(setelahPembersihan, { koleksi: [snapshot.koleksi[1]], partai: [snapshot.partai[1]] });
  assert.deepEqual(koordinasi.bacaHapusTertunda(), { berhasil: true, daftar: [] });
  assert.equal(koordinasi.bacaGenerasiAkun(alice.platform, alice.username).status, "terhapus");
  assert.deepEqual(JSON.parse(storage.getItem("maestro-analisa-daftar-akun")), [bob]);
  assert.equal(await basis.ambilPartai("held-journal-game"), null);
  assert.equal((await basis.ambilPartai("held-other-game")).id, "held-other-game");
});

test("adding an account cannot reactivate it while snapshot cleanup remains pending", async (t) => {
  const aktif = { platform: "chessCom", username: "AddGuardActive" };
  const lama = { platform: "chessCom", username: "AddGuardDeleted" };
  storage.setItem("maestro-analisa-daftar-akun", JSON.stringify([aktif]));
  const penanda = koordinasi.tandaiPenghapusanAkun(lama.platform, lama.username);
  assert.ok(penanda);
  assert.equal(penanda.selesai(true), true);
  const layar = await layarUntuk(t, aktif);
  const key = "maestro-analisa-db-snapshot-v2";
  const id = "chessCom:addguardactive";
  storage.setItem(key, JSON.stringify({ koleksi: [{ id }], partai: [{ id: "add-guard-game", koleksiId: id, platform: aktif.platform, username: aktif.username, pgn: "1. e4 *", timestamp: 1 }] }));
  const asli = storage.removeItem;
  storage.removeItem = function (k) { if (k === key) throw new DOMException("blocked", "SecurityError"); return asli.call(this, k); };
  t.after(() => { storage.removeItem = asli; });
  await act(async () => { await migrasi.bukaDB(); await flush(); });
  assert.equal(migrasi.statusPemulihan(), "tertunda");
  await act(async () => { assert.equal(await layar.panel().onTambah(lama.platform, lama.username), false); await flush(); });
  assert.equal(koordinasi.bacaGenerasiAkun(lama.platform, lama.username).status, "terhapus");
  assert.deepEqual(JSON.parse(storage.getItem("maestro-analisa-daftar-akun")), [aktif]);
  storage.removeItem = asli;
  await act(async () => { assert.equal(await migrasi.cobaPemulihan(), "siap"); await flush(); });
  await act(async () => { assert.equal(await layar.panel().onTambah(lama.platform, lama.username), true); await flush(); });
  assert.equal(koordinasi.bacaGenerasiAkun(lama.platform, lama.username).status, "aktif");
});
