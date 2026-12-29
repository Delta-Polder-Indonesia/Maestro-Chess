import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { crc32, inflateSync } from 'node:zlib';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { Chess } from 'chess.js';
import { buatPemuatJsx } from './bantuImporJsx.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const { act } = TestRenderer;
const noop = () => {};
const sound = () => noop;
const labels = JSON.parse(read('src/lib/terjemahan/en/permainan.json'));
const translate = (key, params = {}) => String(key.split('.').reduce((value, part) => value?.[part], labels) ?? key).replace(/{{(\w+)}}/g, (_, name) => params[name] ?? '');
const portraits = {
  pip: 'FajarNugroho.png', lola: 'NadiaPutri.png', teo: 'DimasSaputra.png', marga: 'AyuLestari.png',
  ivan: 'BudiSantoso.png', noa: 'DewiAnggraini.png', rafa: 'AndiKurniawan.png', kira: 'SitiRahmawati.png',
  oscar: 'Rizky_Pratama.png', vera: 'IntanPermata.png', boris: 'ArifHidayat.png', elena: 'FitriHandayani.png', stockfish: 'Engine.png',
};
const extras = [
  '577717284.d79fb09d.384x384o.11491413c143.png', '577717368.93ff1ef5.384x384o.605f0e63758a.png',
  '586180682.19b50cac.384x384o.d46d42721994.png', '595311444.b579a591.384x384o.81a9fc9a9349.png',
  '596498326.b2c9b107.384x384o.0d2a8b90d856.png', '604688818.3e84cdf0.384x384o.266c2b19e04b.png',
  '607299580.e023ee0a.384x384o.84fa3fe0c013.png', '607302206.4816ad5c.384x384o.4c21ace85c94.png',
  '627467392.ddc7fdab.384x384o.677cce59e832.png', '627918314.5e46aaf0.384x384o.951a8f63240b.png',
  '627918930.25f2e0ce.384x384o.db1009625422.png', '627919630.6c0af1c8.384x384o.0016966da708.png',
  '627920146.5909885e.384x384o.c7332bc6c48a.png', '627920490.78cecfba.384x384o.e36969c3afda.png',
  '642900754.4167df17.384x384o.70b301c896d9.png', '647382402.80003e9e.384x384o.d7b7bde3699e.png',
  '648372284.42a067fc.384x384o.2bdb07dce6bf.png',
];

function assertPng(name) {
  const file = readFileSync(new URL(`../public/images/bots/${name}`, import.meta.url));
  assert.equal(file.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name);
  let offset = 8, channels, ended = false;
  const data = [];
  while (offset < file.length) {
    assert.ok(offset + 12 <= file.length, name);
    const length = file.readUInt32BE(offset), type = file.toString('ascii', offset + 4, offset + 8), end = offset + 8 + length;
    assert.ok(end + 4 <= file.length, name);
    assert.equal(crc32(file.subarray(offset + 4, end)), file.readUInt32BE(end), `${name}: ${type} CRC`);
    if (type === 'IHDR') {
      assert.equal(length, 13, name);
      assert.deepEqual([file.readUInt32BE(offset + 8), file.readUInt32BE(offset + 12), file[offset + 16], file[offset + 18], file[offset + 19], file[offset + 20]], [384, 384, 8, 0, 0, 0], name);
      channels = { 2: 3, 3: 1, 6: 4 }[file[offset + 17]];
      assert.ok(channels, name);
    }
    if (type === 'IDAT') data.push(file.subarray(offset + 8, end));
    if (type === 'IEND') { assert.equal(length, 0, name); ended = true; offset = end + 4; break; }
    offset = end + 4;
  }
  assert.equal(ended, true, name);
  assert.equal(offset, file.length, name);
  assert.ok(data.length, name);
  const decoded = inflateSync(Buffer.concat(data));
  const stride = 384 * channels + 1;
  assert.equal(decoded.length, stride * 384, name);
  for (let row = 0; row < 384; row++) assert.ok(decoded[row * stride] <= 4, `${name}: row ${row}`);
}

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

test('Play Bots maps all standard portraits, preserves moods and rivals, and keeps every source PNG valid', () => {
  const load = buatPemuatJsx({ 'src/components/chess/PlayerBar.tsx': { Avatar: () => null } }, { '@phosphor-icons/react': new Proxy({}, { get: () => () => null }) });
  const { botPortrait, BotAvatar } = load('src/components/chess/BotAvatar.tsx');
  const { STANDARD_BOTS } = load('src/modul/permainan/standardBots.ts');
  assert.deepEqual(STANDARD_BOTS.map((bot) => bot.id), Object.keys(portraits));
  for (const bot of STANDARD_BOTS) {
    assert.equal(botPortrait(bot), `/images/bots/${portraits[bot.id]}`, bot.id);
    assert.equal(botPortrait(bot, 'neutral'), `/images/bots/${portraits[bot.id]}`, bot.id);
    for (const mood of ['happy', 'sad']) {
      const legacy = `${bot.id}-${mood}.${bot.id === 'stockfish' ? 'webp' : 'svg'}`;
      assert.equal(botPortrait(bot, mood), `/images/bots/${legacy}`, bot.id);
      assert.ok(readFileSync(new URL(`../public/images/bots/${legacy}`, import.meta.url)).length, legacy);
    }
  }
  for (let i = 0; i < 12; i++) for (const mood of ['neutral', 'happy', 'sad']) assert.equal(botPortrait({ id: `rival-${i}`, name: 'Rival', hue: 0 }, mood), `/images/bots/rival-${i}-${mood}.svg`);
  assert.equal(botPortrait({ id: 'sf-fading', name: 'Meltfish', hue: 0, avatar: 'stockfish', challenge: 'drain' }), '/images/bots/Engine.png');
  assert.equal(botPortrait({ id: 'clone-1', name: 'Clone', hue: 0 }), undefined);
  for (const mood of ['neutral', 'happy', 'sad']) assert.equal(botPortrait({ id: 'maia', name: 'Maia', hue: 160 }, mood), '/images/bots/maia/avatar.svg');
  assert.match(read('public/images/bots/maia/avatar.svg'), /viewBox="0 0 64 64"/);
  let view;
  act(() => { view = TestRenderer.create(React.createElement(BotAvatar, { bot: STANDARD_BOTS[4], size: 62 })); });
  assert.equal(view.root.findByType('img').props.src, '/images/bots/BudiSantoso.png');
  assert.equal(view.root.findByType('img').props.width, 62);
  assert.equal(view.root.findByType('img').props.height, 62);
  assert.match(view.root.findByType('img').props.className, /object-cover/);
  act(() => view.unmount());
  const pngs = readdirSync(new URL('../public/images/bots', import.meta.url)).filter((name) => name.endsWith('.png'));
  assert.deepEqual(pngs.sort(), [...Object.values(portraits), ...extras].sort());
  for (const name of pngs) assertPng(name);
});

test('Play Bots setup remembers known bots, legal colors and known clocks', (t) => {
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

test('Play Bots resumes only valid known games in the same workspace tab', (t) => {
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

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function globals(t) {
  const previous = new Map();
  const set = (key, value) => {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, value });
  };
  set('localStorage', storage()); set('sessionStorage', storage());
  set('document', { activeElement: { isConnected: true, closest: () => null } });
  t.after(() => { for (const [key, descriptor] of previous) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } });
}

async function aplikasi(t, { color = 'w', tc = '3+2', bot = 'pip', elo, saved, evalBar = false, search } = {}) {
  globals(t);
  const config = React.createContext({ theme: ['dark'], haptics: [false] });
  const calls = { native: [], legacy: [], clear: [], toasts: [], reviews: [], maia: [], stockfish: [], healthy: 0 };
  const native = deferred(), legacy = deferred(), offer = deferred();
  let view, thinking = false, botOptions, autosaveOptions, hook, live, sesi;
  let assist = { eval: evalBar, threats: false, suggest: false, feedback: false, engine: false };
  const Papan = () => null, SetupPanel = ({ list }) => list, Empty = () => null, Icon = () => null;
  const ActionButton = () => null, ActionRow = ({ children }) => children, EndActions = () => null, GameOverDialog = () => null, HintButton = () => null;
  const Sheet = ({ open, title, children }) => open ? React.createElement('section', { 'data-sheet': title }, children) : null;
  const GameSidePanel = ({ actions }) => actions;
  const ui = { KELAS_TOMBOL_SEKUNDER: '', KELAS_TOMBOL_UTAMA_PANEL: '', Sheet, Toaster: Empty, toast: (...args) => calls.toasts.push(args) };
  const facade = { ActionButton, ActionRow, AssistToggles: Empty, BotCard: Empty, BotFailedAlert: Empty, BotGrid: Empty, BotTitle: Empty, botPortrait: noop, ColorPicker: Empty, EndActions, GameAnnouncer: Empty, GameHeading: Empty, GameMoves: Empty, GameNav: Empty, GameOverDialog, GameSidePanel, HintButton, SetupPanel, TimeControlPicker: Empty, useBoardKeys: noop, useBotChat: () => ({ say: noop, react: noop, reset: noop }), useBotTurn: (options) => { botOptions = options; return { thinking, failed: false, retry: noop, dismiss: noop, reset: noop }; }, useFreshMoves: () => ({ reset: noop }), get useGameEnd() { return hook; }, useLiveGameAutosave: (_kind, options) => { autosaveOptions = options; return { forget: noop }; } };
  const core = buatPemuatJsx({ 'src/lib/suaraPermainan.ts': { useGameSound: sound, sanSound: () => 'move' } });
  const game = core('src/modul/permainan/useGame.ts'), clock = core('src/modul/permainan/useClock.ts');
  const result = core('src/modul/permainan/result.ts'), takeback = core('src/modul/permainan/takeback.ts'), time = core('src/modul/permainan/timeControl.ts');
  const load = buatPemuatJsx({
    'src/components/chess/permainan.js': facade,
    'src/components/chess/BotAvatar.tsx': { BotAvatar: Empty },
    'src/components/ui/permainan.js': ui,
    'src/components/ui/kit.ts': { focusPageHeading: noop, toast: ui.toast },
    'src/components/svg/ikon/refresh.jsx': { default: Icon },
    'src/components/svg/ikon/IkonJamPapan.jsx': { default: Icon },
    'src/components/svg/ikon/IkonBantuan.jsx': { default: Icon },
    'src/components/svg/ikon/IkonKontrolPanel.jsx': { IkonPengaturan: Icon, IkonSilangKecil: Icon },
    'src/halaman/MainCatur/PapanMain.jsx': { default: Papan },
    'src/halaman/MainCatur/domain.js': { FEN_AWAL: FEN },
    'src/halaman/MainCatur/main-catur.css': {}, 'src/styles/permainan.generated.css': {}, 'src/halaman/PlayBots/play-bots.css': {},
    'src/lib/i18n.jsx': { useI18n: () => ({ t: translate, bahasa: 'en' }) },
    'src/lib/terjemahan/i18nPermainan.ts': { i18nReady: Promise.resolve(), applyLanguage: () => Promise.resolve() },
    'src/lib/suaraPermainan.ts': { useGameSound: sound, GameSoundProvider: ({ children }) => children },
    'src/modul/sesi/preferensi.js': { ConfigContext: config },
    'src/modul/sesi/permainan.ts': { useGameAssist: () => [assist, (value) => { assist = value; }], useGameLanguage: () => 'en' },
    'src/modul/permainan/index.js': { useGame: game.useGame, useClock: clock.useClock, userOutcome: result.userOutcome, botMood: result.botMood, takebackPlies: takeback.takebackPlies, timeControl: time.timeControl, botAcceptsDraw: () => false, botMove: (bot, ...args) => { calls.stockfish.push({ bot, args }); return 'e7e5'; }, botName: (b) => b.name, PLAYER: { you: 'You' } },
    'src/modul/analisis/permainan.js': { gradeBadge: noop, useAssist: ({ assist: settings }) => ({ lines: [], quality: noop, score: settings.eval ? { cp: 120 } : undefined }), winPercent: () => 50 },
    'src/modul/analisis/uci/engine.ts': { healthyEngine: () => { calls.healthy++; return { search: search ?? (() => offer.promise), stop: noop, destroy: noop }; } },
    'src/modul/maia/index.js': { ambilMesinMaia: () => ({ cariLangkah: async (fen, options) => { calls.maia.push({ fen, options }); return { uci: 'e7e5' }; } }), RATING_MAKS: 2600 },
    'src/modul/papan/permainan.js': { isUciMove: (value) => !!value, parseUci: (value) => ({ from: value.slice(0, 2), to: value.slice(2, 4) }), moveNumbering: () => ({ startNumber: 1, blackFirst: false }), timeoutResult: (_chess, side) => ({ result: side === 'w' ? '0-1' : '1-0', reason: 'timeout' }) },
    'src/modul/koleksi/permainan.js': { clearLiveGame: (...args) => { calls.clear.push(args); live.clearLiveGame(...args); }, saveGame: (value) => { calls.legacy.push(value); return legacy.promise; } },
    'src/modul/koleksi/database.js': { simpanBanyakPartai: (value) => { calls.native.push(value); return native.promise; } },
  }, { 'react-i18next': { useTranslation: () => ({ t: translate }) }, '@phosphor-icons/react': { CaretDown: Icon, Flag: Icon, Handshake: Icon } });
  hook = load('src/components/chess/useGameEnd.ts').useGameEnd;
  live = load('src/modul/koleksi/liveGame.ts');
  sesi = load('src/halaman/PlayBots/sesi.js');
  sesi.simpanPilihanBots({ bot: sesi.botBots(bot, elo), color, tc });
  if (saved) live.saveLiveGame({ kind: 'bot', botId: bot, ...(bot === 'maia' && elo !== undefined ? { botElo: elo } : {}), userColor: color, tc, fen: FEN, ...(Array.isArray(saved) ? { sans: saved } : saved), savedAt: Date.now() }, sesi.scopeBots('test'));
  const PlayBots = load('src/halaman/PlayBots/PlayBots.jsx').default;
  const ResignDialog = load('src/halaman/PlayBots/ResignDialog.jsx').default;
  const props = { aktif: true, tabId: 'test', onAnalisa: (value) => calls.reviews.push(value) };
  const refresh = () => view.update(React.createElement(PlayBots, props));
  await act(async () => { view = TestRenderer.create(React.createElement(PlayBots, props)); await new Promise((resolve) => setImmediate(resolve)); });
  t.after(() => act(() => view.unmount()));
  const board = () => view.root.findByType(Papan).props;
  const phase = () => board().phase;
  const action = (label) => view.root.findAllByType(ActionButton).find((node) => node.props.label === label)?.props;
  const hint = () => view.root.findByType(HintButton).props;
  const row = () => view.root.findByType(ActionRow).props;
  const setup = () => view.root.findByType(SetupPanel).props;
  const grid = () => setup().list.props.children[0].props;
  const maia = () => view.root.findByProps({ 'data-uji': 'play-bots-maia' });
  const slider = () => view.root.findByProps({ 'data-uji': 'play-bots-maia-elo' });
  const changeElo = (value) => act(() => slider().props.onChange({ currentTarget: { value: String(ELO_MAIA.indexOf(value)) } }));
  const toggleMaia = () => act(() => maia().findByType('button').props.onClick());
  const dialog = () => view.root.findByType(ResignDialog).props;
  const over = () => view.root.findByType(GameOverDialog).props;
  const endActions = () => view.root.findByType(EndActions).props;
  const button = (label) => view.root.findByType(ResignDialog).findAllByType('button').find((node) => node.children.includes(label)).props;
  const start = () => act(() => setup().footer.props.onClick());
  const move = (from, to) => act(() => board().onLangkah({ from, to }, false, board().fen));
  const botMove = (uci) => act(() => botOptions.onMove(uci));
  const setThinking = (value) => { thinking = value; act(refresh); };
  const setEval = (value) => { assist = { ...assist, eval: value }; act(refresh); };
  return { calls, native, legacy, offer, live, sesi, view, phase, action, hint, row, setup, grid, maia, slider, changeElo, toggleMaia, dialog, over, endActions, button, start, move, botMove, board, setThinking, setEval, think: (alive) => botOptions.think(alive), snapshot: () => autosaveOptions.snapshot() };
}

function timers(t) {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  return (ms) => act(() => { now += ms; t.mock.timers.tick(ms); });
}

async function settle(fn) { await act(async () => { fn(); await new Promise((resolve) => setImmediate(resolve)); }); }

function labelPapan(app) {
  let view;
  act(() => { view = TestRenderer.create(React.createElement('span', null, app.board().engines[0].label)); });
  const text = (node) => typeof node === 'string' || typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(text).join('') : node?.children ? text(node.children) : '';
  const name = view.root.findByProps({ className: 'play-bots__board-name' });
  const rating = view.root.findByProps({ 'data-uji': 'play-bots-rating' });
  const result = { text: text(view.toJSON()), name: name.children.join(''), rating: rating.children.join(''), ratingClass: rating.props.className };
  act(() => view.unmount());
  return result;
}

test('Play Bots shows each bot Elo beside its name in the native board profile without changing session labels', async (t) => {
  const app = await aplikasi(t, { bot: 'pip', color: 'w' });
  const bots = [['pip', 'Pip', 250], ['lola', 'Lola', 400], ['teo', 'Teo', 600], ['marga', 'Marga', 800], ['ivan', 'Iván', 1000], ['noa', 'Noa', 1200], ['rafa', 'Rafa', 1400], ['kira', 'Kira', 1600], ['oscar', 'Óscar', 1800], ['vera', 'Vera', 2000], ['boris', 'Boris', 2200], ['elena', 'Elena', 2500], ['stockfish', 'Stockfish', 3200]];
  for (const [id, name, elo] of bots) {
    if (id !== 'pip') act(() => app.grid().onSelect(app.sesi.botBots(id)));
    assert.equal(app.board().engines[0].id, id);
    assert.deepEqual(labelPapan(app), { text: `${name} (${elo})`, name, rating: `(${elo})`, ratingClass: 'play-bots__board-rating' });
    assert.equal(app.board().setup.w.name, 'You');
    assert.equal(app.board().setup.b.engine, id);
    assert.equal(app.board().setup.engines[0].label, name);
    assert.deepEqual(Object.keys(app.board().kartuPemain), ['b']);
  }
  app.start();
  assert.equal(app.phase(), 'playing');
  assert.equal(labelPapan(app).text, 'Stockfish (3200)');
  assert.equal(app.board().match.w.name, 'You');
  assert.equal(app.board().match.b.engine, 'stockfish');
  assert.equal(app.board().match.engines[0].label, 'Stockfish');
  const css = read('src/halaman/PlayBots/play-bots.css');
  assert.match(css, /\.play-bots__board-name\s*\{[^}]*color:\s*#fff/);
  assert.match(css, /\.play-bots__board-rating\s*\{[^}]*color:\s*var\(--foregroundGrey\);[^}]*font-weight:\s*400;[^}]*font-variant-numeric:\s*tabular-nums;[^}]*white-space:\s*nowrap/);
});

test('Play Bots keeps the bot rating on its own seat when the human plays Black', async (t) => {
  const app = await aplikasi(t, { bot: 'oscar', color: 'b' });
  assert.equal(labelPapan(app).text, 'Óscar (1800)');
  assert.equal(app.board().setup.w.engine, 'oscar');
  assert.equal(app.board().setup.b.name, 'You');
  assert.deepEqual(Object.keys(app.board().kartuPemain), ['w']);
  app.start();
  assert.equal(labelPapan(app).text, 'Óscar (1800)');
  assert.equal(app.board().match.w.engine, 'oscar');
  assert.equal(app.board().match.b.name, 'You');
  assert.equal(app.board().match.engines[0].label, 'Óscar');
});

test('Play Bots shows Abort and its note until both sides move, and aborts without saving a result', async (t) => {
  const app = await aplikasi(t, { color: 'b', tc: '5+0', bot: 'ivan', saved: { botId: 'pip', userColor: 'w', tc: '3+2', sans: ['e4'] } });
  assert.equal(app.phase(), 'playing');
  assert.equal(app.action('Abort').disabled, undefined);
  assert.equal(app.action('Resign'), undefined);
  assert.equal(app.action('Offer draw').disabled, true);
  assert.equal(app.row().note, 'Until both sides have moved, Abort ends the game without a result.');
  assert.equal(app.action('Offer draw').reason, 'You can offer a draw once both sides have moved');
  act(() => app.action('Abort').onClick());
  assert.equal(app.phase(), 'setup');
  assert.equal(app.setup().bot.id, 'pip');
  assert.equal(app.sesi.bacaPilihanBots().tc, '3+2');
  assert.equal(app.sesi.bacaPilihanBots().bot.id, 'pip');
  assert.equal(app.live.loadLiveGame('bot', app.sesi.scopeBots('test')), null);
  assert.deepEqual(app.calls.native, []);
  assert.deepEqual(app.calls.legacy, []);
  assert.deepEqual(app.calls.clear, [['bot', 'play-bots:test']]);
  assert.deepEqual(app.calls.toasts, [['Game aborted']]);
});

test('Play Bots disables Offer draw while the bot thinks or an offer is pending', async (t) => {
  const app = await aplikasi(t);
  app.start();
  assert.equal(app.action('Abort').disabled, undefined);
  assert.equal(app.action('Offer draw').disabled, true);
  assert.ok(app.row().note);
  app.move('e2', 'e4');
  assert.equal(app.action('Abort').disabled, undefined);
  assert.equal(app.action('Offer draw').disabled, true);
  assert.ok(app.row().note);
  app.botMove('e7e5');
  assert.equal(app.action('Abort'), undefined);
  assert.equal(app.action('Resign').disabled, undefined);
  assert.equal(app.action('Offer draw').disabled, false);
  assert.equal(app.row().note, undefined);
  app.setThinking(true);
  assert.equal(app.action('Offer draw').disabled, true);
  assert.equal(app.action('Offer draw').reason, 'Wait for Pip');
  app.setThinking(false);
  assert.equal(app.action('Offer draw').disabled, false);
  act(() => { void app.action('Offer draw').onClick(); });
  assert.equal(app.action('Offer draw').disabled, true);
  await settle(() => app.offer.resolve({ lines: [] }));
  assert.equal(app.action('Offer draw').disabled, false);
});

test('Play Bots ignores a stopped hint instead of drawing a stale arrow', async (t) => {
  const pending = deferred();
  const app = await aplikasi(t, { search: () => pending.promise });
  app.start();
  act(() => { void app.hint().onClick(); });
  await settle(() => pending.resolve({ bestmove: 'e2e4', lines: [], stopped: true }));
  assert.deepEqual(app.board().panah, []);
});

test('Play Bots logs a failed hint search and keeps the board playable', async (t) => {
  const galat = new Error('hint engine unavailable');
  const tercatat = [];
  const consoleAsli = console.error;
  console.error = (...args) => { tercatat.push(args); };
  t.after(() => { console.error = consoleAsli; });
  const app = await aplikasi(t, { search: async () => { throw galat; } });
  app.start();
  await act(async () => { await app.hint().onClick(); });
  assert.deepEqual(app.board().panah, []);
  assert.equal(app.phase(), 'playing');
  assert.ok(tercatat.some((args) => String(args[0]).includes('[play-bots] petunjuk gagal') && args[1] === galat));
});

test('Play Bots ignores a draw response after the position changes', async (t) => {
  const pending = deferred();
  const app = await aplikasi(t, { search: () => pending.promise });
  app.start();
  app.move('e2', 'e4');
  app.botMove('e7e5');
  act(() => { void app.action('Offer draw').onClick(); });
  assert.equal(app.action('Offer draw').disabled, true);
  app.move('g1', 'f3');
  await settle(() => pending.resolve({ lines: [{ score: { cp: 0 } }] }));
  assert.deepEqual(app.calls.toasts, []);
  assert.equal(app.action('Offer draw').disabled, false);
});

test('Play Bots uses a modal Resign sheet with initial Cancel focus and a red confirmation; dismissals do not end the game', async (t) => {
  const advance = timers(t);
  const app = await aplikasi(t, { saved: ['e4', 'e5'] });
  const open = () => act(() => app.action('Resign').onClick());
  const confirm = () => app.button('Resign');
  for (const dismissal of ['Cancel', 'sheet']) {
    open();
    assert.equal(app.dialog().open, true);
    const sheet = app.view.root.findAllByType('section').find((node) => node.props['data-sheet'] === 'Resign');
    assert.equal(sheet.findByType('p').children[0], 'Are you sure you want to resign?');
    assert.equal(app.button('Cancel')['data-autofocus'], true);
    assert.match(confirm().className, /\bbtn-danger\b/);
    assert.doesNotMatch(confirm().className, /btn-primary/);
    assert.equal(confirm()['data-autofocus'], undefined);
    const before = app.board().waktu('w');
    advance(500);
    assert.equal(app.board().waktu('w'), before - 500);
    if (dismissal === 'Cancel') act(() => app.button('Cancel').onClick());
    else act(() => app.dialog().onCancel());
    assert.equal(app.dialog().open, false);
    assert.equal(app.phase(), 'playing');
    assert.deepEqual(app.calls.native, []);
    assert.deepEqual(app.calls.legacy, []);
  }
  const source = read('src/halaman/PlayBots/ResignDialog.jsx');
  assert.match(source, /<Sheet open=\{open\} onClose=\{onCancel\} title=\{t\("play\.resign"\)\}/);
  assert.match(source, /t\("play\.confirmResign"\)/);
  assert.doesNotMatch(source, /ConfirmSheet|DialogKonfirmasi/);
  const shared = read('src/components/ui/sheet.tsx');
  assert.match(shared, /onClick=\{requestClose\} aria-label=\{t\('common\.close'\)\}/);
  assert.match(shared, /onCancel=\{\(e\) =>/);
  assert.match(shared, /onClick=\{\(e\) => pressedOutside\.current && outside\(e\) && requestClose\(\)\}/);
});

test('Play Bots stops on resignation, saves once, waits 450 ms after saving and keeps the result and panel actions', async (t) => {
  const advance = timers(t);
  const app = await aplikasi(t);
  app.start(); app.move('e2', 'e4'); app.botMove('e7e5');
  act(() => app.action('Resign').onClick());
  advance(500);
  act(() => app.button('Resign').onClick());
  assert.equal(app.phase(), 'finished');
  assert.equal(app.dialog().open, false);
  assert.deepEqual(app.over().end, { result: '0-1', reason: 'resign' });
  assert.equal(app.over().open, false);
  assert.equal(app.over().reviewReady, false);
  assert.equal(app.endActions().savedId, null);
  assert.equal(app.endActions().reviewFailed, undefined);
  // Simpan hanya ke penyimpanan file (tabel `games`); basis data report layar
  // Database tidak boleh menerima riwayat Play Bots lagi.
  assert.deepEqual(app.calls.native, [], 'Play Bots tidak menulis ke basis data report');
  assert.equal(app.calls.legacy.length, 1);
  assert.equal(app.calls.legacy[0].result, '0-1');
  assert.equal(app.calls.legacy[0].termination, 'resign');
  assert.equal(app.calls.legacy[0].konteks, 'play-bots');
  assert.equal(app.calls.legacy[0].source, 'bot');
  assert.equal(app.calls.legacy[0].chess.pgn().includes('[Termination "resign"]'), true);
  const stopped = app.board().waktu('w');
  advance(1200);
  assert.equal(app.board().waktu('w'), stopped);
  assert.equal(app.over().open, false);
  await settle(() => app.native.resolve({ tersimpan: 1 }));
  advance(1000);
  assert.equal(app.over().open, false);
  await settle(() => app.legacy.resolve({ id: 'saved-id' }));
  assert.equal(app.over().reviewReady, true);
  assert.equal(app.endActions().savedId, 'saved-id');
  assert.equal(app.over().open, false);
  advance(449); assert.equal(app.over().open, false);
  advance(1); assert.equal(app.over().open, true);
  act(() => app.over().onClose());
  assert.equal(app.over().open, false);
  assert.equal(app.phase(), 'finished');
  assert.equal(app.endActions().savedId, 'saved-id');
  act(() => app.endActions().onReview('saved-id'));
  assert.match(app.calls.reviews[0], /\[Result "0-1"\]/);
  act(() => app.endActions().onRematch());
  assert.equal(app.phase(), 'playing');
  assert.deepEqual(app.board().game.sans, []);
  assert.equal(app.board().orientasi, 'b');
  assert.equal(app.sesi.bacaPilihanBots().bot.id, 'pip');
  assert.equal(app.sesi.bacaPilihanBots().tc, '3+2');
  assert.equal(app.sesi.bacaPilihanBots().color, 'b');
});

test('Play Bots records Black resignation and New game returns to the last bot and time control', async (t) => {
  const advance = timers(t);
  const app = await aplikasi(t, { color: 'w', tc: '5+0', bot: 'ivan', saved: { botId: 'pip', userColor: 'b', tc: '3+2', sans: ['e4', 'e5'] } });
  act(() => app.action('Resign').onClick());
  act(() => app.button('Resign').onClick());
  assert.deepEqual(app.over().end, { result: '1-0', reason: 'resign' });
  assert.equal(app.calls.legacy[0].result, '1-0');
  await settle(() => app.legacy.resolve({ id: 'saved-black' }));
  advance(450);
  assert.equal(app.over().open, true);
  act(() => app.over().onNew());
  assert.equal(app.phase(), 'setup');
  assert.equal(app.setup().bot.id, 'pip');
  assert.equal(app.sesi.bacaPilihanBots().bot.id, 'pip');
  assert.equal(app.sesi.bacaPilihanBots().tc, '3+2');
  assert.equal(app.sesi.bacaPilihanBots().color, 'w');
});

test('Play Bots closes an unanswered Resign dialog when the clock ends the game', async (t) => {
  const advance = timers(t);
  const app = await aplikasi(t, { tc: '1+0', saved: { sans: ['e4', 'e5'], clock: { w: 500, b: 60000 } } });
  act(() => app.action('Resign').onClick());
  assert.equal(app.dialog().open, true);
  advance(400);
  assert.equal(app.dialog().open, true);
  assert.equal(app.phase(), 'playing');
  advance(100);
  assert.equal(app.dialog().open, false);
  assert.equal(app.phase(), 'finished');
  assert.deepEqual(app.over().end, { result: '0-1', reason: 'timeout' });
  assert.equal(app.calls.legacy[0].termination, 'timeout');
  assert.deepEqual(app.calls.native, []);
  await settle(() => app.legacy.resolve({ id: 'timeout' }));
  advance(450);
  assert.equal(app.over().open, true);
});

test('Play Bots leaves Game review disabled after save failure in both dialog and panel', async (t) => {
  const advance = timers(t);
  const app = await aplikasi(t, { saved: ['e4', 'e5'] });
  act(() => app.action('Resign').onClick());
  act(() => app.button('Resign').onClick());
  await settle(() => app.legacy.reject(new Error('legacy failed')));
  assert.equal(app.over().reviewReady, false);
  assert.equal(app.endActions().savedId, null);
  assert.equal(app.endActions().reviewFailed, undefined);
  assert.equal(app.over().open, false);
  advance(449); assert.equal(app.over().open, false);
  advance(1); assert.equal(app.over().open, true);
  assert.equal(app.over().reviewReady, false);
  assert.ok(app.calls.toasts.some(([message, level]) => message === labels.play.saveFailed && level === 'error'));
  act(() => app.over().onReview());
  assert.deepEqual(app.calls.reviews, []);
  act(() => app.over().onClose());
  assert.equal(app.phase(), 'finished');
  assert.equal(app.endActions().savedId, null);
  assert.equal(app.live.loadLiveGame('bot', app.sesi.scopeBots('test')).sans.length, 2);
});

test('Play Bots translations already provide the reference confirmation and Abort note', () => {
  const id = JSON.parse(read('src/lib/terjemahan/id/permainan.json'));
  assert.equal(labels.play.confirmResign, 'Are you sure you want to resign?');
  assert.equal(labels.play.abortNote, 'Until both sides have moved, Abort ends the game without a result.');
  assert.equal(id.play.confirmResign, 'Anda yakin ingin menyerah?');
  assert.ok(id.play.abortNote.includes('tanpa hasil'));
});

test('Play Bots hides only the native evaluation UI when assistance is off, in setup and in game', async (t) => {
  const app = await aplikasi(t);
  const state = () => app.view.root.findByProps({ 'data-uji': 'play-bots' }).props['data-evaluasi'];
  assert.equal(state(), 'off');
  assert.equal(app.board().evaluasi, undefined);
  app.setEval(true);
  assert.equal(state(), 'on');
  assert.equal(app.board().evaluasi, undefined, 'setup does not request a match score');
  app.start();
  assert.equal(state(), 'on');
  assert.deepEqual(app.board().evaluasi, { cp: 120 });
  app.setEval(false);
  assert.equal(state(), 'off');
  assert.equal(app.board().evaluasi, undefined);
  const css = read('src/halaman/PlayBots/play-bots.css');
  assert.match(css, /\.play-bots\[data-evaluasi="off"\] \.main-catur__board-frame > div:first-child\s*\{\s*visibility:\s*hidden;/);
  assert.doesNotMatch(css, /\.play-bots\[data-evaluasi="off"\][^{}]*\{[^}]*display:\s*none/);
});

const ELO_MAIA = [250, 400, 550, 700, 850, 1000, 1150, 1300, 1450, 1600, 1750, 1900, 2050, 2200, 2350, 2500];

test('Play Bots Maia offers every 150-point Elo through 2500 and preserves it independently from standard bots', (t) => {
  const { bacaPilihanBots, simpanPilihanBots, botBots, pemainBots, local } = module(t);
  const load = buatPemuatJsx();
  const { MAIA_ELO_VALUES, MAIA_ELO_TANDA, MAIA_ELO_MAKS, normalisasiEloMaia } = load('src/halaman/PlayBots/maia.js');
  assert.deepEqual(MAIA_ELO_VALUES, ELO_MAIA);
  assert.deepEqual(MAIA_ELO_TANDA, ['250', '700', '1000', '1450', '1900', '2500'].map(Number));
  assert.equal(MAIA_ELO_MAKS, 2500);
  assert.equal(normalisasiEloMaia(399), 400);
  assert.equal(normalisasiEloMaia(651), 700);
  assert.equal(normalisasiEloMaia(2600), 2500);
  assert.equal(normalisasiEloMaia(99999), 2500);
  assert.equal(normalisasiEloMaia('invalid'), 250);
  assert.equal(botBots('maia').elo, 250);
  assert.equal(botBots('maia', 1450).name, 'Maia');
  assert.deepEqual(pemainBots('w', botBots('maia', 1450), 'Anda', 'Maia'), { w: { type: 'human', name: 'Anda' }, b: { type: 'engine', engine: 'maia-play-bots' }, engines: [{ id: 'maia-play-bots', label: 'Maia' }] });
  assert.deepEqual(pemainBots('b', botBots('maia', 1450), 'Anda', 'Maia'), { w: { type: 'engine', engine: 'maia-play-bots' }, b: { type: 'human', name: 'Anda' }, engines: [{ id: 'maia-play-bots', label: 'Maia' }] });
  simpanPilihanBots({ bot: botBots('maia', 1450), color: 'b', tc: '5+0' });
  assert.deepEqual(JSON.parse(local.getItem('maestro-play-bots:setup')), { bot: 'maia', color: 'b', tc: '5+0', maiaElo: 1450 });
  assert.equal(bacaPilihanBots().bot.elo, 1450);
  simpanPilihanBots({ bot: botBots('pip'), maiaElo: 1450, color: 'w', tc: '3+2' });
  assert.equal(bacaPilihanBots().bot.id, 'pip');
  assert.equal(bacaPilihanBots().maiaElo, 1450);
  simpanPilihanBots({ bot: botBots('maia', 250), maiaElo: 1450, color: 'w', tc: '3+2' });
  assert.equal(bacaPilihanBots().maiaElo, 250);
  assert.equal(bacaPilihanBots().bot.elo, 250);
});

test('Play Bots Maia accordion selects and updates the bot preview and native board for every slider value', async (t) => {
  const app = await aplikasi(t);
  assert.equal(app.grid().selected.id, 'pip');
  assert.equal(app.maia().props['data-selected'], false);
  assert.equal(app.maia().findByType('button').props['aria-expanded'], false);
  assert.equal(app.maia().findByProps({ id: app.maia().findByType('button').props['aria-controls'] }).props.hidden, true);
  app.toggleMaia();
  assert.equal(app.maia().props['data-selected'], true);
  assert.equal(app.maia().findByType('button').props['aria-expanded'], true);
  assert.equal(app.maia().findByProps({ id: app.maia().findByType('button').props['aria-controls'] }).props.hidden, false);
  assert.equal(app.slider().props.min, 0);
  assert.equal(app.slider().props.max, ELO_MAIA.length - 1);
  assert.equal(app.slider().props.step, 1);
  assert.equal(app.slider().props['aria-label'], 'Maia Elo');
  assert.equal(app.slider().props['data-elo'], 250);
  assert.deepEqual(app.maia().findAllByProps({ className: 'play-bots__maia-labels' })[0].findAllByType('span').map((span) => span.children.join('')), ['250', '700', '1000', '1450', '1900', '2500']);
  assert.equal(app.maia().findAllByProps({ className: 'play-bots__maia-ticks' })[0].findAllByType('span').length, 6);
  assert.equal(app.maia().findByProps({ 'data-uji': 'play-bots-maia-level' }).children.join(''), '1');
  for (const elo of ELO_MAIA) {
    app.changeElo(elo);
    assert.equal(app.setup().bot.id, 'maia');
    assert.equal(app.setup().bot.elo, elo);
    assert.equal(app.slider().props.value, ELO_MAIA.indexOf(elo));
    assert.equal(app.slider().props['aria-valuetext'], `${elo} Elo`);
    assert.equal(app.slider().props['data-elo'], elo);
    assert.equal(app.maia().findByProps({ 'data-uji': 'play-bots-maia-level' }).children.join(''), String(ELO_MAIA.indexOf(elo) + 1));
    assert.equal(app.maia().findByType('output').children.join(''), String(elo));
    assert.equal(app.board().engines[0].id, 'maia-play-bots');
    assert.equal(app.board().setup.b.engine, 'maia-play-bots');
    assert.equal(app.board().setup.engines[0].label, 'Maia');
    assert.equal(labelPapan(app).text, `Maia (${elo})`);
  }
  act(() => app.grid().onSelect(app.sesi.botBots('pip')));
  assert.equal(app.maia().props['data-selected'], false);
  assert.equal(app.maia().findByType('button').props['aria-expanded'], true);
  assert.equal(app.slider().props.value, ELO_MAIA.length - 1);
  app.toggleMaia();
  assert.equal(app.setup().bot.id, 'maia');
  assert.equal(app.setup().bot.elo, 2500);
  assert.equal(app.maia().findByType('button').props['aria-expanded'], true);
  app.toggleMaia();
  assert.equal(app.maia().findByType('button').props['aria-expanded'], false);
  assert.equal(app.setup().bot.id, 'maia');
  const css = read('src/halaman/PlayBots/play-bots.css');
  assert.match(css, /\.play-bots__maia \{[^}]*max-width:\s*340px;[^}]*border:\s*1px solid #383531;[^}]*border-radius:\s*6px;[^}]*background-color:\s*#262421/);
  assert.match(css, /\.play-bots__maia-trigger \{[^}]*padding:\s*10px 14px;/);
  assert.doesNotMatch(css, /\.play-bots__maia-trigger \{[^}]*position:\s*absolute/);
  assert.match(css, /\.play-bots__maia\.is-open \.play-bots__maia-chip \{[^}]*display:\s*none/);
  assert.match(css, /\.play-bots__maia-slider input \{[^}]*height:\s*28px;/);
  assert.match(css, /\.play-bots__maia-slider input::-webkit-slider-thumb \{[^}]*width:\s*28px;[^}]*height:\s*28px;[^}]*background-color:\s*#bdbdbd/);
  assert.match(css, /\.play-bots__maia-ticks span \{[^}]*width:\s*1px;[^}]*height:\s*8px;[^}]*background-color:\s*#6e6c69/);
  assert.match(css, /\.play-bots__maia-labels \{[^}]*color:\s*#9e9e9e;[^}]*font-size:\s*13px/);
  assert.doesNotMatch(css, /\.play-bots__maia[^{}]*\{[^}]*gradient/);
});

test('Play Bots routes Maia turns to the Maia engine with the chosen Elo and no Stockfish search', async (t) => {
  const app = await aplikasi(t, { bot: 'maia', elo: 1450 });
  app.start();
  app.move('e2', 'e4');
  assert.equal(await app.think(), 'e7e5');
  assert.deepEqual(app.calls.maia, [{ fen: app.board().fen, options: { rating: 1450, ratingLawan: 1450 } }]);
  assert.deepEqual(app.calls.stockfish, []);
  assert.equal(app.calls.healthy, 0);
  assert.equal(app.snapshot().botId, 'maia');
  assert.equal(app.snapshot().botElo, 1450);
  assert.equal(await app.think(() => false), null);
  assert.equal(app.calls.maia.length, 2);
  app.botMove('e7e5');
  assert.equal(app.board().game.sans.length, 2);
});

test('Play Bots keeps standard bots on Stockfish and never adds Maia Elo to their snapshots', async (t) => {
  const app = await aplikasi(t, { bot: 'pip' });
  app.start();
  app.move('e2', 'e4');
  assert.equal(await app.think(), 'e7e5');
  assert.deepEqual(app.calls.maia, []);
  assert.equal(app.calls.stockfish.length, 1);
  assert.equal(app.calls.stockfish[0].bot.id, 'pip');
  assert.equal(app.calls.healthy, 1);
  assert.equal(Object.hasOwn(app.snapshot(), 'botElo'), false);
});

test('Play Bots Maia rematch swaps colors and New game retains the same Maia and Elo', async (t) => {
  const app = await aplikasi(t, { bot: 'maia', elo: 1450, color: 'w', tc: '5+0', saved: ['e4', 'e5'] });
  assert.equal(labelPapan(app).text, 'Maia (1450)');
  act(() => app.action('Resign').onClick());
  act(() => app.button('Resign').onClick());
  await settle(() => app.legacy.resolve({ id: 'maia-saved' }));
  act(() => app.endActions().onRematch());
  assert.equal(app.phase(), 'playing');
  assert.equal(app.board().orientasi, 'b');
  assert.equal(app.board().match.w.engine, 'maia-play-bots');
  assert.equal(app.board().match.b.name, 'You');
  assert.equal(labelPapan(app).text, 'Maia (1450)');
  assert.equal(app.sesi.bacaPilihanBots().color, 'b');
  assert.equal(app.sesi.bacaPilihanBots().bot.elo, 1450);
  assert.equal(app.sesi.bacaPilihanBots().tc, '5+0');
  app.botMove('e2e4'); app.move('e7', 'e5');
  act(() => app.action('Resign').onClick());
  act(() => app.button('Resign').onClick());
  act(() => app.endActions().onNew());
  assert.equal(app.phase(), 'setup');
  assert.equal(app.setup().bot.id, 'maia');
  assert.equal(app.setup().bot.elo, 1450);
  assert.equal(app.slider().props.value, ELO_MAIA.indexOf(1450));
  assert.equal(app.maia().findByType('button').props['aria-expanded'], true);
});

test('Play Bots resumes Maia Elo from the live game and returns to setup with that Elo', async (t) => {
  const app = await aplikasi(t, { bot: 'pip', color: 'w', tc: '3+2', saved: { botId: 'maia', botElo: 700, userColor: 'b', tc: '5+0', sans: ['e4', 'e5'] } });
  assert.equal(app.phase(), 'playing');
  assert.equal(labelPapan(app).text, 'Maia (700)');
  assert.equal(app.board().match.w.engine, 'maia-play-bots');
  assert.equal(app.snapshot().botElo, 700);
  assert.equal(app.sesi.bacaPartaiBots(app.sesi.scopeBots('test')).botElo, 700);
  act(() => app.action('Resign').onClick());
  act(() => app.button('Resign').onClick());
  await settle(() => app.legacy.resolve({ id: 'maia-resumed' }));
  act(() => app.endActions().onNew());
  assert.equal(app.phase(), 'setup');
  assert.equal(app.setup().bot.id, 'maia');
  assert.equal(app.setup().bot.elo, 700);
  assert.equal(app.slider().props.value, ELO_MAIA.indexOf(700));
  assert.equal(app.sesi.bacaPilihanBots().maiaElo, 700);
});
