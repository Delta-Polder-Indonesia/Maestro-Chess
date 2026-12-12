import usePratinjauNotasi from "../../logika/usePratinjauNotasi.js";
import PratinjauNotasi from "./PratinjauNotasi.jsx";
import { IkonAwalPartai, IkonLangkahMundur, IkonLangkahMaju, IkonAkhirPartai, IkonMagnifierChecker, IkonBalikPapan, IkonHandPawn, IkonDocumentBookPawn } from "../../../../components/svg/index.js";
import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { Fragment } from "react";
import { Camera, Copy, Eye, FileText, List, Save, Share2, Target } from "lucide-react";
import { kategoriReport } from "../../logika/penilaianReport.js";

function Notasi({ riwayat, indeks, navigasi, duaKolom, pohon, label, labelPenilaian, tampilkanPratinjau, tutupPratinjau }) {
  if (riwayat.length === 1) {
    return <p className="text-xs italic text-foregroundGrey">{label("petunjuk")}</p>;
  }
  const tombolLangkah = (gerak, i) => (
    <TooltipLabel stabil label={gerak.komentar || undefined} key={i}><button
      type="button"
      onClick={() => { tutupPratinjau(); navigasi(i + 1); }}
      onMouseEnter={(event) => tampilkanPratinjau(event, gerak)}
      onMouseLeave={tutupPratinjau}
      onFocus={(event) => tampilkanPratinjau(event, gerak)}
      onBlur={tutupPratinjau}
      aria-current={indeks === i + 1 ? "step" : undefined}
      className={`rounded px-1.5 py-0.5 text-left font-mono text-xs transition-colors ${
        indeks === i + 1
          ? "bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker"
          : "text-foreground hover:bg-backgroundBoxBoxHover"
      }`}
    >
      <span>{gerak.san}</span>
      {gerak.nag ? <span className="ml-0.5 text-backgroundBoxBoxHighlighted">{gerak.nag}</span> : null}
      {kategoriReport(gerak.penilaianReport) && <span className="ml-1 text-foregroundGrey">({labelPenilaian(kategoriReport(gerak.penilaianReport))})</span>}
    </button></TooltipLabel>
  );
  const langkah = riwayat.slice(1).map((gerak, i) => {
    const [, giliran, , , , nomor] = riwayat[i].fen.split(" ");
    return { gerak, i, giliran, nomor };
  });
  if (pohon) {
    return (
      <ol className="flex flex-col gap-0.5" data-uji="notasi-pohon">
        {langkah.map(({ gerak, i, giliran, nomor }) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-right text-xs text-foregroundGrey">{nomor}{giliran === "w" ? "." : "..."}</span>
            {tombolLangkah(gerak, i)}
          </li>
        ))}
      </ol>
    );
  }
  if (duaKolom) {
    const baris = [];
    for (const entri of langkah) {
      if (entri.giliran === "w" || !baris.length) baris.push({ nomor: entri.nomor });
      baris[baris.length - 1][entri.giliran] = entri;
    }
    return (
      <div className="grid grid-cols-[28px_1fr_1fr] items-center gap-x-1 gap-y-0.5" data-uji="notasi-dua-kolom">
        {baris.map(({ nomor, w, b }, i) => (
          <Fragment key={i}>
            <span className="text-xs text-foregroundGrey">{nomor}.</span>
            {w ? tombolLangkah(w.gerak, w.i) : <span />}
            {b ? tombolLangkah(b.gerak, b.i) : <span />}
          </Fragment>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[12.5px]">
      {langkah.map(({ gerak, i, giliran, nomor }) => (
        <Fragment key={i}>
          {(giliran === "w" || i === 0) && <span className="text-xs text-foregroundGrey">{nomor}{giliran === "w" ? "." : "..."}</span>}
          {tombolLangkah(gerak, i)}
        </Fragment>
      ))}
    </div>
  );
}

/** Controlled view: canonical history, UI state, refs and handlers stay in the parents. */
export default function PanelNotasi({
  aktif = true, pratinjauAktif = false, tema, setBidak, orientasi,
  riwayat,
  indeks,
  navigasi,
  onResetPapan,
  salinPgn,
  duaKolom,
  pohon,
  label,
  labelPenilaian,
  ambilTangkapan,
  onTampilPanah,
  tampilPanah,
  onMulaiEditor,
  simpanPgn,
  balik,
  pesan,
  judulNotasi,
  pembukaanDikenali = false,
  tampilkanBidak,
  onTampilkanBidak,
  setDuaKolom,
  setPohon,
  bagikan,
  sematkan,
  analisa,
  hasil,
  gaya,
}) {
  const { ikon, navTombol } = gaya;
  const { pratinjau, tampilkan, tutup } = usePratinjauNotasi({ riwayat, indeks, aktif, duaKolom, pohon, pratinjauAktif });
  return (
    <>
      <section
        className="flex h-[176px] shrink-0 overflow-hidden rounded border border-border bg-backgroundBox"
        aria-label={label("notasi")}
      >
        <div className="papan-notasi-toolbar flex min-h-0 w-[38px] shrink-0 flex-col items-center gap-1 overflow-y-auto overflow-x-hidden border-r border-border py-2">
          {[
            [IkonHandPawn, "editPosisi", onMulaiEditor, 16],
            [IkonMagnifierChecker, "resetPapan", onResetPapan, 16],
            [IkonBalikPapan, "balik", balik, 16],
          ].map(([Icon, kunci, aksi, size]) => (
            <TooltipLabel key={kunci} label={label(kunci)} side="right">
              <button
                type="button"
                className={`${ikon} ${kunci === "tandaiLangkah" && tampilPanah ? "text-backgroundBoxBoxHighlighted" : ""}`}
                onClick={aksi}
                aria-label={label(kunci)}
                aria-pressed={kunci === "tandaiLangkah" ? tampilPanah : undefined}
              >
                <Icon size={size} />
              </button>
            </TooltipLabel>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
            <div className="flex min-w-0 flex-1 items-center gap-1.5 text-foreground">
              {pembukaanDikenali && !pesan ? <IkonDocumentBookPawn size={20} /> : null}
              <TooltipLabel stabil label={pesan || judulNotasi}><span data-uji="judul-notasi" className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-foreground">
                {pesan || judulNotasi}
              </span></TooltipLabel>
            </div>
            <div className="flex max-w-full shrink-0 items-center gap-1 overflow-x-auto text-foregroundGrey" data-uji="notasi-aksi-header">
              {[
                [Camera, "ambilSnapshot", ambilTangkapan],
                [Target, "tandaiLangkah", () => onTampilPanah?.(!tampilPanah)],
                [Save, "simpanPgn", simpanPgn],
                [Copy, "salinPgn", salinPgn],
              ].map(([Icon, kunci, aksi]) => (
                <TooltipLabel key={kunci} label={label(kunci)} side="top">
                  <button
                    type="button"
                    className={`${ikon} ${kunci === "tandaiLangkah" && tampilPanah ? "text-backgroundBoxBoxHighlighted" : ""}`}
                    onClick={aksi}
                    aria-label={label(kunci)}
                    aria-pressed={kunci === "tandaiLangkah" ? tampilPanah : undefined}
                  >
                    <Icon size={16} />
                  </button>
                </TooltipLabel>
              ))}
              <TooltipLabel stabil label={label("tampilkanBidak")}><button
                type="button"
                className={`${ikon} ${!tampilkanBidak ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                onClick={() => onTampilkanBidak?.(!tampilkanBidak)}
                aria-pressed={!tampilkanBidak}
                aria-label={label("tampilkanBidak")}
              >
                <Eye size={14} />
              </button></TooltipLabel>
              <TooltipLabel stabil label={label("daftarDuaKolom")}><button
                type="button"
                className={`${ikon} ${duaKolom ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                onClick={() => { setDuaKolom((v) => !v); setPohon(false); }}
                aria-pressed={duaKolom}
                aria-label={label("daftarDuaKolom")}
              >
                <List size={14} />
              </button></TooltipLabel>
              <TooltipLabel stabil label={label("tampilanPohon")}><button
                type="button"
                className={`${ikon} ${pohon ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                onClick={() => { setPohon((v) => !v); setDuaKolom(false); }}
                aria-pressed={pohon}
                aria-label={label("tampilanPohon")}
              >
                <FileText size={14} />
              </button></TooltipLabel>
              <TooltipLabel stabil label={label("bagikan")}><button type="button" className={ikon} onClick={bagikan} aria-label={label("bagikan")}>
                <Share2 size={14} />
              </button></TooltipLabel>
            </div>
          </div>
          {sematkan && analisa.baris.length > 0 && (
            <div
              data-uji="engine-tersemat"
              className="flex shrink-0 items-center gap-2 border-b border-border bg-backgroundBoxDarker px-3 py-1.5 font-mono text-[11.5px]"
            >
              <span className="shrink-0 rounded border border-border px-1 py-0.5 text-[11px] font-semibold text-foreground">
                {analisa.baris[0].skor || "—"}
              </span>
              <span className="min-w-0 flex-1 truncate text-foreground">{analisa.baris[0].teks}</span>
              <span className="shrink-0 text-foregroundGrey">d{analisa.kedalaman || 0}</span>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
            <Notasi riwayat={riwayat} indeks={indeks} navigasi={navigasi} duaKolom={duaKolom} pohon={pohon} label={label} labelPenilaian={labelPenilaian} tampilkanPratinjau={tampilkan} tutupPratinjau={tutup} />
          </div>
          {hasil && (
            <div data-uji="hasil-papan" role="status" className="shrink-0 border-t border-border px-3 py-1.5 text-center">
              <div className="text-[15px] font-semibold leading-snug text-foreground">{hasil.skor}</div>
              <div className="text-[12px] italic leading-snug text-foregroundGrey">{label(hasil.kunci)}</div>
            </div>
          )}
        </div>
      </section>

      {pratinjau ? <PratinjauNotasi gerak={pratinjau.gerak} rect={pratinjau.rect} tema={tema} setBidak={setBidak} orientasi={orientasi} /> : null}
      <nav aria-label={label("navigasi")} className="grid h-8 shrink-0 grid-cols-4 gap-2">
        {[
          [IkonAwalPartai, "awal", 0],
          [IkonLangkahMundur, "sebelum", indeks - 1],
          [IkonLangkahMaju, "sesudah", indeks + 1],
          [IkonAkhirPartai, "akhir", riwayat.length - 1],
        ].map(([Icon, nama, ke]) => (
          <TooltipLabel stabil label={label(nama)} key={nama}><button
            type="button"
            aria-label={label(nama)}
            disabled={
              nama === "awal" || nama === "sebelum"
                ? indeks === 0
                : indeks === riwayat.length - 1
            }
            onClick={() => navigasi(ke)}
            className={navTombol}
          >
            <Icon className="h-6 w-6" />
          </button></TooltipLabel>
        ))}
      </nav>
    </>
  );
}
