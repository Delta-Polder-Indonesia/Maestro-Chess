import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { Chess } from "chess.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

const { act } = TestRenderer;

const Instansi = [];
const Panggilan = [];
class MesinPalsu {
  constructor(opsi) {
    this.opsi = opsi;
    this.mati = false;
    Instansi.push(this);
  }
  async mulai() {
    return true;
  }
  async cari({ fen }) {
    Panggilan.push(fen);
    // Anak yang memuat giliran Hitam setelah e2e4 → info dari sudut pandang Hitam.
    // Nilai deterministik: cp 50 (Hitam lebih baik 0.5) → akar = −50.
    return { uci: "e7e5", info: { cp: 50, mate: null, kedalaman: 8, pv: ["e7e5", "g1f3"] }, daftarPv: null };
  }
  setop() {}
  tamat() {
    this.mati = true;
  }
}
const muat = buatPemuatJsx({
  "src/modul/analisis/mesin.js": {
    EngineCatur: MesinPalsu,
    ENGINE_BAKU: "stockfish-18-lite",
    cariEngine: (id) => ({ id: id ?? "stockfish-18-lite", url: `palsu:${id ?? "stockfish-18-lite"}` }),
  },
});
const {
  susunLangkah,
  nilaiAkarDariInfo,
  urutkanNilai,
  teksChip,
  evaluasiDariNilai,
  petaChip,
  pvDariAkar,
  barisUntukPanel,
  usePenilaianAnak,
} = muat("src/halaman/PapanAnalisis/logika/penilaianAnak.js");

test("susunLangkah mengembalikan semua langkah legal dengan FEN anak", () => {
  const langkah = susunLangkah(new Chess().fen());
  assert.equal(langkah.length, 20);
  const e4 = langkah.find((l) => l.uci === "e2e4");
  assert.equal(e4.san, "e4");
  assert.equal(new Chess(e4.fenAnak).get("e4").type, "p");
  assert.equal(langkah.filter((l) => l.uci.startsWith("g1")).length, 2); // Nf3, Nh3
  assert.equal(susunLangkah("bukan-fen").length, 0);
  const langkahPromosi = susunLangkah("8/4P3/8/8/8/8/8/4K2k w - - 0 1").filter((l) => l.uci.startsWith("e7e8"));
  assert.deepEqual(langkahPromosi.map((l) => l.uci).sort(), ["e7e8b", "e7e8n", "e7e8q", "e7e8r"]);
  const promosiMentari = langkahPromosi.find((l) => l.uci === "e7e8q");
  assert.equal(promosiMentari.san, "e8=Q");
});

test("nilaiAkarDariInfo membalik tanda dan memetakan mate ke sentinel", () => {
  assert.equal(nilaiAkarDariInfo({ cp: 34, mate: null }), -34); // lawan lebih baik → akar −34
  assert.equal(nilaiAkarDariInfo({ cp: -120, mate: null }), 120);
  // Anak side-to-move punya mate 3 → akar yang kalah: sentinel negatif.
  assert.equal(nilaiAkarDariInfo({ cp: null, mate: 3 }), -(10000 - 3));
  // Anak side-to-move diserang mat → akar yang menang.
  assert.equal(nilaiAkarDariInfo({ cp: null, mate: -2 }), 10000 - 2);
  assert.equal(nilaiAkarDariInfo({ cp: null, mate: 0 }), 10000);
  assert.equal(nilaiAkarDariInfo({ cp: null, mate: null }), null);
});

test("urutkanNilai menaruh baris selesai terurut nilai cp lalu baris menunggu", () => {
  const baris = [
    { san: "a", selesai: true, nilaiCp: 10 },
    { san: "b", selesai: false, nilaiCp: null },
    { san: "c", selesai: true, nilaiCp: 400 },
    { san: "d", selesai: true, nilaiCp: 150 },
  ];
  assert.deepEqual(urutkanNilai(baris).map((b) => b.san), ["c", "d", "a", "b"]);
});

test("teksChip memformat pecahan pion dan mate", () => {
  assert.equal(teksChip(25), "0.25");
  assert.equal(teksChip(-17), "-0.17");
  assert.equal(teksChip(0), "0.00");
  assert.equal(teksChip(10000 - 3), "M3");
  assert.equal(teksChip(10000), "M1");
  assert.equal(teksChip(-(10000 - 2)), "-M2");
  assert.equal(teksChip(null), "");
});

test("usePenilaianAnak mengisi semua baris langkah legal bertahap di worker kedua", async () => {
  Instansi.length = 0;
  Panggilan.length = 0;
  const nilaiRef = { current: null };
  function Harness(props) {
    nilaiRef.current = usePenilaianAnak(props);
    return null;
  }
  const awal = new Chess().fen();
  let view;
  act(() => {
    view = TestRenderer.create(
      React.createElement(Harness, { aktif: true, fen: awal, kedalaman: 8, idEngine: "stockfish-18-lite" }),
    );
  });
  // Baris langkah langsung tersedia sebelum pencarian selesai.
  assert.equal(nilaiRef.current.baris.length, 20);
  assert.equal(nilaiRef.current.baris.every((b) => !b.selesai), true);
  await act(async () => {
    await new Promise((selesai) => setTimeout(selesai, 700));
  });
  assert.equal(Instansi.length, 1); // satu worker kedua, bukan worker analisa utama
  assert.equal(Panggilan.length, 20);
  const baris = nilaiRef.current.baris;
  assert.equal(baris.every((b) => b.selesai), true);
  assert.equal(baris.every((b) => b.nilaiCp === -50), true);
  const e4 = baris.find((b) => b.uci === "e2e4");
  assert.equal(e4.balasan, "e5");
  assert.equal(e4.pvtext, "e5 Nf3");
  assert.equal(nilaiRef.current.status, "siap");
  act(() => view.unmount());
  assert.equal(Instansi[0].mati, true);
});

test("usePenilaianAnak menolak hasil basi saat posisi berganti", async () => {
  Instansi.length = 0;
  Panggilan.length = 0;
  const nilaiRef = { current: null };
  const awal = new Chess().fen();
  function Harness(props) {
    nilaiRef.current = usePenilaianAnak(props);
    return null;
  }
  let view;
  act(() => {
    view = TestRenderer.create(React.createElement(Harness, { aktif: true, fen: awal, kedalaman: 8 }));
  });
  // Berganti posisi sebelum jeda 150 ms habis — pencarian akar lama harus batal.
  const e4 = susunLangkah(awal).find((l) => l.uci === "e2e4");
  act(() => {
    view.update(React.createElement(Harness, { aktif: true, fen: e4.fenAnak, kedalaman: 8 }));
  });
  await act(async () => {
    await new Promise((selesai) => setTimeout(selesai, 700));
  });
  const langkahAnak = susunLangkah(e4.fenAnak);
  const baris = nilaiRef.current.baris;
  assert.deepEqual(baris.map((b) => b.uci), langkahAnak.map((l) => l.uci));
  assert.equal(baris.every((b) => b.selesai && b.nilaiCp === -50), true);
  // Semua pencarian yang benar-benar dikirim adalah anak dari posisi BARU (Hitam melangkah → anak giliran Putih).
  assert.equal(Panggilan.length, langkahAnak.length);
  assert.equal(Panggilan.every((f) => f.split(" ")[1] === "w"), true);
  act(() => view.unmount());
});

test("usePenilaianAnak melepas worker saat panel nonaktif dan posisi terminal", async () => {
  Instansi.length = 0;
  Panggilan.length = 0;
  const nilaiRef = { current: null };
  function Harness(props) {
    nilaiRef.current = usePenilaianAnak(props);
    return null;
  }
  const awal = new Chess().fen();
  const terminal = "7k/6Q1/6K1/8/8/8/8/8 b - - 0 1";
  let view;
  act(() => { view = TestRenderer.create(React.createElement(Harness, { aktif: true, fen: awal, kedalaman: 8 })); });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 210)); });
  assert.equal(Instansi.length, 1);
  assert.equal(Instansi[0].mati, false);
  act(() => view.update(React.createElement(Harness, { aktif: false, fen: awal, kedalaman: 8 })));
  assert.equal(Instansi[0].mati, true, "worker anak dihentikan ketika layar disembunyikan");
  act(() => view.update(React.createElement(Harness, { aktif: true, fen: awal, kedalaman: 8 })));
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 210)); });
  assert.equal(Instansi.length, 2, "worker baru dibuat saat analisis aktif kembali");
  act(() => view.update(React.createElement(Harness, { aktif: true, fen: terminal, kedalaman: 8 })));
  assert.equal(Instansi[1].mati, true, "worker dilepas jika posisi akar terminal");
  assert.equal(nilaiRef.current.baris.length, 0);
  act(() => view.unmount());
});

test("susunLangkah mendeteksi posisi anak terminal tanpa engine", () => {
  // Skakmat madani (Qxf7#) — anak skakmat dilaporkan "mat".
  const matFen = "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";
  const matLangkah = susunLangkah(matFen);
  const qxf7 = matLangkah.find((l) => l.from === "h5" && l.to === "f7");
  assert.equal(qxf7.san, "Qxf7#");
  assert.equal(qxf7.terminal, "mat");
  // Seri: Kb6 menghasilkan anak buntu (skaku tanpa skak).
  const seriFen = "k7/P7/8/1K6/8/8/8/8 w - - 0 1";
  const seriLangkah = susunLangkah(seriFen);
  const kb6 = seriLangkah.find((l) => l.uci === "b5b6");
  assert.equal(kb6.terminal, "seri");
  // Ka6 juga menghasilkan anak buntu; Kc6 tidak.
  assert.equal(seriLangkah.find((l) => l.uci === "b5a6").terminal, "seri");
  assert.equal(seriLangkah.find((l) => l.uci === "b5c6").terminal, null);
});

test("evaluasiDariNilai memetakan cp dan mate dua arah", () => {
  assert.deepEqual(evaluasiDariNilai(150), ["cp", "150"]);
  assert.deepEqual(evaluasiDariNilai(-88), ["cp", "-88"]);
  assert.deepEqual(evaluasiDariNilai(10000 - 3), ["mate", "3"]);
  assert.deepEqual(evaluasiDariNilai(10000), ["mate", "1"]);
  assert.deepEqual(evaluasiDariNilai(-(10000 - 2)), ["mate", "-2"]);
  assert.equal(evaluasiDariNilai(null), null);
});

test("petaChip hanya untuk baris selesai, promosi non-ratu dibuang, mutu vs terbaik", () => {
  const baris = [
    { uci: "e2e4", from: "e2", to: "e4", san: "e4", promosi: null, selesai: true, nilaiCp: 150 },
    { uci: "d2d4", from: "d2", to: "d4", san: "d4", promosi: null, selesai: true, nilaiCp: 20 },
    { uci: "a2a3", from: "a2", to: "a3", san: "a3", promosi: null, selesai: false, nilaiCp: null },
    { uci: "e7e8q", from: "e7", to: "e8", san: "e8=Q", promosi: "q", selesai: true, nilaiCp: -(10000 - 2) },
    { uci: "e7e8n", from: "e7", to: "e8", san: "e8=N", promosi: "n", selesai: true, nilaiCp: -500 },
  ];
  const peta = petaChip(baris);
  assert.equal(peta["e2e4"].teks, "1.50");
  assert.equal(peta["e2e4"].mutu, "ok");   // terbaik
  assert.equal(peta["d2d4"].mutu, "mi");   // selisih 130cp
  assert.equal(peta["a2a3"], undefined);   // belum selesai
  assert.equal(peta["e7e8q"].teks, "-M2");
  assert.equal(peta["e7e8q"].mutu, "bl");  // selisih jauh dari 150 (terbaik)
  assert.equal(peta["e7e8n"], undefined);  // promosi non-ratu dibuang
});

test("pvDariAkar menyisipkan langkah akar di depan PV anak", () => {
  assert.deepEqual(pvDariAkar({ uci: "e2e4", pv: ["e7e5", "g1f3"] }), ["e2e4", "e7e5", "g1f3"]);
  assert.deepEqual(pvDariAkar({ uci: "d2d4", pv: [] }), ["d2d4"]);
});

test("barisUntukPanel terurut terbaik dulu, pv relatif akar, kolom tabel terisi", () => {
  const baris = [
    { uci: "g1f3", from: "g1", to: "f3", san: "Nf3", promosi: null, selesai: false, nilaiCp: null, depth: 0, pv: [], balasan: "", pvtext: "", teks: "" },
    { uci: "e2e4", from: "e2", to: "e4", san: "e4", promosi: null, selesai: true, nilaiCp: 150, depth: 8, pv: ["e7e5", "g1f3"], balasan: "e5", pvtext: "e5 Nf3", teks: "1. e4 e5 2. Nf3" },
    { uci: "d2d4", from: "d2", to: "d4", san: "d4", promosi: null, selesai: true, nilaiCp: 40, depth: 8, pv: ["d7d5"], balasan: "d5", pvtext: "d5", teks: "1. d4 d5" },
  ];
  const panel = barisUntukPanel(baris, "w");
  assert.equal(panel.length, 3);
  assert.equal(panel[0].langkah, "e4");          // terbaik dulu
  assert.equal(panel[0].peringkat, 1);
  assert.equal(panel[0].skor, "+1.50");
  assert.deepEqual(panel[0].pv, ["e2e4", "e7e5", "g1f3"]); // relatif akar: langkah akar dulu
  assert.equal(panel[0].balasan, "e5");
  assert.equal(panel[1].langkah, "d4");
  assert.equal(panel[2].langkah, "Nf3");          // belum selesai di urutan akhir
  assert.equal(panel[2].nilaiCp, null);
  assert.equal(panel[2].skor, "");
  assert.equal(panel[2].selesai, false);
  assert.equal(panel[2].evaluasi, null);
  assert.equal(barisUntukPanel([{ ...baris[1], nilaiCp: null }], "w")[0].evaluasi, null);
});

test("hasil worker anak kedaluwarsa tidak menimpa langkah yang sama pada ply baru", async (t) => {
  const panggilan = [];
  class Mesin {
    async mulai() {}
    cari({ fen }) { return new Promise((resolve) => panggilan.push({ fen, resolve })); }
    setop() {}
    tamat() {}
  }
  const muatTerkendali = buatPemuatJsx({ "src/modul/analisis/mesin.js": { EngineCatur: Mesin, cariEngine: () => ({ url: "palsu" }) } });
  const hook = muatTerkendali("src/halaman/PapanAnalisis/logika/penilaianAnak.js").usePenilaianAnak;
  const game = new Chess(); const awal = game.fen(); game.move("e4"); game.move("e5"); const berikut = game.fen();
  const langkahAwal = susunLangkah(awal)[0].uci;
  assert.ok(susunLangkah(berikut).some((b) => b.uci === langkahAwal));
  let state; let view;
  function Probe({ fen }) { state = hook({ fen, aktif: true, kedalaman: 8, idEngine: "uji" }); return null; }
  act(() => { view = TestRenderer.create(React.createElement(Probe, { fen: awal })); });
  t.after(() => act(() => view.unmount()));
  const tunggu = () => act(async () => { await new Promise((r) => setTimeout(r, 190)); });
  await tunggu();
  assert.equal(panggilan.length, 1);
  act(() => view.update(React.createElement(Probe, { fen: berikut })));
  assert.ok(state.baris.every((b) => !b.selesai));
  await tunggu();
  assert.equal(panggilan.length, 2);
  const langkahBaru = susunLangkah(berikut).find((b) => b.fenAnak === panggilan[1].fen).uci;
  await act(async () => panggilan[1].resolve({ info: { cp: -40, kedalaman: 8, pv: [] } }));
  assert.equal(state.baris.find((b) => b.uci === langkahBaru).nilaiCp, 40);
  await act(async () => panggilan[0].resolve({ info: { cp: 900, kedalaman: 8, pv: [] } }));
  assert.equal(state.baris.find((b) => b.uci === langkahBaru).nilaiCp, 40);
  assert.equal(state.baris.filter((b) => b.selesai).length, 1);
  assert.equal(state.fenAkar, berikut);
});
