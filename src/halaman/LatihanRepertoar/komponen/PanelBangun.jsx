/**
 * Tab "Bangun" — struktur mengikuti RepertoireInfo En Croissant (GPL-3.0:
 * ide/aturan saja, kode ditulis ulang): peringatan posisi sebelum awal,
 * tandai posisi awal, mulai cepat (preset), daftar langkah di posisi ini,
 * dan bilah statistik pohon.
 *
 * Tanpa basis data referensi: kolom cokupan/hasil W-D-B/lompatan celah dari
 * EC tidak dipakai (lingkup "Build ringan"), daftar langkah diambil dari
 * pohon repertoar sendiri.
 */
import {
  Check,
  IkonAwalPartai,
  IkonChevronKanan,
  IkonPeriksa,
} from "../../../components/svg/index.js";
import {
  anakPada,
  awalan,
  notasiLangkah,
  statistikPohon,
} from "../logika/pohonRepertoar.js";
import { giliran } from "../logika/deckLogika.js";

/** Mulai cepat persis daftar preset EC (nama pembukaan tetap Latin). */
const MULAI_CEPAT = {
  w: [
    { nama: "Italian Game", langkah: ["e4", "e5", "Nf3", "Nc6", "Bc4"] },
    { nama: "Ruy Lopez", langkah: ["e4", "e5", "Nf3", "Nc6", "Bb5"] },
    { nama: "Catalan", langkah: ["d4", "Nf6", "c4", "e6", "g3"] },
  ],
  b: [
    { nama: "French Defense", langkah: ["e4", "e6", "d4", "d5"] },
    { nama: "King's Indian", langkah: ["d4", "Nf6", "c4", "g6"] },
    {
      nama: "Najdorf",
      langkah: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
    },
  ],
};

/**
 * @param {object} p
 * @param {Function} p.t
 * @param {object} p.repertoar rekaman aktif {pohon, awal, warna}
 * @param {number[]} p.lintasan jalur posisi di papan
 * @param {string} p.fen posisi di papan
 * @param {(jalur: number[]) => void} p.onPilihJalur buka langkah dari daftar
 * @param {() => void} p.onKeAwal "Go to Start position"
 * @param {() => void} p.onJadikanAwal "Set as Start"
 * @param {(langkah: string[]) => void} p.onPreset terapkan mulai cepat
 */
export default function PanelBangun({
  t,
  repertoar,
  lintasan,
  fen,
  onPilihJalur,
  onKeAwal,
  onJadikanAwal,
  onPreset,
}) {
  const { pohon, awal, warna } = repertoar;
  const anak = anakPada(pohon, lintasan);
  const giliranSekarang = giliran(fen);
  const giliranSaya = giliranSekarang === warna;
  const kosongPohon = pohon.anak.length === 0;
  const adaAwal = Array.isArray(awal) && awal.length > 0;
  const sebelumAwal =
    adaAwal && lintasan.length < awal.length && awalan(lintasan, awal);
  const statistik = statistikPohon(pohon);

  return (
    <div data-uji="panel-bangun" className="flex h-full flex-col gap-3 overflow-y-auto p-3">
      {sebelumAwal && (
        <div className="rounded-borderRoundness border border-border bg-backgroundBox p-3">
          <p className="text-xs text-foregroundGrey">{t("repertoar.bangun.sebelumAwal")}</p>
          <button
            type="button"
            onClick={onKeAwal}
            className="mt-2 flex items-center gap-1.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-backgroundBoxHover"
          >
            <IkonAwalPartai className="h-3.5 w-3.5" />
            {t("repertoar.bangun.keAwal")}
          </button>
        </div>
      )}

      {!adaAwal && !kosongPohon && (
        <div className="rounded-borderRoundness border border-border bg-backgroundBox p-3">
          <p className="text-xs text-foregroundGrey">{t("repertoar.bangun.tandaiAwal")}</p>
          <button
            type="button"
            onClick={onJadikanAwal}
            className="mt-2 flex items-center gap-1.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-backgroundBoxHover"
          >
            <IkonPeriksa className="h-3.5 w-3.5" />
            {t("repertoar.bangun.jadikanAwal")}
          </button>
        </div>
      )}

      {kosongPohon && lintasan.length === 0 && (
        <div className="rounded-borderRoundness border border-border bg-backgroundBox p-3">
          <p className="text-sm font-semibold text-foreground">{t("repertoar.bangun.awalCepat")}</p>
          <p className="mt-1 text-xs text-foregroundGrey">{t("repertoar.bangun.awalCepatDesk")}</p>
          <div className="mt-2 flex flex-col gap-1">
            {MULAI_CEPAT[warna].map((preset) => (
              <button
                key={preset.nama}
                type="button"
                onClick={() => onPreset(preset.langkah)}
                className="rounded-borderRoundness border border-border bg-backgroundBoxDarker px-2.5 py-1.5 text-left text-xs font-medium text-foreground hover:bg-backgroundBoxHover"
              >
                {preset.nama}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="min-h-0 flex-1">
        {anak.length > 0 ? (
          <>
            <p className="mb-1 px-1 text-xs font-semibold text-foregroundGrey">
              {t(giliranSaya ? "repertoar.bangun.langkahAnda" : "repertoar.bangun.langkahLawan")}
            </p>
            <div className="flex flex-col">
              {anak.map((a, i) => (
                <button
                  key={`${a.uci}-${i}`}
                  type="button"
                  onClick={() => onPilihJalur([...lintasan, i])}
                  className="flex w-full items-center justify-between gap-2 border-b border-border px-2 py-2.5 text-left hover:bg-backgroundBoxHover"
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm font-bold text-foreground">
                    <span className="truncate">{notasiLangkah(a.fen, a.san)}</span>
                    <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  </span>
                  <IkonChevronKanan className="h-4 w-4 shrink-0 text-foregroundGrey" aria-hidden="true" />
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="px-2 py-6 text-center text-sm text-foregroundGrey">
            {t("repertoar.bangun.tanpaAnak")}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2 text-xs text-foregroundGrey">
        <span>{t("repertoar.bangun.variasi")}: {statistik.variasi}</span>
        <span>{t("repertoar.bangun.kedalaman")}: {statistik.kedalaman}</span>
        <span>{t("repertoar.bangun.totalLangkah")}: {statistik.total}</span>
      </div>
    </div>
  );
}
