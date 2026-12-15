import { useEffect, useRef, useState } from "react";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";

/** Memakai adapter papan Maestro yang sama, tanpa mesin atau worker baru. */
export default function PapanKuis({ soal, terkunci, onJawab }) {
  const wadah = useRef(null);
  const [ukuran, setUkuran] = useState(280);
  useEffect(() => {
    const el = wadah.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => { if (entry.contentRect.width > 0) setUkuran(Math.min(420, entry.contentRect.width)); });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return <div ref={wadah} className="mb-4 w-full max-w-[420px]">
    <PapanTekaTeki fen={soal.fen} pihak={soal.orientasi ?? soal.fen.split(" ")[1]} ukuran={ukuran} terkunci={terkunci} onLangkah={onJawab} />
  </div>;
}
