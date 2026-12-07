"use client";

import { useEffect, useState } from "react";

const sections = [
  ["konten-atribusi", "Muka"],
  ["daftar-atribusi", "Komponen"],
  ["sumber-stockfish", "Sumber & NNUE"],
  ["catatan-merek", "Merek"],
] as const;

export default function RailAtribusi() {
  const [current, setCurrent] = useState<string>(sections[0][0]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.querySelector<HTMLElement>("main.atribusi");
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      }
    }, { root, rootMargin: "-40% 0px -55% 0px", threshold: 0 });
    for (const [id] of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="atribusi-rail" aria-label="Indeks lembar">
      <a href="#konten-atribusi" aria-label="Ke bagian muka" className="atribusi-rail-logo">
        <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
          <rect x="1" y="1" width="24" height="24" stroke="#14130f" strokeWidth="1.5" />
          <path d="M1 8V1H8M25 18V25H18" stroke="#d8380f" strokeWidth="3" />
          <rect x="9" y="9" width="8" height="8" stroke="#14130f" strokeWidth="1.5" />
        </svg>
      </a>
      <ul>
        {sections.map(([id, label], index) => (
          <li key={id}>
            <span className={current === id ? "aktif" : ""} aria-hidden="true" />
            <a href={`#${id}`} aria-current={current === id ? "location" : undefined}>
              {String(index + 1).padStart(2, "0")} {label}
            </a>
          </li>
        ))}
      </ul>
      <span className="atribusi-rail-rev">MC / 2026</span>
    </nav>
  );
}
