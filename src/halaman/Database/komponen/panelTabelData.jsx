/**
 * Kolom kanan Database saat mode "tabel": tab Partai/Pemain/Event, kotak cari,
 * tabel partai + paginasi, serta rekap pemain & event.
 *
 * Markup murni — state, pemuatan, dan cache tetap di `layarDatabase.jsx`.
 * Nama prop sengaja sama dengan nama state induk.
 */
import { useId } from "react";
import { useI18n } from "../../../lib/i18n.jsx";
import { Database } from "../../../components/svg/index.js";
import { DualRingSpinner } from "../../../components/ui/index.js";
import { JUMLAH_BARIS_SKELETON, daftarHalaman, BIRU, formatTanggal } from "./formatDatabase.js";
import { HeaderTabel, BarisSkeleton, BarisPartai } from "./tabelPartai.jsx";

export default function PanelTabelData({
  idTab: idTabProp,
  tampilan,
  cari,
  daftarPartai,
  memuat,
  galatPartai,
  cobaMuatPartai,
  locale,
  koleksi,
  tanganiAnalisa,
  bukaDialogHapusPartai,
  urut,
  ubahUrut,
  onBukaAkun,
  filterHasil,
  filterWaktu,
  totalHal,
  aktifHal,
  setHal,
  totalPartai,
  daftarPemainTampil,
  memuatPemain,
  daftarEventTampil,
  memuatEvent,
}) {
  const { t } = useI18n();
  const idLokal = useId();
  const idTab = idTabProp ?? idLokal;
  const tabelKosong = !memuat && daftarPartai.length === 0;

  return (
    <>
      <div id={`${idTab}-panel`} role="tabpanel" aria-labelledby={`${idTab}-${tampilan}`} tabIndex={0} className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      {tampilan === "partai" ? galatPartai ? (
        <div role="alert" data-uji="tabel-partai-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">
          <p>{t("analisa.basisData.muatGagal")}</p>
          <button type="button" onClick={cobaMuatPartai} className="mt-2 border border-current px-2 py-1">
            {t("analisa.akun.cobaBacaLagi")}
          </button>
        </div>
      ) : (
        <>
      {/* ── Tabel Permainan ─────────────────────────────────────── */}
      {/* flex-1: kotak mengisi sisa tinggi kolom kanan — tabel selalu
          mentok ke bawah, ada isi atau kosong. */}
      <div className="relative w-full min-h-0 flex-1 overflow-y-auto overflow-x-auto border-2 border-border rounded-[6px] bg-backgroundBox [scrollbar-gutter:stable]">
        <table className={`w-full min-w-[600px] sm:min-w-[760px] table-fixed border-collapse text-sm ${tabelKosong ? "h-full [&_thead]:h-px" : ""}`}>
          <colgroup>
            <col style={{ width: "36%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "17%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "11%" }} />
          </colgroup>

          <HeaderTabel urut={urut} ubahUrut={ubahUrut} t={t} />

          <tbody>
            {memuat && daftarPartai.length === 0
              ? Array.from({ length: JUMLAH_BARIS_SKELETON }, (_, i) => (
                  <BarisSkeleton key={`skeleton-${i}`} />
                ))
              : daftarPartai.length > 0
                ? daftarPartai.map((game, i) => (
                    <BarisPartai
                      key={game.id || i}
                      game={game}
                      locale={locale}
                      tanganiAnalisa={tanganiAnalisa}
                      bukaDialogHapusPartai={bukaDialogHapusPartai}
                      perspectiveUser={koleksi?.username || ""}
                      t={t}
                    />
                  ))
                : (
                  <tr>
                    <td colSpan={6} data-uji="database-jelajahi-kosong" className="px-4 py-6 text-center align-middle">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Database width={32} height={32} className="fill-foregroundGrey/30 mb-1" />
                        <p className="font-bold text-foreground">
                          {t("analisa.basisData.kosongJudul")}
                        </p>
                        <p className="max-w-md text-xs leading-5 text-foregroundGrey">
                          {cari || filterHasil || filterWaktu
                            ? t("analisa.partai.tidakCocok")
                            : t("analisa.basisData.kosongIsi")}
                        </p>
                        {onBukaAkun && !cari && !filterHasil && !filterWaktu ? (
                          <button
                            type="button"
                            onClick={() => onBukaAkun()}
                            className="mt-1 inline-flex items-center gap-1.5 rounded-borderRoundness bg-backgroundBoxBoxHighlighted px-3.5 py-1.5 text-xs font-bold text-foregroundBlackDark hover:bg-backgroundBoxBoxHighlightedHover cursor-pointer"
                          >
                            <span>{t("analisa.basisData.bukaAkun")}</span>
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )}
          </tbody>
        </table>
      </div>

      {/* ── Navigasi Paginasi ───────────────────────────────────── */}
      {/* Nempel langsung di bawah kotak tabel (tanpa mt-auto) — jaraknya
          cukup dari gap-3 kolom induk, tidak ada lompatan ke dasar panel. */}
      <div data-uji="database-jelajahi-pagination" className="min-w-0 shrink-0">
        {totalHal > 1 ? (
          <div className="flex min-w-0 flex-col items-stretch justify-between gap-2 text-xs xl:flex-row xl:flex-wrap xl:items-center">
            <div className="text-center sm:text-left">
              <span className="text-foregroundGrey">
                {t("analisa.basisData.halaman", {
                  aktif: aktifHal,
                  total: totalHal,
                })}{" "}
                ({t("analisa.basisData.totalPartaiSingkat", { jumlah: totalPartai })})
              </span>
            </div>
<div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div data-uji="database-jelajahi-nomor" className="flex flex-wrap justify-center gap-2">
              {daftarHalaman(aktifHal, totalHal).map((hlm) => (
                <button
                  key={hlm}
                  type="button"
                  onClick={() => setHal(hlm)}
                  aria-current={aktifHal === hlm ? "page" : undefined}
                  className={`rounded-borderRoundness px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                    aktifHal === hlm
                      ? "border border-border bg-backgroundBoxBox font-bold text-foregroundHighlighted"
                      : "border border-border bg-backgroundBoxBox text-foreground hover:bg-backgroundBoxBoxHover hover:text-foregroundHighlighted"
                  }`}
                >
                  {hlm}
                </button>
              ))}
              </div>
              <div data-uji="database-jelajahi-arah" className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                disabled={aktifHal <= 1}
                onClick={() => setHal((h) => Math.max(1, h - 1))}
                className="rounded-borderRoundness border border-border bg-backgroundBoxBox px-3 py-1 text-xs text-foreground transition-colors hover:bg-backgroundBoxBoxHover disabled:opacity-40 disabled:hover:bg-backgroundBoxBox cursor-pointer"
              >
                {t("analisa.basisData.sebelumnya")}
              </button>
              <button
                type="button"
                disabled={aktifHal >= totalHal}
                onClick={() => setHal((h) => Math.min(totalHal, h + 1))}
                className="rounded-borderRoundness border border-border bg-backgroundBoxBox px-3 py-1 text-xs text-foreground transition-colors hover:bg-backgroundBoxBoxHover disabled:opacity-40 disabled:hover:bg-backgroundBoxBox cursor-pointer"
              >
                {t("analisa.basisData.berikutnya")}
              </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
        </>
      ) : tampilan === "pemain" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {memuatPemain ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <DualRingSpinner color={BIRU} />
              <p className="text-sm text-foregroundGrey">{t("analisa.basisData.memuatData")}</p>
            </div>
          ) : daftarPemainTampil.length === 0 ? (
            <div className="px-3 py-10 text-center text-sm text-foregroundGrey">
              {cari ? t("analisa.partai.tidakCocok") : t("analisa.partai.tidakAda")}
            </div>
          ) : (
            <div className="relative w-full min-h-0 overflow-y-auto overflow-x-auto border-2 border-border rounded-[6px] bg-backgroundBox [scrollbar-gutter:stable]">
              <table className="w-full min-w-[480px] sm:min-w-[560px] table-fixed border-collapse text-sm">
                <colgroup>
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "30%" }} />
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "15%" }} />
                  <col style={{ width: "15%" }} />
                </colgroup>
                <thead className="sticky top-0 bg-backgroundBox border-b border-border z-10 select-none">
                  <tr>
                    <th className="py-2 pl-4 pr-2 text-left text-xs font-semibold uppercase tracking-wide text-foregroundGrey">ID</th>
                    <th className="py-2 px-2 text-left text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      {t("analisa.basisData.pemain")}
                    </th>
                    <th className="py-2 px-2 text-center text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      {t("analisa.basisData.seri")}
                    </th>
                    <th className="py-2 px-2 text-center text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      {t("analisa.basisData.menang")}
                    </th>
                    <th className="py-2 px-2 text-center text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      {t("analisa.basisData.kalah")}
                    </th>
                    <th className="py-2 px-2 text-left text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      {t("analisa.basisData.tanggal")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {daftarPemainTampil.map((e, i) => (
                    <tr
                      key={e.nama}
                      className="border-b border-border/50 transition-colors hover:bg-backgroundBoxHover"
                    >
                      <td className="py-2 pl-4 pr-2 whitespace-nowrap text-xs tabular-nums text-foregroundGrey">
                        {i + 1}
                      </td>
                      <td className="py-2 px-2 truncate text-[13px] font-medium text-foreground">
                        {e.nama}
                      </td>
                      <td className="py-2 px-2 text-center whitespace-nowrap text-xs tabular-nums text-foregroundGrey">
                        {e.seri}
                      </td>
                      <td className="py-2 px-2 text-center whitespace-nowrap text-xs tabular-nums text-winGreen">
                        {e.menang}
                      </td>
                      <td className="py-2 px-2 text-center whitespace-nowrap text-xs tabular-nums text-lossRed">
                        {e.kalah}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-xs text-foregroundGrey">
                        {formatTanggal(e.terakhir, locale) || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {memuatEvent ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <DualRingSpinner color={BIRU} />
              <p className="text-sm text-foregroundGrey">{t("analisa.basisData.memuatData")}</p>
            </div>
          ) : daftarEventTampil.length === 0 ? (
            <div className="px-3 py-10 text-center text-sm text-foregroundGrey">
              {cari ? t("analisa.partai.tidakCocok") : t("analisa.partai.tidakAda")}
            </div>
          ) : (
            <div className="relative w-full min-h-0 overflow-y-auto overflow-x-auto border-2 border-border rounded-[6px] bg-backgroundBox [scrollbar-gutter:stable]">
              <table className="w-full min-w-[400px] sm:min-w-[480px] table-fixed border-collapse text-sm">
                <colgroup>
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "45%" }} />
                  <col style={{ width: "20%" }} />
                  <col style={{ width: "25%" }} />
                </colgroup>
                <thead className="sticky top-0 bg-backgroundBox border-b border-border z-10 select-none">
                  <tr>
                    <th className="py-2 pl-4 pr-2 text-left text-xs font-semibold uppercase tracking-wide text-foregroundGrey">ID</th>
                    <th className="py-2 px-2 text-left text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      Event
                    </th>
                    <th className="py-2 px-2 text-center text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      {t("analisa.basisData.dataGames")}
                    </th>
                    <th className="py-2 px-2 text-left text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
                      {t("analisa.basisData.terakhirMain")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {daftarEventTampil.map((e, i) => (
                    <tr
                      key={e.nama}
                      className="border-b border-border/50 transition-colors hover:bg-backgroundBoxHover"
                    >
                      <td className="py-2 pl-4 pr-2 whitespace-nowrap text-xs tabular-nums text-foregroundGrey">
                        {i + 1}
                      </td>
                      <td className="py-2 px-2 truncate text-[13px] font-medium text-foreground">
                        {e.nama}
                      </td>
                      <td className="py-2 px-2 text-center whitespace-nowrap text-xs tabular-nums text-foreground">
                        {e.jumlah}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-xs text-foregroundGrey">
                        {formatTanggal(e.terakhir, locale) || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      </div>
    </>
  );
}
