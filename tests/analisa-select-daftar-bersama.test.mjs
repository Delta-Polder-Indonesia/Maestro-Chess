import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const require = createRequire(import.meta.url);
const muat = buatPemuatJsx({
  "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
}, { "lucide-react": require("lucide-react") });

test("implementasi, barrel dan adaptor SelectDaftar beridentitas sama", () => {
  const implementasi = muat("src/components/ui/SelectDaftar.jsx");
  const barrel = muat("src/components/ui/index.js");
  const adaptor = muat("src/halaman/Analisa/komponen/nav/SelectDaftar.jsx");
  assert.deepEqual(Object.keys(implementasi), ["default"]);
  assert.deepEqual(Object.keys(adaptor), ["default"]);
  assert.strictEqual(barrel.SelectDaftar, implementasi.default);
  assert.strictEqual(adaptor.default, implementasi.default);
});

test("popover kanan memakai posisi viewport, warna aplikasi, dan fokus kembali setelah memilih", async (t) => {
  const React = await import("react");
  const { default: TestRenderer } = await import("react-test-renderer");
  const { act } = TestRenderer;
  const asli = { window: globalThis.window, document: globalThis.document };
  const pendengar = new Map();
  let fokus = 0;
  globalThis.window = { innerWidth: 1400, innerHeight: 700, addEventListener: (k, f) => pendengar.set(`w:${k}`, f), removeEventListener: (k) => pendengar.delete(`w:${k}`) };
  globalThis.document = { addEventListener: (k, f) => pendengar.set(`d:${k}`, f), removeEventListener: (k) => pendengar.delete(`d:${k}`), querySelector: () => null };
  t.after(() => { for (const k of ["window", "document"]) { if (asli[k] === undefined) delete globalThis[k]; else globalThis[k] = asli[k]; } });
  const pilihan = [];
  let view;
  const Select = muat("src/components/ui/SelectDaftar.jsx").default;
  act(() => { view = TestRenderer.create(React.createElement(Select, {
    nilai: "id", labelTeks: "Bahasa", opsi: [{ nilai: "id", label: "Indonesia" }, { nilai: "en", label: "English" }],
    onPilih: (v) => pilihan.push(v), sisi: "kanan", dataUjiPemicu: "nav-bahasa",
    kelasPemicu: "text-foregroundGrey hover:bg-backgroundBoxHover outline-none", isiPemicu: "Indonesia",
  }), { createNodeMock: (el) => el.type === "button" ? { focus: () => fokus++, getBoundingClientRect: () => ({ right: 180, top: 591 }) }
    : { contains: () => false, closest: () => null, querySelector: () => ({ focus: () => fokus++ }) } }); });
  t.after(() => act(() => view.unmount()));
  const tombol = () => view.root.findByProps({ "data-uji": "nav-bahasa" });
  assert.doesNotMatch(tombol().props.className, /ring-.*Highlighted|bg-white|bg-blue/);
  act(() => tombol().props.onClick({ detail: 1 }));
  const list = view.root.findByProps({ role: "listbox" });
  assert.equal(list.props.style.position, "fixed");
  assert.equal(list.props.style.left, 188);
  assert.equal(list.props.style.top, 591);
  assert.match(list.props.className, /bg-backgroundDropdown/);
  assert.doesNotMatch(list.props.className, /bg-white|bg-blue/);
  assert.equal(tombol().props["aria-expanded"], true);
  act(() => view.root.findAllByProps({ role: "option" })[1].props.onClick());
  assert.deepEqual(pilihan, ["en"]);
  assert.equal(tombol().props["aria-expanded"], false);
  assert.equal(fokus, 1);
  assert.equal(pendengar.size, 0);
  act(() => tombol().props.onKeyDown({ key: "ArrowDown", preventDefault() {} }));
  assert.equal(tombol().props["aria-expanded"], true);
  let dicegah = false;
  act(() => pendengar.get("d:keydown")({ key: "Escape", preventDefault() { dicegah = true; } }));
  assert.equal(dicegah, true);
  assert.equal(tombol().props["aria-expanded"], false);
});
