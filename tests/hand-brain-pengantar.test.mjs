import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { buatPemuatJsx } from './bantuImporJsx.mjs';
const { act }=TestRenderer;
const ConfigContext=React.createContext({boardSounds:[false]});
function Board(){return null;}
function History(){return null;}
const load=buatPemuatJsx({
 'src/lib/i18n.jsx':{useI18n:()=>({bahasa:'id'})},
 'src/modul/sesi/preferensi.js':{ConfigContext},
 'src/components/ui/index.js':{PanelLayar:({children})=>React.createElement('section',null,children)},
 'src/components/ui/DialogKonfirmasi.jsx':{default:()=>null},
 'src/components/ui/Notifikasi.jsx':{default:()=>null},
 'src/lib/suara.js':{mainkanSuara:()=>{},mainkanSuaraLangkah:()=>{},SUARA:{}},
 'src/halaman/HandBrain/PapanHandBrain.jsx':{default:Board},
 'src/halaman/HandBrain/RiwayatHandBrain.jsx':{default:History},
 'src/halaman/HandBrain/UndianHandBrain.jsx':{default:()=>null},
});
const HandBrain=load('src/halaman/HandBrain/HandBrain.jsx').default;
test('pengantar awal mengunci papan; Mulai membuka permainan dan navigasi mempertahankan sesi',async()=>{
 let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(HandBrain));});
 assert.equal(tree.root.findAllByProps({'data-uji':'hand-brain-pengantar'}).length,1);
 const mulai=tree.root.findByType('button');
 const kelasMulai=mulai.props.className;
 for(const kelas of ['w-full','h-14','rounded-xl','bg-[#95c75e]','text-xl','font-bold','text-white']) assert.ok(mulai.props.className.split(' ').includes(kelas));
 assert.equal(tree.root.findAllByType(History).length,0);assert.equal(tree.root.findByType(Board).props.selesai,true);
 await act(async()=>tree.root.findByType(Board).props.onLangkah('e2','e4'));assert.equal(tree.root.findByType(Board).props.papan.history().length,0);
 await act(async()=>tree.update(React.createElement(HandBrain,{aktif:false})));
 await act(async()=>tree.root.findByType('button').props.onClick());assert.equal(tree.root.findByType(Board).props.selesai,true);
 await act(async()=>tree.update(React.createElement(HandBrain,{aktif:true})));
 await act(async()=>tree.root.findByType('button').props.onClick());
 assert.equal(tree.root.findAllByProps({'data-uji':'hand-brain-pengantar'}).length,0);assert.equal(tree.root.findByType(Board).props.selesai,false);assert.equal(tree.root.findByType(History).props.langkah.length,0);
 assert.equal(tree.root.findByType('button').props.className,kelasMulai);
 const move=tree.root.findByType(Board).props.langkah[0];await act(async()=>tree.root.findByType(Board).props.onLangkah(move.from,move.to));assert.equal(tree.root.findByType(History).props.langkah.length,1);
 await act(async()=>tree.update(React.createElement(HandBrain,{aktif:false})));await act(async()=>tree.update(React.createElement(HandBrain,{aktif:true})));
 assert.equal(tree.root.findAllByProps({'data-uji':'hand-brain-pengantar'}).length,0);assert.equal(tree.root.findByType(History).props.langkah.length,1);
 await act(async()=>tree.unmount());
});
