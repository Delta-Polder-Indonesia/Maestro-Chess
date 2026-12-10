import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import {
  buatPohon, tambahLangkahPohon, pilihSimpul, ubahAnotasiSimpul,
  promosikanVariasi, jalurKeSimpul, jalurUtama, validasiPohon, adaptasiJalurTunggal,
} from "../src/halaman/PapanAnalisis/logika/pohonPosisi.js";
import { posisiAwal, tambahLangkah } from "../src/halaman/PapanAnalisis/posisi.js";
import { statusPeraturan } from "../src/halaman/PapanAnalisis/logika/peraturan.js";
import { eksporInfoPgn } from "../src/halaman/PapanAnalisis/logika/infoPartai.js";

function main(tree, ...moves) {
  for (const move of moves) tree = tambahLangkahPohon(tree, tree.currentNodeId, move);
  return tree;
}
function beku(v) {
  if (v && typeof v === "object" && !Object.isFrozen(v)) { Object.freeze(v); Object.values(v).forEach(beku); }
  return v;
}
function cabang() {
  let tree = main(buatPohon(), "e4", "e5", "Nf3");
  const utama = tree.currentNodeId;
  const e4 = jalurUtama(tree)[1].id;
  tree = main(pilihSimpul(tree, e4), "c5", "Nf3");
  return { tree, utama, e4, variasi: tree.currentNodeId };
}

test("pohon: root, custom FEN and headers copied without aliases", () => {
  const headers = { White: "Alice" };
  const tree = buatPohon(undefined, headers);
  headers.White = "changed";
  assert.equal(tree.headers.White, "Alice");
  assert.equal(tree.rootId, tree.currentNodeId);
  assert.equal(tree.nodes[tree.rootId].san, null);
  assert.equal(tree.nodes[tree.rootId].parentId, null);
  assert.deepEqual(tree.nodes[tree.rootId].children, []);
  assert.equal(validasiPohon(tree), true);
  const custom = buatPohon("8/8/8/8/8/5k2/8/4K3 b - - 0 42");
  assert.equal(custom.nodes[custom.rootId].fen.split(" ")[5], "42");
  assert.equal(validasiPohon(main(custom, "Kg3")), true);
  assert.throws(() => buatPohon("broken"));
  assert.throws(() => buatPohon(undefined, { White: 3 }));
});

test("pohon: immutable branching retains all previous descendants", () => {
  const original = beku(main(buatPohon(), "e4", "e5", "Nf3"));
  const snapshot = JSON.stringify(original);
  const e4 = jalurUtama(original)[1].id;
  const tree = tambahLangkahPohon(original, e4, { from: "c7", to: "c5" });
  assert.equal(JSON.stringify(original), snapshot);
  assert.equal(tree.nodes[e4].children.length, 2);
  assert.equal(tree.nodes[tree.nodes[e4].children[0]].san, "e5");
  assert.equal(tree.nodes[original.currentNodeId], original.nodes[original.currentNodeId]);
  assert.deepEqual(jalurUtama(tree).map((n) => n.san), [null, "e4", "e5", "Nf3"]);
  assert.equal(validasiPohon(tree), true);
});

test("pohon: existing move reuses child ID and annotations", () => {
  let { tree, e4 } = cabang();
  const id = tree.nodes[e4].children[1];
  tree = beku(ubahAnotasiSimpul(tree, id, { comment: "Sicilian", nags: ["!", "$14"] }));
  const next = tambahLangkahPohon(tree, e4, "c5");
  assert.equal(next.currentNodeId, id);
  assert.equal(Object.keys(next.nodes).length, Object.keys(tree.nodes).length);
  assert.equal(next.nodes[id], tree.nodes[id]);
  assert.deepEqual(next.nodes[id].nags, ["!", "$14"]);
  assert.equal(pilihSimpul(next, id), next);
});

test("pohon: annotations copied; topology cannot be patched", () => {
  const tree = beku(buatPohon());
  const nags = ["$1"];
  const next = ubahAnotasiSimpul(tree, tree.rootId, { comment: "root", nags });
  nags.push("$2");
  assert.deepEqual(next.nodes[next.rootId].nags, ["$1"]);
  assert.equal(tree.nodes[tree.rootId].comment, "");
  for (const patch of [{ children: [] }, { fen: "broken" }, { comment: null }, { nags: [3] }, { nags: [""] }, null]) {
    assert.throws(() => ubahAnotasiSimpul(tree, tree.rootId, patch));
  }
});

test("pohon: promotion reorders only one parent, preserves ID, active node and subtrees", () => {
  let { tree, e4, variasi } = cabang();
  tree = tambahLangkahPohon(tree, e4, "e6");
  const urutan = [...tree.nodes[e4].children];
  tree = beku(pilihSimpul(tree, variasi));
  const next = promosikanVariasi(tree, urutan[1]);
  assert.deepEqual(next.nodes[e4].children, [urutan[1], urutan[0], urutan[2]]);
  assert.deepEqual(tree.nodes[e4].children, urutan);
  assert.equal(next.currentNodeId, variasi);
  for (const id of Object.keys(tree.nodes)) if (id !== e4) assert.equal(next.nodes[id], tree.nodes[id]);
  assert.equal(promosikanVariasi(next, urutan[1]), next);
  assert.throws(() => promosikanVariasi(next, next.rootId));
  assert.equal(validasiPohon(next), true);
});

test("pohon: display adapter follows selected branch; repetition has ancestors only", () => {
  let { tree, e4, variasi } = cabang();
  const c5 = tree.nodes[e4].children[1];
  tree = beku(pilihSimpul(tree, c5));
  const data = adaptasiJalurTunggal(tree);
  assert.deepEqual(data.riwayat.map((n) => n.san), [null, "e4", "c5", "Nf3"]);
  assert.deepEqual(data.riwayatLeluhur.map((n) => n.san), [null, "e4", "c5"]);
  assert.equal(data.indeks, 2);
  assert.equal(data.riwayat[data.indeks].fen, tree.nodes[tree.currentNodeId].fen);
  assert.equal(data.riwayat.at(-1).nodeId, variasi);
  data.riwayat[1].komentar = "not a tree mutation";
  assert.equal(tree.nodes[e4].comment, "");
  const rootData = adaptasiJalurTunggal(pilihSimpul(tree, tree.rootId));
  assert.equal(rootData.indeks, 0);
  assert.equal(rootData.riwayatLeluhur.length, 1);
  assert.equal(rootData.riwayat[2].san, "e5");
});

test("pohon: identical FEN via different histories stays separate", () => {
  let tree = main(buatPohon(), "Nf3", "Nf6", "Ng1", "Ng8");
  const a = tree.currentNodeId;
  tree = main(pilihSimpul(tree, tree.rootId), "Nc3", "Nc6", "Nb1", "Nb8");
  const b = tree.currentNodeId;
  assert.equal(tree.nodes[a].fen, tree.nodes[b].fen);
  assert.notEqual(a, b);
  tree = ubahAnotasiSimpul(tree, a, { comment: "first history" });
  assert.equal(tree.nodes[b].comment, "");
  assert.notDeepEqual(jalurKeSimpul(tree, a).map((n) => n.id), jalurKeSimpul(tree, b).map((n) => n.id));
});

test("pohon: repetition adapter interoperates with existing rule module", () => {
  const tree = main(buatPohon(), "Nf3", "Nf6", "Ng1", "Ng8", "Nf3", "Nf6", "Ng1", "Ng8");
  const { riwayatLeluhur } = adaptasiJalurTunggal(tree);
  assert.equal(statusPeraturan(riwayatLeluhur, riwayatLeluhur.length - 1).bisaKlaim, true);
  const before = pilihSimpul(tree, jalurKeSimpul(tree)[1].id);
  const ancestors = adaptasiJalurTunggal(before).riwayatLeluhur;
  assert.equal(statusPeraturan(ancestors, ancestors.length - 1).bisaKlaim, false);
});

test("pohon: legacy path adapter matches old moves and export", () => {
  let old = posisiAwal();
  let tree = buatPohon();
  for (const san of ["e4", "e5", "Nf3", "Nc6"]) {
    const move = new Chess(old.at(-1).fen).move(san);
    old = tambahLangkah(old, old.length - 1, { from: move.from, to: move.to }).riwayat;
    tree = main(tree, san);
  }
  const path = adaptasiJalurTunggal(tree);
  assert.deepEqual(path.riwayat.map((entry) => { const copy = { ...entry }; delete copy.nodeId; return copy; }), old);
  assert.equal(eksporInfoPgn(path.riwayat), eksporInfoPgn(old));
});

test("pohon: special moves (castling, en passant, underpromotion) and minimal nodes", () => {
  for (const tree of [
    main(buatPohon(), "e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "O-O"),
    main(buatPohon(), "e4", "a6", "e5", "d5", "exd6"),
    main(buatPohon("7k/P7/8/8/8/8/8/7K w - - 0 1"), { from: "a7", to: "a8", promotion: "n" }),
  ]) {
    assert.equal(validasiPohon(tree), true);
    const minimal = structuredClone(tree);
    for (const node of Object.values(minimal.nodes)) { delete node.from; delete node.to; delete node.promotion; }
    assert.equal(validasiPohon(minimal), true);
    assert.deepEqual(adaptasiJalurTunggal(minimal), adaptasiJalurTunggal(tree));
  }
});

test("pohon: invalid operations leave original document untouched", () => {
  const tree = beku(buatPohon());
  const snapshot = JSON.stringify(tree);
  for (const operation of [
    () => tambahLangkahPohon(tree, tree.rootId, "e5"),
    () => tambahLangkahPohon(tree, "missing", "e4"),
    () => pilihSimpul(tree, "missing"),
    () => jalurKeSimpul(tree, "missing"),
    () => ubahAnotasiSimpul(tree, "missing", {}),
    () => promosikanVariasi(tree, "missing"),
  ]) assert.throws(operation);
  assert.equal(JSON.stringify(tree), snapshot);
});

test("pohon: validator rejects malformed topology, IDs, annotations and chess edges", () => {
  const original = main(buatPohon(), "e4", "e5");
  const root = original.rootId;
  const e4 = original.nodes[root].children[0];
  const e5 = original.currentNodeId;
  const corruptions = [
    (t) => { t.currentNodeId = "missing"; },
    (t) => { t.rootId = "missing"; },
    (t) => { t.nodes[root].parentId = e5; },
    (t) => { t.nodes[e4].parentId = root + "missing"; },
    (t) => { t.nodes[e4].id = "wrong"; },
    (t) => { t.nodes[root].children.push(e4); },
    (t) => { t.nodes[e5].children.push(root); },
    (t) => { t.nodes[root].children.push("missing"); },
    (t) => { t.nodes[e4].children.push(e5); },
    (t) => { t.nodes[e4].san = "e5"; },
    (t) => { t.nodes[e4].fen = t.nodes[root].fen; },
    (t) => { t.nodes[e4].from = "a1"; },
    (t) => { t.nodes[e4].promotion = "q"; },
    (t) => { t.nodes[e4].nags = [null]; },
    (t) => { t.nodes[e4].comment = {}; },
    (t) => { t.nodes.orphan = { ...t.nodes[e5], id: "orphan", children: [] }; },
    (t) => { t.headers = []; },
    (t) => { t.nodes = null; },
    (t) => { const copy = { ...t.nodes[e4], id: "duplicate", children: [] }; t.nodes.duplicate = copy; t.nodes[root].children.push(copy.id); },
  ];
  for (const corrupt of corruptions) {
    const tree = structuredClone(original);
    corrupt(tree);
    assert.throws(() => validasiPohon(tree));
  }
  for (const value of [null, {}, [], { nodes: {} }]) assert.throws(() => validasiPohon(value));
  assert.equal(validasiPohon(original), true);
});

test("pohon: promotion within a side branch never promotes its ancestors", () => {
  let { tree, e4 } = cabang();
  const c5 = tree.nodes[e4].children[1];
  tree = tambahLangkahPohon(tree, c5, "Nc3");
  const nc3 = tree.currentNodeId;
  const e4Children = [...tree.nodes[e4].children];
  tree = promosikanVariasi(beku(tree), nc3);
  assert.deepEqual(tree.nodes[e4].children, e4Children);
  assert.equal(tree.nodes[c5].children[0], nc3);
  assert.equal(jalurUtama(tree)[2].san, "e5");
});

test("pohon: continuing a claimed node clears only its claim, including existing child", () => {
  let tree = main(buatPohon(), "e4", "e5");
  const e4 = jalurUtama(tree)[1].id;
  const e5 = tree.currentNodeId;
  tree.nodes[e4].klaimDraw = true;
  const old = beku(tree);
  const next = tambahLangkahPohon(old, e4, "e5");
  assert.equal(next.nodes[e4].klaimDraw, false);
  assert.equal(old.nodes[e4].klaimDraw, true);
  assert.equal(next.currentNodeId, e5);
  const variation = tambahLangkahPohon(old, e4, "c5");
  assert.equal(variation.nodes[e4].klaimDraw, false);
  assert.equal(variation.nodes[e5], old.nodes[e5]);
});

test("pohon: long paths validate iteratively and annotations reject sparse NAG arrays", () => {
  const tree = buatPohon();
  const game = new Chess();
  let parentId = tree.rootId;
  for (let i = 0; i < 256; i++) {
    const move = game.move(["Nf3", "Nf6", "Ng1", "Ng8"][i % 4]);
    const id = `long:${i}`;
    tree.nodes[parentId].children.push(id);
    tree.nodes[id] = { id, parentId, san: move.san, fen: game.fen(), comment: "", nags: [], children: [] };
    parentId = id;
  }
  tree.currentNodeId = parentId;
  assert.equal(validasiPohon(beku(tree)), true);
  assert.equal(jalurKeSimpul(tree).length, 257);
  assert.equal(jalurUtama(tree).length, 257);
  assert.equal(adaptasiJalurTunggal(tree).indeks, 256);
  assert.throws(() => ubahAnotasiSimpul(tree, tree.rootId, { nags: Array(2) }));
});
