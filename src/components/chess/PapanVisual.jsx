import { createElement, forwardRef } from "react";
import { propertiBidak } from "./propertiBidak.js";
import { Arrow } from "./Arrow.jsx";

/**
 * Kerangka visual grid: elemen petak dan slot lapisan dibuat oleh adapter.
 * Urutan DOM: sebelum, petak, sesudah. Kelas/z-index tetap milik tiap adapter
 * agar overlay, panah, bidak dan animasi mempertahankan perilaku lamanya.
 * Tidak memiliki state posisi, aturan, handler gesture maupun animasi.
 */
export const PapanVisual = forwardRef(function PapanVisual({ petak, sebelum = null, sesudah = null, ...atribut }, ref) {
  return <div ref={ref} {...atribut}>{sebelum}{petak}{sesudah}</div>;
});

// Fungsi murni menghasilkan node DOM langsung: tidak menambah wrapper yang
// dapat mengubah stacking, fokus, hit-testing, atau target animasi adapter.
PapanVisual.petak = (jenis, atribut, ...lapisan) => createElement(jenis, atribut, ...lapisan);
PapanVisual.sorot = (jenis, atribut) => createElement(jenis, atribut);
// Prioritas kecil digambar lebih dahulu; tiap adapter tetap menentukan
// lapisan mana yang aktif serta gaya/z-index spesifik fiturnya.
PapanVisual.sorotan = (lapisan) => lapisan.filter(Boolean)
  .slice().sort((a, b) => a.prioritas - b.prioritas)
  .map(({ jenis, atribut, prioritas }) => PapanVisual.sorot(jenis, { ...atribut, key: prioritas }));
PapanVisual.bidak = ({ komponen, ...atribut }) => {
  const props = propertiBidak(atribut);
  return props ? createElement(komponen, props) : null;
};
// Polygon Teka-Teki dan Arrow Report mempertahankan geometri/gaya berbeda.
PapanVisual.panah = (jenis, atribut, Komponen = Arrow) => jenis === "polygon" ? Arrow.poligon(atribut) : createElement(Komponen, atribut);

/** Pemilihan dan prioritas visual Teka-Teki, tanpa state/aturan langkah. */
PapanVisual.sorotTekaTeki = ({ akhir, petunjuk, salah, skak, dipilih, warnaMark, warnaPetak }) => {
  const kelas = "pointer-events-none absolute inset-0";
  const lapis = (prioritas, warna, tambahan = {}) => ({ jenis: "span", prioritas, atribut: { ...tambahan, className: kelas, style: { backgroundColor: warna }, "aria-hidden": "true" } });
  return PapanVisual.sorotan([
    akhir && lapis(10, "rgba(205, 210, 106, 0.5)"),
    petunjuk && lapis(20, "rgba(0, 150, 80, 0.5)"),
    salah && lapis(30, "rgba(216, 60, 60, 0.55)"),
    skak && lapis(40, "rgba(216, 60, 60, 0.65)", { "data-skak": "1" }),
    dipilih && lapis(50, "rgba(255, 255, 0, 0.45)", { "data-bantu-pilih": "1" }),
    warnaMark && lapis(60, warnaPetak[warnaMark], { "data-tanda-petak": warnaMark }),
  ]);
};

/** Report: promosi mengalahkan langkah terakhir; seleksi hanya jika tanpa langkah terakhir. */
PapanVisual.sorotReport = ({ langkah, tampil, adaptasi, kolom, baris, dipilih, promosi, warnaLangkah, warnaPilihan, rounded }) => {
  let akhir = false;
  let tujuan = false;
  if (tampil) langkah.forEach((sq, i) => {
    const posisi = adaptasi(sq);
    if (posisi.col === kolom && posisi.row === baris) {
      akhir = true;
      if (i === 1) tujuan = true;
    }
  });
  let elemen;
  if (akhir) elemen = PapanVisual.sorot("div", { style: { backgroundColor: warnaLangkah }, className: `absolute z-[10] top-0 left-0 w-full h-full opacity-50 ${rounded}` });
  if ((dipilih && !akhir) || promosi) elemen = PapanVisual.sorot("div", { style: { backgroundColor: warnaPilihan }, className: `absolute top-0 left-0 w-full h-full opacity-50 ${rounded}` });
  return { elemen, tujuan };
};

/** Lapisan panah Teka-Teki: anotasi, sementara, PV, balasan, bantuan dan petunjuk, berurutan. */
PapanVisual.panahTekaTeki = ({ panah, sementara, analisis, balasan = [], petunjuk, orientasi, warna, bantuan = null }) => {
  const points = (p) => Arrow.points(p.from, p.to, orientasi);
  return <svg className="arrows pointer-events-none absolute inset-0 z-30 h-full w-full" viewBox="0 0 100 100" aria-hidden="true">
    {panah.map((p, i) => PapanVisual.panah("polygon", { key: `${p.from}-${p.to}-${i}`, "data-arrow": `${p.from}${p.to}`, className: "arrow", points: points(p), fill: warna[p.warna], style: { opacity: 0.8 } }))}
    {sementara && sementara.to !== sementara.from && PapanVisual.panah("polygon", { className: "arrow", points: points(sementara), fill: warna[sementara.warna], style: { opacity: 0.5 } })}
    {analisis.map((p, i) => PapanVisual.panah("polygon", { key: `analisis-${p.from}-${p.to}-${i}`, "data-arrow-analisis": `${p.from}${p.to}`, className: "arrow", points: points(p), fill: "var(--bestArrow)", style: { opacity: 0.85 } }))}
    {balasan.map((p, i) => PapanVisual.panah("polygon", { key: `balasan-${p.from}-${p.to}-${i}`, "data-arrow-balasan": `${p.from}${p.to}`, className: "arrow", points: points(p), fill: "rgba(0, 0, 0, 0.55)", style: { opacity: 0.9 } }))}
    {bantuan && bantuan.to !== bantuan.from && PapanVisual.panah("polygon", { className: "arrow", "data-bantuan-panah": `${bantuan.from}${bantuan.to}`, points: points(bantuan), fill: warna.merah, style: { opacity: 0.8 } })}
    {petunjuk && petunjuk.from && petunjuk.to && petunjuk.from !== petunjuk.to && PapanVisual.panah("polygon", { className: "arrow", points: points(petunjuk), fill: warna.hijau, style: { opacity: 0.8 } })}
  </svg>;
};

/** Report: preferensi menentukan panah engine; tanda pengguna tetap terlihat. */
PapanVisual.panahReport = ({ tampil, rating, sesudah, terbaik, terbaikSebelum, panah, adaptasi, squareSize, white, komponen }) => {
  const move = sesudah ? terbaikSebelum : terbaik;
  const adapted = tampil && !(rating === "book" && sesudah || rating === undefined) ? move?.map(adaptasi) : null;
  const terbaikNode = adapted ? PapanVisual.panah("arrow", { move: adapted, squareSize, class: "fill-bestArrow stroke-bestArrow", white }, komponen) : "";
  return <>{terbaikNode}{panah.map((move2, i) => {
    const satuPetak = JSON.stringify(move2[0]) === JSON.stringify(move2[1]);
    return PapanVisual.panah("arrow", { key: i, move: satuPetak ? [move2[0]] : move2, squareSize, class: satuPetak ? "bg-badArrow" : "fill-normalArrow stroke-normalArrow", white }, komponen);
  })}</>;
};
