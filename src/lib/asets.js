/** URLs for files served from Next's public directory, including static-export base paths. */
export function berkasPublik(jalur) {
  const basis = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");
  return `${basis}/${String(jalur || "").replace(/^\/+/, "")}`;
}

export const gambar = berkasPublik;

// Tidak ada default policy: hanya URL worker lokal yang diketahui yang boleh
// mencapai sink Worker. Next mengelola policy bundler-nya sendiri.
let kebijakanWorker;
export function urlWorkerTepercaya(nilai) {
  if (!globalThis.trustedTypes) return nilai;
  kebijakanWorker ??= globalThis.trustedTypes.createPolicy("maestro-worker", {
    createScriptURL(input) {
      const url = new URL(input, globalThis.location.href);
      const basis = new URL(berkasPublik("engine/"), globalThis.location.href);
      const nama = url.pathname.slice(basis.pathname.length);
      const dikenal = /^(?:stockfish-(?:nnue-16|16\.1-lite|17-lite|18-lite|18\.0\.8-lite|19-lite)-single\.js|maia3\/maia-pekerja\.js|ffish-pekerja\.js)$/.test(nama);
      const wasm = berkasPublik("engine/stockfish-18-lite-single.wasm");
      const fragmenSah = !url.hash || (nama === "stockfish-18.0.8-lite-single.js" && url.hash === `#${encodeURIComponent(wasm)}`);
      if (url.origin !== basis.origin || !url.pathname.startsWith(basis.pathname) ||
          url.username || url.password || url.search || !dikenal || !fragmenSah) {
        throw new TypeError("URL worker tidak diizinkan");
      }
      return url.href;
    },
  });
  return kebijakanWorker.createScriptURL(String(nilai));
}
