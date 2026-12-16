import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import { Chess } from 'chess.js';
import { BATAS_INTERVAL_MS, INTERVAL_MATANG_MS, indeksJalurPembukaan, buatKartuDariJalur, jadwalkanKartu, kartuBerikutnya, rekonstruksiJalur, susunPohonCabang, ringkasStatistik, kelompokkanPerPembukaan, cocokLangkahBuku, posisiAkhirJalur } from '../src/halaman/LatihanRepertoar/repertoarLogika.js';
import { bacaKoleksiRepertoar, simpanRepertoarKosong, repertoarSah, bacaKartuRepertoar, simpanKartuRepertoar, hapusJalurRepertoar, hapusRepertoar, gabungKartu, KUNCI_CERMIN } from '../src/halaman/LatihanRepertoar/repertoarStorage.js';
import { susunTantangan, nilaiLangkahTantangan, poinLangkah, bacaRekor, catatRekor } from '../src/halaman/LatihanRepertoar/tantanganLogika.js';
import { sesiBaru, perbaruiTab, simpanSesiTab, bacaSesiTab } from '../src/modul/sesi/tabKerja.js';
const NOW=1700000000000, HARI=86400000;
const jalur=indeksJalurPembukaan([{eco:'C60',opening:'Ruy Lopez',moves:'e2e4 e7e5',games:10},{eco:'C60',opening:'Ruy Lopez',moves:'e2e4 e7e5 g1f3 b8c6 f1b5',games:2}])[0];
const putih=buatKartuDariJalur(jalur,'w',NOW), hitam=buatKartuDariJalur(jalur,'b',NOW);
test('jalur representatif terpanjang; kartu menyimpan giliran pemain dan langkah buku legal',()=>{
 assert.equal(jalur.moves.length,5);assert.deepEqual(putih.map(k=>k.expectedSan),['e4','Nf3','Bb5']);assert.deepEqual(hitam.map(k=>k.expectedSan),['e5','Nc6']);
 for(const k of [...putih,...hitam])assert.equal(new Chess(k.fen).turn(),k.warna);
 assert.equal(posisiAkhirJalur(['e2e5']),null);
});
test('SRS lagi 10 menit, sulit 1 hari, baik 3 hari, mudah 7 hari dengan plafon setahun',()=>{
 for(const [g,n] of [['again',600000],['hard',HARI],['good',3*HARI],['easy',7*HARI]]){
  const hasil=jadwalkanKartu(putih[0],g,NOW);assert.equal(hasil.dueAt,NOW+n);assert.equal(hasil.diperbarui,NOW);
 }
 assert.equal(jadwalkanKartu({...putih[0],intervalMs:300*HARI},'easy',NOW).intervalMs,BATAS_INTERVAL_MS);
 assert.equal(kartuBerikutnya([jadwalkanKartu(putih[0],'good',NOW)],putih[0].lineId,NOW),null);
 assert.equal(cocokLangkahBuku({from:'e7',to:'e8',promotion:'n'},'e7e8q'),true);
});
test('rekonstruksi lawan, pohon dua cabang, grouping dua warna dan statistik murni',()=>{
 assert.deepEqual(rekonstruksiJalur(putih).san,['e4','e5','Nf3','Nc6','Bb5']);
 const lain=buatKartuDariJalur({...jalur,nama:'Italian',moves:['e2e4','e7e5','g1f3','b8c6','f1c4']},'w',NOW);
 const pohon=susunPohonCabang([{lineId:putih[0].lineId,daftarKartu:putih},{lineId:lain[0].lineId,daftarKartu:lain}]);
 assert.equal(pohon.jumlahGaris,2);assert.equal(pohon.jumlahLangkah,6);
 const grup=kelompokkanPerPembukaan([{lineId:'a',eco:'C60',nama:'Ruy',warna:'b',jumlah:2},{lineId:'b',eco:'C60',nama:'Ruy',warna:'w',jumlah:3}]);assert.deepEqual(grup[0].garis.map(j=>j.warna),['w','b']);
 const input=[{...putih[0],intervalMs:INTERVAL_MATANG_MS,lastGrade:'good'},putih[1]];const avant=JSON.stringify(input);const stats=ringkasStatistik(input,{sekarang:NOW});assert.equal(stats.matang,1);assert.equal(stats.jatuhTempo,2);assert.equal(JSON.stringify(input),avant);
});
test('tantangan 30 detik dan bonus cepat; hasil tantangan tidak mengubah kartu atau SRS',()=>{
 const awal=JSON.stringify(putih);const soal=susunTantangan(putih);assert.equal(soal.length,3);
 assert.equal(poinLangkah(3000),15);assert.equal(poinLangkah(3001),10);
 assert.equal(nilaiLangkahTantangan({expectedUci:'e2e4',jawabanUci:'e2e4',durasiMs:30001}).alasan,'waktu');
 assert.equal(nilaiLangkahTantangan({expectedUci:'e2e4',jawabanUci:'d2d4'}).alasan,'salah');assert.equal(JSON.stringify(putih),awal);
 const m=new Map(), storage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};
 assert.equal(catatRekor('a',{poin:30,streakTerbaik:2},storage).tersimpan,true);catatRekor('a',{poin:10,streakTerbaik:1},storage);assert.equal(bacaRekor('a',storage).poin,30);
});
test('kartu invalid disaring dan rekaman terbaru menang',()=>{
 assert.equal(gabungKartu([null,{}, {...putih[0],fen:'rusak'}]).length,0);
 assert.equal(gabungKartu(putih,[{...putih[0],diperbarui:NOW+1,repetitions:8}]).find(k=>k.id===putih[0].id).repetitions,8);
});
test('penyimpanan IDB/cermin: konkuren, gagal parsial, tombstone, tambah ulang, kedua penyimpanan gagal',async()=>{
 const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};
 const tx=IDBDatabase.prototype.transaction;
 try{
  await Promise.all([simpanKartuRepertoar(putih),simpanKartuRepertoar(hitam)]);assert.equal((await bacaKartuRepertoar()).length,5);
  IDBDatabase.prototype.transaction=()=>{throw Error('quota');};
  const update=jadwalkanKartu(putih[0],'good',NOW+100);assert.equal(await simpanKartuRepertoar([update]),true);
  IDBDatabase.prototype.transaction=tx;
  assert.equal((await bacaKartuRepertoar()).find(k=>k.id===update.id).lastGrade,'good');
  IDBDatabase.prototype.transaction=()=>{throw Error('quota');};assert.equal(await hapusJalurRepertoar(putih[0].lineId,NOW+200),true);
  IDBDatabase.prototype.transaction=tx;assert.equal((await bacaKartuRepertoar()).filter(k=>k.warna==='w').length,0);
  const baru=buatKartuDariJalur(jalur,'w',NOW+300);assert.equal(await simpanKartuRepertoar(baru),true);assert.equal((await bacaKartuRepertoar()).length,5);
  const before=m.get(KUNCI_CERMIN);await bacaKartuRepertoar();assert.equal(m.get(KUNCI_CERMIN),before,'baca tidak menulis statistik');
  IDBDatabase.prototype.transaction=()=>{throw Error('quota');};globalThis.localStorage.setItem=()=>{throw Error('quota');};assert.equal(await simpanKartuRepertoar([jadwalkanKartu(baru[0],'easy',NOW+400)]),false);assert.equal(await hapusJalurRepertoar(hitam[0].lineId),false);
 }finally{IDBDatabase.prototype.transaction=tx;delete globalThis.localStorage;}
});
test('identitas tab repertoar bertahan setelah pemulihan sesi',()=>{
 const awal=sesiBaru(), id=awal.aktifId;const sesi=perbaruiTab(awal,id,{tampilan:'latihan-repertoar',tampilanPapan:'latihan-repertoar'});let data;const storage={setItem:(_,v)=>{data=v;},getItem:()=>data};simpanSesiTab(storage,sesi);assert.equal(bacaSesiTab(storage).daftar[0].tampilan,'latihan-repertoar');
});

test('metadata repertoar kosong tersimpan bersama kartu lama, bergabung konkuren, dan hapus memakai tombstone',async()=>{
 const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};
 const transaction=IDBDatabase.prototype.transaction;
 try{
  const r={id:'repertoar:uji-baru',nama:'  Persiapan saya  ',warna:'b',createdAt:Date.now()};
  assert.equal(repertoarSah(r),true);assert.equal(await simpanRepertoarKosong({...r,nama:' '}),false);
  const lama=await bacaKartuRepertoar();
  assert.equal(await simpanRepertoarKosong(r),true);
  let data=await bacaKoleksiRepertoar();assert.equal(data.repertoar.find(i=>i.id===r.id).nama,'Persiapan saya');assert.deepEqual(data.kartu,lama);
  const r2={...r,id:'repertoar:uji-kedua',warna:'w'};
  await Promise.all([simpanRepertoarKosong(r2),simpanKartuRepertoar([])]);
  data=await bacaKoleksiRepertoar();assert.ok(data.repertoar.some(i=>i.id===r.id));assert.ok(data.repertoar.some(i=>i.id===r2.id));
  const mirror=m.get(KUNCI_CERMIN);
  IDBDatabase.prototype.transaction=()=>{throw Error('quota');};
  assert.equal(await hapusJalurRepertoar(r.id),true);
  IDBDatabase.prototype.transaction=transaction;
  assert.ok(!(await bacaKoleksiRepertoar()).repertoar.some(i=>i.id===r.id),'IDB lama tidak menghidupkan metadata terhapus');
  assert.equal(await hapusJalurRepertoar(r.id),true);m.set(KUNCI_CERMIN,mirror);assert.ok(!(await bacaKoleksiRepertoar()).repertoar.some(i=>i.id===r.id),'cermin lama tidak menghidupkan metadata terhapus');
  IDBDatabase.prototype.transaction=()=>{throw Error('quota');};globalThis.localStorage.setItem=()=>{throw Error('quota');};
  assert.equal(await simpanRepertoarKosong({...r,id:'repertoar:gagal'}),false);
 }finally{IDBDatabase.prototype.transaction=transaction;delete globalThis.localStorage;}
});

test('hapusRepertoar memusnahkan metadata beserta kartu miliknya tanpa menyentuh jalur lain',async()=>{
 const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};
 try{
  // Jalur berbeda dari fixture Ruy Lopez supaya bebas dari tombstone tes lain.
  const jalurBaru=indeksJalurPembukaan([{eco:'C20',opening:"King's Pawn Game",moves:'e2e4 e7e5',games:5}])[0];
  const idRep='repertoar:uji-hapus';
  const milik=buatKartuDariJalur(jalurBaru,'w',NOW+100).map(k=>({...k,repertoarId:idRep}));
  assert.ok(milik.length>0);
  assert.equal(await simpanRepertoarKosong({id:idRep,nama:'Hapus Uji',warna:'w',createdAt:NOW}),true);
  assert.equal(await simpanKartuRepertoar(milik),true);
  const sebelum=await bacaKoleksiRepertoar();
  assert.ok(sebelum.repertoar.some(i=>i.id===idRep));
  assert.ok(sebelum.kartu.some(k=>k.repertoarId===idRep),'kartu milik tersimpan');
  assert.ok(sebelum.kartu.some(k=>k.lineId===putih[0].lineId),'jalur global lain utuh');
  assert.ok(sebelum.repertoar.some(i=>i.id==='repertoar:uji-kedua'),'metadata tes lain utuh');

  assert.equal(await hapusRepertoar(idRep,NOW+500),true);
  const sesudah=await bacaKoleksiRepertoar();
  assert.ok(!sesudah.repertoar.some(i=>i.id===idRep),'metadata ikut terhapus');
  assert.equal(sesudah.kartu.filter(k=>k.repertoarId===idRep).length,0,'tak ada kartu yatim');
  assert.equal(sesudah.kartu.filter(k=>k.lineId===milik[0].lineId).length,0,'jalur milik ikut terhapus');
  assert.ok(sesudah.kartu.some(k=>k.lineId===putih[0].lineId),'jalur global selamat');
  assert.ok(sesudah.repertoar.some(i=>i.id==='repertoar:uji-kedua'),'metadata lain selamat');

  // Tambah ulang jalur yang sama setelah hapus tetap bisa: kartu baru
  // berstempel lebih baru daripada tombstone.
  const ulang=buatKartuDariJalur(jalurBaru,'w',NOW+900);
  assert.equal(await simpanKartuRepertoar(ulang),true);
  const akhir=await bacaKoleksiRepertoar();
  assert.equal(akhir.kartu.filter(k=>k.lineId===milik[0].lineId).length,ulang.length);
 }finally{delete globalThis.localStorage;}
});
