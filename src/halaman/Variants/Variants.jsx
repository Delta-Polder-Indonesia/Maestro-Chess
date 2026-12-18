/**
 * Layar Variants: hub katalog empat kelompok varian → detail satu varian
 * (pratinjau posisi awal, ukuran papan, aturan, bidak khusus) → layar
 * bermain dua pemain lokal (pekerja ffish).
 *
 * Alurnya dua state sederhana: `terpilih` (id varian yang dibuka) dan
 * `bermain` (id varian yang sedang dimainkan; null bila tidak). Layar
 * dimuat malas dari AreaKerja dan menjadi tab kerja seperti fitur Papan
 * lain; tidak ada jaringan maupun penyimpanan — partai hanya hidup selama
 * layar terbuka. Pemain melawan mesin (kekuatan ffish) menyusul tahap
 * berikutnya.
 *
 * Prop `klien` disuntikkan hanya untuk uji (pekerja aturan palsu).
 */
import { useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { PanelLayar } from "../../components/ui/index.js";
import { useI18n } from "../../lib/i18n.jsx";
import { FAMILIES, daftarVarian, variantById } from "./katalog.js";
import { parsePosisi } from "./logika.js";
import { teksVariants } from "./teks.js";
import PapanPratinjau from "./komponen/PapanPratinjau.jsx";
import LayarMain from "./komponen/LayarMain.jsx";

const kelasTombol =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-border bg-backgroundBox px-3 py-2 text-[13px] font-medium text-foreground hover:bg-backgroundBoxBox focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted";

export default function Variants({ klien }) {
  const { bahasa } = useI18n();
  const ui = teksVariants[bahasa === "en" ? "en" : "id"];
  const [terpilih, setTerpilih] = useState(null);
  const [bermain, setBermain] = useState(null);
  const akarRef = useRef(null);

  // Membuka/menutup layar selalu mulai dari atas area gulir panel.
  useEffect(() => {
    akarRef.current?.closest?.("[data-layar]")?.scrollTo?.(0, 0);
  }, [terpilih, bermain]);

  const varianDetail = terpilih ? variantById(terpilih) : null;
  const varianMain = bermain ? variantById(bermain) : null;
  return (
    <PanelLayar lebarMaks="max-w-[1400px]">
      <div ref={akarRef} className="flex flex-col gap-6 pt-2.5">
        <h1 className="sr-only">{ui.judul}</h1>
        {varianMain ? (
          <LayarMain
            varian={varianMain}
            ui={ui}
            klien={klien}
            onKembali={() => setBermain(null)}
          />
        ) : varianDetail ? (
          <Detail
            varian={varianDetail}
            ui={ui}
            onKembali={() => setTerpilih(null)}
            onMain={() => setBermain(varianDetail.id)}
          />
        ) : (
          <Hub ui={ui} onPilih={setTerpilih} />
        )}
      </div>
    </PanelLayar>
  );
}

/* ── Hub: katalog per kelompok ─────────────────────────────────────── */

function Hub({ ui, onPilih }) {
  return (
    <>
      <p className="max-w-[65ch] text-sm leading-5 text-foregroundGrey">{ui.intro}</p>
      {FAMILIES.map((keluarga) => (
        <section
          key={keluarga}
          aria-labelledby={`varian-keluarga-${keluarga}`}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1">
            <h2
              id={`varian-keluarga-${keluarga}`}
              className="text-lg font-semibold leading-6 text-foreground"
            >
              {ui.keluarga[keluarga].nama}
            </h2>
            <p className="text-sm leading-5 text-foregroundGrey">{ui.keluarga[keluarga].hint}</p>
          </div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {daftarVarian(keluarga).map((v) => (
              <KartuVarian key={v.id} varian={v} ui={ui} onPilih={onPilih} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function KartuVarian({ varian, ui, onPilih }) {
  const posisi = parsePosisi(varian.fen);
  const teks = ui.v[varian.id];
  return (
    <li data-uji={`varian-kartu-${varian.id}`} className="h-full">
      <button
        type="button"
        data-uji={`varian-buka-${varian.id}`}
        onClick={() => onPilih(varian.id)}
        className="flex h-full w-full cursor-pointer gap-3 rounded-[6px] border border-border bg-backgroundBox p-3 text-left hover:bg-backgroundBoxBox focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted"
      >
        <span className="w-24 shrink-0 self-center">
          <PapanPratinjau fen={varian.fen} bidak={varian.bidak} tanda={varian.tanda ?? []} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold leading-5 text-foreground">{teks.nama}</span>
          <span className="tabular-nums text-xs text-foregroundGrey">
            {posisi.lebar}×{posisi.tinggi}
          </span>
          <span className="mt-1 line-clamp-2 text-sm leading-5 text-foregroundGrey">
            {teks.aturan}
          </span>
        </span>
      </button>
    </li>
  );
}

/* ── Detail: posisi awal + aturan satu varian ──────────────────────── */

function Detail({ varian, ui, onKembali, onMain }) {
  const posisi = parsePosisi(varian.fen);
  const teks = ui.v[varian.id];
  const namaBidak = ui.bidak;
  return (
    <>
      <div>
        <button type="button" data-uji="varian-kembali" onClick={onKembali} className={kelasTombol}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {ui.kembali}
        </button>
      </div>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-8">
        <div className="w-full max-w-[440px] shrink-0">
          <PapanPratinjau
            fen={varian.fen}
            bidak={varian.bidak}
            tanda={varian.tanda ?? []}
            label={`${teks.nama} — ${ui.posisiAwal}`}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <h2 data-uji="varian-nama" className="text-xl font-semibold leading-7 text-foreground">
            {teks.nama}
          </h2>
          <p className="tabular-nums text-sm text-foregroundGrey">
            {ui.keluarga[varian.keluarga].nama} · {posisi.lebar}×{posisi.tinggi}
          </p>
          <p className="max-w-[65ch] text-sm leading-6 text-foreground">{teks.aturan}</p>
          {varian.bidak ? (
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-foreground">{ui.bidakKhusus}</h3>
              <ul className="flex flex-col gap-1 text-sm text-foregroundGrey">
                {Object.entries(varian.bidak).map(([huruf, jenis]) => (
                  <li key={huruf}>
                    {huruf.toUpperCase()} — {namaBidak[jenis] ?? jenis}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-1 flex flex-col items-start gap-1.5">
            <button
              type="button"
              data-uji={`varian-main-${varian.id}`}
              onClick={onMain}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-border bg-backgroundBoxBox px-4 py-2 text-sm font-semibold text-foreground hover:bg-backgroundBoxBoxHighlighted focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted"
            >
              {ui.mulaiBermain}
            </button>
            <p className="text-sm leading-5 text-foregroundGrey">{ui.duaPemain}</p>
          </div>
        </div>
      </div>
    </>
  );
}
