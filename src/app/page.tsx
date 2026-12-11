"use client";

import dynamic from "next/dynamic";
import { berkasPublik } from "../lib/asets.js";

// ChessClub's analysis workspace uses browser-only APIs, storage and workers.
// Keep it client-side while Next still exports the surrounding static shell.
const Analisa = dynamic(() => import("../halaman/Analisa/Analisa.jsx"), {
  ssr: false,
  loading: () => (
    <main className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-background text-foreground">
      {/* A native image avoids the inline styles added by next/image in static export. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={berkasPublik("images/ikon-gajah.svg")} alt="" aria-hidden="true" fetchPriority="high" loading="eager" width={218} height={218} className="h-auto max-w-full" />
      <h1>Memuat Maestro Chess…</h1>
    </main>
  ),
});

export default function Home() {
  return <Analisa />;
}
