import { useEffect, useId, useRef, useState } from "react";
import DialogFormulir from "../../../components/ui/DialogFormulir.jsx";

/**
 * Dialog "Repertoar baru" — struktur mengikuti CreateRepertoireModal En
 * Croissant (GPL-3.0: nama + pilihan warna Putih/Hitam), gaya & pola
 * formulir mengikuti repo (DialogFormulir, token warna).
 *
 * @param {object} p
 * @param {Function} p.t
 * @param {boolean} p.terbuka
 * @param {(buka: boolean) => void} p.onTerbuka
 * @param {boolean} [p.sibuk] layar sedang memuat/menyimpan lain
 * @param {(nama: string, warna: "w"|"b") => Promise<boolean>} p.onBuat
 */
export default function DialogRepertoarBaru({ t, terbuka, onTerbuka, sibuk = false, onBuat }) {
  const [nama, setNama] = useState("");
  const [warna, setWarna] = useState("w");
  const [galat, setGalat] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const input = useRef(null);
  const kunci = useRef(false);
  const hidup = useRef(false);
  const id = useId();

  useEffect(() => { hidup.current = true; return () => { hidup.current = false; }; }, []);
  useEffect(() => {
    if (!terbuka) return;
    setNama("");
    setWarna("w");
    setGalat("");
  }, [terbuka]);

  async function buat(event) {
    event.preventDefault();
    if (!terbuka || sibuk || kunci.current) return;
    if (!nama.trim()) {
      setGalat(t("repertoar.baru.namaWajib"));
      input.current?.focus();
      return;
    }
    kunci.current = true;
    setMenyimpan(true);
    setGalat("");
    try {
      const berhasil = await onBuat(nama.trim(), warna);
      if (!hidup.current) return;
      if (berhasil) {
        setNama("");
        onTerbuka(false);
      } else setGalat(t("repertoar.baru.gagal"));
    } catch {
      if (hidup.current) setGalat(t("repertoar.baru.gagal"));
    } finally {
      kunci.current = false;
      if (hidup.current) setMenyimpan(false);
    }
  }

  const terkunci = Boolean(sibuk || menyimpan);
  return (
    <DialogFormulir
      terbuka={terbuka}
      onTerbuka={onTerbuka}
      terkunci={terkunci}
      judul={t("repertoar.baru.judul")}
      deskripsi={t("repertoar.baru.judul")}
      labelTutup={t("repertoar.umum.tutup")}
      fokusAwal={input}
    >
      <form onSubmit={buat} className="space-y-4" aria-busy={menyimpan} data-uji="form-repertoar-baru">
        <div>
          <label htmlFor={`${id}-nama`} className="mb-1.5 block text-[13px] font-medium text-foregroundGrey">
            {t("repertoar.baru.nama")}
          </label>
          <input
            ref={input}
            id={`${id}-nama`}
            value={nama}
            maxLength={100}
            disabled={terkunci}
            onChange={(event) => { setNama(event.target.value); setGalat(""); }}
            placeholder={t("repertoar.baru.namaPlaceholder")}
            aria-invalid={Boolean(galat)}
            aria-describedby={galat ? `${id}-galat` : undefined}
            className="w-full rounded-borderRoundness border border-border bg-backgroundBoxDarker px-3 py-2 text-sm text-foreground placeholder:text-foregroundGrey focus:border-primary focus:outline-none disabled:opacity-50"
          />
          {galat && <p id={`${id}-galat`} role="alert" className="mt-1 text-xs text-red-400">{galat}</p>}
        </div>
        <fieldset disabled={terkunci}>
          <legend className="mb-1.5 text-[13px] font-medium text-foregroundGrey">
            {t("repertoar.baru.warna")}
          </legend>
          <div className="grid grid-cols-2 rounded-borderRoundness border border-border bg-backgroundBoxDarker p-1">
            {[["w", "repertoar.baru.putih"], ["b", "repertoar.baru.hitam"]].map(([sisi, kunciLabel]) => (
              <label
                key={sisi}
                className={`relative cursor-pointer rounded-borderRoundness py-1.5 text-center text-[12px] font-semibold uppercase tracking-wider focus-within:outline focus-within:outline-2 focus-within:outline-primary ${
                  warna === sisi ? "bg-backgroundBox text-foreground shadow-sm" : "text-foregroundGrey hover:text-foreground"
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-warna`}
                  value={sisi}
                  checked={warna === sisi}
                  onChange={() => setWarna(sisi)}
                  className="sr-only"
                />
                {t(kunciLabel)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="pt-1">
          <button
            type="submit"
            disabled={terkunci}
            className="w-full rounded-borderRoundness bg-primary px-4 py-2 text-sm font-bold text-background hover:bg-primaryHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("repertoar.baru.buat")}
          </button>
        </div>
      </form>
    </DialogFormulir>
  );
}
