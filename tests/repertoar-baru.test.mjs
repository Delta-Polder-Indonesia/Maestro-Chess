import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { buatPemuatJsx } from './bantuImporJsx.mjs';

const { act } = TestRenderer;
const load = buatPemuatJsx({
  'src/components/ui/DialogFormulir.jsx': {
    default: ({ terbuka, tutupKlikLuarKosong, children }) => (terbuka
      ? React.createElement('section', { role: 'dialog', 'data-tutup-luar': String(Boolean(tutupKlikLuarKosong)) }, children)
      : null),
  },
});
const Baru = load('src/halaman/LatihanRepertoar/RepertoarBaru.jsx').default;
const t = (k) => k;

/** Pohon terkontrol seperti di halaman: `terbuka` hanya berubah lewat onTerbuka. */
function buatPohon(props) {
  const wadah = { terbuka: props.terbuka ?? true };
  const elemen = () => React.createElement(Baru, {
    ...props,
    terbuka: wadah.terbuka,
    onTerbuka: (v) => { wadah.terbuka = v; props.onTerbuka?.(v); tree.update(elemen()); },
  });
  const tree = TestRenderer.create(elemen());
  return { get tree() { return tree; } };
}

test('dialog Buat memvalidasi nama, memilih sisi, gagal simpan, dan menutup hanya setelah berhasil', async () => {
  const calls = [];
  let berhasil = false;
  const p = buatPohon({ t, aktif: true, sibuk: false, repertoar: [], onBuat: async (...args) => { calls.push(args); return berhasil; } });
  const tree = p.tree;
  const kirim = () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} });
  await act(async () => kirim());
  assert.equal(calls.length, 0);
  assert.equal(tree.root.findAllByProps({ role: 'alert' }).length, 1);
  const input = () => tree.root.findAllByType('input').find((i) => i.props.type !== 'radio');
  await act(async () => input().props.onChange({ target: { value: '  Persiapan Hitam  ' } }));
  await act(async () => tree.root.findAllByType('input').find((i) => i.props.value === 'b').props.onChange());
  await act(async () => kirim());
  assert.deepEqual(calls[0], ['Persiapan Hitam', 'b']);
  assert.equal(tree.root.findAllByProps({ role: 'dialog' }).length, 1);
  berhasil = true;
  await act(async () => kirim());
  assert.equal(tree.root.findAllByProps({ role: 'dialog' }).length, 0);
  await act(async () => tree.unmount());
});

test('dialog tidak tampil atau membuat data ketika fitur tidak aktif', async () => {
  let calls = 0;
  const p = buatPohon({ t, aktif: false, sibuk: false, repertoar: [], onBuat: () => { calls += 1; } });
  assert.equal(p.tree.root.findAllByProps({ role: 'dialog' }).length, 0);
  assert.equal(calls, 0);
  await act(async () => p.tree.unmount());
});

test('Masuk membuka repertoar bernama yang cocok dan menolak nama asing', async () => {
  const masuk = [];
  const p = buatPohon({
    t, aktif: true, sibuk: false,
    repertoar: [{ id: 'repertoar:1', nama: 'Persiapan' }],
    onBuat: async () => true,
    onMasuk: (id) => masuk.push(id),
  });
  const tree = p.tree;
  const input = () => tree.root.findAllByType('input').find((i) => i.props.type !== 'radio');
  const tombolMasuk = () => tree.root.findAllByType('button').find((b) => b.props.type === 'button');
  await act(async () => input().props.onChange({ target: { value: 'Salah Nama' } }));
  await act(async () => tombolMasuk().props.onClick());
  assert.equal(masuk.length, 0);
  assert.equal(tree.root.findAllByProps({ role: 'alert' }).length, 1);
  await act(async () => input().props.onChange({ target: { value: '  persiapan ' } }));
  await act(async () => tombolMasuk().props.onClick());
  assert.deepEqual(masuk, ['repertoar:1']);
  assert.equal(tree.root.findAllByProps({ role: 'dialog' }).length, 0);
  await act(async () => tree.unmount());
});

test('Buat menolak nama yang sudah dipakai dengan galat inline', async () => {
  const calls = [];
  const p = buatPohon({
    t, aktif: true, sibuk: false,
    repertoar: [{ id: 'repertoar:1', nama: 'Persiapan' }],
    onBuat: async (...args) => { calls.push(args); return true; },
  });
  const tree = p.tree;
  const input = () => tree.root.findAllByType('input').find((i) => i.props.type !== 'radio');
  await act(async () => input().props.onChange({ target: { value: '  persiapan ' } }));
  await act(async () => tree.root.findByType('form').props.onSubmit({ preventDefault() {} }));
  assert.equal(calls.length, 0, 'onBuat tidak dipanggil untuk nama duplikat');
  assert.equal(tree.root.findAllByProps({ role: 'alert' }).length, 1);
  await act(async () => tree.unmount());
});

test('klik luar hanya menutup dialog saat isian masih kosong', async () => {
  const p = buatPohon({ t, aktif: true, sibuk: false, repertoar: [], onBuat: async () => true });
  const tree = p.tree;
  assert.equal(tree.root.findByProps({ role: 'dialog' }).props['data-tutup-luar'], 'true', 'form kosong boleh ditutup klik luar');
  const input = () => tree.root.findAllByType('input').find((i) => i.props.type !== 'radio');
  await act(async () => input().props.onChange({ target: { value: 'setengah' } }));
  assert.equal(tree.root.findByProps({ role: 'dialog' }).props['data-tutup-luar'], 'false', 'isian terisi terlindungi');
  await act(async () => tree.unmount());
});

test('dialog terkontrol halaman: tertutup saat terbuka=false dan tanpa pemicu internal', async () => {
  const p = buatPohon({ t, terbuka: false, aktif: true, sibuk: false, repertoar: [], onBuat: async () => true });
  assert.equal(p.tree.root.findAllByProps({ role: 'dialog' }).length, 0);
  assert.ok(!JSON.stringify(p.tree.toJSON()).includes('py-6'));
  await act(async () => p.tree.unmount());
});
