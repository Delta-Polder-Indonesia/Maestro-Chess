import { useEffect, useRef } from "react";
import { mainkanSuara, SUARA } from "./suara.js";

/** Satu bunyi per identitas permainan yang benar-benar siap, bukan per render/tab. */
export default function useSuaraGameSiap(kunci, siap, nyala = true) {
  const pernah = useRef(new Set());
  useEffect(() => {
    if (!siap || kunci === null || kunci === undefined || pernah.current.has(kunci)) return;
    // Tetap tandai saat mute agar menyalakan suara tidak membunyikan sesi lama.
    pernah.current.add(kunci);
    if (!nyala) return;
    try { mainkanSuara(SUARA.mulai); }
    catch { /* Audio tidak boleh menggagalkan permainan. */ }
  }, [kunci, siap, nyala]);
}
