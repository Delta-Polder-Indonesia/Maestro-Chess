import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { berkasPublik } from "../../../lib/asets.js";

/**
 * Coverage of the local Grandmaster database: only these two PGN files are
 * indexed. A02.pgn is intentionally excluded because its bytes are identical
 * to A00.pgn.
 */
export const BERKAS_DATABASE_LOKAL = Object.freeze([
  "pgn/Grandmaster/A00.pgn",
  "pgn/Grandmaster/A01.pgn",
]);

const AWAL = { status: "kosong", selesai: 0, total: 0, gagal: 0, data: null, daftar: [], halaman: 1, cache: false, galat: "", berkas: BERKAS_DATABASE_LOKAL };

export function useDatabaseLokal({ aktif, fen, onBuka }) {
  const worker = useRef(null);
  const halamanUrut = useRef(0);
  const aktifRef = useRef(aktif);
  aktifRef.current = aktif;
  const identitas = useMemo(() => ({ aktif, fen }), [aktif, fen]);
  const identitasRef = useRef(identitas);
  identitasRef.current = identitas;
  const nomor = useRef(0);
  const dataRef = useRef(null);
  const bukaRef = useRef(onBuka);
  bukaRef.current = onBuka;
  const dipilih = useRef(null);
  const halamanPilihan = useRef({ fen: null, halaman: 1 });
  const [state, setState] = useState(AWAL);
  const [siap, setSiap] = useState(false);
  const [ulang, setUlang] = useState(0);

  const hentikanWorker = useCallback(() => {
    const mesin = worker.current;
    worker.current = null;
    if (!mesin) return;
    mesin.onmessage = null;
    mesin.onerror = null;
    try { mesin.terminate(); } catch { /* worker mungkin sudah berhenti */ }
  }, []);

  useEffect(() => {
    if (!aktif) {
      // Tiap Papan Analisis tetap terpasang saat workspace berpindah tab.
      // Lepaskan indeks PGN besar saat layar/sumber tidak lagi aktif; cache
      // halaman kecil disimpan terpisah untuk pemulihan setelah indeks ulang.
      hentikanWorker();
      dataRef.current = null;
      dipilih.current = null;
      setSiap(false);
      setState(AWAL);
      return undefined;
    }
    if (worker.current) return undefined;
    let mesin;
    try { mesin = new Worker(new URL("./worker.js", import.meta.url), { type: "module" }); }
    catch (error) {
      setSiap(false);
      setState({ ...AWAL, status: "galat", galat: String(error) });
      return undefined;
    }
    worker.current = mesin;
    mesin.onerror = () => {
      if (worker.current !== mesin) return;
      hentikanWorker();
      dataRef.current = null;
      dipilih.current = null;
      setSiap(false);
      setState((s) => ({ ...s, data: null, daftar: [], status: "galat", galat: "worker" }));
    };
    mesin.onmessage = ({ data }) => {
      if (worker.current !== mesin) return;
      if (data.jenis === "siap") setSiap(true);
      if (!aktifRef.current) return;
      if (data.nomor !== undefined && data.nomor !== nomor.current) return;
      if (data.jenis === "halaman" && data.nomorHalaman !== halamanUrut.current) return;
      if (data.jenis === "impor") setState((s) => ({ ...s, status: "impor", ...data }));
      if (data.jenis === "siap") setState((s) => ({ ...s, status: "siap", gagal: data.gagal }));
      if (data.jenis === "galat") {
        dataRef.current = null;
        dipilih.current = null;
        setSiap(false);
        setState((s) => ({ ...s, data: null, daftar: [], status: "galat", galat: data.pesan }));
        hentikanWorker();
      }
      if (data.jenis === "cari") setState((s) => ({ ...s, identitas: identitasRef.current, status: "cari", selesai: data.selesai, total: data.total }));
      if (data.jenis === "hasil") {
        const ids = Array.isArray(data.ids) ? data.ids : [];
        const hasil = { ...data, ids };
        const fenHasil = identitasRef.current.fen;
        const maksHalaman = Math.max(1, Math.ceil(ids.length / 20));
        const halamanSebelumnya = halamanPilihan.current.fen === fenHasil ? halamanPilihan.current.halaman : 1;
        const halamanHasil = Math.min(maksHalaman, Math.max(1, halamanSebelumnya));
        halamanPilihan.current = { fen: fenHasil, halaman: halamanHasil };
        dataRef.current = { ...hasil, fen: fenHasil };
        setState((s) => ({ ...s, status: "siap", data: hasil, identitas: identitasRef.current, cache: data.cache, halaman: halamanHasil, daftar: [] }));
        mesin.postMessage({ jenis: "halaman", nomor: data.nomor, nomorHalaman: ++halamanUrut.current, ids, halaman: halamanHasil });
      }
      if (data.jenis === "halaman") setState((s) => ({ ...s, halaman: data.halaman, daftar: Array.isArray(data.daftar) ? data.daftar : [] }));
      if (data.jenis === "partai" && data.id === dipilih.current?.id && data.nomor === dipilih.current?.nomor) { dipilih.current = null; bukaRef.current?.(data.pgn); }
    };
    setState((s) => ({ ...s, status: "impor" }));
    mesin.postMessage({ jenis: "impor", urls: BERKAS_DATABASE_LOKAL.map((path) => new URL(berkasPublik(path), globalThis.location.href).href) });
    return undefined;
  }, [aktif, hentikanWorker, ulang]);

  useEffect(() => () => {
    hentikanWorker();
    dataRef.current = null;
    dipilih.current = null;
  }, [hentikanWorker]);

  useEffect(() => {
    dipilih.current = null;
    if (!aktif || !siap || !fen) {
      dataRef.current = null;
      return undefined;
    }
    if (halamanPilihan.current.fen !== fen) halamanPilihan.current = { fen, halaman: 1 };
    const nomorCari = nomor.current + 1;
    nomor.current = nomorCari;
    dataRef.current = null;
    setState((s) => ({ ...s, identitas, status: "cari", selesai: 0, total: 0, data: null, daftar: [], halaman: halamanPilihan.current.halaman }));
    worker.current?.postMessage({ jenis: "cari", fen, nomor: nomorCari });
    return () => { if (nomor.current === nomorCari) nomor.current += 1; };
  }, [aktif, siap, fen, identitas]);

  const cobaUlang = useCallback(() => {
    if (!aktifRef.current) return;
    hentikanWorker();
    dataRef.current = null;
    dipilih.current = null;
    setSiap(false);
    setState({ ...AWAL, status: "impor" });
    setUlang((n) => n + 1);
  }, [hentikanWorker]);

  const halaman = useCallback((ke) => {
    const data = dataRef.current;
    if (!aktifRef.current || !data || data.fen !== identitasRef.current.fen || !Number.isInteger(ke) || ke < 1 || ke > Math.max(1, Math.ceil(data.ids.length / 20))) return;
    halamanPilihan.current = { fen: data.fen, halaman: ke };
    worker.current?.postMessage({ jenis: "halaman", nomor: nomor.current, nomorHalaman: ++halamanUrut.current, ids: data.ids, halaman: ke });
  }, []);
  const buka = useCallback((id) => {
    const data = dataRef.current;
    if (!aktifRef.current || !data || data.fen !== identitasRef.current.fen || !data.ids.includes(id)) return;
    dipilih.current = { id, nomor: nomor.current };
    worker.current?.postMessage({ jenis: "partai", id, nomor: nomor.current });
  }, []);
  const tampil = !aktif ? AWAL : state.identitas === identitas ? state : { ...state, data: null, daftar: [] };
  return { ...tampil, ubahHalaman: halaman, buka, cobaUlang };
}
