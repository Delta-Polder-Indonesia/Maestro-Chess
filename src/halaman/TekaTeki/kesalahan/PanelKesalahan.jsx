/**
 * Panel khusus mode Kesalahan Saya (My Mistakes) — ringkas, mengikuti
 * `PuzzleMistakes.tsx` di open-chess: judul + kemajuan `n / N`, satu blok
 * status, lalu hanya tombol yang dipakai (Petunjuk/Lihat solusi saat bermain;
 * Soal berikutnya/Ulangi soal setelah dikoreksi; Main lagi saat latihan
 * berakhir).
 *
 * Karena itu panel ini TIDAK memuat pemilih sumber, tombol bersihkan sesi,
 * tombol pengaturan latihan, empat kartu statistik, toolbar, maupun baris
 * rating pemain.
 */
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";

export default function PanelKesalahan({ t, sesi, onAnalisa }) {
  const { soal, status, belumSelesai } = sesi;
  const daftar = sesi.kesalahan?.daftar ?? [];
  const indeks = sesi.kesalahan?.indeks ?? 0;
  const selesai = Boolean(sesi.kesalahan?.selesai);
  // Begitu soal dijawab benar, `catatBenar` telah memajukan `indeks` ke entri
  // berikutnya sementara papan masih menampilkan soal yang baru diselesaikan.
  const sudahMaju = status === "benar";
  const indeksTampil = sudahMaju ? Math.max(0, indeks - 1) : indeks;
  const adaBerikutnya = sudahMaju ? indeks < daftar.length : indeks + 1 < daftar.length;
  const nomor = daftar.length ? Math.min(indeksTampil + 1, daftar.length) : 0;
  const tampilkanGiliran = Boolean(soal) && status !== "benar" && status !== "salah";
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");
  const judulStatus = status === "benar"
    ? t("tekaTeki.pesan.benar")
    : status === "salah"
      ? t("tekaTeki.pesan.salah")
      : soal
        ? giliran
        : t("tekaTeki.status.memuat");

  const tombolSekunder =
    "h-9 rounded-borderRoundness border border-border bg-backgroundDropdown text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";
  const tombolUtama =
    "h-10 rounded-borderRoundness bg-[#81b64c] px-4 text-[14px] font-extrabold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456]";

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      {/* Kepala: ikon kaca pembesar + nama mode, dengan kemajuan n / N. */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <svg viewBox="0 0 24 24" fill="none" stroke="#81b64c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.8-3.8" />
        </svg>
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
        {/* Satu blok status: giliran / benar / salah. */}
        <div className="flex min-h-[56px] items-center gap-2.5 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
          {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
          <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
            {judulStatus}
          </p>
        </div>

        {/* Skor koreksi + rekor sebelumnya hanya dilacak tetapi tidak pernah
            tampil; satu baris ringkas ini membuat angkanya berguna. */}
        <p className="text-[11px] text-foregroundGrey">
          {t("tekaTeki.panel.terbaik")}: <span className="font-mono text-foreground">{sesi.kesalahan?.terbaik ?? 0}</span>
        </p>

        {!selesai && belumSelesai ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={sesi.ambilPetunjuk}
              disabled={!soal || sesi.solusiBerjalan}
              className={tombolSekunder}
            >
              {t("tekaTeki.panel.petunjuk")}
            </button>
            <button
              type="button"
              onClick={sesi.lihatSolusi}
              disabled={!soal || sesi.solusiBerjalan}
              className={tombolSekunder}
            >
              {t("tekaTeki.panel.lihatSolusi")}
            </button>
          </div>
        ) : status === "benar" && adaBerikutnya ? (
          /* Dikoreksi dan masih ada entri berikutnya. */
          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={sesi.soalBaru} className={tombolUtama}>
              {t("tekaTeki.panel.soalBerikutnya")}
            </button>
            <button type="button" onClick={sesi.ulangSoal} className={tombolSekunder}>
              {t("tekaTeki.panel.ulangSoal")}
            </button>
          </div>
        ) : (
          /* Latihan berakhir (jawaban salah) atau semua entri sudah dikoreksi. */
          <div className="flex flex-col gap-2.5">
            <button type="button" onClick={sesi.mulaiUlangKesalahan} className={tombolUtama}>
              {t("tekaTeki.panel.mainLagi")}
            </button>
            <button type="button" onClick={onAnalisa} disabled={!soal} className={tombolSekunder}>
              {t("tekaTeki.panel.analisaPosisi")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
