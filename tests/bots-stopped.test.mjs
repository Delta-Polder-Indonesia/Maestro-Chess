import assert from 'node:assert/strict';
import test from 'node:test';
import { Chess } from 'chess.js';
import { buatPemuatJsx } from './bantuImporJsx.mjs';

const load = buatPemuatJsx();
const { playAtElo, rankMoves } = load('src/modul/permainan/bots.ts');
const { challengeMove } = load('src/modul/permainan/challenges.ts');
const cloneLoad = buatPemuatJsx({
  'src/modul/analisis/kelemahan.ts': { phaseOf: () => 'middlegame', PHASES: ['opening', 'middlegame', 'endgame'] },
});
const { emptyErrors, errorsFromEngine } = cloneLoad('src/modul/permainan/clone.ts');
const fen = new Chess().fen();
const line = { multipv: 1, depth: 8, score: { cp: 0 }, pv: ['e2e4'] };

function engineWith(result) {
  return { search: async () => result };
}

test('superseded engine searches never become bot moves or rankings', async (t) => {
  const stopped = { bestmove: 'e2e4', lines: [line], stopped: true };
  assert.deepEqual(await rankMoves(engineWith(stopped), fen), { moves: [], complete: false });
  assert.equal(await playAtElo(engineWith(stopped), fen, 3200), null);
  assert.equal(await playAtElo(engineWith(stopped), fen, 1500), null);
  t.mock.method(Math, 'random', () => 1);
  assert.equal(await playAtElo(engineWith(stopped), fen, 1200), null);
});

test('a superseded secondary ranking cannot fall back to an older bot move', async () => {
  const results = [
    { bestmove: 'e2e4', lines: [line] },
    { bestmove: 'e2e4', lines: [line], stopped: true },
  ];
  const engine = { search: async () => results.shift() };
  assert.equal(await playAtElo(engine, fen, 1500, undefined, undefined, 'aggressive'), null);
});

test('challenge and clone reviews reject stopped partial evaluations', async () => {
  const stopped = { bestmove: 'e2e4', lines: [line], stopped: true };
  assert.equal(await challengeMove('top3', engineWith(stopped), fen, {}), null);

  const game = new Chess();
  for (const san of ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5']) game.move(san);
  const errors = emptyErrors();
  const result = await errorsFromEngine(errors, engineWith(stopped), { pgn: game.pgn(), color: 'w', date: 0 }, () => true);
  assert.equal(result, false);
  assert.deepEqual(errors, emptyErrors());
});

test('normal engine searches keep their best move and ranking', async () => {
  const normal = { bestmove: 'e2e4', lines: [line] };
  assert.equal(await playAtElo(engineWith(normal), fen, 3200), 'e2e4');
  const ranked = await rankMoves(engineWith(normal), fen);
  assert.equal(ranked.moves.length, 1);
  assert.equal(ranked.moves[0].uci, 'e2e4');
  assert.equal(ranked.complete, false);
});
