import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { PanelLayar } from "../../components/ui/index.js";
import DialogKonfirmasi from "../../components/ui/DialogKonfirmasi.jsx";
import Notifikasi from "../../components/ui/Notifikasi.jsx";
import { useI18n } from "../../lib/i18n.jsx";
import { nilaiTebakan, persenBenar } from "./turingLogika.js";
import { teksTuring } from "./teks.js";
import useSesiTuring from "./useSesiTuring.js";
import PapanTuring from "./PapanTuring.jsx";

const tombol = "rounded-[6px] border border-border bg-backgroundBox px-4 py-2 text-[13px] font-medium text-foreground hover:bg-backgroundBoxBox focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted disabled:cursor-not-allowed disabled:opacity-50";
const masukan = "min-w-0 rounded-[6px] border border-border bg-backgroundBoxBox px-3 py-2 text-sm text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted";
export default function TuringTest({ aktif = true }) {
  const { bahasa } = useI18n(); const ui = teksTuring[bahasa === "en" ? "en" : "id"];
  const s = useSesiTuring(aktif);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const { fase, soal, indeks, jawaban, skor } = s.sesi;
  const kini = fase === "tebak" ? soal[indeks] : null;
  const manusia = kini?.pilihan.find((p) => p.manusia);
  const papan = useMemo(() => {
    const game = new Chess(kini?.fen);
    if (kini && jawaban !== null) game.move({ from: manusia.uci.slice(0, 2), to: manusia.uci.slice(2, 4), promotion: manusia.uci[4] });
    return game.fen();
  }, [kini, jawaban, manusia]);
  const akhir = kini && jawaban !== null ? { from: manusia.uci.slice(0, 2), to: manusia.uci.slice(2, 4) } : null;
  const pesan = useMemo(() => s.pesan ? { teks: s.pesan.kunci === "impor" ? ui.impor[s.pesan.kode] ?? ui.impor.jaringan : ui[s.pesan.kunci], jenis: s.pesan.kunci === "terambil" ? "sukses" : "gagal" } : null, [s.pesan, ui]);
  const progresTeks = s.sibuk ? s.sibuk === "impor" ? ui.sedangAmbil : `${ui.siapkan}${s.progres ? ` · ${ui.diperiksa} ${s.progres.diperiksa}/${s.progres.total} · ${ui.terkumpul} ${s.progres.terkumpul}` : ""}` : null;
  return <PanelLayar>
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto lg:-mr-5 lg:flex-row lg:overflow-hidden" data-uji="turing-halaman">
      <PapanTuring fen={papan} akhir={akhir} aktif={aktif && !konfirmasi} />
      <div className="flex w-full min-w-0 shrink-0 flex-col gap-2.5 lg:min-h-0 lg:min-w-[340px] lg:flex-1 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
      <aside className="min-w-0 space-y-4 rounded-[6px] border border-border bg-backgroundBox p-4">
        {fase === "input" && !s.sibuk ? <>
          <p className="text-[13px] leading-5 text-foregroundGrey">{ui.aturan}</p>
          <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (aktif && !s.sibuk) s.impor(); }}>
            <label className="flex min-w-0 flex-1 flex-col gap-2 text-[13px] text-foreground">{ui.nama}<input className={masukan} value={s.nama} onChange={(e) => s.setNama(e.target.value)} autoComplete="off" spellCheck={false} maxLength={30} disabled={!aktif} /></label>
            <button type="submit" className={tombol} disabled={!aktif || !s.nama.trim()}>{ui.ambil}</button>
          </form>
          <label className="flex flex-col gap-2 text-[13px] text-foreground">{ui.pgn}<textarea className={`${masukan} w-full resize-y font-mono text-xs`} rows={9} value={s.teks} onChange={(e) => s.setTeks(e.target.value)} spellCheck={false} disabled={!aktif} /></label>
          <button type="button" className={tombol} disabled={!aktif || !s.teks.trim()} onClick={s.mulai}>{ui.mulai}</button>
        </> : null}
        {s.sibuk ? <><p className="text-sm text-foreground" role="status">{progresTeks}</p><button type="button" className={tombol} disabled={!aktif} onClick={s.batalkan}>{ui.batal}</button></> : null}
        {kini ? <>
          <p className="text-[13px] text-foregroundGrey">{ui.soal} {indeks + 1} {ui.dari} {soal.length}</p>
          <h2 className="text-sm font-semibold text-foreground">{ui.tanya}</h2>
          <div className="flex flex-col gap-2" data-uji="turing-pilihan">{kini.pilihan.map((p, i) => <button type="button" key={p.uci} className={`${tombol} text-left`} disabled={!aktif || jawaban !== null} onClick={() => s.tebak(i)}>{p.san}{jawaban !== null ? ` · ${p.manusia ? ui.manusia : ui.mesin}` : ""}</button>)}</div>
          {jawaban !== null ? <><p role="status" className="text-sm font-semibold text-foreground">{nilaiTebakan(kini, jawaban) ? ui.benar : ui.salah} {ui.manusia} {manusia.san}</p><button type="button" className={tombol} disabled={!aktif} onClick={s.lanjut}>{indeks + 1 === soal.length ? ui.hasil : ui.lanjut}</button></> : null}
        </> : null}
        {fase === "hasil" ? <section data-uji="turing-hasil"><h2 className="mb-3 text-sm font-semibold text-foreground">{ui.skor}</h2><p role="status" className="text-sm text-foreground">{skor.benar}/{skor.jawab} · {persenBenar(skor)}%</p></section> : null}
        {fase !== "input" ? <button type="button" className={tombol} disabled={!aktif} onClick={() => setKonfirmasi(true)}>{ui.ulang}</button> : null}
        <p className="text-xs leading-5 text-foregroundGrey">{ui.catatan}</p>
      </aside>
      </div>
    </div>
    <DialogKonfirmasi terbuka={aktif && konfirmasi} onTerbuka={setKonfirmasi} judul={ui.ganti} deskripsi={ui.gantiIsi} labelBatal={ui.batalDialog} labelAksi={ui.ulang} onAksi={() => { s.ulang(); setKonfirmasi(false); }} />
    <Notifikasi aktif={aktif} pesan={pesan} progres={progresTeks} onTutup={() => s.setPesan(null)} labelTutup={ui.tutup} />
  </PanelLayar>;
}
