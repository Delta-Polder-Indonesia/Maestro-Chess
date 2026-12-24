import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowDownUp, Camera, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Eraser, Eye, EyeOff, FileText, List, Pencil, Search, SearchCheck, Share2, Undo2 } from "lucide-react";
import PositionEditor from "./PositionEditor.jsx";

function Aksi({ title, children, onClick, pressed, disabled = false }) {
  return <button type="button" className="main-catur__ikon" aria-label={title} title={title} aria-pressed={pressed} disabled={disabled} onClick={onClick}>{children}</button>;
}

function barisNotasi(langkah, startFen) {
  const fields = startFen?.split(/\s+/) ?? [];
  const awal = Number(fields[5]) || 1;
  const hitamDulu = fields[1] === "b";
  const baris = [];
  langkah.forEach((san, i) => {
    const putih = hitamDulu ? i % 2 === 1 : i % 2 === 0;
    const nomor = awal + Math.floor((i + (hitamDulu ? 1 : 0)) / 2);
    if (putih || i === 0) baris.push({ nomor, w: null, b: null });
    const entri = { san, ply: i + 1 };
    baris[baris.length - 1][putih ? "w" : "b"] = entri;
  });
  return baris;
}

export default function NotationPanel({ phase, end, moves, startFen, ply, goto, opening, flip, hidden, setHidden, screenshot, save, share, editor, bukaEditor, editorTeks, editorDraft, editorPilih, editorLetak, editorTerapkan, editorReset, editorKosong, setBidak, papanRef, takeback, takebackDisabled, analyze, clear, t }) {
  const [cari, setCari] = useState(false);
  const [query, setQuery] = useState("");
  const [duaKolom, setDuaKolom] = useState(true);
  const inputCari = useRef(null);
  const aktif = useRef(null);
  const baris = barisNotasi(moves, startFen);
  const needle = query.trim().toLowerCase();
  const cocok = (san) => !needle || san.toLowerCase().includes(needle);
  useEffect(() => { if (cari) inputCari.current?.focus(); }, [cari]);
  useEffect(() => {
    const tombol = aktif.current;
    const daftar = tombol?.closest?.(".main-catur__daftar");
    if (!tombol || !daftar) return;
    const a = tombol.getBoundingClientRect(), b = daftar.getBoundingClientRect();
    if (a.top < b.top) daftar.scrollTop += a.top - b.top;
    else if (a.bottom > b.bottom) daftar.scrollTop += a.bottom - b.bottom;
  }, [ply, duaKolom]);

  const langkah = (entri) => entri && cocok(entri.san) ? <button key={entri.ply} ref={ply === entri.ply ? aktif : null} type="button" tabIndex={hidden ? -1 : undefined} aria-current={ply === entri.ply ? "step" : undefined} data-ply={entri.ply} onClick={() => goto(entri.ply)}>{entri.san}</button> : <span key={entri?.ply ?? "kosong"} />;
  return <section className={`main-catur__notasi${editor ? " main-catur__notasi--editor" : ""}`} aria-label={t("notation")} data-uji="main-notasi">
    <div className="main-catur__notasi-kotak">
      <div className="main-catur__alat" role="toolbar" aria-label={t("boardTools")}>
        <Aksi title={t("screenshot")} onClick={screenshot}><Camera size={16} aria-hidden="true" /></Aksi>
        {takeback ? <Aksi title={t("takeBack")} onClick={takeback} disabled={takebackDisabled}><Undo2 size={16} aria-hidden="true" /></Aksi> : null}
        <Aksi title={t("search")} pressed={cari} onClick={() => { setCari((v) => !v); if (cari) setQuery(""); }}><Search size={16} aria-hidden="true" /></Aksi>
        {!editor ? <Aksi title={t("analyze")} onClick={analyze}><SearchCheck size={16} aria-hidden="true" /></Aksi> : null}
        <Aksi title={t("clearDrawings")} onClick={clear}><Eraser size={16} aria-hidden="true" /></Aksi>
        {phase === "setup" ? <Aksi title={t("edit")} pressed={!!editor} onClick={bukaEditor}><Pencil size={16} aria-hidden="true" /></Aksi> : null}
        <Aksi title={t("flip")} onClick={flip}><ArrowDownUp size={16} aria-hidden="true" /></Aksi>
      </div>
      <div className="main-catur__notasi-isi">
        <div className="main-catur__notasi-header">
          <span title={opening || t("starting")} data-uji="main-opening">{opening || t("starting")}</span>
          <div>
            <Aksi title={t(hidden ? "showMoves" : "hideMoves")} pressed={!!hidden} onClick={() => setHidden((v) => !v)}>{hidden ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}</Aksi>
            <Aksi title={t("columns")} pressed={duaKolom} onClick={() => setDuaKolom((v) => !v)}><List size={16} aria-hidden="true" /></Aksi>
            <Aksi title={t("savePgn")} onClick={save}><FileText size={16} aria-hidden="true" /></Aksi>
            <Aksi title={t("share")} onClick={share}><Share2 size={16} aria-hidden="true" /></Aksi>
          </div>
        </div>
        {cari && !editor ? <div className="main-catur__cari"><input ref={inputCari} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchMoves")} aria-label={t("searchMoves")} /><button type="button" onClick={() => { setCari(false); setQuery(""); }} aria-label={t("close")}>×</button></div> : null}
        {editor ? <PositionEditor editor={editor} setBidak={setBidak} papanRef={papanRef} teks={editorTeks} draft={editorDraft} pilih={editorPilih} letak={editorLetak} terapkan={editorTerapkan} reset={editorReset} kosong={editorKosong} t={t} /> : <div className="main-catur__daftar-wadah">
          <div className="main-catur__daftar" aria-live="polite">
            <div className={duaKolom ? "main-catur__langkah" : "main-catur__langkah main-catur__langkah--baris"} aria-hidden={hidden || undefined}>
              {baris.map((baris) => <Fragment key={baris.nomor}><span className="main-catur__nomor">{baris.nomor}{baris.w ? "." : "..."}</span>{langkah(baris.w)}{langkah(baris.b)}</Fragment>)}
            </div>
            {end ? <div className="main-catur__ringkasan" aria-hidden={hidden || undefined}><strong>{end.result}</strong><em>{end.result === "1-0" ? t("whiteWins") : end.result === "0-1" ? t("blackWins") : end.result === "*" ? t("aborted") : t("draw")}</em></div> : null}
          </div>
          {hidden ? <div className="main-catur__selubung" aria-hidden="true" /> : null}
        </div>}
      </div>
    </div>
    {!editor ? <div className="main-catur__nav" role="group" aria-label={t("navigation")}>
      <button type="button" onClick={() => goto(0)} disabled={ply === 0} aria-label={t("first")} title={t("first")}><ChevronsLeft size={15} aria-hidden="true" /></button>
      <button type="button" onClick={() => goto(ply - 1)} disabled={ply === 0} aria-label={t("previous")} title={t("previous")}><ChevronLeft size={15} aria-hidden="true" /></button>
      <button type="button" onClick={() => goto(ply + 1)} disabled={ply >= moves.length} aria-label={t("next")} title={t("next")}><ChevronRight size={15} aria-hidden="true" /></button>
      <button type="button" onClick={() => goto(moves.length)} disabled={ply >= moves.length} aria-label={t("last")} title={t("last")}><ChevronsRight size={15} aria-hidden="true" /></button>
    </div> : null}
  </section>;
}
