/* Julio Renta — Portfolio interactions
   Theme toggle, mobile nav, active-section highlighting, project filters,
   and copy-email. No dependencies. */
(function () {
  "use strict";

  var root = document.documentElement;

  /* ---------- Theme toggle (persisted in localStorage) ---------- */
  var themeToggle = document.getElementById("theme-toggle");

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      );
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f6f4ef" : "#161718");
  }

  applyTheme(currentTheme());

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("portfolio-theme-v2", next);
      } catch (e) {
        /* Storage unavailable (private mode etc.) — theme still applies for this visit. */
      }
    });
  }

  /* ---------- Mobile navigation ---------- */
  var navToggle = document.getElementById("nav-toggle");
  var navLinks = document.getElementById("nav-links");

  function setMenu(open) {
    if (!navToggle || !navLinks) return;
    navLinks.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", function () {
      setMenu(!navLinks.classList.contains("is-open"));
    });
    navLinks.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
        setMenu(false);
        navToggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (
        navLinks.classList.contains("is-open") &&
        !navLinks.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        setMenu(false);
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 760) setMenu(false);
    });
  }

  /* ---------- Active section highlighting ---------- */
  var sections = Array.prototype.slice.call(
    document.querySelectorAll("main section[id]")
  );
  var linkFor = {};
  if (navLinks) {
    Array.prototype.forEach.call(navLinks.querySelectorAll('a[href^="#"]'), function (a) {
      linkFor[a.getAttribute("href").slice(1)] = a;
    });
  }

  function setActive(id) {
    Object.keys(linkFor).forEach(function (key) {
      var active = key === id;
      linkFor[key].classList.toggle("is-active", active);
      if (active) linkFor[key].setAttribute("aria-current", "true");
      else linkFor[key].removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var visible = {};
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          visible[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
        });
        var best = null;
        var bestRatio = 0;
        Object.keys(visible).forEach(function (id) {
          if (visible[id] > bestRatio) {
            bestRatio = visible[id];
            best = id;
          }
        });
        setActive(best);
      },
      { rootMargin: "-30% 0px -50% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] }
    );
    sections.forEach(function (s) {
      observer.observe(s);
    });
  }

  /* ---------- Return to top ----------
     The header is sticky, so its #top anchor cannot reliably scroll the page. */
  Array.prototype.forEach.call(document.querySelectorAll('a[href="#top"]'), function (link) {
    link.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (location.hash !== "#top") history.pushState(null, "", "#top");
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      var brand = document.querySelector(".brand");
      if (brand) brand.focus({ preventScroll: true });
    });
  });

  /* ---------- Project category filters ---------- */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".project-card"));
  var filterStatus = document.getElementById("filter-status");

  function applyFilter(filter) {
    var shown = 0;
    cards.forEach(function (card) {
      var match = filter === "all" || card.getAttribute("data-category") === filter;
      card.hidden = !match;
      if (!match) {
        Array.prototype.forEach.call(card.querySelectorAll("video"), function (video) { video.pause(); });
      }
      card.classList.remove("is-entering");
      if (match) {
        shown++;
        // restart the entrance animation
        void card.offsetWidth;
        card.classList.add("is-entering");
      }
    });
    updateProjectLayout();
    filterButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (filterStatus) {
      filterStatus.textContent = "Showing " + shown + " project" + (shown === 1 ? "" : "s") + ".";
    }
  }

  function updateProjectLayout() {
    var visibleCards = cards.filter(function (card) { return !card.hidden; });
    var count = visibleCards.length;
    cards.forEach(function (card) {
      var index = visibleCards.indexOf(card);
      var last = index === count - 1;
      card.classList.toggle("is-last-odd", count % 2 === 1 && last);
      card.classList.toggle("is-desktop-wide", count % 3 === 1 && last);
      card.classList.toggle("is-desktop-pair", count % 3 === 2 && index >= count - 2);
    });
    var grid = document.getElementById("project-grid");
    if (grid) grid.classList.add("is-balanced");
  }

  updateProjectLayout();

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter") || "all");
    });
  });

  /* ---------- Project photo galleries ----------
     Any .project-media[data-gallery] containing multiple images or videos
     gets its own accessible photo switcher. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-gallery]"), function (gallery) {
    var photos = Array.prototype.slice.call(gallery.querySelectorAll(":scope > img, :scope > video"));
    if (photos.length < 2 || gallery.classList.contains("is-ready")) return;

    var card = gallery.closest(".project-card");
    var heading = card && card.querySelector("h3");
    var label = gallery.getAttribute("aria-label") || (heading ? heading.textContent.trim() + " photos" : "Project photos");
    gallery.setAttribute("role", "group");
    gallery.setAttribute("aria-roledescription", "carousel");
    gallery.setAttribute("aria-label", label);

    var controls = document.createElement("div");
    controls.className = "gallery-controls";
    var status = document.createElement("span");
    status.className = "visually-hidden";
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    var current = 0;

    function makeArrow(direction, text) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "gallery-arrow";
      button.setAttribute("aria-label", text + " photo: " + label);
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        (direction < 0 ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6") + '"/></svg>';
      button.addEventListener("click", function () {
        show(current + direction, true);
      });
      return button;
    }

    function loadAll() {
      photos.forEach(function (photo) {
        if (photo.loading === "lazy") photo.loading = "eager";
      });
    }

    var dots = photos.map(function (photo, index) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "gallery-dot";
      dot.setAttribute("aria-label", "Show " + (photos[index].tagName === "VIDEO" ? "video " : "photo ") + (index + 1) + " of " + photos.length + ": " + label);
      var mark = document.createElement("span");
      mark.setAttribute("aria-hidden", "true");
      dot.appendChild(mark);
      dot.addEventListener("click", function () {
        show(index, true);
      });
      return dot;
    });

    function show(index, announce) {
      current = (index + photos.length) % photos.length;
      if (announce) loadAll();
      photos.forEach(function (photo, i) {
        var active = i === current;
        if (photo.tagName === "VIDEO") {
          if (!active) photo.pause();
          photo.inert = !active;
          gallery.classList.toggle("is-video-active", active);
        }
        photo.classList.toggle("is-active", active);
        photo.setAttribute("aria-hidden", active ? "false" : "true");
      });
      var expand = gallery.querySelector(":scope > .photo-expand");
      if (expand) expand.hidden = photos[current].tagName === "VIDEO";
      dots.forEach(function (dot, i) {
        dot.setAttribute("aria-pressed", i === current ? "true" : "false");
      });
      if (announce) {
        var selected = photos[current];
        var isVideo = selected.tagName === "VIDEO";
        status.textContent = (isVideo ? "Video " : "Photo ") + (current + 1) + " of " + photos.length + ": " + (isVideo ? selected.getAttribute("aria-label") : selected.alt);
      }
    }

    controls.appendChild(makeArrow(-1, "Previous"));
    dots.forEach(function (dot) { controls.appendChild(dot); });
    controls.appendChild(makeArrow(1, "Next"));

    gallery.addEventListener("keydown", function (event) {
      if (event.target.closest("video")) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      var target;
      if (event.key === "ArrowLeft") target = current - 1;
      else if (event.key === "ArrowRight") target = current + 1;
      else if (event.key === "Home") target = 0;
      else if (event.key === "End") target = photos.length - 1;
      else return;
      event.preventDefault();
      show(target, true);
    });

    gallery.addEventListener("gallery:select", function (event) {
      if (typeof event.detail === "number" && event.detail !== current) show(event.detail, false);
    });

    show(0, false);
    gallery.appendChild(controls);
    gallery.appendChild(status);
    gallery.classList.add("is-ready");

    if ("IntersectionObserver" in window) {
      var preload = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) {
          loadAll();
          preload.disconnect();
        }
      }, { rootMargin: "200px" });
      preload.observe(gallery);
    } else {
      loadAll();
    }
  });

  /* Play only one project video at a time. */
  var projectVideos = document.querySelectorAll(".project-gallery > video");
  Array.prototype.forEach.call(projectVideos, function (video) {
    video.addEventListener("play", function () {
      Array.prototype.forEach.call(projectVideos, function (other) {
        if (other !== video) other.pause();
      });
    });
  });

  /* ---------- Project photo lightbox ---------- */
  (function () {
    var mediaFrames = Array.prototype.slice.call(document.querySelectorAll(".project-media"));
    var dialog = document.createElement("dialog");
    if (typeof dialog.showModal !== "function") return;

    dialog.className = "lightbox";
    dialog.setAttribute("aria-labelledby", "lightbox-title");
    dialog.setAttribute("aria-describedby", "lightbox-caption");
    dialog.innerHTML =
      '<div class="lightbox-panel">' +
        '<div class="lightbox-header">' +
          '<p class="lightbox-title" id="lightbox-title"></p>' +
          '<button type="button" class="lightbox-button lightbox-close" aria-label="Close expanded photo">&times;</button>' +
        '</div>' +
        '<div class="lightbox-stage"><img class="lightbox-image" alt=""></div>' +
        '<div class="lightbox-footer">' +
          '<p class="lightbox-caption" id="lightbox-caption"></p>' +
          '<div class="lightbox-nav">' +
            '<button type="button" class="lightbox-button lightbox-prev" aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>' +
            '<span class="lightbox-counter" aria-live="polite" aria-atomic="true"></span>' +
            '<button type="button" class="lightbox-button lightbox-next" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dialog);

    var title = dialog.querySelector(".lightbox-title");
    var image = dialog.querySelector(".lightbox-image");
    var stage = dialog.querySelector(".lightbox-stage");
    var caption = dialog.querySelector(".lightbox-caption");
    var nav = dialog.querySelector(".lightbox-nav");
    var counter = dialog.querySelector(".lightbox-counter");
    var closeButton = dialog.querySelector(".lightbox-close");
    var prev = dialog.querySelector(".lightbox-prev");
    var next = dialog.querySelector(".lightbox-next");
    var photos = [];
    var current = 0;
    var activeMedia = null;
    var returnFocus = null;
    var pressedOutside = false;

    function render() {
      var photo = photos[current];
      image.src = photo.currentSrc || photo.src;
      image.alt = photo.alt;
      caption.textContent = photo.alt;
      nav.hidden = photos.length < 2;
      counter.textContent = photos.length > 1 ? (current + 1) + " / " + photos.length : "";
      if (activeMedia && photos.length > 1) {
        var slides = Array.prototype.slice.call(activeMedia.querySelectorAll(":scope > img, :scope > video"));
        activeMedia.dispatchEvent(new CustomEvent("gallery:select", { detail: slides.indexOf(photos[current]) }));
      }
    }

    function move(delta) {
      if (photos.length < 2) return;
      current = (current + delta + photos.length) % photos.length;
      render();
    }

    function open(media, expandButton) {
      var activeVideo = media.querySelector(":scope > video.is-active");
      if (activeVideo) return;
      Array.prototype.forEach.call(document.querySelectorAll(".project-gallery video"), function (video) { video.pause(); });
      photos = Array.prototype.slice.call(media.querySelectorAll(":scope > img"));
      if (!photos.length) return;
      current = 0;
      photos.forEach(function (photo, i) {
        if (photo.classList.contains("is-active")) current = i;
      });
      activeMedia = media;
      returnFocus = expandButton;
      var card = media.closest(".project-card");
      var heading = card && card.querySelector("h3");
      title.textContent = heading ? heading.textContent.trim() : "Project photo";
      render();
      dialog.showModal();
      document.documentElement.classList.add("lightbox-open");
      closeButton.focus();
    }

    function close() {
      if (dialog.open) dialog.close();
    }

    dialog.addEventListener("close", function () {
      document.documentElement.classList.remove("lightbox-open");
      image.removeAttribute("src");
      if (returnFocus && document.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
      returnFocus = null;
      activeMedia = null;
    });

    function isOutside(event) {
      return event.target === dialog || event.target === stage;
    }
    dialog.addEventListener("pointerdown", function (event) {
      pressedOutside = isOutside(event);
    });
    dialog.addEventListener("click", function (event) {
      if (pressedOutside && isOutside(event)) close();
      pressedOutside = false;
    });

    closeButton.addEventListener("click", close);
    prev.addEventListener("click", function () { move(-1); });
    next.addEventListener("click", function () { move(1); });

    dialog.addEventListener("keydown", function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (photos.length > 1) {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }
      } else if (event.key === "Tab") {
        var focusable = Array.prototype.filter.call(dialog.querySelectorAll("button"), function (button) {
          return !button.disabled && button.getClientRects().length > 0;
        });
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    function openStandalone(photo, trigger) {
      Array.prototype.forEach.call(document.querySelectorAll(".project-gallery video"), function (video) { video.pause(); });
      photos = [photo];
      current = 0;
      activeMedia = null;
      returnFocus = trigger;
      title.textContent = trigger.getAttribute("data-lightbox-title") || photo.alt || "Photo";
      render();
      dialog.showModal();
      document.documentElement.classList.add("lightbox-open");
      closeButton.focus();
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-lightbox-single]"), function (trigger) {
      var photo = trigger.matches("img") ? trigger : trigger.querySelector("img");
      if (!photo) return;
      trigger.addEventListener("click", function () { openStandalone(photo, trigger); });
    });

    mediaFrames.forEach(function (media) {
      var images = Array.prototype.slice.call(media.querySelectorAll(":scope > img"));
      if (!images.length) return;
      var card = media.closest(".project-card");
      var heading = card && card.querySelector("h3");
      var expand = document.createElement("button");
      expand.type = "button";
      expand.className = "photo-expand";
      expand.setAttribute("aria-label", "Expand photo: " + (heading ? heading.textContent.trim() : "Project photo"));
      expand.setAttribute("aria-haspopup", "dialog");
      expand.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
      media.appendChild(expand);
      media.classList.add("has-lightbox");
      expand.addEventListener("click", function () { open(media, expand); });
      images.forEach(function (photo) {
        photo.addEventListener("click", function () { open(media, expand); });
      });
    });
  })();

  /* ---------- Copy email ---------- */
  var copyBtn = document.getElementById("copy-email");
  var copyStatus = document.getElementById("copy-status");
  var copyTimer = null;

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function showCopyResult(ok, email) {
    if (!copyBtn) return;
    var label = copyBtn.querySelector(".copy-label");
    if (label) label.textContent = ok ? "Copied!" : "Copy failed";
    copyBtn.classList.toggle("is-copied", ok);
    if (copyStatus) {
      copyStatus.textContent = ok
        ? "Email address copied to clipboard: " + email
        : "Couldn't copy automatically — please copy " + email + " manually.";
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () {
      if (label) label.textContent = "Copy";
      copyBtn.classList.remove("is-copied");
      if (copyStatus) copyStatus.textContent = "";
    }, 2500);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var email = copyBtn.getAttribute("data-email") || "";
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(email).then(
          function () { showCopyResult(true, email); },
          function () { showCopyResult(fallbackCopy(email), email); }
        );
      } else {
        showCopyResult(fallbackCopy(email), email);
      }
    });
  }
})();
