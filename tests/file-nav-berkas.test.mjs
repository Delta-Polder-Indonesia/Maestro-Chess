import assert from "node:assert/strict";
import { test } from "node:test";

import {
  bacaPohon,
  anak,
  buatBerkas,
  buatFolder,
  hapusBerkas,
  hapusFolder,
  isiBerkas,
  jumlahPartai,
  namaSah,
  partaiDariBerkas,
  pindah,
  saring,
  ubahBerkas,
  KUNCI_POHON,
  TIPE_BERKAS,
} from "../src/modul/berkas/pohon.js";
import {
  BELUM_TERVERIFIKASI,
  TUJUAN,
  kunciBelumTerverifikasi,
  partaiSelesai,
  tujuanBuka,
} from "../src/modul/berkas/bukaAksi.js";

/*
 * Lapisan data pohon berkas layar File (folder + berkas + sidecar metadata).
 * Sidecar en-croissant (`<nama>.info`, `file.ts:38-48`) disimpan sebagai satu
 * record bersama isinya, jadi tes utama di sini membuktikan SEMANTIK-nya
 * bertahan: metadata ikut saat pindah/nama ikut saat rename, dan ISI PGN tidak
 * pernah berubah karena aksi metadata.
 */

function gudang() {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (kunci) => (data.has(kunci) ? data.get(kunci) : null),
    setItem: (kunci, nilai) => data.set(kunci, String(nilai)),
    removeItem: (kunci) => data.delete(kunci),
  };
  return data;
}

const beres = () => delete globalThis.localStorage;

const PGN_DUA = [
  '[Event "A"]\n[White "Anand"]\n[Black "Carlsen"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 1-0',
  '[Event "B"]\n[White "Nepo"]\n[Black "Ding"]\n[Date "2023.03.12"]\n\n1. d4 d5 0-1',
].join("\n\n");

test("nama berkas/folder dirapikan: spasi, tanpa isi, dan dipangkas", () => {
  assert.equal(namaSah("  dua   kata  "), "dua kata");
  assert.equal(namaSah("   "), "");
  assert.equal(namaSah("x".repeat(90)).length, 60);
  assert.equal(namaSah(null), "");
});

test("pohon kosong punya bentuk aman walau tanpa gudang", (t) => {
  beres();
  t.after(beres);
  assert.deepEqual(bacaPohon(), { folder: [], berkas: [] });
});

test("JSON rusak tidak melempar, hanya mengembalikan pohon kosong", (t) => {
  const data = gudang();
  t.after(beres);
  data.set(KUNCI_POHON, "{bukan json");
  assert.deepEqual(bacaPohon(), { folder: [], berkas: [] });
});

test("folder dan berkas dibuat; tipe tak dikenal dan nama kosong ditolak", (t) => {
  gudang();
  t.after(beres);
  const folder = buatFolder("Latihan terbuka");
  assert.equal(folder.ok, true);
  assert.equal(bacaPohon().folder.length, 1);

  assert.equal(buatFolder("   ").ok, false);
  assert.equal(buatFolder("").alasan, "wajib");
  assert.equal(buatFolder("Latihan terbuka").alasan, "kembar");
  assert.equal(buatFolder("anak", "tidak-ada").alasan, "induk");

  const berkas = buatBerkas({ nama: "Partai Maret", induk: folder.id });
  assert.equal(berkas.ok, true);
  const tersimpan = bacaPohon().berkas[0];
  assert.equal(tersimpan.induk, folder.id, "berkas menempel di foldernya");
  assert.equal(tersimpan.metadata.tipe, "lainnya", "sidecar default = other");

  assert.equal(buatBerkas({ nama: "Salah", tipe: "rahasia" }).alasan, "tipe");
  assert.equal(buatBerkas({ nama: "" }).alasan, "wajib");
  assert.equal(
    buatBerkas({ nama: "Partai Maret" }).alasan,
    undefined,
    "nama kembar hanya dilarang dalam folder yang sama",
  );
  assert.equal(
    buatBerkas({ nama: "Partai Maret", induk: folder.id }).alasan,
    "kembar",
  );
});

test("tanpa gudang, pembuatan berkas diberi kabar gagal — tidak diam-diam", (t) => {
  beres();
  t.after(beres);
  assert.equal(buatFolder("X").alasan, "gudang");
  assert.equal(buatBerkas({ nama: "X" }).alasan, "gudang");
});

test("ubah metadata = rename + tipe; isi PGN tidak pernah disentuh", (t) => {
  gudang();
  t.after(beres);
  const dibuat = buatBerkas({
    nama: "Lama",
    tipe: "partai",
    pgn: PGN_DUA,
  });
  const id = dibuat.id;
  const sebelum = bacaPohon().berkas.find((item) => item.id === id);

  const hasil = ubahBerkas(id, { nama: "Baru", tipe: "turnamen" });
  assert.equal(hasil.ok, true);
  const sesudah = bacaPohon().berkas.find((item) => item.id === id);
  assert.equal(sesudah.nama, "Baru");
  assert.equal(sesudah.metadata.tipe, "turnamen");
  assert.equal(sesudah.pgn, sebelum.pgn, "ISI PGN tidak berubah oleh rename");

  // Nama kembar / tipe salah / id tak dikenal tidak menulis apa pun.
  buatBerkas({ nama: "Tetangga" });
  assert.equal(ubahBerkas(id, { nama: "Tetangga" }).alasan, "kembar");
  assert.equal(ubahBerkas(id, { tipe: "ajaib" }).alasan, "tipe");
  assert.equal(ubahBerkas(id, { nama: "  " }).alasan, "wajib");
  assert.equal(ubahBerkas("ber:x", { nama: "Apa" }).alasan, "tidakAda");
  assert.equal(bacaPohon().berkas.find((item) => item.id === id).nama, "Baru");
});

test("pindah membawa metadata; tujuan tak sah dan lingkaran ditolak", (t) => {
  gudang();
  t.after(beres);
  const asal = buatFolder("Asal");
  const tujuan = buatFolder("Tujuan");
  const berkas = buatBerkas({
    nama: "Ikut",
    tipe: "repertoar",
    induk: asal.id,
    pgn: "1. e4 e5 *",
  });

  const hasil = pindah(berkas.id, "berkas", tujuan.id);
  assert.equal(hasil.ok, true);
  const dipindah = bacaPohon().berkas.find((item) => item.id === berkas.id);
  assert.equal(dipindah.induk, tujuan.id);
  assert.equal(dipindah.metadata.tipe, "repertoar", "sidecar ikut berpindah");

  assert.equal(pindah(berkas.id, "berkas", "khayal").alasan, "induk");
  assert.equal(pindah(tujuan.id, "folder", tujuan.id).alasan, "lingkaran");

  // Folder induk tidak boleh turun ke keturunannya sendiri.
  const anakFolder = buatFolder("Anak", tujuan.id);
  assert.equal(pindah(tujuan.id, "folder", anakFolder.id).alasan, "lingkaran");
  assert.equal(pindah(tujuan.id, "folder", null).ok, true);
});

test("hapus folder ikut membuang isinya; hapus berkas membuang rekornya", (t) => {
  gudang();
  t.after(beres);
  const folder = buatFolder("Dibuang");
  buatBerkas({ nama: "Di dalam", induk: folder.id, pgn: "1. e4 *" });
  buatFolder("Anak", folder.id);
  assert.equal(bacaPohon().berkas.length, 1);

  const hasil = hapusFolder(folder.id);
  assert.equal(hasil.ok, true);
  const pohon = bacaPohon();
  assert.deepEqual(pohon.berkas, [], "berkas dalam folder ikut terhapus");
  assert.deepEqual(pohon.folder, [], "folder anak ikut terhapus");

  const lain = buatBerkas({ nama: "Satu", pgn: "1. d4 *" });
  assert.equal(hapusBerkas(lain.id).ok, true);
  assert.equal(bacaPohon().berkas.length, 0);
  assert.equal(hapusBerkas(lain.id).alasan, "tidakAda");
  assert.equal(hapusFolder("fol:x").alasan, "tidakAda");
});

test("anak(): folder dulu lalu berkas, alfabetis, per induk", (t) => {
  gudang();
  t.after(beres);
  const a = buatFolder("beta");
  buatFolder("alpha");
  buatBerkas({ nama: "zeta" });
  buatBerkas({ nama: "alfa" });
  const disusun = anak(bacaPohon(), null);
  assert.deepEqual(
    disusun.folder.map((item) => item.nama),
    ["alpha", "beta"],
  );
  assert.deepEqual(
    disusun.berkas.map((item) => item.nama),
    ["alfa", "zeta"],
  );
  assert.deepEqual(anak(bacaPohon(), a.id).berkas, []);
});

test("saring: kueri aktif membuka semua folder dan menyimpan induk yang cocok", (t) => {
  gudang();
  t.after(beres);
  const luar = buatFolder("Turnamen");
  const dalam = buatFolder("Babak final", luar.id);
  const berkas = buatBerkas({ nama: "Final 2024", induk: dalam.id });

  const kosong = saring(bacaPohon(), "   ");
  assert.equal(kosong.bukaSemua, false);
  assert.equal(kosong.cocok.size, 0);

  const kena = saring(bacaPohon(), "final 2024");
  assert.equal(kena.bukaSemua, true, "folder terbuka saat kueri aktif");
  assert.ok(kena.cocok.has(berkas.id));
  assert.ok(kena.cocok.has(dalam.id), "induk ikut supaya jalurnya terlihat");
  assert.ok(kena.cocok.has(luar.id));

  const namaFolder = saring(bacaPohon(), "turnamen");
  assert.ok(namaFolder.cocok.has(luar.id));
  assert.ok(
    !namaFolder.cocok.has(berkas.id),
    "isi folder bernama lain tidak disusupkan (perilaku upstream)",
  );
});

test("isi berkas dipecah per partai; header dipakai untuk baris daftar", () => {
  const berkas = { id: "ber:uji", nama: "Uji", pgn: PGN_DUA, waktuBuat: 5 };
  const daftar = partaiDariBerkas(berkas);
  assert.equal(jumlahPartai(berkas), 2);
  assert.deepEqual(
    daftar.map((item) => item.id),
    ["ber:uji:0", "ber:uji:1"],
  );
  assert.equal(daftar[0].putih, "Anand");
  assert.equal(daftar[0].hasil, "1-0");
  assert.equal(daftar[1].hitam, "Ding");
  assert.equal(
    daftar[1].waktu,
    Date.parse("2023-03-12"),
    "header Date dibaca (titik diganti garis)",
  );
  assert.equal(daftar[0].pgn.includes("1. e4 e5"), true);
  assert.deepEqual(partaiDariBerkas({ id: "x", pgn: "" }), []);
  assert.equal(jumlahPartai(undefined), 0);
});

test("lancar tipe sidecar: lima tipe, kunci kamus lengkap", () => {
  assert.deepEqual(
    TIPE_BERKAS.map((tipe) => tipe.id),
    ["partai", "repertoar", "turnamen", "tekaTeki", "lainnya"],
  );
  for (const tipe of TIPE_BERKAS)
    assert.match(tipe.kunci, /^analisa\.file\.tipe[A-Z]/);
});

test("aksi buka hanya mengirim partai ke layar yang terverifikasi", () => {
  for (const tipe of TIPE_BERKAS) {
    const hasil = tujuanBuka(tipe.id);
    assert.equal(hasil.tujuan, TUJUAN.ANALISIS, `${tipe.id} -> papan analisis`);
  }
  assert.equal(
    tujuanBuka("repertoar").belumTerverifikasi,
    BELUM_TERVERIFIKASI.LATIHAN_REPERTOAR.alasan,
    "repertoar ditandai, tidak dipindah diam-diam",
  );
  assert.equal(tujuanBuka("partai").belumTerverifikasi, null);
});

test("pemetaan yang belum dikonfirmasi punya kunci kamus nyata", () => {
  // Hanya `alasan` yang diketahui yang mengembalikan kunci; tebak-tebakan
  // (termusan kunci kamus, nilai asing) mengembalikan "" supaya tooltip diam.
  assert.deepEqual(
    ["ruasBukaBelumPlayBots", "repertoar/papan", "", null].map(
      kunciBelumTerverifikasi,
    ),
    ["", "", "", ""],
    "alasan tak dikenal tidak mengarang kunci kamus",
  );
  for (const item of Object.values(BELUM_TERVERIFIKASI)) {
    assert.match(item.kunci, /^analisa\.file\./);
    assert.equal(kunciBelumTerverifikasi(item.alasan), item.kunci);
  }
  assert.equal(kunciBelumTerverifikasi(null), "");
});

test("partai selesai dibedakan dari partai berjalan", () => {
  assert.equal(partaiSelesai("1. e4 e5 2. Nf3 1-0"), true);
  assert.equal(partaiSelesai("1. e4 e5 *"), false);
  assert.equal(partaiSelesai('[Result "1/2-1/2"]\n\n1. e4 e5'), true);
  assert.equal(partaiSelesai("1. e4 e5 ½-½"), true);
  assert.equal(partaiSelesai(""), false);
});

test("isiBerkas: menulis isi, menghitung partai, tidak menyentuh nama/tipe", (t) => {
  gudang();
  t.after(beres);
  const dibuat = buatBerkas({ nama: "Kosong", tipe: "repertoar" });
  const id = dibuat.id;
  assert.equal(jumlahPartai(bacaPohon().berkas[0]), 0);

  const hasil = isiBerkas(id, PGN_DUA);
  assert.equal(hasil.ok, true);
  assert.equal(hasil.jumlah, 2, "dua blok = dua partai");
  const sesudah = bacaPohon().berkas.find((item) => item.id === id);
  assert.equal(sesudah.nama, "Kosong", "nama (rename) tidak ikut berubah");
  assert.equal(
    sesudah.metadata.tipe,
    "repertoar",
    "sidecar tidak ikut berubah",
  );
  assert.equal(jumlahPartai(sesudah), 2);

  // Mengosongkan isi boleh (berkas tetap ada, jumlah partai nol).
  assert.equal(isiBerkas(id, "   ").jumlah, 0);
  assert.equal(jumlahPartai(bacaPohon().berkas[0]), 0);
  assert.equal(isiBerkas("ber:khayal", "1. e4 *").alasan, "tidakAda");
});
