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
