"use client";

import { createContext, createElement, useContext, useEffect, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { bacaBahasaAplikasi, langgananBahasaAplikasi } from "../../lib/bahasaAplikasi.js";

type Bahasa = "id" | "en";
const KonteksBahasa = createContext<Bahasa>("id");
const bahasaServer = () => "id" as const;

export function useBahasaAtribusi() {
  return useContext(KonteksBahasa);
}

export default function BahasaAtribusi({ children, judulId, judulEn, deskripsiId, deskripsiEn }: {
  children: ReactNode;
  judulId: string;
  judulEn: string;
  deskripsiId: string;
  deskripsiEn: string;
}) {
  const bahasa = useSyncExternalStore(langgananBahasaAplikasi, bacaBahasaAplikasi, bahasaServer);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const judul = bahasa === "en" ? judulEn : judulId;
    const isi = bahasa === "en" ? deskripsiEn : deskripsiId;
    const sinkron = () => {
      document.documentElement.lang = bahasa;
      if (document.title !== judul) document.title = judul;
      const deskripsi = document.querySelector('meta[name="description"]');
      if (deskripsi && deskripsi.getAttribute("content") !== isi) deskripsi.setAttribute("content", isi);
    };
    sinkron();
    // Next may restore the static route metadata after hydration or client navigation.
    if (!document.head || typeof MutationObserver === "undefined") return;
    const pengamat = new MutationObserver(sinkron);
    pengamat.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["content"] });
    return () => pengamat.disconnect();
  }, [bahasa, judulId, judulEn, deskripsiId, deskripsiEn]);

  return <KonteksBahasa.Provider value={bahasa}>{children}</KonteksBahasa.Provider>;
}

/** The Indonesian content stays beside its English alternative without duplicating markup. */
export function TeksAtribusi({ children, en }: { children: ReactNode; en: ReactNode }) {
  const bahasa = useBahasaAtribusi();
  return <>{bahasa === "en" ? en : children}</>;
}

type Atribut = { "aria-label"?: string; alt?: string; title?: string };

/** Translates attributes while preserving the same DOM element and server-rendered children. */
export function ElemenAtribusi({ tag, en, children, ...props }: {
  tag: string;
  en: Atribut;
  children?: ReactNode;
  [key: string]: unknown;
}) {
  const bahasa = useBahasaAtribusi();
  return createElement(tag, { ...props, ...(bahasa === "en" ? en : {}) }, children);
}
