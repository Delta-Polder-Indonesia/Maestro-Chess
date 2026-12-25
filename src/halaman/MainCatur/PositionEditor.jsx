import { useEffect, useRef } from "react";
import { urlBidak } from "../../components/chess/setBidak.js";

const BIDAK = ["P", "N", "B", "R", "Q", "K", "p", "n", "b", "r", "q", "k"];
const ROKADE = ["K", "Q", "k", "q"];

export default function PositionEditor({ editor, setBidak, papanRef, teks, draft, pilih, letak, terapkan, reset, kosong, t }) {
  const input = useRef(null);
  const seret = useRef(null);
  const abaikanKlik = useRef(false);
  useEffect(() => { input.current?.focus(); }, []);

  function jatuh(e, bidak) {
    const awal = seret.current;
    seret.current = null;
    if (!awal || Math.hypot(e.clientX - awal.x, e.clientY - awal.y) < 5) return;
    abaikanKlik.current = true;
    setTimeout(() => { abaikanKlik.current = false; }, 0);
    const petak = typeof document === "undefined" ? null : document.elementFromPoint?.(e.clientX, e.clientY)?.closest?.("[data-petak]");
    if (petak && papanRef?.current?.contains?.(petak)) letak(petak.getAttribute("data-petak"), bidak);
  }

  function rokade(kode, aktif) {
    const hak = new Set(editor.draft.rokade === "-" ? [] : editor.draft.rokade);
    if (aktif) hak.add(kode); else hak.delete(kode);
    draft({ ...editor.draft, rokade: ROKADE.filter((v) => hak.has(v)).join("") || "-" });
  }

  return <div className="main-catur__editor" data-uji="main-editor">
    <div className="main-catur__editor-fen">
      <label htmlFor="main-editor-fen">{t("fen")}</label>
      <input id="main-editor-fen" ref={input} value={editor.teks} onChange={(e) => teks(e.target.value)} aria-invalid={editor.galat || undefined} />
      <button type="button" onClick={terapkan}>{t("apply")}</button>
      <button type="button" onClick={reset}>{t("reset")}</button>
    </div>
    <div className="main-catur__editor-opsi">
      <label><span>{t("turn")}</span><select aria-label={t("turn")} value={editor.draft.giliran} onChange={(e) => draft({ ...editor.draft, giliran: e.target.value, ep: "-" })}><option value="w">{t("white")}</option><option value="b">{t("black")}</option></select></label>
      <div role="group" aria-label={t("castling")}>
        {ROKADE.map((kode) => <label key={kode} title={`${t(kode === kode.toUpperCase() ? "white" : "black")}: ${kode.toLowerCase() === "k" ? "O-O" : "O-O-O"}`}><input type="checkbox" checked={editor.draft.rokade.includes(kode)} onChange={(e) => rokade(kode, e.target.checked)} aria-label={`${t(kode === kode.toUpperCase() ? "white" : "black")}: ${kode.toLowerCase() === "k" ? "O-O" : "O-O-O"}`} /><span>{kode === kode.toUpperCase() ? "W" : "B"} {kode.toLowerCase() === "k" ? "O-O" : "O-O-O"}</span></label>)}
      </div>
      <button type="button" onClick={kosong}>{t("clearBoard")}</button>
    </div>
    <div className="main-catur__palet" role="group" aria-label={t("pieces")}>
      {BIDAK.map((bidak) => {
        const nama = `${t(bidak === bidak.toUpperCase() ? "white" : "black")}: ${t(`piece_${bidak.toLowerCase()}`)}`;
        return <button key={bidak} type="button" aria-label={nama} title={nama} aria-pressed={editor.bidak === bidak} data-piece={bidak}
          onPointerDown={(e) => { if (e.button !== 0) return; seret.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
          onPointerUp={(e) => jatuh(e, bidak)} onPointerCancel={() => { seret.current = null; }}
          onClick={() => { if (abaikanKlik.current) { abaikanKlik.current = false; return; } pilih(bidak); }}>
          <span aria-hidden="true" style={{ backgroundImage: `url("${urlBidak(setBidak, bidak)}")` }} />
        </button>;
      })}
    </div>
    <span className="main-catur__editor-hint" role={editor.galat ? "alert" : "status"}>{t(editor.galat ? "invalidFen" : "editorHint")}</span>
  </div>;
}
