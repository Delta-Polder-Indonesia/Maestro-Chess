import { useEffect, useRef } from "react";

export default function RiwayatHandBrain({ langkah, ui }) {
  const wadah = useRef(null);
  useEffect(() => {
    if (wadah.current) wadah.current.scrollTop = wadah.current.scrollHeight;
  }, [langkah.length]);
  return <section className="flex h-[176px] shrink-0 overflow-hidden rounded border border-border bg-backgroundBox" aria-label={ui.riwayat} data-uji="hand-brain-panel-riwayat">
    <div className="flex min-w-0 flex-1 flex-col">
      <h2 className="flex h-9 shrink-0 items-center border-b border-border px-3 text-[12.5px] font-medium text-foreground">{ui.riwayat}</h2>
      <div ref={wadah} className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {!langkah.length ? <p className="text-[13px] text-foregroundGrey">{ui.kosong}</p> : <ol className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[13px] text-foreground" data-uji="hand-brain-riwayat">
          {langkah.map((san, i) => <li key={i}>{i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ""}{san}</li>)}
        </ol>}
      </div>
    </div>
  </section>;
}
