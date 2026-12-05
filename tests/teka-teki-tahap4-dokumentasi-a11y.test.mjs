/**
 * Regression & contract suite Tahap 4 audit Teka-Teki:
 * - MC-TT-013: Kelengkapan atribusi & provenance `teka-teki-rating.json` di
 *   `ATTRIBUTIONS`, `/attributions` (`#teka-teki`), dan `public/data/README.md`.
 * - MC-TT-014: Sinkronisasi penuh `src/halaman/TekaTeki/README.md` dan
 *   `src/modul/tekaTeki/README.md` terhadap berkas sumber & perilaku aktual.
 * - MC-TT-015: Aksesibilitas semantik WAI-ARIA pada `LayarPraRush`,
 *   `HeaderPanel`/`PengaturanTekaTeki`, `RentangRating`, `PanelKilat`, & `TekaTeki`.
 * - MC-TT-016: Konsistensi sapaan formal ("Anda") & akurasi istilah taktik pada
 *   kamus `src/lib/terjemahan/{id,en}/tekaTeki.js`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, extname, join, resolve } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as chessJs from "chess.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { tekaTeki as kamusId } from "../src/lib/terjemahan/id/tekaTeki.js";
import { tekaTeki as kamusEn } from "../src/lib/terjemahan/en/tekaTeki.js";

const ROOT = resolve(import.meta.dirname, "..");

function buatT(kamus = kamusId) {
  return (kunci, param = {}) => {
    const potong = kunci.replace(/^tekaTeki\./, "").split(".");
    let cur = kamus;
    for (const p of potong) cur = cur?.[p];
    if (typeof cur !== "string") return kunci;
    return cur.replace(/\{(\w+)\}/g, (_, k) => String(param[k] ?? `{${k}}`));
  };
}

function kumpulkanKodeSumber(dir) {
  const hasil = [];
  for (const entri of readdirSync(dir, { withFileTypes: true })) {
    const penuh = join(dir, entri.name);
    if (entri.isDirectory()) {
      hasil.push(...kumpulkanKodeSumber(penuh));
    } else if ([".js", ".jsx"].includes(extname(entri.name))) {
      hasil.push(basename(entri.name));
    }
  }
  return hasil.sort();
}

test("MC-TT-013: ATTRIBUTIONS, /attributions, dan public/data/README.md mencantumkan teka-teki-rating.json secara akurat", () => {
  const dataRating = JSON.parse(readFileSync(join(ROOT, "public/data/teka-teki-rating.json"), "utf8"));
  const daftar = dataRating.problems ?? dataRating;
  const nilaiRating = daftar.map((s) => s.rating).filter(Number.isFinite);
  const temaUnik = new Set(daftar.flatMap((s) => String(s.tema || "").split(/\s+/).filter(Boolean)));
  assert.equal(daftar.length, 240);
  assert.equal(Math.min(...nilaiRating), 1001);
  assert.equal(Math.max(...nilaiRating), 1598);
  assert.equal(temaUnik.size, 49);

  const attributions = readFileSync(join(ROOT, "ATTRIBUTIONS"), "utf8");
  assert.ok(!attributions.includes("Puzzles (stored for a future feature, not loaded by the app yet)"));
  assert.match(attributions, /public\/data\/teka-teki-rating\.json holds 240 rated tactical puzzles/);
  assert.match(attributions, /1001–1598/);

  const halamanAtribusi = readFileSync(join(ROOT, "src/app/attributions/page.tsx"), "utf8");
  assert.match(halamanAtribusi, /id="teka-teki"/);
  assert.match(halamanAtribusi, /teka-teki-rating\.json/);
  assert.match(halamanAtribusi, /240 soal, rating 1001–1598, 49 tema/);
  assert.match(halamanAtribusi, /skakmat, rating, video, atau harian per tahun/);

  const readmeData = readFileSync(join(ROOT, "public/data/README.md"), "utf8");
  assert.match(readmeData, /\*\*Soal Rating\*\*, \*\*Kilat\*\*, \*\*Bertahan\*\*, dan \*\*Rentetan\*\*/);
  assert.match(readmeData, /ada di 240\/240 soal \(1001–1598\)/);
  assert.match(readmeData, /49 tema berbeda/);
  assert.match(readmeData, /pilihSoalHarian\(\)/);
});

test("MC-TT-014: README fitur TekaTeki & modul tekaTeki selaras dengan pohon berkas dan arsitektur aktual", () => {
  const readmeFitur = readFileSync(join(ROOT, "src/halaman/TekaTeki/README.md"), "utf8");
  const semuaBerkas = kumpulkanKodeSumber(join(ROOT, "src/halaman/TekaTeki"));

  for (const namaBerkas of semuaBerkas) {
    assert.ok(
      readmeFitur.includes(namaBerkas),
      `src/halaman/TekaTeki/README.md wajib mendokumentasikan berkas ${namaBerkas}`,
    );
  }

  // Tidak ada path usang pra-modularisasi atau bagian "Tahap 3 (rencana)".
  for (const usang of [
    "komponen/papanInteraktif.jsx",
    "logika/modeKilat.js",
    "logika/modeBertahan.js",
    "logika/modeRentetan.js",
    "logika/modeHarian.js",
    "logika/modeKesalahan.js",
    "Tahap 3** (rencana)",
  ]) {
    assert.ok(!readmeFitur.includes(usang), `README fitur masih memuat teks usang: ${usang}`);
  }
  assert.match(readmeFitur, /src\/components\/svg\/index\.js/);

  // Setiap berkas tes atau komponen SVG yang disebut pada README wajib benar-benar ada di disk.
  const pathDisebut = [
    ...(readmeFitur.match(/tests\/[\w.-]+\.mjs/g) || []),
    ...(readmeFitur.match(/src\/components\/svg\/[\w/.-]+\.(?:jsx|js)/g) || []),
  ];
  assert.ok(pathDisebut.length >= 18);
  for (const relPath of pathDisebut) {
    assert.ok(existsSync(join(ROOT, relPath)), `Path terdokumentasi wajib ada di disk: ${relPath}`);
  }

  const readmeModul = readFileSync(join(ROOT, "src/modul/tekaTeki/README.md"), "utf8");
  assert.match(readmeModul, /teka-teki-rating\.json/);
  assert.match(readmeModul, /TekaTeki\/rating\/ratingPemain\.js/);
  assert.ok(!readmeModul.includes("TekaTeki/logika/ratingPemain.js"));
  assert.ok(!readmeModul.includes("Tahap 3 (rencana)"));
});

test("MC-TT-015a: LayarPraRush memakai heading h2 (bukan duplikat h1) dan radiogroup berlabel", () => {
  const muat = buatPemuatJsx({}, { "chess.js": chessJs });
  const { default: LayarPraRush } = muat(resolve(ROOT, "src/halaman/TekaTeki/kilat/layarPraRush.jsx"));
  const t = buatT(kamusId);

  const htmlRush = renderToStaticMarkup(
    React.createElement(LayarPraRush, {
      t,
      pilihanRush: 3,
      onPilih: () => {},
      onMulai: () => {},
    }),
  );
  assert.ok(!/<h1[\s>]/.test(htmlRush), "LayarPraRush tidak boleh merender duplikat <h1>");
  assert.match(htmlRush, /<h2[^>]*>Rush Teka-teki<\/h2>/);
  assert.match(htmlRush, /role="radiogroup"[^>]*aria-labelledby="rush-mode-label"/);
  assert.match(htmlRush, /id="rush-mode-label"/);
  assert.equal((htmlRush.match(/type="radio"/g) || []).length, 3);
  assert.match(htmlRush, />Mulai Rush<\/button>/);

  const htmlBertahan = renderToStaticMarkup(
    React.createElement(LayarPraRush, {
      t,
      pilihanRush: "bertahan",
      onPilih: () => {},
      onMulai: () => {},
    }),
  );
  assert.match(htmlBertahan, />Mulai Bertahan<\/button>/);
});

test("MC-TT-015b: HeaderPanel mengaitkan aria-expanded & aria-controls, RentangRating menjepit batas ARIA, dan PanelKilat memiliki role=timer", () => {
  const muat = buatPemuatJsx({
    "src/components/ui/tooltip.jsx": { TooltipLabel: ({ children }) => children },
    [resolve(ROOT, "src/components/ui/index.js")]: {
      PilihRingkas: ({ ariaLabel }) => React.createElement("div", { "aria-label": ariaLabel }),
    },
  }, { "chess.js": chessJs });

  const { HeaderPanel } = muat(resolve(ROOT, "src/halaman/TekaTeki/komponen/komponenPanelUmum.jsx"));
  const { default: RentangRating } = muat(resolve(ROOT, "src/halaman/TekaTeki/komponen/rentangRating.jsx"));
  const { default: PanelKilat } = muat(resolve(ROOT, "src/halaman/TekaTeki/kilat/PanelKilat.jsx"));
  const t = buatT(kamusId);

  const prefs = {
    ratingMin: 1100,
    ratingMax: 1650,
    tema: "",
    progresif: false,
    sembunyiRating: false,
    lompatCepat: false,
    catatWaktu: true,
    ubah: () => {},
  };
  const sesiTiruan = {
    riwayat: [],
    bersihkanSesi: () => {},
    temaTersedia: ["fork", "pin"],
  };

  const htmlTutup = renderToStaticMarkup(
    React.createElement(HeaderPanel, {
      t,
      sesi: sesiTiruan,
      sumber: "skakmat",
      onSumber: () => {},
      prefs,
      bukaPengaturan: false,
      onTogglePengaturan: () => {},
      pilihanSumber: [{ id: "skakmat", label: "Skakmat" }],
    }),
  );
  assert.match(htmlTutup, /aria-label="Pengaturan latihan"[^>]*aria-expanded="false"/);
  assert.ok(!htmlTutup.includes("aria-controls=\"panel-pengaturan-teka-teki\""));

  const htmlBuka = renderToStaticMarkup(
    React.createElement(HeaderPanel, {
      t,
      sesi: sesiTiruan,
      sumber: "skakmat",
      onSumber: () => {},
      prefs,
      bukaPengaturan: true,
      onTogglePengaturan: () => {},
      pilihanSumber: [{ id: "skakmat", label: "Skakmat" }],
    }),
  );
  assert.match(
    htmlBuka,
    /aria-label="Pengaturan latihan"[^>]*aria-expanded="true"[^>]*aria-controls="panel-pengaturan-teka-teki"/,
  );
  assert.match(htmlBuka, /id="panel-pengaturan-teka-teki"/);

  const htmlSlider = renderToStaticMarkup(
    React.createElement(RentangRating, {
      nilaiMin: 1100,
      nilaiMax: 1650,
      onChangeMin: () => {},
      onChangeMax: () => {},
      min: 600,
      max: 2600,
      labelMin: "Rating minimum",
      labelMax: "Rating maksimum",
      labelRentang: "Rentang rating",
    }),
  );
  assert.match(
    htmlSlider,
    /aria-label="Rating minimum"[^>]*aria-valuemin="600"[^>]*aria-valuemax="1650"[^>]*aria-valuenow="1100"/,
  );
  assert.match(
    htmlSlider,
    /aria-label="Rating maksimum"[^>]*aria-valuemin="1100"[^>]*aria-valuemax="2600"[^>]*aria-valuenow="1650"/,
  );

  const htmlKilat = renderToStaticMarkup(
    React.createElement(PanelKilat, {
      t,
      sesi: {
        rush: { durasi: 3, skor: 4, strikes: 1, sisaDetik: 125, selesai: false, terbaik: 7 },
        soal: { id: "r1", pihak: "w" },
        status: "bermain",
        belumSelesai: true,
        lewatiSoal: () => {},
      },
    }),
  );
  assert.match(htmlKilat, /role="timer"[^>]*aria-label="Durasi permainan"[^>]*aria-live="off"/);

  const sumberTekaTeki = readFileSync(join(ROOT, "src/halaman/TekaTeki/TekaTeki.jsx"), "utf8");
  assert.equal((sumberTekaTeki.match(/role="status" aria-live="polite"/g) || []).length, 2);
});

test("MC-TT-016: kamus tekaTeki konsisten memakai sapaan formal 'Anda' dan deskripsi taktik akurat di Rush", () => {
  assert.equal(kamusId.rush.tagline, "Berapa banyak teka-teki taktik yang bisa Anda pecahkan?");
  assert.equal(kamusEn.rush.tagline, "How many tactical puzzles can you solve?");

  const mentahId = readFileSync(join(ROOT, "src/lib/terjemahan/id/tekaTeki.js"), "utf8");
  assert.ok(!/\bkamu\b/i.test(mentahId), "Kamus Indonesia Teka-Teki harus konsisten memakai 'Anda', bukan 'kamu'");
});
