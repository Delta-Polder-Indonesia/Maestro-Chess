import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
const { act } = TestRenderer;
const require = createRequire(import.meta.url);

function lingkungan(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const nama = ["document", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "ResizeObserver", "matchMedia", "getComputedStyle"];
  const lama = Object.fromEntries(nama.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const anak = [], frame = new Map(), kartu = [], pengamat = [], ukuran = [];
  let nomor = 0, view;
  const akar = { appendChild: (el) => anak.push(el) };
  globalThis.document = { body: akar, createElement: () => {
    const listeners = new Map();
    return { dataset: {}, children: [], scrollTop: 0, listeners,
      addEventListener: (k, fn) => listeners.set(k, fn), removeEventListener: (k) => listeners.delete(k),
      remove() { anak.splice(anak.indexOf(this), 1); } };
  } };
  globalThis.requestAnimationFrame = (fn) => { frame.set(++nomor, fn); return nomor; };
  globalThis.cancelAnimationFrame = (id) => frame.delete(id);
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.getComputedStyle = () => ({ transform: "none" });
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback; pengamat.push(this); }
    observe() {} disconnect() { this.dilepas = true; }
  };
  globalThis.ResizeObserver = class {
    constructor(callback) { this.callback = callback; ukuran.push(this); }
    observe() {} unobserve() {} disconnect() { this.dilepas = true; }
  };
  const tujuan = [];
  const muat = buatPemuatJsx({}, {
    "react-dom": { createPortal: (isi, wadah) => { tujuan.push(wadah); return isi; } },
    "lucide-react": require("lucide-react"),
  });
  const Notifikasi = muat("src/components/ui/Notifikasi.jsx").default;
  const Sudut = muat("src/components/ui/NotifikasiSudut.jsx").default;
  const render = (isi) => act(() => {
    if (view) view.update(isi);
    else view = TestRenderer.create(isi, { createNodeMock: (el) => {
      if (el.type === "span") return { closest: () => akar };
      const listeners = new Map();
      const properties = new Map();
      const node = { style: { setProperty: (k, v) => properties.set(k, v), removeProperty: (k) => properties.delete(k), getPropertyValue: (k) => properties.get(k) }, listeners, addEventListener: (k, f) => listeners.set(k, f), removeEventListener: (k) => listeners.delete(k) };
      kartu.push(node);
      return node;
    } });
  });
  const lepas = () => act(() => { view?.unmount(); view = null; });
  t.after(() => {
    lepas();
    for (const k of nama) {
      if (lama[k]) Object.defineProperty(globalThis, k, lama[k]); else delete globalThis[k];
    }
  });
  return {
    Notifikasi, Sudut, anak, kartu, tujuan, frame, pengamat, ukuran, render, lepas,
    get view() { return view; },
    pesan: () => view.root.findAllByProps({ "data-slot": "notifikasi-sudut" }),
    tick: (ms) => act(() => t.mock.timers.tick(ms)),
    siap: () => act(() => { const callbacks = [...frame.values()]; frame.clear(); callbacks.forEach((fn) => fn()); }),
    end(el, animationName = "notifikasi-keluar", anak = false) {
      const node = kartu[0];
      act(() => el.props.onAnimationEnd({ target: anak ? {} : node, currentTarget: node, animationName }));
    },
  };
}

const isi = (Komponen, pesan, props = {}) => React.createElement(Komponen, { pesan, ...props });

test("portal tetap satu, kanan atas, scroll viewport, dan setiap kartu masuk independen tanpa frame posisi akhir", (t) => {
  const h = lingkungan(t);
  const a = { teks: "Pertama" }, b = { teks: "Kedua" }, c = { teks: "Ketiga" };
  const render = (pesan) => h.render(React.createElement(React.Fragment, null, ...pesan.map((p) => isi(h.Notifikasi, p, { key: p.teks }))));
  render([a]);
  assert.equal(h.pesan()[0].props["data-state"], "preparing");
  h.siap();
  assert.equal(h.pesan()[0].props["data-state"], "open");
  render([a, b, c]);
  assert.deepEqual(h.pesan().map((p) => p.props["data-state"]), ["open", "preparing", "preparing"]);
  h.siap();
  assert.deepEqual(h.pesan().map((p) => p.props["data-state"]), ["open", "open", "open"]);
  assert.equal(h.anak.length, 1);
  assert.ok(h.tujuan.every((node) => node === h.anak[0]));
  assert.match(h.anak[0].className, /fixed inset-0/);
  assert.match(h.anak[0].className, /items-end gap-2 overflow-y-auto overflow-x-hidden p-4 sm:p-6/);
  assert.match(h.anak[0].className, /pointer-events-none/);
  assert.doesNotMatch(h.anak[0].className, /max-w-/);
  assert.match(h.pesan()[0].props.className, /w-full max-w-\[420px\]/);
  h.lepas();
  assert.equal(h.anak.length, 0);
  assert.equal(h.pengamat[0].dilepas, true);
  assert.equal(h.ukuran[0].dilepas, true);
});

test("4 detik memulai closing; hanya animationend keluar kartu sendiri menutup DOM dan callback tepat sekali", (t) => {
  const h = lingkungan(t);
  let ditutup = 0;
  h.render(isi(h.Notifikasi, { teks: "Sukses", jenis: "sukses" }, { onTutup: () => ditutup++ }));
  h.siap();
  assert.equal(h.view.root.findAllByType("svg").length, 0, "notifikasi hanya teks tanpa ikon");
  h.tick(3999);
  assert.equal(h.pesan()[0].props["data-state"], "open");
  h.end(h.pesan()[0], "notifikasi-masuk");
  assert.equal(ditutup, 0);
  h.tick(1);
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  assert.equal(h.view.root.findByProps({ role: "status" }).findByType("span").children[0], "Sukses");
  h.end(h.pesan()[0], "notifikasi-keluar", true);
  h.end(h.pesan()[0], "notifikasi-masuk");
  assert.equal(ditutup, 0);
  const kartu = { props: h.pesan()[0].props };
  h.end(kartu);
  h.end(kartu);
  h.tick(2000);
  assert.equal(h.pesan().length, 0);
  assert.equal(ditutup, 1);
});

test("persisten tidak kedaluwarsa; tombol keyboard/native memakai closing yang sama dan langsung dinonaktifkan", (t) => {
  const h = lingkungan(t);
  let ditutup = 0;
  h.render(isi(h.Notifikasi, { teks: "Peringatan", jenis: "peringatan" }, { persisten: true, labelTutup: "Tutup peringatan", onTutup: () => ditutup++ }));
  h.siap();
  h.tick(12000);
  assert.equal(h.pesan()[0].props["data-state"], "open");
  const tombol = h.view.root.findByType("button");
  assert.equal(h.view.root.findAllByType("svg").length, 0);
  assert.deepEqual(tombol.children, ["Tutup peringatan"]);
  assert.equal(tombol.props.type, "button");
  assert.equal(tombol.props["aria-label"], "Tutup peringatan");
  assert.equal(h.view.root.findAllByProps({ role: "alert" }).length, 1);
  act(() => tombol.props.onClick());
  act(() => tombol.props.onClick());
  assert.equal(h.view.root.findByType("button").props.disabled, true);
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  assert.equal(ditutup, 0);
  h.end(h.pesan()[0]);
  assert.equal(ditutup, 1);
});

test("animationcancel menutup secara aman; fallback membersihkan jika event CSS sama sekali tidak datang", (t) => {
  const h = lingkungan(t);
  let ditutup = 0;
  h.render(isi(h.Notifikasi, { teks: "Satu" }, { onTutup: () => ditutup++ }));
  h.siap(); h.tick(4000);
  const node = h.kartu[0];
  const batal = node.listeners.get("animationcancel");
  assert.ok(batal);
  act(() => batal({ target: {}, animationName: "notifikasi-keluar" }));
  assert.equal(ditutup, 0);
  act(() => batal({ target: node, animationName: "notifikasi-keluar" }));
  assert.equal(ditutup, 1);
  h.render(isi(h.Notifikasi, { teks: "Dua" }, { onTutup: () => ditutup++ }));
  h.siap(); h.tick(4000); h.tick(499);
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  h.tick(1);
  assert.equal(h.pesan().length, 0);
  assert.equal(ditutup, 2);
  h.tick(10000);
  assert.equal(ditutup, 2);
});

test("pesan baru membatalkan timer/closing lama; render biasa tidak memperpanjang durasi", (t) => {
  const h = lingkungan(t);
  const ditutup = [];
  const a = { teks: "Lama" }, b = { teks: "Baru" };
  const render = (p) => h.render(isi(h.Notifikasi, p, { onTutup: () => ditutup.push(p.teks) }));
  render(a); h.siap(); h.tick(3000);
  render(b); h.siap(); h.tick(1000);
  assert.equal(h.pesan()[0].props["data-state"], "open");
  render(b); h.tick(3000);
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  const lama = { props: h.pesan()[0].props };
  render({ teks: "Terbaru" }); h.siap();
  h.end(lama);
  h.tick(500);
  assert.deepEqual(ditutup, []);
  assert.equal(h.pesan()[0].props["data-state"], "open");
  h.tick(3500); h.end(h.pesan()[0]);
  assert.deepEqual(ditutup, ["Terbaru"]);
});

test("progres diperbarui tanpa animasi masuk ulang, lalu hasil menjalankan timer dan exit normal", (t) => {
  const h = lingkungan(t);
  h.render(isi(h.Notifikasi, null, { progres: "1/3" })); h.siap();
  h.tick(9000);
  h.render(isi(h.Notifikasi, null, { progres: "2/3" }));
  assert.equal(h.frame.size, 0);
  assert.equal(h.pesan()[0].props["data-state"], "open");
  h.render(isi(h.Notifikasi, { teks: "Selesai" }));
  assert.equal(h.frame.size, 0);
  h.tick(4000);
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  h.end(h.pesan()[0]);
  assert.equal(h.pesan().length, 0);
});

test("unmount saat open/closing membatalkan timer, frame, listener, observer, dan callback", (t) => {
  const h = lingkungan(t);
  let ditutup = 0;
  const render = () => h.render(isi(h.Notifikasi, { teks: "Uji" }, { onTutup: () => ditutup++ }));
  render();
  assert.equal(h.frame.size, 1);
  h.lepas();
  assert.equal(h.frame.size, 0);
  h.tick(10000);
  assert.equal(ditutup, 0);
  render(); h.siap(); h.tick(4000);
  const node = h.kartu.at(-1);
  assert.equal(node.listeners.size, 1);
  h.lepas(); h.tick(10000);
  assert.equal(node.listeners.size, 0);
  assert.equal(ditutup, 0);
});

test("pergeseran stack memakai pembungkus posisi, tidak mengulang keyframes kartu; reduced motion tanpa geser", (t) => {
  const h = lingkungan(t);
  h.render(React.createElement(h.Sudut, null, "Isi")); h.siap();
  const gerak = [];
  const node = (top) => ({ offsetTop: top, animate: (frames, opsi) => {
    const efek = { cancel() { this.dibatalkan = true; } };
    gerak.push({ frames, opsi, efek }); return efek;
  } });
  const [a, b, c] = [node(16), node(86), node(156)];
  h.anak[0].children = [a, b, c]; h.pengamat[0].callback();
  h.anak[0].children = [b, c]; b.offsetTop = 16; c.offsetTop = 86; h.pengamat[0].callback();
  assert.equal(gerak.length, 2);
  assert.equal(gerak[0].frames[0].transform, "translate3d(0, 70px, 0)");
  assert.equal(gerak[0].opsi.duration, 220);
  assert.equal(h.frame.size, 0);
  globalThis.matchMedia = () => ({ matches: true });
  h.anak[0].children = [c]; c.offsetTop = 16; h.pengamat[0].callback();
  assert.equal(gerak.length, 2, "preferensi reduced tidak menambahkan pergeseran");
  assert.equal(gerak.every((g) => g.efek.dibatalkan), true);
});

test("exit mengambil opacity/transform entrance aktual sebelum data-state closing, lalu membersihkannya pada pesan baru", (t) => {
  const h = lingkungan(t);
  const a = { teks: "Segera tutup" };
  h.render(isi(h.Notifikasi, a, { persisten: true, labelTutup: "Tutup" })); h.siap();
  const pembacaan = [];
  globalThis.getComputedStyle = () => {
    pembacaan.push(h.pesan()[0].props["data-state"]);
    return { opacity: "0.45", transform: "matrix(1, 0, 0, 1, 17.6, 4.4)" };
  };
  act(() => h.view.root.findByType("button").props.onClick());
  assert.deepEqual(pembacaan, ["open"], "jangan membaca from-state exit yang sudah meloncat");
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  assert.equal(h.kartu[0].style.getPropertyValue("--notifikasi-keluar-opacity"), "0.45");
  assert.equal(h.kartu[0].style.getPropertyValue("--notifikasi-keluar-transform"), "matrix(1, 0, 0, 1, 17.6, 4.4)");
  h.render(isi(h.Notifikasi, { teks: "Baru" })); h.siap();
  assert.equal(h.kartu[0].style.getPropertyValue("--notifikasi-keluar-opacity"), undefined);
  assert.equal(h.kartu[0].style.getPropertyValue("--notifikasi-keluar-transform"), undefined);
});

test("progres menjadi kosong menyimpan teks selama exit tanpa callback tambahan; aktif false tetap langsung tersembunyi", (t) => {
  const h = lingkungan(t);
  let ditutup = 0;
  const render = (progres, aktif = true) => h.render(isi(h.Notifikasi, null, { progres, aktif, onTutup: () => ditutup++ }));
  render("Menghapus akun..."); h.siap();
  render(null);
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  assert.equal(h.view.root.findByProps({ role: "status" }).findByType("span").children[0], "Menghapus akun...");
  h.end(h.pesan()[0]);
  assert.equal(h.pesan().length, 0);
  assert.equal(ditutup, 0, "caller sudah mengosongkan progres");
  render("Berikutnya"); h.siap(); render(null); h.tick(500);
  assert.equal(h.pesan().length, 0, "fallback juga menyelesaikan exit progres");
  render("Masih berjalan"); h.siap(); render(null, false);
  assert.equal(h.pesan().length, 0, "panel nonaktif bukan exit yang ditunda");
  h.tick(10000);
  assert.equal(ditutup, 0);
});

test("hasil/pembaruan baru saat exit progres membatalkan penyelesaian lama", (t) => {
  const h = lingkungan(t);
  let ditutup = 0;
  h.render(isi(h.Notifikasi, null, { progres: "Memuat" })); h.siap();
  h.render(isi(h.Notifikasi, null));
  const lama = { props: h.pesan()[0].props };
  h.render(isi(h.Notifikasi, { teks: "Selesai" }, { onTutup: () => ditutup++ })); h.siap();
  h.end(lama); h.tick(500);
  assert.equal(h.pesan()[0].props["data-state"], "open");
  assert.equal(ditutup, 0);
  h.tick(3500); h.end(h.pesan()[0]);
  assert.equal(ditutup, 1);
});

test("FLIP mengompensasi scroll browser dan mencatat scroll pengguna tanpa pergeseran ganda", (t) => {
  const h = lingkungan(t);
  h.render(React.createElement(h.Sudut, null, "Isi")); h.siap();
  const gerak = [];
  const node = (top) => ({ offsetTop: top, animate: (frames) => {
    gerak.push(frames); return { cancel() {} };
  } });
  const [a, b, c] = [node(16), node(86), node(156)];
  const wadah = h.anak[0];
  wadah.children = [a, b, c]; wadah.scrollTop = 140; h.pengamat[0].callback();
  wadah.children = [b, c]; b.offsetTop = 16; c.offsetTop = 86; wadah.scrollTop = 70;
  h.pengamat[0].callback();
  assert.equal(gerak.length, 0, "scroll clamp sudah menjaga posisi visual, jangan tambah translasi");
  wadah.scrollTop = 0; wadah.listeners.get("scroll")();
  wadah.children = [c]; c.offsetTop = 16; h.pengamat[0].callback();
  assert.equal(gerak.length, 1);
  assert.equal(gerak[0][0].transform, "translate3d(0, 70px, 0)", "scroll pengguna bukan pergeseran layout");
  h.lepas();
  assert.equal(wadah.listeners.has("scroll"), false);
});

test("wadah eksplisit menerima portal bersama tanpa mengubah target bawaan", (t) => {
  const h = lingkungan(t);
  const target = { appendChild: (el) => h.anak.push(el) };
  h.render(isi(h.Notifikasi, { teks: "Di atas dialog" }, { wadah: target }));
  h.siap();
  assert.equal(h.anak.length, 1);
  assert.equal(h.tujuan.at(-1), h.anak[0]);
  h.lepas();
  assert.equal(h.anak.length, 0);
});

test("aksi dan tombol tutup opsional tidak mengubah timer bawaan", (t) => {
  const h = lingkungan(t);
  let aksi = 0, ditutup = 0;
  h.render(isi(h.Notifikasi, { teks: "Dihapus" }, { aksi: { label: "Batalkan", onClick: () => aksi++ }, tampilkanTutup: true, labelTutup: "Tutup", durasi: 8000, onTutup: () => ditutup++ }));
  h.siap(); h.tick(4000);
  assert.equal(h.pesan()[0].props["data-state"], "open");
  const tombol = h.view.root.findAllByType("button");
  assert.deepEqual(tombol.map((n) => n.children[0]), ["Batalkan", "Tutup"]);
  act(() => tombol[0].props.onClick());
  assert.equal(aksi, 1);
  act(() => tombol[1].props.onClick());
  assert.equal(h.pesan()[0].props["data-state"], "closing");
  h.end(h.pesan()[0]);
  assert.equal(ditutup, 1);
});

test("CSS memiliki state masuk/keluar terpisah serta reduced-motion fade 100ms tanpa transform", () => {
  const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  assert.match(css, /\[data-slot="notifikasi-sudut"\]\[data-state="open"\]\s*\{\s*animation: notifikasi-masuk 380ms/);
  assert.match(css, /\[data-slot="notifikasi-sudut"\]\[data-state="closing"\]\s*\{\s*animation: notifikasi-keluar 220ms[^}]*pointer-events: none/);
  assert.match(css, /@keyframes notifikasi-masuk\s*\{\s*from \{ opacity: 0; transform: translate3d\(32px, 8px, 0\)/);
  assert.match(css, /animation-duration: 100ms/);
  assert.match(css, /from \{ opacity: var\(--notifikasi-keluar-opacity, 1\); transform: var\(--notifikasi-keluar-transform,/);
  assert.match(css, /from \{ opacity: 0; transform: none; \}/);
  assert.doesNotMatch(css.slice(css.indexOf('@keyframes notifikasi-masuk')), /animation: none/);
});
