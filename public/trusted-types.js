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

  function representasi(input) {
    if (typeof input !== "string") return "<input tidak tersedia>";
    const nilai = input.trim().replace(/[\t\n\r]/g, "");
    const skema = nilai.match(/^([a-z][a-z\d+.-]*):/i);
    if (skema && !/^https?:$/i.test(skema[0])) {
      const nama = skema[1].toLowerCase();
      if (nama === "blob") {
        try {
          const dalam = new URL(nilai.slice(skema[0].length));
          if (dalam.origin !== "null") return `blob:${dalam.origin}/[disamarkan]`;
        } catch { /* skema tetap berguna bila bagian blob tidak valid */ }
      }
      return `${nama}:[disamarkan]`;
    }
    let aman = nilai.split(/[?#]/, 1)[0];
    const otoritas = aman.match(/^((?:https?:)?\/\/)([^/\\]*)(.*)$/i);
    if (otoritas) {
      const [, awal, host, sisa] = otoritas;
      const at = host.lastIndexOf("@");
      if (at !== -1) aman = `${awal}[kredensial]@${host.slice(at + 1)}${sisa}`;
      else if (host.includes(":") && !host.startsWith("[") && !/:\d*$/.test(host)) {
        aman = `${awal}[disamarkan]${sisa}`;
      }
    }
    return aman.replace(/[\u0000-\u001f\u007f-\u009f]/g, (karakter) =>
      `\\u${karakter.charCodeAt(0).toString(16).padStart(4, "0")}`).slice(0, 256) || "<kosong>";
  }

  function tolak(input, url, alasan) {
    const detail = url && (url.host ? `${url.protocol}//${url.host}` : url.protocol);
    throw new TypeError(`URL skrip tidak diizinkan: ${representasi(input)} (${alasan})`, detail ? { cause: detail } : undefined);
  }

  globalThis.trustedTypes.createPolicy("default", {
    createScriptURL(input) {
      let nilai, url;
      try {
        nilai = String(input);
        // Next pernah menggabungkan assetPrefix "/" menjadi "//_next/...".
        // Itu adalah path aset lokal yang salah, bukan host eksternal.
        const asetLokal = nilai.startsWith("//_next/static/") && !nilai.includes("\\");
        url = new URL(asetLokal ? `${prefiks}${nilai.slice(1)}` : nilai, basisDokumen());
      } catch { tolak(nilai, undefined, "URL tidak valid"); }
      if (url.protocol !== "http:" && url.protocol !== "https:") tolak(nilai, url, "protokol tidak diizinkan");
      if (url.origin !== origin) tolak(nilai, url, "origin berbeda");
      if (url.username || url.password) tolak(nilai, url, "kredensial URL");
      return url.href;
    },
  });
  globalThis.__maestroTrustedTypes = true;
})();
