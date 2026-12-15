import { useEffect, useId, useRef, useState } from "react";
import DialogFormulir from "../../components/ui/DialogFormulir.jsx";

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
    {!kosong && <div style={{ visibility: terbuka ? "hidden" : "visible" }} className="mb-4 flex justify-end">
      <button type="button" onClick={() => setTerbuka(true)} disabled={!aktif || terkunci} className="rounded-md bg-[#1971c2] px-4 py-2 text-sm font-medium text-white hover:bg-[#1864ab] disabled:opacity-50">{t("papan.repertoarBaruJudul")}</button>
    </div>}
    <DialogFormulir terbuka={aktif && terbuka} onTerbuka={setTerbuka} terkunci={terkunci} judul={t("papan.repertoarBaruJudul")} deskripsi={t("papan.repertoarBaruDeskripsi")} labelTutup={t("papan.repertoarTutup")} fokusAwal={input}>
        <form onSubmit={buat} className="space-y-4" aria-busy={menyimpan}>
          <div>
            <label htmlFor={`${id}-nama`} className="mb-1.5 block text-[13px] font-medium text-[#c1c2c5]">{t("papan.repertoarBaruNama")}</label>
            <input ref={input} id={`${id}-nama`} value={nama} maxLength={100} disabled={terkunci} onChange={(event) => { setNama(event.target.value); setGalat(""); }} placeholder={t("papan.repertoarBaruPlaceholder")} aria-invalid={Boolean(galat)} aria-describedby={galat ? `${id}-galat` : undefined} className="w-full rounded-[4px] border border-[#373a40] bg-[#25262b] px-3 py-2 text-[13px] text-white placeholder:text-[#5c5f66] focus:border-[#228be6] focus:outline-none focus:ring-1 focus:ring-[#228be6] disabled:opacity-50" />
            {galat && <p id={`${id}-galat`} role="alert" className="mt-1 text-xs text-red-400">{galat}</p>}
          </div>
          <fieldset disabled={terkunci}>
            <legend className="mb-1.5 text-[13px] font-medium text-[#c1c2c5]">{t("papan.repertoarBaruSisi")}</legend>
            <div className="grid grid-cols-2 rounded-[4px] border border-[#25262b] bg-[#141517] p-1">
              {[['w', 'papan.pvePutih'], ['b', 'papan.pveHitam']].map(([sisi, label]) => <label key={sisi} className={`relative cursor-pointer rounded-[3px] py-1.5 text-center text-[12px] font-semibold uppercase tracking-wider focus-within:outline focus-within:outline-2 focus-within:outline-[#228be6] ${warna === sisi ? 'bg-[#373a40] text-white shadow-sm' : 'text-[#909296] hover:text-[#c1c2c5]'}`}>
                <input type="radio" name={`${id}-sisi`} value={sisi} checked={warna === sisi} onChange={() => setWarna(sisi)} className="sr-only" />{t(label)}
              </label>)}
            </div>
          </fieldset>
          <div className="pt-1"><button type="submit" disabled={terkunci} className="w-full rounded-[4px] bg-[#1971c2] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1864ab] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#228be6] disabled:cursor-not-allowed disabled:opacity-50">{t(menyimpan ? "papan.repertoarBaruMenyimpan" : "papan.repertoarBaruBuat")}</button></div>
        </form>
    </DialogFormulir>
  </>;
}
