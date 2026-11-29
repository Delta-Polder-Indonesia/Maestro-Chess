/**
 * Lima kartu KPI Wawasan (jumlah partai, win rate, rentetan, akurasi, rating
 * puncak).
 *
 * Susunan kartunya mengikuti pola dashboard performa: judul kartu kecil di
 * atas, angka besar sebagai fokus, lalu satu baris keterangan pendukung di
 * bawah. Keterangan itu yang membuat kartu terbaca sebagai ringkasan, bukan
 * sekadar angka lepas — misalnya win rate disertai rekor menang/seri/kalah,
 * dan akurasi disertai jumlah blunder per partai.
 *
 * Gaya visual memakai token tema (bukan warna tetap) supaya ikut tema terang
 * dan warna aksen pilihan pengguna.
 */

/** Angka dengan satu desimal, tanpa ".0" yang mengganggu. */
function angka(nilai, desimal = 1) {
  if (nilai === null || nilai === undefined || !Number.isFinite(Number(nilai))) return null;
  const bulat = Number(Number(nilai).toFixed(desimal));
  return String(bulat);
}

function KpiGrid({ wawasan, t }) {
  const { hasilUmum, taktikal, streak } = wawasan;

  const streakAktif = streak.type !== "none" && streak.count > 0;
  const streakLabel = streakAktif
    ? `${streak.count} ${t(`analisa.wawasan.streak.${streak.type}`)}`
    : t("analisa.wawasan.tidakAda");

  /*
   * Keterangan pendukung per kartu. `null` berarti tidak ada keterangan —
   * kartu tetap tampil setinggi kartu lain supaya barisnya rata.
   */
  const items = [
    {
      label: t("analisa.wawasan.kpi.totalPartai"),
      value: String(wawasan.totalPartai),
      keterangan: `${hasilUmum.wins}${t("analisa.wawasan.kpi.singkatanMenang")} · `
        + `${hasilUmum.draws}${t("analisa.wawasan.kpi.singkatanSeri")} · `
        + `${hasilUmum.losses}${t("analisa.wawasan.kpi.singkatanKalah")}`,
    },
    {
      label: t("analisa.wawasan.kpi.winRate"),
      value: `${hasilUmum.winRate}%`,
      keterangan: t("analisa.wawasan.kpi.dariPartai", { n: hasilUmum.total }),
      aksen: true,
    },
    {
      label: t("analisa.wawasan.kpi.streak"),
      value: streakLabel,
      keterangan: streakAktif ? t("analisa.wawasan.kpi.rentetanAktif") : null,
    },
    {
      label: t("analisa.wawasan.kpi.akurasi"),
      value: taktikal.avgAccuracy !== null ? `${taktikal.avgAccuracy}%` : "—",
      keterangan: taktikal.avgAccuracy !== null
        ? t("analisa.wawasan.kpi.blunderPerPartai", { n: angka(taktikal.blundersPerGame, 2) })
        : t("analisa.wawasan.kpi.belumDinilai"),
    },
    {
      label: t("analisa.wawasan.kpi.ratingPuncak"),
      value: wawasan.peakRating !== null ? String(wawasan.peakRating) : "—",
      keterangan: wawasan.peakRating !== null
        ? t("analisa.wawasan.kpi.dariPartaiRating", { n: wawasan.trenRating?.length ?? 0 })
        : t("analisa.wawasan.kpi.belumAdaRating"),
    },
  ];

  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      role="region"
      aria-label="KPI"
      data-uji="kpi-grid"
    >
      {items.map((item) => (
        <div
          key={item.label}
          // `wawasan-card` = kelas kartu yang sama dengan kartu-kartu di bawahnya,
          // supaya baris KPI menyatu dengan dashboard, bukan kartu gaya lain.
          className="wawasan-card flex min-w-0 flex-col justify-center gap-1"
        >
          <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-foregroundGrey">
            {item.label}
          </span>
          <span
            className={`text-2xl font-bold leading-tight tabular-nums ${
              item.aksen ? "text-backgroundBoxBoxHighlighted" : "text-foreground"
            }`}
          >
            {item.value}
          </span>
          {item.keterangan ? (
            <span className="truncate text-[11px] text-foregroundGrey" title={item.keterangan}>
              {item.keterangan}
            </span>
          ) : (
            // Penjaga tinggi: kartu tanpa keterangan tetap setinggi kartu lain.
            <span className="text-[11px]" aria-hidden="true">&nbsp;</span>
          )}
        </div>
      ))}
    </div>
  );
}

export default KpiGrid;
