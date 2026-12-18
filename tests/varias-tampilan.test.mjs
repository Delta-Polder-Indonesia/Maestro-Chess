// Render layar Variants (hub + detail) dengan pemuat JSX repo: kartu katalog,
// navigasi hub↔detail, teks id/en, bidak komposit, tanda bukit, dan label
// aksesibilitas pratinjau.
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer from "react-test-renderer";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
import { VARIANTS, FAMILIES } from "../src/halaman/Variants/katalog.js";
import { teksVariants } from "../src/halaman/Variants/teks.js";

const { act } = TestRenderer;

// Bahasa dapat berpindah per kasus lewat variabel yang dibagikan mock.
let bahasa = "id";
const panggilanSuara = [];
const load = buatPemuatJsx(
  {
    "src/components/ui/index.js": {
      PanelLayar: ({ children }) => React.createElement("section", { "data-uji": "panel-layar" }, children),
    },
    "src/lib/i18n.jsx": {
      useI18n: () => ({ bahasa }),
    },
    // Uji tidak memutar bunyi; dipakai untuk memastikan langkah memang
    // mengirimkan fakta pindah ke pemutar suara repo.
    "src/lib/suara.js": {
      useSuara: () => ({
        mainkanLangkah: (pindah, game) => panggilanSuara.push({ pindah, game }),
      }),
    },
  },
  {
    "lucide-react": {
      ChevronLeft: (props) => React.createElement("svg", { "data-lucide": "chevron-left", ...props }),
    },
  },
);
const Variants = load("src/halaman/Variants/Variants.jsx").default;

function render(props) {
  let tree;
  act(() => {
    tree = TestRenderer.create(React.createElement(Variants, props));
  });
  return tree;
}

/** Render lalu biarkan efek (partai baru pada layar main) menyelesaikan janji. */
async function renderAsync(props) {
  let tree;
  await act(async () => {
    tree = TestRenderer.create(React.createElement(Variants, props));
  });
  await act(async () => {});
  return tree;
}

function teks(node) {
  return node.children.map((c) => (typeof c === "string" ? c : teks(c))).join("");
}

test("hub menampilkan empat kelompok dan 18 kartu dengan pratinjau tertutup aksesibilitas", () => {
  bahasa = "id";
  const tree = render();
  const kartu = tree.root.findAll((n) => n.props["data-uji"]?.startsWith("varian-kartu-"));
  assert.equal(kartu.length, VARIANTS.length);
  const judul = tree.root.findAll((n) => n.type === "h2").map((n) => teks(n));
  assert.deepEqual(
    judul,
    FAMILIES.map((k) => teksVariants.id.keluarga[k].nama),
    "judul kelompok berurutan mini→pieces→armies→rules",
  );
  for (const v of VARIANTS) {
    const kartuV = tree.root.findByProps({ "data-uji": `varian-kartu-${v.id}` });
    const buka = tree.root.findByProps({ "data-uji": `varian-buka-${v.id}` });
    assert.equal(buka.type, "button");
    assert.ok(teks(kartuV).includes(teksVariants.id.v[v.id].nama), `nama ${v.id}`);
  }
  // Pratinjau di kartu tersembunyi dari pembaca layar (nama sudah di teks kartu).
  for (const papan of tree.root.findAll((n) => n.props["data-uji"] === "varian-papan")) {
    assert.equal(papan.props["aria-hidden"], true);
    assert.equal(papan.props.role, undefined);
  }
  assert.ok(teks(tree.root.findByProps({ "data-uji": "panel-layar" })).includes(teksVariants.id.intro));
  act(() => tree.unmount());
});

test("kartu membuka detail dengan papan berlabel dan tombol kembali mengembalikan ke hub", async () => {
  bahasa = "id";
  const tree = render();
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-buka-capablanca" }).props.onClick();
  });
  const nama = tree.root.findByProps({ "data-uji": "varian-nama" });
  assert.equal(teks(nama), teksVariants.id.v.capablanca.nama);
  assert.equal(
    tree.root.findAll((n) => n.props["data-uji"]?.startsWith("varian-kartu-")).length,
    0,
    "kartu tidak terlihat saat detail terbuka",
  );
  const papan = tree.root.findByProps({ "data-uji": "varian-papan" });
  assert.equal(papan.props.role, "img");
  assert.equal(papan.props["aria-label"], `${teksVariants.id.v.capablanca.nama} — ${teksVariants.id.posisiAwal}`);
  // Legenda bidak khusus: arskup (A) dan kanselir (C).
  const legenda = teks(tree.root.findByType("ul"));
  assert.ok(legenda.includes(`A — ${teksVariants.id.bidak.archbishop}`));
  assert.ok(legenda.includes(`C — ${teksVariants.id.bidak.chancellor}`));
  // Tombol mulai bermain + catatan dua pemain menggantikan catatan tunda.
  assert.ok(teks(tree.root.findByProps({ "data-uji": "panel-layar" })).includes(teksVariants.id.duaPemain));
  assert.equal(tree.root.findByProps({ "data-uji": "varian-main-capablanca" }).props.onClick instanceof Function, true);
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-kembali" }).props.onClick();
  });
  assert.equal(tree.root.findAll((n) => n.props["data-uji"]?.startsWith("varian-kartu-")).length, VARIANTS.length);
  act(() => tree.unmount());
});

test("layar mengikuti bahasa aktif untuk judul, aturan, dan status", async () => {
  bahasa = "en";
  const tree = render();
  assert.ok(teks(tree.root.findByProps({ "data-uji": "panel-layar" })).includes(teksVariants.en.intro));
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-buka-atomic" }).props.onClick();
  });
  assert.equal(teks(tree.root.findByProps({ "data-uji": "varian-nama" })), teksVariants.en.v.atomic.nama);
  const isi = teks(tree.root.findByProps({ "data-uji": "panel-layar" }));
  assert.ok(isi.includes(teksVariants.en.v.atomic.aturan));
  assert.ok(isi.includes(teksVariants.en.duaPemain));
  act(() => tree.unmount());
  bahasa = "id";
});

test("bidak khusus dirender komposit: bidak dasar + lencana bertanda jenisnya", async () => {
  bahasa = "id";
  const tree = render();
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-buka-amazon" }).props.onClick();
  });
  // Amazon hitam di d8 (FEN rnbakbnr): dasar menteri + lencana kuda.
  const petak = tree.root.findByProps({ "data-petak": "d8" });
  const gambar = petak.findAll((n) => n.type === "img");
  const src = gambar.map((n) => n.props.src);
  assert.ok(src.some((s) => s?.endsWith("bidak/cburnett/bQ.svg")), `dasar menteri: ${src}`);
  assert.ok(src.some((s) => s?.endsWith("bidak/cburnett/bN.svg")), `lencana kuda: ${src}`);
  assert.equal(petak.findAll((n) => n.props["data-lencana"] === "amazon").length, 1);
  // Pion hitam tetap tanpa lencana.
  const pion = tree.root.findByProps({ "data-petak": "a7" });
  assert.equal(pion.findAll((n) => n.props["data-lencana"]).length, 0);
  act(() => tree.unmount());
});

test("King of the Hill menandai empat petak bukit pada pratinjau", async () => {
  bahasa = "id";
  const tree = render();
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-buka-kingofthehill" }).props.onClick();
  });
  const bertanda = tree.root
    .findAll((n) => n.props["data-tanda-bukit"])
    .map((n) => n.props["data-tanda-bukit"])
    .sort();
  assert.deepEqual(bertanda, ["d4", "d5", "e4", "e5"]);
  act(() => tree.unmount());
});

/* ── Layar main: dua pemain dengan klien aturan palsu ─────────────── */

const FEN_AWAL = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const FEN_SELEPAS = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

function snapPalsu(fen, sisa = {}) {
  return {
    fen,
    giliran: fen.split(" ")[1],
    ply: 0,
    langkah: [
      { dari: "e2", ke: "e4", promosi: null },
      { dari: "g1", ke: "f3", promosi: null },
    ],
    sans: [],
    terakhir: null,
    skak: [],
    selesai: false,
    hasil: null,
    seri: null,
    pat: false,
    insufisien: false,
    ...sisa,
  };
}

function klienPalsu(opsi = {}) {
  let gid = 0;
  const panggilan = [];
  let dibuat = 0;
  return {
    panggilan,
    get dibuat() {
      return dibuat;
    },
    async buat() {
      dibuat += 1;
      gid += 1;
      return { gid, snap: snapPalsu(opsi.fenAwal ?? FEN_AWAL, opsi.snapAwal) };
    },
    async langkah(id, uci) {
      panggilan.push({ id, uci });
      const dasar = opsi.snapSelepas
        ? snapPalsu(opsi.fenSelepas ?? FEN_SELEPAS, opsi.snapSelepas)
        : snapPalsu(FEN_SELEPAS, {
            ply: 1,
            sans: ["e4"],
            terakhir: { dari: "e2", ke: "e4" },
            langkah: [{ dari: "e7", ke: "e5", promosi: null }],
          });
      return { snap: dasar, pindah: opsi.pindah ?? { san: "e4", tangkap: null, rokade: null, promosi: null } };
    },
    async mundur() {
      return { snap: snapPalsu(opsi.fenAwal ?? FEN_AWAL, opsi.snapAwal) };
    },
    async hapus() {
      return true;
    },
  };
}

async function bukaLayarMain(tree, idVarian) {
  await act(async () => {
    tree.root.findByProps({ "data-uji": `varian-buka-${idVarian}` }).props.onClick();
  });
  await act(async () => {
    tree.root.findByProps({ "data-uji": `varian-main-${idVarian}` }).props.onClick();
  });
}

test("layar main membuat partai, menampilkan status, dan menjalankan langkah dua tahap", async () => {
  bahasa = "id";
  const fake = klienPalsu();
  panggilanSuara.length = 0;
  const tree = await renderAsync({ klien: fake });
  await bukaLayarMain(tree, "gardner");

  // Partai dibuat dengan nama mesin katalog dan status giliran tampil.
  assert.equal(fake.dibuat, 1);
  const status = tree.root.findByProps({ "data-uji": "varian-status" });
  assert.ok(teks(status).includes(teksVariants.id.main.giliran.replace("{warna}", teksVariants.id.main.putih)));
  assert.equal(status.props["data-nada"], "netral");
  assert.equal(tree.root.findByProps({ "data-uji": "varian-mundur" }).props.disabled, true, "mundur mati saat nol langkah");

  // Klik bidak lalu tujuan: petak terpilih, titik tujuan muncul, langkah terkirim.
  await act(async () => {
    tree.root.findByProps({ "data-petak": "e2" }).props.onClick();
  });
  const e2 = tree.root.findByProps({ "data-petak": "e2" });
  assert.equal(e2.props["aria-pressed"], true);
  // Titik tujuan menempel di petak tujuan (e4), bukan di petak terpilih.
  assert.ok(tree.root.findAll((n) => n.props["data-tujuan"]).length > 0, "titik tujuan tampil");
  await act(async () => {
    tree.root.findByProps({ "data-petak": "e4" }).props.onClick();
  });
  assert.deepEqual(fake.panggilan.map((p) => p.uci), ["e2e4"]);

  // Daftar langkah, giliran berbalik, dan suara menerima fakta pindah.
  const daftar = tree.root.findByProps({ "data-uji": "varian-daftar-langkah" });
  assert.ok(teks(daftar).includes("e4"));
  assert.ok(teks(tree.root.findByProps({ "data-uji": "varian-status" })).includes(teksVariants.id.main.hitam));
  assert.equal(panggilanSuara.length, 1);
  assert.equal(panggilanSuara[0].pindah.san, "e4");
  assert.equal(panggilanSuara[0].game.isGameOver(), false);

  // Mundur kembali; balik mengubah orientasi; partai baru bertanya dulu.
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-mundur" }).props.onClick();
  });
  assert.equal(fake.panggilan.length, 1, "mundur tidak memanggil langkah");
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-balik" }).props.onClick();
  });
  assert.equal(tree.root.findByProps({ "data-testid": "varian-papan" }).props["data-orientasi"], "b");
  const baru = tree.root.findByProps({ "data-uji": "varian-partai-baru" });
  await act(async () => {
    baru.props.onClick();
  });
  assert.ok(teks(tree.root.findByProps({ "data-uji": "varian-partai-baru" })).includes(teksVariants.id.main.konfirmasiBaru));
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-partai-baru" }).props.onClick();
  });
  assert.equal(fake.dibuat, 2, "konfirmasi kedua membuat partai baru");

  // Kembali ke detail menutup layar main (partai dibuang oleh hook).
  await act(async () => {
    tree.root.findByProps({ "data-uji": "varian-kembali-main" }).props.onClick();
  });
  assert.equal(tree.root.findAll((n) => n.props["data-testid"] === "varian-papan").length, 0, "papan main tertutup");
  assert.ok(tree.root.findByProps({ "data-uji": "varian-nama" }), "detail terbuka kembali");
  act(() => tree.unmount());
});

test("kemenangan tujuan menampilkan alasan dari modul akhir dan bunyi akhir", async () => {
  bahasa = "id";
  const fake = klienPalsu({
    fenSelepas: "8/8/8/4K3/8/8/8/4k3 b - - 1 1",
    snapAwal: { langkah: [{ dari: "e3", ke: "e4", promosi: null }] },
    snapSelepas: {
      selesai: true,
      hasil: "1-0",
      ply: 1,
      sans: ["Ke4"],
      langkah: [],
      terakhir: { dari: "e3", ke: "e4" },
    },
  });
  panggilanSuara.length = 0;
  const tree = await renderAsync({ klien: fake });
  await bukaLayarMain(tree, "kingofthehill");
  await act(async () => {
    tree.root.findByProps({ "data-petak": "e3" }).props.onClick();
  });
  await act(async () => {
    tree.root.findByProps({ "data-petak": "e4" }).props.onClick();
  });
  const status = tree.root.findByProps({ "data-uji": "varian-status" });
  assert.ok(teks(status).includes(teksVariants.id.main.statusPutihMenang.replace("{alasan}", teksVariants.id.main.alasan.berkit)));
  assert.equal(status.props["data-nada"], "menang");
  assert.equal(panggilanSuara.length, 1, "satu bunyi akhir permainan");
  assert.equal(panggilanSuara[0].game.isCheckmate(), true, "kemenangan tujuan dibaca sebagai akhir");
  act(() => tree.unmount());
});

test("promosi memakai daftar huruf dari snap dan meneruskan UCI berakhiran huruf", async () => {
  bahasa = "id";
  const fake = klienPalsu({
    fenAwal: "1P6/8/8/8/8/8/8/K6k w - - 0 1",
    snapAwal: {
      langkah: [
        { dari: "b7", ke: "b8", promosi: "q" },
        { dari: "b7", ke: "b8", promosi: "n" },
        { dari: "a1", ke: "a2", promosi: null },
      ],
    },
    pindah: { san: "b8=Q", tangkap: null, rokade: null, promosi: "q" },
  });
  panggilanSuara.length = 0;
  const documentLama = globalThis.document;
  globalThis.document = {
    activeElement: null,
    addEventListener() {},
    removeEventListener() {},
    contains: () => false,
    querySelectorAll: () => [],
  };
  try {
    const tree = await renderAsync({ klien: fake });
    await bukaLayarMain(tree, "capablanca");
    await act(async () => {
      tree.root.findByProps({ "data-petak": "b7" }).props.onClick();
    });
    await act(async () => {
      tree.root.findByProps({ "data-petak": "b8" }).props.onClick();
    });
    const dialog = tree.root.findByProps({ "data-testid": "varian-promosi" });
    const pilihan = dialog.findAll((n) => n.props["data-uji"]?.startsWith("varian-promosi-"));
    assert.deepEqual(
      pilihan.map((n) => n.props["data-uji"]),
      ["varian-promosi-q", "varian-promosi-n"],
      "huruf promosi datang dari snap, bukan daftar tetap",
    );
    await act(async () => {
      tree.root.findByProps({ "data-uji": "varian-promosi-q" }).props.onClick();
    });
    assert.deepEqual(fake.panggilan.map((p) => p.uci), ["b7b8q"]);
    assert.equal(panggilanSuara[0].pindah.promosi, "q");
    act(() => tree.unmount());
  } finally {
    if (documentLama === undefined) delete globalThis.document;
    else globalThis.document = documentLama;
  }
});
