/**
 * Panel bawah puzzle (pola En Croissant): daftar langkah soal aktif dalam
 * notasi SAN yang bisa diklik untuk meninjau posisi, plus baris navigasi
 * << < > >>. Meninjau posisi lama mengunci papan sampai kembali ke langkah
 * terakhir (live), sama seperti menelusuri pohon langkah di papan puzzle.
 */
import { IkonAwalPartai, IkonLangkahMundur, IkonLangkahMaju, IkonAkhirPartai } from "../../../components/svg/index.js";

function TombolNav({ label, ikon: Ikon, onClick, disabled }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-[34px] items-center justify-center rounded-borderRoundness border border-border bg-backgroundDropdown text-foreground transition-colors hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-40"
    ><Ikon className="h-6 w-6" /></button>
  );
}

export default function RiwayatLangkah({ t, jejak, tinjau, onTinjau, onNavigasi }) {
  const lastIndex = jejak.length - 1;
  const langkah = jejak.slice(1);
  const kosong = langkah.length === 0;
  const diAwal = tinjau <= 0;
  const diAkhir = tinjau >= lastIndex;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <div className="min-h-[96px] flex-1 overflow-y-auto rounded-borderRoundness border border-border bg-backgroundBoxDarker p-3">
        {kosong ? (
          <p className="text-[12px] text-foregroundGrey">{t("tekaTeki.langkah.kosong")}</p>
        ) : (
          <ul className="flex list-none flex-wrap gap-1.5 font-mono text-[12.5px] text-foregroundGrey" aria-label={t("tekaTeki.langkah.judul")}>
            {langkah.map((l, i) => {
              const idx = i + 1;
              const nomor = l.warna === "w" ? `${l.nomor}. ` : (i === 0 ? `${l.nomor}… ` : "");
              return (
                <li key={idx}>
                  <button
                    type="button"
                    aria-current={idx === tinjau ? "step" : undefined}
                    onClick={() => onTinjau(idx)}
                    className={`rounded px-1.5 py-0.5 transition-colors ${idx === tinjau ? "bg-backgroundBoxBoxHover text-foreground" : "hover:bg-backgroundBox"}`}
                  >{nomor}{l.san}</button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="grid shrink-0 grid-cols-4 gap-2">
        <TombolNav label={t("tekaTeki.langkah.awal")} ikon={IkonAwalPartai} onClick={() => onNavigasi("awal")} disabled={kosong || diAwal} />
        <TombolNav label={t("tekaTeki.langkah.sebelum")} ikon={IkonLangkahMundur} onClick={() => onNavigasi("sebelum")} disabled={kosong || diAwal} />
        <TombolNav label={t("tekaTeki.langkah.berikut")} ikon={IkonLangkahMaju} onClick={() => onNavigasi("berikut")} disabled={kosong || diAkhir} />
        <TombolNav label={t("tekaTeki.langkah.akhir")} ikon={IkonAkhirPartai} onClick={() => onNavigasi("akhir")} disabled={kosong || diAkhir} />
      </div>
    </div>
  );
}
