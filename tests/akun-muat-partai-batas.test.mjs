import test from "node:test";
import assert from "node:assert/strict";
import * as lama from "../src/halaman/Analisa/akun/muatPartaiAkun.js";
import * as baru from "../src/halaman/Akun/layanan/muatPartaiAkun.js";
test("layanan tarik akun dan adaptor lama memiliki implementasi tunggal", () => {
  assert.deepEqual(Object.keys(lama), Object.keys(baru));
  for (const nama of Object.keys(baru)) assert.equal(lama[nama], baru[nama]);
});
