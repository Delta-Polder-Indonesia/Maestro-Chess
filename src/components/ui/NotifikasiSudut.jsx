import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const wadahAktif = new WeakMap();

// FLIP hanya pada pembungkus posisi. Keyframes kartu di dalamnya tetap
// berjalan independen, sehingga pergeseran tumpukan tidak mengulang live region.
function amatiSusunan(wadah) {
  const posisi = new Map();
  const animasi = new Map();
  const catatGulir = () => {
    // Scroll pengguna memperbarui titik acuan, tetapi jangan menimpa snapshot
    // jika perubahan layout belum diproses oleh Mutation/ResizeObserver.
    for (const [node, posisiLama] of posisi) {
      if (node.offsetTop === posisiLama.atas) posisiLama.gulir = wadah.scrollTop ?? 0;
    }
  };
  const ukur = () => {
    const elemen = [...wadah.children];
    const kurangGerak = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    for (const node of posisi.keys()) {
      if (!elemen.includes(node)) {
        animasi.get(node)?.cancel();
        animasi.delete(node);
        posisi.delete(node);
        pengamatUkuran?.unobserve(node);
      }
    }
    for (const node of elemen) {
      const sebelumnya = posisi.get(node);
      const berikut = { atas: node.offsetTop, gulir: wadah.scrollTop ?? 0 };
      if (sebelumnya && (sebelumnya.atas !== berikut.atas || sebelumnya.gulir !== berikut.gulir) && node.animate) {
        // Ambil offset visual animasi sebelumnya sebelum dibatalkan saat burst.
        const berjalan = animasi.get(node);
        const gaya = berjalan ? globalThis.getComputedStyle?.(node).transform : null;
        const offset = gaya && gaya !== "none" && globalThis.DOMMatrixReadOnly ? new DOMMatrixReadOnly(gaya).m42 : 0;
        berjalan?.cancel();
        animasi.delete(node);
        const selisih = sebelumnya.atas - sebelumnya.gulir - (berikut.atas - berikut.gulir) + offset;
        if (!kurangGerak && selisih !== 0) {
          const efek = node.animate([
            { transform: `translate3d(0, ${selisih}px, 0)` },
            { transform: "translate3d(0, 0, 0)" },
          ], { duration: 220, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
          animasi.set(node, efek);
          efek.onfinish = () => { if (animasi.get(node) === efek) animasi.delete(node); };
        }
      }
      if (sebelumnya === undefined) pengamatUkuran?.observe(node);
      posisi.set(node, berikut);
    }
  };
  const pengamatUkuran = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(ukur);
  const pengamatAnak = typeof MutationObserver === "undefined" ? null : new MutationObserver(ukur);
  pengamatAnak?.observe(wadah, { childList: true });
  wadah.addEventListener?.("scroll", catatGulir, { passive: true });
  return () => {
    wadah.removeEventListener?.("scroll", catatGulir);
    pengamatAnak?.disconnect();
    pengamatUkuran?.disconnect();
    for (const efek of animasi.values()) efek.cancel();
    animasi.clear();
    posisi.clear();
  };
}

/** Pesan nonmodal di luar alur layout, tetap mewarisi tema area kerja.
 * Semua pemakai berbagi satu tumpukan agar pesan tidak saling menutupi.
 * Detail portal internal untuk Notifikasi; halaman tidak memakainya langsung.
 */
export default function NotifikasiSudut({ children, status = "open", kunciAnimasi = 0, onKeluarSelesai, wadah: target }) {
  const kartu = useRef(null);
  const selesaiRef = useRef(onKeluarSelesai);
  selesaiRef.current = onKeluarSelesai;
  const [siap, setSiap] = useState(null);
  const [keluar, setKeluar] = useState(false);
  const jangkar = useRef(null);
  const [wadah, setWadah] = useState(null);
  useEffect(() => {
    const akar = target ?? jangkar.current?.closest(".analisa-root") ?? document.body;
    let catatan = wadahAktif.get(akar);
    if (!catatan) {
      const elemen = document.createElement("div");
      elemen.dataset.slot = "notifikasi-sudut-wadah";
      // Area scroll selebar viewport: jangan memotong slide di batas kartu.
      elemen.className = "pointer-events-none fixed inset-0 z-[1150] flex flex-col items-end gap-2 overflow-y-auto overflow-x-hidden p-4 sm:p-6";
      akar.appendChild(elemen);
      catatan = { elemen, pengguna: 0, berhenti: amatiSusunan(elemen) };
      wadahAktif.set(akar, catatan);
    }
    catatan.pengguna++;
    setWadah(catatan.elemen);
    return () => {
      catatan.pengguna--;
      if (!catatan.pengguna) {
        catatan.berhenti();
        catatan.elemen.remove();
        wadahAktif.delete(akar);
      }
    };
  }, [target]);
  useLayoutEffect(() => {
    if (!wadah) return undefined;
    if (typeof requestAnimationFrame === "undefined") {
      setSiap(kunciAnimasi);
      return undefined;
    }
    // State preparing sudah tersembunyi sebelum paint pertama; kartu tidak
    // pernah tampil pada posisi akhir sebelum keyframes mulai.
    const frame = requestAnimationFrame(() => setSiap(kunciAnimasi));
    return () => cancelAnimationFrame(frame);
  }, [wadah, kunciAnimasi]);

  useLayoutEffect(() => {
    const node = kartu.current;
    if (!node) return;
    if (status !== "closing") {
      setKeluar(false);
      node.style.removeProperty("--notifikasi-keluar-opacity");
      node.style.removeProperty("--notifikasi-keluar-transform");
      return;
    }
    // Markup masih open/preparing saat diukur. Terapkan snapshot sebelum
    // mengganti data-state, agar exit tidak meloncat dari entrance parsial.
    const gaya = globalThis.getComputedStyle?.(node);
    node.style.setProperty("--notifikasi-keluar-opacity", gaya?.opacity || "1");
    node.style.setProperty("--notifikasi-keluar-transform", gaya?.transform || "none");
    setKeluar(true);
  }, [wadah, status, kunciAnimasi]);

  useEffect(() => {
    const node = kartu.current;
    if (!node || status !== "closing") return undefined;
    const batal = (event) => {
      if (event.target === node && event.animationName === "notifikasi-keluar") selesaiRef.current?.();
    };
    node.addEventListener("animationcancel", batal);
    return () => node.removeEventListener("animationcancel", batal);
  }, [wadah, status]);

  return <>
    <span ref={jangkar} hidden aria-hidden="true" />
    {wadah ? createPortal(
      <div data-slot="notifikasi-posisi" className="w-full max-w-[420px] shrink-0">
        <div ref={kartu} data-slot="notifikasi-sudut" data-state={status === "closing" && keluar ? "closing" : siap === kunciAnimasi ? "open" : "preparing"}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && event.animationName === "notifikasi-keluar" && status === "closing") selesaiRef.current?.();
          }}
          className="pointer-events-auto w-full max-w-[420px] shrink-0 break-words rounded-lg border border-border bg-backgroundBoxDarker p-4 text-sm text-foreground shadow-2xl">{children}</div>
      </div>,
      wadah,
    ) : null}
  </>;
}
