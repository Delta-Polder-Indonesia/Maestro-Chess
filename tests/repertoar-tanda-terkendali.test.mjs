import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { buatPemuatJsx } from './bantuImporJsx.mjs';

// Regresi MC-REP-002: props tanda dari state fitur sempat dibuang adapter
// (sumberBersama/PapanRepertoar), sehingga hapusSemuaTanda() pada pergantian
// kartu/soal membersihkan instance yang tidak pernah dirender dan penanda
// klik-kanan basi tertinggal di posisi berikutnya. Kedua lapisan kini
// meneruskan penanda terkendali; tanpa props tersebut papan tetap memakai
// state internal seperti pemakai lain (mode bawaan, tak berubah).

const { act } = TestRenderer;
const FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function muatAdapter(denganTiruanPapan) {
  const tiruan = {
    'src/components/svg/index.js': { RepertoarBack: () => null },
    'src/halaman/LatihanRepertoar/PapanStatis.jsx': { default: () => null },
  };
  if (denganTiruanPapan) tiruan['src/halaman/LatihanRepertoar/PapanRepertoar.jsx'] = denganTiruanPapan;
  return buatPemuatJsx(tiruan);
}

test('adapter repertoar meneruskan empat props penanda ke papan (identitas, bukan salinan)', async () => {
  const terima = [];
  const PapanTiruan = (props) => { terima.push(props); return null; };
  const load = muatAdapter({ default: PapanTiruan });
  const Adapter = load('src/halaman/LatihanRepertoar/sumberBersama.jsx').PapanTekaTeki;

  const tanda = { panah: [{ from: 'e2', to: 'e4', warna: 'merah' }], petak: { d4: 'biru' } };
  const tandaPetak = () => {};
  const tandaPanah = () => {};
  const hapusSemuaTanda = () => {};
  let jatuh = null;

  await act(async () => {
    TestRenderer.create(
      React.createElement(Adapter, {
        fen: FEN,
        orientasi: 'w',
        terkunci: false,
        onJatuh: (from, to) => { jatuh = [from, to]; },
        tanda,
        onTandaPetak: tandaPetak,
        onTandaPanah: tandaPanah,
        onHapusTanda: hapusSemuaTanda,
      }),
    );
  });

  assert.equal(terima.length, 1);
  const kontrol = terima[0].kontrolTanda;
  assert.ok(kontrol, 'kontrolTanda harus diteruskan saat props tanda disampaikan');
  assert.equal(kontrol.tanda, tanda);
  assert.equal(kontrol.tandaPetak, tandaPetak);
  assert.equal(kontrol.tandaPanah, tandaPanah);
  assert.equal(kontrol.hapusSemuaTanda, hapusSemuaTanda);

  // Penerus onJatuh tetap memetakan intent {from,to} dari papan.
  terima[0].onLangkah({ from: 'e2', to: 'e4' });
  assert.deepEqual(jatuh, ['e2', 'e4']);
});

test('tanpa props tanda, adapter memakai mode bawaan (kontrolTanda null)', async () => {
  const terima = [];
  const PapanTiruan = (props) => { terima.push(props); return null; };
  const load = muatAdapter({ default: PapanTiruan });
  const Adapter = load('src/halaman/LatihanRepertoar/sumberBersama.jsx').PapanTekaTeki;

  await act(async () => {
    TestRenderer.create(
      React.createElement(Adapter, {
        fen: FEN,
        orientasi: 'b',
        terkunci: true,
        langkahAkhir: { from: 'e7', to: 'e5' },
        onJatuh: () => {},
      }),
    );
  });

  assert.equal(terima.length, 1);
  assert.equal(terima[0].kontrolTanda, null);
});

test('papan asli merender penanda terkendali bila disampaikan, dan state internal bila tidak', async () => {
  const rekam = [];
  const PapanInteraktifTiruan = (props) => { rekam.push(props); return null; };
  const ConfigContext = React.createContext(null);
  const load = buatPemuatJsx({
    'src/halaman/TekaTeki/papan/papanInteraktif.jsx': { default: PapanInteraktifTiruan },
    'src/halaman/TekaTeki/papan/dialogPromosi.jsx': { default: () => null },
    'src/lib/suara.js': { mainkanSuara() {}, mainkanSuaraLangkah() {}, SUARA: {} },
    'src/modul/sesi/preferensi.js': { ConfigContext },
  });
  const Papan = load('src/halaman/TekaTeki/papan/papanTekaTeki.jsx').default;

  const kontrol = {
    tanda: { panah: [], petak: { e4: 'merah' } },
    tandaPetak() {},
    tandaPanah() {},
    hapusSemuaTanda() {},
  };

  await act(async () => {
    TestRenderer.create(
      React.createElement(Papan, { fen: FEN, pihak: 'w', ukuran: 320, onLangkah: () => {}, terkunci: false, kontrolTanda: kontrol }),
    );
  });
  assert.equal(rekam.length, 1);
  assert.equal(rekam[0].tanda, kontrol.tanda, 'papan harus merender tanda milik pemakai');
  assert.equal(rekam[0].onTandaPetak, kontrol.tandaPetak);
  assert.equal(rekam[0].onTandaPanah, kontrol.tandaPanah);
  assert.equal(rekam[0].onHapusTanda, kontrol.hapusSemuaTanda);

  // Mode bawaan: tanpa kontrolTanda, papan memakai state internalnya sendiri.
  rekam.length = 0;
  await act(async () => {
    TestRenderer.create(React.createElement(Papan, { fen: FEN, pihak: 'b', ukuran: 320, onLangkah: () => {}, terkunci: false }));
  });
  assert.equal(rekam.length, 1);
  assert.notEqual(rekam[0].tanda, kontrol.tanda);
  assert.deepEqual(rekam[0].tanda, { panah: [], petak: {} });
  assert.equal(typeof rekam[0].onHapusTanda, 'function');
});
