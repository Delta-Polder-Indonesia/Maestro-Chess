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

test('repertoar kosong langsung membuka dialog tanpa tombol pemicu atau ruang pembungkus',async()=>{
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

// DialogFormulir asli (hanya primitive alert-dialog yang dimock) — kontrak:
// klik area kosong/Escape/fokus luar tidak pernah menutup; hanya Tutup yang menutup.
const loadNyata=buatPemuatJsx({
 'src/components/ui/alert-dialog.jsx':{
  AlertDialog:({open,children})=>open?React.createElement('div',{'data-slot':'alert-dialog-root'},children):null,
  AlertDialogContent:({children,posisi,onEscapeKeyDown,onPointerDownOutside,onFocusOutside,onInteractOutside})=>React.createElement('div',{'data-slot':'alert-dialog-content','data-posisi':posisi,onEscapeKeyDown,onPointerDownOutside,onFocusOutside,onInteractOutside},children),
  AlertDialogTitle:({children,...props})=>React.createElement('h2',props,children),
  AlertDialogDescription:({children,...props})=>React.createElement('p',props,children),
 },
});
const BaruNyata=loadNyata('src/halaman/LatihanRepertoar/RepertoarBaru.jsx').default;
test('klik area kosong dan Escape tidak menutup dialog formulir; hanya tombol Tutup yang menutup',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(BaruNyata,{t,kosong:true,aktif:true,sibuk:false,onBuat:async()=>true}));});
 const konten=()=>tree.root.findAllByProps({'data-slot':'alert-dialog-content'});
 assert.equal(konten().length,1,'dialog terbuka');
 for(const nama of ['onPointerDownOutside','onFocusOutside','onInteractOutside','onEscapeKeyDown']){
  let dibatalkan=0;
  await act(async()=>konten()[0].props[nama]({preventDefault(){dibatalkan++;}}));
  assert.equal(dibatalkan,1,`${nama} wajib membatalkan penutupan`);
 }
 assert.equal(konten().length,1,'dialog tetap terbuka setelah klik luar dan Escape');
 const tutup=tree.root.findAllByType('button').find((b)=>b.props.children===t('papan.repertoarTutup'));
 assert.ok(tutup,'tombol Tutup tersedia');
 await act(async()=>tutup.props.onClick());
 assert.equal(konten().length,0,'tombol Tutup menutup dialog');
 await act(async()=>tree.unmount());
});

test('menutup dialog saat repertoar kosong menyisakan tombol pemicu untuk membuka kembali',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(BaruNyata,{t,kosong:true,aktif:true,sibuk:false,onBuat:async()=>true}));});
 const konten=()=>tree.root.findAllByProps({'data-slot':'alert-dialog-content'});
 const tombol=(label)=>tree.root.findAllByType('button').find((b)=>b.props.children===t(label));
 assert.equal(konten().length,1,'pembukaan pertama saat repertoar kosong langsung dialog');
 const pertama=tree.root.findAllByType('button').filter((b)=>b.props.type==='button');
 assert.equal(pertama.length,1,'pembukaan pertama hanya tombol Tutup — tanpa pemicu');
 assert.equal(pertama[0].props.children,t('papan.repertoarTutup'));
 await act(async()=>pertama[0].props.onClick());
 assert.equal(konten().length,0,'tombol Tutup menutup dialog');
 const pemicu=tombol('papan.repertoarBaruJudul');
 assert.ok(pemicu,'tombol Repertoar baru muncul setelah ditutup saat repertoar kosong');
 await act(async()=>pemicu.props.onClick());
 assert.equal(konten().length,1,'dialog bisa dibuka kembali lewat pemicu');
 await act(async()=>tree.unmount());
});
