import { useCallback, useEffect, useRef, useState } from "react";
import { berkasPublik } from "../../../lib/asets.js";

const AWAL = { status: "kosong", selesai: 0, total: 0, gagal: 0, data: null, daftar: [], halaman: 1, cache: false, galat: "" };

export function useDatabaseLokal({ aktif, fen, onBuka }) {
  const worker = useRef(null);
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
    mesin.onerror = () => setState((s) => ({ ...s, status: "galat", galat: "worker" }));
    mesin.onmessage = ({ data }) => {
      if (data.jenis === "impor") setState((s) => ({ ...s, status: "impor", ...data }));
      if (data.jenis === "siap") { setState((s) => ({ ...s, status: "siap", gagal: data.gagal })); setSiap(true); }
      if (data.jenis === "galat") setState((s) => ({ ...s, status: "galat", galat: data.pesan }));
      if (data.nomor !== undefined && data.nomor !== nomor.current) return;
      if (data.jenis === "cari") setState((s) => ({ ...s, status: "cari", selesai: data.selesai, total: data.total }));
      if (data.jenis === "hasil") {
        dataRef.current = data;
        setState((s) => ({ ...s, status: "siap", data, cache: data.cache, halaman: 1, daftar: [] }));
        mesin.postMessage({ jenis: "halaman", nomor: data.nomor, ids: data.ids, halaman: 1 });
      }
      if (data.jenis === "halaman") setState((s) => ({ ...s, halaman: data.halaman, daftar: data.daftar }));
      if (data.jenis === "partai" && data.id === dipilih.current) { dipilih.current = null; bukaRef.current?.(data.pgn); }
    };
    setState((s) => ({ ...s, status: "impor" }));
    // A02 has exactly the same bytes as A00; exclude it before transfer.
    mesin.postMessage({ jenis: "impor", urls: ["pgn/Grandmaster/A00.pgn", "pgn/Grandmaster/A01.pgn"].map((path) => new URL(berkasPublik(path), globalThis.location.href).href) });
  }, [aktif]);
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  useEffect(() => {
    if (!aktif || !siap || !fen) return;
    nomor.current += 1;
    dataRef.current = null;
    setState((s) => ({ ...s, status: "cari", selesai: 0, total: 0, data: null, daftar: [], halaman: 1 }));
    worker.current?.postMessage({ jenis: "cari", fen, nomor: nomor.current });
    return () => { nomor.current += 1; };
  }, [aktif, siap, fen]);
  const halaman = useCallback((ke) => {
    const data = dataRef.current;
    if (!data || ke < 1 || ke > Math.max(1, Math.ceil(data.ids.length / 20))) return;
    worker.current?.postMessage({ jenis: "halaman", nomor: nomor.current, ids: data.ids, halaman: ke });
  }, []);
  const buka = useCallback((id) => { dipilih.current = id; worker.current?.postMessage({ jenis: "partai", id }); }, []);
  return { ...state, ubahHalaman: halaman, buka };
}
