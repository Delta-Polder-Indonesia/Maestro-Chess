/**
 * Kompilasi CSS port open-chess (Tailwind v4) ke satu berkas statis.
 *
 * Kenapa terisolasi: aplikasi memakai Tailwind v3 (postcss + tailwind.config);
 * toolchain v4 hanya ada di scripts/maestro-css/node_modules dan dijalankan
 * dari sini lewat CLI resminya. Keluaran di-semi agar aturan global mereka
 * (html/body, ::selection, @layer base, utilitas) hanya berlaku di dalam
 * pembungkus `.maestro-app` — tidak menyentuh halaman Maestro lain.
 *
 * Dipanggil otomatis oleh `prebuild` (bersama salin:maia-ort).
 */
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// Toolchain v4 terisolasi: pasang bila belum ada (mis. clone baru di CI)
// dan jaga symlink resolusi `@import 'tailwindcss'` dari src/maestro.
const dirAlat = resolve("scripts/maestro-css");
const alat = resolve("scripts/maestro-css/node_modules/@tailwindcss/cli/dist/index.mjs");
if (!existsSync(alat)) {
  // Instal dengan cwd (bukan --prefix): sebagian npm CI mengabaikan --prefix
  // dan melaporkan "up to date" terhadap tree root sehingga CLI tak terpasang.
  execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: dirAlat, stdio: "inherit" });
}
if (!existsSync(alat)) {
  execFileSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: dirAlat, stdio: "inherit" });
}
if (!existsSync(alat) && !(existsSync(resolve("src/maestro/styles.generated.css")) && existsSync(resolve("src/maestro/pieces.generated.css")))) {
  throw new Error("Toolchain Tailwind v4 (scripts/maestro-css) gagal dipasang dan CSS hasil build tidak tersedia.");
}
const pakaiSembahan = existsSync(alat);
const tautan = resolve("src/maestro/node_modules");
// lstat, bukan existsSync: symlink ter-commit masih "ada" walau targetnya
// belum terpasang di clone baru, dan existsSync (ikut tautan) membacanya
// sebagai hilang lalu symlinkSync gagal EEXIST.
if (!lstatSync(tautan, { throwIfNoEntry: false })) {
  try {
    symlinkSync("../../scripts/maestro-css/node_modules", tautan);
  } catch (err) {
    if (err?.code !== "EEXIST") throw err;
  }
}
const cli = alat;
const input = resolve("src/maestro/styles.css");
const output = resolve("src/maestro/styles.generated.css");

if (pakaiSembahan) {
  execFileSync(process.execPath, [cli, "-i", input, "-o", output, "--minify"], { stdio: "inherit" });
} else {
  console.warn("peringatan: toolchain Tailwind v4 tak terpasang — memakai styles.generated.css yang ter-commit.");
}

let css = readFileSync(output, "utf8");

/** Pisah daftar selector pada koma tingkat-atas saja; koma di dalam `[]`/`()` ikut utuh. */
function pisahKomaAtas(selektor) {
  const hasil = [];
  let kedalaman = 0;
  let awal = 0;
  for (let k = 0; k < selektor.length; k += 1) {
    const c = selektor[k];
    if (c === "(" || c === "[" || c === "{") kedalaman += 1;
    else if (c === ")" || c === "]" || c === "}") kedalaman -= 1;
    else if (c === "," && kedalaman === 0) {
      hasil.push(selektor.slice(awal, k));
      awal = k + 1;
    }
  }
  hasil.push(selektor.slice(awal));
  return hasil;
}

/** Tambah awalan `.maestro-app ` pada tiap selector di dalam blok (rekursif). */
function scopeBlock(cssText, awalan) {
  let hasil = "";
  let i = 0;
  while (i < cssText.length) {
    const buka = cssText.indexOf("{", i);
    if (buka === -1) {
      hasil += cssText.slice(i);
      break;
    }
    const selektor = cssText.slice(i, buka).trim();
    // Cari pasangan kurung tutup seimbang untuk isi blok.
    let kedalaman = 1;
    let j = buka + 1;
    while (j < cssText.length && kedalaman > 0) {
      if (cssText[j] === "{") kedalaman += 1;
      else if (cssText[j] === "}") kedalaman -= 1;
      j += 1;
    }
    const isi = cssText.slice(buka + 1, j - 1);
    if (selektor.startsWith("@keyframes") || (selektor.startsWith("@") && !selektor.startsWith("@layer"))) {
      // Aturan lain (media, supports, keyframes): isi diproses rekursif bila blok biasa.
      hasil += `${selektor}{${selektor.startsWith("@keyframes") ? isi : scopeBlock(isi, awalan)}}`;
    } else if (selektor.startsWith("@layer")) {
      const isiLayer = scopeBlock(isi, awalan);
      hasil += `${selektor}{${isiLayer}}`;
    } else {
      const disemai = pisahKomaAtas(selektor)
        .map((s) => {
          const t = s.trim();
          if (t.startsWith(awalan)) return t;
          // Selector elemen polos (preflight `button`, `input`, …) dibungkus
          // :where() supaya spesifisitasnya persis seperti open-chess asli.
          // Awalan berkelas menaikkan sufks satu tingkat: reset preflight
          // `button{background-color:#0000}` jadi (0,1,1) dan mengalahkan
          // aturan komponen kelas tunggal di luar layer — `.vsq` papan kalah,
          // kotak terang jadi transparan (ketutup latar `--bg`).
          if (/^[a-z]/i.test(t)) return `:where(${awalan}) ${t}`;
          return `${awalan} ${t}`;
        })
        .join(",");
      hasil += `${disemai}{${scopeBlock(isi, awalan)}}`;
    }
    i = j;
  }
  return hasil;
}

if (pakaiSembahan) {
// 1) html, body, #root → pembungkus layar
css = css.replace(/html,\s*body,\s*#root\s*\{/g, ".maestro-app{");
css = css.replace(/(?<![\w.#-])body\s*\{/g, ".maestro-app{");
// 2) :root (token tema/papan/pieces) → pembungkus
css = css.replace(/:root(?![\w-])/g, ".maestro-app");
// 3) selector global polos yang tidak terbungkus layer
css = css.replace(/(::selection|:focus-visible|\*)\s*\{/g, (m, sel) => `.maestro-app ${sel}{`);
css = css.replace(/h1\[tabindex='\-1'\]:focus,\s*\[role='dialog'\]:focus\s*\{/g, ".maestro-app h1[tabindex='-1']:focus,.maestro-app [role='dialog']:focus{");
// 4) isi @layer base/utilities/components dibatasi pembungkus
for (const nama of ["base", "utilities", "components"]) {
  const penanda = `@layer ${nama}{`;
  let i = css.indexOf(penanda);
  while (i !== -1) {
    let kedalaman = 1;
    let j = i + penanda.length;
    while (j < css.length && kedalaman > 0) {
      if (css[j] === "{") kedalaman += 1;
      else if (css[j] === "}") kedalaman -= 1;
      j += 1;
    }
    const isi = scopeBlock(css.slice(i + penanda.length, j - 1), ".maestro-app");
    css = css.slice(0, i) + penanda + isi + "}" + css.slice(j);
    i = css.indexOf(penanda, i + penanda.length + isi.length);
  }
}

// 5) Bungkus @layer dibuka: plugin Tailwind v3 repositori menolak sintaks layer
//    bawaan v4, sedangkan urutan sumber (theme → base → components → utilities)
//    sudah mempertahankan hierarki cascadenya.
for (;;) {
  const i = css.indexOf("@layer ");
  if (i === -1) break;
  const buka = css.indexOf("{", i);
  if (buka === -1) break;
  const titikKoma = css.indexOf(";", i);
  if (titikKoma !== -1 && titikKoma < buka) {
    css = css.slice(0, i) + css.slice(titikKoma + 1);
    continue;
  }
  let kedalaman = 1;
  let j = buka + 1;
  while (j < css.length && kedalaman > 0) {
    if (css[j] === "{") kedalaman += 1;
    else if (css[j] === "}") kedalaman -= 1;
    j += 1;
  }
  css = css.slice(0, i) + css.slice(buka + 1, j - 1) + css.slice(j);
}

css = css.replaceAll(".maestro-app", ".maestro-app");
writeFileSync(output, css);
console.log(`CSS Maestro → ${output} (${css.length} bait, tersemat di .maestro-app)`);
} // end pakaiSembahan

// pieces.css: pemilih :root[data-pieces] ikut pembungkus (dipakai apa adanya, tanpa Tailwind)
const pieces = resolve("src/maestro/pieces.generated.css");
const pc = readFileSync(resolve("src/maestro/pieces.css"), "utf8")
  .replace(/\.cg-wrap piece\./g, ".cg-wrap :is(piece, .cg-piece).")
  .replace(/:root(?![\w-])/g, ".maestro-app")
  .replaceAll(".maestro-app", ".maestro-app");
writeFileSync(pieces, pc);
console.log(`CSS pieces → ${pieces}`);
