import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import TestRenderer from "react-test-renderer";
import { TAMPILAN_ANALISA } from "../src/modul/sesi/analyzeKonteks.js";
import {
  bacaSesiTab,
  perbaruiTab,
  simpanSesiTab,
  tabBaru,
} from "../src/halaman/Analisa/tabKerja.js";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";

/*
 * Layar "File" menampilkan riwayat permainan LOKAL (Main Catur / Play Bots) dari
 * penyimpanan file — bukan koleksi layar Database, yang khusus report analisa
 * Chess.com/Lichess. Yang dijaga tes ini:
 *   1) item nav File tetap di bawah Akun dan tetap layar nav samping,
 *   2) kedua keadaan panel kanan (memuat / kosong / rinci) beserta isinya,
 *   3) papan + notasi genuinely berasal dari PGN partai terpilih,
 *   4) data hanya dibaca dari `src/modul/berkas/*` (tidak menyentuh database.js).
 */
const require = createRequire(import.meta.url);
const baca = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

/*
 * Nama fitur seperti di kamus (analisa.papan.kartu.*.judul). Tab dan baris
 * berkas layar File harus memakai nama ini, bukan label karangan sendiri.
 */
const NAMA_FITUR = {
  "analisa.papan.kartu.main.judul": "Main Catur",
  "analisa.papan.kartu.playBots.judul": "Play Bots",
  "analisa.papan.kartu.variants.judul": "Variants",
};

const PGN_BOTS = '[Event "Play Bots"]\n\n1. e4 e5 2. Nf3 *';
const PGN_MAIN = '[Event "Player Match"]\n\n1. d4 d5 2. c4 e6 3. Nc3 *';

const BERKAS = [
  {
    id: "berkas:main-catur",
    nama: "Main Catur",
    kategori: "partai",
    fitur: "main",
    jumlahPartai: 1,
    waktuTerakhir: 1_700_000_100_000,
  },
  {
    id: "berkas:play-bots",
    nama: "Play Bots",
    kategori: "partai",
    fitur: "playBots",
    jumlahPartai: 2,
    waktuTerakhir: 1_700_000_000_000,
  },
  {
    id: "berkas:variants",
    nama: "Variants",
    kategori: "partai",
    fitur: "variants",
    jumlahPartai: 1,
    waktuTerakhir: 1_699_800_000_000,
    bacaSaja: true,
  },
];
const PARTAI = {
  "berkas:variants": [
    {
      id: "variant:open-chess:g9",
      berkasId: "berkas:variants",
      putih: "You",
      hitam: "Bot",
      hasil: "*",
      waktu: 1_699_800_000_000,
      timeControl: "",
      pembukaan: "",
      konteks: "variants",
      sumber: "local",
      varian: "gardner",
      bacaSaja: true,
    },
  ],
  "berkas:main-catur": [
    {
      id: "g-main-1",
      berkasId: "berkas:main-catur",
      putih: "Ann",
      hitam: "Bo",
      hasil: "1/2-1/2",
      waktu: 1_700_000_100_000,
      timeControl: "10+0",
      pembukaan: "",
      konteks: "main-catur",
      sumber: "local",
    },
  ],
  "berkas:play-bots": [
    {
      id: "g-bots-2",
      berkasId: "berkas:play-bots",
      putih: "You",
      hitam: "Pikis",
      hasil: "1-0",
      waktu: 1_700_000_000_000,
      timeControl: "3+2",
      pembukaan: "C20",
      konteks: "play-bots",
      sumber: "bot",
    },
    {
      id: "g-bots-1",
      berkasId: "berkas:play-bots",
      putih: "You",
      hitam: "Capablanca",
      hasil: "0-1",
      waktu: 1_699_900_000_000,
      timeControl: "1+0",
      pembukaan: "",
      konteks: "play-bots",
      sumber: "bot",
    },
  ],
};
const PGN = {
  "g-main-1": PGN_MAIN,
  "g-bots-2": PGN_BOTS,
  "g-bots-1": "",
  "variant:open-chess:g9": "",
};

const PRATINJAU = [
  { id: "variant:open-chess:lama-1", variant: "gardner", status: "siap" },
  { id: "variant:open-chess:lama-2", variant: "threecheck", status: "sudah" },
  {
    id: "variant:open-chess:lama-3",
    variant: "microchess",
    status: "konflik",
    alasan: "idAmbigu",
  },
];

function tiruan({
  berkas = BERKAS,
  gagal = false,
  partaiGagal = false,
  statusVarian = null,
  pratinjau = PRATINJAU,
  pratinjauGagal = false,
} = {}) {
  const panggilan = {
    pindah: 0,
    daftarBerkas: 0,
    daftarPartai: [],
    ambilPgn: [],
    statusVarian: 0,
    pratinjauVarian: 0,
    impor: [],
  };
  const muat = buatPemuatJsx(
    {
      "src/lib/i18n.jsx": {
        useI18n: () => ({
          t: (kunci) => NAMA_FITUR[kunci] ?? kunci,
          bahasa: "id",
        }),
      },
      "src/halaman/File/file.css": {},
      "src/modul/berkas/riwayatMain.js": {
        daftarBerkasRiwayat: async () => {
          panggilan.daftarBerkas += 1;
          if (gagal) throw new Error("db tertutup");
          return berkas;
        },
        daftarPartaiBerkas: async (berkasId, opsi) => {
          panggilan.daftarPartai.push([berkasId, opsi]);
          if (partaiGagal) throw new Error("gagal");
          return {
            total: (PARTAI[berkasId] ?? []).length,
            partai: PARTAI[berkasId] ?? [],
          };
        },
        ambilPgnPartai: async (id) => {
          panggilan.ambilPgn.push(id);
          return PGN[id] ? { id, pgn: PGN[id], butir: {} } : null;
        },
      },
      "src/modul/berkas/pindahkanLama.js": {
        pindahkanRiwayatLama: async () => {
          panggilan.pindah += 1;
          return { dipindahkan: 0 };
        },
      },
      "src/modul/berkas/varian.js": {
        namaVarian: (variant) =>
          (typeof variant === "string" ? variant : variant?.id) || "",
        bacaStatusMigrasi: async () => {
          panggilan.statusVarian += 1;
          return statusVarian;
        },
        bacaPratinjauMigrasi: async () => {
          panggilan.pratinjauVarian += 1;
          if (pratinjauGagal) throw new Error("basis data tertutup");
          return pratinjau;
        },
        imporPartaiVarianLamaDariLama: async ({ ids }) => {
          panggilan.impor.push(ids);
          return {
            status: "selesai",
            tersimpan: ids.length,
            sudah: 0,
            gagal: 0,
          };
        },
      },
    },
    { "lucide-react": require("lucide-react") },
  );
  return {
    muat,
    panggilan,
    LayarFile: muat("src/halaman/File/File.jsx").default,
  };
}

async function pasang(opsi) {
  const scene = tiruan(opsi);
  let view;
  TestRenderer.act(() => {
    view = TestRenderer.create(React.createElement(scene.LayarFile));
  });
  await TestRenderer.act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
  const layar = {
    ...scene,
    view,
    elemen: (uji) => view.root.findAllByProps({ "data-uji": uji }),
    tombol: (uji) => view.root.findAllByProps({ "data-uji": uji })[0],
    kelas: (nama) =>
      view.root.findAll(
        (node) =>
          typeof node.props.className === "string" &&
          node.props.className.split(" ").includes(nama),
      ),
    semua: (predikat) => view.root.findAll(predikat),
    tekan: async (uji) => {
      const node = layar.tombol(uji);
      assert.ok(node, `kontrol ${uji} harus ada`);
      TestRenderer.act(() => {
        node.props.onClick();
      });
      await TestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve));
      });
    },
    ketik: async (nilai) => {
      const input = view.root.findAll((node) => node.type === "input")[0];
      TestRenderer.act(() => {
        input.props.onChange({ target: { value: nilai } });
      });
      await TestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve));
      });
    },
    bidak: () => view.root.findAll((node) => node.type === "img"),
    tutup: () => TestRenderer.act(() => view.unmount()),
  };
  return layar;
}

test("item nav File dipasang tepat di bawah Akun dan menunjuk layar file", () => {
  const nav = baca("../src/halaman/Analisa/komponen/nav/nav.jsx");
  const blok = nav.slice(
    nav.indexOf("const menu = ["),
    nav.indexOf("const menuBawah"),
  );
  const urutan = [...blok.matchAll(/kunci: "([a-z-]+)"/g)].map(
    (cocok) => cocok[1],
  );
  assert.deepEqual(urutan, ["papan", "akun", "file", "database", "engine"]);
  assert.match(blok, /tampilan: TAMPILAN_ANALISA\.FILE/);
  assert.equal(TAMPILAN_ANALISA.FILE, "file");
});

test("File tetap layar nav samping tanpa bilah tab", () => {
  const area = baca("../src/halaman/Analisa/komponen/areaKerja.jsx");
  const daftar = area.slice(
    area.indexOf("const LAYAR_NAV_SAMPING"),
    area.indexOf("function tampilkanBilahTab"),
  );
  assert.ok(
    daftar.includes("TAMPILAN_ANALISA.FILE"),
    "FILE ikut daftar layar nav samping",
  );
  const aturanTab = area.slice(
    area.indexOf("function tampilkanBilahTab"),
    area.indexOf("\n}", area.indexOf("function tampilkanBilahTab")),
  );
  assert.ok(
    !aturanTab.includes("TAMPILAN_ANALISA.FILE"),
    "File bukan fitur Papan: tidak punya bilah tab",
  );
  assert.match(
    area,
    /const LayarFile = lazy\(\(\) => import\("\.\.\/\.\.\/File\/File\.jsx"\)\)/,
  );
});

test("riwayat main hanya dibaca dari penyimpanan file, bukan basis data report", () => {
  const sumber = [
    "../src/halaman/File/File.jsx",
    "../src/halaman/File/logika/useRiwayatMain.js",
    "../src/modul/berkas/riwayatMain.js",
    "../src/modul/berkas/pindahkanLama.js",
    "../src/modul/berkas/posisiPapan.js",
  ];
  for (const path of sumber) {
    const isi = baca(path);
    assert.ok(
      !/modul\/koleksi\/database(\.js)?/.test(isi),
      `${path} tidak boleh mengimpor fasad database report`,
    );
  }
  // Yang boleh disentuh dari modul koleksi hanya tabel `games` (riwayat main).
  const bacaan = baca("../src/modul/berkas/riwayatMain.js");
  assert.match(bacaan, /from "\.\.\/koleksi\/db\.ts"/);
  assert.match(bacaan, /db\.games/);
});

test("keadaan memuat lalu kosong: belum ada berkas yang dipilih", async (t) => {
  const scene = tiruan();
  let view;
  TestRenderer.act(() => {
    view = TestRenderer.create(React.createElement(scene.LayarFile));
  });
  assert.ok(
    view.root.findAllByProps({ "data-uji": "file-keadaan-memuat" }).length,
    "status awal adalah memuat",
  );
  await TestRenderer.act(async () => {
    await new Promise((resolve) => setImmediate(resolve));
  });
  t.after(() => TestRenderer.act(() => view.unmount()));

  const layar = {
    tombol: (uji) => view.root.findAllByProps({ "data-uji": uji })[0],
    elemen: (uji) => view.root.findAllByProps({ "data-uji": uji }),
  };
  assert.equal(
    layar.elemen("file-keadaan-memuat").length,
    0,
    "setelah data tiba keadaan memuat hilang",
  );
  assert.equal(
    layar.elemen("file-keadaan-kosong").length,
    1,
    "tanpa berkas terpilih: keadaan kosong",
  );
  assert.equal(layar.elemen("file-keadaan-rinci").length, 0);
  assert.equal(
    layar.tombol("file-kosong-teks").children.join(""),
    "analisa.file.belumTerpilih",
  );
  assert.equal(
    layar.elemen("file-papan").length,
    0,
    "papan hanya milik keadaan rinci",
  );
  // Riwayat lama dipindahkan sekali sebelum daftar dibaca.
  assert.equal(scene.panggilan.pindah, 1);
  assert.equal(scene.panggilan.daftarBerkas, 1);
});

test("daftar kiri berisi berkas riwayat nyata dengan jumlah partainya", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);

  const baris = layar.kelas("file-baris");
  assert.deepEqual(
    baris.map((node) => node.children[1].children.join("")),
    ["Main Catur", "Play Bots", "Variants"],
  );
  assert.deepEqual(
    baris.map((node) => node.children[2].children.join("")),
    ["1", "2", "1"],
    "jumlah partai per berkas",
  );
  assert.deepEqual(
    baris.map((node) => node.props["aria-pressed"]),
    [false, false, false],
  );
  assert.deepEqual(
    baris.map((node) => node.props["data-uji"]),
    [
      "file-baris-berkas:main-catur",
      "file-baris-berkas:play-bots",
      "file-baris-berkas:variants",
    ],
  );

  /*
   * Tab penyaring: satu fitur satu tab, namanya nama fitur, dan angkanya jumlah
   * partai fitur itu. Tidak ada lagi tab "Partai" yang menumpuk tiga fitur, dan
   * tidak ada tab Repertoar/Turnamen/Teka-teki/Lainnya yang kosong.
   */
  const pill = layar.kelas("file-pill");
  assert.deepEqual(
    pill.map((node) => node.props["data-fitur"]),
    ["main", "playBots", "variants"],
  );
  assert.deepEqual(
    pill.map((node) => node.props["data-uji"]),
    ["file-filter-main", "file-filter-playBots", "file-filter-variants"],
  );
  assert.deepEqual(
    pill.map((node) => node.children.map((c) => c.children.join("")).join(" ")),
    ["Main Catur 1", "Play Bots 2", "Variants 1"],
  );
  assert.deepEqual(
    pill.map((node) => node.props["aria-pressed"]),
    [false, false, false],
  );
  assert.equal(
    pill.map((node) => node.props["data-fitur"]).join(","),
    "main,playBots,variants",
    "tab tanpa isi (Repertoar/Turnamen/Teka-teki/Lainnya) tidak boleh muncul",
  );
});

test("keadaan rinci: judul, lencana, jumlah, daftar partai, papan, dan notasi nyata", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-baris-berkas:play-bots");

  const akar = layar.tombol("file-keadaan-rinci");
  assert.ok(akar);
  assert.equal(
    layar.tombol("file-rinci-judul").children.join(""),
    "analisa.file.berhadapan",
    "header kanan menunjuk label partai aktif, bukan lagi nama berkas",
  );
  assert.equal(
    layar.tombol("file-rinci-judul").props["data-partai"],
    "g-bots-2",
    "judul terkunci pada id partai yang digambar papan",
  );
  assert.equal(
    layar.tombol("file-rinci-lencana").children.join(""),
    "analisa.file.kategoriPartai",
  );
  assert.equal(
    layar.tombol("file-jumlah-partai").children.join(""),
    "analisa.file.jumlahPartai",
  );
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["aria-pressed"]),
    [true, false],
    "partai terbaru otomatis dibuka",
  );
  assert.deepEqual(
    layar.kelas("file-partai-nama").map((node) => node.children.join("")),
    ["analisa.file.berhadapan", "analisa.file.berhadapan"],
  );
  assert.equal(
    layar.tombol("file-partai-g-bots-2").props["data-uji"],
    "file-partai-g-bots-2",
  );

  // Papan = posisi awal partai terpilih (belum ada langkah yang dilompati).
  assert.equal(layar.bidak().length, 32, "posisi awal punya 32 bidak");
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.children.join("")),
    ["e4", "e5", "Nf3"],
  );
  assert.deepEqual(
    layar.kelas("file-notasi-nomor").map((node) => node.children.join("")),
    ["1.", "2."],
  );
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.props["aria-pressed"]),
    [false, false, false],
  );
  assert.equal(layar.tombol("file-notasi-kosong"), undefined);

  // Navigasi ply mengubah papan.
  await layar.tekan("file-langkah-1");
  assert.equal(layar.kelas("file-notasi-san")[0].props["aria-pressed"], true);
  const setelahE4 = layar.bidak().map((node) => node.props["data-petak"]);
  assert.ok(
    setelahE4.includes("e4") && !setelahE4.includes("e2"),
    "1.e4 dipetakan ke papan",
  );

  await layar.tekan("file-nav-akhir");
  assert.equal(
    layar.kelas("file-notasi-san").at(-1).props["aria-pressed"],
    true,
  );
  const jumlahAkhir = layar.bidak().length;
  await layar.tekan("file-nav-akhir");
  assert.equal(
    layar.bidak().length,
    jumlahAkhir,
    "tombol akhir mengunci di ply terakhir",
  );
  await layar.tekan("file-nav-awal");
  assert.equal(layar.bidak().length, 32, "tombol awal kembali ke posisi awal");

  // Batal pilih berkas -> keadaan kosong lagi.
  await layar.tekan("file-baris-berkas:play-bots");
  assert.equal(layar.elemen("file-keadaan-rinci").length, 0);
  assert.equal(layar.elemen("file-keadaan-kosong").length, 1);
});

test("memilih partai lain memindahkan papan dan notasi ke partai itu", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-baris-berkas:main-catur");

  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["aria-pressed"]),
    [true],
  );
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.children.join("")),
    ["d4", "d5", "c4", "e6", "Nc3"],
  );
  // Ply 0 = posisi awal; baru setelah melangkah bidak muncul di petak tujuannya.
  assert.ok(
    !layar
      .bidak()
      .map((node) => node.props["data-petak"])
      .includes("d4"),
    "papan mulai dari posisi awal",
  );
  await layar.tekan("file-nav-sesudah");
  assert.ok(
    layar
      .bidak()
      .map((node) => node.props["data-petak"])
      .includes("d4"),
    "1.d4 dipetakan ke papan",
  );

  await layar.tekan("file-baris-berkas:play-bots");
  await layar.tekan("file-partai-g-bots-1");
  assert.deepEqual(
    layar.kelas("file-notasi-san"),
    [],
    "partai tanpa langkah tidak meninggalkan notasi lama",
  );
  assert.equal(layar.bidak().length, 32, "PGN kosong jatuh ke posisi awal");
});

test("pencarian dan tab fitur menyaring daftar berkas", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);

  await layar.ketik("main");
  assert.deepEqual(
    layar.kelas("file-baris").map((node) => node.children[1].children.join("")),
    ["Main Catur"],
  );
  await layar.ketik("");

  await layar.tekan("file-filter-variants");
  assert.equal(
    layar.tombol("file-filter-variants").props["aria-pressed"],
    true,
  );
  assert.deepEqual(
    layar.kelas("file-baris").map((node) => node.children[1].children.join("")),
    ["Variants"],
    "tab Varian hanya berisi berkas Varian",
  );
  await layar.tekan("file-filter-variants");
  assert.equal(
    layar.kelas("file-baris").length,
    3,
    "tab kedua kali melepas sekat",
  );
});

test("tab fitur memindahkan panel kanan ke berkas fitur itu", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);

  await layar.tekan("file-baris-berkas:main-catur");
  assert.equal(
    layar.tombol("file-rinci-judul").props["data-partai"],
    "g-main-1",
  );

  await layar.tekan("file-filter-playBots");
  assert.equal(
    layar.tombol("file-rinci-judul").props["data-partai"],
    "g-bots-2",
    "panel kanan tidak boleh tertinggal di partai berkas fitur lain",
  );
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.children.join("")),
    ["e4", "e5", "Nf3"],
    "notasi kanan ikut pindah ke partai berkas baru",
  );
  assert.deepEqual(
    layar.kelas("file-baris").map((node) => node.children[1].children.join("")),
    ["Play Bots"],
  );
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["data-uji"]),
    ["file-partai-g-bots-2", "file-partai-g-bots-1"],
    "hanya partai bot yang tampil",
  );
  assert.deepEqual(
    layar.panggilan.daftarPartai
      .map(([id]) => id)
      .filter((id) => id === "berkas:play-bots").length >= 1,
    true,
  );
});

test("tab hanya dibuat untuk fitur yang benar-benar punya berkas", async (t) => {
  const satu = await pasang({ berkas: [BERKAS[1]] });
  t.after(satu.tutup);
  assert.equal(
    satu.kelas("file-pill").length,
    0,
    "satu fitur: tidak ada deretan tab yang tidak menawarkan apa-apa",
  );
  assert.equal(satu.elemen("file-filter-playBots").length, 0);
  assert.deepEqual(
    satu.kelas("file-baris").map((node) => node.children[1].children.join("")),
    ["Play Bots"],
  );

  const dua = await pasang({ berkas: [BERKAS[0], BERKAS[2]] });
  t.after(dua.tutup);
  assert.deepEqual(
    dua.kelas("file-pill").map((node) => node.props["data-fitur"]),
    ["main", "variants"],
  );

  const kosong = await pasang({ berkas: [] });
  t.after(kosong.tutup);
  assert.equal(
    kosong.kelas("file-pill").length,
    0,
    "tanpa riwayat: tidak ada tab sama sekali",
  );
  assert.equal(kosong.elemen("file-daftar-kosong").length, 1);
});

test("tanpa riwayat layar menjelaskan cara mengisinya, dan kegagalan tidak menutup layar", async (t) => {
  const kosong = await pasang({ berkas: [] });
  t.after(kosong.tutup);
  assert.equal(
    kosong.tombol("file-daftar-kosong").children.join(""),
    "analisa.file.belumAdaBerkas",
  );
  assert.equal(kosong.elemen("file-keadaan-kosong").length, 1);

  const rusak = await pasang({ gagal: true });
  t.after(rusak.tutup);
  assert.equal(
    rusak.tombol("file-galat").children.join(""),
    "analisa.file.galatMuat",
  );
  assert.equal(
    rusak.elemen("file-keadaan-kosong").length,
    1,
    "panel kanan tetap keadaan kosong",
  );
});

test("partai tanpa isi dan berkas yang gagal dimuat diberi keterangan, bukan papan kosong membingungkan", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-baris-berkas:play-bots");
  await layar.tekan("file-partai-g-bots-1");
  assert.equal(
    layar
      .tombol("file-notasi")
      .findAll((node) => node.props.className === "file-notasi-kosong")[0]
      .children.join(""),
    "analisa.file.belumAdaLangkah",
  );

  const gagal = await pasang({ partaiGagal: true });
  t.after(gagal.tutup);
  await gagal.tekan("file-baris-berkas:play-bots");
  assert.equal(gagal.kelas("file-partai-baris").length, 0);
});

test("berkas Varian: bagian migrasi, pratinjau, dan impor berjalan di layar File", async (t) => {
  const scene = tiruan({ statusVarian: { status: "tertunda" } });
  let view;
  TestRenderer.act(() => {
    view = TestRenderer.create(React.createElement(scene.LayarFile));
  });
  await TestRenderer.act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  t.after(() => TestRenderer.act(() => view.unmount()));
  const layar = {
    ...scene,
    view,
    elemen: (uji) => view.root.findAllByProps({ "data-uji": uji }),
    tombol: (uji) => view.root.findAllByProps({ "data-uji": uji })[0],
    tekan: async (uji) => {
      const node = layar.tombol(uji);
      assert.ok(node, `kontrol ${uji} harus ada`);
      TestRenderer.act(() => node.props.onClick());
      await TestRenderer.act(async () => {
        for (let i = 0; i < 4; i += 1)
          await new Promise((r) => setImmediate(r));
      });
    },
  };

  // Berkas report-only (Play Bots) tidak punya bagian varian sama sekali.
  await layar.tekan("file-baris-berkas:play-bots");
  assert.equal(
    layar.elemen("file-varian-bagian").length,
    0,
    "hanya berkas baca-saja yang menawarkan migrasi",
  );
  assert.equal(
    scene.panggilan.statusVarian,
    0,
    "status varian tidak dibaca untuk berkas lain",
  );

  await layar.tekan("file-baris-berkas:variants");
  assert.equal(layar.elemen("file-varian-bagian").length, 1);
  assert.equal(
    scene.panggilan.statusVarian,
    1,
    "status migrasi dibaca saat berkas varian dibuka",
  );
  assert.equal(
    layar.tombol("file-varian-status").children.join(""),
    "analisa.file.imporVarianTertunda",
  );
  assert.equal(
    layar.elemen("file-varian-pratinjau-hasil").length,
    0,
    "pratinjau hanya atas permintaan",
  );

  await layar.tekan("file-varian-pratinjau");
  const baris = view.root.findAll(
    (n) => n.props.className === "file-varian-baris",
  );
  assert.deepEqual(
    baris.map((n) => n.children.map((c) => c.children.join(""))),
    [
      [
        "gardner",
        "variant:open-chess:lama-1",
        "analisa.file.imporVarianStatus.siap",
      ],
      [
        "threecheck",
        "variant:open-chess:lama-2",
        "analisa.file.imporVarianStatus.sudah",
      ],
      [
        "microchess",
        "variant:open-chess:lama-3",
        "analisa.file.imporVarianStatus.konflik",
        "analisa.file.imporVarianAlasan.idAmbigu",
      ],
    ],
  );
  assert.equal(
    layar.tombol("file-varian-impor").props.disabled,
    false,
    "ada partai siap -> tombol impor aktif",
  );

  await layar.tekan("file-varian-impor");
  assert.deepEqual(
    scene.panggilan.impor,
    [["variant:open-chess:lama-1", "variant:open-chess:lama-3"]],
    "partai yang sudah tersimpan tidak dikirim ulang",
  );
  assert.equal(
    layar
      .tombol("file-varian-status")
      .children.join("")
      .startsWith("analisa.file.imporVarianSelesai"),
    true,
  );
  assert.equal(
    layar.elemen("file-varian-pratinjau-hasil").length,
    0,
    "pratinjau ditutup setelah impor",
  );

  // Badge nama varian pada baris partai.
  assert.equal(
    layar.tombol("file-partai-varian-variant:open-chess:g9").children.join(""),
    "gardner",
  );
});

test("migrasi varian yang gagal diberi keterangan, bukan layar diam", async (t) => {
  const scene = tiruan({ pratinjauGagal: true });
  let view;
  TestRenderer.act(() => {
    view = TestRenderer.create(React.createElement(scene.LayarFile));
  });
  await TestRenderer.act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  t.after(() => TestRenderer.act(() => view.unmount()));
  const tombol = (uji) => view.root.findAllByProps({ "data-uji": uji })[0];
  await TestRenderer.act(async () => {
    tombol("file-baris-berkas:variants").props.onClick();
    for (let i = 0; i < 4; i += 1) await new Promise((r) => setImmediate(r));
  });
  await TestRenderer.act(async () => {
    tombol("file-varian-pratinjau").props.onClick();
    for (let i = 0; i < 4; i += 1) await new Promise((r) => setImmediate(r));
  });
  assert.equal(
    tombol("file-varian-galat").children.join(""),
    "analisa.file.imporVarianGagal",
  );
  assert.equal(
    tombol("file-varian-pratinjau").props.disabled,
    false,
    "layar masih bisa dicoba lagi",
  );
});

test("pratinjau kosong: tombol impor tidak aktif", async (t) => {
  const scene = tiruan({ pratinjau: [] });
  let view;
  TestRenderer.act(() => {
    view = TestRenderer.create(React.createElement(scene.LayarFile));
  });
  await TestRenderer.act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  t.after(() => TestRenderer.act(() => view.unmount()));
  const tombol = (uji) => view.root.findAllByProps({ "data-uji": uji })[0];
  await TestRenderer.act(async () => {
    tombol("file-baris-berkas:variants").props.onClick();
    for (let i = 0; i < 4; i += 1) await new Promise((r) => setImmediate(r));
  });
  await TestRenderer.act(async () => {
    tombol("file-varian-pratinjau").props.onClick();
    for (let i = 0; i < 4; i += 1) await new Promise((r) => setImmediate(r));
  });
  assert.equal(
    tombol("file-varian-kosong").children.join(""),
    "analisa.file.imporVarianKosong",
  );
  assert.equal(
    view.root.findAllByProps({ "data-uji": "file-varian-impor" }).length,
    0,
    "tidak ada partai yang bisa disalin -> tidak ada tombol impor",
  );
});

test("kontrol yang belum punya sistem di belakangnya ditandai non-aktif", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-baris-berkas:main-catur");
  for (const uji of [
    "file-aksi-berkas",
    "file-aksi-folder",
    "file-aksi-analisis",
    "file-aksi-ubah",
  ]) {
    const tombol = layar.tombol(uji);
    assert.equal(
      tombol.props["aria-disabled"],
      "true",
      `${uji} ditandai non-aktif`,
    );
    assert.equal(
      tombol.props.onClick,
      undefined,
      `${uji} tidak berpura-pura berfungsi`,
    );
  }
});

test("kepala berkas + daftar partai + papan + notasi di panel kanan, kiri khusus berkas", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-baris-berkas:main-catur");

  const isi = (uji) => {
    const panel = layar.tombol(uji);
    assert.ok(panel, `panel ${uji} ada`);
    return (kelas) =>
      panel.findAll(
        (node) =>
          typeof node.props.className === "string" &&
          node.props.className.split(" ").includes(kelas),
      ).length;
  };
  const kiri = isi("file-panel-berkas");
  const kanan = isi("file-panel-rinci");

  // Panel kiri: hanya peramban berkas (cari + pill + daftar), sesuai spec.
  assert.ok(kiri("file-daftar") >= 1, "daftar berkas tetap di panel kiri");
  assert.ok(kiri("file-kepala") >= 1, "blok cari ada di panel kiri");
  for (const kelas of [
    "file-riwayat",
    "file-partai-baris",
    "file-partai-daftar",
    "file-rinci-kepala",
    "file-aksi-bar",
    "file-jumlah",
    "file-papan",
    "file-notasi",
  ]) {
    assert.equal(kiri(kelas), 0, `${kelas} tidak boleh muncul di panel kiri`);
  }

  // Panel kanan: kepala + toolbar + daftar partai + viewer, berurutan.
  assert.ok(
    kanan("file-rinci-kepala") >= 1,
    "kepala berkas (nama + lencana) di panel kanan",
  );
  assert.ok(
    kanan("file-aksi-bar") >= 1,
    "baris alat berkas + jumlah partai di panel kanan",
  );
  assert.ok(
    kanan("file-riwayat") >= 1,
    "daftar partai (mc-games-list) ada di panel kanan",
  );
  assert.ok(kanan("file-partai-baris") >= 1, "baris partai tampil di kanan");
  assert.ok(kanan("file-papan") >= 1, "papan ada di panel kanan");
  assert.ok(kanan("file-notasi") >= 1, "notasi ada di panel kanan");

  // Urutan vertikal kanan: toolbar -> daftar partai -> viewer (papan + notasi).
  const rinci = layar.tombol("file-keadaan-rinci");
  const urutan = rinci
    .findAll((node) => typeof node.props.className === "string")
    .map((node) => node.props.className.split(" ")[0]);
  assert.ok(
    urutan.indexOf("file-aksi-bar") < urutan.indexOf("file-riwayat"),
    "daftar partai di bawah toolbar",
  );
  assert.ok(
    urutan.indexOf("file-riwayat") < urutan.indexOf("file-bawah"),
    "viewer di bawah daftar partai",
  );
  assert.ok(
    urutan.indexOf("file-bawah") < urutan.indexOf("file-notasi"),
    "notasi bagian dari viewer",
  );

  // Panah kiri/kanan ikut menggeser ply (kontrak spec), fokus ketik tidak dirampas.
  const jsx = baca("../src/halaman/File/File.jsx");
  assert.match(jsx, /addEventListener\("keydown"/);
  assert.match(jsx, /"ArrowLeft"[\s\S]*?"ArrowRight"/);
  assert.match(jsx, /tagName === "INPUT"/, "kolom ketik tidak dirampas panah");
});

test("daftar history kanan adalah pemilih permainan: baris, header, papan, dan ply sinkron", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-baris-berkas:play-bots");

  // Partai terbaru (g-bots-2) otomatis aktif: baris, header, dan papan satu suara.
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["aria-pressed"]),
    [true, false],
  );
  assert.equal(
    layar.tombol("file-rinci-judul").props["data-partai"],
    "g-bots-2",
  );
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.children.join("")),
    ["e4", "e5", "Nf3"],
  );

  // Majukan ply, lalu pindah baris: ply wajib kembali ke 0 untuk partai baru.
  await layar.tekan("file-langkah-1");
  assert.equal(
    layar.kelas("file-notasi-san")[0].props["aria-pressed"],
    true,
    "ply 1 aktif di g-bots-2",
  );

  await layar.tekan("file-partai-g-bots-1");
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["aria-pressed"]),
    [false, true],
    "status aktif baris ikut pindah",
  );
  assert.equal(
    layar.tombol("file-rinci-judul").props["data-partai"],
    "g-bots-1",
    "header kanan ikut partai terpilih",
  );
  assert.deepEqual(
    layar.kelas("file-notasi-san"),
    [],
    "PGN kosong tidak meninggalkan notasi lama",
  );
  assert.equal(
    layar.bidak().length,
    32,
    "papan reset ke posisi awal partai baru",
  );

  // Kembali ke partai semula: mulai dari ply 0 (bukan ply 1 yang tersisa).
  await layar.tekan("file-partai-g-bots-2");
  assert.equal(
    layar.tombol("file-rinci-judul").props["data-partai"],
    "g-bots-2",
  );
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.props["aria-pressed"]),
    [false, false, false],
    "ply reset saat partai dibuka kembali",
  );
  assert.equal(layar.bidak().length, 32, "papan mulai dari posisi awal");
  await layar.tekan("file-nav-akhir");
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.props["aria-pressed"]),
    [false, false, true],
  );

  // Berkas tanpa partai: header jatuh ke nama berkas (fallback spec).
  const berkasKosong = [
    {
      id: "berkas:tanpa-partai",
      nama: "Tanpa Partai",
      kategori: "partai",
      fitur: "main",
      jumlahPartai: 0,
      waktuTerakhir: 1_700_000_100_000,
    },
  ];
  const kosong = await pasang({ berkas: berkasKosong });
  t.after(kosong.tutup);
  await kosong.tekan("file-baris-berkas:tanpa-partai");
  assert.equal(kosong.elemen("file-partai-kosong").length, 1);
  assert.equal(kosong.tombol("file-rinci-judul").props["data-partai"], null);
  assert.equal(
    kosong.tombol("file-rinci-judul").children.join(""),
    "Main Catur",
    "fallback judul = label berkas (nama fitur) saat belum ada partai",
  );
});

test("style File tetap ter-scope di bawah .file-layar", () => {
  const css = baca("../src/halaman/File/file.css");
  const selektor = [
    ...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g),
  ]
    .flatMap((cocok) => cocok[1].split(","))
    .map((potong) => potong.trim())
    .filter(
      (potong) =>
        Boolean(potong) && !potong.startsWith("@") && !potong.includes("}"),
    );
  assert.ok(selektor.length > 20);
  assert.deepEqual(
    selektor.filter((s) => !s.startsWith(".file-layar")),
    [],
    "semua aturan di bawah .file-layar",
  );
  assert.match(css, /\.file-layar \{[\s\S]*--file-bg: #1a1b1e/);
  assert.match(css, /--file-notasi-bg: #16171a/);
  assert.match(css, /--file-terpilih: #282a30/);
  assert.match(css, /--file-aksen-lencana: #1971c2/);
  assert.match(css, /--file-aksen: #228be6/);
  /*
   * UKURAN DIKUNCI mengikuti mock: dua panel sama lebar dengan gap 16px,
   * layar setinggi area kerja dan tidak pernah tumbuh karena isi, jadi
   * daftar panjang dapat gulung sendiri, bukan mendorong panel ke bawah
   * (offscreen).
   */
  assert.match(
    css,
    /\.file-layar \{[\s\S]*?grid-template-columns: 1fr 1fr;[\s\S]*?grid-template-rows: 32px minmax\(0, 1fr\);[\s\S]*?gap: 16px;[\s\S]*?height: 100%;[\s\S]*?overflow: hidden/,
  );
  assert.match(
    css,
    /\.file-layar \.file-panel \{[^}]*height: 100%;[^}]*min-height: 0;[^}]*overflow: hidden/,
  );
  assert.match(css, /\.file-layar \.file-kepala-layar \{[^}]*flex: 0 0 auto/);
  assert.match(css, /\.file-layar \.file-judul-layar \{[^}]*font-size: 24px/);
  /* Bagian tetap panel kiri: blok atas + pill tidak menyusut; daftar berkas
     jadi satu-satunya blok tumbuh (flex 1) dengan gulir internal. */
  assert.match(css, /\.file-layar \.file-kepala \{[^}]*flex: 0 0 auto/);
  assert.match(css, /\.file-layar \.file-filter \{[^}]*flex: 0 0 auto/);
  assert.match(
    css,
    /\.file-layar \.file-pill \{[^}]*height: 26px;[^}]*border-radius: 13px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-pill\[aria-pressed="true"\] \{[^}]*var\(--file-pill-aktif\)/,
  );
  assert.match(
    css,
    /\.file-layar \.file-daftar \{[^}]*flex: 1 1 0;[^}]*min-height: 0/,
  );
  /* mc-games-list spec: flex 1, min-height 90px, gulir internal di `.file-partai`. */
  assert.match(
    css,
    /\.file-layar \.file-riwayat \{[^}]*flex: 1 1 0;[^}]*min-height: 90px/,
  );
  assert.match(css, /\.file-layar \.file-partai \{[^}]*overflow-y: auto/);
  assert.match(css, /\.file-layar \.file-partai-indeks \{[^}]*min-width: 14px/);
  /* mc-viewer-section spec: tinggi 300px, atap bawah 260px, pad 10, gap 10;
     papan 280px persegi terkunci via container query. */
  assert.match(
    css,
    /\.file-layar \.file-bawah \{[^}]*flex: 0 1 auto;[^}]*height: 300px;[^}]*min-height: 260px;[\s\S]*?gap: 10px;[\s\S]*?padding: 10px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-papan \{[^}]*align-self: flex-start;[\s\S]*?aspect-ratio: 1 \/ 1/,
  );
  assert.match(
    css,
    /@supports \(container-type: size\) \{[\s\S]*?\.file-layar \.file-papan \{[^}]*width: min\(280px, 100cqh, calc\(100cqw - 210px\)\)/,
  );
  assert.match(
    css,
    /\.file-layar \.file-notasi-kolom \{[^}]*align-self: stretch;[\s\S]*?height: 100%[^}]*min-height: 0/,
  );
  assert.match(css, /\.file-layar \.file-notasi-kolom \{[\s\S]*?height: 100%/);
  /* Kepala berkas + baris alat + kotak notasi + tombol langkah. */
  assert.match(
    css,
    /\.file-layar \.file-rinci-kepala \{[^}]*flex: 0 0 auto;[\s\S]*?padding: 18px 16px 16px;[\s\S]*?border-bottom: 1px solid var\(--file-garis\)/,
  );
  assert.match(
    css,
    /\.file-layar \.file-rinci-judul \{[^}]*font-size: 17px;[\s\S]*?white-space: nowrap/,
  );
  assert.match(
    css,
    /\.file-layar \.file-rinci-lencana \{[^}]*background-color: var\(--file-aksen-lencana\);[^}]*border-radius: 12px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-aksi-bar \{[^}]*flex: 0 0 auto;[\s\S]*?min-height: 40px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-notasi \{[^}]*background-color: var\(--file-notasi-bg\);[\s\S]*?overflow: hidden auto/,
  );
  assert.match(css, /\.file-layar \.file-nav \{[^}]*height: 30px/);
  /* Kerapatan baris seperti mock: tinggi baris 32px, teks satu baris
     ber-ellipsis, baris terpilih dasar #282a30 + garis aksen kiri. */
  assert.match(css, /\.file-layar \.file-baris \{[^}]*min-height: 32px/);
  assert.match(
    css,
    /\.file-layar \.file-baris\[aria-pressed="true"\] \{[^}]*background-color: var\(--file-terpilih\);[^}]*border-left-color: var\(--file-aksen\)/,
  );
  assert.match(
    css,
    /\.file-layar \.file-partai-baris \{[^}]*min-height: 32px;[\s\S]*?background-color: transparent/,
  );
  assert.match(
    css,
    /\.file-layar \.file-baris > span:not\(\.file-baris-jumlah\) \{[^}]*text-overflow: ellipsis/,
  );
  assert.match(css, /@media \(max-width: 1300px\)/);
  assert.match(css, /@media \(max-width: 900px\)/);
  /* Ponsel juga dibatasi: daftar dan kotak notasi tidak tumbuh tanpa batas. */
  assert.match(
    css,
    /@media \(max-width: 900px\)[\s\S]*\.file-layar \.file-riwayat \{[^}]*max-height: 280px/,
  );
  assert.match(
    css,
    /@media \(max-width: 900px\)[\s\S]*\.file-layar \.file-notasi \{[^}]*flex: 0 0 auto;[^}]*height: 220px/,
  );
  assert.match(
    css,
    /@media \(max-width: 900px\)[\s\S]*\.file-layar \.file-papan \{[^}]*width: min\(280px, 100%\)/,
  );
  assert.doesNotMatch(
    css,
    /(^|\n)\s*(html|body|:root)\s*\{/,
    "tanpa aturan global",
  );
  /* Kepala layar terlihat (judul "File"), bukan sr-only seperti mock. */
  const jsx = baca("../src/halaman/File/File.jsx");
  assert.match(jsx, /className="file-kepala-layar"/);
  assert.match(jsx, /className="file-judul-layar"/);
  assert.doesNotMatch(jsx, /sr-only/, "tanpa judul tersembunyi");
});

test("kunci terjemahan layar File paritel di Indonesia dan Inggris", () => {
  const muat = buatPemuatJsx();
  const id = muat("src/lib/terjemahan/id/analisa.js").analisa.file;
  const en = muat("src/lib/terjemahan/en/analisa.js").analisa.file;
  assert.deepEqual(
    Object.keys(id).sort(),
    Object.keys(en).sort(),
    "paritas kunci id/en",
  );
  const sumber = [
    baca("../src/halaman/File/File.jsx"),
    baca("../src/halaman/File/logika/useRiwayatMain.js"),
  ].join("\n");
  const dipakai = new Set([
    ...[...sumber.matchAll(/label\("([a-zA-Z]+)"\)/g)].map((cocok) => cocok[1]),
    "kategoriPartai",
  ]);
  const hilang = [...dipakai].filter((kunci) => id[kunci] === undefined);
  assert.deepEqual(hilang, [], "setiap kunci yang dipakai ada di kamus");

  /*
   * Tab layar File meminjam nama fitur dari kartu layar Papan. Kalau kunci itu
   * hilang atau berubah nama, tabnya jadi penyesat — jadi kunci-kunci ini ikut
   * dikunci, termasuk nilainya di kedua bahasa.
   */
  const kelompok = muat("src/modul/berkas/kelompok.js");
  assert.equal(
    kelompok.FITUR_BERKAS.length,
    kelompok.BERKAS_RIWAYAT.length,
    "satu kelompok tab untuk satu berkas riwayat",
  );
  assert.deepEqual(
    kelompok.FITUR_BERKAS.map((item) => item.fitur),
    ["main", "playBots", "variants"],
    "tab dikelompokkan per fitur, urut tetap",
  );
  const papanId = muat("src/lib/terjemahan/id/analisa.js").analisa.papan.kartu;
  const papanEn = muat("src/lib/terjemahan/en/analisa.js").analisa.papan.kartu;
  for (const { fitur, kunciJudul } of kelompok.FITUR_BERKAS) {
    assert.match(
      kunciJudul,
      /^analisa\.papan\.kartu\.[a-zA-Z]+\.judul$/,
      `nama tab ${fitur} harus kunci nama fitur`,
    );
    const nama = kunciJudul.split(".")[3];
    assert.ok(papanId[nama]?.judul, `nama fitur ${fitur} ada di kamus ID`);
    assert.ok(papanEn[nama]?.judul, `nama fitur ${fitur} ada di kamus EN`);
  }
  // Tiap berkas riwayat menunjuk satu fitur yang dikenal, tanpa kembar.
  const fitur = kelompok.BERKAS_RIWAYAT.map((berkas) => berkas.fitur);
  assert.deepEqual(
    [...new Set(fitur)].sort(),
    fitur.slice().sort(),
    "satu berkas = satu fitur",
  );
  for (const nilai of fitur)
    assert.ok(kelompok.kunciJudulFitur(nilai), `fitur ${nilai} punya nama`);
});

test("File dicatat sebagai layar samping: tab tidak berubah identitas dan pulih setelah muat ulang", () => {
  const data = new Map();
  const storage = {
    getItem: (kunci) => data.get(kunci) ?? null,
    setItem: (kunci, nilai) => data.set(kunci, nilai),
  };
  let sesi = { daftar: [tabBaru("tab:1")], aktifId: "tab:1" };
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "teka-teki" });
  sesi = perbaruiTab(sesi, "tab:1", { tampilan: "file" });
  assert.equal(
    sesi.daftar[0].tampilan,
    "teka-teki",
    "File bukan identitas tab",
  );
  assert.equal(sesi.daftar[0].layarSamping, "file");
  simpanSesiTab(storage, sesi);
  const pulih = bacaSesiTab(storage);
  assert.equal(
    pulih.daftar[0].layarSamping,
    "file",
    "layar File tetap terlihat setelah muat ulang",
  );
  assert.equal(
    perbaruiTab(sesi, "tab:1", { tampilan: "papan" }).daftar[0].layarSamping,
    null,
  );
});
