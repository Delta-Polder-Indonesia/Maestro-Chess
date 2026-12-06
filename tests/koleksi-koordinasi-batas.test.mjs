import test from "node:test";
import assert from "node:assert/strict";
import * as lama from "../src/halaman/Analisa/akun/koordinasiAkun.js";
import * as fasad from "../src/modul/koleksi/koordinasi.js";
import * as impl from "../src/modul/koleksi/koordinasiAkun.js";
import * as markerLama from "../src/halaman/Analisa/database/penandaPemulihan.js";
import * as marker from "../src/modul/koleksi/penandaPemulihan.js";

test("koordinasi dan penanda berbagi implementasi dengan adaptor lama", () => {
  assert.deepEqual(Object.keys(lama), Object.keys(impl));
  for (const nama of Object.keys(impl)) { assert.equal(lama[nama], impl[nama]); assert.equal(fasad[nama], impl[nama]); }
  assert.deepEqual(Object.keys(markerLama), Object.keys(marker));
  for (const nama of Object.keys(marker)) assert.equal(markerLama[nama], marker[nama]);
});
