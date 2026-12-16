import { useEffect, useId, useRef, useState } from "react";
import DialogFormulir from "../../components/ui/DialogFormulir.jsx";

/** Dialog "Buat | Masuk" gaya login: buat repertoar baru, atau masuk ke
 * repertoar yang sudah ada (satu nama = satu akun repertoar). */
export default function RepertoarBaru({ t, terbuka, onTerbuka, aktif = true, sibuk = false, repertoar = [], onBuat, onMasuk }) {
  const [nama, setNama] = useState("");
  const [warna, setWarna] = useState("w");
  const [galat, setGalat] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const input = useRef(null);
  const kunci = useRef(false);
  const hidup = useRef(false);
  useEffect(() => {
    hidup.current = true;
    return () => { hidup.current = false; };
  }, []);
  const id = useId();

  async function buat(event) {
    event.preventDefault();
    if (!aktif || sibuk || kunci.current) return;
    if (!nama.trim()) {
      setGalat(t("papan.repertoarBaruWajib"));
      input.current?.focus();
      return;
    }
    const kunciNama = nama.trim().toLowerCase();
    // Nama unik (case-insensitive) — membuat Masuk tetap tidak ambigu.
    if (repertoar.some((item) => String(item.nama).trim().toLowerCase() === kunciNama)) {
      setGalat(t("papan.repertoarBaruSama"));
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
        onTerbuka?.(false);
        setNama("");
      } else {
        setGalat(t("papan.repertoarBaruGagal"));
      }
    } catch {
      if (hidup.current) setGalat(t("papan.repertoarBaruGagal"));
    } finally {
      kunci.current = false;
      if (hidup.current) setMenyimpan(false);
    }
  }

  function masuk() {
    if (!aktif || sibuk || kunci.current) return;
    const kunciNama = nama.trim().toLowerCase();
    if (!kunciNama) {
      setGalat(t("papan.repertoarBaruWajib"));
      input.current?.focus();
      return;
    }
    const cocok = repertoar.find((item) => String(item.nama).trim().toLowerCase() === kunciNama);
    if (!cocok) {
      setGalat(t("papan.repertoarBaruTidakDitemukan"));
      input.current?.focus();
      return;
    }
    setGalat("");
    setNama("");
    onMasuk?.(cocok.id);
    onTerbuka?.(false);
  }

  const terkunci = sibuk || menyimpan;
  return (
    <DialogFormulir
      terbuka={aktif && terbuka}
      onTerbuka={onTerbuka}
      terkunci={terkunci}
      judul={t("papan.repertoarBaruJudul")}
      deskripsi={t("papan.repertoarBaruDeskripsi")}
      fokusAwal={input}
      tutupKlikLuarKosong={!nama.trim() && !menyimpan}
    >
      <form onSubmit={buat} className="space-y-4" aria-busy={menyimpan}>
        <div>
          <label htmlFor={`${id}-nama`} className="mb-1 block text-[12px] font-semibold text-gray-300">
            {t("papan.repertoarBaruNama")}
          </label>
          <input
            ref={input}
            id={`${id}-nama`}
            list={`${id}-saran`}
            value={nama}
            maxLength={100}
            aria-invalid={galat ? true : undefined}
            aria-describedby={galat ? `${id}-galat` : undefined}
            disabled={terkunci}
            onChange={(e) => { setNama(e.target.value); if (galat) setGalat(""); }}
            placeholder={t("papan.repertoarBaruPlaceholder")}
            className="w-full rounded-[4px] border border-[#373a40] bg-[#25262b] px-3 py-2 text-[13px] text-[#c1c2c5] outline-none transition focus:border-[#1971c2] focus:ring-1 focus:ring-[#1971c2]"
          />
          <datalist id={`${id}-saran`}>
            {repertoar.map((item) => <option key={item.id} value={item.nama} />)}
          </datalist>
          {galat && (
            <p id={`${id}-galat`} role="alert" className="mt-1.5 text-[12px] text-[#ff6b6b]">
              {galat}
            </p>
          )}
        </div>
        <fieldset disabled={terkunci} className="space-y-2">
          <legend className="mb-1 text-[12px] font-semibold text-gray-300">{t("papan.repertoarBaruSisi")}</legend>
          <div className="flex gap-4">
            <label className="flex items-center gap-1.5 text-[13px] text-[#c1c2c5]">
              <input type="radio" name={`${id}-warna`} value="w" checked={warna === "w"} onChange={() => setWarna("w")} />
              {t("papan.pvePutih")}
            </label>
            <label className="flex items-center gap-1.5 text-[13px] text-[#c1c2c5]">
              <input type="radio" name={`${id}-warna`} value="b" checked={warna === "b"} onChange={() => setWarna("b")} />
              {t("papan.pveHitam")}
            </label>
          </div>
        </fieldset>
        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={terkunci}
            className="flex-1 rounded-[4px] bg-[#1971c2] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#1864ab] focus:outline-none focus:ring-2 focus:ring-[#1971c2]/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t(menyimpan ? "papan.repertoarBaruMenyimpan" : "papan.repertoarBaruBuat")}
          </button>
          <button
            type="button"
            onClick={masuk}
            disabled={terkunci || !repertoar.length}
            title={!repertoar.length ? t("papan.repertoarKosongJudul") : undefined}
            className="flex-1 rounded-[4px] border border-[#373a40] bg-[#25262b] px-4 py-2 text-[13px] font-medium text-[#c1c2c5] transition hover:border-[#1971c2] hover:text-white focus:outline-none focus:ring-2 focus:ring-[#1971c2]/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t("papan.repertoarBaruMasuk")}
          </button>
        </div>
      </form>
    </DialogFormulir>
  );
}
