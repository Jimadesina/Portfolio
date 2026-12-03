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

## Publishing (GitHub Pages)

One-time setup: on GitHub open **Settings → Pages → Build and deployment** and set
**Source** to **GitHub Actions**. After that, every push to `main` publishes the site at
`https://jimadesina.github.io/Portfolio/`. When you buy a domain, add it under the same
Settings → Pages screen ("Custom domain") and point the domain's DNS at GitHub.

## Things still to fill in

Search `index.html` for `TODO`:

- **Book a call:** your booking link.
- **Email:** change `#` to `mailto:you@example.com`. The email shown in the tooltip is
  the text inside `<span class="tooltip">` next to it.
- **X, Instagram, LinkedIn:** your profile URLs.

## Change your bio or avatar

- Bio and name: in `index.html`, inside `<aside class="profile">`.
- Avatar: `images/profile/avatar.webp`, a 216 × 216 tile with rounded corners and no rim, shown at 56px. The rim is a CSS stroke that follows the theme. To change it, ask Claude to convert a new export.
