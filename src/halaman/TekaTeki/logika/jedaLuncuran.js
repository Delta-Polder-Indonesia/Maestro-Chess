import { GESER_ISEPIC } from "../../../modul/papan/index.js";

/** Selesaikan jeda saat timer habis atau controller dibatalkan. */
export function jedaLuncuran(pengendali, ms = GESER_ISEPIC.durasi) {
  return new Promise((resolve) => {
    const signal = pengendali.signal;
    let id;
    const selesai = () => {
      clearTimeout(id);
      signal.removeEventListener("abort", selesai);
      resolve();
    };
    if (signal.aborted) { selesai(); return; }
    id = setTimeout(selesai, ms);
    signal.addEventListener("abort", selesai, { once: true });
    if (signal.aborted) selesai();
  });
}
