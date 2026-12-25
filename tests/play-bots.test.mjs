import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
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

async function aplikasi(t, { color = 'w', tc = '3+2', bot = 'pip', saved, evalBar = false } = {}) {
  globals(t);
  const config = React.createContext({ theme: ['dark'], haptics: [false] });
  const calls = { native: [], legacy: [], clear: [], toasts: [], reviews: [] };
  const native = deferred(), legacy = deferred(), offer = deferred();
  let view, thinking = false, botOptions, hook, live, sesi;
  let assist = { eval: evalBar, threats: false, suggest: false, feedback: false, engine: false };
  const Papan = () => null, SetupPanel = () => null, Empty = () => null, Icon = () => null;
  const ActionButton = () => null, ActionRow = ({ children }) => children, EndActions = () => null, GameOverDialog = () => null;
  const Sheet = ({ open, title, children }) => open ? React.createElement('section', { 'data-sheet': title }, children) : null;
  const GameSidePanel = ({ actions }) => actions;
  const ui = { KELAS_TOMBOL_SEKUNDER: '', KELAS_TOMBOL_UTAMA_PANEL: '', Sheet, Toaster: Empty, toast: (...args) => calls.toasts.push(args) };
  const facade = { ActionButton, ActionRow, AssistToggles: Empty, BotCard: Empty, BotFailedAlert: Empty, BotGrid: Empty, BotTitle: Empty, botPortrait: noop, ColorPicker: Empty, EndActions, GameAnnouncer: Empty, GameHeading: Empty, GameMoves: Empty, GameNav: Empty, GameOverDialog, GameSidePanel, HintButton: Empty, SetupPanel, TimeControlPicker: Empty, useBoardKeys: noop, useBotChat: () => ({ say: noop, react: noop, reset: noop }), useBotTurn: (options) => { botOptions = options; return { thinking, failed: false, retry: noop, dismiss: noop, reset: noop }; }, useFreshMoves: () => ({ reset: noop }), get useGameEnd() { return hook; }, useLiveGameAutosave: () => ({ forget: noop }) };
  const core = buatPemuatJsx({ 'src/lib/suaraPermainan.ts': { useGameSound: sound, sanSound: () => 'move' } });
  const game = core('src/modul/permainan/useGame.ts'), clock = core('src/modul/permainan/useClock.ts');
  const result = core('src/modul/permainan/result.ts'), takeback = core('src/modul/permainan/takeback.ts'), time = core('src/modul/permainan/timeControl.ts');
  const load = buatPemuatJsx({
    'src/components/chess/permainan.js': facade,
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
    'src/modul/permainan/index.js': { useGame: game.useGame, useClock: clock.useClock, userOutcome: result.userOutcome, botMood: result.botMood, takebackPlies: takeback.takebackPlies, timeControl: time.timeControl, botAcceptsDraw: () => false, botMove: noop, botName: (b) => b.name, PLAYER: { you: 'You' } },
    'src/modul/analisis/permainan.js': { gradeBadge: noop, useAssist: ({ assist: settings }) => ({ lines: [], quality: noop, score: settings.eval ? { cp: 120 } : undefined }), winPercent: () => 50 },
    'src/modul/analisis/uci/engine.ts': { healthyEngine: () => ({ search: () => offer.promise, stop: noop, destroy: noop }) },
    'src/modul/papan/permainan.js': { isUciMove: (value) => !!value, parseUci: noop, moveNumbering: () => ({ startNumber: 1, blackFirst: false }), timeoutResult: (_chess, side) => ({ result: side === 'w' ? '0-1' : '1-0', reason: 'timeout' }) },
    'src/modul/koleksi/permainan.js': { clearLiveGame: (...args) => { calls.clear.push(args); live.clearLiveGame(...args); }, saveGame: (value) => { calls.legacy.push(value); return legacy.promise; } },
    'src/modul/koleksi/database.js': { simpanBanyakPartai: (value) => { calls.native.push(value); return native.promise; } },
  }, { 'react-i18next': { useTranslation: () => ({ t: translate }) }, '@phosphor-icons/react': { CaretDown: Icon, Flag: Icon, Handshake: Icon } });
  hook = load('src/components/chess/useGameEnd.ts').useGameEnd;
  live = load('src/modul/koleksi/liveGame.ts');
  sesi = load('src/halaman/PlayBots/sesi.js');
  sesi.simpanPilihanBots({ bot: sesi.botBots(bot), color, tc });
  if (saved) live.saveLiveGame({ kind: 'bot', botId: bot, userColor: color, tc, fen: FEN, ...(Array.isArray(saved) ? { sans: saved } : saved), savedAt: Date.now() }, sesi.scopeBots('test'));
  const PlayBots = load('src/halaman/PlayBots/PlayBots.jsx').default;
  const ResignDialog = load('src/halaman/PlayBots/ResignDialog.jsx').default;
  const props = { aktif: true, tabId: 'test', onAnalisa: (value) => calls.reviews.push(value) };
  const refresh = () => view.update(React.createElement(PlayBots, props));
  await act(async () => { view = TestRenderer.create(React.createElement(PlayBots, props)); await new Promise((resolve) => setImmediate(resolve)); });
  t.after(() => act(() => view.unmount()));
  const board = () => view.root.findByType(Papan).props;
  const phase = () => board().phase;
  const action = (label) => view.root.findAllByType(ActionButton).find((node) => node.props.label === label)?.props;
  const row = () => view.root.findByType(ActionRow).props;
  const setup = () => view.root.findByType(SetupPanel).props;
  const dialog = () => view.root.findByType(ResignDialog).props;
  const over = () => view.root.findByType(GameOverDialog).props;
  const endActions = () => view.root.findByType(EndActions).props;
  const button = (label) => view.root.findByType(ResignDialog).findAllByType('button').find((node) => node.children.includes(label)).props;
  const start = () => act(() => setup().footer.props.onClick());
  const move = (from, to) => act(() => board().onLangkah({ from, to }, false, board().fen));
  const botMove = (uci) => act(() => botOptions.onMove(uci));
  const setThinking = (value) => { thinking = value; act(refresh); };
  const setEval = (value) => { assist = { ...assist, eval: value }; act(refresh); };
  return { calls, native, legacy, offer, live, sesi, view, phase, action, row, setup, dialog, over, endActions, button, start, move, botMove, board, setThinking, setEval };
}

function timers(t) {
  let now = 0;
  t.mock.method(performance, 'now', () => now);
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  return (ms) => act(() => { now += ms; t.mock.timers.tick(ms); });
}

async function settle(fn) { await act(async () => { fn(); await new Promise((resolve) => setImmediate(resolve)); }); }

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
  assert.equal(app.calls.native.length, 1);
  assert.equal(app.calls.legacy.length, 1);
  assert.equal(app.calls.legacy[0].result, '0-1');
  assert.equal(app.calls.legacy[0].termination, 'resign');
  assert.equal(app.calls.native[0][0].result, '0-1');
  assert.equal(app.calls.native[0][0].pgn.includes('[Termination "resign"]'), true);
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
  await settle(() => { app.native.resolve({ tersimpan: 1 }); app.legacy.resolve({ id: 'saved-black' }); });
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
  assert.equal(app.calls.native.length, 1);
  await settle(() => { app.native.resolve({ tersimpan: 1 }); app.legacy.resolve({ id: 'timeout' }); });
  advance(450);
  assert.equal(app.over().open, true);
});

test('Play Bots leaves Game review disabled after save failure in both dialog and panel', async (t) => {
  const advance = timers(t);
  const app = await aplikasi(t, { saved: ['e4', 'e5'] });
  act(() => app.action('Resign').onClick());
  act(() => app.button('Resign').onClick());
  await settle(() => { app.native.reject(new Error('native failed')); app.legacy.reject(new Error('legacy failed')); });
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
