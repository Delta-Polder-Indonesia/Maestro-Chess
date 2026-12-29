import { TooltipLabel } from "../../../../components/ui/tooltip.jsx";
import { ExternalLink } from "lucide-react";
import { PilihRingkas } from "../../../../components/ui/index.js";

function TabelStatistik({ langkah, editor, onLangkah, label }) {
  return (
    <div className="overflow-x-auto" data-uji="database-statistik">
      <table className="w-full text-left text-xs"><thead><tr><th>{label("databaseLangkah")}</th><th>{label("pertandingan")}</th><th>{label("putih")}</th><th>{label("seri")}</th><th>{label("hitam")}</th></tr></thead>
        <tbody>{langkah.map((l) => <tr key={l.uci || l.san} className="border-t border-border"><td><button type="button" className="py-1.5 font-semibold text-foreground" disabled={l.san === "*" || !!editor} onClick={() => onLangkah?.(l.san)}>{l.san === "*" ? label("databaseAkhir") : l.san}</button></td><td>{l.total}</td><td>{l.putih}</td><td>{l.seri}</td><td>{l.hitam}</td></tr>)}</tbody>
      </table>
      {langkah.length === 0 && <p className="py-2 text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
    </div>
  );
}

function TabelPembukaan({ data, adaLangkah, onBukaGaris, label }) {
  const { status, galat, terbaik, lanjutan } = data;
  const persen = (v, games) => games > 0 && Number.isFinite(v) && v >= 0 && v <= 1 ? `${(v * 100).toFixed(1)}%` : "—";
  if (status === "memuat") {
    return <p role="status" className="text-xs text-foregroundGrey">{label("pembukaanMemuat")}</p>;
  }
  if (status === "galat") {
    return <p role="alert" className="text-xs text-foregroundGrey">{label("pembukaanGalat")}: {galat}</p>;
  }
  if (status !== "siap") return null;
  return (
    <div className="space-y-2" data-uji="database-pembukaan">
      {adaLangkah && terbaik ? (
        <div className="rounded border border-border bg-backgroundBox p-2" data-uji="pembukaan-posisi">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded bg-backgroundBoxBox px-1.5 py-0.5 text-[10px] font-semibold uppercase text-foregroundGrey">{terbaik.eco}</span>
            <TooltipLabel stabil label={terbaik.nama}><span className="min-w-0 truncate text-[13px] font-semibold text-foreground">{terbaik.nama}</span></TooltipLabel>
          </div>
          <p className="mt-1 text-[11px] text-foregroundGrey">{persen(terbaik.putih, terbaik.games)} {label("putih").toLowerCase()} · {persen(terbaik.seri, terbaik.games)} {label("seri").toLowerCase()} · {persen(terbaik.hitam, terbaik.games)} {label("hitam").toLowerCase()} · {terbaik.games > 0 ? terbaik.games.toLocaleString() : "—"} {label("pertandingan")} · Ø {terbaik.games > 0 && terbaik.rating > 0 ? terbaik.rating : "—"}</p>
        </div>
      ) : adaLangkah ? <p className="text-[12.5px] text-foregroundGrey">{label("pembukaanKosong")}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs"><thead><tr><th>{label("pembukaan")}</th><th>{label("putih")}</th><th>{label("seri")}</th><th>{label("hitam")}</th><th>{label("pertandingan")}</th></tr></thead>
          <tbody>{lanjutan.map((l, i) => (
            <tr key={`${l.eco}|${l.moves}|${l.nama}|${i}`} className="border-t border-border">
              <td className="max-w-0 py-1.5 pr-2">
                <TooltipLabel stabil label={label("pembukaanBuka")}><button type="button" disabled={!onBukaGaris} onClick={() => onBukaGaris?.(l)} className="block w-full min-w-0 text-left disabled:cursor-default">
                  <span className="flex min-w-0 items-center gap-1.5"><span className="shrink-0 rounded bg-backgroundBox px-1 text-[9px] font-semibold uppercase text-foregroundGrey">{l.eco}</span><span className="truncate font-semibold text-foreground">{l.nama}</span></span>
                  <span className="mt-0.5 block truncate text-[10px] text-foregroundGrey">{l.san}</span>
                </button></TooltipLabel>
              </td>
              <td>{persen(l.putih, l.games)}</td><td>{persen(l.seri, l.games)}</td><td>{persen(l.hitam, l.games)}</td><td>{l.games > 0 ? l.games.toLocaleString() : "—"}</td>
            </tr>
          ))}</tbody>
        </table>
        {lanjutan.length === 0 && <p className="py-2 text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
      </div>
    </div>
  );
}

/** Controlled Database unit: all tab/filter/token state, hooks, workers and
 * query lifecycles stay in PanelAnalisis. Unmounting this view must not reset
 * the parent state. The existing shared Strip is supplied as a React node.
 */
export default function PanelDatabase({
  label, sumber, setSumber, databaseDipilih, setDatabaseDipilih,
  kecepatan, setKecepatan, pilihanKecepatan, ratingFilter, setRatingFilter, pilihanRating,
  pembukaanMode, pembukaan, adaLangkah, onBukaGaris,
  database, databaseLichess, dbSub, editor, onLangkahDatabase,
  unavailable, id, tokenInput, setTokenInput, terapkanToken, strip, gaya,
}) {
  const { tombol } = gaya;
  return (
    <div className="flex h-full min-h-[260px] overflow-hidden">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden p-3">
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto" data-uji="database-kontrol">
          <div className="inline-flex shrink-0 whitespace-nowrap rounded border border-border bg-backgroundBox p-0.5 text-[11px]">
            {[
              ["lokal", "sumberLokal"],
              ["lichessAll", "lichessAll"],
              ["lichessMasters", "lichessMasters"],
            ].map(([v, kunci]) => (
              <button
                key={v}
                type="button"
                onClick={() => setSumber(v)}
                aria-pressed={sumber === v}
                className={`rounded px-1.5 py-1 transition-colors ${
                  sumber === v
                    ? "bg-backgroundBoxBox text-foreground"
                    : "text-foregroundGrey hover:text-foreground"
                }`}
              >
                {label(kunci)}
              </button>
            ))}
          </div>
          <TooltipLabel stabil label={sumber === "lichessMasters" ? label("filterMastersKet") : undefined} key={sumber}><fieldset
            disabled={sumber === "lichessMasters"}
            className="min-w-[168px] flex-1 disabled:opacity-50"
          >
            {sumber === "lokal" ? (
              <PilihRingkas
                ariaLabel={label("pilihDatabase")}
                lebar="w-full"
                nilai={databaseDipilih}
                pilihan={[{ id: "pembukaan", label: label("pembukaan") }, { id: "grandmaster", label: "Grandmaster" }]}
                onChange={setDatabaseDipilih}
              />
            ) : (
              <span className="flex items-center gap-1">
                <PilihRingkas
                  ariaLabel={label("kecepatan")}
                  lebar="min-w-0 flex-1"
                  nilai={kecepatan}
                  pilihan={pilihanKecepatan}
                  onChange={setKecepatan}
                />
                <PilihRingkas
                  ariaLabel={label("rating")}
                  lebar="min-w-0 flex-1"
                  nilai={ratingFilter}
                  pilihan={pilihanRating}
                  onChange={setRatingFilter}
                />
              </span>
            )}
          </fieldset></TooltipLabel>
        </div>
        {!pembukaanMode && <span className="shrink-0 text-right text-[11px] leading-none text-foregroundGrey">{`${sumber === "lokal" ? (database.data ? `${database.data.ids.length.toLocaleString()} ` : "— ") : (databaseLichess.status === "siap" && databaseLichess.data ? `${databaseLichess.data.total.toLocaleString()} ` : "— ")}${label("pertandingan")}`}</span>}
        <div className="min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto" data-uji="database-daftar-scroll">
        {sumber === "lokal" && pembukaanMode ? (
          <TabelPembukaan data={pembukaan} adaLangkah={adaLangkah} onBukaGaris={onBukaGaris} label={label} />
        ) : sumber === "lokal" ? (
          <>
            <p className="text-xs text-foregroundGrey" data-uji="database-lokal-cakupan">{label("databaseLokalCakupan")}</p>
            {(database.status === "impor" || database.status === "cari") && <p role="status" className="text-xs text-foregroundGrey">{label(database.status === "impor" ? "databaseIndeks" : "databaseCari")} {database.total ? `${database.selesai.toLocaleString()} / ${database.total.toLocaleString()}` : "…"}</p>}
            {database.status === "galat" && <p role="alert" className="flex flex-wrap items-center gap-2 text-xs text-foregroundGrey">{label("databaseGalat")}: {database.galat} <button type="button" className={tombol} onClick={database.cobaUlang}>{label("databaseCobaUlang")}</button></p>}
            {database.status === "siap" && database.data && database.cache && <p className="text-xs text-foregroundGrey">{label("databaseCache")}</p>}
            {database.gagal > 0 && <p className="text-xs text-foregroundGrey">{label("databaseDilewati")}: {database.gagal}</p>}
            {database.status === "siap" && database.data && dbSub === "statistik" && (
              <TabelStatistik langkah={database.data.langkah} editor={editor} onLangkah={onLangkahDatabase} label={label} />
            )}
            {database.status === "siap" && database.data && dbSub === "partai" && (
              <div data-uji="database-partai" className="space-y-2">
                <table className="w-full text-left text-xs"><thead><tr><th>{label("putih")}</th><th>{label("hitam")}</th><th>{label("databaseTanggal")}</th><th>{label("databaseHasil")}</th></tr></thead>
                  <tbody>{database.daftar.map((p) => <tr key={p.id} className="border-t border-border"><td><button type="button" className="py-1.5 text-left underline" onClick={() => database.buka(p.id)}>{p.putih}{p.putihElo ? ` (${p.putihElo})` : ""}</button></td><td>{p.hitam}{p.hitamElo ? ` (${p.hitamElo})` : ""}</td><td>{p.tanggal}</td><td>{p.hasil}</td></tr>)}</tbody>
                </table>
                {!database.data.ids.length && <p className="text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
                <div className="flex items-center gap-2"><button type="button" className={tombol} disabled={database.halaman <= 1} onClick={() => database.ubahHalaman(database.halaman - 1)}>{label("sebelum")}</button><span className="text-xs">{database.halaman} / {Math.max(1, Math.ceil(database.data.ids.length / 20))}</span><button type="button" className={tombol} disabled={database.halaman >= Math.ceil(database.data.ids.length / 20)} onClick={() => database.ubahHalaman(database.halaman + 1)}>{label("sesudah")}</button></div>
              </div>
            )}
            {dbSub === "opsi" && <p className="text-xs text-foregroundGrey">{unavailable}</p>}
          </>
        ) : (
          <>
            {databaseLichess.status === "cari" && <p role="status" className="text-xs text-foregroundGrey">{label("databaseCari")}…</p>}
            {databaseLichess.status === "galat" && <p role="alert" className="text-xs text-foregroundGrey">{label("databaseGalat")}: {label(databaseLichess.galat === "HTTP 429" ? "lichessBatas" : /^(responsInvalid|filterInvalid|jaringanGagal)$/.test(databaseLichess.galat) ? databaseLichess.galat : "lichessHttpGagal")} {/^HTTP \d{3}$/.test(databaseLichess.galat) ? `(${databaseLichess.galat})` : ""} <button type="button" className={tombol} onClick={databaseLichess.cobaUlang}>{label("databaseCobaUlang")}</button></p>}
            {/401|403/.test(databaseLichess.galat) && <p role="alert" className="text-xs text-foregroundGrey">{label("lichess401Token")} <a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer" className="underline">lichess.org/account/oauth/token</a></p>}
            {databaseLichess.status === "siap" && databaseLichess.data && dbSub === "statistik" && (
              <TabelStatistik langkah={databaseLichess.data.langkah} editor={editor} onLangkah={onLangkahDatabase} label={label} />
            )}
            {databaseLichess.status === "siap" && databaseLichess.data && dbSub === "partai" && (
              <div data-uji="database-partai" className="space-y-2">
                <table className="w-full text-left text-xs"><thead><tr><th>{label("putih")}</th><th>{label("hitam")}</th><th>{label("databaseTanggal")}</th><th>{label("databaseHasil")}</th></tr></thead>
                  <tbody>{databaseLichess.data.daftar.map((p) => <tr key={p.id} className="border-t border-border"><td><TooltipLabel stabil label={label("lichessPartaiHint")}><a href={`https://lichess.org/${p.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 py-1.5 text-left text-foreground underline">{p.putih}{p.putihElo ? ` (${p.putihElo})` : ""}<ExternalLink size={11} className="shrink-0 text-foregroundGrey" /></a></TooltipLabel></td><td className="py-1.5 text-foreground">{p.hitam}{p.hitamElo ? ` (${p.hitamElo})` : ""}</td><td className="py-1.5 text-foregroundGrey">{p.tanggal}</td><td className="py-1.5 text-foregroundGrey">{p.hasil}</td></tr>)}</tbody>
                </table>
                {!databaseLichess.data.daftar.length && <p className="text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
                <p className="text-[11px] text-foregroundGrey">{label("lichessPartaiHint")}</p>
              </div>
            )}
            {dbSub === "opsi" && (
              <div className="space-y-2 text-[12.5px] text-foreground" data-uji="opsi-lichess">
                <p className="text-xs text-foregroundGrey">{label("sumberLichessKet")}</p>
                <label htmlFor={`${id}-token-lichess`} className="block text-xs font-medium text-foreground">{label("tokenLichess")}</label>
                <form className="flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); terapkanToken(tokenInput); }}>
                  <input
                    id={`${id}-token-lichess`}
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    onBlur={() => terapkanToken(tokenInput)}
                    placeholder={label("tokenLichessPlaceholder")}
                    aria-label={label("tokenLichess")}
                    className="h-8 min-w-0 flex-1 rounded border border-border bg-background px-2 text-xs text-foreground placeholder:text-foregroundGrey"
                  />
                  <button type="submit" className={tombol}>{label("tokenLichessTerapkan")}</button>
                  {tokenInput && <button type="button" className={tombol} onClick={() => terapkanToken("")}>{label("tokenLichessHapus")}</button>}
                </form>
                <p className="text-[11px] leading-snug text-foregroundGrey">{label("tokenLichessHint")}</p>
                <a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-foreground underline">{label("tokenLichessBuat")}<ExternalLink size={11} className="shrink-0" /></a>
              </div>
            )}
          </>
        )}
        </div>
      </div>
      {!pembukaanMode && strip}
    </div>
  );
}
