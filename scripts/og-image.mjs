/*
  scripts/og-image.mjs — renders images/ui/og-image.png, the 1200x630 picture shown when the
  site is shared on LinkedIn, X, WhatsApp, Slack or iMessage (the og:image in index.html).

  It's drawn with Playwright's Chromium from the avatar and the self-hosted Geist font, so it
  matches the site. The PNG is committed (not built on deploy) so it never changes by accident.
  Re-run after changing the avatar, name or title:  npm run og
  (First time on a machine: npx playwright install chromium)
*/
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "images", "ui", "og-image.png");
const dataUrl = async (file, type) => `data:${type};base64,${(await fs.readFile(path.join(ROOT, file))).toString("base64")}`;

const avatar = await dataUrl("images/profile/avatar.webp", "image/webp");
const font = await dataUrl("fonts/geist-latin-wght-normal.woff2", "font/woff2");

const html = `<!DOCTYPE html><html><head><style>
  @font-face { font-family: Geist; font-weight: 100 900; src: url(${font}) format("woff2"); }
  * { box-sizing: border-box; margin: 0; }
  body {
    width: 1200px; height: 630px; padding: 96px 104px;
    display: flex; flex-direction: column; justify-content: space-between;
    background: #f0f2fb; color: #0f1010; font-family: Geist, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .top { display: flex; align-items: center; gap: 44px; }
  .avatar { position: relative; width: 176px; height: 176px; border-radius: 32px; overflow: hidden; flex: none; }
  .avatar img { width: 100%; height: 100%; display: block; }
  .avatar::after { content: ""; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 2px #e6e9f0; }
  h1 { font-size: 76px; font-weight: 500; letter-spacing: -0.035em; line-height: 1.02; }
  .role { margin-top: 14px; font-size: 38px; font-weight: 400; color: #54565c; letter-spacing: -0.015em; }
  .bottom { display: flex; justify-content: space-between; align-items: flex-end; font-size: 28px; color: #54565c; }
  .tagline { max-width: 640px; line-height: 1.35; }
  .url { color: #0f1010; font-weight: 500; }
</style></head><body>
  <div class="top">
    <div class="avatar"><img src="${avatar}" alt=""></div>
    <div><h1>Abubakri Adesina</h1><p class="role">Product Designer</p></div>
  </div>
  <div class="bottom">
    <p class="tagline">Mobile apps, websites and brands.</p>
    <p class="url">jadeadesign.com</p>
  </div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: OUT, type: "png" });
await browser.close();
console.log(`Wrote ${path.relative(ROOT, OUT)}`);
