// What every browser and device in playwright.config.mjs must get right.
import { test, expect } from "@playwright/test";

// Fail on any JavaScript error, console error, or file of ours that doesn't load.
function watchForProblems(page) {
  const problems = [];
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") problems.push(`console: ${m.text()}`); });
  page.on("response", (r) => {
    const url = new URL(r.url());
    if (url.hostname === "127.0.0.1" && r.status() >= 400) problems.push(`${r.status()} ${url.pathname}`);
  });
  page.on("requestfailed", (r) => {
    if (new URL(r.url()).hostname === "127.0.0.1") problems.push(`failed: ${r.url()}`);
  });
  return problems;
}

// A close pressed during the opening flight is queued and runs when it lands, so one press
// is enough; the lightbox is gone once its flight back into the card ends.
async function closeLightbox(page, close) {
  await expect(page.locator("#lightbox")).toBeVisible();
  await close();
  await expect(page.locator("#lightbox")).toBeHidden({ timeout: 5000 });
}

test.describe("home page", () => {
  test("loads with no errors and every project card shows its image", async ({ page }) => {
    const problems = watchForProblems(page);
    await page.goto("/");
    const count = await page.evaluate(() => window.projects.length);
    expect(count).toBeGreaterThan(0);
    const cards = page.locator("#grid .card");
    await expect(cards).toHaveCount(count);

    // Scroll each card into view so lazy images load, then check each one decoded.
    for (let i = 0; i < count; i++) await cards.nth(i).scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() =>
      [...document.querySelectorAll("#grid .card img")].every((img) => img.complete && img.naturalWidth > 0)
    )).toBe(true);

    await expect(page.locator("h1")).toHaveText("Abubakri Adesina");
    expect(problems).toEqual([]);
  });

  test("every card image has alt text, and only the first cards load eagerly", async ({ page }) => {
    await page.goto("/");
    const imgs = await page.locator("#grid .card img").evaluateAll((els) =>
      els.map((img) => ({ alt: img.alt, loading: img.loading })));
    expect(imgs.length).toBeGreaterThan(0);
    for (const img of imgs) expect(img.alt.length, "alt text").toBeGreaterThan(5);
    // Columns reorder the cards in the page, so count rather than check positions.
    expect(imgs.filter((img) => img.loading !== "lazy").length).toBe(Math.min(3, imgs.length));
  });

  test("the self-hosted font is used", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.fonts.check('16px "Geist"'))).toBe(true);
  });

  test("nothing sticks out sideways (no horizontal scroll)", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("load");
    const { scroll, view } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth, view: window.innerWidth
    }));
    expect(scroll).toBeLessThanOrEqual(view);
  });

  test("a project opens in the lightbox and closes again", async ({ page }) => {
    const problems = watchForProblems(page);
    await page.goto("/");
    await page.locator("#grid .card").first().click();
    const lightbox = page.locator("#lightbox");
    await expect(lightbox).toBeVisible();
    await expect.poll(() => page.locator(".lb__img").evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    // Close sits in the card's header on every screen size.
    await closeLightbox(page, () => lightbox.getByRole("button", { name: "Close" }).click());
    await expect(page.locator("#grid .card").first()).toBeFocused();
    expect(problems).toEqual([]);
  });

  test("the lightbox steps through every shot, announced to screen readers, with no arrow at either end", async ({ page }) => {
    const total = await page.goto("/").then(() => page.evaluate(() =>
      window.projects.reduce((n, p) => n + p.images.length, 0)));
    test.skip(total < 2, "only one shot");
    await page.locator("#grid .card").first().click();
    const counter = page.locator(".lb__counter");
    await expect(counter).toHaveText(`Shot 1 of ${total}`);
    await expect(page.locator(".lb__prev")).toBeHidden();
    // The thumbnail strip works everywhere (phones have no arrows).
    await page.locator(".lb__thumb").nth(1).click();
    await expect(counter).toHaveText(`Shot 2 of ${total}`);
    await page.locator(".lb__thumb").nth(total - 1).click();
    await expect(counter).toHaveText(`Shot ${total} of ${total}`);
    await expect(page.locator(".lb__next")).toBeHidden();
  });

  test("the lightbox names the shot and its project, and flies from the card's crop", async ({ page }) => {
    await page.goto("/");
    const p = await page.evaluate(() => window.projects[0]);
    await page.locator("#grid .card").first().click();
    await expect(page.locator("#lb-title")).toHaveText(p.title);
    await expect(page.locator("#lb-about")).toHaveText(p.description);
    // The card's image is the crop: same proportions as that region of the full image.
    const { crop, w, h } = p.images[0];
    expect((crop.w * w) / (crop.h * h)).toBeCloseTo(p.cover.w / p.cover.h, 2);
  });

  test("Book a call opens the booking dialog and closes it", async ({ page, isMobile }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Book a call" }).click();
    const dialog = page.locator("dialog#booking");
    await expect(dialog).toHaveAttribute("open", "");
    if (isMobile) {
      // The phone sheet's close button sits in a fixed top bar.
      await dialog.getByRole("button", { name: "Close" }).click();
    } else {
      // On desktop the panel re-centres while Cal.com's calendar loads and resizes, so the
      // close button can keep moving for a while (CI's Linux WebKit never let it settle).
      // Escape is the other real way to close it, and doesn't depend on the calendar.
      await page.keyboard.press("Escape");
    }
    await expect(dialog).not.toHaveAttribute("open", "");
  });

  test("dark mode follows the device setting", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(32, 33, 34)");
  });

  test("the avatar matching the theme shows (light and dark tiles)", async ({ page }) => {
    const shown = () => page.locator(".avatar img:visible");
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(shown()).toHaveCount(1);
    await expect(shown()).toHaveAttribute("src", /avatar-light\.webp/);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(shown()).toHaveAttribute("src", /avatar-dark\.webp/);
    await page.evaluate(() => { document.documentElement.dataset.theme = "light"; });
    await expect(shown()).toHaveAttribute("src", /avatar-light\.webp/);
  });

  test("every visit starts on System: an old saved choice is ignored", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => localStorage.setItem("theme", "light"));
    await page.goto("/");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(32, 33, 34)");
    await expect(page.locator('[data-theme-value="system"]')).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("keyboard", () => {
  test.skip(({ isMobile }) => isMobile, "keyboard use is a desktop check");

  test("a project opens with Enter and closes with Escape", async ({ page }) => {
    await page.goto("/");
    await page.locator("#grid .card").first().focus();
    await page.keyboard.press("Enter");
    // Arrow keys change the shot.
    if (await page.evaluate(() => window.projects.reduce((n, p) => n + p.images.length, 0)) > 1) {
      await expect(page.locator(".lb__counter")).toHaveText(/^Shot 1 of/);
      await page.keyboard.press("ArrowRight");
      await expect(page.locator(".lb__counter")).toHaveText(/^Shot 2 of/);
    }
    await closeLightbox(page, () => page.keyboard.press("Escape"));
  });

  test("the bio expands", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator(".bio-toggle");
    test.skip(!(await toggle.isVisible()), "the bio fits, so there is no toggle");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  });
});

// Search engines and link previews. Browser-independent, so one engine is enough.
test.describe("SEO and sharing", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "checked once, in desktop Chrome");

  test("has a title, description, canonical URL and link-preview tags", async ({ page, request }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Abubakri Adesina/);
    const meta = (sel) => page.locator(sel).getAttribute("content");
    expect((await meta('meta[name="description"]')).length).toBeGreaterThan(50);
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toBe("https://jadeadesign.com/");
    for (const p of ["og:title", "og:description", "og:url", "og:image", "og:type"]) {
      expect(await meta(`meta[property="${p}"]`), p).toBeTruthy();
    }
    expect(await meta('meta[name="twitter:card"]')).toBe("summary_large_image");

    // The preview image exists, is a PNG and is 1200 x 630.
    const ogPath = new URL(await meta('meta[property="og:image"]')).pathname;
    const img = await request.get(ogPath);
    expect(img.status()).toBe(200);
    const png = await img.body();
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  test("structured data is valid JSON describing the person", async ({ page }) => {
    await page.goto("/");
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(data.mainEntity["@type"]).toBe("Person");
    expect(data.mainEntity.name).toBe("Abubakri Adesina");
    expect(data.mainEntity.sameAs.length).toBeGreaterThan(0);
  });

  test("robots.txt and sitemap.xml are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Sitemap: https://jadeadesign.com/sitemap.xml");
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain("<loc>https://jadeadesign.com/</loc>");
  });

  test("the deployed page has the security policy and no dev-only code", async ({ request }) => {
    const html = await (await request.get("/")).text();
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).not.toContain("agentation");
  });
});

// The repo is public: project folders may only hold web-sized WebP, never raw exports.
// (The build tidies dropped files locally; this catches one committed without building.)
test.describe("project images in the repo", () => {
  test.skip(({ browserName, isMobile }) => browserName !== "chromium" || isMobile, "checked once, in desktop Chrome");

  test("are web-sized WebP with tidy names", async () => {
    const fs = await import("node:fs/promises");
    const sharp = (await import("sharp")).default;
    const problems = [];
    for (const dir of await fs.readdir("images", { withFileTypes: true })) {
      if (!dir.isDirectory() || ["profile", "ui"].includes(dir.name) || /^[._]/.test(dir.name)) continue;
      for (const file of await fs.readdir(`images/${dir.name}`)) {
        if (!/\.(png|jpe?g|webp|avif)$/i.test(file)) continue;
        const { width, format } = await sharp(`images/${dir.name}/${file}`).metadata();
        if (format !== "webp" || width > 3200 || !/^[a-z0-9-]+\.webp$/.test(file)) {
          problems.push(`${dir.name}/${file} (${format}, ${width}px): run npm run build to tidy it`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

test.describe("404 page", () => {
  test("an unknown address shows the styled 404 page with a way home", async ({ page }) => {
    const problems = watchForProblems(page);
    const response = await page.goto("/work/no-such-page");
    expect(response.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("Page not found");
    const avatar = page.locator("main img:visible");
    await expect(avatar).toHaveCount(1);
    await expect(avatar).toHaveJSProperty("complete", true);
    expect(await avatar.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
    // The avatar is a link home as well as the button.
    await expect(page.getByRole("link", { name: "Abubakri Adesina, home" })).toHaveAttribute("href", "/");
    await page.getByRole("link", { name: "Explore my work" }).click();
    await expect(page.locator("h1")).toHaveText("Abubakri Adesina");
    // The 404 response itself is expected (browsers also log it to the console); anything else failing is not.
    expect(problems.filter((p) => !p.includes("/work/no-such-page") && !p.includes("status of 404"))).toEqual([]);
  });
});
