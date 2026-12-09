import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;

// Mesin palsu: merekam instansi & pencarian, menjawab dari FEN hipotetis yang
// diminta (bukan dari kecepatan mesin) sehingga ujian deterministik.
const Instansi = [];
const Panggilan = [];
class MesinPalsu {
  constructor(opsi) {
    this.opsi = opsi;
    this.stopCount = 0;
    this.mati = false;
    Instansi.push(this);
  }
  async mulai() {
    return true;
  }
  async cari({ fen }) {
    Panggilan.push(fen);
    return { uci: "e7e5", info: { cp: 20, mate: null, kedalaman: 8 }, daftarPv: null };
  }
  setop() {
    this.stopCount += 1;
  }
  tamat() {
    this.mati = true;
  }
}
const MesinTiruan = {
  "src/modul/analisis/mesin.js": {
    EngineCatur: MesinPalsu,
    ENGINE_BAKU: "stockfish-18-lite",
    cariEngine: (id) => ({ id: id ?? "stockfish-18-lite", url: `palsu:${id ?? "stockfish-18-lite"}` }),
  },
};
const muat = buatPemuatJsx(MesinTiruan);
const {
  promosiLangkah,
  susunFenHipotetis,
  nilaiDariSudutPelangkah,
  cpPutihDariInfo,
  warnaBantuan,
  balasanLawan,
  susunBantuan,
  useBantuanSeret,
  AMBANG_BANTUAN,
} = muat("src/halaman/PapanAnalisis/logika/bantuanSeret.js");

test("promosiLangkah hanya benar untuk pion yang mencapai baris terakhir", () => {
  assert.equal(promosiLangkah("8/4P3/8/8/8/8/8/4K2k w - - 0 1", "e7", "e8"), true);
  assert.equal(promosiLangkah(new Chess().fen(), "e2", "e4"), false);
  assert.equal(promosiLangkah("bukan-fen", "e2", "e4"), false);
});

test("susunFenHipotetis memvalidasi langkah dan memakai menteri untuk promosi", () => {
  const awal = new Chess().fen();
  const sesudah = susunFenHipotetis(awal, "e2", "e4");
  assert.equal(new Chess(sesudah).get("e4").type, "p");
  assert.equal(susunFenHipotetis(awal, "e2", "e5"), null);
  assert.equal(susunFenHipotetis("bukan-fen", "e2", "e4"), null);
  const promosi = susunFenHipotetis("8/4P3/8/8/8/8/8/4K2k w - - 0 1", "e7", "e8");
  assert.equal(new Chess(promosi).get("e8").type, "q");
});

test("cpPutihDariInfo: mate jadi sentinel, cp mentah dinormalkan ke Putih", () => {
  assert.equal(cpPutihDariInfo({ cp: 34, mate: null }, "w"), 34);
  assert.equal(cpPutihDariInfo({ cp: 34, mate: null }, "b"), -34);
  assert.equal(cpPutihDariInfo({ cp: null, mate: 3 }, "w"), 10000 - 3);
  assert.equal(cpPutihDariInfo({ cp: null, mate: -3 }, "w"), -(10000 - 3));
  assert.equal(cpPutihDariInfo({ cp: null, mate: null }, "w"), null);
  assert.equal(cpPutihDariInfo({}, "w"), null);
});

test("nilaiDariSudutPelangkah menukar tanda untuk Hitam dan menjaga Putih", () => {
  assert.equal(nilaiDariSudutPelangkah(50, "w"), 50);
  assert.equal(nilaiDariSudutPelangkah(50, "b"), -50);
  assert.equal(nilaiDariSudutPelangkah(null, "w"), null);
});

test("warnaBantuan mengikuti ambang Fritz (50/150) dengan penjepitan selisih", () => {
  assert.equal(warnaBantuan(100, 100), "hijau");
  assert.equal(warnaBantuan(100, 100 - AMBANG_BANTUAN.hijau), "hijau");
  assert.equal(warnaBantuan(100, 100 - AMBANG_BANTUAN.hijau - 1), "kuning");
  assert.equal(warnaBantuan(100, 100 - AMBANG_BANTUAN.kuning), "kuning");
  assert.equal(warnaBantuan(100, 100 - AMBANG_BANTUAN.kuning - 1), "merah");
  assert.equal(warnaBantuan(100, 300), "hijau"); // dijepit di 0
  assert.equal(warnaBantuan(null, 100), "kuning");
  assert.equal(warnaBantuan(100, null), "kuning");
});

test("balasanLawan hanya menerima UCI langkah yang sah bentuknya", () => {
  assert.deepEqual(balasanLawan("e7e5"), { from: "e7", to: "e5" });
  assert.deepEqual(balasanLawan("e7e8q"), { from: "e7", to: "e8" });
  assert.equal(balasanLawan("(none)"), null);
  assert.equal(balasanLawan(""), null);
  assert.equal(balasanLawan(null), null);
});

test("susunBantuan merangkum tujuan, warna, panah lawan dan selisih", () => {
  const hasil = susunBantuan({ tujuan: "e4", nilaiKandidat: -20, nilaiTerbaik: 20, sisi: "w", uci: "e7e5", kedalaman: 8 });
  assert.equal(hasil.tujuan, "e4");
  assert.equal(hasil.warna, "hijau"); // selisih 40 ≤ 50
  assert.equal(hasil.nilai, -20);
  assert.equal(hasil.selisih, 40);
  assert.deepEqual(hasil.panah, { from: "e7", to: "e5" });
  const tanpaUci = susunBantuan({ tujuan: "e4", nilaiKandidat: -20, nilaiTerbaik: 20, sisi: "w", uci: null });
  assert.equal(tanpaUci.panah, null);
});

function buatHarness() {
  const nilaiRef = { current: null };
  function Harness(props) {
    nilaiRef.current = useBantuanSeret(props);
    return null;
  }
  return { Harness, nilaiRef };
}

test("useBantuanSeret mati bawaan: panggil tidak membuat worker maupun pencarian", async () => {
  const { Harness, nilaiRef } = buatHarness();
  let view;
  act(() => {
    view = TestRenderer.create(
      React.createElement(Harness, { aktif: false, fen: new Chess().fen(), nilaiTerbaik: 20, idEngine: "stockfish-18-lite" }),
    );
  });
  act(() => nilaiRef.current.panggil({ dari: "e2", tujuan: "e4" }));
  await act(async () => {
    await new Promise((selesai) => setTimeout(selesai, 300));
  });
  assert.equal(Instansi.length, 0);
  assert.equal(nilaiRef.current.petakBantuan, null);
  assert.equal(nilaiRef.current.panahBantuan, null);
  act(() => view.unmount());
});

test("useBantuanSeret: seret ke petak tujuan memicu pencarian kilat dan mewarnai petak", async () => {
  Instansi.length = 0;
  Panggilan.length = 0;
  const sebelum = Instansi.length;
  const { Harness, nilaiRef } = buatHarness();
  let view;
  act(() => {
    view = TestRenderer.create(
      React.createElement(Harness, { aktif: true, fen: new Chess().fen(), nilaiTerbaik: 20, idEngine: "stockfish-18-lite" }),
    );
  });
  act(() => nilaiRef.current.panggil({ dari: "e2", tujuan: "e4" }));
  assert.equal(nilaiRef.current.status, "menunggu");
  await act(async () => {
    await new Promise((selesai) => setTimeout(selesai, 400));
  });
  // Hipotetis: setelah e2e4 giliran Hitam; info cp=20 (sudut pandang Hitam) → cpPutih −20.
  assert.deepEqual(Panggilan, [susunFenHipotetis(new Chess().fen(), "e2", "e4")]);
  assert.equal(nilaiRef.current.petakBantuan?.e4, "hijau"); // selisih 40 ≤ 50
  assert.deepEqual(nilaiRef.current.panahBantuan, { from: "e7", to: "e5", warna: "merah" });
  assert.equal(nilaiRef.current.status, "siap");
  assert.equal(Instansi.length, sebelum + 1);
  // Panggilan ulang ke petak yang sama memakai cache — mesin tidak ditanya lagi.
  act(() => nilaiRef.current.panggil({ dari: "e2", tujuan: "e4" }));
  assert.equal(Panggilan.length, 1);
  act(() => nilaiRef.current.bersihkan());
  assert.equal(nilaiRef.current.petakBantuan, null);
  act(() => view.unmount());
  assert.equal(Instansi[Instansi.length - 1].mati, true);
});

test("useBantuanSeret: hasil basi dari petak lama dibuang; petak promosi dilewati", async () => {
  Instansi.length = 0;
  Panggilan.length = 0;
  const { Harness, nilaiRef } = buatHarness();
  let view;
  act(() => {
    view = TestRenderer.create(
      React.createElement(Harness, { aktif: true, fen: new Chess().fen(), nilaiTerbaik: 0, idEngine: "stockfish-18-lite" }),
    );
  });
  // Panggil dua petak berurutan sebelum jeda habis — hanya yang terakhir yang boleh ditampilkan.
  act(() => nilaiRef.current.panggil({ dari: "e2", tujuan: "e4" }));
  act(() => nilaiRef.current.panggil({ dari: "d2", tujuan: "d4" }));
  await act(async () => {
    await new Promise((selesai) => setTimeout(selesai, 400));
  });
  assert.equal(Panggilan.length, 1);
  assert.equal(nilaiRef.current.petakBantuan?.d4, "hijau");
  assert.equal(nilaiRef.current.petakBantuan?.e4, undefined);
  // Petak promosi selama seret (belum ada bidak promosi) tidak dinilai.
  act(() => view.unmount());
  view = null;
  const promosi = buatHarness();
  act(() => {
    view = TestRenderer.create(
      React.createElement(promosi.Harness, { aktif: true, fen: "8/4P3/8/8/8/8/8/4K2k w - - 0 1", nilaiTerbaik: 0, idEngine: "stockfish-18-lite" }),
    );
  });
  Instansi.length = 0;
  Panggilan.length = 0;
  act(() => promosi.nilaiRef.current.panggil({ dari: "e7", tujuan: "e8" }));
  await act(async () => {
    await new Promise((selesai) => setTimeout(selesai, 400));
  });
  assert.equal(Panggilan.length, 0);
  assert.equal(Instansi.length, 0);
  assert.equal(promosi.nilaiRef.current.petakBantuan, null);
  act(() => view.unmount());
});
