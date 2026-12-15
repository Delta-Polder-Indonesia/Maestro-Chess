import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const dist = dirname(require.resolve("onnxruntime-web"));
const tujuan = join(root, "public/engine/maia3/ort");
mkdirSync(tujuan, { recursive: true });
for (const file of ["ort.wasm.min.js", "ort-wasm-simd.wasm", "ort-wasm.wasm"]) copyFileSync(join(dist, file), join(tujuan, file));
console.log("Runtime Maia siap di public/engine/maia3/ort");
