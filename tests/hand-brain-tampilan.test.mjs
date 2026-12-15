import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { buatPemuatJsx } from './bantuImporJsx.mjs';
import { teksHandBrain } from '../src/halaman/HandBrain/teks.js';
const { act }=TestRenderer;
function Piece(props){return React.createElement('mock-piece',props);}
const load=buatPemuatJsx({
 'src/components/chess/ChessPiece.jsx':{ChessPiece:Piece},
});
const Undian=load('src/halaman/HandBrain/UndianHandBrain.jsx').default;
test('undian menampilkan enam jenis dengan nama bilingual, warna giliran dan set yang sama dengan papan',async()=>{
 for(const lang of ['id','en'])for(const warna of ['w','b'])for(const jenis of ['p','n','b','r','q','k']){
  let tree;const ui=teksHandBrain[lang];
  await act(async()=>{tree=TestRenderer.create(React.createElement(Undian,{jenis,warna,setBidak:'merida',statusTeks:`${ui.giliran} ${warna==='w'?ui.putih:ui.hitam}`,ui}));});
  assert.deepEqual(tree.root.findByProps({'data-uji':'hand-brain-status'}).children,[`${ui.giliran} ${warna==='w'?ui.putih:ui.hitam}`]);
  const img=tree.root.findByProps({role:'img'});assert.equal(img.props['aria-label'],ui.jenis[jenis]);assert.match(img.props.className,/rounded-full/);assert.equal(img.props.style.backgroundColor,"#3DA639");assert.equal(img.props.style.borderColor,"#1D511B");
  assert.equal(tree.root.findByType(Piece).props.piece,warna==='w'?jenis.toUpperCase():jenis);assert.equal(tree.root.findByType(Piece).props.set,'merida');
  assert.deepEqual(tree.root.findByProps({'data-uji':'hand-brain-nama-undian'}).children,[ui.jenis[jenis]]);
  await act(async()=>tree.unmount());
 }
});
test('partai selesai tidak menggambar jenis null',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(Undian,{jenis:null,ui:teksHandBrain.id}));});assert.equal(tree.toJSON(),null);await act(async()=>tree.unmount());
});
