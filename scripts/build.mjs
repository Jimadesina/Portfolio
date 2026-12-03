/*
  scripts/build.mjs — turns the folders in images/ into the project grid.

  You never edit code to add work. Each folder in images/ is one project:

    images/
      01-banking-app/        <- folder name sets the order (01, 02, ...) and the title
        01.png               <- images show in file-name order; the first is the card cover
        02.png
        info.txt             <- optional, see below
      02-brand-identity/
        ...

  info.txt (every line optional):
    title: Banking App            (default: from the folder name, "01-banking-app" -> "Banking App")
    description: Mobile banking redesign
    size: tall | short            (default: from the cover's shape; portrait -> tall, landscape -> short)
    cover: 03.png                 (default: the first image)

  What it makes (both are generated, never edit them, both are git-ignored):
    media/<project>/<image>-thumb.webp   160px wide   lightbox thumbnail strip
    media/<project>/<image>-card.webp    720px wide   grid card + zoom placeholder
    media/<project>/<image>-full.webp   2000px wide   lightbox slide (never enlarged)
    projects.js                          the list the page reads, with every image's size

  Usage:
    node scripts/build.mjs           generate media/ and projects.js (npm run build)
    node scripts/build.mjs --site    also assemble the deployable site in _site/ (npm run build:site),
                                     with ?v=<hash> on the CSS/JS links so deploys aren't hidden by the browser cache
*/
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "images");
const MEDIA = path.join(ROOT, "media");
const SITE = path.join(ROOT, "_site");
const SKIP_FOLDERS = new Set(["profile", "ui"]);       // site assets, not projects
const IMAGE_EXT = /\.(png|jpe?g|webp|avif)$/i;
const VARIANTS = { thumb: 160, card: 720, full: 2000 };
const QUALITY = 82;

const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
const posix = (p) => p.split(path.sep).join("/");

function titleFromFolder(name) {
  return name
    .replace(/^\d+[\s._-]*/, "")             // "01-banking-app" -> "banking-app"
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim() || name;
}

async function readInfo(dir) {
  const info = {};
  try {
    const text = await fs.readFile(path.join(dir, "info.txt"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*(\w+)\s*:\s*(.*?)\s*$/);
      if (m) info[m[1].toLowerCase()] = m[2];
    }
  } catch { /* no info.txt: defaults */ }
  return info;
}

async function isFresh(out, srcStat) {
  try {
    return (await fs.stat(out)).mtimeMs >= srcStat.mtimeMs;
  } catch {
    return false;
  }
}

// Makes the three sizes of one image (skipping any that are already up to date)
// and returns the full variant's pixel size for the lightbox.
async function processImage(srcFile, outBase, made) {
  const srcStat = await fs.stat(srcFile);
  const meta = await sharp(srcFile).metadata();
  const result = {};
  for (const [variant, width] of Object.entries(VARIANTS)) {
    const out = `${outBase}-${variant}.webp`;
    made.add(out);
    const w = Math.min(width, meta.width);
    const h = Math.round((meta.height * w) / meta.width);
    if (!(await isFresh(out, srcStat))) {
      await sharp(srcFile).rotate().resize({ width: w, withoutEnlargement: true })
        .webp({ quality: QUALITY }).toFile(out);
    }
    result[variant] = { src: posix(path.relative(ROOT, out)), w, h };
  }
  return result;
}

async function buildProjects() {
  await fs.mkdir(MEDIA, { recursive: true });
  const made = new Set();
  const projects = [];

  const folders = (await fs.readdir(SRC, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && !SKIP_FOLDERS.has(d.name) && !/^[._]/.test(d.name))
    .map((d) => d.name)
    .sort(byName);

  for (const folder of folders) {
    const dir = path.join(SRC, folder);
    const files = (await fs.readdir(dir)).filter((f) => IMAGE_EXT.test(f)).sort(byName);
    if (!files.length) {
      console.warn(`  skipped ${folder}/ (no images)`);
      continue;
    }
    const info = await readInfo(dir);
    const outDir = path.join(MEDIA, folder);
    await fs.mkdir(outDir, { recursive: true });

    const images = [];
    for (const file of files) {
      const v = await processImage(path.join(dir, file), path.join(outDir, path.parse(file).name), made);
      images.push({ file, ...v });
    }

    const cover = images.find((i) => i.file === info.cover) || images[0];
    const size = info.size === "tall" || info.size === "short"
      ? info.size
      : (cover.full.w > cover.full.h * 1.05 ? "short" : "tall");

    projects.push({
      title: info.title || titleFromFolder(folder),
      description: info.description || "",
      size,
      cover: cover.card,
      images: images.map((i) => ({ src: i.full.src, w: i.full.w, h: i.full.h, thumb: i.thumb.src, card: i.card.src }))
    });
    console.log(`  ${folder}/  ${images.length} image${images.length === 1 ? "" : "s"}, ${size}`);
  }

  // Remove generated files whose source image is gone.
  for (const entry of await fs.readdir(MEDIA, { recursive: true, withFileTypes: true })) {
    const full = path.join(entry.parentPath ?? entry.path, entry.name);
    if (entry.isFile() && !made.has(full)) await fs.rm(full);
  }

  const js =
    "/* Generated by scripts/build.mjs from the folders in images/. Do not edit:\n" +
    "   add, remove or rename image folders instead, then run npm run build. */\n" +
    "window.projects = " + JSON.stringify(projects, null, 2) + ";\n";
  await fs.writeFile(path.join(ROOT, "projects.js"), js);
  return projects;
}

// Favicons from the avatar, so they follow it if it changes. Written after buildProjects,
// whose stale-file sweep would otherwise remove them.
//   media/favicon-32.png, media/icon-192.png   browser tab / Google result (corners stay transparent)
//   media/apple-touch-icon.png                 iOS home screen: opaque square, iOS rounds it itself
//   favicon.ico (in _site/ only)               for anything that asks /favicon.ico without reading the page
const AVATAR = path.join(SRC, "profile", "avatar.webp");
async function buildIcons() {
  const png = (size) => sharp(AVATAR).resize(size, size).png({ compressionLevel: 9 });
  await png(32).toFile(path.join(MEDIA, "favicon-32.png"));
  await png(192).toFile(path.join(MEDIA, "icon-192.png"));
  // Fill the avatar's rounded transparent corners with its own background colour (sampled
  // at the middle of the left edge), so iOS shows no black or white corners.
  const { data, info } = await sharp(AVATAR).raw().toBuffer({ resolveWithObject: true });
  const i = (Math.floor(info.height / 2) * info.width + 4) * info.channels;
  await sharp(AVATAR).resize(180, 180)
    .flatten({ background: { r: data[i], g: data[i + 1], b: data[i + 2] } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(MEDIA, "apple-touch-icon.png"));
}

// An .ico holding one 32px PNG (allowed since Windows Vista; every current browser reads it).
async function writeFaviconIco(file) {
  const img = await fs.readFile(path.join(MEDIA, "favicon-32.png"));
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);    // reserved, type icon, 1 image
  head.writeUInt8(32, 6); head.writeUInt8(32, 7);                                   // 32 x 32
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);                            // planes, bits per pixel
  head.writeUInt32LE(img.length, 14); head.writeUInt32LE(22, 18);                   // size, offset
  await fs.writeFile(file, Buffer.concat([head, img]));
}

async function buildSite() {
  await fs.rm(SITE, { recursive: true, force: true });
  await fs.mkdir(SITE, { recursive: true });
  const copy = ["index.html", "styles.css", "script.js", "projects.js", "media", "images/ui", "images/profile"];
  for (const item of copy) {
    await fs.cp(path.join(ROOT, item), path.join(SITE, item), { recursive: true });
  }
  await fs.writeFile(path.join(SITE, ".nojekyll"), "");   // GitHub Pages: serve files as they are
  await writeFaviconIco(path.join(SITE, "favicon.ico"));
  await versionAssets();
  await securePage();
}

// Hardens the deployed index.html (the source file is left alone, so local dev keeps
// the Agentation toolbar): drops the dev-only block, then adds a Content-Security-Policy
// so the page runs only its own scripts, PhotoSwipe from jsDelivr and Cal.com's embed. Inline scripts
// are allowed by hash, so editing one only needs a rebuild, not a policy change.
async function securePage() {
  const page = path.join(SITE, "index.html");
  let html = await fs.readFile(page, "utf8");

  const dev = /[ \t]*<!-- Dev only:[\s\S]*?<!-- end dev only -->\r?\n?/;
  if (!dev.test(html)) throw new Error("securePage: dev-only block not found in index.html");
  html = html.replace(dev, "");

  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    // Browsers turn CRLF into LF before hashing, so do the same (matters on a Windows checkout).
    .map((m) => `'sha256-${createHash("sha256").update(m[1].replace(/\r\n?/g, "\n")).digest("base64")}'`);
  const csp = [
    "default-src 'self'",
    // app.cal.com: the booking modal's embed script and calendar frame (script.js, part 6).
    `script-src 'self' https://cdn.jsdelivr.net https://app.cal.com ${inline.join(" ")}`,
    "frame-src https://app.cal.com https://cal.com",
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self' https://app.cal.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'"
  ].join("; ");
  const meta =
    `  <meta http-equiv="Content-Security-Policy" content="${csp}">\n` +
    `  <meta name="referrer" content="strict-origin-when-cross-origin">\n`;
  html = html.replace(/(<meta name="viewport"[^>]*>\r?\n)/, `$1${meta}`);
  if (!html.includes("Content-Security-Policy")) throw new Error("securePage: could not insert the CSP");
  await fs.writeFile(page, html);
}

// GitHub Pages lets browsers cache files for 10 minutes or more, so after a deploy
// visitors could keep the old CSS/JS. Tag each link with a hash of the file's
// contents (styles.css -> styles.css?v=1a2b3c4d): the tag changes only when the
// file does, so browsers fetch new files straight away and keep unchanged ones.
async function versionAssets() {
  const page = path.join(SITE, "index.html");
  let html = await fs.readFile(page, "utf8");
  for (const file of ["styles.css", "projects.js", "script.js"]) {
    const hash = createHash("sha256").update(await fs.readFile(path.join(SITE, file))).digest("hex").slice(0, 8);
    const ref = new RegExp(`((?:href|src)=")${file.replace(".", "\\.")}(")`, "g");
    if (!ref.test(html)) throw new Error(`versionAssets: index.html has no link to ${file}`);
    html = html.replace(ref, `$1${file}?v=${hash}$2`);
  }
  await fs.writeFile(page, html);
}

const projects = await buildProjects();
await buildIcons();
console.log(`Built ${projects.length} project${projects.length === 1 ? "" : "s"} -> projects.js, media/ (plus favicons)`);
if (process.argv.includes("--site")) {
  await buildSite();
  console.log("Site assembled in _site/");
}
