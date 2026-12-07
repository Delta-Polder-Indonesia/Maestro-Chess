import { forwardRef } from "react";

/**
 * Kerangka visual grid: elemen petak dan slot lapisan dibuat oleh adapter.
 * Urutan DOM: sebelum, petak, sesudah. Kelas/z-index tetap milik tiap adapter
 * agar overlay, panah, bidak dan animasi mempertahankan perilaku lamanya.
 * Tidak memiliki state posisi, aturan, handler gesture maupun animasi.
 */
export const PapanVisual = forwardRef(function PapanVisual({ petak, sebelum = null, sesudah = null, ...atribut }, ref) {
  return <div ref={ref} {...atribut}>{sebelum}{petak}{sesudah}</div>;
});
