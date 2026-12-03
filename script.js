/*
  script.js
  - Builds the project grid from projects.js (masonry: each card goes into the shortest column)
  - "Show more / Show less" for the bio
  - Social dock + theme switcher (System / Dark / Light)
  - PhotoSwipe lightbox with zoom-from-card and a thumbnail strip
  - Motion: card entrance on scroll, bio height, dock pill morphs, theme crossfade
*/
(function () {
  "use strict";

  var root = document.documentElement;
  var grid = document.getElementById("grid");
  var smallScreen = window.matchMedia("(max-width: 899px)");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Keep in step with --ease-arrive / --ease-travel in styles.css.
  var EASE_ARRIVE = "cubic-bezier(0.23, 1, 0.32, 1)";
  var EASE_TRAVEL = "cubic-bezier(0.77, 0, 0.175, 1)";

  function animationsAllowed() {
    return !reduceMotion.matches && typeof Element.prototype.animate === "function";
  }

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

  // Entrance: each card rises into place the first time it scrolls into view.
  // Cards that enter together stagger in reading order with gaps that shrink
  // (110, 90, 70, 50ms...), so the group reads as one wave and the last card
  // never waits long. The first batch on load starts just after the name.
  var STAGGER = [0, 110, 200, 270, 320, 360, 390];
  var firstBatch = true;

  (function revealCards() {
    if (!animationsAllowed() || !("IntersectionObserver" in window)) return;
    grid.classList.add("is-revealing");

    var pending = [];
    var flushQueued = false;

    function flush() {
      flushQueued = false;
      var base = firstBatch ? 140 : 0;
      firstBatch = false;
      pending.sort(function (a, b) {
        var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return (ra.top - rb.top) || (ra.left - rb.left);
      });
      pending.forEach(function (card, i) {
        var delay = STAGGER[Math.min(i, STAGGER.length - 1)];
        card.style.setProperty("--delay", base + delay + "ms");
        card.classList.add("is-in");
      });
      pending = [];
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        pending.push(entry.target);
      });
      if (pending.length && !flushQueued) {
        flushQueued = true;
        requestAnimationFrame(flush);
      }
    }, { rootMargin: "0px 0px -40px 0px" });

    cards.forEach(function (card) {
      observer.observe(card);
      // Once it has landed, drop the animation so moving the card between
      // columns (on resize) never replays it.
      card.addEventListener("animationend", function (e) {
        if (e.animationName === "card-in") card.classList.add("is-done");
      });
    });
  })();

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
  var bioWord = bioToggle.querySelector(".bio-toggle__word");
  var bioAnim = null;

  // Only the word that changes moves: "more" rolls up and out, "less" rolls in from below.
  // A touch of blur blends the two words so the swap reads as one change, not two.
  // Exit is shorter than entry, and both start fast (never ease-in).
  function rollWord(text) {
    if (!animationsAllowed()) {
      bioWord.textContent = text;
      return;
    }
    bioWord.getAnimations().forEach(function (a) { a.cancel(); });
    var out = bioWord.animate(
      [
        { opacity: 1, transform: "none", filter: "blur(0)" },
        { opacity: 0, transform: "translateY(-5px)", filter: "blur(2px)" }
      ],
      { duration: 100, easing: EASE_ARRIVE, fill: "forwards" }
    );
    out.onfinish = function () {
      bioWord.textContent = text;
      out.cancel();
      bioWord.animate(
        [
          { opacity: 0, transform: "translateY(5px)", filter: "blur(2px)" },
          { opacity: 1, transform: "none", filter: "blur(0)" }
        ],
        { duration: 200, easing: EASE_ARRIVE }
      );
    };
  }

  function setBio(expanded) {
    var from = bio.getBoundingClientRect().height;
    if (bioAnim) bioAnim.cancel();

    bio.classList.toggle("is-collapsed", !expanded);
    bioToggle.setAttribute("aria-expanded", String(expanded));
    rollWord(expanded ? "less" : "more");

    if (!animationsAllowed()) return;
    // The bio's height travels between its collapsed and full size; the fade eases with it (CSS).
    var to = bio.getBoundingClientRect().height;
    if (Math.abs(to - from) < 1) return;
    bio.style.overflow = "hidden";
    bioAnim = bio.animate(
      [{ height: from + "px", maxHeight: from + "px" }, { height: to + "px", maxHeight: to + "px" }],
      { duration: 340, easing: EASE_TRAVEL }   // matches the fade in styles.css
    );
    bioAnim.onfinish = bioAnim.oncancel = function () {
      bio.style.overflow = "";
      bioAnim = null;
    };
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
  var socialPill = dock.querySelector(".pill--social");
  var socialButtons = Array.prototype.slice.call(socialPill.querySelectorAll('[data-role="social"]'));
  var themePill = dock.querySelector(".pill--theme");
  var themeButtons = Array.prototype.slice.call(themePill.querySelectorAll("[data-theme-value]"));
  var dockState = { socialOpen: false, themeOpen: false };

  // Tooltips: the first one waits 250ms (CSS) so a pointer passing through doesn't flash
  // labels. Once one has shown, the dock is "warm": moving to a neighbour swaps labels
  // instantly. It cools 300ms after the pointer leaves the icons.
  (function tooltipWarmth() {
    var warmTimer = 0;
    var coolTimer = 0;
    dock.addEventListener("pointerover", function (e) {
      if (e.pointerType !== "mouse" || !e.target.closest(".icon-btn")) return;
      clearTimeout(coolTimer);
      if (dock.classList.contains("is-tooltip-warm")) return;
      clearTimeout(warmTimer);
      warmTimer = setTimeout(function () { dock.classList.add("is-tooltip-warm"); }, 400);
    });
    dock.addEventListener("pointerout", function (e) {
      if (e.pointerType !== "mouse") return;
      var to = e.relatedTarget;
      if (to && to.closest && to.closest(".icon-btn")) return; // moving between icons
      clearTimeout(warmTimer);
      clearTimeout(coolTimer);
      coolTimer = setTimeout(function () { dock.classList.remove("is-tooltip-warm"); }, 300);
    });
  })();

  function dockTarget() {
    // Social pill shrinks to the mailbox button while the theme menu is open (web-2-1.png),
    // and on tablet/mobile until the mailbox is tapped (tab.png, mobile.png).
    return {
      collapsed: dockState.themeOpen || (smallScreen.matches && !dockState.socialOpen),
      themeOpen: dockState.themeOpen
    };
  }

  function applyDock(t) {
    dock.classList.toggle("is-social-collapsed", t.collapsed);
    themePill.classList.toggle("is-open", t.themeOpen);

    if (smallScreen.matches) mailLink.setAttribute("aria-expanded", String(!t.collapsed));
    else mailLink.removeAttribute("aria-expanded");

    themeButtons.forEach(function (b) {
      if (b.classList.contains("is-current")) b.setAttribute("aria-expanded", String(t.themeOpen));
      else b.removeAttribute("aria-expanded");
    });
  }

  function isShown(el) { return el.offsetParent !== null; }

  // Buttons that are on screen now but will be hidden by the target state.
  function leavingButtons(t) {
    var leaving = [];
    socialButtons.forEach(function (b) { if (t.collapsed && isShown(b)) leaving.push(b); });
    themeButtons.forEach(function (b) {
      if (!t.themeOpen && !b.classList.contains("is-current") && isShown(b)) leaving.push(b);
    });
    return leaving;
  }

  // The pills' heights travel to their new size as one motion (FLIP), growing upwards
  // from the dock's anchored bottom edge. Tooltips are clipped only while this runs.
  function morphPills(change) {
    var pills = [socialPill, themePill];
    var before = pills.map(function (p) { return p.getBoundingClientRect().height; });
    change();
    pills.forEach(function (p, i) {
      p.getAnimations().forEach(function (a) { a.cancel(); });
      var after = p.getBoundingClientRect().height;
      if (Math.abs(after - before[i]) < 1) return;
      p.style.overflow = "hidden";
      var anim = p.animate(
        [{ height: before[i] + "px" }, { height: after + "px" }],
        { duration: 280, easing: EASE_TRAVEL }
      );
      anim.onfinish = anim.oncancel = function () { p.style.overflow = ""; };
    });
  }

  var dockSeq = 0;

  function renderDock() {
    var seq = ++dockSeq;
    var t = dockTarget();
    dock.querySelectorAll(".is-leaving").forEach(function (b) { b.classList.remove("is-leaving"); });

    if (!animationsAllowed()) {
      applyDock(t);
      return;
    }

    // Nothing pops: icons that leave fade out first, then the pill closes around what stays.
    var leaving = leavingButtons(t);
    if (!leaving.length) {
      morphPills(function () { applyDock(t); });
      return;
    }
    leaving.forEach(function (b) { b.classList.add("is-leaving"); });
    setTimeout(function () {
      if (seq !== dockSeq) return; // a newer state took over
      leaving.forEach(function (b) { b.classList.remove("is-leaving"); });
      morphPills(function () { applyDock(t); });
    }, 120);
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

  // A chosen theme crossfades the whole page (~250ms) where View Transitions are supported;
  // elsewhere, or with reduced motion, it switches instantly.
  function switchTheme(theme) {
    if (animationsAllowed() && typeof document.startViewTransition === "function") {
      document.startViewTransition(function () { applyTheme(theme); });
    } else {
      applyTheme(theme);
    }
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
      switchTheme(b.dataset.themeValue);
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
  applyDock(dockTarget()); // first paint: no morph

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

  // Round pill buttons from the Figma lightbox (icons in images/ui).
  function lightboxIcon(src, w, h) {
    return '<span class="lb-icon"><img src="' + src + '" width="' + w + '" height="' + h + '" alt=""></span>';
  }

  if (window.PhotoSwipeLightbox && window.PhotoSwipe) {
    lightbox = new window.PhotoSwipeLightbox({
      pswpModule: window.PhotoSwipe,
      showHideAnimationType: "zoom",
      bgOpacity: 0.86,                // over an 8px backdrop blur (styles.css)
      loop: true,
      wheelToZoom: false,
      counter: false,
      zoom: false,
      // Close: grey X, white X on hover (Figma 306:31268), and a "Close" tooltip (306:31273).
      closeSVG:
        '<span class="lb-icon">' +
          '<img src="images/ui/close.svg" width="11.625" height="11.625" alt="">' +
          '<img class="lb-icon__hover" src="images/ui/close-hover.svg" width="11.625" height="11.625" alt="">' +
        '</span>' +
        '<span class="lb-tooltip" aria-hidden="true">Close</span>',
      arrowPrevSVG: lightboxIcon("images/ui/arrow-left.svg", 5.62504, 10.1251),
      arrowNextSVG: lightboxIcon("images/ui/arrow-right.svg", 5.62504, 10.1251),
      imageClickAction: "zoom",       // click to zoom in / out (desktop)
      tapAction: false,               // touch: a tap no longer hides the controls, so close stays in view
      doubleTapAction: "zoom",        // touch: double-tap or pinch to zoom, swipe to change image
      // The image area. Desktop (Figma, 1440x725): 88px above the image, then
      // 46px + 80px thumbnails + 50px below it, and clear of the 50px arrows at 40px.
      paddingFn: function (viewport) {
        var hasStrip = activeItems && activeItems.length > 1;
        if (viewport.x < 600) {
          return { top: 82, bottom: hasStrip ? 96 : 16, left: 16, right: 16 };
        }
        var side = viewport.x < 900 ? 98 : 130;   // inset + 50px arrow + same gap again
        return { top: 88, bottom: hasStrip ? 176 : 88, left: side, right: side };
      }
    });

    // Zoom from the card's frame, not its image: the image may be mid hover-zoom,
    // while the card's box is exactly the crop the slide opens from and closes back into.
    lightbox.addFilter("thumbEl", function (thumbEl, data) {
      return data.element || thumbEl;
    });

    lightbox.on("uiRegister", function () {
      var pswp = lightbox.pswp;

      // The design has no visible caption: the project title names the dialog for
      // screen readers instead (each image's alt also includes it).
      if (activeProject) {
        pswp.element.setAttribute("aria-label",
          activeProject.title + (activeProject.description ? ": " + activeProject.description : ""));
      }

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
            // The active thumbnail always sits in the centre of the strip (the strip's
            // end padding lets the first and last ones get there too).
            var active = buttons[current];
            if (active && el.clientWidth) {
              var left = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
              var smooth = !firstScroll && !reduceMotion.matches;
              el.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
              firstScroll = false;
            }
          }

          pswp.on("change", update);
          requestAnimationFrame(update); // after the lightbox is in the page and has a width
        }
      });
    });

    // The buttons' native title tooltips would double up with the "Close" tooltip:
    // keep the names for screen readers, drop the browser tooltips.
    lightbox.on("afterInit", function () {
      lightbox.pswp.element.querySelectorAll(".pswp__button[title]").forEach(function (b) {
        b.setAttribute("aria-label", b.getAttribute("title"));
        b.removeAttribute("title");
      });
    });

    // Backdrop blur in step with the zoom (styles.css: .pswp.is-blurred).
    lightbox.on("openingAnimationStart", function () {
      lightbox.pswp.element.classList.add("is-blurred");
    });
    lightbox.on("closingAnimationStart", function () {
      lightbox.pswp.element.classList.remove("is-blurred");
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
