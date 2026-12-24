import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { externalizeInlineScripts, isExecutableInlineScript } from "../scripts/externalize-inline-scripts.mjs";

function parseCsp(headerValue) {
  const directives = new Map();
  for (const part of headerValue.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...sources] = trimmed.split(/\s+/);
    assert.equal(directives.has(name.toLowerCase()), false, `Duplicate CSP directive: ${name}`);
    directives.set(name.toLowerCase(), sources);
  }
  return directives;
}

function walkFiles(dir, predicate) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(p, predicate));
    else if (entry.isFile() && predicate(p)) out.push(p);
  }
  return out.sort();
}

test("vercel.json enforces strict Observatory security headers without breaking Stockfish WASM or external avatars", () => {
  const vercelConfig = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.equal(vercelConfig.outputDirectory, null);
  assert.ok(Array.isArray(vercelConfig.headers) && vercelConfig.headers.length > 0);

  const globalRule = vercelConfig.headers.find((entry) => entry.source === "/(.*)");
  assert.ok(globalRule, "Missing global /(.*) header rule");

  const headerMap = new Map(globalRule.headers.map((item) => [item.key.toLowerCase(), item.value]));
  assert.equal(headerMap.get("x-content-type-options"), "nosniff");
  assert.equal(headerMap.get("x-frame-options"), "DENY");
  assert.equal(headerMap.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(headerMap.get("cross-origin-opener-policy"), "same-origin");
  assert.equal(headerMap.get("cross-origin-resource-policy"), "same-origin");
  assert.equal(headerMap.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");
  // COEP stays unset (deferred): require-corp is a candidate but needs browser
  // compatibility testing (Chrome/Firefox/Safari) before activation. See next.config.ts.
  assert.equal(headerMap.has("cross-origin-embedder-policy"), false);

  const cspRaw = headerMap.get("content-security-policy");
  assert.ok(cspRaw, "Missing Content-Security-Policy header");
  const csp = parseCsp(cspRaw);

  assert.deepEqual(csp.get("default-src"), ["'none'"]);
  assert.deepEqual(csp.get("base-uri"), ["'self'"]);
  assert.deepEqual(csp.get("form-action"), ["'self'"]);
  assert.deepEqual(csp.get("frame-ancestors"), ["'none'"]);
  assert.deepEqual(csp.get("frame-src"), ["'none'"]);
  assert.deepEqual(csp.get("object-src"), ["'none'"]);
  assert.deepEqual(csp.get("font-src"), ["'self'"]);
  assert.deepEqual(csp.get("media-src"), ["'self'"]);
  assert.deepEqual(csp.get("worker-src"), ["'self'"]);
  assert.deepEqual(csp.get("child-src"), ["'self'"]);
  // Style: atribut style inline diblokir penuh (style-src-attr 'none'). Elemen
  // <style> masih mengizinkan 'unsafe-inline' karena react-remove-scroll-bar
  // (modal Radix AlertDialog modal:true) menyuntik <style> scroll-lock dinamis
  // saat runtime yang tidak dapat di-hash/nonce secara aman pada static export.
  // Seluruh styling aplikasi lain berjalan via CSSOM runtime (tidak diatur CSP).
  assert.deepEqual(csp.get("style-src"), ["'self'"]);
  assert.deepEqual(csp.get("style-src-elem"), ["'self'", "'unsafe-inline'"]);
  assert.deepEqual(csp.get("style-src-attr"), ["'none'"]);
  for (const forbidden of ["'unsafe-inline'", "'unsafe-eval'", "*", "http:", "https:", "data:"]) {
    assert.equal(csp.get("style-src").includes(forbidden), false, `Forbidden style-src token: ${forbidden}`);
    assert.equal(csp.get("style-src-attr").includes(forbidden), false, `Forbidden style-src-attr token: ${forbidden}`);
  }
  assert.deepEqual(csp.get("img-src"), ["'self'", "https://images.chesscomfiles.com"]);
  for (const forbidden of ["data:", "https:", "http:", "*"]) {
    assert.equal(csp.get("img-src").includes(forbidden), false, `Forbidden img-src token: ${forbidden}`);
  }

  const scriptSrc = csp.get("script-src");
  assert.deepEqual(scriptSrc, ["'self'", "'wasm-unsafe-eval'"]);
  for (const forbidden of ["'unsafe-inline'", "'unsafe-eval'", "*", "http:", "https:", "data:", "blob:"]) {
    assert.equal(scriptSrc.includes(forbidden), false, `Forbidden script-src token: ${forbidden}`);
  }

  const connectSrc = csp.get("connect-src");
  assert.deepEqual(connectSrc, [
    "'self'",
    "https://api.chess.com",
    "https://www.chess.com",
    "https://lichess.org",
    "https://tablebase.lichess.org",
    "https://explorer.lichess.ovh",
    "blob:",
  ]);

  // Every runtime fetch() origin in src/ must be covered by connect-src.
  const srcFiles = walkFiles(resolve("src"), (p) => /\.(js|jsx|ts|tsx)$/.test(p));
  const allowedOrigins = new Set(connectSrc.filter((s) => s.startsWith("https://")));
  for (const file of srcFiles) {
    const code = readFileSync(file, "utf8");
    for (const match of code.matchAll(/\bfetch\(\s*`?(https:\/\/[^/`"'?\s]+)/g)) {
      assert.ok(allowedOrigins.has(match[1]), `Unpermitted fetch origin ${match[1]} in ${file}`);
    }
  }
});

test("the root layout loads the external Trusted Types bootstrap synchronously before Next scripts", () => {
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  const head = layout.match(/<head>([\s\S]*?)<\/head>/)?.[1];
  assert.ok(head, "the root layout must have a head");
  const script = head.match(/<script\b([^>]*)\/>/)?.[1];
  assert.ok(script, "the root head must include the bootstrap script");
  assert.match(script, /src=\{`\$\{process\.env\.NEXT_PUBLIC_BASE_PATH \?\? ""\}\/trusted-types\.js`\}/);
  assert.doesNotMatch(script, /\b(?:async|defer)\b/);
  assert.doesNotMatch(layout, /next\/script|dangerouslySetInnerHTML/);
});

test("the default Trusted Types policy only accepts same-origin HTTP(S) script URLs", () => {
  const code = readFileSync("public/trusted-types.js", "utf8");
  for (const basePath of ["", "/Maestro-Chess"]) {
    const origin = "https://contoh.test";
    const calls = [];
    const context = {
      URL,
      document: {
        baseURI: `${origin}${basePath}/attributions/`,
        currentScript: { getAttribute: () => `${basePath}/trusted-types.js` },
      },
      location: { origin, href: `${origin}${basePath}/attributions/` },
      trustedTypes: {
        createPolicy(name, rules) { calls.push({ name, rules }); return {}; },
      },
    };
    runInNewContext(`${code}\n${code}`, context);
    assert.equal(calls.length, 1, "reloading the bootstrap must not create a duplicate policy");
    assert.equal(calls[0].name, "default");
    assert.deepEqual(Object.keys(calls[0].rules), ["createScriptURL"]);
    const { createScriptURL } = calls[0].rules;
    for (const [value, expected] of [
      [`${basePath}/_next/static/chunks/webpack.js`, `${origin}${basePath}/_next/static/chunks/webpack.js`],
      ["//_next/static/chunks/webpack-5d8e32f8a55a49a0.js?dpl=preview#chunk", `${origin}${basePath}/_next/static/chunks/webpack-5d8e32f8a55a49a0.js?dpl=preview#chunk`],
      ["//_next/static/csp/flight.js", `${origin}${basePath}/_next/static/csp/flight.js`],
      ["chunk.js?v=1#part", `${origin}${basePath}/attributions/chunk.js?v=1#part`],
      ["//contoh.test/next.js", `${origin}/next.js`],
      ["https://contoh.test:443/next.js", `${origin}/next.js`],
    ]) assert.equal(createScriptURL(value), expected, value);
    for (const value of ["https://asing.test/x.js", "//asing.test/x.js", "http://contoh.test/x.js", "javascript:alert(1)", "data:text/javascript,alert(1)", "blob:https://contoh.test/id", "https://user@contoh.test/x.js", "https://contoh.test@asing.test/x.js", "https://_next/static/chunks/webpack.js", "//_next.example/static/chunks/webpack.js", "//_next@asing.test/static/chunks/webpack.js", "//_next:443/static/chunks/webpack.js", "//_next/other.js", "//_next/static\\evil.js", "https://[invalid"]) {
      assert.throws(() => createScriptURL(value), { name: "TypeError", message: /^URL skrip tidak diizinkan: / }, value);
    }
    for (const [value, expected, cause, reason] of [
      ["https://asing.test/x.js?rahasia=ya#token", "https://asing.test/x.js", "https://asing.test", "origin berbeda"],
      ["//asing.test/x.js?token=rahasia", "//asing.test/x.js", "https://asing.test", "origin berbeda"],
      ["https://user:rahasia@contoh.test/x.js?token=rahasia#token", "https://[kredensial]@contoh.test/x.js", "https://contoh.test", "kredensial URL"],
      ["https://contoh.test@asing.test/x.js", "https://[kredensial]@asing.test/x.js", "https://asing.test", "origin berbeda"],
      ["//_next@asing.test/static/chunks/webpack.js", "//[kredensial]@asing.test/static/chunks/webpack.js", "https://asing.test", "origin berbeda"],
      ["https://_next/static/chunks/webpack.js", "https://_next/static/chunks/webpack.js", "https://_next", "origin berbeda"],
      ["//_next/other.js", "//_next/other.js", "https://_next", "origin berbeda"],
      ["//_next/static\\evil.js", "//_next/static\\evil.js", "https://_next", "origin berbeda"],
      ["blob:https://contoh.test/id-rahasia", "blob:https://contoh.test/[disamarkan]", "blob:", "protokol tidak diizinkan"],
      ["blob:not-a-url", "blob:[disamarkan]", "blob:", "protokol tidak diizinkan"],
      ["data:text/javascript,rahasia", "data:[disamarkan]", "data:", "protokol tidak diizinkan"],
      ["javascript:rahasia", "javascript:[disamarkan]", "javascript:", "protokol tidak diizinkan"],
      ["https://[invalid", "https://[invalid", undefined, "URL tidak valid"],
      ["https://user:rahasia\\@asing.test/x.js", "https://[disamarkan]\\@asing.test/x.js", undefined, "URL tidak valid"],
      ["https://u\tser:rahasia@contoh.test/x.js", "https://[kredensial]@contoh.test/x.js", "https://contoh.test", "kredensial URL"],
      ["https://user:rahasia@contoh.test:invalid/x.js", "https://[kredensial]@contoh.test:invalid/x.js", undefined, "URL tidak valid"],
    ]) {
      assert.throws(() => createScriptURL(value), (error) => {
        assert.equal(error.name, "TypeError");
        assert.equal(error.message, `URL skrip tidak diizinkan: ${expected} (${reason})`);
        assert.equal(error.cause, cause);
        assert.doesNotMatch(error.message, /rahasia|token/);
        return true;
      }, value);
    }
    assert.throws(() => createScriptURL({ toString() { throw new Error("private"); } }), {
      name: "TypeError", message: "URL skrip tidak diizinkan: <input tidak tersedia> (URL tidak valid)",
    });
    assert.throws(() => createScriptURL(`https://${"rahasia".repeat(100)}@contoh.test/x.js`), (error) => {
      assert.equal(error.message, "URL skrip tidak diizinkan: https://[kredensial]@contoh.test/x.js (kredensial URL)");
      return true;
    });
    assert.throws(() => createScriptURL(`https://asing.test/${"x".repeat(500)}`), (error) => {
      assert.ok(error.message.length <= "URL skrip tidak diizinkan: ".length + 256 + " (origin berbeda)".length);
      return true;
    });
  }
  assert.doesNotThrow(() => runInNewContext(code, {}), "browsers without Trusted Types keep ordinary CSP behavior");
});

test("the default policy ignores a foreign document base and keeps script URLs on the page origin", () => {
  const code = readFileSync("public/trusted-types.js", "utf8");
  for (const baseURI of ["https://asing.test/iframe/", "about:blank", "http://[invalid"]) {
    const origin = "https://contoh.test";
    let policy;
    const context = {
      URL,
      document: { baseURI, currentScript: { getAttribute: () => "/Maestro-Chess/trusted-types.js" } },
      location: { origin, href: `${origin}/Maestro-Chess/attributions/` },
      trustedTypes: { createPolicy(name, rules) { policy = rules; return {}; } },
    };
    runInNewContext(code, context);
    assert.equal(policy.createScriptURL("/_next/static/chunks/webpack.js"), `${origin}/_next/static/chunks/webpack.js`);
    assert.equal(policy.createScriptURL("chunk.js"), `${origin}/Maestro-Chess/attributions/chunk.js`);
    assert.equal(policy.createScriptURL("//_next/static/chunks/webpack.js"), `${origin}/Maestro-Chess/_next/static/chunks/webpack.js`);
    assert.throws(() => policy.createScriptURL("https://asing.test/x.js"), { message: "URL skrip tidak diizinkan: https://asing.test/x.js (origin berbeda)" });
    context.document.baseURI = `${origin}/Maestro-Chess/baru/`;
    assert.equal(policy.createScriptURL("chunk.js"), `${origin}/Maestro-Chess/baru/chunk.js`);
    context.document.baseURI = baseURI;
    context.location.href = `${origin}/Maestro-Chess/berikutnya/`;
    assert.equal(policy.createScriptURL("chunk.js"), `${origin}/Maestro-Chess/berikutnya/chunk.js`);
  }
});

test("src avoids inline style forms blocked by style-src-attr 'none' (attribute, cssText, <style> element)", () => {
  // React style={{...}} diterapikan lewat CSSOM runtime dan TIDAK diblokir CSP,
  // jadi pola itu sengaja tidak dilarang. Yang dilarang: atribut style pada
  // markup/setAttribute, penugasan cssText, dan elemen <style> inline di src.
  const srcFiles = walkFiles(resolve("src"), (p) => /\.(js|jsx|ts|tsx)$/.test(p));
  const pola = [
    [/setAttribute\(\s*["']style["']/, "setAttribute('style', ...) diblokir style-src-attr 'none'"],
    [/\.cssText\s*=(?!=)/, "style.cssText = ... diblokir style-src-attr 'none'"],
    [/<style[\s>]/, "elemen <style> inline tidak boleh ditambahkan ke src"],
  ];
  for (const file of srcFiles) {
    const code = readFileSync(file, "utf8");
    for (const [re, pesan] of pola) {
      assert.equal(re.test(code), false, `${pesan}: ${file}`);
    }
  }
});

test("externalizeInlineScripts moves Next.js Flight inline scripts to same-origin static files identically for root and subpath builds", () => {
  assert.equal(isExecutableInlineScript("", "(self.__next_f=[]).push([0])"), true);
  assert.equal(isExecutableInlineScript('type="module"', "import './x.js'"), true);
  assert.equal(isExecutableInlineScript('src="/_next/static/a.js"', ""), false);
  assert.equal(isExecutableInlineScript('id="__NEXT_DATA__" type="application/json"', "{}"), false);

  for (const basePath of ["", "/Maestro-Chess"]) {
    const fixture = mkdtempSync(join(tmpdir(), "maestro-csp-"));
    try {
      const distDir = join(fixture, "dist");
      const nextAppDir = join(fixture, ".next/server/app");
      const nextPagesDir = join(fixture, ".next/server/pages");
      const nextStaticDir = join(fixture, ".next/static");

      mkdirSync(join(distDir, "_next/static/csp"), { recursive: true });
      mkdirSync(join(distDir, "attributions"), { recursive: true });
      mkdirSync(nextAppDir, { recursive: true });
      mkdirSync(nextPagesDir, { recursive: true });
      mkdirSync(nextStaticDir, { recursive: true });

      writeFileSync(join(fixture, ".next/routes-manifest.json"), JSON.stringify({ basePath }));
      writeFileSync(join(distDir, "_next/static/csp/stale.js"), "old();");

      const inline1 = "(self.__next_f=self.__next_f||[]).push([0])";
      const inline2 = 'self.__next_f.push([1,"hello"])';
      const inline3 = 'self.__next_f.push([1,"world"])';
      const policyTag = `<script src="${basePath}/trusted-types.js"></script>`;
      const indexHtml =
        `<!DOCTYPE html><html><head><script src="${basePath}/_next/static/chunks/main.js" async=""></script>${policyTag}${policyTag}</head>` +
        `<body><script>${inline1}</script><script>${inline2}</script><script>${inline3}</script></body></html>`;
      const attributionHtml = indexHtml.replaceAll(policyTag, "");
      const json500Html =
        '<!DOCTYPE html><html><body><script id="__NEXT_DATA__" type="application/json">{"err":500}</script></body></html>';

      writeFileSync(join(distDir, "index.html"), indexHtml);
      writeFileSync(join(distDir, "attributions/index.html"), attributionHtml);
      writeFileSync(join(nextAppDir, "index.html"), indexHtml);
      writeFileSync(join(nextPagesDir, "500.html"), json500Html);

      const firstRun = externalizeInlineScripts(fixture);
      assert.equal(firstRun.basePath, basePath);
      assert.equal(firstRun.dist.transformedHtmlCount, 2);
      assert.equal(firstRun.dist.extractedScriptCount, 6);
      assert.equal(firstRun.dist.files.length, 1);
      assert.equal(firstRun.next.transformedHtmlCount, 1);
      assert.equal(firstRun.next.files.length, 1);
      assert.equal(existsSync(join(distDir, "_next/static/csp/stale.js")), false);

      const scriptAssetName = firstRun.dist.files[0];
      const expectedSrc = `${basePath}/_next/static/csp/${scriptAssetName}`;
      const rewrittenHtml = readFileSync(join(distDir, "index.html"), "utf8");
      const rewrittenAttribution = readFileSync(join(distDir, "attributions/index.html"), "utf8");
      for (const html of [rewrittenHtml, rewrittenAttribution]) {
        assert.equal(html.indexOf(policyTag), html.indexOf("<head>") + "<head>".length);
        assert.equal(html.split(policyTag).length - 1, 1);
        assert.ok(html.indexOf(policyTag) < html.indexOf(`${basePath}/_next/static/chunks/main.js`));
      }
      assert.equal(rewrittenHtml.includes(`src="${expectedSrc}"`), true);
      assert.equal(rewrittenHtml.includes("__next_f.push"), false);
      assert.equal(readFileSync(join(nextPagesDir, "500.html"), "utf8"), json500Html);

      const extractedJs = readFileSync(join(distDir, "_next/static/csp", scriptAssetName), "utf8");
      const origCtx = { self: {} };
      origCtx.self = origCtx;
      for (const code of [inline1, inline2, inline3]) runInNewContext(code, origCtx);

      const extractedCtx = { self: {} };
      extractedCtx.self = extractedCtx;
      runInNewContext(extractedJs, extractedCtx);
      assert.equal(JSON.stringify(extractedCtx.__next_f), JSON.stringify(origCtx.__next_f));

      // Re-running must be idempotent and preserve the existing CSP script file.
      const secondRun = externalizeInlineScripts(fixture);
      assert.equal(secondRun.dist.transformedHtmlCount, 0);
      assert.equal(secondRun.dist.extractedScriptCount, 0);
      assert.deepEqual(secondRun.dist.files, [scriptAssetName]);
      assert.equal(existsSync(join(distDir, "_next/static/csp", scriptAssetName)), true);
      assert.equal(existsSync(join(nextStaticDir, "csp", scriptAssetName)), true);

      const bootstrapOnly = join(distDir, "bootstrap-only.html");
      writeFileSync(bootstrapOnly, '<html><head><meta charset="utf-8"></head><body></body></html>');
      const thirdRun = externalizeInlineScripts(fixture);
      assert.equal(thirdRun.dist.transformedHtmlCount, 1);
      assert.equal(thirdRun.dist.extractedScriptCount, 0);
      assert.equal(readFileSync(bootstrapOnly, "utf8"), `<html><head>${policyTag}<meta charset="utf-8"></head><body></body></html>`);
    } finally {
      rmSync(fixture, { recursive: true, force: true });
    }
  }
});
