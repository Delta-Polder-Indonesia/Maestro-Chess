import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Check } from "../svg/index.js";
import { tekanPanahOpsi, useDropdown } from "../../modul/sesi/panel.js";

/**
 * Dropdown daftar bergaya panel Analisa (dipakai layar Deteksi Engine dan
 * Layar Papan). Menampilkan tombol + daftar opsi kustom; select asli
 * dipertahankan tersembunyi untuk target uji/AT.
 *
 * @param {object} p
 * @param {string} p.labelTeks  label tersembunyi (a11y / select asli)
 * @param {string} [p.dataUji]  atribut data-uji pada select asli
 * @param {string|number} p.nilai
 * @param {Array<{nilai: string|number, label: string}>} p.opsi
 * @param {(nilai: string|number) => void} p.onPilih
 * @param {boolean} [p.disabled]
 */
export default function SelectDaftar({ labelTeks, dataUji, nilai, opsi, onPilih, disabled, sisi = "bawah", kelasPemicu, isiPemicu, dataUjiPemicu, kelasWadah }) {
  const { terbuka, wadahRef, pemicuRef, idDaftar, tekanPemicu, toggle, keluarFokus, tutupDanFokus } = useDropdown();

  const [posisi, setPosisi] = useState(null);
  useEffect(() => {
    if (!terbuka || sisi !== "kanan") return undefined;
    const ukur = () => {
      const kotak = pemicuRef.current?.getBoundingClientRect?.();
      if (!kotak || typeof window === "undefined") return;
      const lebar = Math.min(176, Math.max(0, window.innerWidth - 16));
      setPosisi({
        position: "fixed",
        left: Math.max(8, Math.min(kotak.right + 8, window.innerWidth - lebar - 8)),
        top: Math.max(8, Math.min(kotak.top, window.innerHeight - 88)),
        width: lebar,
        minWidth: 0,
      });
    };
    ukur();
    window.addEventListener("resize", ukur);
    window.addEventListener("scroll", ukur, true);
    return () => {
      window.removeEventListener("resize", ukur);
      window.removeEventListener("scroll", ukur, true);
    };
  }, [terbuka, sisi, pemicuRef]);

  const kini = String(nilai ?? "");
  const aktif = opsi.find((o) => String(o.nilai) === kini) ?? opsi[0];

  return (
    <div ref={wadahRef} onBlur={keluarFokus} className={kelasWadah ?? "relative"}>
      <button
        type="button"
        data-uji={dataUjiPemicu}
        ref={pemicuRef}
        disabled={disabled}
        onClick={toggle}
        onKeyDown={tekanPemicu}
        aria-label={`${labelTeks}: ${aktif?.label ?? ""}`}
        aria-haspopup="listbox"
        aria-controls={terbuka ? idDaftar : undefined}
        aria-expanded={terbuka}
        className={kelasPemicu ?? "flex w-full cursor-pointer items-center justify-between gap-2 rounded-borderRoundness border border-border bg-backgroundDropdown px-2 py-1 text-sm text-foreground outline-none transition-colors hover:border-borderHighlighted disabled:cursor-not-allowed disabled:opacity-50"}
      >
        {isiPemicu ?? <><span className="truncate">{aktif?.label ?? ""}</span>
        <ChevronDown className={`h-3 w-3 shrink-0 text-foregroundGrey transition-transform ${terbuka ? "rotate-180" : ""}`} aria-hidden="true" /></>}
      </button>

      {terbuka ? (
        <ul id={idDaftar} role="listbox" aria-label={labelTeks} onKeyDown={tekanPanahOpsi} style={sisi === "kanan" ? posisi ?? { visibility: "hidden" } : undefined} className={`${sisi === "kanan" ? "fixed" : "absolute left-0 top-full mt-1"} z-[1200] w-max min-w-full max-w-[320px] rounded-borderRoundness border border-border bg-backgroundDropdown py-1 shadow-2xl`}>
          {opsi.map((o) => {
            const dipilih = String(o.nilai) === kini;
            return (
              <li key={o.nilai || "_kosong"} role="presentation">
                <button
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={dipilih}
                  onClick={() => {
                    onPilih(o.nilai);
                    tutupDanFokus();
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 whitespace-nowrap px-3 py-1.5 text-left text-sm transition-colors hover:bg-backgroundDropdownHover hover:text-foregroundHighlighted ${dipilih ? "bg-backgroundDropdownHover font-semibold text-foregroundHighlighted" : "text-foreground"}`}
                >
                  <span className="truncate">{o.label}</span>
                  {dipilih ? <Check className="h-3 w-3 shrink-0 text-foregroundHighlighted" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      <label className="pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden opacity-0">
        {labelTeks}
        <select value={nilai} onChange={(e) => onPilih(e.target.value)} disabled={disabled} data-uji={dataUji} tabIndex={-1} aria-hidden="true">
          {opsi.map((o) => (
            <option key={o.nilai || "_kosong"} value={o.nilai}>{o.label}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
