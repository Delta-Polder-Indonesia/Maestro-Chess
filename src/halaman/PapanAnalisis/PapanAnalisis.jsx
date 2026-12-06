"use client";

import { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowDownUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCcw } from "lucide-react";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { mainkanSuaraLangkah } from "../../lib/suara.js";
import { tekanPanahTab } from "../../components/ui/navigasi/index.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";
import { posisiAwal, tambahLangkah, pgnPadaPosisi } from "./posisi.js";

const TAB = ["analisis", "database", "anotasi", "info"];
const SUB = ["engine", "report", "log"];
const tombolIkon = "grid h-9 min-w-9 place-items-center rounded border border-border bg-backgroundBoxBox text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted";

function useLebarPapan(ref, aktif) {
  const [lebar, setLebar] = useState(320);
  useLayoutEffect(() => {
    if (!aktif || !ref.current) return undefined;
    const el = ref.current;
    const ukur = () => { if (el.clientWidth) setLebar(Math.max(1, Math.min(640, el.clientWidth))); };
    ukur();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(ukur) : null;
    observer?.observe(el);
    window.addEventListener("resize", ukur);
    return () => { observer?.disconnect(); window.removeEventListener("resize", ukur); };
  }, [ref, aktif]);
  return lebar;
}

export default function PapanAnalisis({ aktif = true }) {
  const { t } = useI18n();
  const config = useContext(ConfigContext);
  const [riwayat, setRiwayat] = useState(posisiAwal);
  const [indeks, setIndeks] = useState(0);
  const [orientasi, setOrientasi] = useState("w");
  const [tab, setTab] = useState("analisis");
  const [sub, setSub] = useState("engine");
  const refPapan = useRef(null);
  const ukuran = useLebarPapan(refPapan, aktif);
  const id = useId();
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

  return <div className="mx-auto flex min-h-full w-full max-w-[1600px] flex-col gap-4 p-3 md:p-5 xl:flex-row xl:items-start xl:gap-6" data-uji="papan-analisis">
    <section aria-label={label("papan")} className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 xl:sticky xl:top-5 xl:min-h-[min(80vh,720px)]">
      <div className="flex w-full max-w-[640px] items-center justify-between text-xs text-foregroundGrey">
        <span className="font-medium text-foreground">{label("posisi")}</span>
        <span>{label(orientasi === "w" ? "putihBawah" : "hitamBawah")}</span>
      </div>
      <div ref={refPapan} className="w-full max-w-[640px]">
        <PapanTekaTeki fen={posisi.fen} pihak={orientasi} ukuran={ukuran} onLangkah={jalan} langkahAkhir={indeks ? posisi : null} langkahLuncur={indeks ? posisi : null} terkunci={false} />
      </div>
      <div className="flex w-full max-w-[640px] justify-end gap-2">
        <button type="button" className={tombolIkon} title={label("balik")} aria-label={label("balik")} onClick={() => setOrientasi((v) => v === "w" ? "b" : "w")}><ArrowDownUp size={16} /></button>
        <button type="button" className={tombolIkon} title={label("reset")} aria-label={label("reset")} onClick={() => { setRiwayat(posisiAwal()); setIndeks(0); }}><RotateCcw size={16} /></button>
      </div>
    </section>
    <aside className="flex min-w-0 w-full flex-col gap-3 xl:w-[500px] xl:shrink-0" aria-label={label("panel")}>
      <section className="overflow-hidden rounded-md border border-border bg-backgroundBox">
        <div role="tablist" aria-label={label("panel")} onKeyDown={tekanPanahTab} className="grid grid-cols-4 border-b border-border">
          {TAB.map((v) => <button key={v} type="button" role="tab" id={`${id}-${v}`} aria-controls={`${id}-panel`} aria-selected={tab === v} tabIndex={tab === v ? 0 : -1} onClick={() => setTab(v)} className={`min-w-0 border-b-2 px-1 py-3 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted sm:text-[13px] ${tab === v ? "border-backgroundBoxBoxHighlighted text-foreground" : "border-transparent text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"}`}>{label(v)}</button>)}
        </div>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${tab}`} tabIndex={0} className="min-h-[255px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted">
          {tab === "analisis" ? <div className="flex min-h-[255px]">
            <div className="min-w-0 flex-1 p-4">
              <div className="rounded border border-border bg-backgroundBoxDarker">
                <div className="flex items-center justify-between border-b border-border px-3 py-3"><span className="text-sm font-semibold text-foreground">{label(sub)}</span><span className="text-[11px] text-foregroundGrey">{label("belumTerhubung")}</span></div>
                <div className="px-3 py-8 text-center text-xs leading-5 text-foregroundGrey">{label(`${sub}Isi`)}</div>
              </div>
            </div>
            <div className="flex w-[78px] shrink-0 flex-col border-l border-border" aria-label={label("analisis")}>
              {SUB.map((v) => <button key={v} type="button" onClick={() => setSub(v)} aria-pressed={sub === v} className={`border-l-2 px-2 py-3 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted ${sub === v ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBox text-foreground" : "border-transparent text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"}`}>{label(v)}</button>)}
            </div>
          </div> : null}
          {tab === "database" || tab === "anotasi" ? <div className="p-5"><p className="text-sm font-semibold text-foreground">{label(tab)}</p><p className="mt-3 max-w-sm text-sm leading-6 text-foregroundGrey">{label(`${tab}Isi`)}</p></div> : null}
          {tab === "info" ? <div className="space-y-4 p-4"><div><label htmlFor={`${id}-fen`} className="mb-2 block text-xs font-semibold text-foreground">FEN</label><input id={`${id}-fen`} readOnly value={posisi.fen} className="w-full rounded border border-border bg-backgroundBoxDarker px-3 py-2 font-mono text-xs text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted" /></div><div><h3 className="mb-2 text-xs font-semibold text-foreground">PGN</h3><pre className="min-h-24 whitespace-pre-wrap break-words rounded border border-border bg-backgroundBoxDarker p-3 font-mono text-xs leading-5 text-foregroundGrey select-text">{pgnPadaPosisi(riwayat, indeks) || label("belumLangkah")}</pre></div></div> : null}
        </div>
      </section>
      <section className="flex min-h-[180px] flex-col overflow-hidden rounded-md border border-border bg-backgroundBox" aria-label={label("notasi")}>
        <div className="flex items-center justify-between border-b border-border px-4 py-3"><span className="text-sm font-semibold text-foreground">{label("notasi")}</span><span className="text-xs text-foregroundGrey">{indeks} / {riwayat.length - 1}</span></div>
        <div className="max-h-[210px] min-h-[125px] overflow-y-auto p-3">
          {riwayat.length === 1 ? <p className="px-1 py-4 text-xs leading-5 text-foregroundGrey">{label("petunjuk")}</p> : <div className="grid grid-cols-[2rem_1fr_1fr] gap-1 text-sm">{riwayat.slice(1).map((gerak, i) => <div key={i} className="contents">{i % 2 === 0 ? <span className="px-1 py-1.5 text-xs text-foregroundGrey">{Math.floor(i / 2) + 1}.</span> : null}<button type="button" onClick={() => navigasi(i + 1)} aria-current={indeks === i + 1 ? "step" : undefined} className={`rounded px-2 py-1.5 text-left font-mono text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted ${indeks === i + 1 ? "bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker" : "text-foreground hover:bg-backgroundBoxBoxHover"}`}>{gerak.san}</button></div>)}</div>}
        </div>
      </section>
      <nav aria-label={label("navigasi")} className="grid grid-cols-4 gap-2">
        {[[ChevronsLeft, "awal", 0], [ChevronLeft, "sebelum", indeks - 1], [ChevronRight, "sesudah", indeks + 1], [ChevronsRight, "akhir", riwayat.length - 1]].map(([Icon, nama, ke]) => <button key={nama} type="button" aria-label={label(nama)} title={label(nama)} disabled={nama === "awal" || nama === "sebelum" ? indeks === 0 : indeks === riwayat.length - 1} onClick={() => navigasi(ke)} className={tombolIkon}><Icon size={17} /></button>)}
      </nav>
      <p className="text-[11px] leading-4 text-foregroundGrey">{label("sementara")}</p>
    </aside>
  </div>;
}
