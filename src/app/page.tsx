"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { berkasPublik } from "../lib/asets.js";

// ChessClub's analysis workspace uses browser-only APIs, storage and workers.
// Keep it client-side while Next still exports the surrounding static shell.
const Analisa = dynamic(() => import("../halaman/Analisa/Analisa.jsx"), {
  ssr: false,
  loading: () => (
    <main className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-background text-foreground">
      <Image src={berkasPublik("images/ikon-gajah.svg")} alt="" aria-hidden="true" width={128} height={128} priority />
      <h1>Memuat Maestro Chess…</h1>
    </main>
  ),
});

export default function Home() {
  return <Analisa />;
}
