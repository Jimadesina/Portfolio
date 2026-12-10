# Portfolio — notes for Claude

Personal design portfolio: a static site (plain HTML/CSS/JS, no framework) with a masonry project grid and a custom lightbox (a modal card, no library).

## Hosting and domain

- **Host:** GitHub Pages, repo `Jimadesina/Portfolio`. Pages source is **GitHub Actions** (`.github/workflows/deploy.yml`); there is no `gh-pages` branch and no CNAME file is needed.
- **Deploys:** every push to `main` builds and publishes (`npm ci` → `npm run build:site` → upload `_site/`). Pushing to `staging` does not deploy.
- **Domain:** `jadeadesign.com`, bought at **Spaceship**. Since 2026-12-05 the DNS is at **Cloudflare** (nameservers `dexter.ns.cloudflare.com`, `sara.ns.cloudflare.com`, set at Spaceship), proxied, because the user's provider can't reach GitHub Pages directly. Cloudflare settings (the plan; obfuscation and analytics confirmed on the live page): SSL/TLS Full, Always Use HTTPS on, Email Address Obfuscation off (it rewrote the `mailto:` link), Rocket Loader off, Web Analytics on. Cache Rule "Long cache for versioned files" (2026-12-10): `(http.request.uri.query contains "v=")` → eligible for cache, browser TTL 1 year, so `?v=<hash>` assets stay cached on returning visits while the page itself keeps Pages' 10 min. The zone's default Browser Cache TTL is 4 hours. A scoped API token (cache rules, purge, zone settings; no DNS) is kept on the user's machine outside the repo (see private memory). Never print it or commit it.
- **Default URL (before the domain):** https://jimadesina.github.io/Portfolio/

### Custom domain setup (done 2026-12-03)

DNS records for Spaceship (Domain Manager → jadeadesign.com → Nameservers & DNS):

| Type  | Host  | Value |
|-------|-------|-------|
| A     | `@`   | 185.199.108.153 |
| A     | `@`   | 185.199.109.153 |
| A     | `@`   | 185.199.110.153 |
| A     | `@`   | 185.199.111.153 |
| AAAA  | `@`   | 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153 (optional) |
| CNAME | `www` | jimadesina.github.io |

Remove Spaceship's default parking records or URL forwards.

Steps:
1. [x] (2026-12-03) Added the records above at Spaceship through the Spaceship API (`PUT https://spaceship.dev/api/v1/dns/records/jadeadesign.com`, headers `X-API-Key` / `X-API-Secret`). The key is kept on the user's machine outside the repo (see private memory). Never print it or commit it. There were no parking records.
2. [x] (2026-12-03) Set the custom domain on Pages: `gh api -X PUT repos/Jimadesina/Portfolio/pages -f cname=jadeadesign.com` (apex is primary; www redirects to it).
3. [x] (2026-12-03) DNS resolves on 8.8.8.8 and 1.1.1.1, and http://jadeadesign.com serves the site. Check with: `nslookup jadeadesign.com`, `nslookup www.jadeadesign.com`.
4. [x] (2026-12-03) Certificate issued for jadeadesign.com and www.jadeadesign.com, and HTTPS enforced. It only came through after the domain was removed and re-added on Pages; it had sat for over an hour with no certificate. Command: `gh api -X PUT repos/Jimadesina/Portfolio/pages -F https_enforced=true`.
5. [x] (2026-12-03) Domain verified on GitHub (TXT `_github-pages-challenge-Jimadesina` at Spaceship; keep that record, since removing it un-verifies the domain). Verify the domain on the GitHub account (Settings → Pages → Add a domain → TXT record at Spaceship) to prevent takeover.

## Remaining tasks

Tasks 1–8 (security hardening, key revocation, repo settings, Dependabot PR #4) were done on 2026-12-03; see git history.

Site content (waiting on the user):
9. [x] (2026-12-03) Contact links. Email `mailto:abubakriadesina@gmail.com` (link and tooltip). X https://x.com/jadea_design, Instagram https://www.instagram.com/jadeadesign/, LinkedIn https://www.linkedin.com/in/jadeadesign/ (new tab, `rel="noopener"`); Book a call opens the Cal.com modal (see Code map).
10. [ ] Real work. (2026-12-04) Placeholders removed; `images/project-shot/` holds SFx Business screens as WebP at 3200 px (quality 92, from the 6400 px exports) (`layout: separate`, one card each, `alt:` lines set order and alt text). The PNG originals (all 7) are in `images/_originals/project-shot/` (git-ignored, local only), so the Downloads copy can go. `sfx-pay-with-bank` and `sfx-team-members` were added 2026-12-05 after re-exports with dummy details (sample bank numbers, `@sample.co` emails), so all 7 screens are live.
11. [ ] Video and animated covers: the user will add video "to delight users", so the site can't stay static-images-only (2026-12-04). Not built yet; waiting on the project list and delivery choice. Plan for it in grid and lightbox changes: a shot may become a looping muted video (`<video muted loop playsinline autoplay poster=…>`, MP4/WebM) in its card and in the lightbox stage. Keep `shots` and `cardMorph` media-agnostic (they only need a size and an element). Respect reduced motion (show the poster) and pause videos off-screen. CSP needs `media-src 'self'` if videos are self-hosted.

Standards audit (2026-12-04; DevOps, QA, cross-device, SEO). Done in code (PR from `staging`):
12. [x] Performance: self-hosted Geist, lightbox library off the critical path (later replaced by our own, no CDN), first cover preloaded, first 3 cards eager, CSS/JS minified. Lighthouse (local, mobile): 63 → 100, LCP 5.3 s → 1.5 s.
13. [x] SEO: canonical, Open Graph and Twitter tags, `og-image.png`, JSON-LD ProfilePage/Person, `robots.txt`, `sitemap.xml`, theme-color.
14. [x] QA: grey text contrast meets WCAG AA in both themes; custom `404.html`; valid HTML; Playwright tests on 7 browser/device setups; Lighthouse CI; `test.yml` on every PR.

For the user (accounts Claude can't set up):
15. [x] (2026-12-05, user) Google Search Console verified and sitemap submitted; Bing Webmaster Tools imported from Search Console. Any DNS record for these goes at Cloudflare, not Spaceship.
16. [x] (2026-12-05) Uptime monitoring (UptimeRobot or Better Stack, free): watch https://jadeadesign.com.
17. [x] (2026-12-05) Spaceship: auto-renew on for jadeadesign.com.
18. [x] (2026-12-05) Analytics: Cloudflare Web Analytics, injected by Cloudflare's proxy (not in our HTML). CSP allows `https://static.cloudflareinsights.com` (script) and `https://cloudflareinsights.com` (connect); the beacon reports to our own `/cdn-cgi/rum`. Stats are in Cloudflare → Analytics & Logs → Web Analytics.
19. [x] (2026-12-05, user) Tested on real devices: iPhone Safari, an Android phone and Safari on a Mac; everything worked.
20. [x] (2026-12-04) The "test" check (`test.yml`) is required on `main`; other protection settings unchanged.

## Security (reviewed 2026-12-03)

The repo is **public**, so never commit secrets, personal emails or machine paths.
- **Two-factor login** on GitHub and Spaceship: the user will turn it on themselves, so don't raise it unless asked.
- **Dev servers listen on 127.0.0.1 only:** `serve -l tcp://127.0.0.1:3000`, and Agentation runs with `--host 127.0.0.1`. Don't widen them; the Windows "allow Node.js" firewall rule is on the Public profile.
- **No CDN code:** PhotoSwipe was replaced by our own lightbox on 2026-12-04, so jsDelivr is gone from the page and the CSP. If a CDN file is ever added again, give it an `integrity` hash (`curl -s URL | openssl dgst -sha384 -binary | openssl base64 -A`).
- **Deployed page:** `scripts/build.mjs` `securePage()` removes the `<!-- Dev only -->` … `<!-- end dev only -->` block. It also adds a CSP meta tag to `index.html` and `404.html`: scripts from self, `https://app.cal.com` (Cal.com's `embed.js`) and `https://static.cloudflareinsights.com` (Cloudflare Web Analytics, injected by the proxy, so no `integrity` hash); frames from `https://cal.com` and `https://app.cal.com`; inline scripts by hash computed at build time; fonts from self (`fonts/`, no Google Fonts) and `https://cal.com` (embed.js adds `cal.ttf`). A new external origin must be added there or the browser blocks it.
- Cal.com's `embed.js` is unversioned, so it has no `integrity` hash. That's a deliberate trade-off: it loads only after a click on Book a call.
- **Workflow:** actions are pinned to commit SHAs, with `permissions: {}` at the top and per-job grants. Dependabot (`.github/dependabot.yml`) proposes updates monthly.
- **GitHub settings:**
  - `main` is protected: PR required, the "test" check must pass, no force-push or deletion.
  - Only GitHub-made and verified actions may run.
  - Secret scanning, push protection and Dependabot alerts are on.

## Git workflow

- Work on `staging`; the user reviews through a PR to `main` and merges it themselves. Never push straight to `main`.
- Leave `.claude/` and `skills-lock.json` untracked.
- To test a workflow change before merging, run `gh workflow run deploy.yml --ref <branch>` (the build runs; the deploy is refused by the environment rule, as expected).
- GitHub CLI: `C:\Program Files\GitHub CLI\gh.exe` (logged in as Jimadesina). If plain `gh` isn't on PATH, use the full path; in Git Bash it's `"/c/Program Files/GitHub CLI/gh.exe"`.

## Adding work (no code)

Each folder in `images/` is one project. `scripts/build.mjs` documents this in full.

- The folder name sets the order and title, e.g. `01-banking-app/`. Images show in file-name order, and the first is the cover.
- Optional `info.txt` with `title:`, `description:`, `size: tall|short`, `cover:`, `alt: <file> = <text>` and `layout: separate` lines.
- Before adding any image, look at it: the repo is public, so screens with real names, emails, account numbers or client data must not go in.
- The build (locally, not in CI) converts dropped images to lowercase-hyphen WebP ≤ 3200 px (quality 92) and moves originals to `images/_originals/` (git-ignored); `alt:` lines match by that slug, so the dropped name works. A test fails the PR if a raw export gets committed.
- `images/profile/` and `images/ui/` are site assets, not projects. Folders starting with `.` or `_` are skipped.
- The build writes WebP variants to `media/` (thumb 240, card 1440, full 3200, quality 90; sized for sharp text on 2× screens, since cards crop close-up. User, 2026-12-04: "we need it at high quality") and generates `projects.js`. Both are generated and git-ignored, so never edit them. `_site/` is also generated.
- Favicons are generated from `images/profile/avatar.webp` (`buildIcons()`): `media/favicon-32.png`, `media/icon-192.png`, `media/apple-touch-icon.png` (corners filled with the avatar's green), plus `_site/favicon.ico`. Change the avatar and they follow.

## Commands

- `npm run build`: generate `media/` and `projects.js`.
- `npm run build:site`: the same, plus assemble `_site/` for deploying.
  - In `_site/index.html` only, the links to `styles.css`, `projects.js` and `script.js` get `?v=<content hash>`, so browsers fetch new files right after a deploy (Pages caches for 10 min). The source `index.html` keeps plain links. Add any new local CSS/JS file to the list in `versionAssets()`.
  - Every `media/` image link in `projects.js` also ends in `?v=<content hash>` (`processImage()`, 2026-12-10), because a re-exported screen keeps its file name and browsers showed the old copy. Versioned links let Cloudflare give them a long browser cache (a Cache Rule on URLs whose query has `v=`).
- `npm run build:site` also minifies CSS/JS (esbuild), preloads the first cover, and writes `robots.txt`, `sitemap.xml` and `404.html` into `_site/`.
  - It also reserves the grid's height (`reserveGridHeight()`): it runs the same masonry as `layoutGrid()` for 1/2/3 columns and writes `--r1k/--r1g …` onto `#grid`; `styles.css` turns them into a `min-height` (container units on `.projects`). Without it the footer and dock jumped below 1200px (CLS 0.095, 2026-12-05). If card shapes or the column rule change in `layoutGrid()`, change them there too.
- `npm test`: Playwright against `_site/` (served by `tests/serve.mjs` on 127.0.0.1:4173, Pages-like 404s). 7 projects: desktop Chrome/Firefox/Safari, iPad, Pixel 7, iPhone 14, iPhone SE. Browsers once per machine: `npx playwright install chromium firefox webkit`.
- `npm run lint:html` (html-validate) and `npm run lighthouse` (Lighthouse CI, `lighthouserc.json`: a11y/best-practices/SEO ≥ 0.95 and CLS < 0.1 fail; performance only warns).
- `.github/workflows/test.yml` runs build, HTML check, Playwright and Lighthouse on every PR into `main`.
- `npm run og`: redraw `images/ui/og-image.png` (1200×630 link preview) from the avatar and Geist. Committed, not built on deploy.
- `npm run dev`: build, then serve on http://localhost:3000.
  - Don't restart the dev server after it gets killed for low memory unless the user asks.

## Code map

- `index.html`: the page, including the lightbox markup (`#lightbox`). On localhost only it injects `dev/agentation.js`. The `<head>` holds canonical, `og:`/`twitter:` tags and a JSON-LD ProfilePage; keep name, title and description in step with the bio.
- `404.html`: standalone (inline CSS, absolute `/` paths, `noindex`), served by Pages for any missing path. Always the device theme (no switch). Its "Explore my work" button uses the "Book a call" pill (`.book-btn` tokens, hover lift, press) with 12px 20px padding; heading and text 4px apart; the avatar links home too and lifts on hover like the button (user, 2026-12-05/06).
- `fonts/`: Geist variable woff2 (latin, latin-ext) from `@fontsource-variable/geist` 5.3.0, OFL (`fonts/OFL.txt`).
- `script.js`:
  - Grid and card reveal (non-uniform stagger).
  - Bio word roll.
  - Tooltip warmth.
  - The lightbox (part 5):
    - One sequence of every shot in project order (`shots`), so the arrows, (hidden) counter and strip run across the whole grid.
    - `open` loads and decodes the full image first, then flies it from its grid card (`cardMorph`: scale plus `clip-path` crop, with the radius divided by the scale so corners stay `--radius-card`).
    - `close` flies back into the card of the shot on screen.
    - `go` swaps instantly, as in Mobbin's viewer (user, 2026-12-04), once the new image is decoded. Arrows, keys, thumbnails and swipes all use it. Presses made mid-change are queued (`show`/`step`/`settle`), so none are lost.
    - Touch swipe follows the finger 1:1. Past 60px or a flick (> 0.4px/ms) changes shot (instantly); otherwise it settles back, with a quarter-strength pull at either end.
    - `.lb__img` is created by the script (no `src` in the HTML), and `.page` is inert while it's open.
  - Booking modal (part 6):
    - "Book a call" opens a native `<dialog>` (`#booking` in `index.html`). Cal.com's loader snippet loads `embed.js` from app.cal.com on the first click only, then `Cal.ns.booking("inline")` renders `jadeadesign/30min` into `#booking-cal`.
    - The calendar frame's origin must be `https://cal.com`, not app.cal.com: from app.cal.com the times and avatar never loaded.
    - The calendar follows the site theme (`calTheme()`, user, 2026-12-04), and so does Cal.com's logo under it. If the theme changed since it was drawn, opening the modal mounts a fresh frame in a new namespace (`drawCal()`, `booking-<theme>-<n>`). Redrawing in the same namespace (`inline` again) painted the frame black, so never do that. Never set `color-scheme` on the modal: Cal.com's `embed.js` copies the page body's colour scheme into its frame every 50ms, and a mismatch makes the browser paint the frame opaque.
    - `is-ready` is set on Cal.com's `linkReady` event. If not ready after 20s, it shows a link to open Cal.com instead.
    - Ctrl/Cmd/middle-click, or no JavaScript, keeps the plain link in a new tab.
    - Escape, the close button and a click outside the card (phones too) all animate it out; focus returns to the button.
    - Real-browser test (headless Chrome's virtual time stalls the Cal.com frame): puppeteer-core with the installed Chrome, against `npm run build:site` served on 127.0.0.1.
- `styles.css`: the lightbox section is at the end (`.lb`, `.lb__*`; tokens `--lb-*` on `.lb`). Just above it, `.lb-icon` / `.lb-tooltip` are the booking modal's close-button parts.
- `dev/agentation.js`: Agentation annotation toolbar for local feedback, loaded on localhost by both `index.html` and `404.html` (their dev-only blocks, stripped by `securePage()`), talking to the agentation-mcp server at http://localhost:4747. It isn't deployed.

## Design decisions

- **Motion** follows Emil Kowalski's rules:
  - Strong ease-out `cubic-bezier(0.23,1,0.32,1)` for arriving; ease-in-out `cubic-bezier(0.77,0,0.175,1)` for travel.
  - Press scale about 0.96.
  - Tooltips show after a 250ms delay, then instantly while warm.
  - Hover effects only under `(hover: hover) and (pointer: fine)`.
  - Reduced motion keeps the fades.
  - Load fades (`@keyframes enter`, `card-in`) start at opacity 0.1, never 0: Chrome ignores opacity-0 paints for FCP/LCP, so a fade from 0 delayed LCP (2.1 → 1.4 s on a throttled phone; user wanted to keep the fade, 2026-12-05). Cards waiting to scroll into view stay at 0 (no ghosting).
- **Lightbox** (user's choice, 2026-12-04; after Mobbin's viewer, Navan screen; replaced PhotoSwipe, which felt jumpy and blurry):
  - A modal card on the booking modal's backdrop (black 72%, 8px blur, fixed; only its opacity animates).
  - The card has the page's own colour in both themes: `--bg` fill, no stroke (user, 2026-12-04). Radius 16px (`--lb-radius`), 32px from the window (24px on tablets).
  - Header: the shot's title and close (no avatar), 16px apart plus 8px padding on the title. Hyphenated words ("sign-in") never split across lines (`setTitle` wraps them in `.nowrap`). The title is left-aligned on every screen and wraps to at most two lines (then an ellipsis); two lines fit inside the close button's height, so the image never shifts. Middle: the image at its natural aspect ratio, with arrows on each side. Footer: only the thumbnail strip, centred. No visible counter (user, 2026-12-05); `.lb__counter` stays visually hidden with `aria-live`, saying "Shot 2 of 5" to screen readers.
  - Each card is one shot, and the lightbox steps through all of them in project order. It doesn't loop, so there's no arrow at either end.
  - Close and the arrows are the dock's pills: a 50px ring (`--pill-bg` fill, 1px `--pill-border`) around the 40px icon area. Hover has no fill: it only lifts (`--btn-lift`, the "Book a call" shadow) and darkens the icon. Each has a dock-style tooltip 8px beside it, facing the image: "Close" and "Next" to the left, "Previous" to the right. Phones: 40px ring, 32px circle.
  - Thumbnails (user, 2026-12-05, draft A of two): 64px boxes (56px on phones), 10px corners, no stroke. The strip shows 5 at a time; a side with more hidden fades out over one thumbnail's width on an eased curve, so the edge one melts into the card (like Chrome's tab strip), and the fade goes at either end so the edge reads as the end (`stripEdges()`, `.has-before`/`.has-after`; user, 2026-12-05). The image fills the box from its top-left corner, like the grid cards. Same look in both themes, as in dark mode: each sits on the dark page colour (`#202122`) and only its image fades (35%; 60% on hover), so the rest are dim grey tiles and the active one is bright. The active thumbnail is centred when the strip scrolls.
  - Phones: a full-width sheet from the bottom (32px below the top, edge to edge; user, 2026-12-04), title left, close on the right, strip centred at the bottom. No arrows on phones or touch screens: swipe or use the strip.
- **Theme:** every visit starts on System (follows the device; user, 2026-12-05). A dock choice lasts until reload and is not saved; the old `theme` localStorage key is cleared on load.
- **Grid cards** use a hand cursor (`cursor: pointer`), not the zoom magnifier (user, 2026-12-04).
- **Corner radius:** `--radius-card` is 12px (grid cards and lightbox images; user, 2026-12-04: 16 → 8 → 12).
- **Grid cards** (user's reference image, 2026-12-04):
  - Shape comes from the column, not from `info.txt` (`size:` is ignored). With 3 columns the outer two are tall (aspect 671/663) and the middle short (668/552); with 2 the left is tall; 1 column is all short. Set in `layoutGrid()`.
  - The shot fills the card from its top-left corner (`object-position: left top`) and runs off the right, so screens read close-up. The lightbox flight (`cardMorph`) assumes this crop.
- **Bio:**
  - Desktop: `max-width: 235px` with `text-wrap: pretty`.
  - Tablet (600–899px): 480px, so paragraph 2 breaks after "…and a".
  - Mobile: full width of the grid.
- **Avatar:**
  - (User's choice, 2026-12-04) The page shows the user's own finished tiles, rim baked in: `images/profile/avatar-light.webp` (rim `#e6e9f0`) and `avatar-dark.webp` (rim `#494b50`), 224px, 20px radius (`--radius-avatar`). CSS shows the one for the current theme (`.avatar__img--light/--dark`, same selectors as the theme tokens). Don't replace them with a CSS stroke. The source PNGs were `Downloads/Image_sample_light mode.png` / `…dark mode.png`.
  - `images/profile/avatar.webp` (no rim) stays as the source for favicons, the link-preview image and the JSON-LD `image`.
  - No hover effect: the dither was tried and removed.
- **Grey text contrast:** light `--text-3` is `#686b72`, dark `--text-2`/`--text-3` are `#8a8d90` (about 4.8:1). The Figma values (`#7f828a`, `#74777a`) fell below WCAG AA's 4.5:1; don't restore them.
- **Footer:** "built&nbsp;by&nbsp;Abubakri" stays together, so a wrap reads "© 2026, Designed and / built by Abubakri".
- **Booking modal** follows the lightbox's rules (user, 2026-12-04):
  - A card in the page colour (`--bg`), no stroke, 16px corners, 32px from the window (24px on tablets), on the lightbox's backdrop. It hugs the calendar's height.
  - Header: title "Book a call" and the same dock-style close pill (`.lb__btn`, lift on hover, "Close" tooltip), 16px apart.
  - The calendar sits inside like the lightbox image, in a `--radius-card` panel. Footer: "Open in a new tab", right-aligned.
  - The calendar follows the site's theme; its panel takes the page colour. No visible scrollbar (`scrollbar-width: none`); on desktop the card fits the calendar, and on short screens it still scrolls.
  - Phones: the lightbox's full-width bottom sheet (32px from the top); the calendar panel keeps 16px sides and 12px corners, like the lightbox image. It rises 48px with a fade in 300ms (the full-height slide in was "too much") and slides the whole way down in 280ms (user, 2026-12-05: keep that exit); the close timer in `script.js` matches.
