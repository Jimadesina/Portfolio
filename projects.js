/*
  PROJECTS
  --------
  Every card in the grid (and every lightbox) is built from this list.
  To add a project, copy one { ... } block, paste it where you want the
  card to appear, and change the values. See README.md for the full guide.

  title        Name of the project (used for screen readers and the lightbox caption).
  slug         Folder name inside /images. Lowercase, dashes instead of spaces.
  cover        The image shown on the card.
  images       Every image shown in the lightbox, in order.
  size         Optional. "tall" (308px card) or "short" (200px card). Default: "tall".
  description  Optional. Short text shown in the lightbox caption.

  For cover and images you can write just the file name (e.g. "01.png"):
  it is looked up in images/<slug>/ automatically. A full path such as
  "images/other-folder/pic.png" also works.
*/

window.projects = [
  {
    title: "Project One",
    slug: "project-one",
    cover: "01.png",
    images: ["01.png", "02.png", "03.png", "04.png"],
    size: "tall",
    description: "",
  },
  {
    title: "Project Two",
    slug: "project-two",
    cover: "01.png",
    images: ["01.png", "02.png", "03.png"],
    size: "short",
    description: "",
  },
  {
    title: "Project Three",
    slug: "project-three",
    cover: "01.png",
    images: ["01.png", "02.png", "03.png", "04.png", "05.png"],
    size: "tall",
    description: "",
  },
  {
    title: "Project Four",
    slug: "project-four",
    cover: "01.png",
    images: ["01.png", "02.png", "03.png"],
    size: "short",
    description: "",
  },
  {
    title: "Project Five",
    slug: "project-five",
    cover: "01.png",
    images: ["01.png", "02.png", "03.png", "04.png"],
    size: "tall",
    description: "",
  },
  {
    title: "Project Six",
    slug: "project-six",
    cover: "01.png",
    images: ["01.png", "02.png", "03.png"],
    size: "tall",
    description: "",
  },
  {
    title: "Project Seven",
    slug: "project-seven",
    cover: "01.png",
    images: ["01.png", "02.png", "03.png", "04.png"],
    size: "short",
    description: "",
  },
];
