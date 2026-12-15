// Local preview of the static export. This is not a production HTTP server.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { realpath, stat } from "node:fs/promises";
import path from "node:path";

const root = await realpath("dist").catch(() => {
  console.error("Static export dist/ not found. Run npm run build first.");
  process.exit(1);
});
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/$/, "");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".pgn": "text/plain; charset=utf-8", ".onnx": "application/octet-stream" };

createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { Allow: "GET, HEAD" }).end(); return; }
  try {
    let pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (basePath) {
      if (pathname !== basePath && !pathname.startsWith(`${basePath}/`)) { res.writeHead(404).end(); return; }
      pathname = pathname.slice(basePath.length) || "/";
    }
    if (pathname.split("/").some((segment) => segment === ".." || segment === ".") || pathname.includes("\\") || pathname.includes("\0")) {
      res.writeHead(400).end(); return;
    }
    let file = path.join(root, pathname);
    let meta = await stat(file);
    if (meta.isDirectory()) { file = path.join(file, "index.html"); meta = await stat(file); }
    const resolved = await realpath(file);
    if (!meta.isFile() || !resolved.startsWith(`${root}${path.sep}`)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream", "Content-Length": meta.size, "X-Content-Type-Options": "nosniff" });
    if (req.method === "HEAD") res.end();
    else createReadStream(resolved).on("error", () => res.destroy()).pipe(res);
  } catch { if (!res.headersSent) res.writeHead(404).end(); else res.destroy(); }
}).listen(Number(process.env.PORT) || 3000, process.env.HOST || "0.0.0.0", () => {
  console.log(`Static preview listening on port ${process.env.PORT || 3000}${basePath || "/"}`);
});
