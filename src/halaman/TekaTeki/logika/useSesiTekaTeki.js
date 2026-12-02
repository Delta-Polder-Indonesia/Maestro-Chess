/**
 * Hook sesi teka-teki — mengatur alur latihan seperti layar puzzle En Croissant
 * (GPL-3.0), ditulis ulang di atas modul bersama `src/modul/tekaTeki`:
 *
 *  1. sumber dimuat malas, satu soal dipilih menurut rentang rating/tema;
 *  2. sumber biasa: pemain jalan lebih dulu pada FEN soal. Mode "Soal Rating"
 *     mengikuti Rated puzzles open-chess: lawan membuka `soal.pembuka` lebih
 *     dulu setelah jeda singkat, lalu giliran pemain;
 *  3. langkah benar disorot hijau → balasan lawan otomatis; langkah terakhir
 *     menyelesaikan soal tanpa berpindah soal (tombol Next yang dipilih pemain);
 *  4. langkah salah pada mode rating ditampilkan merah di petak tujuan, lalu
 *     FEN dikembalikan (snap back). Soal tetap bisa dilanjutkan dan hasil akhir
 *     tetap salah; mode lain mempertahankan perilaku En Croissant;
 *  5. petunjuk bertingkat (petak → panah → hapus) menandai gagal tanpa mengubah
 *     status; lihat solusi menyelesaikan soal sebagai gagal;
 *  6. mode progresif menaikkan rentang dari rating soal terakhir; lompat cepat
 *     dibuka berikutnya begitu jalur selesai KECUALI mode rating; waktu dicatat
 *     bila diminta.
 *  7. mode Kilat (Rush) memakai jam 3/5 menit untuk SELURUH sesi (deadline
 *     wall-clock, bukan stopwatch per soal), 3 pukulan, dan aturan open-chess:
 *     salah langsung gagal, benar lanjut 250 ms, salah lanjut 500 ms, serta
 *     pengaman terhadap double-end saat waktu habis bersamaan strike ketiga.
 *
 * Semua aturan main tinggal di modul bersama; hook ini hanya orkestrasi state.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  muatSoal, pilihSoal, daftarTema, rentangProgresif, posisiAwalPemain, nilaiLangkah, terapkanLangkah,
  petunjukBerikutnya, langkahDiharapkan, buatEntri, hitungStatistik, STATUS_SOAL,
  RATING_AWAL, giliranDariFen,
} from "../../../modul/tekaTeki/index.js";
import * as modulAnimasiBidak from "../papan/animasiBidak.js";

const { GESER_ISEPIC } = modulAnimasiBidak;
const durasiGeserAktif = () => (typeof modulAnimasiBidak.durasiGeser === "function"
  ? modulAnimasiBidak.durasiGeser()
  : GESER_ISEPIC.durasi);
import { pilihSoalRating, pilihSoalTarget } from "./modeLatihan.js";
import {
  buatAwalRush, catatBenar, catatSalah, resetRush, sisaPukulan,
  akhiriRush, simpanRekor, DURASI_BAWAAN,
} from "../kilat/modeKilat.js";
import {
  buatAwalBertahan, catatBenar as catatBenarBertahan, catatSalah as catatSalahBertahan,
  resetBertahan, simpanRekor as simpanRekorBertahan, targetRatingBertahan, JENDELA_DIATAS_TARGET,
} from "../bertahan/modeBertahan.js";
import {
  buatAwalRentetan, catatBenar as catatBenarRentetan, catatSalah as catatSalahRentetan,
  resetRentetan, targetRatingRentetan,
} from "../rentetan/modeRentetan.js";
import {
  buatAwalHarian, catatBenar as catatBenarHarian, catatSalah as catatSalahHarian,
  resetHarian, targetRatingHarianState, pilihSoalHarian, simpanHarianSelesai,
} from "../harian/modeHarian.js";
import * as modulKesalahan from "../kesalahan/modeKesalahan.js";
import { bacaSesiTersimpan, tulisSesiTersimpan, hapusSesiTersimpan, cariSoalTersimpan } from "./sesiTersimpan.js";

const {
  buatAwalKesalahan,
  catatBenar: catatBenarKesalahan,
  catatSalah: catatSalahKesalahan,
  resetKesalahan,
  kesalahanSaatIni,
} = modulKesalahan;

function rakitSoalKesalahan(entri) {
  if (!entri || !entri.fen || !entri.langkahTerbaik) return null;
  if (typeof modulKesalahan.soalDariKesalahan === "function") {
    return modulKesalahan.soalDariKesalahan(entri);
  }
  const giliranFen = giliranDariFen(entri.fen);
  return {
    id: entri.id,
    fen: entri.fen,
    langkah: [entri.langkahTerbaik],
    pembuka: null,
    giliranFen,
    pihak: giliranFen || "w",
    rating: null,
    tema: [],
    jenis: "kesalahan",
    tanggal: entri.tanggal ?? null,
  };
}

function mundurkanBenarKesalahan(state) {
  if (!state || state.selesai) return state;
  if (typeof modulKesalahan.batalkanBenar === "function") {
    return modulKesalahan.batalkanBenar(state);
  }
  return {
    ...state,
    skor: Math.max(0, (state.skor ?? 0) - 1),
    indeks: Math.max(0, (state.indeks ?? 0) - 1),
  };
}

const JEDA_SOLUSI = 450;
// Waktu tunggu khas Rated puzzles `usePuzzle.ts`: 550 ms sebelum pembuka lawan,
// 380 ms sebelum balasan, 650 ms sebelum bidak salah kembali ke posisi semula.
const JEDA_PEMBUKA = 550;
const JEDA_BALASAN_RATING = 380;
const JEDA_SALAH = 650;
// Jeda alur open-chess `PuzzleRush.tsx`: salah gagal setelah 450 ms, lanjut
// soal berikutnya 250 ms setelah benar / 500 ms setelah salah. TICK_KILAT
// mengikuti pembaruan jam WebCatur (250 ms), cukup halus tanpa render 100 ms.
const JEDA_SALAH_KILAT = 450;
const JEDA_LANJUT_BENAR = 250;
const JEDA_LANJUT_SALAH = 500;
const TICK_KILAT = 250;

export default function useSesiTekaTeki({
  sumber = "skakmat", ratingMin = 1000, ratingMax = 1500, tema = "",
  progresif = false, lompatCepat = true, catatWaktu = true,
  durasiKilat = DURASI_BAWAAN,
  modeKilat = false, modeBertahan = false, modeRentetan = false,
  modeHarian = false, modeKesalahan = false, modeRating = false,
  tanggalHarian = "", modeSesi = "review", ratingPemain = 0, onTandai,
  // Mode "Soal Rating": id yang sudah pernah dikerjakan (lintas sesi) ikut
  // dihindari saat memilih soal. `kunciMuat` sengaja dipisah dari saringan:
  // mengubah saringan berlaku untuk soal BERIKUTNYA, sedangkan menaikkan
  // kunci ini memulai sesi baru (mis. setelah soal lama ingin disertakan).
  terpakaiTambahan = [], kunciMuat = 0, perluasRating = false,
  // Pemulihan sesi hanya aktif bila layar memintanya: tes sesi lain tidak
  // boleh mewarisi sesi tersimpan dari pemasangan sebelumnya.
  pulihkanSesi = false,
} = {}) {
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [soal, setSoal] = useState(null);
  const [fen, setFen] = useState("");
  const [indeks, setIndeks] = useState(0);
  // Langkah yang benar-benar dimainkan (pemain + balasan lawan yang diterapkan).
  // Jalur solusi awal tidak selalu sama dengan jalur yang dimainkan: skakmat
  // alternatif mengakhiri soal lebih cepat, jadi jejak langkah perlu jalur nyata.
  const [langkahNyata, setLangkahNyata] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [aktif, setAktif] = useState(-1);
  const [pesan, setPesan] = useState("");
  const [petunjuk, setPetunjuk] = useState({ tingkat: "kosong", petak: null, panah: null });
  const [mulai, setMulai] = useState(null);
  const [waktu, setWaktu] = useState(0);
  // State mode Kilat (Rush): durasi, deadline jam, sisa detik, strikes, skor,
  // sebab selesai ("waktu"/"pukulan"), dan terbaik per durasi. Hanya aktif bila
  // modeKilat = true; selainnya diam dan tidak mempengaruhi sesi biasa.
  const [rush, setRush] = useState(() => modeKilat ? buatAwalRush(durasiKilat) : null);
  const rushRef = useRef(rush);
  rushRef.current = rush;
  const ratingPemainRef = useRef(ratingPemain);
  ratingPemainRef.current = ratingPemain;
  // State mode Bertahan (Survival): skor, selesai, terbaik, targetRating.
  // Hanya aktif bila modeBertahan = true; selainnya diam.
  const [bertahan, setBertahan] = useState(() => modeBertahan ? buatAwalBertahan() : null);
  const bertahanRef = useRef(bertahan);
  bertahanRef.current = bertahan;
  // Jika modeBertahan berubah saat komponen sudah terpasang, reset state
  // supaya tidak terjebak pada state mode sebelumnya.
  useEffect(() => {
    const awal = modeBertahan ? buatAwalBertahan() : null;
    bertahanRef.current = awal;
    setBertahan(awal);
  }, [modeBertahan]);
  // State mode Rentetan (Streak): skor, selesai, terbaik, targetRating.
  // Target = max(600, ratingPemain − 300) + n×30, naik tiap soal benar.
  // Hanya diinisialisasi saat masuk/keluar modeRentetan — perubahan prop
  // `ratingPemain` tidak boleh me-reset skor atau membatalkan Game Over.
  const [rentetan, setRentetan] = useState(() => modeRentetan ? buatAwalRentetan(ratingPemain) : null);
  const rentetanRef = useRef(rentetan);
  rentetanRef.current = rentetan;
  useEffect(() => {
    const awal = modeRentetan ? buatAwalRentetan(ratingPemainRef.current) : null;
    rentetanRef.current = awal;
    setRentetan(awal);
  }, [modeRentetan]);
  // State mode Harian (Daily): skor, selesai, terbaik, tanggal, targetRating.
  // Satu soal per hari berdasarkan tanggal kalender. Tidak menggerakkan rating.
  // Hanya aktif bila modeHarian = true; selainnya diam.
  const [harian, setHarian] = useState(() => modeHarian && tanggalHarian ? buatAwalHarian(tanggalHarian) : null);
  const harianRef = useRef(harian);
  harianRef.current = harian;
  // Jika modeHarian atau tanggalHarian berubah saat komponen sudah terpasang,
  // reset state supaya soal harian hari baru dimuat.
  useEffect(() => {
    const awal = modeHarian && tanggalHarian ? buatAwalHarian(tanggalHarian) : null;
    harianRef.current = awal;
    setHarian(awal);
  }, [modeHarian, tanggalHarian]);
  useEffect(() => {
    if (modeHarian && harian?.selesai) simpanHarianSelesai(harian);
  }, [modeHarian, harian]);
  // Soal harian yang tampil diambil dari pemilihan cadangan (tanggal hari ini
  // tidak ada di snapshot). Panel menandainya supaya pemain tidak mengira soal
  // acak itu memang soal bertanggal hari ini.
  const [harianCadangan, setHarianCadangan] = useState(false);
  // State mode Kesalahan (My Mistakes): skor, selesai, terbaik, daftar, indeks.
  // Hanya aktif bila modeKesalahan = true; selainnya diam.
  const [kesalahan, setKesalahan] = useState(() => modeKesalahan ? buatAwalKesalahan() : null);
  const kesalahanRef = useRef(kesalahan);
  kesalahanRef.current = kesalahan;
  useEffect(() => {
    const awal = modeKesalahan ? buatAwalKesalahan() : null;
    kesalahanRef.current = awal;
    setKesalahan(awal);
  }, [modeKesalahan]);
  // Waktu yang sudah dikumpulkan SEBELUM segmen berjalan sekarang. Pewaktu
  // dijumlahkan dari sini, bukan dari satu timestamp tunggal: saat pencatatan
  // dimatikan lalu dinyalakan lagi, jeda itu tidak boleh ikut terhitung.
  const terekam = useRef(0);
  const mulaiRef = useRef(null);
  mulaiRef.current = mulai;
  const [solusiBerjalan, setSolusiBerjalan] = useState(false);
  // Rangkaian balasan otomatis sedang meluncur: papan terkunci sebentar supaya
  // langkah baru tidak bertabrakan dengan animasi yang belum selesai.
  const [balasanBerjalan, setBalasanBerjalan] = useState(false);
  const batalBalasan = useRef(null);
  // Sorotan sementara mengikuti `usePuzzle.ts`: merah saat bidak salah tampil,
  // hijau saat langkah benar mendarat. Keduanya dikirim ke papan sebagai petak.
  const [sorotSalah, setSorotSalah] = useState(null);
  const [sorotBenar, setSorotBenar] = useState(null);
  // Langkah salah yang sedang ditampilkan. Tidak masuk `langkahNyata` karena
  // posisinya dipulihkan, tetapi papan tetap butuh asal-tujuan eksplisit agar
  // bidak meluncur ke petak tujuan dan kembali saat snapback.
  const [langkahSalah, setLangkahSalah] = useState(null);
  // Jeda sebelum pembuka lawan dimainkan (mode rating); papan tetap terkunci.
  const [pembukaBerjalan, setPembukaBerjalan] = useState(false);
  const [pembukaSelesai, setPembukaSelesai] = useState(false);
  // Merah pada bidak salah hanya berumur satu jeda. Status riwayat tetap SALAH
  // (failed), tetapi panel kembali ke "giliran" setelah bidak kembali.
  const [salahSementara, setSalahSementara] = useState(false);
  // Penanda "pernah gagal" milik Rated puzzles: salah/petunjuk/solusi membuat
  // hasil akhir tetap gagal walau pemain nantinya menyelesaikan jalurnya.
  // Dipisah dari `status` supaya panel bisa menampilkan "Selesai!" setelah
  // jalur tuntas, sementara rating tetap memakai hasil gagal.
  const [pernahSalah, setPernahSalah] = useState(false);
  // Jalur solusi sudah dituntaskan (langkah terakhir atau lihat solusi).
  // Terpisah dari status benar/salah: soal yang salah tetap boleh dilanjutkan.
  const [jalurSelesai, setJalurSelesai] = useState(false);
  const batalSolusi = useRef(null);
  // Cermin riwayat untuk memilih soal tanpa menunggu render berikutnya.
  const riwayatRef = useRef([]);
  riwayatRef.current = riwayat;
  // Cermin id dari riwayat permanen mode rating. Dibaca lewat ref supaya
  // kedatangan hasil baru tidak memicu unduhan/soal baru di tengah pengerjaan.
  const terpakaiRef = useRef(terpakaiTambahan);
  terpakaiRef.current = terpakaiTambahan;
  // Soal dikatakan terbantu bila pemain memakai petunjuk atau melihat solusi.
  // Mode rating memakai penanda ini supaya hasil terbantu tidak menggerakkan
  // rating (sama seperti Rated puzzles: soal terbantu bukan hasil bersih).
  const [dibantu, setDibantu] = useState(false);
  // Momen langkah salah pemain: FEN sebelum langkah itu, langkah yang dicoba,
  // dan langkah yang seharusnya. Mode Kesalahan membangun soalnya dari riwayat
  // Soal Rating (`puzzleAttempts`), jadi momen ini direkam di sini — tanpa ini
  // daftar kesalahan selalu kosong dan fiturnya tidak bisa dipakai.
  const [cobaanSalah, setCobaanSalah] = useState(null);

  // Katalog tema diambil dari kolam yang SUDAH dimuat untuk sumber aktif, jadi
  // tidak ada unduhan tambahan dan tema sumber lain tidak pernah tercampur.
  // Sumber harian tidak punya tema → katalognya kosong.
  const temaTersedia = useMemo(() => daftarTema(daftar), [daftar]);
  // Tema yang tidak ditawarkan sumber aktif tidak dipakai menyaring; kalau
  // dipaksakan, seluruh soal terbuang dan layar berhenti di "kosong".
  const temaAktif = tema && temaTersedia.includes(tema) ? tema : "";

  // Stopwatch per soal hanya berguna di layar yang MENAMPILKANNYA (panel
  // Review). Harian, Rentetan, Kesalahan, dan Bertahan tidak punya angka waktu,
  // jadi detak 200 ms di sana hanya me-render ulang papan + panel 5×/detik tanpa
  // satu pun piksel yang berubah. Waktu tetap dicatat sebagai 0 pada entri.
  const catatWaktuSoal = catatWaktu
    && !modeKilat && !modeHarian && !modeRentetan && !modeKesalahan && !modeBertahan;

  // Batalkan rangkaian balasan yang sedang berjalan (timer + janji jedanya).
  const batalkanBalasan = useCallback(() => {
    batalBalasan.current?.abort?.();
    batalBalasan.current = null;
  }, []);

  // Penjadwal lanjut otomatis antar soal. Dipakai Rush dan Survival.
  const lanjutTimer = useRef(null);
  const batalkanLanjut = useCallback(() => {
    if (lanjutTimer.current !== null) clearTimeout(lanjutTimer.current);
    lanjutTimer.current = null;
  }, []);

  // Rush/Survival/Streak: sesi berakhir saat waktu habis, nyawa habis, atau salah.
  const sesiBertahapSelesai = useCallback(() => (
    (modeKilat && rushRef.current?.selesai)
    || (modeBertahan && bertahanRef.current?.selesai)
    || (modeRentetan && rentetanRef.current?.selesai)
  ), [modeKilat, modeBertahan, modeRentetan]);

  // Pindah mode ATAU ganti durasi memasang ulang jam dari nol. Kartu 3/5 menit
  // adalah tampilan dari WebCatur; perubahan durasi tidak menyalin state lama.
  useEffect(() => {
    batalkanLanjut();
    setRush(modeKilat ? buatAwalRush(durasiKilat) : null);
  }, [modeKilat, durasiKilat, batalkanLanjut]);

  // Jeda sepanjang luncuran papan, dibaca dari tetapan yang SAMA dengan yang
  // dipakai papan saat memanggil animate(). Abort menyelesaikan janji lebih
  // awal supaya pemanggil tidak menggantung saat soal berganti/unmount.
  const jedaLuncuran = useCallback((pengendali, ms = GESER_ISEPIC.durasi) => new Promise((resolve) => {
    const id = setTimeout(resolve, ms);
    pengendali.signal.addEventListener("abort", () => { clearTimeout(id); resolve(); }, { once: true });
  }), []);

  // Satu pintu pembersihan sesi aktif. Dipakai saat sumber berganti dan saat
  // tidak ada soal yang lolos saringan, supaya keadaan kosong selalu sama:
  // tanpa soal, tanpa progres, tanpa petunjuk, dan TANPA pewaktu yang hidup.
  // Riwayat/daftar/pesan sengaja tidak disentuh di sini — pemanggil yang
  // menentukan (ganti sumber memulai sesi baru; saringan kosong mempertahankan
  // riwayat beserta statistiknya).
  const kosongkanSesi = useCallback(() => {
    batalSolusi.current?.abort?.();
    batalkanBalasan();
    batalkanLanjut();
    setBalasanBerjalan(false);
    setSolusiBerjalan(false);
    setPembukaBerjalan(false);
    setPembukaSelesai(false);
    setSalahSementara(false);
    setPernahSalah(false);
    setSorotSalah(null);
    setSorotBenar(null);
    setLangkahSalah(null);
    setSoal(null);
    setFen("");
    setIndeks(0);
    setLangkahNyata([]);
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    setJalurSelesai(false);
    setDibantu(false);
    setCobaanSalah(null);
    setHarianCadangan(false);
    setAktif(-1);
    terekam.current = 0;
    setWaktu(0);
    setMulai(null);
  }, [batalkanBalasan, batalkanLanjut]);

  const bukaSoal = useCallback((dipilih, entri = null, lanjutan = null) => {
    batalSolusi.current?.abort?.();
    batalkanBalasan();
    batalkanLanjut();
    setBalasanBerjalan(false);
    setSolusiBerjalan(false);
    setPembukaBerjalan(false);
    setPembukaSelesai(false);
    setSalahSementara(false);
    setPernahSalah(false);
    setSorotSalah(null);
    setSorotBenar(null);
    setLangkahSalah(null);
    setSoal(dipilih);
    setIndeks(0);
    setLangkahNyata([]);
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    setPesan("");
    setDibantu(Boolean(entri?.terbantu));
    setCobaanSalah(null);
    // Soal yang dibuka ulang dari riwayat mempertahankan waktu tersimpan;
    // pewaktu hanya hidup untuk soal yang belum ditandai.
    const statusEntri = entri?.status ?? STATUS_SOAL.BELUM;
    terekam.current = entri?.waktu ?? 0;
    setWaktu(terekam.current);
    const adaPembuka = Boolean(dipilih.pembuka);
    setFen(adaPembuka ? dipilih.fen : posisiAwalPemain(dipilih));
    // Mode rating menunda pewaktu sampai pembuka lawan selesai dimainkan.
    setMulai(catatWaktuSoal && statusEntri === STATUS_SOAL.BELUM && !adaPembuka ? Date.now() : null);
    setJalurSelesai(statusEntri === STATUS_SOAL.BENAR);
    // Pulihkan jalur tersimpan hanya setelah seluruh langkah tervalidasi secara
    // legal. terapkanLangkah mengembalikan FEN asal bila langkah tidak sah.
    if (lanjutan && lanjutan.langkahNyata.length) {
      let posisi = dipilih.fen;
      let valid = true;
      for (const langkahLalu of lanjutan.langkahNyata) {
        const berikut = terapkanLangkah(posisi, langkahLalu);
        if (berikut === posisi) { valid = false; break; }
        posisi = berikut;
      }
      if (valid) {
        setFen(posisi);
        setIndeks(lanjutan.indeks);
        setLangkahNyata(lanjutan.langkahNyata);
        setPembukaSelesai(Boolean(dipilih.pembuka));
        return;
      }
    }
    if (!adaPembuka) return;
    const pengendali = new AbortController();
    batalBalasan.current = pengendali;
    setPembukaBerjalan(true);
    setBalasanBerjalan(true);
    jedaLuncuran(pengendali, JEDA_PEMBUKA).then(() => {
      if (pengendali.signal.aborted) return;
      batalBalasan.current = null;
      setPembukaBerjalan(false);
      setPembukaSelesai(true);
      setBalasanBerjalan(false);
      setFen(posisiAwalPemain(dipilih));
      setLangkahNyata([dipilih.pembuka]);
    });
  }, [catatWaktuSoal, batalkanBalasan, batalkanLanjut, jedaLuncuran]);

  const soalBaru = useCallback((kolam = daftar, dasarRating = null) => {
    // Mode Kesalahan tidak pakai kolam puzzle (entri dari riwayat kesalahan di
    // penyimpanan lokal), jadi tidak diblokir oleh kolam kosong.
    if (!kolam.length && !modeKesalahan) return null;
    // Mode Harian: satu soal per hari berdasarkan tanggal kalender.
    // Cari soal yang tanggalnya cocok; jika tidak ada, gunakan indeks deterministik.
    const harianSaatIni = harianRef.current;
    if (modeHarian && harianSaatIni) {
      const pilihan = pilihSoalHarian(kolam, harianSaatIni.tanggal || tanggalHarian);
      if (!pilihan) {
        kosongkanSesi();
        setPesan("kosong");
        return null;
      }
      setHarianCadangan(pilihan.cadangan);
      const entri = buatEntri(pilihan.soal);
      const indeksBaru = riwayatRef.current.length;
      riwayatRef.current = [...riwayatRef.current, entri];
      setRiwayat(riwayatRef.current);
      setAktif(indeksBaru);
      bukaSoal(pilihan.soal, entri);
      return pilihan.soal;
    }
    // Mode Kesalahan: entri pada indeks aktif dibaca melalui ref agar selalu
    // menggunakan state terbaru setelah koreksi, bukan closure lama.
    const kesalahanSaatIniState = kesalahanRef.current;
    if (modeKesalahan && kesalahanSaatIniState) {
      const entri = kesalahanSaatIni(kesalahanSaatIniState);
      const dipilih = rakitSoalKesalahan(entri);
      if (!dipilih) {
        kosongkanSesi();
        setPesan("kosong");
        return null;
      }
      const entriSoal = buatEntri(dipilih);
      const indeksBaru = riwayatRef.current.length;
      riwayatRef.current = [...riwayatRef.current, entriSoal];
      setRiwayat(riwayatRef.current);
      setAktif(indeksBaru);
      bukaSoal(dipilih, entriSoal);
      return dipilih;
    }
    // Riwayat sesi ditambah riwayat permanen mode rating. Bila soal lama ingin
    // disertakan lagi, pemanggil mengosongkan `terpakaiTambahan`.
    const terpakai = [...riwayatRef.current.map((entri) => entri.id), ...terpakaiRef.current];
    let dipilih = null;
    if (modeBertahan && bertahanRef.current) {
      const target = targetRatingBertahan(bertahanRef.current) ?? RATING_AWAL.rating;
      dipilih = pilihSoalTarget(kolam, {
        targetRating: target,
        lebarJendela: JENDELA_DIATAS_TARGET,
        terpakai,
        tema: temaAktif || null,
      });
    } else if (modeRentetan && rentetanRef.current) {
      const target = targetRatingRentetan(rentetanRef.current) ?? RATING_AWAL.rating;
      dipilih = pilihSoalTarget(kolam, {
        targetRating: target,
        lebarJendela: JENDELA_DIATAS_TARGET,
        terpakai,
        tema: temaAktif || null,
      });
    } else if (perluasRating) {
      dipilih = pilihSoalRating(kolam, {
        ratingPemain: ratingPemainRef.current,
        terpakai,
        tema: temaAktif || null,
      });
    } else {
      const [bawah, atas] = progresif && dasarRating !== null
        ? rentangProgresif(dasarRating)
        : [ratingMin, ratingMax];
      dipilih = pilihSoal(kolam, {
        terpakai,
        ratingMin: bawah,
        ratingMax: atas,
        tema: temaAktif || null,
      });
    }
    if (!dipilih) {
      // Tidak ada kandidat: sesi lama wajib dibersihkan seluruhnya. Sebelumnya
      // hanya soal/fen yang dihapus sehingga pewaktu lama terus berjalan dan
      // progres soal lama masih dianggap sesi aktif.
      kosongkanSesi();
      setPesan("kosong");
      return null;
    }
    const entri = buatEntri(dipilih);
    const indeksBaru = riwayatRef.current.length;
    riwayatRef.current = [...riwayatRef.current, entri];
    setRiwayat(riwayatRef.current);
    setAktif(indeksBaru);
    bukaSoal(dipilih, entri);
    return dipilih;
  }, [daftar, progresif, ratingMin, ratingMax, temaAktif, bukaSoal, kosongkanSesi, perluasRating,
    modeHarian, tanggalHarian, modeKesalahan, modeBertahan, modeRentetan]);

  // Muat sumber lalu buka soal pertama. Pergantian sumber memulai sesi baru.
  useEffect(() => {
    let hidup = true;
    setMemuat(true);
    // Sesi sumber lama dibersihkan SEBELUM menunggu unduhan. Kalau soal/FEN
    // lama dibiarkan, papan masih bisa dimainkan selama sumber baru dimuat dan
    // langkahnya tercatat ke soal sumber lama; pewaktu lama juga terus berjalan.
    // Ganti sumber juga memulai riwayat baru, berbeda dari saringan kosong.
    kosongkanSesi();
    setDaftar([]);
    setPesan("");
    setRiwayat([]);
    riwayatRef.current = [];
    const tahunHarian = modeHarian && sumber === "harian"
      ? Number.parseInt(String(tanggalHarian ?? "").slice(0, 4), 10)
      : NaN;
    const unduhan = Number.isFinite(tahunHarian) ? muatSoal(sumber, { tahun: tahunHarian }) : muatSoal(sumber);
    unduhan.then((hasil) => {
      // Respons sumber yang sudah ditinggalkan tidak boleh menimpa sumber aktif.
      if (!hidup) return;
      // Mode Kesalahan: entri diambil dari `puzzleKesalahan` di penyimpanan
      // lokal, bukan dari kolam puzzle. Muat soal dipanggil untuk tetap memicu
      // alur sumber, tetapi hasil kolam tidak dipakai.
      if (modeKesalahan) {
        setMemuat(false);
        const entri = kesalahanSaatIni(kesalahanRef.current);
        const dipilih = rakitSoalKesalahan(entri);
        if (!dipilih) { setPesan("kosong"); return; }
        const entriSoal = buatEntri(dipilih);
        setRiwayat([entriSoal]);
        riwayatRef.current = [entriSoal];
        setAktif(0);
        bukaSoal(dipilih, entriSoal);
        return;
      }
      setDaftar(hasil);
      setMemuat(false);
      if (!hasil.length) { setPesan("gagal"); return; }
      // Mode Harian: satu soal per hari menurut tanggal kalender, bukan soal
      // acak dari rentang rating. Tanpa cabang ini masuk mode Harian langsung
      // menampilkan soal kolam lain dan tanggal di panel tidak terbukti.
      if (modeHarian) {
        const pilihan = pilihSoalHarian(hasil, tanggalHarian);
        if (!pilihan) { setPesan("kosong"); return; }
        // Harian selalu memakai soal tanggal ini. Sesi tersimpan hanya dipakai
        // bila ID-nya cocok dengan soal harian yang sudah ditentukan.
        const tersimpanHarian = pulihkanSesi ? bacaSesiTersimpan(sumber, modeSesi) : null;
        const soalTersimpanHarian = cariSoalTersimpan(hasil, tersimpanHarian);
        const dipilih = soalTersimpanHarian?.id === pilihan.soal.id
          ? soalTersimpanHarian
          : pilihan.soal;
        setHarianCadangan(pilihan.cadangan);
        const hasilHarian = buatAwalHarian(tanggalHarian);
        const entri = { ...buatEntri(dipilih), status: hasilHarian.status };
        harianRef.current = hasilHarian;
        setHarian(hasilHarian);
        setRiwayat([entri]);
        riwayatRef.current = [entri];
        setAktif(0);
        bukaSoal(dipilih, entri, dipilih.id === tersimpanHarian?.soalId ? tersimpanHarian : null);
        return;
      }
      // Tema dinilai terhadap sumber yang baru dimuat, bukan kolam sebelumnya.
      const temaSumber = tema && daftarTema(hasil).includes(tema) ? tema : null;
      // Sesi tersimpan diprioritaskan sebelum pemilihan acak untuk mode per-soal;
      // mode run dari nol (Kilat, Bertahan, Rentetan) selalu memilih sesuai target awal.
      const bolehPulih = pulihkanSesi && !modeKilat && !modeBertahan && !modeRentetan;
      const tersimpan = bolehPulih ? bacaSesiTersimpan(sumber, modeSesi) : null;
      const soalTersimpan = cariSoalTersimpan(hasil, tersimpan);
      let dipilih = soalTersimpan;
      if (!dipilih) {
        if (modeBertahan) {
          const target = targetRatingBertahan(bertahanRef.current) ?? RATING_AWAL.rating;
          dipilih = pilihSoalTarget(hasil, {
            targetRating: target,
            lebarJendela: JENDELA_DIATAS_TARGET,
            tema: temaSumber,
            terpakai: terpakaiRef.current,
          });
        } else if (modeRentetan) {
          const target = targetRatingRentetan(rentetanRef.current) ?? RATING_AWAL.rating;
          dipilih = pilihSoalTarget(hasil, {
            targetRating: target,
            lebarJendela: JENDELA_DIATAS_TARGET,
            tema: temaSumber,
            terpakai: terpakaiRef.current,
          });
        } else if (perluasRating) {
          dipilih = pilihSoalRating(hasil, {
            ratingPemain: ratingPemainRef.current,
            tema: temaSumber,
            terpakai: terpakaiRef.current,
          });
        } else {
          dipilih = pilihSoal(hasil, {
            ratingMin, ratingMax, tema: temaSumber, terpakai: terpakaiRef.current,
          });
        }
      }
      if (!dipilih) { setPesan("kosong"); return; }
      const entri = buatEntri(dipilih);
      setRiwayat([entri]);
      riwayatRef.current = [entri];
      setAktif(0);
      bukaSoal(dipilih, entri, soalTersimpan ? tersimpan : null);
    });
    return () => { hidup = false; batalSolusi.current?.abort?.(); };
    // Saringan sengaja tidak menjadi dependensi: mengubah rating/tema berlaku
    // untuk soal BERIKUTNYA, bukan mengganti soal yang sedang dikerjakan.
    // Mode WAJIB menjadi dependensi: layar Teka-Teki tetap terpasang saat pemain
    // kembali ke beranda Papan, dan mode Rentetan/Harian/Kesalahan tidak
    // mengganti `sumber` — tanpa ini sesi lama tetap tampil berlabel mode baru.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sumber, kunciMuat, modeBertahan, modeHarian, modeKesalahan, modeRentetan, modeRating, tanggalHarian, modeSesi]);

  // Rangkaian balasan & pemutaran solusi tidak boleh hidup melewati umur komponen.
  useEffect(() => () => {
    batalkanBalasan();
    batalSolusi.current?.abort?.();
  }, [batalkanBalasan]);

  const status = riwayat[aktif]?.status ?? STATUS_SOAL.BELUM;
  // Papan boleh dimainkan selama jalur belum selesai dan soal belum benar —
  // soal yang sudah ditandai salah tetap bisa dilanjutkan (paritas En Croissant).
  // Tanpa soal aktif tidak ada sesi yang "belum selesai": keadaan kosong tidak
  // boleh menghidupkan pewaktu maupun menyatakan sesi lama masih berjalan.
  const belumSelesai = !!soal && !jalurSelesai && status !== STATUS_SOAL.BENAR
    && !(modeKilat && rush?.selesai)
    && !(modeBertahan && bertahan?.selesai)
    && !(modeRentetan && rentetan?.selesai)
    && !(modeHarian && harian?.selesai)
    && !(modeKesalahan && kesalahan?.selesai);

  // Nyalakan/matikan pencatatan di tengah soal. Mematikan membekukan waktu yang
  // sudah terkumpul; menyalakan melanjutkan dari angka itu. Tanpa ini, mematikan
  // lalu menyalakan menghitung seluruh jeda (Date.now() - mulai lama), dan soal
  // yang dibuka saat pencatatan mati tidak pernah mulai menghitung saat dinyalakan.
  useEffect(() => {
    const berjalan = mulaiRef.current;
    if (!catatWaktuSoal) {
      if (berjalan !== null) {
        terekam.current += Date.now() - berjalan;
        setWaktu(terekam.current);
        setMulai(null);
      }
      return;
    }
    // Hanya untuk soal yang benar-benar sudah terbuka, bukan selama memuat.
    if (berjalan === null && soal && belumSelesai && !pembukaBerjalan
      && status === STATUS_SOAL.BELUM) setMulai(Date.now());
  }, [catatWaktuSoal, belumSelesai, status, soal, pembukaBerjalan]);

  // Pewaktu tampilan: hanya berjalan saat soal belum selesai dan waktu dicatat.
  useEffect(() => {
    if (!catatWaktuSoal || !belumSelesai || mulai === null) return undefined;
    const id = setInterval(() => setWaktu(terekam.current + (Date.now() - mulai)), 200);
    return () => clearInterval(id);
  }, [catatWaktuSoal, belumSelesai, mulai]);

  // Simpan sesi berjalan supaya soal yang sedang dikerjakan tidak hilang saat
  // tab ditutup/dibuka ulang. Status ikut disimpan: soal yang sudah dijawab
  // tidak boleh muncul lagi sebagai sesi berjalan.
  useEffect(() => {
    if (!pulihkanSesi || !soal || !sumber) return;
    tulisSesiTersimpan({ sumber, mode: modeSesi, soalId: soal.id, indeks, langkahNyata, status });
  }, [pulihkanSesi, sumber, modeSesi, soal, indeks, langkahNyata, status]);

  // Jam Kilat: SATU deadline untuk seluruh sesi, dihitung ulang dari
  // `Date.now()` pada setiap tick. Ganti soal / jeda animasi / pencatatan waktu
  // per soal tidak pernah mengulang hitungan. Ini alur `PuzzleRush.tsx`,
  // bukan stopwatch 200 ms di atas yang memang milik latihan biasa.
  const rushBerakhirPada = rush?.berakhirPada;
  const rushSelesai = Boolean(rush?.selesai);
  useEffect(() => {
    if (!modeKilat || rushSelesai || !rushBerakhirPada) return undefined;
    const tick = () => {
      const saatIni = rushRef.current;
      if (!saatIni || saatIni.selesai || !saatIni.berakhirPada) return;
      const sisa = Math.max(0, Math.ceil((saatIni.berakhirPada - Date.now()) / 1000));
      if (sisa <= 0) {
        // `simpanRekor` merekam skor sesi ini TANPA menurunkan rekor lama, dan
        // mengembalikan `terbaik` terbaru untuk layar selesai.
        const akhir = simpanRekor(akhiriRush(saatIni, "waktu"));
        batalkanLanjut();
        rushRef.current = akhir;
        setRush(akhir);
        return;
      }
      if (sisa !== saatIni.sisaDetik) {
        setRush((lama) => (lama && !lama.selesai ? { ...lama, sisaDetik: sisa } : lama));
      }
    };
    tick();
    const id = setInterval(tick, TICK_KILAT);
    return () => clearInterval(id);
  }, [modeKilat, rushBerakhirPada, rushSelesai, batalkanLanjut]);

  // Rangkaian lanjut otomatis tidak boleh hidup melewati umur komponen.
  useEffect(() => () => batalkanLanjut(), [batalkanLanjut]);

  const tandai = useCallback((status) => {
    const dipakai = terekam.current + (mulai !== null ? Date.now() - mulai : 0);
    terekam.current = dipakai;
    setWaktu(dipakai);
    setMulai(null);
    const riwayatBaru = riwayatRef.current.map((entri, i) => (
      i === aktif ? { ...entri, status, waktu: dipakai, tema: soal?.tema ?? [] } : entri
    ));
    riwayatRef.current = riwayatBaru;
    setRiwayat(riwayatBaru);
    // Mode Kilat: salah = satu pukulan, benar = satu poin. State dihitung dari
    // cermin ref supaya efek samping (simpan terbaik saat sesi berakhir) tidak
    // bergantung pada updater React yang bisa dijalankan dua kali.
    if (modeKilat && rushRef.current && !rushRef.current.selesai) {
      const saatIni = rushRef.current;
      const berikut = status === STATUS_SOAL.SALAH
        ? catatSalah(saatIni)
        : status === STATUS_SOAL.BENAR
          ? catatBenar(saatIni)
          : saatIni;
      if (berikut !== saatIni) {
        if (berikut.selesai) {
          batalkanLanjut();
          const disimpan = simpanRekor(berikut);
          rushRef.current = disimpan;
          setRush(disimpan);
        } else {
          rushRef.current = berikut;
          setRush(berikut);
        }
      }
    }
    // Mode Bertahan: benar = naik target rating, salah = habiskan 1 nyawa;
    // nyawa ketiga mengakhiri sesi dan menyimpan rekor.
    if (modeBertahan && bertahanRef.current && !bertahanRef.current.selesai) {
      const saatIni = bertahanRef.current;
      const berikut = status === STATUS_SOAL.SALAH
        ? catatSalahBertahan(saatIni)
        : status === STATUS_SOAL.BENAR
          ? catatBenarBertahan(saatIni)
          : saatIni;
      if (berikut !== saatIni) {
        if (berikut.selesai) {
          batalkanLanjut();
          const disimpan = simpanRekorBertahan(berikut);
          bertahanRef.current = disimpan;
          setBertahan(disimpan);
        } else {
          bertahanRef.current = berikut;
          setBertahan(berikut);
        }
      }
    }
    // Mode Rentetan: benar = naik target rating +30 + simpan rekor, salah = game over.
    if (modeRentetan && rentetanRef.current && !rentetanRef.current.selesai) {
      const saatIni = rentetanRef.current;
      const berikut = status === STATUS_SOAL.SALAH
        ? catatSalahRentetan(saatIni)
        : status === STATUS_SOAL.BENAR
          ? catatBenarRentetan(saatIni)
          : saatIni;
      if (berikut !== saatIni) {
        if (berikut.selesai) batalkanLanjut();
        rentetanRef.current = berikut;
        setRentetan(berikut);
      }
    }
    // Mode Harian: benar = skor 1 + selesai, salah = selesai (skor 0).
    if (modeHarian && harianRef.current && !harianRef.current.selesai) {
      const saatIni = harianRef.current;
      const berikut = status === STATUS_SOAL.SALAH
        ? catatSalahHarian(saatIni)
        : status === STATUS_SOAL.BENAR
          ? catatBenarHarian(saatIni)
          : saatIni;
      if (berikut !== saatIni) {
        harianRef.current = berikut;
        setHarian(berikut);
      }
    }
    // Mode Kesalahan: benar = skor + 1 + rekor + indeks maju, salah = game over.
    if (modeKesalahan && kesalahanRef.current && !kesalahanRef.current.selesai) {
      const saatIni = kesalahanRef.current;
      const berikut = status === STATUS_SOAL.SALAH
        ? catatSalahKesalahan(saatIni)
        : status === STATUS_SOAL.BENAR
          ? catatBenarKesalahan(saatIni)
          : saatIni;
      if (berikut !== saatIni) {
        kesalahanRef.current = berikut;
        setKesalahan(berikut);
      }
    }
    onTandai?.(status, dipakai);
  }, [aktif, mulai, soal, modeKilat, batalkanLanjut, modeBertahan, modeRentetan, modeHarian, modeKesalahan, onTandai]);

  /**
   * Dipanggil papan saat pemain melepas bidak/klik tujuan: ({from,to,promotion}).
   *
   * Langkah pemain dinilai seperti biasa, tetapi balasan lawan diterbitkan
   * sebagai perubahan FEN TERSENDIRI setelah luncuran bidak pemain selesai.
   *
   * Mengapa: papan menyimpulkan luncuran dari perbedaan FEN, dan
   * `geseranDariFen` menolak perubahan yang menggerakkan dua warna sekaligus
   * (pengaman itu benar — satu langkah catur hanya memindahkan satu warna).
   * Menerapkan pemain + balasan dalam satu `setFen` karena itu menghasilkan
   * daftar luncuran kosong dan kedua bidak "teleport". Pemeriksa dua warna
   * TIDAK dilonggarkan; urutan penerbitan FEN yang dipisah di sini.
   *
   * Jeda dibaca dari `GESER_ISEPIC.durasi` — tetapan yang sama dipakai
   * `animate()` papan — jadi bukan angka arbitrer dan tidak bisa melenceng
   * dari durasi luncuran sebenarnya.
   */
  const mainkan = useCallback(async (langkah) => {
    // `batalBalasan.current` dipasang sinkron sebelum jeda pertama, jadi dua
    // klik cepat tidak bisa lolos bersamaan menunggu state React ter-commit.
    if (!soal || !belumSelesai || pembukaBerjalan || solusiBerjalan
      || balasanBerjalan || batalBalasan.current) return;
    const hasil = nilaiLangkah({ fen, langkahSoal: soal.langkah, indeks, pemain: langkah });
    if (!hasil.sah) return;
    if (!hasil.benar) {
      // Hanya tanda pertama yang menghentikan pewaktu dan mencatat waktu.
      if (status === STATUS_SOAL.BELUM) tandai(STATUS_SOAL.SALAH);
      setPesan("salah");
      // Momen kegagalan direkam dari posisi & langkah yang SAH: `fen` belum
      // berubah di cabang ini, dan `hasil.uci`/`hasil.diharapkan` berasal dari
      // penilai. Mode Kesalahan memakainya sebagai soal "cari langkah terbaik".
      setCobaanSalah({ fen, salah: hasil.uci, benar: hasil.diharapkan ?? null });
      // Harian, Kesalahan, dan Rentetan berakhir pada kesalahan pertama; tidak
      // ada posisi yang perlu ditampilkan kembali sebelum soal ditutup.
      if (modeHarian || modeKesalahan || modeRentetan) return;
      if (modeKilat || modeBertahan) {
        // Mode nyawa: bidak salah tampil merah 450 ms, soal dinyatakan gagal,
        // lalu soal berikutnya dibuka setelah 500 ms. TIDAK ada snapback.
        const pengendali = new AbortController();
        batalBalasan.current = pengendali;
        setBalasanBerjalan(true);
        setSalahSementara(true);
        setSorotSalah({ from: null, to: langkah.to });
        setFen(hasil.fenBaru);
        await jedaLuncuran(pengendali, JEDA_SALAH_KILAT);
        if (pengendali.signal.aborted) return;
        setSorotSalah(null);
        setSalahSementara(false);
        batalBalasan.current = null;
        setBalasanBerjalan(false);
        setJalurSelesai(true);
        if (!sesiBertahapSelesai()) {
          batalkanLanjut();
          lanjutTimer.current = setTimeout(() => {
            lanjutTimer.current = null;
            if (!sesiBertahapSelesai()) soalBaru(daftar, soal.rating);
          }, JEDA_LANJUT_SALAH);
        }
        return;
      }
      // Soal Rating dan latihan biasa: bidak salah tetap terlihat sejenak di
      // petak tujuan, merah, lalu FEN aslinya dipulihkan supaya pemain bisa
      // mencoba lagi. `pernahSalah` menyimpan failed=true untuk penilaian
      // akhir Rating; latihan biasa cukup menyimpan status `salah` seperti
      // sebelumnya. Selama jeda, papan terkunci lewat `balasanBerjalan`.
      if (modeRating) setPernahSalah(true);
      // Papan memakai asal-tujuan eksplisit ini untuk meluncur ke petak tujuan
      // lalu kembali; tanpa langkah ini latihan biasa (tanpa jejak) tidak punya
      // asal luncuran dan bidak hanya berpindah tanpa animasi.
      setLangkahSalah({ from: langkah.from, to: langkah.to });
      const pengendali = new AbortController();
      batalBalasan.current = pengendali;
      setBalasanBerjalan(true);
      setSalahSementara(true);
      setSorotSalah({ from: null, to: langkah.to });
      setFen(hasil.fenBaru);
      await jedaLuncuran(pengendali, JEDA_SALAH);
      if (pengendali.signal.aborted) return;
      setFen(fen);
      setSorotSalah(null);
      setSalahSementara(false);
      batalBalasan.current = null;
      setBalasanBerjalan(false);
      return;
    }
    // Langkah sah yang dimainkan menggantikan asal luncuran milik langkah salah
    // sebelumnya; tanpa ini papan bisa meluncur dari petak yang sudah basi.
    setLangkahSalah(null);
    const langkahPemain = { from: langkah.from, to: langkah.to, promotion: langkah.promotion };
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    if (modeRating) setSorotBenar({ from: null, to: langkah.to });
    // Status/waktu dicatat pada SAAT langkah pemain dimainkan, bukan setelah
    // animasi: durasi luncuran tidak boleh ikut terhitung sebagai waktu berpikir.
    const tandaiSelesai = () => {
      if (!hasil.selesai) { setPesan("benar"); return; }
      setJalurSelesai(true);
      if (modeRating) {
        // Rated puzzles: jalur tuntas selalu menampilkan "Selesai!", tetapi
        // `pernahSalah` menjaga rating tetap menilai hasil sebagai gagal.
        tandai(STATUS_SOAL.BENAR);
      } else if (status === STATUS_SOAL.BELUM) {
        tandai(STATUS_SOAL.BENAR);
      }
      setPesan("selesai");
    };
    // Kilat selalu lanjut otomatis (250 ms), terlepas dari sakelar lompatCepat
    // latihan biasa. Mode Rating dan Kesalahan tetap punya alur sendiri.
    // Harian DILARANG lanjut otomatis: satu soal per hari, jadi sesudah dijawab
    // papan harus berhenti di tombol "Main lagi". Tanpa pengecualian ini sesi
    // membuka ulang soal hari yang sama, menambah entri riwayat duplikat, dan
    // papan tetap terkunci karena `harian.selesai` sudah true.
    const lompat = hasil.selesai
      && (modeKilat || modeBertahan || modeRentetan || lompatCepat)
      && !modeKesalahan && !modeRating && !modeHarian;

    if (!hasil.balasan) {
      setFen(hasil.fenBaru);
      setIndeks(indeks + 1);
      setLangkahNyata((lama) => [...lama, langkahPemain]);
      tandaiSelesai();
      // Soal Rating sengaja TIDAK auto-next: pemain memilih sendiri kapan
      // lanjut lewat tombol Next/Retry/Analyze (paritas PuzzleRated.tsx).
      if (lompat) {
        if (modeKilat || modeBertahan || modeRentetan) {
          const pengendali = new AbortController();
          batalBalasan.current = pengendali;
          setBalasanBerjalan(true);
          await jedaLuncuran(pengendali, JEDA_LANJUT_BENAR);
          if (pengendali.signal.aborted) return;
          batalBalasan.current = null;
          setBalasanBerjalan(false);
          if (sesiBertahapSelesai()) return;
        }
        soalBaru(daftar, soal.rating);
      }
      return;
    }

    const posisiAkhir = terapkanLangkah(hasil.fenBaru, hasil.balasan);
    const pengendali = new AbortController();
    batalBalasan.current = pengendali;
    setBalasanBerjalan(true);
    // 1) Penerbitan langkah pemain saja → papan meluncurkan bidak pemain.
    setFen(hasil.fenBaru);
    setIndeks(indeks + 1);
    setLangkahNyata((lama) => [...lama, langkahPemain]);
    tandaiSelesai();

    await jedaLuncuran(pengendali, modeRating ? JEDA_BALASAN_RATING : durasiGeserAktif());
    if (pengendali.signal.aborted) return; // soal berganti/dibatalkan: jangan terapkan balasan
    // 2) Balasan lawan sebagai FEN tersendiri → luncuran kedua, bukan lompatan gabungan.
    setFen(posisiAkhir);
    setIndeks(indeks + 2);
    setLangkahNyata((lama) => [...lama, hasil.balasan]);
    if (modeRating) setSorotBenar(null);

    if (lompat) {
      // Luncuran balasan dibiarkan selesai dulu; kalau soal berikutnya langsung
      // dibuka, FEN-nya menimpa posisi ini dan balasan tidak pernah terlihat.
      // Kilat/Bertahan/Rentetan menunggu 250 ms setelahnya, mode lain satu luncuran.
      await jedaLuncuran(
        pengendali,
        (modeKilat || modeBertahan || modeRentetan) ? JEDA_LANJUT_BENAR : durasiGeserAktif(),
      );
      if (pengendali.signal.aborted) return;
      batalBalasan.current = null;
      setBalasanBerjalan(false);
      if (sesiBertahapSelesai()) return;
      soalBaru(daftar, soal.rating);
      return;
    }
    batalBalasan.current = null;
    setBalasanBerjalan(false);
  }, [soal, belumSelesai, pembukaBerjalan, solusiBerjalan, balasanBerjalan, fen, indeks, status,
    tandai, modeRating, modeKilat, modeBertahan, modeRentetan, modeHarian, modeKesalahan,
    lompatCepat, soalBaru, daftar, jedaLuncuran, batalkanLanjut, sesiBertahapSelesai]);

  const ambilPetunjuk = useCallback(() => {
    // Selama balasan lawan meluncur, indeks sudah maju ke langkah lawan;
    // petunjuk saat itu akan menunjuk langkah yang bukan milik pemain.
    if (!soal || !belumSelesai || solusiBerjalan || balasanBerjalan) return;
    const diharapkan = langkahDiharapkan(soal.langkah, indeks);
    setPetunjuk((lama) => petunjukBerikutnya(lama.tingkat, diharapkan));
    // Memakai petunjuk berarti soal tidak lagi dihitung benar, dan (untuk mode
    // rating) tidak boleh dihitung sebagai hasil yang menggerakkan rating.
    // Penanda hanya dipasang bila belum ada hasil: kalau pemain sudah salah
    // lebih dulu, hasil itulah yang dicatat — petunjuk berikutnya tidak
    // mengubah cerita yang ditampilkan panel.
    const belum = status === STATUS_SOAL.BELUM;
    setPernahSalah(true);
    if (belum) {
      setDibantu(true);
      tandai(STATUS_SOAL.SALAH);
    }
    setPesan("salah");
  }, [soal, belumSelesai, solusiBerjalan, balasanBerjalan, indeks, status, tandai]);

  const lihatSolusi = useCallback(async () => {
    if (!soal || solusiBerjalan || balasanBerjalan
      || (modeKilat && rushRef.current?.selesai)
      || (modeBertahan && bertahanRef.current?.selesai)
      || (modeRentetan && rentetanRef.current?.selesai)
      || (modeHarian && harianRef.current?.selesai)
      || (modeKesalahan && kesalahanRef.current?.selesai)) return;
    const belum = status === STATUS_SOAL.BELUM;
    setPernahSalah(true);
    // Memakai solusi selalu menandai soal terbantu, termasuk setelah salah,
    // supaya panel tidak kembali menampilkan "Giliran Anda".
    if (modeRating) setDibantu(true);
    else if (belum) setDibantu(true);
    if (belum) tandai(STATUS_SOAL.SALAH);
    setJalurSelesai(true);
    const pengendali = new AbortController();
    batalSolusi.current = pengendali;
    setSolusiBerjalan(true);
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    // Asal luncuran langkah salah yang lama tidak boleh terbawa ke pemutaran
    // solusi: sorotan/papan sekarang milik jalur solusi, bukan percobaan gagal.
    setLangkahSalah(null);
    // Sumber rating (termasuk Rentetan/Kilat/Bertahan) berangkat dari FEN sebelum
    // pembuka lawan. Jalur solusi wajib menyertakan pembuka supaya jejak/PGN sejajar.
    const pembuka = soal.pembuka ? [soal.pembuka] : [];
    if (pembuka.length) setPembukaSelesai(true);
    let posisi = posisiAwalPemain(soal);
    setFen(posisi);
    setIndeks(pembuka.length);
    setLangkahNyata(pembuka);
    for (let i = 0; i < soal.langkah.length; i++) {
      if (pengendali.signal.aborted) break;
      posisi = terapkanLangkah(posisi, soal.langkah[i]);
      setFen(posisi);
      setIndeks(pembuka.length + i + 1);
      setLangkahNyata([...pembuka, ...soal.langkah.slice(0, i + 1)]);
      await jedaLuncuran(pengendali, JEDA_SOLUSI);
    }
    if (!pengendali.signal.aborted) {
      batalSolusi.current = null;
      setSolusiBerjalan(false);
      setPesan("solusi");
      // Solusi = gagal dalam mode bertahap. Setelah replay selesai, lanjut
      // otomatis dengan jeda yang sama seperti jawaban salah.
      if ((modeKilat || modeBertahan) && !sesiBertahapSelesai()) {
        batalkanLanjut();
        lanjutTimer.current = setTimeout(() => {
          lanjutTimer.current = null;
          if (!sesiBertahapSelesai()) soalBaru(daftar, soal.rating);
        }, JEDA_LANJUT_SALAH);
      }
    }
  }, [soal, solusiBerjalan, balasanBerjalan, status, tandai, modeRating, modeKilat, modeBertahan,
    modeRentetan, modeHarian, modeKesalahan, batalkanLanjut, soalBaru, daftar, sesiBertahapSelesai, jedaLuncuran]);

  /**
   * Mode Kilat: lewati soal yang tidak bisa dijawab tanpa menampilkan solusi.
   * Skip dihitung satu pukulan (sama seperti jawaban salah) agar tidak bisa
   * dipakai berulang untuk berburu soal mudah. Pukulan ketiga tetap mengakhiri
   * sesi, jadi soal baru hanya dibuka bila sesi masih berjalan.
   */
  const lewatiSoal = useCallback(() => {
    if (!modeKilat || !soal || !belumSelesai || memuat
      || pembukaBerjalan || solusiBerjalan || balasanBerjalan) return;
    const berakhir = sisaPukulan(rushRef.current) <= 1;
    batalkanLanjut();
    setJalurSelesai(true);
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    // `tandai(SALAH)` menambah pukulan sekaligus menutup waktu soal ini;
    // panel lalu menampilkan soal berikutnya, bukan solusi soal yang dilewati.
    tandai(STATUS_SOAL.SALAH);
    if (!berakhir) soalBaru(daftar, soal.rating);
  }, [modeKilat, soal, belumSelesai, memuat, pembukaBerjalan, solusiBerjalan,
    balasanBerjalan, batalkanLanjut, tandai, soalBaru, daftar]);

  const bersihkanSesi = useCallback(() => {
    // Pemain meminta sesi baru: sesi tersimpan ikut dilupakan.
    hapusSesiTersimpan();
    batalSolusi.current?.abort?.();
    // `soalBaru` kembali lebih awal bila kolam kosong, jadi rangkaian balasan
    // dibatalkan di sini juga — bukan hanya lewat bukaSoal/kosongkanSesi.
    batalkanBalasan();
    setBalasanBerjalan(false);
    setRiwayat([]);
    riwayatRef.current = [];
    setAktif(-1);
    soalBaru(daftar, null);
  }, [daftar, soalBaru, batalkanBalasan]);

  const pilihRiwayat = useCallback((i) => {
    const entri = riwayat[i];
    if (!entri) return;
    const ditemukan = daftar.find((item) => item.id === entri.id);
    if (!ditemukan) return;
    setAktif(i);
    bukaSoal(ditemukan, entri);
  }, [riwayat, daftar, bukaSoal]);

  // Ulangi soal aktif sebagai percobaan baru: entri dicatat ulang belum dikerjakan
  // (waktu nol), papan kembali ke posisi awal pemain dan terbuka untuk dimainkan.
  const ulangSoal = useCallback(() => {
    if (!soal) return;
    batalSolusi.current?.abort?.();
    if (modeKesalahan && status === STATUS_SOAL.BENAR && kesalahanRef.current && !kesalahanRef.current.selesai) {
      const mundur = mundurkanBenarKesalahan(kesalahanRef.current);
      kesalahanRef.current = mundur;
      setKesalahan(mundur);
    }
    const entri = buatEntri(soal);
    const riwayatBaru = riwayatRef.current.map((e, i) => (i === aktif ? entri : e));
    riwayatRef.current = riwayatBaru;
    setRiwayat(riwayatBaru);
    bukaSoal(soal, entri);
  }, [soal, aktif, bukaSoal, modeKesalahan, status]);

  // Mulai ulang Rush: reset strikes/skor DAN jam, simpan terbaik, lalu buka
  // soal baru. `batalkanLanjut` mencegah soal lama menyusul setelah restart.
  const mulaiUlangRush = useCallback(() => {
    if (!modeKilat || !rushRef.current) return;
    batalkanLanjut();
    const baru = resetRush(rushRef.current);
    rushRef.current = baru;
    setRush(baru);
    bersihkanSesi();
  }, [modeKilat, bersihkanSesi, batalkanLanjut]);

  // Mulai ulang Bertahan: reset skor/nyawa/target, simpan terbaik, bersihkan sesi.
  const mulaiUlangBertahan = useCallback(() => {
    if (!modeBertahan || !bertahanRef.current) return;
    batalkanLanjut();
    const baru = resetBertahan(bertahanRef.current);
    bertahanRef.current = baru;
    setBertahan(baru);
    bersihkanSesi();
  }, [modeBertahan, bersihkanSesi, batalkanLanjut]);

  // Mulai ulang Rentetan: reset skor/target, simpan terbaik, bersihkan sesi.
  const mulaiUlangRentetan = useCallback(() => {
    if (!modeRentetan || !rentetanRef.current) return;
    batalkanLanjut();
    const baru = resetRentetan(rentetanRef.current, ratingPemainRef.current);
    rentetanRef.current = baru;
    setRentetan(baru);
    bersihkanSesi();
  }, [modeRentetan, bersihkanSesi, batalkanLanjut]);

  // Mulai ulang Harian: reset untuk tanggal baru, simpan terbaik, bersihkan sesi.
  const mulaiUlangHarian = useCallback((tanggalBaru) => {
    if (!modeHarian || !harianRef.current) return;
    const baru = resetHarian(harianRef.current, tanggalBaru);
    harianRef.current = baru;
    setHarian(baru);
    bersihkanSesi();
  }, [modeHarian, bersihkanSesi]);

  // Mulai ulang Kesalahan: reset skor/selesai/indeks, simpan terbaik, muat ulang
  // entri pertama langsung lewat cermin ref agar tidak pernah membaca state basi.
  const mulaiUlangKesalahan = useCallback(() => {
    if (!modeKesalahan || !kesalahanRef.current) return;
    const baru = resetKesalahan(kesalahanRef.current);
    kesalahanRef.current = baru;
    setKesalahan(baru);
    kosongkanSesi();
    const entri = kesalahanSaatIni(baru);
    const dipilih = rakitSoalKesalahan(entri);
    if (!dipilih) {
      setPesan("kosong");
      return;
    }
    const entriSoal = buatEntri(dipilih);
    setRiwayat([entriSoal]);
    riwayatRef.current = [entriSoal];
    setAktif(0);
    bukaSoal(dipilih, entriSoal);
  }, [modeKesalahan, kosongkanSesi, bukaSoal]);

  return {
    memuat, soal, fen, indeks, langkahNyata, riwayat, aktif, pesan, petunjuk, waktu, solusiBerjalan,
    // Rangkaian balasan otomatis masih meluncur → papan dikunci sebentar.
    balasanBerjalan,
    // Sorotan sementara dan keadaan pembuka lawan dipakai papan/panel rating.
    sorotSalah, sorotBenar, pembukaBerjalan, pembukaSelesai, salahSementara, langkahSalah,
    pernahSalah,
    temaTersedia,
    statistik: hitungStatistik(riwayat),
    status, belumSelesai, dibantu, cobaanSalah,
    mainkan, ambilPetunjuk, lihatSolusi, soalBaru: () => soalBaru(daftar, soal?.rating ?? null),
    bersihkanSesi, pilihRiwayat, ulangSoal,
    // Mode Kilat: hanya ada bila modeKilat = true.
    rush: modeKilat ? rush : null,
    // Tombol lewati soal tersedia hanya di Kilat (di luar Kilat tidak ada
    // batas waktu, jadi pemain cukup mencoba langkah lain).
    lewatiSoal: modeKilat ? lewatiSoal : null,
    sisaPukulan: modeKilat ? sisaPukulan(rush) : null,
    sisaDetikKilat: modeKilat ? rush?.sisaDetik ?? 0 : null,
    sebabSelesaiKilat: modeKilat ? rush?.sebabSelesai ?? null : null,
    mulaiUlangRush: modeKilat ? mulaiUlangRush : null,
    // Mode Bertahan: hanya ada bila modeBertahan = true.
    bertahan: modeBertahan ? bertahan : null,
    targetRating: modeBertahan ? targetRatingBertahan(bertahan) : null,
    mulaiUlangBertahan: modeBertahan ? mulaiUlangBertahan : null,
    // Mode Rentetan: hanya ada bila modeRentetan = true.
    rentetan: modeRentetan ? rentetan : null,
    targetRatingRentetan: modeRentetan ? targetRatingRentetan(rentetan) : null,
    mulaiUlangRentetan: modeRentetan ? mulaiUlangRentetan : null,
    // Mode Harian: hanya ada bila modeHarian = true.
    harian: modeHarian ? harian : null,
    // Benar bila soal harian yang tampil adalah pilihan cadangan (tanggal hari
    // ini tidak ada di snapshot tahun berjalan).
    harianCadangan: modeHarian ? harianCadangan : null,
    targetRatingHarian: modeHarian ? targetRatingHarianState(harian) : null,
    mulaiUlangHarian: modeHarian ? mulaiUlangHarian : null,
    // Mode Kesalahan: hanya ada bila modeKesalahan = true.
    kesalahan: modeKesalahan ? kesalahan : null,
    mulaiUlangKesalahan: modeKesalahan ? mulaiUlangKesalahan : null,
  };
}
