import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const baca = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("consumer sesi dan wrapper mengambil gerak dari core, bukan adapter lama", async () => {
  for (const file of ["src/halaman/TekaTeki/logika/useSesiTekaTeki.js", "src/halaman/TekaTeki/papan/papanTekaTeki.jsx"]) {
    const sumber = await baca(file);
    assert.match(sumber, /modul\/papan\/index\.js/);
    assert.doesNotMatch(sumber, /from\s+["'][^"']*animasiBidak\.js["']/);
  }
});

test("core papan tidak mengimpor fitur atau playback suara", async () => {
  for (const file of ["index.js", "geometri.js", "panah.js", "interaksi.js", "gerak.js", "animasi.js", "langkah.js"]) {
    const sumber = await baca(`src/modul/papan/${file}`);
    assert.doesNotMatch(sumber, /(?:from\s*|import\s*\()["'][^"']*(?:halaman\/|lib\/suara)/);
  }
});
