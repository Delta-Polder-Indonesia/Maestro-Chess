import test from "node:test";
import assert from "node:assert/strict";
import * as lama from "../src/halaman/Analisa/database/tanggalPgn.js";
import * as fasad from "../src/modul/koleksi/tanggal.js";
import * as impl from "../src/modul/koleksi/tanggalPgn.js";

test("tanggal PGN memakai implementasi tunggal dan tidak mengubah rekaman yang sudah diperbaiki", () => {
  for (const nama of Object.keys(impl)) { assert.equal(lama[nama], impl[nama]); assert.equal(fasad[nama], impl[nama]); }
  const lamaImpor = { platform: "impor", pgn: '[Date "2024.02.29"]\n1. e4 *', timestamp: 100 };
  const baru = impl.perbaikiTanggalImpor(lamaImpor);
  assert.equal(baru.tanggalPgn, "2024-02-29");
  assert.equal(baru.timestamp, Date.UTC(2024, 1, 29, 12));
  assert.equal(impl.perbaikiTanggalImpor(baru), baru);
  const lain = { platform: "chessCom", pgn: lamaImpor.pgn };
  assert.equal(impl.perbaikiTanggalImpor(lain), lain);
});
