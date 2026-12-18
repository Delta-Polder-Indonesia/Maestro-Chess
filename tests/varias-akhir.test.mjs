// Penafsiran akhir permainan varian (murni): fakta tujuan dari FEN +
// katalog dan pemilihan alasan dari snap pekerja — tanpa mesin.
import test from "node:test";
import assert from "node:assert/strict";
import { faktaTujuan, tentukanAkhir } from "../src/modul/variasi/akhir.js";
import { variantById } from "../src/halaman/Variants/katalog.js";

const koth = variantById("kingofthehill");
const tigacek = variantById("threecheck");
const balapan = variantById("racingkings");
const maharajah = variantById("maharajah");

function snap(ubah) {
  return {
    fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
    giliran: "w",
    ply: 0,
    langkah: [],
    sans: [],
    terakhir: null,
    skak: [],
    selesai: false,
    hasil: null,
    seri: null,
    pat: false,
    insufisien: false,
    ...ubah,
  };
}

test("permainan berjalan tidak dianggap selesai", () => {
  const akhir = tentukanAkhir(snap(), koth);
  assert.deepEqual(akhir, { selesai: false, hasil: null, alasan: null, pemenang: null });
});

test("raja tiba di penanda bukit menentukan pemenang dan alasan berkit", () => {
  const putihMenang = tentukanAkhir(
    snap({ selesai: true, hasil: "1-0", fen: "8/8/8/4K3/8/8/8/4k3 b - - 1 1" }),
    koth
  );
  assert.equal(putihMenang.alasan, "berkit");
  assert.equal(putihMenang.pemenang, "w");
  const hitamMenang = tentukanAkhir(
    snap({ selesai: true, hasil: "0-1", fen: "8/8/8/4k3/8/8/8/4K3 w - - 1 1" }),
    koth
  );
  assert.equal(hitamMenang.alasan, "berkit");
  assert.equal(hitamMenang.pemenang, "b");
});

test("tiga skak diberikan terbaca dari bidang FEN", () => {
  assert.deepEqual(faktaTujuan(tigacek, "k7/8/8/8/8/8/1Q6/K7 b - - 0+3 1 1"), {
    berkit: null,
    skakTiga: "w",
    balapan: null,
  });
  const akhir = tentukanAkhir(
    snap({ selesai: true, hasil: "1-0", fen: "k7/1Q6/8/8/8/8/8/K7 b - - 0+3 1 1" }),
    tigacek
  );
  assert.equal(akhir.alasan, "skakTiga");
  assert.equal(akhir.pemenang, "w");
  // Hitam menyusul: bidang berubah arah.
  assert.equal(faktaTujuan(tigacek, "K7/8/8/8/8/8/8/k7 w - - 3+0 0 1").skakTiga, "b");
});

test("raja mencapai baris terakhir pada racing kings", () => {
  assert.equal(faktaTujuan(balapan, "1K6/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - - 0 1").balapan, "w");
  const akhir = tentukanAkhir(
    snap({ selesai: true, hasil: "1-0", fen: "1K6/8/8/8/8/8/krbnNBRK/qrbnNBRQ b - - 0 1" }),
    balapan
  );
  assert.equal(akhir.alasan, "balapan");
});

test("skakmat dipilih saat pemenang adalah lawan sisi yang tersangkut", () => {
  const akhir = tentukanAkhir(
    snap({ selesai: true, hasil: "0-1", giliran: "w", skak: ["g1"] }),
    variantById("chess")
  );
  assert.equal(akhir.alasan, "skakmat");
  assert.equal(akhir.pemenang, "b");
});

test("kemenangan varian tanpa tujuan jatuh ke alasan varian", () => {
  const akhir = tentukanAkhir(
    snap({ selesai: true, hasil: "0-1", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNB1KBNR w KQkq - 0 1" }),
    maharajah
  );
  assert.equal(akhir.alasan, "varian");
  assert.equal(akhir.pemenang, "b");
});

test("seri klaim dan seri mesin memakai alasan masing-masing", () => {
  assert.equal(tentukanAkhir(snap({ selesai: true, hasil: "1/2-1/2", seri: "ulang" }), koth).alasan, "ulang");
  assert.equal(tentukanAkhir(snap({ selesai: true, hasil: "1/2-1/2", seri: "limapuluh" }), koth).alasan, "limapuluh");
  assert.equal(tentukanAkhir(snap({ selesai: true, hasil: "1/2-1/2", insufisien: true }), koth).alasan, "insufisien");
  assert.equal(tentukanAkhir(snap({ selesai: true, hasil: "1/2-1/2", pat: true }), koth).alasan, "pat");
  const remis = tentukanAkhir(snap({ selesai: true, hasil: "1/2-1/2" }), koth);
  assert.equal(remis.alasan, "remis");
  assert.equal(remis.pemenang, null);
});

test("fakta tujuan tidak menyalakan tujuan pada varian tanpa tujuan", () => {
  const fakta = faktaTujuan(maharajah, "rnbqkbnr/pppppppp/8/8/8/8/8/4M3 w kq - 0 1");
  assert.deepEqual(fakta, { berkit: null, skakTiga: null, balapan: null });
  assert.deepEqual(faktaTujuan(null, "8/8/8/8/8/8/8/8 w - - 0 1"), {
    berkit: null,
    skakTiga: null,
    balapan: null,
  });
});
