/**
 * Grafik evaluasi laporan Papan Analisis.
 *
 * Digambar dengan kolom div (bukan SVG inline, sesuai standar visual repo) dan
 * hanya memakai token bilah evaluasi Report Analisa, sehingga warna putih/hitam
 * berarti sama di kedua layar.
 *
 * Mode "cp"  : kolom naik dari garis tengah saat Putih unggul, turun saat Hitam.
 * Mode "wdl" : tumpukan peluang Hitam (bawah) – Seri – Putih (atas).
 *
 * Setiap kolom adalah tombol: klik = lompat ke langkah itu.
 */

function skorTeks(titik) {
  if (!Number.isFinite(titik?.cp)) return "—";
  return `${titik.cp >= 0 ? "+" : ""}${(titik.cp / 100).toFixed(1)}`;
}

function labelTitik(titik) {
  const nomor = Math.floor(titik.indeks / 2) + (titik.indeks % 2 ? 1 : 0);
  const sisi = titik.san
    ? `${titik.indeks % 2 ? nomor + "." : nomor + "..."} ${titik.san}`
    : String(titik.indeks);
  return `${sisi} ${skorTeks(titik)}`;
}

function KolomCp({ titik, aktif, onPilih, skala = 0.15 }) {
  const nilai = Number.isFinite(titik.nilai) ? titik.nilai : 0;
  // Skala mengikuti evaluasi terbesar di laporan (minimal 0.15 = 75 cp) supaya
  // partai yang tenang tidak tampil sebagai grafik kosong.
  const tinggi = Math.min(50, Math.max(1.5, (Math.abs(nilai) / skala) * 50));
  const naik = nilai >= 0;
  return (
    <button
      type="button"
      onClick={() => onPilih?.(titik.indeks)}
      aria-label={labelTitik(titik)}
      aria-current={aktif ? "step" : undefined}
      title={labelTitik(titik)}
      className={`relative h-full min-w-0 flex-1 rounded-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-backgroundBoxBoxHighlighted ${
        aktif ? "outline outline-1 outline-backgroundBoxBoxHighlighted" : ""
      }`}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-background opacity-40" />
      {Number.isFinite(titik.nilai) && <span
        aria-hidden="true"
        style={{ height: `${tinggi}%` }}
        className={`absolute inset-x-0 ${naik ? "bottom-1/2 bg-evaluationBarWhite" : "top-1/2 bg-evaluationBarBlack"}`}
      />}
    </button>
  );
}

function KolomWdl({ titik, aktif, onPilih }) {
  const wdl = titik.wdl ?? { putih: 0, seri: 0, hitam: 0 };
  return (
    <button
      type="button"
      onClick={() => onPilih?.(titik.indeks)}
      aria-label={labelTitik(titik)}
      aria-current={aktif ? "step" : undefined}
      title={labelTitik(titik)}
      className={`relative flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-sm focus-visible:outline focus-visible:outline-1 focus-visible:outline-backgroundBoxBoxHighlighted ${
        aktif ? "outline outline-1 outline-backgroundBoxBoxHighlighted" : ""
      }`}
    >
      <span aria-hidden="true" style={{ height: `${wdl.putih * 100}%` }} className="w-full bg-evaluationBarWhite" />
      <span aria-hidden="true" style={{ height: `${wdl.seri * 100}%` }} className="w-full bg-foregroundGrey opacity-70" />
      <span aria-hidden="true" style={{ height: `${wdl.hitam * 100}%` }} className="w-full bg-evaluationBarBlack" />
    </button>
  );
}

export default function GrafikLaporan({ deret = [], mode = "cp", aktif = 0, onPilih, label }) {
  const skala = Math.max(0.15, ...deret.map((titik) => (Number.isFinite(titik?.nilai) ? Math.abs(titik.nilai) : 0)));
  if (!Array.isArray(deret) || !deret.some((titik) => Number.isFinite(titik?.cp))) {
    return (
      <div className="grid h-[85px] place-items-center rounded border border-dashed border-border px-3 text-center text-xs text-foregroundGrey">
        {label}
      </div>
    );
  }
  return (
    <div
      role="group"
      aria-label={label}
      data-uji="grafik-laporan"
      className={`flex h-[85px] items-stretch gap-px overflow-hidden rounded border border-border px-1 py-1 ${
        mode === "wdl" ? "bg-backgroundBoxBox" : "bg-foregroundGrey"
      }`}
    >
      {deret.map((titik) =>
        mode === "wdl" ? (
          <KolomWdl key={titik.indeks} titik={titik} aktif={aktif === titik.indeks} onPilih={onPilih} />
        ) : (
          <KolomCp key={titik.indeks} titik={titik} aktif={aktif === titik.indeks} onPilih={onPilih} skala={skala} />
        ),
      )}
    </div>
  );
}
