import { Children } from "react";
import { ArrowLeftRight, ChevronDown, Cpu, User } from "lucide-react";
import PilihRingkas from "../../components/ui/pilihRingkas.jsx";
import { batasBawaan, MAIA } from "./domain.js";

const angka = (nilai) => Number(nilai.target.value);

function Segmen({ children, label }) {
  return <div className="main-catur__segmen" role="group" aria-label={label}>{children}</div>;
}

function Pilihan({ value, onChange, label, children, ringkas = false }) {
  if (ringkas) {
    const pilihan = Children.toArray(children).map((opsi) => ({ id: opsi.props.value, label: opsi.props.children }));
    return <div className="main-catur__select main-catur__select--ringkas"><PilihRingkas nilai={value} pilihan={pilihan} onChange={(nilai) => onChange({ target: { value: nilai } })} ariaLabel={label} lebar="w-full" /></div>;
  }
  return <div className="main-catur__select"><select value={value} onChange={onChange} aria-label={label}>{children}</select><ChevronDown size={13} aria-hidden="true" /></div>;
}

function Pemain({ warna, pemain, engines, ubah, acak, t }) {
  const mesin = pemain.type === "engine";
  const maia = mesin && pemain.engine === MAIA;
  const warnaTeks = acak ? `${t("random")} ${acak}` : t(warna === "w" ? "white" : "black");
  const label = (kunci) => `${warnaTeks}: ${t(kunci)}`;
  const ganti = (kunci, nilai) => ubah(warna, { [kunci]: nilai });
  return <section className="main-catur__pemain" aria-label={warnaTeks}>
    <Segmen label={label("playerType")}>
      <button type="button" aria-pressed={!mesin} onClick={() => ganti("type", "human")}><User size={14} aria-hidden="true" />{t("human")}</button>
      <button type="button" aria-pressed={mesin} onClick={() => ganti("type", "engine")}><Cpu size={14} aria-hidden="true" />{t("engine")}</button>
    </Segmen>
    {mesin ? <Pilihan ringkas={warna === "b"} label={label("engine")} value={pemain.engine} onChange={(e) => ganti("engine", e.target.value)}>
      {engines.map((item) => <option key={item.id} value={item.id}>{item.id === "stockfish-16.1-lite" ? "Stockfish 16.1" : item.label}</option>)}
      <option value={MAIA}>Maia 3</option>
    </Pilihan> : <input className="main-catur__nama" type="text" maxLength={60} value={pemain.name} onChange={(e) => ganti("name", e.target.value)} aria-label={label("name")} placeholder={label("namePlaceholder")} />}

    <div className="main-catur__divider">{t("timeSettings")}</div>
    <Segmen label={label("timeSettings")}>
      <button type="button" aria-pressed={pemain.timeMode === "time"} onClick={() => ganti("timeMode", "time")}>{t("time")}</button>
      <button type="button" aria-pressed={pemain.timeMode === "unlimited"} onClick={() => ganti("timeMode", "unlimited")}>{t("unlimited")}</button>
    </Segmen>
    {pemain.timeMode === "time" ? <div className="main-catur__waktu">
      <label><span>{t("time")}</span><span className="main-catur__satuan"><input type="number" min="1" max="999" value={pemain.time || ""} onChange={(e) => ganti("time", angka(e))} aria-label={label("time")} /><Pilihan value={pemain.timeUnit} label={label("timeUnit")} onChange={(e) => ganti("timeUnit", e.target.value)}><option value="m">m</option><option value="s">s</option><option value="h">h</option></Pilihan></span></label>
      <label><span>{t("increment")}</span><span className="main-catur__satuan"><input type="number" min="0" max="999" value={pemain.increment} onChange={(e) => ganti("increment", angka(e))} aria-label={label("increment")} /><Pilihan value={pemain.incrementUnit} label={label("incrementUnit")} onChange={(e) => ganti("incrementUnit", e.target.value)}><option value="s">s</option><option value="m">m</option></Pilihan></span></label>
    </div> : mesin ? <div className="main-catur__waktu main-catur__batas">
      <Pilihan label={label("limit")} value={pemain.limitMode} onChange={(e) => ubah(warna, { limitMode: e.target.value, limitValue: batasBawaan(e.target.value) })}><option value="depth">{t("depth")}</option><option value="nodes">{t("nodes")}</option><option value="time">{t("time")}</option></Pilihan>
      <input type="number" min="1" max={pemain.limitMode === "depth" ? 128 : 1000000000} value={pemain.limitValue || ""} onChange={(e) => ganti("limitValue", angka(e))} aria-label={label("limitValue")} title={pemain.limitMode === "time" ? t("milliseconds") : undefined} disabled={maia} />
    </div> : null}

    {mesin ? <>
      <div className="main-catur__divider">{t("engineSettings")}</div>
      <div className="main-catur__pengaturan"><span>{t("threads")}</span><Segmen label={label("threads")}>
        {[1, 2].map((n) => <button key={n} type="button" aria-pressed={pemain.threads === n} disabled={maia} title={maia ? t("maiaOptions") : t("localThreads")} onClick={() => ganti("threads", n)}>{n}</button>)}
      </Segmen></div>
      <label className="main-catur__pengaturan"><span>{t("hash")}</span><input type="range" min="1" max="100" value={pemain.hash} onChange={(e) => ganti("hash", angka(e))} style={{ "--main-hash": `${(pemain.hash - 1) / 99 * 100}%` }} aria-label={label("hash")} title={maia ? t("maiaOptions") : `${pemain.hash} MB`} disabled={maia} /></label>
    </> : null}
  </section>;
}

export default function SetupPanel({ setup, engines, ubah, tukar, samaWaktu, buku, autoFlip, mulai, t }) {
  const acak = setup.color === "r";
  return <section className="main-catur__panel" aria-label={t("setup")} data-uji="main-setup">
    <div className="main-catur__setup-scroll">
      <div className="main-catur__warna">
        <span>{t(acak ? "random" : setup.order[0] === "w" ? "white" : "black")}</span>
        <button type="button" onClick={tukar} aria-label={t("swap")} title={t("swap")}><ArrowLeftRight size={17} aria-hidden="true" /></button>
        <span>{t(acak ? "random" : setup.order[1] === "w" ? "white" : "black")}</span>
      </div>
      <div className="main-catur__kolom">{setup.order.map((warna, index) => <Pemain key={warna} warna={warna} pemain={setup[warna]} engines={engines} ubah={ubah} acak={acak ? index + 1 : null} t={t} />)}</div>
      <div className="main-catur__cek">
        <label><input type="checkbox" checked={setup.sameTime} onChange={(e) => samaWaktu(e.target.checked)} /><span>{t("sameTime")}</span></label>
        {setup.w.type === "human" && setup.b.type === "human" ? <label><input type="checkbox" checked={setup.autoFlip !== false} onChange={(e) => autoFlip(e.target.checked)} /><span>{t("autoFlip")}</span></label> : null}
        <div />
        <label><input type="checkbox" checked={setup.openingBook} onChange={(e) => buku(e.target.checked)} /><span>{t("openingBook")}</span></label>
      </div>
    </div>
    <div className="main-catur__footer"><button type="button" className="main-catur__mulai" onClick={mulai}>{t("start")}</button></div>
  </section>;
}
