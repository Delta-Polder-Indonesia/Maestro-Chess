// Kontrak penyimpanan Berkas di atas IndexedDB (fake-indexeddb): pembuatan,
// duplikat, ubah nama/jenis, seret dengan penjagaan, hapus rekursif, dan
// muat-pohon. Path tiap kasus dibuat unik agar berbagi satu DB proses tanpa
// saling menimpa. Perilaku diadopsi dari Files En Croissant; kode ditulis
// ulang untuk repo ini (store `entri` menggantikan pasangan .pgn + .info).
import "fake-indexeddb/auto";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import {
  ambilEntri,
  anakEntri,
  buatBerkas,
  buatFolder,
  geserEntri,
  hapusEntri,
  muatSemuaEntri,
  tutupBerkasDb,
  ubahBerkas,
} from "../src/halaman/Berkas/logika/penyimpananBerkas.js";
import { bangunPohon, cariEntri } from "../src/halaman/Berkas/logika/pohonBerkas.js";

after(async () => {
  await tutupBerkasDb();
});

const galatKode = async (janji) => {
  try {
    await janji;
    assert.fail("seharusnya melempar galat");
  } catch (e) {
    return e.kode;
  }
};

test("buatFolder & buatBerkas: bentuk path, metadata wajib, anak akar", async () => {
  const folder = await buatFolder({ nama: "Turnamen" });
  assert.equal(folder.path, "/Turnamen");
  assert.equal(folder.induk, "/");
  assert.equal(folder.jenis, "folder");

  const dalam = await buatFolder({ nama: "Babak1", induk: "/Turnamen" });
  assert.equal(dalam.path, "/Turnamen/Babak1");

  const berkas = await buatBerkas({
    nama: "Final",
    induk: "/Turnamen/Babak1",
    pgn: "[White \"A\"]\n\n1. e4 *",
    metadata: { type: "tournament", tags: ["final"] },
  });
  assert.equal(berkas.path, "/Turnamen/Babak1/Final.pgn");
  assert.equal(berkas.nama, "Final.pgn");
  assert.equal(berkas.induk, "/Turnamen/Babak1");
  assert.deepEqual(berkas.metadata, { type: "tournament", tags: ["final"] });

  const tanpaMetadata = await buatBerkas({ nama: "Polos", induk: "/" });
  assert.deepEqual(tanpaMetadata.metadata, { type: "other", tags: [] });

  const anakAkar = await anakEntri("/");
  assert.ok(anakAkar.some((e) => e.path === "/Turnamen"));
  assert.ok(anakAkar.some((e) => e.path === "/Polos.pgn"));
});

test("duplikat path & nama kosong melempar kode yang benar", async () => {
  await buatFolder({ nama: "Duplikat" });
  assert.equal(await galatKode(buatFolder({ nama: "Duplikat" })), "sudah-ada");
  await buatBerkas({ nama: "Ganda", induk: "/" });
  assert.equal(await galatKode(buatBerkas({ nama: "Ganda", induk: "/" })), "sudah-ada");
  assert.equal(await galatKode(buatFolder({ nama: "   " })), "nama-kosong");
  assert.equal(await galatKode(buatBerkas({ nama: "", induk: "/" })), "nama-kosong");
  // Folder "Duplikat" dan berkas "Duplikat.pgn" boleh sebidang nama.
  const berkasSebidang = await buatBerkas({ nama: "Duplikat", induk: "/" });
  assert.equal(berkasSebidang.path, "/Duplikat.pgn");
});

test("ubahBerkas: ganti nama (path ikut berubah) dan ganti jenis", async () => {
  await buatFolder({ nama: "Ubah" });
  await buatBerkas({ nama: "Lama", induk: "/Ubah", pgn: "*", metadata: { type: "game", tags: ["x"] } });

  const gantiJenis = await ubahBerkas({
    path: "/Ubah/Lama.pgn",
    metadata: { type: "repertoire", tags: ["x"] },
  });
  assert.equal(gantiJenis.path, "/Ubah/Lama.pgn");
  assert.equal(gantiJenis.metadata.type, "repertoire");

  const gantiNama = await ubahBerkas({ path: "/Ubah/Lama.pgn", nama: "Baru" });
  assert.equal(gantiNama.path, "/Ubah/Baru.pgn");
  assert.equal((await ambilEntri("/Ubah/Lama.pgn")), null);
  assert.equal((await ambilEntri("/Ubah/Baru.pgn")).metadata.type, "repertoire");

  // Nama sudah terpakai di folder yang sama → sudah-ada.
  await buatBerkas({ nama: "Terisi", induk: "/Ubah" });
  assert.equal(
    await galatKode(ubahBerkas({ path: "/Ubah/Baru.pgn", nama: "Terisi" })),
    "sudah-ada",
  );
  assert.equal(await galatKode(ubahBerkas({ path: "/hilang.pgn", nama: "X" })), "tidak-ada");
});

test("geserEntri: memindah folder + keturunan dan menolak langkah terlarang", async () => {
  await buatFolder({ nama: "Sumber" });
  await buatFolder({ nama: "Anak", induk: "/Sumber" });
  await buatBerkas({ nama: "Isi", induk: "/Sumber/Anak" });
  await buatFolder({ nama: "Tujuan" });

  const hasil = await geserEntri({ path: "/Sumber", indukTujuan: "/Tujuan" });
  assert.equal(hasil.pathBaru, "/Tujuan/Sumber");
  assert.equal((await ambilEntri("/Sumber")), null);
  const anakPindah = await ambilEntri("/Tujuan/Sumber/Anak");
  assert.equal(anakPindah.induk, "/Tujuan/Sumber");
  const isiPindah = await ambilEntri("/Tujuan/Sumber/Anak/Isi.pgn");
  assert.equal(isiPindah.induk, "/Tujuan/Sumber/Anak");

  // Penjagaan: diri-sendiri, ke dalam dirinya sendiri, tujuan hilang, konflik.
  assert.equal(
    await galatKode(geserEntri({ path: "/Tujuan", indukTujuan: "/Tujuan" })),
    "ke-diri-sendiri",
  );
  assert.equal(
    await galatKode(geserEntri({ path: "/Tujuan", indukTujuan: "/Tujuan/Sumber" })),
    "ke-diri-sendiri",
  );
  assert.equal(
    await galatKode(geserEntri({ path: "/Tujuan/Sumber", indukTujuan: "/Nolokasi" })),
    "tujuan-tidak-ada",
  );
  await buatFolder({ nama: "Sumber", induk: "/" });
  assert.equal(
    await galatKode(geserEntri({ path: "/Tujuan/Sumber", indukTujuan: "/" })),
    "sudah-ada",
  );
  assert.equal(
    await galatKode(geserEntri({ path: "/Nolokasi", indukTujuan: "/" })),
    "tidak-ada",
  );
});

test("hapusEntri rekursif dan penolakan entri hilang", async () => {
  await buatFolder({ nama: "Hapus" });
  await buatFolder({ nama: "Dalam", induk: "/Hapus" });
  await buatBerkas({ nama: "Korban", induk: "/Hapus/Dalam" });

  await hapusEntri("/Hapus");
  assert.equal(await ambilEntri("/Hapus"), null);
  assert.equal(await ambilEntri("/Hapus/Dalam"), null);
  assert.equal(await ambilEntri("/Hapus/Dalam/Korban.pgn"), null);
  assert.equal(await galatKode(hapusEntri("/Hapus")), "tidak-ada");
});

test("muatSemuaEntri + bangunPohon menghasilkan pohon siap pakai", async () => {
  await buatFolder({ nama: "Pohon" });
  await buatBerkas({ nama: "Akhir", induk: "/Pohon", pgn: "*" });
  const pohon = bangunPohon(await muatSemuaEntri());
  const folder = cariEntri(pohon, "/Pohon");
  assert.equal(folder.jenis, "folder");
  assert.equal(folder.entriBerkas[0].path, "/Pohon/Akhir.pgn");
  assert.deepEqual(folder.entriBerkas[0].metadata, { type: "other", tags: [] });
});
