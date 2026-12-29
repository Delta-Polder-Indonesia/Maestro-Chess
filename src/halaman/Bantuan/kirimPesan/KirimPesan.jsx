import { useId } from "react";
import { Send } from "lucide-react";
import KartuDukungan from "./KartuDukungan.jsx";
import { teksKirimPesan } from "./teks.js";

const kelasInput = "w-full rounded-[6px] border border-border bg-backgroundBoxBox px-4 text-[13px] text-foreground placeholder:text-foregroundGrey focus:border-backgroundBoxBoxHighlightedHover focus:outline-none";

/** Pratinjau saja. Jangan menambahkan pengiriman sebelum layanan dan privasi ditetapkan. */
export default function KirimPesan({ bahasa }) {
  const ui = teksKirimPesan[bahasa === "en" ? "en" : "id"];
  const id = useId();
  return (
    <section className="mx-auto w-full max-w-[1000px] py-1" data-uji="bantuan-kirim-pesan">
      <header className="mb-5">
        <h2 className="text-lg font-bold text-foreground">{ui.judul}</h2>
        <p id={`${id}-status`} className="mt-2 text-[13px] leading-5 text-foregroundGrey">{ui.keterangan}</p>
      </header>
      <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,665px)_minmax(0,1fr)]">
      <form aria-label={ui.judul} aria-describedby={`${id}-status`} onSubmit={(event) => event.preventDefault()} className="min-w-0 space-y-5">
        <fieldset className="min-w-0">
          <legend className="mb-2 text-[13px] font-medium text-foreground">{ui.jenisLaporan}</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
            {ui.pilihanJenis.map((label, index) => (
              <label key={index} htmlFor={`${id}-jenis-${index}`} className="flex min-h-[46px] min-w-0 cursor-pointer items-center gap-2.5 rounded-[6px] border border-border bg-backgroundBoxBox px-3 py-2 text-[13px] leading-5 text-foreground focus-within:border-backgroundBoxBoxHighlightedHover">
                <input id={`${id}-jenis-${index}`} type="radio" name={`${id}-jenis-laporan`} value={["bug", "fitur", "lain"][index]} disabled className="h-4 w-4 shrink-0 accent-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50" />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="min-w-0">
            <label htmlFor={`${id}-subjek`} className="sr-only">{ui.subjek}</label>
            <input id={`${id}-subjek`} type="text" maxLength={200} placeholder={ui.subjek} disabled className={`${kelasInput} h-[46px] disabled:cursor-not-allowed disabled:opacity-50`} />
          </div>
          <div className="min-w-0">
            <label htmlFor={`${id}-surel`} className="sr-only">{ui.surel}</label>
            <input id={`${id}-surel`} type="email" autoComplete="email" maxLength={254} placeholder={ui.surel} disabled className={`${kelasInput} h-[46px] disabled:cursor-not-allowed disabled:opacity-50`} />
          </div>
        </div>
        <div>
          <label htmlFor={`${id}-pesan`} className="sr-only">{ui.pesan}</label>
          <textarea id={`${id}-pesan`} rows={6} maxLength={5000} placeholder={ui.pesan} disabled className={`${kelasInput} min-h-[155px] resize-y py-4 disabled:cursor-not-allowed disabled:opacity-50`} />
        </div>
        <div className="flex items-start gap-3">
          <input id={`${id}-privasi`} type="checkbox" disabled className="mt-0.5 h-4 w-4 shrink-0 cursor-not-allowed accent-backgroundBoxBoxHighlighted disabled:opacity-50" />
          <label htmlFor={`${id}-privasi`} className="text-xs leading-5 text-foregroundGrey">{ui.privasi}</label>
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          <button type="submit" disabled aria-disabled="true" className="inline-flex h-[44px] w-[160px] shrink-0 items-center justify-center gap-2.5 rounded-[6px] border border-border bg-backgroundBox text-[13px] font-medium text-foreground disabled:cursor-not-allowed disabled:opacity-50">
            <Send size={15} aria-hidden="true" /><span>{ui.kirim}</span>
          </button>
          <p className="text-xs leading-5 text-foregroundGrey">{ui.waktuBalasan}</p>
        </div>
      </form>
      <KartuDukungan ui={ui} />
      </div>
    </section>
  );
}
