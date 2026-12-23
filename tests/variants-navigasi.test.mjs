import assert from 'node:assert/strict';
import test from 'node:test';
import { buatPemuatJsx } from './bantuImporJsx.mjs';

const links = buatPemuatJsx()('src/halaman/Variants/links.ts');
const { hashRoute, isVariantRoute, normalisasiRuteVarian, parseVariantRoute, variantGameUrl, variantHref, variantHistoryKey, variantHistoryOwner, variantHistoryTarget, variantLinkClick, variantResumeUrl, writeVariantHash } = links;

function browser(hash = '', state = { __NA: true, __N: true, next: { tree: ['root'] } }) {
  const lokasi = { pathname: '/Maestro-Chess/', search: '?mode=test', hash };
  const calls = [];
  const history = {
    state,
    pushState(state, _, url) { calls.push(['push', url, state]); this.state = state; lokasi.hash = new URL(url, 'https://example.test').hash; },
    replaceState(state, _, url) { calls.push(['replace', url, state]); this.state = state; lokasi.hash = new URL(url, 'https://example.test').hash; },
  };
  return { location: lokasi, history, calls };
}

function globalWindow(t, value) {
  const lama = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, writable: true, value });
  t.after(() => { if (lama) Object.defineProperty(globalThis, 'window', lama); else delete globalThis.window; });
}

test('rute Variants mencocokkan alias, ID, query dan rute tidak dikenal tanpa router', () => {
  assert.equal(hashRoute('#/variants'), '/variants');
  assert.equal(hashRoute('#'), null);
  assert.equal(hashRoute(''), null);
  assert.equal(isVariantRoute('/variants/gardner/play?vs=human'), true);
  assert.equal(isVariantRoute('/review/abc'), true);
  assert.equal(isVariantRoute('/reviewing'), false);
  assert.equal(isVariantRoute('/other'), false);
  assert.equal(normalisasiRuteVarian('/'), '/variants');
  assert.equal(normalisasiRuteVarian('/?x=1'), '/variants?x=1');
  assert.equal(normalisasiRuteVarian('/variants/'), '/variants');
  assert.equal(normalisasiRuteVarian('/other'), null);
  assert.equal(parseVariantRoute('/').kind, 'hub');
  assert.equal(parseVariantRoute('/variants/').kind, 'hub');
  assert.equal(parseVariantRoute('/variants/gardner').id, 'gardner');
  assert.equal(parseVariantRoute('/variants/gardner/play?vs=human&tc=none').params.get('vs'), 'human');
  assert.equal(parseVariantRoute('/review').kind, 'review');
  assert.equal(parseVariantRoute('/review').id, undefined);
  assert.equal(parseVariantRoute('/review/variant%3Aopen-chess%3Afoo%252Fbar').id, 'variant:open-chess:foo%2Fbar');
  assert.equal(parseVariantRoute('/review/a%2Fb').id, 'a/b');
  assert.equal(parseVariantRoute('/review/%ZZ').kind, 'notfound');
  assert.equal(parseVariantRoute('/variants//').kind, 'notfound');
  assert.equal(parseVariantRoute('/variants/gardner/other').kind, 'notfound');
  assert.equal(parseVariantRoute('/other').kind, 'notfound');
  assert.equal(variantHref('/variants/gardner'), '#/variants/gardner');
  assert.equal(variantHref('/'), '#/variants');
});

test('tautan hash mencegat hanya klik biasa; modifier dan klik tengah tetap native', () => {
  let navigasi = 0;
  const klik = (nilai = {}) => {
    const event = { button: 0, preventDefault() { event.prevented = true; }, ...nilai };
    variantLinkClick(event, () => navigasi++);
    return event;
  };
  assert.equal(klik().prevented, true);
  assert.equal(navigasi, 1);
  for (const nilai of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }, { defaultPrevented: true }, { currentTarget: { target: '_blank' } }]) assert.equal(klik(nilai).prevented, undefined);
  assert.equal(navigasi, 1);
});

test('URL permainan dan resume mempertahankan parameter serta format lama', () => {
  assert.equal(variantGameUrl('gardner', { bot: 'lola', color: 'b', tc: '3+2' }), '/variants/gardner/play?bot=lola&color=b&tc=3%2B2');
  assert.equal(variantGameUrl('gardner', { tc: 'none', twoPlayers: true, autoFlip: true, resume: true }), '/variants/gardner/play?vs=human&tc=none&flip=1&resume=1');
  const live = { kind: 'variant', variantId: 'gardner', tc: 'none', botId: 'lola', userColor: 'b', sans: ['b3'], moves: ['b2b3'], savedAt: 1 };
  assert.equal(variantResumeUrl(live), '/variants/gardner/play?bot=lola&color=b&tc=none&resume=1');
});

test('History API mempertahankan Next, base path, search dan pemilik tab tanpa menulis ulang hash yang sama', (t) => {
  const awal = { __NA: true, __N: true, tree: ['root'], idx: 8 };
  const win = browser('#/variants', awal);
  globalWindow(t, win);
  assert.equal(writeVariantHash('/variants', true, 'tab:a'), true);
  assert.deepEqual(win.history.state, { ...awal, maestroVariants: { tabId: 'tab:a' } });
  assert.equal(win.calls[0][0], 'replace');
  assert.equal(win.calls[0][1], '/Maestro-Chess/?mode=test#/variants');
  assert.equal(writeVariantHash('/variants', false, 'tab:a'), false);
  assert.equal(writeVariantHash('/variants/gardner', false, 'tab:a'), true);
  assert.equal(win.calls[1][0], 'push');
  assert.equal(win.calls[1][1], '/Maestro-Chess/?mode=test#/variants/gardner');
  assert.deepEqual(win.history.state, { ...awal, maestroVariants: { tabId: 'tab:a' } });
  assert.equal(writeVariantHash('/variants/gardner', true, 'tab:b'), true);
  assert.equal(win.calls[2][0], 'replace');
  assert.equal(variantHistoryOwner(win.history.state), 'tab:b');
  assert.equal(writeVariantHash(null, true), true);
  assert.deepEqual(win.history.state, awal);
  assert.equal(win.calls[3][1], '/Maestro-Chess/?mode=test');
  assert.equal(writeVariantHash(null, true), false);
});

test('history pemilik tab yang ditutup kembali ke hub aktif dan dua event tidak mengulang perubahan', (t) => {
  const awal = { __NA: true, __N: true };
  const win = browser('#/variants/gardner/play?resume=1', { ...awal, maestroVariants: { tabId: 'tab:closed' } });
  globalWindow(t, win);
  const daftar = [{ id: 'tab:a' }, { id: 'tab:b' }];
  const path = hashRoute(win.location.hash);
  const target = variantHistoryTarget(path, win.history.state, daftar, 'tab:b');
  assert.deepEqual(target, { tabId: 'tab:b', path: '/variants', stale: true });
  const kunciLama = variantHistoryKey(path, win.history.state, 'tab:b');
  assert.equal(writeVariantHash(target.path, true, target.tabId), true);
  const kunciBaru = variantHistoryKey(hashRoute(win.location.hash), win.history.state, 'tab:b');
  assert.notEqual(kunciBaru, kunciLama);
  assert.equal(variantHistoryKey(hashRoute(win.location.hash), win.history.state, 'tab:b'), kunciBaru);
  assert.equal(writeVariantHash(target.path, true, target.tabId), false);
  assert.deepEqual(variantHistoryTarget('/review/id', { maestroVariants: { tabId: 'tab:a' } }, daftar, 'tab:b'), { tabId: 'tab:a', path: '/review/id', stale: false });
  assert.deepEqual(variantHistoryTarget('/review/id', awal, daftar, 'tab:b'), { tabId: 'tab:b', path: '/review/id', stale: false });
  assert.equal(variantHistoryTarget('/other', awal, daftar, 'tab:b'), null);
});
