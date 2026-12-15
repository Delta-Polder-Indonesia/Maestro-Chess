import { useEffect, useRef, useState } from "react";
import { PanelLayar } from "../../components/ui/index.js";
import DialogKonfirmasi from "../../components/ui/DialogKonfirmasi.jsx";
import PilihRingkas from "../../components/ui/pilihRingkas.jsx";
import { useI18n } from "../../lib/i18n.jsx";
import { SOAL_CATUR, DAFTAR_KATEGORI } from "./daftar.js";
import { sesiBaru, transisi, bacaPeringkat, gabungPeringkat, KUNCI_PERINGKAT } from "./logika.js";
import { teksKuis } from "./teks.js";
import PapanKuis from "./PapanKuis.jsx";
import PeringkatKuis from "./PeringkatKuis.jsx";

const tombol = "rounded-[6px] border border-border bg-backgroundBox px-4 py-2 text-[13px] font-medium text-foreground hover:bg-backgroundBoxBox focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted disabled:cursor-not-allowed disabled:opacity-50";
export default function KuisCatur({ aktif = true }) {
  const { bahasa } = useI18n();
  const ui = teksKuis[bahasa === "en" ? "en" : "id"];
  const [kategori, setKategori] = useState("semua");
  const [nama, setNama] = useState("");
  const [batas, setBatas] = useState(3);
  const [sesi, setSesi] = useState(() => sesiBaru([], 3));
  const sesiRef = useRef(sesi);
  const namaSesi = useRef("");
  const [peringkat, setPeringkat] = useState([]);
  const [galat, setGalat] = useState("");
  const [konfirmasi, setKonfirmasi] = useState(false);
  useEffect(() => { try { setPeringkat(bacaPeringkat(globalThis.localStorage)); } catch { setPeringkat([]); } }, []);
  const daftar = kategori === "semua" ? SOAL_CATUR : SOAL_CATUR.filter((s) => s.kategori === kategori);
  const soal = sesi.soal[sesi.indeks];
  const jawaban = sesi.jawaban[sesi.indeks];
  const benar = sesi.jawaban.filter((j) => j.benar).length;
  function mulai() {
    if (!aktif) return;
    if (!nama.trim()) { setGalat("namaWajib"); return; }
    const baru = sesiBaru(daftar, batas);
    namaSesi.current = nama.trim();
    sesiRef.current = baru;
    setSesi(baru); setGalat(""); setKonfirmasi(false);
  }
  function aksi(data) {
    if (!aktif) return;
    const lama = sesiRef.current;
    const baru = transisi(lama, data);
    if (baru === lama) return;
    sesiRef.current = baru;
    setSesi(baru);
    if (baru.fase === "selesai" && lama.fase !== "selesai") {
      const hasil = { nama: namaSesi.current, benar: baru.jawaban.filter((j) => j.benar).length, total: baru.jawaban.length };
      try {
        const gabung = gabungPeringkat(bacaPeringkat(globalThis.localStorage), hasil);
        globalThis.localStorage.setItem(KUNCI_PERINGKAT, JSON.stringify(gabung));
        setPeringkat(gabung);
      } catch { setGalat("simpanGagal"); }
    }
  }
  function kembali() {
    const baru = sesiBaru([], batas); sesiRef.current = baru; setSesi(baru);
  }
  return <PanelLayar judul={ui.judul} subjudul={ui.catatan}>
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 space-y-4">
        {galat ? <p role="alert" className="text-sm text-foreground">{ui[galat]}</p> : null}
        {sesi.fase === "pilih" ? <section className="space-y-4 rounded-[6px] border border-border bg-backgroundBox p-4">
          <label className="block text-[13px] text-foreground">{ui.nama}<input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={60} autoComplete="nickname" className="mt-2 block h-[38px] w-full rounded-[6px] border border-border bg-backgroundBoxBox px-3 text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted" /></label>
          <div className="flex flex-wrap gap-4">
            <div><p className="mb-2 text-[13px] text-foreground">{ui.kategori}</p><PilihRingkas nilai={kategori} pilihan={[{ id: "semua", label: ui.semua }, ...DAFTAR_KATEGORI.map((k) => ({ id: k.id, label: ui.kategoriNama[k.id] }))]} onChange={setKategori} ariaLabel={ui.kategori} /></div>
            <div><p className="mb-2 text-[13px] text-foreground">{ui.batas}</p><PilihRingkas nilai={String(batas)} pilihan={[3, 5].map((n) => ({ id: String(n), label: String(n) }))} onChange={(n) => setBatas(Number(n))} ariaLabel={ui.batas} /></div>
          </div>
          <p className="text-xs text-foregroundGrey">{daftar.length} {ui.soal.toLowerCase()}</p>
          <button type="button" className={tombol} disabled={!aktif || !daftar.length} onClick={mulai}>{ui.mulai}</button>
        </section> : null}
        {sesi.fase === "main" && soal ? <section className="space-y-4 rounded-[6px] border border-border bg-backgroundBox p-4">
          <p className="text-xs text-foregroundGrey">{ui.soal} {sesi.indeks + 1} {ui.dari} {sesi.soal.length} · {ui.benar} {benar} · {ui.salah} {sesi.jawaban.length - benar} / {sesi.batas}</p>
          <h2 className="text-sm font-semibold text-foreground">{soal.soal}</h2>
          {soal.fen ? <PapanKuis key={sesi.indeks} soal={soal} terkunci={!aktif || Boolean(jawaban)} onJawab={(langkah) => aksi({ jenis: "langkah", langkah })} /> : null}
          <div className="grid gap-3 sm:grid-cols-2">{soal.opsi.map((i) => <button type="button" key={i} disabled={!aktif || Boolean(jawaban)} aria-pressed={jawaban?.pilihan === i} onClick={() => aksi({ jenis: "jawab", pilihan: i })} className={`${tombol} text-left ${jawaban && i === soal.kunci ? "border-backgroundBoxBoxHighlighted text-backgroundBoxBoxHighlighted" : ""}`}>{soal.pilihan[i]}</button>)}</div>
          <p role="status" className="text-[13px] text-foreground">{jawaban ? `${jawaban.benar ? ui.benar : ui.salah}. ${ui.jawaban} ${soal.pilihan[soal.kunci]}` : ""}</p>
          <div className="flex flex-wrap gap-3"><button type="button" className={tombol} disabled={!aktif || !jawaban} onClick={() => aksi({ jenis: "lanjut" })}>{ui.lanjut}</button><button type="button" className={tombol} disabled={!aktif} onClick={() => aksi({ jenis: "menyerah" })}>{ui.menyerah}</button><button type="button" className={tombol} disabled={!aktif} onClick={() => setKonfirmasi(true)}>{ui.ulangi}</button></div>
        </section> : null}
        {sesi.fase === "selesai" ? <section className="space-y-4 rounded-[6px] border border-border bg-backgroundBox p-4">
          <h2 className="text-sm font-bold text-foreground">{ui.selesai}</h2>
          <p role="status" className="text-sm text-foreground">{ui.benar} {benar} / {sesi.jawaban.length} · {ui.salah} {sesi.jawaban.length - benar}</p>
          <ol className="space-y-3 text-[13px] text-foregroundGrey">{sesi.jawaban.map((j, i) => <li key={i}><p>{sesi.soal[i].soal}</p><p>{j.benar ? ui.benar : ui.salah} · {ui.jawaban} {sesi.soal[i].pilihan[sesi.soal[i].kunci]}</p></li>)}</ol>
          <div className="flex flex-wrap gap-3"><button type="button" disabled={!aktif} className={tombol} onClick={mulai}>{ui.ulangi}</button><button type="button" disabled={!aktif} className={tombol} onClick={kembali}>{ui.kembali}</button></div>
        </section> : null}
      </div>
      <PeringkatKuis daftar={peringkat} ui={ui} />
    </div>
    <DialogKonfirmasi terbuka={aktif && konfirmasi} onTerbuka={setKonfirmasi} judul={ui.konfirmasi} deskripsi={ui.keterangan} labelBatal={ui.batal} labelAksi={ui.mulai} onAksi={mulai} />
  </PanelLayar>;
}
