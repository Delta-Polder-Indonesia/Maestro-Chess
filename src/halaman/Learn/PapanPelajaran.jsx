import { useContext, useMemo } from "react";
import { Chess } from "chess.js";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { orientasiEfektif } from "../../modul/papan/geometri.js";
import { I18nContext } from "../../lib/i18n.jsx";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";
import { useBahasaPelajaran } from "./usePelajaran.js";

/**
 * Learn memakai fondasi interaksi papan yang sama dengan fitur lain. Hanya
 * aturan pelajaran dan umpan baliknya yang tetap menjadi milik fitur ini.
 */
export default function PapanPelajaran({
  fen,
  orientasi = "w",
  onLangkah,
  onMove,
  terkunci = false,
  petunjuk = null,
  kesalahan = null,
  sorotBenar = null,
  langkahAkhir = null,
  t: tProp,
  bahasa,
  aktif = true,
  preview = false,
  resetTanda,
}) {
  const config = useContext(ConfigContext);
  const konteksI18n = useContext(I18nContext);
  const bahasaHook = useBahasaPelajaran(bahasa);
  const t = tProp ?? bahasaHook.t;
  const orientasiVisual = orientasiEfektif(config?.boardOrientation?.[0], orientasi);
  const moveHighlight = config?.moveHighlight?.[0] ?? true;

  const game = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return null;
    }
  }, [fen]);

  // Papan bersama memakai kamus Teka-Teki untuk label petak/promosi. Learn
  // tetap memakai kamus pelajarannya sendiri untuk kunci `learn.*`.
  const tPapan = (key, options) => {
    const dariLearn = t(key, options);
    if (dariLearn !== key) return dariLearn;
    return konteksI18n?.t?.(key, options) ?? key;
  };
  const nilaiI18n = {
    t: tPapan,
    bahasa: bahasaHook.bahasa,
    setBahasa: konteksI18n?.setBahasa ?? (() => {}),
  };

  if (!game) {
    return <div role="alert" className="border border-border bg-backgroundBox p-4 text-sm text-foregroundGrey">{t("learn.invalidFen")}</div>;
  }

  const kirim = (intentAtauDari, to, promotion) => {
    if (!aktif || terkunci || preview) return;
    const intent = typeof intentAtauDari === "object" && intentAtauDari !== null
      ? intentAtauDari
      : { from: intentAtauDari, to, ...(promotion ? { promotion } : {}) };
    if (onLangkah) onLangkah(intent);
    else onMove?.(intent.from, intent.to, intent.promotion);
  };

  // Pertahankan kontrak data lama Learn sambil event tetap ditangani oleh
  // PapanInteraktif bersama (drag, klik, keyboard, dan panah kanan).
  const atributPetak = (square, info) => {
    const isHint = petunjuk?.from === square || petunjuk?.to === square;
    const isWrong = kesalahan?.from === square || kesalahan?.to === square;
    const isRight = sorotBenar?.from === square || sorotBenar?.to === square;
    const isLast = langkahAkhir?.from === square || langkahAkhir?.to === square;
    return {
      role: "gridcell",
      "data-uji": `petak-${square}`,
      "data-pilihan": info.dipilih ? "true" : undefined,
      "data-petunjuk": isHint ? "true" : undefined,
      "data-sorot-benar": isRight ? "true" : undefined,
      "data-kesalahan": isWrong ? "true" : undefined,
      "data-langkah-akhir": moveHighlight && isLast ? "true" : undefined,
      "data-legal": info.jadiSasaran ? "true" : undefined,
      "aria-selected": info.dipilih || undefined,
      // `terkunci` menolak langkah di controller bersama, tetapi jangan
      // menonaktifkan tombol petak: fokus keyboard harus tetap tersedia.
      // Preview/panel nonaktif memang statis dan tetap dinonaktifkan.
      disabled: preview || !aktif,
    };
  };

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[560px]"
      data-uji="papan-pelajaran"
      data-fen={fen}
      data-orientasi={orientasiVisual}
    >
      <I18nContext.Provider value={nilaiI18n}>
        <PapanTekaTeki
          fen={fen}
          pihak={orientasi}
          ukuran="100%"
          onLangkah={kirim}
          petunjuk={petunjuk}
          kesalahan={kesalahan}
          sorotBenar={sorotBenar}
          langkahAkhir={langkahAkhir}
          terkunci={terkunci || !aktif || preview}
          membeku={preview || !aktif}
          resetTanda={resetTanda ?? fen}
          atributPetak={atributPetak}
          atributPapan={{
            role: "grid",
            "aria-label": t("learn.papan"),
            "aria-rowcount": 8,
            "aria-colcount": 8,
          }}
        />
      </I18nContext.Provider>
    </div>
  );
}
