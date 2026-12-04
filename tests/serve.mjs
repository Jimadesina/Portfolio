/*
  tests/serve.mjs — serves _site/ on http://127.0.0.1:4173 the way GitHub Pages does:
  folders serve their index.html, and a missing path gets 404.html with a 404 status.
  Playwright starts it by itself (playwright.config.mjs); run it by hand with
  node tests/serve.mjs  after  npm run build:site.
*/
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve("_site");
const PORT = Number(process.env.PORT) || 4173;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2"
};

async function fileFor(urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  let file = path.join(ROOT, clean);
  if (!file.startsWith(ROOT)) return null;                     // no escaping _site/
  try {
    if ((await fs.stat(file)).isDirectory()) file = path.join(file, "index.html");
    await fs.access(file);
    return file;
  } catch {
    return null;
  }
}

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  let file = await fileFor(pathname);
  let status = 200;
  if (!file) { file = path.join(ROOT, "404.html"); status = 404; }
  res.writeHead(status, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  res.end(await fs.readFile(file));
}).listen(PORT, "127.0.0.1", () => console.log(`Serving _site/ on http://127.0.0.1:${PORT}`));
