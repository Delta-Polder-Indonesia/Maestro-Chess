import { Pin, Play, RefreshCw, Settings, Target } from "lucide-react";
import { IkonJeda } from "../../../../components/svg/index.js";
import { kualitasBaris } from "../../logika/analisaPapan.js";
import { saringPgn } from "../../posisi.js";
import { eksporInfoPgn } from "../../logika/infoPartai.js";

function ringkasNodes(nodes) {
  if (nodes < 1000) return String(nodes);
  const satuan = nodes >= 1e9 ? [1e9, "G"] : nodes >= 1e6 ? [1e6, "M"] : [1000, "k"];
  return `${(nodes / satuan[0]).toFixed(1).replace(/\.0$/, "")}${satuan[1]}`;
}

/** Controlled view; state and engine/report lifecycles remain in the existing owners. */
export default function PanelEngine({
  tampilPanah, onTampilPanah, analisa, daftarEngine, editor, engineLabel, engineMemuat, engineSiap, jalankanEngine, label, menuOpsi, mesin, onHoverBaris, onKelolaEngine, onLangkahAnalisis, opsiPgn, headers, posisi, riwayat, salinDenganPesan, salinJalur, sematkan, setDaftarEngine, setMenuOpsi, setSematkan, setSub, skor, statistik, statusEngine, sub, unavailable, DAFTAR_ENGINE, cariEngine, gaya
}) {
  const { kartu, ikon, tombol } = gaya;
  return (
    <>
      <div className={kartu}>
        <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
          <div className="flex min-w-[140px] max-w-full flex-1 flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex min-w-0 max-w-full items-center gap-2">
              <button
                type="button"
                className={`${ikon} ${engineSiap ? "text-backgroundBoxBoxHighlighted" : ""}`}
                onClick={jalankanEngine}
                disabled={!mesin || engineMemuat}
                aria-label={engineSiap ? label("hentikanEngine") : label("mulaiEngine")}
                aria-pressed={engineSiap}
                data-status={statusEngine}
                title={
                  !mesin
                    ? label("belumTerhubung")
                    : engineSiap
                      ? label("hentikanEngine")
                      : label("mulaiEngine")
                }
              >
                {engineMemuat ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : engineSiap ? (
                  <IkonJeda size={24} className="text-foreground" />
                ) : (
                  <Play size={15} />
                )}
              </button>
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                  <strong className="min-w-0 max-w-[98px] truncate text-sm font-semibold text-foreground" title={engineLabel}>{engineLabel}</strong>
                  {Number.isFinite(statistik?.nps) && statistik.nps >= 0 && (
                    <span className="whitespace-nowrap text-[10px] font-medium text-foregroundGrey tabular-nums" title={`${statistik.nps} nodes/s`}>
                      {(statistik.nps / 1000).toFixed(1)} kn/s
                    </span>
                  )}
                </div>
                {Number.isFinite(statistik?.waktuMs) && statistik.waktuMs >= 0 && (
                  <span className="text-[10px] leading-tight text-foregroundGrey tabular-nums">{statistik.waktuMs} ms</span>
                )}
              </div>
            </div>
            {statistik && (
              <div className="flex items-center gap-2 tabular-nums" aria-label="Engine statistics">
                {[
                  ["EVAL", skor],
                  ["DEPTH", Number.isFinite(statistik.kedalaman) && statistik.kedalaman > 0 ? statistik.kedalaman : null],
                  ["NODES", Number.isFinite(statistik.nodes) && statistik.nodes >= 0 ? ringkasNodes(statistik.nodes) : null],
                ].map(([judul, nilai]) => (
                  <div key={judul} className="flex min-w-0 flex-col items-center gap-0.5" title={judul === "NODES" && nilai !== null ? String(statistik.nodes) : undefined}>
                    <span className="text-[9px] font-bold uppercase leading-none tracking-wide text-foregroundGrey">{judul}</span>
                    <span className="text-xs font-semibold leading-tight text-foreground">{nilai || "—"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-0.5 text-foregroundGrey">
            <button
              type="button"
              className={`${ikon} !h-7 !w-7 ${tampilPanah ? "text-backgroundBoxBoxHighlighted" : ""}`}
              onClick={() => onTampilPanah?.(!tampilPanah)}
              disabled={!analisa.baris.length}
              aria-pressed={tampilPanah}
              aria-label={label("tandaiLangkah")}
              title={label("tandaiLangkah")}
            >
              <Target size={14} />
            </button>
            <button
              type="button"
              className={`${ikon} !h-7 !w-7 ${sematkan ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
              onClick={() => setSematkan((v) => !v)}
              disabled={!analisa.baris.length}
              aria-pressed={sematkan}
              aria-label={label("sematkanEngine")}
              title={label("sematkanEngine")}
            >
              <Pin size={14} />
            </button>
            <button
              type="button"
              className={`${ikon} !h-7 !w-7 ${sub === "setting" ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
              onClick={() => setSub("setting")}
              aria-pressed={sub === "setting"}
              aria-label={label("pengaturanEngine")}
              title={label("pengaturanEngine")}
            >
              <Settings size={14} />
            </button>
            <button
              type="button"
              className={`${ikon} !h-7 !w-7`}
              onClick={() => setMenuOpsi((v) => !v)}
              aria-expanded={menuOpsi}
              aria-label={label("opsiLain")}
              title={label("opsiLain")}
            >
              <span className="text-base leading-none">⋮</span>
            </button>
          </div>
          {menuOpsi && (
            <div
              role="menu"
              aria-label={label("opsiLain")}
              className="absolute right-2 top-full z-20 w-48 rounded border border-border bg-backgroundDropdown p-1 text-[12px] shadow-lg"
            >
              {[
                ["salinFen", async () => { await salinDenganPesan(posisi.fen); }],
                ["salinJalur", salinJalur],
                ["salinPgn", async () => { await salinDenganPesan(saringPgn(eksporInfoPgn(riwayat, headers), opsiPgn)); }],
              ].map(([kunci, aksi]) => (
                <button
                  key={kunci}
                  type="button"
                  role="menuitem"
                  disabled={kunci === "salinJalur" && !analisa.baris.length}
                  onClick={async () => { setMenuOpsi(false); await aksi(); }}
                  className="flex w-full items-center rounded px-2 py-1.5 text-left text-foreground transition-colors hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {label(kunci)}
                </button>
              ))}
            </div>
          )}
        </div>
        {analisa.baris.length > 0 ? (
          <div className="max-h-[170px] w-full overflow-auto px-3 py-2 text-left" data-uji="baris-analisis">
            <table className="w-full text-left text-[11.5px]" aria-label={label("analisis")}>
              <thead><tr className="text-foregroundGrey"><th scope="col" className="sticky top-0 z-10 w-5 bg-backgroundBox" aria-hidden="true"></th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox pr-2 text-left">{label("langkahHdr")}</th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox pr-2 text-left">{label("evaluasiHdr")}</th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox pr-2 text-left">{label("balasan")}</th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox text-right">{label("kedalamanHdr")}</th></tr></thead>
              <tbody>{analisa.baris.map((baris) => {
                // Baris belum dinilai (nilaiCp null) tidak boleh
                // tampil merah penuh — titik kuning netral.
                const mutu = baris.nilaiCp == null || analisa.baris[0]?.nilaiCp == null
                  ? "mi"
                  : kualitasBaris(baris.nilaiCp, analisa.baris[0].nilaiCp);
                return (
                  <tr key={baris.peringkat} className="border-t border-border" title={baris.teks}
                    onMouseEnter={() => onHoverBaris?.(baris)}
                    onMouseLeave={() => onHoverBaris?.(null)}>
                    <td><span role="img" aria-label={label(`kualitas_${mutu}`)} title={label(`kualitas_${mutu}`)} className={`inline-block size-2.5 rounded-full align-middle ${mutu === "ok" ? "bg-green-500" : mutu === "mi" ? "bg-yellow-500" : "bg-red-500"}`} /></td>
                    <td><button type="button" className="py-1 font-mono font-semibold text-foreground disabled:cursor-default disabled:opacity-70" disabled={!onLangkahAnalisis || !!editor || !baris.langkah} onClick={() => onLangkahAnalisis?.(baris.langkah)} onFocus={() => onHoverBaris?.(baris)} onBlur={() => onHoverBaris?.(null)}>{baris.langkah || "—"}</button></td>
                    <td className="pr-2 font-mono text-foreground">{baris.skor || "—"}</td>
                    <td className="pr-2 font-mono text-foregroundGrey">{baris.balasan || "—"}</td>
                    <td className="text-right font-mono text-foregroundGrey">{baris.kedalaman || analisa.kedalaman || "?"}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : (
          <div
            className="grid min-h-[88px] place-items-center px-3 text-center text-[13px] text-foregroundGrey"
            title={analisa.galat || undefined}
          >
            {engineMemuat
              ? label("engineMemuat")
              : !engineSiap
                ? label("engineIsi")
                : analisa.menghitung
                  ? label("menghitung")
                  : analisa.galat
                    ? label("galatAnalisis")
                    : label("belumLangkah")}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`${tombol} h-[34px] flex-1 gap-2`}
          onClick={onKelolaEngine}
          disabled={!onKelolaEngine}
          title={onKelolaEngine ? label("kelolaEngine") : unavailable}
        >
          <Settings size={14} />
          {label("kelolaEngine")}
        </button>
        <button
          type="button"
          className="m-px flex h-[32px] w-6 shrink-0 flex-col overflow-hidden rounded-[3px] border border-border bg-backgroundBoxBox text-foregroundGrey transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted [@media(pointer:coarse)]:h-14 [@media(pointer:coarse)]:w-9"
          onClick={() => setDaftarEngine((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={daftarEngine}
          aria-label={label("pilihEngine")}
          title={label("pilihEngine")}
        >
          <span className="flex flex-1 items-center justify-center border-b border-border hover:bg-backgroundBoxBoxHover"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3 [@media(pointer:coarse)]:size-4" aria-hidden="true"><path d="m18 15-6-6-6 6" /></svg></span>
          <span className="flex flex-1 items-center justify-center hover:bg-backgroundBoxBoxHover"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3 [@media(pointer:coarse)]:size-4" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></span>
        </button>
      </div>
      {daftarEngine && (
        <div role="menu" aria-label={label("pilihEngine")} className="max-h-40 shrink-0 overflow-y-auto rounded-[6px] border border-border bg-backgroundDropdown py-1 shadow-lg">
          {DAFTAR_ENGINE.map((entri) => {
            const aktif = entri.id === (mesin?.idEngine ?? cariEngine().id);
            return (
              <button
                key={entri.id}
                type="button"
                role="menuitemradio"
                aria-checked={aktif}
                disabled={!mesin}
                onClick={() => {
                  mesin?.gantiEngine(entri.id);
                  setDaftarEngine(false);
                }}
                className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[13px] transition-colors hover:bg-backgroundDropdownHover disabled:cursor-not-allowed disabled:opacity-50 ${
                  aktif ? "bg-backgroundDropdownHover font-semibold text-foreground" : "text-foregroundGrey"
                }`}
              >
                <span className="truncate">{entri.label}</span>
                <span className="shrink-0 font-mono text-[11px] text-foregroundGrey">{entri.elo}</span>
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
