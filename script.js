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

  /* ---------- Project category filters ---------- */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".project-card"));
  var filterStatus = document.getElementById("filter-status");

  function applyFilter(filter) {
    var shown = 0;
    cards.forEach(function (card) {
      var match = filter === "all" || card.getAttribute("data-category") === filter;
      card.hidden = !match;
      card.classList.remove("is-entering");
      if (match) {
        shown++;
        // restart the entrance animation
        void card.offsetWidth;
        card.classList.add("is-entering");
      }
    });
    filterButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    if (filterStatus) {
      filterStatus.textContent = "Showing " + shown + " project" + (shown === 1 ? "" : "s") + ".";
    }
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter") || "all");
    });
  });

  /* ---------- Project photo galleries ----------
     Any .project-media[data-gallery] containing multiple <img> elements
     gets its own accessible photo switcher. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-gallery]"), function (gallery) {
    var photos = Array.prototype.slice.call(gallery.querySelectorAll(":scope > img"));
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
      dot.setAttribute("aria-label", "Show photo " + (index + 1) + " of " + photos.length + ": " + label);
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
        photo.classList.toggle("is-active", active);
        photo.setAttribute("aria-hidden", active ? "false" : "true");
      });
      dots.forEach(function (dot, i) {
        dot.setAttribute("aria-pressed", i === current ? "true" : "false");
      });
      if (announce) {
        status.textContent = "Photo " + (current + 1) + " of " + photos.length + ": " + photos[current].alt;
      }
    }

    controls.appendChild(makeArrow(-1, "Previous"));
    dots.forEach(function (dot) { controls.appendChild(dot); });
    controls.appendChild(makeArrow(1, "Next"));

    gallery.addEventListener("keydown", function (event) {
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
