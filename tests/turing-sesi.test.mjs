import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { Chess } from 'chess.js';
import { buatPemuatJsx } from './bantuImporJsx.mjs';
import { siapkanSoal } from '../src/halaman/TuringTest/siapkanSoal.js';
import { ekstrakPosisi } from '../src/halaman/TuringTest/turingLogika.js';
const { act } = TestRenderer;
const PGN='1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 *';
function alternatif(fen, human) { return new Chess(fen).moves({ verbose: true }).map(m=>m.from+m.to+(m.promotion||'')).find(u=>u!==human); }
test('pipeline depth 10, skips matching moves, caps 10 and cancels stale responses',async()=>{
 const positions=ekstrakPosisi(PGN); let calls=0;
 const engine={mulai:async()=>{},cari:async({fen,kedalaman})=>{assert.equal(kedalaman,10);const p=positions.find(p=>p.fen===fen);calls++;return {uci:alternatif(fen,p.uci)};}};
 const out=await siapkanSoal([...positions,...positions],engine);assert.equal(out.length,10);assert.equal(calls,10);
 const same=await siapkanSoal(positions,{mulai:async()=>{},cari:async({fen})=>({uci:positions.find(p=>p.fen===fen).uci})});assert.deepEqual(same,[]);
 const c=new AbortController();await assert.rejects(runCancelled(), {name:'AbortError'});
 function runCancelled() { return siapkanSoal(positions,{mulai:async()=>{},cari:async()=>{c.abort();return {uci:'a2a3'};}},{signal:c.signal}); }
});
test('custom FEN PGN uses its actual starting position',()=>{
 const pgn='[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]\n\n1. e4 Kd7 *';
 const out=ekstrakPosisi(pgn,{minPly:1});assert.equal(out.length,2);assert.equal(out[0].fen.split(' ')[0],'4k3/8/8/8/8/8/4P3/4K3');
});
test('hook terminates worker on inactive and ignores late answer; score only once',async()=>{
 let latest, resolveSearch, workers=[];let pending=true;
 class Engine {
  constructor(){this.dead=false;workers.push(this);}
  async mulai(){}
  async cari({fen}){if(pending)return new Promise(r=>{resolveSearch=r;});const p=ekstrakPosisi(PGN).find(p=>p.fen===fen);return {uci:alternatif(fen,p.uci)};}
  tamat(){this.dead=true;}
 }
 const load=buatPemuatJsx({'src/modul/analisis/mesin.js':{EngineCatur:Engine}});
 const useHook=load('src/halaman/TuringTest/useSesiTuring.js').default;
 function Harness({aktif}){latest=useHook(aktif);return null;}
 let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(Harness,{aktif:true}));});
 await act(async()=>latest.setTeks(PGN));let job;
 await act(async()=>{job=latest.mulai();await Promise.resolve();});assert.equal(latest.sibuk,'mesin');
 await act(async()=>tree.update(React.createElement(Harness,{aktif:false})));assert.equal(workers[0].dead,true);
 await act(async()=>{resolveSearch({uci:'a2a3'});await job;});assert.equal(latest.sesi.fase,'input');assert.equal(latest.sibuk,null);
 pending=false;await act(async()=>tree.update(React.createElement(Harness,{aktif:true})));
 await act(async()=>latest.mulai());assert.equal(latest.sesi.fase,'tebak');assert.ok(workers[1].dead);
 await act(async()=>{latest.tebak(0);latest.tebak(1);});assert.equal(latest.sesi.skor.jawab,1);
 const before=latest.sesi;await act(async()=>tree.update(React.createElement(Harness,{aktif:false})));await act(async()=>{latest.lanjut();latest.ulang();});assert.equal(latest.sesi,before);
 await act(async()=>tree.unmount());
});

test('import cancellation aborts request and ignores stale PGN after leaving screen',async()=>{
 let latest, resolveFetch, signal;
 const load=buatPemuatJsx({
  'src/modul/analisis/mesin.js':{EngineCatur:class{}},
  'src/halaman/TuringTest/turingLichess.js':{ambilPgnLichess:(_name,opts)=>{signal=opts.signal;return new Promise(r=>{resolveFetch=r;});}},
 });
 const useHook=load('src/halaman/TuringTest/useSesiTuring.js').default;
 function Harness({aktif}){latest=useHook(aktif);return null;}
 let tree,job;await act(async()=>{tree=TestRenderer.create(React.createElement(Harness,{aktif:true}));});
 await act(async()=>latest.setNama('TestPlayer'));await act(async()=>{job=latest.impor();});
 assert.equal(latest.sibuk,'impor');await act(async()=>tree.update(React.createElement(Harness,{aktif:false})));
 assert.equal(signal.aborted,true);await act(async()=>{resolveFetch(PGN);await job;});assert.equal(latest.teks,'');assert.equal(latest.pesan,null);
 await act(async()=>tree.unmount());
});

test('pipeline stops at 300 candidates even when every engine move matches',async()=>{
 const p=ekstrakPosisi(PGN)[0];let calls=0;
 const out=await siapkanSoal(Array.from({length:350},()=>p),{mulai:async()=>{},cari:async()=>{calls++;return {uci:p.uci};}});
 assert.equal(calls,300);assert.equal(out.length,0);
});
