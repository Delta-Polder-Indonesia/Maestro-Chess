/**
 * Kolom kanan Database saat mode "data": ringkasan koleksi + aksi hapus semua.
 *
 * Markup murni; state dan pemuatan data tetap di `layarDatabase.jsx`.
 */
import { useI18n } from "../../../lib/i18n.jsx";
import Database from "../../Analisa/komponen/svg/database.jsx";
import Trash from "../../Analisa/komponen/svg/trash.jsx";
import { TabelRingkasan } from "./tabelRingkasan.jsx";

export default function PanelRingkasanDatabase({
  koleksi,
  adaKoleksi,
  koleksiTerpilih,
  locale,
  revisiRingkasan,
  tanganiAnalisa,
  tanganiKosongkanSemua,
  totalPartai,
  statsRingkasan,
  statKoleksi,
}) {
  const { t } = useI18n();

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto [scrollbar-gutter:stable] rounded-[6px] border-2 border-border bg-backgroundBox p-4">
  {koleksi || (!koleksiTerpilih && adaKoleksi) ? (
    <>
      <TabelRingkasan
        koleksiId={koleksiTerpilih}
        t={t}
        locale={locale}
        revisi={revisiRingkasan}
        username={koleksi?.username || ""}
        totalKoleksi={koleksiTerpilih ? koleksi?.jumlahPartai : totalPartai}
        tanganiAnalisa={tanganiAnalisa}
        stats={koleksiTerpilih ? (statKoleksi || koleksi?.stats) : statsRingkasan}
      />

      {!koleksiTerpilih && totalPartai > 0 ? (
        <>
          <hr className="shrink-0 border-border" />

          <div className="shrink-0">
            <div className="text-xs font-bold uppercase tracking-wide text-foregroundGrey">{t("analisa.basisData.aksi")}</div>
            <div className="mt-3 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
              <button type="button" onClick={tanganiKosongkanSemua} className="inline-flex items-center gap-1.5 rounded-borderRoundness border border-border bg-backgroundBoxBox px-2.5 py-1.5 text-xs font-semibold text-foregroundDestructive transition-colors hover:bg-backgroundBoxBoxHover cursor-pointer">
                <Trash className="h-3.5 w-3.5 shrink-0" />
                <span>{t("analisa.basisData.hapusSemua")}</span>
              </button>
            </div>
          </div>
        </>
      ) : null}
    </>
  ) : (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
      <Database width={32} height={32} className="fill-foregroundGrey/30" />
      <p className="font-bold text-foreground">{t("analisa.basisData.belumAdaKoleksi")}</p>
    </div>
  )}
</div>
  );
}
