/**
 * Hook sesi teka-teki — mengorkestrasi daur hidup soal, validasi/animasi
 * langkah dan balasan lawan, petunjuk bertingkat, pemutaran solusi, riwayat
 * sesi, dan penyimpanan sesi aktif di atas `src/modul/tekaTeki`.
 * Pewaktu per-soal dipisahkan ke `usePewaktuSoal.js` dan manajemen state kelima
 * mode latihan khusus (`Kilat`, `Bertahan`, `Rentetan`, `Harian`, `Kesalahan`)
 * dipisahkan ke `useStateModeTekaTeki.js`.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buatEntri,
  daftarTema,
  hitungStatistik,
  langkahDiharapkan,
  muatSoal,
  nilaiLangkah,
  petunjukBerikutnya,
  posisiAwalPemain,
  STATUS_SOAL,
  terapkanLangkah,
} from "../../../modul/tekaTeki/index.js";
import * as modulAnimasiBidak from "../../../modul/papan/index.js";
import { DURASI_BAWAAN } from "../kilat/modeKilat.js";
import {
  bacaSesiTersimpan,
  cariSoalTersimpan,
  hapusSesiTersimpan,
  tulisSesiTersimpan,
} from "./sesiTersimpan.js";
import usePewaktuSoal from "./usePewaktuSoal.js";
import useStateModeTekaTeki, { rakitSoalKesalahan } from "./useStateModeTekaTeki.js";

const { GESER_ISEPIC } = modulAnimasiBidak;
const durasiGeserAktif = () => (typeof modulAnimasiBidak.durasiGeser === "function"
  ? modulAnimasiBidak.durasiGeser()
  : GESER_ISEPIC.durasi);

const JEDA_SOLUSI = 450;
const JEDA_PEMBUKA = 550;
const JEDA_BALASAN = 500;
const JEDA_BALASAN_RATING = 580;
const JEDA_SALAH = 650;
const JEDA_SALAH_KILAT = 450;
const JEDA_LANJUT_BENAR = 250;
const JEDA_LANJUT_SALAH = 500;
export default function useSesiTekaTeki({
  sumber = "skakmat",
  ratingMin = 1000,
  ratingMax = 1500,
  tema = "",
  progresif = false,
  lompatCepat = true,
  catatWaktu = true,
  durasiKilat = DURASI_BAWAAN,
  modeKilat = false,
  modeBertahan = false,
  modeRentetan = false,
  modeHarian = false,
  modeKesalahan = false,
  modeRating = false,
  tanggalHarian = "",
  modeSesi = "review",
  ratingPemain = 0,
  onTandai, onLangkahPemain,
  onLangkahOtomatis,
  terpakaiTambahan = [],
  kunciMuat = 0,
  perluasRating = false,
  pulihkanSesi = false,
} = {}) {
  const bolehSimpanPulih = Boolean(
    pulihkanSesi && !modeKilat && !modeBertahan && !modeRentetan && !modeKesalahan,
  );
  const tanggalKonteks = modeHarian ? tanggalHarian : "";
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [soal, setSoal] = useState(null);
  const [pemilikSoal, setPemilikSoal] = useState(null);
  const [fen, setFen] = useState("");
  const [indeks, setIndeks] = useState(0);
  const [langkahNyata, setLangkahNyata] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [aktif, setAktif] = useState(-1);
  const [pesan, setPesan] = useState("");
  const [petunjuk, setPetunjuk] = useState({ tingkat: "kosong", petak: null, panah: null });
  const [solusiBerjalan, setSolusiBerjalan] = useState(false);
  const [balasanBerjalan, setBalasanBerjalan] = useState(false);
  const [sorotSalah, setSorotSalah] = useState(null);
  const [sorotBenar, setSorotBenar] = useState(null);
  const [langkahSalah, setLangkahSalah] = useState(null);
  const [pembukaBerjalan, setPembukaBerjalan] = useState(false);
  const [pembukaSelesai, setPembukaSelesai] = useState(false);
  const [salahSementara, setSalahSementara] = useState(false);
  const [pernahSalah, setPernahSalah] = useState(false);
  const [jalurSelesai, setJalurSelesai] = useState(false);
  const [dibantu, setDibantu] = useState(false);
  const [cobaanSalah, setCobaanSalah] = useState(null);

  const batalBalasan = useRef(null);
  const batalSolusi = useRef(null);
  const lanjutTimer = useRef(null);
  const siklusMuatRef = useRef(0);
  const siklusSiapRef = useRef(0);
  const pemilikSoalRef = useRef(null);
  const riwayatRef = useRef([]);
  riwayatRef.current = riwayat;
  const terpakaiRef = useRef(terpakaiTambahan);
  terpakaiRef.current = terpakaiTambahan;

  const batalkanBalasan = useCallback(() => {
    batalBalasan.current?.abort?.();
    batalBalasan.current = null;
  }, []);

  const batalkanLanjut = useCallback(() => {
    if (lanjutTimer.current !== null) clearTimeout(lanjutTimer.current);
    lanjutTimer.current = null;
  }, []);

  const mode = useStateModeTekaTeki({
    durasiKilat,
    modeKilat,
    modeBertahan,
    modeRentetan,
    modeHarian,
    modeKesalahan,
    tanggalHarian,
    ratingPemain,
    perluasRating,
    progresif,
    ratingMin,
    ratingMax,
    batalkanLanjut,
  });

  const {
    rush,
    rushRef,
    setRush,
    bertahan,
    bertahanRef,
    setBertahan,
    rentetan,
    rentetanRef,
    setRentetan,
    harian,
    harianRef,
    setHarian,
    harianCadangan,
    setHarianCadangan,
    kesalahan,
    kesalahanRef,
    setKesalahan,
    ratingPemainRef,
    sesiBertahapSelesai,
    modeKhususSelesai,
    catatHasilMode,
    pilihDariKolam,
    mundurkanKesalahanAktif,
    pilihSoalHarian,
    buatAwalHarian,
    kesalahanSaatIni,
    resetRush,
    resetBertahan,
    resetRentetan,
    resetHarian,
    resetKesalahan,
    sisaPukulan,
    targetRatingBertahan,
    targetRatingRentetan,
    targetRatingHarianState,
  } = mode;

  const temaTersedia = useMemo(() => daftarTema(daftar), [daftar]);
  const temaAktif = tema && temaTersedia.includes(tema) ? tema : "";

  const catatWaktuSoal = catatWaktu
    && !modeKilat && !modeHarian && !modeRentetan && !modeKesalahan && !modeBertahan;

  const status = riwayat[aktif]?.status ?? STATUS_SOAL.BELUM;
  const belumSelesai = Boolean(soal) && !jalurSelesai && status !== STATUS_SOAL.BENAR
    && !(modeKilat && rush?.selesai)
    && !(modeBertahan && bertahan?.selesai)
    && !(modeRentetan && rentetan?.selesai)
    && !(modeHarian && harian?.selesai)
    && !(modeKesalahan && kesalahan?.selesai);

  const { waktu, resetPewaktu, bekukanPewaktu } = usePewaktuSoal({
    catatWaktuSoal,
    soal,
    belumSelesai,
    pembukaBerjalan,
    status,
  });

  const jedaLuncuran = useCallback((pengendali, ms = GESER_ISEPIC.durasi) => new Promise((resolve) => {
    const id = setTimeout(resolve, ms);
    pengendali.signal.addEventListener("abort", () => { clearTimeout(id); resolve(); }, { once: true });
  }), []);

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
    pemilikSoalRef.current = null;
    setPemilikSoal(null);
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
    resetPewaktu(0, false);
  }, [batalkanBalasan, batalkanLanjut, setHarianCadangan, resetPewaktu]);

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
    const pemilikBaru = {
      soalId: dipilih.id,
      sumber,
      mode: modeSesi,
      tanggal: tanggalKonteks,
      siklus: siklusMuatRef.current,
    };
    pemilikSoalRef.current = pemilikBaru;
    setPemilikSoal(pemilikBaru);
    setSoal(dipilih);
    setIndeks(0);
    setLangkahNyata([]);
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    setPesan("");
    setDibantu(Boolean(entri?.terbantu));
    setCobaanSalah(null);

    const statusEntri = entri?.status ?? STATUS_SOAL.BELUM;
    const adaPembuka = Boolean(dipilih.pembuka);
    setFen(adaPembuka ? dipilih.fen : posisiAwalPemain(dipilih));
    resetPewaktu(entri?.waktu ?? 0, catatWaktuSoal && statusEntri === STATUS_SOAL.BELUM && !adaPembuka);
    setJalurSelesai(statusEntri === STATUS_SOAL.BENAR);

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
      onLangkahOtomatis?.(dipilih.fen, dipilih.pembuka, true);
      setFen(posisiAwalPemain(dipilih));
      setLangkahNyata([dipilih.pembuka]);
    });
  }, [catatWaktuSoal, batalkanBalasan, batalkanLanjut, jedaLuncuran, resetPewaktu, sumber, modeSesi, tanggalKonteks, onLangkahOtomatis]);

  const catatDanBukaSoalBaru = useCallback((dipilih) => {
    const entri = buatEntri(dipilih);
    const indeksBaru = riwayatRef.current.length;
    riwayatRef.current = [...riwayatRef.current, entri];
    setRiwayat(riwayatRef.current);
    setAktif(indeksBaru);
    bukaSoal(dipilih, entri);
    return dipilih;
  }, [bukaSoal]);

  const soalBaru = useCallback((kolam = daftar, dasarRating = null) => {
    if (!kolam.length && !modeKesalahan) return null;

    const harianSaatIni = harianRef.current;
    if (modeHarian && harianSaatIni) {
      const pilihan = pilihSoalHarian(kolam, harianSaatIni.tanggal || tanggalHarian);
      if (!pilihan) {
        kosongkanSesi();
        setPesan("kosong");
        return null;
      }
      setHarianCadangan(pilihan.cadangan);
      return catatDanBukaSoalBaru(pilihan.soal);
    }

    const kesalahanSaatIniState = kesalahanRef.current;
    if (modeKesalahan && kesalahanSaatIniState) {
      const dipilih = rakitSoalKesalahan(kesalahanSaatIni(kesalahanSaatIniState));
      if (!dipilih) {
        kosongkanSesi();
        setPesan("kosong");
        return null;
      }
      return catatDanBukaSoalBaru(dipilih);
    }

    const terpakai = [...riwayatRef.current.map((entri) => entri.id), ...terpakaiRef.current];
    const dipilih = pilihDariKolam(kolam, {
      terpakai,
      tema: temaAktif || null,
      dasarRating,
    });
    if (!dipilih) {
      kosongkanSesi();
      setPesan("kosong");
      return null;
    }
    return catatDanBukaSoalBaru(dipilih);
  }, [
    daftar,
    modeKesalahan,
    modeHarian,
    tanggalHarian,
    temaAktif,
    harianRef,
    kesalahanRef,
    pilihSoalHarian,
    kesalahanSaatIni,
    setHarianCadangan,
    pilihDariKolam,
    kosongkanSesi,
    catatDanBukaSoalBaru,
  ]);

  useEffect(() => {
    let hidup = true;
    const siklus = ++siklusMuatRef.current;
    siklusSiapRef.current = 0;
    setMemuat(true);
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
      if (!hidup || siklusMuatRef.current !== siklus) return;
      if (modeKesalahan) {
        setMemuat(false);
        const dipilih = rakitSoalKesalahan(kesalahanSaatIni(kesalahanRef.current));
        if (!dipilih) { setPesan("kosong"); return; }
        const entriSoal = buatEntri(dipilih);
        setRiwayat([entriSoal]);
        riwayatRef.current = [entriSoal];
        setAktif(0);
        siklusSiapRef.current = siklus;
        bukaSoal(dipilih, entriSoal);
        return;
      }
      setDaftar(hasil);
      setMemuat(false);
      if (!hasil.length) { setPesan("gagal"); return; }
      if (modeHarian) {
        const pilihan = pilihSoalHarian(hasil, tanggalHarian);
        if (!pilihan) { setPesan("kosong"); return; }
        const tersimpanHarian = bolehSimpanPulih ? bacaSesiTersimpan(sumber, modeSesi) : null;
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
        siklusSiapRef.current = siklus;
        bukaSoal(dipilih, entri, dipilih.id === tersimpanHarian?.soalId ? tersimpanHarian : null);
        return;
      }
      const temaSumber = tema && daftarTema(hasil).includes(tema) ? tema : null;
      const tersimpan = bolehSimpanPulih ? bacaSesiTersimpan(sumber, modeSesi) : null;
      const soalTersimpan = cariSoalTersimpan(hasil, tersimpan);
      const dipilih = soalTersimpan || pilihDariKolam(hasil, {
        terpakai: terpakaiRef.current,
        tema: temaSumber,
        dasarRating: null,
      });
      if (!dipilih) { setPesan("kosong"); return; }
      const entri = buatEntri(dipilih);
      setRiwayat([entri]);
      riwayatRef.current = [entri];
      setAktif(0);
      siklusSiapRef.current = siklus;
      bukaSoal(dipilih, entri, soalTersimpan ? tersimpan : null);
    });
    return () => { hidup = false; batalSolusi.current?.abort?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sumber, kunciMuat, modeKilat, modeBertahan, modeHarian, modeKesalahan, modeRentetan, modeRating, tanggalHarian, modeSesi]);

  useEffect(() => () => {
    batalkanBalasan();
    batalSolusi.current?.abort?.();
  }, [batalkanBalasan]);

  useEffect(() => () => batalkanLanjut(), [batalkanLanjut]);

  // Kepemilikan soal dicap sinkron di pemilikSoalRef dan dicerminkan ke state
  // pemilikSoal agar efek simpan ikut terpicu ulang saat konteks berganti.
  const p = pemilikSoalRef.current;
  const konteksSoalSah = Boolean(
    soal && pemilikSoal && p && siklusSiapRef.current === siklusMuatRef.current
    && pemilikSoal.soalId === soal.id && p.soalId === soal.id
    && pemilikSoal.sumber === sumber && p.sumber === sumber
    && pemilikSoal.mode === modeSesi && p.mode === modeSesi
    && pemilikSoal.tanggal === tanggalKonteks && p.tanggal === tanggalKonteks
    && pemilikSoal.siklus === siklusMuatRef.current && p.siklus === siklusMuatRef.current,
  );

  useEffect(() => {
    if (!bolehSimpanPulih || !konteksSoalSah) return;
    tulisSesiTersimpan({ sumber, mode: modeSesi, soalId: soal.id, indeks, langkahNyata, status });
  }, [bolehSimpanPulih, konteksSoalSah, sumber, modeSesi, soal, indeks, langkahNyata, status]);

  const tandai = useCallback((statusBaru) => {
    const dipakai = bekukanPewaktu();
    const riwayatBaru = riwayatRef.current.map((entri, i) => (
      i === aktif ? { ...entri, status: statusBaru, waktu: dipakai, tema: soal?.tema ?? [] } : entri
    ));
    riwayatRef.current = riwayatBaru;
    setRiwayat(riwayatBaru);
    catatHasilMode(statusBaru);
    onTandai?.(statusBaru, dipakai);
  }, [aktif, soal, bekukanPewaktu, catatHasilMode, onTandai]);

  const mainkan = useCallback(async (langkah) => {
    if (!soal || !belumSelesai || pembukaBerjalan || solusiBerjalan
      || balasanBerjalan || batalBalasan.current) return;
    const hasil = nilaiLangkah({ fen, langkahSoal: soal.langkah, indeks, pemain: langkah });
    if (!hasil.sah) return;
    onLangkahPemain?.(fen, langkah, hasil.benar);
    if (!hasil.benar) {
      // Harian/Kesalahan/Rentetan: konsekuensi mode (selesai/streak/nyawa)
      // baru diproses SETELAH umpan balik visual selesai, supaya game-over
      // tidak mendahului luncuran pulang bidak. Mode lain mencatat seperti biasa.
      const modeKonsekuensiAkhir = modeHarian || modeKesalahan || modeRentetan;
      if (!modeKonsekuensiAkhir && status === STATUS_SOAL.BELUM) tandai(STATUS_SOAL.SALAH);
      setPesan("salah");
      setCobaanSalah({ fen, salah: hasil.uci, benar: hasil.diharapkan ?? null });
      if (modeKilat || modeBertahan) {
        const pengendali = new AbortController();
        batalBalasan.current = pengendali;
        setBalasanBerjalan(true);
        setSalahSementara(true);
        setSorotSalah({ from: langkah.from, to: langkah.to });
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
      if (modeRating) setPernahSalah(true);
      setLangkahSalah({ from: langkah.from, to: langkah.to });
      const pengendali = new AbortController();
      batalBalasan.current = pengendali;
      setBalasanBerjalan(true);
      setSalahSementara(true);
      setSorotSalah({ from: langkah.from, to: langkah.to });
      setFen(hasil.fenBaru);
      await jedaLuncuran(pengendali, JEDA_SALAH);
      if (pengendali.signal.aborted) return;
      setFen(fen);
      setSorotSalah(null);
      setSalahSementara(false);
      batalBalasan.current = null;
      setBalasanBerjalan(false);
      if (modeKonsekuensiAkhir && status === STATUS_SOAL.BELUM) tandai(STATUS_SOAL.SALAH);
      return;
    }

    setLangkahSalah(null);
    const langkahPemain = { from: langkah.from, to: langkah.to, promotion: langkah.promotion };
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    if (modeRating) setSorotBenar({ from: null, to: langkah.to });

    const tandaiSelesai = () => {
      if (!hasil.selesai) { setPesan("benar"); return; }
      setJalurSelesai(true);
      if (modeRating) tandai(STATUS_SOAL.BENAR);
      else if (status === STATUS_SOAL.BELUM) tandai(STATUS_SOAL.BENAR);
      setPesan("selesai");
    };

    const lompat = hasil.selesai
      && (modeKilat || modeBertahan || modeRentetan || lompatCepat)
      && !modeKesalahan && !modeRating && !modeHarian;

    if (!hasil.balasan) {
      setFen(hasil.fenBaru);
      setIndeks(indeks + 1);
      setLangkahNyata((lama) => [...lama, langkahPemain]);
      tandaiSelesai();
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
    setFen(hasil.fenBaru);
    setIndeks(indeks + 1);
    setLangkahNyata((lama) => [...lama, langkahPemain]);
    tandaiSelesai();

    await jedaLuncuran(pengendali, modeRating ? JEDA_BALASAN_RATING : JEDA_BALASAN);
    if (pengendali.signal.aborted) return;
    if (posisiAkhir !== hasil.fenBaru) onLangkahOtomatis?.(hasil.fenBaru, hasil.balasan, true);
    setFen(posisiAkhir);
    setIndeks(indeks + 2);
    setLangkahNyata((lama) => [...lama, hasil.balasan]);
    if (modeRating) setSorotBenar(null);

    if (lompat) {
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
  }, [
    soal,
    belumSelesai,
    pembukaBerjalan,
    solusiBerjalan,
    balasanBerjalan,
    fen,
    indeks,
    status,
    tandai,
    modeRating,
    modeKilat,
    modeBertahan,
    modeRentetan,
    modeHarian,
    modeKesalahan,
    lompatCepat,
    soalBaru,
    daftar,
    jedaLuncuran,
    batalkanLanjut,
    sesiBertahapSelesai,
    onLangkahOtomatis, onLangkahPemain,
  ]);
  const ambilPetunjuk = useCallback(() => {
    if (!soal || !belumSelesai || solusiBerjalan || balasanBerjalan) return;
    const diharapkan = langkahDiharapkan(soal.langkah, indeks);
    setPetunjuk((lama) => petunjukBerikutnya(lama.tingkat, diharapkan));
    const belum = status === STATUS_SOAL.BELUM;
    setPernahSalah(true);
    if (belum) {
      setDibantu(true);
      tandai(STATUS_SOAL.SALAH);
    }
    setPesan("salah");
  }, [soal, belumSelesai, solusiBerjalan, balasanBerjalan, indeks, status, tandai]);
  const lihatSolusi = useCallback(async () => {
    if (!soal || solusiBerjalan || balasanBerjalan || modeKhususSelesai()) return;
    const belum = status === STATUS_SOAL.BELUM;
    setPernahSalah(true);
    if (modeRating || belum) setDibantu(true);
    if (belum) tandai(STATUS_SOAL.SALAH);
    setJalurSelesai(true);
    const pengendali = new AbortController();
    batalSolusi.current = pengendali;
    setSolusiBerjalan(true);
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    setLangkahSalah(null);
    const pembuka = soal.pembuka ? [soal.pembuka] : [];
    if (pembuka.length) setPembukaSelesai(true);
    let posisi = posisiAwalPemain(soal);
    setFen(posisi);
    setIndeks(pembuka.length);
    setLangkahNyata(pembuka);
    for (let i = 0; i < soal.langkah.length; i++) {
      if (pengendali.signal.aborted) break;
      const sebelumnya = posisi;
      posisi = terapkanLangkah(posisi, soal.langkah[i]);
      if (posisi !== sebelumnya) onLangkahOtomatis?.(sebelumnya, soal.langkah[i], i % 2 === 1);
      setFen(posisi);
      setIndeks(pembuka.length + i + 1);
      setLangkahNyata([...pembuka, ...soal.langkah.slice(0, i + 1)]);
      await jedaLuncuran(pengendali, JEDA_SOLUSI);
    }
    if (!pengendali.signal.aborted) {
      batalSolusi.current = null;
      setSolusiBerjalan(false);
      setPesan("solusi");
      if ((modeKilat || modeBertahan) && !sesiBertahapSelesai()) {
        batalkanLanjut();
        lanjutTimer.current = setTimeout(() => {
          lanjutTimer.current = null;
          if (!sesiBertahapSelesai()) soalBaru(daftar, soal.rating);
        }, JEDA_LANJUT_SALAH);
      }
    }
  }, [
    soal,
    solusiBerjalan,
    balasanBerjalan,
    modeKhususSelesai,
    status,
    tandai,
    modeRating,
    modeKilat,
    modeBertahan,
    batalkanLanjut,
    soalBaru,
    daftar,
    sesiBertahapSelesai,
    jedaLuncuran,
    onLangkahOtomatis,
  ]);
  const lewatiSoal = useCallback(() => {
    if (!modeKilat || !soal || !belumSelesai || memuat
      || pembukaBerjalan || solusiBerjalan || balasanBerjalan) return;
    const berakhir = sisaPukulan(rushRef.current) <= 1;
    batalkanLanjut();
    setJalurSelesai(true);
    setPetunjuk({ tingkat: "kosong", petak: null, panah: null });
    tandai(STATUS_SOAL.SALAH);
    if (!berakhir) soalBaru(daftar, soal.rating);
  }, [
    modeKilat,
    soal,
    belumSelesai,
    memuat,
    pembukaBerjalan,
    solusiBerjalan,
    balasanBerjalan,
    sisaPukulan,
    rushRef,
    batalkanLanjut,
    tandai,
    soalBaru,
    daftar,
  ]);

  const bersihkanSesi = useCallback(() => {
    if (bolehSimpanPulih) hapusSesiTersimpan();
    batalSolusi.current?.abort?.();
    batalkanBalasan();
    setBalasanBerjalan(false);
    setRiwayat([]);
    riwayatRef.current = [];
    setAktif(-1);
    soalBaru(daftar, null);
  }, [bolehSimpanPulih, daftar, soalBaru, batalkanBalasan]);

  const pilihRiwayat = useCallback((i) => {
    const entri = riwayat[i];
    if (!entri) return;
    const ditemukan = daftar.find((item) => item.id === entri.id);
    if (!ditemukan) return;
    setAktif(i);
    bukaSoal(ditemukan, entri);
  }, [riwayat, daftar, bukaSoal]);

  const ulangSoal = useCallback(() => {
    if (!soal) return;
    batalSolusi.current?.abort?.();
    if (modeKesalahan && status === STATUS_SOAL.BENAR) {
      mundurkanKesalahanAktif();
    }
    const entri = buatEntri(soal);
    const riwayatBaru = riwayatRef.current.map((e, i) => (i === aktif ? entri : e));
    riwayatRef.current = riwayatBaru;
    setRiwayat(riwayatBaru);
    bukaSoal(soal, entri);
  }, [soal, aktif, bukaSoal, modeKesalahan, status, mundurkanKesalahanAktif]);

  const mulaiUlangRush = useCallback(() => {
    if (!modeKilat || !rushRef.current) return;
    batalkanLanjut();
    const baru = resetRush(rushRef.current);
    rushRef.current = baru;
    setRush(baru);
    bersihkanSesi();
  }, [modeKilat, rushRef, resetRush, setRush, bersihkanSesi, batalkanLanjut]);

  const mulaiUlangBertahan = useCallback(() => {
    if (!modeBertahan || !bertahanRef.current) return;
    batalkanLanjut();
    const baru = resetBertahan(bertahanRef.current);
    bertahanRef.current = baru;
    setBertahan(baru);
    bersihkanSesi();
  }, [modeBertahan, bertahanRef, resetBertahan, setBertahan, bersihkanSesi, batalkanLanjut]);

  const mulaiUlangRentetan = useCallback(() => {
    if (!modeRentetan || !rentetanRef.current) return;
    batalkanLanjut();
    const baru = resetRentetan(rentetanRef.current, ratingPemainRef.current);
    rentetanRef.current = baru;
    setRentetan(baru);
    bersihkanSesi();
  }, [modeRentetan, rentetanRef, ratingPemainRef, resetRentetan, setRentetan, bersihkanSesi, batalkanLanjut]);

  const mulaiUlangHarian = useCallback((tanggalBaru) => {
    if (!modeHarian || !harianRef.current) return;
    const baru = resetHarian(harianRef.current, tanggalBaru);
    harianRef.current = baru;
    setHarian(baru);
    bersihkanSesi();
  }, [modeHarian, harianRef, resetHarian, setHarian, bersihkanSesi]);

  const mulaiUlangKesalahan = useCallback(() => {
    if (!modeKesalahan || !kesalahanRef.current) return;
    const baru = resetKesalahan(kesalahanRef.current);
    kesalahanRef.current = baru;
    setKesalahan(baru);
    kosongkanSesi();
    const dipilih = rakitSoalKesalahan(kesalahanSaatIni(baru));
    if (!dipilih) {
      setPesan("kosong");
      return;
    }
    const entriSoal = buatEntri(dipilih);
    setRiwayat([entriSoal]);
    riwayatRef.current = [entriSoal];
    setAktif(0);
    bukaSoal(dipilih, entriSoal);
  }, [modeKesalahan, kesalahanRef, resetKesalahan, setKesalahan, kesalahanSaatIni, kosongkanSesi, bukaSoal]);

  return {
    memuat,
    soal,
    fen,
    indeks,
    langkahNyata,
    riwayat,
    aktif,
    pesan,
    petunjuk,
    waktu,
    solusiBerjalan,
    balasanBerjalan,
    sorotSalah,
    sorotBenar,
    pembukaBerjalan,
    pembukaSelesai,
    salahSementara,
    langkahSalah,
    pernahSalah,
    temaTersedia,
    statistik: hitungStatistik(riwayat),
    status,
    belumSelesai,
    dibantu,
    cobaanSalah,
    mainkan,
    ambilPetunjuk,
    lihatSolusi,
    soalBaru: () => soalBaru(daftar, soal?.rating ?? null),
    bersihkanSesi,
    pilihRiwayat,
    ulangSoal,
    rush: modeKilat ? rush : null,
    lewatiSoal: modeKilat ? lewatiSoal : null,
    sisaPukulan: modeKilat ? sisaPukulan(rush) : null,
    sisaDetikKilat: modeKilat ? rush?.sisaDetik ?? 0 : null,
    sebabSelesaiKilat: modeKilat ? rush?.sebabSelesai ?? null : null,
    mulaiUlangRush: modeKilat ? mulaiUlangRush : null,
    bertahan: modeBertahan ? bertahan : null,
    targetRating: modeBertahan ? targetRatingBertahan(bertahan) : null,
    mulaiUlangBertahan: modeBertahan ? mulaiUlangBertahan : null,
    rentetan: modeRentetan ? rentetan : null,
    targetRatingRentetan: modeRentetan ? targetRatingRentetan(rentetan) : null,
    mulaiUlangRentetan: modeRentetan ? mulaiUlangRentetan : null,
    harian: modeHarian ? harian : null,
    harianCadangan: modeHarian ? harianCadangan : null,
    targetRatingHarian: modeHarian && harian ? targetRatingHarianState(harian) : null,
    mulaiUlangHarian: modeHarian ? mulaiUlangHarian : null,
    kesalahan: modeKesalahan ? kesalahan : null,
    mulaiUlangKesalahan: modeKesalahan ? mulaiUlangKesalahan : null,
  };
}
