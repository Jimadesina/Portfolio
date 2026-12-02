# Portfolio

A plain HTML, CSS and JavaScript site. There are no frameworks and no build step.

| File | What it does |
| --- | --- |
| `index.html` | The page itself |
| `styles.css` | All colours, sizes and layouts (desktop, tablet, mobile) |
| `script.js` | Builds the grid, the lightbox, the bio toggle and the theme switcher |
| `projects.js` | **Your projects.** This is the only file you edit to add work |
| `images/` | One folder per project, plus `images/profile/` for your avatar |

## Preview it

Double-click `index.html` and it opens in your browser. You need an internet connection,
because the font (Geist) and the lightbox (PhotoSwipe) load from the web.

After you change a file, refresh the browser tab (Ctrl + R) to see the change.

## Add a new project

1. **Pick a short name for the project folder** (the "slug"). Use lowercase letters and
   dashes, no spaces. For example: `banking-app`.

2. **Make the folder** `images/banking-app/` and put the project's images in it.
   Number them so they stay in order: `01.png`, `02.png`, `03.png`, and so on.
   PNG, JPG and WebP all work. Any size works; around 2000 px wide is plenty.

3. **Open `projects.js`**, copy one of the `{ ... },` blocks and paste it where you want
   the card to appear (the list runs top to bottom in the order the cards fill the grid). Then edit it:

   ```js
   {
     title: "Banking App",              // the project's name
     slug: "banking-app",               // the folder name from step 1
     cover: "01.png",                   // the image shown on the card
     images: ["01.png", "02.png", "03.png"],  // every image in the lightbox, in order
     size: "tall",                      // "tall" (308 px card) or "short" (200 px card)
     description: "Neobank for freelancers",  // optional: shown in the lightbox
   },
   ```

   - Write just the file names: the site looks for them in `images/<slug>/` automatically.
   - Keep the quotes and the commas at the end of each line.
   - `size` and `description` are optional. Without `size`, a card is tall.

4. **Save and refresh the page.** The new card appears in the grid, and clicking it opens
   the lightbox with all its images and a thumbnail strip. You never need to touch the layout.

## Replace a placeholder project

The seven grey projects (`project-one` … `project-seven`) are placeholders.
For each one, either:

- rename the folder, put your images in it and update `title`, `slug`, `cover` and `images`
  in `projects.js`; or
- delete its block from `projects.js` (and its folder from `images/`).

## Remove or reorder projects

- **Remove:** delete its `{ ... },` block from `projects.js`.
- **Reorder:** move blocks up or down. The grid fills by placing each card in whichever
  column is currently shortest, which keeps the columns even.

## Things still to fill in

Search `index.html` for `TODO`:

- **Book a call:** your booking link.
- **Email:** change `#` to `mailto:you@example.com`. The email shown in the tooltip is
  the text inside `<span class="tooltip">` next to it.
- **X, Instagram, LinkedIn:** your profile URLs.

## Change your bio or avatar

- Bio and name: in `index.html`, inside `<aside class="profile">`.
- Avatar: replace `images/profile/avatar.png` with a portrait of the same shape (4:5).
