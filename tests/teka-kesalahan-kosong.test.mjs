import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { buatPemuatJsx } from './bantuImporJsx.mjs';
import { tekaTeki as id } from '../src/lib/terjemahan/id/tekaTeki.js';
import { tekaTeki as en } from '../src/lib/terjemahan/en/tekaTeki.js';
const load=buatPemuatJsx({});
const Kosong=load('src/halaman/TekaTeki/kesalahan/KesalahanKosong.jsx').default;
for (const [lang,teks] of [['id',id],['en',en]]) {
 test(`panel kosong kesalahan ${lang} menampilkan penjelasan dan aksi latihan tanpa modal`,()=>{
  let klik=0;const t=key=>key.split('.').slice(1).reduce((o,k)=>o[k],teks);
  const tree=TestRenderer.create(React.createElement(Kosong,{t,onMulai:()=>klik++}));
  assert.equal(tree.root.findByType('h1').children.join(''),teks.kesalahanKosong.judul);
  assert.equal(tree.root.findByType('p').children.join(''),teks.kesalahanKosong.deskripsi);
  assert.equal(tree.root.findByType('button').children.join(''),teks.kesalahanKosong.mulai);
  tree.root.findByType('button').props.onClick();assert.equal(klik,1);
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
  assert.ok(tree.root.findByProps({'data-uji':'kesalahan-kosong'}).props.className.includes('max-w-md'));
  tree.unmount();
 });
}
test('layar kosong hanya untuk mode kesalahan dengan daftar kosong setelah selesai memuat',()=>{
 const s=readFileSync(new URL('../src/halaman/TekaTeki/TekaTeki.jsx',import.meta.url),'utf8');
 assert.ok(s.includes('isKesalahan && sesi.kesalahan && sesi.kesalahan.daftar.length === 0 && !sesi.memuat'));
 assert.ok(s.includes('onMulai={() => gantiMode("rating")}'));
});
