import { useCallback, useEffect, useRef, useState } from "react";
import NotifikasiSudut from "./NotifikasiSudut.jsx";

const DURASI = 4000;

/** Satu kebijakan untuk seluruh kabar interaksi: hasil hilang setelah 4 detik,
 * progres bertahan sampai selesai. Object pesan baru mengulang durasi meski
 * teks sama. Timer dibersihkan saat berganti pesan, disembunyikan, atau unmount.
 * `pesan`: { teks, jenis, judul? }; `progres`: teks proses aktif.
 * @param {{pesan?: {teks: string, jenis?: 'sukses'|'gagal'|'info'|'peringatan', judul?: string}|null, progres?: string|null, aktif?: boolean, onTutup?: () => void, dataUji?: string, persisten?: boolean, labelTutup?: string, wadah?: HTMLElement, tampilkanTutup?: boolean, aksi?: {label: string, onClick: () => void}, durasi?: number}} props
 */
export default function Notifikasi({ pesan, progres, aktif = true, onTutup, dataUji, persisten = false, labelTutup, wadah, tampilkanTutup = false, aksi, durasi = DURASI }) {
  const [tampilan, setTampilan] = useState(null);
  const siklus = useRef(null);
  const nomor = useRef(0);
  const tutupRef = useRef(onTutup);
  const masukan = useRef(null);
  tutupRef.current = onTutup;
  masukan.current = { pesan, progres, aktif };

  const mulaiTutup = useCallback((id) => {
    if (siklus.current?.id !== id || siklus.current.status !== "open") return;
    siklus.current = { ...siklus.current, status: "closing" };
    setTampilan(siklus.current);
  }, []);
  const selesaiTutup = useCallback((id) => {
    const kini = siklus.current;
    if (kini?.id !== id || kini.status !== "closing") return;
    // Event/timer milik pesan lama tidak boleh membersihkan pesan baru,
    // termasuk pada jeda render sebelum effect masukan berikutnya berjalan.
    const cocok = kini.kosong
      ? !masukan.current.progres && !masukan.current.pesan?.teks
      : masukan.current.pesan === kini.pesan && masukan.current.progres === kini.progres;
    if (!cocok || !masukan.current.aktif) return;
    siklus.current = null;
    setTampilan(null);
    // Pengosongan oleh caller bukan permintaan untuk membersihkan hasil baru.
    if (!kini.kosong) tutupRef.current?.();
  }, []);

  useEffect(() => {
    const id = ++nomor.current;
    if (aktif && !(progres || pesan?.teks) && siklus.current?.progres) {
      // Simpan isi progres sampai exit selesai, tanpa callback pengosongan.
      siklus.current = { ...siklus.current, id, status: "closing", kosong: true };
      setTampilan(siklus.current);
      return undefined;
    }
    if (!aktif || !(progres || pesan?.teks)) {
      siklus.current = null;
      setTampilan(null);
      if (!aktif && pesan) tutupRef.current?.();
      return undefined;
    }
    const berikut = {
      id, pesan, progres, persisten, status: "open",
      // Pembaruan progres dan hasilnya tetap satu kartu, bukan animasi masuk ulang.
      animasi: siklus.current?.progres && siklus.current.status === "open" ? siklus.current.animasi : id,
    };
    siklus.current = berikut;
    setTampilan(berikut);
    if (progres || persisten) return undefined;
    const timer = setTimeout(() => mulaiTutup(id), durasi);
    return () => clearTimeout(timer);
  }, [aktif, pesan, progres, persisten, durasi, mulaiTutup]);

  useEffect(() => {
    if (tampilan?.status !== "closing") return undefined;
    // Watchdog saja, bukan pengatur animasi normal (220ms / reduced 100ms).
    // Tetap bersih jika stylesheet dinonaktifkan atau animationend tidak datang.
    const timer = setTimeout(() => selesaiTutup(tampilan.id), 500);
    return () => clearTimeout(timer);
  }, [tampilan, selesaiTutup]);

  useEffect(() => () => { siklus.current = null; }, []);

  if (!aktif || !tampilan) return null;
  const jenis = tampilan.progres ? "info" : tampilan.pesan.jenis ?? "info";
  return (
    <NotifikasiSudut wadah={wadah} status={tampilan.status} kunciAnimasi={tampilan.animasi} onKeluarSelesai={() => selesaiTutup(tampilan.id)}>
      <div data-uji={dataUji} role={jenis === "gagal" || jenis === "peringatan" ? "alert" : "status"} className="flex items-start gap-2 text-sm leading-5">
        <div className="min-w-0 flex-1 break-words">
          {tampilan.pesan?.judul && !tampilan.progres ? <p className="font-semibold">{tampilan.pesan.judul}</p> : null}
          <span>{tampilan.progres || tampilan.pesan.teks}</span>
        </div>
        {aksi && !tampilan.progres ? <button type="button" disabled={tampilan.status === "closing"} onClick={aksi.onClick} className="shrink-0 rounded px-1 font-semibold hover:opacity-75 focus-visible:outline focus-visible:outline-2">{aksi.label}</button> : null}
        {tampilan.persisten || tampilkanTutup ? <button type="button" aria-label={labelTutup} disabled={tampilan.status === "closing"} onClick={() => mulaiTutup(tampilan.id)} className="shrink-0 rounded px-1 hover:opacity-75 focus-visible:outline focus-visible:outline-2">{labelTutup}</button> : null}
      </div>
    </NotifikasiSudut>
  );
}
