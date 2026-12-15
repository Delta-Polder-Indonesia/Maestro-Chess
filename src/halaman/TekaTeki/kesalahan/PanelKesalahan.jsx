/**
 * Panel khusus mode Kesalahan Saya (My Mistakes) — ringkas, mengikuti
 * `PuzzleMistakes.tsx` di open-chess: judul + kemajuan `n / N`, satu blok
 * status, lalu hanya tombol yang dipakai per tahap.
 */
import { IkonCari } from "../../../components/svg/index.js";
import {
  KELAS_TOMBOL_SEKUNDER,
  KELAS_TOMBOL_UTAMA_PANEL,
  ringkasStatusPanel,
} from "../komponen/gayaPanelTekaTeki.js";
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";

export default function PanelKesalahan({ t, sesi, onAnalisa }) {
  const { soal, status, belumSelesai } = sesi;
  const daftar = sesi.kesalahan?.daftar ?? [];
  const indeks = sesi.kesalahan?.indeks ?? 0;
  const selesai = Boolean(sesi.kesalahan?.selesai);
  const sudahMaju = status === "benar";
  const indeksTampil = sudahMaju ? Math.max(0, indeks - 1) : indeks;
  const adaBerikutnya = sudahMaju ? indeks < daftar.length : indeks + 1 < daftar.length;
  const nomor = daftar.length ? Math.min(indeksTampil + 1, daftar.length) : 0;
  const { tampilkanGiliran, judulStatus } = ringkasStatusPanel({ t, soal, status });

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <IkonCari className="h-5 w-5 shrink-0" stroke="#81b64c" strokeWidth={2} />
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.mode.kesalahan")}
        </h2>
        {daftar.length ? (
          <span className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
            {nomor} / {daftar.length}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-4 p-4">
        <div className="flex min-h-[56px] items-center gap-2.5 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
          {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
          <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
            {judulStatus}
          </p>
        </div>

        <p className="text-[11px] text-foregroundGrey">
          {t("tekaTeki.panel.terbaik")}: <span className="font-mono text-foreground">{sesi.kesalahan?.terbaik ?? 0}</span>
        </p>

        {!selesai && belumSelesai ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={sesi.ambilPetunjuk}
              disabled={!soal || sesi.solusiBerjalan}
              className={KELAS_TOMBOL_SEKUNDER}
            >
              {t("tekaTeki.panel.petunjuk")}
            </button>
            <button
              type="button"
              onClick={sesi.lihatSolusi}
              disabled={!soal || sesi.solusiBerjalan}
              className={KELAS_TOMBOL_SEKUNDER}
            >
              {t("tekaTeki.panel.lihatSolusi")}
            </button>
          </div>
        ) : status === "benar" && adaBerikutnya ? (
          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={sesi.soalBaru} className={KELAS_TOMBOL_UTAMA_PANEL}>
              {t("tekaTeki.panel.soalBerikutnya")}
            </button>
            <button type="button" onClick={sesi.ulangSoal} className={KELAS_TOMBOL_SEKUNDER}>
              {t("tekaTeki.panel.ulangSoal")}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={sesi.mulaiUlangKesalahan} className={KELAS_TOMBOL_UTAMA_PANEL}>
              {t("tekaTeki.panel.mainLagi")}
            </button>
            <button type="button" onClick={onAnalisa} disabled={!soal || sesi.solusiBerjalan} className={KELAS_TOMBOL_SEKUNDER}>
              {t("tekaTeki.panel.analisaPosisi")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
