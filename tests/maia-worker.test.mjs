import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const sumber = readFileSync(new URL('../public/engine/maia3/maia-pekerja.js', import.meta.url), 'utf8');
const flush = () => new Promise((resolve) => setImmediate(resolve));
const hasil = () => ({ logits_move: { data: new Float32Array(4352) }, logits_value: { data: new Float32Array(3) } });
const pesan = (id) => ({
  data: {
    jenis: 'inferensi', id,
    token: new ArrayBuffer(64 * 12 * 4), eloSelf: new ArrayBuffer(4), eloOppo: new ArrayBuffer(4), jumlah: 1,
  },
});

function buatWorker(run) {
  const messages = [];
  const context = vm.createContext({
    console, URL, ArrayBuffer, Float32Array, Uint8Array, Blob, Promise, setTimeout, clearTimeout,
    self: {
      location: { href: 'https://example.test/engine/maia3/maia-pekerja.js', origin: 'https://example.test' },
      postMessage: (message) => messages.push(message),
    },
    ort: { Tensor: class { constructor(type, data, dimensions) { Object.assign(this, { type, data, dimensions }); } } },
    indexedDB: {}, fetch: async () => { throw new Error('not used'); }, importScripts: () => {},
  });
  vm.runInContext(sumber, context);
  context.__sesi = { run };
  vm.runInContext('sesi = __sesi', context);
  return { context, messages };
}

test('Maia worker runs inference one at a time and responds in order', async () => {
  let active = 0, maxActive = 0;
  const completions = [];
  const { context, messages } = buatWorker(() => {
    active++;
    maxActive = Math.max(maxActive, active);
    return new Promise((resolve) => completions.push(() => {
      active--;
      resolve(hasil());
    }));
  });

  const first = context.self.onmessage(pesan(1));
  const second = context.self.onmessage(pesan(2));
  await flush();
  assert.equal(maxActive, 1);
  assert.equal(completions.length, 1, 'the second run must wait for the first');
  completions.shift()();
  await flush();
  assert.equal(completions.length, 1);
  completions.shift()();
  await Promise.all([first, second]);
  assert.deepEqual(messages.map((message) => message.id), [1, 2]);
});

test('Maia worker keeps the inference queue alive after a failed run', async () => {
  let active = 0, maxActive = 0, runs = 0;
  const { context, messages } = buatWorker(() => {
    runs++;
    active++;
    maxActive = Math.max(maxActive, active);
    const result = runs === 1 ? Promise.reject(new Error('boom')) : Promise.resolve(hasil());
    return result.finally(() => { active--; });
  });

  await Promise.all([context.self.onmessage(pesan(1)), context.self.onmessage(pesan(2))]);
  assert.equal(maxActive, 1);
  assert.deepEqual(messages.map((message) => [message.jenis, message.id]), [['galat', 1], ['inferensi', 2]]);
});
