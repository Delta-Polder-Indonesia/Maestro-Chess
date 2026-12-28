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
import { NotifikasiUji } from "./bantuInteraksi.mjs";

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

const PGN_DUA_NAV = [
  '[Event "A"]\n[White "Anand"]\n[Black "Carlsen"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 1-0',
  '[Event "B"]\n[White "Nepo"]\n[Black "Ding"]\n\n1. d4 d5 0-1',
].join("\n\n");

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
  ruangKerja = true,
} = {}) {
  const panggilan = {
    pindah: 0,
    daftarBerkas: 0,
    daftarPartai: [],
    ambilPgn: [],
    statusVarian: 0,
    pratinjauVarian: 0,
    impor: [],
    bukaPapan: [],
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
      /*
       * Ruang kerja tab ditiru: layar File membaca `bukaPapan` dari konteks ini
       * untuk aksi "buka partai". `ruangKerja: false` mensimulasikan File yang
       * dirender tanpa provider (pratinjau statis / render satuan) — pembungkus
       * `pakaiBukaPapan()` harus jatuh ke `null`, bukan membuat layar crash.
       */
      "src/modul/sesi/TabKerjaProvider.jsx": {
        useTabKerja: () => {
          if (!ruangKerja) throw new Error("TabKerjaProvider is missing");
          return {
            bukaPapan: (opsi) => {
              panggilan.bukaPapan.push(opsi);
            },
          };
        },
      },
      // Kabar dialog memakai Notifikasi bersama; hanya portal DOM-nya ditiru.
      "src/components/ui/Notifikasi.jsx": { default: NotifikasiUji },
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
        // Event tiruan: kendali pohon memakai stopPropagation/preventDefault.
        node.props.onClick({
          preventDefault: () => {},
          stopPropagation: () => {},
          target: node,
        });
      });
      await TestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve));
      });
    },
    ketikUji: async (uji, nilai) => {
      const input = view.root.findAll(
        (node) => node.props["data-uji"] === uji,
      )[0];
      assert.ok(input, `kolom ${uji} harus ada`);
      TestRenderer.act(() => {
        input.props.onChange({ target: { value: nilai } });
      });
      await TestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve));
      });
    },
    /*
     * Dua kolom ketik hidup di layar ini: kotak cari riwayat (tipe "search")
     * dan kolom cari pohon berkas (tipe "text"). `ketik` selalu menyasar yang
     * pertama; `ketikPohon` menyasar yang kedua lewat data-uji.
     */
    ketik: async (nilai) => {
      const input = view.root.findAll(
        (node) => node.type === "input" && node.props.type === "search",
      )[0];
      TestRenderer.act(() => {
        input.props.onChange({ target: { value: nilai } });
      });
      await TestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve));
      });
    },
    ketikPohon: async (nilai, uji = "file-tree-kueri") => {
      const input = view.root.findAllByProps({ "data-uji": uji })[0];
      assert.ok(input, `kolom ketik ${uji} ada`);
      TestRenderer.act(() => {
        input.props.onChange({ target: { value: nilai } });
      });
      await TestRenderer.act(async () => {
        await new Promise((resolve) => setImmediate(resolve));
      });
    },
    ubah: async (uji, nilai) => {
      const input = view.root.findAllByProps({ "data-uji": uji })[0];
      assert.ok(input, `kolom ${uji} ada`);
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

test("pill satu-satunya pemilih berkas: riwayat kiri belum tampil sebelum ditekan", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);

  /*
   * Baris berkas ("Main Catur 1", "Play Bots 2") di panel kiri dihapus: ia
   * duplikat dari pill di atasnya dan punya logika pemilihan sendiri. Pilar
   * sekarang: pill = pemilih, daftar di bawahnya = riwayat partai.
   */
  assert.deepEqual(
    layar.kelas("file-baris"),
    [],
    "tidak ada lagi daftar berkas",
  );
  assert.equal(
    layar.elemen("file-riwayat").length,
    0,
    "belum ada berkas dipilih: belum ada riwayat",
  );
  assert.equal(
    layar.tombol("file-riwayat-kosong").children.join(""),
    "analisa.file.pilihKategori",
    "panel kiri menjelaskan langkah berikutnya",
  );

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
    "angka pill = jumlah partai fitur, pressed = berkas terpilih",
  );
});

test("keadaan rinci: nama berkas di kepala, penanda satu baris, papan + notasi nyata", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-filter-playBots");

  const akar = layar.tombol("file-keadaan-rinci");
  assert.ok(akar);
  assert.equal(
    layar.tombol("file-rinci-judul").children.join(""),
    "Play Bots",
    "kepala kanan menandai BERKAS yang dipilih, bukan label partai",
  );
  assert.equal(
    layar.tombol("file-rinci-judul").props["data-partai"],
    undefined,
    "judul tidak lagi membawa id partai",
  );
  assert.equal(
    layar.tombol("file-rinci-lencana").children.join(""),
    "analisa.file.kategoriPartai",
  );
  assert.equal(
    layar.tombol("file-jumlah-partai").children.join(""),
    "analisa.file.jumlahPartai",
  );

  /*
   * Spec baru (2026-12-28): tidak ada daftar partai di kanan. Yang ada SATU
   * baris penanda non-interaktif: indeks + nama + tanggal partai aktif.
   */
  const penanda = layar.kelas("file-partai-aktif");
  assert.equal(penanda.length, 1, "satu baris penanda partai aktif");
  assert.equal(
    penanda[0].type,
    "p",
    "penanda adalah teks, bukan tombol yang bisa diklik",
  );
  assert.equal(penanda[0].props["data-partai"], "g-bots-2");
  assert.deepEqual(
    penanda[0].children.map((c) => c.props.className),
    ["file-partai-indeks", "file-partai-nama", "file-partai-tanggal"],
  );
  assert.equal(
    penanda[0].children[0].children.join(""),
    "1",
    "indeks penanda = posisi baris di daftar kiri",
  );
  assert.deepEqual(
    layar.kelas("file-partai-baris").length,
    2,
    "riwayat di kiri",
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

  // Pemilih tunggal: pill aktif ditekan lagi tidak mengosongkan layar.
  await layar.tekan("file-filter-playBots");
  assert.equal(layar.elemen("file-keadaan-rinci").length, 1);
  assert.equal(layar.elemen("file-riwayat").length, 1);
});

test("memilih partai lain memindahkan papan dan notasi ke partai itu", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-filter-main");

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

  await layar.tekan("file-filter-playBots");
  await layar.tekan("file-partai-g-bots-1");
  assert.deepEqual(
    layar.kelas("file-notasi-san"),
    [],
    "partai tanpa langkah tidak meninggalkan notasi lama",
  );
  assert.equal(layar.bidak().length, 32, "PGN kosong jatuh ke posisi awal");
});

test("kotak cari menyaring riwayat kiri, bukan daftar berkas", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-filter-playBots");
  assert.equal(layar.kelas("file-partai-baris").length, 2);

  await layar.ketik("Pikis");
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["data-uji"]),
    ["file-partai-g-bots-2"],
    "cari menyaring baris riwayat pada pemain/varian/tanggal",
  );
  assert.deepEqual(
    layar.kelas("file-pill").map((node) => node.props["data-fitur"]),
    ["main", "playBots", "variants"],
    "hasil cari tidak menghapus pemilih berkas",
  );
  await layar.ketik("");
  assert.equal(layar.kelas("file-partai-baris").length, 2);

  await layar.tekan("file-filter-variants");
  assert.equal(
    layar.tombol("file-filter-variants").props["aria-pressed"],
    true,
  );
  assert.equal(
    layar.tombol("file-filter-playBots").props["aria-pressed"],
    false,
    "satu berkas terpilih pada satu waktu",
  );
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["data-uji"]),
    ["file-partai-variant:open-chess:g9"],
    "riwayat kiri ikut pindah ke berkas fitur",
  );
  await layar.tekan("file-filter-variants");
  assert.equal(
    layar.tombol("file-filter-variants").props["aria-pressed"],
    true,
    "pill aktif tidak melepas pilihan sendiri",
  );
});

test("pill memindahkan kanan: nama berkas, penanda, papan, dan notasi ikut", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-filter-main");
  assert.equal(
    layar.tombol("file-rinci-judul").children.join(""),
    "Main Catur",
  );
  assert.equal(
    layar.tombol("file-partai-aktif").props["data-partai"],
    "g-main-1",
  );

  await layar.tekan("file-filter-playBots");
  assert.equal(layar.tombol("file-rinci-judul").children.join(""), "Play Bots");
  assert.equal(
    layar.tombol("file-partai-aktif").props["data-partai"],
    "g-bots-2",
    "panel kanan tidak boleh tertinggal di partai berkas lain",
  );
  assert.deepEqual(
    layar.kelas("file-notasi-san").map((node) => node.children.join("")),
    ["e4", "e5", "Nf3"],
    "notasi kanan ikut pindah ke partai berkas baru",
  );
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["data-uji"]),
    ["file-partai-g-bots-2", "file-partai-g-bots-1"],
    "hanya partai bot yang tampil",
  );
  assert.equal(
    layar.elemen("file-varian-bagian").length,
    0,
    "berkas bot tidak menawarkan migrasi varian",
  );
  assert.equal(
    layar.panggilan.daftarPartai.filter(([id]) => id === "berkas:play-bots")
      .length >= 1,
    true,
  );
});

test("pill selalu dipasang saat ada berkas, walau cuma satu fitur", async (t) => {
  const satu = await pasang({ berkas: [BERKAS[1]] });
  t.after(satu.tutup);
  assert.deepEqual(
    satu.kelas("file-pill").map((node) => node.props["data-fitur"]),
    ["playBots"],
    "satu fitur: pill tetap needed karena ia satu-satunya pemilih",
  );
  assert.equal(satu.elemen("file-riwayat").length, 0);
  await satu.tekan("file-filter-playBots");
  assert.deepEqual(
    satu.kelas("file-partai-baris").map((node) => node.props["data-uji"]),
    ["file-partai-g-bots-2", "file-partai-g-bots-1"],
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
    "tanpa riwayat: tidak ada pill sama sekali",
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
  await layar.tekan("file-filter-playBots");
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
  await gagal.tekan("file-filter-playBots");
  assert.equal(gagal.kelas("file-partai-baris").length, 0);
  assert.deepEqual(
    gagal.kelas("file-partai-aktif-kosong").map((n) => n.children.join("")),
    ["analisa.file.galatMuat"],
    "penanda kanan menjelaskan kegagalan, bukan papan kosong diam",
  );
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
  await layar.tekan("file-filter-playBots");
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

  await layar.tekan("file-filter-variants");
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
    tombol("file-filter-variants").props.onClick();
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
    tombol("file-filter-variants").props.onClick();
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
  await layar.tekan("file-filter-main");
  const tombol = layar.tombol("file-aksi-analisis");
  assert.equal(
    tombol.props["aria-disabled"],
    "true",
    "file-aksi-analisis ditandai non-aktif",
  );
  assert.equal(
    tombol.props.onClick,
    undefined,
    "file-aksi-analisis tidak berpura-pura berfungsi",
  );
  /*
   * Yang sudah punya sistem di belakangnya: pensil "Ubah berkas" (rename
   * persisten) dan dua tombol buat (pohon berkas + sidecar metadata). Ketiganya
   * tidak boleh lagi berlagak non-aktif — audit Files en-croissant menuntut
   * ikon berkas/folder di kepala panel kiri sebagai jalur masuk pembuatan.
   */
  for (const uji of [
    "file-aksi-ubah",
    "file-aksi-berkas",
    "file-aksi-folder",
  ]) {
    const hidup = layar.tombol(uji);
    assert.equal(hidup.props["aria-disabled"], undefined, `${uji} aktif`);
    assert.equal(typeof hidup.props.onClick, "function", `${uji} berfungsi`);
  }
});

test("riwayat + pill di panel kiri, penanda + viewer di panel kanan", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-filter-main");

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

  // Panel kiri: pemilih berkas + daftar riwayat permainan fitur itu.
  assert.ok(kiri("file-kepala") >= 1, "blok cari ada di panel kiri");
  assert.ok(kiri("file-pill") >= 1, "pill pemilih berkas di panel kiri");
  assert.ok(kiri("file-riwayat") >= 1, "daftar riwayat tinggal di panel kiri");
  assert.ok(kiri("file-partai-baris") >= 1, "baris partai di panel kiri");
  for (const kelas of [
    "file-baris",
    "file-partai-aktif",
    "file-rinci-kepala",
    "file-aksi-bar",
    "file-jumlah",
    "file-papan",
    "file-notasi",
    "file-bawah",
  ]) {
    assert.equal(kiri(kelas), 0, `${kelas} tidak boleh muncul di panel kiri`);
  }

  // Panel kanan: kepala berkas + alat + satu penanda + viewer. Tanpa daftar.
  assert.ok(
    kanan("file-rinci-kepala") >= 1,
    "kepala berkas (nama + lencana) di panel kanan",
  );
  assert.ok(
    kanan("file-aksi-bar") >= 1,
    "baris alat berkas + jumlah partai di panel kanan",
  );
  assert.equal(kanan("file-partai-aktif"), 1, "penanda partai aktif di kanan");
  assert.ok(kanan("file-papan") >= 1, "papan ada di panel kanan");
  assert.ok(kanan("file-notasi") >= 1, "notasi ada di panel kanan");
  for (const kelas of ["file-riwayat", "file-partai-baris", "file-pill"]) {
    assert.equal(kanan(kelas), 0, `${kelas} tidak boleh muncul di panel kanan`);
  }

  // Urutan vertikal kanan: toolbar -> penanda -> viewer (papan + notasi).
  const rinci = layar.tombol("file-keadaan-rinci");
  const urutan = rinci
    .findAll((node) => typeof node.props.className === "string")
    .map((node) => node.props.className.split(" ")[0]);
  assert.ok(
    urutan.indexOf("file-aksi-bar") < urutan.indexOf("file-partai-aktif"),
    "penanda di bawah toolbar",
  );
  assert.ok(
    urutan.indexOf("file-partai-aktif") < urutan.indexOf("file-bawah"),
    "viewer di bawah penanda",
  );
  assert.ok(
    urutan.indexOf("file-bawah") < urutan.indexOf("file-notasi"),
    "notasi bagian dari viewer",
  );

  // Urutan kiri: cari -> pill -> riwayat.
  const urutanKiri = layar
    .tombol("file-panel-berkas")
    .findAll((node) => typeof node.props.className === "string")
    .map((node) => node.props.className.split(" ")[0]);
  assert.ok(
    urutanKiri.indexOf("file-kepala") < urutanKiri.indexOf("file-filter"),
    "blok cari di atas pill",
  );
  assert.ok(
    urutanKiri.indexOf("file-filter") < urutanKiri.indexOf("file-riwayat"),
    "riwayat di bawah pill",
  );

  // Panah kiri/kanan ikut menggeser ply (kontrak spec), fokus ketik tidak dirampas.
  const jsx = baca("../src/halaman/File/File.jsx");
  assert.match(jsx, /addEventListener\("keydown"/);
  assert.match(jsx, /"ArrowLeft"[\s\S]*?"ArrowRight"/);
  assert.match(jsx, /tagName === "INPUT"/, "kolom ketik tidak dirampas panah");
});

test("riwayat kiri adalah pemilih permainan: baris, penanda, papan, ply sinkron", async (t) => {
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-filter-playBots");

  // Partai terbaru (g-bots-2) otomatis aktif: baris kiri dan penanda kanan satu suara.
  assert.deepEqual(
    layar.kelas("file-partai-baris").map((node) => node.props["aria-pressed"]),
    [true, false],
  );
  assert.equal(
    layar.tombol("file-partai-aktif").props["data-partai"],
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
    layar.tombol("file-partai-aktif").props["data-partai"],
    "g-bots-1",
    "penanda kanan ikut partai terpilih",
  );
  assert.equal(
    layar.kelas("file-partai-aktif")[0].children[0].children.join(""),
    "2",
    "indeks penanda = indeks baris kiri",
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
    layar.tombol("file-partai-aktif").props["data-partai"],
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

  // Berkas tanpa partai: penanda jatuh ke keterangan, kepala tetap nama berkas.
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
  await kosong.tekan("file-filter-main");
  assert.equal(kosong.elemen("file-partai-kosong").length, 1);
  assert.equal(kosong.tombol("file-partai-aktif").props["data-partai"], null);
  assert.deepEqual(
    kosong.kelas("file-partai-aktif-kosong").map((n) => n.children.join("")),
    ["analisa.file.belumAdaPartai"],
  );
  assert.equal(
    kosong.tombol("file-rinci-judul").children.join(""),
    "Main Catur",
    "kepala kanan tetap nama berkas walau belum ada partai",
  );
});

test("papan File mengikuti tema petak dan set bidak dari Pengaturan", () => {
  const scene = tiruan();
  const PapanStatis = scene.muat(
    "src/halaman/File/komponen/PapanStatis.jsx",
  ).default;
  const { ConfigContext } = scene.muat("src/modul/sesi/preferensi.js");
  const { boardThemes } = scene.muat("src/modul/sesi/boardThemes.js");

  const posisi = Array.from({ length: 8 }, () => Array(8).fill(""));
  posisi[7][0] = "K";
  posisi[0][4] = "k";
  const gambar = (nilai) => {
    let view;
    TestRenderer.act(() => {
      view = TestRenderer.create(
        React.createElement(
          ConfigContext.Provider,
          { value: nilai },
          React.createElement(PapanStatis, { posisi, label: "Papan berkas" }),
        ),
      );
    });
    const papan = view.root.findAll(
      (n) => n.props["data-uji"] === "file-papan",
    )[0];
    const hasil = {
      tema: papan.props["data-tema"],
      set: papan.props["data-set"],
      sumber: view.root
        .findAll((n) => n.type === "img")
        .map((n) => n.props.src),
    };
    TestRenderer.act(() => view.unmount());
    return hasil;
  };

  // Nilai ConfigContext seperti yang dikirim layar Pengaturan: [indeks, setter].
  const biru = gambar({
    boardTheme: [2, () => {}],
    pieceSet: ["merida", () => {}],
  });
  assert.equal(biru.tema, "biru", "data-tema = kunci boardThemes[indeks]");
  assert.equal(biru.tema, boardThemes[2].kunci);
  assert.equal(biru.set, "merida");
  assert.equal(biru.sumber.length, 2, "dua bidak digambar");
  assert.ok(
    biru.sumber.every((src) => src.includes("/bidak/merida/")),
    `set bidak dipakai apa adanya: ${biru.sumber[0]}`,
  );

  // Pilihan rusak/tidak dikenal tidak boleh menghasilkan aset kosong.
  const jatuh = gambar({
    boardTheme: [99, () => {}],
    pieceSet: ["tidak-ada", () => {}],
  });
  assert.equal(
    jatuh.tema,
    boardThemes[0].kunci,
    "indeks tema di luar katalog -> tema pertama",
  );
  assert.equal(jatuh.set, "cburnett", "set tak dikenal -> set bawaan");
  assert.ok(jatuh.sumber.every((src) => src.includes("/bidak/cburnett/")));

  // Provider tanpa nilai eksplisit (bawaan konteks) tetap menghasilkan papan.
  const polos = gambar({});
  assert.equal(polos.tema, boardThemes[0].kunci);
  assert.equal(polos.set, "cburnett");

  /* Warna tema tidak boleh lewat atribut `style` (ekspor statis menolak
     style-src-attr), jadi setiap kunci tema wajib punya blok CSS sendiri. */
  const css = baca("../src/halaman/File/file.css");
  for (const tema of boardThemes) {
    assert.match(
      css,
      new RegExp(
        '\\.file-layar \\.file-papan\\[data-tema="' +
          tema.kunci +
          '"\\] \\{[^}]*--file-kotak-terang: ' +
          tema.white +
          ";[^}]*--file-kotak-gelap: " +
          tema.black,
      ),
      `tema ${tema.kunci} terpasang di CSS dengan warna persis dari katalog`,
    );
  }
  const jsxPapan = baca("../src/halaman/File/komponen/PapanStatis.jsx");
  assert.doesNotMatch(jsxPapan, /style=\{\{/, "tanpa style inline pada papan");
});

test("penyimpanan nama kustom: bersih, tahan tanpa gudang, nama kosong = hapus", async (t) => {
  const {
    KUNCI_NAMA_BERKAS,
    bacaNamaBerkas,
    namaBerkasTersimpan,
    simpanNamaBerkas,
  } = await import(`../src/modul/berkas/gantiNama.js`);
  const simpanan = new Map();
  globalThis.localStorage = {
    getItem: (kunci) => (simpanan.has(kunci) ? simpanan.get(kunci) : null),
    setItem: (kunci, nilai) => simpanan.set(kunci, String(nilai)),
    removeItem: (kunci) => simpanan.delete(kunci),
  };
  t.after(() => delete globalThis.localStorage);

  assert.equal(KUNCI_NAMA_BERKAS, "maestro-chess:berkas:nama:v1");
  assert.deepEqual(bacaNamaBerkas(), {}, "belum ada apa pun = peta kosong");

  // Trim + batas 80 karakter; nama kosong menghapus entri.
  assert.deepEqual(simpanNamaBerkas("berkas:main-catur", "  nanda  "), {
    "berkas:main-catur": "nanda",
  });
  assert.equal(namaBerkasTersimpan("berkas:main-catur"), "nanda");
  assert.equal(namaBerkasTersimpan("berkas:play-bots"), null);
  const panjang = simpanNamaBerkas("berkas:play-bots", "x".repeat(120));
  assert.equal(panjang["berkas:play-bots"].length, 80, "nama dipotong ke 80");
  assert.deepEqual(
    simpanNamaBerkas("berkas:main-catur", "   "),
    { "berkas:play-bots": "x".repeat(80) },
    "nama kosong = hapus entri itu saja",
  );

  // Kunci objek jahat tidak pernah masuk peta.
  assert.equal(simpanNamaBerkas("__proto__", "jahat"), null);
  assert.equal({}.jahat, undefined, "prototype tidak dicemari");

  // JSON rusak tidak melempar; tanpa localStorage pun aman.
  simpanan.set(KUNCI_NAMA_BERKAS, "{bukan json");
  assert.deepEqual(bacaNamaBerkas(), {});
  delete globalThis.localStorage;
  assert.deepEqual(bacaNamaBerkas(), {});
  assert.equal(simpanNamaBerkas("berkas:main-catur", "x"), null);
  assert.equal(namaBerkasTersimpan("berkas:main-catur"), null);
});

test("tombol ubah membuka dialog rename persis spec mock", async (t) => {
  // localStorage tiruan: modul gantiNama menulis peta id -> nama di sini.
  const simpanan = new Map();
  globalThis.localStorage = {
    getItem: (kunci) => (simpanan.has(kunci) ? simpanan.get(kunci) : null),
    setItem: (kunci, nilai) => simpanan.set(kunci, String(nilai)),
    removeItem: (kunci) => simpanan.delete(kunci),
  };
  t.after(() => delete globalThis.localStorage);

  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-filter-main");
  assert.equal(layar.elemen("file-dialog").length, 0, "dialog tertutup awal");

  await layar.tekan("file-aksi-ubah");
  const dialog = layar.tombol("file-dialog");
  assert.ok(dialog, "pensil membuka dialog");
  assert.equal(dialog.props.role, "dialog");
  assert.equal(String(dialog.props["aria-modal"]), "true");
  assert.equal(dialog.props["aria-labelledby"], "file-dialog-judul");
  assert.equal(
    layar.tombol("file-dialog-judul").children.join(""),
    "analisa.file.ubahJudul",
  );

  // Input terisi nama berkas yang sedang terpilih.
  const kolom = layar.tombol("file-dialog-nama");
  assert.equal(kolom.props.value, "Main Catur");
  assert.equal(kolom.props.placeholder, "analisa.file.ubahNamaTahan");

  // lima kartu tipe, satu terpilih (kategori berkas = partai).
  const kartu = layar.kelas("file-dialog-kartu");
  assert.deepEqual(
    kartu.map((node) => node.props["data-uji"]),
    [
      "file-dialog-tipe-partai",
      "file-dialog-tipe-repertoar",
      "file-dialog-tipe-turnamen",
      "file-dialog-tipe-tekaTeki",
      "file-dialog-tipe-lainnya",
    ],
  );
  assert.deepEqual(
    kartu.map((node) => node.props["aria-pressed"]),
    [true, false, false, false, false],
  );

  const form = () => layar.view.root.findAll((n) => n.type === "form")[0];
  const kosong = { preventDefault: () => {} };
  const raba = (node) =>
    (node.children ?? [])
      .map((anak) => (typeof anak === "string" ? anak : raba(anak)))
      .join("");
  const kabar = () => {
    const node = layar.tombol("file-kabar-dialog");
    return node ? raba(node) : "";
  };

  /*
   * Nama kosong -> kabar "wajib diisi", dialog tetap terbuka, tidak ada tulis.
   * Kabarnya lewat <Notifikasi> bersama (halaman tidak punya timer sendiri),
   * jadi validasi ini tidak bisa diam-diam jadi toast karangan sendiri.
   */
  await layar.ketikUji("file-dialog-nama", "  ");
  TestRenderer.act(() => form().props.onSubmit(kosong));
  assert.match(kabar(), /analisa[.]file[.]ubahWajib/);
  assert.equal(layar.elemen("file-dialog").length, 1);
  assert.equal(simpanan.size, 0, "validasi gagal tidak menulis apa pun");

  // Ganti tipe: kartu lain jadi terpilih (state visual seperti mock).
  await layar.tekan("file-dialog-tipe-repertoar");
  assert.deepEqual(
    layar.kelas("file-dialog-kartu").map((n) => n.props["aria-pressed"]),
    [false, true, false, false, false],
  );

  // Rename nyata: tersimpan + langsung terlihat di kepala kanan dan pill.
  await layar.ketikUji("file-dialog-nama", "nanda");
  TestRenderer.act(() => form().props.onSubmit(kosong));
  assert.deepEqual(JSON.parse(simpanan.get("maestro-chess:berkas:nama:v1")), {
    "berkas:main-catur": "nanda",
  });
  assert.equal(layar.tombol("file-rinci-judul").children.join(""), "nanda");
  const pill = layar.kelas("file-pill")[0];
  assert.ok(pill, "pill harus ada");
  assert.equal(
    pill
      .findAll((n) => n.props.className === "file-pill-nama")[0]
      .children.join(""),
    "nanda",
    "pill ikut memakai label kustom",
  );
  // Rename berhasil: dialog menutup, kabarnya tetap terbaca di layar.
  assert.equal(
    layar.elemen("file-dialog").length,
    0,
    "dialog menutup setelah simpan",
  );
  // (stub t hanya mengembalikan kunci, jadi isian {nama} tidak ikut terisi.)
  assert.match(kabar(), /analisa[.]file[.]ubahTersimpan/);
  // (stub t mengembalikan kunci, jadi isian {nama} tidak ikut terisi.)
  assert.equal(layar.tombol("file-rinci-judul").children.join(""), "nanda");

  // Eskalasi a11y: Esc + klik latar ikut menutup (tersambung di sumber).
  const sumber = baca("../src/halaman/File/komponen/DialogUbahBerkas.jsx");
  assert.match(sumber, /"Escape"/);
  /*
   * Escape layar kerja dipakai "kembali dari layar" (areaKerja.jsx) dan hanya
   * menghormati event yang sudah dicegah; dialog harus mencegahnya lebih dulu
   * lewat pendengar capture, kalau tidak menutup dialog = keluar dari File.
   */
  assert.match(sumber, /event\.preventDefault\(\)/);
  assert.match(sumber, /addEventListener\("keydown", tangani, true\)/);
  assert.match(sumber, /role="dialog"/);
  assert.match(sumber, /aria-modal/);
  assert.match(sumber, /aria-labelledby/);

  // Dialog dibuka lagi memakai nama kustom, bukan label kamus.
  await layar.tekan("file-aksi-ubah");
  assert.equal(layar.tombol("file-dialog-nama").props.value, "nanda");
  await layar.tekan("file-dialog-samar");
  assert.equal(layar.elemen("file-dialog").length, 0, "klik latar menutup");
  // X juga menutup (tanpa menulis apa pun).
  await layar.tekan("file-aksi-ubah");
  await layar.tekan("file-dialog-tutup");
  assert.equal(layar.elemen("file-dialog").length, 0);
  assert.deepEqual(
    JSON.parse(simpanan.get("maestro-chess:berkas:nama:v1")),
    { "berkas:main-catur": "nanda" },
    "menutup dialog tidak mengubah nama",
  );
});

test("gaya dialog mengunci angka mock", () => {
  const css = baca("../src/halaman/File/file.css");
  assert.match(
    css,
    /\.file-layar \.file-dialog \{[\s\S]*?max-width: 760px;[\s\S]*?padding: 24px 28px;[\s\S]*?background-color: #16181d;[\s\S]*?border: 1px solid #262930;[\s\S]*?border-radius: 10px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-dialog-judul \{[\s\S]*?font-size: 20px;[\s\S]*?font-weight: 400/,
  );
  assert.match(
    css,
    /\.file-layar \.file-dialog-masukan \{[\s\S]*?padding: 12px 14px;[\s\S]*?background-color: #21242b;[\s\S]*?border: 1px solid #353942;[\s\S]*?border-radius: 6px;[\s\S]*?font-size: 15px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-dialog-masukan:focus \{[\s\S]*?border-color: #81b64c;[\s\S]*?box-shadow: 0 0 0 2px rgba\(129, 182, 76, 0\.2\)/,
  );
  assert.match(
    css,
    /\.file-layar \.file-dialog-tipe \{[^}]*grid-template-columns: repeat\(3, 1fr\);[^}]*gap: 16px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-dialog-kartu \{[\s\S]*?height: 68px;[\s\S]*?border: 1\.5px solid #353942;[\s\S]*?border-radius: 8px;[\s\S]*?font-size: 15px/,
  );
  assert.match(
    css,
    /\.file-layar \.file-dialog-kartu\.aktif \{[\s\S]*?border: 2px solid #81b64c;[\s\S]*?color: #fff;[\s\S]*?font-weight: 500/,
  );
  assert.match(
    css,
    /\.file-layar \.file-dialog-kirim \{[\s\S]*?width: 100%;[\s\S]*?padding: 13px;[\s\S]*?background-color: #81b64c;[\s\S]*?font-weight: 600/,
  );
  assert.match(
    css,
    /@media \(max-width: 600px\)[\s\S]*?\.file-layar \.file-dialog-tipe \{[^}]*grid-template-columns: repeat\(2, 1fr\)/,
  );
  /* CSP ekspor statis: dialog tidak boleh menulis atribut style. */
  const sumber = baca("../src/halaman/File/komponen/DialogUbahBerkas.jsx");
  assert.doesNotMatch(sumber, /style=\{\{/, "tanpa style inline pada dialog");
  /*
   * Kabar dialog bukan toast karangan sendiri: komponen ini hanya melepas
   * objek {teks, jenis} ke layar, dan File.jsx yang memasang Notifikasi
   * bersama (aturan src/components/ui/INTERAKSI.md).
   */
  assert.match(sumber, /onKabar[(]/);
  assert.doesNotMatch(sumber, /setTimeout/, "dialog tidak menulis timer kabar");
  assert.match(
    baca("../src/halaman/File/File.jsx"),
    /<Notifikasi[\s\S]*?pesan=\{kabar\}/,
  );
});

test("papan + notasi dipaksa ke dasar panel kanan, tidak naik saat atas kosong", () => {
  const css = baca("../src/halaman/File/file.css");

  /* Semua blok di atas viewer punya tinggi TETAP (flex 0 0 auto): isi panjang
     atau kosong tidak mengubah tingginya, jadi satu-satunya ruang yang bisa
     berubah adalah ruang kosong antara penanda dan viewer. */
  for (const kelas of [
    "file-rinci-kepala",
    "file-aksi-bar",
    "file-partai-aktif",
  ]) {
    assert.match(
      css,
      new RegExp(`\\.file-layar \\.${kelas} \\{[^}]*flex: 0 0 auto`),
      `${kelas} tidak boleh ikut mengisi sisa tinggi`,
    );
  }

  /* .file-bawah: tinggi unit tetap + margin-top auto = dasar blok menempel
     tepi bawah panel. flex TIDAK 1 1 0 lagi, karena kalau ikut sisa tinggi
     maka papan jatuh ke atas (ruang kosong pindah ke bawah papan). */
  assert.match(
    css,
    /\.file-layar \.file-bawah \{[^}]*flex: 0 1 auto;[^}]*height: 300px;[^}]*min-height: 260px;[^}]*margin-top: auto/,
  );
  assert.doesNotMatch(
    css,
    /\.file-layar \.file-bawah \{[^}]*flex: 1 1 0/,
    "viewer tidak lagi menjadi blok pengisi sisa tinggi",
  );
  /* Isi strip dirapatkan ke bawah: papan sejajar dasar kotak notasi. */
  assert.match(css, /\.file-layar \.file-bawah \{[^}]*align-items: flex-end/);
  assert.match(css, /\.file-layar \.file-papan \{[^}]*align-self: flex-end/);
  /* margin-top auto hanya bekerja pada induk flex column setinggi panel. */
  assert.match(
    css,
    /\.file-layar \.file-rinci \{[^}]*flex-direction: column;[^}]*flex: 1;[^}]*min-height: 0/,
  );
  /* Mode kolom laptop ikut dipaksa ke bawah (unit 412px), ponsel justru
     dilepas supaya panel yang digulung tidak menyisakan lubang kosong. */
  assert.match(
    css,
    /@media \(max-width: 1300px\)[\s\S]*?\.file-layar \.file-bawah \{[^}]*height: 412px;[^}]*min-height: 260px;[^}]*margin-top: auto/,
  );
  assert.match(
    css,
    /@media \(max-width: 900px\)[\s\S]*?\.file-layar \.file-bawah \{[^}]*margin-top: 0/,
  );
});

test("notasi File mengalir horizontal: satu langkah per baris dilarang", () => {
  const css = baca("../src/halaman/File/file.css");

  /* Kotak notasi adalah blok aliran, BUKAN kolom flex: kalau kolom, setiap
     kelompok langkah dipaksa ke barisnya sendiri dan sisi kanan kotak kosong
     sementara partai panjang kehabisan tempat. */
  assert.match(css, /\.file-layar \.file-notasi \{[^}]*display: block/);
  assert.doesNotMatch(
    css,
    /\.file-layar \.file-notasi \{[^}]*flex-direction: column/,
    "moves-box tidak lagi menumpuk baris ke bawah",
  );
  /* Kelompok langkah = chip inline yang tidak boleh terbelah kolom. */
  assert.match(
    css,
    /\.file-layar \.file-notasi-baris \{[^}]*display: inline-flex;[\s\S]*?white-space: nowrap;[\s\S]*?vertical-align: top/,
  );
  assert.match(
    css,
    /\.file-layar \.file-notasi-baris \{[^}]*margin: 0 10px 0 0/,
    "jarak antarkelompok langkah lebih lebar daripada jarak dalam kelompok",
  );
  assert.doesNotMatch(
    css,
    /\.file-layar \.file-notasi-baris \{[^}]*grid-template-columns/,
    "bukan grid tiga kolom per baris lagi",
  );
  /* Tingginya tetap, jadi aliran tetap menggulung di dirinya sendiri. */
  assert.match(css, /\.file-layar \.file-notasi \{[^}]*overflow: hidden auto/);
  assert.match(css, /\.file-layar \.file-notasi \{[^}]*line-height: 22px/);

  /* Struktur DOM tidak berubah: nomor + SAN per kelompok, urutan sama. */
  const jsx = baca("../src/halaman/File/File.jsx");
  assert.match(jsx, /className="file-notasi-baris"/);
  assert.match(jsx, /className="file-notasi-nomor"/);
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
  /* Aksen layar File = hijau identitas proyek, bukan biru. */
  assert.match(css, /--file-aksen: #81b64c/);
  assert.match(css, /--file-aksen-lencana: #81b64c/);
  assert.match(css, /--file-aksen-hover: #8ec456/);
  assert.match(css, /--file-pill-aktif: rgba\(129, 182, 76, 0\.22\)/);
  assert.doesNotMatch(
    css,
    /#228be6|#1971c2|rgba\(25, 113, 194/,
    "tidak ada sisa biru pada token/aturan layar File",
  );
  const gayaPanel = baca("../src/components/ui/gayaPanel.js");
  const global = baca("../src/app/globals.css");
  assert.match(
    gayaPanel,
    /bg-\[#81b64c\][^"]*text-\[#121212\]/,
    "sumber hijau proyek",
  );
  assert.match(
    global,
    /--backgroundBoxBoxHighlighted: #81b64c/,
    "sumber hijau proyek",
  );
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
  /* Riwayat (kini di kiri) = satu-satunya blok tumbuh panel kiri: basis 0 +
     gulir internal, jumlah partai berapa pun tidak mengubah tinggi panel. */
  assert.match(
    css,
    /\.file-layar \.file-riwayat \{[^}]*flex: 1 1 0;[^}]*min-height: 0;[\s\S]*?border-top: 1px solid var\(--file-garis\)/,
  );
  assert.match(
    css,
    /\.file-layar \.file-riwayat-kosong \{[^}]*color: var\(--file-teks-remang\)/,
  );
  assert.match(css, /\.file-layar \.file-partai \{[^}]*overflow-y: auto/);
  assert.doesNotMatch(
    css,
    /\.file-layar \.file-baris \{/,
    "gaya baris berkas ikut dihapus",
  );
  assert.match(css, /\.file-layar \.file-partai-indeks \{[^}]*min-width: 14px/);
  /* Daerah viewer = unit 300px (atap bawah 260px) yang DIPAKSA ke dasar panel
     kanan; papan 280px persegi terkunci via container query. */
  assert.match(
    css,
    /\.file-layar \.file-bawah \{[^}]*flex: 0 1 auto;[^}]*height: 300px;[^}]*min-height: 260px;[^}]*margin-top: auto;[\s\S]*?gap: 10px;[\s\S]*?padding: 10px/,
  );
  /* Baris penanda partai: satu baris 32px non-interaktif, bukan daftar. */
  assert.match(
    css,
    /\.file-layar \.file-partai-aktif \{[\s\S]*?min-height: 32px;[\s\S]*?border-bottom: 1px solid var\(--file-garis\)/,
  );
  assert.doesNotMatch(
    css,
    /\.file-layar \.file-partai-aktif[^{]*,[\s\S]*?cursor: pointer/,
    "penanda tidak mengaku bisa diklik",
  );
  assert.match(
    css,
    /\.file-layar \.file-papan \{[^}]*align-self: flex-end;[\s\S]*?aspect-ratio: 1 \/ 1/,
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
  assert.match(
    css,
    /\.file-layar \.file-partai-baris \{[^}]*min-height: 32px;[\s\S]*?background-color: transparent/,
  );
  assert.match(
    css,
    /\.file-layar \.file-partai-baris\[aria-pressed="true"\] \{[^}]*background-color: var\(--file-terpilih\)/,
  );
  assert.match(
    css,
    /\.file-layar \.file-pill-nama \{[^}]*text-overflow: ellipsis/,
  );
  assert.match(css, /@media \(max-width: 1300px\)/);
  assert.match(css, /@media \(max-width: 900px\)/);
  /* Ponsel juga dibatasi: daftar dan kotak notasi tidak tumbuh tanpa batas. */
  assert.match(
    css,
    /@media \(max-width: 900px\)[\s\S]*\.file-layar \.file-riwayat \{[^}]*max-height: min\(56vh, 460px\)/,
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
    baca("../src/halaman/File/komponen/DialogUbahBerkas.jsx"),
    // Panel navigasi berkas (pohon kiri + kartu kanan) ikut dikunci paritasnya.
    baca("../src/halaman/File/komponen/PanelNavigasi.jsx"),
    baca("../src/halaman/File/komponen/LayarBerkas.jsx"),
    baca("../src/halaman/File/komponen/DialogBuat.jsx"),
    baca("../src/modul/berkas/pohon.js"),
    baca("../src/modul/berkas/bukaAksi.js"),
  ].join("\n");
  const dipakai = new Set([
    ...[...sumber.matchAll(/label\("([a-zA-Z]+)"\)/g)].map((cocok) => cocok[1]),
    ...[...sumber.matchAll(/"analisa\.file\.([a-zA-Z]+)"/g)].map(
      (cocok) => cocok[1],
    ),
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

/* ==========================================================================
   PANEL NAVIGASI BERKAS (audit Files en-croissant, 2026-12-21)
   --------------------------------------------------------------------------
   Yang dijaga kelompok tes ini: pohon kiri = pencarian + chip tipe tunggal +
   baris (klik pilih, klik ganda buka, context menu dua item, drag-drop beserta
   sidecar, hotkey Delete -> konfirmasi), kartu kanan = kepala berkas dengan
   DUA tombol aksi, baris partai sebagai pemilih pratinjau, papan view-only.
   Sengaja TIDAK ada: tombol ekspor dan tombol hapus partai — keduanya memang
   tidak dirender di halaman Files upstream (`GameSelector.tsx:148-158` prop
   `deleteGame` tidak diteruskan).
   ========================================================================== */

const POHON_AKAR = {
  versi: 1,
  folder: [{ id: "fol:t1", nama: "Turnamen", induk: null }],
  berkas: [
    {
      id: "ber:a",
      nama: "Maret",
      induk: "fol:t1",
      metadata: { tipe: "partai", tags: [] },
      pgn: PGN_DUA_NAV,
      waktuBuat: 1_700_000_200_000,
    },
    {
      id: "ber:b",
      nama: "Kosong",
      induk: null,
      metadata: { tipe: "repertoar", tags: [] },
      pgn: "",
      waktuBuat: 1_700_000_100_000,
    },
  ],
};

function simpanPohon(nilai = POHON_AKAR) {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (kunci) => (data.has(kunci) ? data.get(kunci) : null),
    setItem: (kunci, isi) => data.set(kunci, String(isi)),
    removeItem: (kunci) => data.delete(kunci),
  };
  if (nilai !== null)
    data.set("maestro-chess:berkas:pohon:v1", JSON.stringify(nilai));
  return data;
}

const bacaPohonMentah = (data) =>
  JSON.parse(
    data.get("maestro-chess:berkas:pohon:v1") ?? '{"berkas":[],"folder":[]}',
  );

test("pohon kiri: folder dan berkas dari penyimpanan, kelompok ditandai bawaan", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  void data;
  const layar = await pasang();
  t.after(layar.tutup);

  assert.deepEqual(
    layar.kelas("file-tree-baris").map((node) => node.props["data-jenis"]),
    ["bawaan", "bawaan", "bawaan", "folder", "berkas"],
    "kelompok riwayat dulu, lalu folder, lalu berkas akar (berkas dalam folder belum tampil: folder ditutup)",
  );
  const folder = layar.tombol("file-tree-baris-folder-fol:t1");
  assert.equal(folder.props["aria-expanded"], false);
  await layar.tekan("file-tree-panah-fol:t1");
  assert.equal(
    layar.tombol("file-tree-baris-berkas-ber:a").props["data-jenis"],
    "berkas",
    "folder terbuka memperlihatkan isinya",
  );
});

test("klik berkas menampilkan kartunya: kepala, dua tombol, pemilih partai, papan", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);

  await layar.tekan("file-tree-baris-berkas-ber:b");
  assert.equal(
    layar.tombol("file-ruas-judul").children.join(""),
    "Kosong",
    "kepala kartu menampilkan nama berkas",
  );
  assert.equal(layar.elemen("file-ruas-buka").length, 1);
  assert.equal(layar.elemen("file-ruas-sunting").length, 1);
  assert.equal(
    layar.elemen("file-ruas-buka")[0].props.disabled,
    true,
    "berkas tanpa partai tidak bisa dibuka",
  );
  for (const uji of ["file-ruas-ekspor", "file-ruas-hapus-partai"])
    assert.equal(
      layar.elemen(uji).length,
      0,
      `${uji} tidak ada di alur target`,
    );

  await layar.tekan("file-tree-panah-fol:t1");
  await layar.tekan("file-tree-baris-berkas-ber:a");
  assert.deepEqual(
    layar
      .kelas("file-ruas-partai")
      .map((node) => node.props["data-uji"].replace("file-ruas-partai-", "")),
    ["0", "1"],
    "satu baris per partai dalam berkas",
  );
  assert.equal(
    layar.elemen("file-papan").length,
    1,
    "papan pratinjau dirender",
  );
  assert.equal(
    layar.kelas("file-ruas-notasi-klik").length,
    3,
    "notasi jalur utama partai pertama: e4 e5 Nf3",
  );
});

test("pemilih partai memindahkan papan dan notasi; kontrol langkah membatasi ply", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-panah-fol:t1");
  await layar.tekan("file-tree-baris-berkas-ber:a");

  const san = () =>
    layar.kelas("file-ruas-notasi-klik").map((node) => node.children.join(""));
  assert.deepEqual(
    san(),
    ["e4", "e5", "Nf3"],
    "partai pertama: jalur utamanya",
  );
  await layar.tekan("file-ruas-partai-1");
  assert.deepEqual(
    san(),
    ["d4", "d5"],
    "partai kedua memindahkan papan DAN notasi ke partai itu",
  );
  assert.equal(layar.tombol("file-ruas-partai-1").props["aria-pressed"], true);

  await layar.tekan("file-ruas-langkah-maju");
  const aktif = layar
    .kelas("file-ruas-notasi-klik")
    .filter((node) => node.props.className.includes("aktif"))
    .map((node) => node.props["data-uji"]);
  assert.deepEqual(
    aktif,
    ["file-ruas-notasi-1"],
    "satu ply maju = langkah pertama",
  );

  await layar.tekan("file-ruas-langkah-awal");
  assert.equal(
    layar
      .kelas("file-ruas-notasi-klik")
      .filter((node) => node.props.className.includes("aktif")).length,
    0,
    "kembali ke posisi awal: belum ada langkah aktif",
  );
  assert.equal(
    layar.tombol("file-ruas-langkah-awal").props.disabled,
    true,
    "kontrol non-aktif di tepi jalur",
  );
});

test("klik ganda dan menu kanan sama-sama memanggil pembuka papan dengan PGN partai", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-panah-fol:t1");

  const baris = () => layar.tombol("file-tree-baris-berkas-ber:a");
  TestRenderer.act(() => {
    baris().props.onDoubleClick();
  });
  assert.equal(layar.panggilan.bukaPapan.length, 1);
  assert.match(layar.panggilan.bukaPapan[0].pgn, /\[White "Anand"\]/);

  // Klik kanan: tepat dua item (Buka / Hapus), seperti DirectoryTree upstream.
  TestRenderer.act(() => {
    baris().props.onContextMenu({ preventDefault: () => {} });
  });
  assert.deepEqual(
    layar
      .kelas("file-tree-menu")
      .flatMap((menu) =>
        (menu.children ?? [])
          .filter(Boolean)
          .map((item) => item.props["data-uji"]),
      ),
    ["file-tree-menu-buka", "file-tree-menu-hapus"],
  );
  TestRenderer.act(() => {
    layar
      .tombol("file-tree-menu-hapus")
      .props.onClick({ stopPropagation: () => {} });
  });
  assert.equal(
    layar.tombol("file-tree-hapus-teks").children.join(""),
    "analisa.file.navHapusTeks",
    "hapus selalu lewat konfirmasi, tidak pernah langsung",
  );
});

test("hotkey Delete mengonfirmasi dulu, baru benar-benar membuang berkas", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  const pohon = () => bacaPohonMentah(data);

  const kotak = () => layar.tombol("file-tree-pohon");
  TestRenderer.act(() => {
    kotak().props.onKeyDown({ key: "Delete", preventDefault: () => {} });
  });
  assert.equal(
    layar.elemen("file-tree-hapus").length,
    0,
    "tanpa pilihan tidak ada dialog hapus",
  );

  await layar.tekan("file-tree-baris-berkas-ber:b");
  TestRenderer.act(() => {
    kotak().props.onKeyDown({ key: "Delete", preventDefault: () => {} });
  });
  assert.equal(layar.elemen("file-tree-hapus").length, 1);
  TestRenderer.act(() => {
    layar.tombol("file-tree-hapus-batal").props.onClick();
  });
  assert.equal(pohon().berkas.length, 2, "batal tidak menghapus apa pun");

  TestRenderer.act(() => {
    kotak().props.onKeyDown({ key: "Delete", preventDefault: () => {} });
  });
  TestRenderer.act(() => {
    layar.tombol("file-tree-hapus-konfirmasi").props.onClick();
  });
  assert.deepEqual(
    pohon().berkas.map((item) => item.id),
    ["ber:a"],
  );
  assert.equal(
    layar.elemen("file-ruas-judul").length,
    0,
    "berkas yang baru dihapus tidak lagi menampilkan kartunya",
  );
});

test("bawaan tidak bisa dihapus: hotkey hanya memberi kabar", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  TestRenderer.act(() => {
    layar.tombol("file-tree-baris-bawaan-main").props.onClick({
      preventDefault: () => {},
      stopPropagation: () => {},
    });
  });
  TestRenderer.act(() => {
    layar
      .tombol("file-tree-pohon")
      .props.onKeyDown({ key: "Delete", preventDefault: () => {} });
  });
  assert.equal(
    layar.elemen("file-tree-hapus").length,
    0,
    "kelompok bawaan tidak pernah masuk dialog hapus",
  );
  assert.equal(bacaPohonMentah(data).berkas.length, 2, "pohon tidak berubah");
  assert.equal(layar.elemen("file-kabar-dialog").length, 1);
});

test("drag-drop memindah berkas ke folder beserta metadata tipe-nya", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  const event = { preventDefault: () => {}, stopPropagation: () => {} };

  TestRenderer.act(() => {
    layar.tombol("file-tree-baris-berkas-ber:b").props.onDragStart({
      ...event,
      dataTransfer: { effectAllowed: "" },
    });
  });
  TestRenderer.act(() => {
    layar.tombol("file-tree-baris-folder-fol:t1").props.onDrop(event);
  });
  const pindah = bacaPohonMentah(data).berkas.find(
    (item) => item.id === "ber:b",
  );
  assert.equal(pindah.induk, "fol:t1", "berkas masuk folder tujuan");
  assert.equal(
    pindah.metadata.tipe,
    "repertoar",
    "sidecar metadata ikut pindah",
  );
  assert.equal(
    layar.tombol("file-tree-baris-folder-fol:t1").props["aria-expanded"],
    true,
    "folder tujuan terbuka otomatis",
  );
});

test("bikin berkas baru dari tombol kepala: dialog, validasi, lalu terpilih", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  const kosong = { preventDefault: () => {} };
  const form = () => layar.view.root.findAll((n) => n.type === "form")[0];
  const raba = (node) =>
    (node.children ?? [])
      .map((anak) => (typeof anak === "string" ? anak : raba(anak)))
      .join("");
  const kabar = () => {
    const node = layar.tombol("file-kabar-dialog");
    return node ? raba(node) : "";
  };

  await layar.tekan("file-aksi-berkas");
  assert.equal(layar.elemen("file-tree-dialog").length, 1);
  await layar.ketikUji("file-tree-dialog-nama", "");
  TestRenderer.act(() => form().props.onSubmit(kosong));
  assert.match(kabar(), /analisa[.]file[.]navNamaWajib/);
  assert.equal(
    layar.elemen("file-tree-dialog").length,
    1,
    "dialog tetap terbuka",
  );

  await layar.ketikUji("file-tree-dialog-nama", "  Analisasisi  ");
  await layar.tekan("file-tree-dialog-tipe-turnamen");
  TestRenderer.act(() => form().props.onSubmit(kosong));
  const baru = bacaPohonMentah(data).berkas.at(-1);
  assert.equal(baru.nama, "Analisasisi", "nama dirapikan sebelum disimpan");
  assert.equal(baru.metadata.tipe, "turnamen");
  assert.equal(baru.pgn, "", "isi PGN tidak dikarang saat bikin berkas");
  assert.equal(layar.elemen("file-tree-dialog").length, 0);
  assert.equal(
    layar.tombol("file-ruas-judul").children.join(""),
    "Analisasisi",
  );
  assert.match(kabar(), /analisa[.]file[.]navBerkasDibuat/);

  // Nama kembar ditolak (upstream tidak memeriksa ini — kelemahan yang tidak ditiru).
  await layar.tekan("file-aksi-berkas");
  await layar.ketikUji("file-tree-dialog-nama", "analisasisi");
  TestRenderer.act(() => form().props.onSubmit(kosong));
  assert.match(kabar(), /analisa[.]file[.]navNamaKembar/);
  assert.equal(bacaPohonMentah(data).berkas.length, 3);
});

test("bikin folder baru muncul di pohon dan bisa dihapus beserta isinya", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  const kosong = { preventDefault: () => {} };
  const form = () => layar.view.root.findAll((n) => n.type === "form")[0];

  await layar.tekan("file-aksi-folder");
  await layar.ketikUji("file-tree-dialog-nama", "Latihan");
  TestRenderer.act(() => form().props.onSubmit(kosong));
  const idFolder = bacaPohonMentah(data).folder.at(-1).id;
  assert.equal(
    layar.tombol(`file-tree-baris-folder-${idFolder}`).props["data-jenis"],
    "folder",
  );

  // Kartu folder: keterangan jumlah item, tanpa tombol aksi.
  await layar.tekan(`file-tree-baris-folder-${idFolder}`);
  assert.equal(layar.elemen("file-folder-kartu").length, 1);
  assert.equal(layar.elemen("file-ruas-buka").length, 0);
  assert.equal(layar.elemen("file-ruas-sunting").length, 0);
  const raba = (node) =>
    (node.children ?? [])
      .map((anak) => (typeof anak === "string" ? anak : raba(anak)))
      .join("");
  const kartu = raba(layar.tombol("file-folder-kartu"));
  assert.match(kartu, /Latihan/, "nama folder tampil di kartu");
  assert.match(
    kartu,
    /analisa[.]file[.]ruasFolderIsi/,
    "folder menampilkan jumlah item, bukan tombol",
  );

  TestRenderer.act(() => {
    layar
      .tombol("file-tree-pohon")
      .props.onKeyDown({ key: "Delete", preventDefault: () => {} });
  });
  TestRenderer.act(() => {
    layar.tombol("file-tree-hapus-konfirmasi").props.onClick();
  });
  assert.deepEqual(
    bacaPohonMentah(data).folder.map((item) => item.nama),
    ["Turnamen"],
    "hanya folder yang dibuat yang hilang; isi penyimpanan lama tidak ikut",
  );
  assert.equal(
    layar.elemen(`file-tree-baris-folder-${idFolder}`).length,
    0,
    "baris folder hilang dari pohon",
  );
  assert.equal(
    layar.elemen("file-folder-kartu").length,
    0,
    "kartu folder yang dihapus tidak dibiarkan menggantung",
  );
});

test("chip tipe menyaring berkas dan bisa dilepas lagi", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-chip-repertoar");
  assert.deepEqual(
    layar
      .kelas("file-tree-baris")
      .filter((node) => node.props["data-jenis"] === "berkas")
      .map((node) => node.props["data-id"]),
    ["ber:b"],
    "hanya berkas bertipe repertoar yang tersisa",
  );
  assert.equal(
    layar.tombol("file-tree-chip-repertoar").props["aria-pressed"],
    true,
  );
  await layar.tekan("file-tree-chip-repertoar");
  assert.equal(
    layar.tombol("file-tree-chip-repertoar").props["aria-pressed"],
    false,
    "chip aktif ditekan lagi = lepas filter (satu filter tunggal)",
  );
});

test("pencarian pohon membuka folder dan tidak menyembunyikan induk berkas yang cocok", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.ketikPohon("Maret");
  assert.equal(
    layar.tombol("file-tree-baris-berkas-ber:a").props["data-jenis"],
    "berkas",
    "folder induk terbuka otomatis saat kueri aktif",
  );
  assert.equal(
    layar
      .kelas("file-tree-baris")
      .filter((node) => node.props["data-jenis"] === "berkas").length,
    1,
    "berkas lain tidak ikut muncul",
  );
  await layar.ketikPohon("");
  assert.equal(layar.elemen("file-tree-kosong-pesan").length, 0);
});

test("tanpa ruang kerja tab, aksi buka memberi kabar dan tidak membuat layar putih", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang({ ruangKerja: false });
  t.after(layar.tutup);
  await layar.tekan("file-tree-baris-berkas-ber:b");
  assert.equal(layar.tombol("file-ruas-judul").children.join(""), "Kosong");
  const raba = (node) =>
    (node.children ?? [])
      .map((anak) => (typeof anak === "string" ? anak : raba(anak)))
      .join("");
  TestRenderer.act(() => {
    layar.tombol("file-tree-baris-berkas-ber:b").props.onDoubleClick();
  });
  assert.match(
    raba(layar.tombol("file-kabar-dialog")),
    /analisa[.]file[.]ruasTanpaPartaiTeks/,
    "berkas kosong tidak berpura-pura bisa dibuka",
  );

  // Partai nyata + tanpa ruang kerja = kabar jujur, bukan layar putih.
  await layar.tekan("file-tree-panah-fol:t1");
  TestRenderer.act(() => {
    layar.tombol("file-tree-baris-berkas-ber:a").props.onDoubleClick();
  });
  assert.match(
    raba(layar.tombol("file-kabar-dialog")),
    /analisa[.]file[.]ruasBukaTanpaRuang/,
  );
});

test("pensil kartu berkas: ubah nama+tipe saja, isi PGN tidak disentuh", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-baris-berkas-ber:b");
  await layar.tekan("file-ruas-sunting");
  assert.equal(
    layar.tombol("file-dialog-judul").children.join(""),
    "analisa.file.ubahJudul",
    "kartu berkas memakai dialog metadata yang sudah dikunci tes",
  );
  await layar.ketikUji("file-dialog-nama", "Ganti Nama");
  await layar.tekan("file-dialog-tipe-tekaTeki");
  TestRenderer.act(() =>
    layar.view.root
      .findAll((n) => n.type === "form")[0]
      .props.onSubmit({
        preventDefault: () => {},
      }),
  );
  const sesudah = bacaPohonMentah(data).berkas.find(
    (item) => item.id === "ber:b",
  );
  assert.equal(sesudah.nama, "Ganti Nama");
  assert.equal(sesudah.metadata.tipe, "tekaTeki");
  assert.equal(sesudah.pgn, "", "metadata diubah tidak menulis isi PGN");
  assert.equal(
    layar.tombol("file-ruas-judul").children.join(""),
    "Ganti Nama",
    "kartu ikut berganti nama tanpa muat ulang",
  );
});

test("panel navigasi + kartu berkas menjaga batas ukuran dan scroll internal", () => {
  const css = baca("../src/halaman/File/file.css");
  const gaya = (kelas) =>
    new RegExp(`\\.file-layar \\.${kelas} \\{([^}]*)\\}`, "s").exec(css)?.[1] ??
    "";

  /*
   * Panel kiri punya DUA daerah yang bisa panjang (pohon + daftar riwayat):
   * blok pohon harus bisa menyusut (flex 0 1 auto + min-height 0) dan pohonnya
   * menggulung sendiri, supaya daftar riwayat tidak pernah terdorong keluar
   * layar — kontrak "tinggi layar = tinggi area kerja" yang sudah dijaga tes.
   */
  assert.match(gaya("file-tree"), /flex:\s*0 1 auto/);
  assert.match(gaya("file-tree"), /min-height:\s*0/);
  assert.match(gaya("file-tree-pohon"), /overflow-y:\s*auto/);
  assert.match(gaya("file-tree-pohon"), /flex:\s*1 1 0/);
  assert.match(gaya("file-tree-cari"), /height:\s*30px/);
  assert.match(gaya("file-tree-baris"), /height:\s*26px/);
  assert.match(gaya("file-tree-chip"), /overflow-x:\s*auto/);

  // Kartu kanan: kepala tetap, isi menggulung; daftar + notasi ada atapnya.
  assert.match(gaya("file-rua"), /overflow-y:\s*auto/);
  assert.match(gaya("file-rua"), /min-height:\s*0/);
  assert.match(gaya("file-ruas-daftar"), /max-height:\s*190px/);
  assert.match(gaya("file-ruas-notasi"), /max-height:\s*140px/);
  assert.match(gaya("file-ruas-tile-papan"), /width:\s*min\(240px, 100%\)/);
  assert.match(
    css,
    /\.file-layar \.file-ruas-notasi \{[\s\S]*?\n\}/,
    "notasi pratinjau punya aturan sendiri (bukan menumpang kelas daftar)",
  );

  /*
   * Tidak ada aturan baru di luar scope .file-layar, dan baris berkas lama
   * tidak boleh hidup lagi (tes gaya mengunci `.file-layar .file-baris {`).
   */
  assert.doesNotMatch(css, /\.file-layar \.file-baris \{/);
  const selektor = [
    ...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g),
  ]
    .flatMap((cocok) => cocok[1].split(","))
    .map((potong) => potong.trim())
    .filter(
      (potong) =>
        Boolean(potong) && !potong.startsWith("@") && !potong.includes("}"),
    );
  assert.deepEqual(
    selektor.filter((s) => !s.startsWith(".file-layar") && !/^from$/.test(s)),
    [],
    "gaya baru tetap ter-scope",
  );

  // CSP ekspor statis: nol atribut style inline di komponen baru.
  for (const berkas of [
    "../src/halaman/File/komponen/PanelNavigasi.jsx",
    "../src/halaman/File/komponen/LayarBerkas.jsx",
    "../src/halaman/File/komponen/DialogBuat.jsx",
  ])
    assert.doesNotMatch(
      baca(berkas),
      /\bstyle=\{/,
      `${berkas} tidak menulis gaya inline`,
    );
});

test("pohon tidak punya kendali ekspor/hapus partai maupun entri analisis palsu", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-baris-berkas-ber:b");
  const uji = layar.view.root
    .findAll((node) => typeof node.props["data-uji"] === "string")
    .map((node) => node.props["data-uji"]);
  for (const terlarang of [
    "file-ruas-ekspor",
    "file-ruas-hapus",
    "file-ruas-hapus-partai",
    "file-tree-hapus-partai",
    "file-tree-ekspor",
  ])
    assert.ok(!uji.includes(terlarang), `${terlarang} tidak dirender`);
  // Context menu berkas hanya Buka + Hapus (dua, seperti upstream).
  TestRenderer.act(() => {
    layar
      .tombol("file-tree-baris-berkas-ber:b")
      .props.onContextMenu({ preventDefault: () => {} });
  });
  assert.deepEqual(
    layar.view.root
      .findAll((node) =>
        /^file-tree-menu-(buka|hapus)$/.test(node.props["data-uji"] ?? ""),
      )
      .map((node) => node.props["data-uji"]),
    ["file-tree-menu-buka", "file-tree-menu-hapus"],
  );
});

test("tombol buka mengirim partai yang SEDANG dipratinjau, bukan selalu yang pertama", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-panah-fol:t1");
  await layar.tekan("file-tree-baris-berkas-ber:a");
  assert.equal(layar.elemen("file-ruas-partai-1").length, 1);

  await layar.tekan("file-ruas-partai-1");
  TestRenderer.act(() => {
    layar.tombol("file-ruas-buka").props.onClick();
  });
  assert.equal(layar.panggilan.bukaPapan.length, 1);
  assert.match(
    layar.panggilan.bukaPapan[0].pgn,
    /\[White "Nepo"\]/,
    "FileCard upstream membuka `gameNumber: page` — baris yang dipilih, bukan nomor satu",
  );
  assert.doesNotMatch(layar.panggilan.bukaPapan[0].pgn, /Anand/);
});

test("partai berjalan (hasil `*`) tetap boleh dibuka — aturan #1", async (t) => {
  simpanPohon({
    versi: 1,
    folder: [],
    berkas: [
      {
        id: "ber:berjalan",
        nama: "Masih jalan",
        induk: null,
        metadata: { tipe: "partai", tags: [] },
        pgn: '[Event "X"]\n[White "Putih"]\n[Black "Hitam"]\n[Result "*"]\n\n1. c4 c5 2. Nf3 *',
        waktuBuat: 1_700_000_300_000,
      },
    ],
  });
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-baris-berkas-ber:berjalan");
  assert.equal(layar.tombol("file-ruas-buka").props.disabled, false);
  TestRenderer.act(() => {
    layar.tombol("file-ruas-buka").props.onClick();
  });
  assert.match(layar.panggilan.bukaPapan[0].pgn, /2. Nf3 \*/);
});

test("tempel PGN mengisi berkas: jumlah, baris, papan — tanpa mengubah nama dan tipe", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-baris-berkas-ber:b");

  // Berkas repertoar kosong: hanya ada satu aksi tulis, dan papan belum muncul.
  assert.equal(layar.tombol("file-ruas-buka").props.disabled, true);
  assert.equal(layar.elemen("file-ruas-tempel").length, 1);
  assert.equal(layar.elemen("file-tree-tempel").length, 0);

  await layar.tekan("file-ruas-tempel");
  assert.equal(layar.elemen("file-tree-tempel").length, 1);
  await layar.ubah("file-tree-tempel-isi", PGN_DUA_NAV);
  TestRenderer.act(() => {
    layar.view.root
      .findAll((n) => n.type === "form")[0]
      .props.onSubmit({
        preventDefault: () => {},
      });
  });
  const sesudah = bacaPohonMentah(data).berkas.find(
    (item) => item.id === "ber:b",
  );
  assert.equal(
    sesudah.metadata.tipe,
    "repertoar",
    "tipe (sidecar) tidak ikut berubah",
  );
  assert.equal(sesudah.nama, "Kosong", "nama tidak ikut berubah");
  assert.match(sesudah.pgn, /\[White "Anand"\]/);
  assert.equal(
    layar.elemen("file-tree-tempel").length,
    0,
    "dialog menutup sendiri",
  );
  assert.equal(layar.elemen("file-ruas-partai-0").length, 1);
  assert.equal(layar.elemen("file-ruas-partai-1").length, 1);
  assert.equal(layar.elemen("file-papan").length, 1, "papan pratinjau muncul");
  assert.equal(layar.tombol("file-ruas-buka").props.disabled, false);
  const baris = layar
    .kelas("file-tree-baris")
    .find((node) => node.props["data-id"] === "ber:b");
  assert.deepEqual(
    baris
      .findAll((node) => node.props.className === "file-tree-baris-jumlah")
      .map((node) => node.children.join("")),
    ["2"],
    "badge jumlah pada baris pohon ikut bertambah — bukan hanya kartu kanannya",
  );
});

test("kepala kartu menandai tipe berkas dengan ikonnya sendiri", async (t) => {
  simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-baris-berkas-ber:b");
  // Node react-test-renderer bersifat hidup, jadi glif-nya disalin dulu.
  const glifRepertoar = () => {
    const node = layar.tombol("file-ruas-ikon");
    return [node.props["data-tipe"], node.children?.[0]?.type];
  };
  assert.equal(glifRepertoar()[0], "repertoar");
  const buku = glifRepertoar()[1];
  assert.ok(buku, "ikon tipe repertoar dirender");

  await layar.tekan("file-tree-panah-fol:t1");
  await layar.tekan("file-tree-baris-berkas-ber:a");
  assert.equal(layar.tombol("file-ruas-ikon").props["data-tipe"], "partai");
  assert.notEqual(
    glifRepertoar()[1],
    buku,
    "tipe berbeda memakai glyph berbeda (FileIcon.tsx upstream)",
  );
});

test("berkas baru dibuat di folder yang sedang dipilih, bukan selalu di akar", async (t) => {
  const data = simpanPohon();
  t.after(() => delete globalThis.localStorage);
  const layar = await pasang();
  t.after(layar.tutup);
  await layar.tekan("file-tree-baris-folder-fol:t1");
  await layar.tekan("file-aksi-berkas");
  await layar.ubah("file-tree-dialog-nama", "Di Dalam");
  TestRenderer.act(() => {
    layar.view.root
      .findAll((n) => n.type === "form")[0]
      .props.onSubmit({
        preventDefault: () => {},
      });
  });
  const baru = bacaPohonMentah(data).berkas.at(-1);
  assert.equal(
    baru.induk,
    "fol:t1",
    "sasarannya folder terpilih (utils/files.ts:114-144)",
  );
  assert.equal(
    layar.tombol("file-tree-baris-folder-fol:t1").props["aria-expanded"],
    true,
    "folder induk dibuka supaya hasilnya terlihat",
  );
  assert.equal(layar.tombol("file-ruas-judul").children.join(""), "Di Dalam");
});
