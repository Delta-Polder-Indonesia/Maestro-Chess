import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer from 'react-test-renderer';
import { Chess } from 'chess.js';
import { buatPemuatJsx } from './bantuImporJsx.mjs';
import { WARNA_PETUNJUK } from '../src/halaman/LatihanRepertoar/sumberKonstanta.js';
import { buatKartuDariJalur } from '../src/halaman/LatihanRepertoar/repertoarLogika.js';
const { act }=TestRenderer;
const jalur={eco:'A00',nama:"Barnes Opening: Fool's Mate",moves:['f2f3','e7e5','g2g4','d8h4']};
const awal=buatKartuDariJalur(jalur,'w',1700000000000);
const ConfigContext=React.createContext({boardSounds:[false]});
function Static(){return React.createElement('mock-board');}
function preparasi(){
 let latest,fail=false,writes=0,seed=[];
 function useKoleksi(){const [kartu,setKartu]=React.useState(seed);const [repertoar,setRepertoar]=React.useState([]);return {kartu,repertoar,buat:async(item)=>{if(fail)return false;setRepertoar(lama=>[...lama,item]);return true;},memuat:false,sibuk:false,simpan:async(rows)=>{writes++;if(fail)return false;setKartu(old=>{const m=new Map(old.map(k=>[k.id,k]));for(const k of rows)m.set(k.id,k);return [...m.values()];});return true;},hapus:async(id)=>{if(fail)return false;setKartu(old=>old.filter(k=>k.lineId!==id));return true;},hapusRepertoar:async(id)=>{if(fail)return false;setRepertoar(old=>old.filter(r=>r.id!==id));setKartu(old=>old.filter(k=>k.repertoarId!==id));return true;}};}
 const load=buatPemuatJsx({
  'src/halaman/LatihanRepertoar/RepertoarBaru.jsx':{default:()=>null},
  'src/lib/i18n.jsx':{useI18n:()=>({bahasa:'id'})},
  'src/modul/sesi/preferensi.js':{ConfigContext},
  'src/lib/suara.js':{SUARA:{},mainkanSuara:()=>{},mainkanSuaraLangkah:()=>{}},
  'src/modul/analisis/garisPembukaan.js':{muatGarisPembukaan:async()=>[jalur]},
  'src/halaman/LatihanRepertoar/useKoleksi.js':{useKoleksi},
  'src/halaman/LatihanRepertoar/sumberBersama.jsx':{Back:()=>null,PapanStatis:Static,PapanTekaTeki:Static,SimpulPohon:()=>null},
 });
 const useHook=load('src/halaman/LatihanRepertoar/useRepertoarSumber.js').default;
 const Challenge=load('src/halaman/LatihanRepertoar/TantanganSumber.jsx').default;
 const Practice=load('src/halaman/LatihanRepertoar/LatihanSumber.jsx').default;
 const Catalog=load('src/halaman/LatihanRepertoar/KatalogSumber.jsx').default;
 function Harness({aktif=true,view=false}){latest=useHook({aktif});return view?React.createElement(view==='tantangan'?Challenge:view==='latihan'?Practice:Catalog,{model:latest}):null;}
 return {Harness,get model(){return latest;},set fail(v){fail=v;},set seed(v){seed=v;},get writes(){return writes;}};
}
test('katalog memakai markup ChessClub dua kolom, pemilih sisi di atas dan pratinjau 210px',async()=>{
 const h=preparasi();let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 await act(async()=>h.model.bukaTambah());
 assert.equal(tree.root.findAllByProps({'data-katalog':'pembukaan'}).length,1);
 assert.equal(tree.root.findAllByType('select').length,2);
 assert.ok(tree.root.findAllByType('div').some(n=>n.props.className?.includes('lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.8fr)]')));
 await act(async()=>h.model.setJalurTerpilih(jalur));assert.equal(tree.root.findAllByType(Static).length,1);
 assert.ok(tree.root.findAllByType('div').some(n=>n.props.className==='w-full max-w-[210px]'));
 // Kontrak satu-hijau: header = chrome netral, primadona hijau = Simpan jalur.
 const tombolTambah=tree.root.findAllByType('button').find(n=>n.children.join('')==='Tambah jalur');
 assert.ok(tombolTambah && !tombolTambah.props.className.includes('bg-[#81b64c]'),'header Tambah netral');
 const tombolSimpan=tree.root.findAllByType('button').find(n=>n.children.join('')==='Simpan ke repertoar');
 assert.ok(tombolSimpan && tombolSimpan.props.className.includes('bg-[#81b64c]'),'Simpan ke repertoar = hijau');
 await act(async()=>tree.unmount());
});
test('state sumber mempertahankan kartu lama, hanya nilai menulis SRS dan gagal simpan tidak memajukan sesi',async()=>{
 const h=preparasi();h.seed=awal;let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness));});
 assert.equal(h.model.kartu.length,2);await act(async()=>h.model.mulaiLatihan(awal[0].lineId));assert.equal(h.model.tampilan,'latihan');
 const k=h.model.kartuAktif;await act(async()=>{h.model.jawabLangkah(k.expectedUci.slice(0,2),k.expectedUci.slice(2,4));h.model.jawabLangkah(k.expectedUci.slice(0,2),k.expectedUci.slice(2,4));});
 assert.equal(h.model.statusLatihan,'benar');assert.equal(h.writes,0);
 h.fail=true;await act(async()=>h.model.nilaiKartu('good'));assert.equal(h.model.kartuAktif.id,k.id);assert.equal(h.model.statusLatihan,'benar');
 h.fail=false;await act(async()=>h.model.nilaiKartu('good'));assert.equal(h.model.kartu.filter(k=>k.lastGrade==='good').length,1);assert.notEqual(h.model.kartuAktif.id,k.id);
 await act(async()=>tree.update(React.createElement(h.Harness,{aktif:false})));const fen=h.model.fen;await act(async()=>h.model.jawabLangkah('g2','g4'));assert.equal(h.model.fen,fen);
 await act(async()=>tree.update(React.createElement(h.Harness,{aktif:true})));const before=JSON.stringify(h.model.kartu);await act(async()=>h.model.mulaiTantangan(h.model.daftarRepertoar[0]));const q=h.model.tantangan.soal[0];const wrong=new Chess(q.fen).moves({verbose:true}).find(m=>m.from+m.to!==q.expectedUci);await act(async()=>h.model.jawabTantangan(wrong.from,wrong.to));assert.ok(h.model.tantangan.selesai);assert.equal(JSON.stringify(h.model.kartu),before);
 await act(async()=>tree.unmount());
});

test('tab dasbor memisahkan latihan, langkah dan progres tanpa mereset papan, jawaban atau SRS',async()=>{
 const h=preparasi();h.seed=awal;let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:'latihan'}));});
 await act(async()=>h.model.mulaiLatihan(awal[0].lineId));
 const tabs=()=>tree.root.findAllByProps({role:'tab'});
 const panel=()=>tree.root.findByProps({role:'tabpanel'});
 assert.equal(tree.root.findAllByType('h1').length,0);
 assert.equal(tree.root.findByType('h2').children.join(''),jalur.nama);
 assert.equal(tree.root.findAllByType('button').filter(n=>n.props['aria-label']==='Kembali ke repertoar').length,0);
 assert.deepEqual(tabs().map(n=>n.children.join('')),['Latihan','Langkah','Progres']);
 assert.equal(tabs()[0].props['aria-selected'],true);
 assert.ok(JSON.stringify(tree.toJSON()).includes('Posisi saat ini'));
 const k=h.model.kartuAktif;
 await act(async()=>h.model.jawabLangkah(k.expectedUci.slice(0,2),k.expectedUci.slice(2,4)));
 const fen=h.model.fen;
 await act(async()=>tabs()[1].props.onClick());
 assert.equal(tabs()[1].props['aria-selected'],true);
 assert.equal(tabs()[1].props['aria-controls'],panel().props.id);
 assert.equal(panel().props['aria-labelledby'],tabs()[1].props.id);
 await act(async()=>tabs()[2].props.onClick());
 assert.ok(JSON.stringify(tree.toJSON()).includes('Akurasi'));
 await act(async()=>tabs()[0].props.onClick());
 assert.equal(h.model.fen,fen);assert.equal(h.model.kartuAktif.id,k.id);assert.equal(h.model.statusLatihan,'benar');assert.equal(h.writes,0);
 const good=tree.root.findAllByType('button').find(n=>n.children.join('')==='Baik');assert.ok(good);
 await act(async()=>good.props.onClick());assert.equal(h.model.kartu.filter(k=>k.lastGrade==='good').length,1);
 await act(async()=>tree.unmount());
});

test('tantangan tanpa baris kembali dan judul mode tetap menyimpan identitas, timer dan tombol kembali saat selesai',async()=>{
 const h=preparasi();h.seed=awal;let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness));});
 await act(async()=>h.model.mulaiTantangan(h.model.daftarRepertoar[0]));
 await act(async()=>tree.update(React.createElement(h.Harness,{view:'tantangan'})));
 assert.equal(tree.root.findAllByType('h1').length,0);
 assert.equal(tree.root.findByType('h2').children.join(''),jalur.nama);
 assert.equal(tree.root.findAllByProps({role:'timer'}).length,1);
 assert.equal(tree.root.findAllByType('button').filter(n=>n.children.join('')==='Kembali ke repertoar').length,0);
 const q=h.model.tantangan.soal[0];const wrong=new Chess(q.fen).moves({verbose:true}).find(m=>m.from+m.to!==q.expectedUci);
 await act(async()=>h.model.jawabTantangan(wrong.from,wrong.to));
 assert.ok(tree.root.findAllByType('button').some(n=>n.children.join('')==='Kembali ke repertoar'));
 await act(async()=>tree.unmount());
});

test('pesan jawaban benar memakai warna panel netral seperti petunjuk biasa',()=>{
 assert.equal(WARNA_PETUNJUK.benar,WARNA_PETUNJUK.menunggu);
 assert.equal(WARNA_PETUNJUK.benar,'border-[#363431] bg-[#262421] text-gray-200');
});

test('selesai latihan mempertahankan papan akhir dan satu tombol footer langsung ke detail jalur',async()=>{
 const h=preparasi();h.seed=awal;let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:'latihan'}));});
 await act(async()=>h.model.mulaiLatihan(awal[0].lineId));
 for(let i=0;i<awal.length;i++){
  const k=h.model.kartuAktif;
  await act(async()=>h.model.jawabLangkah(k.expectedUci.slice(0,2),k.expectedUci.slice(2,4)));
  assert.equal(tree.root.findAllByProps({'data-uji':'repertoar-selesai-kembali'}).length,0);
  if(i===awal.length-1){
   h.fail=true;await act(async()=>h.model.nilaiKartu('good'));
   assert.equal(h.model.statusLatihan,'benar');assert.equal(tree.root.findAllByProps({'data-uji':'repertoar-selesai-kembali'}).length,0);h.fail=false;
  }
  await act(async()=>h.model.nilaiKartu('good'));
 }
 assert.equal(h.model.statusLatihan,'selesai');assert.equal(h.model.kartuAktif,null);
 assert.equal(h.model.sesiLatihan.posisi,awal.length);assert.equal(h.model.sesiLatihan.riwayat.length,awal.length);
 assert.equal(tree.root.findAllByProps({'data-papan-latihan':true}).length,1);
 const board=tree.root.findByType(Static);assert.equal(board.props.terkunci,true);
 const fen=h.model.fen;
 await act(async()=>h.model.jawabLangkah('g2','g4'));assert.equal(h.model.fen,fen);
 const tabs=tree.root.findAllByProps({role:'tab'});await act(async()=>tabs[2].props.onClick());
 const footer=tree.root.findByProps({'data-uji':'repertoar-selesai-kembali'});
 assert.equal(tree.root.findAllByType('button').filter(n=>n.children.join('')==='Kembali ke repertoar').length,1);
 assert.equal(footer.parent.props['data-dasbor-latihan'],true);
 await act(async()=>footer.props.onClick());
 assert.equal(h.model.tampilan,'pembukaan');assert.equal(h.model.garisAktif.lineId,awal[0].lineId);
 assert.equal(h.model.massalAktif,false);assert.equal(h.model.kartu.filter(k=>k.lastGrade==='good').length,awal.length);
 await act(async()=>tree.unmount());
});

test('koleksi langsung menampilkan kartu tanpa ringkasan jumlah dan pohon cabang',async()=>{
 const h=preparasi();h.seed=awal;let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 assert.equal(tree.root.findAllByProps({'data-kartu-repertoar':awal[0].lineId}).length,1);
 assert.equal(tree.root.findAllByType('details').length,0);
 assert.equal(tree.root.findAllByProps({'data-pohon-cabang':true}).length,0);
 const teks=JSON.stringify(tree.toJSON());
 assert.ok(!teks.includes('1 jalur'));assert.ok(!teks.includes('2 posisi jatuh tempo'));
 assert.ok(teks.includes(jalur.nama));
 await act(async()=>tree.unmount());
});

test('header repertoar tampil di semua halaman termasuk koleksi',async()=>{
 const h=preparasi();let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 assert.equal(tree.root.findAllByType('header').length,1);
 await act(async()=>h.model.bukaTambah());assert.equal(h.model.tampilan,'tambah');
 assert.equal(tree.root.findAllByType('header').length,1);
 await act(async()=>tree.unmount());
 const filled=preparasi();filled.seed=awal;
 await act(async()=>{tree=TestRenderer.create(React.createElement(filled.Harness,{view:true}));});
 assert.equal(tree.root.findAllByType('header').length,1);
 await act(async()=>filled.model.bukaPembukaan(filled.model.daftarRepertoar[0]));
 assert.equal(filled.model.tampilan,'pembukaan');assert.equal(tree.root.findAllByType('header').length,1);
 assert.ok(tree.root.findAllByType('button').some(n=>n.children.join('')==='Tambah jalur'));
 await act(async()=>tree.unmount());
});

test('koleksi kosong menampilkan empty-state dengan Tambah jalur dan Buat / Masuk repertoar',async()=>{
 const h=preparasi();let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 assert.equal(h.model.tampilan,'koleksi');
 const teks=JSON.stringify(tree.toJSON());
 assert.ok(teks.includes('Belum ada jalur untuk dilatih.'));
 assert.ok(teks.includes('Tambah jalur dari katalog pembukaan.'));
 const tombol=tree.root.findAllByType('button');
 assert.ok(tombol.some(n=>n.children.join('')==='Tambah jalur'));
 assert.ok(tombol.some(n=>n.children.join('')==='Buat / Masuk repertoar'));
 await act(async()=>tree.unmount());
});

test('repertoar berisi jalur tidak menampilkan kartu metadata; repertoar kosong tetap',async()=>{
 const h=preparasi();let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 // Buat repertoar lalu tambah jalur saat repertoar itu terbuka (Fase C).
 await act(async()=>h.model.buatRepertoar('Milik Saya','w'));
 await act(async()=>h.model.setJalurTerpilih(jalur));
 await act(async()=>h.model.tambahJalur());
 assert.equal(h.model.tampilan,'koleksi');
 const idMilik=h.model.repertoar[0].id;
 assert.ok(h.model.kartu.length>0);
 assert.ok(h.model.kartu.every((k)=>k.repertoarId===idMilik),'kartu menempel ke repertoar aktif');
 assert.equal(tree.root.findAllByProps({'data-repertoar-kosong':idMilik}).length,0);
 assert.equal(tree.root.findAllByProps({'data-kartu-repertoar':h.model.kartu[0].lineId}).length,1);
 // Repertoar kedua tanpa jalur tetap mendapat kartu metadata.
 await act(async()=>h.model.buatRepertoar('Kosong','b'));
 await act(async()=>h.model.setTampilan('koleksi'));
 const idKosong=h.model.repertoar[1].id;
 assert.equal(tree.root.findAllByProps({'data-repertoar-kosong':idKosong}).length,1);
 assert.ok(JSON.stringify(tree.toJSON()).includes('Buka repertoar untuk menambah jalur'));
 await act(async()=>tree.unmount());
});

test('sisi repertoar ikut terpilih, jalur global bisa diklaim, dan hapus repertoar memusnahkan miliknya',async()=>{
 const h=preparasi();let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 // Jalur global dulu (tanpa repertoar aktif).
 await act(async()=>h.model.bukaTambah());
 await act(async()=>h.model.setJalurTerpilih(jalur));
 await act(async()=>h.model.tambahJalur());
 assert.ok(h.model.kartu.length>0);
 assert.ok(h.model.kartu.every((k)=>!k.repertoarId),'tambah tanpa repertoar = global');
 // Sisi repertoar ikut terpilih (#5) dan nama duplikat ditolak (#9).
 await act(async()=>h.model.buatRepertoar('Repertoar Hitam','b'));
 assert.equal(h.model.warnaLatihan,'b');
 assert.equal(await h.model.buatRepertoar('repertoar hitam','w'),false,'nama duplikat ditolak');
 // Klaim jalur global ke repertoar aktif (sisi dikembalikan ke w dulu).
 await act(async()=>h.model.setWarnaLatihan('w'));
 await act(async()=>h.model.setJalurTerpilih(jalur));
 await act(async()=>h.model.tambahJalur());
 const idRep=h.model.repertoar[0].id;
 assert.equal(h.model.tampilan,'koleksi');
 assert.ok(h.model.kartu.every((k)=>k.repertoarId===idRep),'jalur global terklaim');
 assert.ok(h.model.pesan.includes('kini masuk repertoar'));
 // Sudah milik repertoar ini → pesan "sudah ada".
 await act(async()=>h.model.setJalurTerpilih(jalur));
 await act(async()=>h.model.tambahJalur());
 assert.ok(h.model.pesan.includes('sudah ada untuk warna tersebut'));
 // Repertoar lain tidak boleh merebut (#6 tanpa mengubah skema id).
 await act(async()=>h.model.buatRepertoar('Kedua','w'));
 await act(async()=>h.model.setJalurTerpilih(jalur));
 await act(async()=>h.model.tambahJalur());
 assert.ok(h.model.pesan.includes('dimiliki repertoar lain'));
 // Hapus repertoar memusnahkan metadata + kartu miliknya (#7).
 await act(async()=>h.model.bukaRepertoarKosong(idRep));
 assert.equal(h.model.tampilan,'pembukaan');
 await act(async()=>h.model.hapusRepertoarAktif());
 assert.equal(h.model.tampilan,'koleksi');
 assert.equal(h.model.pembukaanAktif,null);
 assert.equal(h.model.kartu.length,0,'jalur milik ikut terhapus');
 assert.ok(!h.model.repertoar.some((r)=>r.id===idRep),'metadata ikut terhapus');
 assert.ok(h.model.repertoar.some((r)=>r.nama==='Kedua'),'repertoar lain selamat');
 await act(async()=>tree.unmount());
});

test('Buat repertoar langsung masuk ke halaman tambah jalur, bukan koleksi',async()=>{
 const h=preparasi();let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 h.fail=true;await act(async()=>{assert.equal(await h.model.buatRepertoar('Persiapan','b'),false);});
 assert.equal(h.model.tampilan,'koleksi');assert.equal(h.model.repertoar.length,0);
 h.fail=false;await act(async()=>{assert.equal(await h.model.buatRepertoar('Persiapan','b'),true);});
 assert.equal(h.model.tampilan,'tambah');assert.equal(h.model.pembukaanAktif,h.model.repertoar[0].id);
 assert.equal(h.model.garisAktif.nama,'Persiapan');assert.equal(h.model.garisAktif.warna,'b');assert.equal(h.model.garisAktif.jumlah,0);assert.equal(h.model.kartu.length,0);
 assert.ok(h.model.garisAktif.fenAkhir);assert.equal(tree.root.findAllByProps({'data-repertoar-kosong':h.model.repertoar[0].id}).length,0);
 assert.ok(tree.root.findAllByType('button').some(n=>n.children.join('')==='Tambah jalur'));
 await act(async()=>h.model.setTampilan('koleksi'));
 await act(async()=>h.model.bukaRepertoarKosong(h.model.repertoar[0].id));assert.equal(h.model.tampilan,'pembukaan');
 await act(async()=>tree.unmount());
});
