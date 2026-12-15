import test from "node:test";
import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { jedaLuncuran } from "../src/halaman/TekaTeki/logika/jedaLuncuran.js";

test("jeda melepas listener pada timeout maupun abort, termasuk sinyal sudah batal", async () => {
  const timer = new AbortController();
  await jedaLuncuran(timer, 5);
  assert.equal(getEventListeners(timer.signal, "abort").length, 0);
  const batal = new AbortController();
  const menunggu = jedaLuncuran(batal, 30_000);
  assert.equal(getEventListeners(batal.signal, "abort").length, 1);
  batal.abort();
  await menunggu;
  assert.equal(getEventListeners(batal.signal, "abort").length, 0);
  await jedaLuncuran(batal, 30_000);
  assert.equal(getEventListeners(batal.signal, "abort").length, 0);
});
