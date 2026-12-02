/**
 * Panel khusus mode Rentetan (Streak) — ringkas, mengikuti layar Streak pada
 * `PuzzleRush.tsx` di open-chess.
 *
 * Rentetan hanya punya dua keadaan yang perlu ditampilkan: sedang berjalan
 * (skor besar + satu blok status) dan sudah berakhir (skor akhir + tombol
 * main lagi). Karena itu panel ini sengaja TIDAK memuat pemilih sumber,
 * tombol bersihkan sesi, tombol pengaturan latihan, empat kartu statistik,
 * toolbar soal baru/analisa/ulangi, maupun tombol petunjuk & lihat solusi —
 * semuanya tidak dipakai saat pemain hanya mengejar panjang rentetan.
 */
import { IkonGiliran } from "../komponen/ikonGiliran.jsx";

export default function PanelRentetan({ t, sesi }) {
  const { soal, status } = sesi;
  const skor = sesi.rentetan?.skor ?? 0;
  const terbaik = sesi.rentetan?.terbaik ?? 0;
  const selesai = Boolean(sesi.rentetan?.selesai);
  const tampilkanGiliran = Boolean(soal) && status !== "benar" && status !== "salah";
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");

  // Status yang dibaca pemain: benar/salah dari hasil langkah, giliran saat
  // papan menunggu langkah, dan status memuat saat soal belum tiba.
  const judulStatus = status === "benar"
    ? t("tekaTeki.pesan.benar")
    : status === "salah"
      ? t("tekaTeki.pesan.salah")
      : soal
        ? giliran
        : t("tekaTeki.status.memuat");

  return (
    <div className="flex shrink-0 flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBoxDarker">
      {/* Kepala: ikon api + nama mode, dengan skor terbaik sebagai teks kecil. */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
        <svg viewBox="0 0 24 24" fill="#f59f00" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M12 12c2-2.96 0-7-1-8 0 3.038-1.773 4.741-3 6-1.226 1.26-2 3.24-2 5a6 6 0 1 0 12 0c0-1.532-1.056-3.94-2-5-1.786 3-2.791 3-4 2z" />
        </svg>
        <h2 className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-foreground">
          {t("tekaTeki.mode.rentetan")}
        </h2>
        <span className="tabular-nums shrink-0 text-[12px] font-semibold text-foregroundGrey">
          {t("tekaTeki.panel.terbaik")}: <b className="text-foreground">{terbaik}</b>
        </span>
      </div>

      {!selesai ? (
        <div className="flex flex-col gap-4 p-4">
          {/* Skor besar: satu-satunya angka yang dikejar di mode ini. */}
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wide text-foregroundGrey">
              {t("tekaTeki.panel.skor")}
            </div>
            <div className="tabular-nums font-mono text-[44px] font-extrabold leading-none text-foreground">
              {skor}
            </div>
          </div>

          {/* Satu blok status: giliran / benar / salah. Tanpa id soal, tanpa tema. */}
          <div className="flex min-h-[56px] items-center gap-2.5 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-2.5">
            {tampilkanGiliran ? <IkonGiliran pihak={soal.pihak} /> : null}
            <p aria-live="polite" className="min-w-0 flex-1 truncate text-[13px] font-semibold text-foreground">
              {judulStatus}
            </p>
          </div>
        </div>
      ) : (
        /* Layar akhir: trofi, skor akhir, terbaik, satu tombol main lagi. */
        <div className="flex flex-col items-center p-5 text-center">
          <svg viewBox="0 0 24 24" fill="#e3742f" className="h-10 w-10" aria-hidden="true">
            <path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z" />
          </svg>
          <div className="mt-2 text-[14px] font-bold text-foregroundGrey">
            {t("tekaTeki.panel.rentetanSelesai")}
          </div>
          <div className="tabular-nums font-mono text-[56px] font-extrabold leading-tight text-foreground">
            {skor}
          </div>
          <div className="tabular-nums text-[13px] text-foregroundGrey">
            {t("tekaTeki.panel.terbaik")}: <span className="font-semibold text-foreground">{terbaik}</span>
          </div>
          <button
            type="button"
            onClick={sesi.mulaiUlangRentetan}
            className="mt-5 h-10 w-full cursor-pointer rounded-borderRoundness bg-[#81b64c] px-4 text-[14px] font-extrabold uppercase tracking-wide text-[#121212] transition-colors hover:bg-[#8ec456]"
          >
            {t("tekaTeki.panel.mainLagi")}
          </button>
        </div>
      )}
    </div>
  );
}
