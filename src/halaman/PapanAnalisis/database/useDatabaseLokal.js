import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { berkasPublik } from "../../../lib/asets.js";

const AWAL = { status: "kosong", selesai: 0, total: 0, gagal: 0, data: null, daftar: [], halaman: 1, cache: false, galat: "" };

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
  const [state, setState] = useState(AWAL);
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    if (!aktif || worker.current) return;
    let mesin;
    try { mesin = new Worker(new URL("./worker.js", import.meta.url), { type: "module" }); }
    catch (error) { setState((s) => ({ ...s, status: "galat", galat: String(error) })); return; }
    worker.current = mesin;
    mesin.onerror = () => {
      if (worker.current !== mesin) return;
      dataRef.current = null;
      setState((s) => ({ ...s, data: null, daftar: [], status: "galat", galat: "worker" }));
    };
    mesin.onmessage = ({ data }) => {
      if (worker.current !== mesin) return;
      if (data.jenis === "siap") setSiap(true);
      if (!aktifRef.current) return;
      if (data.nomor !== undefined && data.nomor !== nomor.current) return;
      if (data.jenis === "halaman" && data.nomorHalaman !== halamanUrut.current) return;
      if (data.jenis === "impor") setState((s) => ({ ...s, status: "impor", ...data }));
      if (data.jenis === "siap") { setState((s) => ({ ...s, status: "siap", gagal: data.gagal })); setSiap(true); }
      if (data.jenis === "galat") { dataRef.current = null; setState((s) => ({ ...s, data: null, daftar: [], status: "galat", galat: data.pesan })); }
      if (data.jenis === "cari") setState((s) => ({ ...s, identitas: identitasRef.current, status: "cari", selesai: data.selesai, total: data.total }));
      if (data.jenis === "hasil") {
        dataRef.current = data;
        setState((s) => ({ ...s, status: "siap", data, identitas: identitasRef.current, cache: data.cache, halaman: 1, daftar: [] }));
        mesin.postMessage({ jenis: "halaman", nomor: data.nomor, nomorHalaman: ++halamanUrut.current, ids: data.ids, halaman: 1 });
      }
      if (data.jenis === "halaman") setState((s) => ({ ...s, halaman: data.halaman, daftar: data.daftar }));
      if (data.jenis === "partai" && data.id === dipilih.current?.id && data.nomor === dipilih.current?.nomor) { dipilih.current = null; bukaRef.current?.(data.pgn); }
    };
    setState((s) => ({ ...s, status: "impor" }));
    // A02 has exactly the same bytes as A00; exclude it before transfer.
    mesin.postMessage({ jenis: "impor", urls: ["pgn/Grandmaster/A00.pgn", "pgn/Grandmaster/A01.pgn"].map((path) => new URL(berkasPublik(path), globalThis.location.href).href) });
  }, [aktif]);
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  useEffect(() => {
    dipilih.current = null;
    dataRef.current = null;
    if (!aktif || !siap || !fen) return;
    nomor.current += 1;
    dataRef.current = null;
    setState((s) => ({ ...s, identitas, status: "cari", selesai: 0, total: 0, data: null, daftar: [], halaman: 1 }));
    worker.current?.postMessage({ jenis: "cari", fen, nomor: nomor.current });
    return () => { nomor.current += 1; };
  }, [aktif, siap, fen, identitas]);
  const halaman = useCallback((ke) => {
    const data = dataRef.current;
    if (!aktifRef.current || !Number.isInteger(ke) || !data || ke < 1 || ke > Math.max(1, Math.ceil(data.ids.length / 20))) return;
    worker.current?.postMessage({ jenis: "halaman", nomor: nomor.current, nomorHalaman: ++halamanUrut.current, ids: data.ids, halaman: ke });
  }, []);
  const buka = useCallback((id) => {
    if (!aktifRef.current || !dataRef.current?.ids.includes(id)) return;
    dipilih.current = { id, nomor: nomor.current };
    worker.current?.postMessage({ jenis: "partai", id, nomor: nomor.current });
  }, []);
  const tampil = !aktif ? AWAL : state.identitas === identitas ? state : { ...state, data: null, daftar: [] };
  return { ...tampil, ubahHalaman: halaman, buka };
}
