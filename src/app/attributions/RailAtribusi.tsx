"use client";

import { useEffect, useRef, useState } from "react";
import { useBahasaAtribusi } from "./BahasaAtribusi";

const sections = [
  ["konten-atribusi", "Muka", "Top"],
  ["daftar-atribusi", "Komponen", "Components"],
  ["sumber-stockfish", "Sumber & NNUE", "Sources & NNUE"],
  ["catatan-merek", "Merek", "Trademarks"],
] as const;

export default function RailAtribusi({ hrefBeranda = "/" }: { hrefBeranda?: string }) {
  const bahasa = useBahasaAtribusi();
  const [current, setCurrent] = useState<string>(sections[0][0]);
  const anchorTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pilih = (id: string) => {
    if (anchorTimer.current) clearTimeout(anchorTimer.current);
    setCurrent(id);
    // A short or last section may be unable to align at the top. Preserve
    // the explicitly selected anchor while fragment scrolling settles.
    anchorTimer.current = setTimeout(() => { anchorTimer.current = null; }, 250);
  };

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.querySelector<HTMLElement>("main.atribusi");
    if (!root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (anchorTimer.current) return;
      // Sections can overlap: the first article contains all the later ones.
      // Select by their start positions instead of observer callback order.
      const batas = root.getBoundingClientRect().top + 40;
      let selected: string = sections[0][0];
      for (const [id] of sections) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= batas) selected = id;
      }
      const last = document.getElementById(sections[sections.length - 1][0]);
      if (root.scrollTop > 0 && root.scrollTop >= root.scrollHeight - root.clientHeight - 1 && last && last.getBoundingClientRect().top < root.getBoundingClientRect().bottom) {
        selected = last.id;
      }
      setCurrent(selected);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    root.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      root.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
      if (anchorTimer.current) clearTimeout(anchorTimer.current);
    };
  }, []);

  return (
    <nav className="atribusi-rail" aria-label={bahasa === "en" ? "Page index" : "Indeks lembar"}>
      <a href={hrefBeranda} aria-label={bahasa === "en" ? "Back to home" : "Kembali ke beranda"} title={bahasa === "en" ? "Back to home" : "Kembali ke beranda"} className="atribusi-rail-logo">
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
          <rect x="1" y="1" width="24" height="24" stroke="#14130f" strokeWidth="1.5" />
          <path d="M1 8V1H8M25 18V25H18" stroke="#d8380f" strokeWidth="3" />
          <rect x="9" y="9" width="8" height="8" stroke="#14130f" strokeWidth="1.5" />
        </svg>
      </a>
      <ul>
        {sections.map(([id, label, labelEn], index) => (
          <li key={id}>
            <span className={current === id ? "aktif" : ""} aria-hidden="true" />
            <a href={`#${id}`} onClick={() => pilih(id)} aria-current={current === id ? "location" : undefined}>
              {String(index + 1).padStart(2, "0")} {bahasa === "en" ? labelEn : label}
            </a>
          </li>
        ))}
      </ul>
      <span className="atribusi-rail-rev">MC / 2026</span>
    </nav>
  );
}
