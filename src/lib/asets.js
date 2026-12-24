/** URLs for files served from Next's public directory, including static-export base paths. */
export function berkasPublik(jalur) {
  const basis = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");
  return `${basis}/${String(jalur || "").replace(/^\/+/, "")}`;
}

export const gambar = berkasPublik;

// Policy worker hanya mengizinkan URL engine lokal yang diketahui; policy
// default dokumen hanya mengizinkan URL skrip same-origin untuk Next.
let kebijakanWorker;
export function urlWorkerTepercaya(nilai) {
  if (!globalThis.trustedTypes) return nilai;
  kebijakanWorker ??= globalThis.trustedTypes.createPolicy("maestro-worker", {
    createScriptURL(input) {
      const url = new URL(input, globalThis.location.href);
      const basis = new URL(berkasPublik("engine/"), globalThis.location.href);
      const basisFairy = new URL(berkasPublik("fairy/"), globalThis.location.href);
      // Nama relatif terhadap basis yang cocok: loader engine Maestro dan mesin varian
      // open-chess (fairy/fairy-stockfish.js) sama-sama aset lokal yang dikenal.
      const rel = url.pathname.startsWith(basis.pathname)
        ? url.pathname.slice(basis.pathname.length)
        : url.pathname.startsWith(basisFairy.pathname)
          ? `fairy/${url.pathname.slice(basisFairy.pathname.length)}`
          : null;
      const dikenal = rel !== null && /^(?:stockfish-(?:nnue-16|16\.1-lite|17-lite|18-lite|18\.0\.8-lite|19-lite)-single\.js|maia3\/maia-pekerja\.js|fairy\/fairy-stockfish\.js)$/.test(rel);
      const wasm = berkasPublik("engine/stockfish-18-lite-single.wasm");
      const fragmenSah = !url.hash || (rel === "stockfish-18.0.8-lite-single.js" && url.hash === `#${encodeURIComponent(wasm)}`);
      if (url.origin !== basis.origin || rel === null ||
          url.username || url.password || url.search || !dikenal || !fragmenSah) {
        throw new TypeError("URL worker tidak diizinkan");
      }
      return url.href;
    },
  });
  return kebijakanWorker.createScriptURL(String(nilai));
}
