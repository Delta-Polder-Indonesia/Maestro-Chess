import { Chess } from "chess.js";

/** Utilitas murni untuk Learn. Tidak ada state React, timer, atau engine di sini. */

export function fenGiliran(fen) {
  return typeof fen === "string" && fen.trim().split(/\s+/)[1] === "b" ? "b" : "w";
}

export function uciDariLangkah(move) {
  if (!move) return "";
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function parseUci(uci) {
  const cocok = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(String(uci ?? ""));
  if (!cocok) return null;
  return { from: cocok[1], to: cocok[2], ...(cocok[3] ? { promotion: cocok[3] } : {}) };
}

export function mainkanUci(chess, uci) {
  const parsed = typeof uci === "string" ? parseUci(uci) : uci;
  if (!parsed) return null;
  try {
    return chess.move({ from: parsed.from, to: parsed.to, ...(parsed.promotion ? { promotion: parsed.promotion } : {}) });
  } catch {
    return null;
  }
}

export function mainkanInput(chess, from, to, promotion) {
  return mainkanUci(chess, { from, to, ...(promotion ? { promotion } : {}) });
}

function stateBaru(step) {
  return {
    kind: step.kind,
    step,
    fen: step.fen,
    indeks: 0,
    status: "playing",
    lastMove: null,
    petunjuk: null,
    kesalahan: null,
    sorotBenar: null,
    digunakanHint: false,
    digunakanSolusi: false,
    pernahSalah: false,
    needsEngine: false,
  };
}

export function buatSesiPuzzle(step) {
  return step?.kind === "puzzle" ? stateBaru(step) : null;
}

export function buatSesiPractice(step) {
  return step?.kind === "practice" ? stateBaru(step) : null;
}

export function buatSesi(step) {
  if (step?.kind === "puzzle") return buatSesiPuzzle(step);
  if (step?.kind === "practice") return buatSesiPractice(step);
  return null;
}

function denganLangkah(sesi, chess, move, perubahan = {}) {
  return {
    ...sesi,
    ...perubahan,
    fen: chess.fen(),
    lastMove: move ? { from: move.from, to: move.to } : sesi.lastMove,
    kesalahan: null,
    sorotBenar: move ? { from: move.from, to: move.to } : null,
  };
}

/**
 * Menilai satu input puzzle. Indeks genap adalah giliran pemecah; indeks ganjil
 * adalah balasan yang dijadwalkan oleh hook. Hasil `thinking` berarti balasan
 * tersebut harus diterapkan dengan `balasanPuzzle`.
 */
export function jawabPuzzle(sesi, from, to, promotion) {
  if (!sesi || sesi.status !== "playing" || sesi.indeks % 2 !== 0) return sesi;
  const step = sesi.step;
  const expected = step.moves[sesi.indeks];
  const trial = new Chess(sesi.fen);
  const move = mainkanInput(trial, from, to, promotion);
  if (!move) return { ...sesi, ilegal: true };
  const uci = uciDariLangkah(move);
  const terakhir = sesi.indeks === step.moves.length - 1;
  const alternatif = terakhir && (trial.isCheckmate() || step.also?.includes(uci));
  if (uci !== expected && !alternatif) {
    return {
      ...sesi,
      status: "wrong",
      fen: trial.fen(),
      lastMove: { from: move.from, to: move.to },
      kesalahan: { from: move.from, to: move.to },
      sorotBenar: null,
      pernahSalah: true,
      ilegal: false,
    };
  }

  const indeks = sesi.indeks + 1;
  const selesai = indeks >= step.moves.length;
  const berikut = denganLangkah(sesi, trial, move, {
    indeks,
    status: selesai ? "stepDone" : indeks % 2 === 1 ? "thinking" : "playing",
    needsEngine: false,
    ilegal: false,
    completed: selesai,
  });
  if (selesai) return { ...berikut, petunjuk: null };
  return berikut;
}

/** Menerapkan balasan skrip setelah jeda; dipanggil hanya saat status thinking. */
export function balasanPuzzle(sesi) {
  if (!sesi || sesi.status !== "thinking") return sesi;
  const uci = sesi.step.moves[sesi.indeks];
  const chess = new Chess(sesi.fen);
  const move = mainkanUci(chess, uci);
  if (!move) return { ...sesi, status: "failed" };
  const indeks = sesi.indeks + 1;
  const selesai = indeks >= sesi.step.moves.length;
  return denganLangkah(sesi, chess, move, {
    indeks,
    status: selesai ? "stepDone" : "playing",
    completed: selesai,
    petunjuk: null,
  });
}

export function hintPuzzle(sesi) {
  if (!sesi || sesi.status !== "playing") return sesi;
  const parsed = parseUci(sesi.step.moves[sesi.indeks]);
  if (!parsed) return sesi;
  return {
    ...sesi,
    petunjuk: { from: parsed.from, to: parsed.to },
    digunakanHint: true,
  };
}

/** Memutar sisa solusi sekaligus; hook dapat menambahkan jeda visual bila needed. */
export function solusiPuzzle(sesi) {
  if (!sesi) return sesi;
  const mulaiDariAwal = sesi.status === "wrong";
  const chess = new Chess(mulaiDariAwal ? sesi.step.fen : sesi.fen);
  const mulai = mulaiDariAwal ? 0 : sesi.indeks;
  let lastMove = sesi.lastMove;
  for (const uci of sesi.step.moves.slice(mulai)) {
    const move = mainkanUci(chess, uci);
    if (!move) return { ...sesi, status: "failed" };
    lastMove = { from: move.from, to: move.to };
  }
  return {
    ...sesi,
    fen: chess.fen(),
    indeks: sesi.step.moves.length,
    status: "stepDone",
    lastMove,
    petunjuk: null,
    kesalahan: null,
    sorotBenar: lastMove,
    digunakanSolusi: true,
    completed: true,
    needsEngine: false,
  };
}

export function retryPuzzle(sesi) {
  return sesi?.step ? buatSesiPuzzle(sesi.step) : sesi;
}

function lawanDikalahkan(chess, solver) {
  return chess.isCheckmate() && chess.turn() !== solver;
}

function pemainDikalahkan(chess, solver) {
  return chess.isCheckmate() && chess.turn() === solver;
}

function promosiAman(chess, move, solver) {
  if (!move.promotion || move.color !== solver) return false;
  return !chess.moves({ verbose: true }).some((reply) => reply.to === move.to && reply.color !== solver);
}

/** Menentukan apakah posisi setelah langkah pemecah sudah memenuhi tujuan practice. */
export function tujuanPractice(chess, step, solver, move = null) {
  if (pemainDikalahkan(chess, solver)) return "failed";
  // Memberikan skakmat selalu menyelesaikan latihan, termasuk pada tujuan draw
  // atau promosi; kekalahan raja pemecah tetap menjadi kegagalan.
  if (lawanDikalahkan(chess, solver)) return "stepDone";
  if (step.goal === "draw" && chess.isDraw()) return "stepDone";
  if (step.goal === "promote" && promosiAman(chess, move, solver)) return "stepDone";
  if (chess.isGameOver()) return "failed";
  return "playing";
}

export function jawabPractice(sesi, from, to, promotion) {
  if (!sesi || sesi.status !== "playing") return sesi;
  const step = sesi.step;
  const solver = fenGiliran(step.fen);
  const chess = new Chess(sesi.fen);
  const move = mainkanInput(chess, from, to, promotion);
  if (!move) return { ...sesi, ilegal: true };
  const hasil = tujuanPractice(chess, step, solver, move);
  const berikut = denganLangkah(sesi, chess, move, {
    status: hasil === "playing" ? "thinking" : hasil,
    needsEngine: hasil === "playing",
    completed: hasil === "stepDone",
    ilegal: false,
  });
  return berikut;
}

/** Menerapkan bestmove engine dan menilai akibatnya bagi tujuan practice. */
export function balasanPractice(sesi, uci) {
  if (!sesi || sesi.status !== "thinking") return sesi;
  const step = sesi.step;
  const solver = fenGiliran(step.fen);
  const chess = new Chess(sesi.fen);
  const move = mainkanUci(chess, uci);
  if (!move) return { ...sesi, status: "failed" };
  const hasil = tujuanPractice(chess, step, solver, move);
  let status = hasil;
  if (status === "playing" && step.goal === "promote" && !chess.board().some((row) => row.some((square) => square?.type === "p" && square.color === solver))) {
    status = "failed";
  }
  return denganLangkah(sesi, chess, move, {
    status,
    needsEngine: false,
    completed: status === "stepDone",
  });
}

export function retryPractice(sesi) {
  return sesi?.step ? buatSesiPractice(sesi.step) : sesi;
}

export function retrySesi(sesi) {
  if (!sesi) return null;
  return sesi.kind === "puzzle" ? retryPuzzle(sesi) : retryPractice(sesi);
}

/** Ringkasan status yang dipakai komponen untuk memilih pesan terjemahan. */
export function statusLearn(sesi) {
  if (!sesi) return "playing";
  if (sesi.status === "stepDone") return "stepDone";
  if (sesi.status === "finished") return "finished";
  return sesi.status;
}

// Alias berbahasa Inggris memudahkan pemakaian dari modul non-UI tanpa mengubah
// identitas data kurikulum.
export const makePuzzleSession = buatSesiPuzzle;
export const makePracticeSession = buatSesiPractice;
export const submitPuzzleMove = jawabPuzzle;
export const submitPracticeMove = jawabPractice;
