/**
 * Hook state dan aturan transisi untuk lima mode latihan khusus Teka-Teki
 * (`Kilat`, `Bertahan`, `Rentetan`, `Harian`, `Kesalahan`).
 *
 * Dipisahkan dari `useSesiTekaTeki.js` supaya orkestrasi langkah papan tetap
 * fokus pada satu tanggung jawab, sementara aturan per-mode (jam hitung mundur
 * Kilat, nyawa Bertahan, target progresif Rentetan, kalender Harian, dan antrean
 * koreksi Kesalahan) terkumpul pada satu modul berbatas jelas.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  giliranDariFen,
  pilihSoal,
  RATING_AWAL,
  rentangProgresif,
  STATUS_SOAL,
} from "../../../modul/tekaTeki/index.js";
import { pilihSoalRating, pilihSoalTarget } from "./modeLatihan.js";
import {
  akhiriRush,
  buatAwalRush,
  catatBenar,
  catatSalah,
  DURASI_BAWAAN,
  resetRush,
  simpanRekor,
  sisaPukulan,
} from "../kilat/modeKilat.js";
import {
  buatAwalBertahan,
  catatBenar as catatBenarBertahan,
  catatSalah as catatSalahBertahan,
  JENDELA_DIATAS_TARGET,
  resetBertahan,
  simpanRekor as simpanRekorBertahan,
  targetRatingBertahan,
} from "../bertahan/modeBertahan.js";
import {
  buatAwalRentetan,
  catatBenar as catatBenarRentetan,
  catatSalah as catatSalahRentetan,
  resetRentetan,
  targetRatingRentetan,
} from "../rentetan/modeRentetan.js";
import {
  buatAwalHarian,
  catatBenar as catatBenarHarian,
  catatSalah as catatSalahHarian,
  pilihSoalHarian,
  resetHarian,
  simpanHarianSelesai,
  targetRatingHarianState,
} from "../harian/modeHarian.js";
import * as modulKesalahan from "../kesalahan/modeKesalahan.js";

const {
  buatAwalKesalahan,
  catatBenar: catatBenarKesalahan,
  catatSalah: catatSalahKesalahan,
  resetKesalahan,
  kesalahanSaatIni,
} = modulKesalahan;

const TICK_KILAT = 250;

export function rakitSoalKesalahan(entri) {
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

export function mundurkanBenarKesalahan(state) {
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

export default function useStateModeTekaTeki({
  durasiKilat = DURASI_BAWAAN,
  modeKilat = false,
  modeBertahan = false,
  modeRentetan = false,
  modeHarian = false,
  modeKesalahan = false,
  tanggalHarian = "",
  ratingPemain = 0,
  perluasRating = false,
  progresif = false,
  ratingMin = 1000,
  ratingMax = 1500,
  batalkanLanjut,
}) {
  const ratingPemainRef = useRef(ratingPemain);
  ratingPemainRef.current = ratingPemain;

  const [rush, setRush] = useState(() => (modeKilat ? buatAwalRush(durasiKilat) : null));
  const rushRef = useRef(rush);
  rushRef.current = rush;

  const [bertahan, setBertahan] = useState(() => (modeBertahan ? buatAwalBertahan() : null));
  const bertahanRef = useRef(bertahan);
  bertahanRef.current = bertahan;
  useEffect(() => {
    const awal = modeBertahan ? buatAwalBertahan() : null;
    bertahanRef.current = awal;
    setBertahan(awal);
  }, [modeBertahan]);

  const [rentetan, setRentetan] = useState(() => (modeRentetan ? buatAwalRentetan(ratingPemain) : null));
  const rentetanRef = useRef(rentetan);
  rentetanRef.current = rentetan;
  useEffect(() => {
    const awal = modeRentetan ? buatAwalRentetan(ratingPemainRef.current) : null;
    rentetanRef.current = awal;
    setRentetan(awal);
  }, [modeRentetan]);

  const [harian, setHarian] = useState(() => (modeHarian && tanggalHarian ? buatAwalHarian(tanggalHarian) : null));
  const harianRef = useRef(harian);
  harianRef.current = harian;
  useEffect(() => {
    const awal = modeHarian && tanggalHarian ? buatAwalHarian(tanggalHarian) : null;
    harianRef.current = awal;
    setHarian(awal);
  }, [modeHarian, tanggalHarian]);
  useEffect(() => {
    if (modeHarian && harian?.selesai) simpanHarianSelesai(harian);
  }, [modeHarian, harian]);

  const [harianCadangan, setHarianCadangan] = useState(false);

  const [kesalahan, setKesalahan] = useState(() => (modeKesalahan ? buatAwalKesalahan() : null));
  const kesalahanRef = useRef(kesalahan);
  kesalahanRef.current = kesalahan;
  useEffect(() => {
    const awal = modeKesalahan ? buatAwalKesalahan() : null;
    kesalahanRef.current = awal;
    setKesalahan(awal);
  }, [modeKesalahan]);

  // Pindah mode atau ganti durasi memasang ulang jam Kilat dari nol.
  useEffect(() => {
    batalkanLanjut();
    const awal = modeKilat ? buatAwalRush(durasiKilat) : null;
    rushRef.current = awal;
    setRush(awal);
  }, [modeKilat, durasiKilat, batalkanLanjut]);

  // Jam hitung mundur sesi Kilat (250 ms dari deadline wall-clock).
  const rushBerakhirPada = rush?.berakhirPada;
  const rushSelesai = Boolean(rush?.selesai);
  useEffect(() => {
    if (!modeKilat || rushSelesai || !rushBerakhirPada) return undefined;
    const tick = () => {
      const saatIni = rushRef.current;
      if (!saatIni || saatIni.selesai || !saatIni.berakhirPada) return;
      const sisa = Math.max(0, Math.ceil((saatIni.berakhirPada - Date.now()) / 1000));
      if (sisa <= 0) {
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

  const sesiBertahapSelesai = useCallback(() => (
    (modeKilat && rushRef.current?.selesai)
    || (modeBertahan && bertahanRef.current?.selesai)
    || (modeRentetan && rentetanRef.current?.selesai)
  ), [modeKilat, modeBertahan, modeRentetan]);

  const modeKhususSelesai = useCallback(() => (
    sesiBertahapSelesai()
    || (modeHarian && harianRef.current?.selesai)
    || (modeKesalahan && kesalahanRef.current?.selesai)
  ), [sesiBertahapSelesai, modeHarian, modeKesalahan]);

  const catatHasilMode = useCallback((status) => {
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
  }, [modeKilat, modeBertahan, modeRentetan, modeHarian, modeKesalahan, batalkanLanjut]);

  const pilihDariKolam = useCallback((kolam, { terpakai = [], tema = null, dasarRating = null } = {}) => {
    if (modeBertahan && bertahanRef.current) {
      const target = targetRatingBertahan(bertahanRef.current) ?? RATING_AWAL.rating;
      return pilihSoalTarget(kolam, {
        targetRating: target,
        lebarJendela: JENDELA_DIATAS_TARGET,
        terpakai,
        tema,
      });
    }
    if (modeRentetan && rentetanRef.current) {
      const target = targetRatingRentetan(rentetanRef.current) ?? RATING_AWAL.rating;
      return pilihSoalTarget(kolam, {
        targetRating: target,
        lebarJendela: JENDELA_DIATAS_TARGET,
        terpakai,
        tema,
      });
    }
    if (perluasRating) {
      return pilihSoalRating(kolam, {
        ratingPemain: ratingPemainRef.current,
        terpakai,
        tema,
      });
    }
    const [bawah, atas] = progresif && dasarRating !== null
      ? rentangProgresif(dasarRating)
      : [ratingMin, ratingMax];
    return pilihSoal(kolam, {
      terpakai,
      ratingMin: bawah,
      ratingMax: atas,
      tema,
    });
  }, [modeBertahan, modeRentetan, perluasRating, progresif, ratingMin, ratingMax]);

  const mundurkanKesalahanAktif = useCallback(() => {
    if (!modeKesalahan || !kesalahanRef.current || kesalahanRef.current.selesai) return;
    const mundur = mundurkanBenarKesalahan(kesalahanRef.current);
    kesalahanRef.current = mundur;
    setKesalahan(mundur);
  }, [modeKesalahan]);

  return {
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
  };
}
