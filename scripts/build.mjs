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
    size: tall | short            (no longer used: the grid shapes each card by its column)
    cover: 03.png                 (default: the first image)
    alt: 02.png = Checkout screen with saved cards
                                  (one line per image: its alt text for screen readers;
                                   default: "<title>, image 2 of 5")
    name: 02.png = Checkout       (with layout: separate: that shot's short title; default: its alt text)
    crop: 02.png = 25 16 33       the part its card shows: left, top and width in % of the image
                                  (default: the whole image from its top-left corner)
    layout: separate              every image becomes its own card (the lightbox steps through all shots),
                                  titled by its alt text; images with an alt: line come first,
                                  in the order of those lines, then the rest by file name

  Tidying (on your computer, not in CI): any image in a project folder that isn't a lowercase-
  hyphen WebP of at most 2000px is converted to one, and the original moves to
  images/_originals/<folder>/ (git-ignored). So you can drop raw exports straight in.

  What it makes (both are generated, never edit them, both are git-ignored):
    media/<project>/<image>-thumb.webp   240px wide   lightbox thumbnail strip
    media/<project>/<image>-card.webp    1440px wide   grid card + zoom placeholder
    media/<project>/<image>-full.webp   3200px wide   lightbox slide (never enlarged)
    projects.js                          the list the page reads, with every image's size; each
                                         link ends in ?v=<content hash>, so a changed image gets a
                                         new link and browsers can cache images for a long time

  Usage:
    node scripts/build.mjs           generate media/ and projects.js (npm run build)
    node scripts/build.mjs --site    also assemble the deployable site in _site/ (npm run build:site):
                                     minified CSS/JS with ?v=<hash> links (so deploys aren't hidden by the
                                     browser cache), a preload for the first cover, robots.txt, sitemap.xml,
                                     favicon.ico, 404.html, and the security policy on both pages
*/
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { transform } from "esbuild";

const ROOT = process.cwd();
const SRC = path.join(ROOT, "images");
const MEDIA = path.join(ROOT, "media");
const SITE = path.join(ROOT, "_site");
const SKIP_FOLDERS = new Set(["profile", "ui"]);       // site assets, not projects
const IMAGE_EXT = /\.(png|jpe?g|webp|avif)$/i;
// Sized for sharp text on high-density screens (user, 2026-12-04: "we need it at high quality"):
// cards crop the shot close-up, so they need more pixels than the card's width.
const VARIANTS = { thumb: 240, card: 1440, full: 3200 };
const CARD_TALL = 663 / 671;                        // the tallest card shape (styles.css .card), height per width
const QUALITY = 90;
const SITE_URL = "https://jadeadesign.com/";        // canonical address: sitemap, robots.txt

const ORIGINALS = path.join(SRC, "_originals");     // raw exports moved here; git-ignored, never published

const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
// "Image-Team members.PNG" -> "image-team-members": the web name of a dropped file, and how
// alt: lines are matched, so an alt: line may use either the dropped name or the web name.
const slug = (file) => path.parse(file).name.toLowerCase()
  .replace(/[\s_.]+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "") || "image";
const posix = (p) => p.split(path.sep).join("/");

function titleFromFolder(name) {
  return name
    .replace(/^\d+[\s._-]*/, "")             // "01-banking-app" -> "banking-app"
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim() || name;
}

async function readInfo(dir) {
  // alt/name/crop: file name -> value, in the order written
  const info = { alt: new Map(), name: new Map(), crop: new Map(), mtimeMs: 0 };
  try {
    info.mtimeMs = (await fs.stat(path.join(dir, "info.txt"))).mtimeMs;
    const text = await fs.readFile(path.join(dir, "info.txt"), "utf8");
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*(\w+)\s*:\s*(.*?)\s*$/);
      if (!m) continue;
      const key = m[1].toLowerCase();
      if (info[key] instanceof Map) {
        const a = m[2].match(/^(.+?)\s*=\s*(.+)$/);
        if (a) info[key].set(slug(a[1]), a[2]);
      } else {
        info[key] = m[2];
      }
    }
  } catch { /* no info.txt: defaults */ }
  return info;
}

// Makes a project folder repo-ready: every image becomes a lowercase-hyphen WebP at most
// 3200px wide (the largest size the site uses), and the original export moves to
// images/_originals/<folder>/, which git ignores. Only on your computer, not in CI (CI builds
// what is already committed). Returns the folder's image files afterwards.
async function tidyFolder(folder, dir) {
  const files = (await fs.readdir(dir)).filter((f) => IMAGE_EXT.test(f));
  if (process.env.CI) return files;
  for (const file of files) {
    const target = `${slug(file)}.webp`;
    const src = path.join(dir, file);
    const isWebp = /\.webp$/i.test(file);
    const { width } = await sharp(src).metadata();
    if (isWebp && width <= VARIANTS.full && file === target) continue;   // already tidy
    if (file !== target && await fs.access(path.join(dir, target)).then(() => true, () => false)) {
      console.warn(`  left ${folder}/${file} as it is: ${target} already exists`);
      continue;
    }
    if (isWebp && width <= VARIANTS.full) {
      await fs.rename(src, path.join(dir, target));                      // only the name was off
    } else {
      await sharp(src).rotate().resize({ width: VARIANTS.full, withoutEnlargement: true })
        .webp({ quality: 92 }).toFile(path.join(dir, target));
      const keep = path.join(ORIGINALS, folder);
      await fs.mkdir(keep, { recursive: true });
      await fs.rename(src, path.join(keep, file));
    }
    console.log(`  tidied ${folder}/${file} -> ${target}`);
  }
  return (await fs.readdir(dir)).filter((f) => IMAGE_EXT.test(f));
}

// "25 16 33" (left, top, width in %) -> the region in pixels, as tall as the tallest card
// shape needs. Shorter cards show its top part.
function cropRegion(text, meta) {
  if (!text) return null;
  const [x, y, w] = text.split(/[\s,]+/).map(Number);
  if (![x, y, w].every(Number.isFinite) || x < 0 || y < 0 || y >= 100 || w <= 0 || x + w > 100) {
    throw new Error(`info.txt crop "${text}": use left, top and width in %, inside the image`);
  }
  const left = Math.round((meta.width * x) / 100), top = Math.round((meta.height * y) / 100);
  const width = Math.min(Math.round((meta.width * w) / 100), meta.width - left);
  return { left, top, width, height: Math.min(Math.round(width * CARD_TALL), meta.height - top) };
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
async function processImage(srcFile, outBase, made, info) {
  const srcStat = await fs.stat(srcFile);
  const meta = await sharp(srcFile).metadata();
  const region = cropRegion(info.crop.get(slug(path.basename(srcFile))), meta);
  const result = {};
  // Where the card's crop sits in the image, as fractions: the lightbox flight starts from it.
  if (region) {
    result.crop = {
      x: region.left / meta.width, y: region.top / meta.height,
      w: region.width / meta.width, h: region.height / meta.height
    };
  }
  for (const [variant, width] of Object.entries(VARIANTS)) {
    const out = `${outBase}-${variant}.webp`;
    made.add(out);
    const cut = variant === "card" ? region : null;
    const from = cut || meta;
    const w = Math.min(width, from.width);
    const h = Math.round((from.height * w) / from.width);
    // Crops live in info.txt, so a card is also redrawn when that file changes.
    const newest = { mtimeMs: variant === "card" ? Math.max(srcStat.mtimeMs, info.mtimeMs) : srcStat.mtimeMs };
    if (!(await isFresh(out, newest))) {
      const image = sharp(srcFile).rotate();
      if (cut) image.extract(cut);
      await image.resize({ width: w, withoutEnlargement: true })
        .webp({ quality: QUALITY }).toFile(out);
    }
    // ?v=<content hash>: a re-exported screen keeps its file name, so without this browsers
    // would show their cached copy. Unchanged images keep their link (and stay cached).
    const hash = createHash("sha256").update(await fs.readFile(out)).digest("hex").slice(0, 8);
    result[variant] = { src: `${posix(path.relative(ROOT, out))}?v=${hash}`, w, h };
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
    const files = (await tidyFolder(folder, dir)).sort(byName);
    if (!files.length) {
      console.warn(`  skipped ${folder}/ (no images)`);
      continue;
    }
    const info = await readInfo(dir);
    const outDir = path.join(MEDIA, folder);
    await fs.mkdir(outDir, { recursive: true });

    const images = [];
    for (const file of files) {
      const v = await processImage(path.join(dir, file), path.join(outDir, path.parse(file).name), made, info);
      images.push({ file, alt: info.alt.get(slug(file)) || "", ...v });
    }
    const toSlide = (i) => ({ src: i.full.src, w: i.full.w, h: i.full.h, thumb: i.thumb.src, card: i.card.src, alt: i.alt, crop: i.crop });
    const sizeOf = (cover) => info.size === "tall" || info.size === "short"
      ? info.size
      : (cover.full.w > cover.full.h * 1.05 ? "short" : "tall");

    if (info.layout === "separate") {
      // One card per image. Images named in alt: lines first, in that order.
      const listed = [...info.alt.keys()];
      const rank = (i) => { const r = listed.indexOf(slug(i.file)); return r < 0 ? listed.length : r; };
      images.sort((a, b) => rank(a) - rank(b) || byName(a.file, b.file));
      for (const i of images) {
        projects.push({
          title: info.name.get(slug(i.file)) || i.alt || titleFromFolder(path.parse(i.file).name),
          description: info.description || "",
          size: sizeOf(i),
          cover: { ...i.card, alt: i.alt },
          images: [toSlide(i)]
        });
      }
      console.log(`  ${folder}/  ${images.length} separate card${images.length === 1 ? "" : "s"}`);
      continue;
    }

    const cover = images.find((i) => i.file === info.cover) || images[0];
    const size = sizeOf(cover);
    projects.push({
      title: info.title || titleFromFolder(folder),
      description: info.description || "",
      size,
      cover: { ...cover.card, alt: cover.alt },
      images: images.map(toSlide)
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

async function buildSite(projects) {
  await fs.rm(SITE, { recursive: true, force: true });
  await fs.mkdir(SITE, { recursive: true });
  const copy = ["index.html", "404.html", "styles.css", "script.js", "projects.js", "fonts", "media", "images/ui", "images/profile"];
  for (const item of copy) {
    await fs.cp(path.join(ROOT, item), path.join(SITE, item), { recursive: true });
  }
  await fs.writeFile(path.join(SITE, ".nojekyll"), "");   // GitHub Pages: serve files as they are
  await writeFaviconIco(path.join(SITE, "favicon.ico"));
  await writeSeoFiles();
  await preloadFirstCover(projects);
  await reserveGridHeight(projects);
  await minifyAssets();
  await versionAssets();
  await securePage("index.html");
  await securePage("404.html");
}

// robots.txt (crawl everything; here is the sitemap) and sitemap.xml (the one page, dated by this build).
async function writeSeoFiles() {
  await fs.writeFile(path.join(SITE, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
  const today = new Date().toISOString().slice(0, 10);
  await fs.writeFile(path.join(SITE, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>\n` +
    "</urlset>\n");
}

// The first card's cover is the largest thing on screen at load, but script.js only creates it
// once the scripts have run. A preload in <head> lets the browser start fetching it at once.
async function preloadFirstCover(projects) {
  if (!projects.length) return;
  const page = path.join(SITE, "index.html");
  let html = await fs.readFile(page, "utf8");
  const tag = `  <link rel="preload" href="${projects[0].cover.src}" as="image" type="image/webp" fetchpriority="high">\n`;
  const at = /([ \t]*<link rel="stylesheet" href="styles\.css">)/;
  if (!at.test(html)) throw new Error("preloadFirstCover: no styles.css link in index.html");
  html = html.replace(at, tag + "$1");
  await fs.writeFile(page, html);
}

// Below 1200px the footer and dock sit under the grid, which is empty until script.js builds the
// cards. On a slow phone the page paints first, so they showed near the top and then jumped down
// (CLS 0.09 in Lighthouse). This runs the same masonry as layoutGrid() for 1, 2 and 3 columns and
// writes the tallest column's height onto #grid as "k column widths + g gaps" (--r1k/--r1g ...);
// styles.css turns that into a min-height, so the grid holds its final size from the first paint.
// Keep TALL, SHORT and the column rule in step with layoutGrid() in script.js.
async function reserveGridHeight(projects) {
  if (!projects.length) return;
  const TALL = 663 / 671, SHORT = 552 / 668, GAP = 16;
  const vars = [];
  for (const [cols, width] of [[1, 358], [2, 340], [3, 320]]) {   // typical column widths in px
    const k = Array(cols).fill(0), n = Array(cols).fill(0);
    const h = (c) => k[c] * width + n[c] * GAP;
    const isShort = (c) => cols === 1 || (cols === 3 ? c === 1 : c === cols - 1);
    for (let i = 0; i < projects.length; i++) {
      let target = 0;
      for (let c = 1; c < cols; c++) if (h(c) < h(target) - 0.5) target = c;
      k[target] += isShort(target) ? SHORT : TALL;
      n[target] += 1;
    }
    let tallest = 0;
    for (let c = 1; c < cols; c++) if (h(c) > h(tallest)) tallest = c;
    vars.push(`--r${cols}k: ${+k[tallest].toFixed(4)}; --r${cols}g: ${Math.max(0, n[tallest] - 1)}`);
  }
  const page = path.join(SITE, "index.html");
  let html = await fs.readFile(page, "utf8");
  const at = '<div class="grid" id="grid">';
  if (!html.includes(at)) throw new Error("reserveGridHeight: no #grid in index.html");
  html = html.replace(at, `<div class="grid" id="grid" style="${vars.join("; ")}">`);
  await fs.writeFile(page, html);
}

// Minifies the deployed CSS and JS (the source files stay readable). Runs before versionAssets,
// so each ?v= hash is of the file actually served.
async function minifyAssets() {
  for (const [file, loader] of [["styles.css", "css"], ["script.js", "js"], ["projects.js", "js"]]) {
    const out = path.join(SITE, file);
    const { code } = await transform(await fs.readFile(out, "utf8"), {
      loader, minify: true, legalComments: "none",
      target: loader === "css" ? ["chrome100", "edge100", "firefox100", "safari15"] : "es2017"
    });
    await fs.writeFile(out, code);
  }
}

// Hardens a deployed page (the source file is left alone, so local dev keeps the Agentation
// toolbar): drops the dev-only block from index.html, then adds a Content-Security-Policy so the
// page runs only its own scripts and Cal.com's embed, and loads fonts
// only from itself (fonts/). Inline scripts are allowed by hash, so editing one only needs a
// rebuild, not a policy change. (JSON-LD blocks aren't run, so they need no hash.)
async function securePage(file) {
  const page = path.join(SITE, file);
  let html = await fs.readFile(page, "utf8");

  // Both pages carry the localhost-only Agentation loader; the deployed copies never do.
  const dev = /[ \t]*<!-- Dev only:[\s\S]*?<!-- end dev only -->\r?\n?/;
  if (!dev.test(html)) throw new Error(`securePage: dev-only block not found in ${file}`);
  html = html.replace(dev, "");

  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    // Browsers turn CRLF into LF before hashing, so do the same (matters on a Windows checkout).
    .map((m) => `'sha256-${createHash("sha256").update(m[1].replace(/\r\n?/g, "\n")).digest("base64")}'`);
  const csp = [
    "default-src 'self'",
    // app.cal.com: the booking modal's embed script and calendar frame (script.js, part 6).
    // static.cloudflareinsights.com: Cloudflare Web Analytics, which Cloudflare's proxy injects
    // into every page (not in our HTML, so it can't carry an integrity hash).
    `script-src 'self' https://app.cal.com https://static.cloudflareinsights.com ${inline.join(" ")}`,
    "frame-src https://app.cal.com https://cal.com",
    "style-src 'self' 'unsafe-inline'",
    // cal.com: Cal.com's embed.js adds its own font (cal.com/cal.ttf) to the page.
    "font-src 'self' https://cal.com",
    "img-src 'self' data: blob:",
    // cloudflareinsights.com: where the analytics beacon reports (proxied sites use our own /cdn-cgi/rum).
    "connect-src 'self' https://app.cal.com https://cloudflareinsights.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'"
  ].join("; ");
  const meta =
    `  <meta http-equiv="Content-Security-Policy" content="${csp}">\n` +
    `  <meta name="referrer" content="strict-origin-when-cross-origin">\n`;
  html = html.replace(/(<meta name="viewport"[^>]*>\r?\n)/, `$1${meta}`);
  if (!html.includes("Content-Security-Policy")) throw new Error(`securePage: could not insert the CSP in ${file}`);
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
  await buildSite(projects);
  console.log("Site assembled in _site/");
}
