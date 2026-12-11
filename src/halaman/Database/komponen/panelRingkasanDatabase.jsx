/**
 * Kolom kanan Database saat mode "data": ringkasan koleksi.
 *
 * Markup murni; state dan pemuatan data tetap di `layarDatabase.jsx`.
 */
import { useI18n } from "../../../lib/i18n.jsx";
import { Database } from "../../../components/svg/index.js";
import { TabelRingkasan } from "./tabelRingkasan.jsx";

export default function PanelRingkasanDatabase({
  koleksi,
  adaKoleksi,
  koleksiTerpilih,
  locale,
  revisiRingkasan,
  tanganiAnalisa,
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
