import { Chess } from "chess.js";

/**
 * @typedef {Object} MoveNode
 * @property {string} id
 * @property {string|null} parentId
 * @property {string|null} san
 * @property {string} fen
 * @property {string} comment
 * @property {string[]} nags Ordered glyphs; numeric NAGs use "$n".
 * @property {string[]} children First child = main continuation, others = RAV.
 * @property {string} [from]
 * @property {string} [to]
 * @property {string} [promotion]
 * @property {boolean} [klaimDraw]
 *
 * @typedef {Object} GameTree
 * @property {string} rootId
 * @property {string} currentNodeId
 * @property {Object.<string, MoveNode>} nodes
 * @property {Object.<string, string>} headers
 *
 * Pure, immutable domain API. Invalid arguments throw; no partial changes.
 * IDs are document-local and deterministic, never based on FEN or ply.
 * Validation is explicit and O(nodes); mutations validate their input before
 * making changes. No React, storage, engine, PGN parser or UI dependencies.
 */
function wajib(kondisi, pesan) {
  if (!kondisi) throw new Error(`Pohon tidak valid: ${pesan}`);
}
function rekaman(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v));
}
function idSah(id) { return typeof id === "string" && id.length > 0; }
function anotasiSah(comment, nags) {
  return typeof comment === "string" && Array.isArray(nags) && Array.from(nags).every((n) => typeof n === "string" && n.trim().length > 0);
}
function headersSah(headers) {
  return rekaman(headers) && Object.values(headers).every((v) => typeof v === "string");
}
function simpul(tree, id) {
  wajib(idSah(id) && Object.hasOwn(tree.nodes, id), "simpul tidak ditemukan");
  const node = tree.nodes[id];
  wajib(rekaman(node) && node.id === id, "identitas simpul");
  return node;
}
function catur(fen) {
  wajib(typeof fen === "string", "FEN harus string");
  try { return new Chess(fen); } catch { throw new Error("Pohon tidak valid: FEN ilegal"); }
}

/** @returns {GameTree} Root is normalized by chess.js, including custom FEN. */
export function buatPohon(fen = new Chess().fen(), headers = {}) {
  wajib(headersSah(headers), "headers harus rekaman string");
  const game = catur(fen);
  const rootId = "n0";
  return {
    rootId, currentNodeId: rootId, headers: { ...headers },
    nodes: { [rootId]: { id: rootId, parentId: null, san: null, fen: game.fen(), comment: "", nags: [], children: [] } },
  };
}

/** Throws on corruption; returns true on success. Iterative: deep trees do not
 * consume the JavaScript call stack. Checks topology AND each chess edge.
 */
export function validasiPohon(tree) {
  wajib(rekaman(tree) && rekaman(tree.nodes) && headersSah(tree.headers), "bentuk dokumen");
  const root = simpul(tree, tree.rootId);
  simpul(tree, tree.currentNodeId);
  wajib(root.parentId === null && root.san === null, "akar harus tanpa induk/langkah");
  const dikunjungi = new Set();
  const tumpukan = [root.id];
  while (tumpukan.length) {
    const id = tumpukan.pop();
    wajib(!dikunjungi.has(id), "siklus atau anak bersama");
    dikunjungi.add(id);
    const node = simpul(tree, id);
    wajib(rekaman(node) && node.id === id, "identitas simpul");
    wajib(anotasiSah(node.comment, node.nags), "anotasi simpul");
    wajib(node.klaimDraw === undefined || typeof node.klaimDraw === "boolean", "klaim draw");
    wajib(Array.isArray(node.children) && Array.from(node.children).every(idSah) && new Set(node.children).size === node.children.length, "daftar anak");
    const game = catur(node.fen);
    wajib(game.fen() === node.fen, "FEN tidak kanonis");
    if (id === root.id) wajib(node.from === undefined && node.to === undefined && node.promotion === undefined, "akar memiliki langkah");
    const gerakAnak = new Set();
    for (const childId of node.children) {
      const child = simpul(tree, childId);
      wajib(child.parentId === id && typeof child.san === "string", "hubungan induk/anak");
      let langkah;
      try { langkah = game.move(child.san, { strict: true }); } catch { throw new Error("Pohon tidak valid: SAN ilegal"); }
      const uci = langkah.from + langkah.to + (langkah.promotion ?? "");
      wajib(!gerakAnak.has(uci), "langkah anak duplikat");
      gerakAnak.add(uci);
      wajib(langkah.san === child.san && game.fen() === child.fen, "SAN/FEN tidak cocok");
      wajib((child.from === undefined || child.from === langkah.from) && (child.to === undefined || child.to === langkah.to) && (child.promotion === undefined || child.promotion === langkah.promotion), "koordinat langkah tidak cocok");
      game.undo();
      tumpukan.push(childId);
    }
  }
  wajib(dikunjungi.size === Object.keys(tree.nodes).length, "simpul tidak terjangkau");
  return true;
}

/** @returns {GameTree} New moves append siblings, never truncate a subtree.
 * Existing moves select the existing child and preserve its annotations/ID.
 * `langkah` accepts SAN or a chess.js {from,to,promotion} object.
 */
export function tambahLangkahPohon(tree, nodeId, langkah) {
  validasiPohon(tree);
  const parent = simpul(tree, nodeId);
  const game = catur(parent.fen);
  let move;
  try { move = game.move(langkah); } catch { throw new Error("Pohon tidak valid: langkah ilegal"); }
  const lama = parent.children.find((id) => tree.nodes[id].san === move.san);
  const induk = parent.klaimDraw ? { ...parent, klaimDraw: false } : parent;
  if (lama) {
    if (induk === parent) return pilihSimpul(tree, lama);
    return { ...tree, currentNodeId: lama, nodes: { ...tree.nodes, [nodeId]: induk } };
  }
  let nomor = Object.keys(tree.nodes).length;
  while (Object.hasOwn(tree.nodes, `n${nomor}`)) nomor++;
  const id = `n${nomor}`;
  const node = { id, parentId: nodeId, san: move.san, fen: game.fen(), comment: "", nags: [], children: [], from: move.from, to: move.to };
  if (move.promotion) node.promotion = move.promotion;
  return { ...tree, currentNodeId: id, nodes: { ...tree.nodes, [nodeId]: { ...induk, children: [...parent.children, id] }, [id]: node } };
}

export function pilihSimpul(tree, nodeId) {
  validasiPohon(tree);
  simpul(tree, nodeId);
  return tree.currentNodeId === nodeId ? tree : { ...tree, currentNodeId: nodeId };
}

/** Only annotations may be edited here, not IDs, FEN, edges or draw claims. */
export function ubahAnotasiSimpul(tree, nodeId, patch) {
  validasiPohon(tree);
  const node = simpul(tree, nodeId);
  wajib(rekaman(patch) && Object.keys(patch).every((k) => ["comment", "nags"].includes(k)), "patch anotasi");
  const comment = Object.hasOwn(patch, "comment") ? patch.comment : node.comment;
  const nags = Object.hasOwn(patch, "nags") ? patch.nags : node.nags;
  wajib(anotasiSah(comment, nags), "isi anotasi");
  return { ...tree, nodes: { ...tree.nodes, [nodeId]: { ...node, comment, nags: [...nags] } } };
}

/** Promotes one child at its own branch point, not all its ancestors. */
export function promosikanVariasi(tree, childId) {
  validasiPohon(tree);
  const child = simpul(tree, childId);
  wajib(child.parentId !== null, "akar tidak dapat dipromosikan");
  const parent = simpul(tree, child.parentId);
  if (parent.children[0] === childId) return tree;
  return { ...tree, nodes: { ...tree.nodes, [parent.id]: { ...parent, children: [childId, ...parent.children.filter((id) => id !== childId)] } } };
}

function leluhur(tree, nodeId) {
  const hasil = [];
  let node = simpul(tree, nodeId);
  while (node) { hasil.push(node); node = node.parentId === null ? null : simpul(tree, node.parentId); }
  return hasil.reverse();
}
function teruskanUtama(tree, jalur) {
  while (jalur.at(-1).children.length) jalur.push(simpul(tree, jalur.at(-1).children[0]));
  return jalur;
}

/** Root through selected node only; no future moves or sibling branches.
 * Returned nodes are shared read-only views, like immutable tree subobjects.
 */
export function jalurKeSimpul(tree, nodeId = tree.currentNodeId) {
  validasiPohon(tree);
  return leluhur(tree, nodeId);
}
export function jalurUtama(tree) {
  validasiPohon(tree);
  return teruskanUtama(tree, [tree.nodes[tree.rootId]]);
}
function entriLama(tree, node) {
  const move = node.parentId === null ? null : catur(tree.nodes[node.parentId].fen).move(node.san, { strict: true });
  const entri = { nodeId: node.id, fen: node.fen, san: node.san, from: move?.from ?? null, to: move?.to ?? null, komentar: node.comment, nag: node.nags.join(" ") };
  if (move) entri.promotion = move.promotion;
  if (node.klaimDraw !== undefined) entri.klaimDraw = node.klaimDraw;
  return entri;
}

/** Legacy display follows ancestors of current + its main continuation.
 * Repetition MUST use riwayatLeluhur, not the display's future continuation.
 * Values are derived, not a second mutable source of truth. UI is not wired
 * to this adapter until the later integration stage.
 */
export function adaptasiJalurTunggal(tree) {
  validasiPohon(tree);
  const awal = leluhur(tree, tree.currentNodeId);
  return {
    riwayat: teruskanUtama(tree, [...awal]).map((node) => entriLama(tree, node)),
    indeks: awal.length - 1,
    riwayatLeluhur: awal.map((node) => entriLama(tree, node)),
  };
}
