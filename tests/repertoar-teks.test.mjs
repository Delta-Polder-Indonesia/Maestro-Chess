import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

/** Guard i18n fitur repertoar: setiap kunci yang dipakai di source wajib
 *  ada di kamus id DAN en, dan kedua kamus harus punya kunci yang sama.
 *  Tanpa guard ini, kunci yang hilang tampil sebagai teks mentah ke user
 *  (t() jatuh ke fallback `kamus[key] ?? key`) dan lolos dari tes UI. */

const DIR = 'src/halaman/LatihanRepertoar';
const teks = readFileSync(`${DIR}/teksSumber.js`, 'utf8');

function ambilBlok(label) {
  const i = teks.indexOf(label);
  assert.notEqual(i, -1, `blok kamus ${label} tidak ditemukan`);
  const mulai = teks.indexOf('{', i);
  let kedalaman = 0;
  let j = mulai;
  for (; j < teks.length; j += 1) {
    if (teks[j] === '{') kedalaman += 1;
    else if (teks[j] === '}') {
      kedalaman -= 1;
      if (kedalaman === 0) break;
    }
  }
  return teks.slice(mulai, j + 1);
}

function kunciDari(blok) {
  return new Set([...blok.matchAll(/"((?:papan|common)\.[^"]+)"\s*:/g)].map((m) => m[1]));
}

const idKeys = kunciDari(ambilBlok('"id":'));
const enKeys = kunciDari(ambilBlok('"en":'));

/** Semua literal mirip kunci di file fitur — termasuk yang ada di dalam
 *  array label (mis. tombol nilai Again/Hard/Good/Easy). Literal template
 *  dinamis `papan.repertoarTab.${tab}` ditangani terpisah. */
function kunciDipakai() {
  const hasil = new Map();
  const file = readdirSync(DIR).filter((nama) => /\.(jsx?|js)$/.test(nama) && nama !== 'teksSumber.js');
  for (const nama of file) {
    const sumber = readFileSync(`${DIR}/${nama}`, 'utf8');
    for (const m of sumber.matchAll(/["']((?:papan|common)\.[A-Za-z0-9_.]+)["']/g)) {
      if (!hasil.has(m[1])) hasil.set(m[1], nama);
    }
    if (sumber.includes('repertoarTab.')) {
      for (const suf of ['latihan', 'langkah', 'progres']) {
        if (!hasil.has(`papan.repertoarTab.${suf}`)) hasil.set(`papan.repertoarTab.${suf}`, nama);
      }
    }
  }
  return hasil;
}

test('setiap kunci t() fitur repertoar ada di kamus id dan en', () => {
  const dipakai = kunciDipakai();
  assert.ok(dipakai.size > 80, `pemindaian terlalu kecil: ${dipakai.size} kunci`);
  for (const [kunci, file] of dipakai) {
    assert.ok(idKeys.has(kunci), `kunci hilang di kamus id: ${kunci} (dipakai ${file})`);
    assert.ok(enKeys.has(kunci), `kunci hilang di kamus en: ${kunci} (dipakai ${file})`);
  }
});

test('kamus id dan en berisi kunci yang sama', () => {
  for (const kunci of idKeys) assert.ok(enKeys.has(kunci), `kunci en hilang: ${kunci}`);
  for (const kunci of enKeys) assert.ok(idKeys.has(kunci), `kunci id hilang: ${kunci}`);
});
