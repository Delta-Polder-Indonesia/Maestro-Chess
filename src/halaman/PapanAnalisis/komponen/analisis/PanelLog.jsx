import { Copy, RefreshCw, Search, Terminal } from "lucide-react";

/** Controlled view; state and engine/report lifecycles remain in the existing owners. */
export default function PanelLog({
  disabled, label, setFilterLog, filterLog, gaya
}) {
  const { ikon, input } = gaya;
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex overflow-hidden rounded border border-border bg-backgroundBoxBox">
          <button
            type="button"
            className={`${ikon} h-[26px] w-7 rounded-none`}
            {...disabled}
            aria-label={label("segarkanLog")}
            title={label("segarkanLog")}
          >
            <RefreshCw size={14} />
          </button>
          <button
            type="button"
            className={`${ikon} h-[26px] w-7 rounded-none border-l border-border`}
            {...disabled}
            aria-label={label("salinLog")}
            title={label("salinLog")}
          >
            <Copy size={14} />
          </button>
        </div>
        <div className="flex rounded border border-border bg-backgroundBoxBox p-0.5 text-[11px]">
          {[
            ["all", label("semua")],
            ["gui", "GUI"],
            ["engine", label("engine")],
          ].map(([v, teks]) => (
            <button
              key={v}
              type="button"
              onClick={() => setFilterLog(v)}
              aria-pressed={filterLog === v}
              className={`rounded px-2 py-0.5 transition-colors ${
                filterLog === v
                  ? "bg-backgroundBoxDarker text-foreground"
                  : "text-foregroundGrey hover:text-foreground"
              }`}
            >
              {teks}
            </button>
          ))}
        </div>
        <div className="relative min-w-[100px] flex-1">
          <Search
            size={12}
            className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-foregroundGrey"
          />
          <input
            readOnly
            className={`${input} h-[26px] w-full py-0 pl-6 pr-2 text-[11px]`}
            placeholder={label("filterLog")}
            aria-label={label("filterLog")}
          />
        </div>
        <select
          className={`${input} h-[26px] py-0 text-[11px]`}
          {...disabled}
          aria-label={label("pilihEngine")}
        >
          <option>Stockfish</option>
        </select>
      </div>
      <div className="flex min-h-[180px] flex-1 flex-col items-center justify-center gap-2 text-foregroundGrey">
        <div className="grid h-8 w-8 place-items-center rounded border border-border">
          <Terminal size={16} />
        </div>
        <span className="text-[12.5px]">{label("logIsi")}</span>
      </div>
    </>
  );
}
