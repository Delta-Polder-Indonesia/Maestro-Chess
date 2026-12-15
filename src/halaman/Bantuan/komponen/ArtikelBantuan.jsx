import { URL_REPO } from "../../../lib/repo.js";

export default function ArtikelBantuan({ artikel, bahasa, ui }) {
  return (
    <article className="rounded-[6px] border-2 border-border bg-backgroundBox" data-uji="bantuan-artikel">
      <header className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-bold text-foreground">{artikel.judul[bahasa]}</h2>
        <p className="mt-1 text-[13px] leading-6 text-foregroundGrey">{artikel.ringkasan[bahasa]}</p>
      </header>
      <div className="space-y-5 px-4 py-4 text-[13px] leading-6 text-foreground">
        <section><h3 className="mb-2 text-sm font-bold">{ui.langkah}</h3><ol className="list-decimal space-y-2 pl-5">{artikel.langkah[bahasa].map((teks) => <li key={teks}>{teks}</li>)}</ol></section>
        <section><h3 className="mb-2 text-sm font-bold">{ui.catatan}</h3><ul className="list-disc space-y-2 pl-5 text-foregroundGrey">{artikel.catatan[bahasa].map((teks) => <li key={teks}>{teks}</li>)}</ul></section>
        {artikel.id.startsWith("dukungan-") && <a href={`${URL_REPO}/issues`} target="_blank" rel="noopener noreferrer" className="inline-block font-medium text-foreground underline hover:text-backgroundBoxBoxHighlightedHover">{ui.laporan}</a>}
      </div>
    </article>
  );
}
