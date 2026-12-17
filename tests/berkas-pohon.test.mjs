// Kontrak logika murni Berkas: penggabungan path, pembangunan/pemangkasan
// pohon, urutan, penyaringan, dan penilaian partai. Perilaku diadopsi dari
// layar Files En Croissant (GPL-3.0) sebagai aturan main; seluruh kode
// ditulis ulang untuk repo ini. Tanpa DOM/IndexedDB — langsung node:test.
import test from "node:test";
import assert from "node:assert/strict";
import {
  adaLangkah,
  bangunPohon,
  blokPartai,
  cariEntri,
  dalamInduk,
  gabungPath,
  indukDariPath,
  jumlahPartai,
  judulPartai,
  namaDariPath,
  namaTanpaEkstensi,
  ratakanBerkas,
  saringPohon,
  urutkanAnak,
  validNamaFolder,
} from "../src/halaman/Berkas/logika/pohonBerkas.js";

const PGN_DUA = `[White "Alpha"]
[Black "Beta"]
[Event "Turnamen A"]
[Result "1-0"]

1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0

[White "Gamma"]
[Black "Delta"]
[Event "Turnamen B"]
[Result "0-1"]

1. d4 d5 0-1
`;

const PGN_HEADER = `[White "?"]
[Black "?"]
[Event "Turnamen Tanpa Nama"]
[Result "*"]

*`;

test("gabungPath, induk, dan nama selalu mengikuti kesepakatan path", () => {
  assert.equal(gabungPath("/", "a"), "/a");
  assert.equal(gabungPath("/x", "y"), "/x/y");
  assert.equal(gabungPath("/", "/bersih/"), "/bersih");
  assert.equal(indukDariPath("/a/b/c"), "/a/b");
  assert.equal(indukDariPath("/a"), "/");
  assert.equal(indukDariPath("/"), "/");
  assert.equal(namaDariPath("/a/b.pgn"), "b.pgn");
  assert.equal(namaDariPath("/"), "/");
  assert.equal(namaTanpaEkstensi("b.pgn"), "b");
  assert.equal(namaTanpaEkstensi("tanpa-ekstensi"), "tanpa-ekstensi");
  assert.equal(validNamaFolder("Turnamen"), true);
  assert.equal(validNamaFolder(" "), false);
  assert.equal(validNamaFolder("a/b"), false);
  assert.equal(dalamInduk("/a/b", "/a"), true);
  assert.equal(dalamInduk("/a", "/a"), false);
  assert.equal(dalamInduk("/x", "/"), true);
});

function entriContoh() {
  return [
    { path: "/A", nama: "A", induk: "/", jenis: "folder", lastModified: 3 },
    { path: "/A/B", nama: "B", induk: "/A", jenis: "folder", lastModified: 4 },
    {
      path: "/A/B/x.pgn",
      nama: "x.pgn",
      induk: "/A/B",
      jenis: "file",
      lastModified: 2,
      pgn: PGN_DUA,
      metadata: { type: "game", tags: ["cepat"] },
    },
    {
      path: "/akar.pgn",
      nama: "akar.pgn",
      induk: "/",
      jenis: "file",
      lastModified: 1,
      pgn: "",
      // metadata sengaja hilang — baca lama wajib dinormalisasi
    },
    {
      path: "/Yatim.pgn",
      nama: "Yatim.pgn",
      induk: "/hilang",
      jenis: "file",
      lastModified: 5,
      pgn: "",
      metadata: { type: "puzzle", tags: [] },
    },
  ];
}

test("bangunPohon menyusun induk/anak, menormalkan metadata, dan anak yatim jadi akar", () => {
  const akar = bangunPohon(entriContoh());
  assert.equal(akar.path, "/");
  // Folder dulu, lalu berkas; nama case-insensitive.
  assert.deepEqual(akar.anak.map((f) => f.path), ["/A"]);
  assert.deepEqual(
    akar.entriBerkas.map((b) => b.path).sort(),
    ["/Yatim.pgn", "/akar.pgn"].sort(),
  );
  const folderA = akar.anak[0];
  assert.equal(folderA.jenis, "folder");
  assert.deepEqual(folderA.anak.map((f) => f.path), ["/A/B"]);
  assert.equal(folderA.entriBerkas.length, 0);
  const folderB = folderA.anak[0];
  assert.equal(folderB.entriBerkas[0].path, "/A/B/x.pgn");
  // Metadata hilang → {type:"other", tags:[]}; tag lama tetap.
  const akarPgn = akar.entriBerkas.find((b) => b.path === "/akar.pgn");
  assert.deepEqual(akarPgn.metadata, { type: "other", tags: [] });
  assert.deepEqual(akar.entriBerkas.find((b) => b.path === "/Yatim.pgn").metadata, {
    type: "puzzle",
    tags: [],
  });
  assert.deepEqual(folderB.entriBerkas[0].metadata, { type: "game", tags: ["cepat"] });
});

test("urutkanAnak: folder sebelum berkas, huruf besar-kecil acak", () => {
  const folder = {
    path: "/",
    anak: [
      { path: "/zebra", nama: "zebra", jenis: "folder" },
      { path: "/Apel", nama: "Apel", jenis: "folder" },
    ],
    entriBerkas: [
      { path: "/b.pgn", nama: "b.pgn", jenis: "file" },
      { path: "/A.pgn", nama: "A.pgn", jenis: "file" },
    ],
  };
  urutkanAnak(folder);
  assert.deepEqual(folder.anak.map((f) => f.nama), ["Apel", "zebra"]);
  assert.deepEqual(folder.entriBerkas.map((b) => b.nama), ["A.pgn", "b.pgn"]);
});

test("ratakanBerkas: berurutan folder-dulu rekursif dengan tingkat", () => {
  const datar = ratakanBerkas(bangunPohon(entriContoh()));
  assert.deepEqual(
    datar.map((n) => n.path),
    ["/", "/A", "/A/B", "/A/B/x.pgn", "/akar.pgn", "/Yatim.pgn"],
  );
  assert.deepEqual(datar.map((n) => n.level), [0, 1, 2, 3, 1, 1]);
  const berkas = datar.find((n) => n.path === "/A/B/x.pgn");
  assert.equal(berkas.jenis, "file");
  assert.equal(berkas.anak, undefined);
});

test("saringPohon: kueri substring tanpa huruf besar-kecil + pangkas tipe", () => {
  const akar = bangunPohon(entriContoh());

  const kueri = saringPohon(akar, { kueri: "x" });
  assert.deepEqual(kueri.anak.map((f) => f.path), ["/A"]);
  assert.deepEqual(kueri.anak[0].anak.map((f) => f.path), ["/A/B"]);
  assert.deepEqual(kueri.anak[0].anak[0].entriBerkas.map((b) => b.path), ["/A/B/x.pgn"]);
  assert.equal(kueri.entriBerkas.length, 0);

  // Tak ada yang cocok → seluruh pohon gugur (null), panel jadi "tidak ada hasil".
  assert.equal(saringPohon(akar, { kueri: "TIDAK-ADA-ZZZ" }), null);

  // Filter tipe: berkas non-cocok dipangkas, folder tetap (paritas EC).
  const tipePuzzle = saringPohon(akar, { tipe: "puzzle" });
  assert.deepEqual(tipePuzzle.entriBerkas.map((b) => b.path), ["/Yatim.pgn"]);
  assert.equal(tipePuzzle.anak.length, 1, "folder tetap ada walau kosong");

  // Folder bertahan bila NAMANYA cocok walau anaknya dipangkas habis.
  const namaFolder = saringPohon(akar, { kueri: "B" });
  assert.equal(namaFolder.anak.length, 1, "A bertahan karena anaknya B cocok");
  const folderB = namaFolder.anak[0].anak[0];
  assert.equal(folderB.path, "/A/B");
  assert.equal(folderB.entriBerkas.length, 0, "x.pgn tidak cocok → dipangkas");
});

test("cariEntri menemukan path apa adanya dan null bila hilang", () => {
  const akar = bangunPohon(entriContoh());
  assert.equal(cariEntri(akar, "/A/B/x.pgn").path, "/A/B/x.pgn");
  assert.equal(cariEntri(akar, "/A").jenis, "folder");
  assert.equal(cariEntri(akar, "/tidak-ada"), null);
});

test("judulPartai: Putih-Hitam, fallback Event, kosong bila tak dikenal", () => {
  assert.equal(judulPartai(PGN_DUA), "Alpha - Beta");
  assert.equal(judulPartai(PGN_HEADER), "Turnamen Tanpa Nama");
  const tanpaEvent = `[White "?"]\n[Black "?"]\n\n*`;
  assert.equal(judulPartai(tanpaEvent), "");
  assert.equal(judulPartai(""), "");
});

test("jumlahPartai, blokPartai, dan adaLangkah di atas pgnRingan", () => {
  assert.equal(jumlahPartai(PGN_DUA), 2);
  assert.equal(jumlahPartai(""), 0);
  assert.ok(blokPartai(PGN_DUA, 0).includes("Alpha"));
  assert.ok(blokPartai(PGN_DUA, 1).includes("Gamma"));
  assert.equal(blokPartai(PGN_DUA, 9), "");
  assert.equal(adaLangkah(PGN_DUA), true);
  assert.equal(adaLangkah(PGN_HEADER), false);
  assert.equal(adaLangkah(""), false);
});
