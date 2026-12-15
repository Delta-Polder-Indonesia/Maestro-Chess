import { useContext, useMemo, useRef, useState } from "react";
import { PanelLayar } from "../../components/ui/index.js";
import DialogKonfirmasi from "../../components/ui/DialogKonfirmasi.jsx";
import Notifikasi from "../../components/ui/Notifikasi.jsx";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { mainkanSuara, mainkanSuaraLangkah, SUARA } from "../../lib/suara.js";
import { buatPartai, langkahDiizinkan, mainkanLangkah, papanDariLangkah, statusPartai } from "./handBrainLogika.js";
import { teksHandBrain } from "./teks.js";
import PapanHandBrain from "./PapanHandBrain.jsx";
import RiwayatHandBrain from "./RiwayatHandBrain.jsx";
import UndianHandBrain from "./UndianHandBrain.jsx";

const kelasTombol = "inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#95c75e] px-[18px] py-0 text-xl font-bold leading-[29px] text-white transition-colors hover:bg-[#81b64c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-borderHighlighted disabled:cursor-not-allowed disabled:opacity-50";
export default function HandBrain({ aktif = true }) {
  const { bahasa } = useI18n(); const ui = teksHandBrain[bahasa === "en" ? "en" : "id"];
  const config = useContext(ConfigContext);
  const suaraAktif = config?.boardSounds?.[0] ?? true;
  const [dimulai, setDimulai] = useState(false);
  const dimulaiRef = useRef(false);
  const [partai, setPartai] = useState(() => buatPartai());
  const ref = useRef(partai);
  const [nomorPartai, setNomorPartai] = useState(0);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [pesan, setPesan] = useState(null);
  const papan = useMemo(() => papanDariLangkah(partai.langkah), [partai.langkah]);
  const riwayat = useMemo(() => papan.history(), [papan]);
  const terakhir = useMemo(() => papan.history({ verbose: true }).at(-1), [papan]);
  const akhir = useMemo(() => terakhir ? { from: terakhir.from, to: terakhir.to } : null, [terakhir]);
  const legal = useMemo(() => langkahDiizinkan(partai), [partai]);
  const status = statusPartai(papan);
  const warna = (w) => w === "w" ? ui.putih : ui.hitam;
  const statusTeks = status.selesai ? status.pemenang ? `${warna(status.pemenang)} ${ui.menang}` : ui.seri : `${ui.giliran} ${warna(papan.turn())}${papan.isCheck() ? ` · ${ui.skak}` : ""}`;
  const notifikasi = useMemo(() => pesan ? { teks: pesan.kunci === "jenis" ? `${ui.salahJenis} ${ui.jenis[pesan.jenis]}.` : ui.ilegal, jenis: "gagal" } : null, [pesan, ui]);
  function salahJenis() {
    if (!aktif || !dimulaiRef.current) return;
    setPesan({ kunci: "jenis", jenis: ref.current.jenis });
    if (suaraAktif) mainkanSuara(SUARA.ilegal);
  }
  function jalan(from, to) {
    if (!aktif || !dimulaiRef.current) return;
    const hasil = mainkanLangkah(ref.current, from, to);
    if (!hasil.ok) {
      if (hasil.alasan === "selesai") return;
      if (hasil.alasan === "jenis") salahJenis();
      else { setPesan({ kunci: "ilegal" }); if (suaraAktif) mainkanSuara(SUARA.ilegal); }
      return;
    }
    // Ref berubah sebelum render supaya callback ganda tidak memainkan posisi lama.
    ref.current = hasil.partai; setPartai(hasil.partai); setPesan(null);
    if (suaraAktif) {
      const sesudah = papanDariLangkah(hasil.partai.langkah);
      mainkanSuaraLangkah(sesudah.history({ verbose: true }).at(-1), sesudah);
    }
  }
  function baru() {
    if (!aktif || !dimulaiRef.current) return;
    const mulai = buatPartai(); ref.current = mulai; setPartai(mulai);
    setNomorPartai((n) => n + 1); setPesan(null); setKonfirmasi(false);
    if (suaraAktif) mainkanSuara(SUARA.mulai);
  }
  function mulai() {
    if (!aktif || dimulaiRef.current) return;
    dimulaiRef.current = true; setDimulai(true); baru();
  }
  return <PanelLayar>
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:gap-5 lg:overflow-hidden" data-uji="hand-brain-halaman">
      <PapanHandBrain key={nomorPartai} papan={papan} jenis={partai.jenis} langkah={legal} akhir={akhir} aktif={aktif && !konfirmasi} selesai={!dimulai || status.selesai} onLangkah={jalan} onSalahJenis={salahJenis} />
      <div className="flex w-full min-w-0 shrink-0 flex-col gap-2.5 lg:min-h-0 lg:min-w-[340px] lg:flex-1 lg:aspect-square lg:self-start lg:max-h-[min(100%,800px)]">
      {!dimulai ? <aside className="min-h-0 min-w-0 space-y-5 overflow-y-auto rounded-[6px] border border-border bg-backgroundBox p-4 lg:flex-1" data-uji="hand-brain-pengantar">
        <h2 className="text-sm font-semibold text-foreground">{ui.caraMain}</h2>
        <p className="text-[13px] leading-5 text-foregroundGrey">{ui.deskripsi}</p>
        <hr className="border-0 border-t border-border" />
        <ol className="list-decimal space-y-3 pl-5 text-[13px] leading-5 text-foreground">
          {ui.langkahMain.map((teks) => <li key={teks}>{teks}</li>)}
        </ol>
        <p className="text-xs leading-5 text-foregroundGrey">{ui.lokal}</p>
        <button type="button" disabled={!aktif} className={kelasTombol} onClick={mulai}>{ui.mulai}</button>
      </aside> : <>
      <aside className="min-h-0 min-w-0 space-y-5 lg:flex-1 lg:overflow-y-auto lg:[scrollbar-gutter:stable] rounded-[6px] border border-border bg-backgroundBox p-4">
        {status.selesai ? <p role="status" className="text-sm font-semibold text-foreground" data-uji="hand-brain-status">{statusTeks}</p> : <p className="text-sm text-foregroundGrey">{ui.undian}</p>}
        {!status.selesai ? <UndianHandBrain statusTeks={statusTeks} jenis={partai.jenis} warna={papan.turn()} setBidak={config?.pieceSet?.[0] ?? "cburnett"} ui={ui} /> : null}
      </aside>
        <RiwayatHandBrain langkah={riwayat} ui={ui} />
        <div className="shrink-0">
        <button type="button" disabled={!aktif} className={kelasTombol} onClick={() => { if (!aktif) return; if (partai.langkah.length) setKonfirmasi(true); else baru(); }}>{ui.baru}</button>
        </div>
      </>}
      </div>
    </div>
    <DialogKonfirmasi terbuka={aktif && konfirmasi} onTerbuka={setKonfirmasi} judul={ui.konfirmasi} deskripsi={ui.konfirmasiIsi} labelBatal={ui.batal} labelAksi={ui.baru} onAksi={baru} />
    <Notifikasi aktif={aktif} pesan={notifikasi} onTutup={() => setPesan(null)} labelTutup={ui.tutup} />
  </PanelLayar>;
}
