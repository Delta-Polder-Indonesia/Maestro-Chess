(() => {
  if (!globalThis.trustedTypes || globalThis.__maestroTrustedTypes) return;

  globalThis.trustedTypes.createPolicy("default", {
    createScriptURL(input) {
      const url = new URL(String(input), document.baseURI);
      if ((url.protocol !== "http:" && url.protocol !== "https:") ||
          url.origin !== globalThis.location.origin || url.username || url.password) {
        throw new TypeError("URL skrip tidak diizinkan");
      }
      return url.href;
    },
  });
  globalThis.__maestroTrustedTypes = true;
})();
