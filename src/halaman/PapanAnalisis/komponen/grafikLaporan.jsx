/** Grafik CP dan WDL: area kontinu dengan titik yang tetap bisa dinavigasi. */
import { memo, useMemo, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { NAG_UTAMA } from "../logika/anotasi.js";

function labelTitik(titik, mode, label) {
  const nomor = titik.nomor ?? Math.ceil(titik.indeks / 2);
  const langkah = titik.san ? `${nomor}${titik.pemain ? (titik.pemain === "w" ? "." : "...") : (titik.indeks % 2 ? "." : "...")} ${titik.san}${titik.nag || ""}` : label("posisiAwal");
  if (mode === "wdl") {
    if (!titik.wdl) return `${langkah} · ${label("grafikBelumAnalisis")}`;
    const persen = (v) => `${(v * 100).toFixed(1)}%`;
    return `${langkah} · ${label("putih")} ${persen(titik.wdl.putih)} · ${label("seri")} ${persen(titik.wdl.seri)} · ${label("hitam")} ${persen(titik.wdl.hitam)}`;
  }
  return `${langkah} · ${titik.evalTeks ?? label("grafikBelumAnalisis")}`;
}

function wdlSah(wdl) {
  if (!wdl) return false;
  const nilai = [wdl.putih, wdl.seri, wdl.hitam];
  const total = nilai.reduce((jumlah, n) => jumlah + n, 0);
  return nilai.every((n) => Number.isFinite(n) && n >= 0) && Number.isFinite(total) && total > 0;
}

/** Recharts tidak boleh mengisi celah hasil yang belum dianalisis dengan nol. */
export function dataGrafik(deret) {
  return (Array.isArray(deret) ? deret : []).map((titik) => {
    const wdl = wdlSah(titik.wdl) ? titik.wdl : null;
    return {
      ...titik,
      wdl,
      positif: Number.isFinite(titik.nilai) ? Math.max(0, titik.nilai) : null,
      negatif: Number.isFinite(titik.nilai) ? Math.min(0, titik.nilai) : null,
      putih: wdl?.putih ?? null,
      seri: wdl?.seri ?? null,
      hitam: wdl?.hitam ?? null,
    };
  });
}

/** Tahan ujung terakhir yang sah sampai ply baru dievaluasi; celah internal tetap putus. */
export function dataKurva(data = [], mode = "cp") {
  let terakhir = -1;
  for (let i = 0; i < data.length; i++) {
    if (mode === "wdl" ? wdlSah(data[i].wdl) : Number.isFinite(data[i].nilai)) terakhir = i;
  }
  if (terakhir < 0 || terakhir === data.length - 1) return data;
  const titik = data[terakhir];
  return data.map((entri, i) => {
    if (i <= terakhir) return entri;
    // Nilai asli tetap null agar tooltip dan data laporan tidak mengklaim evaluasi palsu.
    return mode === "wdl"
      ? { ...entri, putih: titik.wdl.putih, seri: titik.wdl.seri, hitam: titik.wdl.hitam }
      : { ...entri, positif: Math.max(0, titik.nilai), negatif: Math.min(0, titik.nilai) };
  });
}

// Info engine bisa membuat objek baru dengan koordinat yang sama; abaikan metadata dan mode lain.
function kurvaSama(lama, baru) {
  if (lama.mode !== baru.mode || lama.data.length !== baru.data.length) return false;
  return lama.data.every((titik, i) => {
    const berikut = baru.data[i];
    if (titik.indeks !== berikut.indeks) return false;
    return lama.mode === "cp"
      ? titik.positif === berikut.positif && titik.negatif === berikut.negatif
      : titik.putih === berikut.putih && titik.seri === berikut.seri && titik.hitam === berikut.hitam;
  });
}

// Geometri tetap terpasang; hover dan ply hanya memperbarui overlay HTML.
const KurvaGrafik = memo(function KurvaGrafik({ data, mode }) {
  const jumlah = data.length;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 1, bottom: 4, left: 1 }}>
        <XAxis dataKey="indeks" hide padding={{ left: 0, right: 0 }} />
        <YAxis hide domain={mode === "cp" ? [-1, 1] : [0, 1]} />
        {mode === "cp" ? (
          <>
            <Area type="linear" dataKey="positif" baseValue={0} stroke="var(--foregroundGrey)" strokeWidth={1} fill="var(--evaluationBarWhite)" fillOpacity={0.8} dot={jumlah === 1 ? { r: 3 } : false} isAnimationActive={false} connectNulls={false} />
            <Area type="linear" dataKey="negatif" baseValue={0} stroke="var(--foregroundGrey)" strokeWidth={1} fill="var(--evaluationBarBlack)" fillOpacity={0.8} dot={false} isAnimationActive={false} connectNulls={false} />
          </>
        ) : (
          <>
            <Area type="linear" dataKey="putih" stackId="wdl" stroke="none" fill="var(--evaluationBarWhite)" fillOpacity={0.8} dot={false} isAnimationActive={false} connectNulls={false} />
            <Area type="linear" dataKey="seri" stackId="wdl" stroke="none" fill="var(--foregroundGrey)" fillOpacity={0.8} dot={false} isAnimationActive={false} connectNulls={false} />
            <Area type="linear" dataKey="hitam" stackId="wdl" stroke="none" fill="var(--evaluationBarBlack)" fillOpacity={0.8} dot={false} isAnimationActive={false} connectNulls={false} />
          </>
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}, kurvaSama);

export default function GrafikLaporan({ deret = [], mode = "cp", aktif = 0, onPilih, label }) {
  const [sorot, setSorot] = useState(null);
  const data = useMemo(() => dataGrafik(deret), [deret]);
  const kurva = useMemo(() => dataKurva(data, mode), [data, mode]);
  const tersedia = data.some((titik) => mode === "wdl" ? wdlSah(titik.wdl) : Number.isFinite(titik.nilai));
  const jumlah = data.length;
  const x = (i) => jumlah > 1 ? i / (jumlah - 1) * 100 : 50;
  const posisiX = (i) => i === 0 && jumlah > 1 ? "1px" : i === jumlah - 1 && jumlah > 1 ? "calc(100% - 1px)" : `${x(i)}%`;
  const indeksAktif = data.findIndex((titik) => titik.indeks === aktif);
  const titikSorot = data.find((titik) => titik.indeks === sorot);

  if (!tersedia) {
    return <div className="grid h-[150px] place-items-center px-3 text-center text-xs text-foregroundGrey" role="status">
      {label(mode === "wdl" ? "grafikWdlKosong" : "grafikKosong")}
    </div>;
  }

  return (
    <div role="group" aria-label={label("grafikEvaluasi")} data-uji="grafik-laporan" className="relative h-[150px] w-full overflow-hidden">
      <div className="absolute inset-0" aria-hidden="true">
        <KurvaGrafik data={kurva} mode={mode} />
      </div>
      {indeksAktif >= 0 && <span aria-hidden="true" data-uji="grafik-penanda" className="pointer-events-none absolute bottom-1 top-1 left-0 w-full" style={{ transform: `translateX(${posisiX(indeksAktif)})` }}>
        <span className="absolute bottom-0 left-0 top-0 w-px bg-backgroundBoxBoxHighlighted" />
      </span>}
      {data.map((titik, i) => {
        const ada = (nilai) => mode === "wdl" ? Boolean(nilai?.wdl) : Number.isFinite(nilai?.nilai);
        const terisolasi = ada(titik) && !ada(data[i - 1]) && !ada(data[i + 1]);
        const warnaNag = NAG_UTAMA.find(([simbol]) => simbol === titik.nag)?.[1];
        if (mode === "wdl" && terisolasi) {
          return <div key={`titik-${titik.indeks}`} aria-hidden="true" className="pointer-events-none absolute bottom-1 top-1 flex w-1 -translate-x-1/2 flex-col" style={{ left: posisiX(i) }}>
            <span className="bg-evaluationBarBlack opacity-80" style={{ height: `${titik.wdl.hitam * 100}%` }} />
            <span className="bg-foregroundGrey opacity-80" style={{ height: `${titik.wdl.seri * 100}%` }} />
            <span className="bg-evaluationBarWhite opacity-80" style={{ height: `${titik.wdl.putih * 100}%` }} />
          </div>;
        }
        if (mode === "cp" && Number.isFinite(titik.nilai) && (terisolasi || warnaNag)) {
          return <span key={`titik-${titik.indeks}`} aria-hidden="true" className={`pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-background ${warnaNag ? `${warnaNag} bg-current` : "bg-foregroundGrey"}`} style={{ left: posisiX(i), top: `calc(${(1 - titik.nilai) * 50}% + ${4 * titik.nilai}px)` }} />;
        }
        return null;
      })}
      {data.map((titik, i) => {
        const kiri = jumlah === 1 ? 0 : i === 0 ? 0 : (x(i - 1) + x(i)) / 2;
        const kanan = jumlah === 1 ? 100 : i === jumlah - 1 ? 100 : (x(i) + x(i + 1)) / 2;
        return <button key={titik.indeks} type="button" onClick={() => onPilih?.(titik.indeks)}
          onMouseEnter={() => setSorot(titik.indeks)} onMouseLeave={() => setSorot(null)}
          onFocus={() => setSorot(titik.indeks)} onBlur={() => setSorot(null)}
          aria-label={labelTitik(titik, mode, label)} aria-current={aktif === titik.indeks ? "step" : undefined}
          title={labelTitik(titik, mode, label)}
          className="absolute bottom-0 top-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted"
          style={{ left: `${kiri}%`, width: `${kanan - kiri}%` }} />;
      })}
      {titikSorot && <div aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 max-w-[90%] rounded border border-border bg-backgroundDropdown px-2 py-1 text-[11px] text-foreground shadow-lg">
        {labelTitik(titikSorot, mode, label)}
      </div>}
    </div>
  );
}
