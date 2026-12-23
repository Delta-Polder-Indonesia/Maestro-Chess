import { useEffect, useId, useRef, useState } from "react";
import DialogFormulir from "../../components/ui/DialogFormulir.jsx";
import { TOMBOL_SEKUNDER, TOMBOL_UTAMA } from "./sumberKonstanta.js";

const KELAS_INPUT =
  "w-full rounded-[6px] border border-border bg-backgroundBox px-3 py-2 text-[13px] text-foreground placeholder:text-foregroundGrey focus:border-backgroundBoxBoxHighlighted focus:outline-none focus:ring-1 focus:ring-backgroundBoxBoxHighlighted disabled:opacity-50";

/** Form membuat metadata repertoar kosong, tanpa kartu atau jadwal latihan palsu. */
export default function RepertoarBaru({ t, kosong, aktif, sibuk, onBuat }) {
  const [terbuka, setTerbuka] = useState(kosong);
  const [nama, setNama] = useState("");
  const [warna, setWarna] = useState("w");
  const [galat, setGalat] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const input = useRef(null);
  const kunci = useRef(false);
  const hidup = useRef(false);
  useEffect(() => { hidup.current = true; return () => { hidup.current = false; }; }, []);
  const id = useId();
  async function buat(event) {
    event.preventDefault();
    if (!aktif || sibuk || kunci.current) return;
    if (!nama.trim()) { setGalat(t("papan.repertoarBaruWajib")); input.current?.focus(); return; }
    kunci.current = true; setMenyimpan(true); setGalat("");
    try {
      const berhasil = await onBuat(nama.trim(), warna);
      if (!hidup.current) return;
      if (berhasil) { setTerbuka(false); setNama(""); }
      else setGalat(t("papan.repertoarBaruGagal"));
    } catch { if (hidup.current) setGalat(t("papan.repertoarBaruGagal")); }
    finally { kunci.current = false; if (hidup.current) setMenyimpan(false); }
  }
  const terkunci = sibuk || menyimpan;
  return <>
    {!kosong && <div style={{ visibility: terbuka ? "hidden" : "visible" }} className="flex">
      <button type="button" onClick={() => setTerbuka(true)} disabled={!aktif || terkunci} className={TOMBOL_SEKUNDER}>{t("papan.repertoarBaruJudul")}</button>
    </div>}
    <DialogFormulir terbuka={aktif && terbuka} onTerbuka={setTerbuka} terkunci={terkunci} judul={t("papan.repertoarBaruJudul")} deskripsi={t("papan.repertoarBaruDeskripsi")} labelTutup={t("papan.repertoarTutup")} fokusAwal={input}>
        <form onSubmit={buat} className="space-y-4" aria-busy={menyimpan}>
          <div>
            <label htmlFor={`${id}-nama`} className="mb-1.5 block text-[13px] font-medium text-[#c1c2c5]">{t("papan.repertoarBaruNama")}</label>
            <input ref={input} id={`${id}-nama`} value={nama} maxLength={100} disabled={terkunci} onChange={(event) => { setNama(event.target.value); setGalat(""); }} placeholder={t("papan.repertoarBaruPlaceholder")} aria-invalid={Boolean(galat)} aria-describedby={galat ? `${id}-galat` : undefined} className={KELAS_INPUT} />
            {galat && <p id={`${id}-galat`} role="alert" className="mt-1 text-xs text-lossRed">{galat}</p>}
          </div>
          <fieldset disabled={terkunci}>
            <legend className="mb-1.5 text-[13px] font-medium text-[#c1c2c5]">{t("papan.repertoarBaruSisi")}</legend>
            <div className="grid grid-cols-2 rounded-[6px] border border-border bg-backgroundBox p-1">
              {[['w', 'papan.pvePutih'], ['b', 'papan.pveHitam']].map(([sisi, label]) => <label key={sisi} className={`relative cursor-pointer rounded-[4px] py-1.5 text-center text-[12px] font-semibold uppercase tracking-wider focus-within:outline focus-within:outline-2 focus-within:outline-backgroundBoxBoxHighlighted ${warna === sisi ? 'bg-backgroundBoxBoxHighlighted text-foregroundBlackDark shadow-sm' : 'text-foregroundGrey hover:text-foreground'}`}>
                <input type="radio" name={`${id}-sisi`} value={sisi} checked={warna === sisi} onChange={() => setWarna(sisi)} className="sr-only" />{t(label)}
              </label>)}
            </div>
          </fieldset>
          <div className="pt-1"><button type="submit" disabled={terkunci} className={`${TOMBOL_UTAMA} w-full px-4 py-2 text-[13px]`}>{t(menyimpan ? "papan.repertoarBaruMenyimpan" : "papan.repertoarBaruBuat")}</button></div>
        </form>
    </DialogFormulir>
  </>;
}
