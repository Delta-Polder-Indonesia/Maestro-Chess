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
PapanVisual.panah = (jenis, atribut, Komponen = Arrow) => createElement(jenis === "polygon" ? "polygon" : Komponen, atribut);
