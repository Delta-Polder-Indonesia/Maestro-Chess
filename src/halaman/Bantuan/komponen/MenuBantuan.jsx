import { ChevronDown } from "lucide-react";

export default function MenuBantuan({ kelompok, bahasa, aktif, terbuka, setTerbuka, onPilih, awalan, label, labelPesan }) {
  return (
    <nav aria-label={label} className="flex max-h-[35vh] w-full shrink-0 flex-col overflow-y-auto border-b border-border sm:max-h-none sm:w-[200px] sm:border-b-0 sm:border-r sm:pl-1" data-uji="bantuan-menu">
      {kelompok.map((grup) => {
        const id = `${awalan}-${grup.id}`;
        const dibuka = terbuka.includes(grup.id);
        return <div key={grup.id}>
          <button type="button" aria-expanded={dibuka} aria-controls={id} onClick={() => setTerbuka((lama) => lama.includes(grup.id) ? lama.filter((g) => g !== grup.id) : [...lama, grup.id])}
            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[14px] font-semibold leading-5 text-foregroundGrey transition-colors hover:bg-backgroundBoxBox hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted">
            <span>{grup.judul[bahasa]}</span><ChevronDown size={14} aria-hidden="true" className={`shrink-0 transition-transform motion-reduce:transition-none ${dibuka ? "" : "-rotate-90"}`} />
          </button>
          <div id={id} hidden={!dibuka}>
            {grup.artikel.map((artikel) => <button key={artikel.id} type="button" aria-current={aktif === artikel.id ? "page" : undefined} onClick={() => onPilih(artikel.id)}
              className={`relative block w-full py-2 pl-5 pr-3 text-left text-[13px] leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted ${aktif === artikel.id ? "font-medium text-backgroundBoxBoxHighlighted" : "text-foregroundGrey hover:bg-backgroundBoxBox hover:text-foreground"}`}>
              {artikel.judul[bahasa]}
              {aktif === artikel.id && <span aria-hidden="true" className="absolute bottom-0 right-0 top-0 w-[2px] bg-backgroundBoxBoxHighlighted" />}
            </button>)}
          </div>
        </div>;
      })}
      <button type="button" aria-current={aktif === "kirim-pesan" ? "page" : undefined} onClick={() => onPilih("kirim-pesan")}
        className={`relative block w-full px-3 py-2.5 text-left text-[14px] font-semibold leading-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted ${aktif === "kirim-pesan" ? "text-backgroundBoxBoxHighlighted" : "text-foregroundGrey hover:bg-backgroundBoxBox hover:text-foreground"}`}>
        {labelPesan}
        {aktif === "kirim-pesan" && <span aria-hidden="true" className="absolute bottom-0 right-0 top-0 w-[2px] bg-backgroundBoxBoxHighlighted" />}
      </button>
    </nav>
  );
}
