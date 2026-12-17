import { useMemo, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import { KUNCI_KATEGORI } from "./contohBerkas.js";
import { pasanganLangkah } from "./logikaBerkas.js";
import PapanPratinjau from "./papanPratinjau.jsx";
import { IkonArah, IkonEdit, IkonHapus, IkonPetakKosong, IkonCari, IkonFolder } from "./ikonBerkas.jsx";

const KELAS_LANGKAH = "flex h-8 cursor-pointer items-center justify-center rounded bg-backgroundBoxBox text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

/**
 * Panel kanan: keadaan kosong, atau pratinjau terpilih — judul + lencana
 * kategori, daftar partai, lalu papan dan daftar langkah dengan navigasi ply.
 * Folder menampilkan isi kosong tanpa papan (memang belum berisi berkas).
 */
export default function PratinjauBerkas({ terpilih, partai, posisi, ply, plyMaks, onPilihPartai, onLangkah, onBukaEdit, onMintaHapus }) {
  const { t } = useI18n();
  const [cariPartai, setCariPartai] = useState(false);
  const [kunciPartai, setKunciPartai] = useState("");

  const pertandingan = useMemo(() => terpilih?.pertandingan ?? [], [terpilih]);
  const partaiTersaring = useMemo(() => {
    const kunci = kunciPartai.trim().toLowerCase();
    return kunci ? pertandingan.filter((item) => item.label.toLowerCase().includes(kunci)) : pertandingan;
  }, [pertandingan, kunciPartai]);

  if (!terpilih) {
    return (
      <section data-uji="berkas-kosong" className="flex min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-borderRoundness border border-border bg-backgroundBox p-6 text-center md:min-h-0">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-backgroundBoxBox">
          <IkonPetakKosong className="h-7 w-7 text-foregroundGrey" />
        </div>
        <p className="text-sm font-semibold text-foregroundGrey">{t("analisa.berkas.kosongPilih")}</p>
      </section>
    );
  }

  const lencana = terpilih.tipe === "folder" ? t(KUNCI_KATEGORI.Folder) : t(KUNCI_KATEGORI[terpilih.kategori] ?? KUNCI_KATEGORI.Other);
  const fenAktif = posisi[Math.min(ply, plyMaks)] ?? posisi[0];
  const pasangan = pasanganLangkah(partai?.san ?? []);

  return (
    <section data-uji="berkas-pratinjau" className="flex min-h-[320px] flex-col overflow-hidden rounded-borderRoundness border border-border bg-backgroundBox md:min-h-0">
      <header className="flex shrink-0 flex-col items-center justify-center border-b border-border px-4 py-5">
        <h2 data-uji="berkas-pratinjau-judul" className="mb-2 text-lg font-bold leading-tight text-foreground">{terpilih.nama}</h2>
        <span data-uji="berkas-pratinjau-lencana" className="rounded-full bg-[#1971c2] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{lencana}</span>
      </header>

      {terpilih.tipe === "folder" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-backgroundBoxBox">
            <IkonFolder className="h-8 w-8 text-foregroundGrey" />
          </div>
          <p data-uji="berkas-item" className="text-sm font-semibold text-foregroundGrey">
            {t("analisa.berkas.jumlahItem", { n: (terpilih.children ?? []).length })}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              data-uji="berkas-edit"
              onClick={onBukaEdit}
              className="cursor-pointer rounded border border-border px-3 py-1.5 text-xs font-semibold text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground"
            >
              {t("analisa.berkas.editBerkas")}
            </button>
            <button
              type="button"
              data-uji="berkas-hapus"
              onClick={onMintaHapus}
              className="cursor-pointer rounded border border-border px-3 py-1.5 text-xs font-semibold text-foregroundGrey transition-colors hover:bg-[#c92a2a]/15 hover:text-[#ff6b6b]"
            >
              {t("analisa.berkas.hapusAksi")}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="relative flex shrink-0 items-center justify-between border-b border-border px-3 py-2.5">
            <div className="flex items-center gap-3 text-foregroundGrey">
              <button
                type="button"
                data-uji="berkas-cari-partai"
                aria-label={t("analisa.berkas.cariPartai")}
                aria-expanded={cariPartai}
                title={t("analisa.berkas.cariPartai")}
                onClick={() => setCariPartai((buka) => !buka)}
                className="cursor-pointer transition-colors hover:text-foreground"
              >
                <IkonCari className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-uji="berkas-edit"
                aria-label={t("analisa.berkas.editBerkas")}
                title={t("analisa.berkas.editBerkas")}
                onClick={onBukaEdit}
                className="cursor-pointer transition-colors hover:text-foreground"
              >
                <IkonEdit className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-uji="berkas-hapus"
                aria-label={t("analisa.berkas.hapusAksi")}
                title={t("analisa.berkas.hapusAksi")}
                onClick={onMintaHapus}
                className="cursor-pointer transition-colors hover:text-[#ff6b6b]"
              >
                <IkonHapus className="h-4 w-4" />
              </button>
            </div>
            <span data-uji="berkas-jumlah" className="absolute left-1/2 -translate-x-1/2 text-xs text-foregroundGrey">
              {t("analisa.berkas.jumlahPartai", { n: pertandingan.length })}
            </span>
            <div className="w-4" />
          </div>

          {cariPartai ? (
            <div className="shrink-0 border-b border-border px-3 py-2">
              <input
                data-uji="berkas-cari-partai-input"
                type="text"
                autoFocus
                value={kunciPartai}
                onChange={(event) => setKunciPartai(event.target.value)}
                placeholder={t("analisa.berkas.cariPartai")}
                aria-label={t("analisa.berkas.cariPartai")}
                className="w-full rounded border border-border bg-backgroundBoxBox px-3 py-1.5 text-xs text-foreground placeholder-foregroundGrey focus:border-[#1971c2] focus:outline-none"
              />
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-y-auto border-b border-border py-1">
            {partaiTersaring.map((item, index) => {
              const aktif = partai?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-uji={`berkas-partai-${item.id}`}
                  aria-pressed={aktif}
                  onClick={() => onPilihPartai(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 px-3 py-1.5 text-left text-xs transition-colors ${
                    aktif ? "bg-backgroundBoxBoxHover text-foreground" : "text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"
                  }`}
                >
                  <span className="w-3 shrink-0 text-right text-foregroundGrey">{index + 1}</span>
                  <span className="truncate font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid shrink-0 grid-cols-1 gap-3 bg-backgroundBox p-3 sm:grid-cols-2">
            <PapanPratinjau fen={fenAktif} />
            <div className="flex min-h-[140px] flex-col justify-between gap-2.5">
              <div data-uji="berkas-langkah" className="min-h-0 flex-1 overflow-y-auto rounded border border-border bg-backgroundBoxBox p-2.5 font-mono text-xs">
                {pasangan.length === 0 ? (
                  <p className="text-foregroundGrey">{t("analisa.berkas.langkahKosong")}</p>
                ) : pasangan.map(([putih, hitam], index) => (
                  <div key={index} className="flex gap-1.5">
                    <span className="w-6 shrink-0 text-foregroundGrey">{index + 1}.</span>
                    {putih ? (
                      <button
                        type="button"
                        data-uji={`berkas-langkah-${index * 2}`}
                        onClick={() => onLangkah(index * 2 + 1)}
                        aria-current={ply === index * 2 + 1 ? "step" : undefined}
                        className={`rounded px-1 transition-colors ${ply === index * 2 + 1 ? "bg-backgroundBoxBoxHover font-semibold text-foreground" : "text-foregroundGrey hover:text-foreground"}`}
                      >
                        {putih}
                      </button>
                    ) : <span className="px-1">—</span>}
                    {hitam ? (
                      <button
                        type="button"
                        data-uji={`berkas-langkah-${index * 2 + 1}`}
                        onClick={() => onLangkah(index * 2 + 2)}
                        aria-current={ply === index * 2 + 2 ? "step" : undefined}
                        className={`rounded px-1 transition-colors ${ply === index * 2 + 2 ? "bg-backgroundBoxBoxHover font-semibold text-foreground" : "text-foregroundGrey hover:text-foreground"}`}
                      >
                        {hitam}
                      </button>
                    ) : <span className="px-1">—</span>}
                  </div>
                ))}
              </div>
              <div className="grid shrink-0 grid-cols-4 gap-1.5">
                <button type="button" data-uji="berkas-langkah-pertama" title={t("analisa.berkas.langkahPertama")} aria-label={t("analisa.berkas.langkahPertama")} disabled={ply === 0} onClick={() => onLangkah(0)} className={KELAS_LANGKAH}>
                  <IkonArah arah="awal" className="h-3.5 w-3.5" />
                </button>
                <button type="button" data-uji="berkas-langkah-sebelumnya" title={t("analisa.berkas.langkahSebelumnya")} aria-label={t("analisa.berkas.langkahSebelumnya")} disabled={ply === 0} onClick={() => onLangkah(ply - 1)} className={KELAS_LANGKAH}>
                  <IkonArah arah="sebelumnya" className="h-3.5 w-3.5" />
                </button>
                <button type="button" data-uji="berkas-langkah-berikutnya" title={t("analisa.berkas.langkahBerikutnya")} aria-label={t("analisa.berkas.langkahBerikutnya")} disabled={ply >= plyMaks} onClick={() => onLangkah(ply + 1)} className={KELAS_LANGKAH}>
                  <IkonArah arah="berikutnya" className="h-3.5 w-3.5" />
                </button>
                <button type="button" data-uji="berkas-langkah-terakhir" title={t("analisa.berkas.langkahTerakhir")} aria-label={t("analisa.berkas.langkahTerakhir")} disabled={ply >= plyMaks} onClick={() => onLangkah(plyMaks)} className={KELAS_LANGKAH}>
                  <IkonArah arah="akhir" className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
