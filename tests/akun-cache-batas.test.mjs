import test from "node:test";
import assert from "node:assert/strict";
import * as lama from "../src/halaman/Analisa/akun/antiCheatRiwayat.js";
import * as cache from "../src/modul/analisis/cacheRiwayat.js";
import * as riwayat from "../src/halaman/DeteksiEngine/logika/antiCheatRiwayat.js";

test("cache penghapusan dan riwayat deteksi berbagi fungsi dan state", () => {
  for (const nama of Object.keys(cache)) {
    assert.equal(lama[nama], cache[nama]);
    assert.equal(riwayat[nama], cache[nama]);
  }
  cache.bersihkanCacheAntiCheat();
  riwayat.simpanCachePartai("test", 8, { hasil: 1 }, "1. e4 *", "engine");
  assert.deepEqual(lama.bacaCachePartai("test", 8, "1. e4 *", "engine"), { hasil: 1 });
  lama.bersihkanCacheAntiCheat();
  assert.equal(riwayat.bacaCachePartai("test", 8, "1. e4 *", "engine"), null);
});
