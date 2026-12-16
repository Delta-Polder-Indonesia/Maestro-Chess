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
 function useKoleksi(){const [kartu,setKartu]=React.useState(seed);const [repertoar,setRepertoar]=React.useState([]);return {kartu,repertoar,buat:async(item)=>{if(fail)return false;setRepertoar(lama=>[...lama,item]);return true;},memuat:false,sibuk:false,simpan:async(rows)=>{writes++;if(fail)return false;setKartu(old=>{const m=new Map(old.map(k=>[k.id,k]));for(const k of rows)m.set(k.id,k);return [...m.values()];});return true;},hapus:async(id)=>{if(fail)return false;setKartu(old=>old.filter(k=>k.lineId!==id));return true;}};}
 const load=buatPemuatJsx({
  'src/halaman/LatihanRepertoar/RepertoarBaru.jsx':{default:()=>null},
  'src/lib/i18n.jsx':{useI18n:()=>({bahasa:'id'})},
  'src/modul/sesi/preferensi.js':{ConfigContext},
  'src/lib/suara.js':{SUARA:{},mainkanSuara:()=>{},mainkanSuaraLangkah:()=>{}},
  'src/modul/analisis/garisPembukaan.js':{muatGarisPembukaan:async()=>[{eco:'A00',opening:"Barnes Opening: Fool's Mate",moves:'f2f3 e7e5 g2g4 d8h4',games:10}]},
  'src/halaman/LatihanRepertoar/useKoleksi.js':{useKoleksi},
  'src/halaman/LatihanRepertoar/sumberBersama.jsx':{Back:()=>null,PapanStatis:Static,PapanTekaTeki:Static},
 });
 const useHook=load('src/halaman/LatihanRepertoar/useRepertoarSumber.js').default;
 const Challenge=load('src/halaman/LatihanRepertoar/TantanganSumber.jsx').default;
 const Practice=load('src/halaman/LatihanRepertoar/LatihanSumber.jsx').default;
 const Catalog=load('src/halaman/LatihanRepertoar/KatalogSumber.jsx').default;
 function Harness({aktif=true,view=false}){latest=useHook({aktif});return view?React.createElement(view==='tantangan'?Challenge:view==='latihan'?Practice:Catalog,{model:latest}):null;}
 return {Harness,get model(){return latest;},set fail(v){fail=v;},set seed(v){seed=v;},get writes(){return writes;}};
}
test('katalog memakai markup ChessClub dua kolom, toolbar pilih repertoar tanpa pemilih sisi, dan pratinjau 210px',async()=>{
 const h=preparasi();let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 await act(async()=>h.model.bukaTambah());
 assert.equal(tree.root.findAllByProps({'data-katalog':'pembukaan'}).length,1);
 const selects=tree.root.findAllByType('select');
 assert.equal(selects.length,1,'toolbar hanya punya pilih repertoar');
 assert.ok(!selects[0].children.some((c)=>['w','b'].includes(c.props.value)),'bukan pemilih sisi lagi');
 assert.ok(tree.root.findAllByType('div').some(n=>n.props.className?.includes('lg:grid-cols-[minmax(0,1fr)_minmax(250px,0.8fr)]')));
 await act(async()=>h.model.setJalurTerpilih(jalur));assert.equal(tree.root.findAllByType(Static).length,1);
 assert.ok(tree.root.findAllByType('div').some(n=>n.props.className==='w-full max-w-[210px]'));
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

test('tampilan awal langsung katalog tambah: tanpa halaman kartu, tanpa pohon cabang, daftar muncul setelah muat buku',async()=>{
 const h=preparasi();h.seed=awal;let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 assert.equal(h.model.tampilan,'tambah');
 assert.equal(tree.root.findAllByType('header').length,1);
 assert.equal(tree.root.findAllByProps({'data-kartu-repertoar':awal[0].lineId}).length,0,'halaman kartu sudah dihapus');
 assert.equal(tree.root.findAllByType('details').length,0);
 assert.equal(tree.root.findAllByProps({'data-pohon-cabang':true}).length,0);
 const teks=JSON.stringify(tree.toJSON());
 assert.ok(!teks.includes('1 jalur'));assert.ok(!teks.includes('2 posisi jatuh tempo'));
 await act(async()=>{h.model.bukaTambah();await new Promise((r)=>setTimeout(r,0));});
 assert.ok(JSON.stringify(tree.toJSON()).includes(jalur.nama),'katalog memuat daftar pembukaan');
 await act(async()=>tree.unmount());
});

test('header repertoar selalu tampil di katalog maupun detail; tombol kembali hanya di detail',async()=>{
 const h=preparasi();let tree;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 assert.equal(tree.root.findAllByType('header').length,1);
 assert.equal(tree.root.findAllByType('button').filter(n=>n.props['aria-label']==='Kembali ke repertoar').length,0,'katalog adalah akar, tanpa tombol kembali');
 await act(async()=>h.model.bukaTambah());assert.equal(h.model.tampilan,'tambah');
 assert.equal(tree.root.findAllByType('header').length,1);
 await act(async()=>tree.unmount());
 const filled=preparasi();filled.seed=awal;
 await act(async()=>{tree=TestRenderer.create(React.createElement(filled.Harness,{view:true}));});
 assert.equal(tree.root.findAllByType('header').length,1);
 await act(async()=>filled.model.bukaPembukaan(filled.model.daftarRepertoar[0]));
 assert.equal(filled.model.tampilan,'pembukaan');assert.equal(tree.root.findAllByType('header').length,1);
 assert.equal(tree.root.findAllByType('button').filter(n=>n.props['aria-label']==='Kembali ke repertoar').length,1,'tombol kembali ada di detail');
 assert.ok(tree.root.findAllByType('button').some(n=>n.children.join('')==='Tambah jalur'));
 await act(async()=>tree.unmount());
});

test('Buat repertoar tetap di katalog tambah; pilih repertoar memuat nama dan menyelaraskan sisi',async()=>{
 const h=preparasi();let tree;await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness,{view:true}));});
 h.fail=true;await act(async()=>{assert.equal(await h.model.buatRepertoar('Persiapan','b'),false);});
 assert.equal(h.model.tampilan,'tambah');assert.equal(h.model.repertoar.length,0);
 h.fail=false;await act(async()=>{assert.equal(await h.model.buatRepertoar('Persiapan','b'),true);});
 assert.equal(h.model.tampilan,'tambah');assert.equal(h.model.pembukaanAktif,h.model.repertoar[0].id);
 assert.equal(h.model.warnaLatihan,'b','sisi latihan mengikuti warna repertoar yang dibuat');
 assert.equal(h.model.kartu.length,0);
 assert.equal(tree.root.findAllByProps({'data-katalog':'pembukaan'}).length,1);
 let selects=tree.root.findAllByType('select');
 assert.equal(selects.length,1,'toolbar memakai pilih repertoar');
 assert.equal(selects[0].props.value,h.model.repertoar[0].id);
 assert.ok(selects[0].children.some((c)=>c.children?.join?.('')==='Persiapan'),'nama repertoar jadi opsi terpilih');
 const hapus=tree.root.findAllByType('button').find((b)=>b.props['aria-label']==='Hapus');
 assert.ok(hapus,'tombol hapus repertoar aktif ada di toolbar');
 await act(async()=>hapus.props.onClick());
 assert.equal(h.model.jalurAkanDihapus?.lineId,h.model.repertoar[0].id,'konfirmasi hapus repertoar terbuka');
 await act(async()=>h.model.setJalurAkanDihapus(null));
 await act(async()=>{assert.equal(await h.model.buatRepertoar('Kedua','w'),true);});
 assert.equal(h.model.tampilan,'tambah');
 selects=tree.root.findAllByType('select');
 assert.equal(selects[0].props.value,h.model.repertoar[1].id);
 assert.equal(selects[0].children.filter((c)=>c.props.value).length,2,'semua nama repertoar terdaftar');
 assert.equal(h.model.warnaLatihan,'w');
 await act(async()=>h.model.pilihRepertoar(h.model.repertoar[0].id));
 assert.equal(h.model.pembukaanAktif,h.model.repertoar[0].id);
 assert.equal(h.model.warnaLatihan,'b','pindah repertoar menyelaraskan sisi');
 assert.equal(h.model.tampilan,'tambah','pindah repertoar tetap di katalog');
 assert.equal(tree.root.findAllByType('select')[0].props.value,h.model.repertoar[0].id);
 await act(async()=>tree.unmount());
});

test('waktu tantangan habis: melompat 60 detik lalu layar aktif kembali membuat tantangan selesai dengan alasan waktu',async()=>{
 const h=preparasi();h.seed=awal;let tree;const asli=Date.now;
 try{
  await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness));});
  await act(async()=>h.model.mulaiTantangan(h.model.daftarRepertoar[0]));
  assert.ok(h.model.tantangan&&!h.model.tantangan.selesai,'tantangan berjalan');
  Date.now=()=>asli()+60_000;
  await act(async()=>tree.update(React.createElement(h.Harness,{aktif:false})));
  assert.equal(h.model.tantangan.selesai,null,'layar inert tidak menyelesaikan tantangan');
  await act(async()=>tree.update(React.createElement(h.Harness,{aktif:true})));
  assert.ok(h.model.tantangan.selesai,'timer berjalan lagi dan waktu habis');
  assert.equal(h.model.tantangan.selesai.alasan,'waktu');
 }finally{Date.now=asli;await act(async()=>tree&&tree.unmount());}
});

test('alur hapus jalur: konfirmasi → sukses mengosongkan kartu dan kembali ke katalog tambah; gagal simpan menampilkan pesan tanpa mengubah tampilan',async()=>{
 const h=preparasi();h.seed=awal;let tree;const lineId=awal[0].lineId;
 await act(async()=>{tree=TestRenderer.create(React.createElement(h.Harness));});
 assert.equal(h.model.kartu.length,2);
 await act(async()=>h.model.bukaPembukaan(h.model.daftarRepertoar[0]));
 assert.equal(h.model.tampilan,'pembukaan');
 h.fail=true;
 await act(async()=>h.model.setJalurAkanDihapus({lineId,nama:'Barnes',jumlah:2}));
 assert.equal(h.model.jalurAkanDihapus?.lineId,lineId,'konfirmasi menunggu keputusan');
 await act(async()=>h.model.hapusJalur(lineId));
 assert.equal(h.model.tampilan,'pembukaan','tampilan tidak berubah saat simpan gagal');
 assert.equal(h.model.kartu.length,2,'kartu tetap ada saat simpan gagal');
 assert.ok(h.model.pesan,'pesan kegagalan ditampilkan');
 assert.equal(h.model.jalurAkanDihapus?.lineId,lineId,'konfirmasi tetap menunggu');
 h.fail=false;
 await act(async()=>h.model.hapusJalur(lineId));
 assert.equal(h.model.kartu.length,0,'kartu jalur terhapus');
 assert.equal(h.model.tampilan,'tambah','kembali ke katalog tambah setelah hapus sukses');
 assert.equal(h.model.jalurAkanDihapus,null,'konfirmasi tertutup');
 assert.equal(h.model.pesan,'');
 await act(async()=>tree.unmount());
});
