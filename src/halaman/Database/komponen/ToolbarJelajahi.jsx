import { useI18n } from "../../../lib/i18n.jsx";
import { tekanPanahTab } from "../../../components/ui/navigasi/index.js";
import { IkonSearch } from "./ikonDatabase.jsx";

export default function ToolbarJelajahi({ idTab, tampilan, setTampilan, cari, setCari, kontrolFilter }) {
  const { t } = useI18n();
  return (
      <div data-uji="database-jelajahi-toolbar" className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <div data-uji="database-jelajahi-tab-cari" className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div
          role="tablist"
          aria-label={t("analisa.basisData.judul")}
          onKeyDown={tekanPanahTab}
          className="flex shrink-0 rounded-borderRoundness border border-border bg-backgroundBoxBox p-0.5 w-full sm:w-auto overflow-x-auto"
        >
          {[
            { k: "partai", label: t("analisa.basisData.dataGames") },
            { k: "pemain", label: t("analisa.basisData.dataPlayers") },
            { k: "event", label: t("analisa.basisData.dataEvents") },
          ].map((tab) => (
            <button
              key={tab.k}
              type="button"
              role="tab"
              id={`${idTab}-${tab.k}`}
              aria-controls={`${idTab}-panel`}
              aria-selected={tampilan === tab.k}
              tabIndex={tampilan === tab.k ? 0 : -1}
              onClick={() => setTampilan(tab.k)}
              className={`flex-1 cursor-pointer rounded-borderRoundness px-3 py-1 text-xs sm:flex-none font-bold transition-colors ${
                tampilan === tab.k
                  ? "bg-backgroundBoxBoxHighlighted text-foregroundBlackDark"
                  : "text-foregroundGrey hover:text-foregroundHighlighted"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Pencarian berlaku untuk semua tab: tab Partai menyaring nama
            pemain/event/isi PGN via basis, tab Pemain & Event menyaring
            rekap yang sudah dimuat secara langsung. */}
        <div className="relative w-full sm:w-56">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-foregroundGrey">
            <IkonSearch className="h-4 w-4" />
          </div>
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder={t("analisa.basisData.cariPlaceholder")}
            aria-label={t("analisa.basisData.cariPlaceholder")}
            className="w-full rounded-borderRoundness border border-border bg-backgroundBoxBox pl-9 pr-3 py-1.5 text-sm text-foreground outline-none transition-colors placeholder:text-foregroundGrey hover:border-borderHighlighted focus:border-borderHighlighted"
          />
        </div>
        </div>
        {kontrolFilter ? (
          <div data-uji="database-jelajahi-baris-filter" className="min-w-0 lg:ml-auto">
            {kontrolFilter}
          </div>
        ) : null}
      </div>

  );
}
