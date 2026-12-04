# Portfolio — notes for Claude

Personal design portfolio: a static site (plain HTML/CSS/JS, no framework) with a masonry project grid and a PhotoSwipe lightbox.

## Hosting and domain

- **Host:** GitHub Pages, repo `Jimadesina/Portfolio`. Pages source is **GitHub Actions** (`.github/workflows/deploy.yml`); there is no `gh-pages` branch and no CNAME file is needed.
- **Deploys:** every push to `main` builds and publishes (`npm ci` → `npm run build:site` → upload `_site/`). Pushing to `staging` does not deploy.
- **Domain:** `jadeadesign.com`, bought at **Spaceship**, which also hosts the DNS.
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

## Current progress (updated 2026-12-03, after the restart)

| Area | Status |
|---|---|
| Custom domain jadeadesign.com | ✅ DNS at Spaceship points to GitHub Pages; **domain verified** on GitHub (TXT `_github-pages-challenge-Jimadesina`, keep it) |
| HTTPS | ✅ Certificate issued for apex + www, **Enforce HTTPS on**; http and www redirect to https://jadeadesign.com |
| Security hardening | ✅ PR #3 merged and deployed: the live page has the CSP, 3 `integrity=` hashes and `?v=` links; a headless browser check shows 7 cards and no console errors |
| Repo settings | ✅ `main` protected (PR required, no force-push or delete, admins included); only GitHub-made and verified actions; Dependabot alerts and security fixes on; secret scanning and push protection on |
| Local machine | ✅ `npm run dev` and Agentation (4747) both bind 127.0.0.1; firewall Public rule for Node.js off; git email is the GitHub noreply address; PR #3 commits rewritten to it |
| Spaceship API key | ✅ Local key file overwritten and deleted (verified never in git, GitHub or logs). ✅ Key revoked in Spaceship (user confirmed). Future DNS changes need a new key |

## Remaining tasks

For the user:
1. [x] Merge PR #3 (merged 2026-12-03).
2. [x] (user confirmed 2026-12-03) Revoke the Spaceship API key in Spaceship → API Manager. HTTPS works and the domain is verified, so the key is no longer needed; the local file is already deleted.
3. [x] (closed by the user 2026-12-03) Two-factor login on GitHub and Spaceship. The user will turn it on later themselves, so don't raise it again unless asked.
4. [x] Restart Claude Code (done; 4747 now on 127.0.0.1), so the Agentation server (port 4747) binds 127.0.0.1. Before the restart it listened on all interfaces; check with `netstat -ano | grep :4747`.
5. [x] (user confirmed 2026-12-03; the public profile shows no email) GitHub → Settings → Emails: tick "Keep my email private" and "Block command line pushes that expose my email".

For Claude, after the above:
6. [x] (done 2026-12-03) After PR #3 merges: confirm the deploy succeeded and that the live page has the CSP, `integrity=` and `?v=` links. Then delete the local tag `backup/staging-before-email-rewrite` and fast-forward `staging` to `main`.
7. [x] After the restart: confirm port 4747 listens on 127.0.0.1 only (confirmed).
8. [x] Dependabot PR #4 (actions: checkout v7.0.1, setup-node v7.1.0, upload-pages-artifact v5.0.0, deploy-pages v5.0.1). Tested on its branch first (build passed; deploy refused by the environment rule, as expected). Merged 2026-12-03, and the main deploy succeeded on the new versions. To test future workflow changes the same way, run `gh workflow run deploy.yml --ref <branch>`.

Site content (waiting on the user):
9. [x] (2026-12-03) Contact links. Email `mailto:abubakriadesina@gmail.com` (link and tooltip). X https://x.com/jadea_design, Instagram https://www.instagram.com/jadeadesign/, LinkedIn https://www.linkedin.com/in/jadeadesign/ (new tab, `rel="noopener"`); Book a call opens the Cal.com modal (see Code map).
10. [ ] Replace the placeholder project folders `images/01-project-one` … `07-project-seven` with real work. Give each an `info.txt` `description:` (it is the screen-reader text for the gallery).
11. [ ] Animated project covers: postponed, waiting on the project list and delivery choice.

Standards audit (2026-12-04; DevOps, QA, cross-device, SEO). Done in code (PR from `staging`):
12. [x] Performance: self-hosted Geist, PhotoSwipe CSS/JS off the critical path, first cover preloaded, first 3 cards eager, CSS/JS minified. Lighthouse (local, mobile): 63 → 100, LCP 5.3 s → 1.5 s.
13. [x] SEO: canonical, Open Graph and Twitter tags, `og-image.png`, JSON-LD ProfilePage/Person, `robots.txt`, `sitemap.xml`, theme-color.
14. [x] QA: grey text contrast meets WCAG AA in both themes; custom `404.html`; valid HTML; Playwright tests on 7 browser/device setups; Lighthouse CI; `test.yml` on every PR.

For the user (accounts Claude can't set up):
15. [ ] Google Search Console and Bing Webmaster Tools: verify jadeadesign.com (DNS TXT at Spaceship), submit `https://jadeadesign.com/sitemap.xml`.
16. [ ] Uptime monitoring (UptimeRobot or Better Stack, free): watch https://jadeadesign.com.
17. [ ] Spaceship: auto-renew on for jadeadesign.com.
18. [ ] Optional analytics (Cloudflare Web Analytics or GoatCounter). Its script origin must be added to the CSP in `securePage()`.
19. [ ] Test on real devices once: iPhone Safari, an Android phone, Safari on a Mac.
20. [x] (2026-12-04) The "test" check (`test.yml`) is required on `main`; other protection settings unchanged.

## Security (reviewed 2026-12-03)

The repo is **public**, so never commit secrets, personal emails or machine paths.
- **Dev servers listen on 127.0.0.1 only:** `serve -l tcp://127.0.0.1:3000`, and Agentation runs with `--host 127.0.0.1`. Don't widen them; the Windows "allow Node.js" firewall rule is on the Public profile.
- **CDN files:** PhotoSwipe tags in `index.html` carry `integrity` hashes. If you change the version, recompute them (`curl -s URL | openssl dgst -sha384 -binary | openssl base64 -A`).
- **Deployed page:** `scripts/build.mjs` `securePage()` removes the `<!-- Dev only -->` … `<!-- end dev only -->` block. It also adds a CSP meta tag to `index.html` and `404.html`: scripts from self, jsDelivr and `https://app.cal.com` (Cal.com's `embed.js`); frames from `https://cal.com` and `https://app.cal.com`; inline scripts by hash computed at build time; fonts from self (`fonts/`, no Google Fonts) and `https://cal.com` (embed.js adds `cal.ttf`). A new external origin must be added there or the browser blocks it.
- **PhotoSwipe CSS** is added by `script.js` (`loadLightboxCss`, with its `integrity` hash), inserted before `styles.css` so the lightbox overrides still win. Its hash lives there, not in `index.html`. Cal.com's `embed.js` is unversioned, so it has no `integrity` hash. That's a deliberate trade-off: it loads only after a click on Book a call.
- **Workflow:** actions are pinned to commit SHAs, with `permissions: {}` at the top and per-job grants. Dependabot (`.github/dependabot.yml`) proposes updates monthly.
- **GitHub settings:**
  - `main` is protected: PR required, the "test" check must pass, no force-push or deletion.
  - Only GitHub-made and verified actions may run.
  - Secret scanning, push protection and Dependabot alerts are on.

## Git workflow

- Work on `staging`; the user reviews through a PR to `main` and merges it themselves. Never push straight to `main`.
- Leave `.claude/` and `skills-lock.json` untracked.
- GitHub CLI: `C:\Program Files\GitHub CLI\gh.exe` (logged in as Jimadesina). If plain `gh` isn't on PATH, use the full path; in Git Bash it's `"/c/Program Files/GitHub CLI/gh.exe"`.

## Adding work (no code)

Each folder in `images/` is one project. `scripts/build.mjs` documents this in full.

- The folder name sets the order and title, e.g. `01-banking-app/`. Images show in file-name order, and the first is the cover.
- Optional `info.txt` with `title:`, `description:`, `size: tall|short` and `cover:` lines.
- `images/profile/` and `images/ui/` are site assets, not projects. Folders starting with `.` or `_` are skipped.
- The build writes WebP variants to `media/` (thumb 160, card 720, full 2000) and generates `projects.js`. Both are generated and git-ignored, so never edit them. `_site/` is also generated.
- Favicons are generated from `images/profile/avatar.webp` (`buildIcons()`): `media/favicon-32.png`, `media/icon-192.png`, `media/apple-touch-icon.png` (corners filled with the avatar's green), plus `_site/favicon.ico`. Change the avatar and they follow.

## Commands

- `npm run build`: generate `media/` and `projects.js`.
- `npm run build:site`: the same, plus assemble `_site/` for deploying.
  - In `_site/index.html` only, the links to `styles.css`, `projects.js` and `script.js` get `?v=<content hash>`, so browsers fetch new files right after a deploy (Pages caches for 10 min). The source `index.html` keeps plain links. Add any new local CSS/JS file to the list in `versionAssets()`.
- `npm run build:site` also minifies CSS/JS (esbuild), preloads the first cover, and writes `robots.txt`, `sitemap.xml` and `404.html` into `_site/`.
- `npm test`: Playwright against `_site/` (served by `tests/serve.mjs` on 127.0.0.1:4173, Pages-like 404s). 7 projects: desktop Chrome/Firefox/Safari, iPad, Pixel 7, iPhone 14, iPhone SE. Browsers once per machine: `npx playwright install chromium firefox webkit`.
- `npm run lint:html` (html-validate) and `npm run lighthouse` (Lighthouse CI, `lighthouserc.json`: a11y/best-practices/SEO ≥ 0.95 and CLS < 0.1 fail; performance only warns).
- `.github/workflows/test.yml` runs build, HTML check, Playwright and Lighthouse on every PR into `main`.
- `npm run og`: redraw `images/ui/og-image.png` (1200×630 link preview) from the avatar and Geist. Committed, not built on deploy.
- `npm run dev`: build, then serve on http://localhost:3000.
  - Don't restart the dev server after it gets killed for low memory unless the user asks.

## Code map

- `index.html`: the page. It loads PhotoSwipe 5.4.4 from a CDN (scripts after `script.js`; `script.js` sets the lightbox up on `DOMContentLoaded`, so the grid never waits on the CDN), and on localhost only it injects `dev/agentation.js`. The `<head>` holds canonical, `og:`/`twitter:` tags and a JSON-LD ProfilePage; keep name, title and description in step with the bio.
- `404.html`: standalone (inline CSS, absolute `/` paths, `noindex`), served by Pages for any missing path.
- `fonts/`: Geist variable woff2 (latin, latin-ext) from `@fontsource-variable/geist` 5.3.0, OFL (`fonts/OFL.txt`).
- `script.js`:
  - Grid and card reveal (non-uniform stagger).
  - Bio word roll.
  - Tooltip warmth.
  - The lightbox (`openProject`, `paddingFn`, thumbnail strip, blur on open/close).
  - Booking modal (part 6):
    - "Book a call" opens a native `<dialog>` (`#booking` in `index.html`). Cal.com's loader snippet loads `embed.js` from app.cal.com on the first click only, then `Cal.ns.booking("inline")` renders `jadeadesign/30min` into `#booking-cal`.
    - The calendar frame's origin must be `https://cal.com`, not app.cal.com: from app.cal.com the times and avatar never loaded.
    - The calendar is always light (`CAL_THEME`), and `.booking` pins the light tokens. Never set `color-scheme` on the modal: Cal.com's `embed.js` copies the page body's colour scheme into its frame every 50ms, and a mismatch makes the browser paint the frame opaque (black under the calendar in dark mode).
    - `is-ready` is set on Cal.com's `linkReady` event. If not ready after 20s, it shows a link to open Cal.com instead.
    - Ctrl/Cmd/middle-click, or no JavaScript, keeps the plain link in a new tab.
    - Escape, the close button and a backdrop click all animate it out; focus returns to the button.
    - Real-browser test (headless Chrome's virtual time stalls the Cal.com frame): puppeteer-core with the installed Chrome, against `npm run build:site` served on 127.0.0.1.
- `styles.css`: the lightbox section is near the end; its tokens are the `--lb-*` variables on `.pswp`.
- `dev/agentation.js`: Agentation annotation toolbar for local feedback, talking to the agentation-mcp server at http://localhost:4747. It isn't deployed.

## Design decisions

- **Motion** follows Emil Kowalski's rules:
  - Strong ease-out `cubic-bezier(0.23,1,0.32,1)` for arriving; ease-in-out `cubic-bezier(0.77,0,0.175,1)` for travel.
  - Press scale about 0.96.
  - Tooltips show after a 250ms delay, then instantly while warm.
  - Hover effects only under `(hover: hover) and (pointer: fine)`.
  - Reduced motion keeps the fades.
- **Lightbox** follows the Figma file `Design_playground`, node 304:31075:
  - Black backdrop with an 8px blur and 16px image radius.
  - 50px pill buttons; the close X turns white on hover and has a "Close" tooltip.
  - No arrow at either end, because the lightbox doesn't loop.
  - The active thumbnail is centred only as far as the strip can scroll.
  - Images keep their natural aspect ratio, just bigger than in the grid. Don't force a uniform width.
- **Mobile lightbox:**
  - Close is always visible.
  - No prev/next arrows; the thumbnail strip swipes.
  - Controls fade out quickly (100ms) on close, so none linger.
- **Bio:**
  - Desktop: `max-width: 235px` with `text-wrap: pretty`.
  - Tablet (600–899px): 480px, so paragraph 2 breaks after "…and a".
  - Mobile: full width of the grid.
- **Avatar:**
  - `images/profile/avatar.webp` is a 216px tile with no rim, and a 20px radius (`--radius-avatar`).
  - The 1px rim is a CSS stroke on `.avatar::after` using `--btn-border`, like every other stroke. Never bake a rim into the image.
  - No hover effect: the dither was tried and removed.
- **Grey text contrast:** light `--text-3` is `#686b72`, dark `--text-2`/`--text-3` are `#8a8d90` (about 4.8:1). The Figma values (`#7f828a`, `#74777a`) fell below WCAG AA's 4.5:1; don't restore them.
- **Footer:** "built&nbsp;by&nbsp;Abubakri" stays together, so a wrap reads "© 2026, Designed and / built by Abubakri".
- **Booking modal** reuses the lightbox's chrome:
  - a dark blurred backdrop;
  - the same close button (dark pill, X turns white, "Close" tooltip), 40px from the top right;
  - 24px of clear space above the calendar panel;
  - no title, with "Open in a new tab" under the panel.
  - The calendar panel is light in both themes. It hugs the calendar's height, and is centred vertically on screen (bottom padding = top padding minus the "Open in a new tab" row).
  - Mobile is a full-screen light sheet with a top bar. Its 40px close button looks like the dock's pills (white fill, `--pill-border` stroke) in both themes.
