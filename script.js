/*
  script.js
  - Builds the project grid from projects.js (masonry: each card goes into the shortest column)
  - "Show more / Show less" for the bio
  - Social dock + theme switcher (System / Dark / Light)
  - PhotoSwipe lightbox with zoom-from-card and a thumbnail strip
*/
(function () {
  "use strict";

  var root = document.documentElement;
  var grid = document.getElementById("grid");
  var smallScreen = window.matchMedia("(max-width: 899px)");

  /* ------------------------------------------------------------------------
     1. Project data
     ------------------------------------------------------------------------ */

  // "01.png" -> "images/<slug>/01.png". Paths that already contain "/" are used as-is.
  function resolvePath(project, file) {
    if (!file) return "";
    if (file.indexOf("/") !== -1) return file;
    return "images/" + project.slug + "/" + file;
  }

  var projects = (Array.isArray(window.projects) ? window.projects : []).map(function (p, index) {
    var list = p.images && p.images.length ? p.images : [p.cover];
    var images = list.filter(Boolean).map(function (f) { return resolvePath(p, f); });
    return {
      index: index,
      title: p.title || "Project " + (index + 1),
      description: p.description || "",
      size: p.size === "short" ? "short" : "tall",
      cover: resolvePath(p, p.cover) || images[0],
      images: images
    };
  }).filter(function (p) { return p.images.length > 0; });

  /* ------------------------------------------------------------------------
     2. Cards + masonry grid
     ------------------------------------------------------------------------ */

  var cards = projects.map(function (p) {
    var card = document.createElement("a");
    card.className = "card" + (p.size === "short" ? " card--short" : "");
    card.href = p.images[0];
    var count = p.images.length;
    card.setAttribute("aria-label", p.title + ": open gallery (" + count + " image" + (count === 1 ? "" : "s") + ")");

    var img = document.createElement("img");
    img.src = p.cover;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    card.appendChild(img);

    card.addEventListener("click", function (e) {
      if (!lightbox) return; // PhotoSwipe failed to load: just follow the link to the image
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openProject(p, card);
    });
    return card;
  });

  function cssNumber(el, name, fallback) {
    var v = parseFloat(getComputedStyle(el).getPropertyValue(name));
    return isNaN(v) ? fallback : v;
  }

  var currentCols = 0;

  function layoutGrid(force) {
    var cols = Math.max(1, Math.round(cssNumber(grid, "--cols", 3)));
    if (cols === currentCols && !force) return;
    currentCols = cols;

    var tall = cssNumber(root, "--card-tall", 308);
    var short = cssNumber(root, "--card-short", 200);
    var gap = cssNumber(root, "--grid-gap", 16);

    var columns = [];
    var heights = [];
    for (var i = 0; i < cols; i++) {
      var col = document.createElement("div");
      col.className = "grid__col";
      columns.push(col);
      heights.push(0);
    }

    cards.forEach(function (card, i) {
      var target = 0;
      for (var c = 1; c < cols; c++) if (heights[c] < heights[target]) target = c;
      columns[target].appendChild(card); // moving an <img> does not reload it
      heights[target] += (projects[i].size === "short" ? short : tall) + gap;
    });

    grid.replaceChildren.apply(grid, columns);
  }

  layoutGrid(true);

  var resizeFrame = 0;
  window.addEventListener("resize", function () {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(function () { layoutGrid(false); });
  });

  /* ------------------------------------------------------------------------
     3. Bio: Show more / Show less
     ------------------------------------------------------------------------ */

  var bio = document.getElementById("bio");
  var bioToggle = document.querySelector(".bio-toggle");

  function setBio(expanded) {
    bio.classList.toggle("is-collapsed", !expanded);
    bioToggle.setAttribute("aria-expanded", String(expanded));
    bioToggle.textContent = expanded ? "Show less" : "Show more";
  }

  // If the bio is short enough to fit, there is nothing to expand.
  function checkBio() {
    var collapsed = bio.classList.contains("is-collapsed");
    if (collapsed && bio.scrollHeight <= bio.clientHeight + 1) {
      bio.classList.remove("is-collapsed");
      bioToggle.hidden = true;
    }
  }

  bioToggle.addEventListener("click", function () {
    setBio(bio.classList.contains("is-collapsed"));
  });
  bio.addEventListener("click", function () {
    if (bio.classList.contains("is-collapsed")) setBio(true);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(checkBio);
  else checkBio();

  /* ------------------------------------------------------------------------
     4. Dock: social pill + theme switcher
     ------------------------------------------------------------------------ */

  var dock = document.getElementById("dock");
  var mailLink = dock.querySelector('[data-role="mail"]');
  var themePill = dock.querySelector(".pill--theme");
  var themeButtons = Array.prototype.slice.call(themePill.querySelectorAll("[data-theme-value]"));
  var dockState = { socialOpen: false, themeOpen: false };

  function renderDock() {
    // Social pill shrinks to the mailbox button while the theme menu is open (web-2-1.png),
    // and on tablet/mobile until the mailbox is tapped (tab.png, mobile.png).
    var collapsed = dockState.themeOpen || (smallScreen.matches && !dockState.socialOpen);
    dock.classList.toggle("is-social-collapsed", collapsed);
    themePill.classList.toggle("is-open", dockState.themeOpen);

    if (smallScreen.matches) mailLink.setAttribute("aria-expanded", String(!collapsed));
    else mailLink.removeAttribute("aria-expanded");

    themeButtons.forEach(function (b) {
      if (b.classList.contains("is-current")) b.setAttribute("aria-expanded", String(dockState.themeOpen));
      else b.removeAttribute("aria-expanded");
    });
  }

  function closeDockMenus() {
    if (!dockState.socialOpen && !dockState.themeOpen) return;
    dockState.socialOpen = false;
    dockState.themeOpen = false;
    renderDock();
  }

  mailLink.addEventListener("click", function (e) {
    if (dock.classList.contains("is-social-collapsed")) {
      e.preventDefault();
      dockState.themeOpen = false;
      dockState.socialOpen = true;
      renderDock();
    }
  });

  function storedTheme() {
    try {
      var t = localStorage.getItem("theme");
      return t === "dark" || t === "light" ? t : "system";
    } catch (e) {
      return "system";
    }
  }

  function applyTheme(theme) {
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
    try {
      if (theme === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", theme);
    } catch (e) { /* private mode: ignore */ }
    themeButtons.forEach(function (b) {
      var current = b.dataset.themeValue === theme;
      b.classList.toggle("is-current", current);
      b.setAttribute("aria-pressed", String(current));
    });
  }

  function openThemeMenu() {
    if (dockState.themeOpen) return;
    dockState.themeOpen = true;
    dockState.socialOpen = false;
    renderDock();
  }

  function closeThemeMenu() {
    if (!dockState.themeOpen) return;
    dockState.themeOpen = false;
    renderDock();
  }

  // Mouse: the menu opens on hover and closes shortly after the pointer leaves.
  // The short delay stops it flickering while the pill grows and the pointer crosses its edge.
  var hoverOpen = false;
  var closeTimer = 0;

  themePill.addEventListener("pointerenter", function (e) {
    if (e.pointerType !== "mouse") return;
    clearTimeout(closeTimer);
    hoverOpen = true;
    openThemeMenu();
  });
  themePill.addEventListener("pointerleave", function (e) {
    if (e.pointerType !== "mouse" || !hoverOpen) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () {
      hoverOpen = false;
      closeThemeMenu();
    }, 150);
  });

  // Touch and keyboard (no hover): tap / Enter opens the menu, choosing a mode closes it.
  themeButtons.forEach(function (b) {
    b.addEventListener("click", function () {
      if (!dockState.themeOpen) {
        openThemeMenu();
        return;
      }
      applyTheme(b.dataset.themeValue);
      // With a mouse the menu stays open until the pointer leaves, so the new choice is visible.
      if (!hoverOpen) closeThemeMenu();
      else renderDock();
    });
  });

  document.addEventListener("click", function (e) {
    if (!dock.contains(e.target)) closeDockMenus();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !(lightbox && lightbox.pswp)) closeDockMenus();
  });
  smallScreen.addEventListener("change", function () {
    dockState.socialOpen = false;
    renderDock();
  });

  applyTheme(storedTheme());
  renderDock();

  /* ------------------------------------------------------------------------
     5. Lightbox (PhotoSwipe)
     ------------------------------------------------------------------------ */

  // PhotoSwipe needs each image's pixel size. We read it from the file itself,
  // so you never have to type sizes into projects.js.
  var sizeCache = {};

  function measure(src) {
    if (sizeCache[src]) return Promise.resolve(sizeCache[src]);
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var s = { w: img.naturalWidth, h: img.naturalHeight };
        sizeCache[src] = s;
        resolve(s);
      };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(function (r) { setTimeout(function () { r(null); }, ms); })]);
  }

  var lightbox = null;
  var activeProject = null;
  var activeItems = null;
  var opening = false;

  if (window.PhotoSwipeLightbox && window.PhotoSwipe) {
    lightbox = new window.PhotoSwipeLightbox({
      pswpModule: window.PhotoSwipe,
      showHideAnimationType: "zoom",
      bgOpacity: 1,
      loop: true,
      wheelToZoom: false,
      imageClickAction: "zoom",       // click to zoom in / out (desktop)
      tapAction: "toggle-controls",   // tap shows/hides controls (touch); pinch zooms
      doubleTapAction: "zoom",
      paddingFn: function (viewport) {
        var small = viewport.x < 600;
        var hasStrip = activeItems && activeItems.length > 1;
        return {
          top: small ? 56 : 64,
          bottom: hasStrip ? (small ? 72 : 88) : (small ? 16 : 40),
          left: small ? 0 : 72,
          right: small ? 0 : 72
        };
      }
    });

    lightbox.on("uiRegister", function () {
      var pswp = lightbox.pswp;

      // Caption: project title (+ optional description) in the top bar.
      pswp.ui.registerElement({
        name: "caption",
        order: 6,
        isButton: false,
        appendTo: "bar",
        className: "pswp__caption-bar",
        onInit: function (el) {
          if (!activeProject) return;
          var title = document.createElement("span");
          title.className = "pswp__caption-title";
          title.textContent = activeProject.title;
          el.appendChild(title);
          if (activeProject.description) {
            var desc = document.createElement("span");
            desc.className = "pswp__caption-desc";
            desc.textContent = activeProject.description;
            el.appendChild(desc);
          }
        }
      });

      // Thumbnail strip along the bottom.
      pswp.ui.registerElement({
        name: "thumbnails",
        order: 9,
        isButton: false,
        appendTo: "root",
        className: "pswp__thumbs",
        onInit: function (el, pswp) {
          var count = pswp.getNumItems();
          if (count < 2) {
            el.hidden = true;
            return;
          }
          el.setAttribute("role", "group");
          el.setAttribute("aria-label", "Project images");

          var buttons = [];
          for (var i = 0; i < count; i++) {
            (function (index) {
              var data = pswp.getItemData(index);
              var b = document.createElement("button");
              b.type = "button";
              b.className = "pswp__thumb";
              b.setAttribute("aria-label", "Show image " + (index + 1) + " of " + count);
              var img = document.createElement("img");
              img.src = data.src;
              img.alt = "";
              img.loading = "lazy";
              img.decoding = "async";
              b.appendChild(img);
              b.addEventListener("click", function () { pswp.goTo(index); });
              el.appendChild(b);
              buttons.push(b);
            })(i);
          }

          var firstScroll = true;
          function update() {
            var current = pswp.currIndex;
            buttons.forEach(function (b, i) {
              var on = i === current;
              b.classList.toggle("is-active", on);
              if (on) b.setAttribute("aria-current", "true");
              else b.removeAttribute("aria-current");
            });
            // Keep the active thumbnail in view (centred when possible).
            var active = buttons[current];
            if (active && el.clientWidth) {
              var left = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
              el.scrollTo({ left: Math.max(0, left), behavior: firstScroll ? "auto" : "smooth" });
              firstScroll = false;
            }
          }

          pswp.on("change", update);
          requestAnimationFrame(update); // after the lightbox is in the page and has a width
        }
      });
    });

    lightbox.on("destroy", function () {
      activeProject = null;
      activeItems = null;
    });

    lightbox.init();
  }

  function openProject(project, card) {
    if (opening || !lightbox || lightbox.pswp) return;
    opening = true;
    card.setAttribute("aria-busy", "true");

    // Wait (briefly) for the first image's size so the zoom-from-card animation is accurate.
    withTimeout(measure(project.images[0]), 4000).then(function () {
      var count = project.images.length;
      var items = project.images.map(function (src, i) {
        var s = sizeCache[src];
        return {
          src: src,
          width: s ? s.w : 1600,
          height: s ? s.h : 1200,
          alt: project.title + ", image " + (i + 1) + " of " + count,
          element: card,        // every slide zooms back into this card on close
          thumbCropped: true,   // the card crops its image (object-fit: cover)
          msrc: i === 0 ? src : undefined,
          sized: !!s
        };
      });

      // Sizes we don't know yet: measure in the background, then refresh that slide.
      items.forEach(function (item, i) {
        if (item.sized) return;
        measure(item.src).then(function (s) {
          if (!s) return;
          item.width = s.w;
          item.height = s.h;
          item.sized = true;
          if (lightbox.pswp && activeItems === items) lightbox.pswp.refreshSlideContent(i);
        });
      });

      activeProject = project;
      activeItems = items;
      lightbox.loadAndOpen(0, items);
    }).finally(function () {
      opening = false;
      card.removeAttribute("aria-busy");
    });
  }
})();
