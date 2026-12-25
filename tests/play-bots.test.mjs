import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Chess } from 'chess.js';
import { buatPemuatJsx } from './bantuImporJsx.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function storage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
}

function module(t) {
  const local = storage(), session = storage();
  const priorLocal = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const priorSession = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: local });
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: session });
  t.after(() => {
    if (priorLocal) Object.defineProperty(globalThis, 'localStorage', priorLocal); else delete globalThis.localStorage;
    if (priorSession) Object.defineProperty(globalThis, 'sessionStorage', priorSession); else delete globalThis.sessionStorage;
  });
  const load = buatPemuatJsx({ 'src/halaman/MainCatur/domain.js': { FEN_AWAL: FEN } });
  return { ...load('src/halaman/PlayBots/sesi.js'), live: load('src/modul/koleksi/liveGame.ts'), local, session };
}

test('Play Bots setup remembers only standard bots, legal colors and known clocks', (t) => {
  const { bacaPilihanBots, simpanPilihanBots, botBots, warnaBots, local } = module(t);
  assert.equal(bacaPilihanBots().bot.id, 'ivan');
  assert.deepEqual({ color: bacaPilihanBots().color, tc: bacaPilihanBots().tc }, { color: 'w', tc: 'none' });
  assert.equal(botBots('pip').elo, 250);
  assert.equal(botBots('nope').id, 'ivan');
  assert.equal(warnaBots('b', () => 0), 'b');
  assert.equal(warnaBots('w', () => 1), 'w');
  assert.equal(warnaBots('r', () => 0.49), 'w');
  assert.equal(warnaBots('r', () => 0.5), 'b');
  assert.equal(simpanPilihanBots({ bot: botBots('pip'), color: 'b', tc: '3+2' }), true);
  assert.deepEqual(JSON.parse(local.getItem('maestro-play-bots:setup')), { bot: 'pip', color: 'b', tc: '3+2' });
  assert.deepEqual({ bot: bacaPilihanBots().bot.id, color: bacaPilihanBots().color, tc: bacaPilihanBots().tc }, { bot: 'pip', color: 'b', tc: '3+2' });
  local.setItem('maestro-play-bots:setup', '{invalid');
  assert.equal(bacaPilihanBots().bot.id, 'ivan');
});

test('Play Bots resumes only valid standard games in the same workspace tab', (t) => {
  const { bacaPartaiBots, scopeBots, live } = module(t);
  const scope = scopeBots('tab-a');
  assert.equal(scope, 'play-bots:tab-a');
  assert.equal(scopeBots(), 'play-bots');
  const game = { kind: 'bot', botId: 'pip', userColor: 'b', tc: '3+2', fen: FEN, sans: ['e4', 'e5', 'e7'], clock: { w: 120000, b: 130000 } };
  live.saveLiveGame(game, scope);
  assert.equal(bacaPartaiBots(scopeBots('tab-b')), null);
  const saved = bacaPartaiBots(scope);
  assert.deepEqual(saved.sans, ['e4', 'e5']);
  assert.deepEqual(saved.clock, game.clock);
  assert.equal(saved.botId, 'pip');
  assert.equal(saved.userColor, 'b');
  assert.equal(saved.tc, '3+2');
  assert.ok(saved.savedAt > 0);
  live.saveLiveGame({ ...game, botId: 'unknown' }, scope);
  assert.equal(bacaPartaiBots(scope), null);
  live.saveLiveGame({ ...game, userColor: 'r' }, scope);
  assert.equal(bacaPartaiBots(scope), null);
  live.saveLiveGame({ ...game, sans: ['e7'] }, scope);
  assert.equal(bacaPartaiBots(scope), null);
  live.saveLiveGame({ ...game, fen: 'invalid' }, scope);
  assert.equal(bacaPartaiBots(scope), null);
  live.saveLiveGame({ ...game, clock: { w: -1, b: 0 } }, scope);
  assert.equal(bacaPartaiBots(scope).clock, undefined);
  live.clearLiveGame('bot', scope);
  assert.equal(bacaPartaiBots(scope), null);
});

test('Play Bots uses actual player seats and emits replayable PGN for either color', (t) => {
  const { botBots, pemainBots, pgnBots } = module(t);
  const bot = botBots('ivan');
  assert.deepEqual(pemainBots('b', bot, 'Anda', 'Iván'), { w: { type: 'engine', engine: 'ivan' }, b: { type: 'human', name: 'Anda' }, engines: [{ id: 'ivan', label: 'Iván' }] });
  assert.equal(pemainBots('w', bot, 'You', 'Iván').w.name, 'You');
  const pgn = pgnBots(FEN, ['e4', 'e5', 'Nf3', 'invalid'], 'b', 'Iván', '1-0', '180+2', 'resign', Date.UTC(2026, 11, 21));
  assert.match(pgn, /\[Event "Play Bots"\]/);
  assert.match(pgn, /\[White "Iván"\]/);
  assert.match(pgn, /\[Black "You"\]/);
  assert.match(pgn, /\[Result "1-0"\]/);
  assert.match(pgn, /\[Termination "resign"\]/);
  assert.match(pgn, /\[TimeControl "180\+2"\]/);
  assert.doesNotMatch(pgn, /invalid/);
  const chess = new Chess(); chess.loadPgn(pgn);
  assert.deepEqual(chess.history(), ['e4', 'e5', 'Nf3']);
  assert.equal(chess.get('f3').type, 'n');
  const empty = pgnBots(FEN, [], 'w', 'Iván');
  assert.match(empty, /\[White "You"\]/);
  assert.match(empty, /\[Black "Iván"\]/);
  assert.match(empty, /\n\n\*$/);
});

test('Play Bots uses the native board and Variants panels without hiding the mobile game panel', () => {
  const view = read('src/halaman/PlayBots/PlayBots.jsx');
  const css = read('src/halaman/PlayBots/play-bots.css');
  assert.match(view, /import PapanMain from "\.\.\/MainCatur\/PapanMain\.jsx"/);
  assert.match(view, /<PapanMain\b/);
  assert.match(view, /<SetupPanel\b/);
  assert.match(view, /<GameSidePanel\b/);
  assert.doesNotMatch(view, /VariantBoard|<Game\b/);
  assert.match(css, /@media \(max-width: 900px\)\s*\{[^}]*\}\s*\.play-bots__panel \{[^}]*flex:\s*none/);
  assert.match(css, /\.play-bots__panel \.game-side-panel \{ height: auto; flex: none; \}/);
  assert.match(css, /@media \(min-width: 901px\) and \(max-width: 1023px\)/);
  assert.match(css, /\.game-move-list \{ display: block; order: 2; flex: 1 1 0%; \}/);
});
