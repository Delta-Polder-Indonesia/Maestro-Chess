import test from "node:test";
import assert from "node:assert/strict";
import { mulaiSeretPapan, pointerSeretCocok, perbaruiSeretPapan, akhiriSeretPapan, batalkanSeretPapan, petakKeyboard, buatIntentLangkah, daftarGridPapan } from "../src/modul/papan/index.js";

test("gesture threshold, tap ulang, gerak balik dan luar papan memakai kebijakan masing-masing", () => {
  let state = mulaiSeretPapan({ dari: "e2", x: 100, y: 100, pointerId: 3, terpilihSebelumnya: true });
  state = perbaruiSeretPapan(state, { x: 103, y: 104 });
  assert.equal(state.pindah, false, "tepat 5 piksel masih tap");
  assert.deepEqual(akhiriSeretPapan(state), { jenis: "lepas", dari: "e2", tujuan: "e2", pindah: false, klikUlang: true, batalPilihan: true });
  state = perbaruiSeretPapan(state, { x: 106, y: 100 });
  state = perbaruiSeretPapan(state, { x: 100, y: 100 });
  assert.equal(state.pindah, true, "gerak tetap tercatat ketika kembali");
  assert.equal(akhiriSeretPapan(state, { petak: "e4" }).tujuan, "e4");
  assert.equal(akhiriSeretPapan(state).tujuan, "e2", "papan langkah jatuh di luar kembali ke asal");
  assert.equal(akhiriSeretPapan(state, { editor: true }).tujuan, null, "adapter editor menerima null di luar");
  assert.equal(pointerSeretCocok(state, 3), true);
  assert.equal(pointerSeretCocok(state, 4), false);
  assert.deepEqual(batalkanSeretPapan(state), { jenis: "batal", dari: "e2", pointerId: 3 });
  assert.equal(akhiriSeretPapan(null), null);
  assert.equal(batalkanSeretPapan(null), null);
});

test("ambang inklusif Variants mempertahankan batas 6px tanpa mengubah slop bersama", () => {
  const bersama = mulaiSeretPapan({ dari: "e2", x: 100, y: 100, ambang: 6 });
  assert.equal(perbaruiSeretPapan(bersama, { x: 106, y: 100 }).pindah, false);
  const varian = mulaiSeretPapan({ dari: "e2", x: 100, y: 100, ambang: 6, ambangInklusif: true });
  assert.equal(perbaruiSeretPapan(varian, { x: 105.99, y: 100 }).pindah, false);
  assert.equal(perbaruiSeretPapan(varian, { x: 106, y: 100 }).pindah, true);
});

test("gesture report mencatat perpindahan petak dan membatalkan seleksi secara kumulatif", () => {
  let state = mulaiSeretPapan({ dari: "e2", metode: "petak" });
  assert.equal(akhiriSeretPapan(state, { petak: "e2" }).batalPilihan, false);
  state = perbaruiSeretPapan(state, { petak: "e3" });
  state = perbaruiSeretPapan(state, { petak: "e2" });
  assert.equal(akhiriSeretPapan(state, { petak: "e2" }).batalPilihan, true);
  assert.equal(akhiriSeretPapan(state, { petak: null }).batalPilihan, true);
  assert.equal(akhiriSeretPapan(state, { petak: "e4" }).batalPilihan, false);
  const ulang = mulaiSeretPapan({ dari: "e2", metode: "petak", terpilihSebelumnya: true });
  assert.equal(akhiriSeretPapan(ulang, { petak: "e2" }).batalPilihan, true);
});

test("keyboard memetakan tetangga semua petak pada dua orientasi tanpa melintasi tepi", () => {
  for (const sisi of ["w", "b"]) {
    const daftar = daftarGridPapan(sisi);
    for (const { petak, kolom, baris } of daftar) {
      for (const [key, dx, dy] of [["ArrowLeft", -1, 0], ["ArrowRight", 1, 0], ["ArrowUp", 0, -1], ["ArrowDown", 0, 1]]) {
        const harapan = daftar.find((p) => p.kolom === kolom + dx && p.baris === baris + dy)?.petak ?? null;
        assert.equal(petakKeyboard(petak, sisi, key), harapan);
      }
      assert.equal(petakKeyboard(petak, sisi, "Home", { homeEnd: true }), daftar[baris * 8].petak);
      assert.equal(petakKeyboard(petak, sisi, "End", { homeEnd: true }), daftar[baris * 8 + 7].petak);
      assert.equal(petakKeyboard(petak, sisi, "Home"), null);
    }
  }
  assert.equal(petakKeyboard("z9", "w", "ArrowLeft"), null);
});

test("intent memiliki bentuk sama tanpa mengklaim legalitas atau kebijakan editor", () => {
  assert.deepEqual(buatIntentLangkah("e2", "e4"), { from: "e2", to: "e4" });
  assert.deepEqual(buatIntentLangkah("a7", "a8", "n"), { from: "a7", to: "a8", promotion: "n" });
  assert.deepEqual(buatIntentLangkah("e2", "e5"), { from: "e2", to: "e5" });
});

test("pointer capture aman saat tersedia, hilang, atau sudah dilepas", async () => {
  const { tangkapPointer, lepasPointer } = await import("../src/modul/papan/index.js");
  const log = [];
  const el = { setPointerCapture: (id) => log.push(["capture", id]), hasPointerCapture: (id) => id === 3, releasePointerCapture: (id) => log.push(["release", id]) };
  tangkapPointer(el, 3); lepasPointer(el, 4, { hanyaJikaDitangkap: true }); lepasPointer(el, 3, { hanyaJikaDitangkap: true });
  assert.deepEqual(log, [["capture", 3], ["release", 3]]);
  assert.doesNotThrow(() => { tangkapPointer(null, 1); lepasPointer(null, 1); tangkapPointer({}, 1); lepasPointer({}, 1); });
});

test("controller memiliki gesture tunggal, listener, capture, cancel dan deduplikasi", async () => {
  const { buatControllerInteraksi, aksiPilihan } = await import("../src/modul/papan/index.js");
  const c = buatControllerInteraksi();
  const events = new Map(), log = [];
  const dok = { addEventListener: (k, v) => events.set(k, v), removeEventListener: (k, v) => { if (events.get(k) === v) events.delete(k); } };
  const el = { setPointerCapture: (id) => log.push(["capture", id]), releasePointerCapture: (id) => log.push(["release", id]) };
  assert.equal(c.mulai({ dari: "e2", pointerId: 1, x: 0, y: 0 }, el), true);
  c.pasangListeners(dok, [["pointermove", () => {}], ["pointerup", () => {}]]);
  assert.equal(c.mulai({ dari: "d2", pointerId: 2 }, el), false);
  assert.equal(c.gerak({ pointerId: 2, x: 20, y: 0 }), false);
  assert.equal(c.lepas({ pointerId: 2, petak: "e4" }), null);
  assert.equal(c.batal(2), null);
  assert.equal(events.size, 2);
  c.gerak({ pointerId: 1, x: 20, y: 0 });
  assert.equal(c.lepas({ pointerId: 1, petak: null, editor: true }).tujuan, null);
  assert.equal(events.size, 0);
  assert.deepEqual(log, [["capture", 1], ["release", 1]]);
  assert.equal(c.lepas({ pointerId: 1 }), null);
  c.tundaKlik(); assert.equal(c.ambilKlik(), true); assert.equal(c.ambilKlik(), false);
  c.tundaKlik(); c.resetKlik(); assert.equal(c.ambilKlik(), false);
  c.mulai({ dari: "a1", pointerId: 3 }, el); assert.equal(c.batal(3).jenis, "batal");
  assert.equal(c.aktif, null);
  assert.equal(aksiPilihan({ terpilih: "e2", petak: "e2" }), "batal");
  assert.equal(aksiPilihan({ terpilih: "e2", petak: "e4", tujuan: true }), "tujuan");
  assert.equal(aksiPilihan({ petak: "e2", dapatDipilih: true }), "pilih");
  assert.equal(aksiPilihan({ terpilih: "e2", petak: "a4" }), "lain");
});
