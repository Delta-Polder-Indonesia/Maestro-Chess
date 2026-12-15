import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { SOAL_CATUR, DAFTAR_KATEGORI } from '../src/halaman/KuisCatur/daftar.js';
import { acak, sesiBaru, transisi, gabungPeringkat, bacaPeringkat } from '../src/halaman/KuisCatur/logika.js';
import { sesiBaru as tabBaru, perbaruiTab, simpanSesiTab, bacaSesiTab } from '../src/modul/sesi/tabKerja.js';
const random = () => 0.99;
test('115 soal dengan kategori, opsi dan kunci valid; 15 posisi Grandmaster legal dan SAN sesuai', () => {
  assert.equal(SOAL_CATUR.length, 115);
  const kategori = new Set(DAFTAR_KATEGORI.map(k => k.id));
  for (const soal of SOAL_CATUR) {
    assert.ok(kategori.has(soal.kategori));
    assert.ok(soal.pilihan.length >= 2);
    assert.equal(new Set(soal.pilihan).size, soal.pilihan.length);
    assert.ok(Number.isInteger(soal.kunci) && soal.kunci >= 0 && soal.kunci < soal.pilihan.length);
    if (soal.fen) assert.equal(new Chess(soal.fen).move(soal.langkahBenar).san, soal.pilihan[soal.kunci]);
  }
  assert.equal(SOAL_CATUR.filter(s => s.fen).length, 15);
});
test('acak tidak memutasi data, sesi menyimpan urutan opsi', () => {
  const asal = [1,2,3]; assert.deepEqual(acak(asal, random), asal); assert.deepEqual(asal,[1,2,3]);
  const sesi = sesiBaru(SOAL_CATUR.slice(0,2),3,random);
  assert.equal(sesi.fase,'main'); assert.equal(sesi.soal[0].opsi.length,4);
});
test('penilaian sekali per soal, skor akhir dan batas salah 3/5', () => {
  for (const batas of [3,5]) {
    let sesi = sesiBaru(SOAL_CATUR.slice(0,8),batas,random);
    assert.equal(transisi(sesi,{jenis:'lanjut'}),sesi);
    for(let i=0;i<batas;i++) {
      const s=sesi.soal[sesi.indeks];
      sesi=transisi(sesi,{jenis:'jawab',pilihan:(s.kunci+1)%s.pilihan.length});
      assert.equal(transisi(sesi,{jenis:'jawab',pilihan:s.kunci}),sesi);
      if(i<batas-1) sesi=transisi(sesi,{jenis:'lanjut'});
    }
    assert.equal(sesi.fase,'selesai'); assert.equal(sesi.jawaban.length,batas);
  }
  let sesi=sesiBaru(SOAL_CATUR.slice(0,1),3,random);
  sesi=transisi(sesi,{jenis:'jawab',pilihan:sesi.soal[0].kunci});
  sesi=transisi(sesi,{jenis:'lanjut'}); assert.equal(sesi.fase,'selesai'); assert.equal(sesi.jawaban[0].benar,true);
});
test('papan Grandmaster menilai langkah tanpa mengarang pilihan jawaban',()=>{
  const soal=SOAL_CATUR.find(s=>s.fen); const sesi=sesiBaru([soal],3,random);
  const benar=transisi(sesi,{jenis:'langkah',langkah:soal.langkahBenar}); assert.equal(benar.jawaban[0].benar,true);
  const salah=transisi(sesi,{jenis:'langkah',langkah:{from:'a1',to:'a2'}}); assert.equal(salah.jawaban[0].benar,false); assert.equal(salah.jawaban[0].pilihan,null);
});
test('menyerah kosong tidak mencatat hasil; sesi selesai terkunci',()=>{
  let sesi=sesiBaru(SOAL_CATUR.slice(0,2),3,random);
  assert.equal(transisi(sesi,{jenis:'menyerah'}).fase,'pilih');
  sesi=transisi(sesi,{jenis:'jawab',pilihan:sesi.soal[0].kunci}); sesi=transisi(sesi,{jenis:'menyerah'});
  assert.equal(sesi.fase,'selesai'); assert.equal(transisi(sesi,{jenis:'lanjut'}),sesi);
});
test('peringkat memvalidasi data, deduplikasi nama, nilai terbaik dan maksimal 10',()=>{
  const hasil={nama:' Bintang ',benar:5,total:6}; let daftar=gabungPeringkat([],hasil);
  daftar=gabungPeringkat(daftar,{nama:'Bintang',benar:2,total:3}); assert.equal(daftar.length,1);assert.equal(daftar[0].benar,5);
  assert.deepEqual(bacaPeringkat({getItem:()=>'{rusak'}),[]); assert.deepEqual(gabungPeringkat([null,{nama:'x',benar:8,total:1}]),[]);
  daftar=gabungPeringkat(Array.from({length:20},(_,i)=>({nama:String(i),benar:i,total:20})));assert.equal(daftar.length,10);assert.equal(daftar[0].benar,19);
});
test('kuis adalah identitas tab Papan dan dapat dipulihkan',()=>{
  const awal=tabBaru();const sesi=perbaruiTab(awal,awal.aktifId,{tampilan:'kuis-catur',tampilanPapan:'kuis-catur'}); let isi;
  const storage={setItem:(_,v)=>{isi=v;},getItem:()=>isi};simpanSesiTab(storage,sesi);
  assert.equal(bacaSesiTab(storage).daftar[0].tampilan,'kuis-catur');
});
