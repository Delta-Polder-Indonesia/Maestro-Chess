import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { EngineCatur } from "../../modul/analisis/mesin.js";
import { ambilPgnLichess } from "./turingLichess.js";
import { ekstrakPosisi, catatSkor, nilaiTebakan, skorAwal } from "./turingLogika.js";
import { BATAS_TEKS, siapkanSoal } from "./siapkanSoal.js";

export default function useSesiTuring(aktif) {
  const [teks, setTeks] = useState("");
  const [nama, setNama] = useState("");
  const [sesi, setSesi] = useState({ fase: "input", soal: [], indeks: 0, jawaban: null, skor: skorAwal() });
  const [sibuk, setSibuk] = useState(null);
  const [progres, setProgres] = useState(null);
  const [pesan, setPesan] = useState(null);
  const operasi = useRef(null);
  const aktifRef = useRef(aktif); aktifRef.current = aktif;
  const sesiRef = useRef(sesi); sesiRef.current = sesi;
  const batalkan = useCallback(() => {
    const lama = operasi.current; operasi.current = null;
    lama?.controller.abort(); lama?.mesin?.tamat();
    setSibuk(null); setProgres(null);
  }, []);
  useLayoutEffect(() => {
    if (!aktif) batalkan();
    return () => batalkan();
  }, [aktif, batalkan]);
  async function jalankan(jenis, fn) {
    if (!aktifRef.current || operasi.current) return;
    const op = { controller: new AbortController(), mesin: null };
    operasi.current = op; setSibuk(jenis); setPesan(null);
    const sah = () => aktifRef.current && operasi.current === op && !op.controller.signal.aborted;
    try { await fn(op, sah); }
    catch (e) { if (sah()) setPesan({ kunci: jenis === "impor" ? "impor" : "galat", kode: e?.kode ?? "jaringan" }); }
    finally {
      op.mesin?.tamat();
      if (operasi.current === op) { operasi.current = null; setSibuk(null); setProgres(null); }
    }
  }
  function mulai() {
    if (!aktifRef.current || operasi.current || sesiRef.current.fase !== "input") return;
    if (new Blob([teks]).size > BATAS_TEKS) { setPesan({ kunci: "besar" }); return; }
    const kandidat = ekstrakPosisi(teks);
    if (!kandidat.length) { setPesan({ kunci: "kosong" }); return; }
    return jalankan("mesin", async (op, sah) => {
      // Worker khusus sesi ini, tidak mengambil alih engine analisis workspace.
      op.mesin = new EngineCatur({ hash: 16, threads: 1 });
      const soal = await siapkanSoal(kandidat, op.mesin, { signal: op.controller.signal, progres: (p) => { if (sah()) setProgres(p); } });
      if (!sah()) return;
      if (!soal.length) { setPesan({ kunci: "kosong" }); return; }
      const baru = { fase: "tebak", soal, indeks: 0, jawaban: null, skor: skorAwal() };
      sesiRef.current = baru; setSesi(baru);
    });
  }
  function impor() {
    return jalankan("impor", async (op, sah) => {
      const timer = setTimeout(() => { if (sah()) { batalkan(); setPesan({ kunci: "impor", kode: "jaringan" }); } }, 30_000);
      try {
        const pgn = await ambilPgnLichess(nama, { signal: op.controller.signal });
        if (!sah()) return;
        if (new Blob([pgn]).size > BATAS_TEKS) { setPesan({ kunci: "besar" }); return; }
        setTeks(pgn); setPesan({ kunci: "terambil" });
      } finally { clearTimeout(timer); }
    });
  }
  function tebak(i) {
    const kini = sesiRef.current;
    if (!aktifRef.current || kini.fase !== "tebak" || kini.jawaban !== null || !kini.soal[kini.indeks]?.pilihan[i]) return;
    const baru = { ...kini, jawaban: i, skor: catatSkor(kini.skor, nilaiTebakan(kini.soal[kini.indeks], i)) };
    sesiRef.current = baru; setSesi(baru);
  }
  function lanjut() {
    const kini = sesiRef.current;
    if (!aktifRef.current || kini.fase !== "tebak" || kini.jawaban === null) return;
    const baru = kini.indeks + 1 >= kini.soal.length ? { ...kini, fase: "hasil" } : { ...kini, indeks: kini.indeks + 1, jawaban: null };
    sesiRef.current = baru; setSesi(baru);
  }
  function ulang() {
    if (!aktifRef.current) return;
    batalkan(); const baru = { fase: "input", soal: [], indeks: 0, jawaban: null, skor: skorAwal() };
    sesiRef.current = baru; setSesi(baru); setPesan(null);
  }
  return { teks, setTeks, nama, setNama, sesi, sibuk, progres, pesan, setPesan, mulai, impor, batalkan, tebak, lanjut, ulang };
}
