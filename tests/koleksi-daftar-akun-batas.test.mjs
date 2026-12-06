import test from "node:test";
import assert from "node:assert/strict";
import * as lama from "../src/halaman/Analisa/akun/daftarAkun.js";
import * as baru from "../src/modul/koleksi/daftarAkun.js";
import * as fasad from "../src/modul/koleksi/index.js";

test("daftar akun memiliki satu implementasi untuk adaptor dan fasad", () => {
  assert.deepEqual(Object.keys(lama), Object.keys(baru));
  for (const nama of Object.keys(baru)) {
    assert.equal(lama[nama], baru[nama]);
    assert.equal(fasad[nama], baru[nama]);
  }
});
