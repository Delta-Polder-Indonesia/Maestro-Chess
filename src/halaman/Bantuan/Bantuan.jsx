import { useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { PanelLayar } from "../../components/ui/index.js";
import { useI18n } from "../../lib/i18n.jsx";
import { kelompokBantuan } from "./data/index.js";
import { antarmuka } from "./data/antarmuka.js";
import KirimPesan from "./kirimPesan/KirimPesan.jsx";
import { teksKirimPesan } from "./kirimPesan/teks.js";
import MenuBantuan from "./komponen/MenuBantuan.jsx";
import ArtikelBantuan from "./komponen/ArtikelBantuan.jsx";

export default function Bantuan() {
  const { bahasa: pilihanBahasa } = useI18n();
  const bahasa = pilihanBahasa === "en" ? "en" : "id";
  const ui = antarmuka[bahasa];
  const awalan = useId();
  const konten = useRef(null);
  const [aktif, setAktif] = useState("papan-mulai");
  const [terbuka, setTerbuka] = useState(["papan"]);
  const [menuMobile, setMenuMobile] = useState(false);
  const [pencarian, setPencarian] = useState("");
  const semua = kelompokBantuan.flatMap((g) => g.artikel);
  const artikel = semua.find((a) => a.id === aktif) ?? semua[0];
  const kueri = pencarian.trim().toLocaleLowerCase(bahasa);
  const hasil = kueri ? semua.filter((a) => [a.judul[bahasa], a.ringkasan[bahasa], ...a.langkah[bahasa], ...a.catatan[bahasa]].join(" ").toLocaleLowerCase(bahasa).includes(kueri)) : [];
  function pilih(id) {
    setAktif(id);
    setPencarian("");
    setMenuMobile(false);
    const grup = kelompokBantuan.find((g) => g.artikel.some((a) => a.id === id));
    if (grup) setTerbuka((lama) => lama.includes(grup.id) ? lama : [...lama, grup.id]);
    if (konten.current) { konten.current.scrollTop = 0; konten.current.focus(); }
  }
  return (
    <PanelLayar kepalaRapat kepalaRapatPb="pb-1 sm:pb-2" judul={ui.judul}>
      <div className="-mr-3 flex min-h-0 flex-1 flex-col overflow-hidden sm:-mr-5 sm:grid sm:grid-cols-[200px_minmax(0,1fr)] sm:grid-rows-[auto_minmax(0,1fr)]" data-uji="bantuan-halaman">
        <div className="shrink-0 px-1 pb-2 pt-1 sm:col-start-1 sm:row-start-1 sm:px-0">
          <div className="relative w-full sm:w-[200px]">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foregroundGrey" />
            <input type="search" value={pencarian} onChange={(e) => setPencarian(e.target.value)} onKeyDownCapture={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setPencarian(""); } }} aria-label={ui.cari} placeholder={ui.cari}
              className="h-[34px] w-full rounded-[4px] border border-border bg-backgroundBoxBox pl-9 pr-3 text-[13px] text-foreground placeholder:text-foregroundGrey focus:border-backgroundBoxBoxHighlightedHover focus:outline-none" />
          </div>
        </div>
        <button type="button" className="shrink-0 border-b border-border px-3 py-2 text-left text-[13px] text-foreground sm:hidden" aria-expanded={menuMobile} aria-controls={`${awalan}-menu`} onClick={() => setMenuMobile(!menuMobile)}>{menuMobile ? ui.tutup : ui.buka}</button>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden pt-1 sm:contents">
          <div id={`${awalan}-menu`} className={`${menuMobile ? "flex" : "hidden"} min-h-0 shrink-0 sm:col-start-1 sm:row-start-2 sm:flex sm:overflow-hidden`}>
            <MenuBantuan kelompok={kelompokBantuan} bahasa={bahasa} aktif={kueri ? null : aktif} terbuka={terbuka} setTerbuka={setTerbuka} onPilih={pilih} awalan={awalan} label={ui.kategori} labelPesan={teksKirimPesan[bahasa].judul} />
          </div>
          <div ref={konten} tabIndex={-1} aria-label={ui.judul} className="min-h-0 min-w-0 flex-1 overflow-y-auto pb-4 pl-1 pr-3 pt-3 focus-visible:outline-none sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:pl-4 sm:pr-5 sm:pt-1 [scrollbar-gutter:stable]" data-uji="bantuan-konten">
            {kueri ? <section><h2 className="mb-3 text-sm font-bold text-foreground">{ui.hasil}</h2><p role="status" className="mb-3 text-xs text-foregroundGrey">{hasil.length}</p>{hasil.length ? <ul className="space-y-2">{hasil.map((a) => <li key={a.id}><button type="button" onClick={() => pilih(a.id)} className="w-full rounded-[6px] border-2 border-border bg-backgroundBox px-4 py-3 text-left text-[13px] text-foreground hover:text-backgroundBoxBoxHighlightedHover">{a.judul[bahasa]}</button></li>)}</ul> : <p className="text-sm text-foregroundGrey">{ui.kosong}</p>}</section> : aktif !== "kirim-pesan" ? <ArtikelBantuan artikel={artikel} bahasa={bahasa} ui={ui} /> : null}
            <div hidden={Boolean(kueri) || aktif !== "kirim-pesan"}><KirimPesan bahasa={bahasa} /></div>
          </div>
        </div>
      </div>
    </PanelLayar>
  );
}
