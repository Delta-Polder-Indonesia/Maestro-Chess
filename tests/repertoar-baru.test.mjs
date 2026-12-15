import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { buatPemuatJsx } from './bantuImporJsx.mjs';
const {act}=TestRenderer;
const load=buatPemuatJsx({'src/components/ui/DialogFormulir.jsx':{default:({terbuka,children})=>terbuka?React.createElement('section',{role:'dialog'},children):null}});
const Baru=load('src/halaman/LatihanRepertoar/RepertoarBaru.jsx').default;
const t=k=>k;
test('dialog memvalidasi nama, pilihan sisi, gagal simpan dan menutup hanya setelah berhasil',async()=>{
 const calls=[];let success=false,tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(Baru,{t,kosong:true,aktif:true,sibuk:false,onBuat:async(...args)=>{calls.push(args);return success;}}));});
 const submit=()=>tree.root.findByType('form').props.onSubmit({preventDefault(){}});
 await act(async()=>submit());assert.equal(calls.length,0);assert.equal(tree.root.findAllByProps({role:'alert'}).length,1);
 const input=tree.root.findAllByType('input').find(i=>i.props.type!=='radio');
 await act(async()=>input.props.onChange({target:{value:'  Persiapan Hitam  '}}));
 await act(async()=>tree.root.findAllByType('input').find(i=>i.props.value==='b').props.onChange());
 await act(async()=>submit());assert.deepEqual(calls[0],['Persiapan Hitam','b']);assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
 success=true;await act(async()=>submit());assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
 await act(async()=>tree.unmount());
});
test('dialog tidak tampil atau membuat data ketika fitur tidak aktif',async()=>{
 let calls=0,tree;await act(async()=>{tree=TestRenderer.create(React.createElement(Baru,{t,kosong:true,aktif:false,sibuk:false,onBuat:()=>{calls++;}}));});
 assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);assert.equal(calls,0);await act(async()=>tree.unmount());
});

test('koleksi kosong langsung membuka dialog tanpa tombol pemicu atau ruang pembungkus',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(Baru,{t,kosong:true,aktif:true,sibuk:false,onBuat:async()=>true}));});
 assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
 assert.equal(tree.root.findAllByType('button').filter(n=>n.props.type==='button').length,0);
 assert.ok(!JSON.stringify(tree.toJSON()).includes('py-6'));
 await act(async()=>tree.unmount());
 await act(async()=>{tree=TestRenderer.create(React.createElement(Baru,{t,kosong:false,aktif:true,sibuk:false,onBuat:async()=>true}));});
 assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
 const trigger=tree.root.findByType('button');await act(async()=>trigger.props.onClick());
 assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
 await act(async()=>tree.unmount());
});
