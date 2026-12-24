(() => {
  if (!globalThis.trustedTypes || globalThis.__maestroTrustedTypes) return;

  const origin = globalThis.location.origin;
  const lokasi = () => globalThis.location.href || `${origin}/`;
  let prefiks = "";
  try {
    const skrip = document.currentScript || document.querySelector?.('script[src$="/trusted-types.js"]');
    const src = skrip?.getAttribute?.("src");
    if (src) {
      const url = new URL(src, lokasi());
      if (url.origin === origin && url.pathname.endsWith("/trusted-types.js")) {
        prefiks = url.pathname.slice(0, -"/trusted-types.js".length);
      }
    }
  } catch { /* root tetap berlaku bila bootstrap tidak dapat ditemukan */ }

  function basisDokumen() {
    try {
      const url = new URL(document.baseURI);
      if (url.origin === origin) return url.href;
    } catch { /* pakai lokasi dokumen bila baseURI tidak valid */ }
    return lokasi();
  }

  function tolak(url) {
    const detail = url && (url.host ? `${url.protocol}//${url.host}` : url.protocol);
    throw new TypeError("URL skrip tidak diizinkan", detail ? { cause: detail } : undefined);
  }

  globalThis.trustedTypes.createPolicy("default", {
    createScriptURL(input) {
      const nilai = String(input);
      let url;
      try {
        // Next pernah menggabungkan assetPrefix "/" menjadi "//_next/...".
        // Itu adalah path aset lokal yang salah, bukan host eksternal.
        const asetLokal = nilai.startsWith("//_next/static/") && !nilai.includes("\\");
        url = new URL(asetLokal ? `${prefiks}${nilai.slice(1)}` : nilai, basisDokumen());
      } catch { tolak(); }
      if ((url.protocol !== "http:" && url.protocol !== "https:") ||
          url.origin !== origin || url.username || url.password) tolak(url);
      return url.href;
    },
  });
  globalThis.__maestroTrustedTypes = true;
})();
