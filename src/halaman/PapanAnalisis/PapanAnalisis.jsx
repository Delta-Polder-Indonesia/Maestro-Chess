"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { ArrowDownUp, RotateCcw } from "lucide-react";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { mainkanSuaraLangkah } from "../../lib/suara.js";
import { PanelLayar } from "../../components/ui/index.js";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";
import { posisiAwal, tambahLangkah } from "./posisi.js";
import PanelAnalisis from "./PanelAnalisis.jsx";

const tombolIkon = "grid h-9 min-w-9 place-items-center rounded border border-border bg-backgroundBoxBox text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted";

export default function PapanAnalisis({ aktif = true }) {
  const { t } = useI18n();
  const config = useContext(ConfigContext);
  const [riwayat, setRiwayat] = useState(posisiAwal);
  const [indeks, setIndeks] = useState(0);
  const [orientasi, setOrientasi] = useState("w");
  const refPapan = useRef(null);
  const ukuran = useUkuranPapan(refPapan, aktif, 0);
  const posisi = riwayat[indeks];
  const label = (key) => t(`analisa.papanAnalisis.${key}`);

  function jalan(langkah) {
    const hasil = tambahLangkah(riwayat, indeks, langkah);
    if (!hasil) return;
    setRiwayat(hasil.riwayat);
    setIndeks(hasil.riwayat.length - 1);
    if (config?.boardSounds?.[0] ?? true) mainkanSuaraLangkah(hasil.hasil, hasil.game);
  }
  function navigasi(ke) { setIndeks(Math.max(0, Math.min(riwayat.length - 1, ke))); }
  useEffect(() => {
    if (!aktif) return undefined;
    function tekan(e) {
      if (e.defaultPrevented || e.target?.closest?.("input, textarea, select, [contenteditable=true], [role=dialog], [data-petak], [role=tablist]")) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); setIndeks((i) => Math.max(0, i - 1)); }
      else if (e.key === "ArrowRight") { e.preventDefault(); setIndeks((i) => Math.min(riwayat.length - 1, i + 1)); }
    }
    document.addEventListener("keydown", tekan);
    return () => document.removeEventListener("keydown", tekan);
  }, [aktif, riwayat.length]);

  return <PanelLayar>
  <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:overflow-hidden" data-uji="papan-analisis">
    <section aria-label={label("papan")} className="flex min-w-0 flex-col items-center gap-3 lg:min-h-0 lg:flex-1">
      <div className="flex w-full items-center justify-between text-xs text-foregroundGrey">
        <span className="font-medium text-foreground">{label("posisi")}</span>
        <span>{label(orientasi === "w" ? "putihBawah" : "hitamBawah")}</span>
      </div>
      <div ref={refPapan} className="flex aspect-square w-full items-start justify-center lg:aspect-auto lg:min-h-0 lg:flex-1">
        <PapanTekaTeki fen={posisi.fen} pihak={orientasi} ukuran={ukuran} onLangkah={jalan} langkahAkhir={indeks ? posisi : null} langkahLuncur={indeks ? posisi : null} terkunci={false} />
      </div>
      <div className="flex w-full justify-end gap-2">
        <button type="button" className={tombolIkon} title={label("balik")} aria-label={label("balik")} onClick={() => setOrientasi((v) => v === "w" ? "b" : "w")}><ArrowDownUp size={16} /></button>
        <button type="button" className={tombolIkon} title={label("reset")} aria-label={label("reset")} onClick={() => { setRiwayat(posisiAwal()); setIndeks(0); }}><RotateCcw size={16} /></button>
      </div>
    </section>
    <PanelAnalisis label={label} riwayat={riwayat} indeks={indeks} navigasi={navigasi} balik={() => setOrientasi((v) => v === "w" ? "b" : "w")} />
  </div>
  </PanelLayar>;
}
