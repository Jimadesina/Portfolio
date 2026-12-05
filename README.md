# Portfolio

A plain HTML, CSS and JavaScript site. **You never edit code to add work:** drop images into
a folder and the site builds the grid, the lightbox and optimised images by itself.

| File | What it does |
| --- | --- |
| `images/` | **Your projects.** One folder per project, plus `profile/` (avatar) and `ui/` (icons) |
| `index.html` | The page itself |
| `styles.css` | All colours, sizes and layouts (desktop, tablet, mobile) |
| `script.js` | Builds the grid, the lightbox, the bio toggle and the theme switcher |
| `scripts/build.mjs` | Turns `images/` into optimised images (`media/`) and the project list (`projects.js`) |
| `.github/workflows/deploy.yml` | Builds and publishes the site to GitHub Pages on every push to `main` |

`projects.js`, `media/` and `_site/` are generated. Don't edit them; they are not in git.

## Add a project

1. **Make a folder in `images/`.** Start the name with a number for its position in the grid,
   then the project name with dashes: `08-banking-app`. The title on the site comes from the
   name: "08-banking-app" becomes **Banking App**.
2. **Put the images in it**, named in the order they should show: `01.png`, `02.png`, ...
   PNG, JPG, WebP and AVIF all work, at any size (around 2000 px wide is plenty).
   The first image is the card cover. A portrait cover makes a tall card, a landscape cover
   a short one.
3. **Publish:** push to `main` (or drag the folder into the repository on github.com, which
   commits it for you). The site rebuilds and goes live in a minute or two.

That's all. To see it on your computer first, run `npm run dev` and open http://localhost:3000.

### Optional: info.txt

To change the defaults, add an `info.txt` to the folder. Every line is optional:

```
title: Banking App
description: Neobank for freelancers
size: short
cover: 03.png
```

- `title`: instead of the name from the folder
- `description`: shown to screen readers with the gallery
- `size`: `tall` or `short`, instead of the cover's shape deciding
- `cover`: which image is on the card, instead of the first
- `alt: 02.png = Checkout screen with saved cards`: one line per image, the text screen
  readers announce for it (default: "Banking App, image 2 of 5")
- `layout: separate`: every image becomes its own card that opens just that image, named by
  its `alt:` line. Images with an `alt:` line come first, in the order of those lines.
  `images/project-shot/` works this way.

### Add a shot to Project Shot (one image, one line)

1. Drop the image into `images/project-shot/`, with any name, format or size.
2. Add one line to `images/project-shot/info.txt`, using the name you dropped:
   `alt: Image-Checkout.png = SFx checkout screen with saved cards`
3. Run `npm run build` (or `npm run dev`). The build turns the image into a 2000 px WebP
   named `image-checkout.webp` and moves the original to `images/_originals/`, which git
   ignores and never publishes.

### Keep originals out of the repo

The repository is public, and everything in `images/` is in it at full size.
- The build tidies images on your computer: WebP, at most 2000 px, lowercase names.
  Build before committing; if you forget, the pull request's test fails and names the file.
  (Uploading on github.com skips that tidy step, so add images on your computer instead.)
- Check every screen for real names, emails, account numbers and client details first.

## Remove, rename or reorder

- **Remove:** delete the folder.
- **Reorder:** change the numbers at the start of the folder names.
- **Rename:** rename the folder (or set `title:` in `info.txt`).
- **Replace an image:** overwrite the file. Only changed images are processed again.

The grid places each card in whichever column is shortest, which keeps the columns even.

## What the build does with your images

Every image becomes three WebP files: a 160 px thumbnail for the lightbox strip, a 720 px
version for the grid card, and a full version up to 2000 px for the lightbox (never enlarged).
Each image's size is recorded too, so the lightbox opens instantly and nothing jumps
while loading. Your originals stay untouched in `images/` and are not published.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Once, after cloning: installs the build tools |
| `npm run dev` | Builds, then serves the site at http://localhost:3000 |
| `npm run build` | Just rebuilds `projects.js` and `media/` (after adding images while `dev` runs) |
| `npm run build:site` | Builds the deployable site into `_site/` (what GitHub Pages publishes) |
| `npm test` | Tests `_site/` in Chrome, Firefox and Safari's engine, at desktop, iPad and phone sizes |
| `npm run lint:html` | Checks `_site/` HTML is valid |
| `npm run lighthouse` | Lighthouse scores for `_site/` (fails below 95 for accessibility, best practices, SEO) |
| `npm run og` | Redraws `images/ui/og-image.png`, the link-preview picture (after changing name or avatar) |

The three checks need the build first (`npm run build:site`), and the browsers once per machine
(`npx playwright install chromium firefox webkit`). They also run on GitHub for every pull
request into `main` (`.github/workflows/test.yml`); the reports are attached to the run.

## Publishing (GitHub Pages)

Every push to `main` publishes the site at https://jadeadesign.com (Settings → Pages,
source: GitHub Actions; the domain's DNS is at Spaceship).

## Contact links

Email, Book a call (Cal.com), X, Instagram and LinkedIn are all set in `index.html`. To change
the email, update both the `mailto:` link and the text inside the `<span class="tooltip">` next to it.

## Change your bio or avatar

- Bio and name: in `index.html`, inside `<aside class="profile">`. The same name, title and
  description also appear in the `<head>` (title, description, `og:` link-preview tags and the
  JSON-LD block), so update those too, then run `npm run og` to redraw the preview image.
- Avatar on the page: `images/profile/avatar-light.webp` and `avatar-dark.webp`, 224 × 224 tiles
  with their rim included, shown at 56px; the page picks the one for the current theme.
- Favicons and the link-preview picture come from `images/profile/avatar.webp` (no rim).
  To change any of them, ask Claude to convert a new export.
