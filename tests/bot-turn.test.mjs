import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { buatPemuatJsx } from './bantuImporJsx.mjs';

const { act } = TestRenderer;
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const wait = () => new Promise((resolve) => setTimeout(resolve, 20));

function harness(t) {
  const calls = [], moves = [], toasts = [];
  const load = buatPemuatJsx(
    { 'src/components/ui/kit.ts': { toast: (...args) => toasts.push(args) } },
    { 'react-i18next': { useTranslation: () => ({ t: (value) => value }) } },
  );
  const { useBotTurn } = load('src/components/chess/useBotTurn.ts');
  let state, view;
  function Probe({ options }) { state = useBotTurn(options); return null; }
  const render = async (options) => {
    await act(async () => {
      const element = React.createElement(Probe, { options });
      if (view) view.update(element);
      else view = TestRenderer.create(element);
      await wait();
    });
  };
  t.after(() => { if (view) act(() => view.unmount()); });
  return {
    calls, moves, toasts, render,
    state: () => state,
    options: (position) => ({
      position, side: 'b', toMove: () => true, isOver: () => false,
      think: () => { const call = deferred(); calls.push(call); return call.promise; },
      onMove: (uci) => moves.push(uci), clockLeft: () => 0, tempo: 0,
    }),
    settle: () => act(() => wait()),
  };
}

test('useBotTurn does not play an answer from an abandoned position', async (t) => {
  const app = harness(t);
  await app.render(app.options('one'));
  assert.equal(app.calls.length, 1);
  await app.render(app.options('two'));
  assert.equal(app.calls.length, 2);
  await act(async () => { app.calls[0].resolve('e2e4'); await wait(); });
  assert.deepEqual(app.moves, []);
  await act(async () => { app.calls[1].resolve('e7e5'); await wait(); });
  assert.deepEqual(app.moves, ['e7e5']);
});

test('useBotTurn resets empty-answer and retry state for a new turn', async (t) => {
  const app = harness(t);
  await app.render(app.options('one'));
  for (let i = 0; i < 4; i++) {
    await act(async () => { app.calls[i].resolve(null); await wait(); });
  }
  assert.equal(app.calls.length, 5);
  await app.render(app.options('two'));
  assert.equal(app.calls.length, 6);
  await act(async () => {
    app.calls[4].resolve(null);
    app.calls[5].resolve(null);
    await wait();
  });
  assert.equal(app.state().failed, false);
  assert.equal(app.toasts.length, 0);
  assert.equal(app.calls.length, 7, 'the new turn gets its own retry');
  await act(async () => { app.calls[6].resolve('e7e5'); await wait(); });
  assert.deepEqual(app.moves, ['e7e5']);
});
